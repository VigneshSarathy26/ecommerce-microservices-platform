const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryReturnRepository } = require('../../src/repositories/return.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');

describe('Return & Refund Service Database & API Integration', () => {
  let app;

  beforeEach(() => {
    app = createApp({
      returnRepository: new InMemoryReturnRepository(),
      eventBus: new InMemoryEventBus(),
    });
  });

  test('POST /api/returns, inspect, approve, and initiate refund endpoints', async () => {
    const createRes = await request(app).post('/api/returns').send({
      orderId: 'ord-int-1',
      userId: 'usr-int-1',
      paymentId: 'pay-int-1',
      reason: 'Damaged on arrival',
      items: [{ productId: 'p1', quantity: 2, unitPrice: 30 }],
    });

    expect(createRes.status).toBe(201);
    const id = createRes.body.returnRequest.id;

    const inspectRes = await request(app)
      .post(`/api/returns/${id}/inspect`)
      .send({ inspectorId: 'agent-1', condition: 'DAMAGED', passed: true });
    expect(inspectRes.status).toBe(200);
    expect(inspectRes.body.returnRequest.status).toBe('INSPECTED');

    const approveRes = await request(app)
      .post(`/api/returns/${id}/approve`)
      .send({});
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.returnRequest.status).toBe('APPROVED');

    const refundRes = await request(app)
      .post(`/api/returns/${id}/refund`)
      .send({});
    expect(refundRes.status).toBe(200);
    expect(refundRes.body.returnRequest.status).toBe('REFUND_INITIATED');
  });

  test('health, ready, and metrics endpoints respond properly', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);

    const metrics = await request(app).get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('refunds_initiated_total');
  });
});
