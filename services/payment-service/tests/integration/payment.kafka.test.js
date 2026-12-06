const { createApp } = require('../../src/app');
const { InMemoryPaymentRepository } = require('../../src/repositories/payment.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');

describe('Payment Service Kafka Integration', () => {
  test('consumes RefundInitiated and emits RefundCompleted', async () => {
    const paymentRepository = new InMemoryPaymentRepository();
    const eventBus = new InMemoryEventBus();
    const app = createApp({ paymentRepository, eventBus });
    const { paymentService } = app.locals;

    await eventBus.subscribe(['return-events'], (evt) =>
      paymentService.handleExternalEvent(evt)
    );

    const { payment } = await paymentService.processPayment({
      orderId: 'ord-kafka-1',
      userId: 'usr-kafka-1',
      amount: 200,
    });

    await eventBus.publish('return-events', {
      eventType: 'RefundInitiated',
      data: {
        paymentId: payment.id,
        orderId: payment.orderId,
        amount: 200,
        reason: 'Approved return',
      },
    });

    const updated = await paymentService.getPaymentById(payment.id);
    expect(updated.status).toBe('REFUNDED');
    expect(eventBus.getEvents('RefundCompleted')).toHaveLength(1);
  });
});
