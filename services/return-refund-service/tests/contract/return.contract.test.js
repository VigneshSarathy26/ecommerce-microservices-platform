const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryReturnRepository } = require('../../src/repositories/return.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');

describe('Return & Refund Service Contract Tests', () => {
  test('return payload and RefundInitiated event match contract', async () => {
    const returnRepository = new InMemoryReturnRepository();
    const eventBus = new InMemoryEventBus();
    const app = createApp({ returnRepository, eventBus });

    const created = await request(app).post('/api/returns').send({
      orderId: 'ord-c1',
      userId: 'usr-c1',
      paymentId: 'pay-c1',
      reason: 'Does not fit',
      items: [{ productId: 'shoe-1', quantity: 1, unitPrice: 95 }],
    });

    expect(created.status).toBe(201);
    const id = created.body.returnRequest.id;

    await request(app)
      .post(`/api/returns/${id}/inspect`)
      .send({ inspectorId: 'insp-c', condition: 'NEW' });
    await request(app).post(`/api/returns/${id}/approve`).send({});
    const refunded = await request(app).post(`/api/returns/${id}/refund`).send({});

    expect(refunded.status).toBe(200);
    expect(refunded.body.returnRequest).toEqual(
      expect.objectContaining({
        id,
        orderId: 'ord-c1',
        userId: 'usr-c1',
        paymentId: 'pay-c1',
        refundAmount: 95,
        approvedAmount: 95,
        status: 'REFUND_INITIATED',
      })
    );

    const events = eventBus.getEvents('RefundInitiated');
    expect(events).toHaveLength(1);
    expect(events[0]).toEqual(
      expect.objectContaining({
        topic: 'return-events',
        eventType: 'RefundInitiated',
        data: expect.objectContaining({
          returnId: id,
          orderId: 'ord-c1',
          paymentId: 'pay-c1',
          amount: 95,
        }),
      })
    );
  });
});
