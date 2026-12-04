/**
 * Astro integration added by the Starlight plugin. It exposes the gated list
 * to runtime code, gives listed packages an `astro:content` without gated
 * entries, and deletes non-HTML twins of gated pages (such as the Markdown
 * copies `starlight-page-actions` emits) from the build output. An unmarked
 * HTML file at a gated route fails the build.
 */
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { ACCESS_META_NAME, SIGNED_IN } from './access.js';
import { createPathClassifier } from './paths.js';

const CONFIG_ID = 'virtual:starlight-signed-in/config';
const PUBLIC_CONTENT_FILE = fileURLToPath(new URL('./public-content.ts', import.meta.url));

export interface SignedInIntegrationOptions {
  gatedPaths: readonly string[];
  /** Astro `base`. */
  base: string;
  /** Packages whose `astro:content` imports see only public entries. */
  publicContentPackages: readonly string[];
}

/** Files under `dir`, recursively. */
export function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(path) : [path];
  });
}

/** The URL path a static file in `outDir` is served at. */
export function urlPathOf(file: string, outDir: string, base: string): string {
  const segments = relative(outDir, file).split(sep).map(encodeURIComponent);
  return `${base.replace(/\/+$/, '')}/${segments.join('/')}`;
}

/** Resolves `astro:content` to the public-only module for listed packages. */
export interface PublicContentResolver {
  /** The module `id` resolves to for `importer`, or `undefined` to leave it to Astro. */
  resolve: (id: string, importer: string | undefined) => string | undefined;
  /**
   * Fail unless every listed package had its `astro:content` import redirected.
   *
   * @throws Error naming each package that was never redirected, which would publish gated entries.
   */
  assertApplied: () => void;
}

/** Create the `astro:content` redirect for `packages` (npm package names). */
export function publicContentResolver(packages: readonly string[]): PublicContentResolver {
  const redirected = new Set<string>();
  return {
    resolve: (id, importer) => {
      if (id !== 'astro:content' || importer === undefined) return undefined;
      const importerPath = importer.split(sep).join('/');
      const name = packages.find((candidate) => importerPath.includes(`/node_modules/${candidate}/`));
      if (name === undefined) return undefined;
      redirected.add(name);
      return PUBLIC_CONTENT_FILE;
    },
    assertApplied: () => {
      const missed = packages.filter((name) => !redirected.has(name));
      if (missed.length > 0) {
        throw new Error(
          `starlight-signed-in: ${missed.join(', ')} never imported \`astro:content\` from its node_modules directory, ` +
            'so its output is not filtered. Remove it from `publicContentPackages` or filter it another way.',
        );
      }
    },
  };
}

const ACCESS_META = new RegExp(`<meta name="${ACCESS_META_NAME}" content="${SIGNED_IN}"\\s*/?>`);

/** Whether an HTML document is a signed-in page (carries the access `<meta>` the route middleware adds). */
export function isSignedInHtml(html: string): boolean {
  return ACCESS_META.test(html);
}

export function signedInIntegration({ gatedPaths, base, publicContentPackages }: SignedInIntegrationOptions): AstroIntegration {
  const classify = createPathClassifier(gatedPaths);
  const publicContent = publicContentResolver(publicContentPackages);

  return {
    name: 'starlight-signed-in',
    hooks: {
      'astro:config:setup': ({ updateConfig }) => {
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'starlight-signed-in:config',
                resolveId: (id) => (id === CONFIG_ID ? `\0${CONFIG_ID}` : undefined),
                load: (id) =>
                  id === `\0${CONFIG_ID}`
                    ? `export const gatedPaths = ${JSON.stringify(gatedPaths)};\nexport const base = ${JSON.stringify(base.replace(/\/+$/, ''))};`
                    : undefined,
              },
              {
                name: 'starlight-signed-in:public-content',
                // `order: 'pre'` runs ahead of Astro's own `astro:content` resolver.
                resolveId: {
                  order: 'pre',
                  handler: publicContent.resolve,
                },
              },
            ],
          },
        });
      },

      'astro:build:generated': ({ dir, logger }) => {
        publicContent.assertApplied();
        const outDir = fileURLToPath(dir);
        for (const file of filesUnder(outDir)) {
          const urlPath = urlPathOf(file, outDir, base);
          if (classify(urlPath) === 'public') continue;
          if (file.endsWith('.html')) {
            if (isSignedInHtml(readFileSync(file, 'utf8'))) continue;
            throw new Error(`${urlPath} is a signed-in route, but its HTML lacks the access marker the route middleware adds.`);
          }
          rmSync(file);
          logger.info(`Removed ${urlPath}: it would serve a signed-in page outside its HTML.`);
        }
      },
    },
  };
}
