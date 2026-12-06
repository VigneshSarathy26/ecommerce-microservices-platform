const crypto = require('crypto');

const RETURN_WINDOW_DAYS = 30;

const RETURN_STATUSES = Object.freeze({
  REQUESTED: 'REQUESTED',
  INSPECTED: 'INSPECTED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  REFUND_INITIATED: 'REFUND_INITIATED',
  REFUNDED: 'REFUNDED',
});

const RETURN_TRANSITIONS = Object.freeze({
  [RETURN_STATUSES.REQUESTED]: [RETURN_STATUSES.INSPECTED, RETURN_STATUSES.REJECTED],
  [RETURN_STATUSES.INSPECTED]: [RETURN_STATUSES.APPROVED, RETURN_STATUSES.REJECTED],
  [RETURN_STATUSES.APPROVED]: [RETURN_STATUSES.REFUND_INITIATED],
  [RETURN_STATUSES.REJECTED]: [],
  [RETURN_STATUSES.REFUND_INITIATED]: [RETURN_STATUSES.REFUNDED],
  [RETURN_STATUSES.REFUNDED]: [],
});

const ITEM_CONDITIONS = Object.freeze([
  'NEW',
  'OPENED',
  'DAMAGED',
  'DEFECTIVE',
  'MISSING_PARTS',
]);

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

function canTransition(fromStatus, toStatus) {
  const allowed = RETURN_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

function validateEligibility(input, now = new Date()) {
  if (input.orderStatus && String(input.orderStatus).toUpperCase() !== 'DELIVERED') {
    throw new ConflictError(
      `Order status ${input.orderStatus} is not eligible for return; order must be DELIVERED`
    );
  }

  if (input.deliveredAt) {
    const deliveredDate = new Date(input.deliveredAt);
    if (Number.isNaN(deliveredDate.getTime())) {
      throw new ValidationError('deliveredAt must be a valid ISO date');
    }
    const diffDays = (now.getTime() - deliveredDate.getTime()) / (1000 * 60 * 60 * 24);
    if (diffDays > RETURN_WINDOW_DAYS) {
      throw new ConflictError(
        `Return window of ${RETURN_WINDOW_DAYS} days has expired`
      );
    }
  }
}

function createReturnRecord(input) {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Return payload must be an object');
  }
  if (!input.orderId || typeof input.orderId !== 'string' || !input.orderId.trim()) {
    throw new ValidationError('orderId is required');
  }
  if (!input.userId || typeof input.userId !== 'string' || !input.userId.trim()) {
    throw new ValidationError('userId is required');
  }
  if (!input.reason || typeof input.reason !== 'string' || !input.reason.trim()) {
    throw new ValidationError('Return reason is required');
  }

  validateEligibility(input);

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new ValidationError('Return must include at least one item');
  }

  const normalizedItems = input.items.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new ValidationError(`Item at index ${idx} must be an object`);
    }
    const productId = item.productId || item.sku;
    if (!productId || typeof productId !== 'string' || !productId.trim()) {
      throw new ValidationError(`Item at index ${idx} must include productId`);
    }
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new ValidationError(`Item at index ${idx} must have a positive integer quantity`);
    }
    const unitPrice = Number(item.unitPrice !== undefined ? item.unitPrice : item.price);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new ValidationError(`Item at index ${idx} has an invalid unitPrice`);
    }
    return {
      productId: productId.trim(),
      quantity,
      unitPrice: roundCurrency(unitPrice),
      lineRefund: roundCurrency(unitPrice * quantity),
    };
  });

  const calculatedAmount = roundCurrency(
    normalizedItems.reduce((sum, item) => sum + item.lineRefund, 0)
  );
  const requestedAmount =
    input.refundAmount !== undefined && input.refundAmount !== null
      ? roundCurrency(Number(input.refundAmount))
      : calculatedAmount;

  if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
    throw new ValidationError('refundAmount must be a positive number');
  }

  const now = new Date().toISOString();
  return {
    id: input.id || crypto.randomUUID(),
    orderId: input.orderId.trim(),
    userId: input.userId.trim(),
    paymentId: input.paymentId ? String(input.paymentId).trim() : null,
    items: normalizedItems,
    reason: input.reason.trim(),
    refundAmount: requestedAmount,
    approvedAmount: null,
    currency: String(input.currency || 'USD').toUpperCase(),
    status: RETURN_STATUSES.REQUESTED,
    inspection: null,
    rejectionReason: null,
    refundTransactionId: null,
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = {
  RETURN_WINDOW_DAYS,
  RETURN_STATUSES,
  RETURN_TRANSITIONS,
  ITEM_CONDITIONS,
  AppError,
  ValidationError,
  NotFoundError,
  ConflictError,
  roundCurrency,
  canTransition,
  validateEligibility,
  createReturnRecord,
};
