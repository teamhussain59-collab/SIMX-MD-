import makeWASocket, { DisconnectReason, fetchLatestBaileysVersion, useMultiFileAuthState } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import P from 'pino';
import QRCode from 'qrcode';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { askOllama, country, prayer, translate, weather, wikipedia } from './public-apis.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class SimxBot {
  constructor({ config, sessionPath }) {
    this.config = config;
    this.sessionPath = sessionPath;
    this.socket = null;
    this.status = 'STOPPED';
    this.lastError = null;
    this.startedAt = Date.now();
    this.reconnectTimer = null;
    this.logger = P({ level: config.logLevel });
  }

  getStatus() { return this.status; }

  async requestPairingCode(number) {
    if (!this.socket) await this.start({ pairingOnly: true });
    if (this.status === 'CONNECTED') throw new Error('Already connected.');
    await sleep(2500);
    const code = await this.socket.requestPairingCode(number);
    this.status = 'PAIRING_CODE_READY';
    return code;
  }

  async start({ pairingOnly = false } = {}) {
    const { state, saveCreds } = await useMultiFileAuthState(this.sessionPath);
    const { version } = await fetchLatestBaileysVersion();
    this.status = 'CONNECTING';
    this.socket = makeWASocket({ version, auth: state, printQRInTerminal: false, logger: this.logger, browser: ['SIMX MD', 'Chrome', '1.0.0'], markOnlineOnConnect: false });
    this.socket.ev.on('creds.update', saveCreds);
    this.socket.ev.on('connection.update', ({ connection, lastDisconnect }) => {
      if (connection === 'open') { this.status = 'CONNECTED'; this.lastError = null; }
      if (connection === 'close') {
        this.status = 'DISCONNECTED';
        this.lastError = lastDisconnect?.error?.message || 'Connection closed';
        const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
        if (code !== DisconnectReason.loggedOut && !pairingOnly) this.scheduleReconnect();
      }
    });
    this.socket.ev.on('messages.upsert', async ({ messages }) => {
      for (const message of messages) {
        try { await this.handleMessage(message); } catch (error) { this.logger.error({ error }, 'command failed'); }
      }
    });
  }

  scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => { this.reconnectTimer = null; this.start().catch((e) => { this.lastError = e.message; }); }, 5000);
  }

  async reply(jid, text, quoted) { return this.socket.sendMessage(jid, { text: String(text).slice(0, 4000) }, { quoted }); }

  async handleMessage(message) {
    const text = message.message?.conversation || message.message?.extendedTextMessage?.text || '';
    const jid = message.key.remoteJid;
    if (!text.startsWith(this.config.prefix) || !jid || message.key.fromMe) return;
    const parts = text.slice(this.config.prefix.length).trim().split(/\s+/);
    const command = (parts.shift() || '').toLowerCase();
    const args = parts.join(' ').trim();
    const uptime = Math.floor((Date.now() - this.startedAt) / 1000);
    const menu = `╭───〔 SIMX MD 〕───╮\n│ Professional WhatsApp bot\n├─ General\n│ ${this.config.prefix}menu  ${this.config.prefix}help  ${this.config.prefix}ping\n│ ${this.config.prefix}alive ${this.config.prefix}runtime ${this.config.prefix}repo\n│ ${this.config.prefix}channel ${this.config.prefix}news\n├─ Free APIs\n│ ${this.config.prefix}weather <city>\n│ ${this.config.prefix}wiki <topic>\n│ ${this.config.prefix}country <name>\n│ ${this.config.prefix}prayer <city>, <country>\n│ ${this.config.prefix}translate <lang> <text>\n│ ${this.config.prefix}qr <text>\n├─ AI / media\n│ ${this.config.prefix}ai <prompt>  ${this.config.prefix}song <query>\n├─ Group tools\n│ ${this.config.prefix}groupinfo ${this.config.prefix}tagall ${this.config.prefix}link\n╰────────────────────╯`;
    if (command === 'menu' || command === 'help') {
      const channel = 'https://whatsapp.com/channel/0029Vb9FRVV8F2pDezlyrD0q';
      try {
        const image = await readFile(path.resolve('media/simx-md-menu.png'));
        return this.socket.sendMessage(jid, { image, caption: `${menu}\n\n📢 Official channel: ${channel}\nTap the link to view and follow.` }, { quoted: message });
      } catch {
        return this.reply(jid, `${menu}\n\nOfficial channel: ${channel}`, message);
      }
    }
    if (command === 'channel' || command === 'news') return this.reply(jid, 'Official SIMX MD channel:\nhttps://whatsapp.com/channel/0029Vb9FRVV8F2pDezlyrD0q', message);
    if (command === 'ping') return this.reply(jid, 'Pong. SIMX MD is responsive.', message);
    if (command === 'alive') return this.reply(jid, `SIMX MD is online. Status: ${this.status}`, message);
    if (command === 'runtime') return this.reply(jid, `Runtime: ${formatDuration(uptime)}\nStatus: ${this.status}`, message);
    if (command === 'repo') return this.reply(jid, 'Source: https://github.com/teamhussain59-collab/SIMX-MD-', message);
    if (command === 'weather') return this.reply(jid, await safe(() => weather(args), 'Usage: .weather <city>'), message);
    if (command === 'wiki') return this.reply(jid, await safe(() => wikipedia(args), 'Usage: .wiki <topic>'), message);
    if (command === 'country') return this.reply(jid, await safe(() => country(args), 'Usage: .country <name>'), message);
    if (command === 'prayer') { const [city, countryName] = args.split(',').map((v) => v.trim()); return this.reply(jid, await safe(() => prayer(city, countryName), 'Usage: .prayer <city>, <country>'), message); }
    if (command === 'translate') { const [lang, ...words] = args.split(/\s+/); return this.reply(jid, await safe(() => translate(words.join(' '), lang || 'en'), 'Usage: .translate <language> <text>'), message); }
    if (command === 'ai') return this.reply(jid, await safe(() => askOllama(args, { baseUrl: this.config.ollamaBaseUrl, model: this.config.ollamaModel }), 'Ollama AI is unavailable. Install Ollama and set OLLAMA_MODEL.'), message);
    if (command === 'qr') { const buffer = await QRCode.toBuffer(args || 'SIMX MD'); return this.socket.sendMessage(jid, { image: buffer, caption: 'SIMX MD QR' }, { quoted: message }); }
    if (command === 'song' || command === 'play') return this.reply(jid, `Search result: https://www.youtube.com/results?search_query=${encodeURIComponent(args)}\nDownload only content you own or are licensed to use.`, message);
    if (command === 'groupinfo') return this.groupInfo(jid, message);
    if (command === 'tagall') return this.tagAll(jid, message);
    if (command === 'link') { const code = await this.socket.groupInviteCode(jid); return this.reply(jid, `Group invite link: https://chat.whatsapp.com/${code}`, message); }
  }

  async groupInfo(jid, message) { if (!jid.endsWith('@g.us')) return this.reply(jid, 'This command works in groups only.', message); const meta = await this.socket.groupMetadata(jid); return this.reply(jid, `Group: ${meta.subject}\nMembers: ${meta.participants.length}\nOwner: ${meta.owner || 'Unknown'}`, message); }
  async tagAll(jid, message) { if (!jid.endsWith('@g.us')) return this.reply(jid, 'This command works in groups only.', message); const meta = await this.socket.groupMetadata(jid); const mentions = meta.participants.map((p) => p.id); return this.socket.sendMessage(jid, { text: message.message?.conversation?.slice(8).trim() || 'Attention everyone!', mentions }, { quoted: message }); }
}

async function safe(fn, fallback) { try { return await fn(); } catch (error) { return `${fallback}\nError: ${error.message}`; } }
function formatDuration(total) { const h = Math.floor(total / 3600); const m = Math.floor((total % 3600) / 60); const s = total % 60; return `${h}h ${m}m ${s}s`; }
