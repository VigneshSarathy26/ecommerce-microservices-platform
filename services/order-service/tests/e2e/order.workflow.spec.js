const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryOrderRepository } = require('../../src/repositories/order.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');

describe('Order Service E2E Workflow', () => {
  test('complete order lifecycle from creation to delivery', async () => {
    const app = createApp({
      orderRepository: new InMemoryOrderRepository(),
      eventBus: new InMemoryEventBus(),
    });

    const created = await request(app)
      .post('/api/orders')
      .send({
        userId: 'e2e-user',
        items: [{ productId: 'laptop-1', price: 999, quantity: 1 }],
        shippingAddress: { city: 'Austin', country: 'US' },
      });
    expect(created.status).toBe(201);
    const orderId = created.body.order.id;

    const confirmed = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .send({ status: 'CONFIRMED' });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.order.status).toBe('CONFIRMED');

    const shipped = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .send({ status: 'SHIPPED' });
    expect(shipped.status).toBe(200);
    expect(shipped.body.order.status).toBe('SHIPPED');

    const delivered = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .send({ status: 'DELIVERED' });
    expect(delivered.status).toBe(200);
    expect(delivered.body.order.status).toBe('DELIVERED');

    const invalidCancel = await request(app)
      .post(`/api/orders/${orderId}/cancel`)
      .send({ reason: 'Too late' });
    expect(invalidCancel.status).toBe(409);
  });
});
