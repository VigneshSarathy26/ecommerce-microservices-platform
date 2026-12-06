const { AppError } = require('./errorHandler');
const { PRODUCT_STATUSES } = require('../models/productModel');

function validateCreateProduct(req, res, next) {
  const { sku, name, price, stock, category, status } = req.body || {};
  const errors = [];

  if (!sku || typeof sku !== 'string' || !sku.trim()) {
    errors.push({ field: 'sku', message: 'sku is required' });
  }
  if (!name || typeof name !== 'string' || !name.trim()) {
    errors.push({ field: 'name', message: 'name is required' });
  }
  if (typeof price !== 'number' || Number.isNaN(price) || price < 0) {
    errors.push({ field: 'price', message: 'price must be a non-negative number' });
  }
  if (stock !== undefined && (!Number.isInteger(stock) || stock < 0)) {
    errors.push({ field: 'stock', message: 'stock must be a non-negative integer' });
  }
  if (!category || typeof category !== 'string' || !category.trim()) {
    errors.push({ field: 'category', message: 'category is required' });
  }
  if (status !== undefined && !PRODUCT_STATUSES.includes(status)) {
    errors.push({ field: 'status', message: `status must be one of: ${PRODUCT_STATUSES.join(', ')}` });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

function validateUpdateProduct(req, res, next) {
  const body = req.body || {};
  const errors = [];

  if (body.sku !== undefined && (typeof body.sku !== 'string' || !body.sku.trim())) {
    errors.push({ field: 'sku', message: 'sku must be non-empty' });
  }
  if (body.name !== undefined && (typeof body.name !== 'string' || !body.name.trim())) {
    errors.push({ field: 'name', message: 'name must be non-empty' });
  }
  if (body.price !== undefined && (typeof body.price !== 'number' || Number.isNaN(body.price) || body.price < 0)) {
    errors.push({ field: 'price', message: 'price must be a non-negative number' });
  }
  if (body.stock !== undefined && (!Number.isInteger(body.stock) || body.stock < 0)) {
    errors.push({ field: 'stock', message: 'stock must be a non-negative integer' });
  }
  if (body.category !== undefined && (typeof body.category !== 'string' || !body.category.trim())) {
    errors.push({ field: 'category', message: 'category must be non-empty' });
  }
  if (body.status !== undefined && !PRODUCT_STATUSES.includes(body.status)) {
    errors.push({ field: 'status', message: `status must be one of: ${PRODUCT_STATUSES.join(', ')}` });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

function validateStockAdjustment(req, res, next) {
  const { quantity, operation = 'set' } = req.body || {};
  const errors = [];

  if (!Number.isInteger(quantity) || quantity < 0) {
    errors.push({ field: 'quantity', message: 'quantity must be a non-negative integer' });
  }
  if (!['set', 'increment', 'decrement'].includes(operation)) {
    errors.push({ field: 'operation', message: 'operation must be set, increment, or decrement' });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

module.exports = {
  validateCreateProduct,
  validateUpdateProduct,
  validateStockAdjustment,
};
