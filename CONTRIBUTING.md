# Contributing to MVAI

## Run it locally

```bash
./setup.sh                                  # npm packages and Chromium, the Python venv, checks ffmpeg
export ENT_TOOLS_URL ENT_TOOLS_API_KEY    # set them in your shell first (a SHELL session already has them); never type a key on a command line
env -u DATABASE_URL npm start               # http://127.0.0.1:8080, jobs on local disk, no database needed
```

Without `DATABASE_URL` state is kept in each job's `state.json`; without `MV_STORAGE=gcs` files stay on local disk. Requests from
127.0.0.1 are an admin, so you can make a key with `POST /api/v1/keys`.

## Run it in Docker with Postgres

This is how the service runs on Cloud Run, on one machine. The run below sets what a local copy needs
(admins, spend limit, addresses) and keeps files on local disk (`MV_STORAGE=local`).

```bash
N=mvai-$(id -un)                                         # a prefix for everything this makes, so copies on one machine never collide
PORT=8080                                                # the local port: pick a free one (ss -ltn lists those taken)
deploy/build-base.sh $N-base && docker build --build-arg BASE=$N-base -t $N:local .   # from the repo root; about 7 GB, 10-20 minutes the first time
docker network create $N-net
(umask 077; openssl rand -hex 16 > ~/.$N-pg)            # a throwaway password, readable only by you
docker run -d --name $N-pg --network $N-net -e POSTGRES_USER=mvai -e POSTGRES_DB=mvai \
  -e POSTGRES_PASSWORD_FILE=/run/pg-pass -v ~/.$N-pg:/run/pg-pass:ro postgres:15
# the URL carries no password: the Postgres client reads it from PGPASSWORD
(umask 077; printf 'DATABASE_URL=postgres://mvai@%s-pg:5432/mvai\nPGPASSWORD=%s\n' "$N" "$(cat ~/.$N-pg)" > ~/.$N.env)
docker run -d --name $N --network $N-net -p 127.0.0.1:$PORT:8080 --env-file ~/.$N.env \
  -e ENT_TOOLS_URL -e ENT_TOOLS_API_KEY -e MV_STORAGE=local -e MV_ADMINS=you@example.org -e MV_LIMIT_USD_DAY_FOR= \
  -e MV_APP_URL= -e MV_DIRECT_URL= -e MV_REQUIRE_KEY=1 -e MV_TRUST_FORWARDED=gateway -e MV_GATEWAY_PRINCIPALS=none \
  -e MV_LOCAL_USER=you@example.org --cpus 4 --memory 8g $N:local
for i in $(seq 60); do curl -sf 127.0.0.1:$PORT/health && break; sleep 2; done; echo   # "db":true,"storage":"local" (else: docker logs $N)
# if a docker run above failed (the port was taken, say), remove what it left before running it again: docker rm -f $N
```

Nothing from outside the container is trusted as a person: `MV_TRUST_FORWARDED=gateway` with no gateway ignores every
`X-Forwarded-Email`, and `MV_REQUIRE_KEY=1` refuses calls without a key. So no other user of a shared VM can act as a person in it. They can still
read its settings if they are in the `docker` group (`docker inspect` shows the database password and the Ent Tools key), as they can
for any container: on a shared VM, that group is as trusted as root. Only requests from inside
the container are an admin (`MV_LOCAL_USER`), so make the first key there; the answer repeats the key in its connection examples, so
only the key is kept, in a file only you can read:

```bash
(umask 077; docker exec $N node -e "fetch('http://127.0.0.1:8080/api/v1/keys',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({name:'local'})}).then(r=>r.json()).then(d=>process.stdout.write(d.key))" > ~/.$N-key)
```

### Check the local install

The local version of [docs/INSTALL-GOA.md](docs/INSTALL-GOA.md#8-check-the-install) section 8, in one block (a new shell is fine).
Locally the service builds and renders itself and keeps files on disk, so the cloud-only checks (worker, render job, bucket) are
left out. The key goes to curl from a file, never on its command line, where other users of a shared VM could read it:

In the same shell as the run above (or set `N` and `PORT` again first):

```bash
( set -euo pipefail; : "${N:?set N and PORT as in the run above}" "${PORT:?set PORT as in the run above}"; URL=http://127.0.0.1:$PORT
test -s ~/.$N-key || { echo "no ~/.$N-key: make the key first (above)" >&2; exit 1; }
docker port $N 8080 | grep -qx "127.0.0.1:$PORT" || { echo "$N is not the container on port $PORT: the key goes only to your own" >&2; exit 1; }
KH=$(mktemp); chmod 600 "$KH"; trap 'rm -f "$KH"' EXIT
printf 'X-API-Key: %s\n' "$(cat ~/.$N-key)" > "$KH"
curl -sf "$URL/health"; echo                                                                  # "ok":true,"db":true
curl -sf -H @"$KH" "$URL/api/v1/video-types" | python3 -c "import json,sys; print(len(json.load(sys.stdin)), 'video types')"   # 11
curl -sf -H @"$KH" -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -X POST "$URL/mcp" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | python3 -c "import json,sys
j = next(json.loads(l.removeprefix('data:')) for l in sys.stdin if l.lstrip().startswith(('{', 'data:')))
print(len(j['result']['tools']), 'tools')"                                                     # 28
JOB=$(curl -sf -H @"$KH" -H "Content-Type: application/json" -X POST "$URL/api/v1/walkthroughs" \
  -d @examples/install-check/walkthrough.json | python3 -c "import json,sys; print(json.load(sys.stdin)['job_id'])")
for i in $(seq 60); do
  D=$(curl -sf -H @"$KH" "$URL/api/v1/jobs/$JOB" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('all_renders_done'), d.get('status'))")
  echo "$D"; case "$D" in True*) break;; esac; sleep 10
done
case "$D" in True*) ;; *) echo "not ready after 10 minutes: docker logs $N; the key is revoked by the cleanup below" >&2; exit 1;; esac
SH=$(curl -sf -H @"$KH" -H "Content-Type: application/json" -X POST "$URL/api/v1/jobs/$JOB/share" -d '{"days":1}')
LINK=$(echo "$SH" | python3 -c "import json,sys; print(json.load(sys.stdin)['url'])"); echo "$LINK"   # open it in a browser here
curl -s -o /dev/null -w '%{http_code}\n' "$LINK"                                              # 200
TOKEN=$(echo "$SH" | python3 -c "import json,sys; print(json.load(sys.stdin)['token'])")
curl -sf -H @"$KH" -X DELETE "$URL/api/v1/shares/$TOKEN"; echo                                # {"revoked":true}
curl -s -o /dev/null -w '%{http_code}\n' "$LINK"                                              # 404
P=$(cut -c1-12 ~/.$N-key)
curl -s -o /dev/null -w '%{http_code}\n' -H @"$KH" -X DELETE "$URL/api/v1/keys/$P"             # 403: a key cannot revoke itself
# the person revokes it: here, from inside the container (an admin there)
docker exec $N node -e "fetch('http://127.0.0.1:8080/api/v1/keys/'+process.argv[1],{method:'DELETE'}).then(r=>console.log(r.status))" "$P"   # 200
curl -s -o /dev/null -w '%{http_code}\n' -H @"$KH" "$URL/api/v1/me"                            # 401
rm -f ~/.$N-key
)
```

Clean up with `docker rm -f -v $N $N-pg && docker network rm $N-net && rm -f ~/.$N-pg ~/.$N.env ~/.$N-key`
(`-v` also removes the database's volume: the job index, the audit log and the key hashes). The images (about 7 GB on disk: the app image adds little to the base) stay:
`docker rmi $N:local $N-base` removes them.

The plain `npm start` above runs without your shell's `DATABASE_URL` (`env -u`): in SHELL that is your sandbox database. Leave
out `env -u DATABASE_URL` only if you mean to use it. The Docker run passes its own.

## Where things are

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) maps the code: `app/` (service, MCP, workers), `engine/` (the deck engine and the
kits), `films/` (styles), `pipeline/` (Python analysis and builds), `presenter/` (Academy presenter lessons). Writing a kit or a
screen: [docs/KITS.md](docs/KITS.md).

## Before you open a pull request

- `node --check` on the `.mjs` files you changed; render the screens you changed with `scripts/agency-lab/lab.mjs` (kits) and
  compare frames before and after.
- When you add or change a setting, a route, an MCP tool or a table, update [docs/CONFIGURATION.md](docs/CONFIGURATION.md) or
  [docs/API-REFERENCE.md](docs/API-REFERENCE.md) and run `python3 scripts/check_docs.py`.
- Never commit keys, tokens, database URLs, personal e-mails or internal hostnames; put deployment values in settings.
- Do not lower a quality gate (the presenter gates, the kit checks) to make a run pass: report what fails.
- Add third-party code only with its licence file, and list it in [THIRD-PARTY.md](THIRD-PARTY.md).

By contributing you agree that your contribution is licensed under the MIT licence of this repository ([LICENSE](LICENSE)).
