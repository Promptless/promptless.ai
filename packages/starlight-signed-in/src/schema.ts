/**
 * Starlight docs schema extension that declares `access`, so the field is
 * typed and an invalid value fails the build:
 *
 * ```ts
 * defineCollection({ loader: docsLoader(), schema: docsSchema({ extend: accessSchema }) })
 * ```
 */
import { z } from 'astro/zod';
import { ACCESS_VALUES } from './access.js';

export const accessSchema = z.object({
  access: z.enum(ACCESS_VALUES).default('public'),
});
