# Walkthrough videos: animated, narrated slide videos from one JSON spec

motion-video makes **walkthroughs** (how to use a product or follow a process), **explainers** (how something works),
**briefings** (status, numbers, decisions) and **stories**, from 2 to 25 minutes. Every frame is drawn: slides, screenshots with
zooms and callouts, charts, diagrams, icons and illustrations, timed to the narration (ElevenLabs v4, or Google voices in Canada for Protected work). No screen recording, cursor capture
or clip stitching is involved, so the same spec renders the same video anywhere.

## Three ways in
| You have | Do this |
|---|---|
| Nothing yet | `GET /api/v1/walkthrough/template?download` → fill it in → `POST /api/v1/walkthroughs {spec, images}` |
| A transcript and some images | `POST /api/v1/walkthroughs {transcript, images, type, theme}`: the AI drafts the spec, then builds and renders (or stops for review with `auto_build:false`) |
| An example to adapt | `GET /api/v1/walkthrough/examples` → `GET …/examples/<name>` → edit → create |

MCP (`POST /mcp`) has the same loop: `get_walkthrough_template`, `list_walkthrough_examples`, `get_walkthrough_example`, `search_vectors`,
`draft_walkthrough`, `create_walkthrough`, `get_walkthrough_spec`, `update_walkthrough`, `get_video`. In the app, it's the **Walkthrough** tab:
drop in images, drag them into order, paste the transcript, then *Draft with AI* → review → *Build*.

## The spec (JSON Schema: `GET /api/v1/walkthrough/schema`)
```jsonc
{
  "type": "walkthrough", "title": "Submitting a travel expense claim", "theme": "slate",
  "voice": { "name": "Matilda" },            // ElevenLabs (eleven_v4) for Unclassified; "provider": "google-ca" | "google" for Google voices (see Voice)
  "footer": "Example data",
  "assets": {
    "home":  { "upload": "home.png", "kind": "screenshot", "alt": "Ledgerline home page" },   // attached file
    "hero":  { "generate": "an editorial illustration of …" },                                // AI illustration, labelled on screen
    "site":  { "screenshot": { "url": "https://…", "selectors": { "submit": "#submit" } } },  // captured page + named regions
    "spot":  { "vector": "spot:security" }                                                     // built-in vector graphic
  },
  "scenes": [
    { "type": "title", "title": "Expense claims", "narration": "This walkthrough shows how to submit a claim.", "icon": "receipt" },
    { "type": "chapter", "title": "Start a claim", "duration": 2.5, "transition": "zoom" },
    { "type": "image", "image": "home", "narration": "Select New claim in the top right.",
      "focus": [{ "cue": "New claim", "region": [0.80, 0.04, 0.16, 0.07], "label": "New claim", "style": "badge" }] },
    { "type": "cta", "narration": "That's it.", "cta": { "text": "Submit your claim", "link": "finance.example" } }
  ]
}
```
**Callout regions** (`focus[]`) are `[x, y, w, h]` fractions of the image. Instead of `region` a callout can name what to point at with
`target`: the name of a screenshot selector (`"target": "submit"` with the `site` asset above), or else the text on the screen
(`"target": "New claim"`), which the build finds with OCR (Tesseract) and boxes with its button. Text that is not found leaves the
callout out and warns with the closest texts read; every match is in `content/targets.json`. Matching rules are those of the
goa-kinetic walk scenes ([docs/kits/goa-kinetic-screen.md](kits/goa-kinetic-screen.md#pointing-at-text-or-pixels-target-region_px)).
**Scene types:** `title` · `chapter` · `bullets` · `image` (motion `focus` | `kenburns` | `none`, with callouts `box` | `spotlight` | `badge` | `arrow` | `blur`) ·
`split` (image + bullets) · `stats` · `chart` (bar/line/hbar) · `quote` · `steps` · `compare` · `diagram` (flow/cycle/hub) · `code` · `cta`.
**Transitions** per scene: `cut` · `fade` · `slide` · `wipe` · `zoom`. **Themes:** `civic` · `slate` · `paper` · `midnight` · `signal` (+ optional `accent`).

## Classification
Every video is marked **Unclassified** unless the requester says otherwise: `"classification": "Protected A"` (any label) is drawn as a
small pill at the top right of every frame (`"marking": false` hides it) and recorded on the job and in the library. Protected A and
Protected B narration is voiced by Google in Canada unless the spec names another provider (see Voice). ElevenLabs (an explicit
`"provider": "elevenlabs"`, or a cloned voice) and generated images process outside Canada: a notice at Protected A, and at Protected B the
build stops unless `"external_processing_ok": true` records that the content owner approved it. Above Protected B nothing is processed.
Rendering and storage stay in Canada (Cloud Run and buckets in northamerica-northeast1). The full table is in docs/KITS.md (Classification).

## Voice
`"voice": { "provider": …, "name": …, "speed": 1.0, "model": … }`

| `provider` | Service | Where | Default for |
|---|---|---|---|
| `elevenlabs` | ElevenLabs eleven_v4 through Ent Tools, with its character alignment | outside Canada | Unclassified |
| `google-ca` | Google Cloud Text-to-Speech, regional endpoint `northamerica-northeast1-texttospeech.googleapis.com` | Montréal, in Canada | Protected A and B |
| `google` | Google Cloud Text-to-Speech, global endpoint `texttospeech.googleapis.com` (models Montréal does not serve) | cross-border Google, allowed up to Protected B | none |

- **Google voices** (`name`): Charon (male, informative), Kore (female, firm), Puck (male, upbeat), Aoede (female, breezy), Iapetus (male,
  clear), Sulafat (female, warm), Achird (male, friendly), Zephyr (female, bright), Orus (male, firm), Leda (female, youthful), Gacrux
  (female, mature), Sadaltager (male, knowledgeable). An ElevenLabs name with a Google provider is mapped by gender (female to Kore, male
  to Charon; an unknown name to Kore) and the build notes say which voice was used.
- **Model** (`model`, Google only): `gemini-3.1-flash-tts-preview` by default; when Google refuses the preview, the build falls back to
  `gemini-2.5-flash-tts` (for an hour). A model named in the spec is not swapped.
- **Word timings.** Google returns audio only. The build hears each scene back with faster-whisper (`base` when it is in the image, else
  the pre-downloaded `medium`; `MV_ALIGN_MODEL` overrides) and maps the recognised words onto the narration's own words (difflib
  alignment; words heard differently, such as numbers, share the time of what was heard; missing words are interpolated by length). The
  first word starts at the speech onset. Measured 2026-10-18 against ElevenLabs' own alignment (303 words): mean start error 0.086 s with
  `base` (0.077 s with `medium`, 0.086 s with `small`); `base` is about 6 times faster than `medium` (about 10 s for 2 minutes of speech).
  Captions and cues use these times exactly as they use the ElevenLabs ones (`audio/words.json`).
- **Cache.** Each scene is cached by text, voice, speed, provider and model, as for ElevenLabs.
- **Long text** is sent in pieces of at most 1,200 characters, cut at sentence ends (Google ends a request after 60 s), 4 at a time.
- **Notes.** The build warnings say which provider, voice and model were used, and `content/timeline.json` has `voice`
  (`{provider, name, model, region, align}`). Usage: `content/usage.json` counts `tts_chars` (ElevenLabs) and `tts_chars_google` separately.
- **Credentials.** The runtime service account through the metadata server on Cloud Run; locally `MV_GOOGLE_ACCESS_TOKEN` or
  `gcloud auth print-access-token --account $MV_GOOGLE_ACCOUNT`. The quota project is `MV_GCP_PROJECT` (default example-project).

## Timing: the narration drives everything
- Each scene is voiced separately and cached; changing one scene re-voices only that scene.
- A scene lasts lead (0.35 s) + its narration + tail (0.75 s) + optional `hold`. Silent scenes use `duration`.
- Every `cue` is a phrase copied exactly from the scene's narration. The bullet, stat, step, diagram node or callout appears when that phrase is
  spoken. Missing cues are spaced evenly and reported as warnings. Callouts are held at least 1.5 s apart.
- Output: the MP4, plus `captions.vtt` and `captions.srt`. Captions are also burned in, unless `captions: false`.

## Images
- **Raster images supplied with the request:** `images[]` items of `{name, url | base64, note?}` (JSON), or `asset` file fields (multipart), in order.
- **Built-in vectors:** `GET /api/v1/vectors?q=security` searches 28 spot illustrations (`spot:<name>`) and about 2,100 Lucide icons. They're tinted to the theme.
  Use one as an asset (`{"vector": "spot:ai"}`) or inline (`"icon": "shield-check"` on bullets, steps, stats, diagram nodes, title/chapter/cta).
- **AI illustrations** (`generate`) are labelled "AI-generated illustration". Never use them for screenshots, data, logos or real people.
- **Matching (draft mode):** Claude reads each image (what it is, a caption, visible text, UI elements with their regions) and places it on the
  section whose narration matches best, without breaking your order. Callouts are aimed at the elements the narration names.
  Results: `GET /api/v1/jobs/<id>/spec` → `draft_report` (coverage of the transcript, image→scene matches, remaining issues).

## Writing checks: Simplified Technical English and plain spoken narration
Every spec is checked by `pipeline/narration_check.py`, the same rules the dossier and narration-standards skills use, without project-specific lines:
- **ASD-STE100:** descriptive sentences of 25 words or fewer, instructions of 20 or fewer; active voice; no sentence that starts with an -ing word;
  no semicolons joining sentences; no em or en dashes; approved simple words (use, not utilize or leverage; get, not obtain; make sure, not ensure; ...).
- **Spoken narration:** complete sentences (no fragments); no softeners (just, simply, really) or hype (seamless, powerful, unlock); no rhetorical
  questions; no aside between a subject and its verb; "select", not "click"; numbers as words; "these/those <noun>" repeats a noun already heard;
  an acronym is spelled out the first time.
- **On-screen text** (every string a scene shows: titles, bullets, steps, labels, chips, captions, notes, footer, callouts, CTA) gets the word
  rules (dashes, approved words, hype) at `warn` level. Ids, cues, asset references, URLs, file names and styling values are skipped. Quotes and
  code are never changed.
- **Passive voice** (`info`): be + a past participle that is an action ("the claim is approved"). A state is not flagged ("the render is done",
  "the file is ready", "the video is Unclassified"); a participle followed by "by" always is. Cases: `pipeline/tests/test_narration_check.py`
  (`python3 -m unittest discover -s pipeline/tests`).

Levels: `error` (fix before voicing), `warn` (should fix), `info` (read it over: passive voice, acronyms). Where they run:
- `POST /api/v1/walkthrough/check {spec}` and the MCP tool `check_walkthrough`: findings with a fix for each, no build. Each finding has
  `level`, `rule`, `scene`, `field` (the key inside the scene, e.g. `steps[2].label`), `path` (JSON pointer, `/scenes/3/steps/2/label`), `text`
  (the value), `fix` and `group`: `writing` for the rules above, `spec` for placeholders, schema, cues, asset ids and regions (`kind` says which).
  `counts` is the total; `by_group` gives `{writing: {error, warn, info}, spec: {...}}`; `summary` says it in one line.
- Every build: findings go into the job's warnings and `GET /api/v1/jobs/<id>/spec` → `writing`. Set `"style_check": "strict"` in the spec to refuse
  to build while an error remains, or `"off"` to skip.
- AI drafts: titles, bullets and other text the AI writes follow the rules. Narration depends on `edit`: `verbatim` (default) voices your transcript as
  written and reports what breaks the rules; `plain` has the AI rewrite it to the rules, then checks that every number and name from the transcript
  is still in the video. In the app: *Narration wording → Keep my words / Rewrite in plain English*; *Check writing* in the JSON panel.

The checker approximates the standard. It does not hold the licensed STE dictionary, so a person still reads the script once before it is voiced.
Also enforced as warnings: every cue must occur in its scene, and nothing goes on screen that the requester did not supply.

## Render times
Renders run on **Cloud Run Jobs** (`mv-render`): each film is split into time slices of about 4 seconds, one 2 vCPU / 4 GiB machine per
slice, up to 200 machines at once (the engine draws any frame from its timestamp alone, so slices are independent). Each machine fetches only
what its slice draws; a slice that shows a screen recording runs one browser (memory) and a browser that crashes is reopened on the same
frame. The audio is encoded while the machines render, so the service joins the slices and the audio with stream copies. Failed slices are
rendered again in the cloud once before the service would render a film itself. Machines are billed only while they render.

Measured on 2026-10-18 after the render fixes (three films started together, 4 s slices, audio encoded during the render):

| Film | Machines | Total | Machines rendering | Join |
|---|---|---|---|---|
| 5:24 tour with five screen-recording clips | 81 | 43 s (was 10-14 min, service fallback) | 38.9 s | 3.7 s |
| 1:38 app walkthrough with a screen recording | 25 | 35 s (was 12 min 45 s) | 33.5 s | 1.6 s |
| 2:21 prototype explainer | 36 | 32 s (was 56-160 s) | 30.4 s | 1.5 s |

Earlier measurements (2026-10-16, 8 s slices, 20 machines):

| What | Time |
|---|---|
| Machine boot (20 at once): request → container running → Chromium painting | 12 s → 14 s (slowest 15 s) |
| 2:53 walkthrough, 1080p30, 20 machines | 43 s render (was 288 s on the service alone), downloadable 1 s later |
| 2:23 briefing + 0:19 song film (60 fps) at the same time, 17 + 3 machines | 45 s and 53 s |
| A third film started while all 20 machines were busy | waited about 45 s, then 53 s |

Before the 2026-10-18 fixes, any slice with a screen recording ran out of memory and the whole film fell back to the service (10 minutes
or more for a 5-minute walkthrough). When other films are waiting, a film takes at most half the pool, so short jobs are not held behind long
ones. If the cloud render still fails, the service renders the film itself, one film at a time, and says so in the job log.

Use `quality: "preview"` (540p30) for drafts. Narration is cached per scene, so a rebuild after an edit re-voices only the scenes that changed.
