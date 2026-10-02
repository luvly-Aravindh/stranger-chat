import { Router } from 'express';
import { getReports } from '../controllers/reportController.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

// Reports are *submitted* over Socket.IO (report_user). This router only
// exposes a moderator endpoint for reading them.
export function createReportRoutes({ adminApiKey }) {
  const router = Router();
  router.get('/', requireAdmin(adminApiKey), getReports);
  return router;
}
