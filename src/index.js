import { config, validatePairingConfig } from './config.js';
import { ensureDirs } from './store.js';
import { SimxBot } from './bot.js';
import { createPairingServer } from './pairing-server.js';
import { normalizeUserNumber, userDir, userSessionDir } from './user-profiles.js';

await ensureDirs(config);
const bots = new Map();

function getUserBot(number) {
  const userId = normalizeUserNumber(number);
  if (bots.has(userId)) return bots.get(userId);
  const userConfig = { ...config, ownerNumber: userId, dataDir: userDir(config.dataDir, userId) };
  const bot = new SimxBot({ config: userConfig, sessionPath: userSessionDir(config.sessionDir, userId) });
  bots.set(userId, bot);
  return bot;
}

function status() {
  if (!bots.size) return 'READY';
  const connected = [...bots.values()].filter((bot) => bot.getStatus() === 'CONNECTED').length;
  return connected ? `CONNECTED (${connected}/${bots.size})` : [...bots.values()][0].getStatus();
}

const app = createPairingServer({ config, getStatus: status, requestPairingCode: (number) => getUserBot(number).requestPairingCode(number) });
app.listen(config.port, () => console.log(`SIMX MD multi-user pairing server listening on port ${config.port}`));

if (process.env.START_BOT === 'true') {
  validatePairingConfig();
  const ownerBot = getUserBot(config.pairNumber);
  await ownerBot.start();
} else {
  console.log('Bot start is disabled. Users can self-pair from the public web page.');
}
