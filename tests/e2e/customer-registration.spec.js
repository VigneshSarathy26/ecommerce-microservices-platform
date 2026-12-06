// @ts-check
const { test, expect } = require('@playwright/test');
const users = require('../test-data/users.json');

test.describe('Customer Registration & Authentication', () => {
  test('should register a new customer and obtain a JWT token', async ({ request }) => {
    const uniqueEmail = `e2e.${Date.now()}@example.com`;
    const sampleUser = users[0];

    const registerRes = await request.post('/api/auth/register', {
      data: {
        email: uniqueEmail,
        password: sampleUser.password,
        firstName: sampleUser.first_name,
        lastName: sampleUser.last_name,
      },
    });
    expect(registerRes.status()).toBe(201);

    const loginRes = await request.post('/api/auth/login', {
      data: {
        email: uniqueEmail,
        password: sampleUser.password,
      },
    });
    expect(loginRes.status()).toBe(200);
    const loginBody = await loginRes.json();
    expect(loginBody.token || loginBody.accessToken || loginBody.access_token).toBeTruthy();
  });

  test('should reject invalid credentials', async ({ request }) => {
    const loginRes = await request.post('/api/auth/login', {
      data: {
        email: 'nonexistent@example.com',
        password: 'WrongPassword123',
      },
    });
    expect([400, 401]).toContain(loginRes.status());
  });
});
