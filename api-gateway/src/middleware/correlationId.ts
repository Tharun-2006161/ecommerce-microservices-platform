import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';

/**
 * Correlation ID Middleware
 * - Generates a UUID if X-Request-ID is missing
 * - Propagates X-Request-ID to all downstream services
 * - Includes correlation ID in all log entries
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
    {
      correlationId: requestId,
      method: req.method,
      path: req.originalUrl,
      ip: req.ip,
    },
    'Gateway incoming request'
  );

  next();
};
