# Build workers: one container per job, none when idle

Since 2026-11-03, the heavy part of every job runs in its own container in the Cloud Run service **`mv-worker`**, not inside the web
service. This covers transcription (Whisper), narration, mixing, slide builds, AI drafts and the kit check. Renders already ran on
Cloud Run Jobs (`mv-render`, one task per time slice). The web service serves the app, the API and MCP, and coordinates the work.

**Why.** On 2026-11-02 the web service ran out of memory with about 6 people active. Everyone's work shared one 16 GiB container:
- Whisper alone takes about 3 GiB per run;
- the job files sat on the container's disk, which on Cloud Run is memory;
- nothing limited the total.

Making the one container bigger would only move the limit. With workers, each job gets its own memory, and the number of containers
follows the demand.

## How it works

| | |
|---|---|
| **Pool** | Cloud Run service `mv-worker`, same image as the web service, `MV_ROLE=worker` |
| **One job per container** | `concurrency 1`. A container takes one job, wipes its scratch after it, and can take the next. |
| **Sleeps when idle** | `min-instances 0`, and CPU is billed only while a request runs. No containers run when nobody is building, so idle costs nothing. |
| **Grows with demand** | up to `MV_WORKER_MAX` containers at once (default 20, `deploy/create-worker.sh MAX`) |
| **Bursts wait, they don't fail** | When every container is busy, Cloud Run answers 429. The job waits in the web service's queue and tries again, and the person sees "waiting for a build worker". |
| **Fair share** | at most `MV_WORKER_PER_PERSON` jobs at once for one person (default 4); the rest of their batch waits its turn |
| **Size** | 4 vCPU, 8 GiB per container. A container that runs out of memory stops only its own job. |
| **Who may call it** | only `mvai-run`: Cloud Run's IAM (`run.invoker`), and the worker checks that the caller's verified token names `mvai-run`. It has no public routes. |

**The hand-over**
1. The web service **leases** the job: `job.remote.lease`, a random token, written to the job's database record. It makes sure the
   inputs are in the job's bucket, then sends `POST /_work {job_id, lease}` with a Google ID token.
2. The worker pulls the job's files from the bucket and runs the same analysis code as before.
3. As it goes, the worker writes progress to the record: stages, the last 80 log lines (`log_tail`), and a heartbeat every 10 s. It
   writes files to the bucket.
4. The web service reads the record every 1.5 s and passes the changes to the browser, so the stages move as before.
5. At the end, the web service refreshes its small local files (timeline, captions, beats, waveform), rebuilds the films from their
   templates, and starts any renders the job asked for.

**Leases make restarts safe.** Every write a worker makes is a compare-and-set: it writes only while the record still names its lease.
- **The web service restarts.** It leases the job again. The old worker's next write is refused, so it kills its processes and stops.
  The job is built again on a fresh worker.
- **A worker stops beating for 2 minutes.** The web service gives up on it and tries once more on a fresh worker.
- **A worker finishes while the web service is down.** On start, the web service finds the finished hand-over (`db.handedOver()`) and
  takes its result.

Tested locally on 2026-11-03 against the real buckets:
- two jobs at once on one worker: the second waited, then built;
- a slide video;
- the web service killed mid-build, then restarted;
- the web service down while the worker finished.

## Cost

Containers are billed only while they build.
- 4 vCPU and 8 GiB cost about $0.42 an hour of building, at Cloud Run Tier 1 list prices, so a 2-minute build is about 1.4¢.
- With nobody building, the pool costs nothing.
- The first build after a quiet spell waits for a container to start: the image is 6.6 GB, so expect tens of seconds.

## Settings

| Where | Setting | Meaning |
|---|---|---|
| web | `MV_WORKER_URL` | the pool's address; unset means analyses run in the web service as before (the fallback) |
| web | `MV_WORKER_MAX` | how many jobs at once (match the pool's `max-instances`) |
| web | `MV_WORKER_PER_PERSON` | how many at once for one person (default 4) |
| worker | `MV_ROLE=worker` | serve `/_work` only |
| worker | `MV_WORKER_CALLERS` | who may call it (default `mvai-run@…`) |

**Deploy:**
- `deploy/create-worker.sh [MAX] [CPU] [MEMORY]` creates or resizes the pool from the web service's image and settings, and points the
  web service at it.
- `deploy/republish.sh` keeps the pool's image the same as the web service's.
- To switch the workers off, remove `MV_WORKER_URL` from the web service:
  `gcloud run services update mvai --remove-env-vars MV_WORKER_URL …`.

## Still on the web service

- **Render joins:** joining the rendered slices takes about three times the video's size for a minute.
- **Covers** made on demand.
- **Downloads:** since 2026-11-03, big files stream from the bucket, not through the local scratch.

The scratch holds at most `MV_SCRATCH_MAX_GB` (default 4). Finished jobs are evicted after `MV_SCRATCH_IDLE_MIN` minutes without use
(default 60). A `mem` log line every minute shows the container's memory, the scratch and the work in flight. A WARNING at 80%.

Joins and covers are the next candidates for the workers. With them moved, the web service could also run smaller.
