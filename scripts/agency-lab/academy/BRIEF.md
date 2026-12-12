# goa-academy: brief for scene-family builders

We are building **goa-academy**, the video format for the **Alberta AI Academy**: a series of long-form lessons (5 to 30 minutes) that
teach public servants to work with AI. It must feel cohesive with the other Government of Alberta kits (same three-zone layout,
same motion rules) but have its own identity: Plus Jakarta Sans, a graph-paper board (white or cool grey) and a slate/navy board for
dark mode, a tight Alberta palette (GoA blue #0070C4, teal #0F8B8D, green #2E8B57, gold #E5A100, coral #D9573B, violet #6A4C9C,
navy ink #002C4E), highlighter marks (`X.highlight`), mono tags (`X.tag`), and a learning-path motif on covers. Long-form teaching
needs clarity and calm pacing within each screen, but entrances are still lively (slide + small positional overshoot).

## How the kit is built (read these first, do not edit them)
- `engine/kits/goa-academy.js` — the academy core: skin (palette, grounds, fonts), chrome,
  transition, helpers `X` (`X.P` palette, `X.SPECTRUM`, `X.highlight(g,t,at,x,y,w,size,color)`, `X.tag(g,str,x,y,color,{fill,ink,size})`,
  `X.opt()`, `X.dark()`), and the frame scenes course-open, lesson-title, objectives, agenda, recap, lesson-end. Study these six as the
  house style for academy screens.
- `engine/kits/goa-agency.js` — the shared runtime `R` (text, wrap, fitSize, rise, pop, headline,
  trace, pulse, card, rr, icon, badge, spread, cue, accent, series, textOn, setGround …). Every academy and agency scene uses it.
- Register your types from your file with `window.GOA_ACADEMY.addScenes({ 'type'(L, s, api) { ... } })`. File skeleton:
  `(function () { const K = window.GOA_ACADEMY, R = K.R, X = K.X, P = X.P, E = R.E, W = 1920, H = 1080; const S = {}; ... K.addScenes(S); })();`
- Docs on the deck engine contract: `docs/KITS.md` ("Kit scene builder" and rules).

## Rules (all non-negotiable; the owner has asked for each of these)
1. **Layout**: 1920x1080. Content between y 150 and y 1000 (the engine draws content screens at 94.5 % into that box); x 144..1776.
   Top banner (y 44..100) and bottom caption bar (y 962+) belong to the chrome — never draw there.
2. **Never animate text size**: no scale on anything that holds text, no drifting zoom. Elements move (translate) and fade.
3. **Boxes fit their content**: compute every card/box height from its wrapped text; when space is short, step sizes down together
   (one shared title size and one shared text size per row of cards); use `R.fitSize` (it guarantees long single words fit).
4. **Lists build in order**: get entrance times with `R.spread(s, items)` (it keeps written order even when a later cue is spoken first).
5. **No decoration for its own sake**: no edge traces on content screens, no microchip, no bursts, no cartoon devices; plain specific
   icons (Lucide names via `R.icon`). Traces inside a diagram are fine when they carry meaning.
6. **Plain words** in any default text: no "X, not Y" constructions, no jargon.
7. Pure function of t, under ~25 ms a frame, deterministic. Missing optional fields simply do not draw. Overlong text shrinks, wraps,
   then ellipsizes with a warning (`window.__kitWarnings`).
8. Both themes must work (`academy-light`, `academy-dark`; grounds board/paper/night/navy/spectrum via `R.setGround(L, s, dflt)`).

## Your deliverables
- `engine/kits/goa-academy-<family>.js` with your scene types.
- `app/schemas/kits/goa-academy.<family>.json` = `{ "$defs": { type: schema } }` (same shape as `app/schemas/kits/goa-agency.story.json`;
  include the common fields listed there).
- `docs/kits/goa-academy-<family>.md`: one `## type` section per type: what it shows, when to use it in a lesson, field table, limits,
  a JSON example.
- `scripts/agency-lab/academy/<family>.json` example spec (realistic AI Academy lesson content, fictional data, no real people).

## The lab
`cd scripts/agency-lab && node lab.mjs academy/<family>.json --job <unique 12-hex> --at 0.1,0.5,0.95 --w 600 --out academy/<family>.jpg`
(`--theme academy-dark` for dark; `--only type,type`). Use your own job id (learn a9e1ac000010, ai a9e1ac000020). Look at every sheet.
Then run `node overflow.mjs academy/<family>.json --job <id>` in both themes: it must print "no overflow found".
Report back (under 250 words): types with one line each, files, sheets you looked at last, limits.
