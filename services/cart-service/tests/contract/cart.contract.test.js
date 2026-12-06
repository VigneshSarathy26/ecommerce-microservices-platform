const request = require('supertest');
const { createApp } = require('../../src/app');

describe('Cart Service Contract Tests', () => {
  const app = createApp();

  test('cart payload matches expected consumer contract', async () => {
    const res = await request(app)
      .post('/api/cart/items')
      .set('x-user-id', 'contract-user')
      .send({
        productId: 'p-101',
        sku: 'SKU-101',
        name: 'USB-C Hub',
        price: 35.5,
        quantity: 2,
      });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(
      expect.objectContaining({
        userId: 'contract-user',
        itemCount: 2,
        uniqueItemCount: 1,
        subtotal: 71,
        tax: 0,
        total: 71,
        currency: 'USD',
        updatedAt: expect.any(String),
        items: [
          expect.objectContaining({
            productId: 'p-101',
            sku: 'SKU-101',
            name: 'USB-C Hub',
            unitPrice: 35.5,
            quantity: 2,
            lineTotal: 71,
          }),
        ],
      })
    );
  });
});
