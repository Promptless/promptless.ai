# Run the docs checks as plain Vale and manni checks, with no backlog

- Status: proposed
- Date: 2026-12-07
- Deciders: Manny Silva
- Context source: Manny's review of the docs rebase stack (2026-12-07)

## Context and Problem Statement

[ADR 0013](0013-page-types-gates-and-term-base.md) made the docs checks block
on the pages a pull request adds or changes, through Python scripts in
`scripts/docs-quality/`. A committed backlog let known failures pass until
someone edited the page. The rebase has rewritten every page, and four pages
were left in the backlog. Scripts of our own are one more thing to maintain,
and a backlog lets a known failure stay until a page is touched.

## Decision Drivers

- Every page passes every check, all the time.
- Each check lives in a tool the docs already use, in its configuration.
- No local metadata schema for docs pages (Manny removed `promptless:docs:1.0`
  as redundant on 2026-12-07).

## Considered Options

- Keep the scripts and the backlog.
- Fix the backlog pages, move each check into Vale or manni configuration,
  and delete the scripts.

## Decision Outcome

Chosen option: fix the pages, move the checks, delete the scripts.

CI runs `vale` on `src/content/docs` and `src/content/changelog`,
`manni lint structure`, `manni meta validate` and `manni term check` on the
whole site, and fails on any error. There's no backlog. Where each check went:

| Old check | Now |
| --- | --- |
| Page type is one its collection allows (G1) | `page-types` in `meta.checks` (`manni meta validate`) |
| Page routes to a structure template (G2) | Every allowed type has a template, and `manni lint structure` fails a type that no template serves |
| A path variant's pages carry its base type (G3) | `variant-types` in `meta.checks` |
| Every `lint.overrides` glob matches a page (G4) | Unchecked. No plain tool can report a glob that matches nothing |
| Description is one sentence, 160 characters or fewer, not the title (D1) | `description` in `meta.checks` |
| Sentences of 30 words or fewer (H5) | Docs pages: `Direct.Length` (25 words). Changelog months: `PromptlessDocs.SentenceLength` |
| Steps start with an imperative verb (H3) | `PromptlessDocs.StepImperative` |
| A section doesn't open with a pronoun (D8) | `PromptlessDocs.SectionOpener` |
| Lowercase bold (H8, a hint that never blocked) | Dropped |
| A page tags an alt-label in `concepts:` | `alt-label-reference: error` under `term.severity` |
| API spec report (S1 to S4, never blocked) | Unchecked. No tool in this repository lints the spec, and only the product repository can fix it |

`src/content/docs/internal/` holds draft test fixtures that render components
in whatever shape a test needs, so no page type's template fits them. A
`lint.overrides` entry routes them to an `unlinted` template that asks for
nothing. manni's lint section can't exclude a path, and a collection
`exclude` would also drop the pages from `meta validate` and the term check.

### Consequences

- Good, because a check either passes on every page or fails CI, and there's
  no file of exceptions to keep in step.
- Good, because the rules sit in `manni.config.yaml` and the Vale package,
  where the other rules already are.
- Bad, because the `variant-types` check repeats the `lint.overrides` paths,
  so a moved page set needs both updated.
- Bad, because nothing reports a `lint.overrides` glob that matches no page.
  A page that moves out of its set is linted by its own type and quietly
  loses the variant's sections.
- Bad, because corpus checks run only when `manni meta validate` runs on the
  whole site. A run on named files skips them.
- Bad, because nothing requires the `action` field now. manni's
  `passo-uno:seven-action:1.0` checks its value only when it's present.

This supersedes the backlog, the scripts and the changed-pages scope in
[ADR 0013](0013-page-types-gates-and-term-base.md). Its page types,
templates and term base stand.
