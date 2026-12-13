import mongoose from 'mongoose';
import { Activity, ACTIVITY_RESOURCE_TYPES } from '../models/Activity.js';
import { AppError } from '../middleware/errorHandler.js';
import { parsePagination } from '../utils/queryHelpers.js';

export async function recordActivity({
  organization,
  actor,
  resourceType,
  resourceId,
  action,
  summary,
  changes
}) {
  return Activity.create({
    organization,
    actor,
    resourceType,
    resourceId,
    action,
    summary,
    changes
  });
}

export async function listActivity(orgId, query = {}) {
  const filter = { organization: orgId };

  if (query.resourceType) {
    if (!ACTIVITY_RESOURCE_TYPES.includes(query.resourceType)) {
      throw new AppError(400, 'Invalid resourceType filter.');
    }
    filter.resourceType = query.resourceType;
  }

  if (query.resourceId) {
    if (!mongoose.Types.ObjectId.isValid(query.resourceId)) {
      throw new AppError(400, 'Invalid resourceId filter.');
    }
    filter.resourceId = query.resourceId;
  }

  const { page, limit, skip } = parsePagination(query, 20, 50);

  const [items, total] = await Promise.all([
    Activity.find(filter)
      .populate('actor', '_id name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Activity.countDocuments(filter)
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
