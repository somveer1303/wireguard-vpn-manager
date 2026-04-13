import readline from 'node:readline';
import { requireRoot } from '../utils/permissions.js';
import { runScript } from '../utils/shell.js';
import { loadState, saveState, deleteClientConfig } from '../state/store.js';
import { generateServerConf } from '../config/server-conf.js';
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

export async function removeUser(name, opts) {
  requireRoot();

  const state = loadState();

  if (!state.users[name]) {
    console.log(`User '${name}' not found.`);
    return;
  }

  if (!opts.yes) {
    const ok = await confirm(`Remove user '${name}' (IP: ${state.users[name].assignedIp})? [y/N] `);
    if (!ok) {
      console.log('Cancelled.');
      return;
    }
  }

  delete state.users[name];
  saveState(state);

  // Delete client config file
  deleteClientConfig(name);

  // Regenerate server config and reload
  if (state.server) {
    const confPath = `/etc/wireguard/${state.server.interfaceName}.conf`;
    secureWrite(confPath, generateServerConf(state));

    try {
      runScript('wg-service.sh', ['reload', state.server.interfaceName]);
    } catch {
      runScript('wg-service.sh', ['restart', state.server.interfaceName]);
    }
  }

  console.log(`User '${name}' removed.`);
}
