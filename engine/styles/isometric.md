# isometric

**Pitch:** a calm 2:1 dimetric world of white extruded blocks. Every line of type is printed on the face of a platform. The platform's columns rise in a diagonal wave and carry their slice of the type up with them.

**Use it for:** product or process explainers, civic and B2B pieces that should feel precise and constructive ("we build it"), lyric videos that need clarity more than heat.

## Palette (no other colour)
- paper / faces `#FFFFFF` (about 97% of every frame)
- edge hairline `#A4A4AC` (silhouettes, sharp edges); inner hairline `#E0E0E4` (seams, flat floor tiles, unsung ghost words)
- accent `#232327`: exactly one solid dark cube per frame (crease lines `#6E6E76`). It means "you are here": it hops to the sung word and from platform to platform
- type ink `#2E2E34` (lyrics, big numbers, labels, ≥ 11:1 on white); secondary text `#5C5C64` (kickers, notes, captions, 6.3:1)

## Type
- Display: Inter 800, uppercase, tracking −0.03 em, sheared onto the +x face: matrix (1, ∓0.5, 0, 1.2247). Vertical strokes stay vertical and the baseline follows the 26.57° iso axis. Glyphs look about 1.22× taller than the font size.
- Lyric font size 110–230 px (one fit pass per platform, 1–4 rows, the largest size that fits the safe box wins)
- Kickers: Geist Mono 500, uppercase, tracking 0.14 em, at least 26 px. Labels: Inter 700, at least 34 px. Notes: Inter 500, at least 28 px
- Captions and sub-lines: flat (not sheared) Inter 500/600, 32–40 px, centred, with a 44 × 2 px rule above them (from the cth9191 caption habit)

## Geometry
- Projection x→(u, u/2), y→(−u, u/2), z→(0, −1.2247u). The world origin is set per platform so that the platform plus its cube fit inside the 96 px safe box (bottom 852 px when a caption is shown)
- Tile T = 0.33 × font size. Platform = nL × 2 columns of T × T. Island border: 3 tiles back, 2 right, 1 front and 1 left. Tiles that would cross the safe box are dropped. Outer-ring tiles are dropped at random (30%, seeded) to give an organic edge
- Every line is a constant 2 px hairline. Painter's order: behind tiles, then (stacked plates), then columns by i+j, then front tiles. White fills do the hidden-line work
- Mirror variant (MIR = −1): the same world seen from the other side, so the type reads falling. Lines alternate between the two in verse, pre, bridge, call and facts. Chorus, outro, titles, facts and the CTA always rise

## Motion tokens
- Column rise: `M.sp(t − tin + 0.06 − (i+j)·0.028, 'snappy')`, with the wave travelling left to right
- Column drop: inExpo over 0.14 s, staggered `(i+j)·0.008` s, starting 0.22 s after the next platform starts (the new wall wipes over the old one)
- Old text drops into its row mask 40 ms before the next platform starts and is gone 120 ms later. Words rise out of a caps-height row mask with the `snappy` spring at sung time − 60 ms. Unsung words show as inner-grey ghosts
- Island entry: a diagonal wave at `ke·0.022` s, with a 0.5 T bump on each tile
- Beat waves: a bump of 16 s⁻¹ attack and 5.5 s⁻¹ decay at `(i+j)·0.028` s. Verse and titles take downbeats at 0.4 T. Pre, bridge, call and facts take every beat at 0.38 T. Chorus takes beats at 0.45 T plus downbeats at 0.75 T. Outro takes beats at 0.4 T plus downbeats at 0.6 T
- Cube: `M.track(ζ 0.82, 3 Hz)` along the face, with a hop of 0.9 cube sizes over 0.3 s on each word. On a platform change it travels from platform to platform in screen space on a `ui` spring, with a 150 px arc
- Hold life: on title and fact platforms the cube hops between the big words on downbeats

## Section variety (island height maps)
title: sparse steps · verse: scattered blocks · pre: stairs climbing away · chorus and outro: a pillar skyline behind the wall, and the wall stands on two stacked plates · call: a comb · bridge: a front ledge plus pillars · fact and facts: a plate ring · cta: a two-tier ring

## Textures
None. No grain, shadows, gradients, glow or vignette.

## Signature moves
1. The type rides the columns: each column clips its slice of the text, so a sentence assembles itself as the wave passes
2. The dark cube is the only accent, and it hops word to word and platform to platform
3. Diagonal beat waves roll through the island floor

## Any content
- Platforms come only from the timeline: titles, facts, facts items, lyric lines (chunked to about 20 characters), the CTA. Missing kicker, label, note, date or sub leave no gap; an empty CTA falls back to the film title, or the previous platform holds
- Lines faster than 25 characters a second (rapid narration) get platforms of about 1.5 s, so each one can rise and settle. Unknown sections play as verse (so narration still alternates sides)
- Frame 0 shows the first platform already standing. Long CTA rows split in two; a CTA date already in the call is not repeated. Long captions wrap to two lines (34 px floor)
- During the rise and drop each column draws only the glyphs on its slice

## Banned
Colour beyond the single accent. A second dark element. Shadows, gradients, grain, glow. Lines thicker or thinner than 2 px. Edges off the iso axes. Camera shake or zoom bumps. Type on top faces. Content that is not in the timeline.

## Credits
- cth9191/animate, isometric line-art style: projection, palette, hairline rule, diagonal-wave rise `(i+j)*0.028`. https://github.com/cth9191/animate
- Engine: motion-studio `M` (closed-form springs, `M.track`)
