# celanime80s — "City Lights on Tape"

**Pitch:** a late-80s Japanese OVA opening played off a videotape on a CRT. Flat cels with hard-edged shadows sit over airbrushed neon-city plates, chrome titles glow through the frame, and a courier in a blue suit rides a white-teal bike through the rain.

**Use it for:** music videos, launches, recruitment and nostalgia pieces. Any film that should feel like the opening credits of an adventure.

## Signature
1. **Must-have: four layers that contrast.** Airbrushed painted plates (sky gradients, glowing windows, neon tubes, wet street reflections) are painted once at load for each colour model and only slid. Flat cels sit on top of them. Light glows through the frame. A tape/CRT pass finishes every frame.
2. **Must-have: cel rendering.** Each cel is a flat fill, then a hard shadow crescent (the shape minus a copy of itself shifted toward the light), a hard highlight crescent, a 3–5 px neon or warm rim, and a coloured outline. Outlines are never pure black and there are no gradients inside a cel. This applies to the courier and bike, the moon, the rooftop, the sailboat, the fact panels and the date tag.
3. **Must-have: backlit chrome type.** Heavy italic Latin in a chrome gradient (sky → white horizon line → violet → pink → gold) with a dark outline and a neon outline. It flickers on at 12 fps, a light band sweeps across it, and a star glint fires off its first letter. Bloom with a red-orange halation lifts it.
4. **Bonus: limited-animation timing and speed grammar.** Cels are stepped on twos (12 fps): the bike's bounce, wheel spokes, the scarf and hair in a 4-drawing cycle, and the panel slams. Camera moves, rain and light sweeps run on ones. Radial and flat speed lines play in the chorus, every fact opens with a 2-frame inverted impact frame, and chorus starts get a white flash.
5. **Bonus: videotape on a CRT.** Scanlines fixed to output pixels, darkened corners, a shifted soft-colour bleed, faint dropout streaks, and tracking-noise tearing (a rolling band with shifted slices) on section changes.
6. **Forbidden:** moe faces, uniform black vector lines, gradients inside cel shapes, film-print scratches or gate weave, digital dissolves and wipes, brand names or invented sign words (the neon signs carry abstract glyphs only), and a colour filter over the frame in place of a real colour model.

**Composition rule:** a small flat hero (or a held block of type) sits in a huge painted world. The type stays in the upper-middle band, where the airbrushed shadow sits behind it, and the bottom ~120 px stays clear for the tape subtitle.

## Palette
| Role | Hex |
|---|---|
| Night plate (sky top → mid → horizon) | `#03021A` → `#0D0A36` → `#2A0D3A` → `#521650`, haze `#FF4FA8` |
| Dusk plate | `#1C1A52` → `#5A2A6E` → `#C0507A` → `#FF9A5A` |
| Dawn plate | `#2C3A7A` → `#7A6AA8` → `#E88AA0` → `#FFD2A0` |
| Neon tubes (environment only) | `#FF3FA4` `#35E7FF` `#FFD23F` `#FF5A3C` `#B36BFF` `#4DFF9A` |
| Windows | gold `#FFD98A`, cyan `#9FE8FF` |
| Courier (day model, multiplied per hour) | suit `#2F6FE2` / shadow `#1D45A2` / highlight `#86B6FF`, stripe `#F4F6FB`, fairing white `#F3F6FC` + teal `#1FC4B2`, wheels gold `#E2B24E`, skin `#FFD9C4`, hair `#4A3472`, warm rim `#FFB070` |
| Type: subtitle cream / sung word / ink outline | `#FFF1B8` / `#FFD23F` / `#140A26` |
| Chrome (sky → horizon → violet → pink → gold) | `#E8F6FF` `#7FC8FF` `#FFFFFF` `#4A3A8A` `#FF6AA0` `#FFD08A` |
| Second speaker colour (kickers) | `#A8ECFF` |
| **Accent (one meaning: the team and the call to act)** | neon magenta `#FF3FA4`. Used for the outline of the key term (the video's own title words, `M.key`), the courier's scarf, the sailboat's jib and the APPLY BY tag. Ink on magenta is 6:1 |

## Type (substitutions)
We do not have the source faces (Kanit 900 italic, Barlow Semi Condensed, Dela Gothic One), so we use these instead:
- **Archivo 900 italic** in place of Kanit for the chrome titles, chorus lyrics and fact numbers (114–270 px).
- **Archivo 800 italic** for verse lyrics (110–150 px). It is cream with a thick ink outline and a soft shadow: the tape-subtitle grammar scaled up to lyric size.
- **Archivo Narrow 600** in place of Barlow Semi Condensed for captions (52 px, cream-yellow, thick outline, 110 px above the bottom), kickers (tracked caps, 34–40 px) and labels.
- We do not use katakana lines, because only timeline text may appear.

## Motion tokens
- Words come in at `w.s − 60 ms` in three drawings on twos: white-hot at 1.05×, then 1.02×, then settled. The word being sung is gold and sung words are cream. Unsung words wait in a pale cool chrome (`#BDB6E2`, chorus `#C9C6EE`) on the full ink outline, so they pass 4.5:1 on any plate, the coming line is readable and the layout never moves. Lines never exceed two rows on the street plate; a longer line moves the camera to the rooftop sky. Lines hard-cut at the start of the next line.
- A light band sweeps across held type on every downbeat (every beat in the chorus), using source-atop on the type layer: the light moves, not the drawing.
- Fact panels slam in on a snappy spring stepped at 12 fps and leave in 0.2 s (inExpo). Notes follow 250 ms later and travel 55% as far.
- Titles flicker on at 12 fps (0 → 1 → 0.35 → 1 → 0.7 → 1), then a light sweep runs across them and a star glint fires.

## Section evolution
- Title: a starry night sky, flat blue speed lines, a skyline sliding behind a rooftop.
- Skylines are three airbrushed layers (soft face falloff, city glow brushed up the lit edge, neon spill, window light in runs with a wide bleed halo) with painted haze between them. The rooftop is a 2800 px cel strip (water tank, stair hut with a lit door, AC units, dish and mast, a billboard back) and each section views a different stretch of it.
- Verse: the camera changes on every line. It moves through a side-tracking street with the courier (three parallax layers, rain, wet reflection), then a rear-view canyon with lamps rushing past, then a rooftop with the cel moon. Verses in the first 40% of the film use the night colour model, later ones the dusk model; the dusk street puts the courier larger, on the left.
- Pre-chorus: a crane rise over the dusk rooftop.
- Chorus: speed. It alternates between the canyon at 3× speed with radial speed lines and the street at 1400 px/s with flat speed lines, where the courier is a low-angle close-up (1.7×, cropped by the frame, the camera tilted into the lean); the second chorus mirrors it. Chrome caps, a white flash on entry, tracking noise. Chorus 2 is at dusk.
- Call: the night rooftop, held.
- Bridge: a slow pan across a painted harbour sunset, with a lighthouse beam sweeping on each downbeat and a cel sailboat.
- Outro: the same street and canyon repainted in the dawn colour model with the courier riding the other way home, then the dawn rooftop on the last outro cue.
- Facts: they alternate between the night street repainted out of focus (neon halating through rain) and a dusk sky with a skyline and a radial burst.
- CTA: the night rooftop crane, with a chrome title and the magenta date tag.

## Performance
All plates, the rooftop, the harbour, the out-of-focus insert plate and the scanline/vignette overlay are cached at load. Each frame, the post pass does one 1/4-size downscale. Bloom is a self-multiplied 240×135 copy plus an orange 80×45 halation, and a single upscale carries both the bloom and the colour bleed. There are no per-pixel loops. The courier is a full colour-model cel (suit, fairing, gold wheels, face, headphones) drawn each frame on twos. Measured 9.7 fps with 1 worker (120 frames in 12.4 s) at load average ~40 on 8 vCPUs.

Source: Lemo-Opuscar "80s Cel Anime" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/cel-anime-80s

The port follows STYLE.md and poster.jpg. The demo's `cel.js` (the crescent shading, ribbons and flutter) and `bg.js` (the street, skyline and reflection plates) were used as technique references and re-implemented here. No story, characters or shots from the demo were used. Engine: `engine/STYLE_API.md`.
