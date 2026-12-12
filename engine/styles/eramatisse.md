# eramatisse — "Cut-Paper Jazz"

**Pitch:** the 1947 *Jazz* cut-outs come to life. Gouache-painted paper is cut with scissors and pinned to the studio wall. Every word is a cut-paper piece slapped onto its own timestamp, and the algae sway around their roots.

**Use it for:** joyful invitations, launches and culture pieces. Use it for any film that should feel hand-made, bold and generous, not corporate.

## Palette
| Role | Hex |
|---|---|
| Studio wall (unpainted paper) | `#F2ECDD` |
| Cobalt (text sheets, Polynesia dark tile) | `#1D4FB8` |
| Sky (Polynesia light tile) | `#4F95DC` |
| Black (text sheets, Icarus night) | `#141414` |
| White paper (cut letters, algae, fact sheets) | `#F7F3E8` |
| **Accent (one meaning: the hero word and the call to act)** | yellow `#F7D21E`. Hero words and the CTA date are yellow letters, always on cobalt or black (5.0:1 and 12.5:1) |
| Motif papers (never under text) | red `#E2322A` · green `#1F9A5A` · pink `#EF6F9A` · orange `#F28A24` · violet `#5B3A9A` |

Source: huashu-art-motion recipe 30_matisse (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

## Signature
Reference anchors (Wikimedia Commons, contact sheet `out/refs/eramatisse/接触表.jpg`): the 1953 *Papiers découpés* poster (a red algae on pale blue), *Harmony in Red* (1908: blue arabesques on a flat red field), and the Merion *Dance* (1932, the cut-contour figure rhythm). *Woman with a Hat* and *Blue Nude* (1907) only confirm the Fauve colour. *Jazz*, *Polynesia* and *L'Escargot* themselves are not on Commons, so they come from the recipe text.

1. **Must have: scissor edges.** Every form is a polyline resampled every 14–26 px with ±2 px seeded jitter and joined by straight segments. The lettering gets a static low-frequency displacement and a hard alpha threshold, so it has no soft anti-aliased edge.
2. **Must have: gouache inside the paper.** Each sheet shows its own brush streaks (2600 cached strokes, overlay). Cut pieces take a window of one 2048×1400 streak sheet that covers the whole form at even density; cream and yellow papers use a warm, weaker variant, and black paper a softer one. The colour is opaque and flat, with no gradients and no shading on the form.
3. **Must have: pinned to the wall.** Each piece casts one shadow (5,6 / blur 4 / rgba(10,20,40,.34)). When a piece is lifted the shadow moves out to (21,26) and the piece grows 10%.
4. **Bonus:** broad lobed algae as in the 1953 poster (a thick stem whose two edges swell into round lobes that alternate left and right and sweep up toward the tip, with deep scissor notches between them, one closed polygon), irregular yellow stars, white birds, the L'Escargot square spiral, and Harmony-in-Red arabesque leaves.
5. **Forbidden:** outlines or keylines, gradients, glow, halftone, any figure or face, and the source's girl and cat. Text never goes on red, sky, pink or green, because the contrast is too low there.

Palette relationships: saturated hues abut at full strength with no transition tones. Lights lean to warm unpainted paper (`#F7F3E8` / `#F2ECDD`), never pure white. Darks lean to cobalt and a warm ink black, never grey. Only the shadow is cool (blue-black at 34%).

**Composition rule:** this is a *Jazz* plate. The frame is cut into two or three abutting fields of painted paper with a slightly slanted seam. Text is pasted as cut letters into the largest calm field (cobalt or black). The other field carries the motifs, and a big organic form rises from its bottom edge.

## Type
- **Shrikhand** 400 for every lyric, title and fact number, 110–240 px. Each word becomes a cut-paper sprite, cached once, with a scissor-edge displacement and streaks inside. Its swelling, brush-like curves read as shapes cut freehand.
- **Caveat** 700 for kickers, labels, captions and the CTA sub lines, 40–62 px. It stands in for Matisse's brush handwriting on the text pages of *Jazz*.

## Motion tokens
- Words: on `w.s − 60 ms` each word is slapped onto the sheet. It starts lifted (shadow far, 1.1× scale, a small tilt) and settles pinned in 0.22 s (outQuint). Unsung words wait as 13% ghosts. A settled word is one plain blit with its shadow baked in.
- Line change: the next plate is laid over the old one. A cut edge with its own shadow sweeps across in 0.32 s, and the old words peel up in 0.18 s.
- Motifs move in paper logic. Algae sway around the root (`sin(2.8t+φ)·0.11`) with a beat kick, and their curl breathes in scaleX (0.93–1.0). Stars spin and twinkle (`.82+.22 sin(7t+1.9k)` plus a beat pulse). Bird wings beat (scaleY `.55+.45cos 13t`).
- Counting: one scatter piece is pinned per downbeat (Jazz scatter). One arabesque leaf is pinned per half-beat, one star per beat (chorus), and one snail square per beat (bridge and CTA).
- Chorus: the two Icarus sub-fields swap colour on every downbeat, like turning a page of *Jazz*.
- Exits are about 60% of entrances: sheets peel in 0.2 s (inExpo).

## Section evolution
- Title: a three-field plate (red with a white algae | cobalt with the text | Icarus night). The second title uses Polynesia | black | arabesque.
- Verse: the Polynesia checker rotates through three versions (cobalt/sky, green/sky, sky/white Oceania) with big algae and a bird. The text sheet sits left or right, or on top for long lines.
- Pre-chorus: Harmony-in-Red arabesques grow leaf by leaf on the beat.
- Chorus: an Icarus night of stars popping on beats and sub-fields that swap on downbeats. Each plate composes its own algae from its seed: one large lobed form rising off (and cropped by) the bottom edge, plus zero to two companions of other scales, lobe counts and colours, sometimes one hanging from the top. No two plates tile the same row. The text sheet is black or cobalt.
- Call: a red sun-star on yellow that breathes on every beat.
- Bridge: the L'Escargot spiral, which accumulates one square per beat across the whole cue.
- Outro: Lagoon pink/orange sheets with swaying algae.
- Facts: a pinned white sheet carries the claim (cobalt Shrikhand). OCT 21 is on a black sheet in yellow. The rapid-fire cue uses four sheets that are slapped on with their items. CTA: cobalt and black fields with the snail spiral.

## Performance
Every sheet colour is pre-blended with the gouache overlay at load and filled as a pattern, so there is no per-frame overlay. Word sprites and settled pieces are cached with their shadows baked in. The page has no film grain.

## Self-score (author, fix round 2; an independent reviewer decides)
Signature 31/35 · medium 17/20 · composition 13/15 · form 13/15 · motion 7/10 · technical 5/5 = **86**. Fixed: streak texture now covers each whole sheet (the old patch came from a leftover canvas translate), lobed algae replace the thin branch stickers, Oceania algae are black and yellow on the sky/cream checker, and the lyric inset is 120 px.
