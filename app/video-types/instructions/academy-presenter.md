# Alberta AI Academy lesson with a presenter (`academy-presenter`)

Instructor-led Alberta AI Academy lessons taught by the AI presenters Verity (left) and Tristan (right): a lip-synced presenter beside glass-panel motion graphics cued to the spoken words, full-frame clips and diagrams with the voice over, 1080p at 60 fps. Its own renderer and design system (the glass panels), not the deck engine. Lip-sync is paid (about $0.13 a generated second): the job stops after the narration for the owner to approve it and a budget (approve_presenter).

**Use it for:** an Academy lesson or module taught on camera by Verity, Tristan or both; a welcome or introduction from the Academy instructors; a short explainer with a human face.

**Length:** 20-600 s (2-10 minutes is usual).

**Kit:** `academy-presenter`, default theme `glass`.

**Scene order:** panel (who and what) → panels, clips and diagrams cued to the narration → panel with end-card.

## Rules for every lesson of this type
- Use only facts the requester gave you. Never invent names, numbers, dates or quotes.
- The narration is `paragraphs`, spoken word for word by the paragraph's presenter (Verity or Tristan, official voices). Plain spoken English: one idea per sentence, mostly under 20 words, no parentheses, numbers spelled the way they are said.
- Lip-sync pieces are cut only between sentences unless the spec sets `max_piece_seconds` (then a long sentence is cut at its longest pause), and long pieces fail more often: keep sentences short.
- To redo one piece of a finished lesson (a bad seam, a near miss), use approve_presenter with phase "retake" and retake.pieces: never change the words to force it.
- Every time is seconds or terms like "P3", "5:handful-0.35", "END", "DUR" (the guide's Times). A cue word must be said in that paragraph.
- A French lesson: `"language": "fr"` with the presenters `marie-pierre` and `michel` (Levels 1-3); write every on-screen text and the `badge` in French.
- Set `level` (1-4) to the Academy level the lesson belongs to: it picks the presenters' look for that level. Every lesson of a level uses the same level.
- Never restyle the glass panels: use the scene types and blocks as they are.
- The paid lip-sync starts only with approve_presenter, after the owner has heard the narration and set a budget. Ask the owner; do not approve for them.
- check_walkthrough {spec} before create; after create, poll get_video until phase is "awaiting_approval" and send the owner presenter.narration_url and presenter.plan.

## Scene reference
Every screen of this type is listed in get_video_type (`screens`, grouped by purpose in `screens_by_purpose` for the larger kits). Choose the screen that fits each idea and vary them; most ideas fit two or three screens. `get_screens` gives the full field guide, the JSON Schema and working example scenes for the screens you choose (HTTP: GET /api/v1/video-types/<slug>/screens?names=a,b). The whole guide, template, example and schema are also available one at a time (get_video_type with `part`).
