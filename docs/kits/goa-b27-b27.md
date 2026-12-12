# goa-b27: Budget 2027 review and Minister briefing slide videos

Kit `goa-b27` (engine/kits/goa-b27.js, schema app/schemas/kits/goa-b27.schema.json, example examples/kits/goa-b27/b27.json) re-creates the Government of Alberta Budget 2027 slide videos: Archivo slides at 1920x1080, hard cuts, CSS build-ins (`dcRise` .52 s cubic-bezier(.2,.7,.3,1) from 20 px; bars `dcGrowY` .7 s; lines `dcGrowX` .8 s) and the bottom **NARRATION band** on every slide.

## Themes
- `b27-review` (default): white content slides with eyebrow "N · Section" (27/700/.12em, #0077CD) and the 150 px signature top right (black on white, white on navy), 58 px navy headline. `title`, `section`, `statement`, `bignumber`, `close` default to navy; `ground: "white" | "navy"` overrides. Title and close put the 240 px white signature top left.
- `b27-minister`: every slide navy; 220 px white signature top left, `kit_options.kicker` right-aligned (22 px, .14em, #9AD7F9); the headline is a 60 px h1 that builds first; the body is centred vertically.

## Spec-level fields shared by every kit

Every kit schema accepts the service-wide spec fields: `kit`, `theme`, `title`, `subtitle`, `voice`, `captions`, `style_check`,
`classification` (default "Unclassified"; drawn as the marking pill), `marking`, `marking_pos`, `external_processing_ok`, `music`,
`assets`, `kit_options`, `format`, `meta`, and the metadata fields `kicker`, `audience` and `type` (passed to the kit as `TL.meta`).
The base-engine fields `accent`, `footer` and `progress` are accepted too; this kit draws its own chrome and ignores them.

## The NARRATION band
Full width, pinned to the bottom, grows upward: 3 px #00B6ED top rule, fill #EAF6FE (light) or rgba(0,182,237,.12) on navy, padding 22/96/26, min height 150, label "NARRATION" 20/700/.16em (#0077CD, or #00B6ED on navy). Review theme: text 25 px up to 420 characters, 22 px to 560, 20 px to 700, else 18 px; line height 1.36, 110ch (1569 px at 25 px), clamped at 7 lines with an ellipsis. Minister theme: 24 px, lh 1.42, 78ch (1068 px; the ch unit is fitted to the reference wraps, .5705 em) (capped at 12 lines). It fades in over .6 s after .2 s. Text = the narration as voiced; `caption` overrides; `band: false` (scene) or `kit_options.band: false` hides it. Keep `captions: false`: the band already shows the narration.

## Common fields and cues
| field | type | meaning |
|---|---|---|
| eyebrow | string | Review frame eyebrow, e.g. "3 · System complexity" (not shown on the Minister theme). |
| headline | string | Slide headline. |
| ground | "white" \| "navy" | Review theme ground override. |
| caption | string | Band text instead of the narration. |
| band, logo | boolean | false hides the band or the signature on this slide. |
| kit_options | object | `kicker` (Minister header), `signature` (false hides it), `bandLabel`, `band`, `stepped` (true samples build-ins at 8 fps like the original mp4s). |

### Numbers in the narration
The narration check flags digits, so voice every number in words, as people say it: "thirty nine point eight million dollars",
"one hundred and thirty five months". Fiscal years: write `2026-27` on the slide and say "twenty twenty-six to twenty-seven" (or
"fiscal twenty twenty-six"); a range of years is "from twenty twenty-six to twenty thirty-one". Say "per cent" or "percent" for `%`.
Cue phrases must use the spoken words ("thirty nine point eight"), never the on-screen digits.

Cues: every element that builds in takes a `cue` (or a named `*Cue` field): an exact phrase of the narration ("word#2" = 2nd occurrence) or seconds from the slide start. Without a cue, build k follows the template schedule 0, .34, .62, .90, 1.18, 1.46, 1.74 s from the cut. On the first slide early builds are pulled back so frame 0 is finished. Two guards keep a cued slide close to the template: the lead item of a group (the first card, tile, row, column or group) keeps the template schedule when its cue lands later than 1.5 s into the slide, so the content region is never held empty; and every cued build is moved earlier when needed so it finishes at least 2 s before the cut (bars count their .7 s grow, grouped bars their .7 s grow plus the .3 s value-label fade, lines their .8 s grow). Cue the later items of a group, not the first, and prefer phrases in the first half of the narration. Headers, eyebrows and review headlines have no build (visible at once). Slides always change on a hard cut.

## `title`

Opens the video, and also ends a Minister briefing. Navy ground, 240 px Alberta signature top left (review) or the Minister header, block pinned to the band: kicker, 88 px title (84 px on the Minister theme, 22ch), subtitle (44ch) and a footer row with a hairline and cyan dash. Builds: kicker 0 s, title .34 s, subtitle .62 s, footer .90 s.

| field | type | meaning | cue |
|---|---|---|---|
| headline | string | The title (required). | headlineCue |
| kicker | string | Cyan caps line above the title. | kickerCue |
| subtitle | string | 30 px #9AD7F9 line. | subtitleCue |
| footer | string | 26 px #CFEBFC footer after the cyan dash. | footerCue |

```json
{
 "type": "title",
 "kicker": "Business case review",
 "headline": "Watershed Permit System renewal",
 "subtitle": "Rural Water Services, Ministry of Waterways",
 "footer": "Spring estimates capital planning cycle",
 "narration": "Hello. Thank you for joining this review of the assumptions behind the Watershed Permit System renewal."
}
```

## `section`

Opens a section. Navy ground, eyebrow (e.g. "Section 3") and 150 px signature top right; 120 px numeral at 35 % cyan (visible at once), 80 px headline, dash and 26 px note. The column is vertically centred.

| field | type | meaning | cue |
|---|---|---|---|
| number | string or number | Numeral, e.g. "03". Optional. | - |
| headline | string | Section name (required). | headlineCue |
| note | string | Note after the dash (70ch). | noteCue |

```json
{
 "type": "section",
 "eyebrow": "Section 2",
 "number": "02",
 "headline": "The permit systems today",
 "note": "These figures come from the system inventory as it stands this month. They change if a component is added or retired.",
 "narration": "The next part describes the permit systems as they run today."
}
```

## `statement`

A single ask or statement the viewer must act on. Navy, 76 px headline (22ch) and a callout with a cyan-tint fill and a 6 px cyan left rule (900 px).

| field | type | meaning | cue |
|---|---|---|---|
| headline | string | The statement (required). | headlineCue |
| callout | string | 26 px supporting text. | calloutCue |

```json
{
 "type": "statement",
 "eyebrow": "2 · Systems today",
 "headline": "Check the scope, and tell us what is missing.",
 "callout": "This is not your last chance to change it, but scope drives the estimate and the figures in the funding request.",
 "calloutCue": "scope drives",
 "narration": "Please check the scope, and tell us what is missing. Scope drives the estimate and the figures in the funding request."
}
```

## `bignumber`

One headline multiple or figure. Navy, 190 px cyan figure baseline-aligned with 40 px white text; translucent callout below.

| field | type | meaning | cue |
|---|---|---|---|
| value | string | The figure (required), e.g. "4 to 6×". | valueCue |
| text | string | Text beside the figure (20ch). | valueCue (builds with the figure) |
| callout | string | 25 px callout text (80ch). | calloutCue |

```json
{
 "type": "bignumber",
 "eyebrow": "3 · Sizing the work",
 "value": "4 to 6×",
 "text": "faster delivery with small automated teams",
 "callout": "Build is not the only cost of a system, but it is a large one, and it changes how we plan the renewal.",
 "calloutCue": "build is not",
 "narration": "Small teams with automated testing deliver four to six times faster than a traditional project team. Build is not the only cost of a system, but it is a large one."
}
```

## `outcomes`

Purpose or outcomes slide: up to 4 pale cards with a 5 px blue top rule (kicker + 38 px title), then a lead line and up to 4 chips with a 52 px icon. Content starts at the top of the region (not centred).

| field | type | meaning | cue |
|---|---|---|---|
| cards[] | array | {kicker, title, cue}; 1-4 (2 in the template). | cards[].cue |
| lead | string | 24 px #4A4F55 line above the chips. | chipsCue |
| chips[] | array | {text, icon}; icon = built-in name (document, signpost, network, people, chart, shield, calendar, money, check, gear, building, clock), an asset id, or false. | chipsCue (lead and chips build together) |

```json
{
 "type": "outcomes",
 "eyebrow": "1 · Introduction",
 "headline": "Purpose of this review",
 "cards": [
  {
   "kicker": "Outcome one",
   "title": "A complete funding request"
  },
  {
   "kicker": "Outcome two",
   "title": "A smooth move to the new system"
  }
 ],
 "lead": "To get there, we confirm three things with you:",
 "chips": [
  {
   "text": "Our assumptions",
   "icon": "document"
  },
  {
   "text": "Scope of the renewal",
   "icon": "signpost"
  },
  {
   "text": "Permit holders and partner systems",
   "icon": "permitIcon"
  }
 ],
 "narration": "The program office wants two results: a complete funding request, and a smooth move to the new system. To do that, we confirm our assumptions, the scope of the renewal, and the permit holders and partner systems that the change touches."
}
```

## `agenda`

What the video covers: numbered rows (26 px cyan "01", 30 px label, 1 px rule) in two columns, column-major, centred.

| field | type | meaning | cue |
|---|---|---|---|
| items[] | array | {label, number?, cue}; 1-14. Number defaults to 01, 02 ... | items[].cue |
| columns | 1 or 2 | Force columns (default 2 when more than 4 items). | - |

```json
{
 "type": "agenda",
 "eyebrow": "1 · Introduction",
 "headline": "What this review covers",
 "items": [
  {
   "label": "Our understanding of the program"
  },
  {
   "label": "The permit systems today"
  },
  {
   "label": "How we size the work"
  },
  {
   "label": "Two ways to cost it"
  },
  {
   "label": "Capital and operating split"
  },
  {
   "label": "Delivery plan and dates"
  },
  {
   "label": "What we need from you"
  }
 ],
 "narration": "This review walks through our understanding of the program, the permit systems as they run today, how we size the work, two ways to cost it, the split between capital and operating, the delivery plan, and what we need from you."
}
```

## `tiles`

Up to 6 stat tiles across (5 in the template): caps label, 54 px value, note pinned to the bottom. A warn tile is red (#F6E7E8 / #9E2B33). A value wider than the tile shrinks (in .25 px steps, down to 20 px) to fit the inner width, so "$1,234,567.8M" fits a 6-up tile (222 px inner).

| field | type | meaning | cue |
|---|---|---|---|
| tiles[] | array | {label, value, note, warn, cue}; value required. | tiles[].cue |

```json
{
 "type": "tiles",
 "eyebrow": "2 · Systems today",
 "headline": "Five measures that drive the estimate",
 "tiles": [
  {
   "label": "Applications",
   "value": "12",
   "note": "In scope for the renewal."
  },
  {
   "label": "Integrations",
   "value": "41",
   "note": "Links to other systems."
  },
  {
   "label": "Lines of code",
   "value": "2.4M",
   "note": "An indicator of size."
  },
  {
   "label": "Screens & forms",
   "value": "3,215",
   "note": "Used by staff and the public."
  },
  {
   "label": "Open weaknesses",
   "value": "386",
   "note": "Known issues in the current code.",
   "warn": true
  }
 ],
 "narration": "Five measures drive the estimate. The first is the number of applications. The second is integrations, the links to other systems. The third is the amount of code, which shows the size of the system. The fourth is the screens and forms that staff and the public use every day to apply for, renew and amend a water permit. The last is the number of known weaknesses in the current code, which must be fixed or retired before the new system replaces the old one."
}
```

## `stepcards`

Dates or next steps: 1-5 cards with a "Step N" kicker, 44 px title and body pinned to the bottom; the last card is inverted (navy).

| field | type | meaning | cue |
|---|---|---|---|
| cards[] | array | {kicker?, title, body, cue}. | cards[].cue |
| invertLast | boolean | Default true. | - |

```json
{
 "type": "stepcards",
 "eyebrow": "6 · Next steps",
 "headline": "Next steps and dates",
 "cards": [
  {
   "title": "March 14",
   "body": "Program office review of every document in the pack."
  },
  {
   "title": "Late March",
   "body": "Review of the material with the deputy minister."
  },
  {
   "title": "Then",
   "body": "Final package shared with you before it goes to the budget committee."
  }
 ],
 "narration": "Please return your review by March fourteenth. In late March we review the material with the deputy minister. Then we share the final package with you before it goes to the budget committee."
}
```

## `groupedbars`

Counts by period for 1-4 series: grouped bars on a 2 px baseline (left 1.2fr) and a legend column (right .8fr) with a source kicker, 50 px headline, swatches and a note. No top headline. Bars grow from 4 % (.7 s), groups at 0, .2, .4 s.

| field | type | meaning | cue |
|---|---|---|---|
| groups[] | array | {label, values[], display[]?, cue}; display overrides the value labels. | groups[].cue (a cued group draws nothing until its cue, then grows (.7 s); every group's value labels fade in (.3 s) when its bars finish growing) |
| series[] | array | {name, color?, valueColor?}; default colours #0077CD / #9AD7F9, value labels navy / red. | - |
| kicker | string | Source kicker. | - |
| headline | string | Right-column headline. | - |
| note | string | 25 px grey note. | - |
| legend | boolean | The series swatches. Default: shown for 2 or more series, hidden for one series (the headline names it). `true` forces it, `false` hides it. | - |

```json
{
 "type": "groupedbars",
 "eyebrow": "2 · Systems today",
 "kicker": "Source: service desk",
 "headline": "Recent activity on the system",
 "series": [
  {
   "name": "Requests raised"
  },
  {
   "name": "Outages recorded"
  }
 ],
 "groups": [
  {
   "label": "This year",
   "values": [
    612,
    9
   ]
  },
  {
   "label": "Last year",
   "values": [
    845,
    21
   ],
   "cue": "last year"
  },
  {
   "label": "Two years ago",
   "values": [
    1033,
    37
   ],
   "cue": "two years ago"
  }
 ],
 "note": "Counts by calendar year from service desk request and outage records.",
 "narration": "The service desk also tracks requests and outages. You can see the counts for this year so far, for last year, and for two years ago."
}
```

## `comparebars`

The same cost three ways: columns with label, 54 px value and a bar max(8, 260 × amount / max) px (grey, sky, blue highlight with a cyan cap), plus a full-width delta strip.

| field | type | meaning | cue |
|---|---|---|---|
| columns[] | array | {label, value, amount, highlight, cue}; amount sets the bar. | columns[].cue (rise and grow together) |
| delta | object | {text, value, note, cue}. | delta.cue |

```json
{
 "type": "comparebars",
 "eyebrow": "4 · Costing",
 "headline": "Three ways of costing the same system",
 "columns": [
  {
   "label": "Business case submission",
   "value": "$18.6M",
   "amount": 18.6
  },
  {
   "label": "Traditional estimate",
   "value": "$22.9M",
   "amount": 22.9
  },
  {
   "label": "Automated team estimate",
   "value": "$9.8M",
   "amount": 9.8,
   "highlight": true
  }
 ],
 "delta": {
  "text": "Difference, submission to automated team:",
  "value": "−$8.8M",
  "note": "Same scope, same quality checks.",
  "cue": "difference"
 },
 "narration": "Here are three costs for the same system: the business case submission, the traditional estimate, and the automated team estimate. The difference is about eight point eight million dollars."
}
```

## `facts`

The review video's FACTS block (3.6): two columns of fact cards, each a 26/700 navy fact and a 22 px "Why it matters" line, on #F8F9FB with a 6 px blue left rule (radius 0 8 8 0). Use it for three to six findings from a record, each with its consequence. The headline is 52 px with a 16 px gap, as on all generated-block slides.

| field | type | meaning | cue |
|---|---|---|---|
| facts[] | array | {fact, why, cue}; 1-6. One fact uses one column. | facts[].cue (the first fact keeps the template schedule) |
| whyLabel | string | Prefix of the second line, default "Why it matters: ". | - |
| lastRow | `center` (default) \| `left` | An odd last fact is centred under the full row; `left` keeps the template layout. | - |

```json
{
 "type": "facts",
 "eyebrow": "3 · Sizing the work",
 "headline": "What the record says about your systems",
 "facts": [
  {
   "fact": "Four of the twelve applications still run on a platform that loses vendor support in two years.",
   "why": "they must move first, or the renewal carries a support gap."
  },
  {
   "fact": "Permit fees are calculated in three places, and the three results do not always agree.",
   "why": "one fee service removes rework at the counter."
  },
  {
   "fact": "Most integrations pass files overnight rather than calling a live service.",
   "why": "overnight files delay a permit decision by a day."
  },
  {
   "fact": "About a third of the screens are used fewer than ten times a year.",
   "why": "they can be retired instead of rebuilt."
  }
 ],
 "narration": "The system record shows four things. Some applications lose vendor support soon. Fees are calculated in three places. Most links to other systems pass files overnight. And many screens are rarely used, so they can be retired instead of rebuilt."
}
```

## `yearbars`

The REQUEST_BY_YEAR block (8.3): paired column bars per fiscal year, capital #002C4E and operating #0077CD (radius 6 6 0 0), a 20/700 value above each bar, a 22/700 year label, a 3 px #D0D1DB baseline and a legend row with 18 px squares and an optional summary at the right. All bars grow together (dcGrowY .7 s). Use it for a multi-year funding request. On navy, capital is drawn #CFEBFC and operating #00B6ED.

| field | type | meaning | cue |
|---|---|---|---|
| years[] | array | {label, capital, operating, capitalText?, operatingText?}; 0-8. Amounts are numbers in `unit`; a zero amount shows no value label. An empty list shows emptyText. | - |
| legend | object | {capital, operating} legend labels. | - |
| summary | string | 22 px text at the right of the legend row. | - |
| unit | string | Suffix of formatted amounts, default "M". | - |
| emptyText | string | Shown when years is empty. | - |
| growCue | cue | When the bars grow. | growCue |

```json
{
 "type": "yearbars",
 "eyebrow": "4 · Costing",
 "headline": "Your request by year, as submitted",
 "legend": {
  "capital": "Capital (business case)",
  "operating": "Operating (support plan)"
 },
 "summary": "Capital total $9.8M · operating total $3.2M",
 "years": [
  {
   "label": "2027-28",
   "capital": 6.1,
   "operating": 0.9
  },
  {
   "label": "2028-29",
   "capital": 2.9,
   "operating": 1.1
  },
  {
   "label": "2029-30",
   "capital": 0.8,
   "operating": 1.2
  }
 ],
 "narration": "Here is the request by year, as submitted. Most of the capital falls in the first year, and the operating amount grows slowly as the old system is retired."
}
```

## `mix`

The MIX block (8.4): 100% stacked horizontal bars, 82 px tall with radius 8, capital navy on the left ("NN% capital · $X") and operating blue on the right ("$Y · NN% operating"), 26/700 white in-bar labels, a 26/700 row label with a 600 note at the right, and a 23 px grey footnote. Use it to compare the capital/operating split of two or more estimates. A segment label that does not fit its segment is left out.

| field | type | meaning | cue |
|---|---|---|---|
| rows[] | array | {label, note, capital, operating, capitalText?, operatingText?, cue}; 1-4. Percentages are computed from capital and operating. | rows[].cue (the first row keeps the template schedule) |
| unit | string | Suffix of formatted amounts, default "M". | - |
| capitalWord / operatingWord | string | In-bar words, default "capital" / "operating". | - |
| footnote | string | 23 px #6B7178 line under the bars (no build). | - |

```json
{
 "type": "mix",
 "eyebrow": "4 · Costing",
 "headline": "Capital and operating: as submitted and as we estimate it",
 "rows": [
  {
   "label": "As submitted",
   "note": "capital ask plus the support plan over three years",
   "capital": 9.8,
   "operating": 3.2
  },
  {
   "label": "Program office estimate",
   "note": "five years, with the operating rules applied line by line",
   "capital": 6.4,
   "operating": 7.1,
   "cue": "program office estimate"
  }
 ],
 "footnote": "Most renewals of this size end near one-third capital and two-thirds operating once the rules are applied.",
 "narration": "As submitted, the request is mostly capital. In the program office estimate, with the operating rules applied, the split moves close to half and half."
}
```

## `drivers`

The DRIVERS block (8.5): rows on #F8F9FB with a 6 px left rule, red #9E2B33 for a cost that goes up and green #3A6B35 for one that goes down, a 27/700 title, a 22 px note, and the signed 30/800 amount at the right in the rule colour. Use it to explain why an estimate moves, largest driver first.

| field | type | meaning | cue |
|---|---|---|---|
| drivers[] | array | {title, note, amount, direction, cue}; 1-6. amount is display text such as "$1.4M"; "+" or "−" is added from direction (up or down, default up) unless it already starts with a sign. | drivers[].cue (the first row keeps the template schedule) |

```json
{
 "type": "drivers",
 "eyebrow": "4 · Costing",
 "headline": "Why the estimate moves for this renewal",
 "drivers": [
  {
   "title": "Fee service built once",
   "note": "replaces three separate fee calculations",
   "amount": "$1.4M",
   "direction": "down"
  },
  {
   "title": "Contingency at fifteen percent",
   "note": "falls by five points for each sign-off",
   "amount": "$1.1M",
   "direction": "up"
  },
  {
   "title": "Hosting moved to the shared platform",
   "note": "carried in the platform budget, not the program",
   "amount": "$0.6M",
   "direction": "down"
  },
  {
   "title": "Integrations measured in the code",
   "note": "nine links the case did not price",
   "amount": "$0.4M",
   "direction": "up"
  }
 ],
 "narration": "Four things move the estimate. The fee service, built once, saves one point four million. Contingency adds one point one million. Shared hosting saves six hundred thousand, and integrations the case did not price add four hundred thousand."
}
```

## `linechart`

Long-term pressure: a 340 px chart (a blue 8 px line over a flat grey bar, both growing in from the left) and a text column: 46 px headline, stat callout, body and the navy goal banner.

| field | type | meaning | cue |
|---|---|---|---|
| line | object | {name, values[]} (required, 2+ values). | chartCue |
| flat | object | {name, value}: the flat bar. | chartCue |
| yMin / yMax | number | Scale (default 0 to max × 1.035). | - |
| yAxis | `true` \| `{ticks: [n…]}` \| `{step: n}` | Optional (the template has no value axis, so the default look is unchanged): 22 px muted tick labels at the left of the chart, with faint grid lines; the chart narrows to make room. `true` picks about four even steps between yMin and yMax. Use it with a reference line (`flat`) so the viewer can read the values. | - |
| pointLabels | `true` \| string[] | Optional value labels over the points (22/700, primary colour), each fading in as the growing line reaches it; a point lower than its neighbours takes its label below. `true` formats `line.values`; or give one string per point (`""` skips one). | - |
| yFormat | `{prefix, suffix, decimals}` | Number format for yAxis and pointLabels, e.g. `{"prefix": "$", "suffix": "M"}` gives "$39.8M". | - |
| xLabels[] | string[] | Axis labels, spread edge to edge. | - |
| kicker | string | Chart kicker. | - |
| headline | string | Right-column headline (visible at once). | headlineCue |
| stat | object | {value, text, cue}. | stat.cue |
| body | string | 27 px body. | bodyCue |
| goal | string | Navy goal banner text. | goalCue |

```json
{
 "type": "linechart",
 "eyebrow": "5 · Capital and operating",
 "kicker": "Ten-year pressure",
 "headline": "Operating funds have not kept pace",
 "line": {
  "name": "System running cost",
  "values": [
   68,
   104,
   160,
   226,
   290
  ]
 },
 "flat": {
  "name": "Operating allocation",
  "value": 68
 },
 "yMax": 300,
 "xLabels": [
  "Year 1",
  "Year 5",
  "Year 10"
 ],
 "stat": {
  "value": "2 to 3×",
  "text": "Running costs often grow faster than inflation by this multiple.",
  "cue": "two to three"
 },
 "body": "New systems often start with too little operating money for licences, hosting and support.",
 "bodyCue": "new systems",
 "goal": "Goal: lower long-term running cost and set the right level of support funding.",
 "goalCue": "our goal",
 "narration": "Running costs often grow two to three times faster than inflation, while the operating allocation stays flat. New systems often start with too little operating money for licences, hosting and support. Our goal is to lower the long-term running cost and set the right level of support funding. That means each licence, each hosting contract and each support agreement is priced for the full ten years, with inflation and growth included, so that the program office does not have to come back for more operating money two years after go-live, and so that the ministry can plan its own budget with confidence. We also show which costs stop when the old system is retired, so that the savings are visible."
}
```

## `table`

Figures by year (the Minister table): 24/600 header over a 2 px rule, 30 px cells, first column left, others right. Rows build in order.

| field | type | meaning | cue |
|---|---|---|---|
| columns[] | string[] | Header cells (optional). | - |
| rows[] | array | Array of cells, or {cells, total, muted, cue}; total = bold, muted = 26 px secondary. | rows[].cue |

```json
{
 "type": "table",
 "eyebrow": "6 · Figures",
 "headline": "Filed by fiscal year ($)",
 "columns": [
  "",
  "2027-28",
  "2028-29",
  "2029-30",
  "Three years"
 ],
 "rows": [
  {
   "cells": [
    "Capital filed",
    "$6.1M",
    "$2.9M",
    "$0.8M",
    "$9.8M"
   ]
  },
  {
   "cells": [
    "Operating filed",
    "$0.9M",
    "$1.1M",
    "$1.2M",
    "$3.2M"
   ]
  },
  {
   "cells": [
    "Total filed",
    "$7.0M",
    "$4.0M",
    "$2.0M",
    "$13.0M"
   ],
   "total": true
  },
  {
   "cells": [
    "Asked, as submitted",
    "$8.4M",
    "$6.9M",
    "$6.1M",
    "$21.4M"
   ],
   "muted": true
  }
 ],
 "narration": "By fiscal year, most of the capital falls in the first year. The total filed is thirteen million dollars over three years."
}
```

## `list`

Bullet list with 14 px cyan dots (34 px text, 28 px over 6 items), max 1500 px.

| field | type | meaning | cue |
|---|---|---|---|
| items[] | array | String or {text, cue}; 1-12. | items[].cue |

```json
{
 "type": "list",
 "eyebrow": "6 · Next steps",
 "headline": "What we ask of the program office",
 "items": [
  "Confirm the scope and the list of partner systems",
  "Mark each requirement as kept, changed or removed",
  "Name one contact for costing questions"
 ],
 "narration": "We ask three things. Confirm the scope and the partner systems. Mark each requirement as kept, changed or removed. Name one contact for costing questions."
}
```

## `cards`

Who decided what: left-rule cards (6 px cyan rule) with a caps kicker, 34 px name and body; 2 columns when more than 2.

| field | type | meaning | cue |
|---|---|---|---|
| cards[] | array | {kicker, name, body, cue}; 1-8. | cards[].cue |
| lastRow | `center` (default) \| `left` | A partial last row (an odd number of cards) is centred under the full row; `left` keeps the template layout. Even numbers of cards look best. | - |

```json
{
 "type": "cards",
 "eyebrow": "6 · Feedback",
 "headline": "Regional offices that responded",
 "cards": [
  {
   "kicker": "North",
   "name": "Northern Basins office",
   "body": "Signed. Two forms added, one report removed."
  },
  {
   "kicker": "South",
   "name": "Southern Plains office",
   "body": "Signed. Asked for a fee calculator in the first release."
  },
  {
   "kicker": "Central",
   "name": "Central Lakes office",
   "body": "Comments on every document, not yet signed."
  }
 ],
 "narration": "Three regional offices responded. The Northern Basins office signed. The Southern Plains office signed and asked for a fee calculator. The Central Lakes office commented and has not yet signed."
}
```

## `statgrid`

Six headline figures: outlined tiles in 3 columns, 54 px value (34 px over 8 characters) and a 23 px label.

| field | type | meaning | cue |
|---|---|---|---|
| figures[] | array | {value, label, cue}; 1-9. | figures[].cue |
| lastRow | `center` (default) \| `left` | A partial last row (4, 5, 7 or 8 figures) is centred under the full rows; `left` keeps the template layout. Use full rows where you can: 3, 6 or 9 figures. | - |

```json
{
 "type": "statgrid",
 "eyebrow": "6 · Feedback",
 "headline": "What came back",
 "figures": [
  {
   "value": "3 of 4",
   "label": "regional offices responded"
  },
  {
   "value": "2",
   "label": "requirement lists signed"
  },
  {
   "value": "118",
   "label": "comments, each answered"
  },
  {
   "value": "$13.0M",
   "label": "filed over three years"
  },
  {
   "value": "$8.4M",
   "label": "below the original request"
  },
  {
   "value": "1",
   "label": "decision for the deputy minister"
  }
 ],
 "narration": "Three of four regional offices responded, and two signed their requirement lists. We answered one hundred and eighteen comments."
}
```

## `close`

Thank-you slide: navy, 240 px signature top left, 120 px "Thank you." and the hairline footer row.

| field | type | meaning | cue |
|---|---|---|---|
| headline | string | Default "Thank you." | headlineCue |
| footer | string | Footer text. | footerCue |

```json
{
 "type": "close",
 "headline": "Thank you.",
 "footer": "Rural Water Services, Ministry of Waterways",
 "narration": "Thank you. Please send your questions to the program office."
}
```
