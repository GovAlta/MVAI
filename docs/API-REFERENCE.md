# API reference

MVAI has two interfaces on the same service: a REST API (`/api/*`) and an MCP endpoint (`/mcp`). Both use the same identity
rules and the same `api` functions in `app/server.mjs`, so a video made through one can be read through the other.

The request handler is `http.createServer(...)` in `app/server.mjs` (around lines 1898-2140). Configuration is in
`docs/CONFIGURATION.md`; API keys are explained for people in `docs/API-KEYS.md`.

## General rules

- **`/api/v1/*` is an alias of `/api/*`.** The handler rewrites the prefix before routing. One difference: `GET /api/v1/jobs/:id`
  returns the compact summary (as the MCP `get_video`), and `GET /api/jobs/:id` (or `/api/v1/jobs/:id?full`) returns the full job snapshot with an ETag.
- **`HEAD` is handled as `GET`** (no body).
- Errors are JSON `{ "error": "..." }`; an unknown `/api` path answers 404 with a pointer to the index (`GET /api/v1`).
- JSON bodies are limited to 30 MB; multipart uploads to 300 MB per file.
- Creating builds, drafts and renders checks the caller's daily spend (`MV_LIMIT_USD_DAY`); past it the answer is 429.
- **Auth order of checks** (`app/server.mjs`, after the public routes):
  1. A wrong, revoked or expired API key is refused with **401 on every route**, whatever `MV_REQUIRE_KEY` says.
  2. A delegate key with a malformed `X-Atlas-Person` is refused with 401.
  3. With `MV_REQUIRE_KEY=1` (lockdown): `/mcp` accepts only an API key or loopback; `/jobs/*`, `/films*` and `/tour.*` need an
     identified caller; `/api/*` needs an identified caller (key, gateway person, Entra person or loopback).
  4. Without lockdown, anonymous callers can use the API; jobs are filed under `anonymous`.
- Access to a job: admins, its owner, or (for jobs with no owner) anonymous callers. Other people get 404.

## Identity

`identify(req)` (`app/server.mjs`, around line 290) decides who is calling, in this order:

1. **API key**: `X-API-Key: mvk_...`, or `Authorization: Bearer mvk_...`. Static keys from `MV_API_KEYS` are checked first, then
   the database (`mv_api_keys`, stored hashed). The caller is the key's owner (`via: "apikey"`, never admin).
   - A **delegate key** (an admin-made service key with `delegate: true`, for a platform such as Atlas that signs its own users in)
     may name the person it acts for: `X-Atlas-Person` first (must be one e-mail address, else 401), else `X-Forwarded-Email`. With
     neither, the caller is the service (`service:<name>`). Optional context headers `X-Atlas-Via`, `X-Atlas-Project`,
     `X-Atlas-Project-Title`, `X-Atlas-Agent` are stored on the job; they mean nothing without a delegate key.
   - A key that matches nothing marks the request as an invalid key (401, rule 1 above).
2. **Gateway person**: `X-Forwarded-Email` from the SHELL gateway (`via: "gateway"`). `MV_TRUST_FORWARDED` decides when the header
   is believed: `observe` (default) believes it always and logs each new calling principal; `gateway` believes it only when the
   Cloud Run-verified caller (the e-mail claim of the ID token in `Authorization`) is in `MV_GATEWAY_PRINCIPALS`. Admins:
   `MV_ADMINS`. `GET /api/admin/principals` shows the principals seen.
3. **Entra person**: when `MV_ENTRA_TENANT_ID` and `MV_ENTRA_CLIENT_ID` are set and the caller is a trusted gateway principal, a
   Microsoft Entra ID token in `X-Original-Authorization: Bearer ...` is verified (issuer, audience, expiry, signature)
   (`via: "entra"`).
4. **Loopback**: a request from 127.0.0.1 / ::1 with no `X-Forwarded-For` (the headless renderer, local testing) is
   `MV_LOCAL_USER` (default `local`) and **admin**.
5. **Anonymous**.

## REST endpoints

Paths are shown with `/api/`; each also answers at `/api/v1/`. `:id` is a 12-character hex job id.

### Public (before identification)

| Method | Path | Purpose |
|---|---|---|
| GET | `/healthz`, `/health` | Health and load: database, storage, queues, CPUs, limits. |
| GET | `/`, `/index.html`, `/sw.js`, `/app.webmanifest`, `/favicon.ico` | The web app shell and PWA files (`app/public/`). |
| GET | `/fonts/*`, `/gallery/*`, `/community/*.{jpg,png,md}` | Fonts, the style gallery, community pages. |
| GET | `/share/<token>` | Watch page of a share link (no account or key; until it expires or is revoked). |
| GET | `/share/<token>/video.mp4`, `poster.jpg`, `captions.vtt` | The shared video's files. |
| GET | `/ca/goa-ca-bundle.pem`, `/api/ca` | The CA bundle for the app's certificate (`deploy/goa-ca-bundle.pem`). |
| GET | `/api/sso/config` | Entra SSO settings for the browser, or `enabled: false`. |
| GET | `/api/openapi.json` | The OpenAPI document (`app/openapi.json`; incomplete, see below). |
| GET | `/api/styles` | Visual styles with pitch and preview. |
| GET | `/api/example-brief` | An example brief (`examples/maximalists/brief.json`). |

On a build worker (`MV_ROLE=worker`) only `POST /_work` (callers in `MV_WORKER_CALLERS`) and `GET /healthz` are served, plus
loopback requests.

### Index, identity and connection

| Method | Path | Purpose |
|---|---|---|
| GET | `/api` | Index: OpenAPI and MCP URLs, and where to start. |
| GET | `/api/me` | Who am I: identity, `via`, admin, today's usage, key details, storage location. |
| GET | `/api/me/log` | Your event log. |
| GET | `/api/connect` | How to connect an agent (base URL, headers, MCP URL, CA bundle, examples). |

### Authoring

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/walkthrough/schema` | Walkthrough JSON Schema (`app/schemas/walkthrough.schema.json`). |
| GET | `/api/walkthrough/template` | Blank template (`?download` for a file). |
| GET | `/api/walkthrough/themes` | Themes. |
| GET | `/api/walkthrough/examples` | Worked examples with their videos. |
| GET | `/api/walkthrough/examples/<name>` | One example spec (`?download`). |
| GET | `/api/walkthrough/examples/<name>/assets/<file>` | An example's image. |
| POST | `/api/walkthrough/check` | Writing (Simplified Technical English) and spec checks without building. Body: the spec, or `{spec}`. |
| GET | `/api/video-types` | The video types (slug, purpose, themes, template). |
| GET | `/api/video-types/<slug>` | One type. `?brief`: screens grouped by purpose plus instructions (as MCP `get_video_type`). `?part=template\|example\|guide\|schema\|instructions`: one piece. |
| GET | `/api/video-types/<slug>/template` | The type's template (`?download`). |
| GET | `/api/video-types/<slug>/screens?names=a,b` | Field guide and examples for some screens (`&schema` adds JSON Schema). |
| GET | `/api/video-types/<slug>/example.{mp4,png,jpg,vtt}` | The type's rendered example. |
| GET | `/api/video-types/<slug>/assets/<file>` | The example's assets. |
| GET | `/api/vectors?q=&limit=` | Search spot illustrations and icons. |
| GET | `/api/vectors/icon/<name>.svg` | One Lucide icon. |
| GET | `/api/voices` | Narration voices (official, ElevenLabs, Google). |

### Jobs

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/jobs` (JSON) | Create a job from a spec: `mode` `script` \| `voice` \| `song`, as MCP `create_video`. 201 `{id, ...}`. |
| POST | `/api/jobs` (multipart) | The app's upload form: files `audio`, `bed`, `sample`, `asset` / `asset:<name>`; fields such as `mode` (incl. `deck`), `spec`, `brief`, `styles`, `quality`, `consent`, `batch`, `library`. |
| POST | `/api/walkthroughs` | Create a walkthrough, explainer, briefing or video-type job from `{spec, images[], themes, quality, auto_render, library, batch}`, or draft one with `spec: null` and a `transcript`. |
| GET | `/api/jobs?key=&project=&agent=` | Your recent jobs (filters: API key, Atlas project, Atlas agent). |
| GET | `/api/jobs/:id` | Job snapshot (`/api/v1/`: summary; `?full`: snapshot). ETag / 304. |
| DELETE | `/api/jobs/:id` | Delete the job, its files and bucket objects (409 while it runs). |
| GET | `/api/jobs/:id/log` | The job's event log. |
| GET | `/api/jobs/:id/storyboard` | Timeline cues (409 before ready). |
| GET | `/api/jobs/:id/events` | Server-sent events: `snapshot` first, then changes. Capped per job (`MV_SSE_PER_JOB`) and in time (`MV_SSE_MAX_MS`). |
| GET | `/api/jobs/:id/spec` | Current spec and draft report (`?download` or `?raw`: the file `content/spec.json`). |
| POST | `/api/jobs/:id/spec` | Replace or approve the spec and rebuild (unchanged narration is reused). 202. |
| POST | `/api/jobs/:id/content` | Replace lyrics and/or brief; rebuild the storyboard. |
| POST | `/api/jobs/:id/render` | Queue renders `{styles[], quality}` (`smooth` 1080p60, `full` 1080p30, `preview` 540p30). 202. |
| POST | `/api/jobs/:id/presenter/approve` | Approve an Academy presenter lesson (below). 202. |
| GET | `/jobs/:id/<path>` | Job files: `engine/*`, `node_modules/@fontsource/*`, `assets/*`, `audio/*`, `content/*`, `films/*`, `out/*`. `?download` sends an attachment and logs a download. Large files stream from the bucket. |
| GET | `/tour.{mp4,jpg,vtt}` | The home-page tour video (`app/tour.json` names the job). |

#### Presenter approval (`POST /api/jobs/:id/presenter/approve`)

For an `academy-presenter` job in phase `awaiting_approval`. Only the owner (or an admin) may approve; it can spend money.

| Field | Required | Meaning |
|---|---|---|
| `narration_approved` | yes, `true` | The owner listened to `presenter.narration_url`. Lip-sync is made from that exact audio. |
| `phase` | no | `produce` (default, paid): generate, gate and re-roll every piece, stitch, render, validate. `render`: render again from the clips already made. `retone`: re-frame and re-tone the clips made, then render (no generation). `retake` (paid): new takes for named pieces only. |
| `budget_usd` | `produce`, `retake` | Most the lesson may spend in total, including what was spent; at most `MV_PRESENTER_MAX_USD`. For `produce` it must cover the first-take estimate. |
| `retake.pieces` | `retake` | 1-20 piece ids from `presenter.plan.piece_list`, e.g. `["w02"]`; with parts, `"part1:w02"`. |
| `retake.max_new_takes` | no | 0-8 (default 4). `0` judges the takes already made again under current settings, at no cost. |
| `retake.reason` | no | `pose` (default: keep trying while a seam with a neighbour fails) or `gates` (stop at the first take that passes). |
| `retake.pose_continuity` | no | `starter` or `previous`. |
| `external_processing_ok` | above Unclassified | The content owner approved processing outside Canada. |

`retake` needs at least one earlier paid run. The run's progress appears in `presenter.progress` of the job.

### Sharing

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/jobs/:id/share` | Make a share link `{days (1-30, default 7), style}` for a finished **Unclassified** video. 201 `{url, video, token, expires}`. |
| GET | `/api/jobs/:id/shares` | The job's share links. |
| DELETE | `/api/shares/<token>` | Revoke a link (yours, or any for an admin). |
| GET | `/share/<token>[/video.mp4\|poster.jpg\|captions.vtt]` | Public watch page and files (see Public). |

### Library and batches

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/library?collection=` | Videos you filed in your library (`&all` for an admin: everyone's). |
| POST | `/api/batches` | Create up to 60 walkthroughs under one batch name: `{name, items: [{spec, images?, library?, themes?, quality?}]}`. |
| GET | `/api/batches` | Your batch names with counts. |
| GET | `/api/batches/<name>` | Summary of a batch: each video's phase, length, warnings, cost, link; totals; `finished`. |

### API keys

Managed only by a signed-in person: `via` must be `gateway`, `entra` or `loopback`. A request made **with** an API key gets 403.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/keys` | Your keys (`?all` for an admin: every key). |
| POST | `/api/keys` | Create a key `{name, service?, delegate?}`. 201 with the key, shown once, and connection info. |
| DELETE | `/api/keys/mvk_<prefix>` | Revoke a key by its 8-character prefix (yours, or any for an admin). |

Key kinds: **person** (no `service`): videos belong to you. **service** (`service: "<name>"`, admins only, 3-41 lowercase
letters, digits, hyphens): owner `service:<name>` with its own bucket. **delegate** (`delegate: true`, service keys only): the key
may act for the person named in `X-Atlas-Person` or `X-Forwarded-Email` (see Identity).

### Feedback and admin

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/feedback` | Send feedback `{message (3-5000 chars), kind: bug\|idea\|question\|praise\|comment, job_id?, page?}`. Identified callers only. |
| GET | `/api/feedback` | Your feedback (`?all` for an admin). |
| POST | `/api/feedback/<n>` | Admin: set `status` `new\|seen\|doing\|done\|wontfix`. |
| POST | `/_work` | Internal, `mv-worker` only (`MV_ROLE=worker`): run one leased job `{job_id, lease}`. Needs a Google ID token of an account in `MV_WORKER_CALLERS`; see WORKERS.md. |
| GET | `/api/admin/principals` | Admin: `MV_TRUST_FORWARDED`, `MV_GATEWAY_PRINCIPALS` and the principals seen sending `X-Forwarded-Email`. |

## MCP

- **Endpoint:** `POST /mcp`, Streamable HTTP, stateless, JSON responses (`enableJsonResponse`, no session id). Other methods
  answer 405. Each request builds a fresh server bound to the caller's identity (`app/mcp.mjs`).
- **Auth:** as the REST API. Under `MV_REQUIRE_KEY=1` only an API key or loopback is accepted. A bad key is a JSON-RPC error
  `-32001` with HTTP 401.
- Results come back both as text and as `structuredContent` (lists wrapped as `{items: [...]}`); failures set `isError`.
- Start with `list_video_types`.

### MCP tools

| Tool | Purpose | Main inputs |
|---|---|---|
| `whoami` | Identity jobs are filed under, and storage. | none |
| `list_styles` | Visual styles with pitch and preview. | none |
| `list_voices` | Official, ElevenLabs and Google voices. | none |
| `create_video` | Start a `script`, `voice` or `song` job. | `mode`, `script`, `voice`, `voice_provider`, `classification`, `audio_url` / `audio_base64`, `brief`, `lyrics`, `styles`, `quality`, `auto_render`, `library`, `batch` |
| `get_video` | Stages, render progress, download URLs, next step. | `job_id` |
| `approve_presenter` | Approve an Academy presenter lesson (paid lip-sync). | `job_id`, `narration_approved`, `budget_usd`, `phase`, `retake {pieces, max_new_takes, reason, pose_continuity}`, `external_processing_ok` |
| `render_video` | Queue renders of a ready job. | `job_id`, `styles[]`, `quality` |
| `list_videos` | Your recent jobs (newest 50). | `project`, `agent`, `key` |
| `get_storyboard` | Timeline cues of a ready job. | `job_id` |
| `update_content` | Replace lyrics and/or brief; rebuild storyboard. | `job_id`, `lyrics`, `brief` |
| `get_batch` | Summary of a batch. | `name` |
| `list_batches` | Your batch names. | none |
| `create_batch` | Up to 60 walkthroughs in one call. | `name`, `items[] {spec, images, library, themes, quality}` |
| `share_video` | Share link for a finished Unclassified video. | `job_id`, `days`, `style` |
| `send_feedback` | Feedback to the MVAI team. | `message`, `kind`, `job_id` |
| `list_video_types` | The video types; start here. | none |
| `get_video_type` | A type's screens, instructions, themes, example. | `slug`, `part` |
| `get_screens` | Field guide, schema, examples for up to 10 screens. | `slug`, `screens[]`, `schema` |
| `list_library` | Your library. | `collection` |
| `get_walkthrough_template` | Blank template, schema, themes, rules. | none |
| `list_walkthrough_examples` | Worked example specs with videos. | none |
| `get_walkthrough_example` | One example spec. | `name` |
| `search_vectors` | Search spot illustrations and icons. | `query`, `limit` |
| `check_walkthrough` | Writing and spec checks without building. | `spec` |
| `draft_walkthrough` | AI drafts a spec from a transcript and images. | `transcript`, `images[]`, `type`, `theme`, `title`, `voice`, `classification`, `edit`, `auto_build`, `themes`, `quality`, `library`, `batch` |
| `create_walkthrough` | Build and render from a filled spec. | `spec`, `images[] {name, url \| base64}`, `themes`, `quality`, `auto_render`, `library`, `batch` |
| `get_walkthrough_spec` | Current spec of a job and the draft report. | `job_id` |
| `update_walkthrough` | Replace the spec and/or images; rebuild. | `job_id`, `spec`, `images[]`, `themes`, `quality` |

The header comment of `app/mcp.mjs` lists only nine tools; the list above is from the `registerTool` calls.

## OpenAPI coverage

`app/openapi.json` (served at `/api/v1/openapi.json`) describes only part of the API. It has: `/styles`, `/voices`, `/me`,
`/me/log`, `/jobs` (GET, POST), `/jobs/{id}` (GET, DELETE), `/jobs/{id}/events`, `/storyboard`, `/log`, `/content`, `/render`,
`/spec` (GET, POST), `/walkthrough/template`, `/schema`, `/themes`, `/examples`, `/examples/{name}`, `/walkthrough/check`,
`/walkthroughs`, `/vectors`.

It lacks: `/api` (index), `/openapi.json` itself, `/example-brief`, `/sso/config`, `/ca`, `/connect`, `/keys` (GET, POST, DELETE),
`/batches` and `/batches/{name}`, `/jobs/{id}/share`, `/jobs/{id}/shares`, `/shares/{token}`, `/library`, `/feedback` and
`/feedback/{n}`, `/admin/principals`, all of `/video-types/*`, `/jobs/{id}/presenter/approve`,
`/walkthrough/examples/{name}/assets/{file}`, `/vectors/icon/{name}.svg`, the multipart form of `POST /jobs`, and the non-API
routes (`/mcp`, `/share/*`, `/jobs/{id}/*` files, `/healthz`, `/tour.*`).
