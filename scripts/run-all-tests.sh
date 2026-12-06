#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

FAILED=0

echo "=== Running Go service tests ==="
for svc in inventory-service shipping-service; do
  if [[ -d "services/${svc}" ]]; then
    echo "--- Testing services/${svc} ---"
    if command -v go >/dev/null 2>&1; then
      (cd "services/${svc}" && go test -v ./...) || FAILED=$((FAILED + 1))
    else
      echo "[SKIP] 'go' binary not found for ${svc}"
    fi
  fi
done

echo "=== Running Python/FastAPI service tests ==="
for svc in notification-service review-service search-service analytics-service; do
  if [[ -d "services/${svc}" ]]; then
    echo "--- Testing services/${svc} ---"
    if command -v pytest >/dev/null 2>&1; then
      (cd "services/${svc}" && pytest) || FAILED=$((FAILED + 1))
    else
      echo "[SKIP] 'pytest' binary not found for ${svc}"
    fi
  fi
done

echo "=== Running Node.js service tests ==="
for dir in services/*/; do
  if [[ -f "${dir}package.json" ]]; then
    echo "--- Testing ${dir} ---"
    if command -v npm >/dev/null 2>&1; then
      (cd "${dir}" && npm test --if-present) || FAILED=$((FAILED + 1))
    else
      echo "[SKIP] 'npm' binary not found for ${dir}"
    fi
  fi
done

if [[ "${RUN_E2E:-false}" == "true" ]]; then
  echo "=== Running Playwright E2E tests ==="
  npx playwright test || FAILED=$((FAILED + 1))
fi

if [[ "$FAILED" -gt 0 ]]; then
  echo "Test run completed with ${FAILED} failed suite(s)."
  exit 1
fi

echo "All executed test suites passed."
