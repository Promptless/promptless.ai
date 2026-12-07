import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { accessSchema } from '../packages/starlight-signed-in/src/schema.js';

// The docs schema declares `access` so an invalid value fails the build (see
// packages/starlight-signed-in).
const docs = defineCollection({
  loader: docsLoader(),
  schema: docsSchema({ extend: accessSchema }),
});

// Astro 7 removes the legacy `type: 'content'` collections API. These four
// collections move to the `glob()` loader. `base` points at each collection's
// content root so the generated `id` reproduces the old `entry.slug` exactly
// (path relative to base, minus extension) — preserving every /blog, /changelog,
// and website route with no URL diff.
const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    subtitle: z.string().optional(),
    author: z.string().optional(),
    tag: z.string().optional(),
    section: z.string().optional(),
    date: z.coerce.date(),
    hidden: z.boolean().optional().default(false),
    socialImage: z.string().optional(),
  }),
});

const changelog = defineCollection({
  loader: glob({ base: './src/content/changelog', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    description: z.string().optional(),
    date: z.coerce.date(),
    hidden: z.boolean().optional().default(false),
  }),
});

const website = defineCollection({
  loader: glob({ base: './src/content/website', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    routePath: z.string(),
    order: z.number().int().nonnegative(),
    hidden: z.boolean().optional().default(false),
  }),
});

const websiteMarkdown = defineCollection({
  loader: glob({ base: './src/content/websiteMarkdown', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    routePath: z.string(),
    hidden: z.boolean().optional().default(false),
  }),
});

// Customer case studies (ADR 0013): one story per file at /customers/<slug>.
// The fields mirror schemas/meta/promptless-case-study.schema.json, which manni
// checks. `highlights` are the figures the homepage card and the /customers
// listing repeat. They carry no date: the story page's header says when its
// figures were true, and docs prose doesn't date them.
const customers = defineCollection({
  loader: glob({ base: './src/content/customers', pattern: '**/*.mdx' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    type: z.literal('case-study'),
    action: z.literal('appraise'),
    customer: z.string(),
    published: z.coerce.date(),
    figures_as_of: z.coerce.date(),
    sources: z.array(z.object({ title: z.string(), url: z.string(), date: z.coerce.date() })).min(1),
    customer_approval: z.object({ by: z.string(), date: z.coerce.date() }),
    highlights: z.array(z.object({ figure: z.string(), label: z.string() })).max(2).default([]),
    hidden: z.boolean().optional().default(false),
  }),
});

export const collections = {
  docs,
  blog,
  customers,
  changelog,
  website,
  websiteMarkdown,
};
