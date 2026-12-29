import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPathClassifier, pageKey } from '../src/paths.js';

const classify = createPathClassifier(['/guides/secret/', '/es/guides/secret/', '/']);

test('every URL form the static output serves a gated page under is gated', () => {
  for (const form of [
    '/guides/secret/',
    '/guides/secret',
    '/guides/secret/index.html',
    '/guides/secret/index.htm',
    '/guides/secret.html',
    '/guides/secret.md',
    '/guides/secret/index.md',
    '/guides/secret/index',
    '/es/guides/secret/',
    '/es/guides/secret.md',
    '/index.html',
    '/index.md',
  ]) {
    assert.equal(classify(form), 'gated', form);
  }
});

test('encoding, case, and path tricks do not bypass the gate', () => {
  for (const form of [
    '/GUIDES/Secret/',
    '/guides/%73ecret/',
    '/guides%2Fsecret/',
    '/guides/%2573ecret/',
    '/guides//secret//',
    '//guides/secret',
    '/guides/./secret/',
    '/guides/x/../secret/',
    '/guides/secret/x/..',
    '/guides\\secret',
    '/guides/%5Csecret',
    '/guides/ｓｅｃｒｅｔ/',
    '/guides/secret/index.html/',
    '/guides/secret.md.html',
  ]) {
    assert.equal(classify(form), 'gated', form);
  }
});

test('other pages, assets, and lookalike slugs are public', () => {
  for (const form of ['/guides/', '/guides/secret-two/', '/guides/secrets/', '/_astro/secret.js', '/guides/secret/image.png', '/es/']) {
    assert.equal(classify(form), 'public', form);
  }
});

test('paths that cannot be decoded are unknown, so callers fail closed', () => {
  assert.equal(classify('/guides/%E0%A4%A/'), 'unknown');
  assert.equal(classify('/guides/secret%00/'), 'unknown');
});

test('a decode failure after the first round keeps the decoded path', () => {
  // `%2525` decodes to `%25` and then `%`; a lone `%` stops further decoding.
  assert.equal(pageKey('/a%25zz/'), '/a%zz');
});

test('an invalid gated path is rejected when the classifier is built', () => {
  assert.throws(() => createPathClassifier(['/bad%/']));
});
