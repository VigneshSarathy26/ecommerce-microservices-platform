package model

import "time"

// InventoryItem represents stock levels for a product SKU.
type InventoryItem struct {
	SKU               string    `json:"sku"`
	ProductID         string    `json:"product_id"`
	ProductName       string    `json:"product_name"`
	WarehouseID       string    `json:"warehouse_id"`
	AvailableQuantity int       `json:"available_quantity"`
	ReservedQuantity  int       `json:"reserved_quantity"`
	ReorderThreshold  int       `json:"reorder_threshold"`
	UpdatedAt         time.Time `json:"updated_at"`
}

// ReservationStatus represents the lifecycle state of a stock reservation.
type ReservationStatus string

const (
	ReservationReserved ReservationStatus = "RESERVED"
	ReservationReleased ReservationStatus = "RELEASED"
)

// StockReservation tracks stock reserved for an order.
type StockReservation struct {
	ReservationID  string            `json:"reservation_id"`
	OrderID        string            `json:"order_id"`
	SKU            string            `json:"sku"`
	Quantity       int               `json:"quantity"`
	Status         ReservationStatus `json:"status"`
	IdempotencyKey string            `json:"idempotency_key,omitempty"`
	CreatedAt      time.Time         `json:"created_at"`
	UpdatedAt      time.Time         `json:"updated_at"`
}

// ReserveRequest is the payload for POST /api/inventory/reserve.
type ReserveRequest struct {
	OrderID        string `json:"order_id"`
	SKU            string `json:"sku"`
	Quantity       int    `json:"quantity"`
	IdempotencyKey string `json:"idempotency_key,omitempty"`
}

// ReleaseRequest is the payload for POST /api/inventory/release.
type ReleaseRequest struct {
	ReservationID  string `json:"reservation_id,omitempty"`
	OrderID        string `json:"order_id,omitempty"`
	SKU            string `json:"sku,omitempty"`
	Quantity       int    `json:"quantity,omitempty"`
	IdempotencyKey string `json:"idempotency_key,omitempty"`
	Reason         string `json:"reason,omitempty"`
}

// InventoryEvent represents a domain event published to Kafka.
type InventoryEvent struct {
	EventType string      `json:"event_type"`
	EventID   string      `json:"event_id"`
	Timestamp time.Time   `json:"timestamp"`
	Payload   interface{} `json:"payload"`
}
