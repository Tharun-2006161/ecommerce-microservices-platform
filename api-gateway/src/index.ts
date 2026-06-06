import app from './app';
import { config } from './config';
import { logger } from './utils/logger';

const start = async () => {
  try {
    app.listen(config.port, () => {
      logger.info(`API Gateway running on port ${config.port}`);
      logger.info({
        authService: config.authServiceUrl,
        productService: config.productServiceUrl,
        orderService: config.orderServiceUrl,
        paymentService: config.paymentServiceUrl,
      }, 'Service endpoints configured');
    });
  } catch (error) {
    logger.error(error, 'Failed to start API Gateway');
    process.exit(1);
  }
};

start();
