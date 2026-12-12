# noir — "Shadow Cut" (after Hans Hillmann)

**Pitch:** film-noir title sequence. A near-black wall is cut by venetian-blind light. Angular condensed capitals hold in the dark, then slam on the beat. One blood-red slab marks the hit.

**Use it for:** dramatic reveals, bold calls to action, "the moment before" storytelling, and high-energy lyric films that still need restraint.

## Palette
| Role | Hex |
|---|---|
| Ground | `#0A0A0A` |
| Surface (wall light, ghost numbers, inactive ticks) | `#3A3A3A` |
| Type | `#F0F0F0` |
| Accent (one meaning: the hit; always a slab behind white type, which gives 6.3:1) | blood red `#C1121F` |

## Type
- Display: **Oswald** 700, uppercase, 0.01em tracking. Lyrics are left-aligned at x = 150: 156 px verse, up to 230 px chorus. Facts go up to 330 px.
- Labels: **Oswald** 500, uppercase, 0.12–0.2em tracking, 28 px at 78% white. The CTA fine print uses Oswald 300.

## Motion tokens
- Slam: the word appears at `w.s − 0.05`. It cuts in over 0.04 s and drops from 1.14× to 1× in 0.16 s (`outExpo`), scaling to the right only so it never runs into the previous word. The red slab wipes in over 0.12 s. During loud sections, a shake on each downbeat (±3.5 px, seeded) decays with the downbeat pulse.
- The pause before the hit: in loud sections the blinds dim by 60% over the 0.3 s before each downbeat, then flare 1.5× on it. Facts hold their number as a dark `#3A3A3A` ghost until the next downbeat (at most 1.1 s), then slam.
- Exits: 0.14–0.22 s `inExpo`, about 60% of the entrance.
- Push-in: the set (blinds and window frame) eases from 1.0 to 1.05 on a camera spring, restarting each cue. Type never moves while it is read.
- Blind sweep: 13 slats with a 74 px pitch. Angle, speed and direction change by section: steeper and faster in the pre-chorus, reversed in the outro.

## Section evolution
Verse: slow blinds. Pre-chorus: faster and steeper. Chorus: brighter blinds that dip and flare on downbeats, with shake. Bridge: no blinds, one overhead interrogation-lamp cone. Outro: the sweep reverses. CTA: a near-still shaft.

## Textures
Off-centre heavy vignette (0.78 at the edges, centred at 56% width) and grain 0.10. A hard window-frame shadow cuts across the light.

## Signature moves
Hold, then slam. Red slab behind the hero word or number. Venetian-blind light. Interrogation lamp at the bridge.

## Banned
Colour beyond grey and the one red, red text on black (it fails contrast), soft fades on hero words, centred-title-on-gradient, glow, lens flares, particles.

## Credits
After the "Shadow Cut" preset in heygen-com/hyperframes (`skills/hyperframes-creative/references/visual-styles.md`, https://github.com/heygen-com/hyperframes) and nateherkai/hyperframes-student-kit (https://github.com/nateherkai/hyperframes-student-kit).
