import { ZodError } from 'zod';
import { logger } from '../utils/logger.js';
import { sendError } from '../utils/response.js';

export function notFoundHandler(req, res) {
  return sendError(res, 404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`);
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return sendError(
      res,
      400,
      'VALIDATION_ERROR',
      err.errors.map((e) => `${e.path.join('.') || 'input'}: ${e.message}`).join('; ')
    );
  }

  if (err?.statusCode && err?.code) {
    return sendError(res, err.statusCode, err.code, err.message);
  }

  if (err?.isAxiosError) {
    const status = err.response?.status;
    logger.error(
      {
        requestId: res.locals.requestId,
        upstreamStatus: status,
        message: err.message,
      },
      'Upstream service error'
    );

    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      return sendError(res, 504, 'UPSTREAM_TIMEOUT', 'Upstream market data service timed out.');
    }
    if (status === 429) {
      return sendError(res, 429, 'UPSTREAM_RATE_LIMIT', 'Market data provider rate limit reached. Please retry shortly.');
    }
    return sendError(res, 502, 'UPSTREAM_ERROR', 'Unable to retrieve data from upstream provider.');
  }

  logger.error(
    {
      requestId: res.locals.requestId,
      err: { message: err.message, name: err.name },
    },
    'Unhandled server error'
  );

  return sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred.');
}
