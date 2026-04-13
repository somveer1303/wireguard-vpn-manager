export function generateClientConf(state, userName) {
  const user = state.users[userName];
  if (!user) throw new Error(`User '${userName}' not found`);

  const s = state.server;
  const endpoint = s.publicIp
    ? `Endpoint = ${s.publicIp}:${s.listenPort}`
    : `# Endpoint = YOUR_PUBLIC_IP:${s.listenPort}`;

  return [
    `[Interface]`,
    `PrivateKey = ${user.privateKey}`,
    `Address = ${user.assignedIp}/32`,
    `DNS = ${s.dns}`,
    `MTU = ${s.mtu}`,
    ``,
    `[Peer]`,
    `PublicKey = ${s.publicKey}`,
    `${endpoint}`,
    `AllowedIPs = 0.0.0.0/0, ::/0`,
    `PersistentKeepalive = 25`,
  ].join('\n') + '\n';
}
