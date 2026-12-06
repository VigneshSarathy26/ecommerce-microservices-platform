const { createApp } = require('./app');
const { createPaymentRepository } = require('./repositories/payment.repository');
const { createEventBus } = require('./repositories/eventBus');

const PORT = Number(process.env.PORT) || 3008;

async function start() {
  const paymentRepository = createPaymentRepository({ databaseUrl: process.env.DATABASE_URL });
  const eventBus = createEventBus({
    kafkaBrokers: process.env.KAFKA_BROKERS,
    clientId: 'payment-service',
  });

  await paymentRepository.ensureSchema();
  await eventBus.connect();

  const app = createApp({ paymentRepository, eventBus });

  await eventBus.subscribe(['return-events'], async (event) => {
    await app.locals.paymentService.handleExternalEvent(event);
  });

  const server = app.listen(PORT, () => {
    console.log(`payment-service listening on port ${PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await eventBus.disconnect();
      await paymentRepository.close();
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error('Failed to start payment-service:', err);
  process.exit(1);
});
