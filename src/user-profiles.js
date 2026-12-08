import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const validNumber = /^\d{8,15}$/;

export function normalizeUserNumber(value) {
  const number = String(value || '').replace(/\D/g, '');
  if (!validNumber.test(number)) throw new Error('Enter a valid WhatsApp number with country code.');
  return number;
}

export function userDir(dataDir, number) { return path.join(dataDir, 'users', normalizeUserNumber(number)); }
export function userSessionDir(sessionDir, number) { return path.join(sessionDir, 'users', normalizeUserNumber(number)); }

function profilePath(dataDir, number) { return path.join(userDir(dataDir, number), 'profile.json'); }
function hash(value) { return crypto.createHash('sha256').update(String(value)).digest('hex'); }

export async function issueEditorPassword(dataDir, number) {
  const normalized = normalizeUserNumber(number);
  const dir = userDir(dataDir, normalized);
  await fs.mkdir(dir, { recursive: true, mode: 0o700 });
  const password = `SIMX-${crypto.randomBytes(12).toString('base64url')}`;
  const profile = { userId: normalized, ownerDisplay: normalized, passwordHash: hash(password), createdAt: new Date().toISOString() };
  await fs.writeFile(profilePath(dataDir, normalized), `${JSON.stringify(profile, null, 2)}\n`, { mode: 0o600 });
  return { userId: normalized, password, ownerDisplay: normalized };
}

export async function readProfile(dataDir, number) {
  try { return JSON.parse(await fs.readFile(profilePath(dataDir, normalizeUserNumber(number)), 'utf8')); }
  catch { return null; }
}

export async function verifyEditorPassword(dataDir, number, password) {
  const profile = await readProfile(dataDir, number);
  return Boolean(profile && password && hash(password) === profile.passwordHash);
}

export async function saveOwnerDisplay(dataDir, number, ownerDisplay) {
  const profile = await readProfile(dataDir, number);
  if (!profile) throw new Error('User profile not found. Pair this number first.');
  const safe = String(ownerDisplay || '').trim().slice(0, 40);
  profile.ownerDisplay = safe || profile.userId;
  await fs.writeFile(profilePath(dataDir, profile.userId), `${JSON.stringify(profile, null, 2)}\n`, { mode: 0o600 });
  return profile;
}
