export interface ServiceConfig {
  port: number;
  internalServiceKey: string;
}

export const config: ServiceConfig = {
  port: parseInt(process.env.PORT || '3002', 10),
  internalServiceKey: process.env.INTERNAL_SERVICE_KEY || 'default-internal-key',
};
