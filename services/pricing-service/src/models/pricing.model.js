const crypto = require('crypto');

const RULE_TYPES = Object.freeze({
  DISCOUNT: 'DISCOUNT',
  TAX: 'TAX',
  SHIPPING: 'SHIPPING',
});

const CALCULATION_TYPES = Object.freeze({
  PERCENTAGE: 'PERCENTAGE',
  FIXED: 'FIXED',
});

const RULE_SCOPES = Object.freeze({
  GLOBAL: 'GLOBAL',
  CATEGORY: 'CATEGORY',
  PRODUCT: 'PRODUCT',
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

function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function createPricingRuleRecord(input) {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Pricing rule payload must be an object');
  }
  if (!input.name || typeof input.name !== 'string' || !input.name.trim()) {
    throw new ValidationError('Rule name is required');
  }

  const ruleType = String(input.ruleType || '').toUpperCase();
  if (!Object.values(RULE_TYPES).includes(ruleType)) {
    throw new ValidationError('ruleType must be DISCOUNT, TAX, or SHIPPING');
  }

  const calculationType = String(
    input.calculationType ||
      (ruleType === RULE_TYPES.TAX ? CALCULATION_TYPES.PERCENTAGE : CALCULATION_TYPES.FIXED)
  ).toUpperCase();
  if (!Object.values(CALCULATION_TYPES).includes(calculationType)) {
    throw new ValidationError('calculationType must be PERCENTAGE or FIXED');
  }

  const value = Number(input.value);
  if (!Number.isFinite(value) || value < 0) {
    throw new ValidationError('value must be a non-negative number');
  }
  if (calculationType === CALCULATION_TYPES.PERCENTAGE && value > 100) {
    throw new ValidationError('Percentage value cannot exceed 100');
  }

  const scope = String(input.scope || RULE_SCOPES.GLOBAL).toUpperCase();
  if (!Object.values(RULE_SCOPES).includes(scope)) {
    throw new ValidationError('scope must be GLOBAL, CATEGORY, or PRODUCT');
  }
  if (scope !== RULE_SCOPES.GLOBAL && (!input.targetId || !String(input.targetId).trim())) {
    throw new ValidationError(`targetId is required for ${scope} scope`);
  }

  const minOrderAmount =
    input.minOrderAmount !== undefined ? Number(input.minOrderAmount) : 0;
  if (!Number.isFinite(minOrderAmount) || minOrderAmount < 0) {
    throw new ValidationError('minOrderAmount must be a non-negative number');
  }

  let freeShippingThreshold = null;
  if (input.freeShippingThreshold !== undefined && input.freeShippingThreshold !== null) {
    freeShippingThreshold = Number(input.freeShippingThreshold);
    if (!Number.isFinite(freeShippingThreshold) || freeShippingThreshold < 0) {
      throw new ValidationError('freeShippingThreshold must be a non-negative number');
    }
  }

  const priority = input.priority !== undefined ? Number(input.priority) : 10;
  if (!Number.isInteger(priority)) {
    throw new ValidationError('priority must be an integer');
  }

  const now = new Date().toISOString();
  return {
    id: input.id || crypto.randomUUID(),
    name: input.name.trim(),
    ruleType,
    calculationType,
    value: roundCurrency(value),
    scope,
    targetId: input.targetId ? String(input.targetId).trim() : null,
    region: input.region ? String(input.region).trim().toUpperCase() : null,
    minOrderAmount: roundCurrency(minOrderAmount),
    freeShippingThreshold:
      freeShippingThreshold !== null ? roundCurrency(freeShippingThreshold) : null,
    priority,
    isActive: input.isActive !== undefined ? Boolean(input.isActive) : true,
    createdAt: now,
    updatedAt: now,
  };
}

function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationError('items must be a non-empty array');
  }

  return items.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new ValidationError(`Item at index ${idx} must be an object`);
    }
    const productId = item.productId || item.sku;
    if (!productId || typeof productId !== 'string' || !productId.trim()) {
      throw new ValidationError(`Item at index ${idx} must include productId`);
    }
    const rawPrice = item.unitPrice !== undefined ? item.unitPrice : item.price;
    const unitPrice = Number(rawPrice);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new ValidationError(`Item at index ${idx} has an invalid unitPrice`);
    }
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new ValidationError(`Item at index ${idx} must have a positive integer quantity`);
    }

    return {
      productId: productId.trim(),
      category: item.category ? String(item.category).trim() : null,
      unitPrice: roundCurrency(unitPrice),
      quantity,
      lineSubtotal: roundCurrency(unitPrice * quantity),
    };
  });
}

module.exports = {
  RULE_TYPES,
  CALCULATION_TYPES,
  RULE_SCOPES,
  AppError,
  ValidationError,
  NotFoundError,
  roundCurrency,
  createPricingRuleRecord,
  normalizeItems,
};
