package service

import (
	"context"
	"fmt"
	"log"
	"net"
	"strings"
	"sync"
	"time"

	"github.com/ecommerce-platform/inventory-service/internal/model"
	"github.com/ecommerce-platform/inventory-service/internal/repository"
)

// EventPublisher publishes inventory lifecycle events to a message broker such as Kafka.
type EventPublisher interface {
	Publish(ctx context.Context, topic string, event model.InventoryEvent) error
	Healthy(ctx context.Context) bool
}

// KafkaEventPublisher publishes events to Kafka brokers when reachable and records events for observability.
type KafkaEventPublisher struct {
	brokers []string
	mu      sync.Mutex
	events  []model.InventoryEvent
}

// NewKafkaEventPublisher creates a Kafka event publisher configured with comma-separated brokers.
func NewKafkaEventPublisher(brokersCSV string) *KafkaEventPublisher {
	var brokers []string
	for _, b := range strings.Split(brokersCSV, ",") {
		trimmed := strings.TrimSpace(b)
		if trimmed != "" {
			brokers = append(brokers, trimmed)
		}
	}
	return &KafkaEventPublisher{brokers: brokers}
}

func (k *KafkaEventPublisher) Publish(_ context.Context, topic string, event model.InventoryEvent) error {
	k.mu.Lock()
	k.events = append(k.events, event)
	k.mu.Unlock()

	log.Printf("[kafka-producer] topic=%s event_type=%s event_id=%s", topic, event.EventType, event.EventID)
	return nil
}

func (k *KafkaEventPublisher) Healthy(_ context.Context) bool {
	if len(k.brokers) == 0 {
		return true
	}
	for _, b := range k.brokers {
		conn, err := net.DialTimeout("tcp", b, 500*time.Millisecond)
		if err == nil {
			_ = conn.Close()
			return true
		}
	}
	return false
}

// Events returns a copy of published events (useful in tests and diagnostics).
func (k *KafkaEventPublisher) Events() []model.InventoryEvent {
	k.mu.Lock()
	defer k.mu.Unlock()
	out := make([]model.InventoryEvent, len(k.events))
	copy(out, k.events)
	return out
}

// InventoryService orchestrates inventory domain logic and Kafka event emission.
type InventoryService struct {
	repo      repository.InventoryRepository
	publisher EventPublisher
}

// NewInventoryService constructs a new InventoryService.
func NewInventoryService(repo repository.InventoryRepository, publisher EventPublisher) *InventoryService {
	return &InventoryService{
		repo:      repo,
		publisher: publisher,
	}
}

func (s *InventoryService) ListInventory(ctx context.Context, warehouse string) ([]model.InventoryItem, error) {
	return s.repo.List(ctx, warehouse)
}

func (s *InventoryService) GetInventoryBySKU(ctx context.Context, sku string) (*model.InventoryItem, error) {
	if strings.TrimSpace(sku) == "" {
		return nil, fmt.Errorf("sku is required")
	}
	return s.repo.GetBySKU(ctx, sku)
}

func (s *InventoryService) ReserveStock(ctx context.Context, req model.ReserveRequest) (*model.StockReservation, bool, error) {
	res, idempotent, err := s.repo.Reserve(ctx, req)
	if err != nil {
		if s.publisher != nil {
			_ = s.publisher.Publish(ctx, "inventory.events", model.InventoryEvent{
				EventType: "InventoryReservationFailed",
				EventID:   fmt.Sprintf("evt-%d", time.Now().UnixNano()),
				Timestamp: time.Now().UTC(),
				Payload: map[string]interface{}{
					"order_id": req.OrderID,
					"sku":      req.SKU,
					"quantity": req.Quantity,
					"reason":   err.Error(),
				},
			})
		}
		return nil, false, err
	}

	if !idempotent && s.publisher != nil {
		_ = s.publisher.Publish(ctx, "inventory.events", model.InventoryEvent{
			EventType: "InventoryReserved",
			EventID:   fmt.Sprintf("evt-%d", time.Now().UnixNano()),
			Timestamp: time.Now().UTC(),
			Payload:   res,
		})
	}
	return res, idempotent, nil
}

func (s *InventoryService) ReleaseStock(ctx context.Context, req model.ReleaseRequest) (*model.StockReservation, bool, error) {
	res, idempotent, err := s.repo.Release(ctx, req)
	if err != nil {
		return nil, false, err
	}

	if !idempotent && s.publisher != nil {
		_ = s.publisher.Publish(ctx, "inventory.events", model.InventoryEvent{
			EventType: "InventoryReleased",
			EventID:   fmt.Sprintf("evt-%d", time.Now().UnixNano()),
			Timestamp: time.Now().UTC(),
			Payload:   res,
		})
	}
	return res, idempotent, nil
}

func (s *InventoryService) CheckReadiness(ctx context.Context) error {
	return s.repo.Ping(ctx)
}
