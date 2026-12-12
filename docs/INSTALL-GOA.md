# Installing MVAI in a Government of Alberta GCP project

This guide installs the whole service: the web service, the build-worker pool, the cloud render job and the presenter job, with
Postgres, per-person buckets, Secret Manager and a sign-in gateway. How the pieces fit is in [ARCHITECTURE.md](ARCHITECTURE.md);
every setting is in [CONFIGURATION.md](CONFIGURATION.md); redeploys are in [../DEPLOY.md](../DEPLOY.md). To try MVAI on one machine
first, see [../CONTRIBUTING.md](../CONTRIBUTING.md#run-it-in-docker-with-postgres).

**What has been checked, and how** (2026-12-04): `python3 scripts/check_install.py --dry --live` checks that every `gcloud` flag here
exists, that every block parses, that every block run against stand-in `gcloud` and `docker` commands acts only on the project in
`deploy/local.env` (and does nothing at all without it), that a second run over the finished install changes nothing, that 24 ways
of getting it wrong stop cleanly, and that the settings match the live deployment. Section 8 passed in local installs made from these
docs by nine installers who had only the repository. The guide has not been run end to end in an empty project.

**How to run the blocks.** Run them from the repository's root, in order. Each block is one command in parentheses: paste it whole.
It reads its settings from `deploy/local.env` (through `deploy/env.sh`), and it stops at the first error, so a missing setting or a
failed step never runs the rest. Nothing has to survive between blocks or shells except `deploy/local.env`, `~/.mvai-<project>-db-pass` (from section 1 to the end of
section 5) and, inside section 8, `~/.mvai-<project>-key` and `~/.mvai-<project>-check-job`. Every block can be run again: what exists is kept, and a
block that must not run twice (the first deploy, the first key) says so and stops. Sections 1 to 5 are for a **new, empty project**
installed by one person: each of their blocks first checks that MVAI does not run there yet (no `$SERVICE` and no `mv-worker`) and
stops if it does (or if it cannot tell), so pointing `PROJECT` at a live install changes nothing there. Sections 6, 7 and 9 change
a live install by design: run them only on your own. After the install, use section 10.

## 0. Settings

```bash
test -e deploy/local.env || cp deploy/local.env.example deploy/local.env   # never overwrites a filled-in file; then fill in every <placeholder>
```

`deploy/local.env` is not committed (git ignores it) and holds no secrets. `deploy/env.sh` reads it, exports
`CLOUDSDK_CORE_PROJECT=$PROJECT` so every `gcloud` call acts on your project whatever gcloud's default is, and stops if `PROJECT`,
`SERVICE`, `AR`, `CONNECTOR`, `ELEVEN_SECRET` or `HF_SECRET` is missing, or if the file has Windows line endings. `IAM_ACCOUNT` is
the gcloud account that grants `run.invoker` and `run.developer` on the worker and the jobs (sections 6 and 7); leave it empty to use
your own. Keep the file: `deploy/republish.sh` needs it for every redeploy.

The images carry no deployment settings: section 5 sets them all on the service. If your Ent Tools address uses an internal
certificate authority, put its CA bundle (PEM) at `deploy/goa-ca-bundle.pem` before section 4: the images then trust it, and the
app offers it to agents.

## 1. The project

You need: Owner on the project, or these roles: Cloud Run Admin, Artifact Registry Administrator, Cloud SQL Admin, Secret Manager
Admin, Storage Admin, Service Account Admin, Project IAM Admin, Compute Network Admin, Serverless VPC Access Admin and Service Usage
Admin; and Billing Account User on the billing account.

```bash
( set -euo pipefail; source deploy/env.sh; not_installed
: "${BILLING_ACCOUNT:?set BILLING_ACCOUNT}" "${NETWORK:?set NETWORK}"
gcloud billing projects link "$PROJECT" --billing-account "$BILLING_ACCOUNT"
gcloud services enable run.googleapis.com artifactregistry.googleapis.com sqladmin.googleapis.com secretmanager.googleapis.com \
  storage.googleapis.com vpcaccess.googleapis.com compute.googleapis.com servicenetworking.googleapis.com iamcredentials.googleapis.com \
  iam.googleapis.com cloudresourcemanager.googleapis.com aiplatform.googleapis.com texttospeech.googleapis.com
gcloud artifacts repositories describe "${AR##*/}" --location "$REGION" >/dev/null 2>&1 ||
  gcloud artifacts repositories create "${AR##*/}" --repository-format docker --location "$REGION"
gcloud auth configure-docker "$REGION-docker.pkg.dev" --quiet
# the network, if the project has none (an organisation policy may skip the default network)
gcloud compute networks describe "$NETWORK" >/dev/null 2>&1 || gcloud compute networks create "$NETWORK" --subnet-mode auto
)
```

Private networking and Postgres 15 (no public IP). The `10.8.0.0/28` range must be unused in your network.

```bash
( set -euo pipefail; source deploy/env.sh; not_installed
: "${NETWORK:?set NETWORK}"
R="google-managed-services-$NETWORK"
gcloud compute addresses describe "$R" --global >/dev/null 2>&1 ||
  gcloud compute addresses create "$R" --global --purpose VPC_PEERING --prefix-length 16 --network "$NETWORK"
gcloud services vpc-peerings list --network "$NETWORK" --format 'value(reservedPeeringRanges)' | grep -q "$R" ||
  gcloud services vpc-peerings connect --service servicenetworking.googleapis.com --ranges "$R" --network "$NETWORK"
gcloud compute networks vpc-access connectors describe "$CONNECTOR" --region "$REGION" >/dev/null 2>&1 ||
  gcloud compute networks vpc-access connectors create "$CONNECTOR" --region "$REGION" --network "$NETWORK" --range 10.8.0.0/28
gcloud sql instances describe mvai-pg >/dev/null 2>&1 ||
  gcloud sql instances create mvai-pg --database-version POSTGRES_15 --edition enterprise --tier db-custom-2-7680 --region "$REGION" \
    --network "projects/$PROJECT/global/networks/$NETWORK" --no-assign-ip
gcloud sql databases describe mvai --instance mvai-pg >/dev/null 2>&1 || gcloud sql databases create mvai --instance mvai-pg
# the database user, with a random password that is never shown, typed or put on a command line: it goes from a file to the API
USERS=$(gcloud sql users list --instance mvai-pg --format 'value(name)')   # its own step: a failed lookup stops the block
if ! grep -qx mvai <<<"$USERS"; then
  # the password file is kept only once the user is made with it, so it always matches the user
  (umask 077; openssl rand -base64 24 | tr -d '/+=\n' > "$MVF-db-pass.new")
  H=$(token_header access); trap 'rm -f "$H" "$MVF-db-pass.new"' EXIT
  F="$MVF-db-pass.new" python3 -c 'import json, os; print(json.dumps({"name": "mvai", "password": open(os.environ["F"]).read()}))' |
    curl -sf -X POST -H @"$H" -H "Content-Type: application/json" --data-binary @- \
      "https://sqladmin.googleapis.com/v1/projects/$PROJECT/instances/mvai-pg/users" >/dev/null
  mv "$MVF-db-pass.new" "$MVF-db-pass"
fi
# the password is needed until section 5 has put it in the service's settings
test -s "$MVF-db-pass" || { echo "the mvai user exists but ~/.mvai-$PROJECT-db-pass is gone: see 'Starting again' below" >&2; exit 1; }
DBIP=$(gcloud sql instances describe mvai-pg --format 'value(ipAddresses[0].ipAddress)'); test -n "$DBIP"
sed -i "s/^DBIP=.*/DBIP=$DBIP/" deploy/local.env
grep -q "^DBIP=$DBIP$" deploy/local.env || { echo "deploy/local.env has no DBIP= line: add one (see deploy/local.env.example)" >&2; exit 1; }
)
```

MVAI connects with `DATABASE_URL=postgres://mvai:<password>@<private IP>:5432/mvai` (no TLS option; the connection stays inside the
VPC) and creates its nine tables itself on first start. No further database step is needed: a database made with `sql databases
create` is owned by `cloudsqlsuperuser`, and a user made through the API is a member of that role, so it can create tables (checked on
the original deployment's database, 2026-12-04).

**Starting again.** Every block of sections 1 to 4 skips what already exists, so after a failure fix the cause and run the block
again. The one thing that cannot be re-created is the database password in `~/.mvai-<project>-db-pass`: if the file is lost before section 5,
delete the user, then run the database block again, which makes a new one. The block stops if the service exists (the password is
then in its settings: deleting the user would cut it off) and if the file is still there:

```bash
( set -euo pipefail; source deploy/env.sh; not_installed   # recovery: only when ~/.mvai-<project>-db-pass was lost before section 5
test ! -s "$MVF-db-pass" || { echo "~/.mvai-$PROJECT-db-pass is still there: nothing to start again" >&2; exit 1; }
gcloud sql users delete mvai --instance mvai-pg --quiet
)
```

### 1a. Ent Tools

MVAI reaches Claude, ElevenLabs and image generation through the Ent Tools gateway (`ENT_TOOLS_URL`, `ENT_TOOLS_API_KEY`). Two things
come from the SHELL platform team (the team that runs the SHELL sandbox and its gateway), not from this guide:
- **A key for the service.** Ask for one in the service's name; do not use a person's SHELL key.
- **A network path and the address.** Ent Tools is an internal address (`*.internal.example.org`). The original deployment reaches it from
  SHELL's own project. From a new project, the platform team has to confirm the route (VPC peering or the internal load balancer, and
  the DNS name) before section 5. Put the address in `ENT_TOOLS_URL` in `deploy/local.env`. Without the route every narration and draft
  fails, and `/health` still answers `ok`.

## 2. The runtime service account

MVAI runs as its own account, never the project's default compute account.

```bash
( set -euo pipefail; source deploy/env.sh; not_installed
gcloud iam service-accounts describe "$RUN_SA" >/dev/null 2>&1 || gcloud iam service-accounts create mvai-run --display-name "MVAI runtime"
# a new account can take a few seconds to be visible to IAM: each grant is tried for up to a minute (grants can be repeated safely)
grant() { for i in 1 2 3 4 5 6; do "$@" >/dev/null && return 0; sleep 10; done; return 1; }
for R in roles/aiplatform.user roles/logging.logWriter roles/monitoring.metricWriter; do
  grant gcloud projects add-iam-policy-binding "$PROJECT" --member "serviceAccount:$RUN_SA" --role "$R" --condition None
done
# Storage Admin only on MVAI's buckets (env.sh has checked BUCKET_PREFIX is set): it creates a bucket per person and manages it
grant gcloud projects add-iam-policy-binding "$PROJECT" --member "serviceAccount:$RUN_SA" --role roles/storage.admin \
  --condition "title=mvai-buckets,expression=resource.name.startsWith('projects/_/buckets/$BUCKET_PREFIX')"
# you deploy services and jobs that run as it
grant gcloud iam service-accounts add-iam-policy-binding "$RUN_SA" --member "$(me_member)" --role roles/iam.serviceAccountUser
)
```

The condition also limits which buckets the account may create; the original deployment creates its per-person buckets under this
exact condition (seen in the audit log, 2026-12-01). The `run.invoker` and `run.developer` grants on the worker and the jobs are made
by their scripts (sections 6 and 7).

## 3. The shared bucket and the secrets

The keys: the fallback ElevenLabs key is an API key from an ElevenLabs account of your own (optional: narration otherwise uses Ent
Tools' ElevenLabs account only); the Higgsfield key is an API key from a paid Higgsfield account (only for Academy presenter lessons).
To skip one, make its name empty in `deploy/local.env` *before* running the block. Each key is read from the terminal without echo and stored without a trailing newline; it never appears on a command line, in a file
or in your shell history. Without `HF_SECRET` the presenter job is skipped (section 7).

```bash
( set -euo pipefail; source deploy/env.sh; not_installed
: "${SHARED_BUCKET:?set SHARED_BUCKET}"
gcloud storage buckets describe "gs://$SHARED_BUCKET" >/dev/null 2>&1 ||
  gcloud storage buckets create "gs://$SHARED_BUCKET" --location "$REGION" --uniform-bucket-level-access --public-access-prevention
gcloud storage buckets add-iam-policy-binding "gs://$SHARED_BUCKET" --member "serviceAccount:$RUN_SA" --role roles/storage.objectAdmin >/dev/null
for S in $ELEVEN_SECRET $HF_SECRET; do
  if ! gcloud secrets describe "$S" >/dev/null 2>&1; then
    read -rsp "$S (paste the key, then Enter): " V; echo
    test -n "$V" || { echo "no key typed for $S: make its name empty in deploy/local.env to skip it, then run this block again" >&2; exit 1; }
    printf %s "$V" | gcloud secrets create "$S" --replication-policy user-managed --locations "$REGION" --data-file -; unset V
  fi
  gcloud secrets add-iam-policy-binding "$S" --member "serviceAccount:$RUN_SA" --role roles/secretmanager.secretAccessor >/dev/null
done
)
```

People's own buckets are not made here: MVAI creates each one on the person's first job.

## 4. Build the images

```bash
( set -euo pipefail; source deploy/env.sh; not_installed
deploy/build-base.sh "$BASE"                    # again when package*.json or requirements.txt change
TAG=$(git rev-parse --short HEAD)
docker build --build-arg BASE="$BASE" -t "$AR/$SERVICE:$TAG" .
docker push "$AR/$SERVICE:$TAG"
sed -i "s/^TAG=.*/TAG=$TAG/" deploy/local.env   # section 5 deploys exactly this image
grep -q "^TAG=$TAG$" deploy/local.env || { echo "deploy/local.env has no TAG= line: add one (see deploy/local.env.example)" >&2; exit 1; }
)
```

The presenter image is built by its own script in section 7. `deploy/republish.sh` uses `BASE` too. The images take about 7 GB of
local disk (they share layers); `docker rmi` them (`docker images` lists them) once the install is done.

## 5. The web service

The settings go to a file only you can read, outside the repository, and from there to the service as plain environment variables
(see [../SECURITY.md](../SECURITY.md) for moving the two secrets into Secret Manager). The block checks
everything it needs before it writes the file; it deletes the settings file after the deploy and the password file only at the very end, so
a failed step can be re-run. If the block was killed outright (`kill -9`, a closed VM), delete `~/.mvai-<project>-env.yaml` yourself.

```bash
( set -euo pipefail; source deploy/env.sh
# a full deploy replaces every setting (section 9's included): never run it on a service that exists
not_installed
: "${DBIP:?run section 1 first}" "${ADMINS:?set ADMINS}" "${ENT_TOOLS_URL:?set ENT_TOOLS_URL (section 1a)}" "${SHARED_BUCKET:?set SHARED_BUCKET}"
test -s "$MVF-db-pass" || { echo "no ~/.mvai-$PROJECT-db-pass: see 'Starting again' in section 1" >&2; exit 1; }
: "${TAG:?run section 4 first}"                  # the image section 4 built and pushed
[[ $ENT_TOOLS_URL =~ ^https://[A-Za-z0-9.-]+(:[0-9]+)?/?$ ]] || { echo "ENT_TOOLS_URL: https:// and a host name" >&2; exit 1; }
read -rsp "Ent Tools key for the service: " ENTKEY; echo; test -n "$ENTKEY" || { echo "no key typed: run this block again" >&2; exit 1; }
ENVF="$MVF-env.yaml"; trap 'rm -f "$ENVF"' EXIT   # it holds secrets in plain text: removed however the block ends (but kill -9)
# written by Python from environment values (never a command line), each value quoted as JSON, so no character can break the file
(umask 077; F="$MVF-db-pass" K="$ENTKEY" DBIP="$DBIP" EU="$ENT_TOOLS_URL" BP="$BUCKET_PREFIX" SB="$SHARED_BUCKET" R="$REGION" \
  P="$PROJECT" A="$ADMINS" python3 - > "$ENVF" <<'PY'
import json, os
e = os.environ
env = {"DATABASE_URL": "postgres://mvai:%s@%s:5432/mvai" % (open(e["F"]).read(), e["DBIP"]), "ENT_TOOLS_URL": e["EU"],
       "ENT_TOOLS_API_KEY": e["K"].strip(), "MV_STORAGE": "gcs", "MV_BUCKET_PREFIX": e["BP"], "MV_SHARED_BUCKET": e["SB"],
       "MV_BUCKET_LOCATION": e["R"], "MV_GCP_PROJECT": e["P"], "MV_GCP_REGION": e["R"], "MV_ADMINS": e["A"],
       "MV_LIMIT_USD_DAY_FOR": "", "MV_TRUST_FORWARDED": "observe", "MV_REQUIRE_KEY": "1", "MV_APP_URL": "", "MV_DIRECT_URL": "",
       "MV_GATEWAY_HOST_RE": ""}
print("\n".join(f"{k}: {json.dumps(v)}" for k, v in env.items()))
PY
)
unset ENTKEY
gcloud run deploy "$SERVICE" --region "$REGION" --image "$AR/$SERVICE:$TAG" --service-account "$RUN_SA" \
  --cpu 8 --memory 16Gi --min-instances 1 --max-instances 1 --no-cpu-throttling --timeout 3600 --concurrency 500 \
  --vpc-connector "$CONNECTOR" --vpc-egress private-ranges-only --no-allow-unauthenticated --ingress all --labels app=mvai \
  --env-vars-file "$ENVF" ${ELEVEN_SECRET:+--update-secrets "ELEVENLABS_API_KEY=$ELEVEN_SECRET:latest"}

)
```

Then, in the same or a new shell (this part can be re-run until it has finished once; it then stops, as it deletes the password file):

```bash
( set -euo pipefail; source deploy/env.sh
test -s "$MVF-db-pass" || { echo "no ~/.mvai-$PROJECT-db-pass: section 5 is already finished (or the first block never ran)" >&2; exit 1; }
URL=$(gcloud run services describe "$SERVICE" --region "$REGION" --format 'value(status.url)')
gcloud run services update "$SERVICE" --region "$REGION" --update-env-vars "MV_DIRECT_URL=$URL"
gcloud run services add-iam-policy-binding "$SERVICE" --region "$REGION" --member "$(me_member)" --role roles/run.invoker >/dev/null
rm -f "$MVF-db-pass"                           # last: the database password is now only in the service's settings
)
```

If the first block failed after Cloud Run had already made the service (the deploy started, then a revision failed), every block up to
here now stops, because the service exists. Fix the cause, delete the half-made service with this block, and run the first block again.
It stops unless the install is yours and has not gone past section 5 (your password file is there, no `mv-worker`):

```bash
( set -euo pipefail; source deploy/env.sh   # recovery: only when section 5's first block failed after the service was made
test -s "$MVF-db-pass" || { echo "no ~/.mvai-$PROJECT-db-pass: section 5 was finished, or this is not your install" >&2; exit 1; }
W=$(gcloud run services list --filter metadata.name=mv-worker --format 'value(metadata.name)')
test -z "$W" || { echo "mv-worker exists: the install went past section 5; use deploy/republish.sh" >&2; exit 1; }
gcloud run services delete "$SERVICE" --region "$REGION" --quiet
)
```

Why these settings:
- **One instance, CPU always on.** The web service owns the job queue, the live progress streams and the scratch cache
  (ARCHITECTURE.md, section 8). Scale with the worker pool and the render job, not with more web instances.
- **Concurrency 500.** Every open job page holds a progress stream.
- **`--no-allow-unauthenticated --ingress all`.** Only accounts with `run.invoker` (you, the gateway) can reach it; this is the
  original deployment's setting. The web service runs on Cloud Run's default execution environment; the worker and the jobs use gen2.
- **`MV_TRUST_FORWARDED=observe`** for the first days: `X-Forwarded-Email` is trusted from any caller that can invoke the service,
  and each sender is logged. Section 9 switches to `gateway`.
- **`MV_REQUIRE_KEY=1`** refuses anonymous API and MCP calls.

## 6. The build-worker pool (`mv-worker`)

```bash
( set -euo pipefail; source deploy/env.sh
deploy/create-worker.sh 20 4 8Gi                # MAX, CPU, MEMORY
)
```

It copies the web service's settings to `mv-worker` (with `MV_ROLE=worker`), deploys it from the web service's image (concurrency 1,
min 0, 1 h timeout, `$CONNECTOR`, gen2), lets `$RUN_SA` invoke it and sets `MV_WORKER_URL` on the web service. The worker accepts work
only from its own runtime account, which is the web service's too. Details: [WORKERS.md](WORKERS.md).

## 7. The render job (`mv-render`) and the presenter job (`mv-presenter`)

```bash
( set -euo pipefail; source deploy/env.sh
deploy/create-render-job.sh 200 2 4Gi           # PARALLELISM, CPU, MEMORY per task
gcloud run services update "$SERVICE" --region "$REGION" --update-env-vars MV_CLOUD_SLICE_S=4
if [ -n "$HF_SECRET" ]; then deploy/create-presenter-job.sh 8 32Gi; fi   # only for Academy presenter lessons
)
```

`create-render-job.sh` creates `mv-render` from the web service's image with the database and Ent Tools settings (1 retry per task,
1 h), lets `$RUN_SA` run it, and turns on cloud renders (`MV_RENDER_BACKEND=cloudrun`). `create-presenter-job.sh` builds
`Dockerfile.presenter`, pushes it to `$AR/mv-presenter`, and deploys `mv-presenter` (one task, no retries, 6 h, `HF_KEY` and
`ELEVENLABS_API_KEY` from Secret Manager). Set `MV_PRESENTER_MAX_USD` on the web service to cap one lesson (default $150).

## 8. Check the install

Run these from your workstation (you have `run.invoker`), against the Cloud Run URL; through the gateway's address a script gets the
sign-in page instead. On a local install ([../CONTRIBUTING.md](../CONTRIBUTING.md#run-it-in-docker-with-postgres)) use the
local version of these checks in [../CONTRIBUTING.md](../CONTRIBUTING.md#check-the-local-install) instead.

Make a key. Signed in through the gateway: **Connect an agent** in the app. Before the gateway is set up (while
`MV_TRUST_FORWARDED=observe`), as an admin named in `ADMINS`:

```bash
( set -euo pipefail; source deploy/env.sh
test ! -e "$MVF-key" || { echo "~/.mvai-$PROJECT-key exists: finish (or re-run) the last block of this section first, which revokes it" >&2; exit 1; }
URL=$(gcloud run services describe "$SERVICE" --region "$REGION" --format 'value(status.url)')
TH=$(token_header); KH=$(mktemp); KR=$(mktemp); chmod 600 "$KH" "$KR"; trap 'rm -f "$TH" "$KH" "$KR"' EXIT   # no token or key on a command line
curl -sf -H @"$TH" "$URL/health"; echo                                    # {"ok":true,"db":true,"storage":"gcs",...}
CODE=$(curl -s -o "$KR" -w '%{http_code}' -H @"$TH" -H "X-Forwarded-Email: ${ADMINS%%,*}" -H "Content-Type: application/json" \
  -X POST "$URL/api/v1/keys" -d '{"name":"install-check"}')
test "$CODE" = 201 || { echo "making the key failed (HTTP $CODE). 401 after section 9: make it in the app (Connect an agent)" >&2; exit 1; }
(umask 077; python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['key'])" "$KR" > "$MVF-key.new"); mv "$MVF-key.new" "$MVF-key"
printf 'X-API-Key: %s\n' "$(cat "$MVF-key")" > "$KH"
curl -sf -H @"$TH" -H @"$KH" "$URL/api/v1/video-types" | python3 -c "import json,sys; print(len(json.load(sys.stdin)), 'video types')"   # 11
curl -sf -H @"$TH" -H @"$KH" "$URL/api/v1/connect" | head -c 300; echo   # the MCP address and headers for agents
curl -sf -H @"$TH" -H @"$KH" -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -X POST "$URL/mcp" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | python3 -c "import json,sys
j = next(json.loads(l.removeprefix('data:')) for l in sys.stdin if l.lstrip().startswith(('{', 'data:')))   # JSON, or one SSE event
print(len(j['result']['tools']), 'tools')"                                 # 28
JOB=$(curl -sf -H @"$TH" -H @"$KH" -H "Content-Type: application/json" -X POST "$URL/api/v1/walkthroughs" \
  -d @examples/install-check/walkthrough.json | python3 -c "import json,sys; print(json.load(sys.stdin)['job_id'])")
echo "$JOB" > "$MVF-check-job"
for i in $(seq 60); do                                                    # done when all_renders_done is true (about a minute)
  D=$(curl -sf -H @"$TH" -H @"$KH" "$URL/api/v1/jobs/$JOB" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('all_renders_done'), d.get('status'))")
  echo "$D"; case "$D" in True*) break;; esac; sleep 10
done
case "$D" in True*) ;; *) echo "not ready after 10 minutes: open the job in the app, then run the last block of this section" >&2; exit 1;; esac
)
```

While it builds and renders (or after), check where it ran. This walkthrough comes with its spec, so the web service builds it
itself; the worker pool builds uploads that need analysing (songs, decks, narrations), so here only check that the pool is ready:

```bash
( set -euo pipefail; source deploy/env.sh
gcloud run services describe mv-worker --region "$REGION" --format 'value(status.conditions[0].status)'   # the worker pool is ready: True
gcloud run jobs executions list --job mv-render --region "$REGION" --limit 3                   # the render ran as a job: a new execution
gcloud storage buckets list --filter "name~^${BUCKET_PREFIX:?}" --format 'value(name,public_access_prevention,uniform_bucket_level_access)'
)                                                                                                # your bucket: enforced, True
```

Then the share link and the key's revocation. Run this block even if the first one stopped part way: it revokes the key in any case.

```bash
( set -euo pipefail; source deploy/env.sh
test -s "$MVF-key" || { echo "no ~/.mvai-$PROJECT-key: no key to revoke (run the first block of this section)" >&2; exit 1; }
URL=$(gcloud run services describe "$SERVICE" --region "$REGION" --format 'value(status.url)')
TH=$(token_header); KH=$(mktemp); chmod 600 "$KH"; trap 'rm -f "$TH" "$KH"' EXIT
printf 'X-API-Key: %s\n' "$(cat "$MVF-key")" > "$KH"
# the share check: if it cannot run (no job, or the film is not rendered), it is skipped and the key is revoked all the same
if test -s "$MVF-check-job" && SH=$(curl -sf -H @"$TH" -H @"$KH" -H "Content-Type: application/json" \
     -X POST "$URL/api/v1/jobs/$(cat "$MVF-check-job")/share" -d '{"days":1}'); then
  LINK=$(echo "$SH" | python3 -c "import json,sys; print(json.load(sys.stdin)['url'])"); echo "$LINK"
  TOKEN=$(echo "$SH" | python3 -c "import json,sys; print(json.load(sys.stdin)['token'])")
  # opened at the Cloud Run URL, so your token never goes to another address (the link may name the gateway's)
  curl -s -o /dev/null -w '%{http_code}\n' -H @"$TH" "$URL/share/$TOKEN"     # 200 (see below)
  curl -sf -H @"$TH" -H @"$KH" -X DELETE "$URL/api/v1/shares/$TOKEN"; echo
  curl -s -o /dev/null -w '%{http_code}\n' -H @"$TH" "$URL/share/$TOKEN"     # 404: revoked
else echo "no share link checked (no job, or its film is not rendered): revoking the key"; fi
P=$(cut -c1-12 "$MVF-key")
curl -s -o /dev/null -w '%{http_code}\n' -H @"$TH" -H @"$KH" -X DELETE "$URL/api/v1/keys/$P"       # 403: a key cannot revoke itself
curl -sf -H @"$TH" -H "X-Forwarded-Email: ${ADMINS%%,*}" -X DELETE "$URL/api/v1/keys/$P" ||       # the person revokes it
  { echo "revoking failed. After section 9, revoke the key named install-check in the app, then delete ~/.mvai-$PROJECT-key" >&2; exit 1; }; echo
curl -s -o /dev/null -w '%{http_code}\n' -H @"$TH" -H @"$KH" "$URL/api/v1/me"                     # 401
rm -f "$MVF-key" "$MVF-check-job"
)
```

The share link uses the address of the request that made it. Made against the Cloud Run URL before the gateway exists, it needs
`run.invoker`, which is why the block sends your token. After section 9 (`MV_APP_URL` set) links point at the gateway's address.

## 9. The sign-in gateway

Run this after section 8: section 8 makes and revokes its key as the admin through `X-Forwarded-Email`, which works only while
`MV_TRUST_FORWARDED=observe`. Once this section is done, people make and revoke their keys in the app (**Connect an agent**).

People reach MVAI through a gateway that signs them in, calls the service with its own Google ID token and adds
`X-Forwarded-Email`. What exists today:
- **The SHELL gateway** serves apps in SHELL's own project, registered in its App Directory. For a service in another project, ask
  the platform team whether the gateway can front it; do not use `publish-app` for MVAI (section 10).
- **Any proxy you run** that does the same (signs people in, calls Cloud Run as a service account, sets `X-Forwarded-Email`).
- **Identity-Aware Proxy** on Cloud Run (the `--iap` setting of a Cloud Run service) is not supported yet: IAP names the person in
  `X-Goog-Authenticated-User-Email` with a signed assertion, which MVAI does not read (not done yet).

Put the gateway's service account, the app's address and the gateway's domain in `deploy/local.env` (`GATEWAY_SA`, `APP_URL`,
`GATEWAY_DOMAIN`), then:

```bash
( set -euo pipefail; source deploy/env.sh
: "${GATEWAY_SA:?set GATEWAY_SA in deploy/local.env}" "${APP_URL:?set APP_URL}" "${GATEWAY_DOMAIN:?set GATEWAY_DOMAIN}"
[[ $GATEWAY_SA =~ ^[a-z0-9-]+@[a-z0-9.-]+$ ]] || { echo "GATEWAY_SA: a service account e-mail" >&2; exit 1; }
[[ $APP_URL =~ ^https://[a-z0-9.-]+$ ]] || { echo "APP_URL: https:// and a host name, nothing after it (no / or path)" >&2; exit 1; }
[[ $GATEWAY_DOMAIN =~ ^[a-z0-9-]+(\.[a-z0-9-]+)+$ ]] || { echo "GATEWAY_DOMAIN: a domain only, e.g. app.example.ca (no https://, no *.)" >&2; exit 1; }
DOMAIN_RE=$(printf %s "$GATEWAY_DOMAIN" | sed 's/[.]/\\./g')
gcloud run services add-iam-policy-binding "$SERVICE" --region "$REGION" --member "serviceAccount:$GATEWAY_SA" --role roles/run.invoker
gcloud run services update "$SERVICE" --region "$REGION" --update-env-vars "^|^MV_APP_URL=$APP_URL|MV_GATEWAY_HOST_RE=^[a-z0-9-]+\.$DOMAIN_RE\$"
)
```

Sign in through the gateway as an admin and open `<APP_URL>/api/v1/admin/principals` in your browser: it lists the principals seen sending
`X-Forwarded-Email` (each as the e-mail of its token, or its numeric id when the token has no e-mail). Put the gateway's entries in
`GATEWAY_PRINCIPALS` in `deploy/local.env`, separated by `;`, then trust only them:

```bash
( set -euo pipefail; source deploy/env.sh
: "${GATEWAY_PRINCIPALS:?set GATEWAY_PRINCIPALS in deploy/local.env}"
[[ $GATEWAY_PRINCIPALS =~ ^[A-Za-z0-9@._-]+(\;[A-Za-z0-9@._-]+)*$ ]] || { echo "GATEWAY_PRINCIPALS: e-mails or numeric ids separated by ; (nothing else)" >&2; exit 1; }
gcloud run services update "$SERVICE" --region "$REGION" --update-env-vars "^|^MV_TRUST_FORWARDED=gateway|MV_GATEWAY_PRINCIPALS=$GATEWAY_PRINCIPALS"
deploy/create-worker.sh 20 4 8Gi                # the worker and the jobs copy the web service's settings only when their scripts run
deploy/create-render-job.sh 200 2 4Gi
if [ -n "$HF_SECRET" ]; then deploy/create-presenter-job.sh 8 32Gi; fi
)
```

From then on a forwarded e-mail from anyone else is ignored. Open a share link (section 8) in a private window at the gateway's
address: it plays without signing in.

## 10. Republish

After the first install, redeploy from the repository's root:

```bash
( set -euo pipefail; source deploy/env.sh
deploy/republish.sh
)
```

It reads `deploy/local.env` and stops without it. It rebuilds the image from the current commit and rolls out the web service, `mv-worker`, `mv-presenter` and `mv-render`
without touching their settings, and it exits with an error if a rollout is not confirmed. Do not redeploy with a command that
replaces the settings: a `run deploy` with a partial `--env-vars-file`, or SHELL's `publish-app`, drops what it does not name.
See [../DEPLOY.md](../DEPLOY.md).
