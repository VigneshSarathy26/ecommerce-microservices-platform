const { MongoClient } = require('mongodb');
const { createApp } = require('./app');
const {
  InMemoryProductRepository,
  MongoProductRepository,
} = require('./repositories/productRepository');

async function start() {
  const port = Number(process.env.PORT) || 3003;
  let repository;

  if (process.env.MONGO_URI && process.env.USE_IN_MEMORY !== 'true') {
    const client = new MongoClient(process.env.MONGO_URI);
    repository = new MongoProductRepository(client, 'product_db');
    await repository.init();
  } else {
    repository = new InMemoryProductRepository();
    await repository.init();
  }

  const app = createApp({ repository });
  const server = app.listen(port, () => {
    console.log(`product-service listening on port ${port}`);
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
    console.error('Failed to start product-service:', err);
    process.exit(1);
  });
}

module.exports = { start };
