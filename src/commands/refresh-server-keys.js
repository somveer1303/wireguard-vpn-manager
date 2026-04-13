import readline from 'node:readline';
import { requireRoot } from '../utils/permissions.js';
import { runScript } from '../utils/shell.js';
import { loadState, saveState, saveClientConfig } from '../state/store.js';
import { generateServerConf } from '../config/server-conf.js';
import { generateClientConf } from '../config/client-conf.js';
import { secureWrite } from '../utils/permissions.js';

function confirm(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.toLowerCase().startsWith('y'));
    });
  });
}

export async function refreshServerKeys(opts) {
  requireRoot();

  const state = loadState();

  if (!state.server) {
    console.error('Error: server not set up yet. Run `wg-manager setup` first.');
    process.exit(1);
  }

  const userCount = Object.keys(state.users).length;

  if (!opts.yes) {
    console.log('WARNING: Regenerating server keys invalidates ALL existing client configurations.');
    if (userCount > 0) {
      console.log(`         ${userCount} user(s) will need to update their configs.`);
    }
    const ok = await confirm('Proceed? [y/N] ');
    if (!ok) {
      console.log('Cancelled.');
      return;
    }
  }

  // Generate new server keys
  console.log('Generating new server keypair...');
  const keys = JSON.parse(runScript('wg-keygen.sh'));
  state.server.privateKey = keys.privateKey;
  state.server.publicKey = keys.publicKey;
  state.server.keysRefreshedAt = new Date().toISOString();

  saveState(state);

  // Regenerate server config
  const confPath = `/etc/wireguard/${state.server.interfaceName}.conf`;
  secureWrite(confPath, generateServerConf(state));

  // Regenerate all client configs (server pubkey changed)
  for (const name of Object.keys(state.users)) {
    const clientConf = generateClientConf(state, name);
    saveClientConfig(name, clientConf);
  }

  // Restart service
  runScript('wg-service.sh', ['restart', state.server.interfaceName]);

  console.log('Server keys refreshed.');
  console.log(`New server public key: ${state.server.publicKey}`);
  if (userCount > 0) {
    console.log(`\n${userCount} client config(s) updated in /etc/wireguard/clients/`);
    console.log('Distribute the new configs to your users.');
  }
}
