import express from 'express';
import cors from 'cors';
import productRoutes from './routes/productRoutes';
import inventoryRoutes from './routes/inventoryRoutes';
import { correlationId } from './middleware/correlationId';
import { logger } from './utils/logger';

const app = express();

app.use(cors());
app.use(express.json());
app.use(correlationId);

// Health check
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'product-service' });
});

// Routes
app.use('/products', productRoutes);
app.use('/inventory', inventoryRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

// Error handler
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
