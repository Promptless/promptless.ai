import { getCollection } from 'astro:content';
import { resolveMarkdownLinks } from '@lib/markdown-links';
import { CHANGELOG_PRODUCTS, changelogProductOf, type ChangelogProductId } from '@lib/changelog-products';

// The Markdown twins of the changelog listings: /changelog.md, and one per
// product (/changelog/for-docs.md, /changelog/pig.md). They list the same
// months as the HTML pages, from the same collection, newest first.

const INDEX_NOTE = '> For the complete documentation index, see [llms.txt](/llms.txt).';

async function visibleMonths() {
  return (await getCollection('changelog', ({ data }) => !data.hidden)).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );
}

function markdownResponse(lines: string[], pageUrl: URL): Response {
  return new Response(resolveMarkdownLinks(lines.join('\n'), pageUrl), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}

/** /changelog.md: one link per product's changelog, with its latest month. */
export async function changelogIndexMarkdown(site: URL | undefined): Promise<Response> {
  if (!site) throw new Error('Markdown links require the Astro site URL.');
  const months = await visibleMonths();
  const lines = ['# Changelog', '', INDEX_NOTE, '', 'What changed in each Promptless product, month by month.', ''];
  for (const product of CHANGELOG_PRODUCTS) {
    const latest = months.find((month) => changelogProductOf(month.id).id === product.id);
    const latestText = latest ? ` Latest: [${latest.data.title}](/changelog/${latest.id}.md).` : '';
    lines.push(`- [${product.title}](${product.href}.md): ${product.description}${latestText}`);
  }
  return markdownResponse(lines, new URL('/changelog/', site));
}

/** /changelog/<product>.md: every visible month of one product, newest first. */
export async function productChangelogMarkdown(productId: ChangelogProductId, site: URL | undefined): Promise<Response> {
  if (!site) throw new Error('Markdown links require the Astro site URL.');
  const product = CHANGELOG_PRODUCTS.find(({ id }) => id === productId);
  if (!product) throw new Error(`Unknown changelog product: ${productId}`);
  const months = (await visibleMonths()).filter((month) => changelogProductOf(month.id).id === product.id);
  const lines = [`# ${product.title}`, '', INDEX_NOTE, '', product.description, '', '## Months', ''];
  for (const month of months) {
    const description = month.data.description ? `: ${month.data.description}` : '';
    lines.push(`- [${month.data.title}](/changelog/${month.id}.md)${description}`);
  }
  lines.push('', '[← Back to Changelog](/changelog.md)');
  return markdownResponse(lines, new URL(`${product.href}/`, site));
}
