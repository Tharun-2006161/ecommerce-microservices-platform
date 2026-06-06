import { Request, Response } from 'express';
import { paymentService } from '../services/paymentService';
import { logger } from '../utils/logger';

export class PaymentController {
  /**
   * POST /payments/webhooks/stripe
   * Handles incoming Stripe webhook events.
   */
  async handleWebhook(req: Request, res: Response): Promise<void> {
    try {
      const correlationId = req.headers['x-request-id'] as string;
      const event = req.body;

      if (!event || !event.type) {
        res.status(400).json({
          error: 'Bad Request',
          message: 'Invalid webhook payload',
        });
        return;
      }

      logger.info(
        { correlationId, eventType: event.type },
        'Received Stripe webhook'
      );

      const result = await paymentService.handleStripeWebhook(
        event,
        correlationId
      );

      res.status(200).json(result);
    } catch (error: any) {
      if (error.message === 'Missing orderId in webhook metadata') {
        res.status(400).json({ error: error.message });
        return;
      }
      logger.error({ error: error.message }, 'Webhook processing failed');
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }
}

export const paymentController = new PaymentController();
