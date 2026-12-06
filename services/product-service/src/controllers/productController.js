class ProductController {
  constructor({ productService, repository }) {
    this.productService = productService;
    this.repository = repository;
  }

  listProducts = async (req, res, next) => {
    try {
      const result = await this.productService.listProducts(req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  getProduct = async (req, res, next) => {
    try {
      const product = await this.productService.getProductById(req.params.id);
      res.status(200).json(product);
    } catch (err) {
      next(err);
    }
  };

  createProduct = async (req, res, next) => {
    try {
      const product = await this.productService.createProduct(req.body);
      res.status(201).json(product);
    } catch (err) {
      next(err);
    }
  };

  updateProduct = async (req, res, next) => {
    try {
      const product = await this.productService.updateProduct(req.params.id, req.body);
      res.status(200).json(product);
    } catch (err) {
      next(err);
    }
  };

  adjustStock = async (req, res, next) => {
    try {
      const product = await this.productService.adjustStock(req.params.id, req.body);
      res.status(200).json(product);
    } catch (err) {
      next(err);
    }
  };

  deleteProduct = async (req, res, next) => {
    try {
      const result = await this.productService.deleteProduct(req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  health = (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'product-service',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  };

  ready = async (req, res) => {
    try {
      await this.repository.ping();
      res.status(200).json({
        status: 'ready',
        service: 'product-service',
        dependencies: { database: 'up' },
      });
    } catch (err) {
      res.status(503).json({
        status: 'not_ready',
        service: 'product-service',
        dependencies: { database: 'down' },
        error: err.message,
      });
    }
  };
}

module.exports = { ProductController };
