const { AppError } = require('./errorHandler');
const { USER_STATUSES } = require('../models/userModel');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCreateUser(req, res, next) {
  const { email, firstName, lastName, status } = req.body || {};
  const errors = [];

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push({ field: 'email', message: 'Valid email is required' });
  }
  if (!firstName || typeof firstName !== 'string' || !firstName.trim()) {
    errors.push({ field: 'firstName', message: 'firstName is required' });
  }
  if (!lastName || typeof lastName !== 'string' || !lastName.trim()) {
    errors.push({ field: 'lastName', message: 'lastName is required' });
  }
  if (status !== undefined && !USER_STATUSES.includes(status)) {
    errors.push({ field: 'status', message: `status must be one of: ${USER_STATUSES.join(', ')}` });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

function validateUpdateUser(req, res, next) {
  const body = req.body || {};
  const errors = [];

  if (body.email !== undefined && (typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim()))) {
    errors.push({ field: 'email', message: 'email must be valid' });
  }
  if (body.firstName !== undefined && (typeof body.firstName !== 'string' || !body.firstName.trim())) {
    errors.push({ field: 'firstName', message: 'firstName must be non-empty' });
  }
  if (body.lastName !== undefined && (typeof body.lastName !== 'string' || !body.lastName.trim())) {
    errors.push({ field: 'lastName', message: 'lastName must be non-empty' });
  }
  if (body.status !== undefined && !USER_STATUSES.includes(body.status)) {
    errors.push({ field: 'status', message: `status must be one of: ${USER_STATUSES.join(', ')}` });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

function validateAddress(req, res, next) {
  const { street, city, postalCode, country } = req.body || {};
  const errors = [];

  if (!street || typeof street !== 'string' || !street.trim()) {
    errors.push({ field: 'street', message: 'street is required' });
  }
  if (!city || typeof city !== 'string' || !city.trim()) {
    errors.push({ field: 'city', message: 'city is required' });
  }
  if (!postalCode || typeof postalCode !== 'string' || !postalCode.trim()) {
    errors.push({ field: 'postalCode', message: 'postalCode is required' });
  }
  if (!country || typeof country !== 'string' || !country.trim()) {
    errors.push({ field: 'country', message: 'country is required' });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }
  return next();
}

module.exports = {
  validateCreateUser,
  validateUpdateUser,
  validateAddress,
};
