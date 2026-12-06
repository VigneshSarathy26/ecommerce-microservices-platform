class InMemoryCartRepository {
  constructor() {
    this.carts = new Map();
  }

  async init() {
    return true;
  }

  async ping() {
    return true;
  }

  async getCart(userId) {
    const raw = this.carts.get(String(userId));
    return raw ? JSON.parse(raw) : null;
  }

  async saveCart(userId, cart) {
    this.carts.set(String(userId), JSON.stringify(cart));
    return JSON.parse(this.carts.get(String(userId)));
  }

  async deleteCart(userId) {
    return this.carts.delete(String(userId));
  }

  async close() {
    this.carts.clear();
  }
}

class RedisCartRepository {
  constructor(redisClient, { ttlSeconds = 60 * 60 * 24 * 7, keyPrefix = 'cart:' } = {}) {
    this.redis = redisClient;
    this.ttlSeconds = ttlSeconds;
    this.keyPrefix = keyPrefix;
  }

  _key(userId) {
    return `${this.keyPrefix}${userId}`;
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

  async getCart(userId) {
    const raw = await this.redis.get(this._key(userId));
    return raw ? JSON.parse(raw) : null;
  }

  async saveCart(userId, cart) {
    const serialized = JSON.stringify(cart);
    if (this.ttlSeconds > 0) {
      await this.redis.set(this._key(userId), serialized, 'EX', this.ttlSeconds);
    } else {
      await this.redis.set(this._key(userId), serialized);
    }
    return JSON.parse(serialized);
  }

  async deleteCart(userId) {
    const count = await this.redis.del(this._key(userId));
    return count > 0;
  }

  async close() {
    await this.redis.quit();
  }
}

module.exports = {
  InMemoryCartRepository,
  RedisCartRepository,
};
