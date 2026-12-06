# API Reference

All external requests enter through the **API Gateway** (`http://localhost:8080`) or directly hit a microservice port in local development.

## Standard Operational Endpoints (All Services)

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Liveness check (`200 OK`) |
| `GET` | `/ready` | Dependency readiness check (`200 OK` / `503 Service Unavailable`) |
| `GET` | `/metrics` | Prometheus metrics exposition |

## Application Log Paths

All 18 microservices and `storefront-ui` write structured logs to both `stdout` and a persistent log file:

- **Container log directory:** `/var/log/ecommerce/` (configurable via `LOG_DIR` or explicit `LOG_FILE`)
- **Service log files:** `/var/log/ecommerce/<service-name>.log` (e.g., `/var/log/ecommerce/api-gateway.log`, `/var/log/ecommerce/order-service.log`)
- **Storefront UI (Nginx):** `/var/log/ecommerce/storefront-ui.access.log` and `/var/log/ecommerce/storefront-ui.error.log`
- **Local Docker Compose host path:** `./logs/<service-name>.log` (bind-mounted via `./logs:/var/log/ecommerce`)

## Inventory Service (`:3005`)

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/inventory` | List tracked SKUs (optional `?warehouse=`) |
| `GET` | `/api/inventory/{sku}` | Get stock counts for a SKU |
| `POST` | `/api/inventory/reserve` | Idempotently reserve stock (`order_id`, `sku`, `quantity`) |
| `POST` | `/api/inventory/release` | Idempotently release reserved stock (`reservation_id` or `order_id` + `sku`) |

## Shipping Service (`:3009`)

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/shipping` | List shipments (optional `?order_id=` & `?status=`) |
| `GET` | `/api/shipping/{id}` | Retrieve shipment and tracking number |
| `POST` | `/api/shipping` | Create shipment (`order_id`, `user_id`, `carrier`, `address`) |
| `PATCH` | `/api/shipping/{id}/status` | Transition status (`CREATED` → `PICKED_UP` → `IN_TRANSIT` → `OUT_FOR_DELIVERY` → `DELIVERED`) |

## Notification Service (`:3010`)

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/notifications` | List notifications (`?user_id=`, `?channel=`, `?status=`) |
| `GET` | `/api/notifications/{id}` | Fetch notification by ID |
| `POST` | `/api/notifications` | Send notification (`EMAIL`, `SMS`, `PUSH`) with optional `event_id` deduplication |
| `POST` | `/api/notifications/events` | Process Kafka domain event (`OrderCreated`, `PaymentFailed`, `ShipmentCreated`, `RefundCompleted`) |

## Review Service (`:3011`)

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/reviews` | List reviews (`?product_id=`, `?user_id=`, `?min_rating=`) |
| `GET` | `/api/reviews/product/{product_id}/summary` | Aggregated average rating and star distribution |
| `GET` | `/api/reviews/{review_id}` | Get single review |
| `POST` | `/api/reviews` | Submit product review (enforces one review per user per product) |
| `PATCH` | `/api/reviews/{review_id}` | Update review rating/title/comment |
| `DELETE` | `/api/reviews/{review_id}` | Delete review |

## Search Service (`:3013`)

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/search` | Full-text search (`?q=`, `category`, `brand`, `min_price`, `max_price`, `in_stock`, `sort`, `page`, `size`) |
| `GET` | `/api/search/suggest` | Autocomplete suggestions (`?q=`, `limit`) |
| `POST` | `/api/search/index` | Index or update a product document |
| `DELETE` | `/api/search/index/{product_id}` | Remove product from search index |

## Analytics Service (`:3017`)

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/analytics/events` | Ingest domain event with `event_id` deduplication |
| `GET` | `/api/analytics/events` | List ingested analytical events |
| `GET` | `/api/analytics/summary` | Sales KPIs (`total_orders`, `completed_orders`, `total_revenue`, `average_order_value`, `refunds_total`) |
| `GET` | `/api/analytics/top-products` | Top-performing products by revenue and units sold |
