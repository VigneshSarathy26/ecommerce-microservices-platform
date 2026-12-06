const { createLogger } = require('./middleware/logger');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { InMemoryAuthRepository } = require('./repositories/authRepository');
const { TokenService } = require('./services/tokenService');
const { AuthService } = require('./services/authService');
const { AuthController } = require('./controllers/authController');
const { createAuthRoutes } = require('./routes/authRoutes');
const { createMetricsTracker } = require('./middleware/metrics');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp(options = {}) {
  const repository = options.repository || new InMemoryAuthRepository();
  const tokenService = options.tokenService || new TokenService(options.tokenConfig);
  const authService = options.authService || new AuthService({ repository, tokenService });
  const controller = new AuthController({ authService, repository });
  const metrics = createMetricsTracker('authentication-service');

  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  const logger = createLogger('authentication-service');
  app.use(logger.middleware);
  app.locals.logger = logger;
  app.use(metrics.middleware);

  app.get('/health', controller.health);
  app.get('/ready', controller.ready);
  app.get('/metrics', (req, res) => {
    res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.status(200).send(metrics.renderPrometheus());
  });

  app.use('/api/auth', createAuthRoutes(controller));

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.locals.repository = repository;
  app.locals.authService = authService;
  app.locals.tokenService = tokenService;

  return app;
}

module.exports = { createApp };
