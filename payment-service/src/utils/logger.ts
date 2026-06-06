import pino from 'pino';

export const createLogger = (service: string) => {
  return pino({
    name: service,
    level: process.env.LOG_LEVEL || 'info',
    transport:
      process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test'
        ? { target: 'pino-pretty', options: { colorize: true } }
        : undefined,
    mixin() {
      return { service };
    },
  });
};

export const logger = createLogger('payment-service');
