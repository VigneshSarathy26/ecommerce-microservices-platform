package main

import (
	"context"
	"errors"
	"io"
	"log"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"

	"github.com/ecommerce-platform/inventory-service/internal/handler"
	"github.com/ecommerce-platform/inventory-service/internal/repository"
	"github.com/ecommerce-platform/inventory-service/internal/service"
)

func setupLogger(serviceName string) (*os.File, string) {
	logPath := os.Getenv("LOG_FILE")
	if logPath == "" {
		logDir := os.Getenv("LOG_DIR")
		if logDir == "" {
			logDir = "/var/log/ecommerce"
		}
		logPath = filepath.Join(logDir, serviceName+".log")
	}

	if err := os.MkdirAll(filepath.Dir(logPath), 0o755); err == nil {
		if f, err := os.OpenFile(logPath, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0o644); err == nil {
			log.SetOutput(io.MultiWriter(os.Stdout, f))
			log.SetFlags(log.LstdFlags | log.LUTC)
			return f, logPath
		}
	}
	log.SetOutput(os.Stdout)
	log.SetFlags(log.LstdFlags | log.LUTC)
	return nil, logPath
}

func loggingMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("%s %s duration=%s", r.Method, r.URL.Path, time.Since(start))
	})
}

func main() {
	logFile, logPath := setupLogger("inventory-service")
	if logFile != nil {
		defer logFile.Close()
		log.Printf("logging initialized at %s", logPath)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "3005"
	}
	kafkaBrokers := os.Getenv("KAFKA_BROKERS")
	if kafkaBrokers == "" {
		kafkaBrokers = "localhost:9092"
	}

	repo := repository.NewInMemoryInventoryRepository()
	publisher := service.NewKafkaEventPublisher(kafkaBrokers)
	svc := service.NewInventoryService(repo, publisher)
	h := handler.NewInventoryHandler(svc)

	mux := http.NewServeMux()
	h.RegisterRoutes(mux)

	srv := &http.Server{
		Addr:              ":" + port,
		Handler:           loggingMiddleware(mux),
		ReadHeaderTimeout: 10 * time.Second,
	}

	go func() {
		log.Printf("inventory-service listening on :%s", port)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server error: %v", err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Printf("graceful shutdown error: %v", err)
	}
	log.Println("inventory-service stopped")
}
