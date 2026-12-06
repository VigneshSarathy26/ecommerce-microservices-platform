const Redis = require('ioredis');
const { createApp } = require('./app');
const {
  InMemoryCartRepository,
  RedisCartRepository,
} = require('./repositories/cartRepository');

async function start() {
  const port = Number(process.env.PORT) || 3006;
  let repository;

  if ((process.env.REDIS_HOST || process.env.REDIS_URL) && process.env.USE_IN_MEMORY !== 'true') {
    const client = process.env.REDIS_URL
      ? new Redis(process.env.REDIS_URL, { lazyConnect: true })
      : new Redis({
          host: process.env.REDIS_HOST,
          port: Number(process.env.REDIS_PORT) || 6379,
          lazyConnect: true,
        });
    repository = new RedisCartRepository(client);
    await repository.init();
  } else {
    repository = new InMemoryCartRepository();
    await repository.init();
  }

  const app = createApp({ repository });
  const server = app.listen(port, () => {
    console.log(`cart-service listening on port ${port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await repository.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start cart-service:', err);
    process.exit(1);
  });
}

module.exports = { start };
