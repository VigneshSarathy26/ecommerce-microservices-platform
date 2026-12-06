const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryPaymentRepository } = require('../../src/repositories/payment.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');

describe('Payment Service Database & API Integration', () => {
  let app;

  beforeEach(() => {
    app = createApp({
      paymentRepository: new InMemoryPaymentRepository(),
      eventBus: new InMemoryEventBus(),
    });
  });

  test('POST /api/payments processes payment and supports Idempotency-Key header', async () => {
    const first = await request(app)
      .post('/api/payments')
      .set('Idempotency-Key', 'req-abc')
      .send({
        orderId: 'ord-1',
        userId: 'usr-1',
        amount: 79.99,
        paymentMethod: 'UPI',
      });

    expect(first.status).toBe(201);
    expect(first.body.payment.status).toBe('COMPLETED');
    expect(first.body.idempotentReplay).toBe(false);

    const second = await request(app)
      .post('/api/payments')
      .set('Idempotency-Key', 'req-abc')
      .send({
        orderId: 'ord-1',
        userId: 'usr-1',
        amount: 79.99,
        paymentMethod: 'UPI',
      });

    expect(second.status).toBe(200);
    expect(second.body.idempotentReplay).toBe(true);
    expect(second.body.payment.id).toBe(first.body.payment.id);
  });

  test('GET /api/payments/:id and POST /api/payments/:id/refund work end to end', async () => {
    const created = await request(app).post('/api/payments').send({
      orderId: 'ord-2',
      userId: 'usr-2',
      amount: 150,
    });
    const paymentId = created.body.payment.id;

    const fetched = await request(app).get(`/api/payments/${paymentId}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.payment.amount).toBe(150);

    const refunded = await request(app)
      .post(`/api/payments/${paymentId}/refund`)
      .send({ amount: 50, reason: 'Damaged box' });
    expect(refunded.status).toBe(200);
    expect(refunded.body.payment.status).toBe('PARTIALLY_REFUNDED');
  });

  test('health, ready, and metrics endpoints respond properly', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);

    const metrics = await request(app).get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('payments_completed_total');
  });
});
