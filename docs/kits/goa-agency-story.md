# goa-agency: story screens (narrative and text)

The story family of the Agency 2026 kit: ten narrative screens in `engine/kits/goa-agency-story.js`, added with `GOA_AGENCY.addScenes`. Schema fragment: `app/schemas/kits/goa-agency.story.json`.
All of them sit on a clean board (no edge traces unless `traces: true`); the circuit motif lives inside the diagrams: buses, stub traces, ring pads, chips and travelling signals. Content stays inside x 144..1776, y 150..900 under the kit chrome (Agency banner and label top-left, Alberta logo top-right, progress line at y 1030). Both themes work (agency-dark renders board as night).

**Rules for every story type**

- Common fields: `type`, `narration` (or `duration`), `hold`, `id`, `label`, `ground`, `accent`, `transition`, `traces`, `chapter`, `highlight`, `logo`, `rail`, `chrome`.
- Cues: an exact phrase from the scene's narration (`"word#2"` = 2nd occurrence) or seconds from the scene start. List items without a cue spread evenly across the narration; items never land before the headline.
- Text that does not fit is shrunk, then wrapped, then ellipsized; every ellipsis or dropped item adds `<scene id>: ...` to `window.__kitWarnings`.
- Icons are Lucide names (`"icon": "shield-check"`). Portraits are asset ids from `spec.assets`.

Types: [`bullets`](#bullets), [`icons`](#icons), [`quote`](#quote), [`question`](#question), [`definition`](#definition), [`myth-fact`](#myth-fact), [`compare`](#compare), [`checklist`](#checklist), [`people`](#people), [`chat`](#chat)

## bullets

A headline and 2–6 points. A vertical bus runs down the left; as each point lands a signal travels down to its ring pad, the pad lights (with its icon if given), sparks, and a stub trace leads to the text. After the last point a pulse keeps looping down the bus.

**When to use:** A short list of steps, features or things to bring; when the points are short sentences.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | Headline, 800 weight top-left, up to 2 lines (fitted 92..60 px) |  |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default scene start + 0.3 s. |
| `points` (required) | array | The points (a string or {text, icon, cue}) |  |
| `points[].text` (required) | string | Point text, 1–2 lines at 56..36 px |  |
| `points[].icon` | string | Lucide icon name, e.g. shield-check |  |
| `points[].cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration. |

**Limits:** Up to 6 points (more are dropped with a warning). Text size follows the row height (56..36 px); a point wraps to 2 lines when the rows are tall enough, else it ends in an ellipsis with a warning. Keep points under ~60 characters.

```json
{
 "type": "bullets",
 "duration": 7,
 "label": "U4 · How it works",
 "headline": "What the permit agent does for you",
 "highlight": [
  "agent"
 ],
 "narration": "The permit agent reads your application, checks it against the bylaw, flags anything missing and books your inspection.",
 "points": [
  {
   "text": "Reads your application in seconds",
   "icon": "file-text",
   "cue": "reads"
  },
  {
   "text": "Checks it against the municipal bylaw",
   "icon": "scale",
   "cue": "checks"
  },
  {
   "text": "Flags anything missing before you submit",
   "icon": "flag",
   "cue": "flags"
  },
  {
   "text": "Books your inspection on a date that suits you",
   "icon": "calendar-check",
   "cue": "books"
  }
 ]
}
```

## icons

A grid of feature cards: 1–2 items in a row, 3 in a row, 4 as 2×2, 5–6 as 3×2, 7–9 as 3×3. Each card has a tinted icon tile, a title and one line; cards pop on their cues and short double traces wire each card to its right neighbour and the card below.

**When to use:** Features of a service, a set of tools, what a program includes.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | Headline, 800 weight top-left, up to 2 lines (fitted 92..60 px) |  |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default scene start + 0.3 s. |
| `items` (required) | array | Cards in reading order; 4 → 2×2, 5–6 → 3×2, 7–9 → 3×3 |  |
| `items[].title` (required) | string | Card title, 800 weight |  |
| `items[].text` | string | One line under the title (wraps to 2) |  |
| `items[].icon` | string | Lucide icon name, e.g. shield-check |  |
| `items[].cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration. |

**Limits:** Up to 9 items. Title ≤ 32 characters (2 lines in 2-column layouts, 1 in 3-column), line ≤ 64 (2 lines).

```json
{
 "type": "icons",
 "duration": 7,
 "label": "U6 · Features",
 "headline": "One digital ID, many services",
 "narration": "Alberta.ca Account works for health, licences, benefits and school records.",
 "items": [
  {
   "icon": "heart-pulse",
   "title": "Health records",
   "text": "See your immunizations and lab results",
   "cue": "health"
  },
  {
   "icon": "car",
   "title": "Licences",
   "text": "Renew a driver's licence or registration",
   "cue": "licences"
  },
  {
   "icon": "hand-coins",
   "title": "Benefits",
   "text": "Apply once, track every payment",
   "cue": "benefits"
  },
  {
   "icon": "graduation-cap",
   "title": "School records",
   "text": "Request transcripts for post-secondary",
   "cue": "school"
  }
 ]
}
```

## quote

A pull quote. Two quote marks drawn as circuit traces (a filled pad with a tail) draw on, then the quote reveals line by line; highlight words get the accent and a marker sweep. The attribution (name, role) comes in on a short trace.

**When to use:** A testimonial, a principle, a line from a mandate letter (fictional people only in examples).

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `quote` (required) | string | The quote, 700 weight, up to 5 lines (fitted 80..46 px) |  |
| `name` | string | Who said it |  |
| `role` | string | Their role (mono caps) |  |
| `attributionCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default: after the last quote line (spread). |

**Limits:** Quote ≤ 280 characters, 5 lines at 80..46 px. Name ≤ 50, role ≤ 70.

```json
{
 "type": "quote",
 "duration": 8,
 "label": "U8 · Voices",
 "quote": "The agent didn't replace our inspectors. It gave them back the two hours a day they used to spend on paperwork.",
 "highlight": [
  "two",
  "hours"
 ],
 "name": "Dana Whitford",
 "role": "Permit services lead, fictional municipality",
 "narration": "The agent didn't replace our inspectors. It gave them back the two hours a day they used to spend on paperwork."
}
```

## question

A big question with a pink '?' chip that pulses while it waits. At the answer cue the question shrinks up and fades to the soft ink, the chip flips over to a green '!', and the answer punches in, with an optional detail line and a bus trace from the chip.

**When to use:** FAQ moments, rhetorical setups, 'can an agent decide for me?' style questions.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `question` (required) | string | The question, up to 3 lines (fitted 112..66 px) |  |
| `answer` | string | The answer, up to 3 lines (fitted 100..58 px) |  |
| `detail` | string | A supporting line under the answer, up to 3 lines |  |
| `answerCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default 48% of the narration (at least 1.6 s). |

**Limits:** Question ≤ 120 characters (3 lines), answer ≤ 110 (3 lines), detail ≤ 180 (3 lines). Without an answer, the question simply holds.

```json
{
 "type": "question",
 "duration": 7,
 "label": "U9",
 "question": "Can an AI agent approve my permit?",
 "answer": "No. A person makes every decision.",
 "highlight": [
  "person"
 ],
 "detail": "The agent prepares the file and explains its reasoning; an inspector signs off.",
 "answerCue": "No",
 "narration": "Can an AI agent approve my permit? No. A person makes every decision. The agent prepares the file and an inspector signs off."
}
```

## definition

A dictionary entry: a silkscreen tag, the term typed in letter by letter behind a cursor, pronunciation in mono and the part of speech in a pill, a rule trace, then the numbered definition and an example in quotation marks with an accent bar.

**When to use:** Glossary moments: introduce a term before using it (agent, interoperability, digital ID).

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `term` (required) | string | The term, 900 weight, one line (fitted 156..84 px) |  |
| `pronunciation` | string | Pronunciation, mono |  |
| `part` | string | Part of speech, in a pill (noun, verb …) |  |
| `definition` (required) | string | The definition, up to 4 lines |  |
| `example` | string | An example sentence, shown in quotation marks, up to 2 lines |  |
| `tag` | string | Silkscreen tag above the term (default 'Definition'; empty string hides it) |  |
| `termCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default scene start + 0.3 s. |
| `definitionCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default + 1.2 s (at least term + 0.6 s). |
| `exampleCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default 62% of the narration. |

**Limits:** Term ≤ 28 characters on one line (156..84 px). Definition ≤ 240 (4 lines), example ≤ 140 (2 lines).

```json
{
 "type": "definition",
 "duration": 7,
 "label": "U10 · Glossary",
 "term": "Agent",
 "pronunciation": "/ˈeɪ·dʒənt/",
 "part": "noun",
 "definition": "Software that plans a series of steps toward a goal, uses tools to carry them out, and checks its own work before handing back.",
 "example": "The intake agent gathered the forms, filled the gaps and booked the inspection.",
 "definitionCue": "software",
 "exampleCue": "for",
 "narration": "Agent. Software that plans steps toward a goal, uses tools, and checks its own work. For example, an intake agent that books your inspection."
}
```

## myth-fact

A myth with a red ring pad and 'Myth' pill; at the strike cue a red trace strikes through each line, the pad gets an ×, and the myth dims. A link trace runs down to a green check pad and the fact rises in 800 weight.

**When to use:** Correcting a misconception (privacy, AI, eligibility rules).

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | Optional one-line headline |  |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default scene start + 0.3 s. |
| `myth` (required) | string | The myth, up to 3 lines |  |
| `fact` (required) | string | The fact, up to 3 lines |  |
| `mythLabel` | string | Pill over the myth (default 'Myth') |  |
| `factLabel` | string | Pill over the fact (default 'Fact') |  |
| `mythCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default after the headline / + 0.3 s. |
| `strikeCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default 36% of the narration. |
| `factCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default 52% of the narration (at least strike + 0.5 s). |

**Limits:** Myth ≤ 140 characters, fact ≤ 160, 3 lines each. Optional one-line headline ≤ 60.

```json
{
 "type": "myth-fact",
 "duration": 7,
 "label": "U11",
 "myth": "AI agents send your health records to servers outside Canada.",
 "fact": "Protected health data stays in Canadian data centres, and every access is logged.",
 "highlight": [
  "Canadian"
 ],
 "strikeCue": "myth",
 "factCue": "in",
 "narration": "You may have heard that agents send your health records abroad. That is a myth. In fact, protected data stays in Canada."
}
```

## compare

Two columns (title with icon and coloured rule, 2–5 row cards with optional icons) joined in the middle by a bus and a pink 'vs' chip. Rows slide in from the outside alternately (left 1, right 1, left 2 …) and connect to the bus with short stub traces.

**When to use:** Before / after, old / new, option A / option B.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | Headline, 800 weight top-left, up to 2 lines (fitted 92..60 px) |  |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default scene start + 0.3 s. |
| `left` (required) | object | Left column |  |
| `left.title` (required) | string | Column title |  |
| `left.icon` | string | Lucide icon name, e.g. shield-check |  |
| `left.rows` (required) | array | 2–5 rows (a string or {text, icon, cue}) |  |
| `left.rows[].text` (required) | string | Row text, 1–2 lines |  |
| `left.rows[].icon` | string | Lucide icon name, e.g. shield-check |  |
| `left.rows[].cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration. |
| `right` (required) | object | Right column |  |
| `right.title` (required) | string | Column title |  |
| `right.icon` | string | Lucide icon name, e.g. shield-check |  |
| `right.rows` (required) | array | 2–5 rows (a string or {text, icon, cue}) |  |
| `right.rows[].text` (required) | string | Row text, 1–2 lines |  |
| `right.rows[].icon` | string | Lucide icon name, e.g. shield-check |  |
| `right.rows[].cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration. |
| `vs` | string | Chip text (default 'vs') |  |

**Limits:** Up to 5 rows per side; row text ≤ 70 characters (2 lines at 42..28 px). Column titles one line.

```json
{
 "type": "compare",
 "duration": 8,
 "label": "U12 · Before and after",
 "headline": "Booking a road test",
 "vs": "vs",
 "left": {
  "title": "Before",
  "icon": "clock",
  "rows": [
   {
    "text": "Phone line, 40-minute wait",
    "icon": "phone"
   },
   {
    "text": "Paper form at the registry",
    "icon": "file"
   },
   {
    "text": "Results by mail in two weeks",
    "icon": "mail"
   }
  ]
 },
 "right": {
  "title": "With the agent",
  "icon": "bot",
  "rows": [
   {
    "text": "Book in a chat, any time",
    "icon": "message-circle"
   },
   {
    "text": "Form filled from your account",
    "icon": "user-check"
   },
   {
    "text": "Results on your phone the same day",
    "icon": "smartphone"
   }
  ]
 },
 "narration": "Before, booking a road test meant a phone line, a paper form and results by mail. With the agent you book in a chat, the form fills itself and results arrive the same day."
}
```

## checklist

Up to 7 rows on a quiet bus. Each item ticks on its cue: the pad fills green and a check draws (warn: orange with '!'; todo: stays a dashed empty pad), the row flashes, the status pill appears. A progress ring on the right fills and its count bumps with each tick; the ring sparks when every tickable item is done.

**When to use:** Readiness, compliance or launch checklists; requirements met so far.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | Headline, 800 weight top-left, up to 2 lines (fitted 92..60 px) |  |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default scene start + 0.3 s. |
| `items` (required) | array | Items (a string or {text, status, state, cue}) |  |
| `items[].text` (required) | string | Item text, one line |  |
| `items[].status` | string | Status pill, mono caps (e.g. Approved) |  |
| `items[].state` | `done` \| `warn` \| `todo` | done ticks (default), warn fills orange with '!', todo stays an empty dashed pad |  |
| `items[].cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration. |

**Limits:** Up to 7 items, one line each (44..30 px, ≤ 56 characters), status ≤ 14 characters.

```json
{
 "type": "checklist",
 "duration": 8,
 "label": "U13 · Readiness",
 "headline": "Before an agent goes live",
 "narration": "Before an agent goes live we check privacy, security, accessibility, bias testing, a human fallback, plain language, and the public notice.",
 "items": [
  {
   "text": "Privacy impact assessment",
   "status": "Approved",
   "cue": "privacy"
  },
  {
   "text": "Security review",
   "status": "Passed",
   "cue": "security"
  },
  {
   "text": "Accessibility (WCAG 2.2 AA)",
   "status": "Passed",
   "cue": "accessibility"
  },
  {
   "text": "Bias and fairness testing",
   "status": "Flagged",
   "state": "warn",
   "cue": "bias"
  },
  {
   "text": "A person can always take over",
   "status": "Done",
   "cue": "human"
  },
  {
   "text": "Plain-language answers",
   "status": "Done",
   "cue": "plain"
  },
  {
   "text": "Public notice published",
   "status": "Pending",
   "state": "todo",
   "cue": "public"
  }
 ]
}
```

## people

2–5 role cards in a row hung on a shared bus: a circle with the portrait (spec.assets id, cropped), the icon, or the initials; the name, a mono role tag and what they do. Each card rises on its cue and drops a trace onto the bus; signals run along the bus and up into the cards.

**When to use:** Who does what: roles in a process, the team behind a service, a response cell.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | Headline, 800 weight top-left, up to 2 lines (fitted 92..60 px) |  |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default scene start + 0.3 s. |
| `people` (required) | array | People or roles |  |
| `people[].name` (required) | string | Name or role title |  |
| `people[].role` | string | Short role tag (mono caps) |  |
| `people[].text` | string | What they do, up to 4 lines |  |
| `people[].icon` | string | Lucide icon name, e.g. shield-check |  |
| `people[].portrait` | string | Asset id from spec.assets, cropped into a circle (wins over icon) |  |
| `people[].cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration. |

**Limits:** Up to 5 people. Name ≤ 36 characters (2 lines), role ≤ 30 (2 lines), text ≤ 120 (4 lines). Portraits are photos or generated avatars of fictional people.

```json
{
 "type": "people",
 "duration": 7,
 "label": "U14 · Team",
 "headline": "Who keeps the agent honest",
 "narration": "Three people keep the agent honest: the service owner, the privacy officer and the front-line inspector.",
 "people": [
  {
   "name": "Service owner",
   "role": "Accountable",
   "text": "Decides what the agent may do and signs off each change.",
   "portrait": "p1",
   "cue": "service"
  },
  {
   "name": "Privacy officer",
   "role": "Oversight",
   "text": "Reviews the data it touches and audits the logs monthly.",
   "portrait": "p2",
   "cue": "privacy"
  },
  {
   "name": "Inspector",
   "role": "Front line",
   "text": "Makes every final decision and flags mistakes.",
   "icon": "hard-hat",
   "cue": "inspector"
  }
 ]
}
```

## chat

A conversation: person bubbles (accent fill) slide in from the right with a person glyph; agent bubbles (notched PCB card) slide in from the left beside a small chip avatar wired to the bubble, show typing dots, then type the reply out behind a cursor. A long conversation scrolls up smoothly as it grows.

**When to use:** Demonstrating an AI agent or a digital service conversation.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | Optional one-line headline |  |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Default scene start + 0.3 s. |
| `agent` | string | Agent name over its bubbles (mono caps) |  |
| `person` | string | Person name over their bubbles (mono caps) |  |
| `messages` (required) | array | Messages in order; a long conversation scrolls |  |
| `messages[].from` (required) | `person` \| `agent` | Who speaks |  |
| `messages[].text` (required) | string | Message text, up to 6 lines |  |
| `messages[].cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration. |

**Limits:** Up to 6 messages, ≤ 240 characters (6 lines) each. Typing speed ~55 characters/s, always finished before the next message's cue.

```json
{
 "type": "chat",
 "duration": 10,
 "label": "U15 · Demo",
 "agent": "Road test agent",
 "person": "Resident",
 "narration": "A resident asks to book a road test. The agent finds a slot in Red Deer, confirms the licence class, and books it.",
 "messages": [
  {
   "from": "person",
   "text": "Can I book my class 5 road test for next week?",
   "cue": "resident"
  },
  {
   "from": "agent",
   "text": "Yes. The first opening near you is Tuesday at 10:30 in Red Deer. Shall I book it?",
   "cue": "finds"
  },
  {
   "from": "person",
   "text": "Yes please.",
   "cue": "confirms"
  },
  {
   "from": "agent",
   "text": "Booked. Your confirmation is RT-4821, and a reminder will reach your phone the day before.",
   "cue": "books"
  }
 ]
}
```

## picture

One large picture (a storybook illustration, a photo or a video asset) on one side of the frame, in a rounded frame, and the words on the other side: kicker, headline (words rise as spoken, `highlight` works), subtitle and up to four note cards, each wired to the picture by a short trace. The picture rises in once and then stays still: no zoom, push or drift. Two `picture` scenes in a row with the same `image` and `side` keep the picture in place (the transition becomes a cut and the picture does not re-enter), so a run of them changes only the words.

**Use it for:** a person's story (who they are, what they want, what blocks them); any scene where one picture carries it. With no notes it is an opening card.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `image` (required) | asset id | The picture: an image or a video asset from the spec's `assets`. Any shape from 2:3 to 16:9: portrait and square pictures take the full height of the content zone, a wide one takes the top of its column | |
| `side` | left \| right | Which side the picture takes (default right) | |
| `fit` | cover \| contain | cover (default) fills the frame, cropped round `focus`; contain shows the whole picture on the field colour | |
| `focus` | [x, y] | Focal point as fractions of the image (default [0.5, 0.35]); cover crops round it so a face is never cut | |
| `name` | string | Name plate on the picture's lower edge | |
| `tags` | array of strings | Up to three short mono tags on the plate ("Single mum · Calgary"); they wrap between tags, never inside one | |
| `credit` | string | A small credit line on the plate ("Jasmine is fictional") | |
| `kicker`, `headline`, `highlight` | | As on the other screens | `headlineCue` |
| `subtitle` | string | A line under the headline, up to three lines | |
| `notes` | array | Up to four cards, wired to the picture | |
| `notes[].text` | string | Up to two lines (about 60 characters) | |
| `notes[].tone` | question \| gain \| goal | question: a pain point, coral with a "?" pad; gain: what the person gets, green with a check pad; goal (default): neutral, in the scene accent (its `icon`, else its number) | |
| `notes[].icon` | string | Lucide icon name, for a goal note | |
| `notes[].cue` | phrase or seconds | When the note rises | exact phrase / `word#2` / seconds |

**Limits:** headline ≤ 3 lines, subtitle ≤ 3 lines, notes ≤ 4 (text ≤ 80 characters, 2 lines), tags ≤ 3 (≤ 40 characters each), credit ≤ 60 characters. A run of picture scenes keeps the picture only while `image` and `side` stay the same.
