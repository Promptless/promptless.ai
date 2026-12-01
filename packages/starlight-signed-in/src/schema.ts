/**
 * Starlight docs schema extension that declares `access`, so the field is
 * typed and an invalid value fails the build:
 *
 * ```ts
 * defineCollection({ loader: docsLoader(), schema: docsSchema({ extend: accessSchema }) })
 * ```
 */
import { z } from 'astro/zod';
import { SIGNED_IN } from './access.js';

export const accessSchema = z.object({
  access: z.enum(['public', SIGNED_IN]).default('public'),
});
