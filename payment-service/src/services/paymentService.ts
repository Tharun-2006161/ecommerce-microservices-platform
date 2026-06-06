import axios from 'axios';
import { config } from '../config';
import { paymentRepository } from '../repositories/paymentRepository';
import { logger } from '../utils/logger';

export class PaymentService {
  /**
   * Handles Stripe webhook events.
   * On charge.succeeded: creates payment record + updates order status to PAID.
   */
  async handleStripeWebhook(
    event: any,
    correlationId?: string
  ) {
    const { type, data } = event;

    logger.info({ correlationId, eventType: type }, 'Processing Stripe webhook');

    if (type === 'charge.succeeded') {
      const orderId = data?.object?.metadata?.orderId;
      const amount = data?.object?.amount || 0;

      if (!orderId) {
        throw new Error('Missing orderId in webhook metadata');
      }

      // Create payment record
      const payment = await paymentRepository.create({
        orderId,
        amount: amount / 100, // Stripe amounts are in cents
        status: 'COMPLETED',
      });

      // Update order status to PAID
      const headers = {
        'X-Internal-Service-Key': config.internalServiceKey,
        'X-Request-ID': correlationId || '',
        'Content-Type': 'application/json',
      };

      try {
        await axios.put(
          `${config.orderServiceUrl}/orders/${orderId}/status`,
          { status: 'PAID' },
          { headers }
        );
        logger.info({ correlationId, orderId }, 'Order status updated to PAID');
      } catch (error: any) {
        logger.error(
          { correlationId, orderId, error: error.message },
          'Failed to update order status'
        );
        // Payment is still recorded; order status update can be retried
      }

      return payment;
    }

    logger.info({ correlationId, eventType: type }, 'Unhandled webhook event type');
    return { message: 'Event type not handled' };
  }
}

export const paymentService = new PaymentService();
