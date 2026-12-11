# Generate the CLI reference from the CLI's help

- Status: proposed
- Date: 2026-12-11
- Deciders: Manny Silva (docs owner), Promptless docs team

## Context and Problem Statement

The public `@promptless/cli` npm package needs a reference on the site. Manny asked for a full
reference generated from the CLI's source, like the MCP tools reference (ADR 0010) and the API
reference, rather than commands written by hand on the pages that mention them. The CLI lives in
[Promptless/promptless-cli](https://github.com/Promptless/promptless-cli), and each command's help
is the text `promptless <command> --help` prints.

## Decision Drivers

- The reference shows what the published package does, not unreleased code.
- The build reads only committed files: no clone, network, or credentials.
- Other pages can link to a stable anchor per command, such as `#promptless-people-find`.

## Considered Options

- Export each command's help to a committed JSON snapshot, and render it into the page.
- Run the installed CLI's `--help` during the build.
- Export a structured spec per command (arguments, options, exit codes) and render tables.

## Decision Outcome

Chosen option: **a committed snapshot of each command's help, rendered into the page**. The CLI's
`npm run export:reference` writes `src/data/cli/reference.json`: the package, its version, and each
command's name, summary, help text, and subcommands. A command without help text, such as a stub
for a command that isn't available yet, isn't exported. `scripts/cli-reference/generate.ts`
renders the snapshot into two regions of `src/content/docs/docs/for-docs/automate/cli.mdx`: a
command table, and one section per command and subcommand with its help in a code block. The
regions sit on the page rather than in partials, so the headings are in the table of contents and
`manni lint structure` sees each section's code block (ADR 0007). `npm run check:cli-reference`,
part of `npm run check`, fails when the regions don't match the snapshot.

Promptless's refresh job exports the snapshot from the newest `vX.Y.Z` release of the CLI every
Monday and proposes it as a pull request, as it does for the other generated references.

### Consequences

- Good: the reference shows exactly what `--help` prints for the released version.
- Good: a new command appears in the reference with its section and anchor, with no page edit.
- Tradeoff: help text is plain text in a code block, so options and exit codes aren't tables, and
  the reference reads as terminal output.
- Tradeoff: the reference changes only when the CLI releases. Help edited on the CLI's `main`
  waits for the next release.

## Pros and Cons of the Options

### Run the installed CLI during the build

- Bad: the build would need the package from npm, and its output would depend on the version
  installed at build time.

### Export a structured spec per command

- Good: options, exit codes, and environment variables could render as tables.
- Bad: the CLI would first need each command's help rewritten as structured data that renders its
  `--help`. It's a possible follow-up in the CLI.
