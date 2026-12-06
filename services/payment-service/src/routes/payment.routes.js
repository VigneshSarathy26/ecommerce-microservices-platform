const express = require('express');

function createPaymentRoutes(paymentController) {
  const router = express.Router();

  router.post('/', paymentController.processPayment);
  router.get('/', paymentController.listPayments);
  router.get('/:id', paymentController.getPayment);
  router.post('/:id/refund', paymentController.refundPayment);

  return router;
}

module.exports = { createPaymentRoutes };
