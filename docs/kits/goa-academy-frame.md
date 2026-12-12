# goa-academy: the Alberta AI Academy lesson format

`goa-academy` is the video family for the **Alberta AI Academy**: a series of long-form lessons (5 to 30 minutes) that teach public
servants to work with AI. It belongs to the Government of Alberta family (the same three zones and motion rules as `goa-agency`) with
its own look:

- **Type**: Plus Jakarta Sans (display and body), JetBrains Mono (labels, tags, code).
- **Boards**: an engineering graph paper (a fine 32 px grid with a major line every 160 px) on white (`board`) or cool grey (`paper`);
  dark mode on slate (`night`) or GoA navy (`navy`); `spectrum` is a solid block of the scene accent.
- **Palette**: GoA blue `#0070C4`, teal `#0F8B8D`, green `#2E8B57`, gold `#E5A100`, coral `#D9573B`, violet `#6A4C9C`, navy ink `#002C4E`.
  Scenes take their place along this palette unless `accent` names one (`blue` `teal` `green` `gold` `coral` `violet`, plus the shared names).
- **Marks**: highlighter bands behind key words (a marker underline on dark), mono tags in rounded outlines.
- **Covers**: a learning path that draws itself on, milestone dots, the lesson's stop ringed (in place of the Agency circuit traces).
- **Transition**: `tab` (default): a straight edge crosses the frame led by blue, teal and gold bars, alternating direction. `sweep`,
  `rise`, `iris` and `cut` also work.

Files: `engine/kits/goa-academy.js` (skin, chrome, transition, frame scenes), `goa-academy-learn.js` (teaching screens),
`goa-academy-ai.js` (AI skills screens); schema `app/schemas/kits/goa-academy.schema.json` (built by `python3 scripts/make_academy_schema.py`
after `make_agency_schema.py`); examples `examples/kits/goa-academy/bench.json` (every screen once).

## Rules for every goa-academy video

- **Spec**: `{"kit": "goa-academy", "theme": "academy-light" | "academy-dark", "kit_options": {...}, "scenes": [...]}`.
- **kit_options** (all optional): `course` (the course name), `lesson` and `lessons` (this lesson's number and the total), `lesson_title`,
  `instructor`, `brand` (default "AI Academy", shown as "Alberta AI Academy"), `transition`.
- **Three zones**: the top banner (the Academy wordmark, the lesson label "Lesson 3 · Writing good prompts", the Alberta logo), the content,
  and the bottom bar with captions from the narration's word timings (the spoken word highlighted) and the classification pill. In a
  lesson the bar's top edge is the progress line for **the whole lesson**, with a tick at each chapter (`chapter` and `lesson-title`
  scenes, or any scene's `chapter` field), so a 30-minute viewer always knows where they are.
- **Motion and layout rules** (shared with goa-agency): text never changes size; elements slide and fade; boxes fit their content;
  lists build in their written order; no decoration for its own sake; plain, specific headlines (no "X, not Y").
- **Long lessons**: use `agenda` at the start and again (with `current`) between chapters; one `lesson-title` or `chapter` per chapter;
  `knowledge-check` and `reflect` every few minutes; `recap` and `lesson-end` to close. Keep each scene to one idea and 10-40 s of narration.

## Start here (for an agent making a lesson)

1. `get_video_type academy-lesson`: every screen (`screens`, and `screens_by_purpose`: the screens grouped by what they are for),
   the `instructions` and the themes. Read every group before you plan: most ideas fit two or three screens, and a 10-minute lesson
   usually uses 20 or more different ones. The kit's own `countdown` screen is a flip-tile countdown to a date; the quiz timer is part
   of `quiz` (its `seconds` field).
2. `get_screens` with the screens you plan to use (up to 10 a call): the field guide section for each (the same sections as this
   guide), its required fields and working example scenes. Write the spec: `kit: "goa-academy"`, `theme` (`academy-light` or
   `academy-dark`), the same `kit_options` and `voice` for every lesson in a course, then the scenes in the order in `instructions`.
   `get_video_type` with `part` gives the whole `template` (every screen once with FILL values), `example` (a complete lesson bench,
   every screen once, 73 scenes), `guide` or `schema` when you need them. The quiz demo spec is in the recipes at the end of this part.
3. `check_walkthrough` with the spec; fix every error and warning; use `estimate` to hit the lesson length.
4. `create_walkthrough` with the spec and the files in `images[]`; poll `get_video`; look at the poster, contact sheet and `warnings`;
   fix with `update_walkthrough`.

Over HTTP (header `X-API-Key`) the same steps are: `GET /api/v1/video-types/academy-lesson?brief=1` (without `brief`, the whole
type in one large response); `GET /api/v1/video-types/academy-lesson/screens?names=quiz,walk` (`&schema=1` adds the schemas); `POST /api/v1/walkthrough/check`
`{"spec": ...}`; `POST /api/v1/walkthroughs` `{"spec", "images", "themes", "library"}`; `GET /api/v1/jobs/{id}` every 20-30 s until
`phase` is `done`; `POST /api/v1/jobs/{id}/spec` `{"spec", "images"}` to fix and rebuild. The check returns `ok` (no errors),
`errors` and `warnings` (the findings at those levels), all `findings`, and `estimate` (seconds; it counts each quiz's countdown hold).
Fix every error and every warning; `info` findings are notes.

**Voice**: choose one of three, and keep it for a whole course:
- **Verity**: `"voice": {"name": "Verity"}`, the Academy's female AI instructor (official voice, fixed settings).
- **Tristan**: `"voice": {"name": "Tristan"}`, the Academy's male AI instructor (official voice, fixed settings).
- **Other**: `"voice": {"voice_id": "<ElevenLabs voice id>"}`, any voice from `GET /api/v1/voices` (list_voices).

Leave `voice` out and the lesson is narrated by Simon (`FyYFoP6qNryBV7G8rnI9`), the Agency 2026 narrator, as the examples are.
**Length**: 5 to 30 minutes is the usual lesson; a shorter one (a 2-4 minute module or a quiz set) is fine, and the check does not
enforce a length.
**Questions in narration**: the writing check flags rhetorical questions, but a scene whose job is to ask (`quiz`, `knowledge-check`,
`question`, `reflect`) may ask its question aloud.
**Opener and closer**: `course-open` and `lesson-end` can be silent (`duration` 4-6 s, under music) or narrated; the examples keep them
silent so a welcome line from the instructor can go on the next scene.

**A voiced lesson**: give every scene `narration` (the voice reads it word for word and the scene lasts as long as it), cue each element
with a phrase from that scene's narration, and leave `duration` out. **A silent or music-only video**: leave `narration` out and give every
scene a `duration` in seconds (see the tour recipe below).

## Screens

**Lesson frame** (this file): `course-open`, `lesson-title`, `objectives`, `agenda`, `recap`, `lesson-end`.
**Teaching** (`docs/kits/goa-academy-learn.md`): `knowledge-check`, `reflect`, `try-it`, `tip`, `do-dont`, `case-study`, `scenario`,
`glossary`, `resources`, `module-map`.
**AI skills** (`docs/kits/goa-academy-ai.md`): `prompt`, `prompt-compare`, `code`, `instructor`, `demo-steps`, `ui-compare`, `model-flow`, `analogy`.
**From goa-agency**, restyled (field guides in `docs/kits/goa-agency-*.md`): `title`, `chapter`, `statement`, `punch`; story: `bullets`,
`icons`, `quote`, `question`, `definition`, `myth-fact`, `compare`, `checklist`, `people`, `chat`; data: `big-number`, `stats`, `bars`,
`columns`, `line`, `donut`, `gauge`, `ranking`, `waffle`, `before-after`; time: `timeline`, `roadmap`, `process`, `cycle`, `funnel`,
`journey`, `agent-loop`, `countdown`, `phases`; structure: `architecture`, `hub`, `network`, `tree`, `matrix`, `venn`, `flow`, `map`,
`layers`, `screen`.
**From goa-kinetic**: `walk` (an app walkthrough on screenshots or recordings: highlights, cursor, clicks, typing, page changes; field
guide in `docs/kits/goa-kinetic-screen.md`), fitted between the banner and the bar.

## course-open

The series opener: "Alberta AI Academy", the course, the lesson title with a highlighter mark, a "Lesson N of M" tag and the
instructor line; the learning path draws across the lower frame and the lesson's stop is ringed. Fields default to `kit_options`:
`course`, `lesson`, `lessons`, `title`, `instructor`, `kicker`.

## lesson-title

A chapter card for a lesson on slate: a big lesson number that fills with the accent, the title, a subtitle, and tags for its length
and level. Fields: `number`, `title`, `subtitle`, `duration_label` ("18 min"), `level` ("Foundations").

## objectives

"By the end of this lesson, you can" and 2-6 objectives. Each one ticks as it is said; its first word (the verb) gets a highlighter mark.
Fields: `headline`, `items` (strings, or `{text, cue}`).

## agenda

The lesson's chapters as a vertical path with times. `current` (1-based) is highlighted; earlier chapters are ticked. Fields: `headline`
(default "In this lesson"), `items` (`{title, time, cue}`), `current`.

## recap

Key takeaways: 2-5 numbered cards; each card's `highlight` (exact words of its text) gets a highlighter mark. Fields: `headline`,
`items` (`{text, highlight, cue}`).

## lesson-end

What's next: the next lesson in large type, up to three lines, course progress dots (`lesson` of `lessons`, the next one ringed in gold)
and a call to action. Fields: `headline` (default "Up next"), `next`, `lines`, `lesson`, `lessons`, `cta`.

## title

A topic title card on graph paper: a mono kicker, the headline (its words rise as they are spoken), the coloured line bus that becomes
the underline, a subtitle, and the learning path across the lower frame. Use it to open a topic or module inside a lesson (the lesson
itself opens with `course-open`). Fields: `headline` (required, up to 3 lines), `kicker` (≤ 48), `subtitle` (≤ 160), `icon` (a Lucide
name, drawn small above the kicker), `headlineCue`.

## chapter

A section break on slate: a big number in the accent and the chapter title, with the coloured line bus. It adds a tick to the
whole-lesson progress line. Fields: `title` (required, ≤ 60), `number` ("02"; default the chapter's position), `subtitle` (≤ 120). In a
long lesson, use `lesson-title` for a lesson inside a longer film and `chapter` for the parts of one lesson.

## Media: screenshots, recordings, photos and music

- **Images and recordings**: list each one in `assets` (`"demo": {"upload": "demo.png"}`, a recording as
  `{"video": {"upload": "clip.mp4", "fps": 15}}`) and send the file in `images[]` on `create_walkthrough`: `{"name": "demo.png",
  "base64": "..."}` or `{"name": "demo.png", "url": "https://..."}`. Scenes name the asset id (`"asset": "demo"` or `"image": "demo"`).
  Use screenshots of synthetic data. The screens that show images are `walk`, `screen`, `demo-steps`, `ui-compare`, `before-after`,
  `tip`, `instructor`, `hub` and `model-flow` (each field guide names the field).
- **Music**: send the track in `images[]` like an image (`{"name": "bed.mp3", "base64": "..."}`) and add
  `"music": {"asset": "bed.mp3", "volume_db": -20}` (or `{"url": "https://..."}`; `volume_db` defaults to −24). It loops to the length of the video, fades in and out
  and ducks under the voice. About −20 dB sits under narration; −6 dB is a music-only video. The build finds the track's beats:
  `punch` lands on them and the line bus pulses with them.
- **Captions**: `"captions": true` burns them into the bottom bar with the spoken word highlighted; VTT and SRT files are always made.
- **Classification**: the pill on the bar reads `"classification"` (default `Unclassified`).

## A course series

Keep these the same in every lesson of a course, so the series looks and sounds like one course: `theme`, `voice`, `kit_options.course`,
`kit_options.lessons`, `kit_options.instructor`. Change `kit_options.lesson` and `kit_options.lesson_title` per lesson, and set
`lesson-end.next` to the next lesson's title. Send `library: {"collection": "<course name>", "title": "Lesson 3: Writing good prompts"}`
on `create_walkthrough` to file each lesson in one collection.

## Recipes: the screen tour and the quiz demo

**The screen tour** (every screen once, cut to music, about 2 min 45 s): take `example` (the bench), and for every scene remove
`narration`, `hold` and every cue field (`cue` and any field ending in `Cue`, at any depth: in a silent scene the kit spreads the builds
over the duration, while a cue in seconds from the voiced bench would land after the scene ends). Then set `duration`: 2.03 s for most
screens; 3.2 for `course-open` and `lesson-end`; 3.4 for `knowledge-check` (with `"seconds": 1.2`); 3.5 for `reflect` (with
`"seconds": 2`); 2.6 for `try-it`; 3.0 for `prompt`, `walk`, `demo-steps`, `scenario` and `code`; 2.8 for `quiz-answer`; 7.0 for
`quiz` (with `"seconds": 3`). In a silent tour the build may still note that the `knowledge-check`, `reflect` and `scenario` timers are
tight; at these durations each one finishes on screen, so those three notes can be left. The rendered tour is this type's
`example_video`. Set `"captions": false` and `"music": {"asset": "<track>.mp3", "volume_db": -6}` with the track in
`images[]`, plus the bench's images (listed in `example_assets`, each at its `url`). Render once per theme (`themes:
["academy-light", "academy-dark"]` on `create_walkthrough`, or two jobs).

**The quiz demo** (1 min 5 s, voiced; add a music bed at −20 dB if you like). Each `quiz` is followed by its `quiz-answer`; the build
holds the quiz for its countdown (`seconds`, default 10) after the narration. The whole spec:

```json
{ "kit": "goa-academy",
  "theme": "academy-light",
  "title": "Alberta AI Academy: quiz demo",
  "voice": {"provider": "elevenlabs", "name": "FyYFoP6qNryBV7G8rnI9"},
  "captions": true,
  "classification": "Unclassified",
  "kit_options": {"course": "Working with AI", "lesson": 3, "lessons": 8, "lesson_title": "Writing good prompts"},
  "scenes": [
    {"type": "course-open", "duration": 4.5, "id": "q1"},
    {"type": "quiz", "counter": "Question 1 of 3", "question": "Which part of a prompt tells the model what you want done?", "options": ["The role", "The task", "The context", "The format"], "answer": "B", "seconds": 10, "narration": "Quick quiz. Which part of a prompt tells the model what you want done? Is it the role, the task, the context or the format?", "id": "q2"},
    {"type": "quiz-answer", "explanation": "The task is the instruction itself: summarize, draft, compare or check. Without it the model has to guess what you want.", "notes": {"A": "Who the model acts as", "C": "What it needs to know", "D": "How the answer should look"}, "narration": "The answer is the task. It is the instruction itself: summarize, draft, compare or check. Without it, the model has to guess.", "id": "q3"},
    {"type": "quiz", "counter": "Question 2 of 3", "question": "You need a summary of a report that names clients. What should you do first?", "options": ["Paste the full report into a public AI tool", "Remove the names, then use your ministry's approved tool", "Ask a colleague to summarize it instead"], "answer": 2, "seconds": 8, "narration": "Question two. You need a summary of a report that names clients. What should you do first?", "id": "q4"},
    {"type": "quiz-answer", "explanation": "Personal information stays out of public tools. Remove it first, and use only the tools your ministry has approved.", "notes": ["Never: client names would leave government systems", "Safe and quick", "Works, but you lose the time savings"], "narration": "Remove the names, then use your ministry's approved tool. Personal information never goes into a public tool.", "id": "q5"} ] }
```

## A short complete example

```json
{ "kit": "goa-academy", "theme": "academy-light",
  "kit_options": { "course": "Working with AI in the Alberta public service", "lesson": 3, "lessons": 8, "lesson_title": "Writing good prompts",
                   "instructor": "Taught by the AI Academy team" },
  "scenes": [
    { "type": "course-open", "duration": 6 },
    { "type": "objectives", "items": ["Describe the four parts of a strong prompt", "Rewrite a vague request into a specific one"],
      "narration": "By the end of this lesson, you can describe the four parts of a strong prompt, and rewrite a vague request into a specific one." },
    { "type": "lesson-end", "next": "Lesson 4: Working with documents", "cta": "Continue the course", "duration": 6 } ] }
```
