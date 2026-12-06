class CouponController {
  constructor(couponService) {
    this.couponService = couponService;
  }

  createCoupon = async (req, res, next) => {
    try {
      const coupon = await this.couponService.createCoupon(req.body);
      res.status(201).json({ coupon });
    } catch (err) {
      next(err);
    }
  };

  listCoupons = async (req, res, next) => {
    try {
      const { isActive, discountType } = req.query;
      const coupons = await this.couponService.listCoupons({ isActive, discountType });
      res.status(200).json({ coupons, count: coupons.length });
    } catch (err) {
      next(err);
    }
  };

  getCoupon = async (req, res, next) => {
    try {
      const coupon = await this.couponService.getCouponById(req.params.id);
      res.status(200).json({ coupon });
    } catch (err) {
      next(err);
    }
  };

  updateCoupon = async (req, res, next) => {
    try {
      const coupon = await this.couponService.updateCoupon(req.params.id, req.body || {});
      res.status(200).json({ coupon });
    } catch (err) {
      next(err);
    }
  };

  deleteCoupon = async (req, res, next) => {
    try {
      const result = await this.couponService.deleteCoupon(req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  validateCoupon = async (req, res, next) => {
    try {
      const result = await this.couponService.validateCoupon(req.body || {});
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  applyCoupon = async (req, res, next) => {
    try {
      const result = await this.couponService.applyCoupon(req.body || {});
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { CouponController };
