import fs from 'node:fs/promises';

const defaults = { autoReact: false, autoRead: false, autoStatus: false, alwaysOnline: false, typing: false };

export async function loadSettings(file) {
  try { return { ...defaults, ...JSON.parse(await fs.readFile(file, 'utf8')) }; }
  catch { return { ...defaults }; }
}

export async function saveSettings(file, settings) {
  await fs.writeFile(file, `${JSON.stringify(settings, null, 2)}\n`, { mode: 0o600 });
}

export { defaults };
