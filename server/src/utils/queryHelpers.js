import { AppError } from '../middleware/errorHandler.js';

/**
 * Escapes regex metacharacters in user search strings so MongoDB `$regex`
 * cannot throw syntax errors or cause ReDoS backtracking.
 */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Parses an optional date value (ISO string or YYYY-MM-DD) into a UTC Date
 * or `null` when explicitly cleared. Rejects invalid date strings.
 */
export function parseOptionalDate(value, fieldName = 'date') {
  if (value === null || value === '') {
    return null;
  }
  if (value === undefined) {
    return undefined;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(400, `Invalid ${fieldName} format.`);
  }
  return parsed;
}

/**
 * Returns midnight UTC for today's date so overdue comparisons are deterministic.
 */
export function getStartOfTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/**
 * Parses and bounds `page` and `limit` pagination parameters.
 */
export function parsePagination(query, defaultLimit = 20, maxLimit = 50) {
  const pageRaw = query.page === undefined ? 1 : Number(query.page);
  const limitRaw = query.limit === undefined ? defaultLimit : Number(query.limit);

  if (!Number.isInteger(pageRaw) || pageRaw < 1) {
    throw new AppError(400, 'page must be a positive integer.');
  }
  if (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > maxLimit) {
    throw new AppError(400, `limit must be an integer between 1 and ${maxLimit}.`);
  }

  return {
    page: pageRaw,
    limit: limitRaw,
    skip: (pageRaw - 1) * limitRaw
  };
}
