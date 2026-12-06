const { createLogger } = require('./middleware/logger');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { InMemoryCartRepository } = require('./repositories/cartRepository');
const { CartService } = require('./services/cartService');
const { CartController } = require('./controllers/cartController');
const { createCartRoutes } = require('./routes/cartRoutes');
const { createMetricsTracker } = require('./middleware/metrics');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp(options = {}) {
  const repository = options.repository || new InMemoryCartRepository();
  const cartService = options.cartService || new CartService({ repository, taxRate: options.taxRate });
  const controller = new CartController({ cartService, repository });
  const metrics = createMetricsTracker('cart-service');

  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  const logger = createLogger('cart-service');
  app.use(logger.middleware);
  app.locals.logger = logger;
  app.use(metrics.middleware);

  app.get('/health', controller.health);
  app.get('/ready', controller.ready);
  app.get('/metrics', (req, res) => {
    res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.status(200).send(metrics.renderPrometheus());
  });

  app.use('/api/cart', createCartRoutes(controller));

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.locals.repository = repository;
  app.locals.cartService = cartService;

  return app;
}

module.exports = { createApp };
