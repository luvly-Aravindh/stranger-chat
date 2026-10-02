import mongoose from 'mongoose';
import { REPORT_REASONS } from '../utils/constants.js';

const REPORT_TTL_SECONDS = 60 * 60 * 24 * 90; // Reports expire automatically after 90 days.

const reportSchema = new mongoose.Schema(
  {
    // Temporary anonymous session IDs only — no IP addresses, names or message content.
    reporterId: { type: String, required: true, maxlength: 64 },
    reportedUserId: { type: String, required: true, maxlength: 64, index: true },
    reason: { type: String, required: true, enum: REPORT_REASONS },
    createdAt: { type: Date, default: Date.now, expires: REPORT_TTL_SECONDS },
  },
  {
    versionKey: false,
    // Fail fast instead of queueing writes forever when the database is down.
    bufferCommands: false,
  },
);

export const Report = mongoose.model('Report', reportSchema);
