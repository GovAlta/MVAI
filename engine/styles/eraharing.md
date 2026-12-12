# eraharing — "Marker Wall Dance"

**Pitch:** a 1982 New York marker-and-chalk wall that dances. Every shape is one even, round-tipped black line around a flat primary fill. Faceless figures hard-cut between poses on the beat, and short radiating dashes flicker around anything that matters.

**Use it for:** upbeat launches, recruitment, community and team films. Anything that should feel joyful, loud, hand-made and readable on a phone.

## Palette
| Role | Hex |
|---|---|
| Ink (every outline, all text on blocks) | `#111111` |
| Wall / ground flats | yellow `#FFD51C`, green `#16A54A`, blue `#1F62D6`, orange `#FF8A1C`, pink `#FF6FB0`, white `#FFFFFF` |
| Text blocks | white `#FFFFFF` with a 14 px ink outline (ink on white is 18:1) |
| **Accent (one meaning: the team and the call)** | red `#E8262B`. Hero words (from `M.hero` / `M.key`, never a word list), the heart, a key-term fact number and the CTA date block. Red on white is 5.3:1, white on red 5.3:1 |
| Subway chalk variant | board `#141312`, chalk `#F2EFE6` (15:1) |

Palette relationship: no light and no shadow. Lights do not lean anywhere because there is no modelling. Every area is one flat, saturated colour. Each figure takes a colour that is not the wall's colour. The only dark is the ink line, and it is the same black everywhere. In the chalk variant the relationship flips: the line is the light and the black paper is the ground.

Source: huashu-art-motion recipe 31_haring (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

## Signature
Haring (d. 1990) is in copyright, so I fetched no images. The anchors are the recipe text and its scene code.
1. **Must have:** one even-weight, round-capped black marker line (13–14 px) around flat, unshaded fills. Line weight stays the same at every scale.
2. **Must have:** faceless capsule figures with a union outline. All parts are stroked black at twice the line width first, then all are filled, so joints never show seams.
3. **Must have:** radiating action lines. These are short straight dashes on an ellipse around a figure, a heart, a block or a newly written word. They re-cut on every half-beat.
4. **Must have:** motion is hard-cut, not tweened. Poses switch on beats or half-beats with no in-betweens. Figures hop, land on the beat with a squash, and leave "jump" dashes on the ground.
5. **Bonus:** the subway-chalk variant (white chalk on black ad paper, dry dropout, ghosts of erased drawings). Also horror-vacui filler marks (zigzags, crosses, rayed circles, wavy lines), an all-over field of interlocking figures, acrobat pyramids, and figures carrying a heart or a sign.
6. **Forbidden:** gradients, shading, glow, facial features, variable or tapered line, smooth easing on figures, thin hairlines. Also forbidden: the radiant baby and barking dog, which are trademark motifs and not ported.

Nearest neighbour is `popart` (Lichtenstein). This style has no Ben-Day dots, no comic panels and no speech balloons. The line is a round marker line, not a crisp print keyline. Here the figures are the whole engine, where popart bans figures. Motion is beat-cut poses, not pop-scaling balloons.

**Composition rule:** fill the wall edge to edge with dancing outlined figures and filler marks, and clear one hand-drawn white block for the words. The figures crowd around, carry or point at that block, and stand on a single thick horizon line.

## Type
- **Permanent Marker**, upper case, everywhere. Lyrics run 110–156 px for verses and up to 196 px for hero lines. Fact numbers are 120–230 px. Labels, kickers and captions are 30–44 px on small white blocks. Titles use the same face with a thick black stroke-then-fill outline, which is the union-outline rule applied to letters.

## Motion tokens
- Blocks hard-cut in 0.25 s before the line, with one 1.04× step frame. They hard-cut out.
- Words appear whole on `w.s − 60 ms` with one 1.06× step, and three emphasis dashes flash above each word for 0.32 s. On white blocks unsung words wait as solid dark-grey marker `#454545` (over 8:1 measured) and snap to full ink when sung, so the line reads ahead. On the chalk board the chalk is drawn as it is sung: unsung words are not shown, and the board is wiped clean under the line so ghost drawings never sit behind letters.
- Figures change pose on each beat (verse) or each half-beat (chorus). In the chorus everyone jumps arms-up on downbeats. Hops land on the beat with a squash.
- Pre-chorus: one acrobat lands on the pyramid per beat. Outro: hearts pump on the beat. The filler-mark field hard-cuts between two hand-drawn takes on every beat, so the whole wall flickers like a re-traced mural.

## Any video
No song words live in the file. Long lines fall back to a wide top block (110 px floor, more rows); long titles re-wrap to 3 rows; facts sheets shrink their rows for up to six items; missing kicker, sub, label, note or date are skipped. Kicker labels sit at x,y >= 118 px.

## Section evolution
Title: lettering on a yellow wall with a green ground. Verse: mural with a wall and ground band. It rotates five wall/ground sets and three layouts (block on top with a dancer line, block left with big dancers, or the mirror). Pre-chorus: acrobat pyramid. Chorus: all-over interlocking figure field (white Pop Shop hollow, then yellow, pink and blue multicolour). Call and bridge: subway chalk on black, either with a figure row or with one giant chalk figure. Outro: figures carrying pumping hearts. Facts: two figures carry the number sign overhead. Rapid facts: 2×2 signs over a dancing ground line. CTA: the title sign, the details sign, and a red date block carried by two figures with a heart.

## Medium passes (cached at load)
These are drawn once at load:
- an acrylic wall layer: uneven roller coverage (low-res blotches upscaled), brush streaks and speckle, laid over everything except chalk;
- two takes of a horror-vacui filler field (zigzags, crosses, rayed circles, wavy lines, x-bars, dot runs, spirals) drawn as double-offset marker strokes with ink pools at both pen ends, under every wall scene. Titles cut holes in it;
- an ink-speckle pattern stroked 4.5 px outside every black outline (figures, blocks, horizon, title letters, sung words), so marker edges are nibbled and bleed into the paint while the line weight stays even. Action dashes get an ink pool where the pen lands;
- hand-wobbled block outlines with paint drips, a chalk dropout mask (`destination-out`), dust on chalk lettering, and the black board with blurred ghost drawings.

There is no per-pixel work per frame. Figures vary limb length, leg length and lean per figure, and the pose set includes high kicks, bent-over breakdance and diagonal reaches. Verses alternate a chain of overlapping dancers around a 2-on-1 acrobat stack, an interlocking pair, and a stack next to a solo. On facts and on the CTA the ground line sits above the labels, so no label cuts a figure.

Speed: 25–46 ms a frame in-page. That is 5.0 fps with 1 worker in the chorus, measured while the host ran at load average 100–150 on 8 vCPU.

## Self-score (16-protocol, self-assessed; expect lower from review)
Signature 32/35 · medium 16/20 · composition 13/15 · form 13/15 · motion 8/10 · technical 4/5 = **86**.
