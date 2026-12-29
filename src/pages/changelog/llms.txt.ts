import type { APIRoute } from 'astro';
import { llmsIndexResponse, link, routeLink, visibleRoutes } from '@lib/llms-index';
import { CHANGELOG_PRODUCTS, changelogProductOfRoute } from '@lib/changelog-products';

// Nested llms.txt index of every changelog month, one section per product,
// newest first. Each product also has its own index at /changelog/<product>/llms.txt.

export const prerender = true;

const NOTE = 'The site index is at https://promptless.ai/llms.txt. Append `.md` to any page URL (or send `Accept: text/markdown`) to get its markdown twin.';

export const GET: APIRoute = async ({ site }) =>
  llmsIndexResponse(
    {
      title: 'Promptless changelog',
      blurb: 'Every monthly changelog entry with its markdown twin, one section per product.',
      note: NOTE,
      sections: CHANGELOG_PRODUCTS.map((product) => ({
        heading: product.title,
        intro: product.description,
        links: [
          link(`${product.title} index (nested)`, `${product.href}/llms.txt`, `every ${product.label} month with its .md link`),
          ...visibleRoutes('changelog')
            .filter((entry) => changelogProductOfRoute(entry.routePath).id === product.id)
            .map((entry) => routeLink(entry)),
        ],
      })),
    },
    site,
  );
