class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
  }
}

class ValidationError extends AppError {
  constructor(message) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

class NotFoundError extends AppError {
  constructor(message) {
    super(message, 404, 'NOT_FOUND');
  }
}

class ConflictError extends AppError {
  constructor(message) {
    super(message, 409, 'CONFLICT');
  }
}

function validateUserId(userId) {
  if (!userId || typeof userId !== 'string' || !userId.trim()) {
    throw new ValidationError('userId is required');
  }
  return userId.trim();
}

function createWishlistItem(input) {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Wishlist item payload must be an object');
  }

  const productId = input.productId;
  if (!productId || typeof productId !== 'string' || !productId.trim()) {
    throw new ValidationError('productId is required');
  }

  let price;
  if (input.price !== undefined && input.price !== null) {
    price = Number(input.price);
    if (!Number.isFinite(price) || price < 0) {
      throw new ValidationError('price must be a non-negative number');
    }
  }

  return {
    productId: productId.trim(),
    title: input.title ? String(input.title).trim() : undefined,
    price,
    currency: input.currency ? String(input.currency).toUpperCase() : 'USD',
    imageUrl: input.imageUrl ? String(input.imageUrl) : undefined,
    notes: input.notes ? String(input.notes) : undefined,
    addedAt: new Date().toISOString(),
  };
}

function createEmptyWishlist(userId) {
  const now = new Date().toISOString();
  return {
    userId: validateUserId(userId),
    items: [],
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = {
  AppError,
  ValidationError,
  NotFoundError,
  ConflictError,
  validateUserId,
  createWishlistItem,
  createEmptyWishlist,
};
