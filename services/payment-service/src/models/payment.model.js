const crypto = require('crypto');

const PAYMENT_STATUSES = Object.freeze({
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  PARTIALLY_REFUNDED: 'PARTIALLY_REFUNDED',
  REFUNDED: 'REFUNDED',
});

const ALLOWED_METHODS = Object.freeze(['CARD', 'UPI', 'WALLET', 'BANK_TRANSFER']);

const PAYMENT_TRANSITIONS = Object.freeze({
  [PAYMENT_STATUSES.PENDING]: [PAYMENT_STATUSES.PROCESSING, PAYMENT_STATUSES.FAILED],
  [PAYMENT_STATUSES.PROCESSING]: [PAYMENT_STATUSES.COMPLETED, PAYMENT_STATUSES.FAILED],
  [PAYMENT_STATUSES.COMPLETED]: [
    PAYMENT_STATUSES.PARTIALLY_REFUNDED,
    PAYMENT_STATUSES.REFUNDED,
  ],
  [PAYMENT_STATUSES.PARTIALLY_REFUNDED]: [
    PAYMENT_STATUSES.PARTIALLY_REFUNDED,
    PAYMENT_STATUSES.REFUNDED,
  ],
  [PAYMENT_STATUSES.FAILED]: [],
  [PAYMENT_STATUSES.REFUNDED]: [],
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

function canTransition(fromStatus, toStatus) {
  const allowed = PAYMENT_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

function createPaymentRecord(input) {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Payment payload must be an object');
  }
  if (!input.orderId || typeof input.orderId !== 'string' || !input.orderId.trim()) {
    throw new ValidationError('orderId is required');
  }
  if (!input.userId || typeof input.userId !== 'string' || !input.userId.trim()) {
    throw new ValidationError('userId is required');
  }

  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ValidationError('amount must be a positive number');
  }

  const method = String(input.paymentMethod || 'CARD').toUpperCase();
  if (!ALLOWED_METHODS.includes(method)) {
    throw new ValidationError(`Unsupported paymentMethod: ${method}`);
  }

  const now = new Date().toISOString();
  return {
    id: input.id || crypto.randomUUID(),
    orderId: input.orderId.trim(),
    userId: input.userId.trim(),
    amount: roundCurrency(amount),
    refundedAmount: 0,
    currency: String(input.currency || 'USD').toUpperCase(),
    paymentMethod: method,
    status: PAYMENT_STATUSES.PENDING,
    idempotencyKey: input.idempotencyKey ? String(input.idempotencyKey).trim() : null,
    transactionRef: null,
    failureReason: null,
    refunds: [],
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = {
  PAYMENT_STATUSES,
  ALLOWED_METHODS,
  PAYMENT_TRANSITIONS,
  AppError,
  ValidationError,
  NotFoundError,
  ConflictError,
  roundCurrency,
  canTransition,
  createPaymentRecord,
};
