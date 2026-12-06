const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryPaymentRepository } = require('../../src/repositories/payment.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');

describe('Payment Service E2E Workflow', () => {
  test('process payment, handle failure, and process full refund', async () => {
    const app = createApp({
      paymentRepository: new InMemoryPaymentRepository(),
      eventBus: new InMemoryEventBus(),
    });

    const failed = await request(app).post('/api/payments').send({
      orderId: 'ord-fail',
      userId: 'usr-e2e',
      amount: 45,
      cardLast4: '0000',
    });
    expect(failed.status).toBe(201);
    expect(failed.body.payment.status).toBe('FAILED');

    const cannotRefund = await request(app)
      .post(`/api/payments/${failed.body.payment.id}/refund`)
      .send({ amount: 10 });
    expect(cannotRefund.status).toBe(409);

    const succeeded = await request(app).post('/api/payments').send({
      orderId: 'ord-ok',
      userId: 'usr-e2e',
      amount: 120,
    });
    expect(succeeded.status).toBe(201);
    expect(succeeded.body.payment.status).toBe('COMPLETED');

    const refunded = await request(app)
      .post(`/api/payments/${succeeded.body.payment.id}/refund`)
      .send({});
    expect(refunded.status).toBe(200);
    expect(refunded.body.payment.status).toBe('REFUNDED');
    expect(refunded.body.payment.refundedAmount).toBe(120);
  });
});
