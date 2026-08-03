import test from 'node:test';
import assert from 'node:assert/strict';
import { fingerprintEntries, normalizeText } from '../core/fingerprint.mjs';

test('fingerprint is stable across entry order and line endings', () => {
  const first = fingerprintEntries([
    { path: 'b.mjs', content: 'two\r\n' },
    { path: './a.mjs', content: 'one\n' },
  ]);
  const second = fingerprintEntries([
    { path: 'a.mjs', content: 'one\n' },
    { path: 'b.mjs', content: 'two\n' },
  ]);

  assert.equal(first, second);
  assert.equal(first.length, 64);
});

test('fingerprint excludes local runtime state', () => {
  const clean = fingerprintEntries([{ path: 'core/state.mjs', content: 'state' }]);
  const withRuntime = fingerprintEntries([
    { path: 'core/state.mjs', content: 'state' },
    { path: '.ohmydiff/state.json', content: 'private state' },
  ]);

  assert.equal(clean, withRuntime);
});

test('normalization preserves meaningful whitespace while fixing newlines', () => {
  assert.equal(normalizeText('a  \r\nb'), 'a  \nb');
});
