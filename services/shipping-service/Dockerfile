# Build stage
FROM golang:1.22-alpine AS builder

WORKDIR /app
COPY go.mod ./
COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /app/shipping-service ./cmd/server

# Runtime stage
FROM alpine:3.19

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app
COPY --from=builder /app/shipping-service /app/shipping-service

RUN mkdir -p /var/log/ecommerce && chown -R appuser:appgroup /app /var/log/ecommerce
USER appuser

EXPOSE 3009

ENV PORT=3009
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3009/health || exit 1

ENTRYPOINT ["/app/shipping-service"]
