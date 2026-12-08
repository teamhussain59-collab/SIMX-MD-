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
    const valid = await fetch(`http://127.0.0.1:${port}/pair`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ number: '923001234567' }) });
    assert.equal(valid.status, 200);
    assert.equal((await valid.json()).code, 'AB12CD34');
    const limited = await fetch(`http://127.0.0.1:${port}/pair`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ number: '923001234567' }) });
    assert.equal(limited.status, 429);
    assert.equal(calls, 1);
  });
});

test('admin branding editor requires password and saves private settings', async () => {
  const { mkdtemp, rm } = await import('node:fs/promises');
  const os = await import('node:os');
  const path = await import('node:path');
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'simx-admin-'));
  await withServer({ config: { dataDir, pairingAdminPassword: 'correct-password' }, getStatus: () => 'TEST', requestPairingCode: async () => 'AB12CD34' }, async (port) => {
    const denied = await fetch(`http://127.0.0.1:${port}/api/admin/branding`);
    assert.equal(denied.status, 401);
    const pairing = await fetch(`http://127.0.0.1:${port}/pair`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ number: '923001234568' }) });
    const account = await pairing.json();
    const login = await fetch(`http://127.0.0.1:${port}/api/admin/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: account.userId, password: account.editorPassword }) });
    const { token } = await login.json();
    const saved = await fetch(`http://127.0.0.1:${port}/api/admin/branding`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-token': token }, body: JSON.stringify({ branding: { name: 'My Bot', intro: 'My custom menu' } }) });
    assert.equal(saved.status, 200);
    assert.equal((await saved.json()).branding.name, 'My Bot');
  });
  await rm(dataDir, { recursive: true, force: true });
});
