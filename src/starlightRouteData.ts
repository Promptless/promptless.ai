import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { dedupeOverviewTocItem } from './lib/toc-overview';
import { changelogMonthBrowserTitle } from './lib/changelog-products';

// Show "Overview" once in "On this page" on pages that open with an
// `## Overview` heading. See src/lib/toc-overview.ts.
export const onRequest = defineRouteMiddleware((context) => {
  const { toc } = context.locals.starlightRoute;
  if (toc) toc.items = dedupeOverviewTocItem(toc.items);

  // A PIG changelog month names its changelog in the browser title.
  const path = context.url.pathname.replace(/\/$/, '');
  if (/^\/changelog\/[^/]+\/[^/]+$/.test(path)) {
    const { head, entry } = context.locals.starlightRoute;
    const title = head.find((item) => item.tag === 'title');
    if (title && typeof title.content === 'string') {
      title.content = changelogMonthBrowserTitle(path, entry.data.title, title.content);
    }
  }
});
