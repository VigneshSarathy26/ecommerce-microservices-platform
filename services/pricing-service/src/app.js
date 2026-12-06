const { createLogger } = require('./middleware/logger');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { AppError } = require('./models/pricing.model');
const { createPricingRepository } = require('./repositories/pricing.repository');
const { PricingService } = require('./services/pricing.service');
const { PricingController } = require('./controllers/pricing.controller');
const { createPricingRoutes } = require('./routes/pricing.routes');

function createApp(deps = {}) {
  const app = express();

  const pricingRepository =
    deps.pricingRepository ||
    createPricingRepository({ databaseUrl: process.env.DATABASE_URL });

  const metrics = {
    httpRequestsTotal: 0,
    priceCalculationsTotal: 0,
  };

  const pricingService =
    deps.pricingService ||
    new PricingService({ pricingRepository, metrics });
  const pricingController = new PricingController(pricingService);

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  const logger = createLogger('pricing-service');
  app.use(logger.middleware);
  app.locals.logger = logger;

  app.use((req, res, next) => {
    metrics.httpRequestsTotal += 1;
    next();
  });

  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'pricing-service',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/ready', async (req, res) => {
    const dbReady = await pricingRepository.isReady();
    res.status(dbReady ? 200 : 503).json({
      status: dbReady ? 'ready' : 'not_ready',
      service: 'pricing-service',
      dependencies: { database: dbReady },
    });
  });

  app.get('/metrics', (req, res) => {
    const body = [
      '# HELP http_requests_total Total HTTP requests received',
      '# TYPE http_requests_total counter',
      `http_requests_total{service="pricing-service"} ${metrics.httpRequestsTotal}`,
      '# HELP price_calculations_total Total price calculations performed',
      '# TYPE price_calculations_total counter',
      `price_calculations_total ${metrics.priceCalculationsTotal}`,
    ].join('\n');
    res.set('Content-Type', 'text/plain; version=0.0.4').status(200).send(`${body}\n`);
  });

  app.use('/api/pricing', createPricingRoutes(pricingController));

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

  app.locals.pricingRepository = pricingRepository;
  app.locals.pricingService = pricingService;

  return app;
}

const app = createApp();
module.exports = app;
module.exports.createApp = createApp;
