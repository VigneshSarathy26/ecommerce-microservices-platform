const { isPublicRequest, matchRoute } = require('../models/routeConfig');
const { AppError } = require('../middleware/errorHandler');

function createAuthMiddleware({ jwtService, routes }) {
  return function authMiddleware(req, res, next) {
    const route = matchRoute(req.path, routes);
    if (!route) {
      return next();
    }

    const authHeader = req.headers.authorization;
    const hasBearer = authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ');

    if (isPublicRequest(route, req.method)) {
      if (hasBearer) {
        try {
          req.user = jwtService.verify(authHeader.slice(7).trim());
        } catch {
          // Public endpoints ignore optional invalid tokens unless strictly required
        }
      }
      return next();
    }

    if (!hasBearer) {
      return next(new AppError('Authorization Bearer token is required', 401, 'UNAUTHORIZED'));
    }

    const token = authHeader.slice(7).trim();
    try {
      const payload = jwtService.verify(token);
      if (payload.type && payload.type !== 'access') {
        return next(new AppError('Invalid token type', 401, 'INVALID_TOKEN'));
      }
      req.user = payload;
      return next();
    } catch (err) {
      return next(new AppError(err.message || 'Invalid or expired token', 401, 'INVALID_TOKEN'));
    }
  };
}

module.exports = { createAuthMiddleware };
