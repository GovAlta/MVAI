# eraroman — "Pompeii Floor Mosaic"

**Pitch:** every frame is a Roman floor laid in stone, AD 79: square tesserae cut by grout. Running-wave borders and geometric carpets surround one tabula ansata on the centre axis, and the words are set in it stone by stone as they are sung.

**Use it for:** invitations, commemorations and statements that should feel permanent, civic and handmade. Words you would carve in stone.

## Palette
| Role | Hex |
|---|---|
| Wall field (limestone cream) / halo white | `#e4ddcd` / `#f5f1e8`. Panel field `#f0ebdf` |
| Basalt black (wave, lattice, frames) / outline brown | `#2c2829` / `#46322a`. Letters `#24201d` |
| **Accent (one meaning: the key word / the claim)** | Pompeian red `#a3291f` (frames use `#a8322a`, deep red `#7c221d`). Red on the panel field is about 5.9:1 |
| Gold / ochre (cubes, scales, pegs; hero word on the dark bridge panel) | `#d0a23c` / `#9d8e6f`, `#cba344` |
| Greys (cube faces, inserts) | `#c9c1b2`, `#908981` |
| Grout | `rgb(124,114,102)` ±8, with a bevel lit from the top left |
| Sinopia (the guide drawing of words not yet sung) | `#cdbc9f` on cream, `#5e554d` on the dark panel |

Source: huashu-art-motion recipe 04_roman (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

References studied (Wikimedia Commons, public domain, contact sheet at `out/refs/eraroman/接触表.jpg`): the Cave Canem threshold floor in Pompeii (a white field with black crosslets and black bands), the Alexander Mosaic from the House of the Faun (vermiculatum in earth tones, with halo rows following each contour), and the black-and-white scroll floor in the House of Bacchus and Ariadne at Thuburbo Majus (rinceau on a white tessellatum field).

## Signature
1. **Must have:** every form is made of discrete stones with visible grout. Each stone has one colour (no gradient inside a stone, no anti-aliasing). Stones are rotated squares with jittered sides and a bevel lit from the top left. Each stone keeps its own fixed colour jitter (±5–8 %, ±7 grey, 9 % warm, 7 % cool).
2. **Must have:** stones come in three sizes. 12 px for the floor field (tessellatum), 6 px for the emblema panels and big letters, 3 px for small inscriptions (vermiculatum), so each size is half the one it sits in. The finer work sits inside the coarser field.
3. **Must have:** contour rows. Each panel has a row of white stones around it in the field. Free-standing chorus letters are spaced apart and get two rows of white halo stones and one dark keyline row, made by square dilation on the 6 px stone grid, so the contour steps around each letter (andamento). The coarse field stones touching the keyline turn to wall cream, so the carpet bends round the figure instead of ending in a straight cut.
4. **Must have:** a framed, axial floor. An outer black/white running-wave (Vitruvian scroll) band with stepped corner squares, then a red and black rule, then a repeating carpet, with one tabula ansata (dark/red/dark frame rows, dovetail ears, gold pegs) centred on the axis.
5. **Bonus:** inscription conventions. Heavy monoline capitals (Archivo Black, never hairline serifs, which break at stone scale) and red triangular interpuncts between words. Unsung words wait as a pale sinopia guide drawing from the moment the panel (or, in the chorus, the line slot) exists, so the slab is never empty.
- **Forbidden:** smooth gradients, glow, thin hairlines, sub-stone smooth sliding, saturated non-earth colours, photographic depth, figures or the source vignette (girl, cat, Vesuvius).
- **Palette relationships:** lights lean warm (cream, ivory limestone, never pure white). Darks lean to warm basalt brown-black, never blue-black. Colour comes from earth stones: red, ochre, gold, with grey and slate as the cool notes.
- **Nearest neighbours:** `pixel` / `pixelrpg` use a perfect grid with no grout, no bevel and no stone jitter. `stainedglass` uses lead lines around large translucent cells with light through them. Here the stones are opaque, matte and small, and they come in three sizes nested inside each other.

## Composition rule
A Roman floor is axial and framed: border bands around a repeating geometric carpet, with one framed tabula or emblema on the centre axis carrying the message. Lyrics, facts and the end card all sit in that one central slab. Captions get a small slab in the lower band. Facts get a floor of compartments (2×2 for up to four items, 3×2 for up to six).

## Carpets by section
Title: gold lozenge net on Pompeian red. Verse: crosslet field, then lattice with rosettes, then black scroll, in turn for each line. Pre-chorus: imbricated scales. Chorus and outro: tumbling-block cubes (red/gold/black, or white/grey/black), with the words free-standing on the carpet and no panel. Call: concentric rings. Bridge: scroll and rings with an inverted dark panel (white letters, gold hero word). Facts: black-and-white compartments. CTA: red lozenge net.

## Motion tokens (stones never move; colour travels across them)
- One tabula per lyric cue, laid in 0.26 s before its first word (ready-laid when the cue starts right on its word) and lifted in 0.16 s at the cue end. Inside it the lines swap: the old letters are lifted in 0.05 s, the next line shows at once as the sinopia guide, and each word is **set stone by stone** in a seeded order from `w.s − 130 ms` to `w.s − 60 ms`, so it is readable at its onset. Only one line state is ever in the slab (no overlap). Lines too long for three rows at 112 px are split into pages of three rows.
- Chorus and outro: free-standing letters on the carpet with no slab; the unsung words of the current line wait as pale guide letters on a pale halo field.
- Small type (3 px vermiculatum) is set and lifted three times faster than big type (about 0.06 s), glyph by glyph on its grid with a one-stone joint and a wider word space, so no partial label reads on a phone.
- Emphasis comes from the content (`M.hero` / `M.key`): those words take the red (gold on the dark bridge panel).
- The running wave advances 1 stone per beat (2 in the chorus) and lurches 4 stones on each downbeat.
- The carpets step on the beat. A red ring of crosslets travels outward, rosettes change colour square to square, scale rows climb, the scroll travels, rings expand one band per beat. Cubes flip (their face colours rotate) on downbeats, and the compartments invert on downbeats, stone by stone.
- When the carpet changes (on each line), the new carpet is re-laid over the old one stone by stone in 0.32 s, starting 0.6 s before the line's first word, so it is finished before the word is set.
- The fact number is set on the first downbeat after its panel. Labels follow it.

## Implementation
Clean forms first (pattern functions per stone, text paths drawn into class layers at grid resolution), then the medium pass (each cell becomes one class colour with its fixed jitter, then the cached grout/bevel/wear layer goes over it). The grout layers for the three grids, the reveal masks and the pattern tiles are all built once at load. Per frame there is only a 14 400-stone loop plus small `getImageData` reads of the 320×180 and 640×360 class layers. A 1080p frame renders at about 8.4 fps with one worker, including encoding.
