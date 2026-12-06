class GatewayController {
  constructor({ proxyService, rateLimitRepository, routes }) {
    this.proxyService = proxyService;
    this.rateLimitRepository = rateLimitRepository;
    this.routes = routes;
  }

  proxyRequest = async (req, res, next) => {
    try {
      const result = await this.proxyService.forward(req);
      for (const [key, value] of Object.entries(result.headers)) {
        res.set(key, value);
      }
      if (typeof result.body === 'object' && result.body !== null) {
        return res.status(result.status).json(result.body);
      }
      return res.status(result.status).send(result.body);
    } catch (err) {
      return next(err);
    }
  };

  listRoutes = (req, res) => {
    res.status(200).json({
      routes: this.routes.map((r) => ({
        name: r.name,
        prefix: r.prefix,
        target: r.target,
        publicMethods: r.publicMethods,
      })),
    });
  };

  health = (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'api-gateway',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  };

  ready = async (req, res) => {
    try {
      await this.rateLimitRepository.ping();
      res.status(200).json({
        status: 'ready',
        service: 'api-gateway',
        dependencies: { rateLimitStore: 'up' },
      });
    } catch (err) {
      res.status(503).json({
        status: 'not_ready',
        service: 'api-gateway',
        dependencies: { rateLimitStore: 'down' },
        error: err.message,
      });
    }
  };
}

module.exports = { GatewayController };
