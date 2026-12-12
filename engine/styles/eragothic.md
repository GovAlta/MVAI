# eragothic — "Gold Leaf and Rubric"

**Pitch:** a c. 1290 Gothic illuminated manuscript page that is being written as you watch: burnished, tooled gold leaf under gabled arcades, a gold-and-blue initial for every line, and a scribe's pen setting each word in ink on its timestamp while the light moves across the gold.

**Use it for:** ceremonial invitations, charters, launches of programs and anything that should feel solemn, crafted and lasting rather than techy.

## Palette
| Role | Hex |
|---|---|
| Parchment / parchment shade | `#ECDFC0` / `#C9AE80` |
| Gold leaf (low → base → high) | `#9C6A1A` → `#D9A63A` → `#F8DE86` |
| Ink (text, outlines) | `#2B1A12` (wet ink `#0E0704` dries to it in 0.6 s) |
| **Accent: rubric vermilion (one meaning: the word that matters)** | `#AD1F28` on parchment (5.4:1). Used for hero words, kickers, fact values in the rapid-fire bays |
| Lapis blue (initial fields, plaques, gables) | `#24449E` / deep `#142A6A` |
| Painted red / rose ground | `#C3262E` / `#A8252C` |
| Pink (gables, towers, initial fields) | `#E7A3AA` |
| Green (ground lines, trees) | `#55A03C` / `#2F6E26` |
| White (pearls, filigree) | `#F8F2E2` |

## Signature
Anchored on three public-domain originals fetched with `fetch_reference.py` (out/refs/eragothic/接触表.jpg): the Psalter of Saint Louis (f. 7r, Paris, 1260s), the Maciejowski Bible (Paris, c. 1250) and the Queen Mary Psalter (London, c. 1310, f. 259 detail).
1. **Must have:** burnished, tooled gold-leaf grounds (diaper lattice, punched dots, leaf seams) that catch a moving light. Saint Louis, Maciejowski. Ours: per-pixel leaf texture + 46 px lattice + a goldness mask so the slanted highlight lands only on gold.
2. **Must have:** flat, saturated tempera (lapis, vermilion, rose, green) closed by a dark, slightly uneven ink outline; no modelling gradients. All three. Ours: `flat()` = fill + short pigment streaks + double offset ink line, then a mottle multiply and pigment-wear specks baked into every plate.
3. **Must have:** architecture as the frame: gables with crockets, pinnacles, colonnettes of red/blue/pink blocks with white pearls, lancets of red/blue lozenge glass. Saint Louis, Maciejowski.
4. **Must have:** the written page: ruled lines, ink text, vermilion rubrics, the illuminated initial (gold frame, blue or rose field, white filigree), red/blue line-fillers and pilcrows. Queen Mary Psalter (line-filler bar, rubric), Maciejowski (initial).
5. **Bonus:** marginal vinework with three-lobed ivy leaves in blue/red/gold and gold bezants, and a marginal drollery (a snail crawls the lower vine).
- **Forbidden:** modelled 3D shading, gradients as colour, neon, glow, photographic texture; figures, saints, halos and crosses (no people in this port); text set directly on gold without a parchment leaf or a blue plaque; the stone-dark hall and light-through-glass look (that is `stainedglass`, the nearest neighbour).
- **Light / dark relationships:** lights lean warm (gold toward `#F8DE86`, parchment toward cream, highlights are additive warm white on gold only). Darks lean warm brown-black (ink `#2B1A12`, gold shadows `#9C6A1A`, parchment edges darkened in umber), never cool grey. The cool notes are the saturated lapis fields, which stay flat.
- **Different from neighbours:** vs `stainedglass`: a bright parchment page lit from the front, with gold leaf as the light-catching material and text written in ink, against a dark hall with transmitted light. vs `engraving`: colour flats and leaf, not hatching.

## Composition rule
One architectural frame holds both the miniature (a gold- or diaper-ground bay under a gable) and the ruled text block. Text lives only in the ruled parchment column (or on a parchment leaf inset in the full arcade), and every line opens with an illuminated initial that anchors the block's top-left. Verses alternate the tall miniature left/right per line, choruses use the full-width arcade with the words on an inscribed leaf, titles and the end card hang an arcade frieze over open parchment, and the rapid facts sit under four bays.

## Type (substitutions)
No blackletter face is available, so: **Cormorant Garamond 700** for lyrics (112–196 px) and labels, 600 italic for notes and the banderole caption; **Fraunces 900** for the Lombardic-style initials; **Fraunces 800** for fact values (gold chrysography on lapis plaques).

## Motion tokens
- The scribe writes: each word is revealed left to right by a pen nib over 0.16 s, 60 ms before its timestamp; wet ink dries from `#0E0704` to ink over 0.6 s; unsung words wait as a 7% leadpoint ghost on the ruling.
- The initial is laid 0.3 s before the line: painted top-down in 0.22 s, then a burnish band crosses its gold frame with a glint.
- Line-filler: when the last word is written, a vermilion/blue zigzag runs to the end of the ruled line (0.45 s) and ends in a gold bezant.
- Burnish light: a slanted band (slope 0.45, uniform speed) crosses the gold once per downbeat in verses, on every beat in choruses and outro, with four-point glints where it passes strong gold. It is the light moving, not the gold.
- Glass: seeded lozenges flash on each beat (1.6x in choruses). Ivy sways continuously and kicks on beats (1.8x in hero sections). The snail creeps 16 px/s.
- Cuts: each lyric line is a new folio (plate swaps on the line's lead-in); lyric exits are a 0.12 s fade; facts and titles are scraped off by a 0.1 s full-strength wipe (no translucent crossfade), captions unroll from the centre in 0.32 s and roll up in 0.18 s.

## Section evolution
Title: gold frieze with trees, rosettes and towers. Verse: tall gold miniature with window/trees/towers alternating sides. Pre: red/blue checker diaper with roundels. Chorus: full-width gold arcade (3 bays, then 4 in chorus 2) with the inscribed leaf. Call: vermilion ground with gold rinceaux. Bridge: lapis diaper with white stars and gold bezants. Outro: checker arcade, then rose. Facts: gold or rose miniature beside a lapis plaque. CTA: five-bay frieze, rubric date band, pilcrow clauses.

## Performance
All grounds, leaf, parchment and plates are cached offscreen canvases built once (per-pixel work only at load); the goldness mask is computed once per plate. Per frame: one plate blit, one half-resolution gradient-shaped mask composite for the burnish, vines, text; painted initials are cached per letter once laid. No film grain. About 18 ms per frame measured in-browser.

## Medium (fix round)
- Gold is laid sheet by sheet (jittered 128 x 120 px sheets, each at its own tone, with its own burnisher direction), with broken, wandering seams and bright overlap lips, a hand-tooled diaper whose incisions wander and skip, missed and displaced punches, and abrasions where the red bole shows.
- Ink is a quill line: hairline plus seeded runs of heavier pressure and a dry off-register pass; gable bands share it.
- Tempera fills drift 1-3 px off the drawn line (registration) and build up a darker rim against the edge.

## Margins
Vines run at x 116 / 1804 with leaves hanging only toward the page, and the bottom vine (half plates only) at y 962; every plate keeps its gables, colonnettes and base bars inside 96..1824 x 96..984 (checked by pixel scan).

## Source
Source: huashu-art-motion recipe 05_gothic (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion
Recipe `skills/mg-huashu-art-motion/references/风格配方/05_gothic.md` and scene `scripts/engine/scenes/05_gothic.js`: the leaf texture formula, lattice tooling, goldness mask, sweep, arch/gable/pinnacle/colonnette/window geometry, ivy vines and glass twinkle were re-implemented inside the style's IIFE. The girl, cat, mouse and Latin text were not ported. Engine: `engine/STYLE_API.md`.
