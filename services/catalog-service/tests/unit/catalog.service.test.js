const { InMemoryCatalogRepository } = require('../../src/repositories/catalogRepository');
const { CatalogService } = require('../../src/services/catalogService');

describe('CatalogService unit tests', () => {
  let catalogService;

  beforeEach(() => {
    const repository = new InMemoryCatalogRepository();
    catalogService = new CatalogService({ repository });
  });

  test('builds category hierarchy tree and prevents deleting parent with children', async () => {
    const root = await catalogService.createCategory({ name: 'Electronics' });
    const child = await catalogService.createCategory({ name: 'Laptops', parentId: root.id });

    expect(root.slug).toBe('electronics');
    expect(child.parentId).toBe(root.id);

    const tree = await catalogService.listCategories({ tree: true });
    expect(tree.data).toHaveLength(1);
    expect(tree.data[0].children).toHaveLength(1);
    expect(tree.data[0].children[0].slug).toBe('laptops');

    await expect(catalogService.deleteCategory(root.id)).rejects.toMatchObject({
      statusCode: 409,
      code: 'CATEGORY_HAS_CHILDREN',
    });
  });

  test('creates brand with unique slug and prevents duplicates', async () => {
    const brand = await catalogService.createBrand({ name: 'Acme Tech', country: 'US' });
    expect(brand.slug).toBe('acme-tech');

    await expect(catalogService.createBrand({ name: 'Acme Tech' })).rejects.toMatchObject({
      statusCode: 409,
      code: 'BRAND_SLUG_EXISTS',
    });
  });
});
