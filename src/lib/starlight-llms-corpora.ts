import { fileURLToPath } from 'node:url';
import type { AstroIntegration, HookParameters as AstroHookParameters, InjectedRoute } from 'astro';
import type { HookParameters, StarlightPlugin } from '@astrojs/starlight/types';
import starlightLlmsTxt from 'starlight-llms-txt';

type LlmsTxtOptions = NonNullable<Parameters<typeof starlightLlmsTxt>[0]>;

const LLMS_TXT_ROUTE = '/llms.txt';

/** The signed-in plugin's public-only `astro:content`, which `starlight-llms-txt` reads. */
const SIGNED_IN_PUBLIC_CONTENT = fileURLToPath(new URL('../../packages/starlight-signed-in/src/public-content.ts', import.meta.url));
/** `astro:content` without hidden docs pages. */
const INDEXED_CONTENT = fileURLToPath(new URL('./indexed-content.ts', import.meta.url));

/**
 * `starlight-llms-txt` without its `/llms.txt` route.
 *
 * The plugin builds `/llms-full.txt` and `/llms-small.txt` from the docs tree.
 * The `/llms.txt` entrypoint is the curated project route in
 * `src/pages/llms.txt.ts`, and Astro treats two static routes at one path as a
 * collision. The plugin has no option to skip that route, so this wrapper drops
 * the one `injectRoute` call for it and passes everything else through.
 *
 * It also keeps hidden docs pages (`sidebar.hidden: true`) out of both files,
 * the way signed-in pages are kept out (ADR adrs/0012): see
 * `withoutHiddenPages()`.
 */
export default function starlightLlmsCorpora(options: LlmsTxtOptions): StarlightPlugin {
  const plugin = starlightLlmsTxt(options);
  const setup = plugin.hooks['config:setup'] ?? plugin.hooks.setup;
  if (!setup) throw new Error('starlight-llms-txt no longer registers a config:setup hook');

  return {
    name: 'starlight-llms-corpora',
    hooks: {
      'config:setup'(params: HookParameters<'config:setup'>) {
        params.addIntegration(withoutHiddenPages());
        return setup({
          ...params,
          addIntegration(integration: AstroIntegration) {
            params.addIntegration(withoutLlmsTxtRoute(integration));
          },
        });
      },
    },
  };
}

function withoutLlmsTxtRoute(integration: AstroIntegration): AstroIntegration {
  const configSetup = integration.hooks['astro:config:setup'];
  if (!configSetup) return integration;

  return {
    ...integration,
    hooks: {
      ...integration.hooks,
      'astro:config:setup'(options: AstroHookParameters<'astro:config:setup'>) {
        return configSetup({
          ...options,
          injectRoute(route: InjectedRoute) {
            if (route.pattern === LLMS_TXT_ROUTE) return;
            options.injectRoute(route);
          },
        });
      },
    },
  };
}

/**
 * Hidden docs pages out of the llms files, through the signed-in mechanism.
 *
 * The signed-in plugin resolves `starlight-llms-txt`'s `astro:content` import
 * to its public-only module, which drops signed-in pages. This resolves that
 * module's own `astro:content` import to src/lib/indexed-content.ts, which
 * drops hidden pages, so every generator the signed-in plugin filters skips
 * both. The build fails if the redirect never applies, for example after the
 * signed-in package renames its module, rather than publishing hidden pages.
 */
function withoutHiddenPages(): AstroIntegration {
  let applied = false;
  return {
    name: 'starlight-llms-corpora:without-hidden-pages',
    hooks: {
      'astro:config:setup'({ updateConfig }) {
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'starlight-llms-corpora:indexed-content',
                resolveId: {
                  order: 'pre',
                  handler(id, importer) {
                    if (id !== 'astro:content' || importer?.split('?')[0] !== SIGNED_IN_PUBLIC_CONTENT) return undefined;
                    applied = true;
                    return INDEXED_CONTENT;
                  },
                },
              },
            ],
          },
        });
      },
      'astro:build:generated'() {
        if (!applied) {
          throw new Error(
            'starlight-llms-corpora: the signed-in public-content module never imported `astro:content`, ' +
              'so hidden pages may be in the llms files. Update SIGNED_IN_PUBLIC_CONTENT in src/lib/starlight-llms-corpora.ts.',
          );
        }
      },
    },
  };
}
