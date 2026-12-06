const { InMemoryProductRepository } = require('../../src/repositories/productRepository');
const { ProductService } = require('../../src/services/productService');

describe('ProductService unit tests', () => {
  let productService;

  beforeEach(() => {
    const repository = new InMemoryProductRepository();
    productService = new ProductService({ repository });
  });

  test('creates product with normalized SKU and rejects duplicate SKU', async () => {
    const created = await productService.createProduct({
      sku: 'lap-001',
      name: 'Pro Laptop',
      price: 1299.995,
      stock: 10,
      category: 'Electronics',
    });

    expect(created.sku).toBe('LAP-001');
    expect(created.price).toBe(1300);
    expect(created.stock).toBe(10);

    await expect(
      productService.createProduct({
        sku: 'LAP-001',
        name: 'Duplicate',
        price: 100,
        stock: 5,
        category: 'Electronics',
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'SKU_ALREADY_EXISTS' });
  });

  test('adjusts stock and prevents negative stock on decrement', async () => {
    const product = await productService.createProduct({
      sku: 'PHN-001',
      name: 'Smartphone',
      price: 799,
      stock: 5,
      category: 'Electronics',
    });

    const inc = await productService.adjustStock(product.id, { quantity: 3, operation: 'increment' });
    expect(inc.stock).toBe(8);

    const dec = await productService.adjustStock(product.id, { quantity: 6, operation: 'decrement' });
    expect(dec.stock).toBe(2);

    await expect(
      productService.adjustStock(product.id, { quantity: 5, operation: 'decrement' })
    ).rejects.toMatchObject({ statusCode: 409, code: 'INSUFFICIENT_STOCK' });
  });
});
