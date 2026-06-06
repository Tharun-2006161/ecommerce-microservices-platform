import { Router, Request, Response } from 'express';
import { authenticateJWT } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';

const router = Router();

/**
 * GET /api/admin/summary
 * Admin-only endpoint — demonstrates RBAC.
 * USER → 403, ADMIN → 200
 */
router.get(
  '/summary',
  authenticateJWT,
  authorize(['ADMIN']),
  (_req: Request, res: Response) => {
    res.status(200).json({
      message: 'Admin summary',
      services: {
        auth: 'operational',
        products: 'operational',
        orders: 'operational',
        payments: 'operational',
      },
      timestamp: new Date().toISOString(),
    });
  }
);

export default router;
