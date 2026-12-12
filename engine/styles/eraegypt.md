# eraegypt — "Tomb Wall Registers"

**Pitch:** a New Kingdom tomb wall (c. 1350 BC) that is still being painted. Flat mineral pigments sit on buff plaster inside stacked registers, under a khekher frieze. The scribe drafts every word in red ochre, then fills it in black with the brush on its beat.

**Use it for:** heritage, history, "built to last" or foundational announcements. Any film that should feel monumental, ordered and patient, but still alive on the beat.

## Palette
| Role | Hex |
|---|---|
| Plaster wall / dark mottle | `#e6d6ad` / `#cdb889` |
| Inscription field (whitewash, type ground) | `#f1e8d0` |
| Text (carbon black) | `#231a14`. Outline brown is `#3b2215` |
| **Accent, rubric red (one meaning: the key word)**: hero words, fact numbers, the date | `#a3281f`. On the field it is about 6:1 |
| Red-ochre draft and rule lines | `#a8342a` (draft at 10% alpha, a faint guide only) |
| Four-colour block band | red `#b8322a` · Egyptian blue `#2a58a8` · yellow `#e2b13a` · malachite green `#2e8a55`, with cream `#f2ead6` gaps |
| Yellow-ochre ground (Sennedjem) | `#d9b25a` |
| Night ceiling (bridge) | navy `#1c2236`, with stars `#e2b13a` |
| Aten disc / rays / hands | `#c8372b` / `#c23a2a` / `#b4452c` |
| Secondary | terracotta `#d4936a` · turquoise `#3fa6a0` · lapis `#2c56b0` · gold `#e0ab38` |

Source: huashu-art-motion recipe 02_egypt (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

## Signature
References, checked on the contact sheet (`out/refs/eraegypt/接触表.jpg`): the Tomb of Nebamun fowling fragment (British Museum), the Tomb of Nefertari QV66 (Museo Egizio archive photo), and the Tomb of Sennedjem, TT1.

1. **Must have: registers on ground lines.** The wall is cut into horizontal bands. Every motif stands on a painted black ground line, with four-colour block bands between registers and the khekher frieze at the top. Nothing is in perspective and nothing overlaps in depth.
2. **Must have: flat mineral pigment with a thin, uneven brown outline.** Fills are unshaded: red and yellow ochre, Egyptian blue, malachite, carbon black and gypsum white. The outline is a 2–3 px brown (`#3b2215`) that breaks toward umber along its length, never a comic black.
3. **Must have: hieroglyph columns between red rules.** 24 glyphs re-drawn from the source library, written stroke by stroke with a dash reveal, top to bottom.
4. **Bonus: emblematic motifs.** The Aten with rays ending in hands, the winged sun disc, the cartouche, the round-topped stela, the papyrus marsh with birds, the garden pool seen from above with trees in profile, Meidum-style geese, zigzag water, the star ceiling and the akhet sunrise.
5. **Bonus: the surface of an old wall.** Plaster mottle multiplied over the frame, pits, hairline cracks, pale abraded patches, and paint losses at the wall's edges (never over the text field).

**Forbidden:** shading or gradients, perspective or depth, glow, a thick black cartoon line, purple, Greco-Roman motifs, and figures of people (no girl or cat from the source scene).

**Palette relationships:** lights lean warm and chalky, toward the buff plaster. White is gypsum-cream, never pure white. Darks lean to warm carbon brown and Egyptian-blue navy, never neutral grey-black. Saturation is mineral and slightly dusty: every strip is cached with a 0.8 px blur, 0.9 saturation and a 7% plaster wash.

**Nearest neighbours:**
- Giotto or Renaissance fresco models volume, uses a blue sky and a perspective box. This style has none of these.
- Persian miniature raises the ground plane and covers the page in fine, all-over pattern. This style keeps strict horizontal registers, large flat fields and empty plaster.
- Pop Art comic uses thick black outlines and Ben-Day dots. This style uses thin brown outlines and no screen.

**Composition rule:** the wall is stacked into horizontal registers, each standing on a painted ground line. Words occupy their own whitewashed inscription register, between red guide rules and flanked by glyph columns. Motifs march in the registers above and below, and facts stand on a round-topped stela.

## Medium
- First layer: clean forms (paths), drawn into cached strips and sprites.
- Second layer, per shape (`tempera()` + `pig()`, load time only): a soft offset copy lets pigment bleed 1–2 px past the outline; patchy pigment density (thin areas let the plaster show through, thick areas go darker) on every saturated fill (ochre, Egyptian blue, malachite, red); chalky abrasion speckle where a second noise field is high; dark outlines broken toward umber. Applied to the frieze, block bands, register strips, winged disc, hills and every moving sprite (geese, birds, fish, ducks, lotus pads), so motifs that move carry the medium too.
- Third layer, every frame: the SURF plaster multiply (mottle, pits, cracks), then the abrasion and loss overlay, then grain.

All textures are built at load (value noise at 480×270, scaled up; noise sampled with mirror wrap so no seams). No per-pixel loops per frame.

## Form
- Garden (Nebamun): a mixed row of sycamore figs and persea (crowns built from rows of single leaves in five greens, scalloped silhouettes, red or yellow fruit) and date palms (chevron trunks, fronds with leaflets, red date clusters). Heights, kinds and positions are seeded, so no two trees are copies. The pool has an ochre sand rim, lotus of varied size and colour, lily pads, tilapia in four colours and two swimming ducks.
- Geese (Meidum): four species variants (bean, white-fronted with blaze and belly bars, red-breasted with neck stripe, pale goose), breast feather-scale rows, three banded covert rows, dark primaries with pale tips, orange legs. Sizes vary per bird and one in five is grazing, head down, changing on the beat.

## Motion tokens (the painter's logic: nothing moves in depth)
- **Words:** each one appears first as a red-ochre draft outline. 60 ms before its timestamp, a 0.14 s brush wipe fills it in carbon black (rubric red for hero words), with a reed-pen mark at the leading edge. A line leaves only after its last word has ended: the whole block lifts 26 px and fades in 0.14 s (no wipe through the glyphs); the next line may start painting during that fade. Fact, title, rapid-fire and caption blocks leave the same way (0.22–0.26 s, about 60% of their entrance).
- **Glyph columns:** re-written for every line, one glyph every 50 ms, each in 0.3 s.
- **Aten:** the hands open on every beat (exp decay) and the rays extend 6% on downbeats. In the chorus the disc changes position with each line (centre, left, right), and the second chorus uses a cream ground with a river register below.
- **Stepped hand-drawn loops:** birds flap at 8 fps and fly at 12 fps. The pool and river zigzag shift at 12 fps, and fish swim at 12 fps.
- **On the beat:** the geese take one stride per beat (0.2 s outQuint), and the scarab pushes the sun disc one notch per beat while the disc rolls.
- **Painted in on the beat:** stars on the bridge ceiling, amulets in the frieze (ankh, djed, shen, nfr) and lotus buds opening.
- **Outro:** the akhet sun rises a step on each downbeat.

## Section evolution
- Title: Aten and cartouche, then the winged disc and a two-row cartouche.
- Verse: marsh with birds, alternating with the garden pool, over a river or lotus register.
- Pre-chorus: a goose procession over lotus.
- Chorus: Aten over the amulet frieze.
- Call: scarab and sun.
- Bridge: star ceiling, alternating with geese.
- Outro: akhet sunrise.
- Facts: a stela flanked by glyph columns or by papyrus columns, alternating.
- Rapid-fire facts: an offering-list grid.
- CTA: a stela with the winged disc, papyrus columns, and the date in a rubric cartouche.

## Type
- **Fraunces** 800 and 900 caps, for lyrics (110–176 px), titles and fact numbers. Its soft wedge serifs read as brush-painted capitals.
- **Archivo Narrow** 600 and 700 tracked caps, for kickers, labels and captions (28–44 px). Its narrow forms suit inscription columns.

## Self-score (protocol 16, self-assessed, fix round 2; expect an independent reviewer to mark it lower)
| Item | Score | Note |
|---|---|---|
| Signature | 33/35 | Registers, flat pigment, glyph columns, block bands and frieze. Outline is now warmer brown. |
| Medium | 16/20 | Per-shape density patches, edge bleed and chalky abrasion on every cached layer and sprite. Text itself is clean by design. |
| Composition | 13/15 | Register logic is consistent. The call section register is sparse. |
| Form | 13/15 | Garden trees and geese redrawn after Nebamun and Meidum with seeded variation. |
| Motion | 8/10 | No early or slicing exits. A short crossfade overlap where lines follow each other with no gap. |
| Technical | 4/5 | Deterministic. About 5 fps on a heavily loaded machine (load average over 100). |
| **Total** | **87** | |
