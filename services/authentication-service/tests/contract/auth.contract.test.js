const request = require('supertest');
const { createApp } = require('../../src/app');

describe('Authentication Service API Contract Tests', () => {
  const app = createApp({ tokenConfig: { secret: 'contract-secret' } });

  test('register/login/verify response schema matches gateway expectations', async () => {
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send({ email: 'contract@example.com', password: 'Password123!', name: 'Contract' });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body).toEqual(
      expect.objectContaining({
        user: expect.objectContaining({
          id: expect.any(String),
          email: 'contract@example.com',
          role: 'customer',
          createdAt: expect.any(String),
        }),
        accessToken: expect.any(String),
        refreshToken: expect.any(String),
        tokenType: 'Bearer',
        expiresIn: expect.any(Number),
      })
    );

    const verifyRes = await request(app)
      .get('/api/auth/verify')
      .set('Authorization', `Bearer ${registerRes.body.accessToken}`);

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body).toEqual(
      expect.objectContaining({
        valid: true,
        user: expect.objectContaining({
          id: registerRes.body.user.id,
          email: 'contract@example.com',
          role: 'customer',
        }),
        claims: expect.objectContaining({
          sub: registerRes.body.user.id,
          exp: expect.any(Number),
          iat: expect.any(Number),
        }),
      })
    );
  });
});
