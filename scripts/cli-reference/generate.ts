/**
 * Render the CLI reference from the exported help of the Promptless CLI.
 *
 * Input: `src/data/cli/reference.json`, which the `@promptless/cli` package's
 * `npm run export:reference` writes from each command's `--help` text.
 * Output: the regions of `src/content/docs/docs/for-docs/automate/cli.mdx`
 * between `{/* generated:begin <name> *\/}` and `{/* generated:end <name> *\/}`
 * comments:
 *
 * - `commands`: a table of the commands and what each does.
 * - `command-details`: one `## promptless <command>` section per command, with
 *   its help text, and a `### promptless <command> <subcommand>` section per
 *   subcommand. Other pages link to these anchors, such as
 *   `#promptless-people-find`. The package's other executables, such as
 *   `promptless-terms`, follow as `## <executable>` sections with their own
 *   subcommands.
 *
 * The regions sit on the page itself, not in partials, so the headings are in
 * the page's table of contents and `manni lint structure` sees each section's
 * code block (ADR 0007, ADR 0015).
 *
 * Usage:
 *   npm run generate:cli-reference   # rewrite the page's generated regions
 *   npm run check:cli-reference      # fail if the regions are stale or missing
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

type Subcommand = { name: string; summary: string; help: string };
type Command = Subcommand & { subcommands: Subcommand[] };
type Reference = { package: string; version: string; commands: Command[]; executables?: Command[] };

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const REFERENCE = path.join(ROOT, 'src', 'data', 'cli', 'reference.json');
const PAGE = path.join(ROOT, 'src', 'content', 'docs', 'docs', 'for-docs', 'automate', 'cli.mdx');

const reference: Reference = JSON.parse(readFileSync(REFERENCE, 'utf8'));

/** Each documented program: a `promptless` command, or another executable the package installs. */
const programs: Array<{ invocation: string; command: Command }> = [
  ...reference.commands.map((command) => ({ invocation: `promptless ${command.name}`, command })),
  ...(reference.executables ?? []).map((command) => ({ invocation: command.name, command })),
];

/** Escape a one-line summary for MDX and end it as a sentence. */
function sentence(text: string, { inTable = false } = {}): string {
  let escaped = text
    .trim()
    .replace(/\\/g, '\\\\')
    .replace(/[*[\]{}]/g, (char) => `\\${char}`)
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  if (inTable) escaped = escaped.replace(/\|/g, '\\|');
  return /[.!?]$/.test(escaped) ? escaped : `${escaped}.`;
}

/** Fence help text, with a fence longer than any backtick run inside it. */
function helpBlock(help: string): string {
  const longest = Math.max(2, ...[...help.matchAll(/`+/g)].map((match) => match[0].length));
  const fence = '`'.repeat(longest + 1);
  return `${fence}text\n${help.replace(/\s+$/, '')}\n${fence}`;
}

const anchor = (words: string) => words.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** A Markdown table padded the way `npm run lint:md:fix` formats one, so the check stays stable. */
function table(headers: string[], body: string[][]): string {
  const all = [headers, ...body];
  const widths = headers.map((_header, column) => Math.max(3, ...all.map((row) => [...row[column]].length)));
  const line = (row: string[]) => `| ${row.map((cell, column) => cell + ' '.repeat(widths[column] - [...cell].length)).join(' | ')} |`;
  return [line(headers), `| ${widths.map((width) => '-'.repeat(width)).join(' | ')} |`, ...body.map(line)].join('\n');
}

function commandsTable(): string {
  const rows = programs.flatMap(({ invocation, command }) => [
    { ...command, name: invocation },
    ...command.subcommands.map((sub) => ({ ...sub, name: `${invocation} ${sub.name}` })),
  ]);
  return [
    `\`${reference.package}\` ${reference.version} has these commands.`,
    '',
    table(
      ['Command', 'What it does'],
      rows.map((row) => [
        `[\`${row.name}\`](#${anchor(row.name)})`,
        sentence(row.summary, { inTable: true }),
      ]),
    ),
  ].join('\n');
}

function commandDetails(): string {
  return programs
    .map(({ invocation, command }) =>
      [
        `## \`${invocation}\``,
        '',
        sentence(command.summary),
        '',
        helpBlock(command.help),
        ...command.subcommands.flatMap((sub) => [
          '',
          `### \`${invocation} ${sub.name}\``,
          '',
          sentence(sub.summary),
          '',
          helpBlock(sub.help),
        ]),
      ].join('\n'),
    )
    .join('\n\n');
}

const REGIONS = new Map<string, string>([
  ['commands', commandsTable()],
  ['command-details', commandDetails()],
]);

const regionPattern = (name: string) =>
  new RegExp(`(\\{/\\* generated:begin ${name}\\b[^\\n]*\\*/\\}\\n)([\\s\\S]*?)(\\{/\\* generated:end ${name} \\*/\\})`);

/** Return the page with every generated region refreshed, and the problems a person must fix. */
function refresh(page: string): { page: string; problems: string[] } {
  const problems: string[] = [];
  let updated = page;
  for (const [name, content] of REGIONS) {
    const pattern = regionPattern(name);
    if (!pattern.test(updated)) {
      problems.push(`page has no generated:begin ${name} region`);
      continue;
    }
    updated = updated.replace(pattern, (_match, begin: string, _old: string, end: string) => `${begin}\n${content}\n\n${end}`);
  }
  for (const match of page.matchAll(/\{\/\* generated:begin ([\w-]+)/g)) {
    if (!REGIONS.has(match[1])) problems.push(`page has a generated:begin ${match[1]} region this script doesn't generate`);
  }
  return { page: updated, problems };
}

function main(): void {
  const check = process.argv.includes('--check');
  const page = readFileSync(PAGE, 'utf8');
  const result = refresh(page);
  const relativePage = path.relative(ROOT, PAGE);

  if (check) {
    const problems = [...result.problems];
    if (result.page !== page) problems.push(`a generated region in ${relativePage} is stale`);
    if (problems.length > 0) {
      console.error(`CLI reference is out of date:\n- ${problems.join('\n- ')}\nRun npm run generate:cli-reference and update ${relativePage}.`);
      process.exit(1);
    }
    console.log(`CLI reference matches ${path.relative(ROOT, REFERENCE)}.`);
    return;
  }

  if (result.page !== page) {
    writeFileSync(PAGE, result.page);
    console.log(`Updated the generated regions in ${relativePage}.`);
  }
  if (result.problems.length > 0) console.warn(`Update ${relativePage}:\n- ${result.problems.join('\n- ')}`);
}

main();
