const { InMemoryAuthRepository } = require('../../src/repositories/authRepository');
const { TokenService } = require('../../src/services/tokenService');
const { AuthService } = require('../../src/services/authService');

describe('AuthService unit tests', () => {
  let authService;

  beforeEach(() => {
    const repository = new InMemoryAuthRepository();
    const tokenService = new TokenService({ secret: 'test-secret' });
    authService = new AuthService({ repository, tokenService });
  });

  test('registers user and prevents duplicate emails', async () => {
    const res = await authService.register({
      email: 'Alice@Example.com',
      password: 'Password123!',
      name: 'Alice',
    });

    expect(res.user.email).toBe('alice@example.com');
    expect(res.user.passwordHash).toBeUndefined();
    expect(res.accessToken).toBeDefined();
    expect(res.refreshToken).toBeDefined();

    await expect(
      authService.register({ email: 'alice@example.com', password: 'Password123!' })
    ).rejects.toMatchObject({ statusCode: 409, code: 'EMAIL_ALREADY_EXISTS' });
  });

  test('authenticates valid credentials and rejects wrong password', async () => {
    await authService.register({
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const loginRes = await authService.login({
      email: 'bob@example.com',
      password: 'Password123!',
    });
    expect(loginRes.user.email).toBe('bob@example.com');
    expect(loginRes.accessToken).toBeTruthy();

    await expect(
      authService.login({ email: 'bob@example.com', password: 'WrongPassword' })
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
  });

  test('rotates refresh token and rejects reuse of revoked token', async () => {
    const registered = await authService.register({
      email: 'carol@example.com',
      password: 'Password123!',
    });

    const refreshed = await authService.refresh({ refreshToken: registered.refreshToken });
    expect(refreshed.accessToken).toBeTruthy();
    expect(refreshed.refreshToken).not.toBe(registered.refreshToken);

    await expect(
      authService.refresh({ refreshToken: registered.refreshToken })
    ).rejects.toMatchObject({ statusCode: 401, code: 'REFRESH_TOKEN_REVOKED' });
  });
});
