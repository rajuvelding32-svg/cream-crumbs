import multer from 'multer';
import { env } from '../config/env.js';
import { AppError, sendError } from '../utils/apiResponse.js';

export function notFoundHandler(req, res) {
  return sendError(res, 404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`);
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.code, err.message, err.details);
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 8 MB size limit.'
        : err.message;
    return sendError(res, 400, 'UPLOAD_ERROR', message);
  }

  const statusCode = err.statusCode || 500;
  const message =
    env.nodeEnv === 'production' && statusCode === 500
      ? 'An unexpected server error occurred'
      : err.message || 'Internal server error';

  if (statusCode >= 500) {
    console.error('[ServerError]', err);
  }

  return sendError(res, statusCode, err.code || 'INTERNAL_ERROR', message);
}
