import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';

/**
 * Ensures every request has a correlation ID for distributed tracing.
 * If X-Request-ID is missing, a new UUID is generated.
 */
export const correlationId = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const requestId = (req.headers['x-request-id'] as string) || uuidv4();
  req.headers['x-request-id'] = requestId;
  res.setHeader('X-Request-ID', requestId);

  logger.info(
    { correlationId: requestId, method: req.method, path: req.path },
    'Incoming request'
  );

  next();
};
