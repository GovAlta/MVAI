# goa-showcase: the "3D Builder" documentary edit

Kit `goa-showcase` (file `engine/kits/goa-showcase.js`, manifest `engine/kits/goa-showcase.json`, schema
`app/schemas/kits/goa-showcase.schema.json`, example `examples/kits/goa-showcase/showcase.json`).

The kit re-creates the Government of Alberta showcase documentary format (F4 in the formats research): an edit list of
interface recordings and construction films, cut hard to the narration, with title and part cards, the app's navy overlays,
two animated graphics and an end card. The source is `tec-bridge-sim-opus/video/showcase` (`assemble.mjs`, `edl.json`,
`graphics/layers.html`, `graphics/costs.html`) and the overlay styles in `public/css/app.css`, `ledger.css` and `js/ui/app.js`.

## The look and the rules

- **Type:** DejaVu Sans at 400, 600 and 700 (the source rendered `system-ui` on Linux).
- **Palette:**
  - Card ground: `radial-gradient(ellipse at 30% 40%, #16365c, #0b1d33 60%, #07111f)`.
  - Graphics ground: `#17375e`, `#0b1d33` 58%, `#06101d`.
  - Amber `#f2a900` for kickers, bars and totals; sub text `#c9d6e6`.
  - Overlays: navy `rgba(11,42,74,.88 to .92)`, teal tab `#00708f`, bar `#3fc1dc`, meta `#9fe3f2`.
- **Cuts and fades:**
  - Every scene change is a hard cut, whatever `transition` says.
  - Cards fade 0.5 s from black and 0.5 s to black.
  - Shots fade only when they set `fadeIn` or `fadeOut`.
  - The first scene opens finished, so frame 0 is the poster.
- **Spec-level fields:** the schema accepts every service-wide field: `kit`, `theme`, `title`, `subtitle`, `voice`, `captions`,
  `style_check`, `classification` (default "Unclassified"), `marking`, `marking_pos`, `external_processing_ok`, `music`, `assets`,
  `kit_options`, `format`, `meta`, `kicker`, `audience`, `type`; the base-engine `accent`, `footer` and `progress` are accepted and ignored.
- **kit_options:** `signature` (default `true`): the white Alberta signature, 60 px high, at the bottom right of the `title` and
  `end` cards, its foot on the amber bar's line and its right edge mirroring the text inset (x 1700). It fades with the card. `false`
  hides it on every card; a card's own `signature: false` hides it there. Options of other kits (for example `ministry`) are accepted
  and ignored.
- **Chrome:** none besides the card signature. Only the platform's security marking shows. On footage of the app, whose tab bar sits top right, set the
  scene's `marking_pos` (`bottom-right`, `top-left`, `bottom-left`) so the pill does not cover the interface (the example does).
- **Captions:** the source shipped a sidecar VTT only, so keep `captions: false`. The pipeline always writes the VTT and SRT.
- **Music:** `music: { "asset": "bed.m4a", "volume_db": -10.5 }`. The pipeline loops the bed, fades it, ducks it under the voice with a sidechain compressor and levels the mix to -16 LUFS. The source used gain 0.3, which is -10.5 dB.
- **Fitting text:** nothing is cut silently. Text first shrinks (and wraps where the layout has room), and only then ends in an
  ellipsis; every cut or dropped item (rows past 8, layers past 8, ledger heads past 4, burn notes past 2, chips that do not fit)
  adds a note to `window.__kitWarnings`, which the job shows with the build warnings.
- **Scene length:** a narrated scene lasts as long as its narration plus the lead and tail (0.35 s before the voice, plus 0.25 s
  when the scene enters with a fade, and 0.75 s after it, plus `hold`). A silent scene uses `duration`. The source held the title card 4 s, part cards 3.2 s and the end card 5 s; set these with `duration`, because the pipeline default is 4 s.
- **Cues:** a cue is an exact phrase from the scene's narration (`"phrase#2"` is its 2nd occurrence), or a number of seconds from the scene start. Elements with no cue spread evenly over the narration. A cue never comes earlier than the cue before it.
- **Field naming:** camelCase throughout.

### Footage fields

These fields are shared by `clip`, `lower_third`, `chapter_card` and `ledger`.

| field | type | meaning | cue rules |
|---|---|---|---|
| `image` | asset id | A video segment (`assets.<id>.video`) or a still. Missing gives a black frame. | — |
| `from` | number | Source second the shot starts at. This comes after the asset's own `video.from`. | — |
| `to` | number | Source second the shot ends at. The shot lasts as long as its narration (lead + voice + tail), so a clip whose `to - from` is shorter than that is **slowed to fit** (for example a 2.4 s range under a 6 s line plays at 0.4x); it is never sped up. Without `to`, the shot plays at `speed` and holds its last frame. Give each cut a range close to its spoken length to keep motion natural. | — |
| `speed` | number | Playback rate. It overrides the slow-to-fit rule. | — |
| `crop` | `[w,h,x,y]` or `{x,y,w,h}` | Static zoom in source pixels (as extracted, at most 1920 px wide). The array uses ffmpeg order, as in the source EDL. The crop scales to fit the frame, with black padding. | — |
| `kb` | number 1..1.5 | Push-in: the zoom goes linearly from 1 to `kb` over the shot (the source used 1.08 to 1.12). | — |
| `kbAnchor` | `center` \| `right` | Anchor of the push-in. | — |
| `fadeIn`, `fadeOut` | seconds | Fade from or to black. The default is 0. | — |
| `cuts` | array | Hard cuts to other shots while the narration runs on. Each cut is `{image?, from, to, speed, crop, kb, kbAnchor, cue}`. A cut with no `image` jumps within the previous clip. | Each cut takes a `cue`. |

The kit loads the frames of video segments itself, and `window.seek` waits for them, so a cut inside a scene is frame-exact.
Overlays belong to the scene, not to a shot: the caption boxes of `lower_third` and `chapter_card`, the `chapterCard` and the ledger
stay on screen across the scene's `cuts`, each until the next item, its `until` cue, or the end of the scene.

## title

**When to use it:** the opening card, with the product name and a one-line promise. Its narration can run over it, and the card
holds until the narration ends. It has a 150 px bold title at x 220 with -1 px tracking, a 40 px `#c9d6e6` sub up to 1400 px
wide, and a 180x6 amber bar at bottom 120, all centred vertically. A title that would need more than two lines steps down in size,
to 60 % at most.

| field | type | meaning | cue rules |
|---|---|---|---|
| `title` | string (required) | Product name. | none: the card is a still |
| `signature` | boolean | `false` hides the Alberta signature on this card (default from `kit_options.signature`, true). | — |
| `sub` | string | Promise line. | — |
| `kicker` | string | Optional amber kicker, 30 px, 6 px tracking, upper case. | — |
| `fadeIn`, `fadeOut` | seconds | Default 0.5 each (no fade-in on scene 1). | — |
| `duration` | seconds | Silent card length (the source used 4). | — |

```json
{ "type": "title", "title": "Culvert Studio", "sub": "Draw a road over a stream. See the crossing designed, priced and built.",
  "narration": "This is Culvert Studio. It designs a road crossing over a small stream from open data." }
```

## part

**When to use it:** the card that opens each part of the film ("Part one" to "Part five" in the source). It is usually silent and
held 3.2 s. The layout is the title card's at x 180, with an amber kicker, a 92 px title and a 36 px sub.

| field | type | meaning | cue rules |
|---|---|---|---|
| `kicker` | string | E.g. "Part one" (shown upper case, amber). | — |
| `title` | string (required) | Part name. | — |
| `sub` | string | What the part covers. | — |
| `fadeIn`, `fadeOut` | seconds | Default 0.5 each. | — |

```json
{ "type": "part", "kicker": "Part one", "title": "Reading the site", "sub": "Ground model, water courses, air photos and existing culverts", "duration": 3.2 }
```

## end

**When to use it:** the closing card, held 5 s. It uses the title card layout, and the source repeated the product name with a
short descriptor. It has the same fields as `title`. To dip to black before it, give the shot before it `fadeOut: 1.0`.

```json
{ "type": "end", "title": "Culvert Studio", "sub": "A fictional road crossing prototype", "duration": 5 }
```

## clip

**When to use it:** most of the film. A clip is a shot of an interface recording, a construction film or a still screenshot, cut
hard. Use `crop` to zoom into a panel and `kb` to keep a held panel moving. Use `cuts` when one narration line runs over several
shots; the source did this by letting a shot's cues run on over the shots that followed it. It takes only the footage fields above.

```json
{ "type": "clip", "image": "film", "from": 2, "to": 9,
  "narration": "You draw the new road. The tool sizes the culvert, prices the work and shows the build in sequence.",
  "cuts": [ { "image": "app", "from": 3, "to": 9, "cue": "prices the work" },
            { "image": "film", "from": 8, "to": 14, "kb": 1.08, "cue": "shows the build" } ] }
```

## lower_third

**When to use it:** footage with a caption box that names what the viewer sees. A caption is a headline plus a short
explanation, not a transcript. There are three styles.

- **`film` (default):** the construction film caption, as in the "SOLVING" overlay.
  - Position: left 24, bottom 64, at scale 1.5 (1080/720), so the box is up to 1080 px wide.
  - Box: a teal kicker tab, a navy body and a 5 px `#3fc1dc` left bar.
  - Text: a 19 px bold title, a 13 px sub and a 14 px `#9fe3f2` meta line.
- **`app`:** the app's own caption.
  - Position: left 24, bottom 26, at 1x.
  - Box: the same, with a 13.5 px sub.
- **`tour`:** the live-tour caption.
  - Position: centred, bottom 64, up to 1100 px wide.
  - Box: a 6 px amber bar and no kicker.
  - Text: a 600 22 px title and a 16 px small line.

Each box enters with the app's `capIn` (0.45 s ease, rising 10 px; the tour caption fades in over 0.4 s). It holds until the next
box appears, until its `until` cue, or to the end of the scene.

| field | type | meaning | cue rules |
|---|---|---|---|
| footage fields | | see above | `cuts[].cue` |
| `style` | `film` \| `app` \| `tour` | Caption style. | — |
| `scale` | number | Overlay scale (film 1.5, app and tour 1). | — |
| `items` | array of `{kicker, title, sub, meta, cue, until}` | The boxes, one after another. | Each item takes a `cue`; `until` ends it early. |
| `kicker`, `title`, `sub`, `meta`, `cue` | | A single box given at scene level, used when `items` is absent. | `cue` |
| `chapterCard` | caption or array | Optional top-left chapter card(s) on the same shot. | Each takes a `cue`. |

```json
{ "type": "lower_third", "image": "app", "from": 9, "to": 14, "crop": [1240, 698, 300, 56],
  "narration": "The tool tries six culvert sizes. It keeps the smallest box that passes the one in one hundred year flow.",
  "items": [
    { "kicker": "Solving", "title": "Culvert size: Range Road 31 over Fenwick Coulee", "sub": "6 sizes tried; chosen twin box 2.4 m x 1.8 m (indicative, not load-designed)",
      "meta": "The design rules at work: flow, cover, slope, fish passage", "cue": "tries six" },
    { "kicker": "Checks", "title": "Every check passes", "sub": "Cover 1.2 m · headwater 1.6 m · fish passage slope 0.4 %", "cue": "smallest box" } ] }
```

## chapter_card

**When to use it:** construction-film footage with the film's top-left chapter card, which names the phase.

- Kicker examples: THE SITE, MACHINE VISION, TIME-LAPSE, SOLVING, COMPLETE.
- Position: top 18, left 18, scale 1.5, up to 840 px wide.
- Box: a teal `#00708f` tab, a navy body and a 5 px `#3fc1dc` bar.
- Text: a 17 px bold title, a 12.5 px sub and a 14 px meta line (for example "Time-lapse: 1 s = 2 working days").
- Several cards replace one another on their cues, for example one per extracted layer.

| field | type | meaning | cue rules |
|---|---|---|---|
| footage fields | | see above | `cuts[].cue` |
| `items` | array of `{kicker, title, sub, meta, cue, until}` | The cards. | Each item takes a `cue`. |
| `kicker`, `title`, `sub`, `meta`, `cue` | | A single card given at scene level. | `cue` |
| `scale` | number | Default 1.5. | — |

```json
{ "type": "chapter_card", "image": "film", "from": 0, "to": 6,
  "narration": "The film starts with the site. Then the earthworks raise the road bed.",
  "items": [ { "kicker": "The site", "title": "Fenwick Coulee crossing", "sub": "Range Road 31 realignment over a coulee stream", "cue": "starts with" },
             { "kicker": "Time-lapse", "title": "Earthworks", "sub": "Road bed raised to grade on both banks", "meta": "Time-lapse: 1 s = 2 working days", "cue": "the earthworks" } ] }
```

## ledger

**When to use it:** construction playback with the cost ledger lower third.

- Frame: insets 24/24/20 and a height of 118 at scale 1.5, on `rgba(11,42,74,.88)` with a 5 px `#3fc1dc` bar.
- Grid: `1.45fr 1fr 1.25fr 1.2fr`.
- Fitting: column titles shrink from 11 to 9 px and lines to 80 % before an ellipsis; a cut, a chip that does not fit and heads
  past 4 each add a `__kitWarnings` note.
- Columns: IN PROGRESS · COST TO DATE (29 px value, progress bar, band and day line) · COST HEADS (8 px bars, estimate wash
  under actual) · BURN RATE (20 px value, notes, inventory chips).
- Numbers given as `{from, to}` run linearly from the scene start to its end, as the source's ledger ran on the film clock.
  Money shows as `$10.8 M`, `$4.67 M` or `$118 k`.
- Add `chapterCard` for the top-left card that the source showed with it.

| field | type | meaning | cue rules |
|---|---|---|---|
| footage fields | | see above | `cuts[].cue` |
| `chapterCard` | caption or array | Top-left chapter card(s). | Each takes a `cue`. |
| `scale` | number | Default 1.5. | — |
| `ledger.cue` | cue | When the ledger fades and rises in. The default is on from the scene start. | `cue` |
| `ledger.kicker` | string | Column 1 kicker (default "In progress"). | — |
| `ledger.activity` | string | Column 1 title (ellipsized). | — |
| `ledger.progress` | number \| {from,to} | Percent done, shown as "N % done". | runs on the clock |
| `ledger.progressNote` | string | Appended to the percent line. | — |
| `ledger.crew`, `ledger.equipment` | string | Two sub lines (the second dimmed). | — |
| `ledger.cost` | number \| {from,to} | Cost to date in dollars. | runs on the clock |
| `ledger.costTotal` | number | Estimate at completion: fills the bar and gives "N % of $X". | — |
| `ledger.costBand` | string | E.g. "P10–P90 $1.93–3.13 M". | — |
| `ledger.day`, `ledger.clock` | number \| {from,to}, string | "Day N · 09:30". | runs on the clock |
| `ledger.heads` | up to 4 `{name, estimate, value}` | Cost heads. `value` can be a {from,to}. | runs on the clock |
| `ledger.burn` | number \| {from,to} \| string | Burn rate (a number shows as "$57.2 k/day"). | runs on the clock |
| `ledger.burnNotes` | up to 2 strings | Lines under the burn rate. | — |
| `ledger.chips` | up to 4 `{label, value, of}` | Inventory chips "Units **9**/16". | runs on the clock |
| `ledger.labels` | `{cost, heads, burn}` | Column 2 to 4 kickers. | — |

```json
{ "type": "ledger", "image": "film", "from": 4, "to": 12,
  "narration": "The crew places the culvert units one by one. The ledger shows the cost to date as the work continues.",
  "chapterCard": { "kicker": "Time-lapse", "title": "Box culvert units", "sub": "Twin box culvert · 8 units per barrel · time-lapse: 1 s = 3 h" },
  "ledger": { "kicker": "In progress · Structure", "activity": "Box culvert units: 16 picks by mobile crane", "progress": { "from": 12, "to": 88 }, "progressNote": "unit pick 3 of 16",
    "crew": "1 foreman, 3 labourers, 1 operator +1", "equipment": "Mobile crane 60 t, Excavator 30 t",
    "cost": { "from": 860000, "to": 1640000 }, "costTotal": 2410000, "costBand": "P10–P90 $1.93–3.13 M", "day": { "from": 21, "to": 34 }, "clock": "09:30",
    "heads": [ { "name": "Earthworks", "estimate": 860000, "value": 860000 }, { "name": "Culvert units", "estimate": 740000, "value": { "from": 0, "to": 690000 } } ],
    "burn": { "from": 52000, "to": 61000 }, "burnNotes": [ "4 machines on site, $9.6 k/day" ],
    "chips": [ { "label": "Units", "value": { "from": 2, "to": 14 }, "of": 16 } ] } }
```

## cost_bars

**When to use it:** a full-frame breakdown of what something costs, with one row per item.

- Header: an amber kicker at (180, 90) in 26 px, a 58 px headline and a 26 px sub.
- Rows: at y = 300 + 92i (tighter above 6 rows). Each row has a 30 px bold name, a 20 px description, a bar from x 940 and a
  36 px value at the right.
- Fitting: the text column ends 20 px before the bar (x 180..920). The name stays on one line (30 px, down to 24 px). The
  description stays on one line (20 px, down to 18 px), else wraps to the lines the row pitch allows (two at 92 px), then
  shrinks to 16 px. Text that still does not fit ends in an ellipsis and adds a note to `window.__kitWarnings`; so do rows past 8.
- Bars: 30 px high, radius 4, `560·√(value/max)` wide with `scale: "sqrt"` (the default, the source's scale for money, so small
  items stay visible) or `560·value/max` with `scale: "linear"`; at least 6 px. Use `linear` for counts and shares: on the square-root
  scale 8 of 17 draws at 70 % of the bar. Colours `#2fa4d9`, `#f2a900` for `sub` rows or `#5c7a96` for zero.
- Header: the headline shrinks to 44 px and the sub to 20 px before they are cut.
- Motion: each row slides in from -30 px over 0.7 s on its cue, and its bar grows over 1.2 s with `cubic-bezier(.2,.8,.2,1)`
  from 0.3 s after the cue.
- Total: on its cue, a 2 px rule fades in 40 px under the last row (at most at the source's y 862, so a few rows leave no empty
  band above it), then the total line rises 10 px (40 px name, 54 px amber value, 22 px desc), then the 18 px `#8fa5bf` footnote
  fades in 148 px under the rule (under the rows when there is no total).

| field | type | meaning | cue rules |
|---|---|---|---|
| `kicker`, `title`, `sub` | string | Header. | — |
| `rows` | 1..8 `{name, desc, value, label, kind, cue}` | `value` sets the bar; `label` is the shown text (default the number); `kind` is main, sub or zero. | Each row takes a `cue` (the source: one row per sentence). |
| `max` | number | Value that fills 560 px (default the largest). | — |
| `scale` | `sqrt` (default) \| `linear` | Bar scale: `sqrt` for money, `linear` for counts. | — |
| `total` | `{name, label, value, desc, cue}` | Total line. | `cue` (default after the last row). |
| `footnote` | string | Source line at y 1010, 1.3 s after the total. | — |

```json
{ "type": "cost_bars", "kicker": "What one design costs to run", "title": "One crossing, 400 m of road", "sub": "A fresh read of the site and one design, from the call log",
  "narration": "Reading the water courses costs the most, at about one dollar and ten cents. A second check of the wetland edges adds forty cents. The first look costs about one dollar and fifty cents.",
  "rows": [ { "name": "Machine vision: water courses", "desc": "an image model traces each stream on each tile: 16 calls at about 7 cents", "value": 1.1, "label": "$1.10", "cue": "Reading the water courses" },
            { "name": "A second check on wetland edges", "desc": "a second image model on each tile: 4 calls at 10 cents", "value": 0.4, "label": "$0.40", "cue": "A second check" } ],
  "total": { "name": "The first look, all in", "label": "≈ $1.50", "desc": "every later look at the same site: cached, free", "cue": "The first look" } }
```

## layer_stack

**When to use it:** "what powers it". Up to 8 data layers stack up as planes in 3D, bottom first, with a label for each at the
right and an optional closing line.

- Planes: 600x600 with radius 10 and a 2 px inset white edge at .35, viewed at `perspective 1800`, `rotateX(58deg)` and
  `rotateZ(-38deg → -26deg over 40 s)`, at z = 62·i.
- Plane motion: each plane drops from z + 260 and fades to .92 opacity over 0.9 s with `cubic-bezier(.2,.8,.2,1)`.
- Labels: at x 1120, top = 850 - 100i, with an 18 px dot, a 34 px bold name and a 20 px line. Each slides 30 px over 0.7 s,
  0.2 s after its plane.
- Header and close: the amber kicker sits at (1120, 60), and the 42 px closing line at y 975.
- Fitting: labels stay inside x 1120..1840. A name shrinks from 34 to 26 px and a line from 20 to 16 px before an ellipsis. The
  closing line shrinks from 42 to 32 px on one line, then wraps to two lines (36 down to 28 px, starting 20 px higher), and only
  then ends in an ellipsis; any cut adds a `__kitWarnings` note.
- Default timing: the source's rhythm of 1 s, then one layer every 3.3 s, compressed when the narration is shorter.
- Fewer layers: with fewer than 8, the stack and the labels stay centred.

| field | type | meaning | cue rules |
|---|---|---|---|
| `kicker` | string | Amber kicker. | — |
| `layers` | 1..8 `{name, line, color, colors, dot, pattern, angle, width, cue}` | Bottom first. `pattern` is gradient, stripes, grid, dots or bands; `colors` are the pattern colours; `dot` is the label dot colour (default `color`). | Each layer takes a `cue`. |
| `conclusion` | string | Closing line, e.g. "= a site model you can change". | — |
| `conclusionCue` | cue | When it fades in (0.9 s). | default: 2 s after the last layer |

```json
{ "type": "layer_stack", "kicker": "What it reads",
  "narration": "The tool stacks three layers of open data. The bare ground comes first. Then the water courses and the roads.",
  "layers": [ { "name": "Bare ground", "line": "Terrain model at one metre", "color": "#a08a66", "cue": "bare ground" },
              { "name": "Water courses", "line": "Streams, coulees and drainage paths", "pattern": "stripes", "colors": ["#3b6b8f", "#2d566f"], "cue": "water courses" },
              { "name": "Roads and lanes", "line": "Open map roads, lanes and fences", "dot": "#e8e8e8", "pattern": "grid", "colors": ["#2b2f36", "#e8e8e8"], "cue": "the roads" } ],
  "conclusion": "= a site model you can change" }
```

## Notes

- **Themes:** there is one theme, `showcase`, because the source had only this look.
- **Server kit list:** the server reads the kit manifests once, at its first use. A service started before this kit existed
  builds the films under the default theme names. The page still renders this kit; add `?theme=showcase` to its URL, or restart
  the service.
- **Performance:**
  - Layer stack: settled planes are cached per 0.05° of turn, which is 0.4 px at the far corner. Frames take about 20 to 25 ms
    with software canvas, and the other types take under 20 ms.
