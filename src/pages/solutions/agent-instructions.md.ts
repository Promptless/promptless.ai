import type { APIRoute } from 'astro';
import { createWebsiteMarkdownResponse } from '@lib/website-markdown';

export const GET: APIRoute = async () => createWebsiteMarkdownResponse('/solutions/agent-instructions');
