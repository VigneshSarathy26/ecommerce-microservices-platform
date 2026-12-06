const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryOrderRepository } = require('../../src/repositories/order.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');

describe('Order Service Contract Tests', () => {
  test('POST /api/orders response and OrderCreated event match contract', async () => {
    const orderRepository = new InMemoryOrderRepository();
    const eventBus = new InMemoryEventBus();
    const app = createApp({ orderRepository, eventBus });

    const res = await request(app)
      .post('/api/orders')
      .send({
        userId: 'contract-user',
        items: [{ productId: 'sku-99', price: 120, quantity: 2 }],
      });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      order: expect.objectContaining({
        id: expect.any(String),
        userId: 'contract-user',
        items: expect.arrayContaining([
          expect.objectContaining({
            productId: 'sku-99',
            price: 120,
            quantity: 2,
            lineTotal: 240,
          }),
        ]),
        subtotal: 240,
        discountAmount: 0,
        taxAmount: 0,
        shippingFee: 0,
        totalAmount: 240,
        currency: 'USD',
        status: 'PENDING',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      }),
    });

    const events = eventBus.getEvents('OrderCreated');
    expect(events).toHaveLength(1);
    expect(events[0]).toEqual(
      expect.objectContaining({
        topic: 'order-events',
        eventId: expect.any(String),
        eventType: 'OrderCreated',
        occurredAt: expect.any(String),
        data: expect.objectContaining({
          orderId: res.body.order.id,
          userId: 'contract-user',
          totalAmount: 240,
          status: 'PENDING',
        }),
      })
    );
  });

  test('error responses follow standard contract', async () => {
    const app = createApp({
      orderRepository: new InMemoryOrderRepository(),
      eventBus: new InMemoryEventBus(),
    });

    const res = await request(app)
      .post('/api/orders')
      .send({ userId: 'u1', items: [] });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: expect.any(String),
      },
    });
  });
});
