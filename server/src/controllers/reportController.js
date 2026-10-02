import { listReports, ReportsUnavailableError } from '../services/reportService.js';

export async function getReports(req, res, next) {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 50, 1), 200);
  try {
    const reports = await listReports({ limit });
    res.json({ reports });
  } catch (err) {
    if (err instanceof ReportsUnavailableError) {
      return res.status(503).json({ error: 'Report storage is unavailable.' });
    }
    next(err);
  }
}
