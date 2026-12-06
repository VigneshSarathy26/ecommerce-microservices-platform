const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryPricingRepository } = require('../../src/repositories/pricing.repository');

describe('Pricing Service E2E Workflow', () => {
  test('manage rules lifecycle and recalculate quote after rule deactivation', async () => {
    const app = createApp({
      pricingRepository: new InMemoryPricingRepository(),
    });

    const created = await request(app).post('/api/pricing/rules').send({
      name: 'VIP 25% Off',
      ruleType: 'DISCOUNT',
      calculationType: 'PERCENTAGE',
      value: 25,
    });
    const ruleId = created.body.rule.id;

    const firstQuote = await request(app).post('/api/pricing/calculate').send({
      items: [{ productId: 'p1', unitPrice: 200, quantity: 1 }],
    });
    expect(firstQuote.body.quote.totalAmount).toBe(150);

    await request(app)
      .patch(`/api/pricing/rules/${ruleId}`)
      .send({ isActive: false });

    const secondQuote = await request(app).post('/api/pricing/calculate').send({
      items: [{ productId: 'p1', unitPrice: 200, quantity: 1 }],
    });
    expect(secondQuote.body.quote.totalAmount).toBe(200);
  });
});
