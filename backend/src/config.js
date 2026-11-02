export const config = {
  port: Number(process.env.PORT || 4000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  aiServiceUrl: process.env.AI_SERVICE_URL || 'http://localhost:8000',
  // Demo mode compresses SLA time so an escalation can be shown live: 1 hour of SLA = 1 minute of real time.
  slaTimeScale: Number(process.env.SLA_TIME_SCALE || 1),
};
