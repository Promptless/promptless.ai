/**
 * Starlight route middleware. On public pages it drops links to signed-in
 * pages from the sidebar and prev/next pagination; on signed-in pages it adds
 * `noindex` (which also keeps them out of the search index), the access
 * `<meta>` the leak check looks for, and turns off page actions, whose
 * Markdown copy does not exist for a gated page. A page whose entry is
 * `access: signed-in` at a path the gated list leaves public fails the build.
 */
import { defineRouteMiddleware, type StarlightRouteData } from '@astrojs/starlight/route-data';
import { gatedPaths } from 'virtual:starlight-signed-in/config';
import { ACCESS_META_NAME, assertSignedInEntryGated, SIGNED_IN } from './access.js';
import { createPathClassifier } from './paths.js';

type SidebarEntry = StarlightRouteData['sidebar'][number];
type SidebarLink = Extract<SidebarEntry, { type: 'link' }>;

const classify = createPathClassifier(gatedPaths);

/** Whether a site-relative link points at a signed-in page. Links to other origins never do. */
function isGatedHref(href: string): boolean {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) return false;
  return classify(new URL(href, 'https://starlight-signed-in.invalid').pathname) !== 'public';
}

/** The sidebar without links to signed-in pages (except the current page's own) and without emptied groups. */
function publicSidebar(entries: SidebarEntry[]): SidebarEntry[] {
  return entries.flatMap((entry): SidebarEntry[] => {
    if (entry.type === 'link') return entry.isCurrent || !isGatedHref(entry.href) ? [entry] : [];
    const children = publicSidebar(entry.entries);
    return children.length > 0 ? [{ ...entry, entries: children }] : [];
  });
}

function links(entries: SidebarEntry[]): SidebarLink[] {
  return entries.flatMap((entry) => (entry.type === 'link' ? [entry] : links(entry.entries)));
}

/** The nearest link to a public page from `from` in direction `step`. */
function publicNeighbor(sidebarLinks: SidebarLink[], from: number, step: 1 | -1): SidebarLink | undefined {
  for (let index = from + step; index >= 0 && index < sidebarLinks.length; index += step) {
    const link = sidebarLinks[index];
    if (link !== undefined && !isGatedHref(link.href)) return link;
  }
  return undefined;
}

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  const pathClass = classify(context.url.pathname);
  assertSignedInEntryGated(route.entry.data, pathClass, context.url.pathname);

  if (pathClass !== 'public') {
    route.head.push(
      { tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' }, content: '' },
      { tag: 'meta', attrs: { name: ACCESS_META_NAME, content: SIGNED_IN }, content: '' },
    );
    // `starlight-page-actions` reads this per-page switch from the entry data.
    Object.assign(route.entry.data, { pageActions: false });
  }

  const sidebarLinks = links(route.sidebar);
  const current = sidebarLinks.findIndex((link) => link.isCurrent);
  const { pagination } = route;
  if (pagination.prev !== undefined && isGatedHref(pagination.prev.href)) {
    pagination.prev = current === -1 ? undefined : publicNeighbor(sidebarLinks, current, -1);
  }
  if (pagination.next !== undefined && isGatedHref(pagination.next.href)) {
    pagination.next = current === -1 ? undefined : publicNeighbor(sidebarLinks, current, 1);
  }
  route.sidebar = publicSidebar(route.sidebar);
});
