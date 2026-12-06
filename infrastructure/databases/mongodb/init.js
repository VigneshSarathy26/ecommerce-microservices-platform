// MongoDB initialization script for document-oriented microservices

// 1. product_db
const productDb = db.getSiblingDB('product_db');
productDb.createCollection('products');
productDb.products.createIndex({ sku: 1 }, { unique: true });
productDb.products.createIndex({ categoryId: 1, isActive: 1 });
productDb.products.createIndex({ name: 'text', description: 'text' });

// 2. catalog_db
const catalogDb = db.getSiblingDB('catalog_db');
catalogDb.createCollection('categories');
catalogDb.createCollection('brands');
catalogDb.categories.createIndex({ slug: 1 }, { unique: true });
catalogDb.categories.createIndex({ parentId: 1 });
catalogDb.brands.createIndex({ slug: 1 }, { unique: true });

// 3. notification_db
const notificationDb = db.getSiblingDB('notification_db');
notificationDb.createCollection('notifications');
notificationDb.createCollection('templates');
notificationDb.notifications.createIndex({ userId: 1, createdAt: -1 });
notificationDb.notifications.createIndex({ status: 1, channel: 1 });
notificationDb.templates.createIndex({ code: 1 }, { unique: true });

// 4. review_db
const reviewDb = db.getSiblingDB('review_db');
reviewDb.createCollection('reviews');
reviewDb.reviews.createIndex({ productId: 1, createdAt: -1 });
reviewDb.reviews.createIndex({ productId: 1, userId: 1 }, { unique: true });

// 5. wishlist_db
const wishlistDb = db.getSiblingDB('wishlist_db');
wishlistDb.createCollection('wishlists');
wishlistDb.wishlists.createIndex({ userId: 1 }, { unique: true });
wishlistDb.wishlists.createIndex({ 'items.productId': 1 });
