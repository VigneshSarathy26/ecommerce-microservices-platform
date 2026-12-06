const { createLogger } = require('./middleware/logger');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { InMemoryProductRepository } = require('./repositories/productRepository');
const { ProductService } = require('./services/productService');
const { ProductController } = require('./controllers/productController');
const { createProductRoutes } = require('./routes/productRoutes');
const { createMetricsTracker } = require('./middleware/metrics');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp(options = {}) {
  const repository = options.repository || new InMemoryProductRepository();
  const productService = options.productService || new ProductService({ repository });
  const controller = new ProductController({ productService, repository });
  const metrics = createMetricsTracker('product-service');

  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  const logger = createLogger('product-service');
  app.use(logger.middleware);
  app.locals.logger = logger;
  app.use(metrics.middleware);

  app.get('/health', controller.health);
  app.get('/ready', controller.ready);
  app.get('/metrics', (req, res) => {
    res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.status(200).send(metrics.renderPrometheus());
  });

  app.use('/api/products', createProductRoutes(controller));

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.locals.repository = repository;
  app.locals.productService = productService;

  return app;
}

module.exports = { createApp };
