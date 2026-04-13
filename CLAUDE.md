# wg-manager — WireGuard VPN Manager

AI agent context file. Read this before touching any code.

## What this project is

A Node.js CLI tool that manages a WireGuard VPN server on an EC2 (or any cloud Linux VM). It wraps WireGuard's low-level tools in an ergonomic, multi-user, idempotent CLI.

Replaces a single throw-away bash script (`wg-vpn-setup-n-connect.sh`, kept for reference) with a proper stateful application.

## Stack

- **Runtime**: Node.js ≥18, ESM (`"type": "module"` in package.json)
- **CLI framework**: `commander` v12
- **QR codes**: `qrcode` v1.5
- **Shell integration**: child_process (`execFileSync`) — Node.js calls bash scripts for operations that need `wg`, `wg-quick`, `iptables`, `systemctl`
- **No database** — state is a single JSON file at `/etc/wireguard/wg-state.json`

## Project layout

```
bin/wg-manager.js          CLI entry point (#!/usr/bin/env node)
src/cli.js                 Commander command definitions — all 8 commands
src/commands/              One file per command (see Commands section)
src/state/store.js         Read/write /etc/wireguard/wg-state.json atomically
src/config/server-conf.js  Generates wg0.conf (full file, multi-peer)
src/config/client-conf.js  Generates per-user client .conf string
src/network/ip-allocator.js  Auto-assigns IPs from 10.0.0.2-254, reuses gaps
src/utils/shell.js         execFileSync wrappers — runScript(), runCommand()
src/utils/permissions.js   requireRoot(), ensureDir(), secureWrite()
src/utils/public-ip.js     EC2 IMDSv2 → IMDSv1 → ipify fallback chain
scripts/                   Bash scripts called by Node (one responsibility each)
  install-packages.sh      apt/dnf/yum/zypper WireGuard install
  wg-keygen.sh             wg genkey + pubkey → outputs JSON
  wg-service.sh            start|stop|restart|reload|enable|status wg-quick@wg0
  sysctl-forward.sh        Write /etc/sysctl.d/99-wireguard-forward.conf + apply
  detect-wan.sh            ip route → default WAN interface name
```

## Commands

| Command | File | Notes |
|---|---|---|
| `setup` | `src/commands/setup.js` | Idempotent. Reuses server keys if they exist. |
| `add-user <name>` | `src/commands/add-user.js` | Idempotent. If user exists, prints existing config. |
| `remove-user <name>` | `src/commands/remove-user.js` | Prompts unless `--yes`. |
| `list-users` | `src/commands/list-users.js` | No root required. `--json` flag. |
| `refresh-server-keys` | `src/commands/refresh-server-keys.js` | Invalidates ALL client configs. Regenerates them. |
| `refresh-user-keys <name>` | `src/commands/refresh-user-keys.js` | Updates wg0.conf peer block + client file. |
| `show-config <name>` | `src/commands/show-config.js` | No root required. `--save <path>`. |
| `show-qr <name>` | `src/commands/show-qr.js` | No root required. `--png <path>`. |

## State file schema (`/etc/wireguard/wg-state.json`)

```json
{
  "version": 1,
  "server": {
    "privateKey": "base64",
    "publicKey": "base64",
    "address": "10.0.0.1/24",
    "listenPort": 51820,
    "mtu": 1420,
    "dns": "1.1.1.1",
    "wanInterface": "eth0",
    "publicIp": "1.2.3.4",
    "interfaceName": "wg0",
    "createdAt": "ISO8601",
    "keysRefreshedAt": "ISO8601"
  },
  "users": {
    "alice": {
      "privateKey": "base64",
      "publicKey": "base64",
      "assignedIp": "10.0.0.2",
      "createdAt": "ISO8601",
      "keysRefreshedAt": "ISO8601"
    }
  }
}
```

State is always the single source of truth. `wg0.conf` is always fully regenerated from state — never patched.

## Critical design decisions

1. **Idempotency**: Running any command twice must be safe. `add-user` for an existing user prints config and exits 0. `setup` reuses existing server keys.

2. **Hot-reload**: Adding/removing users calls `wg syncconf wg0 <(wg-quick strip wg0)` (via `wg-service.sh reload`) to avoid dropping active tunnels.

3. **Atomic writes**: State and config files are written to a `.tmp` file then `rename()`d. Never corrupt on crash.

4. **Shell boundary**: Shell scripts only for things that need system binaries (`wg`, `ip`, `systemctl`, `iptables`). All orchestration, state, config templating, and QR logic is in Node.js.

5. **File permissions**: `/etc/wireguard/` is 0700, all `.conf` and `.json` files are 0600 (contain private keys).

6. **Client private keys stored server-side**: Same trust model as the original script. Server generates both keypairs. All client configs live in `/etc/wireguard/clients/<name>.conf`.

## Running locally (no WireGuard needed)

```bash
npm install

# CLI help
node bin/wg-manager.js --help

# Commands that don't need root or WireGuard
node bin/wg-manager.js list-users
node bin/wg-manager.js show-config alice   # needs state file
node bin/wg-manager.js show-qr alice       # renders QR in terminal

# Fake state for testing read-only commands
sudo tee /etc/wireguard/wg-state.json <<'EOF'
{
  "version": 1,
  "server": {
    "privateKey": "FAKE", "publicKey": "FAKE_PUB==",
    "address": "10.0.0.1/24", "listenPort": 51820,
    "mtu": 1420, "dns": "1.1.1.1",
    "wanInterface": "eth0", "publicIp": "1.2.3.4",
    "interfaceName": "wg0"
  },
  "users": {
    "alice": {
      "privateKey": "ALICE_PRIV", "publicKey": "ALICE_PUB==",
      "assignedIp": "10.0.0.2", "createdAt": "2026-04-14T00:00:00Z"
    }
  }
}
EOF
```

## Running on EC2 (full test)

```bash
# EC2 security group: UDP 51820 open
sudo node bin/wg-manager.js setup
sudo node bin/wg-manager.js add-user alice --qr
sudo node bin/wg-manager.js add-user bob
sudo node bin/wg-manager.js list-users
sudo node bin/wg-manager.js show-qr alice --png /tmp/alice.png
sudo node bin/wg-manager.js remove-user bob --yes
sudo node bin/wg-manager.js refresh-user-keys alice
sudo wg show                              # confirm WireGuard state
cat /etc/wireguard/wg-state.json          # inspect state
```

## Known gaps / future work

- [ ] `npm link` / global install instructions
- [ ] Preshared keys (`PresharedKey =`) per peer for extra security
- [ ] IPv6 support
- [ ] `--allowed-ips` override per user (split tunneling)
- [ ] Backup/restore state file command
- [ ] Non-root mode: read state from `~/.config/wg-manager/` for `show-config` and `show-qr`
- [ ] Support for users providing their own public key (client generates keys locally)
