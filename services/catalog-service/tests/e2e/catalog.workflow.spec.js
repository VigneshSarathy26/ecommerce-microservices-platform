const request = require('supertest');
const { createApp } = require('../../src/app');

describe('Catalog Hierarchy & Brand Management E2E', () => {
  test('create category tree + brands -> update -> delete cleanly', async () => {
    const app = createApp();

    const parent = await request(app).post('/api/catalog/categories').send({ name: 'Computing' });
    expect(parent.status).toBe(201);

    const child = await request(app).post('/api/catalog/categories').send({
      name: 'Monitors',
      parentId: parent.body.id,
    });
    expect(child.status).toBe(201);

    const tree = await request(app).get('/api/catalog/categories?tree=true');
    expect(tree.status).toBe(200);
    expect(tree.body.data[0].children[0].name).toBe('Monitors');

    const brand = await request(app).post('/api/catalog/brands').send({ name: 'PixelView' });
    expect(brand.status).toBe(201);

    const updBrand = await request(app)
      .put(`/api/catalog/brands/${brand.body.id}`)
      .send({ website: 'https://pixelview.example.com' });
    expect(updBrand.status).toBe(200);
    expect(updBrand.body.website).toBe('https://pixelview.example.com');

    expect((await request(app).delete(`/api/catalog/categories/${child.body.id}`)).status).toBe(200);
    expect((await request(app).delete(`/api/catalog/categories/${parent.body.id}`)).status).toBe(200);
    expect((await request(app).delete(`/api/catalog/brands/${brand.body.id}`)).status).toBe(200);
  });
});
