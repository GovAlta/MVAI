# goa-agency: time family

Scene types about time, process and change for the `goa-agency` kit (Agency 2026). They live in `engine/kits/goa-agency-time.js` and register with
`GOA_AGENCY.addScenes`; the schema fragment is `app/schemas/kits/goa-agency.time.json`. Every type is a clean content screen (no edge traces unless
`traces: true`): the circuit motif lives inside the diagram, where buses and connectors draw themselves on, a signal travels along them and reaches
each item on its cue, and pads light up as it arrives. After settling, pulses keep a little life on the traces.

**Common fields** (every type): `type`, `narration` or `duration`, `hold`, `id`, `label`, `ground`, `accent`, `transition`, `traces`, `chapter`, `highlight`,
`logo`, `rail`, `chrome`, plus `kicker`, `headline` and `headlineCue` (a top-left headline at x 144, y 150+, Inter 800 fitted 92 to 72 px). Content stays in
x 144..1776, y 150..960. Both themes work: agency-dark renders board as night.

**Cues**: an exact phrase from the scene's narration (`"word#2"` = its 2nd occurrence) or seconds from the scene start. List items without a cue spread
across the narration (and always land at least 1.1 s before the scene ends); list cues never go backwards.

**Text that does not fit** shrinks, then wraps, then the last line ends in an ellipsis with a warning (`window.__kitWarnings`: `<scene id>: ...`). Extra list items are dropped with a warning.

Types: [`timeline`](#timeline), [`roadmap`](#roadmap), [`process`](#process), [`cycle`](#cycle), [`funnel`](#funnel), [`journey`](#journey), [`agent-loop`](#agent-loop), [`countdown`](#countdown), [`phases`](#phases)

## timeline

A history or a plan as a horizontal bus. The bus draws in from the left edge as a signal travels along it; each milestone pad lights up (fill, spark) when the signal reaches it on its cue, and its label rises on a short stub, alternating above and below. With `now`, the lit bus stops there, a maroon `Now` marker pops, and later milestones stay hollow on a dashed bus. After settling, pulses loop along the lit part.

**When to use it.** Use for 3-8 dated events: a programme's history, a release plan, a policy's stages over years.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `kicker` | string | Mono caps line above the headline, in the accent |  |
| `headline` | string | Scene headline, Inter 800 top-left, fitted 92 to 72 px, up to 2 lines (1 for cycle, agent-loop, countdown, phases) |  |
| `headlineCue` | string or number | When this element appears | When the headline words start rising (default scene start + 0.3 s). |
| `items` (required) | array (max 8) | Milestones, left to right |  |
| `items[].date` | string | Mono caps date line |  |
| `items[].title` | string | Milestone title, 800, up to 2 lines |  |
| `items[].text` | string | One short line, 500 soft (2-3 lines max) |  |
| `items[].cue` | string or number | When this element appears | When the signal reaches this milestone. Uncued items spread across the narration and land by 1.1 s before the scene ends. |
| `now` | number | Where 'now' is: 1-based milestone number, fractions fall between milestones (e.g. 4.5). Later milestones are drawn hollow on a dashed bus |  |
| `nowLabel` | string | Text of the now marker (default 'Now') |  |
| `nowCue` | string or number | When this element appears | When the now marker pops (default when the signal reaches it). |

**Limits.** 1-8 items (more are dropped with a warning). Titles about 24 characters at full size with 6+ items, 36 with fewer; text about 32 characters.

Example:

```json
{
  "type": "timeline",
  "id": "tl",
  "duration": 8,
  "label": "T1 · Digital ID",
  "kicker": "Alberta.ca Account",
  "headline": "Six years of digital ID",
  "highlight": ["digital"],
  "narration": "It started in 2019 with a simple login. In 2021 we added identity checks. By 2023 a million Albertans had signed up. In 2025 came the mobile wallet. Today agents can act for you, and next year every ministry joins.",
  "now": 5,
  "items": [{"date": "2019", "title": "Single login", "text": "One account for twelve services", "cue": "2019"}, {"date": "2021", "title": "Verified identity", "text": "Driver's licence checks online", "cue": "2021"}, {"date": "2023", "title": "One million users", "text": "A quarter of adult Albertans", "cue": "2023"}, {"date": "2025", "title": "Mobile wallet", "text": "Credentials on your phone", "cue": "2025"}, {"date": "2026", "title": "Agents act for you", "text": "With your consent, logged", "cue": "Today"}, {"date": "2027", "title": "Every ministry", "text": "All 300 services on one ID", "cue": "next year"}]
}
```

## roadmap

Swimlanes (by horizon or team) drawn as traces that draw on in turn; items pop on their cues as chips placed along them. Optional column heads (quarters, seasons) with dashed separators; chips start at `col` and cover `span` columns. A maroon now line can cross every lane.

**When to use it.** Use for what ships when, by team or horizon (Now / Next / Later as lanes, or quarters as columns).

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `kicker` | string | Mono caps line above the headline, in the accent |  |
| `headline` | string | Scene headline, Inter 800 top-left, fitted 92 to 72 px, up to 2 lines (1 for cycle, agent-loop, countdown, phases) |  |
| `headlineCue` | string or number | When this element appears | When the headline words start rising (default scene start + 0.3 s). |
| `columns` | array (max 6) | Column heads along the top (e.g. quarters); item col/span refer to them |  |
| `lanes` (required) | array (max 4) | Swimlanes, top to bottom |  |
| `lanes[].label` (required) | string | Lane name, 800, up to 2 lines |  |
| `lanes[].color` | `purple` \| `blue` \| `lilac` \| `pink` \| `rose` \| `coral` \| `orange` \| `yellow` \| `green` \| `cyan` \| `maroon` \| `navy` | Lane colour (default spectrum) |  |
| `lanes[].cue` | string or number | When this element appears | When the lane draws on. Uncued items spread across the narration and land by 1.1 s before the scene ends. |
| `lanes[].items` | array (max 6) | Chips on this lane |  |
| `lanes[].items[].text` (required) | string | Chip text, 600, 1-2 lines |  |
| `lanes[].items[].col` | number | 1-based column where the chip starts (needs columns); without it chips spread evenly |  |
| `lanes[].items[].span` | number | Columns the chip covers (default 1) |  |
| `lanes[].items[].icon` | string | Lucide icon name (e.g. 'shield-check') |  |
| `lanes[].items[].cue` | string or number | When this element appears | When the chip pops. Uncued items spread across the narration and land by 1.1 s before the scene ends. |
| `now` | number | A maroon now line at this column position (needs columns; 1.5 = middle of column 1) |  |
| `nowLabel` | string | Now marker text (default 'Now') |  |
| `nowCue` | string or number | When this element appears | When the now line draws. |

**Limits.** 1-4 lanes, up to 6 chips each, up to 6 columns. Chip text fits on one line in its column width at 34 px (two lines in roomy lanes) before shrinking to 24 px.

Example:

```json
{
  "type": "roadmap",
  "id": "rm",
  "duration": 8,
  "label": "T2 · Roadmap",
  "kicker": "Wildfire services",
  "headline": "What ships when",
  "narration": "Three teams share one roadmap. Field teams get offline maps this spring and drone feeds by summer. Analytics adds spread models and a risk index. The public app gets alerts first, then evacuation routes.",
  "columns": ["Spring 2027", "Summer 2027", "Fall 2027", "Winter 2027"],
  "now": 1.5,
  "lanes": [{"label": "Field teams", "items": [{"text": "Offline maps", "col": 1, "cue": "offline maps"}, {"text": "Drone feeds", "col": 2, "span": 2, "icon": "radio", "cue": "drone feeds"}]}, {"label": "Analytics", "items": [{"text": "Spread models", "col": 1, "span": 2, "cue": "spread models"}, {"text": "Risk index", "col": 3, "cue": "risk index"}]}, {"label": "Public app", "items": [{"text": "Fire alerts", "col": 1, "icon": "bell", "cue": "alerts"}, {"text": "Evacuation routes", "col": 3, "span": 2, "cue": "evacuation routes"}]}]
}
```

## process

3-6 numbered step cards, left to right, joined by traces. A signal runs into step 1 from the left edge, then travels each connector so it arrives at the next step on its cue; the card pops, its badge sparks and the newest card is outlined in its colour. Five or more steps snake onto two rows (the second runs right to left, joined on the right). After settling, pulses run along the connectors.

**When to use it.** Use for an ordered procedure: how to apply, how a request is handled.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `kicker` | string | Mono caps line above the headline, in the accent |  |
| `headline` | string | Scene headline, Inter 800 top-left, fitted 92 to 72 px, up to 2 lines (1 for cycle, agent-loop, countdown, phases) |  |
| `headlineCue` | string or number | When this element appears | When the headline words start rising (default scene start + 0.3 s). |
| `steps` (required) | array (max 6) | Steps in order |  |
| `steps[].title` (required) | string | Step title, 800, up to 2 lines |  |
| `steps[].text` | string | Step detail, 500 soft, up to 4 lines (2 when snaking) |  |
| `steps[].icon` | string | Lucide icon name (e.g. 'shield-check') |  |
| `steps[].cue` | string or number | When this element appears | When the signal arrives and the card pops. Uncued items spread across the narration and land by 1.1 s before the scene ends. |
| `layout` | `row` \| `snake` | row: one row; snake: two rows, the second right to left. Default snake for 5+ steps |  |

**Limits.** 1-6 steps. Titles about 20 characters, text about 60 (row) or 40 (snake).

Example:

```json
{
  "type": "process",
  "id": "pr",
  "duration": 7,
  "label": "T3 · Permits",
  "kicker": "Development permits",
  "headline": "Four steps from idea to permit",
  "narration": "You apply online, a planner reviews your drawings, neighbours get a chance to comment, and the decision arrives in your inbox.",
  "steps": [{"title": "Apply online", "text": "Upload drawings and pay the fee in one visit", "icon": "laptop", "cue": "apply online"}, {"title": "Planner review", "text": "Checked against the land use bylaw", "icon": "clipboard-check", "cue": "planner"}, {"title": "Neighbour notice", "text": "21 days for comments", "icon": "users", "cue": "neighbours"}, {"title": "Decision", "text": "Sent to your inbox with conditions", "icon": "mail-check", "cue": "decision"}]
}
```

## cycle

Stages as cards on an elliptical ring trace drawn clockwise, each arc in its stage colour, with direction chevrons. A dot hops round the ring to each stage on its cue, then keeps orbiting and lights the card it passes. A centre label sits inside the ring.

**When to use it.** Use for a repeating loop: plan → act → check → learn, a seasonal cycle, a review loop.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `kicker` | string | Mono caps line above the headline, in the accent |  |
| `headline` | string | Scene headline, Inter 800 top-left, fitted 92 to 72 px, up to 2 lines (1 for cycle, agent-loop, countdown, phases) |  |
| `headlineCue` | string or number | When this element appears | When the headline words start rising (default scene start + 0.3 s). |
| `stages` (required) | array (max 6) | Stages clockwise from the top |  |
| `stages[].title` (required) | string | Stage name, 800, 1 line |  |
| `stages[].text` | string | Stage detail, 500 soft, up to 2 lines |  |
| `stages[].icon` | string | Lucide icon name (e.g. 'shield-check') |  |
| `stages[].cue` | string or number | When this element appears | When the stage pops and the dot reaches it. Uncued items spread across the narration and land by 1.1 s before the scene ends. |
| `centre` | string | Centre label, 800, up to 2 lines |  |
| `centreSub` | string | Small line under the centre label |  |
| `centreCue` | string or number | When this element appears | When the centre label rises. |

**Limits.** 3-6 stages (1-2 also draw). Titles one line, about 14 characters; text about 30 characters on two lines. The headline is one line.

Example:

```json
{
  "type": "cycle",
  "id": "cy",
  "duration": 8,
  "label": "T4 · Improve",
  "kicker": "Continuous improvement",
  "headline": "How a service gets better every month",
  "centre": "Monthly",
  "centreSub": "Service review loop",
  "narration": "Each month we plan a change, try it with real users, check the numbers, and learn what to keep.",
  "stages": [{"title": "Plan", "text": "Pick one pain point", "cue": "plan"}, {"title": "Act", "text": "Ship a small change", "cue": "try"}, {"title": "Check", "text": "Measure wait time and drop-off", "cue": "check"}, {"title": "Learn", "text": "Keep it, change it or drop it", "cue": "learn"}]
}
```

## funnel

Stages as centred bars whose widths are proportional to their values, growing from the centre on cue with the count running up; tapers join each bar to the next. Each label is wired to its bar by a thin trace. Particles fall through the funnel; each has a rank, and drops out sideways at the first stage whose share it exceeds, so the outflow matches the data.

**When to use it.** Use for conversion or attrition: applications → reviewed → approved, visits → completions.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `kicker` | string | Mono caps line above the headline, in the accent |  |
| `headline` | string | Scene headline, Inter 800 top-left, fitted 92 to 72 px, up to 2 lines (1 for cycle, agent-loop, countdown, phases) |  |
| `headlineCue` | string or number | When this element appears | When the headline words start rising (default scene start + 0.3 s). |
| `stages` (required) | array (max 6) | Stages from widest to narrowest |  |
| `stages[].label` (required) | string | Stage name, 700, up to 2 lines |  |
| `stages[].value` (required) | number or string | The stage's number; sets the bar width (proportional to the largest) |  |
| `stages[].display` | string | Count as shown (default the value with thousands separators); its first number counts up |  |
| `stages[].note` | string | Mono caps note under the label |  |
| `stages[].cue` | string or number | When this element appears | When the bar grows and the count runs. Uncued items spread across the narration and land by 1.1 s before the scene ends. |
| `rates` | boolean | true adds '% of previous' under each label (computed from the values) |  |

**Limits.** 1-6 stages. Values must be numbers (strings are parsed); the count is shown inside the bar when it fits, else to its right.

Example:

```json
{
  "type": "funnel",
  "id": "fn",
  "duration": 7,
  "label": "T5 · Grants",
  "kicker": "Community grants 2026",
  "headline": "From application to approval",
  "rates": true,
  "narration": "We received twelve thousand applications. Nine thousand were complete, five thousand were reviewed, and two thousand one hundred were approved.",
  "stages": [{"label": "Applications", "value": 12480, "cue": "received"}, {"label": "Complete", "value": 9120, "cue": "complete"}, {"label": "Reviewed", "value": 5040, "cue": "reviewed"}, {"label": "Approved", "value": 2130, "cue": "approved"}]
}
```

## journey

A user journey: touchpoints along a path at the bottom, a mood curve above (green at the top, coral at the bottom) through each touchpoint's score, with chevron markers (up good, dash neutral, down bad). A walker travels the path and the curve together and reaches each touchpoint on its cue. The pain point gets a coral marker, a halo and a flag with its note.

**When to use it.** Use for service design stories: where people are delighted and where they get stuck.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `kicker` | string | Mono caps line above the headline, in the accent |  |
| `headline` | string | Scene headline, Inter 800 top-left, fitted 92 to 72 px, up to 2 lines (1 for cycle, agent-loop, countdown, phases) |  |
| `headlineCue` | string or number | When this element appears | When the headline words start rising (default scene start + 0.3 s). |
| `touchpoints` (required) | array (max 7) | Touchpoints in order |  |
| `touchpoints[].label` (required) | string | Touchpoint name, 700, up to 2 lines |  |
| `touchpoints[].text` | string | One short line under it |  |
| `touchpoints[].score` (required) | number | Mood from -2 (bad) to 2 (good); 0 neutral |  |
| `touchpoints[].pain` | boolean | true flags this as the pain point (coral marker, halo and flag) |  |
| `touchpoints[].note` | string | Text on the pain flag |  |
| `touchpoints[].icon` | string | Lucide icon name (e.g. 'shield-check') |  |
| `touchpoints[].cue` | string or number | When this element appears | When the walker reaches this touchpoint. Uncued items spread across the narration and land by 1.1 s before the scene ends. |
| `scaleTop` | string | Label for the top of the mood scale (e.g. 'Delighted') |  |
| `scaleBottom` | string | Label for the bottom (e.g. 'Frustrated') |  |

**Limits.** 1-7 touchpoints, scores -2..2. Labels about 14 characters, text about 20, the flag note about 30.

Example:

```json
{
  "type": "journey",
  "id": "jr",
  "duration": 8,
  "label": "T6 · Journey",
  "kicker": "Renewing a health card",
  "headline": "One renewal, five moments",
  "scaleTop": "Delighted",
  "scaleBottom": "Frustrated",
  "narration": "The reminder email is welcome. Signing in is easy. Uploading a photo is where people get stuck. Payment is quick, and the card arrives in a week.",
  "touchpoints": [{"label": "Reminder", "text": "Email 60 days out", "score": 1, "cue": "reminder"}, {"label": "Sign in", "text": "Alberta.ca Account", "score": 2, "cue": "signing"}, {"label": "Photo upload", "text": "Rejected twice", "score": -2, "pain": true, "note": "40% retry the photo", "cue": "uploading"}, {"label": "Payment", "text": "Card or bank", "score": 0, "cue": "payment"}, {"label": "Card arrives", "text": "In 7 days", "score": 2, "cue": "arrives"}]
}
```

## agent-loop

An AI agent's loop as a row of nodes: goal → plan → act → check → approve (the maroon human-in-the-loop gate, double-bordered, with its pill) → done. A signal hops from node to node; the active node is outlined and pulses; earlier nodes keep a filled status pad. Tools hang off the act node (which carries the pink chip) as mono chips. With `retry`, a coral dashed loop runs back from check to plan and a signal runs back along it on `retryCue`.

**When to use it.** Use to explain how an agent works on a task, and where a person decides.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `kicker` | string | Mono caps line above the headline, in the accent |  |
| `headline` | string | Scene headline, Inter 800 top-left, fitted 92 to 72 px, up to 2 lines (1 for cycle, agent-loop, countdown, phases) |  |
| `headlineCue` | string or number | When this element appears | When the headline words start rising (default scene start + 0.3 s). |
| `goal` | string | Text in the goal node, 600, up to 4 lines; the node is drawn only when given |  |
| `plan` | string | Text in the plan node, 600, up to 4 lines; the node is drawn only when given |  |
| `act` (required) | string | Text in the act node, 600, up to 4 lines; the node is drawn only when given |  |
| `check` | string | Text in the check node, 600, up to 4 lines; the node is drawn only when given |  |
| `gate` | string | Text in the gate node, 600, up to 4 lines; the node is drawn only when given |  |
| `done` | string | Text in the done node, 600, up to 4 lines; the node is drawn only when given |  |
| `goalCue` | string or number | When this element appears | When the signal reaches the goal node. |
| `planCue` | string or number | When this element appears | When the signal reaches the plan node. |
| `actCue` | string or number | When this element appears | When the signal reaches the act node. |
| `checkCue` | string or number | When this element appears | When the signal reaches the check node. |
| `gateCue` | string or number | When this element appears | When the signal reaches the gate node. |
| `doneCue` | string or number | When this element appears | When the signal reaches the done node. |
| `tools` | array (max 5) | Tool names, shown as mono chips hanging off the act node |  |
| `retry` | string | Note on the loop back from check to plan (needs plan and check) |  |
| `retryCue` | string or number | When this element appears | When the loop back draws and a signal runs back. |
| `gateLabel` | string | Pill under the gate (default 'Human in the loop') |  |
| `names` | object | Override the mono node titles (defaults Goal, Plan, Act, Check, Approve, Done) |  |
| `names.goal` | string | Node title for goal |  |
| `names.plan` | string | Node title for plan |  |
| `names.act` | string | Node title for act |  |
| `names.check` | string | Node title for check |  |
| `names.gate` | string | Node title for gate |  |
| `names.done` | string | Node title for done |  |

**Limits.** Nodes are drawn only for the fields given (act is required); up to 5 tools. Node text about 40 characters with all six nodes.

Example:

```json
{
  "type": "agent-loop",
  "id": "al",
  "duration": 9,
  "label": "T7 · Agent",
  "kicker": "AI agent, road test booking",
  "headline": "How the agent books your road test",
  "narration": "The goal is a road test next week. The agent plans, then acts with its tools. It checks the result. The slot was taken, so it plans again. A clerk approves, and you are booked.",
  "goal": "Road test in Red Deer next week",
  "goalCue": "goal",
  "plan": "Find open slots near the applicant",
  "planCue": "plans",
  "act": "Query the scheduler, hold a slot",
  "actCue": "acts",
  "tools": ["scheduler.search", "calendar.hold", "notify.sms"],
  "check": "Slot still free? Licence class right?",
  "checkCue": "checks",
  "retry": "Slot taken: plan again",
  "retryCue": "taken",
  "gate": "Clerk confirms the booking",
  "gateCue": "clerk",
  "done": "Booked: Tue 9:40, SMS sent",
  "doneCue": "booked"
}
```

## countdown

A date line in maroon with the pink chip, then the number on navy flip tiles whose digits roll up like an odometer and settle on cue, pinned to a bus that runs out to both edges with pulses; the unit beside the tiles. Clock mode (`units`) shows value/unit groups with mono unit labels below.

**When to use it.** Use for 'Dec. 7 — 32 days to go', a deadline, or an elapsed time ('4 h 12 min 9 s').

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `kicker` | string | Mono caps line above the headline, in the accent |  |
| `headline` | string | Scene headline, Inter 800 top-left, fitted 92 to 72 px, up to 2 lines (1 for cycle, agent-loop, countdown, phases) |  |
| `headlineCue` | string or number | When this element appears | When the headline words start rising (default scene start + 0.3 s). |
| `date` | string | Date line in maroon with the pink chip |  |
| `dateCue` | string or number | When this element appears | When the date rises. |
| `value` | string or number | The number on the tiles (single mode); digits roll, other characters stay |  |
| `unit` | string | Words beside the tiles (e.g. 'days to go'), 800, up to 2 lines |  |
| `units` | array (max 4) | Clock mode: value/unit groups (replaces value/unit) |  |
| `units[].value` (required) | string or number | Digits for this group |  |
| `units[].unit` | string | Mono caps label under the group |  |
| `valueCue` | string or number | When this element appears | When the tiles start rolling. |
| `note` | string | Support line under the tiles, up to 2 lines |  |
| `noteCue` | string or number | When this element appears | When the note rises. |

**Limits.** Single value up to 6 characters; up to 4 unit groups of up to 4 digits. Unit text about 20 characters on two lines.

Example:

```json
{
  "type": "countdown",
  "id": "cd",
  "duration": 6,
  "label": "T8 · Countdown",
  "date": "Dec. 7, 2026",
  "value": "32",
  "unit": "days to go",
  "note": "Agency 2026 opens in Edmonton and Calgary",
  "narration": "December seventh. Thirty two days to go until Agency opens."
}
```

## phases

2-4 phases (before → during → after) as columns under a progress trace. Each phase rises on its cue and the trace fills to it; with `current`, the fill stops in the middle of the current phase, which gets a card in its colour and a maroon pill, and later phases are dimmed. Chevrons join the phases.

**When to use it.** Use for change stories: how a service worked, the transition, the result.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `kicker` | string | Mono caps line above the headline, in the accent |  |
| `headline` | string | Scene headline, Inter 800 top-left, fitted 92 to 72 px, up to 2 lines (1 for cycle, agent-loop, countdown, phases) |  |
| `headlineCue` | string or number | When this element appears | When the headline words start rising (default scene start + 0.3 s). |
| `phases` (required) | array (max 4) | Phases in order |  |
| `phases[].name` | string | Mono caps phase name (e.g. 'Before') |  |
| `phases[].headline` | string | Phase headline, 800, up to 3 lines |  |
| `phases[].text` | string | Short line, 500 soft, up to 4 lines |  |
| `phases[].icon` | string | Lucide icon name (e.g. 'shield-check') |  |
| `phases[].cue` | string or number | When this element appears | When the phase rises and the trace fills to it. Uncued items spread across the narration and land by 1.1 s before the scene ends. |
| `current` | integer | 1-based current phase: emphasised in a card with a maroon pill; later phases dimmed |  |
| `currentLabel` | string | Pill on the current phase (default 'We are here') |  |
| `currentCue` | string or number | When this element appears | When the current phase is emphasised (default after the last phase). |

**Limits.** 2-4 phases. Headlines about 24 characters (3 lines max), text about 70.

Example:

```json
{
  "type": "phases",
  "id": "ph",
  "duration": 8,
  "label": "T9 · Change",
  "kicker": "Moving to digital intake",
  "headline": "Before, during and after",
  "current": 2,
  "narration": "Before, every claim was paper. During the switch, both run side by side. After, claims are digital end to end.",
  "phases": [{"name": "Before", "headline": "Paper forms", "text": "Mailed, keyed in by hand, 14 days", "icon": "file-text", "cue": "Before"}, {"name": "During", "headline": "Side by side", "text": "Online and paper both accepted while staff train", "icon": "git-compare", "cue": "During"}, {"name": "After", "headline": "Digital end to end", "text": "Same-day decisions for simple claims", "icon": "zap", "cue": "After"}]
}
```
