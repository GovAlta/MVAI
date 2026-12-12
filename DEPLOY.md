# Deploying MVAI (Cloud Run)

A new install follows **[docs/INSTALL-GOA.md](docs/INSTALL-GOA.md)**; how the parts fit is in
**[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**; redeploys are under *Republish* below.


## Capacity
- Renders on the service itself (when `MV_RENDER_BACKEND` is not `cloudrun`): one at a time (`MAX_RENDERS=1`, `RENDER_WORKERS=6`), others queue. A 60 s explainer at 1080p60 takes about 3–6 minutes; a 3.6-minute
  song at 1080p60 about 25–40 minutes. *Quick 540p30* is about 4× faster.
- Transcription with `medium` runs at about 1 minute per 3 minutes of audio. `large-v3` downloads 3 GB into memory on first use, so prefer `medium` on Cloud Run.
- The local scratch is only a cache (the database and buckets keep every job). Every 5 minutes, finished jobs unused for
  `MV_SCRATCH_IDLE_MIN` minutes (default 60) are evicted, and past `MV_SCRATCH_MAX_GB` in total (default 4) the least recently used go first.
  A job that is building or rendering, or was used in the last 10 minutes, is kept. An evicted job is pulled back from its bucket when opened.
- For heavy use (many full-length renders), run it on the sandbox VM instead: `(source ~/.sandbox-env && env -u DATABASE_URL npm start)`.

## Republish: use `deploy/republish.sh`, not `publish-app`
After the first install ([docs/INSTALL-GOA.md](docs/INSTALL-GOA.md); this deployment began with SHELL's `publish-app ... --database`),
redeploy with **`deploy/republish.sh`** from the repository's root.
It swaps only images and the service account, so the database env vars and the service settings stay. In order:
1. builds the app image (`Dockerfile`, on the base image `$BASE`) from the current commit, pushes it and updates the web service
   `$SERVICE` with it, the runtime account and the secret `ELEVENLABS_API_KEY` (`$ELEVEN_SECRET`);
2. if the build-worker pool `mv-worker` exists, updates it to the same image (docs/WORKERS.md);
3. if the presenter job `mv-presenter` exists, builds `Dockerfile.presenter` (its own image) from the same commit, pushes it and updates the job;
4. if the render job `mv-render` exists, updates it to the app image.

It never rebuilds the base image; run `deploy/build-base.sh` first when that is needed. It creates nothing: `mv-worker` is created by
`deploy/create-worker.sh`, `mv-render` by `deploy/create-render-job.sh` and `mv-presenter` by `deploy/create-presenter-job.sh`. All the
scripts take their settings from `deploy/env.sh`, which reads only the uncommitted `deploy/local.env` (one checkout per project); it has no
defaults for where to deploy and stops without them. If a worker or job rollout is not confirmed, `republish.sh` says which and exits
with an error. All four run as the runtime account `mvai-run`. Never use `publish-app` again for this app: with
`--database` it generates a new DB password, and without it it replaces every env var and drops `DATABASE_URL`.
Jobs survive redeploys: the index is in Postgres and the files are in storage, so unfinished work resumes on the new revision.
Rebuild the base first (`deploy/build-base.sh`) whenever `package*.json` or `requirements.txt` change.

## TLS to Ent Tools
The gateway presents a Government of Alberta internal chain (Root CA → Issuing CA 2). `deploy/goa-ca-bundle.pem` holds those two public
CA certificates. The image sets `NODE_EXTRA_CA_CERTS` (Node: voice list) and `MV_CA_BUNDLE` (Python: TTS, voice cloning, Claude storyboard),
so every call verifies the certificate; nothing turns verification off. Locally, `npm start` sets the same.


## Health
`GET /health` (or `/healthz` locally; Google front ends reserve `/healthz` on run.app) → `{ ok, jobs, rendering, queued }`.

## Local container test
```bash
deploy/build-base.sh && docker build -t motion-video:stage .
docker run --rm -p 8095:8080 -e ENT_TOOLS_URL -e ENT_TOOLS_API_KEY --cpus 8 --memory 16g motion-video:stage
node app/e2e.mjs path/to/song.mp3 /tmp/shots http://127.0.0.1:8095 riot      # drives the UI end to end
```

## Cloud render job (`mv-render`)
Renders run as Cloud Run Job tasks (`app/render-worker.mjs`), started by the service when `MV_RENDER_BACKEND=cloudrun`.
- Job: `mv-render`, same image as the service (`deploy/create-render-job.sh` creates it, `deploy/republish.sh` keeps it current),
  2 vCPU / 4 GiB per task (a benchmark showed 2 vCPU tasks render the most frames per vCPU), parallelism 200, 1 retry per task,
  1 h task timeout, VPC connector `mvai-connector` (Postgres), service account `mvai-run`, the same as the service's (it already owns the job buckets).
- Env: the service's database settings plus `MV_WORKERS` (browsers per task; the code default and the live job are both 2,
  `app/render-worker.mjs`). A retry, or a slice that shows video frames, uses 1. Per-film settings come in as execution overrides.
- IAM: the service account has `roles/run.developer` on the job (run with overrides, read executions, cancel).
- Service env: `MV_RENDER_BACKEND=cloudrun`, `MV_CLOUD_MAX_TASKS` (pool size) and `MV_CLOUD_SLICE_S` (film seconds per machine). The code
  defaults are 20 and 8 (`app/server.mjs`); the live service sets 200 (a 200-task, 400 vCPU probe ran fully parallel on 2026-10-18) and 4.
- Progress, the latest preview frame and keyframes flow through Postgres (`mv_render_tasks`, `mv_render_samples`); slices go through the job's
  bucket under `render-segs/` (deleted after the join). Set `MV_RENDER_BACKEND` to anything else to render on the service again.
- Service concurrency is 500 (`gcloud run services update --concurrency 500`): every open job page holds a live progress stream.

## Build workers (`mv-worker`)
Analyses (Whisper, narration, mixing, slide builds, AI drafts, the kit check) run in the Cloud Run service `mv-worker`, one job per
container, none when idle. `deploy/create-worker.sh [MAX=20] [CPU=4] [MEMORY=8Gi]` creates or resizes it from the web service's image and
settings and sets `MV_WORKER_URL` on the web service. Details: **[docs/WORKERS.md](docs/WORKERS.md)**.

## Presenter job (`mv-presenter`)
The paid phase of an Academy presenter lesson (`app/presenter-worker.mjs`: Higgsfield lip-sync with its gates, stitching, the 1080p60
render) runs as the Cloud Run Job `mv-presenter`, in its own image built from `Dockerfile.presenter` (Ubuntu 24.04, Python 3.12 with
`presenter/requirements.lock`). `deploy/create-presenter-job.sh [CPU=8] [MEMORY=32Gi]` creates or updates it: one task, no retries, 6 h
timeout, runs as `mvai-run`, with `HF_KEY` (`mvai-higgsfield-key`) and `ELEVENLABS_API_KEY` from Secret Manager. The web service starts one
execution per approved run (`approve_presenter`); the ledger `mv_presenter_ledger` makes sure nothing is paid twice.
