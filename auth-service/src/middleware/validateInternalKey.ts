import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { logger } from '../utils/logger';

/**
 * Validates the X-Internal-Service-Key header.
 * All inter-service calls must include this key.
 */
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
