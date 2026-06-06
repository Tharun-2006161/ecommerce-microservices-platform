import express from 'express';
import cors from 'cors';
import { correlationId } from './middleware/correlationId';
import { rateLimiter } from './middleware/rateLimiter';
import authRoutes from './routes/authRoutes';
import productRoutes from './routes/productRoutes';
import orderRoutes from './routes/orderRoutes';
import paymentRoutes from './routes/paymentRoutes';
import adminRoutes from './routes/adminRoutes';
import { logger } from './utils/logger';

const app = express();

// ── Global Middleware ────────────────────────────────────────
app.use(cors());
app.use(express.json());

// Correlation ID — must come before all route handling
app.use(correlationId);

// Rate Limiting — applied globally
app.use(rateLimiter);

// ── Health Check & Root ──────────────────────────────────────
app.get('/', (_req, res) => {
  res.status(200).json({
    message: 'Welcome to the E-Commerce API Gateway',
    version: '1.0.0',
    docs: 'Check the /api/* routes for endpoints',
  });
});

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'api-gateway' });
});

// ── Route Mounting ───────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

// ── 404 Handler ──────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Not Found', message: 'Route not found' });
});

// ── Global Error Handler ─────────────────────────────────────
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    logger.error({ error: err.message, stack: err.stack }, 'Unhandled error');
    res.status(500).json({ error: 'Internal Server Error' });
  }
);

export default app;
