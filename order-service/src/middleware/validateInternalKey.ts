import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { logger } from '../utils/logger';

export const validateInternalKey = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const serviceKey = req.headers['x-internal-service-key'] as string;

  if (!serviceKey || serviceKey !== config.internalServiceKey) {
    logger.warn(
      { correlationId: req.headers['x-request-id'] },
      'Invalid or missing internal service key'
    );
    res.status(403).json({
      error: 'Forbidden',
      message: 'Invalid or missing internal service key',
    });
    return;
  }

  next();
};
