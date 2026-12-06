const request = require('supertest');
const { createApp } = require('../../src/app');

describe('Product Service API Integration Tests', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  test('health, ready, metrics endpoints return expected output', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body.service).toBe('product-service');

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);

    const metrics = await request(app).get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('http_requests_total');
  });

  test('CRUD /api/products and filtering by category/price/inStock', async () => {
    const invalid = await request(app).post('/api/products').send({ name: 'Missing fields', price: -5 });
    expect(invalid.status).toBe(400);

    const p1 = await request(app).post('/api/products').send({
      sku: 'KB-100',
      name: 'Mechanical Keyboard',
      price: 120,
      stock: 15,
      category: 'Peripherals',
      brand: 'KeyCraft',
    });
    expect(p1.status).toBe(201);

    await request(app).post('/api/products').send({
      sku: 'MS-200',
      name: 'Gaming Mouse',
      price: 60,
      stock: 0,
      category: 'Peripherals',
      brand: 'ClickPro',
    });

    const inStockRes = await request(app).get('/api/products?category=Peripherals&inStock=true');
    expect(inStockRes.status).toBe(200);
    expect(inStockRes.body.data).toHaveLength(1);
    expect(inStockRes.body.data[0].sku).toBe('KB-100');

    const stockRes = await request(app)
      .patch(`/api/products/${p1.body.id}/stock`)
      .send({ quantity: 5, operation: 'decrement' });
    expect(stockRes.status).toBe(200);
    expect(stockRes.body.stock).toBe(10);
  });
});
