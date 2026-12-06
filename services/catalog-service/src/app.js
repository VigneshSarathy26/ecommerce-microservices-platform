const { createLogger } = require('./middleware/logger');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { InMemoryCatalogRepository } = require('./repositories/catalogRepository');
const { CatalogService } = require('./services/catalogService');
const { CatalogController } = require('./controllers/catalogController');
const { createCatalogRoutes } = require('./routes/catalogRoutes');
const { createMetricsTracker } = require('./middleware/metrics');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp(options = {}) {
  const repository = options.repository || new InMemoryCatalogRepository();
  const catalogService = options.catalogService || new CatalogService({ repository });
  const controller = new CatalogController({ catalogService, repository });
  const metrics = createMetricsTracker('catalog-service');

  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  const logger = createLogger('catalog-service');
  app.use(logger.middleware);
  app.locals.logger = logger;
  app.use(metrics.middleware);

  app.get('/health', controller.health);
  app.get('/ready', controller.ready);
  app.get('/metrics', (req, res) => {
    res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.status(200).send(metrics.renderPrometheus());
  });

  app.use('/api/catalog', createCatalogRoutes(controller));

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.locals.repository = repository;
  app.locals.catalogService = catalogService;

  return app;
}

module.exports = { createApp };
