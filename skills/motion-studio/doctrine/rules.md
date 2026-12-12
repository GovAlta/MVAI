# Motion doctrine: rules and numbers

Distilled from the three Opus 5.5 motion articles (@seeconvm, @0xMovez, @flxrnc) and the 18-repo survey
(`sources.md`). The synthesis behind each rule, with source tags, is in the project research file `skills-survey.md` §2.

## 1. Render contract
- Opus writes a program, not a video. `seek(t)` paints exactly time t. A headless browser calls it once per frame. ffmpeg encodes.
- No `Math.random` (seeded `M.rng`), no `Date`/`performance.now`, no timers or rAF in render mode, no CSS transitions, no state between frames.
  Precompute history-dependent things at load.
- Fonts loaded before frame 0 (`document.fonts.load`), `window.__ready`. Determinism: render a frame twice and the hashes match.
- Loops: render frames 0..N-1. Frame N-1 flows into 0 in position *and* velocity. Use loop-safe noise (sample on a circle).
- Animate transforms and opacity. Cache static layers in offscreen canvases.

## 2. The brief beats the vibe
Every adjective you replace with a number is a decision taken back from the model's defaults.
`GOAL · OUTPUT (engine, W×H) · TIME (s × fps, loop?) · LOOK (hex, one accent, type + weight + tracking) ·
MOTION (eases, spring ζ, durations in frames) · SHOTS (frame ranges, one hero move, handoff) · BANNED · QA`.
Name a style rather than describe one. Give a reference frame or clip, then write a `style_guide.md` from it (take the grammar, never the content).

## 3. Numbers cheat sheet
| Token | Value | Use |
|---|---|---|
| ease-out-expo | 0.16, 1, 0.3, 1 | text & logo reveals (house entrance) |
| ease-out-quint | 0.22, 1, 0.36, 1 | premium entrances |
| ease-in-out-quart | 0.76, 0, 0.24, 1 | moves, camera pushes |
| ease-in-expo | 0.7, 0, 0.84, 0 | fast exits |
| ease-out-back | 0.34, 1.56, 0.64, 1 | playful pop |
| spring ζ | 1 none · 0.7–0.85 premium · 0.4–0.6 playful · <0.3 cartoon | position/size may bounce; opacity/colour never |
| `M.SPRING` | snappy .85/3.2Hz · ui .8/2.4 · panel .75/1.8 · heavy .9/1.2 · playful .5/2.2 · camera 1/0.7 | |
| durations | feedback 100–200 ms · UI move 200–500 · hero reveal 600–900 · exit ≈ 60% of entrance | |
| stagger | letters 1 frame (≈30 ms) · words 60–120 ms · items 40–80 ms · total ≤ 500 ms | start next at 30–50% of previous |
| reading | hold ≥ 0.3 s/word + 0.5 s; text never moves while read | |
| beat grid | frames/beat = fps × 60 / BPM; compute each beat from time (never accumulate rounded frames) | cut on beats, change layout on bars |
| sync | visual leads sound by 1 frame (light before sound); words revealed 40–80 ms before sung | |
| camera | softest curves; parallax 1.0 / 0.5 / 0.2; zoom in log space; never zoom in then out back to back | |
| hierarchy | one hero; secondary moves 50–70% of its travel, start 100–200 ms later; ambient < 5% | |
| type | display tracking −0.02 to −0.05 em; lyric ≥ 110 px at 1080p; labels ≥ 24 px; ≤ 3 families | |
| safety | 96 px margins; 4.5:1 contrast; never flash > 3×/s (WCAG) | |
| loudness | social −14 LUFS / −1 dBTP; long-form/narrated −16 / −1.5 | measure the exported file |

Translate feelings into numbers. "Pop" = scale 1→1.08→1 over 6 frames, peak on the beat. "Premium" = out-quint + ζ 0.8, no overshoot
on text. "Drags" = cut each hold by one beat. "Busy" = one hero, others +150 ms at 60%. "Looks like AI" = name the defaults used and ban each.

## 4. Banned defaults (extend the list after every first render)
Centred title on a gradient · everything fading in / fade-and-slide-up on every element · purple/blue gradients, neon,
glow, bloom haze, lens flares · decorative particle bursts and confetti · corner labels and frame borders as decoration ·
chrome/gradient text · identical card grids · typewriter text (except a live prompt/terminal) · bouncy easing by default ·
emoji as icons · stock icons · logo sting as the only ending · equalizer bars as "audio reactive" · text that moves while it is read.

## 5. Story and structure
- Storyboard what the viewer *knows* each second: HOOK (0–2 s) → PROBLEM → REVEAL → PROOF → CLOSE.
- Every beat needs an entry state, an exit state and a reason. If you can't say why a shot exists, cut it.
- One shape that never cuts (state lists) beats ten effects. The transition is the exit. Use 2–3 transition types, one primary.
- For songs: lyrics drive verses and choruses, facts fill instrumental gaps, the chorus hits hardest, the outro carries the CTA.
- Formats come from one timeline via layout, never a crop. Vertical gets bigger type and fewer elements.

## 6. The critic (see process/critique.md)
Judge only rendered frames: contact sheet (2 fps), downbeat sheet, 12-frame strip around the fastest move, phone test at 360 px,
loop check, determinism check. Score, fix the worst 3, re-render, repeat until ≥ 8 everywhere. Never claim a fix you didn't re-render and look at.

## 7. Truth
Every number, name, date, logo and quote comes from `facts.md`. No invented UI, metrics or testimonials. No government
logos unless supplied as approved assets. Guessed lyrics are flagged to the user.
