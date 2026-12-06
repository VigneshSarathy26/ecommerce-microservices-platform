const { createProductEntity, roundCurrency } = require('../models/productModel');
const { AppError } = require('../middleware/errorHandler');

class ProductService {
  constructor({ repository }) {
    this.repository = repository;
  }

  async listProducts(query = {}) {
    const safePage = Math.max(1, Number(query.page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const { items, total } = await this.repository.findAll({
      ...query,
      page: safePage,
      limit: safeLimit,
    });

    return {
      data: items,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit) || 1,
      },
    };
  }

  async getProductById(id) {
    const product = await this.repository.findById(id);
    if (!product) {
      throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
    }
    return product;
  }

  async createProduct(payload) {
    const existingSku = await this.repository.findBySku(payload.sku);
    if (existingSku) {
      throw new AppError('Product with this SKU already exists', 409, 'SKU_ALREADY_EXISTS');
    }

    const product = createProductEntity(payload);
    try {
      return await this.repository.create(product);
    } catch (err) {
      if (err.code === 11000) {
        throw new AppError('Product with this SKU already exists', 409, 'SKU_ALREADY_EXISTS');
      }
      throw err;
    }
  }

  async updateProduct(id, payload) {
    const updates = {};
    if (payload.sku !== undefined) updates.sku = String(payload.sku).trim().toUpperCase();
    if (payload.name !== undefined) updates.name = String(payload.name).trim();
    if (payload.description !== undefined) updates.description = String(payload.description).trim();
    if (payload.price !== undefined) updates.price = roundCurrency(payload.price);
    if (payload.currency !== undefined) updates.currency = String(payload.currency).trim().toUpperCase();
    if (payload.stock !== undefined) updates.stock = Number.parseInt(payload.stock, 10);
    if (payload.category !== undefined) updates.category = String(payload.category).trim();
    if (payload.categoryId !== undefined) updates.categoryId = payload.categoryId;
    if (payload.brand !== undefined) updates.brand = payload.brand;
    if (payload.brandId !== undefined) updates.brandId = payload.brandId;
    if (payload.tags !== undefined) updates.tags = payload.tags;
    if (payload.images !== undefined) updates.images = payload.images;
    if (payload.attributes !== undefined) updates.attributes = payload.attributes;
    if (payload.status !== undefined) updates.status = payload.status;

    try {
      const updated = await this.repository.update(id, updates);
      if (!updated) {
        throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
      }
      return updated;
    } catch (err) {
      if (err.code === 11000) {
        throw new AppError('Product with this SKU already exists', 409, 'SKU_ALREADY_EXISTS');
      }
      throw err;
    }
  }

  async adjustStock(id, { quantity, operation = 'set' }) {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
    }

    let nextStock;
    if (operation === 'set') {
      nextStock = quantity;
    } else if (operation === 'increment') {
      nextStock = existing.stock + quantity;
    } else if (operation === 'decrement') {
      if (existing.stock < quantity) {
        throw new AppError('Insufficient stock for decrement', 409, 'INSUFFICIENT_STOCK');
      }
      nextStock = existing.stock - quantity;
    }

    return this.repository.update(id, { stock: nextStock });
  }

  async deleteProduct(id) {
    const deleted = await this.repository.delete(id);
    if (!deleted) {
      throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
    }
    return { deleted: true, id };
  }
}

module.exports = { ProductService };
