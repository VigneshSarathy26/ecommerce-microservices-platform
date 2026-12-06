# Event Contracts

All asynchronous domain events are published to Apache Kafka using a standard envelope (`eventId`, `eventType`, `occurredAt`, `version`, `correlationId`, `data`) and validated against JSON Schemas in `messaging/schemas/`.

## Topic & Ownership Matrix

| Topic | Producer | Consumers | Purpose | Schema |
|---|---|---|---|---|
| `order.created` | `order-service` | `inventory-service`, `analytics-service`, `notification-service` | Starts order fulfillment Saga | [order-created.schema.json](../schemas/order-created.schema.json) |
| `order.confirmed` | `order-service` | `shipping-service`, `notification-service`, `analytics-service` | Marks order ready for shipment | — |
| `order.cancelled` | `order-service` | `inventory-service`, `payment-service`, `notification-service`, `analytics-service` | Triggers Saga compensation | — |
| `payment.initiated` | `payment-service` | `analytics-service` | Tracks payment start | — |
| `payment.completed` | `payment-service` | `order-service`, `notification-service`, `analytics-service` | Confirms payment capture | [payment-completed.schema.json](../schemas/payment-completed.schema.json) |
| `payment.failed` | `payment-service` | `order-service`, `inventory-service`, `notification-service` | Cancels order & releases stock | — |
| `inventory.reserved` | `inventory-service` | `payment-service`, `order-service` | Confirms stock reservation | [inventory-reserved.schema.json](../schemas/inventory-reserved.schema.json) |
| `inventory.released` | `inventory-service` | `analytics-service` | Confirms stock compensation | — |
| `shipment.created` | `shipping-service` | `order-service`, `notification-service` | Provides carrier & tracking info | [shipment-created.schema.json](../schemas/shipment-created.schema.json) |
| `delivery.completed` | `shipping-service` | `order-service`, `notification-service`, `analytics-service` | Marks order delivered | — |
| `refund.initiated` | `return-refund-service` | `payment-service`, `notification-service` | Requests payment refund | [refund-initiated.schema.json](../schemas/refund-initiated.schema.json) |
| `refund.completed` | `payment-service` | `return-refund-service`, `notification-service`, `analytics-service` | Finalizes return & refund status | — |

## Delivery & Resilience Guarantees

- **Transactional Outbox:** Producers persist domain changes and outbox rows in the same local database transaction before publishing to Kafka.
- **Idempotency:** Consumers deduplicate by `eventId` and key messages by `orderId` to preserve partition ordering.
- **Dead Letter Queues:** Failed messages after 3 exponential backoff retries are routed to `<topic>.dlq`.
