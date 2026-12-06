const request = require('supertest');
const { createApp } = require('../../src/app');

describe('Shopping Cart E2E Workflow', () => {
  test('add multiple items -> update quantity -> remove item -> clear cart', async () => {
    const app = createApp({ taxRate: 0.1 });
    const userId = 'e2e-shopper';

    const add1 = await request(app).post('/api/cart/items').send({
      userId,
      productId: 'laptop-1',
      name: 'Laptop',
      price: 1000,
      quantity: 1,
    });
    expect(add1.status).toBe(201);

    const add2 = await request(app).post('/api/cart/items').send({
      userId,
      productId: 'mouse-1',
      name: 'Mouse',
      price: 25,
      quantity: 2,
    });
    expect(add2.status).toBe(201);
    expect(add2.body.subtotal).toBe(1050);
    expect(add2.body.tax).toBe(105);
    expect(add2.body.total).toBe(1155);

    const patchQty = await request(app)
      .patch('/api/cart/items/mouse-1')
      .send({ userId, quantity: 4 });
    expect(patchQty.status).toBe(200);
    expect(patchQty.body.subtotal).toBe(1100);

    const delItem = await request(app)
      .delete('/api/cart/items/mouse-1')
      .set('x-user-id', userId);
    expect(delItem.status).toBe(200);
    expect(delItem.body.items).toHaveLength(1);

    const clear = await request(app).delete(`/api/cart/${userId}`);
    expect(clear.status).toBe(200);
    expect(clear.body.items).toEqual([]);
    expect(clear.body.total).toBe(0);
  });
});
