const express = require('express');

function createGatewayRoutes({ controller, rateLimitMiddleware, authMiddleware }) {
  const router = express.Router();

  router.get('/api/gateway/routes', controller.listRoutes);
  router.all('/api/*', rateLimitMiddleware, authMiddleware, controller.proxyRequest);

  return router;
}

module.exports = { createGatewayRoutes };
