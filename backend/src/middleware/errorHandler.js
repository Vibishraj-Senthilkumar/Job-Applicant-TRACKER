const multer = require('multer');
const config = require('../config/env');
const ApiError = require('../utils/ApiError');
const { sendError } = require('../utils/apiResponse');

function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    code: 'ROUTE_NOT_FOUND',
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Known operational error
  if (err instanceof ApiError) {
    return sendError(res, {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details,
    });
  }

  // Multer upload errors
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxMb = Math.round(config.upload.maxFileSizeBytes / (1024 * 1024));
      return sendError(res, {
        statusCode: 413,
        code: 'FILE_TOO_LARGE',
        message: `File exceeds the maximum allowed size of ${maxMb} MB.`,
      });
    }
    return sendError(res, {
      statusCode: 400,
      code: 'UPLOAD_ERROR',
      message: err.message,
    });
  }

  // PostgreSQL error codes
  if (err && err.code) {
    if (err.code === 'ECONNREFUSED' || err.code === '57P03') {
      return sendError(res, {
        statusCode: 503,
        code: 'DB_CONNECTION_ERROR',
        message: 'Unable to connect to the PostgreSQL database. Verify the server is running and credentials in .env are valid.',
      });
    }
    if (err.code === '28P01') {
      return sendError(res, {
        statusCode: 503,
        code: 'DB_AUTH_FAILED',
        message: 'PostgreSQL authentication failed. Check DB_USER and DB_PASSWORD in backend/.env.',
      });
    }
    if (err.code === '3D000') {
      return sendError(res, {
        statusCode: 503,
        code: 'DB_NOT_FOUND',
        message: 'Target PostgreSQL database does not exist. Create it and run npm run db:init.',
      });
    }
    if (err.code === '42P01') {
      return sendError(res, {
        statusCode: 500,
        code: 'DB_SCHEMA_MISSING',
        message: 'Database tables are not initialized. Run npm run db:init inside backend/.',
      });
    }
    if (err.code === '23505') {
      return sendError(res, {
        statusCode: 409,
        code: 'DUPLICATE_RECORD',
        message: 'A record with this email address already exists.',
      });
    }
    if (err.code === '22P02') {
      return sendError(res, {
        statusCode: 400,
        code: 'INVALID_INPUT',
        message: 'Invalid input syntax provided.',
      });
    }
  }

  console.error('[Server Error]', err);

  return sendError(res, {
    statusCode: 500,
    code: 'INTERNAL_SERVER_ERROR',
    message:
      config.nodeEnv === 'development' && err?.message
        ? err.message
        : 'An unexpected server error occurred.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
