# eracutout — "Construction Paper Cut-Out"

**Pitch:** a flat TV-cartoon stage made entirely of scissor-cut construction paper, where every sung word is its own paper strip slapped onto the set on its beat, and the world moves the way cut-out animation does: rigid pieces, pivots, pose swaps and hard cuts at 12 fps.

**Use it for:** friendly, funny, plain-spoken invitations and explainers: team calls, community news, anything that should feel homemade, deadpan and easy to read.

## Palette
| Role | Hex |
|---|---|
| Outline (one thin even line on every piece) | `#17140F` |
| Paper strip (word strips, boards) | `#F5F1E6` |
| Sky / light sky | `#8FC4E4` / `#B4D8EC` |
| Hills / dark hills / ground | `#6AA84F` / `#4F8B3C` / `#5D9A44` |
| Pine / trunk / posts | `#2F5E3D` / `#6E4529` / `#8A5A34` |
| Mountains / caps | `#7D91A6`, `#66798E` / `#F4F5F1` |
| House papers | yellow `#F0C330`, teal `#3D8F86`, pink `#E8908A`, blue `#4F74B8`, orange `#E57A2C`, cream `#EFE4C8` |
| Dusk bands / night / sunrise | `#E8743A` `#E57A2C` `#F6B25A` `#F8D57A` / `#22305C` / `#F2B7A0` `#E8908A` |
| Fact lettering | blue `#4F74B8` with black cut edge |
| **Accent (one meaning: the word or date to remember)** | red paper `#C9342A` with white type (hero words from the timeline, the last fact, the CTA date) |

Source: huashu-art-motion recipe 52_south_park (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

The recipe imitates a commercial TV franchise. Only the generic technique is ported: digital construction-paper cut-out. No characters, faces, eyes, vehicles, logos, the town or any recognisable design. The studio is in copyright, so no reference images were downloaded; the port works from the recipe text and its scene code.

## Signature
1. **Must have: scissor-cut edges.** Every outline is resampled every 14–40 px, each point is jittered ±1–4 px (seeded) and joined with straight segments (the recipe's `P.cut`). No smooth bezier vector edges.
2. **Must have: flat paper fills with one thin, even black outline** (3.2 px). No gradients, no drop shadows, no lighting. Sky gradients are stacked paper bands.
3. **Must have: a front-on flat stage.** Sky band, layered hill planes, one ground line, set pieces stand in a row on it. No perspective and no parallax. The camera changes only by hard cuts (wide, or a 1.2× close-up).
4. **Must have: limited animation.** Pieces are rigid. They slide whole, or rotate on a pivot (foreground pines rock on their trunk for two frames on each downbeat). Positions step at 12 fps. State changes are pose swaps: the sun turns one notch per beat, the sunburst swaps poses, windows switch on and off on beats, birds flap in two poses.
5. **Bonus: construction-paper fibre** (fibres, flecks, slight mottling) multiplied into each piece as it is cut. Stacked-triangle pines, boxy houses with square windows, lollipop trees, a picket fence, paper clouds made of overlapping circles with one outer outline.
- **Forbidden:** torn or deckled edges and soft drop shadows (that is the `cutpaper` torn-collage neighbour), crayon or brush texture inside fills, smooth tweens and fades, 3D or paper-sculpture depth, thick comic outlines with halftone (the `popart` neighbour), characters or faces of any kind.
- **Palette relationships:** lights lean to warm cream paper and clear sky blue. Darks never go to grey shading: they are a darker paper of the same hue (hill → dark hill, pine → dark pine) or the black outline. Saturation is mid and chalky, as dyed construction paper is, never neon.

**Nearest neighbours:** `cutpaper` uses torn edges, drop shadows, crayon and pattern fills on cream paper, with each word on a card. This style uses straight scissor cuts, no shadows, a flat even outline, a TV-set stage and pose-swap motion. `popart` uses an 8 px outline, Ben-Day dots and panel layouts. This style uses a thin outline, plain flat paper and one continuous stage.

## Composition rule
A front-on flat stage: the horizon sits low (y ≈ 700), set pieces stand in a row on one ground line, and the words are pasted in the open sky band above the set like title strips. Fact cards are billboards planted on posts in the ground. Captions sit as a single strip at the bottom.

## Type
- **Fredoka 700** on paper strips for lyrics (110–178 px, one strip per word, each tilted ±2°). **Fredoka 600** for labels, captions and subs (30–46 px).
- **Archivo Black** for titles and fact numbers. Each letter is drawn as its own cut piece (fill with a black cut edge, small random tilt).

## Motion
- Words: a strip is slapped onto the set at `w.s − 60 ms`. It is 1.14× for one 12 fps frame, then still. Unsung words wait as a faint dashed pencil guide, so the layout never moves.
- Line changes are hard cuts: the shot changes and the new line starts. At the end of a cue, the strips drop out as rigid pieces in 0.16 s.
- Billboards, signposts and the end card drop in from above as rigid pieces, stepped at 12 fps with a small overshoot. Exits are hard cuts (about 60% of the entrance time or less).
- Title letters are slapped on one at a time, 55 ms apart.

## Section evolution
Title: a mountain meadow, then a street of houses. Verse 1: meadow and street, wide shots and close-ups. Pre-chorus: dusk bands with windows switching on beats. Chorus: a paper sunburst that turns one notch per beat, with falling paper confetti (orange/yellow; the second palette is blue), cut against street and meadow. Call: a close-up of the meadow. Verse 2: an autumn field with a fence and falling leaves. Bridge: night with stars that pop on beats, lit windows and chimney smoke. Outro: a snowy sunrise with snowfall at 12 fps and rocking pines. CTA: a dusk street with a banner on posts.

## Performance
All worlds, the two sunburst poses (with ground) and the fibre tile are baked at load. The finished end card is baked once. A frame draws one full-frame image plus some dozens of small cut pieces. It takes about 20–35 ms in a page (measured on a heavily loaded machine).
