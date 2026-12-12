# aurora — "Northern Signal"

**Pitch:** a cinematic Alberta night. Rocky ridgelines, a prairie horizon, a distant city and restrained northern lights. Words resolve out of the dark like stars coming into focus. Dawn arrives with the bridge and the film ends on a sunrise.

**Use it for:** invitations, keynote openers, public-service films that should feel calm and premium but also big. It suits films where hope or a "new day" is the story.

## Palette
| Role | Hex |
|---|---|
| Night ground (top → horizon) | `#0A1020` → `#111A2E` |
| Aurora (hem → body → tips) | `#5FE3B0` → `#2FB8A0` → rose `#D88FA4` (low alpha) |
| Type | ivory `#F3EFE6` |
| Accent (one meaning: the sung hero word, key numbers, the date) | gold `#E9C46A` |
| Dawn sky / sunrise | slate `#2A3850` → warm grey `#6E6A70` → amber `#D99A63`, sun `#F7DDA0` |

## Type
- Display: **Instrument Serif** 400 (lyrics 140 px verse / 156–230 px chorus; facts up to 260 px). Hero words are set in *italic* gold.
- Labels: **Archivo** 500, uppercase, 0.15em tracking, 24–34 px. CTA fine print: **Inter** 400, 28 px.

## Motion tokens
- Word resolve: from `w.s − 0.07 s` over 0.37 s, `outQuint`. The word starts at 8% larger scale with a 16 px blur (downsample blur, not `ctx.filter`) and ends crisp. Unsung words show as a faint 11% ghost.
- Line exit: 0.22 s, `inCubic`, with blur up. It always ends before the next line's first word.
- Camera: critically damped springs (`M.track`, ζ = 1, 0.12–0.16 Hz). The dolly is a two-sine drift plus section offsets, so it never parks. Zoom pushes in to 1.085 on chorus 1 and 1.095 on chorus 2, with an extra +0.006 on downbeats in the choruses. Parallax per layer goes from d = 0.04 (stars) to 0.52 (foothills).
- Dawn: `M.track` 0 → 0.5 at the bridge (128.3 s), then 0.74 at the outro, then 1.0 by 186 s.
- Aurora intensity: `section base × (0.72 + 0.4·energy) + 0.16·down`. It fades out as dawn rises.
- Constellation frame: the lines draw round the loop over 1.3 s (`inOutSine`) and each star pops when its line reaches it. In `facts`, the stars move to the next frame on a snappy spring.

## Textures and layers
- Built once at load: five ridge layers (sharp seeded tent peaks with ridged-noise detail, plus soft foothills), each in a night version and a dawn version. Teal and warm rim-light canvases sit on the far ridges. The city is a tower silhouette with two window sets (one steady, one that pulses on the beat). There are 900 seeded stars.
- Every frame: the aurora is about 1,200 ray sprites in a 480×270 buffer, blurred once and drawn over the sky with `screen`. Then a vignette (0.32) and grain (0.055).

## Signature moves
1. Sung words resolve from blur into crisp serif on their timestamps.
2. Facts are framed by constellation lines drawn between stars.
3. The bridge ("They said government moves slow") warms the sky.
4. The outro sunrise. The CTA and the gold date (inside a constellation frame) sit over the sunrise horizon.
5. City windows pulse on the beat in "Feel the city in the beat" and in the choruses.

## Banned
Lens flares, bloom haze on type, purple→blue gradients, particle confetti, neon saturation, real landmarks, logos.

## Credits
Original style for this project. It uses the motion-studio engine (`engine/motion.js`) and the survey rules in `skills/motion-studio/doctrine/skills-survey.md`.
