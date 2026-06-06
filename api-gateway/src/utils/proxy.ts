import { Request, Response } from 'express';
import axios, { AxiosError } from 'axios';
import { config } from '../config';
import { logger } from '../utils/logger';

/**
 * Proxies requests from the API Gateway to downstream microservices.
 * Injects internal service key and correlation ID into forwarded requests.
 */
export const proxyRequest = async (
  req: Request,
  res: Response,
  targetBaseUrl: string,
  targetPath: string
): Promise<void> => {
  const correlationId = req.headers['x-request-id'] as string;
  const url = `${targetBaseUrl}${targetPath}`;

  const headers: Record<string, string> = {
    'X-Internal-Service-Key': config.internalServiceKey,
    'X-Request-ID': correlationId,
    'Content-Type': 'application/json',
  };

  // Forward user context if present (set by authenticateJWT)
  const user = (req as any).user;
  if (user) {
    headers['X-User-Id'] = user.sub;
    headers['X-User-Email'] = user.email;
    headers['X-User-Role'] = user.role;
  }

  try {
    logger.info(
      { correlationId, method: req.method, targetUrl: url },
      'Proxying request to downstream service'
    );

    const response = await axios({
      method: req.method as any,
      url,
      data: req.body,
      headers,
      params: req.query,
      timeout: 30000,
      validateStatus: () => true, // Don't throw on non-2xx
    });

    // Forward response headers
    if (response.headers['content-type']) {
      res.setHeader('Content-Type', response.headers['content-type'] as string);
    }

    res.status(response.status).json(response.data);
  } catch (error: any) {
    const axiosError = error as AxiosError;

    if (axiosError.code === 'ECONNREFUSED') {
      logger.error(
        { correlationId, targetUrl: url },
        'Downstream service unavailable'
      );
      res.status(503).json({
        error: 'Service Unavailable',
        message: 'Downstream service is temporarily unavailable',
      });
      return;
    }

    if (axiosError.code === 'ECONNABORTED') {
      logger.error({ correlationId, targetUrl: url }, 'Request timeout');
      res.status(504).json({
        error: 'Gateway Timeout',
        message: 'Downstream service did not respond in time',
      });
      return;
    }

    logger.error(
      { correlationId, error: error.message, targetUrl: url },
      'Proxy request failed'
    );
    res.status(502).json({
      error: 'Bad Gateway',
      message: 'Error communicating with downstream service',
    });
  }
};
