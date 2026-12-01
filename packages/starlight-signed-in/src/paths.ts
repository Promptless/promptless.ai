/**
 * Request-path normalization and the gated-path matcher.
 *
 * Pure and runtime-agnostic: the edge gate, the build exclusions, and the leak
 * check all classify paths with these functions, so every consumer agrees on
 * which URLs belong to a signed-in page.
 */

/** How a request path relates to the signed-in pages. */
export type PathClass = 'public' | 'gated' | 'unknown';

/** Classifies a URL pathname against the gated list. */
export type PathClassifier = (pathname: string) => PathClass;

/**
 * Extra percent-decoding rounds after the first. Static hosting decodes a path
 * once; decoding further only widens what the gate catches.
 */
const EXTRA_DECODE_ROUNDS = 3;

/**
 * Endings the static output serves a page under. `/guides/a/index.html`,
 * `/guides/a.html`, `/guides/a.md` (Markdown twin), and `/guides/a/index` all
 * reduce to the page key `/guides/a`.
 */
const PAGE_SUFFIX = /(?:\/index(?:\.html?|\.md)?|\.html?|\.md)$/;

const CONTROL_CHARACTER = /[\u0000-\u001f\u007f]/;

/**
 * Reduce a URL pathname to the key that every URL form of one page shares.
 *
 * Decodes percent-encoding (repeatedly), folds Unicode compatibility forms and
 * case, treats backslashes as slashes, collapses duplicate slashes, resolves
 * `.` and `..` segments, drops trailing slashes, and strips the `index`,
 * `.html`, and `.md` endings the static output serves a page under.
 *
 * @returns The page key, such as `/guides/a`, or `undefined` when the path is
 *   not valid percent-encoding or contains control characters.
 */
export function pageKey(pathname: string): string | undefined {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return undefined;
  }
  for (let round = 0; round < EXTRA_DECODE_ROUNDS; round++) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(path);
    } catch {
      break;
    }
    if (decoded === path) break;
    path = decoded;
  }
  if (CONTROL_CHARACTER.test(path)) return undefined;

  const segments: string[] = [];
  for (const segment of path.normalize('NFKC').toLowerCase().replace(/\\/g, '/').split('/')) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') segments.pop();
    else segments.push(segment);
  }

  let key = '/' + segments.join('/');
  while (PAGE_SUFFIX.test(key)) key = key.replace(PAGE_SUFFIX, '') || '/';
  return key;
}

/**
 * Build a classifier for request pathnames from the gated route paths.
 *
 * A pathname is `gated` when it is any URL form of a gated page, `unknown`
 * when it cannot be decoded (callers must fail closed), and `public` otherwise.
 *
 * @param gatedPaths Route paths of signed-in pages, such as `/guides/a/`.
 * @throws Error when a gated path itself cannot be normalized.
 */
export function createPathClassifier(gatedPaths: readonly string[]): PathClassifier {
  const keys = new Set<string>();
  for (const path of gatedPaths) {
    const key = pageKey(path);
    if (key === undefined) throw new Error(`Invalid signed-in page path: ${JSON.stringify(path)}`);
    keys.add(key);
  }
  return (pathname) => {
    const key = pageKey(pathname);
    if (key === undefined) return 'unknown';
    return keys.has(key) ? 'gated' : 'public';
  };
}

/**
 * Whether `pathname` must not be served without authentication: it is a URL
 * form of a gated page, or it cannot be classified.
 */
export function isGatedPath(pathname: string, gatedPaths: readonly string[]): boolean {
  return createPathClassifier(gatedPaths)(pathname) !== 'public';
}
