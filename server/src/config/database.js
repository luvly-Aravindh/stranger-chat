import mongoose from 'mongoose';

const RETRY_DELAY_MS = 30_000;
let retryTimer = null;

/**
 * Connects to MongoDB. The chat itself never depends on the database, so a
 * missing or failing connection only disables report persistence and the
 * server keeps running (retrying in the background).
 */
export async function connectDatabase(uri) {
  if (!uri) {
    console.warn('[db] MONGODB_URI is not set. Reports will not be persisted.');
    return false;
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log('[db] Connected to MongoDB');
    return true;
  } catch (err) {
    // Log only the message; the full error can contain the connection string.
    console.error(`[db] Connection failed: ${err.message}. Retrying in ${RETRY_DELAY_MS / 1000}s.`);
    retryTimer = setTimeout(() => connectDatabase(uri), RETRY_DELAY_MS);
    retryTimer.unref();
    return false;
  }
}

export function isDatabaseReady() {
  return mongoose.connection.readyState === 1;
}

export async function closeDatabase() {
  clearTimeout(retryTimer);
  await mongoose.disconnect();
}

mongoose.connection.on('disconnected', () => console.warn('[db] Disconnected from MongoDB'));
mongoose.connection.on('reconnected', () => console.log('[db] Reconnected to MongoDB'));
