# The standard multiple-choice quiz (goa-agency and goa-academy)

Two scene types used as a pair: `quiz` asks, `quiz-answer` answers. They work in both the Agency and the Academy formats (the Academy
inherits every goa-agency type) and in both themes.

## quiz

The question slide: a mono kicker ("Quick quiz") with an optional counter ("Question 2 of 5"), the question (up to 3 lines), 2-4 answer
tiles A-D that land in order, and a countdown ring top-right. The ring shows the seconds left, empties clockwise as they run out,
turns coral for the last three seconds and ends on "Time's up". The countdown starts after the narration (or on `countdownCue`).
**Timing is automatic**: the build holds the scene for `seconds + 1.2` after the narration unless you set `hold`; a silent quiz is
lengthened to `seconds + 4`. The `answer` is stored here and shown only on the answer slide.

| Field | Type | Meaning |
|---|---|---|
| question | string ≤ 160 | Up to 3 lines |
| options | 2-4 strings (≤ 90) or `{text, cue}` | The tiles A-D; 2 x 2 when they are short, one column when they are long |
| answer | "B", 2 or the option text | The correct option |
| seconds | 3-60 (default 10) | Countdown length |
| counter | string ≤ 30 | "Question 2 of 5" |
| kicker | string ≤ 30 | Default "Quick quiz" |
| countdownCue | cue | Start the countdown on a phrase instead of after the narration |

## quiz-answer

The answer slide. It takes the question, options, answer and counter from the nearest `quiz` before it (or the one named by `quiz`),
so it usually needs only `narration` and `explanation`. The correct tile turns green with a check; the others dim; each tile can carry
a short note (`notes`); the explanation rises in a green "Why" card. Give it its own narration ("The answer is B, the task…").

| Field | Type | Meaning |
|---|---|---|
| explanation | string ≤ 240 | Why, 1-3 lines |
| notes | list in option order, or `{"A": "...", "C": "..."}` | A short note under each option (≤ 60 characters) |
| quiz | scene id | Which quiz this answers (default: the nearest before it) |
| question, options, answer, counter | as in quiz | Only to override the quiz's |
| kicker | string ≤ 30 | Default "Answer" |
| answerCue, explanationCue | cue | When the answer lights up and when the explanation rises |

```json
{ "type": "quiz", "counter": "Question 1 of 3", "question": "Which part of a prompt tells the model what you want done?",
  "options": ["The role", "The task", "The context", "The format"], "answer": "B", "seconds": 10,
  "narration": "Which part of a prompt tells the model what you want done? Is it the role, the task, the context or the format?" },
{ "type": "quiz-answer", "explanation": "The task is the instruction itself: summarize, draft, compare or check.",
  "notes": { "A": "Who the model acts as", "C": "What it needs to know", "D": "How the answer should look" },
  "narration": "The answer is the task. It is the instruction itself, so without it the model has to guess." }
```
