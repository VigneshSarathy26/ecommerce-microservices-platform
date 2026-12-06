const request = require('supertest');
const { createApp } = require('../../src/app');

describe('Authentication Full Lifecycle E2E Workflow', () => {
  test('register -> login -> verify -> refresh -> logout -> refresh rejected', async () => {
    const app = createApp({ tokenConfig: { secret: 'e2e-secret' } });

    const reg = await request(app)
      .post('/api/auth/register')
      .send({ email: 'e2e@example.com', password: 'StrongPassword1!', name: 'E2E User' });
    expect(reg.status).toBe(201);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'e2e@example.com', password: 'StrongPassword1!' });
    expect(login.status).toBe(200);

    const verify = await request(app)
      .post('/api/auth/verify')
      .send({ token: login.body.accessToken });
    expect(verify.status).toBe(200);
    expect(verify.body.valid).toBe(true);

    const refreshed = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: login.body.refreshToken });
    expect(refreshed.status).toBe(200);

    const logout = await request(app)
      .post('/api/auth/logout')
      .send({ refreshToken: refreshed.body.refreshToken });
    expect(logout.status).toBe(200);
    expect(logout.body.loggedOut).toBe(true);

    const reuseAfterLogout = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: refreshed.body.refreshToken });
    expect(reuseAfterLogout.status).toBe(401);
  });
});
