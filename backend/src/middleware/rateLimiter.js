import rateLimit from 'express-rate-limit';
import { sendError } from '../utils/response.js';

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    return sendError(res, 429, 'RATE_LIMIT_EXCEEDED', 'Too many requests. Please slow down and try again in a minute.');
  },
});

export const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    return sendError(res, 429, 'AI_RATE_LIMIT_EXCEEDED', 'PulseAI rate limit reached (15 requests/minute). Please wait briefly.');
  },
});
