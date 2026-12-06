# Build stage
FROM golang:1.22-alpine AS builder

WORKDIR /app
COPY go.mod ./
COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /app/inventory-service ./cmd/server

# Runtime stage
FROM alpine:3.19

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app
COPY --from=builder /app/inventory-service /app/inventory-service

RUN mkdir -p /var/log/ecommerce && chown -R appuser:appgroup /app /var/log/ecommerce
USER appuser

EXPOSE 3005

ENV PORT=3005
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3005/health || exit 1

ENTRYPOINT ["/app/inventory-service"]
