function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return req.body?.token || null;
}

class AuthController {
  constructor({ authService, repository }) {
    this.authService = authService;
    this.repository = repository;
  }

  register = async (req, res, next) => {
    try {
      const result = await this.authService.register(req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  login = async (req, res, next) => {
    try {
      const result = await this.authService.login(req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  refresh = async (req, res, next) => {
    try {
      const result = await this.authService.refresh(req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  verify = async (req, res, next) => {
    try {
      const token = extractBearerToken(req);
      const result = await this.authService.verify(token);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  logout = async (req, res, next) => {
    try {
      const result = await this.authService.logout(req.body || {});
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  health = (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'authentication-service',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  };

  ready = async (req, res) => {
    try {
      await this.repository.ping();
      res.status(200).json({
        status: 'ready',
        service: 'authentication-service',
        dependencies: { database: 'up' },
      });
    } catch (err) {
      res.status(503).json({
        status: 'not_ready',
        service: 'authentication-service',
        dependencies: { database: 'down' },
        error: err.message,
      });
    }
  };
}

module.exports = { AuthController };
