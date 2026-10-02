import { isDatabaseReady } from '../config/database.js';
import { Report } from '../models/Report.js';

export class ReportsUnavailableError extends Error {
  constructor() {
    super('Report storage is unavailable');
    this.name = 'ReportsUnavailableError';
  }
}

export async function createReport({ reporterId, reportedUserId, reason }) {
  if (!isDatabaseReady()) throw new ReportsUnavailableError();
  const report = await Report.create({ reporterId, reportedUserId, reason });
  return { id: report.id, createdAt: report.createdAt };
}

export async function listReports({ limit = 50 } = {}) {
  if (!isDatabaseReady()) throw new ReportsUnavailableError();
  return Report.find().sort({ createdAt: -1 }).limit(limit).lean();
}
