const { createUserEntity, createAddressEntity } = require('../models/userModel');
const { AppError } = require('../middleware/errorHandler');

class UserService {
  constructor({ repository }) {
    this.repository = repository;
  }

  async listUsers({ page = 1, limit = 20, status, search } = {}) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const { items, total } = await this.repository.findAll({
      page: safePage,
      limit: safeLimit,
      status,
      search,
    });
    return {
      data: items,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit) || 1,
      },
    };
  }

  async getUserById(id) {
    const user = await this.repository.findById(id);
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    const addresses = await this.repository.findAddressesByUserId(id);
    return { ...user, addresses };
  }

  async createUser(payload) {
    const existing = await this.repository.findByEmail(payload.email);
    if (existing) {
      throw new AppError('User with this email already exists', 409, 'EMAIL_ALREADY_EXISTS');
    }
    const user = createUserEntity(payload);
    try {
      const created = await this.repository.create(user);
      return { ...created, addresses: [] };
    } catch (err) {
      if (err.code === '23505') {
        throw new AppError('User with this email already exists', 409, 'EMAIL_ALREADY_EXISTS');
      }
      throw err;
    }
  }

  async updateUser(id, payload) {
    const updates = {};
    if (payload.email !== undefined) updates.email = String(payload.email).trim().toLowerCase();
    if (payload.firstName !== undefined) updates.firstName = String(payload.firstName).trim();
    if (payload.lastName !== undefined) updates.lastName = String(payload.lastName).trim();
    if (payload.phone !== undefined) updates.phone = payload.phone ? String(payload.phone).trim() : null;
    if (payload.status !== undefined) updates.status = payload.status;
    if (payload.preferences !== undefined) updates.preferences = payload.preferences;

    try {
      const updated = await this.repository.update(id, updates);
      if (!updated) {
        throw new AppError('User not found', 404, 'USER_NOT_FOUND');
      }
      const addresses = await this.repository.findAddressesByUserId(id);
      return { ...updated, addresses };
    } catch (err) {
      if (err.code === '23505') {
        throw new AppError('User with this email already exists', 409, 'EMAIL_ALREADY_EXISTS');
      }
      throw err;
    }
  }

  async deleteUser(id) {
    const deleted = await this.repository.delete(id);
    if (!deleted) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    return { deleted: true, id };
  }

  async listAddresses(userId) {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    return this.repository.findAddressesByUserId(userId);
  }

  async addAddress(userId, payload) {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    const existingAddresses = await this.repository.findAddressesByUserId(userId);
    const shouldBeDefault = payload.isDefault !== undefined ? Boolean(payload.isDefault) : existingAddresses.length === 0;
    const address = createAddressEntity({
      ...payload,
      userId,
      isDefault: shouldBeDefault,
    });
    return this.repository.createAddress(address);
  }

  async updateAddress(userId, addressId, payload) {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    const updates = {};
    for (const key of ['label', 'street', 'city', 'state', 'postalCode', 'country']) {
      if (payload[key] !== undefined) {
        updates[key] = String(payload[key]).trim();
      }
    }
    if (payload.isDefault !== undefined) {
      updates.isDefault = Boolean(payload.isDefault);
    }

    const updated = await this.repository.updateAddress(userId, addressId, updates);
    if (!updated) {
      throw new AppError('Address not found', 404, 'ADDRESS_NOT_FOUND');
    }
    return updated;
  }

  async deleteAddress(userId, addressId) {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    const deleted = await this.repository.deleteAddress(userId, addressId);
    if (!deleted) {
      throw new AppError('Address not found', 404, 'ADDRESS_NOT_FOUND');
    }
    return { deleted: true, id: addressId };
  }
}

module.exports = { UserService };
