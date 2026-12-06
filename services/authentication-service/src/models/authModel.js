const { randomUUID } = require('node:crypto');

const ALLOWED_ROLES = ['customer', 'admin', 'seller'];

/**
 * Normalizes a persisted user record into a safe public user object (without passwordHash).
 * @param {object} user
 * @returns {object|null}
 */
function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name || null,
    role: user.role || 'customer',
    isActive: user.isActive !== undefined ? Boolean(user.isActive) : true,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * Creates a new auth user entity.
 * @param {object} params
 * @returns {object}
 */
function createAuthUser({ email, passwordHash, name = null, role = 'customer' }) {
  const now = new Date().toISOString();
  return {
    id: randomUUID(),
    email: String(email).trim().toLowerCase(),
    passwordHash,
    name: name ? String(name).trim() : null,
    role: ALLOWED_ROLES.includes(role) ? role : 'customer',
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = {
  ALLOWED_ROLES,
  toPublicUser,
  createAuthUser,
};
