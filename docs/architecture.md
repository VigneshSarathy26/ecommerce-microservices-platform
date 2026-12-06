# Architecture Overview

The **E-Commerce Microservices Platform** is composed of **18 independent microservices** adhering to the **Database-per-Service** and **Event-Driven Saga** architectural patterns.

## Service Inventory & Technology Mapping

| Service | Port | Runtime | Data Store | Messaging |
|---|---|---|---|---|
| `api-gateway` | 8080 | Node.js | Redis | — |
| `authentication-service` | 3001 | Node.js | PostgreSQL (`auth_db`) | — |
| `user-service` | 3002 | Node.js | PostgreSQL (`user_db`) | — |
| `product-service` | 3003 | Node.js | MongoDB (`product_db`) | Kafka |
| `catalog-service` | 3004 | Node.js | MongoDB (`catalog_db`) | — |
| `inventory-service` | 3005 | Go 1.22 | PostgreSQL (`inventory_db`) | Kafka |
| `cart-service` | 3006 | Node.js | Redis | — |
| `order-service` | 3007 | Node.js | PostgreSQL (`order_db`) | Kafka |
| `payment-service` | 3008 | Node.js | PostgreSQL (`payment_db`) | Kafka |
| `shipping-service` | 3009 | Go 1.22 | PostgreSQL (`shipping_db`) | Kafka |
| `notification-service` | 3010 | Python / FastAPI | MongoDB (`notification_db`) | Kafka |
| `review-service` | 3011 | Python / FastAPI | MongoDB (`review_db`) | — |
| `wishlist-service` | 3012 | Node.js | MongoDB (`wishlist_db`) | — |
| `search-service` | 3013 | Python / FastAPI | Elasticsearch | Kafka |
| `coupon-service` | 3014 | Node.js | PostgreSQL (`coupon_db`) | — |
| `pricing-service` | 3015 | Node.js | PostgreSQL (`pricing_db`) | — |
| `return-refund-service` | 3016 | Node.js | PostgreSQL (`return_db`) | Kafka |
| `analytics-service` | 3017 | Python / FastAPI | ClickHouse | Kafka |

## Event-Driven Saga Flows

### Order Checkout & Compensating Actions

```mermaid
sequenceDiagram
    participant Client
    participant Gateway as API Gateway
    participant Order as Order Service
    participant Inv as Inventory Service
    participant Pay as Payment Service
    participant Ship as Shipping Service
    participant Notify as Notification Service

    Client->>Gateway: POST /api/orders
    Gateway->>Order: Create Order (PENDING)
    Order-->>Inv: OrderCreated (Kafka)
    Inv-->>Pay: InventoryReserved (Kafka)
    alt Payment Succeeds
        Pay-->>Order: PaymentCompleted (Kafka)
        Pay-->>Ship: PaymentCompleted (Kafka)
        Ship-->>Notify: ShipmentCreated (Kafka)
    else Payment Fails
        Pay-->>Order: PaymentFailed (Kafka)
        Pay-->>Inv: PaymentFailed (Kafka)
        Inv->>Inv: Idempotent Stock Release
        Inv-->>Notify: InventoryReleased (Kafka)
    end
```

## Observability & Security

- **Health & Readiness**: Every service exposes `GET /health` (liveness) and `GET /ready` (dependency readiness).
- **Metrics**: Every service exposes `GET /metrics` in Prometheus text exposition format scraped by Prometheus (`9090`) and visualized in Grafana (`3000`).
- **Tracing**: Distributed traces flow via OpenTelemetry to Jaeger (`16686`).
- **Container Hardening**: Dockerfiles use multi-stage builds where applicable and execute under non-root users.

## Cloud Deployment Architecture

- **Azure Secure Infrastructure:** See [azure-architecture.md](./azure-architecture.md) for the VNet-isolated AKS, Private Endpoint (Blob Storage, Key Vault, ACR, Databases), public WAF ingress, and Azure Monitor architecture.
