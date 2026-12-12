---
name: motion-studio
description: Make premium motion-graphics videos rendered from code for any project or initiative. Covers launch films, invitation and recruitment videos, lyric videos synced to a song, sizzle reels, explainers, stat reveals and announcement stings, in any of 19 ready visual styles (Swiss kinetic, agent-ops terminal, UI morph, riso collage, northern-lights cinematic, blueprint, manim, glass keynote, isometric, cut paper, folk, velvet, noir, pixel, deconstructed, vox, sketchbook, brutalist, warm editorial). Beat-synced from measured audio, word-synced from transcription, and every frame critiqued from contact sheets. Use when the user asks for a motion graphic, animated video, launch/promo/invitation video, lyric video, sizzle, kinetic type, "make a video for X", a style gallery, or invokes /motion-studio. Routes to vendored mg-* skills for Remotion, HyperFrames/GSAP and specialist recipes.
---

# motion-studio

A studio harness, not a prompt. A film is **content (timeline) × look (style)** on a seekable engine:
- `engine/motion.js`: pure-function-of-t toolbox: closed-form springs, eases, seeded noise, beat clock, type helpers, textures.
- `engine/film.js`: binds `window.TIMELINE` (cues) to `window.STYLE` (renderers) on a canvas with `window.seek(t)`.
- `engine/styles/*.js` + `*.md`: 19 styles. Each one renders every cue type, so **any timeline renders in any style**.
- Tools: `prep-audio.sh` (beats + sections + word timings), `align_lyrics.py`, `render.mjs` (parallel, frame-exact,
  audio mux, motion-blur subframes), `stills.mjs` (sheets at exact times), `review.sh` (contact / phone / downbeat sheets).

Read `doctrine/rules.md` before building. Read `styles/INDEX.md` to pick looks. The gallery is at
`gallery/index.html` and the contact sheet at `gallery/contact-sheet.jpg`.

## Modes
- **Song → lyric/music film**: `engine/prep-audio.sh` → `align_lyrics.py` → timeline (see Pipeline).
- **Voice-over or script → explainer**: the narration is the spine. For a script, synthesise with **ElevenLabs `eleven_v4` only**
  (Ent Tools; the user picks the voice; cloning needs documented consent) using `pipeline/tts.py`, which gives exact word timings. Then
  `pipeline/mix.py` (lead-in, ducked bed, −16 LUFS), `pipeline/speech_rhythm.py` (phrases become beats), `pipeline/auto_lines.py` and
  `pipeline/storyboard.py` (Claude section titles and fact cards, grounded against the transcript). The `motion-video` app runs all of this
  with live progress: `npm start` in the AIDE-MOTION-VIDEO repo.

## Pipeline (gates; never skip one)

1. **Intake** (ask in one batch if missing): goal in one sentence (what the viewer should feel/do), audience,
   duration and format (16:9 / 1:1 / 9:16), audio (track, voice-over, or "synthesize"), the facts that may appear, deadline/CTA,
   brand constraints, and 1–3 styles (show `styles/INDEX.md`; default: offer 3–5 contrasting options).
2. **Scaffold**: `bash <skill>/engine/new-film.sh <project-dir> [track.mp3]`. It copies the engine, installs
   Playwright + fonts + a Python venv, and measures the audio.
3. **Facts**: fill `content/facts.md`. *Hard line: never invent numbers, names, logos, screens or quotes.*
4. **Measure**: read `audio/beats.json` (bpm, beats, downbeats, sections, hits, energy) and `audio/words.json`.
   For songs, write the true lyrics into `content/lyrics.txt` and run `align_lyrics.py`. Where the transcription is unsure,
   say which lines you guessed and ask the user to confirm.
5. **Timeline**: edit `content/build_timeline.py`. Put cues on the measured structure: titles on section starts,
   facts in instrumental gaps, captions over verses, rapid `facts` on runs of beats, `cta` over the outro.
   Show the cue table and get an OK for long pieces.
6. **Style**: `engine/use-style.sh swiss riot aurora ...`. To make a new look, copy the closest style and follow
   `engine/STYLE_API.md` (contract + toolbox + rules), then write its `.md` preset doc.
7. **Stills → critique** (≥ 3 rounds): `node engine/stills.mjs films/<s>/index.html --t <times> --cols 6 --w 400 --out out/review/<s>.png`.
   Open the PNG and judge only the pixels, using the rubric in `process/critique.md`. Fix the worst 3. Repeat until every score is ≥ 8.
8. **Render**: `node engine/render.mjs films/<s>/index.html --out out/films/<s>.mp4 --workers 10 --audio audio/track.mp3`
   (`--sub 4` for motion blur on hero pieces; `--from/--to` for cut-downs; `--scale 0.5` for previews).
9. **Review**: `engine/review.sh out/films/<s>.mp4 audio/beats.json`. Read the contact and downbeat sheets. Fix, re-render.
10. **Deliver**: MP4(s), poster PNG, contact sheet, and a short note listing guessed lyrics, known defects and what you'd improve next.
    Many options → parallelise one subagent per style. Give each one `engine/STYLE_API.md` and a brief like `examples/maximalists/AGENT_BRIEF.md`.

## Choosing an engine
- Default: this engine (canvas `seek(t)`). Best for typography, data, UI, lyric and beat-synced films, and any duration.
- Remotion (React, series/templates/data-driven): `/mg-remotion-motion-graphics` (plus the official Remotion skills: `npx skills add remotion-dev/skills`).
- HyperFrames (HTML + GSAP): `/mg-hyperframes`, `/mg-hyperframes-animation`, `/mg-music-to-video`; GSAP API `/mg-gsap-core`, `/mg-gsap-timeline`.
- Craft and doctrine: `/mg-motion-doctrine`, `/mg-cut-the-curve`, `/mg-seam-craft` (transitions), `/mg-lottie-motion-principles`
  (timing and personality), `/mg-claude-motion` (taste rules + review loop), `/mg-howseen-motion-design` (capture hygiene, rubric).
- Specialist: `/mg-product-launch-motion` (launch film), `/mg-apple-launch-film`, `/mg-vox-explainer`, `/mg-motion-broll` (UI b-roll),
  `/mg-animate-styles` (7 illustrated styles), `/mg-claude-animation` (hand-drawn), `/mg-brand-intake`, `/mg-motion-effects`, `/mg-sound-effects`.
- All 95 upstream skills are vendored, unregistered, under `vendor/` (see `vendor/MANIFEST.json`) for reference reading.

## Non-negotiables (summary; details in doctrine/rules.md)
Pure function of t (no Math.random, timers or CSS transitions) · words on their timestamps (lead 40–80 ms), state changes
on beats, big moves on downbeats · lyric ≥ 110 px, 96 px safe margin, 4.5:1 contrast, nothing overlaps · one accent, one
hero per moment · banned: centred-title-on-gradient, everything fading in, purple→blue neon, glow, lens flares, decorative
particles, corner labels · something new every 2–4 s, sections must look different · frame 0 is a finished frame ·
exits ≈ 60% of entrances · facts only from facts.md · never overwrite a good render (version outputs).
