const { AppError } = require('./errorHandler');

function resolveUserId(req) {
  return req.params.userId || req.body?.userId || req.query?.userId || req.headers['x-user-id'] || null;
}

function validateAddItem(req, res, next) {
  const userId = resolveUserId(req);
  const { productId, price, unitPrice, quantity, name } = req.body || {};
  const errors = [];

  if (!userId || typeof userId !== 'string' || !userId.trim()) {
    errors.push({ field: 'userId', message: 'userId is required (in body, params, or x-user-id header)' });
  }
  if (!productId || typeof productId !== 'string' || !productId.trim()) {
    errors.push({ field: 'productId', message: 'productId is required' });
  }
  const effectivePrice = unitPrice !== undefined ? unitPrice : price;
  if (typeof effectivePrice !== 'number' || Number.isNaN(effectivePrice) || effectivePrice < 0) {
    errors.push({ field: 'price', message: 'price (or unitPrice) must be a non-negative number' });
  }
  if (!Number.isInteger(quantity) || quantity <= 0) {
    errors.push({ field: 'quantity', message: 'quantity must be a positive integer' });
  }
  if (name !== undefined && typeof name !== 'string') {
    errors.push({ field: 'name', message: 'name must be a string' });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

function validateUpdateItem(req, res, next) {
  const userId = resolveUserId(req);
  const { quantity } = req.body || {};
  const errors = [];

  if (!userId || typeof userId !== 'string' || !userId.trim()) {
    errors.push({ field: 'userId', message: 'userId is required (in body, query, params, or x-user-id header)' });
  }
  if (!Number.isInteger(quantity) || quantity < 0) {
    errors.push({ field: 'quantity', message: 'quantity must be an integer >= 0' });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

module.exports = {
  resolveUserId,
  validateAddItem,
  validateUpdateItem,
};
