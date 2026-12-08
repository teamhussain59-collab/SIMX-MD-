import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadBranding, saveBranding } from './branding.js';
import { issueEditorPassword, normalizeUserNumber, readProfile, saveOwnerDisplay, userDir, verifyEditorPassword } from './user-profiles.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const imageTypes = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

export function createPairingServer({ config = {}, getStatus, requestPairingCode }) {
  const app = express();
  const attempts = new Map();
  const adminSessions = new Map();
  const dataDir = path.resolve(config.dataDir || path.join(here, '../data'));
  app.use(express.json({ limit: '3mb' }));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  app.disable('x-powered-by');
  app.use(express.static(path.join(here, '../public')));
  app.get('/admin', (_req, res) => res.sendFile(path.join(here, '../public/admin.html')));
  app.get('/health', (_req, res) => res.json({ ok: true, service: 'SIMX MD', status: getStatus() }));
  app.get('/api/status', (_req, res) => res.json({ ok: true, status: getStatus() }));

  app.post('/pair', async (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const previous = attempts.get(ip) || 0;
    if (now - previous < 60_000) return res.status(429).json({ error: 'Please wait one minute before requesting another code.' });
    let number;
    try { number = normalizeUserNumber(req.body?.number); } catch (error) { return res.status(400).json({ error: error.message }); }
    attempts.set(ip, now);
    try {
      const code = await requestPairingCode(number);
      const account = await issueEditorPassword(dataDir, number);
      return res.json({ ok: true, code, status: getStatus(), userId: account.userId, editorPassword: account.password, editorUrl: `/admin?user=${account.userId}`, message: 'Save this editor password. It controls only this WhatsApp profile.' });
    } catch (error) {
      return res.status(429).json({ error: 'Pairing request failed. Wait before trying again.', detail: error.message });
    }
  });

  app.post('/api/admin/login', async (req, res) => {
    try {
      const userId = normalizeUserNumber(req.body?.userId);
      if (!(await verifyEditorPassword(dataDir, userId, req.body?.password))) return res.status(401).json({ ok: false, error: 'Invalid profile password.' });
      const token = crypto.randomBytes(32).toString('hex');
      adminSessions.set(token, { userId, expiresAt: Date.now() + 6 * 60 * 60 * 1000 });
      return res.json({ ok: true, token, userId });
    } catch (error) { return res.status(400).json({ ok: false, error: error.message }); }
  });

  const requireAdmin = (req, res, next) => {
    const token = String(req.get('x-admin-token') || req.body?.token || '');
    const session = adminSessions.get(token);
    if (!session || session.expiresAt < Date.now()) return res.status(401).json({ ok: false, error: 'Profile login required.' });
    req.userId = session.userId;
    return next();
  };

  app.get('/api/admin/branding', requireAdmin, async (req, res) => {
    const profile = await readProfile(dataDir, req.userId);
    return res.json({ ok: true, branding: await loadBranding(userDir(dataDir, req.userId)), ownerDisplay: profile?.ownerDisplay || req.userId, userId: req.userId });
  });
  app.post('/api/admin/branding', requireAdmin, async (req, res) => {
    try {
      const accountDir = userDir(dataDir, req.userId);
      const branding = await saveBranding(accountDir, req.body?.branding || {});
      if (req.body?.ownerDisplay !== undefined) await saveOwnerDisplay(dataDir, req.userId, req.body.ownerDisplay);
      const logoData = String(req.body?.logoData || '');
      if (logoData) {
        const match = logoData.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
        if (!match || Buffer.byteLength(match[2], 'base64') > 2 * 1024 * 1024) return res.status(400).json({ ok: false, error: 'Logo must be PNG, JPG or WEBP and smaller than 2 MB.' });
        const logoFile = `custom-logo.${imageTypes[match[1]]}`;
        await fs.writeFile(path.join(accountDir, logoFile), Buffer.from(match[2], 'base64'), { mode: 0o600 });
        return res.json({ ok: true, branding: await saveBranding(accountDir, { ...branding, logoFile }) });
      }
      return res.json({ ok: true, branding });
    } catch (error) { return res.status(400).json({ ok: false, error: error.message }); }
  });
  return app;
}
