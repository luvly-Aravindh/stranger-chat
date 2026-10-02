import 'dotenv/config';

function toPositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function toOriginList(value) {
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: toPositiveInt(process.env.PORT, 5000),
  // Comma-separated list, e.g. "https://stranger-chat.vercel.app,http://localhost:5173"
  clientUrls: toOriginList(process.env.CLIENT_URL || 'http://localhost:5173'),
  mongoUri: process.env.MONGODB_URI || '',
  // Optional. Enables GET /api/reports for moderators when set.
  adminApiKey: process.env.ADMIN_API_KEY || '',
  // Set to "true" when running behind a reverse proxy (Render, Railway, Fly, Nginx…)
  trustProxy: process.env.TRUST_PROXY === 'true',
  maxConnectionsPerIp: toPositiveInt(process.env.MAX_CONNECTIONS_PER_IP, 5),
  matchTimeoutMs: toPositiveInt(process.env.MATCH_TIMEOUT_MS, 2 * 60 * 1000),
});
