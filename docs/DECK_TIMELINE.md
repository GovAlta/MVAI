# Compiled walkthrough timeline (renderer contract)

`pipeline/deck_build.py` turns a walkthrough spec (`app/schemas/walkthrough.schema.json`) into `content/timeline.js`:
`window.TIMELINE = {...}`. The renderer `engine/deck.js` (loaded by `engine/deck.html`) paints any time `t` from it, through the same
seek(t) stage as the motion styles (`M.stage`, `window.seek`, `window.__ready`). All times are absolute seconds.

```js
window.TIMELINE = {
  mode: 'deck', W: 1920, H: 1080, FPS: 30, duration: 184.2,
  type: 'walkthrough' | 'explainer' | 'briefing' | 'story',
  title, subtitle, theme: 'civic' | 'slate' | 'paper' | 'midnight' | 'signal', accent: '#RRGGBB' | null,
  captions: true, progress: true, footer: 'Example data' | null,
  chapters: [{ t: 0, title: 'Getting started' }, ...],
  scenes: [{
    id, type,                       // title chapter bullets image split stats chart quote steps compare diagram code cta
    t0, t1,                         // scene span; the next scene's enter transition overlaps t1 - enter.dur .. t1 is NOT used: transitions happen at t0 of the entering scene
    enter: { type: 'cut' | 'fade' | 'slide' | 'wipe' | 'zoom', dur: 0.6 },
    chapter: 'Getting started', index: 3, count: 24,      // for the progress footer
    kicker, title, subtitle,
    voice: { t0, t1 } | null,       // when this scene's narration is spoken
    words: [{ w, s, e }],           // this scene's narration, word timings (absolute) — for captions
    bullets: [{ text, sub, mark, t }],            // t = reveal time (cue spoken, or even stagger)
    stats:   [{ value, label, delta, t }],
    steps:   [{ title, text, t }],
    image:   { src: '../../assets/shot1.png', w: 1600, h: 1000, kind: 'screenshot', generated: false, credit, alt } | null,
    image_side: 'left' | 'right',
    motion: 'none' | 'kenburns' | 'focus',
    focus:   [{ t, region: [x, y, w, h], label, style: 'box' | 'spotlight' | 'badge' | 'arrow' | 'blur', zoom: 1.6 }],  // region in image fractions
    chart:   { kind: 'bar' | 'line' | 'hbar', unit, rows: [['Q1', 42], ...], highlight, t, source },
    quote:   { text, by },
    compare: { left: { title, items: [] }, right: { title, items: [] }, t },
    diagram: { layout: 'flow' | 'cycle' | 'hub', nodes: [{ id, label, sub, t }], edges: [['a', 'b', 'label?']] },
    code:    { lang, text, highlight: [3, 4] },
    cta:     { text, detail, link },
  }],
};
```

Rendering rules:
- Determinism: a pure function of `t`; images are preloaded before `window.__ready`.
- Pacing: an element appears at its `t` (spring in about 0.4 s). It never moves while it is being read, except for focus zooms.
- `image` + `motion: 'focus'`: at each `focus.t` the camera eases (about 0.9 s, in-out) to frame the region at `zoom`. The callout
  (box, spotlight, badge, arrow or blur) and its `label` appear when the zoom settles. Between focuses it holds; after the last one it eases out to fit.
- Generated images always carry a small "AI-generated illustration" label. `credit` is shown small under the image.
- Captions: a lower band with at most 2 lines and about 42 characters per line, phrase-chunked from `words`. The current word is highlighted.
  When a focus region sits in the bottom 25% of the frame, the captions move to the top.
- Footer, when `progress` is on: the chapter name, `index / count`, and a thin progress bar across the duration, plus `footer` text on the right.
- Themes define colours, fonts and surface textures. All five must render every scene type legibly at 1080p and on a phone (360 px wide).
