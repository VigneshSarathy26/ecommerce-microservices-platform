class InMemoryPricingRepository {
  constructor() {
    this.rules = new Map();
  }

  async ensureSchema() {
    return true;
  }

  async isReady() {
    return true;
  }

  async createRule(rule) {
    const copy = structuredClone(rule);
    this.rules.set(copy.id, copy);
    return structuredClone(copy);
  }

  async findRuleById(id) {
    const rule = this.rules.get(id);
    return rule ? structuredClone(rule) : null;
  }

  async findAllRules({ ruleType, isActive, region } = {}) {
    let results = Array.from(this.rules.values());
    if (ruleType) {
      results = results.filter((r) => r.ruleType === String(ruleType).toUpperCase());
    }
    if (isActive !== undefined) {
      const activeFlag = isActive === true || isActive === 'true';
      results = results.filter((r) => r.isActive === activeFlag);
    }
    if (region) {
      const normRegion = String(region).toUpperCase();
      results = results.filter((r) => r.region === null || r.region === normRegion);
    }
    results.sort((a, b) => a.priority - b.priority);
    return results.map((r) => structuredClone(r));
  }

  async updateRule(id, updates) {
    const existing = this.rules.get(id);
    if (!existing) return null;
    const updated = {
      ...existing,
      ...updates,
      updatedAt: updates.updatedAt || new Date().toISOString(),
    };
    this.rules.set(id, updated);
    return structuredClone(updated);
  }

  async deleteRule(id) {
    return this.rules.delete(id);
  }

  async clear() {
    this.rules.clear();
  }

  async close() {
    return true;
  }
}

class PostgresPricingRepository {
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
      CREATE TABLE IF NOT EXISTS pricing_rules (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        rule_type VARCHAR(16) NOT NULL,
        calculation_type VARCHAR(16) NOT NULL,
        value NUMERIC(12, 2) NOT NULL,
        scope VARCHAR(16) NOT NULL DEFAULT 'GLOBAL',
        target_id TEXT,
        region VARCHAR(16),
        min_order_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
        free_shipping_threshold NUMERIC(12, 2),
        priority INTEGER NOT NULL DEFAULT 10,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_pricing_rules_type ON pricing_rules (rule_type, is_active);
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
      name: row.name,
      ruleType: row.rule_type,
      calculationType: row.calculation_type,
      value: Number(row.value),
      scope: row.scope,
      targetId: row.target_id,
      region: row.region,
      minOrderAmount: Number(row.min_order_amount),
      freeShippingThreshold:
        row.free_shipping_threshold !== null ? Number(row.free_shipping_threshold) : null,
      priority: Number(row.priority),
      isActive: Boolean(row.is_active),
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    };
  }

  async createRule(rule) {
    await this.ensureSchema();
    const result = await this.pool.query(
      `INSERT INTO pricing_rules (
        id, name, rule_type, calculation_type, value, scope, target_id,
        region, min_order_amount, free_shipping_threshold, priority,
        is_active, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *`,
      [
        rule.id,
        rule.name,
        rule.ruleType,
        rule.calculationType,
        rule.value,
        rule.scope,
        rule.targetId,
        rule.region,
        rule.minOrderAmount,
        rule.freeShippingThreshold,
        rule.priority,
        rule.isActive,
        rule.createdAt,
        rule.updatedAt,
      ]
    );
    return PostgresPricingRepository.mapRow(result.rows[0]);
  }

  async findRuleById(id) {
    await this.ensureSchema();
    const result = await this.pool.query('SELECT * FROM pricing_rules WHERE id = $1', [id]);
    return PostgresPricingRepository.mapRow(result.rows[0]);
  }

  async findAllRules({ ruleType, isActive, region } = {}) {
    await this.ensureSchema();
    const clauses = [];
    const params = [];
    if (ruleType) {
      params.push(String(ruleType).toUpperCase());
      clauses.push(`rule_type = $${params.length}`);
    }
    if (isActive !== undefined) {
      params.push(isActive === true || isActive === 'true');
      clauses.push(`is_active = $${params.length}`);
    }
    if (region) {
      params.push(String(region).toUpperCase());
      clauses.push(`(region IS NULL OR region = $${params.length})`);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const result = await this.pool.query(
      `SELECT * FROM pricing_rules ${where} ORDER BY priority ASC`,
      params
    );
    return result.rows.map(PostgresPricingRepository.mapRow);
  }

  async updateRule(id, updates) {
    await this.ensureSchema();
    const existing = await this.findRuleById(id);
    if (!existing) return null;
    const merged = {
      ...existing,
      ...updates,
      updatedAt: updates.updatedAt || new Date().toISOString(),
    };
    const result = await this.pool.query(
      `UPDATE pricing_rules
       SET name = $2, value = $3, min_order_amount = $4,
           free_shipping_threshold = $5, priority = $6, is_active = $7, updated_at = $8
       WHERE id = $1
       RETURNING *`,
      [
        id,
        merged.name,
        merged.value,
        merged.minOrderAmount,
        merged.freeShippingThreshold,
        merged.priority,
        merged.isActive,
        merged.updatedAt,
      ]
    );
    return PostgresPricingRepository.mapRow(result.rows[0]);
  }

  async deleteRule(id) {
    await this.ensureSchema();
    const result = await this.pool.query('DELETE FROM pricing_rules WHERE id = $1', [id]);
    return result.rowCount > 0;
  }

  async close() {
    await this.pool.end();
  }
}

function createPricingRepository({ databaseUrl } = {}) {
  if (databaseUrl && process.env.NODE_ENV !== 'test' && process.env.USE_IN_MEMORY !== 'true') {
    return new PostgresPricingRepository(databaseUrl);
  }
  return new InMemoryPricingRepository();
}

module.exports = {
  InMemoryPricingRepository,
  PostgresPricingRepository,
  createPricingRepository,
};
