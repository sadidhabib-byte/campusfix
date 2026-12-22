// End-to-end tests of the issue workflow against the seeded database (FR-01, FR-06, FR-08, FR-09, NFR-02).
import { before, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.DEMO_MODE = '1';
const { createApp } = await import('../src/app.js');
const app = createApp();
const tokens = {};

const login = async (loginId) => {
  const res = await request(app).post('/api/auth/login').send({ loginId, password: 'campusfix123' });
  assert.equal(res.status, 200, `login ${loginId}`);
  return res.body.token;
};
const as = (who) => ({
  get: (url) => request(app).get(url).set('Authorization', `Bearer ${tokens[who]}`),
  post: (url, body = {}) => request(app).post(url).set('Authorization', `Bearer ${tokens[who]}`).send(body),
});

before(async () => {
  for (const id of ['s-7-b-1', 'teacher-7-b', 'teacher-6-a', 'coord-middle', 'staff-maint', 'staff-it', 'principal']) {
    tokens[id] = await login(id);
  }
});

test('wrong password gets one generic error', async () => {
  const res = await request(app).post('/api/auth/login').send({ loginId: 's-7-b-1', password: 'nope' });
  assert.equal(res.status, 401);
  assert.equal(res.body.error, 'Wrong ID or password.');
});

test('title and description are required', async () => {
  const res = await as('s-7-b-1').post('/api/issues', { title: '', description: 'x' });
  assert.equal(res.status, 400);
});

test('a teacher’s own report starts at L2', async () => {
  const res = await as('teacher-7-b').post('/api/issues', { title: 'Broken window in 7-B', description: 'Glass is cracked', priority: 'URGENT' });
  assert.equal(res.status, 201);
  assert.equal(res.body.level, 'L2_COORDINATOR');
});

test('full route: L1 → L2 → L3 → missed deadline → Principal → resolved', async () => {
  const meta = (await as('s-7-b-1').get('/api/meta')).body;
  const room = meta.locations.find((l) => l.name === 'Class 7-B').id;
  const electrical = meta.categories.find((c) => c.name === 'Electrical').id;
  const maintenance = meta.departments.find((d) => d.name === 'Maintenance').id;

  let res = await as('s-7-b-1').post('/api/issues', {
    title: 'Ceiling fan in Class 7-B is sparking', description: 'Sparks and a burning smell', locationId: room, categoryId: electrical, priority: 'URGENT',
  });
  assert.equal(res.status, 201);
  const { code } = res.body;
  assert.match(code, /^CF-\d{4}$/);
  assert.equal(res.body.level, 'L1_CLASS_TEACHER');

  // Only the class teacher of 7-B may act at L1
  assert.equal((await as('s-7-b-1').post(`/api/issues/${code}/forward`)).status, 409);
  assert.equal((await as('teacher-6-a').post(`/api/issues/${code}/forward`)).status, 409);
  assert.ok((await as('teacher-7-b').get('/api/queue')).body.some((i) => i.code === code), 'in the L1 queue');

  res = await as('teacher-7-b').post(`/api/issues/${code}/forward`);
  assert.equal(res.body.level, 'L2_COORDINATOR');

  res = await as('coord-middle').post(`/api/issues/${code}/assign`, { departmentId: maintenance });
  assert.equal(res.body.level, 'L3_DEPARTMENT');
  assert.equal(res.body.status, 'ASSIGNED');

  // IT cannot work on a Maintenance job
  assert.equal((await as('staff-it').post(`/api/issues/${code}/start`)).status, 409);

  // Maintenance misses the 2 h urgent deadline
  res = await as('principal').post('/api/demo/advance', { hours: 2 });
  assert.equal(res.status, 200);
  res = await as('principal').get(`/api/issues/${code}`);
  assert.equal(res.body.level, 'PRINCIPAL');
  assert.ok(res.body.events.some((e) => e.type === 'ESCALATED' && e.actor === 'System'));
  assert.deepEqual(res.body.actions, ['assign']);

  res = await as('principal').post(`/api/issues/${code}/assign`, { departmentId: maintenance });
  assert.equal(res.body.level, 'L3_DEPARTMENT');

  await as('staff-maint').post(`/api/issues/${code}/start`);
  res = await as('staff-maint').post(`/api/issues/${code}/resolve`, { note: 'Replaced the capacitor' });
  assert.equal(res.body.status, 'RESOLVED');
  assert.equal(res.body.dueAt, null);

  // The reporter sees the whole history
  res = await as('s-7-b-1').get(`/api/issues/${code}`);
  assert.deepEqual(
    res.body.events.map((e) => e.type),
    ['CREATED', 'FORWARDED', 'ASSIGNED', 'ESCALATED', 'ASSIGNED', 'STATUS_CHANGED', 'RESOLVED'],
  );
});

test('an L1 miss moves the issue to the coordinator', async () => {
  const res = await as('s-7-b-1').post('/api/issues', { title: 'Lights flickering in 7-B', description: 'Two tube lights', priority: 'URGENT' });
  await as('principal').post('/api/demo/advance', { hours: 2 });
  const after = await as('coord-middle').get(`/api/issues/${res.body.code}`);
  assert.equal(after.body.level, 'L2_COORDINATOR');
  assert.deepEqual(after.body.actions, ['assign', 'reject']);
});

test('rejecting needs a reason', async () => {
  const res = await as('s-7-b-1').post('/api/issues', { title: 'test', description: 'asdf' });
  assert.equal((await as('teacher-7-b').post(`/api/issues/${res.body.code}/reject`, {})).status, 400);
  const ok = await as('teacher-7-b').post(`/api/issues/${res.body.code}/reject`, { reason: 'Test message' });
  assert.equal(ok.body.status, 'REJECTED');
});

test('photos: only images are accepted, and proof of the fix is kept apart', async () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const bad = await as('s-7-b-1').post('/api/issues', { title: 'Broken door', description: 'Hinge snapped', photos: ['javascript:alert(1)'] });
  assert.equal(bad.status, 400);
  assert.equal((await as('s-7-b-1').post('/api/issues', { title: 'Broken door', description: 'Hinge snapped', photos: [png, png, png, png] })).status, 400);

  const res = await as('s-7-b-1').post('/api/issues', { title: 'Broken door handle', description: 'Hinge snapped', photos: [png] });
  assert.equal(res.status, 201);
  const { code } = res.body;
  assert.deepEqual(res.body.photos, [png]);
  assert.deepEqual(res.body.proofPhotos, []);

  const maintenance = (await as('s-7-b-1').get('/api/meta')).body.departments.find((d) => d.name === 'Maintenance').id;
  await as('teacher-7-b').post(`/api/issues/${code}/forward`);
  await as('coord-middle').post(`/api/issues/${code}/assign`, { departmentId: maintenance });
  await as('staff-maint').post(`/api/issues/${code}/start`);
  assert.equal((await as('staff-maint').post(`/api/issues/${code}/resolve`, { proof: 'not a photo' })).status, 400);
  const done = await as('staff-maint').post(`/api/issues/${code}/resolve`, { proof: png });
  assert.equal(done.body.status, 'RESOLVED');
  assert.deepEqual(done.body.photos, [png], 'the reporter sees their own photo…');
  assert.deepEqual(done.body.proofPhotos, [png], '…and the proof of the fix separately');
});
