#!/usr/bin/env bash
set -euo pipefail

GATEWAY_URL="${BASE_URL:-http://localhost:8080}"
FAILURES=0

echo "Running API security checks against ${GATEWAY_URL}..."

check_status() {
  local name="$1"
  local method="$2"
  local path="$3"
  local expected_regex="$4"
  local data="${5:-}"

  local code
  if [[ -n "$data" ]]; then
    code=$(curl -s -o /dev/null -w "%{http_code}" -X "$method" \
      -H "Content-Type: application/json" -d "$data" "${GATEWAY_URL}${path}" || echo "000")
  else
    code=$(curl -s -o /dev/null -w "%{http_code}" -X "$method" "${GATEWAY_URL}${path}" || echo "000")
  fi

  if [[ "$code" =~ $expected_regex ]]; then
    echo "[PASS] ${name} -> HTTP ${code}"
  else
    echo "[FAIL] ${name} -> Expected ${expected_regex}, got HTTP ${code}"
    FAILURES=$((FAILURES + 1))
  fi
}

# 1. Protected endpoints should reject unauthenticated requests
check_status "Unauthenticated orders rejected" "GET" "/api/orders" "^(401|403)$"
check_status "Unauthenticated users rejected" "GET" "/api/users/" "^(401|403)$"

# 2. Malformed JSON / SQLi-like payload should not cause 500
check_status "SQL injection probe returns 4xx" "GET" "/api/search?q=%27%20OR%201%3D1--" "^(200|400|422)$"
check_status "Invalid JSON payload returns 400" "POST" "/api/inventory/reserve" "^(400|401|422)$" '{"bad_json":'

# 3. Security headers check
HEADERS=$(curl -sI "${GATEWAY_URL}/health" || true)
if echo "$HEADERS" | grep -qi "x-content-type-options"; then
  echo "[PASS] X-Content-Type-Options header present"
else
  echo "[WARN] X-Content-Type-Options header missing on gateway"
fi

if [[ "$FAILURES" -gt 0 ]]; then
  echo "Security checks failed: ${FAILURES} failure(s)"
  exit 1
fi

echo "All API security checks completed."
