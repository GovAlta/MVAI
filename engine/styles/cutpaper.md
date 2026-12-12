# cutpaper — torn-paper collage, on twos

**Pitch:** every word is a torn paper card slapped onto a full-bleed paper world; warm, handmade, busy with small life.

**Use it for:** friendly invitations, community and culture pieces, kids/education, anything that should feel human-made rather than corporate.

## Palette
- Paper `#fbf6ea` (cards, tags), ink `#2a1d18` (all text), **orange `#ec7a4f` = the hero only** (hero sung word, the key fact, the deadline card).
- World walls (one per section): mustard `#d9a441`, pink `#f3a3bf`, cream `#f3ead6`, sky `#cfe2ee`, mint `#a9d9c6`, teal `#3f9f9a`, blue `#4c6fb5`, purple `#8c7ad8`, yellow `#f6cf55`, night `#1d2650`, navy `#26315f`.
- Props: green `#5aa05a`, wood `#c08048`; crayon shades `#c4542e`, `#97582b`, `#e3d5b5`.

## Type
- Display (lyrics, titles, facts): **Shrikhand** 400, sentence case as sung; lyric 125–290 px, facts up to 300 px.
- Labels, kickers, captions, sub copy: **Patrick Hand** 38–66 px on paper tags.
- Text is always ink on paper or ink on orange (≥ 5.8:1).

## Motion tokens
- On twos: shapes, boil, wipes and pops use `q2(t) = floor(t·12)/12`. Lyric onsets stay exact: a card starts at `w.s − 80 ms`, and is visible on its onset frame.
- Pop: `spring(q2(lt) + 1/12, ζ 0.48, 2.4 Hz)` (paper slap with overshoot).
- Line exit: 0.22 s, cards drop and spin (quadratic), about 60% of the entrance.
- World change: torn-edge wipe in 0.34 s, `outCubic`, paper-white rim along the tear.
- Beat pulses: `exp(−q2(t − beat)·k)`, exact onset with a stepped decay. Bunting swings on beats, the sun and the star buddy bob/“wow” on downbeats, the city trembles on beats, stars twinkle.
- Caption: tag rises in 0.35 s `outBack`, leaves in 0.22 s.

## Textures
- Torn edges (densified polygon, seeded normal jitter, 6% big notches), soft shadow (blur 14, offset 3/7, rgba(35,20,10,.32)).
- Grain stipple and crayon hatch baked into every cutout; patterns clipped inside: stripes, dots, gingham, lines.
- All cutouts cached as sprites (LRU, 6 Mpx budget); worlds cached as full-frame canvases (2 kept). No full-frame grain pass (keeps PNG frames small).

## Signature moves
- Word cards: each sung word lands as its own slightly tilted paper card; hero words land on orange.
- One paper world per section: title table + bunting + sun; verse sky city with trembling paper towers; dusk with paper planes on downbeats; pre gingham with balloons; chorus sunburst with double bunting; call rings; bridge night with moon and twinkling stars; outro yellow burst; CTA navy with stars.
- Stickers (stars, flowers, dots, diamonds) pop onto the wall margins on every downbeat and pile up (5 in calm sections, 12 in choruses).
- Fact cards: big orange card + hand-lettered label strips + a star buddy with a face that pops in and reacts.
- Facts: one card per item, the previous flies off; progress pegs.

## Banned
- Orange for decoration. Pure black, gradients as backgrounds, glow, particle bursts, smooth 60 fps tweening of shapes, fading props with alpha, bare type with no paper behind it.

## Credits
- Cut-paper spec and palette: cth9191/animate, https://github.com/cth9191/animate (`styles/cut-paper/STYLE.md`, `kit.js`), used as reference only.
- Engine and contract: `engine/STYLE_API.md`, reference style `engine/styles/swiss.js`.
