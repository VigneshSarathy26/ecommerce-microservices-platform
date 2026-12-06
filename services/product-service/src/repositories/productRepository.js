class InMemoryProductRepository {
  constructor() {
    this.products = new Map();
    this.skuIndex = new Map();
  }

  async init() {
    return true;
  }

  async ping() {
    return true;
  }

  async findAll({
    page = 1,
    limit = 20,
    category,
    categoryId,
    brand,
    status,
    minPrice,
    maxPrice,
    inStock,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = {}) {
    let list = Array.from(this.products.values());

    if (category) {
      const target = String(category).toLowerCase();
      list = list.filter((p) => p.category.toLowerCase() === target);
    }
    if (categoryId) {
      list = list.filter((p) => p.categoryId === categoryId);
    }
    if (brand) {
      const targetBrand = String(brand).toLowerCase();
      list = list.filter((p) => p.brand && p.brand.toLowerCase() === targetBrand);
    }
    if (status) {
      list = list.filter((p) => p.status === status);
    }
    if (minPrice !== undefined) {
      list = list.filter((p) => p.price >= Number(minPrice));
    }
    if (maxPrice !== undefined) {
      list = list.filter((p) => p.price <= Number(maxPrice));
    }
    if (inStock === true || inStock === 'true') {
      list = list.filter((p) => p.stock > 0);
    }
    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    const dir = sortOrder === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortBy === 'price') return (a.price - b.price) * dir;
      if (sortBy === 'name') return a.name.localeCompare(b.name) * dir;
      return String(a.createdAt).localeCompare(String(b.createdAt)) * dir;
    });

    const total = list.length;
    const offset = (page - 1) * limit;
    const items = list.slice(offset, offset + limit).map((p) => ({ ...p }));
    return { items, total };
  }

  async findById(id) {
    const product = this.products.get(id);
    return product ? { ...product } : null;
  }

  async findBySku(sku) {
    const id = this.skuIndex.get(String(sku).trim().toUpperCase());
    if (!id) return null;
    return this.findById(id);
  }

  async create(product) {
    const skuKey = product.sku.toUpperCase();
    if (this.skuIndex.has(skuKey)) {
      const err = new Error('SKU already exists');
      err.code = 11000;
      throw err;
    }
    const stored = { ...product, sku: skuKey };
    this.products.set(stored.id, stored);
    this.skuIndex.set(skuKey, stored.id);
    return { ...stored };
  }

  async update(id, updates) {
    const existing = this.products.get(id);
    if (!existing) return null;

    if (updates.sku && updates.sku.toUpperCase() !== existing.sku) {
      const nextSku = updates.sku.toUpperCase();
      if (this.skuIndex.has(nextSku)) {
        const err = new Error('SKU already exists');
        err.code = 11000;
        throw err;
      }
      this.skuIndex.delete(existing.sku);
      this.skuIndex.set(nextSku, id);
      updates.sku = nextSku;
    }

    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.products.set(id, updated);
    return { ...updated };
  }

  async delete(id) {
    const existing = this.products.get(id);
    if (!existing) return false;
    this.products.delete(id);
    this.skuIndex.delete(existing.sku);
    return true;
  }

  async close() {
    this.products.clear();
    this.skuIndex.clear();
  }
}

class MongoProductRepository {
  constructor(client, dbName = 'product_db') {
    this.client = client;
    this.dbName = dbName;
    this.collection = null;
  }

  async init() {
    await this.client.connect();
    const db = this.client.db(this.dbName);
    this.collection = db.collection('products');
    await this.collection.createIndex({ id: 1 }, { unique: true });
    await this.collection.createIndex({ sku: 1 }, { unique: true });
    await this.collection.createIndex({ category: 1, status: 1 });
  }

  async ping() {
    await this.client.db(this.dbName).command({ ping: 1 });
    return true;
  }

  _stripMongoId(doc) {
    if (!doc) return null;
    const { _id, ...rest } = doc;
    return rest;
  }

  async findAll({
    page = 1,
    limit = 20,
    category,
    categoryId,
    brand,
    status,
    minPrice,
    maxPrice,
    inStock,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = {}) {
    const filter = {};
    if (category) filter.category = new RegExp(`^${category}$`, 'i');
    if (categoryId) filter.categoryId = categoryId;
    if (brand) filter.brand = new RegExp(`^${brand}$`, 'i');
    if (status) filter.status = status;
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
      if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
    }
    if (inStock === true || inStock === 'true') {
      filter.stock = { $gt: 0 };
    }
    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [{ name: regex }, { description: regex }, { sku: regex }, { tags: regex }];
    }

    const sortField = ['price', 'name', 'createdAt'].includes(sortBy) ? sortBy : 'createdAt';
    const sortDir = sortOrder === 'asc' ? 1 : -1;

    const total = await this.collection.countDocuments(filter);
    const docs = await this.collection
      .find(filter)
      .sort({ [sortField]: sortDir })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    return { items: docs.map((d) => this._stripMongoId(d)), total };
  }

  async findById(id) {
    const doc = await this.collection.findOne({ id });
    return this._stripMongoId(doc);
  }

  async findBySku(sku) {
    const doc = await this.collection.findOne({ sku: String(sku).trim().toUpperCase() });
    return this._stripMongoId(doc);
  }

  async create(product) {
    await this.collection.insertOne({ ...product });
    return { ...product };
  }

  async update(id, updates) {
    const nextUpdates = { ...updates, updatedAt: new Date().toISOString() };
    const result = await this.collection.findOneAndUpdate(
      { id },
      { $set: nextUpdates },
      { returnDocument: 'after' }
    );
    return this._stripMongoId(result);
  }

  async delete(id) {
    const result = await this.collection.deleteOne({ id });
    return result.deletedCount > 0;
  }

  async close() {
    await this.client.close();
  }
}

module.exports = {
  InMemoryProductRepository,
  MongoProductRepository,
};
