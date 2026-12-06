const request = require('supertest');
const { createApp } = require('../../src/app');
const { JwtService } = require('../../src/services/jwtService');

function makeMockHttpClient(handler) {
  return async (url, init) => {
    const result = await handler(url, init);
    const bodyText =
      typeof result.body === 'string' ? result.body : JSON.stringify(result.body ?? {});
    return {
      status: result.status || 200,
      headers: new Map(
        Object.entries({
          'content-type': 'application/json',
          ...(result.headers || {}),
        })
      ),
      text: async () => bodyText,
    };
  };
}

describe('API Gateway Integration Tests', () => {
  const secret = 'gateway-int-secret';
  const jwtService = new JwtService({ secret });

  test('health, ready, metrics, and route discovery endpoints work', async () => {
    const app = createApp({ jwtConfig: { secret } });

    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
    expect(health.body.service).toBe('api-gateway');

    const ready = await request(app).get('/ready');
    expect(ready.status).toBe(200);

    const metrics = await request(app).get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('http_requests_total');

    const routes = await request(app).get('/api/gateway/routes');
    expect(routes.status).toBe(200);
    expect(routes.body.routes.length).toBeGreaterThanOrEqual(6);
  });

  test('blocks protected routes without valid JWT and forwards authenticated requests', async () => {
    const httpClient = makeMockHttpClient((url, init) => ({
      status: 200,
      body: {
        proxiedTo: url,
        forwardedUserId: init.headers['x-user-id'],
        forwardedRole: init.headers['x-user-role'],
      },
    }));

    const app = createApp({
      jwtConfig: { secret },
      httpClient,
      env: { CART_SERVICE_URL: 'http://cart-service:3006' },
    });

    const unauth = await request(app).get('/api/cart/u-1');
    expect(unauth.status).toBe(401);
    expect(unauth.body.error.code).toBe('UNAUTHORIZED');

    const token = jwtService.sign({
      sub: 'u-1',
      email: 'shopper@example.com',
      role: 'customer',
      type: 'access',
    });

    const authRes = await request(app)
      .get('/api/cart/u-1')
      .set('Authorization', `Bearer ${token}`);
    expect(authRes.status).toBe(200);
    expect(authRes.body).toEqual({
      proxiedTo: 'http://cart-service:3006/api/cart/u-1',
      forwardedUserId: 'u-1',
      forwardedRole: 'customer',
    });
  });

  test('allows public GET /api/products without token and enforces rate limiting', async () => {
    const httpClient = makeMockHttpClient(() => ({
      status: 200,
      body: { data: [] },
    }));

    const app = createApp({
      jwtConfig: { secret },
      rateLimitConfig: { windowMs: 60_000, maxRequests: 2 },
      httpClient,
    });

    const res1 = await request(app).get('/api/products');
    expect(res1.status).toBe(200);
    expect(res1.headers['x-ratelimit-limit']).toBe('2');
    expect(res1.headers['x-ratelimit-remaining']).toBe('1');

    const res2 = await request(app).get('/api/products');
    expect(res2.status).toBe(200);
    expect(res2.headers['x-ratelimit-remaining']).toBe('0');

    const res3 = await request(app).get('/api/products');
    expect(res3.status).toBe(429);
    expect(res3.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
    expect(res3.headers['retry-after']).toBeDefined();
  });
});
