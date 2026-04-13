import { loadState } from '../state/store.js';
import { generateClientConf } from '../config/client-conf.js';
import { commandExists, runShell } from '../utils/shell.js';

export async function showQr(name, opts) {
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

  console.log(`QR code for user '${name}':`);
  console.log('');

  // Display QR in terminal — prefer system qrencode (matches WireGuard app expectations)
  if (commandExists('qrencode')) {
    const escaped = conf.replace(/'/g, `'\\''`);
    process.stdout.write(runShell(`printf '%s' '${escaped}' | qrencode -t ansiutf8`));
    console.log('');
  } else {
    const QRCode = (await import('qrcode')).default;
    const qrTerminal = await QRCode.toString(conf, { type: 'utf8' });
    console.log(qrTerminal);
  }

  // Optionally save as PNG
  if (opts.png) {
    const QRCode = (await import('qrcode')).default;
    await QRCode.toFile(opts.png, conf, { width: 512, margin: 2 });
    console.log(`QR code PNG saved to: ${opts.png}`);
  }
}
