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
  assert.equal(utilityCommand('titlecase', 'simx md bot'), 'Simx Md Bot');
  assert.equal(utilityCommand('slugify', 'SIMX MD Bot!'), 'simx-md-bot');
  assert.equal(utilityCommand('wordcount', 'one two three'), 'Words: 3');
  assert.equal(utilityCommand('jsonminify', '{ "name": "SIMX MD" }'), '{"name":"SIMX MD"}');
  assert.equal(utilityCommand('jsonpretty', '{"ok":true}'), '{\n  "ok": true\n}');
  assert.equal(utilityCommand('factorial', '5'), '120');
  assert.equal(utilityCommand('isprime', '17'), 'Prime number');
  assert.equal(utilityCommand('square', '12'), '144');
  assert.equal(utilityCommand('sum', '1 2 3'), '6');
  assert.equal(utilityCommand('average', '2,4,6'), '4');
  assert.equal(utilityCommand('gcd', '18 24'), '6');
  assert.equal(utilityCommand('binaryencode', '10'), '1010');
  assert.equal(utilityCommand('binarydecode', '1010'), '10');
  assert.equal(utilityCommand('palindrome', 'Never odd or even'), 'Palindrome');
  assert.equal(utilityCommand('initials', 'SIMX MD Bot'), 'SMB');
  assert.equal(utilityCommand('unique', 'one two one'), 'one two');
});
