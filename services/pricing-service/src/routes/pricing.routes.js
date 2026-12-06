const express = require('express');

function createPricingRoutes(pricingController) {
  const router = express.Router();

  router.post('/calculate', pricingController.calculatePrice);
  router.post('/rules', pricingController.createRule);
  router.get('/rules', pricingController.listRules);
  router.get('/rules/:id', pricingController.getRule);
  router.put('/rules/:id', pricingController.updateRule);
  router.patch('/rules/:id', pricingController.updateRule);
  router.delete('/rules/:id', pricingController.deleteRule);

  return router;
}

module.exports = { createPricingRoutes };
