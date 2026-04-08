import type { Request, Response } from 'express';
import { ApplicationError } from '../errors/ApplicationError.js';
import logger from '../utils/logger.js';

export function errorHandler(err: Error, _req: Request, res: Response): void {
  logger.error(err.message, { stack: err.stack });

  if (err instanceof ApplicationError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  res.status(500).json({ error: 'Internal server error' });
}
