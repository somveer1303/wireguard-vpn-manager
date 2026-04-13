export function allocateIp(state, specificIp = null) {
  const baseOctets = state.server.address.split('/')[0].split('.').slice(0, 3);
  const base = baseOctets.join('.');

  const usedIps = new Set(
    Object.values(state.users).map((u) => u.assignedIp)
  );

  if (specificIp) {
    if (usedIps.has(specificIp)) {
      throw new Error(`IP ${specificIp} is already assigned to another user`);
    }
    return specificIp;
  }

  // Scan from .2 to .254, reuse gaps
  for (let octet = 2; octet <= 254; octet++) {
    const candidate = `${base}.${octet}`;
    if (!usedIps.has(candidate)) {
      return candidate;
    }
  }

  throw new Error('No available IP addresses in the subnet (all 253 slots used)');
}
