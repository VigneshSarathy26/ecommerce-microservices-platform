const { createHmac, randomUUID, timingSafeEqual } = require('node:crypto');

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(input) {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

function parseDurationToSeconds(duration, defaultSeconds) {
  if (typeof duration === 'number' && Number.isFinite(duration)) {
    return duration;
  }
  if (typeof duration !== 'string') return defaultSeconds;
  const match = duration.trim().match(/^(\d+)([smhd])?$/i);
  if (!match) return defaultSeconds;
  const value = Number(match[1]);
  const unit = (match[2] || 's').toLowerCase();
  const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
  return value * (multipliers[unit] || 1);
}

class TokenService {
  constructor({
    secret = process.env.JWT_SECRET || 'change-me-in-production-use-vault',
    accessExpiresIn = process.env.JWT_EXPIRES_IN || '1h',
    refreshExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  } = {}) {
    this.secret = secret;
    this.accessTtlSeconds = parseDurationToSeconds(accessExpiresIn, 3600);
    this.refreshTtlSeconds = parseDurationToSeconds(refreshExpiresIn, 7 * 86400);
  }

  sign(payload, ttlSeconds) {
    const header = { alg: 'HS256', typ: 'JWT' };
    const now = Math.floor(Date.now() / 1000);
    const fullPayload = {
      ...payload,
      iat: now,
      exp: now + ttlSeconds,
      jti: payload.jti || randomUUID(),
    };

    const headerEncoded = base64UrlEncode(JSON.stringify(header));
    const payloadEncoded = base64UrlEncode(JSON.stringify(fullPayload));
    const signingInput = `${headerEncoded}.${payloadEncoded}`;
    const signature = createHmac('sha256', this.secret).update(signingInput).digest();
    const signatureEncoded = base64UrlEncode(signature);

    return {
      token: `${signingInput}.${signatureEncoded}`,
      payload: fullPayload,
    };
  }

  signAccessToken(user) {
    const { token, payload } = this.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        type: 'access',
      },
      this.accessTtlSeconds
    );
    return { token, expiresIn: this.accessTtlSeconds, payload };
  }

  signRefreshToken(user) {
    const tokenId = randomUUID();
    const { token, payload } = this.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        type: 'refresh',
        jti: tokenId,
      },
      this.refreshTtlSeconds
    );
    return {
      token,
      tokenId,
      expiresAt: new Date(payload.exp * 1000).toISOString(),
      payload,
    };
  }

  verify(token) {
    if (!token || typeof token !== 'string') {
      throw new Error('Invalid token format');
    }
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Malformed JWT');
    }

    const [headerB64, payloadB64, signatureB64] = parts;
    const signingInput = `${headerB64}.${payloadB64}`;
    const expectedSig = base64UrlEncode(
      createHmac('sha256', this.secret).update(signingInput).digest()
    );

    const sigBuf = Buffer.from(signatureB64, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
      throw new Error('Invalid token signature');
    }

    let header;
    let payload;
    try {
      header = JSON.parse(base64UrlDecode(headerB64));
      payload = JSON.parse(base64UrlDecode(payloadB64));
    } catch {
      throw new Error('Invalid token payload');
    }

    if (header.alg !== 'HS256') {
      throw new Error('Unsupported token algorithm');
    }

    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || payload.exp <= now) {
      throw new Error('Token has expired');
    }

    return payload;
  }
}

module.exports = {
  TokenService,
  parseDurationToSeconds,
};
