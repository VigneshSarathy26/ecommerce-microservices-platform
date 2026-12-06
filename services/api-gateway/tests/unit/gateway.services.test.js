const { buildDefaultRoutes, matchRoute, isPublicRequest } = require('../../src/models/routeConfig');
const { JwtService } = require('../../src/services/jwtService');
const { InMemoryRateLimitRepository } = require('../../src/repositories/rateLimitRepository');
const { RateLimitService } = require('../../src/services/rateLimitService');
const { ProxyService } = require('../../src/services/proxyService');

describe('API Gateway Unit Tests', () => {
  test('matches route prefixes and distinguishes public vs protected methods', () => {
    const routes = buildDefaultRoutes({ PRODUCT_SERVICE_URL: 'http://products:3003' });
    const productRoute = matchRoute('/api/products/123', routes);
    expect(productRoute.name).toBe('product-service');
    expect(productRoute.target).toBe('http://products:3003');
    expect(isPublicRequest(productRoute, 'GET')).toBe(true);
    expect(isPublicRequest(productRoute, 'POST')).toBe(false);

    const authRoute = matchRoute('/api/auth/login', routes);
    expect(isPublicRequest(authRoute, 'POST')).toBe(true);

    const cartRoute = matchRoute('/api/cart/u-1', routes);
    expect(isPublicRequest(cartRoute, 'GET')).toBe(false);
  });

  test('signs and verifies HS256 JWT tokens', () => {
    const jwt = new JwtService({ secret: 'gw-secret' });
    const token = jwt.sign({ sub: 'u-1', email: 'a@b.com', role: 'customer', type: 'access' }, 60);
    const decoded = jwt.verify(token);
    expect(decoded.sub).toBe('u-1');
    expect(decoded.email).toBe('a@b.com');
  });

  test('enforces rate limits per client key', async () => {
    const repo = new InMemoryRateLimitRepository();
    const limiter = new RateLimitService({ repository: repo, windowMs: 10000, maxRequests: 2 });

    const r1 = await limiter.consume('ip-1');
    const r2 = await limiter.consume('ip-1');
    const r3 = await limiter.consume('ip-1');

    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(1);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);
    expect(r3.allowed).toBe(false);
    expect(r3.remaining).toBe(0);
  });

  test('ProxyService builds target URL and handles upstream failure', async () => {
    const routes = buildDefaultRoutes({ CART_SERVICE_URL: 'http://cart:3006' });
    const failingClient = jest.fn().mockRejectedValue(new Error('ECONNREFUSED'));
    const proxy = new ProxyService({ routes, httpClient: failingClient });

    await expect(
      proxy.forward({
        method: 'GET',
        path: '/api/cart/u1',
        originalUrl: '/api/cart/u1?full=true',
        headers: {},
        user: { sub: 'u1', email: 'u1@example.com', role: 'customer' },
      })
    ).rejects.toMatchObject({ statusCode: 502, code: 'BAD_GATEWAY' });

    expect(failingClient).toHaveBeenCalledWith(
      'http://cart:3006/api/cart/u1?full=true',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          'x-user-id': 'u1',
          'x-user-email': 'u1@example.com',
          'x-user-role': 'customer',
        }),
      })
    );
  });
});
