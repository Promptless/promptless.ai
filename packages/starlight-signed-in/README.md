# starlight-signed-in

Mark a docs page with one frontmatter field and only signed-in users can see it:

```yaml
---
title: Partner pricing
access: signed-in   # default: public
---
```

A signed-out visitor who opens the page is redirected to sign in. When sign-in is not
configured, every request gets the site's 404 page. The page never appears in navigation,
prev/next links, search, the sitemap, `llms*.txt`, Markdown copies, or PDF exports, and its
HTML is never served without a session.

The package is self-contained: copy this directory into another Astro + Starlight site and
follow [Set up a site](#set-up-a-site). See [ADR 0010](../../adrs/0010-signed-in-pages.md) for
the decision record.

## How it works

One list drives everything. At config time the Starlight plugin reads every docs file's
frontmatter and derives each route a gated page is served at, in every locale
(`collectSignedInPaths`). It writes that list to the committed `signed-in-paths.ts`, which
the edge middleware imports, and applies every build-time exclusion from the same list.

Vercel compiles `middleware.ts` before it runs the framework build, so the middleware can't
read a file the build produces. That's why the list is a committed file. `astro dev` rewrites
it. Every other Astro command (`build`, `check`) rewrites it and then fails, so a stale list
can't be deployed: commit the regenerated file and run the command again.

| Artifact | How a gated page is kept out |
| --- | --- |
| HTML | `middleware.ts` gates every URL form before Vercel's cache and static files. |
| Sidebar, prev/next | Route middleware removes links to gated pages on every page. |
| Search, site assistant | Gated pages carry `<meta name="robots" content="noindex, nofollow">`, which `starlight-search` excludes. |
| `sitemap-*.xml` | The `@astrojs/sitemap` `filter` in `astro.config.mjs`. |
| `llms.txt`, `llms-full.txt`, `llms-small.txt` | `astro:content` resolves to a filtered copy (`public-content.ts`) for `starlight-llms-txt`. |
| Markdown copies, other twins | Files at a gated URL other than the page's HTML are deleted after generation. Page actions are off on gated pages. |
| PDF exports | `scripts/build-pdfs.ts` excludes gated routes. |
| MCP index | Keeps gated entries and hides them from anonymous callers. It ships inside the server function, not as a public file. |

## Gate behavior

For a request whose path is any URL form of a gated page:

| Situation | Response |
| --- | --- |
| Signed in | The page, with `Cache-Control: private, no-store` and `X-Robots-Tag: noindex` |
| Clerk asks for a handshake | Clerk's redirect and headers |
| Signed out, browser navigation (`GET`) | `307` to the sign-in URL, returning to the page |
| Signed out, any other request | The site's 404 page and status |
| Clerk not configured or misconfigured | The site's 404 page and status |
| Method other than `GET` or `HEAD` | The site's 404 page and status |
| Undecodable path, or any error in the gate | The site's 404 page and status |

The 404 is a rewrite to a path no route serves, so Vercel answers exactly as for any missing
page. Paths are compared after percent-decoding (repeatedly), Unicode compatibility folding,
lowercasing, collapsing `//`, resolving `.` and `..`, treating `\` as `/`, and stripping a
trailing slash, `/index`, `/index.html`, `.html`, and `.md`. The matcher runs the middleware
on every path, so it can't miss a URL form and never goes stale. The cost is a middleware
invocation on every request, including assets.

## Clerk configuration

Set these in the Vercel project's environment (runtime). The adapter reads them with Clerk's
standard names.

| Variable | Required | Value |
| --- | --- | --- |
| `CLERK_PUBLISHABLE_KEY` | Yes | The instance's publishable key. |
| `CLERK_SECRET_KEY` | Yes | The instance's secret key. `authenticateRequest()` in `@clerk/backend` 3.x throws without it, even with `CLERK_JWT_KEY` set, and satellite handshakes use it to fetch the session (`format=nonce`). |
| `CLERK_JWT_KEY` | No, recommended | PEM public key. Verifies sessions without a network call; without it Clerk fetches and caches the JWKS. |
| `CLERK_IS_SATELLITE` | For a satellite | `true` when the docs domain is a Clerk satellite of the app's primary domain. |
| `CLERK_DOMAIN` | For a satellite | The docs site's own domain, such as `docs.example.com`. |
| `CLERK_SIGN_IN_URL` | For a satellite | Absolute sign-in URL on the primary domain. Optional otherwise; defaults to the Account Portal. |
| `CLERK_AUTHORIZED_PARTIES` | No | Comma-separated origins accepted as a session's `azp`. Defaults to the request's own origin. |

Without both keys, gated pages are not found. With only one, or an incomplete satellite
setup, the middleware logs the problem and gated pages are not found. A satellite uses
`satelliteAutoSync: true`: the first visit to a gated page syncs the session from the
primary domain. Only gated paths call Clerk, so public pages never pay for that redirect.

To use another identity provider, replace `src/clerk.ts` with an implementation of
`Authenticator` from `src/gate.ts` and construct it in `src/vercel.ts`.

## Set up a site

1. Copy this directory to `packages/starlight-signed-in/` and install its dependencies
   (`package.json` lists them).
2. Declare the field in `src/content.config.ts`:

   ```ts
   import { accessSchema } from '../packages/starlight-signed-in/src/schema.js';
   docs: defineCollection({ loader: docsLoader(), schema: docsSchema({ extend: accessSchema }) }),
   ```

3. In `astro.config.mjs`, add the plugin and filter the sitemap:

   ```js
   import starlightSignedIn, { createPathClassifier } from './packages/starlight-signed-in/src/index.ts';
   import { signedInPaths } from './signed-in-paths.ts';

   const classifySignedInPath = createPathClassifier(signedInPaths);
   // integrations: sitemap({ filter: (page) => classifySignedInPath(new URL(page).pathname) === 'public' })
   // starlight({ plugins: [starlightSignedIn(), ...] })
   ```

4. Copy `middleware.ts` from the template root to the site root.
5. Run `astro dev` or `astro build` once to generate `signed-in-paths.ts`, and commit it.
6. Run the leak check after every build: `"postbuild": "tsx packages/starlight-signed-in/src/leak-check.ts"`.

Plugin options: `manifest` (default `signed-in-paths.ts`) and `publicContentPackages`
(default `['starlight-llms-txt']`).

### Generators of your own

Anything that publishes docs content must leave gated pages out:

- Inside Astro (routes, endpoints), filter collection entries with `isPublicEntry` from
  `src/content.ts`.
- A third-party package that reads `getCollection()`: add it to `publicContentPackages`.
- Anywhere else (config, scripts), classify URL paths with
  `createPathClassifier(signedInPaths)` from `src/paths.ts`, using the committed list.
  At config time, `collectSignedInPaths({ docsDir, localePrefixes, base })` derives the
  same list from frontmatter.

The leak check fails the build if a generator misses one.

## Leak check

`src/leak-check.ts` inspects the static output (the newer of `.vercel/output/static` and
`dist`) and the site assistant's corpus (`.starport/search`). It fails when:

- a public file names a gated page's path, links to it (absolute or relative), or repeats
  eight consecutive words of its body text;
- a file other than the page's HTML is served at a gated URL, or named after one;
- a page carrying the signed-in marker is missing from the list, or a listed page's HTML
  lacks the marker;
- `middleware.ts`'s `config.matcher` skips a URL form of a gated page, or its handler would
  serve one without a session.

Flags: `--out`, `--public` (repeatable), `--manifest`, `--middleware`, `--base`.

## Limits

- `astro dev` and `astro preview` don't run Vercel middleware, so gated pages are visible
  locally. Only a Vercel deployment enforces the gate.
- A public page can't link to a gated page; the leak check fails on it. Link from other
  gated pages.
- A public page can't repeat eight consecutive words of a gated page's body, even shared
  boilerplate; reword one of them.
- Any language version marked `access: signed-in` gates the page in every language.
- Relative imports use `.js` specifiers: Vercel compiles the middleware file by file and
  doesn't rewrite `.ts` specifiers.
