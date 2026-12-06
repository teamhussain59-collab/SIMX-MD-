import { config, validatePairingConfig } from './config.js';
import { ensureDirs, sessionPath } from './store.js';
import { SimxBot } from './bot.js';
import { createPairingServer } from './pairing-server.js';

await ensureDirs(config);
const bot = new SimxBot({ config, sessionPath: sessionPath(config) });
const app = createPairingServer({ config, getStatus: () => bot.getStatus(), requestPairingCode: (number) => bot.requestPairingCode(number) });
app.listen(config.port, () => console.log(`SIMX MD pairing server listening on port ${config.port}`));

if (process.env.START_BOT === 'true') {
  validatePairingConfig();
  await bot.start();
} else {
  console.log('Bot start is disabled. Set START_BOT=true only after pairing is approved and tested.');
}
