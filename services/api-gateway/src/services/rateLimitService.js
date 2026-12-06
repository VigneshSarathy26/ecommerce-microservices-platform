class RateLimitService {
  constructor({
    repository,
    windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
    maxRequests = Number(process.env.RATE_LIMIT_MAX) || 100,
  }) {
    this.repository = repository;
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }

  async consume(key) {
    const { count, resetAt } = await this.repository.increment(key, this.windowMs);
    const remaining = Math.max(0, this.maxRequests - count);
    const allowed = count <= this.maxRequests;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));

    return {
      allowed,
      limit: this.maxRequests,
      remaining,
      resetAt,
      retryAfterSeconds,
    };
  }
}

module.exports = { RateLimitService };
