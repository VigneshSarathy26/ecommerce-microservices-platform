const request = require('supertest');
const { createApp } = require('../../src/app');

describe('User Service API Integration Tests', () => {
  let app;

  beforeEach(() => {
    app = createApp();
  });

  test('health, ready, and metrics endpoints work', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body.service).toBe('user-service');

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);
    expect(ready.body.status).toBe('ready');

    const metrics = await request(app).get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('http_requests_total');
  });

  test('CRUD /api/users and validation', async () => {
    const invalid = await request(app).post('/api/users').send({ email: 'bad' });
    expect(invalid.status).toBe(400);

    const createRes = await request(app).post('/api/users').send({
      email: 'sam@example.com',
      firstName: 'Sam',
      lastName: 'Smith',
    });
    expect(createRes.status).toBe(201);
    const userId = createRes.body.id;

    const listRes = await request(app).get('/api/users?search=sam');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);

    const updateRes = await request(app).put(`/api/users/${userId}`).send({ phone: '1234567890' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.phone).toBe('1234567890');

    const delRes = await request(app).delete(`/api/users/${userId}`);
    expect(delRes.status).toBe(200);
  });
});
