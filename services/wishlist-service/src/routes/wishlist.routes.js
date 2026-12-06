const express = require('express');

function createWishlistRoutes(wishlistController) {
  const router = express.Router();

  router.post('/items', wishlistController.addItem);
  router.delete('/items', wishlistController.removeItem);
  router.delete('/:userId/items/:productId', wishlistController.removeItem);
  router.get('/:userId', wishlistController.getWishlist);
  router.delete('/:userId', wishlistController.clearWishlist);

  return router;
}

module.exports = { createWishlistRoutes };
