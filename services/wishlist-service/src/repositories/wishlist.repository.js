const { createEmptyWishlist } = require('../models/wishlist.model');

class InMemoryWishlistRepository {
  constructor() {
    this.wishlists = new Map();
  }

  async connect() {
    return true;
  }

  async isReady() {
    return true;
  }

  async findByUserId(userId) {
    const doc = this.wishlists.get(userId);
    return doc ? structuredClone(doc) : null;
  }

  async upsert(wishlist) {
    const copy = structuredClone(wishlist);
    this.wishlists.set(copy.userId, copy);
    return structuredClone(copy);
  }

  async clearByUserId(userId) {
    const existing = this.wishlists.get(userId);
    if (!existing) return createEmptyWishlist(userId);
    const cleared = {
      ...existing,
      items: [],
      updatedAt: new Date().toISOString(),
    };
    this.wishlists.set(userId, cleared);
    return structuredClone(cleared);
  }

  async clear() {
    this.wishlists.clear();
  }

  async close() {
    return true;
  }
}

class MongoWishlistRepository {
  constructor(mongoUri, dbName = 'wishlist_db') {
    this.mongoUri = mongoUri;
    this.dbName = dbName;
    this.client = null;
    this.collection = null;
    this.connected = false;
  }

  async connect() {
    if (this.connected && this.collection) return;
    const { MongoClient } = require('mongodb');
    this.client = new MongoClient(this.mongoUri);
    await this.client.connect();
    const db = this.client.db(this.dbName);
    this.collection = db.collection('wishlists');
    await this.collection.createIndex({ userId: 1 }, { unique: true });
    this.connected = true;
  }

  async isReady() {
    if (!this.connected || !this.client) return false;
    try {
      await this.client.db(this.dbName).command({ ping: 1 });
      return true;
    } catch {
      return false;
    }
  }

  async findByUserId(userId) {
    await this.connect();
    const doc = await this.collection.findOne({ userId }, { projection: { _id: 0 } });
    return doc || null;
  }

  async upsert(wishlist) {
    await this.connect();
    await this.collection.updateOne(
      { userId: wishlist.userId },
      { $set: wishlist },
      { upsert: true }
    );
    return this.findByUserId(wishlist.userId);
  }

  async clearByUserId(userId) {
    await this.connect();
    const now = new Date().toISOString();
    await this.collection.updateOne(
      { userId },
      { $set: { items: [], updatedAt: now }, $setOnInsert: { userId, createdAt: now } },
      { upsert: true }
    );
    return this.findByUserId(userId);
  }

  async close() {
    if (this.client) {
      await this.client.close();
      this.connected = false;
    }
  }
}

function createWishlistRepository({ mongoUri } = {}) {
  if (mongoUri && process.env.NODE_ENV !== 'test' && process.env.USE_IN_MEMORY !== 'true') {
    return new MongoWishlistRepository(mongoUri);
  }
  return new InMemoryWishlistRepository();
}

module.exports = {
  InMemoryWishlistRepository,
  MongoWishlistRepository,
  createWishlistRepository,
};
