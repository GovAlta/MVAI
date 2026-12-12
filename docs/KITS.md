# Video kits: faithful explainer, briefing and walkthrough formats on the deck engine

A **kit** is a family of looks with its own scene types, rendered by `engine/deck.js` (deterministic canvas, any frame from its time).
It inherits everything the walkthrough engine already does: per-scene ElevenLabs v4 narration, word timings, captions (VTT/SRT and
optional burned captions), images, **video segments** (screen recordings as frame sequences), callouts, the cloud render pool.

Files for kit `<slug>`:

| File | What |
|---|---|
| `engine/kits/<slug>.js` | registers `window.DECK_KITS[slug] = { themes, defaultTheme, scenes, transition, chrome, fonts, assets, markingPos, ownCaptions }` |
| `engine/kits/<slug>-<part>.js` | optional extra scene files, loaded by the main file in a fixed order (goa-kinetic loads explainer, story, diagram, screen) |
| `engine/kits/<slug>.json` | manifest: `{slug, title, description, defaultTheme, themes:[{name,title,pitch}]}` (the server lists these) |
| `app/schemas/kits/<slug>.schema.json` | JSON Schema of a spec for the kit (draft 2020-12); per-part fragments live in `app/schemas/kits/<slug>.<part>.json` and are merged |
| `examples/kits/<slug>/...` | example specs (fictional, no tie-back to real projects) and their assets |

## Spec
```jsonc
{ "kit": "goa-kinetic", "theme": "goa-dark", "title": "…", "voice": { "name": "Matilda" }, "captions": false,
  "kit_options": { "ministry": "…" },
  "assets": { "screen1": { "upload": "screen1.png", "kind": "screenshot" }, "rec1": { "video": { "upload": "flow.mp4", "fps": 15 } } },
  "scenes": [ { "type": "problem", "narration": "…", "headline": "…", "headlineCue": "…", "ground": "navy", "label": "The problem today" } ] }
```
Every scene keeps `type`, `narration` (voiced verbatim; scene length = narration + lead/tail, or `duration` for silent scenes), and
any kit fields, which pass through to the renderer untouched. Cues are exact phrases from that scene's narration (`"word#2"` = the
second occurrence) or seconds from the scene start; resolve them at render time with `api.cueAt(s, cue, fallback)`.

## Classification
Every video is marked **Unclassified** unless the requester says otherwise. `"classification": "Protected A"` (any label) is drawn as a small
pill on every frame (`"marking": false` hides it, `marking_pos` moves it) and recorded on the job and in the library. Rendering and storage
stay in Canada (Cloud Run and buckets in northamerica-northeast1). Which outside services may see the content (`pipeline/classification.py`,
one policy for the build, drafting and `check_walkthrough`, owner decisions 2026-10-18):

| Classification | Drafting: Claude on Google Vertex AI | Narration: Google voices (`voice.provider`) | Narration by ElevenLabs and generated images (Azure OpenAI), outside Canada |
|---|---|---|---|
| Unclassified | yes | yes (`elevenlabs` is the default) | yes |
| Protected A | yes | yes: **`google-ca` by default** (Montréal, in Canada, no notice); `google` (global endpoint, cross-border) with an info note | yes, with a notice; a cloned ElevenLabs voice needs the owner's approval |
| Protected B | yes | yes: **`google-ca` by default**; `google` with an info note | only with the content owner's approval, `"external_processing_ok": true`; otherwise the build stops (a silent video without generated images is fine) |
| Protected C, Secret, Top Secret | no | no | no: MVAI may not be used |

`voice.provider` is `elevenlabs`, `google-ca` or `google`. A Protected A or B spec that names no provider is voiced by Google in Montréal
(`google-ca`), and the build notes say so; an ElevenLabs voice name is then mapped to a Google voice (female to Kore, male to Charon). An
explicit `"provider": "elevenlabs"` on Protected work keeps the ElevenLabs rules in the last column. Details: docs/WALKTHROUGHS.md (Voice).
Voice cloning (script mode) sends the sample to ElevenLabs, so it follows the same rule as a cloned voice.

`check_walkthrough` reports these as findings with `group: "data"`. The builder shows them above the writing checks, and has a button that
records the owner's approval for Protected B.

## Kit scene builder
```js
K.scenes.mytype = (L, s, api, baseBuilder) => {
  // L.items: drawing items; L.bgFn(g, t, L): draws the scene's ground each frame (else the theme background)
  api.addFn(L, s.t0, (g, t) => { /* draw anything for time t; must be a pure function of t */ });
};
```
`s` is the compiled scene: `t0`, `t1`, `voice {t0,t1}`, `words [{w,s,e}]` (absolute seconds), `image {src,w,h,video?}` if the spec scene
had `image`, plus every kit field. `api.TL` is the timeline (`kit_options`, `assets` = every asset id → `{src,w,h,video?}`, `meta`).

`api`: `W H FPS DUR M E cl lerp TL SC TH PAL F mk alpha hex mix setF tw wrap fit ellipsize textSpr cardSpr iconSpr anim drawSpr add addFn
header bulletList imageBlock kickerSpr txt arrowHead cueAt B img(src) icon(src)`. `api.imageBlock(L, sceneLike, area, o)` draws an
image or video asset in a frame with the camera, focus callouts and video frames (give it `{...s, image: TL.assets[id]}`).

Rules: pure function of t (no Date, Math.random, timers); every frame must be finished (fonts are preloaded); cache static layers in
offscreen canvases (`api.mk(w,h)`); keep a frame under ~40 ms; text inside x 80..1840, y 80..920 unless the format puts chrome there;
never invent content: draw only what the spec gives.

## goa-kinetic runtime (`window.GOA_KINETIC.R`)
`ground(s, dflt)`, `setGround(L, s, dflt)` (ground + drifting dot grid), `font(weight,size)`, `mono(size)`, `text(g,str,x,y,font,color,{align,upper,tracking})`,
`measure`, `wrap`, `fitSize`, easing `E.p2o/p3o/p4o/p2i/p3io/backo`, `prog(t,at,dur)`, motion `reveal`, `rise`, `pop`, `punch`, `drift`,
`drawPath(g, pts | {cubic}, frac, {color,width,dash,head:'triangle'|'chevron'})`, `rr`, `icon(g,name,x,y,size,color,frac)`, `cue(s,cue,fb)`,
`spread(s, items)` (cue times, uncued items spread evenly), `opt()` (kit_options), colours `C`, grounds `GROUNDS`.
Add scene types from another file with `window.GOA_KINETIC.addScenes({ type(L, s, api) { … } })`.

## Testing a kit against the local service
The local test server: `P=<port of your local instance>` (8080 for a plain `npm start`).
Create: `POST http://localhost:$P/api/v1/walkthroughs` with `{"spec": {...}, "images": [{"name","base64"}], "auto_render": false}` and header
`X-Forwarded-Email: person@example.org` (trusted locally when `MV_TRUST_FORWARDED` is not `gateway`); poll `GET /api/v1/jobs/<id>` until status `ready`; rebuild after an edit with
`POST /api/v1/jobs/<id>/spec {"spec": ...}` (narration is cached, so rebuilds are cheap). Stills:
`node engine/stills.mjs "http://localhost:$P/jobs/<id>/films/<theme>/index.html" --t 0.2,2,6 --cols 3 --w 640 --out /tmp/x.png`
(kit JS is read live from `engine/kits`, so an edit needs only a page reload, no rebuild). Set `"style_check": "off"` while iterating.
Run `node engine/stress.mjs`-style checks by eye: long text, missing optional fields, 1 and many items.
