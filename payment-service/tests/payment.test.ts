import request from 'supertest';
import app from '../src/app';

jest.mock('../src/prisma/client', () => ({
  __esModule: true,
  default: {
    payment: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
  },
}));

jest.mock('axios');

import prisma from '../src/prisma/client';
import axios from 'axios';

const INTERNAL_KEY = 'default-internal-key';

const samplePayment = {
  id: 'pay-1',
  orderId: 'order-1',
  amount: 49.99,
  status: 'COMPLETED',
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('Payment Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', service: 'payment-service' });
    });
  });

  describe('POST /payments/webhooks/stripe', () => {
    it('should return 403 without internal key', async () => {
      const res = await request(app)
        .post('/payments/webhooks/stripe')
        .send({ type: 'charge.succeeded' });
      expect(res.status).toBe(403);
    });

    it('should return 400 for invalid payload', async () => {
      const res = await request(app)
        .post('/payments/webhooks/stripe')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({});
      expect(res.status).toBe(400);
    });

    it('should process charge.succeeded event', async () => {
      (prisma.payment.create as jest.Mock).mockResolvedValue(samplePayment);
      (axios.put as jest.Mock).mockResolvedValue({ data: { status: 'PAID' } });

      const res = await request(app)
        .post('/payments/webhooks/stripe')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({
          type: 'charge.succeeded',
          data: {
            object: {
              amount: 4999,
              metadata: {
                orderId: 'order-1',
              },
            },
          },
        });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('COMPLETED');
      expect(axios.put).toHaveBeenCalledWith(
        expect.stringContaining('/orders/order-1/status'),
        { status: 'PAID' },
        expect.any(Object)
      );
    });

    it('should return 400 if orderId is missing in metadata', async () => {
      const res = await request(app)
        .post('/payments/webhooks/stripe')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({
          type: 'charge.succeeded',
          data: {
            object: {
              amount: 4999,
              metadata: {},
            },
          },
        });

      expect(res.status).toBe(400);
    });

    it('should handle unhandled event types gracefully', async () => {
      const res = await request(app)
        .post('/payments/webhooks/stripe')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({
          type: 'charge.failed',
          data: { object: {} },
        });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Event type not handled');
    });

    it('should still return success even if order update fails', async () => {
      (prisma.payment.create as jest.Mock).mockResolvedValue(samplePayment);
      (axios.put as jest.Mock).mockRejectedValue(new Error('Order service down'));

      const res = await request(app)
        .post('/payments/webhooks/stripe')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({
          type: 'charge.succeeded',
          data: {
            object: {
              amount: 4999,
              metadata: { orderId: 'order-1' },
            },
          },
        });

      // Payment should still succeed; order status update failure is logged
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('COMPLETED');
    });
  });

  describe('404 handler', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/unknown');
      expect(res.status).toBe(404);
    });
  });
});
