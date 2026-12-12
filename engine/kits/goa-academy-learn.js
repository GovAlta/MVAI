/* goa-academy-learn: the teaching screens of the Alberta AI Academy kit, added with GOA_ACADEMY.addScenes.
 * Types: knowledge-check, reflect, try-it, tip, do-dont, case-study, scenario, glossary, resources, module-map.
 * House rules (goa-academy.js): content in x 144..1776, y 150..1000; nothing that holds text scales (things slide and fade); every box
 * is sized from its wrapped text, and a row of boxes shares one title size and one text size; lists land in written order
 * (R.spread); plain Lucide-shaped icons only. Cues are exact narration phrases ("word#2" = 2nd occurrence) or seconds from the scene
 * start. Pure function of t. Overlong text shrinks, wraps, then ellipsizes, and each cut pushes '<scene id>: ...' to window.__kitWarnings.
 */
(function () {
  const K = window.GOA_ACADEMY; if (!K) return;
  const R = K.R, X = K.X, P = X.P, E = R.E, cl = R.cl, W = 1920, H = 1080;
  const X0 = 144, X1 = 1776, CW = X1 - X0, TOP = 170, BOT = 990, TAU = Math.PI * 2;
  const SP = X.SPECTRUM;
  const G0 = document.createElement('canvas').getContext('2d');

  // ---------- helpers ----------
  const warn = (s, msg) => { try { const m = (s.id || s.type) + ': ' + msg, w = window.__kitWarnings || (window.__kitWarnings = []); if (!w.includes(m)) w.push(m); } catch (e) { /* no window */ } };
  const short = (str, n = 40) => { const x = String(str || '').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n - 1) + '…' : x; };
  const capN = (s, arr, n, what) => { const a = Array.isArray(arr) ? arr : []; if (a.length > n) warn(s, `${a.length - n} of ${a.length} ${what} dropped (at most ${n})`); return a.slice(0, n); };
  const obj = (x, k = 'text') => (x && typeof x === 'object' ? x : { [k]: x == null ? '' : String(x) });
  // fit one text: the largest size hi..lo that wraps into maxLines (R.fitSize also shrinks for one long word); past that, an ellipsis
  const fit = (s, str, weight, hi, lo, maxW, maxLines, what = 'text', quiet = false) => {
    str = String(str || ''); const size = R.fitSize(G0, str, weight, hi, lo, maxW, maxLines), font = R.font(weight, size);
    let lines = R.wrap(G0, str, font, maxW), cut = false;
    if (lines.length > maxLines) { lines = [...lines.slice(0, maxLines - 1), R.ellipsize(G0, lines.slice(maxLines - 1).join(' '), font, maxW)]; cut = true; }
    lines = lines.map((l) => { if (R.measure(G0, l, font) > maxW) { cut = true; return R.ellipsize(G0, l, font, maxW); } return l; });
    if (cut && !quiet) warn(s, `${what} shortened with "…" (${maxLines} line${maxLines > 1 ? 's' : ''} at ${size} px): "${short(str)}"`);
    return { size, font, lines, cut, n: lines.length };
  };
  // fit a row of texts at ONE shared size (the smallest any of them needs, never below lo); only a text with a word too long for
  // the box at that size goes smaller on its own (R.fitSize), so one odd word does not shrink the whole row
  const fitAll = (s, strs, weight, hi, lo, maxW, maxLines, what = 'text', quiet = false) => {
    const size = Math.min(hi, ...strs.filter(Boolean).map((x) => Math.max(lo, R.fitSize(G0, String(x), weight, hi, lo, maxW, maxLines))));
    const fs = strs.map((x, i) => fit(s, x, weight, size, size, maxW, maxLines, `${what} ${i + 1}`, quiet));
    return { size, fs, max: Math.max(1, ...fs.map((f) => (strs[fs.indexOf(f)] ? f.n : 0))) };
  };
  // balance a fitted block's lines (no one-word orphan): narrow the measure while the line count holds
  const bal = (f, str, maxW) => { if (f.lines.length > 1 && !f.cut) { let w = maxW; const n0 = f.lines.length; while (w > 400 && R.wrap(G0, str, f.font, w - 20).length === n0) w -= 20; f.lines = R.wrap(G0, str, f.font, w); } return f; };
  // the scene headline top-left: fitted, balanced lines, highlight words in the accent, rises on its cue
  function head(s, gr, o = {}) {
    const str = o.text ?? s.headline ?? ''; if (!str) return null;
    const f = fit(s, str, 800, o.hi || 84, o.lo || 56, o.maxW || 1560, o.lines || 2, 'headline');
    bal(f, str, o.maxW || 1560);
    const at = R.cue(s, s.headlineCue, s.t0 + 0.3), y = o.y ?? TOP, lh = f.size * 1.06;
    return { ...f, at, y, h: f.lines.length * lh, bottom: y + f.lines.length * lh, draw: (g, t, col = gr.ink) => R.headline(g, t, s, f.lines, o.x ?? X0, y, f.size, col, { at, lh: 1.06 }) };
  }
  const tagW = (str, size = 22) => R.measure(G0, str, R.mono(size, 600), 0.12, true) + 28;
  const tint = (col, gr, k = 0.12) => (gr.dark ? R.rgba(col, k * 1.4) : R.mix(col, '#FFFFFF', 1 - k));
  const tc = (c, gr) => R.textOn(c, gr);
  const GREEN = P.green, CORAL = P.coral;
  // a slide in from the side with the house overshoot (R.rise is the vertical one)
  const slide = (g, t, at, fn, dx = 70, dur = 0.46) => { const u = R.prog(t, at, dur); if (u <= 0) return; g.save(); g.globalAlpha *= cl(u * 1.8); g.translate((1 - E.backo(u, 1.15)) * dx, 0); fn(g); g.restore(); };
  const fade = (g, a, fn) => { if (a <= 0) return; g.save(); g.globalAlpha *= a; fn(g); g.restore(); };
  const drawLines = (g, f, x, y, lh, col, o) => f.lines.forEach((ln, j) => R.text(g, ln, x, y + j * lh, f.font, col, o));
  // ---------- icons: Lucide outlines (24-unit grid, stroke 2), drawn as paths so they need no asset ----------
  const circ = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const ICONS = {
    lightbulb: ['M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5', 'M9 18h6', 'M10 22h4'],
    'triangle-alert': ['m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3', 'M12 9v4', 'M12 17h.01'],
    landmark: ['M10 18v-7', 'M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z', 'M14 18v-7', 'M18 18v-7', 'M3 22h18', 'M6 18v-7'],
    'file-text': ['M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z', 'M14 2v5a1 1 0 0 0 1 1h5', 'M10 9H8', 'M16 13H8', 'M16 17H8'],
    'book-open': ['M12 5v16', 'M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z'],
    wrench: ['M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z'],
    'graduation-cap': ['M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z', 'M22 10v6', 'M6 12.5V16a6 3 0 0 0 12 0v-3.5'],
    'map-pin': ['M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0', circ(12, 10, 3)],
    check: ['M20 6 9 17l-5-5'], x: ['M18 6 6 18', 'm6 6 12 12'],
    target: [circ(12, 12, 10), circ(12, 12, 6), circ(12, 12, 2)],
    'message-circle-question': ['M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719', 'M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3', 'M12 17h.01'],
    'circle-help': [circ(12, 12, 10), 'M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3', 'M12 17h.01'],
    'shield-check': ['M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z', 'm9 12 2 2 4-4'],
    'arrow-down': ['M12 5v14', 'm19 12-7 7-7-7'],
  };
  const PATHS = new Map();
  function ico(g, name, x, y, size, color, lw = 2) {
    let ps = PATHS.get(name); if (!ps) { if (!ICONS[name]) return; ps = ICONS[name].map((d) => new Path2D(d)); PATHS.set(name, ps); }
    g.save(); g.translate(x, y); g.scale(size / 24, size / 24); g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = color; ps.forEach((p) => g.stroke(p)); g.restore();
  }
  // a filled disc with a white check (or x) drawn on
  function markDisc(g, cx, cy, r, col, kind = 'check', a = 1) { fade(g, a, (g) => { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fillStyle = col; g.fill(); ico(g, kind, cx - r * 0.6, cy - r * 0.6, r * 1.2, '#FFFFFF', kind === 'x' ? 3 : 3.2); }); }
  // a countdown ring: track, the remaining arc (from 12 o'clock, clockwise)
  function ring(g, cx, cy, r, frac, col, gr, w = 10) {
    g.save(); g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = gr.dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,44,78,0.1)'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    if (frac > 0.001) { g.strokeStyle = col; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * cl(frac)); g.stroke(); } g.restore();
  }
  const clock = (sec) => { const v = Math.max(0, Math.ceil(sec - 1e-6)); return v >= 60 ? Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') : String(v); };
  const assetImg = (api, s, id) => { const a = id ? (api.TL.assets || {})[id] : s.image; const im = a && a.src ? api.img(a.src) : null; return im && (im.naturalWidth || im.width) ? im : null; };
  const letter = (k) => String.fromCharCode(65 + k);
  // an index from "B", 2 (1-based) or a flag on the item
  const pickIndex = (v, items, flag, n) => { let i = -1; if (typeof v === 'number') i = v - 1; else if (typeof v === 'string' && /^[A-Fa-f]$/.test(v.trim())) i = v.trim().toUpperCase().charCodeAt(0) - 65; else if (typeof v === 'string' && /^\d+$/.test(v.trim())) i = +v - 1;
    if (i < 0) i = items.findIndex((x) => x[flag]); return i >= 0 && i < n ? i : -1; };
  // an item box: fill, thin stroke (its height always comes from its text)
  const box = (g, x, y, w, h, fill, stroke, lw = 2, r = 16) => { R.rr(g, x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };

  const S = {};

  // ---------- knowledge-check: a question, 2-4 lettered options, a think-time ring, then the answer is marked and explained ----------
  S['knowledge-check'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, acc = R.accent(s);
    const opts = capN(s, s.options, 4, 'options').map((o) => obj(o)), n = opts.length;
    if (n < 2) warn(s, 'a knowledge check needs 2 to 4 options');
    const ci = pickIndex(s.answer, opts, 'correct', n); if (n && ci < 0) warn(s, 'no correct option: set "answer" ("B" or 2) or "correct": true on one option');
    const secs = cl(+s.seconds || 5, 1, 60), kick = s.kicker ?? 'Knowledge check', ringR = 64;
    const cols = n === 3 ? 3 : Math.min(2, Math.max(1, n)), rows = Math.ceil(n / cols), gap = 28, tw = (CW - gap * (cols - 1)) / cols, txW = tw - 112 - 32;
    const qTop = kick ? 226 : TOP, qW = CW - ringR * 2 - 60;
    const lay = (qHi, oHi, eHi, quiet) => {
      const q = bal(fit(s, s.question || s.headline || '', 800, qHi, Math.min(qHi, 44), qW, 3, 'question', quiet), s.question || s.headline || '', qW);
      const os = fitAll(s, opts.map((o) => o.text), 600, oHi, 24, txW, 3, 'option', quiet);
      const ex = s.explanation ? bal(fit(s, s.explanation, 500, eHi, 22, CW - 130, 3, 'explanation', quiet), s.explanation, CW - 130) : null;
      const qh = q.n * q.size * 1.08, tileH = Math.max(128, os.max * os.size * 1.24 + 60), tilesTop = qTop + Math.max(qh, ringR * 2) + 44;
      const exH = ex ? 40 + 30 + 14 + ex.n * ex.size * 1.3 + 26 : 0, end = tilesTop + rows * tileH + (rows - 1) * gap + (ex ? 32 + exH : 0);
      return { q, os, ex, tileH, tilesTop, exH, end };
    };
    let sz = [76, 46, 36], Lo = lay(...sz, true);
    for (let k = 0; k < 8 && Lo.end > BOT; k++) { sz = [Math.max(44, sz[0] - 6), Math.max(24, sz[1] - 2), Math.max(22, sz[2] - 2)]; Lo = lay(...sz, true); }
    Lo = lay(...sz, false); const { q, os, ex, tileH, tilesTop, exH } = Lo;
    const exY = tilesTop + rows * tileH + (rows - 1) * gap + 32;
    // timing: options land in order, the think ring runs `seconds`, then the reveal (revealCue, else right after the think time)
    const qAt = R.cue(s, s.questionCue, T0 + 0.3), revealC = s.revealCue != null && s.revealCue !== '' ? R.cue(s, s.revealCue, null) : null;
    const optEnd = revealC != null ? revealC - secs - 0.3 : (s.voice ? s.voice.t1 : s.t1 - secs - 2);
    const ats = R.spread({ ...s, voice: { t0: T0, t1: Math.max(T0 + 1.2, optEnd) } }, opts).map((a, i) => Math.max(a, qAt + 0.5 + i * 0.25));
    const think = (n ? ats[n - 1] : qAt) + 0.6; let reveal = revealC != null ? Math.max(revealC, think + 0.5) : think + secs;
    if (reveal > s.t1 - 1.4) { warn(s, `think time does not fit: the answer shows ${(reveal - s.t1 + 1.4).toFixed(1)} s early (add "hold" or shorten "seconds")`); reveal = Math.max(think + 0.5, s.t1 - 1.4); }
    const tx = (k) => X0 + (k % cols) * (tw + gap), ty = (k) => tilesTop + Math.floor(k / cols) * (tileH + gap);
    api.addFn(L, T0, (g, t) => {
      if (kick) R.rise(g, t, T0 + 0.15, (g) => X.tag(g, kick, X0, 196, tc(acc, gr)), 16);
      R.headline(g, t, s, q.lines, X0, qTop, q.size, gr.ink, { at: qAt, lh: 1.08 });
      // the think ring: full until the options are in, counts down, then turns green with a check
      const cx = X1 - ringR, cy = qTop + ringR, rv = E.p3o(R.prog(t, reveal, 0.4));
      R.rise(g, t, T0 + 0.5, (g) => {
        const rem = cl((reveal - t) / Math.max(0.1, reveal - think)) * (t < think ? 1 : 1);
        ring(g, cx, cy, ringR, t < think ? 1 : rem, R.mix(tc(acc, gr), GREEN, rv), gr, 9);
        if (rv < 1) fade(g, 1 - rv, (g) => R.text(g, clock(t < think ? secs : Math.min(secs, reveal - t)), cx, cy + 17, R.font(800, 48), gr.ink, { align: 'center' }));
        if (rv > 0) fade(g, rv, (g) => ico(g, 'check', cx - 26, cy - 26, 52, tc(GREEN, gr), 3));
      }, 20);
      opts.forEach((o, k) => {
        const x = tx(k), y = ty(k), f = os.fs[k], ok = k === ci;
        R.rise(g, t, ats[k], (g) => {
          const dim = ci >= 0 && !ok ? 1 - 0.62 * rv : 1;
          fade(g, dim, (g) => {
            box(g, x, y, tw, tileH, ok && rv > 0 ? R.mix(gr.dark ? '#13273F' : '#F3F6FA', gr.dark ? '#1C4A35' : '#E3F2E9', rv) : gr.field, ok && rv > 0 ? R.mix(gr.dark ? '#33506E' : '#C9D4DF', GREEN, rv) : gr.fieldLine, ok ? 2 + 2 * rv : 2);
            const lx = x + 24, ly = y + (tileH - 64) / 2;
            fade(g, ok ? 1 - rv : 1, (g) => { box(g, lx, ly, 64, 64, tint(acc, gr, 0.16), R.rgba(acc, 0.55), 2, 12); R.text(g, letter(k), lx + 32, ly + 45, R.font(800, 36), tc(acc, gr), { align: 'center' }); });
            if (ok && rv > 0) markDisc(g, lx + 32, ly + 32, 32, GREEN, 'check', rv);
            const by = y + tileH / 2 - (f.n - 1) * f.size * 1.24 / 2 + f.size * 0.35;
            drawLines(g, f, x + 112, by, f.size * 1.24, gr.ink);
          });
        }, 30);
      });
      if (ex) R.rise(g, t, reveal + 0.45, (g) => {
        box(g, X0, exY, CW, exH, tint(GREEN, gr, 0.1), R.rgba(GREEN, 0.45), 2); g.fillStyle = GREEN; g.fillRect(X0, exY + 16, 6, exH - 32);
        R.text(g, ci >= 0 ? (s.answerLabel || 'Answer') + ' ' + letter(ci) : (s.answerLabel || 'Answer'), X0 + 40, exY + 40 + 18, R.mono(24, 600), tc(GREEN, gr), { upper: true, tracking: 0.12 });
        drawLines(g, ex, X0 + 40, exY + 40 + 30 + 14 + ex.size * 0.85, ex.size * 1.3, gr.ink);
      }, 24);
    });
  };

  // ---------- reflect: "pause and reflect": a calm question in large type, optional prompts, an optional timer ring ----------
  S.reflect = (L, s, api) => {
    const gr = R.setGround(L, s, 'night'), T0 = s.t0, acc = R.accent(s);
    const secs = s.seconds ? cl(+s.seconds, 1, 600) : 0, ringR = 128, qW = secs ? CW - ringR * 2 - 120 : 1560, kick = s.kicker ?? 'Pause and reflect';
    const prs = capN(s, s.prompts, 3, 'prompts').map((p) => obj(p)), lead = s.prompts_label ?? 'Things to consider';
    const lay = (qHi, pHi, quiet) => {
      const q = bal(fit(s, s.question || s.headline || '', 800, qHi, Math.min(qHi, 56), qW, 3, 'question', quiet), s.question || s.headline || '', qW);
      const ps = fitAll(s, prs.map((p) => p.text), 500, pHi, 26, qW - 56, 2, 'prompt', quiet);
      const ph = prs.length ? 56 + 34 + 22 + ps.fs.reduce((a, f) => a + f.n * ps.size * 1.25 + 20, 0) : 0;
      return { q, ps, ph, h: (kick ? 64 : 0) + q.n * q.size * 1.1 + ph };
    };
    let sz = [100, 40], Lo = lay(...sz, true);
    for (let k = 0; k < 8 && Lo.h > BOT - TOP - 20; k++) { sz = [Math.max(56, sz[0] - 8), Math.max(26, sz[1] - 2)]; Lo = lay(...sz, true); }
    Lo = lay(...sz, false); const { q, ps, h } = Lo;
    const y0 = Math.max(TOP + 10, (TOP + BOT) / 2 - h / 2), qTop = y0 + (kick ? 64 : 0), pTop = qTop + q.n * q.size * 1.1 + 56;
    const qAt = R.cue(s, s.questionCue, T0 + 0.5), ats = R.spread(s, prs).map((a, i) => Math.max(a, qAt + 1.0 + i * 0.5));
    const tStart = secs ? R.cue(s, s.timerCue, (prs.length ? ats[prs.length - 1] : qAt) + 0.9) : 0;
    if (secs && tStart + secs > s.t1 + 0.05) warn(s, `the ${secs} s timer runs past the end of the scene by ${(tStart + secs - s.t1).toFixed(1)} s (add "hold")`);
    api.addFn(L, T0, (g, t) => {
      if (kick) R.rise(g, t, T0 + 0.2, (g) => X.tag(g, kick, X0, y0 + 22, tc(P.gold, gr)), 14, 0.7);
      R.headline(g, t, s, q.lines, X0, qTop, q.size, gr.ink, { at: qAt, lh: 1.1, step: 0.11 });
      if (prs.length) R.rise(g, t, ats[0] - 0.25, (g) => R.text(g, lead, X0, pTop + 22, R.mono(24, 600), gr.soft, { upper: true, tracking: 0.14 }), 14, 0.7);
      let y = pTop + 34 + 22;
      prs.forEach((p, k) => {
        const f = ps.fs[k], yy = y, lh = ps.size * 1.25; y += f.n * lh + 20;
        R.rise(g, t, ats[k], (g) => {
          g.beginPath(); g.arc(X0 + 12, yy + ps.size * 0.5, 9, 0, TAU); g.lineWidth = 3; g.strokeStyle = SP[(k + 1) % SP.length]; g.stroke();
          drawLines(g, f, X0 + 56, yy + ps.size * 0.82, lh, gr.soft);
        }, 22, 0.7);
      });
      if (secs) R.rise(g, t, T0 + 0.8, (g) => {
        const cx = X1 - ringR, cy = (TOP + BOT) / 2, rem = t < tStart ? secs : Math.max(0, tStart + secs - t);
        ring(g, cx, cy, ringR, rem / secs, P.gold, gr, 12);
        R.text(g, clock(rem), cx, cy + 22, R.font(800, 64), gr.ink, { align: 'center' });
        R.text(g, rem > 0 ? (s.timer_label || 'Pause') : (s.done_label || 'Done'), cx, cy + 66, R.mono(20, 600), gr.soft, { align: 'center', upper: true, tracking: 0.14 });
      }, 18, 0.7);
    });
  };

  // ---------- try-it: an exercise card: title, a minutes tag, 2-5 numbered steps that tick in order, "what good looks like" ----------
  S['try-it'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, acc = R.accent(s);
    const steps = capN(s, s.steps, 5, 'steps').map((x) => obj(x)), n = steps.length; if (n < 2) warn(s, 'try-it reads best with 2 to 5 steps');
    const kick = s.kicker ?? 'Try it', mins = s.minutes != null && s.minutes !== '' ? (typeof s.minutes === 'number' ? 'About ' + s.minutes + ' min' : String(s.minutes)) : '';
    const pad = 56, cx0 = X0, cy0 = 164, inW = CW - pad * 2, stX = cx0 + pad + 84, stW = inW - 84, goodLab = s.good_label ?? 'What good looks like';
    const lay = (tHi, sHi, gHi, quiet) => {
      const ti = bal(fit(s, s.title || s.headline || '', 800, tHi, Math.min(tHi, 40), inW, 2, 'title', quiet), s.title || s.headline || '', inW);
      const ss = fitAll(s, steps.map((x) => x.text), 500, sHi, 24, stW, 2, 'step', quiet);
      const gd = s.good ? fit(s, s.good, 500, gHi, 22, inW - 132, 2, 'good line', quiet) : null;
      const rowH = ss.fs.map((f) => Math.max(60, f.n * ss.size * 1.24 + 14)), stepsH = rowH.reduce((a, b) => a + b, 0) + 18 * Math.max(0, n - 1);
      const goodH = gd ? 30 + 26 + 12 + gd.n * gd.size * 1.3 + 22 : 0;
      const h = 44 + 40 + 40 + ti.n * ti.size * 1.08 + 40 + stepsH + (gd ? 40 + goodH : 0) + 48;
      return { ti, ss, gd, rowH, goodH, h };
    };
    let sz = [64, 40, 32], Lo = lay(...sz, true);
    for (let k = 0; k < 8 && cy0 + Lo.h > BOT; k++) { sz = [Math.max(40, sz[0] - 4), Math.max(24, sz[1] - 2), Math.max(22, sz[2] - 2)]; Lo = lay(...sz, true); }
    Lo = lay(...sz, false); const { ti, ss, gd, rowH, goodH, h } = Lo;
    const tagY = cy0 + 44 + 26, tiTop = cy0 + 44 + 40 + 40, stTop = tiTop + ti.n * ti.size * 1.08 + 40;
    const rowY = []; { let y = stTop; rowH.forEach((rh) => { rowY.push(y); y += rh + 18; }); }
    const gY = stTop + rowH.reduce((a, b) => a + b, 0) + 18 * Math.max(0, n - 1) + 40;
    const tAt = R.cue(s, s.titleCue, T0 + 0.35), ats = R.spread(s, steps).map((a, i) => Math.max(a, tAt + 0.6 + i * 0.3));
    const ticks = steps.map((x, k) => (x.tickCue != null ? R.cue(s, x.tickCue, 0) : k < n - 1 ? Math.max(ats[k] + 0.5, ats[k + 1] - 0.2) : ats[k] + 1.0));
    ticks.forEach((x, k) => { ticks[k] = Math.max(ats[k] + 0.3, Math.min(x, s.t1 - 1.3)); });
    const gAt = Math.min(R.cue(s, s.goodCue, (n ? ticks[n - 1] : tAt) + 0.4), s.t1 - 0.8);
    api.addFn(L, T0, (g, t) => {
      R.rise(g, t, T0 + 0.1, (g) => { box(g, cx0, cy0, CW, h, gr.field, gr.fieldLine, 2, 20); g.fillStyle = acc; g.fillRect(cx0, cy0 + 24, 6, h - 48);
        const w = X.tag(g, kick, cx0 + pad, tagY, tc(acc, gr), { fill: tint(acc, gr, 0.1) });
        if (mins) X.tag(g, mins, X1 - pad - tagW(mins), tagY, gr.soft); }, 30);
      R.headline(g, t, s, ti.lines, cx0 + pad, tiTop, ti.size, gr.ink, { at: tAt, lh: 1.08 });
      steps.forEach((st, k) => {
        const y = rowY[k], f = ss.fs[k], col = SP[k % SP.length], cy = y + 30, bx = cx0 + pad + 28, tk = E.p3o(R.prog(t, ticks[k], 0.35));
        R.rise(g, t, ats[k], (g) => {
          g.beginPath(); g.arc(bx, cy, 26, 0, TAU); g.fillStyle = gr.dark ? P.slate : P.white; g.fill(); g.lineWidth = 3; g.strokeStyle = col; g.stroke();
          fade(g, 1 - tk, (g) => R.text(g, String(k + 1), bx, cy + 10, R.font(800, 28), tc(col, gr), { align: 'center' }));
          if (tk > 0) markDisc(g, bx, cy, 26, GREEN, 'check', tk);
          drawLines(g, f, stX, cy + ss.size * 0.35 - (f.n > 1 ? 0 : 0), ss.size * 1.24, tk > 0 ? R.mix(gr.ink, gr.soft, 0.35 * tk) : gr.ink);
        }, 26);
      });
      if (gd) R.rise(g, t, gAt, (g) => {
        box(g, cx0 + pad, gY, inW, goodH, tint(GREEN, gr, 0.1), R.rgba(GREEN, 0.4), 2, 14);
        ico(g, 'target', cx0 + pad + 28, gY + 30, 44, tc(GREEN, gr), 2);
        R.text(g, goodLab, cx0 + pad + 100, gY + 30 + 20, R.mono(22, 600), tc(GREEN, gr), { upper: true, tracking: 0.12 });
        drawLines(g, gd, cx0 + pad + 100, gY + 30 + 26 + 12 + gd.size * 0.85, gd.size * 1.3, gr.ink);
      }, 20);
    });
  };

  // ---------- tip: a callout (tip | caution | policy | example) with icon, title and 1-3 lines; an optional screenshot beside it ----------
  const KINDS = { tip: { icon: 'lightbulb', col: P.gold, label: 'Tip' }, caution: { icon: 'triangle-alert', col: P.coral, label: 'Caution' },
    policy: { icon: 'landmark', col: P.violet, label: 'Policy' }, example: { icon: 'file-text', col: P.teal, label: 'Example' } };
  S.tip = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, kd = KINDS[s.kind] || KINDS.tip, col = s.accent ? R.accent(s) : kd.col;
    if (s.kind && !KINDS[s.kind]) warn(s, `unknown kind "${s.kind}" (tip, caution, policy or example): drawn as a tip`);
    const hd = head(s, gr, { maxW: 1560 }), im = assetImg(api, s, s.asset); if (s.asset && !im) warn(s, `asset "${s.asset}" not found: the callout is drawn alone`);
    const lines0 = capN(s, Array.isArray(s.lines) ? s.lines : s.text ? [s.text] : [], 3, 'lines').map((x) => obj(x));
    const top = hd ? hd.bottom + 44 : TOP, bw = im ? 820 : CW, pad = 44, ic = 84, txX = pad + ic + 36, txW = bw - txX - pad;
    const lay = (tHi, lHi, quiet) => {
      const ti = bal(fit(s, s.title || '', 800, tHi, Math.min(tHi, 34), txW, 2, 'title', quiet), s.title || '', txW), ls = fitAll(s, lines0.map((x) => x.text), 500, lHi, 22, txW, 3, 'line', quiet);
      const lh = ls.size * 1.3, bodyH = ls.fs.reduce((a, f) => a + f.n * lh, 0) + 16 * Math.max(0, lines0.length - 1);
      return { ti, ls, lh, h: Math.max(ic + pad * 2, pad + 30 + 20 + (s.title ? ti.n * ti.size * 1.1 + 20 : 0) + bodyH + pad) };
    };
    let sz = im ? [52, 34] : [60, 38], Lo = lay(...sz, true);
    for (let k = 0; k < 8 && top + Lo.h > BOT; k++) { sz = [Math.max(34, sz[0] - 4), Math.max(22, sz[1] - 2)]; Lo = lay(...sz, true); }
    Lo = lay(...sz, false); const { ti, ls, lh, h: bh } = Lo;
    // the screenshot frame: contain-fit beside the callout, both centred in the free height
    let fr = null; if (im) { const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, mw = CW - bw - 56, mh = BOT - top - (s.caption ? 50 : 0), k = Math.min(mw / iw, mh / ih); fr = { w: iw * k, h: ih * k }; fr.x = X1 - fr.w; }
    const mid = (top + BOT) / 2, by = Math.max(top, mid - bh / 2); if (fr) fr.y = Math.max(top, mid - (fr.h + (s.caption ? 50 : 0)) / 2);
    const bAt = hd ? hd.at + 0.4 : T0 + 0.3, ats = R.spread(s, lines0).map((a, i) => Math.max(a, bAt + 0.5 + i * 0.3)), iAt = R.cue(s, s.assetCue, bAt + 0.25);
    api.addFn(L, T0, (g, t) => {
      if (hd) hd.draw(g, t);
      R.rise(g, t, bAt, (g) => {
        box(g, X0, by, bw, bh, tint(col, gr, 0.1), R.rgba(col, 0.55), 2, 18); g.fillStyle = col; g.fillRect(X0, by + 20, 8, bh - 40);
        g.beginPath(); g.arc(X0 + pad + ic / 2, by + pad + ic / 2, ic / 2, 0, TAU); g.fillStyle = gr.dark ? R.rgba(col, 0.25) : P.white; g.fill(); g.lineWidth = 3; g.strokeStyle = col; g.stroke();
        ico(g, kd.icon, X0 + pad + ic / 2 - 22, by + pad + ic / 2 - 22, 44, tc(col, gr), 2.2);
        R.text(g, s.label_kind || kd.label, X0 + txX, by + pad + 24, R.mono(24, 600), tc(col, gr), { upper: true, tracking: 0.14 });
        if (s.title) drawLines(g, ti, X0 + txX, by + pad + 30 + 20 + ti.size * 0.82, ti.size * 1.1, gr.ink);
      }, 30);
      let y = by + pad + 30 + 20 + (s.title ? ti.n * ti.size * 1.1 + 20 : 0) + ls.size * 0.82;
      lines0.forEach((x, k) => { const f = ls.fs[k], yy = y; y += f.n * lh + 16; R.rise(g, t, ats[k], (g) => drawLines(g, f, X0 + txX, yy, lh, gr.ink), 18); });
      if (fr) slide(g, t, iAt, (g) => {
        g.save(); R.rr(g, fr.x, fr.y, fr.w, fr.h, 14); g.clip(); g.drawImage(im, fr.x, fr.y, fr.w, fr.h); g.restore();
        g.lineWidth = 2; g.strokeStyle = gr.dark ? 'rgba(255,255,255,0.25)' : 'rgba(0,44,78,0.22)'; g.beginPath(); g.roundRect(fr.x, fr.y, fr.w, fr.h, 14); g.stroke();
        if (s.caption) R.text(g, R.ellipsize(G0, s.caption, R.mono(22, 600), fr.w), fr.x, fr.y + fr.h + 38, R.mono(22, 600), gr.soft, { upper: true, tracking: 0.1 });
      }, 80);
    });
  };

  // ---------- do-dont: two columns, "Do" (green check) and "Don't" (coral x), 2-4 items each, landing alternately ----------
  S['do-dont'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0;
    const dos = capN(s, s.do, 4, '"do" items').map((x) => obj(x)), donts = capN(s, s.dont, 4, '"don\'t" items').map((x) => obj(x)), nr = Math.max(dos.length, donts.length);
    const hd = head(s, gr), top = hd ? hd.bottom + 40 : TOP + 10, gap = 48, cw = (CW - gap) / 2, txW = cw - 80 - 28, rg = 18;
    const lay = (hi, quiet) => {
      const a = fitAll(s, [...dos.map((x) => x.text), ...donts.map((x) => x.text)], 500, hi, 24, txW, 3, 'item', quiet), fd = a.fs.slice(0, dos.length), fn = a.fs.slice(dos.length);
      const rowH = Array.from({ length: nr }, (_, k) => Math.max(fd[k] ? fd[k].n : 1, fn[k] ? fn[k].n : 1) * a.size * 1.25 + 44);
      return { size: a.size, fd, fn, rowH, end: top + 96 + rowH.reduce((x, y) => x + y, 0) + rg * Math.max(0, nr - 1) };
    };
    let hi = 40, Lo = lay(hi, true); while (Lo.end > BOT && hi > 24) { hi -= 2; Lo = lay(hi, true); }
    Lo = lay(hi, false); const { size, fd, fn, rowH } = Lo;
    const rowY = []; { let y = top + 96; rowH.forEach((h) => { rowY.push(y); y += h + rg; }); }
    // alternate: do 1, don't 1, do 2, don't 2 ...
    const seq = []; for (let k = 0; k < nr; k++) { if (dos[k]) seq.push({ side: 0, k, ...dos[k] }); if (donts[k]) seq.push({ side: 1, k, ...donts[k] }); }
    const h0 = hd ? hd.at + 0.35 : T0 + 0.3, ats = R.spread(s, seq).map((a, i) => Math.max(a, h0 + 0.5 + i * 0.25));
    const cols = [{ x: X0, col: GREEN, kind: 'check', label: s.do_label || 'Do' }, { x: X0 + cw + gap, col: CORAL, kind: 'x', label: s.dont_label || 'Don’t' }];
    api.addFn(L, T0, (g, t) => {
      if (hd) hd.draw(g, t);
      cols.forEach((c, i) => R.rise(g, t, h0 + i * 0.12, (g) => {
        markDisc(g, c.x + 28, top + 30, 28, c.col, c.kind); R.text(g, c.label, c.x + 76, top + 46, R.font(800, 48), tc(c.col, gr), { tracking: -0.01 });
        g.fillStyle = R.rgba(c.col, 0.7); g.fillRect(c.x, top + 74, cw, 4);
      }, 20));
      seq.forEach((it, i) => {
        const c = cols[it.side], f = (it.side ? fn : fd)[it.k], y = rowY[it.k], h = rowH[it.k];
        slide(g, t, ats[i], (g) => {
          box(g, c.x, y, cw, h, tint(c.col, gr, 0.07), R.rgba(c.col, 0.35), 2, 14);
          const by = y + h / 2 - (f.n - 1) * size * 1.25 / 2 + size * 0.35;
          ico(g, c.kind, c.x + 26, by - size * 0.35 - 17, 34, tc(c.col, gr), 3);
          drawLines(g, f, c.x + 80, by, size * 1.25, gr.ink);
        }, it.side ? 60 : -60);
      });
    });
  };

  // ---------- case-study: Context, Challenge, Approach, Result as 4 panels along a path; an optional metric in Result ----------
  S['case-study'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, kick = s.kicker ?? 'Case study';
    const DEF = [['context', 'Context', P.blue], ['challenge', 'Challenge', P.coral], ['approach', 'Approach', P.teal], ['result', 'Result', P.green]];
    const pans = DEF.map(([k, lab, col], i) => { const v = (Array.isArray(s.panels) ? s.panels[i] : s[k]); const o = v && typeof v === 'object' && !Array.isArray(v) ? v : { lines: v };
      const ls = capN(s, Array.isArray(o.lines) ? o.lines : o.text ? [o.text] : o.lines ? [o.lines] : [], 2, lab + ' lines').map(String); return { label: o.label || lab, col, lines: ls, cue: o.cue }; });
    const metric = s.metric || (s.result && s.result.metric) || null;
    const hd = head(s, gr, { y: kick ? 226 : TOP }), gap = 32, pw = (CW - gap * 3) / 4, pad = 28, inW = pw - pad * 2;
    const pathY = (hd ? hd.bottom : TOP) + 60, cTop = pathY + 46;
    const lay = (hi, quiet) => {
      const all = pans.flatMap((p) => p.lines), a = fitAll(s, all, 500, hi, 22, inW, 5, 'panel line', quiet); let k = 0;
      pans.forEach((p) => { p.fs = p.lines.map(() => a.fs[k++]); });
      const lh = a.size * 1.28, body = pans.map((p) => p.fs.reduce((x, f) => x + f.n * lh, 0) + 14 * Math.max(0, p.lines.length - 1));
      const mv = metric ? fit(s, metric.value || '', 800, 72, 40, inW, 1, 'metric', quiet) : null, ml = metric && metric.label ? fit(s, metric.label, 600, Math.min(26, a.size), 18, inW, 2, 'metric label', quiet) : null;
      const mh = mv ? 26 + mv.size + (ml ? 10 + ml.n * ml.size * 1.25 : 0) : 0;
      const ph = Math.max(...body.map((b, i) => b + (i === 3 ? mh : 0))) + pad * 2 + 36 + 14;
      return { size: a.size, lh, mv, ml, mh, ph, body };
    };
    let hi = 38, Lo = lay(hi, true); while (cTop + Lo.ph > BOT && hi > 22) { hi -= 2; Lo = lay(hi, true); }
    Lo = lay(hi, false); const { size, lh, mv, ml, mh, ph, body } = Lo;
    const h0 = hd ? hd.at + 0.4 : T0 + 0.3, ats = R.spread(s, pans).map((a, i) => Math.max(a, h0 + 0.5 + i * 0.4)), cxs = pans.map((p, i) => X0 + i * (pw + gap) + pw / 2);
    const pts = [[X0, pathY], ...cxs.map((x) => [x, pathY])], Lp = R.plen(pts);
    api.addFn(L, T0, (g, t) => {
      if (kick) R.rise(g, t, T0 + 0.15, (g) => X.tag(g, kick, X0, 196, tc(R.accent(s), gr)), 16);
      if (hd) hd.draw(g, t);
      // the path: a faint dashed route, drawn solid as the story reaches each panel
      fade(g, E.p3o(R.prog(t, h0, 0.5)), (g) => { g.save(); g.setLineDash([3, 12]); g.lineWidth = 3; g.strokeStyle = gr.dark ? 'rgba(255,255,255,0.22)' : 'rgba(0,44,78,0.18)'; g.beginPath(); g.moveTo(X0, pathY); g.lineTo(cxs[3], pathY); g.stroke(); g.restore(); });
      let f = 0; pans.forEach((p, i) => { const u = E.p3io(R.prog(t, ats[i] - 0.4, 0.4)); if (u > 0) f = (Lp[i] + (Lp[i + 1] - Lp[i]) * u) / Lp[Lp.length - 1]; });
      R.trace(g, pts, f, { L: Lp, w: 4, colors: [P.blue, P.green], pad: 'none' });
      pans.forEach((p, i) => {
        const x = X0 + i * (pw + gap), at = ats[i];
        R.rise(g, t, at, (g) => {
          g.beginPath(); g.arc(cxs[i], pathY, 14, 0, TAU); g.fillStyle = p.col; g.fill(); g.lineWidth = 4; g.strokeStyle = gr.dark ? P.slate : P.white; g.stroke();
          g.fillStyle = R.rgba(p.col, 0.5); g.fillRect(cxs[i] - 1.5, pathY + 16, 3, cTop - pathY - 16);
          box(g, x, cTop, pw, ph, gr.field, R.rgba(p.col, 0.5), 2, 16); g.fillStyle = p.col; g.fillRect(x + pad, cTop, 72, 5);
          R.text(g, p.label, x + pad, cTop + pad + 26, R.mono(24, 600), tc(p.col, gr), { upper: true, tracking: 0.12 });
          let y = cTop + pad + 36 + 14 + size * 0.82; p.fs.forEach((f) => { drawLines(g, f, x + pad, y, lh, gr.ink); y += f.n * lh + 14; });
        }, 30);
        if (i === 3 && mv) R.rise(g, t, at + 0.45, (g) => {
          const y = cTop + ph - pad - mh + 26; g.fillStyle = R.rgba(p.col, 0.35); g.fillRect(x + pad, y - 14, inW, 2);
          R.text(g, R.count(mv.lines[0], R.prog(t, at + 0.45, 1.0)), x + pad, y + mv.size * 0.82, mv.font, tc(p.col, gr), { tracking: -0.02 });
          if (ml) drawLines(g, ml, x + pad, y + mv.size + 10 + ml.size * 0.85, ml.size * 1.25, gr.soft);
        }, 18);
      });
    });
  };

  // ---------- scenario: a situation, 2-3 choices as branches; the recommended one lights up with its consequence ----------
  S.scenario = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, acc = R.accent(s), kick = s.kicker ?? 'Scenario';
    const chs = capN(s, s.choices, 3, 'choices').map((x) => obj(x)), n = chs.length; if (n < 2) warn(s, 'a scenario needs 2 or 3 choices');
    const ri = pickIndex(s.recommended, chs, 'recommended', n); if (n && ri < 0) warn(s, 'no recommended choice: set "recommended" (1-based or "A") or "recommended": true on one choice');
    const ask = s.question ?? 'What would you do?', gap = 36, cw = (CW - gap * (n - 1)) / Math.max(1, n), pad = 28, sitTop = kick ? 226 : TOP;
    const lay = (sHi, cHi, oHi, quiet) => {
      const si = fit(s, s.situation || s.headline || '', 500, sHi, 28, CW - 160, 3, 'situation', quiet), qu = ask ? fit(s, ask, 800, sHi, 28, CW - 160, 1, 'question', quiet) : null;
      const ca = fitAll(s, chs.map((c) => c.text), 600, cHi, 22, cw - pad * 2 - 64, 3, 'choice', quiet), co = fitAll(s, chs.map((c) => c.consequence), 500, oHi, 20, cw - pad * 2, 3, 'consequence', quiet);
      const sitH = 36 + si.n * si.size * 1.28 + (qu ? 14 + qu.size * 1.2 : 0) + 30, cH = Math.max(96, ca.max * ca.size * 1.24 + pad * 2), oH = co.max * co.size * 1.3 + pad * 2 + 34;
      return { si, qu, ca, co, sitH, cH, oH, end: sitTop + sitH + 76 + cH + 44 + oH };
    };
    let sz = [42, 36, 30], Lo = lay(...sz, true);
    for (let k = 0; k < 8 && Lo.end > BOT; k++) { sz = [Math.max(28, sz[0] - 2), Math.max(22, sz[1] - 2), Math.max(20, sz[2] - 2)]; Lo = lay(...sz, true); }
    Lo = lay(...sz, false); const { si, qu, ca, co, sitH, cH, oH } = Lo;
    const sitB = sitTop + sitH, cTop = sitB + 76, oTop = cTop + cH + 44, busY = sitB + 38;
    const sAt = T0 + 0.3, chAt0 = sAt + 0.9, revC = s.revealCue != null && s.revealCue !== '' ? R.cue(s, s.revealCue, null) : null;
    const ats = R.spread({ ...s, voice: { t0: T0, t1: revC != null ? revC - 0.5 : (s.voice ? s.voice.t1 - 1.2 : s.t1 - 2.4) } }, chs).map((a, i) => Math.max(a, chAt0 + i * 0.35));
    let rev = revC != null ? Math.max(revC, (n ? ats[n - 1] : chAt0) + 0.6) : (n ? ats[n - 1] : chAt0) + 1.4; if (rev > s.t1 - 1.0) { warn(s, 'the reveal comes too late to be seen: add "hold" or set "revealCue"'); rev = Math.max((n ? ats[n - 1] : chAt0) + 0.4, s.t1 - 1.0); }
    const cxs = chs.map((c, i) => X0 + i * (cw + gap) + cw / 2), routes = cxs.map((x) => { const P0 = [[W / 2, sitB], [W / 2, busY], [x, busY], [x, cTop]]; return { P: P0, L: R.plen(P0) }; });
    api.addFn(L, T0, (g, t) => {
      const rv = E.p3o(R.prog(t, rev, 0.45));
      if (kick) R.rise(g, t, T0 + 0.15, (g) => X.tag(g, kick, X0, 196, tc(acc, gr)), 16);
      R.rise(g, t, sAt, (g) => {
        box(g, X0, sitTop, CW, sitH, gr.field, gr.fieldLine, 2, 18); g.fillStyle = acc; g.fillRect(X0, sitTop + 20, 6, sitH - 40);
        ico(g, 'message-circle-question', X0 + 40, sitTop + 34, 52, tc(acc, gr), 2);
        drawLines(g, si, X0 + 124, sitTop + 36 + si.size * 0.85, si.size * 1.28, gr.ink);
        if (qu) R.text(g, qu.lines[0], X0 + 124, sitTop + 36 + si.n * si.size * 1.28 + 14 + qu.size * 0.85, qu.font, tc(acc, gr));
      }, 26);
      chs.forEach((c, i) => {
        const x = X0 + i * (cw + gap), ok = i === ri, at = ats[i], dim = ri >= 0 && !ok ? 1 - 0.5 * rv : 1;
        const lu = E.p3io(R.prog(t, at - 0.35, 0.4)); if (lu > 0) fade(g, dim, (g) => R.trace(g, routes[i].P, lu, { L: routes[i].L, w: 4, color: gr.dark ? 'rgba(255,255,255,0.35)' : 'rgba(0,44,78,0.28)', pad: 'none' }));
        if (ok && rv > 0) R.trace(g, routes[i].P, rv, { L: routes[i].L, w: 6, color: GREEN, pad: 'none' });
        R.rise(g, t, at, (g) => fade(g, dim, (g) => {
          box(g, x, cTop, cw, cH, ok && rv > 0 ? R.mix(gr.dark ? '#13273F' : '#F3F6FA', gr.dark ? '#1C4A35' : '#E3F2E9', rv) : gr.field, ok && rv > 0 ? R.mix(gr.dark ? '#33506E' : '#C9D4DF', GREEN, rv) : gr.fieldLine, ok ? 2 + 2 * rv : 2, 16);
          const bx = x + pad + 22, byy = cTop + pad + 22;
          fade(g, ok ? 1 - rv : 1, (g) => { g.beginPath(); g.arc(bx, byy, 22, 0, TAU); g.fillStyle = tint(acc, gr, 0.18); g.fill(); g.lineWidth = 2; g.strokeStyle = R.rgba(acc, 0.6); g.stroke(); R.text(g, letter(i), bx, byy + 9, R.font(800, 26), tc(acc, gr), { align: 'center' }); });
          if (ok && rv > 0) markDisc(g, bx, byy, 22, GREEN, 'check', rv);
          const f = ca.fs[i]; drawLines(g, f, x + pad + 64, cTop + pad + ca.size * 0.82, ca.size * 1.24, gr.ink);
        }), 28);
        if (c.consequence) R.rise(g, t, rev + (ok ? 0.25 : 0.6), (g) => fade(g, ok ? 1 : 0.55, (g) => {
          const cc = ok ? GREEN : (gr.dark ? '#8FA3B6' : '#5F6A72');
          g.fillStyle = R.rgba(cc, 0.6); g.fillRect(cxs[i] - 1.5, cTop + cH, 3, 44);
          box(g, x, oTop, cw, oH, ok ? tint(GREEN, gr, 0.1) : 'rgba(0,0,0,0)', R.rgba(cc, ok ? 0.55 : 0.4), 2, 14);
          R.text(g, ok ? (s.recommended_label || 'Recommended') : (s.outcome_label || 'What happens'), x + pad, oTop + pad + 16, R.mono(20, 600), ok ? tc(GREEN, gr) : gr.soft, { upper: true, tracking: 0.12 });
          drawLines(g, co.fs[i], x + pad, oTop + pad + 34 + co.size * 0.85, co.size * 1.3, gr.ink);
        }), 20);
      });
    });
  };

  // ---------- glossary: 2-6 terms with short definitions; terms land in order and the current one is highlighted ----------
  S.glossary = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, acc = R.accent(s);
    const its = capN(s, s.terms || s.items, 6, 'terms').map((x) => obj(x, 'term')), n = its.length;
    const hd = head(s, gr, { text: s.headline ?? 'Key terms' }), top = hd.bottom + 44;
    const rowsMode = n <= 3, cols = rowsMode ? 1 : 2, rows = Math.ceil(n / cols), gx = 36, gy = 24, cw = (CW - gx * (cols - 1)) / cols, pad = 32;
    const termW = rowsMode ? 440 : cw - pad * 2, defW = rowsMode ? CW - pad * 2 - termW - 40 : cw - pad * 2;
    const lay = (tHi, dHi, quiet) => {
      const ts = fitAll(s, its.map((x) => x.term), 800, tHi, 26, termW, rowsMode ? 2 : 1, 'term', quiet), ds = fitAll(s, its.map((x) => x.definition || x.text), 500, dHi, 22, defW, 3, 'definition', quiet);
      const rh = Array.from({ length: rows }, (_, r) => Math.max(...its.slice(r * cols, r * cols + cols).map((x, j) => { const k = r * cols + j, th = ts.fs[k].n * ts.size * 1.12, dh = ds.fs[k].n * ds.size * 1.3;
        return rowsMode ? Math.max(th, dh) + pad * 2 : th + 16 + dh + pad * 2; })));
      return { ts, ds, rh, end: top + rh.reduce((a, b) => a + b, 0) + gy * (rows - 1) };
    };
    let sz = [44, 32], Lo = lay(...sz, true);
    for (let k = 0; k < 8 && Lo.end > BOT; k++) { sz = [Math.max(26, sz[0] - 2), Math.max(22, sz[1] - 2)]; Lo = lay(...sz, true); }
    Lo = lay(...sz, false); const { ts, ds, rh } = Lo;
    const rowY = []; { let y = top; rh.forEach((h) => { rowY.push(y); y += h + gy; }); }
    const ats = R.spread(s, its).map((a, i) => Math.max(a, hd.at + 0.5 + i * 0.3));
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      let cur = -1; ats.forEach((a, k) => { if (t >= a) cur = k; });
      its.forEach((it, k) => {
        const r = Math.floor(k / cols), c = k % cols, x = X0 + c * (cw + gx), y = rowY[r], h = rh[r], col = SP[k % SP.length], tf = ts.fs[k], df = ds.fs[k];
        const on = k === cur, offA = k < cur ? 1 - E.p3o(R.prog(t, ats[k + 1], 0.35)) : 1;
        R.rise(g, t, ats[k], (g) => {
          box(g, x, y, cw, h, gr.field, on ? R.rgba(acc, 0.9) : gr.fieldLine, on ? 3 : 2, 16); g.fillStyle = col; g.fillRect(x, y + 18, 6, h - 36);
          const ty0 = y + pad + ts.size * 0.82;
          if (k <= cur) fade(g, offA, (g) => tf.lines.forEach((ln, j) => X.highlight(g, t, ats[k] + 0.2, x + pad, ty0 + j * ts.size * 1.12, R.measure(g, ln, tf.font), ts.size)));
          drawLines(g, tf, x + pad, ty0, ts.size * 1.12, gr.ink);
          const dx = rowsMode ? x + pad + termW + 40 : x + pad, dy = rowsMode ? y + pad + ds.size * 0.82 : y + pad + tf.n * ts.size * 1.12 + 16 + ds.size * 0.82;
          drawLines(g, df, dx, dy, ds.size * 1.3, gr.soft);
        }, 26);
      });
    });
  };

  // ---------- resources: up to 6 items with a type tag (Guide, Policy, Course, Tool), a title and where to find it ----------
  const RTYPES = { guide: { icon: 'book-open', col: P.blue }, policy: { icon: 'landmark', col: P.violet }, course: { icon: 'graduation-cap', col: P.teal }, tool: { icon: 'wrench', col: P.gold } };
  S.resources = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0;
    const its = capN(s, s.items, 6, 'items').map((x) => obj(x, 'title')), n = its.length;
    const hd = head(s, gr, { text: s.headline ?? 'Further reading' }), top = hd.bottom + 44;
    const cols = n <= 3 ? 1 : 2, rows = Math.ceil(n / cols), gx = 36, gy = 22, cw = (CW - gx * (cols - 1)) / cols, pad = 28, ic = 76, txX = pad + ic + 28, txW = cw - txX - pad;
    const lay = (tHi, wHi, quiet) => {
      const ts = fitAll(s, its.map((x) => x.title), 700, tHi, 24, txW, 2, 'title', quiet), ws = fitAll(s, its.map((x) => x.where), 500, wHi, 20, txW - 36, 2, 'where', quiet);
      const ch = its.map((x, k) => pad + 34 + 12 + ts.fs[k].n * ts.size * 1.15 + (x.where ? 10 + ws.fs[k].n * ws.size * 1.3 : 0) + pad);
      const rh = Array.from({ length: rows }, (_, r) => Math.max(ic + pad * 2, ...ch.slice(r * cols, r * cols + cols)));
      return { ts, ws, rh, end: top + rh.reduce((a, b) => a + b, 0) + gy * (rows - 1) };
    };
    let sz = [38, 28], Lo = lay(...sz, true);
    for (let k = 0; k < 8 && Lo.end > BOT; k++) { sz = [Math.max(24, sz[0] - 2), Math.max(20, sz[1] - 2)]; Lo = lay(...sz, true); }
    Lo = lay(...sz, false); const { ts, ws, rh } = Lo;
    const rowY = []; { let y = top; rh.forEach((h) => { rowY.push(y); y += h + gy; }); }
    const ats = R.spread(s, its).map((a, i) => Math.max(a, hd.at + 0.5 + i * 0.22));
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      its.forEach((it, k) => {
        const r = Math.floor(k / cols), c = k % cols, x = X0 + c * (cw + gx), y = rowY[r], h = rh[r], ty = RTYPES[String(it.type || '').toLowerCase()] || { icon: 'file-text', col: P.navy };
        const col = ty.col === P.navy && gr.dark ? '#9CC3E4' : ty.col, tf = ts.fs[k], wf = ws.fs[k];
        R.rise(g, t, ats[k], (g) => {
          box(g, x, y, cw, h, gr.field, gr.fieldLine, 2, 16);
          box(g, x + pad, y + pad, ic, ic, tint(col, gr, 0.14), R.rgba(col, 0.5), 2, 14); ico(g, ty.icon, x + pad + ic / 2 - 20, y + pad + ic / 2 - 20, 40, tc(col, gr), 2);
          if (it.type) X.tag(g, R.ellipsize(G0, it.type, R.mono(20, 600), txW - 40), x + txX, y + pad + 22, tc(col, gr), { size: 20 });
          const t0y = y + pad + 34 + 12 + ts.size * 0.82; drawLines(g, tf, x + txX, t0y, ts.size * 1.15, gr.ink);
          if (it.where) { const wy = t0y + (tf.n - 1) * ts.size * 1.15 + ts.size * 0.3 + 10 + ws.size * 0.85; ico(g, 'map-pin', x + txX, wy - ws.size * 0.78, ws.size * 0.95, gr.soft, 2.2); drawLines(g, wf, x + txX + 36, wy, ws.size * 1.3, gr.soft); }
        }, 26);
      });
    });
  };

  // ---------- module-map: the course map: up to 8 modules along a path, lessons as dots; done, current (ringed gold), upcoming ----------
  S['module-map'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'paper'), T0 = s.t0, acc = R.accent(s);
    const mods = capN(s, s.modules, 8, 'modules').map((x) => obj(x, 'title')), n = mods.length;
    const cm = cl(Math.round(+s.current_module || 0), 0, n), cls = Math.max(0, Math.round(+s.current_lesson || 0));
    mods.forEach((m, i) => { const c = Array.isArray(m.lessons) ? m.lessons.length : +m.lessons || 0; if (c > 12) warn(s, `module ${i + 1}: ${c - 12} of ${c} lessons dropped (at most 12)`); m.nl = Math.min(12, c); });
    if (cm && cls > mods[cm - 1].nl) warn(s, `current_lesson ${cls} is past the end of module ${cm}`);
    const hd = head(s, gr, { text: s.headline ?? 'Course map' }), sp = CW / Math.max(1, n), tW = sp - 24, dotS = 36, perRow = Math.max(1, Math.floor(tW / dotS));
    const ts = fitAll(s, mods.map((m) => m.title), 700, n > 6 ? 30 : 36, 18, tW, 3, 'module title');
    const dotRows = Math.max(1, ...mods.map((m) => Math.ceil(m.nl / perRow))), legendH = 60;
    const blockH = 40 + 80 + 40 + ts.max * ts.size * 1.2 + 30 + dotRows * dotS + 60 + legendH;
    const top0 = hd.bottom + 40, y0 = top0 + Math.max(0, (BOT - top0 - blockH) / 2), tagY = y0 + 20, pathY = y0 + 40 + 40, titleY = pathY + 40 + ts.size, dotY = titleY + ts.max * ts.size * 1.2 + 24, legY = Math.min(BOT - 20, dotY + dotRows * dotS + 70);
    const cxs = mods.map((m, i) => X0 + sp * (i + 0.5)), ats = R.spread(s, mods).map((a, i) => Math.max(a, hd.at + 0.5 + i * 0.2));
    const state = (i, l) => { const mi = i + 1; if (!cm) return 'up'; if (mi < cm) return 'done'; if (mi > cm) return 'up'; if (l == null) return 'here'; return l + 1 < cls ? 'done' : l + 1 === cls ? 'here' : 'up'; };
    const upCol = gr.dark ? 'rgba(255,255,255,0.35)' : 'rgba(0,44,78,0.3)';
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      // the route: dashed through the whole course, solid up to the current module, drawn on as modules land
      const lu = E.p3o(R.prog(t, ats[0] - 0.3, Math.max(0.6, (ats[n - 1] || T0) - ats[0] + 0.4)));
      if (n > 1) { const xe = cxs[0] + (cxs[n - 1] - cxs[0]) * lu; g.save(); g.setLineDash([3, 12]); g.lineWidth = 4; g.lineCap = 'round'; g.strokeStyle = upCol; g.beginPath(); g.moveTo(cxs[0], pathY); g.lineTo(xe, pathY); g.stroke(); g.restore();
        if (cm > 1) { g.save(); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = tc(acc, gr); g.beginPath(); g.moveTo(cxs[0], pathY); g.lineTo(Math.min(xe, cxs[cm - 1]), pathY); g.stroke(); g.restore(); } }
      mods.forEach((m, i) => {
        const x = cxs[i], at = ats[i], st = state(i), col = SP[i % SP.length];
        R.rise(g, t, at, (g) => {
          g.beginPath(); g.arc(x, pathY, 36, 0, TAU);
          if (st === 'done') { g.fillStyle = col; g.fill(); ico(g, 'check', x - 19, pathY - 19, 38, '#FFFFFF', 3.2); }
          else { g.fillStyle = gr.dark ? P.slate2 : P.white; g.fill(); g.lineWidth = st === 'here' ? 6 : 3; g.strokeStyle = st === 'here' ? tc(acc, gr) : upCol; g.stroke();
            R.text(g, String(i + 1), x, pathY + 12, R.font(800, 32), st === 'here' ? tc(acc, gr) : gr.soft, { align: 'center' }); }
          if (st === 'here') { const lab = s.here_label ?? 'You are here', w = tagW(lab, 20); X.tag(g, lab, cl(x - w / 2, X0, X1 - w), tagY, P.navy, { fill: P.gold, size: 20 }); }
          ts.fs[i].lines.forEach((ln, j) => R.text(g, ln, x, titleY + j * ts.size * 1.2, ts.fs[i].font, st === 'up' ? gr.soft : gr.ink, { align: 'center' }));
          const rowsN = Math.ceil(m.nl / perRow);
          for (let l = 0; l < m.nl; l++) {
            const r = Math.floor(l / perRow), inRow = Math.min(perRow, m.nl - r * perRow), dx = x + (l % perRow - (inRow - 1) / 2) * dotS, dy = dotY + r * dotS, ls = state(i, l);
            const du = E.p3o(R.prog(t, at + 0.25 + l * 0.04, 0.3)); if (du <= 0) continue;
            fade(g, du, (g) => { g.beginPath(); g.arc(dx, dy, 11, 0, TAU);
              if (ls === 'done') { g.fillStyle = col; g.fill(); }
              else if (ls === 'here') { g.fillStyle = tc(acc, gr); g.fill(); g.beginPath(); g.arc(dx, dy, 17, 0, TAU); g.lineWidth = 4; g.strokeStyle = P.gold; g.stroke(); }
              else { g.lineWidth = 2.5; g.strokeStyle = upCol; g.stroke(); } });
          }
          void rowsN;
        }, 26);
      });
      // legend
      R.rise(g, t, (ats[n - 1] || T0) + 0.6, (g) => {
        let x = X0; const y = legY, f = R.font(600, 26);
        const item = (draw, lab) => { draw(x + 10, y - 8); x += 34 + R.text(g, lab, x + 30, y, f, gr.soft) + 44; };
        item((cx, cy) => { g.beginPath(); g.arc(cx, cy, 9, 0, TAU); g.fillStyle = SP[0]; g.fill(); }, s.done_label || 'Completed');
        item((cx, cy) => { g.beginPath(); g.arc(cx, cy, 9, 0, TAU); g.fillStyle = tc(acc, gr); g.fill(); g.beginPath(); g.arc(cx, cy, 15, 0, TAU); g.lineWidth = 4; g.strokeStyle = P.gold; g.stroke(); }, s.current_label || 'Current lesson');
        item((cx, cy) => { g.beginPath(); g.arc(cx, cy, 9, 0, TAU); g.lineWidth = 2.5; g.strokeStyle = upCol; g.stroke(); }, s.up_label || 'Upcoming');
      }, 14);
    });
  };

  K.addScenes(S);
})();
