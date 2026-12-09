import makeWASocket, { DisconnectReason, fetchLatestBaileysVersion, useMultiFileAuthState } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import P from 'pino';
import QRCode from 'qrcode';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { askOllama, country, define, githubLookup, joke, prayer, quote, shortUrl, translate, weather, wikipedia } from './public-apis.js';
import { loadSettings, saveSettings } from './settings.js';
import { renderCommandCatalog } from '../commands/catalog.js';
import { utilityCommand, utilityCommands } from '../commands/utilities.js';
import { groupCommandNames, groupHelp, normalizeTarget } from '../commands/groups.js';
import { channelCommandNames, channelHelp, channelKey, channelMetadataText } from '../commands/channels.js';
import { loadBranding } from './branding.js';
import { downloadCommandNames, downloadInfo, fetchDownload } from '../commands/downloads.js';

export class SimxBot {
  constructor({ config, sessionPath }) {
    this.config = config;
    this.sessionPath = sessionPath;
    this.socket = null;
    this.status = 'STOPPED';
    this.lastError = null;
    this.startedAt = Date.now();
    this.reconnectTimer = null;
    this.connectionReady = null;
    this.pairingReady = null;
    this.pairingInFlight = null;
    this.pairingWelcomePending = false;
    this.settingsFile = path.join(config.dataDir, 'settings.json');
    this.settings = { autoReact: false, autoRead: false, autoStatus: false, alwaysOnline: false, typing: false };
    this.reactionTimes = new Map();
    this.logger = P({ level: config.logLevel });
  }

  getStatus() { return this.status; }

  async requestPairingCode(number) {
    const phoneNumber = String(number || '').replace(/\D/g, '');
    if (!/^\d{8,15}$/.test(phoneNumber)) throw new Error('Use a valid WhatsApp number with country code.');
    if (this.status === 'CONNECTED') throw new Error('This number is already connected.');
    if (this.pairingInFlight) return this.pairingInFlight;
    this.pairingInFlight = (async () => {
      if (!this.socket || this.status === 'DISCONNECTED' || this.status === 'STOPPED') await this.start({ pairingOnly: true });
      await this.waitForPairingReady();
      const code = await this.socket.requestPairingCode(phoneNumber);
      this.status = 'PAIRING_CODE_READY';
      return code;
    })();
    try { return await this.pairingInFlight; } finally { this.pairingInFlight = null; }
  }

  async waitForSocketReady(timeoutMs = 15_000) {
    if (!this.socket?.waitForSocketOpen) throw new Error('WhatsApp socket is unavailable. Please try again.');
    await Promise.race([
      this.socket.waitForSocketOpen(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('WhatsApp connection did not become ready. Please try again.')), timeoutMs))
    ]);
  }

  async waitForPairingReady(timeoutMs = 15_000) {
    if (!this.pairingReady) throw new Error('WhatsApp pairing is unavailable. Please try again.');
    await Promise.race([
      this.pairingReady,
      new Promise((_, reject) => setTimeout(() => reject(new Error('WhatsApp pairing did not become ready. Please try again.')), timeoutMs))
    ]);
  }

  async start({ pairingOnly = false } = {}) {
    this.settings = await loadSettings(this.settingsFile);
    const { state, saveCreds } = await useMultiFileAuthState(this.sessionPath);
    const { version, isLatest } = await fetchLatestBaileysVersion();
    this.status = 'CONNECTING';
    this.connectionReady = new Promise((resolve, reject) => { this.resolveConnectionReady = resolve; this.rejectConnectionReady = reject; });
    this.pairingReady = new Promise((resolve, reject) => { this.resolvePairingReady = resolve; this.rejectPairingReady = reject; });
    this.logger.info({ version, isLatest }, 'using WhatsApp Web protocol version');
    this.socket = makeWASocket({
      version,
      auth: state,
      logger: this.logger,
      browser: ['Ubuntu', 'Chrome', '20.0.04'],
      markOnlineOnConnect: true,
      syncFullHistory: false,
      emitOwnEvents: true
    });
    this.socket.ev.process(async (events) => {
      if (events['creds.update']) await saveCreds();
      const update = events['connection.update'];
      if (update) {
        const { connection, lastDisconnect, isNewLogin, qr } = update;
        if (qr) this.resolvePairingReady?.();
        if (isNewLogin) {
          this.status = 'PAIRING_ACCEPTED';
          this.pairingWelcomePending = true;
        }
        if (connection === 'open') {
          this.status = 'CONNECTED';
          this.lastError = null;
          this.resolveConnectionReady?.();
          if (this.settings.alwaysOnline) this.socket.sendPresenceUpdate('available').catch(() => {});
          if (this.pairingWelcomePending) {
            this.pairingWelcomePending = false;
            this.sendPairingWelcome().catch((error) => this.logger.warn({ error: error.message }, 'welcome message failed'));
          }
        }
        if (connection === 'connecting') this.resolveConnectionReady?.();
        if (connection === 'close') {
          const error = lastDisconnect?.error;
          const code = new Boom(error)?.output?.statusCode;
          this.status = 'DISCONNECTED';
          this.lastError = error?.message || 'Connection closed';
          this.logger.warn({ code, isNewLogin, error: this.lastError }, 'WhatsApp connection closed');
          this.rejectConnectionReady?.(new Error(this.lastError));
          this.rejectPairingReady?.(new Error(this.lastError));
          this.socket = null;
          // WhatsApp intentionally closes the old socket with 515 after a
          // successful phone-number pairing. Reconnect immediately using the
          // credentials that were awaited above; otherwise the phone reports
          // "Couldn't link device" even though pairing succeeded.
          if (code === DisconnectReason.restartRequired) {
            this.start().catch((reconnectError) => { this.lastError = reconnectError.message; });
          } else if (code !== DisconnectReason.loggedOut && !pairingOnly) {
            this.scheduleReconnect();
          }
        }
      }
      const messageUpdate = events['messages.upsert'];
      if (messageUpdate) {
        for (const message of messageUpdate.messages) {
          try { await this.applyAutomation(message); await this.handleMessage(message); } catch (error) { this.logger.error({ error }, 'message handling failed'); }
        }
      }
    });
  }

  scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => { this.reconnectTimer = null; this.start().catch((e) => { this.lastError = e.message; }); }, 5000);
  }

  async sendPairingWelcome() {
    const jid = this.socket?.user?.id;
    if (!jid) return;
    const text = 'SIMX MD is now connected and ready.\n\nSend .menu to open the stylish command menu. All bot replies are in English.';
    try {
      const image = await readFile(path.resolve('media/simx-md-menu.png'));
      await this.socket.sendMessage(jid, { image, caption: text });
    } catch {
      await this.socket.sendMessage(jid, { text });
    }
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

  async groupContext(jid, message, requireAdmin = false) {
    if (!jid.endsWith('@g.us')) { await this.reply(jid, 'This command works in groups only.', message); return null; }
    const metadata = await this.socket.groupMetadata(jid);
    if (requireAdmin && !this.isGroupAdmin(metadata, message.key.participant || message.key.remoteJid)) {
      await this.reply(jid, 'Only group admins can use this command.', message); return null;
    }
    return metadata;
  }

  isGroupAdmin(metadata, jid) { return Boolean(metadata.participants.find((p) => p.id === jid && (p.admin === 'admin' || p.admin === 'superadmin'))); }
  targets(args, message) { return [...new Set([...(message.message?.extendedTextMessage?.contextInfo?.mentionedJid || []), ...args.split(/\s+/).map(normalizeTarget).filter(Boolean)])]; }

  async handleGroupCommand(command, args, message, jid) {
    if (command === 'groups' || command === 'grouphelp') return this.reply(jid, groupHelp(this.config.prefix), message);
    const readOnly = ['groupinfo', 'admins', 'members'];
    const metadata = await this.groupContext(jid, message, !readOnly.includes(command));
    if (!metadata) return;
    const participants = metadata.participants;
    if (command === 'groupinfo') return this.reply(jid, `Group: ${metadata.subject}\nMembers: ${participants.length}\nAdmins: ${participants.filter((p) => p.admin).length}\nDescription: ${metadata.desc || 'None'}`, message);
    if (command === 'admins') return this.reply(jid, participants.filter((p) => p.admin).map((p) => `@${p.id.split('@')[0]}`).join('\n') || 'No admins found.', message);
    if (command === 'members') return this.reply(jid, participants.map((p, i) => `${i + 1}. ${p.id.split('@')[0]}${p.admin ? ` (${p.admin})` : ''}`).join('\n'), message);
    if (command === 'tagall' || command === 'hidetag') {
      const mentions = participants.map((p) => p.id);
      const text = args || 'Attention everyone!';
      return this.socket.sendMessage(jid, { text, mentions }, { quoted: message });
    }
    if (['add', 'remove', 'promote', 'demote'].includes(command)) {
      const targets = this.targets(args, message);
      if (!targets.length) return this.reply(jid, `Usage: ${this.config.prefix}${command} @user`, message);
      const action = command === 'add' ? 'add' : command === 'remove' ? 'remove' : command;
      await this.socket.groupParticipantsUpdate(jid, targets, action);
      return this.reply(jid, `${command} completed for ${targets.length} member(s).`, message);
    }
    if (command === 'subject' || command === 'setsubject') { if (!args) return this.reply(jid, `Usage: ${this.config.prefix}subject <text>`, message); await this.socket.groupUpdateSubject(jid, args); return this.reply(jid, 'Group subject updated.', message); }
    if (command === 'description' || command === 'setdesc') { if (!args) return this.reply(jid, `Usage: ${this.config.prefix}setdesc <text>`, message); await this.socket.groupUpdateDescription(jid, args); return this.reply(jid, 'Group description updated.', message); }
    if (command === 'open') { await this.socket.groupSettingUpdate(jid, 'not_announcement'); return this.reply(jid, 'Group is open. Members can send messages.', message); }
    if (command === 'close') { await this.socket.groupSettingUpdate(jid, 'announcement'); return this.reply(jid, 'Group is closed. Only admins can send messages.', message); }
    if (command === 'invite') { const code = await this.socket.groupInviteCode(jid); return this.reply(jid, `Group invite link: https://chat.whatsapp.com/${code}`, message); }
    if (command === 'revoke') { const code = await this.socket.groupRevokeInvite(jid); return this.reply(jid, `Invite link revoked. New link: https://chat.whatsapp.com/${code}`, message); }
    if (command === 'leave') { await this.socket.groupLeave(jid); }
  }

  async handleChannelCommand(command, args, message, jid) {
    if (command === 'channelhelp') return this.reply(jid, channelHelp(this.config.prefix), message);
    if (command === 'channelcreate') {
      if (!this.isOwner(message)) return this.reply(jid, 'Only the bot owner can create a channel.', message);
      const [name, description = ''] = args.split('|').map((v) => v.trim());
      if (!name) return this.reply(jid, `Usage: ${this.config.prefix}channelcreate <name> | <description>`, message);
      const created = await this.socket.newsletterCreate(name, description);
      return this.reply(jid, `Channel created.\n${channelMetadataText(created)}`, message);
    }
    const [rawKey, ...rest] = args.split(/\s+/);
    const parsed = channelKey(rawKey);
    if (!parsed) return this.reply(jid, `Usage: ${this.config.prefix}${command} <channel link or jid>`, message);
    const metadata = await this.socket.newsletterMetadata(parsed.type, parsed.key);
    if (!metadata) return this.reply(jid, 'Channel not found or unavailable.', message);
    const channelJid = metadata.id;
    if (command === 'channelinfo') return this.reply(jid, channelMetadataText(metadata), message);
    if (command === 'channelfollow') { await this.socket.newsletterFollow(channelJid); return this.reply(jid, 'Channel followed successfully.', message); }
    if (command === 'channelunfollow') { await this.socket.newsletterUnfollow(channelJid); return this.reply(jid, 'Channel unfollowed successfully.', message); }
    if (command === 'channelmute') { await this.socket.newsletterMute(channelJid); return this.reply(jid, 'Channel updates muted.', message); }
    if (command === 'channelunmute') { await this.socket.newsletterUnmute(channelJid); return this.reply(jid, 'Channel updates unmuted.', message); }
    if (command === 'channelsubscribers') { const data = await this.socket.newsletterSubscribers(channelJid); return this.reply(jid, `Subscribers: ${data.subscribers}`, message); }
    if (command === 'channelreact') {
      const serverId = rest[0]; const reaction = rest[1] || '👍';
      if (!serverId) return this.reply(jid, `Usage: ${this.config.prefix}channelreact <channel> <server message id> <emoji>`, message);
      await this.socket.newsletterReactMessage(channelJid, serverId, reaction);
      return this.reply(jid, `Reacted ${reaction} to channel post ${serverId}.`, message);
    }
  }

  async handleMessage(message) {
    const text = message.message?.conversation || message.message?.extendedTextMessage?.text || '';
    const jid = message.key.remoteJid;
    const selfChat = this.isSelfChat(jid);
    const fromMeGroupMessage = Boolean(message.key.fromMe && jid?.endsWith('@g.us'));
    if (!text.startsWith(this.config.prefix) || !jid || fromMeGroupMessage) return;
    this.logger.info({ command: text.slice(0, 80), jid, fromMe: Boolean(message.key.fromMe), selfChat }, 'command received');
    const parts = text.slice(this.config.prefix.length).trim().split(/\s+/);
    const command = (parts.shift() || '').toLowerCase();
    const args = parts.join(' ').trim();
    const uptime = Math.floor((Date.now() - this.startedAt) / 1000);
    if (channelCommandNames.includes(command)) return this.handleChannelCommand(command, args, message, jid);
    if (downloadCommandNames.includes(command)) {
      if (command === 'downloadinfo') return this.reply(jid, await safe(() => downloadInfo(args), 'Usage: .downloadinfo <https://direct-file-url>'), message);
      const mode = command === 'downloadimage' ? 'image' : command === 'downloadaudio' ? 'audio' : command === 'downloadvideo' ? 'video' : 'download';
      try {
        const file = await fetchDownload(args, mode);
        const payload = mode === 'image' ? { image: file.buffer, mimetype: file.type, caption: `Downloaded: ${file.name}` } : mode === 'audio' ? { audio: file.buffer, mimetype: file.type, fileName: file.name, ptt: false } : mode === 'video' ? { video: file.buffer, mimetype: file.type, caption: `Downloaded: ${file.name}` } : { document: file.buffer, mimetype: file.type, fileName: file.name };
        return this.socket.sendMessage(jid, payload, { quoted: message });
      } catch (error) { return this.reply(jid, `Download failed: ${error.message}`, message); }
    }
    if (groupCommandNames.includes(command) || command === 'groups' || command === 'grouphelp') return this.handleGroupCommand(command, args, message, jid);
    if (['autoreact', 'autoread', 'autostatus', 'alwaysonline', 'typing'].includes(command)) return this.setAutomation(command, args, message, jid);
    if (command === 'autos' || command === 'automation') return this.reply(jid, `Automation settings:\n${Object.entries(this.settings).map(([key, value]) => `${key}: ${value ? 'ON' : 'OFF'}`).join('\n')}`, message);
    if (command === 'vv') return this.reply(jid, 'The .vv command is not available because it would bypass WhatsApp view-once privacy. Send media normally if you want the bot to process it.', message);
    const branding = await loadBranding(this.config.dataDir);
    const menu = `╭───〔 ${branding.name} 〕───╮\n│ ${branding.intro}\n├─ General\n│ ${this.config.prefix}menu  ${this.config.prefix}help  ${this.config.prefix}commands\n│ ${this.config.prefix}ping ${this.config.prefix}alive ${this.config.prefix}runtime\n│ ${this.config.prefix}repo ${this.config.prefix}channel ${this.config.prefix}news\n├─ Free APIs\n│ ${this.config.prefix}weather ${this.config.prefix}wiki ${this.config.prefix}country\n│ ${this.config.prefix}prayer ${this.config.prefix}translate ${this.config.prefix}define\n│ ${this.config.prefix}joke ${this.config.prefix}quote ${this.config.prefix}advice\n│ ${this.config.prefix}github ${this.config.prefix}shorturl ${this.config.prefix}qr\n├─ Downloads (direct URLs)\n│ ${this.config.prefix}download ${this.config.prefix}downloadinfo\n│ ${this.config.prefix}downloadimage ${this.config.prefix}downloadaudio\n│ ${this.config.prefix}downloadvideo ${this.config.prefix}downloaddocument\n├─ AI / media\n│ ${this.config.prefix}ai <prompt>  ${this.config.prefix}song <query>\n├─ Automation (owner)\n│ ${this.config.prefix}autoreact ${this.config.prefix}autoread ${this.config.prefix}autostatus\n│ ${this.config.prefix}typing ${this.config.prefix}alwaysonline ${this.config.prefix}autos\n├─ WhatsApp groups\n│ ${this.config.prefix}groups ${this.config.prefix}groupinfo ${this.config.prefix}admins\n│ ${this.config.prefix}members ${this.config.prefix}tagall ${this.config.prefix}hidetag\n│ ${this.config.prefix}add ${this.config.prefix}remove ${this.config.prefix}promote ${this.config.prefix}demote\n│ ${this.config.prefix}subject ${this.config.prefix}setdesc ${this.config.prefix}open ${this.config.prefix}close\n│ ${this.config.prefix}invite ${this.config.prefix}revoke ${this.config.prefix}leave\n╰────────────────────╯\n${branding.menuFooter}`;
    if (command === 'commands') return this.reply(jid, `SIMX MD COMMAND CATALOG\n${renderCommandCatalog(this.config.prefix)}`, message);
    if (utilityCommands.some(([name]) => name.split(' ')[0] === command)) return this.reply(jid, utilityCommand(command, args), message);
    if (command === 'menu' || command === 'help') {
      const channel = 'https://whatsapp.com/channel/0029Vb9FRVV8F2pDezlyrD0q';
      try {
        const imagePath = branding.logoFile ? path.join(this.config.dataDir, branding.logoFile) : path.resolve('media/simx-md-menu.png');
        const image = await readFile(imagePath);
        await this.socket.sendMessage(jid, { image, caption: `${menu}\n\n📢 Official channel: ${channel}\nTap the link to view and follow.` }, { quoted: message });
        try {
          const audio = await readFile(path.resolve('media/simx-md-attitude.mp3'));
          await this.socket.sendMessage(jid, { audio, mimetype: 'audio/mpeg', fileName: 'simx-md-attitude.mp3', ptt: false }, { quoted: message });
        } catch { /* Optional branding audio is skipped when the asset is unavailable. */ }
        return;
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

  isSelfChat(jid) {
    const own = String(this.socket?.user?.id || '').split(':')[0].split('@')[0].replace(/\D/g, '');
    const target = String(jid || '').split(':')[0].split('@')[0].replace(/\D/g, '');
    return Boolean(own && target && own === target);
  }

  async groupInfo(jid, message) { if (!jid.endsWith('@g.us')) return this.reply(jid, 'This command works in groups only.', message); const meta = await this.socket.groupMetadata(jid); return this.reply(jid, `Group: ${meta.subject}\nMembers: ${meta.participants.length}\nOwner: ${meta.owner || 'Unknown'}`, message); }
  async tagAll(jid, message) { if (!jid.endsWith('@g.us')) return this.reply(jid, 'This command works in groups only.', message); const meta = await this.socket.groupMetadata(jid); const mentions = meta.participants.map((p) => p.id); return this.socket.sendMessage(jid, { text: message.message?.conversation?.slice(8).trim() || 'Attention everyone!', mentions }, { quoted: message }); }
}

async function safe(fn, fallback) { try { return await fn(); } catch (error) { return `${fallback}\nError: ${error.message}`; } }
function formatDuration(total) { const h = Math.floor(total / 3600); const m = Math.floor((total % 3600) / 60); const s = total % 60; return `${h}h ${m}m ${s}s`; }
