// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('E2E Scenario 3: Return and Refund Workflow', () => {
  test('should initiate return, schedule pickup, and issue refund notification', async ({ request }) => {
    const orderId = `ord-ret-${Date.now()}`;

    const returnRes = await request.post('/api/returns', {
      data: {
        orderId,
        userId: 'user-e2e-1',
        reason: 'Defective item on arrival',
        amount: 249.99,
      },
    });
    expect([200, 201]).toContain(returnRes.status());

    // Schedule return pickup shipment
    const shipRes = await request.post('/api/shipping', {
      data: {
        order_id: orderId,
        user_id: 'user-e2e-1',
        carrier: 'UPS',
        address: {
          street: '200 Pine St',
          city: 'Seattle',
          state: 'WA',
          postal_code: '98101',
          country: 'US',
        },
      },
    });
    expect(shipRes.status()).toBe(201);

    // Send refund confirmation notification
    const notifyRes = await request.post('/api/notifications/events', {
      data: {
        event_id: `evt-refund-${orderId}`,
        event_type: 'RefundCompleted',
        user_id: 'user-e2e-1',
        recipient: 'alice.customer@example.com',
        payload: { order_id: orderId },
      },
    });
    expect([200, 202]).toContain(notifyRes.status());
  });
});
