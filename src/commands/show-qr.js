import { loadState } from '../state/store.js';
import { generateClientConf } from '../config/client-conf.js';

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

  const QRCode = (await import('qrcode')).default;
  const conf = generateClientConf(state, name);

  // Display QR in terminal
  const qrTerminal = await QRCode.toString(conf, { type: 'terminal', small: true });
  console.log(`QR code for user '${name}':`);
  console.log('');
  console.log(qrTerminal);

  // Optionally save as PNG
  if (opts.png) {
    await QRCode.toFile(opts.png, conf, { width: 512, margin: 2 });
    console.log(`QR code PNG saved to: ${opts.png}`);
  }
}
