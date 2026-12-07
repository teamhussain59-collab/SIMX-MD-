import test from 'node:test';
import assert from 'node:assert/strict';
import { groupHelp, normalizeTarget } from '../commands/groups.js';

test('group helpers normalize phone targets and expose usage', () => {
  assert.equal(normalizeTarget('+92 300 1234567'), '923001234567@s.whatsapp.net');
  assert.equal(normalizeTarget(''), null);
  assert.match(groupHelp('.'), /\.promote @user/);
  assert.match(groupHelp('.'), /\.revoke/);
});
