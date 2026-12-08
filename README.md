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

## Railway deployment

1. Create a new Railway project and choose **Deploy from GitHub Repo**.
2. Select `teamhussain59-collab/SIMX-MD-` and deploy the `main` branch. The included `railway.json` starts the service with `npm start` and checks `/health`.
3. Add these Railway variables: `START_BOT=false`, `PAIRING_PAGE_PASSWORD` (a long random value), `NODE_ENV=production`, `SESSION_DIR=/data/sessions`, and `DATA_DIR=/data/data`.
4. Add a Railway Volume mounted at `/data`. This is required to preserve WhatsApp sessions, user profiles, editor passwords and branding across redeploys.
5. Generate a public Railway domain, open it, and use the public pairing page. Users can self-pair without owner approval.

Do not set `START_BOT=true` for public self-pairing unless you intentionally configure a private owner pairing flow. Railway supplies `PORT` automatically; do not hard-code a production port.

## Public multi-user profiles

Every successful pairing creates an isolated user profile under `DATA_DIR/users/<number>` and a separate session under `SESSION_DIR/users/<number>`. The pairing response shows a random permanent editor password and private `/admin?user=<number>` link. Users can edit only their own bot name, tagline, menu intro, footer, owner display and PNG/JPG/WEBP logo up to 2 MB. The real WhatsApp owner identity remains the paired account; the owner display field is cosmetic only.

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
