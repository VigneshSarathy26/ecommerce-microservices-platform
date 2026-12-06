class PricingController {
  constructor(pricingService) {
    this.pricingService = pricingService;
  }

  calculatePrice = async (req, res, next) => {
    try {
      const quote = await this.pricingService.calculatePrice(req.body);
      res.status(200).json({ quote });
    } catch (err) {
      next(err);
    }
  };

  createRule = async (req, res, next) => {
    try {
      const rule = await this.pricingService.createRule(req.body);
      res.status(201).json({ rule });
    } catch (err) {
      next(err);
    }
  };

  listRules = async (req, res, next) => {
    try {
      const { ruleType, isActive, region } = req.query;
      const rules = await this.pricingService.listRules({ ruleType, isActive, region });
      res.status(200).json({ rules, count: rules.length });
    } catch (err) {
      next(err);
    }
  };

  getRule = async (req, res, next) => {
    try {
      const rule = await this.pricingService.getRuleById(req.params.id);
      res.status(200).json({ rule });
    } catch (err) {
      next(err);
    }
  };

  updateRule = async (req, res, next) => {
    try {
      const rule = await this.pricingService.updateRule(req.params.id, req.body || {});
      res.status(200).json({ rule });
    } catch (err) {
      next(err);
    }
  };

  deleteRule = async (req, res, next) => {
    try {
      const result = await this.pricingService.deleteRule(req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { PricingController };
