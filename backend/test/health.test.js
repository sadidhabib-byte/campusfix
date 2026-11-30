import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

test('GET /api/health returns ok', async () => {
  const res = await request(createApp()).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('unknown route returns 404 JSON', async () => {
  const res = await request(createApp()).get('/nope');
  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'Not found');
});

test('API routes need a login', async () => {
  const res = await request(createApp()).get('/api/queue');
  assert.equal(res.status, 401);
});
