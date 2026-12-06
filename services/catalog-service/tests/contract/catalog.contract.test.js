const request = require('supertest');
const { createApp } = require('../../src/app');

describe('Catalog Service Contract Tests', () => {
  const app = createApp();

  test('category and brand shapes conform to contract', async () => {
    const catRes = await request(app)
      .post('/api/catalog/categories')
      .send({ name: 'Audio Equipment' });
    expect(catRes.status).toBe(201);
    expect(catRes.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        name: 'Audio Equipment',
        slug: 'audio-equipment',
        isActive: true,
        sortOrder: 0,
        createdAt: expect.any(String),
      })
    );

    const brandRes = await request(app)
      .post('/api/catalog/brands')
      .send({ name: 'SoundWave' });
    expect(brandRes.status).toBe(201);
    expect(brandRes.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        name: 'SoundWave',
        slug: 'soundwave',
        isActive: true,
        createdAt: expect.any(String),
      })
    );
  });
});
