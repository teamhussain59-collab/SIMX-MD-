import makeWASocket, { DisconnectReason, fetchLatestBaileysVersion, useMultiFileAuthState } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import P from 'pino';
import QRCode from 'qrcode';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { askOllama, country, define, githubLookup, joke, prayer, quote, shortUrl, translate, weather, wikipedia } from './public-apis.js';
import { loadSettings, saveSettings } from './settings.js';
import { renderCommandCatalog } from '../commands/catalog.js';
import { utilityCommand } from '../commands/utilities.js';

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
    this.settingsFile = path.join(config.dataDir, 'settings.json');
    this.settings = { autoReact: false, autoRead: false, autoStatus: false, alwaysOnline: false, typing: false };
    this.reactionTimes = new Map();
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
    this.settings = await loadSettings(this.settingsFile);
    const { state, saveCreds } = await useMultiFileAuthState(this.sessionPath);
    const { version } = await fetchLatestBaileysVersion();
    this.status = 'CONNECTING';
    this.socket = makeWASocket({ version, auth: state, printQRInTerminal: false, logger: this.logger, browser: ['SIMX MD', 'Chrome', '1.0.0'], markOnlineOnConnect: false });
    this.socket.ev.on('creds.update', saveCreds);
    this.socket.ev.on('connection.update', ({ connection, lastDisconnect }) => {
      if (connection === 'open') { this.status = 'CONNECTED'; this.lastError = null; if (this.settings.alwaysOnline) this.socket.sendPresenceUpdate('available').catch(() => {}); }
      if (connection === 'close') {
        this.status = 'DISCONNECTED';
        this.lastError = lastDisconnect?.error?.message || 'Connection closed';
        const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
        if (code !== DisconnectReason.loggedOut && !pairingOnly) this.scheduleReconnect();
      }
    });
    this.socket.ev.on('messages.upsert', async ({ messages }) => {
      for (const message of messages) {
        try { await this.applyAutomation(message); await this.handleMessage(message); } catch (error) { this.logger.error({ error }, 'message handling failed'); }
      }
    });
  }

  scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => { this.reconnectTimer = null; this.start().catch((e) => { this.lastError = e.message; }); }, 5000);
  }

  async reply(jid, text, quoted) { return this.socket.sendMessage(jid, { text: String(text).slice(0, 4000) }, { quoted }); }

  isOwner(message) {
    const sender = message.key.participant || message.key.remoteJid || '';
    const digits = sender.split('@')[0].replace(/\D/g, '');
    return Boolean(this.config.ownerNumber) && digits === this.config.ownerNumber;
  }

  async applyAutomation(message) {
    if (message.key.fromMe || !message.key.remoteJid) return;
    const jid = message.key.remoteJid;
    if (jid === 'status@broadcast') {
      if (this.settings.autoStatus) await this.socket.readMessages([message.key]);
      return;
    }
    if (this.settings.autoRead) await this.socket.readMessages([message.key]);
    if (this.settings.typing) await this.socket.sendPresenceUpdate('composing', jid);
    if (this.settings.autoReact) {
      const last = this.reactionTimes.get(jid) || 0;
      if (Date.now() - last > 30_000) {
        this.reactionTimes.set(jid, Date.now());
        await this.socket.sendMessage(jid, { react: { text: this.config.autoReactEmoji, key: message.key } });
      }
    }
  }

  async setAutomation(command, args, message, jid) {
    if (!this.isOwner(message)) return this.reply(jid, 'Only the bot owner can change automation settings.', message);
    const key = { autoreact: 'autoReact', autoread: 'autoRead', autostatus: 'autoStatus', alwaysonline: 'alwaysOnline', typing: 'typing' }[command];
    if (!key) return;
    if (!['on', 'off'].includes(args.toLowerCase())) return this.reply(jid, `Usage: ${this.config.prefix}${command} on|off`, message);
    this.settings[key] = args.toLowerCase() === 'on';
    await saveSettings(this.settingsFile, this.settings);
    return this.reply(jid, `${command} is now ${this.settings[key] ? 'ON' : 'OFF'}.`, message);
  }

  async handleMessage(message) {
    const text = message.message?.conversation || message.message?.extendedTextMessage?.text || '';
    const jid = message.key.remoteJid;
    if (!text.startsWith(this.config.prefix) || !jid || message.key.fromMe) return;
    const parts = text.slice(this.config.prefix.length).trim().split(/\s+/);
    const command = (parts.shift() || '').toLowerCase();
    const args = parts.join(' ').trim();
    const uptime = Math.floor((Date.now() - this.startedAt) / 1000);
    if (['autoreact', 'autoread', 'autostatus', 'alwaysonline', 'typing'].includes(command)) return this.setAutomation(command, args, message, jid);
    if (command === 'autos' || command === 'automation') return this.reply(jid, `Automation settings:\n${Object.entries(this.settings).map(([key, value]) => `${key}: ${value ? 'ON' : 'OFF'}`).join('\n')}`, message);
    if (command === 'vv') return this.reply(jid, 'The .vv command is not available because it would bypass WhatsApp view-once privacy. Send media normally if you want the bot to process it.', message);
    const menu = `╭───〔 SIMX MD 〕───╮\n│ Professional WhatsApp bot\n├─ General\n│ ${this.config.prefix}menu  ${this.config.prefix}help  ${this.config.prefix}ping\n│ ${this.config.prefix}alive ${this.config.prefix}runtime ${this.config.prefix}repo\n│ ${this.config.prefix}channel ${this.config.prefix}news\n├─ Free APIs\n│ ${this.config.prefix}weather ${this.config.prefix}wiki ${this.config.prefix}country\n│ ${this.config.prefix}prayer ${this.config.prefix}translate ${this.config.prefix}define\n│ ${this.config.prefix}joke ${this.config.prefix}quote ${this.config.prefix}advice\n│ ${this.config.prefix}github ${this.config.prefix}shorturl ${this.config.prefix}qr\n├─ AI / media\n│ ${this.config.prefix}ai <prompt>  ${this.config.prefix}song <query>\n├─ Automation (owner)\n│ ${this.config.prefix}autoreact ${this.config.prefix}autoread ${this.config.prefix}autostatus\n│ ${this.config.prefix}typing ${this.config.prefix}alwaysonline ${this.config.prefix}autos\n├─ Group tools\n│ ${this.config.prefix}groupinfo ${this.config.prefix}tagall ${this.config.prefix}link\n╰────────────────────╯`;
    if (command === 'commands') return this.reply(jid, `SIMX MD COMMAND CATALOG\n${renderCommandCatalog(this.config.prefix)}`, message);
    if (['time', 'date', 'uuid', 'random', 'base64encode', 'base64decode', 'md5', 'sha256', 'lowercase', 'uppercase', 'reverse', 'length'].includes(command)) return this.reply(jid, utilityCommand(command, args), message);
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
    if (command === 'define' || command === 'meaning') return this.reply(jid, await safe(() => define(args), 'Usage: .define <word>'), message);
    if (command === 'joke') return this.reply(jid, await safe(joke, 'Joke API unavailable.'), message);
    if (command === 'quote') return this.reply(jid, await safe(quote, 'Quote API unavailable.'), message);
    if (command === 'advice' || command === 'tip') return this.reply(jid, await safe(advice, 'Advice API unavailable.'), message);
    if (command === 'github' || command === 'gh') return this.reply(jid, await safe(() => githubLookup(args), 'Usage: .github <username>'), message);
    if (command === 'shorturl' || command === 'short') return this.reply(jid, await safe(() => shortUrl(args), 'Usage: .shorturl <https://...>'), message);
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
