export interface ServiceConfig {
  port: number;
  internalServiceKey: string;
  productServiceUrl: string;
}

export const config: ServiceConfig = {
  port: parseInt(process.env.PORT || '3003', 10),
  internalServiceKey: process.env.INTERNAL_SERVICE_KEY || 'default-internal-key',
  productServiceUrl: process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002',
};
