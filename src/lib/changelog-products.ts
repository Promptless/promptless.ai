// The changelog keeps one set of monthly pages per product. A month lives at
// src/content/changelog/<product>/<month>.mdx and is served at
// /changelog/<product>/<month>. Each product has a listing at
// /changelog/<product> and a nested llms.txt index. /changelog itself is an
// index with one link per product; keep that URL, because other tools link it
// as "the full changelog".

export type ChangelogProductId = 'for-docs' | 'pig';

export interface ChangelogProduct {
  id: ChangelogProductId;
  /** The product's name, spelled out. */
  label: string;
  /** The name of this product's changelog, for headings and link text. */
  title: string;
  /** The product's changelog listing. */
  href: string;
  /** One sentence for the listing page and the /changelog index. */
  description: string;
}

export const CHANGELOG_PRODUCTS: readonly ChangelogProduct[] = [
  {
    id: 'for-docs',
    label: 'Promptless for Docs',
    title: 'Promptless for Docs changelog',
    href: '/changelog/for-docs',
    description: 'What changed in Promptless for Docs each month, newest first.',
  },
  {
    id: 'pig',
    label: 'Promptless Instruction Governance (PIG)',
    title: 'PIG changelog',
    href: '/changelog/pig',
    description:
      'What changed in Promptless Instruction Governance (PIG) each month, newest first, with the release that ships each analyzer change.',
  },
];

/**
 * The product a changelog entry belongs to, from the folder its file sits in
 * (the first segment of a collection id such as `for-docs/october-2026`). A
 * month outside a product folder fails the build instead of going unlisted.
 */
export function changelogProductOf(entryId: string): ChangelogProduct {
  const folder = entryId.split('/')[0];
  const product = CHANGELOG_PRODUCTS.find((candidate) => candidate.id === folder);
  if (!product) {
    throw new Error(
      `Changelog entry "${entryId}" isn't in a product folder. Put it in src/content/changelog/<${CHANGELOG_PRODUCTS.map(({ id }) => id).join('|')}>/.`,
    );
  }
  return product;
}

/** The product of a changelog route such as `/changelog/pig/october-2026`. */
export function changelogProductOfRoute(routePath: string): ChangelogProduct {
  return changelogProductOf(routePath.replace(/^\/changelog\//, ''));
}

/** The month part of a collection id or route, such as `october-2026`. */
export function changelogMonthOf(entryIdOrRoute: string): string {
  return entryIdOrRoute.replace(/^\/changelog\//, '').split('/').slice(1).join('/');
}
