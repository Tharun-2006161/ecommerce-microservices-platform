import { Router, Request, Response } from 'express';
import { config } from '../config';
import { proxyRequest } from '../utils/proxy';
import { authenticateJWT } from '../middleware/authenticate';

const router = Router();

/**
 * POST /api/orders → Order Service
 * Create a new order (authenticated, userId injected from token)
 */
router.post('/', authenticateJWT, (req: Request, res: Response) => {
  // Inject userId from the authenticated user's JWT claims
  const user = (req as any).user;
  req.body.userId = user.sub;
  proxyRequest(req, res, config.orderServiceUrl, '/orders');
});

/**
 * GET /api/orders → Order Service
 * Get orders for the authenticated user
 */
router.get('/', authenticateJWT, (req: Request, res: Response) => {
  const user = (req as any).user;
  // Only admins can see all orders; users see only their own
  const queryPath =
    user.role === 'ADMIN' ? '/orders' : `/orders?userId=${user.sub}`;
  proxyRequest(req, res, config.orderServiceUrl, queryPath);
});

/**
 * GET /api/orders/:id → Order Service
 * Get a specific order (authenticated)
 */
router.get('/:id', authenticateJWT, (req: Request, res: Response) => {
  proxyRequest(req, res, config.orderServiceUrl, `/orders/${req.params.id}`);
});

export default router;
