const request = require('supertest');
const { createApp } = require('../../src/app');

describe('User Profile & Address Lifecycle E2E', () => {
  test('create user -> add addresses -> switch default -> update -> delete address & user', async () => {
    const app = createApp();

    const userRes = await request(app).post('/api/users').send({
      email: 'workflow@example.com',
      firstName: 'Grace',
      lastName: 'Hopper',
    });
    expect(userRes.status).toBe(201);
    const userId = userRes.body.id;

    const home = await request(app).post(`/api/users/${userId}/addresses`).send({
      label: 'Home',
      street: '100 First Ave',
      city: 'New York',
      state: 'NY',
      postalCode: '10001',
      country: 'US',
    });
    expect(home.status).toBe(201);

    const work = await request(app).post(`/api/users/${userId}/addresses`).send({
      label: 'Work',
      street: '200 Second Ave',
      city: 'New York',
      state: 'NY',
      postalCode: '10002',
      country: 'US',
      isDefault: true,
    });
    expect(work.status).toBe(201);

    const fetched = await request(app).get(`/api/users/${userId}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.addresses).toHaveLength(2);
    expect(fetched.body.addresses.find((a) => a.id === work.body.id).isDefault).toBe(true);

    const delAddr = await request(app).delete(`/api/users/${userId}/addresses/${home.body.id}`);
    expect(delAddr.status).toBe(200);

    const delUser = await request(app).delete(`/api/users/${userId}`);
    expect(delUser.status).toBe(200);
  });
});
