const { randomUUID } = require('node:crypto');
const { matchRoute } = require('../models/routeConfig');
const { AppError } = require('../middleware/errorHandler');

const HOP_BY_HOP_HEADERS = new Set([
  'host',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailers',
  'transfer-encoding',
  'upgrade',
  'content-length',
]);

class ProxyService {
  constructor({ routes, httpClient = globalThis.fetch, timeoutMs = 10_000 } = {}) {
    this.routes = routes;
    this.httpClient = httpClient;
    this.timeoutMs = timeoutMs;
  }

  resolveRoute(pathname) {
    return matchRoute(pathname, this.routes);
  }

  buildTargetUrl(route, originalUrl) {
    const base = route.target.replace(/\/+$/, '');
    return `${base}${originalUrl}`;
  }

  buildForwardHeaders(req) {
    const headers = {};
    for (const [key, value] of Object.entries(req.headers || {})) {
      const lower = key.toLowerCase();
      if (!HOP_BY_HOP_HEADERS.has(lower) && value !== undefined) {
        headers[lower] = Array.isArray(value) ? value.join(', ') : String(value);
      }
    }

    headers['x-correlation-id'] = req.headers['x-correlation-id'] || randomUUID();
    headers['x-forwarded-for'] = req.ip || req.socket?.remoteAddress || '127.0.0.1';

    if (req.user) {
      headers['x-user-id'] = String(req.user.sub || req.user.id || '');
      if (req.user.email) headers['x-user-email'] = String(req.user.email);
      if (req.user.role) headers['x-user-role'] = String(req.user.role);
    }

    return headers;
  }

  async forward(req) {
    const route = this.resolveRoute(req.path);
    if (!route) {
      throw new AppError(`No upstream service configured for ${req.path}`, 404, 'ROUTE_NOT_FOUND');
    }

    const targetUrl = this.buildTargetUrl(route, req.originalUrl);
    const headers = this.buildForwardHeaders(req);
    const method = req.method.toUpperCase();

    const fetchOptions = {
      method,
      headers,
      signal: AbortSignal.timeout(this.timeoutMs),
    };

    if (!['GET', 'HEAD'].includes(method) && req.body !== undefined) {
      if (Buffer.isBuffer(req.body) || typeof req.body === 'string') {
        fetchOptions.body = req.body;
      } else if (Object.keys(req.body).length > 0) {
        fetchOptions.body = JSON.stringify(req.body);
        if (!headers['content-type']) {
          headers['content-type'] = 'application/json';
        }
      }
    }

    let upstreamRes;
    try {
      upstreamRes = await this.httpClient(targetUrl, fetchOptions);
    } catch (err) {
      if (err.name === 'TimeoutError' || err.name === 'AbortError') {
        throw new AppError(`Upstream ${route.name} timed out`, 504, 'GATEWAY_TIMEOUT');
      }
      throw new AppError(`Upstream ${route.name} unreachable: ${err.message}`, 502, 'BAD_GATEWAY');
    }

    const responseHeaders = {};
    if (upstreamRes.headers && typeof upstreamRes.headers.forEach === 'function') {
      upstreamRes.headers.forEach((val, key) => {
        if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
          responseHeaders[key] = val;
        }
      });
    }

    const text = await upstreamRes.text();
    let parsedBody = text;
    const contentType = responseHeaders['content-type'] || '';
    if (contentType.includes('application/json') && text) {
      try {
        parsedBody = JSON.parse(text);
      } catch {
        parsedBody = text;
      }
    }

    return {
      status: upstreamRes.status,
      headers: responseHeaders,
      body: parsedBody,
    };
  }
}

module.exports = { ProxyService };
