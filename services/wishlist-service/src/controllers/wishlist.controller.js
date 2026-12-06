class WishlistController {
  constructor(wishlistService) {
    this.wishlistService = wishlistService;
  }

  getWishlist = async (req, res, next) => {
    try {
      const wishlist = await this.wishlistService.getWishlist(req.params.userId);
      res.status(200).json({ wishlist });
    } catch (err) {
      next(err);
    }
  };

  addItem = async (req, res, next) => {
    try {
      const wishlist = await this.wishlistService.addItem(req.body);
      res.status(201).json({ wishlist });
    } catch (err) {
      next(err);
    }
  };

  removeItem = async (req, res, next) => {
    try {
      const userId = req.body?.userId || req.query?.userId || req.params?.userId;
      const productId = req.body?.productId || req.query?.productId || req.params?.productId;
      const wishlist = await this.wishlistService.removeItem({ userId, productId });
      res.status(200).json({ wishlist });
    } catch (err) {
      next(err);
    }
  };

  clearWishlist = async (req, res, next) => {
    try {
      const wishlist = await this.wishlistService.clearWishlist(req.params.userId);
      res.status(200).json({ wishlist });
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { WishlistController };
