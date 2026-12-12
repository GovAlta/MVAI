/* film.js — binds a TIMELINE (content) to a STYLE (look) on the seekable stage.
 *
 * window.TIMELINE = { W, H, FPS, duration, audio, cues: [ {type, t0, t1, ...} ] }
 *   cue types (a style may implement any; missing types fall back to 'lyric' or are skipped):
 *     title    {text, sub, kicker}                     — big title slam
 *     lyric    {lines:[{text, t0, t1, words:[{w,s,e}]}], hero?:'word'} — sung lines, word-timed
 *     fact     {kicker, big, label, note}              — one number/claim card
 *     facts    {items:[{t, big, label}]}               — rapid-fire facts on beats
 *     caption  {text}                                  — small lower-third over other cues
 *     cta      {kicker, text, sub, date, url}          — end card / call to action
 *     break    {}                                      — instrumental, style shows its signature motion
 *
 * window.STYLE = {
 *   name, fonts:[css font strings to preload],
 *   bg(g, ctx)                 — background every frame (ctx below)
 *   cues: { title(g, cue, ctx), lyric(...), fact(...), facts(...), caption(...), cta(...), break(...) },
 *   post(g, ctx)               — overlays: grain, vignette, flashes
 * }
 * ctx = { t, frame, W, H, M, lt (seconds since cue start), dur (cue length), u (0..1 through cue),
 *         beat (pulse 0..1 on every beat), down (pulse on downbeats), hit (onset pulse),
 *         energy (0..1 loudness), beatIdx, section (index into BEATS.sections), cue (current main cue) }
 */
(function () {
  const TL = window.TIMELINE, S = window.STYLE, A = M.A;
  const W = TL.W || 1920, H = TL.H || 1080;
  const sections = A.sections || [0];
  const sectionAt = (t) => { let k = 0; for (let i = 0; i < sections.length; i++) if (sections[i] <= t) k = i; return k; };
  const cues = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const OVERLAYS = new Set(['caption']);

  function ctxAt(t, frame) {
    return { t, frame, W, H, M, beat: M.pulse(t, A.beats, 7), down: M.pulse(t, A.downbeats, 4.5), hit: M.pulse(t, A.hits, 10),
      energy: M.energy(t), beatIdx: M.beatIndex(t), section: sectionAt(t) };
  }

  function draw(g, t, frame) {
    const base = ctxAt(t, frame);
    const main = cues.filter((c) => !OVERLAYS.has(c.type) && t >= c.t0 && t < c.t1);
    base.cue = main[main.length - 1] || null;
    S.bg && S.bg(g, base);
    for (const c of cues) {
      if (t < c.t0 || t >= c.t1) continue;
      const fn = S.cues[c.type] || (c.type === 'break' ? null : null);
      if (!fn) continue;
      const lt = t - c.t0, dur = c.t1 - c.t0;
      g.save(); fn(g, c, { ...base, lt, dur, u: lt / dur }); g.restore();
    }
    S.post && S.post(g, base);
  }

  M.stage({ W, H, FPS: TL.FPS || 30, DUR: TL.duration, fonts: S.fonts || [], draw, audio: TL.audio });

  // ---- shared helpers styles can use ----
  // active word index in a lyric line at time t (-1 before first word)
  M.wordAt = (line, t) => { let k = -1; (line.words || []).forEach((w, i) => { if (w.s <= t) k = i; }); return k; };
  // current line of a lyric cue (latest started)
  M.lineAt = (cue, t) => { let k = 0; cue.lines.forEach((l, i) => { if (l.t0 <= t) k = i; }); return k; };
  // lay out word tokens into wrapped rows; returns [{w, s, e, x, y, width, row}], plus .rows and .height
  // o: {size, family, weight, tracking, maxW, lineH (multiplier), align 'left'|'center'}
  M.layoutWords = function (g, words, o) {
    const size = o.size, lh = size * (o.lineH || 1.0), space = M.measure(g, ' ', o) * (o.spaceMul || 1);
    const rows = [[]]; let x = 0;
    for (const w of words) {
      const ww = M.measure(g, w.w, o);
      if (x > 0 && x + ww > o.maxW) { rows.push([]); x = 0; }
      rows[rows.length - 1].push({ ...w, x, width: ww }); x += ww + space;
    }
    const out = [];
    rows.forEach((r, ri) => {
      const rw = r.length ? r[r.length - 1].x + r[r.length - 1].width : 0;
      const off = o.align === 'center' ? -rw / 2 : o.align === 'right' ? -rw : 0;
      r.forEach((w) => out.push({ ...w, x: w.x + off, y: ri * lh, row: ri }));
    });
    out.rows = rows.length; out.height = rows.length * lh; return out;
  };
  // fit a font size so text spans maxW (clamped)
  M.fit = (g, str, maxW, o, min = 20, max = 600) => { const w = M.measure(g, str == null ? '' : String(str), { ...o, size: 100 }) || 1; return M.clamp(100 * maxW / w, min, max); };
})();
