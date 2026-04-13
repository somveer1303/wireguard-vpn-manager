import { requireRoot } from '../utils/permissions.js';
import { runScript } from '../utils/shell.js';
import { loadState, saveState, saveClientConfig } from '../state/store.js';
import { generateServerConf } from '../config/server-conf.js';
import { generateClientConf } from '../config/client-conf.js';
import { secureWrite } from '../utils/permissions.js';

export function refreshUserKeys(name) {
  requireRoot();

  const state = loadState();

  if (!state.server) {
    console.error('Error: server not set up yet. Run `wg-manager setup` first.');
    process.exit(1);
  }

  if (!state.users[name]) {
    console.error(`Error: user '${name}' not found.`);
    process.exit(1);
  }

  // Generate new keypair
  console.log(`Regenerating keys for user '${name}'...`);
  const keys = JSON.parse(runScript('wg-keygen.sh'));
  state.users[name].privateKey = keys.privateKey;
  state.users[name].publicKey = keys.publicKey;
  state.users[name].keysRefreshedAt = new Date().toISOString();

  saveState(state);

  // Regenerate server config (peer pubkey changed) and reload
  const confPath = `/etc/wireguard/${state.server.interfaceName}.conf`;
  secureWrite(confPath, generateServerConf(state));

  try {
    runScript('wg-service.sh', ['reload', state.server.interfaceName]);
  } catch {
    runScript('wg-service.sh', ['restart', state.server.interfaceName]);
  }

  // Save and display new client config
  const clientConf = generateClientConf(state, name);
  const savedPath = saveClientConfig(name, clientConf);

  console.log(`Keys refreshed. New config saved to: ${savedPath}`);
  console.log('');
  console.log('>>> New client configuration:');
  console.log('');
  console.log(clientConf);
}
