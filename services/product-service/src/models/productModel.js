const { randomUUID } = require('node:crypto');

const PRODUCT_STATUSES = ['active', 'draft', 'archived'];

function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function createProductEntity({
  id = randomUUID(),
  sku,
  name,
  description = '',
  price,
  currency = 'USD',
  stock = 0,
  category,
  categoryId = null,
  brand = null,
  brandId = null,
  tags = [],
  images = [],
  attributes = {},
  status = 'active',
}) {
  const now = new Date().toISOString();
  return {
    id,
    sku: String(sku).trim().toUpperCase(),
    name: String(name).trim(),
    description: String(description || '').trim(),
    price: roundCurrency(price),
    currency: String(currency || 'USD').trim().toUpperCase(),
    stock: Number.parseInt(stock, 10),
    category: String(category).trim(),
    categoryId: categoryId ? String(categoryId).trim() : null,
    brand: brand ? String(brand).trim() : null,
    brandId: brandId ? String(brandId).trim() : null,
    tags: Array.isArray(tags) ? tags.map((t) => String(t).trim()).filter(Boolean) : [],
    images: Array.isArray(images) ? images.map((img) => String(img).trim()).filter(Boolean) : [],
    attributes: attributes && typeof attributes === 'object' ? { ...attributes } : {},
    status: PRODUCT_STATUSES.includes(status) ? status : 'active',
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = {
  PRODUCT_STATUSES,
  roundCurrency,
  createProductEntity,
};
