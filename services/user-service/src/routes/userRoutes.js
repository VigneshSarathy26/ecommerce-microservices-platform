const express = require('express');
const {
  validateCreateUser,
  validateUpdateUser,
  validateAddress,
} = require('../middleware/validation');

function createUserRoutes(controller) {
  const router = express.Router();

  router.get('/', controller.listUsers);
  router.post('/', validateCreateUser, controller.createUser);
  router.get('/:id', controller.getUser);
  router.put('/:id', validateUpdateUser, controller.updateUser);
  router.patch('/:id', validateUpdateUser, controller.updateUser);
  router.delete('/:id', controller.deleteUser);

  router.get('/:id/addresses', controller.listAddresses);
  router.post('/:id/addresses', validateAddress, controller.addAddress);
  router.put('/:id/addresses/:addressId', controller.updateAddress);
  router.patch('/:id/addresses/:addressId', controller.updateAddress);
  router.delete('/:id/addresses/:addressId', controller.deleteAddress);

  return router;
}

module.exports = { createUserRoutes };
