import { Router, Request, Response } from 'express';
import { config } from '../config';
import { proxyRequest } from '../utils/proxy';

const router = Router();

/**
 * POST /api/payments/webhooks/stripe → Payment Service
 * Stripe webhook — not authenticated (Stripe sends these directly)
 */
router.post('/webhooks/stripe', (req: Request, res: Response) => {
  proxyRequest(req, res, config.paymentServiceUrl, '/payments/webhooks/stripe');
});

export default router;
