import { llmsIndexResponse, routeLink, visibleRoutes } from '@lib/llms-index';
import { CHANGELOG_PRODUCTS, changelogProductOfRoute, type ChangelogProductId } from '@lib/changelog-products';

const NOTE = 'The site index is at https://promptless.ai/llms.txt, and both products\' changelogs are at https://promptless.ai/changelog/llms.txt. Append `.md` to any page URL (or send `Accept: text/markdown`) to get its markdown twin.';

/** The nested llms.txt index of one product's changelog: every visible month, newest first. */
export function productChangelogLlmsResponse(productId: ChangelogProductId, site: URL | undefined): Response {
  const product = CHANGELOG_PRODUCTS.find(({ id }) => id === productId);
  if (!product) throw new Error(`Unknown changelog product: ${productId}`);
  return llmsIndexResponse(
    {
      title: product.title,
      blurb: `${product.description} Every month with its markdown twin.`,
      note: NOTE,
      sections: [
        {
          heading: 'Entries',
          links: visibleRoutes('changelog')
            .filter((entry) => changelogProductOfRoute(entry.routePath).id === product.id)
            .map((entry) => routeLink(entry)),
        },
      ],
    },
    site,
  );
}
