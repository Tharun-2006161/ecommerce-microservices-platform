import { Request, Response } from 'express';
import { authService } from '../services/authService';
import { logger } from '../utils/logger';

export class AuthController {
  /**
   * POST /auth/token
   * Generate a JWT token (OAuth mock login).
   */
  async generateToken(req: Request, res: Response): Promise<void> {
    try {
      const { email, name, provider, providerId, role } = req.body;
      const correlationId = req.headers['x-request-id'] as string;

      if (!email || !name || !provider || !providerId) {
        res.status(400).json({
          error: 'Bad Request',
          message: 'email, name, provider, and providerId are required',
        });
        return;
      }

      logger.info({ correlationId, email }, 'Generating token');

      const accessToken = await authService.generateToken({
        email,
        name,
        provider,
        providerId,
        role,
      });

      res.status(200).json({ accessToken });
    } catch (error: any) {
      logger.error({ error: error.message }, 'Token generation failed');
      res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to generate token',
      });
    }
  }

  /**
   * POST /auth/validate
   * Validate a JWT token and return claims.
   */
  async validateToken(req: Request, res: Response): Promise<void> {
    try {
      const { token } = req.body;
      const correlationId = req.headers['x-request-id'] as string;

      if (!token) {
        res.status(400).json({
          error: 'Bad Request',
          message: 'token is required',
        });
        return;
      }

      logger.info({ correlationId }, 'Validating token');

      const result = await authService.validateToken(token);

      res.status(200).json(result);
    } catch (error: any) {
      logger.error({ error: error.message }, 'Token validation failed');
      res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to validate token',
      });
    }
  }
}

export const authController = new AuthController();
