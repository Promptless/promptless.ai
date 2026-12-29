import type { APIRoute } from 'astro';
import { productChangelogMarkdown } from '@lib/changelog-markdown';

// The Markdown twin of /changelog/pig: every month, newest first.
export const prerender = true;

export const GET: APIRoute = async ({ site }) => productChangelogMarkdown('pig', site);
