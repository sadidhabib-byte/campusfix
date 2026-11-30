import { createApp } from './app.js';
import { config } from './config.js';
import { escalateOverdue } from './workflow.js';

createApp().listen(config.port, () => {
  console.log(`CampusFix API listening on http://localhost:${config.port}${config.demoMode ? ' (demo mode)' : ''}`);
});

// Escalation job (FR-09, NFR-05): check deadlines on start-up and then on a fixed interval
const tick = () =>
  escalateOverdue()
    .then((n) => n && console.log(`escalated ${n} overdue issue(s)`))
    .catch((err) => console.error('escalation check failed', err));
tick();
setInterval(tick, config.escalationIntervalMs);
