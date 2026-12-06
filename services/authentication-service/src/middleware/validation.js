const { AppError } = require('./errorHandler');
const { ALLOWED_ROLES } = require('../models/authModel');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegister(req, res, next) {
  const { email, password, name, role } = req.body || {};
  const errors = [];

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push({ field: 'email', message: 'Valid email is required' });
  }
  if (!password || typeof password !== 'string' || password.length < 8) {
    errors.push({ field: 'password', message: 'Password must be at least 8 characters long' });
  }
  if (name !== undefined && name !== null && typeof name !== 'string') {
    errors.push({ field: 'name', message: 'Name must be a string' });
  }
  if (role !== undefined && !ALLOWED_ROLES.includes(role)) {
    errors.push({ field: 'role', message: `Role must be one of: ${ALLOWED_ROLES.join(', ')}` });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

function validateLogin(req, res, next) {
  const { email, password } = req.body || {};
  const errors = [];

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push({ field: 'email', message: 'Valid email is required' });
  }
  if (!password || typeof password !== 'string') {
    errors.push({ field: 'password', message: 'Password is required' });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

function validateRefresh(req, res, next) {
  const { refreshToken } = req.body || {};
  if (!refreshToken || typeof refreshToken !== 'string') {
    return next(new AppError('refreshToken is required', 400, 'VALIDATION_ERROR'));
  }
  return next();
}

module.exports = {
  validateRegister,
  validateLogin,
  validateRefresh,
};
