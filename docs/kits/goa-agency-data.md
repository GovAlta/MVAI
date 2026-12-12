# goa-agency: data family

Data-story screens for the Agency 2026 kit (`engine/kits/goa-agency-data.js`, schema `app/schemas/kits/goa-agency.data.json`). Every chart speaks the circuit-board language of the invite: bars and columns are thick traces growing from a baseline bus, lines are signal traces with ring pads, rings and gauges light segment by segment, and every number counts up as its mark grows. Content screens draw no edge traces; the kit chrome (banner, logo, label, progress line) frames them, and content stays in y 150–1000.

**Shared fields on every data type** (besides the kit's common fields `type, narration, duration, hold, id, label, ground, accent, transition, traces, chapter, highlight, logo, rail, chrome`):

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| kicker | string ≤ 60 | Mono caps line above the headline, in the accent | rises at 0.12 s |
| headline | string ≤ 110 | Inter 800 84 px → 60, 2 lines, ellipsized beyond (warning) | `headlineCue`, default 0.3 s; words in `highlight` take the accent |
| note | string ≤ 140 | One reading note under the chart | `noteCue`, default 1.1 s |
| source | string ≤ 140 | 'Source: …' in small mono at the bottom | with the note |
| prefix / suffix / decimals | string / string / int | Formatting of every value (items can override) | — |
| unit | string ≤ 40 | Small mono caption naming the unit | with the chart |
| chartCue | phrase or seconds | When the chart starts drawing (bars, columns, line, donut) | default just after the headline |

Values are numbers; `display` replaces the formatted string and its first number counts up ("4.2M", "1 in 4"). Chart marks draw as one quick stagger from `chartCue` unless an item has its own `cue`; emphasis lists (stats, ranking, before-after) spread uncued items across the narration. Missing optional fields are simply not drawn. Text shrinks, wraps, then ellipsizes with a `window.__kitWarnings` entry; extra items are dropped with a warning.

## big-number

One hero number fills the screen: the old value (struck through in maroon) wired down to the new one, a thick trace underline from the left edge, a spark on landing, and an optional pink chip with an icon.

**Use it for:** The single most important number of a film: a time saved, a share reached. Use `from` for a before → after in one glance.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| value (required) | number or string | The hero value: a number, or a string like '9 min' or '87%' | `valueCue` |
| display | string ≤ 24 | Shown instead of the formatted value; its first number counts up | — |
| from | number or string | The old value, shown above and struck through in maroon | `fromCue` |
| fromDisplay | string ≤ 24 | Shown instead of the formatted value; its first number counts up | — |
| fromLabel | string ≤ 16 | Mono tag after the old value (e.g. 'Before') | — |
| caption | string ≤ 90 | What the number means, Inter 800 58 px, 2 lines | `captionCue` |
| context | string ≤ 150 | A context line, Inter 500 40 px soft, 2 lines | — |
| motion | count \| roll | count (default) or roll the digits | — |
| icon | string ≤ 40 | Lucide icon name (e.g. 'shield-check') | — |

**Limits:** Hero value up to ~8 characters at full size (shrinks to 150 px, then ellipsized); caption 2 lines; context 2 lines; the chip shows only when the hero leaves room.

```json
{
 "type": "big-number",
 "id": "hero",
 "label": "Road tests",
 "duration": 6,
 "kicker": "Booking a road test",
 "from": "3 days",
 "fromLabel": "Before",
 "value": "9 min",
 "caption": "to book a road test, start to finish",
 "narration": "Booking a road test used to take three days. With the agent, it takes nine minutes from request to confirmation.",
 "valueCue": "nine minutes",
 "context": "Median time from request to confirmed booking, pilot registries, spring 2026.",
 "source": "Source: Service Alberta registry pilot, 2026",
 "icon": "bot"
}
```

## stats

2–4 stats in a row, hung from a spectrum bus. Each stat's pad lights with a spark, a stub drops, and its number counts up on its cue; label and soft sub-line rise under it.

**Use it for:** A dashboard moment: several headline numbers that belong together.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| items (required) | array ≤ 4 | Items: `value`, `display`, `prefix`, `suffix`, `decimals`, `label`, `sub`, `icon`, `color`, `cue` (required: value). | item `cue` |

**Limits:** 4 stats; value size is shared (the widest decides); label 2 lines, sub 3 lines.

```json
{
 "type": "stats",
 "id": "stats",
 "label": "Digital ID",
 "duration": 7,
 "headline": "Alberta.ca Account, one year in",
 "narration": "In one year, nine hundred thousand Albertans signed up. Eighty-seven percent verified online, and the average sign-in takes twelve seconds.",
 "items": [
  {
   "value": 900000,
   "label": "Albertans signed up",
   "sub": "Up from 610,000 the year before",
   "cue": "nine hundred thousand",
   "icon": "users"
  },
  {
   "value": 87,
   "suffix": "%",
   "label": "verified online",
   "sub": "No trip to a registry office",
   "cue": "Eighty-seven percent",
   "icon": "shield-check"
  },
  {
   "value": 12,
   "suffix": " s",
   "label": "average sign-in",
   "sub": "With a passkey on a phone",
   "cue": "twelve seconds",
   "icon": "timer"
  }
 ],
 "source": "Source: Technology and Innovation, account analytics 2025–26"
}
```

## bars

Horizontal bars grow as thick traces from a vertical bus, each with a via at its tip, the value counting at the end. One highlighted bar takes the accent (with a pulse and spark); the others turn quiet grey.

**Use it for:** Comparing categories (regions, programs, channels) where one stands out.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| items (required) | array ≤ 8 | Items: `label`, `value`, `display`, `prefix`, `suffix`, `decimals`, `highlight`, `color`, `cue` (required: label, value). | item `cue` |
| max | number | Scale maximum (default the largest value) | — |

**Limits:** 8 bars (more are dropped with a warning); labels one line, up to 520 px, ellipsized; values ≥ 0.

```json
{
 "type": "bars",
 "id": "bars",
 "label": "Permits",
 "duration": 6,
 "headline": "Days to approve a building permit, by region",
 "highlight": [
  "Red Deer"
 ],
 "suffix": " days",
 "unit": "Median days",
 "narration": "Red Deer approves building permits fastest, in eleven days, after moving every step online.",
 "items": [
  {
   "label": "Calgary",
   "value": 24
  },
  {
   "label": "Edmonton",
   "value": 21
  },
  {
   "label": "Lethbridge",
   "value": 17
  },
  {
   "label": "Red Deer",
   "value": 11
  },
  {
   "label": "Grande Prairie",
   "value": 19
  },
  {
   "label": "Medicine Hat",
   "value": 15
  },
  {
   "label": "Fort McMurray",
   "value": 27
  }
 ],
 "note": "Red Deer moved every step online in 2025.",
 "source": "Source: Municipal Affairs permit survey, 2025 (fictional)"
}
```

## columns

Vertical columns grow up from a horizontal baseline bus, values on top (with a halo so they stay legible over the target), mono x labels below. An optional dashed maroon target line draws across with its label at the right end.

**Use it for:** A value over time (years, months, quarters) or against a target.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| items (required) | array ≤ 12 | Items: `label`, `value`, `display`, `prefix`, `suffix`, `decimals`, `highlight`, `color`, `cue` (required: label, value). | item `cue` |
| max | number | Scale maximum | — |
| target | number | Target value, drawn as a dashed maroon line | `targetCue` |
| targetLabel | string ≤ 18 | Label on the target line (default the formatted target) | — |

**Limits:** 12 columns; x labels one short line (mono 24–26); the target reserves 200 px on the right.

```json
{
 "type": "columns",
 "id": "cols",
 "label": "Wildfire",
 "duration": 6,
 "headline": "Wildfires spotted within an hour of ignition",
 "suffix": "%",
 "target": 80,
 "targetLabel": "Target 80%",
 "narration": "AI-assisted detection lifted early spotting every year, and in 2026 it passed the eighty percent target.",
 "items": [
  {
   "label": "2019",
   "value": 41
  },
  {
   "label": "2020",
   "value": 44
  },
  {
   "label": "2021",
   "value": 49
  },
  {
   "label": "2022",
   "value": 55
  },
  {
   "label": "2023",
   "value": 61
  },
  {
   "label": "2024",
   "value": 68
  },
  {
   "label": "2025",
   "value": 76
  },
  {
   "label": "2026",
   "value": 84,
   "highlight": true
  }
 ],
 "source": "Source: Forestry and Parks, detection log (fictional)"
}
```

## line

1–3 series draw on like signal traces (soft fill under a single series), with ring pads at the first, last, marked and annotated points; a pulse runs along each line once drawn. End labels name the last value (pushed apart so they never collide); 2+ series get a legend top-right. The annotation callout is a notched card on a leader trace, placed where it crosses no line.

**Use it for:** Trends, before/after a change, or channels crossing over.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| series (required) | array ≤ 3 | Items: `name`, `values`, `display`, `color`, `cue` (required: values). | series `cue` |
| labels | array ≤ 24 | x labels, one per point (at most 12 shown) | — |
| min | number |  | — |
| max | number |  | — |
| marks | array ≤ 6 | Point indexes that get ring pads (first and last always do) | — |
| annotation | object | A callout at one point Fields: `index`, `series`, `text`, `cue`. | `annotation.cue` (default when the line passes the point) |

**Limits:** 3 series × 24 points; at most 12 x labels are shown (evenly thinned); annotation 3 lines; axis ticks are 'nice' steps (min 0 unless data go negative).

```json
{
 "type": "line",
 "id": "line",
 "label": "Health",
 "duration": 7,
 "headline": "Health Link wait times fell after the AI triage pilot",
 "suffix": " min",
 "unit": "Average wait, minutes",
 "narration": "Average wait times on Health Link fell from thirty-eight minutes to nine after the triage pilot started in April.",
 "labels": [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
 ],
 "series": [
  {
   "name": "Average wait",
   "values": [
    36,
    38,
    37,
    31,
    24,
    19,
    16,
    14,
    12,
    11,
    10,
    9
   ]
  }
 ],
 "annotation": {
  "index": 3,
  "text": "Triage pilot starts in April",
  "cue": "triage pilot"
 },
 "source": "Source: Alberta Health Services, Health Link (fictional)"
}
```

## donut

A share-of-total ring draws segment by segment on a faint board ring, each segment starting at a ring pad; the centre total counts with the drawn share, and the legend rows (pad, label, share, value) rise as their segment lands. A signal circles the outer ring once it is complete.

**Use it for:** How a whole splits: who handles requests, where the money goes.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| segments (required) | array ≤ 6 | Items: `label`, `value`, `display`, `color`, `cue` (required: label, value). | segment `cue` |
| total | number | Centre total (default the sum) | — |
| totalDisplay | string ≤ 24 | Shown instead of the formatted value; its first number counts up | — |
| totalLabel | string ≤ 40 | Mono caption under the total | — |
| show | both \| percent \| value | Legend shows the share and the value (both, default), or one | — |

**Limits:** 6 segments; labels one line; shares are rounded whole percents of the given values.

```json
{
 "type": "donut",
 "id": "donut",
 "label": "Requests",
 "duration": 6,
 "headline": "Who handles a service request",
 "total": 4200000,
 "totalDisplay": "4.2M",
 "totalLabel": "requests in 2026",
 "narration": "Of four point two million requests, more than half were finished by an agent, with people approving every decision that matters.",
 "segments": [
  {
   "label": "Finished by an agent",
   "value": 2310000
  },
  {
   "label": "Agent, then a person approves",
   "value": 1050000
  },
  {
   "label": "Handled by a person",
   "value": 630000
  },
  {
   "label": "Referred elsewhere",
   "value": 210000
  }
 ],
 "source": "Source: Service Alberta service desk (fictional)"
}
```

## gauge

Progress toward a goal: a semicircle of segmented LED ticks (spectrum by default) that light one by one up to the value, an inner trace with a pad marking the value, the number counting in the middle, the scale's 0 and goal at the ends. Over 100% all ticks light and a spark fires at the end. Headline, kicker and context sit in a left column.

**Use it for:** A goal with a deadline: homes connected, targets met.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| value (required) | number |  | `valueCue` |
| display | string ≤ 24 | Shown instead of the formatted value; its first number counts up | — |
| goal (required) | number |  | — |
| goalDisplay | string ≤ 24 | Shown instead of the formatted value; its first number counts up | — |
| goalLabel | string ≤ 12 | Tag over the goal (default 'Goal') | — |
| startLabel | string ≤ 10 | Label at the start of the scale (default '0') | — |
| caption | string ≤ 50 | Over the number, 2 lines | `captionCue` |
| context | string ≤ 160 | Left column body, 4 lines | — |
| ticks | integer | Number of ticks (default 40) | — |
| colors | spectrum \| accent | Lit ticks in the spectrum (default) or the accent | — |

**Limits:** Headline 4 lines at 600 px; context 4 lines; caption 2 lines; 12–60 ticks.

```json
{
 "type": "gauge",
 "id": "gauge",
 "label": "Broadband",
 "duration": 6,
 "kicker": "Rural broadband",
 "headline": "Homes connected toward the 2027 goal",
 "value": 68400,
 "goal": 90000,
 "caption": "homes connected",
 "context": "Every connected home gets 50 Mbps or better.",
 "narration": "Sixty-eight thousand four hundred rural homes are connected, three quarters of the way to the goal.",
 "valueCue": "Sixty-eight thousand",
 "source": "Source: Technology and Innovation, broadband program (fictional)"
}
```

## ranking

A ranked list: numbered badges on a vertical bus, names, values right-aligned and proportional bars with ring pads. Rows slot in from the bottom up (suspense to #1) or top down; #1 (or the highlighted rows) gets an accent card, badge and bar.

**Use it for:** Top-N lists: most-used services, busiest offices.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| items (required) | array ≤ 8 | Items: `name`, `value`, `display`, `sub`, `rank`, `highlight`, `cue` (required: name, value). | item `cue` |
| order | bottom-up \| top-down | Rows slot in from the last rank up (default) or from #1 down | — |
| max | number |  | — |

**Limits:** 8 rows; names one line; give items in rank order.

```json
{
 "type": "ranking",
 "id": "rank",
 "label": "Services",
 "duration": 7,
 "headline": "Most-used online services in 2026",
 "suffix": "K",
 "narration": "Vehicle registration renewals topped the list, ahead of birth certificates and fishing licences.",
 "items": [
  {
   "name": "Vehicle registration renewal",
   "value": 1840
  },
  {
   "name": "Birth certificate",
   "value": 920
  },
  {
   "name": "Fishing licence",
   "value": 760
  },
  {
   "name": "Campground booking",
   "value": 640
  },
  {
   "name": "Student aid application",
   "value": 410
  },
  {
   "name": "Business name search",
   "value": 300
  }
 ],
 "note": "Thousands of transactions, January to October.",
 "source": "Source: Alberta.ca analytics (fictional)"
}
```

## waffle

'x in N' as a picture: a 10×10 grid of pads lighting in sequence (grid), or one person figure per unit on a bus (people, up to 20). The big display counts in, wired to the last lit cell; caption and context sit on the right.

**Use it for:** Making a share human: '1 in 4 students', '37% of renewals'.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| value (required) | number |  | `valueCue` |
| of | number | Out of (default 100) | — |
| display | string ≤ 24 | Shown instead of the formatted value; its first number counts up | — |
| mode | grid \| people | grid (100 cells, the share lit) or people (one figure per unit, at most 20); default people when of ≤ 20 | — |
| caption | string ≤ 90 | What it means, Inter 700 52 px, 3 lines | `captionCue` |
| context | string ≤ 140 | Soft context, 3 lines | — |

**Limits:** Grid lights round(value / of × 100) cells; people mode at most 20 figures (warning beyond); caption 3 lines; display default 'value in of'.

```json
{
 "type": "waffle",
 "id": "waffle",
 "label": "Education",
 "duration": 6,
 "kicker": "Learning online",
 "value": 1,
 "of": 4,
 "display": "1 in 4",
 "caption": "high-school students took a course online this year",
 "context": "Most of them live outside Edmonton and Calgary.",
 "narration": "One in four high-school students took at least one course online this year.",
 "source": "Source: Education, enrolment data (fictional)"
}
```

## before-after

Two cards side by side: a quiet 'before' and an accent 'after', each with a mono title, a big counting value and a short line. Three traces race between them with an arrowhead and pulses; the change pops in a pill badge with a spark.

**Use it for:** A transformation: days to hours, paper to digital.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| before (required) | object | The before card (quiet) | `before.cue` |
| after (required) | object | The after card (accent) | `after.cue` |
| change | string ≤ 12 | The change badge, e.g. '−84%' (not computed) | `changeCue` |

**Limits:** Values shrink to fit 524 px; lines 3 lines; `change` is shown only when given (never computed).

```json
{
 "type": "before-after",
 "id": "ba",
 "label": "Grants",
 "duration": 7,
 "headline": "Processing a community grant",
 "change": "−84%",
 "narration": "Before, a grant took fifty days and four hand-offs. Now an agent drafts the review and a person approves it in eight days.",
 "before": {
  "title": "2024 · paper",
  "value": 50,
  "suffix": " days",
  "line": "Four hand-offs, three re-keyed forms",
  "icon": "file-text",
  "cue": "fifty days"
 },
 "after": {
  "title": "2026 · agent + person",
  "value": 8,
  "suffix": " days",
  "line": "The agent drafts the review; a person approves",
  "icon": "bot",
  "cue": "eight days"
 },
 "changeCue": "approves",
 "source": "Source: Arts, Culture and Status of Women grant desk (fictional)"
}
```
