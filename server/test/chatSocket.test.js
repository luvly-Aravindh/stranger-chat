import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { io as connect } from 'socket.io-client';
import { MatchmakingService } from '../src/services/matchmaking.js';
import { registerChatSocket } from '../src/socket/chatSocket.js';

let httpServer;
let ioServer;
let stopSocket;
let url;
const clients = [];

before(async () => {
  httpServer = createServer();
  ioServer = new Server(httpServer, { maxHttpBufferSize: 16 * 1024 });
  stopSocket = registerChatSocket(ioServer, {
    matchmaking: new MatchmakingService(),
    config: { trustProxy: false, maxConnectionsPerIp: 50, matchTimeoutMs: 60_000 },
  });
  await new Promise((resolve) => httpServer.listen(0, resolve));
  url = `http://localhost:${httpServer.address().port}`;
});

after(async () => {
  clients.forEach((c) => c.disconnect());
  stopSocket();
  await ioServer.close();
});

async function client() {
  const socket = connect(url, { transports: ['websocket'], forceNew: true });
  clients.push(socket);
  await new Promise((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
  });
  return socket;
}

function once(socket, event, timeout = 2000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for "${event}"`)), timeout);
    socket.once(event, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

function expectNothing(socket, event, wait = 300) {
  return new Promise((resolve, reject) => {
    const handler = () => reject(new Error(`Unexpected "${event}"`));
    socket.once(event, handler);
    setTimeout(() => {
      socket.off(event, handler);
      resolve();
    }, wait);
  });
}

async function matchedPair() {
  const a = await client();
  const b = await client();
  const searching = once(a, 'searching');
  a.emit('find_stranger');
  await searching;
  const matchedA = once(a, 'matched');
  const matchedB = once(b, 'matched');
  b.emit('find_stranger');
  return { a, b, matchA: await matchedA, matchB: await matchedB };
}

const close = (...sockets) => sockets.forEach((s) => s.disconnect());

test('two strangers are matched without exposing internal IDs', async () => {
  const { a, b, matchA, matchB } = await matchedPair();
  assert.match(matchA.strangerName, /^Anonymous \w+$/);
  assert.equal(matchA.strangerName, matchB.yourName);
  assert.deepEqual(Object.keys(matchA).sort(), ['startedAt', 'strangerName', 'yourName']);
  close(a, b);
});

test('messages are delivered in real time and acknowledged to the sender', async () => {
  const { a, b } = await matchedPair();
  const received = once(b, 'receive_message');
  const ack = await a.emitWithAck('send_message', { text: '  Hey! <b>hi</b>‮  ' });
  const message = await received;

  assert.equal(ack.ok, true);
  assert.equal(message.text, 'Hey! <b>hi</b>');
  assert.equal(ack.message.id, message.id);
  assert.equal(typeof message.timestamp, 'number');
  close(a, b);
});

test('invalid, empty and too long messages are rejected', async () => {
  const { a, b } = await matchedPair();
  assert.equal((await a.emitWithAck('send_message', { text: '   ' })).error.code, 'EMPTY_MESSAGE');
  assert.equal((await a.emitWithAck('send_message', { text: 'x'.repeat(1001) })).error.code, 'MESSAGE_TOO_LONG');
  assert.equal((await a.emitWithAck('send_message', 'just a string')).error.code, 'INVALID_MESSAGE');
  assert.equal((await a.emitWithAck('send_message', { text: 42 })).error.code, 'INVALID_MESSAGE');
  close(a, b);
});

test('sending a message without a partner fails gracefully', async () => {
  const a = await client();
  const ack = await a.emitWithAck('send_message', { text: 'hello?' });
  assert.equal(ack.error.code, 'NOT_IN_CHAT');
  close(a);
});

test('typing indicators are relayed only to the stranger', async () => {
  const { a, b } = await matchedPair();
  const typing = once(b, 'stranger_typing');
  const selfEcho = expectNothing(a, 'stranger_typing');
  a.emit('typing');
  await Promise.all([typing, selfEcho]);

  const stopped = once(b, 'stranger_stop_typing');
  a.emit('stop_typing');
  await stopped;
  close(a, b);
});

test('next stranger notifies the partner and re-queues the user', async () => {
  const { a, b } = await matchedPair();
  const disconnected = once(b, 'stranger_disconnected');
  const searching = once(a, 'searching');
  a.emit('next_stranger');
  assert.deepEqual(await disconnected, { reason: 'next' });
  await searching;

  // A third user arrives and is matched with the waiting user.
  const c = await client();
  const matchedA = once(a, 'matched');
  c.emit('find_stranger');
  await matchedA;

  // The old partner no longer receives messages from that room.
  const leak = expectNothing(b, 'receive_message');
  await a.emitWithAck('send_message', { text: 'hi new person' });
  await leak;
  close(a, b, c);
});

test('closing the browser tells the stranger and frees the queue', async () => {
  const { a, b } = await matchedPair();
  const disconnected = once(b, 'stranger_disconnected');
  a.disconnect();
  assert.deepEqual(await disconnected, { reason: 'disconnected' });

  const lonely = await client();
  lonely.emit('find_stranger');
  await once(lonely, 'searching');
  lonely.disconnect();
  close(b);
});

test('leave_chat ends the chat for both sides', async () => {
  const { a, b } = await matchedPair();
  const disconnected = once(b, 'stranger_disconnected');
  const ended = once(a, 'chat_ended');
  a.emit('leave_chat');
  assert.deepEqual(await ended, { reason: 'left' });
  assert.deepEqual(await disconnected, { reason: 'left' });
  close(a, b);
});

test('blocking ends the chat and prevents rematching', async () => {
  const { a, b } = await matchedPair();
  const disconnected = once(b, 'stranger_disconnected');
  const ended = once(a, 'chat_ended');
  const ack = await a.emitWithAck('block_user');
  assert.equal(ack.ok, true);
  assert.deepEqual(await ended, { reason: 'blocked' });
  await disconnected;

  a.emit('find_stranger');
  await once(a, 'searching');
  b.emit('find_stranger');
  await once(b, 'searching');
  await expectNothing(a, 'matched', 500);
  close(a, b);
});

test('reports are validated and fail gracefully without a database', async () => {
  const { a, b } = await matchedPair();
  assert.equal((await a.emitWithAck('report_user', { reason: 'nope' })).error.code, 'INVALID_REASON');
  const ack = await a.emitWithAck('report_user', { reason: 'spam' });
  assert.equal(ack.error.code, 'REPORTS_UNAVAILABLE');
  close(a, b);
});

test('unknown events are rejected with a friendly error', async () => {
  const a = await client();
  const error = once(a, 'error');
  a.emit('drop_database', { please: true });
  assert.equal((await error).code, 'INVALID_EVENT');
  close(a);
});

test('message flooding is rate limited', async () => {
  const { a, b } = await matchedPair();
  const results = await Promise.all(
    Array.from({ length: 20 }, (_, i) => a.emitWithAck('send_message', { text: `spam ${i}` })),
  );
  assert.ok(results.some((r) => r.error?.code === 'RATE_LIMITED'));
  close(a, b);
});
