# briefingboard — "Engineering Briefing Board"

**Pitch:** one real whiteboard wall, filmed in window light. Marker ink with fixed colour meanings writes each sung word. Printed tags and cards land and are pinned by magnets. One continuous camera rides leader lines from cell to cell, and only the end card pulls back to show the whole briefing wall as a poster.

**Use it for:** briefings, option comparisons, programme announcements and any film that should feel like evidence laid out and decided on one wall.

## Palette
| Role | Hex |
|---|---|
| Enamel (board) | `#F3F1EB`, multiplied by a window falloff (min about 0.84) and a soft vignette |
| Wall around the frame | `#8F8B83`. Aluminium frame `#DADCDE` → `#A9ADB2` → `#8B9095` |
| Graphite ink (names, rules, words) | `#23272E` (about 14:1 on enamel) |
| Blue ink (measurement: numbers, dimension lines, projection leaders) | `#1F4FC8` |
| **Red (one meaning: the decision)** | text and stamp `#B5301B` (5.3:1 on enamel), strokes and rings `#C8361E`. Used for the team word, the deadline, the end-card date stamp and the red strikes through "They said ..." lines |
| Drafting grey (extension lines, grey leaders) | `#6C727B` |
| Printed paper (tags, cards) | `#FBFAF6` |
| Magnets | graphite `#5A5F67` → `#202328`, blue `#3463D6` → `#1A3C99` |

Source: Lemo-Opuscar "Engineering Briefing Board" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/briefing-board

## Signature
1. **Must-have: a physical board in a room.** Procedural enamel with wiped ghost strokes and eraser haze (cached once), a fine speckle anchored to the board, a window falloff and a diagonal reflection that slides at a different rate from the board. The aluminium frame shadows a warm grey wall, and the marker tray sits nearest the lens (parallax height 70). Edge cells of the wall sit close to the frame, so verse and chorus crops regularly show the aluminium, the wall and the tray; a two-band window reflection slides across every crop at about a third of the board's speed.
2. **Must-have: ink that means something.** Graphite for words and rules, blue only for measurement (numbers, dimension lines with arrowheads that tap on the beat, dashed projection leaders), red only for the decision. Marker lettering writes itself word by word on the sung timestamp, with a diagonal wipe and a wet-tip glint.
3. **Must-have: one continuous wall, no pages.** Every cue is a cell of one 10,000 × 5,625 wall. The camera travels with a u^a(1−u)^b velocity profile along a leader line it draws from the last block to the next, with a hand-held breath of up to 2 px. Reused cells are erased to a ghost first: you see a felt eraser sweep, and a 2–4 % ghost of the old ink stays behind.
4. **Bonus: weight.** Printed tags and cards are lowered from the camera side, land, bounce and swing as their shadow tightens. Magnets clack on in counted rhythm (chorus corners, a row of eight in the call). The pitted red rubber stamp ("MAXIMALISTS", the date) lands with a thud that jolts the camera.
5. **Bonus: the whole wall, once.** The end card's zone (right two columns, bottom three rows) stays empty until the CTA. A leader runs from the circled OCT 21 to the date stamp, and then comes the only pull-back, to the whole wall as a poster.
- **Forbidden:** dissolves or fade-ins of text, scale-pops on lettering, keynote headers and centred bullets, generated "photos" presented as real objects (there are no photographs here), red used for decoration, and more than two or three red marks per frame.

**Composition rule:** every frame is an off-centre crop of the final wall. Only the block being written (and its incoming leader) is in frame, held still while it is read, and the whole wall is seen only in the final pull-back. The camera leaves a block only after its last word is written and held, and printed items are left by a fast travel at the end of their cue; every stop is zoom-fitted so the block keeps 96 px from the edges and clears the subtitle strip.

## Type (substitutions)
We do not have the source faces (LXGW Marker Gothic, Noto Sans SC), so we use these instead:
- **Permanent Marker** 400 for all marker lettering: lyrics 112–156 board px at camera zoom 1.22–1.32 (so 140–200 px on screen), titles up to 232, fact numbers 140–250, the end card 280–320.
- **Archivo** 700 tracked caps on the printed tags (kickers, facts labels), and Archivo 500 on the printed cards (notes, the CTA sub line) and the subtitle strip (40 px).
- **Archivo Black** for the rubber stamps.

## Section grammar
- Title / fact: a kicker tag lands with a swing. The number is written in blue over a dimension line, or a word in graphite is double-underlined, and the deadline is circled in red. The label is written in graphite, and a note card is pinned on a beat. The judgement frame holds for the whole cue.
- Facts (rapid-fire): a 2 × 2 staircase. Each item is written on its time with a blue measure under it, and its label tag clacks on. The camera steps a little toward each item.
- Verse: graphite leaders, and the last word is underlined as it is sung.
- Pre-chorus: dashed blue projection leaders, and a blue dimension line whose tip rides the sung words, with its arrowhead tapping on the beat.
- Chorus: zoom 1.32 with an alternating Dutch tilt. "Maximalists" lands as a red stamp, numbers are blue, and four magnets clack onto the block's corners on alternate beats. The window light is brightest here.
- Call: a row of eight magnets, one per beat (the last one is blue).
- Bridge: grey dashed leaders, and a cloud shadow crosses the wall. "They said ..." lines are struck through in red on the beat after they are sung. The other lines get a graphite double rule.
- Outro: the blue dimension line whips past the block and settles. The light is warmer.
- CTA: the end-card zone, with the date stamp, then the whole-wall pull-back (2.2 s) and a slow 2 % push.
- Captions: a frosted acrylic strip at the bottom centre with a blue marker tick, in screen space. While a caption shows, the camera frames lyrics higher.

## Performance
The board texture, speckle tile and stamp textures are built once (no per-frame pixel loops), and items outside the view are culled. About 9.3 fps at 1080p with one worker. There is no global film grain: dithered light gradients and the board speckle stand in for it, which keeps the PNG frames small enough for the stills tool.

## Known weaknesses
In the final whole-wall frame, the small text (old lyric lines, the CTA sub card) is under 24 px. It is texture, as in the source's poster. The sub card is readable during the 202–209 s hold. Ghosts of erased lines can sit faintly under the new line in the same cell.
