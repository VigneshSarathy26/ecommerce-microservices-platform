class InMemoryReturnRepository {
  constructor() {
    this.returns = new Map();
  }

  async ensureSchema() {
    return true;
  }

  async isReady() {
    return true;
  }

  async create(returnRecord) {
    const copy = structuredClone(returnRecord);
    this.returns.set(copy.id, copy);
    return structuredClone(copy);
  }

  async findById(id) {
    const record = this.returns.get(id);
    return record ? structuredClone(record) : null;
  }

  async findAll({ orderId, userId, status } = {}) {
    let results = Array.from(this.returns.values());
    if (orderId) results = results.filter((r) => r.orderId === orderId);
    if (userId) results = results.filter((r) => r.userId === userId);
    if (status) results = results.filter((r) => r.status === status);
    results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return results.map((r) => structuredClone(r));
  }

  async update(id, updates) {
    const existing = this.returns.get(id);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...updates,
      updatedAt: updates.updatedAt || new Date().toISOString(),
    };
    this.returns.set(id, updated);
    return structuredClone(updated);
  }

  async clear() {
    this.returns.clear();
  }

  async close() {
    return true;
  }
}

class PostgresReturnRepository {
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
      CREATE TABLE IF NOT EXISTS returns (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        payment_id TEXT,
        items JSONB NOT NULL,
        reason TEXT NOT NULL,
        refund_amount NUMERIC(12, 2) NOT NULL,
        approved_amount NUMERIC(12, 2),
        currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        status VARCHAR(32) NOT NULL,
        inspection JSONB,
        rejection_reason TEXT,
        refund_transaction_id TEXT,
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_returns_order_id ON returns (order_id);
      CREATE INDEX IF NOT EXISTS idx_returns_user_id ON returns (user_id);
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
      orderId: row.order_id,
      userId: row.user_id,
      paymentId: row.payment_id,
      items: typeof row.items === 'string' ? JSON.parse(row.items) : row.items,
      reason: row.reason,
      refundAmount: Number(row.refund_amount),
      approvedAmount: row.approved_amount !== null ? Number(row.approved_amount) : null,
      currency: row.currency,
      status: row.status,
      inspection:
        typeof row.inspection === 'string' ? JSON.parse(row.inspection) : row.inspection,
      rejectionReason: row.rejection_reason,
      refundTransactionId: row.refund_transaction_id,
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    };
  }

  async create(returnRecord) {
    await this.ensureSchema();
    const result = await this.pool.query(
      `INSERT INTO returns (
        id, order_id, user_id, payment_id, items, reason,
        refund_amount, approved_amount, currency, status, inspection,
        rejection_reason, refund_transaction_id, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
      RETURNING *`,
      [
        returnRecord.id,
        returnRecord.orderId,
        returnRecord.userId,
        returnRecord.paymentId,
        JSON.stringify(returnRecord.items),
        returnRecord.reason,
        returnRecord.refundAmount,
        returnRecord.approvedAmount,
        returnRecord.currency,
        returnRecord.status,
        returnRecord.inspection ? JSON.stringify(returnRecord.inspection) : null,
        returnRecord.rejectionReason,
        returnRecord.refundTransactionId,
        returnRecord.createdAt,
        returnRecord.updatedAt,
      ]
    );
    return PostgresReturnRepository.mapRow(result.rows[0]);
  }

  async findById(id) {
    await this.ensureSchema();
    const result = await this.pool.query('SELECT * FROM returns WHERE id = $1', [id]);
    return PostgresReturnRepository.mapRow(result.rows[0]);
  }

  async findAll({ orderId, userId, status } = {}) {
    await this.ensureSchema();
    const clauses = [];
    const params = [];
    if (orderId) {
      params.push(orderId);
      clauses.push(`order_id = $${params.length}`);
    }
    if (userId) {
      params.push(userId);
      clauses.push(`user_id = $${params.length}`);
    }
    if (status) {
      params.push(status);
      clauses.push(`status = $${params.length}`);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const result = await this.pool.query(
      `SELECT * FROM returns ${where} ORDER BY created_at DESC`,
      params
    );
    return result.rows.map(PostgresReturnRepository.mapRow);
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
      `UPDATE returns
       SET status = $2, approved_amount = $3, inspection = $4,
           rejection_reason = $5, refund_transaction_id = $6, updated_at = $7
       WHERE id = $1
       RETURNING *`,
      [
        id,
        merged.status,
        merged.approvedAmount,
        merged.inspection ? JSON.stringify(merged.inspection) : null,
        merged.rejectionReason,
        merged.refundTransactionId,
        merged.updatedAt,
      ]
    );
    return PostgresReturnRepository.mapRow(result.rows[0]);
  }

  async close() {
    await this.pool.end();
  }
}

function createReturnRepository({ databaseUrl } = {}) {
  if (databaseUrl && process.env.NODE_ENV !== 'test' && process.env.USE_IN_MEMORY !== 'true') {
    return new PostgresReturnRepository(databaseUrl);
  }
  return new InMemoryReturnRepository();
}

module.exports = {
  InMemoryReturnRepository,
  PostgresReturnRepository,
  createReturnRepository,
};
