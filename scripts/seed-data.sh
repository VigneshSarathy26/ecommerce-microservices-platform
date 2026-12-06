#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
GATEWAY_URL="${BASE_URL:-http://localhost:8080}"
SEARCH_URL="${SEARCH_SERVICE_URL:-http://localhost:3013}"
AUTH_URL="${AUTH_SERVICE_URL:-http://localhost:3001}"

echo "Seeding test data into local services..."

if command -v jq >/dev/null 2>&1; then
  # Register seed users via auth service / gateway
  jq -c '.[]' "${ROOT_DIR}/tests/test-data/users.json" | while read -r user; do
    email=$(echo "$user" | jq -r '.email')
    password=$(echo "$user" | jq -r '.password')
    first_name=$(echo "$user" | jq -r '.first_name')
    last_name=$(echo "$user" | jq -r '.last_name')
    curl -s -o /dev/null -X POST "${AUTH_URL}/api/auth/register" \
      -H "Content-Type: application/json" \
      -d "{\"email\":\"${email}\",\"password\":\"${password}\",\"firstName\":\"${first_name}\",\"lastName\":\"${last_name}\"}" || true
  done

  # Index seed products into search-service
  jq -c '.[]' "${ROOT_DIR}/tests/test-data/products.json" | while read -r prod; do
    id=$(echo "$prod" | jq -r '.id')
    sku=$(echo "$prod" | jq -r '.sku')
    name=$(echo "$prod" | jq -r '.name')
    category=$(echo "$prod" | jq -r '.category')
    brand=$(echo "$prod" | jq -r '.brand')
    price=$(echo "$prod" | jq -r '.price')
    curl -s -o /dev/null -X POST "${SEARCH_URL}/api/search/index" \
      -H "Content-Type: application/json" \
      -d "{\"id\":\"${id}\",\"sku\":\"${sku}\",\"name\":\"${name}\",\"category\":\"${category}\",\"brand\":\"${brand}\",\"price\":${price},\"in_stock\":true}" || true
  done
  echo "Seed requests dispatched."
else
  echo "jq not installed; skipping JSON iteration. Install jq to run seed-data.sh."
fi
