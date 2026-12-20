import rateLimit from 'express-rate-limit';

const isTest = process.env.NODE_ENV === 'test';

// Login / register: slow down password guessing.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => isTest,
  message: { error: 'Too many attempts. Please try again in 15 minutes.' },
});

// Upload / analyze / match: each call costs Gemini quota, so cap it per user.
export const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: Number(process.env.AI_REQUESTS_PER_HOUR) || 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => isTest,
  keyGenerator: (req) => req.user?.id || req.ip,
  message: { error: 'Hourly analysis limit reached. Please try again later.' },
});
