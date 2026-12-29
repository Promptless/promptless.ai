# CLI reference generator

The [CLI reference](../../src/content/docs/docs/for-docs/automate/cli.mdx) is generated from the
help each command of the `@promptless/cli` package prints with `--help`
([ADR 0015](../../adrs/0015-generate-cli-reference.md)). Nobody writes the command table or the
command sections by hand.

| File | Role |
| --- | --- |
| `src/data/cli/reference.json` | The committed snapshot: the package, its version, and each command's name, summary, help text, and subcommands. The package's other executables, such as `promptless-terms`, are listed the same way under `executables`. [Promptless/promptless-cli](https://github.com/Promptless/promptless-cli)'s `npm run export:reference` writes it. |
| `generate.ts` | Renders the snapshot into the page's `commands` and `command-details` regions. With `--check`, it fails when a region is stale or missing. |

## Refresh the reference

A Promptless job exports the snapshot from the newest `vX.Y.Z` release of the CLI every Monday,
runs `npm run generate:cli-reference`, and opens one pull request here with the new snapshot and
page. When you review that pull request, read the commands it lists as added, removed, or changed.
Pages that link to a removed command's anchor need a new link.

To export the snapshot from a CLI checkout yourself, check out the release tag and run
`npm ci && npm run export:reference -- --output <promptless.ai checkout>/src/data/cli/reference.json`,
then run `npm run generate:cli-reference` here. `npm run check` runs `check:cli-reference`, so CI
fails when the page drifts from the snapshot.

## What stays hand-written

The page's frontmatter, intro, **Install and sign in** section, and **See also** list. Change the
command sections in the CLI's help text, not here.
