const express = require('express');

function createOrderRoutes(orderController) {
  const router = express.Router();

  router.post('/', orderController.createOrder);
  router.get('/', orderController.listOrders);
  router.get('/:id', orderController.getOrder);
  router.post('/:id/cancel', orderController.cancelOrder);
  router.patch('/:id/status', orderController.updateOrderStatus);

  return router;
}

module.exports = { createOrderRoutes };
