# risograph — "Two Inks and a Third"

**Pitch:** every frame is printed on a stencil duplicator: three translucent spot inks (blue, yellow, fluorescent pink) overprint on warm paper, with halftone dots, ink grain, and plates that never quite line up.

**Use it for:** indie launches, zines, community calls, lifestyle and culture films. Any film that should feel handmade, warm and printed, not rendered.

## Palette
| Role | Hex |
|---|---|
| Paper (warm off-white, never pure white; knockouts, halos, strips) | `#F4EEE2` with ±1.5 % fibre |
| Plate 1, key ink: Medium Blue (all text, every silhouette, the one-ink frame) | `#3255A4`. Blue on paper is 6.1:1 |
| Plate 2: Yellow (skies, fields, the date strip) | `#FFE800` |
| Plate 3: Fluorescent Pink (sun discs, the double-hit) | `#FF48B0` |
| Overprints (multiply, never drawn as their own colour) | Blue + Yellow = olive green `#324D00`, Blue + Pink = violet `#321871`, Yellow + Pink = orange-red `#FF4100` |
| **Accent (one meaning: the headline voice)** | the riso double-hit, a second hit of the word on the pink plate, offset 5 % of the size. Used for titles, fact numbers, the team words in lyrics (maximalists, team, future, big, home, ...) and the end-card date |

Source: Lemo-Opuscar "Risograph Print" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/risograph

## Signature
1. **Must-have: plates and overprint.** Every colour comes from three plate canvases. Drawing on a plate adds that ink only, so where two plates meet a third colour appears (multiply). A knockout clears a shape out of a plate, which leaves paper. There are no other colours and no gradients.
2. **Must-have: halftone on its own screen.** Tints are dots in stepped bands of 12, 20, 38, 62 and 80 %. Each plate has its own screen angle (blue 16°, yellow 45°, pink 74°, period about 7.3 px at 1080p). The dots are fixed to the paper, so a pan slides the image under a fixed screen.
3. **Must-have: misregistration and imperfect ink.** Each plate has an offset that is fixed per shot (±1–3 px). On accents it gets a kick of 8–14 px that decays with ringing in about 0.25 s. In held moments it drifts up to 24 px and snaps back on the downbeat. Solids show pinholes, feed streaks and blotchy density, which change only at cuts. The grain boils at 12 prints per second.
4. **Bonus: printed type with a paper trap.** Text is on the blue plate inside a 4–8 px paper knockout halo, so the other plates show coloured fringes around it. Headlines get the double-hit. Subtitles sit on a paper-white knockout strip. Type prints with a roller wipe on its word time and leaves on a cut. It never fades.
5. **Forbidden:** three tints stacked in one area (mud), process CMYK, black keylines, opaque screen-print colour, cross-dissolves, soft digital wipes, any printer brand or machine trade dress, and flat vector fills with a noise layer on top.

**Composition rule:** one horizon, one big flat disc and one small subject in a wide frame, with lots of solid paper and solid ink, and text on empty sky or on a knockout strip. Every area uses at most two plates, and at most one of them as a tint.

## Type (substitutions)
- **Bricolage Grotesque** 800 caps (the source's title face). Used for titles (110–200 px), lyrics (112–150 px for verses, up to 184 px for choruses), fact numbers (up to 300 px) and the date.
- **Space Grotesk** 500–700, in place of Jost (not installed). Used for kickers (tracked caps 30–36 px), labels (50–56 px), notes (38 px), captions (42 px on a paper strip) and the end-card sub line (32 px).

## Motion tokens
- Words print with a left-to-right roller wipe that starts at `w.s − 60 ms` and runs for 0.14 s (outQuint). The layout never moves. On a cut to a new line, the old line is gone.
- Plate offsets are fixed per shot. A kick lands on each downbeat (scaled to 55 %) and on every cue or line entrance at full size: 4 px in verses, 6–10 px in the pre-chorus (it grows per line), 13 px in choruses and 14 px at the snap after a drift.
- Cycles act on twos (12 fps): tree and grass sway as a travelling sine wave, and the reflection wobbles. Pans move on ones.
- Roller sweeps (inOutCubic, about 0.5 s) bring a plate in or take it away. The zine pages of the rapid-fire facts turn with a 0.2 s sweep on each item time.
- Exits are cuts. The tram is left out of any shot that a caption overlaps.

## Section evolution
- Title: frame 0 prints in register (each plate at its resting ±1–3 px); the first beat lands a kick. The scene is a river skyline: a pink sun disc, a yellow sky in stepped tints, a blue-tint skyline with arched bridges, a green water field with the reflection on its own plate (the blue water tint is knocked out under the disc, so the sunk half prints pink + yellow, never three plates), and a blue quay with knocked-out bricks. Title 2 prints with roller wipes while a small tram crosses the frame.
- Verse: wide lateral tracking. The scene changes by line between three shots: hills with a yellow disc, flat poplar silhouettes (tint body, solid shaded half) and a crossing tram drawn as a flat plate silhouette (tint body, solid skirt, yellow windows); the river skyline; and a straight top-down map of two-plate fields with long tinted shadows, cropped inside the 96 px margin and starting below the lyric block, which sits on open paper.
- Pre-chorus: plates as story. Line 1 is one ink (blue only), yellow rolls on at line 2, pink rolls on at line 3, and line 4 is full colour.
- Chorus: a ground-level low angle. One huge disc and big foreground blades sway on twos. The disc jumps sides by line (a match cut on a flat shape), and on alternate lines the sky drops to paper. On "We are the maximalists" (the second time) and "Maximalists ×3", the disc grows over the whole frame (an overprint transition) and shrinks back. The second chorus swaps the inks (yellow disc on a pink-tint sky).
- Call: two inks in dialogue. A blue disc and a pink disc step together, one beat at a time, and overprint into violet.
- Bridge: halftone scale. The push goes into a printed sun until its dots are shapes (period 46 → 210 px).
- Outro: one ink left. Pink lifts off at line 2 and yellow at line 3, which leaves the one-plate river. "For the team" drifts and then snaps into the end card.
- Facts: zine pages with a different plate pairing on each page (a disc on yellow, a pink tint over a blue ground, yellow stripes over a blue tint, and a yellow-tint disc on solid pink).
- Fact cards cycle three layouts: a growing pink disc over a yellow field, the top-down map, and stepped pink columns that arrive one per beat. OCT 21 holds a registration drift that snaps back on a downbeat.
- CTA: pull back to reveal the paper (the sheets stop inside the 96 px margin, the small skyline print sits above y 950, clear of the body text). The print shrinks onto a stack of earlier prints on a blue table. The title has the double-hit, and the date prints on a yellow strip on the downbeat.

## Textures
Built once at load (seeded): halftone tiles that tile exactly (lattice (a,b),(−b,a) in an a²+b² px tile) at 5 levels × 3 angles, the paper with fibre, 2 sheet-density textures (feed streaks, blots, pinholes) and 3 boil-grain textures, which are pre-combined into 6 ink textures. Each frame uses one destination-out per plate and three multiply composites. There is no per-pixel work per frame. Speed is about 8.6 fps with `--workers 1` on a loaded machine.

## Banned
Black outlines, CMYK dot patterns, three stacked tints, gradients, glow, dissolves, per-frame registration jitter, text that is not on the blue plate, and any printer brand mark.

## Sources
Lemo-Opuscar (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar — `community/lemo-opuscar/styles/risograph/STYLE.md`. We used STYLE.md, DEMO.md and poster.jpg as the reference for the plate pipeline, the ink set, the screen angles, the registration grammar and the double-hit. We built the plate model on 2D canvases (separate plate canvases multiplied onto the paper) in place of the demo's WebGL shader. We used none of its code, story, characters or shots. Engine: `engine/STYLE_API.md`.
