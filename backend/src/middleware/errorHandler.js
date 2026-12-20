import multer from 'multer';
import { ZodError } from 'zod';
import { logger } from '../services/logger.js';

// Central error handler: log details server-side, return safe messages to clients.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 5 MB).' : 'Invalid upload.';
    return res.status(400).json({ error: message });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({ error: err.errors.map((e) => e.message).join(', ') });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large.' });
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }

  logger.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
};
