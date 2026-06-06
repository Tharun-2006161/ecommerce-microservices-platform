export interface GatewayConfig {
  port: number;
  authServiceUrl: string;
  productServiceUrl: string;
  orderServiceUrl: string;
  paymentServiceUrl: string;
  internalServiceKey: string;
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
}

export const config: GatewayConfig = {
  port: parseInt(process.env.PORT || '3000', 10),
  authServiceUrl: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
  productServiceUrl: process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002',
  orderServiceUrl: process.env.ORDER_SERVICE_URL || 'http://localhost:3003',
  paymentServiceUrl: process.env.PAYMENT_SERVICE_URL || 'http://localhost:3004',
  internalServiceKey: process.env.INTERNAL_SERVICE_KEY || 'default-internal-key',
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '20', 10),
};
