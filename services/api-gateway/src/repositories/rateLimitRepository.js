class InMemoryRateLimitRepository {
  constructor() {
    this.buckets = new Map();
  }

  async init() {
    return true;
  }

  async ping() {
    return true;
  }

  async increment(key, windowMs) {
    const now = Date.now();
    const existing = this.buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      const resetAt = now + windowMs;
      this.buckets.set(key, { count: 1, resetAt });
      return { count: 1, resetAt };
    }

    existing.count += 1;
    return { count: existing.count, resetAt: existing.resetAt };
  }

  async close() {
    this.buckets.clear();
  }
}

class RedisRateLimitRepository {
  constructor(redisClient, { keyPrefix = 'ratelimit:' } = {}) {
    this.redis = redisClient;
    this.keyPrefix = keyPrefix;
  }

  async init() {
    if (this.redis.status === 'wait') {
      await this.redis.connect();
    }
    return true;
  }

  async ping() {
    const res = await this.redis.ping();
    return res === 'PONG';
  }

  async increment(key, windowMs) {
    const redisKey = `${this.keyPrefix}${key}`;
    const count = await this.redis.incr(redisKey);
    if (count === 1) {
      await this.redis.pexpire(redisKey, windowMs);
    }
    let ttl = await this.redis.pttl(redisKey);
    if (ttl < 0) {
      await this.redis.pexpire(redisKey, windowMs);
      ttl = windowMs;
    }
    return { count, resetAt: Date.now() + ttl };
  }

  async close() {
    await this.redis.quit();
  }
}

module.exports = {
  InMemoryRateLimitRepository,
  RedisRateLimitRepository,
};
