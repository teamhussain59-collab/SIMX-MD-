import test from 'node:test';
import assert from 'node:assert/strict';
import { createPairingServer } from '../src/pairing-server.js';

test('health endpoint reports SIMX MD', async () => {
  const app = createPairingServer({ config: { pairingPagePassword: 'x', pairNumber: '923001234567' }, getStatus: () => 'TEST', requestPairingCode: async () => '12345678' });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const port = server.address().port;
  const response = await fetch(`http://127.0.0.1:${port}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, service: 'SIMX MD', status: 'TEST' });
  server.close();
});
