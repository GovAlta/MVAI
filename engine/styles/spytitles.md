# spytitles — "Cut-Paper Credits" (60s spy title sequence)

**Pitch:** a Saul Bass / Maurice Binder opening title: flat opaque inks, scissor-cut bars, circles and arrows, jaunty hand-cut capitals, and a hard cut to a new ground on every line.

**Use it for:** invitations and launches that should feel bold, confident and a bit playful; recruitment calls; event openers; any lyric film that needs rhythm without glow or gradients.

## Palette (four inks, flat)
| Role | Hex |
|---|---|
| Ink black (ground, alt shapes) | `#1B1714` |
| Paper cream (ground; type on red/black) | `#EFE4C9` |
| Red (a ground ink, never a text colour) | `#B5301B` (cream on it 4.9:1; darkened from the spec's `#D23A22`, which was 3.8:1) |
| **Mustard = the one accent** (hero word, title name, the deadline) | `#E2A52A`: black type on a mustard cut strip (8.2:1), or mustard type on black |
| Darker paper, props only | `#9A2A18` on red · `#3A322B` on black · `#D6C398` / `#C3A974` on cream |

## Type
- Display: **Bebas Neue** 400 caps (stand-in for League Gothic), every glyph re-cut. Lyrics 112–330 px, max 3 rows (2 preferred), left-aligned at x = 126. Facts up to 430 px.
- Titles: jaunty mix of Bebas Neue and Anton letters, ±10% scale, ±4.5% baseline stagger, ±3° rotation (custom cut glyphs, no real title's lettering).
- Labels / captions / sub copy: **Space Grotesk** 600–700 (stand-in for League Spartan), 28–46 px, kickers 0.2 em tracking.

## Motion tokens
- Shapes and props on twos (`q2 = floor(t·12)/12`); word onsets exact: a word appears at `w.s − 0.06` and slaps 1.10 → 1 in 0.12 s (`outExpo`), shadow lifting from 9/12 px to 3/4 px. It is still after 0.12 s.
- Unsung words are absent (credits appear in place, so the layout never shifts).
- Title letters land one per 1/24 s, 1.25 → 1 with rotation settling over two frames on twos.
- Line exit (only when a gap > 0.45 s follows): rows slide off alternately left/right in 0.16 s `inExpo`. Otherwise hard cut.
- Captions slide in from the left in 0.18 s `outExpo`, out in 0.12 s `inExpo`. Fact labels slide in on a paper strip in 0.18 s.
- CTA pieces land on beats: line 1 on beat 1, MAXIMALIST on 3, TEAM on 5, date strip on 7, sub lines on 9–12.

## Scenes and section evolution
- A cut on every cue start, every lyric line, every facts item; choruses and the outro also swap red ↔ black on downbeats (type stays cream). Cuts are at least 0.34 s apart (max 3/s).
- Set templates (seeded, never the same twice in a row): **bars** (Bass verticals, extra bars drop on beats, re-cut shift on downbeats), **diag** (30° grid, one solid cell jumps each downbeat), **circle** (giant disc, small disc steps round the rim per beat), **split** (diagonal two-ground split, jumps on downbeats), **steps** (one block per beat), **arrow** (big cut arrow that pushes forward on downbeats).
- Grounds: title cream → red; verse cycles cream/red/black; pre red/black; chorus black/red with downbeat swaps; call black; bridge cream/black with a **stop-time** (the set freezes for four beats at 128.3 s); outro red/black; CTA black with a red disc.

## Textures
- Scissor edges: glyph raster → marching squares (2–3 px) → resample every 3.5–8.5 px → normal noise 1.2–2.2 px + rare 1.6 px notch, cached once per (string, size, family) in local space so edges never crawl.
- Each piece: a 2.4 px cut gap in the ground colour, a paper shadow (offset 3/4 px, blur 5, 32%), flat fill.
- Baked paper texture multiplied over the frame (mottling, fibres, squeegee streaks); cream ink-void speckle on dark grounds (3 variants on twos); grain 3.5%.

## Signature moves
Hard cut to a new ground on the line. Mustard cut strip behind the hero word. Jaunty assembled title. Bars that drop on beats. Stop-time at the bridge. A deadline set in mustard.

## Banned
Gradients, glow, halftone dots, black props on black-type grounds, more than four inks, dissolves, red text, mustard as decoration.

## Sources
Lemo-Opuscar (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar — community/lemo-opuscar/styles/spy-titles/STYLE.md (also DEMO.md palette). Used as a written spec only; no code from it was run or copied. Font substitutions: League Gothic → Bebas Neue, League Spartan → Space Grotesk. Engine: `engine/STYLE_API.md`, reference `engine/styles/swiss.js`.
