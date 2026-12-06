class InMemoryOrderRepository {
  constructor() {
    this.orders = new Map();
  }

  async ensureSchema() {
    return true;
  }

  async isReady() {
    return true;
  }

  async create(order) {
    const copy = structuredClone(order);
    this.orders.set(copy.id, copy);
    return structuredClone(copy);
  }

  async findById(id) {
    const order = this.orders.get(id);
    return order ? structuredClone(order) : null;
  }

  async findAll({ userId, status, limit = 50, offset = 0 } = {}) {
    let results = Array.from(this.orders.values());
    if (userId) {
      results = results.filter((o) => o.userId === userId);
    }
    if (status) {
      results = results.filter((o) => o.status === status);
    }
    results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const start = Math.max(0, Number(offset) || 0);
    const count = Math.max(1, Number(limit) || 50);
    return results.slice(start, start + count).map((o) => structuredClone(o));
  }

  async update(id, updates) {
    const existing = this.orders.get(id);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...updates,
      updatedAt: updates.updatedAt || new Date().toISOString(),
    };
    this.orders.set(id, updated);
    return structuredClone(updated);
  }

  async clear() {
    this.orders.clear();
  }

  async close() {
    return true;
  }
}

class PostgresOrderRepository {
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
      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        items JSONB NOT NULL,
        subtotal NUMERIC(12, 2) NOT NULL,
        discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
        tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
        shipping_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
        total_amount NUMERIC(12, 2) NOT NULL,
        currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        status VARCHAR(32) NOT NULL,
        shipping_address JSONB,
        cancellation_reason TEXT,
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders (user_id);
      CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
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
      userId: row.user_id,
      items: typeof row.items === 'string' ? JSON.parse(row.items) : row.items,
      subtotal: Number(row.subtotal),
      discountAmount: Number(row.discount_amount),
      taxAmount: Number(row.tax_amount),
      shippingFee: Number(row.shipping_fee),
      totalAmount: Number(row.total_amount),
      currency: row.currency,
      status: row.status,
      shippingAddress:
        typeof row.shipping_address === 'string'
          ? JSON.parse(row.shipping_address)
          : row.shipping_address,
      cancellationReason: row.cancellation_reason,
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    };
  }

  async create(order) {
    await this.ensureSchema();
    const result = await this.pool.query(
      `INSERT INTO orders (
        id, user_id, items, subtotal, discount_amount, tax_amount,
        shipping_fee, total_amount, currency, status, shipping_address,
        cancellation_reason, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *`,
      [
        order.id,
        order.userId,
        JSON.stringify(order.items),
        order.subtotal,
        order.discountAmount,
        order.taxAmount,
        order.shippingFee,
        order.totalAmount,
        order.currency,
        order.status,
        order.shippingAddress ? JSON.stringify(order.shippingAddress) : null,
        order.cancellationReason,
        order.createdAt,
        order.updatedAt,
      ]
    );
    return PostgresOrderRepository.mapRow(result.rows[0]);
  }

  async findById(id) {
    await this.ensureSchema();
    const result = await this.pool.query('SELECT * FROM orders WHERE id = $1', [id]);
    return PostgresOrderRepository.mapRow(result.rows[0]);
  }

  async findAll({ userId, status, limit = 50, offset = 0 } = {}) {
    await this.ensureSchema();
    const clauses = [];
    const params = [];

    if (userId) {
      params.push(userId);
      clauses.push(`user_id = $${params.length}`);
    }
    if (status) {
      params.push(status);
      clauses.push(`status = $${params.length}`);
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    params.push(Math.max(1, Number(limit) || 50));
    params.push(Math.max(0, Number(offset) || 0));

    const result = await this.pool.query(
      `SELECT * FROM orders ${where} ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    return result.rows.map(PostgresOrderRepository.mapRow);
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
      `UPDATE orders
       SET status = $2, cancellation_reason = $3, updated_at = $4
       WHERE id = $1
       RETURNING *`,
      [id, merged.status, merged.cancellationReason, merged.updatedAt]
    );
    return PostgresOrderRepository.mapRow(result.rows[0]);
  }

  async close() {
    await this.pool.end();
  }
}

function createOrderRepository({ databaseUrl } = {}) {
  if (databaseUrl && process.env.NODE_ENV !== 'test' && process.env.USE_IN_MEMORY !== 'true') {
    return new PostgresOrderRepository(databaseUrl);
  }
  return new InMemoryOrderRepository();
}

module.exports = {
  InMemoryOrderRepository,
  PostgresOrderRepository,
  createOrderRepository,
};
