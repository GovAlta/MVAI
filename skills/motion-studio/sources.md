# DM Maximalists: invitation films and the motion-studio skill

Invitation videos for **The Deputy's Maximalist Team** (Alberta AI Academy · Technology and Innovation,
under Deputy Minister Janak Alford). This project also produced a reusable Claude skill, **`/motion-studio`**, for making
code-rendered motion graphics for any project or initiative, with a gallery of styles that can be applied.

## What's here

| Path | What |
|---|---|
| `out/films/<style>.mp4` | Full-length invitation films (216.8 s, 1080p30, song muxed). Master quality. |
| `out/films/swiss-v2-clips.mp4` | Swiss film + 2 s black + clips 1–3 (portrait, pillarboxed on black). |
| `out/share/<style>.mp4` | The same films compressed to under 25 MB for Teams, email and chat. |
| `out/films/<style>.{contact,beats,phone,poster}.png` | Review evidence: 2 fps contact sheet, one frame per downbeat, phone-size test, poster frame. |
| `out/gallery/index.html` | **Style gallery** (published privately: https://claude.ai/artifact/FhJfh81X2NrMoGMN3U5M35). Every style rendering the same timeline, with a clip of the first chorus and 5 stills each. |
| `out/gallery/contact-sheet.png` (+ `.jpg`) | **Contact sheet.** One row per style × five cue types (title, lyric, fact, rapid facts, CTA). |
| `content/` | The film's content: `lyrics.txt` (on-screen lyrics), `lines.json` (word-timed), `build_timeline.py` → `timeline.js`, `AGENT_BRIEF.md`. |
| `audio/` | `track.mp3` ("We Are the Maximalists"), `beats.json` (bpm, beats, downbeats, sections, hits, energy), `words*.json` (transcriptions). |
| `engine/` | The seekable render engine and 19 styles. It is the same engine that ships inside the skill. |
| `skills-src/` | Clones of every source repo (reference only; nothing in them was executed). |

### The five film options
| # | Style | Look |
|---|---|---|
| 1 | `swiss` | Swiss kinetic type: grid, giant grotesque, signal red; choruses invert, bridge floods red |
| 2 | `signal` | Agent Ops: a live agent graph and terminal typing in sync with the song; mint accent on warm black |
| 3 | `morph` | One shape, never cut: a UI container morphs through the application journey; a cursor clicks on the beat |
| 4 | `riot` | Maximalist riso collage: three overprinting inks, halftone, marquees, stickers; choruses "turn the dial past ten" |
| 5 | `aurora` | Northern Signal: cinematic Alberta night, Rockies parallax, aurora, gold serif lyrics, ending at sunrise |

Library-only styles (gallery): `blueprint`, `manim`, `glass`, `isometric`, `cutpaper`, `folk`, `velvet`, `noir`,
`pixel`, `deconstructed`, `vox`, `sketchbook`, `brutalist`, `editorial`. Each style's palette, type, motion tokens and bans are in
`engine/styles/<style>.md`.

### Lyrics: please confirm
On-screen lyrics come from two Whisper transcriptions (medium + large-v3), corrected by hand. These lines were **guesses**
where the vocal was unclear. Edit `content/lyrics.txt` and re-render if they are wrong:
- "Paper **towers** trembling" (heard as "paper towels")
- "Ask the bold question, test it **in the day**"
- "Fail fast, **but** faster than light" / "Another way"
- "No one said it would be **neat**" (heard as "be me"; chosen to rhyme with "beat")
- "**Rewrite, rewrite** the road"
- "Small **wins** built fast" (heard as "small minds build fast/friends")
- The outro after "We're the maximalists" (185–197 s) was unintelligible and is left off screen. "For the team" is shown.

### Re-render after edits
```bash
cd the authors' workspace/
.venv/bin/python engine/align_lyrics.py content/lyrics.txt audio/words-merged.json > content/lines.json   # after lyric edits
.venv/bin/python content/build_timeline.py                                                              # after cue/fact edits
node engine/stills.mjs films/riot/index.html --t 6.5,62.8,89.6,206 --out out/review/riot.png            # check
node engine/render.mjs films/riot/index.html --out out/films/riot.mp4 --workers 12 --audio audio/track.mp3
engine/share.sh out/films/riot.mp4                                                                      # <25 MB copy
.venv/bin/python engine/build-gallery.py                                                                # refresh gallery
```
Live preview: open `films/<style>/index.html` in a browser (click to play the audio, ←/→ to scrub, `d` for the frame counter),
or `?t=62.8` to freeze a frame.

---

## How to trigger the skills in Claude Code

Skills live in `~/projects/.claude/skills/` and are available in any session under `~/projects/`.

**Main skill: `/motion-studio`.** Type it, or just ask. The description triggers on phrases like "make a motion graphic",
"launch / invitation / recruitment video", "lyric video", "sizzle reel", "kinetic type", "style gallery".
```
/motion-studio 45-second launch video for the new permit portal, 16:9 and 9:16, styles: morph and swiss
/motion-studio lyric video for ./song.mp3, give me 3 style options
/motion-studio 20 s stat reveal: "1.2M forms processed", vertical, riot style
Make an invitation video for the Q3 town hall in the aurora style, music ./bed.mp3
```
It scaffolds a project (`engine/new-film.sh <dir> [track]`), measures the audio, builds a timeline from your facts, binds styles
(`engine/use-style.sh swiss riot`), runs the stills → critique loop, renders, reviews and delivers.

**Registered specialist skills (`/mg-*`).** These are vendored upstream skills, renamed with an `mg-` prefix to avoid name clashes:

| Skill | From | Use it for |
|---|---|---|
| `/mg-hyperframes`, `/mg-hyperframes-animation`, `/mg-music-to-video` | heygen-com/hyperframes | HTML + GSAP video framework, beat-cut music videos |
| `/mg-motion-doctrine`, `/mg-cut-the-curve`, `/mg-seam-craft` | heygen-com/hyperframes | motion doctrine, velocity-matched seams, transitions |
| `/mg-remotion-best-practices`, `/mg-remotion-create` | remotion-dev/skills | Remotion (React) videos |
| `/mg-remotion-motion-graphics` | haidrrrry/claude-remotion-skill | craft rules and theme tokens for Remotion |
| `/mg-gsap-core`, `/mg-gsap-timeline` | greensock/gsap-skills | GSAP API correctness |
| `/mg-lottie-motion-principles` | LottieFiles/motion-design-skill | Disney principles, timing, motion personality |
| `/mg-animate-styles` | cth9191/animate | 7 illustrated styles (paper, riso, crosshatch, pixel, isometric...) |
| `/mg-howseen-motion-design` | howseen-ai/claude-motion-design | seek(t) capture hygiene, critique rubric, beat-synced launch films |
| `/mg-claude-motion` | whaleyxbt/claude-motion | taste rules, timeline.json, review loop, Python SFX |
| `/mg-product-launch-motion` | AbubakrChan/product-launch-motion | launch films, "3 directions, kill 2", audio mastering |
| `/mg-claude-animation` | buildwithhanif/claude-animation-skill | hand-drawn 2D animation (node-canvas) |
| `/mg-motion-broll`, `/mg-sound-effects` | Barty-Bart/motion-graphics | UI b-roll, timed sound effects |
| `/mg-brand-intake`, `/mg-motion-effects`, `/mg-vox-explainer`, `/mg-apple-launch-film` | charlie947/motion-graphics-skills | brand intake, 16 effects, Vox and Apple looks |

All **95** upstream skills (including the ones not registered) are copied for reference in
`.claude/skills/motion-studio/vendor/` with `MANIFEST.json` (source repo + path) and `REGISTERED.json`.
To register another one, copy its folder to `.claude/skills/mg-<name>/` and set `name: mg-<name>` in its SKILL.md.

---

## Original sources

### The four posts
| Post | What it is |
|---|---|
| https://x.com/seeconvm/status/2106096193235259564 | @seeconvm, *"Opus 5.5 Motion Design: What the Viral 'One-Prompt' Videos Are Hiding"*: frame function, rig, brief, reference, state lists, springs & sound, the critic, the skill. Full text: `research/2106096193235259564.md` |
| https://x.com/0xMovez/status/2104216919033192746 | @0xMovez, *"How to build motion design studio with Opus 5.5 (Full-course)"*: 12 steps from seek(t) engine to director's brief, critique and shipping. Full text: `research/2104216919033192746.md` |
| https://x.com/flxrnc/status/2105311836190978392 | @flxrnc, *"Opus 5.5 Motion Lab: Make Claude Animate Like a Studio"*: directed vs vague prompts, numbers cheat sheet, animation principles, lab loop, fixes table. Full text: `research/2105311836190978392.md` |
| https://x.com/grokkedd/status/2110431011477529030 | @grokkedd, *"15 GitHub repos that turn Opus 5.5 into a motion design studio"*. Text: `research/2110431011477529030.md` |

### Repositories, and what we brought in
| Repo | Cloned | Vendored skills | Registered | Used in motion-studio engine/doctrine |
|---|---|---|---|---|
| https://github.com/AbubakrChan/product-launch-motion | ✓ | 2 | mg-product-launch-motion | one-shape grammar → `morph` style; audio mastering rules |
| https://github.com/charlie947/motion-graphics-skills | ✓ | 15 | mg-brand-intake, mg-motion-effects, mg-vox-explainer, mg-apple-launch-film | `vox`, `glass` styles; brief intake |
| https://github.com/howseen-ai/claude-motion-design | ✓ | 1 | mg-howseen-motion-design | seek(t) page contract, critique rubric |
| https://github.com/nateherkai/hyperframes-student-kit | ✓ | 15 | (vendored only) | style library: Swiss Pulse, Velvet, Deconstructed, Maximalist Type, Shadow Cut, Folk Frequency |
| https://github.com/Barty-Bart/motion-graphics | ✓ | 6 | mg-motion-broll, mg-sound-effects | render.mjs pattern, energy presets |
| https://github.com/cth9191/animate | ✓ | 1 | mg-animate-styles | `cutpaper`, `isometric`, `manim`, `pixel`, `sketchbook` specs; measured review |
| https://github.com/whaleyxbt/claude-motion | ✓ | 4 | mg-claude-motion | timeline-drives-everything model, review loop |
| https://github.com/haidrrrry/claude-remotion-skill | ✓ | 1 | mg-remotion-motion-graphics | craft rules, theme tokens |
| https://github.com/motiondivision/motion | ✗, a live-UI animation library with no video renderer and no skill | n/a | n/a | n/a |
| https://github.com/199-biotechnologies/motion-dev-animations-skill | ✓ | 1 | (vendored only; live web UI, not seekable) | spring presets |
| https://github.com/heygen-com/hyperframes | ✓ | 27 | mg-hyperframes, mg-hyperframes-animation, mg-music-to-video, mg-motion-doctrine, mg-cut-the-curve, mg-seam-craft | motion doctrine, seams, 8 named styles, banned fonts |
| https://github.com/remotion-dev/remotion | ✗, the framework itself (install with `npx create-video@latest` when needed) | n/a | n/a | n/a |
| https://github.com/remotion-dev/skills | ✓ | 12 | mg-remotion-best-practices, mg-remotion-create | Remotion route (no license file: use in place, don't redistribute) |
| https://github.com/greensock/gsap-skills | ✓ | 8 | mg-gsap-core, mg-gsap-timeline | GSAP route |
| https://github.com/LottieFiles/motion-design-skill | ✓ | 1 | mg-lottie-motion-principles | timing tables, Disney-12 numbers |
| https://github.com/JohnHeibel/PDoomVideo (from @0xMovez) | ✓ | none | n/a | parallel-subagent chapter model (no license: ideas only) |
| https://github.com/JohnHeibel/ClaudeAnimationBase (from @0xMovez) | ✓ | none | n/a | reads-timing, sheet/strip review |
| https://github.com/buildwithhanif/claude-animation-skill (from @0xMovez) | ✓ | 1 | mg-claude-animation | beat sheet, game feel |
| https://github.com/guanmo-ai/awesome-ai-motion (from @0xMovez) | ✓ | none | n/a | prompt library, 19K-bookmark UI-morph spec |
| https://github.com/athemeroy/awesome-opus-5-5-videos (from @0xMovez) | ✓ | none | n/a | production brief, acceptance gates (CC BY 4.0) |
| https://github.com/WinterArc21/Battle-of-Austerlitz-Film (from @0xMovez) | ✗, long-form film engine; not needed | n/a | n/a | n/a |

Referenced but not yet cloned (worth mining next): lemomo-ai/lemo-opuscar (43 styles), Vincentwei1021/mg-styles-15,
heygen-com/hyperframes-community-skills, Leonxlnx/claude-launchvideo, FavioVazquez/showtime.

### Licensing notes
MIT/Apache-2.0 material is adapted with attribution (keep the heygen NOTICE). remotion-dev/skills and PDoomVideo have no license
file, so use them in place and don't redistribute. AbubakrChan's sample films are not licensed for reuse. Fonts are SIL OFL
(Fontsource). The engine and styles in this project are original code written for this project.
