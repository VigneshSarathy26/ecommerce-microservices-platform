const express = require('express');
const {
  validateCreateCategory,
  validateUpdateCategory,
  validateCreateBrand,
  validateUpdateBrand,
} = require('../middleware/validation');

function createCatalogRoutes(controller) {
  const router = express.Router();

  router.get('/categories', controller.listCategories);
  router.post('/categories', validateCreateCategory, controller.createCategory);
  router.get('/categories/:id', controller.getCategory);
  router.put('/categories/:id', validateUpdateCategory, controller.updateCategory);
  router.patch('/categories/:id', validateUpdateCategory, controller.updateCategory);
  router.delete('/categories/:id', controller.deleteCategory);

  router.get('/brands', controller.listBrands);
  router.post('/brands', validateCreateBrand, controller.createBrand);
  router.get('/brands/:id', controller.getBrand);
  router.put('/brands/:id', validateUpdateBrand, controller.updateBrand);
  router.patch('/brands/:id', validateUpdateBrand, controller.updateBrand);
  router.delete('/brands/:id', controller.deleteBrand);

  return router;
}

module.exports = { createCatalogRoutes };
