class InMemoryCouponRepository {
  constructor() {
    this.coupons = new Map();
    this.codeIndex = new Map();
  }

  async ensureSchema() {
    return true;
  }

  async isReady() {
    return true;
  }

  async create(coupon) {
    const copy = structuredClone(coupon);
    this.coupons.set(copy.id, copy);
    this.codeIndex.set(copy.code, copy.id);
    return structuredClone(copy);
  }

  async findById(id) {
    const coupon = this.coupons.get(id);
    return coupon ? structuredClone(coupon) : null;
  }

  async findByCode(code) {
    const id = this.codeIndex.get(String(code).toUpperCase());
    return id ? this.findById(id) : null;
  }

  async findAll({ isActive, discountType } = {}) {
    let results = Array.from(this.coupons.values());
    if (isActive !== undefined) {
      const flag = isActive === true || isActive === 'true';
      results = results.filter((c) => c.isActive === flag);
    }
    if (discountType) {
      results = results.filter((c) => c.discountType === String(discountType).toUpperCase());
    }
    results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return results.map((c) => structuredClone(c));
  }

  async update(id, updates) {
    const existing = this.coupons.get(id);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...updates,
      updatedAt: updates.updatedAt || new Date().toISOString(),
    };
    this.coupons.set(id, updated);
    if (updated.code !== existing.code) {
      this.codeIndex.delete(existing.code);
      this.codeIndex.set(updated.code, id);
    }
    return structuredClone(updated);
  }

  async delete(id) {
    const existing = this.coupons.get(id);
    if (!existing) return false;
    this.coupons.delete(id);
    this.codeIndex.delete(existing.code);
    return true;
  }

  async clear() {
    this.coupons.clear();
    this.codeIndex.clear();
  }

  async close() {
    return true;
  }
}

class PostgresCouponRepository {
  constructor(poolOrConnectionString) {
    if (typeof poolOrConnectionString === 'string') {
      const { Pool } = require('pg');
      this.pool = new Pool({ connectionString: poolOrConnectionString });
    } else {
      this.pool = poolOrConnectionString;
    }
    this.schemaReady = false;
  }

  async ensureSchema() {
    if (this.schemaReady) return;
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS coupons (
        id TEXT PRIMARY KEY,
        code VARCHAR(64) UNIQUE NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        discount_type VARCHAR(16) NOT NULL,
        discount_value NUMERIC(12, 2) NOT NULL,
        min_order_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
        max_discount_amount NUMERIC(12, 2),
        usage_limit INTEGER,
        used_count INTEGER NOT NULL DEFAULT 0,
        expires_at TIMESTAMPTZ,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons (code);
    `);
    this.schemaReady = true;
  }

  async isReady() {
    try {
      await this.pool.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }

  static mapRow(row) {
    if (!row) return null;
    return {
      id: row.id,
      code: row.code,
      description: row.description,
      discountType: row.discount_type,
      discountValue: Number(row.discount_value),
      minOrderAmount: Number(row.min_order_amount),
      maxDiscountAmount:
        row.max_discount_amount !== null ? Number(row.max_discount_amount) : null,
      usageLimit: row.usage_limit !== null ? Number(row.usage_limit) : null,
      usedCount: Number(row.used_count),
      expiresAt: row.expires_at ? new Date(row.expires_at).toISOString() : null,
      isActive: Boolean(row.is_active),
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    };
  }

  async create(coupon) {
    await this.ensureSchema();
    const result = await this.pool.query(
      `INSERT INTO coupons (
        id, code, description, discount_type, discount_value,
        min_order_amount, max_discount_amount, usage_limit, used_count,
        expires_at, is_active, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      RETURNING *`,
      [
        coupon.id,
        coupon.code,
        coupon.description,
        coupon.discountType,
        coupon.discountValue,
        coupon.minOrderAmount,
        coupon.maxDiscountAmount,
        coupon.usageLimit,
        coupon.usedCount,
        coupon.expiresAt,
        coupon.isActive,
        coupon.createdAt,
        coupon.updatedAt,
      ]
    );
    return PostgresCouponRepository.mapRow(result.rows[0]);
  }

  async findById(id) {
    await this.ensureSchema();
    const result = await this.pool.query('SELECT * FROM coupons WHERE id = $1', [id]);
    return PostgresCouponRepository.mapRow(result.rows[0]);
  }

  async findByCode(code) {
    await this.ensureSchema();
    const result = await this.pool.query('SELECT * FROM coupons WHERE code = $1', [
      String(code).toUpperCase(),
    ]);
    return PostgresCouponRepository.mapRow(result.rows[0]);
  }

  async findAll({ isActive, discountType } = {}) {
    await this.ensureSchema();
    const clauses = [];
    const params = [];
    if (isActive !== undefined) {
      params.push(isActive === true || isActive === 'true');
      clauses.push(`is_active = $${params.length}`);
    }
    if (discountType) {
      params.push(String(discountType).toUpperCase());
      clauses.push(`discount_type = $${params.length}`);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const result = await this.pool.query(
      `SELECT * FROM coupons ${where} ORDER BY created_at DESC`,
      params
    );
    return result.rows.map(PostgresCouponRepository.mapRow);
  }

  async update(id, updates) {
    await this.ensureSchema();
    const existing = await this.findById(id);
    if (!existing) return null;
    const merged = {
      ...existing,
      ...updates,
      updatedAt: updates.updatedAt || new Date().toISOString(),
    };
    const result = await this.pool.query(
      `UPDATE coupons
       SET description = $2, discount_value = $3, min_order_amount = $4,
           max_discount_amount = $5, usage_limit = $6, used_count = $7,
           expires_at = $8, is_active = $9, updated_at = $10
       WHERE id = $1
       RETURNING *`,
      [
        id,
        merged.description,
        merged.discountValue,
        merged.minOrderAmount,
        merged.maxDiscountAmount,
        merged.usageLimit,
        merged.usedCount,
        merged.expiresAt,
        merged.isActive,
        merged.updatedAt,
      ]
    );
    return PostgresCouponRepository.mapRow(result.rows[0]);
  }

  async delete(id) {
    await this.ensureSchema();
    const result = await this.pool.query('DELETE FROM coupons WHERE id = $1', [id]);
    return result.rowCount > 0;
  }

  async close() {
    await this.pool.end();
  }
}

function createCouponRepository({ databaseUrl } = {}) {
  if (databaseUrl && process.env.NODE_ENV !== 'test' && process.env.USE_IN_MEMORY !== 'true') {
    return new PostgresCouponRepository(databaseUrl);
  }
  return new InMemoryCouponRepository();
}

module.exports = {
  InMemoryCouponRepository,
  PostgresCouponRepository,
  createCouponRepository,
};
