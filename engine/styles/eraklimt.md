# eraklimt — "Gold Leaf Mantle"

**Pitch:** Vienna 1907, the golden period. A tall mantle full of flat ornament stands against a quiet field of hammered gold leaf, a flower carpet runs along the foot, and each sung word is gilded into the leaf at the moment it is sung.

**Use it for:** celebrations, invitations, honours and launches. Any film that should feel precious, warm and slightly ceremonial without going Art Deco black.

## Palette
| Role | Hex |
|---|---|
| Bright leaf (Adele field: dark → mid → light) | `#B88A34` → `#D6A848` → `#F8DE8C` |
| Kiss wall (olive-brown gold, multiply mottle) | `#5C461E` → `#8A6E38` → `#BEA056` |
| Stoclet cartoon paper (bridge) | `#C8B286` → `#DDC79C` → `#EEDFBC` |
| Night (call section, Beethoven-frieze dark) | `#16100A` → `#422E16` |
| Ink (type, contours) | `#1D140C` |
| Ivory / lacquer black (rectangles, checker, tiles) | `#F4EFE2` / `#141010` |
| Gold rim and highlight | `#D6A845` / `#F2CF6A` |
| Ornament colours (inside motifs only) | red `#C03A2A`, blue `#2A4A9A`, purple `#6A3A8A`, green `#2A7A5A`, meadow `#2C4A2A` |
| **Accent (one meaning: the sung hero word and the date)** | the black lacquer plaque `#141010` with a gold rim and ivory letters (about 17:1) |

Lights lean to warm lemon-gold and ivory. Darks lean to olive brown on the wall and brown-black inside the ornament. Saturated colour only lives in small motifs and the flowers, never in large areas.

## Signature
Anchored on three originals (fetched to `out/refs/eraklimt/`): *The Kiss* (1907-08), *Portrait of Adele Bloch-Bauer I* (1907), and the *Tree of Life* cartoon for the Stoclet Frieze (1910-11).

1. **Must have: gold leaf as the ground**, made per pixel at load (fbm mottle, a horizontal brush drag, grain, 96 px leaf seams, gold and dark dust, tooled spirals pressed into the gesso). It is never a flat yellow fill.
2. **Must have: flat ornament set against the flat gold.** Vertical black and ivory rectangles with gold rims (his), concentric red/ivory/blue discs, gold spirals on brown discs and dot clusters (hers), almond eyes and checker tiles (Adele). Each motif is a hand-wobbled flat fill with an uneven dark contour, under an oil-on-gesso multiply mottle.
3. **Must have: one tall draped mantle**, an irregular leaning column with an off-centre head and shoulder bulge, a neck dip, a swelling drape and a hem that flares into the flower carpet, with a 3.6 px ink contour and a 26 px gold border band set with black tesserae and ivory dots. The pattern is a packed mosaic, and his rectangles and her circles usually share one mantle, split by a gold seam. Figure and ground are both gold, so only the contour and the pattern density separate them.
4. **Bonus:** the pointillist flower carpet of *The Kiss*, the black and ivory Wiener Werkstaette checker, the bright burnished halo around the words in choruses (a soft, ragged-edged patch of brighter leaf, never an outlined box), and the Tree of Life spiral branches with eyes on the pale cartoon paper.
5. **Forbidden:** faces or figures, a symmetric Art Deco axis, Art Nouveau whiplash curves, neon or glow, gradients used as colour, saturated colour in large areas, and type set over the pattern.

Nearest neighbours: `artdeco` is gold line on lacquer black around a centre axis, and `eranouveau` is brown litho line on cream with whiplash curves. This style has no keylines and no axis. It is gold *surface* (leaf, dust, sheen) with dense, off-centre flat mosaic ornament.

Composition rule: one tall, densely patterned mantle stands off-centre against a quiet gold field. The words are inscribed on the quiet field beside it (on the bright Kiss halo in choruses), and a flower carpet runs along the foot.

## Type
- **Cormorant Garamond** 700 caps, +0.02 em: lyrics (110–150 px), titles (up to 200 px) and fact numbers (up to 230 px). These are Roman inscription capitals, like the lettering of the Beethoven Frieze panels.
- **Cormorant Garamond** 600 italic: subtitles and fact labels (46–50 px).
- **Archivo Narrow** 600 tracked caps (0.16–0.28 em): kickers, notes, tile labels and the caption card (28–34 px), standing in for Secession sans lettering.

## Motion tokens
- Words: before they are sung, no letters show, only the tooled groove they will be gilded into. The line enters 70 ms before its first word, so that word is lit as it appears; on exit the leaf closes over the words from the top in 0.1 s. On `w.s − 60 ms`, ink wipes on from left to right in 0.16 s, led by a bright gold edge. Hero words first open a black plaque from its midline (0.14 s). The layout never moves.
- Line exit: 0.12 s inExpo, rising 10 px (faster than the entrance).
- Mantle: rises 140 px and fades in over 0.45 s (outQuint) on every second line, and changes side and pattern. Its spirals turn one notch per beat, and its eyes blink in turns, one group per beat.
- Kiss halo: reshapes between lines with the `heavy` spring.
- Sheen: a diagonal light band (520 px, α 0.2–0.26, shear −0.45) sweeps at constant speed in 1.15 s from each downbeat in choruses, and from every other downbeat elsewhere.
- Gold dust: four-point stars twinkle by beat group and drift up at 26 px/s. Leaf flakes fall and flip, 34 of them in choruses and 14–20 elsewhere.
- Flowers: nod, and the amplitude grows with `c.beat`.
- Bridge: the Tree of Life grows one branch every two beats and curls into spirals.
- Facts: the claim is gilded on one letter every 50 ms. Rapid-fire tiles open vertically on their item times.

## Section evolution
Title and verse: the bright leaf field, with the mantle switching between his rectangles and her discs. Pre-chorus: Adele's eyes and checker tiles over a green floor with a checker border. Chorus and outro: the dark Kiss wall with the bright halo behind the words, more flakes, a sheen on every downbeat, and a taller meadow (the outro has the flower cliff). Call: night ground, a black mantle with gold spirals, and ivory words. Bridge: the pale Stoclet paper with the growing Tree of Life. Facts: ivory and black tiles with checker heads. CTA: two merged mantles beside the halo, and the date on the black plaque.

## Textures and performance
Cached at load: four leaf grounds (computed per pixel at 960×540, then upscaled, with seams and dust at full size), four mantle patterns (660×1080), the meadow base, flower sprites and flake sprites. There is no per-pixel work per frame. The render runs at about 9–11 fps with one worker at full size.

## Source
Source: huashu-art-motion recipe 18_klimt (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

Local copies: recipe `skills/mg-huashu-art-motion/references/风格配方/18_klimt.md`, and the scene `_incoming/alchaincyf_huashu-art-motion/scripts/engine/scenes/18_klimt.js`. The gold leaf, dust, flakes, sheen, robe motifs, eyes, spirals and meadow were re-implemented from these. The girl, the cat and the interior were not ported. The review followed the source's `15-跨场景风格提炼.md` and `16-风格演示95分协议.md`, with a side-by-side check against the originals in `out/refs/eraklimt-side.jpg`.
