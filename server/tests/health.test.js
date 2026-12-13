import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';

test('GET /api/health returns 503 degraded when MongoDB is disconnected', async () => {
  process.env.NODE_ENV = 'test';
  const app = createApp(loadConfig());

  const res = await request(app).get('/api/health');
  assert.equal(res.status, 503);
  assert.equal(res.body.data.status, 'degraded');
  assert.equal(res.body.data.database, 'disconnected');
});

test('Unknown API route returns 404 in standard error envelope', async () => {
  process.env.NODE_ENV = 'test';
  const app = createApp(loadConfig());

  const res = await request(app).get('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.match(res.body.error.message, /Route not found/);
});
