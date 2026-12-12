# goa-kinetic: diagram scene types

`engine/kits/goa-kinetic-diagram.js` adds ten scene types to the `goa-kinetic` kit. They are diagrams that draw on while the narration
names their parts. The motion and the values come from two sources. The GoA film gives the method chain, the dependency fans and
the converge. The story briefings give the peer mesh, the fan-out, the wake flow, the access rings, the two homes, the branch flow,
the architecture block diagram, the database merge and the D7 camera. The schema fragment is `app/schemas/kits/goa-kinetic.diagram.json`.
The example spec that uses every type is `examples/kits/goa-kinetic/diagram.json`.

## Rules shared by every type

* **Cues.** Any field named `cue` or `…Cue` is either an exact phrase from the scene's narration (`"word#2"` means the second time the word
  is said) or a number of seconds from the scene start. An element without a cue falls back to a default time. Nodes and steps are spread
  evenly over the spoken part. Edges draw just after both of their ends appear. The defaults are given in each table.
* **Headline fields** (all types). `eyebrow` is the mono kicker. `headline` and `headlineAccent` give two parts, and the second one is in the
  accent colour. They reveal on `headlineCue` and `headlineAccentCue`. `headlineStyle` is `"big"` (Archivo 900, uppercase, −.03 em, line
  height .92, the explainer-film headline) or `"head"` (800, sentence case, −.02 em, the story-briefing headline). `headlineSize`, `headlineAlign`
  (`left`/`center`) and `headlineInline` (big style only: the accent words run on in the same line and rise one by one) are optional. When a spec
  sets `headlineInline: true`, the headline is also kept on one line: it shrinks to 72 % of its size (not below the type's minimum)
  before it wraps. Each type has its own defaults, listed below. Long headlines shrink and wrap to at most two lines.
* **Fitting and warnings.** Text is fitted by shrinking first, then wrapping at word boundaries. Sibling items (flow nodes, converge
  cards, merge drums and section chips) share one common size, so a set reads evenly. An item that cannot fit even at the smallest
  size (one very long word) does not shrink its siblings. It is hyphen-broken or cut with an ellipsis, and the build adds a line to
  the job warnings (`window.__kitWarnings`, "`<scene id>`: …"). Folded targets ("+N more") are reported the same way.
* **Ground and chrome.** `ground` (`navy` `sky` `light` `white` `black`), `wipe` and `label` (the scene label at the bottom right) are
  handled by the base kit. The `goa-light` theme swaps navy and light, so one script renders in both themes.
* **Tags.** `tag` (the scene tag at the top right) and the `tag` field on a row or a node take a string or `{text, kind, cue}`. The kind
  `now`, `live`, `decided` or `approved` draws a solid tag. `will`, `proposed` or `planned` draws a dashed tag. `being checked`, `open` or
  `wait` draws an amber tag.
* **Camera** (all types). `camera: [{cue, until, nodes: [ids]} | {cue, until, box: [x, y, w]}]`. From `cue` to `until` (by default the next
  shot), the view frames the named parts plus 36 px. The zoom is at most 2.2×, inside the 80,130 1760×790 viewport, and each move takes
  .6 s with power2.inOut. The camera goes back to the full frame when the next shot starts more than .3 s later. Parts that the frame cuts at
  its edge fade out for the shot, and so do the header and the tag. They come back only when the move back out has
  nearly finished (.45 s after `until`, .2 s fade), so nothing ghosts in over the zoomed view. A cut part whose reveal cue falls inside
  the shot (or on `until`) is revealed after the camera is back, never at the clipped edge of the zoom. Node ids are the `id` fields. Each type also has the named parts that
  are listed in its section.
* **Images.** Image fields take an asset id from the spec's `assets` (`{"upload": "x.png", "kind": "illustration"}`).
* **Reserved names.** Do not use `count`, `index`, `title`, `kicker`, `subtitle`, `bullets`, `stats`, `chart`, `compare` or `diagram` as
  scene fields. The builder owns these names. `steps` items must be objects.

---

## flow

Use this type for a sequence of steps that the narrator reads in order. The default `style: "stations"` is the Lab method chain. A centred
196 px uppercase lock-up sits over a row of mono stations: 92 px tall, 4 px soft border, radius 18, gap 110. Each station rises 40 px in
.32 s on its cue. Straight 5 px shafts with open chevrons then draw, .16 s apart, and the chain pushes to 1.03. With `style: "numbered"`
(the wake flow), a 5 px line draws in 1.5 s. Numbered 300×260 nodes then pop on their cues (3 px pale border, radius 20, number
64/900 in sky, title 38/800). The node in progress is lit, and a white pulse dot travels the line, reaching each node as it pops.

Wrapping. A station chain that does not fit 1680 px wraps onto as many rows as it needs, with the stations balanced between the rows
(5 stations go 3 + 2, not 4 + 1). The headline is then set on one line, the rows are 96 px apart and the connectors run through the
gap. A numbered flow keeps up to 6 nodes on one row. With 7–12 steps it wraps onto 2 rows (balanced: 8 steps go 4 + 4, 7 go 4 + 3)
of full-size nodes (300 px wide; 6 a row: about 240 px; the height fills the frame, up to 260 px). The rows are a snake: the line
runs over row 1 left to right, turns down past its end and runs over row 2 right to left, so the line and the pulse pass the nodes in
order. The headline is then one line (100 px, down to 64).

Text limits (numbered). Titles share one size, 38/800 down to 24, wrapped at word boundaries to 3 lines (2 when wrapped). At 38 px a
300 px node holds about 12 characters a line ("Read code", "Plan crawl"); a single word up to about 12 characters stays whole. Subs
are 26 px (24 px when wrapped), at most 2 lines of about 20 characters, all at one size down to 18 px. A word too long for the node
at 24 px is hyphen-broken and reported.

| field | type | meaning | cue rules |
|---|---|---|---|
| `style` | `"stations"` \| `"numbered"` | the layout | |
| `steps[]` | `{label, sub?, cue?, id?, number?, active?}` | steps in order, 1–12; `sub` is used only by the numbered style | a station rises or a node pops at its cue; without cues, steps spread over the narration |
| `arrowsCue` | cue | stations: the arrows draw, .16 s apart | default: last station + .12 s |
| `settleCue` | cue | stations: the chain pushes to 1.03 | default: arrows + .4 s |
| `lineCue` | cue | numbered: the line draws in 1.5 s | default: scene start + .1 s |
| `pulse`, `highlight` | boolean | numbered: the travelling dot and the lit node | on by default |
| headline | | stations: big, centred, inline accent, top 230; numbered: head 100 px | `headlineCue` |
| camera parts | | `step0…`, item ids, `chain` | |

```json
{ "type": "flow", "narration": "Here is how ClearWell works. A household sends a water sample. The lab tests it. A person reviews the result. Then the household gets a letter.",
  "headline": "Here is how ClearWell", "headlineAccent": "works", "headlineCue": "Here", "headlineAccentCue": "works",
  "steps": [ { "label": "Sample", "cue": "sample" }, { "label": "Lab test", "cue": "tests" }, { "label": "Human review", "cue": "reviews" }, { "label": "Letter", "cue": "letter" } ] }
```

## dependency-fan

Use this type to show one thing that depends on several existing systems: integrations, or dependencies noted for later. The source card
is at x 120, 420×200, with a 4 px soft border and radius 20. It holds a mono 26 kicker, a 44/700 title and an optional chip, and it scales
from .9 to 1 in .42 s. The targets form a column on the right: 96 px rows, mono 32 labels, x 1100, or x 980 when the rows carry chips. Each
row slides in from x +120 in .42 s. Each edge is a right-angle path, `M 540 y0 H elbowX V y H targetX`. The elbow x steps 60 px or less per
edge, so no two vertical runs overlap. The edges draw in .44 s, .12 s apart. Chips punch in. On `ground: "sky"` the lines are white and
the borders are navy, as in the Lab dependency map. Rows never drop below 64 px (76 px pitch) and labels never below 22 px mono. When the
targets do not fit under the 110 px headline, the headline steps down (to 72 px at the least) and the gap under it closes (72 → 48 px).
Then up to 6 targets fit under a two-line headline and up to 7 under a one-line headline. With more, the last visible row becomes
"+N more", takes the cue of the first hidden target, and the build reports the fold. A label too long for its row is ellipsised so it ends 24 px before its chip; it never runs under the chip.

| field | type | meaning | cue rules |
|---|---|---|---|
| `source` | string \| `{kicker, title, chip, cue}` | the thing that depends | default: scene start |
| `targets[]` | string \| `{label, chip?, chipCue?, cue?, id?}` | 1–20 systems; overflow folds into "+N more" | each slides in at its cue, else `targetsCue` + i·.09 s |
| `moreLabel` | string | text of the overflow row, `{n}` = hidden count; default `+{n} more` | the row uses the first hidden target's cue |
| `targetsCue` | cue | all targets slide in | default: source + .6 s |
| `edgesCue` | cue | the elbows draw, .12 s apart | default: after the last target |
| `chipsCue` | cue | target chips punch in, .1 s apart | default: edges + .6 s |
| `settleCue` | cue | the target rows push to 1.02 | none by default |
| `tally` | `{text, cue}` | mono line under the source ("4 dependencies noted") | default: edges + .5 s |
| `targetX`, `arrows` | number, boolean | column x; chevron heads on the edges | |
| headline | | big, 110 px; two parts stack, and the second is in the accent colour | |
| camera parts | | `source`, `targets`, `target0…` | |

```json
{ "type": "dependency-fan", "ground": "sky", "narration": "The pilot cannot reach those systems yet. So instead we map the dependencies, and we note each one for later.",
  "eyebrow": "Dependency map · noted, not built", "headline": "So instead we", "headlineAccent": "map the dependencies", "headlineCue": "instead", "headlineAccentCue": "map",
  "source": { "kicker": "Your pilot", "title": "ClearWell", "chip": "simulated" },
  "targets": [ { "label": "Payments service", "chip": "noted for later" }, { "label": "Address registry", "chip": "noted for later" }, { "label": "Sign-in", "chip": "noted for later" } ],
  "targetsCue": "So", "edgesCue": "dependencies", "chipsCue": "note", "settleCue": "later", "tally": { "text": "3 dependencies noted", "cue": "note" } }
```

## fan-out

Use this type when one person or system sends to, or records in, several places. The source sits at 120,330. It is a 360×420 portrait with
a name strip that drifts to 1.08 over 6 s, or a card when no image is given. The curves are horizontal-tangent cubics,
`M480 560 C760 560, 800 y, 1060 y`, 5 px. Each draws in .5 s, .18 s apart. The target cards are 780×100: white, 3 px accent border,
radius 16, title 38/800, mono 28 sub. Each rises in .35 s. Dots travel the curves in .8 s with power2.inOut.

| field | type | meaning | cue rules |
|---|---|---|---|
| `source` | `{image?, name?, title?, kicker?, sub?, cue?}` | the portrait or card | default: scene start + .2 s |
| `targets[]` | `{title, sub?, cue?, highlightCue?, id?}` | 1–10 cards | a card rises at its cue and its curve draws .2 s before; else `edgesCue` + i·.18 s |
| `edgesCue` | cue | the curves draw | default: source + .4 s |
| `dotsCue`, `dots` | cue, boolean | the dots travel, .12 s apart | default: .9 s after the last curve |
| `targets[].highlightCue` | cue | the sub line turns amber (the gateway "route turns amber") | |
| headline | | head, 100 px | |
| camera parts | | `source`, `targets`, `target0…` | |

```json
{ "type": "fan-out", "narration": "Lena Fischer, the program lead, records each change in four places. The case file, the decision log, the status page and the weekly report.",
  "headline": "Recorded in four places", "source": { "image": "lena", "name": "Lena Fischer", "cue": "Lena" }, "edgesCue": "records",
  "targets": [ { "title": "The case file", "sub": "every sample and its result", "cue": "case" }, { "title": "The decision log", "sub": "41 decisions so far", "cue": "decision" },
               { "title": "The status page", "sub": "updated each hour", "cue": "status" }, { "title": "The weekly report", "sub": "each Friday at 16:00", "cue": "weekly" } ] }
```

## converge

Use this type when several inputs feed one result. A mono kicker sits at 120,170 (`eyebrow`). The input cards run across the top: top 250,
230 tall, 4 px soft border, radius 22, mono 26 kicker, 52/800 title. Each has a 6 px accent rule that grows to 300 px and an optional
stroke icon. The cards fly in from the right, from above and from below. S-curves (`M x 484 C x 560, X 530, X 602`) join them to a
660×244 block with a 5 px accent border, radius 26, an Archivo 900 76 px uppercase title and an optional icon. The block scales from .86
on its cue, and it pushes to 1.07 after the curves draw. With a `headline`, the cards move down below it. All card titles are set at one
common size: the largest size at which every title fits. A title stays on one line from 52 down to 42 px; after that the titles wrap to 2
lines (3 in a tall card), shrinking to 24 px, before anything is ellipsised. Wrapped lines keep clear of the card icon. Limits: a card is
1680 / n px wide, so with 5 cards (about 320 px) a title of about 9 characters stays on one line at 52 px, and about 13 characters a line
fit at 40 px; with 3 cards (560 px) about 17 characters fit at 52 px. The block title is Archivo 900 uppercase, 76 px down to 48 px, 2 lines
of at most 760 px (about 15 characters a line at 76 px, 24 at 48 px); a longer one is cut and reported.

| field | type | meaning | cue rules |
|---|---|---|---|
| `inputs[]` | `{kicker?, title, icon?, cue?, id?}` | 1–5 cards; kicker default "INPUT 01" | a card flies in .06 s before its cue; the rule grows .22 s after |
| `inputs[].icon` | `download` `lines` `graph` `chip` `database` `doc` `person` `shield` `mail` `check` `clock` `search` | stroke icon, top right | |
| `target` | `{title, icon?, cue?}` | the block; no icon unless `icon` is given (no default icon) | default: scene start + .6 s |
| `wiresCue` | cue | the curves draw, .1 s apart | default: .5 s after the last card |
| camera parts | | `target`, `inputs`, `input0…` | |

```json
{ "type": "converge", "narration": "The review team takes three inputs. The sample, the lab result and the address. It combines them into one clear letter.",
  "eyebrow": "The review team takes", "target": { "title": "One clear letter", "icon": "mail", "cue": "takes" }, "wiresCue": "combines",
  "inputs": [ { "title": "the sample", "icon": "download", "cue": "sample" }, { "title": "the lab result", "icon": "lines", "cue": "result" }, { "title": "the address", "icon": "graph", "cue": "address" } ] }
```

## merge

Use this type when many stores become one, for example databases that merge. Small drums (140×150, top 290, x 120 + i·170, mono 28 label)
rise .06 s apart. Optional amber flags ("kept twice") pop under them. On `mergeCue` (−.4 s) every drum flies to one point with power2.in in
.8 s, .05 s apart, scaling to .4 as it fades. After the last one has gone, a 640×640 drum (ry 50) pops at 780,270, and section chips rise
in one or two columns, .06 s apart. Notes on the left (38/800 title, 26 px text, an optional amber 96/900 value) appear on their cues. Use
the camera on `target` and `notes`, as Day 7 does. Drum labels share one mono size: 28 px at most (about 7
characters fit a 140 px drum), 23 px with more than 10 drums (the drums shrink to 116 px: about 6–7 characters). The size drops by up to
6 px to keep every label on one line, then labels wrap to 2 lines down to 14 px. A label that cannot fit even then ("ApplicationLog" in a
116 px drum) is cut with an ellipsis and reported; it does not shrink the others. Section chips share one size (21 px down to 14) that fits
the longest label in its chip (270 px in two columns, about 22 characters at 21 px).

| field | type | meaning | cue rules |
|---|---|---|---|
| `sources[]` | `{label, flag?, flagCue?, cue?}` | 1–20 small drums | `sourcesCue` + .3 + i·.06 s, or each one's cue; default: scene start + .5 s |
| `flagsCue` | cue | the flags pop; they fade when the merge starts | default: after the last drum |
| `mergeCue` | cue | the drums fly in | default: mid narration |
| `target` | `{title, cue?}` | the big drum | after the last small drum has gone |
| `sections[]` | string \| `{label}` | chips in the drum, 0–16 | `sectionsCue` − .2 s, .06 s apart |
| `notes[]` | `{title?, value?, text?, cue?, id?}` | 0–4 notes, left column | default: target + .8 + i·1.2 s |
| `tag`, `tagCue` | tag | top-right tag (PROPOSED) | default: scene start + .6 s |
| headline | | head, 84 px | |
| camera parts | | `target`, `sources`, `notes`, `note0…` | |

```json
{ "type": "merge", "narration": "Today, eight regional databases hold well results. Some results are kept twice. They will merge into one results store with six sections. Each result is kept once.",
  "headline": "One results store", "tag": "proposed", "sourcesCue": "eight", "flagsCue": "twice", "mergeCue": "merge",
  "sources": [ { "label": "north" }, { "label": "south", "flag": "kept twice" }, { "label": "east" }, { "label": "west" } ],
  "target": { "title": "One results store" }, "sections": ["households", "samples", "results", "letters", "payments", "reporting"], "sectionsCue": "sections",
  "notes": [ { "title": "Each result once", "text": "kept by the team that owns it", "cue": "once" } ], "camera": [ { "cue": "sections", "until": "once", "nodes": ["target"] } ] }
```

## mesh

Use this type for peers that all talk to each other, where no one is in charge. The nodes sit on an ellipse (centre 1240,560, rx 375,
ry 300). Each is a 150 px circle with a 5 px accent border, showing a portrait or the person's initials. The nodes pop .05 s apart. Every
link then draws in .4 s in a ripple, (i mod 22)·.04 s apart: 2.5 px, pale, opacity .55. White message dots (26 px) travel between pairs in
.9 s. The headline (head, 100 px) and a 60/800 sub sit on the left. Give `edges` to draw only some links. Nodes with `x` and `y` are
placed by hand.

| field | type | meaning | cue rules |
|---|---|---|---|
| `nodes[]` | `{id?, label, image?, cue?, x?, y?}` | 2–16 peers | `nodesCue` + i·.05 s, or each one's cue |
| `edges` | `"all"` \| `[{from, to, cue?}]` | links; default every pair | `linksCue` + (i mod 22)·.04 s, or each one's cue |
| `messages` | number \| `false` \| `[{from, to, cue?}]` | travelling dots; default 8 pairs | default: .55 s apart from scene start + 1.2 s |
| `sub`, `subCue` | string, cue | the left line | default: scene start + 1 s |
| `nodes[].initials` | string (1–4 characters) | the initials drawn in a node without an image; overrides the derived ones | |
| `labels` | boolean | name labels; on when a node has no image. Each label sits radially outside its node (above / below at the top and bottom, beside at the sides), 2 lines at most, 24 px (20 px above 8 nodes). With labels the ellipse shrinks (centre 1260,500) so the top label clears y 120 and the bottom label ends 40 px above the rail. Initials (no image) are the first letters of the first and the last word of the label ("A carrier" → AC, "Dana Kowalczyk" → DK, one word → its first letter). When two nodes would clash, the clashing ones use the first letter plus the number tokens ("Lead 10" → L10), else the first letter of every word (up to 4), then a numeric suffix. Set `initials` on a node to choose them (for role labels such as "A carrier", `"initials": "A"`) | |
| `layout` | `{shape?: "ellipse"\|"circle", cx, cy, rx, ry}` | the ring | |
| camera parts | | node ids, `node0…`, `mesh` | |

```json
{ "type": "mesh", "narration": "The eight regional leads work as peers. No region controls another.", "headline": "Peers", "sub": "No region controls another", "subCue": "No",
  "nodesCue": "eight", "linksCue": "peers",
  "nodes": [ { "id": "dk", "label": "Dana Kowalczyk", "image": "p_dk" }, { "id": "oh", "label": "Omar Haddad", "image": "p_oh" }, { "id": "lf", "label": "Lena Fischer" }, { "id": "rt", "label": "Rui Tanaka" } ] }
```

## rings

Use this type for who can do what, from everyone down to a few people. Concentric rings sit at centre 480,590: 640, 420 and 200 px for two
rings, and evenly spaced sizes for more. The outer ring has a 4 px pale border and the inner rings a 4 px sky border, both with light fills
and 26/700 labels. The centre is solid sky with a 110/900 number. Each ring pops with its row on the right at x 960: a 36/800 title, a
NOW / WILL tag and a 30 px pale line. Below are white name cards (400×84, 34/800) and role chips (solid, 30 px). The centre pulses to 1.08
and back on `pulseCue`. Name cards keep their size (64 px tall at the least): names that do not fit one column go to 2 (then 3, 4)
columns, and a long name shrinks to 22 px and then wraps (at a space or hyphen) to 2 lines. A name is never cut. A ring label sits flat in
its band, 26/700, one or two lines inside the circle; when the band is too narrow (the inner rings of 3–4), it is set along the band's mid
arc instead, shrinking to 18 px if it must.

| field | type | meaning | cue rules |
|---|---|---|---|
| `rings[]` | `{label?, title?, text?, tag?, cue?}` | 1–4 rings, outermost first; `title`/`text` make a row | the ring pops .1 s before its cue, and the row rises .1 s after |
| `center` | `{value, title?, text?, tag?, cue?}` | the solid centre and its row | default: .8 s after the last ring |
| `names[]` | string \| `{name, cue}` | name cards, 0–12 | rise on cue, else spread |
| `roles[]` | string \| `{text, cue}` | role chips, 0–6 | pop on cue, else spread |
| `pulseCue` | cue | the centre pulses | |
| headline | | head, 88 px | |
| camera parts | | `rings`, `rows`, `names`, `roles` | |

```json
{ "type": "rings", "narration": "Any ministry staff member will see the status page. The review team will also open each case. Today, three people open cases: Dana Kowalczyk and Omar Haddad. They sign letters.",
  "headline": "Who can see results",
  "rings": [ { "label": "Any ministry staff member", "title": "Any ministry staff member", "tag": "will", "text": "sees the status page", "cue": "staff" },
             { "label": "The review team", "title": "The review team", "tag": "will", "text": "also opens each case", "cue": "review" } ],
  "center": { "value": "3", "title": "Today, three people", "tag": "now", "text": "open cases", "cue": "three" },
  "names": [ { "name": "Dana Kowalczyk", "cue": "Dana" }, { "name": "Omar Haddad", "cue": "Omar" } ], "roles": [ { "text": "Sign letters", "cue": "sign" } ] }
```

## exchange

Use this type for two places that send things to each other over a link. Two 560×560 homes sit at x 120 and x 1240, top 300, with 46/800
titles. An 8 px link bar grows between them in .7 s on its cue, under a mono 28 label. The left cards (250×70, white, 3 px accent border,
28/800) rise, then fly across in 1.2 s with power2.inOut, .18 s apart, and fade. The right cards rise and fly back. Their 44 px tick badges
pop on `signCue`, and their borders turn green on `checkCue`. A status tag sits under the link.

| field | type | meaning | cue rules |
|---|---|---|---|
| `left`, `right` | `{title, items[], itemsCue?}` | the homes and their cards (0–8) | cards rise at `itemsCue` − .2 s, .15 s (left) or .12 s (right) apart |
| `link` | `{label?, cue?, labelCue?}` | the bar | default: 8 % of the narration |
| `sendCue` | cue | the left cards fly across | default: 30 % |
| `returnCue` | cue | the right cards fly back | default: 60 % |
| `signCue`, `checkCue` | cue | ticks pop; borders turn green | defaults: 80 %, 90 % |
| `ticks` | boolean | set `false` to hide the ticks | |
| `status` | tag | e.g. `{ "text": "will · being set up", "kind": "will" }` | default: link + .3 s |
| headline | | head, 88 px | |
| camera parts | | `left`, `right`, `link` | |

```json
{ "type": "exchange", "narration": "The field team and the lab share one secure link. Samples, photos and notes go across. Results, flags and letters come back. Each card is signed, and the field team checks each signature.",
  "headline": "Two teams, one secure link", "link": { "label": "a secure link", "cue": "secure" },
  "left": { "title": "The field team", "items": ["Samples", "Photos", "Notes"], "itemsCue": "Samples" },
  "right": { "title": "The lab", "items": ["Results", "Flags", "Letters"], "itemsCue": "Results" },
  "sendCue": "across", "returnCue": "back", "signCue": "signed", "checkCue": "checks", "status": { "text": "will · being set up", "kind": "will", "cue": "link" } }
```

## architecture

Use this type for any boxes-and-arrows diagram: system parts, zones, data stores. You give nodes and edges, and the kit lays them out.
Top-level nodes go in layers along the edges: left to right by default, or top to bottom with `layout.direction: "tb"`. The layers sit 80 px
apart, stacked and centred, and ordered to reduce crossings. Children (`parent`) stack inside their box: 40 px inset, 70 px between boxes,
chips in rows of 14 px gap. Nodes with `place: "below"` go in a band underneath, as wide as the nodes in `span`. Any top-level node with
`x` and `y` is placed by hand, in stage px. The diagram is scaled down, never up, to fit 120–1800 × under the headline to 890. The arrows
are 6 px with triangle heads: mid on light grounds, sky on navy. The kit routes each one as a straight or right-angle path that crosses no
other box. It tries the straight run, three elbow positions, an L shape and a path over or under all boxes, in that order. The look is the
Day 7 `.bx` set. A top-level box has a 4 px soft border, radius 22, a 40/800 title and a 26 px sub. An inner box has 3 px, 34/800 and 22 px.
A chip is 24/700 with a 3 px border and radius 12. A drum alone in its layer is 370×380 (Day 7); drums that share a layer (a stack of
stores next to a column of boxes) are 300×230 at the least, all of one size, and they never widen. A zone is a 3 px dashed line 20 px
outside its members. It appears with its first member and grows (.45 s, power3.out) as each later member appears, so it never stands as
a big empty box. When the diagram is scaled down a lot (scale under .88) the titles and subs are set larger (up to 1.4×) so a top-level sub
reads at about 23 px on screen; `layout.textScale` sets the factor by hand.

| field | type | meaning | cue rules |
|---|---|---|---|
| `nodes[]` | `{id, label, sub?, kind?: box\|drum\|chip, parent?, style?: solid\|dashed\|amber\|red, tag?, cue?, place?: "below", span?, layer?, order?, x?, y?, w?, h?}` | 1–40 nodes | top-level boxes and drums pop; inner boxes and chips rise; chips that share a cue go .12 s apart; uncued top-level nodes spread; uncued children follow their parent (+.3 s, .12 s apart) |
| `edges[]` | `{from, to, cue?, dashed?, head?, label?, style?: "amber", prefer?: horizontal\|vertical}` | arrows between any two nodes, nested ones too | draws in .5 s at its cue (a dashed edge fades in); default: .4 s after both ends; `label` is a mono chip on the edge |
| `zones[]` | `{id?, contains: [ids], label?, cue?, pad?}` | dashed zones | pop .2 s before the first member, .15 s apart |
| `layout` | `{direction?: lr\|tb, gap?, stackGap?, widen?, textScale?}` | layered layout; `widen` (default true) fills the width, `textScale` (0.6–2, default automatic) sizes the text | |
| `tag`, `tagCue` | tag | PROPOSED at right 120, top 166 | default: scene start + .6 s |
| `camera` | shots | frames node ids or zone ids; parts and arrows the frame cuts fade out | |
| headline | | head, 84 px | |

```json
{ "type": "architecture", "narration": "ClearWell has three parts. The public site runs a form in the browser and a small server. The case platform holds every rule. Both parts use one results store.",
  "headline": "Three parts", "tag": "proposed",
  "nodes": [ { "id": "portal", "label": "Public site", "sub": "public zone", "cue": "public" },
             { "id": "browser", "parent": "portal", "label": "Form in the browser", "cue": "browser" }, { "id": "server", "parent": "portal", "label": "Small server", "cue": "server" },
             { "id": "platform", "label": "Case platform", "sub": "internal zone · every rule", "cue": "platform" },
             { "id": "m1", "parent": "platform", "kind": "chip", "label": "Samples", "cue": "rule" }, { "id": "db", "kind": "drum", "label": "Results store", "cue": "store" } ],
  "zones": [ { "contains": ["portal"], "cue": "public" }, { "contains": ["platform", "db"], "cue": "platform" } ],
  "edges": [ { "from": "browser", "to": "server", "cue": "server" }, { "from": "server", "to": "m1", "cue": "holds" }, { "from": "platform", "to": "db", "cue": "store" } ],
  "camera": [ { "cue": "browser", "until": "platform", "nodes": ["portal"] }, { "cue": "store", "nodes": ["platform", "db"] } ] }
```

## promotion

Use this type for a path that changes take to production. The stage chips sit at top 600: 340 wide, 46/700, radius 12, with the last one
solid by default. They pop on their cues, and the 6 px arrows between them draw on `arrowCue`. A dashed (14 12) curved return arrow,
`M1475 700 C1475 800, 390 800, 390 712`, fades in on `return.cue`, with a 38 px soft note under it. The top band can hold an `origin` (a
70 px sky dot, a 44/800 label and a 38 px chip) or `branches` (a trunk at y 385 with S-curve branches drawn .18 s apart, as in Day 7
"Nothing left on a branch"). `strike: true` draws a red line through a stage on `strikeCue`, as in "never here". Stage labels stay at 46/700
(30/700 at the least) and are never cut: all pills share one width, at least 340 px for 1–3 stages, widened to the longest label; a label
may wrap to 2 lines at 30 px. When the chain does not fit 1680 px it wraps to 2 (or 3) rows joined by an elbow arrow, as `flow` stations
do; the return arrow then runs under the lower row and up the left side into the first stage.

| field | type | meaning | cue rules |
|---|---|---|---|
| `stages[]` | `{label, cue?, arrowCue?, solid?, strike?, strikeCue?, id?}` | 1–6 stages | pop at their cue; the arrow that leaves a stage draws at `arrowCue`, default stage + .4 s |
| `return` | `{from?, to?, label?, cue?, labelCue?}` | dashed arc from stage `from` (default last) to stage `to` (default 0) | default: last stage + 1 s; the note follows .2 s later |
| `origin` | `{label?, note?, cue?, noteCue?}` | the merge dot, label and chip | the dot pops on its cue; the note pops at `noteCue` |
| `branches` | `{count, cue?, trunkCue?}` | trunk and branch curves | trunk in .9 s; branches at `cue` − .2 s, .18 s apart |
| `lastSolid`, `stagesTop` | boolean, number | | |
| `tag`, `tagCue` | tag | PROPOSED (30 px) | |
| headline | | head, 84 px | |
| camera parts | | `stages`, `stage0…`, `origin` | |

```json
{ "type": "promotion", "narration": "Each change is merged once, with a map of what came from where. It moves from dev to test, and then to production. Fixes always come back to dev.",
  "headline": "Merged once, then one path", "tag": "proposed", "tagCue": "moves",
  "origin": { "label": "merged once", "note": "Map: what came from where", "cue": "merged", "noteCue": "map" },
  "stages": [ { "label": "dev", "cue": "dev", "arrowCue": "test" }, { "label": "test", "cue": "test", "arrowCue": "then" }, { "label": "production", "cue": "production" } ],
  "return": { "label": "Fixes always come back to dev", "cue": "Fixes" } }
```
