import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MatchmakingService } from '../src/services/matchmaking.js';

function setup(count, options) {
  const clock = { time: 1_000_000 };
  const mm = new MatchmakingService({ now: () => clock.time, ...options });
  const ids = Array.from({ length: count }, (_, i) => {
    mm.addUser({ id: `u${i}`, socketId: `s${i}`, displayName: `User ${i}` });
    return `u${i}`;
  });
  return { mm, clock, ids };
}

test('first user waits, second user is matched with them', () => {
  const { mm } = setup(2);
  assert.equal(mm.requestMatch('u0').status, 'searching');
  const result = mm.requestMatch('u1');
  assert.equal(result.status, 'matched');
  assert.deepEqual(result.match.users.map((u) => u.id).sort(), ['u0', 'u1']);
  assert.equal(mm.stats().waiting, 0);
  assert.equal(mm.getPartner('u0').id, 'u1');
});

test('a user is never matched with themselves and duplicate requests are ignored', () => {
  const { mm } = setup(1);
  assert.equal(mm.requestMatch('u0').status, 'searching');
  assert.equal(mm.requestMatch('u0').status, 'already_searching');
  assert.equal(mm.stats().waiting, 1);
  assert.deepEqual(mm.matchWaitingUsers(), []);
});

test('users in a chat cannot request another match until it ends', () => {
  const { mm } = setup(2);
  mm.requestMatch('u0');
  mm.requestMatch('u1');
  assert.equal(mm.requestMatch('u0').status, 'busy');
});

test('queue is first-come, first-served', () => {
  const { mm } = setup(3);
  mm.requestMatch('u0');
  mm.requestMatch('u1'); // matches u0
  mm.requestMatch('u2');
  assert.equal(mm.getPartner('u1').id, 'u0');
  assert.equal(mm.getUser('u2').status, 'searching');
});

test('disconnecting removes the user from the queue and ends their chat', () => {
  const { mm } = setup(3);
  mm.requestMatch('u2');
  mm.removeUser('u2');
  assert.equal(mm.stats().waiting, 0);

  mm.requestMatch('u0');
  mm.requestMatch('u1');
  const ended = mm.removeUser('u0');
  assert.equal(ended.partner.id, 'u1');
  assert.equal(mm.getUser('u1').status, 'idle');
  assert.equal(mm.stats().activeChats, 0);
  assert.equal(mm.stats().online, 1);
});

test('simultaneous "Next" does not immediately re-pair the same two users', () => {
  const { mm, clock } = setup(2);
  mm.requestMatch('u0');
  mm.requestMatch('u1');

  // Both press Next in the same tick.
  mm.endChat('u0');
  assert.equal(mm.requestMatch('u0').status, 'searching');
  mm.endChat('u1'); // already ended — no-op
  assert.equal(mm.requestMatch('u1').status, 'searching');
  assert.equal(mm.stats().waiting, 2);

  // Once the cooldown passes, the periodic sweep pairs them if nobody else came.
  clock.time += 20_000;
  assert.equal(mm.matchWaitingUsers().length, 1);
});

test('next user is matched with someone new while the previous partner waits', () => {
  const { mm } = setup(3);
  mm.requestMatch('u0');
  mm.requestMatch('u1');
  mm.endChat('u0');
  mm.requestMatch('u1');
  mm.requestMatch('u0');
  const result = mm.requestMatch('u2');
  assert.equal(result.status, 'matched');
  assert.equal(mm.getPartner('u2').id, 'u1');
});

test('blocked users are never re-matched in the same session', () => {
  const { mm, clock } = setup(2);
  mm.requestMatch('u0');
  mm.requestMatch('u1');
  const result = mm.blockPartner('u0');
  assert.equal(result.blockedId, 'u1');
  assert.equal(result.ended.partner.id, 'u1');

  mm.requestMatch('u0');
  mm.requestMatch('u1');
  clock.time += 60 * 60 * 1000;
  assert.deepEqual(mm.matchWaitingUsers(), []);
});

test('the previous partner can be blocked and reported after the chat ended', () => {
  const { mm } = setup(2);
  mm.requestMatch('u0');
  mm.requestMatch('u1');
  mm.endChat('u1');
  assert.equal(mm.getModerationTarget('u0'), 'u1');
  assert.equal(mm.markReported('u0', 'u1'), true);
  assert.equal(mm.markReported('u0', 'u1'), false);
  assert.equal(mm.blockPartner('u0').ended, null);
});

test('long searches time out and leave the queue', () => {
  const { mm, clock } = setup(1);
  mm.requestMatch('u0');
  clock.time += 1000;
  assert.deepEqual(mm.expireSearches(5000), []);
  clock.time += 5000;
  assert.deepEqual(mm.expireSearches(5000).map((u) => u.id), ['u0']);
  assert.equal(mm.getUser('u0').status, 'idle');
  assert.equal(mm.stats().waiting, 0);
});

test('cancelSearch only affects searching users', () => {
  const { mm } = setup(1);
  assert.equal(mm.cancelSearch('u0'), false);
  mm.requestMatch('u0');
  assert.equal(mm.cancelSearch('u0'), true);
  assert.equal(mm.stats().waiting, 0);
});
