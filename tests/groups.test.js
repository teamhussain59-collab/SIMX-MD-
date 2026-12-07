import test from 'node:test';
import assert from 'node:assert/strict';
import { groupHelp, normalizeTarget } from '../commands/groups.js';

test('group helpers normalize phone targets and expose usage', () => {
  assert.equal(normalizeTarget('+92 319 4997157'), '923194997157@s.whatsapp.net');
  assert.equal(normalizeTarget(''), null);
  assert.match(groupHelp('.'), /\.promote @user/);
  assert.match(groupHelp('.'), /\.revoke/);
});
