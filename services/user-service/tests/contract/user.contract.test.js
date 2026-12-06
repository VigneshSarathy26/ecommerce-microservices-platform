const request = require('supertest');
const { createApp } = require('../../src/app');

describe('User Service Contract Tests', () => {
  const app = createApp();

  test('user profile and address schemas match contract', async () => {
    const userRes = await request(app).post('/api/users').send({
      email: 'contract.user@example.com',
      firstName: 'Contract',
      lastName: 'User',
    });
    expect(userRes.status).toBe(201);
    expect(userRes.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        email: 'contract.user@example.com',
        firstName: 'Contract',
        lastName: 'User',
        status: 'active',
        addresses: [],
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      })
    );

    const addrRes = await request(app).post(`/api/users/${userRes.body.id}/addresses`).send({
      street: '1 Main St',
      city: 'Austin',
      state: 'TX',
      postalCode: '78701',
      country: 'US',
    });
    expect(addrRes.status).toBe(201);
    expect(addrRes.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        userId: userRes.body.id,
        street: '1 Main St',
        city: 'Austin',
        postalCode: '78701',
        country: 'US',
        isDefault: true,
      })
    );
  });
});
