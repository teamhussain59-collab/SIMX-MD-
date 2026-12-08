import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadInfo, fetchDownload } from '../commands/downloads.js';

test('download commands reject unsafe or unsupported URLs', async () => {
  await assert.rejects(() => downloadInfo('ftp://example.com/file.mp3'), /Only HTTP and HTTPS/);
  await assert.rejects(() => fetchDownload('http://127.0.0.1/file.txt'), /Private or local network/);
  await assert.rejects(() => downloadInfo('not-a-url'), /Usage: \.download/);
});
