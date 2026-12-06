const { randomUUID } = require('node:crypto');

const USER_STATUSES = ['active', 'inactive', 'suspended'];

function createUserEntity({
  id = randomUUID(),
  email,
  firstName,
  lastName,
  phone = null,
  status = 'active',
  preferences = {},
}) {
  const now = new Date().toISOString();
  return {
    id,
    email: String(email).trim().toLowerCase(),
    firstName: String(firstName).trim(),
    lastName: String(lastName).trim(),
    phone: phone ? String(phone).trim() : null,
    status: USER_STATUSES.includes(status) ? status : 'active',
    preferences: preferences && typeof preferences === 'object' ? { ...preferences } : {},
    createdAt: now,
    updatedAt: now,
  };
}

function createAddressEntity({
  id = randomUUID(),
  userId,
  label = 'Home',
  street,
  city,
  state = '',
  postalCode,
  country,
  isDefault = false,
}) {
  const now = new Date().toISOString();
  return {
    id,
    userId,
    label: String(label).trim(),
    street: String(street).trim(),
    city: String(city).trim(),
    state: String(state).trim(),
    postalCode: String(postalCode).trim(),
    country: String(country).trim(),
    isDefault: Boolean(isDefault),
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = {
  USER_STATUSES,
  createUserEntity,
  createAddressEntity,
};
