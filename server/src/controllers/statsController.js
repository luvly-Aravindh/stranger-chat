import { isDatabaseReady } from '../config/database.js';

export function createStatsController(matchmaking) {
  return {
    health(req, res) {
      res.json({ status: 'ok', database: isDatabaseReady() ? 'connected' : 'unavailable' });
    },

    stats(req, res) {
      const { online, waiting } = matchmaking.stats();
      res.json({ online, waiting });
    },
  };
}
