const request = require('supertest');
const { createApp } = require('../../src/app');

describe('Catalog Service API Integration Tests', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  test('health, ready, metrics endpoints return 200', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body.service).toBe('catalog-service');

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);

    const metrics = await request(app).get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('http_requests_total');
  });

  test('CRUD /api/catalog/categories and /api/catalog/brands', async () => {
    const cat = await request(app)
      .post('/api/catalog/categories')
      .send({ name: 'Home Appliances', description: 'Kitchen and home gear' });
    expect(cat.status).toBe(201);
    expect(cat.body.slug).toBe('home-appliances');

    const getBySlug = await request(app).get('/api/catalog/categories/home-appliances');
    expect(getBySlug.status).toBe(200);
    expect(getBySlug.body.id).toBe(cat.body.id);

    const brand = await request(app)
      .post('/api/catalog/brands')
      .send({ name: 'VoltMax', country: 'DE' });
    expect(brand.status).toBe(201);

    const brandsList = await request(app).get('/api/catalog/brands?search=volt');
    expect(brandsList.status).toBe(200);
    expect(brandsList.body.data).toHaveLength(1);
  });
});
