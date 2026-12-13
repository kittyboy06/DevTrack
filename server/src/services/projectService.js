import mongoose from 'mongoose';
import { Project, PROJECT_STATUSES } from '../models/Project.js';
import { Team } from '../models/Team.js';
import { Task } from '../models/Task.js';
import { AppError } from '../middleware/errorHandler.js';
import { parseOptionalDate, parsePagination } from '../utils/queryHelpers.js';
import { recordActivity } from './activityService.js';

async function assertOrgTeam(orgId, teamId) {
  if (!teamId || !mongoose.Types.ObjectId.isValid(teamId)) {
    throw new AppError(400, 'Valid owning team identifier is required.');
  }
  const team = await Team.findOne({ _id: teamId, organization: orgId }).lean();
  if (!team) {
    throw new AppError(404, 'Owning team not found in this organization.');
  }
  return team;
}

async function attachTaskProgress(projects) {
  if (projects.length === 0) {
    return [];
  }
  const projectIds = projects.map((p) => p._id);
  const counts = await Task.aggregate([
    { $match: { project: { $in: projectIds } } },
    {
      $group: {
        _id: '$project',
        totalTasks: { $sum: 1 },
        doneTasks: {
          $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] }
        }
      }
    }
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c]));
  return projects.map((project) => {
    const stat = countMap.get(String(project._id));
    return {
      ...project,
      taskCounts: {
        total: stat?.totalTasks || 0,
        done: stat?.doneTasks || 0
      }
    };
  });
}

export async function listProjects(orgId, query = {}) {
  const filter = { organization: orgId };

  if (query.includeArchived !== 'true') {
    filter.isArchived = false;
  }

  if (query.team) {
    if (!mongoose.Types.ObjectId.isValid(query.team)) {
      throw new AppError(400, 'Invalid team filter.');
    }
    filter.team = query.team;
  }

  if (query.status) {
    if (!PROJECT_STATUSES.includes(query.status)) {
      throw new AppError(400, 'Invalid project status filter.');
    }
    filter.status = query.status;
  }

  const { page, limit, skip } = parsePagination(query, 20, 50);

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .populate('team', '_id name')
      .populate('createdBy', '_id name email')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Project.countDocuments(filter)
  ]);

  const enriched = await attachTaskProgress(projects);

  return {
    items: enriched,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit))
    }
  };
}

export async function createProject(orgId, userId, input) {
  const team = await assertOrgTeam(orgId, input.team);
  const targetDate = parseOptionalDate(input.targetDate, 'targetDate');

  const project = await Project.create({
    organization: orgId,
    team: team._id,
    name: input.name,
    description: input.description ?? '',
    status: input.status ?? 'planned',
    targetDate: targetDate ?? null,
    createdBy: userId
  });

  await recordActivity({
    organization: orgId,
    actor: userId,
    resourceType: 'project',
    resourceId: project._id,
    action: 'project.created',
    summary: `Created project "${project.name}" for team ${team.name}`
  });

  await project.populate([
    { path: 'team', select: '_id name' },
    { path: 'createdBy', select: '_id name email' }
  ]);

  return {
    ...project.toObject(),
    taskCounts: { total: 0, done: 0 }
  };
}

export async function getProjectById(orgId, projectId) {
  const project = await Project.findOne({ _id: projectId, organization: orgId })
    .populate('team', '_id name')
    .populate('createdBy', '_id name email')
    .lean();

  if (!project) {
    throw new AppError(404, 'Project not found.');
  }

  const [enriched] = await attachTaskProgress([project]);
  return enriched;
}

export async function updateProject(orgId, projectId, userId, input) {
  const project = await Project.findOne({ _id: projectId, organization: orgId });
  if (!project) {
    throw new AppError(404, 'Project not found.');
  }
  if (project.isArchived) {
    throw new AppError(400, 'Archived projects cannot be modified.');
  }

  const changes = {};

  if (input.team !== undefined) {
    const team = await assertOrgTeam(orgId, input.team);
    if (String(project.team) !== String(team._id)) {
      changes.team = { from: String(project.team), to: String(team._id) };
      project.team = team._id;
    }
  }

  if (input.name !== undefined && input.name !== project.name) {
    changes.name = { from: project.name, to: input.name };
    project.name = input.name;
  }

  if (input.description !== undefined) {
    project.description = input.description;
  }

  if (input.status !== undefined && input.status !== project.status) {
    changes.status = { from: project.status, to: input.status };
    project.status = input.status;
  }

  if (input.targetDate !== undefined) {
    project.targetDate = parseOptionalDate(input.targetDate, 'targetDate');
  }

  await project.save();

  await recordActivity({
    organization: orgId,
    actor: userId,
    resourceType: 'project',
    resourceId: project._id,
    action: 'project.updated',
    summary: `Updated project "${project.name}"`,
    changes: Object.keys(changes).length > 0 ? changes : undefined
  });

  await project.populate([
    { path: 'team', select: '_id name' },
    { path: 'createdBy', select: '_id name email' }
  ]);

  const [enriched] = await attachTaskProgress([project.toObject()]);
  return enriched;
}

export async function archiveProject(orgId, projectId, userId) {
  const project = await Project.findOne({ _id: projectId, organization: orgId });
  if (!project) {
    throw new AppError(404, 'Project not found.');
  }

  if (!project.isArchived) {
    project.isArchived = true;
    await project.save();

    await recordActivity({
      organization: orgId,
      actor: userId,
      resourceType: 'project',
      resourceId: project._id,
      action: 'project.archived',
      summary: `Archived project "${project.name}"`
    });
  }

  return {
    _id: project._id,
    isArchived: true
  };
}
