import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { User } from '../src/models/User.js';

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

test('loadConfig throws outside test mode when JWT_SECRET is missing', () => {
  const prevEnv = process.env.NODE_ENV;
  const prevSecret = process.env.JWT_SECRET;
  try {
    process.env.NODE_ENV = 'production';
    delete process.env.JWT_SECRET;
    assert.throws(() => loadConfig(), /JWT_SECRET environment variable is required/);
  } finally {
    process.env.NODE_ENV = prevEnv;
    if (prevSecret !== undefined) {
      process.env.JWT_SECRET = prevSecret;
    }
  }
});

test('Auth registration hashes password, blocks duplicates, rejects deleted user JWT, and supports login/me', async () => {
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

  await User.deleteOne({ _id: reg.user._id });
  const deletedUserMe = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${login.body.data.token}`);
  assert.equal(deletedUserMe.status, 401);
});

test('Organization creation, membership by email, tenant isolation, cross-org memberId, and last-admin guard', async () => {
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

  const orgBRes = await request(app)
    .post('/api/organizations')
    .set('Authorization', `Bearer ${outsider.token}`)
    .send({ name: 'Other Org' });
  const orgBId = orgBRes.body.data.organization._id;

  const rejectUnknownField = await request(app)
    .post(`/api/organizations/${orgId}/members`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ email: 'dev@example.com', role: 'lead', organization: 'fake' });
  assert.equal(rejectUnknownField.status, 400);

  const rejectInvalidRole = await request(app)
    .post(`/api/organizations/${orgId}/members`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ email: 'dev@example.com', role: 'superadmin' });
  assert.equal(rejectInvalidRole.status, 400);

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

  // Admin of Org B cannot mutate Org A's memberId even on Org B's route
  const crossOrgMemberPatch = await request(app)
    .patch(`/api/organizations/${orgBId}/members/${devMemberId}`)
    .set('Authorization', `Bearer ${outsider.token}`)
    .send({ role: 'lead' });
  assert.equal(crossOrgMemberPatch.status, 404);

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

  // Concurrent demotion of two admins preserves at least one admin
  const promoteDevAdmin = await request(app)
    .patch(`/api/organizations/${orgId}/members/${devMemberId}`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ role: 'admin' });
  assert.equal(promoteDevAdmin.status, 200);

  const [r1, r2] = await Promise.all([
    request(app)
      .patch(`/api/organizations/${orgId}/members/${adminMemberRow._id}`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ role: 'lead' }),
    request(app)
      .patch(`/api/organizations/${orgId}/members/${devMemberId}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ role: 'lead' })
  ]);
  const statuses = [r1.status, r2.status].sort();
  assert.deepEqual(statuses, [200, 400]);

  const membersAfterRace = await request(app)
    .get(`/api/organizations/${orgId}/members`)
    .set('Authorization', `Bearer ${admin.token}`);
  const remainingAdmins = membersAfterRace.body.data.filter((m) => m.role === 'admin');
  assert.equal(remainingAdmins.length, 1);

  // Remove the non-admin member
  const nonAdmin = membersAfterRace.body.data.find((m) => m.role !== 'admin');
  const actorToken = nonAdmin._id === devMemberId ? admin.token : dev.token;
  const removeRes = await request(app)
    .delete(`/api/organizations/${orgId}/members/${nonAdmin._id}`)
    .set('Authorization', `Bearer ${actorToken}`);
  assert.equal(removeRes.status, 204);
});
