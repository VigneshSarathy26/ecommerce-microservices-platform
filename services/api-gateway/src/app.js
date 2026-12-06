const { createLogger } = require('./middleware/logger');
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { buildDefaultRoutes } = require('./models/routeConfig');
const { InMemoryRateLimitRepository } = require('./repositories/rateLimitRepository');
const { JwtService } = require('./services/jwtService');
const { RateLimitService } = require('./services/rateLimitService');
const { ProxyService } = require('./services/proxyService');
const { createAuthMiddleware } = require('./middleware/authMiddleware');
const { createRateLimitMiddleware } = require('./middleware/rateLimitMiddleware');
const { createMetricsTracker } = require('./middleware/metrics');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { GatewayController } = require('./controllers/gatewayController');
const { createGatewayRoutes } = require('./routes/gatewayRoutes');

function createApp(options = {}) {
  const routes = options.routes || buildDefaultRoutes(options.env || process.env);
  const rateLimitRepository = options.rateLimitRepository || new InMemoryRateLimitRepository();
  const jwtService = options.jwtService || new JwtService(options.jwtConfig);
  const rateLimitService =
    options.rateLimitService ||
    new RateLimitService({
      repository: rateLimitRepository,
      ...(options.rateLimitConfig || {}),
    });
  const proxyService =
    options.proxyService ||
    new ProxyService({
      routes,
      httpClient: options.httpClient,
      timeoutMs: options.timeoutMs,
    });

  const authMiddleware = createAuthMiddleware({ jwtService, routes });
  const rateLimitMiddleware = createRateLimitMiddleware({ rateLimitService });
  const controller = new GatewayController({ proxyService, rateLimitRepository, routes });
  const metrics = createMetricsTracker('api-gateway');

  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));
  const logger = createLogger('api-gateway');
  app.use(logger.middleware);
  app.locals.logger = logger;
  app.use(metrics.middleware);

  app.get('/health', controller.health);
  app.get('/ready', controller.ready);
  app.get('/metrics', (req, res) => {
    res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.status(200).send(metrics.renderPrometheus());
  });

  app.use(createGatewayRoutes({ controller, rateLimitMiddleware, authMiddleware }));

  const staticCandidates = [
    path.resolve(__dirname, '../public'),
    path.resolve(__dirname, '../../../frontend'),
  ];
  const staticDir = staticCandidates.find((dir) => fs.existsSync(path.join(dir, 'index.html')));
  if (staticDir) {
    app.use(express.static(staticDir));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.locals.routes = routes;
  app.locals.jwtService = jwtService;
  app.locals.rateLimitRepository = rateLimitRepository;
  app.locals.rateLimitService = rateLimitService;
  app.locals.proxyService = proxyService;

  return app;
}

module.exports = { createApp };
