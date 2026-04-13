#!/usr/bin/env bash
set -euo pipefail

# Detect the default WAN network interface.
# Usage: detect-wan.sh
# Output: interface name (e.g., eth0, ens5)

IFACE="$(ip -4 route show default 2>/dev/null | awk '{for (i=1;i<=NF;i++) if ($i=="dev") { print $(i+1); exit }}')"

if [[ -z "$IFACE" ]]; then
  IFACE="$(ip route show default 2>/dev/null | awk '/default/ { print $5; exit }')"
fi

if [[ -z "$IFACE" ]]; then
  echo "error: could not detect default network interface" >&2
  exit 1
fi

echo "$IFACE"
