import { Router, Request, Response } from 'express';
import { config } from '../config';
import { proxyRequest } from '../utils/proxy';
import { authenticateJWT } from '../middleware/authenticate';
import { authorize } from '../middleware/authorize';

const router = Router();

/**
 * GET /api/products → Product Service
 * List all products (authenticated)
 */
router.get('/', authenticateJWT, (req: Request, res: Response) => {
  proxyRequest(req, res, config.productServiceUrl, '/products');
});

/**
 * GET /api/products/:id → Product Service
 * Get a single product (authenticated)
 */
router.get('/:id', authenticateJWT, (req: Request, res: Response) => {
  proxyRequest(req, res, config.productServiceUrl, `/products/${req.params.id}`);
});

/**
 * POST /api/products → Product Service
 * Create a product (ADMIN only)
 */
router.post(
  '/',
  authenticateJWT,
  authorize(['ADMIN']),
  (req: Request, res: Response) => {
    proxyRequest(req, res, config.productServiceUrl, '/products');
  }
);

/**
 * PUT /api/products/:id → Product Service
 * Update a product (ADMIN only)
 */
router.put(
  '/:id',
  authenticateJWT,
  authorize(['ADMIN']),
  (req: Request, res: Response) => {
    proxyRequest(req, res, config.productServiceUrl, `/products/${req.params.id}`);
  }
);

/**
 * DELETE /api/products/:id → Product Service
 * Delete a product (ADMIN only)
 */
router.delete(
  '/:id',
  authenticateJWT,
  authorize(['ADMIN']),
  (req: Request, res: Response) => {
    proxyRequest(req, res, config.productServiceUrl, `/products/${req.params.id}`);
  }
);

export default router;
