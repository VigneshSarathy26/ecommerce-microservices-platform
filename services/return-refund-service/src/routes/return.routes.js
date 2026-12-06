const express = require('express');

function createReturnRoutes(returnController) {
  const router = express.Router();

  router.post('/', returnController.requestReturn);
  router.get('/', returnController.listReturns);
  router.get('/:id', returnController.getReturn);
  router.post('/:id/inspect', returnController.inspectReturn);
  router.post('/:id/approve', returnController.approveReturn);
  router.post('/:id/reject', returnController.rejectReturn);
  router.post('/:id/refund', returnController.initiateRefund);

  return router;
}

module.exports = { createReturnRoutes };
