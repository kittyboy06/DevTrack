/**
 * Represents an operational HTTP error safe to return to API clients.
 */
export class AppError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function notFoundHandler(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Centralized Express error formatter ensuring consistent `{ error: { message } }`
 * payloads without leaking internal stack traces or database secrets.
 */
export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    const payload = { error: { message: err.message } };
    if (err.details) {
      payload.error.details = err.details;
    }
    return res.status(err.statusCode).json(payload);
  }

  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message
    }));
    return res.status(400).json({
      error: { message: 'Validation failed.', details }
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      error: { message: 'Invalid resource identifier.' }
    });
  }

  if (err?.code === 11000) {
    return res.status(409).json({
      error: { message: 'A record with that unique value already exists.' }
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { message: 'Malformed JSON request body.' }
    });
  }

  console.error('[server error]', err?.message || 'Unexpected error');
  return res.status(500).json({
    error: { message: 'An unexpected server error occurred.' }
  });
}
