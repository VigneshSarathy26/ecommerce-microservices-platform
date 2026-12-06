class InMemoryAuthRepository {
  constructor() {
    this.users = new Map();
    this.emailIndex = new Map();
    this.refreshTokens = new Map();
  }

  async init() {
    return true;
  }

  async ping() {
    return true;
  }

  async findUserByEmail(email) {
    const normalized = String(email).trim().toLowerCase();
    const id = this.emailIndex.get(normalized);
    if (!id) return null;
    const user = this.users.get(id);
    return user ? { ...user } : null;
  }

  async findUserById(id) {
    const user = this.users.get(id);
    return user ? { ...user } : null;
  }

  async createUser(user) {
    const normalized = String(user.email).trim().toLowerCase();
    if (this.emailIndex.has(normalized)) {
      const err = new Error('Email already exists');
      err.code = '23505';
      throw err;
    }
    const stored = { ...user, email: normalized };
    this.users.set(stored.id, stored);
    this.emailIndex.set(normalized, stored.id);
    return { ...stored };
  }

  async saveRefreshToken({ tokenId, userId, expiresAt }) {
    this.refreshTokens.set(tokenId, {
      tokenId,
      userId,
      expiresAt,
      revoked: false,
      createdAt: new Date().toISOString(),
    });
  }

  async findRefreshToken(tokenId) {
    const record = this.refreshTokens.get(tokenId);
    return record ? { ...record } : null;
  }

  async revokeRefreshToken(tokenId) {
    const record = this.refreshTokens.get(tokenId);
    if (record) {
      record.revoked = true;
      record.revokedAt = new Date().toISOString();
    }
  }

  async close() {
    this.users.clear();
    this.emailIndex.clear();
    this.refreshTokens.clear();
  }
}

class PostgresAuthRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS auth_users (
        id UUID PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name VARCHAR(255),
        role VARCHAR(50) NOT NULL DEFAULT 'customer',
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        token_id UUID PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL,
        revoked BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        revoked_at TIMESTAMPTZ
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
      passwordHash: row.password_hash,
      name: row.name,
      role: row.role,
      isActive: row.is_active,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
    };
  }

  async findUserByEmail(email) {
    const normalized = String(email).trim().toLowerCase();
    const result = await this.pool.query('SELECT * FROM auth_users WHERE email = $1 LIMIT 1', [normalized]);
    return this._mapUser(result.rows[0]);
  }

  async findUserById(id) {
    const result = await this.pool.query('SELECT * FROM auth_users WHERE id = $1 LIMIT 1', [id]);
    return this._mapUser(result.rows[0]);
  }

  async createUser(user) {
    const result = await this.pool.query(
      `INSERT INTO auth_users (id, email, password_hash, name, role, is_active, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        user.id,
        String(user.email).trim().toLowerCase(),
        user.passwordHash,
        user.name,
        user.role,
        user.isActive,
        user.createdAt,
        user.updatedAt,
      ]
    );
    return this._mapUser(result.rows[0]);
  }

  async saveRefreshToken({ tokenId, userId, expiresAt }) {
    await this.pool.query(
      `INSERT INTO refresh_tokens (token_id, user_id, expires_at, revoked)
       VALUES ($1, $2, $3, FALSE)`,
      [tokenId, userId, expiresAt]
    );
  }

  async findRefreshToken(tokenId) {
    const result = await this.pool.query('SELECT * FROM refresh_tokens WHERE token_id = $1 LIMIT 1', [tokenId]);
    const row = result.rows[0];
    if (!row) return null;
    return {
      tokenId: row.token_id,
      userId: row.user_id,
      expiresAt: row.expires_at instanceof Date ? row.expires_at.toISOString() : row.expires_at,
      revoked: row.revoked,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    };
  }

  async revokeRefreshToken(tokenId) {
    await this.pool.query(
      'UPDATE refresh_tokens SET revoked = TRUE, revoked_at = NOW() WHERE token_id = $1',
      [tokenId]
    );
  }

  async close() {
    await this.pool.end();
  }
}

module.exports = {
  InMemoryAuthRepository,
  PostgresAuthRepository,
};
