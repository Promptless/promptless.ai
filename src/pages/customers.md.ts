import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { resolveMarkdownLinks } from '@lib/markdown-links';
import { CUSTOMERS_PAGE, formatStoryDate } from '@lib/customer-stories';

// The Markdown twin of /customers: every case study with its .md link.
export const prerender = true;

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error('Markdown links require the Astro site URL.');
  const stories = (await getCollection('customers', ({ data }) => !data.hidden)).sort(
    (a, b) => b.data.published.getTime() - a.data.published.getTime(),
  );
  const lines = [
    `# ${CUSTOMERS_PAGE.title}`,
    '',
    '> For the complete documentation index, see [llms.txt](/llms.txt).',
    '',
    CUSTOMERS_PAGE.intro,
    '',
    '## Stories',
    '',
  ];
  for (const story of stories) {
    lines.push(`- [${story.data.title}](/customers/${story.id}.md): ${story.data.description} Published ${formatStoryDate(story.data.published)}.`);
  }
  lines.push('', '## Next steps', '', '- [See docs Promptless keeps current](/docs/for-docs/start-here/examples.md)', '- [Book a call](/meet)');
  return new Response(resolveMarkdownLinks(lines.join('\n'), new URL('/customers/', site)), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
