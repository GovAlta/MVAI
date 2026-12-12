# brutalist — neo-brutalist poster

**Pitch:** flat saturated slabs, 4 px black borders and hard 8 px shadows; every card thunks onto the poster on the beat.

**Use it for:** loud invitations, launches, recruitment films, chorus-heavy lyric videos, anything that should feel confident and hand-made-digital rather than corporate.

## Palette
| Role | Hex |
|---|---|
| Ground (cream) | `#F4F1EA` |
| Ink (borders, shadows, text) | `#121212` |
| Card (off-white) | `#FFFDF7` |
| Surface block A (blue) | `#2D5BFF` (off-white text, 5.1:1) |
| Surface block B (yellow) | `#FFD400` (ink text) |
| **Accent (orange), one meaning: the hero** | `#FF5A1F`: the sung hero word, the key number, the deadline. Ink text on it (6.6:1) |

Grounds by section: verse/title/fact cream · pre/call/outro/cta yellow · chorus blue (yellow cards) · bridge and facts ink (yellow shadows).

## Type
- Display / lyrics: **Archivo Black** 400, tracking −0.02 em, lyric 110–230 px (hero cues start at 230).
- Numbers: **Dela Gothic One** 400 (fact slab ≤ 280 px, tiles ≤ 150 px, date 76 px).
- Labels: **Archivo** 700/800, 24–56 px; tags uppercase +0.12 em.

## Motion tokens
- **Thunk** (all cards and slabs): frame 0 lifted (−14,−14) with a 22 px shadow, frame 1 (−6,−6)/14 px, frame 2 pressed flat with an 8 px shadow. No easing, no fade.
- **Word fill**: each word is an outline ghost until `w.s − 0.06 s`, then fills ink with a 2-frame squash (×1.09/×0.88, then ×1.04/×0.96). Hero words get an orange slab with an 6 px ink shadow.
- **Stickers**: land on the first beat after a line starts, then a 2-frame squash (1.2×0.74 → 1.08×0.9) on every downbeat. Rotation steps on beats.
- **Background blocks**: re-slot on downbeats (every downbeat in chorus/call/outro, every 2nd elsewhere). The newest block grows in steps(3).
- Secondary slabs land one beat after the hero (label) and two beats after it (note), with a 50–60 % lift.
- Captions: `snappy` spring up from below, 0.18 s `inExpo` exit. Everything else exits on a hard cut.
- Card tilt: 0 in verse, ±0.7° pre/bridge, ±1.3° chorus/outro.

## Textures
- 45° hatch at 6–10 % (ink on light grounds, cream on blue/ink).
- Stripe block (ink and yellow 45° stripes) as an optional third background slab.
- Film grain 3 %. No gradients, no blur, no glow, zero radius.

## Signature moves
1. Lyric line on a bordered card, alternating left/right with the line counter tag (`03/07`) on the top edge.
2. A star burst / cog / asterisk sticker slapped on the card's outer corner and squashing on each downbeat.
3. Title words as separate slabs that land one per beat.
4. Rapid-fire facts as a 2×2 tile grid; the current tile is orange, the earlier ones go yellow/off-white.
5. CTA: yellow ground, title card, orange date slab, blue sub bar, two stickers keeping the hold alive.

## Banned
Soft shadows, rounded corners, gradients, glow, opacity fades for entrances, orange used as decoration, more than one orange title word, invented words in stickers (stickers are pure shapes only), text in the bottom 200 px under a caption, text outside the 96 px safe margin.

## Credits
- heygen-com/hyperframes frame presets *blockframe*, *creative-mode*, *bold-poster*: 4 px borders, hard offset shadows, star bursts, stripe blocks, zero radius. https://github.com/heygen-com/hyperframes
- Engine contract and survey rules: skills/motion-studio/doctrine/skills-survey.md.
