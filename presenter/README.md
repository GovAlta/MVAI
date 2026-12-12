# The Academy presenter track

MVAI's second track, beside the deck engine: instructor-led Alberta AI Academy lessons with the AI presenters Verity and Tristan, in the
glass-panel design system. It came from the Academy presenter bundle (`../academy-presenter`, kept there unchanged as the
reference and as an independent judge) on 2026-11-15. The video type is `academy-presenter`; the agent-facing guide is
`docs/kits/academy-presenter.md`.

## What is here

| Path | What it is |
|---|---|
| `academy/` | the bundle's package, unchanged in output: `kit.py`, `kit.css`, `bg_template.html` (the HyperFrames glass kit), `timing.py` (pieces), `presenter.py` (generation, the four gates, re-rolls, re-framing, tone matching), `sync.py`, `syncnet.py`, `stitch.py`, `hf.py` (Higgsfield, the pay-once ledger), `validate.py`, `join.py`, `lesson.py`, `voice.py` |
| `academy/spec.py` | MVAI's JSON spec (the API's form of `lesson.json` + `plan.py` + `scenes.py`): scene types and panel blocks that emit the reference components' own markup and motion |
| `academy/mvai_voice.py` | narration with MVAI's official voices (`pipeline/official_voices.json`), then the bundle's Whisper timing |
| `academy/mvai_job.py` | MVAI's entry: `prepare` (no spending), `produce` (paid), `render` |
| `presenters/` | Verity, Tristan and the template: profile, starter image, source portraits |
| `models/` | SyncNet (`SyncNetModel.py`, `syncnet_v2.model`, git-ignored, 52 MB, copied into the image) and MediaPipe's face landmarker |
| `lessons/` | the reference lesson (Already Moving) and the duo test, as `scenes.py` and as `spec.json` |
| `tests/run.py` | acceptance test 1 (no paid calls) |
| `requirements.lock` | the bundle's exact Python packages (Python 3.12): the image installs them in `/app/.venv-presenter` |
| `vendor/hyperframes-fonts` | HyperFrames' font cache (Outfit, Inter, Space Mono and others, OFL), copied into the image |

## Changes from the bundle (and why)

- `hf.py`: the ledger and the spending cap are per job (`ACADEMY_WORK`, `ACADEMY_BUDGET_USD`, default 0: no budget, no spending); the cap
  check and the submission are one locked step, so parallel pieces cannot overshoot it together; each ledger line is also printed for MVAI
  to keep in Postgres (`mv_presenter_ledger`) at once. The key is `HF_KEY` from Secret Manager `mvai-higgsfield-key`, never printed.
- `presenter.py`: a request's tag carries the narration's hash (`ACADEMY_TAG`), so a restarted run resumes a request only for the audio it
  was made from. The gates, thresholds and re-roll logic are the bundle's.
- `lesson.py`: reads `spec.json` when there is no `lesson.json`; a cue also matches the script's spelling of a word (`"a"`).
- `kit.py`: runs `scenes.py` when the lesson has one (a trusted lesson in this repo), else the JSON spec. Same output.
- `__main__.py`: `voice --mvai`; `ACADEMY_HF_BIN` pins the HyperFrames binary.
- Nothing else. `tests/run.py` proves the output is the same.

## Measured (2026-11-15)

- **Acceptance test 1** passes: `chunks_from_words` gives the 56 stored pieces; `gfx.html` is identical to the approved lesson (75,456
  characters) and the whole project to the bundle's own build; the reference lesson rebuilt from its JSON spec has the same markup and the
  same 277 motion statements, with every element's animations in the same order; all 46 stored takes are judged as in the gate logs (36
  accepted, 10 rejected) with identical measurements; validate passes on the approved film (0 leaks in 2,134 samples).
- **The duo test as a JSON spec** builds byte for byte the same project as the bundle.
- **Word timing**: ElevenLabs' alignment was measured and rejected for cutting pieces (pieces to 18.2 s, cuts inside speech); Whisper on
  the same audio cuts every piece in silence (loudest cut 27.7 dB below the loudest speech; the approved lesson: 33.8 dB).

## Run

```bash
.venv/bin/python presenter/tests/run.py --slow     # acceptance test 1 (reads the bundle's stored takes, writes nothing there)
cd presenter && ../.venv/bin/python -m academy.mvai_job <lesson-dir> prepare    # a lesson dir with spec.json
```

In the service: `create_walkthrough {spec}` with `"kit": "academy-presenter"` → phase `awaiting_approval` → `approve_presenter` → the
Cloud Run Job `mv-presenter` (`deploy/create-presenter-job.sh`, 8 vCPU, 32 GiB, 6 h, no retries) runs `app/presenter-worker.mjs`.

HyperFrames reports usage to PostHog (US) unless `HYPERFRAMES_NO_TELEMETRY` or `DO_NOT_TRACK` is set: MVAI sets both everywhere.
A partial render (`--start/--end`) fails on a project this size; the track always renders whole films.
