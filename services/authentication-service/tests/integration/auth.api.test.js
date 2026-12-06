const request = require('supertest');
const { createApp } = require('../../src/app');

describe('Authentication Service API Integration Tests', () => {
  let app;

  beforeEach(() => {
    app = createApp({ tokenConfig: { secret: 'integration-secret' } });
  });

  test('GET /health, /ready, /metrics respond cleanly', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.service).toBe('authentication-service');

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);
    expect(ready.body.status).toBe('ready');

    const metrics = await request(app).get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('http_requests_total');
  });

  test('POST /api/auth/register validates input and creates user', async () => {
    const invalid = await request(app)
      .post('/api/auth/register')
      .send({ email: 'not-an-email', password: '123' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('VALIDATION_ERROR');

    const created = await request(app)
      .post('/api/auth/register')
      .send({ email: 'dev@example.com', password: 'Password123!', name: 'Dev User' });
    expect(created.status).toBe(201);
    expect(created.body.user.email).toBe('dev@example.com');
    expect(created.body.accessToken).toBeDefined();
    expect(created.body.refreshToken).toBeDefined();
  });

  test('POST /api/auth/login and /api/auth/verify authenticate user', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ email: 'jane@example.com', password: 'Password123!' });

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'jane@example.com', password: 'Password123!' });
    expect(login.status).toBe(200);

    const verify = await request(app)
      .post('/api/auth/verify')
      .set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(verify.status).toBe(200);
    expect(verify.body.valid).toBe(true);
    expect(verify.body.user.email).toBe('jane@example.com');
  });

  test('POST /api/auth/refresh rotates tokens', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ email: 'ref@example.com', password: 'Password123!' });

    const refresh = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: reg.body.refreshToken });
    expect(refresh.status).toBe(200);
    expect(refresh.body.accessToken).toBeTruthy();
    expect(refresh.body.refreshToken).not.toBe(reg.body.refreshToken);
  });
});
