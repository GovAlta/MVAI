# crayonbook — "Crayon Picture Book"

**Pitch:** a children's picture-book page drawn live in wax crayon on toothy warm paper, where the words are printed on the page letter by letter, colouring is the action, and an ultramarine wash makes night fall in the choruses.

**Use it for:** invitations, kids' learning, bedtime-story tone, warm community or team films: anything that should feel tender, hand-made and told as one page of a book.

## Palette
| Role | Hex |
|---|---|
| Paper (warm off-white, tooth embossed, warm vignette) | `#f4efe3` |
| Outline crayon (the one dark colour, never black; all printed words on paper) | indigo `#2d3263` |
| **Accent (one meaning: the team and the call to act)** | red crayon `#cf3b2e`, used only as the loop a child draws round "maximalists", "team", OCT 21 and the CTA date |
| Crayon box | lemon `#f2cc3d`, orange `#e8792f`, leaf `#8bbf4f`, grass `#4f9a43`, sky `#74b9e3`, pink `#f09ab0`, brown `#9a5b34`, white wax / cream `#fbf4dc` |
| The one watercolour (chorus pages only) | ultramarine, multiplied to about `#374380` over the paper |

Source: Lemo-Opuscar "Crayon Picture Book" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/crayon-book

## Signature
1. **Must-have: wax adhesion on paper tooth.** A baked 3-octave tooth map with a horizontal fibre term. Each crayon layer is drawn into an offscreen layer, and the valleys of the tooth are then cut out of it. Heavy pressure (outlines, words) leaves 13% holes. Light pressure (colouring) leaves 40% holes. The paper is embossed and lit from the top left. This is material physics, not noise laid over flat shapes.
2. **Must-have: crayon ribbons that boil on twos.** Strokes have a low-frequency hand wobble, a width variation of ±15%, tapered ends, a darker core and faint light streaks. A new boil seed is used every 1/12 s. Colouring is zig-zag hatching with visible gaps, with each row at a different pressure, a lighter cross-hatch pass, and overshoot past the outline.
3. **Must-have: child logic.** Gable-front houses with a slanted side wall, and suns and moons with faces (dot eyes with a white catchlight, pink cheeks). The faces change pose by substitution on each downbeat, with no in-betweens. Houses and trees knock out the hills behind them.
4. **Bonus: one ultramarine watercolour with wax resist.** It appears only in the choruses. A brush band with a darker wet leading edge sweeps the page (left to right in chorus 1, right to left in chorus 2). The wash pools at the band edges and granulates in the pits. White-wax stars and the moon, hidden on the page, resist it.
5. **Forbidden:** black outlines, dissolves or fades (crayon cannot fade; pages turn, the wash passes, an eraser wipes), dark subtitle boxes (captions sit on a ragged knock-out patch of blank paper), more than about a dozen crayons, a second watercolour, and screen-fixed grain.

**Composition rule:** the page is mostly bare warm paper. A child-logic drawing holds the bottom band and one top corner (hills, houses, trees, sun or moon), and the printed words sit on the open paper between them, never over the drawing.

## Type (substitutions)
- **Patrick Hand** (the source's subtitle face) for the printed words: lyrics at 110–168 px, labels at 44–66 px, captions at 54 px. Each glyph has its own tilt and offset and boils on twos. Words are written left to right from their sung timestamp − 70 ms. The source title face (Gaegu Bold) is not available.
- **Fredoka 700** for hand-lettered titles and fact numbers. Fact numbers are traced in indigo outline, then coloured in with hatching masked to the dilated glyphs.

## Motion tokens
- Drawn things step at 12 fps (boil). Twinkles and the wash edge run at the frame rate.
- Words are written letter by letter, and the newest glyph is revealed left to right. A line leaves under an eraser wipe of 0.13 s, ending 70 ms before the next line.
- Page turn (0.5 s, inOutCubic) between cues: the leaf peels from the right, its mirrored back is shaded toward the fold, and it casts a shadow on the new page.
- The chorus wash sweep takes 0.95 s (inOutSine). It is the only transition into a chorus.
- The red loop is drawn 0.1–0.5 s after the team word is sung. A lemon highlight is coloured behind hero words on paper pages. On night pages, hero words are lemon.

## Section evolution
- Title: the town page. Frame 0 shows the finished title, the sub line is written at 0.5 s, and the sun wakes up.
- Fact / facts / call: a tree page. The fact number is traced and then coloured in a different crayon each time. The facts cue has a tally of crayon circles that are coloured in as each item lands.
- Verse 1: the town, plus one doodle drawn on per line (clouds, birds, flowers). Verse 2: kites, paper planes and stars.
- Pre-chorus: two block towers, one coloured block per beat, alternating sides.
- Chorus: night falls under the wash. One white-crayon shooting star is drawn per line, three stars flare on each beat, and the moon changes pose on each downbeat. Chorus 2 is mirrored.
- Bridge: a road draws itself ahead of the song, and a flag is planted at each line.
- Outro: a big dawn sun rises with a face, and one ray is drawn per beat.
- CTA: the full page tableau. At +4.2 s the camera pulls back past the page edge, and the page lies taped to a wooden desk ("it is a book").

## Performance
Tooth, holes, paper, wash and every page's static colouring are baked at load or the first time they are used (deterministic). Background line work has three cached key drawings that cycle at 12 fps. Measured: 9.4 fps with `--workers 1` (draw time 10–30 ms per frame).

## Sources
Lemo-Opuscar (MIT, © 2026 LemoLab) — `community/lemo-opuscar/styles/crayon-book/STYLE.md` and poster.jpg. Techniques were taken from the demo's `crayon.js` and `gl.js` (pressure layers cut by the tooth, ribbon wobble, boil, hatching with overshoot, wash pooling and resist) and reimplemented in Canvas2D. No story, characters, shots or code were copied.
