const request = require('supertest');
const { createApp } = require('../../src/app');

describe('Cart Service API Integration Tests', () => {
  let app;

  beforeEach(() => {
    app = createApp({ taxRate: 0.08 });
  });

  test('health, ready, metrics endpoints return 200', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body.service).toBe('cart-service');

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);

    const metrics = await request(app).get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('http_requests_total');
  });

  test('POST /api/cart/items, GET /api/cart/:userId, PUT/DELETE /api/cart/items/:productId', async () => {
    const empty = await request(app).get('/api/cart/u-123');
    expect(empty.status).toBe(200);
    expect(empty.body.items).toEqual([]);
    expect(empty.body.total).toBe(0);

    const add = await request(app)
      .post('/api/cart/items')
      .send({
        userId: 'u-123',
        productId: 'prod-abc',
        name: 'Wireless Headset',
        price: 50,
        quantity: 2,
      });
    expect(add.status).toBe(201);
    expect(add.body.subtotal).toBe(100);
    expect(add.body.tax).toBe(8);
    expect(add.body.total).toBe(108);

    const update = await request(app)
      .put('/api/cart/items/prod-abc')
      .send({ userId: 'u-123', quantity: 3 });
    expect(update.status).toBe(200);
    expect(update.body.itemCount).toBe(3);
    expect(update.body.subtotal).toBe(150);

    const remove = await request(app)
      .delete('/api/cart/items/prod-abc?userId=u-123');
    expect(remove.status).toBe(200);
    expect(remove.body.items).toEqual([]);
  });
});
