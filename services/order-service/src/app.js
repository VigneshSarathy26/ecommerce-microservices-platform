const { createLogger } = require('./middleware/logger');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { AppError } = require('./models/order.model');
const { createOrderRepository } = require('./repositories/order.repository');
const { createEventBus } = require('./repositories/eventBus');
const { OrderService } = require('./services/order.service');
const { OrderController } = require('./controllers/order.controller');
const { createOrderRoutes } = require('./routes/order.routes');

function createApp(deps = {}) {
  const app = express();

  const orderRepository =
    deps.orderRepository ||
    createOrderRepository({ databaseUrl: process.env.DATABASE_URL });
  const eventBus =
    deps.eventBus ||
    createEventBus({
      kafkaBrokers: process.env.KAFKA_BROKERS,
      clientId: 'order-service',
    });

  const metrics = {
    httpRequestsTotal: 0,
    ordersCreatedTotal: 0,
    ordersCancelledTotal: 0,
  };

  const orderService =
    deps.orderService ||
    new OrderService({ orderRepository, eventBus, metrics });
  const orderController = new OrderController(orderService);

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  const logger = createLogger('order-service');
  app.use(logger.middleware);
  app.locals.logger = logger;

  app.use((req, res, next) => {
    metrics.httpRequestsTotal += 1;
    next();
  });

  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'order-service',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/ready', async (req, res) => {
    const dbReady = await orderRepository.isReady();
    const busReady = await eventBus.isReady();
    const ready = dbReady && busReady;
    res.status(ready ? 200 : 503).json({
      status: ready ? 'ready' : 'not_ready',
      service: 'order-service',
      dependencies: { database: dbReady, kafka: busReady },
    });
  });

  app.get('/metrics', (req, res) => {
    const body = [
      '# HELP http_requests_total Total HTTP requests received',
      '# TYPE http_requests_total counter',
      `http_requests_total{service="order-service"} ${metrics.httpRequestsTotal}`,
      '# HELP orders_created_total Total orders created',
      '# TYPE orders_created_total counter',
      `orders_created_total ${metrics.ordersCreatedTotal}`,
      '# HELP orders_cancelled_total Total orders cancelled',
      '# TYPE orders_cancelled_total counter',
      `orders_cancelled_total ${metrics.ordersCancelledTotal}`,
    ].join('\n');
    res.set('Content-Type', 'text/plain; version=0.0.4').status(200).send(`${body}\n`);
  });

  app.use('/api/orders', createOrderRoutes(orderController));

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

  app.locals.orderRepository = orderRepository;
  app.locals.eventBus = eventBus;
  app.locals.orderService = orderService;

  return app;
}

const app = createApp();
module.exports = app;
module.exports.createApp = createApp;
