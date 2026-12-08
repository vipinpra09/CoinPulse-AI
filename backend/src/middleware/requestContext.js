import crypto from 'node:crypto';
import pinoHttp from 'pino-http';
import { logger } from '../utils/logger.js';

export function attachRequestId(req, res, next) {
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  res.locals.requestId = String(requestId);
  res.setHeader('X-Request-Id', res.locals.requestId);
  next();
}

export const httpLogger = pinoHttp({
  logger,
  genReqId: (_req, res) => res.locals.requestId,
  customLogLevel: (_req, res, err) => {
    if (res.statusCode >= 500 || err) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
});
