import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { createStatsController } from './controllers/statsController.js';
import { createReportRoutes } from './routes/reportRoutes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

export function createApp({ config, matchmaking }) {
  const app = express();
  const stats = createStatsController(matchmaking);

  if (config.trustProxy) app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet());
  app.use(cors({ origin: config.clientUrls }));
  app.use(express.json({ limit: '10kb' }));
  app.use(
    '/api',
    rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false }),
  );

  app.get('/', (req, res) => res.json({ name: 'Stranger Chat API', status: 'ok' }));
  app.get('/health', stats.health);
  app.get('/api/stats', stats.stats);
  app.use('/api/reports', createReportRoutes(config));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
