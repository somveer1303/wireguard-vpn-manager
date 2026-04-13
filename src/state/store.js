import fs from 'node:fs';
import path from 'node:path';

const STATE_PATH = '/etc/wireguard/wg-state.json';
const CLIENTS_DIR = '/etc/wireguard/clients';

function defaultState() {
  return {
    version: 1,
    server: null,
    users: {},
  };
}

export function loadState() {
  try {
    const data = fs.readFileSync(STATE_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    if (err.code === 'ENOENT') return defaultState();
    throw err;
  }
}

export function saveState(state) {
  const dir = path.dirname(STATE_PATH);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });

  const tmp = STATE_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2) + '\n', { mode: 0o600 });
  fs.renameSync(tmp, STATE_PATH);
}

export function saveClientConfig(name, content) {
  fs.mkdirSync(CLIENTS_DIR, { recursive: true, mode: 0o700 });
  const filePath = path.join(CLIENTS_DIR, `${name}.conf`);
  const tmp = filePath + '.tmp';
  fs.writeFileSync(tmp, content, { mode: 0o600 });
  fs.renameSync(tmp, filePath);
  return filePath;
}

export function deleteClientConfig(name) {
  const filePath = path.join(CLIENTS_DIR, `${name}.conf`);
  try {
    fs.unlinkSync(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

export function getStatePath() {
  return STATE_PATH;
}

export function getClientsDir() {
  return CLIENTS_DIR;
}
