# Writing a style for the motion-studio engine

A **style** is one JS file, `engine/styles/<name>.js`, that sets `window.STYLE`. It decides how every
cue type in a timeline looks and moves. Content (lyrics, facts, CTA) lives in the timeline and is
never written into a style. That means any style can render any project's timeline.

Reference implementation: `engine/styles/swiss.js`. Read it first. Engine: `engine/motion.js`
(global `M`) and `engine/film.js` (cue dispatch + helpers). Do not edit the shared engine files.
Put private helpers inside your style's IIFE.

## Contract

```js
(function () {
  window.STYLE = {
    name: 'mystyle',
    fonts: ['400 100px "Anton"', '700 30px "Inter"'],  // every face you draw with, preloaded before frame 0
    bg(g, c) {},        // paint the whole frame background, every frame. Draw an opaque fill first.
    cues: {
      title(g, cue, c) {},   // {kicker, text, sub}          big title
      lyric(g, cue, c) {},   // {lines:[{text,t0,t1,words:[{w,s,e}]}], hero:bool, section}
      fact(g, cue, c) {},    // {kicker, big, label, note}   one claim
      facts(g, cue, c) {},   // {kicker, items:[{t,big,label}]} rapid-fire, item i starts at items[i].t
      caption(g, cue, c) {}, // {text}  lower-third overlay; draws on top of the current main cue
      cta(g, cue, c) {},     // {kicker, text ('|' = line break), date, sub}  end card, holds to the end
    },
    post(g, c) {},      // overlays after cues: grain, vignette, scanlines
  };
})();
```

`c` (context): `t` (absolute seconds), `frame`, `W`, `H` (1920×1080), `M`, `lt` (seconds since the cue
started), `dur`, `u` (0..1 through the cue), `beat` (1 on each beat, decays), `down` (1 on each
downbeat), `hit` (onset pulse × strength), `energy` (0..1 loudness), `beatIdx`, `section` (index of the
music section), `cue` (the main cue now active; bg can react to its type).

Lyric word times are **absolute** (`w.s`, `w.e`): compare with `c.t`. Use `M.lineAt(cue, t)` for the
current line and `M.layoutWords(g, words, {size, family, weight, tracking, maxW, lineH, align})`
for wrapped word positions. `M.fit(g, str, maxW, fontOpts, min, max)` returns a font size.

## Toolbox (motion.js)
- `M.sp(t, 'snappy'|'ui'|'panel'|'heavy'|'playful'|'camera')`: closed-form springs, 0→1. `M.spring(t, zeta, hz)`.
- `M.track(t, [[time, value], ...])`: one value with many targets (cursor, morphing box).
- `M.e(t, a, b, M.ease.outExpo)`: eased progress across [a, b]. Eases: outExpo, outQuint, inOutQuart, inExpo, outBack, inOutSine, inOutCubic.
- `M.letters(g, str, x, y, lt, {size, family, color, stagger, out, tracking, rise, rot, align})`: per-glyph masked spring reveal, with `out` = exit time.
- `M.text(g, str, x, y, {size, family, weight, color, tracking (em), align, stroke})`, `M.measure`, `M.wrap`.
- `M.rng(seed)` (seeded), `M.noise(x, seed)`, `M.loopNoise`, `M.hash`.
- `M.grain(g, W, H, frame, amt)`, `M.vignette`, `M.halftone(g, x, y, w, h, step, fn(x,y)->0..1, color)`, `M.rr` (rounded rect path), `M.hex('#rrggbb', a)`.
- `M.A.beats / downbeats / hits / sections / energy10hz`, `M.pulse(t, arr, k)`, `M.lastOf(arr, t)`, `M.beat(n)`.

## Hard rules (from the 18-repo survey, see skills/motion-studio/doctrine/skills-survey.md §2)
1. **Pure function of t.** No Math.random, Date, timers, CSS animation or state carried between frames. Precompute at load if needed (seeded).
2. **Sync.** Every sung word appears on its own timestamp (lead it by 40–80 ms). State changes go on beats, big moves on downbeats. Use `c.beat`/`c.down` for pulses, never a free-running sine alone.
3. **Readability.** Lyric text ≥ 110 px, labels ≥ 24 px, 4.5:1 contrast on every frame. Text never moves while being read (settle within 0.4 s). Nothing touches the frame edge: 96 px safe margin. No overlaps between text blocks. A caption may appear while a lyric line shows, so keep lyrics out of the bottom 200 px or move them up while a caption is active (check `TIMELINE.cues` for an active caption).
4. **One accent** with one meaning. No purple→blue gradients, neon glow, lens flares, decorative particle bursts, centred-title-on-gradient, or everything fading in. No corner labels or frame borders as decoration.
5. **One hero move per moment.** Secondary moves travel 50–70% as far and start 100–200 ms later.
6. **Variety over 3.6 minutes.** The film is 216.8 s. The background must evolve by section (`c.section`, `c.cue.type`, `c.cue.section`: verse, pre, chorus, call, bridge, outro). Choruses hit harder than verses. Something new every 2–4 s.
7. **Any video, not one video.** A style is used for every future film, so never write content into it: no words, names, dates or
   lines from the test song, and no special cases keyed on one cue's text. Emphasis comes from the content: `M.hero(word)` (hook words,
   fact words, numbers, or `TIMELINE.emphasis`) and `M.key(word)` (the video's own title terms, or `TIMELINE.key`); `M.heroTest` /
   `M.keyTest` are drop-ins with `.test()`. Handle missing fields (no kicker, sub, label or date), long and accented text, many fact items,
   short films and films without lyrics or sections.
8. **Truth.** Show only the text in the timeline. Never invent numbers, logos, people or screens. No Government of Alberta logo.
9. Frame 0 is a finished composition, not black.
10. Exits are faster than entrances (≈ 60%).
11. Performance: keep a frame under ~40 ms (avoid per-pixel JS loops every frame; cache static layers in offscreen canvases at load).

## Workflow (gates)
0. **Stress gate (required before a style ships):** `node engine/stress.mjs <name>` renders it on `stress/song2` (another song),
   `stress/explainer` (a 19 s narrated explainer) and `stress/edge` (long, accented text, big numbers, six rapid facts) and flags clipped,
   off-margin, overlapping or foreign text, blank frames and page errors (exit 1). Read the three sheets in `out/stress/` too.
1. Write `engine/styles/<name>.js` and `films/<name>/index.html`:
   `sed -e 's/__STYLE__/<name>/' -e 's#__TIMELINE__#../../content/timeline.js#' engine/film.html > films/<name>/index.html`
2. Stills sheet (also prints page errors):
   `node engine/stills.mjs films/<name>/index.html --t 2,6.5,11,15.5,19,24,30.5,40,50,62.8,71,80,89.6,94,101,106,126,137,170,177,187,192,206,212 --cols 6 --w 400 --out out/review/<name>.stills.png`
   Then **Read the PNG and judge only the pixels**: score 1–10 for hook, phone readability, composition, variety, motion, brand fit. List the 3 worst defects, fix them, re-render. Do at least 3 rounds, until every score is ≥ 8.
   To check motion, render tight sequences such as `--t 61.2,61.3,61.4,61.5,61.6,61.8` around a beat or word.
3. Full render (only for film styles):
   `node engine/render.mjs films/<name>/index.html --out out/films/<name>.mp4 --workers 10 --audio audio/track.mp3`
   then `engine/review.sh out/films/<name>.mp4 audio/beats.json` and read the `.contact.png`.
4. Gallery clip (all styles): `node engine/render.mjs films/<name>/index.html --from 59.5 --to 75.5 --out out/gallery/<name>.mp4 --workers 8 --audio audio/track.mp3 --scale 0.5`
   and stills `node engine/stills.mjs films/<name>/index.html --t 6.5,62.8,11,89.6,206 --cols 5 --w 480 --full --out out/gallery/<name>.png`
