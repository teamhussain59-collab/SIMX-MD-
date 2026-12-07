import fs from 'node:fs/promises';
import path from 'node:path';

export const defaultBranding = {
  name: 'SIMX MD',
  tagline: 'PROFESSIONAL WHATSAPP BOT',
  intro: 'Professional WhatsApp bot with real tools, APIs and smart automation.',
  menuFooter: 'Powered by SIMX MD',
  logoFile: ''
};

export function brandingPath(dataDir) { return path.join(dataDir, 'branding.json'); }

export async function loadBranding(dataDir) {
  try {
    const saved = JSON.parse(await fs.readFile(brandingPath(dataDir), 'utf8'));
    return { ...defaultBranding, ...sanitizeBranding(saved) };
  } catch {
    return { ...defaultBranding };
  }
}

export async function saveBranding(dataDir, input) {
  const branding = { ...defaultBranding, ...sanitizeBranding(input) };
  await fs.mkdir(dataDir, { recursive: true, mode: 0o700 });
  await fs.writeFile(brandingPath(dataDir), `${JSON.stringify(branding, null, 2)}\n`, { mode: 0o600 });
  return branding;
}

export function sanitizeBranding(input = {}) {
  const text = (value, max) => String(value ?? '').trim().slice(0, max);
  return {
    name: text(input.name, 40) || defaultBranding.name,
    tagline: text(input.tagline, 80) || defaultBranding.tagline,
    intro: text(input.intro, 240) || defaultBranding.intro,
    menuFooter: text(input.menuFooter, 120) || defaultBranding.menuFooter,
    logoFile: /^[\w.-]{1,80}$/.test(String(input.logoFile || '')) ? String(input.logoFile) : ''
  };
}
