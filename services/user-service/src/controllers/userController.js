class UserController {
  constructor({ userService, repository }) {
    this.userService = userService;
    this.repository = repository;
  }

  listUsers = async (req, res, next) => {
    try {
      const result = await this.userService.listUsers(req.query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  getUser = async (req, res, next) => {
    try {
      const user = await this.userService.getUserById(req.params.id);
      res.status(200).json(user);
    } catch (err) {
      next(err);
    }
  };

  createUser = async (req, res, next) => {
    try {
      const user = await this.userService.createUser(req.body);
      res.status(201).json(user);
    } catch (err) {
      next(err);
    }
  };

  updateUser = async (req, res, next) => {
    try {
      const user = await this.userService.updateUser(req.params.id, req.body);
      res.status(200).json(user);
    } catch (err) {
      next(err);
    }
  };

  deleteUser = async (req, res, next) => {
    try {
      const result = await this.userService.deleteUser(req.params.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  listAddresses = async (req, res, next) => {
    try {
      const addresses = await this.userService.listAddresses(req.params.id);
      res.status(200).json({ data: addresses });
    } catch (err) {
      next(err);
    }
  };

  addAddress = async (req, res, next) => {
    try {
      const address = await this.userService.addAddress(req.params.id, req.body);
      res.status(201).json(address);
    } catch (err) {
      next(err);
    }
  };

  updateAddress = async (req, res, next) => {
    try {
      const address = await this.userService.updateAddress(req.params.id, req.params.addressId, req.body);
      res.status(200).json(address);
    } catch (err) {
      next(err);
    }
  };

  deleteAddress = async (req, res, next) => {
    try {
      const result = await this.userService.deleteAddress(req.params.id, req.params.addressId);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  health = (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'user-service',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  };

  ready = async (req, res) => {
    try {
      await this.repository.ping();
      res.status(200).json({
        status: 'ready',
        service: 'user-service',
        dependencies: { database: 'up' },
      });
    } catch (err) {
      res.status(503).json({
        status: 'not_ready',
        service: 'user-service',
        dependencies: { database: 'down' },
        error: err.message,
      });
    }
  };
}

module.exports = { UserController };
