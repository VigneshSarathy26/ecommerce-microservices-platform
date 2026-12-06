const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryPricingRepository } = require('../../src/repositories/pricing.repository');

describe('Pricing Service Contract Tests', () => {
  test('quote response matches API contract', async () => {
    const app = createApp({
      pricingRepository: new InMemoryPricingRepository(),
    });

    const res = await request(app).post('/api/pricing/calculate').send({
      currency: 'eur',
      items: [{ productId: 'sku-contract', unitPrice: 50, quantity: 2 }],
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      quote: expect.objectContaining({
        currency: 'EUR',
        subtotal: 100,
        ruleDiscount: 0,
        couponDiscount: 0,
        totalDiscount: 0,
        discountedSubtotal: 100,
        taxAmount: 0,
        shippingFee: 0,
        totalAmount: 100,
        appliedRules: expect.any(Array),
      }),
    });
  });
});
