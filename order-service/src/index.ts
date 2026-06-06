import app from './app';
import { config } from './config';
import { logger } from './utils/logger';

const start = async () => {
  try {
    app.listen(config.port, () => {
      logger.info(`Order service running on port ${config.port}`);
    });
  } catch (error) {
    logger.error(error, 'Failed to start order service');
    process.exit(1);
  }
};

start();
