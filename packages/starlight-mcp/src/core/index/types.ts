/**
 * Shared content-index types. The index is generated at build time
 * (see `./build.ts`) and queried at request time (see `./query.ts`).
 *
 * The `access` and `groups` fields are the auth-readiness seam: v1 is authless,
 * so only `public` entries are ever returned, but the schema already carries the
 * metadata so that adding per-user gating in v2 is purely additive (supply a
 * non-anonymous identity — no reindex/migration).
 */

export type AccessLevel = 'public' | 'signed-in';

export interface DocEntry {
  /** Page title from frontmatter. */
  title: string;
  /** Absolute URL when `site` is configured, otherwise the route path. */
  url: string;
  /** Route path, e.g. `/getting-started/welcome/`. */
  path: string;
  /** Language code: the root locale's lang (e.g. `en`) or a locale key (e.g. `es`). */
  lang: string;
  /** Visibility tier: `signed-in` from frontmatter or the site's gated list; anonymous callers see only `public`. */
  access: AccessLevel;
  /** Groups permitted to see this page when `access` is `signed-in`. Empty in v1. */
  groups: string[];
  /** Plain-text rendition of the body, used for ranking + snippets. */
  text: string;
  /** Raw Markdown body (with a leading `# title`), returned by `get_page`. */
  markdown: string;
}
