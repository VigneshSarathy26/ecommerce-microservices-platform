const { CouponService } = require('../../src/services/coupon.service');
const { InMemoryCouponRepository } = require('../../src/repositories/coupon.repository');
const {
  ValidationError,
  ConflictError,
  NotFoundError,
} = require('../../src/models/coupon.model');

describe('Coupon Service', () => {
  let couponRepository;
  let couponService;

  beforeEach(() => {
    couponRepository = new InMemoryCouponRepository();
    couponService = new CouponService({ couponRepository });
  });

  test('should create and validate a percentage coupon with maxDiscountAmount cap', async () => {
    await couponService.createCoupon({
      code: 'save20',
      discountType: 'PERCENTAGE',
      discountValue: 20,
      maxDiscountAmount: 30,
      minOrderAmount: 50,
    });

    const result = await couponService.validateCoupon({
      code: 'SAVE20',
      orderAmount: 200,
    });

    expect(result.valid).toBe(true);
    expect(result.discountAmount).toBe(30);
    expect(result.finalAmount).toBe(170);
  });

  test('should validate fixed discount coupon and cap at orderAmount', async () => {
    await couponService.createCoupon({
      code: 'FLAT25',
      discountType: 'FIXED',
      discountValue: 25,
    });

    const res = await couponService.validateCoupon({
      code: 'FLAT25',
      orderAmount: 15,
    });

    expect(res.valid).toBe(true);
    expect(res.discountAmount).toBe(15);
    expect(res.finalAmount).toBe(0);
  });

  test('should reject expired coupons and usage limit exhaustion', async () => {
    await couponService.createCoupon({
      code: 'EXPIRED10',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      expiresAt: '2020-01-01T00:00:00.000Z',
    });

    const expiredResult = await couponService.validateCoupon({
      code: 'EXPIRED10',
      orderAmount: 100,
    });
    expect(expiredResult.valid).toBe(false);
    expect(expiredResult.reason).toMatch(/expired/i);

    await couponService.createCoupon({
      code: 'ONCE',
      discountType: 'FIXED',
      discountValue: 10,
      usageLimit: 1,
    });

    const firstApply = await couponService.applyCoupon({
      code: 'ONCE',
      orderAmount: 50,
    });
    expect(firstApply.usedCount).toBe(1);

    await expect(
      couponService.applyCoupon({ code: 'ONCE', orderAmount: 50 })
    ).rejects.toThrow(ConflictError);
  });

  test('should enforce duplicate code and validation errors', async () => {
    await couponService.createCoupon({
      code: 'UNIQUE',
      discountType: 'FIXED',
      discountValue: 10,
    });

    await expect(
      couponService.createCoupon({
        code: 'unique',
        discountType: 'FIXED',
        discountValue: 5,
      })
    ).rejects.toThrow(ConflictError);

    await expect(
      couponService.createCoupon({
        code: 'BADPCT',
        discountType: 'PERCENTAGE',
        discountValue: 150,
      })
    ).rejects.toThrow(ValidationError);

    await expect(couponService.getCouponById('missing')).rejects.toThrow(NotFoundError);
  });
});
