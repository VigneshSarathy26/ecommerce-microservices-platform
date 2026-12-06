const { createLogger } = require('./middleware/logger');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { AppError } = require('./models/return.model');
const { createReturnRepository } = require('./repositories/return.repository');
const { createEventBus } = require('./repositories/eventBus');
const { ReturnService } = require('./services/return.service');
const { ReturnController } = require('./controllers/return.controller');
const { createReturnRoutes } = require('./routes/return.routes');

function createApp(deps = {}) {
  const app = express();

  const returnRepository =
    deps.returnRepository ||
    createReturnRepository({ databaseUrl: process.env.DATABASE_URL });
  const eventBus =
    deps.eventBus ||
    createEventBus({
      kafkaBrokers: process.env.KAFKA_BROKERS,
      clientId: 'return-refund-service',
    });

  const metrics = {
    httpRequestsTotal: 0,
    returnsRequestedTotal: 0,
    refundsInitiatedTotal: 0,
  };

  const returnService =
    deps.returnService ||
    new ReturnService({ returnRepository, eventBus, metrics });
  const returnController = new ReturnController(returnService);

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  const logger = createLogger('return-refund-service');
  app.use(logger.middleware);
  app.locals.logger = logger;

  app.use((req, res, next) => {
    metrics.httpRequestsTotal += 1;
    next();
  });

  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'return-refund-service',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/ready', async (req, res) => {
    const dbReady = await returnRepository.isReady();
    const busReady = await eventBus.isReady();
    const ready = dbReady && busReady;
    res.status(ready ? 200 : 503).json({
      status: ready ? 'ready' : 'not_ready',
      service: 'return-refund-service',
      dependencies: { database: dbReady, kafka: busReady },
    });
  });

  app.get('/metrics', (req, res) => {
    const body = [
      '# HELP http_requests_total Total HTTP requests received',
      '# TYPE http_requests_total counter',
      `http_requests_total{service="return-refund-service"} ${metrics.httpRequestsTotal}`,
      '# HELP returns_requested_total Total return requests created',
      '# TYPE returns_requested_total counter',
      `returns_requested_total ${metrics.returnsRequestedTotal}`,
      '# HELP refunds_initiated_total Total refunds initiated',
      '# TYPE refunds_initiated_total counter',
      `refunds_initiated_total ${metrics.refundsInitiatedTotal}`,
    ].join('\n');
    res.set('Content-Type', 'text/plain; version=0.0.4').status(200).send(`${body}\n`);
  });

  app.use('/api/returns', createReturnRoutes(returnController));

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

  app.locals.returnRepository = returnRepository;
  app.locals.eventBus = eventBus;
  app.locals.returnService = returnService;

  return app;
}

const app = createApp();
module.exports = app;
module.exports.createApp = createApp;
