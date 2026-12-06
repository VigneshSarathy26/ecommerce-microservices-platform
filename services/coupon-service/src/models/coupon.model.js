const crypto = require('crypto');

const DISCOUNT_TYPES = Object.freeze({
  PERCENTAGE: 'PERCENTAGE',
  FIXED: 'FIXED',
});

class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
  }
}

class ValidationError extends AppError {
  constructor(message) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

class NotFoundError extends AppError {
  constructor(message) {
    super(message, 404, 'NOT_FOUND');
  }
}

class ConflictError extends AppError {
  constructor(message) {
    super(message, 409, 'CONFLICT');
  }
}

function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function normalizeCode(code) {
  if (!code || typeof code !== 'string' || !code.trim()) {
    throw new ValidationError('Coupon code is required');
  }
  return code.trim().toUpperCase();
}

function createCouponRecord(input) {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Coupon payload must be an object');
  }

  const code = normalizeCode(input.code);
  const discountType = String(input.discountType || '').toUpperCase();
  if (!Object.values(DISCOUNT_TYPES).includes(discountType)) {
    throw new ValidationError('discountType must be PERCENTAGE or FIXED');
  }

  const discountValue = Number(input.discountValue);
  if (!Number.isFinite(discountValue) || discountValue <= 0) {
    throw new ValidationError('discountValue must be a positive number');
  }
  if (discountType === DISCOUNT_TYPES.PERCENTAGE && discountValue > 100) {
    throw new ValidationError('Percentage discountValue cannot exceed 100');
  }

  const minOrderAmount =
    input.minOrderAmount !== undefined ? Number(input.minOrderAmount) : 0;
  if (!Number.isFinite(minOrderAmount) || minOrderAmount < 0) {
    throw new ValidationError('minOrderAmount must be a non-negative number');
  }

  let maxDiscountAmount = null;
  if (input.maxDiscountAmount !== undefined && input.maxDiscountAmount !== null) {
    maxDiscountAmount = Number(input.maxDiscountAmount);
    if (!Number.isFinite(maxDiscountAmount) || maxDiscountAmount <= 0) {
      throw new ValidationError('maxDiscountAmount must be a positive number');
    }
  }

  let usageLimit = null;
  if (input.usageLimit !== undefined && input.usageLimit !== null) {
    usageLimit = Number(input.usageLimit);
    if (!Number.isInteger(usageLimit) || usageLimit <= 0) {
      throw new ValidationError('usageLimit must be a positive integer');
    }
  }

  let expiresAt = null;
  if (input.expiresAt !== undefined && input.expiresAt !== null) {
    const parsed = new Date(input.expiresAt);
    if (Number.isNaN(parsed.getTime())) {
      throw new ValidationError('expiresAt must be a valid ISO date');
    }
    expiresAt = parsed.toISOString();
  }

  const now = new Date().toISOString();
  return {
    id: input.id || crypto.randomUUID(),
    code,
    description: input.description ? String(input.description) : '',
    discountType,
    discountValue: roundCurrency(discountValue),
    minOrderAmount: roundCurrency(minOrderAmount),
    maxDiscountAmount: maxDiscountAmount !== null ? roundCurrency(maxDiscountAmount) : null,
    usageLimit,
    usedCount: 0,
    expiresAt,
    isActive: input.isActive !== undefined ? Boolean(input.isActive) : true,
    createdAt: now,
    updatedAt: now,
  };
}

function evaluateCoupon(coupon, orderAmount, now = new Date()) {
  const amount = Number(orderAmount);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new ValidationError('orderAmount must be a non-negative number');
  }

  if (!coupon) {
    return { valid: false, reason: 'Coupon not found', discountAmount: 0, finalAmount: roundCurrency(amount) };
  }
  if (!coupon.isActive) {
    return { valid: false, reason: 'Coupon is inactive', discountAmount: 0, finalAmount: roundCurrency(amount) };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) <= now) {
    return { valid: false, reason: 'Coupon has expired', discountAmount: 0, finalAmount: roundCurrency(amount) };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, reason: 'Coupon usage limit reached', discountAmount: 0, finalAmount: roundCurrency(amount) };
  }
  if (amount < coupon.minOrderAmount) {
    return {
      valid: false,
      reason: `Order amount must be at least ${coupon.minOrderAmount}`,
      discountAmount: 0,
      finalAmount: roundCurrency(amount),
    };
  }

  let discount =
    coupon.discountType === DISCOUNT_TYPES.PERCENTAGE
      ? roundCurrency((amount * coupon.discountValue) / 100)
      : roundCurrency(coupon.discountValue);

  if (coupon.maxDiscountAmount !== null) {
    discount = Math.min(discount, coupon.maxDiscountAmount);
  }
  discount = roundCurrency(Math.min(discount, amount));

  return {
    valid: true,
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    discountAmount: discount,
    finalAmount: roundCurrency(amount - discount),
  };
}

module.exports = {
  DISCOUNT_TYPES,
  AppError,
  ValidationError,
  NotFoundError,
  ConflictError,
  roundCurrency,
  normalizeCode,
  createCouponRecord,
  evaluateCoupon,
};
