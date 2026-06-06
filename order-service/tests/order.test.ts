import request from 'supertest';
import app from '../src/app';

jest.mock('../src/prisma/client', () => ({
  __esModule: true,
  default: {
    order: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

jest.mock('axios');

import prisma from '../src/prisma/client';
import axios from 'axios';

const INTERNAL_KEY = 'default-internal-key';

const sampleOrder = {
  id: 'order-1',
  userId: 'user-1',
  status: 'PENDING',
  items: [
    { id: 'item-1', orderId: 'order-1', productId: 'prod-1', quantity: 2 },
  ],
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('Order Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', service: 'order-service' });
    });
  });

  describe('POST /orders', () => {
    it('should return 403 without internal key', async () => {
      const res = await request(app).post('/orders').send({
        userId: 'user-1',
        items: [{ productId: 'prod-1', quantity: 1 }],
      });
      expect(res.status).toBe(403);
    });

    it('should return 400 if userId is missing', async () => {
      const res = await request(app)
        .post('/orders')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({ items: [{ productId: 'prod-1', quantity: 1 }] });
      expect(res.status).toBe(400);
    });

    it('should return 400 if items is empty', async () => {
      const res = await request(app)
        .post('/orders')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({ userId: 'user-1', items: [] });
      expect(res.status).toBe(400);
    });

    it('should create an order when stock is available', async () => {
      (axios.post as jest.Mock).mockImplementation((url: string) => {
        if (url.includes('/inventory/check')) {
          return Promise.resolve({ data: { available: true, currentStock: 100 } });
        }
        if (url.includes('/inventory/reduce')) {
          return Promise.resolve({ data: { stock: 98 } });
        }
        return Promise.reject(new Error('Unknown URL'));
      });

      (prisma.order.create as jest.Mock).mockResolvedValue(sampleOrder);

      const res = await request(app)
        .post('/orders')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({
          userId: 'user-1',
          items: [{ productId: 'prod-1', quantity: 2 }],
        });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('PENDING');
    });

    it('should return 400 when stock is insufficient', async () => {
      (axios.post as jest.Mock).mockImplementation((url: string) => {
        if (url.includes('/inventory/check')) {
          return Promise.resolve({
            data: { available: false, reason: 'Insufficient stock' },
          });
        }
        return Promise.reject(new Error('Unknown URL'));
      });

      const res = await request(app)
        .post('/orders')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({
          userId: 'user-1',
          items: [{ productId: 'prod-1', quantity: 200 }],
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /orders', () => {
    it('should return all orders', async () => {
      (prisma.order.findMany as jest.Mock).mockResolvedValue([sampleOrder]);

      const res = await request(app)
        .get('/orders')
        .set('X-Internal-Service-Key', INTERNAL_KEY);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });
  });

  describe('GET /orders/:id', () => {
    it('should return an order by id', async () => {
      (prisma.order.findUnique as jest.Mock).mockResolvedValue(sampleOrder);

      const res = await request(app)
        .get('/orders/order-1')
        .set('X-Internal-Service-Key', INTERNAL_KEY);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe('order-1');
    });

    it('should return 404 for non-existent order', async () => {
      (prisma.order.findUnique as jest.Mock).mockResolvedValue(null);

      const res = await request(app)
        .get('/orders/non-existent')
        .set('X-Internal-Service-Key', INTERNAL_KEY);

      expect(res.status).toBe(404);
    });
  });

  describe('PUT /orders/:id/status', () => {
    it('should update order status', async () => {
      (prisma.order.findUnique as jest.Mock).mockResolvedValue(sampleOrder);
      (prisma.order.update as jest.Mock).mockResolvedValue({
        ...sampleOrder,
        status: 'PAID',
      });

      const res = await request(app)
        .put('/orders/order-1/status')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({ status: 'PAID' });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('PAID');
    });

    it('should return 400 if status is missing', async () => {
      const res = await request(app)
        .put('/orders/order-1/status')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({});
      expect(res.status).toBe(400);
    });
  });
});
