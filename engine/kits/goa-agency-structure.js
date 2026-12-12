/* goa-agency-structure: structures, systems and relationships for the Agency 2026 kit (runtime in goa-agency.js, window.GOA_AGENCY.R).
 * Types: architecture (layered stack), hub (a chip and its satellites), network (relationship graph), tree (hierarchy), matrix (2x2),
 * venn (2 or 3 sets), flow (sources -> system -> outcomes), map (Alberta with places and routes), layers (exploded isometric sheets),
 * screen (a laptop or phone showing a screenshot, with numbered callouts), roundtable (a person with the ministries round them).
 * Shared fields: kicker, headline, headlineCue, highlight (headline words in the accent). Every element the narration names takes a "cue"
 * (exact phrase, "word#2", or seconds from scene start); uncued items spread across the narration.
 * Connections are circuit traces with ring pads and travelling pulses; nodes are flat tiles, cards and circles (no microchips, no bursts). Layout is computed once per scene; draw callbacks read t only.
 */
(function () {
  const K = window.GOA_AGENCY; if (!K || !K.R) return;
  const R = K.R, C = R.C, E = R.E, W = 1920, cl = R.cl, lerp = R.lerp;
  const X0 = 144, X1 = 1776, YB = 950;

  // ---------- helpers ----------
  const warn = (s, msg) => { try { const k = (s.id || s.type) + ': ' + msg, w = window.__kitWarnings || (window.__kitWarnings = []); if (!w.includes(k)) w.push(k); } catch (e) { /* no window */ } };
  const str = (x) => (x == null ? '' : String(x));
  const obj = (x, key = 'label') => (x == null ? {} : typeof x === 'object' ? x : { [key]: String(x) });
  const cap = (s, arr, max, what) => { const a = (Array.isArray(arr) ? arr : []).filter((x) => x != null); if (a.length > max) { warn(s, `${a.length} ${what}, showing ${max}`); return a.slice(0, max); } return a; };
  const solid = (gr) => (gr.dark ? (gr.name === 'navy' ? '#0B3A60' : '#0A2A47') : '#FFFFFF');
  const lum = (c) => { const m = R.mix(c, c, 0).match(/\d+/g).map(Number); return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255; };
  const inkOn = (c) => (lum(c) > 0.6 ? C.navy : C.white);
  const tint = (c, gr, a = 0.1) => (gr.dark ? R.rgba(c, a * 1.6) : R.mix(c, '#FFFFFF', 1 - a));
  const pulseCol = (c, gr) => (gr.dark ? '#FFFFFF' : R.mix(c, '#FFFFFF', 0.45));
  const loop = (t, at, period, phase = 0) => (t < at ? -1 : (((t - at) / period + phase) % 1 + 1) % 1);
  const rev = (P) => P.slice().reverse();
  // fit text: shrink, wrap, then ellipsize the last line with a warning
  function fit(g, s, text, weight, hi, lo, maxW, maxLines, what, tr = 0) {
    text = str(text); const lh = 1.18;
    if (!text) return { size: hi, lines: [], font: R.font(weight, hi), lh: hi * lh };
    const size = R.fitSize(g, text, weight, hi, lo, maxW, maxLines, tr), font = R.font(weight, size);
    let lines = R.wrap(g, text, font, maxW, tr);
    if (lines.length > maxLines) { warn(s, `${what} "${text.slice(0, 40)}" cut to ${maxLines} line(s)`); const keep = lines.slice(0, maxLines); keep[maxLines - 1] = R.ellipsize(g, lines.slice(maxLines - 1).join(' '), font, maxW); lines = keep; }
    lines = lines.map((ln) => (R.measure(g, ln, font, tr) > maxW + 1 ? (warn(s, `${what} "${ln.slice(0, 30)}" too wide, cut`), R.ellipsize(g, ln, font, maxW)) : ln));
    return { size, lines, font, lh: size * lh };
  }
  const drawLines = (g, F, x, y, color, o = {}) => F.lines.forEach((ln, k) => R.text(g, ln, x, y + k * F.lh, F.font, color, o));
  // headline block (kicker + kinetic headline + optional support line); returns its bottom and a draw function
  function header(g0, s, gr, o = {}) {
    const x = o.x ?? X0, y = o.y ?? 160, maxW = o.maxW ?? 1500, kick = str(s.kicker), head = str(s.headline || s.title);
    const hf = head ? fit(g0, s, head, 800, o.hi ?? 88, o.lo ?? 60, maxW, o.lines ?? 2, 'headline', -0.025) : null;
    const top = kick ? y + 40 : y, size = hf ? hf.size : 0, hb = hf ? top + hf.lines.length * size * 1.04 : (kick ? y + 24 : y - 30);
    const sup = o.support && s.support ? fit(g0, s, s.support, 500, 38, 30, maxW, o.supLines ?? 3, 'support') : null;
    const bottom = sup ? hb + 26 + sup.lines.length * sup.lh : hb, acc = R.accent(s), T0 = s.t0, tH = R.cue(s, s.headlineCue, T0 + 0.3);
    return { bottom, tH, draw(g, t) {
      if (kick) R.rise(g, t, T0 + 0.12, (g) => R.text(g, kick, x, y + 20, R.mono(26, 600), R.textOn(acc, gr), { upper: true, tracking: 0.14 }), 16);
      if (hf) R.headline(g, t, s, hf.lines, x, top, size, gr.ink, { at: tH });
      if (sup) sup.lines.forEach((ln, k) => R.rise(g, t, tH + 0.4 + k * 0.06, (g) => R.text(g, ln, x, hb + 26 + sup.size * 0.9 + k * sup.lh, sup.font, gr.soft), 20));
    } };
  }
  // a component chip: rounded body with short pins on top and bottom, optional icon, one line of text (pre-fitted)
  function part(g, x, y, w, h, label, icon, col, gr, o = {}) {
    const pins = o.pins ?? 0;
    g.save(); g.lineCap = 'butt'; g.strokeStyle = col; g.lineWidth = 2.5;
    for (let i = 1; i <= pins; i++) { const px = x + (w * i) / (pins + 1); g.beginPath(); g.moveTo(px, y); g.lineTo(px, y - 8); g.moveTo(px, y + h); g.lineTo(px, y + h + 8); g.stroke(); }
    R.rr(g, x, y, w, h, o.r ?? 10); g.fillStyle = o.fill || solid(gr); g.fill(); g.lineWidth = o.lw || 2.5; g.stroke();
    let tx = x + 16; const sz = o.size || 26;
    if (icon) { const is = Math.min(32, h - 18); R.icon(g, icon, tx, y + (h - is) / 2, is, o.iconColor || R.textOn(col, gr)); tx += is + 10; }
    if (label) R.text(g, label, o.center && !icon ? x + w / 2 : tx, y + h / 2 + sz * 0.36, R.font(o.weight || 600, sz), o.ink || gr.ink, { align: o.center && !icon ? 'center' : 'left' });
    g.restore();
  }
  // a small label plate (edge / route labels)
  function plate(g, txt, x, y, gr, col, o = {}) {
    const f = R.mono(o.size || 24, 600), w = R.measure(g, txt, f, 0.1, true) + 22, h = (o.size || 24) * 1.5;
    g.save(); R.rr(g, x - w / 2, y - h / 2, w, h, 6); g.fillStyle = gr.dark ? R.rgba('#041B30', 0.92) : R.rgba('#FFFFFF', 0.95); g.fill(); g.strokeStyle = R.rgba(col, 0.7); g.lineWidth = 1.5; g.stroke();
    R.text(g, txt, x, y + (o.size || 24) * 0.36, f, R.textOn(col, gr), { align: 'center', upper: true, tracking: 0.1 }); g.restore();
  }
  // orthogonal route with 45° chamfered corners: a -> down to my -> across -> down to b
  function orth(a, b, my, c = 18) {
    const dx = b[0] - a[0]; if (Math.abs(dx) < 2) return [a, b];
    const sg = Math.sign(dx), cc = Math.min(c, Math.abs(dx) / 2, Math.abs(my - a[1]), Math.abs(b[1] - my));
    return [a, [a[0], my - cc], [a[0] + sg * cc, my], [b[0] - sg * cc, my], [b[0], my + cc], b];
  }
  const items = (s, arr) => arr.map((x) => obj(x));

  const S = {};

  // ---------- architecture: a layered stack that builds from the bottom up ----------
  S.architecture = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), T0 = s.t0;
    const hd = header(g0, s, gr, { lines: 2, hi: 84 });
    const layers = items(s, cap(s, s.layers, 6, 'layers')), n = layers.length;
    const top = hd.bottom + 44, gap = n > 4 ? 34 : 44, lh = Math.min(150, (YB - top - gap * (n - 1)) / Math.max(1, n));
    const labW = 400, zx0 = X0 + labW + 24, zx1 = X1 - 34;
    const times = R.spread(s, [...layers].reverse()).reverse().map((x) => Math.max(x, T0 + 0.5));
    const LY = layers.map((l, i) => {
      const y = top + i * (lh + gap), col = R.series(i, n, s), icon = l.icon, lx = X0 + 40 + (icon ? 56 : 0);
      const lf = fit(g0, s, l.label, 800, 38, 26, X0 + labW - lx, 1, 'layer label'), sf = l.sub ? fit(g0, s, l.sub, 500, 26, 24, X0 + labW - lx, lh > 120 ? 2 : 1, 'layer sub') : null;
      const comps = items(s, cap(s, l.components, 5, `components in "${str(l.label)}"`)), m = comps.length;
      const cw = Math.min(330, (zx1 - zx0 - (m - 1) * 22) / Math.max(1, m)), ch = Math.min(70, lh - 44);
      const cs = comps.map((c, j) => { const avail = cw - 32 - (c.icon ? 42 : 0), sz = R.fitSize(g0, str(c.label), 600, 28, 24, avail, 1); const f = R.font(600, sz); let lab = str(c.label);
        if (R.measure(g0, lab, f) > avail) { warn(s, `component "${lab}" cut`); lab = R.ellipsize(g0, lab, f, avail); } return { x: zx0 + j * (cw + 22), lab, sz, icon: c.icon }; });
      return { ...l, y, col, icon, lx, lf, sf, cs, cw, ch };
    });
    // vertical traces in the gap above each layer (signals between layers)
    const dir = s.direction || 'up', vias = [];
    for (let i = 0; i < n - 1; i++) { const yA = LY[i].y + lh, yB = LY[i + 1].y; const xs = [zx0 + 70 + (i % 2) * 110, (zx0 + zx1) / 2 - 40 + (i % 2) * 90, zx1 - 90 - (i % 2) * 60];
      xs.forEach((x, k) => { const P = [[x, yB - 2], [x, yA + 2]]; vias.push({ P, at: times[i] + 0.12 + k * 0.05, col: R.mix(LY[i].col, LY[i + 1].col, 0.5), down: dir === 'down' || (dir === 'both' && k % 2 === 1), ph: k * 0.31 + i * 0.17 }); }); }
    const fi = s.focus != null ? LY.findIndex((l) => str(l.label).toLowerCase() === str(s.focus).toLowerCase()) : -1;
    const tF = fi >= 0 ? R.cue(s, s.focusCue, Math.max(...times) + 0.7) : Infinity;
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      for (const v of vias) { const f = E.p3o(R.prog(t, v.at, 0.3)); R.trace(g, v.P, f, { w: 3, color: v.col, padR: 6, start: f > 0 ? 'ring' : 'none' });
        if (f >= 1) R.pulse(g, v.down ? rev(v.P) : v.P, loop(t, v.at + 0.3, 1.3, v.ph), { color: pulseCol(v.col, gr), w: 4, len: 28 }); }
      const fu = E.p3o(R.prog(t, tF, 0.4));
      LY.forEach((l, i) => {
        g.save(); if (fi >= 0 && i !== fi) g.globalAlpha *= 1 - 0.4 * fu;
        R.rise(g, t, times[i], (g) => {
          R.card(g, X0, l.y, X1 - X0, lh, { fill: tint(l.col, gr, 0.1), stroke: l.col, width: i === fi ? 2.5 + 2 * fu : 2.5, r: 16, notch: 22 });
          if (i === fi && fu > 0) { g.save(); g.globalAlpha *= 0.25 * fu; R.card(g, X0 - 6, l.y - 6, X1 - X0 + 12, lh + 12, { stroke: l.col, width: 8, r: 20, notch: 26 }); g.restore(); }
          g.fillStyle = l.col; g.fillRect(X0 + 18, l.y + 16, 8, lh - 32);
          if (l.icon) R.icon(g, l.icon, X0 + 44, l.y + lh / 2 - 22, 44, R.textOn(l.col, gr));
          const bh = l.lf.size * 0.8 + (l.sf ? 12 + l.sf.lines.length * l.sf.lh * 0.9 : 0), by = l.y + lh / 2 - bh / 2 + l.lf.size * 0.8;
          drawLines(g, l.lf, l.lx, by, gr.ink, { tracking: -0.01 });
          if (l.sf) drawLines(g, l.sf, l.lx, by + 12 + l.sf.size * 0.95, gr.soft);
        }, 46, 0.4);
        l.cs.forEach((c, j) => R.pop(g, t, times[i] + 0.14 + j * 0.07, c.x + l.cw / 2, l.y + lh / 2, (g) => part(g, c.x, l.y + (lh - l.ch) / 2, l.cw, l.ch, c.lab, c.icon, l.col, gr, { size: c.sz })));
        g.restore();
      });
    });
  };

  // ---------- hub: a central chip with satellites wired to it ----------
  S.hub = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), T0 = s.t0;
    const hd = header(g0, s, gr, { lines: 1, hi: 84 });
    const cen = obj(s.center || s.centre), sats = items(s, cap(s, s.satellites, 8, 'satellites')), n = sats.length, nl = Math.ceil(n / 2);
    const top = hd.bottom + 46, bot = YB - 10, mid = (top + bot) / 2, cx = 960;
    const cf = fit(g0, s, cen.label, 800, 40, 28, 520, 2, 'centre label'), csf = cen.sub ? fit(g0, s, cen.sub, 500, 26, 24, 520, 1, 'centre sub') : null;
    const lblH = (cf.lines.length ? cf.lines.length * cf.lh : 0) + (csf ? csf.lh : 0);
    const S0 = Math.max(150, Math.min(240, bot - top - lblH - 70)), chipX = cx - S0 / 2, chipY = mid - (S0 + lblH + 30) / 2 + 10, ccy = chipY + S0 / 2;
    const col0 = s.accent ? R.accent(s) : (gr.dark ? '#6FB8F0' : C.navy), tileFill = s.accent ? R.accent(s) : (gr.dark ? '#123F66' : C.navy), tC = R.cue(s, cen.cue, T0 + 0.45), cw = 440;
    const sides = [sats.slice(0, nl), sats.slice(nl)];
    const kmax = Math.max(1, nl), chH = Math.min(124, (bot - top - (kmax - 1) * 26) / kmax);
    const times = R.spread(s, sats).map((x) => Math.max(x, tC + 0.35)), dir = s.direction || 'in';
    const SAT = [];
    sides.forEach((list, side) => {
      const k = list.length, tot = k * chH + (k - 1) * 26, y0 = mid - tot / 2;
      list.forEach((it, j) => {
        const idx = side === 0 ? j : nl + j, x = side === 0 ? X0 : X1 - cw, y = y0 + j * (chH + 26), col = R.series(idx, n, s);
        const tx = x + 100, lf = fit(g0, s, it.label, 700, 32, 24, cw - 124, it.note ? 1 : 2, 'satellite label'), nf = it.note ? fit(g0, s, it.note, 500, 26, 24, cw - 124, 1, 'satellite note') : null;
        const py = chipY + (S0 * (j + 1)) / (k + 1), pinX = side === 0 ? chipX - 4 : chipX + S0 + 4;
        const a = [side === 0 ? x + cw : x, y + chH / 2], P = R.route(a, [pinX, py], 'h', 0.55);
        const inward = dir === 'in' || (dir === 'both' && idx % 2 === 0);
        SAT.push({ ...it, x, y, col, tx, lf, nf, P, inward, at: times[idx], idx });
      });
    });
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      for (const q of SAT) {
        const f = E.p3o(R.prog(t, q.at + 0.12, 0.42));
        R.trace(g, q.inward ? q.P : rev(q.P), f, { w: 4, colors: q.inward ? [q.col, col0] : [col0, q.col], padR: 8, start: 'ring' });
        if (f >= 1) R.pulse(g, q.inward ? q.P : rev(q.P), loop(t, q.at + 0.6, 1.7, q.idx * 0.23), { color: pulseCol(q.col, gr), w: 5, len: 70 });
      }
      R.pop(g, t, tC, cx, ccy, (g) => { R.rr(g, chipX, chipY, S0, S0, S0 * 0.16); g.fillStyle = tileFill; g.fill(); if (gr.dark) { g.lineWidth = 2; g.strokeStyle = R.rgba('#FFFFFF', 0.3); g.stroke(); }
        R.rr(g, chipX + 14, chipY + 14, S0 - 28, S0 - 28, S0 * 0.11); g.lineWidth = 1.5; g.strokeStyle = R.rgba(inkOn(tileFill), 0.22); g.stroke();
        if (cen.icon) R.icon(g, cen.icon, cx - S0 * 0.2, ccy - S0 * 0.2, S0 * 0.4, inkOn(tileFill)); });
      const ly = chipY + S0 + 26 + cf.size * 0.8;
      R.rise(g, t, tC + 0.3, (g) => { drawLines(g, cf, cx, ly, gr.ink, { align: 'center', tracking: -0.01 }); if (csf) drawLines(g, csf, cx, ly + cf.lines.length * cf.lh - 4, gr.soft, { align: 'center' }); }, 20);
      for (const q of SAT) R.pop(g, t, q.at, q.x + cw / 2, q.y + chH / 2, (g) => {
        R.card(g, q.x, q.y, cw, chH, { fill: solid(gr), stroke: q.col, width: 2.5, r: 16, notch: 20 });
        g.beginPath(); g.arc(q.x + 52, q.y + chH / 2, 32, 0, Math.PI * 2); g.fillStyle = q.col; g.fill();
        if (q.icon) R.icon(g, q.icon, q.x + 32, q.y + chH / 2 - 20, 40, inkOn(q.col)); else R.text(g, String(q.idx + 1), q.x + 52, q.y + chH / 2 + 11, R.font(800, 30), inkOn(q.col), { align: 'center' });
        const bh = q.lf.lines.length * q.lf.lh - (q.lf.lh - q.lf.size) + (q.nf ? 8 + q.nf.size : 0), by = q.y + chH / 2 - bh / 2 + q.lf.size * 0.8;
        drawLines(g, q.lf, q.tx, by, gr.ink); if (q.nf) drawLines(g, q.nf, q.tx, by + (q.lf.lines.length - 1) * q.lf.lh + 8 + q.nf.size, gr.soft);
      });
    });
  };

  // ---------- roundtable: a person in the middle, the ministries round them (3 to 8 seats in two columns, as hub lays them out) ----------
  // Each seat: a small mono label (the ministry) over a bold line (what it brings), optional icon; shaded seats take a tint of the accent.
  // Every seat is wired to the person by a routed trace on its cue, and signals run toward the person.
  const assetOf = (api, id) => { if (!id) return null; const a = ((api.TL || {}).assets || {})[id]; const im = a && a.src ? api.img(a.src) : null; return im && (im.naturalWidth || im.width) ? im : null; };
  S.roundtable = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), T0 = s.t0, acc = R.accent(s);
    const hd = header(g0, s, gr, { lines: 1, hi: 76, lo: 56 });
    const P0 = obj(s.person, 'name'), seats = items(s, cap(s, s.seats, 8, 'seats')), n = seats.length, nl = Math.ceil(n / 2);
    if (n < 3) warn(s, `${n} seat(s): a roundtable reads best with 3 to 8`);
    const top = hd.bottom + 40, bot = (s.legend ? YB - 46 : YB - 10), mid = (top + bot) / 2, cx = 960, cw = 560;
    // the person: a round portrait (initials when absent), name, up to two tags, the goal pill
    const tags = cap(s, P0.tags, 2, 'person tags').map(str), nf = fit(g0, s, P0.name || '', 800, 40, 30, 400, 1, 'person name');
    const tf = tags.map((x, i) => fit(g0, s, x, 600, 24, 20, 400, 1, 'person tag ' + (i + 1)));
    const gf = P0.goal ? fit(g0, s, P0.goal, 700, 26, 20, 360, 2, 'person goal') : null, gH = gf ? gf.lines.length * gf.lh + 26 : 0;
    const pr = Math.max(70, Math.min(108, (bot - top - 60 - nf.lh - tf.length * 30 - gH) / 2.2)), blockH = 2 * pr + 22 + nf.lh + tf.length * 30 + (gf ? 18 + gH : 0);
    const pcy = mid - blockH / 2 + pr, ny = pcy + pr + 22 + nf.size * 0.82;
    const ini = str(P0.name).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
    const tP = R.cue(s, P0.cue, T0 + 0.45);
    // the seats
    // seat type steps down together (three sizes) until both columns fit the diagram's height; past that, a warning
    const gap = 16, room = bot - top, STEPS = [[20, 28, 20, 16], [18, 25, 16, 13], [17, 22, 12, 10]];
    let SD = [], sides = [], fitH = () => 0;
    for (const [lz, tz, pt, pb] of STEPS) {
      SD = seats.map((it, i) => { const w = cw - (it.icon ? 116 : 56), lf = fit(g0, s, str(it.label).toUpperCase(), 600, lz, Math.min(lz, 16), w, 2, 'seat ' + (i + 1) + ' label', 0.08), tx = fit(g0, s, it.text, 700, tz, Math.min(tz, 20), w, 2, 'seat ' + (i + 1) + ' text');
        return { ...it, i, lf, tx, pt, h: pt + lf.lines.length * lf.lh + 6 + tx.lines.length * tx.lh + pb }; });
      sides = [SD.slice(0, nl), SD.slice(nl)]; fitH = (list) => list.reduce((x, q) => x + q.h, 0) + Math.max(0, list.length - 1) * gap;
      if (Math.max(fitH(sides[0]), fitH(sides[1])) <= room) break;
    }
    if (Math.max(fitH(sides[0]), fitH(sides[1])) > room) warn(s, 'seats taller than the diagram: shorten their labels or lines');
    const times = R.spread(s, seats).map((x) => Math.max(x, tP + 0.35));
    sides.forEach((list, side) => {
      const tot = fitH(list); let y = Math.max(top, mid - tot / 2);
      list.forEach((q, j) => {
        q.x = side === 0 ? X0 : X1 - cw; q.y = y; y += q.h + gap; q.col = q.shaded ? acc : (gr.dark ? R.rgba('#FFFFFF', 0.4) : R.mix(acc, C.navy, 0.35)); q.at = times[q.i];
        // wires meet the upper half of the portrait's ring, so none crosses the name, tags or goal under it
        const a = [side === 0 ? q.x + cw : q.x, q.y + q.h / 2], k = list.length, ang = Math.PI * (0.2 + 0.42 * (j + 1) / (k + 1));
        const b = [side === 0 ? cx - pr * Math.sin(ang) - 4 : cx + pr * Math.sin(ang) + 4, pcy - pr * Math.cos(ang)];
        q.P = R.route(a, b, 'h', 0.5); q.L = R.plen(q.P); q.side = side;
      });
    });
    const legF = s.legend ? fit(g0, s, s.legend, 500, 22, 18, (X1 - X0 - 2 * cw) - 90, 2, 'legend') : null, tLeg = Math.max(...SD.map((q) => q.at), tP) + 0.5;
    const portrait = () => assetOf(api, P0.portrait);
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      for (const q of SD) {   // traces first, so the cards and the person sit on top of them
        const f = E.p3o(R.prog(t, q.at + 0.12, 0.42)), col = q.shaded ? acc : (gr.dark ? '#6FB8F0' : R.mix(acc, C.navy, 0.25));
        R.trace(g, q.P, f, { L: q.L, w: 4, colors: [col, acc], padR: 8, start: 'ring' });
        if (f >= 1) R.pulse(g, q.P, loop(t, q.at + 0.6, 1.8, q.i * 0.23), { L: q.L, color: pulseCol(acc, gr), w: 5, len: 64 });
      }
      R.pop(g, t, tP, cx, pcy, (g) => {
        g.beginPath(); g.arc(cx, pcy, pr + 10, 0, Math.PI * 2); g.fillStyle = tint(acc, gr, 0.16); g.fill(); g.lineWidth = 4; g.strokeStyle = acc; g.stroke();
        const im = portrait();
        if (im) { const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.max(2 * pr / iw, 2 * pr / ih), dw = iw * k, dh = ih * k;
          g.save(); g.beginPath(); g.arc(cx, pcy, pr, 0, Math.PI * 2); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(im, cx - dw / 2, pcy - pr - (dh - 2 * pr) * 0.2, dw, dh); g.restore(); }
        else { g.beginPath(); g.arc(cx, pcy, pr, 0, Math.PI * 2); g.fillStyle = acc; g.fill(); R.text(g, ini || '?', cx, pcy + pr * 0.28, R.font(800, pr * 0.78), inkOn(acc), { align: 'center' }); }
      });
      R.rise(g, t, tP + 0.25, (g) => {
        drawLines(g, nf, cx, ny, gr.ink, { align: 'center', tracking: -0.015 });
        tf.forEach((f, k) => drawLines(g, f, cx, ny + nf.lh * 0.25 + 24 + k * 30, gr.soft, { align: 'center' }));
        if (gf) { const gy = ny + nf.lh * 0.25 + tf.length * 30 + 22, w = Math.max(...gf.lines.map((ln) => R.measure(g0, ln, gf.font))) + 48, h = gf.lines.length * gf.lh + 18;
          R.rr(g, cx - w / 2, gy, w, h, h / 2 > 30 ? 22 : h / 2); g.fillStyle = acc; g.fill();
          drawLines(g, gf, cx, gy + 9 + gf.size * 0.9, inkOn(acc), { align: 'center' }); }
      }, 18);
      for (const q of SD) R.pop(g, t, q.at, q.x + cw / 2, q.y + q.h / 2, (g) => {
        const fill = q.shaded ? tint(acc, gr, gr.dark ? 0.16 : 0.14) : solid(gr);
        R.card(g, q.x, q.y, cw, q.h, { fill, stroke: q.shaded ? acc : (gr.dark ? R.rgba('#FFFFFF', 0.28) : R.rgba(C.navy, 0.22)), width: 2.5, r: 16, notch: 20 });
        let tx = q.x + 28;
        if (q.icon) { g.beginPath(); g.arc(q.x + 52, q.y + q.h / 2, 26, 0, Math.PI * 2); g.fillStyle = q.shaded ? acc : tint(acc, gr, 0.22); g.fill();
          R.icon(g, q.icon, q.x + 36, q.y + q.h / 2 - 16, 32, q.shaded ? inkOn(acc) : R.textOn(acc, gr)); tx = q.x + 92; }
        const ly = q.y + q.pt + q.lf.size * 0.82; drawLines(g, q.lf, tx, ly, R.textOn(acc, gr), { tracking: 0.08 });
        drawLines(g, q.tx, tx, q.y + q.pt + q.lf.lines.length * q.lf.lh + 6 + q.tx.size * 0.86, gr.ink, { tracking: -0.01 });
      });
      if (legF) R.rise(g, t, tLeg, (g) => {   // in the centre column, under the person: never under a seat
        const lw = Math.max(...legF.lines.map((ln) => R.measure(g0, ln, legF.font))) + 40, lx = cx - lw / 2, ly = YB - 14 - (legF.lines.length - 1) * legF.lh;
        R.rr(g, lx, ly - 17, 24, 20, 5); g.fillStyle = tint(acc, gr, gr.dark ? 0.16 : 0.14); g.fill(); g.lineWidth = 2; g.strokeStyle = acc; g.stroke();
        drawLines(g, legF, lx + 38, ly, gr.soft, {}); }, 12);
    });
  };

  // ---------- network: a relationship graph ----------
  S.network = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), T0 = s.t0;
    const hd = header(g0, s, gr, { lines: 1, hi: 80, maxW: 1150 });
    const nodes = items(s, cap(s, s.nodes, 10, 'nodes')), n = nodes.length, byId = new Map();
    const groups = [...new Set(nodes.map((d) => d.group).filter(Boolean).map(String))], gcol = (gname) => (gname ? R.series(groups.indexOf(String(gname)), groups.length, s) : R.accent(s));
    const top = hd.bottom + 70, r = n > 8 ? 40 : 46, ax0 = 260, ax1 = 1660, ay0 = top + r, ay1 = 860;
    const given = n > 0 && nodes.every((d) => isFinite(d.x) && isFinite(d.y)) && s.layout !== 'circle';
    const ecx = 960, ecy = (ay0 + ay1) / 2, erx = Math.min(660, (ax1 - ax0) / 2), ery = (ay1 - ay0) / 2;
    const times = R.spread(s, nodes).map((x) => Math.max(x, T0 + 0.5));
    const ND = nodes.map((d, i) => {
      const a = -Math.PI / 2 + (i / Math.max(1, n)) * Math.PI * 2 + (n % 2 === 0 ? Math.PI / n : 0);
      const x = given ? lerp(ax0, ax1, cl(+d.x)) : ecx + erx * Math.cos(a), y = given ? lerp(ay0, ay1, cl(+d.y)) : ecy + ery * Math.sin(a);
      const col = gcol(d.group), lf = fit(g0, s, d.label || d.id, 700, 28, 24, 250, 2, 'node label');
      const ini = str(d.label || d.id).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
      const nd = { ...d, x, y, col, lf, ini, at: times[i], i }; byId.set(str(d.id), nd); return nd;
    });
    const edges = items(s, cap(s, s.edges, 16, 'edges')), etimes = R.spread(s, edges);
    const ED = edges.map((e, k) => { const a = byId.get(str(e.from)), b = byId.get(str(e.to)); if (!a || !b) { warn(s, `edge ${str(e.from)}→${str(e.to)} names an unknown node`); return null; }
      const dx = b.x - a.x, dy = b.y - a.y, P = R.route([a.x, a.y], [b.x, b.y], Math.abs(dx) >= Math.abs(dy) ? 'h' : 'v', 0.5);
      const at = e.cue != null ? Math.max(etimes[k], a.at + 0.25, b.at + 0.25) : Math.max(a.at, b.at) + 0.25 + (k % 4) * 0.06, lab = e.label ? R.ellipsize(g0, str(e.label).toUpperCase(), R.mono(24, 600), 260) : '';
      if (e.label && lab !== str(e.label).toUpperCase()) warn(s, `edge label "${e.label}" cut`);
      let best = 0, mpt = [(a.x + b.x) / 2, (a.y + b.y) / 2]; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (l > best) { best = l; mpt = [(P[i][0] + P[i - 1][0]) / 2, (P[i][1] + P[i - 1][1]) / 2]; } }
      if (e.label) { const pw = R.measure(g0, lab, R.mono(24, 600), 0.1) + 22, ph = 36; let bestS = Infinity;
        const boxes = ND.flatMap((d) => [[d.x - r, d.y - r, d.x + r, d.y + r], [d.x - 130, d.y + r + 10, d.x + 130, d.y + r + 14 + d.lf.lines.length * d.lf.lh]]);
        const ov = (x, y) => boxes.reduce((acc, b) => acc + Math.max(0, Math.min(x + pw / 2, b[2]) - Math.max(x - pw / 2, b[0])) * Math.max(0, Math.min(y + ph / 2, b[3]) - Math.max(y - ph / 2, b[1])), 0);
        for (let u = 0.2; u <= 0.801; u += 0.05) { const q = R.pointAt(P, u); for (const [ox, oy] of [[0, 0], [0, -30], [0, 30]]) { const sc = ov(q[0] + ox, q[1] + oy) + Math.abs(u - 0.5) * 400 + Math.abs(oy) * 8; if (sc < bestS) { bestS = sc; mpt = [q[0] + ox, q[1] + oy]; } } } } void best;
      return { ...e, a, b, P, L: R.plen(P), at, lab, mpt, col: R.mix(a.col, b.col, 0.5), k }; }).filter(Boolean);
    const fid = s.focus != null ? str(s.focus) : null, fnode = fid ? byId.get(fid) : null, tF = fnode ? R.cue(s, s.focusCue, Math.max(...ND.map((d) => d.at), ...ED.map((e) => e.at)) + 0.6) : Infinity;
    const legend = groups.map((gname, i) => ({ gname, col: R.series(i, groups.length, s) }));
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      const fu = E.p3o(R.prog(t, tF, 0.4)), dimN = (d) => (fnode && d !== fnode ? 1 - 0.35 * fu : 1), hot = (e) => fnode && (e.a === fnode || e.b === fnode);
      // legend: one chip per group, right-aligned in the header row
      let lx = X1; for (let i = legend.length - 1; i >= 0; i--) { const it = legend[i], f = R.font(600, 26), w = R.measure(g, it.gname, f) + 50; lx -= w;
        R.rise(g, t, T0 + 0.4 + i * 0.06, (g) => { R.pad(g, lx + 12, 190, 9, it.col, { fill: it.col }); R.text(g, it.gname, lx + 30, 199, f, gr.soft); }, 14); lx -= 18; }
      for (const e of ED) { const f = E.p3o(R.prog(t, e.at, 0.45)); g.save(); if (fnode && !hot(e)) g.globalAlpha *= 1 - 0.55 * fu;
        R.trace(g, e.P, f, { L: e.L, w: hot(e) ? 4 + 2 * fu : 4, colors: [e.a.col, e.b.col], pad: 'none', glow: gr.dark });
        if (f >= 1) R.pulse(g, e.P, loop(t, e.at + 0.45, 1.9, e.k * 0.37), { L: e.L, color: pulseCol(e.col, gr), w: 5, len: 60 }); g.restore(); }
      for (const d of ND) { g.save(); g.globalAlpha *= dimN(d);
        R.pop(g, t, d.at, d.x, d.y, (g) => {
          if (d === fnode && fu > 0) { const pr = (t - tF) % 1.4 / 1.4; g.save(); g.globalAlpha *= (1 - pr) * 0.6 * fu; R.pad(g, d.x, d.y, r + 8 + pr * 34, d.col, { width: 4 }); g.restore(); }
          g.beginPath(); g.arc(d.x, d.y, r, 0, Math.PI * 2); g.fillStyle = solid(gr); g.fill(); R.pad(g, d.x, d.y, r, d.col, { width: d === fnode ? 6 + 3 * fu : 6 });
          g.beginPath(); g.arc(d.x, d.y, r - 12, 0, Math.PI * 2); g.fillStyle = tint(d.col, gr, 0.18); g.fill();
          if (d.icon) R.icon(g, d.icon, d.x - r * 0.48, d.y - r * 0.48, r * 0.96, R.textOn(d.col, gr)); else R.text(g, d.ini, d.x, d.y + 11, R.font(800, 30), R.textOn(d.col, gr), { align: 'center' });
        }); g.restore(); }
      for (const e of ED) if (e.lab) { const m = e.mpt; g.save(); if (fnode && !hot(e)) g.globalAlpha *= 1 - 0.65 * fu; R.pop(g, t, e.at + 0.3, m[0], m[1], (g) => plate(g, e.lab, m[0], m[1], gr, e.col)); g.restore(); }
      for (const d of ND) { g.save(); g.globalAlpha *= dimN(d); R.rise(g, t, d.at + 0.08, (g) => { const ly = d.y + r + 12, lw = Math.max(...d.lf.lines.map((l) => R.measure(g, l, d.lf.font))) + 20;
          R.rr(g, d.x - lw / 2, ly, lw, d.lf.lines.length * d.lf.lh + 8, 8); g.fillStyle = R.rgba(gr.bg, 0.9); g.fill(); drawLines(g, d.lf, d.x, ly + 4 + d.lf.size * 0.85, gr.ink, { align: 'center' }); }, 12); g.restore(); }
    });
  };

  // ---------- tree: a hierarchy / org chart that grows top-down ----------
  S.tree = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), T0 = s.t0;
    const hd = header(g0, s, gr, { lines: 1, hi: 80 });
    const root0 = s.root ? obj(s.root) : null; if (!root0) { api.addFn(L, T0, (g, t) => hd.draw(g, t)); return; }
    const nodes = [], q = [[root0, 0, null, -1]]; let cut = 0;
    while (q.length) { const [o, d, parent, br] = q.shift(); if (d > 3) { cut++; continue; } if (nodes.length >= 12) { cut++; continue; }
      const nd = { ...obj(o), d, parent, kids: [], br }; nodes.push(nd); if (parent) parent.kids.push(nd);
      (Array.isArray(o.children) ? o.children : []).forEach((c, i) => q.push([obj(c), d + 1, nd, d === 0 ? i : br])); }
    if (cut) warn(s, `${cut} tree node(s) beyond 12 nodes / 3 levels not shown`);
    const root = nodes[0], nb = root.kids.length, D = Math.max(...nodes.map((d) => d.d)) + 1;
    const leaves = (nd) => (nd.kids.length ? nd.kids.reduce((a, k) => a + leaves(k), 0) : 1), slot = (X1 - X0) / leaves(root);
    let cur = X0; const place = (nd) => { if (!nd.kids.length) { nd.x = cur + slot / 2; cur += slot; } else { nd.kids.forEach(place); nd.x = (nd.kids[0].x + nd.kids[nd.kids.length - 1].x) / 2; } }; place(root);
    const top = hd.bottom + 50, nh = 112, vg = Math.min(130, (YB - top - D * nh) / Math.max(1, D - 1)), y0 = top + Math.max(0, (YB - top - D * nh - (D - 1) * vg) / 2);
    const widths = []; for (let d = 0; d < D; d++) { const xs = nodes.filter((x) => x.d === d).map((x) => x.x).sort((a, b) => a - b); let md = 1e9; for (let i = 1; i < xs.length; i++) md = Math.min(md, xs[i] - xs[i - 1]); widths[d] = Math.min(d === 0 ? 460 : 380, md - 22); }
    const times = R.spread(s, nodes);
    nodes.forEach((nd, i) => {
      nd.y = y0 + nd.d * (nh + vg); nd.w = widths[nd.d]; nd.col = nd.d === 0 ? (gr.dark ? R.accent(s) : C.navy) : R.series(nd.br, nb, s);
      nd.at = Math.max(times[i], nd.parent ? nd.parent.at + 0.3 : T0 + 0.5, T0 + 0.5);
      const hasSub = !!nd.sub; nd.lf = fit(g0, s, nd.label, nd.d === 0 ? 800 : 700, nd.d === 0 ? 34 : 30, 24, nd.w - 32, hasSub ? 1 : 2, 'node label'); nd.sf = hasSub ? fit(g0, s, nd.sub, 500, 24, 24, nd.w - 32, 1, 'node sub') : null;
      if (nd.parent) { const p = nd.parent; nd.P = orth([p.x, p.y + nh], [nd.x, nd.y], p.y + nh + vg / 2); nd.L = R.plen(nd.P); }
    });
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      for (const nd of nodes) if (nd.P) { const f = E.p3o(R.prog(t, nd.at - 0.3, 0.32)); R.trace(g, nd.P, f, { L: nd.L, w: 3.5, colors: [nd.parent.col, nd.col], padR: 7, start: 'none' });
        if (f >= 1) R.pulse(g, nd.P, loop(t, nd.at, 1.8, nd.x / 997), { L: nd.L, color: pulseCol(nd.col, gr), w: 4, len: 40 }); }
      for (const nd of nodes) R.pop(g, t, nd.at, nd.x, nd.y + nh / 2, (g) => {
        const x = nd.x - nd.w / 2, rootN = nd.d === 0, fill = rootN ? nd.col : solid(gr), ink = rootN ? inkOn(nd.col) : gr.ink;
        if (rootN) R.pad(g, nd.x, nd.y + nh, 8, nd.col, { fill: solid(gr) });
        R.card(g, x, nd.y, nd.w, nh, { fill, stroke: nd.col, width: 2.5, r: 14, notch: 18 });
        if (!rootN) { g.fillStyle = nd.col; g.fillRect(x + 16, nd.y + 12, Math.min(90, nd.w * 0.3), 6); }
        let tx = x + 16; const ic = nd.icon ? 36 : 0; if (nd.icon) { R.icon(g, nd.icon, tx, nd.y + nh / 2 - 18 + 6, 36, rootN ? ink : R.textOn(nd.col, gr)); tx += ic + 12; }
        const lines = nd.lf.lines.length, bh = lines * nd.lf.lh - (nd.lf.lh - nd.lf.size) + (nd.sf ? 8 + nd.sf.size : 0), by = nd.y + 6 + nh / 2 - bh / 2 + nd.lf.size * 0.8;
        const tw = Math.max(...nd.lf.lines.map((l) => R.measure(g, l, nd.lf.font)), nd.sf ? R.measure(g, nd.sf.lines[0], nd.sf.font) : 0), cxx = nd.icon ? tx : nd.x - tw / 2;
        drawLines(g, nd.lf, nd.icon ? tx : nd.x, by, ink, { align: nd.icon ? 'left' : 'center' }); void cxx;
        if (nd.sf) drawLines(g, nd.sf, nd.icon ? tx : nd.x, by + (lines - 1) * nd.lf.lh + 8 + nd.sf.size, rootN ? R.rgba(ink, 0.8) : gr.soft, { align: nd.icon ? 'left' : 'center' });
      });
    });
  };

  // ---------- matrix: a 2x2 with items placed as chips ----------
  S.matrix = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), T0 = s.t0;
    const hd = header(g0, s, gr, { lines: 4, hi: 76, lo: 56, maxW: 600, support: true, supLines: 5, y: 170 });
    const px0 = 880, px1 = 1730, py0 = 180, py1 = 880, pcx = (px0 + px1) / 2, pcy = (py0 + py1) / 2, pw = px1 - px0, ph = py1 - py0;
    const xa = obj(s.xAxis), ya = obj(s.yAxis), quads = (s.quadrants || []).slice(0, 4).map((q) => obj(q, 'title'));
    const qcol = [0, 1, 2, 3].map((k) => R.series([0, 2, 1, 3][k], 4, s));
    const QF = quads.map((q, k) => ({ k, f: fit(g0, s, q.title, 600, 26, 24, pw / 2 - 48, 2, 'quadrant title', 0.12), up: true }));
    const its = items(s, cap(s, s.items, 8, 'items')), times = R.spread(s, its).map((x) => Math.max(x, T0 + 1));
    const IT = its.map((it, i) => {
      const x = px0 + cl(+it.x || 0) * pw, y = py1 - cl(+it.y || 0) * ph, q = (y < pcy ? 0 : 2) + (x < pcx ? 0 : 1), col = qcol[q];
      const sz = 26, f = R.font(600, sz), avail = 330 - (it.icon ? 40 : 0); let lab = str(it.label); if (R.measure(g0, lab, f) > avail) { warn(s, `item "${lab}" cut`); lab = R.ellipsize(g0, lab, f, avail); }
      const w = R.measure(g0, lab, f) + 32 + (it.icon ? 40 : 0), left = x + 20 + w > px1 - 8; return { ...it, x, y, col, lab, w, left, at: times[i], i };
    });
    const fi = s.focus != null ? IT.findIndex((it) => str(it.label).toLowerCase() === str(s.focus).toLowerCase() || it.focus === true) : IT.findIndex((it) => it.focus === true);
    const tF = fi >= 0 ? R.cue(s, s.focusCue, Math.max(...times) + 0.6) : Infinity;
    const axisRow = (g, a, x, y, rot) => { const f = R.mono(24, 600), nm = R.mono(26, 600);
      g.save(); g.translate(x, y); if (rot) g.rotate(-Math.PI / 2); const half = rot ? ph / 2 : pw / 2;
      if (a.label) R.text(g, a.label, 0, 0, nm, gr.ink, { align: 'center', upper: true, tracking: 0.12 });
      if (a.low) R.text(g, '← ' + a.low, -half, 0, f, gr.soft, { upper: true, tracking: 0.1 }); if (a.high) R.text(g, a.high + ' →', half, 0, f, gr.soft, { align: 'right', upper: true, tracking: 0.1 }); g.restore(); };
    const Hx = [[px0, pcy], [px1, pcy]], Vy = [[pcx, py1], [pcx, py0]];
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      const u = E.p3o(R.prog(t, T0 + 0.3, 0.5));
      if (u > 0) { g.save(); g.globalAlpha *= u;
        [[px0, py0], [pcx, py0], [px0, pcy], [pcx, pcy]].forEach(([x, y], k) => { g.fillStyle = tint(qcol[k], gr, 0.07); g.fillRect(x, y, pw / 2, ph / 2); });
        g.strokeStyle = gr.fieldLine; g.lineWidth = 2; R.rr(g, px0, py0, pw, ph, 4); g.stroke(); g.restore(); }
      R.trace(g, Hx, E.p3o(R.prog(t, T0 + 0.35, 0.55)), { w: 5, colors: [qcol[2], qcol[3]], start: 'ring', padR: 9 });
      R.trace(g, Vy, E.p3o(R.prog(t, T0 + 0.45, 0.55)), { w: 5, colors: [qcol[2], qcol[0]], start: 'ring', padR: 9 });
      if (t > T0 + 1.1) { R.pulse(g, Hx, loop(t, T0 + 1.1, 2.6), { color: pulseCol(qcol[3], gr), w: 5, len: 90 }); R.pulse(g, Vy, loop(t, T0 + 1.1, 2.6, 0.5), { color: pulseCol(qcol[0], gr), w: 5, len: 90 }); }
      R.rise(g, t, T0 + 0.55, (g) => { axisRow(g, xa, pcx, py1 + 52, false); axisRow(g, ya, px0 - 30, pcy, true); }, 12);
      QF.forEach((q, k) => R.rise(g, t, T0 + 0.6 + k * 0.08, (g) => { const right = k % 2 === 1, bottom = k >= 2, x = right ? px1 - 22 : px0 + 22;
        const y0 = bottom ? py1 - 22 - (q.f.lines.length - 1) * q.f.lh : py0 + 22 + q.f.size * 0.8;
        q.f.lines.forEach((ln, j) => R.text(g, ln, x, y0 + j * q.f.lh, q.f.font, R.textOn(qcol[k], gr), { align: right ? 'right' : 'left', upper: true, tracking: 0.12 })); }, 12));
      const fu = E.p3o(R.prog(t, tF, 0.4));
      IT.forEach((it, i) => { const hot = i === fi; g.save(); if (fi >= 0 && !hot) g.globalAlpha *= 1 - 0.35 * fu;
        R.pop(g, t, it.at, it.x, it.y, (g) => {
          if (hot && fu > 0) { const pr = ((t - tF) % 1.3) / 1.3; g.save(); g.globalAlpha *= (1 - pr) * 0.7 * fu; R.pad(g, it.x, it.y, 14 + pr * 40, it.col, { width: 4 }); g.restore(); }
          const hx = it.left ? it.x - 20 - it.w : it.x + 20, hy = it.y - 24;
          g.strokeStyle = it.col; g.lineWidth = 3; g.beginPath(); g.moveTo(it.x + (it.left ? -10 : 10), it.y); g.lineTo(it.left ? hx + it.w : hx, it.y); g.stroke();
          part(g, hx, hy, it.w, 48, it.lab, it.icon, it.col, gr, { pins: 0, r: 24, fill: hot ? R.mix(solid(gr), it.col, fu) : solid(gr), ink: hot && fu > 0.5 ? inkOn(it.col) : gr.ink, iconColor: hot && fu > 0.5 ? inkOn(it.col) : undefined, lw: hot ? 3.5 : 2.5 });
          R.pad(g, it.x, it.y, 10, it.col, { fill: hot ? it.col : solid(gr), width: 4 });
        });
        g.restore(); });
    });
  };

  // ---------- venn: 2 or 3 overlapping rings drawn as traces ----------
  S.venn = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), T0 = s.t0;
    const hd = header(g0, s, gr, { lines: 1, hi: 80 });
    const sets = items(s, cap(s, s.sets, 3, 'sets')).map((x) => (x.title == null && x.label != null ? { ...x, title: x.label } : x)), n = sets.length;
    if (n < 2) { warn(s, 'venn needs 2 or 3 sets'); api.addFn(L, T0, (g, t) => hd.draw(g, t)); return; }
    const top = hd.bottom + 40, avail = YB - top, cx = 960;
    const r = n === 3 ? Math.min(250, avail / 2.95) : Math.min(290, avail / 2.1), o = n === 3 ? r * 0.6 : r * 0.58;
    const cy = n === 3 ? top + r + o * 0.5 + (avail - (2 * r + 1.5 * o)) / 2 : top + avail / 2;
    const ang = n === 3 ? [-150, -30, 90] : [180, 0], tang = n === 3 ? [-150, -30, 25] : [-140, -40];
    const SE = sets.map((st, i) => { const a = (ang[i] * Math.PI) / 180, c = [cx + o * Math.cos(a), cy + o * Math.sin(a)], col = R.series(n === 3 ? i * 3 : i * 5, n === 3 ? 7 : 6, s);
      const ta = (tang[i] * Math.PI) / 180, P = []; for (let k = 0; k <= 96; k++) { const b = ta + (k / 96) * Math.PI * 2; P.push([c[0] + r * Math.cos(b), c[1] + r * Math.sin(b)]); }
      const pad = [c[0] + r * Math.cos(ta), c[1] + r * Math.sin(ta)], right = Math.cos(ta) > 0, end = [pad[0] + (right ? 70 : -70), pad[1]];
      const tf = fit(g0, s, st.title, 800, 38, 26, Math.min(360, right ? X1 - end[0] - 14 : end[0] - 14 - X0), 2, 'set title');
      return { ...st, c, col, P, L: R.plen(P), pad, end, right, tf, u: [Math.cos(a), Math.sin(a)] }; });
    const times = R.spread(s, SE).map((x) => Math.max(x, T0 + 0.5));
    // regions: each set's own items, shared items (of: [1, 2] = sets 1 and 2), the centre label
    const regions = [];
    const listF = (arr, maxW, what) => cap(s, arr, 4, what).map((x) => { const l = str(obj(x).label), f = R.font(600, R.measure(g0, l, R.font(600, 26)) > maxW ? 24 : 26); if (R.measure(g0, l, f) > maxW) { warn(s, `${what} item "${l}" cut`); return R.ellipsize(g0, l, f, maxW); } return l; });
    SE.forEach((st, i) => { if (st.items && st.items.length) regions.push({ at: times[i] + 0.45, pos: [st.c[0] + st.u[0] * r * (n === 3 ? 0.42 : 0.45), st.c[1] + st.u[1] * r * (n === 3 ? 0.42 : 0.1)], lines: listF(st.items, r * 0.9, `set "${str(st.title)}"`), col: st.col }); });
    const sh = Array.isArray(s.shared) ? s.shared : [], tLast = Math.max(...times);
    const stimes = R.spread(s, sh);
    sh.forEach((x, k) => { const of = (x.of || []).map((v) => +v - 1).filter((v) => v >= 0 && v < n); if (of.length < 2) { warn(s, 'shared region needs "of" with 2 set numbers'); return; }
      let pos; if (of.length >= n) pos = [cx, cy]; else if (n === 2) pos = [cx, cy]; else { const a = SE[of[0]].u, b = SE[of[1]].u, d = [a[0] + b[0], a[1] + b[1]], m = Math.hypot(d[0], d[1]) || 1; pos = [cx + (d[0] / m) * r * 0.76, cy + (d[1] / m) * r * 0.76]; }
      regions.push({ at: Math.max(stimes[k], tLast + 0.5), pos, lines: listF(x.items, r * (n === 2 || of.length >= n ? 0.62 : 0.56), 'shared'), col: R.mix(SE[of[0]].col, SE[of[1]].col, 0.5) }); });
    const centre = str(s.centre ?? s.center), cf = centre ? fit(g0, s, centre, 800, 30, 24, r * (n === 3 ? 0.62 : 0.66), 2, 'centre label') : null, tC = R.cue(s, s.centreCue ?? s.centerCue, tLast + 0.8);
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      SE.forEach((st, i) => { const fu = E.p3o(R.prog(t, times[i] + 0.5, 0.5)); if (fu > 0) { g.beginPath(); g.arc(st.c[0], st.c[1], r, 0, Math.PI * 2); g.fillStyle = R.rgba(st.col, (gr.dark ? 0.16 : 0.1) * fu); g.fill(); } });
      SE.forEach((st, i) => { const f = E.p3o(R.prog(t, times[i], 0.7));
        R.trace(g, st.P, f, { L: st.L, w: 6, color: st.col, pad: 'none', glow: gr.dark });
        if (f > 0) R.pad(g, st.pad[0], st.pad[1], 10, st.col, { fill: solid(gr), width: 4 });
        if (f >= 1) for (let k = 0; k < 2; k++) R.pulse(g, st.P, loop(t, times[i] + 0.7, 3.4, k * 0.5 + i * 0.17), { L: st.L, color: pulseCol(st.col, gr), w: 6, len: 120 });
        const lf = E.p3o(R.prog(t, times[i] + 0.2, 0.3)); R.trace(g, [[st.pad[0] + (st.right ? 10 : -10), st.pad[1]], st.end], lf, { w: 3, color: st.col, padR: 6 });
        R.rise(g, t, times[i] + 0.35, (g) => drawLines(g, st.tf, st.end[0] + (st.right ? 16 : -16), st.end[1] + st.tf.size * 0.36 - (st.tf.lines.length - 1) * st.tf.lh / 2, gr.ink, { align: st.right ? 'left' : 'right', tracking: -0.01 }), 16);
      });
      for (const rg of regions) { const lh = 34, y0 = rg.pos[1] - ((rg.lines.length - 1) * lh) / 2 + 9;
        rg.lines.forEach((ln, k) => R.rise(g, t, rg.at + k * 0.07, (g) => R.text(g, ln, rg.pos[0], y0 + k * lh, R.font(600, 26), gr.ink, { align: 'center' }), 14)); }
      if (cf) { const bh = (cf.lines.length - 1) * cf.lh; R.pop(g, t, tC, cx, cy, (g) => { const w = Math.max(...cf.lines.map((l) => R.measure(g, l, cf.font))) + 40, h = bh + cf.size + 30;
          R.rr(g, cx - w / 2, cy - h / 2, w, h, h / 2 > 40 ? 22 : h / 2); g.fillStyle = gr.dark ? C.white : C.navy; g.fill(); drawLines(g, cf, cx, cy - bh / 2 + cf.size * 0.36, gr.dark ? C.navy : C.white, { align: 'center' }); }); }
    });
  };

  // ---------- flow: sources -> a system -> outcomes ----------
  S.flow = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), T0 = s.t0;
    const hd = header(g0, s, gr, { lines: 1, hi: 84 });
    const src = items(s, cap(s, s.sources, 5, 'sources')), out = items(s, cap(s, s.outcomes, 5, 'outcomes')), sys = obj(s.system);
    const heads = s.sourcesTitle || s.outcomesTitle, top = hd.bottom + (heads ? 96 : 50), bot = YB - 4, mid = (top + bot) / 2;
    const cw = 410, sx0 = X0, ox0 = X1 - cw, k = Math.max(src.length, out.length, 1), ch = Math.min(122, (bot - top - (k - 1) * 22) / k);
    const sw = 380, sh = Math.min(bot - top - (s.stage ? 50 : 0), Math.max(300, k * 80)), sysX = 960 - sw / 2, sysY = mid - sh / 2 + (s.stage ? 22 : 0);
    const all = [...src, sys, ...out], times = R.spread(s, all).map((x) => Math.max(x, T0 + 0.5)), tS = times[src.length];
    const col0 = s.accent ? R.accent(s) : C.navy;
    const mk = (list, x, side, t0i) => { const tot = list.length * ch + (list.length - 1) * 22, y0 = mid - tot / 2;
      return list.map((it, j) => { const y = y0 + j * (ch + 22), col = R.series(side === 0 ? j : j + 5, 10, s), py = sysY + (sh * (j + 1)) / (list.length + 1);
        const lf = fit(g0, s, it.label, 700, 32, 24, cw - (it.icon ? 104 : 44), it.note ? 1 : 2, 'flow label'), nf = it.note ? fit(g0, s, it.note, 500, 26, 24, cw - (it.icon ? 104 : 44), 1, 'flow note') : null;
        const a = side === 0 ? [x + cw, y + ch / 2] : [sysX + sw + 18, py], b = side === 0 ? [sysX - 18, py] : [x, y + ch / 2], P = R.route(a, b, 'h', side === 0 ? 0.62 : 0.38);
        return { ...it, x, y, col, lf, nf, P, L: R.plen(P), py, at: times[t0i + j], j, n: list.length, side }; }); };
    const SR = mk(src, sx0, 0, 0), OU = mk(out, ox0, 1, src.length + 1);
    const sf = fit(g0, s, sys.label, 800, 44, 28, sw - 60, 3, 'system label'), ssf = sys.sub ? fit(g0, s, sys.sub, 500, 26, 24, sw - 60, 3, 'system sub') : null;
    const stage = s.stage ? str(s.stage) : '', P0 = 1.9, tLive = Math.max(tS + 0.5, ...SR.map((q) => q.at + 0.6));
    const card = (g, q) => { R.card(g, q.x, q.y, cw, ch, { fill: solid(gr), stroke: q.col, width: 2.5, r: 14, notch: 18 }); let tx = q.x + 22;
      if (q.icon) { g.beginPath(); g.arc(q.x + 50, q.y + ch / 2, 28, 0, Math.PI * 2); g.fillStyle = tint(q.col, gr, 0.2); g.fill(); R.icon(g, q.icon, q.x + 32, q.y + ch / 2 - 18, 36, R.textOn(q.col, gr)); tx = q.x + 92; }
      const bh = q.lf.lines.length * q.lf.lh - (q.lf.lh - q.lf.size) + (q.nf ? 8 + q.nf.size : 0), by = q.y + ch / 2 - bh / 2 + q.lf.size * 0.8;
      drawLines(g, q.lf, tx, by, gr.ink); if (q.nf) drawLines(g, q.nf, tx, by + (q.lf.lines.length - 1) * q.lf.lh + 8 + q.nf.size, gr.soft); };
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      if (s.sourcesTitle) R.rise(g, t, T0 + 0.4, (g) => R.text(g, s.sourcesTitle, sx0, top - 40, R.mono(26, 600), gr.soft, { upper: true, tracking: 0.14 }), 12);
      if (s.outcomesTitle) R.rise(g, t, T0 + 0.4, (g) => R.text(g, s.outcomesTitle, X1, top - 40, R.mono(26, 600), gr.soft, { upper: true, tracking: 0.14, align: 'right' }), 12);
      let glow = 0;
      for (const q of SR) { const f = E.p3o(R.prog(t, q.at + 0.1, 0.45)); R.trace(g, q.P, f, { L: q.L, w: 4, colors: [q.col, R.mix(q.col, col0, 0.5)], padR: 7, start: 'ring', pad: 'none' });
        const u = loop(t, tLive, P0, q.j / q.n * 0.3); if (f >= 1 && t > tLive) { R.pulse(g, q.P, u, { L: q.L, color: pulseCol(q.col, gr), w: 5, len: 70 }); if (u > 0.85) glow = Math.max(glow, 1 - (u - 0.85) / 0.15); } }
      for (const q of OU) { const f = E.p3o(R.prog(t, q.at - 0.25, 0.45)); R.trace(g, q.P, f, { L: q.L, w: 4, colors: [R.mix(q.col, col0, 0.5), q.col], padR: 8 });
        if (f >= 1 && t > tLive) R.pulse(g, q.P, loop(t, tLive, P0, 0.5 + q.j / q.n * 0.3), { L: q.L, color: pulseCol(q.col, gr), w: 5, len: 70 }); }
      // the system: a tall IC package with a pin per connection
      R.pop(g, t, tS, 960, sysY + sh / 2, (g) => {
        g.save(); g.lineCap = 'butt'; g.lineWidth = 6;
        SR.forEach((q) => { g.strokeStyle = q.col; g.beginPath(); g.moveTo(sysX - 18, q.py); g.lineTo(sysX, q.py); g.stroke(); });
        OU.forEach((q) => { g.strokeStyle = q.col; g.beginPath(); g.moveTo(sysX + sw, q.py); g.lineTo(sysX + sw + 18, q.py); g.stroke(); }); g.restore();
        const fillS = gr.dark ? '#123F66' : col0; if (glow > 0) { g.save(); g.globalAlpha *= 0.3 * glow; R.card(g, sysX - 10, sysY - 10, sw + 20, sh + 20, { fill: R.accent(s), r: 26, notch: 34 }); g.restore(); }
        R.card(g, sysX, sysY, sw, sh, { fill: fillS, stroke: gr.dark ? R.rgba('#FFFFFF', 0.35) : null, width: 2, r: 20, notch: 30 });
        g.strokeStyle = R.rgba('#FFFFFF', 0.18); g.lineWidth = 2; R.rr(g, sysX + 16, sysY + 16, sw - 32, sh - 32, 12); g.stroke();
        const ink = inkOn(fillS), ih = sys.icon ? 64 : 0, bh = ih + sf.lines.length * sf.lh + (ssf ? 14 + ssf.lines.length * ssf.lh : 0); let y = sysY + sh / 2 - bh / 2;
        if (sys.icon) { R.icon(g, sys.icon, 960 - 26, y, 52, ink); y += ih; }
        drawLines(g, sf, 960, y + sf.size * 0.85, ink, { align: 'center', tracking: -0.01 }); y += sf.lines.length * sf.lh;
        if (ssf) drawLines(g, ssf, 960, y + 14 + ssf.size * 0.8, R.rgba(ink, 0.82), { align: 'center' });
      });
      if (stage) R.rise(g, t, tS + 0.2, (g) => { const f = R.mono(24, 600), w = R.measure(g, stage, f, 0.12, true) + 26; R.silk(g, stage, 960 - w / 2, sysY - 26, R.textOn(R.accent(s), gr), { size: 24 }); }, 12);
      for (const q of [...SR, ...OU]) R.rise(g, t, q.at, (g) => card(g, q), 30);
    });
  };

  // ---------- map: Alberta with places and routes ----------
  // province outline (lat, lon): 60°N, 110°W, 49°N, then the continental divide from 49°N/114.06°W up to 53.8°N/120°W, then 120°W
  const AB = [[60, -120], [60, -110], [49, -110], [49, -114.06], [49.2, -114.26], [49.42, -114.43], [49.63, -114.69], [49.88, -114.76], [50.18, -114.72], [50.45, -115.0],
    [50.7, -115.32], [50.92, -115.6], [51.15, -115.95], [51.4, -116.25], [51.6, -116.5], [51.82, -116.85], [52.02, -117.25], [52.2, -117.62], [52.37, -118.18], [52.6, -118.32],
    [52.88, -118.45], [53.08, -118.85], [53.28, -119.25], [53.5, -119.65], [53.8, -120], [55.5, -120], [57.5, -120], [60, -120]];
  const CITIES = { edmonton: [53.5461, -113.4938], calgary: [51.0447, -114.0719], 'red deer': [52.269, -113.8116], lethbridge: [49.6942, -112.8328], 'medicine hat': [50.0405, -110.6766],
    'grande prairie': [55.1707, -118.7947], 'fort mcmurray': [56.7268, -111.379], airdrie: [51.2917, -114.0144], banff: [51.1784, -115.5708], jasper: [52.8737, -118.0814],
    lloydminster: [53.2783, -110.005], canmore: [51.089, -115.359], 'cold lake': [54.4642, -110.1825], brooks: [50.5642, -111.8989], 'peace river': [56.2333, -117.2833],
    'high level': [58.5169, -117.1361], hinton: [53.4053, -117.5853], 'st. albert': [53.6305, -113.6256], 'sherwood park': [53.5413, -113.2958], 'slave lake': [55.2836, -114.7697],
    athabasca: [54.7194, -113.2856], camrose: [53.0167, -112.8333], 'fort chipewyan': [58.7136, -111.1514] };
  S.map = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), T0 = s.t0;
    const hd = header(g0, s, gr, { lines: 2, hi: 80, lo: 56, maxW: 900 });
    const kx = Math.cos((54.5 * Math.PI) / 180), my0 = 160, my1 = 950, sc = (my1 - my0) / 11, mw = 10 * kx * sc, mx0 = Math.min(1720 - mw, 1290);
    const proj = (lat, lon) => [mx0 + (lon + 120) * kx * sc, my0 + (60 - lat) * sc];
    const OUT = AB.map(([la, lo]) => proj(la, lo)), OL = R.plen(OUT);
    const places = items(s, cap(s, s.places, 12, 'places')).map((p) => (p.name == null && p.label != null ? { ...p, name: p.label } : p));
    const times = R.spread(s, places).map((x) => Math.max(x, T0 + 1.1));
    const PL = places.map((p, i) => { let ll = isFinite(p.lat) && isFinite(p.lon) ? [+p.lat, +p.lon] : CITIES[str(p.name).toLowerCase().trim()];
      if (!ll) { warn(s, `place "${str(p.name)}" has no lat/lon and is not a built-in city`); return null; }
      const [x, y] = proj(ll[0], ll[1]); return { ...p, x, y, col: R.series(i, places.length, s), at: times[i], i, num: i + 1 }; }).filter(Boolean);
    PL.forEach((p, k) => { p.num = k + 1; });
    // pin labels next to the pin when they do not collide (the list on the left always names every place)
    const boxes = PL.map((p) => [p.x - 22, p.y - 72, p.x + 22, p.y + 10]), hit = (b) => boxes.some((c) => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]);
    PL.forEach((p) => { const f = R.font(700, 24), w = R.measure(g0, p.name, f); for (const side of [1, -1]) { const x = side > 0 ? p.x + 28 : p.x - 28 - w, b = [x - 4, p.y - 66, x + w + 4, p.y - 36];
      if (b[0] > X0 + 900 && b[2] < W - 40 && !hit(b)) { p.lab = { x, side }; boxes.push(b); break; } } });
    // the list: one or two columns under the headline
    const lt = Math.max(hd.bottom + 50, 300) + (s.valueLabel ? 40 : 0), two = PL.length > 6, rows = two ? Math.ceil(PL.length / 2) : PL.length, colW = two ? 520 : 900, rh = Math.min(76, (YB - lt) / Math.max(1, rows));
    const hasV = PL.some((p) => p.value != null && p.value !== '');
    PL.forEach((p, k) => { const c = two ? Math.floor(k / rows) : 0, r = two ? k % rows : k; p.lx = X0 + c * (colW + 40); p.ly = lt + r * rh;
      const vf = R.font(800, 36), vw = hasV ? Math.max(...PL.map((q) => R.measure(g0, str(q.value), vf))) : 0; p.vw = vw;
      const nf = R.font(700, 34), avail = colW - 60 - vw - 24; p.nm = R.measure(g0, str(p.name), nf) > avail ? (warn(s, `place "${p.name}" cut in list`), R.ellipsize(g0, str(p.name), nf, avail)) : str(p.name);
      p.nt = p.note ? R.ellipsize(g0, str(p.note), R.font(500, 24), avail) : ''; });
    const byName = new Map(PL.map((p) => [str(p.name).toLowerCase(), p]));
    const routes = items(s, cap(s, s.routes, 8, 'routes')), rtimes = R.spread(s, routes);
    const RT = routes.map((r0, k) => { const a = byName.get(str(r0.from).toLowerCase()), b = byName.get(str(r0.to).toLowerCase()); if (!a || !b) { warn(s, `route ${str(r0.from)}→${str(r0.to)} names an unknown place`); return null; }
      const P = R.route([a.x, a.y], [b.x, b.y], 'v', 0.5); return { ...r0, a, b, P, L: R.plen(P), at: Math.max(rtimes[k], a.at + 0.3, b.at + 0.3), k }; }).filter(Boolean);
    const dots = []; for (let y = my0 + 14; y < my1; y += 30) for (let x = mx0 + 14; x < mx0 + mw; x += 30) dots.push([x, y]);
    const lineCol = gr.dark ? '#6FB8F0' : C.blue;
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      const of = E.p3io(R.prog(t, T0 + 0.25, 1.0)), ff = E.p3o(R.prog(t, T0 + 0.9, 0.5));
      if (ff > 0) { g.save(); g.beginPath(); OUT.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = R.rgba(lineCol, (gr.dark ? 0.1 : 0.05) * ff); g.fill(); g.clip();
        g.fillStyle = R.rgba(lineCol, 0.28 * ff); for (const [x, y] of dots) g.fillRect(x - 1.5, y - 1.5, 3, 3); g.restore(); }
      R.trace(g, OUT, of, { L: OL, w: 5, color: lineCol, pad: 'none', glow: gr.dark, cap: 'round' });
      if (of > 0 && of < 1) { const h = R.pointAt(OUT, of, OL); R.pad(g, h[0], h[1], 8, lineCol, { fill: solid(gr) }); }
      if (of >= 1) R.pulse(g, OUT, loop(t, T0 + 1.25, 6), { L: OL, color: pulseCol(lineCol, gr), w: 5, len: 160 });
      for (const r0 of RT) { const f = E.p3o(R.prog(t, r0.at, 0.6)); R.trace(g, r0.P, f, { L: r0.L, w: 6, colors: [r0.a.col, r0.b.col], pad: 'none', glow: gr.dark });
        if (f >= 1) { R.pulse(g, r0.P, loop(t, r0.at + 0.6, 1.6, 0), { L: r0.L, color: pulseCol(r0.a.col, gr), w: 6, len: 50 }); R.pulse(g, rev(r0.P), loop(t, r0.at + 0.6, 1.6, 0.5), { L: r0.L, color: pulseCol(r0.b.col, gr), w: 6, len: 50 }); }
        if (r0.label) { const m = R.pointAt(r0.P, 0.5, r0.L); R.pop(g, t, r0.at + 0.5, m[0] - 120, m[1], (g) => { const txt = R.ellipsize(g, str(r0.label).toUpperCase(), R.mono(24, 600), 240), pw = R.measure(g, txt, R.mono(24, 600), 0.1) + 22; plate(g, txt, m[0] - pw / 2 - 26, m[1], gr, r0.a.col); }); } }
      if (s.valueLabel && hasV) R.rise(g, t, T0 + 0.9, (g) => { for (let c = 0; c < (two ? 2 : 1); c++) R.text(g, s.valueLabel, X0 + c * (colW + 40) + colW, lt - 18, R.mono(24, 600), gr.soft, { align: 'right', upper: true, tracking: 0.12 }); }, 12);
      for (const p of PL) { const u = R.prog(t, p.at, 0.4); if (u <= 0) continue; const dy = (1 - E.backo(u, 1.6)) * -70;
        g.save(); g.globalAlpha *= cl(u * 3); R.pad(g, p.x, p.y, 9, p.col, { fill: solid(gr), width: 4 });
        g.strokeStyle = p.col; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x, p.y - 9); g.lineTo(p.x, p.y - 30 + dy); g.stroke();
        if (p.icon) { g.beginPath(); g.arc(p.x, p.y - 50 + dy, 22, 0, Math.PI * 2); g.fillStyle = p.col; g.fill(); R.icon(g, p.icon, p.x - 13, p.y - 63 + dy, 26, inkOn(p.col)); }
        else R.badge(g, p.x, p.y - 50 + dy, 21, p.num, p.col, { ink: inkOn(p.col) });
        if (p.lab) { const w = R.measure(g, p.name, R.font(700, 24)); R.rr(g, p.lab.x - 6, p.y - 64 + dy, w + 12, 32, 6); g.fillStyle = R.rgba(gr.bg, 0.85); g.fill(); R.text(g, p.name, p.lab.x, p.y - 40 + dy, R.font(700, 24), gr.ink); } g.restore();
        R.rise(g, t, p.at, (g) => { const cy = p.ly + rh / 2; R.badge(g, p.lx + 22, cy, 21, p.num, p.col, { ink: inkOn(p.col) });
          R.text(g, p.nm, p.lx + 58, cy + (p.nt ? -2 : 12), R.font(700, 34), gr.ink); if (p.nt) R.text(g, p.nt, p.lx + 58, cy + 28, R.font(500, 24), gr.soft);
          if (p.value != null && p.value !== '') R.text(g, R.count(p.value, R.prog(t, p.at + 0.1, 0.8)), p.lx + colW, cy + 12, R.font(800, 36), R.textOn(p.col, gr), { align: 'right' });
          g.fillStyle = gr.fieldLine; g.fillRect(p.lx, p.ly + rh - 1, colW, 1.5); }, 18); }
    });
  };

  // ---------- layers: an exploded isometric stack of translucent sheets ----------
  S.layers = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), T0 = s.t0;
    const hd = header(g0, s, gr, { lines: 1, hi: 80 });
    const LS = items(s, cap(s, s.layers, 5, 'layers')), n = LS.length, cs = 0.866, sn = 0.5;
    const top = hd.bottom + 40, avail = YB - top, gapF = n > 1 ? Math.min(170, Math.max(100, (avail - 300) / (n - 1))) : 0;
    const a = Math.max(110, Math.min(210, (avail - (n - 1) * gapF) / (4 * sn))), cx = 150 + 2 * a * cs + 40, sheetH = 4 * a * sn, y0 = top + (avail - sheetH - (n - 1) * gapF) / 2 + sheetH / 2;
    const times = R.spread(s, LS).map((x, i) => (LS[i].cue != null ? x : T0 + 0.5 + (x - T0 - 0.5) * 0.6)).map((x) => Math.max(x, T0 + 0.5)), tE = Math.max(...times, T0) + 0.35, LX = cx + 2 * a * cs + 130;
    const SL = LS.map((l, i) => { const col = R.series(i, n, s);
      
      const lf = fit(g0, s, l.label, 800, 40, 28, X1 - LX, 1, 'layer label'), sf = l.sub ? fit(g0, s, l.sub, 500, 28, 24, X1 - LX, gapF > 110 ? 2 : 1, 'layer sub') : null;
      return { ...l, col, lf, sf, i }; });
    const gapAt = (t) => { const u = R.prog(t, tE, 0.75); return u <= 0 ? gapF * 0.32 : lerp(gapF * 0.32, gapF, E.backo(u, 2.2)); };
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      const gp = gapAt(t), mid = (n - 1) / 2, ys = SL.map((l) => y0 + (l.i - mid) * gp + mid * gapF);
      // vias: vertical traces through the stack at the left and front corners, drawn once it has spread
      const vf = E.p3o(R.prog(t, tE + 0.5, 0.5));
      if (n > 1 && vf > 0) for (const [vx, dyc] of [[cx - 2 * a * cs * 0.55, 0], [cx, a * 0.62]]) { const P = [[vx, ys[0] + dyc], [vx, ys[n - 1] + dyc]];
        R.trace(g, P, vf, { w: 3, color: gr.dark ? R.rgba('#FFFFFF', 0.5) : R.rgba(C.navy, 0.35), padR: 6, start: 'ring', dash: [8, 7] });
        if (vf >= 1) R.pulse(g, P, loop(t, tE + 1, 1.6, vx / 500), { color: R.accent(s), w: 5, len: 50 }); }
      for (let i = n - 1; i >= 0; i--) { const l = SL[i], u = R.prog(t, times[i], 0.42); if (u <= 0) continue; const drop = (1 - E.p3o(u)) * -90;
        g.save(); g.globalAlpha *= cl(u * 2); g.translate(cx, ys[i] + drop); g.transform(cs, sn, -cs, sn, 0, 0);
        R.rr(g, -a, -a, 2 * a, 2 * a, 14); g.fillStyle = R.rgba(l.col, gr.dark ? 0.24 : 0.16); g.fill(); g.lineWidth = 3.5; g.strokeStyle = l.col; g.stroke();
        R.rr(g, -a + 16, -a + 16, 2 * a - 32, 2 * a - 32, 8); g.lineWidth = 1.5; g.strokeStyle = R.rgba(l.col, 0.5); g.stroke();
        if (l.icon) { const ck = a * 0.5; R.rr(g, -ck / 2, -ck / 2, ck, ck, ck * 0.18); g.fillStyle = solid(gr); g.fill(); g.lineWidth = 2.5; g.strokeStyle = l.col; g.stroke();
          R.icon(g, l.icon, -ck * 0.3, -ck * 0.3, ck * 0.6, R.textOn(l.col, gr)); }
        g.restore(); }
      // labels: a leader from each sheet's right corner to its label
      SL.forEach((l, i) => { const rc = [cx + 2 * a * cs, ys[i]], f = E.p3o(R.prog(t, times[i] + 0.25, 0.35)); if (f <= 0) return;
        const fy = y0 + i * gapF; R.trace(g, Math.abs(fy - rc[1]) < 1 ? [[rc[0] + 6, rc[1]], [LX - 22, fy]] : R.route([rc[0] + 6, rc[1]], [LX - 22, fy], 'h', 0.25), f, { w: 3, color: l.col, padR: 7, start: 'ring' });
        R.rise(g, t, times[i] + 0.35, (g) => { const by = fy + (l.sf ? -4 : l.lf.size * 0.36);
          drawLines(g, l.lf, LX, by, gr.ink, { tracking: -0.01 }); if (l.sf) drawLines(g, l.sf, LX, by + 8 + l.sf.size, gr.soft); }, 16); });
    });
  };

  // ---------- screen: a device showing a screenshot, with numbered callouts ----------
  S.screen = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), g0 = R.g0(), T0 = s.t0;
    const hd = header(g0, s, gr, { lines: 1, hi: 76, lo: 56 });
    const TL = api.TL || {}, AS = TL.assets || {};
    const im0 = (s.asset && AS[s.asset]) || (typeof s.image === 'string' ? AS[s.image] : s.image) || null;
    if (!im0) warn(s, 'screen has no image asset');
    const phone = s.device === 'phone', top = Math.max(hd.bottom + 50, 250), bot = YB - 10;
    let sw, shh, bez, rad;
    if (phone) { shh = bot - top - 40; sw = shh * 0.48; bez = 16; rad = 46; } else { sw = 860; shh = sw * 0.625; if (shh > bot - top - 60) { shh = bot - top - 60; sw = shh / 0.625; } bez = 20; rad = 18; }
    const sx = 960 - sw / 2, sy = top + (phone ? 20 : 0);
    const cos = items(s, cap(s, s.callouts, 4, 'callouts')), times = R.spread(s, cos).map((x) => Math.max(x, T0 + 1.1));
    const colW = phone ? 560 : sx - bez - 60 - X0, lfont = (sz) => R.font(700, sz);
    const imgRect = (im) => { const iw = (im && im.naturalWidth) || (im0 && im0.w) || 16, ih = (im && im.naturalHeight) || (im0 && im0.h) || 10, k = Math.min(sw / iw, shh / ih), w = iw * k, h = ih * k;
      return [sx + (sw - w) / 2, sy + (shh - h) / 2, w, h]; };
    let CO = null; const layout = (im) => {
      const [ix, iy, iw, ih] = imgRect(im);
      const list = cos.map((c, i) => { const rx = ix + cl(+c.x || 0) * iw, ry = iy + cl(+c.y || 0) * ih, rw = Math.max(16, cl(+c.w || 0.1) * iw), rh = Math.max(16, cl(+c.h || 0.08) * ih);
        const left = c.side ? c.side === 'left' : rx + rw / 2 < 960, col = R.series(i, Math.max(2, cos.length), s);
        const lf = fit(g0, s, c.label, 700, 30, 24, colW - 64, 3, 'callout'); return { ...c, i, rx, ry, rw, rh, left, col, lf, at: times[i], ly: ry + rh / 2 }; });
      for (const side of [true, false]) { const g = list.filter((c) => c.left === side).sort((a, b) => a.ly - b.ly); let y = top + 30;
        for (const c of g) { const h = c.lf.lines.length * c.lf.lh + 20; c.ly = Math.max(c.ly, y + 20); y = c.ly + h; }
        for (let k = g.length - 1; k >= 0; k--) { const c = g[k], h = c.lf.lines.length * c.lf.lh; if (c.ly + h > bot) c.ly = bot - h; if (k < g.length - 1 && c.ly + h + 20 > g[k + 1].ly) c.ly = g[k + 1].ly - h - 20; } }
      list.forEach((c) => { c.ax = c.left ? X0 + colW : W - X0 - colW; const a = [c.left ? c.rx : c.rx + c.rw, c.ry + c.rh / 2], b = [c.left ? c.ax + 14 : c.ax - 14, c.ly];
        c.P = R.route(a, b, 'h', 0.3); c.L = R.plen(c.P); c.box = [[c.rx, c.ry], [c.rx + c.rw, c.ry], [c.rx + c.rw, c.ry + c.rh], [c.rx, c.ry + c.rh], [c.rx, c.ry]]; });
      return list; };
    const frameCol = gr.dark ? '#22384E' : '#1E2A36', frameEdge = gr.dark ? R.rgba('#FFFFFF', 0.28) : '#0F1820';
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      const im = im0 ? api.img(im0.src) : null; if (!CO) CO = layout(im);
      R.rise(g, t, T0 + 0.25, (g) => {
        if (phone) { R.rr(g, sx - bez, sy - bez, sw + 2 * bez, shh + 2 * bez, rad); g.fillStyle = frameCol; g.fill(); g.lineWidth = 3; g.strokeStyle = frameEdge; g.stroke();
          R.rr(g, 960 - 50, sy - bez + 4, 100, 10, 5); g.fillStyle = '#0A0F14'; g.fill(); }
        else { R.rr(g, sx - bez, sy - bez, sw + 2 * bez, shh + 2 * bez + 8, rad); g.fillStyle = frameCol; g.fill(); g.lineWidth = 3; g.strokeStyle = frameEdge; g.stroke();
          const by = sy + shh + bez + 8; g.beginPath(); g.moveTo(sx - bez - 70, by); g.lineTo(sx + sw + bez + 70, by); g.lineTo(sx + sw + bez + 30, by + 26); g.lineTo(sx - bez - 30, by + 26); g.closePath();
          const lg = g.createLinearGradient(0, by, 0, by + 26); lg.addColorStop(0, gr.dark ? '#3A536B' : '#C9D3DC'); lg.addColorStop(1, gr.dark ? '#22384E' : '#8C9AA7'); g.fillStyle = lg; g.fill();
          R.rr(g, 960 - 80, by, 160, 9, 4); g.fillStyle = gr.dark ? '#1A2C3E' : '#7D8B98'; g.fill(); }
        // the screen powers on: a wipe from the top
        const pu = E.p3o(R.prog(t, T0 + 0.5, 0.5)); g.save(); R.rr(g, sx, sy, sw, shh, phone ? rad - bez : 6); g.clip(); g.fillStyle = '#0A0F14'; g.fillRect(sx, sy, sw, shh);
        if (pu > 0) { g.beginPath(); g.rect(sx, sy, sw, shh * pu); g.clip(); g.fillStyle = '#FFFFFF'; g.fillRect(sx, sy, sw, shh); if (im) { const [ix, iy, iw, ih] = imgRect(im); g.imageSmoothingQuality = 'high'; g.drawImage(im, ix, iy, iw, ih); } }
        if (pu > 0 && pu < 1) { g.fillStyle = R.rgba(C.cyan, 0.8); g.fillRect(sx, sy + shh * pu - 3, sw, 6); }
        g.restore();
      }, 40, 0.45);
      for (const c of CO) {
        const bu = E.p3o(R.prog(t, c.at, 0.4)); if (bu <= 0) continue;
        g.save(); g.globalAlpha *= cl(bu * 2); R.rr(g, c.rx - 4, c.ry - 4, c.rw + 8, c.rh + 8, 8); g.fillStyle = R.rgba(c.col, 0.12); g.fill(); g.restore();
        R.trace(g, c.box, bu, { w: 4, color: c.col, pad: 'none', cap: 'round' });
        const f = E.p3o(R.prog(t, c.at + 0.2, 0.4)); R.trace(g, c.P, f, { L: c.L, w: 4, color: c.col, padR: 8, start: 'none', glow: gr.dark });
        if (f >= 1) R.pulse(g, c.P, loop(t, c.at + 0.6, 1.8, c.i * 0.25), { L: c.L, color: pulseCol(c.col, gr), w: 5, len: 50 });
        R.pop(g, t, c.at + 0.05, c.left ? c.rx : c.rx + c.rw, c.ry, (g) => R.badge(g, c.left ? c.rx : c.rx + c.rw, c.ry, 20, c.i + 1, c.col, { ink: inkOn(c.col) }));
        R.rise(g, t, c.at + 0.45, (g) => { const bx = c.left ? c.ax - 34 : c.ax + 34, tx = c.left ? bx - 34 : bx + 34;
          R.badge(g, bx, c.ly, 20, c.i + 1, c.col, { ink: inkOn(c.col) });
          drawLines(g, c.lf, tx, c.ly + c.lf.size * 0.36, gr.ink, { align: c.left ? 'right' : 'left' }); }, 16);
      }
    });
  };

  K.addScenes(S);
})();
