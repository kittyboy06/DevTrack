import { AppError } from '../middleware/errorHandler.js';

/**
 * Ensures `body` is a plain JSON object and rejects any keys outside `allowedFields`
 * to prevent mass-assignment of ownership, organization, or role fields.
 */
export function pickAllowedFields(body, allowedFields) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a JSON object.');
  }

  const allowedSet = new Set(allowedFields);
  const unknownFields = Object.keys(body).filter((key) => !allowedSet.has(key));

  if (unknownFields.length > 0) {
    throw new AppError(400, `Unsupported fields in request: ${unknownFields.join(', ')}`);
  }

  const picked = {};
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined) {
      picked[field] = body[field];
    }
  }
  return picked;
}
