const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryWishlistRepository } = require('../../src/repositories/wishlist.repository');

describe('Wishlist Service API Integration', () => {
  let app;

  beforeEach(() => {
    app = createApp({
      wishlistRepository: new InMemoryWishlistRepository(),
    });
  });

  test('POST /api/wishlist/items adds item and GET /api/wishlist/:userId returns it', async () => {
    const addRes = await request(app).post('/api/wishlist/items').send({
      userId: 'usr-10',
      productId: 'sku-100',
      title: 'Mechanical Keyboard',
      price: 129,
    });

    expect(addRes.status).toBe(201);
    expect(addRes.body.wishlist.items).toHaveLength(1);

    const getRes = await request(app).get('/api/wishlist/usr-10');
    expect(getRes.status).toBe(200);
    expect(getRes.body.wishlist.items[0].productId).toBe('sku-100');
  });

  test('DELETE /api/wishlist/items removes item from wishlist', async () => {
    await request(app).post('/api/wishlist/items').send({
      userId: 'usr-11',
      productId: 'sku-200',
    });

    const delRes = await request(app)
      .delete('/api/wishlist/items')
      .send({ userId: 'usr-11', productId: 'sku-200' });

    expect(delRes.status).toBe(200);
    expect(delRes.body.wishlist.items).toHaveLength(0);
  });

  test('health, ready, and metrics endpoints respond properly', async () => {
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);

    const metrics = await request(app).get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('wishlist_items_added_total');
  });
});
