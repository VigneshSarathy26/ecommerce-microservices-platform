// @ts-check
const { test, expect } = require('@playwright/test');
const products = require('../test-data/products.json');

test.describe('E2E Scenario 2: Payment Failure & Compensating Release', () => {
  test('should release reserved inventory idempotently when payment fails', async ({ request }) => {
    const item = products[2];
    const orderId = `ord-fail-${Date.now()}`;

    const beforeInv = await (await request.get(`/api/inventory/${item.sku}`)).json();

    const reserveRes = await request.post('/api/inventory/reserve', {
      data: { order_id: orderId, sku: item.sku, quantity: 2 },
    });
    expect([200, 201]).toContain(reserveRes.status());

    // Simulate payment failure
    const payRes = await request.post('/api/payments', {
      data: { orderId, amount: item.price * 2, method: 'CARD', simulateFailure: true },
    });
    expect([201, 402]).toContain(payRes.status());

    // Compensating inventory release (send twice to verify idempotency)
    for (let i = 0; i < 2; i++) {
      const releaseRes = await request.post('/api/inventory/release', {
        data: { order_id: orderId, sku: item.sku, reason: 'PaymentFailed' },
      });
      expect(releaseRes.status()).toBe(200);
    }

    const afterInv = await (await request.get(`/api/inventory/${item.sku}`)).json();
    expect(afterInv.available_quantity).toBe(beforeInv.available_quantity);

    // Notify customer about failure
    const notifyRes = await request.post('/api/notifications/events', {
      data: {
        event_id: `evt-pay-fail-${orderId}`,
        event_type: 'PaymentFailed',
        user_id: 'e2e-buyer',
        recipient: 'buyer@example.com',
        payload: { order_id: orderId },
      },
    });
    expect([200, 202]).toContain(notifyRes.status());
  });
});
