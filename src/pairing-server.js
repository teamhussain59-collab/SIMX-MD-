import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export function createPairingServer({ getStatus, requestPairingCode }) {
  const app = express();
  const attempts = new Map();
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  app.disable('x-powered-by');
  app.use(express.static(path.join(here, '../public')));

  app.get('/health', (_req, res) => res.json({ ok: true, service: 'SIMX MD', status: getStatus() }));
  app.get('/api/status', (_req, res) => res.json({ ok: true, status: getStatus() }));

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
  return app;
}
