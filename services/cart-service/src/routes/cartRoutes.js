const express = require('express');
const { validateAddItem, validateUpdateItem } = require('../middleware/validation');

function createCartRoutes(controller) {
  const router = express.Router();

  // Specific /items routes before /:userId so "items" is never parsed as userId
  router.post('/items', validateAddItem, controller.addItem);
  router.put('/items/:productId', validateUpdateItem, controller.updateItem);
  router.patch('/items/:productId', validateUpdateItem, controller.updateItem);
  router.delete('/items/:productId', controller.removeItem);

  // Nested userId item routes for RESTful callers
  router.post('/:userId/items', validateAddItem, controller.addItem);
  router.put('/:userId/items/:productId', validateUpdateItem, controller.updateItem);
  router.patch('/:userId/items/:productId', validateUpdateItem, controller.updateItem);
  router.delete('/:userId/items/:productId', controller.removeItem);

  router.get('/:userId', controller.getCart);
  router.delete('/:userId', controller.clearCart);

  return router;
}

module.exports = { createCartRoutes };
