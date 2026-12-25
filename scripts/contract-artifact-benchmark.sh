#!/usr/bin/env bash
# Reproducible local WASM artifact measurement plus checked-in invocation budgets.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
WASM="${WASM_PATH:-contracts/target/wasm32-unknown-unknown/release/soroban_subscription_contract.wasm}"
BASELINE="${BASELINE_PATH:-docs/performance-baseline.json}"

cargo build --locked --manifest-path contracts/subscription/Cargo.toml \
  --target wasm32-unknown-unknown --release
test -s "$WASM" || { echo "missing WASM artifact: $WASM" >&2; exit 1; }

printf 'artifact=%s\nbytes=%s\nsha256=%s\n' \
  "$WASM" "$(wc -c < "$WASM" | tr -d ' ')" "$(sha256sum "$WASM" | cut -d ' ' -f1)"

if command -v jq >/dev/null 2>&1; then
  printf '\nInvocation budgets (baseline; no network call):\n'
  jq -r '.entry_points | to_entries[] | "\(.key): instructions=\(.value.instructions), readBytes=\(.value.readBytes), writeBytes=\(.value.writeBytes), minResourceFee=\(.value.minResourceFee)"' "$BASELINE"
else
  echo "Install jq to print the invocation budget table." >&2
fi
