# papercutred — "Red Window Flowers"

**Pitch:** Chinese red window-flower paper-cuts that move. Every word, banner and emblem is opaque red paper cut with scissors and pasted on a paper ground: indigo night, rice-paper day or jade paper. Pieces step in at 12 fps like couplets being pasted, and an 8-fold rosette unfolds and turns on the downbeats.

**Use it for:** festive greetings, Lunar New Year, cultural events, invitations and folk-tale stories. Use it for any film that should feel handmade, warm and celebratory.

## Signature
1. **Must-have: everything is cut paper on paper.** Each piece is an opaque sheet with fibre grain in soft-light inside it (alpha restored, so holes stay holes). It has a 1 px light rim at the upper left, a dark cut-face rim at the lower right and a tight paper shadow. There are no strokes, no gradient shading and no outlines. Detail comes only from what is cut away.
2. **Must-have: folk cutting vocabulary and the double outline.** Sawtooth rows, crescents, plum and coin holes and tapered slits are used. Every strip, couplet and hill has an inset contour slit a few px inside its edge. Banners have serrated long edges and swallow-tail ends.
3. **Must-have: the 团花 rosette.** One 45° wedge is mirrored 8× (D4). Yang and yin rings alternate, faint fold creases stay visible, and the rosette unfolds flap by flap (the cos-swing flap shows the paper's lighter back while it is folded).
4. **Bonus: holes are light.** In the chorus a backlit rosette glows: a light field sits behind it, the paper is a deeper transmission red, the holes are at full light, a two-level bloom pulses on the downbeat, and the hole pattern is projected and squashed onto the snow.
5. **Forbidden:** red on a red ground (the ground and the hero are always different paper families), dissolves (transitions are paper actions: a new sheet laid down from the top, strips pasted over strips), film grain, neon glow, shadow-puppet translucency outside the one backlit emblem, and gold used anywhere except the late moments.

**Composition rule:** a flat front view, with every layer parallel to the screen. Depth comes only from parallax and paper tones one step apart. One fold-symmetric emblem or banner sits on the centre axis, and the text always lives on a paper piece: a strip, a banner or a sheet.

## Palette
| Role | Hex |
|---|---|
| China red (hero paper, rosettes, couplets) | `#d2201f`. Lighter flap back `#de3b30` |
| Cut-letter red on rice paper (5.8:1) | `#b3161d` |
| Banner red (cream letters cut through, 6.8:1) | `#a8111f`. Deep sheet `#8a0c20` |
| Rice paper (day ground, lyric strips, fact sheets) | `#f2e8d0` |
| Night papers (sky → far hills → near hills → houses → snow) | `#1c2446` → `#1f2a55` → `#29356e` → `#35457f` → `#7a88ba` |
| Jade paper (bridge) | `#1d4a40`, far `#2a5c50`, branch `#143a31` |
| Day hills | pale red `#e0877f`, mid `#cf4f4a` |
| Window light / backlight | `#ffcf7a`, `#ffe9b8`; backlit field `#fff6d6` → `#ffc46e` → `#ec782e` |
| Cream (letters seen through holes) | `#fff1d6` |
| **Accent: gold foil, one meaning (the call to act, late in the film)** | `#e9bb52` sun, `#f2c75c` letters. Used only for the outro sun, OCT 21 and the CTA date seal |
| Printed ink (credits, labels) | `#2b1a14` |

## Type
- **Fraunces 800**: red cut letters (yang cut) for verse, pre-chorus and call lyrics (110–150 px) and the fact claims (110–230 px). Each glyph is baked as a paper piece with grain, rims and a shadow.
- **Fraunces 700**: letters cut out of the red banner (yin cut) for titles, chorus, outro and the CTA. The hole shows the cream backing, with the banner's cut face as a dark rim at the upper left inside the hole.
- **Fraunces 600 / 600 italic**: printed ink for kickers (tracked caps, 28–34 px), labels (44–46 px) and the caption banner (44 px cream on red).
- Words that are not sung yet wait as a faint pencil trace (13% on rice, 32% on red), so the layout never moves.

## Motion tokens
- Pasting: strips, sheets and banners drop in on two 12 fps steps (−26 px, −8 px, then set). Each word cuts in on its timestamp −60 ms with a one-step 1.05× pop centred on the word. The word advance is fixed (1.6× the space width), so the pop never changes the layout. Title letters cut in one per 1/24 s, and fact letters one per 12 fps step.
- Each new line's strip is pasted over the last one, so there is no fade. Exits are fast (one frame).
- Unfold: three flaps (axes 45°, 90° and 0°), each swinging by cos(π·s) with an ease-out snap. In the bridge the rosette unfolds on every line and folds shut 0.45 s before the next line. The call section's ring of 8 small rosettes unfolds one per beat.
- The rosette turns 22.5° per downbeat in two 12 fps steps (the second chorus turns the other way). Lanterns kick on each downbeat and swing on 12 fps steps. Snow and light move on ones.
- Section changes are page turns: the new paper sheet is laid down from the top over 0.36 s, with a paper shadow on its edge. The new cue's pieces are clipped to the new sheet, so text never shows on the old ground.
- One more house window lights on every beat in each night cue.

## Section evolution
- Title: rice paper with the full rosette above a red banner. Second title: the night village, banner at the top, and the rosette unfolds on the downbeat at 4.39 s.
- Verse: the night village in four parallax layers one tone step apart: sawtooth ridge; a mid row of tiered roofs with tile crescents, hanging sawtooth eave fringe, 3×3 lattice windows with a diamond knot, couplet slits and small red eave lanterns; near houses with tile courses and window-flower lattices; and a snow bank with punched holes, under falling snow. The second verse cue adds 7 cut lanterns. The third verse cue drops the snowfall and adds a rice-paper moon.
- Pre-chorus: a rice-paper day with pale-red hills, framed by two red couplet strips. One rosette on the centre axis unfolds on each line above a rice strip that holds the red letters.
- Chorus: the whole village lit, with the backlit rosette and its pattern projected on the snow, and a red banner with letters cut through.
- Call: rice paper between couplet strips. A row of 8 small rosettes on the axis above the strip unfolds one per beat, from the centre outward.
- Bridge: jade paper with a jade ridge and a plum branch whose red blossoms appear one per beat. A rosette folds and unfolds with every line.
- Outro: a dawn rice ground where a gold-foil cut sun (sawtooth ring, coin holes, ray slits, petal heart) rises behind red hills. The banner top stays at 112 px or lower.
- CTA: red couplet strips, the title banner, a gold-foil date seal on deep red and the details on their own rice strip with an inset slit. The gold sun sinks behind the hills.

## Performance
All papers, layers, rosettes (flat, back and dark wedges, assembled, backlit and bloom) and word pieces are baked once into offscreen canvases. There is no per-pixel work per frame. About 9 fps at 1080p with one worker.

## Banned
Strokes and outlines, gradient shading on paper, red on red, dissolves, film grain, figures or characters from the demo, the demo's story or end card, and any logo.

Source: Lemo-Opuscar "Red Paper-cut" (MIT, © 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/papercut-red
