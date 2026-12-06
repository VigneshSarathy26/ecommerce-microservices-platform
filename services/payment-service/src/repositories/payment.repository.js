class InMemoryPaymentRepository {
  constructor() {
    this.payments = new Map();
    this.idempotencyIndex = new Map();
  }

  async ensureSchema() {
    return true;
  }

  async isReady() {
    return true;
  }

  async create(payment) {
    const copy = structuredClone(payment);
    this.payments.set(copy.id, copy);
    if (copy.idempotencyKey) {
      this.idempotencyIndex.set(copy.idempotencyKey, copy.id);
    }
    return structuredClone(copy);
  }

  async findById(id) {
    const payment = this.payments.get(id);
    return payment ? structuredClone(payment) : null;
  }

  async findByIdempotencyKey(idempotencyKey) {
    if (!idempotencyKey) return null;
    const id = this.idempotencyIndex.get(idempotencyKey);
    return id ? this.findById(id) : null;
  }

  async findAll({ orderId, userId, status } = {}) {
    let results = Array.from(this.payments.values());
    if (orderId) results = results.filter((p) => p.orderId === orderId);
    if (userId) results = results.filter((p) => p.userId === userId);
    if (status) results = results.filter((p) => p.status === status);
    results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return results.map((p) => structuredClone(p));
  }

  async update(id, updates) {
    const existing = this.payments.get(id);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...updates,
      updatedAt: updates.updatedAt || new Date().toISOString(),
    };
    this.payments.set(id, updated);
    return structuredClone(updated);
  }

  async clear() {
    this.payments.clear();
    this.idempotencyIndex.clear();
  }

  async close() {
    return true;
  }
}

class PostgresPaymentRepository {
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
      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        amount NUMERIC(12, 2) NOT NULL,
        refunded_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
        currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        payment_method VARCHAR(32) NOT NULL,
        status VARCHAR(32) NOT NULL,
        idempotency_key TEXT UNIQUE,
        transaction_ref TEXT,
        failure_reason TEXT,
        refunds JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments (order_id);
      CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments (user_id);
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
      amount: Number(row.amount),
      refundedAmount: Number(row.refunded_amount),
      currency: row.currency,
      paymentMethod: row.payment_method,
      status: row.status,
      idempotencyKey: row.idempotency_key,
      transactionRef: row.transaction_ref,
      failureReason: row.failure_reason,
      refunds: typeof row.refunds === 'string' ? JSON.parse(row.refunds) : row.refunds,
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    };
  }

  async create(payment) {
    await this.ensureSchema();
    const result = await this.pool.query(
      `INSERT INTO payments (
        id, order_id, user_id, amount, refunded_amount, currency,
        payment_method, status, idempotency_key, transaction_ref,
        failure_reason, refunds, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *`,
      [
        payment.id,
        payment.orderId,
        payment.userId,
        payment.amount,
        payment.refundedAmount,
        payment.currency,
        payment.paymentMethod,
        payment.status,
        payment.idempotencyKey,
        payment.transactionRef,
        payment.failureReason,
        JSON.stringify(payment.refunds || []),
        payment.createdAt,
        payment.updatedAt,
      ]
    );
    return PostgresPaymentRepository.mapRow(result.rows[0]);
  }

  async findById(id) {
    await this.ensureSchema();
    const result = await this.pool.query('SELECT * FROM payments WHERE id = $1', [id]);
    return PostgresPaymentRepository.mapRow(result.rows[0]);
  }

  async findByIdempotencyKey(idempotencyKey) {
    if (!idempotencyKey) return null;
    await this.ensureSchema();
    const result = await this.pool.query(
      'SELECT * FROM payments WHERE idempotency_key = $1',
      [idempotencyKey]
    );
    return PostgresPaymentRepository.mapRow(result.rows[0]);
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
      `SELECT * FROM payments ${where} ORDER BY created_at DESC`,
      params
    );
    return result.rows.map(PostgresPaymentRepository.mapRow);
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
      `UPDATE payments
       SET status = $2, refunded_amount = $3, transaction_ref = $4,
           failure_reason = $5, refunds = $6, updated_at = $7
       WHERE id = $1
       RETURNING *`,
      [
        id,
        merged.status,
        merged.refundedAmount,
        merged.transactionRef,
        merged.failureReason,
        JSON.stringify(merged.refunds || []),
        merged.updatedAt,
      ]
    );
    return PostgresPaymentRepository.mapRow(result.rows[0]);
  }

  async close() {
    await this.pool.end();
  }
}

function createPaymentRepository({ databaseUrl } = {}) {
  if (databaseUrl && process.env.NODE_ENV !== 'test' && process.env.USE_IN_MEMORY !== 'true') {
    return new PostgresPaymentRepository(databaseUrl);
  }
  return new InMemoryPaymentRepository();
}

module.exports = {
  InMemoryPaymentRepository,
  PostgresPaymentRepository,
  createPaymentRepository,
};
