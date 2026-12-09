"""Run the blocking docs checks with a ratchet: a committed backlog of known failures.

Usage (from the repository root):
  python3 -I -B scripts/docs-quality/ratchet.py --checks structure,vale,style,gate,terms --changed-from <base sha>
  python3 -I -B scripts/docs-quality/ratchet.py --all                 # every check on every page
  python3 -I -B scripts/docs-quality/ratchet.py --checks style <page>...
  python3 -I -B scripts/docs-quality/ratchet.py --write-backlog      # regenerate the backlog from scratch
Add `--format github` in CI for inline annotations.

Checks (ADR 0013):
  structure  `manni lint structure`: the page matches its type's template
  vale       Vale error-level alerts (house rules, PromptlessDocs, vocabulary)
  style      scripts/docs-quality/style_test.py errors
  gate       scripts/docs-quality/gate_check.py findings that name a page
  terms      `manni term check`: a page's warnings, such as tagging an alt-label
             in `concepts:` instead of the preferred label. A term check error
             blocks wherever it is, including in the term base itself.

The backlog, scripts/docs-quality/backlog.yaml, lists each page that failed a
check when the gates were turned on, one line per page, keyed by the page's
`id` (changelog months, which have no `id`, by `<collection>/<file stem>`):

  for-docs-connect-triggers: [structure, vale]

Rules:
  - A page fails CI when it fails a check its backlog line doesn't list. New
    pages have no line, so every check blocks on them.
  - A backlogged failure is advisory: reported as a warning, never a failure.
  - A page that passes a check its line lists fails CI until the check is
    taken off the line (or the line is deleted), so the backlog only shrinks.
  - A line whose page no longer exists fails CI.

Scope. With --changed-from, the checks run on the pages the PR adds or
changes. When the PR changes the gates themselves (Vale rules, manni config,
templates, schemas, terms, these scripts or the manni pin), they run on every
page, because a rule change can break pages nobody edited. --all checks every
page. Pages are the files in manni.config.yaml's collections, except term
pages. Vale runs only on pages under VALE_ROOTS (src/content/docs), its
configured scope in .vale.ini. Case studies skip Vale, the style test and the
term check, because they read like blog posts (BLOG_LIKE_ROOTS).
"""
import glob
import json
import os
import re
import subprocess
import sys

import yaml

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import style_test  # noqa: E402  (same folder)

CHECKS = ('structure', 'vale', 'style', 'gate', 'terms')
BACKLOG = os.path.join('scripts', 'docs-quality', 'backlog.yaml')
# The pages Vale checks: the docs and the customer case studies (.vale.ini).
VALE_ROOTS = ('src/content/docs/',)
GATE_PATHS = ('.vale.ini', 'vale/', 'manni.config.yaml', 'templates/', 'schemas/',
              'scripts/docs-quality/', 'terms/', 'package.json', 'package-lock.json')
HEADER = """\
# Docs quality backlog: pages that failed a blocking check when the gates were
# turned on (ADR 0013). One line per page, keyed by its `id` (a changelog
# month by `<collection>/<file stem>`), listing the checks it still fails.
#
# A listed failure is advisory in CI. Everything else blocks. When you fix or
# rewrite a page, delete its line, or take off the checks it now passes: CI
# fails while a line lists a check its page passes. Never add a line by hand
# to get a new failure past CI.
#
# Run: python3 -I -B scripts/docs-quality/ratchet.py --all
"""


def frontmatter(path):
    s = open(path, encoding='utf-8').read()
    m = re.match(r'^---\n(.*?)\n---\n', s, re.S)
    try:
        return (yaml.safe_load(m.group(1)) or {}) if m else {}
    except yaml.YAMLError:
        return {}


def expand(pattern):
    m = re.search(r'\{([^}]+)\}', pattern)
    if not m:
        return [pattern]
    out = []
    for alt in m.group(1).split(','):
        out += expand(pattern[:m.start()] + alt + pattern[m.end():])
    return out


def all_pages():
    """{relative path: key} for every page in a non-term collection."""
    cfg = yaml.safe_load(open('manni.config.yaml', encoding='utf-8'))
    pages = {}
    for col in cfg.get('collections') or []:
        if col['name'] == 'terms':
            continue
        for pat in col.get('paths') or []:
            for p in expand(pat):
                for f in sorted(glob.glob(p, recursive=True)):
                    rel = os.path.relpath(f)
                    pid = frontmatter(rel).get('id')
                    stem = os.path.splitext(os.path.basename(rel))[0]
                    pages[rel] = str(pid) if pid else f"{col['name']}/{stem}"
    return pages


def changed(base):
    out = subprocess.run(['git', 'diff', '--name-only', '--diff-filter=ACMR', f'{base}...HEAD'],
                         capture_output=True, text=True, check=True).stdout.split()
    return out


def load_backlog():
    if not os.path.exists(BACKLOG):
        return {}
    data = yaml.safe_load(open(BACKLOG, encoding='utf-8')) or {}
    return {str(k): set(v or []) for k, v in data.items()}


def run_structure(pages):
    if not pages:
        return {}
    res = subprocess.run(['npx', '--no-install', 'manni', 'lint', 'structure', '--format', 'json', '--', *pages],
                         capture_output=True, text=True)
    try:
        data = json.loads(res.stdout[res.stdout.index('['):])
    except ValueError:
        sys.exit(f'manni lint structure gave no JSON:\n{res.stdout}\n{res.stderr}')
    out = {}
    for r in data:
        if not r.get('success') and not r.get('skipped'):
            out[os.path.relpath(r['file'])] = [
                (((e.get('position') or {}).get('start') or {}).get('line', 1), e['message'])
                for e in r.get('errors') or []]
    return out


def run_vale(pages):
    pages = [p for p in pages if p.startswith(VALE_ROOTS)]
    if not pages:
        return {}
    res = subprocess.run(['vale', '--output=JSON', '--minAlertLevel=error', *pages],
                         capture_output=True, text=True)
    try:
        data = json.loads(res.stdout or '{}')
    except ValueError:
        sys.exit(f'Vale gave no JSON:\n{res.stdout}\n{res.stderr}')
    return {os.path.relpath(f): [(a['Line'], f"{a['Check']}: {a['Message']}") for a in alerts]
            for f, alerts in data.items() if alerts}


# Case studies read like blog posts (Manny Silva, 2026-12-07), so the docs
# style rules and the term check don't apply to them.
BLOG_LIKE_ROOTS = ('src/content/customers/',)


def run_style(pages):
    out = {}
    for p in pages:
        if p.startswith(BLOG_LIKE_ROOTS):
            continue
        res, _, _ = style_test.check('.', p)
        errs = [(r['line'], f"{r['rule']} ({r['ref']}): {r['message']}") for r in res if r['level'] == 'error']
        if errs:
            out[p] = errs
    return out


def run_gate(pages, problems_global):
    res = subprocess.run([sys.executable, '-I', '-B', os.path.join(HERE, 'gate_check.py'), '.', '--format', 'json'],
                         capture_output=True, text=True)
    data = json.loads(res.stdout or '[]')
    out, want = {}, set(pages)
    for f in data:
        if f['file'] is None:
            problems_global.append(f"gate {f['rule']}: {f['message']}")
        elif f['file'] in want:
            out.setdefault(f['file'], []).append((1, f"{f['rule']}: {f['message']}"))
    return out


def run_terms(pages, problems_global):
    res = subprocess.run(['npx', '--no-install', 'manni', 'term', 'check', '--format', 'json'],
                         capture_output=True, text=True)
    try:
        data = json.loads(res.stdout[res.stdout.index('{'):])
    except ValueError:
        sys.exit(f'manni term check gave no JSON:\n{res.stdout}\n{res.stderr}')
    out, want = {}, {p for p in pages if not p.startswith(BLOG_LIKE_ROOTS)}
    for f in data.get('findings') or []:
        rel = os.path.relpath(f['file']) if f.get('file') else None
        if f['severity'] == 'error' and rel not in want:
            if rel is None or not rel.startswith('src/'):
                problems_global.append(f"terms {f['rule']}: {rel or ''} {f['message']}")
            continue
        if f['severity'] in ('error', 'warning') and rel in want:
            out.setdefault(rel, []).append((f.get('line') or 1, f"{f['rule']}: {f['message']}"))
    return out


def esc(s):
    return s.replace('%', '%25').replace('\r', '%0D').replace('\n', '%0A')


def main(argv):
    args = argv[1:]
    checks, fmt, mode, base, explicit, write = list(CHECKS), 'text', None, None, [], False
    it = iter(args)
    for a in it:
        if a == '--checks':
            checks = [c.strip() for c in next(it).split(',') if c.strip()]
        elif a == '--format':
            fmt = next(it)
        elif a == '--all':
            mode = 'all'
        elif a == '--changed-from':
            mode, base = 'changed', next(it)
        elif a == '--write-backlog':
            write, mode = True, 'all'
        else:
            explicit.append(os.path.relpath(a))
    unknown = [c for c in checks if c not in CHECKS]
    if unknown:
        sys.exit(f'unknown check: {", ".join(unknown)}. Use {", ".join(CHECKS)}.')

    pages = all_pages()
    if mode == 'changed':
        files = changed(base)
        if any(f == g or (g.endswith('/') and f.startswith(g)) for f in files for g in GATE_PATHS):
            scope = sorted(pages)
            why = 'the PR changes the gates, so every page is checked'
        else:
            scope = sorted(f for f in files if f in pages)
            why = f'{len(scope)} changed page(s)'
    elif explicit:
        scope = sorted(p for p in explicit if p in pages)
        why = f'{len(scope)} page(s) given'
    else:
        scope = sorted(pages)
        why = 'every page'

    problems_global = []
    results = {}
    for c in checks:
        if c == 'structure':
            results[c] = run_structure(scope)
        elif c == 'vale':
            results[c] = run_vale(scope)
        elif c == 'style':
            results[c] = run_style(scope)
        elif c == 'gate':
            results[c] = run_gate(scope, problems_global)
        elif c == 'terms':
            results[c] = run_terms(scope, problems_global)

    if write:
        entries = {}
        for c in checks:
            for p in results[c]:
                entries.setdefault(pages[p], []).append(c)
        with open(BACKLOG, 'w', encoding='utf-8') as fh:
            fh.write(HEADER + '\n')
            for k in sorted(entries):
                fh.write(f"{k}: [{', '.join(c for c in CHECKS if c in entries[k])}]\n")
        print(f'wrote {len(entries)} pages to {BACKLOG}')
        return 0

    backlog = load_backlog()
    blocking, advisory, stale = [], [], []
    vale_scope = {p for p in scope if p.startswith(VALE_ROOTS)}
    for p in scope:
        key = pages[p]
        listed = backlog.get(key, set())
        for c in checks:
            if c == 'vale' and p not in vale_scope:
                continue
            fails = results[c].get(p)
            if fails and c not in listed:
                blocking += [(p, c, line, msg) for line, msg in fails]
            elif fails:
                advisory.append((p, c, len(fails)))
            elif c in listed:
                stale.append((p, c, key))
    orphans = sorted(k for k in backlog if k not in set(pages.values()))

    if fmt == 'github':
        for p, c, line, msg in blocking:
            print(f'::error file={p},line={line},title={c}::{esc(msg)}')
        for p, c, n in advisory:
            print(f'::warning file={p},line=1,title={c} (backlog)::{n} known finding(s), advisory while '
                  f'this page is in {BACKLOG}. Fix them and take {c} off its line.')
        for p, c, key in stale:
            print(f'::error file={BACKLOG},line=1,title=backlog::{key} passes {c} now. Take {c} off '
                  f'its line in {BACKLOG}, or delete the line if nothing is left.')
        for k in orphans:
            print(f'::error file={BACKLOG},line=1,title=backlog::{k} names no page. Delete its line.')
        for g in problems_global:
            print(f'::error title=gate::{esc(g)}')
    else:
        for p, c, line, msg in blocking:
            print(f'BLOCK {p}:{line} {c}: {msg}')
        for p, c, n in advisory:
            print(f'advisory {p} {c}: {n} known finding(s) (backlog)')
        for p, c, key in stale:
            print(f'STALE {key} passes {c}: take {c} off its line in {BACKLOG}')
        for k in orphans:
            print(f'STALE {k} names no page: delete its line in {BACKLOG}')
        for g in problems_global:
            print(f'BLOCK {g}')
    failed = bool(blocking or stale or orphans or problems_global)
    print(f"checks: {', '.join(checks)}; scope: {why}; blocking findings: {len(blocking)}; "
          f"advisory (backlog): {len(advisory)}; stale backlog entries: {len(stale) + len(orphans)}; "
          f"result: {'FAIL' if failed else 'PASS'}")
    return 1 if failed else 0


if __name__ == '__main__':
    os.chdir(os.environ.get('GITHUB_WORKSPACE') or os.getcwd())
    sys.exit(main(sys.argv))
