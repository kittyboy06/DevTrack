import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';

let mongod;
let app;

before(async () => {
  process.env.NODE_ENV = 'test';
  mongod = await MongoMemoryServer.create();
  await connectDatabase(mongod.getUri());
  app = createApp(loadConfig());
});

after(async () => {
  await disconnectDatabase();
  if (mongod) {
    await mongod.stop();
  }
});

beforeEach(async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((col) => col.deleteMany({})));
});

async function registerAndLogin(name, email, password = 'Password123!') {
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  assert.equal(res.status, 201);
  return res.body.data;
}

test('Auth registration hashes password, blocks duplicates, and supports login/me', async () => {
  const reg = await registerAndLogin('Afsal Khan', 'Afsal@Example.com');
  assert.ok(reg.token);
  assert.equal(reg.user.email, 'afsal@example.com');
  assert.equal(reg.user.passwordHash, undefined);

  const dup = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Duplicate', email: 'afsal@example.com', password: 'Password123!' });
  assert.equal(dup.status, 409);

  const badLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'afsal@example.com', password: 'WrongPassword' });
  assert.equal(badLogin.status, 401);

  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'AFSAL@example.com', password: 'Password123!' });
  assert.equal(login.status, 200);
  assert.ok(login.body.data.token);

  const meUnauth = await request(app).get('/api/auth/me');
  assert.equal(meUnauth.status, 401);

  const me = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${login.body.data.token}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.email, 'afsal@example.com');
});

test('Organization creation, membership by email, tenant isolation, and last-admin guard', async () => {
  const admin = await registerAndLogin('Admin User', 'admin@example.com');
  const dev = await registerAndLogin('Dev User', 'dev@example.com');
  const outsider = await registerAndLogin('Outsider', 'outsider@example.com');

  const orgRes = await request(app)
    .post('/api/organizations')
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ name: 'Northstar Engineering' });
  assert.equal(orgRes.status, 201);
  assert.equal(orgRes.body.data.role, 'admin');
  const orgId = orgRes.body.data.organization._id;

  const rejectUnknownField = await request(app)
    .post(`/api/organizations/${orgId}/members`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ email: 'dev@example.com', role: 'lead', organization: 'fake' });
  assert.equal(rejectUnknownField.status, 400);

  const missingUser = await request(app)
    .post(`/api/organizations/${orgId}/members`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ email: 'nobody@example.com', role: 'member' });
  assert.equal(missingUser.status, 404);

  const addDev = await request(app)
    .post(`/api/organizations/${orgId}/members`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ email: 'dev@example.com', role: 'member' });
  assert.equal(addDev.status, 201);
  assert.equal(addDev.body.data.role, 'member');
  const devMemberId = addDev.body.data._id;

  // Non-member receives 404 (tenant isolation)
  const outsiderRead = await request(app)
    .get(`/api/organizations/${orgId}/members`)
    .set('Authorization', `Bearer ${outsider.token}`);
  assert.equal(outsiderRead.status, 404);

  // Member can read org members, but cannot modify roles (403)
  const devRead = await request(app)
    .get(`/api/organizations/${orgId}/members`)
    .set('Authorization', `Bearer ${dev.token}`);
  assert.equal(devRead.status, 200);
  assert.equal(devRead.body.data.length, 2);

  const devPromoteAttempt = await request(app)
    .patch(`/api/organizations/${orgId}/members/${devMemberId}`)
    .set('Authorization', `Bearer ${dev.token}`)
    .send({ role: 'admin' });
  assert.equal(devPromoteAttempt.status, 403);

  // Last-admin guard prevents demoting or removing the sole admin
  const adminMemberRow = devRead.body.data.find((m) => m.user.email === 'admin@example.com');
  const demoteLastAdmin = await request(app)
    .patch(`/api/organizations/${orgId}/members/${adminMemberRow._id}`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ role: 'lead' });
  assert.equal(demoteLastAdmin.status, 400);

  const deleteLastAdmin = await request(app)
    .delete(`/api/organizations/${orgId}/members/${adminMemberRow._id}`)
    .set('Authorization', `Bearer ${admin.token}`);
  assert.equal(deleteLastAdmin.status, 400);

  // Admin promotes Dev to lead, then removes Dev
  const promoteDev = await request(app)
    .patch(`/api/organizations/${orgId}/members/${devMemberId}`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ role: 'lead' });
  assert.equal(promoteDev.status, 200);
  assert.equal(promoteDev.body.data.role, 'lead');

  const removeDev = await request(app)
    .delete(`/api/organizations/${orgId}/members/${devMemberId}`)
    .set('Authorization', `Bearer ${admin.token}`);
  assert.equal(removeDev.status, 204);
});
