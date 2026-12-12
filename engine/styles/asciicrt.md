# asciicrt — "Amber Phosphor Terminal"

**Pitch:** a single monochrome amber CRT where every image is real glyphs on a character grid: lyrics are typed terminal output on the sung timestamps, facts print as ASCII banners made from their own letters, and the only camera is the grid scale.

**Use it for:** developer tools, data and systems stories, launches told as a log, and anything that should feel like a machine patiently waking up and talking back.

## Palette
| Role | Hex |
|---|---|
| Unlit glass (warm near-black) / bezel | `#0A0705` / `#020101` |
| Phosphor ramp: dim → normal → overexposed | `#A44F06` → `#FFB000` → `#FFEFD0` |
| **Second colour (one meaning: the team)** | ice `#A8D2FF`, deep `#5F93C6`. Used only on the video's key words (its own title terms, `M.key`; "maximalist(s)" in the original song). It switches on once, at the downbeat of the first sung key word (chorus first, else anywhere), and stays on through the CTA banner |
| Inverse video | glass-coloured letters on an amber `#FFB000` block (10:1) |

Source: Lemo-Opuscar "ASCII / CRT Terminal" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/ascii-crt

## Signature
1. **Must-have: everything is a glyph on a 1:2 monospace grid.** VT323 drawn from a stroked prerendered atlas (the stroke stands in for beam spread). Pictures come from procedural grayscale negatives (2×4 samples per cell). Each cell's mean picks a glyph by measured ink coverage, with a 4×4 Bayer plus hash dither, and cells below the threshold stay blank. No free pixels, vectors or HUD panels.
2. **Must-have: one phosphor, lit by brightness alone.** Dim, normal and bold come from the deep → amber → near-white ramp, with inverse video for hero words. Materials are lit the way the source describes. Far ridges are darker and sparser, near ones brighter and denser, each plane has a thin bright rim and the slopes facing the sun are lit. Towers have a lit face, a dotted shadow face and lit windows. The dial has a shaded dome and a knurled rim. The sun is a dense, overexposed disc with a sparse halo.
3. **Must-have: typing is the edit.** Sung words type in at machine speed from `w.s − 60 ms`, each character flashing hot and decaying with τ = 0.1 s (analytic afterglow). Titles are typed by hand at an uneven pace. A block cursor blinks on alternate beats, then stops blinking for the final held frame. The previous line jumps one step up the buffer and dims.
4. **Bonus: font size = camera, plus CRT physics.** The picture grid pushes in or pulls out on each line, and choruses kick in on every downbeat. A new picture redraws top to bottom in cell rows with a bright leading row while the old one decays. The dial steps one notch per downbeat (past ten), and the rays and rings step on beats. The post pass adds scanlines, multi-level bloom, rounded curved glass with an inner shadow, a faint reflection and ~1 % flicker. Captions are the LOG strip: a dim separator, an inverse `>` tag and uppercase text typed at 50 px.
5. **Forbidden:** green "hacker" rain, pixel-art sprites, vector HUD lines or floating panels, an RGB grille, a crossfade between screens, a second hue used for decoration, and an image passed through an "ASCII filter".

**Composition rule:** terminal output is left-aligned on the grid at the prompt in the upper-middle of the safe area, and its cells overwrite the picture. The ASCII picture lives in the negative space to the right and below, and the bottom rows stay clear for the LOG strip.

## Type
- **VT323** (OFL, the source's own face), cell 0.4 em × 0.8 em. Lyrics use 56 px cells (140 px type) in verses and 66 px cells (165 px) in chorus, call and outro. Titles use 84–96 px cells. Fact labels are 30 px cells (75 px), kickers and sub lines 22–24 px cells (55–60 px), and the LOG strip 20 px cells (50 px).
- Banners for fact numbers and the end card are drawn into the negative from VT323 at 400–600 px with a fattening stroke. Their interior is printed with the letters of the fact itself ("the picture is made of words"). Each banner has a hot top rim, `+ :` edges and a dotted shadow below and to the right.

## Section evolution
- Titles: lit mountain ridges with a sliced low sun. The first frame is finished, with the title already typed.
- Verse: a new picture per line. Signal rings, a hill-shaded contour map, towers with windows, a perspective road with centre dashes, tilted "trembling" towers, ribbons of tape falling across the towers, and a low city.
- Pre-chorus: the sun rises line by line over the ridges.
- Chorus: a knurled dial that turns one notch per downbeat, sunrays stepping on beats, a big sun and a city. The grid pushes on every downbeat. The second chorus turns the dial the other way.
- Call: rings expanding one step per beat. Bridge: towers, road, map and rings. Outro: big suns and rays.
- Facts: a raster-printed banner over a low ridge. The rapid-fire facts scroll earlier items up as log rows, with a `[####....]` counter that jumps cell by cell.
- CTA: one or two banners from the cta text (else the video title; lines with a key word in ice; too-long lines wrap or fall back to big terminal type), the deadline typed and then flipped to inverse video, and the sub lines typed below.

## Performance
All pictures (35 layers), stars and banners are baked once at load. Each frame does only drawImage calls: about 33 ms in-page, and about 10 fps through `render.mjs --workers 1`.

## Sources
Lemo-Opuscar (MIT, © 2026 LemoLab): `community/lemo-opuscar/styles/ascii-crt/STYLE.md` and `poster.jpg`. The demo's `term.js` was used as a technique reference only (atlas, coverage-sorted ramp, Bayer dither). Its story, scenes and shots were not reused. Engine: `engine/STYLE_API.md`.
