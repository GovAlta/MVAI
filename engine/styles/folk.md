# folk — Folk Frequency (after Terrazas)

**Pitch:** a fiesta poster that keeps re-printing itself: folk-art pattern tiles, papel-picado garlands and blooming rosettes, with every line on a stitched white card.

**Use it for:** celebratory invitations, community/people-first launches, lyric videos that should feel warm, festive and inclusive rather than corporate.

## Palette
| role | hex | rule |
|---|---|---|
| ground | `#FFFFFF` | card fill, verse field |
| cobalt | `#0047AB` | lyric/title text (8.5:1 on white), stitching, captions |
| hot pink | `#FF1493` | **the one accent = "the hero now"**: the sung-word pill, the key-fact pill, the date. Never a text colour (3.6:1) |
| ink | `#1a1a1a` | text on pink (4.8:1) and on yellow, labels |
| sun yellow | `#FFE000` | kicker pills, card scallops, patterns. Never text on white |
| emerald | `#009B77` | patterns, scallops only. Never text (3.6:1) |

## Type
- Display: **Fredoka 700**: lyrics 112–220 px (hero/chorus cues get the larger ladder), titles up to 250 px, facts up to 260 px.
- Labels: **Nunito 800**: kickers 30 px with 0.14 em tracking in a yellow pill, captions 36 px, labels 44–54 px, CTA sub 32 px.
- Lyrics keep their sung case and sit centred in ≤3 rows.

## Motion tokens
- Entrances: `M.ease.outBack` over 0.33–0.45 s (card 0.42 s, words 0.33 s from w.s − 70 ms), and `M.letters` with spring `playful` (ζ 0.5, 2.2 Hz) for titles.
- Card size follows each line: `M.track` ζ 0.55, 3 Hz. Sung-word pill slides word to word: `M.track` ζ 0.6, 5 Hz.
- Exits: `M.ease.inExpo`, 0.13–0.25 s (about 60% of the entrance).
- Beat clock: `notch()` rotates rosettes, sunbursts and pattern offsets one step per beat, landing with outBack. Garland flags swing on beat phase (`sin(π·phase)`) plus a `c.beat` kick.
- Downbeats: a new rosette blooms (3 rings staggered 70 ms, outBack) and lives 2–3 bars. Chorus pattern bands swap their tiles, wiping in (alternating down/up) with a 35 ms stagger.

## Textures and motifs (all cached at load)
Pattern tiles: zigzag, diamond (rombos), scallop (fish-scale), flower, dots, weave, starry (bridge). Papel-picado flags with cut-out petals and a zigzag hem. Procedural rosettes. Scalloped card edge with a dashed cobalt "stitch" line inside. No grain, no gradients.

## Worlds by section
- title: flower tile + wide rosettes
- verse: white field, swinging garland, scallop hem, one rosette per bar (calm)
- pre: zigzag columns grow in from both sides every downbeat (building)
- chorus: 8 tile bands swapping on downbeats, rosettes in 3 sizes (densest)
- call: pink/yellow sunburst stepping on beats
- bridge: cobalt starry field with a garland
- outro: sunburst with diamond bands
- fact: diamond, weave or scallop field
- facts: 6 swapping bands
- cta: diamond field, garland and corner rosettes

## Signature moves
1. The **pink pill karaoke**: one pink pill slides with overshoot to each word as it is sung, and that word turns ink.
2. Unsung words wait as a 10% cobalt ghost, so the card is always a composed block.
3. Cards pop with outBack and resize per line with a spring. Everything lands with a little bounce.
4. Rosettes bloom on every downbeat. Facts count off as little rosettes along the card's bottom.

## Banned
Pink or emerald or yellow text on white. Confetti or particle bursts. Gradients, glow, drop shadows. Linear eases. Text off the white card. Frame-edge borders as decoration (patterns are full-bleed fields, not frames). More than one meaning for pink.

## Credits
- Folk Frequency preset (Terrazas): heygen-com/hyperframes, `skills/hyperframes-creative` frame presets (https://github.com/heygen-com/hyperframes), and nateherkai/hyperframes-student-kit (https://github.com/nateherkai/hyperframes-student-kit), via skills/motion-studio/doctrine/skills-survey.md.
- Engine contract: engine/STYLE_API.md. Reference style: engine/styles/swiss.js.
