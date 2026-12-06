#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [[ ! -f .env && -f .env.example ]]; then
  echo "Creating .env from .env.example..."
  cp .env.example .env
fi

echo "Starting E-Commerce Microservices Platform via Docker Compose..."
docker compose up -d --build

echo "Waiting for API Gateway health check on http://localhost:8080/health ..."
for i in $(seq 1 30); do
  if curl -fsS http://localhost:8080/health >/dev/null 2>&1; then
    echo "API Gateway is healthy!"
    docker compose ps
    exit 0
  fi
  sleep 2
done

echo "Platform started, but API Gateway did not respond within 60s. Check logs with: docker compose logs -f"
docker compose ps
