/* goa-agency-data: the data-story scene types of the goa-agency kit (Agency 2026). Every chart is drawn in the circuit-board language
 * of the invite: bars and columns are thick traces that grow from a baseline bus, lines are signal traces with ring pads at key points,
 * rings and gauges light up segment by segment, and numbers count up as the marks grow.
 *
 * Types: big-number, stats, bars, columns, line, donut, gauge, ranking, waffle, before-after.
 * Shared fields: kicker (mono caps line above the headline), headline (+ headlineCue), note (a short reading note under the chart),
 * source ("Source: Service Alberta, 2025", small mono at the bottom), prefix / suffix (added to every formatted value), decimals,
 * unit (a small mono caption naming the unit, e.g. "minutes"), chartCue (when the chart starts drawing).
 * Values are numbers; `display` (a string) replaces the formatted number, and its first number counts up.
 * Cues: exact narration phrases ("word#2" = 2nd occurrence) or seconds from the scene start. Chart marks (bars, columns, segments,
 * points) draw as one quick stagger from chartCue unless an item has its own cue; emphasis lists (stats, ranking, before-after) spread
 * uncued items across the narration.
 * Nothing is invented: optional fields that are missing are not drawn; text that does not fit shrinks, wraps, then ellipsizes with a
 * warning in window.__kitWarnings ('<scene id>: <what was cut>').
 */
(function () {
  const K = window.GOA_AGENCY; if (!K) return;
  const R = K.R, C = R.C, E = R.E, cl = R.cl, W = 1920, H = 1080;
  const X0 = 144, X1 = 1776, TAU = Math.PI * 2;
  const NAMED = { purple: C.purple, blue: C.blue, lilac: C.lilac, pink: C.pink, rose: C.rose, coral: C.coral, orange: C.orange, yellow: C.yellow,
    green: C.green, cyan: C.cyan, maroon: C.maroon, navy: C.navy };
  const LIGHTS = new Set([C.lilac, C.pink, C.rose, C.coral, C.orange, C.yellow, C.lime, C.green, C.cyan]);
  const inkOn = (col) => (LIGHTS.has(col) ? C.navy : C.white);                     // text on a filled accent
  const mark = (col, gr) => (gr.dark && [C.navy, C.purple, C.maroon].includes(col) ? R.textOn(col, gr) : col);   // a mark visible on this ground
  const quiet = (gr) => (gr.dark ? 'rgba(255,255,255,0.22)' : '#C9D2DB');
  const padFill = (gr) => (gr.dark ? C.night : gr.name === 'paper' ? C.paper : C.white);

  // ---------- warnings, text fitting ----------
  const warn = (s, what) => { try { const m = `${s.id || s.type}: ${what}`; const w = window.__kitWarnings || (window.__kitWarnings = []); if (!w.includes(m)) w.push(m); } catch (e) { /* none */ } };
  const short = (x, n = 40) => { const v = String(x || '').replace(/\s+/g, ' ').trim(); return v.length > n ? v.slice(0, n - 1) + '…' : v; };
  const capN = (s, arr, n, what) => { const a = Array.isArray(arr) ? arr.filter(Boolean) : []; if (a.length > n) warn(s, `${a.length - n} of ${a.length} ${what} dropped (at most ${n})`); return a.slice(0, n); };
  // one line: shrink hi..lo, then ellipsize (with a warning)
  const fitOne = (g0, s, str, weight, hi, lo, maxW, what, mono = false) => {
    const f = (sz) => (mono ? R.mono(sz, weight) : R.font(weight, sz)); str = String(str ?? '');
    for (let sz = hi; sz >= lo; sz -= 2) if (R.measure(g0, str, f(sz)) <= maxW) return { size: sz, text: str, font: f(sz) };
    const text = R.ellipsize(g0, str, f(lo), maxW); if (text !== str) warn(s, `${what} shortened with "…": "${short(str)}"`); return { size: lo, text, font: f(lo) };
  };
  // a block: shrink, wrap, then keep maxLines with the rest ellipsized onto the last line (with a warning)
  const fitBlock = (g0, s, str, weight, hi, lo, maxW, maxLines, what) => {
    str = String(str ?? '').trim(); if (!str) return { lines: [], size: hi, font: R.font(weight, hi) };
    const size = R.fitSize(g0, str, weight, hi, lo, maxW, maxLines), font = R.font(weight, size); let lines = R.wrap(g0, str, font, maxW);
    if (lines.length > maxLines) { lines = [...lines.slice(0, maxLines - 1), R.ellipsize(g0, lines.slice(maxLines - 1).join(' '), font, maxW)]; warn(s, `${what} shortened with "…" to ${maxLines} line(s): "${short(str)}"`); }
    lines = lines.map((l) => { const e = R.measure(g0, l, font) > maxW ? R.ellipsize(g0, l, font, maxW) : l; if (e !== l) warn(s, `${what} word too long, shortened: "${short(l)}"`); return e; });
    return { lines, size, font };
  };

  // ---------- numbers ----------
  const num = (v) => (typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^\d.\-]/g, '')));
  const decOf = (v) => { const m = String(v ?? '').match(/\.(\d+)/); return m ? m[1].length : 0; };
  const fmtN = (v, d) => (isFinite(v) ? Number(v).toLocaleString('en-CA', { minimumFractionDigits: d, maximumFractionDigits: d }) : '');
  // the value string of an item: its display, else prefix + number + suffix (item fields override the scene's)
  const vstr = (s, it) => {
    if (!it) return ''; if (it.display != null && it.display !== '') return String(it.display);
    if (typeof it.value === 'string' && !/^-?[\d,.]+$/.test(it.value.trim())) return it.value;
    const v = num(it.value); if (!isFinite(v)) return '';
    return (it.prefix ?? s.prefix ?? '') + fmtN(v, it.decimals ?? s.decimals ?? decOf(it.value)) + (it.suffix ?? s.suffix ?? '');
  };
  const countStr = (str, u) => (u >= 1 ? str : R.count(str, u));
  const nice = (x) => { if (!(x > 0)) return 1; const e = 10 ** Math.floor(Math.log10(x)), f = x / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };
  const isHi = (s, it) => !!(it && (it.highlight === true || (s.highlight || []).some((h) => String(h).toLowerCase() === String(it.label ?? it.name ?? '').toLowerCase())));
  const colOf = (it, fb) => (it && NAMED[it.color]) || fb;
  const pick = (i, n) => R.SPECTRUM[Math.round(i * (R.SPECTRUM.length - 1) / Math.max(1, n - 1))];

  // ---------- shared header / footer ----------
  function head(g0, s, o = {}) {
    const x = o.x ?? X0, maxW = o.maxW ?? 1560, kick = s.kicker || '', y0 = o.y ?? 164;
    const hb = fitBlock(g0, s, s.headline || '', 800, o.hi ?? 84, o.lo ?? 60, maxW, o.lines ?? 2, 'headline');
    const kb = kick ? fitOne(g0, s, kick, 600, 26, 24, maxW, 'kicker', true) : null;
    const hy = kick ? y0 + 44 : y0, bottom = hb.lines.length ? hy + hb.lines.length * hb.size * 1.04 : kick ? y0 + 40 : y0 - 40;
    const tH = R.cue(s, s.headlineCue, s.t0 + 0.3);
    return { bottom, tH, x, draw(g, t, gr, acc) {
      if (kb) R.rise(g, t, s.t0 + 0.12, (g) => R.text(g, kb.text, x, y0 + 22, kb.font, R.textOn(acc, gr), { upper: true, tracking: 0.14 }), 16);
      if (hb.lines.length) R.headline(g, t, s, hb.lines, x, hy, hb.size, gr.ink, { at: tH });
    } };
  }
  function foot(g0, s) {
    const note = s.note ? fitOne(g0, s, s.note, 500, 32, 24, X1 - X0, 'note') : null, src = s.source ? fitOne(g0, s, s.source, 500, 24, 24, X1 - X0, 'source', true) : null;
    const top = note ? 884 : src ? 930 : 960, at = R.cue(s, s.noteCue, s.t0 + 1.1);
    return { top, draw(g, t, gr) {
      if (note) R.rise(g, t, at, (g) => R.text(g, note.text, X0, src ? 926 : 966, note.font, gr.soft), 14);
      if (src) R.rise(g, t, at + 0.12, (g) => R.text(g, src.text, X0, 968, src.font, gr.dark ? 'rgba(255,255,255,0.62)' : 'rgba(2,44,76,0.62)'), 10);
    } };
  }
  const unitCap = (g, t, at, s, x, y, gr, align) => { if (s.unit) R.rise(g, t, at, (g) => R.text(g, s.unit, x, y, R.mono(24, 600), gr.soft, { upper: true, tracking: 0.12, align }), 10); };
  // a stick with one rounded end (a thick trace), horizontal (dir 'h', grows right) or vertical ('v', grows up), with a via at the tip
  function stick(g, x, y, len, w, col, dir, gr, o = {}) {
    if (len <= 0.5) return; const r = Math.min(w / 2, len);
    g.save(); let gd;
    if (dir === 'h') { gd = g.createLinearGradient(x, 0, x + len, 0); R.rr(g, x, y - w / 2, len, w, [0, r, r, 0]); }
    else { gd = g.createLinearGradient(0, y, 0, y - len); R.rr(g, x - w / 2, y - len, w, len, [r, r, 0, 0]); }
    gd.addColorStop(0, o.from || R.mix(col, gr.dark ? C.night : '#FFFFFF', 0.38)); gd.addColorStop(1, col); g.fillStyle = gd; g.fill();
    if (o.via !== false && len > w * 1.2) { const vx = dir === 'h' ? x + len - w / 2 : x, vy = dir === 'h' ? y : y - len + w / 2;
      R.pad(g, vx, vy, Math.max(3.5, w * 0.17), padFill(gr), { fill: padFill(gr), width: 1 }); }
    g.restore();
  }
  // text with a ground-coloured halo, so labels stay legible where they cross a trace or a target line
  const halo = (g, str, x, y, font, color, gr, o = {}) => { g.save(); g.font = font; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = padFill(gr);
    const w = g.measureText(str).width, xx = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x; g.strokeText(str, xx, y); g.restore(); R.text(g, str, x, y, font, color, o); };
  const pulseLoop = (t, at, period, phase = 0) => (t < at ? 0 : (((t - at) / period + phase) % 1));

  const S = {};

  // ---------- big-number: one hero stat ----------
  S['big-number'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), acc = R.accent(s), mk = mark(acc, gr), T0 = s.t0;
    const val = vstr(s, { value: s.value, display: s.display }), from = s.from != null ? vstr(s, { value: s.from, display: s.fromDisplay }) : '';
    const hasChip = !!s.icon, maxHero = hasChip ? 1060 : 1460;
    const hf = fitOne(g0, s, val, 900, 330, 150, maxHero, 'value'), hsz = hf.size;
    const ff = from ? fitOne(g0, s, from, 700, 96, 60, 900, 'from') : null;
    const lb = fitBlock(g0, s, s.caption, 800, 58, 44, 1300, 2, "caption"), cb = fitBlock(g0, s, s.context, 500, 40, 30, 1300, 2, 'context');
    const ft = foot(g0, s), kick = s.kicker ? fitOne(g0, s, s.kicker, 600, 28, 24, 1300, 'kicker', true) : null;
    // vertical stack (kicker, struck "from", hero, underline, caption, context), centred between the chrome and the footer
    const hCap = hsz * 0.74, x = 200, lay = (y0) => { const o = {}; let y = y0;
      if (kick) { o.kY = y + 24; y += 56; }
      if (ff) { o.fY = y + ff.size * 0.78; y = o.fY + 44; }
      o.hY = y + hCap; o.uY = o.hY + 46; y = o.uY + 14;
      if (lb.lines.length) { o.lY = y + 22 + lb.size * 0.86; y = o.lY + (lb.lines.length - 1) * lb.size * 1.1; }
      if (cb.lines.length) { o.cY = y + 18 + cb.size * 1.05; y = o.cY + (cb.lines.length - 1) * cb.size * 1.3; }
      o.end = y + 12; return o; };
    const probe = lay(0), Y = lay(Math.max(170, (170 + ft.top) / 2 - probe.end / 2)), { kY, fY, hY, uY, lY, cY } = Y;
    const tF = R.cue(s, s.fromCue, T0 + 0.45), tV = R.cue(s, s.valueCue, ff ? tF + 0.7 : T0 + 0.45), tL = R.cue(s, s.captionCue, tV + 0.6), heroW = R.measure(g0, val, hf.font, -0.03);
    const chipS = 220, chipX = Math.max(x + heroW + 150, 1420), chipY = hY - hCap / 2 - chipS / 2 - 20, chipOk = hasChip && chipX + chipS <= X1;
    const ul = chipOk ? [[-30, uY], [chipX + chipS / 2 - 50, uY], [chipX + chipS / 2, uY - 50], [chipX + chipS / 2, chipY + chipS + 34]] : [[-30, uY], [x + heroW, uY]];
    const rail = ff ? [[168, fY - ff.size * 0.32], [168, hY - hCap * 0.5]] : null;
    api.addFn(L, T0, (g, t) => {
      g.save(); R.drift(g, t, s, 700, 520, 1.015);
      if (kick) R.rise(g, t, T0 + 0.12, (g) => R.text(g, kick.text, x, kY, kick.font, R.textOn(acc, gr), { upper: true, tracking: 0.14 }), 16);
      if (ff) {   // the old value, struck through in maroon, wired down to the new one
        R.rise(g, t, tF, (g) => R.text(g, from, x, fY, ff.font, gr.soft, { tracking: -0.02 }), 24);
        const fw = R.measure(g, from, ff.font, -0.02), su = E.p3o(R.prog(t, tF + 0.35, 0.35));
        if (su > 0) { g.save(); g.strokeStyle = gr.dark ? '#F09AA4' : C.maroon; g.lineWidth = Math.max(6, ff.size * 0.08); g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 8, fY - ff.size * 0.3); g.lineTo(x - 8 + (fw + 16) * su, fY - ff.size * 0.3); g.stroke(); g.restore(); }
        if (s.fromLabel) R.rise(g, t, tF, (g) => R.text(g, s.fromLabel, x + fw + 28, fY - ff.size * 0.3 + 9, R.mono(24, 600), gr.soft, { upper: true, tracking: 0.12 }), 16);
        R.trace(g, rail, E.p3o(R.prog(t, tF + 0.4, 0.4)), { w: 4, color: mk, start: 'ring', pad: 'dot', padR: 9 });
      }
      // the hero number counts (or rolls) in, then sparks
      const u = R.prog(t, tV, 0.9);
      if (u > 0) { const str = s.motion === 'roll' ? R.roll(val, t, tV + 0.35) : countStr(val, u);
        R.punch(g, t, tV, x + heroW / 2, hY - hCap / 2, (g) => R.text(g, str, x, hY, hf.font, gr.ink, { tracking: -0.03 }), 0.4); }
      R.spark(g, x + heroW + 34, hY - hCap - 8, t, tV + 0.85, mk, { r: 34, n: 10, len: 30 });
      // the underline: a thick trace from the left edge (to the chip when there is one)
      const uu = E.p3o(R.prog(t, tV - 0.15, 0.7)); R.trace(g, ul, uu, { w: 12, colors: [R.mix(mk, gr.dark ? C.night : '#FFFFFF', 0.45), mk], pad: chipOk ? 'none' : 'ring', padR: 12, cap: 'butt' });
      if (uu >= 1) R.pulse(g, ul, pulseLoop(t, tV + 0.6, 2.6), { color: gr.dark ? '#FFFFFF' : R.mix(mk, '#FFFFFF', 0.6), w: 7, len: 110 });
      if (chipOk) { R.chip(g, chipX, chipY, chipS, { color: C.pink, frac: E.p3o(R.prog(t, T0 + 0.3, 0.55)), pins: 10 });
        R.pop(g, t, T0 + 0.6, chipX + chipS / 2, chipY + chipS / 2, (g) => R.icon(g, s.icon, chipX + chipS * 0.3, chipY + chipS * 0.3, chipS * 0.4, C.navy)); }
      lb.lines.forEach((ln, k) => R.rise(g, t, tL + k * 0.06, (g) => R.text(g, ln, x, lY + k * lb.size * 1.1, lb.font, gr.ink, { tracking: -0.015 }), 24));
      cb.lines.forEach((ln, k) => R.rise(g, t, tL + 0.2 + k * 0.06, (g) => R.text(g, ln, x, cY + k * cb.size * 1.3, cb.font, gr.soft), 20));
      g.restore();
      ft.draw(g, t, gr);
    });
  };

  // ---------- stats: 2–4 stats in a row on a bus ----------
  S.stats = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), acc = R.accent(s), T0 = s.t0;
    const items = capN(s, s.items, 4, 'stats'), n = Math.max(1, items.length), hd = head(g0, s), ft = foot(g0, s);
    const cw = (X1 - X0) / n, inner = cw - 56, strs = items.map((it) => vstr(s, it));
    const vsz = Math.min(...strs.map((v) => fitOne(g0, s, v, 900, n <= 2 ? 220 : n === 3 ? 184 : 150, 72, inner, 'value').size), 220), vfont = R.font(900, vsz);
    const lbs = items.map((it) => fitBlock(g0, s, it.label, 700, 44, 30, inner, 2, "label")), sbs = items.map((it) => fitBlock(g0, s, it.sub, 500, 34, 26, inner, 3, "sub"));
    const hasIcon = items.some((it) => it.icon);
    const lbMax = Math.max(...lbs.map((b) => b.lines.length), 0), sbMax = Math.max(...sbs.map((b) => b.lines.length), 0), realH = 64 + vsz * 0.74 + 30 + lbMax * 46 + (sbMax ? 14 + sbMax * 40 : 0);
    const by = Math.max(hd.bottom + (hasIcon ? 140 : 80), (hd.bottom + ft.top) / 2 - realH / 2 + (hasIcon ? 30 : 0));
    const cols = items.map((it, i) => colOf(it, pick(i, Math.max(2, n + 1)))), times = R.spread(s, items);
    const xs = items.map((_, i) => X0 + i * cw + 20), bus = [[-30, by], [X1 - 10, by]];
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t, gr, acc);
      const bu = E.p3o(R.prog(t, T0 + 0.35, 0.7));
      R.trace(g, bus, bu, { w: 5, colors: [C.purple, C.blue, C.pink, C.orange, C.green], pad: 'ring', padR: 10 });
      if (bu >= 1) R.pulse(g, bus, pulseLoop(t, T0 + 1.1, 2.8), { color: gr.dark ? '#FFFFFF' : '#FFFFFF', w: 5, len: 140, alpha: 0.95 });
      items.forEach((it, i) => {
        const at = times[i], x = xs[i], col = cols[i], lit = R.prog(t, at, 0.3);
        // the pad on the bus lights when the stat arrives
        if (bu * (X1 + 30) > x + 30) { R.pad(g, x, by, 14, mark(col, gr), { fill: lit > 0 ? R.mix(padFill(gr), mark(col, gr), lit) : padFill(gr), width: 5 }); }
        R.spark(g, x, by, t, at, mark(col, gr), { r: 22, n: 8, len: 20 });
        if (it.icon) R.pop(g, t, at, x + 30, by - 70, (g) => R.icon(g, it.icon, x, by - 100, 60, R.textOn(col, gr)));
        const stub = [[x, by + 16], [x, by + 54]]; R.trace(g, stub, E.p3o(R.prog(t, at, 0.25)), { w: 4, color: mark(col, gr), pad: 'none' });
        const vy = by + 64 + vsz * 0.74, u = R.prog(t, at + 0.05, 0.9);
        if (u > 0) R.rise(g, t, at + 0.05, (g) => R.text(g, countStr(strs[i], u), x + 22, vy, vfont, gr.ink, { tracking: -0.03 }), 30);
        const ly = vy + 30 + lbs[i].size;
        lbs[i].lines.forEach((ln, k) => R.rise(g, t, at + 0.25 + k * 0.05, (g) => R.text(g, ln, x + 22, ly + k * lbs[i].size * 1.15, lbs[i].font, gr.ink), 18));
        const sy = ly + (lbs[i].lines.length - 1) * lbs[i].size * 1.15 + 14 + sbs[i].size * 1.1;
        sbs[i].lines.forEach((ln, k) => R.rise(g, t, at + 0.35 + k * 0.05, (g) => R.text(g, ln, x + 22, sy + k * sbs[i].size * 1.3, sbs[i].font, gr.soft), 16));
      });
      ft.draw(g, t, gr);
    });
  };

  // ---------- bars: horizontal bars growing from a vertical bus ----------
  S.bars = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), acc = R.accent(s), mk = mark(acc, gr), T0 = s.t0;
    const items = capN(s, s.items, 8, 'bars'), n = Math.max(1, items.length), hd = head(g0, s), ft = foot(g0, s);
    const top = hd.bottom + (s.unit ? 96 : 64), bot = ft.top - 24, rowH = Math.min(104, (bot - top) / n), thick = cl(rowH * 0.5, 16, 48);
    const lsz = cl(Math.round(rowH * 0.36), 26, 36);
    const labW = Math.min(520, Math.max(80, ...items.map((it) => R.measure(g0, it.label || '', R.font(600, lsz)))));
    const labs = items.map((it) => fitOne(g0, s, it.label || '', 600, lsz, 24, labW, 'bar label'));
    const bx = X0 + labW + 34, vsz = cl(Math.round(rowH * 0.42), 26, 44), vfont = R.font(800, vsz), strs = items.map((it) => vstr(s, it));
    const vW = Math.max(...strs.map((v) => R.measure(g0, v, vfont)), 40) + 30, maxL = X1 - bx - vW;
    const vmax = s.max ?? Math.max(...items.map((it) => num(it.value)).filter(isFinite), 1e-9), hasHi = items.some((it) => isHi(s, it));
    const y0 = top + Math.max(0, (bot - top - rowH * n) / 2);
    const chartAt = R.cue(s, s.chartCue, hd.tH + 0.45);
    const rows = items.map((it, i) => { const hi = isHi(s, it); return { y: y0 + rowH * (i + 0.5), len: maxL * cl(num(it.value) / vmax), hi,
      col: hasHi ? (hi ? mk : quiet(gr)) : mark(colOf(it, acc), gr), at: it.cue != null ? R.cue(s, it.cue, chartAt) : chartAt + i * 0.13 }; });
    const bus = [[bx, y0 - 14], [bx, y0 + rowH * n + 14]];
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t, gr, acc);
      unitCap(g, t, chartAt - 0.1, s, bx, y0 - 34, gr);
      R.trace(g, bus, E.p3o(R.prog(t, chartAt - 0.25, 0.4)), { w: 4, color: gr.dark ? 'rgba(255,255,255,0.5)' : 'rgba(2,44,76,0.45)', start: 'ring', pad: 'ring', padR: 8 });
      rows.forEach((r, i) => {
        R.rise(g, t, r.at - 0.12, (g) => R.text(g, labs[i].text, bx - 22, r.y + labs[i].size * 0.36, labs[i].font, r.hi || !hasHi ? gr.ink : gr.soft, { align: 'right' }), 16);
        const u = R.prog(t, r.at, 0.8), len = r.len * E.p3o(u);
        stick(g, bx, r.y, len, thick, r.col, 'h', gr, { from: hasHi && !r.hi ? r.col : undefined });
        if (u >= 1 && (r.hi || !hasHi)) R.pulse(g, [[bx, r.y], [bx + r.len - thick / 2, r.y]], pulseLoop(t, r.at + 0.9, 3.2, i * 0.17), { color: '#FFFFFF', w: thick * 0.2, len: 120, alpha: 0.7 });
        if (u > 0) { R.pad(g, bx, r.y, 7, gr.dark ? 'rgba(255,255,255,0.7)' : 'rgba(2,44,76,0.55)', { fill: padFill(gr), width: 3 });
          R.text(g, countStr(strs[i], u), bx + len + 18, r.y + vsz * 0.36, vfont, r.hi || !hasHi ? gr.ink : gr.soft); }
        if (r.hi) R.spark(g, bx + r.len + 6, r.y, t, r.at + 0.75, mk, { r: 22, n: 8, len: 18 });
      });
      ft.draw(g, t, gr);
    });
  };

  // ---------- columns: vertical columns from a horizontal baseline bus, with an optional dashed target ----------
  S.columns = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), acc = R.accent(s), mk = mark(acc, gr), T0 = s.t0;
    const items = capN(s, s.items, 12, 'columns'), n = Math.max(1, items.length), hd = head(g0, s), ft = foot(g0, s);
    const hasT = s.target != null && isFinite(num(s.target)), xr = hasT ? X1 - 200 : X1;
    const base = ft.top - 64, top = hd.bottom + 96, slot = (xr - X0) / n, cw = Math.min(118, slot * 0.56);
    const strs = items.map((it) => vstr(s, it)), vsz = Math.min(44, ...strs.map((v) => fitOne(g0, s, v, 800, 44, 24, slot - 6, 'value').size)), vfont = R.font(800, vsz);
    const xsz = Math.min(26, ...items.map((it) => fitOne(g0, s, it.label || '', 600, 26, 24, slot - 6, 'label', true).size));
    const xls = items.map((it) => fitOne(g0, s, it.label || '', 600, xsz, 24, slot - 6, 'column label', true));
    const vmax = Math.max(s.max ?? 0, ...items.map((it) => num(it.value)).filter(isFinite), hasT ? num(s.target) : 0, 1e-9), hmax = base - top;
    const hasHi = items.some((it) => isHi(s, it)), chartAt = R.cue(s, s.chartCue, hd.tH + 0.45);
    const cols = items.map((it, i) => { const hi = isHi(s, it); return { x: X0 + slot * (i + 0.5), h: hmax * cl(num(it.value) / vmax), hi,
      col: hasHi ? (hi ? mk : quiet(gr)) : mark(colOf(it, acc), gr), at: it.cue != null ? R.cue(s, it.cue, chartAt) : chartAt + i * Math.min(0.12, 1.2 / n) }; });
    const ty = hasT ? base - hmax * cl(num(s.target) / vmax) : 0, tAt = R.cue(s, s.targetCue, chartAt + 0.4), tCol = gr.dark ? '#F09AA4' : C.maroon;
    const tLab = hasT ? fitOne(g0, s, s.targetLabel || vstr(s, { value: s.target }), 700, 28, 24, 190, 'target label', true) : null;
    const bus = [[-30, base], [X1, base]];
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t, gr, acc);
      unitCap(g, t, chartAt - 0.1, s, X0, top - 44, gr);
      R.trace(g, bus, E.p3o(R.prog(t, chartAt - 0.35, 0.5)), { w: 4, color: gr.dark ? 'rgba(255,255,255,0.5)' : 'rgba(2,44,76,0.45)', pad: 'ring', padR: 8 });
      cols.forEach((c, i) => {
        const u = R.prog(t, c.at, 0.75), h = c.h * E.p3o(u);
        stick(g, c.x, base, h, cw, c.col, 'v', gr, { from: hasHi && !c.hi ? c.col : undefined });
        if (u >= 1 && (c.hi || !hasHi) && c.h > 60) R.pulse(g, [[c.x, base], [c.x, base - c.h + cw / 2]], pulseLoop(t, c.at + 0.8, 3, i * 0.13), { color: '#FFFFFF', w: cw * 0.16, len: 90, alpha: 0.7 });
        if (u > 0) R.pad(g, c.x, base, 7, gr.dark ? 'rgba(255,255,255,0.7)' : 'rgba(2,44,76,0.55)', { fill: padFill(gr), width: 3 });
        R.rise(g, t, c.at - 0.15, (g) => R.text(g, xls[i].text, c.x, base + 44, xls[i].font, c.hi ? R.textOn(acc, gr) : gr.soft, { align: 'center', upper: true, tracking: 0.04 }), 12);
        if (c.hi) R.spark(g, c.x, base - c.h - vsz - 24, t, c.at + 0.7, mk, { r: 22, n: 8, len: 18 });
      });
      if (hasT) {   // the target: a dashed maroon trace across, its label at the right end
        const u = E.p3o(R.prog(t, tAt, 0.6));
        if (u > 0) { g.save(); g.strokeStyle = tCol; g.lineWidth = 4; g.setLineDash([16, 12]); g.lineDashOffset = -(t - tAt) * 30; g.beginPath(); g.moveTo(X0 - 20, ty); g.lineTo(X0 - 20 + (X1 - X0 + 20) * u, ty); g.stroke(); g.restore();
          if (u >= 1) R.pad(g, X1, ty, 9, tCol, { fill: padFill(gr), width: 4 }); }
        R.rise(g, t, tAt + 0.4, (g) => R.text(g, tLab.text, X1, ty - 22, tLab.font, tCol, { align: 'right', upper: true, tracking: 0.08 }), 12);
      }
      cols.forEach((c, i) => { const u = R.prog(t, c.at, 0.75); if (u > 0) halo(g, countStr(strs[i], u), c.x, base - c.h * E.p3o(u) - 16, vfont, c.hi || !hasHi ? gr.ink : gr.soft, gr, { align: 'center' }); });
      ft.draw(g, t, gr);
    });
  };

  // ---------- line: 1–3 series drawn on like signal traces ----------
  S.line = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), acc = R.accent(s), T0 = s.t0;
    const series = capN(s, s.series, 3, 'series').map((se) => ({ ...se, values: capN(s, se.values, 24, `points in "${short(se.name, 20)}"`).map(num) }));
    const ns = Math.max(1, series.length), np = Math.max(2, ...series.map((se) => se.values.length)), labels = (s.labels || []).slice(0, np);
    const hd = head(g0, s), ft = foot(g0, s), PAL = [acc, ...[C.pink, C.blue, C.green, C.orange, C.purple].filter((c) => c !== acc)];
    const cols = series.map((se, i) => mark(NAMED[se.color] || PAL[i], gr));
    const all = series.flatMap((se) => se.values).filter(isFinite), dmax = Math.max(...all, 0), dmin = Math.min(...all, 0);
    let lo = s.min ?? (dmin >= 0 ? 0 : dmin), hi = s.max ?? dmax; if (hi <= lo) hi = lo + 1;
    const step = nice((hi - lo) / 4); if (s.max == null) hi = Math.ceil(hi / step - 1e-9) * step; if (s.min == null) lo = Math.floor(lo / step + 1e-9) * step;
    const tickDec = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)), suf = String(s.suffix || '').length <= 2 ? (s.suffix || '') : '', pre = String(s.prefix || '').length <= 2 ? (s.prefix || '') : '';
    const ticks = []; for (let v = lo; v <= hi + step * 0.01; v += step) ticks.push(v);
    const tW = Math.max(...ticks.map((v) => R.measure(g0, pre + fmtN(v, tickDec) + suf, R.mono(24, 500)))) + 24;
    const endStr = series.map((se) => vstr(s, { value: se.values[se.values.length - 1], display: se.display }));
    const endW = Math.max(0, ...series.map((se, i) => Math.max(R.measure(g0, endStr[i], R.font(800, 36)), Math.min(240, R.measure(g0, se.name || '', R.font(600, 26)))))) + 40;
    const px0 = X0 + tW, px1 = X1 - endW, top = hd.bottom + (ns > 1 ? 100 : 74), bot = ft.top - 70;
    const xAt = (k) => px0 + (px1 - px0) * k / Math.max(1, np - 1), yAt = (v) => bot - (bot - top) * cl((v - lo) / (hi - lo), -0.02, 1.02);
    const chartAt = R.cue(s, s.chartCue, hd.tH + 0.5), dur = cl(0.9 + np * 0.06, 1.1, 2.2);
    const P = series.map((se) => se.values.map((v, k) => [xAt(k), yAt(isFinite(v) ? v : lo)]));
    const LF = P.map((p) => { const l = R.plen(p); return l.map((d) => d / Math.max(1, l[l.length - 1])); });
    const ats = series.map((se, i) => (se.cue != null ? R.cue(s, se.cue, chartAt) : chartAt + i * 0.35));
    const marks = new Set((s.marks || []).map(Number));
    // end labels, pushed apart so they never overlap
    const ends = series.map((se, i) => ({ i, y: P[i][P[i].length - 1][1] })).sort((a, b) => a.y - b.y);
    for (let k = 1; k < ends.length; k++) ends[k].y = Math.max(ends[k].y, ends[k - 1].y + 70);
    const ey = []; ends.forEach((e) => { ey[e.i] = Math.min(e.y, bot + 10); });
    const names = series.map((se) => (se.name ? fitOne(g0, s, se.name, 600, 26, 24, endW - 30, 'series name') : null));
    const xEvery = Math.max(1, Math.ceil(labels.length / 12)), xl = labels.map((l) => fitOne(g0, s, l, 600, 24, 24, Math.max(40, (px1 - px0) / Math.min(12, labels.length) - 8), 'x label', true));
    // annotation callout at one point
    const an = s.annotation && s.annotation.text ? s.annotation : null; let AN = null;
    if (an) { const si = cl(an.series || 0, 0, ns - 1), k = cl(an.index ?? 0, 0, P[si].length - 1), [ax, ay] = P[si][k], ab = fitBlock(g0, s, an.text, 600, 30, 24, 420, 3, 'annotation');
      const bw = Math.max(...ab.lines.map((l) => R.measure(g0, l, ab.font))) + 48, bh = ab.lines.length * ab.size * 1.25 + 30;
      const hits = (bx, by) => P.some((p) => { for (let k = 0; k < 120; k++) { const q = R.pointAt(p, k / 119); if (q[0] > bx - 14 && q[0] < bx + bw + 14 && q[1] > by - 14 && q[1] < by + bh + 14) return true; } return false; });
      const cands = [[ax - bw / 2, ay - 70 - bh], [ax + 30, ay - 70 - bh], [ax - bw - 30, ay - 70 - bh], [ax + 30, ay + 70], [ax - bw / 2, ay + 70], [ax - bw - 30, ay + 70]]
        .map(([bx, by]) => [cl(bx, px0, px1 - bw), cl(by, top - 10, bot - bh - 10)]);
      const [bx, byy] = cands.find(([bx, by]) => !hits(bx, by)) || cands[0], above = byy + bh < ay;
      AN = { ax, ay, bx, by: byy, bw, bh, ab, above, si, at: an.cue != null ? R.cue(s, an.cue, 0) : ats[si] + dur * LF[si][k] + 0.25, col: cols[si] }; }
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t, gr, acc);
      // legend (2+ series) under the headline
      if (ns > 1) { let lx = X1; [...series].reverse().forEach((se, j) => { const i = ns - 1 - j; if (!se.name) return; const w = R.measure(g, se.name, R.font(600, 26)); lx -= w + 30;
        const x = lx; R.rise(g, t, ats[i] - 0.2, (g) => { R.pad(g, x, top - 50, 9, cols[i], { fill: cols[i] }); R.text(g, se.name, x + 20, top - 41, R.font(600, 26), gr.ink); }, 10); lx -= 40; }); }
      unitCap(g, t, chartAt - 0.2, s, X0, top - 41, gr);
      // grid + ticks
      const gu = E.p3o(R.prog(t, chartAt - 0.4, 0.5));
      ticks.forEach((v, k) => { const y = yAt(v); g.save(); g.globalAlpha *= gu; g.fillStyle = v === lo ? (gr.dark ? 'rgba(255,255,255,0.45)' : 'rgba(2,44,76,0.4)') : gr.fieldLine; g.fillRect(px0, y - (v === lo ? 1.5 : 1), (px1 - px0 + 20) * gu, v === lo ? 3 : 2);
        R.text(g, pre + fmtN(v, tickDec) + suf, px0 - 16, y + 8, R.mono(24, 500), gr.soft, { align: 'right' }); g.restore(); });
      labels.forEach((l, k) => { if (k % xEvery && k !== labels.length - 1) return; R.rise(g, t, chartAt - 0.2 + k * 0.02, (g) => { R.text(g, xl[k].text, xAt(k), bot + 44, xl[k].font, gr.soft, { align: 'center' }); R.pad(g, xAt(k), bot, 4, gr.dark ? 'rgba(255,255,255,0.6)' : 'rgba(2,44,76,0.5)', { fill: padFill(gr), width: 2 }); }, 8); });
      series.forEach((se, i) => {
        const p = P[i], col = cols[i], f = E.io(R.prog(t, ats[i], dur)); if (f <= 0 || p.length < 2) return;
        if (ns === 1) {   // a soft fill under a single series, clipped to the drawn part
          const xe = R.pointAt(p, f)[0]; g.save(); g.beginPath(); g.rect(px0, top - 20, xe - px0, bot - top + 20); g.clip();
          const lg = g.createLinearGradient(0, top, 0, bot); lg.addColorStop(0, R.rgba(col, gr.dark ? 0.28 : 0.2)); lg.addColorStop(1, R.rgba(col, 0));
          g.beginPath(); g.moveTo(p[0][0], bot); p.forEach((q) => g.lineTo(q[0], q[1])); g.lineTo(p[p.length - 1][0], bot); g.closePath(); g.fillStyle = lg; g.fill(); g.restore(); }
        R.trace(g, p, f, { w: 6, color: col, pad: 'none', glow: gr.dark });
        if (f >= 1) R.pulse(g, p, pulseLoop(t, ats[i] + dur + 0.2, 3.2, i * 0.3), { color: gr.dark ? '#FFFFFF' : R.mix(col, '#FFFFFF', 0.45), w: 6, len: 120 });
        // pads at key points: first, last, marked, annotated
        p.forEach((q, k) => { const key = k === 0 || k === p.length - 1 || marks.has(k) || (AN && AN.si === i && k === (s.annotation.index ?? 0)); if (!key || f < LF[i][k] - 1e-6) return;
          const pu = R.prog(t, ats[i] + dur * LF[i][k] - 0.05, 0.25); R.pop(g, t, ats[i] + dur * LF[i][k] - 0.05, q[0], q[1], (g) => R.pad(g, q[0], q[1], 11, col, { fill: padFill(gr), width: 5 }), 0.3); void pu; });
        // the end value + name
        const ex = p[p.length - 1][0] + 26, at = ats[i] + dur - 0.1, u = R.prog(t, at, 0.6);
        if (u > 0) R.rise(g, t, at, (g) => { R.text(g, countStr(endStr[i], u), ex, ey[i] + 12, R.font(800, 36), R.textOn(col, gr) === col && !gr.dark ? (R.textOn(NAMED[se.color] || PAL[i], gr)) : R.textOn(NAMED[se.color] || PAL[i], gr));
          if (names[i] && ns > 1) R.text(g, names[i].text, ex, ey[i] + 44, names[i].font, gr.soft); }, 14);
      });
      if (AN) {   // the callout: a leader trace up (or down) from the point to a notched card
        const lu = E.p3o(R.prog(t, AN.at, 0.35)), ex = cl(AN.ax, AN.bx + 24, AN.bx + AN.bw - 24), lead = AN.above ? R.route([AN.ax, AN.ay - 16], [ex, AN.by + AN.bh], 'v', 0.4) : R.route([AN.ax, AN.ay + 16], [ex, AN.by], 'v', 0.4);
        R.trace(g, lead, lu, { w: 3, color: AN.col, pad: 'none' });
        R.pop(g, t, AN.at + 0.2, AN.bx + AN.bw / 2, AN.above ? AN.by + AN.bh : AN.by, (g) => { R.card(g, AN.bx, AN.by, AN.bw, AN.bh, { r: 12, notch: 16, fill: gr.dark ? C.night2 : C.white, stroke: AN.col, width: 3 });
          AN.ab.lines.forEach((ln, k) => R.text(g, ln, AN.bx + 24, AN.by + 15 + AN.ab.size * (1 + k * 1.25) - 4, AN.ab.font, gr.ink)); }, 0.34);
      }
      ft.draw(g, t, gr);
    });
  };

  // ---------- donut: share of a total, drawn segment by segment ----------
  S.donut = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), acc = R.accent(s), T0 = s.t0;
    const segs = capN(s, s.segments, 6, 'segments'), n = Math.max(1, segs.length), hd = head(g0, s), ft = foot(g0, s);
    const vals = segs.map((it) => Math.max(0, num(it.value) || 0)), sum = vals.reduce((a, b) => a + b, 0) || 1;
    const top = hd.bottom + 50, bot = ft.top - 20, cy = (top + bot) / 2, r = Math.min(270, (bot - top) / 2 - 16), th = r * 0.3, cx = X0 + 40 + r;
    const cols = segs.map((it, i) => mark(colOf(it, pick(i, n)), gr)), chartAt = R.cue(s, s.chartCue, hd.tH + 0.45), step = Math.min(0.4, 1.8 / n);
    const ats = segs.map((it, i) => (it.cue != null ? R.cue(s, it.cue, chartAt) : chartAt + i * step)), segDur = 0.5;
    const totStr = s.total != null ? vstr(s, { value: s.total, display: s.totalDisplay }) : vstr(s, { value: sum });
    const tf = fitOne(g0, s, totStr, 900, 120, 56, r * 1.3, 'total'), tl = s.totalLabel ? fitBlock(g0, s, s.totalLabel, 600, 26, 24, r * 1.25, 2, 'total label') : null;
    const show = s.show || 'both', pct = vals.map((v) => Math.round((v / sum) * 100) + '%');
    let a = -Math.PI / 2; const arcs = vals.map((v) => { const span = (v / sum) * TAU, o = { a0: a, span }; a += span; return o; });
    const lx = cx + r + 140, rowH = Math.min(118, (bot - top) / n), ly0 = cy - (rowH * n) / 2, lw = X1 - lx;
    const rs = segs.map((it, i) => (show === 'value' ? vstr(s, it) : pct[i])), sub = segs.map((it, i) => (show === 'both' ? vstr(s, it) : ''));
    const rsW = Math.max(...rs.map((v) => R.measure(g0, v, R.font(800, 44)))), subW = Math.max(0, ...sub.map((v) => R.measure(g0, v, R.font(500, 30))));
    const labs = segs.map((it) => fitOne(g0, s, it.label || '', 600, 38, 26, lw - 70 - rsW - subW - 60, 'segment label'));
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t, gr, acc);
      // the board: a thin outer and inner ring trace
      const gu = E.p3o(R.prog(t, chartAt - 0.35, 0.6));
      g.save(); g.lineWidth = 2; g.strokeStyle = gr.fieldLine; g.beginPath(); g.arc(cx, cy, r + th / 2 + 18, -Math.PI / 2, -Math.PI / 2 + TAU * gu); g.stroke();
      g.beginPath(); g.arc(cx, cy, r - th / 2 - 18, -Math.PI / 2, -Math.PI / 2 + TAU * gu); g.stroke();
      g.lineWidth = th; g.strokeStyle = gr.dark ? 'rgba(255,255,255,0.06)' : 'rgba(2,44,76,0.05)'; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * gu); g.stroke(); g.restore();
      let drawn = 0;
      arcs.forEach((c, i) => {
        const u = E.p3o(R.prog(t, ats[i], segDur)); if (u <= 0) return; drawn += vals[i] * u;
        const gap = Math.min(0.02, c.span * 0.2), a0 = c.a0 + gap / 2, a1 = c.a0 + gap / 2 + Math.max(0, c.span - gap) * u;
        g.save(); g.lineCap = 'butt'; g.strokeStyle = cols[i]; g.lineWidth = th; g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke(); g.restore();
        // a ring pad on the outer ring at each segment's start
        R.pad(g, cx + Math.cos(c.a0) * (r + th / 2 + 18), cy + Math.sin(c.a0) * (r + th / 2 + 18), 7, cols[i], { fill: padFill(gr), width: 3 });
        const am = c.a0 + c.span / 2; if (u >= 1 && c.span > 0.25) R.spark(g, cx + Math.cos(am) * (r + th / 2 + 40), cy + Math.sin(am) * (r + th / 2 + 40), t, ats[i] + segDur - 0.1, cols[i], { r: 14, n: 7, len: 14 });
        // legend row
        const ry = ly0 + rowH * (i + 0.5);
        R.rise(g, t, ats[i] - 0.05, (g) => {
          R.pad(g, lx + 14, ry, 14, cols[i], { fill: cols[i] });
          R.text(g, labs[i].text, lx + 50, ry + labs[i].size * 0.36, labs[i].font, gr.ink);
          const xr = X1 - (subW ? subW + 24 : 0);
          R.text(g, countStr(rs[i], R.prog(t, ats[i], 0.7)), xr, ry + 15, R.font(800, 44), gr.ink, { align: 'right' });
          if (subW) R.text(g, sub[i], X1, ry + 11, R.font(500, 30), gr.soft, { align: 'right' });
          g.fillStyle = gr.fieldLine; g.fillRect(lx, ry + rowH / 2 - 1, lw, 2);
        }, 18);
      });
      // a signal running round the outer ring once it is drawn
      const lastAt = ats[ats.length - 1] + segDur;
      if (t > lastAt) { const u = pulseLoop(t, lastAt, 4), rr = r + th / 2 + 18, pts = []; for (let k = 0; k <= 48; k++) { const an = -Math.PI / 2 + TAU * k / 48; pts.push([cx + Math.cos(an) * rr, cy + Math.sin(an) * rr]); }
        R.pulse(g, pts, u, { color: gr.dark ? '#FFFFFF' : R.mix(cols[0], '#FFFFFF', 0.2), w: 4, len: 160 }); }
      // the centre total counts with the drawn share
      if (t >= chartAt) { const u = cl(drawn / sum); R.text(g, s.total != null || segs.length ? countStr(tf.text, u) : '', cx, cy + (tl ? tf.size * 0.2 : tf.size * 0.36), tf.font, gr.ink, { align: 'center', tracking: -0.03 });
        if (tl) tl.lines.forEach((ln, k) => R.text(g, ln, cx, cy + tf.size * 0.2 + 42 + k * 32, R.mono(tl.size, 600), gr.soft, { align: 'center', upper: true, tracking: 0.1 })); }
      ft.draw(g, t, gr);
    });
  };

  // ---------- gauge: progress toward a goal, a semicircle of LED ticks ----------
  S.gauge = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), acc = R.accent(s), mk = mark(acc, gr), T0 = s.t0;
    const ft = foot(g0, s), val = num(s.value), goal = num(s.goal), frac = isFinite(val) && goal > 0 ? val / goal : 0, N = cl(Math.round(s.ticks || 40), 12, 60);
    const vs = vstr(s, { value: s.value, display: s.display }), gs = s.goal != null ? vstr(s, { value: s.goal, display: s.goalDisplay }) : '';
    const cx = 1236, cy = Math.min(730, ft.top - 110), Ro = Math.min(420, cy - 150), Ri = Ro * 0.76, tw = Math.min(30, (Math.PI * Ro / N) * 0.56);
    const kick = s.kicker ? fitOne(g0, s, s.kicker, 600, 26, 24, 600, 'kicker', true) : null, hb = fitBlock(g0, s, s.headline, 800, 80, 56, 600, 4, 'headline');
    const cb = fitBlock(g0, s, s.context, 500, 38, 28, 600, 4, 'context');
    const blockH = (kick ? 48 : 0) + hb.lines.length * hb.size * 1.04 + (cb.lines.length ? 36 + cb.lines.length * cb.size * 1.3 : 0), ly0 = Math.max(150, (cy - Ro * 0.5) - blockH / 2);
    const vf = fitOne(g0, s, vs, 900, 170, 80, Ri * 1.7, 'value'), lab = fitBlock(g0, s, s.caption, 700, 36, 26, Ri * 1.9, 2, "caption");
    const tV = R.cue(s, s.valueCue, T0 + 0.9), lit = Math.round(cl(frac) * N), fill = 0.9 + lit * 0.02, over = frac >= 1;
    const tick = (k) => { const a = Math.PI + Math.PI * (k + 0.5) / N; return [Math.cos(a), Math.sin(a)]; };
    const colK = (k) => (s.colors === 'accent' ? mk : R.spec(0.04 + 0.92 * k / (N - 1)));
    api.addFn(L, T0, (g, t) => {
      if (kick) R.rise(g, t, T0 + 0.12, (g) => R.text(g, kick.text, X0, ly0 + 22, kick.font, R.textOn(acc, gr), { upper: true, tracking: 0.14 }), 16);
      const hy = ly0 + (kick ? 48 : 0); if (hb.lines.length) R.headline(g, t, s, hb.lines, X0, hy, hb.size, gr.ink, { at: R.cue(s, s.headlineCue, T0 + 0.3) });
      const cy0 = hy + hb.lines.length * hb.size * 1.04 + 36 + cb.size;
      cb.lines.forEach((ln, k) => R.rise(g, t, T0 + 0.7 + k * 0.06, (g) => R.text(g, ln, X0, cy0 + k * cb.size * 1.3, cb.font, gr.soft), 18));
      // ticks: dark slots first, then they light one by one up to the value
      const su = R.prog(t, T0 + 0.35, 0.5);
      for (let k = 0; k < N; k++) { const [dx, dy] = tick(k), on = k < lit, lu = on ? R.prog(t, tV + k * (fill / Math.max(1, lit)) * 0.9, 0.18) : 0;
        if (su * N < k * 0.6) continue;
        g.save(); g.lineCap = 'round'; g.lineWidth = tw;
        if (lu > 0) { g.strokeStyle = colK(k); g.globalAlpha = 0.25 * lu; g.lineWidth = tw * 2; g.beginPath(); g.moveTo(cx + dx * Ri, cy + dy * Ri); g.lineTo(cx + dx * Ro, cy + dy * Ro); g.stroke(); g.globalAlpha = 1; g.lineWidth = tw; }
        g.strokeStyle = lu > 0 ? R.mix(gr.dark ? '#1A3B5A' : '#DCE3EA', colK(k), lu) : gr.dark ? '#1A3B5A' : '#DCE3EA';
        g.beginPath(); g.moveTo(cx + dx * (Ri + tw / 2), cy + dy * (Ri + tw / 2)); g.lineTo(cx + dx * (Ro - tw / 2), cy + dy * (Ro - tw / 2)); g.stroke(); g.restore(); }
      // an inner trace that follows the value, its pad marking it
      const vu = E.p3o(R.prog(t, tV, fill)), ar = Ri - 30, ang = Math.PI + Math.PI * cl(frac) * vu, pts = [];
      g.save(); g.strokeStyle = gr.fieldLine; g.lineWidth = 3; g.globalAlpha *= su; g.beginPath(); g.arc(cx, cy, ar, Math.PI, TAU); g.stroke(); g.restore();
      if (vu > 0) { for (let k = 0; k <= 40; k++) { const a = Math.PI + (ang - Math.PI) * k / 40; pts.push([cx + Math.cos(a) * ar, cy + Math.sin(a) * ar]); }
        R.trace(g, pts, 1, { w: 5, color: mk, pad: 'ring', padR: 11 }); }
      R.pad(g, cx - ar, cy, 8, gr.dark ? 'rgba(255,255,255,0.6)' : 'rgba(2,44,76,0.5)', { fill: padFill(gr), width: 3 });
      // the scale ends: 0 and the goal
      R.rise(g, t, T0 + 0.6, (g) => { R.text(g, s.startLabel ?? '0', cx - (Ri + Ro) / 2, cy + 46, R.mono(24, 600), gr.soft, { align: 'center' });
        if (gs) { R.text(g, (s.goalLabel || 'Goal'), cx + (Ri + Ro) / 2, cy + 46, R.mono(24, 600), gr.soft, { align: 'center', upper: true, tracking: 0.12 }); R.text(g, gs, cx + (Ri + Ro) / 2, cy + 82, R.font(800, 30), gr.ink, { align: 'center' }); } }, 12);
      if (over) R.spark(g, cx + Ro + 10, cy - 10, t, tV + fill, colK(N - 1), { r: 30, n: 10 });
      // the number in the middle
      const nu = R.prog(t, tV, fill + 0.1);
      if (nu > 0) R.pop(g, t, tV, cx, cy - 60, (g) => R.text(g, countStr(vs, nu), cx, cy - 34, vf.font, gr.ink, { align: 'center', tracking: -0.03 }));
      lab.lines.forEach((ln, k) => R.rise(g, t, tV + 0.4 + k * 0.05, (g) => R.text(g, ln, cx, cy - 34 - vf.size * 0.74 - 30 - (lab.lines.length - 1 - k) * lab.size * 1.15, lab.font, gr.soft, { align: 'center' }), 14));
      ft.draw(g, t, gr);
    });
  };

  // ---------- ranking: a ranked list on a badge bus ----------
  S.ranking = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), acc = R.accent(s), mk = mark(acc, gr), T0 = s.t0;
    const items = capN(s, s.items, 8, 'ranked items'), n = Math.max(1, items.length), hd = head(g0, s), ft = foot(g0, s);
    const top = hd.bottom + 50, bot = ft.top - 16, rowH = Math.min(116, (bot - top) / n), br = cl(rowH * 0.3, 18, 32), bx = X0 + br + 6;
    const y0 = top + Math.max(0, (bot - top - rowH * n) / 2), nsz = cl(Math.round(rowH * 0.36), 26, 42), vsz = cl(Math.round(rowH * 0.42), 28, 48);
    const strs = items.map((it) => vstr(s, it)), vW = Math.max(...strs.map((v) => R.measure(g0, v, R.font(800, vsz))), 40), nx = bx + br + 34, barMax = X1 - vW - 50 - nx;
    const names = items.map((it) => fitOne(g0, s, it.name || it.label || '', 700, nsz, 24, barMax, 'name')), subs = items.map((it) => (it.sub ? fitOne(g0, s, it.sub, 500, 26, 24, barMax - names[0].size * 0, 'sub') : null));
    const vmax = s.max ?? Math.max(...items.map((it) => num(it.value)).filter(isFinite), 1e-9), bw = cl(rowH * 0.1, 6, 12), hasHi = items.some((it) => isHi(s, it));
    const order = s.order === 'top-down' ? items.map((_, i) => i) : items.map((_, i) => n - 1 - i), seqT = R.spread(s, order.map((i) => items[i]));
    const at = []; order.forEach((i, k) => { at[i] = seqT[k]; });
    const hiOf = (i, it) => (hasHi ? isHi(s, it) : i === 0);
    const bus = [[bx, y0 + rowH * 0.5], [bx, y0 + rowH * (n - 0.5)]], first = Math.min(...at);
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t, gr, acc);
      if (n > 1) R.trace(g, s.order === 'top-down' ? bus : [bus[1], bus[0]], E.p3o(R.prog(t, first - 0.3, 0.5)), { w: 4, color: gr.dark ? 'rgba(255,255,255,0.4)' : 'rgba(2,44,76,0.3)', pad: 'none' });
      items.forEach((it, i) => {
        const y = y0 + rowH * (i + 0.5), hi = hiOf(i, it), col = hi ? mk : gr.dark ? '#2C5378' : C.navy, a = at[i], u = R.prog(t, a, 0.4);
        if (u <= 0) return;
        g.save(); g.beginPath(); g.rect(0, y - rowH / 2 - 4, W, rowH + 8); g.clip();
        g.translate(0, (1 - E.p3o(u)) * rowH * (s.order === 'top-down' ? -0.8 : 0.8)); g.globalAlpha *= cl(u * 1.8);
        if (hi) { g.save(); g.globalAlpha *= 0.9; R.card(g, nx - 20, y - rowH / 2 + 6, X1 - nx + 40, rowH - 12, { r: 12, notch: 18, fill: gr.dark ? 'rgba(255,255,255,0.07)' : R.rgba(acc, 0.08) }); g.restore(); }
        const ny = subs[i] ? y - 2 : y + nsz * 0.16, by = subs[i] ? y + rowH * 0.3 : y + nsz * 0.16 + bw + 16;
        R.text(g, names[i].text, nx, ny, names[i].font, gr.ink);
        if (subs[i]) R.text(g, subs[i].text, nx + names[i].size * 0 + R.measure(g, names[i].text, names[i].font) + 18, ny, subs[i].font, gr.soft);
        const bu = E.p3o(R.prog(t, a + 0.15, 0.7)), len = barMax * cl(num(it.value) / vmax) * bu;
        if (len > 0) { g.save(); g.lineCap = 'round'; g.strokeStyle = hi ? mk : quiet(gr); g.lineWidth = bw; g.beginPath(); g.moveTo(nx, by); g.lineTo(nx + len, by); g.stroke(); g.restore();
          R.pad(g, nx + len, by, bw * 0.9, hi ? mk : gr.dark ? 'rgba(255,255,255,0.5)' : '#9FAEBD', { fill: padFill(gr), width: Math.max(3, bw * 0.45) }); }
        R.text(g, countStr(strs[i], R.prog(t, a + 0.15, 0.8)), X1, y + vsz * 0.36, R.font(800, vsz), hi ? R.textOn(acc, gr) : gr.ink, { align: 'right' });
        g.restore();
        R.pop(g, t, a, bx, y, (g) => R.badge(g, bx, y, br, it.rank ?? i + 1, col, { ink: hi ? inkOn(mk) : gr.dark ? C.white : C.white }), 0.34);
        if (hi) R.spark(g, bx, y, t, a + 0.2, mk, { r: br + 8, n: 10, len: 16 });
      });
      ft.draw(g, t, gr);
    });
  };

  // ---------- waffle: "x in N" as a 10×10 grid of pads or a row of people ----------
  const person = (g, x, y, sz, col) => { g.fillStyle = col; g.beginPath(); g.arc(x + sz / 2, y + sz * 0.24, sz * 0.19, 0, TAU); g.fill();
    R.rr(g, x + sz * 0.16, y + sz * 0.5, sz * 0.68, sz * 0.48, [sz * 0.3, sz * 0.3, sz * 0.05, sz * 0.05]); g.fill(); };
  S.waffle = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), acc = R.accent(s), mk = mark(acc, gr), T0 = s.t0, ft = foot(g0, s);
    const of = Math.max(1, num(s.of) || 100), val = Math.max(0, num(s.value) || 0), mode = s.mode || (of <= 20 ? 'people' : 'grid');
    const disp = s.display != null ? String(s.display) : `${fmtN(val, decOf(s.value))} in ${fmtN(of, 0)}`;
    let cells, litN, cols, cs, gap;
    const areaTop = 150, areaBot = ft.top - 20, areaH = areaBot - areaTop, gx = X0 + 16;
    if (mode === 'people') { cells = Math.min(20, Math.round(of)); if (of > 20) warn(s, `people mode shows at most 20 (of ${of})`); litN = Math.min(cells, Math.round(val)); cols = cells <= 5 ? cells : cells <= 10 ? 5 : 10;
      const rows = Math.ceil(cells / cols); cs = Math.min(cells <= 5 ? 180 : 120, ((cells <= 5 ? 760 : 640) - (cols - 1) * 16) / cols, (areaH - (rows - 1) * 24) / rows); gap = cs * 0.14; }
    else { cells = 100; litN = Math.round(cl(val / of) * 100); cols = 10; cs = Math.min(52, (Math.min(areaH, 640) - 9 * 10) / 10); gap = 10; }
    const rows = Math.ceil(cells / cols), gw = cols * cs + (cols - 1) * gap, gh = rows * cs + (rows - 1) * (mode === 'people' ? gap * 1.6 : gap), gy = areaTop + (areaH - gh) / 2;
    const cellXY = (k) => { const c = k % cols, r = Math.floor(k / cols); return [gx + c * (cs + gap), gy + r * (cs + (mode === 'people' ? gap * 1.6 : gap))]; };
    const rx = Math.max(gx + gw + 130, 860), rw = X1 - rx;
    const kick = s.kicker ? fitOne(g0, s, s.kicker, 600, 26, 24, rw, 'kicker', true) : null, hb = fitBlock(g0, s, s.headline, 800, 60, 44, rw, 2, 'headline');
    const df = fitOne(g0, s, disp, 900, 220, 100, rw, 'display'), lb = fitBlock(g0, s, s.caption, 700, 52, 38, rw, 3, "caption"), cb = fitBlock(g0, s, s.context, 500, 38, 28, rw, 3, 'context');
    const blockH = (kick ? 50 : 0) + (hb.lines.length ? hb.lines.length * hb.size * 1.05 + 30 : 0) + df.size * 0.76 + 40 + lb.lines.length * lb.size * 1.12 + (cb.lines.length ? 20 + cb.lines.length * cb.size * 1.3 : 0);
    const by0 = Math.max(150, (areaTop + areaBot) / 2 - blockH / 2), hy = by0 + (kick ? 50 : 0), dY = hy + (hb.lines.length ? hb.lines.length * hb.size * 1.05 + 30 : 0) + df.size * 0.76;
    const lY = dY + 40 + lb.size * 0.9, cY = lY + (lb.lines.length - 1) * lb.size * 1.12 + 20 + cb.size * 1.1;
    const tV = R.cue(s, s.valueCue, T0 + 0.8), stepC = Math.min(mode === 'people' ? 0.22 : 0.03, 1.4 / Math.max(1, litN)), litEnd = tV + stepC * litN + 0.2;
    const last = litN > 0 ? cellXY(litN - 1) : null, ppl = mode === 'people', busY = gy + gh + 34, tgt = [rx - 24, dY - df.size * 0.36];
    // grid: a wire from the grid's edge at the last lit row to the number; people: a bus under the first row, then on to the number
    const wire = !last ? null : ppl ? [[gx - 10, busY], ...R.route([gx + gw + 30, busY], tgt, 'h', 0.25)] : R.route([gx + gw + 10, last[1] + cs / 2], tgt, 'h', 0.5);
    const unlit = gr.dark ? 'rgba(255,255,255,0.12)' : '#E3E9EF';
    api.addFn(L, T0, (g, t) => {
      const su = R.prog(t, T0 + 0.25, 0.5);
      for (let k = 0; k < cells; k++) {
        const [x, y] = cellXY(k), on = k < litN, lu = on ? E.p3o(R.prog(t, tV + k * stepC, 0.22)) : 0, appear = cl(su * 1.6 - (k / cells) * 0.6);
        if (appear <= 0) continue;
        g.save(); g.globalAlpha *= cl(appear * 1.5);
        const col = lu > 0 ? R.mix(gr.dark ? '#24476A' : '#E3E9EF', mk, lu) : unlit;
        if (mode === 'people') {  person(g, x, y, cs, col); }
        else { R.rr(g, x, y, cs, cs, cs * 0.22); g.fillStyle = col; g.fill(); if (!on) { g.strokeStyle = gr.fieldLine; g.lineWidth = 1.5; g.stroke(); }
          if (lu > 0) { g.beginPath(); g.arc(x + cs / 2, y + cs / 2, cs * 0.16, 0, TAU); g.fillStyle = padFill(gr); g.globalAlpha *= lu; g.fill(); } }
        g.restore();
      }
      if (last) { R.spark(g, last[0] + cs / 2, last[1] + cs / 2, t, litEnd - 0.15, mk, { r: cs * 0.7, n: 9, len: 18 });
        const wu = E.p3o(R.prog(t, litEnd, 0.45)); R.trace(g, wire, wu, { w: 4, color: mk, start: 'ring', pad: 'ring', padR: 9 });
        if (wu >= 1) R.pulse(g, wire, pulseLoop(t, litEnd + 0.5, 2.6), { color: gr.dark ? '#FFFFFF' : R.mix(mk, '#FFFFFF', 0.5), w: 5, len: 70 }); }
      if (ppl) { const bu = E.p3o(R.prog(t, T0 + 0.35, 0.5)); for (let k = 0; k < Math.min(cells, cols); k++) { const [x] = cellXY(k), on = k < litN && R.prog(t, tV + k * stepC, 0.22) > 0;
          if (bu * gw > x - gx) { g.save(); g.fillStyle = gr.fieldLine; g.fillRect(x + cs / 2 - 1.5, gy + gh + 6, 3, 28); g.restore(); R.pad(g, x + cs / 2, busY, 8, on ? mk : gr.dark ? 'rgba(255,255,255,0.4)' : '#AEBBC8', { fill: on ? mk : padFill(gr), width: 3 }); } } }
      if (kick) R.rise(g, t, T0 + 0.12, (g) => R.text(g, kick.text, rx, by0 + 22, kick.font, R.textOn(acc, gr), { upper: true, tracking: 0.14 }), 16);
      if (hb.lines.length) R.headline(g, t, s, hb.lines, rx, hy, hb.size, gr.ink, { at: R.cue(s, s.headlineCue, T0 + 0.3) });
      const du = R.prog(t, tV, Math.max(0.6, litEnd - tV));
      if (du > 0) R.rise(g, t, tV, (g) => R.text(g, countStr(df.text, du), rx, dY, df.font, R.textOn(acc, gr) === acc && !gr.dark ? R.textOn(acc, gr) : R.textOn(acc, gr), { tracking: -0.03 }), 30);
      const tL = R.cue(s, s.captionCue, tV + 0.4);
      lb.lines.forEach((ln, k) => R.rise(g, t, tL + k * 0.06, (g) => R.text(g, ln, rx, lY + k * lb.size * 1.12, lb.font, gr.ink, { tracking: -0.01 }), 20));
      cb.lines.forEach((ln, k) => R.rise(g, t, tL + 0.2 + k * 0.06, (g) => R.text(g, ln, rx, cY + k * cb.size * 1.3, cb.font, gr.soft), 18));
      ft.draw(g, t, gr);
    });
  };

  // ---------- before-after: two states with a trace arrow and the change in a badge ----------
  S['before-after'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), acc = R.accent(s), mk = mark(acc, gr), T0 = s.t0;
    const hd = head(g0, s), ft = foot(g0, s), B = s.before || {}, A = s.after || {};
    const top = hd.bottom + 56, ch = Math.min(500, ft.top - 40 - top), cw = 620, lx = X0, rx = X1 - cw, cy = top + ch / 2;
    const card = (it, what) => ({ title: it.title ? fitOne(g0, s, it.title, 600, 26, 24, cw - 140, what + ' title', true) : null, val: vstr(s, it),
      vf: fitOne(g0, s, vstr(s, it), 900, 170, 72, cw - 96, what + ' value'), line: fitBlock(g0, s, it.line, 500, 36, 28, cw - 96, 3, what + ' line') });
    const cb = card(B, 'before'), ca = card(A, 'after'), times = R.spread(s, [B, A]);
    const tB = times[0], tA = Math.max(times[1], tB + 0.6), tC = R.cue(s, s.changeCue, tA + 0.5);
    const chg = s.change ? fitOne(g0, s, s.change, 800, 52, 32, 300, 'change') : null;
    const ax0 = lx + cw + 18, ax1 = rx - 18, bus = [-26, 0, 26].map((o) => [[ax0, cy + o], [ax1 - 34, cy + o]]);
    const drawCard = (g, t, x, c, it, at, after) => {
      R.rise(g, t, at, (g) => {
        R.card(g, x, top, cw, ch, { r: 18, notch: 30, fill: after ? (gr.dark ? 'rgba(255,255,255,0.08)' : R.rgba(acc, 0.07)) : gr.field, stroke: after ? mk : gr.fieldLine, width: after ? 4 : 2 });
        const body = (c.title ? 52 : 0) + c.vf.size * 0.76 + (c.line.lines.length ? 30 + c.line.lines.length * c.line.size * 1.3 : 0);
        let y = top + Math.max(40, (ch - body) / 2) + 20;
        if (c.title) R.text(g, c.title.text, x + 48, y, c.title.font, after ? R.textOn(acc, gr) : gr.soft, { upper: true, tracking: 0.14 });
        if (it.icon) R.icon(g, it.icon, x + cw - 98, top + 34, 52, after ? R.textOn(acc, gr) : gr.soft);
        y += (c.title ? 32 : -20) + c.vf.size * 0.76;
        R.text(g, countStr(c.vf.text, R.prog(t, at + 0.1, 0.8)), x + 48, y, c.vf.font, after ? gr.ink : gr.soft, { tracking: -0.03 });
        c.line.lines.forEach((ln, k) => R.text(g, ln, x + 48, y + 30 + c.line.size * (1 + k * 1.3), c.line.font, after ? gr.ink : gr.soft));
      }, 34);
    };
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t, gr, acc);
      drawCard(g, t, lx, cb, B, tB, false);
      // three traces race from the before card to the after card, the middle one ends in an arrowhead
      bus.forEach((P, k) => { const u = E.p3o(R.prog(t, tA - 0.45 + k * 0.05, 0.5)); R.trace(g, P, u, { w: k === 1 ? 8 : 3, color: k === 1 ? mk : R.rgba(mk, 0.55), start: 'ring', pad: k === 1 ? 'none' : 'ring', padR: 7 });
        if (u >= 1) R.pulse(g, P, pulseLoop(t, tA + 0.2, 2.2, k * 0.25), { color: gr.dark ? '#FFFFFF' : R.mix(mk, '#FFFFFF', 0.55), w: k === 1 ? 6 : 3, len: 70 }); });
      const hu = E.p3o(R.prog(t, tA - 0.05, 0.2)); if (hu > 0) { g.save(); g.globalAlpha *= hu; g.fillStyle = mk; g.beginPath(); g.moveTo(ax1, cy); g.lineTo(ax1 - 38, cy - 26); g.lineTo(ax1 - 38, cy + 26); g.closePath(); g.fill(); g.restore(); }
      drawCard(g, t, rx, ca, A, tA, true);
      if (chg) { const bw = R.measure(g, chg.text, chg.font) + 56, bh = chg.size + 40, bx = (ax0 + ax1) / 2 - bw / 2, byy = cy - 26 - 30 - bh;
        R.pop(g, t, tC, bx + bw / 2, byy + bh / 2, (g) => { R.rr(g, bx, byy, bw, bh, bh / 2); g.fillStyle = mk; g.fill(); R.text(g, chg.text, bx + bw / 2, byy + bh / 2 + chg.size * 0.36, chg.font, inkOn(mk), { align: 'center' }); });
        R.spark(g, bx + bw / 2, byy + bh / 2, t, tC + 0.15, mk, { r: bw / 2 + 6, n: 12, len: 20 }); }
      ft.draw(g, t, gr);
    });
  };

  K.addScenes(S);
})();
