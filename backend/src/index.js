import os from 'node:os';
import { createApp } from './app.js';
import { config } from './config.js';
import { escalateOverdue } from './workflow.js';

// Addresses a phone on the same Wi-Fi can use to reach this laptop
const lanUrls = () =>
  Object.values(os.networkInterfaces())
    .flat()
    .filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254'))
    .map((a) => `http://${a.address}:${config.port}`);

createApp().listen(config.port, () => {
  console.log(`CampusFix API listening on http://localhost:${config.port}${config.demoMode ? ' (demo mode)' : ''}`);
  for (const url of lanUrls()) console.log(`  on this Wi-Fi: ${url}`);
});

// Escalation job (FR-09, NFR-05): check deadlines on start-up and then on a fixed interval
const tick = () =>
  escalateOverdue()
    .then((n) => n && console.log(`escalated ${n} overdue issue(s)`))
    .catch((err) => console.error('escalation check failed', err));
tick();
setInterval(tick, config.escalationIntervalMs);
