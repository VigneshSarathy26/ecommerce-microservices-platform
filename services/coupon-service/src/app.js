const { createLogger } = require('./middleware/logger');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { AppError } = require('./models/coupon.model');
const { createCouponRepository } = require('./repositories/coupon.repository');
const { CouponService } = require('./services/coupon.service');
const { CouponController } = require('./controllers/coupon.controller');
const { createCouponRoutes } = require('./routes/coupon.routes');

function createApp(deps = {}) {
  const app = express();

  const couponRepository =
    deps.couponRepository ||
    createCouponRepository({ databaseUrl: process.env.DATABASE_URL });

  const metrics = {
    httpRequestsTotal: 0,
    couponsCreatedTotal: 0,
    couponsAppliedTotal: 0,
  };

  const couponService =
    deps.couponService ||
    new CouponService({ couponRepository, metrics });
  const couponController = new CouponController(couponService);

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  const logger = createLogger('coupon-service');
  app.use(logger.middleware);
  app.locals.logger = logger;

  app.use((req, res, next) => {
    metrics.httpRequestsTotal += 1;
    next();
  });

  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'coupon-service',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/ready', async (req, res) => {
    const dbReady = await couponRepository.isReady();
    res.status(dbReady ? 200 : 503).json({
      status: dbReady ? 'ready' : 'not_ready',
      service: 'coupon-service',
      dependencies: { database: dbReady },
    });
  });

  app.get('/metrics', (req, res) => {
    const body = [
      '# HELP http_requests_total Total HTTP requests received',
      '# TYPE http_requests_total counter',
      `http_requests_total{service="coupon-service"} ${metrics.httpRequestsTotal}`,
      '# HELP coupons_created_total Total coupons created',
      '# TYPE coupons_created_total counter',
      `coupons_created_total ${metrics.couponsCreatedTotal}`,
      '# HELP coupons_applied_total Total coupons applied',
      '# TYPE coupons_applied_total counter',
      `coupons_applied_total ${metrics.couponsAppliedTotal}`,
    ].join('\n');
    res.set('Content-Type', 'text/plain; version=0.0.4').status(200).send(`${body}\n`);
  });

  app.use('/api/coupons', createCouponRoutes(couponController));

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

  app.locals.couponRepository = couponRepository;
  app.locals.couponService = couponService;

  return app;
}

const app = createApp();
module.exports = app;
module.exports.createApp = createApp;
