# era8bit — "World One, Level One"

**Pitch:** a 1985 8-bit side-scroller as a film language. The world is painted pixel by pixel on a 240×135 framebuffer and blown up ×8. Bricks, ? blocks, pipes and hills scroll sideways under fixed pixel lettering, and every sung word pops up like a bumped block.

**Use it for:** upbeat invitations, recruiting and "level up" stories. Use it for any film that should feel like pressing START: playful, loud and instantly readable on a phone.

## Palette
| Role | Hex |
|---|---|
| Outline / void (every sprite part, every letter, night and underground) | `#000000` |
| Sky bands (dark → mid → pale, joined only by (x+y)%2 checker dither) | `#0856ef` / `#47c4f8` / `#aae9fb` |
| Ghost (unsung) words, every world | `#e4e4e4` with the black outline (4.6:1 on the darkest sky) |
| Brick / mortar highlight (top and left edge of every brick) | `#d85214` / `#fbe2a6` |
| Title plaque (dark plate, brick bevel, deep red shadow) | `#881400` / `#d85214` / `#7c0b02` |
| Pipes and hills (shadow / body / light) | `#0a8a04` / `#0dc405` / `#62ee58` |
| Underground bricks | `#0b988a` with `#aae9fb` mortar |
| Night hills / castle stone / lava | `#064556` + `#0b988a` / `#7c7c7c` + `#bcbcbc` / `#e82704` + `#f39d48` |
| Sunset bands (outro) | `#0838a8` → `#7c0b02` → `#d85214` → `#f39d48` |
| Text | white `#fcfcfc` with a 1-font-px black outline. HUD labels have a hard `#0b1d24` drop shadow |
| **Accent (one meaning: the coin = what counts): hero words, the key numbers, the date** | gold `#f1bc08` (light `#f8e858`, dark `#c89010`) |

Source: huashu-art-motion recipe 14_8bit (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

## Signature
No reference images were downloaded, because the period's games are in copyright. The style is worked from the recipe text, `14_8bit.md`, and its scene code.
1. **Must have: one coarse framebuffer.** The world is painted per pixel at 240×135 and scaled ×8 nearest-neighbour, so 1 low px = 8 screen px. Gradients exist only as flat bands joined by a 2-row (x+y)%2 checkerboard. There is no anti-aliasing, blur, glow or alpha fade anywhere.
2. **Must have: tile grammar with lit edges.** Bricks are 16×6 with 1 px mortar, rows offset by 8, with a cream highlight on the top and left of each brick. ? blocks have rivets and a shaded "?". Pipes have a light and a dark stripe. Every object carries its own 1 px black outline (the recipe's per-part "spriteize" pass).
3. **Must have: lettering is a sprite.** Press Start 2P is rasterised at 16 px, alpha-thresholded and given a 1 px black outline, then scaled on the grid (128/112 px for lyrics). Facts are built from gold bricks: each font pixel becomes a bevelled block cell, and the whole glyph is outlined in black.
4. **Bonus: stepped motion in whole pixels.** Coins spin in 4 frames, one frame per half beat. A ? block bumps on each downbeat (on every beat in the chorus) and a coin arcs out of it. ? blocks palette-cycle gold → orange → brick on the beat. Stars, water and lava swap two frames on the beat. The castle firebar turns 1/16 per beat. The CTA flag slides down one step per beat.
5. **Forbidden:** characters (no plumber, girl or cat), game names, logos, HUD numbers or invented UI text (no SCORE, TIME, lives), scanlines, CRT curvature, grain, bloom, smooth type, alpha fades, Bayer dither (that belongs to the neighbouring `pixel` and `pixelrpg` styles).

**Light and dark relationships:** lights lean cool and pale (sky2 `#aae9fb`, cloud white, mortar cream) and sit on the top-left edge of every object. Darks are never grey: they lean to pure black outlines or to one saturated deep tone per object (`#0a8a04` on green, `#7c0b02` on brick, `#c89010` on gold), always on the bottom-right edge.

**Different from the neighbours:** `pixel` uses a 320×180 framebuffer at ×6, Bayer dissolves and a karaoke ball over a prairie. `pixelrpg` uses ENDESGA-32, dialog windows, a portrait slot and LUT palette drops. era8bit is coarser (×8). It is a platformer, not an RPG: the world scrolls sideways and the words themselves are blocks and sprites. Its colour is the saturated 2C02-style primary set, with gold as the coin.

**Composition rule:** one side-scrolling screen. A HUD row sits on top for kickers. A band of sky holds the words on the 8 px grid, left-aligned in verses and centred in choruses, sunset and night. The level of blocks, pipes and hills scrolls under the fixed words, and the ground slab runs across the bottom sixth. The level never enters the lyric band: each lyric cue measures its lowest text pixel at load, and blocks, coin rows, coin arcs and the firebar are kept below it, while pipes, trees and clouds are pre-painted low (tops at 88–100 low px). On the end card the flagpole stands at x 1696, right of every text block, with the castle beyond it. Big facts stand on the ground as brick structures with a dialog box sign above them, and captions sit in a black dialog box on the ground.

## Type
- **Press Start 2P** only, rasterised as a bitmap and scaled on the grid. Lyrics are 128 px (112 px when a line needs more than 3 rows). Titles and the CTA are 96 px. HUD kickers are 40–48 px, captions 48 px (split at ' · ' and wrapped), labels and notes 32–40 px.
- Facts use brick lettering: 16, 24 or 32 px cells per font pixel. A long claim splits onto two rows when that makes the bricks bigger.

## Motion tokens
- The world scrolls by whole low pixels at `floor(t·speed)`. Far hills and clouds run at half speed. Speeds: verse 16–18, chorus 30, night 10, end card 0 (the level is over).
- Sung word (lead 60 ms): it jumps 2 → 3 → 1 low px above its slot over 3 frames and lands, white, or gold for hero words. Unsung words wait on their slot in dimmed white `#e4e4e4` with the black outline. A sung word lands in full white (or gold) with a hard 1 px black drop shadow, so it reads as lifted. Line changes are hard cuts.
- Titles, labels, captions and the CTA type one character per frame (30–60 cps), NES text style.
- Facts build from the ground up, one brick row per frame. After that, one letter hops a brick on each downbeat.
- The rapid-fire facts are a 2×2 grid of ? blocks. Each block is hit on its item's time, turns into a used block and throws a coin, and the value pops out beside it in gold.
- Scene changes use a tile-column wipe: two 16 px columns per frame, left to right, with a black seam.
- Exits are instant (hard cut), which is faster than any entrance.

## Section evolution
- Title: a riveted plaque over the first level. Second title: the black "world intro" card.
- Verse 1: day overworld. Pre-chorus: underground, black with a teal brick ceiling and coin rows.
- Chorus: cloud-top bonus sky. It scrolls twice as fast and the blocks bump on every beat.
- Call: night overworld. Facts: an empty night sky (no hills behind the brick lettering) with a crescent moon and stars that twinkle on the beat.
- Rapid-fire facts: a clean underground.
- Verse 2: treetop platforms over water. Bridge: castle, with lava pits and a rotating firebar.
- Outro: a sunset with dithered red bands. CTA: the level's end, with a castle and a flag that slides down on beats.

## Technical
All worlds are pre-painted at load into 480 px seamless strips (sky, far and near layers). Each frame draws a few strips and sprites into the 240×135 buffer, then makes one ×8 blit. Text bitmaps are memoised per string. The output is a pure function of t, and frames take about 1 ms each (about 29 fps rendering with 1 worker).

Translated and re-implemented from the recipe (`references/风格配方/14_8bit.md`) and the scene `scripts/engine/scenes/14_8bit.js` (low-res canvas, brick and sky dither painters, spriteize outline idea). No recipe code was run, and no characters were ported.
