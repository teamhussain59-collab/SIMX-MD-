# SIMX MD

Secure WhatsApp MD bot foundation with an English command interface and one-number-at-a-time pairing.

## Safety and setup

- Never commit `.env`, pairing codes, credentials, or session data.
- Pair only the approved `PAIR_NUMBER`; do not request codes repeatedly.
- The bot does not include OTP forwarding, number panels, bulk messaging, or movie plugins.
- The `song` command is intentionally a placeholder until a lawful, rights-respecting source is selected.

## Local checks

```bash
cp .env.example .env
npm install
npm test
```

The app does not start the WhatsApp client unless `START_BOT=true` is explicitly set. Pairing and hosting must be approved separately.
