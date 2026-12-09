"""Check that every docs page has an allowed type and routes to a template.

Usage:
  python3 -I -B scripts/docs-quality/gate_check.py [repo root] [--format text|github|json]

Run from the repository root (the default root is `.`). It needs `npx manni`
(4.32.0, pinned in package.json) and PyYAML. It exits 1 when any check fails.

Checks (ADR 0013):
  G1  Every page in a configured collection has a `type`, and the type is one
      its collection allows: how-to, concept, reference, landing or
      troubleshooting for docs pages, changelog for changelog months (any
      collection named changelog or changelog-<product>),
      case-study for customer stories, term for term pages.
  G2  `npx manni lint structure --explain` routes every page to a template.
  G3  Every page that a `lint.overrides` entry routes to a variant carries the
      variant's base type. An override outranks the page's own `type`, so
      without this check a concept saved in the integrations folder would be
      linted as a how-to and nobody would notice.
  G4  Every `lint.overrides` glob still matches at least one page, so a page
      set that moves can't silently lose its variant.

G1 to G3 name a page, so scripts/docs-quality/ratchet.py can hold a page's
failure in the backlog. G4 names no page and always blocks.
"""
import glob
import json
import os
import re
import subprocess
import sys

import yaml

DOCS_TYPES = {'how-to', 'concept', 'reference', 'landing', 'troubleshooting'}
TYPES_BY_COLLECTION = {
    'customers': {'case-study'},
    'terms': {'term'},
}


def allowed_types(collection):
    # One changelog collection per product: changelog-for-docs, changelog-pig.
    if collection == 'changelog' or collection.startswith('changelog-'):
        return {'changelog'}
    return TYPES_BY_COLLECTION.get(collection, DOCS_TYPES)


def frontmatter(path):
    s = open(path, encoding='utf-8').read()
    m = re.match(r'^---\n(.*?)\n---\n', s, re.S)
    return (yaml.safe_load(m.group(1)) or {}) if m else {}


def expand(pattern):
    """Expand a collection glob with `{a,b}` alternation for Python's glob."""
    m = re.search(r'\{([^}]+)\}', pattern)
    if not m:
        return [pattern]
    out = []
    for alt in m.group(1).split(','):
        out += expand(pattern[:m.start()] + alt + pattern[m.end():])
    return out


def collection_pages(root, cfg):
    pages = {}
    for col in cfg.get('collections') or []:
        for pat in col.get('paths') or []:
            for p in expand(pat):
                for f in glob.glob(os.path.join(root, p), recursive=True):
                    pages[os.path.relpath(f, root)] = col['name']
    return pages


def explain_routes(root):
    out = subprocess.run(['npx', '--no-install', 'manni', 'lint', 'structure', '--explain'],
                         cwd=root, capture_output=True, text=True).stdout
    routes, cur = {}, None
    for line in out.split('\n'):
        m = re.match(r'^▸ (\S+)', line)
        if m:
            cur = m.group(1)
            routes[cur] = None
            continue
        m = re.match(r'^\s+→ (\S+)\s+(\S+)(?:.*matched override "([^"]+)")?', line)
        if m and cur:
            routes[cur] = (m.group(1), m.group(2), m.group(3))
    return routes


def main(argv):
    args = [a for a in argv[1:]]
    fmt = 'text'
    if '--format' in args:
        i = args.index('--format')
        fmt = args[i + 1]
        del args[i:i + 2]
    root = os.path.abspath(args[0] if args else '.')
    cfg = yaml.safe_load(open(os.path.join(root, 'manni.config.yaml'), encoding='utf-8'))
    problems = []  # (rule, page or None, message)

    pages = collection_pages(root, cfg)
    types = {}
    for rel, col in sorted(pages.items()):
        allowed = allowed_types(col)
        t = frontmatter(os.path.join(root, rel)).get('type')
        types[rel] = t
        if not t:
            problems.append(('G1', rel, 'no type'))
        elif t not in allowed:
            problems.append(('G1', rel, f'type "{t}" is not one of {", ".join(sorted(allowed))}'))

    routes = explain_routes(root)
    for rel, col in sorted(pages.items()):
        if col == 'terms':
            continue  # term pages are read by `manni term`, not linted for structure
        if not routes.get(rel):
            problems.append(('G2', rel, 'routes to no structure template'))

    tmpl_file = os.path.join(root, 'templates', 'lint', 'promptless.yaml')
    templates = yaml.safe_load(open(tmpl_file, encoding='utf-8'))['templates']

    def base_types(name):
        t = templates.get(name) or {}
        if t.get('types'):
            return set(t['types'])
        parent = (t.get('extends') or '').split('#')[-1]
        return base_types(parent) if parent in templates else set()

    used_globs = set()
    overridden = 0
    for rel, r in sorted(routes.items()):
        if not r or r[0] != 'config-override':
            continue
        overridden += 1
        if r[2]:
            used_globs.add(os.path.relpath(r[2], root))
        variant = r[1].split('#')[-1]
        want = base_types(variant)
        got = types.get(rel)
        if got not in want:
            problems.append(('G3', rel, f'routed to the {variant} template by path, but its type "{got}" '
                                        f'is not {", ".join(sorted(want))}'))

    for ov in (cfg.get('lint') or {}).get('overrides') or []:
        if ov['files'] not in used_globs:
            problems.append(('G4', None, f'lint.overrides glob "{ov["files"]}" matches no page. '
                                         'Update it in manni.config.yaml if its pages moved.'))

    if fmt == 'json':
        print(json.dumps([{'rule': r, 'file': p, 'message': m} for r, p, m in problems], indent=1))
    elif fmt == 'github':
        for r, p, m in problems:
            where = f' file={p},line=1' if p else ''
            print(f'::error{where},title=gate {r}::{m}')
    else:
        by_template = {}
        for r in routes.values():
            if r:
                k = r[1].split('#')[-1].split('/')[-1]
                by_template[k] = by_template.get(k, 0) + 1
        print(f'pages in collections: {len(pages)}')
        linted = [p for p, c in pages.items() if c != 'terms']
        print(f'routed: {sum(1 for p in linted if routes.get(p))}, unrouted: {sum(1 for p in linted if not routes.get(p))}')
        print(f'routed by path override: {overridden}')
        print('routes per template: ' + ', '.join(f'{k} {v}' for k, v in sorted(by_template.items())))
        for r, p, m in problems:
            print(f'FAIL {r} {p + ": " if p else ""}{m}')
        print('GATE: ' + ('MET' if not problems else f'NOT MET ({len(problems)} problems)'))
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
