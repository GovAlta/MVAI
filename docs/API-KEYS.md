# API keys: agents call the service as a person (or a named service)

Every API and MCP call is made **as someone**. The videos it creates belong to that identity: they are stored in its private bucket
(northamerica-northeast1, public access prevention enforced, no signed links) and only it — and admins — can list, open or download them.
The **Library** is personal: `library: {collection, title}` files a video in its owner's library; nobody else sees it.

## Create a key
In the app, select **API keys** (top right), give the key a name (the agent or service that will use it, e.g. "Max workflow agent") and
select **Create key**. Copy the key (`mvk_…`) at once: it is shown only once and stored only as a SHA-256 hash. The table lists your keys with
their prefix, creation time and last use; **Revoke** stops a key immediately.

REST, for a signed-in person only (a key can never create or revoke keys):
```
GET    /api/v1/keys                 your keys (admins: ?all=1)
POST   /api/v1/keys {name}          → {key, prefix, name, owner, kind, delegate, connect, note}
                                    (admins: {name, service: "<name>", delegate?: true} for a service key; delegate only with service)
DELETE /api/v1/keys/<mvk_prefix>    revoke
```

| Key kind | Videos belong to | Stored in |
|---|---|---|
| person (default) | the person who created the key | that person's private bucket, tagged with the key name |
| service (admin) | `service:<name>` | a private bucket of its own, readable only by MVAI (and the project admins) |
| delegate service (admin, `delegate: true`) | the person it names in `X-Atlas-Person`, else `X-Forwarded-Email`; `service:<name>` when it names nobody | that person's private bucket, or the service's |

`kind` is `person` or `service`; `connect` gives the addresses to call (REST, OpenAPI, MCP), the headers to send and the CA bundle's address.

## Call with a key
```
X-API-Key: mvk_…
```
**Address.** `https://mvai.example.org` (`/mcp`, `/api/v1`, `/api/v1/openapi.json`, and `/jobs/` for the files the API links to).
A request there with `X-API-Key` skips the SHELL sign-in and reaches the service, which checks the key; without the key you get the sign-in
page. No Google token is needed.
The Cloud Run URL still works with a Google ID token in `Authorization` plus the key.

Claude Code: `claude mcp add --transport http motion-video https://mvai.example.org/mcp --header "X-API-Key: mvk_…"`.

**Certificate.** `*.app.example.org` is signed by the GoA certificate authority, which some machines do not trust.
Add the bundle rather than turning checks off: download `https://mvai.example.org/ca/goa-ca-bundle.pem` (the service sends it
before any identity check, so no key is needed; the gateway may still ask for its sign-in) or take
`deploy/goa-ca-bundle.pem` from your install; then `curl --cacert goa-ca-bundle.pem …`, `NODE_EXTRA_CA_CERTS=/path/goa-ca-bundle.pem` for
Node clients such as Claude Code, `REQUESTS_CA_BUNDLE` or `SSL_CERT_FILE` for Python.

**Downloads need the key too.** Video, caption, cover and contact-sheet links in API answers (`/jobs/<id>/out/…`) work with the same
`X-API-Key` header; without it the gateway answers with its sign-in page.

## Who is trusted
With `MV_REQUIRE_KEY=1` and `MV_TRUST_FORWARDED=gateway` (the live settings):

| Way in | Accepted for | How it is checked |
|---|---|---|
| API key (`X-API-Key: mvk_…`) | `/mcp`, `/api/v1/*`, job files | hashed key lookup; not revoked |
| SHELL gateway sign-in (`X-Forwarded-Email`) | the web app: `/api/v1/*`, job files, pages (never `/mcp`) | only when the Cloud Run-verified caller is the gateway's own service account (`MV_GATEWAY_PRINCIPALS`); from anyone else the header is ignored |
| Microsoft Entra ID silent SSO (stub) | the same as the gateway sign-in | off until `MV_ENTRA_TENANT_ID` and `MV_ENTRA_CLIENT_ID` are set. Then `app/public/sso.js` signs in silently with MSAL and sends the ID token; the gateway passes it as `X-Original-Authorization`; the service verifies issuer, audience, expiry and signature (JWKS) |
| loopback (the renderer inside the service, or a local `npm start`) | everything: it is a full admin (`MV_LOCAL_USER`, default `local`), MCP included | only requests from 127.0.0.1 / ::1 with no `X-Forwarded-For` |

Anything else gets 401. **MCP always needs an API key** (or loopback). Only the static app shell (page, scripts, icons, offline page, `/api/v1/sso/config`)
is open, and the gateway's sign-in is in front of it. Platforms that act for people (Atlas) use an admin **delegate** service key
(below) and name the person in `X-Atlas-Person` (or, on the direct Cloud Run address, `X-Forwarded-Email`).

**With a gateway in front.** If the gateway lets requests that carry `X-API-Key` past its own sign-in, only the service checks
the key: keep `MV_REQUIRE_KEY=1` and `MV_TRUST_FORWARDED=gateway` set, or keyless or header-only access opens through the direct
Cloud Run URL.

## Platforms that sign their own people in (Atlas)
One admin **delegate** key for the platform (API keys → Admin: key for a service → `atlas`, **May act for its users**). Atlas signs its
people in and names each one; no per-person keys. Headers, all trusted **only with a delegate key** (with any other key, or none, they
are ignored):

| Header | Example | Meaning |
|---|---|---|
| `X-Atlas-Person` | `admin@example.org` | the person the call is for: the job, its bucket folder and its spending are theirs. One e-mail address, else 401. Use this through `https://mvai.example.org` (the gateway clears `X-Forwarded-Email` on its key route) |
| `X-Forwarded-Email` | | the same, on the direct Cloud Run address (kept for the old path); `X-Atlas-Person` wins when both are sent |
| `X-Atlas-Via` | `ask-atlas`, `coding-run`, `team` | where in Atlas the call came from |
| `X-Atlas-Project` | a UUID | the coding project or team id |
| `X-Atlas-Project-Title` | `Sample explainer` | for people to read (at most 120 characters) |
| `X-Atlas-Agent` | `Writer agent` | the team member or agent that asked (at most 80 characters) |

With no person named, the call is the service's own (`service:atlas`). The four context headers are stored on the job as `atlas`
(`{via, project, project_title, agent}`), returned by `get_video`, `list_videos` and `GET /api/v1/jobs[/<id>]`, and shown on the job
page ("Made by Writer agent in Sample explainer, through Atlas."). `list_videos {project, agent}` and
`GET /api/v1/jobs?project=&agent=` list only those jobs.

**Hand-back.** `create_video` and `render_video` answer at once with the job id; poll `get_video`. Its `ready_to_download` turns true
once a render's file is there, `download` is that file's address and `next` says what to do. Download addresses use the origin the
call came in on (`X-Original-Host` from the gateway), and take the same `X-API-Key` and `X-Atlas-Person`, with `Range` requests.

## Usage limit
Each person (a key's videos count to its owner) may spend about **$500 a day** (`MV_LIMIT_USD_DAY`), counted on the Edmonton calendar day.
Spend is estimated from what was actually used:
- render machine-seconds × the Cloud Run Jobs price (`MV_PRICE_TASK_S`);
- characters sent to ElevenLabs, where cached narration is free (`MV_PRICE_TTS_1K` per 1,000);
- generated images (`MV_PRICE_IMAGE`);
- characters voiced by Google Cloud Text-to-Speech (`MV_PRICE_TTS_GOOGLE_1K` per 1,000);
- Claude tokens for drafts (`MV_PRICE_CLAUDE_IN_M` / `MV_PRICE_CLAUDE_OUT_M` per million);
- Higgsfield lip-sync for Academy presenter lessons, as the presenter job reports it spent.

`MV_LIMIT_USD_DAY_FOR` gives named people their own daily limit (`"name@example.org=2000,other@example.org=800"`).

Past the limit, new builds, drafts and renders get **429**, with `spent_usd`, `limit_usd` and `resets_at`; running work finishes.
`whoami` / `GET /api/v1/me` shows `usage`. Admins and `MV_LIMIT_EXEMPT` are exempt.
`approve_presenter` (the paid lip-sync) is **not** checked against the daily limit: its only cap is the budget the owner approves, at most
`MV_PRESENTER_MAX_USD` (default $150) per lesson. Its spending still counts toward the person's day afterwards.

## Feedback
Testers use **Feedback** in the app header. Agents use `POST /api/v1/feedback {message, kind?, job_id?}` or the MCP tool `send_feedback`.
Each report is stored with the person, the job, the page and the build. Admins see every report with `GET /api/v1/feedback?all=1` (or the
dialog's "everyone's") and set a status there.
