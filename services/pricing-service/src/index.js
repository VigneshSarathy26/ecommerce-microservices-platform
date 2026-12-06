const { createApp } = require('./app');
const { createPricingRepository } = require('./repositories/pricing.repository');

const PORT = Number(process.env.PORT) || 3015;

async function start() {
  const pricingRepository = createPricingRepository({
    databaseUrl: process.env.DATABASE_URL,
  });

  await pricingRepository.ensureSchema();

  const app = createApp({ pricingRepository });
  const server = app.listen(PORT, () => {
    console.log(`pricing-service listening on port ${PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await pricingRepository.close();
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error('Failed to start pricing-service:', err);
  process.exit(1);
});
