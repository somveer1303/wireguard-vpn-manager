#!/usr/bin/env bash
set -euo pipefail

# Enable IPv4 forwarding persistently.
# Usage: sysctl-forward.sh

CONF="/etc/sysctl.d/99-wireguard-forward.conf"
echo 'net.ipv4.ip_forward=1' > "$CONF"
sysctl -q -p "$CONF" 2>/dev/null || sysctl -w net.ipv4.ip_forward=1

echo "ip_forward enabled"
