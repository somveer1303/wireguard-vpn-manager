import fs from 'node:fs';

export function requireRoot() {
  if (process.getuid() !== 0) {
    console.error('Error: this command must be run as root (sudo wg-manager ...)');
    process.exit(1);
  }
}

export function ensureDir(dirPath, mode = 0o700) {
  fs.mkdirSync(dirPath, { recursive: true, mode });
}

export function secureWrite(filePath, content, mode = 0o600) {
  const tmp = filePath + '.tmp';
  fs.writeFileSync(tmp, content, { mode });
  fs.renameSync(tmp, filePath);
}
