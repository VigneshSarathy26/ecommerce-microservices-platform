package tests

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/ecommerce-platform/inventory-service/internal/handler"
	"github.com/ecommerce-platform/inventory-service/internal/repository"
	"github.com/ecommerce-platform/inventory-service/internal/service"
)

func setupInventoryMux() (*http.ServeMux, *service.KafkaEventPublisher) {
	repo := repository.NewInMemoryInventoryRepository()
	pub := service.NewKafkaEventPublisher("")
	svc := service.NewInventoryService(repo, pub)
	h := handler.NewInventoryHandler(svc)
	mux := http.NewServeMux()
	h.RegisterRoutes(mux)
	return mux, pub
}

func TestHealthAndReadyEndpoints(t *testing.T) {
	mux, _ := setupInventoryMux()

	for _, path := range []string{"/health", "/ready"} {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200 for %s, got %d", path, rec.Code)
		}
	}
}

func TestMetricsEndpoint(t *testing.T) {
	mux, _ := setupInventoryMux()

	req := httptest.NewRequest(http.MethodGet, "/metrics", nil)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 for /metrics, got %d", rec.Code)
	}
	if !bytes.Contains(rec.Body.Bytes(), []byte("inventory_http_requests_total")) {
		t.Fatalf("expected prometheus metrics output")
	}
}

func TestListAndGetInventory(t *testing.T) {
	mux, _ := setupInventoryMux()

	req := httptest.NewRequest(http.MethodGet, "/api/inventory", nil)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}

	reqSKU := httptest.NewRequest(http.MethodGet, "/api/inventory/SKU-LAPTOP-001", nil)
	recSKU := httptest.NewRecorder()
	mux.ServeHTTP(recSKU, reqSKU)
	if recSKU.Code != http.StatusOK {
		t.Fatalf("expected 200 for SKU-LAPTOP-001, got %d", recSKU.Code)
	}

	reqMissing := httptest.NewRequest(http.MethodGet, "/api/inventory/SKU-UNKNOWN", nil)
	recMissing := httptest.NewRecorder()
	mux.ServeHTTP(recMissing, reqMissing)
	if recMissing.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for unknown SKU, got %d", recMissing.Code)
	}
}

func TestReserveAndReleaseIdempotency(t *testing.T) {
	mux, pub := setupInventoryMux()

	reserveBody := []byte(`{"order_id":"ord-100","sku":"SKU-LAPTOP-001","quantity":5}`)
	req := httptest.NewRequest(http.MethodPost, "/api/inventory/reserve", bytes.NewReader(reserveBody))
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201 on reserve, got %d: %s", rec.Code, rec.Body.String())
	}

	// Duplicate reserve for same order_id + sku should be idempotent.
	reqDup := httptest.NewRequest(http.MethodPost, "/api/inventory/reserve", bytes.NewReader(reserveBody))
	recDup := httptest.NewRecorder()
	mux.ServeHTTP(recDup, reqDup)
	if recDup.Code != http.StatusOK {
		t.Fatalf("expected 200 on idempotent reserve, got %d", recDup.Code)
	}

	// Verify available quantity decreased once (50 -> 45).
	reqSKU := httptest.NewRequest(http.MethodGet, "/api/inventory/SKU-LAPTOP-001", nil)
	recSKU := httptest.NewRecorder()
	mux.ServeHTTP(recSKU, reqSKU)
	var item struct {
		AvailableQuantity int `json:"available_quantity"`
		ReservedQuantity  int `json:"reserved_quantity"`
	}
	if err := json.Unmarshal(recSKU.Body.Bytes(), &item); err != nil {
		t.Fatalf("failed to decode item: %v", err)
	}
	if item.AvailableQuantity != 45 || item.ReservedQuantity != 5 {
		t.Fatalf("unexpected stock levels: %+v", item)
	}

	// Release stock twice (duplicate PaymentFailed scenario must not double-release).
	releaseBody := []byte(`{"order_id":"ord-100","sku":"SKU-LAPTOP-001"}`)
	for i := 0; i < 2; i++ {
		reqRel := httptest.NewRequest(http.MethodPost, "/api/inventory/release", bytes.NewReader(releaseBody))
		recRel := httptest.NewRecorder()
		mux.ServeHTTP(recRel, reqRel)
		if recRel.Code != http.StatusOK {
			t.Fatalf("expected 200 on release, got %d", recRel.Code)
		}
	}

	reqSKUAfter := httptest.NewRequest(http.MethodGet, "/api/inventory/SKU-LAPTOP-001", nil)
	recSKUAfter := httptest.NewRecorder()
	mux.ServeHTTP(recSKUAfter, reqSKUAfter)
	_ = json.Unmarshal(recSKUAfter.Body.Bytes(), &item)
	if item.AvailableQuantity != 50 || item.ReservedQuantity != 0 {
		t.Fatalf("expected stock restored to 50/0, got %+v", item)
	}

	if len(pub.Events()) != 2 {
		t.Fatalf("expected exactly 2 Kafka events (Reserved + Released), got %d", len(pub.Events()))
	}
}

func TestReserveInsufficientStock(t *testing.T) {
	mux, _ := setupInventoryMux()

	body := []byte(`{"order_id":"ord-999","sku":"SKU-LAPTOP-001","quantity":500}`)
	req := httptest.NewRequest(http.MethodPost, "/api/inventory/reserve", bytes.NewReader(body))
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusConflict {
		t.Fatalf("expected 409 Conflict for insufficient stock, got %d", rec.Code)
	}
}
