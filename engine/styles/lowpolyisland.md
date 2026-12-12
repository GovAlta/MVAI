# lowpolyisland — "The Island That Grows"

**Pitch:** a tiny faceted hex island under an orthographic isometric lens grows tile by tile on the beat, from a dawn sea to a lamp-lit starry night, and each sung word rises out of a water line.

**Use it for:** calm, warm films about building something together, such as programs, cohorts, launches and "we grew this" stories. Use it when the piece should feel crafted, hopeful and easy to read.

## Signature
1. **Must-have:** flat-shaded low-poly geometry. Pointy-top hex columns have a thin top cap over a darker side colour, with small seams between tiles. Props are built from primitives: box houses with gable roofs, cone pines, icosahedron trees, a striped lighthouse, lamp posts, dock planks and boats. Each facet is lit on its own by a keyframed sun and a hemisphere ambient. Turntable shots re-colour the facets.
2. **Must-have:** the scene uses an orthographic camera and has no horizon. A faceted sea dissolves into a vertical screen-space sky gradient, so the island looks like a model suspended in colour. The projection never changes. Shots change only through azimuth, elevation (low 0.40 for wide sky, high 0.90 for the bridge "map") and pure zoom.
3. **Must-have:** light tells the time. Keyframed palettes run dawn → day → golden → a vivid chorus day → dusk → night → a time-lapse sunrise → dusk → night. At night only warm emissives stay bright: windows switch on one house per two beats, lamps pop on in the call, and the lighthouse lamp spills warm light onto nearby tiles. Stars show only where the haze is thick.
4. **Must-have:** arrival curves carry the motion, and the growth is scheduled on the beat grid. Tiles rise from the sea (cubic ease, then damped-sine overshoot) with a splash ring and spray, one tile per beat. Floors and lighthouse rings drop with volume-preserving squash. Trees and lamps pop (1 − e^(−9s)·cos 17s). Title letters and lyric words rise one by one from under a water line and settle.
5. **Bonus:** a camera-facing Gaussian beam with a halo turns one notch per beat, like a clock hand. Each chorus downbeat sends a radial hop through the island and adds a 3% zoom punch. Subtitles carry a small flat-shaded hex icon whose top colour follows the time of day. **Forbidden:** outlines, black, textures, perspective, dissolves, smooth-shaded blobs, voxels, film grain.

**Composition rule:** the island floats in colour with a lot of empty space around it. Text takes the free sky band above it, or the free half beside it, and never sits on the island. The camera framing is solved for each shot from the island's projected extent.

## Palette
| Role | Hex |
|---|---|
| Sand top / side | `#F3DFAB` / `#E2C68E` |
| Grass tops / earth side | `#93C96C`, `#7FBD62` / `#C99C6E` |
| Rock top / side | `#B4B8BD` / `#8F949C` |
| Walls | `#FBF3E6` `#F5C2B0` `#B5DCCB` `#A9CBE8` `#F7DF8F` `#E9C9E6` |
| Roofs | `#D9644A` `#4F7FB8` `#E0874F` `#6A5A8E` `#C9504A` `#3F8F86` |
| Day sky zenith / horizon, sea deep / shallow | `#8FCBE6` / `#E9F3F0`, `#3AA3B8` / `#86E0D2` |
| Dusk sky | `#6F6FA8` → `#FFA888` |
| Night sky / sea | `#12163A` → `#4A4478`, `#23264A` |
| Type ink (light skies) / cream (dark skies) | `#1C2546` / `#FFF7EA`, picked per block by measured contrast against the sky and sea behind it |
| **Accent (one meaning: the lamp light, i.e. the call)** | warm emissive `#FFC676`: windows, lamps, the beam, and the OCT 21 / APPLY BY date at night |

## Type
- **Geist** 600/700 caps with wide tracking (0.05–0.14 em) stands in for Josefin Sans. It is used for titles, fact numbers and the end card, 110–210 px. Kickers use Geist 500 at 26–30 px, tracked 0.3 em.
- **Fredoka** 600 stands in for Quicksand. It is used for lyrics (110–184 px), labels (50 px) and subtitles (40 px). Cream text gets a soft dark-blue drop shadow, and subtitles sit on a soft dark-blue shadow pool, not in a box.

## Technique notes
The sea is a screen-space triangle lattice. Its vertices are displaced by summed sines, and each triangle is shaded from its own normal into 9 levels per row, batched into a few fills. Hazing toward the horizon colour removes the horizon line. The shallows are one union path under the tiles, with a foam hex ring at each water line. Contact AO is a dark band at each side's water line, plus a soft footprint under the props. Glow and beam are sprites cached at load and drawn additively. Painter's order is by orthographic depth, and the meshes are convex with back-face culling. About 12 fps with one worker at 1080p.

Source: Lemo-Opuscar "Low-poly Isometric Island" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/lowpoly-island
