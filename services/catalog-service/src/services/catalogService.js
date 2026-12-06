const { createCategoryEntity, createBrandEntity, slugify } = require('../models/catalogModel');
const { AppError } = require('../middleware/errorHandler');

function buildCategoryTree(categories) {
  const map = new Map();
  const roots = [];

  for (const cat of categories) {
    map.set(cat.id, { ...cat, children: [] });
  }
  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId).children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

class CatalogService {
  constructor({ repository }) {
    this.repository = repository;
  }

  async listCategories(query = {}) {
    const categories = await this.repository.findCategories({
      parentId: query.parentId,
      isActive: query.isActive,
    });
    if (query.tree === 'true' || query.tree === true) {
      return { data: buildCategoryTree(categories), total: categories.length };
    }
    return { data: categories, total: categories.length };
  }

  async getCategory(idOrSlug) {
    const category = await this.repository.findCategoryByIdOrSlug(idOrSlug);
    if (!category) {
      throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
    }
    return category;
  }

  async createCategory(payload) {
    if (payload.parentId) {
      const parent = await this.repository.findCategoryByIdOrSlug(payload.parentId);
      if (!parent) {
        throw new AppError('Parent category does not exist', 400, 'PARENT_CATEGORY_NOT_FOUND');
      }
    }

    const category = createCategoryEntity(payload);
    const existing = await this.repository.findCategoryByIdOrSlug(category.slug);
    if (existing) {
      throw new AppError('Category with this slug already exists', 409, 'CATEGORY_SLUG_EXISTS');
    }

    try {
      return await this.repository.createCategory(category);
    } catch (err) {
      if (err.code === 11000) {
        throw new AppError('Category with this slug already exists', 409, 'CATEGORY_SLUG_EXISTS');
      }
      throw err;
    }
  }

  async updateCategory(id, payload) {
    if (payload.parentId !== undefined && payload.parentId === id) {
      throw new AppError('Category cannot be its own parent', 400, 'INVALID_PARENT_CATEGORY');
    }
    if (payload.parentId) {
      const parent = await this.repository.findCategoryByIdOrSlug(payload.parentId);
      if (!parent) {
        throw new AppError('Parent category does not exist', 400, 'PARENT_CATEGORY_NOT_FOUND');
      }
    }

    const updates = {};
    if (payload.name !== undefined) updates.name = String(payload.name).trim();
    if (payload.slug !== undefined) updates.slug = slugify(payload.slug);
    if (payload.description !== undefined) updates.description = String(payload.description).trim();
    if (payload.parentId !== undefined) updates.parentId = payload.parentId || null;
    if (payload.imageUrl !== undefined) updates.imageUrl = payload.imageUrl;
    if (payload.isActive !== undefined) updates.isActive = Boolean(payload.isActive);
    if (payload.sortOrder !== undefined) updates.sortOrder = Number.parseInt(payload.sortOrder, 10) || 0;

    try {
      const updated = await this.repository.updateCategory(id, updates);
      if (!updated) {
        throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
      }
      return updated;
    } catch (err) {
      if (err.code === 11000) {
        throw new AppError('Category with this slug already exists', 409, 'CATEGORY_SLUG_EXISTS');
      }
      throw err;
    }
  }

  async deleteCategory(id, { force = false } = {}) {
    const childCount = await this.repository.countChildCategories(id);
    if (childCount > 0 && !force) {
      throw new AppError(
        'Cannot delete category with child categories; use force=true to override',
        409,
        'CATEGORY_HAS_CHILDREN'
      );
    }
    const deleted = await this.repository.deleteCategory(id);
    if (!deleted) {
      throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
    }
    return { deleted: true, id };
  }

  async listBrands(query = {}) {
    const safePage = Math.max(1, Number(query.page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(query.limit) || 50));
    const { items, total } = await this.repository.findBrands({
      isActive: query.isActive,
      search: query.search,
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

  async getBrand(idOrSlug) {
    const brand = await this.repository.findBrandByIdOrSlug(idOrSlug);
    if (!brand) {
      throw new AppError('Brand not found', 404, 'BRAND_NOT_FOUND');
    }
    return brand;
  }

  async createBrand(payload) {
    const brand = createBrandEntity(payload);
    const existing = await this.repository.findBrandByIdOrSlug(brand.slug);
    if (existing) {
      throw new AppError('Brand with this slug already exists', 409, 'BRAND_SLUG_EXISTS');
    }

    try {
      return await this.repository.createBrand(brand);
    } catch (err) {
      if (err.code === 11000) {
        throw new AppError('Brand with this slug already exists', 409, 'BRAND_SLUG_EXISTS');
      }
      throw err;
    }
  }

  async updateBrand(id, payload) {
    const updates = {};
    if (payload.name !== undefined) updates.name = String(payload.name).trim();
    if (payload.slug !== undefined) updates.slug = slugify(payload.slug);
    if (payload.description !== undefined) updates.description = String(payload.description).trim();
    if (payload.logoUrl !== undefined) updates.logoUrl = payload.logoUrl;
    if (payload.website !== undefined) updates.website = payload.website;
    if (payload.country !== undefined) updates.country = payload.country;
    if (payload.isActive !== undefined) updates.isActive = Boolean(payload.isActive);

    try {
      const updated = await this.repository.updateBrand(id, updates);
      if (!updated) {
        throw new AppError('Brand not found', 404, 'BRAND_NOT_FOUND');
      }
      return updated;
    } catch (err) {
      if (err.code === 11000) {
        throw new AppError('Brand with this slug already exists', 409, 'BRAND_SLUG_EXISTS');
      }
      throw err;
    }
  }

  async deleteBrand(id) {
    const deleted = await this.repository.deleteBrand(id);
    if (!deleted) {
      throw new AppError('Brand not found', 404, 'BRAND_NOT_FOUND');
    }
    return { deleted: true, id };
  }
}

module.exports = { CatalogService, buildCategoryTree };
