export interface ServiceConfig {
  port: number;
  internalServiceKey: string;
  orderServiceUrl: string;
}

export const config: ServiceConfig = {
  port: parseInt(process.env.PORT || '3004', 10),
  internalServiceKey: process.env.INTERNAL_SERVICE_KEY || 'default-internal-key',
  orderServiceUrl: process.env.ORDER_SERVICE_URL || 'http://localhost:3003',
};
