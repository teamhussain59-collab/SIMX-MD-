import makeWASocket, { DisconnectReason, fetchLatestBaileysVersion, useMultiFileAuthState } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import P from 'pino';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class SimxBot {
  constructor({ config, sessionPath }) {
    this.config = config;
    this.sessionPath = sessionPath;
    this.socket = null;
    this.status = 'STOPPED';
    this.lastError = null;
    this.reconnectTimer = null;
    this.logger = P({ level: config.logLevel });
  }

  getStatus() { return this.status; }

  async requestPairingCode(number) {
    if (!this.socket) await this.start({ pairingOnly: true });
    if (this.status === 'CONNECTED') throw new Error('Already connected.');
    await sleep(1500);
    const code = await this.socket.requestPairingCode(number);
    this.status = 'PAIRING_CODE_READY';
    return code;
  }

  async start({ pairingOnly = false } = {}) {
    const { state, saveCreds } = await useMultiFileAuthState(this.sessionPath);
    const { version } = await fetchLatestBaileysVersion();
    this.status = 'CONNECTING';
    this.socket = makeWASocket({ version, auth: state, printQRInTerminal: false, logger: this.logger, browser: ['SIMX MD', 'Chrome', '1.0.0'] });
    this.socket.ev.on('creds.update', saveCreds);
    this.socket.ev.on('connection.update', ({ connection, lastDisconnect }) => {
      if (connection === 'open') { this.status = 'CONNECTED'; this.lastError = null; }
      if (connection === 'close') {
        this.status = 'DISCONNECTED';
        const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
        if (code !== DisconnectReason.loggedOut && !pairingOnly) this.scheduleReconnect();
      }
    });
    this.socket.ev.on('messages.upsert', async ({ messages }) => {
      for (const message of messages) await this.handleMessage(message);
    });
  }

  scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => { this.reconnectTimer = null; this.start().catch((e) => { this.lastError = e.message; }); }, 5000);
  }

  async handleMessage(message) {
    const text = message.message?.conversation || message.message?.extendedTextMessage?.text || '';
    if (!text.startsWith(this.config.prefix) || !message.key.remoteJid) return;
    const [command] = text.slice(this.config.prefix.length).trim().split(/\s+/);
    const replies = {
      menu: 'SIMX MD commands: menu, ping, alive, song <legal URL/search term>, sticker (send media with caption).',
      ping: 'Pong.',
      alive: 'SIMX MD is online.'
    };
    if (replies[command]) await this.socket.sendMessage(message.key.remoteJid, { text: replies[command] }, { quoted: message });
    if (command === 'song') await this.socket.sendMessage(message.key.remoteJid, { text: 'Song module is being prepared. Use content you have rights to download.' }, { quoted: message });
  }
}
