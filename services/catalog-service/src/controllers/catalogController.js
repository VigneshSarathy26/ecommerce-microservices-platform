class CatalogController {
  constructor({ catalogService, repository }) {
    this.catalogService = catalogService;
    this.repository = repository;
  }

  listCategories = async (req, res, next) => {
    try {
      const result = await this.catalogService.listCategories(req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  getCategory = async (req, res, next) => {
    try {
      const category = await this.catalogService.getCategory(req.params.id);
      res.status(200).json(category);
    } catch (err) {
      next(err);
    }
  };

  createCategory = async (req, res, next) => {
    try {
      const category = await this.catalogService.createCategory(req.body);
      res.status(201).json(category);
    } catch (err) {
      next(err);
    }
  };

  updateCategory = async (req, res, next) => {
    try {
      const category = await this.catalogService.updateCategory(req.params.id, req.body);
      res.status(200).json(category);
    } catch (err) {
      next(err);
    }
  };

  deleteCategory = async (req, res, next) => {
    try {
      const force = req.query.force === 'true';
      const result = await this.catalogService.deleteCategory(req.params.id, { force });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  listBrands = async (req, res, next) => {
    try {
      const result = await this.catalogService.listBrands(req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  getBrand = async (req, res, next) => {
    try {
      const brand = await this.catalogService.getBrand(req.params.id);
      res.status(200).json(brand);
    } catch (err) {
      next(err);
    }
  };

  createBrand = async (req, res, next) => {
    try {
      const brand = await this.catalogService.createBrand(req.body);
      res.status(201).json(brand);
    } catch (err) {
      next(err);
    }
  };

  updateBrand = async (req, res, next) => {
    try {
      const brand = await this.catalogService.updateBrand(req.params.id, req.body);
      res.status(200).json(brand);
    } catch (err) {
      next(err);
    }
  };

  deleteBrand = async (req, res, next) => {
    try {
      const result = await this.catalogService.deleteBrand(req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  health = (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'catalog-service',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  };

  ready = async (req, res) => {
    try {
      await this.repository.ping();
      res.status(200).json({
        status: 'ready',
        service: 'catalog-service',
        dependencies: { database: 'up' },
      });
    } catch (err) {
      res.status(503).json({
        status: 'not_ready',
        service: 'catalog-service',
        dependencies: { database: 'down' },
        error: err.message,
      });
    }
  };
}

module.exports = { CatalogController };
