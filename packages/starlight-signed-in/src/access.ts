/** Values and markers of the `access` frontmatter field. Dependency-free so every runtime can import it. */
import type { PathClass } from './paths.js';

/** The `access` value that restricts a page to signed-in users. */
export const SIGNED_IN = 'signed-in';

/** Every valid `access` value. `public` is the default. */
export const ACCESS_VALUES = ['public', SIGNED_IN] as const;

/** A valid `access` value. */
export type Access = (typeof ACCESS_VALUES)[number];

/** Whether `value` is a valid `access` value. */
export function isAccess(value: unknown): value is Access {
  return ACCESS_VALUES.some((access) => access === value);
}

/** `<meta>` name the build adds to every signed-in page; the leak check finds gated HTML by it. */
export const ACCESS_META_NAME = 'starlight-access';

/**
 * Fail when Astro renders an `access: signed-in` entry at a path the gated list
 * classifies as public. The list is derived from frontmatter outside Astro, so
 * a disagreement with Astro's routing would otherwise leave the page ungated.
 *
 * @throws Error naming the path.
 */
export function assertSignedInEntryGated(entryData: object, pathClass: PathClass, pathname: string): void {
  if (pathClass === 'public' && 'access' in entryData && entryData.access === SIGNED_IN) {
    throw new Error(
      `${pathname} renders an \`access: ${SIGNED_IN}\` page, but the gated list does not cover it. ` +
        'Restart `astro dev` after changing `access`; otherwise the list derivation disagrees with Astro\'s routing.',
    );
  }
}
