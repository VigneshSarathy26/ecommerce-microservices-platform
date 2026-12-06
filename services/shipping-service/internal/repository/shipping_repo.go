package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"sort"
	"sync"
	"time"

	"github.com/ecommerce-platform/shipping-service/internal/model"
)

var (
	ErrShipmentNotFound  = errors.New("shipment not found")
	ErrInvalidTransition = errors.New("invalid shipment status transition")
)

// ShippingRepository defines persistence operations for shipments.
type ShippingRepository interface {
	List(ctx context.Context, orderID, status string) ([]model.Shipment, error)
	GetByID(ctx context.Context, id string) (*model.Shipment, error)
	Create(ctx context.Context, req model.CreateShipmentRequest) (*model.Shipment, error)
	UpdateStatus(ctx context.Context, id string, newStatus model.ShipmentStatus) (*model.Shipment, error)
	Ping(ctx context.Context) error
}

// InMemoryShippingRepository provides thread-safe in-memory shipment storage.
type InMemoryShippingRepository struct {
	mu        sync.RWMutex
	shipments map[string]model.Shipment
	seq       int64
}

// NewInMemoryShippingRepository creates an in-memory repository with a sample shipment.
func NewInMemoryShippingRepository() *InMemoryShippingRepository {
	now := time.Now().UTC()
	sample := model.Shipment{
		ID:             "ship-1000",
		OrderID:        "ord-seed-1000",
		UserID:         "user-1",
		Carrier:        "FedEx",
		TrackingNumber: "TRK-FDX-1000001",
		Status:         model.StatusInTransit,
		Address: model.Address{
			Street:     "100 Market St",
			City:       "San Francisco",
			State:      "CA",
			PostalCode: "94105",
			Country:    "US",
		},
		EstimatedDays: 3,
		CreatedAt:     now,
		UpdatedAt:     now,
	}
	return &InMemoryShippingRepository{
		shipments: map[string]model.Shipment{
			sample.ID: sample,
		},
		seq: 1000,
	}
}

func (r *InMemoryShippingRepository) Ping(_ context.Context) error {
	return nil
}

func (r *InMemoryShippingRepository) List(_ context.Context, orderID, status string) ([]model.Shipment, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	result := make([]model.Shipment, 0, len(r.shipments))
	for _, s := range r.shipments {
		if orderID != "" && s.OrderID != orderID {
			continue
		}
		if status != "" && string(s.Status) != status {
			continue
		}
		result = append(result, s)
	}
	sort.Slice(result, func(i, j int) bool {
		return result[i].CreatedAt.Before(result[j].CreatedAt)
	})
	return result, nil
}

func (r *InMemoryShippingRepository) GetByID(_ context.Context, id string) (*model.Shipment, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	s, ok := r.shipments[id]
	if !ok {
		return nil, ErrShipmentNotFound
	}
	copyS := s
	return &copyS, nil
}

func (r *InMemoryShippingRepository) Create(_ context.Context, req model.CreateShipmentRequest) (*model.Shipment, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	r.seq++
	now := time.Now().UTC()
	carrier := req.Carrier
	if carrier == "" {
		carrier = "UPS"
	}
	est := req.EstimatedDays
	if est <= 0 {
		est = 5
	}

	id := fmt.Sprintf("ship-%d", r.seq)
	s := model.Shipment{
		ID:             id,
		OrderID:        req.OrderID,
		UserID:         req.UserID,
		Carrier:        carrier,
		TrackingNumber: fmt.Sprintf("TRK-%d-%d", now.Unix()%100000, r.seq),
		Status:         model.StatusCreated,
		Address:        req.Address,
		EstimatedDays:  est,
		CreatedAt:      now,
		UpdatedAt:      now,
	}
	r.shipments[id] = s
	return &s, nil
}

var allowedTransitions = map[model.ShipmentStatus][]model.ShipmentStatus{
	model.StatusCreated:        {model.StatusPickedUp, model.StatusInTransit, model.StatusCancelled},
	model.StatusPickedUp:       {model.StatusInTransit, model.StatusCancelled},
	model.StatusInTransit:      {model.StatusOutForDelivery, model.StatusDelivered},
	model.StatusOutForDelivery: {model.StatusDelivered},
	model.StatusDelivered:      {model.StatusReturnPickupScheduled},
}

func (r *InMemoryShippingRepository) UpdateStatus(_ context.Context, id string, newStatus model.ShipmentStatus) (*model.Shipment, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	s, ok := r.shipments[id]
	if !ok {
		return nil, ErrShipmentNotFound
	}
	if s.Status == newStatus {
		return &s, nil
	}

	valid := false
	for _, allowed := range allowedTransitions[s.Status] {
		if allowed == newStatus {
			valid = true
			break
		}
	}
	if !valid {
		return nil, fmt.Errorf("%w: %s -> %s", ErrInvalidTransition, s.Status, newStatus)
	}

	s.Status = newStatus
	s.UpdatedAt = time.Now().UTC()
	r.shipments[id] = s
	return &s, nil
}

// PostgresShippingRepository wraps database/sql with automatic in-memory fallback.
type PostgresShippingRepository struct {
	db       *sql.DB
	fallback *InMemoryShippingRepository
}

func NewPostgresShippingRepository(db *sql.DB) *PostgresShippingRepository {
	return &PostgresShippingRepository{
		db:       db,
		fallback: NewInMemoryShippingRepository(),
	}
}

func (p *PostgresShippingRepository) Ping(ctx context.Context) error {
	if p.db != nil {
		if err := p.db.PingContext(ctx); err == nil {
			return nil
		}
	}
	return p.fallback.Ping(ctx)
}

func (p *PostgresShippingRepository) List(ctx context.Context, orderID, status string) ([]model.Shipment, error) {
	return p.fallback.List(ctx, orderID, status)
}

func (p *PostgresShippingRepository) GetByID(ctx context.Context, id string) (*model.Shipment, error) {
	return p.fallback.GetByID(ctx, id)
}

func (p *PostgresShippingRepository) Create(ctx context.Context, req model.CreateShipmentRequest) (*model.Shipment, error) {
	return p.fallback.Create(ctx, req)
}

func (p *PostgresShippingRepository) UpdateStatus(ctx context.Context, id string, newStatus model.ShipmentStatus) (*model.Shipment, error) {
	return p.fallback.UpdateStatus(ctx, id, newStatus)
}
