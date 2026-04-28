import rateLimit from 'express-rate-limit';
import { CONSTANTS } from '../config/constants';

export const rateLimiter = rateLimit({
  windowMs: CONSTANTS.RATE_LIMIT.windowMs,
  max: CONSTANTS.RATE_LIMIT.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests. Please try again in a minute.' },
});

export const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { success: false, error: 'Too many requests on this endpoint.' },
});
