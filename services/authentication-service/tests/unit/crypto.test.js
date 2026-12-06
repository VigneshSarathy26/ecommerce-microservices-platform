const { hashPassword, verifyPassword } = require('../../src/services/passwordService');
const { TokenService } = require('../../src/services/tokenService');

describe('PasswordService & TokenService', () => {
  test('hashes password with random salt and verifies correctly', () => {
    const hash1 = hashPassword('Str0ngP@ssword!');
    const hash2 = hashPassword('Str0ngP@ssword!');

    expect(hash1).not.toEqual(hash2);
    expect(hash1.split(':')).toHaveLength(2);
    expect(verifyPassword('Str0ngP@ssword!', hash1)).toBe(true);
    expect(verifyPassword('WrongPassword', hash1)).toBe(false);
  });

  test('signs and verifies access JWT tokens', () => {
    const tokenService = new TokenService({ secret: 'unit-test-secret', accessExpiresIn: '1h' });
    const { token } = tokenService.signAccessToken({
      id: 'user-1',
      email: 'alice@example.com',
      role: 'customer',
    });

    const decoded = tokenService.verify(token);
    expect(decoded.sub).toBe('user-1');
    expect(decoded.email).toBe('alice@example.com');
    expect(decoded.role).toBe('customer');
    expect(decoded.type).toBe('access');
  });

  test('rejects tampered or expired JWT tokens', () => {
    const tokenService = new TokenService({ secret: 'unit-test-secret', accessExpiresIn: '1h' });
    const { token } = tokenService.signAccessToken({
      id: 'user-1',
      email: 'alice@example.com',
      role: 'customer',
    });

    const parts = token.split('.');
    const tampered = `${parts[0]}.${parts[1]}.invalid_signature`;
    expect(() => tokenService.verify(tampered)).toThrow('Invalid token signature');

    const expiredService = new TokenService({ secret: 'unit-test-secret', accessExpiresIn: 0 });
    const expired = expiredService.signAccessToken({ id: 'u1', email: 'a@b.com', role: 'customer' });
    expect(() => expiredService.verify(expired.token)).toThrow('Token has expired');
  });
});
