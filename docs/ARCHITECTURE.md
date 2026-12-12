# MVAI architecture

MVAI turns a script, a song or a structured spec into a narrated 1080p film. People use it through a web app; agents use it
through a REST API and an MCP server. This document describes how the service is built and run on Google Cloud: the deployable
units, identity and API keys, storage, the database, how work scales out, the external services, secrets, sharing and spend.
Every environment variable is listed in [CONFIGURATION.md](CONFIGURATION.md); every route and MCP tool in
[API-REFERENCE.md](API-REFERENCE.md); installation is in [INSTALL-GOA.md](INSTALL-GOA.md).

Placeholders: `<project>` is the GCP project, `<region>` its region (the original deployment uses `northamerica-northeast1`, so
data stays in Canada), `<run-sa>` the service account MVAI runs as.

## 1. The pieces

```mermaid
flowchart LR
  U[People: web app] --> G[Sign-in gateway<br/>SSO, X-Forwarded-Email]
  A[Agents: REST / MCP<br/>X-API-Key] --> G
  G --> W[Web service<br/>app/server.mjs]
  W --> DB[(PostgreSQL<br/>jobs, events, keys, shares)]
  W --> B[(Cloud Storage<br/>one private bucket per person)]
  W -- "POST /_work (lease)" --> K[mv-worker pool<br/>builds and analyses]
  W -- "jobs/mv-render:run (N tasks)" --> R[mv-render job<br/>render slices]
  W -- "jobs/mv-presenter:run" --> P[mv-presenter job<br/>paid lip-sync, HyperFrames]
  K & R & P --> B
  K & R & P --> DB
  W & K & P --> X[Ent Tools gateway<br/>Claude, ElevenLabs, images]
  P --> H[Higgsfield<br/>lip-sync video]
```

| Unit | Kind | Image | Runs | Scale |
|---|---|---|---|---|
| Web service (`shell-app-<name>-motion-video`) | Cloud Run service | `Dockerfile` on `motion-video-base` (`Dockerfile.base`: Node 22, Python, ffmpeg, Chromium headless shell, Whisper) | `node app/server.mjs`: the UI, REST, MCP, the job queue, small renders | one instance (`min 1, max 1`), CPU always allocated, 8 vCPU / 16 GiB |
| `mv-worker` | Cloud Run service | the web image, `MV_ROLE=worker` | `POST /_work`: one job's build or analysis per container | 0 to `MV_WORKER_MAX` (20) containers, concurrency 1, 4 vCPU / 8 GiB |
| `mv-render` | Cloud Run job | the web image | `app/render-worker.mjs`: one time slice of a film per task | up to `MV_CLOUD_MAX_TASKS` tasks per film, parallel |
| `mv-presenter` | Cloud Run job | `Dockerfile.presenter` (Ubuntu 24.04, ffmpeg 6.1, Python 3.12, MediaPipe, SyncNet, HyperFrames) | `app/presenter-worker.mjs`: an Academy presenter lesson's paid run | one task per approved run, 8 vCPU / 32 GiB, 6 h |

All four run as `<run-sa>` with a VPC connector (private-range egress); the worker and the jobs use the second-generation execution
environment, the web service Cloud Run's default. The connector lets them
reach the database and the internal gateway. `deploy/republish.sh` builds and rolls out all four from one commit
(see [INSTALL-GOA.md](INSTALL-GOA.md#10-republish)).

## 2. What happens to a job

**Walkthroughs, briefings, explainers, lessons (the deck engine).**
1. `create_walkthrough` (MCP) or `POST /api/v1/walkthroughs` stores the spec in the job folder and records the job in Postgres.
2. The build runs on the worker pool when `MV_WORKER_URL` is set (else in the web service): `pipeline/deck_build.py` voices every
   scene (ElevenLabs), times the words, fetches or generates images, and compiles `content/timeline.js`.
3. A render draws the film page (`films/<style>/index.html`, the engine in `engine/` and the kit in `engine/kits/`) frame by frame
   in headless Chromium. With `MV_RENDER_BACKEND=cloudrun` the film is cut into slices of `MV_CLOUD_SLICE_S` seconds and
   `mv-render` renders them in parallel; the web service joins them into `out/<style>.mp4`.
4. `get_video` reports progress; the finished film streams from the person's bucket.

**Films from audio (songs, narration).** The same flow with `pipeline/` analysis (beats, lyrics alignment, storyboard by Claude).

**Academy presenter lessons (`academy-presenter`).** A two-step job with a stop for the owner in between:
1. Prepare (no paid calls): voice the paragraphs, time the words, cut lip-sync pieces, build the graphics on still presenter
   tracks, estimate the cost. The job waits in `awaiting_approval`.
2. The owner hears the narration and approves a budget (`approve_presenter`). `mv-presenter` generates each piece with
   Higgsfield, gates every take (framing, audio match, lip-sync, lighting, frame edge, length), re-rolls failures, chooses takes by
   how well they meet at the cuts, stitches, renders with HyperFrames and validates. Every request is written to
   `mv_presenter_ledger` before it is waited on, so a restarted run never pays twice. The track is described in
   `presenter/README.md` and `docs/kits/academy-presenter.md`.

## 3. Identity and access

`identify()` in `app/server.mjs` decides who a request is, in this order:

1. **API key** (`X-API-Key`, or `Authorization: Bearer mvk_…`): the key's owner. A *delegate* service key may name the person
   it acts for (`X-Atlas-Person`, else `X-Forwarded-Email`). A key is never an admin.
2. **Gateway sign-in** (`X-Forwarded-Email`): trusted only from the gateway's own service account when
   `MV_TRUST_FORWARDED=gateway` (with `MV_GATEWAY_PRINCIPALS`); `observe` trusts it and logs who sent it.
3. **Entra ID token** (`X-Original-Authorization`, from the gateway).
4. **Loopback** (127.0.0.1, no forwarding header): an admin, for the renderer's own page loads.
5. **Anonymous** otherwise.

`MV_REQUIRE_KEY=1` (lockdown) refuses anonymous callers on the API and on job files, and lets MCP in only with a key or from
loopback. A key that does not exist or was revoked is refused everywhere, in any mode. Admins are listed in `MV_ADMINS`.

A person sees and changes only their own jobs (`canAccess`: admin, or owner). Every action is written to `mv_events` with the
actor and how they came in (`web`, `api`, `mcp`, `pipeline`).

## 4. API keys

- People create their own keys in the app (**Connect an agent**) or with `POST /api/v1/keys` while signed in; a key can never
  create another key. Admins create **service** keys (owner `service:<name>`), optionally **delegate** keys that act for the
  person named in each request.
- A key is `mvk_` + 24 random bytes. Only its SHA-256 is stored (`mv_api_keys`), with a 12-character prefix to recognise it;
  the full key is shown once.
- Revoke by prefix (`DELETE /api/v1/keys/<prefix>`): the owner, the key's creator or an admin. `last_used` is kept to the minute.
- Static keys can also be set in `MV_API_KEYS` (`key:name,…`, owner `apikey:<name>`) for bootstrapping.

The full walk-through for agents is [API-KEYS.md](API-KEYS.md).

## 5. MCP server

`POST /mcp` is a stateless Streamable HTTP MCP endpoint (`app/mcp.mjs`, `@modelcontextprotocol/sdk`): every request gets a fresh
server bound to the caller's identity, so the tools act as that person. The 28 tools cover the film jobs, walkthroughs and their
specs, the video types and their screens (`get_video_type`, `get_screens`), checks (`check_walkthrough`), batches, the library,
sharing, feedback and the presenter approval; they are listed in [API-REFERENCE.md](API-REFERENCE.md#mcp). An agent connects with
its API key (`GET /api/v1/connect` returns the exact settings).

## 6. Storage

| | |
|---|---|
| Where | Cloud Storage, `MV_STORAGE=gcs` (otherwise everything stays on local disk) |
| One bucket per person | `MV_BUCKET_PREFIX` + the first 20 hex characters of sha256(lower-cased e-mail); service keys' owners get one too |
| Created as | region `MV_BUCKET_LOCATION`, uniform bucket-level access, public access prevention **enforced**, labels `app` and `owner-hash`, 7-day soft delete |
| Access | the service account: Storage Admin on the bucket; the owner: Object Admin and bucket reader; the convenience project viewer/editor bindings removed |
| Shared bucket | `MV_SHARED_BUCKET`, only for anonymous jobs (`anonymous/jobs/<id>/`) and, if `MV_SHARED_FALLBACK=1`, when a person's bucket cannot be made (else that request fails with 503) |
| Creating buckets | the service account may create only buckets whose name starts with the prefix (an IAM condition) |

A job is a folder `jobs/<id>/`: `src/` (uploads), `content/` (spec, timeline), `audio/`, `films/<style>/`, `out/` (renders),
`assets/` (images, video frames), `lesson/` (presenter lessons: `work/`, `out/`, `parts/`), `render-segs/` (temporary slices) and
`state.json`. The web service keeps a local scratch copy and evicts the least recently used jobs (`MV_SCRATCH_MAX_GB`,
`MV_SCRATCH_IDLE_MIN`).

Semantics worth knowing:
- **Push only adds and replaces.** Files are uploaded when their size or time changed; nothing is deleted by a push. Deletes
  happen only when a person deletes a job and when temporary render slices are cleaned up. Code that "moves a file aside" must
  account for the bucket copy coming back on the next pull (`presenter/academy/mvai_job.py`, `drop_superseded`).
- **Pull fetches only what is missing** locally.
- Large media stream from the bucket with byte ranges; there are no signed URLs and no public objects.

## 7. Database

PostgreSQL (`DATABASE_URL`, created by `publish-app --database` in the original deployment). Without it, state is kept in
`state.json` files (local development only). Tables (`app/db.mjs`):

| Table | Holds |
|---|---|
| `mv_jobs` | one row per job: owner, status, state (JSON), storage location |
| `mv_events` | the append-only audit log: who did what, through which door; usage (spend) events |
| `mv_api_keys` | key hash, prefix, owner, kind, delegate, created by, last used, revoked |
| `mv_shares` | share-link tokens: job, owner, expiry, revoked, views |
| `mv_feedback` | feedback from people and agents |
| `mv_render_tasks`, `mv_render_samples` | cloud render progress per task, preview frames |
| `mv_presenter_runs`, `mv_presenter_ledger` | presenter runs (state, budget, summary) and every Higgsfield request |

## 8. Scaling out

- **Build workers (`mv-worker`).** The web service leases a job to a worker (`POST /_work {job_id, lease}` with a Google ID
  token; only `<run-sa>` may call it). The lease is a random token in the job record; the worker heartbeats every 10 s and writes
  with compare-and-set, and a job silent for 2 minutes is leased again. A 429 from the pool leaves the job in the local queue.
  Limits: `MV_WORKER_MAX` in all, `MV_WORKER_PER_PERSON` per person. See [WORKERS.md](WORKERS.md).
- **Cloud renders (`mv-render`).** One execution per render, one task per slice (`CLOUD_RUN_TASK_INDEX`); each task fetches only
  the content and assets its slice needs, renders its frames and uploads one segment; lost slices are re-run alone. Progress
  and preview frames go to Postgres for the live view.
- **Presenter runs (`mv-presenter`).** One task per approved run, no retries: a run that stops is resumed by approving again, and
  the ledger prevents paying twice.
- **The web service** stays at one instance: it owns the queue, the live event streams and the scratch cache. It does not keep
  job data only in memory (Postgres and the buckets hold everything), but the queue and the streams are per instance.

## 9. External services

| Service | Used for | How |
|---|---|---|
| Ent Tools gateway (`ENT_TOOLS_URL`, `ENT_TOOLS_API_KEY`) | Claude (storyboards, drafts), ElevenLabs (narration, voices), image generation | the Government of Alberta's internal AI gateway; TLS checked against `MV_CA_BUNDLE` |
| ElevenLabs, own account (`ELEVENLABS_API_KEY`) | fallback narration | used only after Ent Tools refuses for credit or quota; a designed voice exists only on the account that made it |
| Google Cloud Text-to-Speech | narration with Google voices | the regional endpoint in `<region>` |
| Higgsfield (`HF_KEY`) | presenter lip-sync video | `presenter/academy/hf.py`: priced models only, a budget cap checked under a lock, a ledger written before waiting |
| Gemini image models (through Ent Tools) | presenter starter images (offline, not in the service) | `docs/kits/academy-presenter.md` |

## 10. Secrets

| Secret | Where it comes from today | Used by |
|---|---|---|
| `ELEVENLABS_API_KEY` | Secret Manager (`mvai-elevenlabs-api-key`) | web, mv-worker, mv-presenter |
| `HF_KEY` | Secret Manager (`mvai-higgsfield-key`) | mv-presenter |
| `DATABASE_URL` (with the database password) | plain environment variable (injected by `publish-app`) | all four |
| `ENT_TOOLS_API_KEY` | plain environment variable (injected by `publish-app`) | all four |

**Known issue:** `deploy/create-worker.sh`, `deploy/create-render-job.sh` and `deploy/create-presenter-job.sh` copy the web service's
plain variables into the worker and the jobs, so the database password and the Ent Tools key are plain there too. They should become Secret
Manager references (and be rotated) before a wider rollout.

## 11. Sharing and the library

- **Share links.** `share_video` (or `POST /api/v1/jobs/<id>/share`) makes a link to a finished film that anyone with the link
  can watch, for 1 to 30 days (7 by default). Only Unclassified films can be shared. The token is 24 random bytes; links can be
  revoked, expire, count views and are served with `noindex` and `no-referrer`. They are the only public way into a film.
- **Library.** A job can be listed in a collection (title, description, tags) for its owner; admins can browse everyone's.
- **Batches.** Up to 60 walkthroughs created together and followed as one (`create_batch`, `get_batch`).

## 12. Spend and usage

Every paid call is recorded as a `usage` event with an estimated cost (`MV_PRICE_*`): narration characters, images, Claude tokens,
cloud render seconds and Higgsfield spend. A person past `MV_LIMIT_USD_DAY` (an Edmonton calendar day) cannot start new builds or
renders until midnight; `MV_LIMIT_USD_DAY_FOR` sets one person's own limit, and admins and `MV_LIMIT_EXEMPT` are exempt. A presenter
lesson is capped by the budget its owner approves, at most `MV_PRESENTER_MAX_USD` per lesson (the daily limit does not apply to
that approval).

## 13. Data and classification

Jobs carry a classification (Unclassified by default). Kits refuse to send Protected content to services outside Canada unless
the spec says the owner approved it (`external_processing_ok`), and share links refuse anything above Unclassified
([KITS.md](KITS.md)). Narration, images and lip-sync go to the external services in section 9; everything else stays in the
project's region.
