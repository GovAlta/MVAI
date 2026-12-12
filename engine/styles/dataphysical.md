# dataphysical — "Plates on a Walnut Dial"

**Pitch:** an evidence film built from real objects. Every sung word places one physical plate (sand-tinted metal or dusty-teal acrylic, every tenth one brass) onto a stack on a walnut dial. The set is shot like a studio product: a warm low key, long soft shadows and a camera that never stops moving inside one set.

**Use it for:** annual reports, ESG and program results, cohort or budget announcements. Any film where the numbers should feel countable, made and true.

## Palette
| Role | Hex |
|---|---|
| Seamless sweep, changes by section | verse `#E0D8CB` → `#BAAFA0`; pre `#E8D5C0` → `#BEA288`; chorus `#D8C2A6` → `#8E765E`; call `#C4C4BE` → `#7C7C78`; bridge `#CAD0D4` → `#96A0AA`; outro `#DEC098` → `#805C3E` |
| Walnut base (veneer / edge) | `#86603F` / `#3E2818` |
| Series A: sand-tinted metal | `#CEB696`, with a dark core `#4A3A2C` in the gaps |
| Series B: dusty-teal acrylic | `#70A4A2`, with a teal core `#244A4C` showing in the gaps |
| Ruler plates and the last object: brass | `#D4AE70` |
| Paper plates for readings (95 %) | `#F0ECE5` |
| Ink (sung word, value / labels / upcoming words) | `#1C1D20` / `#3F4044` / `#6B6660` (5:1 on the plate) |
| **Accent (one meaning: the reading that matters)** | signal orange `#A63A0C`. Used for hero words, the fact value and the CTA date. On paper over walnut it is 4.9:1 |

## Signature
1. **Must have — the unit is an object.** Data is stacks of thin plates. Each plate has a hairline gap, a few units of offset and yaw jitter, and a ±7 % value change, so a stack reads as stacked and not as a bar. Every 10th plate is brass, so the stack is its own ruler.
2. **Must have — growth is assembly.** A sung word places one plate (it lands at w.s − 60 ms, with a quintic ease-out and a yaw that unwinds). A landed plate never moves. A chorus downbeat drops a 3-plate cascade on the partner stack. A fact drops the last object, a brass puck, with gravity and one damped bounce.
3. **Must have — studio light, real matter.** A warm key from the camera's front-right at 20–35° gives long soft shadows toward the back-left. The shadows are rendered at 1/6 resolution and blurred by upscaling. Left-facing faces get a cool rim. Metal gets a specular top hairline, acrylic a transmitted bright edge and a teal core, and the walnut veneer shows grain, pores, a satin sheen and inlaid brass ticks.
4. **Bonus — the reading kit.** All type is screen space, on paper plates at 95 %. A plate carries a material swatch in its top-right corner; the 1.6 px leader starts at that swatch, runs in orthogonal elbows above every stack it passes, and ends in a pin dot on the top of its stack (or on the dial's near rim for title, fact and CTA readings). Upcoming lyric words are #6B6660 (5:1), the sung word turns to ink at weight 400 or to the accent. Readings fade in with a 16 px rise and draw their leader. The verdict gets a growing accent rule.
5. **Forbidden:** icons or flat colour coding, glow or neon, dark mode, rainbow series, paper-chart axes, cuts or wipes between shots, objects that scale or morph, invented numbers or a fake source line.

**Composition rule:** the readings live in the empty sweep at the left; every frame the camera is fitted so that no stack or slab edge sits level with a reading, every stack stays inside the 96 px safe area (and above an active caption), and the slab never leaves the frame, so the set always fills the space opposite the reading and is tied to it by one routed leader.

## Type (substitutions)
- **Inter 300**, used for lyrics (110–160 px) and fact readings (Inter 200, 120–200 px). It is the source's light grotesk for numbers.
- **Inter 500**, used for labels and captions (32–42 px), in place of Noto Sans SC 500.
- **IBM Plex Mono 500/600**, used for kickers and notes (28–30 px), in place of JetBrains Mono.
- **Instrument Serif 400**, used only for titles and the CTA (110–200 px). It is the source's "serif only for the title".

## Camera grammar (by section)
- Title: a slow orbit of the whole installation in three-quarter view.
- Verse: a low lateral track around the ring, one sector per line. Close and three-quarter framings alternate, and so do the sides.
- Pre-chorus: a crane that rises with the stack top.
- Chorus: three-quarter and low pushes, plus a spring push-in on every downbeat. The text sits low.
- Call: a macro on one stack, with brackets on one plate and one brass ruler plate (graphic only, no invented text).
- Bridge: a near top view with an orbit, so the dial reads as a clock.
- Outro and CTA: a pull-back toward top view, with the brass puck landing at the centre.

Moves between shots are 1.0 s inOutCubic blends of azimuth, elevation, scale and target. Each pose also creeps (2–5 %), so the camera never stops. On top of the rig, a framing pass fits the set into the space the readings leave free (smoothed over a 0.7 s window, then clamped strictly), so tall stacks pull the camera back instead of leaving the frame.

Light by section: the sweep tone, key-light position and warmth, vignette, key azimuth and shadow strength all change: neutral verses, peach pre-chorus, deep warm sand chorus with a hard key, a grey spot-lit call, a cool blue-grey top-lit bridge, amber low light in the outro.

## Textures and performance
These are cached at load: the walnut veneer disc (1040², drawn rotated with the camera azimuth), and one half-resolution sweep per section with its key light and vignette baked in (cross-faded on section changes). Shadows go to a 320×180 canvas each frame and only the dial's bounding box is drawn. There are no per-pixel loops per frame. Grain is left off, because the background is pale and stills stay small.

Source: Lemo-Opuscar "Data Physicalization" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/data-physical
