const { PaymentService } = require('../../src/services/payment.service');
const { InMemoryPaymentRepository } = require('../../src/repositories/payment.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');
const {
  PAYMENT_STATUSES,
  ValidationError,
  ConflictError,
  NotFoundError,
} = require('../../src/models/payment.model');

describe('Payment Service', () => {
  let paymentRepository;
  let eventBus;
  let paymentService;

  beforeEach(() => {
    paymentRepository = new InMemoryPaymentRepository();
    eventBus = new InMemoryEventBus();
    paymentService = new PaymentService({ paymentRepository, eventBus });
  });

  test('should process a valid payment and emit PaymentInitiated and PaymentCompleted', async () => {
    const { payment, idempotentReplay } = await paymentService.processPayment({
      orderId: 'order-1',
      userId: 'user-1',
      amount: 120.5,
      currency: 'usd',
      paymentMethod: 'CARD',
    });

    expect(idempotentReplay).toBe(false);
    expect(payment.status).toBe(PAYMENT_STATUSES.COMPLETED);
    expect(payment.currency).toBe('USD');
    expect(payment.transactionRef).toMatch(/^TXN-/);

    expect(eventBus.getEvents('PaymentInitiated')).toHaveLength(1);
    expect(eventBus.getEvents('PaymentCompleted')).toHaveLength(1);
  });

  test('should emit PaymentFailed when payment declines', async () => {
    const { payment } = await paymentService.processPayment({
      orderId: 'order-2',
      userId: 'user-1',
      amount: 50,
      paymentMethod: 'CARD',
      simulateFailure: true,
      failureReason: 'Insufficient funds',
    });

    expect(payment.status).toBe(PAYMENT_STATUSES.FAILED);
    expect(payment.failureReason).toBe('Insufficient funds');
    expect(eventBus.getEvents('PaymentFailed')).toHaveLength(1);
  });

  test('should enforce idempotency key and reject mismatched payload replay', async () => {
    const first = await paymentService.processPayment(
      { orderId: 'order-3', userId: 'user-1', amount: 100 },
      'idem-key-123'
    );
    const replay = await paymentService.processPayment(
      { orderId: 'order-3', userId: 'user-1', amount: 100 },
      'idem-key-123'
    );

    expect(first.idempotentReplay).toBe(false);
    expect(replay.idempotentReplay).toBe(true);
    expect(replay.payment.id).toBe(first.payment.id);
    expect(eventBus.getEvents('PaymentCompleted')).toHaveLength(1);

    await expect(
      paymentService.processPayment(
        { orderId: 'order-999', userId: 'user-1', amount: 100 },
        'idem-key-123'
      )
    ).rejects.toThrow(ConflictError);
  });

  test('should support partial and full refunds and emit RefundCompleted', async () => {
    const { payment } = await paymentService.processPayment({
      orderId: 'order-4',
      userId: 'user-1',
      amount: 100,
    });

    const partial = await paymentService.refundPayment(payment.id, {
      amount: 40,
      reason: 'Partial item return',
    });
    expect(partial.status).toBe(PAYMENT_STATUSES.PARTIALLY_REFUNDED);
    expect(partial.refundedAmount).toBe(40);

    const full = await paymentService.refundPayment(payment.id, {
      reason: 'Remaining refund',
    });
    expect(full.status).toBe(PAYMENT_STATUSES.REFUNDED);
    expect(full.refundedAmount).toBe(100);
    expect(eventBus.getEvents('RefundCompleted')).toHaveLength(2);

    await expect(
      paymentService.refundPayment(payment.id, { amount: 10 })
    ).rejects.toThrow(ConflictError);
  });

  test('should reject invalid payment amounts and missing payments', async () => {
    await expect(
      paymentService.processPayment({ orderId: 'o1', userId: 'u1', amount: 0 })
    ).rejects.toThrow(ValidationError);

    await expect(paymentService.getPaymentById('missing')).rejects.toThrow(NotFoundError);
  });
});
