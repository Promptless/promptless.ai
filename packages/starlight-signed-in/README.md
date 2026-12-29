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
follow [Set up a site](#set-up-a-site). See Starport's
[ADR 0010](https://github.com/Promptless/starport-template/blob/main/adrs/0010-signed-in-pages.md) for
the decision record.

## How it works

One list drives everything. At config time the Starlight plugin reads every docs file's
frontmatter and derives each route a gated page is served at, and the path its source file
is named after, in every locale (`collectSignedInPaths`). It writes that list to the committed `signed-in-paths.ts`, which
the edge middleware imports, and applies every build-time exclusion from the same list. The
route middleware checks the list against Astro's own routing: rendering an `access: signed-in`
entry at a path the list leaves public fails the build.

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
| Markdown copies, other twins | Files at a gated URL other than the page's HTML are deleted after generation. The list includes the path a gated page's source file is named after, so a copy named by file path is deleted even when the page has a `slug:` override or is a draft. Page actions are off on gated pages. |
| PDF exports | Starport's `scripts/build-pdfs.ts` excludes gated routes. |
| MCP index | `starlightMcp({ isSignedInPath })` in `astro.config.mjs` marks every gated route signed-in, so anonymous callers never get one. The index ships inside the server function, not as a public file. |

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

A request to Astro's image endpoint (`/_image`) whose `href` is a URL form of a gated page,
or isn't a valid URL, also gets the site's 404: the endpoint fetches its `href` with the
caller's cookies and returns the bytes with a public cache header.

The 404 is a rewrite to a path no route serves, so Vercel answers exactly as for any missing
page. Paths are compared after percent-decoding (repeatedly), Unicode compatibility folding,
lowercasing, collapsing `//`, resolving `.` and `..`, treating `\` as `/`, and stripping a
trailing slash, `/index`, `/index.html`, `.html`, and `.md`.

## Matcher

Vercel reads `config.matcher` in `middleware.ts` statically, so it must be a literal. The
middleware runs only on requests that could reach a gated page; every other request goes
straight to the CDN:

```ts
export const config = {
  matcher: [
    // Any path other than plain lowercase segments or a hashed asset name directly
    // under /_astro/: percent-encoding, capitals, `//`, `\`, and dot segments, which
    // decoding or normalization could turn into a gated page's path.
    '/((?!(?:_astro/[\\w-][\\w.-]*|(?:[a-z0-9_~-][a-z0-9._~-]*(?:/[a-z0-9_~-][a-z0-9._~-]*)*)?/?)$).*)',
    // Astro's image endpoint.
    '/_image',
    // One entry per path in signed-in-paths.ts, or one per section that holds them.
    // `(.*)` covers the trailing slash, `index.html`, `.html`, and `.md` forms.
    '/guides/partner-pricing(.*)',
  ],
  runtime: 'nodejs',
};
```

Under an Astro `base`, prefix `_astro/` and `/_image` with it; the paths in `signed-in-paths.ts`
already include it. Vercel compiles
the matcher with path-to-regexp and doesn't document whether it then compares paths
case-sensitively, so the leak check requires every URL form to match either way: a capital
letter is caught by the first entry when matching is case-sensitive, and by the page's own
entry when it isn't. The leak check fails the build when the matcher skips any URL form of
any path in `signed-in-paths.ts`, including the path a source file is named after, or the
image endpoint. The gate loads Clerk on the first request for a gated page; other requests
the matcher sends it only classify the path.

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
| `CLERK_AUTHORIZED_PARTIES` | No, recommended | Comma-separated origins accepted as a session's `azp`, at least one. Defaults to the request's own origin, which on Vercel is a domain assigned to the project. |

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

4. Deploy with the `@astrojs/vercel` adapter, and add `middleware.ts` at the site root, next
   to `package.json`, with the [matcher](#matcher) for your gated paths:

   ```ts
   import { createVercelMiddleware } from './packages/starlight-signed-in/src/vercel.js';
   import { signedInPaths } from './signed-in-paths.js';

   export const config = { matcher: [/* see Matcher */], runtime: 'nodejs' };

   export default createVercelMiddleware({ gatedPaths: signedInPaths, env: process.env });
   ```

   While any page is signed in, every Astro command but `dev` fails without this file or with
   another adapter: on any other host the pages would be public. A site with no signed-in
   pages needs neither, and runs no middleware. To add routing of your own, such as content
   negotiation, pass it to `createVercelMiddleware` as `handlePublic` and add its paths to the
   matcher: the gate decides every request first and hands only public ones to it.
5. Run `astro dev` or `astro build` once to generate `signed-in-paths.ts`, and commit it.
6. Run the leak check after every build: `"postbuild": "tsx packages/starlight-signed-in/src/leak-check.ts"`.
   On a site with an Astro `base` other than `/`, pass it: `--base /docs`.
7. Run the [deploy probe](#deploy-probe) against every deployment.

Plugin options: `manifest` (default `signed-in-paths.ts`) and `publicContentPackages`
(default `['starlight-llms-txt']`).

### Generators of your own

Anything that publishes docs content must leave gated pages out:

- Inside Astro (routes, endpoints), filter collection entries with `isPublicEntry` from
  `src/content.ts`.
- A third-party package that reads `getCollection()`: add it to `publicContentPackages`. The
  build fails if a listed package never imports `astro:content` from its `node_modules`
  directory, or imports anything from it other than `getCollection` and `render`.
- Anywhere else (config, scripts), classify URL paths with
  `createPathClassifier(signedInPaths)` from `src/paths.ts`, using the committed list.
  At config time, `collectSignedInPaths({ docsDir, localePrefixes, base })` derives the
  same list from frontmatter.

The leak check fails the build if a generator misses one.

## Leak check

`src/leak-check.ts` inspects the static output (the newer of `.vercel/output/static` and
`dist`) and the site assistant's corpus (`.starport/search`). It reads every file that isn't
binary, decompressing `.gz` and `.br` files first. It fails when:

- a public file names a gated page's path, links to it (absolute or relative), or repeats
  eight consecutive words of its body text. A link is a Markdown link target or a URL-valued
  HTML attribute: `href`, `src`, `srcset`, `action`, `poster`, `data-*-url`-style attributes,
  Open Graph and Twitter URL `<meta>` content, and a refresh target. A link whose path can't
  be decoded counts as a link to a gated page;
- a file other than the page's HTML is served at a gated URL, or named after one;
- a page carrying the signed-in marker is missing from the list, or a listed page's HTML
  lacks the marker;
- a page is signed in and there is no `middleware.ts`;
- `middleware.ts`'s `config.matcher` skips a URL form of a gated path or the image endpoint,
  matched case-sensitively or not, or its handler would serve one without a session, directly
  or through `/_image?href=`.

Flags: `--out`, `--public` (repeatable), `--manifest`, `--middleware`, `--base`.

## Deploy probe

The leak check runs the middleware in-process, so it can't tell whether the host runs it.
`src/probe.ts` asks a live deployment for every URL form of every gated path without a session,
including `/_image?href=` requests and raw `..` and `//` paths, and fails if any answers 2xx:

```sh
tsx packages/starlight-signed-in/src/probe.ts https://my-deployment.vercel.app [--base /docs] [--control /docs/welcome/]
```

It first requests a public page, the base path unless `--control` names another, and fails
unless that answers 2xx, so a login wall in front of the whole deployment can't pass for the
gate. A request that gets no response within 15 seconds fails the probe. Behind Vercel Deployment Protection, set
`VERCEL_AUTOMATION_BYPASS_SECRET` to the project's
[Protection Bypass for Automation](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation)
secret. With no signed-in pages it sends no requests and passes. Starport's `publish.yml`
deploys production without the site's domains, probes the deployment, and promotes it only
when the probe passes. The probe doesn't sign in, so check the signed-in response by hand once
per site: the page renders, and its `Cache-Control` is `private, no-store`.

## Limits

- `astro dev` and `astro preview` don't run Vercel middleware, so gated pages are visible
  locally. Only a Vercel deployment enforces the gate, and the build fails on any other adapter.
- A public page can't link to a gated page; the leak check fails on it. Link from other
  gated pages.
- A public page can't repeat eight consecutive words of a gated page's body, even shared
  boilerplate; reword one of them.
- The leak check matches text eight words at a time, so a shorter passage copied into a public
  file, such as a price or a key, goes undetected. Keep the exclusions above as the guarantee.
- Images and other files a gated page imports are hashed public files under `/_astro/`, and
  the leak check skips binary content. Keep confidential material out of images.
- The server function bundle holds gated content (Astro's content store, the MCP index). It
  isn't served as files, and the leak check doesn't inspect it.
- Any language version marked `access: signed-in` gates the page in every language.
- Every signed-in user of the Clerk instance can open every gated page, including users who
  sign up on their own. A signed-in page that sets `groups` fails the build, because the gate
  doesn't enforce it.
- A signed-out browser navigation to a gated page is redirected to sign in, while a missing
  page is a 404, so anyone can confirm that a gated path exists. Keep confidential details out
  of slugs.
- Relative imports use `.js` specifiers: Vercel compiles the middleware file by file and
  doesn't rewrite `.ts` specifiers.
