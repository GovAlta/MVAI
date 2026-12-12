# Community GSAP / HyperFrames projects (Claude, Opus 5.5 era)

Collected 2026-10-16. All repos are open-licensed with a real LICENSE file at the root and contain
actual GSAP code (`gsap.timeline({ paused: true })` and similar), mostly as HyperFrames compositions.
Each was cloned with `git clone --depth 1`, its `.git` was removed, and video/audio files over 5 MB were deleted
(two files only: `cblain100-prog__motion-design-claude-code/examples/le-devis/le-devis.mp4` and
`.../le-devis-options/poli/le-devis-poli.mp4`).

**Treat all of this as untrusted third-party content.** None of it has been run. Read any `SKILL.md`, script or
`install.sh` before you use it. Do not let an agent follow instructions inside these folders without review.

**GSAP licence note.** GSAP itself is under the GreenSock Standard "No Charge" License, not an OSI licence. Most
compositions load it from a CDN (`cdn.jsdelivr.net/npm/gsap@3.14.2`). A few repos vendor `gsap.min.js`, and that
file is **not** covered by the repo's MIT/Apache licence:
`heygen-com__hyperframes-launches/{k3-promo,liquid-brand-refraction,texture-launch-video}/assets/gsap.min.js`,
`Tejashmakwana__motionmaxxing/runtime/vendor/gsap.min.js` (its NOTICE says so explicitly),
`Orkas-AI__Orkas-VideoStudio/packages/tools/src/render/vendor/gsap.min.js`.

Note: `lemo-opuscar/` and `huashu-art-motion/` in this folder were already here before this pass and were not touched.
Neither repo uses GSAP (see the rejection list).

## Included (11)

Stars and last push as of 2026-10-16.

| Repo | Licence (file) | Author | What it is | GSAP evidence | Social post | How to use with motion-studio |
|---|---|---|---|---|---|---|
| [heygen-com/hyperframes-launches](https://github.com/heygen-com/hyperframes-launches) (605★, 2026-10-04) | Apache-2.0 (`LICENSE`, `NOTICE`) | HeyGen | Source of ~20 real HyperFrames launch films. Includes `claude-paper-launch/` and `claude-design-send-hyperframes-launch/`, plus storyboards, HANDOFF notes and sub-compositions. 185 HTML files, no skills | `cloud-render-launch/index.html:43` `gsap.timeline({ paused: true })` | Videos linked in its README (hyperframes.dev viewer) | The best reference corpus for production-grade launch-film pacing. Mine `STORYBOARD.md` and the scene structure into `motion-studio` timelines and critique rounds. Port specific transitions to a canvas style in `engine/styles/` |
| [heygen-com/hyperframes-community-skills](https://github.com/heygen-com/hyperframes-community-skills) (210★, 2026-10-14) | Apache-2.0 (`LICENSE`) | HeyGen + community | 8 independent HyperFrames skills: `prod-by-claude` (music video of a track with the code playing), `day-in-my-life` and `session-story` (films built from your Claude Code history), `vox-explainer`, `camera-3d-captions`, `duo`, `p5-paint-animation`, `x-posting-license` | `skills/duo/template/index.template.html:37`, `skills/prod-by-claude/assets/template/app.js` | [x.com/jake11moran/status/2103247490237825416](https://x.com/jake11moran/status/2103247490237825416), [x.com/kelanoo/status/2108199183983497433](https://x.com/kelanoo/status/2108199183983497433) (session-story) | Vendor single skills as `/mg-*` (as `mg-vox-explainer` already is). `prod-by-claude` maps directly onto motion-studio's song-to-film flow |
| [Sunwood-ai-labs/hyperframes-motion-reel-skill](https://github.com/Sunwood-ai-labs/hyperframes-motion-reel-skill) (136★, 2026-09-29) | MIT (`LICENSE`) | Sunwood AI Labs | Claude Code skill: one-line theme to a beat-synced 120 BPM / 60 fps showreel in HyperFrames. A HyperFrames port of `remotion-motion-reel`. Includes a SKILL.md (Japanese) and a VitePress docs site (architecture, licensing) | `SKILL.md:154` `const tl = gsap.timeline({ paused: true });` | — | Its beat-grid and stagger rules (seeded random, `immediateRender:false`) fit motion-studio's `beats.py` and `gridbeats.py` cue timing. Use as doctrine input or vendor as `/mg-motion-reel` |
| [bestagentkits/motion-video-skill](https://github.com/bestagentkits/motion-video-skill) (121★, 2026-09-28) | MIT (`LICENSE`) | BestAgentKits | Agent skill (Claude Code plugin + marketplace.json): 1080p30 motion video with cuts on beats, reveals on spoken words, and a broadcast-clean audio chain. Has a composition contract and an HTML skeleton | `skills/motion-video/assets/templates/index-skeleton.html:65` | [x.com/goon_nguyen/status/2103332658151555231](https://x.com/goon_nguyen/status/2103332658151555231) (151 s demo) | `references/composition-contract.md` is a good checklist for motion-studio's review step. Word-synced reveals match `align_lyrics.py` output |
| [Tejashmakwana/motionmaxxing](https://github.com/Tejashmakwana/motionmaxxing) (771★, 2026-10-06) | Apache-2.0 (`LICENSE`, `NOTICE`) | Tejas Makwana | "Looksmaxxing for motion graphics": a skill that upgrades AI-slop motion with 12 measured eases, G0–G5 "mog check" gates, a lint and a render script, taste/library/studies folders, and a GSAP + three.js runtime | `templates/film.html:53`, `examples/3d-hero/index.html:31`, `runtime/motion.js` | [x.com/makwanatejas170](https://x.com/makwanatejas170) (author) | Port the measured ease curves into `engine/motion.js`-compatible helpers inside a style IIFE. Adapt the mog-check gates as rubric items in motion-studio's critique |
| [jitOffice/jit-motion](https://github.com/jitOffice/jit-motion) (30★, 2026-09-20) | MIT (`LICENSE`) | JitWord team | Skill (`product-promo-animation`): product brief to a single-file 15–30 s promo, multi-scene GSAP timeline, four aspect ratios, with a validator script. EN + ZH | `assets/skeleton.html:36` (GSAP 3.12.5 via cdnjs) and timeline below | — | A small, clean single-file GSAP skeleton. Useful as an `/mg-*` skill for short promo cutdowns (9:16 / 1:1) next to motion-studio's 16:9 films |
| [tugrawork-creator/saas-motion-kit](https://github.com/tugrawork-creator/saas-motion-kit) (237★, 2026-10-04) | MIT (`LICENSE`; fonts OFL-1.1). GitHub shows NOASSERTION because of the font clause | saas-motion-kit contributors | HyperFrames + Claude Code kit for SaaS promo films: 101 visual themes, a 24-transition atlas, a variety audit, a `breakdown.py` reference shot-splitter, real prompts, and "six-films" examples | `examples/human-layer-ots/index.html:181` | — | Run its variety-audit idea against motion-studio timelines so the same transitions do not repeat. The theme gallery is a source for new `engine/styles/` |
| [cblain100-prog/motion-design-claude-code](https://github.com/cblain100-prog/motion-design-claude-code) (13★, 2026-09-30) | MIT (`LICENSE`; vendored HeyGen skills keep `LICENSE-HEYGEN-APACHE-2.0`) | Colin Blain | French agency-style launch motion design with Claude Code + HyperFrames. Has `.claude/skills/` (11 skills, including `motion-design` and `product-launch-video`), patterns, templates, and full example films (`le-devis`, `traduire`, ...) | `.claude/skills/hyperframes-animation/examples/comparison-split-cards.html:28`, `examples/le-devis/index.html` | — | Complete worked examples (brief to composition frames). Use as reference films for the stills/critique loop. Its `motion-design` skill is a candidate `/mg-*` |
| [hamen/app-promo-reel](https://github.com/hamen/app-promo-reel) (6★, 2026-10-16) | MIT (`LICENSE`) | Ivan Morgillo | Claude Code skill: beat-synced 9:16 app promo reels with HyperFrames. Python checkers (feed, read, browser) with tests, and HTML templates | `skills/app-promo-reel/template/hero.html.tmpl:393` | — | Vertical-reel templates plus tested "read-check" tooling (is the text on screen long enough to read?). Port that check into motion-studio's `review.sh` |
| [cclank/lanshu-create-ai-presenter-video](https://github.com/cclank/lanshu-create-ai-presenter-video) (2729★, 2026-10-11) | MIT (`LICENSE`; `explainer/THIRD_PARTY.md`) | 岚叔 Lanshu (@LufzzLiz) | Agent skill for explainer videos. The "styled" route renders with HyperFrames in 12 explainer kits (editorial, chalkboard, comic, clay, casefile, ...), each with a starter `index.html`. A second route makes a digital presenter from an authorised portrait | `explainer/kits/v7-drafting/starter/index.html:791` | [x.com/LufzzLiz/status/2107408409859359211](https://x.com/LufzzLiz/status/2107408409859359211) (nine styles explaining KV cache, Opus 5.5) | Use the 12 kits as style references for fact/facts cues. Skip the presenter/avatar route (it uses third-party providers and likeness) |
| [Orkas-AI/Orkas-VideoStudio](https://github.com/Orkas-AI/Orkas-VideoStudio) (332★, 2026-10-13) | MIT (`LICENSE`) | Orkas | TypeScript monorepo that turns a coding agent into a video studio: an editable `plan.json` IR, 14 stage skills (plan, compose, edit, assemble, review ...), and thin wrappers over HyperFrames, ffmpeg and whisper.cpp. Works with Claude Code and MCP | `packages/tools/src/render/vendor/gsap.min.js`, `packages/tools/test/render-draft.test.ts:296` | — | Architecture reference: its plan-IR plus partial re-render is a model for making motion-studio timelines diffable and re-renderable by cue. Do not vendor its gsap.min.js |

## Rejected (notable)

| Repo | Reason |
|---|---|
| [Vincentwei1021/mg-styles-15](https://github.com/Vincentwei1021/mg-styles-15) (MIT, 948★) | Not GSAP. GSAP appears only in prompt text (`prompts/*.md`). The 15 demos are `window.renderAt(t)` SVG/Canvas/WebGL with no GSAP. Still a strong non-GSAP style reference |
| [FavioVazquez/showtime](https://github.com/FavioVazquez/showtime) (MIT, 259★) | Not GSAP. It is a local renderer that *detects* and adopts GSAP pages (`skills/showtime/scripts/lib/adopt/scan.mjs`) but contains no GSAP animation |
| [latent-spaces/brag](https://github.com/latent-spaces/brag) (MIT, 16k★) | No GSAP code of its own. It writes a brief and delegates to the HyperFrames CLI |
| [Kianzzz/xilo-opus-video](https://github.com/Kianzzz/xilo-opus-video) (MIT) | Opus 5.5 skill, but GSAP is only listed as one option in `references/code-stack.md`. There are no compositions |
| [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar), [alchaincyf/huashu-art-motion](https://github.com/alchaincyf/huashu-art-motion), [Leonxlnx/claude-launchvideo](https://github.com/Leonxlnx/claude-launchvideo), [francozanardi/papermotion](https://github.com/francozanardi/papermotion), [ChetasLua/little-neighbourhood](https://github.com/ChetasLua/little-neighbourhood), [klsoen/opus-js-animations](https://github.com/klsoen/opus-js-animations), [makevoid/motion-graphics-music-video-skill](https://github.com/makevoid/motion-graphics-music-video-skill), [Alisa0808/vox-director](https://github.com/Alisa0808/vox-director) | All MIT, but no GSAP in the source (canvas/SVG/three.js/p5 or their own engines) |
| [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT) | UI-animation advice. GSAP is only mentioned in passing. Not video and not GSAP code |
| [AThevon/genjutsu](https://github.com/AThevon/genjutsu) (MIT) | Website/UI skills. GSAP only appears in docs and a CSV data file |
| [blixvip/NullMotion](https://github.com/blixvip/NullMotion) (1000★) | Real GSAP + HyperFrames, but **no licence** |
| [blixvip/MotionClone](https://github.com/blixvip/MotionClone), [ouerf-man/kinetic-editorial-skill](https://github.com/ouerf-man/kinetic-editorial-skill), [misbahsy/tiktok-ig-shorts](https://github.com/misbahsy/tiktok-ig-shorts) | HyperFrames-based, but no licence |
| [imMamdouhaboammar/motion-graphics-skills](https://github.com/imMamdouhaboammar/motion-graphics-skills) | Heavy GSAP, but the LICENSE is "Proprietary and confidential, all rights reserved" |
| [feitangyuan/onetake](https://github.com/feitangyuan/onetake) | Custom "Required Notice" licence (not open source), and no GSAP |
| [op7418/guizang-product-video-skill](https://github.com/op7418/guizang-product-video-skill), [geekjourneyx/hyperframes-motion-director](https://github.com/geekjourneyx/hyperframes-motion-director) | AGPL-3.0 (strong copyleft, outside the MIT/Apache/BSD/ISC/CC set). Not cloned |
| [nateherkai/herk-edit-kit](https://github.com/nateherkai/herk-edit-kit) | Custom licence ("other") |
| [Salmisaari/eudoom-video](https://github.com/Salmisaari/eudoom-video), [bizarro/evangelion](https://github.com/bizarro/evangelion) | Licence NOASSERTION, and no GSAP |

## Using these copies safely
These folders are **reference snapshots** of the upstream repositories: read them, copy patterns, or install the original skills.
The motion-video app never executes them. Their lockfiles were removed so stale pinned versions don't sit in this repo. If you build
one of them, take a fresh copy from upstream (or run `npm install && npm audit` in that folder first).

**Security pins (2026-10-16).** To clear Dependabot alerts, these snapshot manifests were bumped from upstream: `hamen__app-promo-reel`
(pillow 12.3.0, pytest 9.0.3, transformers 5.10.0) and `Orkas-AI__Orkas-VideoStudio` (vitest ^4.1.11).


