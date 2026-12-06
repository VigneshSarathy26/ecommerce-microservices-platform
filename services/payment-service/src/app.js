const { createLogger } = require('./middleware/logger');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { AppError } = require('./models/payment.model');
const { createPaymentRepository } = require('./repositories/payment.repository');
const { createEventBus } = require('./repositories/eventBus');
const { PaymentService } = require('./services/payment.service');
const { PaymentController } = require('./controllers/payment.controller');
const { createPaymentRoutes } = require('./routes/payment.routes');

function createApp(deps = {}) {
  const app = express();

  const paymentRepository =
    deps.paymentRepository ||
    createPaymentRepository({ databaseUrl: process.env.DATABASE_URL });
  const eventBus =
    deps.eventBus ||
    createEventBus({
      kafkaBrokers: process.env.KAFKA_BROKERS,
      clientId: 'payment-service',
    });

  const metrics = {
    httpRequestsTotal: 0,
    paymentsCompletedTotal: 0,
    paymentsFailedTotal: 0,
    refundsCompletedTotal: 0,
  };

  const paymentService =
    deps.paymentService ||
    new PaymentService({ paymentRepository, eventBus, metrics });
  const paymentController = new PaymentController(paymentService);

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  const logger = createLogger('payment-service');
  app.use(logger.middleware);
  app.locals.logger = logger;

  app.use((req, res, next) => {
    metrics.httpRequestsTotal += 1;
    next();
  });

  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'payment-service',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/ready', async (req, res) => {
    const dbReady = await paymentRepository.isReady();
    const busReady = await eventBus.isReady();
    const ready = dbReady && busReady;
    res.status(ready ? 200 : 503).json({
      status: ready ? 'ready' : 'not_ready',
      service: 'payment-service',
      dependencies: { database: dbReady, kafka: busReady },
    });
  });

  app.get('/metrics', (req, res) => {
    const body = [
      '# HELP http_requests_total Total HTTP requests received',
      '# TYPE http_requests_total counter',
      `http_requests_total{service="payment-service"} ${metrics.httpRequestsTotal}`,
      '# HELP payments_completed_total Total completed payments',
      '# TYPE payments_completed_total counter',
      `payments_completed_total ${metrics.paymentsCompletedTotal}`,
      '# HELP payments_failed_total Total failed payments',
      '# TYPE payments_failed_total counter',
      `payments_failed_total ${metrics.paymentsFailedTotal}`,
      '# HELP refunds_completed_total Total completed refunds',
      '# TYPE refunds_completed_total counter',
      `refunds_completed_total ${metrics.refundsCompletedTotal}`,
    ].join('\n');
    res.set('Content-Type', 'text/plain; version=0.0.4').status(200).send(`${body}\n`);
  });

  app.use('/api/payments', createPaymentRoutes(paymentController));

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

  app.locals.paymentRepository = paymentRepository;
  app.locals.eventBus = eventBus;
  app.locals.paymentService = paymentService;

  return app;
}

const app = createApp();
module.exports = app;
module.exports.createApp = createApp;
