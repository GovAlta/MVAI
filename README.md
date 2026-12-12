<p align="center">
  <img src="docs/images/styles.jpg" alt="One title card, &quot;We are the maximalists&quot;, rendered in 72 of the 73 motion-graphics styles" width="100%">
</p>

<h1 align="center">Motion Video AI</h1>

<p align="center">
  <b>Turn a script, a voice-over, a song or a set of screenshots into a narrated, captioned video, timed to every word and every beat.</b>
</p>

<p align="center">
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-2563eb"></a>
  <img alt="11 video types" src="https://img.shields.io/badge/video%20types-11-0f766e">
  <img alt="73 styles" src="https://img.shields.io/badge/styles-73-9333ea">
  <img alt="MCP server, 28 tools" src="https://img.shields.io/badge/MCP-28%20tools-db2777">
  <img alt="Node 20 or later" src="https://img.shields.io/badge/node-%E2%89%A520-339933">
  <img alt="Python 3.10 or later" src="https://img.shields.io/badge/python-%E2%89%A53.10-3776ab">
</p>

**Motion Video AI (MVAI)** is a web app, a frame-exact render engine and a set of Claude Code skills from the Government of Alberta.
Give it narration or music and the content of the video; it measures the audio, drafts the storyboard with Claude, checks every
heading and number against your text, and renders a 1080p film with burned-in captions and VTT/SRT files. People use the web app;
agents use the REST API or the MCP server. Every video is private to the person who made it (and the admins) until they share it.

<p align="center">
  <img src="docs/images/app-home.jpg" alt="The MVAI start screen: four starting points (explainer, walkthrough or briefing; lyric film from a song; kinetic film from a script; connect an agent)" width="88%">
  <br><sub>The start screen. Below it: the video types with their templates, the style gallery and your videos.</sub>
</p>

## What you can make

### Narrated walkthroughs, briefings and explainers

<img src="docs/images/walkthroughs.jpg" alt="Stills from three example walkthroughs: a claim tracker, a service briefing with risks to watch, and how to brief an agent" width="100%">

2 to 25 minute slide videos from a JSON spec, or from a transcript and screenshots that Claude reads and turns into the spec:
screenshots with zooms and callouts, charts, diagrams, icons and word-timed captions. Eleven ready video types (app walkthroughs,
daily and budget briefings, systems diagrams, workflow explainers, showcase films, Academy lessons and more) each come with a
template, instructions, an example and a schema, so an agent can fill one without design work. The three above are in
[`gallery/walkthroughs/`](gallery/walkthroughs/) with their specs (all fictional organisations).
See [docs/WALKTHROUGHS.md](docs/WALKTHROUGHS.md) and [docs/VIDEO-TYPES.md](docs/VIDEO-TYPES.md).

### Lessons with a presenter

<img src="docs/images/presenters.jpg" alt="The two AI presenters, Verity and Tristan, on a plain studio background" width="100%">

The `academy-presenter` type: instructor-led Alberta AI Academy lessons taught by the AI presenters Verity and Tristan, lip-synced
beside glass-panel motion graphics at 1080p60. Lip-sync is a paid step, so the job stops after the narration until its owner
approves the narration and a budget. See [presenter/README.md](presenter/README.md).

### Lyric and kinetic films in 73 styles

The banner at the top is one title card in 72 of the styles. Drop a song and the words land on their sung timestamps and the cuts
on measured beats; give it a voice-over or a script (ElevenLabs or Google voices) and the speech rhythm drives the same motion.
Live previews play in the browser before anything renders. Browse every style in [`gallery/`](gallery/) (`gallery/index.html`).

## How it works

| Mode | You provide | You get |
|---|---|---|
| **Song** | a track (+ optional known lyrics) | a lyric / music film: words on their sung timestamps, cuts on measured beats, facts in instrumental gaps |
| **Voice-over** | a narration recording (+ optional music bed, known script) | an explainer: transcribed captions, Claude-storyboarded section titles and fact cards, music bed ducked under the voice |
| **Script** | text + a chosen ElevenLabs voice, or a voice sample to clone (with consent) | the same explainer, narrated by **ElevenLabs v4** (fixed engine) with exact word timings from the TTS alignment |
| **Walkthrough** | a JSON spec ([blank template](app/schemas/walkthrough.template.json)), *or* a transcript + images in order | a 2–25 min narrated slide video (walkthrough, explainer, briefing or story): screenshots with zooms and callouts, charts, diagrams, icons, burned-in captions + VTT/SRT. Claude reads the images and drafts the spec. See **[docs/WALKTHROUGHS.md](docs/WALKTHROUGHS.md)** |
| **Video types** | a slug (`prototype-explainer`, `story-briefing`, `systems-diagram`, `app-walkthrough`, `workflow-explainer`, `daily-briefing`, `budget-briefing`, `showcase-film`, `agency-explainer`, `academy-lesson`, `academy-presenter`) + the filled template | the Government of Alberta explainer, trainer, walkthrough, briefing and Academy lesson formats (11 types), each with a template, instructions, example and schema an agent can fill without design work. See **[docs/VIDEO-TYPES.md](docs/VIDEO-TYPES.md)** and **[docs/KITS.md](docs/KITS.md)** |

This repo has three parts:

1. **`motion-video`**, a web app with drag-and-drop upload, a live pipeline view (server-sent events), a song map, a lyrics editor,
   live in-browser style previews and streaming render progress.
2. **The motion-studio engine**: a frame-exact `seek(t)` canvas renderer, 73 styles, and audio analysis and review tools.
3. **Claude Code skills**: `/motion-studio` (the full studio process) plus vendored `/mg-*` specialist skills (from open upstream repos).

It was built for *The Deputy's Maximalist Team* invitation (Alberta AI Academy · Technology and Innovation) and
generalised so any team can make a film for any initiative.

---

## Quick start

```bash
git clone https://github.com/GovAlta/MVAI.git && cd MVAI
./setup.sh            # npm deps + Chromium, Python venv (librosa, faster-whisper), checks ffmpeg
npm start             # → http://localhost:8080
```
Requirements: Node ≥ 20, Python ≥ 3.10, ffmpeg. A GPU is not needed: frames render in headless Chromium with SwiftShader,
and transcription runs on CPU.

### Narration (voice-over and script modes)
- **ElevenLabs voices always use the `eleven_v4` engine**, through Ent Tools (`$ENT_TOOLS_URL/v1/proxy/elevenlabs`), with a fallback account
  (`ELEVENLABS_API_KEY`) when Ent Tools' account runs out of credits. Google Cloud Text-to-Speech voices (`google-ca`, in Montréal) are the
  default for Protected A/B work (`pipeline/classification.py`, docs/KITS.md). For ElevenLabs the user must pick a voice:
  34 stock voices with previews, the account's cloned voices, or a new **instant clone from a 1–3 minute sample**. Cloning needs
  the consent box ticked: "I have the speaker's documented consent". Long scripts are narrated in paragraph chunks and stitched with exact offsets.
- **Mix:** a 0.6 s lead-in, plus the optional music bed looped, set −20 dB and sidechain-ducked under the voice, mastered to −16 LUFS / −1.5 dBTP.
- **Speech rhythm:** word onsets become the beat grid, phrase starts the downbeats, stressed words and numbers the hits, pauses and
  paragraphs the sections. Every style then pulses with the voice the same way it pulses with a song.
- **Storyboard** (`pipeline/storyboard.py`): Claude (`claude-sonnet-5-5` via Ent Tools) chooses section titles, fact cards and lists from
  the narration and the brief. Every heading and number is checked against the transcript and brief; anything ungrounded is dropped,
  and the rejected items are listed. The spoken line stays on screen as the caption under each card. Without a key, a heuristic storyboard is used.
- Start the server with the key loaded: `(source ~/.sandbox-env && env -u DATABASE_URL npm start)` in SHELL (without `env -u`, MVAI would
  use your own SHELL database), or set `ENT_TOOLS_URL` and `ENT_TOOLS_API_KEY`.

### Using the app
1. **Pick a mode** (Song · Voice-over · Script). **Drop a song** (mp3, wav, m4a, flac or ogg). Fill the **brief**: title, kicker, facts (big text + label), captions and a call to action.
   *Load the Maximalists example* shows a complete brief. Optionally paste the known lyrics.
2. Watch the **pipeline** stream live: upload → decode → beats & sections → waveform → transcribe → lyric lines → timeline → render → package.
3. Check the **song map**. It shows sections, downbeats, every word, and the generated cues; click anywhere to play from that point.
   Fix any misheard lyric in the **lyrics editor** and choose *Re-time & rebuild*. The timing is re-aligned to the audio.
4. **Pick styles.** *Live preview* plays the real film in your browser instantly, before any render.
5. **Render**: *Smooth* (1080p60, default), *HD* (1080p30) or *Quick* (540p30). Each style renders in parallel workers. Live frames, fps and ETA stream in as it runs.
   When it finishes you get the master MP4, a share copy under 25 MB (for Teams or email), a poster frame and a contact sheet.

How the timeline is built (`pipeline/auto_timeline.py`): the intro gets the opening card and title, sung lines drive the lyric cues,
and lines that repeat are treated as the chorus and hit harder. Facts fill instrumental gaps (four or more facts in a long gap become a
rapid-fire run), captions sit over verses, and the call to action owns the outro. Every boundary snaps to a measured downbeat.
Anything from the brief that didn't fit is listed under the timeline.

### API (for automation)
| Method | Path | |
|---|---|---|
| `POST` | `/api/jobs` | multipart: `mode` (`song`·`voice`·`script`), `audio` (song or voice-over), `bed` (music bed), `sample` (voice to clone), `brief` (JSON), `model` (whisper: `medium`·`large-v3`·`small`·`none`), `lyrics` (known lyrics or script), `script`, `voice_id`, `voice_name`, `clone_name`, `consent` (`yes`), `speed`, `style`. Returns `{id}` |
| `GET` | `/api/voices` | ElevenLabs voices (stock + clones) and the fixed model `eleven_v4` |
| `GET` | `/api/jobs/:id/events` | **SSE**: `snapshot`, `stage`, `log`, `analysis`, `waveform`, `lines`, `timeline`, `status`, `render` |
| `GET` | `/api/jobs/:id` | full state snapshot |
| `POST` | `/api/jobs/:id/content` | `{lyrics?, brief?}`: re-time lyrics and rebuild the timeline |
| `POST` | `/api/jobs/:id/render` | `{styles:[...], quality:'full'|'preview'}` |
| `GET` | `/api/styles` · `/api/jobs` | style catalogue · recent jobs |
| `GET` | `/jobs/:id/films/<style>/index.html` | the live, seekable film page (`?t=62.8` freezes a frame) |

Environment: `PORT` (8080), `JOBS_DIR`, `PYTHON`, `MAX_RENDERS` (films at once; default CPUs/8, the `Dockerfile` sets 1), `RENDER_WORKERS` (browsers per film; the `Dockerfile` sets 6).
The full list of settings is in [docs/CONFIGURATION.md](docs/CONFIGURATION.md).
A full 3.6-minute song at 1080p30 is about 6,500 frames, which takes about 2.5–15 minutes depending on the style and the CPU.

### Deploying
`Dockerfile` is `FROM motion-video-base:latest` plus the app code. The base image (`Dockerfile.base`, on `node:22-bookworm-slim`, with
Chromium, the Python venv and the pre-fetched `medium` Whisper model) is built separately by `deploy/build-base.sh`. Academy presenter
lessons use their own image, `Dockerfile.presenter`.
On the SHELL sandbox you can run it locally (`npm start`). The live service is a web service plus the build-worker pool `mv-worker`,
the render job `mv-render` and the presenter job `mv-presenter`, all running as `mvai-run`. The first install is in
**[docs/INSTALL-GOA.md](docs/INSTALL-GOA.md)**; every redeploy after it is `deploy/republish.sh` (see **[DEPLOY.md](DEPLOY.md)**). How the parts fit:
**[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

---

## Service features (multi-user, durable, AI-callable)
In short:
- **Per-user:** jobs are owned by the `X-Forwarded-Email` identity (or an API key), and listed, downloaded and logged per person.
- **Durable:** a Postgres job index plus an append-only audit log (`mv_events`), with files in a **private bucket per person** in Canada (the app runs as its own account, `mvai-run`for who can read them)
  (public access prevention enforced, no bucket links; the owner can manage it via *my bucket ↗*). The only public access is the app's own
  share link (`/share/<token>`, Unclassified videos only, 1-30 days). Unfinished jobs resume after a restart.
- **Parallel:** bounded analysis and render queues sized from the CPU count; each film renders across several headless browsers.
- **For AI:** REST `/api/v1` (OpenAPI at `/api/v1/openapi.json`, JSON creation from `audio_url`, a script or a walkthrough spec, `auto_render`) and an
  **MCP server at `/mcp`** with 28 tools:
  - films: `whoami`, `list_styles`, `list_voices`, `create_video`, `get_video`, `render_video`, `list_videos`, `get_storyboard`, `update_content`;
  - Academy presenter: `approve_presenter` (starts the paid lip-sync);
  - batches and sharing: `create_batch`, `get_batch`, `list_batches`, `share_video`, `send_feedback`;
  - video types: `list_video_types`, `get_video_type`, `get_screens`;
  - walkthroughs: `get_walkthrough_template`, `list_walkthrough_examples`, `get_walkthrough_example`, `search_vectors`, `check_walkthrough`
    (the writing checks), `draft_walkthrough`, `create_walkthrough`, `get_walkthrough_spec`, `update_walkthrough`, `list_library`.

  Details: [docs/API-REFERENCE.md](docs/API-REFERENCE.md). Callers authenticate with an API key (`X-API-Key: mvk_…`, created in the app under **API keys**); their videos go to the key owner's private bucket. See **[docs/API-KEYS.md](docs/API-KEYS.md)**.
- **Style gallery** opens the start screen: hover to play, click for detail, pick for the next render.
- **Walkthrough examples** (fictional organisations) sit under the style gallery: watch, download the spec, or *Use as template*.
  Specs are in [examples/walkthroughs/](examples/walkthroughs/).

## The engine (`engine/`)
- `motion.js`: a pure-function-of-`t` toolbox: closed-form springs, the bezier ease set, seeded noise, the beat clock, type helpers and textures.
- `film.js` + `film.html`: bind `window.TIMELINE` (content) to `window.STYLE` (look). Cue types: `title`, `lyric`, `fact`, `facts`, `caption`, `cta`.
- `styles/*.js` + `*.md`: 73 styles (45 newly ported from lemo-opuscar and huashu-art-motion). Each renders every cue type. 68 pass the stress suite (`engine/stress.mjs`); aurora, constructivism, folk, morph and popart still have open stress findings (long text and empty-field edge cases) (a fix round is ready to run). The contract is in `STYLE_API.md`.
- Tools: `render.mjs` (parallel, frame-exact, audio mux, `--sub` motion blur, `--progress`, `--preview`), `stills.mjs`, `review.sh`,
  `share.sh` (under 25 MB), `append-clips.sh` (append clips of any shape on black, with `@start-end` trims), `beats.py`, `transcribe.py`,
  `align_lyrics.py`, `prep-audio.sh`, `new-film.sh`, `use-style.sh`, `build-gallery.py`.
- 3D: three.js renders headless here (WebGL via SwiftShader). Serve the page over HTTP (ES modules), as the app does.

**Styles.** Film-proven at full length: `swiss`, `signal`, `morph`, `riot`, `aurora`. Library: `artdeco`, `bauhaus`, `blueprint`, `brutalist`, `constructivism`, `cutpaper`,
`deconstructed`, `editorial`, `folk`, `glass`, `isometric`, `keynote`, `manim`, `noir`, `pixel`, `popart`, `silentfilm`, `silkscreen`, `sketchbook`, `spytitles`, `stainedglass`, `velvet`, `vox` (the 9 ported from lemo-opuscar and huashu-art-motion are credited in each preset doc).
See `gallery/index.html` and `gallery/contact-sheet.jpg`.

## Claude Code skills (`skills/`)
```bash
skills/install.sh                              # → ~/.claude/skills (all projects)
skills/install.sh /path/to/project/.claude/skills
```
- **`/motion-studio`**: brief → facts → measure audio → timeline → style → stills and critique (3+ rounds) → render → review → deliver.
  It triggers on "motion graphic", "launch/invitation/lyric video", "sizzle", "style gallery". It includes the doctrine (`doctrine/rules.md`),
  the critique rubric, the brief template, the 18-repo survey and the style index.
- **`/mg-*`**: 23 specialist skills. They are vendored from upstream repos (HyperFrames, GSAP, LottieFiles principles, cth9191 animate,
  Howseen, whaleyxbt, AbubakrChan, buildwithhanif, Barty-Bart, charlie947, haidrrrry, huashu-art-motion, lemo-opuscar).
  All 83 upstream skills are kept for reference in `skills/motion-studio/vendor/`, with `MANIFEST.json`. The official Remotion skills
  (remotion-dev/skills) have no licence file, so they aren't redistributed: `npx skills add remotion-dev/skills`. The community Remotion
  skill `mg-remotion-motion-graphics` (haidrrrry/claude-remotion-skill) is vendored with its MIT licence, see
  [THIRD-PARTY.md](THIRD-PARTY.md).

## Also in the repo
- `community/`: further open-licensed GSAP / Opus 5.5 motion projects, with their licences (see `community/README.md`).
- `examples/maximalists/`: the brief, lyrics, timeline builder and agent brief behind the invitation films.

## Sources and licences
Original posts: https://x.com/seeconvm/status/2106096193235259564 · https://x.com/0xMovez/status/2104216919033192746 ·
https://x.com/flxrnc/status/2105311836190978392 · https://x.com/grokkedd/status/2110431011477529030.
Vendored skills keep their upstream licences (MIT / Apache-2.0; heygen-com/hyperframes is Apache-2.0, so keep its NOTICE); the full list is in
[THIRD-PARTY.md](THIRD-PARTY.md), and this project's own licence is in [LICENSE](LICENSE).
Unlicensed material (remotion-dev/skills, PDoomVideo, AbubakrChan's sample films) is not included. Fonts are SIL OFL via
Fontsource. The engine, styles, pipeline and app are original code written for this project.

## Documentation map
| Document | What it covers |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | how the web service, build workers, render job, presenter job, Postgres and buckets fit together |
| [docs/INSTALL-GOA.md](docs/INSTALL-GOA.md) | first install in the Government of Alberta project, step by step |
| [DEPLOY.md](DEPLOY.md) | redeploys (`deploy/republish.sh`), service settings, the render and presenter jobs |
| [docs/CONFIGURATION.md](docs/CONFIGURATION.md) | every environment variable and its default |
| [docs/API-REFERENCE.md](docs/API-REFERENCE.md) | REST `/api/v1` and the 28 MCP tools |
| [docs/API-KEYS.md](docs/API-KEYS.md) | API keys, who is trusted, delegate keys (Atlas), usage limits |
| [docs/WORKERS.md](docs/WORKERS.md) | the build-worker pool `mv-worker` |
| [docs/VIDEO-TYPES.md](docs/VIDEO-TYPES.md) · [docs/KITS.md](docs/KITS.md) · [docs/WALKTHROUGHS.md](docs/WALKTHROUGHS.md) | video types, kits and walkthrough specs |
| [LICENSE](LICENSE) · [THIRD-PARTY.md](THIRD-PARTY.md) | this project's licence and the third-party material it includes |
