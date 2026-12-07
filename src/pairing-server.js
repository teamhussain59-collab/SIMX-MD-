import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadBranding, saveBranding } from './branding.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const imageTypes = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

function safeEqual(left, right) {
  const a = Buffer.from(String(left || ''));
  const b = Buffer.from(String(right || ''));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function createPairingServer({ config = {}, getStatus, requestPairingCode }) {
  const app = express();
  const attempts = new Map();
  const adminSessions = new Map();
  const dataDir = path.resolve(config.dataDir || path.join(here, '../data'));
  const adminPassword = config.pairingAdminPassword || config.pairingPagePassword || '';
  app.use(express.json({ limit: '3mb' }));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  app.disable('x-powered-by');
  app.use(express.static(path.join(here, '../public')));
  app.get('/admin', (_req, res) => res.sendFile(path.join(here, '../public/admin.html')));

  app.get('/health', (_req, res) => res.json({ ok: true, service: 'SIMX MD', status: getStatus() }));
  app.get('/api/status', (_req, res) => res.json({ ok: true, status: getStatus() }));
  app.get('/api/branding', async (_req, res) => res.json({ ok: true, branding: await loadBranding(dataDir) }));
  app.get('/custom-logo', async (_req, res) => {
    const branding = await loadBranding(dataDir);
    if (!branding.logoFile) return res.status(404).end();
    return res.sendFile(path.join(dataDir, branding.logoFile), { dotfiles: 'deny' }, (error) => { if (error && !res.headersSent) res.status(404).end(); });
  });

  app.post('/pair', async (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const previous = attempts.get(ip) || 0;
    if (now - previous < 60_000) return res.status(429).json({ error: 'Please wait one minute before requesting another code.' });
    const number = String(req.body?.number || '').replace(/\D/g, '');
    if (!/^\d{8,15}$/.test(number)) return res.status(400).json({ error: 'Enter a valid WhatsApp number with country code.' });
    attempts.set(ip, now);
    try {
      const code = await requestPairingCode(number);
      return res.json({ ok: true, code, status: getStatus(), message: 'Enter this code on the same WhatsApp phone.' });
    } catch (error) {
      return res.status(429).json({ error: 'Pairing request failed. Wait before trying again.', detail: error.message });
    }
  });

  app.post('/api/admin/login', (req, res) => {
    if (!adminPassword || !safeEqual(req.body?.password, adminPassword)) return res.status(401).json({ ok: false, error: 'Invalid admin password.' });
    const token = crypto.randomBytes(32).toString('hex');
    adminSessions.set(token, Date.now() + 6 * 60 * 60 * 1000);
    return res.json({ ok: true, token });
  });

  const requireAdmin = (req, res, next) => {
    const token = String(req.get('x-admin-token') || req.body?.token || '');
    if (!adminSessions.has(token) || adminSessions.get(token) < Date.now()) return res.status(401).json({ ok: false, error: 'Admin login required.' });
    return next();
  };

  app.get('/api/admin/branding', requireAdmin, async (_req, res) => res.json({ ok: true, branding: await loadBranding(dataDir) }));
  app.post('/api/admin/branding', requireAdmin, async (req, res) => {
    try {
      const branding = await saveBranding(dataDir, req.body?.branding || {});
      const logoData = String(req.body?.logoData || '');
      if (logoData) {
        const match = logoData.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
        if (!match || Buffer.byteLength(match[2], 'base64') > 2 * 1024 * 1024) return res.status(400).json({ ok: false, error: 'Logo must be PNG, JPG or WEBP and smaller than 2 MB.' });
        const logoFile = `custom-logo.${imageTypes[match[1]]}`;
        await fs.mkdir(dataDir, { recursive: true, mode: 0o700 });
        await fs.writeFile(path.join(dataDir, logoFile), Buffer.from(match[2], 'base64'), { mode: 0o600 });
        const updated = await saveBranding(dataDir, { ...branding, logoFile });
        return res.json({ ok: true, branding: updated });
      }
      return res.json({ ok: true, branding });
    } catch (error) { return res.status(400).json({ ok: false, error: error.message }); }
  });
  return app;
}
