# blueprint — engineering drawing, kinetic

**Pitch:** the invitation drafted as a technical drawing: hairline construction, dimension arrows, and words "machined" solid as they are sung.

**Use it for:** infrastructure, engineering, build / plan / design stories, "we build it" messages. Gallery style (all cue types).

## Palette
| token | hex | meaning |
|---|---|---|
| ground | `#0E3A6E` | Prussian blue, flat, light diazo vignette `rgba(5,20,40,.28)` |
| ink | `#F2F6FA` | lettering and active hairlines |
| faint | `rgba(242,246,250,.16)` | construction drawing, baselines |
| grid | `rgba(242,246,250,.06)` / `.12` | 48 px minor (24 px in chorus/outro), 240 px major |
| mute | `#B9CCE2` | annotations |
| **orange** | `#FF7A1A` | ONE accent = "the live part": the sung word's dimension + underline, the active parts-list balloon, the deadline box (navy `#0A2747` text) |

## Type
- Lettering: **Archivo Narrow 700**, uppercase, 115–300 px; labels Archivo Narrow 500 38–54 px.
- Annotation: **IBM Plex Mono 500**, 24–34 px (`NOTE —`, `SHEET 02/07 · CHORUS`, `PART NO. 01–04` header, parts-list labels).

## Motion tokens
- Every line draws on by length: 0.35–1.1 s inOutCubic / outCubic. Dimensions: extension lines, then the dimension line grows from its centre, then arrowheads and the label.
- Words: hidden-line (dashed 9/7 outline) preview → solid outline wipe → fill, 0.16 s from `w.s − 60 ms`.
- Orange dimension rides from word to word: `M.track` ζ 0.85, f 3.2 Hz.
- Count-up 0.4 s outCubic (only numbers ≥ 10). Exits 0.15–0.3 s inExpo.

## Textures
Grain 0.04 (overlay), soft vignette. No glow.

## Signature moves
1. **Hidden lines → machined:** unsung words are dashed outlines; each one becomes solid at its timestamp.
2. **Orange dimension** (arrows + extension lines) spans the sung word, with an underline beneath.
3. **Per-cue construction drawing** (seeded circles, centre marks, dash-dot centre lines, radius arrow, rectangle, leader) draws on in the back; choruses add a drafted circle on every downbeat.
4. **Facts as a parts list:** numbered balloons, rows ruled on, value + mono label.
5. **Callout leaders** for labels and captions (`NOTE`), the kicker as a dimension label.
6. **CTA:** the title block rectangle draws itself; the deadline goes in an orange box with its own dimension.

## Banned
Frame borders or title blocks as corner decoration, a second accent, gradients beyond the vignette, invented measurements (dimensions carry no numbers, only timeline text), logos.

## Credits
Engine `engine/motion.js`. Survey rules from `skills/motion-studio/doctrine/skills-survey.md` (line-draw-by-length, one accent): cth9191/animate (https://github.com/cth9191/animate), LottieFiles/motion-design-skill, greensock/gsap-skills (DrawSVG idiom).
