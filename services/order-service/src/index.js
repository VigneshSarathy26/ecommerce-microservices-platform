const { createApp } = require('./app');
const { createOrderRepository } = require('./repositories/order.repository');
const { createEventBus } = require('./repositories/eventBus');

const PORT = Number(process.env.PORT) || 3007;

async function start() {
  const orderRepository = createOrderRepository({ databaseUrl: process.env.DATABASE_URL });
  const eventBus = createEventBus({
    kafkaBrokers: process.env.KAFKA_BROKERS,
    clientId: 'order-service',
  });

  await orderRepository.ensureSchema();
  await eventBus.connect();

  const app = createApp({ orderRepository, eventBus });

  await eventBus.subscribe(['payment-events'], async (event) => {
    await app.locals.orderService.handleExternalEvent(event);
  });

  const server = app.listen(PORT, () => {
    console.log(`order-service listening on port ${PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await eventBus.disconnect();
      await orderRepository.close();
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error('Failed to start order-service:', err);
  process.exit(1);
});
