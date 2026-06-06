import request from 'supertest';
import app from '../src/app';

jest.mock('../src/prisma/client', () => ({
  __esModule: true,
  default: {
    product: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

import prisma from '../src/prisma/client';

const INTERNAL_KEY = 'default-internal-key';

const sampleProduct = {
  id: 'prod-1',
  name: 'Test Product',
  description: 'A test product',
  price: 29.99,
  stock: 100,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('Product Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', service: 'product-service' });
    });
  });

  describe('GET /products', () => {
    it('should return 403 without internal key', async () => {
      const res = await request(app).get('/products');
      expect(res.status).toBe(403);
    });

    it('should return all products', async () => {
      (prisma.product.findMany as jest.Mock).mockResolvedValue([sampleProduct]);

      const res = await request(app)
        .get('/products')
        .set('X-Internal-Service-Key', INTERNAL_KEY);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].name).toBe('Test Product');
    });
  });

  describe('GET /products/:id', () => {
    it('should return a product by id', async () => {
      (prisma.product.findUnique as jest.Mock).mockResolvedValue(sampleProduct);

      const res = await request(app)
        .get('/products/prod-1')
        .set('X-Internal-Service-Key', INTERNAL_KEY);

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Test Product');
    });

    it('should return 404 for non-existent product', async () => {
      (prisma.product.findUnique as jest.Mock).mockResolvedValue(null);

      const res = await request(app)
        .get('/products/non-existent')
        .set('X-Internal-Service-Key', INTERNAL_KEY);

      expect(res.status).toBe(404);
    });
  });

  describe('POST /products', () => {
    it('should create a product', async () => {
      (prisma.product.create as jest.Mock).mockResolvedValue(sampleProduct);

      const res = await request(app)
        .post('/products')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({ name: 'Test Product', price: 29.99, stock: 100 });

      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Test Product');
    });

    it('should return 400 for missing fields', async () => {
      const res = await request(app)
        .post('/products')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({ name: 'Test' });

      expect(res.status).toBe(400);
    });
  });

  describe('PUT /products/:id', () => {
    it('should update a product', async () => {
      (prisma.product.findUnique as jest.Mock).mockResolvedValue(sampleProduct);
      (prisma.product.update as jest.Mock).mockResolvedValue({
        ...sampleProduct,
        name: 'Updated Product',
      });

      const res = await request(app)
        .put('/products/prod-1')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({ name: 'Updated Product' });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Updated Product');
    });

    it('should return 404 for non-existent product', async () => {
      (prisma.product.findUnique as jest.Mock).mockResolvedValue(null);

      const res = await request(app)
        .put('/products/non-existent')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({ name: 'Updated' });

      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /products/:id', () => {
    it('should delete a product', async () => {
      (prisma.product.findUnique as jest.Mock).mockResolvedValue(sampleProduct);
      (prisma.product.delete as jest.Mock).mockResolvedValue(sampleProduct);

      const res = await request(app)
        .delete('/products/prod-1')
        .set('X-Internal-Service-Key', INTERNAL_KEY);

      expect(res.status).toBe(204);
    });
  });

  describe('POST /inventory/check', () => {
    it('should check stock availability', async () => {
      (prisma.product.findUnique as jest.Mock).mockResolvedValue(sampleProduct);

      const res = await request(app)
        .post('/inventory/check')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({ productId: 'prod-1', quantity: 5 });

      expect(res.status).toBe(200);
      expect(res.body.available).toBe(true);
    });

    it('should return unavailable for insufficient stock', async () => {
      (prisma.product.findUnique as jest.Mock).mockResolvedValue({
        ...sampleProduct,
        stock: 2,
      });

      const res = await request(app)
        .post('/inventory/check')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({ productId: 'prod-1', quantity: 5 });

      expect(res.status).toBe(200);
      expect(res.body.available).toBe(false);
    });
  });

  describe('POST /inventory/reduce', () => {
    it('should reduce stock', async () => {
      (prisma.product.findUnique as jest.Mock).mockResolvedValue(sampleProduct);
      (prisma.product.update as jest.Mock).mockResolvedValue({
        ...sampleProduct,
        stock: 95,
      });

      const res = await request(app)
        .post('/inventory/reduce')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({ productId: 'prod-1', quantity: 5 });

      expect(res.status).toBe(200);
      expect(res.body.stock).toBe(95);
    });

    it('should return 400 for missing fields', async () => {
      const res = await request(app)
        .post('/inventory/reduce')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({});

      expect(res.status).toBe(400);
    });
  });
});
