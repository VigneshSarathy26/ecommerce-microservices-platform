const request = require('supertest');
const { createApp } = require('../../src/app');

describe('Product Lifecycle E2E Workflow', () => {
  test('create -> search -> update -> adjust stock -> delete', async () => {
    const app = createApp();

    const created = await request(app).post('/api/products').send({
      sku: 'E2E-LAPTOP',
      name: 'Ultrabook X1',
      price: 1499.0,
      stock: 10,
      category: 'Laptops',
      tags: ['portable', 'work'],
    });
    expect(created.status).toBe(201);

    const search = await request(app).get('/api/products?search=Ultrabook&minPrice=1000&maxPrice=2000');
    expect(search.status).toBe(200);
    expect(search.body.data).toHaveLength(1);

    const updated = await request(app).put(`/api/products/${created.body.id}`).send({ price: 1399.0 });
    expect(updated.status).toBe(200);
    expect(updated.body.price).toBe(1399);

    const stock = await request(app)
      .patch(`/api/products/${created.body.id}/stock`)
      .send({ quantity: 2, operation: 'decrement' });
    expect(stock.status).toBe(200);
    expect(stock.body.stock).toBe(8);

    const del = await request(app).delete(`/api/products/${created.body.id}`);
    expect(del.status).toBe(200);

    const afterDelete = await request(app).get(`/api/products/${created.body.id}`);
    expect(afterDelete.status).toBe(404);
  });
});
