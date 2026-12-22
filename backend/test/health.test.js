import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

test('GET /api/health returns ok', async () => {
  const res = await request(createApp()).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('unknown non-page route returns 404 JSON', async () => {
  // GET falls back to the website's index.html so phone deep links work; other methods still 404
  const res = await request(createApp()).post('/nope');
  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'Not found');
});

test('API routes need a login', async () => {
  const res = await request(createApp()).get('/api/queue');
  assert.equal(res.status, 401);
});

test('the security policy lets the report form open camera photos (blob: images)', async () => {
  const res = await request(createApp()).get('/api/health');
  const imgSrc = res.headers['content-security-policy'].split(';').find((d) => d.trim().startsWith('img-src'));
  assert.match(imgSrc, /blob:/);
  assert.match(imgSrc, /data:/);
});
