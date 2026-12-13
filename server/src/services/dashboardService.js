import mongoose from 'mongoose';
import { Project } from '../models/Project.js';
import { Task, TASK_STATUSES } from '../models/Task.js';
import { Activity } from '../models/Activity.js';
import { AppError } from '../middleware/errorHandler.js';
import { getStartOfTodayUtc } from '../utils/queryHelpers.js';

export async function getDashboardSummary(orgId, query = {}) {
  const projectFilter = { organization: orgId, isArchived: false };

  if (query.team) {
    if (!mongoose.Types.ObjectId.isValid(query.team)) {
      throw new AppError(400, 'Invalid team filter.');
    }
    projectFilter.team = query.team;
  }

  const projects = await Project.find(projectFilter)
    .populate('team', '_id name')
    .sort({ updatedAt: -1 })
    .lean();

  const projectIds = projects.map((p) => p._id);
  const todayStart = getStartOfTodayUtc();

  const [statusAgg, projectAgg, overdueTasks, recentTasks, recentActivity] = await Promise.all([
    Task.aggregate([
      { $match: { organization: orgId, project: { $in: projectIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Task.aggregate([
      { $match: { organization: orgId, project: { $in: projectIds } } },
      {
        $group: {
          _id: '$project',
          total: { $sum: 1 },
          done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } }
        }
      }
    ]),
    Task.find({
      organization: orgId,
      project: { $in: projectIds },
      dueDate: { $lt: todayStart, $ne: null },
      status: { $ne: 'done' }
    })
      .populate('project', '_id name')
      .populate('assignee', '_id name email')
      .sort({ dueDate: 1 })
      .limit(5)
      .lean(),
    Task.find({
      organization: orgId,
      project: { $in: projectIds }
    })
      .populate('project', '_id name')
      .populate('assignee', '_id name email')
      .sort({ updatedAt: -1 })
      .limit(6)
      .lean(),
    Activity.find({ organization: orgId })
      .populate('actor', '_id name email')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean()
  ]);

  const countsByStatus = Object.fromEntries(TASK_STATUSES.map((s) => [s, 0]));
  for (const row of statusAgg) {
    if (Object.prototype.hasOwnProperty.call(countsByStatus, row._id)) {
      countsByStatus[row._id] = row.count;
    }
  }

  const totalTasks = TASK_STATUSES.reduce((acc, s) => acc + countsByStatus[s], 0);
  const openTasks = totalTasks - countsByStatus.done;

  const projectStatMap = new Map(projectAgg.map((row) => [String(row._id), row]));
  const activeProjects = projects
    .filter((p) => p.status === 'active' || p.status === 'planned')
    .map((p) => {
      const stat = projectStatMap.get(String(p._id));
      return {
        ...p,
        taskCounts: {
          total: stat?.total || 0,
          done: stat?.done || 0
        }
      };
    });

  const overdueCount = await Task.countDocuments({
    organization: orgId,
    project: { $in: projectIds },
    dueDate: { $lt: todayStart, $ne: null },
    status: { $ne: 'done' }
  });

  return {
    projects: {
      total: projects.length,
      active: projects.filter((p) => p.status === 'active').length,
      planned: projects.filter((p) => p.status === 'planned').length,
      paused: projects.filter((p) => p.status === 'paused').length,
      complete: projects.filter((p) => p.status === 'complete').length
    },
    tasks: {
      total: totalTasks,
      open: openTasks,
      overdue: overdueCount,
      byStatus: countsByStatus
    },
    activeProjects,
    overdueTasks,
    recentTasks,
    recentActivity
  };
}
