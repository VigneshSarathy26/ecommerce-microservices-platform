const express = require('express');

function createCouponRoutes(couponController) {
  const router = express.Router();

  router.post('/validate', couponController.validateCoupon);
  router.post('/apply', couponController.applyCoupon);
  router.post('/', couponController.createCoupon);
  router.get('/', couponController.listCoupons);
  router.get('/:id', couponController.getCoupon);
  router.put('/:id', couponController.updateCoupon);
  router.patch('/:id', couponController.updateCoupon);
  router.delete('/:id', couponController.deleteCoupon);

  return router;
}

module.exports = { createCouponRoutes };
