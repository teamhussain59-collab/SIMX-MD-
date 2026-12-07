# SIMX MD

![SIMX MD banner](media/simx-md-banner.png)

Professional open-source WhatsApp multi-device bot with English replies, one-time pairing, a styled pairing page, public API utilities, QR generation and optional local Ollama AI.

## Features

- Baileys multi-device client with saved sessions and reconnect handling.
- Stylish pairing UI and manual GitHub Actions pairing test.
- Commands: `menu`, `help`, `ping`, `alive`, `runtime`, `repo`, `weather`, `wiki`, `country`, `prayer`, `translate`, `define`, `joke`, `quote`, `advice`, `github`, `shorturl`, `ai`, `qr`, `song`, `play`, `groupinfo`, `tagall`, `link`, `channel`, and `news`.
- Owner-only toggles: `autoreact on/off`, `autoread on/off`, `autostatus on/off`, `alwaysonline on/off`, `typing on/off`, and `autos`.
- Public API sources: wttr.in, Wikipedia REST, REST Countries, AlAdhan prayer times, MyMemory translation, Dictionary API, Official Joke API, Quotable, Advice Slip, GitHub REST and is.gd.
- Optional open-source AI through a local Ollama server. No AI key is required for `.ai` when Ollama is running.
- Original SIMX MD branding in `media/`.
- `.menu` sends the branded anime menu image and an official View Channel link.

## Quick start

```bash
cp .env.example .env
npm install
npm test
START_BOT=true npm start
```

The bot is disabled by default. Configure your own `PAIR_NUMBER`, `OWNER_NUMBER`, and session paths in the environment. Never commit `.env`, pairing codes, credentials, cookies, or session data.

## Private branding editor

Set a separate `PAIRING_ADMIN_PASSWORD` in `.env`, then open `/admin` on the pairing server. After login, the owner can edit the bot name, tagline, menu intro, footer, and upload a private PNG/JPG/WEBP logo up to 2 MB. Settings are stored in the protected `DATA_DIR` and are applied to the next `.menu`; the password and owner number are never shown on the public pairing page.

## Ollama AI

Install Ollama, pull a model, start the local server, and set `OLLAMA_MODEL`:

```bash
ollama pull llama3.2
ollama serve
```

Then use `.ai Explain this in one paragraph`. The integration is optional and fails gracefully when Ollama is unavailable.

## Safe media policy

`.song` and `.play` return a search link and do not bypass paywalls, DRM or copyright controls. Only download or share audio you own or are licensed to use. The project intentionally excludes OTP forwarding, number panels, bulk messaging and movie plugins.

## Testing

```bash
npm test
```

The GitHub Actions pairing workflow is manual-only. Keep the repository private while pairing so the temporary code is not exposed in public logs.

## Official channel

The `.menu`, `.channel`, and `.news` commands show the official SIMX MD channel:
https://whatsapp.com/channel/0029Vb9FRVV8F2pDezlyrD0q

The bot does not silently copy or auto-forward channel posts. Users can open the channel link and choose to follow or forward content themselves. New commands should be added as tested modules rather than as fake aliases; a large command count is only useful when every command has a real implementation and documented behavior.

The `.vv` view-once bypass command is intentionally not included. The bot will not save or reveal disappearing media without the sender choosing to send it normally.
