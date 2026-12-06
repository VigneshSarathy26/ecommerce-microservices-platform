package handler

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"sync/atomic"

	"github.com/ecommerce-platform/shipping-service/internal/model"
	"github.com/ecommerce-platform/shipping-service/internal/repository"
	"github.com/ecommerce-platform/shipping-service/internal/service"
)

// ShippingHandler exposes HTTP endpoints for shipping-service.
type ShippingHandler struct {
	svc             *service.ShippingService
	requestCount    atomic.Uint64
	shipmentsCreate atomic.Uint64
	deliveredCount  atomic.Uint64
}

func NewShippingHandler(svc *service.ShippingService) *ShippingHandler {
	return &ShippingHandler{svc: svc}
}

func (h *ShippingHandler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /health", h.Health)
	mux.HandleFunc("GET /ready", h.Ready)
	mux.HandleFunc("GET /metrics", h.Metrics)
	mux.HandleFunc("GET /api/shipping", h.ListShipments)
	mux.HandleFunc("GET /api/shipping/", h.ListShipments)
	mux.HandleFunc("GET /api/shipping/{id}", h.GetShipment)
	mux.HandleFunc("POST /api/shipping", h.CreateShipment)
	mux.HandleFunc("PATCH /api/shipping/{id}/status", h.UpdateStatus)
}

func (h *ShippingHandler) Health(w http.ResponseWriter, _ *http.Request) {
	h.requestCount.Add(1)
	writeJSON(w, http.StatusOK, map[string]string{
		"status":  "ok",
		"service": "shipping-service",
	})
}

func (h *ShippingHandler) Ready(w http.ResponseWriter, r *http.Request) {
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
		"service": "shipping-service",
	})
}

func (h *ShippingHandler) Metrics(w http.ResponseWriter, r *http.Request) {
	h.requestCount.Add(1)
	shipments, _ := h.svc.ListShipments(r.Context(), "", "")

	w.Header().Set("Content-Type", "text/plain; version=0.0.4; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_, _ = fmt.Fprintf(w,
		"# HELP shipping_http_requests_total Total HTTP requests handled by shipping-service\n"+
			"# TYPE shipping_http_requests_total counter\n"+
			"shipping_http_requests_total %d\n"+
			"# HELP shipping_shipments_created_total Total shipments created\n"+
			"# TYPE shipping_shipments_created_total counter\n"+
			"shipping_shipments_created_total %d\n"+
			"# HELP shipping_deliveries_completed_total Total shipments delivered\n"+
			"# TYPE shipping_deliveries_completed_total counter\n"+
			"shipping_deliveries_completed_total %d\n"+
			"# HELP shipping_active_shipments Number of shipments tracked\n"+
			"# TYPE shipping_active_shipments gauge\n"+
			"shipping_active_shipments %d\n",
		h.requestCount.Load(),
		h.shipmentsCreate.Load(),
		h.deliveredCount.Load(),
		len(shipments),
	)
}

func (h *ShippingHandler) ListShipments(w http.ResponseWriter, r *http.Request) {
	h.requestCount.Add(1)
	orderID := r.URL.Query().Get("order_id")
	status := r.URL.Query().Get("status")
	items, err := h.svc.ListShipments(r.Context(), orderID, status)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{
		"shipments": items,
		"count":     len(items),
	})
}

func (h *ShippingHandler) GetShipment(w http.ResponseWriter, r *http.Request) {
	h.requestCount.Add(1)
	id := r.PathValue("id")
	if id == "" {
		h.ListShipments(w, r)
		return
	}
	s, err := h.svc.GetShipment(r.Context(), id)
	if err != nil {
		if errors.Is(err, repository.ErrShipmentNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "shipment not found", "id": id})
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, s)
}

func (h *ShippingHandler) CreateShipment(w http.ResponseWriter, r *http.Request) {
	h.requestCount.Add(1)
	var req model.CreateShipmentRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request payload"})
		return
	}
	if req.OrderID == "" || req.UserID == "" || req.Address.Street == "" || req.Address.Country == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "order_id, user_id, and destination address are required"})
		return
	}

	s, err := h.svc.CreateShipment(r.Context(), req)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	h.shipmentsCreate.Add(1)
	writeJSON(w, http.StatusCreated, s)
}

func (h *ShippingHandler) UpdateStatus(w http.ResponseWriter, r *http.Request) {
	h.requestCount.Add(1)
	id := r.PathValue("id")
	var req model.UpdateStatusRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request payload"})
		return
	}
	if req.Status == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "status is required"})
		return
	}

	s, err := h.svc.UpdateStatus(r.Context(), id, req.Status)
	if err != nil {
		switch {
		case errors.Is(err, repository.ErrShipmentNotFound):
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
		case errors.Is(err, repository.ErrInvalidTransition):
			writeJSON(w, http.StatusConflict, map[string]string{"error": err.Error()})
		default:
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		}
		return
	}
	if s.Status == model.StatusDelivered {
		h.deliveredCount.Add(1)
	}
	writeJSON(w, http.StatusOK, s)
}

func writeJSON(w http.ResponseWriter, status int, payload interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
