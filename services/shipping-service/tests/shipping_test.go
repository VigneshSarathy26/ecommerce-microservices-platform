package tests

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/ecommerce-platform/shipping-service/internal/handler"
	"github.com/ecommerce-platform/shipping-service/internal/model"
	"github.com/ecommerce-platform/shipping-service/internal/repository"
	"github.com/ecommerce-platform/shipping-service/internal/service"
)

func setupShippingMux() (*http.ServeMux, *service.KafkaEventPublisher) {
	repo := repository.NewInMemoryShippingRepository()
	pub := service.NewKafkaEventPublisher("")
	svc := service.NewShippingService(repo, pub)
	h := handler.NewShippingHandler(svc)
	mux := http.NewServeMux()
	h.RegisterRoutes(mux)
	return mux, pub
}

func TestShippingHealthReadyMetrics(t *testing.T) {
	mux, _ := setupShippingMux()

	for _, path := range []string{"/health", "/ready", "/metrics"} {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200 for %s, got %d", path, rec.Code)
		}
	}
}

func TestCreateAndTransitionShipment(t *testing.T) {
	mux, pub := setupShippingMux()

	payload := []byte(`{
		"order_id": "ord-202",
		"user_id": "user-22",
		"carrier": "DHL",
		"address": {
			"street": "456 Elm St",
			"city": "Austin",
			"state": "TX",
			"postal_code": "78701",
			"country": "US"
		}
	}`)

	req := httptest.NewRequest(http.MethodPost, "/api/shipping", bytes.NewReader(payload))
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201 on create shipment, got %d: %s", rec.Code, rec.Body.String())
	}

	var created model.Shipment
	if err := json.Unmarshal(rec.Body.Bytes(), &created); err != nil {
		t.Fatalf("decode error: %v", err)
	}
	if created.Status != model.StatusCreated || created.TrackingNumber == "" {
		t.Fatalf("unexpected created shipment: %+v", created)
	}

	// Invalid transition CREATED -> DELIVERED directly should return 409 Conflict.
	badPatch := []byte(`{"status":"DELIVERED"}`)
	reqBad := httptest.NewRequest(http.MethodPatch, "/api/shipping/"+created.ID+"/status", bytes.NewReader(badPatch))
	recBad := httptest.NewRecorder()
	mux.ServeHTTP(recBad, reqBad)
	if recBad.Code != http.StatusConflict {
		t.Fatalf("expected 409 Conflict on invalid transition, got %d", recBad.Code)
	}

	// Valid transitions: CREATED -> IN_TRANSIT -> DELIVERED
	for _, st := range []string{"IN_TRANSIT", "DELIVERED"} {
		patchBody := []byte(`{"status":"` + st + `"}`)
		reqPatch := httptest.NewRequest(http.MethodPatch, "/api/shipping/"+created.ID+"/status", bytes.NewReader(patchBody))
		recPatch := httptest.NewRecorder()
		mux.ServeHTTP(recPatch, reqPatch)
		if recPatch.Code != http.StatusOK {
			t.Fatalf("expected 200 transitioning to %s, got %d: %s", st, recPatch.Code, recPatch.Body.String())
		}
	}

	events := pub.Events()
	if len(events) != 3 {
		t.Fatalf("expected 3 events (ShipmentCreated, ShipmentStatusUpdated, DeliveryCompleted), got %d", len(events))
	}
	if events[2].EventType != "DeliveryCompleted" {
		t.Fatalf("expected final event to be DeliveryCompleted, got %s", events[2].EventType)
	}
}
