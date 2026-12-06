const request = require('supertest');
const { createApp } = require('../../src/app');

describe('Product Service Contract Tests', () => {
  const app = createApp();

  test('product response payload conforms to platform contract', async () => {
    const res = await request(app).post('/api/products').send({
      sku: 'CTR-001',
      name: 'Contract Monitor',
      description: '27-inch 4K Display',
      price: 399.99,
      stock: 25,
      category: 'Monitors',
      categoryId: 'cat-monitors',
      brand: 'ViewMax',
    });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        sku: 'CTR-001',
        name: 'Contract Monitor',
        price: 399.99,
        currency: 'USD',
        stock: 25,
        category: 'Monitors',
        categoryId: 'cat-monitors',
        status: 'active',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      })
    );
  });
});
