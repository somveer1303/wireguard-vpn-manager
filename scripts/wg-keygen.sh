#!/usr/bin/env bash
set -euo pipefail

# Generate a WireGuard keypair and output as JSON.
# Usage: wg-keygen.sh
# Output: {"privateKey":"...","publicKey":"..."}

PRIV="$(wg genkey)"
PUB="$(printf '%s' "$PRIV" | wg pubkey)"

printf '{"privateKey":"%s","publicKey":"%s"}\n' "$PRIV" "$PUB"
