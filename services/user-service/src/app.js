const { createLogger } = require('./middleware/logger');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { InMemoryUserRepository } = require('./repositories/userRepository');
const { UserService } = require('./services/userService');
const { UserController } = require('./controllers/userController');
const { createUserRoutes } = require('./routes/userRoutes');
const { createMetricsTracker } = require('./middleware/metrics');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp(options = {}) {
  const repository = options.repository || new InMemoryUserRepository();
  const userService = options.userService || new UserService({ repository });
  const controller = new UserController({ userService, repository });
  const metrics = createMetricsTracker('user-service');

  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  const logger = createLogger('user-service');
  app.use(logger.middleware);
  app.locals.logger = logger;
  app.use(metrics.middleware);

  app.get('/health', controller.health);
  app.get('/ready', controller.ready);
  app.get('/metrics', (req, res) => {
    res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.status(200).send(metrics.renderPrometheus());
  });

  app.use('/api/users', createUserRoutes(controller));

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.locals.repository = repository;
  app.locals.userService = userService;

  return app;
}

module.exports = { createApp };
