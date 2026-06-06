import { Router, Request, Response } from 'express';
import { config } from '../config';
import { proxyRequest } from '../utils/proxy';

const router = Router();

/**
 * POST /api/auth/token → Auth Service
 * Generate a JWT token (OAuth mock login)
 */
router.post('/token', (req: Request, res: Response) => {
  proxyRequest(req, res, config.authServiceUrl, '/auth/token');
});

/**
 * POST /api/auth/validate → Auth Service
 * Validate a JWT token
 */
router.post('/validate', (req: Request, res: Response) => {
  proxyRequest(req, res, config.authServiceUrl, '/auth/validate');
});

export default router;
