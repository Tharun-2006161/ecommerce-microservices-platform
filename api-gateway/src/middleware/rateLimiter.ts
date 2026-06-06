import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { logger } from '../utils/logger';

/**
 * Sliding Window Rate Limiter
 *
 * Implements per-IP rate limiting:
 * - 20 requests per minute per IP (configurable)
 * - Returns 429 Too Many Requests when exceeded
 * - Includes standard rate limit headers:
 *   - X-RateLimit-Limit
 *   - X-RateLimit-Remaining
 *   - X-RateLimit-Reset
 *   - Retry-After (when rate limited)
 */

interface RateLimitEntry {
  timestamps: number[];
}

const store = new Map<string, RateLimitEntry>();

// Cleanup stale entries every 5 minutes
const cleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    entry.timestamps = entry.timestamps.filter(
      (ts) => now - ts < config.rateLimitWindowMs
    );
    if (entry.timestamps.length === 0) {
      store.delete(key);
    }
  }
}, 5 * 60 * 1000);

if (cleanupInterval.unref) {
  cleanupInterval.unref();
}

export const rateLimiter = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const correlationId = req.headers['x-request-id'] as string;
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = config.rateLimitWindowMs;
  const maxRequests = config.rateLimitMaxRequests;

  let entry = store.get(clientIp);
  if (!entry) {
    entry = { timestamps: [] };
    store.set(clientIp, entry);
  }

  // Remove timestamps outside the current window
  entry.timestamps = entry.timestamps.filter((ts) => now - ts < windowMs);

  if (entry.timestamps.length >= maxRequests) {
    const oldestInWindow = entry.timestamps[0];
    const resetTime = oldestInWindow + windowMs;
    const retryAfterSeconds = Math.ceil((resetTime - now) / 1000);

    logger.warn(
      { correlationId, clientIp, requestCount: entry.timestamps.length },
      'Rate limit exceeded'
    );

    res.setHeader('X-RateLimit-Limit', maxRequests.toString());
    res.setHeader('X-RateLimit-Remaining', '0');
    res.setHeader('X-RateLimit-Reset', Math.ceil(resetTime / 1000).toString());
    res.setHeader('Retry-After', retryAfterSeconds.toString());

    res.status(429).json({
      error: 'Too Many Requests',
      message: `Rate limit exceeded. Try again in ${retryAfterSeconds} seconds.`,
      retryAfter: retryAfterSeconds,
    });
    return;
  }

  // Record this request
  entry.timestamps.push(now);
  const remaining = maxRequests - entry.timestamps.length;

  res.setHeader('X-RateLimit-Limit', maxRequests.toString());
  res.setHeader('X-RateLimit-Remaining', remaining.toString());
  res.setHeader(
    'X-RateLimit-Reset',
    Math.ceil((now + windowMs) / 1000).toString()
  );

  next();
};

/**
 * Reset the rate limiter store (for testing).
 */
export const resetRateLimiterStore = (): void => {
  store.clear();
};
