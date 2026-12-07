import test from 'node:test';
import assert from 'node:assert/strict';
import { utilityCommand } from '../commands/utilities.js';

test('utility commands perform real transformations', () => {
  assert.equal(utilityCommand('uppercase', 'simx md'), 'SIMX MD');
  assert.equal(utilityCommand('lowercase', 'SIMX MD'), 'simx md');
  assert.equal(utilityCommand('reverse', 'abc'), 'cba');
  assert.equal(utilityCommand('length', 'SIMX'), 'Length: 4');
  assert.equal(utilityCommand('base64decode', utilityCommand('base64encode', 'hello')), 'hello');
  assert.match(utilityCommand('sha256', 'hello'), /^[a-f0-9]{64}$/);
  assert.match(utilityCommand('uuid'), /^[0-9a-f-]{36}$/);
});
