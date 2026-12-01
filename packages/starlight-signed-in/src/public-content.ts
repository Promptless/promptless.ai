/**
 * `astro:content` without signed-in pages. The integration resolves
 * `astro:content` to this module for the packages listed in
 * `publicContentPackages` (by default `starlight-llms-txt`), so collections
 * they read never include a gated entry.
 */
import { getCollection as getAllEntries, type CollectionEntry, type CollectionKey } from 'astro:content';
import { isPublicEntry } from './content.js';

export * from 'astro:content';

/** `getCollection()` minus signed-in docs entries. */
export async function getCollection<C extends CollectionKey>(
  collection: C,
  filter?: (entry: CollectionEntry<C>) => unknown,
): Promise<CollectionEntry<C>[]> {
  return (await getAllEntries(collection, filter)).filter(isPublicEntry);
}
