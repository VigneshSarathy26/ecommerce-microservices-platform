class PaymentController {
  constructor(paymentService) {
    this.paymentService = paymentService;
  }

  processPayment = async (req, res, next) => {
    try {
      const idempotencyKey = req.get('Idempotency-Key') || req.get('idempotency-key');
      const { payment, idempotentReplay } = await this.paymentService.processPayment(
        req.body,
        idempotencyKey
      );
      res.status(idempotentReplay ? 200 : 201).json({ payment, idempotentReplay });
    } catch (err) {
      next(err);
    }
  };

  listPayments = async (req, res, next) => {
    try {
      const { orderId, userId, status } = req.query;
      const payments = await this.paymentService.listPayments({ orderId, userId, status });
      res.status(200).json({ payments, count: payments.length });
    } catch (err) {
      next(err);
    }
  };

  getPayment = async (req, res, next) => {
    try {
      const payment = await this.paymentService.getPaymentById(req.params.id);
      res.status(200).json({ payment });
    } catch (err) {
      next(err);
    }
  };

  refundPayment = async (req, res, next) => {
    try {
      const payment = await this.paymentService.refundPayment(req.params.id, req.body || {});
      res.status(200).json({ payment });
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { PaymentController };
