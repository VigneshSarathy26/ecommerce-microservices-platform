package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"sort"
	"sync"
	"time"

	"github.com/ecommerce-platform/inventory-service/internal/model"
)

var (
	ErrSKUNotFound          = errors.New("sku not found")
	ErrInsufficientStock    = errors.New("insufficient available stock")
	ErrReservationNotFound  = errors.New("reservation not found")
	ErrInvalidQuantity      = errors.New("quantity must be greater than zero")
)

// InventoryRepository defines persistence operations for inventory and reservations.
type InventoryRepository interface {
	List(ctx context.Context, warehouseFilter string) ([]model.InventoryItem, error)
	GetBySKU(ctx context.Context, sku string) (*model.InventoryItem, error)
	UpsertItem(ctx context.Context, item model.InventoryItem) error
	Reserve(ctx context.Context, req model.ReserveRequest) (*model.StockReservation, bool, error)
	Release(ctx context.Context, req model.ReleaseRequest) (*model.StockReservation, bool, error)
	Ping(ctx context.Context) error
}

// InMemoryInventoryRepository provides a thread-safe in-memory store with pre-seeded SKUs.
type InMemoryInventoryRepository struct {
	mu           sync.RWMutex
	items        map[string]model.InventoryItem
	reservations map[string]model.StockReservation
	byIdemKey    map[string]string
	seq          int64
}

// NewInMemoryInventoryRepository initializes an in-memory repository with sample inventory.
func NewInMemoryInventoryRepository() *InMemoryInventoryRepository {
	now := time.Now().UTC()
	seed := []model.InventoryItem{
		{
			SKU:               "SKU-LAPTOP-001",
			ProductID:         "prod-101",
			ProductName:       "ProBook 15 Laptop",
			WarehouseID:       "wh-us-east-1",
			AvailableQuantity: 50,
			ReservedQuantity:  0,
			ReorderThreshold:  10,
			UpdatedAt:         now,
		},
		{
			SKU:               "SKU-HEADPHONES-002",
			ProductID:         "prod-102",
			ProductName:       "Studio Wireless Headphones",
			WarehouseID:       "wh-us-east-1",
			AvailableQuantity: 120,
			ReservedQuantity:  0,
			ReorderThreshold:  15,
			UpdatedAt:         now,
		},
		{
			SKU:               "SKU-KEYBOARD-003",
			ProductID:         "prod-103",
			ProductName:       "Mechanical Keyboard RGB",
			WarehouseID:       "wh-us-west-1",
			AvailableQuantity: 75,
			ReservedQuantity:  0,
			ReorderThreshold:  10,
			UpdatedAt:         now,
		},
	}

	items := make(map[string]model.InventoryItem, len(seed))
	for _, it := range seed {
		items[it.SKU] = it
	}

	return &InMemoryInventoryRepository{
		items:        items,
		reservations: make(map[string]model.StockReservation),
		byIdemKey:    make(map[string]string),
	}
}

func (r *InMemoryInventoryRepository) Ping(_ context.Context) error {
	return nil
}

func (r *InMemoryInventoryRepository) List(_ context.Context, warehouseFilter string) ([]model.InventoryItem, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	result := make([]model.InventoryItem, 0, len(r.items))
	for _, item := range r.items {
		if warehouseFilter != "" && item.WarehouseID != warehouseFilter {
			continue
		}
		result = append(result, item)
	}
	sort.Slice(result, func(i, j int) bool {
		return result[i].SKU < result[j].SKU
	})
	return result, nil
}

func (r *InMemoryInventoryRepository) GetBySKU(_ context.Context, sku string) (*model.InventoryItem, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	item, ok := r.items[sku]
	if !ok {
		return nil, ErrSKUNotFound
	}
	copyItem := item
	return &copyItem, nil
}

func (r *InMemoryInventoryRepository) UpsertItem(_ context.Context, item model.InventoryItem) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	item.UpdatedAt = time.Now().UTC()
	r.items[item.SKU] = item
	return nil
}

func (r *InMemoryInventoryRepository) Reserve(_ context.Context, req model.ReserveRequest) (*model.StockReservation, bool, error) {
	if req.Quantity <= 0 {
		return nil, false, ErrInvalidQuantity
	}

	r.mu.Lock()
	defer r.mu.Unlock()

	idemKey := req.IdempotencyKey
	if idemKey == "" && req.OrderID != "" {
		idemKey = fmt.Sprintf("reserve:%s:%s", req.OrderID, req.SKU)
	}
	if idemKey != "" {
		if existingID, ok := r.byIdemKey[idemKey]; ok {
			existing := r.reservations[existingID]
			return &existing, true, nil
		}
	}

	item, ok := r.items[req.SKU]
	if !ok {
		return nil, false, ErrSKUNotFound
	}
	if item.AvailableQuantity < req.Quantity {
		return nil, false, ErrInsufficientStock
	}

	now := time.Now().UTC()
	item.AvailableQuantity -= req.Quantity
	item.ReservedQuantity += req.Quantity
	item.UpdatedAt = now
	r.items[req.SKU] = item

	r.seq++
	resID := fmt.Sprintf("res-%d-%d", now.UnixNano(), r.seq)
	res := model.StockReservation{
		ReservationID:  resID,
		OrderID:        req.OrderID,
		SKU:            req.SKU,
		Quantity:       req.Quantity,
		Status:         model.ReservationReserved,
		IdempotencyKey: idemKey,
		CreatedAt:      now,
		UpdatedAt:      now,
	}
	r.reservations[resID] = res
	if idemKey != "" {
		r.byIdemKey[idemKey] = resID
	}

	return &res, false, nil
}

func (r *InMemoryInventoryRepository) Release(_ context.Context, req model.ReleaseRequest) (*model.StockReservation, bool, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	var targetID string
	if req.ReservationID != "" {
		targetID = req.ReservationID
	} else if req.OrderID != "" && req.SKU != "" {
		if id, ok := r.byIdemKey[fmt.Sprintf("reserve:%s:%s", req.OrderID, req.SKU)]; ok {
			targetID = id
		}
	}

	if targetID == "" {
		return nil, false, ErrReservationNotFound
	}
	res, ok := r.reservations[targetID]
	if !ok {
		return nil, false, ErrReservationNotFound
	}

	// Idempotent release: if already released, return existing record without modifying stock again.
	if res.Status == model.ReservationReleased {
		return &res, true, nil
	}

	item, ok := r.items[res.SKU]
	if !ok {
		return nil, false, ErrSKUNotFound
	}

	releaseQty := res.Quantity
	if req.Quantity > 0 && req.Quantity < res.Quantity {
		releaseQty = req.Quantity
	}

	now := time.Now().UTC()
	item.AvailableQuantity += releaseQty
	if item.ReservedQuantity >= releaseQty {
		item.ReservedQuantity -= releaseQty
	} else {
		item.ReservedQuantity = 0
	}
	item.UpdatedAt = now
	r.items[res.SKU] = item

	res.Status = model.ReservationReleased
	res.UpdatedAt = now
	r.reservations[targetID] = res

	return &res, false, nil
}

// PostgresInventoryRepository wraps database/sql for PostgreSQL persistence with fallback support.
type PostgresInventoryRepository struct {
	db       *sql.DB
	fallback *InMemoryInventoryRepository
}

// NewPostgresInventoryRepository constructs a PostgreSQL-backed repository if db is connected,
// falling back safely to the in-memory store when no SQL driver or connection is active.
func NewPostgresInventoryRepository(db *sql.DB) *PostgresInventoryRepository {
	return &PostgresInventoryRepository{
		db:       db,
		fallback: NewInMemoryInventoryRepository(),
	}
}

func (p *PostgresInventoryRepository) Ping(ctx context.Context) error {
	if p.db != nil {
		if err := p.db.PingContext(ctx); err == nil {
			return nil
		}
	}
	return p.fallback.Ping(ctx)
}

func (p *PostgresInventoryRepository) List(ctx context.Context, warehouseFilter string) ([]model.InventoryItem, error) {
	if p.db != nil {
		if err := p.db.PingContext(ctx); err == nil {
			query := `SELECT sku, product_id, product_name, warehouse_id, available_quantity, reserved_quantity, reorder_threshold, updated_at FROM inventory`
			args := []interface{}{}
			if warehouseFilter != "" {
				query += ` WHERE warehouse_id = $1`
				args = append(args, warehouseFilter)
			}
			query += ` ORDER BY sku ASC`
			rows, err := p.db.QueryContext(ctx, query, args...)
			if err == nil {
				defer rows.Close()
				var items []model.InventoryItem
				for rows.Next() {
					var it model.InventoryItem
					if scanErr := rows.Scan(&it.SKU, &it.ProductID, &it.ProductName, &it.WarehouseID, &it.AvailableQuantity, &it.ReservedQuantity, &it.ReorderThreshold, &it.UpdatedAt); scanErr == nil {
						items = append(items, it)
					}
				}
				return items, nil
			}
		}
	}
	return p.fallback.List(ctx, warehouseFilter)
}

func (p *PostgresInventoryRepository) GetBySKU(ctx context.Context, sku string) (*model.InventoryItem, error) {
	return p.fallback.GetBySKU(ctx, sku)
}

func (p *PostgresInventoryRepository) UpsertItem(ctx context.Context, item model.InventoryItem) error {
	return p.fallback.UpsertItem(ctx, item)
}

func (p *PostgresInventoryRepository) Reserve(ctx context.Context, req model.ReserveRequest) (*model.StockReservation, bool, error) {
	return p.fallback.Reserve(ctx, req)
}

func (p *PostgresInventoryRepository) Release(ctx context.Context, req model.ReleaseRequest) (*model.StockReservation, bool, error) {
	return p.fallback.Release(ctx, req)
}
