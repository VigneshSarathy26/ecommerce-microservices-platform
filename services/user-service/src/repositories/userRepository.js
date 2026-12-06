class InMemoryUserRepository {
  constructor() {
    this.users = new Map();
    this.emailIndex = new Map();
    this.addresses = new Map();
  }

  async init() {
    return true;
  }

  async ping() {
    return true;
  }

  async findAll({ page = 1, limit = 20, status, search } = {}) {
    let list = Array.from(this.users.values());
    if (status) {
      list = list.filter((u) => u.status === status);
    }
    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (u) =>
          u.email.toLowerCase().includes(q) ||
          u.firstName.toLowerCase().includes(q) ||
          u.lastName.toLowerCase().includes(q)
      );
    }
    const total = list.length;
    const offset = (page - 1) * limit;
    const items = list.slice(offset, offset + limit).map((u) => ({ ...u }));
    return { items, total };
  }

  async findById(id) {
    const user = this.users.get(id);
    return user ? { ...user } : null;
  }

  async findByEmail(email) {
    const id = this.emailIndex.get(String(email).trim().toLowerCase());
    if (!id) return null;
    return this.findById(id);
  }

  async create(user) {
    const normalizedEmail = user.email.toLowerCase();
    if (this.emailIndex.has(normalizedEmail)) {
      const err = new Error('Email already exists');
      err.code = '23505';
      throw err;
    }
    const stored = { ...user, email: normalizedEmail };
    this.users.set(stored.id, stored);
    this.emailIndex.set(normalizedEmail, stored.id);
    return { ...stored };
  }

  async update(id, updates) {
    const existing = this.users.get(id);
    if (!existing) return null;

    if (updates.email && updates.email.toLowerCase() !== existing.email) {
      const nextEmail = updates.email.toLowerCase();
      if (this.emailIndex.has(nextEmail)) {
        const err = new Error('Email already exists');
        err.code = '23505';
        throw err;
      }
      this.emailIndex.delete(existing.email);
      this.emailIndex.set(nextEmail, id);
    }

    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.users.set(id, updated);
    return { ...updated };
  }

  async delete(id) {
    const existing = this.users.get(id);
    if (!existing) return false;
    this.users.delete(id);
    this.emailIndex.delete(existing.email);
    for (const [addrId, addr] of this.addresses.entries()) {
      if (addr.userId === id) {
        this.addresses.delete(addrId);
      }
    }
    return true;
  }

  async findAddressesByUserId(userId) {
    return Array.from(this.addresses.values())
      .filter((a) => a.userId === userId)
      .map((a) => ({ ...a }));
  }

  async findAddressById(userId, addressId) {
    const addr = this.addresses.get(addressId);
    if (!addr || addr.userId !== userId) return null;
    return { ...addr };
  }

  async createAddress(address) {
    if (address.isDefault) {
      for (const existing of this.addresses.values()) {
        if (existing.userId === address.userId && existing.isDefault) {
          existing.isDefault = false;
        }
      }
    }
    const stored = { ...address };
    this.addresses.set(stored.id, stored);
    return { ...stored };
  }

  async updateAddress(userId, addressId, updates) {
    const existing = this.addresses.get(addressId);
    if (!existing || existing.userId !== userId) return null;

    if (updates.isDefault) {
      for (const addr of this.addresses.values()) {
        if (addr.userId === userId && addr.id !== addressId && addr.isDefault) {
          addr.isDefault = false;
        }
      }
    }

    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.addresses.set(addressId, updated);
    return { ...updated };
  }

  async deleteAddress(userId, addressId) {
    const existing = this.addresses.get(addressId);
    if (!existing || existing.userId !== userId) return false;
    this.addresses.delete(addressId);
    return true;
  }

  async close() {
    this.users.clear();
    this.emailIndex.clear();
    this.addresses.clear();
  }
}

class PostgresUserRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        first_name VARCHAR(120) NOT NULL,
        last_name VARCHAR(120) NOT NULL,
        phone VARCHAR(40),
        status VARCHAR(40) NOT NULL DEFAULT 'active',
        preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS user_addresses (
        id UUID PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        label VARCHAR(80) NOT NULL DEFAULT 'Home',
        street VARCHAR(255) NOT NULL,
        city VARCHAR(120) NOT NULL,
        state VARCHAR(120) NOT NULL DEFAULT '',
        postal_code VARCHAR(40) NOT NULL,
        country VARCHAR(100) NOT NULL,
        is_default BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  }

  async ping() {
    await this.pool.query('SELECT 1');
    return true;
  }

  _mapUser(row) {
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      firstName: row.first_name,
      lastName: row.last_name,
      phone: row.phone,
      status: row.status,
      preferences: row.preferences || {},
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
    };
  }

  _mapAddress(row) {
    if (!row) return null;
    return {
      id: row.id,
      userId: row.user_id,
      label: row.label,
      street: row.street,
      city: row.city,
      state: row.state,
      postalCode: row.postal_code,
      country: row.country,
      isDefault: row.is_default,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
    };
  }

  async findAll({ page = 1, limit = 20, status, search } = {}) {
    const conditions = [];
    const params = [];
    if (status) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(email ILIKE $${params.length} OR first_name ILIKE $${params.length} OR last_name ILIKE $${params.length})`);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await this.pool.query(`SELECT COUNT(*)::int AS total FROM users ${whereClause}`, params);
    const total = countRes.rows[0].total;

    const offset = (page - 1) * limit;
    const dataRes = await this.pool.query(
      `SELECT * FROM users ${whereClause} ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );
    return { items: dataRes.rows.map((r) => this._mapUser(r)), total };
  }

  async findById(id) {
    const res = await this.pool.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
    return this._mapUser(res.rows[0]);
  }

  async findByEmail(email) {
    const res = await this.pool.query('SELECT * FROM users WHERE email = $1 LIMIT 1', [
      String(email).trim().toLowerCase(),
    ]);
    return this._mapUser(res.rows[0]);
  }

  async create(user) {
    const res = await this.pool.query(
      `INSERT INTO users (id, email, first_name, last_name, phone, status, preferences, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [
        user.id,
        user.email,
        user.firstName,
        user.lastName,
        user.phone,
        user.status,
        JSON.stringify(user.preferences || {}),
        user.createdAt,
        user.updatedAt,
      ]
    );
    return this._mapUser(res.rows[0]);
  }

  async update(id, updates) {
    const existing = await this.findById(id);
    if (!existing) return null;
    const merged = { ...existing, ...updates };
    const res = await this.pool.query(
      `UPDATE users SET email = $2, first_name = $3, last_name = $4, phone = $5, status = $6, preferences = $7, updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [
        id,
        merged.email,
        merged.firstName,
        merged.lastName,
        merged.phone,
        merged.status,
        JSON.stringify(merged.preferences || {}),
      ]
    );
    return this._mapUser(res.rows[0]);
  }

  async delete(id) {
    const res = await this.pool.query('DELETE FROM users WHERE id = $1', [id]);
    return res.rowCount > 0;
  }

  async findAddressesByUserId(userId) {
    const res = await this.pool.query(
      'SELECT * FROM user_addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at ASC',
      [userId]
    );
    return res.rows.map((r) => this._mapAddress(r));
  }

  async findAddressById(userId, addressId) {
    const res = await this.pool.query(
      'SELECT * FROM user_addresses WHERE id = $1 AND user_id = $2 LIMIT 1',
      [addressId, userId]
    );
    return this._mapAddress(res.rows[0]);
  }

  async createAddress(address) {
    if (address.isDefault) {
      await this.pool.query('UPDATE user_addresses SET is_default = FALSE WHERE user_id = $1', [address.userId]);
    }
    const res = await this.pool.query(
      `INSERT INTO user_addresses (id, user_id, label, street, city, state, postal_code, country, is_default, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
      [
        address.id,
        address.userId,
        address.label,
        address.street,
        address.city,
        address.state,
        address.postalCode,
        address.country,
        address.isDefault,
        address.createdAt,
        address.updatedAt,
      ]
    );
    return this._mapAddress(res.rows[0]);
  }

  async updateAddress(userId, addressId, updates) {
    const existing = await this.findAddressById(userId, addressId);
    if (!existing) return null;
    if (updates.isDefault) {
      await this.pool.query('UPDATE user_addresses SET is_default = FALSE WHERE user_id = $1 AND id <> $2', [
        userId,
        addressId,
      ]);
    }
    const merged = { ...existing, ...updates };
    const res = await this.pool.query(
      `UPDATE user_addresses SET label = $3, street = $4, city = $5, state = $6, postal_code = $7, country = $8, is_default = $9, updated_at = NOW()
       WHERE id = $1 AND user_id = $2 RETURNING *`,
      [
        addressId,
        userId,
        merged.label,
        merged.street,
        merged.city,
        merged.state,
        merged.postalCode,
        merged.country,
        merged.isDefault,
      ]
    );
    return this._mapAddress(res.rows[0]);
  }

  async deleteAddress(userId, addressId) {
    const res = await this.pool.query('DELETE FROM user_addresses WHERE id = $1 AND user_id = $2', [
      addressId,
      userId,
    ]);
    return res.rowCount > 0;
  }

  async close() {
    await this.pool.end();
  }
}

module.exports = {
  InMemoryUserRepository,
  PostgresUserRepository,
};
