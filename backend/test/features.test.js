// Runs one file at a time (--test-concurrency=1): the demo clock is shared, so files must not overlap.
// Sprint 3 features against the seeded database: notifications (PB-10), duplicate check + support (PB-09, PB-14),
// AI suggestion fallback (PB-08), Principal oversight (PB-11) and admin basics (PB-12).
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.DEMO_MODE = '1';
process.env.AI_SERVICE_URL = 'http://127.0.0.1:9'; // nothing listens here: exercises the fallbacks
const { createApp } = await import('../src/app.js');
const app = createApp();
const tokens = {};
const stamp = Date.now().toString(36);

const login = async (loginId, password = 'campusfix123') => request(app).post('/api/auth/login').send({ loginId, password });
const as = (who) => ({
  get: (url) => request(app).get(url).set('Authorization', `Bearer ${tokens[who]}`),
  post: (url, body = {}) => request(app).post(url).set('Authorization', `Bearer ${tokens[who]}`).send(body),
  put: (url, body = {}) => request(app).put(url).set('Authorization', `Bearer ${tokens[who]}`).send(body),
  patch: (url, body = {}) => request(app).patch(url).set('Authorization', `Bearer ${tokens[who]}`).send(body),
});
let meta;
let originalDeadlines;

before(async () => {
  for (const id of ['s-7-b-1', 's-7-b-2', 'teacher-7-b', 'coord-middle', 'staff-maint', 'principal', 'admin']) {
    tokens[id] = (await login(id)).body.token;
  }
  meta = (await as('s-7-b-1').get('/api/meta')).body;
  originalDeadlines = meta.deadlines;
});

after(async () => {
  await as('admin').put('/api/admin/deadlines', originalDeadlines);
  const { prisma } = await import('../src/db.js');
  await prisma.user.deleteMany({ where: { loginId: { startsWith: 'test-' } } });
  await prisma.$disconnect();
});

const report = (who, title, extra = {}) =>
  as(who).post('/api/issues', {
    title, description: 'Reported in a test', priority: 'NORMAL',
    locationId: meta.locations.find((l) => l.name === 'Class 7-B').id,
    categoryId: meta.categories.find((c) => c.name === 'Electrical').id,
    ...extra,
  });

test('every hand-off notifies the right people', async () => {
  const { code } = (await report('s-7-b-1', `Tube light buzzing ${stamp}`)).body;
  const teacherInbox = (await as('teacher-7-b').get('/api/notifications')).body;
  assert.ok(teacherInbox.items.some((n) => n.code === code && n.message.startsWith('New issue')), 'class teacher told');
  assert.ok(teacherInbox.unread >= 1);

  await as('teacher-7-b').post(`/api/issues/${code}/forward`);
  const studentInbox = (await as('s-7-b-1').get('/api/notifications')).body;
  assert.ok(studentInbox.items.some((n) => n.code === code && n.message.includes('verified')), 'reporter told');
  assert.ok((await as('coord-middle').get('/api/notifications')).body.items.some((n) => n.code === code), 'coordinator told');

  await as('s-7-b-1').post('/api/notifications/read');
  assert.equal((await as('s-7-b-1').get('/api/notifications')).body.unread, 0);
});

test('an escalation tells the reporter, the new owner and who missed it', async () => {
  const { code } = (await report('s-7-b-1', `Socket sparking ${stamp}`, { priority: 'URGENT' })).body;
  await as('principal').post('/api/demo/advance', { hours: 2 });
  const msgs = async (who) => (await as(who).get('/api/notifications')).body.items.filter((n) => n.code === code).map((n) => n.message);
  assert.ok((await msgs('teacher-7-b')).some((m) => m.startsWith('You missed')));
  assert.ok((await msgs('coord-middle')).some((m) => m.includes('escalated to you')));
  assert.ok((await msgs('s-7-b-1')).some((m) => m.includes('moved up')));
});

test('similar open issues are found, and a student can support one instead', async () => {
  const title = `Projector cable broken ${stamp}`;
  const { code } = (await report('s-7-b-1', title)).body;
  const res = await as('s-7-b-2').post('/api/issues/similar', {
    title, description: 'Reported in a test', priority: 'NORMAL',
    locationId: meta.locations.find((l) => l.name === 'Class 7-B').id,
    categoryId: meta.categories.find((c) => c.name === 'Electrical').id,
  });
  assert.equal(res.body.source, 'keywords', 'falls back when the AI service is down');
  assert.ok(res.body.matches.some((m) => m.code === code));

  let issue = (await as('s-7-b-2').post(`/api/issues/${code}/support`)).body;
  assert.equal(issue.supporters, 1);
  assert.equal(issue.supportedByMe, true);
  issue = (await as('s-7-b-2').post(`/api/issues/${code}/support`)).body;
  assert.equal(issue.supporters, 0, 'posting again removes the support');
});

test('AI suggestion reports unavailable instead of waiting', async () => {
  const res = await as('s-7-b-1').post('/api/ai/suggest', { title: 'Fan sparking', description: 'smells burnt' });
  assert.equal(res.status, 200);
  assert.equal(res.body.source, 'unavailable');
});

test('oversight shows levels, missed deadlines and is Principal-only', async () => {
  assert.equal((await as('s-7-b-1').get('/api/oversight')).status, 403);
  const res = await as('principal').get('/api/oversight');
  assert.equal(res.status, 200);
  assert.deepEqual(Object.keys(res.body.openByLevel), ['L1_CLASS_TEACHER', 'L2_COORDINATOR', 'L3_DEPARTMENT', 'PRINCIPAL']);
  const missed = res.body.missed.find((m) => m.title === `Socket sparking ${stamp}` && m.level === 'L1_CLASS_TEACHER');
  assert.equal(missed.who, 'Class Teacher 7-B (demo)');
  assert.equal(missed.movedTo, 'L2_COORDINATOR');
});

test('admin edits deadlines; others cannot', async () => {
  assert.equal((await as('principal').put('/api/admin/deadlines', { URGENT: 3 })).status, 403);
  assert.equal((await as('admin').put('/api/admin/deadlines', { URGENT: 0 })).status, 400);
  const res = await as('admin').put('/api/admin/deadlines', { URGENT: 3 });
  assert.equal(res.body.URGENT, 3);
});

test('admin adds, deactivates and resets a user', async () => {
  const loginId = `test-${stamp}`;
  const classroomId = (await as('admin').get('/api/admin/structure')).body.classrooms.find((c) => c.name === '7-B').id;
  assert.equal((await as('admin').post('/api/admin/users', { loginId, name: 'Test Student', role: 'STUDENT', password: 'abc' })).status, 400);
  const created = await as('admin').post('/api/admin/users', { loginId, name: 'Test Student', role: 'STUDENT', password: 'first-pass', classroomId });
  assert.equal(created.status, 201);
  assert.equal(created.body.place, '7-B');
  assert.equal((await as('admin').post('/api/admin/users', { loginId, name: 'Again', role: 'STUDENT', password: 'first-pass', classroomId })).status, 409);
  assert.equal((await login(loginId, 'first-pass')).status, 200);

  await as('admin').patch(`/api/admin/users/${created.body.id}`, { isActive: false });
  assert.equal((await login(loginId, 'first-pass')).status, 401, 'deactivated users cannot log in');

  await as('admin').patch(`/api/admin/users/${created.body.id}`, { isActive: true });
  await as('admin').post(`/api/admin/users/${created.body.id}/password`, { password: 'second-pass' });
  assert.equal((await login(loginId, 'first-pass')).status, 401);
  assert.equal((await login(loginId, 'second-pass')).status, 200);
});
