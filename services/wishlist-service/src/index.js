const { createApp } = require('./app');
const { createWishlistRepository } = require('./repositories/wishlist.repository');

const PORT = Number(process.env.PORT) || 3012;

async function start() {
  const wishlistRepository = createWishlistRepository({
    mongoUri: process.env.MONGO_URI,
  });

  await wishlistRepository.connect();

  const app = createApp({ wishlistRepository });
  const server = app.listen(PORT, () => {
    console.log(`wishlist-service listening on port ${PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await wishlistRepository.close();
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error('Failed to start wishlist-service:', err);
  process.exit(1);
});
