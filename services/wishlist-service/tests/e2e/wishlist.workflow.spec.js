const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryWishlistRepository } = require('../../src/repositories/wishlist.repository');

describe('Wishlist Service E2E Workflow', () => {
  test('add multiple items, remove one, clear remaining wishlist', async () => {
    const app = createApp({
      wishlistRepository: new InMemoryWishlistRepository(),
    });

    await request(app).post('/api/wishlist/items').send({
      userId: 'e2e-usr',
      productId: 'p1',
      price: 10,
    });
    await request(app).post('/api/wishlist/items').send({
      userId: 'e2e-usr',
      productId: 'p2',
      price: 20,
    });

    const afterRemove = await request(app)
      .delete('/api/wishlist/items')
      .send({ userId: 'e2e-usr', productId: 'p1' });
    expect(afterRemove.status).toBe(200);
    expect(afterRemove.body.wishlist.items).toHaveLength(1);

    const cleared = await request(app).delete('/api/wishlist/e2e-usr');
    expect(cleared.status).toBe(200);
    expect(cleared.body.wishlist.items).toHaveLength(0);
  });
});
