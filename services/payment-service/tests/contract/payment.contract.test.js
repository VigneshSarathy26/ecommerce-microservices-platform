const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryPaymentRepository } = require('../../src/repositories/payment.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');

describe('Payment Service Contract Tests', () => {
  test('payment response and emitted Kafka events match schema contract', async () => {
    const paymentRepository = new InMemoryPaymentRepository();
    const eventBus = new InMemoryEventBus();
    const app = createApp({ paymentRepository, eventBus });

    const res = await request(app).post('/api/payments').send({
      orderId: 'ord-contract',
      userId: 'usr-contract',
      amount: 99.5,
      paymentMethod: 'CARD',
    });

    expect(res.status).toBe(201);
    expect(res.body.payment).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        orderId: 'ord-contract',
        userId: 'usr-contract',
        amount: 99.5,
        refundedAmount: 0,
        currency: 'USD',
        paymentMethod: 'CARD',
        status: 'COMPLETED',
        transactionRef: expect.any(String),
      })
    );

    const initiated = eventBus.getEvents('PaymentInitiated');
    const completed = eventBus.getEvents('PaymentCompleted');
    expect(initiated).toHaveLength(1);
    expect(completed).toHaveLength(1);
    expect(completed[0].data).toEqual(
      expect.objectContaining({
        paymentId: res.body.payment.id,
        orderId: 'ord-contract',
        amount: 99.5,
        status: 'COMPLETED',
      })
    );
  });
});
