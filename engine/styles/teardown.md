# teardown — "Exploded Teardown"

**Pitch:** a small product module is lit like a studio packshot on a graphite seamless and taken apart on one axis in front of an orbiting camera. Every word hangs on a leader from a named point on the part, and every number is drawn on the object as a dimension line.

**Use it for:** hardware and product launches, "how it's built" explainers and spec-led announcements. Use it for any film where the message should feel exact, engineered and measured.

## Signature
1. **Must have: shown apart on one axis.** Tray, brass posts, circuit board, plate and twelve keypads float in a stack with even gaps. Each part keeps its orientation. Layers lift top first (0.17 s apart, ease-in-out cubed) and close bottom first, faster. The keypads land with one real key-press.
2. **Must have: photographed, not drawn.** Every box has a warm key from above front, AO-darkened sides, a softbox reflection on the top faces that slides with the orbit, cool rim light on the back edges and soft contact shadows on the floor and on the layer below. The board is painted from a drawn layout: traces in raised relief under the mask, gold pads, vias, silkscreen and mounting holes. The plate is brushed, anodised metal with real cut-outs. Posts are brass cylinders and the keycaps are soft-sheen plastic with dished tops.
3. **Must have: the label grammar.** An anchor dot with an opening ring, a diagonal and then horizontal leader, and a fixed column. In the column: a two-digit index in the accent, the name in Inter 500/600 and the spec in JetBrains Mono at 84 % ink (at least 28 px). While the stack is open in verse 1 and around the call, a fixed column of indexed part labels hangs under the lyric, one leader per part (keypads, plate, board, posts / chip, LEDs, board): each part is named with a word from that cue's own text (emphasised words first) and specced with its drawn size in mm, so no label is foreign to the video. Leaders draw in first, the text slides 10 px in after them, and labels fade before the parts move again.
4. **Bonus: numbers live on the object.** Fact numbers, the rapid-fire cohort facts and the CTA deadline are dimension texts. Each sits on a small dark plate under an accent dimension line with 45° ticks and extension lines, projected in the object's own perspective. The word being sung is "measured" by a small accent dimension that slides from word to word.
5. **Bonus: the camera never stops.** It is an orthographic orbit through monotone-cubic keys, so it never overshoots. It orbits while the parts separate (verse), dives between layers to the chip (pre-chorus), pushes in on the still chip (call), travels inside the gap (bridge) and pulls back (outro). The lights come on inside during the choruses: LEDs glow on beats and the pads lift in a wave on each downbeat.
6. **Forbidden:** flat vector shapes without light, a blueprint grid, slide transitions, cuts to black, tables of numbers beside the object, brand marks on parts, neon, more than one accent, and text over a bright part without a dark backing (when the product's footprint reaches under a text block, a dark plate slides in behind it).

**Composition rule:** the product fills at least a third of the frame height on one side, and every word sits in a single label column on the free side, joined to a named point on the part by a leader. The column's x position never moves inside a shot. It changes sides only on a camera move, for the choruses.

## Palette
| Role | Hex |
|---|---|
| Ground (graphite seamless sweep, centre → edge) | `#34363a` → `#0d0e10` |
| Ink (names, at full) / specs (84 %) | `#f1efe9` / `rgba(241,239,233,.84)` |
| **Accent (one meaning: measured things)**: dimension lines, label indices, the word being sung, one keypad | `#ff6b3d` |
| Dimension plate | `rgba(14,15,17,.8)` |
| Keycap plastics (warm white / grey) | `#e7e2d7` / `#92969d` |
| Circuit board (mask / trace crest / gold) | `#225c3e` → `#173f2b` / `#3f9463` / `#d4ae55` |
| Plate (anodised) / tray (lifted dark grey, never crushed black) | `#4a4e55` / `#3e4147` |
| Brass posts | `#5e471f` → `#e6c677` → `#fff0c2` |
| Rim light (cool) | `rgba(178,204,232,.65)` |

## Type
- **Inter** 500 for lyrics (110–150 px, left-aligned in the right column, right-aligned in the left one), 600 for titles and chorus heroes, 400 for subs.
- **JetBrains Mono** 500 for indices, eyebrows and specs (28–32 px, 84 % ink), 700 for dimension texts (60–150 px), so digits read as measurement.
- Captions are a centred strip at the bottom with a soft shadow and no box.

## Section evolution
Title: the closed product on the seamless, then the first orbit while the parts separate. Facts: the product closes (a key-press on landing) and the number is drawn as its width. Verse 1: an orbit that rises through the stack, line by line. Pre-chorus: a dive between the layers onto the board and the chip. Chorus: the column moves left, the lights come on, and the pads lift in a wave on downbeats. Call: a push in on the chip while the LEDs count the beats. Verse 2: a high three-quarter drift. Bridge: inside the gap between the board and the plate, with a cool fill. Outro: a wide pull back, still lit. CTA: the closed product, with the deadline drawn as its dimension.

## Performance
Board, plate and tray textures, the shadow sprite, the LED glow, the sweep and the vignette are painted once at load. There is no per-pixel work per frame. About 10.7 fps at 1920×1080 with one worker on an idle machine (2.7 fps measured in the fix round with the host at load average ~160). The scrim plates and part columns add only a few fills and text draws per frame.

Source: Lemo-Opuscar "Exploded Teardown" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/teardown
