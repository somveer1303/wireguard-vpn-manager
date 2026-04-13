import { Command } from 'commander';
import { setup } from './commands/setup.js';
import { addUser } from './commands/add-user.js';
import { removeUser } from './commands/remove-user.js';
import { listUsers } from './commands/list-users.js';
import { refreshServerKeys } from './commands/refresh-server-keys.js';
import { refreshUserKeys } from './commands/refresh-user-keys.js';
import { showConfig } from './commands/show-config.js';
import { showQr } from './commands/show-qr.js';

export function cli(argv) {
  const program = new Command();

  program
    .name('wg-manager')
    .description('WireGuard VPN server manager with multi-user support')
    .version('1.0.0');

  program
    .command('setup')
    .description('Install WireGuard packages, generate server keys, and start the VPN service')
    .option('--port <number>', 'UDP listen port', '51820')
    .option('--subnet <cidr>', 'Server VPN subnet', '10.0.0.1/24')
    .option('--dns <ip>', 'DNS server pushed to clients', '1.1.1.1')
    .option('--mtu <number>', 'Tunnel MTU', '1420')
    .option('--interface <name>', 'WireGuard interface name', 'wg0')
    .option('--force-install', 'Force package installation even if wg exists')
    .action(setup);

  program
    .command('add-user <name>')
    .description('Add a new VPN user (idempotent — reuses existing keys if user exists)')
    .option('--qr', 'Also display QR code for mobile app')
    .option('--ip <address>', 'Assign a specific IP instead of auto-allocating')
    .action(addUser);

  program
    .command('remove-user <name>')
    .description('Remove a VPN user and their peer configuration')
    .option('--yes', 'Skip confirmation prompt')
    .action(removeUser);

  program
    .command('list-users')
    .description('List all registered VPN users')
    .option('--json', 'Output as JSON')
    .action(listUsers);

  program
    .command('refresh-server-keys')
    .description('Regenerate server keypair (invalidates ALL client configs)')
    .option('--yes', 'Skip confirmation prompt')
    .action(refreshServerKeys);

  program
    .command('refresh-user-keys <name>')
    .description('Regenerate keypair for a specific user')
    .action(refreshUserKeys);

  program
    .command('show-config <name>')
    .description('Print client configuration for a user')
    .option('--save <path>', 'Save config to a specific file path')
    .action(showConfig);

  program
    .command('show-qr <name>')
    .description('Display QR code for a user\'s client configuration')
    .option('--png <path>', 'Also save QR code as PNG file')
    .action(showQr);

  program.parse(argv);
}
