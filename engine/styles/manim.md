# manim — 3Blue1Brown / manim math explainer

**Pitch:** the invitation explained like a theorem: Written serif lines, shapes that ShowCreation and Transform, a still camera and honest numbers.

**Use it for:** explainers, data or "how it works" stories, anything that should feel rigorous and calm. Gallery style (all cue types).

## Palette (manim constants, one meaning each)
| key | hex | meaning |
|---|---|---|
| bg | `#0E0E10` | flat stage, no texture |
| white | `#FFFFFF` | text |
| grey / greyC / greyD | `#BBBBBB` / `#888888` / `#444444` | axes, kickers, inactive dots |
| blueD | `#29ABCA` at 16% | number-plane lines only |
| **blue** | `#58C4DD` | the word being sung; fact labels; the deadline |
| teal | `#5CD0B3` | the figure (shape stroke, fill at 25%) |
| green | `#83C167` | f(x) graph (pre-chorus, chorus) |
| gold | `#F0AC5F` | bridge construction (circle and angle arc) |
| yellowP | `#FFFF00` | Flash / Indicate / Circumscribe only: every 4th chorus downbeat, every 8th Flash, one CTA circumscribe |

## Type
- **Fraunces 500** (italic for kickers and variables `f(x)`, `r`): lyric 112–170 px, facts 210–230 px, labels 54–56 px, captions 46 px. Lining figures; nothing under 40 px.
- JetBrains Mono preloaded but unused on screen (reserved for code).

## Motion tokens
- Easing: manim `smooth` (sigmoid, inflection 10) and `thereBack`. Never linear.
- Write: per glyph, outline dash over the first half, fill over the second; lag 0.9–1.3; 0.32 s per word from `w.s − 70 ms`, 0.6–1.0 s for titles.
- ShowCreation 0.6–1.0 s (axes → ticks → graph). Transform between line shapes 0.8 s (96 matched points). Indicate 0.45 s scale ×1.18. Flash 0.45 s.
- Trackers: the chorus dot hops one tick per beat; the bridge radius turns 90° per downbeat (0.5 s); brace width follows the value. Count-up only for numbers ≥ 10.
- Exits 0.12–0.3 s fade + 30 px shift. Camera never moves.

## Signature moves
1. **Write-on lyric**, centred, the sung word in blue.
2. **Figure that Transforms** circle → square → triangle → hexagon → star → diamond, one per lyric line; Indicate on chorus downbeats; shrinks to a point through the outro.
3. **f(x) on axes** draws across the pre-chorus; in the chorus a tracking dot with a drop line rides it on the beat.
4. **Bridge construction:** gold circle, white radius `r` turning on downbeats, swept angle arc.
5. **Facts under a brace:** the value Written, the brace GrowsFromCenter, the label Written beneath; the facts cue swaps values with a fast FadeOut-up and Write, plus progress dots.
6. **CTA:** title Written, the deadline in a SurroundingRectangle, one yellow Circumscribe.

## Banned
Grain, glow, shadows, camera moves, invented readout numbers (labels are symbols only), Greek glyphs (not in the font subset), yellow as a fill or text colour.

## Credits
Look spec: cth9191/animate `styles/math` (https://github.com/cth9191/animate, MIT), after manim / 3Blue1Brown conventions. Survey: `skills/motion-studio/doctrine/skills-survey.md` §cth9191.
