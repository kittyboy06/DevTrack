import mongoose from 'mongoose';
import { Task, TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';
import { Project } from '../models/Project.js';
import { AppError } from '../middleware/errorHandler.js';
import { assertOrgAssignee } from '../utils/membershipCheck.js';
import {
  escapeRegex,
  getStartOfTodayUtc,
  parseOptionalDate,
  parsePagination
} from '../utils/queryHelpers.js';
import { recordActivity } from './activityService.js';

const SORT_ALLOWLIST = {
  updatedAt: { updatedAt: 1 },
  '-updatedAt': { updatedAt: -1 },
  createdAt: { createdAt: 1 },
  '-createdAt': { createdAt: -1 },
  dueDate: { dueDate: 1 },
  '-dueDate': { dueDate: -1 },
  priority: { priority: 1 },
  '-priority': { priority: -1 }
};

export async function listTasks(orgId, query = {}) {
  const filter = { organization: orgId };

  if (query.project) {
    if (!mongoose.Types.ObjectId.isValid(query.project)) {
      throw new AppError(400, 'Invalid project filter.');
    }
    const project = await Project.findOne({
      _id: query.project,
      organization: orgId
    }).lean();
    if (!project) {
      throw new AppError(404, 'Project not found.');
    }
    filter.project = project._id;
  } else {
    const projectFilter = { organization: orgId };
    if (query.includeArchived !== 'true') {
      projectFilter.isArchived = false;
    }
    if (query.team) {
      if (!mongoose.Types.ObjectId.isValid(query.team)) {
        throw new AppError(400, 'Invalid team filter.');
      }
      projectFilter.team = query.team;
    }
    if (query.team || query.includeArchived !== 'true') {
      const matchingProjects = await Project.find(projectFilter).select('_id').lean();
      filter.project = { $in: matchingProjects.map((p) => p._id) };
    }
  }

  if (query.assignee) {
    if (query.assignee === 'unassigned') {
      filter.assignee = null;
    } else {
      if (!mongoose.Types.ObjectId.isValid(query.assignee)) {
        throw new AppError(400, 'Invalid assignee filter.');
      }
      filter.assignee = query.assignee;
    }
  }

  if (query.status) {
    if (!TASK_STATUSES.includes(query.status)) {
      throw new AppError(400, 'Invalid status filter.');
    }
    filter.status = query.status;
  }

  if (query.priority) {
    if (!TASK_PRIORITIES.includes(query.priority)) {
      throw new AppError(400, 'Invalid priority filter.');
    }
    filter.priority = query.priority;
  }

  if (query.due) {
    const todayStart = getStartOfTodayUtc();
    if (query.due === 'overdue') {
      filter.dueDate = { $lt: todayStart, $ne: null };
      if (!filter.status) {
        filter.status = { $ne: 'done' };
      } else if (filter.status === 'done') {
        filter._id = null;
      }
    } else if (query.due === 'upcoming') {
      filter.dueDate = { $gte: todayStart };
      if (!filter.status) {
        filter.status = { $ne: 'done' };
      }
    } else {
      throw new AppError(400, 'Invalid due filter. Expected overdue or upcoming.');
    }
  }

  if (query.search && String(query.search).trim()) {
    const pattern = new RegExp(escapeRegex(String(query.search).trim()), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }];
  }

  const sortKey = query.sort || '-updatedAt';
  const sortObj = Object.hasOwn(SORT_ALLOWLIST, sortKey) ? SORT_ALLOWLIST[sortKey] : null;
  if (!sortObj) {
    throw new AppError(400, 'Invalid sort parameter.');
  }

  const { page, limit, skip } = parsePagination(query, 20, 50);

  const [items, total] = await Promise.all([
    Task.find(filter)
      .populate({
        path: 'project',
        select: '_id name status isArchived team',
        populate: { path: 'team', select: '_id name' }
      })
      .populate('assignee', '_id name email')
      .populate('createdBy', '_id name email')
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .lean(),
    Task.countDocuments(filter)
  ]);

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit))
    }
  };
}

export async function createTask(orgId, userId, input) {
  if (!input.project || !mongoose.Types.ObjectId.isValid(input.project)) {
    throw new AppError(400, 'Valid parent project identifier is required.');
  }

  const project = await Project.findOne({
    _id: input.project,
    organization: orgId
  }).lean();

  if (!project) {
    throw new AppError(404, 'Parent project not found in this organization.');
  }
  if (project.isArchived) {
    throw new AppError(400, 'Cannot create tasks in an archived project.');
  }

  const assignee =
    input.assignee !== undefined ? await assertOrgAssignee(orgId, input.assignee) : null;
  const dueDate = parseOptionalDate(input.dueDate, 'dueDate');

  const task = await Task.create({
    organization: orgId,
    project: project._id,
    title: input.title,
    description: input.description ?? '',
    assignee,
    priority: input.priority ?? 'medium',
    status: input.status ?? 'todo',
    dueDate: dueDate ?? null,
    createdBy: userId
  });

  await recordActivity({
    organization: orgId,
    actor: userId,
    resourceType: 'task',
    resourceId: task._id,
    action: 'task.created',
    summary: `Created task "${task.title}" in ${project.name}`
  });

  await task.populate([
    {
      path: 'project',
      select: '_id name status isArchived team',
      populate: { path: 'team', select: '_id name' }
    },
    { path: 'assignee', select: '_id name email' },
    { path: 'createdBy', select: '_id name email' }
  ]);

  return task.toObject();
}

export async function getTaskById(orgId, taskId) {
  const task = await Task.findOne({ _id: taskId, organization: orgId })
    .populate({
      path: 'project',
      select: '_id name status isArchived team',
      populate: { path: 'team', select: '_id name' }
    })
    .populate('assignee', '_id name email')
    .populate('createdBy', '_id name email')
    .lean();

  if (!task) {
    throw new AppError(404, 'Task not found.');
  }
  return task;
}

export async function updateTask(orgId, membership, taskId, input) {
  const task = await Task.findOne({ _id: taskId, organization: orgId });
  if (!task) {
    throw new AppError(404, 'Task not found.');
  }

  const project = await Project.findOne({
    _id: task.project,
    organization: orgId
  }).lean();
  if (!project) {
    throw new AppError(404, 'Parent project not found.');
  }
  if (project.isArchived) {
    throw new AppError(400, 'Cannot modify tasks in an archived project.');
  }

  if (membership.role === 'member') {
    const isAssignee = task.assignee && String(task.assignee) === String(membership.user);
    if (!isAssignee) {
      throw new AppError(403, 'Members can only update tasks assigned to them.');
    }
    const keys = Object.keys(input);
    if (keys.some((k) => k !== 'status') || keys.length === 0) {
      throw new AppError(403, 'Members can only update task status.');
    }
  }

  const changes = {};
  let action = 'task.updated';

  if (input.status !== undefined && input.status !== task.status) {
    changes.status = { from: task.status, to: input.status };
    task.status = input.status;
    action = 'task.status_changed';
  }

  if (input.assignee !== undefined) {
    const nextAssignee = await assertOrgAssignee(orgId, input.assignee);
    const prevStr = task.assignee ? String(task.assignee) : null;
    const nextStr = nextAssignee ? String(nextAssignee) : null;
    if (prevStr !== nextStr) {
      changes.assignee = { from: prevStr, to: nextStr };
      task.assignee = nextAssignee;
      if (action === 'task.updated') {
        action = 'task.assigned';
      }
    }
  }

  if (input.priority !== undefined && input.priority !== task.priority) {
    changes.priority = { from: task.priority, to: input.priority };
    task.priority = input.priority;
  }

  if (input.title !== undefined && input.title !== task.title) {
    changes.title = { from: task.title, to: input.title };
    task.title = input.title;
  }

  if (input.description !== undefined) {
    task.description = input.description;
  }

  if (input.dueDate !== undefined) {
    task.dueDate = parseOptionalDate(input.dueDate, 'dueDate');
  }

  await task.save();

  const summary =
    action === 'task.status_changed'
      ? `Changed status of "${task.title}" to ${task.status}`
      : action === 'task.assigned'
        ? `Updated assignment for "${task.title}"`
        : `Updated task "${task.title}"`;

  await recordActivity({
    organization: orgId,
    actor: membership.user,
    resourceType: 'task',
    resourceId: task._id,
    action,
    summary,
    changes: Object.keys(changes).length > 0 ? changes : undefined
  });

  await task.populate([
    {
      path: 'project',
      select: '_id name status isArchived team',
      populate: { path: 'team', select: '_id name' }
    },
    { path: 'assignee', select: '_id name email' },
    { path: 'createdBy', select: '_id name email' }
  ]);

  return task.toObject();
}

export async function deleteTask(orgId, userId, taskId) {
  const task = await Task.findOne({ _id: taskId, organization: orgId });
  if (!task) {
    throw new AppError(404, 'Task not found.');
  }

  const project = await Project.findOne({
    _id: task.project,
    organization: orgId
  }).lean();
  if (project?.isArchived) {
    throw new AppError(400, 'Cannot delete tasks in an archived project.');
  }

  await Task.deleteOne({ _id: task._id });

  await recordActivity({
    organization: orgId,
    actor: userId,
    resourceType: 'task',
    resourceId: task._id,
    action: 'task.deleted',
    summary: `Deleted task "${task.title}"`
  });
}
