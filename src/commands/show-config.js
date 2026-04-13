import fs from 'node:fs';
import { loadState } from '../state/store.js';
import { generateClientConf } from '../config/client-conf.js';

export function showConfig(name, opts) {
  const state = loadState();

  if (!state.server) {
    console.error('Error: server not set up yet. Run `wg-manager setup` first.');
    process.exit(1);
  }

  if (!state.users[name]) {
    console.error(`Error: user '${name}' not found.`);
    process.exit(1);
  }

  const conf = generateClientConf(state, name);

  if (opts.save) {
    fs.writeFileSync(opts.save, conf, { mode: 0o600 });
    console.log(`Config saved to: ${opts.save}`);
  }

  console.log(conf);
}
