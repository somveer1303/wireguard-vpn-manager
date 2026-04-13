import { requireRoot } from '../utils/permissions.js';
import { runScript, commandExists, runShell } from '../utils/shell.js';
import { loadState, saveState, saveClientConfig } from '../state/store.js';
import { generateServerConf } from '../config/server-conf.js';
import { generateClientConf } from '../config/client-conf.js';
import { allocateIp } from '../network/ip-allocator.js';
import { secureWrite } from '../utils/permissions.js';

export async function addUser(name, opts) {
  requireRoot();

  const state = loadState();

  if (!state.server) {
    console.error('Error: server not set up yet. Run `wg-manager setup` first.');
    process.exit(1);
  }

  // Idempotent: if user exists, show existing config
  if (state.users[name]) {
    console.log(`User '${name}' already exists (IP: ${state.users[name].assignedIp})`);
    console.log('Use `refresh-user-keys` to regenerate keys.');
    console.log('');
    const conf = generateClientConf(state, name);
    console.log(conf);

    if (opts.qr) {
      await printQr(conf);
    }
    return;
  }

  // Allocate IP
  const ip = allocateIp(state, opts.ip || null);

  // Generate keypair
  console.log(`Creating user '${name}' with IP ${ip}...`);
  const keys = JSON.parse(runScript('wg-keygen.sh'));

  state.users[name] = {
    privateKey: keys.privateKey,
    publicKey: keys.publicKey,
    assignedIp: ip,
    createdAt: new Date().toISOString(),
    keysRefreshedAt: new Date().toISOString(),
  };

  saveState(state);

  // Regenerate server config and reload
  const confPath = `/etc/wireguard/${state.server.interfaceName}.conf`;
  secureWrite(confPath, generateServerConf(state));

  try {
    runScript('wg-service.sh', ['reload', state.server.interfaceName]);
  } catch {
    // If reload fails (service not running), do a full restart
    runScript('wg-service.sh', ['restart', state.server.interfaceName]);
  }

  // Save client config
  const clientConf = generateClientConf(state, name);
  const savedPath = saveClientConfig(name, clientConf);

  console.log(`Client config saved to: ${savedPath}`);
  console.log('');
  console.log('>>> Client configuration:');
  console.log('');
  console.log(clientConf);

  if (opts.qr) {
    await printQr(clientConf);
  }
}

async function printQr(conf) {
  if (commandExists('qrencode')) {
    const escaped = conf.replace(/'/g, `'\\''`);
    process.stdout.write(runShell(`printf '%s' '${escaped}' | qrencode -t ansiutf8`));
    console.log('');
  } else {
    const QRCode = (await import('qrcode')).default;
    const qr = await QRCode.toString(conf, { type: 'utf8' });
    console.log(qr);
  }
}
