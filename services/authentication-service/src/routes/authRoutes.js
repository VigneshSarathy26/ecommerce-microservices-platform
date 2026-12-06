const express = require('express');
const {
  validateRegister,
  validateLogin,
  validateRefresh,
} = require('../middleware/validation');

function createAuthRoutes(controller) {
  const router = express.Router();

  router.post('/register', validateRegister, controller.register);
  router.post('/login', validateLogin, controller.login);
  router.post('/refresh', validateRefresh, controller.refresh);
  router.post('/verify', controller.verify);
  router.get('/verify', controller.verify);
  router.post('/logout', controller.logout);

  return router;
}

module.exports = { createAuthRoutes };
