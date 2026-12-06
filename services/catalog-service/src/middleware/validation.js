const { AppError } = require('./errorHandler');

function validateCreateCategory(req, res, next) {
  const { name, slug } = req.body || {};
  const errors = [];
  if (!name || typeof name !== 'string' || !name.trim()) {
    errors.push({ field: 'name', message: 'Category name is required' });
  }
  if (slug !== undefined && (typeof slug !== 'string' || !slug.trim())) {
    errors.push({ field: 'slug', message: 'slug must be a non-empty string' });
  }
  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

function validateUpdateCategory(req, res, next) {
  const { name, slug } = req.body || {};
  const errors = [];
  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    errors.push({ field: 'name', message: 'name must be non-empty' });
  }
  if (slug !== undefined && (typeof slug !== 'string' || !slug.trim())) {
    errors.push({ field: 'slug', message: 'slug must be non-empty' });
  }
  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

function validateCreateBrand(req, res, next) {
  const { name, slug } = req.body || {};
  const errors = [];
  if (!name || typeof name !== 'string' || !name.trim()) {
    errors.push({ field: 'name', message: 'Brand name is required' });
  }
  if (slug !== undefined && (typeof slug !== 'string' || !slug.trim())) {
    errors.push({ field: 'slug', message: 'slug must be a non-empty string' });
  }
  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

function validateUpdateBrand(req, res, next) {
  const { name, slug } = req.body || {};
  const errors = [];
  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    errors.push({ field: 'name', message: 'name must be non-empty' });
  }
  if (slug !== undefined && (typeof slug !== 'string' || !slug.trim())) {
    errors.push({ field: 'slug', message: 'slug must be non-empty' });
  }
  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

module.exports = {
  validateCreateCategory,
  validateUpdateCategory,
  validateCreateBrand,
  validateUpdateBrand,
};
