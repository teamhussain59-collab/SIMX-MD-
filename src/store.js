import fs from 'node:fs/promises';
import path from 'node:path';

export async function ensureDirs(config) {
  await fs.mkdir(config.sessionDir, { recursive: true, mode: 0o700 });
  await fs.mkdir(config.dataDir, { recursive: true, mode: 0o700 });
}

export function sessionPath(config, accountId = 'primary') {
  return path.join(config.sessionDir, accountId);
}
