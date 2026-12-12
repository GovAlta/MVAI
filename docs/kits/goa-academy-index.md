# goa-academy: screen index

Every screen the `goa-academy` kit draws (70 types). To use one, add a scene with `"type"` set to its name; **bold** fields are
required, the others are optional (the most used shown; the full list is in `schema`, the full field guide in the section of the same name).
Every scene also takes the common fields: `narration` (voiced word for word; the scene lasts as long as it), `duration` (seconds, for a
silent scene), `hold` (extra seconds after the narration), `id`, `ground` (board, paper, night, navy, spectrum), `accent` (blue, teal,
green, gold, coral, violet), `transition` (tab by default), `chapter` (a tick on the progress line) and `label`. Cue fields
(`headlineCue`, `cue` on items) take a phrase from that scene's narration.

## Lesson frame

Field guide: `docs/kits/goa-academy-frame.md`.

| screen | what it shows | fields |
|---|---|---|
| `course-open` | The series opener: Alberta AI Academy kicker, the course, the lesson title with a highlighter mark, a Lesson N of M tag and the instructor; the learning path draws across and the lesson's stop is ringed. | `course`, `lesson`, `lessons`, `title`, `instructor`, `kicker` |
| `lesson-title` | A lesson card on slate: a big lesson number that fills with the accent, the title, a subtitle and tags for length and level. | **title**, `number`, `subtitle`, `duration_label`, `level` |
| `objectives` | Learning objectives: a headline (default 'By the end of this lesson, you can') and 2-6 objectives; each ticks as it is said and its first word (the verb) is highlighted. | **items**, `headline` |
| `agenda` | The lesson's chapters as a vertical path with times; `current` (1-based) is highlighted and earlier chapters are ticked. | **items**, `headline`, `current` |
| `recap` | Key takeaways: 2-5 numbered cards; each card's `highlight` words get a highlighter mark. | **items**, `headline` |
| `lesson-end` | What's next: the next lesson, up to 3 short lines, course progress dots (lesson of lessons) and a call to action. | `headline`, `next`, `lesson`, `lessons`, `lines`, `cta` |
| `title` | A topic title card on graph paper: a mono kicker, the headline (its words rise as they are spoken), the coloured line bus that becomes the underline, a subtitle and the learning path. | **headline**, `kicker`, `subtitle`, `chip`, `icon` |
| `chapter` | A section break on slate: a big number in the accent and the chapter title with the coloured line bus; adds a tick to the whole-lesson progress line. | **title**, `number`, `subtitle` |
| `statement` | One big kinetic idea: the headline's words rise as they are spoken, highlight words take the accent, an accent bar grows beside it, a smaller support line follows. | **headline**, `kicker`, `support` |
| `punch` | A beat-cut title card for sizzles: big words slam in from alternating sides, each landing on a music beat (every 0.42 s without music), over colour blocks that wipe in behind them; spectrum bands race across on every bar. | `lines`, `headline`, `kicker`, `align` |

## Quiz

Field guide: `docs/kits/goa-agency-quiz.md`.

| screen | what it shows | fields |
|---|---|---|
| `quiz` | The question slide of the standard multiple-choice quiz: a question, 2-4 answer tiles that land in order, and a countdown (default 10 s) on a ring that empties and turns coral for the last three seconds, then "Time's up". | **question**, **options**, **answer**, `seconds`, `counter`, `kicker` |
| `quiz-answer` | The answer slide: the question and tiles of the quiz before it (or its own); the correct tile turns green with a check, the others dim with an optional note each, and the explanation rises. | `quiz`, `question`, `options`, `answer`, `explanation`, `notes`, `counter`, `kicker` |

## Teaching

Field guide: `docs/kits/goa-academy-learn.md`.

| screen | what it shows | fields |
|---|---|---|
| `knowledge-check` | A quiz question with 2-4 lettered options; a think-time ring counts down, then the correct option is marked, the others dim and a short explanation rises. | **question**, **options**, `kicker`, `answer`, `seconds`, `explanation`, `answerLabel` |
| `reflect` | A pause-and-reflect prompt: a calm question in large type, 1-3 optional prompts, an optional timer ring; dark ground by default. | **question**, `kicker`, `prompts`, `prompts_label`, `seconds`, `timer_label`, `done_label` |
| `try-it` | An exercise card: a task title, an estimated-minutes tag, 2-5 numbered steps that tick in order, an optional "what good looks like" line. | **title**, **steps**, `kicker`, `minutes`, `good`, `good_label` |
| `tip` | A callout box whose kind (tip, caution, policy, example) sets its icon and colour: a title and 1-3 lines, with an optional screenshot beside it. | `headline`, `kind`, `label_kind`, `title`, `lines`, `text`, `asset`, `caption` |
| `do-dont` | Two columns, Do (green check) and Don’t (coral x), 2-4 items each, landing alternately (do 1, don’t 1, do 2 ...). | **do**, **dont**, `headline`, `do_label`, `dont_label` |
| `case-study` | A scenario told in 4 labelled panels (Context, Challenge, Approach, Result) along a path; an optional metric in the Result panel. | `headline`, `kicker`, `context`, `challenge`, `approach`, `result`, `metric` |
| `scenario` | A decision point: the situation, 2-3 choices as branches; at the reveal the recommended one lights up with its consequence and the others show theirs dimmed. | **situation**, **choices**, `kicker`, `question`, `recommended`, `recommended_label`, `outcome_label` |
| `glossary` | 2-6 terms with short definitions in a grid (one column of rows for 2-3); terms land in order and the current one is highlighted. | **terms**, `headline` |
| `resources` | A reading list: up to 6 items, each with a type tag (Guide, Policy, Course, Tool), a title and where to find it (plain text). | **items**, `headline` |
| `module-map` | The course map: up to 8 modules along a path with their lessons as dots; completed, current and upcoming states; the current lesson ringed in gold. | **modules**, `headline`, `current_module`, `current_lesson`, `here_label`, `done_label`, `current_label`, `up_label` |

## AI skills

Field guide: `docs/kits/goa-academy-ai.md`.

| screen | what it shows | fields |
|---|---|---|
| `prompt` | A prompt typed into an input box with a caret at a readable speed, then the model's answer below (or beside) it; optional coloured underlines with tags for the parts of the prompt. | **prompt**, `headline`, `parts`, `answer`, `answer_mode`, `layout`, `tool`, `model` |
| `prompt-compare` | A weak and a strong prompt stacked, each with its short result; 2–4 numbered notes with leader lines say what changed; the strong card gets a green "Better" tag. | **weak**, **strong**, `headline`, `notes`, `better`, `better_label` |
| `code` | A code or JSON block in a dark editor panel with line numbers (JetBrains Mono); lines appear in order; optional highlighted line ranges with notes. | **code**, `headline`, `language`, `filename`, `start_line` |
| `instructor` | An instructor or guest speaker: portrait (or initials), name, role, organisation and a 1–2 line bio, as a card or as a lower-third band. | **name**, `headline`, `variant`, `role`, `organisation`, `bio`, `kicker`, `portrait`, `backdrop` |
| `demo-steps` | A screenshot in a browser or app frame on the right and a numbered step list on the left; as each step is cued it highlights and its region on the screenshot is boxed (the rest dims). | **asset**, **steps**, `headline`, `frame`, `url`, `title` |
| `ui-compare` | Two screenshots side by side (before and after, or two tools) in frames with titles, each with up to 3 numbered callouts. | **left**, **right**, `headline`, `frame` |
| `model-flow` | How a model request flows: input (prompt and files) → the model → output, with optional guard stations (an automatic check, human review); a signal travels through and each station lights on its cue. | **input**, **output**, `headline`, `model`, `guards` |
| `analogy` | A concept and an everyday comparison in two cards joined by "is like", then a strip on where the comparison breaks down. | **concept**, **analogy**, `headline`, `joiner`, `breaks`, `breaks_label` |

## Story

Field guide: `docs/kits/goa-agency-story.md`.

| screen | what it shows | fields |
|---|---|---|
| `bullets` | A headline and 2–6 points; each point's marker is a ring pad on a vertical bus that a signal travels down as points land. | **points**, `headline` |
| `icons` | A 2×2, 2×3 or 3×3 grid of feature cards (tinted icon, title, one line) that pop on their cues, wired by short traces. | **items**, `headline` |
| `quote` | A pull quote with attribution; big quote marks drawn as traces; the quote reveals line by line. | **quote**, `name`, `role` |
| `question` | A big question; after a beat it shrinks up and the answer punches in; a '?' chip flips to '!'. | **question**, `answer`, `detail` |
| `definition` | A dictionary entry: term, pronunciation and part of speech in mono, definition, example line, silkscreen tag. | **term**, **definition**, `pronunciation`, `part`, `example`, `tag` |
| `myth-fact` | A myth struck through by a red trace, then the fact rises with a green check pad. | **myth**, **fact**, `headline`, `mythLabel`, `factLabel` |
| `compare` | Two columns joined in the middle by a 'vs' chip on a bus; rows land alternately left, right. | **left**, **right**, `headline`, `vs` |
| `checklist` | Up to 7 items that tick off one by one (pad fills, check draws), with a status pill each and a progress ring. | **items**, `headline` |
| `people` | 2–5 role cards (portrait or icon in a circle, name, role, what they do) hung on a shared bus. | **people**, `headline` |
| `chat` | A conversation between a person and an AI agent; bubbles slide in, agent replies type out behind a cursor. | **messages**, `headline`, `agent`, `person` |

## Data

Field guide: `docs/kits/goa-agency-data.md`.

| screen | what it shows | fields |
|---|---|---|
| `big-number` | One hero stat that counts in with a spark, optional struck-through 'from' value above it. | **value**, `kicker`, `headline`, `note`, `source`, `prefix`, `suffix`, `decimals`, `unit`, `display` … |
| `stats` | 2–4 stats in a row on a bus; each pad lights and its number counts on its cue. | **items**, `kicker`, `headline`, `note`, `source`, `prefix`, `suffix`, `decimals`, `unit` |
| `bars` | Horizontal bars growing as thick traces from a vertical bus, values at the ends. | **items**, `kicker`, `headline`, `note`, `source`, `prefix`, `suffix`, `decimals`, `unit`, `max` |
| `columns` | Vertical columns growing from a baseline bus, optional dashed target line. | **items**, `kicker`, `headline`, `note`, `source`, `prefix`, `suffix`, `decimals`, `unit`, `max` … |
| `line` | 1–3 series drawn on like signal traces, pads at key points, optional annotation callout. | **series**, `kicker`, `headline`, `note`, `source`, `prefix`, `suffix`, `decimals`, `unit`, `labels` … |
| `donut` | Share-of-total ring drawn segment by segment, legend with shares, centre total. | **segments**, `kicker`, `headline`, `note`, `source`, `prefix`, `suffix`, `decimals`, `unit`, `total` … |
| `gauge` | Progress toward a goal: a semicircle of LED ticks that light up, the number in the middle. | **value**, **goal**, `kicker`, `headline`, `note`, `source`, `prefix`, `suffix`, `decimals`, `unit`, `display` … |
| `ranking` | Ranked list with rank badges on a bus, names, values and proportional bars. | **items**, `kicker`, `headline`, `note`, `source`, `prefix`, `suffix`, `decimals`, `unit`, `order` … |
| `waffle` | 'x in N' as a 10×10 grid of pads or a row of people, lighting in sequence. | **value**, `kicker`, `headline`, `note`, `source`, `prefix`, `suffix`, `decimals`, `unit`, `of` … |
| `before-after` | Two states side by side, a trace arrow between them and the change in a badge. | **before**, **after**, `kicker`, `headline`, `note`, `source`, `prefix`, `suffix`, `decimals`, `unit`, `change` |

## Time and process

Field guide: `docs/kits/goa-agency-time.md`.

| screen | what it shows | fields |
|---|---|---|
| `timeline` | A horizontal bus with up to 8 milestones; a signal travels along it and each pad lights as it arrives; labels alternate above and below; optional now marker. | **items**, `kicker`, `headline`, `now`, `nowLabel` |
| `roadmap` | 2-4 swimlanes that draw on, with items as chips placed along them; optional column heads and a now line. | **lanes**, `kicker`, `headline`, `columns`, `now`, `nowLabel` |
| `process` | 3-6 numbered step cards joined by traces; a signal passes from step to step as each lands. | **steps**, `kicker`, `headline`, `layout` |
| `cycle` | 3-6 stages as cards on an elliptical ring trace drawn clockwise, with a dot that hops to each stage on its cue and then orbits; centre label. | **stages**, `kicker`, `headline`, `centre`, `centreSub` |
| `funnel` | 3-6 stages as bars whose widths are proportional to their values, counts per stage, particles falling through and dropping out in proportion. | **stages**, `kicker`, `headline`, `rates` |
| `journey` | 3-7 touchpoints along a path with a mood curve above (chevron markers: up good, dash neutral, down bad); a pain point flagged in coral. | **touchpoints**, `kicker`, `headline`, `scaleTop`, `scaleBottom` |
| `agent-loop` | An AI agent's loop goal → plan → act (tools) → check → person approves (maroon human-in-the-loop gate) → done; the active step lights in turn, an optional loop back from check to plan. | **act**, `kicker`, `headline`, `goal`, `plan`, `check`, `gate`, `done`, `tools`, `retry` … |
| `countdown` | A date line and a number on rolling flip tiles ('32 days to go'), or value/unit pairs like an elapsed-time clock. | `kicker`, `headline`, `date`, `value`, `unit`, `units`, `note` |
| `phases` | 2-4 phases (before → during → after) with a headline and a line each; a progress trace fills across as each lands and stops in the current phase, which is emphasised. | **phases**, `kicker`, `headline`, `current`, `currentLabel` |

## Structure

Field guide: `docs/kits/goa-agency-structure.md`.

| screen | what it shows | fields |
|---|---|---|
| `architecture` | A layered stack (3-6 layers, top layer first) that builds from the bottom up; each layer a wide card with 1-5 component chips; vertical traces carry signals between layers. | **layers**, `kicker`, `headline`, `direction`, `focus` |
| `hub` | A central chip (the system) with 3-8 satellites (icon + label) in two columns, each wired by a PCB trace; signals flow in or out. | **center**, **satellites**, `kicker`, `headline`, `direction` |
| `network` | A relationship graph: up to 10 nodes and 16 edges, laid out on an ellipse or at given x/y; edges are traces with pulses. | **nodes**, `kicker`, `headline`, `edges`, `layout`, `focus` |
| `tree` | A hierarchy / org chart: a root and up to 3 levels (12 nodes max), orthogonal traces, branches grow top-down. | **root**, `kicker`, `headline` |
| `matrix` | A 2x2 quadrant with axis labels, quadrant titles and up to 8 items placed as chips at x/y; one item can be highlighted. | **items**, `kicker`, `headline`, `support`, `xAxis`, `yAxis`, `quadrants`, `focus` |
| `venn` | 2 or 3 overlapping rings drawn as spectrum traces, with titles, items in each region and a centre label. | **sets**, `kicker`, `headline`, `shared`, `centre` |
| `flow` | A left-to-right data flow: sources -> a system -> outcomes (1-5 each), traces fanning in and out with pulses passing through. | **sources**, **system**, **outcomes**, `kicker`, `headline`, `stage`, `sourcesTitle`, `outcomesTitle` |
| `map` | A map of Alberta with up to 12 places (pins drop with pads, numbered list with values on the left) and optional routes drawn as traces. | **places**, `kicker`, `headline`, `routes`, `valueLabel` |
| `layers` | One system as 3-5 stacked translucent sheets in an isometric view; sheets drop in compact, then spread apart like an exploded view; labels on the right. | **layers**, `kicker`, `headline` |
| `screen` | A laptop or phone showing a screenshot, with up to 4 numbered callouts: a box on a region of the screenshot, wired by a trace to a label outside the device. | `kicker`, `headline`, `device`, `asset`, `image`, `callouts` |

## App walkthrough

Field guide: `docs/kits/goa-kinetic-screen.md`.

| screen | what it shows | fields |
|---|---|---|
| `walk` | An app walkthrough on a screenshot or screen recording (from goa-kinetic), fitted between the Academy banner and the bar: a teal box follows what the voice names, the cursor glides and clicks, fields fill by typing, pages change. | **image**, `wipe`, `actions`, `cursor`, `cursorFrom`, `autoScroll`, `marking_pos`, `fit` |
