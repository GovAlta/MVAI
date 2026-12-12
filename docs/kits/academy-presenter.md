# Academy presenter lessons (`academy-presenter`)

Instructor-led Alberta AI Academy lessons taught by the AI presenters **Verity** (left of the frame) and **Tristan** (right): a
lip-synced presenter on one side, glass-panel motion graphics on the other, cued to the spoken words; full-frame clips and diagrams with
the presenter's voice over; a soft dissolve at every cut between presenter clips and a fade when the speaker changes. 1080p, 60 fps.

This is MVAI's second track: its own renderer (HyperFrames, HTML and GSAP, `presenter/`), not the deck engine. The glass design system
(`presenter/academy/kit.css`) is fixed: scenes are built from the components below and are never restyled.

## Start here

1. **Write the spec** (below): the narration as `paragraphs`, who says each one, where the presenter is on screen (`presenter_on`), and
   the `scenes`. `check_walkthrough {spec}` checks it (schema, times, cue words) and estimates the length and the cost.
2. **Create** with `create_walkthrough {spec, images[]}` (images: the clips and stills the scenes name, by file name). MVAI voices the
   narration, times every word, cuts the lip-sync pieces, estimates the cost, builds the graphics on still presenter tracks and checks
   them. Nothing is paid to Higgsfield yet. Poll `get_video` until `phase` is `awaiting_approval`.
3. **Stop for the owner.** Send them `presenter.narration_url` and `presenter.plan` (pieces, `estimate_usd`, `estimate_with_rerolls_usd`).
   The lip-sync is made from that exact audio, so the narration is approved first, and the owner sets the budget.
4. **Approve** with `approve_presenter {job_id, narration_approved: true, budget_usd}`. MVAI generates every piece, gates every take
   (framing, audio match, lip-sync, lighting), re-rolls up to four takes, re-frames and tone-matches each clip, stitches one presenter
   track per side, renders the film and validates it. `get_video` shows `presenter.progress`; the film is the job's `glass` render.
   A piece whose four takes all failed a gate is never passed off as good: it is listed in `presenter.needs_review` (the best take is in
   the film for a person to look at). The run never spends past `budget_usd`; a budget that runs out stops the run and lists `missing`.
5. **Change and re-run**: `update_walkthrough {job_id, spec}`. Paragraphs that did not change are not voiced again and keep their word
   timings, so a change to the panels only keeps every paid clip (`presenter.plan.estimate_to_make_usd` is 0); then
   `approve_presenter {phase: "render"}` re-renders without generating.
6. **Redo one piece**: `approve_presenter {job_id, narration_approved: true, phase: "retake", retake: {pieces: ["w02"], max_new_takes: 4,
   reason: "pose"}, budget_usd}` makes new takes for those pieces only (budget: the lesson's total, including what it has spent). Every
   other piece keeps its take and its payment; the new takes are gated as usual, and the piece's take is chosen among all its passing
   takes, old and new, by how well it meets its neighbours. With `reason: "pose"` a new take that passes keeps the search going while a
   seam still fails; `"gates"` stops at the first pass. `max_new_takes: 0` generates nothing: it judges the takes already made again
   under the lesson's current settings (for example after adding `auto_fix_edge_px` with `update_walkthrough`), at no cost. Piece ids are in `presenter.plan.piece_list` (a lesson with parts: `"part1:w02"`).

**What a run reports.** `presenter.plan` (before approval): `piece_list` (each piece: start, end, length, generated seconds, cost,
its words, whether it still has to be made), `cues` (every word cue: when it fires, the word it lands on and how far before it),
`long_sentences` (sentences still longer than `max_piece_seconds`), `options`. After a run: `presenter.pieces[].take_gates` (every take:
which gates failed and the numbers), `presenter.seams` (every cut between two pieces of one presenter: both poses, the differences and
the result), `presenter.flagged` (pieces passed by review mode or an edge repair, with their numbers and time range).
`higgsfield_balance_usd` is null: the Higgsfield SDK has no balance call, so spend comes from MVAI's own ledger (`spent_usd`).

**Takes, seams and gates** (all optional; the defaults are the behaviour before 2026-11-19):
- `"max_takes": 6`: takes per piece (default 4).
- **Seams.** Every clip starts from the same starter picture and drifts by its end, so two good takes can jump at the cut. Every take's
  pose is measured where the dissolve shows it, after re-framing: face centre and width, eye-line tilt, shoulder line. Among takes that
  passed, a piece gets the one that meets its neighbours best, and every seam is checked: tilt under 5 degrees, size within 5 per cent,
  centre within 30 px at 1080p (`"seam": {"tilt_deg": 4}` changes one). `"seam_check": "retake"` also pays for another take of the
  more-drifted piece when a seam fails (default `"report"`: reported only).
- `"pose_continuity": "previous"`: the first two takes of a piece start from the frame the previous piece shows at the cut, not from
  the starter (later takes, and a presenter's first piece, use the starter). Pieces of one presenter are then made one after another.
- `"gate_mode": "review"`: after the last take, two kinds of near miss go through, flagged for a person: only the frame edge failed with
  at most 60 px in view (`auto_fixed_edge`: scaled up at most 5 per cent about the face, checked again), or only lip-sync confidence
  failed at 2.5 or more (`needs_review_lipsync`). A take whose audio match is under 0.93 never passes: the model voiced the line again.
- `"auto_fix_edge_px": 60`: the edge repair for every take, in either mode (a repair, not a relaxed gate).
- **Piece length.** `"max_piece_seconds": 6` keeps pieces to 6 s and cuts a longer sentence at its longest pause of 0.3 s or more (a
  comma or clause break, never inside a word, so the dissolve falls in silence); `"join_short_sentences": false` makes every sentence
  its own piece. Unset, pieces join sentences up to 7.5 s and never cut one (pieces of 6 s and over fail more than half the time).

**French lessons**: `"language": "fr"` makes a French lesson with the French presenters **Marie-Pierre** (left, a Québec French voice
made for the Academy) and **Michel** (right, Québec French), each with Levels 1 to 3. `presenter` and every paragraph's presenter must be
one of them (a French presenter in an English lesson, or the other way round, is refused). Write the chips, headlines, cards and `badge`
in French. The narration is timed with the multilingual Whisper model; cue words may be written with or without accents ("5:étape").
**Levels**: `"level": 2` (1 to 4, default 1) gives each presenter the look of that Academy level: the same person in other clothes
(Verity also a slightly different hairstyle; Tristan from Level 2 on sits facing the camera), so the lessons of a level match one
another and the presenters stay recognizable across levels. Level 1: Verity grey denim jacket, Tristan grey shirt. Level 2: Verity
oatmeal sweater, curls in a bun; Tristan light-blue shirt. Level 3: Verity navy blazer, half-up curls; Tristan black shirt.
Level 4: Verity forest-green sweater, shoulder-length curls; Tristan sage-green shirt. Keep one level for a whole lesson: a piece made
for one level does not match another.
**Voices**: each paragraph is spoken by its presenter's official voice (Verity, Tristan) with fixed settings. `presenter` names who
speaks first (default Verity); `{"presenter": "tristan", "text": "..."}` changes speaker, and a paragraph that names nobody is spoken
by the last speaker. A lesson can be one presenter, or both.
**Cost**: about $0.13 per generated second; a piece is generated at its length plus 1.7 s (5 s at least), and re-rolls add about a
quarter. The reference lesson: 170 s of presenter on screen, 46 takes, $46.
**Classification**: Academy content is always Unclassified. Lip-sync sends the narration audio and the presenter's image to Higgsfield,
outside Canada; the owner approved Higgsfield for Unclassified Academy content under the AI Usage Policy (2026-11-16).

## The spec

```json
{"kit": "academy-presenter", "title": "Verify, then trust · Alberta AI Academy", "presenter": "verity", "gap": 1.0,
 "paragraphs": ["Hi, I'm Verity ...", {"presenter": "tristan", "text": "And I'm Tristan ..."}],
 "presenter_on": "always",
 "scenes": [{"type": "panel", "id": "intro", "from": 0.2, "to": "P2-0.1", "chip": "Your instructors", "title": "Hi, I'm *Verity*", "at": "1:Verity-0.3",
   "blocks": [{"type": "text-card", "top": 230, "height": 150, "big": "Alberta AI Academy", "small": "joined today by a new instructor", "cue": "1:joined-0.2"}]}]}
```

**Times.** Every `from`, `to`, `at` and `cue` is a time: seconds, or terms joined by `+` and `-`:
- `P3`: paragraph 3 starts (`P4` is where paragraph 3 ends; the last paragraph ends at `END`).
- `5:handful`: paragraph 5 says the word starting "handful"; `5:every#2` is the second time it says "every".
- `END`: the narration ends. `DUR`: the film ends (the narration plus `end_hold`).
- numbers: `"5:handful-0.35"`, `"P3+0.3"`.

Cue the word as written in the paragraph. Elements come in on their cue, so cue a little before the word (`-0.2`) for the element to land
as it is said. A cue for a word that is not said stops the build and names the words that were heard.

**Rules of the look** (the approved design; the components keep them for you):
- One idea per panel; every element arrives on the word that names it. Elements ease in over 0.7 s with no bounce and no blur.
- A panel scene ends 0.1 s before the next paragraph (`"to": "P3-0.1"`), and the next starts at that paragraph (`"from": "P3"`).
- The headline is short: 2 to 6 words, the key word in `*accent*`. Chips are mono labels: "Stage 2 · The character".
- Panel blocks stack top to bottom: y in px from the panel's top (0 to 860). The chip and headline take 0-200, so the first block starts
  at about 214-240; leave 20-30 px between blocks.
- `presenter_on` gaps are where full-frame scenes go (`clip`, `shot`, diagrams). A cover plate hides the presenter in each gap, so
  slide changes never flash the presenter.

## `panel`

The glass panel beside the presenter, 900 × 860 px. When Tristan (right) speaks it moves to the left. Fields: `chip`, `title` (with
`*accent*`), `at` (when the chip and headline come in), `blocks` (top to bottom), optional `media` (a clip inside a `window` block).

```json
{"type": "panel", "id": "s4", "from": "P4", "to": "P5-0.1", "chip": "Stage 1 · The song", "title": "*Suno*, a music creator", "at": "4:Suno-0.3",
 "blocks": [{"type": "flow", "top": 232, "items": [{"text": "Lyrics, with Claude", "cue": "4:lyrics", "arrow_cue": "4:lyrics#2"}, {"text": "Suno", "dark": true, "cue": "4:into+0.2"}]},
            {"type": "quote-card", "top": 330, "height": 150, "text": "“Don’t tell me slow down...”", "cue": "4:lyrics+0.7"}]}
```

### `text-card`
A glass card: `big` (one bold line) and `small` (a line under it). `top`, `height` (150 for two lines), `cue`.

### `quote-card`
A quotation in Outfit italic: lyrics, a line someone said. `text`, `top`, `height`, `cue`.

### `request-card`
A written request or prompt with a mono `label` ("Request"). `text`, `top`, `height` (170), `cue`.

### `reveal-card`
A line whose words appear one at a time: `text`, `cue` (the card), `words_cue` (the first word), `step` (seconds between words, 0.22).

### `count-card`
One big number counting up (1 s, tabular digits), its `label`, and a bar that fills. `to`, `format`, `cue` (the card; about 0.6 s
before the number is said), `count_cue` (when it counts), `bar` (default true), `top`, `height` (300).

### `tiles`
Two (`duo`, 438 px each), three (`trio`) or four (`row4`) tiles: a mono label `k` and a bold value `v`, optionally over an `image`
(`square: true` for taller photos). Each tile has its own `cue`.

### `pills`
A row of rounded labels that wrap: names, tags, choices. Each `{text, cue}`; `dark: true` marks the one that matters.

### `flow`
Two to four pills joined by arrows, left to right: inputs into a tool, a short pipeline. Each item has `cue`, and all but the last an
`arrow_cue`. Keep each pill to about three words (the row is 900 px).

### `steps`
Numbered rows in a column (a procedure, a loop written out): `{text, cue}`; the last row is dark.

### `photo-grid`
Four tall photos side by side, arriving one after another from `cue` (`step` 0.25 s).

### `track-tiles`
Three audio takes: a name, a length and a moving waveform each; `rings` mark the ones kept (`{index, cue}`).

### `window`
An app window frame (`top`, `height`); the clip in it is the panel's `media` field `{video, from, to}`.

### `key-row`
A secret shown as dots (an API key) with what it is: `label`, `text`, `cue`, `dots_cue`, `text_cue`.

### `terminal`
A dark terminal window listing files as they are added: `title`, `files [{text, cue}]`, `cue`.

### `drift`
Words against lips: one long bar drifting apart (`long`), then short segments that stay together (`short`), and a count (`count`).

### `stats`
Up to six stat tiles counting up (`{label, to, format, cue}`); from the fourth on they are wider.

### `sheet`
A contact sheet or long image that scrolls slowly: `image`, `cue`, `scroll` (px, negative), `scroll_duration`.

### `tray`
A row of images that slides slowly sideways under a panel: `images`, `top`, `cue`, `duration`.

### `end-card`
The closing card: `label` ("Alberta AI Academy"), `title`, `small`, `cue`. Use it in the last scene, `"to": "DUR+0.5"`.

## `clip`

A full-frame video clip, in a `presenter_on` gap, with a caption chip (`caption`) top left, optional `overlays` (`tile`, `pill`, `row`
of tiles, `meter`) placed with `left` and `top` or `bottom` in px, and an optional `before_after` pair of labels.

```json
{"type": "clip", "id": "s2", "from": "P2", "to": "P3", "video": "m_pop.mp4", "caption": "The video you just saw",
 "overlays": [{"type": "row", "left": 80, "bottom": 110, "items": [{"k": "No", "v": "camera crew", "cue": "2:camera-0.1"}, {"k": "One", "v": "person", "cue": "2:person-0.1"}]}]}
```

## `shot`

A full-frame still that pushes in slowly, with a caption chip and a `banner` line: plain words, then teal words
(`{"text": "Pictures are cheap.", "accent": "Video is not.", "cue": "8:Pictures-0.15"}`).

## `stages`

A diagram on its own plate: up to five numbered stages along a line that draws itself; each lights up as it is named
(`stages [{title, label, cue}]`, `line_cue`).

## `fanout`

A diagram: three reference photos on the left, lines fanning out to up to eight frames made from them, a pill and a label.

## `lanes`

A diagram: one audio lane splits into two, words drop in, a beat grid draws, a tempo counts up, and frames land on the cuts.

## `storyboard`

A diagram: a contact sheet revealed by a wipe, with a row of up to three pills.

## `loop`

A diagram: a ring that draws itself through four steps, then a dot that orbits it, with the idea in the middle.
