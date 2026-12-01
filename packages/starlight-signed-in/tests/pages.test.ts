import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { collectSignedInPaths } from '../src/pages.js';
import { createPathClassifier } from '../src/paths.js';

/** Run `fn` against a docs directory holding `files` (path → content). */
function withDocs(files: Record<string, string>, fn: (docsDir: string) => void): void {
  const docsDir = mkdtempSync(join(tmpdir(), 'signed-in-docs-'));
  try {
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(docsDir, path)), { recursive: true });
      writeFileSync(join(docsDir, path), content);
    }
    fn(docsDir);
  } finally {
    rmSync(docsDir, { recursive: true, force: true });
  }
}

const page = (frontmatter: string) => `---\ntitle: T\n${frontmatter}\n---\n\nBody.\n`;

test('a gated page is gated at its route in every locale, including fallbacks', () => {
  withDocs(
    {
      'guides/secret.md': page('access: signed-in'),
      'guides/public.md': page('access: public'),
      'guides/default.md': page(''),
    },
    (docsDir) => {
      assert.deepEqual(collectSignedInPaths({ docsDir, localePrefixes: ['', 'es'], base: '/' }), [
        '/es/guides/secret/',
        '/guides/secret/',
      ]);
    },
  );
});

test('a gated translation gates every language version of the page', () => {
  withDocs({ 'guides/a.md': page(''), 'es/guides/a.md': page('access: signed-in') }, (docsDir) => {
    assert.deepEqual(collectSignedInPaths({ docsDir, localePrefixes: ['', 'es'], base: '/' }), ['/es/guides/a/', '/guides/a/']);
  });
});

test('routes follow Astro ids (slugified segments, index pages, slug overrides, base, drafts), plus source file paths', () => {
  withDocs(
    {
      'Guides/My Page.mdx': page('access: signed-in'),
      'partners/index.md': page('access: signed-in'),
      'renamed.md': page('access: signed-in\nslug: custom/path'),
      'draft.md': page('access: signed-in\ndraft: true'),
      '_partial.md': page('access: signed-in'),
    },
    (docsDir) => {
      assert.deepEqual(collectSignedInPaths({ docsDir, localePrefixes: [''], base: '/docs/' }), [
        '/docs/Guides/My%20Page/',
        '/docs/custom/path/',
        '/docs/draft/',
        '/docs/guides/my-page/',
        '/docs/partners/',
        '/docs/renamed/',
      ]);
    },
  );
});

test('a gated root index gates the home page', () => {
  withDocs({ 'index.mdx': page('access: signed-in') }, (docsDir) => {
    assert.deepEqual(collectSignedInPaths({ docsDir, localePrefixes: [''], base: '/' }), ['/']);
  });
});

test('an invalid access value fails instead of leaving the page public', () => {
  withDocs({ 'guides/typo.md': page('access: signedin') }, (docsDir) => {
    assert.throws(() => collectSignedInPaths({ docsDir, localePrefixes: [''], base: '/' }), /access/);
  });
});

test('a copy named after the source file of a renamed or draft gated page is gated', () => {
  withDocs(
    {
      'guides/Partner Deal.md': page('access: signed-in\nslug: partners/deal\ndraft: true'),
      'es/guides/Partner Deal.md': page('slug: es/partners/deal'),
    },
    (docsDir) => {
      const classify = createPathClassifier(collectSignedInPaths({ docsDir, localePrefixes: ['', 'es'], base: '/' }));
      for (const path of ['/partners/deal/', '/es/partners/deal/', '/guides/Partner%20Deal.md', '/es/guides/Partner%20Deal.md']) {
        assert.equal(classify(path), 'gated', path);
      }
    },
  );
});

test('a signed-in page that restricts groups fails, because every signed-in user can open it', () => {
  withDocs({ 'guides/partners.md': page('access: signed-in\ngroups: [partners]') }, (docsDir) => {
    assert.throws(() => collectSignedInPaths({ docsDir, localePrefixes: [''], base: '/' }), /groups/);
  });
});
