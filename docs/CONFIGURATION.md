# Configuration reference

Every environment variable that MVAI reads, grouped by the component that reads it. Defaults are the values in the code when
the variable is unset. Values are never shown here for secrets: only their names and where they should come from.

Some defaults in the code point at the original deployment (its GCP project, bucket names, service accounts and app addresses).
They are written here as placeholders such as `<your GCP project>`. Set your own values; the original deployment's values are set
in `Dockerfile`, `Dockerfile.presenter` and the deploy scripts in `deploy/`.

`scripts/check_docs.py` checks this file against the code: every variable named here must exist in the code, and every variable
that `app/*.mjs` reads must be named here.

Legend for the **Secret** column: **yes** = a credential (keep it in Secret Manager, never in a plain env var, a file in the repo,
a log or a job record); **no** = plain configuration.

## Components at a glance

| Component | Entry point | Runs as |
|---|---|---|
| Web service | `app/server.mjs` | Cloud Run service (and, with `MV_ROLE=worker`, the build-worker pool `mv-worker`) |
| Storage | `app/store.mjs` | inside the web service, workers and jobs |
| Database | `app/db.mjs` | inside the web service, workers and jobs |
| Cloud render job | `app/render-worker.mjs` | Cloud Run Job `mv-render`, one task per time slice |
| Presenter job | `app/presenter-worker.mjs` | Cloud Run Job `mv-presenter` (image `Dockerfile.presenter`), or a local child process |
| Python pipeline | `pipeline/*.py`, `engine/cover.py`, `engine/review.sh`, `engine/share.sh` | child processes of the service or a worker |
| Presenter pipeline | `presenter/academy/*.py` | child processes of `app/presenter-worker.mjs` |

## Web service (`app/server.mjs`)

### Process, paths and capacity

| Name | Default | What it does | Secret | Source |
|---|---|---|---|---|
| `PORT` | `8080` | HTTP port. Cloud Run sets it. | no | platform / `Dockerfile` |
| `JOBS_DIR` | `<repo>/jobs` | Local scratch directory for job files. With `MV_STORAGE=gcs` it is a cache; the bucket and database hold every job. | no | `Dockerfile` (`/app/jobs`) |
| `PYTHON` | `<repo>/.venv/bin/python` if it exists, else `python3` | Python interpreter for `pipeline/*.py`. | no | `Dockerfile` |
| `PRESENTER_PYTHON` | value of `PYTHON` | Python 3.12 interpreter of the presenter track (`presenter/`). | no | `Dockerfile.presenter` |
| `MV_BUILD` | `K_REVISION`, else a timestamp | Build id: the service-worker cache version and the `build` field of feedback. | no | plain env (optional) |
| `K_REVISION` | (set by Cloud Run) | Fallback for `MV_BUILD`. | no | platform |
| `MV_ROLE` | `web` | `worker` makes this container a build worker: it serves only `POST /_work` and `GET /healthz` (plus loopback). Any other value means the web service. `Dockerfile.presenter` sets `presenter`, which `app/server.mjs` treats as `web`. | no | `deploy/create-worker.sh` sets `worker` |
| `MAX_RENDERS` | `max(1, floor(CPUs / 8))` | Films that render at once in this container. | no | `Dockerfile` (`1`) |
| `RENDER_WORKERS` | `max(2, min(12, floor(CPUs / MAX_RENDERS) - 1))` | Headless-browser workers per film. | no | `Dockerfile` (`6`) |
| `MAX_ANALYSES` | `max(1, min(4, floor(CPUs / 4)))` | Analyses (transcribe, TTS, storyboard, build) at once when there is no build-worker pool. | no | plain env; `deploy/create-worker.sh` sets `1` on workers |
| `MV_BG_PARALLEL` | `1` | Background passes (review sheets, share copy, cover) at once. | no | plain env |
| `MV_BG_CPUS` | `2` | Cores the background passes are pinned to (also passed to children as `MV_FFMPEG_THREADS`). | no | plain env |
| `MV_SCRATCH_IDLE_MIN` | `60` | Minutes after the last use before a finished job is evicted from local scratch. | no | plain env |
| `MV_SCRATCH_MAX_GB` | `4` | Scratch size limit; past it the least recently used finished jobs are evicted first. | no | plain env |
| `MV_SSE_PER_JOB` | `20` | Open event streams (`/api/jobs/:id/events`) per job; the oldest close first. | no | plain env |
| `MV_SSE_MAX_MS` | `600000` (10 min) | Longest life of one event stream (plus up to 60 s jitter); the browser reconnects. | no | plain env |

### Identity, access and keys

| Name | Default | What it does | Secret | Source |
|---|---|---|---|---|
| `MV_REQUIRE_KEY` | off | `1` = lockdown: the REST API needs an API key or a signed-in person, `/mcp` needs an API key (or loopback), job files need an identified caller. | no | plain env |
| `MV_API_KEYS` | empty | Static API keys, comma-separated `key:name`. Hashed at start-up; the owner is `apikey:<name>`. Prefer database keys (`POST /api/keys`). | **yes** | Secret Manager |
| `MV_ADMINS` | empty | Comma-separated e-mail addresses of admins (see all jobs, keys, feedback; create service keys; exempt from the spend limit). | no | plain env |
| `MV_TRUST_FORWARDED` | `observe` | When `X-Forwarded-Email` is believed. `observe`: always, and each new calling principal is logged. `gateway`: only when the verified Cloud Run caller is in `MV_GATEWAY_PRINCIPALS`. Use `gateway` in production. | no | plain env |
| `MV_GATEWAY_PRINCIPALS` | empty | Comma- or semicolon-separated principals of the gateway: the e-mail in its Cloud Run ID token, or the token's numeric subject when it has no e-mail (as `GET /api/v1/admin/principals` lists them). Also gates Entra tokens. | no | plain env |
| `MV_ENTRA_TENANT_ID` | empty | Microsoft Entra tenant for browser single sign-on. Both Entra variables must be set to turn it on. | no | plain env |
| `MV_ENTRA_CLIENT_ID` | empty | Entra application (client) id; the ID token's audience. | no | plain env |
| `MV_LOCAL_USER` | `local` | Identity given to loopback callers (the headless renderer, local testing). Loopback is always admin. | no | plain env |
| `MV_GATEWAY_KEYS` | off | `1` = the gateway passes API-key requests through on `/mcp` and `/api/*`; connection info then points agents at `MV_APP_URL` instead of `MV_DIRECT_URL`. | no | plain env |
| `MV_APP_URL` | the address of the latest request | The app's public address: share links, the CA-bundle link and connection info. Set it once the gateway address is known. | no | plain env |
| `MV_DIRECT_URL` | the address of the latest request | The Cloud Run address agents call (with a Google ID token) while `MV_GATEWAY_KEYS` is off. Known after the first deploy. | no | plain env |
| `MV_GATEWAY_HOST_RE` | none (`X-Original-Host` is ignored) | Regular expression of the hosts the gateway may name in `X-Original-Host`; links then point back through that host. | no | plain env |
| `PUBLIC_URL` | derived from `X-Original-Host` (gateway hosts only), else `X-Forwarded-Host` / `Host` | Base for absolute links in API answers. | no | plain env (optional) |

### Ent Tools, ElevenLabs and TLS

| Name | Default | What it does | Secret | Source |
|---|---|---|---|---|
| `ENT_TOOLS_URL` | none | Ent Tools gateway base URL (Claude, images, ElevenLabs proxy). | no | plain env |
| `ENT_TOOLS_API_KEY` | none | Ent Tools API key. Children inherit it. | **yes** | should be Secret Manager (see [Secrets](#secrets)) |
| `ELEVENLABS_API_KEY` | none | Fallback ElevenLabs account, used directly when Ent Tools reports `quota_exceeded` (voice list in the service; TTS in `pipeline/eleven.py`). | **yes** | Secret Manager `mvai-elevenlabs-api-key` |
| `MV_CA_BUNDLE` | `<repo>/deploy/goa-ca-bundle.pem` (set at start-up when unset, so children inherit it) | Extra CA bundle the Python pipeline trusts for Ent Tools. | no | `Dockerfile` |
| `NODE_EXTRA_CA_CERTS` | none | The same bundle for Node's own TLS. | no | `Dockerfile`, `Dockerfile.presenter` |

### Build-worker pool (see `docs/WORKERS.md`)

| Name | Default | What it does | Secret | Source |
|---|---|---|---|---|
| `MV_WORKER_URL` | empty (builds run in this container) | URL of the `mv-worker` service; set means analyses are dispatched there. Ignored when `MV_ROLE=worker`. | no | set by `deploy/create-worker.sh` |
| `MV_WORKER_MAX` | `20` | Builds dispatched at once to the pool. | no | set by `deploy/create-worker.sh` |
| `MV_WORKER_PER_PERSON` | `4` | Builds one person may hold in the pool at once. | no | plain env |
| `MV_WORKER_CALLERS` | the worker's own runtime account (metadata server) | On a worker: the caller principals allowed to `POST /_work`. The web service runs as the same account, so the default fits. | no | plain env (optional) |
| `MV_WORKER_ALLOW_LOCAL` | off | `1` lets a loopback caller use `/_work` (local testing). | no | plain env |
| `MV_WORKER_TOKEN` | none (the metadata server makes a Google ID token) | Fixed bearer token sent to the worker; local testing only. | **yes** | local shell only |

### Cloud renders (Cloud Run Job `mv-render`)

| Name | Default | What it does | Secret | Source |
|---|---|---|---|---|
| `MV_RENDER_BACKEND` | local | `cloudrun` renders films on the Cloud Run Job (needs `MV_STORAGE=gcs` and `DATABASE_URL`). | no | plain env |
| `MV_RENDER_JOB` | `mv-render` | Name of the render job. | no | plain env |
| `MV_CLOUD_MAX_TASKS` | `20` | Most tasks (slices) for one film. | no | plain env |
| `MV_CLOUD_SLICE_S` | `8` | Target seconds of film per slice. | no | plain env |
| `MV_GCP_PROJECT` | the project the service runs in (metadata server) | Project for the Cloud Run Admin API, Cloud Storage and Google TTS. | no | plain env |
| `MV_GCP_REGION` | `northamerica-northeast1` | Region of the render and presenter jobs. | no | plain env |
| `MV_GCS_ACCESS_TOKEN` | none (metadata server) | OAuth access token for local testing: used for Cloud Storage and the Cloud Run Admin API instead of the runtime account. | **yes** | local shell only (`gcloud auth print-access-token`) |

### Presenter lessons (Cloud Run Job `mv-presenter`)

| Name | Default | What it does | Secret | Source |
|---|---|---|---|---|
| `MV_PRESENTER_JOB` | `mv-presenter` | Name of the presenter job (used when storage is on; otherwise the run is a local child process). | no | plain env |
| `MV_PRESENTER_MAX_USD` | `150` | Largest `budget_usd` one lesson may be approved for. | no | plain env |

### Spend limits and price estimates

A person whose estimated spend today (Edmonton day) passes the limit cannot start new builds, drafts or renders until midnight;
running work finishes. Admins and `MV_LIMIT_EXEMPT` are exempt. Prices are estimates used only for this ledger.

| Name | Default | What it does | Secret | Source |
|---|---|---|---|---|
| `MV_LIMIT_USD_DAY` | `500` | Daily limit per person, USD. | no | plain env |
| `MV_LIMIT_USD_DAY_FOR` | empty | Per-person limits: `email=usd` pairs separated by `,` or `;`. | no | plain env |
| `MV_LIMIT_EXEMPT` | empty | E-mails exempt from the limit (`,` or `;`). | no | plain env |
| `MV_PRICE_TASK_S` | `0.000044` | One Cloud Run Jobs task second (2 vCPU, 4 GiB). | no | plain env |
| `MV_PRICE_TTS_1K` | `0.30` | ElevenLabs, per 1,000 characters voiced (cache hits are free). | no | plain env |
| `MV_PRICE_TTS_GOOGLE_1K` | `0.02` | Google TTS, per 1,000 characters. | no | plain env |
| `MV_PRICE_IMAGE` | `0.08` | One generated image. | no | plain env |
| `MV_PRICE_CLAUDE_IN_M` | `3` | Claude, per million input tokens. | no | plain env |
| `MV_PRICE_CLAUDE_OUT_M` | `15` | Claude, per million output tokens. | no | plain env |

## Storage (`app/store.mjs`)

| Name | Default | What it does | Secret | Source |
|---|---|---|---|---|
| `MV_STORAGE` | local only | `gcs` stores every job in Cloud Storage (per-person private buckets). | no | plain env, `Dockerfile.presenter` |
| `MV_BUCKET_PREFIX` | none: required with `MV_STORAGE=gcs` (new jobs fail with 503 without it) | Prefix of the per-person (and per-service) bucket names. | no | plain env |
| `MV_SHARED_BUCKET` | none: required with `MV_STORAGE=gcs` | The shared bucket (anonymous jobs, optional fallback). | no | plain env |
| `MV_BUCKET_LOCATION` | `northamerica-northeast1` | Location for buckets the service creates. | no | plain env |
| `MV_PER_USER_BUCKETS` | on | `0` puts every job in the shared bucket. | no | plain env |
| `MV_SHARED_FALLBACK` | off | `1` falls back to the shared bucket when a private bucket cannot be made or used. | no | plain env |
| `MV_SERVICE_MEMBER` | from the metadata server | IAM member granted on new buckets, e.g. `user:<you>` when running locally. | no | local shell |
| `MV_GCP_PROJECT` | `<your GCP project>` | Project for Cloud Storage (see above). | no | plain env |
| `MV_GCS_ACCESS_TOKEN` | none | Local-testing access token (see above). | **yes** | local shell only |

## Database (`app/db.mjs`)

| Name | Default | What it does | Secret | Source |
|---|---|---|---|---|
| `DATABASE_URL` | none (state falls back to `state.json` files; API keys, shares, feedback and cloud renders need it) | PostgreSQL connection string: job index, event log, API keys, share links, feedback, render tasks, presenter runs and ledger. | **yes** | should be Secret Manager (see [Secrets](#secrets)) |

## Cloud render job (`app/render-worker.mjs`)

The web service starts one execution per film and passes the per-film values as execution overrides. Cloud Run sets the
`CLOUD_RUN_*` values.

| Name | Default | What it does | Secret | Source |
|---|---|---|---|---|
| `MV_RENDER_ID` | none | Render id (rows in `mv_render_tasks`, segment names). | no | execution override |
| `MV_JOB_ID` | none | Job id. | no | execution override |
| `MV_STYLE` | none | Style to render. | no | execution override |
| `MV_BUCKET` | none | The job's bucket. | no | execution override |
| `MV_PREFIX` | none | The job's object prefix in that bucket. | no | execution override |
| `MV_FPS` | `30` | Frames per second. | no | execution override |
| `MV_DUR` | none | Film length, seconds. | no | execution override |
| `MV_SCALE` | `1` | `0.5` for preview quality. | no | execution override |
| `MV_CRF` | `16` | x264 CRF (`24` preview, `18` smooth, `16` full). | no | execution override |
| `MV_SAMPLES` | off | Keyframe sample interval (seconds) for the live preview. | no | execution override |
| `MV_WORKERS` | `2` | Browser workers in a slice without video. | no | execution override |
| `MV_VIDEO_WORKERS` | `1` | Browser workers in a slice with video clips. | no | execution override |
| `MV_SLICES` | none (task index = slice) | Retry: comma-separated slice numbers to render again. | no | execution override |
| `MV_SLICE_COUNT` | none | Total slices when `MV_SLICES` is set. | no | execution override |
| `CLOUD_RUN_TASK_INDEX` | `0` | This task's index. | no | platform |
| `CLOUD_RUN_TASK_COUNT` | `1` | Number of tasks. | no | platform |
| `CLOUD_RUN_TASK_ATTEMPT` | `0` | Retry attempt (a retry renders with one worker). | no | platform |
| `MV_LOCAL_DIR` | none | Dry run: read the job from this directory; no bucket, no Postgres. | no | local testing |
| `MV_LOCAL_TMP` | `/tmp/mv-local-job` | Working directory of a dry run. | no | local testing |
| `MV_LOCAL_OUT` | `/tmp/seg.mp4` | Output segment of a dry run. | no | local testing |
| `DATABASE_URL` | none | Progress rows (see Database). | **yes** | job configuration (see [Secrets](#secrets)) |
| `MV_GCP_PROJECT` | `<your GCP project>` | Cloud Storage project. | no | image |

There is no creation script for `mv-render` in this repo; `deploy/republish.sh` only updates its image and account. Its
environment is set where the job was created.

## Presenter job (`app/presenter-worker.mjs`)

| Name | Default | What it does | Secret | Source |
|---|---|---|---|---|
| `MV_JOB_ID` | none | The lesson's job id. | no | execution override / child env |
| `MV_PRES_RUN` | `r1` | Run id (`r1`, `r2`, ...). | no | execution override |
| `MV_PRES_PHASE` | `produce` | `prepare` (narration, timing, plan; no spending), `produce`, `render`, `retone` or `retake`. | no | execution override |
| `MV_PRES_BUDGET_USD` | `0` | Approved Higgsfield budget for the whole lesson; `produce` and `retake` refuse to start without one. Passed to Python as `ACADEMY_BUDGET_USD`. | no | execution override |
| `MV_PRES_PARTS` | one presenter part in `lesson/` | JSON list of the lesson's parts. | no | execution override |
| `MV_PRES_RETAKE` | none | JSON retake request (`pieces`, `max_new_takes`, `reason`, `pose_continuity`); read by `presenter/academy/mvai_job.py`. | no | execution override |
| `HF_KEY` | none | Higgsfield API key (lip-sync). Required for `produce` and `retake`. | **yes** | Secret Manager `mvai-higgsfield-key` |
| `PRESENTER_PYTHON` | `PYTHON`, else `<repo>/.venv/bin/python` | Python for `presenter/academy`. | no | `Dockerfile.presenter` |
| `PYTHON` | (see above) | Fallback for `PRESENTER_PYTHON`. | no | `Dockerfile.presenter` |
| `JOBS_DIR` | `/tmp/jobs` | Where the job is pulled to. | no | `Dockerfile.presenter`, `deploy/create-presenter-job.sh` |
| `MV_LOCAL_DIR` | none | Local run: the job directory (the service sets it when storage is off). | no | child env |
| `ACADEMY_HF_BIN` | `<repo>/node_modules/.bin/hyperframes` if present, else `npx hyperframes@<pinned>` | HyperFrames CLI used to render. | no | plain env (optional) |
| `DATABASE_URL`, `ENT_TOOLS_URL`, `ENT_TOOLS_API_KEY`, `ELEVENLABS_API_KEY`, `MV_STORAGE`, `MV_GCP_PROJECT`, ... | | Copied from the web service by `deploy/create-presenter-job.sh`. | mixed | see [Secrets](#secrets) |

## Python pipeline (`pipeline/*.py`, `engine/`)

| Name | Default | What it does | Component | Secret | Source |
|---|---|---|---|---|---|
| `ENT_TOOLS_URL` | none | Ent Tools base URL. | `pipeline/tts.py`, `pipeline/eleven.py`, `pipeline/draft.py`, `pipeline/deck_build.py`, `pipeline/storyboard.py`, `presenter/academy/voice.py` | no | inherited |
| `ENT_TOOLS_API_KEY` | none | Ent Tools key. | same | **yes** | inherited (should be Secret Manager) |
| `ELEVENLABS_API_KEY` | none | Direct ElevenLabs fallback on `quota_exceeded`. | `pipeline/eleven.py` | **yes** | Secret Manager `mvai-elevenlabs-api-key` |
| `MV_CA_BUNDLE` | none (the service sets it) | CA bundle loaded for Ent Tools calls. | pipeline modules above | no | inherited |
| `MV_DRAFT_MODEL` | `claude-sonnet-5-5` | Claude model that drafts walkthrough specs. | `pipeline/draft.py` | no | plain env |
| `MV_IMAGE_MODEL` | `gpt-image-2.5-sunburst-nexus` | Image model for generated illustrations. | `pipeline/deck_build.py` | no | plain env |
| `MV_IMAGE_QUALITY` | `medium` | Image quality. | `pipeline/deck_build.py` | no | plain env |
| `MV_TTS_PARALLEL` | `4` | Scenes voiced at once. | `pipeline/deck_build.py` | no | plain env |
| `MV_GCP_PROJECT` | `GOOGLE_CLOUD_PROJECT`, else none (no billing project header) | Project billed for Google TTS. | `pipeline/voice_google.py` | no | image |
| `MV_GOOGLE_REGION` | `northamerica-northeast1` | Google TTS region (`google-ca` = Montréal). | `pipeline/voice_google.py` | no | plain env |
| `MV_GOOGLE_ACCOUNT` | gcloud's active account | Account for `gcloud auth print-access-token` when there is no metadata server and no token (local only). | `pipeline/voice_google.py` | no | local shell |
| `MV_GOOGLE_ACCESS_TOKEN` | none (metadata server) | Access token for Google TTS off Cloud Run. | `pipeline/voice_google.py` | **yes** | local shell only |
| `MV_GOOGLE_TTS_MODEL` | `gemini-3.1-flash-tts-preview` | Primary Google TTS model (falls back to `gemini-2.5-flash-tts`). | `pipeline/voice_google.py` | no | plain env |
| `MV_GOOGLE_VOICE_LANGUAGE` | `en-US` | Language code for Google voices. | `pipeline/voice_google.py` | no | plain env |
| `MV_GOOGLE_TTS_CHUNK` | `1200` | Characters per Google TTS request. | `pipeline/voice_google.py` | no | plain env |
| `MV_GOOGLE_TTS_PARALLEL` | `4` | Google TTS requests at once. | `pipeline/voice_google.py` | no | plain env |
| `MV_ALIGN_MODEL` | `base` if cached, else `medium` | faster-whisper model that times Google narration. | `pipeline/voice_google.py` | no | plain env |
| `MV_ALIGN_SHIFT` | per-model table | Seconds added to word times. | `pipeline/voice_google.py` | no | plain env |
| `MV_ALIGN_THREADS` | `4` | CPU threads for alignment. | `pipeline/voice_google.py` | no | plain env |
| `HF_HOME` | `~/.cache/huggingface` | Hugging Face model cache (whisper models baked into the image). | `pipeline/voice_google.py` | no | `Dockerfile`, `Dockerfile.base` |
| `MV_FFMPEG_THREADS` | `2` | ffmpeg threads for background passes (set by the service from `MV_BG_CPUS`). | `engine/cover.py`, `engine/review.sh`, `engine/share.sh` | no | child env |

## Presenter pipeline (`presenter/academy/*.py`)

Set by `app/presenter-worker.mjs` for each Python step.

| Name | Default | What it does | Secret | Source |
|---|---|---|---|---|
| `ACADEMY_WORK` | the `work` directory under `presenter/` | Work directory: one ledger and cache for the lesson. | no | child env |
| `ACADEMY_BUDGET_USD` | `0` (no spending) | Budget cap enforced by `presenter/academy/hf.py`. | no | child env |
| `ACADEMY_TAG` | empty | Suffix (narration hash) on request tags, so a request is resumed only for the audio it was made from. | no | child env |
| `ACADEMY_HF_BIN` | `npx hyperframes@<pinned>` | HyperFrames CLI. | no | child env |
| `HF_KEY` | none | Higgsfield key (`presenter/academy/hf.py`). | **yes** | Secret Manager `mvai-higgsfield-key` |
| `MV_PRES_RETAKE` | `{}` | Retake request (see above). | no | child env |
| `HYPERFRAMES_NO_TELEMETRY`, `DO_NOT_TRACK`, `HYPERFRAMES_NO_UPDATE_CHECK` | `1` | Turn off HyperFrames telemetry and update checks. | no | `Dockerfile`, `Dockerfile.presenter`, `presenter/academy/mvai_job.py` |
| `HYPERFRAMES_CACHE_DIR` | (HyperFrames default) | HyperFrames cache baked into the presenter image. | no | `Dockerfile.presenter` |

## Image defaults

| Image | Sets |
|---|---|
| `Dockerfile.base` (`motion-video-base`) | `PLAYWRIGHT_BROWSERS_PATH`, `HF_HOME`, `DEBIAN_FRONTEND` |
| `Dockerfile` (service, `mv-worker`, `mv-render`) | `NODE_EXTRA_CA_CERTS`, `MV_CA_BUNDLE`, `PORT=8080`, `PYTHON`, `JOBS_DIR`, `HF_HOME`, `MAX_RENDERS=1`, `RENDER_WORKERS=6`, `NODE_ENV=production`, HyperFrames telemetry off |
| `Dockerfile.presenter` (`mv-presenter`) | `NODE_EXTRA_CA_CERTS`, `MV_CA_BUNDLE`, `PRESENTER_PYTHON`, `PYTHON`, `MV_STORAGE=gcs`, `NODE_ENV=production`, `MV_ROLE=presenter`, `JOBS_DIR=/tmp/jobs`, `HF_HOME`, `HYPERFRAMES_CACHE_DIR`, HyperFrames telemetry off |

The images carry no deployment values: the project, buckets, admins, limits and addresses are plain env vars on the service.

## Secrets

| Name | Used by | Mounted today | Recommended |
|---|---|---|---|
| `ELEVENLABS_API_KEY` | service, `mv-worker`, `mv-presenter` | Secret Manager `mvai-elevenlabs-api-key` (`deploy/republish.sh`, `deploy/create-worker.sh`, `deploy/create-presenter-job.sh`) | keep |
| `HF_KEY` | `mv-presenter` | Secret Manager `mvai-higgsfield-key` (`deploy/create-presenter-job.sh`) | keep |
| `DATABASE_URL` | service, `mv-worker`, `mv-render`, `mv-presenter` | **plain env** on the service | Secret Manager reference |
| `ENT_TOOLS_API_KEY` | service, `mv-worker`, `mv-presenter`, Python children | **plain env** on the service | Secret Manager reference |
| `MV_API_KEYS` | service | not set in the original deployment (keys live in the database, hashed) | Secret Manager if used |
| `MV_WORKER_TOKEN`, `MV_GCS_ACCESS_TOKEN`, `MV_GOOGLE_ACCESS_TOKEN` | local testing | never on Cloud Run (the metadata server provides tokens) | local shell only; never commit |

**Known issue.** `DATABASE_URL` and `ENT_TOOLS_API_KEY` are plain environment variables on the web service (the platform's
`publish-app --database` injects them that way). `deploy/create-worker.sh` and `deploy/create-presenter-job.sh` copy every
plain env var of the service into a temporary env-vars file and deploy `mv-worker` and `mv-presenter` with it, so both credentials
are also plain env on those two resources. Anyone with `run.services.get` / `run.jobs.get` can read them. Recommended: store both in
Secret Manager, grant only the runtime service account `roles/secretmanager.secretAccessor`, mount them with `--update-secrets`
(or `--set-secrets`) on the service, the worker and both jobs, and exclude them from the env-vars file the two scripts write.
Note that on the original platform the database password is rotated by `publish-app --database`, which is why
`deploy/republish.sh` never touches env vars.

The code never prints these values. Do not put them in job specs, feedback, logs or this repo.
