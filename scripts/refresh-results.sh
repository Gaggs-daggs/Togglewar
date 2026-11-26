#!/usr/bin/env bash
set -euo pipefail

# Load .env.local if present so FLAGSMITH_ENVIRONMENT_KEY / API keys are picked up automatically.
if [ -f ".env.local" ]; then
  set -a
  # shellcheck disable=SC1091
  source ".env.local"
  set +a
fi

ENV_KEY="${FLAGSMITH_ENVIRONMENT_KEY:-${VITE_FLAGSMITH_ENV_KEY:-}}"
EXPERIMENT_ID="${EXPERIMENT_ID:-1}"

if [ -z "${ENV_KEY}" ]; then
  echo "Error: Set FLAGSMITH_ENVIRONMENT_KEY in .env.local or export it before running." >&2
  exit 1
fi

if ! command -v flagsmith >/dev/null 2>&1; then
  echo "Error: Flagsmith CLI is not installed. Install with: npm install -g @flagsmith/cli" >&2
  exit 1
fi

flagsmith api "api/v1/environments/${ENV_KEY}/experiments/${EXPERIMENT_ID}/exposures/refresh/" -X POST >/dev/null
flagsmith api "api/v1/environments/${ENV_KEY}/experiments/${EXPERIMENT_ID}/results/refresh/" -X POST >/dev/null

sleep 3

echo "=== Exposures ==="
if command -v jq >/dev/null 2>&1; then
  flagsmith api "api/v1/environments/${ENV_KEY}/experiments/${EXPERIMENT_ID}/exposures/" | jq .
else
  flagsmith api "api/v1/environments/${ENV_KEY}/experiments/${EXPERIMENT_ID}/exposures/"
fi

echo "=== Results ==="
if command -v jq >/dev/null 2>&1; then
  flagsmith api "api/v1/environments/${ENV_KEY}/experiments/${EXPERIMENT_ID}/results/" | jq .
else
  flagsmith api "api/v1/environments/${ENV_KEY}/experiments/${EXPERIMENT_ID}/results/"
fi
