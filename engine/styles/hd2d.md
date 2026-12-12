# hd2d — "Lantern-Lit Diorama"

**Pitch:** a toy-world RPG trailer. Flat pixel sprites stand in a lit, fogged 3D miniature set seen from high above through a tilt-shift lens; every lamp throws a real shadow, and the words arrive in framed gold-rimmed dialogue boxes, typed on their sung timestamps.

**Use it for:** invitations, onboarding journeys and "join the party" films that should feel like the opening of an adventure, warm and precious rather than loud.

## Signature
1. **Must have: a pixel-textured 3D miniature set under real light.** Boxes, gable roofs, piers and cliffs are rasterised in an oblique high three-quarter view at one texel density (4 screen px per texel), with ramp colours through a 4×4 Bayer dither. They are lit per texel at load by a dim cold key and warm practical point lights with ray-tested shadows. Nothing is a flat shape with noise on it.
2. **Must have: tilt-shift focus band plus heavy bloom and vignette.** One sharp horizontal band sits on the tiny subject. Above it (far) and below it (near) the world blurs. Every practical gets an additive glow sprite that the bloom spreads, and the frame edges fall away into a warm ink vignette.
3. **Must have: two temperatures.** A large cold or pale ambient (blue harbour fog, violet dusk, grey-white snow light) against small warm practicals (windows, braziers, lanterns, green crystal glow). The practicals switch on in counted order on beats, and the sprite shadows swing when they do.
4. **Bonus: sprites step, everything else glides.** Flat 26-texel hooded sprites with a 1-texel selout outline idle in two frames on the beat. Fire steps through a 4-frame pixel atlas at 10 fps, while camera, lights, dust, rain and focus move smoothly every frame. The hero is the only figure in crimson, and carries the lantern.
5. **Bonus: RPG grammar for every word.** Chapter cards in tracked inscriptional capitals for titles. Dark translucent dialogue boxes with a thin gold double border, corner diamonds, a name plate on the top edge and a blinking caret for lyrics. An item window for facts, a menu with a moving cursor for the rapid-fire facts, and an italic serif subtitle band for captions.
6. **Forbidden:** pure black (the darkest value is warm ink `#120E14`), film grain, eye-level views, voxel or cubic characters, a camera that shakes or spins, wipes, neon gradients, and text drawn straight on the busy world without a plate or band.

**Composition rule:** the world always looks down on a diorama whose sharp band and lit subject sit in the upper half of the frame; all words live in framed RPG plates in the lower half (or as a centred chapter card over a dimmed set), so the lamp-lit toy world and the text never fight for the same space. The camera enforces it: for every cue it measures the plate top and re-aims (and if needed zooms) so the party's feet stand at least 80 px above the plate, with the tilt-shift focus band on them; small title labels sit on dimmed gold-ruled bands.

## Palette
| Role | Hex |
|---|---|
| Warm ink (darkest value, vignette) | `#120E14` |
| UI plate (dark translucent navy) | `rgba(14,18,34,.88)` → `rgba(6,8,18,.92)` |
| UI metal: gold border / gold text | `#E2C989` / `#E8D5A4`, title gradient `#FFF3CF` → `#E2C27C` → `#A8803E` |
| Paper white (dialogue and subtitles) | `#F4EFE4`. On the plate it is about 15:1 |
| Practical light (amber window, brazier) | `#FFB45A` / `#FFD58A` |
| Harbour night fog / water | `#2A3A5E` / `#16223E` |
| Market dusk sky / lanterns | `#5A3E6E` / `#FF8FA0` |
| Snow mine daylight / crystal glow | `#C9D2DA` / `#6CF0B0` |
| **Accent (one meaning: the team and the call)** | crimson `#A3242B`: the hero's cloak, the plates behind "maximalist(s)", the CTA date plate. Paper white on crimson is 7.2:1 |

## Type (substitutions)
We do not have the source faces (Cinzel, Cormorant), so:
- **Cormorant Garamond 700 caps**, tracked 0.10 to 0.16 em, in place of Cinzel, for chapter cards, titles, fact items and the end card (96 to 210 px).
- **Cormorant Garamond 600** for the typed dialogue text (lyrics, 112 to 140 px), and **600 italic** for subtitles, labels and sub lines (44 to 60 px).
- Name plates use Cormorant Garamond 700 caps 30 px, tracked 0.14 em.

## Motion tokens
- Words type on at `w.s − 60 ms`, letter by letter over at most 0.14 s. The layout is fixed, so nothing moves while it is read. The page clears at each new line.
- Dialogue box: rises 14 px and fades in over 0.35 s, exits in 0.2 s. The caret blinks on the beat.
- Practicals pop on one per beat (counted), with an ignition flare of 1.5× decaying in 0.25 s. Flames flicker as summed sines (±18 %). One level drives the light patch, the glow and the sprite tint together.
- Camera: one shot per lyric line (wide push, 3/4 push, lateral track, dive close, rising pull-back), a monotone ease between two keys with no overshoot. A new set enters through a 0.25 s fade to ink and a 0.35 s fade up.
- Bridge storm: slanted rain and a lightning flash curve (strike, dip, re-strike, decay) on every second downbeat.

## Section evolution
- Title and first facts: night harbour, very high and far, band on the tiny party on the pier.
- Verse 1: harbour windows light one by one, then a cut to the violet-dusk market under pink lanterns.
- Pre-chorus: market lanterns pop on per beat, counted.
- Chorus: the festival plaza; the beacon ignites on the first downbeat and the ring of lamps lights on beats, and the shadows jump. The second chorus starts with everything lit and tracks the other way.
- Call and the cohort menu: plaza, held wide.
- Verse 2: the snow mine at noon, daylight with no practicals; then the green crystals light line by line.
- Bridge: the harbour returns in a storm (green-grey fog, rain, lightning).
- Outro: the plaza at dawn. End card: the harbour at dawn, the hero resting at a glowing save crystal.

## Performance
All set geometry, G-buffers, per-light patches and the sprite frames are built once at load. A frame composes a 560×330 texel buffer, upscales it once, and does tilt-shift and bloom on small canvases. There are no per-pixel loops per frame.

## Source
Source: Lemo-Opuscar "HD-2D" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/hd-2d

We used STYLE.md and poster.jpg (local copy `community/lemo-opuscar/styles/hd-2d`) for the grammar, and the demo's `px.js` and `ui.js` only as a technique reference (Bayer ramps, selout, the dialogue box). We copied no story, characters, places or shots.
