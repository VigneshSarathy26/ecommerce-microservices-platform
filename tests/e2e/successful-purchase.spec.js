// @ts-check
const { test, expect } = require('@playwright/test');
const products = require('../test-data/products.json');
const coupons = require('../test-data/coupons.json');

test.describe('E2E Scenario 1: Successful Purchase (Happy Path)', () => {
  test('should complete registration, cart, coupon, inventory reservation, payment, and shipping', async ({ request }) => {
    const email = `buyer.${Date.now()}@example.com`;
    const regRes = await request.post('/api/auth/register', {
      data: { email, password: 'Test@12345', firstName: 'Happy', lastName: 'Buyer' },
    });
    expect(regRes.status()).toBe(201);

    const loginRes = await request.post('/api/auth/login', {
      data: { email, password: 'Test@12345' },
    });
    expect(loginRes.status()).toBe(200);
    const { token, accessToken } = await loginRes.json();
    const authHeader = { Authorization: `Bearer ${token || accessToken}` };

    const item = products[0];
    const orderId = `ord-e2e-${Date.now()}`;

    // Validate coupon
    const couponRes = await request.post('/api/coupons/validate', {
      headers: authHeader,
      data: { code: coupons[0].code, orderAmount: item.price },
    });
    expect([200, 201]).toContain(couponRes.status());

    // Reserve inventory
    const reserveRes = await request.post('/api/inventory/reserve', {
      headers: authHeader,
      data: { order_id: orderId, sku: item.sku, quantity: 1 },
    });
    expect([200, 201]).toContain(reserveRes.status());

    // Create order
    const orderRes = await request.post('/api/orders', {
      headers: authHeader,
      data: {
        orderId,
        items: [{ productId: item.id, sku: item.sku, quantity: 1, price: item.price }],
        totalAmount: item.price,
      },
    });
    expect(orderRes.status()).toBe(201);

    // Process payment
    const payRes = await request.post('/api/payments', {
      headers: authHeader,
      data: { orderId, amount: item.price, method: 'CARD', simulateSuccess: true },
    });
    expect(payRes.status()).toBe(201);

    // Create shipment & verify tracking
    const shipRes = await request.post('/api/shipping', {
      headers: authHeader,
      data: {
        order_id: orderId,
        user_id: email,
        carrier: 'FedEx',
        address: {
          street: '100 Market St',
          city: 'San Francisco',
          state: 'CA',
          postal_code: '94105',
          country: 'US',
        },
      },
    });
    expect(shipRes.status()).toBe(201);
    const shipment = await shipRes.json();
    expect(shipment.tracking_number).toBeTruthy();
  });
});
