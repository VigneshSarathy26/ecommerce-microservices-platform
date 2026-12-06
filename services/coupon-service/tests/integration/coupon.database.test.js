const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryCouponRepository } = require('../../src/repositories/coupon.repository');

describe('Coupon Service API Integration', () => {
  let app;

  beforeEach(() => {
    app = createApp({
      couponRepository: new InMemoryCouponRepository(),
    });
  });

  test('CRUD /api/coupons and validate/apply endpoints', async () => {
    const createRes = await request(app).post('/api/coupons').send({
      code: 'WELCOME15',
      discountType: 'PERCENTAGE',
      discountValue: 15,
      minOrderAmount: 20,
      usageLimit: 5,
    });

    expect(createRes.status).toBe(201);
    const id = createRes.body.coupon.id;

    const listRes = await request(app).get('/api/coupons');
    expect(listRes.status).toBe(200);
    expect(listRes.body.count).toBe(1);

    const valRes = await request(app).post('/api/coupons/validate').send({
      code: 'WELCOME15',
      orderAmount: 100,
    });
    expect(valRes.status).toBe(200);
    expect(valRes.body.valid).toBe(true);
    expect(valRes.body.discountAmount).toBe(15);

    const applyRes = await request(app).post('/api/coupons/apply').send({
      code: 'WELCOME15',
      orderAmount: 100,
    });
    expect(applyRes.status).toBe(200);
    expect(applyRes.body.usedCount).toBe(1);

    const updateRes = await request(app)
      .patch(`/api/coupons/${id}`)
      .send({ isActive: false });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.coupon.isActive).toBe(false);

    const delRes = await request(app).delete(`/api/coupons/${id}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.deleted).toBe(true);
  });

  test('health, ready, and metrics endpoints respond properly', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);

    const metrics = await request(app).get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('coupons_applied_total');
  });
});
