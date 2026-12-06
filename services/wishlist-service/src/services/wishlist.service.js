const {
  ConflictError,
  NotFoundError,
  ValidationError,
  validateUserId,
  createWishlistItem,
  createEmptyWishlist,
} = require('../models/wishlist.model');

class WishlistService {
  constructor({ wishlistRepository, metrics = null }) {
    this.wishlistRepository = wishlistRepository;
    this.metrics = metrics;
  }

  async getWishlist(userId) {
    const validUserId = validateUserId(userId);
    const existing = await this.wishlistRepository.findByUserId(validUserId);
    return existing || createEmptyWishlist(validUserId);
  }

  async addItem(payload) {
    if (!payload || typeof payload !== 'object') {
      throw new ValidationError('Request body must be an object');
    }
    const validUserId = validateUserId(payload.userId);
    const item = createWishlistItem(payload);

    const wishlist =
      (await this.wishlistRepository.findByUserId(validUserId)) ||
      createEmptyWishlist(validUserId);

    const duplicate = wishlist.items.some((i) => i.productId === item.productId);
    if (duplicate) {
      throw new ConflictError(
        `Product ${item.productId} is already in wishlist for user ${validUserId}`
      );
    }

    wishlist.items.push(item);
    wishlist.updatedAt = new Date().toISOString();

    const saved = await this.wishlistRepository.upsert(wishlist);
    if (this.metrics) {
      this.metrics.wishlistItemsAddedTotal += 1;
    }
    return saved;
  }

  async removeItem({ userId, productId }) {
    const validUserId = validateUserId(userId);
    if (!productId || typeof productId !== 'string' || !productId.trim()) {
      throw new ValidationError('productId is required');
    }
    const normalizedProductId = productId.trim();

    const wishlist = await this.wishlistRepository.findByUserId(validUserId);
    if (!wishlist) {
      throw new NotFoundError(`Wishlist not found for user ${validUserId}`);
    }

    const index = wishlist.items.findIndex((i) => i.productId === normalizedProductId);
    if (index === -1) {
      throw new NotFoundError(
        `Product ${normalizedProductId} not found in wishlist for user ${validUserId}`
      );
    }

    wishlist.items.splice(index, 1);
    wishlist.updatedAt = new Date().toISOString();

    const saved = await this.wishlistRepository.upsert(wishlist);
    if (this.metrics) {
      this.metrics.wishlistItemsRemovedTotal += 1;
    }
    return saved;
  }

  async clearWishlist(userId) {
    const validUserId = validateUserId(userId);
    return this.wishlistRepository.clearByUserId(validUserId);
  }
}

module.exports = { WishlistService };
