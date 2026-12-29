/**
 * `astro:content` without signed-in pages. The integration resolves
 * `astro:content` to this module for the packages listed in
 * `publicContentPackages` (by default `starlight-llms-txt`), so collections
 * they read never include a gated entry.
 *
 * It re-exports only what those packages use. A package that imports any
 * other `astro:content` function, such as `getEntry`, fails the build with a
 * missing export instead of reading gated entries.
 */
import { getCollection as getAllEntries, type CollectionEntry, type CollectionKey } from 'astro:content';
import { isPublicEntry } from './content.js';

export { render } from 'astro:content';

/** `getCollection()` minus signed-in docs entries. */
export async function getCollection<C extends CollectionKey>(
  collection: C,
  filter?: (entry: CollectionEntry<C>) => unknown,
): Promise<CollectionEntry<C>[]> {
  return (await getAllEntries(collection, filter)).filter(isPublicEntry);
}
