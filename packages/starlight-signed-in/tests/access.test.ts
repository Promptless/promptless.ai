import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertSignedInEntryGated } from '../src/access.js';

test('a signed-in entry rendered at a public path fails', () => {
  assert.throws(() => assertSignedInEntryGated({ access: 'signed-in' }, 'public', '/guides/a/'), /\/guides\/a\//);
});

test('gated paths and public entries pass, including a public translation at a gated path', () => {
  assert.doesNotThrow(() => assertSignedInEntryGated({ access: 'signed-in' }, 'gated', '/guides/a/'));
  assert.doesNotThrow(() => assertSignedInEntryGated({ access: 'public' }, 'gated', '/es/guides/a/'));
  assert.doesNotThrow(() => assertSignedInEntryGated({ access: 'public' }, 'public', '/guides/b/'));
  assert.doesNotThrow(() => assertSignedInEntryGated({}, 'public', '/api/widgets/'));
});
