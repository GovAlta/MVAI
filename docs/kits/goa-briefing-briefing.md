# goa-briefing: the daily / plan briefing and the screen tour

Kit `goa-briefing` (`engine/kits/goa-briefing.js`, manifest `engine/kits/goa-briefing.json`, schema
`app/schemas/kits/goa-briefing.schema.json`). It re-creates two briefing formats:

- **Family A, the slide briefing.** A 150 px `#0b2a45` header band with the speaker's portrait (104 px circle, 4 px white border),
  name (36/700) and plain job title (22 px `#b9cde0`). The kicker (22/600 caps, `#7fb3e0`) and section (34/700) sit on the right.
  The body has a 60/800 H1 and square-marker bullets (44 px, 18 px markers) that cut in on their cue words. The current bullet is set
  in 600 weight. A source footer sits at y 872 and an 8 px progress bar at y 1072 steps once per scene.
- **Family A2, the screen tour.** One still frame per screen on `#0b2135`: a status chip, WHO and SCREEN fields, and the screenshot
  at 423,111 (1440 × 810). There is also a snake flow diagram.

Nothing moves inside a slide. Every change is a hard cut, and so is every scene change. Burned captions use the briefing's own ASS
look: white Archivo on a solid black box per line, two lines at most. Family A captions are size 44 at the bottom centre. Tour and
flow captions are size 40, centred over the screenshot column. Example: `examples/kits/goa-briefing/briefing.json`.

## Spec-level fields

| field | type | meaning |
|---|---|---|
| `kit` | `"goa-briefing"` | required |
| `theme` | `briefing-light` (default) \| `briefing-dark` | light: the `#f4f6f8` page as recorded. dark: the same slides on the tour's `#0b2135` page, with `#5ec4ce` markers and bar |
| `captions` | boolean | burn captions (white on solid black boxes) and write VTT/SRT |
| `kit_options.speakers` | `{id: {name, role, portrait}}` | speakers by id. `portrait` is an asset id |
| `kit_options.speaker` | id \| name \| object | the default speaker for family A scenes |
| `kit_options.progress` | boolean, default true | the stepping progress bar |
| `kit_options.tour_ground` | `dark` (default) \| `light` | default ground for tour, flow and tour-title scenes |
| `assets` | object | images by id (same definition as the walkthrough schema). Use `upload` for screenshots and portraits |
| `classification`, `marking`, `marking_pos`, `external_processing_ok` | | the service-wide security marking fields (default "Unclassified", drawn as a pill) |
| `subtitle`, `music`, `format`, `meta`, `kicker`, `audience`, `type`, `accent`, `footer`, `progress` | | service-wide fields, accepted by the schema; the kit draws its own chrome, so `accent`, `footer` and the top-level `progress` are ignored (use `kit_options.progress`) |

Every scene can also take `id`, `narration`, `duration` (for silent scenes), `hold`, `chapter` and `transition`. Set
`"transition": "cut"` on every scene. The kit always cuts, and any other value only delays the voice by half a transition.

**Cue rules (all types).** A cue is an exact phrase from the scene's narration (`"phrase#2"` = its second occurrence) or seconds from
the scene start. The deck builder resolves bullet cues: each bullet takes the first match after the previous bullet, at least 0.6 s
after it, 0.12 s ahead of the word. Bullets without a cue are spread across the voice. A bullet that falls within 0.8 s of the voice
start is shown from the first frame (the gr.py rule). Bullets that have not appeared yet still keep their place, so the list never
reflows.

**Security marking.** The platform draws its classification pill at the top right of every frame. While it is shown, the header's
kicker/section block and the flow tags end 24 px to the left of the pill instead of at x 1830. Set `"marking": false` only when the
requester says so.

---

## `title`

The opening card. The default `briefing` variant is the family A title card: full-bleed `#0b2a45`, padding 200/140, a 28/600 caps
kicker in `#7fb3e0`, an 84/800 title (max width 1500) and a 34 px `#cfdeeb` subtitle. Usually silent for 6 s. The `tour` variant is
the A2 title: kicker 600/30 in the accent at y 330, title 800/84, subtitle 400/36 muted. Use it to open a screen tour section.

| field | type | meaning | cue rules |
|---|---|---|---|
| `title` | string, required | the title | none, shown from the first frame |
| `kicker` | string | the small caps line above | none |
| `subtitle` | string | the paragraph below | none |
| `variant` | `briefing` \| `tour` | which title card | none |
| `ground` | `dark` \| `light` | tour variant only | none |

```json
{ "type": "title", "transition": "cut", "duration": 6, "chapter": "Title",
  "kicker": "Prairie Well Grants day-12 briefing",
  "title": "Day 12: the review screens, the payment gap and the next test",
  "subtitle": "What moved, what we tested, what waits on a person, and the next 24 hours. Synthetic data only." }
```

## `bullets`

The main briefing slide: the header band, an H1 and up to nine square-marker bullets that cut in one at a time on their cue words.
Use it for "what moved", "what was tested", "what waits on a person" and "the next 24 hours". Use `mark: "warn"` for a risk (red
`#c8102e`) and `mark: "open"` for an open question or something to verify (amber `#f2a900`). With more than five bullets or more
than 330 characters, the list switches to the dense size: 36 px bullets, 16 px gaps and 15 px markers.

| field | type | meaning | cue rules |
|---|---|---|---|
| `speaker` | id \| name \| `{name, role, portrait}` | header band speaker. Default: `kit_options.speaker`. Without a portrait, the name starts at x 90 | none |
| `kicker` | string | header right, small caps | none |
| `section` | string | header right, 34/700. Wraps to two lines at most | none |
| `title` | string, required | the H1 | none |
| `bullets[]` | `{text, sub?, mark?, cue?}` | the list. Write bullets as objects, not strings | `cue`: the bullet cuts in, becomes the bold current bullet, and the previous bullet returns to 400 weight |
| `bullets[].sub` | string | a grey second line (30 px; 26 px when dense) | appears with its bullet |
| `bullets[].mark` | `warn` \| `open` | marker colour | none |
| `dense` | boolean | forces the dense list on or off | none |
| `source` | string | footer source line (22 px `#7b8794`). Up to four lines | none |
| `position` | string | footer text at the right | none |

```json
{ "type": "bullets", "transition": "cut", "speaker": "mara", "kicker": "Scope", "section": "What moved today",
  "title": "Three changes reached the test site",
  "narration": "Three changes reached the test site today. The review form now saves a decision. The requests list shows the status of each request. Payment batches are still empty, because no approval has run yet. One question is open. The ministry must choose the grant limit for shared wells.",
  "bullets": [
    { "text": "Review form saves a decision (change 41)", "cue": "review form" },
    { "text": "Requests list shows the status of each request", "cue": "requests list" },
    { "text": "Risk: payment batches stay empty until an approval runs", "mark": "warn", "cue": "payment batches" },
    { "text": "Open: grant limit for shared wells, a ministry decision", "mark": "open", "cue": "one question" } ],
  "source": "Source: release notes R-12, change log entries 38 to 41" }
```

## `picture`

A white card (60,176, 1210 × 684, radius 10, light shadow) holds one screenshot or a diagram. A narrow list sits beside it at x 1300
(H1 36 px, bullets 28 px, markers 14 px). Use it to show what a screen does now, with the points read out beside it. The image is
letterboxed and never cropped, unless you give `crop`. Instead of an image, the card can draw a **step diagram** in the pipeline
style: a dashed trigger box across the top, light blue `#e8f1fa` step boxes with 3 px `#0070c4` borders, four to a row, and an
optional dashed "stop" box and source line.

| field | type | meaning | cue rules |
|---|---|---|---|
| `image` | asset id | the screenshot or diagram image | none, shown from the first frame |
| `crop` | `[x, y, w, h]` | source-pixel crop of the image | none |
| `diagram.trigger` | string \| `{title, note}` | the dashed box at the top | none |
| `diagram.steps[]` | string \| `{label, title, text, dashed}` | step boxes (`label` such as "Step 1" in blue, `title` 29/700, `text` 22 px). `dashed` draws a white dashed box | none (static, as in the original) |
| `diagram.per_row` | integer 1–6, default 4 | boxes per row | none |
| `diagram.foot` | string | the diagram's own source line | none |
| `speaker`, `kicker`, `section`, `title`, `bullets`, `source`, `position` | as in `bullets` | the narrow list and the chrome | bullet `cue` as in `bullets` |

```json
{ "type": "picture", "transition": "cut", "speaker": "mara", "kicker": "Screens", "section": "What the screens show now",
  "image": "list", "title": "Applicants: grant requests",
  "narration": "This is the requests list for an applicant. Each request shows its status, approved, in review or draft. An applicant can start a new application or upload a paper form. The search box filters the list by request number.",
  "bullets": [
    { "text": "The applicant test account sees its own requests", "cue": "requests list" },
    { "text": "Status on each: approved, in review, draft", "cue": "its status" },
    { "text": "New application or paper form upload", "cue": "new application" },
    { "text": "Search filters by request number", "cue": "search box" } ],
  "source": "Source: test run 1207, screen A04 (applicant test account, /requests)" }
```

## `grid`

A labelled grid of screenshots in the card, plus the narrow list. It follows screens.py: 800 px tiles, a 44 px white label band
(SemiBold 28 `#222`), a 2 px `#c8c8c8` outline and 16 px gaps. The sheet is fitted into the card. Use it for an overview of many
screens, or for "what still fails" (error pages side by side). Tiles are top-anchored and cover-cropped to the tile shape, or use
`crop`.

| field | type | meaning | cue rules |
|---|---|---|---|
| `tiles[]`, required | asset id \| `{image, label?, crop?}` | 1 to 12 tiles. `label` defaults to the asset id and is shortened with "…" if too long | none, shown from the first frame |
| `cols` | integer 1–4 | columns. Default: 1–2 tiles in one row, 3–4 tiles in 2 columns, more in 3 | none |
| `speaker`, `kicker`, `section`, `title`, `bullets`, `source`, `position` | as in `bullets` | the narrow list and the chrome | bullet `cue` as in `bullets` |

```json
{ "type": "grid", "transition": "cut", "speaker": "devon", "kicker": "Screens", "section": "What still fails", "title": "What still fails",
  "tiles": [ { "image": "error", "label": "R02 monthly report: error 500" }, { "image": "notfound", "label": "R09 export page: not found" },
             { "image": "empty", "label": "P01 payment batches: empty" }, { "image": "home", "label": "A01 front page: works" } ],
  "narration": "Four screens show where we stand. The monthly report returns error five hundred. The export page is not found.",
  "bullets": [ { "text": "Risk: error 500 on R02", "mark": "warn", "cue": "monthly report" },
               { "text": "Risk: not found on R09", "mark": "warn", "cue": "export page" } ],
  "source": "Source: test run 1207 stills (read by eye)" }
```

## `tour`

One screen of the A2 screen-by-screen tour, as a still frame. The kicker (24/600 accent caps) and title (40/700) sit top left. Under
them are the status chip (340 × 60, radius 12), an optional note, WHO and SCREEN, and up to two small lines at the bottom of the rail.
The screenshot sits on the right at 423,111 (1440 × 810) inside a 2 px `#3c546e` outline. Use it to walk through an app one screen at
a time and say plainly what works and what does not.

| field | type | meaning | cue rules |
|---|---|---|---|
| `title` | string, required | the screen's name (one line, shortened with "…" if too long) | none |
| `kicker` | string | the part of the tour, for example "1. The public site" | none |
| `status` | `works` \| `shows-empty` \| `stub` \| `error` \| `blocked` \| `not-built` | the chip: Works `#208048`, Shows empty `#606a78`, Stub `#6e48a0`, Error `#be2828`, Blocked `#c47800`, Not built `#283446` with a white outline | none |
| `note` | string | 24/600 line under the chip (six lines at most) | none |
| `who` | string | WHO: the persona signed in | none |
| `screen` | string | SCREEN: app and path. Long paths break after `/`, `.` and `-` | none |
| `image` | asset id | the screenshot. Without it, an empty panel is drawn | none |
| `fit` | `cover` (default) \| `contain` | `cover`, as in the reference: the screenshot fills the 16:9 frame, anchored at the top, so a taller capture loses its bottom (a 1440 × 900 16:10 capture loses its bottom 90 px). `contain`: the whole capture, letterboxed in the frame with side bars in the frame colour | none |
| `crop` | `[x, y, w, h]` | source-pixel region shown, then fitted by `fit`. A 16:9 crop of a 16:10 capture fills the frame with nothing lost that matters, e.g. `[0, 60, 1440, 810]` drops 60 px of browser chrome at the top and 30 px at the bottom | none |
| `foot` | string \| string[] (≤ 2) | small muted lines at y 862 (shot id, capture) | none |
| `ground` | `dark` \| `light` | the A2 navy ground (default), or a light version with the family A colours | none |

```json
{ "type": "tour", "transition": "cut", "kicker": "2. Payments", "title": "Payment batches",
  "status": "shows-empty", "note": "Correct until the first approval runs",
  "who": "Payment officer (test account)", "screen": "Staff app  /payments/batches", "image": "empty",
  "foot": ["Shot P01", "Test capture 1207, 17 Oct 2026"],
  "narration": "The payment batches page loads, but it shows no batches. That is correct until the first approval runs." }
```

## `flow`

The A2 snake flow, for a process that has no screen to film. The boxes are 440 × 170, fill `#163a5a` with a 3 px accent outline and
600/32 centred text. There are three boxes to a row, or all in one row when there are four or fewer. Rows snake: every second row runs
right to left. Arrows are 6 px lines with 28 px triangle heads. A down arrow joins the end of one row to the start of the next. With
three or four rows, the row gap closes so the flow stays above the footer, and a short last row keeps the grid so the down arrow lands
on its first box. An optional outlined "Diagram, not a screen" tag and a status chip sit at the top right.

| field | type | meaning | cue rules |
|---|---|---|---|
| `boxes[]`, required | string \| `{text, cue?}` | 1 to 12 steps in order | `cue` is optional. Without cues the whole flow shows from the first frame, as in the original. With a cue, the box (and the arrow into it) cuts in on its word |
| `title` | string | top-left title (40/700) | none |
| `kicker` | string | top-left kicker (24/600 accent caps) | none |
| `diagram_tag` | boolean \| string | outlined tag at the top right. `true` = "Diagram, not a screen" | none |
| `tag` | status value, as in `tour` | a status chip at the top right, above the diagram tag | none |
| `foot` | string | muted source line at y 878 (two lines at most) | none |
| `ground` | `dark` \| `light` | as in `tour` | none |

```json
{ "type": "flow", "transition": "cut", "kicker": "4. The staff work", "title": "Reviewing a request: the flow, as a diagram",
  "diagram_tag": true,
  "boxes": [ "Submitted request in the queue", "Reviewer checks the well test", "Approve, ask for more, or decline",
             "Payment officer builds a batch", "Finance system pays the grant", "Applicant gets a notice" ],
  "foot": "From the program design, section 2. Not filmed: no approved request exists on the test site yet.",
  "narration": "Here is the review flow, as a diagram. A submitted request waits in the queue. A reviewer checks the well test and makes a decision." }
```
