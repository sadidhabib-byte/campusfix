import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { prisma } from './db.js';
import { authRouter } from './auth.js';
import { api, demo } from './routes.js';
import { admin } from './admin.js';

export function createApp() {
  const app = express();

  // The pilot demo is served over plain http on the local network, so browsers must not upgrade requests to https
  // blob: images: the report form opens a camera photo from the user's own device to shrink it before upload
  app.use(helmet({
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: null, imgSrc: ["'self'", 'data:', 'blob:'] } },
    strictTransportSecurity: false,
  }));
  // Bearer-token auth, no cookies: any origin may call the API (the Android app runs from its own origin)
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '25mb' })); // up to 3 photos of 5 MB each, sent as data URLs

  // Liveness: does not touch the database, so CI can run it without Postgres.
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'campusfix-api', time: new Date().toISOString(), demoMode: config.demoMode, showLogins: config.showLogins });
  });

  // Readiness: confirms the database is reachable and seeded.
  app.get('/api/health/db', async (req, res) => {
    try {
      const [users, policies] = await Promise.all([prisma.user.count(), prisma.slaPolicy.count()]);
      res.json({ status: 'ok', users, slaPolicies: policies, demoMode: config.demoMode });
    } catch (err) {
      res.status(503).json({ status: 'error', message: err.message });
    }
  });

  app.use('/api/auth', authRouter);
  if (config.demoMode) app.use('/api/demo', demo);
  app.use('/api/admin', admin);
  app.use('/api', api);

  // Serve the built website from the same port, so a phone on the same Wi-Fi needs only one address.
  // Any other GET falls back to index.html so React Router can handle deep links like /issues/CF-0006.
  if (config.frontendDist && fs.existsSync(path.join(config.frontendDist, 'index.html'))) {
    app.use(express.static(config.frontendDist));
    app.get('/{*page}', (req, res) => res.sendFile(path.join(config.frontendDist, 'index.html')));
  }

  app.use((req, res) => res.status(404).json({ error: 'Not found' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (!err.expose) console.error(err);
    res.status(err.status || 500).json({ error: err.expose ? err.message : 'Internal server error' });
  });

  return app;
}
