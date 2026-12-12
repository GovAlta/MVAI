# erachagall — "Memory Space"

**Pitch:** a poetic oil painting of remembered space. Deep emotional colour fields hold the words afloat. A village street bends and hangs upside down around them. A segmented colour wheel turns on every downbeat, and a new floating object (house, bouquet, moon, fish, violin) drifts in with every sung line.

**Use it for:** warm, hopeful, human stories: invitations, anniversaries, community and culture pieces. Use it for any film that should feel like a memory, not a brochure.

## Palette
| Role | Hex |
|---|---|
| Night ultramarine (verse ground) / calm field under text | `#203C8E` / `#18256C` |
| Indigo (fact and CTA ground) | `#141C4C` |
| Vermilion (chorus ground) / crimson zone | `#C4382C` / `#9A2440` |
| Emerald (zones, village plate) / deep emerald calm field | `#1F7356` / `#123F3A` |
| Violet (pre-chorus ground, zones) / dark violet calm field | `#5B3D8E` · `#45307A` / `#2E1F5E` |
| Slate nocturne (bridge) / teal zone | `#22344E` / `#2C626A` |
| Cream paint (all text, streaked with rose and blue) | `#F5EBD3` |
| Ink (loose drawing line, letter outline) | `#17142B` |
| **Accent (one meaning: the word that matters most and the date)** | chrome yellow `#F2C53D`. Hero words, fact numbers and the CTA date. On ultramarine it is about 7:1, and every glyph also carries an ink outline |
| Motif colours (never under text) | rose `#E19BA8` · lilac `#9C80BE` · ochre `#C99A42` · moon `#EEDFA8` |

Source: huashu-art-motion recipe 49_chagall (MIT, © 2026 alchaincyf), github.com/alchaincyf/huashu-art-motion

## Signature
Chagall (1887–1985) is still in copyright, so no reference images were downloaded. The style comes from the recipe text (49_chagall: space obeys emotion; colour fields carry the mood; objects deform but stay recognisable; real detail and memory coexist), the recipe's own scene (stroke re-paint, translucent colour zones, a tilted street, a hanging door, an oversized bouquet) and the poetic-period language the recipe cites (MoMA *I and the Village*, *The Birthday*). No side-by-side was made because no refs were fetched.

1. **Must have: emotional colour fields independent of objects.** Each plate is three to five large irregular zones (ultramarine, vermilion, emerald, violet): diagonal bands, wedges fanning in from off-frame and half-planes with brushed, jogging edges, never a centred oval. Colour runs through the objects: every zone tints the part of a house, wheel or street that lies inside it, so one house is half vermilion and half green where a border crosses it, and the soft-light colour wheel slides colour across them on downbeats.
2. **Must have: space without gravity.** Streets of houses stand on the normal of a curve, so they tilt at different angles. Some hang upside down from the top edge. Objects float with no ground line, at emotional scale: a bouquet the size of a house, a moon beside a roof.
3. **Must have: oil paint on canvas.** The bare canvas weave is laid first. Each colour field is a thin translucent body, then broad, flat, directional scumbles (60–210 px, 8–34 px wide) laid at the field's own angle, about half of them dragged dry as dashed bristle tracks, with uneven density so the weave shows in thin patches. Matte and translucent: no concentric swirl. Only at each field border do curved strokes run along the edge and overrun it, and short impasto ridges (a light stroke with a dark shadow) sit only there. Objects (houses, wheel, sun, moon, and every floating motif: fish, bird, clock, candle, ladder, violin, bouquet) are drawn clean with a loose doubled ink contour, re-stroked along their own direction (up a house's wall, around a round form) clipped to the form, and their edges break up along the stroke direction, never sideways. Then the loose, overshooting ink contour (doubled, a little off register) goes back on top of every object.
4. **Bonus (rotated by section, each plate has its own kit):** the segmented circle (I-and-the-Village wheel), crescent moon with halo, bouquet, flying fish, violin, a bird, a winged pendulum clock, a candlestick, a ladder into the sky, a single red flower, lit windows.
5. **Forbidden:** realistic perspective or a horizon you can stand on; flat vector fills with noise on top; Gauguin's uniform cloisonné outline (here the line is loose and broken); Dalí-style smooth liquid realism; floating lovers, fiddler, goat or any figure; the source's girl and cat.

Palette relationships: lights lean warm (cream, moon yellow, and a warm shift in the re-paint for light pixels). Darks lean cool, towards ultramarine and indigo, never black or grey. Whites are never plain: cream letters carry rose and blue streaks. Saturated fields touch at full strength, and the paint stroke texture, not gradients, softens the borders.

Nearest neighbours: **eramatisse** has flat cut paper with scissor edges, no outline and no brush texture, while erachagall is brushed oil with a loose ink line and colour shifting across objects. **eradali** uses smooth realistic modelling and deep perspective, while erachagall has no perspective and naive, tilted objects.

**Composition rule:** a memory space cut by colour. One deep colour field, a diagonal band, a wedge or a half-plane that changes by section, cuts across the picture and holds the words, tilted 1–2°. Around it the world curves: a village street bends up one edge and hangs upside down from another, and oversized objects float at the rim with no ground line. Facts put the number on the dark half and a glowing halo with the bouquet on the other half.

## Type
- **Fraunces** 700 for lyrics (110–180 px), 800 for titles and the CTA, 900 for fact numbers and the date. Each word is a cached sprite: three jittered ink strokes, cream or yellow paint, then brush streaks `source-atop`. Its soft, slightly wonky serif reads as hand-painted lettering.
- **Fraunces** 600 italic for kickers, labels, captions and CTA lines (36–50 px), cream with an ink halo. The caption sits on a painted indigo pill whose left edge clears the 96 px margin.

## Motion tokens
- Words float up into place on `w.s − 70 ms`: they rise 48 px with a 0.1 rad roll and settle in 0.36 s (outQuint). Unsung words wait as 9% ghosts. A line leaves by floating up 80 px and fading in 0.16 s (exit about 45% of entry).
- Titles: alternate words drift in from above and below with a 0.5 rad roll (0.5 s). The CTA lines arrive the same way, and the date follows 1 s later.
- Plates open as a ragged painted circle growing from the calm field (0.75 s outQuint): a new memory opening over the old one.
- The colour wheel turns one step per downbeat (0.12 rad in verses, 0.26 rad in choruses, closed-form spring between steps).
- A remembered window lights on every beat (seeded pick from the street's windows).
- Floating motifs: three slots per plate. One slot changes with every line start (staggered), so a new object arrives every 2–4 s. It floats in from below with a roll (0.7 s outBack), and the old one drifts up and away (0.3 s). Idle bob of 12 px, a beat dip, and a chorus downbeat roll.

## Section evolution
- Titles: night plate (first title), then the village plate (wheel at the apex of an emerald wedge).
- Verse: groups of three lines cycle four plates, mirrored on alternate cycles. Night: a violet diagonal band rising right, fish, moon, an inverted street top left. Village: an emerald wedge fanning from the wheel. Roofs: a dark teal half-plane under a diagonal edge, an upside-down street of roofs along the top, moon low right, violin and clock. Garden: a falling blue band to the right of a house-sized bouquet.
- Pre-chorus: a violet wedge fanning from the bottom-right corner, crimson diagonal, the whole street upside down along the top; clock, candle, ladder.
- Chorus: groups of four lines cycle three plates (vermilion ground with a blue band, sun and two streets; a red/yellow split with an emerald half-plane and a large wheel; a plum wedge from the top-left with moon and bouquet). The wheel turns twice as far.
- Call: a crimson band falling left across emerald and yellow, a small wheel. Bridge: a slate half-plane above a lilac far-off village. Outro: a near-vertical blue band between red and green panels (triptych).
- Facts: indigo half-plane on the left with a glowing yellow halo and bouquet on the right. The rapid-fire cue sets its items in a 2- or 3-column grid on their times. Late cards (last 15% of the film) and the CTA: a dark wedge fanning from the wheel in the corner.
- Content rules are relative: first title, last 15% of the film; nothing keyed to the test song's times or words. Emphasis comes from `M.hero`.

## Performance
Plates (painted forms plus re-paint, tint, weave, vignette and grain baked in) are built on first use and cached. Motif sprites and word sprites are cached. Per frame: one plate blit, one soft-light wheel (radius ≤ 470), a few sprite blits and the text. `--workers 1`: 120 frames (60–64 s, two plates built inside the run) in 15.3 s = 7.8 fps at load average about 26 on 8 vCPUs; steady state after the plates are built is about 12.6 fps (240 frames in 24.8 s).
