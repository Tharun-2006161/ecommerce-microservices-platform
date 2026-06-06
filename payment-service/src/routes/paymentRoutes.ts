import { Router } from 'express';
import { paymentController } from '../controllers/paymentController';
import { validateInternalKey } from '../middleware/validateInternalKey';

const router = Router();

// Stripe webhook (protected by internal key when routed through gateway)
router.post('/webhooks/stripe', validateInternalKey, (req, res) =>
  paymentController.handleWebhook(req, res)
);

export default router;
