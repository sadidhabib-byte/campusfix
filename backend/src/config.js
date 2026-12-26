import { fileURLToPath } from 'node:url';

export const config = {
  port: Number(process.env.PORT || 4000),
  // '*' (default) allows any origin, which is safe here because auth is a bearer token, never a cookie
  corsOrigin: !process.env.CORS_ORIGIN || process.env.CORS_ORIGIN === '*' ? true : process.env.CORS_ORIGIN.split(','),
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  aiServiceUrl: process.env.AI_SERVICE_URL || 'http://localhost:8000',
  // How often the escalation job checks deadlines; NFR-05 needs at most 60 s
  escalationIntervalMs: Number(process.env.ESCALATION_INTERVAL_MS || 30000),
  // Demo controls (fast-forward the clock, reset sample data) for presenting the pilot. Never on in production.
  demoMode: process.env.DEMO_MODE === '1',
  // Login page lists every active account (ID and role) for quick testing. Anyone who can open the page sees the
  // list, so it is for testing only; demo mode turns it on as well.
  showLogins: process.env.SHOW_LOGINS === '1' || process.env.DEMO_MODE === '1',
  // Built website to serve on the same port (npm run build in frontend/); unset to serve the API only
  frontendDist: process.env.FRONTEND_DIST ?? fileURLToPath(new URL('../../frontend/dist', import.meta.url)),
  // Daily database backups (backup.js): the folder, or "off"; a synced folder (Google Drive, OneDrive) keeps a copy
  // off this PC. The newest BACKUP_KEEP backups are kept.
  backupDir: process.env.BACKUP_DIR || fileURLToPath(new URL('../../backups', import.meta.url)),
  backupKeep: Number(process.env.BACKUP_KEEP || 30),
};
