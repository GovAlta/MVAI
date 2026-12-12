# goa-academy: learn screens (teaching)

The learn family of the Alberta AI Academy kit: ten teaching screens for long-form lessons in `engine/kits/goa-academy-learn.js`, added with `GOA_ACADEMY.addScenes`. Schema fragment: `app/schemas/kits/goa-academy.learn.json` (merged into `goa-academy.schema.json` by `scripts/make_academy_schema.py`). Example spec: `scripts/agency-lab/academy/learn.json`.
They share the academy look (Plus Jakarta Sans, graph-paper board, slate board in dark mode, the Alberta palette, highlighter marks and mono tags) and sit in the content box (x 144..1776, y 150..1000) under the academy banner and above the caption bar. Both themes work: `academy-dark` renders board as night and paper as navy.

**Rules for every learn type**

- Common fields: `type`, `narration` (or `duration`), `hold`, `id`, `label`, `ground`, `accent`, `transition`, `chapter`, `highlight`, `logo`, `rail`, `chrome`, plus `headline` / `headlineCue` where a type draws a headline.
- Cues: an exact phrase from the scene's narration (`"word#2"` = 2nd occurrence) or seconds from the scene start. List items without a cue spread across the narration; items always land in written order (`R.spread`).
- Nothing that holds text scales: things slide in with a small overshoot and fade. Every box is sized from its wrapped text; a row of boxes shares one text size; when space is short all sizes step down together. A single word too long for its box shrinks on its own.
- Text that still does not fit ends in an ellipsis; every ellipsis, dropped item, unknown kind, missing asset or timing problem adds `<scene id>: ...` to `window.__kitWarnings`.
- Icons are built in (Lucide outlines drawn as paths), so these screens need no icon assets. Screenshots are asset ids from `spec.assets`.

Types: [`knowledge-check`](#knowledge-check), [`reflect`](#reflect), [`try-it`](#try-it), [`tip`](#tip), [`do-dont`](#do-dont), [`case-study`](#case-study), [`scenario`](#scenario), [`glossary`](#glossary), [`resources`](#resources), [`module-map`](#module-map)

## knowledge-check

A quiz moment. A mono tag and the question land; the options rise in order as lettered tiles (A-D); a think-time ring beside the question counts the `seconds` down. At the reveal the ring turns green with a check, the correct tile turns green with a check badge in place of its letter, the wrong tiles dim, and the explanation rises in a green box under the tiles.

**When to use:** After a section, to make the learner recall one idea before you move on. Script it as: question, the options, "take five seconds", pause, then the answer. Give the scene `hold` (or a narration pause) at least as long as `seconds`.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `kicker` | string | Tag above the question (default 'Knowledge check'; '' hides it) |  |
| `question` (required) | string | The question, 800 weight, up to 3 lines (fitted 76..44 px) |  |
| `questionCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `options` (required) | array | The options, lettered A-D (a string or {text, correct, cue}) |  |
| `options[].text` (required) | string | Option text, up to 3 lines |  |
| `options[].correct` | boolean | This is the right answer |  |
| `options[].cue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration (in written order). |
| `answer` | integer or string | The correct option: a letter ('B') or its 1-based number (else the option with correct: true) |  |
| `seconds` | number | Think time in seconds (default 5); the ring counts it down after the last option lands |  |
| `revealCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `explanation` | string | Why the answer is right; rises in a green box after the reveal (up to 3 lines) |  |
| `answerLabel` | string | Label before the letter in the explanation box (default 'Answer') |  |

**Limits:** 2-4 options (more are dropped with a warning). Question up to 3 lines (76..44 px); options share one size (46..24 px, up to 3 lines); explanation up to 3 lines. When `revealCue` is missing the reveal comes `seconds` after the last option lands; if that is past the scene end the reveal is pulled in and a warning says how much `hold` to add. No correct option = no mark, with a warning.

```json
{
 "type": "knowledge-check",
 "duration": 14,
 "seconds": 5,
 "revealCue": 9.5,
 "narration": "Which part of a prompt tells the model who it should act as? Is it the task, the role, the context or the format? Take five seconds. The answer is the role, and it sets the voice and the point of view.",
 "question": "Which part of a prompt tells the model who it should act as?",
 "options": [
  "The task",
  {
   "text": "The role",
   "correct": true
  },
  "The context",
  "The format"
 ],
 "explanation": "The role sets the voice and point of view, for example \"You are a policy writer for a ministry\"."
}
```

## reflect

A calm pause. On a dark ground by default (night). A gold mono tag, the question in large type word by word, an optional "Things to consider" list of 1-3 prompts (slower, gentler entrances than other screens), and an optional gold timer ring on the right that counts down `seconds` (m:ss from one minute) and reads Done at the end.

**When to use:** Between sections of a long lesson, to let learners connect the idea to their own work. Keep the question personal and open.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `kicker` | string | Tag above the question (default 'Pause and reflect'; '' hides it) |  |
| `question` (required) | string | The question, up to 3 lines (fitted 100..56 px) |  |
| `questionCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `prompts` | array | Things to consider (a string or {text, cue}) |  |
| `prompts[].text` (required) | string | Prompt |  |
| `prompts[].cue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration (in written order). |
| `prompts_label` | string | Label over the prompts (default 'Things to consider') |  |
| `seconds` | number | Optional timer ring; counts down from the timerCue (default: after the last prompt) |  |
| `timerCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `timer_label` | string | Label under the count (default 'Pause') |  |
| `done_label` | string | Label when the timer ends (default 'Done') |  |

**Limits:** Question up to 3 lines (100..56 px; narrower when a timer is shown); 1-3 prompts (more dropped), each up to 2 lines at one shared size (40..26 px). A timer that runs past the scene end adds a warning (add `hold`).

```json
{
 "type": "reflect",
 "duration": 14,
 "seconds": 6,
 "timerCue": 7,
 "narration": "Pause for a moment. Think about the last request you sent to a colleague. What did they need to know that you left out? Who was it for, and what did they need to decide?",
 "question": "Think of the last request you sent a colleague. What did they need to know that you left out?",
 "prompts": [
  {
   "text": "Who was the work for?",
   "cue": 4
  },
  {
   "text": "What did they need to decide?",
   "cue": 5
  },
  {
   "text": "What would a good answer have looked like?",
   "cue": 6
  }
 ]
}
```

## try-it

An exercise card on the board: a "Try it" tag and a minutes tag in the header, the task title, 2-5 numbered steps in coloured rings that land in order and tick green one by one, and an optional "What good looks like" box with a target icon.

**When to use:** When the learner should stop the video and do something. Narrate the steps in order; each step ticks as the next one is introduced.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `kicker` | string | Tag top-left in the card (default 'Try it') |  |
| `title` (required) | string | Task title, up to 2 lines (fitted 64..40 px) |  |
| `titleCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `minutes` | number or string | Estimated time: a number ('About 10 min') or your own text ('15-20 min') |  |
| `steps` (required) | array | The steps (a string or {text, cue, tickCue}); each ticks when the next one lands, the last one a second after it lands |  |
| `steps[].text` (required) | string | Step text, up to 2 lines |  |
| `steps[].cue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration (in written order). |
| `steps[].tickCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `good` | string | What good looks like (up to 2 lines) |  |
| `goodCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `good_label` | string | Label over the good line (default 'What good looks like') |  |

**Limits:** 2-5 steps (more dropped), each up to 2 lines at one shared size (40..24 px); title up to 2 lines (64..40 px); good line up to 2 lines. The card height comes from its content; when it would pass the bottom all sizes step down together. Ticks and the good line are pulled inside the scene if they would land after it.

```json
{
 "type": "try-it",
 "duration": 12,
 "minutes": 10,
 "narration": "Now try it yourself. Pick a short document you use often. Write a prompt with all four parts. Run it and read the answer. Then fix one part of the prompt and run it again.",
 "title": "Rewrite a vague request into a strong prompt",
 "steps": [
  {
   "text": "Pick a short document you use often, such as a briefing note",
   "cue": "Pick"
  },
  {
   "text": "Write a prompt with a role, a task, context and a format",
   "cue": "Write"
  },
  {
   "text": "Run it and read the whole answer before you judge it",
   "cue": "Run"
  },
  {
   "text": "Change one part of the prompt and compare the two answers",
   "cue": "fix"
  }
 ],
 "good": "The second answer needs fewer edits, and you can say which change made the difference."
}
```

## tip

A callout box tinted by its `kind`: tip (gold lightbulb), caution (coral warning triangle), policy (violet landmark), example (teal document). A round icon, the kind label in mono caps, a title, and 1-3 lines that land in order. With `asset` the callout takes the left 820 px and the screenshot slides in on the right in a rounded frame, with an optional mono caption; without it the callout spans the content width. Vertically centred.

**When to use:** For a short practical tip, a caution, a policy reminder or a worked example, especially beside a screenshot of the tool being taught.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | Headline, 800 weight top-left, up to 2 lines (fitted 84..56 px); optional |  |
| `headlineCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `kind` | tip \| caution \| policy \| example | tip = gold lightbulb, caution = coral warning, policy = violet landmark, example = teal document (default tip) |  |
| `label_kind` | string | Replaces the kind label (Tip, Caution, Policy, Example) |  |
| `title` | string | Callout title, up to 2 lines |  |
| `lines` | array | 1-3 lines, each up to 3 lines when wrapped (a string or {text, cue}) |  |
| `lines[].text` (required) | string | Line |  |
| `lines[].cue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration (in written order). |
| `text` | string | A single line (instead of lines) |  |
| `asset` | string | Optional screenshot: an id from the spec assets, drawn to the right |  |
| `assetCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `caption` | string | Mono caption under the screenshot |  |

**Limits:** 1-3 lines (more dropped), each up to 3 wrapped lines at one shared size (38..22 px); title up to 2 lines. An unknown kind is drawn as a tip, and a missing asset draws the callout alone; both add a warning. Optional `headline` above the callout.

```json
{
 "type": "tip",
 "duration": 8,
 "kind": "tip",
 "asset": "prompt-shot",
 "caption": "Example workspace (fictional)",
 "narration": "A tip. Put each part of the prompt on its own line. It is easier for you to check, and easier for the model to follow.",
 "title": "Give each part its own line",
 "lines": [
  "Start each line with its label: Role, Task, Context, Format.",
  "You can see at a glance if a part is missing."
 ]
}
```

## do-dont

Two columns, Do (green check disc) and Don’t (coral x disc), each with a coloured rule. Items land alternately (do 1, don’t 1, do 2 ...) as tinted cards, Do cards sliding in from the left and Don’t cards from the right. Cards in the same row share one height; all items share one text size.

**When to use:** To contrast good and poor habits side by side: prompt habits, data handling, checking answers.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | Headline, 800 weight top-left, up to 2 lines (fitted 84..56 px); optional |  |
| `headlineCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `do` (required) | array | Do items (a string or {text, cue}) |  |
| `do[].text` (required) | string | Item |  |
| `do[].cue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration (in written order). |
| `dont` (required) | array | Don't items |  |
| `dont[].text` (required) | string | Item |  |
| `dont[].cue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration (in written order). |
| `do_label` | string | Column title (default 'Do') |  |
| `dont_label` | string | Column title (default 'Don’t') |  |

**Limits:** Up to 4 items per column (more dropped), each up to 3 lines (40..24 px). Columns may have different lengths. Optional `headline`.

```json
{
 "type": "do-dont",
 "duration": 10,
 "headline": "Prompts that work",
 "narration": "Do say who the answer is for. Don't ask for everything at once. Do give an example of the format you want. Don't assume the model knows your ministry's terms. Do ask it to list what it is unsure about. Don't paste a whole file when a page will do.",
 "do": [
  {
   "text": "Say who the answer is for",
   "cue": "Do say"
  },
  {
   "text": "Give an example of the format you want",
   "cue": "Do give"
  },
  {
   "text": "Ask it to list what it is not sure about",
   "cue": "Do ask"
  }
 ],
 "dont": [
  {
   "text": "Ask for everything in one long request",
   "cue": "Don't ask"
  },
  {
   "text": "Assume it knows your ministry's terms and short forms",
   "cue": "Don't assume"
  },
  {
   "text": "Paste a whole file when one page will do",
   "cue": "Don't paste"
  }
 ]
}
```

## case-study

A short story in four panels: Context (blue), Challenge (coral), Approach (teal), Result (green). A dashed path runs above them; as each panel is reached the solid path draws on to its node, then the panel rises with its label and 1-2 lines. An optional metric counts up at the foot of the Result panel.

**When to use:** To show the lesson's idea applied in a realistic (fictional) team. Narrate each panel in order; use cues on each panel.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | Headline, 800 weight top-left, up to 2 lines (fitted 84..56 px); optional |  |
| `headlineCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `kicker` | string | Tag above the headline (default 'Case study'; '' hides it) |  |
| `context` | array or object or string | 1-2 lines (a string, a list, or {lines, label, cue}) |  |
| `challenge` | array or object or string | 1-2 lines (a string, a list, or {lines, label, cue}) |  |
| `approach` | array or object or string | 1-2 lines (a string, a list, or {lines, label, cue}) |  |
| `result` | array or object or string | 1-2 lines (a string, a list, or {lines, label, cue}) |  |
| `metric` | object | Shown at the foot of the Result panel |  |
| `metric.value` (required) | string | The number, counts up ('75%', '6 to 1') |  |
| `metric.label` | string | What it measures (up to 2 lines) |  |

**Limits:** Each panel takes 1-2 lines (more dropped), each wrapping to up to 5 lines; all text shares one size (38..22 px) and all four panels share one height. Metric value one line (72..40 px), label up to 2 lines. Mark example numbers as example data.

```json
{
 "type": "case-study",
 "duration": 12,
 "headline": "Faster replies to licence questions",
 "narration": "Here is a fictional case. A licensing team got two hundred emails a week. Replies took four days, and answers were not consistent. The team wrote one shared prompt with their own approved wording. Replies now take one day, and staff check every draft.",
 "context": {
  "lines": [
   "A licensing team answers about 200 public emails a week.",
   "Most ask the same ten questions."
  ],
  "cue": "licensing"
 },
 "challenge": {
  "lines": [
   "Replies took four days.",
   "Two staff could give two different answers."
  ],
  "cue": "Replies"
 },
 "approach": {
  "lines": [
   "The team wrote one shared prompt with their approved wording.",
   "Staff review every draft before it is sent."
  ],
  "cue": "team wrote"
 },
 "result": {
  "lines": [
   "Replies now go out the next working day."
  ],
  "cue": "now take"
 },
 "metric": {
  "value": "75%",
  "label": "less time to reply (example data)"
 }
}
```

## scenario

A decision point. The situation sits in a card with a question icon and a bold question line (default "What would you do?"). Branches draw from it to 2-3 lettered choice cards, in order. At the reveal the recommended branch draws over in green, its card turns green with a check, and its consequence rises under it labelled Recommended; the other choices dim and their consequences rise dimmed.

**When to use:** To practise judgement on a realistic situation (privacy, accuracy, when to use AI). Narrate the situation, the choices, then the best choice and why.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `kicker` | string | Tag above the situation (default 'Scenario'; '' hides it) |  |
| `situation` (required) | string | The situation, up to 3 lines |  |
| `question` | string | Bold line under the situation (default 'What would you do?'; '' hides it) |  |
| `choices` (required) | array | The choices, lettered A-C |  |
| `choices[].text` (required) | string | The choice, up to 3 lines |  |
| `choices[].consequence` | string | What happens, up to 3 lines |  |
| `choices[].recommended` | boolean |  |  |
| `choices[].cue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration (in written order). |
| `recommended` | integer or string | The recommended choice: 'B' or 2 (else the choice with recommended: true) |  |
| `revealCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `recommended_label` | string | Label over the recommended consequence (default 'Recommended') |  |
| `outcome_label` | string | Label over the other consequences (default 'What happens') |  |

**Limits:** 2-3 choices (more dropped); choices up to 3 lines at one shared size (36..22 px); consequences up to 3 lines (30..20 px); situation up to 3 lines (42..28 px). Without `revealCue` the reveal comes 1.4 s after the last choice; a reveal too late to be seen is pulled in with a warning.

```json
{
 "type": "scenario",
 "duration": 13,
 "revealCue": 9,
 "narration": "A decision point. Your manager asks for a summary of a report by noon, and the report has client names in it. You could paste it into a public tool, remove the names first and use an approved tool, or write the summary by hand. The best choice is to remove the names and use the approved tool.",
 "situation": "Your manager needs a summary of a 40-page report by noon. The report includes client names and case numbers.",
 "choices": [
  {
   "text": "Paste the full report into a public AI tool",
   "consequence": "Personal information leaves the government's control. This is a privacy breach."
  },
  {
   "text": "Remove the names, then use your ministry's approved AI tool",
   "consequence": "You get a draft in minutes, and the client information stays protected.",
   "recommended": true
  },
  {
   "text": "Write the whole summary by hand",
   "consequence": "Safe, but it takes most of the morning and the deadline is at risk."
  }
 ]
}
```

## glossary

Key terms. With 2-3 terms, full-width rows with the term on the left and its definition on the right; with 4-6, a two-column grid of cards. Terms land in order; the term being introduced gets the highlighter mark (`X.highlight`) and an accent border, which move on to the next term when it lands.

**When to use:** At the start of a lesson that introduces vocabulary, or before a section that relies on a few terms.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | Headline, 800 weight top-left, up to 2 lines (fitted 84..56 px); default 'Key terms' |  |
| `headlineCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `terms` (required) | array | The terms ({term, definition, cue}) |  |
| `terms[].term` (required) | string | The term |  |
| `terms[].definition` | string | Short definition, up to 3 lines |  |
| `terms[].cue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration (in written order). |

**Limits:** Up to 6 terms (more dropped). Terms share one size (44..26 px, 1 line in the grid, 2 in rows); definitions share one size (32..22 px, up to 3 lines). Default headline "Key terms".

```json
{
 "type": "glossary",
 "duration": 10,
 "narration": "Four terms we will use in this lesson. A prompt is what you ask the model. Context is the background it needs. A hallucination is a confident answer that is wrong. And grounding means giving it your own sources to work from.",
 "terms": [
  {
   "term": "Prompt",
   "definition": "The instructions and question you give an AI model.",
   "cue": "A prompt"
  },
  {
   "term": "Context",
   "definition": "The background the model needs to give a useful answer.",
   "cue": "Context is"
  },
  {
   "term": "Hallucination",
   "definition": "An answer that sounds confident but is not true.",
   "cue": "hallucination"
  },
  {
   "term": "Grounding",
   "definition": "Giving the model your own sources so it answers from them.",
   "cue": "grounding"
  }
 ]
}
```

## resources

A reading list. Cards with a tinted icon tile, a mono type tag, the title and a "where to find it" line with a pin icon. The type sets the icon and colour: Guide (book, blue), Policy (landmark, violet), Course (graduation cap, teal), Tool (wrench, gold); any other type uses a document icon. One column for 1-3 items, two columns for 4-6.

**When to use:** At the end of a lesson, to point to further reading, policies, courses and tools. Plain text locations; no links needed.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | Headline, 800 weight top-left, up to 2 lines (fitted 84..56 px); default 'Further reading' |  |
| `headlineCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `items` (required) | array | The items |  |
| `items[].type` | string | Guide, Policy, Course or Tool set the icon and colour; any other word is shown with a document icon |  |
| `items[].title` (required) | string | Title, up to 2 lines |  |
| `items[].where` | string | Where to find it, plain text, up to 2 lines |  |
| `items[].cue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration (in written order). |

**Limits:** Up to 6 items (more dropped); titles up to 2 lines (38..24 px), where up to 2 lines (28..20 px), each at one shared size. Default headline "Further reading".

```json
{
 "type": "resources",
 "duration": 9,
 "narration": "If you want to go further, here are some places to look. All of them are on the internal learning site.",
 "items": [
  {
   "type": "Guide",
   "title": "Prompt writing quick guide",
   "where": "AI Academy site, Resources page"
  },
  {
   "type": "Policy",
   "title": "Using generative AI in your work",
   "where": "Policy library, Information management"
  },
  {
   "type": "Course",
   "title": "Lesson 4: Working with documents",
   "where": "AI Academy, next in this course"
  },
  {
   "type": "Tool",
   "title": "Prompt checklist (printable)",
   "where": "AI Academy site, Downloads"
  },
  {
   "type": "Guide",
   "title": "Checking AI answers for accuracy",
   "where": "AI Academy site, Resources page"
  },
  {
   "type": "Course",
   "title": "Privacy basics for public servants",
   "where": "Learning catalogue, search \"privacy basics\""
  }
 ]
}
```

## module-map

The course map on the paper ground. Up to 8 module nodes along a path (dashed for the whole course, solid up to the current module), each with its title and its lessons as dots underneath. Completed modules are filled with a check, the current one is ringed in the accent with a gold "You are here" tag, upcoming ones are hollow. Completed lessons are filled dots, the current lesson is ringed in gold, upcoming lessons are hollow. A legend explains the three states.

**When to use:** At the start or end of a lesson, to show learners where they are in the course.

| Field | Type | Meaning | Cue rule |
|---|---|---|---|
| `headline` | string | Headline, 800 weight top-left, up to 2 lines (fitted 84..56 px); default 'Course map' |  |
| `headlineCue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Exact narration phrase or seconds from the scene start. |
| `modules` (required) | array | The modules in course order |  |
| `modules[].title` (required) | string | Module title, up to 3 lines under its node |  |
| `modules[].lessons` | array or integer | Number of lessons (or their titles; only the count is drawn) |  |
| `modules[].cue` | number or string | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start | Item lands here; uncued items spread across the narration (in written order). |
| `current_module` | integer | Where the learner is (1-based); earlier modules are completed |  |
| `current_lesson` | integer | Lesson within the current module (1-based); earlier ones are completed, this one is ringed gold |  |
| `here_label` | string | Tag over the current module (default 'You are here') |  |
| `done_label` | string | Legend |  |
| `current_label` | string | Legend |  |
| `up_label` | string | Legend |  |

**Limits:** Up to 8 modules and 12 lessons per module (more dropped with a warning). Module titles share one size (36..18 px, up to 3 lines); keep them under ~30 characters when there are more than 6 modules. Without `current_module` every module shows as upcoming.

```json
{
 "type": "module-map",
 "duration": 9,
 "current_module": 2,
 "current_lesson": 3,
 "narration": "Here is where you are in the course. You have finished the first module, and you are in lesson three of module two.",
 "modules": [
  {
   "title": "What AI can and cannot do",
   "lessons": 3
  },
  {
   "title": "Writing good prompts",
   "lessons": 4
  },
  {
   "title": "Working with documents",
   "lessons": 4
  },
  {
   "title": "Checking the answer",
   "lessons": 3
  },
  {
   "title": "Privacy and security",
   "lessons": 3
  },
  {
   "title": "Putting it to work",
   "lessons": 2
  }
 ]
}
```
