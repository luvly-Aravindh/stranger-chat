import { randomUUID } from 'node:crypto';

// After a chat ends, the same two people are not re-paired for this long,
// so pressing "Next" (even simultaneously) moves both users on.
const RECENT_PARTNER_COOLDOWN_MS = 15_000;

/**
 * In-memory matchmaking and room state.
 *
 * Every method is synchronous. Node.js handles one event at a time, so each
 * method runs to completion before any other socket event is processed —
 * that is what makes simultaneous "Next" clicks, double clicks and
 * disconnects during matching race-free in a single process.
 *
 * This class knows nothing about Socket.IO. It returns what changed and the
 * socket layer decides who to notify.
 */
export class MatchmakingService {
  constructor({ now = () => Date.now(), recentPartnerCooldownMs = RECENT_PARTNER_COOLDOWN_MS } = {}) {
    this.now = now;
    this.recentPartnerCooldownMs = recentPartnerCooldownMs;
    /** @type {Map<string, object>} anonymous user id -> user state */
    this.users = new Map();
    /** @type {Set<string>} user ids waiting for a match, oldest first */
    this.queue = new Set();
    /** @type {Map<string, {id: string, members: string[], createdAt: number}>} */
    this.rooms = new Map();
  }

  addUser({ id, socketId, displayName }) {
    if (this.users.has(id)) throw new Error(`Duplicate user id: ${id}`);
    const user = {
      id,
      socketId,
      displayName,
      status: 'idle', // 'idle' | 'searching' | 'chatting'
      roomId: null,
      searchStartedAt: null,
      lastPartner: null, // { id, endedAt }
      blocked: new Set(),
      reported: new Set(),
    };
    this.users.set(id, user);
    return user;
  }

  getUser(id) {
    return this.users.get(id) ?? null;
  }

  hasUser(id) {
    return this.users.has(id);
  }

  /** Removes a user entirely (on disconnect). Returns the ended chat, if any. */
  removeUser(id) {
    if (!this.users.has(id)) return null;
    this.queue.delete(id);
    const ended = this.endChat(id);
    this.users.delete(id);
    return ended;
  }

  getPartner(id) {
    const user = this.users.get(id);
    if (!user?.roomId) return null;
    const room = this.rooms.get(user.roomId);
    const partnerId = room?.members.find((memberId) => memberId !== id);
    return partnerId ? (this.users.get(partnerId) ?? null) : null;
  }

  /**
   * Puts a user into matchmaking. Pairs them immediately with a compatible
   * waiting user when possible.
   * @returns {{status: 'busy'|'already_searching'|'searching'|'matched', match?: object}}
   */
  requestMatch(id) {
    const user = this.users.get(id);
    if (!user) throw new Error(`Unknown user: ${id}`);
    if (user.status === 'chatting') return { status: 'busy' };
    if (user.status === 'searching') return { status: 'already_searching' };

    user.status = 'searching';
    user.searchStartedAt = this.now();

    const partner = this.#findPartnerFor(user);
    if (partner) return { status: 'matched', match: this.#createRoom(partner, user) };

    this.queue.add(id);
    return { status: 'searching' };
  }

  /** Removes a user from the queue. Returns true if they were searching. */
  cancelSearch(id) {
    const user = this.users.get(id);
    if (!user || user.status !== 'searching') return false;
    this.queue.delete(id);
    user.status = 'idle';
    user.searchStartedAt = null;
    return true;
  }

  /**
   * Ends the chat the user is in, returning both participants to idle.
   * @returns {{roomId: string, user: object, partner: object} | null}
   */
  endChat(id) {
    const user = this.users.get(id);
    if (!user?.roomId) return null;

    const room = this.rooms.get(user.roomId);
    const partner = this.getPartner(id);
    this.rooms.delete(user.roomId);

    const endedAt = this.now();
    for (const member of [user, partner]) {
      if (!member) continue;
      member.status = 'idle';
      member.roomId = null;
    }
    if (partner) {
      user.lastPartner = { id: partner.id, endedAt };
      partner.lastPartner = { id: user.id, endedAt };
    }
    return { roomId: room?.id ?? user.roomId, user, partner };
  }

  /**
   * The person a user can currently report or block: their chat partner, or
   * the person they were just talking to if the chat already ended.
   */
  getModerationTarget(id) {
    const user = this.users.get(id);
    if (!user) return null;
    return this.getPartner(id)?.id ?? user.lastPartner?.id ?? null;
  }

  /**
   * Blocks the user's current or most recent partner for the rest of the
   * session and ends the chat if they are still in it.
   */
  blockPartner(id) {
    const user = this.users.get(id);
    const targetId = this.getModerationTarget(id);
    if (!user || !targetId) return null;

    user.blocked.add(targetId);
    const ended = this.getPartner(id)?.id === targetId ? this.endChat(id) : null;
    return { blockedId: targetId, ended };
  }

  /** Records a report so the same person cannot be reported twice per session. */
  markReported(id, targetId) {
    const user = this.users.get(id);
    if (!user || user.reported.has(targetId)) return false;
    user.reported.add(targetId);
    return true;
  }

  /**
   * Pairs up any waiting users that can now be matched (e.g. once a
   * recent-partner cooldown has expired). Called periodically.
   */
  matchWaitingUsers() {
    const matches = [];
    for (const id of [...this.queue]) {
      const user = this.users.get(id);
      if (!user || user.status !== 'searching') continue;
      const partner = this.#findPartnerFor(user);
      if (partner) matches.push(this.#createRoom(partner, user));
    }
    return matches;
  }

  /** Removes users that have been searching longer than `timeoutMs`. */
  expireSearches(timeoutMs) {
    const cutoff = this.now() - timeoutMs;
    const expired = [];
    for (const id of [...this.queue]) {
      const user = this.users.get(id);
      if (user && user.searchStartedAt <= cutoff) {
        this.cancelSearch(id);
        expired.push(user);
      }
    }
    return expired;
  }

  stats() {
    return { online: this.users.size, waiting: this.queue.size, activeChats: this.rooms.size };
  }

  #canMatch(a, b) {
    if (a.id === b.id) return false;
    if (a.status !== 'searching' || b.status !== 'searching') return false;
    if (a.blocked.has(b.id) || b.blocked.has(a.id)) return false;
    return !this.#isRecentPartner(a, b) && !this.#isRecentPartner(b, a);
  }

  #isRecentPartner(user, other) {
    const last = user.lastPartner;
    return last?.id === other.id && this.now() - last.endedAt < this.recentPartnerCooldownMs;
  }

  #findPartnerFor(user) {
    for (const candidateId of this.queue) {
      const candidate = this.users.get(candidateId);
      if (candidate && this.#canMatch(user, candidate)) return candidate;
    }
    return null;
  }

  #createRoom(a, b) {
    const room = { id: randomUUID(), members: [a.id, b.id], createdAt: this.now() };
    this.rooms.set(room.id, room);
    for (const member of [a, b]) {
      this.queue.delete(member.id);
      member.status = 'chatting';
      member.roomId = room.id;
      member.searchStartedAt = null;
    }
    return { roomId: room.id, users: [a, b], createdAt: room.createdAt };
  }
}
