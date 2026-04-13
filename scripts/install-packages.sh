#!/usr/bin/env bash
set -euo pipefail

# Install WireGuard packages using the detected package manager.
# Usage: install-packages.sh [--force]
# With --force, installs even if wg is already present.

have_cmd() { command -v "$1" >/dev/null 2>&1; }

FORCE="${1:-}"

if [[ "$FORCE" != "--force" ]] && have_cmd wg && have_cmd wg-quick; then
  echo "wireguard-tools already installed"
  exit 0
fi

if have_cmd apt-get; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y wireguard wireguard-tools iptables curl
elif have_cmd dnf; then
  dnf install -y wireguard-tools iptables curl
elif have_cmd yum; then
  yum install -y wireguard-tools iptables curl
elif have_cmd zypper; then
  zypper install -y wireguard-tools iptables curl
else
  echo "error: no supported package manager (apt-get, dnf, yum, zypper)" >&2
  exit 1
fi

have_cmd wg || { echo "error: wg not found after install" >&2; exit 1; }
have_cmd wg-quick || { echo "error: wg-quick not found after install" >&2; exit 1; }

echo "wireguard-tools installed successfully"
