// @ts-check
const { test, expect } = require('@playwright/test');
const products = require('../test-data/products.json');

test.describe('Product Search & Catalog Filtering', () => {
  test('should search products by keyword', async ({ request }) => {
    const res = await request.get('/api/search', {
      params: { q: 'Laptop' },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.total).toBeGreaterThanOrEqual(1);
    const names = (body.results || []).map((p) => p.name);
    expect(names.some((n) => n.includes('Laptop'))).toBeTruthy();
  });

  test('should list products and verify seeded SKU availability', async ({ request }) => {
    const productRes = await request.get('/api/products');
    expect(productRes.status()).toBe(200);

    const invRes = await request.get(`/api/inventory/${products[0].sku}`);
    expect(invRes.status()).toBe(200);
    const inv = await invRes.json();
    expect(inv.available_quantity).toBeGreaterThan(0);
  });
});
