import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { closeDatabase, connectDatabase } from './config/database.js';
import { MatchmakingService } from './services/matchmaking.js';
import { registerChatSocket } from './socket/chatSocket.js';

const matchmaking = new MatchmakingService();
const app = createApp({ config: env, matchmaking });
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: env.clientUrls },
  // CORS is not enforced by browsers for WebSockets, so check the origin
  // explicitly. Requests without an Origin header are non-browser clients.
  allowRequest: (req, callback) => {
    const { origin } = req.headers;
    callback(null, !origin || env.clientUrls.includes(origin));
  },
  // Chat payloads are tiny; reject anything large outright.
  maxHttpBufferSize: 16 * 1024,
  // Detect dropped connections (closed laptop, lost signal) within ~20s.
  pingInterval: 10_000,
  pingTimeout: 10_000,
});

const stopSocket = registerChatSocket(io, { matchmaking, config: env });

httpServer.listen(env.port, () => {
  console.log(`[server] Listening on port ${env.port} (${env.nodeEnv})`);
  console.log(`[server] Allowed client origins: ${env.clientUrls.join(', ')}`);
});

connectDatabase(env.mongoUri);

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[server] ${signal} received, shutting down…`);
  stopSocket();
  io.close();
  await closeDatabase().catch(() => {});
  httpServer.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled promise rejection:', reason instanceof Error ? reason.message : reason);
});
