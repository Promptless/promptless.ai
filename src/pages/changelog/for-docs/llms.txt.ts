import type { APIRoute } from 'astro';
import { productChangelogLlmsResponse } from '@lib/changelog-llms';

// Nested llms.txt index of one product's changelog months, newest first.

export const prerender = true;

export const GET: APIRoute = async ({ site }) => productChangelogLlmsResponse('for-docs', site);
