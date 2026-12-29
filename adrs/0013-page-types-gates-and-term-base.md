# Close the docs page types, make the docs checks block with a backlog, and add a term base

- Status: proposed; partially superseded by [0014](0014-plain-docs-checks.md)
  (the scripts, the backlog and the changed-pages scope)
- Date: 2026-12-05
- Deciders: Manny Silva
- Context source: the docs rebase's page-type, style and terminology reviews
  (2026-11-25, 2026-12-01 and 2026-12-04)

## Context and Problem Statement

[ADR 0005](0005-adopt-manni-vocabularies.md) requires a `type` on every docs
page but accepts any value, and [ADR 0006](0006-adopt-manni-lint-structure.md)
runs structure lint as advisory. Most pages predate the templates, so nothing
stops a new page from repeating their problems. The style rules that Vale and
manni can't express live in no check, and the docs have no term base or
glossary. The docs rebase rewrites every page in stages, so the checks need to
block new problems now while each stage clears the old ones.

## Decision Drivers

- Every page routes to exactly one structure template, and its type says what
  kind of page it is.
- A new or edited page meets the rules from the day the rules land.
- Existing failures don't block unrelated work, and the backlog only shrinks.
- One source of truth for terms, rendered for readers and checked in CI.

## Considered Options

- Keep the checks advisory until the rebase finishes.
- Make every check block on the whole site at once.
- Block on the pages a pull request adds or changes, with a committed backlog
  of known failures.

## Decision Outcome

Chosen option: block on added and changed pages with a backlog.

- **Page types.** Docs pages take one of five types: how-to, concept,
  reference, landing and troubleshooting. The changelog months and customer
  stories take changelog and case-study, in their own collections and schemas.
  `scripts/docs-quality/gate_check.py` closes the set, manni's
  `passo-uno:seven-action:1.0` checks the Seven-Action `action` values, and
  `scripts/docs-quality/style_test.py` (D1) limits `description` to 160
  characters. The changelog limit doesn't apply: a month keeps one plain
  sentence.
- **Templates.** `templates/lint/promptless.yaml` holds stricter editions of the
  Good Docs Project how-to, concept and reference templates, plus landing,
  changelog, case-study and term. Troubleshooting uses manni's built-in
  template. Four page sets keep extra required sections through path variants
  in `lint.overrides`: quickstarts, integration and context-source pages (a
  Permissions and data access table), security pages (a Security documents
  paragraph that names the trust center) and evaluation pages (a comparison,
  limits and next steps).
- **Older changelog months.** The changelog template's entry rule (at most two
  sentences, then a See link) began on 2026-11-05. On 2026-11-25, Manny
  decided to reformat the older months without rewording their entries. So
  the Promptless for Docs months from October 2024 to October 2026 route by
  path to a `changelog-legacy` variant. It keeps every changelog rule except
  the entry pattern: no H2s, only the three labels, and each entry starts with
  a label. Newer months and every PIG month use the strict template. Those
  months had a format-only pass: headings became the three labels, and
  sentences over 30 words were split without dropping a fact.
- **Blocking checks.** Structure lint, Vale at error level (including the new
  PromptlessDocs style and the Terms style), `scripts/docs-quality/style_test.py`,
  `scripts/docs-quality/gate_check.py` and `manni term check` block on the pages
  a pull request adds or changes, and on every page when it changes the checks
  themselves. `manni meta validate` keeps blocking on the whole site.
- **Backlog.** `scripts/docs-quality/backlog.yaml` lists, by page `id`, each
  page that failed a check when the checks turned on, and which checks. A listed
  failure is advisory. Each rebase stage deletes the lines of the pages it
  rewrites, and the last stage leaves the file empty. A page that passes a check
  its line still lists fails CI until the line is updated, so the backlog can't
  hide a page that's already fixed, and a line whose page is gone fails too.
- **OpenAPI.** `scripts/docs-quality/openapi_check.py` reports what the API spec
  lacks without blocking, because the spec is generated from the product
  repository and a docs pull request can't fix it.
- **Style for these docs only.** `Promptless.Semicolons` and `Promptless.Bound`
  are errors here, the agent setup guide turns off
  `PromptlessDocs.SecondPerson` because it addresses an AI agent, and the UI
  labels that contain "Mode" stay exempt by exact name. The PromptlessDocs and
  Terms styles ship in the `vale/Promptless` package but are enabled only by
  this site's `.vale.ini`, so other consumers are unaffected.
- **Term base.** `terms/` holds one page per term. `for-docs/` renders into the
  glossary at `/docs/for-docs/start-here/glossary` through
  `manni term write` and the `remark-definition-list` plugin. `topics/` holds page
  subjects and vendor terms that are checked but never rendered. The Terms Vale
  style is generated from the same pages.

### Consequences

- Good, because a new page can't add a structure, style or term problem, and
  the backlog shows what each stage still owes.
- Good, because the backlog is keyed by page `id`, which survives a move.
- Bad, because a page moved out of a path variant's folder needs its glob
  updated in `lint.overrides`. `gate_check.py` fails on a glob that matches no
  page, so the miss is caught in the same pull request.
- Bad, because editing a backlogged page for one fix shows its other known
  findings as warnings until a stage rewrites it.

This partly supersedes [ADR 0005](0005-adopt-manni-vocabularies.md) (open
`type` values) and [ADR 0006](0006-adopt-manni-lint-structure.md) (advisory
structure lint and the installation-guide, quickstart, glossary and
contact-support type mappings).
