const { createHmac, timingSafeEqual } = require('node:crypto');

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(input) {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

class JwtService {
  constructor({ secret = process.env.JWT_SECRET || 'change-me-in-production-use-vault' } = {}) {
    this.secret = secret;
  }

  sign(payload, ttlSeconds = 3600) {
    const header = { alg: 'HS256', typ: 'JWT' };
    const now = Math.floor(Date.now() / 1000);
    const fullPayload = {
      ...payload,
      iat: now,
      exp: now + ttlSeconds,
    };

    const headerB64 = base64UrlEncode(JSON.stringify(header));
    const payloadB64 = base64UrlEncode(JSON.stringify(fullPayload));
    const signingInput = `${headerB64}.${payloadB64}`;
    const sig = base64UrlEncode(
      createHmac('sha256', this.secret).update(signingInput).digest()
    );
    return `${signingInput}.${sig}`;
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

module.exports = { JwtService };
