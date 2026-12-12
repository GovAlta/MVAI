# Video types: named formats an agent can fill

A **video type** is a named, documented format: a slug, what it is for, a kit and theme, a JSON template, instructions, a field
guide, the JSON Schema and a complete example (with its images). An agent never has to design a video; it picks a type, fills the
template with the requester's facts, checks it and submits it.

| Slug | For | Kit / theme |
|---|---|---|
| `prototype-explainer` | 1-3 min explainer of a prototype or new service: problem, how it works on animated screens, AI, integrations, try it | goa-kinetic / goa-dark |
| `story-briefing` | narrated change or programme story: chapters, people, counters, clocks, checklists, decisions | goa-kinetic / goa-dark |
| `systems-diagram` | animated architecture and process diagrams | goa-kinetic / goa-dark |
| `app-walkthrough` | trainer walkthrough of an app: chapter cards, screenshots or recordings with highlight, cursor, clicks | goa-kinetic / goa-dark |
| `workflow-explainer` | one video per business workflow: flow diagram, then each step on its screen; for catalogues of many workflows | goa-kinetic / goa-dark |
| `daily-briefing` | short daily or weekly briefing: bullets, pictures, grid, screen tour | goa-briefing / briefing-light |
| `budget-briefing` | Budget-2027-style presentation with charts, tables and the blue narration band | goa-b27 / b27-review |
| `showcase-film` | cinematic product film from screen recordings: clips, part titles, lower thirds, cost bars | goa-showcase / showcase |
| `agency-explainer` | Agency 2026 showcase explainers and sizzles: a splash in the invite's circuit-board look and 46 screens (story, data, time, structure); caption bar with the spoken word highlighted | goa-agency / agency-light, agency-dark |
| `academy-lesson` | Alberta AI Academy lessons, 5-30 min: lesson frame, teaching and AI skills screens plus every Agency screen and the app walkthrough; graph paper and slate, whole-lesson progress | goa-academy / academy-light, academy-dark |
| `academy-presenter` | instructor-led Academy lessons taught by the AI presenters Verity and Tristan: lip-synced presenter beside glass-panel motion graphics, 1080p60. Its own renderer, not the deck engine. Lip-sync (Higgsfield) is paid: the job stops after the narration until the owner sends `approve_presenter {job_id, narration_approved: true, budget_usd}` (at most `MV_PRESENTER_MAX_USD` per lesson) | academy-presenter / glass |

## The loop (MCP tool names, REST in brackets)
1. `list_video_types` (`GET /api/v1/video-types`): pick a slug.
2. `get_video_type {slug}` (`GET /api/v1/video-types/<slug>`): `instructions`, `guide` (every field of every scene type), `template`,
   `example`, `example_assets` (URLs), `schema`, `themes`. The bare template: `GET /api/v1/video-types/<slug>/template?download`.
3. Fill the template. Replace every `FILL: ...` value with the requester's facts, delete scenes you do not need, repeat scene types as needed.
   Images and clips: name them in `assets` and send them in `images[]` as `{name, base64}` or `{name, url}`.
4. `check_walkthrough {spec}` (`POST /api/v1/walkthrough/check`). While placeholders are left it reports only those. Then it runs the kit's
   JSON Schema, checks every cue against its scene's narration, and runs the Simplified Technical English and spoken-narration rules.
   Fix every `error`; `ok: true` means the spec is ready.
5. `create_walkthrough {spec, images, library: {collection, title}}` (`POST /api/v1/walkthroughs`). `library` posts the finished video in the
   MVAI app library: your own, private (`list_library`, `GET /api/v1/library?collection=`).
6. Poll `get_video` / `GET /api/v1/jobs/<id>` every 20-30 s until `phase` is `done`. Renders run on the Cloud Run render pool, so many
   videos (for example one per workflow) can be submitted at once and render in parallel.

## Classification
Every video is **Unclassified** unless the requester names a level (`"classification"`). The marking is drawn on every frame.
Protected B or higher stops the build unless `"external_processing_ok": true` (see `docs/KITS.md`).

## Adding a type
`app/video-types/<slug>.json` (`slug, title, description, use_for, kit, theme, length, order, guide, example, template, instructions,
scene_types, example_assets, example_assets_dir`), `templates/<slug>.json` and `instructions/<slug>.md`. `python3 scripts/make_video_types.py` (the generator that
built the first eight; the later types were written by hand) derives each template from its example (one scene per type, strings replaced by `FILL:` hints).
