import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { prisma } from './db.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '1mb' }));

  // Liveness: does not touch the database, so CI can run it without Postgres.
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'campusfix-api', time: new Date().toISOString() });
  });

  // Readiness: confirms the database is reachable and seeded.
  app.get('/api/health/db', async (req, res) => {
    try {
      const [users, policies] = await Promise.all([prisma.user.count(), prisma.slaPolicy.count()]);
      res.json({ status: 'ok', users, slaPolicies: policies });
    } catch (err) {
      res.status(503).json({ status: 'error', message: err.message });
    }
  });

  app.use((req, res) => res.status(404).json({ error: 'Not found' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({ error: err.expose ? err.message : 'Internal server error' });
  });

  return app;
}
