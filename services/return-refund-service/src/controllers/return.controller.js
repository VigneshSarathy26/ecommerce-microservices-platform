class ReturnController {
  constructor(returnService) {
    this.returnService = returnService;
  }

  requestReturn = async (req, res, next) => {
    try {
      const returnRecord = await this.returnService.requestReturn(req.body);
      res.status(201).json({ returnRequest: returnRecord });
    } catch (err) {
      next(err);
    }
  };

  listReturns = async (req, res, next) => {
    try {
      const { orderId, userId, status } = req.query;
      const returns = await this.returnService.listReturns({ orderId, userId, status });
      res.status(200).json({ returnRequests: returns, count: returns.length });
    } catch (err) {
      next(err);
    }
  };

  getReturn = async (req, res, next) => {
    try {
      const returnRecord = await this.returnService.getReturnById(req.params.id);
      res.status(200).json({ returnRequest: returnRecord });
    } catch (err) {
      next(err);
    }
  };

  inspectReturn = async (req, res, next) => {
    try {
      const returnRecord = await this.returnService.inspectReturn(
        req.params.id,
        req.body || {}
      );
      res.status(200).json({ returnRequest: returnRecord });
    } catch (err) {
      next(err);
    }
  };

  approveReturn = async (req, res, next) => {
    try {
      const returnRecord = await this.returnService.approveReturn(
        req.params.id,
        req.body || {}
      );
      res.status(200).json({ returnRequest: returnRecord });
    } catch (err) {
      next(err);
    }
  };

  rejectReturn = async (req, res, next) => {
    try {
      const returnRecord = await this.returnService.rejectReturn(
        req.params.id,
        req.body || {}
      );
      res.status(200).json({ returnRequest: returnRecord });
    } catch (err) {
      next(err);
    }
  };

  initiateRefund = async (req, res, next) => {
    try {
      const returnRecord = await this.returnService.initiateRefund(
        req.params.id,
        req.body || {}
      );
      res.status(200).json({ returnRequest: returnRecord });
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { ReturnController };
