import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AppError } from './errorHandler.js';

/**
 * Verifies the Bearer JWT and attaches the safe user record (`_id`, `name`, `email`)
 * to `req.user`. Returns 401 for missing, invalid, or expired tokens.
 */
export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError(401, 'Authentication token is required.'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError(401, 'Authentication token is required.'));
    }

    const { jwtSecret } = req.app.locals.config;
    const payload = jwt.verify(token, jwtSecret);
    if (!payload?.sub) {
      return next(new AppError(401, 'Invalid authentication token.'));
    }

    const user = await User.findById(payload.sub).select('_id name email createdAt').lean();
    if (!user) {
      return next(new AppError(401, 'Authenticated account no longer exists.'));
    }

    req.user = user;
    return next();
  } catch (_err) {
    return next(new AppError(401, 'Invalid or expired authentication token.'));
  }
}
