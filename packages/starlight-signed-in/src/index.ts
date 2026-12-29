/**
 * starlight-signed-in: pages marked `access: signed-in` in frontmatter are
 * served only to signed-in users and left out of every public artifact.
 *
 * The Starlight plugin derives the gated list from frontmatter, keeps the
 * committed manifest the edge middleware reads in sync, and applies the
 * build-time exclusions. See the README for the middleware and leak check.
 */
import { fileURLToPath } from 'node:url';
import type { StarlightPlugin } from '@astrojs/starlight/types';
import { unmetHostRequirement } from './host.js';
import { signedInIntegration } from './integration.js';
import { writeManifest } from './manifest.js';
import { collectSignedInPaths } from './pages.js';

export { collectSignedInPaths, type CollectSignedInPathsOptions } from './pages.js';
export { createPathClassifier, pageKey, type PathClass, type PathClassifier } from './paths.js';

export interface StarlightSignedInOptions {
  /** Generated manifest module, relative to the project root. Default `signed-in-paths.ts`. */
  manifest?: string;
  /**
   * Packages whose `astro:content` imports see only public entries, for
   * generators that publish docs content from the collection. Default
   * `['starlight-llms-txt']`.
   */
  publicContentPackages?: string[];
}

/** URL prefix of every Starlight locale: `''` for the root locale, the locale key otherwise. */
function localePrefixes(locales: Record<string, unknown> | undefined): string[] {
  if (locales === undefined || Object.keys(locales).length === 0) return [''];
  return Object.keys(locales).map((key) => (key === 'root' ? '' : key));
}

export default function starlightSignedIn(options: StarlightSignedInOptions = {}): StarlightPlugin {
  return {
    name: 'starlight-signed-in',
    hooks: {
      'config:setup': ({ config, astroConfig, command, addIntegration, addRouteMiddleware, logger }) => {
        const gatedPaths = collectSignedInPaths({
          docsDir: fileURLToPath(new URL('content/docs/', astroConfig.srcDir)),
          localePrefixes: localePrefixes(config.locales),
          base: astroConfig.base,
        });

        const manifest = options.manifest ?? 'signed-in-paths.ts';
        if (writeManifest(fileURLToPath(new URL(manifest, astroConfig.root)), gatedPaths)) {
          if (command !== 'dev') {
            throw new Error(
              `${manifest} was stale and has been regenerated. Commit it and run the command again: ` +
                'the deployed middleware reads the committed file.',
            );
          }
          logger.info(`Updated ${manifest}.`);
        }

        const unmet = unmetHostRequirement({
          gatedCount: gatedPaths.length,
          adapterName: astroConfig.adapter?.name,
          rootDir: fileURLToPath(astroConfig.root),
        });
        if (unmet !== undefined) {
          if (command !== 'dev') throw new Error(`starlight-signed-in: ${unmet}`);
          logger.warn(unmet);
        }

        addRouteMiddleware({ entrypoint: fileURLToPath(new URL('./route-middleware.ts', import.meta.url)), order: 'post' });
        addIntegration(
          signedInIntegration({
            gatedPaths,
            base: astroConfig.base,
            publicContentPackages: options.publicContentPackages ?? ['starlight-llms-txt'],
          }),
        );
        logger.info(`${gatedPaths.length} signed-in route(s).`);
      },
    },
  };
}
