# SIMX MD

![SIMX MD banner](media/simx-md-banner.png)

Professional open-source WhatsApp multi-device bot with English replies, one-time pairing, a styled pairing page, public API utilities, QR generation and optional local Ollama AI.

## Features

- Baileys multi-device client with saved sessions and reconnect handling.
- Stylish pairing UI and manual GitHub Actions pairing test.
- Commands: `menu`, `help`, `ping`, `alive`, `runtime`, `repo`, `weather`, `wiki`, `country`, `prayer`, `translate`, `ai`, `qr`, `song`, `play`, `groupinfo`, `tagall`, and `link`.
- Public API sources: wttr.in, Wikipedia REST, REST Countries, AlAdhan prayer times and MyMemory translation.
- Optional open-source AI through a local Ollama server. No AI key is required for `.ai` when Ollama is running.
- Original SIMX MD branding in `media/`.

## Quick start

```bash
cp .env.example .env
npm install
npm test
START_BOT=true npm start
```

The bot is disabled by default. Configure your own `PAIR_NUMBER`, `OWNER_NUMBER`, and session paths in the environment. Never commit `.env`, pairing codes, credentials, cookies, or session data.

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
