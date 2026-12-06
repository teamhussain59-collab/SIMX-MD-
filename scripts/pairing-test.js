import makeWASocket, { DisconnectReason, fetchLatestBaileysVersion, useMultiFileAuthState } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import P from 'pino';
import fs from 'node:fs/promises';

const number = String(process.env.PAIR_NUMBER || '').replace(/\D/g, '');
if (!/^\d{8,15}$/.test(number)) throw new Error('PAIR_NUMBER must be supplied as country-code digits.');
const sessionDir = process.env.SESSION_DIR || './sessions/pairing-test';
await fs.mkdir(sessionDir, { recursive: true, mode: 0o700 });
const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
const { version } = await fetchLatestBaileysVersion();
const logger = P({ level: process.env.LOG_LEVEL || 'warn' });
const socket = makeWASocket({ version, auth: state, printQRInTerminal: false, logger, browser: ['SIMX MD Pairing Test', 'Chrome', '1.0.0'] });
socket.ev.on('creds.update', saveCreds);
socket.ev.on('connection.update', ({ connection, lastDisconnect }) => {
  if (connection === 'open') {
    console.log('PAIRING_STATUS=CONNECTED');
    setTimeout(() => process.exit(0), 3000);
  }
  if (connection === 'close') {
    const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
    if (code === DisconnectReason.loggedOut) process.exit(2);
  }
});
await new Promise((resolve) => setTimeout(resolve, 1500));
const pairingCode = await socket.requestPairingCode(number);
console.log(`PAIRING_CODE=${pairingCode}`);
console.log('Enter this code on the same WhatsApp phone within the allowed time.');
setTimeout(() => { console.error('PAIRING_STATUS=TIMEOUT'); process.exit(3); }, 120000);
