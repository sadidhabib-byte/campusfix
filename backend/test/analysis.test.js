// AI fields, moderation flags (PB-15) and deadline reminders against the seeded database, with a fake AI service
// so the tests need no model. Runs one file at a time (--test-concurrency=1) because the demo clock is shared.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import request from 'supertest';

process.env.DEMO_MODE = '1';
const { createApp } = await import('../src/app.js');
const { config } = await import('../src/config.js');
const { prisma } = await import('../src/db.js');
const { backfillAnalysis } = await import('../src/analysis.js');
const { sendReminders } = await import('../src/workflow.js');
const app = createApp();

// Fake AI service: fixed classification, a recognisable embedding, and "idiot" counts as abuse
const VECTOR = Array.from({ length: 384 }, (_, i) => (i === 0 ? 1 : 0));
const calls = [];
let aiUp = true;
const fakeAi = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', () => {
    const body = JSON.parse(raw || '{}');
    calls.push({ path: req.url, body });
    if (!aiUp) return res.writeHead(503).end();
    const reply = {
      '/classify': { category: 'Electrical', confidence: 0.91, priority: 'URGENT', priority_confidence: 0.8, ...(body.with_embedding ? { embedding: VECTOR } : {}) },
      '/moderate': /idiot/i.test(body.text) ? { flagged: true, score: 0.6, reasons: ['Insulting language'] } : { flagged: false, score: 0, reasons: [] },
      '/similar': { matches: (body.candidates ?? []).map((c) => ({ id: c.id, score: 0.9 })) },
    }[req.url];
    res.writeHead(reply ? 200 : 404, { 'Content-Type': 'application/json' }).end(JSON.stringify(reply ?? {}));
  });
});

const tokens = {};
const stamp = Date.now().toString(36);
const as = (who) => ({
  get: (url) => request(app).get(url).set('Authorization', `Bearer ${tokens[who]}`),
  post: (url, body = {}) => request(app).post(url).set('Authorization', `Bearer ${tokens[who]}`).send(body),
});
let meta;
let originalAiUrl;

before(async () => {
  await new Promise((resolve) => fakeAi.listen(0, '127.0.0.1', resolve));
  originalAiUrl = config.aiServiceUrl;
  config.aiServiceUrl = `http://127.0.0.1:${fakeAi.address().port}`;
  for (const id of ['s-7-b-1', 's-7-b-2', 'teacher-7-b', 'coord-middle', 'admin']) {
    tokens[id] = (await request(app).post('/api/auth/login').send({ loginId: id, password: 'campusfix123' })).body.token;
  }
  meta = (await as('s-7-b-1').get('/api/meta')).body;
});

after(async () => {
  config.aiServiceUrl = originalAiUrl;
  await new Promise((resolve) => fakeAi.close(resolve));
  await prisma.$disconnect();
});

const report = (who, title, extra = {}) =>
  as(who).post('/api/issues', {
    title, description: 'Reported in a test', priority: 'NORMAL',
    locationId: meta.locations.find((l) => l.name === 'Class 7-B').id,
    categoryId: meta.categories.find((c) => c.name === 'Cleanliness').id,
    ...extra,
  });

test('a new report stores the AI category, priority, confidence and embedding', async () => {
  const res = await report('s-7-b-1', `Switchboard hot ${stamp}`);
  assert.equal(res.status, 201);
  const row = await prisma.issue.findUnique({ where: { code: res.body.code }, include: { aiCategory: true } });
  assert.equal(row.aiCategory.name, 'Electrical');
  assert.equal(row.aiPriority, 'URGENT');
  assert.equal(row.aiConfidence, 0.91);
  assert.equal(row.embedding.length, 384);
  // The reporter's own choice is kept; the AI's suggestion sits next to it
  assert.equal(res.body.category, 'Cleanliness');
  assert.deepEqual(res.body.ai, { category: 'Electrical', priority: 'URGENT', confidence: 0.91 });
  assert.equal(await prisma.moderationFlag.count({ where: { issueId: row.id } }), 0, 'clean report, no flag');
});

test('the duplicate check sends stored embeddings instead of re-encoding them', async () => {
  const title = `Dusty fan blades ${stamp}`;
  const { code } = (await report('s-7-b-1', title)).body;
  calls.length = 0;
  const res = await as('s-7-b-2').post('/api/issues/similar', {
    title, description: 'Reported in a test', priority: 'NORMAL',
    locationId: meta.locations.find((l) => l.name === 'Class 7-B').id,
    categoryId: meta.categories.find((c) => c.name === 'Cleanliness').id,
  });
  assert.equal(res.body.source, 'ai');
  const sent = calls.find((c) => c.path === '/similar').body.candidates.find((c) => c.id === code);
  assert.equal(sent.vector.length, 384);
});

test('issues reported while the AI was down are filled in later', async () => {
  aiUp = false;
  const { code } = (await report('s-7-b-1', `Broken tap ${stamp}`)).body;
  assert.equal((await prisma.issue.findUnique({ where: { code } })).embedding.length, 0);
  aiUp = true;
  assert.ok((await backfillAnalysis(200)) >= 1);
  const row = await prisma.issue.findUnique({ where: { code } });
  assert.equal(row.embedding.length, 384);
  assert.equal(row.aiPriority, 'URGENT');
});

test('abuse is flagged for the admin, who can hide the report', async () => {
  const { code } = (await report('s-7-b-1', `The cleaner is an idiot ${stamp}`)).body;
  const adminInbox = (await as('admin').get('/api/notifications')).body;
  assert.ok(adminInbox.items.some((n) => n.code === code && n.message.includes('flagged')), 'admin told');

  assert.equal((await as('teacher-7-b').get('/api/admin/moderation')).status, 403);
  const flag = (await as('admin').get('/api/admin/moderation')).body.pending.find((f) => f.issue.code === code);
  assert.equal(flag.reason, 'Insulting language');
  assert.equal(flag.score, 0.6);
  assert.ok((await as('teacher-7-b').get('/api/queue')).body.some((i) => i.code === code), 'flagging alone hides nothing');

  assert.equal((await as('admin').post(`/api/admin/moderation/${flag.id}`, { decision: 'DELETE' })).status, 400);
  const res = await as('admin').post(`/api/admin/moderation/${flag.id}`, { decision: 'HIDDEN' });
  assert.equal(res.status, 200);
  assert.equal(res.body.decision, 'HIDDEN');
  assert.equal(res.body.reviewer, 'System Admin (demo)');
  assert.equal((await as('admin').post(`/api/admin/moderation/${flag.id}`, { decision: 'APPROVED' })).status, 409, 'decided once');

  assert.equal((await as('s-7-b-1').get(`/api/issues/${code}`)).status, 404, 'hidden from everyone');
  assert.ok(!(await as('teacher-7-b').get('/api/queue')).body.some((i) => i.code === code), 'out of the queue');
  const row = await prisma.issue.findUnique({ where: { code } });
  assert.equal(row.isHidden, true);
  assert.equal(row.status, 'REJECTED');
  assert.equal(row.dueAt, null, 'no longer escalates');
  assert.ok((await as('s-7-b-1').get('/api/notifications')).body.items.some((n) => n.code === code && n.message.includes('removed')));
});

test('an approved flag keeps the report as it is', async () => {
  const { code } = (await report('s-7-b-1', `Idiot-proof lock needed on the door ${stamp}`)).body;
  const flag = (await as('admin').get('/api/admin/moderation')).body.pending.find((f) => f.issue.code === code);
  await as('admin').post(`/api/admin/moderation/${flag.id}`, { decision: 'APPROVED' });
  const issue = (await as('s-7-b-1').get(`/api/issues/${code}`)).body;
  assert.equal(issue.status, 'SUBMITTED');
  assert.ok((await as('admin').get('/api/admin/moderation')).body.reviewed.some((f) => f.id === flag.id));
});

test('the owner is reminded once at 75% of the deadline, and again at the next level', async () => {
  const { code } = (await report('s-7-b-1', `Loose wire ${stamp}`)).body; // Normal: 24 h per level
  const reminders = async () => (await prisma.issueEvent.count({ where: { issue: { code }, type: 'REMINDER_SENT' } }));

  await as('admin').post('/api/demo/advance', { hours: 12 }); // 50%: too early
  assert.equal(await reminders(), 0);
  const res = await as('admin').post('/api/demo/advance', { hours: 6 }); // 75%
  assert.ok(res.body.reminders >= 1);
  assert.equal(await reminders(), 1);
  const inbox = (await as('teacher-7-b').get('/api/notifications')).body.items;
  assert.ok(inbox.some((n) => n.code === code && n.message.startsWith('Reminder')), 'class teacher reminded');

  await sendReminders();
  assert.equal(await reminders(), 1, 'never twice at the same level');
  const issue = (await as('s-7-b-1').get(`/api/issues/${code}`)).body;
  assert.ok(issue.events.some((e) => e.type === 'REMINDER_SENT' && e.actor === 'System'));

  await as('teacher-7-b').post(`/api/issues/${code}/forward`);
  assert.equal((await prisma.issue.findUnique({ where: { code } })).reminderSentAt, null, 'cleared for the new owner');
  await as('admin').post('/api/demo/advance', { hours: 18 });
  assert.equal(await reminders(), 2);
  assert.ok((await as('coord-middle').get('/api/notifications')).body.items.some((n) => n.code === code && n.message.startsWith('Reminder')));
});

// The real model rates every Bangla report ~97% alike (the fake AI's 0.9 for everything plays that part here),
// so Bangla reports must be compared by shared words and must not get an AI category
test('Bangla reports skip the English-only AI for categories and duplicates', async () => {
  const where = { locationId: meta.locations.find((l) => l.name === 'Class 7-B').id, categoryId: meta.categories.find((c) => c.name === 'Cleanliness').id, priority: 'NORMAL' };
  const res = await report('s-7-b-1', `পানির কল ভেঙে গেছে ${stamp}`, { description: 'বাথরুমের পানির কল দিয়ে সারাদিন পানি পড়ছে' });
  assert.equal(res.status, 201);
  const row = await prisma.issue.findUnique({ where: { code: res.body.code } });
  assert.equal(row.aiCategoryId, null, 'no AI category guess for Bangla');
  assert.equal(row.aiPriority, null);
  assert.equal(row.embedding.length, 384, 'embedding still stored, so the backfill does not retry it');

  const suggest = await as('s-7-b-2').post('/api/ai/suggest', { title: 'ফ্যান ঘুরছে না', description: 'শ্রেণিকক্ষের ফ্যান বন্ধ' });
  assert.equal(suggest.body.source, 'language');

  calls.length = 0;
  const unrelated = await as('s-7-b-2').post('/api/issues/similar', { title: 'ফ্যান ঘুরছে না', description: 'শ্রেণিকক্ষের ফ্যান বন্ধ', ...where });
  assert.equal(unrelated.body.source, 'language');
  assert.ok(!unrelated.body.matches.some((m) => m.code === res.body.code), 'a different Bangla problem is not a duplicate');
  assert.ok(!calls.some((c) => c.path === '/similar'), 'Bangla text never goes to the AI duplicate check');

  const same = await as('s-7-b-2').post('/api/issues/similar', { title: `পানির কল ভেঙে গেছে ${stamp}`, description: 'কল দিয়ে পানি পড়ছে', ...where });
  assert.ok(same.body.matches.some((m) => m.code === res.body.code), 'the same Bangla problem is found by shared words');

  // An English report is never matched to the Bangla one through the AI either
  calls.length = 0;
  await as('s-7-b-2').post('/api/issues/similar', { title: 'Tap is broken', description: 'Water keeps running', ...where });
  const sent = calls.find((c) => c.path === '/similar');
  assert.ok(!sent || !sent.body.candidates.some((c) => c.id === res.body.code));
});
