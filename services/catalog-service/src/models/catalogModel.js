const { randomUUID } = require('node:crypto');

function slugify(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function createCategoryEntity({
  id = randomUUID(),
  name,
  slug,
  description = '',
  parentId = null,
  imageUrl = null,
  isActive = true,
  sortOrder = 0,
}) {
  const now = new Date().toISOString();
  return {
    id,
    name: String(name).trim(),
    slug: slug ? slugify(slug) : slugify(name),
    description: String(description || '').trim(),
    parentId: parentId ? String(parentId).trim() : null,
    imageUrl: imageUrl ? String(imageUrl).trim() : null,
    isActive: Boolean(isActive),
    sortOrder: Number.isInteger(sortOrder) ? sortOrder : Number.parseInt(sortOrder, 10) || 0,
    createdAt: now,
    updatedAt: now,
  };
}

function createBrandEntity({
  id = randomUUID(),
  name,
  slug,
  description = '',
  logoUrl = null,
  website = null,
  country = null,
  isActive = true,
}) {
  const now = new Date().toISOString();
  return {
    id,
    name: String(name).trim(),
    slug: slug ? slugify(slug) : slugify(name),
    description: String(description || '').trim(),
    logoUrl: logoUrl ? String(logoUrl).trim() : null,
    website: website ? String(website).trim() : null,
    country: country ? String(country).trim() : null,
    isActive: Boolean(isActive),
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = {
  slugify,
  createCategoryEntity,
  createBrandEntity,
};
