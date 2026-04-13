#!/usr/bin/env bash
set -euo pipefail

# Manage the WireGuard service.
# Usage: wg-service.sh <action> <interface>
# Actions: start, stop, restart, reload, enable, status

ACTION="${1:?usage: wg-service.sh <action> <interface>}"
IFACE="${2:-wg0}"

have_cmd() { command -v "$1" >/dev/null 2>&1; }

case "$ACTION" in
  start)
    if have_cmd systemctl; then
      systemctl enable --now "wg-quick@${IFACE}.service"
    else
      wg-quick up "$IFACE"
    fi
    ;;
  stop)
    if have_cmd systemctl && systemctl is-active --quiet "wg-quick@${IFACE}.service" 2>/dev/null; then
      systemctl stop "wg-quick@${IFACE}.service"
    elif [[ -e "/sys/class/net/${IFACE}" ]]; then
      wg-quick down "$IFACE" 2>/dev/null || true
    fi
    ;;
  restart)
    if have_cmd systemctl; then
      systemctl restart "wg-quick@${IFACE}.service"
    else
      wg-quick down "$IFACE" 2>/dev/null || true
      wg-quick up "$IFACE"
    fi
    ;;
  reload)
    # Hot-reload peers without dropping existing connections
    wg syncconf "$IFACE" <(wg-quick strip "$IFACE")
    ;;
  enable)
    if have_cmd systemctl; then
      systemctl enable "wg-quick@${IFACE}.service"
    fi
    ;;
  status)
    if have_cmd systemctl && systemctl is-active --quiet "wg-quick@${IFACE}.service" 2>/dev/null; then
      echo "active"
    elif [[ -e "/sys/class/net/${IFACE}" ]]; then
      echo "active"
    else
      echo "inactive"
    fi
    ;;
  *)
    echo "error: unknown action '$ACTION' (use start|stop|restart|reload|enable|status)" >&2
    exit 1
    ;;
esac
