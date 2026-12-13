import { AppError } from './errorHandler.js';

/**
 * Enforces that the authenticated organization member holds one of `allowedRoles`.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    const role = req.orgMembership?.role;
    if (!role || !allowedRoles.includes(role)) {
      return next(new AppError(403, 'You do not have permission to perform this action.'));
    }
    return next();
  };
}
