import request from 'supertest';
import app from '../src/app';
import { resetRateLimiterStore } from '../src/middleware/rateLimiter';

// Mock axios for all proxy calls
jest.mock('axios');
import axios from 'axios';

describe('API Gateway', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetRateLimiterStore();
  });

  // ── Health Check ─────────────────────────────────────────
  describe('GET /health', () => {
    it('should return gateway health status', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', service: 'api-gateway' });
    });
  });

  // ── Correlation ID ───────────────────────────────────────
  describe('Correlation ID Middleware', () => {
    it('should generate X-Request-ID if not provided', async () => {
      const res = await request(app).get('/health');
      expect(res.headers['x-request-id']).toBeDefined();
      expect(res.headers['x-request-id']).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );
    });

    it('should propagate existing X-Request-ID', async () => {
      const customId = 'my-custom-correlation-id';
      const res = await request(app)
        .get('/health')
        .set('X-Request-ID', customId);
      expect(res.headers['x-request-id']).toBe(customId);
    });
  });

  // ── Rate Limiting ────────────────────────────────────────
  describe('Rate Limiter', () => {
    it('should include rate limit headers', async () => {
      const res = await request(app).get('/health');
      expect(res.headers['x-ratelimit-limit']).toBe('20');
      expect(res.headers['x-ratelimit-remaining']).toBeDefined();
    });

    it('should return 429 after exceeding rate limit', async () => {
      // Send 20 requests (the limit)
      for (let i = 0; i < 20; i++) {
        await request(app).get('/health');
      }

      // 21st request should be rate limited
      const res = await request(app).get('/health');
      expect(res.status).toBe(429);
      expect(res.body.error).toBe('Too Many Requests');
      expect(res.headers['retry-after']).toBeDefined();
      expect(res.headers['x-ratelimit-remaining']).toBe('0');
    });
  });

  // ── Auth Routes ──────────────────────────────────────────
  describe('POST /api/auth/token', () => {
    it('should proxy token generation to auth service', async () => {
      (axios as any).mockResolvedValue({
        status: 200,
        data: { accessToken: 'mock-jwt-token' },
        headers: { 'content-type': 'application/json' },
      });

      const res = await request(app)
        .post('/api/auth/token')
        .send({
          email: 'user@example.com',
          name: 'Test User',
          provider: 'google',
          providerId: '123',
        });

      expect(res.status).toBe(200);
      expect(res.body.accessToken).toBe('mock-jwt-token');

      // Verify internal service key was injected
      expect(axios).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'POST',
          url: expect.stringContaining('/auth/token'),
          headers: expect.objectContaining({
            'X-Internal-Service-Key': 'default-internal-key',
          }),
        })
      );
    });
  });

  // ── JWT Authentication ───────────────────────────────────
  describe('JWT Authentication', () => {
    it('should return 401 without Authorization header', async () => {
      const res = await request(app).get('/api/products');
      expect(res.status).toBe(401);
    });

    it('should return 401 with malformed Authorization header', async () => {
      const res = await request(app)
        .get('/api/products')
        .set('Authorization', 'InvalidFormat');
      expect(res.status).toBe(401);
    });

    it('should validate token via auth service', async () => {
      // Mock auth service validation response
      (axios as any).mockImplementation((config: any) => {
        if (config.url.includes('/auth/validate')) {
          return Promise.resolve({
            status: 200,
            data: {
              valid: true,
              claims: { sub: 'user-1', email: 'user@test.com', role: 'USER' },
            },
          });
        }
        // Product service response
        return Promise.resolve({
          status: 200,
          data: [{ id: 'prod-1', name: 'Widget' }],
          headers: { 'content-type': 'application/json' },
        });
      });

      const res = await request(app)
        .get('/api/products')
        .set('Authorization', 'Bearer valid-token');

      expect(res.status).toBe(200);
    });
  });

  // ── RBAC ─────────────────────────────────────────────────
  describe('Role-Based Access Control', () => {
    it('should deny USER from ADMIN-only endpoints', async () => {
      (axios as any).mockImplementation((config: any) => {
        if (config.url.includes('/auth/validate')) {
          return Promise.resolve({
            status: 200,
            data: {
              valid: true,
              claims: { sub: 'user-1', email: 'user@test.com', role: 'USER' },
            },
          });
        }
        return Promise.resolve({ status: 200, data: {} });
      });

      const res = await request(app)
        .get('/api/admin/summary')
        .set('Authorization', 'Bearer user-token');

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Forbidden');
    });

    it('should allow ADMIN to access ADMIN-only endpoints', async () => {
      (axios as any).mockImplementation((config: any) => {
        if (config.url.includes('/auth/validate')) {
          return Promise.resolve({
            status: 200,
            data: {
              valid: true,
              claims: { sub: 'admin-1', email: 'admin@test.com', role: 'ADMIN' },
            },
          });
        }
        return Promise.resolve({ status: 200, data: {} });
      });

      const res = await request(app)
        .get('/api/admin/summary')
        .set('Authorization', 'Bearer admin-token');

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Admin summary');
    });

    it('should deny USER from creating products', async () => {
      (axios as any).mockImplementation((config: any) => {
        if (config.url.includes('/auth/validate')) {
          return Promise.resolve({
            status: 200,
            data: {
              valid: true,
              claims: { sub: 'user-1', email: 'user@test.com', role: 'USER' },
            },
          });
        }
        return Promise.resolve({ status: 200, data: {} });
      });

      const res = await request(app)
        .post('/api/products')
        .set('Authorization', 'Bearer user-token')
        .send({ name: 'Widget', price: 10, stock: 100 });

      expect(res.status).toBe(403);
    });
  });

  // ── Order Routes ─────────────────────────────────────────
  describe('POST /api/orders', () => {
    it('should inject userId from JWT claims', async () => {
      (axios as any).mockImplementation((config: any) => {
        if (config.url.includes('/auth/validate')) {
          return Promise.resolve({
            status: 200,
            data: {
              valid: true,
              claims: { sub: 'user-1', email: 'user@test.com', role: 'USER' },
            },
          });
        }
        // Order service response
        return Promise.resolve({
          status: 201,
          data: { id: 'order-1', userId: 'user-1', status: 'PENDING' },
          headers: { 'content-type': 'application/json' },
        });
      });

      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', 'Bearer user-token')
        .send({ items: [{ productId: 'prod-1', quantity: 2 }] });

      expect(res.status).toBe(201);

      // Verify userId was injected in the proxy request body
      const proxyCall = (axios as any).mock.calls.find(
        (call: any[]) => call[0].url?.includes('/orders')
      );
      expect(proxyCall).toBeDefined();
      expect(proxyCall[0].data.userId).toBe('user-1');
    });
    it('should proxy GET /api/orders', async () => {
      (axios as any).mockImplementation((config: any) => {
        if (config.url && config.url.includes('/auth/validate')) {
          return Promise.resolve({
            status: 200,
            data: { valid: true, claims: { sub: 'user-1', email: 'user@test.com', role: 'USER' } },
          });
        }
        return Promise.resolve({ status: 200, data: [], headers: {} });
      });
      const res = await request(app)
        .get('/api/orders')
        .set('Authorization', 'Bearer user-token');
      expect(res.status).toBe(200);
    });

    it('should proxy GET /api/orders/:id', async () => {
      (axios as any).mockImplementation((config: any) => {
        if (config.url && config.url.includes('/auth/validate')) {
          return Promise.resolve({
            status: 200,
            data: { valid: true, claims: { sub: 'user-1', email: 'user@test.com', role: 'USER' } },
          });
        }
        return Promise.resolve({ status: 200, data: {}, headers: {} });
      });
      const res = await request(app)
        .get('/api/orders/order-1')
        .set('Authorization', 'Bearer user-token');
      expect(res.status).toBe(200);
    });
  });

  // ── Product Routes ─────────────────────────────────────────
  describe('Product Routes', () => {
    beforeEach(() => {
      (axios as any).mockImplementation((config: any) => {
        if (config.url && config.url.includes('/auth/validate')) {
          return Promise.resolve({
            status: 200,
            data: {
              valid: true,
              claims: { sub: 'admin-1', email: 'admin@test.com', role: 'ADMIN' },
            },
            headers: {}
          });
        }
        return Promise.resolve({ status: 200, data: {}, headers: {} });
      });
    });

    it('should proxy GET /api/products/:id', async () => {
      const res = await request(app)
        .get('/api/products/prod-1')
        .set('Authorization', 'Bearer admin-token');
      expect(res.status).toBe(200);
    });

    it('should proxy POST /api/products', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', 'Bearer admin-token')
        .send({ name: 'Widget' });
      expect(res.status).toBe(200);
    });

    it('should proxy PUT /api/products/:id', async () => {
      const res = await request(app)
        .put('/api/products/prod-1')
        .set('Authorization', 'Bearer admin-token')
        .send({ name: 'Widget V2' });
      expect(res.status).toBe(200);
    });

    it('should proxy DELETE /api/products/:id', async () => {
      const res = await request(app)
        .delete('/api/products/prod-1')
        .set('Authorization', 'Bearer admin-token');
      expect(res.status).toBe(200);
    });
  });

  // ── Auth Additional Routes ─────────────────────────────────
  describe('POST /api/auth/validate', () => {
    it('should proxy token validation to auth service', async () => {
      (axios as any).mockResolvedValue({ status: 200, data: { valid: true }, headers: {} });
      const res = await request(app)
        .post('/api/auth/validate')
        .send({ token: 'mock-jwt-token' });
      expect(res.status).toBe(200);
      expect(res.body.valid).toBe(true);
    });
  });

  // ── Payment Webhook ──────────────────────────────────────
  describe('POST /api/payments/webhooks/stripe', () => {
    it('should proxy webhook without authentication', async () => {
      (axios as any).mockResolvedValue({
        status: 200,
        data: { status: 'COMPLETED' },
        headers: { 'content-type': 'application/json' },
      });

      const res = await request(app)
        .post('/api/payments/webhooks/stripe')
        .send({
          type: 'charge.succeeded',
          data: { object: { metadata: { orderId: 'order-1' } } },
        });

      expect(res.status).toBe(200);
    });
  });

  // ── Service Unavailability ───────────────────────────────
  describe('Downstream Service Errors', () => {
    it('should return 503 when service is unavailable', async () => {
      // Mock auth validation success, then service down
      (axios as any).mockImplementation((config: any) => {
        if (config.url.includes('/auth/validate')) {
          return Promise.resolve({
            status: 200,
            data: {
              valid: true,
              claims: { sub: 'user-1', email: 'user@test.com', role: 'USER' },
            },
          });
        }
        // Simulate connection refused
        const error: any = new Error('connect ECONNREFUSED');
        error.code = 'ECONNREFUSED';
        return Promise.reject(error);
      });

      const res = await request(app)
        .get('/api/products')
        .set('Authorization', 'Bearer valid-token');

      expect(res.status).toBe(503);
      expect(res.body.error).toBe('Service Unavailable');
    });
    it('should return 504 on request timeout', async () => {
      (axios as any).mockImplementation((config: any) => {
        if (config.url && config.url.includes('/auth/validate')) {
          return Promise.resolve({
            status: 200,
            data: { valid: true, claims: { sub: 'user-1', email: 'user@test.com', role: 'USER' } },
          });
        }
        const error: any = new Error('timeout');
        error.code = 'ECONNABORTED';
        return Promise.reject(error);
      });

      const res = await request(app)
        .get('/api/products')
        .set('Authorization', 'Bearer valid-token');

      expect(res.status).toBe(504);
      expect(res.body.error).toBe('Gateway Timeout');
    });

    it('should return 502 for general downstream errors', async () => {
      (axios as any).mockImplementation((config: any) => {
        if (config.url && config.url.includes('/auth/validate')) {
          return Promise.resolve({
            status: 200,
            data: { valid: true, claims: { sub: 'user-1', email: 'user@test.com', role: 'USER' } },
          });
        }
        const error: any = new Error('Unexpected Error');
        return Promise.reject(error);
      });

      const res = await request(app)
        .get('/api/products')
        .set('Authorization', 'Bearer valid-token');

      expect(res.status).toBe(502);
      expect(res.body.error).toBe('Bad Gateway');
    });
  });

  // ── 404 ──────────────────────────────────────────────────
  describe('404 Handler', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/api/unknown');
      expect(res.status).toBe(404);
    });
  });
});
