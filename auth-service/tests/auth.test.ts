import request from 'supertest';
import app from '../src/app';

// Mock Prisma
jest.mock('../src/prisma/client', () => ({
  __esModule: true,
  default: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
  },
}));

import prisma from '../src/prisma/client';

const INTERNAL_KEY = 'default-internal-key';

describe('Auth Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', service: 'auth-service' });
    });
  });

  describe('POST /auth/token', () => {
    const validBody = {
      email: 'user@example.com',
      name: 'Test User',
      provider: 'google',
      providerId: '12345',
    };

    it('should return 403 without internal service key', async () => {
      const res = await request(app).post('/auth/token').send(validBody);
      expect(res.status).toBe(403);
    });

    it('should return 400 if email is missing', async () => {
      const res = await request(app)
        .post('/auth/token')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({ name: 'Test', provider: 'google', providerId: '123' });
      expect(res.status).toBe(400);
    });

    it('should create a new user and return token', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue({
        id: 'user-1',
        email: 'user@example.com',
        name: 'Test User',
        role: 'USER',
        provider: 'google',
        providerId: '12345',
      });

      const res = await request(app)
        .post('/auth/token')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send(validBody);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('accessToken');
      expect(typeof res.body.accessToken).toBe('string');
    });

    it('should return token for existing user', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'user-1',
        email: 'user@example.com',
        name: 'Test User',
        role: 'USER',
        provider: 'google',
        providerId: '12345',
      });

      const res = await request(app)
        .post('/auth/token')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send(validBody);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('accessToken');
    });
  });

  describe('POST /auth/validate', () => {
    it('should return 403 without internal service key', async () => {
      const res = await request(app)
        .post('/auth/validate')
        .send({ token: 'some-token' });
      expect(res.status).toBe(403);
    });

    it('should return 400 if token is missing', async () => {
      const res = await request(app)
        .post('/auth/validate')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({});
      expect(res.status).toBe(400);
    });

    it('should validate a valid token', async () => {
      // First generate a token
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue({
        id: 'user-1',
        email: 'user@example.com',
        name: 'Test User',
        role: 'USER',
        provider: 'google',
        providerId: '12345',
      });

      const tokenRes = await request(app)
        .post('/auth/token')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({
          email: 'user@example.com',
          name: 'Test User',
          provider: 'google',
          providerId: '12345',
        });

      const { accessToken } = tokenRes.body;

      // Now validate
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'user-1',
        email: 'user@example.com',
        name: 'Test User',
        role: 'USER',
      });

      const res = await request(app)
        .post('/auth/validate')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({ token: accessToken });

      expect(res.status).toBe(200);
      expect(res.body.valid).toBe(true);
      expect(res.body.claims).toHaveProperty('sub', 'user-1');
      expect(res.body.claims).toHaveProperty('email', 'user@example.com');
      expect(res.body.claims).toHaveProperty('role', 'USER');
    });

    it('should reject an invalid token', async () => {
      const res = await request(app)
        .post('/auth/validate')
        .set('X-Internal-Service-Key', INTERNAL_KEY)
        .send({ token: 'invalid-token' });

      expect(res.status).toBe(200);
      expect(res.body.valid).toBe(false);
    });
  });

  describe('404 handler', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/unknown');
      expect(res.status).toBe(404);
    });
  });
});
