import { execSync } from 'node:child_process';

export function getPublicIp() {
  // Try EC2 IMDSv2
  try {
    const token = execSync(
      'curl -fsS --max-time 2 -X PUT "http://169.254.169.254/latest/api/token" -H "X-aws-ec2-metadata-token-ttl-seconds: 21600"',
      { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
    ).trim();
    if (token) {
      const ip = execSync(
        `curl -fsS --max-time 2 -H "X-aws-ec2-metadata-token: ${token}" "http://169.254.169.254/latest/meta-data/public-ipv4"`,
        { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
      ).trim();
      if (ip) return ip;
    }
  } catch {}

  // Try EC2 IMDSv1
  try {
    const ip = execSync(
      'curl -fsS --max-time 3 "http://169.254.169.254/latest/meta-data/public-ipv4"',
      { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
    ).trim();
    if (ip) return ip;
  } catch {}

  // Fallback to public IP services
  const fallbacks = [
    'https://api.ipify.org',
    'https://ifconfig.me/ip',
  ];
  for (const url of fallbacks) {
    try {
      const ip = execSync(
        `curl -fsS --max-time 5 "${url}"`,
        { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
      ).trim();
      if (ip) return ip;
    } catch {}
  }

  return null;
}
