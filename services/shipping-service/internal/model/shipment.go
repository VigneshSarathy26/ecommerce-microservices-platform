package model

import "time"

// ShipmentStatus defines allowed states for a shipment lifecycle.
type ShipmentStatus string

const (
	StatusCreated               ShipmentStatus = "CREATED"
	StatusPickedUp              ShipmentStatus = "PICKED_UP"
	StatusInTransit             ShipmentStatus = "IN_TRANSIT"
	StatusOutForDelivery        ShipmentStatus = "OUT_FOR_DELIVERY"
	StatusDelivered             ShipmentStatus = "DELIVERED"
	StatusCancelled             ShipmentStatus = "CANCELLED"
	StatusReturnPickupScheduled ShipmentStatus = "RETURN_PICKUP_SCHEDULED"
)

// Address holds shipping destination details.
type Address struct {
	Street     string `json:"street"`
	City       string `json:"city"`
	State      string `json:"state"`
	PostalCode string `json:"postal_code"`
	Country    string `json:"country"`
}

// Shipment represents a parcel shipment tracked by shipping-service.
type Shipment struct {
	ID             string         `json:"id"`
	OrderID        string         `json:"order_id"`
	UserID         string         `json:"user_id"`
	Carrier        string         `json:"carrier"`
	TrackingNumber string         `json:"tracking_number"`
	Status         ShipmentStatus `json:"status"`
	Address        Address        `json:"address"`
	EstimatedDays  int            `json:"estimated_days"`
	CreatedAt      time.Time      `json:"created_at"`
	UpdatedAt      time.Time      `json:"updated_at"`
}

// CreateShipmentRequest is the payload for POST /api/shipping.
type CreateShipmentRequest struct {
	OrderID       string  `json:"order_id"`
	UserID        string  `json:"user_id"`
	Carrier       string  `json:"carrier"`
	Address       Address `json:"address"`
	EstimatedDays int     `json:"estimated_days,omitempty"`
}

// UpdateStatusRequest is the payload for PATCH /api/shipping/{id}/status.
type UpdateStatusRequest struct {
	Status ShipmentStatus `json:"status"`
	Notes  string         `json:"notes,omitempty"`
}

// ShippingEvent represents a domain event published to Kafka.
type ShippingEvent struct {
	EventType string      `json:"event_type"`
	EventID   string      `json:"event_id"`
	Timestamp time.Time   `json:"timestamp"`
	Payload   interface{} `json:"payload"`
}
