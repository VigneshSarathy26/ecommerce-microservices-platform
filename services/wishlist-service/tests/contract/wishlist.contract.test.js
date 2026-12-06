const request = require('supertest');
const { createApp } = require('../../src/app');
const { InMemoryWishlistRepository } = require('../../src/repositories/wishlist.repository');

describe('Wishlist Service Contract Tests', () => {
  test('wishlist document matches expected API contract', async () => {
    const app = createApp({
      wishlistRepository: new InMemoryWishlistRepository(),
    });

    const res = await request(app).post('/api/wishlist/items').send({
      userId: 'contract-usr',
      productId: 'prod-contract',
      title: 'Desk Lamp',
      price: 45.5,
    });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      wishlist: expect.objectContaining({
        userId: 'contract-usr',
        items: expect.arrayContaining([
          expect.objectContaining({
            productId: 'prod-contract',
            title: 'Desk Lamp',
            price: 45.5,
            addedAt: expect.any(String),
          }),
        ]),
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      }),
    });
  });
});
