const { createAuthUser, toPublicUser } = require('../models/authModel');
const { hashPassword, verifyPassword } = require('./passwordService');
const { AppError } = require('../middleware/errorHandler');

class AuthService {
  constructor({ repository, tokenService }) {
    this.repository = repository;
    this.tokenService = tokenService;
  }

  async _issueTokenPair(user) {
    const access = this.tokenService.signAccessToken(user);
    const refresh = this.tokenService.signRefreshToken(user);
    await this.repository.saveRefreshToken({
      tokenId: refresh.tokenId,
      userId: user.id,
      expiresAt: refresh.expiresAt,
    });

    return {
      accessToken: access.token,
      refreshToken: refresh.token,
      tokenType: 'Bearer',
      expiresIn: access.expiresIn,
    };
  }

  async register({ email, password, name, role }) {
    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await this.repository.findUserByEmail(normalizedEmail);
    if (existing) {
      throw new AppError('User with this email already exists', 409, 'EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = hashPassword(password);
    const userEntity = createAuthUser({
      email: normalizedEmail,
      passwordHash,
      name,
      role,
    });

    let createdUser;
    try {
      createdUser = await this.repository.createUser(userEntity);
    } catch (err) {
      if (err.code === '23505') {
        throw new AppError('User with this email already exists', 409, 'EMAIL_ALREADY_EXISTS');
      }
      throw err;
    }

    const tokens = await this._issueTokenPair(createdUser);
    return {
      user: toPublicUser(createdUser),
      ...tokens,
    };
  }

  async login({ email, password }) {
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await this.repository.findUserByEmail(normalizedEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }
    if (!user.isActive) {
      throw new AppError('User account is inactive', 403, 'ACCOUNT_INACTIVE');
    }

    const tokens = await this._issueTokenPair(user);
    return {
      user: toPublicUser(user),
      ...tokens,
    };
  }

  async refresh({ refreshToken }) {
    let payload;
    try {
      payload = this.tokenService.verify(refreshToken);
    } catch (err) {
      throw new AppError(err.message || 'Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }

    if (payload.type !== 'refresh' || !payload.jti) {
      throw new AppError('Invalid token type', 401, 'INVALID_REFRESH_TOKEN');
    }

    const storedToken = await this.repository.findRefreshToken(payload.jti);
    if (!storedToken || storedToken.revoked) {
      throw new AppError('Refresh token has been revoked or does not exist', 401, 'REFRESH_TOKEN_REVOKED');
    }

    if (new Date(storedToken.expiresAt).getTime() <= Date.now()) {
      throw new AppError('Refresh token has expired', 401, 'REFRESH_TOKEN_EXPIRED');
    }

    const user = await this.repository.findUserById(payload.sub);
    if (!user || !user.isActive) {
      throw new AppError('User not found or inactive', 401, 'USER_UNAVAILABLE');
    }

    await this.repository.revokeRefreshToken(payload.jti);
    const tokens = await this._issueTokenPair(user);
    return {
      user: toPublicUser(user),
      ...tokens,
    };
  }

  async verify(token) {
    if (!token) {
      throw new AppError('Access token is required', 401, 'TOKEN_MISSING');
    }

    let payload;
    try {
      payload = this.tokenService.verify(token);
    } catch (err) {
      throw new AppError(err.message || 'Invalid access token', 401, 'INVALID_TOKEN');
    }

    if (payload.type !== 'access') {
      throw new AppError('Invalid token type', 401, 'INVALID_TOKEN');
    }

    const user = await this.repository.findUserById(payload.sub);
    if (!user || !user.isActive) {
      throw new AppError('User not found or inactive', 401, 'USER_UNAVAILABLE');
    }

    return {
      valid: true,
      user: toPublicUser(user),
      claims: {
        sub: payload.sub,
        email: payload.email,
        role: payload.role,
        exp: payload.exp,
        iat: payload.iat,
      },
    };
  }

  async logout({ refreshToken }) {
    if (!refreshToken) {
      return { loggedOut: true };
    }
    try {
      const payload = this.tokenService.verify(refreshToken);
      if (payload.jti) {
        await this.repository.revokeRefreshToken(payload.jti);
      }
    } catch {
      // Logout remains idempotent even for expired tokens
    }
    return { loggedOut: true };
  }
}

module.exports = { AuthService };
