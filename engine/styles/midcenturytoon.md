# midcenturytoon — "Off-Register Classroom Film"

**Pitch:** a 1950s classroom set-up film that moves. Flat colour cels sit a few pixels off their broken ink lines and shimmer on twos. Rooms are colour planes with a floor band. The manual's call-outs, medallions, arrows and a glove hand point at each word as it is sung.

**Use it for:** how-tos, onboarding, set-up guides and friendly programme notices. Any film that should feel warm, hand-made and easy to follow.

## Palette
| Role | Hex |
|---|---|
| Paper / paper shade / cream (cards, discs, plates) | `#F4EAD5` / `#E6D8BC` / `#FBF6EA` |
| Ink (warm near-black: line, type) | `#2B2420` |
| Grounds, wall → floor (one per scene) | mustard `#E8B43A` → `#D29E2E`, teal `#8ACFC6` → `#6DB9AF`, powder blue `#B5C8DE` → `#97AECB`, avocado `#CBD08E` → `#B2B871`, pink `#F0B4A8` → `#DE998B`, paper `#F4EAD5` → `#E3D3B3`. Ray tints are one step lighter |
| Prop colours (inside call-outs only) | mustard `#E8B43A`, teal `#3FA7A0`, avocado `#A7AE5B`, blue `#7F9CC0`, pale mustard `#F3D37F` |
| **Accent (one meaning: the team and the call)** | tomato coral `#E4613F`. It is the off-register plate under hero words (maximalists, team, world, new...), the medallion now being stamped, arrow heads and the CTA badge. Ink on every ground is ≥ 7:1 |

Source: Lemo-Opuscar "Mid-century Cartoon" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/midcentury-toon

## Signature
1. **Must-have: off-register cels.** Every fill (discs, tags, cards, ornaments, the colour plate under all lettering) is printed 6/4 px down-right of its ink, and the offset re-rolls ±1.6 px on twos (12 fps). The ink plate of text never moves.
2. **Must-have: a breathing, broken ink ribbon.** Lines are 3–5 px pressure ribbons with ±40 % width noise and deliberate gaps, built once as Path2D. Horizon lines have gaps. Shading is one flat plane clipped inside a shape; drop shadows are a paper-shade copy offset down-right. Fills carry dry-brush tooth; the frame gets a paper finish and a warm vignette.
3. **Must-have: rooms are not drawn.** One colour plane per scene, a darker floor band, a broken horizon line, one or two props. Grounds rotate per line; transitions are iris circles (new cue) and colour-block wipes from the side or bottom (new line). No dissolves.
4. **Must-have: the appliance-manual grammar.** Round call-outs with leader lines, ink medallions with a paper sparkle, curved dashed manual arrows with a coral cel head, star-bullet paper tags that pop on the beat, ink pills of tracked caps, the paper caption card with turning stars, and a four-finger glove hand that pokes on the downbeat (anticipation, 0.2 s jab, settle), posed on twos.
5. **Bonus: atomic ornaments.** 4-point sparkles, 12–18-point starbursts, a 30-wedge sunburst that ratchets one notch per downbeat, atoms, kidneys with polka dots, concentric targets, dash-ring badges.
- **Forbidden:** gradients inside shapes, pure or neon colour, black-and-white rubber hose, bouncing worlds, dissolves, text on its own accent colour, drawn people or rooms.

**Composition rule:** one colour plane and floor band, the words on the left as the manual's headline, one round call-out (≥ 1/3 frame height) on the other side as the picture; choruses centre the words on a sunburst; everything stays above the floor band so the caption card has its own place.

## Type (substitutions)
We do not have Alfa Slab One, Oleo Script or Jost, so we use these:
- **Fraunces 900** for Alfa Slab One: titles, lyrics (110–186 px), fact numbers (110–230 px), in ink over an off-register cream or coral plate.
- **Shrikhand** for Oleo Script Bold: kickers (54–74 px), written on left→right with a clip, ink over a coral plate.
- **Plus Jakarta Sans 600/700** for Jost: tags (44 px), labels (40 px), the caption card (42 px), tracked caps in ink pills (26–30 px).

## Motion tokens
- On twos: cel jitter, the hand pose, ornament rotation, the iris/wipe progress. Pop-ins: back-ease, 0.22–0.3 s, strong overshoot.
- Words pop from 0.55× on `w.s − 60 ms`; unsung words wait in a mid-tone ink `#5E524A` (≥ 3.9:1 on every ground); the layout never moves. A sung line holds through the gap until the next line comes in, then collapses to its baseline in 0.15 s. In verse gaps a dashed manual arrow draws from the held line to the call-out.
- Chorus: starbursts pop on each downbeat on alternating sides; sparkles swap size on beats; the sunburst ratchets per downbeat (second chorus turns the other way).
- Pre-chorus: one medallion is stamped per line, joined by a manual arrow that draws on. Call: iris rings open on each beat. Bridge: the payoff — flow lanes are laid one region per beat and read as an atomic-age textile.
- Facts: the poster's step row — four filled discs with ornaments pop on each item, joined by arrows; slab number and sans label under each.

## Section evolution
Title: mustard sunburst + stage disc + dash ring. Fact: a ground per fact, call-out with ornament, leader line to the label tag. Verse: teal / avocado / blue / paper / pink planes with call-out and glove hand. Pre: blue/teal with polka dots and medallion row. Chorus: mustard / pink / teal sunbursts. Call: iris rings. Bridge: textile route under a paper card. Outro: pink/mustard 36-ray sunburst. CTA: paper ground, polka dots, pink floor with a wavy coral line, date on a pink pennant with a coral starburst badge, dead still after 2 s apart from the cels.

## Textures
Large planes (call-out discs, tags, caption card, cards, step discs, the lettering colour plate) are filled with a pre-baked dry-brush plate per colour, printed 9/6 px off their ink, with one flat shade crescent clipped inside. The call-out, its ornament and the glove hand enter and exit as one group with the cue. Iris cuts open on the wall only; the floor band follows with a side wipe. Fact labels fit one tag, or break at a safe word (never inside a date).
Pre-baked: dry-brush tooth tile (512 px), paper mottling (half-res, one per-pixel pass at load), warm vignette, all ink ribbons and shapes as cached Path2D. No per-pixel work per frame. ~10 fps at 1080p with one worker.
