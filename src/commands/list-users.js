import { loadState } from '../state/store.js';

export function listUsers(opts) {
  const state = loadState();
  const users = state.users;
  const names = Object.keys(users);

  if (names.length === 0) {
    console.log('No users configured. Add one with `wg-manager add-user <name>`.');
    return;
  }

  if (opts.json) {
    const output = names.map((name) => ({
      name,
      ip: users[name].assignedIp,
      publicKey: users[name].publicKey,
      createdAt: users[name].createdAt,
    }));
    console.log(JSON.stringify(output, null, 2));
    return;
  }

  // Table output
  const header = ['Name', 'IP Address', 'Public Key', 'Created'];
  const rows = names.map((name) => {
    const u = users[name];
    const keyShort = u.publicKey.substring(0, 20) + '...';
    const created = u.createdAt ? u.createdAt.split('T')[0] : 'unknown';
    return [name, u.assignedIp, keyShort, created];
  });

  // Calculate column widths
  const widths = header.map((h, i) =>
    Math.max(h.length, ...rows.map((r) => r[i].length))
  );

  const pad = (str, w) => str + ' '.repeat(w - str.length);
  const sep = widths.map((w) => '-'.repeat(w)).join('  ');

  console.log(header.map((h, i) => pad(h, widths[i])).join('  '));
  console.log(sep);
  for (const row of rows) {
    console.log(row.map((c, i) => pad(c, widths[i])).join('  '));
  }
  console.log(`\nTotal: ${names.length} user(s)`);
}
