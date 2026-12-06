const request = require('supertest');
const { createApp } = require('../../src/app');

describe('API Gateway Contract Tests', () => {
  test('error responses and rate-limit headers adhere to platform contract', async () => {
    const app = createApp({
      jwtConfig: { secret: 'contract-secret' },
      rateLimitConfig: { windowMs: 60_000, maxRequests: 5 },
    });

    const unauth = await request(app).post('/api/products').send({ name: 'Test' });
    expect(unauth.status).toBe(401);
    expect(unauth.headers['x-ratelimit-limit']).toBe('5');
    expect(unauth.headers['x-ratelimit-remaining']).toBe('4');
    expect(unauth.body).toEqual({
      error: {
        code: 'UNAUTHORIZED',
        message: expect.any(String),
      },
    });
  });
});
