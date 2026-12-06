class InMemoryCatalogRepository {
  constructor() {
    this.categories = new Map();
    this.categorySlugIndex = new Map();
    this.brands = new Map();
    this.brandSlugIndex = new Map();
  }

  async init() {
    return true;
  }

  async ping() {
    return true;
  }

  async findCategories({ parentId, isActive } = {}) {
    let list = Array.from(this.categories.values());
    if (parentId !== undefined) {
      const targetParent = parentId === 'null' || parentId === '' ? null : parentId;
      list = list.filter((c) => c.parentId === targetParent);
    }
    if (isActive !== undefined) {
      const activeFlag = isActive === true || isActive === 'true';
      list = list.filter((c) => c.isActive === activeFlag);
    }
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
    return list.map((c) => ({ ...c }));
  }

  async findCategoryByIdOrSlug(idOrSlug) {
    if (this.categories.has(idOrSlug)) {
      return { ...this.categories.get(idOrSlug) };
    }
    const id = this.categorySlugIndex.get(String(idOrSlug).toLowerCase());
    if (!id) return null;
    const cat = this.categories.get(id);
    return cat ? { ...cat } : null;
  }

  async createCategory(category) {
    if (this.categorySlugIndex.has(category.slug)) {
      const err = new Error('Category slug already exists');
      err.code = 11000;
      throw err;
    }
    const stored = { ...category };
    this.categories.set(stored.id, stored);
    this.categorySlugIndex.set(stored.slug, stored.id);
    return { ...stored };
  }

  async updateCategory(id, updates) {
    const existing = this.categories.get(id);
    if (!existing) return null;

    if (updates.slug && updates.slug !== existing.slug) {
      if (this.categorySlugIndex.has(updates.slug)) {
        const err = new Error('Category slug already exists');
        err.code = 11000;
        throw err;
      }
      this.categorySlugIndex.delete(existing.slug);
      this.categorySlugIndex.set(updates.slug, id);
    }

    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.categories.set(id, updated);
    return { ...updated };
  }

  async countChildCategories(parentId) {
    let count = 0;
    for (const cat of this.categories.values()) {
      if (cat.parentId === parentId) count += 1;
    }
    return count;
  }

  async deleteCategory(id) {
    const existing = this.categories.get(id);
    if (!existing) return false;
    this.categories.delete(id);
    this.categorySlugIndex.delete(existing.slug);
    return true;
  }

  async findBrands({ isActive, search, page = 1, limit = 50 } = {}) {
    let list = Array.from(this.brands.values());
    if (isActive !== undefined) {
      const activeFlag = isActive === true || isActive === 'true';
      list = list.filter((b) => b.isActive === activeFlag);
    }
    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (b) => b.name.toLowerCase().includes(q) || b.description.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => a.name.localeCompare(b.name));
    const total = list.length;
    const offset = (page - 1) * limit;
    return { items: list.slice(offset, offset + limit).map((b) => ({ ...b })), total };
  }

  async findBrandByIdOrSlug(idOrSlug) {
    if (this.brands.has(idOrSlug)) {
      return { ...this.brands.get(idOrSlug) };
    }
    const id = this.brandSlugIndex.get(String(idOrSlug).toLowerCase());
    if (!id) return null;
    const brand = this.brands.get(id);
    return brand ? { ...brand } : null;
  }

  async createBrand(brand) {
    if (this.brandSlugIndex.has(brand.slug)) {
      const err = new Error('Brand slug already exists');
      err.code = 11000;
      throw err;
    }
    const stored = { ...brand };
    this.brands.set(stored.id, stored);
    this.brandSlugIndex.set(stored.slug, stored.id);
    return { ...stored };
  }

  async updateBrand(id, updates) {
    const existing = this.brands.get(id);
    if (!existing) return null;

    if (updates.slug && updates.slug !== existing.slug) {
      if (this.brandSlugIndex.has(updates.slug)) {
        const err = new Error('Brand slug already exists');
        err.code = 11000;
        throw err;
      }
      this.brandSlugIndex.delete(existing.slug);
      this.brandSlugIndex.set(updates.slug, id);
    }

    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.brands.set(id, updated);
    return { ...updated };
  }

  async deleteBrand(id) {
    const existing = this.brands.get(id);
    if (!existing) return false;
    this.brands.delete(id);
    this.brandSlugIndex.delete(existing.slug);
    return true;
  }

  async close() {
    this.categories.clear();
    this.categorySlugIndex.clear();
    this.brands.clear();
    this.brandSlugIndex.clear();
  }
}

class MongoCatalogRepository {
  constructor(client, dbName = 'catalog_db') {
    this.client = client;
    this.dbName = dbName;
    this.categoriesCol = null;
    this.brandsCol = null;
  }

  async init() {
    await this.client.connect();
    const db = this.client.db(this.dbName);
    this.categoriesCol = db.collection('categories');
    this.brandsCol = db.collection('brands');
    await this.categoriesCol.createIndex({ id: 1 }, { unique: true });
    await this.categoriesCol.createIndex({ slug: 1 }, { unique: true });
    await this.brandsCol.createIndex({ id: 1 }, { unique: true });
    await this.brandsCol.createIndex({ slug: 1 }, { unique: true });
  }

  async ping() {
    await this.client.db(this.dbName).command({ ping: 1 });
    return true;
  }

  _strip(doc) {
    if (!doc) return null;
    const { _id, ...rest } = doc;
    return rest;
  }

  async findCategories({ parentId, isActive } = {}) {
    const filter = {};
    if (parentId !== undefined) {
      filter.parentId = parentId === 'null' || parentId === '' ? null : parentId;
    }
    if (isActive !== undefined) {
      filter.isActive = isActive === true || isActive === 'true';
    }
    const docs = await this.categoriesCol.find(filter).sort({ sortOrder: 1, name: 1 }).toArray();
    return docs.map((d) => this._strip(d));
  }

  async findCategoryByIdOrSlug(idOrSlug) {
    const doc = await this.categoriesCol.findOne({
      $or: [{ id: idOrSlug }, { slug: String(idOrSlug).toLowerCase() }],
    });
    return this._strip(doc);
  }

  async createCategory(category) {
    await this.categoriesCol.insertOne({ ...category });
    return { ...category };
  }

  async updateCategory(id, updates) {
    const result = await this.categoriesCol.findOneAndUpdate(
      { id },
      { $set: { ...updates, updatedAt: new Date().toISOString() } },
      { returnDocument: 'after' }
    );
    return this._strip(result);
  }

  async countChildCategories(parentId) {
    return this.categoriesCol.countDocuments({ parentId });
  }

  async deleteCategory(id) {
    const res = await this.categoriesCol.deleteOne({ id });
    return res.deletedCount > 0;
  }

  async findBrands({ isActive, search, page = 1, limit = 50 } = {}) {
    const filter = {};
    if (isActive !== undefined) {
      filter.isActive = isActive === true || isActive === 'true';
    }
    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [{ name: regex }, { description: regex }];
    }
    const total = await this.brandsCol.countDocuments(filter);
    const docs = await this.brandsCol
      .find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();
    return { items: docs.map((d) => this._strip(d)), total };
  }

  async findBrandByIdOrSlug(idOrSlug) {
    const doc = await this.brandsCol.findOne({
      $or: [{ id: idOrSlug }, { slug: String(idOrSlug).toLowerCase() }],
    });
    return this._strip(doc);
  }

  async createBrand(brand) {
    await this.brandsCol.insertOne({ ...brand });
    return { ...brand };
  }

  async updateBrand(id, updates) {
    const result = await this.brandsCol.findOneAndUpdate(
      { id },
      { $set: { ...updates, updatedAt: new Date().toISOString() } },
      { returnDocument: 'after' }
    );
    return this._strip(result);
  }

  async deleteBrand(id) {
    const res = await this.brandsCol.deleteOne({ id });
    return res.deletedCount > 0;
  }

  async close() {
    await this.client.close();
  }
}

module.exports = {
  InMemoryCatalogRepository,
  MongoCatalogRepository,
};
