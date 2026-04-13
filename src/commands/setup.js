import { requireRoot } from '../utils/permissions.js';
import { runScript } from '../utils/shell.js';
import { getPublicIp } from '../utils/public-ip.js';
import { loadState, saveState } from '../state/store.js';
import { generateServerConf } from '../config/server-conf.js';
import { secureWrite, ensureDir } from '../utils/permissions.js';

export function setup(opts) {
  requireRoot();

  // Install packages
  const installFlag = opts.forceInstall ? '--force' : '';
  console.log('Checking WireGuard installation...');
  runScript('install-packages.sh', installFlag ? [installFlag] : []);

  const state = loadState();

  // Generate or reuse server keys
  if (state.server && state.server.privateKey) {
    console.log('Server keys already exist — reusing (use refresh-server-keys to regenerate)');
  } else {
    console.log('Generating server keypair...');
    const keys = JSON.parse(runScript('wg-keygen.sh'));
    state.server = {
      privateKey: keys.privateKey,
      publicKey: keys.publicKey,
      createdAt: new Date().toISOString(),
      keysRefreshedAt: new Date().toISOString(),
    };
  }

  // Apply config options (update even if keys existed, in case user changed port/dns/etc)
  const s = state.server;
  s.address = opts.subnet;
  s.listenPort = parseInt(opts.port, 10);
  s.mtu = parseInt(opts.mtu, 10);
  s.dns = opts.dns;
  s.interfaceName = opts.interface;

  // Detect WAN and public IP
  console.log('Detecting network configuration...');
  s.wanInterface = runScript('detect-wan.sh');
  s.publicIp = getPublicIp();

  saveState(state);

  // Stop existing service
  console.log('Stopping existing WireGuard service (if any)...');
  runScript('wg-service.sh', ['stop', s.interfaceName]);

  // Enable IP forwarding
  runScript('sysctl-forward.sh');

  // Write server config
  const confPath = `/etc/wireguard/${s.interfaceName}.conf`;
  ensureDir('/etc/wireguard', 0o700);
  secureWrite(confPath, generateServerConf(state));

  // Start service
  console.log('Starting WireGuard service...');
  runScript('wg-service.sh', ['start', s.interfaceName]);

  console.log('');
  console.log('========================================================================');
  console.log(` WireGuard server is up: ${s.interfaceName} on UDP ${s.listenPort}`);
  console.log(` WAN interface (NAT):    ${s.wanInterface}`);
  console.log(` Server public key:      ${s.publicKey}`);
  console.log(` Public IP:              ${s.publicIp || '(not detected — set Endpoint manually)'}`);
  console.log(` Users configured:       ${Object.keys(state.users).length}`);
  console.log('========================================================================');
  console.log('');
  console.log('Next: add users with `sudo wg-manager add-user <name>`');
}
