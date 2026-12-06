const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryOrderRepository } = require('../../src/repositories/order.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');

describe('Order Service Database & API Integration', () => {
  let app;
  let orderRepository;
  let eventBus;

  beforeEach(() => {
    orderRepository = new InMemoryOrderRepository();
    eventBus = new InMemoryEventBus();
    app = createApp({ orderRepository, eventBus });
  });

  test('POST /api/orders creates order and GET /api/orders retrieves it', async () => {
    const createRes = await request(app)
      .post('/api/orders')
      .send({
        userId: 'user-100',
        items: [{ productId: 'prod-1', price: 49.99, quantity: 2 }],
        shippingFee: 5,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.order.totalAmount).toBe(104.98);

    const orderId = createRes.body.order.id;
    const getRes = await request(app).get(`/api/orders/${orderId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.order.id).toBe(orderId);

    const listRes = await request(app).get('/api/orders?userId=user-100');
    expect(listRes.status).toBe(200);
    expect(listRes.body.count).toBe(1);
  });

  test('POST /api/orders/:id/cancel transitions order to CANCELLED', async () => {
    const createRes = await request(app)
      .post('/api/orders')
      .send({
        userId: 'user-100',
        items: [{ productId: 'prod-1', price: 20, quantity: 1 }],
      });

    const orderId = createRes.body.order.id;
    const cancelRes = await request(app)
      .post(`/api/orders/${orderId}/cancel`)
      .send({ reason: 'Duplicate order' });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.order.status).toBe('CANCELLED');
    expect(cancelRes.body.order.cancellationReason).toBe('Duplicate order');
  });

  test('health, ready, and metrics endpoints respond properly', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body.service).toBe('order-service');

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);
    expect(ready.body.status).toBe('ready');

    const metrics = await request(app).get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('orders_created_total');
  });
});
