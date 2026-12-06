const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryReturnRepository } = require('../../src/repositories/return.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');

describe('Return & Refund Service E2E Workflow', () => {
  test('full return approval and refund initiation vs rejection workflow', async () => {
    const app = createApp({
      returnRepository: new InMemoryReturnRepository(),
      eventBus: new InMemoryEventBus(),
    });

    const ret1 = await request(app).post('/api/returns').send({
      orderId: 'ord-e2e-1',
      userId: 'usr-e2e',
      paymentId: 'pay-e2e-1',
      reason: 'Broken screen',
      orderStatus: 'DELIVERED',
      items: [{ productId: 'monitor-1', quantity: 1, unitPrice: 300 }],
    });
    const id1 = ret1.body.returnRequest.id;

    await request(app)
      .post(`/api/returns/${id1}/inspect`)
      .send({ inspectorId: 'qa-1', condition: 'DEFECTIVE', passed: true });
    await request(app)
      .post(`/api/returns/${id1}/approve`)
      .send({ approvedAmount: 300 });
    const refundRes = await request(app)
      .post(`/api/returns/${id1}/refund`)
      .send({});
    expect(refundRes.status).toBe(200);
    expect(refundRes.body.returnRequest.status).toBe('REFUND_INITIATED');

    const ret2 = await request(app).post('/api/returns').send({
      orderId: 'ord-e2e-2',
      userId: 'usr-e2e',
      reason: 'Missing packaging',
      orderStatus: 'DELIVERED',
      items: [{ productId: 'mouse-1', quantity: 1, unitPrice: 40 }],
    });
    const id2 = ret2.body.returnRequest.id;

    const rejectRes = await request(app)
      .post(`/api/returns/${id2}/reject`)
      .send({ reason: 'Non-returnable clearance item' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.returnRequest.status).toBe('REJECTED');
  });
});
