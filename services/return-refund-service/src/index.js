const { createApp } = require('./app');
const { createReturnRepository } = require('./repositories/return.repository');
const { createEventBus } = require('./repositories/eventBus');

const PORT = Number(process.env.PORT) || 3016;

async function start() {
  const returnRepository = createReturnRepository({
    databaseUrl: process.env.DATABASE_URL,
  });
  const eventBus = createEventBus({
    kafkaBrokers: process.env.KAFKA_BROKERS,
    clientId: 'return-refund-service',
  });

  await returnRepository.ensureSchema();
  await eventBus.connect();

  const app = createApp({ returnRepository, eventBus });

  await eventBus.subscribe(['payment-events'], async (event) => {
    await app.locals.returnService.handleExternalEvent(event);
  });

  const server = app.listen(PORT, () => {
    console.log(`return-refund-service listening on port ${PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await eventBus.disconnect();
      await returnRepository.close();
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error('Failed to start return-refund-service:', err);
  process.exit(1);
});
