# erakusama — "Infinity Dots"

**Pitch:** an obsessive polka-dot environment that breathes. Hand-painted dots cover every edge of red rooms, yellow pumpkin skins, infinity nets and mirror rooms of lights. Each line of text is knocked out of the field itself (the dots shrink away around the words), and the whole room swells out from that clearing on the beat.

**Use it for:** joyful, loud and slightly hypnotic films: launches, calls to join, celebrations, anything that should feel like an immersive art installation.

## Palette
| Role | Hex |
|---|---|
| Room red (ground) / floor shadow | `#D8181E` / `#A80E14` (floor runs `#C0141A` → `#E02024`) |
| Paint cream (dots, text dots) | `#FBF6EE` |
| Pumpkin yellow | `#F6D02A` |
| Words on red / void / net | cream `#FBF6EE` (5.4:1 on red, 18:1 on void); unsung words are a hollow outline of the same ink |
| Words on cream / skin | ink `#141210` (17:1 / 12:1); unsung = hollow outline of the same ink |
| Ink black (pumpkin dots, seams, text) | `#141210` |
| **Accent (one meaning: hero word / key claim / date)** | text red `#C4141B` on cream (5.6:1), deep red `#A80E14` on skin (5.2:1), yellow `#FFD43A` on void/net; on red, hero words become dotted letters |
| Mirror-room void / net ground | `#05040A` / `#0F0D0C` |
| Mirror lights | warm cream `#FFF1DC #FFEACC #FFE6C0` + one accent yellow `#FFD43A` (1 in 6 in chorus 1, half in chorus 2 / outro) |

Source: huashu-art-motion recipe 21_kusama (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

## Signature
The artist is alive and in copyright, so no images were downloaded. We worked from the recipe text (`风格配方/21_kusama.md`) and its scene code only. The girl, the cat, the table and the cup from the scene were not ported.

1. **Must have: hand-painted dots, not a screen.** The dots are slightly elliptical, randomly turned, and jittered ±25–50% on two offset hex grids (big r 30 at pitch 104, small r 10). Each dot is a pre-painted sprite with a wobbly edge, a brush swirl and a paint ridge. This is how it differs from `popart`, whose Ben-Day dots are tiny, perfect, and on a mechanical 45° grid.
2. **Must have: one travelling wave makes everything breathe.** Every dot radius is multiplied by `0.82 + A·sin(d·0.012 − 6t)`, where d is the distance from the current text dot. A rises on each beat, and each downbeat sends a swelling ring outward (stronger in the chorus and outro).
3. **Must have: all-over repetition to infinity.** The pattern runs off every edge, with no empty space. The infinity mirror room is a *regular*, unjittered 3D lattice (35 × 21 × 6, staggered layers) of small solid lights with a halo, blended additively, running to every edge and flying toward the camera. Lights are warm cream plus yellow only. The recipe's pitfall: random multicoloured bokeh does not read as mirrored infinity.
4. **Must have: few, flat, saturated relationships.** Cream on red, red on cream, black on yellow, cream on black. Lights lean warm cream (never pure white). Darks lean warm brown-black (`#141210`, `#0F0D0C`), except the blue-black mirror void.
5. **Bonus:** the yellow pumpkin skin (curved black lobe seams, rows of black dots biggest in the centre column, dots climbing). The infinity net (thick-thin cream loops on near-black, spreading in patches as if being painted). Self-obliteration (a 120 px hex lattice that swells on each beat until the dots nearly touch, capped at 0.49 × pitch so it never goes to a white screen).
- **Forbidden:** mechanical halftone, black comic outlines around everything, gradients or glow outside the mirror room, figures, faces, named artworks, empty negative space, and dots swelling with no cap.

## Composition rule
An all-over field fills the frame to every edge, and the words are knocked out of it: the field's own dots shrink to nothing in a superellipse clearing around the text block (a size gradient over the last 30% of the radius), so there is no card. The wave and every field change start from that clearing. It moves between seeded positions line by line and stays clear of the 96 px margin and the caption band. The text treatment changes with the field: verses sit in the clearing as ink on cream or cream on red; the pre-chorus is painted straight onto the pumpkin skin (its dots and seams stop at the clearing); choruses sit in the dark gap of the mirror lattice (centred) or knocked out of big cream-on-red dots with hero words in dotted letters; the call section sets every word in dotted letters (cream letters carrying their own small red dots) on the swelling lattice; the bridge puts cream words in a hole the infinity net has not reached. Titles, facts and the CTA still use painted dot panels (two uneven passes and a paint ridge, no swirl).

## Medium
Dot sprites are painted once at load (12 per colour). A canvas-weave tile is multiplied over every painted field. The mirror room is left clean because it is an installation, not a canvas. The pumpkin base with its seams and the infinity net are cached canvases. Per frame there are only `drawImage` calls (about 500–1500), with no per-pixel work.

## Motion tokens
- Words: full size from the start (no scaling). Unsung words wait as a hollow outline in the same ink (contrast never drops); each sung word fills as a dot-shaped iris growing from its centre (outBack, 0.18 s, lead 60 ms). Hero words take the accent, or become dotted letters on red.
- Clearing: opens out of the field in 0.22 s (outQuint) and the dots rush back in 0.16 s (inExpo) before the next line; the words are revealed and covered by it. It breathes 1.2% on each beat.
- Field change: the new field swells out of the clearing as one expanding circle (0.5 s, outQuint) that obliterates the old field.
- Fields: dots crawl down the surface, pumpkin dots climb, mirror lights jump forward on every downbeat and a downbeat ring swells the lights it passes, the net drifts and a cream band passes through it on downbeats, and the call section's lattice swells one step per beat.

## Section evolution
- Title: red room (wall plus perspective floor of 0.42 ellipses). Second title: crawling red-on-cream.
- Verse: rotates through red room, red-on-cream, crawling cream-on-red, and big crawling red-on-cream.
- Pre-chorus: pumpkin skin.
- Chorus: mirror room (multicolour first, amber second), alternating with big cream-on-red and a swollen lattice.
- Call: self-obliteration lattice building on every beat.
- Bridge: the infinity net covers the whole frame (no patches, no slivers of the room below); the words sit in its hole.
- Outro: yellow-rich mirror room, lattice, room. CTA: settled lattice with the poster dot and detail pills.
- Facts: pumpkin skin with up to four text dots in a 2×2 grid, or five to six in a 3×2 grid, popping on their item times. Single facts rotate by count through pumpkin, big cream-on-red, lattice, crawling red-on-cream, room and crawling cream-on-red (nothing keyed on times or text).

## Type
Fredoka 700 (lyrics 112–190 px, titles up to 200 px, facts up to 250 px) has round terminals that echo the dots. Nunito 800/700 is used for kickers, labels, captions and sub lines (30–46 px).

## Self-score (protocol 16, fix round 2)
Signature 31/35 · medium 16/20 · composition 13/15 · form 13/15 · motion 8/10 · technical 5/5 = **86** (self-scores run high).
