package service

import (
	"context"
	"fmt"
	"log"
	"net"
	"strings"
	"sync"
	"time"

	"github.com/ecommerce-platform/shipping-service/internal/model"
	"github.com/ecommerce-platform/shipping-service/internal/repository"
)

// EventPublisher publishes shipping domain events to Kafka.
type EventPublisher interface {
	Publish(ctx context.Context, topic string, event model.ShippingEvent) error
	Healthy(ctx context.Context) bool
}

// KafkaEventPublisher records and logs Kafka shipping events.
type KafkaEventPublisher struct {
	brokers []string
	mu      sync.Mutex
	events  []model.ShippingEvent
}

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

func (k *KafkaEventPublisher) Publish(_ context.Context, topic string, event model.ShippingEvent) error {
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

func (k *KafkaEventPublisher) Events() []model.ShippingEvent {
	k.mu.Lock()
	defer k.mu.Unlock()
	out := make([]model.ShippingEvent, len(k.events))
	copy(out, k.events)
	return out
}

// ShippingService manages shipment creation and tracking updates.
type ShippingService struct {
	repo      repository.ShippingRepository
	publisher EventPublisher
}

func NewShippingService(repo repository.ShippingRepository, publisher EventPublisher) *ShippingService {
	return &ShippingService{
		repo:      repo,
		publisher: publisher,
	}
}

func (s *ShippingService) ListShipments(ctx context.Context, orderID, status string) ([]model.Shipment, error) {
	return s.repo.List(ctx, orderID, status)
}

func (s *ShippingService) GetShipment(ctx context.Context, id string) (*model.Shipment, error) {
	return s.repo.GetByID(ctx, id)
}

func (s *ShippingService) CreateShipment(ctx context.Context, req model.CreateShipmentRequest) (*model.Shipment, error) {
	shipment, err := s.repo.Create(ctx, req)
	if err != nil {
		return nil, err
	}

	if s.publisher != nil {
		_ = s.publisher.Publish(ctx, "shipping.events", model.ShippingEvent{
			EventType: "ShipmentCreated",
			EventID:   fmt.Sprintf("evt-%d", time.Now().UnixNano()),
			Timestamp: time.Now().UTC(),
			Payload:   shipment,
		})
	}
	return shipment, nil
}

func (s *ShippingService) UpdateStatus(ctx context.Context, id string, newStatus model.ShipmentStatus) (*model.Shipment, error) {
	shipment, err := s.repo.UpdateStatus(ctx, id, newStatus)
	if err != nil {
		return nil, err
	}

	if s.publisher != nil {
		evtType := "ShipmentStatusUpdated"
		if newStatus == model.StatusDelivered {
			evtType = "DeliveryCompleted"
		}
		_ = s.publisher.Publish(ctx, "shipping.events", model.ShippingEvent{
			EventType: evtType,
			EventID:   fmt.Sprintf("evt-%d", time.Now().UnixNano()),
			Timestamp: time.Now().UTC(),
			Payload:   shipment,
		})
	}
	return shipment, nil
}

func (s *ShippingService) CheckReadiness(ctx context.Context) error {
	return s.repo.Ping(ctx)
}
