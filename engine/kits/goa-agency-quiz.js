/* goa-agency-quiz — the standard multiple-choice quiz, shared by goa-agency and goa-academy (it inherits every goa-agency type):
 *   quiz         the question slide: a question, 2-4 answer tiles (A-D) that land in order, and a countdown (10, 9, 8 …) on a ring that
 *                sweeps down and turns coral for the last three seconds, then "Time's up". The build holds the scene for the countdown
 *                (hold = seconds + 1.2 after the narration) unless the spec sets a hold.
 *   quiz-answer  the answer slide: the same question and tiles (taken from the quiz scene before it, or its own fields); the correct
 *                tile turns green with a check, the others dim with an optional short note each, and the explanation rises.
 * Nothing scales: tiles slide and fade; the countdown changes its numeral and colour only. Tiles size to their text (one shared size).
 */
(function () {
  const K = window.GOA_AGENCY, R = K.R, C = R.C, E = R.E, W = 1920, cl = R.cl;
  const LET = ['A', 'B', 'C', 'D'];
  const opts = (o) => (o || []).slice(0, 4).map((x) => (typeof x === 'string' ? { text: x } : x || {}));
  const answerIndex = (ans, os) => {
    if (typeof ans === 'number') return ans >= 1 && ans <= os.length ? ans - 1 : ans;   // 1-based
    const a = String(ans ?? '').trim(); const li = LET.indexOf(a.toUpperCase()); if (a.length === 1 && li >= 0 && li < os.length) return li;
    return os.findIndex((o) => String(o.text || '').toLowerCase() === a.toLowerCase());
  };
  const warn = (s, m) => { try { const w = window.__kitWarnings || []; const x = (s.id || 'quiz') + ': ' + m; if (!w.includes(x)) window.__kitWarnings = w.concat([x]); } catch (e) { /* no window */ } };

  // the tile grid both slides share: 2 x 2 when every option fits one line at the shared size, else one column; heights from the text
  function tileLayout(g0, os, top, bottom, x0, width, noteGap = 0) {
    const n = os.length, two = n >= 3 || n === 2, gap = 28 + noteGap;   // notes sit in the gap under each tile
    const tryCols = (cols, start = 50, minTh = 124, pad = 64) => {
      const tw = cols === 2 ? (width - 28) / 2 : width, inner = tw - 140;
      let sz = start; for (; sz > 22; sz -= 2) if (os.every((o) => { const ls = R.wrap(g0, o.text || '', R.font(600, sz), inner); return ls.length <= 2 && ls.every((l) => R.measure(g0, l, R.font(600, sz)) <= inner); })) break;
      sz = R.fitSize(g0, os.map((o) => o.text || '').sort((a, b) => b.length - a.length)[0] || '', 600, sz, 18, inner, 2);
      const lines = os.map((o) => R.wrap(g0, o.text || '', R.font(600, sz), inner)), maxL = Math.max(1, ...lines.map((l) => l.length));
      const th = Math.max(minTh, maxL * sz * 1.22 + pad), rows = Math.ceil(n / cols), h = rows * th + (rows - 1) * gap;
      return { cols, tw, inner, sz, lines, th, h, gap };
    };
    let L = two ? tryCols(2) : tryCols(1);
    if (L.cols === 2 && (L.sz < 34 || L.lines.some((l) => l.length > 1))) { const L1 = tryCols(1); if (L1.h <= bottom - top || L1.sz >= L.sz) L = L1; }
    // the grid must fit the space it is given: step the text and the tile height down together until it does
    for (let st = 44, mt = 100, pd = 44; L.h > bottom - top && st >= 24; st -= 2, mt = Math.max(72, mt - 6), pd = Math.max(30, pd - 2)) L = tryCols(L.cols, st, mt, pd);
    const y0 = top + Math.max(0, (bottom - top - L.h) / 2 * 0.6);   // a little above the middle of the free space
    L.tiles = os.map((o, i) => ({ o, x: x0 + (L.cols === 2 ? (i % 2) * (L.tw + 28) : 0), y: y0 + Math.floor(i / L.cols) * (L.th + L.gap), lines: L.lines[i] }));
    return L;
  }
  function drawTile(g, T, L, gr, k, state) {   // state: 'plain' | 'right' | 'wrong'
    const green = C.green, col = state === 'right' ? green : R.series(k, 4);
    const fill = state === 'right' ? (gr.dark ? R.rgba(green, 0.22) : R.mix(green, '#FFFFFF', 0.86)) : gr.field;
    R.card(g, T.x, T.y, L.tw, L.th, { fill, stroke: state === 'right' ? green : gr.fieldLine, width: state === 'right' ? 4 : 2, notch: 20, r: 16 });
    const bx = T.x + 56, by = T.y + L.th / 2;
    g.beginPath(); g.arc(bx, by, 30, 0, Math.PI * 2); g.fillStyle = state === 'right' ? green : (gr.dark ? R.rgba(col, 0.35) : '#FFFFFF'); g.fill(); g.lineWidth = 3; g.strokeStyle = state === 'right' ? green : col; g.stroke();
    if (state === 'right') R.trace(g, [[bx - 11, by + 1], [bx - 3, by + 9], [bx + 12, by - 8]], 1, { w: 5, color: '#FFFFFF', pad: 'none' });
    else R.text(g, LET[k], bx, by + 13, R.font(800, 36), gr.dark ? '#FFFFFF' : R.textOn(col, gr), { align: 'center' });   // white on a tinted badge on dark grounds
    const f = R.font(600, L.sz), ty = by - (T.lines.length - 1) * L.sz * 0.61 + L.sz * 0.35;
    T.lines.forEach((ln, j) => R.text(g, ln, T.x + 112, ty + j * L.sz * 1.22, f, gr.ink));
  }

  const S = {};
  // quiz: fields question, options [2-4], seconds (default 10), counter ("Question 2 of 5"), kicker (default "Quick quiz"), countdownCue,
  // answer (used by the quiz-answer slide; never shown here)
  S.quiz = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'); const g0 = R.g0(), T0 = s.t0, acc = R.accent(s), os = opts(s.options), n = os.length;
    if (n < 2) warn(s, 'a quiz needs 2 to 4 options');
    const sec = Math.max(3, Math.min(60, Math.round(s.seconds || 10))), qW = 1150;
    const q = s.question || s.headline || '', qsz = R.fitSize(g0, q, 800, 84, 44, qW, 3), ql = R.wrap(g0, q, R.font(800, qsz), qW);
    const top = 170, qTop = top + 56, qH = ql.length * qsz * 1.06, tl = tileLayout(g0, os, qTop + qH + 56, 990, 144, 1632);
    // every tile lands before the countdown can start (in a silent quiz the tiles would otherwise spread across the whole scene)
    const latest = s.t1 - sec - 0.9, ats = R.spread(s, os).map((x) => Math.max(x, T0 + 0.9)).map((x, i) => Math.max(T0 + 0.6 + i * 0.25, Math.min(x, latest - (n - 1 - i) * 0.3)));
    const tStart = cl(s.countdownCue != null ? R.cue(s, s.countdownCue, (ats[n - 1] || T0) + 0.6) : Math.max((ats[n - 1] || T0) + 0.6, s.voice ? s.voice.t1 + 0.2 : T0), T0 + 0.5, Math.max(T0 + 0.5, s.t1 - sec - 0.4));
    if (s.t1 - T0 < sec + 1.2) warn(s, `scene shorter than its ${sec} s countdown: add hold`);
    const cx = 1590, cy = top + 120, r = 104;
    api.addFn(L, T0, (g, t) => {
      let x = 144; R.rise(g, t, T0 + 0.1, (g) => { const f = R.mono(26, 600), k = s.kicker || 'Quick quiz'; x = 144 + R.text(g, k, 144, top + 8, f, R.textOn(acc, gr), { upper: true, tracking: 0.14 });
        if (s.counter) R.text(g, '· ' + s.counter, x + 16, top + 8, f, gr.soft, { upper: true, tracking: 0.14 }); }, 16);
      R.headline(g, t, s, ql, 144, qTop, qsz, gr.ink, { at: T0 + 0.3 });
      tl.tiles.forEach((T, k) => R.rise(g, t, ats[k], (g) => drawTile(g, T, tl, gr, k, 'plain'), 48, 0.45));
      // the countdown: a ring that empties clockwise, the remaining seconds in the middle; the last three seconds in coral
      const ru = R.prog(t, T0 + 0.5, 0.4); if (ru <= 0) return;
      const el = t - tStart, left = Math.max(0, sec - Math.max(0, el)), num = Math.ceil(left - 1e-6), late = el > 0 && left <= 3, done = el >= sec;
      const col = done ? C.coral : late ? C.coral : acc, frac = el <= 0 ? 1 : left / sec;
      g.save(); g.globalAlpha *= cl(ru * 2);
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = gr.dark ? R.rgba('#FFFFFF', 0.05) : '#FFFFFF'; g.fill(); g.lineWidth = 14; g.strokeStyle = gr.dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,44,78,0.08)'; g.stroke();
      for (let k = 0; k < sec; k++) { const a = -Math.PI / 2 + (k / sec) * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * (r + 18), cy + Math.sin(a) * (r + 18)); g.lineTo(cx + Math.cos(a) * (r + 26), cy + Math.sin(a) * (r + 26));
        g.lineWidth = 3; g.strokeStyle = k / sec < 1 - frac ? (gr.dark ? 'rgba(255,255,255,0.15)' : 'rgba(0,44,78,0.12)') : col; g.stroke(); }
      if (frac > 0) { g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); g.lineWidth = 14; g.lineCap = 'round'; g.strokeStyle = col; g.stroke(); }
      // the number alone inside the ring; its label sits under the ring, clear of the stroke and the ticks
      if (!done) { R.text(g, String(el <= 0 ? sec : num), cx, cy + 34, R.font(800, 96), late ? R.textOn(C.coral, gr) : gr.ink, { align: 'center', tracking: -0.02 });
        R.text(g, el <= 0 ? 'seconds' : 'seconds left', cx, cy + r + 62, R.mono(20, 600), gr.soft, { align: 'center', upper: true, tracking: 0.12 }); }
      else R.text(g, "Time's up", cx, cy + 14, R.font(800, 40), R.textOn(C.coral, gr), { align: 'center' });
      g.restore();
    });
  };

  // quiz-answer: fields quiz (the quiz scene's id; default: the nearest quiz before this scene), answer (A-D, 1-4 or the option text),
  // explanation (1-3 lines), notes (per option: an array in option order, or {A: "...", C: "..."}), kicker (default "Answer"),
  // answerCue, explanationCue. question / options default to the quiz's.
  S['quiz-answer'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'); const g0 = R.g0(), T0 = s.t0;
    const idx = api.SC.indexOf(s), src = (s.quiz && api.SC.find((x) => x.id === s.quiz)) || api.SC.slice(0, Math.max(0, idx)).reverse().find((x) => x.type === 'quiz') || {};
    const os = opts(s.options || src.options), ans = answerIndex(s.answer ?? src.answer, os);
    if (!(ans >= 0 && ans < os.length)) warn(s, 'quiz-answer: no correct option (give answer: "B")');
    const q = s.question || src.question || '', qsz = R.fitSize(g0, q, 700, 40, 28, 1632, 2), ql = R.wrap(g0, q, R.font(700, qsz), 1632);
    const noteOf = (k) => { const nt = s.notes; if (Array.isArray(nt)) return nt[k] || ''; if (nt && typeof nt === 'object') return nt[LET[k]] || nt[LET[k].toLowerCase()] || ''; return ''; };
    const ex = s.explanation || '', exW = 1500, esz = R.fitSize(g0, ex, 500, 34, 24, exW, 3), el = ex ? R.wrap(g0, ex, R.font(500, esz), exW) : [];
    const exH = el.length ? el.length * esz * 1.3 + 90 : 0, top = 170, qTop = top + 50, tilesTop = qTop + ql.length * qsz * 1.1 + 40;
    const hasNotes = os.some((_, k) => noteOf(k)), tl = tileLayout(g0, os, tilesTop, 990 - exH - (hasNotes ? 44 : 0) - 30, 144, 1632, hasNotes ? 34 : 0);
    const tAns = R.cue(s, s.answerCue, T0 + 0.5), tEx = Math.max(R.cue(s, s.explanationCue, tAns + 0.7), tAns + 0.4);
    const exY = Math.max(...tl.tiles.map((T) => T.y + tl.th)) + (hasNotes ? 56 : 30);
    api.addFn(L, T0, (g, t) => {
      let x = 144; R.rise(g, t, T0 + 0.05, (g) => { const f = R.mono(26, 600); x = 144 + R.text(g, s.kicker || 'Answer', 144, top + 8, f, R.textOn(C.green, gr), { upper: true, tracking: 0.14 });
        const c = s.counter || src.counter; if (c) R.text(g, '· ' + c, x + 16, top + 8, f, gr.soft, { upper: true, tracking: 0.14 }); }, 14);
      R.rise(g, t, T0 + 0.1, (g) => ql.forEach((ln, j) => R.text(g, ln, 144, qTop + qsz * 0.85 + j * qsz * 1.1, R.font(700, qsz), gr.soft)), 16);
      const dim = E.p3o(R.prog(t, tAns + 0.15, 0.35)), on = t >= tAns;
      tl.tiles.forEach((T, k) => { const right = k === ans;
        R.rise(g, t, T0 + 0.15 + k * 0.05, (g) => { g.save(); if (!right) g.globalAlpha *= 1 - 0.55 * dim; drawTile(g, T, tl, gr, k, right && on ? 'right' : 'plain'); g.restore();
          const nt = noteOf(k); if (nt && dim > 0) { g.save(); g.globalAlpha *= dim; R.text(g, R.ellipsize(g, nt, R.font(500, 26), tl.tw - 20), T.x + 12, T.y + tl.th + 34, R.font(500, 26), right ? R.textOn(C.green, gr) : gr.soft); g.restore(); } }, 24, 0.35);
        if (right) R.spark(g, T.x + 50, T.y + tl.th / 2, t, tAns, C.green, { r: 46 }); });
      if (el.length) R.rise(g, t, tEx, (g) => {
        R.card(g, 144, exY, 1632, exH - 20, { fill: gr.dark ? R.rgba(C.green, 0.12) : R.mix(C.green, '#FFFFFF', 0.92), stroke: R.rgba(C.green, 0.5), width: 2, notch: 20, r: 16 });
        R.text(g, 'Why', 184, exY + 46, R.mono(22, 600), R.textOn(C.green, gr), { upper: true, tracking: 0.14 });
        el.forEach((ln, j) => R.text(g, ln, 184, exY + 46 + 18 + esz * 0.9 + j * esz * 1.3, R.font(500, esz), gr.ink));
      }, 30);
    });
  };
  K.addScenes(S);
})();
