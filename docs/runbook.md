# Operations Runbook

## 1. Local Startup & Teardown

```bash
# Start all infrastructure and 18 microservices
./scripts/dev-up.sh

# Seed test users and search index
./scripts/seed-data.sh

# Stop services (preserve database volumes)
./scripts/dev-down.sh

# Stop services and wipe volumes
./scripts/dev-down.sh --volumes
```

## 2. Running Test Suites

```bash
# Run unit & integration tests across Go, Python, and Node.js services
./scripts/run-all-tests.sh

# Include Playwright E2E tests against http://localhost:8080
RUN_E2E=true ./scripts/run-all-tests.sh

# Performance tests (k6)
k6 run tests/performance/product-search.js
k6 run tests/performance/checkout.js
k6 run tests/performance/load-test.js

# API Security checks
./tests/security/api-security/security-checks.sh
```

## 3. Troubleshooting Common Incidents

### Service Fails `/ready` Probe
1. Check container status: `docker compose ps`
2. Inspect container stdout logs: `docker compose logs -f <service-name>`
3. Inspect persistent application log files on host: `./logs/<service-name>.log` (inside container: `/var/log/ecommerce/<service-name>.log`, or `storefront-ui.access.log` / `storefront-ui.error.log` for Nginx).
4. Verify target database health (`postgres`, `mongodb`, `elasticsearch`, `clickhouse`, or `redis`).

### Inventory Reservation Drift After Payment Failure
- `inventory-service` enforces idempotent `reserve` (`order_id` + `sku`) and idempotent `release`.
- Re-sending `POST /api/inventory/release` with the same `order_id` and `sku` safely returns the existing `RELEASED` state without double-incrementing available stock.

### Duplicate Customer Notifications
- `notification-service` deduplicates by `event_id`.
- Verify incoming Kafka/HTTP event payloads include deterministic `event_id` values.

### Monitoring Endpoints
- **Prometheus**: `http://localhost:9090`
- **Grafana**: `http://localhost:3000` (default `admin` / `admin`)
- **Loki**: `http://localhost:3100`
- **Jaeger UI**: `http://localhost:16686`
