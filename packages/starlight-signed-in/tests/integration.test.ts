import assert from 'node:assert/strict';
import { test } from 'node:test';
import { publicContentResolver } from '../src/integration.js';

test('astro:content resolves to the public-only module only for listed packages', () => {
  const resolver = publicContentResolver(['starlight-llms-txt']);
  assert.match(resolver.resolve('astro:content', '/site/node_modules/starlight-llms-txt/generator.ts') ?? '', /public-content\.ts$/);
  assert.equal(resolver.resolve('astro:content', '/site/node_modules/other/index.ts'), undefined);
  assert.equal(resolver.resolve('astro:content', '/site/src/pages/feed.ts'), undefined);
  assert.equal(resolver.resolve('astro:assets', '/site/node_modules/starlight-llms-txt/generator.ts'), undefined);
});

test('a listed package whose astro:content import was never redirected fails the build', () => {
  const resolver = publicContentResolver(['starlight-llms-txt', 'other-feed']);
  resolver.resolve('astro:content', '/site/node_modules/starlight-llms-txt/generator.ts');
  assert.throws(() => resolver.assertApplied(), /other-feed/);
  resolver.resolve('astro:content', '/site/node_modules/.pnpm/other-feed@1.0.0/node_modules/other-feed/dist/index.js');
  assert.doesNotThrow(() => resolver.assertApplied());
});
