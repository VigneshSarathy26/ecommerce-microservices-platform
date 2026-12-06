const { createLogger } = require('./middleware/logger');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { AppError } = require('./models/wishlist.model');
const { createWishlistRepository } = require('./repositories/wishlist.repository');
const { WishlistService } = require('./services/wishlist.service');
const { WishlistController } = require('./controllers/wishlist.controller');
const { createWishlistRoutes } = require('./routes/wishlist.routes');

function createApp(deps = {}) {
  const app = express();

  const wishlistRepository =
    deps.wishlistRepository ||
    createWishlistRepository({ mongoUri: process.env.MONGO_URI });

  const metrics = {
    httpRequestsTotal: 0,
    wishlistItemsAddedTotal: 0,
    wishlistItemsRemovedTotal: 0,
  };

  const wishlistService =
    deps.wishlistService ||
    new WishlistService({ wishlistRepository, metrics });
  const wishlistController = new WishlistController(wishlistService);

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  const logger = createLogger('wishlist-service');
  app.use(logger.middleware);
  app.locals.logger = logger;

  app.use((req, res, next) => {
    metrics.httpRequestsTotal += 1;
    next();
  });

  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'wishlist-service',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/ready', async (req, res) => {
    const dbReady = await wishlistRepository.isReady();
    res.status(dbReady ? 200 : 503).json({
      status: dbReady ? 'ready' : 'not_ready',
      service: 'wishlist-service',
      dependencies: { mongodb: dbReady },
    });
  });

  app.get('/metrics', (req, res) => {
    const body = [
      '# HELP http_requests_total Total HTTP requests received',
      '# TYPE http_requests_total counter',
      `http_requests_total{service="wishlist-service"} ${metrics.httpRequestsTotal}`,
      '# HELP wishlist_items_added_total Total items added to wishlists',
      '# TYPE wishlist_items_added_total counter',
      `wishlist_items_added_total ${metrics.wishlistItemsAddedTotal}`,
      '# HELP wishlist_items_removed_total Total items removed from wishlists',
      '# TYPE wishlist_items_removed_total counter',
      `wishlist_items_removed_total ${metrics.wishlistItemsRemovedTotal}`,
    ].join('\n');
    res.set('Content-Type', 'text/plain; version=0.0.4').status(200).send(`${body}\n`);
  });

  app.use('/api/wishlist', createWishlistRoutes(wishlistController));

  app.use((req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found` },
    });
  });

  app.use((err, req, res, next) => {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({
        error: { code: err.code, message: err.message },
      });
    }
    return res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message || 'Internal server error' },
    });
  });

  app.locals.wishlistRepository = wishlistRepository;
  app.locals.wishlistService = wishlistService;

  return app;
}

const app = createApp();
module.exports = app;
module.exports.createApp = createApp;
