const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryCouponRepository } = require('../../src/repositories/coupon.repository');

describe('Coupon Service E2E Workflow', () => {
  test('create coupon, validate min order failure, apply until exhausted', async () => {
    const app = createApp({
      couponRepository: new InMemoryCouponRepository(),
    });

    await request(app).post('/api/coupons').send({
      code: 'FLASH20',
      discountType: 'PERCENTAGE',
      discountValue: 20,
      minOrderAmount: 100,
      usageLimit: 2,
    });

    const belowMin = await request(app).post('/api/coupons/validate').send({
      code: 'FLASH20',
      orderAmount: 50,
    });
    expect(belowMin.body.valid).toBe(false);

    const first = await request(app).post('/api/coupons/apply').send({
      code: 'FLASH20',
      orderAmount: 100,
    });
    expect(first.status).toBe(200);
    expect(first.body.finalAmount).toBe(80);

    const second = await request(app).post('/api/coupons/apply').send({
      code: 'FLASH20',
      orderAmount: 150,
    });
    expect(second.status).toBe(200);
    expect(second.body.finalAmount).toBe(120);

    const third = await request(app).post('/api/coupons/apply').send({
      code: 'FLASH20',
      orderAmount: 150,
    });
    expect(third.status).toBe(409);
  });
});
