# Serve signed-in docs pages with the Starport gate

- Status: accepted
- Date: 2026-12-01
- Deciders: Promptless docs team

## Context and Problem Statement

Some docs pages are for Promptless customers only. An author marks such a page with
`access: signed-in`, and promptless.ai serves it only to a visitor signed in to the
Promptless dashboard (Clerk). The rest of the site stays static and public. A gated page
must never reach a signed-out visitor through its HTML or through anything the build
generates: navigation, search, the sitemap, the `llms*.txt` indexes, `.md` twins, OG cards,
or the route manifest.

## Decision Drivers

- No gated byte is servable without a session, whatever URL form is requested.
- One gated list, derived from frontmatter, drives the gate and every exclusion.
- The Starport template's implementation stays copyable verbatim, so the site can re-sync it.
- Public pages stay static, and Markdown content negotiation keeps working.

## Considered Options

- Adopt `packages/starlight-signed-in` from the Starport template
  ([template ADR 0010](https://github.com/Promptless/starport-template/blob/main/adrs/0010-signed-in-pages.md)).
- Server-render gated pages with Astro middleware.
- Hosting-provider protection on a path list.

## Decision Outcome

Chosen option: **adopt the template package**, vendored unchanged like `starlight-mcp` and
`starlight-search`. Its Starlight plugin writes the gated routes to the committed
`signed-in-paths.ts`. The root `middleware.ts` (Vercel Routing Middleware, Node runtime)
hands every URL form of a gated page to the package's Clerk gate before Markdown content
negotiation runs, and negotiates only public pages. The site's own generators read the same
list: `scripts/generate-manifest.ts` leaves gated pages out of `route-manifest.json`, which
feeds the `.md` twins, the `llms.txt` indexes, and the OG cards. The sitemap filter, the
search `exclude`, and the MCP index (`starlightMcp({ isSignedInPath })`) classify paths with
the package. The `npm run build` leak check fails on anything the exclusions miss.

promptless.ai is a Clerk satellite of the dashboard's instance (primary domain
`gopromptless.ai`, sign-in at `https://app.gopromptless.ai/sign-in`).

### Consequences

- Good: gated pages need no SSR; public pages are unchanged.
- Good: the leak check exercises the middleware and its matcher on every URL form of every
  gated page.
- Tradeoff: the middleware runs on every request except plain static assets. Public
  requests only classify the path; `@clerk/backend` loads on the first gated request.
- Tradeoff: preview deployments on `*.vercel.app` aren't satellite domains, so gated pages
  are 404s there. `astro dev` and `npm run preview` don't run the middleware and serve gated
  pages to anyone.
- Tradeoff: a public page can't link to a gated page or repeat eight consecutive words of
  one.
