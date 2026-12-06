const Redis = require('ioredis');
const { createApp } = require('./app');
const {
  InMemoryRateLimitRepository,
  RedisRateLimitRepository,
} = require('./repositories/rateLimitRepository');

async function start() {
  const port = Number(process.env.PORT) || 8080;
  let rateLimitRepository = new InMemoryRateLimitRepository();

  if ((process.env.REDIS_HOST || process.env.REDIS_URL) && process.env.USE_IN_MEMORY !== 'true') {
    const client = process.env.REDIS_URL
      ? new Redis(process.env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 })
      : new Redis({
          host: process.env.REDIS_HOST,
          port: Number(process.env.REDIS_PORT) || 6379,
          lazyConnect: true,
          maxRetriesPerRequest: 1,
        });

    const redisRepo = new RedisRateLimitRepository(client);
    try {
      await redisRepo.init();
      await redisRepo.ping();
      rateLimitRepository = redisRepo;
    } catch (err) {
      console.warn('Redis unavailable for api-gateway, falling back to in-memory rate limiter:', err.message);
      try {
        await client.disconnect();
      } catch {
        // ignore
      }
    }
  } else {
    await rateLimitRepository.init();
  }

  const app = createApp({ rateLimitRepository });
  const server = app.listen(port, () => {
    console.log(`api-gateway listening on port ${port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await rateLimitRepository.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start api-gateway:', err);
    process.exit(1);
  });
}

module.exports = { start };
