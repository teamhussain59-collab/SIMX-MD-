import test from 'node:test';
import assert from 'node:assert/strict';
import { channelKey, channelMetadataText } from '../commands/channels.js';

test('channel helpers parse official links and metadata', () => {
  assert.deepEqual(channelKey('https://whatsapp.com/channel/0029Vb9FRVV8F2pDezlyrD0q'), { type: 'invite', key: '0029Vb9FRVV8F2pDezlyrD0q' });
  assert.deepEqual(channelKey('12345-67890@newsletter'), { type: 'jid', key: '12345-67890@newsletter' });
  assert.match(channelMetadataText({ id: '12345-67890@newsletter', name: 'SIMX', description: 'News', subscribers: 3 }), /Subscribers: 3/);
});
