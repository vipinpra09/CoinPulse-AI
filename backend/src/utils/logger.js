import pino from 'pino';
import { env } from '../config/env.js';

export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : env.NODE_ENV === 'production' ? 'info' : 'debug',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers["x-cmc_pro_api_key"]',
      'req.headers["x-ml-secret"]',
      '*.apiKey',
      '*.CMC_API_KEY',
      '*.GEMINI_API_KEY',
      '*.ML_SERVICE_SECRET',
    ],
    censor: '[REDACTED]',
  },
});
