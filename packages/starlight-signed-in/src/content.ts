/**
 * Content-collection filtering for code that runs inside Astro. Import
 * `isPublicEntry` in any generator that publishes docs content (feeds,
 * exports, indexes) to leave signed-in pages out.
 */
import { base, gatedPaths } from 'virtual:starlight-signed-in/config';
import { createPathClassifier } from './paths.js';

const classify = createPathClassifier(gatedPaths);

/** Whether a content-collection entry may appear in public output. Non-docs entries always may. */
export function isPublicEntry(entry: { collection: string; id: string }): boolean {
  return entry.collection !== 'docs' || classify(`${base}/${entry.id}`) === 'public';
}
