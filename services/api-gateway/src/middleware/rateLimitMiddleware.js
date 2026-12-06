function createRateLimitMiddleware({ rateLimitService }) {
  return async function rateLimitMiddleware(req, res, next) {
    try {
      const key = req.user?.sub || req.ip || req.socket?.remoteAddress || 'unknown';
      const result = await rateLimitService.consume(String(key));

      res.set('X-RateLimit-Limit', String(result.limit));
      res.set('X-RateLimit-Remaining', String(result.remaining));
      res.set('X-RateLimit-Reset', String(Math.ceil(result.resetAt / 1000)));

      if (!result.allowed) {
        res.set('Retry-After', String(result.retryAfterSeconds));
        return res.status(429).json({
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests, please try again later',
            retryAfterSeconds: result.retryAfterSeconds,
          },
        });
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = { createRateLimitMiddleware };
