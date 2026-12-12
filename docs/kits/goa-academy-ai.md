# goa-academy: AI screens

The **ai** family of the Alberta AI Academy kit: eight screens for teaching people to work with AI tools, in `engine/kits/goa-academy-ai.js`, added with `GOA_ACADEMY.addScenes`. Schema fragment: `app/schemas/kits/goa-academy.ai.json`. Example: `scripts/agency-lab/academy/ai.json` (with fictional screenshots in `academy/ai-assets/`).

Every screen uses the academy chrome (banner and lesson label top-left, Alberta logo top-right, caption bar at the bottom); content stays in x 144..1776, y 150..1000. Both themes work (`academy-dark` renders board as night, paper as navy). The code editor is dark in both themes.

**Rules for every ai type**

- Common fields: `type`, `narration` (or `duration`), `hold`, `id`, `label`, `ground`, `accent`, `transition`, `traces`, `chapter`, `highlight`, `logo`, `rail`, `chrome`, and an optional `headline` (76..52 px, 2 lines) with `headlineCue`.
- Cues: an exact phrase from the scene's narration (`"word#2"` = 2nd occurrence) or seconds from the scene start. Items without a cue spread across the narration; lists always build in written order.
- Nothing that holds text scales: things slide (with a small overshoot) and fade. Boxes are sized from their wrapped text; one shared size per row steps down together. Text that does not fit shrinks, wraps, then ends in "…" with a warning in `window.__kitWarnings`. Missing optional fields do not draw.
- Screenshots, portraits and backdrops are asset ids from `spec.assets` (`{ "upload": "file.png", "w": 1600, "h": 1000 }`). Regions on screenshots are fractions of the image (0..1 from the top-left). Use fictional content in screenshots.
- Frames, carets, send buttons, file chips and guard glyphs are drawn by the kit; `icon` fields take Lucide names.

Types: [`prompt`](#prompt), [`prompt-compare`](#prompt-compare), [`code`](#code), [`instructor`](#instructor), [`demo-steps`](#demo-steps), [`ui-compare`](#ui-compare), [`model-flow`](#model-flow), [`analogy`](#analogy)

## prompt

An input box with a tool label, a caret and a send button. The prompt types out at a readable speed fitted to the scene (16–60 characters a second; faster only when the scene is too short). With `parts`, each part is underlined in its colour as the caret passes and a small tag (ROLE, TASK, CONTEXT, FORMAT) lands under it. The send button lights, a short "thinking" wait shows three dots, then the answer appears in a panel below (or beside, `layout: "side"`) line by line, or typed out (`answer_mode: "type"`).

**When to use:** Showing what a good prompt looks like, naming its parts, and showing that the answer follows them. Use one per worked example.

| Field | Type | Meaning |
|---|---|---|
| `headline` | string | Headline top-left, up to 2 lines (fitted 76..52 px); optional |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `prompt` (required) | string | The prompt, typed out (up to about 6 lines) |
| `parts` | array | Parts of the prompt, underlined in colour as they are typed, each with a small tag |
| `parts[].label` (required) | string | Tag text: Role, Task, Context, Format (each has its own colour) or any short word |
| `parts[].text` (required) | string | The exact phrase of the prompt it covers |
| `parts[].color` | enum or string | Underline colour (an academy colour name or #RRGGBB) |
| `answer` | string or array | The answer: a string ("\n" between paragraphs; lines starting "- " or "1." are list items) or a list of lines |
| `answer_mode` | lines \| type | How the answer appears: lines (default, line by line) or type (typed out) |
| `layout` | stacked \| side | stacked (default: the answer below) or side (the answer beside the prompt) |
| `tool` | string | Label in the input box (default "Prompt") |
| `model` | string | Label on the answer panel (default "Answer") |
| `promptCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `answerCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |

**Limits:** Prompt and answer share one size (prompt 40..24 px, answer about 0.86 of it), stepped down together until both fit. A very long word breaks between characters. When the answer still does not fit at the floor, it is cut with "…" and a warning. Parts whose phrase is not in the prompt are skipped with a warning. Up to 6 parts; keep the prompt under about 300 characters and the answer under about 6 lines.

```json
{
 "type": "prompt",
 "duration": 12,
 "headline": "A prompt with all four parts",
 "tool": "Clerk Assist",
 "model": "Clerk Assist answer",
 "prompt": "You are a policy analyst in a provincial ministry. Summarize the attached grant report for a deputy minister who has two minutes. Use five bullet points in plain language, under 150 words.",
 "parts": [
  {
   "label": "Role",
   "text": "You are a policy analyst in a provincial ministry."
  },
  {
   "label": "Task",
   "text": "Summarize the attached grant report"
  },
  {
   "label": "Context",
   "text": "for a deputy minister who has two minutes."
  },
  {
   "label": "Format",
   "text": "Use five bullet points in plain language, under 150 words."
  }
 ],
 "answer": "- Applications rose 18%, mostly from towns under 5,000 people.\n- Most funds went to water and road repairs.\n- Decisions took 11 weeks on average; the target is 8.",
 "narration": "Here is a prompt with a role, a task, some context and a format. Watch how the answer follows each part."
}
```

## prompt-compare

Two cards stacked on the left: the weak prompt (coral tag) and the strong prompt (green tag), each prompt in an inset with its result under it. The strong card gets a green "Better" tag and a stronger border. Each note underlines its `anchor` phrase in the strong prompt; a leader runs from that line to the numbered note in the right-hand column.

**When to use:** After teaching the parts of a prompt: the same task asked badly and well, with what changed called out.

| Field | Type | Meaning |
|---|---|---|
| `headline` | string | Headline top-left, up to 2 lines (fitted 76..52 px); optional |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `weak` (required) | object | The weak prompt |
| `weak.prompt` | string | The prompt text |
| `weak.result` | string | Its result, in a short line or two |
| `weak.label` | string | Card tag (default "Weak prompt" / "Strong prompt") |
| `weak.result_label` | string | Label over the result (default "Result") |
| `weak.cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `strong` (required) | object | The strong prompt |
| `strong.prompt` | string | The prompt text |
| `strong.result` | string | Its result, in a short line or two |
| `strong.label` | string | Card tag (default "Weak prompt" / "Strong prompt") |
| `strong.result_label` | string | Label over the result (default "Result") |
| `strong.cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `notes` | array | What changed, numbered, in a column on the right |
| `notes[].text` (required) | string | Note text, up to 3 lines |
| `notes[].anchor` | string | The exact phrase of the strong prompt it points at (underlined) |
| `notes[].color` | enum or string | Note colour (an academy colour name or #RRGGBB) |
| `notes[].cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `better` | boolean | false hides the "Better" tag |
| `better_label` | string | Tag text (default "Better") |

**Limits:** Prompts 38..22 px with results at 0.84 of that, shared by both cards, stepped down together. Notes 30..20 px, up to 3 lines each; up to 4 notes (more are dropped with a warning). Notes without an anchor attach to the strong card evenly. Results that still do not fit are cut with a warning.

```json
{
 "type": "prompt-compare",
 "duration": 12,
 "headline": "Same task, two prompts",
 "weak": {
  "prompt": "write something about the grant report",
  "result": "A long, general answer about what grant reports usually contain. No facts from the report."
 },
 "strong": {
  "prompt": "You are a policy analyst. Summarize the attached grant report for a deputy minister who has two minutes. Use five bullet points, plain language, under 150 words.",
  "result": "Five short bullets with the numbers from the report, ready to check and send."
 },
 "notes": [
  {
   "text": "Gives the model a role to act in",
   "anchor": "You are a policy analyst."
  },
  {
   "text": "Says exactly what to do, and with which file",
   "anchor": "Summarize the attached grant report"
  },
  {
   "text": "Names the reader and their time",
   "anchor": "for a deputy minister who has two minutes."
  },
  {
   "text": "Sets the shape and length of the answer",
   "anchor": "Use five bullet points, plain language, under 150 words."
  }
 ],
 "narration": "The weak prompt gets a general answer. The strong prompt adds a role, a clear task, the reader, and a format."
}
```

## code

A dark editor panel (also in the light theme) with a tab bar (file name, language tag), line numbers and simple syntax colours: keys, strings, numbers, keywords, comments. Lines appear in order, each wiping in from the left, with a block cursor that blinks when done. Highlighted ranges get a band and a side bar; a note card beside the panel is joined by a leader.

**When to use:** JSON or structured output from a model, a short script that calls a model, a prompt template written as code.

| Field | Type | Meaning |
|---|---|---|
| `headline` | string | Headline top-left, up to 2 lines (fitted 76..52 px); optional |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `code` (required) | string | The code ("\n" between lines; up to about 26 lines at the floor size) |
| `language` | string | Language tag shown top-right; json, python, js, sql, yaml, bash … also choose the comment style |
| `filename` | string | File name in the tab bar |
| `start_line` | integer | Number of the first line (default 1) |
| `codeCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |

**Limits:** Size 30..17 px (JetBrains Mono) so every line fits; more lines than fit at 17 px are cut with a warning (about 26 under a headline), and lines still too wide end in "…" with a warning. Up to 3 highlights; notes 28..20 px, up to 4 lines. Tabs become two spaces.

```json
{
 "type": "code",
 "duration": 10,
 "headline": "Asking for structured output",
 "language": "json",
 "filename": "grant-summary.json",
 "code": "{\n  \"report\": \"Rural Community Grants 2026\",\n  \"audience\": \"Deputy minister\",\n  \"summary\": [\n    \"Applications rose 18%\",\n    \"Most funds went to water and road repairs\",\n    \"Decisions took 11 weeks; target is 8\"\n  ],\n  \"needs_review\": true,\n  \"sources\": [4, 9, 12]\n}",
 "highlight": [
  {
   "lines": "4-8",
   "note": "Each finding is one short line you can check against the report"
  },
  {
   "lines": "9-10",
   "note": "The model says what still needs a person to check, and where it found each fact"
  }
 ],
 "narration": "You can ask for the answer as JSON. Each finding is one line, and the model lists the pages it used."
}
```

## instructor

`variant: "card"` (default): a large round portrait (or initials) with an accent ring that draws round it, and the kicker, name, role, organisation and bio beside it. `variant: "lower-third"`: a band across the bottom of the content area that slides in from the left, over an optional `backdrop` image (a slide or a session still), or under the headline.

**When to use:** Introducing the instructor at the start of a lesson (card), or naming a guest speaker over a slide or a recorded session (lower-third).

| Field | Type | Meaning |
|---|---|---|
| `headline` | string | Headline top-left, up to 2 lines (fitted 76..52 px); optional |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `variant` | card \| lower-third | card (default) or lower-third (a band across the bottom of the content area) |
| `name` (required) | string | Full name |
| `role` | string | Role or title |
| `organisation` | string | Organisation |
| `bio` | string | 1–2 lines (lower-third: up to 2 short lines) |
| `kicker` | string | Small label above the name, e.g. "Your instructor", "Guest speaker" |
| `portrait` | string | Portrait image; initials when missing (an id in spec.assets) |
| `backdrop` | string | lower-third only: an image behind the band (a slide or session still) (an id in spec.assets) |

**Limits:** Card: name 96..60 px (2 lines), role 44..30, organisation 36..26, bio 36..26 (2 lines). Lower-third: name 52..38 px and role · organisation 32..24 on one line, bio 28..22 on up to 2 lines; the band is as wide as its text. Longer text ends in "…" with a warning. Without a portrait the initials are drawn.

```json
{
 "type": "instructor",
 "duration": 6,
 "kicker": "Your instructor",
 "name": "Priya Lindqvist",
 "role": "Senior policy analyst",
 "organisation": "AI Academy, Ministry of Example Services",
 "bio": "Priya has helped more than 40 teams write clear prompts and check AI answers before they are used.",
 "portrait": "portrait",
 "narration": "Hi, I'm Priya. In this lesson we will write prompts that get useful answers the first time."
}
```

## demo-steps

A numbered step list on the left and a screenshot in a browser (dots, address bar) or app (title bar) frame on the right. Each step rises on its cue and becomes the active one (outlined card); earlier steps turn to ticks. Its `box` is outlined on the screenshot with its number, the rest of the screenshot dims, and the box glides from one step's region to the next.

**When to use:** Walking through a task in an AI tool: where to click, what to type, where to look.

| Field | Type | Meaning |
|---|---|---|
| `headline` | string | Headline top-left, up to 2 lines (fitted 76..52 px); optional |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `asset` (required) | string | The screenshot (an id in spec.assets) |
| `frame` | browser \| app \| none | The frame round the screenshot: browser (dots and address bar), app (title bar) or none |
| `url` | string | Address bar text (browser frame) |
| `title` | string | Title bar text (app frame) |
| `steps` (required) | array |  |
| `steps[].text` (required) | string | Step text, up to 3 lines |
| `steps[].box` | array or object | The region on the screenshot as fractions of the image: [x, y, w, h] (0..1, from the top-left) or {x, y, w, h} |
| `steps[].color` | enum or string | Step colour (an academy colour name or #RRGGBB) |
| `steps[].cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |

**Limits:** Up to 6 steps (more are dropped with a warning), text 34..22 px shared by all steps, up to 3 lines each. The frame keeps the screenshot's aspect (`w`, `h` of the asset). A step without a box keeps no region. Boxes are fractions of the image, clamped to it.

```json
{
 "type": "demo-steps",
 "duration": 14,
 "headline": "Summarize a file in Clerk Assist",
 "asset": "demo",
 "frame": "browser",
 "url": "clerk-assist.example.alberta.ca",
 "steps": [
  {
   "text": "Start a new chat",
   "box": [
    0.014,
    0.087,
    0.16,
    0.058
   ]
  },
  {
   "text": "Attach the report with the paper clip",
   "box": [
    0.239,
    0.879,
    0.033,
    0.052
   ]
  },
  {
   "text": "Type your prompt with all four parts",
   "box": [
    0.225,
    0.86,
    0.737,
    0.091
   ]
  },
  {
   "text": "Read the answer and check each fact",
   "box": [
    0.225,
    0.275,
    0.563,
    0.278
   ]
  },
  {
   "text": "Open the sources to confirm the pages",
   "box": [
    0.242,
    0.492,
    0.29,
    0.04
   ]
  }
 ],
 "narration": "Start a new chat. Attach the report. Type your prompt. Read the answer, then open the sources to confirm each page."
}
```

## ui-compare

Two framed screenshots side by side, each with a title (and an optional tag such as "Before"), and up to 3 numbered callouts: a marker (or an outlined box, with `w` and `h`) on the image, and the numbered text under the frame. The left side and its callouts come first, then the right.

**When to use:** Before and after a change in how you work (a blank chat box and a template), or the same task in two tools.

| Field | Type | Meaning |
|---|---|---|
| `headline` | string | Headline top-left, up to 2 lines (fitted 76..52 px); optional |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `frame` | browser \| app \| none | The frame round the screenshot: browser (dots and address bar), app (title bar) or none |
| `left` (required) | object | The left screenshot |
| `left.title` | string | Title above the frame |
| `left.tag` | string | Small tag before the title, e.g. "Before" |
| `left.asset` (required) | string | The screenshot (an id in spec.assets) |
| `left.app` | string | Frame bar text (app title, or the address in a browser frame) |
| `left.url` | string | Address bar text (browser frame) |
| `left.color` | enum or string | Callout colour (default coral left, teal right) (an academy colour name or #RRGGBB) |
| `left.cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `left.callouts` | array |  |
| `left.callouts[].text` (required) | string | Callout text under the frame, up to 2 lines |
| `left.callouts[].x` (required) | number | Marker point (or box left) as a fraction of the image width |
| `left.callouts[].y` (required) | number | Marker point (or box top) as a fraction of the image height |
| `left.callouts[].w` | number | Box width (optional) |
| `left.callouts[].h` | number | Box height (optional) |
| `left.callouts[].cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `right` (required) | object | The right screenshot |
| `right.title` | string | Title above the frame |
| `right.tag` | string | Small tag before the title, e.g. "Before" |
| `right.asset` (required) | string | The screenshot (an id in spec.assets) |
| `right.app` | string | Frame bar text (app title, or the address in a browser frame) |
| `right.url` | string | Address bar text (browser frame) |
| `right.color` | enum or string | Callout colour (default coral left, teal right) (an academy colour name or #RRGGBB) |
| `right.cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `right.callouts` | array |  |
| `right.callouts[].text` (required) | string | Callout text under the frame, up to 2 lines |
| `right.callouts[].x` (required) | number | Marker point (or box left) as a fraction of the image width |
| `right.callouts[].y` (required) | number | Marker point (or box top) as a fraction of the image height |
| `right.callouts[].w` | number | Box width (optional) |
| `right.callouts[].h` | number | Box height (optional) |
| `right.callouts[].cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |

**Limits:** Up to 3 callouts a side; callout text 28..20 px shared by both sides, up to 2 lines. Titles 36..26 px on one line. Both frames share one width and the lists start on one line.

```json
{
 "type": "ui-compare",
 "duration": 10,
 "headline": "A blank box or a template",
 "frame": "app",
 "left": {
  "tag": "Before",
  "title": "Blank chat box",
  "app": "Clerk Assist",
  "asset": "before",
  "callouts": [
   {
    "text": "A vague request with no reader or format",
    "x": 0.04,
    "y": 0.06,
    "w": 0.92,
    "h": 0.15
   },
   {
    "text": "A long, general answer",
    "x": 0.04,
    "y": 0.27,
    "w": 0.92,
    "h": 0.4
   }
  ]
 },
 "right": {
  "tag": "After",
  "title": "Prompt template",
  "app": "Clerk Assist",
  "asset": "after",
  "callouts": [
   {
    "text": "Four fields: role, task, context, format",
    "x": 0.04,
    "y": 0.06,
    "w": 0.92,
    "h": 0.4
   },
   {
    "text": "Short bullets with facts from the report",
    "x": 0.04,
    "y": 0.5,
    "w": 0.92,
    "h": 0.4
   }
  ]
 },
 "narration": "Before, a blank box invites a vague request. After, the template asks for all four parts, and the answer is short and specific."
}
```

## model-flow

A horizontal line: the input card (title, prompt, file chips) → guard stations placed before the model → the model station (a sparkle mark, its label and an optional name) → guards after → the output card. The line draws on; a signal travels from station to station on their cues, the travelled line turns to the accent, and each station lights as it arrives: a guard's shield ticks, human review gets a tick badge, the model shows three working dots, the output card fills in (it shows grey placeholder lines until then).

**When to use:** Explaining what happens between pressing send and getting an answer, and where checks and people sit in that path.

| Field | Type | Meaning |
|---|---|---|
| `headline` | string | Headline top-left, up to 2 lines (fitted 76..52 px); optional |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `input` (required) | object | The input card |
| `input.title` | string | Card title, e.g. "Your request" |
| `input.prompt` | string | The prompt, up to 5 lines |
| `input.files` | array |  |
| `input.files[].name` (required) | string | File name |
| `input.tag` | string | Card tag (default "Input") |
| `input.cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `model` | object | The model station |
| `model.label` | string | Default "Large language model" |
| `model.name` | string | A tool or model name under it |
| `model.cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `guards` | array |  |
| `guards[].kind` | check \| human | check (shield) or human (person) |
| `guards[].label` | string | Default "Automatic check" / "Human review" |
| `guards[].position` | before \| after | Before or after the model (default after) |
| `guards[].icon` | string | Lucide icon name instead of the drawn glyph |
| `guards[].color` | enum or string | Station colour (an academy colour name or #RRGGBB) |
| `guards[].cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `output` (required) | object | The output card |
| `output.title` | string | Card title |
| `output.text` | string | The output, up to 6 lines |
| `output.tag` | string | Card tag (default "Output") |
| `output.cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |

**Limits:** Up to 3 guards. Card text 34..20 px shared by both cards (input prompt up to 5 lines, output up to 6, up to 3 files); guard labels 30..22 px, 2 lines; model label 32..24 px, 2 lines. Cards are 300..470 px wide depending on the number of guards.

```json
{
 "type": "model-flow",
 "duration": 12,
 "headline": "What happens when you press send",
 "input": {
  "title": "Your request",
  "prompt": "Summarize this report for a deputy minister in five bullets.",
  "files": [
   "rural-grants-report.pdf"
  ]
 },
 "model": {
  "label": "Large language model",
  "name": "Clerk Assist"
 },
 "guards": [
  {
   "kind": "check",
   "label": "Privacy check",
   "position": "before"
  },
  {
   "kind": "human",
   "label": "You review it"
  }
 ],
 "output": {
  "title": "Draft summary",
  "text": "Five bullets with page numbers, marked as a draft until you check it."
 },
 "narration": "Your prompt and file pass a privacy check, then go to the model. The model writes a draft, and you review it before it goes anywhere."
}
```

## analogy

Two cards joined by an "is like" pill on a dashed line: the concept (icon tile, term, 1–2 lines) and the everyday comparison (same layout). A coral strip below says where the comparison breaks down.

**When to use:** Giving a new idea an everyday picture (a model as a well-read new hire, a context window as a desk), and saying honestly where the picture stops working.

| Field | Type | Meaning |
|---|---|---|
| `headline` | string | Headline top-left, up to 2 lines (fitted 76..52 px); optional |
| `headlineCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `concept` (required) | object | The concept |
| `concept.term` (required) | string | The term |
| `concept.text` | string | 1–2 lines |
| `concept.icon` | string | Lucide icon name |
| `concept.kicker` | string | Small label |
| `concept.color` | enum or string | Card colour (an academy colour name or #RRGGBB) |
| `concept.cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `analogy` (required) | object | The everyday comparison |
| `analogy.title` (required) | string | The comparison |
| `analogy.text` | string | 1–2 lines |
| `analogy.icon` | string | Lucide icon name |
| `analogy.kicker` | string | Small label |
| `analogy.color` | enum or string | Card colour (an academy colour name or #RRGGBB) |
| `analogy.cue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |
| `joiner` | string | The words between the cards (default "is like") |
| `breaks` | string | Where the comparison breaks down, up to 3 lines |
| `breaks_label` | string | Default "Where it breaks down" |
| `breaksCue` | string or number | Exact phrase from this scene's narration ('word#2' = 2nd occurrence) or seconds from the scene start |

**Limits:** Terms 60..40 px (2 lines) and text 36..24 px (up to 4 lines), shared by both cards, stepped down together. The breaks line is up to 3 lines. Icon tiles show only when one side has an icon.

```json
{
 "type": "analogy",
 "duration": 10,
 "headline": "A way to picture it",
 "concept": {
  "term": "A large language model",
  "text": "Predicts the next words, based on patterns in the text it learned from.",
  "icon": "brain"
 },
 "analogy": {
  "title": "A very well-read new hire",
  "text": "Has read a lot and writes quickly, but does not know your files or your rules until you tell them.",
  "icon": "user"
 },
 "breaks": "A new hire knows when they are unsure. A model can sound confident even when it is wrong, so you always check.",
 "narration": "A large language model is a bit like a well-read new hire. But a new hire knows when they are unsure. A model may not."
}
```
