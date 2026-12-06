const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryCouponRepository } = require('../../src/repositories/coupon.repository');

describe('Coupon Service Contract Tests', () => {
  test('coupon creation and validation payloads match schema contract', async () => {
    const app = createApp({
      couponRepository: new InMemoryCouponRepository(),
    });

    const createRes = await request(app).post('/api/coupons').send({
      code: 'CONTRACT10',
      discountType: 'FIXED',
      discountValue: 10,
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body).toEqual({
      coupon: expect.objectContaining({
        id: expect.any(String),
        code: 'CONTRACT10',
        discountType: 'FIXED',
        discountValue: 10,
        usedCount: 0,
        isActive: true,
      }),
    });

    const validateRes = await request(app).post('/api/coupons/validate').send({
      code: 'CONTRACT10',
      orderAmount: 50,
    });
    expect(validateRes.status).toBe(200);
    expect(validateRes.body).toEqual({
      valid: true,
      code: 'CONTRACT10',
      discountType: 'FIXED',
      discountValue: 10,
      discountAmount: 10,
      finalAmount: 40,
    });
  });
});
