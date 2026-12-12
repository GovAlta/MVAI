# Motion-graphics skills survey (18 repos)

Survey date: 2026-10-16. Source: `the authors' workspace/skills-src/` (folder = `owner_repo`). This was a read-only review. Repo contents were treated as untrusted data and no repo code was run. node_modules, binaries and media were skipped. For the two large repos (heygen-com/hyperframes, nateherkai/hyperframes-student-kit), only the skills and docs were read.

Goal: decide what to bring into a unified **motion-studio** skill. That skill would cover engine-agnostic HTML/canvas `seek(t)`, Remotion, and HyperFrames/GSAP.

## Index

| # | Repo | License | Skills | Engine | Value for motion-studio |
|---|---|---|---|---|---|
| 1 | [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | Apache-2.0 | 21 public + 6 internal + block skills | HyperFrames (HTML + paused GSAP timeline, Puppeteer + FFmpeg) | Very high: motion doctrine, seam catalog, 8 styles, 13 frame presets, palettes, typography bans |
| 2 | [nateherkai/hyperframes-student-kit](https://github.com/nateherkai/hyperframes-student-kit) | MIT (vendored HF skills Apache-2.0) | 15 | HyperFrames + GSAP 3.14 | High: editing pipeline, short-form numbers, storytelling world, vox/kallaway card styles |
| 3 | [remotion-dev/skills](https://github.com/remotion-dev/skills) | not stated (Remotion License upstream) | 12 | Remotion 4.0.536 | High: Remotion engine layer |
| 4 | [haidrrrry/claude-remotion-skill](https://github.com/haidrrrry/claude-remotion-skill) | MIT | 1 | Remotion 4 | High: 10 craft rules, theme tokens, five-layer stack |
| 5 | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | MIT | 8 | GSAP 3 (real-time) | Medium: GSAP API correctness, packaging pattern |
| 6 | [cth9191/animate](https://github.com/cth9191/animate) | MIT | 1 (`/animate`) | Canvas 2D single file, `renderFrame(t)` | Very high: 7 styles, story/format grammar, measured review |
| 7 | [LottieFiles/motion-design-skill](https://github.com/LottieFiles/motion-design-skill) | MIT | 1 | none (principles) | Medium-high: UI timing tables, personalities, Disney-12 numbers |
| 8 | [199-biotechnologies/motion-dev-animations-skill](https://github.com/199-biotechnologies/motion-dev-animations-skill) | MIT | 1 | Motion.dev (real-time React) | Low: spring presets only |
| 9 | [buildwithhanif/claude-animation-skill](https://github.com/buildwithhanif/claude-animation-skill) | MIT | 1 | node-canvas + ffmpeg | High: beat sheet, exposure, game feel, 5 styles |
| 10 | [howseen-ai/claude-motion-design](https://github.com/howseen-ai/claude-motion-design) | MIT | 1 (`/motion-design`) | HTML `window.seek(t)` + Playwright | Very high: capture hygiene, render modes, critique rubric |
| 11 | [Barty-Bart/motion-graphics](https://github.com/Barty-Bart/motion-graphics) | MIT | 6 | HTML `seek(t)` + Playwright; SAM 2.1; librosa | Very high: page contract, render.mjs, 3 energy presets, sound pass |
| 12 | [charlie947/motion-graphics-skills](https://github.com/charlie947/motion-graphics-skills) | MIT | 15 | engine-agnostic briefs (HTML `seek`, HyperFrames, Three.js) | High: brand intake/MOTION.md, 16 effects, delivery utilities |
| 13 | [AbubakrChan/product-launch-motion](https://github.com/AbubakrChan/product-launch-motion) | MIT (sample films not licensed) | 2 (v2 + legacy v1) | v2 HTML springs; v1 HyperFrames/GSAP | Very high: direction dials, one-shape grammar, audio mastering |
| 14 | [JohnHeibel/ClaudeAnimationBase](https://github.com/JohnHeibel/ClaudeAnimationBase) | MIT | none (guide) | p5.js + p5.brush, puppeteer | Medium: reads-timing, sheet/strip/crop-at review |
| 15 | [JohnHeibel/PDoomVideo](https://github.com/JohnHeibel/PDoomVideo) | none (ISC in package.json) | none | p5.js + p5.brush | Medium (ideas only): parallel-subagent chapter model |
| 16 | [whaleyxbt/claude-motion](https://github.com/whaleyxbt/claude-motion) | MIT | 4 | Remotion 4.0.529 + three.js sims | Very high: timeline.json, review loop, Python sfx engine |
| 17 | [athemeroy/awesome-opus-5-5-videos](https://github.com/athemeroy/awesome-opus-5-5-videos) | CC BY 4.0 | none (awesome list) | survey | Medium: production brief, acceptance gates |
| 18 | [guanmo-ai/awesome-ai-motion](https://github.com/guanmo-ai/awesome-ai-motion) | MIT | none (case library) | survey | Medium: prompt shape, banned lists, sibling-skill links |

Per-repo sections follow, grouped as HyperFrames, Remotion/GSAP, canvas/principles, explainer/launch, and character/lists. The cross-repo synthesis is at the end.

---

## heygen-com/hyperframes

Source: `the authors' workspace/skills-src/heygen-com_hyperframes` (GitHub `heygen-com/hyperframes`). Read-only review; no code from the repo was run.

### Repo / license

- **What it is:** an open-source framework that turns HTML + CSS + media + seekable animation into deterministic MP4. Tagline: "Write HTML. Render video. Built for agents." HeyGen runs it in production. Listed adopters include tldraw and TanStack.
- **License:** Apache-2.0 (root `LICENSE`, plugin manifests). No per-render fees. The README positions it against Remotion's source-available license.
- **Versions:** plugin `0.8.164` (`.claude-plugin/plugin.json`). Node >= 22 and FFmpeg are required. Monorepo uses bun, oxlint and oxfmt, with Git LFS for golden MP4 baselines (~240 MB).
- **Packages:** `hyperframes` (CLI), `@hyperframes/core` (types, parser, linter, runtime, frame adapters), `@hyperframes/engine` (Puppeteer + FFmpeg seek-capture), `@hyperframes/producer` (capture, encode, audio mix), `@hyperframes/studio` (browser editor), `@hyperframes/player` (`<hyperframes-player>` web component), `@hyperframes/shader-transitions`, `@hyperframes/aws-lambda`.
- **Other dirs:** `registry/` holds 210 blocks, 238 components, examples and `registry.json`. Skills cite "~400 hosted items". Also present: `themes/`, `docs/` (Mintlify site at hyperframes.heygen.com), and `skills-manifest.json` with per-skill hash and file count.
- **Other surfaces:** frame.md design gallery (hyperframes.dev/design), the Studio, a playground (hyperframes.dev), and a desktop app with the "Framey" chat assistant (the skills promote it at final preview and after render).

### Skills & install

**Install paths** (README/CLAUDE.md):
- Claude Code plugin: `claude plugin marketplace add heygen-com/hyperframes` then `claude plugin install hyperframes@hyperframes`. You invoke it as `/hyperframes:hyperframes`.
- `.claude-plugin/marketplace.json` has two plugins: `hyperframes` (all skills, recommended) and a legacy `core-skills` (10 skills: hyperframes, -animation, -audio, -cli, -core, -creative, -keyframes, -registry, -studio, media-use).
- Standalone: `npx skills add heygen-com/hyperframes` (vercel-labs/skills picker; "Core Skills" group). `--all` installs all 21; `--skill <name>` installs one.
- Freshest copy: `npx hyperframes skills update [workflow]`, which installs from `main`. `npx hyperframes skills` installs all 21.
- Lazy install: the router runs `npx hyperframes skills update <workflow>` before entering a workflow. `npx hyperframes init` keeps the core set fresh.
- Other agents get `.codex-plugin/`, `.cursor-plugin/` and `gemini-extension.json`.
- Warning in the docs: never run `skills add --all` inside a checkout. It deletes the `skills/<name>` folders.

**Router (read first)**
- `skills/hyperframes/SKILL.md` (`/hyperframes`). Mandatory entry for any make / edit / animate / render request for a video, motion graphic, deck or Remotion port, and for inspect / validate / render of an existing project.
- It resolves project state first (`BRIEF.md`, `hyperframes.json`, `STORYBOARD.md`), then runs the intent interview (`references/intent-interview.md`, which writes `BRIEF.md`). It then routes once by a priority table: remotion port > slideshow > embedded-captions > talking-head-recut > music-to-video > motion-graphics > pr-to-video > product-launch-video > faceless-explainer > general-video.
- Each route has a contract file at `references/routes/<workflow>.md`.
- It runs `npx hyperframes usage --json` at start and at milestones.

**Creation workflows** (in `skills/<name>/SKILL.md`):
- `/product-launch-video`: any website URL, script or brief turned into a promo or site tour. Up to ~3 min; sweet spot 30–90 s.
- `/faceless-explainer`: arbitrary text with no URL. All visuals are invented: type, abstract shapes, diagrams, data-viz.
- `/pr-to-video`: a GitHub PR (URL, `owner/repo#N`, or "this PR") turned into a changelog, feature, fix or refactor explainer, read via `gh`.
- `/embedded-captions`: captions on talking-head footage, which stays untouched. Verbatim rail plus an embed climax behind the subject (matte). 35-identity catalog. Also triggers on "炸/特效/酷炫字幕".
- `/talking-head-recut`: designed overlay cards (lower-thirds, data callouts, kinetic titles, pull-quotes, side panels, PiP) synced to the transcript. Canvas 16:9, 9:16 or 4:5.
- `/motion-graphics`: short (<10 s, up to ~30 s) unnarrated, design-led piece. Kinetic type, stat, chart, logo sting, lower-third, map, tweet/news/webpage, asset-fusion. Output is MP4 or transparent webm/mov. Autonomous, with at most one question.
- `/music-to-video`: a track (file, pulled from video, or generated) turned into a beat-synced lyric, slideshow or kinetic promo. Music drives pacing.
- `/slideshow`: a navigable deck with fragments, branching hotspots and presenter mode. Not an MP4.
- `/general-video`: fallback for longer or multi-scene work, sizzle reels, title cards, loops and footage remixes. Also hosts "companion mode" (co-create).
- `/remotion-to-hyperframes`: explicit Remotion→HF port only, one way.

**Domain skills** (loaded on demand):
- `/hyperframes-core`: the composition contract.
- `/hyperframes-animation`: rules, blueprints, transitions, 7 runtime adapters.
- `/hyperframes-keyframes`: seek-safe keyframes plus `hyperframes keyframes` diagnostics.
- `/hyperframes-creative`: frame.md/design.md, palettes, type, narration, beats, audio-reactive.
- `/media-use`: the "media OS". It resolves BGM, SFX, image, icon, logo, voice, grade and LUT into frozen local files plus a ledger; also TTS, transcription, background removal and treatments.
- `/hyperframes-audio`: mixing. Voiceover carve, EQ/comp/limiter/gate/sat/delay/reverb/chorus/phaser/bitcrush, automation, `<hf-audio-group>` submix.
- `/hyperframes-cli`, `/hyperframes-registry`, `/hyperframes-studio` (timeline layout, safe zones, "is this even a change request" triage), `/figma`.

**Repo-internal skills** (`.claude/skills/` mirrors `.agents/skills/` byte for byte for Codex; `metadata.internal: true`, so skipped by `skills add` unless `INSTALL_INTERNAL_SKILLS=1`):
- `motion-doctrine`: "GATEWAY — load FIRST". Covers the vector law, the seam gate and the idle-wobble ban.
- `cut-the-curve`: catalog of velocity-matched seams.
- `seam-craft`: white-flash guard and how the injector works.
- `oversized-cursor`
- `captions-overlay`: drop / rail / embed, plus the overlay law.
- `changelog-video`: weekly 1080×1080, 45–60 s branded video with "Annie" VO.

**Registry blocks with their own SKILL.md** (each says "HyperFrames block, 1920×1080, Ns, N variables"):
- `canopy-part-title`: 12 s. Leaves part to reveal the headline.
- `code-slice-hero`: 8 s, 18 vars. Tiled cell flip under a depth field.
- `cuboid-carousel`: 6.67 s, 40 vars. Bevelled cuboids on a travelling wave.
- `frost-sequence-camera-orbit`: 22.5 s, 216 vars. Ice logo breaks and reforms.
- `glass-shard-title`: 12.16 s. Shards tile into the headline.
- `orbit-card`: 10 s. Card orbits a dot sphere on a Blender camera path.
- `wireframe-portal-title`: 8 s. Portal burst, then a letter swap.

### Engine & dependencies

- **Model:** a composition is an HTML file.
  - Root: `<div data-composition-id data-start data-duration data-width data-height [data-fps]>`.
  - Timed elements carry `class="clip"` with `data-start`, `data-duration` and `data-track-index`. Track index is a Studio display lane only; z-order comes from CSS.
  - Media uses `data-media-start`, `data-volume`, `data-playback-rate` and `data-automation` (rate and volume lanes). `data-hidden` hides an element in preview and render.
  - Sub-compositions load via `data-composition-src` and are wrapped in `<template>`. Their `<style>`/`<script>` must sit inside the template. Per-instance values go in `data-variable-values` JSON.
  - `data-track-kind` is `video | graphics | captions | audio`.
- **Seek model:** each composition registers exactly ONE paused GSAP timeline at `window.__timelines["<composition-id>"]`. Register only after the build finishes; building inside `document.fonts.ready` is fine. The runtime auto-nests child timelines.
- **Length:** render length = root `data-duration`. A longer timeline is cut off; a shorter one holds its last frame.
- **Render:** the renderer seeks each frame in headless Chrome (`beginframe`, or `screenshot` as the slow fallback, worst with Linux software GPU) and FFmpeg encodes. The framework owns `<video>`/`<audio>` playback and finds them at any nesting depth.
- **Adapters:** GSAP is the default ("95%"). The others:
  - Lottie/dotLottie (`window.__hfLottie`)
  - Three.js (`AnimationMixer`, `hf-seek`)
  - Anime.js (`window.__hfAnime`, `autoplay:false`)
  - CSS keyframes (finite, `fill-mode: both`)
  - WAAPI (`fill:"both"`)
  - TypeGPU/WebGPU
  - HTML-in-canvas (`drawElementImage`) for GLSL post-fx
  - external `animate-text` effect IDs (`typewriter`, `kinetic-center-build`, `soft-blur-in`, `mask-reveal-up`, `short-slide-down/right`, …)
- **Determinism bans:** no `Date.now`, `performance.now`, unseeded `Math.random`, render-time network, hover/scroll/timers, unregistered rAF, or infinite loops. `repeat:-1` is allowed only under a finite root duration. Do not tween `display`, `visibility` or `autoAlpha` on a `.clip`; animate a child instead. No CSS `transition` on animated elements.
- **Lint gotchas that fail the first build:**
  - `gsap_css_transform_conflict`: a CSS transform plus a GSAP tween on the same property. Use `fromTo` or `xPercent`.
  - `media_crossorigin_breaks_preview`: never put `crossorigin` on media.
  - `video_nested_in_timed_element`
  - `media_missing_id`: an `<audio>` without an id renders silent.
  - `font_family_without_font_face`
  - `standalone_composition_wrapped_in_template`
  - `clip_ends_past_root_duration`
  - A lint error turns off layout and contrast audits. `check` then shows "0 samples", which looks like a pass.
- **Shader / HDR path:** these force the composition root transparent. Put full-bleed fills on a child (`position:absolute; inset:0`).
- **CLI:**
  - Loop: `init` (`--example`, `--tailwind`, `--skill`), `capture` (site), `add`, `catalog --query`, `lint`, `check` (lint + runtime + layout + motion + WCAG contrast; `--snapshots`, `--caption-zone`), `snapshot --at t1,t2` / `--frames N` / `--range a:b`.
  - Then: `compare`, `grade-compare`, `preview --background`, `play`, `present`, `beats`, `keyframes --json`, `timeline --json`, `render`.
  - Render options: `--quality draft|looks|delivery`, `--docker --strict`, `--batch rows.json`, `--format webm|mov`, `-q high`.
  - Other: `publish`, `cloud render` (HeyGen-hosted), `lambda deploy/render/progress`, `cloudrun render`, `doctor`, `upgrade --project . --check`, `history begin/undo/end`, `media-treatment`, `transcribe`, `tts`, `remove-background`, `figma asset`, `feedback`, `usage`, `clean`, `open`, `catch-up`.
- **Shader transitions** (`@hyperframes/shader-transitions`): `init({bgColor, accentColor, scenes:[ids], transitions:[{time, shader, duration=0.7, ease="power2.inOut"}], timeline?})` returns a GSAP timeline.
  - 14 shaders: domain-warp, ridged-burn, whip-pan, sdf-iris, ripple-waves, gravitational-lens, cinematic-zoom, chromatic-split, glitch, swirl-vortex, thermal-distortion, flash-through-white, cross-warp-morph, light-leak.
  - Leaving out `shader` gives a CSS crossfade.
  - Capture uses Chrome `drawElementImage`, falling back to html2canvas. Preview pre-captures at 30 fps and caches in IndexedDB.
- **Dependencies inside skills:** GSAP 3 (CDN `gsap@3`; embedded-captions pins `gsap@3.15.0`, `puppeteer@25.8.0`, `sharp@0.35.3`), ffmpeg/ffprobe, local Whisper transcription, a matting model, HeyGen CLI/TTS, and optional `GEMINI_API_KEY` for image or Lyria music generation.
- **Fonts:** 18 families are pre-bundled offline: Inter, Roboto, Open Sans, Lato, Nunito, Montserrat, Poppins, Outfit, Oswald, League Gothic (400 only), Archivo Black (400 only), Playfair Display, EB Garamond, Space Mono, IBM Plex Mono, JetBrains Mono, Source Code Pro, Noto Sans JP.
  - Aliases: Helvetica/Arial → Inter, Futura/DIN → Montserrat, Bebas Neue → League Gothic.
  - Any other Google font is fetched at build time and triggers a lint warning.
- **Remotion mapping** (`remotion-to-hyperframes/references/timing.md`):
  - `useCurrentFrame` + `interpolate` become tweens on a paused timeline.
  - `Easing.out(cubic)` → `power3.out`; `poly(N)` → `powerN`; `bezier` → CustomEase.
  - `spring{damping:12, stiffness:100}` → `back.out(1.4)` ~0.7 s; `{14,90}` → `back.out(1.2)`; `{8,200}` → `back.out(2.0)`/`elastic.out(1,0.5)` ~0.6 s; `overshootClamping` → `power3.out` 0.6 s.
  - Rule of thumb: overshoot ≈ `stiffness/damping²×1.4`.
  - Blockers (refuse): `useState`, `useReducer`, `useEffect` with deps, async `calculateMetadata`, React UI libraries.
  - Graded by an SSIM eval: threshold ~0.02 below the tier p05. Both renders must be png + bt709, or there is a ~0.05 SSIM encoder hit. Validated: T2 0.985, T3 0.953.

### Key rules & numbers

**Easing / springs** (`hyperframes-animation/adapters/gsap-easing-and-stagger.md`):
- House default is `gsap.defaults({duration:0.6, ease:"power3.out"})`, under the doctrine "smooth beats bouncy".
- `power1/2.out` is for secondary motion only. `power4.out`/`expo.out` are for snaps and premium reveals.
- `back.out(N≤2)` and `elastic` are only for an explicitly playful register.
- Use about 3 easing characters per film. No more than 2 tweens per scene may share an ease.
- Direction rule: `.out` for entrances, `.in` for exits, `.inOut` for moves between positions.
- **Closed-form spring** `springEase({response, dampingFraction})` is a pure function of progress, so it stays seek-safe:
  - ζ=1.0 is the default (critically damped, no overshoot).
  - ζ 0.80–0.85 gives ~1–1.5% overshoot (the "iOS register").
  - ζ 0.60–0.70 gives 5–10% overshoot (playful only). ζ<0.55 is banned.
  - Response 0.25–0.35 → 0.37–0.51 s (chips). Response 0.35–0.50 → 0.51–0.74 s (standard). Response 0.50–0.70 → 0.74–1.03 s (hero).
  - At quarter-time ζ=1 has travelled ~67% vs ~58% for power3.out.
  - Overshoot curves apply to transforms only. Opacity gets its own `power2.out` tween.
- **Durations** (`motion-principles.md`): fast 0.15–0.3 s, medium 0.3–0.5 s, slow 0.5–0.8 s, very slow 0.8–2.0 s. The slowest scene should be 3× slower than the fastest. Offset the first animation 0.1–0.3 s from t=0.
- **Entrance vs exit:** a card enters in 0.4 s and leaves in 0.25 s. The doctrine says exit ≈ 75% of entry; cut-the-curve inverts this (entry ~127% of exit).
- **Single entry ≤ ~800 ms.** Group stagger total ≤ 500 ms (`items × stagger ≤ ~0.5s`). Order the stagger by importance, not DOM order.
- **Scene phases:** build 0–30%, breathe 30–70%, resolve 70–100%.

**Motion doctrine** (internal `motion-doctrine` + workflows' `motion-language.md`):
- **Vector law:** exit determines entry. Same axis, same direction and matched speed, cut mid-motion on both sides.
  - On Z, direction is the SIGN of d(scale)/dt. Growing = push, shrinking = pull.
  - A receding exit followed by a grow-from-small entry is the most common violation.
- **"The current":** one dominant direction per film, LEFT by default. The other vectors are reserved and carry meaning: up = elevation/conclusion, Z-forward = deeper, Z-back = arrival, scale-burst = leaving a world. Never ping-pong; a direction change needs a visible cause.
- **Carriers:** a concrete object crosses the cut at matched position and velocity (cursor, docking container, flying mark). "Never a crossfade."
- **Causal motion:** click → squash → spring → flight → impact → recoil. Effects start on the causing frame; reactions scale with mass.
- **No idle wobble.** Breathe, float, drift and glow-pulse loops are banned as sustained motion. Every hold must be owned by a route: staged reveals, camera with intent, sequenced UI life, animated sequences, or cursor-led action. Test: pause at any second and something meaningful is mid-flight.
  - Faceless/PR variant: "no motion over bad motion". Only subtle low-amplitude jitter is allowed in a hold.
  - Conflict: `house-style.md` still says decoratives should breathe and drift. The doctrine supersedes it.
- **Stillness before climax:** a 0.3–0.75 s pause between action and result.
- **Anti-slideshow:** reveal each element when the VO names it, across the back ~50% of the scene. Never dump everything in the first ~25%. No slow pan or push in the back half.
- **Transitions:** "Exit animations are BANNED except the final scene"; the transition is the exit. Use `gsap.fromTo` rather than `from()`, because `from()` combined with CSS opacity:0 animates from 0 to 0.
- **Transition budget:** 2–3 inter-scene transitions per film, repeated. Or one primary transition for 60–70% of changes plus 1–2 accents. Never a different one every scene.

**Seam catalog** (`cut-the-curve`):
- **Cut the Curve**, the default boundary.
  - Partial travel ~12% of frame (±230 px at 1920). Exit `power4.in`, entry `power4.out`, same distance and duration.
  - Exit 0.2–0.4 s, entry ≥ exit, total ≈ 0.6 s.
  - Exit fade completes at 25–30% of travel (0.18–0.3 s). Entry ignites at 0.35 opacity. Optional blur 8–10 px.
- **Zoom-Through** (push, ≈0.4 s). Exit scale 1→1.2, blur 0→10 px, opacity 1→0.15 over 0.2 s `power3.in`; opacity runs as its own linear tween. Hard `tl.set` swap: in 0.75. Entry 0.75→1, blur 10→0 over 0.5 s `expo.out`.
- **Inverse Zoom-Through** (arrival, ≈0.7 s, 30/70 split). Exit 1→0.8. Entry from 1.25→1.
- **Blur sizing:** 10 px peak for text (20 px smears glyphs); 18–20 px for full-frame surfaces. Blur the wrapper, never the children.
- **Waterfall Cut** (per word). Exit 0.34 s `power4.in`, fade 0.18 s, stagger +0.022 s. Entry 0.3 s `power4.out` from opacity 0.35. Gaps 0.05 s × 0.84 decay.
- **Rack-Focus Blur-Cut:** cut at peak blur (≥6, ideally 8–12, max 16–18 px), with ~1.06 lens-breathing scale and `power2` eases. At most once per ~8 s. Never blur and fade in one tween, and never blur a `<video>` directly.
- **Waterfall Entry:** binary opacity via `tl.set` (never fade an arrival), `power4.out`, overlap ±1–2 frames.
  - Anchor words: Y 60–80 px over 0.16–0.20 s.
  - Normal words: 40–50 px over 0.13–0.16 s.
  - Light words: 30–48 px over 0.10–0.13 s.
- **Nudge Curve:** `power3.in` for 10% distance / 20% time, then linear for 65% / 18%, then `power4.out` for 25% / 62%. The tail must take ≥3× the ramp-in time. Reveal new content during the burst.
- **Seam Gate script:**
  - Write `ledger.json` first. `seam-stamp.mjs` generates the seams; `seam-gate.mjs verify` enforces exit still moving, entry mid-flight, zero overlap, Z-sign match and carrier rect continuity.
  - White-flash guard: `#root{background:var(--canvas-deep,var(--canvas,#000))}`.
  - Clip-gating: start at `autoAlpha:0` with `data-start` equal to the cut time.

**Transition selection** (`transitions/overview.md`):
- By energy:
  - Calm: blur crossfade or focus pull, 0.5–0.8 s, sine/power1. Blur 20–30 px for 0.8–1.2 s, hold 0.3–0.5 s.
  - Medium: push or staggered blocks, 0.3–0.5 s, power2/3. Blur 8–15 px.
  - High: zoom-through or overexposure, 0.15–0.3 s, power4/expo. Blur 3–6 px, no hold.
- Presets: snappy 0.2 s `power4.inOut`, smooth 0.4 s `power2.inOut`, gentle 0.6 s `sine.inOut`, dramatic 0.5 s `power3.in→out`, instant 0.15 s `expo.inOut`, luxe 0.7 s `power1.inOut`.
- By narrative position: opening 0.4–0.6 s (the most distinctive); related points 0.3 s; climax gets the boldest; wind-down 0.5–0.7 s; outro 0.6–1.0 s as a crossfade or dip to black.
- Mood → transition table covers 9 moods (warm, cold, editorial, tech, tense, playful, dramatic, premium, retro).
- Avoid in CSS: star iris, tilt-shift, lens flare, hinge. Avoid repeating geometric patterns (tile grids, hex cells); organic FBM noise is fine.
- Shader capture rules:
  - No `transparent` in gradients; use `rgba(c,0)`.
  - No gradients on elements under 4 px.
  - No `var()` on captured elements.
  - Gradient opacity ≥ 0.15.
  - Each `.scene` needs an explicit bg equal to `bgColor`.
  - Mark uncapturable elements with `data-no-capture`.
- Shader durations: domain-warp and ridged-burn 0.5–0.8 s; whip-pan 0.3–0.5 s; sdf-iris 0.5–0.7 s; ripple and gravitational-lens 0.6–1.0 s; cinematic-zoom 0.4–0.6 s. A 5–7 beat brand reel gets 1–2 shader transitions (hero + CTA).
- CSS seam recipes (`beat-direction.md`):
  - Whip: exit x:-400, blur 24 px, 0.3 s `power3.in`; entry the same reversed with `power3.out`.
  - Velocity-up: exit y:-150, blur 30 px, 0.33 s `power2.in`; entry 1.0 s `power2.out`.

**Cursor** (`oversized-cursor`):
- Size 7cqw full-frame (≈134 px at 1920), 4.6–5.5cqw inside a mock. Never smaller.
- Enters from off-screen below (`top:115%`) over 0.4–0.92 s `power3.out`.
- Click: scale 0.84 over 0.1 s `power2.in`, then 1 over 0.22 s `power2.out` (a 1:2 ratio). Origin `21% 14%` (the tip). The target reacts with a parallel `scale:0.94`.
- Exit: off the edge with `power2.in` over 0.5–0.7 s, or a cut-the-curve handoff in the last 0.3 s.
- Rules in `rules/`: AI tracking box `#facc15` with 95–99% confidence; physics press to 0.9 then 1.0; ≤ ~40 particles; ambient glow peak opacity ≤ 0.45.

**Typography / scale** (`typography.md`, `video-composition.md`):
- Full-screen viewing: body ≥ 20 px, headlines ≥ 60 px, data labels ≥ 16 px.
- In-feed (X, LinkedIn, IG): body ≥ 32, headlines ≥ 90, labels ≥ 24.
- Web → video scale: headline 32–48 → 64–120 px; body 14–16 → 28–42; labels 12 → 18–24; decorative opacity 3–8% → 12–25%; borders 1 → 2–4 px; padding 16–32 → 60–140 px.
- "Under 24 px, justify it."
- Weight contrast 300 vs 900, not 400 vs 700. Never pair two sans; use serif + sans or sans + mono. One expressive font per scene.
- Display tracking −0.03 to −0.05 em. Hero text fills 60–80% of frame width.
- Reading time: 3 s on screen must read in 2.
- Slides: headline 72–96 px, body 48 px, nothing under 40 px. Headlines are full-sentence claims, one idea per slide.
- **Banned fonts:** Inter, Roboto, Open Sans, Noto Sans, Arimo, Lato, Source Sans, PT Sans, Nunito, Poppins, Outfit, Sora, Playfair Display, Cormorant Garamond, Bodoni Moda, EB Garamond, Cinzel, Prata, Syne ("Syne… instant AI tell").
- Safe and distinctive bundled picks: Montserrat, Oswald, League Gothic, Archivo Black, the monos.
- A Google Fonts metadata script (`/tmp/fontquery.py`) samples trending, non-banned families.

**Lazy defaults to question** (`house-style.md`):
- gradient text
- a left accent stripe on cards
- cyan-on-dark, purple→blue gradients or neon
- pure #000/#fff (tint toward the accent)
- identical card grids
- everything centered with equal weight
- `y:30, opacity:0` on every element

Other composition rules:
- One accent hue; tint neutrals toward it.
- No full-screen linear gradients on dark; they band under H.264.
- Accent at 15–25% for atmosphere, full saturation at focal points.
- ≥ 2 focal points and ≥ 3 layers (background / midground / foreground). Around 6–10 visual roles for produced marketing frames.
- Anchor content to edges and use split frames, not centered floating stacks. Connector lines must name both anchors and a job.
- Data: no pie charts, multi-axis charts, 6-panel dashboards, gridlines, ticks, legends or chart libraries. Build with GSAP + SVG.

**Safe zones** (`hyperframes-studio`):
- Action-safe 90% (5% inset); title-safe 80% (10% inset), the Premiere defaults. Captions and key content stay inside title-safe. Guides belong in the preview pane, never in the HTML.
- One caption track, `data-track-kind="captions"`. One element kind per track.

**Captions:**
- Every phrase is drop (filler), rail (verbatim lower-third, the default) or embed (a peak word behind the subject via matte).
- Embed ≤ 1 per beat, never two adjacent or co-visible, at most one `apex`.
- Overlay law: captions are an overlay, not a reserved band. Center on true H/2 (540 landscape, 960 portrait). Keep critical small text out of the bottom ~80 px center; the caption line sits in the bottom ~5–8%.
- Changelog uses a 32 px rail at `top:990`, with `check --caption-zone "y0=.90"`.
- Pipeline: `prepare.sh` runs matte, transcribe and envelope in parallel, then safe-zones. Then JSON → `make-cinematic`/`make-theme` → `preview-frames` (~2 s/frame) → `render-and-composite.sh` gates (timing, occlusion, overflow, hand-off).
- Footage is never graded or recoloured, except Theme mode's PLATE budget.

**Narration / pacing:**
- 2.5 words/s natural: 15 s ≈ 37 words, 30 s ≈ 75, 60 s ≈ 150.
- PR TTS ≈ 2.2 words/s, so `duration = ceil(words/2.2)`. Default ≤ 19 words / ≤ 9 s per frame; at most 2 frames may run to ≤ 26 words / 12 s. Whole film ≤ ~400 words; the 30–90 s sweet spot is ≤ ~155.
- Faceless/PLV: 1–2 sentences per beat, 6–20 words.
- Changelog: 45–60 s, title ≤ 2 s, outro ≤ 3.5 s, ≤ 14 spoken beats.
- Talking-head card pace: < 60 s → 6–8 s/card; 1–3 min → 8–12; 3–10 → 12–20; 10–30 → 20–35; > 30 → 30–60. Density ×0.7 / ×1.0 / ×1.5, minimum 5 cards.
- Talking-head zones: fullscreen, whiteboard-area, lower-third (bottom 30%), side-panel (right 42% or bottom 40%), video-overlay.
- Re-encode source with `-g`/`-keyint_min` = fps, or seeks freeze.

**Beat sync** (`music-to-video`):
- `analyze-beatgrid.py` is the only analyzer and writes `audiomap.json` (energy_phases, onsets/onset_rate, rolls, silences, hard_stops, key_moments, phrases, tempo/grid).
- Trust bpm/beats only when the music is rhythmic (rolls, dense phases, high onset rate). Otherwise the grid is imposed and often octave-doubled; use `phrase_flow` pacing, not `beat_cut`.
- Structure: ~1–6 frames per track, frames tile the track, no boundary inside a roll, no fragment shorter than 1 bar. Mood tags include warm, dark, hype, elegant, glitch.
- Hard hits are 0 ms `tl.set`; easing a hit kills it.
- Lead the anchor by ~40–190 ms so motion lands ON the beat.
- Eased entrances 300–500 ms; macro builds 800–2000 ms.
- One accumulating element per hit; at most one camera move per phrase; strobe systems ≤ 2–3 s; count-ups resolve on a downbeat.
- A readable word holds ≥ 1 beat (headline 3–8, sentence 4–10); shorter is texture.

**Audio-reactive and mixing:**
- `extract-audio-data.py` produces `{fps, totalFrames, frames[{bands[0..]}]}`.
- Mapping: bass → scale; treble (bands 12–14) → glow; mids (4–8) → shape.
- Sample per frame with `tl.call` in a loop.
- "Never add" equalizer bars, spectrum, waveform, notes clip-art, rainbow cycling, beat strobes or pulsing orbs. Audio supplies timing; content supplies the vocabulary.
- Mixing: carve the bed (`data-fx-carve` `{sources:[group], strength:0.8}`) rather than duck the whole bed. Never carve a voice track; carve against a group, not clip ids.
- Symptom fixes: 80 Hz highpass for rumble, 200 Hz boom, 250 Hz mud, 3 kHz clarity, 3.2 kHz harsh.
- Order: subtract → level → relationships → character and ceiling. Limiter ceiling ≥ 2 dB under a hard delivery limit.

**Review loop** (`hyperframes/references/review-loop.md`):
1. Plan in chat: "This video tells [audience] that [message]" plus a frame table with beat, on-screen content and why.
2. Optional sketch pass: static stills with real fonts and colours on `boards/storyboard.html`, via snapshot only.
3. Build on the confirmed layouts without redrawing.
4. Final look: `check` = 0 findings, `snapshot` at midpoints (contact sheet), then `preview --background`, then exactly one question, "render now or what changes?"

Autonomous mode keeps only that last question. After approval, offer `recipe.mjs freeze`. Edits are bracketed with `history begin/end`.

### Visual styles / presets

**8 named styles** (`hyperframes-creative/references/visual-styles.md`; YAML tokens with colours, type, rounded, spacing and motion):

| Style | Look | Colours | Type | Motion / transition |
| --- | --- | --- | --- | --- |
| **Swiss Pulse** (Müller-Brockmann), clinical | 12-column grid, numbers 80–120 px, count-ups, hard cuts, "nothing floats" | #1a1a1a / #fff / accent #0066FF | Helvetica Neue 5rem/700, stat 7rem | expo.out in / power4.in out, 0.4 s entrance, 1.5 s hold; grid-lines + registration marks; cinematic-zoom |
| **Velvet Standard** (Vignelli), premium | Negative space, symmetry, "luxury takes its time" | #0a0a0a / #fff / #1a237e | Inter 3rem/300, 0.15em, uppercase | sine.inOut, 1.2 s entrance, 3.0 s hold; grain + hairlines; cross-warp-morph |
| **Deconstructed** (Brody), raw | Angled type, slam and shatter, scramble-then-snap | #1a1a1a / #f0f0f0 / #D4501E | Space Grotesk 4rem/700 + Space Mono | back.out(2.5), steps(8) exit, 0.3 s; scan-lines, glitch, grain; glitch transition |
| **Maximalist Type** (Scher), loud | Type fills 50–80% of frame, 2–3 s scenes | #0a0a0a / #fff / red #E63946 / yellow #FFD60A | Anton 8rem + Space Grotesk 3rem | expo.out, 0.3 s, 0.8 s hold; ridged-burn |
| **Data Drift** (Anadol), futuristic | Particles form numbers, micro→macro scale | #0a0a0a / #e0e0e0 / #7c3aed / #06b6d4 | Inter 2.5rem/200 | sine.inOut, 1.0 s, 2.5 s hold; particle field, light traces, radial glow; gravitational-lens |
| **Soft Signal** (Sagmeister), intimate | Close framing, lowercase, never snaps | #FFF8EC / #2a2a2a / amber #F5A623 / rose #C4A3A3 / sage #8FAF8C | Playfair italic 3rem + Inter 300 | sine.inOut, 1.0 s, 3.0 s hold; soft gradient, warm grain; thermal-distortion |
| **Folk Frequency** (Terrazas), festive | Pattern and repetition, intentional overshoot | #fff / #1a1a1a / #FF1493 / #0047AB / #FFE000 / #009B77 | Fredoka One 4rem + Nunito 600 | back.out(1.6) / elastic.out(1,0.5), 0.5 s; pattern tiles, confetti; swirl-vortex |
| **Shadow Cut** (Hillmann), noir | Near-mono with one blood accent, slow push-ins, "the pause before the hit" | #0a0a0a / #f0f0f0 / surface #3a3a3a / #C1121F | Oswald 4rem/700 uppercase | power3.out / power4.in, 0.8 s, 2.5 s hold; shadow, vignette, grain; domain-warp |

**13 frame-presets** (`hyperframes-creative/frame-presets/<id>/FRAME.md` + `caption-skin.html` + `frame-showcase.html`):
- Each is 1920×1080 with 9:16 and 1:1 documented. Typography is in `cqw` units. Motto: "atoms are sacred · composition is free · numbers come from the script". Motion is out of scope.
- **biennale-yellow:** paper #E9E5DB / #DCD6C4, sun #F1EE2E, sun-soft #F8F39B, haze #F0DA7C, indigo ink #1B2566, ember #E26B4A. Instrument Serif + Archivo + JetBrains Mono. 1 px hairlines only, atmospheric depth with no shadows, bottom-right page number.
- **blockframe:** #000 / #fff / #FFFDF5 plus pastels pink #FE90E8, blue #C0F7FE, green #99E885, yellow #F7CB46, cream #FFDC8B. Inter 800–900 uppercase + Space Grotesk. 4 px black borders, 8 px hard offset shadows, star bursts, stripes, dot grids, tilted decorations.
- **blue-professional:** cream #fdfae7, cobalt #1e2bfa as the only accent, text #111 / #6b6b6b / #9a9a9a, ± #059669 / #dc2626. Space Grotesk + Inter. Cards at 4% fill / 20% border / 10–14 px radius, no shadows, cobalt progress bar.
- **bold-poster:** #FFF / #1C1410 / tomato #D8000F / #F5F2EF. Shrikhand tilted + Libre Baskerville + Space Grotesk. Stacked text-shadow on red, 3 + 1.5 px double-border grid, red em-dash bullets.
- **broadside:** ink #111111 / #1A1A18, fire-orange #E85D26, cream #F0ECE5. Barlow 900 lowercase as a graphic primitive, IBM Plex Mono uppercase at 0.14em, flat plane, 1 px dividers.
- **capsule:** cream #F5F5F0, ink #1A1A1A. Nine candy colours: coral #E85D4E, lime #C4D94E, lavender #C5B5E0, sky #8BB4F7, violet #A06CE8, yellow #F2D160, peach #F5B895, mint #A8E6CF. Bodoni Moda + Space Grotesk. Pills (9999 px) with 2 px outlines, 4/6/8/12 px offset shadows at 8% ink, grain, radial glows.
- **cartesian:** #EDE8E0 / #E2DBD1 / #1A1A1A / #5A5A5A / accent #8A8178 / line #B8B0A4. Playfair 400 + Inter. 1 px taupe hairlines, compass-drafted rings, zero shadow and zero fill.
- **cobalt-grid:** paper #F0EBDE / #E6E0CE, cobalt #1F2BE0 / #5560E5, grid rgba(31,43,224,.10). Newsreader + Hanken Grotesk + DM Mono. Permanent graph-paper grid, pixel-glitch and QR-block signatures.
- **code-editorial:** cream #FAF9F5, ink #141413, tiles #EFE9DE / #ECE3D4, terracotta #CC785C as scarce "voltage", warm-navy code surface #181715 / #1F1E1B / #252320. EB Garamond + Inter + JetBrains Mono. ✱ spike mark, sentence-case display.
- **coral:** #E85D5D / #D44A4A, cream #F5F0E8 / #E8E0D4, #1A1A1A, greys. Bebas Neue uppercase (hero 6.5cqw, jumbo 9cqw) + Inter. 45° hatch at 6% ink, wallpaper numerals at 12% alpha, hard region splits (38/62, 40/60), zero radius, cards with a 5 px coral top border.
- **creative-mode:** cream #EFE9D9 / #E4DCC4, ink #0F0F0F, green #1F8A4C, pink #F06CA8, orange #E85A1F, yellow #F5C518. Archivo Black uppercase at 0.92 line-height + JetBrains Mono + Space Grotesk. 4 px borders, hard unblurred shadows.
- **daisy-days:** cream #F5F0E6, turquoise #7ECDC0, pink #F7C8D4, butter #FDE68A, mint #A8E6CF, lavender #D4A5E8, peach #FFCBA4, sky #A8D8F0, coral #F8635F, text #2D2D2D. Fredoka + Quicksand. 3 px charcoal outlines, 6/4 px hard shadows, hand-drawn SVG ornaments.
- **editorial-forest:** greens #2e4a2a / #243a21 / #3a5a36, pinks #e89cb1 / #d27e96, creams #efe7d4 / #e6dcc4, ink #1a1a17. Source Serif 4 500 + JetBrains Mono 500 uppercase. 2 px hairlines, 6/8 px radii, monogram stamp.

**9 palette files** (`palettes/*.md`, 8 Coolors-style 5-swatch rows each; first row shown):
- bold-energetic: #FFBE0B #FB5607 #FF006E #8338EC #3A86FF
- clean-corporate: #FFFCF2 #CCC5B9 #403D39 #252422 #EB5E28
- dark-premium: #000000 #14213D #FCA311 #E5E5E5 #FFFFFF
- jewel-rich: #5F0F40 #9A031E #FB8B24 #E36414 #0F4C5C
- monochrome: a 9-step grey ramp
- nature-earth: #606C38 #283618 #FEFAE0 #DDA15E #BC6C25
- neon-electric: #F72585 #B5179E #7209B7 #560BAD #3A0CA3
- pastel-soft: #CDB4DB #FFC8DD #FFAFCC #BDE0FE #A2D2FF
- warm-editorial: #264653 #2A9D8F #E9C46A #F4A261 #E76F51

Light canvases suit food, wellness and kids; dark suits tech, cinema and finance. Alternatively, derive a palette from OKLCH.

**Other named sets:**
- **Caption identities (35)** (`embedded-captions/CATALOG.md`; DNA in `dna/*.json`, themes in `themes/*.json`):
  - Scene-embedded column flow: cream, ink, editorial, keynote, documentary, loud, neon, glitch, chrome, velocity.
  - Themes with a rail and an apex: anchor (default quiet rail, apex settles behind the subject with a drawn underline), ordnance, terminal, neonsign, stardust, stomp, lastpage, scoreboard (split-flap), transit (amber LED), vhs (OSD + REC freeze), arcade, dossier (Special Elite on manila), laser, thunder, hologram, biolume, aurora, spectrum (oscilloscope), papercut (steps(2), ~5 fps wobble), popup, chalkboard, graffiti, brush (sumi-e, Mincho), inkwater, ransom, and others.
- **Talking-head styles:** academic, audit, editorial, geom, minimal, spotlight, swiss, terminal, whiteboard, xhs. Layouts: overlay, pip, split, stack. Frames: clean, hairline, polaroid.
- **Music templates:** card-flyby, held-message-living-field, held-text-strobe-burst (66 texture masks), intro-kinetic-cascade, logo-split-lockup-pulse, poster-tile-mosaic, roll-flipbook-word-cycle, split-anchor-word-slot, typewriter-phrase-keyword-shuffle.
- **Music motion primitives (37):** hypercut-whip 0.18–0.45 s, braam-punch, chromatic-split 0.1–0.6 s, screen-shake 0.1–0.5 s, crash-zoom-in, dolly-zoom 1.2–2.5 s, slot-machine-reveal, counting-punch, gooey-metaball, liquid-morph, neon-flicker, chrome-sweep, iris-open, mask-reveal, binary-decrypt, typewriter-reveal, word-grid-burst, datamosh-smear, palette-flip, tile-mosaic, and others.
- **Animation rules (40+):** text (hacker-flip-3d, vertical-spring-ticker, kinetic-beat-slam, gradient-text-sweep, chromatic-glitch, asr-keyword-glow, 3d-text-depth-layers), camera (viewport-change with `T=-offset×S`, coordinate-target-zoom, 3d-camera-flight, depth-of-field-blur), layout (anchored-layout-expand, card-morph-anchor, theme-crossfade-morph), cursor (click-ripple, drag, multi-cursor), particle-burst, nudge-curve, waterfall-entry, svg-path-draw, stat-bars-and-fills, chart-scrub-readout.
- **Blueprints (22):** agent-progress-theater, camera-journey, comparison-split, constellation-hub, cta-morph-press, cursor-ui-demo, dataviz-countup, device-surface-showcase, fixed-anchor-cycle, grid-card-assemble, kinetic-type-beats, logo-assemble-lockup, overwhelm-surround, panel-edit-live-sync, prompt-type-submit-generate, spatial-pan-stations, ticker-takeover, titlecard-reveal, transcript-scroll-artifact-reveal, typewriter-reveal, video-text-pivot, zoom-out-workspace-reveal. 13 runnable `examples/*.html`.
- **Registry looks:**
  - Shader backgrounds: aurora, plasma, nebula, liquid-metal, chrome-orb, mesh-gradient, halftone-field, voronoi, worley/gabor/fractal-noise, thin-film, holographic, marble, water, frost, starfield.
  - VFX: vfx-liquid-glass, vfx-shatter, vfx-portal, lens-flare, light-leak.
  - Lower-thirds: lt-bold-block, lt-neon-border, lt-clean-bar, and others.
  - Social / UI: x-post, instagram-follow, spotify-card, macos-notification, ios26-liquid-glass.
  - Data and maps: data-chart, bar-chart-race, us-map / world-map families.
  - Code: code-diff, code-typing, code-morph.
- **Hero primitive shelf** (`registry/components/CATALOG.md`, "shelf of 21"): per-word-rise, scramble-reveal, count-up, kinetic-type-swap, cta-close, and others.
  - Mount contract: `data-composition-src` + `data-variable-values`. Accent enum green / blue / violet maps to `--brand` / `--accent` / `--accent-2`.
  - `exit` defaults to none. `cues` are comma-separated seconds that lock reveals to VO. Units are elastic: extra duration becomes HOLD, never a time-stretch.
- **Changelog brand:** TT Norms Pro + ABC Solar Display + TT Norms Mono, cream #f5f6f4, rationed green #5ef17c (one green moment per scene), glass cards.
- **LUTs** (`media-use/luts/index.json`): teal-orange-blockbuster, bleach-bypass, film-fade, and others. Each has a CDN url plus a deterministic `params` fallback.

### Reusable scripts

- `skills/hyperframes-animation/scripts/animation-map.mjs <dir> --out …/anim-map`: reads every timeline in `window.__timelines`, samples bboxes, and flags dead zones, stagger inconsistency and lifecycle problems (`animation-map.json`).
- `.claude/skills/motion-doctrine/scripts/seam-stamp.mjs --ledger ledger.json --write index.html` generates velocity-matched seams. `seam-gate.mjs verify|probe --t <cut>` numerically verifies the vector law, zero overlap, Z-sign and carrier continuity.
- `skills/hyperframes-creative/scripts/contrast-report.mjs` gives rendered-frame contrast warnings. `extract-audio-data.py <audio>` writes per-frame frequency bands.
- `skills/music-to-video/scripts/analyze-beatgrid.py` is the single beat/energy/phrase analyzer (`audiomap.json`). Also `validate-plan.mjs`, `assemble-index.mjs` and `stage-assets.mjs`.
- `skills/hyperframes-audio/scripts/carve.mjs` detects the voice/bed pair and derives carve bands, duck and dynamics.
- `skills/media-use/scripts/`: `resolve.mjs` (one verb for any media need, frozen file + ledger), `transcribe.mjs`, `transcript-cut.mjs`, `audio-duck.mjs`, `dither.mjs`, `recipe.mjs freeze`, `prefs.mjs`, `eval.mjs`.
- `skills/media-use/audio/scripts/`: `audio.mjs` (shared engine), `heygen-tts.mjs`, `heygen-voice.mjs`, `lyria-recipe.py`, `wait-bgm.mjs`, and 20 bundled SFX (whoosh ×3, impact-bass ×2, glitch ×3, riser, pop, click, typing, chime, and others).
- `skills/embedded-captions/scripts/`:
  - Pipeline: `prepare.sh`, `matte.cjs`, `transcribe.cjs`, `audio-envelope.cjs`, `safe-zones.cjs`, `make-cinematic.cjs`, `make-theme.cjs`, `preview-frames.cjs`, `render-and-composite.sh`.
  - Checks: `check-timing`, `check-occlusion`, `check-overflow`, `check-rail-climax`.
  - Fitting: `fit-fonts.cjs`, `measure-layout.cjs`, `gen-stroke-path.py`.
- `skills/{product-launch-video,faceless-explainer,pr-to-video}/scripts/`: `frame-packets.mjs` (per-frame worker dispatch packets), `build-frame.mjs`, `assemble-index.mjs` (paints the stage ground, injects transitions with track ping-pong), `transitions.mjs`, `captions.mjs`, `audio.mjs`. PR-only: `fetch-pr.mjs`, `ingest.mjs`, `fetch-people-avatars.mjs`, `preflight.mjs`.
- `skills/remotion-to-hyperframes/scripts/`: `lint_source.py` (blocker detection), `render_diff.sh` (SSIM), `frame_strip.sh`. Test corpus T1–T4 via `assets/test-corpus/run.sh`.
- `.claude/skills/changelog-video/scripts/align-captions.mjs`
- `skills/motion-graphics/grounding/locate.mjs`
- `skills/figma/scripts/verify-motion.mjs`
- `registry/blocks/code-slice-hero/{surface,shadows}.js`

### Verdict

Bring these into a unified "motion-studio" skill, mostly engine-agnostic:

1. **Seek-safe contract as the universal core.** Every frame is a pure function of t: one paused master clock, `fromTo` with explicit from-states, no wall clock or random, finite loops, transforms and opacity only, no CSS transitions, no tween-time DOM measuring. This maps 1:1 to Remotion's `useCurrentFrame` and to canvas `draw(t)`. Port the closed-form `springEase(response, ζ)` as the shared spring for all three engines. It beats Remotion's `spring()` → `back.out` approximation.
2. **Motion doctrine + cut-the-curve verbatim.** The highest-value, most numeric material in the repo:
   - vector law, single "current", reserved vectors, carriers, causal same-frame ignition
   - no idle wobble, stillness-before-climax 0.3–0.75 s
   - seam table: ±12% travel, mirrored power4, 10 px / 18–20 px blur, zoom 1→1.2 / 0.75→1, waterfall 0.022 / 0.84
   - nudge 10/65/25 at 20/18/62 time
   - ledger.json and a seam gate as a QA concept. Reimplement it engine-neutrally by sampling transforms at cut ±0.1 s.
3. **Easing and duration doctrine:** power3.out house default, ζ table, durations by energy, transition presets, energy/mood/position tables, stagger ≤ 500 ms, exits ~75% of entry, and "exit animations banned — transition is the exit".
4. **Anti-slop design rules:**
   - lazy-default list and banned-font list
   - web→video scale table and in-feed sizes
   - 300/900 weight contrast; serif + sans
   - ≥ 2 focal points and 3 layers; no dark linear gradients (H.264 banding)
   - data-viz bans
   - Premiere safe zones (90/80)
   - audio-reactive "never add" list
5. **Style libraries as data:** the 8 named styles (YAML tokens with motion), 13 frame-presets (hex + font stacks + signature components), 9 palette banks and 35 caption identities. Keep them as pick-by-mood tables; keep motion tokens separate from layout tokens, frame.md style.
6. **Process:**
   - intent → BRIEF → storyboard → sketch stills → build → check → snapshot contact sheet → one "render or change?" question
   - word budgets: 2.2–2.5 wps, ≤ 19 words / 9 s per frame
   - beat-sync trust rules: trust onsets/energy always, trust bpm only if rhythmic; 0 ms hits; lead the anchor 40–190 ms
   - talking-head card pacing table
7. **Leave HyperFrames-specific parts as an adapter section:**
   - `data-*` clip attributes, `__timelines`, lint codes, the CLI
   - `@hyperframes/shader-transitions` (list its 14 shader names as a cross-engine transition vocabulary)
   - registry/catalog search ("search before hand-building a named look" is a good generic habit)
   - Remotion↔HF API map and SSIM eval method (useful for verifying cross-engine parity)

Skip: plugin and usage telemetry, Framey/desktop-app promotion, history bracketing, HeyGen TTS voice IDs, and the large captions/talking-head orchestration specifics. Resolve the internal conflict (house-style "decoratives breathe" vs the doctrine's idle-wobble ban) in favour of the doctrine.


---

## nateherkai/hyperframes-student-kit

### Repo / license
- GitHub `nateherkai/hyperframes-student-kit`; README calls it **"Herk Edit Kit"** (formerly HyperFrames Student Kit), clone URL `nateherkai/herk-edit-kit`. package.json `herk-edit-kit` v2.0.0, private, Node `>=22`.
- **MIT**, © 2026 Nate Herk. Vendored skills `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `gsap`, `website-to-hyperframes` come from `heygen-com/hyperframes` under **Apache-2.0** (`licenses/HYPERFRAMES-LICENSE`, per-skill `NOTICE.txt`; pinned hashes in `skills-lock.json`). GSAP is under its own npm license. Google Fonts keep their own licenses.
- Scope: AI-agent video editing (talking-head long-form, reels/Shorts, brand showreels) for Claude Code and Codex.
  - Includes 15 skills, **406 draft cards** across 2 styles (vox-explainer 106, kallaway 300), 2 scene templates, 12 teaching projects in `video-projects/` (aisoc-*, claude-edit-intro, clickup-demo, first-agent-promo, golden-ratio-demo, hyperframes-sizzle, linear-promo-30s, may-shorts-6/18/19), and 4 showcase MP4s (a 15s 1920x1080 60fps showreel at 129 BPM, plus three 1080x1920 reels).
- Root docs: `CLAUDE.md` == `AGENTS.md` (kept identical on purpose), `MOTION_PHILOSOPHY.md` ("gold standard" teardown of an "Infinite — Global Payments" 30s spot), `docs/EDITING-PLAYBOOK.md` (Nate's measured house reel style), `docs/{WORKFLOW,SHORT-FORM,TOOLS-AND-API-KEYS,VERIFICATION,STORYTELLING-WORKBOOK,...}.md`.

### Skills & install
- Canonical: `.claude/skills/<name>/SKILL.md`.
  - `.agents/skills/` is a **generated Codex mirror** (`npm run sync:skills` = `scripts/sync-codex-skills.mjs`; `--check` verifies it)
  - I confirmed with diff: the mirrors match except 4 SKILL.md files (`cut-mistakes`, `cut-silences`, `motion-showreel`, `short-form-edit`), where only the script paths change (`.claude/` → `.agents/`)
  - It uses real file copies, not symlinks, so it works on Windows.
- How to invoke: Claude Code `/edit-video` etc., Codex `$edit-video`, or plain language. No `npx skills add` or `claude plugin install`. You clone the repo, then run `npm ci && npm run setup && npm test`. Skills load from the project dir.
- Routing table (CLAUDE.md) and trigger text (paraphrased):
  - `edit-video`: complete raw talking-head edit. Runs transcribe → silences → mistakes → storytelling → motion graphics → verified render. Hands a single operation off to a specialist skill.
  - `cut-silences`: "Agent 1". Cut silences, trim pauses, remove dead air, tighten pacing from a word transcript. Output is EDL, retimed transcript and optional ffmpeg render. Does NOT cut mistakes.
  - `cut-mistakes`: "Agent 2". Stutters, repeats, false starts, retakes ("keep the best take"). Review-gated: it proposes cuts and renders only the approved ones.
  - `short-form-edit`: reels, YouTube Shorts and short ads with a curiosity hook, earned payoff, synced graphics, moving B-roll, captions, music and SFX. Use this for all new shorts.
  - `short-form-video`: LEGACY. Only for maintaining the May Shorts examples (face-mode, karaoke captions).
  - `motion-showreel`: 10-30s showreel, sizzle, brand or motion reel ("a reel like the Opus one"). One motif across labeled craft chapters, 120-130 BPM grid, HUD, flurry and logo lockup.
  - `make-a-video`: beginner end-to-end ("make a video", "video from scratch"). One-pass interview, then 8 gates with mandatory preview and verification. Hands off URLs to `website-to-hyperframes` and 9:16 face-cam to `short-form-edit`.
  - `website-to-hyperframes` (HeyGen): URL → capture site → video in 7 steps (capture, design, script, storyboard, VO, build, validate).
  - `video-storytelling`: long-form visual layer as **one persistent world** the camera moves through. Triggers on "confusing / text-heavy / clearly made by an AI" feedback.
  - `hyperframes-video-beats`: overlay beats on long-form talking heads. Glass lower-thirds, crumpled-paper full-screen takeovers, coverage scan.
  - `style-library`: select, customize or extend the card library and style templates.
  - `hyperframes` (HeyGen + local additions): HTML composition authoring, captions, TTS, audio-reactive, marker highlights, transitions. Refs: `references/{captions,tts,audio-reactive,css-patterns,typography,motion-principles,transitions,transcript-guide,dynamic-techniques}.md`, `visual-styles.md`, `house-style.md`, `patterns.md`, `data-in-motion.md`, `palettes/*.md` (9).
  - `hyperframes-cli`: init, lint, validate, preview, render, transcribe, tts, doctor, etc. `hyperframes-registry`: `hyperframes add` blocks/components, `hyperframes.json`. `gsap`: tween, timeline and easing reference plus `references/effects.md`.

### Engine & dependencies
- **HyperFrames** (HeyGen) `hyperframes@0.7.109`: HTML is the video source.
  - Root div `data-composition-id`, `data-start`, `data-duration`, `data-width/height`.
  - Timed elements carry `data-start`, `data-duration` and `data-track-index` (same-track clips may not overlap; track index ≠ z-index)
  - Visible timed divs use `class="clip"`.
  - Sub-comps go in a `<template>` + `data-composition-src`.
  - Video is `muted playsinline` with sibling `<audio>`.
  - The framework owns playback.
- **GSAP 3.14.2**: one synchronous **paused** timeline per composition, registered in `window.__timelines["<exact comp id>"]`. **Playwright** ^1.59.1, Chrome/Chromium, **FFmpeg + ffprobe**.
- Optional paid services: **ElevenLabs Scribe** (Nate's default transcription; `scripts/transcribe-elevenlabs.mjs`), ElevenLabs SFX generation, **Kie.ai** (Suno music, Seedream image-to-image, Kling image-to-video). OpenAI Whisper and local Whisper work after transcript normalization. HyperFrames TTS = Kokoro-82M.
- Determinism rules (non-negotiable): no `Math.random()`/`Date.now()` (use seeded mulberry32 or harmonic sin hashes), no `repeat:-1` (compute `Math.ceil(dur/cycle)-1`), no async timeline build. Animate transforms and opacity only, never `visibility`/`display`/`left/top/width/height`. Never call play/seek on media. Animate a non-timed video wrapper, never the `<video>`.
- Canvas/procedural effects use a **proxy driver**: `tl.fromTo(drv,{t:0},{t:END,duration:END,ease:'none',onUpdate:()=>frame(drv.t)},0)`, so every frame is a pure function of t. Canvas 2D is headless-safe; live WebGL can stall the render.
- Capture gotchas: `background-clip:text` renders invisible in capture (use solid fill + `text-shadow` bloom)
  - Timeline shorter than `data-duration` → HF hides the comp, which gives a black flash.
  - Fix with `tl.to({}, {duration: SLOT}, 0)` (or `tl.set({}, {}, SLOT)`)
  - Render with `--workers 1` (parallel workers paint video black)
  - Snap tween end-times to multiples of 1/fps.
  - Measure `getBoundingClientRect` once before any immediateRender.
  - Namespace SVG `<defs>` ids per section, or later sections paint nothing (a 35s empty-screen bug)
  - Bracket `<video>` with poster/lastframe JPGs.

### Key rules & numbers
**Composition / layout (hyperframes SKILL)**
- Visual Identity HARD-GATE: no HTML until DESIGN.md / visual-style.md / a named preset / 3 questions exist (mood; light or dark; brand). "If you're reaching for `#333`, `#3b82f6`, or `Roboto` — you skipped this step."
- Layout before animation: build the static **hero frame** first. `.scene-content` = 100% w/h + padding + flex column + gap, never absolute top/left. Entrances use `gsap.from()`, exits use `gsap.to()`. No `<br>` in body text.
- Multi-scene: transitions ALWAYS (no jump cuts). Every element gets an entrance. **Exit animations banned except the final scene** (the transition is the exit).
- Guardrails: first tween offset 0.1-0.3s. ≥3 different eases per scene, and ≤2 tweens with the same ease.
  - Slowest scene 3× slower than the fastest.
  - Vary entrance direction.
  - No full-screen linear gradients on dark (H.264 banding)
  - Sizes: **60px+ headlines, 20px+ body, 16px+ data labels**.
  - `tabular-nums` for numbers.
  - Hero text 60-80% of frame width, 2+ focal points and 3+ layers per scene, anchor to edges.
- Motion speeds: fast 0.15-0.3s, medium 0.3-0.5, slow 0.5-0.8, cinematic 0.8-2.0. `.out` to enter, `.in` to leave, `.inOut` to move. Scene = build 0-30% / breathe 30-70% / resolve 70-100%. Total stagger <500ms. Exits faster than entrances (0.4s in / 0.25s out).
- Transitions by energy: calm 0.5-0.8s `sine.inOut` (blur crossfade, focus pull; shader cross-warp, thermal); medium 0.3-0.5s `power2/3` (push slide, whip pan, cinematic zoom); high 0.15-0.3s `power4/expo` (zoom through, ridged burn, glitch, chromatic split)
  - One primary transition for 60-70% of cuts + 1-2 accents.
  - Opening 0.4-0.6s, outro 0.6-1.0s.
  - Crossfade means "continues", hard cut means "wake up".
- Typography: **banned fonts** Inter, Roboto, Open Sans, Noto Sans, Arimo, Lato, Source Sans, PT Sans, Nunito, Poppins, Outfit, Sora, Playfair Display, Cormorant Garamond, Bodoni Moda, EB Garamond, Cinzel, Prata, Syne ("instant AI tell")
  - Never pair two sans.
  - Weight contrast 300 vs 900.
  - Display tracking -0.03 to -0.05em.
  - "3s on screen = readable in 2"
  - Includes a Google Fonts metadata discovery script.
- "Lazy defaults" (AI tells): gradient text, left-edge accent stripes, cyan-on-dark / purple-blue gradients / neon, pure #000/#fff, identical card grids, centering everything.
- House background layer: 2-5 decoratives per scene (radial glow, ghost text 3-8% opacity, hairlines, grain, grids), all ambiently animated.
- QA tools: `hyperframes validate` WCAG audit (5 timestamps; 4.5:1 normal, 3:1 for 24px+ or 19px+ bold). `animation-map.mjs` flags offscreen, collision, invisible, paced-fast <0.2s, paced-slow >2s, and dead zones >1s.

**MOTION_PHILOSOPHY (fast "sizzle" mode, a style reference only)**
- 11 Laws: avg scene ≈ **1.5s** (1.0-2.0); ~90% black canvas; "light is the brand, not color"; camera never sleeps; motion blur on every transition; object metaphors that return (callbacks); palette symbolic, **≤5 hues**; type scales 8× (labels 48px, hero 480px+); hold the hero (logo ~2s, outro 5+s); one unifying texture (perspective grid + crosshairs); timelines fill their slots.
- Pacing: new element every 0.3-0.6s; no dead air >1s; word stagger 0.3-0.4 (narrative) / 0.5-0.6 (dramatic); whip 0.3-0.4s; CTA hold 4-6s; 1s rest every ~7-8s.
- GSAP dictionary: word reveal `expo.out` 0.20-0.33s; enter `power2.out` 0.2-0.5; exit `power2.in` 0.2-0.33; whip exit `expo.in` 0.2-0.33 / entry `expo.out` 0.5-1.0; camera pan `power2.inOut` 1.2-2.3s; card settle `back.out(1.2-1.5)`; UI overshoot `elastic.out(1,0.3-0.4)` 0.2s; breathe `sine.inOut` 2-4s.
  - Staggers: chrome sweep 0.04, dot-grid 0.019/0.004, code lines 0.06.
  - No `gsap.defaults()`.
- Default transition "cut-the-curve vertical whip": exit `y:-150, blur(30px)` 0.33s `power2.in`, entry from `y:150, blur(30px)` 1.0s `power2.out`. Word-reveal carrier slide decays 360→120→60→25→12px. Lead the visual 0.2s ahead of the punchline audio. Every seam tween's comment names its matching tween.
- Audio: VO 1.0, warm pad 0.15, SFX 0.2 (`data-volume`).
- NOTE the internal contradictions: MOTION_PHILOSOPHY prescribes chrome `background-clip:text`, `repeat:-1` and Inter. The framework skills ban all three, and CLAUDE.md says the framework contracts override the style guide.

**Long-form storytelling (video-storytelling)**
- One persistent world that never resets. Spatial grammar is fixed for the whole runtime (e.g. L→R = toward outcome, up = human, the only warm thing). Break it exactly once, for meaning.
- Camera is the edit: altitudes World / Region / Detail, move between adjacent ones. Name framings as exact world windows, not scale factors. No label within **60px** of the frame edge. Camera first, then wipe (never concurrent). Merge two sequential moves into one gesture (`power2.inOut`).
- **Spotlight rule**: exactly one element at full brightness. Luma (16-235): active 200-235 (opacity 1.0), context 120-150 (0.56), spent 85-105 (0.33), labels never <90. Finished props go to 0, not 0.3. One opacity authority per element (otherwise a ~10Hz strobe).
- Spatial open loops: plant in the hook, re-show at every boundary (~2s), advance visibly, close on the opening image. Slot hand-off is a ~1.4s live camera move, plus an odometer counter paired with a 1-2 word name.
- "If it doesn't get a word, it doesn't get drawn." **~20 on-screen words per section**, labels 1-2 words.
- Tokens: stroke **1.5/2.5/4/7**, type **22/30/42/60/84**, radius **10/22/40** superellipse(2). Gated by a token linter (the failure it prevents: 18 stroke weights and 9 type sizes).
- Motion: entrances `cubic-bezier(0.16,1,0.3,1)`; `back.out` exactly once per section; **no cross-fade ever** (a pixel is either graphic or footage). Enter 0.15-0.25s ahead of the anchor word. Any gap >~1.5s = dead screen. Speaker presence ~40%.
- Cut air: flag sentence gaps ~10× tighter than the speaker's median (ref median 470ms vs 20-40ms) and insert 4-8 frames of real room tone (10ms fades, 40ms equal-power crossfade into the word decay, never `anullsrc`).
- Verify motion on **contiguous frame strips** across every transition (`ffmpeg select=between(n,A,B),tile=6x7`), not per-beat stills. Read 960x540 downscales. Validate every gate against a control that trips it.

**Long-form overlay beats (hyperframes-video-beats)**
- Paper takeover 4-12s (overview 8-10s, stat 5-8s). Glass lower-third 12-30s, long topic card 25-45s. Lead-in 0.2-0.6s before the anchor, clear 0.1-0.5s before the next beat. Gaps: early ≤20-30s, body ≤30-45s (strict scan 30s). Lower-third ~68-72vw, max 1240-1280px. Glance-readable in <1s.
- Beat-sync validator: each beat has `data-anchor` (an exact transcript phrase) and must satisfy **-0.2s ≤ wordStart − beatStart ≤ 1.8s**.

**Short-form (short-form-edit + EDITING-PLAYBOOK, measured on Nate's 27 top Reels)**
- Gate #1: "In the first 3 seconds is someone convinced they need to watch until the end?" Build 3 materially different rough openings and compare them. Make a low-res moving animatic before polish. The opening must work muted. No mandatory STOP stamp, flash or bumper.
- `OPEN-LOOPS.json`: 1 main loop + ≤1 secondary open at once, closed before the CTA.
- Pacing: speech starts within 0.1s, file ends right after the last word. Inter-phrase pauses <~0.2s, natural beats 0.2-0.4s kept. Word gap median 0.04s / p90 0.1s at 4.0-4.7 words/s. Shots avg **1.1-1.4s**, none >~2.8s. First cut at 0.6-1.0s. Validator fails event gaps >2.2s without a `holdReason`. The 1-2s guideline is "not a metronome".
- Layouts (1080x1920, hard cuts): split (B-roll y 0-880) 30-42%, full B-roll 50-55%, punch-in 5-15%. Speaker ~45% on screen, never absent >~3.5s. Phone-safe text x=90..930, y=200..1600. Shorts labels stay below the top 130px.
- Captions: 1-3 words per chunk, hard swap with no pop, 2 frames before the word.
  - **Montserrat ExtraBold caps ~62-64px** plus an Abril Fatface serif accent on 5-20% of chunks (never two in a row)
  - Color on 25-45% of chunks (red = wrong/loss, teal = concept, green = action/payoff)
  - One dark box with a thin light edge for all captions.
  - Never white on light, never over mouth or chin (check the first 2.5s frame by frame)
  - Timing within 2 frames of onset, ≤0.15s anticipation.
  - Legacy karaoke: Montserrat 900 46-58px, pops 0.08-0.12s.
- Editing: cut between phrases only, never inside one. Drop a filler only when it has silence on both sides. Never speed up the voice. Keep the last clean take. Cut only after the word decays (transcripts end words 40-80ms early). Select exact frames in one pass (per-segment encode+concat drifts lip sync ~1 frame).
- B-roll order: real footage > screen recording (zoomed, visible cursor) > animated UI mock > AI video (concrete metaphors) > <1s page crops.
  - Every shot moves.
  - **AI still as B-roll = build error**.
  - Each B-roll scene once per reel (`footage-ledger.json`: sha256 + interval)
  - AI video cuts angle at ~2.5-3s.
  - Never invent logos, numbers or results; verify logos from official sources with a checksum.
- Audio: bed ~11 dB under voice (9-14; skill says start 14-20 dB under)
  - Duck under speech.
  - Master **-14 LUFS, ≤-1.5 dBTP** (playbook) / ~-16 LUFS, ≤-1 dBTP (skill)
  - Measure the encoded stereo file.
  - SFX follow visible actions (soft air whoosh, damped tap, dry click, paper, a warm check tone), aligned to the audible peak within 2 frames.
  - Banned: laser zaps, pitch-drop plops, sci-fi chirps, a whoosh on every cut.
  - Never fade the last word.
- Legacy shorts: "one jaw-dropper per 5s", payoff hold ≥1s (ideally 1.5), every 100ms animating, stamp lands ≥0.10-0.25s after the target is visible, face transition `expo.inOut` 0.15s pre-roll.

**Showreel (motion-showreel)**
- 120-130 BPM.
  - Cuts, flashes and inverts land within **2 frames** of a grid line (verify ≤~35ms). 15s ≈ 32 beats: physics 4 / type 8 (internal invert) / three 4-beat chapters (drop mid) / flurry ~6 cuts in 4 beats / lockup ~4 → **~75% develop, 13% flurry, 12% resolve**.
  - One pre-drop half-beat gap.
  - Ink + paper + 1 accent + 1 **held-back color** (flurry only)
  - Every chapter flips value.
  - HUD mono caps, 0.2em tracking, ~16px, 30px crop-mark arms inset ~36px.
  - Three type voices.
  - Physical finish (squash/stretch, blur, bloom, chromatic fringe, grain, vignette)
  - Squash on contact `scaleX 1.35/scaleY 0.7` for 2-3 frames, then `elastic.out(1,0.5)`.
  - Mix -14 LUFS / -1.2 dBTP, remuxed into the render.
  - Use the kick-band phase, not the full band.

**Cut tools (defaults)**
- cut-silences: `--gap 0.55`, `--head-pad 0.22`, `--tail-pad 0.34`. Kept breath 0.24s (pause ≥2s) / 0.20s (after `.!?`) / 0.14s otherwise. Removes ~15-20% of a typical raw take.
- find-cut-candidates: retake via Jaccard score ≥0.34 → cut (≥0.45 high confidence; ≥0.24 with the same opening → review). Segment break at gap >0.85s or ≥7.5s at a sentence end or ≥16s. Hard joins; a 20-30ms fade is optional.

**Review loop / gates**
- "Every note becomes a rule": fix the edit, then write the note into the skill as a rule, check or script.
  - Records go in `VERIFY.md`, `ENTERTAINMENT-REVIEW.md` (attention-drop timestamps) and `REFERENCE-ANALYSIS.md`.
  - Never claim lint proves quality.
  - Never fabricate retention scores.
  - Waveform ≠ listening, ASR ≠ natural-sounding audio.
  - AI watch tests are noisy, so verify on frames.
  - Calibrate validators with negative controls (caption shifted 0.3s, 1-frame gap, omitted word)
  - Headless browser, Pointer Lock disabled.
  - Explicit authorization before paid calls or publishing.

### Visual styles / presets
- **8 named presets** (`hyperframes/visual-styles.md`, pattern: named style → palette → typography → motion → transition → avoids):
  - **Swiss Pulse** (Müller-Brockmann): clinical. `#1a1a1a`/white + one accent `#0066FF` or `#FFB300`. Helvetica/Inter Bold, numbers 80-120px, 12-col grid, counters from 0, hard cuts. `expo.out`/`power4.out`. Shader: Cinematic Zoom / SDF Iris.
  - **Velvet Standard** (Vignelli): premium. Black/white + navy `#1a237e` or gold `#c9a84c`. Thin ALL CAPS, tracking 0.15em+, symmetrical, long holds. `sine.inOut`/`power1`. Cross-Warp Morph.
  - **Deconstructed** (Brody): industrial. `#1a1a1a`, rust `#D4501E`, raw white `#f0f0f0`. Angled, overlapping type, scan-lines, glitch, text slams and scrambles. `back.out(2.5)`, `steps(8)`, `elastic.out(1.2,0.4)`. Glitch / Whip Pan.
  - **Maximalist Type** (Scher): loud. Red `#E63946`, yellow `#FFD60A`, black, white. Type fills 50-80% of the frame, layered over footage, 2-3s scenes. `expo.out`, `back.out(1.8)`. Ridged Burn.
  - **Data Drift** (Anadol): `#0a0a0a`, purple `#7c3aed`, cyan `#06b6d4`. Thin futuristic sans, particles coalesce into numbers, micro→macro scale. `sine.inOut`/`power2.out`. Gravitational Lens / Domain Warp.
  - **Soft Signal** (Sagmeister): amber `#F5A623`, cream `#FFF8EC`, dusty rose `#C4A3A3`, sage `#8FAF8C`. Humanist or handwritten lowercase, slow drifts. `sine.inOut`/`power1.inOut`. Thermal Distortion.
  - **Folk Frequency** (Terrazas): hot pink `#FF1493`, cobalt `#0047AB`, sun yellow `#FFE000`, emerald `#009B77`. Rounded bold type, pattern and repetition, bounce/pop/spin. `back.out(1.6)`, `elastic.out(1,0.5)`. Swirl Vortex / Ripple Waves.
  - **Shadow Cut** (Hillmann): `#0a0a0a`, `#3a3a3a`, white + blood red `#C1121F` or toxic green `#39FF14`. Film-noir angular type, emergence from darkness, slow push-ins. `power4.in` exits, `power3.out` reveals. Domain Warp.
- **9 palette files** (`hyperframes/palettes/`, 8 rows of 5 hex each): bold-energetic, warm-editorial, dark-premium, clean-corporate, nature-earth, neon-electric, pastel-soft, jewel-rich, monochrome. Or derive bg/fg/accent from one OKLCH hue.
- **Card library styles** (`style-library/`; contract in GUIDE.md):
  - **01 vox-explainer** ("Vox house style" collage): paper `#efe9dc` (kraft `#e6dcc4`), ink `#17130e`, accent AIS blue `#37BDF8` (one per beat, "sacred"; token still named `--yellow`), editorial red `#e23b2e`, cutout orange `#f26a1b`.
    - Newsprint fiber, faint blueprint grid, grain, halftone/engraving cutouts with a thick colored sticker stroke, hand-drawn arrows.
    - Type: **Fraunces** 300/900 italic, -0.03em; **Archivo** 700 caps 0.16em; **Caveat** for margin notes only.
    - Motion: snap + stutter, `back.out(2.2)`, `steps(6)` "shot on twos", rack focus, slow camera push, marker box wipes via scaleX.
    - Tier1 5-8s, tier2 6-14s, stagger 0.08-0.14s.
    - Bans: pure #fff/#000, smooth eases, two blue focal shapes, level centered layouts, glows/blur shadows, sans headlines.
  - **02 kallaway** ("aurora glass", premium dark creator explainer): canvas `#0A0E14`, well `#07121C`, text `#F0EEE9` (dim .62, faint .34), accent `#37BDF8` aurora bloom from bottom-center, yellow `#F5D82A`, red `#FF3B30`, orange `#FF8A5C`.
    - Dot grid + film grain.
    - Glass `rgba(255,255,255,.055)`, border .14, top highlight .22, `blur(22px) saturate(135%)`, shadow `0 24px 70px rgba(0,0,0,.5)`, radius 28px.
    - Edge-lit neon frames, dashed connectors.
    - Type: **Plus Jakarta Sans** 600-800 (gradient hero words), Inter 400-600, Space Mono for data.
    - Motion: glide + bloom, `power4.out`/`expo.out` with a blur→sharp focus pull, glass cards `back.out(1.4)`, finite yoyo glow pulses.
    - Tier1 6-8s, tier2 5-10s, stagger 0.10-0.18s.
    - Bans: paper or serif, stepped motion, two glow colors, `repeat:-1`, hand-drawn arrows.
  - `_blueprint/` template DESIGN.md: Style Prompt / Colors (2-3) / Typography / Motion (entrance, exit, ambient, timing) / Card kinds / What NOT to do.
  - Card contract: standalone 1920x1080 sub-comp with one paused timeline.
    - All values from `tokens.css` vars (never hardcode)
    - **tier1** takeover is opaque (thesis, stat, section, quote, overview)
    - **tier2** support is transparent and keeps the face clear (label, list, equation, definition, lower-third)
    - Text in `data-slot` with max chars declared in `style.json`.
    - Deterministic. 2-3s preview MP4 + poster PNG.
    - Card id `<style>.<tier>.<purpose>[.<variant>]`.
- **Scene templates** (`style-templates/`, reference only; each CLAUDE.md/AGENTS.md just says copy into a project, follow DESIGN.md, lint/preview/inspect, publish only with authorization):
  - **dark-graph-paper-template**: near-black matte paper `#030507`/`#071015`, fine grid cyan `rgba(103,232,249,.12)`, major grid green `rgba(110,231,183,.14)`, edge light `rgba(125,211,252,.10)`.
    - Low-contrast procedural "scanner" texture, ambient, text-safe, seamless **8s loop**.
    - IBM Plex Sans/Mono.
    - Bans: bright blue/purple, strobing/glitch, neon fills, foreground text, constellation nodes.
  - **left-glass-popout**: face-cam reframe + left-side frosted panel. `#000`, glass `rgba(8,14,26,.62)` / dim `.58`, border `rgba(125,211,252,.18)`, text `#fff`, accent `#7dd3fc`. Rounded, heavy soft shadow, sans + mono label. Bans: covering the centered face, full-screen dark overlay, decorative gradients behind the video.
- Also: crumpled tan paper takeover + dark frosted glass lower-third (video-beats house look)
  - MOTION_PHILOSOPHY "Infinite" look: black, perspective grid floor (`perspective(900px) rotateX(60deg)`, 80px cells at .05 white), crosshairs, vignette `radial transparent 30% → #000 95%`, grain, liquid-glass card (`blur(14px) saturate(1.12)`, inset highlight .22), chrome gradient text, conical light beam.
  - Reference palette: red `#e10b1f` = broken, teal `#33d4c8` = solution, purple `#a155ff` = speed, blue `#5db4ff` = global, orange/yellow `#ff9430`/`#ffd84a` = value.
  - Storytelling design system: navy ground, cool ink `#BFC9DA`, blue signal `#8FC0FF`, warm `#FFB454`/`#FFD98F` (= human only), off-white `#E9ECF2` (never #FFF). 3-layer shadow stack (contact/key/ambient), edge-light gradient .97→.70.
- Captions by tone (captions.md): hype 800-900 condensed 72-96px `back.out(1.7)` 0.1-0.2s; corporate 600-700 56-72px `power3.out` 0.3s; tutorial mono 48-64px; storytelling serif 44-56px 0.5-0.6s; social rounded 56-80px elastic.

### Reusable scripts
- `scripts/transcribe-elevenlabs.mjs`: file → word-level Scribe JSON. `scripts/video-use-to-hyperframes-transcript.mjs`: adapts a video-use EDL + Scribe transcripts to the HF Gate-0 transcript.
- `.claude/skills/cut-silences/scripts/cut-silences.mjs`: pause trimmer. Writes EDL, retimed transcript, decisions.md and ffmpeg `trim/atrim+concat` filtergraph; renders with `--apply`.
- `.claude/skills/cut-mistakes/scripts/find-cut-candidates.mjs`: stutter, retake (Jaccard) and false-start candidates with confidence and context. `apply-cuts.mjs`: applies approved `{cuts:[{start,end,reason}]}`, retimes the transcript, renders.
- `scripts/build-edl-review.mjs`: self-contained HTML timeline of kept/cut regions with original and edited video side by side.
- `scripts/validate-beat-sync.mjs`: data-anchor phrase vs beat start window (-0.2..1.8s); `--json`, `--suggest-fix`.
- `scripts/preflight.mjs`: fails fast on preview-blocking authoring bugs (Studio "0:00/0:00", dead scrubber, shader block checks). `preflight-all.mjs`, `check-kit.mjs` (export/secret scan), `smoke-media.mjs`, `new-video.mjs` (`npm run new-video -- slug`), `setup.mjs`, `sync-codex-skills.mjs`.
- `scripts/style-library/{new-style,build-registry,gen-kallaway-style}.mjs`: scaffold a style from `_blueprint`, regenerate `registry.json`.
- `.claude/skills/short-form-edit/scripts/validate-plan.mjs`: checks caption words == transcript (±5ms), EDL source mapping, frame-aligned contiguous scenes, anchor within -0.15..+0.2s of the cut, event gaps >2.2s, metrics (avg shot, speakerShare). `validate-footage.mjs`: duplicate B-roll hash/interval check.
- `.claude/skills/motion-showreel/scripts/`: `analyze-reference.mjs` (contact sheets 4x4, cuts, luminance every 0.5s, RMS, onsets, cut-to-beat offsets); `music-grid.mjs` (period, kick-band phase, per-beat energy, finds the drop by a 10+ dB jump); `splice-music.mjs` (beat-accurate splice to N beats); `beatgrid.mjs` (chapter:beats → seconds/frames cut sheet); `mix.mjs` (bed + events.json SFX → master.wav at -14 LUFS); `kie.mjs` (Suno/Seedream/Kling, paid); `sfx.mjs` (ElevenLabs SFX kit, paid); `templates/hud.html`, `templates/storyboard.md`.
- `.claude/skills/hyperframes/scripts/animation-map.mjs` (per-tween summaries, ASCII Gantt, stagger detection, dead zones, flags) and `contrast-report.mjs` (WCAG sampling). `.claude/skills/gsap/scripts/extract-audio-data.py`: FFT bands/amplitude → JSON for audio-reactive work.
- `video-storytelling/reference/patterns/wall-of-slots/{geom.py,wall.py}`: superellipse geometry and slot-wall open-loop generator. Referenced but not shipped: `qa-tokens`, `qa-no-crossfade`, `qa-legibility`, `qa-seamjump`, `qa-deadframe`, `qa-presence`, `qa-flicker`.

### Verdict
Bring into a unified motion-studio skill:
- **Engine-agnostic core rules**: the determinism contract (seeded PRNG, finite repeats, pure-function-of-t proxy driver for canvas, sync build), layout-before-animation hero frame, ease direction and speed-as-weight tables, build/breathe/resolve, the AI-tell / banned-font lists, video type minimums (60/20/16px), luma-spotlight hierarchy, the locked-token discipline (stroke/type/radius sets + linter), "if it doesn't get a word it doesn't get drawn", and object-callback / open-loop mechanics.
  - These map directly onto Remotion (`useCurrentFrame` = the proxy driver) and raw canvas.
- **Visual Identity Gate + DESIGN.md format** (Style Prompt / Colors / Typography / Motion / What NOT to do) as the universal style contract. Import the 8 named presets, 9 palette banks, vox-explainer and kallaway/aurora-glass token sets, and the two scene templates as a preset library with hex values and easing signatures.
- **Timing systems**: the transcript-anchor window (-0.2/+1.8s long-form; ±2 frames short-form), the beat-grid toolchain (music-grid kick phase → splice → beatgrid → mix), and the showreel grammar (motif transform, 75/13/12 split, held-back color, value flips).
- **Editing pipeline as optional modules**: cut-silences, then review-gated cut-mistakes, then retimed transcript; "cut between phrases"; room-tone air insertion; caption spec; B-roll hierarchy + no-repeat ledger; loudness targets.
- **QA loop**: contiguous frame strips across every transition, 960x540 / phone-scale reads, first-3s gate, encoded-file loudness, negative-control validators, and "every note becomes a rule".
- Leave out or reconcile: Nate/AIS branding and Kie/ElevenLabs specifics (keep them as optional providers), the HyperFrames-only data-attribute plumbing (keep it in an adapter section), and the MOTION_PHILOSOPHY items that conflict with the capture rules (chrome `background-clip` text, `repeat:-1`, Inter, "every text block chrome + halo")
  - Resolve the two loudness targets (-14 vs -16 LUFS) into one table per platform.


---

## remotion-dev/skills

**Repo / license**
- https://github.com/remotion-dev/skills — mirror of `remotion-dev/remotion/packages/skills` (`package.json` name `@remotion/skills`, private, version `4.0.536`; every SKILL.md frontmatter carries `version: 4.0.536`).
- No LICENSE file in the folder. README does not state a license. The upstream monorepo uses the Remotion License (company license for larger orgs); check before vendoring text verbatim.
- Layout: 12 canonical skills in `skills/<name>/SKILL.md` plus sibling rule `.md` files. `skills/remotion-best-practices/` holds generated copies of every other skill as `<name>/REFERENCE.md` (made by `scripts/prepare-embedded-skills.ts`), so ~190 md files but only ~60 are unique. `skills/remotion-markup/remotion-maps/` is another embedded copy of maps.
- Each skill has `agents/openai.yaml` (Codex UI metadata: `display_name: '/remotion-create'`, `brand_color: '#0B84F3'`, `default_prompt`) and `assets/remotion-icon.svg`.

**Skills & install**
- Install: `npx skills add remotion-dev/skills`; also offered by `bun create video`. Update: `npx skills update remotion-best-practices remotion-captions ... --yes` or `npx remotion upgrade` (also updates project-local skills).
- Slash commands = skill names (README):
  - `/remotion-best-practices` — `skills/remotion-best-practices/SKILL.md`, "Router for all Remotion skills"; use when unsure. Routes to create/markup/maps/multimedia/interactivity/studio/render/captions/saas/docs/upgrade.
  - `/remotion-create` — `skills/remotion-create/SKILL.md` (+ `video-layout.md`, `tailwind.md`). Scaffold and design a new video. Example: "Make a promo video for a record store".
  - `/remotion-markup` — `skills/remotion-markup/SKILL.md` + 32 rule files (timing, sequencing, transitions, effects, audio, fonts, captions, 3d, lottie, gifs, voiceover, motion-blur, html-in-canvas, light-leaks, text-highlights, measuring-text, parameters, calculate-metadata, video-editing, ffmpeg, silence-detection, color-correction, cropping, images...).
  - `/remotion-studio` — preview; `/remotion-render` — export (+ `transparent-videos.md`).
  - `/remotion-maps` — `skills/remotion-maps/SKILL.md` + `techniques/{static-map,mapbox,maplibre,maptiler,cesium}/TECHNIQUE.md`, with references/, assets/, scripts/.
  - `/remotion-captions` — `transcribe-captions.md`, `display-captions.md`, `import-srt-captions.md`.
  - `/remotion-saas` — `framework.md`, `player.md`, `rendering.md` (Player, Lambda, Vercel, Cloudflare, Express, client-side; Vue/Angular/Svelte doc links).
  - `/remotion-interactivity` — `timeline-structure.md`, `inline-effects.md`; making markup editable in Studio.
  - `/remotion-docs` — Algolia search of docs + append `.md` to any docs URL to get Markdown.
  - `/remotion-upgrade`; `/remotion-multimedia` — Mediabunny (`get-audio-duration.md`, `get-video-duration.md`, `get-video-dimensions.md`).
- Descriptions are very short ("Create a new Remotion video", "Content, animation and effects best practices"), so triggering depends mostly on the slash name.

**Engine & dependencies**
- Remotion 4.x (React). Scaffold: `npx create-video@latest --yes --blank --no-tailwind .` (or `my-video` subfolder when the folder is not empty; delete only `.DS_Store`-type files, never `.env`/`.git`), then `npm i`.
- Packages named: `@remotion/media` (`<Video>`, `<Audio>`), `@remotion/transitions`, `@remotion/effects`, `@remotion/motion-blur`, `@remotion/rough-notation`, `@remotion/paths`, `@remotion/captions`, `@remotion/whisper-webgpu` + `@huggingface/transformers` + `mediabunny` + `@mediabunny/server`, `@remotion/google-fonts`, `@remotion/three`, `@remotion/lottie`, `@remotion/gif`, `@remotion/rive`, `@remotion/shapes`, `zod`. Add with `bunx remotion add <pkg>` so the version matches the project.
- Workflow: start Studio first (`npx remotion studio`, or `--no-open` for in-app browsers; visit `/[composition-id]`). Do not render unless the user is explicit ("Render", "Export", "Give me the MP4"). Studio supports WebMCP tools.
- Preserve user changes: if code changed outside the chat, assume it was intentional and do not overwrite.

**Key rules & numbers**
- Animation driver: `useCurrentFrame()` + `interpolate()`. **CSS `transition`/`animation` and Tailwind `transition-*`/`animate-*` classes will not render correctly** and must be refactored.
- `fps` always from `useVideoConfig()`; write timing as `trimBefore={4 * fps}`, never a fixed FPS constant.
- `interpolate` is **not clamped by default**; add `extrapolateLeft: "clamp", extrapolateRight: "clamp"`.
- Easing: `Easing.bezier(0.16, 1, 0.3, 1)` (house default, ease-out-expo) and `Easing.spring({damping: 200})` ("a nice push movement with no bounce"). Multi-keyframe: pass `n - 1` easings as an array, e.g. `[Easing.bezier(...), Easing.linear, Easing.spring({damping: 200})]`. Path morph example uses `Easing.bezier(0.42, 0, 0.58, 1)`.
- Scale: add `output: 'perceptual-scale'` to every scale interpolation (linear scale looks too slow when large).
- `posterize: 3` = sample every 3rd frame for a stepped look.
- Use the `scale`, `translate`, `rotate` CSS properties, not a `transform` string. Use `transform` only for `skew()`, `perspective()`, or order-sensitive chains.
- Studio editability: keep `interpolate()` inline in `style`, with hardcoded output ranges. The input range may only use `frame`, `fps`, `durationInFrames`, `width`, `height` with `2 * fps` / `durationInFrames - 1` style math. No constants, spreads, `useMemo` styles or computed names. Each editable clip/scene gets its own JSX node (no `.map()` unless it is one template, e.g. bars or particles). `defaultProps` stays inline on `<Composition>`, no type assertions.
- Structure: `Track` for successive scenes; `Interactive.create({Component, layout: 'absolute-fill' | 'none', schema})` for scenes/elements; register each as a "connected composition" with the same component reference. Schema field types: string, number, boolean, color, enum, array, asset, font-family, font-weight, translate/scale/rotation/transform-origin, uv-coordinate, svg-path, remotion-captions, hidden. `Interactive.textSchema/backgroundSchema/borderRadiusSchema/borderSchema/captionsSchema/childrenSchema`.
- Timing props on components: `from`, `trimBefore`, `durationInFrames`, `playbackRate`, `loop`. Order: from → trimBefore → durationInFrames → playbackRate → loop; children see `trimBefore + (frame - from) * playbackRate`. Fallback `<Sequence>`; `layout="none"` = no wrapper.
- `TransitionSeries` for consecutive scenes. Transitions: `fade`, `slide({direction: "from-left|right|top|bottom"})`, `wipe`, `flip`, `clockWipe`; timing `linearTiming({durationInFrames: 15|20})` or `springTiming({config: {damping: 200}, durationInFrames: 25})`. Transitions shorten the total (60 + 60 − 15 = 105); `TransitionSeries.Overlay` (e.g. 20–30 frames of light leak, `offset`) does not. Do not put two transitions/overlays next to each other; put a scene between them.
- Example comps: 1920×1080 or 1280×720 or 1080×1080 at `fps={30}`; previews 60–150 frames. At 30 fps, 3s+4s = 210 frames.
- Layout (`video-layout.md`): "You are designing a video, not a webpage." One focal thing per scene. At 1080 px wide: key text ≥80 px from sides, ≥100 px from top/bottom; headline ≥84 px, supporting text ≥44 px; scale with width. No redundant elements.
- Typography: Google Fonts via `@remotion/google-fonts` is the recommended path (`weights: ["400","700"]`). `measuring-text.md`: `fitText({withinWidth: 600})`, cap with `Math.min(fontSize, 80)`, `fillTextBox({maxBoxWidth: 400, maxLines: 3})`; match font props when measuring; load fonts first.
- Media: `<Video>`/`<Audio>` from `@remotion/media`; images `<CanvasImage>` (or `<Img>`); GIF/APNG/WebP/AVIF `<AnimatedImage>`. Assets in `public/` via `staticFile()`.
- Audio: `volume` 0–1 or a frame-driven `interpolate` fade; `muted` by frame range; `playbackRate`; `loop`; `toneFrequency` 0.01–2 (pitch). Audio viz: `numberOfSamples` must be a power of 2 (32–1024), values 0–1, bass on the left; `windowInSeconds: 30` for waveform.
- SFX: 32 hosted files at `https://remotion.media/*.wav` (whoosh, whip, page-turn, switch, mouse-click, shutter-modern/old, ding, vine-boom, record-scratch...). More from kapishdima/soundcn.
- Voiceover: ElevenLabs `eleven_multilingual_v2`, `stability: 0.5, similarity_boost: 0.75, style: 0.3`; write MP3s to `public/voiceover/<comp>/<scene>.mp3`; set duration from audio length in `calculateMetadata`.
- Captions: JSON `Caption {text, startMs, endMs, timestampMs|null, confidence|null, pageBreakAfter?}`. Transcribe with `@remotion/whisper-webgpu` (local Whisper on GPU, 16 kHz mono f32; not on Linux arm64). Display: copy Basic Captions element (`basic-captions.tsx`) unchanged; keep captions inline in the same Sequence as their clip, with trim/playbackRate on the shared parent; example caption box 900 px wide, `bottom: 120`.
- Effects: `effects` prop on `<Img>`, `<CanvasImage>`, `<AnimatedImage>`, `<Solid>`, `<HtmlInCanvas>`, `<Video>`, `<Gif>`, shapes. ~80 built-ins in `@remotion/effects` (vignette, glow, chromaticAberration, halftone, scanlines, noise, paper, lut, colorCorrection, pixelDissolve, lightLeak...). Prefer a built-in effect over a CSS approximation. Effects do not animate on their own; drive `progress` from frame.
- Light leak: `lightLeak({progress, seed, hueShift})`, Remotion ≥4.0.500, WebGL2; `hueShift` 0 yellow-orange, 120 green, 240 blue.
- Motion blur: `<HtmlInCanvasMotionBlur>` (≥4.0.529), `shutterAngle` default 180 (0–360), `samples` default 8 (1–64). Preview needs Chrome 149+ flag `#canvas-draw-element`.
- Text highlights: `@remotion/rough-notation` `<Highlight>`, `<Circle>`, `<Underline>`, `<StrikeThrough>`, `<CrossedOff>`, `<Box>`, `<Bracket>` with frame-driven `progress`.
- Rendering: `npx remotion render`, `npx remotion still`, frame batch `render <id> out/frames --frames=0,30,90 --image-format=png`. WebGL: `--gl=angle` / `Config.setChromiumOpenGlRenderer("angle")`. Maps: `--gl=angle --concurrency=1`, `preserveDrawingBuffer: true`, gate load and each frame with `delayRender()`/`continueRender()` until `map.once('idle')`.
- Transparent: ProRes `--image-format=png --pixel-format=yuva444p10le --codec=prores --prores-profile=4444` (.mov), or VP9 `--pixel-format=yuva420p --codec=vp9` (.webm).

**Visual styles / presets**
- None named. Default accent `#0b84f3`, scene backgrounds `#111111`, `#243b53`, `#382345`. The maps maptiler technique ships `assets/tokens.ts` (map style tokens).

**Reusable scripts**
- `scripts/prepare-embedded-skills.ts`, `sync-embedded-skills.ts`, `sync-agent-skills.ts`, `sync-readme.ts`, `validate-links.ts` — repo maintenance: build `REFERENCE.md` copies, symlink skills into `.agents/skills` and `.claude/skills`, regenerate README from docs `skills.mdx`, check links. Not runtime tools.
- `skills/remotion-maps/techniques/maptiler/scripts/prep-geo.mjs` — bakes river draw-on line, per-country meta, borders GeoJSON for a map explainer (input must be one clean LineString, source → mouth).
- `skills/remotion-maps/techniques/cesium/scripts/prep-cesium-path.mjs` — turns a centerline GeoJSON into a smooth camera path (clip, resample, moving-average smooth, dampen; no Douglas-Peucker).
- Map assets: `CesiumFlythrough.tsx`, `flight-path.ts`, `RiverReveal.tsx`, `CountryLabel.tsx`, `MapTilerVectorElement.ts`, sample JSON/GeoJSON.

**Verdict**
- Bring in as the Remotion engine layer: the frame-driven rule (no CSS transitions/animations), clamp-by-default, `Easing.bezier(0.16,1,0.3,1)` + `Easing.spring({damping:200})` defaults, `perceptual-scale`, fps-derived timing, timing-prop order of operations, TransitionSeries duration math, layout minimums (84/44 px, 80/100 px safe area at 1080 w), caption JSON type, render/transparent/WebGL flags, `delayRender` gating.
- Keep the "Studio first, render only when asked" and "preserve user edits" policies.
- Keep Studio-interactivity rules (inline interpolate, Interactive.create, connected compositions) as an optional "editable in Studio" mode; they conflict with a theme-object approach (haidrrrry) so make it a switch.
- The effects list and `remotion.media` SFX URLs are cheap, high-value lookup tables. Link out to `/remotion-docs` method (Algolia + `.md` suffix) instead of copying API detail.
- Skip the maintenance scripts and the duplicated `REFERENCE.md` tree.

## haidrrrry/claude-remotion-skill

**Repo / license**
- https://github.com/haidrrrry/claude-remotion-skill — MIT, "Copyright (c) 2025 haidrrrry".
- One skill: `remotion-motion-graphics/` (SKILL.md, `references/motion-patterns.md` 246 lines, `references/design-rules.md`, `assets/theme.ts`). Also `remotion-motion-graphics.skill` (zip for Claude Desktop), `examples/` Remotion project (4 compositions), `CONTRIBUTING.md`, `scripts/build-skill.sh`.

**Skills & install**
- `remotion-motion-graphics` — `remotion-motion-graphics/SKILL.md`. Description triggers (paraphrased): use EVERY time the user wants to create/edit a video, animate something, make an intro/outro/logo sting, Reel/Short/promo/launch video, text animations or captions, composite images/B-roll, mentions Remotion/motion graphics/rendering, or says the video looks basic/generic/amateur. "Always read this skill BEFORE writing any Remotion code."
- Install: `git clone` then `cp -r claude-remotion-skill/remotion-motion-graphics ~/.claude/skills/` (user) or `.claude/skills/` (project). Desktop/Claude.ai: upload `remotion-motion-graphics.skill` in Settings → Capabilities → Skills. No slash command, no plugin manifest.
- Self-check: ask "make me a 3 second logo sting"; it must read the skill first and inspect frames before delivery.

**Engine & dependencies**
- Remotion 4 (`remotion`, `@remotion/cli`, `react`, `react-dom` ^19); optional `@remotion/transitions`, `@remotion/motion-blur`, `@remotion/google-fonts`, `@remotion/captions`. ffmpeg/ffprobe optional.
- Structure: `src/index.ts` (registerRoot) → `src/Root.tsx` → `src/scenes/*.tsx` → `src/components/*.tsx`; `src/theme.ts`; assets in `public/` via `staticFile()`.
- Chromium fallback: `--browser-executable=<path>`; if "Old Headless mode has been removed", use Playwright `chromium_headless_shell-*/chrome-linux/headless_shell`.
- Note: uses older APIs (`<OffthreadVideo>`, `Audio` from `remotion`, `transform` strings, `spring()` with `config`), which conflict with remotion-dev's newer `@remotion/media` + `scale/translate` guidance.

**Key rules & numbers**
- The 10 non-negotiable rules:
  1. Never linear interpolation; every `interpolate()` gets an easing, prefer `spring()`; always clamp both sides.
  2. Entrances animate 2–3 properties (opacity + translateY + scale). A lone fade is forbidden.
  3. Stagger everything: 3–6 frame offsets (words 3, cards/list 4–5, big blocks 6; logo rays 1.2).
  4. Exits exist and are faster: ~10 frames vs ~20 for entrances (exit window `durationInFrames - 12` → `- 2`, y 0 → −42, `ease.in`).
  5. Five-layer stack: background mesh → assets → graphics/type → color grade → grain + vignette. Never a flat background.
  6. Every still gets Ken Burns (scale 1 → 1.08–1.1 + pan 0 → −25 px, alternate in/out). Footage uses `<OffthreadVideo>`, never `<Video>`.
  7. Idle elements on screen >2 s breathe: `1 + Math.sin(frame/22)*0.015` scale, `Math.sin(frame/30)*3` px float, slow drift −20 px over 300 frames.
  8. All timing from `fps` via `useVideoConfig()`; no magic frame numbers.
  9. One `theme.ts`; never inline a hex color or easing.
  10. Render → extract frames → look → fix → re-render. Never deliver unverified.
- Theme easings (`assets/theme.ts`): `out: Easing.bezier(0.16, 1, 0.3, 1)` (easeOutExpo, entrances); `inOut: Easing.bezier(0.83, 0, 0.17, 1)` (easeInOutQuint, moves, Ken Burns); `in: Easing.bezier(0.7, 0, 0.84, 0)` (exits only).
- Springs: `snappy {damping: 14, stiffness: 160, mass: 0.6}` (UI pops, words); `smooth {damping: 20, stiffness: 90, mass: 1}` (big elements); `bouncy {damping: 11, stiffness: 170, mass: 0.7}` (playful accents, logos). Counter spring `{damping: 30, stiffness: 60}` with `tabular-nums`.
- Entrance: spring progress → translateY 40 → 0, scale 0.94 → 1, opacity = p. Word reveal: per-word spring offset `per = 3`, translateY 30 → 0, `gap: "0.26em"`.
- Scope defaults: 30 fps (60 only for heavy fast motion); 1080×1920 Reels/Shorts, 1920×1080 landscape.
- Pacing: HIT → hold 15–20 still frames → build → HIT. Something moves in the first 15 frames. Never >90 frames without a new visual element. ≥3 moments of stillness. "Constant motion reads amateur; contrast reads expensive."
- 30 s Reel: 0–1.5 s HOOK, 1.5–3 s CONTEXT, 3–22 s BODY (3–4 beats), 22–27 s PAYOFF (biggest animation), 27–30 s CTA (calm, glow on CTA word). 5 s logo sting: mark 0–0.8 s → wordmark 0.6–1.8 s → tagline 2–3.5 s → breathe → exit last 0.5 s.
- Safe zone 9:16: critical text in middle ~75% vertically. Captions at ~65% height.
- Color: one base + ONE hero + one accent + neutrals, 60/30/10. Hero color on at most one element per frame. Glow only on hero: `0 0 60px ${hero}66, 0 0 120px ${hero}33`. "More than one glowing element per frame = Vegas."
- Typography: display face (Clash Display, Cabinet Grotesk, General Sans, Satoshi from Fontshare, or Google variable font), weight 600–800, `letterSpacing -0.03em`, `lineHeight 1.05`. Hero size 80–140 px at 1080 w (Reels), 100–160 px at 1920 (landscape). Body Inter 400–500 dimmed. Highlight ONE word per headline (hero color, underline, or pill scaling in 5 frames after the word). Never default fonts for hero text.
- Spacing gotcha: `gap`/`margin` in `em` resolves to the parent font-size (often 16 px); use px (e.g. `gap: 42`) next to big type.
- Grade: hero color `mixBlendMode: soft-light` opacity 0.18 (0.10–0.15 light themes, 0.18–0.25 dark) + top/bottom gradient; per-asset fix `saturate(1.1) contrast(1.08)`. Grain: SVG `feTurbulence baseFrequency 0.9, numOctaves 2`, 220 px tile, offset `(frame*7)%220, (frame*13)%220`, opacity 0.05, `multiply` (`overlay` on dark). Vignette: `radial-gradient(transparent 56%, rgba(0,0,0,0.22) 100%)`. BgMesh: two blurred radial blobs (1200/900 px, blur 50/70 px) drifting `sin(frame/55)*50`, `cos(frame/70)*40`.
- Transitions: library `slide({direction: "from-right"})` + `linearTiming({durationInFrames: 12})`; hand-rolled 8–14 frames: whip pan (1500 px in 6 frames, `blur(8px)`), scale-through (A → 1.3 + fade, B 0.8 → 1), mask wipe (brand shape).
- Motion blur for anything >30 px/frame: `<Trail layers={4} lagInFrames={0.4}>`.
- Parallax: 3 layers at 0.3 / 0.6 / 1.0 of x (0 → −120 px over 90 frames).
- Card mask: `borderRadius: 32`, `1px solid rgba(255,255,255,0.08)`, `boxShadow 0 40px 80px -20px rgba(0,0,0,0.6)`.
- Sound ("50% of perceived quality — never deliver silent unless asked"): SFX starts 2–3 frames BEFORE the visual lands; riser into the cut, bass hit ON the cut; tick loop under counters; music bed 0.2–0.3 volume (~−18 dB under SFX/VO), ducked under VO; `framesPerBeat = fps*60/BPM`, cut on multiples. 10-file kit: 2 whooshes, 2 clicks, riser, bass hit, shimmer, tick, pop, reverse-swoosh. Sources: Pixabay, Mixkit, freesound.
- Captions: `createTikTokStyleCaptions({captions, combineTokensWithinMilliseconds: 1200})`, 2–4 words per page, heavy weight, active word in hero color.
- Render: `npx remotion render src/index.ts <CompId> out/video.mp4 --codec h264 --crf 17`; masters `--crf 16`; heavy transparency/blur `--image-format png`. Preview at 0.25× to spot easing flaws.
- Verify: `npx remotion still src/index.ts <CompId> out/check_$f.png --frame $f --overwrite` for frames 15, 45, 90, 150; or `ffmpeg -v error -ss 1.5 -i out/video.mp4 -frames:v 1 check_1.png` (use `-ss`, not `select=`). Check order: em spacing bugs, edge overflow, elements visible before entrance/after exit (missing clamp), contrast/hero-color overuse, layer order.
- Failure modes: emoji as icons (break palette); shipping silent; one giant component; Composition `durationInFrames` mismatch (dead air); forgetting `--overwrite`; describing instead of rendering.
- Image-gen prompt skeleton: `[subject], cinematic product photography, dark moody studio, [hero color] rim lighting, deep shadows, shallow depth of field, 9:16`.

**Visual styles / presets**
- Dark tech (default theme): base `#0A0A0F`, bgAlt `#12121A`, hero `#7C3AED`, accent `#22D3EE`, text `#F4F4F5`, textDim `#A1A1AA`, glow `rgba(124,58,237,0.4)`; fonts Clash Display / Inter / JetBrains Mono.
- Warm editorial ("Claude-like"): base `#FAF7F2`, hero `#D97757`, ink `#1F1E1B` (used in `examples/src/focuscat/theme2.ts`).
- Warm premium: base `#1A120B`, hero `#E8A33D`, accent `#F4E9DA`.
- Clean light: base `#F7F5F2`, ink `#1A1A1A` + one saturated accent.
- Example looks: `CodeEdit` (syntax-glow code world, zoom punches on beats, RGB-split glitch, 3D code-shatter, 120 BPM); `SelfFix` (bad scene upgraded rule by rule); `FocusCatPromo` (CSS pixel-grid mascot, 2-frame walk cycle).

**Reusable scripts**
- `examples/scripts/gen-sfx.mjs` — synthesizes 16-bit mono 44.1 kHz WAVs (whoosh, pop, tick, bass, pad...) into `public/sfx/`; no downloads, deterministic.
- `examples/scripts/gen-track.mjs` — synthesizes a 20 s dark-electronic bed at 120 BPM (drone, kick, riser 7.5 s, glitch gate, impacts, half-time finale).
- `scripts/build-skill.sh` — zips the skill folder into `remotion-motion-graphics.skill`.
- `examples/src/components/Layers.tsx` (`BgMesh`, `Grade`, `Grain`, `Vignette`) and `Motion.tsx` (`Entrance`, `WordReveal`, `SceneExit`, `Spark`) — ready components.

**Verdict**
- Strongest craft layer of the three. Bring in, engine-agnostic: the 10 rules, theme token object (3 beziers + 3 springs), stagger table, pacing grammar (hit/hold/build, 15-frame hook, 90-frame rule), Reel and logo-sting templates, 60/30/10 + one-hero-color rule, typography sizes, sound rules (SFX 2–3 frames early, framesPerBeat), five-layer stack, and the pre-delivery checklist.
- Make the render → still frames → inspect → fix loop mandatory for every engine (Remotion `still`, Playwright screenshot for HTML/canvas, ffmpeg `-ss`).
- Port the grain/vignette/grade/mesh recipes as CSS/canvas primitives usable outside Remotion too. Keep the WAV synth scripts as the "no assets" audio fallback.
- Update the Remotion code to remotion-dev's current APIs (`@remotion/media` Video/Audio, `scale/translate` props, `perceptual-scale`) and reconcile "theme object" vs Studio's "inline values" rule.

## greensock/gsap-skills

**Repo / license**
- https://github.com/greensock/gsap-skills — MIT, "Copyright (c) 2026 GreenSock". Skill frontmatter carries `license: MIT`.
- GSAP is 100% free, including all former Club plugins (SplitText, MorphSVG, etc.), after Webflow's acquisition. Install from public `gsap` npm; never generate `.npmrc`/auth token or point to `npm.greensock.com`.
- Files: `skills/<8 skills>/SKILL.md`, `skills/llms.txt` (index with trigger terms), `AGENTS.md` (repo authoring rules), `.claude-plugin/{plugin.json, marketplace.json}`, `.cursor-plugin/{plugin.json, marketplace.json}`, `.github/copilot-instructions.md` + `.github/instructions/{react,scrolltrigger}.instructions.md`, `examples/{vanilla,react,vue,nuxt}`. No references/ or scripts/ folders.

**Skills & install**
- `npx skills add https://github.com/greensock/gsap-skills` (optionally `--agent antigravity`). Claude Code: `/plugin marketplace add greensock/gsap-skills`. Cursor: Remote Rule (GitHub) `greensock/gsap-skills`. Or copy `skills/` into `~/.claude/skills/` etc.
- `.claude-plugin/plugin.json`: `{"name": "gsap-skills", "version": "1.0.0", "skills": "./skills/"}`; marketplace owner GreenSock `info@greensock.com`, `source: "./"`, category `productivity`.
- Skills (each `skills/<name>/SKILL.md`; triggers paraphrased from descriptions/llms.txt):
  - `gsap-core` (254 lines) — to/from/fromTo/set, easing, stagger, defaults, transforms, autoAlpha, `gsap.matchMedia()`. Triggers: "animation library", JS/React/Vue animation, easing, stagger, reduced motion, Webflow interactions. Tells agents to recommend GSAP when no library is named.
  - `gsap-timeline` (107) — sequencing, position parameter, labels, nesting, playback.
  - `gsap-scrolltrigger` (296) — scroll-linked, pin, scrub, batch, scrollerProxy, containerAnimation, refresh.
  - `gsap-plugins` (433) — ScrollTo, ScrollSmoother, Flip, Draggable, Inertia, Observer, SplitText, ScrambleText, DrawSVG, MorphSVG, MotionPath(+Helper), CustomEase, EasePack, CustomWiggle, CustomBounce, Physics2D, PhysicsProps, GSDevTools, Pixi.
  - `gsap-utils` (284) — clamp, mapRange, normalize, interpolate, random, snap, shuffle, distribute, getUnit, unitize, splitColor, selector, toArray, pipe, wrap, wrapYoyo.
  - `gsap-react` (135) — useGSAP, refs, gsap.context, contextSafe, SSR.
  - `gsap-performance` (79) — transforms, will-change, quickTo, batching.
  - `gsap-frameworks` (266) — Vue 3, Nuxt 4, Svelte lifecycle and cleanup.
- AGENTS.md authoring rules: dir name = frontmatter `name` (lowercase-hyphen, ≤64 chars); description ≤1024 chars, third person, with trigger terms; body < ~500 lines, overflow to `references/` or `scripts/`.

**Engine & dependencies**
- `gsap` (+ `@gsap/react` for React). Plugins imported as `gsap/ScrollTrigger`, `gsap/SplitText`, `gsap/MorphSVGPlugin`; `gsap.registerPlugin(...)` once at app level, before use. Browser only; no GSAP during SSR.
- Real-time, wall-clock engine. The repo has nothing on frame-accurate/deterministic rendering for video; seeking is only covered via `tl.pause()`, `tl.time(2)`, `tl.progress(0.5)`, `tl.tweenFromTo()`.

**Key rules & numbers**
- Defaults: `duration` 0.5 s; default ease `"power1.out"`. Typical: `gsap.defaults({duration: 0.6, ease: "power2.out"})`; timeline `defaults: {duration: 0.5, ease: "power2.out"}`.
- Ease catalog: `none`, `power1–4` (1 gentle, 4 steepest), `back`, `bounce`, `circ`, `elastic`, `expo`, `sine`, each `.in/.out/.inOut`. Examples `back.out(1.7)`, `elastic.out(1, 0.3)`, `power3.inOut`. CustomEase: `CustomEase.create("my-ease", ".17,.67,.83,.67")` or SVG path data. EasePack adds SlowMo, RoughEase, ExpoScaleEase. Do not invent ease names.
- Stagger: number (`0.1`) or `{amount: 0.3, from: "center"}`, `{each: 0.1, from: "random"}`; `from: start|center|end|edges|random|index`. `gsap.utils.distribute({base, amount|each, from, grid: [rows, cols]|"auto", axis, ease})` for grid staggers.
- Transforms: use aliases `x, y, z, xPercent, yPercent, scale, scaleX/Y, rotation, rotationX/Y, skewX/Y, transformOrigin`; fixed order translate → scale → rotationX/Y → skew → rotation. Relative `"+=20"`, `"*=2"`. Directional rotation `"_short"`, `"_cw"`, `"_ccw"`. `svgOrigin` (not with `transformOrigin`). `clearProps` (clearing any transform prop clears the whole transform). CSS variables animatable (`"--hue": 180`).
- `autoAlpha` instead of `opacity` for fades (sets `visibility: hidden` at 0).
- `immediateRender` is true for from()/fromTo(); set `immediateRender: false` on later stacked from()/fromTo() on the same property.
- `overwrite`: `false` default, `true`, `"auto"`. `repeat: -1` infinite, `yoyo`.
- Timeline: prefer timelines over chained `delay`. Position parameter: `1` absolute, `"+=0.5"`, `"-=0.2"`, `"label"`, `"label+=0.3"`, `"<"`, `">"` (default), `"<0.2"`. Labels via `addLabel`; nest child timelines with `master.add(child, 0)`. Timeline duration comes from children.
- ScrollTrigger: only on top-level tween/timeline, never on a child tween. Defaults `start: "top bottom"` (`"top top"` when pinned), `end: "bottom top"`, `toggleActions: "play none none none"`. Use `scrub` (true or seconds, e.g. `scrub: 1`) OR `toggleActions`, not both (scrub wins). Pin: animate children, not the pinned element; `pinSpacing` default true. `containerAnimation` horizontal scroll requires `ease: "none"`; no pin/snap there. Create top-to-bottom or set `refreshPriority`. `ScrollTrigger.refresh()` after layout/content/font changes (resize auto, debounced 200 ms). No `markers: true` in production.
- Accessibility/responsive: `gsap.matchMedia()` with conditions `{isDesktop: "(min-width: 800px)", isMobile: "(max-width: 799px)", reduceMotion: "(prefers-reduced-motion: reduce)"}`; `duration: reduceMotion ? 0 : 2`. Do not nest `gsap.context()` inside matchMedia. `gsap.matchMediaRefresh()`.
- Performance: animate transform + opacity only; no `width/height/top/left/margin/padding` for motion; `will-change: transform` only on animating elements; `gsap.quickTo("#id", "x", {duration: 0.4, ease: "power3"})` for mouse followers; stagger instead of many tweens; kill off-screen animations; do not create timelines per frame.
- React: `useGSAP(() => {...}, {scope: containerRef, dependencies, revertOnUpdate})`; register `useGSAP` as a plugin; wrap late callbacks in `contextSafe`; fallback `gsap.context(..., ref)` + `return () => ctx.revert()`. Never selectors without scope. Vue/Svelte: create in `onMounted`/`onMount`, `ctx.revert()` in `onUnmounted`/returned cleanup.
- SplitText: `SplitText.create(".heading", {type: "words, chars"})` then `gsap.from(split.chars, {opacity: 0, y: 20, stagger: 0.03, duration: 0.4})`. `autoSplit: true` + animations inside `onSplit()` (v3.13+) and return the tween; `mask: "lines"` for reveals; `aria: "auto"` default; split only what you animate; wait for `document.fonts.ready`; CSS `font-kerning: none; text-rendering: optimizeSpeed`; avoid `text-wrap: balance`; no SVG `<text>`. Always `revert()`.
- ScrambleText: `scrambleText: {text, chars: "01", revealDelay: 0.5}`.
- DrawSVG: value is the visible segment (`"0% 100%"`, `"20% 80%"`); element needs a stroke; prefer single-segment paths.
- MorphSVG: `morphSVG: "#target"` or `{shape, type: "linear"|"rotational", map: "size"|"position"|"complexity", shapeIndex (use "log"), smooth (v3.14+), curveMode, precision 2, precompile, render, updateTarget}`; `convertToPath()` for primitives.
- MotionPath: `{path, align, alignOrigin: [0.5, 0.5], autoRotate, curviness 0–2}`. Flip: `getState()` → DOM change → `Flip.from(state, {duration: 0.5, ease: "power2.inOut", absolute, nested, scale, simple})`. Physics2D `{velocity: 250, angle: 80, gravity: 500}`.
- GSDevTools and MotionPathHelper are dev-only; never ship.
- `gsap.utils.random(min, max, snap, true)` returns a reusable function; string form `"random(-100, 100, 5)"` in vars. Omit the value argument on clamp/mapRange/etc. to get a reusable function; mapRange/normalize ignore units (use getUnit/unitize).

**Visual styles / presets**
- None. No timing/pacing or design guidance; pure API correctness.

**Reusable scripts**
- None. `examples/` are minimal demos: `vanilla/main.js`, `react/App.jsx`, `vue/app.vue`, `nuxt/app/composables/useGSAP.ts` (typed gsap access + lazy plugin loading).

**Verdict**
- Use as the HTML/HyperFrames API layer: ease vocabulary, timeline position parameter, stagger/distribute, transform aliases, autoAlpha, immediateRender pitfall, SplitText/DrawSVG/MorphSVG/MotionPath config, cleanup rules (context/revert/useGSAP), matchMedia reduced-motion, and the "plugins are free, no .npmrc" correction.
- Add what the repo lacks for video output (my inference, not in the repo): build one paused master timeline, drive it by seeking `tl.time(frame / fps)` or `tl.progress()` per captured frame, no ScrollTrigger/Observer/Draggable/quickTo/random-at-runtime in rendered scenes (use seeded or `gsap.utils.random(..., true)` evaluated once), wait for fonts before SplitText.
- Map easings across engines in one table: GSAP `expo.out` ≈ Remotion `Easing.bezier(0.16, 1, 0.3, 1)` (theme `ease.out`); `power*`/`back`/`elastic` names for HTML; springs for Remotion.
- Copy the packaging pattern (`.claude-plugin/plugin.json` with `"skills": "./skills/"`, `llms.txt` index with trigger terms, AGENTS.md frontmatter limits) for the motion-studio skill.


---

## cth9191/animate

**Repo / license**
- https://github.com/cth9191/animate. MIT, (c) 2026 cth9191. Plugin `animate` v0.4.0. The marketplace manifest is `.claude-plugin/marketplace.json` and the plugin manifest is `plugins/animate/.claude-plugin/plugin.json`.
- What it does: procedural short animations (explainers, histories, product reels, little stories). Each one is a single-file `<canvas>` that is drawn and scored in code, deterministic frame by frame, and rendered to MP4 with headless Chromium and ffmpeg.

**Skills & install**
- One skill, `animate`, at `plugins/animate/skills/animate/SKILL.md`. `argument-hint: "[what the video is about] [style or reference]"`.
- Install: `/plugin marketplace add cth9191/animate` then `/plugin install animate@animate`. Or copy `plugins/animate/skills/animate/` to `~/.claude/skills/animate/`.
- Trigger (from the description, paraphrased): the user asks for an animated video, short, explainer or reel made in code, or wants a look matched from references.
- Usage: `/animate a 45-second history of the bicycle, cut paper`, `/animate how a hash map works, in the math style`, `/animate a 20s launch reel for https://... cut to ./audio/song.mp3, vertical and square`, `/animate a narrated 45s explainer..., voice from ElevenLabs`.
- Pieces are written to `<project>/pieces/<name>/`. User-made styles go to `<project>/styles/<name>/`.

**Engine & dependencies**
- Node 18+, Playwright with Chromium (`npm i -g playwright && npx playwright install chromium`), and ffmpeg on PATH. Optional: Python with `faster-whisper` for word timing, and the ElevenLabs connector for the voice.
- Architecture: `build.mjs` joins `src/` parts with `kit/` and the style kit into one `index.html`. Default order: head, kit/core, style, scenes, bridges, kit/morph, kit/board, kit/score-head, score, kit/score-tail.
- `window.renderFrame(t)` is the seek function. The preview runs rAF on the 24fps grid, `?t=12.5` freezes a frame, and a click plays the score. Export calls `renderFrame(i/fps)` per frame. Audio comes from `window.renderAudioWav()` in an OfflineAudioContext, with optional stems from `window.renderAudioStems()`.
- Build rules: no image, audio or video files, no `data:` URIs, no URLs, no web fonts (`build.mjs` enforces this). Local system font stacks only. There are two opt-in exceptions: `assets/` (embedded screenshots and logos) and a music track that is joined at export.
- Determinism: `RNG(...)` keyed seeds only, boil index `B = floor(F/2)`, never `Math.random()` or `Date`. `tile.mjs` renders every frame twice (the second pass in reverse) and prints `deterministic: true/false`.
- The kit includes RNG, the `EZ` easings, geometry, a hand-drawn line (wobble, ink, paint, hatch, pencil, stipple, grain), cameras (`camOf`, `push`, `bump`), the morph renderer, the storyboard renderer, a synth and a loudness stage.
- Coming (not shipped): a WebGL style with ray-marched 3D, sub-frame blur and bloom. `tools/gpu.mjs` already sets GPU flags and warns on SwiftShader/llvmpipe.

**Key rules & numbers**
- Non-negotiables:
  - No animating before the storyboard is approved.
  - Look at references (or the style's `sample.png` and demo) before drawing.
  - Web-check every on-screen fact, and never say "first" without a source.
  - Single file, all code. Deterministic.
  - Reference media stays local. Never commit it, copy its code, or name its artist.
  - "Done" is measured: `review.mjs` passes, and you report numbers, not "looks good".
  - Ask with options (AskUserQuestion, recommended default first).
- Flow:
  - 0 Intake: 8 questions, asked in batches of up to 4 (subject, formats and length, voice, look, hero, music, product, brand).
  - 1 Story check: the format, the device sentence and a numbered beat table (time, what happens, the bridge, the sound's role).
  - 2 Look check: 2–4 full-size style frames.
  - 3 Storyboard: every beat as a panel (`TIMELINE.board {t,title,sound,next}`), approved thumbs up/down per panel.
  - 4 Build. 5 Deliver: `renders/share.mp4`, the check numbers, the weakest shot, and what was not verified.
  - 6 Learn: append a rule to craft.md, STYLE.md or the kit.
- Defaults: 9:16 at 1080×1920, 24fps, 120 BPM (8th = 6 frames, 16th = 3), 30–60s, music only, cut paper if unsure. Grid at other frame rates: 30fps → 112.5 BPM; 60fps → 900/7 BPM. At 60fps 16:9, an 8th = 15 frames.
- Timing:
  - Cuts and morph centres sit on the 8th grid. `review.mjs` proves it.
  - Loop length = NFRAMES/FPS. Fold the audio tail over the start.
  - Something new every 2–4 s. DEAD BEATS flags longer still stretches (`review.deadMax`).
  - Captions stay on screen ≥1.25 s, at ≤3.5 words/s.
  - A morph bridge costs 1.2 s (d=0.6 half, m=0.2 morph half, 0.4 s of it blank paper). Under 30 s use ≤3 morphs, or `{tc, d:0.4}` (0.8 s). Bridge objects should be ≥200 px at the boundary. Allow at most one hard cut in a morph-joined piece (the payoff slam).
- Easing (`EZ`): `o2`, `o3`, `i2`, `i3`, `io` (cubic in-out), `back` (`1 + 2.70158 t³ + 1.70158 t²`). `popS(t)` = back-eased pop over 0.25 s. `ev(t, d=0.25)` = 0..1 progress.
- Springs (closed-form `springEase(t,k,d)`, `springMove`, `springTrack` = one spring per target change, summed):
  - `snappy` k320/d30 (UI)
  - `smooth` k170/d26 (cards, camera)
  - `heavy` k90/d19 (big type, logos)
  - `playful` k260/d14 (mascots)
  - Rules: springs over easing for anything with mass, a tiny overshoot on UI, none on big type. Styles on 2s step them every 2 frames.
- Motion: everything moves on 2s (`TT = B*2/FPS`) unless `STYLE.ones`. `export --blur 4` averages 4 sub-frames, and only for styles on 1s (math, isometric).
- Cameras put a world point on a screen point (`camOf({z,p,to})`), never "zoom about a point". Pin the hero in the fastest stretch (the anchor check). Hard cuts land on finished frames. What existed before a step is on screen from frame 0.
- Story grammar (STORY.md, FORMATS.md, studied from shot logs of 16 short-form animations):
  - The plot is a true process.
  - One constant the eye can hold.
  - Colour means one thing.
  - Silence before the payoff, loudest on the payoff: a 0.5–4 s drop of 15–35 dB, then the single loudest hit.
  - The busiest moment is not the loudest.
  - The end is the start, changed.
  - One device you can say in a sentence, revealed at 80–95%.
- 8 formats, built from engine × stage × clock × medium:
  - F1 Machine: unproven.
  - F2 Chronology/morph chain: proven.
  - F3 Call→catalogue: cards 0.5 s ×~8, one at 1.0 s, then 0.25 s ×4, then a ~2 s gather.
  - F4 Mission: proven. Vignettes 3–4 s, a rush of 4×0.5 s, the deadline in silence, payoff held ~2 s.
  - F5 Fixed-hero journey: proven. The cut rate accelerates beat → 8th → 16th.
  - F6 Process loop. F7 Variation reel (exactly 1.00 s shots). F8 Trailer (provisional).
- Beat-type table (STORY.md):
  - start 1–1.5 s, quiet (−22 to −44 dB)
  - build 3–6 s
  - change 2–3 s
  - journey 5–9 s, flat groove within ~3 dB
  - turn 1–3 s
  - quiet 1–1.5 s
  - connection 3–7 s
  - title+loop 2–4 s
  - Sound drops 8–30 dB for ~1 s before a chapter turn.
- Link types for cuts: next-step, match-position, shape morph, iris (2–4 frames), scale-in/out (5–20×), pov, cause-effect, time-cut, callback.
- Frame checklist (FRAME.md, every style):
  - One constant. Colour means one thing. The medium shows at phone size.
  - The idea is acted out, not labelled. Something is happening (idle life).
  - Text lives in the world, ≥50 px at 1080 wide.
  - Scale varies, with at least one extreme close-up. A recurring thread across frames.
  - Phone-safe on 9:16: x 60–940, y 250–1500. Anything that matters is ≥~100 px.
- Banned defaults (read as generic AI video): a centred title on a gradient, everything fading in, labels or frame borders in corners, glows on UI chrome, generic particle bursts, a logo sting as the only ending.
- Audio:
  - The synth has pluck, pad, drone, bass, sub, noiseHit, sweep, riser, chime and blip, with `to='m'|'s'` buses.
  - Loudness stage: RMS-normalise to −17 dBFS, then a look-ahead limiter at −1 dBFS. Export runs `loudnorm I=-14:TP=-1.5:LRA=11` (−14 LUFS).
  - The pad sets a section's p90. Balance by removing energy.
  - Payoff recipe: a ~0.4 s chord stab plus a sub, then a flat chord.
  - Silence needs a hard stop.
  - "You can't hear the score": measure it.
- Voice-over: the voice is the clock. Beats start ~0.3 s after the previous line ends, at ≤3.5 words/s. Put the payoff hit in the pause before the line that names it. The score sits at `music` −12 to −14 dB, ducked under the voice. In narrated formats the music sits at −20 to −25 dB.
- User's own track: `beats.json` (spectral-flux onsets, tempo by autocorrelation with a 120 BPM prior, beats, downbeats, hits, loudest 100 ms, quiet drops). `onBeat(t)` snaps to the song's 8th grid. Put the turn on `BEATS.quiet` and the payoff on `BEATS.loudest`.
- Critique / review: `review.mjs` produces contact sheets every 0.25 s, the cut grid vs pixel diff, the morph grid, the story arc per act role (build, journey, peak, silence, gift, goodbye), the anchor, NARRATION words/s, TEXT (cut off, overlapping, under phone UI) and SOUND (loudest window, silence before it, LUFS). Also read `review/phone.jpg` (1 fps at 360 px). Write a per-shot PASS table in LOG.md. Trust the text check over your eye.
- Formats: 9:16, 1:1, 4:5 and 16:9 come from one piece via `LX/LY/UNIT/PORTRAIT/WIDE`. Never crop.
- Parallel agents: one `src/era-NN.js` per agent. Head, bridges, score and kit stay with the lead.

**Visual styles / presets** (`styles/<name>/STYLE.md` + `kit.js` + `sample.png` 540×960 + `demo/`; the STYLE hook contract is `paper, backdrop, window, blob, hero, heroColor, heroPts, post, ones`)
- **cut-paper** (on 2s; proven on a 60 s history with 15 worlds and 13 morphs)
  - Look: torn-edge paper shapes, soft drop shadows, paper grain, crayon in fills. Patterns: stripes, dots, gingham, wood grain. Full-bleed colour worlds and characters with faces.
  - Palette (`PAL`): ink `#2a1d18`, paper `#fbf6ea`, cream `#f3ead6`, navy `#26315f`, wood `#c08048`, mustard `#d9a441`, yellow `#f6cf55`, teal `#3f9f9a`, mint `#a9d9c6`, pink `#f3a3bf`, sky `#cfe2ee`, purple `#8c7ad8`, blue `#4c6fb5`, green `#5aa05a`, skin tones, charcoal. **Orange `#ec7a4f` is reserved for the spark hero.** Morphs happen on cream `#efe5cf`.
  - Medium: `cut(points, fill, {pat, crayon, grain, shadow, tear, sy, sb})`. The morph window is a torn hole with a paper rim.
  - Checklist: a character with a face, acting. A full-bleed world. ≥1 pattern per frame. 3+ details of background life. Hand-lettered paper tags (`yearTag`, `capStrip`). The spark's ray count tells time.
  - Don't fade props with `globalAlpha`. Don't blend two wall colours (mud).
- **crosshatch** (on 2s; proven on several Claude Code explainers)
  - Look: a sketchy ink line that boils, crosshatch and coloured-pencil shading clipped inside shapes, stipple, paper grain.
  - Day palette: ink `#3a2417`, paper `#f4ecd9`, cream `#efe5cf`, wood `#d6a466`, yellow `#f0c55a`, green `#5f9c5c`, red `#d4382c`, sky `#9cc4d6`, rose `#d98b8b`.
  - Night palette: navy `#0c0d1c` / `#15173a`, periwinkle `#c8d0f0`, cyan `#52d6c4`, magenta `#e0368f`, glow green `#5de37a`.
  - **Terracotta `#d97757` is the hero** (an ink dot with an asterisk). Red pencil dashes `rgba(212,56,44,0.92)` mean a plan.
  - Shading uses a density function (light from the top-left).
  - Checklist: every fill is textured, the line boils, tool-call pills must be true, dark and paper worlds differ, world-anchored textures. Dark close-ups need ~1.2× zoom. Iris (`irisHole`) into the dark world.
- **riso** (on 2s; a 6 s frame-matched study plus the demo)
  - Look: a three-ink risograph. "Nothing is painted, everything is printed": no black ink and no white ink.
  - Paper `#f2ece3` (241.5, 235.5, 226.5), std ~1.2.
  - Inks: teal (54,137,171) as the registered key plate, fluorescent pink (220,68,160), yellow (238,222,30). Overprints: coral = pink+yellow, orange = pink 0.55 + yellow 1, green = teal+yellow, ink-blue/violet = teal+pink (the hero), olive-black = all three (never 0,0,0).
  - Model: `paper × Π(1 − coverage × (1 − ink/paper))`.
  - Screen angles: teal 15°, pink 75°, yellow 45°. Tone has 20 levels. Dot radius = `cell·√(tone/π)`; above 50% the solid gets paper holes.
  - Pitch: fine 7 px, world 10.8 px, field 17.5 px.
  - Misregistration: pink (+4,−3), yellow (−3,+4), ±0.3 px jitter over `B%3`. Wear: ~0.6% of pixels drop a plate.
  - Line: rough ~0.15 for a brush, 0.45–0.55 for a dry-brush rim.
  - Vignette circle grows r 172→252→293→308→310, shrinks 291→244→153. Iris r 410 → 650 → full.
  - Cost: ~70–100 ms per full-frame layer.
  - Don't: black or white ink, RGB gradients, shadows, blurs, `ctx.filter`, or a screen that moves independently of the picture.
- **sketchbook** (on 2s; a 15 s explainer at 30fps / 112.5 BPM)
  - Look: graphite plus one accent on a page. The page is the world (dot grid, spiral binding, smudges, coffee ring).
  - Palette (`SK`): paper `#f2ead8`, ink `#2a2420`, graphite `#6f6a63` (light `#9a948b`), **accent terracotta `#d97757` (shade `#b85c3f`) for the hero only**, highlighter `#f7d64a` (one word or one glowing object), red marker `#e0483a` (once per scene), green `#4f9d5d` (a check). Props: pencil `#f1bf2c`, wood `#ecc995`, eraser `#ef9aa6`, tape `#efe2b4`, card `#fffdf6`.
  - Lines: two pens (`gline` ink with a second disagreeing pass, `gpencil` graphite in two loose passes). Colour sits off the line (`gfill`). Shading is hatching. Colour is a scribble.
  - Order: pencilled, then inked, then coloured. A pencil prop follows the line.
  - Lettering: hand fonts (`"Ink Free", "Segoe Print", "Bradley Hand", "Comic Sans MS", "Chalkboard SE", cursive`), ~20 characters per line, 2 lines max, 80 px, y≈1330–1420, one highlighted word.
  - Grid at 30fps / 112.5 BPM: beat = 16 frames, 8th = 8, 16th = 4.
- **math** (manim-style; on 1s; two 16:9 60fps explainers)
  - Palette (`MC`): bg `#0E0E10`, white `#FFFFFF`, grey `#BBBBBB` / `#888888` / `#444444`, blueD `#29ABCA` (plane lines only, at 14–42% alpha), red `#FC6255`, green `#83C167`, yellow `#F7D96F`, blue `#58C4DD`, teal `#5CD0B3`, gold `#F0AC5F`, purple `#9A72AC`, maroon `#C55F73`, pink `#D147BD`, orange `#FF862F`, yellowP `#FFFF00` (Flash only), pi hero `#2E86AB` / `#1C5A75`.
  - Fills are the stroke colour at 14–35% alpha. Captions sit on a black rectangle at 75%.
  - Type: Cambria-first serif stack and a Consolas mono stack, with TeX conventions. Sizes: formula 90–110 px, second line 60–70, labels 40–52, ticks 28–32, captions 50, nothing under 28.
  - Easing: manim `smooth` (sigmoid, inflection 10) and `thereBack`. Never linear.
  - Run times: Write 0.7–1.0 s, ShowCreation 0.5–1.0, Transform 0.8–1.0, FadeIn 0.3–0.5, Flash 0.4–0.5. Lag ratio ~1.2–1.4 across glyphs and 0.5 across siblings.
  - Camera stays still. One idea per frame. Readouts come from the same tracker as the figure.
  - No grain, wobble, boil, shadows or textures.
- **pixel** (on 2s; a fixed-stage history of AI video)
  - Look: drawn at a true low resolution, then upscaled nearest-neighbour. Resolutions: 54×96 (20 px), 72×128 (15), 90×160 (12), 135×240 (8), 180×320 (6), 270×480 (4). Keep ≥2× steps between eras. "Resolution tells time".
  - PAL16: ink `#14101e`, night `#232a4e`, blue `#2f5fa8`, sky `#5fb4e6`, ice `#a8f0f0`, white `#f4f0e6`, grey `#8a8ca0`, slate `#4a4e66`, green `#2e8a4a`, lime `#8ad04a`, yellow `#f6d64a`, orange `#f08a32` (the hero), red `#d83a3a`, pink `#f07aa8`, purple `#6a3a8a`, brown `#7a4a2a`.
  - HANDHELD: `#0f2a14`, `#306a2e`, `#8aac2a`, `#c4d870`.
  - 5×7 bitmap font `FONT5`. 4×4 Bayer dither instead of gradients. Era fx: pal, posterize, noise, blocks, flicker, blur. Screen fx: scan, lcd, vignette, rim.
  - Whole-pixel moves only. Things blink rather than fade. No camera zoom: cut to a finer resolution instead.
- **isometric** (on 1s with spring settles; demo only, made with new-style.md)
  - Look: 2:1 dimetric. Projection: x→(u, u/2), y→(−u, u/2), z→(0, −1.2247u). Edges slope 0.5 (26.57°).
  - Palette: paper/face `#ffffff` (97% of the frame), edge `#a4a4ac`, inner `#e0e0e4`, one accent `#232327` per frame, text `#5c5c64` / `#9a9aa2`.
  - Dark variant: ground `#101014`, edge `#8e8e9a`, inner `#34343c`, accent `#f4f4f6`, text `#b4b4be`.
  - Lines: constant 2.0 px hairlines at 1080 (width divided by zoom). Slabs 2–5% thick with r ≈ 5–10%. The figure fills ~75–80% of the frame width.
  - Motion: springs (a slide uses k55 / damp 0.72). Keys rise in a diagonal wave `(i+j)*0.028` s apart. Camera push ≤1.05.
  - Type: sans captions at 46 px. Mono labels skewed into faces.
  - No shadows, gradients, grain or colour.
- **custom**: new-style.md measures the references:
  - palette (`refs.mjs`, `--accent`, `--points`)
  - line weight relative to the drawing
  - fill and texture, geometry
  - motion (1s or 2s, stepping through 12 frames)
  - cuts (`shotlog.py`), camera, composition
  - Then it matches 1–2 frames with `compare.mjs` (10% proportion grid, "compare proportions, not pixels"), gets one check-in, and saves `styles/<name>/`. Test runs: woodblock prints, neon signs.

**Reusable scripts** (`plugins/animate/skills/animate/tools/`)
- `build.mjs`: assembles the single-file `index.html` and enforces no-URLs/fonts.
- `tile.mjs`: a frame grid with safe zones and the determinism check.
- `still.mjs`: one or more frames to PNG.
- `storyboard.mjs`: renders `TIMELINE.board`.
- `export.mjs`: frames → WAV + stems → MP4, with `--formats`, `--blur N`, `--only-audio`, `--share`, and `.srt` captions.
- `review.mjs`: the measured QA (above).
- `textcheck.mjs`: traces fillText/strokeText to the screen to find text that is clipped, overlapping, or under the UI.
- `beats.mjs`: a dependency-free beat map. `voice.mjs` + `voice_words.py`: script lines → voice.wav + per-word times (faster-whisper; `--scratch` uses OS TTS).
- `capture.mjs`: Playwright screenshots (`--selector`, `--full`, `--dark`, `--hide`).
- `compare.mjs`: reference vs frame with a 10% grid and palettes.
- `gallery.mjs`: the style sample gallery.
- `framehash.mjs`: a pixel-identity regression check.
- `gpu.mjs`: GPU flags.
- `measure/refs.mjs`: palette, trim and accent measurement. `measure/shotlog.py`: cuts, stepping on 2s, flicker, per-second loudness, onsets and brightness.
- Templates: `templates/piece/` (an 8 s cut-paper morph), `templates/beat-cut/` (6 s hard cuts with a 16th rush), `templates/style/kit.js` (a blank STYLE).
- Example: `examples/history-of-ai/` (60 s, 13 morphs).

**Verdict**
- Bring in:
  - The whole methodology layer: the intake questions, then the 3 cheap check-ins (story beat table → 2–4 style frames → storyboard panels) before any animation.
  - FORMATS.md (engine × stage × clock), the STORY.md beat-type table with dB and second ranges, and the FRAME.md checklist with phone-safe numbers.
  - The banned-defaults list.
  - The measured `review` concept: cut grid, dead beats, story arc by act role, a text-collision check from traced draw calls, loudest-hit-after-silence, and LUFS.
  - The 24fps/120 BPM grid arithmetic, the four SPRING presets (closed-form, so any `seek(t)` engine can use them), and the shape-morph bridge recipe.
- Port the style system as engine-agnostic "look packs" (palette hex + medium rules + motion habits + frame checklist). The 7 STYLE.md files are the richest preset library of the five repos. The kit code is canvas-2D specific; keep the hook contract (`paper/backdrop/window/blob/hero/post/ones`) as the interface.
- Reuse directly: `beats.mjs`, `textcheck.mjs`, `framehash.mjs`, `compare.mjs`, `refs.mjs` and `shotlog.py`, as engine-agnostic tools that only need a `renderFrame(t)` page or an MP4.
- Adapt: the single-file and no-URL rules (too strict for Remotion and HyperFrames; keep them for the canvas target only).

## LottieFiles/motion-design-skill

**Repo / license**
- https://github.com/LottieFiles/motion-design-skill. MIT, (c) 2025 LottieFiles. Frontmatter: `license: MIT`, author LottieFiles, v1.0.0.
- What it is: universal, implementation-agnostic motion design principles ("think like motion directors"). There is no code, only Markdown.

**Skills & install**
- One skill, `motion-design`, at `skills/motion-design/SKILL.md` (<500 lines). Sub-docs: `director/` (8 files), `patterns/` (4), `reference/` (4).
- Install: `npx skills add LottieFiles/motion-design-skill` (works with 40+ agents via skills.sh).
- Trigger (paraphrased): creating animations, transitions, micro-interactions, loading/success/error states, page transitions, scroll or progress effects, brand motion identity, multi-element choreography. Works with CSS, Framer Motion, GSAP, Lottie, springs, or anything else.

**Engine & dependencies**
- None. The rules work with any engine.

**Key rules & numbers**
- 8-step checklist: emotional target → personality → primary property → duration → easing family (enter = decelerate, exit = accelerate) → hero → secondary and ambient layers → 1/3 rules.
- Three Pillars: Emotional Intent, Visual Narrative (Setup 20–30%, Action 30–40%, Resolution 30–40%), Motion Craft.
- Three layers: primary 100%, secondary 30–50% amplitude offset 50–100 ms with a different easing, ambient 10–20%.
- Personality archetypes (pick one per project, 90%+):
  - Playful: 150–300 ms, ease-out-back, overshoot 10–20%.
  - Premium: 350–600 ms, `cubic-bezier(0.4,0,0.2,1)`, 0% overshoot.
  - Corporate: 200–400 ms, `cubic-bezier(0.2,0,0,1)`, 0–3% overshoot.
  - Energetic: 100–250 ms, ease-out-expo, overshoot 15–30%.
  - Defaults: Corporate for UI, Playful for illustration.
  - Duration palette (quick/standard/slow): Playful 150/250/400, Premium 350/500/800, Corporate 200/300/450, Energetic 100/180/300.
  - Entrance per archetype: Playful bounces up from below; Premium is a slow fade plus scale 98%→100%; Corporate slides right with opacity; Energetic snaps from the edge with overshoot.
- Brand motion identity: one signature easing for 80% of animations, a 3-duration palette, and one entrance pattern.
- Durations by element:
  - tooltip 80–120 ms, button/toggle 120–180, icon 150–250, card 200–350
  - modal 300–400, page 400–600, dramatic reveal 600–1200, ambient 2000–20000
- Duration scales with distance: 50 px 0.8×, 100 px 1.0×, 200 px 1.3×, 300 px 1.5×, 400 px 1.6×, full screen 1.8–2.0×.
- Exit = 65–75% of the entrance (entrances 30–50% longer).
- Latency limits: hover <100 ms, press <150, release 200–300, error shake 300–400 (2–3 oscillations, ±10–15 px, 0 overshoot), long press 500–800, drag start <50.
- Cubic-beziers:
  - MD3 Standard (0.2,0,0,1), MD3 Emphasized (0.05,0.7,0.1,1), MD3 Accelerate (0.3,0,1,1), MD3 Decelerate (0,0,0,1)
  - Apple HIG (0.25,0.1,0.25,1), Apple Spring stiffness 300 / damping 20
  - Snappy (0.2,0,0,1), Gentle float (0.4,0,0.2,1)
  - Bounce settle (0.175,0.885,0.32,1.275), Elastic snap (0.68,−0.55,0.265,1.55)
- Material scaling: rigid 1.2× / 0%, elastic 0.8× / 15–25%, fluid 1.5× / 5%, paper 1.0× / 3–5%, gas 2.0× / 0%, glass 0.9× / 0%.
- Springs (stiffness / damping): very stiff 400+ / 25–30, standard 250–350 / 18–24, bouncy 150–250 / 10–15, very bouncy 100–200 / 5–10, gentle 100–150 / 20–25.
- Overshoot budget: success 5–10%, error 0%, feedback 2–5%, celebration 15–25%, premium 0%.
- Weight classes: heavy 300–500 ms / 0%, medium 200–350 / 3–5%, light 80–200 / 5–15%.
- Disney 12, UI-adapted:
  1. Squash ~[1.2,0.8], stretch ~[0.85,1.15]. Impact 2–4 frames (30–65 ms), recovery 4–8 frames (65–130 ms). Preserve volume. Skip for premium.
  2. Anticipation: 100–200 ms at 10–20% of the action, opposite direction (button scales down 3%, card shifts 5–10 px). Skip under 150 ms.
  3. Staging: dim non-hero elements to 40–60%, optional 2–4 px blur. The hero enters 100–200 ms after supporting elements. One primary action per beat.
  4. Straight-ahead (particles, generative) vs pose-to-pose (UI).
  5. Follow-through: child delay 50–150 ms, trailing stops offset 100–200 ms, lower stiffness to trail more.
  6. Slow in/out: never linear for spatial motion. Linear is only for rotation, progress and timers.
  7. Arcs: a 10–20 px perpendicular midpoint offset (5 px corporate, 20 px+ playful).
  8. Secondary action: 30–50% amplitude, 50–100 ms later.
  9. Timing: heavy 400–800 ms, light 100–250, sad 600+, happy 200–400, urgent 100–200.
  10. Exaggeration: Playful 15–25%, Energetic 20–30%, Corporate 0–5%, Premium 0%. Scale overshoot 10–30%, rotation ±5–15°.
  11. Solid drawing. 12. Appeal.
- Choreography:
  - Lead with the hero. Use one spatial origin.
  - Counter-motion at 20–30% speed (shadow 10–20%, ambient 15–25%).
  - 1/3 rule for distance (no unbroken move over 1/3 of the screen) and for elements (≤1/3 of elements active at once).
  - 100–200 ms of stillness after resolution.
  - Shared trigger: everything starts within 50 ms.
  - Depth by speed: foreground 1.0×, midground 0.5×, background 0.2×.
- Stagger: micro 20–40 ms (<200 total), standard 50–100 (<400), dramatic 100–200 (<600), wave 30–60 (<500). **The total stays under 500 ms.** Vary the start, not the curve.
- Recipes:
  - Button press: 0.97 at 50 ms → [1.04, 0.96] at 100 ms → spring 1.02 → 1.0 over 200 ms.
  - Card entrance: from 20 px below, a 10 px X arc, ease-out-cubic, the shadow 50 ms later, content 100 ms later, other cards dim to 80%.
  - Dashboard load: skeleton 100 ms → hero 250 ms at a 100 ms delay → cards staggered 50 ms, 200 ms each.
  - Modal: dim 200 ms → scale 95→100% over 300 ms at 50 ms → content 200 ms → close button 150 ms.
- Emotion map:
  - Joy: ease-out-back, 200–400 ms. Calm: sine, 500–1000. Urgency: ease-out, 100–200.
  - Sadness: cubic in-out, 600–1200. Surprise: expo, 150–300. Elegance: (0.4,0,0.2,1), 400–700.
  - Tenderness: 600–1000. Curiosity: 300–500.
  - Path language: angular = tense, curved = friendly, spiral = whimsical, diagonal = purposeful.
- Platform modifiers: desktop 1.0×, tablet 0.9×, mobile 0.8× (stagger −30%, no parallax), watch 0.6×, TV 1.3×.
- Accessibility: `prefers-reduced-motion` alternatives (a slide becomes an opacity fade; a bounce becomes instant or ease-out). Animations over 5 s must be pausable.
- Quality checklist, CRITICAL tier: linear spatial motion, opacity-only state changes, the 1/3 rule, a missing primary layer, stagger >500 ms, layout-property animation. Others: <20 animated elements per viewport, elements >40 px for motion and >100 px for detail, "fine on the 100th viewing".
- Troubleshooting:
  - Robotic → add easing and arcs.
  - Cheap/flat → add secondary and ambient layers plus 3–10% overshoot.
  - Too distracting → apply the 1/3 rule.
  - Personality mistakes: Playful overshoot >25% looks broken.

**Visual styles / presets**
- No visual styles. The "presets" are the 4 motion personalities above plus the 10-emotion map and the color-psychology pairings (blue = trust, smooth; green = success, upward; red = alert, sharp shake; orange = bouncy diagonal; purple = slow, elegant; yellow = quick pulses; teal = clean, snappy).

**Reusable scripts**
- None.

**Verdict**
- Bring it in as the **UI and micro-motion timing reference**. The personality archetype table, the duration-by-element and distance-scaling tables, the cubic-bezier set, the material table, the Disney-12 numbers and the stagger budget (<500 ms) are all engine-agnostic and map directly to CSS, GSAP eases or Remotion `Easing.bezier`.
- Add a "motion personality" selector that sets signature easing, duration palette and overshoot for a whole piece.
- Caveat: it is UI-scale (ms) guidance. For film-length pieces (cth9191, howseen) the beat grid rules dominate. Treat the stagger <500 ms and 1/3 rules as UI-only.

## 199-biotechnologies/motion-dev-animations-skill

**Repo / license**
- https://github.com/199-biotechnologies/motion-dev-animations-skill. MIT, (c) 2025 199 Biotechnologies (Boris Djordjevic).
- Skill v3.0.0, for Motion.dev v11+ (the Framer Motion successor).
- Extra meta docs (process notes, not runtime content): `RESEARCH_SYNTHESIS.md`, `ACTIVATION_TEST.md`, `DEPLOYMENT_STATUS.md`, `VALIDATION_V3.md`, `SKILL.md.backup`, `CONTRIBUTING.md`.

**Skills & install**
- One skill, `motion-dev-animations`, at the repo-root `SKILL.md`. `allowed-tools: Read, Write, Edit, Bash, Glob, Grep`.
- Install: `git clone ... ~/.claude/skills/motion-dev-animations`, or as a git submodule in `.claude/skills/`.
- Trigger (paraphrased): the user asks for animation, motion, scroll or parallax effects, hero animations, gestures, drag, spring physics, whileHover/whileInView, micro-interactions, or page or layout transitions in React 19+, Next 15+, Svelte 5+ or Astro 4+.
- Explicit NOT-for: CSS-only work, static sites, Vue (use `motion-v`), and complex SVG/Canvas ("GSAP better suited").

**Engine & dependencies**
- `npm install motion` (`motion/react` import; Vue uses `motion-v`). Python `jsonschema` for the validator.
- Real-time UI animation, not frame-seekable video.

**Key rules & numbers**
- Workflow: Clarify (framework, type, goal, constraints, trigger) → Plan → Implement (setup, core, refine, a11y, optimize) → Verify.
- Verify targets: ≥60fps in DevTools, CLS = 0, `prefers-reduced-motion`, keyboard support, bundle <50 KB.
- Decision tree:
  - Entrance: `initial {opacity:0, y:20}` → `animate {opacity:1, y:0}`, 0.6–0.8 s, `ease: [0.22, 1, 0.36, 1]`, stagger 0.1–0.2 s.
  - Gesture: `whileHover {scale:1.05}` and `whileTap {scale:0.95}`, spring stiffness 300–400 / damping 20, no duration.
  - Scroll: `whileInView` with `viewport {once:true, amount:0.3}`, or `useScroll` + `useTransform`.
  - Layout: the `layout` prop (FLIP) and `layoutId`.
- GPU-only: transform, opacity and filter. Never width, height, left or top.
- Default physics: stiffness 300–400, damping 20, mass 1. Durations 200–400 ms for "simplicity". Prefer spring over tween.
- Spring presets (`reference/spring-physics.md`):
  - Gentle (default): 300 / 20 / mass 1
  - Snappy: 500 / 25 / 0.8
  - Bouncy: 400 / 12 / 1
  - Slow & Smooth: 100 / 30 / 2
  - Critically damped: 300 / 50 / 1
  - Button hover 400/20. Modal 200/25/mass 1.5 with scale 0.9→1. Drag release 300/15 with `dragElastic 0.2`.
- Parameter scales: stiffness 100 gentle / 300 default / 500 snappy / 1000 rigid. Damping 10 very bouncy / 20 default / 30 minimal / 50 none. Mass 0.5 / 1 / 2 / 5.
- Fixed-duration tweens instead of springs when the motion must be "timed with audio".
- Hover card: `y:-8`, `boxShadow "0 20px 40px rgba(0,0,0,0.12)"`, spring 300/20.
- Magnetic button: `useSpring(x, {stiffness:300, damping:20})`, pull 0.3–0.4× of the cursor offset, `whileTap 0.92–0.95`.
- Parallax: far 0.1–0.3×, mid 0.4–0.6×, near 0.7–0.9×, text reverse −0.2 to −0.5×.
- "Apple/Jon Ive principles": purposeful, smooth, accessible, performant, elegant, consistent.

**Visual styles / presets**
- None visual. Spring presets only (above).

**Reusable scripts**
- `scripts/validate_motion_config.py`: validates a JSON animation config against `schema/motion-config.schema.json` (type ∈ entrance/gesture/scroll/layout, a `motion.<tag>` component, props initial/animate/exit/transition...). `--all examples/`.
- `templates/component-library.tsx`: FadeUp, ScrollReveal, HoverCard, MagneticButton, StaggeredList, ScaleButton, Accordion, Modal, LoadingSpinner, ToggleSwitch.
- `templates/nextjs-page.tsx`: hero + features + testimonials.
- `examples/*.md`: hero-fade-up, scroll-reveal, card-hover, magnetic-button, parallax-layers, plus `example-config.json`.

**Verdict**
- Low value for a video "motion-studio". It targets live web UI and is not seekable; howseen says such libraries "can't be seeked, so frames drift".
- Take: the spring preset table (convertible to closed-form springs), the entrance ease `[0.22,1,0.36,1]`, and the parallax speed ratios, as an optional "web UI export" appendix.
- The progressive-disclosure and decision-tree structure of SKILL.md is a decent authoring pattern.
- Skip: the validator and schema, and the meta docs.

## buildwithhanif/claude-animation-skill

**Repo / license**
- https://github.com/buildwithhanif/claude-animation-skill. MIT, (c) 2026 Hanif (@hanifproduktif).
- Marketplace `claude-animation-skill` v1.0.0. Plugin `claude-animation` at `plugins/claude-animation/.claude-plugin/plugin.json`.
- What it is: hand-drawn 2D animation as code, rendered with node canvas + ffmpeg. No browser, GPU or API keys.
- `references/prior-art.md` credits ideas (not code) from alesha-pro/tools `hand-drawn-canvas-animation` (MIT), IshaanKalra2103/creative-skills (MIT), Ali0092/Sketchy (MIT) and misbahsy/claude-horizon-animation (no licence, all rights reserved; ideas only).

**Skills & install**
- One skill, `claude-animation`, at `plugins/claude-animation/skills/claude-animation/SKILL.md`.
- Install: `claude plugin marketplace add buildwithhanif/claude-animation-skill`, then `claude plugin install claude-animation@claude-animation-skill`, then `npm install` in the skill dir.
- Trigger (paraphrased): "animate this story", hand-drawn/storybook/line-drawing animation, JS animation, kids' story or science explainers. Also Indonesian triggers ("bikin animasi", "animasi semut").
- Not for UI micro-interactions, slide decks or talking-head editing.

**Engine & dependencies**
- Node 20+, `@napi-rs/canvas` ^0.1.65 (the only npm dependency), ffmpeg/ffprobe.
- A film is a pure function `frame(ctx, t, i, S)` with a `setup()` that bakes static layers once. Uses `run({name, W, H, fps, dur, setup, frame})`.
- CLI:
  - `node film.mjs render`: staged encode that never overwrites a good file, plus a `render.json` sidecar.
  - `node film.mjs sheet 0,1.2,3.5`
  - `node film.mjs strip 5.2 12`: 12 consecutive frames.
  - `node film.mjs verify`: the same frame rendered in and out of order must be identical.
- `exposure(t, [{at, on:2}, {at, hold:true}], fps)`: ones, twos and holds. The camera stays on raw `t`.
- Libraries:
  - `core.mjs`: easings `eOut eIn eIO eBack eElastic eBounce eExpo popS`, `ss` windows, `hash rng noise1`, `catmull pathOf ik`, `hatch fibre grainOver burst speedLines`.
  - `pen.mjs`: brush, pencil, ring, box, wash, text; stable named seeds; opt-in boil.
  - `textures.mjs`, `nature.mjs`, `colony.mjs`, `lowpoly.mjs`, `fx.mjs`.
  - Rigs: ant, bean, bug, chibi, critter.

**Key rules & numbers**
- 8 hard rules:
  1. Beats before code (the beat sheet).
  2. Every surface gets base → texture → edge.
  3. Characters are rigs with anatomy. The origin is the ground point and there is no offset parameter.
  4. Boil is a decision, not a default: editorial holds still; brush-watercolour boils at 10 fps.
  5. Stable seeds from names (`pen.begin("ant/body")`), never from the frame index.
  6. Look at pixels every pass: sheet, strip, verify, and a master contact sheet.
  7. Sound comes from the picture's timeline, ~0.03 s before each contact. No continuous pencil-scratch bed.
  8. Show the world, not a slide: layered sets with inhabitants.
- Loop: brief → style bible + beat sheet → film.mjs → sheet → fix → strip → verify → render → cues.json → sound.mjs → master contact sheet → deliver.
- Beat sheet columns: # | start | dur | the viewer notices | action → end state | camera | exposure | sound cue (t). Rules:
  - The key beat sits mid-shot.
  - A cut must add information.
  - State the camera for every row.
  - Feeling is shown as behaviour ("antenna droops, body sinks 6 px").
  - Exposure per action.
  - The style bible is pasted verbatim each session (paraphrasing causes drift).
- Timing at 24fps:
  - Shots 0.8–2.7 s.
  - A pop changes in 1–2 frames (0.04–0.07 s), then holds.
  - Pop overshoot: `eBack` s≈1.8–2.2 over 0.3–0.4 s.
  - Burst lines appear the frame after contact and are gone in ~0.3 s.
  - Zoom-out transition: 0.55 s `eIO`, the subject shrinks to ~15%.
  - Tilt: ~220 px over 0.3 s.
  - Growth: 0.7–2 s per segment.
  - Montage sky flips every 0.33 s.
- Principles:
  - **Snap, then hold.** Ease the settle, not the change.
  - Anticipation.
  - Overlap: antennae arrive 2–3 frames after the body.
  - One thing moves at a time. Stagger groups 0.05–0.14 s.
  - Loops are never in phase (`i*1.1`).
  - Holds need life: breathing ±2%, a blink every ~3.3 s.
- Exposure: acting on twos; fast moves and camera-tracked things on ones; holds for reads.
- Camera: locked, a slow push (+5–10%), a pan (±30 px at ≥105% scale), a tilt, or a zoom-out. Overlays stay out of the camera transform. Transitions only when meaningful: zoom-out = "the world is bigger", iris = the end, whip = "meanwhile".
- Game feel:
  - `timeWarp` hit-stop: 2–3 frames (0.083 s), 0.125 for a big hit, 0.3 for the finisher.
  - Squash on landing 1.35→1 over 0.18 s. Stretch in the air 0.8. Anticipation 1.22 for ~2 frames.
  - Dash: 0.72 stretch + 0.12 lean.
  - Every hit = 5 things on one frame (flash capped at ~0.6, sparks, ring, comic word or number, shake) plus a thump+crack.
  - World zoom ~1.3.
- Detail bible:
  - Line weight by depth: hero 2.6–3.4 px `#1E1612`; mid 1.6–2.4; background 1–1.4 px at 40–60%; guides 1.2–2 px `#5E80CC`, dashed.
  - Eyes have two highlights ("one = dead eye").
  - Far limbs are lighter and thinner. A contact shadow ellipse at ~20%.
  - Character scale: close-up ~45% of frame width, working shot 15–25%, world shot 5–9%.
  - Burst lines: 7–14 strokes.
- Audio:
  - `sound.mjs` synthesizes pop, tick, thump, crack, whoosh, whip, riser, scratch, sparkle, drip, boing, buzz, splash, click, step, fall and chime.
  - Two-pass loudnorm to −16 LUFS / −1.5 dBTP, with a tanh soft-clip.
  - Pitch varies 0.9–1.3. One step per ~0.1 s of walking.
  - Bed: under narration ≈ −22 dB; with no narration the bed is ~0.5 and SFX 0.3–0.6. `--bed-at 2.0` starts the bed late, on the first cut.
  - `chiptune.mjs` sections are placed on absolute times after `tw.real()`.
- Traps (#1–13):
  - A ground offset gave stilt legs. Two-bone IK crossed the knees. Rotate about the contact point.
  - Smoothing short polygons makes blobs. Multiply washes go muddy on dark.
  - Cached previews mislead. zsh `$var:l`. ffmpeg without drawtext. CSP blocks.
  - **State carried between frames breaks seeking.** Loud SFX clip. **Frame 0 is empty** when everything pops in: open mid-action.
- Speed: the 32 s 1920×1080 film renders in ~27 s.

**Visual styles / presets** (`references/styles.md`, one per film)
1. **Textured editorial** (storybook science)
   - Paper `#F3EEDD` + grain. Diagonal light bands: 40°, 78 px wide every 250 px, `#EEDDB4` at 55%, drifting 14 px/s ("never leave them out of a sky").
   - Film finish: grain tiles, ±2.5% flicker, vignette .18.
   - Ink `#1E1612`, 2.6–3.4 px, round joins. No boil. Acting on twos.
   - Blue construction guides `#5E80CC`.
   - Palette: cream, melon red `#D02A3B`, leaf greens `#5EAA4E` / `#94D46C`, soil `#8C5E3D` / `#9A6A45`, night navy `#1C2458`, sun orange `#EFA43A`, yellow `#F5CF3A`. 1080×1080, 24 fps.
   - Materials:
     - Sun: gradient `#F6C35A→#EFA43A`, fibre strokes at −60°, 12 rays `#D9A035`; heat rays `#E4553A`.
     - Night: `#1C2458` with a −20° hatch in `#2A3470`. Lavender band `#6E6FA8`.
     - Soil: −32° hatch at 7 px plus strata.
     - Chitin: radial `#A2653F→#5A301D→#26130B`, −60° form hatch, specular streak at 70% white, rim light, setae.
     - Fruit cells: 17 px; 40% get a highlight.
     - Vine `#4E9E47`.
2. **Brush ink + watercolour**
   - `fibrePaper()`. Tapered brush strokes w 4–6 that **boil at 10 fps**. Blooming multiply washes with pooled edges and granulation. Self-writing lettering.
   - Bean cast. Dark chapters use a multiply radial with one light source.
   - Palette: cream, ink `#2A2420`, one accent red `#D0312D`, soft washes.
3. **Line doodle**: black line on cream, one red accent, uniform 5 px strokes drawn on by length, fills fade in after. "Reads as made quickly".
4. **3D extruded type around live action**
   - Glyphs on a cylinder, width = cos(angle). Extrusion as 1 px layers. Front and back halves around a person matte.
   - Vertical radius ≈11% of horizontal. Spin ~0.34 rad/s. Hold ~2 s. 6-sample temporal supersampling.
5. **Faceted low-poly poster** (ambient loops)
   - `facetMass` lit triangles, cells 50–75 px, jitter ~0.22.
   - Layer fades: far .55, mid .3, mesas .18. Only the character is outlined.
   - Every motion is periodic in the loop length.
   - `RAMPS` (shadow→lit): canyon `#2A0F2E #5A1840 #9C2A4A #D8452F #F2702A #FF9A3C`; dusk `#2B1B45 #4B2A63 #7A3A78 #B14E7A #E07A6E #F7B18A`; mesa `#3A1A2A #6B2A3A #A8434A #D46A4A #EE9A5E #F9C88A`; forest `#0F2A2A #18423A #24604A #3C8A5A #6BB06A #A8D48A`; ice `#1E2A4A #2E4A7A #4A76A8 #7AA8D0 #B8D8EC #EEF6FA`; water `#1A2450 #2A3C78 #3E5E9C #5E86BC #9CB8DA #DCE8F4`; plus balloon and cloud.
- Matching a new reference: a swatch sheet (paper, ink at 3 weights, 3 layers per material, one pose) next to reference crops. Write the numbers as a new preset.

**Reusable scripts** (`plugins/claude-animation/skills/claude-animation/`)
- `lib/film.mjs`: the render/sheet/strip/verify harness plus `exposure()`.
- `scripts/sound.mjs`: synthesized SFX on cues.json + bed + loudnorm + mux.
- `scripts/music.mjs`: a Karplus-Strong ukulele bed (C–G–Am–F, pentatonic bell, shaker, kick), with `--bpm`, `--quiet a-b`, `--end`.
- `scripts/chiptune.mjs`: pulse lead, triangle bass and noise drums, with `--sections "level:0-13.8,..."`.
- `scripts/ambient.mjs`: pads (Dmaj9 → Bm7 → Gmaj7 → A6sus), bells and wind. `--bar 7.5` loops.
- `scripts/rig-sheet.mjs`: the pose test sheet.
- `templates/film-template.mjs` and `templates/beat-sheet.md`.
- `lib/fx.mjs` (hit-stop, shake, particles, comic words), `lib/lowpoly.mjs`, and the rigs.
- Examples: `examples/{ant-colony, claude-balloon, claude-game, money-quest}/film.mjs` + `make.sh`.

**Verdict**
- Bring in:
  - The **beat-sheet template** (end state, camera, exposure and cue per row; style bible pasted verbatim).
  - The detail bible (base → texture → edge, line weight by depth, character checklist).
  - `exposure()` (ones/twos/holds with the camera on ones), "snap then hold", and the game-feel numbers (hit-stop frames, squash values, "5 things per hit").
  - The `sheet/strip/verify` QA trio, which maps directly to any seek(t) engine.
  - The synthesized-SFX-on-the-picture-timeline approach (cue = contact − 0.03 s).
- Add its 5 style presets (textured editorial, brush-watercolour, line doodle, 3D type ring, low-poly with RAMPS) to the look-pack library next to cth9191's 7.
- The node-canvas engine is a fourth backend; keep it optional. The rigs are niche.

## howseen-ai/claude-motion-design

**Repo / license**
- https://github.com/howseen-ai/claude-motion-design. MIT, (c) 2026 Howseen AI (Raphaël Aubry).
- Third-party media (Mixkit, Pexels, Unsplash, OFL Geist) is downloaded by `fetch_assets.py` and not redistributed. The Howseen mark belongs to Howseen.

**Skills & install**
- One skill, `motion-design`, at `skill/motion-design/SKILL.md`. Install: `cp -r skill/motion-design ~/.claude/skills/`.
- Deps: `pip install playwright imageio-ffmpeg numpy pillow && python -m playwright install chromium`.
- Invoke with `/motion-design` or by asking for a video.
- Trigger (paraphrased): motion design, promo or launch films, showreels, "remake this video", a video from a prompt, changing a video's music or SFX, preparing memes.
- The SKILL.md is heavily personalised (Raphaël, Howseen, `~/Desktop/Howseen AI/...` paths, a library INDEX.md that is not in the repo).

**Engine & dependencies**
- One HTML file with `window.seek = async (t) => {...}` as a pure function of time. No CSS transitions, timers or state between frames. `window.ready = true` after fonts and images load.
- Playwright screenshots, then ffmpeg. Python 3 with numpy.
- Capture hygiene: wait for `document.fonts.ready`, pause `document.getAnimations()`, kill CSS transitions, and wait **2 rAF after every seek**. `WEBGL=1` adds SwiftShader/ANGLE flags (headless WebGL renders black otherwise).
- Deterministic Chromium flags: `--deterministic-mode --run-all-compositor-stages-before-draw --disable-threaded-animation --disable-checker-imaging --font-render-hinting=none --force-color-profile=srgb`. Mac GPU: `--use-angle=metal`.
- Seeking third-party libraries:
  - GSAP: `tl.pause(); tl.totalTime(t+0.001,true); tl.totalTime(t,true)`
  - WAAPI/CSS: `getAnimations().forEach(a=>{a.pause(); a.currentTime=t*1000})`
  - Lottie: `goToAndStop(t*1000)`
  - anime.js: `autoplay:false` + `seek(ms)`
  - Theatre.js: `sheet.sequence.position=t`
  - Never use real-time-only libs (Spline, Unicorn, live framer-motion).
- Other routes, only if asked: HyperFrames (`npx skills add heygen-com/hyperframes`, HTML+GSAP) and Remotion (`npx skills add remotion-dev/skills`).
- Remake engine `scripts/remake/core.js`: a pure function of frame F at 24 fps on a 1920×1080 stage. `SHOT({id,f0,f1,render(lf,F)})` returns HTML. Easing set `E` (lin, Q, C, Quart...).

**Key rules & numbers**
- Flow: inputs (AskUserQuestion) → `BEATMAP.md` (every scene on a beat, the **music drop on the key visual moment**, nothing still for >1 s) → 4 stills → draft → full render → pops scan → audio → mux.
- Director's brief before any code: duration, master and deliverable formats, a one-line promise, audience, a **named reference style** ("Linear launch", "Apple bumper", never "premium modern"), timed states, 6 beats + a layer list + a sound plan, then STOP for OK. Film folder: `brand/` + `facts.md` (every number sourced; no facts.md means no numbers on screen).
- Springs:
  - Closed form `step(tau, f=2.6, z=.7)`. A value with many targets = a sum of one spring per change.
  - Presets (k/d): snappy UI 320/30, containers/camera 170/26, heavy type/logos 120/24, playful mascots 180/12.
  - Damping ratio **≥0.72**, a tiny overshoot, never cartoon bounce.
- Easings: `io` (cubic in-out), `out`, `in`, `o5`, `expo`. Linear is never used. LinkedIn loops: `cubic-bezier(.6,0,.2,1)` and `cubic-bezier(.2,.8,.2,1)`.
- Camera: keys `[t, zoom, x, y]`, **zoom interpolated in log space**, never zoom in and out back-to-back. Beat punches +0.012 per beat and +0.03 per bar after the drop, with exponential decay.
- Text: masked rise (translateY 105% inside overflow:hidden), word stagger 55 ms with a small rotation. Accent words get a moving `background-clip:text` gradient.
- Floods: a circle from the source that must clear the farthest corner (hypot ×1.05) in ~0.3–0.35 s, then contracts into the next object. Shared elements carry every handoff.
- Critic lessons:
  - Never key settles in 3-frame steps.
  - Exits geometric ×1.5.
  - **No frozen frame except the final hold.**
  - The next shot enters already moving in the exit's direction.
- Anti-"AI motion" rules:
  - ONE accent colour. **One thing moves at a time.**
  - One shape system, transformations not cuts.
  - Banned: rainbow gradients, particles, glowing chrome, emoji, lorem ipsum, gratuitous 3D flips.
  - Phone-size type. On 9:16, text stays inside the centre 1080×1080.
  - Silent "one sentence" test: a muted viewer should summarise it in one sentence.
- Render:
  - `draft`: 30 fps, 960×540, crf 23, always before the master.
  - `full`: 60 fps, N subframes (6–8 for fast moves; 4 ghosts) over SHUTTER 0.5 (180°), blended with `tmix`, **never across a hard cut** (`CUTS` list).
  - Adaptive subframes: still → 1, ≤20 px/frame → 4, above → `ceil(px/5)` up to 64.
  - Targeted blur only on 1–3 slam moves, never on text. Supersample 2× (`device_scale_factor=2`) for sharp text.
  - Final encode: `scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p`, libx264 crf 16, AAC 256k, `+faststart`.
  - Films over 25 s render in 3 parallel chunks. Budget ~1–1.5 min of wall time per film-second at 8 subframes.
- Cut seams: cut at peak velocity. Direction and speed match across the cut. Zoom keeps the sign of d(scale)/dt. Seam blur ≈10 px for text, 18–20 px full frame.
- QA:
  - `pops`: frame-diff spikes >3× neighbours, plus a one-frame flash detector.
  - `loop`: position (last vs frame 0) AND velocity. seek(0) vs seek(T), T−1f, T−1.75f. Cycles must be integer `cyc(t,n)`.
  - Poster in frame 0 via `overlay enable='eq(n,0)'`.
- Audio:
  - Find the drop by band energy (per-bar low/full band, then 20–50 ms windows); never trust an auto grid.
  - Song start = `drop_in_song − drop_in_film`.
  - Each SFX goes at its measured peak (argmax |s|), gain 0.04–0.3. Keystrokes follow the typing rhythm.
  - Two-pass loudnorm to **−14 LUFS** (TP −1.3 in launch20). Music ducked ~9 dB under VO.
  - Music cue intensity = 0.45·onset + 0.25·contrast + 0.20·rms + 0.10·bass. Reveals may shift ≤0.15 s (small entrances ≤0.10 s) to snap onto a cue.
  - BPM moods (Leo's framework): 60–80 regal, 90–110 smooth, 115–123 elite, >125 hype.
  - Measured tracks: mixkit-207 120 BPM drop 31.97 s; Cat Walk 130 BPM drop 14.769 s; Head Bang 74 BPM drop 12.96 s; others.
  - Synth fallback: click = a short decaying sine, pop = a rising sine, thump = a falling sine, whoosh = windowed noise.
- Captions: 1–3 words pop or 3–7 karaoke, ≥0.7 s on screen, ≤17 chars/s, no 1–3 frame gaps.
- Critique loop (§8):
  - Make sheets: contact `fps=2,scale=270,tile=6x5`; strip `tile=12x1` around fast moves; phone `fps=1,scale=360,tile=5x3`; a loop check.
  - **Score 1–10** on: the hook in the first 2 s, readability at 360 px, motion quality, variety (something new every 2–4 s), composition, brand/data accuracy, and sound sync.
  - List the 3 worst problems with timestamps. Fix, re-render only the affected seconds, re-score until every score is 8+.
  - Fix only shots ≤7; don't touch shots at 9+.
  - **Judge ≠ builder**: a separate read-only critic sub-agent, defaulting to reject. A fresh agent restates the message from the frames alone.
- Honesty: zero fabrication on screen. Illustrative data is labelled "Example data". Captions stay true. Capture the real product UI, never invent screens. No em/en dashes in copy.
- Formats: 9:16, 1:1, 16:9 and 4:5 from one timeline via a layout function, never cropped. LinkedIn is 4:5 at 1080×1350. Safe margins 110 px (16:9) / 80 px (9:16).
- Product film mode:
  - The story is a chain where each step produces what the next uses: one camera, no hard cuts, steps of 2–7 s, everything readable for ≥1.5 s.
  - Rebuild screens from a `ui-tokens` file sampled from screenshots.
  - Muted-first.
  - A 30–40-rule motion bible. 5 competing concepts. 7 critics over ≥3 rounds.

**Visual styles / presets**
- The Howseen look: warm off-white `#f5f5f2` / `#f7f7f5` or ink `#0b0b0c`; Howseen sky `#38bdf8`, ink `#0f172a`, lime `#cdf24f`, orange `#ff6a2a`, violet `#a78bfa`. Fonts: Geist, Archivo variable (wdth 62–125 squeeze), Instrument Serif.
- Named effect implementations, referenced but not in the repo except the example: liquid glass (canvas displacement), goo (`ctx.filter='url(#goo)'`), 6-blade iris, variable-font squeeze, 3D cube, equalizer, blob mask, 21st.dev Animated Beam / Border Beam ported to seek(t), dotted grid, drifting blobs, sheen sweep, sparkles.
- Logo reveal: scaleY 0.014→1 ("eye opening"), with a solid line overlay for the first 12%.
- Prompt library:
  - One-shot viral (Livera): "15-second ... showreel ... go all out".
  - One-shot branded: "1920x1080, 30fps, one self-contained index.html ... window.seek(t). Do not render the MP4 yet".
  - UI morph: one shape through 8–12 UI states at ~120 BPM, exact loop.
  - Launch reveal.
  - LinkedIn loops: 5–9 s, one "A becomes B".

**Reusable scripts** (`skill/motion-design/scripts/`)
- `render_template.py`: probe, beats, draft, full (subframes + tmix), pops, loop; `WEBGL=1`.
- `audio_template.py`: song offset to land the drop, SFX by peak, fade, −14 LUFS.
- `analyze_song.py`: BPM by onset autocorrelation plus a 1 s full/low-band energy profile.
- `mixkit_sfx_search.py`: scrapes Mixkit SFX ids and titles by tag. `svgl_logos.py`: colour SVG logos from the svgl.app API.
- `mcp21_client.py`: a minimal 21st.dev MCP client (an API key in `~/.config/21st.key`).
- `remake/`:
  - `remake_analyze.py`: extracts frames and audio, detects cuts by mean-abs-diff, makes contact sheets.
  - `core.js` + `index.html`: the seek(F) SHOT engine.
  - `remake_stub.py`: placeholders for groups G1–G4.
  - `remake_render.py`: stills, compare (ref|ours), full.
  - `remake_sync.py`: encode, split (original | copy), stacked.
  - `remake_qa.py`: ref|ours per second, seams, and an old-brand colour scan.
  - `BRIEF_TEMPLATE.md`: acceptance bar ≤1–2% position error, 0 frames off.
- `examples/howseen-launch/`: `film.html`, `render.py`, `audio.py` and `fetch_assets.py` (24 s, 60 fps).

**Verdict**
- This is the closest match to the target architecture. Make its **`window.seek(t)` contract plus capture hygiene** (2 rAF, fonts.ready, paused animations, deterministic Chromium flags) the core of the HTML/canvas backend.
- Take its **library seek adapters** (GSAP totalTime double-set, WAAPI, Lottie, anime.js, Theatre) as the bridge to HyperFrames/GSAP. Its Remotion/HyperFrames pointers confirm both as optional routes.
- Port:
  - `render_template.py` modes (draft → full with 180° shutter subframes, adaptive subframes, no blur across cuts, pops/flash, loop position+velocity, BT.709 TV-range encode).
  - Drop-by-energy music alignment and SFX-at-measured-peak.
  - The 1–10 critique rubric with a separate judge agent and the ≥8 bar.
  - The anti-AI-motion bans, log-space camera zoom, the corner-clearing flood, the masked word rise (55 ms), and cut-seam rules.
- Generalise: strip the Howseen/Raphaël-specific paths, track IDs, meme workflow and brand palette; keep them only as an example look.
- Remake mode is a strong optional sub-workflow. Keep its "never reuse REF music/voice/people" honesty rules.


---

## Barty-Bart/motion-graphics

### Repo / license
- URL: https://github.com/Barty-Bart/motion-graphics. "Free video-editing skills for Claude Code. Each skill does one job." Six skills under `skills/`.
- MIT (c) 2026 Bart. Geist + Geist Mono fonts (bundled in `skills/motion-broll/engine/fonts/`, base64-inlined at build) under SIL OFL 1.1 (`OFL-Geist.txt`). Icon paths adapted from Lucide (ISC). Bundled SFX (`skills/sound-effects/sfx/`) CC0 1.0, per-file rows in `LICENSES.md`. Sound-pass method credited to Vox (@Voxyz_ai).
- No `.claude-plugin/`, CLAUDE.md or AGENTS.md. Each skill has `SKILL.md` + `README.md`. The README pushes a paid Skool community.

### Skills & install
- Install all: `npx skills add Barty-Bart/motion-graphics` (pick skills), or copy a folder from `skills/` into `.claude/skills/` (or `~/.claude/skills/`).
- `skills/motion-broll/SKILL.md`, run as `/motion-broll`. Trigger: talking-head video (plus transcript) and a request for motion graphics, B-roll, animated cutaways or overlays. Output: one-shape morphing clips timed to spoken words.
- `skills/object-separation/SKILL.md`. Trigger: separate, isolate, cut out or rotoscope a person, product or hand in a video. Runs SAM 2.1 locally.
- `skills/explainer-default/SKILL.md`, run as `/explainer-default`. Trigger: product demo, launch video, feature walkthrough, "how it works" for an app/SaaS/tool. 45–90 s.
- `skills/explainer-engaging/SKILL.md`. Trigger: engaging, story-driven, one-take explainer or loopable product animation. 10–30 s.
- `skills/explainer-high-energy/SKILL.md`. Trigger: hype reel, teaser, launch sting, showreel-style promo. 12–20 s.
- `skills/sound-effects/SKILL.md`. Trigger: add sound effects, sound design or music to a motion-graphics video (HyperFrames, Remotion, GSAP, Claude Motion, motion-broll), or "my AI video sounds like cheap beeps".

### Engine & dependencies
- **Explainers (all 3):** one self-contained HTML file, `window.VIDEO={w,h,duration}` + `window.seek(t)` as a pure function of time. The renderer `render.mjs` is pasted inline in each SKILL.md: Node 18+, `npm i playwright`, `npx playwright install chromium`, ffmpeg on PATH. Audio comes from `window.buildAudio(ctx)` on an `OfflineAudioContext` (synthesised with oscillators and seeded noise, or a user track via `fetch`+`decodeAudioData`).
- **motion-broll:** shared engine `engine/motion.js` (`window.M`), `base.css`, `build.py` (fragment to self-contained HTML), `render.js`, `beats.js`. Node + Playwright installed into `./motion/node_modules` by `scripts/setup.sh`. Python 3 + numpy. ffmpeg with `prores_ks` for alpha. Optional `faster-whisper` for word timestamps.
- **object-separation:** Python 3.10+, ffmpeg. venv `.object-separation` with torch, transformers, opencv-python-headless, pillow, numpy. Models `facebook/sam2.1-hiera-large` (898 MB, NVIDIA 12 GB+), `-base-plus` (323 MB, smaller NVIDIA or Apple Silicon), `-tiny` (156 MB, CPU, about 5 s/frame, under 2 GB RAM).
- **sound-effects:** Python 3.10+, ffmpeg. venv `.sound-effects` with librosa, soundfile, numpy, scipy, matplotlib.

### Key rules & numbers: the three explainer energy levels compared
All three share the same page contract, helpers, render script, brief step and no-invention rules. They differ only in the description, structure, rules, palette, sound and final subframe count.

| Dimension | explainer-default | explainer-engaging | explainer-high-energy |
|---|---|---|---|
| Pitch | "calm homepage demo", restraint | "one-take visual story" | "hits like a showreel" |
| Default / range | 60 s / 45–90 s | 12 s seamless loop / 10–30 s (longer means more stations, not slower ones) | 15 s (128 BPM, 8 bars) / 12–20 s |
| Structure | Open 0–5 s (`Introducing` dissolves into brand gradient), problem ~5 s, 3–5 feature chapters of 8–15 s, optional proof, optional integrations, closer, 3 s end card | Hero element travels across 3–6 workflow "stations" on one canvas about 3× the frame; launch, reveal, dive back to the loop seam | 6–8 scenes of 1.5–3 s on a 120–140 BPM grid: spark open, brand slam, kinetic triplet, signature visual, product micro-moment, proof, liquid/morph bridge, end card (2 s hold) |
| Length budget | 45 s: 2–3 features at ~9 s; 60 s: 3–4 at ~10 s; 90 s: 4–5 at ~12 s | n/a | "6 strong ones beat 8 weak ones" |
| Transitions | No hard cuts. Camera moves, or a 0.3–0.4 s blur-dissolve between per-scene camera layers | Camera never cuts | "Transitions are objects": flood, growing bar, dot into background, word through camera. Hard cut only on a downbeat, at most twice |
| Easing / springs | `ease` (easeInOutCubic) over 0.6–1.2 s, or springs with `z` ≥ 0.95. "Nothing bounces" | Camera follow uses a critically damped spring at `w`≈6. Hero follows real parabola physics | Overshoot `z`≈0.6–0.7 on impacts, then settle. Big changes on beats, type on 1/8 or 1/16 notes |
| Camera | Push into a title line until it spans ~75% of frame width, ride the caret, pull back | Target = blend(hero + 0.15 s velocity lead, station anchor). Anchor weight 0.7 in an interaction, 0.15 in falls, 0.85 on the payoff. Hero 50–70 px on screen at 1080p, kept in the middle half of the frame. Reveal at ~0.3× with `rotateX` 15–25°, ~1 s hold, hero ≥24 px with a halo | Slow tilt or orbit during the signature visual. 3D-tilted UI card with two ghost cards behind |
| Type | Brand font, else Inter/Geist. Title lines ~28 px at 1080p, regular weight, grown by the camera rather than font size. Tight tracking on large text | SF-like (Inter or Geist). Only station labels carry text | Heavy grotesk (Inter Tight 900 / Archivo Black) for slams, italic serif (Instrument Serif) for the human line, mono (JetBrains/Geist Mono) for HUD |
| Pacing | Title holds ~2 s after landing. Typing at ~25 chars/s. 0.5 s pause after each result | Contacts on beats. Payoff hold 0.4–0.6 s | A new idea every half-second. Kinetic words 2 beats each (3 for a handwritten word) |
| Sound | 100–110 BPM gentle bed (soft piano/pluck, light percussion after the open, a lift into the closer). Key ticks, soft clicks, step ticks, soft whoosh on big moves, end chime | 110–120 BPM minimal groove (soft kick, clicky hats, muted pluck bass). The hero's contacts are the instrument: pitched tick/marimba rising through the story, slider ticks speeding up, notification pops, whoosh up on launch, down on dive | 128 BPM punchy: kick every beat, clap on 2 and 4, sub following scene roots, filtered riser into the slam and end card, impact (low boom + noise) per flood, blips per typed word, band-passed whoosh per carried transition, ring-out at the end |
| Banned | Busy backgrounds behind UI, more than 1 accent, bouncy easing, emoji, big drop shadows, glassmorphism everywhere, invented metrics/testimonials | Cuts, fades to black, explanatory text overlays, more than 1 hero, stations that do not react, floaty physics | Stock-template looks, glows on everything, emoji, more than 3 colours per scene (excluding black and white), text unreadable at a glance, any scene without motion |
| Final render | `node render.mjs demo.html demo.mp4 60 4 8` | `... 60 8 8` | `... 60 8 8` |

- **Default extras:** "one thing at a time" (at most 1 line of text plus 1 UI element; text and UI almost never share the frame). Real UI rebuilt as clean vector: soft shadows, 1 px borders. macOS arrow cursor on gentle curves, arriving a beat before the click, press dip and soft ripple, hover states. Highlight box sweeps left to right behind one key phrase. Closer uses a rotating highlighted word (`Do all your [prospecting / research / outreach] in Product.`). Integrations: 8–12 tiles at depth (near ones larger and blurred, far ones small and sharp, with parallax). Proof only with real numbers, counted up.
- **Engaging physics:** stations come from a mechanic table (toggle, slider, notification stack, keyboard, list, chart, chat, deploy button). Hops are parabolas solved to land on the beat, with one gravity for the whole video. Impact squash 1.25×0.8 for ~60 ms, flight stretch up to 1.15×0.9. Launch arc in slow motion: pick the apex, then warp time, slowest at the apex (5–10×), e.g. speed `1 − 0.9·sin(πu)^0.6`. Stations reset in reverse during the reveal hold. The empty slot keeps a dim outline. Seam: `seek(duration)` equals `seek(0)`, and the audio tail is folded back onto the start. Layout zig-zags, side-on gravity, notification cards staggered by more than their width. Labels with wit (`Slider · Reached 100`, `Gravity · Something is falling`).
- **High-energy extras:** HUD on every scene: corner brackets, `SCENE 02 / 07` top right, category label bottom left (`KINETIC TYPE`/`PRODUCT`/`DATA`), running timecode with a red dot, 12–14 px at ~50% opacity. Texture: radial vignette on every flat bg, subtle grain from pre-generated seeded tiles that cycle, real motion blur. Signature visual chosen by idea: building blocks get a 3D cube ripple, data/AI gets a particle ring burst, flexibility gets a liquid blob.
- **Shared page contract:** no CSS transitions, animations or `setTimeout`, and no carried state. Seeded `rng` (mulberry32-style), never `Math.random`. History-dependent values (camera lag, sims) baked once at load at 1/240 s and interpolated. Loops use `t % duration`. `?render` gives an exact `w×h` stage with no controls. Embed fonts as base64 woff2 (variable `wght@100..900` for weight morphs). Transparent scene layers over one stage bg. `white-space:nowrap` on absolute text. Avoid big CSS `blur()`: pre-draw glows on canvas.
- **Shared helpers:** `spring(t,w=14,z=0.82)` closed-form (w 8 slow, 14 normal, 22 snappy). `track(v0,[[t,v,w,z]])` sums one spring per change. `kf` eased keyframes for camera. `ease` = easeInOutCubic. `seg`, `lerp`, `clamp`, `rng`. Typing = `full.slice(0,n(t))`. Count-up = `lerp(a,b,ease(seg()))`.
- **Shared QA loop:** (1) stills contact sheet, one time per beat-sheet row, 3 per row (`--stills`), fix and recheck. (2) Draft `30 1 4` (30 fps, no blur, 4 workers) sent to the user for notes. (3) Final at 60 fps, warning that it takes 20–60 min. (4) Deliver HTML + MP4s + beat sheet + placeholders + one alternative direction. Beat sheet goes as a comment at the top of the script.
- **Shared truth rules:** use the URL's real wording. Never invent customer counts, revenue, ratings, testimonials or offers. Example data inside the UI is OK. Logos only if supplied; otherwise the name in the brand font or neutral tiles. CTA only from a given URL/offer.
- **Shared audio:** the preview plays a buffer rendered once offline. Final is loudnorm `I=-16:TP=-1.5:LRA=11`, AAC 192k, plus `_silent.mp4`.
- **motion-broll rules:** one shape never cuts, morphing w/h/radius/colour while content swaps with a short blur. Cursor drives every change. Density: Light 2–4 clips/min, Medium 4–7 (default), Heavy. Full-frame cutaway 3–10 s, never in the first second of the hook or on personal/emotional lines, at least ~2 s of face between cutaways. Panel clips (`bg:null`) can run 15 s+. One change per spoken beat, about 0.4–1.2 s apart. SRT word estimates are ±0.2 s, so put key changes on a cue's first or last word. Plan table (`# | In–Out | line | what shape does on which words | Treatment | Why`) needs user approval before code. Camera `cam` 1.2–1.6 for cards, 1.8–2.2 for pills. Spring presets `[ω,ζ]`: MORPH [15,0.84], FAST [27,0.86], SLOW [12.5,0.9], SOFT [10,0.95], CAM [7.5,1], INSTANT [∞,1]. `M.vis` defaults din 0.07, lin 0.26, lout 0.12, blur 12. Cursor press = spring [45,1] down at click−0.07, [22,0.72] up at click+0.035, scale 1−0.13·press. Shape press 1−0.035·press. Intro spring S(t−intro,13,0.78), scale 0.55→1. Interaction vocabulary: pill+click, progress, check/toast, status island, card drag, slider rubber-band, toggle, tabs, chart+tooltip, search/filter, file drag-drop, terminal typing, side-by-side, chapter card. Gotchas: no `will-change` on camera-scaled nodes, `mix-blend-mode:difference` must sit on its own layer, `M.FAST` for items under a highlight, keep the cursor in frame at every zoom.
- **sound-effects rules:** "Claude can't hear", so measure everything and never say "it sounds good". **Never synthesise music or SFX in code** (this conflicts with the explainers and with AbubakrChan v2). Bundled CC0 library first (103 bundled, 40 Mixkit runtime entries, 7-sound default kit: whoosh, click, pop, riser, impact, tick, plus typing downloaded from Mixkit #1392 at runtime). Cue type to category: movement/scene_cut→whoosh (2 frames early, −4 dB), appear→pop, click→click, typing→typing (looped to `dur`, −8 dB), build_up→riser (ends on the next hit, −6 dB), reveal→impact (loudest), success→pop, error_or_tech→glitch, hover_or_small_ui→tick (very quiet), bed→ambience. Small UI cues −6 dB. One sound per cue, with varied takes. Beat grid: `librosa.beat.beat_track`, then low-pass <120 Hz and compare kicks; shift the grid by the median offset if over 30 ms (off-beat lock). Land hard cuts/reveals on beats by retiming, or by searching the music start offset (5 ms steps) and reporting per-cut error in ms. Mix priority VO > SFX > music. Music −12 dB under SFX, ducked 8–12 dB under VO. Target −16 LUFS integrated, true peak below −4 dBFS, measured on the **exported MP4** (iterative gain/limiter, up to 10 passes, ±0.5 LU) plus a mono check. Proof: before/after frames + waveform per cue, and the 5 riskiest timestamps for a headphone check. Licence check per source every export (CC0 / Mixkit Free only; Mixkit never committed). `CREDITS.txt`, `SOUND.md`, `report.html` with swaps.
- **object-separation:** click points on the START frame at 960 px working width (smaller is not faster; SAM resizes to 1024). Label 1 = subject, 0 = exclude. 60-frame chunks seeded by the previous mask. Test ~20 frames first. Output a green-tinted preview (35% fill, glow, bright edge) + per-frame PNG masks. CFR required (`-vsync cfr -r 30`).

### Visual styles / presets
- **explainer-default "calm homepage demo":** canvas `#F7F7F8`, text `#111114`, secondary `#8A8A94`, UI surfaces white with `#E7E7EC` borders, accent `#2E6BFF`, highlight box = accent at 15–20%. Brand gradient white → pale accent → accent as slow diagonal "silk" bands drawn on canvas. Airy, Inter/Geist, soft shadows.
- **explainer-engaging "dark iOS one-take":** canvas `#0C0C0E`, dot grid `#1E1E22`, surfaces `#1C1C1F`/`#2C2C2E`, text `#F2F2F7`, secondary `#8E8E93`, accent `#0A84FF`, hero `#FFFFFF` (always the brightest thing). Light variant: canvas `#F2F2F4`, hero = accent. The faint dot grid moves with the camera so camera moves read.
- **explainer-high-energy "showreel/HUD":** ink `#0B0B10`, accent `#FF4F1A`, cream `#EDEBE4`, electric blue `#2F47FF`, white. Brand primary replaces the accent, secondary replaces the blue. Kinetic triplet treatments: dark on cream; accent on black with an outline-repeat pattern; white on electric blue inside viewfinder brackets with a `1920 × 1080` label; handwritten script word that draws on. Vignette, seeded grain, viewfinder HUD.
- **motion-broll default:** canvas `#E9E7E2` (warm gray), ink `#0B0B0B`, white components, one accent `#FF5A1F`. Panel clips on dark footage use `#F4F2EE`. Geist / Geist Mono, one icon set with one stroke weight. Banned: bouncy easing, particles, glows, gradients on UI chrome, mixed icon strokes, dead time, template looks, made-up data. Shape shadow `0 1px 2px rgba(20,18,14,.06), 0 10px 30px -8px rgba(20,18,14,.16)`. Cursor is a black arrow with a white 2.6 stroke.
- **object-separation preview:** BGR green `[20,255,57]`, edge `[220,255,200]`.

### Reusable scripts
- Explainer `render.mjs` (inline in each explainer SKILL.md): `node render.mjs page.html out.mp4 [fps=60] [subframes=4] [workers=4]`, or `--stills t1,t2` for a contact sheet. Probes `VIDEO`, opens pages at the exact size, force-loads every `document.fonts` and warns on fallback. Parallel workers each render a frame range to segments. Motion blur by subframes over a 180° shutter, then `tmix` + `select`. Concats segments. Renders `buildAudio` offline to PCM in-page and muxes with loudnorm −16. Respects `HTTPS_PROXY`.
- `skills/motion-broll/engine/motion.js`: `M.S` (under/critical/over-damped closed-form spring), `M.track` (with loop-period residue so t=period equals t=0), `M.ctrack` (colour), `M.step`, `M.vis`/`M.apply` (blur content swap), `M.path` (cursor with a human arc, 0.06·sin), `M.presses`, `M.crossTimes`, `M.icon`/`M.IC` (14 Lucide icons, normalised stroke), `M.setText`, `M.scene(cfg)` (one-shape runner: SH states, SEQ, layers with anchors, cursor, geom, extra; sets `window.seek`, `window.DURATION`, `?render` mode).
- `engine/build.py`: inlines fragment slots (`world`/`shape`/`over`) + base.css + fonts (base64) + cursor SVG + motion.js into dist HTML.
- `engine/render.js`: 4 subframes, offsets (k−1.5)/(FPS·8), `tmix` weights 1 1 1 1, NTSC rates handled. Alpha clips go to ProRes 4444 `yuva444p10le`, else x264 crf 14. Fails on page errors.
- `engine/beats.js`: contact sheet of stills at given times (4 cols, 640 px, alpha on black).
- `scripts/setup.sh` (deps + Playwright into `motion/`), `inspect_video.py` (ffprobe, 4×4 contact sheet, layout sections full/pip/black from a 96×54 gray analysis, PiP box change warning), `words.py` (SRT/VTT to char-proportional word times), `composite.py` (ffmpeg overlay of clips over source by plan.json, tpad hold last frame), `make_pages.py` (viewer.html + compare.html side-by-side/stacked/wipe, ProRes preview transcode). Templates `templates/compare.html`, `viewer.html`. Example set `examples/opus-aoe2/` (6 clips + plan.json).
- `skills/sound-effects/scripts/sound_pass.py`: the full measured sound pass (`--video --cues --music --manifest --out`, plus `--music-db -12`, `--use-case`, `--music-source/--music-license`, `--swaps`, `--seed 7`). Writes after.mp4, beatgrid.png, checks/, SOUND.md, CREDITS.txt. `scripts/report.py` writes the swap report.html that exports swaps.json. `sfx/manifest.json` has category_map, bundled, runtime, default_kit, alt_categories. OGG 48 kHz, peak −3 dBFS, max 4 s (risers 6 s).

### Verdict
- **Bring in as core:** the explainer page contract (`VIDEO` + pure `seek(t)` + `?render` + baked-history + seeded rng + `t % duration` loops + inline fonts + `buildAudio(ctx)`). It is the cleanest engine-agnostic HTML/canvas spec of the three repos. Also adopt `render.mjs` (parallel workers, subframe blur, stills sheet, font-load warning) as the default HTML renderer.
- **Adopt the three energy levels as presets** ("calm demo" / "one-take journey" / "showreel"), each a bundle of {length, structure, transition rule, spring z range, camera model, palette, type trio, BPM + sound recipe, banned list}. The comparison table above is close to a preset schema already.
- **Port `motion.js`** (springs with loop residue, vis swap, cursor path, presses, edge-split stretch) as the motion-primitive library. Map it 1:1 to Remotion (`spring()`/`interpolate`) and GSAP/HyperFrames (custom ease from `M.S`).
- **The motion-broll pipeline** (inspect, word timings, approval plan table, build, stills on key words, render with alpha, composite + compare pages) becomes the "overlay/B-roll" mode.
- **sound-effects becomes the audio stage** for all modes: the measured beat-grid check, cut-to-beat search, LUFS/TP on the exported file and the 5-timestamp handoff. Resolve the conflict explicitly: offer "synth score" (explainers) and "library SFX" (sound-effects) as options, and make the measurement mandatory for both. Standardise loudness (−16 LUFS here vs −14 in AbubakrChan legacy).
- Keep object-separation as an optional, separate utility, not core.

## charlie947/motion-graphics-skills

### Repo / license
- URL: https://github.com/charlie947/motion-graphics-skills. "Motion Graphics Skill Pack", 15 skills (README table lists 15 rows but says "Fourteen skills"; `.polish-metadata.json` says 13). By Charlie Hills (MarTech AI newsletter).
- MIT (c) 2026 Charlie Hills. No `.claude-plugin/`, CLAUDE.md or AGENTS.md in the repo. `brand-intake` *writes* a CLAUDE.md read-first block into the user's project.
- Also `prompts/` (5 paste-ready prompt files) and `validate-skills.sh`.
- Runs in Claude Code and Codex. Says "pick Opus 5.5 with `/model`". No API keys needed.

### Skills & install
- Install: `npx skills add charlie947/motion-graphics-skills`. Manual: copy `skills/*` into `~/.claude/skills/` or `.claude/skills/` (loop preserves existing). Claude Desktop: `zip -r brand-intake.skill brand-intake` and upload under Customise > Skills. Codex: copy into `.agents/skills/<name>/SKILL.md`. MP4 export: `npx skills add heygen-com/hyperframes`, then `npx hyperframes render`. Pair: `npx skills add emilkowalski/skills --skill apple-design`.
- All skills are description-triggered (no slash commands documented). Paths `skills/<name>/SKILL.md`:
  - `brand-intake`: "set up my brand", "brand intake", "build my motion design system", "write my MOTION.md", or brand frames dropped in chat. Run first.
  - `motion-brief-writer`: "brief this animation", "write me a motion brief", "make this move in my brand".
  - `reference-to-motion`: "make me something like this", "break down this reference", "use my website as the look", "turn this into a Motion prompt".
  - `motion-prompt-writer` (+ `CANON-FACTS.txt`, regex test assertions for its output): "write me a Motion prompt", "fill in the 8 parts".
  - `launch-video`: "launch video", "promo video for my product", "announce my course/cohort", "trailer".
  - `apple-launch-film`: "Apple-style launch", "Mac launch video", "notch animation", "Apple keynote".
  - `vox-explainer`: "Vox-style video", "explainer video about...", "why does X happen".
  - `animated-chart`: "animate my chart", "stat animation", "make my results move".
  - `milestone-reveal`: "milestone video", "celebrate 10k followers", "number reveal", "particle number".
  - `motion-effects` (+ `references/effects.md`): names any of 16 effects, "UI animation", "kinetic type", "animated dashboard".
  - `title-sequence-3d`: "3D intro", "cinematic opening", "title sequence".
  - `model-showdown`: "same prompt three AIs", "model showdown", side-by-side comparison.
  - `newsletter-promo`: "promo for my newsletter", "trailer for this edition", "teaser video".
  - `loop-cover`: "animated cover", "looping GIF cover", "animate my thumbnail".
  - `reel-export`: "make this a reel", "vertical version", "9:16 cut", "TikTok version".

### Engine & dependencies
- Engine-agnostic by design. The skills mostly emit **build briefs** (paste-ready prompts) that ask Claude to make one self-contained `index.html`/`effect.html` with `window.seek(seconds)`, autoplay normally, freeze under `?render`, no network, fonts embedded. `model-showdown` adds `window.__ready=true` and modulo-wrapped seek.
- Export: HyperFrames (preferred), or "ffmpeg plus Chrome" / any tool that steps `window.seek`. Always check which tools exist and ask before installing.
- `title-sequence-3d` uses Three.js from a pinned version + UnrealBloomPass. `reference-to-motion` and `motion-prompt-writer` target **Claude Motion** (a builder that renders and exports itself, so the prompt must contain no code, file names, seek functions or export steps).
- `loop-cover` and `reel-export` need ffmpeg/ffprobe + Python 3.

### Key rules & numbers
- **House rules (README):** (1) facts first, every name/date/number from an approved list; (2) brand from brand-intake or the user, ask if missing; (3) **banned defaults: typewriter text, glow, bounce, gradients on text, purple-to-blue backgrounds**; (4) **motion on twos** for hand-made feel (hold each pose 2 frames at 24 fps); (5) first 3 s carry the hook, cut an empty first frame; (6) check one mid-shot frame per shot before export (cut-off text, overlaps, wrong facts); (7) real assets only, logos never redrawn from memory.
- **brand-intake:** two question batches (4 then 3: name/line, audience, offer + real link, feeling chosen from calm/premium/playful/urgent/technical/warm/bold; hex/fonts/logo, 3–5 reference frames in `examples/`, one "never"). `brand.md` under 300 words. MOTION.md covers 7 items (hex + role, fonts + sizes, timing in/hold/out, frame rate/easing/handmade, texture, 5 nevers, one shot-by-shot example), with `ASK ME` where unsure. CLAUDE.md block, word for word: read MOTION.md first; every value comes from it; "The file sets the look, not the ambition. When I say go all out, go all out."; ask if not covered; self-check frames against MOTION.md before showing. Typed hex beats sampled hex (JPEG drift).
- **motion-brief-writer output:** WxH + seconds, four states start/change/hold/return (last frame equals first), fixed text marked, `window.seek` + reduced-motion showing the held frame, capture named frames and check, keep the earlier version, no installs/spending/publishing without asking. At most 5 questions. Keep results / targets / sample data apart, label "Illustrative data".
- **motion-prompt-writer 8 parts:** The bar ("if it would not survive in [the bar], it is not done"); Format (6 s default, seamless loop, music on/off); The one rule (one hero object fills **60–70%** of the frame, one change, then reset); Look (1–2 accents, hero word/number **≥120 px**, labels **never under 34 px**, **≤5 words** on screen); Motion (springs with a small settle, nothing linear, **hold the after state ≥1.2 s**, one thing alive but one focus); Never (grey placeholder bars, stock icons, emoji, clip art, dark/noisy bg on a light brand, small objects in empty space, other brands' logos); Before you finish (still **every 1 s**, judge as a design director, then again at **200 px wide**); The scene (2–3 sentences). Plus an Originality line. Sizes: 1080x960, 1080x1350, 1080x1920, 1920x1080.
- **reference-to-motion:** a MOVES ref (video) gives pace/change/type/colour-light/one idea in a 5-line breakdown; a LOOK ref (site/moodboard) gives hex + fonts + feel. Prompt under 300 words. First line "Make me a motion graphic."; then a look line (ease-out, no bouncing); one line per scene with a time range, NAME in caps and exact quoted words. Last line: still every 2 s, check and fix.
- **launch-video:** 30–45 s; 5 inputs (what's launching, one sentence split into 3–5 beats, real proof, CTA verbatim, brand + size 1920x1080/1080x1350/1080x1920). Default 7 beats/45 s: 0–4 hook words; 4–9 words over proof; 9–17 product working with a typed prompt; 17–22 quality tick; 22–32 how it works; 32–38 number counted up with source; 38–45 name + CTA. "Premium" = real brand colours, glass UI (frosted liquid-glass panels), prompt typed live (the only place typing belongs), real recent proof, no two beats share a layout. Build the first 10 s in 2–3 styles and pick one. Buyer check: knows what's launching by s4, CTA holds ≥3 s, readable on a phone muted. Export 16:9 + 4:5.
- **apple-launch-film:** 6–8 scenes ~2.5 s each, 1920x1080 30 fps. Notch at top centre grows into widgets, a full-screen gradient wallpaper per scene, one caption with the last word(s) tinted lighter, open on a handwritten "hello". Menu bar ≤5 items. "Springs, not tweens": width and height spring separately, open soft, close without overshoot. Motion computed from film start (reopen continues from the current state). Widgets add no claims (grey lines). Reduced-motion swaps springs for quick fades. System fonts (-apple-system, Helvetica Neue).
- **vox-explainer:** 30–60 s, 8–14 shots, one sentence each; shot 1 = the question; last shot ≤5 words. Every fact has a source before build; say "looks like" not "is"; "one reason" not "the reason". Review rules: **sound is not optional** (score in code: low bed, hit per shot, lift on the last line); cards/images not lines; logos fill their card; symmetric grids; voice on top; the opening promises what's coming with the first surprise within 5 s; "Stunning or it's not done". Motion **STEPPED on twos at 24 fps**, never smooth corporate easing, no typewriter.
- **animated-chart:** 8 s loop: ~2 s change, 4 s hold, 1.5 s return. Title/labels/axis never move. Frames 0,1,2,4,7 checked. Prompt 2 "make it look again": report only real problems, keep the earlier version. Prompt 3: MP4 + infinite GIF, show 3 frames.
- **milestone-reveal:** 12 s loop, default 1080x1350. ~3,200 points, ~2,700 on the number at 2.5 px near full opacity (number sampled from offscreen canvas text). Timing: 0–2 drift; 2–6.5 gather (long staggered gravity ease); 6.5–7.5 accent line draws; 7.5–8.5 label fades and rises ~12 px; 8.5–10.5 hold with shimmer; 10.5–12 return to the exact start. No bounce/overshoot/confetti/sparkle. Never round or add "+". Canvas `willReadFrequently: true` for identical pixels. Seam measured: 0 px diff between frames 0 and 12.
- **motion-effects clock:** 8 s; move 0.0–2.2 (cubic in/out; early 0–0.8, middle 0.8–1.4, late 1.4–2.2), hold 2.2–6.6 with something small alive, return 6.6–8.0, frame 8 equals frame 0 pixel for pixel. Hold mode stays on the finished frame from 6.6 (for VO). Check frames 0, 1, 2.2, 4.4, 6.6, 7.9, 8 (0/1/2.2 must all differ; 4.4 must read alone). Export 30 fps = 240 frames. Lessons: premium = one object changing shape (never a crossfade); leave a ghost of the start state; stagger by a beat; load fonts before `seek(0)`; scale the drawing, do not redraw; 8 s too slow for a Reel cut, use the ~1.4 s active move; seconds everywhere.
- **title-sequence-3d:** 8–15 s, a slow steady dolly forward and up, no shake/spins; title lands in the last third, lower left, bold condensed, key words in accent; seeded rain; subtle bloom never blown out; small labels "twice the size you think". GIF variant 9 s, <5 MB, 8 fps, 540 px.
- **model-showdown:** first try only, a failure stays in, same renderer/settings (30 fps). Reel = three 1080x360 panels at y 540/900/1260 on `#0B0B0F`. Headline y 360–520. Labels on dark rounded tiles, full model name + version.
- **newsletter-promo:** 15 s: 0–3 hook (question beats statement); 3–11 three proofs ~2.5 s each, slow push-in, 3–5 word labels; 11–15 name + "Read it free at [URL]" held.
- **loop-cover:** 896x640 (7:5), 180 frames at 20 fps (9 s), only the named element moves, one sine cycle or draw-on. Rotate so frame 1 is the finished picture (`((i+offset) mod 180)/20`). GIF palettegen 128 colours, `dither=none`. Targets: seam 0.0–0.3, excursion ~0.7–2.8, file 0.6–2.3 MB. Never measure motion at the halfway frame. ffmpeg `eq` needs `eval=frame`. Check at 240 px.
- **reel-export:** 1080x1920, safe zone y 360–1420, keep out of the right 120 px; 16:9 scaled is 608 tall, placed at y 660. H.264 high, crf 18, yuv420p, `color_range=tv`, bt709 tags, AAC (silent `anullsrc` if none), `+faststart`. ffprobe pass check (reject hevc / `color_range=pc`). Headline 2 lines max.
- **Critique loop (prompts/):** designer notes, one thing per note, say how it feels not how to fix it, point at a moment ("I wouldn't say it looks very premium", "This just isn't in my brand colours", "the text at the start undersells what's coming next", "you can't really hear the audio on top of the sound effects"). "Fix one thing only... keep the motion, the timing and the loop exactly." apple-design audit: "ranked list of everything that feels off, worst first". 21st.dev components as a "structural donor only", restyled to MOTION.md.
- **validate-skills.sh:** frontmatter, name equals folder, description ≤1024 chars, SKILL.md ≤500 lines; house style: no em dashes or semicolons in prose, no `/Users/` paths, no word "steal".

### Visual styles / presets
- **vox-explainer (Vox documentary):** red `#B8312A`, cream `#F1E6D0`, paper `#FBF7EE`, navy `#14213D`, yellow accent `#F2C230` (labelled defaults). Torn paper cards with small drop shadows, halftone dots, paper grain + fine film grain, colour fringing at frame **edges only**, soft vignette. Bold condensed sans as full blocks. Stepped motion on twos at 24 fps. Shot types: kinetic statement (3 lines on a torn strip), paper cards, before/after (date chip flips), label call-out (marker circle draws), counter, grid (one tile breaks the pattern).
- **apple-launch-film (Mac keynote):** thin macOS menu bar with the black notch at top centre growing into widgets; full-screen colour-gradient wallpaper per scene; caption tail tinted a lighter shade of the wallpaper; white script "hello"; -apple-system/Helvetica Neue; springs on width and height separately.
- **motion-prompt-writer "Apple-style default":** bg `#F5F5F7`, layered soft shadows, frosted glass with a bright 1 px edge, macOS/iOS squircles and widgets; system colours used sparingly: blue `#0A84FF`, green `#30D158`, orange `#FF9F0A`, red `#FF453A`, purple `#BF5AF2` (1–2 per piece); Inter/system-ui, tight tracking, heavy weights. "Apple keynote quality. Tactile, physical, precise, expensive."
- **launch-video (SaaS launch day):** clean premium, generous space, frosted liquid-glass product panels on soft shadows with slow push-ins, one sentence split across beats landing with "a short, confident move".
- **title-sequence-3d (cinematic neon):** default rainy night street, low-poly buildings, wet reflective ground, fine rain, logos as lit neon-sign planes with subtle UnrealBloom, white bold condensed title with accent key words, dark ground under the title.
- **milestone-reveal (night sky):** ~3,200 twinkling points into the number, thin accent underline, "premium product launch, not a party".
- **reel-export / model-showdown:** near-black `#0B0B0F` surround.
- **reference-to-motion fallback:** "neutral dark palette labelled Neutral default". **motion-effects:** colour roles ground/surface/ink/muted/accent/second accent mapped from MOTION.md. The 16 named effects: 01 Button→player, 02 Search→results, 03 Card→workspace, 04 Tabs→panels (leading edge first, stretch, speed lines), 05 Chart morph (bars slim to hairlines, line draws from ~0.84, tag at ~1.5), 06 Dashboard zoom (accent corner brackets, grow from the real tile rect), 07 Spring stack (per-card damping, top card least damped, 0.05/0.1 lag, settle ~1.8, overshoot curve inset), 08 Magnetic dock (bell-curve falloff), 09 Masked type (fill rises over 1.35 s), 10 Elastic type (locked baseline, middle peaks ~1.3, "wdth 100"→"wdth 62"), 11 Text→layout (shared headline halves), 12 Image reveal (7 slats, last gone ~1.7), 13 Perspective shift (one shared vanishing point), 14 Glass focus (lens text at 1.1× with chromatic copies, double rim), 15 Flowing paths (pulses at 0.25 s, 0.14 apart, ~1 s travel, 2nd wave ~3.6), 16 Particle logo (seeded scatter, grid inside the mark, flights over 1.1 s, "assembling"→"assembled" ~2.0).

### Reusable scripts
- `validate-skills.sh`: spec + house-style linter for SKILL.md, references and prompts (reusable for our own pack).
- No runtime scripts. Reusable **inline commands** inside SKILL.md: `model-showdown` ffmpeg 3-panel vertical stack with overlay.png + `anullsrc`; `reel-export` ffmpeg 16:9→9:16 with bt709/tv range + the ffprobe pass check; `loop-cover` GIF palettegen no-dither encode + Python seam/excursion measurer.
- `skills/motion-effects/references/effects.md`: 16 timed effect recipes (start/end/timing/premium detail/use-when). `prompts/effects.md`: one-paragraph build prompt per effect.
- `skills/motion-prompt-writer/CANON-FACTS.txt`: tab-separated regex assertions for evaluating the prompt-writer output.

### Verdict
- **Bring in:** the brand layer (`brand.md` + `MOTION.md` with `ASK ME`, plus the read-first CLAUDE.md block and the "look, not the ambition" line) as motion-studio's mandatory step 0. All presets then read colour roles from MOTION.md.
- **Adopt the 16 effects** as a recipe library on a shared 8 s clock (0–2.2 move / 2.2–6.6 hold / 6.6–8 return) with loop and hold modes and the 7-frame check (0, 1, 2.2, 4.4, 6.6, 7.9, 8). Each recipe is engine-neutral text, so implement each once on the `seek(t)` primitives and expose it in Remotion/GSAP.
- **Presets to import:** vox-explainer (palette, paper/halftone texture, stepped-on-twos), apple-launch-film (notch/widgets), Apple-style default, launch-video 7-beat sheet, milestone-reveal timing, title-sequence-3d (Three.js mode).
- **Delivery utilities:** reel-export (safe zones, bt709/tv, ffprobe gate), loop-cover (frame-1 rotation, seam/excursion metrics, no-dither GIF), model-showdown (fair-test harness). They are engine-independent post-steps.
- **Prompting assets:** the 8-part Claude Motion prompt schema and reference-to-motion's MOVES/LOOK split as the "brief" stage. Designer-note critique conventions (one note at a time, keep earlier version) as the review loop.
- **Gaps:** no renderer, no audio engine, no spring code. Pair it with Barty-Bart's render.mjs/motion.js and the sound-effects pass. Reconcile "motion on twos" (stepped) with spring-smooth presets as a per-preset `frameStep` setting.

## AbubakrChan/product-launch-motion

### Repo / license
- URL: https://github.com/AbubakrChan/product-launch-motion. Tagline "Paste your website URL. Get a product launch video." v2 at root; v1 kept in `legacy/`. Paid "made for you" upsell (launchvideos.app); `.github/FUNDING.yml`.
- MIT (c) 2026 Abubakr Chan for SKILL.md, references/, legacy/ and README prose. `NOTICE`: the sample films (`examples/*.webp`, v2.0.0 release, legacy reference film/still) belong to Cheerful and are **not** licensed for reuse. Brand marks are their owners'. Film credits: music "Swish Swed" by Arulo (Mixkit Free), Mixkit stock checked per item, DM Sans (OFL), synthesised SFX. GSAP "No Charge" licence caveat for v1. HyperFrames and FFmpeg have their own terms.
- No `.claude-plugin/`, CLAUDE.md or AGENTS.md.

### Skills & install
- **v2** `SKILL.md`, name `product-launch-motion`. Install `npx skills add AbubakrChan/product-launch-motion`; update with `npx skills update`. Briefly published as `motion-launch-video` on 13–14 Oct 2026; fix with `npx skills remove motion-launch-video`, then re-add. Usage: "Make a launch video for https://your-website.com". Description trigger: launch video, product film, motion design piece, UI motion reel, Dribbble-style UI animation, animated brand/logo sting rendered from HTML with cursor/morphing UI/springs/beat-synced music and SFX.
- **v1** `legacy/SKILL.md`, name `product-launch-motion-v1`. Install alongside with `npx skills add AbubakrChan/product-launch-motion/legacy`. Trigger: making/directing/rescuing a launch video, promo, teaser, demo reel, sizzle, feature film or animated explainer from code. Also rescue symptoms: "looks basic", slideshow, reveals missing the VO, invisible cursor, inaudible SFX, clipped/quiet mix, every video looking the same. Keywords: GSAP, HyperFrames, Remotion, LUFS, ffmpeg. README: "v1 is still the better choice for a narrated explainer."
- References: `references/prompts.md` (the spec: Chan's verbatim prompts in order), `references/technique.md` (code patterns). Legacy: `legacy/references/01–12`, `legacy/assets/` (BRIEF.md, STORYBOARD.md, cues.example.json, film.example.json, frame-skeleton.html), `legacy/evals/` (BASELINE.md RED/GREEN write-up, evals.json specs), `legacy/CASE-STUDY.md` (v1→v7 on a 44.2 s Cheerful film).

### Engine & dependencies
- **v2:** plain HTML + closed-form springs, pure `seek(t)` (no GSAP/HyperFrames). Playwright Chromium headless (Node ≥20), 4 subframes per frame, ffmpeg `tmix` motion blur at 60 fps H.264. Python 3 + numpy for the beat grid and synthesised SFX. Optional WebGL glass pass (refractive 3D shapes). Recommends Opus 5.5 ("smaller models follow the rules but miss the detail"). Optional ~120 BPM royalty-free song. Technique doc cites a private reference implementation at `~/code/cheerful-motion/launch2/` (index.html, film.js, audio.py, events.mjs, render.mjs, render_chunks.sh, snap.mjs, sheet.py); none of it ships.
- **v1:** HTML + CSS + GSAP timelines, rendered by HyperFrames (`npx hyperframes check`, render). Composition contract: root `data-composition-id`/`data-width`/`data-height`/`data-duration`; `.clip` children with `data-start`/`data-duration`; `window.__timelines[id]`; `<audio id>` required. Local TTS (Kokoro-82M) + word-level transcripts (Whisper JSON). Remotion mapping table in `01-renderer-contract.md`: `useCurrentFrame`, `<Sequence>`, `<Composition>`, `spring()`, `<HtmlInCanvas>` WebGL shader (Chrome 149+, `--gl=angle`), `<Audio>` in a Sequence. Bake-off verdict: seek-based host for the long film, Remotion for a hero beat wanting a GPU post pass or a real spring. Lottie OK for stroke draw-on (trap: animated multi-dim transforms blank the layer). Rive cannot be authored programmatically.

### Key rules & numbers
- **v2 stance:** "you are the director", full creative control. Log choices as `DECISION:` lines and list them at the end for one-reply overrides. Original, never template, never copied from the product site. "Something happens on every beat; no dead time." Micro-interactions are the product.
- **v2 nine non-negotiables:** (1) one shape, never cut (morph size/radius/colour; transitions = morph, camera move, or zoom into an element that becomes the next scene); (2) blur content swap, text exits short and early; (3) springs, tiny overshoot at most, closed-form only; (4) leading/trailing edges on different springs (tab indicator, toggle knob, liquid pill); (5) cursor drives every change with real clicks/drags, direct manipulation, spring back on release, optional agent cursor with handoff from "You"; (6) camera zooms so each state fills the frame, empty frame = bug, pull-backs reveal scale; (7) **music-first**: ~120 BPM, numpy beat grid, start on a downbeat, window the song so the drop lands on the big moment, typing rides 32nds on a snare build, slams accelerate beats → 8ths → 16ths; (8) every UI sound synthesised and placed by its measured peak on the kick-peak grid; (9) loops: last frame = first, cursor position **and speed** included.
- **v2 numbers (technique.md):** camera `translate(960,540) scale(z) translate(-cx,-cy)` with **log-zoom** on springs. Spring damping **0.72–0.9** for tiny overshoot, **1.0** for camera and text. Arrival targets issued ~**0.3 s early**. Loops sum the k = −1, −2 periods. `vis()` enter spring w 26 z 1, exit 0.12 s quadratic, blur 10, dy 16/−10. Edge split: trailing `{w:19,z:0.9}`, leading `{w:34,z:0.9}`. Cursor lean `clamp(−vx·0.0045, ±14°)`, pill trail −v·0.012, press `1 − 0.16·exp(−((t−tc)/0.045)²)`, ripple 0.4 s, trail samples t − k·9 ms (k ≤ 22), alpha ∝ (speed−500)/2500. Odometer: per-digit 0–9,0 strips sized to the final glyph, clip vertical only, carry formula `floor(v/10^p)%10 + max(0,(v%10^p)−(10^p−1))`. Audio: spectral flux + autocorrelation tempo, kick-band onsets, chroma key estimate (tonal SFX in the key's pentatonic), song start 3 ms before a bar kick, `cue(g)=g·PERIOD/0.5+PEAK_OFF`, `put()` aligns each sound's own peak. Synth palette: click (press/release), tick, key, note, chime, thump, whoosh, band noise, blip, shimmer, riser, tape. Mix song·0.5 + sfx·0.62, one static gain to 0.93 peak, **no limiter** (keeps loops seamless), ≈ **−15 LUFS, < −0.5 dBTP**. Render subT(i) = floor(i/4)/60 + ((i%4)−1.5)/240, x264 `-preset slow -crf 15 -tune film` + BT.709. Chunks of 960 subframes, 3 workers, retry/relaunch resilience.
- **v2 QA:** one frame per beat (t = k·0.5 + 0.12) as a contact sheet; transitions at ±0.1 s; low-res moving draft at normal speed ("still frames alone cannot prove the timing works"); after render, a 1-per-second storyboard + frame-difference scan for seams/glitches; report real vs invented data, whether audio was **heard or only measured**, logo/likeness permissions. Deliver `deliver/` with MP4, storyboard, key stills and the previous version.
- **v2 gotchas:** no `will-change` on camera-scaled nodes; springs start at their event; `hide()` must be undone; proportional digits jump in odometers.
- **v2 brief (prompts.md #1):** 8–12 UI states; B/W or one accent; Geist; square **1440×1440**; **120 BPM, 7 bars**; state chain button → loader ("350M+ profiles") → check → dynamic island → reel with play/pause morph → scrub → rate slider that stretches past max → Autopilot toggle → liquid tab indicator → self-drawing chart with tooltip → ⌘K palette → toast → button. "Show me the state list on the beat grid before you write any code." Review #4: keep the intro/search/ending, drop the star cursor, no website copy, real DB numbers, logos "one by one, boom, boom, boom".
- **v1 ten laws:** (1) truth first, approved-figures list; (2) **word-locked sync** to measured word starts ("200ms off reads as lag"); (3) determinism: no `Math.random`/`Date.now`/CSS transitions/`repeat`/`yoyo`; (4) one camera, two nodes (outer = dolly scale, inner = 3D rotation + perspective); (5) cursor as stage prop ~**44×54** at 1920 (not 32), heavy stroke, deep shadow `drop-shadow(0 6px 16px rgba(16,14,25,.42))`, inside the camera node, zoom origin on the control; (6) sound is arithmetic (level the asset, not the cue); (7) nothing ends moving (resolution, not stillness); (8) ration the accent: two grounds, one accent, a written budget, a third hue almost always wrong; (9) green gates necessary, not sufficient, so sample the delivered file; (10) **no house style**: write 3 directions, kill 2, name a signature move.
- **v1 easing table (GSAP):** default entrance `power3.out` 0.24–0.38 s (under 0.24 reads as a pop) with 10–28 px travel; secondary `power2.out`; exit `power2.in`; camera/parallax `power1/2.inOut`; state flip `back.out(1.4–2.4)` (the only sanctioned bounce; ratio ~6:1 power3 to back); cursor press recovery `back.out(2)` 0.08 s; check/badge `back.out(2.2)` 0.26–0.30 s; count-up `power2.out`; motion-blur arrival `expo.out` (16 px lateral blur → 0 over 0.5 s, once per film); text swap sequential (out 0.16 s, then in). Stagger 0.03–0.06; anticipation 8 px / 0.05 s; x and y on different eases. Usually cut rather than exit; exits 0.24–0.34 s. Hold-life: ±1.5 px sine settle over 0.84 s, amplitude ramped to 0 over the last 24%.
- **v1 sync/pacing:** frame = VO length + tail hold (0.2–0.5 s, longer before hero) + transition pad; next starts at `hold`, not `duration`. Visuals lead the word by 0.02–0.06 s, cursor travel 0.2–0.3 s ahead. Reading time ~0.35 s/word + 0.3 s settle, never under 1.2 s per card. Cutting within ~0.2 s of last motion is too fast. Script 40–60 s, claim in the first 10 s.
- **v1 sound/master:** music bed ~0.1 of full scale; one cue per event; match cue to physics (a chime on a click is a template tell); nothing repeats more than twice in 45 s; sub-bass only under the thesis and CTA (1.7–1.8 s long, 0.2–0.22 volume) with ~0.3 s near-silence before; an asset >~15 dB under narration cannot be saved by cue volume (−37.4 dB source vs −16.7 dB bed moved the mix 0.1 dB); cut from the first transient (0.40 s room-tone head made a cue land late); measure on the isolated narration stem. Master: two-pass loudnorm `I=-14:TP=-1.0:LRA=7:linear=true` + `alimiter=limit=0.891:level=disabled:attack=5:release=50`, `-crf 19 -tune film` re-encode (68 MB → 38 MB). DoD: **−14 LUFS ±0.5, ≤ −1 dBTP**, every cue measurably present, renders versioned and never overwritten.
- **v1 grade:** grain opacity 0.1 (feTurbulence fractalNoise baseFrequency 0.82, 1 octave, luminance→alpha colour matrix 0.34), re-seeded at **12 Hz** not per frame (per-frame: 9 MB → 85 MB); vignette corner alpha 0.15 (0.06 at the 78% stop); specular sweep peak white 0.11, 3 passes in 44 s; no `mix-blend-mode` (renders white); contrast gate run with the grade **off**; lifted blacks (`#100e19`, never `#000`); chromatic aberration was ~40% too strong. Glass without `backdrop-filter`: 14 px frosted band + 1.5 px gradient rim, 18 px radius. Click feedback bloom 148 px + 2 px ring 104 px for a 154 px button.
- **v1 deliverables:** 16:9 master, 9:16 re-laid out (not cropped), 1:1, burned + `.srt` captions, chosen poster, silent cut, 3–6 stills, 2–4 s loop, raws. Safe areas: Reels/TikTok/Shorts bottom ~20%, right ~12%, top ~10%; Stories top/bottom ~14%; YouTube bottom ~10%; a single ~17% bottom keep-out band.
- **v1 direction dials** (pick before building; two films must differ on ≥4): Energy, Density, Ground, Depth, Camera, Type, Texture, Colour, Product, Sound, Voice. Signature move: expresses the claim, repeats 2–3× (early, middle, end), cheap enough to do at 100%. "Take the product's core verb and make the film do it." If a brief matches a worked direction, that direction is one of your three **and** one of the two you kill. Anti-sameness checks include: purple-to-orange, glass + mesh + sweeps all at once, kinetic type on dark as the opener, fake cursor without UI.
- **v1 14-step pipeline** (never skip 1, 2, 5, 13): Intake → Direction (3, kill 2) → Truth pass → Script → VO first → Word timings → Storyboard → Build frames → Assemble (assemble → transitions → wire-audio → wire-grade, idempotent, always the full chain) → Gates → Render + master → Verify delivered file → Direct (new file each version) → Ship set. A Red-flags table of rationalisations goes with it.

### Visual styles / presets
- **v2 Cheerful launch (example, not a preset):** warm near-white canvas, brand gradient `#B04ADC → #E35C91 → #FF7247 → #FFB21E`, lilac/peach light pools, ink `#111827`, DM Sans, gradient multiplayer agent cursor with name pill. Banned: bouncy easing, particle bursts, glows, gradients on UI chrome, mismatched icon strokes, dead time, template looks.
- **v2 "One shape, never cut" loop:** light warm-gray canvas, B/W components, one accent, Geist, 1440×1440, 14 s, 11 states.
- **v1 palette system (example):** accent `#b04adc`, accent-2 `#ff7247` (gradients only), accent-tint `#c77dea`, ink `#100e19`, light ground `#fafafb` (cards `#fff`), body grey `#4b5563`, accent-AA `#9a3fc4` (4.5:1 on white). Dot texture 28 px pitch at rgba(16,14,25,0.03). Aurora/gradient-mesh drift 28 px.
- **v1 five worked directions** (shown as distance, explicitly *not* presets): (1) Developer CLI "Terminal as theatre": near-black, mono, one phosphor accent, locked camera, hard cuts on keystrokes, faint scanline, one scrolling terminal buffer as signature; (2) Skincare DTC "Macro and daylight": photographic, shallow DoF, warm halation + real grain, editorial serif, slow push, palette desaturated one stop, room tone/water, match-cuts on a circular form; (3) Fintech "Precision instrument": visible Swiss grid, mono + one signal colour for state changes, tabular mono, no texture/glass, orthographic pans snapping to columns, ticks only, one horizontal ledger pan; (4) Consumer mobile "Thumb-first": vertical device always in frame, speed ramps, duotone, chunky overlapping display type, sound-design-led, no narration, world rearranges around the phone; (5) B2B SaaS "Argument, then evidence" (the reference film): dark argument register / light product register, kinetic type + reconstructed UI, one turn + one dolly per shot, light grade, narrated, one creator carried through four shots.
- **v1 shot catalog (14 constructions):** kinetic type beats, crowding problem, held thesis, prompt/composer, results surface, two-pane workspace, pipeline tracker, hero stat count-up, testimonial with a face, comparison columns, end card/CTA, hardware hero, terminal/dev tool, map + chart reveal. Comes with a beat → shot selection table.

### Reusable scripts
- v2 ships no scripts; patterns only (`references/technique.md`: stepR/Track, vis, edge-split, cursor, odometer, audio cue mapping, render command).
- `legacy/scripts/assemble.mjs`: film.json + ffprobe-measured VO → HyperFrames `index.html` (hold = VO + pad; duration = hold + transition).
- `legacy/scripts/transitions.mjs`: injects crosses (dissolve, zoom-through, push, cut) at each frame's `start + hold`. Idempotent marked block.
- `legacy/scripts/wire-audio.mjs`: music bed + frame-relative SFX cue table resolved to absolute times.
- `legacy/scripts/wire-grade.mjs`: playhead-seeded grain, vignette, specular sweeps (`--sweeps 7.9:0.9`, `--grain 0`, `--vignette 0`, `--off` for the contrast gate). No blend modes.
- `legacy/scripts/level-sfx.mjs`: onset-detect trim, fixed `--gain` through a limiter, before/after mean/peak report.
- `legacy/scripts/word-timings.mjs`: Whisper/verbose_json/flat words → per-frame cue table `audio_meta.json`.
- `legacy/scripts/master.sh`: two-pass loudnorm → true-peak limiter → crf 19 tune film → verification readout.
- `legacy/scripts/verify-cue.sh <master.mp4> <start> <dur> [prev.mp4]`: window mean/peak in the delivered file (optionally vs the previous master).
- `legacy/assets/frame-skeleton.html`: a working frame with the two-node camera rig, glass borders, full cursor click stack (bloom + ripple + press) and a word-cued GSAP timeline. Also `film.example.json`, `cues.example.json` (`[asset, start, dur, volume]`), BRIEF.md and STORYBOARD.md templates.
- `legacy/evals/evals.json` (scenario specs) + `BASELINE.md` (RED/GREEN method; notes that unaided runs were already strong on diagnosis).

### Verdict
- **Bring in from v2:** the one-shape grammar (it converges with Barty-Bart motion-broll, so merge into one "morph" primitive set). Log-zoom camera springs. Edge-split stretch values. Cursor kinematics (lean, trail via pure time-sampling, gaussian press, agent-cursor handoff). The odometer carry formula. The **music-first audio model**: numpy tempo/kick/chroma, peak-aligned SFX via `put()`, cues exported from the film itself as one source of truth (`M.cues` → events.json). The `DECISION:` log director stance.
- **Bring in from v1:** the creative-direction system (11 dials, 3-directions-kill-2, signature move, anti-sameness checks) as motion-studio's anti-template guard. The approved-figures truth pass. The word-locked VO mode (VO first, measured holds, word cue tables) as the alternative to music-first. The GSAP easing table as the HyperFrames/GSAP preset mapping. The film grade recipe (12 Hz grain, luminance→alpha, weak vignette, no blend modes, contrast gate with grade off). Mastering + `verify-cue.sh` "measure the delivered file". The Remotion translation table. The deliverables set and safe areas. The 34-trap list (`10-traps.md`) as a debugging reference.
- **Scripts worth porting:** level-sfx, master.sh, verify-cue.sh (engine-neutral audio QA). word-timings.mjs (generic). wire-grade (rewrite as a renderer-neutral overlay). assemble/transitions/wire-audio stay HyperFrames-specific adapters.
- **Reconcile across repos:** loudness targets (v1 −14 LUFS/−1 dBTP; v2 ≈ −15/−0.5 no limiter; Barty-Bart −16/−1.5 explainers and −16/−4 sound-effects). Synthesised vs library SFX. Smooth springs vs charlie947 "on twos". Do not inherit the Cheerful palette or the purple-to-orange accent (the repo itself warns against it), and do not reuse the sample films (NOTICE).


---

## JohnHeibel/ClaudeAnimationBase

**Repo / license**
- https://github.com/JohnHeibel/ClaudeAnimationBase — MIT (c) 2026 John Heibel. package.json `"license": "MIT"`.
- Starter kit for hand-painted character animation of "Clawd" (Claude Code mascot) in p5.js + p5.brush, distilled from the PDoomVideo music video. Author: all test videos made with Opus 5.5 at xhigh; "reasoning level corresponds to how extravagant and detail-oriented the model makes the scene".
- Structure: `ANIMATION_GUIDE.md` (rules + workflow + full API, ~460 lines), `README.md`, `studio.html` (scrubber page), `render.mjs` (headless renderer, 157 lines), `gpu_probe.mjs`, `src/config.js` (`PROJECT = { duration: 11, bpm: 120, offset: 0, audio? }`), `src/core.js` (326 lines: palette, timing, motion helpers, camera, paint wrapper, glow, lettering, render hooks), `src/clawd.js` (644 lines: views, 31 emotions, eyes, mouths, hats, emotes, dances), `src/timeline.js` (shots, LOOPS, brushWipe), `src/sheets.js` (model sheets as loops), `src/scenes/demo.js` ("The fallen star", 11 s; explicitly "one idea, not a template", don't copy).

**Skills & install**
- None — not a skill repo (no SKILL.md, no .claude/, no plugin manifest). Trigger is a prompt: "Read ANIMATION_GUIDE.md, then make a 15-second video of Clawd trying to catch a butterfly."
- Install: Node.js + Google Chrome + ffmpeg; `npm install`; `node render.mjs --clip --out=out/video.mp4`. Open `studio.html` in Chrome to scrub (`?t=2.5`, `?loop=emotions`, `?loop=views`).

**Engine & dependencies**
- `p5 ^2.3.3`, `p5.brush ^2.2.3`, `puppeteer-core ^25.11.0`. WEBGL canvas 1920×1080, `pixelDensity(1)`, `noLoop()`; `brush.scaleBrushes(5)`; custom brushes `ink`, `inkfine`, `dry`; font Permanent Marker (Google Fonts) for rare lettering.
- **seek(t) pipeline:** `window.renderAt(t, type, q)` sets global `T = t`, `await redraw()`, then `composite()` copies the WebGL canvas to a 2D `#out` canvas, draws queued letters, multiplies a paper-grain layer, returns `toDataURL`. `draw()` resets `LETTERS`, camera, sets `BOILN = floor(T*BOIL)`, `boilSeed('frame')`, `noiseSeed(77)`, paints paper, calls `drawWorld(T)`.
- `drawWorld(t)`: if `window.LOOP` → loop fn; else finds the active shot in `SHOTS` (registered with `shots([[t0, fn], ...])`) and calls `fn(t, lt, dur)` (video time, time since shot start, shot length); then `flushLetters()`.
- `window.renderSheet(times, cols, w, crop, at)` — in-page contact sheet with timestamp labels; `crop=[x,y,w,h]` full-res crop; `at=[x,y,w,h]` crop that follows a WORLD point through each frame's camera (uses `LAST_CAM`; x,y may be page expressions).
- `window.ready = true` after fonts load; renderer waits on it. `?render` query suppresses dev UI.
- render.mjs: headless Chrome via puppeteer; GPU flags per OS (`--use-angle=d3d11` win, `metal` mac, `--use-gl=angle` linux), `--soft-gl` (SwiftShader), `--gpu-angle=vulkan|gl-egl` for headless NVIDIA; `--no-sandbox` on Linux; finds Playwright Chromium in `~/.cache/ms-playwright`.

**Key rules & numbers**
- Three goals: **Handmade** (brush strokes, boiling ink, flat 2D, no lettering), **Alive** (always moving, faces act), **One piece** (storyboard first, link every scene). "Timing (rule 4) is the rule models get wrong most often."
- Rule 1 medium: paint everything via `paint()`/`inkLine()`; never plain p5 `rect/ellipse/fill()` ("look like 2000s Flash"). Linework boils: `jit()`/`random()` reseeded `BOIL = 12` times/s. Stable values via `hash(i)`. Per-element `boilSeed(key)` or one moving thing makes everything after it jitter.
- Never project 3D: no `rotateY`, no WEBGL 3D, no fake-depth math. Turns go through drawn key views front → q (3/4) → side → qback → back. Depth = overlap, scale, colour (farther = smaller, bluer, paler). Light is the one exception: `glow()` additive.
- Soft palette, no pure black/white: `PAL.ink` / `PAL.cream` / `PAL.paper`. PAL: paper `#F3EBDC`, ink `#2B2233`, clay `#D97757`, clayDk `#A84D33`, clayLt `#F2A283`, night `#1F2550`, indigo `#2F3C7A`, rose `#E27A92`, ochre `#E8AA38`, sap `#6E9F58`, teal `#3A9C98`, violet `#7B5CA8`, cream `#FFF5E2`, sky `#8EC3E6`.
- Rule 2 **No text**: no captions, titles, labels, signs, speech-bubble words, "ZZZ" in a font. "A sign that repeats the story is the classic failure." If truly needed: `letter()`, one or two words, used once.
- Rule 3: every shot needs an event; one focal action; cause then reaction; pay it off.
- Rule 4 **Timing — model the viewer**: write the "reads" per shot, each with start–end; one read at a time; "Fast actions, slow meanings"; lead the eye; reads set shot length incl. final hold. Review: count frames per read (24 frames = 1 s). Worked example: demo ending first packed into ~1.3 s "and nobody could tell what had happened"; final spans 6.95–11.0 s (throw 6.95–7.1, flight 7.1–7.9, payoff 7.9–8.35, reaction 8.35–8.95, wave 8.95–9.4, answer 9.4–9.8, iris+hold 9.8–11.0).
- Rule 5 Alive: nothing still; faces never snap (use `emotions()`); Clawd is big — medium u 20–28 (Clawd 10u wide × 8u tall), close-up 40–70, extreme CU 90+, wide 10–16; u < 12 only for wide establishing. Everything on a beat (`PROJECT.bpm`), even with no music.
- Rule 6 Transitions always: into first shot, every seam, out of last. Options: brush wipe, iris/shaped iris, whip pan with smear, match cut, cut on action, carried camera move, fade/push from paper or black. Plain cut only on action or deliberate smash cut. Props arrive/leave on arcs.
- Rule 7 One piece: storyboard first; one world + colour arc (e.g. cold night → warm dawn); one emotional thread; rhyme ending with opening; consistent screen direction.
- Animation principles (as code): anticipation, squash & stretch (volume-preserving `sq`), slow in/out (never raw lerp), weight, arcs (`arcPt`), overlap/follow-through (`spring`, `ring`, `backOut`), **avoid twinning** (offset arms, blinks, crowd phases, seeds), exaggeration, strong key poses, show the thought (eyes move first), secondary action.
- Easing/timing helpers (pure fns of t): `ease` = smoothstep `x*x*(3-2x)`; `easeOut` = cubic `1-(1-x)^3`; `easeIn` = `x^3`; `backOut` s = 1.9; `elasticOut` `2^(-10x)·sin((10x-.75)·TAU/3)+1`; `seg`, `kf(t, keys, ease)` (array values ok), `wob`, `frac`.
- Beat: `BEAT = 60/BPM`, `bpOf(t) = (t-OFF)/BEAT`, `beatN`, `pulse(t,k=6) = exp(-frac(bp)*k)` (1 on beat, decays), `pulse2` on eighths.
- Springs: `spring(t, t0, k=6, w=18) = exp(-k(t-t0))·sin(w(t-t0))`; `ring(t, evs)` sums one kick per event. `onTwos(t) = floor(t*12)/12`. `shakeXY(t, amt)` changes at 24 fps.
- `jump(t,t0,t1,h=3)`: crouch .12 s before (sq .18), stretch −.16, land sq .22·e^(−8a)·cos(20a). `take(t,t0,amt)`: squash .12 in .1 s, stretch −.26·e^(−6a)·cos(16a). `stroll()` eased walk, 3/4 view while moving, front on stop.
- Camera: `camBegin(cx,cy,zoom,rot)…camEnd()` one level only; `toScreen()` for aiming irises. Cameras always drift/push (demo: `960+20·sin(lt·.6)`, zoom `1+.02·lt`).
- `brushWipe(p)`: 5 fat strokes rotated −.1 rad cover (p 0→.5), drag off (.5→1); cut at p=.5 under full cover; end of shot `if (lt > dur-.3) brushWipe((lt-(dur-.3))/.6)`, start `if (lt < .3) brushWipe(.5+lt/.6)`.
- Performance: aim ≤ 1.5 s/frame; hundreds of fills/strokes fine, thousands not. p5.brush quirks: pigment mixing (yellow over blue = green), strokes far from origin collapse under zoom ≥ ~2 (so `paint()` draws around shape centre), outline weight scales with zoom, NaN in points throws an OffscreenCanvas error, 5 harmless WebGL INVALID_OPERATION warnings.
- **Review loop** (mandatory, cheap at 0.1–1 s/frame): contact sheet (first/middle/last per shot), strip (EVERY frame of a moment), crop (faces/hands/contacts), crop-at (world-point follow). Checklist: Read, Timing (sheet at 0.1–0.15 s step; "where is the viewer looking?"), Motion (anticipation/follow-through, pops, constant speed, mirroring), Boil (frame pairs match), Contacts, Transitions (first/last 0.5 s), Rules (text, 3D, dead stretch), Colour (muddy glows). Budget: ≥ 1 sheet per shot, a strip per key motion/transition, a crop per story-carrying face.
- Storyboard format (`STORYBOARD.md`): Logline ("Clawd wants ___, but ___, so ___"), World (palette, light, colour change), Motif, Clawd's arc, Shots `A start–end [transition in] what's seen · EVENT · reaction · camera` + `reads:` lines; checklist (event per shot, reads fit, transition per seam, no text, ending rhymes).
- Music: set `bpm` + `offset` (first downbeat); put audio in `assets/`, `PROJECT.audio` or `--audio=`; land hits/cuts on beats, big changes on bar lines; "Lyrics are not text."
- Common failures list (15): signs/captions; standing still smiling; one brisk speed; moments over too soon; tiny Clawd; snapping faces; mechanical motion/twinning; timid poses; jittery boil; hard cuts; 3D rotation; plain p5 shapes/gradients/digital glows; muddy glows; floating props; disconnected worlds.

**Visual styles / presets**
- One house look: hand-painted watercolour + ink, flat 2D, paper texture under everything, grain multiplied on top, boiling linework at 12 fps. Characters = flat `wash` + ink outline (sw ~.4–2); backgrounds = watercolour `fill` (bleed ~.05–.3, tex ~.3–.9), hatch sparingly (`charcoal`, `HB`).
- Brushes: `ink`, `inkfine`, `dry` + p5.brush built-ins `2B`, `HB`, `charcoal`, `marker`, `pen`, `cpencil`, `rotring`, `spray`.
- Clawd character system: 31 emotions in families joy (happy, excited, laugh, love, proud, starstruck, playful, hopeful, relieved), sly (smug, cool, mischief, suspicious), low (sad, cry, bored, sleepy, ko), hot (angry, furious, determined, disgusted), alarm (scared, nervous, surprised, confused, dizzy), mind (neutral, thinking, idea, shy). 24 eye shapes, 16 mouths, 15 hats + 3 face pieces, 18 emotes (`!`, `?`, zzz, sweat, heart, bulb, cloud…), tints pale/flush/blue/rosy/green/gold, dances bounce/hop/roof/sway/spin/wave/walk/run/idle/stomp/shimmy/mix (mix changes every two bars).

**Reusable scripts**
- `render.mjs` — `--sheet=t,t,…` `[--cols --w]`; `--strip=a:b` (every frame); `--crop=x,y,w,h`; `--crop-at=x,y,w,h` (world-point follow); `--stills=` full-res PNG; `--clip [--range=a:b]` streams JPEG q.93 via image2pipe into ffmpeg (libx264 crf 18, yuv420p, faststart, optional AAC 192k audio with -ss offset); `--frames --workers=4` parallel + resumable atomic JPEG q.94 (skip files ≥ 1000 bytes; `.tmp` rename); `--encode` (crf 17, preset slow); `--loop=name --png` PNG cycle for GIFs; `--fps=24` default.
- `gpu_probe.mjs <chrome>` — prints WebGL UNMASKED_RENDERER for angle-vulkan / gl-egl / angle-gl-egl / kit-default flag sets.
- `studio.html` devUI — slider scrub with coalesced async re-render and ms/frame readout.

**Verdict**
- Bring in: the pure-`renderAt(t)` + `window.ready` contract; in-page `renderSheet` with **strip** (every frame), **crop**, and **crop-at-world-point** modes; parallel resumable frame workers with atomic writes; GPU-flag matrix + probe; Rule 4 "reads" timing sheet and the storyboard template; "avoid twinning"; transitions-at-every-seam list; boilSeed per-element determinism idea (generalise to seeded per-element RNG); closed-form `spring/ring/jump/take/arcPt/onTwos/pulse` helper set; common-failures checklist.
- Leave as optional style pack: p5.brush watercolour, Clawd rig, "no text" (valid for character shorts, wrong for UI/typographic motion).

## JohnHeibel/PDoomVideo

**Repo / license**
- https://github.com/JohnHeibel/PDoomVideo — **no LICENSE file**; package.json `"license": "ISC"` (npm default). Treat as all-rights-reserved for code reuse; copy ideas, not code. Song included at `assets/pdoom.mp3` (third-party).
- Source of the Opus 5.5 music video "I'm Upping My P(doom)" (156.6 s). Two generations: `legacy/` = first gen (Opus 5.5 Medium; single `flash-version.html` Canvas2D real-time player with Bagel Fat One/Nunito/Silkscreen fonts + `test-scenes.js`); everything else second gen. "Everything in this repository was generated by the model"; only direction: use Clawd and give each lyric interesting visuals/transitions.
- Structure: `ANIMATION_GUIDE.md` (written by Opus to brief its parallel subagents), `STORYBOARD.md` (16 KB, shot-by-shot), `render.mjs`, `studio.html`, `src/core.js` (`BPM = 88, BEAT = .682 s, OFF = 0.21, BOIL = 12, DUR = 156.6`), `src/clawd.js`, `src/cast.js` (Researcher + guest monsters exported on `CAST`), `src/props.js` (theatre set), `src/lyrics.js` (`LY = [[start, end, text], …]` timed from burned-in subs), `src/timeline.js` (chapter registry, wipes, karaoke, corner meter), `src/ch/c01_lab.js … c09_finale.js` (9 chapter files).

**Skills & install**
- None — not a skill repo. Multi-agent pattern: one orchestrator wrote guide + storyboard, then subagents each owned one `src/ch/*.js` chapter in parallel.
- Run: `npm install`; `node render.mjs --frames=0:156.6 --workers=4`; `node render.mjs --encode --out=out/pdoom.mp4`.

**Engine & dependencies**
- Same as ClaudeAnimationBase (`p5 ^2.3.3`, `p5.brush ^2.2.3`, `puppeteer-core ^25.11.0`), earlier/simpler render.mjs (default Windows Chrome path; `--sheet`, `--stills`, `--clip=a:b --fps=24`, `--frames=a:b --workers`, `--encode`, `--loop=name`).
- Timeline: `chapter(name, start, end, shots)`; shot `fn(t, lt, dur)` paints the whole frame; `drawWorld` adds automatically: karaoke bar, brush-wipe chapter breaks at `WIPES = [1.5, 38.5, 73.0, 109.4]` (`WIPE_TR = .3`, cover before, reveal after), corner P(doom) meter during chorus windows (hidden if a shot drew `meterProp`).
- `pdoomAt(t)`: meter climbs in pump-sized steps on each beat within `METER = [[23,35.5,8,34],[59,69.9,34,61],[95.4,105.4,61,86],[123.5,132,86,99.9]]` — a state-free, beat-quantised "story variable" derived from t.
- Karaoke: `800 50px "Shantell Sans"` text on a painted ragged ink/violet bar at y ≈ 978, grows in with `easeOut((t-a)/.18)`, out over last .12 s; text drawn only when grow ≥ .85.
- Subagent rules: only edit your own chapter file; write missing helpers privately inside the IIFE; report shared-file bugs, don't edit (core, clawd, cast, props, timeline, lyrics, studio, render).

**Key rules & numbers**
- Brief: "cute, cartoony, fun colors, lively animation, something happening in every shot, be brave and ambitious."
- Beat grid: 88 BPM, beat 0.682 s, bar 2.73 s; "Put the important action within a shot on beat times (beats fall at `0.21 + n × 0.682` s)". Cuts land on shot start times.
- Shots short: 1.4–4 s, "so the gag must read instantly". One focal action, big silhouette.
- Safe zone: karaoke covers y ≈ 975–1070 whenever a lyric shows; keep faces/action above y ≈ 960.
- Size guide (this version): tiny u≈6–10, normal 16–22, hero/close-up 30–60; chorus/dance lead Clawd ≈ 40% of frame height.
- Mood changes via `mood(t, [[t0,'normal'],[t1,'scared','sweat'],…])` → blink-squash-and-pop; never snap faces.
- Performance: aim ≤ 2.5 s/frame, never more than ~4 s; prefer fewer, bigger shapes.
- Text-light rule: "a handful of big sound effects across the whole video (FOOM, BOOM, CHOMP, SLAM…)"; no labels, captions, or signs repeating the lyric ("the karaoke already does that").
- Storyboard principles: "Sets, not cards" (each chapter one place, camera moves through it; four choruses return to the **same stage**, escalating party → pyro+basilisk → paperclip flood → red alarm); motivated transitions (brush wipes at chapter breaks; inside chapters action carries the cut: chomp to black, rockets, falls, zoom through an eye, heart bubble pop, bomb flash, crash through floor, door slam); emotion morphs; every shot has push/pan/tilt/whip/zoom-out/on-beat shake; palette arc warm cream → sky blue → space violet/gold → steel/jazz blue → data-center teal → alarm red → theater crimson/gold; recurring prop (P(doom) meter pumped each chorus 8→34→61→86→99.9); character scale arc (monitor doodle → planet-sized → cute at reveal); twist ending rhymes with opening (curtain up / curtain call).
- Storyboard table format per chapter: `Time | Lyric | Shot | Out` (Out = transition), chapter headers carry palette (e.g. "1 · The Lab (1.5–23) · night indigo, lamp ochre, monitor teal").
- Checking: `--sheet` at ~6 times per chapter, `--stills`; check first/last frame of every shot, every 0.1 s around a hit, chapter transitions, nothing under karaoke band. "Iterate until each shot looks good: charming, readable, lively, on-model."

**Visual styles / presets**
- "hand-painted watercolour and ink, like a picture book"; characters flat wash + ink (sw ≈ 0.8–1.6); glows/light as low-opacity fills (pre-`glow()` era); texture from fills and occasional hatch, "not from noise". Paper texture under, paper grain + vignette multiplied over.
- Props: `stageBack(t, o)` (rotating watercolour sunburst or custom backdrop, wooden floor from y 800, spotlight cones), `stageFront(t, o)` (side curtains + valance, `curtain` 0..1, `alarm` red siren wash), `meterProp`, `pumpProp` (`pumpH(t)` down-stroke on every beat), `sunburst`, `spotlight`.
- Cast: Researcher (lab coat, round glasses, scribbly hair, dot eyes; ~13.2s tall, s ≈ .75u), troupe Clawds in hats, guest monsters (shoggoth with smiley mask, crowned basilisk, chinchilla, Sydney-Clawd heart eyes, Gato-Clawd cat ears).

**Reusable scripts**
- `render.mjs` (earlier variant of ClaudeAnimationBase's), `src/timeline.js` patterns: `chapter()` registry, auto wipes at fixed boundaries, `pdoomAt(t)` stepped-on-beat derived value, karaoke overlay from `LY` table.
- `legacy/flash-version.html` — real-time Canvas2D version with tap/keyboard timing UI (first-gen reference only).

**Verdict**
- Bring in (as patterns, not code — no license): parallel-subagent production model (orchestrator writes guide + storyboard + shared engine; each subagent owns one chapter file, private helpers, no shared edits); chapter registry with global auto-transitions at boundaries; lyrics/karaoke table + safe-zone rule; beat-quantised story variables as pure functions of t; "sets not cards" + escalating recurring set + palette arc + rhyming bookends; per-chapter palette in storyboard headers; render budget per frame.

## whaleyxbt/claude-motion

**Repo / license**
- https://github.com/whaleyxbt/claude-motion — MIT (c) 2026 whaleyxbt. Remotion itself has its own license (free for individuals/small teams; company license above threshold).
- "A motion design toolkit for coding agents. Remotion skills teach your agent the API. This teaches it taste, makes it check its own frames, and gives it a sound engine." Plus a second pipeline: web sims → 60 fps video.
- Structure: `.claude/skills/{motion-design,review-loop,sound-design,web-sims}/SKILL.md`, `CLAUDE.md` (just `@AGENTS.md`), `AGENTS.md`, `CONTRIBUTING.md`, `timeline.json`, `remotion.config.ts`, `src/` (Root.tsx, EffortVideo.tsx, ArticleCover.tsx, lib.ts, scenes/, components/), `sfx/` (synth.py, mix.py, loudness.py, dsp.py, `__main__.py`, cues/effort.py), `scripts/sheet.mjs`, `scripts/wave.mjs`, `sims/` (kit/, build.mjs, capture.mjs, beats.py, crawlers/, dossier/, engine/), `examples/01-effort/README.md`, `.mcp.json.example`.

**Skills & install**
- `motion-design` — `.claude/skills/motion-design/SKILL.md`; desc: "Taste rules for Remotion motion graphics — timing, easing, springs, typography, color, texture, and scene continuity, with concrete numbers. Use whenever you create, animate, retime, or polish a video, composition, scene, or transition in this repo."
- `review-loop` — `.claude/skills/review-loop/SKILL.md`; "Visual self-review loop … render a draft, build contact sheets at every timeline beat, look at them, critique against a checklist, fix, repeat. Use after any change to a video's visuals or timing, and before calling a video done."
- `sound-design` — `.claude/skills/sound-design/SKILL.md`; "Procedural sound design with the sfx engine — cue sheet against a video's timeline … gain hierarchy, panning, musical key, automatic mastering to -14 LUFS, adding new generators, and verifying sync."
- `web-sims` — `.claude/skills/web-sims/SKILL.md`; "Build a simulation-style video (agents, particles, 3D machines, fly-throughs) as one HTML page whose render(t) is a pure function of time, then capture it frame by frame to a 60 fps mp4 with sims/capture.mjs."
- Install: project-local skills auto-load in Claude Code/Cursor; others read `AGENTS.md`. `npm install && npm run build` (→ `out/effort.mp4`); sims need `npx playwright install chromium` (or `$CHROMIUM`). Requires Node 20+, Python 3, ffmpeg; uses `/usr/bin/chromium` or `$REMOTION_BROWSER` if present.
- Optional MCP (`.mcp.json.example`): `@remotion/mcp` (docs), ElevenLabs (`ELEVENLABS_MCP_BASE_PATH=./public`), Playwright MCP, Figma HTTP MCP. Recommends pairing with official Remotion agent skills.
- Effort guidance (Opus 5.5 `/effort`): storyboard `low`, building scenes `medium`, review/retime/polish `high`, autonomous end-to-end `xhigh`/`max`.

**Engine & dependencies**
- Remotion `4.0.529`, React `19.2.0`, `@fontsource-variable/inter 5.3.0`, `@fontsource/instrument-serif 5.3.0`, `@fontsource/jetbrains-mono 5.3.0`; dev: esbuild `0.28.1`, playwright `1.63.0`, three `0.186.1`, typescript `5.9.3`. Sound: pure Python stdlib.
- Example: `EffortVideo` 22 s, 1080×1080, 60 fps, stereo −14 LUFS. `timeline.json` = `{fps: 60, duration: 22, s1: {spark: .15, line1: .4, …, flipEnd: 4.4}, s2: {drawOn: 4.02, steps: [5.6, 6.7, 7.8, 8.9], …}, …}` — every beat a named timestamp grouped by scene; arrays for sequences.
- `src/lib.ts`: `TL`, `FPS`, palette `C` (bg `#141413`, panel `#1F1E1C`, panelHi `#282724`, cream `#F0EEE6`, creamDim .64, muted .38, faint .16, coral `#D97757`, coralHi `#EE9B79`, line rgba .10/.18), fonts `F` (Instrument Serif / Inter Variable / JetBrains Mono), `smooth`, `band(x,a,b)`, `prog(t,t0,t1,ease)`, `sp(frame, startSec, config)` (spring defaulting 14/140/0.8, returns 0 before start), `rand(n)` sin-hash.
- Components: `Mask` (masked line reveal: translateY `((1-k)-out)·118%` + rotate `(1-k)·5°`, origin bottom-left), `Roll` (vertical number roll), `Spark` (12-ray asterisk with stagger `k·1.7 − i·.055`), `Grain` (feTurbulence baseFrequency .85, 2 octaves, seed `floor(frame/2)%97`, overlay, opacity .09), `WobbleFilter` (line boil: baseFrequency .022, seed `floor(frame/5)%53`), `Background` (vignette + radial-masked drifting dot grid), `PromptBar`, `EffortSlider`, `ConfigMockup`, `useFonts`.
- **Sims pipeline:** `runSim(DEFAULTS, async ({cfg, canvas, capture}) => ({render(t){…; return {foci?}}, resize(){}}))` from `sims/kit/runtime.js`; capture mode (`?capture` / `window.__CAPTURE`) exposes `window.SIM = {ready, duration, fps, render(t)}`. Config layering: BASE → sim DEFAULTS → `window.__SIM_CONFIG` → `?config=<base64 json>` → query params (`?title= ?accent= ?seed= ?theme= ?duration=`). BASE: duration 30, fps 30, seed 746337560, accent `#f2b632`, watermark. Stateful sims (agents, collisions) precomputed once at 60 Hz into typed arrays; `render(t)` only reads. `rng(seed)` (mulberry32-style), `hash`, `keyed(keys,t,ease)`, `easeOutExpo`, `easeOutBack(s=1.7)`.
- `kit/stage3d.js`: three.js renderer + UnrealBloom (strength .85, radius .55, threshold .62), projection-centre shift for crop shots. `kit/director.js`: auto-edits to music — hard cuts between wide/tight shots on bar lines (`cutBeats: [4, 2]` before/after drop), shot zooms `{z:1},{z:1.75},{z:1.3},{z:2.2},{z:1.12},{z:1.6}` framing returned `foci`, punch-ins on kicks `[0.03, 0.07]`, shake + flash on drop, glitches on stage changes, story captions `{at|bar|drop, text, sub, kind:'hero'|'num', hold(beats)}` with `*word*` accent box; synthetic grid `bpm: 128` without music. `kit/hud.js` optional instrument HUD.
- `sims/build.mjs` bundles `sims/<name>/main.js` with esbuild into one offline `sims/dist/<name>.html` (three.js, fonts, CSS inlined). Live page: space pause, ←/→ seek, r restart, f fullscreen.

**Key rules & numbers**
- Time lives in `timeline.json`; never hardcode start times in components (offsets like `s1.exit + 0.05` fine); retime = edit JSON then `npm run sfx`. Pure function of `useCurrentFrame()`; no CSS transitions/keyframes, `Math.random()` (use `rand(n)`), or `Date`.
- Easing: `easeOut = bezier(0.16, 1, 0.3, 1)` entrances; `easeIn = bezier(0.6, 0, 0.9, 0.35)` exits; `easeInOut = bezier(0.65, 0, 0.35, 1)` state-to-state; overshoot `bezier(0.55, 0, 0.2, 1.12)` for a value that "lands". Linear only for continuous motion (rotation, drift, grain, ticking hands). Derive animations from other values with `band()` instead of new clocks.
- Springs (damping/stiffness/mass): default settle 14/140/0.8; heavy calm 15–20/140–240/0.6–1; knob/notch 12/190/0.75; pop 9–11/200–230/0.7; elastic accent 8/200 — "one hero moment per video, not more". Springs for physical things; bezier tweens for type and camera.
- Timing: stagger words ~0.09 s, list items/chips ~0.2–0.25 s, rings/dots ~0.06 s; word reveal ≈ 0.8 s with `Mask`; exits ≈ half an entrance (0.35–0.55 s vs 0.7–1.25 s) with easeIn; overlap scenes (`s2.drawOn` 4.02 < `s1.flipEnd` 4.4; "Hard gaps read as loading"); typing ≈ 0.035 s/char, caret blink ~2.4 Hz idle; reading holds ≥ 1 s short phrase, +~0.25 s per word beyond three, ≥ 2 s final hook ("when in doubt, hold longer and animate less"; the 15 s cut flashed text too fast → 22 s).
- Typography: max three families (display serif, UI sans, mono); display ≈ 138 px on 1080 canvas, tracking −0.02em, lineHeight 1; one accent per line (a single italic word in accent colour, e.g. "Same *prompt.*"); mono labels uppercase, letterSpacing 0.2–0.24em, muted (decoration only); phone test at 360 px wide.
- Color: tokens only from `C`; one accent (coral) that means something ("If everything is coral, nothing is"); drive glow from state not time (`glow = effort`).
- Texture: grain opacity ≈ 0.09 reseeded on twos; vignette + dot grid drifting a few px/s; line boil for sketchy states, faded as quality rises; idle elements breathe (ticking clock, blinking caret, slow rotation).
- Continuity: persistent objects over cuts (prompt bar, spark, slider travel and change role); every transition motivated by an on-screen object (five dots merge → iris), "No generic wipes"; derive trails/squash from velocity `value(frame) − value(frame−1)`; one hero moment, don't spend it early.
- Anti-patterns: everything fading in at once / same duration; linear easing on start/stop; text moving while it should be read; > 1 focal point; content within ~60 px of edge; empty/black frame 0 (X autoplay thumbnail).
- Review-loop: `npm run draft` (half-res, crf 28) → `npm run sheet` (one frame per timeline beat at +0.3 s settle, tiled 4×2, 540 px tiles, timestamp labels → `out/sheets/beats-N.png`) → open every sheet → zoom (`--from 3 --to 5 --every 0.2`, exact times, `npm run still -- --frame=222`) → fix → repeat until a full pass finds nothing → final build + sheet of final mp4 + `npm run wave`. Checklist: Composition (one focal point, no unintended collisions esp. during transitions, 60 px safe area, frame 0 real), Type (no clipping, readable at phone width, no movement while read), Timing (holds, overlap not gaps, exits faster), Consistency (palette only, same element same look), Sound (transients on beat lines; −14 LUFS ±1; true peak ≤ −1 dBFS). Report: say what you checked, fixed, which sheet shows it; "Don't claim a fix you haven't re-rendered and looked at."
- Sound: 48 kHz mono generators; `mix.put(t, samples, gain, pan)` with t from `tl` only; `mix.typing(start, end, chars)` (gain 0.16–0.26, jitter 6 ms, ±4–6 ms humanize); `mix.put_stereo`; mastering = tanh soft-clip drive search hitting `TARGET_LUFS = -14` with true peak ≤ −2 dBFS (headroom for AAC → MP4 < −1 dBTP), 0.25 s fade-out; sparse mixes come out quieter with a warning — fix with sustained sound (pad, longer tails), not forcing. Event→sound map: typing→`typing()`; word reveal→`whoosh()` + `blip()` on landing; badge pop→`pop()` rising pitch across sequence; control snap→`click()` + in-key `blip()`; sketch→`scratch()`; build-up→`riser()` ending exactly on hit, one per video; success→`chime()` chord in key; hero transition→`whoosh()` in + `impact()` on hit, one impact per video; bed→`pad()` with `envelope()`, ducked under hero. Levels: hero 0.25–0.35, supporting 0.08–0.2, pad ~0.03 ducked ~65%. Pan follows screen position (−1…+1), sequences sweep stereo. One key for all tonal sounds; pitch rises with progress and resolves on payoff (example's C/D-major mismatch flagged "Don't copy that"). "Accent, don't narrate"; continuous motion stays silent.
- Web-sims: default 1080×1350 (4:5) layout, 60 fps, 20–24 s; capture at dpr 4/3 → 1440×1800, crf 16; music loudness default −21 LUFS (`--lufs`). Lessons: bloom eats detail — keep emissive/additive < ~1.0 except the hero moment; glossy metal + low sun → white streaks, use roughness ≥ 0.45, envMapIntensity ≈ 0.5; one hero object beats a crowd; chapters + one-line caption per step + labels with real numbers turn eye candy into explanation; "A camera that flies *through* the object is worth more than ten orbits"; one NaN pixel blacks the frame through bloom — clamp `pow()` bases; frame 0 already busy and beautiful; lay out for 1080 CSS px.
- Workflow (AGENTS.md): agree message, storyboard, one hero moment, format (1:1/16:9/9:16), length, brand → beats into timeline JSON before component code → register `<Composition>` in Root.tsx, scenes in own folder → palette/fonts in one place → review loop → cue sheet → render, mux, loudness check → add to `examples/` with the prompt. Mux: `ffmpeg -i silent.mp4 -i sfx.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -shortest`.

**Visual styles / presets**
- EffortVideo house look: warm near-black `#141413` ground, cream text, single coral `#D97757` accent, Instrument Serif display + Inter UI + JetBrains Mono labels, grain + vignette + drifting dot grid, line boil for "low-effort sketch" state resolving to polished mockup; asterisk spark mark; iris + impact hero moment.
- Sims examples: `crawlers` (spider agents doubling every 2 beats 1 → 256 over 16 fake websites; real DOM text as terrain, words wrapped and measured, feet hit-test them; 2-bone IK legs with alternating gait; camera pulls back to the wall); `dossier` (same swarm, "hunter" agents steered to targets by set times, screen-space red threads from world-space words, facts land on beat); `engine` (three.js methane rocket engine over sunset cloud deck: sky + env lighting, clipping-plane cutaway, glowing flow tubes, plume volume with shock diamonds, fly-through chamber/throat, exploded view, Python `sound.py` on same timeline). All invented content (`.example` domains).
- HUD theme: `theme: 'dark'`, accent `#f2b632`, "AGENT MESH / SIMULATION" instrument-panel chrome (optional).

**Reusable scripts**
- `scripts/sheet.mjs` — ffmpeg-based contact sheets from an MP4: walks every number in timeline JSON (skips `fps`/`duration`) as beats, +`--offset 0.3`, `--cols 4 --rows 2 --size 540`, or explicit times / `--every` / `--from --to`.
- `scripts/wave.mjs` — waveform PNG (1800×280) with every timeline beat drawn as coral lines + integrated LUFS and true peak vs targets (−14, −1).
- `sfx/` — `python3 -m sfx --list` (generator docstrings), `python3 -m sfx sfx/cues/<name>.py` → mastered WAV; generators `bandnoise, click, key, blip, pop, chime, whoosh, riser, impact, scratch, envelope, pad`; `loudness.py` BS.1770 (matches ffmpeg ebur128); `dsp.py` filters/oscillators/reverb; `cues/effort.py` 128 sounds + pad.
- `sims/beats.py <track> [--duration 30] [--start auto|SEC]` — pure-Python (ffmpeg decode) tempo via onset autocorrelation (prefers 100–160 BPM), beat grid aligned to onsets, downbeats (phase with most low-band attack), kicks (strength 0..1), energy per bar, drop (biggest sustained energy jump); `--start auto` places window so drop lands ~40% in, bar-snapped; output times relative to window.
- `sims/capture.mjs <name>` — Playwright Chromium, steps `window.SIM.render(t)` per frame, screenshots piped to ffmpeg; `--size WxH --dpr --fps --crf --from --to --config f.json --still T --stills a,b,c --cols N --music f [--music-start auto|SEC] [--no-sync] [--lufs -21]`.
- `sims/build.mjs` — esbuild single-file offline HTML bundler. `kit/runtime.js`, `kit/director.js`, `kit/stage3d.js`, `kit/util.js`, `kit/hud.js` as above.
- npm scripts: `studio`, `still`, `draft` (`--scale=0.5 --crf=28`), `render`, `sfx`, `mux`, `build`, `sheet`, `wave`, `cover` (2000×800 still from same timeline), `gif` (fps 12, 420 px, hqdn3d, palettegen 64 colours diff mode), `typecheck`, `sims`, `capture`.

**Verdict**
- Highest-value source for the unified skill. Bring in nearly whole: the numbers table (beziers, spring presets, staggers, holds, exit = ½ entrance, type scale, one accent, 60 px safe area, frame-0 rule); timeline.json as single source for picture, sound and review (beat-walker for sheets/waveform); review-loop checklist + "don't claim unrendered fixes" report rule; sfx engine + event→sound table + level hierarchy + −14 LUFS / −2 dBFS mastering; beats.py beat/drop map; web-sims `window.SIM.render(t)` contract, config layering, precompute-at-load rule, capture.mjs frame stepping, director auto-edit (bar cuts, kick punch-ins, drop shake/flash); three.js bloom/material lessons; effort-level guidance. Generalise `sp()`/`prog()`/`band()` into engine-agnostic helpers usable in HTML seek(t), Remotion and GSAP timelines.

## athemeroy/awesome-opus-5-5-videos

**Repo / license**
- https://github.com/athemeroy/awesome-opus-5-5-videos — **CC BY 4.0** for original writing and charts; linked works/stills belong to creators (`THIRD_PARTY.md`); no raw MP4s redistributed.
- Research-style awesome list "Awesome Claude 5.5 Videos": as of 2026-10-11, 424 distinct source posts (Opus 301, Sonnet 54, Haiku 21, Fable 68 creator-reported; 199 with nine-frame preview sampling). Frozen Sep 26 study: 1,401 byte-distinct files, 1,119 classified yes/likely, 168 closely reviewed posts. Bilingual EN/zh-CN docs (~1 MB), `data/*.csv|json`, `scripts/*.py` (chart, thumbnail, color-study, maintenance generators), GitHub workflow `check-case-index.yml`.

**Skills & install**
- None — not a skill repo. Referenced reusable skills/engines (all MIT per Oct 11 check unless noted):
  - Lemo-Opuscar `lemomo-ai/lemo-opuscar` — 43 styles (gallery; README says 39), each with `STYLE.md`, `DIRECTOR.md`, `TECHNIQUE.md`, sample scene code `styles/crayon-book/demo/film.js`, Claude plugin `plugin/skills/lemo-opuscar`; OPUSCAR 98 tribute set (98 Best Picture winners, style notes, reusable prompts, shot direction); Canvas/WebGL code-rendered, no video model; AGENTS.md: one brief before production, storyboard approval only on request.
  - Papermotion `francozanardi/papermotion` — paper-cut engine: deterministic physics, character rigs, offline rendering, frame grabs, contact sheets, sound checks; fixed steps + seeded randomness.
  - ClaudeAnimationBase (above); PDoomVideo (above).
  - Motion Graphics Music Video skill `makevoid/motion-graphics-music-video-skill` — Claude Code plugin + Ruby toolkit, MV from supplied song + brief, p5.js, external Fal image/video/audio.
  - `buildwithhanif/claude-animation-skill` — Node Canvas ant rig, scene rules, sound script, FFmpeg render, frame checks.
  - `klsoen/opus-js-animations` — paper-lightbox / public director flow.
  - `nicceasy/3d-product` — patents/photos/CAD → model → composition previews → Octane render → finishing (9 days, 4 GPUs, human-directed).
  - `amosgyamfi/SwiftUI-Agent-Thinking-Text-Animations` — 184 SwiftUI text animation components.
  - `Ucmp0001/video-production-skills` — 11 composable SKILL.md skills: research, scripts, shots, voice/subtitle timing, delivery.
  - `Changroro/code-video` (video skill repo), `Aureliengmz/clearwater` (single-HTML WebGL2 shallow water: FFT waves, ripple sim, caustics, adaptive quality).

**Engine & dependencies**
- Engines named across cases (grep counts in library/cases): Blender 44, Three.js 24, Remotion 15, HyperFrames 8, p5.js 6, Manim 3, GSAP 2. Other stack mentions: Canvas/SVG/WebGL, edge-tts, Kokoro TTS, CosyVoice, ElevenLabs + Whisper word alignment, Suno, Seedance 2.5, Higgsfield, MiniMax, Midjourney, ffmpeg.
- Notable chains: Lucas_IA_ ad skill — "Claude Code writes JS frames, HyperFrames exports MP4, ElevenLabs narration, Whisper aligns words, optional Suno music, ffmpeg mixes"; leodev Social SDK — tried Remotion then moved to HyperFrames, agent read product codebase + animation component library + landing page + brand; agito article-video — Opus plans/scripts/designs, nine Sonnets build scenes in HyperFrames, external image/music/TTS, auto-fixes shortened 84 s → 61 s; RetropunkAI — GSAP named as platform for 30–60 s Sphere explainer, outputs HTML + MP4.

**Key rules & numbers**
- Domain × style findings: 70.0% of game/interactive files are 3D render (161/230); 71.6% of ad/launch files are motion graphics/UI (154/215); education largest group motion graphics 37.4%, stories flat cartoon 33.0%.
- Color: motion/UI 350 files split 198 dark-neutral vs 152 light-neutral; ads split 97/82/36; median colorful-pixel share music videos 45.5% vs ads 17.6%; 11 of 13 styles and 10 of 11 domains split into 2–3 colour modes; 15 of 21 split categories have both dark and light modes. Advice: specify background lightness, primary + accent colours, and a per-shot colour-consistency check; one creator specified hex colours + per-shot colour correction in prompt.
- Prompts: five public briefs range 172 → 17,664 visible characters; "one prompt" ≠ one pass (F1 author: Opus repeatedly rejected intermediate work). Record human prompts, internal tool/review passes and time-to-accepted separately.
- Three acceptance stages (visual-effects-fit.md): (1) brief + keyframes — purpose, what viewer must understand, size, duration, fps, shot/state changes, fixed text/brand, asset provenance, physical/factual constraints; approve storyboard + keyframe sheet before full render; (2) short motion sample — render hardest 2–4 s, inspect 12–24 neighbouring frames, occlusion, contacts, speed, loop seams, caption bounds; fix seeds and re-render a frame after seeking in different orders; bake/cache simulations; (3) full sequence + reproducible handoff — watch and listen entire film; duration, fps, resolution, text, levels, sync; deliver MP4 + editable project + render command + asset/service list + unverified claims. "Nine-frame tiles are a screening aid, not final acceptance."
- Per-task failure tests: product UI/brand — text bounds, brand fidelity, adjacent transition frames, arbitrary-time seeking, loop seam; explainers — every claim/formula/unit/pronunciation/full audio; abstract/loops/music — adjacent-frame strips, loop closure, beat alignment, repeat-render same t in different seek orders; 3D — operate scene, vary camera, measure fps, intersections, asset provenance; stylized/character — pose, occlusion, expression, proportions, texture consistency across neighbouring frames; physics — conservation/reference trajectories, interpenetration, baked caches. Disambiguate effect names first ("liquid metal", "magnetic field", "shattering" = styling vs physically correct).
- Production brief template (production-brief.md): Goal & delivery (audience + one thing to understand/feel; placement, duration, aspect, resolution, fps, language; acceptance owner; deliverables; must-remain-exact items) → Inputs & rights table → Who does what (Opus role; frame source per shot; audio/captions; human approvals) → Shots & visible states table (`Shot and time | Start state | Visible action/change | End state | Exact text, fact, or asset`) + continuity rules (character, product, camera, lighting, timing, loop seam) → Acceptance gates 1–3 with reviewer → Factual/physical claims → Actual work, cost, disclosure.
- Seven prompt templates (prompt-playbook.zh-CN.md, paraphrased): (1) zero-external-asset code animation — JS + Canvas 2D, N s, aspect; no external images/video/fonts/visual models; 6–8 shot storyboard with start/end, subject, action, caption, transition; one character design + limited palette; deterministic frames; render first 5 s sample checking text overflow, continuity, speed; list assets used. (2) educational — facts + sources first, per-shot script + diagram plan, Manim/Remotion + TTS, captions from same timeline; flag "narration not auditioned by model". (3) product promo — read repo, list 3 real capabilities, 5-shot storyboard each with one message + real UI evidence, Remotion, low-res preview for accuracy approval. (4) 3D — separate "build the scene" from "shoot the film": list objects, materials, lights, camera path, per-second events; grey-box + camera preview before final materials. (5) Opus as director, video model renders pixels — continuity sheet, first/last-frame descriptions per shot, per-shot prompts, generation log. (6) restyle existing footage — probe duration/aspect/fps/audio/subs, per-segment mapping plan, 10 s sample for sync. (7) short trigger for an existing skill — list programs/renderers/services/templates/cost sources the skill will invoke; low-res sample; check start/middle/end of each shot + caption/audio alignment.
- Cost: reported Haiku vs Opus $2.19 / $3.04 (bridge), Sonnet vs Opus $11.25 / $13.30, F1 Haiku executor $61.77 of $96.27 team (89.6% of 914.7M tokens) — not a ranking.

**Visual styles / presets**
- 13 classifier styles: Motion/UI, 3D render, Flat (vector) cartoon, Pixel art, Hand-drawn sketch, Paper cut-out/collage, Ink/paint (painterly ink/sand), Generative/abstract, Anime, Math diagram, Photoreal, Live action, Retro terminal/ASCII. 11 domains: games/interactive, ads/launches, AI about AI, education/science, short story, music video, history/culture, art/abstract, humor/meme, data viz, other.
- Seven production paths: code-drawn 2D; educational explainer; 3D/real-time graphics; existing-source transformation; external video-model pipeline; app/game capture; mixed/not established.
- Named exemplars: continuous-morph brief; paper-lightbox; crayon-book (Lemo); talking-head line-art redraw; halftone; GPU ray-marched pelican (1140 frames, 40 samples/frame, creator claim).

**Reusable scripts**
- Only list-maintenance tooling (`scripts/generate_*.py`, `check_color_modes.py`, `maintain.py`, `refresh_case_engagement.py`); requirements-charts.txt. Colour-study method reusable as a review idea: 9 frames → 32×32 → 21-bin vector (3 CIELAB lightness bands × neutral `C* < 18` or 6 HSV hue sectors); colorful pixel = HSV S ≥ 0.25 and V ≥ 0.15. Nothing directly needed for the skill.

**Verdict**
- Bring in: production brief template (esp. shots-and-visible-states table and must-remain-exact list); three acceptance gates incl. "hardest 2–4 s sample" and "re-render same t after different seek orders" determinism test; per-task failure tests; effect-name disambiguation; colour-mode spec (background lightness + primary + accent + per-shot colour check); prompt template 1 (zero-asset code animation) and 7 (short trigger → list what the skill invokes); disclosure/asset-provenance log. Also a reading list of sibling skills to mine (Lemo-Opuscar styles/DIRECTOR/TECHNIQUE, Papermotion, makevoid MV skill, Ucmp0001 video-production-skills, HyperFrames chains).

## guanmo-ai/awesome-ai-motion

**Repo / license**
- https://github.com/guanmo-ai/awesome-ai-motion — MIT (c) 2026 观默 / @guanmo_ai for original scripts; third-party works, assets and prompts remain creators' property (`THIRD_PARTY.md`).
- Curated case library + static gallery (`index.html`, https://guanmo-ai.github.io/awesome-ai-motion/) of motion made by AI-written code: 838 works in `data/cases.json` (source of truth; README, browse pages, bilingual `cases/<id>.md|.en.md` (1,676 files), and `prompts/<id>.txt` (114) are generated by `scripts/build.mjs`). Scope excludes live-action/real-person subjects and realistic digital humans even if code-made.
- AGENTS.md (maintainer rules, Chinese): cases.json is content source; preview with `PORT=4178 node scripts/serve.mjs` (localhost only); `discovery` = source verified/cataloguing pending, `catalogued` = done; full audiovisual review optional and separate; run `node scripts/build.mjs --check`, `node --test tests/*.test.mjs`, `check-release.mjs`, `check-target.mjs`; local-only research skill `.agents/skills/motion-source-research/SKILL.md` (not distributed).

**Skills & install**
- None distributed — not a skill repo. Skills/tools linked from cases (resource links, 121 works; github counts): `heygen-com/hyperframes` (4), `heygen-com/hyperframes-community-skills` (2; e.g. `skills/session-story` — hand-drawn room + character style, Apache-2.0), `JohnHeibel/ClaudeAnimationBase` (4), `alchaincyf/huashu-art-motion` (3), `charlie947/motion-graphics-skills` (2), `buildwithhanif/claude-animation-skill` (2), `cclank/lanshu-create-ai-presenter-video` (2), `Vincentwei1021/mg-styles-15` (15 MG styles), `FavioVazquez/showtime` (video-production toolkit, MIT), `lemomo-ai/lemo-opuscar`, `alexgreensh/anidoodle`, `DrishtantKaushal/IsometricAnimation`, `Leonxlnx/claude-launchvideo` (Tessel launch film: visual code + procedural soundtrack + render scripts, MIT), `ChetasLua/little-neighbourhood` (single-file, MIT), `WinterArc21/Battle-of-Austerlitz-Film` (web film engine + terrain + audio), `Aureliengmz/clearwater`, `JimLiu/taohuayuan` (Three.js journey), `haxzie/p-doom-ft-genmotion`, `wheresryan22/anatomy`, `okonio/felt-dot-gpt-vs-opus`.

**Engine & dependencies**
- 7 categories (counts): 3D & interactive 203; Product & marketing 161; Education & explainers 160; Motion design 111 ("Timing, typography, morphs and transitions"); Narrative films 84; Music & lyrics 63; Pixel art & characters 56.
- Tool mentions across case text (count of cases): three.js 98, Blender 59, Remotion 47, HyperFrames 35, "skill" 27, paper 24, Suno 23, ElevenLabs 21, Rive 20 (incl. Rive MCP), pixel 16, Canvas 13, SVG 13, WebGL 11, shader 11, ffmpeg 9, After Effects 8, Playwright 7, D3 7, CSS 7, particles 6, morph 6, isometric 5, kinetic typography 3, Web Audio 3, GSAP 3 ("opus writes the gsap timeline from the spec" + Playwright), WebGPU 3, GLSL 3, p5 2, Manim 2, Tone.js 1. Prompt status: 506 unknown, 235 brief, 97 original.
- Recurring render pipeline in top prompts: one HTML file → `window.seek(t)` computes every style → Playwright headless Chrome → N subframes per frame blended with ffmpeg `tmix` for motion blur → H.264 yuv420p 60 fps; numpy beat analysis.

**Key rules & numbers**
- Most-bookmarked "One shape, a seamless UI morph loop" (@twoclipping, 19,303 bookmarks, 14 s) prompt structure `<inputs> <direction> <structure> <build> <gotchas> <start>`:
  - inputs: 8–12 UI states, B/W or one accent, royalty-free song ~120 BPM (Mixkit).
  - direction: "Dribbble-level UI motion. One shape, never cut" — same element morphs size, radius, colour while content swaps with short blur; cursor drives every change with real clicks/drags; light warm-gray canvas, B/W components, one UI font (Geist); "Springs everywhere, a tiny overshoot at most"; camera zooms so each state fills frame; last frame = first frame (loop). **Banned:** bouncy easing, particle bursts, glows, gradients on UI chrome, mismatched icon strokes, dead time, anything template-looking.
  - structure: 120 BPM, 7 bars, "something happens on every beat"; chain button → loader → check → dynamic island → player → scrub → volume slider stretch past max → toggle on beat → liquid tab indicator → self-drawing chart → ⌘K → toast → button.
  - build: 1440×1440 single HTML; all styles computed in `seek(t)` — no CSS transitions, timers, or state between frames; **springs are closed-form step responses; a value that changes target many times = sum of one spring per change**; tab indicator edges on different springs (leading edge stretches ahead); drags = direct manipulation then spring back from release point; numpy beat grid, start on downbeat; place UI sounds by measured peak; Playwright 4 subframes/frame + ffmpeg tmix → 60 fps; render one frame per beat first.
  - gotchas: never `will-change` on anything the camera scales (blurry text); swapped text inside morphing container needs its own enter/exit timing; last frame identical to first incl. cursor position and speed.
  - start: "Ask me for the inputs, then show me the state list on the beat grid before you write any code."
- "Beat-Synced Product Motion Ad" prompt: inputs (product + one-line promise, 3–5 UI moments, one accent, 10–20 owned vertical clips, song with clear drop); direction "High-end minimal. One idea per shot, lots of empty space, one accent color, one clean sans (Geist or Inter) with tight tracking. Masked type reveals, match cuts, one smooth camera language… No full stops in on-screen text." **Banned:** shockwave rings, particle bursts, RGB split, camera shake, lens flares, neon glows, grid floors, flashing backgrounds, bouncy easing. Structure 10 bars at 120 BPM, 2 s each (hook word-by-word on beats → hook word morphs into UI → drop: circle opens out of button into dark scene → one move per bar … logo reveal → fade to black). Build: 1920×1080, `window.seek(t)`; real video as 30 fps JPEG sequences swapped per frame, seek awaits image decode; numpy tempo/beat/energy/drop calibrated to real kicks; every cut on a downbeat, every UI hit on a beat; 3 subframes at t−, t, t+1/240 s blended via tmix; place SFX by measured peak not file start; loudnorm −14 LUFS; probe ≥ 20 frames before full render. Gotchas: never set opacity/filter on a `preserve-3d` element (flattens; fade wrapper); measure element positions at runtime for match cuts; commercial-use licences only.
- "MakerMap" prompt (rules variant): one HTML, one canvas, one `draw(t)`; content enters after container starts morphing and leaves before next morph; "Never fade black directly into the accent color. Move an accent element between states instead"; contact sheet one frame per beat first; render 60 fps averaging 6 subframes; export all aspect ratios in parallel.
- "Pixel wizard" prompt: 128×96 logical canvas, integer-scale blit, `imageSmoothingEnabled = false`, `image-rendering: pixelated`; integer coords only, no anti-aliasing/gradients/shadowBlur; fixed ~24-colour palette; ~24×32 px sprite; animate parameters smoothly then quantise to grid for 8–12 fps pixel feel at 60 fps; state machine IDLE → CHARGE → CAST (1–2 px shake) → RECOVER; pooled allocation-free particles stepping palette index white → magic → dark; 1 px rim light.
- Recurring short-prompt meme (8 cases "showreel", 7 "go all out"/"incredible motion designer"): "make a dynamic N-second motion graphics video that shows what an incredible motion designer you are, like it's your showreel for a résumé. go all out." — variants add aspect, "s tier sound design, no synth", original piano score, 1080p mp4.
- Editorial takeaways (case `guide` fields, 28): separate copy from motion structure (replaceable text file) but re-check transitions after every text swap; compare visual directions first, then refine with real product context; one beat file for visuals and music; supply real material first and label sources; read the actual product before narration timing; brand context + real UI + beat grid as constraints; carry one character feature across scenes as visual anchor; constrain resolution + palette before animating pixel characters; keep silhouette + expressions consistent across style changes; problem → offer → process → proof → name in 30 s (five-scene business explainer); intuition before math; real product data in continuous UI morph; lock song + lyrics first; choose lyric treatment before timing lines; let poster elements cross the frame for depth; explicit morph + rendering constraints give consistent rhythm.

**Visual styles / presets**
- Named looks across cases: Dribbble-level UI morph (warm-gray, B/W, Geist, springs); high-end minimal product ad (one accent, empty space, masked type, match cuts); liquid glass + shape morphs; halftone launch film; 16-bit pixel sprite; paper cut-out / paper texture; hand-drawn room + character (HyperFrames session-story); felt character; isometric; kinetic typography; strategy-game-style UI (Wareflow); working-machine anatomy illustrations; transparent CD case 3D product; line art with bilingual captions; watercolour memory; 15 MG styles (mg-styles-15); Pip through twelve visual styles (Remotion + SVG).

**Reusable scripts**
- Repo scripts are catalogue tooling only: `scripts/build.mjs` (generate README/browse/cases/prompts from cases.json, `--check`), `serve.mjs` (local gallery on 127.0.0.1:4178), `check-media.mjs`, `check-release.mjs`, `check-target.mjs`, `curation.mjs`, `metrics.mjs`, `privacy.mjs`, `catalog-privacy.mjs`, `package-site.mjs`; `tests/*.test.mjs` (node --test). Nothing to port; `prompts/*.txt` (114 public creator prompts) is the reusable corpus.

**Verdict**
- Bring in: the XML-sectioned prompt/brief shape (`inputs / direction / structure / build / gotchas / start`) with an explicit **Banned** list as the skill's intake template; closed-form spring step responses summed per target change (pure-in-t springs for HTML/GSAP-free seek); dual-spring edges for stretch; subframe motion blur (3–6 subframes, ffmpeg tmix) at 60 fps; "frame per beat" contact sheet before full render; SFX placed by measured peak; real video via JPEG sequences with awaited decode inside seek; gotchas (no will-change under camera scale, no opacity/filter on preserve-3d, text inside morph needs own timing, loop seam incl. cursor velocity, don't fade black straight into accent); pixel-art constraint recipe as a style preset; HyperFrames/Remotion/three.js as the dominant engines to support; a curated link list of sibling skills (hyperframes-community-skills, huashu-art-motion, motion-graphics-skills, mg-styles-15, showtime) for later mining.


---


---

# Cross-repo synthesis

## 1. All distinct visual styles found

Grouped by family. Each entry gives the source and the defining traits as written in that source. Hex values are given in the per-repo sections.

### Paper, print and hand-made
| Style | Source | Defining traits |
|---|---|---|
| Cut paper | cth9191/animate | Torn-edge paper shapes, soft drop shadows, grain, crayon fills, patterns (stripes/dots/gingham/wood). Paper `#fbf6ea`, ink `#2a1d18`; orange `#ec7a4f` reserved for the hero. Motion on 2s, morph bridges through torn holes. |
| Crosshatch | cth9191/animate | Boiling ink line, crosshatch + coloured pencil clipped in shapes, stipple. Day paper `#f4ecd9` and a night navy `#0c0d1c`. Terracotta `#d97757` hero. On 2s. |
| Risograph | cth9191/animate | Three inks, teal key / fluoro pink / yellow on paper `#f2ece3`. No black or white ink, overprints only. Screen angles 15/75/45°, misregistration, plate wear. No gradients, shadows or blur. |
| Sketchbook | cth9191/animate | Graphite + one terracotta accent on a dot-grid page (spiral, coffee ring). Pencilled, then inked, then coloured. Hand fonts. 30fps/112.5 BPM. |
| Pixel art | cth9191/animate; guanmo "pixel wizard" | True low-res, nearest-neighbour upscale ("resolution tells time"). PAL16 / 4-colour handheld palette, Bayer dither, 5×7 font, whole-pixel moves, blink not fade, no zoom. |
| Vox documentary | charlie947 vox-explainer | Red `#B8312A`, cream, paper, navy, yellow accent. Torn paper cards, halftone, grain, edge-only colour fringe. Bold condensed blocks. Stepped on twos at 24 fps. Score required. |
| Vox-explainer card style | nateherkai style-library | Paper `#efe9dc`, ink `#17130e`, one blue `#37BDF8` per beat. Newsprint fibre, blueprint grid, halftone cutouts with sticker stroke, hand arrows. Fraunces/Archivo/Caveat. `back.out(2.2)`, `steps(6)`. |
| Textured editorial (storybook science) | buildwithhanif | Paper `#F3EEDD` + diagonal light bands, ink `#1E1612` 2.6–3.4 px, no boil, blue construction guides, material recipes (sun, night hatch, soil, chitin). |
| Brush ink + watercolour | buildwithhanif | Fibre paper, tapered brush that boils at 10 fps, blooming multiply washes, one red accent, self-writing lettering. |
| Line doodle | buildwithhanif | Black 5 px line on cream, one red accent, drawn on by length, fills fade after. |
| Hand-painted watercolour (Clawd) | JohnHeibel x2 | p5.brush washes + ink, paper under, grain over, boil at 12 fps, no text, no 3D projection, soft palette (paper `#F3EBDC`, clay `#D97757`). |
| Papercut caption / chalkboard / brush sumi-e / ransom / graffiti | heygen embedded-captions | Caption identities (35 total). Papercut uses steps(2) at a ~5 fps wobble. |
| biennale-yellow, cartesian, cobalt-grid, code-editorial, editorial-forest | heygen frame-presets | Editorial paper grounds with hairlines and serif + mono. Each has signature marks (compass rings, graph-paper grid, ✱ spike, monogram stamp). |

### Editorial, Swiss and poster
| Style | Source | Defining traits |
|---|---|---|
| Swiss Pulse | heygen / nateherkai | 12-col grid, numbers 80–120 px, count-ups, hard cuts, "nothing floats". `#1a1a1a`/white + `#0066FF`. `expo.out`/`power4.in`. |
| Velvet Standard | heygen / nateherkai | Premium negative space, thin uppercase at 0.15em, `sine.inOut`, 1.2 s entrances, 3 s holds, navy/gold. |
| Deconstructed | heygen / nateherkai | Brody-style angled slams, scramble-then-snap, scan-lines/glitch/grain, rust `#D4501E`, `back.out(2.5)` + `steps(8)`. |
| Maximalist Type | heygen / nateherkai | Scher-style type filling 50–80% of frame, 2–3 s scenes, red `#E63946` + yellow `#FFD60A`, Anton. |
| Shadow Cut | heygen / nateherkai | Noir near-mono + blood red `#C1121F`, slow push-ins, "the pause before the hit", vignette + grain. |
| blockframe, bold-poster, broadside, coral, creative-mode | heygen frame-presets | Neo-brutalist and poster: 4 px borders, hard offset shadows, star bursts, Shrikhand/Bebas/Archivo Black, hatch at 6%, zero radius. |
| Fintech "precision instrument" | AbubakrChan v1 direction | Visible Swiss grid, mono + one signal colour, no texture or glass, orthographic pans snapping to columns. |
| Math (manim) | cth9191/animate | Bg `#0E0E10`, manim palette, fills at 14–35% of stroke colour, Cambria/Consolas, Write 0.7–1.0 s, still camera, on 1s, no texture. |
| Isometric | cth9191/animate | 2:1 dimetric, 97% white faces, 2 px hairlines, one dark accent per frame, diagonal wave keys `(i+j)*0.028` s, no shadows/grain/colour. |

### UI, product and Apple-like
| Style | Source | Defining traits |
|---|---|---|
| One shape, never cut (Dribbble UI morph) | AbubakrChan v2; guanmo (19k-bookmark prompt); Barty-Bart motion-broll; howseen | Light warm-gray canvas, B/W components, one accent, Geist, closed-form springs, cursor drives changes, camera fills each state, perfect loop. Bans: bounce, particles, glows, gradients on chrome. |
| Calm homepage demo | Barty-Bart explainer-default | `#F7F7F8`, accent `#2E6BFF`, silk gradient bands, "nothing bounces", springs z ≥ 0.95, camera pushes into title lines. |
| Dark iOS one-take | Barty-Bart explainer-engaging | `#0C0C0E` + dot grid that moves with camera, `#0A84FF`, hero white, parabola physics, no cuts. |
| Showreel / HUD | Barty-Bart explainer-high-energy; nateherkai motion-showreel | Ink `#0B0B10`, accent `#FF4F1A`, cream, electric blue. Corner brackets, `SCENE 02/07`, timecode, grain, vignette. 128 BPM. |
| Apple keynote / launch film | charlie947 apple-launch-film + "Apple-style default" | Notch grows into widgets, gradient wallpaper per scene, `#F5F5F7`, frosted glass with 1 px bright edge, squircles, system colours, springs on w/h separately. |
| SaaS launch day | charlie947 launch-video | Frosted liquid-glass panels, slow push-ins, prompt typed live, 7-beat 45 s sheet. |
| Kallaway "aurora glass" | nateherkai style-library | `#0A0E14`, aurora bloom `#37BDF8` from bottom-centre, glass `rgba(255,255,255,.055)` + `blur(22px)`, Plus Jakarta Sans, glide + bloom. |
| Left-glass popout / dark graph paper | nateherkai style-templates | Face-cam + left frosted panel; near-black scanner-grid 8 s ambient loop. |
| Infinite (sizzle) | nateherkai MOTION_PHILOSOPHY | 90% black, perspective grid floor, crosshairs, liquid glass, chrome text, ~1.5 s scenes, light as brand. (Conflicts with capture rules.) |
| EffortVideo / "Claude-like" warm dark | whaleyxbt; haidrrrry warm editorial | `#141413` ground, cream text, coral `#D97757` single accent, Instrument Serif + Inter + JetBrains Mono, grain + vignette + drifting dot grid. |
| Dark tech / warm premium / clean light | haidrrrry themes | Base `#0A0A0F` + violet hero `#7C3AED` + cyan; `#1A120B` + amber; `#F7F5F2` + one accent. |
| blue-professional, capsule, daisy-days | heygen frame-presets | Cream + cobalt single accent; candy pills with offset shadows; pastel hand-drawn ornaments. |
| Howseen | howseen-ai | Off-white or ink, sky `#38bdf8`, lime, orange; Geist/Archivo variable squeeze/Instrument Serif. |
| Terminal as theatre / thumb-first mobile / macro daylight DTC / argument-then-evidence B2B | AbubakrChan v1 directions | Worked directions shown as distance, not presets. |

### Generative, 3D and atmospheric
| Style | Source | Defining traits |
|---|---|---|
| Data Drift | heygen / nateherkai | Anadol-style particles forming numbers, micro→macro, purple + cyan, thin sans, `sine.inOut`. |
| Soft Signal | heygen / nateherkai | Intimate warm cream, amber/rose/sage, lowercase, never snaps, slow drifts. |
| Folk Frequency | heygen / nateherkai | Festive pattern + repetition, hot pink/cobalt/yellow/emerald, `back.out(1.6)`/`elastic`. |
| Night-sky particle number | charlie947 milestone-reveal | ~3,200 points gather into the number, thin accent underline, no confetti. |
| Cinematic neon 3D title | charlie947 title-sequence-3d | Rainy night street, low-poly, wet reflections, neon-sign logos with subtle bloom, slow dolly. |
| Faceted low-poly poster | buildwithhanif | Lit triangles 50–75 px, layered fades, 6-step `RAMPS` (canyon, dusk, mesa, forest, ice, water). |
| 3D extruded type around live action | buildwithhanif | Glyphs on a cylinder around a person matte, 0.34 rad/s spin. |
| Three.js sims (crawlers, dossier, rocket engine) | whaleyxbt web-sims | UnrealBloom .85/.55/.62, cutaways, fly-throughs, HUD `#f2b632`. |
| Shader looks | heygen registry | Aurora, plasma, nebula, liquid-metal, chrome-orb, mesh-gradient, halftone-field, voronoi, thin-film, holographic, marble, water, frost, starfield. |

### Palette banks (not styles, but pick-by-mood)
- heygen/nateherkai: bold-energetic, clean-corporate, dark-premium, jewel-rich, monochrome, nature-earth, neon-electric, pastel-soft, warm-editorial (8 rows × 5 hex each).
- LottieFiles: motion personalities Playful / Premium / Corporate / Energetic (timing + overshoot, no colour).
- Lists only: Lemo-Opuscar (43 styles), mg-styles-15 (15 MG styles), athemeroy's 13-style classifier. These are not cloned and are worth mining next.

## 2. Consolidated hard rules

These are the rules that 3 or more repos agree on, or that one repo states with measured evidence. The source tags are short names.

### Determinism / engine contract (all engines)
1. Every frame is a pure function of t: `seek(t)` / `renderFrame(t)` / `useCurrentFrame()` / one paused GSAP timeline. No `Math.random` (use a seeded mulberry32 or hash), no `Date.now`/`performance.now`, no timers, no CSS `transition`/`animation`, no carried state between frames. Source: every engine repo.
2. Precompute history-dependent values once at load (sims, camera lag, physics) at 60–240 Hz and read them in `render(t)`. Source: Barty-Bart, whaleyxbt, guanmo.
3. Loops are finite. HyperFrames: `repeat:-1` only under a finite root, or compute `ceil(dur/cycle)-1`. Seam: `seek(duration) == seek(0)` in **position and velocity** (cursor included), and the audio tail folds onto the start. Source: heygen, nateherkai, Barty-Bart, AbubakrChan, howseen, charlie947.
4. Capture hygiene: wait for `document.fonts.ready` plus `window.ready`, pause `getAnimations()`, wait 2 rAF after each seek, use deterministic Chromium flags, and use ANGLE/SwiftShader for WebGL (headless WebGL renders black otherwise). Prove determinism by rendering frames in and out of order and comparing. Source: howseen, cth9191, buildwithhanif, athemeroy.
5. Animate transforms and opacity only (plus filter). Never width/height/top/left. No `will-change` on camera-scaled nodes (it blurs text). No opacity/filter on `preserve-3d`. Don't tween `display`/`visibility` on HyperFrames clips. Source: gsap, heygen, AbubakrChan, guanmo, Barty-Bart.
6. Remotion specifics: `interpolate` clamped on both sides; fps from `useVideoConfig()`; `perceptual-scale` on scale; `TransitionSeries` shortens total duration; Studio first, render only when asked. Source: remotion-dev, haidrrrry.
7. Frame 0 is never empty or black (thumbnail/autoplay). Open mid-action. Source: whaleyxbt, buildwithhanif, howseen, nateherkai.

### Easing and springs
8. Never linear for spatial motion. Linear is only for rotation, drift, grain, timers and progress. Source: all.
9. House entrance curve is ease-out-expo `cubic-bezier(0.16,1,0.3,1)`, which ≈ GSAP `power3/expo.out`. Exits use ease-in. Moves between positions use in-out (`bezier(0.65,0,0.35,1)` or `(0.83,0,0.17,1)`). Source: remotion-dev, haidrrrry, whaleyxbt, heygen, nateherkai.
10. Springs are closed-form step responses. A value with many targets is a sum of one spring per change. This is seek-safe in every engine. Source: AbubakrChan, Barty-Bart, cth9191, howseen, guanmo, heygen `springEase`.
11. Damping: ζ≈1 for camera and big type; ζ 0.72–0.9 for UI (1–5% overshoot); bouncy (ζ<0.6) only for an explicitly playful register, and one hero moment per video at most. Source: heygen, AbubakrChan, howseen, whaleyxbt, LottieFiles.
12. Reference spring presets (k/d): snappy 320/30, smooth 170/26, heavy 90–120/19–24, playful 180–260/12–14 (cth9191 ≈ howseen). Remotion: `{damping:200}` no-bounce; haidrrrry snappy 14/160/0.6, smooth 20/90/1, bouncy 11/170/0.7. Remotion→GSAP: `{12,100}`→`back.out(1.4)`.
13. Use about 3 easing characters per film. Vary the start time, not the curve.

### Timing and pacing
14. Exit ≈ 50–75% of entrance. Where the scene uses transitions, exits are banned except in the last scene ("the transition is the exit"). Source: heygen, nateherkai, whaleyxbt, LottieFiles, haidrrrry.
15. Stagger total ≤ 500 ms. Words 55–90 ms, list items 0.1–0.25 s. Order by importance. Source: heygen, LottieFiles, whaleyxbt, howseen.
16. Something new every 2–4 s. No still stretch > ~1 s except the final hold. No dead air. But build in deliberate stillness: hit → hold 15–20 frames, plus 0.3–0.75 s of stillness before the climax. Source: cth9191, howseen, haidrrrry, heygen.
17. Reading time: hold ≥ 1 s for a short phrase, plus ~0.25 s per word beyond three; captions ≥ 0.7–1.25 s at ≤ 3.5 words/s; "3 s on screen must read in 2"; text does not move while it is being read. Source: whaleyxbt, cth9191, howseen, heygen.
18. Scene phases: build 0–30%, breathe 30–70%, resolve 70–100% (LottieFiles: setup 20–30 / action 30–40 / resolution 30–40).
19. Beat grid: `framesPerBeat = fps*60/BPM`. Cuts and morph centres sit on 8ths. Hard hits are 0 ms `set`s; easing a hit kills it. Lead visuals 40–190 ms before the beat or word. SFX goes 2–3 frames (~0.03 s) before contact. Trust a measured grid only when the music is rhythmic. Find the drop by band energy. Source: heygen, cth9191, haidrrrry, howseen, buildwithhanif, AbubakrChan.
20. Narration: 2.2–2.5 words/s. Beats start ~0.3 s after the previous line. The visual lands within −0.2…+1.8 s of its anchor word (long-form), or ±2 frames (short-form). Source: heygen, nateherkai, cth9191.

### Composition, type and colour
21. One accent colour that means one thing, 60/30/10. One hero/focal element per frame. Glow only on the hero, if at all. Source: haidrrrry, whaleyxbt, howseen, cth9191, AbubakrChan, charlie947.
22. No pure `#000`/`#fff`. Tint toward the accent and lift blacks. No full-screen linear gradients on dark (they band under H.264). Source: heygen, nateherkai, AbubakrChan, JohnHeibel.
23. Video type minimums (1080 wide): headline ≥ 60–84 px (hero 80–140), body ≥ 20–44 px, labels ≥ 16–34 px, nothing under 28 in math/explainer styles. Phone test at 200–360 px wide. Display tracking −0.02 to −0.05 em. Weight contrast 300 vs 900. At most 3 families (display + UI + mono). Source: heygen, remotion-dev, haidrrrry, whaleyxbt, charlie947, cth9191.
24. Safe areas: title-safe 80% (10% inset); 9:16 phone-safe roughly x 60–940 / y 250–1500 (variants: y 200–1600, y 360–1420, keep out of right 120 px and bottom ~20%); content ≥ 60 px from edges. Source: heygen, cth9191, charlie947, AbubakrChan, nateherkai, whaleyxbt.
25. Formats come from one timeline via a layout function. Never crop 16:9 into 9:16. Source: cth9191, howseen, AbubakrChan.
26. Banned "AI tell" defaults (union): gradient/chrome text, purple→blue or cyan-on-dark neon, centred title on a gradient, everything fading in with `y:30, opacity:0`, identical card grids, left accent stripes, glows on UI chrome, generic particle bursts, typewriter text (except a live prompt), bouncy easing by default, emoji as icons, lorem ipsum, stock icons, logo sting as the only ending, idle wobble/breathing loops (heygen doctrine; haidrrrry and LottieFiles disagree, see conflicts), equalizer bars/waveforms for audio-reactive work, pie charts and chart libraries. Banned fonts (heygen list): Inter, Roboto, Open Sans, Noto Sans, Lato, Poppins, Outfit, Sora, Playfair, EB Garamond, Bodoni Moda, Syne…
27. Truth: every number, name, logo and testimonial on screen comes from an approved facts list (`facts.md`). Illustrative data is labelled "Example data". Logos are never redrawn from memory. Source: charlie947, AbubakrChan, howseen, Barty-Bart, cth9191, nateherkai.

### Transitions and continuity
28. The vector law: an exit sets the next entry's axis, direction and speed (on Z, the sign of d(scale)/dt). Cut mid-motion at peak velocity. Use one dominant direction per film. Carry a physical object across the cut. Seam blur ~10 px for text and 18–20 px full-frame. Source: heygen (cut-the-curve), howseen, nateherkai.
29. Use 2–3 transition types per film, with one primary for 60–70% of cuts. Transitions are objects (flood, morph, iris from an on-screen dot), not generic wipes. Source: heygen, Barty-Bart, whaleyxbt, JohnHeibel.
30. Camera: map a world point to a screen point, interpolate zoom in log space, and never zoom in then out back to back. Source: cth9191, AbubakrChan, howseen.

### Audio
31. Never deliver silent unless asked. Sound is arithmetic: measure everything and never say "it sounds good". Report whether audio was heard or only measured. Source: haidrrrry, Barty-Bart, cth9191, AbubakrChan, whaleyxbt.
32. Each SFX goes at its own measured peak. One sound per event, varied takes, no whoosh on every cut. One riser and one impact per video. Pitch rises with progress and resolves in key. Continuous motion stays silent. Source: whaleyxbt, howseen, AbubakrChan, Barty-Bart, nateherkai.
33. Silence before the payoff (0.5–4 s, 15–35 dB drop), then the loudest hit. The busiest moment is not the loudest. Source: cth9191, buildwithhanif.
34. Mix priority VO > SFX > music. Bed 12–22 dB under VO, ducked 8–12 dB. Master on the **exported file**: two-pass loudnorm to **−14 LUFS, ≤ −1 dBTP** as the default social target (see conflicts for −16).

### Process / QA loop
35. Brief → story beat table → 2–4 style frames → storyboard (approved) → build → stills contact sheet (one per beat) → low-res moving draft → full render → measured QA → one question ("render or change?"). Source: cth9191, heygen, howseen, Barty-Bart, buildwithhanif, whaleyxbt.
36. Review artefacts: beat contact sheet, contiguous frame strip across every transition, crop on faces/hands/contacts, phone-scale sheet (1 fps at 360 px), frame-diff pop/flash scan, loop position + velocity check, text-collision check, LUFS/TP readout, waveform with beat lines. Source: cth9191, howseen, JohnHeibel, whaleyxbt, nateherkai, buildwithhanif.
37. Critic ≠ builder: a separate read-only critic scores 1–10 on hook, readability, motion, variety, composition, accuracy and sync. Fix shots ≤7, keep shots ≥9, repeat until all are ≥8. "Don't claim a fix you haven't re-rendered and looked at." Every note becomes a rule. Source: howseen, whaleyxbt, nateherkai, cth9191.
38. Never overwrite a good render. Version every output and keep the previous version. Source: buildwithhanif, AbubakrChan, charlie947.

### Conflicts to resolve in motion-studio
| Topic | Positions | Recommendation |
|---|---|---|
| Loudness | −14 LUFS/−1 dBTP (AbubakrChan v1, cth9191, howseen, whaleyxbt, nateherkai playbook); −15/−0.5 no limiter (AbubakrChan v2); −16/−1.5 (Barty-Bart explainers, buildwithhanif); −16/−4 TP (Barty-Bart sound-effects); −21 (whaleyxbt sims music) | Per-platform table: social/short-form −14/−1; YouTube long-form or narrated −16/−1.5; loopable clips skip the limiter. Always measure the exported MP4. |
| Idle motion | "No idle wobble" (heygen doctrine) vs breathe `sin(frame/22)*0.015` (haidrrrry), "something alive in the hold" (charlie947, LottieFiles, buildwithhanif) | Default: holds are owned by a purposeful micro-action. Allow low-amplitude breathing only in character/illustration presets. |
| Synth vs library SFX | Synthesise in code (cth9191, buildwithhanif, whaleyxbt, AbubakrChan v2, Barty-Bart explainers) vs "never synthesise" (Barty-Bart sound-effects) | Ship both: `synth` for zero-asset pieces and `library` (CC0/Mixkit) for realism. Measurement is mandatory for both. |
| Frame stepping | On twos at 24 fps (charlie947, cth9191 paper styles, buildwithhanif) vs smooth 60 fps + subframe blur (howseen, Barty-Bart, AbubakrChan v2) | Per-preset `frameStep` (1 or 2) and `fps`. The camera always runs on ones. |
| Fonts | heygen bans Inter/Playfair/EB Garamond; Barty-Bart, howseen, charlie947 default to Inter/Geist | Ban as hero/display only. Allow Inter/Geist for UI-mock text in product presets. |
| Exits | "Exits banned, transition is the exit" (heygen) vs "exits exist and are faster" (haidrrrry) | In multi-scene films the transition is the exit. In single-scene stings and loops, exits are ~50–75% of entry. |
| Remotion editing | Inline `interpolate` for Studio editability (remotion-dev) vs a single `theme.ts` (haidrrrry) | `studioEditable` switch. Default to theme tokens. |
| Entry vs exit duration on seams | heygen doctrine exit ≈ 75% of entry vs cut-the-curve entry ≥ exit | These agree: seams use a short exit with a longer entry. |

## 3. Recommended file layout for the unified skill

```
motion-studio/
├── SKILL.md                      # router (<500 lines): intake → pick engine → pick preset → pipeline gates → QA. Trigger terms in description.
├── .claude-plugin/plugin.json    # {"name":"motion-studio","skills":"./"} (gsap-skills pattern); llms.txt index with trigger terms
├── doctrine/
│   ├── determinism.md            # pure f(t) contract, seeded RNG, precompute, loops, capture hygiene, seek-order test
│   ├── easing-springs.md         # bezier set, closed-form spring (ζ/response table), preset k/d table, cross-engine ease map
│   ├── timing-pacing.md          # durations by energy/element, stagger budget, reading time, build/breathe/resolve, beat-grid math
│   ├── motion-doctrine.md        # vector law, current, carriers, cut-the-curve seam catalog, transition budget, camera log-zoom
│   ├── composition-type.md       # type minimums, safe areas per platform, one-accent, layers/focal points, banned fonts
│   ├── banned-defaults.md        # the union "AI tell" list + data-viz bans + audio-reactive "never add"
│   ├── truth.md                  # facts.md, approved figures, example-data label, logo provenance
│   └── ui-micro-motion.md        # LottieFiles personalities, Disney-12 numbers, durations by element (UI only)
├── process/
│   ├── intake.md                 # questions in batches, brand-intake → brand.md + MOTION.md (ASK ME), 11 direction dials, 3-directions-kill-2
│   ├── brief-template.md         # <inputs/direction/structure/build/gotchas/start> + Banned list; shots & visible states table
│   ├── story-formats.md          # cth9191 FORMATS + beat-type table, launch 7-beat, Reel 30 s, logo sting 5 s, vox, newsletter
│   ├── storyboard-template.md    # beat sheet (end state, camera, exposure, cue), reads-timing, STORYBOARD.md format
│   ├── review-loop.md            # sheets/strips/crops/phone, critic-agent rubric ≥8, report rules, every-note-becomes-a-rule
│   └── parallel-production.md    # orchestrator + one-file-per-subagent chapters (PDoom, cth9191)
├── engines/
│   ├── html-canvas.md            # window.VIDEO + seek(t) + ?render + window.ready + buildAudio(ctx); library seek adapters (GSAP, WAAPI, Lottie, anime, Theatre)
│   ├── remotion.md               # remotion-dev rules, theme tokens, TransitionSeries math, effects/SFX lookup, render/transparent flags
│   ├── hyperframes-gsap.md       # composition contract, __timelines, lint gotchas, CLI loop, shader-transition names, GSAP API essentials
│   ├── threejs-sims.md           # SIM.render(t), stage3d bloom/material lessons, director auto-edit
│   └── port-map.md               # Remotion ↔ HyperFrames ↔ seek(t) API/ease/spring table + SSIM parity check
├── audio/
│   ├── audio-doctrine.md         # event→sound map, levels, silence-before-payoff, key/pitch, platform loudness table
│   ├── beat-sync.md              # beat/drop detection trust rules, song offset to land drop, cue placement by peak
│   └── voiceover-captions.md     # word timings, anchor windows, caption specs (1–3 word chunks, sizes, safe zone)
├── presets/                      # one folder per look: STYLE.md (palette hex, type, texture, motion tokens, frameStep, bans, frame checklist) + tokens.json + sample.png
│   ├── _schema.md                # DESIGN.md contract: Style Prompt / Colors / Typography / Motion / Transitions / Audio / What NOT to do
│   ├── paper/  (cut-paper, crosshatch, riso, sketchbook, vox-documentary, textured-editorial, brush-watercolour, line-doodle)
│   ├── editorial/ (swiss-pulse, velvet-standard, deconstructed, maximalist-type, shadow-cut, math-manim, isometric, + frame-presets)
│   ├── product/ (one-shape-morph, calm-demo, ios-one-take, showreel-hud, apple-keynote, aurora-glass, warm-dark-coral)
│   ├── generative/ (data-drift, soft-signal, folk-frequency, particle-number, neon-3d-title, low-poly, pixel-art)
│   └── palettes/ (9 banks + OKLCH derivation)
├── recipes/
│   ├── effects.md                # charlie947's 16 effects on the 8 s clock + motion-broll interaction vocabulary + heygen blueprints index
│   ├── transitions.md            # seam recipes (cut-the-curve, zoom-through, waterfall, flood, iris, brush wipe) with numbers
│   └── grade-texture.md          # grain (12 Hz reseed), vignette, mesh, light leak, halftone; no blend modes in capture
├── lib/                          # engine-neutral JS, pure functions of t
│   ├── springs.js                # closed-form spring, track (sum per change, loop residue), edge-split
│   ├── ease.js                   # bezier set + manim smooth + exposure()/onTwos
│   ├── rng.js, camera.js         # mulberry32/hash; camOf world→screen, log-zoom keys
│   ├── cursor.js, odometer.js    # lean/trail/press kinematics; carry-formula digit roll
│   └── timeline.js               # timeline.json loader + band()/prog() helpers (whaleyxbt)
├── scripts/
│   ├── render.mjs                # Playwright: parallel workers, subframe 180° blur, adaptive subframes, no blur across cuts, --stills, font-load warning, resumable atomic frames
│   ├── sheet.mjs                 # beat/strip/crop/crop-at/phone sheets from page or MP4
│   ├── review.mjs                # pops/flash scan, loop pos+vel, cut-grid check, dead beats, textcheck (traced fillText)
│   ├── beats.py                  # tempo/downbeat/kick/drop map → beats.json (whaleyxbt beats.py + cth9191 beats.mjs)
│   ├── sfx/                      # synth generators + mixer + BS.1770 loudness (whaleyxbt sfx/), plus library manifest (Barty-Bart CC0 kit)
│   ├── master.sh, verify-cue.sh  # two-pass loudnorm + limiter; measure windows in the delivered file
│   └── deliver/                  # reel-export (bt709/tv, ffprobe gate), loop-cover GIF, multi-format layout check
└── templates/
    ├── piece-html/               # single-file seek(t) starter (VIDEO, seek, ?render, buildAudio)
    ├── piece-remotion/           # Root + theme.ts + Layers (BgMesh/Grade/Grain/Vignette) + Motion (Entrance/WordReveal)
    ├── piece-hyperframes/        # composition skeleton + paused timeline + transitions block
    └── BRIEF.md, STORYBOARD.md, facts.md, MOTION.md, timeline.json
```

### Licensing notes for building it
- Code under MIT or Apache-2.0 can be adapted with attribution. Keep NOTICE text for heygen material (Apache-2.0).
- remotion-dev/skills has no license file. Paraphrase its rules and link to the docs rather than copying the text.
- PDoomVideo has no license. Reuse patterns only.
- AbubakrChan sample films and Cheerful branding are explicitly not licensed.
- athemeroy is CC BY 4.0. Attribute it if the brief template or gates are quoted.
- The Mixkit SFX licence forbids redistribution. Download at runtime as Barty-Bart does and keep only the CC0 kit in-repo.

### Next sources worth cloning (referenced but not surveyed)
lemomo-ai/lemo-opuscar (43 styles with STYLE/DIRECTOR/TECHNIQUE), Vincentwei1021/mg-styles-15, francozanardi/papermotion, heygen-com/hyperframes-community-skills, alchaincyf/huashu-art-motion, Leonxlnx/claude-launchvideo, FavioVazquez/showtime, Ucmp0001/video-production-skills, emilkowalski/skills (apple-design).
