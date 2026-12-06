import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

export const options = {
  vus: 50,
  duration: '1m',
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  const orderId = `k6-ord-${__VU}-${__ITER}-${Date.now()}`;
  const headers = { 'Content-Type': 'application/json' };

  const invRes = http.get(`${BASE_URL}/api/inventory/SKU-HEADPHONES-002`);
  check(invRes, { 'inventory check 200': (r) => r.status === 200 });

  const reservePayload = JSON.stringify({
    order_id: orderId,
    sku: 'SKU-HEADPHONES-002',
    quantity: 1,
  });
  const reserveRes = http.post(`${BASE_URL}/api/inventory/reserve`, reservePayload, { headers });
  check(reserveRes, { 'reserve succeeded': (r) => r.status === 201 || r.status === 200 });

  const releasePayload = JSON.stringify({
    order_id: orderId,
    sku: 'SKU-HEADPHONES-002',
  });
  const releaseRes = http.post(`${BASE_URL}/api/inventory/release`, releasePayload, { headers });
  check(releaseRes, { 'release succeeded': (r) => r.status === 200 });

  sleep(0.5);
}
