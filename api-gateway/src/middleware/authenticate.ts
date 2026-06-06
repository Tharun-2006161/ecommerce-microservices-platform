import { Request, Response, NextFunction } from 'express';
import axios from 'axios';
import { config } from '../config';
import { logger } from '../utils/logger';

/**
 * JWT Authentication Middleware
 * - Extracts Bearer token from Authorization header
 * - Calls Auth Service's /auth/validate endpoint
 * - Attaches user claims to request on success
 * - Returns 401 if invalid
 */
export const authenticateJWT = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const correlationId = req.headers['x-request-id'] as string;
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logger.warn({ correlationId }, 'Missing or malformed Authorization header');
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Missing or malformed Authorization header',
    });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const response = await axios({
      method: 'POST',
      url: `${config.authServiceUrl}/auth/validate`,
      data: { token },
      headers: {
        'X-Internal-Service-Key': config.internalServiceKey,
        'X-Request-ID': correlationId,
        'Content-Type': 'application/json',
      },
    });

    if (!response.data.valid) {
      logger.warn({ correlationId }, 'Token validation failed');
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid token',
      });
      return;
    }

    // Attach user claims to the request for downstream use
    (req as any).user = response.data.claims;
    logger.info(
      { correlationId, userId: response.data.claims.sub },
      'Token validated successfully'
    );

    next();
  } catch (error: any) {
    logger.error(
      { correlationId, error: error.message },
      'Auth service communication failed'
    );
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Token validation failed',
    });
  }
};
