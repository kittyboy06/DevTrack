import mongoose from 'mongoose';
import { Membership } from '../models/Membership.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Verifies that every user ID in `userIds` is a valid ObjectId belonging to `orgId`.
 * Returns deduplicated string IDs.
 */
export async function assertOrgMembers(orgId, userIds, fieldLabel = 'member') {
  if (!Array.isArray(userIds)) {
    throw new AppError(400, `${fieldLabel}s must be an array of user IDs.`);
  }

  const uniqueIds = [...new Set(userIds.map((id) => String(id)))];
  for (const id of uniqueIds) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError(400, `Invalid ${fieldLabel} identifier.`);
    }
  }

  if (uniqueIds.length === 0) {
    return [];
  }

  const foundCount = await Membership.countDocuments({
    organization: orgId,
    user: { $in: uniqueIds }
  });

  if (foundCount !== uniqueIds.length) {
    throw new AppError(400, `All ${fieldLabel}s must belong to this organization.`);
  }

  return uniqueIds;
}

/**
 * Verifies a single optional assignee belongs to `orgId`.
 */
export async function assertOrgAssignee(orgId, assigneeId) {
  if (assigneeId === null || assigneeId === '') {
    return null;
  }
  if (!mongoose.Types.ObjectId.isValid(assigneeId)) {
    throw new AppError(400, 'Invalid assignee identifier.');
  }
  const exists = await Membership.exists({
    organization: orgId,
    user: assigneeId
  });
  if (!exists) {
    throw new AppError(400, 'Assignee must be a member of this organization.');
  }
  return assigneeId;
}
