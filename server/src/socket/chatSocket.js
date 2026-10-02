import { randomUUID } from 'node:crypto';
import { createReport, ReportsUnavailableError } from '../services/reportService.js';
import { CLIENT_EVENTS, ERRORS, SERVER_EVENTS } from '../utils/constants.js';
import { generateAnonymousId, generateDisplayName } from '../utils/identity.js';
import { createRateLimiter } from '../utils/rateLimiter.js';
import { sanitizeMessage, validateReportReason } from '../utils/validation.js';

const KNOWN_CLIENT_EVENTS = new Set(Object.values(CLIENT_EVENTS));
const SWEEP_INTERVAL_MS = 3000;

function getClientIp(socket, trustProxy) {
  const forwarded = socket.handshake.headers['x-forwarded-for'];
  if (trustProxy && typeof forwarded === 'string') return forwarded.split(',')[0].trim();
  return socket.handshake.address;
}

/**
 * Wires Socket.IO events to the matchmaking service.
 * Returns a cleanup function used on shutdown.
 */
export function registerChatSocket(io, { matchmaking, config }) {
  const connectionsPerIp = new Map();

  const limiters = {
    any: createRateLimiter({ windowMs: 10_000, max: 60 }),
    message: createRateLimiter({ windowMs: 10_000, max: 15 }),
    matchmaking: createRateLimiter({ windowMs: 10_000, max: 8 }),
    typing: createRateLimiter({ windowMs: 10_000, max: 20 }),
    moderation: createRateLimiter({ windowMs: 60_000, max: 6 }),
  };

  const emitError = (socketId, code) =>
    io.to(socketId).emit(SERVER_EVENTS.ERROR, { code, message: ERRORS[code] ?? ERRORS.SERVER_ERROR });

  function notifyMatch({ roomId, users: [a, b], createdAt }) {
    for (const [self, stranger] of [
      [a, b],
      [b, a],
    ]) {
      io.in(self.socketId).socketsJoin(roomId);
      // Only the public display name is shared — never internal or socket IDs.
      io.to(self.socketId).emit(SERVER_EVENTS.MATCHED, {
        strangerName: stranger.displayName,
        yourName: self.displayName,
        startedAt: createdAt,
      });
    }
  }

  /** Ends the user's current chat (if any) and tells the stranger why. */
  function endChatFor(userId, reason) {
    const ended = matchmaking.endChat(userId);
    if (!ended) return null;
    io.in(ended.roomId).socketsLeave(ended.roomId);
    if (ended.partner) {
      io.to(ended.partner.socketId).emit(SERVER_EVENTS.STRANGER_DISCONNECTED, { reason });
    }
    return ended;
  }

  function startSearch(userId, socketId) {
    const result = matchmaking.requestMatch(userId);
    switch (result.status) {
      case 'busy':
        return emitError(socketId, 'ALREADY_CHATTING');
      case 'matched':
        return notifyMatch(result.match);
      default:
        // 'searching' or 'already_searching' — duplicate requests are harmless.
        return io.to(socketId).emit(SERVER_EVENTS.SEARCHING);
    }
  }

  // Limit simultaneous connections from one network to curb abuse.
  io.use((socket, next) => {
    const ip = getClientIp(socket, config.trustProxy);
    const count = connectionsPerIp.get(ip) ?? 0;
    if (count >= config.maxConnectionsPerIp) return next(new Error('TOO_MANY_CONNECTIONS'));
    connectionsPerIp.set(ip, count + 1);
    socket.data.ip = ip;
    next();
  });

  io.on('connection', (socket) => {
    const user = matchmaking.addUser({
      id: generateAnonymousId((id) => matchmaking.hasUser(id)),
      socketId: socket.id,
      displayName: generateDisplayName(),
    });
    const userId = user.id;

    // Reject unknown events and flooding before any handler runs.
    socket.use(([event], next) => {
      if (!KNOWN_CLIENT_EVENTS.has(event)) return next(new Error('INVALID_EVENT'));
      if (!limiters.any.consume(socket.id)) return next(new Error('RATE_LIMITED'));
      next();
    });
    socket.on('error', (err) => emitError(socket.id, err.message));

    /**
     * Registers a handler with optional rate limiting, an optional ack
     * callback and a safety net so one bad event never crashes the server.
     */
    function handle(event, limiter, handler) {
      socket.on(event, async (...args) => {
        const ack = typeof args.at(-1) === 'function' ? args.pop() : null;
        const reply = (data) => ack?.(data);
        const fail = (code) => {
          if (ack) ack({ ok: false, error: { code, message: ERRORS[code] ?? ERRORS.SERVER_ERROR } });
          else emitError(socket.id, code);
        };

        if (limiter && !limiter.consume(socket.id)) return fail('RATE_LIMITED');
        // The user may have been removed by a disconnect while this was queued.
        if (!matchmaking.hasUser(userId)) return;

        try {
          await handler(args[0], { reply, fail });
        } catch (err) {
          console.error(`[socket] ${event} failed:`, err.message);
          fail('SERVER_ERROR');
        }
      });
    }

    handle(CLIENT_EVENTS.FIND_STRANGER, limiters.matchmaking, () => {
      startSearch(userId, socket.id);
    });

    handle(CLIENT_EVENTS.NEXT_STRANGER, limiters.matchmaking, () => {
      endChatFor(userId, 'next');
      startSearch(userId, socket.id);
    });

    handle(CLIENT_EVENTS.LEAVE_CHAT, null, () => {
      matchmaking.cancelSearch(userId);
      endChatFor(userId, 'left');
      socket.emit(SERVER_EVENTS.CHAT_ENDED, { reason: 'left' });
    });

    handle(CLIENT_EVENTS.SEND_MESSAGE, limiters.message, (payload, { reply, fail }) => {
      const current = matchmaking.getUser(userId);
      if (current.status !== 'chatting') return fail('NOT_IN_CHAT');

      const result = sanitizeMessage(payload);
      if (!result.ok) return fail(result.code);

      const message = { id: randomUUID(), text: result.text, timestamp: Date.now() };
      socket.to(current.roomId).emit(SERVER_EVENTS.RECEIVE_MESSAGE, message);
      reply({ ok: true, message });
    });

    for (const [clientEvent, serverEvent] of [
      [CLIENT_EVENTS.TYPING, SERVER_EVENTS.STRANGER_TYPING],
      [CLIENT_EVENTS.STOP_TYPING, SERVER_EVENTS.STRANGER_STOP_TYPING],
    ]) {
      // Typing events are best-effort: silently ignored when not in a chat.
      handle(clientEvent, limiters.typing, () => {
        const { roomId } = matchmaking.getUser(userId);
        if (roomId) socket.to(roomId).emit(serverEvent);
      });
    }

    handle(CLIENT_EVENTS.REPORT_USER, limiters.moderation, async (payload, { reply, fail }) => {
      const reason = validateReportReason(payload);
      if (!reason) return fail('INVALID_REASON');

      const targetId = matchmaking.getModerationTarget(userId);
      if (!targetId) return fail('NO_TARGET');
      // Already reported this person this session — acknowledge without duplicating.
      if (!matchmaking.markReported(userId, targetId)) return reply({ ok: true });

      try {
        await createReport({ reporterId: userId, reportedUserId: targetId, reason });
        reply({ ok: true });
      } catch (err) {
        // Allow a retry once storage is back.
        matchmaking.getUser(userId)?.reported.delete(targetId);
        if (err instanceof ReportsUnavailableError) return fail('REPORTS_UNAVAILABLE');
        throw err;
      }
    });

    handle(CLIENT_EVENTS.BLOCK_USER, limiters.moderation, (payload, { reply, fail }) => {
      const result = matchmaking.blockPartner(userId);
      if (!result) return fail('NO_TARGET');

      if (result.ended) {
        io.in(result.ended.roomId).socketsLeave(result.ended.roomId);
        // The blocked person is only told the stranger left.
        if (result.ended.partner) {
          io.to(result.ended.partner.socketId).emit(SERVER_EVENTS.STRANGER_DISCONNECTED, {
            reason: 'left',
          });
        }
      }
      socket.emit(SERVER_EVENTS.CHAT_ENDED, { reason: 'blocked' });
      reply({ ok: true });
    });

    socket.on('disconnect', () => {
      const ended = matchmaking.removeUser(userId);
      if (ended) {
        io.in(ended.roomId).socketsLeave(ended.roomId);
        if (ended.partner) {
          io.to(ended.partner.socketId).emit(SERVER_EVENTS.STRANGER_DISCONNECTED, {
            reason: 'disconnected',
          });
        }
      }

      for (const limiter of Object.values(limiters)) limiter.reset(socket.id);
      const remaining = (connectionsPerIp.get(socket.data.ip) ?? 1) - 1;
      if (remaining > 0) connectionsPerIp.set(socket.data.ip, remaining);
      else connectionsPerIp.delete(socket.data.ip);
    });
  });

  // Periodically pair users whose cooldowns expired and time out long searches.
  const sweep = setInterval(() => {
    for (const match of matchmaking.matchWaitingUsers()) notifyMatch(match);
    for (const expired of matchmaking.expireSearches(config.matchTimeoutMs)) {
      emitError(expired.socketId, 'MATCH_TIMEOUT');
    }
  }, SWEEP_INTERVAL_MS);
  sweep.unref();

  return () => clearInterval(sweep);
}
