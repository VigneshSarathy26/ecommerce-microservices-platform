const { createApp } = require('./app');
const { createCouponRepository } = require('./repositories/coupon.repository');

const PORT = Number(process.env.PORT) || 3014;

async function start() {
  const couponRepository = createCouponRepository({
    databaseUrl: process.env.DATABASE_URL,
  });

  await couponRepository.ensureSchema();

  const app = createApp({ couponRepository });
  const server = app.listen(PORT, () => {
    console.log(`coupon-service listening on port ${PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await couponRepository.close();
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error('Failed to start coupon-service:', err);
  process.exit(1);
});
