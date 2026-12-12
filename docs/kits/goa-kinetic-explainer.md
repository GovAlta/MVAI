# goa-kinetic · explainer scenes (how, ai, integrations, try)

File: `engine/kits/goa-kinetic-explainer.js` (loaded by `goa-kinetic.js`). Schema: `app/schemas/kits/goa-kinetic.explainer.json`.
Example: `examples/kits/goa-kinetic/explainer.json` (fictional program, every type used).

These are the calm, device-led explainer formats of the Government of Alberta prototype explainers. They follow the fixed order
problem → who → **how** → **ai** (optional) → **integrations** → **try**; `problem` and `who` live in the base kit. Every value is the
original's: Archivo 800 headlines at 104 px (84 px in `how`), IBM Plex Mono caps eyebrows, the content box x 120–1800 / y 150–900,
opaque grounds that wipe in (0.3 s power3.inOut), no crossfades, no dot grid. Both themes render from one script: `goa-light`
swaps navy and light grounds.

**Cue rules (all types).** A cue is an exact phrase from that scene's narration (`"word#2"` = second occurrence) or a number of
seconds from the scene start. An element without a cue is placed at `T0 + pad + span·(i+.5)/n` across the voice, as in the original
(pad 0.4 for steps, 0.8 for ai, 1.6 for integrations, 1.0 for try). Fields are camelCase.

**Burned captions (`"captions": true`).** The pill captions sit in the band y 786–926 (x 340–1580). With them on, nothing of these
scenes goes below y 772: the `how` window frame moves up to 44 px under the heading (y ≤ 420) and ends at 772, the `ai` assurance card
ends at 772, the `integrations` hub shrinks to end at 772 (rows scale down when a slot is under 80 px, with a warning below 80 %), and
the `try` gaps tighten. Anything that still cannot clear the band is listed in the build warnings.

**Empty frames early in a scene.** Elements appear on their cues, so a late cue leaves part of the frame empty until it is spoken
(`problem` until `statementCue`, `ai` until `assuranceCue`). Put the cue phrase in the first or second sentence of the narration, or
give a number of seconds (e.g. `"assuranceCue": 3`), when the scene would otherwise sit half empty for more than ~4 s.

Shared scene fields: `narration`, `label` (bottom-right mono label), `ground`, `wipe`, `grid` (true draws the dot grid), `hold`
(extra seconds after the voice; use 2 on `try`), `band` (false hides the NARRATION band on that scene).

## problem
The opening scene: the program name and what is wrong today.
| Field | Meaning |
|---|---|
| `eyebrow` | small text above the headline (default `kit_options.ministry`) |
| `headline`, `headlineCue` | the program or system name, up to 2 lines |
| `statement`, `statementCue` | one sentence: how the work is done today |
| `pains` | **at most 3** `{text, cue}`: the problems, each shown when the voice says its cue (more than 3 are not shown) |
Give 3 pains when the brief supports 3; 2 is fine but leaves the scene sparse. Do not invent a pain the brief does not state.

## who
The roles the system serves: a headline and one card per role (3 px soft border, radius 22, 56 px person icon, name 46/700 fitted
down to 30 px, "does" 36 px soft). Cards share the width equally (gap 36) and rise 30 px over .45 s on their cues. Default ground light.

| Field | Meaning | Cue rules |
|---|---|---|
| `headline`, `headlineCue` | headline, up to 2 lines (default "The roles this prototype supports") | default scene start + 0.3 s |
| `roles[]` | **1 to 5** cards `{name, does, cue}`: the role name and one sentence on what that role does in the system (more than 5 are not shown) | each card on its cue; uncued cards spread over the voice |
Keep `does` to one short sentence: 5 cards leave about 300 px of text width each.

## how

Use it to show how the system works, one beat per step (3–5 steps read best, up to 8). Each step gets its own opaque ground
(alternating light and navy unless `ground` is set), a step rail at (440, 100) that marks the current step, an 84 px heading and a
window frame at x 120–1800, y 420–900 with the 64 px navy title bar and one synthetic **device**. Step 1 arrives with the scene's
wipe; every later step wipes in on its cue (left, bottom, right, top in turn). The frame enters with scale .94 → 1 and drifts to
1.03 until the next step.

| field | type | meaning | cue rules |
|---|---|---|---|
| `steps[]` | array | the steps | — |
| `steps[].label` | string | rail label, one word, up to 14 characters (10 or fewer reads best) | — |
| `steps[].heading` | string | 84 px heading, up to 2 lines (fitted down to 60 px) | reveals at step start + 0.15 s |
| `steps[].caption` | string | optional 36 px soft line under the heading | step start + 0.5 s |
| `steps[].cue` | cue | when the step wipes in and becomes current on the rail | exact phrase or seconds; uncued steps spread over the voice |
| `steps[].ground`, `steps[].wipe` | enum | override the alternating ground / wipe direction | — |
| `steps[].device` | enum | `form` `queue` `document` `list` `meter` `chart` `voice` `search` `timeline` `card` (unknown → card) | device starts at step start + 0.5 s |
| `steps[].screen` | string | text in the navy title bar (fallback: scene `system`, `kit_options.name`, label) | — |
| `steps[].title` | string | device header, mono 24 soft | — |
| `steps[].items` | string[] | rows. form `"Label\|Value"`; queue `"A\|B\|C"`; search `"Result\|Meta"`; voice: the transcript (item 1); others plain text | fixed stagger after the device start (as the original); `list` items may be `{text, cue}` |
| `steps[].values` | number[] | meter and chart values 0..1, one per item (no value → empty track / no bar) | — |
| `steps[].button` | string | form button | after the rows |
| `steps[].columns` | string | queue header `"A\|B\|C"` | — |
| `steps[].query` | string | search query (else items[0] is the query) | types on over 0.8 s |
| `steps[].footer` | string | document footer line (mono 22) | after the lines |
| `steps[].heldBelow`, `heldLabel` | number, string \| false | meter: values below 0.6 get a "held for a person" chip | — |
| `steps[].valueFormat` | `auto` \| `ratio` \| `percent` \| `none` | meter value text. `auto` (default): hidden when the item labels already carry numbers ("1,602 of 1,868 in scope"), so a ratio is never read as a score beside a count; otherwise the two-decimal ratio. `ratio` 0.86, `percent` 86 %, `none` track only | — |

Devices: **form** rows (2 px border, radius 12, mono 22 label column 300 px, 32 px value typed on) and an accent button;
**queue** grid 260 / 1fr / 260, 30 px rows sliding in, row 1 highlighted; **document** 32 px lines wiping on 0.5 s apart; **list**
36 px rows with a 40 px tick drawn on; **meter** label column 420 px (widened up to 760 px for longer labels) / 1fr / 110 / auto with a
16 px track filling over 0.7 s and the value set by `valueFormat`;
**chart** bars 70 % of the column (max 260 px), up to 246 px tall, growing with a 0.12 s stagger; **voice** 56 seeded bars that rise and
relax, transcript wiping on over 1.4 s; **search** query box (3 px accent border, radius 14) and result rows; **timeline** 6 px
line drawn over 1.2 s with 26 px dots at (i+.5)/n; **card** 34 px rows with 2 px rules.

**Device limits.** Rows that do not fit the frame are dropped and text that does not fit its column ends in an ellipsis; every drop and
every cut is listed in the build warnings (`<scene>: step N (label): …`). The counts below are for the frame without captions (body
358 px tall); with burned captions on, a one-line heading gives a little more room and a two-line heading (or a caption) about one row less.

| device | holds (with `title` / without) | text limits |
|---|---|---|
| form | 4 rows / 4; 3 with a `button` | label column 300 px mono 22 caps (~17 characters); value ~1,230 px |
| queue | 3 rows / 4 | first and last column 260 px at 30 px (~16 characters); middle column the rest |
| document | ~5 one-line paragraphs (4 with a `footer`) | lines wrap to the frame width |
| list | 4 one-line items / 5 (two-line items take 102 px) | items wrap to 2 lines |
| meter | 4 rows / 5 | label 420 px (~24 characters), widened to 760 px (~44) when the track keeps 300 px |
| chart | any number of bars | labels cut to the column width |
| search | 3 results / 4 | query one line; result meta at most 45 % of the width |
| timeline | any number of stops | labels wrap to 3 lines within min(300, width / n) |
| card | 4 one-line rows / 5 | rows wrap to 2 lines |
| voice | transcript (item 1) | 2 lines |

## ai

Use it when the system uses artificial intelligence and the safeguards must be stated. Left: points with a sparkle icon. Right
(680 px): an assurance card whose rows fill a track and draw a tick on their cues, and a "held" chip naming who decides. Omit
`assuranceTitle`, `assurance` and `held` to get points across the full width.

| field | type | meaning | cue rules |
|---|---|---|---|
| `headline` | string | 104 px headline, up to 2 lines | `headlineCue`, default scene start + 0.2 s |
| `points[]` | string \| {text, cue} | 40 px points with a 40 px sparkle | each enters on its cue (x −24 → 0, 0.4 s) |
| `assuranceTitle` | string | card header, mono 24 | — |
| `assuranceCue` | cue | when the card rises in | default: next even slot after the points |
| `assurance[]` | string \| {label, cue} \| false | card rows (track + tick) | track fills on the cue; default card time + 0.4 + 0.6·i |
| `held` | string | chip text (mono 22 caps) | `heldCue`; default after the rows |

## integrations

Use it to list the systems the product connects to and their state in the test environment. A dashed source box on the left,
one cubic wire per system, and rows on the right with a status chip.

| field | type | meaning | cue rules |
|---|---|---|---|
| `headline` | string | 104 px headline | `headlineCue`, default + 0.2 s |
| `caption` | string | 34 px soft line under it | `captionCue`, default + 0.7 s |
| `source` | {kind, name} | dashed box: mono kind ("System") and 40 px name (fallback `kit_options.shortName` / `name`); omitted → no box | scales in at + 0.9 s |
| `systems[]` | {name, mode, cue} | up to 6 rows (680 × 74, Archivo 600 32) | wire draws on the cue (0.5 s), row slides in 0.3 s later |
| `systems[].mode` | enum | `live` (accent chip LIVE), `planned` (PLANNED), `later` / `not-needed-for-demo` (LATER), anything else SIMULATED | — |

## try

The close: where to try the system and how to report a problem. Forced to the navy ground (light in the light theme). A second
64 px signature fades in at the top right as the voice ends; the headline wraps short of it so they never collide (a defect of the
original). Give the scene `"hold": 2` for the 2 s end hold.

| field | type | meaning | cue rules |
|---|---|---|---|
| `headline` | string | 104 px headline, up to 2 lines, kept clear of the signature (drawn by the base kit's `R.signature`: white on navy, solid navy mark on light) | `headlineCue`, default + 0.2 s |
| `items[]` | string \| {text, cue} | 42 px things to try, each after a 48 × 6 accent dash | on cue (x −20 → 0, dash grows) |
| `url` | string | mono 30 accent line (caps) | `urlCue` |
| `team` | string | 34 px soft line after a microphone icon (alias `atlas`) | `teamCue` (alias `atlasCue`) |
| `signature2` | boolean | false hides the second signature | — |

## NARRATION band (`kit_options.caption_style: "band"`)

The bottom band of the Budget 2027 slide videos, as an alternative to the pill captions (it switches the burned pill captions off;
VTT/SRT files are still produced). Full width, 3 px `#00B6ED` top border, `#EAF6FE` fill on light grounds and `rgba(0,182,237,.12)` on
navy, padding 22 / 96 / 26, "NARRATION" in Archivo 700 20 caps (.16em), then the text at 25 px (≤ 420 characters; 22 / 20 / 18 px for
longer), max 110ch, 7 lines, minimum height 150. It fades in 0.2 s into each scene over 0.6 s and shows the narration a sentence
group at a time as it is spoken. The scene label moves into the band's top-right corner. Set `"band": false` on a scene to hide it.

## Example scene

```json
{
  "type": "how", "label": "How the system works",
  "steps": [
    { "label": "Apply", "heading": "An application in ten minutes", "cue": "apply", "device": "form",
      "screen": "Applicant portal · synthetic data", "title": "Restoration grant application",
      "items": ["Landowner|Prairie Hollow Farms Ltd.", "Site|NE-14-32-21-W4 · 6.2 ha"], "button": "Submit application" },
    { "label": "Score", "heading": "Scored against the program rules", "cue": "scores", "device": "meter",
      "screen": "Scoring · AI suggestions (example values)", "title": "Suggested · a person decides",
      "items": ["Habitat value · high", "Site access · unclear"], "values": [0.91, 0.48] }
  ],
  "narration": "Here's how the system works. A landowner can apply online in about ten minutes. The system then scores each file against the published program rules, and anything uncertain is held for a person."
}
```

More complete scenes for `ai`, `integrations` and `try` are in `examples/kits/goa-kinetic/explainer.json`.
