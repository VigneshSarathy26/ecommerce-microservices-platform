const { resolveUserId } = require('../middleware/validation');
const { AppError } = require('../middleware/errorHandler');

class CartController {
  constructor({ cartService, repository }) {
    this.cartService = cartService;
    this.repository = repository;
  }

  getCart = async (req, res, next) => {
    try {
      const cart = await this.cartService.getCart(req.params.userId);
      res.status(200).json(cart);
    } catch (err) {
      next(err);
    }
  };

  clearCart = async (req, res, next) => {
    try {
      const cart = await this.cartService.clearCart(req.params.userId);
      res.status(200).json(cart);
    } catch (err) {
      next(err);
    }
  };

  addItem = async (req, res, next) => {
    try {
      const userId = resolveUserId(req);
      const cart = await this.cartService.addItem(userId, req.body);
      res.status(201).json(cart);
    } catch (err) {
      next(err);
    }
  };

  updateItem = async (req, res, next) => {
    try {
      const userId = resolveUserId(req);
      const cart = await this.cartService.updateItemQuantity(
        userId,
        req.params.productId,
        req.body.quantity
      );
      res.status(200).json(cart);
    } catch (err) {
      next(err);
    }
  };

  removeItem = async (req, res, next) => {
    try {
      const userId = resolveUserId(req);
      if (!userId || typeof userId !== 'string' || !userId.trim()) {
        throw new AppError(
          'userId is required (in query, body, params, or x-user-id header)',
          400,
          'VALIDATION_ERROR'
        );
      }
      const cart = await this.cartService.removeItem(userId, req.params.productId);
      res.status(200).json(cart);
    } catch (err) {
      next(err);
    }
  };

  health = (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'cart-service',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  };

  ready = async (req, res) => {
    try {
      await this.repository.ping();
      res.status(200).json({
        status: 'ready',
        service: 'cart-service',
        dependencies: { redis: 'up' },
      });
    } catch (err) {
      res.status(503).json({
        status: 'not_ready',
        service: 'cart-service',
        dependencies: { redis: 'down' },
        error: err.message,
      });
    }
  };
}

module.exports = { CartController };
