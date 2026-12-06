const {
  ValidationError,
  NotFoundError,
  ConflictError,
  normalizeCode,
  createCouponRecord,
  evaluateCoupon,
} = require('../models/coupon.model');

class CouponService {
  constructor({ couponRepository, metrics = null }) {
    this.couponRepository = couponRepository;
    this.metrics = metrics;
  }

  async createCoupon(payload) {
    const record = createCouponRecord(payload);
    const existing = await this.couponRepository.findByCode(record.code);
    if (existing) {
      throw new ConflictError(`Coupon code ${record.code} already exists`);
    }
    const created = await this.couponRepository.create(record);
    if (this.metrics) {
      this.metrics.couponsCreatedTotal += 1;
    }
    return created;
  }

  async listCoupons(filters = {}) {
    return this.couponRepository.findAll(filters);
  }

  async getCouponById(id) {
    if (!id) {
      throw new ValidationError('Coupon id is required');
    }
    const coupon = await this.couponRepository.findById(id);
    if (!coupon) {
      throw new NotFoundError(`Coupon ${id} not found`);
    }
    return coupon;
  }

  async updateCoupon(id, updates) {
    const existing = await this.getCouponById(id);
    const allowedUpdates = {};

    if (updates.description !== undefined) {
      allowedUpdates.description = String(updates.description);
    }
    if (updates.discountValue !== undefined) {
      const val = Number(updates.discountValue);
      if (!Number.isFinite(val) || val <= 0) {
        throw new ValidationError('discountValue must be a positive number');
      }
      if (existing.discountType === 'PERCENTAGE' && val > 100) {
        throw new ValidationError('Percentage discountValue cannot exceed 100');
      }
      allowedUpdates.discountValue = val;
    }
    if (updates.minOrderAmount !== undefined) {
      const min = Number(updates.minOrderAmount);
      if (!Number.isFinite(min) || min < 0) {
        throw new ValidationError('minOrderAmount must be non-negative');
      }
      allowedUpdates.minOrderAmount = min;
    }
    if (updates.maxDiscountAmount !== undefined) {
      if (updates.maxDiscountAmount === null) {
        allowedUpdates.maxDiscountAmount = null;
      } else {
        const max = Number(updates.maxDiscountAmount);
        if (!Number.isFinite(max) || max <= 0) {
          throw new ValidationError('maxDiscountAmount must be positive');
        }
        allowedUpdates.maxDiscountAmount = max;
      }
    }
    if (updates.usageLimit !== undefined) {
      if (updates.usageLimit === null) {
        allowedUpdates.usageLimit = null;
      } else {
        const limit = Number(updates.usageLimit);
        if (!Number.isInteger(limit) || limit <= 0) {
          throw new ValidationError('usageLimit must be a positive integer');
        }
        allowedUpdates.usageLimit = limit;
      }
    }
    if (updates.expiresAt !== undefined) {
      if (updates.expiresAt === null) {
        allowedUpdates.expiresAt = null;
      } else {
        const dt = new Date(updates.expiresAt);
        if (Number.isNaN(dt.getTime())) {
          throw new ValidationError('expiresAt must be a valid ISO date');
        }
        allowedUpdates.expiresAt = dt.toISOString();
      }
    }
    if (updates.isActive !== undefined) {
      allowedUpdates.isActive = Boolean(updates.isActive);
    }

    return this.couponRepository.update(id, allowedUpdates);
  }

  async deleteCoupon(id) {
    const deleted = await this.couponRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError(`Coupon ${id} not found`);
    }
    return { deleted: true, id };
  }

  async validateCoupon({ code, orderAmount }) {
    const normalized = normalizeCode(code);
    const coupon = await this.couponRepository.findByCode(normalized);
    return evaluateCoupon(coupon, orderAmount);
  }

  async applyCoupon({ code, orderAmount }) {
    const normalized = normalizeCode(code);
    const coupon = await this.couponRepository.findByCode(normalized);
    if (!coupon) {
      throw new NotFoundError(`Coupon ${normalized} not found`);
    }

    const evaluation = evaluateCoupon(coupon, orderAmount);
    if (!evaluation.valid) {
      throw new ConflictError(evaluation.reason);
    }

    const updated = await this.couponRepository.update(coupon.id, {
      usedCount: coupon.usedCount + 1,
    });

    if (this.metrics) {
      this.metrics.couponsAppliedTotal += 1;
    }

    return {
      ...evaluation,
      usedCount: updated.usedCount,
      usageLimit: updated.usageLimit,
    };
  }
}

module.exports = { CouponService };
