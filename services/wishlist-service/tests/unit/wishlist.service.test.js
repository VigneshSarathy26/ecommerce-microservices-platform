const { WishlistService } = require('../../src/services/wishlist.service');
const { InMemoryWishlistRepository } = require('../../src/repositories/wishlist.repository');
const {
  ValidationError,
  ConflictError,
  NotFoundError,
} = require('../../src/models/wishlist.model');

describe('Wishlist Service', () => {
  let wishlistRepository;
  let wishlistService;

  beforeEach(() => {
    wishlistRepository = new InMemoryWishlistRepository();
    wishlistService = new WishlistService({ wishlistRepository });
  });

  test('should return empty wishlist for a user with no saved items', async () => {
    const wishlist = await wishlistService.getWishlist('user-1');
    expect(wishlist.userId).toBe('user-1');
    expect(wishlist.items).toEqual([]);
  });

  test('should add item to wishlist and prevent duplicate productId', async () => {
    const saved = await wishlistService.addItem({
      userId: 'user-1',
      productId: 'prod-10',
      title: 'Wireless Headphones',
      price: 199.99,
    });

    expect(saved.items).toHaveLength(1);
    expect(saved.items[0].productId).toBe('prod-10');

    await expect(
      wishlistService.addItem({
        userId: 'user-1',
        productId: 'prod-10',
        title: 'Wireless Headphones',
      })
    ).rejects.toThrow(ConflictError);
  });

  test('should remove item from wishlist and throw NotFoundError if missing', async () => {
    await wishlistService.addItem({ userId: 'user-2', productId: 'prod-1' });
    await wishlistService.addItem({ userId: 'user-2', productId: 'prod-2' });

    const updated = await wishlistService.removeItem({
      userId: 'user-2',
      productId: 'prod-1',
    });
    expect(updated.items).toHaveLength(1);
    expect(updated.items[0].productId).toBe('prod-2');

    await expect(
      wishlistService.removeItem({ userId: 'user-2', productId: 'prod-missing' })
    ).rejects.toThrow(NotFoundError);
  });

  test('should reject invalid price or missing productId', async () => {
    await expect(
      wishlistService.addItem({ userId: 'user-1', productId: '' })
    ).rejects.toThrow(ValidationError);

    await expect(
      wishlistService.addItem({ userId: 'user-1', productId: 'p1', price: -10 })
    ).rejects.toThrow(ValidationError);
  });
});
