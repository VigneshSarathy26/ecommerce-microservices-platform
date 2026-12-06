const express = require('express');
const {
  validateCreateProduct,
  validateUpdateProduct,
  validateStockAdjustment,
} = require('../middleware/validation');

function createProductRoutes(controller) {
  const router = express.Router();

  router.get('/', controller.listProducts);
  router.post('/', validateCreateProduct, controller.createProduct);
  router.get('/:id', controller.getProduct);
  router.put('/:id', validateUpdateProduct, controller.updateProduct);
  router.patch('/:id', validateUpdateProduct, controller.updateProduct);
  router.patch('/:id/stock', validateStockAdjustment, controller.adjustStock);
  router.delete('/:id', controller.deleteProduct);

  return router;
}

module.exports = { createProductRoutes };
