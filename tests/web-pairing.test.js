import test from 'node:test';
import assert from 'node:assert/strict';
import { createPairingServer } from '../src/pairing-server.js';

async function withServer(options, run) {
  const app = createPairingServer(options);
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  try { return await run(server.address().port); } finally { await new Promise((resolve) => server.close(resolve)); }
}

test('web pairing page exposes live status and branded UI', async () => {
  await withServer({ getStatus: () => 'CONNECTING', requestPairingCode: async () => 'AB12CD34' }, async (port) => {
    const page = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /SIMX MD/);
    assert.match(html, /CODE READY/);
    const status = await fetch(`http://127.0.0.1:${port}/api/status`);
    assert.deepEqual(await status.json(), { ok: true, status: 'CONNECTING' });
  });
});

test('pair endpoint validates input and enforces one-minute IP cooldown', async () => {
  let calls = 0;
  await withServer({ getStatus: () => 'PAIRING_CODE_READY', requestPairingCode: async () => { calls += 1; return 'AB12CD34'; } }, async (port) => {
    const invalid = await fetch(`http://127.0.0.1:${port}/pair`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ number: '123' }) });
    assert.equal(invalid.status, 400);
    assert.equal(calls, 0);
    const valid = await fetch(`http://127.0.0.1:${port}/pair`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ number: '923194997157' }) });
    assert.equal(valid.status, 200);
    assert.equal((await valid.json()).code, 'AB12CD34');
    const limited = await fetch(`http://127.0.0.1:${port}/pair`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ number: '923194997157' }) });
    assert.equal(limited.status, 429);
    assert.equal(calls, 1);
  });
});
