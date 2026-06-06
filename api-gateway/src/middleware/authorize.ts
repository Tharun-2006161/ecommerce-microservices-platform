import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

/**
 * Role-Based Access Control (RBAC) Middleware
 * Must be used after authenticateJWT middleware.
 *
 * @param allowedRoles - Array of roles that are permitted access
 * @returns Express middleware
 *
 * Usage: authorize(['ADMIN'])
 */
export const authorize = (allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const correlationId = req.headers['x-request-id'] as string;
    const user = (req as any).user;

    if (!user) {
      logger.warn({ correlationId }, 'No user context found - authenticate first');
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required',
      });
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      logger.warn(
        { correlationId, userId: user.sub, role: user.role, requiredRoles: allowedRoles },
        'Insufficient permissions'
      );
      res.status(403).json({
        error: 'Forbidden',
        message: 'Insufficient permissions',
      });
      return;
    }

    logger.info(
      { correlationId, userId: user.sub, role: user.role },
      'Authorization successful'
    );

    next();
  };
};
