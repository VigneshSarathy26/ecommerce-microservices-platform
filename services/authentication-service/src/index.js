const { Pool } = require('pg');
const { createApp } = require('./app');
const {
  InMemoryAuthRepository,
  PostgresAuthRepository,
} = require('./repositories/authRepository');

async function start() {
  const port = Number(process.env.PORT) || 3001;
  let repository;

  if (process.env.DATABASE_URL && process.env.USE_IN_MEMORY !== 'true') {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    repository = new PostgresAuthRepository(pool);
    await repository.init();
  } else {
    repository = new InMemoryAuthRepository();
    await repository.init();
  }

  const app = createApp({ repository });
  const server = app.listen(port, () => {
    console.log(`authentication-service listening on port ${port}`);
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
    console.error('Failed to start authentication-service:', err);
    process.exit(1);
  });
}

module.exports = { start };
