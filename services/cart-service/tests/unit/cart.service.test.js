const { calculateCartTotals } = require('../../src/models/cartModel');
const { InMemoryCartRepository } = require('../../src/repositories/cartRepository');
const { CartService } = require('../../src/services/cartService');

describe('CartService & CartTotals unit tests', () => {
  test('calculates line totals, subtotal, tax, and total accurately without float drift', () => {
    const totals = calculateCartTotals(
      [
        { productId: 'p1', name: 'Mouse', price: 19.99, quantity: 3 },
        { productId: 'p2', name: 'Pad', price: 10.01, quantity: 1 },
      ],
      { taxRate: 0.1 }
    );

    expect(totals.itemCount).toBe(4);
    expect(totals.uniqueItemCount).toBe(2);
    expect(totals.subtotal).toBe(69.98);
    expect(totals.tax).toBe(7);
    expect(totals.total).toBe(76.98);
  });

  test('adds, merges, updates, and removes cart items', async () => {
    const service = new CartService({ repository: new InMemoryCartRepository() });

    await service.addItem('user-1', {
      productId: 'prod-1',
      name: 'Keyboard',
      price: 100,
      quantity: 1,
    });
    const merged = await service.addItem('user-1', {
      productId: 'prod-1',
      name: 'Keyboard',
      price: 100,
      quantity: 2,
    });

    expect(merged.itemCount).toBe(3);
    expect(merged.subtotal).toBe(300);

    const updated = await service.updateItemQuantity('user-1', 'prod-1', 1);
    expect(updated.itemCount).toBe(1);
    expect(updated.subtotal).toBe(100);

    const removed = await service.updateItemQuantity('user-1', 'prod-1', 0);
    expect(removed.items).toHaveLength(0);
    expect(removed.total).toBe(0);
  });
});
