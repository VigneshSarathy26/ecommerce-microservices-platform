class OrderController {
  constructor(orderService) {
    this.orderService = orderService;
  }

  createOrder = async (req, res, next) => {
    try {
      const order = await this.orderService.createOrder(req.body);
      res.status(201).json({ order });
    } catch (err) {
      next(err);
    }
  };

  listOrders = async (req, res, next) => {
    try {
      const { userId, status, limit, offset } = req.query;
      const orders = await this.orderService.listOrders({ userId, status, limit, offset });
      res.status(200).json({ orders, count: orders.length });
    } catch (err) {
      next(err);
    }
  };

  getOrder = async (req, res, next) => {
    try {
      const order = await this.orderService.getOrderById(req.params.id);
      res.status(200).json({ order });
    } catch (err) {
      next(err);
    }
  };

  cancelOrder = async (req, res, next) => {
    try {
      const reason = req.body && req.body.reason ? req.body.reason : undefined;
      const order = await this.orderService.cancelOrder(req.params.id, reason);
      res.status(200).json({ order });
    } catch (err) {
      next(err);
    }
  };

  updateOrderStatus = async (req, res, next) => {
    try {
      const status = req.body ? req.body.status : undefined;
      const order = await this.orderService.updateOrderStatus(req.params.id, status);
      res.status(200).json({ order });
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { OrderController };
