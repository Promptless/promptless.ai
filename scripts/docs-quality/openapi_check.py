"""Check the public API spec against the API reference rules.

Usage:
  python3 -I -B scripts/docs-quality/openapi_check.py public/openapi/api-triggers.yaml [--format text|json|github]

The API reference pages are generated from the spec by starlight-openapi, so
manni can't lint them, and the spec itself is generated from the product
repository (don't hand-edit it here). This check reports what the spec lacks.
It exits 1 when any rule fails. CI runs it as a report, not a gate: only the
product repository can fix the spec (ADR 0013).

  S1  Every operation has summary, description, operationId and tags.
  S2  An operation that takes a body has a request example. Every operation
      has a 2xx response example. An example counts at the media type
      (`example` or `examples`) or on the schema it references.
  S3  Every operation lists a 429 response. An operation that needs
      authentication lists a 401. Each response has a description.
  S4  The API overview: `info.description` states authentication, versioning
      and rate limits, and `servers` gives the base URL.

Each finding names the generated page it affects: the overview page for S4,
and /docs/for-docs/automate/api/operations/<operationid> for the rest.
"""
import json
import re
import sys

import yaml

spec_path = sys.argv[1]
fmt = sys.argv[sys.argv.index('--format') + 1] if '--format' in sys.argv else 'text'
spec = yaml.safe_load(open(spec_path))
schemas = (spec.get('components') or {}).get('schemas') or {}
findings = []
OVERVIEW = '/docs/for-docs/automate/api'


def resolve(s, depth=0):
    if isinstance(s, dict) and '$ref' in s and depth < 10:
        return resolve(schemas.get(s['$ref'].split('/')[-1], {}), depth + 1)
    return s or {}


def has_example(content):
    for media in (content or {}).values():
        if 'example' in media or 'examples' in media:
            return True
        s = resolve(media.get('schema'))
        if 'example' in s or 'examples' in s:
            return True
    return False


def add(page, rule, msg):
    findings.append({'page': page, 'rule': rule, 'message': msg})


operations = 0
global_security = spec.get('security')
for path, ops in (spec.get('paths') or {}).items():
    for method, op in ops.items():
        if method not in ('get', 'post', 'put', 'patch', 'delete'):
            continue
        operations += 1
        oid = op.get('operationId') or f'{method} {path}'
        page = f'/docs/for-docs/automate/api/operations/{oid.lower()}'
        name = f'{method.upper()} {path}'
        missing = [k for k in ('summary', 'description', 'operationId', 'tags') if not op.get(k)]
        if missing:
            add(page, 'S1', f'{name} has no {", ".join(missing)}.')
        body = op.get('requestBody')
        if body and not has_example(body.get('content')):
            add(page, 'S2', f'{name} takes a body but has no request example.')
        resp = op.get('responses') or {}
        ok = [k for k in resp if str(k).startswith('2')]
        if not any(has_example((resp[k] or {}).get('content')) for k in ok):
            add(page, 'S2', f'{name} has no 2xx response example.')
        if '429' not in map(str, resp):
            add(page, 'S3', f'{name} lists no 429 response.')
        sec = op.get('security', global_security)
        if sec and '401' not in map(str, resp):
            add(page, 'S3', f'{name} needs authentication but lists no 401 response.')
        for code, r in resp.items():
            if not (r or {}).get('description'):
                add(page, 'S3', f'{name} response {code} has no description.')

info = (spec.get('info') or {}).get('description') or ''
for word, label in ((r'auth', 'authentication'), (r'version', 'versioning'), (r'rate limit', 'rate limits')):
    if not re.search(word, info, re.I):
        add(OVERVIEW, 'S4', f'info.description doesn\'t state {label}.')
if not spec.get('servers'):
    add(OVERVIEW, 'S4', 'The spec gives no servers entry, so no base URL.')

pages = sorted({f['page'] for f in findings})
if fmt == 'json':
    print(json.dumps({'operations': operations, 'findings': findings}, indent=1))
elif fmt == 'github':
    for f in findings:
        print(f"::warning file={spec_path},line=1,title=openapi {f['rule']} ({f['page']})::{f['message']}")
    print(f'{len(findings)} findings on {len(pages)} pages, {operations} operations checked in {spec_path}')
else:
    print(f'{operations} operations checked in {spec_path}')
    for p in pages:
        print(p)
        for f in findings:
            if f['page'] == p:
                print(f"  {f['rule']} {f['message']}")
    print(f'{len(findings)} findings on {len(pages)} pages')
sys.exit(1 if findings else 0)
