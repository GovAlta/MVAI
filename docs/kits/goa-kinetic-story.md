# goa-kinetic: story-briefing scene types

The `story-*` scene types re-create the kinetic story briefings (family B): opaque grounds that wipe in, Archivo 800/900 type, IBM Plex Mono labels,
portrait rosters, counters, dials and status cards whose parts land on the narration. They live in `engine/kits/goa-kinetic-story.js` and are added to the
`goa-kinetic` kit with `GOA_KINETIC.addScenes`. Their schema fragment is `app/schemas/kits/goa-kinetic.story.json`; a complete example is
`examples/kits/goa-kinetic/story.json` (fictional ministry and people, generated avatars in `examples/kits/goa-kinetic/assets/story-*.jpg`).

**Images are portraits only.** Every image a story scene shows (`portrait`, `portraits`, `people[].portrait`, `cards[].portrait`) is drawn as a
portrait: cropped to fill a rounded box (object-fit cover, weighted to the upper part where faces are), greyed or zoomed. A screenshot or a
wide picture is cut to a small piece and becomes unreadable, so do not use screenshots in story scenes; show an app screen with the
`goa-kinetic` screen or explainer types instead. A built-in spot illustration (`{"vector": "spot:<name>"}` in `spec.assets`) works as a
portrait or as a group image when there are no photos of people.

## Rules for every story type

- **Fields** are camelCase. Fields every story scene takes: `type`, `narration` (or `duration` for a silent scene), `label` (top-right scene label), `ground` (`navy` `sky` `light` `white` `black`; each type has a default), `wipe` (`left` `right` `top` `bottom`), `chapter`, `signature: false`, `grid: false`.
- **Cues**: every element that appears on a word takes a cue: an exact phrase from that scene's narration (`"word#2"` = its second occurrence) or a number of seconds from the scene start. Hyphenated spoken words are one token (`made-up` matches only `made-up`); write numbers you cue on as separate words (`forty`, not `forty-eight`). An element without a cue gets an even share of the narration, and never lands after the scene ends.
- **Chrome**: story scenes draw the story-briefing frame: the Alberta signature at 96,62 (50 px; white on the dark grounds navy and black, solid navy on the light grounds sky, light and white, so it keeps a high contrast on every ground), the label right-aligned at x 1824, y 70 in mono 28, and a 5 px rail at y 948 that fills within the scene. `kit_options.chrome: "explainer"` keeps the base kit chrome instead (label bottom-right, rail at 925). Set `"captions": false` (or keep content above y 780) because burned captions sit at the bottom of the frame.
- **Themes**: `goa-dark` uses the grounds as named; `goa-light` swaps navy and light (and white to navy), sky stays sky. Colours are always role colours (ink, accent, soft, field), plus amber for warnings and the fixed rhythm panel colours.
- **Images**: `portrait` and `portraits` take asset ids from `spec.assets`: photos or generated portraits (`{"upload": "x.jpg", "kind": "photo"}`) or built-in spot illustrations (`{"vector": "spot:team"}`; search them with `GET /api/v1/vectors?q=...`). Portraits only, no screenshots (see above). A missing asset draws a quiet placeholder with a person outline.
- **Text that does not fit** is first made smaller and wrapped (to two lines for subtitles and chips, three for cards); only text that still does not fit at the smallest size ends in an ellipsis. Every ellipsis, dropped line or dropped item adds a note to the job's warnings (`window.__kitWarnings`, shown as `fit: <scene id>: ...`), so nothing is cut without a warning. The character limits under each type keep text at its full size.
- **Frame 0**: when a story scene opens the video, its first entrances are already finished at t = 0.

Types: [`story-title`](#story-title), [`story-punch`](#story-punch), [`story-chapter`](#story-chapter), [`story-roster`](#story-roster), [`story-groups`](#story-groups), [`story-profiles`](#story-profiles), [`story-portraits`](#story-portraits), [`story-counter`](#story-counter), [`story-cells`](#story-cells), [`story-clock`](#story-clock), [`story-stairs`](#story-stairs), [`story-checklist`](#story-checklist), [`story-status`](#story-status), [`story-decisions`](#story-decisions), [`story-rhythm`](#story-rhythm), [`story-number`](#story-number), [`story-end`](#story-end)

## story-title

Opens a briefing. Navy ground; a mono date line in the accent colour at top 290, the title in Archivo 900 at 150 px (fitted down to 104, then two lines) revealed with a line mask at +0.3 s, a 48 px soft subtitle at top 560, and a dashed mono status tag ("Proposed ...") at top 720 that pops on its cue. The title drifts to 1.03 over 12 s.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `date` | string | Mono 40 accent line above the title |  |
| `title` (required) | string | 150/900 title, line reveal |  |
| `titleCue` | string or number | When this element appears | Default scene start + 0.3 s. |
| `sub` | string | 48 px soft subtitle, up to 3 lines |  |
| `subCue` | string or number | When this element appears | Subtitle rises here; default title + 0.6 s. |
| `tag` | string | Status tag, mono 34 |  |
| `tagCue` | string or number | When this element appears | The tag pops here; default subtitle + 0.8 s. |
| `tagStyle` | `dashed` \| `solid` |  |  |

Example:

```json
{
  "type": "story-title",
  "label": "Week 3 · Permit renewals",
  "narration": "Week three is about the wetland permit renewal pilot. It covers the new online form, the review desk, and what comes next. Most of it is proposed.",
  "date": "Week 3 · March 9, 2027",
  "title": "Wetland permit renewals",
  "sub": "The new online form, the review desk, and what comes next",
  "subCue": "online form",
  "tag": "Proposed · form design decided",
  "tagCue": "proposed"
}
```

## story-punch

One word or short phrase on a full sky ground, uppercase 900 at 300 / 210 (more than 7 characters) / 160 px (more than 12). Use it at most once or twice a video, never twice in a row, to name the idea the briefing hangs on. The word punches in from 1.45 (0.42 s power4.out) and drifts to 1.06; the under line rises 0.22 s later.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `word` (required) | string | The punch word; a newline breaks lines |  |
| `cue` | string or number | When this element appears | When the word punches in; default the scene start (the scene wipe is the beat). |
| `under` | string | Line under the word |  |
| `underCue` | string or number | When this element appears | Default word + 0.22 s. |
| `underStyle` | `head` \| `mono` |  |  |
| `accentLine` | integer | 1-based line drawn in the accent colour |  |
| `size` | number | Word size in px |  |

Example:

```json
{
  "type": "story-punch",
  "label": "The renewal desk",
  "wipe": "right",
  "narration": "We call this team the renewal desk. It works from one shared queue.",
  "word": "Renewal desk",
  "under": "One team, one shared queue",
  "underCue": "shared"
}
```

## story-chapter

A one-beat card between chapters: "CHAPTER n OF m" in mono 40 accent, the chapter title at 120 px (84 when longer than 26 characters), and a 10 px accent bar that grows from 0 to 1680 px until the voice starts. The scene label defaults to "n · title". Add "chapter" to put it in the chapter list.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `n` | integer |  |  |
| `of` | integer |  |  |
| `kicker` | string | Replaces 'Chapter n of m' |  |
| `title` (required) | string |  |  |
| `barUntil` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | The bar reaches full width here; default the voice start. |

Example:

```json
{
  "type": "story-chapter",
  "n": 1,
  "of": 4,
  "title": "Who does the work",
  "chapter": "Who does the work",
  "narration": "Chapter one is about who does the work."
}
```

## story-roster

Introduces a team: up to 12 portrait cards (260 x 270, radius 16, six per row at a 285 px pitch, rows at y 290 and 590) with a name strip, rising 0.08 s apart; accent lane bars grow under every card over 2.2 s on the word that says they work in parallel. 13 to 24 people switch to narrower columns.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | H1: 800 weight, 100 px fitted down to 72, two lines at most, line reveal |  |
| `headlineCue` | string or number | When this element appears | Exact narration phrase or seconds; default as in the paragraph above. |
| `people` (required) | array of objects (1-24) |  |  |
| `people[].name` | string |  |  |
| `people[].portrait` | string | Asset id from spec.assets: a portrait (photo or generated) or a `spot:` vector; not a screenshot |  |
| `people[].cue` | string or number | When this element appears | Card rises here; default 0.08 s stagger after the headline. |
| `lanes` | boolean | false hides the lane bars |  |
| `laneCue` | string or number | When this element appears | Bars start 0.6 s before this word; default after the last card. |
| `zoomCue` | string or number | When this element appears | Portraits start a slow 1.08 zoom here. |

Example:

```json
{
  "type": "story-roster",
  "label": "The renewal desk",
  "narration": "The pilot has a team of twelve people. Each person owns one part of the work, and the parts move in parallel.",
  "headline": "Twelve people, in parallel",
  "laneCue": "parallel",
  "zoomCue": "twelve",
  "people": [
    {
      "name": "Mira",
      "portrait": "mira"
    },
    {
      "name": "Dan",
      "portrait": "dan"
    },
    {
      "name": "Priya",
      "portrait": "priya"
    },
    {
      "name": "Tomas",
      "portrait": "tomas"
    },
    {
      "name": "Elena",
      "portrait": "elena"
    },
    {
      "name": "Sam",
      "portrait": "sam"
    },
    {
      "name": "Noor",
      "portrait": "noor"
    },
    {
      "name": "Owen",
      "portrait": "owen"
    },
    {
      "name": "Grace",
      "portrait": "grace"
    },
    {
      "name": "Felix",
      "portrait": "felix"
    },
    {
      "name": "Ines",
      "portrait": "ines"
    },
    {
      "name": "Kofi",
      "portrait": "kofi"
    }
  ]
}
```

## story-groups

Explains how a team is organised in two to four groups. The columns enter dimmed to 0.35 and light up one by one on "first", "second", "finally" (accent border, field fill, a 1.03 pulse). A column holds one large portrait, two named portraits, or a 3-column mini grid, plus up to three chips. The image area takes the height that the title, subtitle and chips leave.

**Groups without people**: give each column one spot illustration instead of photos, `"portraits": ["sp_team"]` with `"sp_team": {"vector": "spot:team"}` in `spec.assets` (one spot per column, for example `spot:team`, `spot:checklist`, `spot:dashboard`, `spot:calendar`). A column with no image at all keeps its title, subtitle and chips.

**Text fitting and limits** (four equal columns; three columns allow about 40% more, two columns about twice as much):

| Text | Full size | Then | Limit before an ellipsis |
|---|---|---|---|
| `title` | 52 px, one line: about 12 characters | 34 px on one line, then two lines at 44 -> 30 px | about 40 characters |
| `sub` | 30 px, one line: about 26 characters | 27 px on one line (29), then two lines at 30 -> 22 px (50 at 30 px) | about 70 characters |
| `chips[].text` | 30 px, one line: about 21 characters | 25 px on one line (26), then a two-line chip at 26 -> 20 px (about 50) | about 65 characters |

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | H1: 800 weight, 100 px fitted down to 72, two lines at most, line reveal |  |
| `headlineCue` | string or number | When this element appears | Exact narration phrase or seconds; default as in the paragraph above. |
| `groups` (required) | array of objects (1-4) |  |  |
| `groups[].title` | string |  |  |
| `groups[].sub` | string | Subtitle under the title, soft | Keep to about 26 characters (four columns) for one full-size line. |
| `groups[].cue` | string or number | When this element appears | The column lights up; uncued columns share the narration evenly. |
| `groups[].weight` | number |  |  |
| `groups[].portraits` | array of string (0-9) | Asset ids (spec.assets): portraits, or one `spot:` vector for a group without people |  |
| `groups[].people` | array of objects (0-9) |  |  |
| `groups[].people[].name` | string |  |  |
| `groups[].people[].portrait` | string | Asset id from spec.assets: a portrait (photo or generated) or a `spot:` vector; not a screenshot |  |
| `groups[].chips` | array of objects (0-3) |  |  |
| `groups[].chips[].text` | string | Pill text | Keep to about 21 characters (four columns) for one full-size line. |
| `groups[].chips[].cue` | string or number | When this element appears | The chip pops; default column + 0.4 s. |

Example:

```json
{
  "type": "story-groups",
  "label": "The renewal desk",
  "ground": "light",
  "narration": "The desk is organized in three groups. The first group reviews each permit. The second group is the field office, which visits the sites. Finally, the advisers give outside advice.",
  "headline": "Three groups",
  "groups": [
    {
      "title": "The reviewers",
      "sub": "Nine staff, one region each",
      "cue": "first",
      "weight": 1.27,
      "portraits": [
        "mira",
        "dan",
        "priya",
        "tomas",
        "elena",
        "sam",
        "noor",
        "owen",
        "ines"
      ]
    },
    {
      "title": "Field office",
      "sub": "Visits the sites",
      "cue": "second",
      "people": [
        {
          "portrait": "kofi"
        }
      ]
    },
    {
      "title": "The advisers",
      "sub": "Outside advice",
      "cue": "Finally",
      "weight": 1.4,
      "people": [
        {
          "name": "Grace",
          "portrait": "grace"
        },
        {
          "name": "Felix",
          "portrait": "felix"
        }
      ],
      "chips": [
        {
          "text": "Advises the desk",
          "cue": "advice"
        }
      ]
    }
  ]
}
```

## story-profiles

Introduces one to three named people or agents in detail: an 800 x 600 card with a 330 x 540 portrait, the name at 80/900, a specialty or engine line in the accent (pops on its cue), a mono "FROM ..." line and a role. Cards slide in from the left and the right. Three cards keep a portrait-shaped photo (220 x 276, so a head-and-shoulders portrait is never cut at the face) at the top left with the name, specialty and "FROM ..." line beside it (a name too long for that column moves under the photo) and the role under both; the three cards are as tall as the tallest card's content.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | H1: 800 weight, 100 px fitted down to 72, two lines at most, line reveal |  |
| `headlineCue` | string or number | When this element appears | Exact narration phrase or seconds; default as in the paragraph above. |
| `cards` (required) | array of objects (1-3) |  |  |
| `cards[].name` | string |  |  |
| `cards[].portrait` | string | Asset id from spec.assets: a portrait (photo or generated) or a `spot:` vector; not a screenshot |  |
| `cards[].cue` | string or number | When this element appears | The card slides in; uncued cards share the narration. |
| `cards[].title` | string | Engine / specialty line, 46/800 accent |  |
| `cards[].titleCue` | string or number | When this element appears | The specialty pops; default card + 0.3 s. |
| `cards[].by` | string | Mono 'FROM ...' line |  |
| `cards[].text` | string | Role text |  |

Example:

```json
{
  "type": "story-profiles",
  "label": "The advisers",
  "narration": "Grace Liu advises on wetland science, from the University of the Foothills. Felix Moreau advises on water law, from the Prairie Law Clinic.",
  "headline": "Two advisers, two specialties",
  "cards": [
    {
      "name": "Grace Liu",
      "portrait": "grace",
      "cue": "Grace",
      "title": "Wetland science",
      "titleCue": "wetland science",
      "by": "University of the Foothills",
      "text": "Checks each new rule against the field data."
    },
    {
      "name": "Felix Moreau",
      "portrait": "felix",
      "cue": "Felix",
      "title": "Water law",
      "titleCue": "water law",
      "by": "Prairie Law Clinic",
      "text": "Reads each decision letter before it goes out."
    }
  ]
}
```

## story-portraits

Hands a piece of work along a row of people: portraits (390 x 470 at a 430 pitch) start greyscale and dark, and each one turns to colour with a 1.04 lift when the narration names it, with its job line rising underneath. One to six people.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | H1: 800 weight, 100 px fitted down to 72, two lines at most, line reveal |  |
| `headlineCue` | string or number | When this element appears | Exact narration phrase or seconds; default as in the paragraph above. |
| `people` (required) | array of objects (1-6) |  |  |
| `people[].name` | string |  |  |
| `people[].portrait` | string | Asset id from spec.assets: a portrait (photo or generated) or a `spot:` vector; not a screenshot |  |
| `people[].job` | string |  |  |
| `people[].cue` | string or number | When this element appears | Colour + job, 0.1 s before the word; uncued portraits share the narration. |

Example:

```json
{
  "type": "story-portraits",
  "label": "Then the review starts",
  "narration": "Then the review starts. Owen checks the form. Ines reads the site report. Kofi checks the map. Noor signs the decision.",
  "headline": "Then the review starts",
  "people": [
    {
      "name": "Owen",
      "portrait": "owen",
      "job": "checks the form",
      "cue": "Owen"
    },
    {
      "name": "Ines",
      "portrait": "ines",
      "job": "reads the site report",
      "cue": "Ines"
    },
    {
      "name": "Kofi",
      "portrait": "kofi",
      "job": "checks the map",
      "cue": "Kofi"
    },
    {
      "name": "Noor",
      "portrait": "noor",
      "job": "signs the decision",
      "cue": "Noor"
    }
  ]
}
```

## story-counter

States one to four numbers that matter, counting up on the spoken number (14 steps, ease-out quad). One item is 150 px with a 44/700 label; two to four sit in columns. "warn" makes a number amber; an amber note chip and a solid mono status tag ("Being checked") are optional. The status tag sits at the top right next to the headline: it is at most 640 px wide (about 29 characters; longer ends in an ellipsis with a warning), and the headline wraps 40 px short of it. With a 22-character tag the headline keeps one line at 100 px up to about 25 characters, one line at 72 px up to about 35, and two lines at 72 px up to about 70. Every count ends by the voice end (or 0.3 s before the scene ends): a late cue shortens the count, and a window under 0.25 s shows the final value at once.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | H1: 800 weight, 100 px fitted down to 72, two lines at most, line reveal |  |
| `headlineCue` | string or number | When this element appears | Exact narration phrase or seconds; default as in the paragraph above. |
| `items` (required) | array of objects (1-4) |  |  |
| `items[].value` | number |  |  |
| `items[].text` | string | Static text instead of a counted value |  |
| `items[].from` | number |  |  |
| `items[].prefix` | string |  |  |
| `items[].suffix` | string |  |  |
| `items[].label` | string |  |  |
| `items[].cue` | string or number | When this element appears | The number rises 0.2 s before the word and counts from it; uncued items share the narration. |
| `items[].warn` | boolean | Amber |  |
| `items[].count` | boolean | false shows the value without counting |  |
| `items[].duration` | number | Count-up seconds |  |
| `status` | object |  |  |
| `status.text` | string | Status tag, top right next to the headline | About 29 characters at most (see above). |
| `status.cue` | string or number | When this element appears | Default headline + 0.3 s. |
| `note` | object |  |  |
| `note.text` | string |  |  |
| `note.cue` | string or number | When this element appears | Default 1.6 s after the last number. |
| `note.warn` | boolean |  |  |

Example:

```json
{
  "type": "story-counter",
  "label": "Files without a visit",
  "narration": "This quarter, seventeen hundred and sixty of two thousand and eighty renewal files had no site visit on record. Whether they need a visit is still being checked by a sample.",
  "headline": "Renewal files this quarter",
  "status": {
    "text": "Being checked",
    "cue": "checked"
  },
  "items": [
    {
      "value": 1760,
      "suffix": " of 2,080",
      "warn": true,
      "label": "renewal files had no site visit on record",
      "cue": "seventeen"
    }
  ],
  "note": {
    "text": "Whether they need a visit: still being checked by a sample",
    "cue": "Whether"
  }
}
```

## story-cells

Shows a result as a grid of cells, one row per run or batch ("69 of 80 checks"). Cells pop one after another across the window between cue and endCue; filled cells are accent, the rest a soft outline; each row prints k/n at its end, and the 120 px total counts up just under the grid (under the source line when there is one). Cells and total are complete by the voice end (or 0.3 s before the scene ends).

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | H1: 800 weight, 100 px fitted down to 72, two lines at most, line reveal |  |
| `headlineCue` | string or number | When this element appears | Exact narration phrase or seconds; default as in the paragraph above. |
| `rows` (required) | array of objects (1-8) |  |  |
| `rows[].label` | string |  |  |
| `rows[].total` | integer |  |  |
| `rows[].filled` | integer |  |  |
| `cue` | string or number | When this element appears | The first cell pops; default headline + 0.3 s. |
| `endCue` | string or number | When this element appears | The last cell pops; default 3.6 s later (or the voice end). |
| `totalFormat` | string | Total line; {n} = filled cells, {m} = all cells |  |
| `source` | string |  |  |
| `sourceCue` | string or number | When this element appears | Default endCue. |

Example:

```json
{
  "type": "story-cells",
  "label": "Testing the form",
  "narration": "The form test ran four batches of twenty checks. Checked by hand, the form passed sixty nine of eighty checks.",
  "headline": "Twenty checks, every batch",
  "cue": "four",
  "endCue": "passed",
  "rows": [
    {
      "label": "Batch 1",
      "total": 20,
      "filled": 20
    },
    {
      "label": "Batch 2",
      "total": 20,
      "filled": 20
    },
    {
      "label": "Batch 3",
      "total": 20,
      "filled": 17
    },
    {
      "label": "Batch 4",
      "total": 20,
      "filled": 12
    }
  ],
  "totalFormat": "{n} of {m} checks",
  "source": "Form test on made-up data, checked by hand",
  "sourceCue": "hand"
}
```

## story-clock

Shows a schedule or a regular wake: 48 ticks on a 300 px dial, a hand that turns twice across the scene, a circular portrait in the centre, and on the left the value (240/900) with its unit and a short line.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | H1: 800 weight, 100 px fitted down to 72, two lines at most, line reveal |  |
| `headlineCue` | string or number | When this element appears | Exact narration phrase or seconds; default as in the paragraph above. |
| `value` | string or number |  |  |
| `unit` | string |  |  |
| `valueCue` | string or number | When this element appears | Value pops and the ticks start to light 0.6 s before; default scene start + 1.2 s. |
| `text` | string |  |  |
| `textCue` | string or number | When this element appears | Default value + 0.6 s. |
| `portrait` | string | Asset id from spec.assets: a portrait (photo or generated) or a `spot:` vector; not a screenshot |  |
| `portraitCue` | string or number | When this element appears | Default text - 0.3 s. |
| `turns` | number |  |  |
| `ticks` | integer |  |  |
| `endCue` | string or number | When this element appears | The hand completes its turns; default the voice end. |

Example:

```json
{
  "type": "story-clock",
  "label": "The queue",
  "narration": "Elena Park checks the queue about every fifteen minutes. She sorts new files and flags the urgent ones.",
  "headline": "A regular check",
  "value": "15",
  "unit": "minutes",
  "valueCue": "fifteen",
  "text": "Elena, who sorts new files and flags the urgent ones",
  "textCue": "sorts",
  "portrait": "elena",
  "portraitCue": "Elena"
}
```

## story-stairs

Explains an ordered search or escalation: white step cards side by side across the full width, going down from top left to bottom right as in the original format (`"direction": "up"` makes them rise from bottom left to top right), with a navy marker dot that moves card to card, and an optional stop: the cards after it dim to 0.4 and a mono chip says why the search stops. The stairs use the whole free area: the cards are as wide as the row allows (up to 560 px, 24 px apart), the steps share out the height between the headline and the rail, and the type scales with the card (the text is the same size on every card, up to 52 px, at most three lines; the "STEP n" label 24 to 34 px). The stop chip sits under the stop card and runs towards the higher cards, so it never crosses a card.

**Text limits** (each card's text at the largest size, three lines): 2 or 3 steps about 55 characters, 4 steps about 45, 5 or 6 steps about 40, 7 or 8 steps about 35. Longer text makes all cards' type smaller (down to 22 px, about 90 characters with 4 steps); beyond that it ends in an ellipsis with a warning. Labels: about 12 characters. Stop chip: about 34 characters.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | H1: 800 weight, 100 px fitted down to 72, two lines at most, line reveal |  |
| `headlineCue` | string or number | When this element appears | Exact narration phrase or seconds; default as in the paragraph above. |
| `items` (required) | array of objects (1-8) |  |  |
| `items[].label` | string | Default 'Step n' |  |
| `items[].text` | string | The step, bold on the card | See the text limits above. |
| `items[].cue` | string or number | When this element appears | Card rises 0.3 s before and the marker arrives; uncued steps share the narration. |
| `direction` | `down` or `up` | `down` (default, the original look): step 1 at the top left, going down to the right; `up`: step 1 at the bottom left, rising to the top right |  |
| `marker` | boolean |  |  |
| `stop` | object |  |  |
| `stop.at` | integer |  |  |
| `stop.text` | string |  |  |
| `stop.cue` | string or number | When this element appears | Chip pops, card lifts 1.06; default step + 0.8 s. |
| `dimCue` | string or number | When this element appears | Later steps dim; default stop.cue. |

Example:

```json
{
  "type": "story-stairs",
  "label": "Checked step by step",
  "narration": "Each file is checked step by step, cheapest check first. First the form, then the map, then the site report. The check stops when it has the answer.",
  "headline": "A file, checked step by step",
  "items": [
    {
      "text": "The form fields and the fee",
      "cue": "form"
    },
    {
      "text": "The map and the parcel",
      "cue": "map"
    },
    {
      "text": "The site report and photos",
      "cue": "site"
    },
    {
      "text": "A field visit"
    },
    {
      "text": "An adviser's review"
    }
  ],
  "stop": {
    "at": 3,
    "text": "Has the answer · stops",
    "cue": "stops"
  },
  "dimCue": "answer"
}
```

## story-checklist

Lists safeguards or rules, one per row, with an accent tick disc; each row slides in from x -80 on its keyword. An optional extra row in soft type with an outlined "+" carries the caveat. The list is centred vertically in the free area between the headline and the rail (or the extra row), and a short list gets larger type: up to 60 px for one to three items, 52 px for four, 42 px for five or more (the disc and the row gap grow with it). No item is ever dropped: long items wrap (up to three lines, a longer item ends in an ellipsis with a warning) and the type steps down to 34 px; if the rows still do not fit, four or more items go into two columns (38 px down to 30 px); if even that does not fit (for example under a two-line headline), the list is shown in pages at 38 px, each page giving way to the next just before the next page's first item is due. Keep to about six long items or eight short ones.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | H1: 800 weight, 100 px fitted down to 72, two lines at most, line reveal |  |
| `headlineCue` | string or number | When this element appears | Exact narration phrase or seconds; default as in the paragraph above. |
| `items` (required) | array of objects (1-8) |  |  |
| `items[].text` | string |  |  |
| `items[].cue` | string or number | When this element appears | Row slides in 0.15 s before the word; uncued rows share the narration. |
| `extra` | object |  |  |
| `extra.text` | string |  |  |
| `extra.cue` | string or number | When this element appears | Default 1 s after the last row. |

Example:

```json
{
  "type": "story-checklist",
  "label": "Four safeguards",
  "narration": "People decide every permit. The form never stores bank details. Testing uses made up data only. Every decision letter is checked by a second person. For now, appeals stay with the regional office.",
  "headline": "Four safeguards",
  "items": [
    {
      "text": "People decide every permit. The form only collects.",
      "cue": "decide"
    },
    {
      "text": "The form never stores bank details.",
      "cue": "bank"
    },
    {
      "text": "Testing uses made-up data only.",
      "cue": "Testing"
    },
    {
      "text": "Every decision letter is checked by a second person.",
      "cue": "second"
    }
  ],
  "extra": {
    "text": "For now, appeals stay with the regional office.",
    "cue": "appeals"
  }
}
```

## story-status

Says where a programme is: a solid bar for today, dashed bars for what is next, and a white go-live bar with the date at 72/900 that pops and drifts. The first row is solid unless a style is given. Each row is as tall as its text needs (a wrapped row grows, the go-live bar moves down); when the rows do not fit, the gaps close and then the type steps down from 44 px to 30 px, and only then does a row become one line with an ellipsis.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | H1: 800 weight, 100 px fitted down to 72, two lines at most, line reveal |  |
| `headlineCue` | string or number | When this element appears | Exact narration phrase or seconds; default as in the paragraph above. |
| `rows` (required) | array of objects (1-4) |  |  |
| `rows[].label` | string |  |  |
| `rows[].text` | string |  |  |
| `rows[].style` | `solid` \| `dashed` |  |  |
| `rows[].cue` | string or number | When this element appears | Row rises 0.2 s before the word; uncued rows and the go-live share the narration. |
| `goLive` | object |  |  |
| `goLive.label` | string |  |  |
| `goLive.value` | string |  |  |
| `goLive.cue` | string or number | When this element appears | Pops 0.1 s before the word. |

Example:

```json
{
  "type": "story-status",
  "label": "Where we are",
  "narration": "Today, the form runs on the test site, for staff only. Next, it opens to ten pilot applicants. The public launch is Monday, June seventh.",
  "headline": "Where we are",
  "rows": [
    {
      "label": "Today",
      "text": "The form runs on the test site, for staff only",
      "style": "solid",
      "cue": "Today"
    },
    {
      "label": "Next",
      "text": "Ten pilot applicants, once sign-in is set up",
      "style": "dashed",
      "cue": "Next"
    }
  ],
  "goLive": {
    "label": "Launch",
    "value": "Monday, June 7",
    "cue": "launch"
  }
}
```

## story-decisions

Separates what is decided from what is open: one person (portrait with a name strip and their role) on the left, and cards on the right, decided ones solid accent with a tick, open ones amber. A dashed footnote chip says the rest is proposed.

**Without a portrait** (no `portrait` and no `name`) the cards use the whole width: one to three cards in one column, four or five in two columns (cards 1 to 3 on the left, the rest on the right). The type is as large as fits, 48 px down to 30 px (up to three lines a card), every card has the same height (the even share of the free height, up to 170 px, text centred), the heading is 48 px, and the footnote chip sits 28 px under the lowest card. At 48 px a card line holds about 75 characters in one column and about 35 in two columns.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | H1: 800 weight, 100 px fitted down to 72, two lines at most, line reveal |  |
| `headlineCue` | string or number | When this element appears | Exact narration phrase or seconds; default as in the paragraph above. |
| `portrait` | string | Asset id from spec.assets: a portrait (photo or generated) or a `spot:` vector; not a screenshot |  |
| `name` | string |  |  |
| `portraitCue` | string or number | When this element appears | Default headline + 0.3 s. |
| `role` | string |  |  |
| `roleCue` | string or number | When this element appears | Default portrait + 0.5 s. |
| `heading` | string |  |  |
| `headingCue` | string or number | When this element appears | Rises 0.2 s before; default 0.4 s before the first card. |
| `items` (required) | array of objects (1-5) |  |  |
| `items[].text` | string |  |  |
| `items[].state` | `decided` \| `open` |  |  |
| `items[].cue` | string or number | When this element appears | Card rises; uncued cards share the narration. |
| `footnote` | object |  |  |
| `footnote.text` | string |  |  |
| `footnote.cue` | string or number | When this element appears | Default 1 s after the last card. |

Example:

```json
{
  "type": "story-decisions",
  "label": "Who decides",
  "narration": "Noor Haddad approves each change. One thing is decided. The form design is final. Two things are still open: the fee for late renewals, and when paper forms stop. The rest is proposed.",
  "headline": "Who decides",
  "portrait": "noor",
  "name": "Noor",
  "portraitCue": "Noor",
  "role": "Approves each change to the form",
  "roleCue": "approves",
  "heading": "One decided, two open",
  "headingCue": "decided",
  "items": [
    {
      "text": "The form design: final (D-14)",
      "state": "decided",
      "cue": "design"
    },
    {
      "text": "Open: the fee for late renewals",
      "state": "open",
      "cue": "fee"
    },
    {
      "text": "Open: when paper forms stop",
      "state": "open",
      "cue": "paper"
    }
  ],
  "footnote": {
    "text": "The rest is proposed, for decision",
    "cue": "rest"
  }
}
```

## story-rhythm

Shows a daily rhythm in day (white), evening (navy) and morning (#FFE8B0) panels with a sun, moon and sunrise; each pops on its word, and the sun turns slowly. One to four panels; "night" is the moon panel.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | H1: 800 weight, 100 px fitted down to 72, two lines at most, line reveal |  |
| `headlineCue` | string or number | When this element appears | Exact narration phrase or seconds; default as in the paragraph above. |
| `panels` (required) | array of objects (1-4) |  |  |
| `panels[].kind` | `day` \| `evening` \| `night` \| `morning` |  |  |
| `panels[].title` | string |  |  |
| `panels[].text` | string |  |  |
| `panels[].cue` | string or number | When this element appears | Panel pops 0.1 s before the word; uncued panels share the narration. |

Example:

```json
{
  "type": "story-rhythm",
  "label": "The daily rhythm",
  "ground": "sky",
  "narration": "In the daytime, the desk reviews files and answers calls. In the evening, the system runs its checks. Each morning, the team gets a short brief.",
  "headline": "The daily rhythm",
  "panels": [
    {
      "kind": "day",
      "title": "Day",
      "text": "The desk reviews files and answers calls",
      "cue": "daytime"
    },
    {
      "kind": "evening",
      "title": "Evening",
      "text": "The system runs its checks",
      "cue": "evening"
    },
    {
      "kind": "morning",
      "title": "Morning",
      "text": "A short brief for the team",
      "cue": "morning"
    }
  ]
}
```

## story-number

One number carries the scene. Without dots it is centred (380/900) with a mono caption, an optional note and an optional hour meter; with dots it sits left (440/900) beside a ring grid that pops on the cue and fills the first "filled" rings on fillCue; the caption sits 80 px under the numeral, the note under the caption, and the ring legend under the last ring row. The count lands by the voice end (or 0.3 s before the scene ends).

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `value` (required) | string or number |  |  |
| `countUp` | boolean |  |  |
| `prefix` | string |  |  |
| `suffix` | string |  |  |
| `cue` | string or number | When this element appears | The counter steps up every 0.075 s from here; default scene start + 0.4 s. |
| `caption` | string |  |  |
| `captionCue` | string or number | When this element appears | Default number + 0.8 s. |
| `note` | string |  |  |
| `noteCue` | string or number | When this element appears | Default caption + 1 s. |
| `segments` | integer |  |  |
| `segmentsEndCue` | string or number | When this element appears | The meter completes here. |
| `dots` | object |  |  |
| `dots.count` | integer |  |  |
| `dots.filled` | integer |  |  |
| `dots.cue` | string or number | When this element appears | Rings pop; default cue. |
| `dots.fillCue` | string or number | When this element appears | Rings fill; default number + 1.6 s. |
| `dots.label` | string |  |  |
| `dots.labelCue` | string or number | When this element appears | Exact narration phrase or seconds; default as in the paragraph above. |

Example:

```json
{
  "type": "story-number",
  "label": "Forty this week",
  "ground": "light",
  "narration": "This week, the desk received forty applications. Twelve were renewed online, from start to finish. Paper forms still count.",
  "value": 40,
  "cue": "forty",
  "caption": "Applications this week",
  "captionCue": "applications",
  "note": "Paper forms still count",
  "noteCue": "Paper",
  "dots": {
    "count": 40,
    "filled": 12,
    "cue": "forty",
    "fillCue": "Twelve",
    "label": "12 renewed online"
  }
}
```

## story-end

The last card, held: the signature at 90 px, the title at 104/900, a mono date line in the accent and mono credits. No rail and no label. Give it "duration": 7 when it is silent. Credits are plain lines; say who wrote, checked and voiced it.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `title` (required) | string |  |  |
| `date` | string |  |  |
| `credits` | array of string (0-7) |  |  |
| `logo` | boolean |  |  |

Example:

```json
{
  "type": "story-end",
  "duration": 7,
  "title": "Wetland permit renewals",
  "date": "Week 3 · Ministry of Water Stewardship · March 2027",
  "credits": [
    "Script · the renewal desk, checked by Mira Okafor",
    "Narration · Matilda, ElevenLabs",
    "Data · made up for this example",
    "Animation · AIDE motion-video"
  ]
}
```
