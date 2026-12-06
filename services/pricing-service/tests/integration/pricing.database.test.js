const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryPricingRepository } = require('../../src/repositories/pricing.repository');

describe('Pricing Service API Integration', () => {
  let app;

  beforeEach(() => {
    app = createApp({
      pricingRepository: new InMemoryPricingRepository(),
    });
  });

  test('POST /api/pricing/rules and POST /api/pricing/calculate', async () => {
    const ruleRes = await request(app).post('/api/pricing/rules').send({
      name: 'Summer Sale',
      ruleType: 'DISCOUNT',
      calculationType: 'FIXED',
      value: 20,
      minOrderAmount: 50,
    });
    expect(ruleRes.status).toBe(201);

    const calcRes = await request(app).post('/api/pricing/calculate').send({
      items: [{ productId: 'sku-1', unitPrice: 80, quantity: 1 }],
      taxRate: 0.1,
      shippingFee: 5,
    });

    expect(calcRes.status).toBe(200);
    expect(calcRes.body.quote.discountedSubtotal).toBe(60);
    expect(calcRes.body.quote.taxAmount).toBe(6);
    expect(calcRes.body.quote.shippingFee).toBe(5);
    expect(calcRes.body.quote.totalAmount).toBe(71);
  });

  test('health, ready, and metrics endpoints respond properly', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);

    const metrics = await request(app).get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('price_calculations_total');
  });
});
