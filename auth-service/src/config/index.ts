export interface ServiceConfig {
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  internalServiceKey: string;
  databaseUrl: string;
}

export const config: ServiceConfig = {
  port: parseInt(process.env.PORT || '3001', 10),
  jwtSecret: process.env.JWT_SECRET || 'default-jwt-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  internalServiceKey: process.env.INTERNAL_SERVICE_KEY || 'default-internal-key',
  databaseUrl: process.env.DATABASE_URL || '',
};
