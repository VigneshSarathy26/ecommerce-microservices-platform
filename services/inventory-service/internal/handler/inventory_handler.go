package handler

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"sync/atomic"

	"github.com/ecommerce-platform/inventory-service/internal/model"
	"github.com/ecommerce-platform/inventory-service/internal/repository"
	"github.com/ecommerce-platform/inventory-service/internal/service"
)

// InventoryHandler exposes HTTP endpoints for inventory management.
type InventoryHandler struct {
	svc           *service.InventoryService
	requestCount  atomic.Uint64
	reserveCount  atomic.Uint64
	releaseCount  atomic.Uint64
	conflictCount atomic.Uint64
}

// NewInventoryHandler builds an InventoryHandler with its routes registered on a ServeMux.
func NewInventoryHandler(svc *service.InventoryService) *InventoryHandler {
	return &InventoryHandler{svc: svc}
}

// RegisterRoutes attaches all inventory endpoints to the provided http.ServeMux.
func (h *InventoryHandler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /health", h.Health)
	mux.HandleFunc("GET /ready", h.Ready)
	mux.HandleFunc("GET /metrics", h.Metrics)
	mux.HandleFunc("GET /api/inventory", h.ListInventory)
	mux.HandleFunc("GET /api/inventory/", h.ListInventory)
	mux.HandleFunc("GET /api/inventory/{sku}", h.GetInventoryBySKU)
	mux.HandleFunc("POST /api/inventory/reserve", h.ReserveStock)
	mux.HandleFunc("POST /api/inventory/release", h.ReleaseStock)
}

func (h *InventoryHandler) Health(w http.ResponseWriter, _ *http.Request) {
	h.requestCount.Add(1)
	writeJSON(w, http.StatusOK, map[string]string{
		"status":  "ok",
		"service": "inventory-service",
	})
}

func (h *InventoryHandler) Ready(w http.ResponseWriter, r *http.Request) {
	h.requestCount.Add(1)
	if err := h.svc.CheckReadiness(r.Context()); err != nil {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{
			"status": "not_ready",
			"error":  err.Error(),
		})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{
		"status":  "ready",
		"service": "inventory-service",
	})
}

func (h *InventoryHandler) Metrics(w http.ResponseWriter, r *http.Request) {
	h.requestCount.Add(1)
	items, _ := h.svc.ListInventory(r.Context(), "")

	w.Header().Set("Content-Type", "text/plain; version=0.0.4; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_, _ = fmt.Fprintf(w,
		"# HELP inventory_http_requests_total Total HTTP requests handled by inventory-service\n"+
			"# TYPE inventory_http_requests_total counter\n"+
			"inventory_http_requests_total %d\n"+
			"# HELP inventory_reservations_total Total successful stock reservations\n"+
			"# TYPE inventory_reservations_total counter\n"+
			"inventory_reservations_total %d\n"+
			"# HELP inventory_releases_total Total stock releases\n"+
			"# TYPE inventory_releases_total counter\n"+
			"inventory_releases_total %d\n"+
			"# HELP inventory_conflicts_total Total insufficient stock conflicts\n"+
			"# TYPE inventory_conflicts_total counter\n"+
			"inventory_conflicts_total %d\n"+
			"# HELP inventory_skus_tracked Number of tracked SKUs\n"+
			"# TYPE inventory_skus_tracked gauge\n"+
			"inventory_skus_tracked %d\n",
		h.requestCount.Load(),
		h.reserveCount.Load(),
		h.releaseCount.Load(),
		h.conflictCount.Load(),
		len(items),
	)
}

func (h *InventoryHandler) ListInventory(w http.ResponseWriter, r *http.Request) {
	h.requestCount.Add(1)
	warehouse := r.URL.Query().Get("warehouse")
	items, err := h.svc.ListInventory(r.Context(), warehouse)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{
		"items": items,
		"count": len(items),
	})
}

func (h *InventoryHandler) GetInventoryBySKU(w http.ResponseWriter, r *http.Request) {
	h.requestCount.Add(1)
	sku := r.PathValue("sku")
	if sku == "" {
		h.ListInventory(w, r)
		return
	}
	item, err := h.svc.GetInventoryBySKU(r.Context(), sku)
	if err != nil {
		if errors.Is(err, repository.ErrSKUNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "inventory item not found", "sku": sku})
			return
		}
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, item)
}

func (h *InventoryHandler) ReserveStock(w http.ResponseWriter, r *http.Request) {
	h.requestCount.Add(1)
	var req model.ReserveRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request payload"})
		return
	}
	if req.SKU == "" || req.OrderID == "" || req.Quantity <= 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "order_id, sku, and positive quantity are required"})
		return
	}

	res, idempotent, err := h.svc.ReserveStock(r.Context(), req)
	if err != nil {
		switch {
		case errors.Is(err, repository.ErrSKUNotFound):
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
		case errors.Is(err, repository.ErrInsufficientStock):
			h.conflictCount.Add(1)
			writeJSON(w, http.StatusConflict, map[string]string{"error": err.Error()})
		default:
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		}
		return
	}

	if !idempotent {
		h.reserveCount.Add(1)
	}
	status := http.StatusCreated
	if idempotent {
		status = http.StatusOK
	}
	writeJSON(w, status, map[string]interface{}{
		"reservation": res,
		"idempotent":  idempotent,
	})
}

func (h *InventoryHandler) ReleaseStock(w http.ResponseWriter, r *http.Request) {
	h.requestCount.Add(1)
	var req model.ReleaseRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request payload"})
		return
	}
	if req.ReservationID == "" && (req.OrderID == "" || req.SKU == "") {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "reservation_id or order_id and sku are required"})
		return
	}

	res, idempotent, err := h.svc.ReleaseStock(r.Context(), req)
	if err != nil {
		if errors.Is(err, repository.ErrReservationNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	if !idempotent {
		h.releaseCount.Add(1)
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{
		"reservation": res,
		"idempotent":  idempotent,
	})
}

func writeJSON(w http.ResponseWriter, status int, payload interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
