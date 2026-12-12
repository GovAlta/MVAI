# paperlantern — "Paper-cut Lightbox"

**Pitch:** the film plays inside a paper-cut shadow-box lamp: five stacked sheets of cut card glow warm from behind, moons and windows burn through, and every sung word is cut through a dark paper strip and lights up on its own timestamp.

**Use it for:** festivals, invitations, cultural stories, gift and keepsake pieces. Any film that should feel handmade, warm and told at a table.

## Signature
1. **Must-have: a value ladder of flat paper sheets.** Five parallel layers (sky, far, mid, near, front), one flat colour each, light and translucent at the back, almost black at the front. Every sheet carries fibre grain, a warm light rim on its top edge, a dark band on its bottom edge, and a soft cast shadow on the sheet behind it.
2. **Must-have: light through paper.** A warm backlight with a Gaussian falloff around the moon or sun, broken up by pulp mottling, is strongest on the back sheets (translucency about .9 at the back to .05 at the front). Windows, lantern bodies and leaf holes are emissive and bloom. Light cues are the big motion: source first, then each sheet in a 0.4 s stagger, then windows one per beat, then the flicker `1 + .06·sin(7.3t)·sin(3.1t)`.
3. **Must-have: text is paper.** Lyrics, titles, facts and captions are cut through dark card strips with notched ends that grow from their left anchor edge. Each sung word is a hole backed by vellum that switches on (with a short flash and a bloom) 60 ms before it is sung. Unsung words wait as dim unlit holes.
4. **Bonus:** one seal-red accent (the team and the deadline); the East-Asian paper-cut vocabulary of the source (pointed ridged peaks, auspicious cloud scrolls, stepped gables, upturned eaves, round lanterns on strings, a moon reflected in water); slow camera moves with depth parallax and a 0.6 mm hand-held drift.
5. **Forbidden:** flat shapes without rim, shade and shadow; a pale front layer (it flattens the box); cool or neon light; squash, stretch or morphing; whip pans and digital zooms; a second saturated colour used as decoration.

**Composition rule:** the frame is inside the box: a full-bleed stack with its light source in the upper third and a near-black front sheet along the bottom, and the text strip hangs in front of the stack in the upper middle, never in the bottom 200 px.

## Palette
| Role | Hex |
|---|---|
| Night village ladder (title, verse 1, end card) | sky `#0a1330` → far `#6a86c2` → mid `#3f5a92` → near `#2a3a6e` → front `#0e1532` |
| Desert dusk ladder (pre-chorus) | `#f0c890` → `#c07850` → `#8a4a30` → `#6a3020` → `#1e0e08` |
| Festival ladders (chorus 1 / chorus 2) | violet `#24164e` → `#7a6ab0` → `#4a3c80` → `#0b0718`; harbour `#0e2c44` → `#5c8fb0` → `#2f5b7c` → `#06101a` |
| Teal city, green valley, dawn ladders | `#5f9a92` / `#7aa880` / `#f7d9b8` → `#d29a8e` → `#200c16` |
| Vellum forest ladder (bridge, warm pale) | `#f4dfb4` → `#c9a678` → `#8c6a4a` → `#5a4030` → `#120c08`, light `#ffc878` |
| Text strips (cut card) | `#15121b`, warm rim `#ffcf8a` |
| Light (lit letters, windows, moon) | `#fff1d0` → `#ffc46e`, windows `#ffb862` |
| **Accent (one meaning: the team and the deadline)** | seal red `#b3261e` / light `#ff8a66`. Used for the word "maximalist(s)" when lit, the seal on the team title and end card, and the OCT 21 plaque |

Ladder rule in code: mid and near sheets are baked one step darker than their swatch (×0.62 and ×0.45), translucency .8 / .34 / .13 / .04 back to front, and the near-black front sheet is about 150 px tall. Back sheets carry low-frequency pulp mottling (denser and thinner patches) so the light through them is uneven, and every sheet and strip has a slightly irregular cut edge baked at load. Unlit word holes sit at about 2.5:1 on the strip so a line can be read ahead.

## Type (substitutions)
The source asks for an OFL serif such as Cormorant for Latin text; we use the faces in `engine/fonts.css`:
- **Cormorant Garamond** 700, lyrics and titles (110–176 px), cut as holes in the strips. 600 italic for labels and captions (40–50 px).
- **Fraunces** 600 caps for fact numbers (96–230 px): sturdier strokes keep a cut-out number readable.

## Motion tokens
- Strip grows from its left edge in 0.26 s (outQuint), exits by retracting into its right edge in 0.16 s (inExpo).
- Word light: on at `w.s − 60 ms`, 0.12 s rise, flash `exp(−8·dt)`.
- Plaques slide up into the box like paper on a stick (`panel` spring) and drop out in 0.25 s.
- Scene change: 0.7 s dissolve, then the new lamp turns on: sheets light back to front in a 0.4 s stagger, windows one per beat.
- Chorus: on every downbeat the moon blooms, lanterns swing about their string pivots and the camera makes a short dolly push.

## Sources
Source: Lemo-Opuscar "Paper-cut Lightbox" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/paper-lantern

We used STYLE.md and poster.jpg for the grammar and palette, and read the demo's `paper.js` only for the technique (sheet finish, analytic glow). No code or story was copied. Engine: `engine/STYLE_API.md`.
