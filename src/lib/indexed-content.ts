/**
 * `astro:content` without hidden docs pages (`sidebar.hidden: true`), for the
 * generators that publish docs content (ADR adrs/0012).
 *
 * The signed-in plugin already gives those generators (its
 * `publicContentPackages`, such as `starlight-llms-txt`) an `astro:content`
 * without signed-in pages: packages/starlight-signed-in/src/public-content.ts.
 * src/lib/starlight-llms-corpora.ts resolves that module's own `astro:content`
 * import to this one, so the generators see neither signed-in nor hidden
 * pages. A hidden page is still served at its URL, but no agent index lists it.
 */
import { getCollection as getAllEntries, type CollectionEntry, type CollectionKey } from 'astro:content';

export { render } from 'astro:content';

/** Whether an entry is a docs page hidden from the nav. */
export function isHiddenEntry(entry: { collection: string; data: unknown }): boolean {
  if (entry.collection !== 'docs') return false;
  const { sidebar } = (entry.data ?? {}) as { sidebar?: { hidden?: boolean } };
  return sidebar?.hidden === true;
}

/** `getCollection()` minus hidden docs entries. */
export async function getCollection<C extends CollectionKey>(
  collection: C,
  filter?: (entry: CollectionEntry<C>) => unknown,
): Promise<CollectionEntry<C>[]> {
  return (await getAllEntries(collection, filter)).filter((entry) => !isHiddenEntry(entry));
}
