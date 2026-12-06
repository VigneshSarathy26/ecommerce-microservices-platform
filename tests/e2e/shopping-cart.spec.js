// @ts-check
const { test, expect } = require('@playwright/test');
const products = require('../test-data/products.json');

test.describe('Shopping Cart Lifecycle', () => {
  test('should add, retrieve, and remove items from cart', async ({ request }) => {
    const userId = `cart-user-${Date.now()}`;
    const item = products[1];

    const addRes = await request.post('/api/cart/items', {
      data: {
        userId,
        productId: item.id,
        sku: item.sku,
        name: item.name,
        price: item.price,
        quantity: 2,
      },
    });
    expect(addRes.status()).toBe(201);

    const getRes = await request.get(`/api/cart/${userId}`);
    expect(getRes.status()).toBe(200);
    const cart = await getRes.json();
    expect(JSON.stringify(cart)).toContain(item.sku);

    const clearRes = await request.delete(`/api/cart/${userId}`);
    expect([200, 204]).toContain(clearRes.status());
  });
});
