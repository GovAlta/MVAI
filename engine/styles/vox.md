# vox — documentary explainer collage
**Pitch:** a Vox-style paper collage. Each sung line is torn from paper, and a highlighter follows the voice.

**Use it for:** explainers, "why" films, recruitment and civic messages; lyric videos that should feel reported and tactile. All cue types.

## Palette
| Role | Hex |
|---|---|
| Paper ground / light strips | `#FBF7EE` |
| Cream ground / cards | `#F1E6D0` |
| Editorial red: hero ground (chorus/outro), red strips, marker circles, hero-word swipe | `#B8312A` |
| Navy: ink, fact/call/CTA ground, torn shards | `#14213D` |
| Highlighter yellow: the sung word, only | `#F2C230` |
| Torn-edge core | `#FFFDF7` |

Grounds by section: title/facts/verse paper (verse 2 + torn navy sheet), pre cream + red halftone band rising in 4 steps, chorus/outro red + shards, bridge cream + navy strip, fact/call/CTA navy.

## Type
- **Oswald 700**, uppercase, tracking −0.005 em: every statement block. Lyrics are 110–230 px, facts up to 300 px.
- **Archivo Narrow 700**, uppercase, tracking 0.12 em: kicker chips (34–38 px), card labels (42 px), captions (46 px).
- **Fraunces** 600 (labels, 56 px), 600 italic (title subs, 56 px), 400 italic (notes, 38 px), 400 (CTA sub, 40 px).

## Motion tokens
- **On twos:** every shape uses time quantised to 1/12 s (`q2`). Grain also steps every 2 frames.
- **Sung words** switch from a 20 % navy ghost to solid on their own frame, 60 ms early. Not quantised.
- Strip entrance: `M.sp('snappy')` drop of 60 px plus 0.04 rad of rotation settle. Rows are staggered by 80 ms.
- Strip exit: `inExpo` slide off to the left over 0.15 s, which is about 60 % of the entrance.
- Highlighter: draws across each word over clamp(word length, 0.12–0.30 s) from its onset. Consecutive words
  merge into one continuous swipe.
- Marker circle: a 1.12-turn wobbly ellipse that draws over 0.4 s at 0.35–0.45 s into a fact. In lyrics, it draws
  on the sung word.
- Ground change: a torn-edge sheet wipes in from the right in 0.2 s (`outCubic`, on twos), with a white torn core
  and a shadow.
- Chorus shards: a torn navy or cream card slams in from alternating sides on every downbeat (`snappy`).

## Textures
Cached at load: torn cards (jittered polygon, white torn core, baked 6 px blur shadow, fibres, corner halftone),
a 960×540 paper-tooth multiply layer, halftone blobs and bands, and a highlighter stroke with streaks.
Each frame adds `M.grain` 0.07 (on twos) and a navy-tinted vignette at 0.22.

## Signature moves
1. A kinetic statement: each row of a line is its own torn strip, slightly rotated, with left/centre layouts alternating by line.
2. A yellow highlighter swipe that tracks the voice word by word. Hero words ("maximalists") get a red swipe with paper text.
3. Red marker circles around numbers ("LEVEL 3", "OCT 21", "10–20", "ten").
4. Facts as a symmetric 2×2 grid of torn cards that drop in on each item's beat.
5. The CTA date is split into a yellow "APPLY BY" card and a circled date card.

## Banned
Smooth corporate easing on shapes, typewriter text, glow, gradients on text, bounce, purple/blue, any colour
outside the palette, a yellow used for anything except the highlighter, and text that moves after it settles.
Lyrics never sit in the bottom 160 px while a caption is active (this is decided per line, so text never jumps).

## Known limits
Edge-only chromatic fringe from the source spec is not implemented (needs per-pixel work); vignette + grain stand in.

## Credits
- charlie947 / motion-graphics-skills, vox-explainer: https://github.com/charlie947/motion-graphics-skills
  (palette, torn cards, halftone, stepped on twos, marker call-outs).
- nateherkai / hyperframes-student-kit, vox card style: https://github.com/nateherkai/hyperframes-student-kit
  (Fraunces + condensed pairing, `steps()` motion).
