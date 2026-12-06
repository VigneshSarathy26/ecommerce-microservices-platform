const http = require('node:http');
const express = require('express');
const request = require('supertest');
const { createApp } = require('../../src/app');
const { JwtService } = require('../../src/services/jwtService');

function startStubServer(handler) {
  return new Promise((resolve) => {
    const srv = express();
    srv.use(express.json());
    srv.use(handler);
    const httpServer = http.createServer(srv);
    httpServer.listen(0, '127.0.0.1', () => {
      const { port } = httpServer.address();
      resolve({
        url: `http://127.0.0.1:${port}`,
        close: () => new Promise((r) => httpServer.close(r)),
      });
    });
  });
}

describe('API Gateway Live HTTP Proxy E2E Workflow', () => {
  test('proxies public auth login and authenticated cart request over real HTTP', async () => {
    const secret = 'e2e-gateway-secret';
    const jwt = new JwtService({ secret });

    const authStub = await startStubServer((req, res) => {
      if (req.method === 'POST' && req.path === '/api/auth/login') {
        const token = jwt.sign({
          sub: 'user-e2e-1',
          email: req.body.email,
          role: 'customer',
          type: 'access',
        });
        return res.status(200).json({ accessToken: token });
      }
      return res.status(404).json({ error: 'Not found' });
    });

    const cartStub = await startStubServer((req, res) => {
      return res.status(201).json({
        userId: req.headers['x-user-id'],
        addedProduct: req.body.productId,
        correlationId: req.headers['x-correlation-id'],
      });
    });

    try {
      const gateway = createApp({
        jwtConfig: { secret },
        env: {
          AUTH_SERVICE_URL: authStub.url,
          CART_SERVICE_URL: cartStub.url,
        },
      });

      const loginRes = await request(gateway)
        .post('/api/auth/login')
        .send({ email: 'buyer@example.com', password: 'Password123!' });
      expect(loginRes.status).toBe(200);
      const { accessToken } = loginRes.body;

      const cartRes = await request(gateway)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ productId: 'prod-99', quantity: 1 });
      expect(cartRes.status).toBe(201);
      expect(cartRes.body.userId).toBe('user-e2e-1');
      expect(cartRes.body.addedProduct).toBe('prod-99');
      expect(cartRes.body.correlationId).toBeTruthy();
    } finally {
      await authStub.close();
      await cartStub.close();
    }
  });
});
