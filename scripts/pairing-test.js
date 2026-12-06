import makeWASocket, { DisconnectReason, fetchLatestBaileysVersion, useMultiFileAuthState } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import P from 'pino';
import fs from 'node:fs/promises';

const number = String(process.env.PAIR_NUMBER || '').replace(/\D/g, '');
if (!/^\d{8,15}$/.test(number)) throw new Error('PAIR_NUMBER must be supplied as country-code digits.');
const sessionDir = process.env.SESSION_DIR || './sessions/pairing-test';
await fs.mkdir(sessionDir, { recursive: true, mode: 0o700 });
console.log('\n╔══════════════════════════════════════╗');
console.log('║            S I M X   M D             ║');
console.log('║     PROFESSIONAL PAIRING TEST        ║');
console.log('╚══════════════════════════════════════╝');
console.log('SIMX MD • secure one-time pairing mode');
const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
const { version } = await fetchLatestBaileysVersion();
const logger = P({ level: process.env.LOG_LEVEL || 'warn' });
const socket = makeWASocket({ version, auth: state, printQRInTerminal: false, logger, browser: ['SIMX MD', 'Chrome', '1.0.0'], markOnlineOnConnect: false });
let codeRequested = false;
let connected = false;
socket.ev.on('creds.update', saveCreds);
socket.ev.on('connection.update', ({ connection, lastDisconnect }) => {
  if (connection === 'open') {
    connected = true;
    console.log('PAIRING_STATUS=CONNECTED');
    setTimeout(() => process.exit(0), 3000);
  }
  if (connection === 'close') {
    const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
    const reason = lastDisconnect?.error?.message || 'unknown disconnect reason';
    console.error(`PAIRING_STATUS=DISCONNECTED code=${code || 'unknown'} reason=${reason}`);
    if (!connected) process.exitCode = 4;
    if (code === DisconnectReason.loggedOut) process.exit(2);
  }
});
// Give the socket time to establish its transport before making one pairing request.
await new Promise((resolve) => setTimeout(resolve, 4000));
if (connected) throw new Error('This session is already connected; do not request another code.');
if (!codeRequested) {
  codeRequested = true;
  const pairingCode = await socket.requestPairingCode(number);
  console.log(`PAIRING_CODE=${pairingCode}`);
  console.log('On the same phone: WhatsApp > Linked devices > Link a device > Link with phone number instead.');
}
setTimeout(() => { console.error('PAIRING_STATUS=TIMEOUT'); process.exit(3); }, 120000);
