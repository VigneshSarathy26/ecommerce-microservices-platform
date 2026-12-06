import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

export const options = {
  stages: [
    { duration: '30s', target: 50 },
    { duration: '1m', target: 100 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<300'],
  },
};

const QUERIES = ['Laptop', 'Headphones', 'Keyboard', 'Monitor', 'Electronics'];

export default function () {
  const term = QUERIES[Math.floor(Math.random() * QUERIES.length)];
  const res = http.get(`${BASE_URL}/api/search?q=${encodeURIComponent(term)}`);

  check(res, {
    'search status is 200': (r) => r.status === 200,
    'search latency < 300ms': (r) => r.timings.duration < 300,
    'results array present': (r) => Array.isArray(r.json('results')),
  });

  sleep(1);
}
