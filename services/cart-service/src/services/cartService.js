const { calculateCartTotals, createEmptyCart, roundCurrency } = require('../models/cartModel');
const { AppError } = require('../middleware/errorHandler');

class CartService {
  constructor({ repository, taxRate = Number(process.env.CART_TAX_RATE || 0) } = {}) {
    this.repository = repository;
    this.taxRate = Number.isFinite(taxRate) ? taxRate : 0;
  }

  async getCart(userId) {
    const stored = await this.repository.getCart(userId);
    if (!stored) {
      return createEmptyCart(userId);
    }
    const totals = calculateCartTotals(stored.items || [], { taxRate: this.taxRate });
    return {
      userId: String(userId),
      ...totals,
      currency: stored.currency || 'USD',
      updatedAt: stored.updatedAt || new Date().toISOString(),
    };
  }

  async addItem(userId, { productId, sku = null, name = '', price, unitPrice, quantity, imageUrl = null }) {
    const cart = await this.getCart(userId);
    const effectivePrice = roundCurrency(unitPrice !== undefined ? unitPrice : price);
    const qty = Number.parseInt(quantity, 10);

    const items = [...cart.items];
    const existingIdx = items.findIndex((item) => item.productId === String(productId));

    if (existingIdx >= 0) {
      items[existingIdx] = {
        ...items[existingIdx],
        name: name || items[existingIdx].name,
        sku: sku || items[existingIdx].sku,
        imageUrl: imageUrl || items[existingIdx].imageUrl,
        unitPrice: effectivePrice,
        quantity: items[existingIdx].quantity + qty,
      };
    } else {
      items.push({
        productId: String(productId),
        sku,
        name,
        unitPrice: effectivePrice,
        quantity: qty,
        imageUrl,
      });
    }

    const totals = calculateCartTotals(items, { taxRate: this.taxRate });
    const nextCart = {
      userId: String(userId),
      ...totals,
      currency: cart.currency || 'USD',
      updatedAt: new Date().toISOString(),
    };

    return this.repository.saveCart(userId, nextCart);
  }

  async updateItemQuantity(userId, productId, quantity) {
    const cart = await this.getCart(userId);
    const items = [...cart.items];
    const idx = items.findIndex((item) => item.productId === String(productId));

    if (idx < 0) {
      throw new AppError('Cart item not found', 404, 'CART_ITEM_NOT_FOUND');
    }

    const qty = Number.parseInt(quantity, 10);
    if (qty === 0) {
      items.splice(idx, 1);
    } else {
      items[idx] = { ...items[idx], quantity: qty };
    }

    const totals = calculateCartTotals(items, { taxRate: this.taxRate });
    const nextCart = {
      userId: String(userId),
      ...totals,
      currency: cart.currency || 'USD',
      updatedAt: new Date().toISOString(),
    };

    return this.repository.saveCart(userId, nextCart);
  }

  async removeItem(userId, productId) {
    const cart = await this.getCart(userId);
    const items = [...cart.items];
    const idx = items.findIndex((item) => item.productId === String(productId));

    if (idx < 0) {
      throw new AppError('Cart item not found', 404, 'CART_ITEM_NOT_FOUND');
    }

    items.splice(idx, 1);
    const totals = calculateCartTotals(items, { taxRate: this.taxRate });
    const nextCart = {
      userId: String(userId),
      ...totals,
      currency: cart.currency || 'USD',
      updatedAt: new Date().toISOString(),
    };

    return this.repository.saveCart(userId, nextCart);
  }

  async clearCart(userId) {
    await this.repository.deleteCart(userId);
    return createEmptyCart(userId);
  }
}

module.exports = { CartService };
