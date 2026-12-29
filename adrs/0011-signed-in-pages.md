# Serve signed-in docs pages with the Starport gate

- Status: accepted
- Date: 2026-12-01
- Deciders: Promptless docs team

## Context and Problem Statement

Some docs pages are for Promptless customers only. promptless.ai adopts signed-in pages
because Starport offers them: a team that runs Starport on a private docs repository expects
to control which pages its site shows to whom, and promptless.ai runs the same capability it
ships. An author marks such a page with `access: signed-in`, and promptless.ai serves it only
to a visitor signed in to the Promptless dashboard (Clerk). Because this site's repository is
public, the gate hides a page's rendered output, not its source. The rest of the site stays static and public. A gated page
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

Chosen option: **adopt the template package**, vendored unchanged from the template. Its
Starlight plugin writes the gated routes to the committed `signed-in-paths.ts`. The root
`middleware.ts` (Vercel Routing Middleware, Node runtime) lets the package's Clerk gate
decide every request first, and passes Markdown content negotiation to it as `handlePublic`,
so only requests the gate passes are negotiated. The site's own generators read the same
list: `scripts/generate-manifest.ts` derives it from frontmatter, fails when the committed
`signed-in-paths.ts` is stale, and leaves gated pages out of `route-manifest.json`, which
feeds the `.md` twins, the `llms.txt` indexes, and the OG cards. The sitemap filter, the
search `exclude`, and the MCP index (`starlightMcp({ isSignedInPath })`) classify paths with
the package. The `npm run build` leak check fails on anything the exclusions miss.

promptless.ai is a Clerk satellite of the dashboard's instance (primary domain
`gopromptless.ai`, sign-in at `https://app.gopromptless.ai/sign-in`).

### Consequences

- Good: gated pages need no SSR; public pages are unchanged.
- Good: the leak check exercises the middleware and its matcher on every URL form of every
  gated page.
- Good: a workflow probes each production deployment for a gated URL served without a
  session, so a deployment where Vercel doesn't run `middleware.ts` fails a check. It runs the
  probe from the deployed `main` commit, never from a pull request's code.
- Tradeoff: the probe runs after the deployment is live. With the project's automation bypass
  secret in the repository's secrets it probes the deployment's own URL; without it, it probes
  promptless.ai, which may still point at the previous deployment.
- Tradeoff: the middleware runs on the Markdown-negotiated sections, the image endpoint, and any
  path that isn't plain lowercase segments or a plain file under an asset directory. The
  `/docs/` section covers the gated pages; a gated page elsewhere needs its own
  `config.matcher` entry, which the leak check enforces. `@clerk/backend` loads on the first
  gated request.
- Tradeoff: the Clerk variables belong to the Production environment only, so preview
  deployments have no keys and gated pages are 404s there. A `*.vercel.app` host isn't a
  satellite domain, so Clerk couldn't authenticate it anyway. `astro dev` and
  `npm run preview` don't run the middleware and serve gated pages to anyone.
- Tradeoff: a public page can't link to a gated page or repeat eight consecutive words of
  one. A gated page therefore can't embed an MDX partial that a public page also embeds.
- Bad: the site's GitHub repository is public, so a gated page's MDX source is readable
  there by anyone. The gate keeps the page off promptless.ai, not out of the repository.
