#!/usr/bin/env python3
"""check_docs.py - check the documentation against the code (stdlib only).

Checks:
  1. paths    every relative file or directory path in backticks or Markdown links in README.md, DEPLOY.md and docs/*.md
              (not docs/kits) exists in the repo
  2. env      every env var named in docs/CONFIGURATION.md exists in the code, and every env var that app/*.mjs reads is named there
  3. mcp      the MCP tool names in docs/API-REFERENCE.md ("MCP tools" section) equal the registerTool names in app/mcp.mjs
  4. types    every video-type slug in app/video-types/*.json appears in docs/VIDEO-TYPES.md and README.md
  5. styles   the number of style .js files in engine/styles matches every "N styles" claim in README.md
  6. routes   every literal route in app/server.mjs is named in docs/API-REFERENCE.md
  7. tables   every table in app/db.mjs is in docs/ARCHITECTURE.md; "N tools" / "N tables" claims in the docs match the code

Usage: python3 scripts/check_docs.py [--only paths,env,mcp,types,styles,routes,tables]
Exit status: 0 when every check passes, 1 otherwise.
"""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# paths that are created at runtime or by a local setup, never in a fresh clone
IGNORE_PATH_PREFIXES = ('jobs/', '.venv/', '.venv-presenter/', 'node_modules/', 'work/', 'out/', 'audio/', 'content/', 'films/',
                        'assets/', 'src/', 'lesson/', 'render-segs/', '/tmp/', '~/')
# files in the gateway's repository, named by docs/API-KEYS.md
EXTERNAL_PATHS = set()
# made by the installer (deploy/local.env; deploy/goa-ca-bundle.pem, an internal CA's bundle, where one is needed) or at run time
IGNORE_PATHS = EXTERNAL_PATHS | {'deploy/local.env', 'deploy/goa-ca-bundle.pem', 'captions.vtt', '.venv', 'jobs', 'node_modules', 'state.json', '.env', '.sandbox-env'}
# where env vars may be read or set
CODE_GLOBS = ['app/*.mjs', 'app/**/*.mjs', 'pipeline/*.py', 'pipeline/*.mjs', 'presenter/academy/*.py', 'engine/*.py', 'engine/*.sh',
              'engine/*.mjs', 'engine/*.js', 'deploy/*.sh', 'scripts/*.py', 'scripts/*.sh', 'setup.sh', 'Dockerfile', 'Dockerfile.base',
              'Dockerfile.presenter']
ENV_STOP = {'GET', 'POST', 'PUT', 'DELETE', 'HEAD', 'JSON', 'URL', 'API', 'MCP', 'SSE', 'TLS', 'CPU', 'USD', 'ID', 'ETAG', 'HTTP', 'HTTPS',
            'TTS', 'AAC', 'CRF', 'PWA', 'SSO', 'IAM', 'GCS', 'GCP', 'MIT', 'OK'}
FILE_EXT = r'(?:md|mjs|js|json|py|sh|pem|txt|html|css|ya?ml|toml|lock|vtt|svg|png|jpg|mp4|csv)'


def read(p):
    try:
        return Path(p).read_text(encoding='utf-8')
    except (OSError, UnicodeDecodeError):
        return ''


def code_files():
    seen = set()
    for g in CODE_GLOBS:
        for f in ROOT.glob(g):
            if f.is_file() and 'node_modules' not in f.parts and f not in seen:
                seen.add(f)
                yield f


def strip_fenced(md):
    return re.sub(r'```.*?```', '', md, flags=re.S)


# ---------- 1. paths ----------
def doc_files():
    out = [ROOT / 'README.md', ROOT / 'DEPLOY.md']
    out += sorted((ROOT / 'docs').glob('*.md'))
    return [f for f in out if f.exists()]


def path_candidates(md):
    md = strip_fenced(md)
    for m in re.finditer(r'(?<!`)`([^`\n]+)`(?!`)', md):
        yield 'code', m.group(1).strip()
    for m in re.finditer(r'(?<!!)\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)', md):
        yield 'link', m.group(1).strip()
    for m in re.finditer(r'!\[[^\]]*\]\(([^)\s]+)\)', md):
        yield 'link', m.group(1).strip()


def looks_like_path(tok, top):
    if not tok or ' ' in tok or re.search(r'[<>$*{}?|=,;()\[\]\'"]', tok):
        return False
    if re.match(r'^[a-z][a-z0-9+.-]*://', tok) or tok.startswith(('mailto:', '#', '/', '~', '-', '@')):
        return False
    if tok.startswith(('./', '../')):
        return True
    first = tok.split('/')[0]
    if '/' in tok:
        return first in top
    return bool(re.fullmatch(r'[\w.-]+\.' + FILE_EXT, tok))


def check_paths(report):
    top = {p.name for p in ROOT.iterdir()}
    basenames = None
    bad = []
    for doc in doc_files():
        for kind, tok in path_candidates(read(doc)):
            t = tok.split('#')[0]
            t = re.sub(r':\d+(-\d+)?$', '', t)        # file:line
            if not t or (kind == 'code' and not looks_like_path(t, top)):
                continue
            if kind == 'link' and (re.match(r'^[a-z][a-z0-9+.-]*:', t) or t.startswith('/') or re.search(r'[<>$*{}]', t)):
                continue
            n = t.lstrip('./') if not t.startswith('../') else t
            if n.rstrip('/') in IGNORE_PATHS or any(n.startswith(x) for x in IGNORE_PATH_PREFIXES):
                continue
            cands = [doc.parent / t, ROOT / t]
            if any(c.exists() for c in cands):
                continue
            if kind == 'code' and '/' not in t:       # a bare file name: anywhere in the repo will do
                if basenames is None:
                    basenames = {f.name for f in ROOT.rglob('*') if 'node_modules' not in f.parts and '.git' not in f.parts}
                if t in basenames:
                    continue
            bad.append(f'{doc.relative_to(ROOT)}: {kind} path does not exist: {tok}')
    report('paths', bad)


# ---------- 2. env ----------
def env_read_by_app():
    names = {}
    for f in sorted((ROOT / 'app').glob('*.mjs')):
        s = read(f)
        found = set(re.findall(r'process\.env\.([A-Z][A-Z0-9_]+)', s))
        found |= set(re.findall(r'process\.env\[\s*[\'"]([A-Z][A-Z0-9_]+)[\'"]\s*\]', s))
        found |= set(re.findall(r'numEnv\(\s*[\'"]([A-Z][A-Z0-9_]+)[\'"]', s))
        if re.search(r'\bE\s*=\s*process\.env\b', s):
            found |= set(re.findall(r'\bE\.([A-Z][A-Z0-9_]+)', s))
        for n in found:
            names.setdefault(n, f.relative_to(ROOT).as_posix())
    return names


def check_env(report):
    doc = ROOT / 'docs' / 'CONFIGURATION.md'
    if not doc.exists():
        return report('env', ['docs/CONFIGURATION.md is missing'])
    md = strip_fenced(read(doc))
    named = set()
    for m in re.finditer(r'`([^`\n]+)`', md):
        for part in re.split(r'[\s,]+', m.group(1)):
            part = part.split('=')[0]
            if re.fullmatch(r'[A-Z][A-Z0-9_]{2,}', part) and part not in ENV_STOP:
                named.add(part)
    code = '\n'.join(read(f) for f in code_files())
    bad = [f'docs/CONFIGURATION.md names {n}, which no code reads or sets' for n in sorted(named) if not re.search(r'\b' + re.escape(n) + r'\b', code)]
    for n, f in sorted(env_read_by_app().items()):
        if n not in named:
            bad.append(f'{f} reads {n}, which docs/CONFIGURATION.md does not name')
    report('env', bad)


# ---------- 3. mcp ----------
def check_mcp(report):
    code_tools = set(re.findall(r'registerTool\(\s*[\'"]([a-z_]+)[\'"]', read(ROOT / 'app' / 'mcp.mjs')))
    doc = ROOT / 'docs' / 'API-REFERENCE.md'
    if not doc.exists():
        return report('mcp', ['docs/API-REFERENCE.md is missing'])
    md = read(doc)
    m = re.search(r'^(#+)\s+MCP tools\s*$', md, flags=re.M)
    if not m:
        return report('mcp', ['docs/API-REFERENCE.md has no "MCP tools" section'])
    level = len(m.group(1))
    rest = md[m.end():]
    nxt = re.search(r'^#{1,%d}\s' % level, rest, flags=re.M)
    section = rest[:nxt.start()] if nxt else rest
    doc_tools = set(re.findall(r'^\|\s*`([a-z_]+)`\s*\|', section, flags=re.M))
    bad = [f'app/mcp.mjs registers {t}, missing from docs/API-REFERENCE.md' for t in sorted(code_tools - doc_tools)]
    bad += [f'docs/API-REFERENCE.md lists {t}, which app/mcp.mjs does not register' for t in sorted(doc_tools - code_tools)]
    if not code_tools:
        bad.append('no registerTool calls found in app/mcp.mjs')
    report('mcp', bad, f'{len(code_tools)} tools in code, {len(doc_tools)} in docs')


# ---------- 4. video types ----------
def check_types(report):
    slugs = []
    for f in sorted((ROOT / 'app' / 'video-types').glob('*.json')):
        try:
            d = json.loads(read(f))
        except ValueError:
            continue
        if isinstance(d, dict) and d.get('slug'):
            slugs.append(d['slug'])
    bad = []
    for docname in ('docs/VIDEO-TYPES.md', 'README.md'):
        text = read(ROOT / docname)
        if not text:
            bad.append(f'{docname} is missing')
            continue
        for s in slugs:
            if not re.search(r'(?<![\w-])' + re.escape(s) + r'(?![\w-])', text):
                bad.append(f'{docname} does not mention video type {s}')
    report('types', bad, f'{len(slugs)} video types')


# ---------- 5. styles ----------
def check_styles(report):
    n = len(list((ROOT / 'engine' / 'styles').glob('*.js')))
    readme = read(ROOT / 'README.md')
    bad = []
    for i, line in enumerate(readme.splitlines(), 1):
        for m in re.finditer(r'\b(\d+)\s+(?:visual\s+|film\s+|built-in\s+)?styles\b', line):
            if int(m.group(1)) != n:
                bad.append(f'README.md:{i}: claims "{m.group(0)}", engine/styles has {n} .js files')
    report('styles', bad, f'{n} style files')


# ---------- 6. routes ----------
def check_routes(report):
    """every literal path the server matches (p === '/...') is named in docs/API-REFERENCE.md"""
    code = read(ROOT / 'app' / 'server.mjs')
    lit = set(re.findall(r"\bp === '(/[^']*)'", code))
    md = read(ROOT / 'docs' / 'API-REFERENCE.md')
    # the docs write /api/... routes once; the server also answers them under /api/v1/...
    alias = lambda r: r.replace('/api/v1/', '/api/', 1)
    named = lambda r: re.search(r'`(?:GET |POST )?' + re.escape(r.rstrip('/')) + r'[`?\s]', md)
    bad = [f'app/server.mjs serves {r}, missing from docs/API-REFERENCE.md' for r in sorted(lit)
           if r.rstrip('/') and not named(r) and not named(alias(r))]
    report('routes', bad, f'{len(lit)} literal routes')


# ---------- 7. tables and counts ----------
COUNT_CLAIMS = [(r'(\d+) (?:MCP )?tools', 'tools'), (r'(\d+) tables', 'tables')]


def check_tables(report):
    tables = set(re.findall(r'create table if not exists (\w+)', read(ROOT / 'app' / 'db.mjs'), flags=re.I))
    tools = set(re.findall(r'registerTool\(\s*[\'"]([a-z_]+)[\'"]', read(ROOT / 'app' / 'mcp.mjs')))
    want = {'tables': len(tables), 'tools': len(tools)}
    bad = [f'docs/ARCHITECTURE.md does not name table {t}' for t in sorted(tables) if f'`{t}`' not in read(ROOT / 'docs' / 'ARCHITECTURE.md')]
    for f in doc_files():
        rel = f.relative_to(ROOT)
        dated = False   # a section whose heading carries a date is a record of that day, not a claim about today
        for i, line in enumerate(read(f).splitlines(), 1):
            if line.startswith('#'):
                dated = bool(re.search(r'20\d\d-\d\d', line))
            if dated:
                continue
            for rx, what in COUNT_CLAIMS:
                for m in re.finditer(rx, line):
                    if int(m.group(1)) != want[what] and not re.search(r'\b(was|were|used to|first|old|earlier|before)\b|20\d\d-\d\d', line):
                        bad.append(f'{rel}:{i}: says "{m.group(0)}", the code has {want[what]} {what}')
    report('tables', bad, f'{len(tables)} tables, {len(tools)} tools')


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument('--only', default='paths,env,mcp,types,styles,routes,tables')
    a = ap.parse_args()
    results = []

    def report(name, problems, note=''):
        results.append((name, problems, note))

    checks = {'paths': check_paths, 'env': check_env, 'mcp': check_mcp, 'types': check_types, 'styles': check_styles, 'routes': check_routes, 'tables': check_tables}
    for name in [x.strip() for x in a.only.split(',') if x.strip()]:
        checks[name](report)
    failed = 0
    for name, problems, note in results:
        status = 'ok' if not problems else f'FAIL ({len(problems)})'
        print(f'[{status}] {name}' + (f' - {note}' if note else ''))
        for p in problems:
            print(f'    {p}')
        failed += bool(problems)
    print(f'\n{len(results) - failed} of {len(results)} checks passed')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
