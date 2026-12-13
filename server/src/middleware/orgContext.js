import mongoose from 'mongoose';
import { Membership } from '../models/Membership.js';
import { AppError } from './errorHandler.js';

async function resolveMembership(userId, orgId) {
  const membership = await Membership.findOne({
    user: userId,
    organization: orgId
  })
    .populate('organization', '_id name')
    .lean();

  if (!membership || !membership.organization) {
    throw new AppError(404, 'Organization not found.');
  }

  return membership;
}

/**
 * Resolves organization membership from a route parameter (e.g. `:orgId`).
 * Returns 404 when the org does not exist or the user is not a member.
 */
export function requireOrgMembershipFromParam(paramName = 'orgId') {
  return async (req, _res, next) => {
    try {
      const orgId = req.params[paramName];
      if (!mongoose.Types.ObjectId.isValid(orgId)) {
        return next(new AppError(400, 'Invalid organization identifier.'));
      }
      req.orgMembership = await resolveMembership(req.user._id, orgId);
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

/**
 * Resolves organization membership from the `X-Organization-Id` request header
 * for flat resource endpoints (`/api/projects`, `/api/tasks`, `/api/dashboard`, `/api/activity`).
 */
export async function requireOrgMembershipFromHeader(req, _res, next) {
  try {
    const orgId = req.get('X-Organization-Id');
    if (!orgId) {
      return next(new AppError(400, 'X-Organization-Id header is required.'));
    }
    if (!mongoose.Types.ObjectId.isValid(orgId)) {
      return next(new AppError(400, 'Invalid organization identifier.'));
    }
    req.orgMembership = await resolveMembership(req.user._id, orgId);
    return next();
  } catch (err) {
    return next(err);
  }
}
