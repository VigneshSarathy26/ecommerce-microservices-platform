const crypto = require('crypto');

const ORDER_STATUSES = Object.freeze({
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  PROCESSING: 'PROCESSING',
  SHIPPED: 'SHIPPED',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
});

const ORDER_TRANSITIONS = Object.freeze({
  [ORDER_STATUSES.PENDING]: [ORDER_STATUSES.CONFIRMED, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.CONFIRMED]: [
    ORDER_STATUSES.PROCESSING,
    ORDER_STATUSES.SHIPPED,
    ORDER_STATUSES.CANCELLED,
  ],
  [ORDER_STATUSES.PROCESSING]: [ORDER_STATUSES.SHIPPED, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.SHIPPED]: [ORDER_STATUSES.DELIVERED],
  [ORDER_STATUSES.DELIVERED]: [],
  [ORDER_STATUSES.CANCELLED]: [],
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

function validateOrderItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationError('Order must contain at least one item');
  }

  return items.map((item, index) => {
    if (!item || typeof item !== 'object') {
      throw new ValidationError(`Item at index ${index} must be an object`);
    }

    const productId = item.productId || item.sku;
    if (!productId || typeof productId !== 'string' || !productId.trim()) {
      throw new ValidationError(`Item at index ${index} must include productId`);
    }

    const price = Number(item.price);
    if (!Number.isFinite(price) || price < 0) {
      throw new ValidationError(`Item at index ${index} has an invalid price`);
    }

    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new ValidationError(`Item at index ${index} must have a positive integer quantity`);
    }

    return {
      productId: productId.trim(),
      name: item.name ? String(item.name) : undefined,
      price: roundCurrency(price),
      quantity,
      lineTotal: roundCurrency(price * quantity),
    };
  });
}

function calculateOrderTotals(items, options = {}) {
  const normalizedItems = validateOrderItems(items);
  const rawDiscount = Number(options.discount || 0);
  const rawTaxRate = Number(options.taxRate || 0);
  const rawShippingFee = Number(options.shippingFee || 0);

  if (!Number.isFinite(rawDiscount) || rawDiscount < 0) {
    throw new ValidationError('Discount must be a non-negative number');
  }
  if (!Number.isFinite(rawTaxRate) || rawTaxRate < 0 || rawTaxRate > 1) {
    throw new ValidationError('Tax rate must be between 0 and 1');
  }
  if (!Number.isFinite(rawShippingFee) || rawShippingFee < 0) {
    throw new ValidationError('Shipping fee must be a non-negative number');
  }

  const subtotal = roundCurrency(
    normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  );
  const discountAmount = roundCurrency(Math.min(subtotal, rawDiscount));
  const taxableAmount = roundCurrency(Math.max(0, subtotal - discountAmount));
  const taxAmount = roundCurrency(taxableAmount * rawTaxRate);
  const shippingFee = roundCurrency(rawShippingFee);
  const totalAmount = roundCurrency(taxableAmount + taxAmount + shippingFee);

  return {
    items: normalizedItems,
    subtotal,
    discountAmount,
    taxAmount,
    shippingFee,
    totalAmount,
  };
}

function canTransition(fromStatus, toStatus) {
  const allowed = ORDER_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

function createOrderRecord(input) {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Order payload must be an object');
  }
  if (!input.userId || typeof input.userId !== 'string' || !input.userId.trim()) {
    throw new ValidationError('userId is required');
  }

  const totals = calculateOrderTotals(input.items, {
    discount: input.discount,
    taxRate: input.taxRate,
    shippingFee: input.shippingFee,
  });

  const now = new Date().toISOString();
  return {
    id: input.id || crypto.randomUUID(),
    userId: input.userId.trim(),
    items: totals.items,
    subtotal: totals.subtotal,
    discountAmount: totals.discountAmount,
    taxAmount: totals.taxAmount,
    shippingFee: totals.shippingFee,
    totalAmount: totals.totalAmount,
    currency: (input.currency || 'USD').toUpperCase(),
    status: ORDER_STATUSES.PENDING,
    shippingAddress: input.shippingAddress || null,
    cancellationReason: null,
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = {
  ORDER_STATUSES,
  ORDER_TRANSITIONS,
  AppError,
  ValidationError,
  NotFoundError,
  ConflictError,
  roundCurrency,
  validateOrderItems,
  calculateOrderTotals,
  canTransition,
  createOrderRecord,
};
