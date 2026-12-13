import mongoose from 'mongoose';
import { AppError } from './errorHandler.js';

/**
 * Validates that each listed route parameter is a valid MongoDB ObjectId.
 */
export function validateObjectId(...paramNames) {
  return (req, _res, next) => {
    for (const name of paramNames) {
      const value = req.params[name];
      if (!mongoose.Types.ObjectId.isValid(value)) {
        return next(new AppError(400, `Invalid identifier for ${name}.`));
      }
    }
    return next();
  };
}
