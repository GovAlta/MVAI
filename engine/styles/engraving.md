# engraving — "The Plate Engraves Itself"

**Pitch:** a natural-history copperplate that cuts itself while you watch. Swelling burin lines build each figure: outline first, then hatching, crossing and darks. Lettering is cut glyph by glyph on its sung word. One madder watercolour wash blooms in as the reward.

**Use it for:** museum labels, science explainers, heritage and craft stories. Any film that should feel serious, made by hand and worth keeping.

## Palette
| Role | Hex |
|---|---|
| Laid paper (ground) / plate tone inside the plate mark | `#F1E8D2` / `#E6D9BB` (multiplied) |
| Ink (every line, all lettering) | `#1C1510`. Ink on paper is about 14:1 |
| Traced transfer (unsung words) | `rgba(28,21,16,0.24)` outline only |
| Caption slip (deckled paper) | `#F8F2E3` |
| Foxing (paper texture only) | `#9A6A34` |
| **Accent (one meaning: the call, the team, the deadline)** | madder wash `#B4483B`, transparent and multiplied under the ink, with a muted ochre `rgb(176,132,70)` as its secondary pigment on hoops and rims. Used in choruses, the outro plates, the deadline fact (the fact that matches the end-card date, else the last fact) and the end card. Never on lettering |

Source: Lemo-Opuscar "Copperplate Engraving" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/engraving

## Signature
1. **Must-have: tone is made only of lines.** Three hatch families switch on at tone 0.14, 0.5 and 0.75. Bare paper is the light. The ink has no grey fills.
2. **Must-have: every line swells and tapers.** Each stroke uses w · (0.2 + 0.8·sin(πu)^0.7). Contours are cut in runs that pinch where they hand over, and they are heavier on the side away from the one upper-left light.
3. **Must-have: the cutting order is the animation.** Outline comes first, then the first hatching sweeps across the form, then the crossing, then the darks. Each phase lands on a beat, and the burin point and its swarf curl show on the live cut.
4. **Bonus: magnification roundels.** A double-ruled ring holds a machine-ruled ground, with a white halo cleared round the subject. Roundels fly in on an eased arc and grow log-linearly. Hand colouring comes afterwards: one wash blooms from a touch point, with misregister, spill, granulation and a tide line.
5. **Forbidden:** uniform-width vector lines, grey fills, sepia filters, opaque colour, colour on lettering, dissolves, slides and fades. Exits are burnished out (a fast left-to-right scrape), and the caption slip is peeled away.

**Composition rule:** one centred or side-set subject sits inside the plate mark, and the lettering sits beside or above it in the margin. Text never sits on hatching: a halo of bare paper is always cleared round it.

## Type (substitutions)
We do not have Bodoni Moda or Pinyon Script, so we use these instead:
- **DM Serif Display** 400 caps in place of Bodoni Moda: titles, lyrics (112–176 px), fact numbers (120–230 px). Choruses, facts and titles use *shaded* letters: a diagonal hairline shadow sits under the solid ink.
- **Cormorant Garamond** 600 italic in place of the italic and the script: sub lines, fact labels, the caption slip, the end-card sub.
- **Cormorant Garamond** 600 tracked caps (0.16–0.3 em) for kickers and notes, the plate's roman labels, with a rule and hairline cut from the centre.

## Motion tokens
- Burin speed is 1500 px/s. Strokes in a phase start along a sweep across the form, so dozens cut at once.
- Phase starts: the next beats after the build starts (verse, chorus, facts). In the pre-chorus they use downbeats ("states of the plate", one pass per bar). The bridge landscape uses a fixed 0.55 s.
- Words: each word is cut from `w.s − 60 ms` over 0.12–0.3 s, wiping left to right with a swarf curl at the front. Unsung words wait as a traced outline. The layout never moves.
- Roundels fly for 0.7 s (outQuint) on an arc with a 70 px lift, growing from 0.3× to 1×.
- The wash blooms on the first downbeat after the line or fact starts, over 1.45 s, with a ragged front.
- Exits: a burnish wipe of 0.16–0.18 s (inCubic). The caption is laid in 0.3 s and peeled in 0.2 s.

## Section evolution
- The plate itself changes by section (baked at load): verses print with a thin wiped film; pre-chorus and bridge show a hand-wiped plate with curved tarlatan streaks; choruses and the call print a heavy plate tone with retroussage at the edges over a machine-ruled ground tint, so they hit harder; the outro and end card use a clean-wiped plate that is almost bare paper.
- Title: the globe engraves itself under the title (frame 0 already has its outline and first hatching). The second title gets a faceted spark.
- Verse: a plate figure (globe, drum, blank folded map, paper towers, dial, spark, paper plane) is chosen per line by keyword. Figure and text swap sides on every line.
- Pre-chorus: a figure sits over centred lettering and is built one pass per downbeat.
- Chorus: a big roundel with a glory of swelling rays, cut a quarter per downbeat. The figure is re-cut on every line, and the madder wash blooms. The second chorus is mirrored.
- Call: centred shaded lettering with the glory sweeping round it.
- Bridge: an engraved landscape (ruled sky, hatched hills, perspective furrows converging on a road) is cut once. The lines sit in a cleared paper halo.
- Outro: a "book of plates". Five small washed roundels land one per downbeat.
- Facts: a magnification roundel holds a figure, and the plate label sits beside it. The rapid facts are a parts list with small hatched-sphere roundels.
- CTA: the finished plate, with the washed globe roundel and all the lettering, locked off.

## Textures and performance
The paper (mottling, laid and chain lines, fibres, foxing, the plate-mark bevel), every figure's finished ink bitmap, its wash and its halo ground, and the ray glory are all baked at load. While a figure builds, finished stroke chunks fill as one Path2D, and only the live strokes are rebuilt. There is no per-pixel work per frame. The measured speed is about 10 fps with one worker on an idle machine (about 3 fps at load average 160, where the artdeco reference renders at 2 fps).

## Sources
The look comes from Lemo-Opuscar "Copperplate Engraving" STYLE.md and poster.jpg. We read the demo engine (`burin.js`, `plate.js`) for its techniques only (the swell law, tone-threshold families, cut lettering, roundel grammar). The code here is our own, and the demo's story, shots and honeybee are not used. Engine: `engine/STYLE_API.md`.
