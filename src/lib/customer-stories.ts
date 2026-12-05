/**
 * Shared text and helpers for the customer case studies (/customers), so the
 * listing page, its Markdown twin, its social card and llms.txt say the same
 * thing.
 */
export const CUSTOMERS_PAGE = {
  title: 'Case studies',
  description: 'How teams use Promptless to keep their docs current, with each result dated to when it was measured.',
  intro:
    'Each case study tells how one team uses Promptless, in its own words where it published them. Every figure states when it was measured.',
} as const;

/** "July 14, 2025" for a story date. Dates are calendar days, so format in UTC. */
export function formatStoryDate(date: Date): string {
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}
