# goa-kinetic: screens and walkthroughs (`engine/kits/goa-kinetic-screen.js`)

Three scene types for showing a real application on screenshots or video segments. Schema: `app/schemas/kits/goa-kinetic.screen.json`
(`$defs.screen`, `$defs.walk`, `$defs.walk_chapter`, plus the helper `$defs._spot`). Example: `examples/kits/goa-kinetic/screen.json`.

Shared rules
- **Regions** are `[x, y, w, h]` fractions of the image. You do not have to measure them: anywhere a `region` goes (walk actions,
  `push`, `spotlight`, `zoom`) you can name the on-screen text with `target`, or give pixels with `region_px`. See
  [Pointing at text or pixels](#pointing-at-text-or-pixels-target-region_px).
- **Cues** are exact phrases from the scene's narration (`"word#2"` = the second occurrence) or seconds from the scene start. An item
  without a cue is spread evenly over the narration.
- **Images**: `image` is an asset id. Only a scene's own `image` may be a **video segment** (`assets.<id>.video`); the engine prefetches its
  frames so renders stay frame-exact. Every other asset id a scene names (phone, page, pdf, zoom image) must be a still.
- Field names are camelCase. Unknown fields are rejected by the schema.

## Pointing at text or pixels (`target`, `region_px`)

Measuring every highlight by hand from the screenshot is most of the work in a walkthrough. Instead of `region`, a walk action
(`highlight`, `box`, `click`, `type`, `hover`, `move`, `scroll`, `pdf`), a `push`, a `spotlight` or a `zoom` can give:

| field | type | meaning |
|---|---|---|
| `target` | string | the text on the screen to point at (`"Submit claim"`, or a field's value or placeholder). At build time the service reads the image with OCR (Tesseract) and sets `region` from the text: the box grows to the edges of the button, chip, input field or table row around the text when it finds them, else it is the text plus 10 px left and right and 6 px above and below. |
| `target_index` | integer ≥ 1 | the text is on the screen more than once: use the n-th match in reading order (top to bottom, then left to right). |
| `near` | string | the text is on the screen more than once: use the match closest to this other text (`"target": "Edit", "near": "Trip"`). |
| `pad` | px or `[px_x, px_y]` | a fixed margin around the matched text, in image pixels, instead of snapping to the button. |
| `region_px` | `[x, y, w, h]` | the region in pixels of the capture, as a capture runner records it (`element.getBoundingClientRect()`, Playwright `boundingBox()`). Converted with the image's real size. |
| `capture_scale` | number | `region_px` only: the capture's device scale (`deviceScaleFactor`). A 2× capture of a 1440 × 900 viewport is 2880 × 1800 px; send the CSS px from the page and `"capture_scale": 2`. Default 1. |

Rules
- `region` wins when it is also given. Give one of `region`, `region_px` or `target`.
- **Matching** is not case-sensitive and ignores punctuation (`"Continue to expenses"` = `CONTINUE TO EXPENSES →`). A phrase must be
  consecutive words on one line. Small OCR errors are accepted (similarity ≥ 0.85, every word close); an exact match always wins.
- **Which image.** A walk action is matched on the page the scene shows at that step, worked out in the order the actions are written:
  the scene `image` first, then each `page` action's `image`, then a `click`/`type`'s `then`. A `zoom` uses its own `image` if it has one.
  For a video segment the first frame is read.
- **Not found** (or `target_index` larger than the number of matches): the action keeps no region (a highlight hides the box; a click,
  type or hover is skipped) and the build warns with the scene, the text and the closest texts the OCR read, for example
  `review action 2 (click): target "Submit claims" not found on image "review" (closest: "Submit claim" 0.83, ...)`. A fuzzy match and a
  text that is on screen more than once (without `target_index` or `near`) also warn.
- Every match is listed in `content/targets.json` of the job (scene, text, match, score, region, pixel box), so you can check or copy
  the regions into a spec.
- **What it finds.** On the six Ledgerline captures in `examples/kits/goa-kinetic/assets` the OCR finds 81 of 81 UI labels (buttons,
  tabs, field labels and values, chips, table cells). Compared with the hand-measured regions of `examples/kits/goa-kinetic/workflow.json`:
  buttons IoU 0.94–0.96 (`New claim`, `Continue to expenses`, `Save expense`, `Add mileage`, `Submit claim`), fields and table rows named by
  their value 0.98–1.00 (`Customer meeting`, `$189.00`, `Total to reimburse`). A tab with only an underline gets the padded text box (0.66).
- **What it does not do.** A label is boxed alone: `"target": "Business purpose"` boxes the label, not the field under it (name the
  field's value or placeholder instead). An area with no single text (an upload area, a map, two fields together, a progress step) needs
  `region_px` or `region`. It needs a raster image (PNG, JPG, WebP); it does not read text in SVG, and text in photos or logos may not be
  found. The OCR result is cached per image, so a rebuild does not read the image again.
- Check targets before a build: `python3 pipeline/locate_text.py <image> "<text>"` prints the box and region; `--words` lists every
  line the OCR read.

```json
{ "id": "review", "type": "walk", "image": "review",
  "narration": "Check the totals on the review page. Then select Submit claim. The claim goes to your manager.",
  "actions": [
    { "do": "highlight", "target": "Total to reimburse", "cue": "totals" },
    { "do": "click", "target": "Submit claim", "cue": "Submit claim", "then": "status" },
    { "do": "highlight", "target": "Priya Ramaswamy", "near": "Approver", "pad": [12, 8], "cue": "manager" } ] }
```

`Total to reimburse` becomes the whole total row, `Submit claim` the full-width button, and `Priya Ramaswamy` (also named in "What
happens next") the approver's name in the Trip card. A capture runner that records element boxes can write them straight into the spec:

```js
const r = await page.locator('button:has-text("Submit claim")').boundingBox();   // CSS px
action.region_px = [r.x, r.y, r.width, r.height]; action.capture_scale = 2;      // page.screenshot() with deviceScaleFactor: 2
```

## `screen` — a framed screen with callouts (kit chrome on)

Use it in a briefing or explainer when the point is "this is the real screen, and here is what matters on it": what is live now and what
will come (NOW / WILL / PROPOSED chips), one part named in the narration (push-in or spotlight), a decision recorded (seal), the same
service on a phone, or a column of notes beside the screen with the product's menu strip. It is the story-briefing "real screen"
beat: frame radius 18, 4 px `rgba(255,255,255,.18)` border, shadow `0 30px 80px rgba(0,0,0,.45)`, cover fit, enter scale .82 → 1 over
.5 s power3.out, then a push-in (power2.inOut, transform-origin x% y%) or a linear drift 1 → 1.06. Headline Archivo 800 76 px (72 with
notes) at x 120 (100), line-mask reveal. With notes or a menu the frame is x 100, 1090 wide; with a phone, 1160 wide; otherwise centred.
In `goa-light` the navy ground maps to light; chips, the zoom panel label and the phone keep their navy look.

| field | type | meaning | cue rules |
|---|---|---|---|
| `image` | asset id | screenshot or video segment in the frame (required) | |
| `headline` | string | title above the frame; long text steps 76 → 52 px, then wraps to 2 lines at 56 | `headlineCue`, default scene start + .15 s |
| `eyebrow` | string | optional mono eyebrow above the headline | enters at scene start |
| `ground` | navy \| sky \| light \| white \| black | ground (default navy) | |
| `label` | string | kit scene label, bottom right | |
| `screenLabel` | string | mono 28 label on `rgba(0,44,78,.88)` at the frame's bottom-left | with the frame |
| `frame` | `"wide"` \| `{x,y,w,h}` | override the frame box | |
| `anchor` | top \| center | which part of a cropped image stays (default top) | |
| `push` | object or array | `{cue, to, x, y}` or `{cue, region}` (or `target` / `region_px` for `region`); `to: 1` pulls back out; `dur` (default 2.0 s, 0.8 s back out) | each move starts on its `cue` |
| `drift` | boolean | `false` stops the 1 → 1.06 drift when there is no push | |
| `chips[]` | `{text, tag, cue}` or string | overlay chips 32/700 white on `rgba(0,44,78,.94)`, 3 px sky border, radius 12, at frame x + 40, y + 80, 100 px pitch (tighter for many) | each slides x −60 → 0 over .35 s at its cue − .1 s |
| `chips[].tag` / `notes[].tag` | now \| will \| proposed \| decided \| checking | status tag: NOW solid, WILL and PROPOSED dashed, DECIDED outline, CHECKING amber "BEING CHECKED" | with its chip / note |
| `spotlight` | `{region, cue, until}` or array (`target` / `region_px` for `region`) | 5 px sky box, radius 10, everything else dimmed `rgba(0,20,40,.35)`; follows the push | fades in .3 s at `cue`, out at `until` |
| `seal` | `{text, cue, x, y}` or string | 330 px stamp, 8 px accent ring, 44/900 caps text, −10°; default centre (1605, 725), or the frame's bottom-right with notes or a phone | scale 2.2 → 1 over .45 s power4.out at `cue` |
| `phone` | `{image, cue, scrollCue, scroll, scrollDur, x, y}` | phone frame 340 × 736 at (1330, 160) (300 × 650 over the frame when notes are shown), 10 px `#0b1b2b` border, radius 34 | rises 120 px over .5 s at `cue`; content scrolls top → bottom over `scrollDur` (6 s) from `scrollCue` (default cue + .8 s) |
| `notes[]` | `{key, value, tag, cue}` | column at x 1250, 590 wide; key 38/800, value 28 soft; 150 px pitch | each rises on its cue |
| `notesGap` | number | note pitch (default 150) | |
| `menu` | `{items, active, steps, y}` | menu strip of mono 24 chips above the notes, active one filled with the accent | `steps[{active, cue}]` move the active item |
| `zoom` | `{region, cue, until, image, headline, label, wipe}` | zoom cut-in: a new beat (ground wipes in .3 s) with the region fitted into 1720 × 640 at y 250 (570 with a label), radius 14, slow 1 → 1.04 | wipes in at `cue` (default 60% of the scene), fades .3 s before `until` |

Limits: the notes column never overflows. It starts 50 px under the `menu` strip (at y 400 or lower), so a menu that wraps to two rows
leaves room for about 3 notes at the 150 px pitch instead of 4; keep the menu to one row (short items) when you need 4 notes. Keys step down to 30 px and values to one line, and notes that still do not fit are dropped,
so keep to 3 or 4 notes. Chips tighten their pitch below 100 px for more than 5. Text is never invented: missing fields simply leave their part out.

```json
{ "id": "phone", "type": "screen", "image": "home", "label": "Follow it anywhere",
  "headline": "Rowan follows the grant on a phone",
  "narration": "Today, Rowan can apply online and save a draft. Rowan can also track the grant on a phone. Later, the grant will pay in two parts, and a message button is proposed.",
  "push": { "cue": "track", "region": [0.1745, 0.3495, 0.651, 0.1662], "dur": 2.0 },
  "chips": [ { "text": "Apply online", "tag": "now", "cue": "apply" },
             { "text": "Pay in two parts", "tag": "will", "cue": "two" },
             { "text": "Message the officer", "tag": "proposed", "cue": "message" } ],
  "phone": { "image": "phone", "cue": "track", "scrollCue": "phone" },
  "seal": { "text": "Record of decision", "cue": "draft" } }
```

## `walk` — the live walkthrough look, made from frames (no kit chrome)

Use it for training and walkthrough videos that show a person using the system step by step: the full frame is the application, a
teal box follows what the voice names, the cursor glides and clicks, fields fill by visible typing, a tall page scrolls, the signed-in
role changes, and a generated PDF is shown over the screen. It re-creates the screen-recorder walkthrough overlay,
with its CSS px multiplied by 1.25 for 1080p. Highlight box: 3 px `#0081A2`, radius 10, 6 px halo `rgba(0,129,162,.18)`, 6 px outside the
target (the target is first clipped to the visible capture; the box keeps its full outset where the frame has room and is held inside
the frame only by its halo, so it never looks cut off), fades in .3 s and jumps between targets. Cursor: the recorder's 26 px arrow
(fill `#111`, white 1.6 stroke, drop shadow), gliding with `cubic-bezier(.22,.61,.36,1)`: 650 ms to a click at (x + min(w/2,160), centre),
800 ms to a highlight at (x + min(w/2,220), y + min(h/2,60)). **Cursor moves lead their cue**: the glide (and any auto scroll before it)
starts early enough that the cursor lands, the click ripples and the highlight box is fully shown on the cue word. A move never starts
before the previous action has finished, so cues closer together than a glide land late, in order.

**Fit.** By default (`fit: "auto"`) a screen-shaped capture (height / width ≤ 0.8: 16:9, 16:10 such as 1440 × 900, 3:2, 4:3, or wider) is
shown whole, centred and letterboxed on `#0D2B4F` (a 1440 × 900 capture becomes 1728 × 1080 with 96 px side bars), so the app header
and footer always stay in view; a tall full-page capture fills the frame width and scrolls. `fit: "width"` restores width fill for any
capture (taller than 16:9 scrolls, wider is cropped at the sides); `fit: "contain"` forces the whole capture. The persona bar spans the
capture, not the side bars.

**Classification pill.** Web apps keep the account menu top right, so walk scenes put the pill **bottom right** unless the scene sets
`marking_pos` or the spec sets a top-level `marking_pos`.

**Burned captions.** With `"captions": true` the narration captions sit in the band y 786–926; a `caption` action pill then moves above
that band (its bottom at y 766) instead of its usual place at the bottom of the frame, so the two never overlap. Highlights low on the
screen can still sit under the burned captions: with captions on, prefer targets in the upper three quarters or keep `captions` off and
rely on the VTT/SRT files. Ripple: 44 px ring, 3 px teal, .9 → 0 and scale .3 → 1.5 over .55 s ease-out.
Consecutive `walk` scenes cut (the cursor carries over); they fade .45 s into and out of `walk_chapter` cards. The scene looks the same in both themes.

| field | type | meaning | cue rules |
|---|---|---|---|
| `image` | asset id | full-frame screenshot or video segment (required); shown as `fit` says | |
| `fit` | `auto` \| `contain` \| `width` | `auto` (default): whole capture letterboxed when height / width ≤ 0.8, else width fill with scrolling; `contain`: always whole; `width`: fill the width (the old behaviour) | |
| `marking_pos` | `top-right` \| `top-left` \| `bottom-right` \| `bottom-left` | classification pill corner on this scene (walk default `bottom-right`) | |
| `actions[]` | objects | the steps; run in time order; every `region` below can be `target` (on-screen text) or `region_px` instead; an action never starts before the previous glide or scroll finishes | each action's `cue` |
| `do: "highlight"` | `region`, `cursor`, `dur` | box the region (auto-scrolls it into view first: centre, or top − 90 px for a target taller than 70% of the screen, 750 ms), cursor glides 800 ms | cursor lands and box is fully shown on the cue (scroll and glide start before it) |
| `do: "clear"` | | hide the box | |
| `do: "click"` | `region`, `then`, `box` | glide 650 ms, ripple on arrival; the target is boxed in teal unless `box: false`; `then` = asset id of the page the click opens (held cut .3 s after the ripple) | the ripple lands on the cue |
| `do: "type"` | `region`, `text`, `perKey`, `size`, `then` | click into the field, then type 38 ms per key, with a caret; tall regions wrap the text from the top; `then` opens .3 s after the last key | ripple on the cue; typing starts .15 s after it |
| `do: "hover"` | `region` | glide only | |
| `do: "scroll"` | `y` or `region`, `dur` | smooth scroll to `y` (view top as a fraction of image height) or to centre a region; .75 s | at the cue |
| `do: "page"` | `image` | hard cut to another screenshot (scroll resets, box hides) | at the cue, but never before the previous action (a glide, scroll or the typing of a `type`) has finished |
| `do: "caption"` | `text` | caption pill, bottom 55 (above the burned-caption band when `captions` is on): `rgba(13,43,79,.92)`, Inter 500 37.5 px, radius 17.5, max 3 lines; empty text hides it | fades .3 s at the cue (not delayed by other actions) |
| `do: "persona"` | `name`, `role`, `label`, `y` | the `#FFF1CE` "Acting as" bar with a select (92 px at `y`, default 0); the first one shows the bar, later ones click the select and swap the name | at the cue; a switch lands after the click |
| `do: "pdf"` | `image`, `label`, `region` | PDF panel: scrim `rgba(13,43,79,.78)`, the page on white in 80vw × 94vh, shadow, mono 27.5 caps label; with `region` the cursor clicks the link first; `image: null` hides it | fades .35 s |
| `cursor` | boolean | `false` hides the cursor | |
| `cursorFrom` | `[x, y]` | start point in frame fractions (default: the previous walk scene's last point, else centre) | |
| `autoScroll` | boolean | `false` stops highlights from scrolling targets into view | |

```json
{ "id": "assess", "type": "walk", "image": "queue", "hold": 3.0,
  "narration": "Now act as Kai Lindqvist, an assessor. The review queue lists every application that waits for a person. Kai opens the application from Rowan and checks the evidence. Then switch to Lena Marchetti, the decision officer. Lena approves the grant, and the system writes the decision letter.",
  "actions": [
    { "do": "persona", "name": "Kai Lindqvist", "role": "Assessor", "y": 12, "cue": "Kai" },
    { "do": "highlight", "region": [0.1745, 0.3109, 0.651, 0.2036], "cue": "review queue" },
    { "do": "highlight", "region": [0.1745, 0.5288, 0.651, 0.1403], "cue": "evidence" },
    { "do": "persona", "name": "Lena Marchetti", "role": "Decision officer", "y": 12, "cue": "switch" },
    { "do": "pdf", "image": "letter", "region": [0.3704, 0.8746, 0.1603, 0.0123], "label": "Decision letter, generated PDF (synthetic)", "cue": "writes" } ] }
```

## `walk_chapter` — the chapter / intro card

Use it to open a walkthrough (narrated: the card stays up through the intro narration) and between its chapters (silent: set
`"duration": 2.8`, the recorder's card window). Background `#0D2B4F`; left padding 200; kicker IBM Plex Mono 27.5 px, .12em, caps,
`#8FD3E6`; title Inter 800 105 px (84 CSS px), line height 1.05, −.02em, max 1520 wide (shrinks for more than 3 lines); subtitle Inter
38 CSS px `#CFE6F0`, 37.5 px below; the block is centred vertically. A 3.75 px rule 237.5 px above centre runs x 200–1720 with
`linear-gradient(90deg,#0081A2,#8FD3E6 40%,transparent 40%)` at 200% size, sliding on a 6 s ease-in-out alternate loop. Kicker, title
and subtitle rise 27.5 px with fades of .8 / .9 / 1.0 s, delayed 0 / .15 / .3 s. As the first scene, frame 0 shows the finished card.

| field | type | meaning | cue rules |
|---|---|---|---|
| `title` | string | chapter title (required) | staggered rise from the scene start (no cue) |
| `kicker` | string | mono kicker; default the spec `title` (the recorder's script-name fallback) | |
| `subtitle` | string | optional line under the title, up to 3 lines | |
| `duration` | number | silent card length (use 2.8) | |
| `narration` | string | makes it an intro card that stays through the narration | |

```json
{ "id": "chapter-2", "type": "walk_chapter", "duration": 2.8,
  "kicker": "Shoreline grants walkthrough", "title": "Assessing and deciding" }
```
