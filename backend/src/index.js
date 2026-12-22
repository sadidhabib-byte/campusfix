import os from 'node:os';
import { createApp } from './app.js';
import { config } from './config.js';
import { escalateOverdue, sendReminders } from './workflow.js';
import { backfillAnalysis } from './analysis.js';
import { backupIfDue } from './backup.js';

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

// Deadline job (FR-09, NFR-05): escalate missed deadlines, then send 75% reminders, on start-up and on a fixed
// interval. It also fills in the AI fields of issues reported while the AI service was offline.
const tick = async () => {
  try {
    const escalated = await escalateOverdue();
    if (escalated) console.log(`escalated ${escalated} overdue issue(s)`);
    const reminded = await sendReminders();
    if (reminded) console.log(`sent ${reminded} deadline reminder(s)`);
  } catch (err) {
    console.error('deadline check failed', err);
  }
  try {
    const filled = await backfillAnalysis();
    if (filled) console.log(`AI analysed ${filled} earlier issue(s)`);
  } catch (err) {
    console.error('AI backfill failed', err);
  }
};
tick();
setInterval(tick, config.escalationIntervalMs);

// Daily backup: checked at start-up and every hour, so a PC that is switched off at night still gets one each day
const backup = async () => {
  if (config.backupDir === 'off') return;
  try {
    const file = await backupIfDue();
    if (file) console.log(`backup saved: ${file}`);
  } catch (err) {
    console.error('backup failed', err);
  }
};
setTimeout(backup, 60 * 1000); // after start-up work, so it never slows the first page
setInterval(backup, 60 * 60 * 1000);
