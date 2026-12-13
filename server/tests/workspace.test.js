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

async function createUser(name, email) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: 'Password123!' });
  assert.equal(res.status, 201);
  return res.body.data;
}

async function setupWorkspace() {
  const admin = await createUser('Admin One', 'admin1@example.com');
  const lead = await createUser('Lead One', 'lead1@example.com');
  const memberA = await createUser('Member A', 'membera@example.com');
  const memberB = await createUser('Member B', 'memberb@example.com');
  const outsider = await createUser('Outsider', 'outsider1@example.com');

  const orgRes = await request(app)
    .post('/api/organizations')
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ name: 'Northstar Engineering' });
  const orgId = orgRes.body.data.organization._id;

  await request(app)
    .post(`/api/organizations/${orgId}/members`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ email: 'lead1@example.com', role: 'lead' });

  await request(app)
    .post(`/api/organizations/${orgId}/members`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ email: 'membera@example.com', role: 'member' });

  await request(app)
    .post(`/api/organizations/${orgId}/members`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ email: 'memberb@example.com', role: 'member' });

  return { admin, lead, memberA, memberB, outsider, orgId };
}

test('Teams, Projects, Tasks, Role Matrix, Archival, and Activity History', async () => {
  const { admin, lead, memberA, memberB, outsider, orgId } = await setupWorkspace();

  // Header validation
  const missingHeader = await request(app)
    .get('/api/projects')
    .set('Authorization', `Bearer ${admin.token}`);
  assert.equal(missingHeader.status, 400);

  const outsiderHeader = await request(app)
    .get('/api/projects')
    .set('Authorization', `Bearer ${outsider.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(outsiderHeader.status, 404);

  // Admin creates team; rejects outsider user ID
  const badTeam = await request(app)
    .post(`/api/organizations/${orgId}/teams`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ name: 'Platform', members: [outsider.user._id] });
  assert.equal(badTeam.status, 400);

  const leadTeamAttempt = await request(app)
    .post(`/api/organizations/${orgId}/teams`)
    .set('Authorization', `Bearer ${lead.token}`)
    .send({ name: 'Platform', members: [] });
  assert.equal(leadTeamAttempt.status, 403);

  const teamRes = await request(app)
    .post(`/api/organizations/${orgId}/teams`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ name: 'Platform', members: [lead.user._id, memberA.user._id] });
  assert.equal(teamRes.status, 201);
  const teamId = teamRes.body.data._id;

  // Lead creates project; member cannot create project (403)
  const memberProjAttempt = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${memberA.token}`)
    .set('X-Organization-Id', orgId)
    .send({ name: 'Unauthorized Project', team: teamId });
  assert.equal(memberProjAttempt.status, 403);

  const projRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId)
    .send({
      name: 'Core API v3',
      description: 'Gateway migration',
      team: teamId,
      status: 'active',
      targetDate: '2026-12-30'
    });
  assert.equal(projRes.status, 201);
  const projectId = projRes.body.data._id;

  // Lead creates task assigned to memberA; rejects outsider assignee
  const badAssignee = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId)
    .send({ project: projectId, title: 'Bad assignee task', assignee: outsider.user._id });
  assert.equal(badAssignee.status, 400);

  const taskRes = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId)
    .send({
      project: projectId,
      title: 'Fix [auth] rate-limiter (v3)',
      description: 'Handle Redis fallback timeout',
      assignee: memberA.user._id,
      priority: 'high',
      status: 'todo',
      dueDate: '2025-01-10'
    });
  assert.equal(taskRes.status, 201);
  const taskId = taskRes.body.data._id;

  // MemberA can update status on own assigned task, but cannot edit title
  const memberTitleAttempt = await request(app)
    .patch(`/api/tasks/${taskId}`)
    .set('Authorization', `Bearer ${memberA.token}`)
    .set('X-Organization-Id', orgId)
    .send({ title: 'Edited by member' });
  assert.equal(memberTitleAttempt.status, 403);

  const memberStatusUpdate = await request(app)
    .patch(`/api/tasks/${taskId}`)
    .set('Authorization', `Bearer ${memberA.token}`)
    .set('X-Organization-Id', orgId)
    .send({ status: 'in-progress' });
  assert.equal(memberStatusUpdate.status, 200);
  assert.equal(memberStatusUpdate.body.data.status, 'in-progress');

  // MemberB cannot update MemberA's task (403)
  const memberBOtherTask = await request(app)
    .patch(`/api/tasks/${taskId}`)
    .set('Authorization', `Bearer ${memberB.token}`)
    .set('X-Organization-Id', orgId)
    .send({ status: 'done' });
  assert.equal(memberBOtherTask.status, 403);

  // MemberA cannot delete task (403)
  const memberDeleteAttempt = await request(app)
    .delete(`/api/tasks/${taskId}`)
    .set('Authorization', `Bearer ${memberA.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(memberDeleteAttempt.status, 403);

  // Dashboard reflects persisted counts accurately
  const dash = await request(app)
    .get('/api/dashboard')
    .set('Authorization', `Bearer ${memberA.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(dash.status, 200);
  assert.equal(dash.body.data.projects.active, 1);
  assert.equal(dash.body.data.tasks.total, 1);
  assert.equal(dash.body.data.tasks.overdue, 1);
  assert.equal(dash.body.data.tasks.byStatus['in-progress'], 1);

  // Lead hard-deletes a separate task on an active project while activity preserves history
  const deletableTaskRes = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId)
    .send({ project: projectId, title: 'Temporary task to delete' });
  assert.equal(deletableTaskRes.status, 201);
  const deletableTaskId = deletableTaskRes.body.data._id;

  const deleteTaskRes = await request(app)
    .delete(`/api/tasks/${deletableTaskId}`)
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(deleteTaskRes.status, 204);

  const getDeletedTask = await request(app)
    .get(`/api/tasks/${deletableTaskId}`)
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(getDeletedTask.status, 404);

  // Archive project preserves tasks/activity, hides from default list, blocks mutations
  const archiveRes = await request(app)
    .delete(`/api/projects/${projectId}`)
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(archiveRes.status, 200);
  assert.equal(archiveRes.body.data.isArchived, true);

  const activeList = await request(app)
    .get('/api/projects')
    .set('Authorization', `Bearer ${admin.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(activeList.body.data.length, 0);

  const archivedList = await request(app)
    .get('/api/projects?includeArchived=true')
    .set('Authorization', `Bearer ${admin.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(archivedList.body.data.length, 1);

  const addOnArchived = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId)
    .send({ project: projectId, title: 'Blocked task' });
  assert.equal(addOnArchived.status, 400);

  const updateArchivedProject = await request(app)
    .patch(`/api/projects/${projectId}`)
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId)
    .send({ name: 'Should fail' });
  assert.equal(updateArchivedProject.status, 400);

  const deleteOnArchived = await request(app)
    .delete(`/api/tasks/${taskId}`)
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(deleteOnArchived.status, 400);

  const activityRes = await request(app)
    .get('/api/activity')
    .set('Authorization', `Bearer ${admin.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(activityRes.status, 200);
  const actions = activityRes.body.data.map((a) => a.action);
  assert.ok(actions.includes('project.created'));
  assert.ok(actions.includes('task.created'));
  assert.ok(actions.includes('task.status_changed'));
  assert.ok(actions.includes('project.archived'));
  assert.ok(actions.includes('task.deleted'));
});

test('Task search regex escaping, composable filters, sort allowlist, and pagination bounds', async () => {
  const { admin, lead, memberA, orgId } = await setupWorkspace();

  const t1 = await request(app)
    .post(`/api/organizations/${orgId}/teams`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ name: 'Backend', members: [lead.user._id, memberA.user._id] });
  const t2 = await request(app)
    .post(`/api/organizations/${orgId}/teams`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ name: 'Frontend', members: [lead.user._id] });

  const p1 = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId)
    .send({ name: 'API Gateway', team: t1.body.data._id, status: 'active' });
  const p2 = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId)
    .send({ name: 'Web Console', team: t2.body.data._id, status: 'planned' });

  await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId)
    .send({
      project: p1.body.data._id,
      title: 'Parse [query] (v3) safely',
      assignee: memberA.user._id,
      priority: 'high',
      status: 'todo',
      dueDate: '2025-02-01'
    });

  await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${lead.token}`)
    .set('X-Organization-Id', orgId)
    .send({
      project: p2.body.data._id,
      title: 'Render task board',
      priority: 'low',
      status: 'done',
      dueDate: '2025-02-01'
    });

  // Escaped regex characters in search do not crash and match literally
  const searchRes = await request(app)
    .get('/api/tasks?search=' + encodeURIComponent('[query] (v3)'))
    .set('Authorization', `Bearer ${memberA.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.body.data.length, 1);

  // Overdue filter excludes done tasks
  const overdueRes = await request(app)
    .get('/api/tasks?due=overdue')
    .set('Authorization', `Bearer ${memberA.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(overdueRes.status, 200);
  assert.equal(overdueRes.body.data.length, 1);

  // Team filter narrows tasks via owning project team
  const teamTasks = await request(app)
    .get(`/api/tasks?team=${t2.body.data._id}`)
    .set('Authorization', `Bearer ${memberA.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(teamTasks.status, 200);
  assert.equal(teamTasks.body.data.length, 1);
  assert.equal(teamTasks.body.data[0].title, 'Render task board');

  // Invalid sort (including Object prototype keys) and limit bounds rejected
  const badSort = await request(app)
    .get('/api/tasks?sort=toString')
    .set('Authorization', `Bearer ${memberA.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(badSort.status, 400);

  const badLimit = await request(app)
    .get('/api/tasks?limit=100')
    .set('Authorization', `Bearer ${memberA.token}`)
    .set('X-Organization-Id', orgId);
  assert.equal(badLimit.status, 400);
});
