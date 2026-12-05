"""Check the docs style rules that Vale and manni can't express.

Usage:
  python3 -I -B scripts/docs-quality/style_test.py <repo root> <page>... [--format text|github|json] [--hints]
  python3 -I -B scripts/docs-quality/style_test.py <repo root> --all [--format ...]

Pages are paths relative to the repo root. `--all` checks every page under
src/content/docs. Exit code 1 when any error-level finding is reported, 0
otherwise. Every check is error level except H8, a hint that prints only with
--hints. In CI, scripts/docs-quality/ratchet.py runs it and holds the pages
in the backlog as advisory (ADR 0013).

Rule ids (the B numbers are the Promptless docs style reference's):
  D1 (B4.1)  description is one sentence of 160 characters or fewer and doesn't repeat the title
             (the length limit applies under src/content/docs only, not to changelog months)
  H5 (B4.2)  sentences have 30 words or fewer outside tables and code
  H3 (B4.4)  each step in a Steps component starts with an imperative verb
  D8 (B4.8)  an H2 section opens by naming its subject, not with a pronoun
  H8 (A12)   lowercase bold, likely emphasis (hint only)

The other checkable style rules run in Vale (vale/Promptless/styles/PromptlessDocs,
all at error): ProductNames and PIGDefined, Positional, LinkText,
SecondPerson, Mode and RetiredNames. The house rule Direct.Length (error, 25
words) is the stricter sentence limit. manni meta validate covers the length
half of D1 with the promptless:docs:1.0 schema.
"""
import json
import re
import sys

import yaml

ERROR, HINT = 'error', 'hint'
RULES = {
    'D1': (ERROR, 'B4.1'), 'H5': (ERROR, 'B4.2'), 'H3': (ERROR, 'B4.4'),
    'D8': (ERROR, 'B4.8'), 'H8': (HINT, 'A12'),
}

# Words that can't open an imperative step. A step fails H3 when, after an
# optional "Optional." label and any leading location or condition phrases
# ("On the Slack card, under Permissions, ..."), its first word is one of these
# or a gerund. A blocklist keeps the check precise enough to block: a verb
# list missed real imperatives such as "Revoke" and "Change".
NOT_IMPERATIVE = {
    'the', 'a', 'an', 'this', 'that', 'these', 'those', 'your', 'you', "you'll",
    'it', 'its', "it's", 'promptless', 'there', 'we', 'our', 'each', 'every',
    'all', 'some', 'my', 'they', 'their', 'both', 'one', 'here', 'now',
    'is', 'are', 'was', 'will', 'can', 'should', 'must', 'may',
}
LEAD = re.compile(
    r'^(?:(?:in|on|under|from|if|when|to|after|before|for|at|once|inside|within|'
    r'next to|back in|beside|optionally|then|again|finally|still|while|with|'
    r'using|as|from the|by)\b[^,]{0,80},\s*)+', re.I)


def split_frontmatter(s):
    m = re.match(r'^---\n(.*?)\n---\n', s, re.S)
    if not m:
        return '', s, 0
    return m.group(1), s[m.end():], s[:m.end()].count('\n')


def strip_inline(t):
    t = re.sub(r'!\[[^\]]*\]\([^)]*\)', '', t)
    t = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', t)
    return re.sub(r'[*`_]', '', t).strip()


def blank_regions(body):
    """Blank code fences, MDX comments and import lines, keeping line numbers."""
    def blank(m):
        return re.sub(r'[^\n]', ' ', m.group(0))
    body = re.sub(r'^([ \t]*)(```|~~~).*?^[ \t]*\2[^\n]*$', blank, body, flags=re.S | re.M)
    body = re.sub(r'\{/\*.*?\*/\}', blank, body, flags=re.S)
    body = re.sub(r'^import .*$', blank, body, flags=re.M)
    return body


def prose_lines(body, offset):
    """(line number, text) for each prose line: not a table, heading, tag or aside."""
    out = []
    for i, l in enumerate(body.split('\n')):
        t = l.strip()
        if not t or t[0] in '|#<' or t.startswith(':::') or t.startswith('{'):
            continue
        t = re.sub(r'^(?:[-*+]|\d+[.)])\s+', '', t)
        out.append((offset + i + 1, t))
    return out


SENT_SPLIT = re.compile(r'(?<=[.!?])["”’)\]*_]*\s+(?=(?:["“(\[]|\*\*?|_)?(?:[A-Z]|`))')


def sentences(lines):
    """Split raw prose into sentences, then strip markup. Each inline code
    span counts as one word: B4.2 counts words outside code."""
    out = []
    for n, l in lines:
        for x in SENT_SPLIT.split(l):
            x = strip_inline(re.sub(r'`[^`]+`', 'CODE', x))
            if x:
                out.append((n, x))
    return out


def first_word_not_imperative(step):
    t = strip_inline(step)
    t = re.sub(r'^Optional[.:]\s*', '', t)
    t = LEAD.sub('', t)
    m = re.match(r"[A-Za-z][\w'’-]*", t)
    if not m:
        return None
    w = m.group(0).lower().replace('’', "'")
    if w in NOT_IMPERATIVE or (w.endswith('ing') and len(w) > 5):
        return m.group(0)
    return None


def check(root, rel):
    s = open(root.rstrip('/') + '/' + rel).read()
    fm, body, off = split_frontmatter(s)
    body = blank_regions(body)
    lines = prose_lines(body, off)
    sents = sentences(lines)
    out = []

    def add(rule, line, msg):
        out.append({'file': rel, 'line': line, 'rule': rule, 'level': RULES[rule][0],
                    'ref': RULES[rule][1], 'message': msg})

    def fm_line(key):
        for i, l in enumerate(fm.split('\n')):
            if l.startswith(key + ':'):
                return i + 2
        return 1

    try:
        meta = yaml.safe_load(fm) or {}
    except yaml.YAMLError:
        meta = {}
    title = str(meta.get('title') or '').strip()
    desc = ' '.join(str(meta.get('description') or '').split())
    if desc:
        # The 160-character limit is for docs pages only. Changelog months keep
        # one plain sentence with no length limit (ADR 0013).
        if len(desc) > 160 and rel.startswith('src/content/docs/'):
            add('D1', fm_line('description'), f'description is {len(desc)} characters. Keep it to 160 or fewer.')
        if len(re.findall(r'[.!?](?:\s|$)', desc)) > 1:
            add('D1', fm_line('description'), 'description is more than one sentence.')
        if desc.lower().rstrip('.') == title.lower():
            add('D1', fm_line('description'), 'description repeats the title.')

    for n, x in sents:
        words = len(x.split())
        if words > 30:
            add('H5', n, f'Sentence runs to {words} words. Keep it to 30 or fewer: "{x[:70]}..."')

    for blk in re.finditer(r'<Steps>(.*?)</Steps>', body, re.S):
        start = off + body[:blk.start()].count('\n') + 1
        for i, l in enumerate(blk.group(1).split('\n')):
            m = re.match(r'^\s*\d+\.\s+(.*)$', l)
            if not m:
                continue
            w = first_word_not_imperative(m.group(1))
            if w:
                add('H3', start + i, f'Step starts with "{w}", not an imperative verb: "{strip_inline(m.group(1))[:70]}"')

    for sec in re.finditer(r'^## +(.*)$', body, re.M):
        rest = body[sec.end():]
        nxt = re.search(r'^#{1,2} ', rest, re.M)
        rest = rest[:nxt.start()] if nxt else rest
        base = off + body[:sec.end()].count('\n') + 1
        first = sentences(prose_lines(rest, base - 1))[:1]
        if first and re.match(r'^(It|This|These|They|That|Those)\b', first[0][1]):
            add('D8', first[0][0], f'Section "{sec.group(1).strip()}" opens with a pronoun. Name the subject: "{first[0][1][:60]}"')

    for i, l in enumerate(body.split('\n')):
        for b in re.findall(r'(?<![-|]\s)\*\*([a-z][^*]{0,40})\*\*', l):
            add('H8', off + i + 1, f'Lowercase bold "{b}" may be emphasis. Bold is for UI labels, field names and defined terms.')
    return out, sum(len(x.split()) for _, x in sents), len(sents)


def main(argv):
    fmt, hints, pages = 'text', False, []
    it = iter(argv[1:])
    root = next(it)
    for a in it:
        if a == '--all':
            import glob
            import os
            base = root.rstrip('/') + '/'
            pages += sorted(os.path.relpath(f, base) for f in
                            glob.glob(base + 'src/content/docs/**/*.md*', recursive=True))
        elif a == '--format':
            fmt = next(it)
        elif a == '--hints':
            hints = True
        else:
            pages.append(a)
    findings, errors = [], 0
    for p in pages:
        res, words, n = check(root, p)
        res = [r for r in res if hints or r['level'] == ERROR]
        errors += sum(r['level'] == ERROR for r in res)
        findings += res
        if fmt == 'text':
            print(f'## {p}  ({words} words, {n} sentences)')
            for r in res:
                print(f"  {r['line']}: {r['level']} {r['rule']} ({r['ref']}) {r['message']}")
    if fmt == 'github':
        for r in findings:
            kind = 'error' if r['level'] == ERROR else 'notice'
            print(f"::{kind} file={r['file']},line={r['line']},title=style {r['rule']} ({r['ref']})::{r['message']}")
    elif fmt == 'json':
        print(json.dumps(findings, indent=1))
    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
