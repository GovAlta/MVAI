#!/usr/bin/env python3
"""check_install.py - check docs/INSTALL-GOA.md and deploy/*.sh against gcloud and, optionally, the live deployment.

Checks:
  1. flags  every `gcloud ...` command in the guide's bash blocks and in deploy/*.sh names a real command, and every --flag it
            passes is one that command accepts (from `gcloud <command> --help`; nothing is run)
  2. syntax every bash block in the guide and CONTRIBUTING.md parses with `bash -n` (<placeholders> filled in)
  3. dry    (with --dry) every guide block, run in a scratch copy against stand-in gcloud/docker/curl/git: with a filled-in
            deploy/local.env all gcloud calls act on its PROJECT and no typed secret reaches a command line; without settings, or
            with placeholders left in, no block calls anything; section 5 deploys nothing without the database address
  4. live   (with --live) the settings the guide and the scripts give the web service, mv-worker, mv-render and mv-presenter are the
            ones the live deployment has, and the runtime account holds the roles section 2 grants. Read-only describe calls;
            environment values are never printed, only their names.

Usage: python3 scripts/check_install.py [--dry] [--live]       (the live check uses deploy/env.sh's settings, or PROJECT / REGION / SERVICE)
Exit status: 0 when every check passes, 1 otherwise.
"""
import argparse
import json
import os
import re
import shlex
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GUIDE = ROOT / 'docs' / 'INSTALL-GOA.md'
# accepted by gcloud but missing from its --help (gcloud 594: parse-tested against a nonexistent project, which fails on permission, not on the flag)
HIDDEN_FLAGS = {('run jobs deploy', '--execution-environment')}
GLOBAL_FLAGS = {'--project', '--region', '--account', '--quiet', '--format', '--verbosity', '--impersonate-service-account', '--help',
                '--configuration', '--flatten', '--log-http', '--billing-project', '--access-token-file', '--trace-token', '--filter',
                '--limit', '--sort-by', '--page-size', '--uri', '--user-output-enabled'}


def commands_in(text):
    """gcloud commands in bash text: continuation lines joined, $(...) bodies included"""
    text = re.sub(r'\\\n\s*', ' ', text)
    out = []
    for line in text.splitlines():
        line = re.sub(r'(^|\s)#.*$', '', line)
        for m in re.finditer(r'(?:^|[\s;&|(`$])gcloud\s+([^;&|)`]*)', line):
            out.append('gcloud ' + m.group(1).strip())
    return out


def guide_commands():
    md = GUIDE.read_text(encoding='utf-8')
    return [(f'docs/INSTALL-GOA.md', c) for block in re.findall(r'```bash\n(.*?)```', md, flags=re.S) for c in commands_in(block)]


def script_commands():
    return [(f'deploy/{p.name}', c) for p in sorted((ROOT / 'deploy').glob('*.sh')) for c in commands_in(p.read_text(encoding='utf-8'))]


@lru_cache(maxsize=None)
def help_for(path):
    """the flags a gcloud command accepts, or None when it is not a command (a group, or unknown)"""
    r = subprocess.run(['gcloud', *path, '--help'], capture_output=True, text=True, env={**os.environ, 'PAGER': 'cat', 'TERM': 'dumb'})
    if r.returncode != 0:
        return None
    t = re.sub(r'\x1b\[[0-9;]*m', '', r.stdout)
    if 'FLAGS' not in t and 'GLOBAL FLAGS' not in t:
        return None
    flags = set(re.findall(r'--(?:\[no-\])?([a-z][a-z0-9-]*)', t))
    return {f'--{f}' for f in flags} | {f'--no-{f}' for f in flags}


def split(cmd):
    cmd = re.sub(r'\$\{[A-Z_]+:\+([^}]*)\}', r'\1', cmd)
    try:
        toks = shlex.split(cmd, posix=True)
    except ValueError:
        toks = cmd.split()
    words, flags = [], []
    for t in toks[1:]:
        if t.startswith('--'):
            flags.append(t.split('=', 1)[0])
        elif not flags and re.fullmatch(r'[a-z][a-z0-9-]*', t):
            words.append(t)
    return words, flags


def check_flags(report):
    bad, n = [], 0
    for where, cmd in guide_commands() + script_commands():
        words, flags = split(cmd)
        # the command is the longest word prefix gcloud knows as a command; the rest are positional arguments
        known = None
        for k in range(len(words), 0, -1):
            known = help_for(tuple(words[:k]))
            if known is not None:
                path = words[:k]
                break
        if known is None:
            bad.append(f'{where}: not a gcloud command: {cmd[:90]}')
            continue
        n += 1
        for f in flags:
            if f not in known and f not in GLOBAL_FLAGS and (' '.join(path), f) not in HIDDEN_FLAGS:
                bad.append(f'{where}: gcloud {" ".join(path)} has no flag {f}')
    report('flags', bad, f'{n} gcloud commands')


# ---------- syntax ----------
def check_syntax(report):
    """every bash block in the guide and in CONTRIBUTING.md parses (bash -n), with <placeholders> filled in"""
    bad, n = [], 0
    for doc in (GUIDE, ROOT / 'CONTRIBUTING.md'):
        for i, block in enumerate(re.findall(r'```bash\n(.*?)```', doc.read_text(encoding='utf-8'), flags=re.S), 1):
            n += 1
            r = subprocess.run(['bash', '-n'], input=re.sub(r'<[^<>\n]+>', 'PLACEHOLDER', block), text=True, capture_output=True)
            if r.returncode:
                bad.append(f'{doc.relative_to(ROOT)} bash block {i}: {r.stderr.strip().splitlines()[0][:160]}')
    report('syntax', bad, f'{n} bash blocks')


# ---------- dry run ----------
STUB_GCLOUD = r"""#!/usr/bin/env python3
# a stand-in gcloud: logs every call with the project it would act on, and remembers what it created, so a re-run sees
# "already exists" and a describe of something never made fails, as with the real gcloud
import json, os, re, sys
a = sys.argv[1:]
proj = next((x.split('=', 1)[1] for x in a if x.startswith('--project=')), None) or (a[a.index('--project') + 1] if '--project' in a else None)
proj = proj or os.environ.get('CLOUDSDK_CORE_PROJECT') or 'DEFAULT'
open(os.environ['DRY_LOG'], 'a').write(json.dumps({'tool': 'gcloud', 'project': proj, 'argv': a}) + '\n')
j = ' '.join(a)
if os.environ.get('DRY_FAIL') and re.search(os.environ['DRY_FAIL'], 'gcloud ' + j): sys.exit(1)
st = os.environ['DRY_STATE']; state = set(json.load(open(st))) if os.path.exists(st) else set()
words = [x for x in a if not x.startswith('-')]
VERBS = ('create', 'connect', 'deploy', 'describe', 'list', 'delete')
v = next((w for w in words if w in VERBS), None)
group = ' '.join(words[:words.index(v)]) if v else ''
group = {'run': 'run services'}.get(group, group)
rest = words[words.index(v) + 1:] if v else []
ranges = next((a[k + 1] for k, x in enumerate(a) if x == '--ranges'), '')
name = (ranges if group == 'services vpc-peerings' else rest[0] if rest else '').split('@')[0]
key = f'{group}|{name}'
def save(): json.dump(sorted(state), open(st, 'w'))
if v in ('create', 'connect'):
    if key in state: print(f'ERROR: ALREADY_EXISTS: {key}', file=sys.stderr); sys.exit(1)
    state.add(key); save(); print('Done.'); sys.exit(0)
if v == 'deploy': state.add(key); save(); print('Done.'); sys.exit(0)
if v == 'describe' and key not in state: print(f'ERROR: NOT_FOUND: {key}', file=sys.stderr); sys.exit(1)
if v == 'list' and group == 'services vpc-peerings': print(' '.join(k.split('|')[1] for k in state if k.startswith('services vpc-peerings|')))
elif v == 'list' and group in ('run services', 'run jobs'):   # a filter on one name is applied; any other filter lists them all
    flt = next((a[k + 1] for k, x in enumerate(a) if x == '--filter'), '')
    one = re.fullmatch(r'metadata\.name=([\w-]+)', flt)
    names = [n for n in (k.split('|')[1] for k in state if k.startswith(group + '|')) if not one or n == one.group(1)]
    if 'json' in a:   # with each one's setting names: a state entry "env|<name>|<setting>"
        print(json.dumps([{'metadata': {'name': n, 'labels': {}}, 'spec': {'template': {'spec': {'containers': [{'env': [
            {'name': k.split('|')[2], 'value': 'x'} for k in state if k.startswith(f'env|{n}|')]}]}}}} for n in names]))
    else: print('\n'.join(names))
elif v == 'list' and group == 'services' and '--enabled' in a: print('run.googleapis.com')
elif v == 'list' and group == 'sql users': print('\n'.join(k.split('|')[1] for k in state if k.startswith('sql users|')))
elif 'get-value project' in j: print(proj)
elif 'get-value account' in j: print('installer@example.org')
elif 'print-access-token' in j or 'print-identity-token' in j: print('stub-token')
elif 'describe' in j and 'json' in j: print(json.dumps({'spec': {'template': {'spec': {'containers': [{'image': 'stub', 'env': []}]}}}}))
elif 'status.url' in j: print('https://stub.run.app')
elif 'ipAddresses' in j: print('10.1.2.3')
elif 'containers[0].image' in j: print('stub-image')
elif 'logs read' in j: print('' if os.environ.get('DRY_NOLOGS') else '{"event":"work_started"}')
elif any(w in a for w in ('update', 'add-iam-policy-binding')): print('Done.')
"""
STUB_LOG = r"""#!/usr/bin/env python3
import json, os, re, sys
open(os.environ['DRY_LOG'], 'a').write(json.dumps({'tool': os.path.basename(sys.argv[0]), 'argv': sys.argv[1:]}) + '\n')
name = os.path.basename(sys.argv[0]); j = ' '.join(sys.argv)
if os.environ.get('DRY_FAIL') and re.search(os.environ['DRY_FAIL'], name + ' ' + ' '.join(sys.argv[1:])): sys.exit(1)
if name == 'git': print('abc1234')
elif name == 'curl':
    if '/instances/mvai-pg/users' in j:   # the database user made through the Cloud SQL API
        st = os.environ['DRY_STATE']; state = set(json.load(open(st))) if os.path.exists(st) else set()
        state.add('sql users|mvai'); json.dump(sorted(state), open(st, 'w')); sys.stdin.read(); print('{}')
    elif '-w' in sys.argv and '-o' in sys.argv and sys.argv[sys.argv.index('-o') + 1] != '/dev/null':
        code = os.environ.get('DRY_CODE', '201')   # the body to the file, the HTTP code to stdout
        open(sys.argv[sys.argv.index('-o') + 1], 'w').write(json.dumps({'key': 'mvk_stubstubstub'} if code == '201' else {'error': 'no'}))
        print(code)
    elif '-w' in sys.argv: print('200')
    elif j.rstrip().endswith('/api/v1/video-types'): print(json.dumps([{'slug': 'x'}] * 11))
    elif '/mcp' in j: print('data: ' + json.dumps({'result': {'tools': [{'name': 't'}] * 28}}))
    else: print(json.dumps({'key': 'mvk_stubstubstub', 'job_id': 'stub', 'url': 'https://stub/share/t', 'token': 't', 'all_renders_done': True, 'status': 'ready'}))
elif name == 'docker' and sys.argv[1:3] == ['image', 'inspect']: sys.exit(1)
"""
FILLED = {'PROJECT': 'example-proj', 'ADMINS': 'admin@example.org', 'ENT_TOOLS_URL': 'https://ent-tools.example.org', 'BILLING_ACCOUNT': '000000-000000-000000'}
GATEWAY = (('GATEWAY_SA', 'gw@example-proj.iam.gserviceaccount.com'), ('APP_URL', 'https://mvai.example.org'),
           ('GATEWAY_DOMAIN', 'example.org'), ('GATEWAY_PRINCIPALS', 'gw@example-proj.iam.gserviceaccount.com;123456789'))


def guide_blocks():
    md = GUIDE.read_text(encoding='utf-8')
    # the install's blocks in order; a block marked "# recovery:" is for one failure only and is not part of the normal path
    return [b for b in re.findall(r'```bash\n(.*?)```', md, flags=re.S) if 'source deploy/env.sh' in b and '# recovery:' not in b]


def dry_run(local_env, blocks, passes=1, extra=None, between='', seed=()):
    """run the blocks (passes times, in order) in one scratch copy of deploy/ and examples/ with stand-in gcloud, docker, curl and
    git that share one state; return [(pass, block, exit code, calls, last error line)]"""
    import shutil, tempfile
    tmp = Path(tempfile.mkdtemp(prefix='mvai-dry-'))
    try:
        for d in ('deploy', 'examples'):
            shutil.copytree(ROOT / d, tmp / 'repo' / d, ignore=shutil.ignore_patterns('local.env'))
        for f in ('Dockerfile', 'Dockerfile.base', 'Dockerfile.presenter'):
            shutil.copy(ROOT / f, tmp / 'repo' / f)
        if local_env is not None:
            (tmp / 'repo' / 'deploy' / 'local.env').write_text(local_env)
        (tmp / 'bin').mkdir(); (tmp / 'home').mkdir()
        for name, body in (('gcloud', STUB_GCLOUD), ('docker', STUB_LOG), ('curl', STUB_LOG), ('git', STUB_LOG)):
            (tmp / 'bin' / name).write_text(body); (tmp / 'bin' / name).chmod(0o755)
        log = tmp / 'calls.jsonl'
        json.dump(sorted(seed), open(tmp / 'state.json', 'w'))   # what already exists (seed: an installed service)
        keep = {k: v for k, v in os.environ.items() if k in ('PATH', 'LANG', 'TERM')}
        env = {**keep, 'PATH': f'{tmp / "bin"}:{os.environ["PATH"]}', 'HOME': str(tmp / 'home'), 'DRY_LOG': str(log),
               'DRY_STATE': str(tmp / 'state.json'), **(extra or {})}
        out = []
        for ps in range(1, passes + 1):
            if ps > 1 and between:   # what a person might do between two runs
                subprocess.run(['bash', '-c', between], cwd=tmp / 'repo', env=env, check=True)
            for i, b in enumerate(blocks, 1):
                n0 = len(log.read_text().splitlines()) if log.exists() else 0
                r = subprocess.run(['bash', '-c', b], cwd=tmp / 'repo', env=env, text=True, input='dry-run-secret-value\n' * 20,
                                   capture_output=True)
                calls = [json.loads(l) for l in (log.read_text().splitlines() if log.exists() else [])][n0:]
                out.append((ps, i, r.returncode, calls, r.stderr.strip().splitlines()[-1:] if r.returncode else []))
        return out
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


LIVE = ('run services|mvai', 'run services|mv-worker', 'run jobs|mv-render')   # an installed service (SERVICE in the example)


def is_first_deploy(b):
    return 'run deploy "$SERVICE"' in b


def check_dry(report):
    bad = []
    example = (ROOT / 'deploy' / 'local.env.example').read_text(encoding='utf-8')
    filled = re.sub(r'^([A-Z_]+)="<[^>\n]*>"', lambda m: f'{m.group(1)}={FILLED.get(m.group(1), "x")}', example, flags=re.M)
    for k, v in GATEWAY:
        filled = re.sub(rf'^{k}=.*$', f'{k}="{v}"', filled, flags=re.M)
    blocks = guide_blocks()
    md = GUIDE.read_text(encoding='utf-8')
    # every input comes from deploy/local.env: no <placeholder> inside a block, and no gcloud command outside one
    for i, b in enumerate(blocks, 1):
        for ph in re.findall(r'<[^<>\n]+>', b):
            bad.append(f'block {i} has a placeholder {ph}: put the value in deploy/local.env')
    prose = re.sub(r'```.*?```', '', md, flags=re.S)
    for cmd in re.findall(r'`(gcloud [^`]+)`', prose):
        bad.append(f'a gcloud command outside a block (no settings, no project pin): {cmd[:80]}')
    # the typed secret, the token and the whole key (its 12-character prefix is public: it names the key in a revoke)
    secret_args = lambda c: any(x for x in c['argv'] if 'dry-run-secret-value' in x or 'stub-token' in x or 'mvk_stubstubstub' in x)
    # A + F: a filled-in deploy/local.env, the whole guide run twice in order. First pass: every block succeeds, on example-proj
    # only, with no typed secret, token or key on any command line. Second pass: every block succeeds again except the first deploy,
    # which stops without deploying (a full deploy would undo section 9)
    ncalls, deploys = 0, 0
    first_deploy = next(i for i, b in enumerate(blocks, 1) if is_first_deploy(b))
    # (before the second pass the password file is made again, as someone re-running section 5 would)
    for ps, i, rc, calls, err in dry_run(filled, blocks, passes=2, between='(umask 077; echo again > ~/.mvai-example-proj-db-pass)'):
        ncalls += len(calls) if ps == 1 else 0
        first = is_first_deploy(blocks[i - 1])
        deploys += sum(1 for c in calls if c['tool'] == 'gcloud' and c['argv'][:3] == ['run', 'deploy', 'mvai'])   # SERVICE in the example
        if ps == 1 and rc: bad.append(f'with settings, block {i} failed: {" ".join(err)[:150]}')
        guarded = i <= first_deploy   # sections 1 to 5's first block: a new install only
        if ps == 2 and rc and not guarded: bad.append(f'run again, block {i} failed: {" ".join(err)[:150]}')
        if ps == 2 and guarded and not rc: bad.append(f'run again on the finished install, block {i} did not stop')
        if ps == 2 and guarded and any(not (c['tool'] == 'gcloud' and ('describe' in c['argv'] or 'list' in c['argv'])) for c in calls):
            bad.append(f'run again on the finished install, block {i} did more than look: {calls[-1]["tool"]} {" ".join(calls[-1]["argv"][:4])}')
        for c in calls:
            if c['tool'] == 'gcloud' and c['project'] != 'example-proj':
                bad.append(f'block {i}: gcloud {" ".join(c["argv"][:4])} acts on {c["project"]}')
            if c['tool'] == 'curl' and any(x.startswith('https://stub/share') for x in c['argv']):
                bad.append(f'block {i}: curl opens the share link at its own address (the token header would go there)')
            if secret_args(c):
                bad.append(f'block {i}: a secret, token or key is on the command line of {c["tool"]} {" ".join(c["argv"][:3])}')
    if deploys != 1: bad.append(f'the web service was fully deployed {deploys} times in two passes (expected once)')
    # B: no deploy/local.env, and C: placeholders left in: no block calls anything
    for label, env_text in (('without settings', None), ('with unfilled placeholders', example)):
        for ps, i, rc, calls, err in dry_run(env_text, blocks):
            if calls: bad.append(f'{label}, block {i} still ran {calls[0]["tool"]} {" ".join(calls[0]["argv"][:4])}')
            if not rc: bad.append(f'{label}, block {i} exited 0')
    # D: section 5 without the database address: nothing deployed
    no_db = re.sub(r'^DBIP=.*$', 'DBIP=', filled, flags=re.M)
    for ps, i, rc, calls, err in dry_run(no_db, [b for b in blocks if is_first_deploy(b)]):
        if any(c['tool'] == 'gcloud' and 'deploy' in c['argv'] for c in calls) or not rc:
            bad.append('section 5 deploys (or succeeds) without DBIP')
    # E: the gateway section before its values are known: nothing changes
    no_gw = filled
    for k, _ in GATEWAY:
        no_gw = re.sub(rf'^{k}=.*$', f'{k}=""', no_gw, flags=re.M)
    for ps, i, rc, calls, err in dry_run(no_gw, [b for b in blocks if '${GATEWAY_' in b]):
        if calls or not rc: bad.append(f'section 9 block {i} runs without its gateway values')
    # G: the image build fails: section 4 stops, pushes nothing and records no tag
    s4 = [b for b in blocks if 'docker build' in b]
    for ps, i, rc, calls, err in dry_run(filled, s4, extra={'DRY_FAIL': r'^docker build --build-arg'}):
        if not rc or any(c['tool'] == 'docker' and c['argv'][:1] == ['push'] for c in calls):
            bad.append('section 4 goes on (or pushes) after a failed image build')
    # H: the first block of section 8 run twice: the second run makes no new key
    s8 = [b for b in blocks if '"name":"install-check"' in b]
    for ps, i, rc, calls, err in dry_run(filled, s8, passes=2, seed=LIVE):
        if ps == 1 and rc: bad.append(f'section 8 on an installed service failed: {" ".join(err)[:120]}')
        if ps == 2 and (not rc or any(c['tool'] == 'curl' and any('/api/v1/keys' in x for x in c['argv']) for c in calls)):
            bad.append('section 8 run twice makes a second key (the first one would stay valid)')
    # I: the recovery block after a finished install (its password file is gone by design): the live database user is kept
    md_blocks = re.findall(r'```bash\n(.*?)```', md, flags=re.S)
    recovery = [b for b in md_blocks if '# recovery:' in b]
    if not recovery: bad.append('no recovery block found')
    deletes = lambda calls: any(c['tool'] == 'gcloud' and 'delete' in c['argv'] for c in calls)
    for k, rb in enumerate(recovery, 1):
        r = dry_run(filled, blocks + [rb])
        if r[-1][2] == 0 or deletes(r[-1][3]): bad.append(f'recovery block {k}, run on a finished install, deletes something (or exits 0)')
    # I2: someone else's half-made service (no mv-worker yet, no password file here): no recovery block deletes it
    for k, rb in enumerate(recovery, 1):
        r = dry_run(filled, [rb], seed=('run services|mvai',))
        if r[-1][2] == 0 or deletes(r[-1][3]): bad.append(f'recovery block {k} deletes a half-made service that is not yours')
    # P: the lookup that tells whether MVAI runs fails (no permission, expired sign-in): nothing is deployed, created or deleted
    first_blocks = blocks[:first_deploy]
    for ps, i, rc, calls, err in dry_run(filled, first_blocks + recovery, seed=LIVE, extra={'DRY_FAIL': r'^gcloud run services list'}):
        if not rc or deletes(calls) or any(c['tool'] == 'gcloud' and any(v in c['argv'] for v in ('create', 'deploy', 'link', 'enable')) for c in calls):
            bad.append(f'when the install lookup fails, block {i} goes on')
    # Q: deploy/local.env names another region than the live install's: still found, nothing changes
    other = re.sub(r'^REGION=.*$', 'REGION=us-central1', filled, flags=re.M).replace('northamerica-northeast1-docker', 'us-central1-docker')
    for ps, i, rc, calls, err in dry_run(other, first_blocks + recovery, seed=LIVE):
        if not rc or deletes(calls) or any(c['tool'] == 'gcloud' and any(v in c['argv'] for v in ('create', 'deploy')) for c in calls):
            bad.append(f'with another region than the live install, block {i} goes on')
    # R: the database user lookup fails: no password file is left that might not match the user
    s1db = [b for b in blocks if 'sql users list' in b]
    r = dry_run(filled, s1db + ['test ! -e ~/.mvai-example-proj-db-pass'], extra={'DRY_FAIL': r'^gcloud sql users list'})
    if r[0][2] == 0 or r[1][2]: bad.append('a failed database user lookup leaves a password file (or the block goes on)')
    # S: section 5's second block on a finished install (no password file): it changes nothing
    s5b = [b for b in blocks if 'MV_DIRECT_URL=$URL' in b]
    for ps, i, rc, calls, err in dry_run(filled, s5b, seed=LIVE):
        if not rc or any('update' in c['argv'] or 'add-iam-policy-binding' in c['argv'] for c in calls):
            bad.append('section 5\'s second block changes a finished install')
    # T: ENT_TOOLS_URL without https://, and AR in another project: nothing is deployed or pushed
    for label, txt in (('ENT_TOOLS_URL without https', re.sub(r'^ENT_TOOLS_URL=.*$', 'ENT_TOOLS_URL=ent-tools.example.org', filled, flags=re.M)),
                       ('AR in another project', re.sub(r'^AR=.*$', 'AR=northamerica-northeast1-docker.pkg.dev/other-proj/mvai', filled, flags=re.M))):
        mkpass = '(umask 077; echo x > ~/.mvai-example-proj-db-pass)'   # so section 5 gets as far as the value checks
        txt = re.sub(r'^DBIP=.*$', 'DBIP=10.1.2.3', re.sub(r'^TAG=.*$', 'TAG=abc1234', txt, flags=re.M), flags=re.M)
        for ps, i, rc, calls, err in dry_run(txt, [mkpass, blocks[first_deploy - 1]]):
            if i > 1 and not rc: bad.append(f'with {label}, block {i} exits 0')
            if any(c['tool'] in ('gcloud', 'docker') and any(v in c['argv'] for v in ('deploy', 'push')) for c in calls):
                bad.append(f'with {label}, block {i} deploys or pushes')
    # U: republish.sh when the presenter image fails to build: no service or job is rolled out (they stay in step)
    for ps, i, rc, calls, err in dry_run(filled, [b for b in blocks if 'deploy/republish.sh' in b and 'not_installed' not in b],
                                         seed=LIVE + ('run jobs|mv-presenter',), extra={'DRY_FAIL': r'^docker build .*Dockerfile.presenter'}):
        if not rc or any(c['tool'] == 'gcloud' and 'update' in c['argv'] for c in calls):
            bad.append('republish.sh rolls out after the presenter image failed to build')
    # J: section 8 when making the key is refused (after section 9): it stops, and leaves no key file behind
    s8last = [b for b in blocks if 'the person revokes it' in b]
    for ps, i, rc, calls, err in dry_run(filled, s8 + s8last + s8, extra={'DRY_CODE': '401'}, seed=LIVE):
        if i == 1 and not rc: bad.append('section 8 goes on after the key was refused')
        if i == 2 and (not rc or any('DELETE' in c['argv'] for c in calls)): bad.append('section 8 has a key file after the key was refused')
        if i == 3 and not any('/api/v1/keys' in x for c in calls for x in c['argv']):   # run again: it tries again, no file in the way
            bad.append(f'after the key was refused, section 8 cannot be run again: {" ".join(err)[:120]}')
    # K: section 8 stops after the key is made (the job request fails): the last block still revokes the key
    r = dry_run(filled, s8 + s8last, extra={'DRY_FAIL': r'^curl .*/api/v1/walkthroughs'}, seed=LIVE)
    if r[0][2] == 0: bad.append('section 8 goes on after the job request failed')
    if r[1][2] or not any(c['tool'] == 'curl' and 'DELETE' in c['argv'] and any(x.endswith('/api/v1/keys/mvk_stubstub') for x in c['argv'])
                          and any('X-Forwarded-Email' in x for x in c['argv']) for c in r[1][3]):
        bad.append(f'after a stop part way, the last block of section 8 does not revoke the key: {" ".join(r[1][4])[:120]}')
    # L: the "where it ran" check runs all its checks
    where = [b for b in blocks if 'executions list' in b]
    for ps, i, rc, calls, err in dry_run(filled, where, seed=LIVE):
        if rc or not any('buckets' in c['argv'] for c in calls): bad.append('the "where it ran" check stops part way')
    # M: malformed section 9 values (a | in the principals, http or a path in APP_URL, https:// or *. in the domain): nothing changes
    for k, v in (('GATEWAY_PRINCIPALS', 'a@b.org|MV_TRUST_FORWARDED=observe'), ('APP_URL', 'http://mvai.example.org'),
                 ('APP_URL', 'https://mvai.example.org/'), ('GATEWAY_DOMAIN', 'https://example.org'), ('GATEWAY_DOMAIN', '*.example.org')):
        bad_gw = re.sub(rf'^{k}=.*$', f'{k}="{v}"', filled, flags=re.M)
        for ps, i, rc, calls, err in dry_run(bad_gw, [b for b in blocks if f'${{{k}' in b], seed=LIVE):
            if not rc or any('update' in c['argv'] or 'add-iam-policy-binding' in c['argv'] for c in calls):
                bad.append(f'section 9 accepts {k}={v}')
    # N: deploy/local.env with Windows line endings: no block calls anything
    for ps, i, rc, calls, err in dry_run(filled.replace('\n', '\r\n'), blocks[:3]):
        if calls or not rc: bad.append(f'with Windows line endings, block {i} still ran')
    # O: deploy/republish.sh when the image build fails: it stops before any rollout
    s10 = [b for b in blocks if 'deploy/republish.sh' in b and 'not_installed' not in b]
    for ps, i, rc, calls, err in dry_run(filled, s10, extra={'DRY_FAIL': r'^docker build'}, seed=LIVE):
        if not rc or any(c['tool'] == 'gcloud' and 'update' in c['argv'] for c in calls) or any(c['argv'][:1] == ['push'] for c in calls):
            bad.append('republish.sh rolls out (or pushes, or exits 0) after a failed build')
    # V: a live MVAI web service under another name, without the label or a worker: recognised by its settings, nothing changes
    for ps, i, rc, calls, err in dry_run(filled, blocks[:1], seed=('run services|legacy-video', 'env|legacy-video|MV_STORAGE')):
        if not rc or any(c['tool'] == 'gcloud' and any(v in c['argv'] for v in ('link', 'enable', 'create')) for c in calls):
            bad.append('an MVAI service under another name is not recognised: section 1 goes on')
    # W: republish.sh when it cannot tell whether the worker or a job exists: it stops before building or rolling out anything
    for ps, i, rc, calls, err in dry_run(filled, s10, seed=LIVE, extra={'DRY_FAIL': r'^gcloud run (services|jobs) list'}):
        if not rc or any(c['tool'] == 'docker' for c in calls) or any(c['tool'] == 'gcloud' and 'update' in c['argv'] for c in calls):
            bad.append('republish.sh goes on when a lookup fails (a rollout would be skipped silently)')
    # X: section 8's last block when the share link cannot be made (film not rendered): the key is revoked all the same
    r = dry_run(filled, s8 + s8last, seed=LIVE, extra={'DRY_FAIL': r'^curl .*/api/v1/jobs/[^ ]*/share'})
    if r[1][2] or not any(c['tool'] == 'curl' and 'DELETE' in c['argv'] and any(x.endswith('/api/v1/keys/mvk_stubstub') for x in c['argv'])
                          and any('X-Forwarded-Email' in x for x in c['argv']) for c in r[1][3]):
        bad.append(f'when the share link fails, the last block of section 8 does not revoke the key: {" ".join(r[1][4])[:120]}')
    # Y: settings that would act on the wrong thing: no block calls anything
    for k, v in (('SERVICE', 'mv-worker'), ('BUCKET_PREFIX', 'a-'), ('ADMINS', 'not an e-mail'), ('ADMINS', 'a@b.org, c@d.org')):
        txt = re.sub(rf'^{k}=.*$', f'{k}="{v}"', filled, flags=re.M)
        for ps, i, rc, calls, err in dry_run(txt, blocks[:1]):
            if calls or not rc: bad.append(f'with {k}="{v}", block {i} still ran')
    report('dry', bad, f'{len(blocks)} blocks, {ncalls} stand-in calls in order, then again on the finished install, and 24 ways to get it wrong')


# ---------- live ----------
def settings():
    r = subprocess.run(['bash', '-c', 'source deploy/env.sh >/dev/null 2>&1; echo "$PROJECT|$REGION|$SERVICE|$RUN_SA|$CONNECTOR"'],
                       cwd=ROOT, capture_output=True, text=True)
    return dict(zip(['project', 'region', 'service', 'run_sa', 'connector'], r.stdout.strip().split('|')))


def describe(kind, name, s):
    r = subprocess.run(['gcloud', 'run', kind, 'describe', name, '--region', s['region'], '--project', s['project'], '--format', 'json'],
                       capture_output=True, text=True)
    return json.loads(r.stdout) if r.returncode == 0 else None


def want_from(cmd):
    """flag -> value of one gcloud command, the way the guide or a script writes it"""
    cmd = re.sub(r'\$\{[A-Z_]+:\+([^}]*)\}', r'\1', cmd)             # ${X:+--flag value} -> --flag value
    cmd = re.sub(r'\$\{?[A-Z_]+\}?|\$\([^)]*\)', 'VAR', cmd)
    try:
        toks = shlex.split(cmd)
    except ValueError:
        toks = cmd.replace('"', ' ').split()
    out = {}
    for i, t in enumerate(toks):
        if t.startswith('--'):
            k, _, v = t.partition('=')
            if not v and i + 1 < len(toks) and not toks[i + 1].startswith('--'):
                v = toks[i + 1]
            out[k] = v or True
    return out


def find(cmds, *words):
    for where, c in cmds:
        if all(f' {w} ' in f' {c} ' for w in words):
            return where, want_from(c)
    return None, {}


MEM = lambda v: str(v).replace('GiB', 'Gi')


def service_facts(d):
    t = d['spec']['template']; a = t['metadata'].get('annotations', {}); sp = t['spec']; c = sp['containers'][0]
    return {'--cpu': c['resources']['limits'].get('cpu'), '--memory': c['resources']['limits'].get('memory'),
            '--min-instances': a.get('autoscaling.knative.dev/minScale', '0'), '--max-instances': a.get('autoscaling.knative.dev/maxScale'),
            '--no-cpu-throttling': a.get('run.googleapis.com/cpu-throttling') == 'false', '--timeout': str(sp.get('timeoutSeconds')),
            '--concurrency': str(sp.get('containerConcurrency')), '--vpc-egress': a.get('run.googleapis.com/vpc-access-egress'),
            '--execution-environment': a.get('run.googleapis.com/execution-environment', 'default'),
            '--ingress': d['metadata'].get('annotations', {}).get('run.googleapis.com/ingress'),
            '--service-account': sp.get('serviceAccountName'), 'env': {e['name'] for e in c.get('env', [])}}


def job_facts(d):
    t = d['spec']['template']; ts = t['spec']['template']['spec']; c = ts['containers'][0]; a = t['metadata'].get('annotations', {})
    return {'--cpu': c['resources']['limits'].get('cpu'), '--memory': c['resources']['limits'].get('memory'),
            '--max-retries': str(ts.get('maxRetries', 3)), '--task-timeout': str(ts.get('timeoutSeconds')),
            '--parallelism': str(t['spec'].get('parallelism', '')), '--tasks': str(t['spec'].get('taskCount', 1)),
            '--execution-environment': a.get('run.googleapis.com/execution-environment', 'default'),
            '--vpc-egress': a.get('run.googleapis.com/vpc-access-egress'), '--service-account': ts.get('serviceAccountName'),
            'env': {e['name'] for e in c.get('env', [])}, 'secrets': {e['name'] for e in c.get('env', []) if 'valueFrom' in e}}


def norm(flag, v):
    v = str(v)
    if flag in ('--memory',): return MEM(v)
    if flag in ('--timeout', '--task-timeout'):
        m = re.fullmatch(r'(\d+)([smh]?)', v)
        return str(int(m.group(1)) * {'': 1, 's': 1, 'm': 60, 'h': 3600}[m.group(2)]) if m else v
    return v


def compare(name, want, have, where, bad, skip=()):
    for f, v in want.items():
        if f not in have or f in skip or v == 'VAR' or v is True and f != '--no-cpu-throttling':
            continue
        if f == '--no-cpu-throttling':
            if not have[f]: bad.append(f'{name}: {where} sets --no-cpu-throttling, the live one throttles')
            continue
        if norm(f, v) != norm(f, have[f]):
            bad.append(f'{name}: {where} sets {f} {v}, the live one has {have[f]}')


def check_live(report):
    s = settings(); bad = []
    g, sc = guide_commands(), script_commands()
    web = describe('services', s['service'], s)
    if not web:
        return report('live', [f'cannot describe the web service {s["service"]} (gcloud auth? PROJECT / SERVICE?)'])
    where, want = find(g, 'run', 'deploy', '$SERVICE')
    have = service_facts(web)
    compare('web service', want, have, where, bad)
    if have['--execution-environment'] != 'default' and '--execution-environment' not in want:
        bad.append(f'web service: the live one runs on {have["--execution-environment"]}, the guide does not say so')
    for k in ('MV_REQUIRE_KEY', 'MV_TRUST_FORWARDED', 'DATABASE_URL', 'ENT_TOOLS_API_KEY', 'ELEVENLABS_API_KEY'):
        if k not in have['env']: bad.append(f'web service: the guide sets {k}, the live service has no such variable')
    if have['--service-account'] != s['run_sa']: bad.append(f'web service: runs as {have["--service-account"]}, not {s["run_sa"]}')
    wk = describe('services', 'mv-worker', s)
    if wk:
        where, want = find(sc, 'run', 'deploy', '"$WORKER"')
        want.update({'--max-instances': '20', '--cpu': '4', '--memory': '8Gi'})   # the script's defaults ($MAX, $CPU, $MEM)
        compare('mv-worker', want, service_facts(wk), where, bad, skip=('--ingress',))
    for job, script, defaults in (('mv-render', 'deploy/create-render-job.sh', {'--parallelism': '200', '--cpu': '2', '--memory': '4Gi'}),
                                  ('mv-presenter', 'deploy/create-presenter-job.sh', {'--cpu': '8', '--memory': '32Gi'})):
        d = describe('jobs', job, s)
        if not d:
            bad.append(f'{job}: not found'); continue
        where, want = next(((w, want_from(c)) for w, c in sc if w == script and ' jobs deploy ' in f' {c} '), (None, {}))
        if not want:
            bad.append(f'{job}: no `gcloud run jobs deploy` in {script}'); continue
        want.update(defaults)
        have = job_facts(d)
        compare(job, want, have, where, bad)
        if job == 'mv-presenter' and not {'HF_KEY'} <= have['secrets']: bad.append('mv-presenter: HF_KEY is not a Secret Manager reference')
    r = subprocess.run(['gcloud', 'projects', 'get-iam-policy', s['project'], '--format', 'json'], capture_output=True, text=True)
    if r.returncode == 0:
        roles = {(b['role'], (b.get('condition') or {}).get('expression')) for b in json.loads(r.stdout)['bindings']
                 if f'serviceAccount:{s["run_sa"]}' in b['members']}
        for role in ('roles/aiplatform.user', 'roles/logging.logWriter', 'roles/monitoring.metricWriter'):
            if not any(x == role for x, _ in roles): bad.append(f'runtime account: section 2 grants {role}, the live account lacks it')
        if not any(x == 'roles/storage.admin' and c and 'startsWith' in c for x, c in roles):
            bad.append('runtime account: no conditional roles/storage.admin on the bucket prefix')
        extra = sorted(x for x, _ in roles if x not in ('roles/aiplatform.user', 'roles/logging.logWriter', 'roles/monitoring.metricWriter', 'roles/storage.admin'))
        if extra: bad.append(f'runtime account: the live account also has {", ".join(extra)}, which the guide does not grant')
    report('live', bad, f'{s["project"]}/{s["service"]}')


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument('--live', action='store_true')
    ap.add_argument('--dry', action='store_true')
    a = ap.parse_args()
    results = []
    report = lambda name, problems, note='': results.append((name, problems, note))
    check_flags(report)
    check_syntax(report)
    if a.dry:
        check_dry(report)
    if a.live:
        check_live(report)
    failed = 0
    for name, problems, note in results:
        print(f'[{"ok" if not problems else f"FAIL ({len(problems)})"}] {name}' + (f' - {note}' if note else ''))
        for p in problems:
            print(f'    {p}')
        failed += bool(problems)
    print(f'\n{len(results) - failed} of {len(results)} checks passed')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
