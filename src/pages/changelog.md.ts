import type { APIRoute } from 'astro';
import { changelogIndexMarkdown } from '@lib/changelog-markdown';

// The Markdown twin of /changelog: one link per product's changelog.
export const prerender = true;

export const GET: APIRoute = async ({ site }) => changelogIndexMarkdown(site);
