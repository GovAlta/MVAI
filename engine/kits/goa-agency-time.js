/* goa-agency-time — scene types about time, process and change for the goa-agency kit (Agency 2026).
 * timeline, roadmap, process, cycle, funnel, journey, agent-loop, countdown, phases.
 * The circuit motif carries the motion: buses draw themselves on, a signal travels along them and reaches each item on its cue,
 * pads light up as it arrives. Schema: app/schemas/kits/goa-agency.time.json. Docs: docs/kits/goa-agency-time.md.
 */
(function () {
  const K = window.GOA_AGENCY; if (!K) return;
  const R = K.R, C = R.C, E = R.E, W = 1920, cl = R.cl, lerp = R.lerp;
  const X0 = 144, X1 = 1776, Y1 = 960, TAU = Math.PI * 2;

  // ---------- private helpers ----------
  const warn = (s, m) => { const a = (window.__kitWarnings = window.__kitWarnings || []), k = (s.id || 's' + s.index) + ': ' + m; if (!a.includes(k)) a.push(k); };
  // shrink, wrap, then ellipsize the last line (with a warning)
  const fit = (g0, s, str, weight, hi, lo, maxW, maxLines, what) => {
    str = String(str || ''); const size = R.fitSize(g0, str, weight, hi, lo, maxW, maxLines), font = R.font(weight, size); let lines = R.wrap(g0, str, font, maxW);
    if (lines.length > maxLines) { const rest = lines.slice(maxLines - 1).join(' '); lines = lines.slice(0, maxLines - 1); lines.push(R.ellipsize(g0, rest, font, maxW)); warn(s, `${what} cut to ${maxLines} line${maxLines > 1 ? 's' : ''}`); }
    return { size, font, lines, w: Math.max(0, ...lines.map((l) => R.measure(g0, l, font))) };
  };
  const drawLines = (g, f, x, y, color, lh = 1.12, align = 'left') => f.lines.forEach((ln, k) => R.text(g, ln, x, y + f.size * 0.8 + k * f.size * lh, f.font, color, { align }));
  const hOf = (f, lh = 1.12) => (f && f.lines.length ? f.size * (0.8 + (f.lines.length - 1) * lh) + f.size * 0.25 : 0);
  // times that never go backwards
  const inc = (ts, gap = 0.2) => { for (let i = 1; i < ts.length; i++) ts[i] = Math.max(ts[i], ts[i - 1] + gap); return ts; };
  // eased keyframes [[t, v], ...]: holds between keys, eases within each segment
  const kf = (t, Ks) => { if (t <= Ks[0][0]) return Ks[0][1]; for (let i = 1; i < Ks.length; i++) if (t <= Ks[i][0]) { const u = (t - Ks[i - 1][0]) / Math.max(1e-6, Ks[i][0] - Ks[i - 1][0]); return lerp(Ks[i - 1][1], Ks[i][1], E.io(u)); } return Ks[Ks.length - 1][1]; };
  // the travelling signal's head
  const headDot = (g, x, y, col, gr, k = 1) => { g.save(); g.fillStyle = col; g.globalAlpha *= 0.22; g.beginPath(); g.arc(x, y, 20 * k, 0, TAU); g.fill(); g.globalAlpha /= 0.22;
    g.beginPath(); g.arc(x, y, 9 * k, 0, TAU); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(x, y, 4 * k, 0, TAU); g.fill(); g.restore(); };
  // a pulsing halo ring (for "active" or "now")
  const halo = (g, x, y, r, col, t, period = 1.4) => { const u = ((t / period) % 1 + 1) % 1; g.save(); g.strokeStyle = col; g.lineWidth = 3; g.globalAlpha *= 0.7 * (1 - u); g.beginPath(); g.arc(x, y, r + u * r * 0.9, 0, TAU); g.stroke(); g.restore(); };
  const pill = (g, str, cx, cy, fill, ink, size = 24) => { const f = R.mono(size, 700), w = R.measure(g, str, f, 0.12, true) + 30, h = size * 1.6; R.rr(g, cx - w / 2, cy - h / 2, w, h, h / 2); g.fillStyle = fill; g.fill();
    R.text(g, str, cx - w / 2 + 15, cy + size * 0.36, f, ink, { upper: true, tracking: 0.12 }); return w; };
  const LIGHT_INK = new Set([C.yellow, C.lime, C.green, C.cyan, C.rose, C.orange, C.lilac, C.pink, C.coral]);
  const inkOn = (col) => (LIGHT_INK.has(col) ? C.navy : C.white);
  // a named colour or the series colour
  const NAMED = { purple: C.purple, blue: C.blue, lilac: C.lilac, pink: C.pink, rose: C.rose, coral: C.coral, orange: C.orange, yellow: C.yellow, green: C.green, cyan: C.cyan, maroon: C.maroon, navy: C.navy };
  const colOf = (name, fb) => NAMED[name] || fb;
  const sCol = (i, n, s) => { const c = R.series(i, n, s); return c[0] === '#' ? c : rgbHex(c); };
  const rgbHex = (c) => { const m = String(c).match(/\d+/g); return m ? '#' + m.slice(0, 3).map((v) => (+v).toString(16).padStart(2, '0')).join('') : c; };
  // the scene's kicker + headline block, top-left; returns { bottom, draw }
  const header = (g0, s, gr, o = {}) => {
    const kick = s.kicker || '', head = s.headline || '', maxW = o.maxW || 1500; let y = o.y || 152;
    const out = { bottom: o.empty ?? 150, draw: () => {} }; if (!kick && !head) return out;
    const ky = y + 26; if (kick) y += 48;
    const f = head ? fit(g0, s, head, 800, o.hi || 92, o.lo || 72, maxW, o.lines || 2, 'headline') : null;
    out.bottom = f ? y + f.lines.length * f.size * 1.04 : y;
    out.draw = (g, t) => {
      if (kick) R.rise(g, t, s.t0 + 0.12, (g) => R.text(g, kick, X0, ky, R.mono(26, 600), R.textOn(R.accent(s), gr), { upper: true, tracking: 0.14 }), 18);
      if (f) R.headline(g, t, s, f.lines, X0, y, f.size, gr.ink, { at: R.cue(s, s.headlineCue, s.t0 + 0.3) });
    };
    return out;
  };
  // cue times for a list: uncued items spread across the narration, but everything has landed ~1 s before the scene ends
  const spreadIn = (s, items) => R.spread(s, items).map((t) => Math.min(t, s.t1 - 1.1));
  const cap = (s, arr, max, what) => { arr = Array.isArray(arr) ? arr : []; if (arr.length > max) warn(s, `${what}: only the first ${max} drawn`); return arr.slice(0, max); };
  const ground = (L, s) => R.setGround(L, s, 'board');   // content screens: a clean board (the runtime draws edge traces only with traces:true)

  const S = {};

  // ---------- timeline: a bus across the screen, milestones light up as the signal reaches them ----------
  S.timeline = (L, s, api) => {
    const gr = ground(L, s), g0 = R.g0(), acc = R.accent(s), T0 = s.t0, hd = header(g0, s, gr);
    const items = cap(s, s.items, 8, 'timeline items'), n = items.length;
    if (!n) { api.addFn(L, T0, (g, t) => hd.draw(g, t)); return; }
    // milestone x positions: the end labels must fit inside the content area without being pushed into their neighbours
    let xa = n === 1 ? 960 : 290, xb = n === 1 ? 960 : 1630, sp = 1, xs = [], lw = 760;
    const place = () => { sp = n > 1 ? (xb - xa) / (n - 1) : 1400; xs = items.map((_, i) => (n === 1 ? 960 : xa + sp * i)); lw = n === 1 ? 760 : Math.min(600, sp * 2 - 50); };
    const endW = (it) => Math.min(lw, Math.max(it.title ? R.measure(g0, it.title, R.font(800, n > 5 ? 42 : 50)) : 0, it.text ? R.measure(g0, it.text, R.font(500, n > 5 ? 32 : 36)) : 0));
    place(); if (n > 1) { for (let k = 0; k < 2; k++) { xa = Math.max(290, X0 + endW(items[0]) / 2); xb = Math.min(1630, X1 - endW(items[n - 1]) / 2); place(); } }
    const cols = items.map((_, i) => sCol(i, n, s));
    const lab = items.map((it, i) => {
      const date = it.date ? R.ellipsize(g0, String(it.date).toUpperCase(), R.mono(28, 600), lw) : '';
      const ti = it.title ? fit(g0, s, it.title, 800, n > 5 ? 42 : 50, 30, lw, 2, `item ${i + 1} title`) : null;
      const tx = it.text ? fit(g0, s, it.text, 500, n > 5 ? 32 : 36, 24, lw, n > 5 ? 2 : 3, `item ${i + 1} text`) : null;
      const h = (date ? 40 : 0) + (ti ? hOf(ti, 1.08) + 8 : 0) + (tx ? hOf(tx, 1.24) + 4 : 0);
      const w = Math.max(date ? R.measure(g0, date, R.mono(28, 600), 0.12) : 0, ti ? ti.w : 0, tx ? tx.w : 0);
      const cx = cl(xs[i], X0 + w / 2, X1 - w / 2);
      return { date, ti, tx, h, w, cx, up: n > 1 && i % 2 === 0 };
    });
    const STUB = 58, upH = Math.max(0, ...lab.filter((l) => l.up).map((l) => l.h)), dnH = Math.max(0, ...lab.filter((l) => !l.up).map((l) => l.h));
    const top = hd.bottom + 44, avail = Y1 - top, block = upH + dnH + STUB * 2 + 20;
    const busY = Math.round(top + Math.max(0, (avail - block) / 2) + upH + STUB + 10);
    if (block > avail + 10) warn(s, 'timeline labels are tall; shorten text');
    const tms = inc(spreadIn(s, items), 0.25);
    const xNow = s.now != null && isFinite(+s.now) ? (n === 1 ? xs[0] : xa + sp * cl(+s.now - 1, 0, n - 1)) : null, nowInt = xNow != null && Math.abs(+s.now - Math.round(+s.now)) < 0.01;
    // head position keys: in from the left edge, then milestone to milestone, then off to the end
    const Ks = [[T0 + 0.15, -30]]; xs.forEach((x, i) => { const tr = Math.min(0.55, Math.max(0.2, tms[i] - Ks[Ks.length - 1][0])); Ks.push([tms[i] - tr, Ks[Ks.length - 1][1]], [tms[i], x]); });
    Ks.push([tms[n - 1] + 0.25, xs[n - 1]], [tms[n - 1] + 0.8, X1]);
    const tNow = xNow == null ? 0 : R.cue(s, s.nowCue, (() => { for (let i = 1; i < Ks.length; i++) if (Ks[i][1] >= xNow - 1) return Ks[i][0]; return tms[n - 1]; })());
    const sideA = [[-30, busY + 70], [60, busY + 70], [130, busY], [X1, busY]], sideL = R.plen(sideA);
    const grad = (g, x0, x1) => { const lg = g.createLinearGradient(x0, 0, x1, 0); R.SPECTRUM.slice(0, 8).forEach((c, k) => lg.addColorStop(k / 7, c)); return lg; };
    const futureCol = gr.dark ? 'rgba(255,255,255,0.32)' : 'rgba(2,44,76,0.28)';
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      const hx = kf(t, Ks), solidX = xNow != null ? Math.min(hx, xNow) : hx;
      // the bus: a thick spectrum trace (lit), two thin companions, and a dashed future section after "now"
      g.save(); g.lineCap = 'round';
      [[-18, C.lilac], [18, C.blue]].forEach(([dy, c], k) => { const P = [[-30, busY + 70 + dy], [60 + dy * 0.6, busY + 70 + dy], [130 + dy * 0.6, busY + dy], [X1 - 80 - k * 60, busY + dy]];
        R.trace(g, P, E.p3o(R.prog(t, T0 + 0.25 + k * 0.08, 0.9)), { w: 2.5, color: c, alpha: 0.55, padR: 6 }); });
      g.restore();
      const fr = (x) => { const L0 = sideL[sideL.length - 1]; const d = x <= 130 ? (x + 30) / 160 * sideL[2] : sideL[2] + (x - 130); return cl(d / L0); };
      if (hx > -30) {
        g.save(); g.strokeStyle = grad(g, 0, X1); g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); const P = sideA, Lp = sideL, dd = fr(solidX) * Lp[Lp.length - 1];
        g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) { if (Lp[i] <= dd) g.lineTo(P[i][0], P[i][1]); else { const k = (dd - Lp[i - 1]) / (Lp[i] - Lp[i - 1]); g.lineTo(lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k)); break; } } g.stroke(); g.restore();
        if (xNow != null && hx > xNow) { g.save(); g.strokeStyle = futureCol; g.lineWidth = 5; g.setLineDash([14, 12]); g.beginPath(); g.moveTo(xNow, busY); g.lineTo(hx, busY); g.stroke(); g.restore(); }
        if (hx >= X1 - 1) R.pad(g, X1, busY, 11, xNow != null ? futureCol : C.green, { fill: gr.bg, width: 4 });
      }
      // loop pulses along the lit part once the head has passed
      const settled = Ks[Ks.length - 1][0];
      if (t > settled) { const end = xNow != null ? xNow : X1, P = [[130, busY], [end, busY]], u = ((t - settled) / 2.6) % 1; R.pulse(g, P, u, { color: gr.dark ? '#FFFFFF' : R.mix(acc, '#FFFFFF', 0.5), w: 5, len: 120 }); }
      // milestones: pads, stubs, labels
      items.forEach((it, i) => {
        const x = xs[i], c = cols[i], l = lab[i], past = xNow == null || x <= xNow + 1, at = tms[i];
        if (hx < x - 1 && t < at) return;
        const u = R.prog(t, at, 0.4), sy = l.up ? -1 : 1;
        // stub trace to the label
        R.trace(g, [[x, busY + sy * 20], [x, busY + sy * STUB]], E.p3o(R.prog(t, at, 0.25)), { w: 3, color: past ? c : futureCol, pad: 'dot', padR: 5 });
        // pad: lights up (filled) when the signal arrives; future milestones stay hollow
        R.pop(g, t, at - 0.05, x, busY, (g) => { R.pad(g, x, busY, 15, past ? c : futureCol, { fill: past && u > 0.3 ? c : gr.bg, width: 5 });
          if (past && u > 0.3) { g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(x, busY, 5, 0, TAU); g.fill(); } }, 0.32);
        if (past) R.spark(g, x, busY, t, at, c, { r: 24, len: 20, n: 10 });
        // label block
        const lx = l.cx; let y = l.up ? busY - STUB - 8 - l.h : busY + STUB + 12; const y0 = y, ink = past ? gr.ink : gr.soft;
        R.rise(g, t, at + 0.05, (g) => {
          let yy = y0;
          if (l.date) { R.text(g, l.date, lx, yy + 26, R.mono(28, 600), past ? R.textOn(c, gr) : gr.soft, { align: 'center', tracking: 0.12 });
            yy += 40; }
          if (l.ti) { drawLines(g, l.ti, lx, yy, ink, 1.08, 'center'); yy += hOf(l.ti, 1.08) + 8; }
          if (l.tx) drawLines(g, l.tx, lx, yy, gr.soft, 1.24, 'center');
        }, sy * 18, 0.42);
      });
      // now marker
      if (xNow != null && t >= tNow) {
        if (nowInt) { halo(g, xNow, busY, 22, C.maroon, t - tNow); R.pad(g, xNow, busY, 24, C.maroon, { width: 4 }); }
        R.pop(g, t, tNow, xNow, busY, (g) => { const lbl = s.nowLabel || 'Now', cy = nowInt ? busY + (lab[Math.round(+s.now - 1)].up ? 44 : -44) : busY;
          pill(g, lbl, xNow, cy, C.maroon, C.white, 24); }, 0.36);
      }
      if (hx > -30 && hx < X1 - 2) headDot(g, hx, busY, gr.dark ? '#FFFFFF' : acc, gr);
    });
  };

  // ---------- roadmap: swimlanes that draw on, items pop on as chips along them ----------
  S.roadmap = (L, s, api) => {
    const gr = ground(L, s), g0 = R.g0(), T0 = s.t0, hd = header(g0, s, gr);
    const lanes = cap(s, s.lanes, 4, 'roadmap lanes'), nL = lanes.length, colsH = cap(s, s.columns, 6, 'roadmap columns'), nC = colsH.length;
    if (!nL) { api.addFn(L, T0, (g, t) => hd.draw(g, t)); return; }
    const LX = 470, TX0 = 500, TX1 = X1, TW = TX1 - TX0, top = hd.bottom + (nC ? 96 : 50), laneH = Math.min(210, (Y1 - top) / nL), y0 = top + Math.max(0, (Y1 - top - laneH * nL) / 2) * 0.4;
    const colW = nC ? TW / nC : 0;
    const flat = []; const lay = lanes.map((ln, li) => {
      const c = colOf(ln.color, sCol(li, Math.max(nL, 2), s)), y = y0 + laneH * (li + 0.5), its = cap(s, ln.items, 6, `lane ${li + 1} items`), m = its.length;
      const lf = fit(g0, s, ln.label || '', 800, 42, 28, LX - X0 - 40, 2, `lane ${li + 1} label`);
      const chips = its.map((it, k) => {
        let x, w; if (nC && it.col != null) { x = TX0 + colW * (cl(+it.col, 1, nC + 0.99) - 1) + 10; w = colW * cl(+(it.span || 1), 0.4, nC) - 20; }
        else { const slot = TW / Math.max(1, m); x = TX0 + slot * k + 12; w = slot - 24; }
        w = Math.min(w, TX1 - x); const iconW = it.icon ? 40 : 0;
        const f = fit(g0, s, it.text || '', 600, 34, 24, w - 44 - iconW, laneH > 150 ? 2 : 1, `lane ${li + 1} item ${k + 1}`), ch = Math.max(78, hOf(f, 1.15) + 40);
        const ww = Math.min(w, Math.max(f.w + 44 + iconW, 120)), o = { it, x, w: ww, h: ch, f, c, y }; flat.push(o); return o;
      });
      return { ln, c, y, lf, chips, at: R.cue(s, ln.cue, T0 + 0.45 + li * 0.16) };
    });
    const tms = spreadIn(s, flat.map((o) => o.it)); flat.forEach((o, k) => { o.at = tms[k]; });
    lay.forEach((l) => l.chips.forEach((o) => { o.at = Math.max(o.at, l.at + 0.35); }));
    const xNow = s.now != null && nC ? TX0 + colW * (cl(+s.now, 1, nC + 1) - 1) : null, tNow = R.cue(s, s.nowCue, T0 + 0.9);
    const faint = gr.dark ? 'rgba(255,255,255,0.14)' : 'rgba(2,44,76,0.12)';
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      // column heads + separators
      colsH.forEach((ch, k) => { const at = T0 + 0.35 + k * 0.08, cx = TX0 + colW * (k + 0.5);
        R.rise(g, t, at, (g) => { R.text(g, R.ellipsize(g0, String(ch).toUpperCase(), R.mono(26, 600), colW - 16), cx, top - 30, R.mono(26, 600), gr.soft, { align: 'center', tracking: 0.12 }); }, 14);
        if (k > 0) { const u = E.p3o(R.prog(t, at, 0.6)); if (u > 0) { g.save(); g.strokeStyle = faint; g.lineWidth = 2; g.setLineDash([6, 10]); g.beginPath(); g.moveTo(TX0 + colW * k, top - 14); g.lineTo(TX0 + colW * k, top - 14 + (y0 + laneH * nL - top + 14) * u); g.stroke(); g.restore(); } } });
      // now marker behind the lanes
      if (xNow != null && t >= tNow) { const u = E.p3o(R.prog(t, tNow, 0.5)); g.save(); g.strokeStyle = C.maroon; g.lineWidth = 4; g.beginPath(); g.moveTo(xNow, top - 8); g.lineTo(xNow, top - 8 + (y0 + laneH * nL - top + 8) * u); g.stroke(); g.restore();
        R.pop(g, t, tNow, xNow, top - 8, (g) => pill(g, s.nowLabel || 'Now', xNow, top - 8, C.maroon, C.white, 22), 0.34); }
      lay.forEach((l, li) => {
        // lane label + trace
        R.rise(g, t, l.at, (g) => { g.fillStyle = l.c; R.rr(g, X0, l.y - hOf(l.lf, 1.05) / 2 - 4, 8, hOf(l.lf, 1.05) + 8, 4); g.fill(); drawLines(g, l.lf, X0 + 26, l.y - hOf(l.lf, 1.05) / 2, gr.ink, 1.05); }, 16);
        const P = [[LX, l.y], [TX1, l.y]], f = E.p3o(R.prog(t, l.at + 0.05, 0.7));
        R.trace(g, P, f, { w: 4, color: l.c, start: 'ring', padR: 8 });
        if (f >= 1) { const u = ((t - l.at - 0.75) / 2.8 + li * 0.27) % 1; R.pulse(g, P, u, { color: gr.dark ? '#FFFFFF' : R.mix(l.c, '#FFFFFF', 0.35), w: 5, len: 110 }); }
        // chips
        l.chips.forEach((o) => {
          R.pop(g, t, o.at, o.x + o.w / 2, l.y, (g) => {
            const y = l.y - o.h / 2; R.rr(g, o.x, y, o.w, o.h, 14); g.fillStyle = gr.bg; g.fill(); g.fillStyle = R.rgba(o.c, gr.dark ? 0.24 : 0.14); g.fill(); g.lineWidth = 3; g.strokeStyle = o.c; g.stroke();
            let tx = o.x + 22; if (o.it.icon && R.icon(g, o.it.icon, tx, l.y - 16, 32, gr.dark ? C.white : R.textOn(o.c, gr))) tx += 40;
            drawLines(g, o.f, tx, l.y - hOf(o.f, 1.15) / 2, gr.ink, 1.15);
          }, 0.34);
          R.spark(g, o.x, l.y, t, o.at + 0.05, o.c, { r: 16, len: 14, n: 8 });
        });
      });
    });
  };

  // ---------- process: numbered step cards joined by traces; a signal passes from step to step ----------
  S.process = (L, s, api) => {
    const gr = ground(L, s), g0 = R.g0(), acc = R.accent(s), T0 = s.t0, hd = header(g0, s, gr);
    const steps = cap(s, s.steps, 6, 'process steps'), n = steps.length;
    if (!n) { api.addFn(L, T0, (g, t) => hd.draw(g, t)); return; }
    const snake = s.layout === 'snake' || (s.layout !== 'row' && n >= 5), perRow = snake ? Math.ceil(n / 2) : n, rows = snake ? 2 : 1;
    const gap = perRow >= 4 ? 48 : 80, cw = (X1 - X0 - gap * (perRow - 1)) / perRow, pad = 30;
    const cols = steps.map((_, i) => sCol(i, n, s));
    const card = steps.map((st, i) => {
      const iw = cw - pad * 2, ti = fit(g0, s, st.title || '', 800, snake ? 44 : 50, 30, iw, 2, `step ${i + 1} title`);
      const tx = st.text ? fit(g0, s, st.text, 500, snake ? 32 : 36, 24, iw, snake ? 2 : 4, `step ${i + 1} text`) : null;
      return { st, ti, tx, h: 0 };
    });
    // one title size and one text size for every step (the smallest any step needs), so the row reads as a set
    const tSz = Math.min(...card.map((c) => c.ti.size)), xSz = Math.min(...card.filter((c) => c.tx).map((c) => c.tx.size), 99);
    card.forEach((c, i) => { const iw = cw - pad * 2; c.ti = fit(g0, s, c.st.title || '', 800, tSz, tSz, iw, 2, `step ${i + 1} title`);
      if (c.tx) c.tx = fit(g0, s, c.st.text, 500, xSz, xSz, iw, snake ? 2 : 4, `step ${i + 1} text`);
      c.h = 100 + hOf(c.ti, 1.06) + (c.tx ? 16 + hOf(c.tx, 1.25) : 0) + 40; });
    const ch = Math.max(...card.map((c) => c.h)), rowGap = snake ? 90 : 0, top = hd.bottom + 70, avail = Y1 - top, blockH = ch * rows + rowGap * (rows - 1);
    const by = top + Math.max(0, (avail - blockH) / 2); if (blockH > avail + 20) warn(s, 'process cards are tall; shorten step text');
    card.forEach((c, i) => { const r = snake && i >= perRow ? 1 : 0, k = r ? perRow - 1 - (i - perRow) : i; c.x = X0 + k * (cw + gap); c.y = by + r * (ch + rowGap); c.r = r; c.k = k; });
    const tms = inc(spreadIn(s, steps), 0.3);
    const midY = (c) => c.y + Math.min(ch / 2, 120);
    // connectors j -> j+1
    const links = card.slice(1).map((c, j) => { const a = card[j]; if (a.r !== c.r) return [[a.x + cw / 2, a.y + ch + 6], [a.x + cw / 2, c.y - 6]];
      return a.r === 0 ? [[a.x + cw + 6, midY(a)], [c.x - 6, midY(c)]] : [[a.x - 6, midY(a)], [c.x + cw + 6, midY(c)]]; });
    const inP = [[-30, midY(card[0]) + 60], [40, midY(card[0]) + 60], [100, midY(card[0])], [X0 - 6, midY(card[0])]];
    const last = card[n - 1], outP = last.r === 0 ? [[last.x + cw + 6, midY(last)], [W + 30, midY(last)]] : null;
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      const settled = tms[n - 1] + 0.5;
      // entry trace into step 1
      const fi = E.p3o(R.prog(t, tms[0] - 0.45, 0.45)); R.trace(g, inP, fi, { w: 4, color: cols[0], pad: 'none' }); if (fi > 0 && fi < 1) { const p = R.pointAt(inP, fi); headDot(g, p[0], p[1], gr.dark ? '#FFF' : acc, gr, 0.8); }
      links.forEach((P, j) => { const at = tms[j + 1], f = E.p3o(R.prog(t, at - 0.42, 0.42));
        R.trace(g, P, f, { w: 4, colors: [cols[j], cols[j + 1]], pad: 'none', start: f > 0 ? 'ring' : 'none', padR: 7 });
        if (f > 0 && f < 1) { const p = R.pointAt(P, f); headDot(g, p[0], p[1], gr.dark ? '#FFF' : acc, gr, 0.8); }
        if (t > settled) R.pulse(g, P, ((t - settled) / 1.6 - j * 0.35 + 10) % 1, { color: gr.dark ? '#FFFFFF' : R.mix(cols[j + 1], '#FFFFFF', 0.4), w: 4, len: 50 }); });
      if (outP) R.trace(g, outP, E.p3o(R.prog(t, settled - 0.2, 0.5)), { w: 4, color: cols[n - 1], pad: 'none', alpha: 0.7 });
      card.forEach((c, i) => {
        const at = tms[i], col = cols[i], active = t >= at && (i === n - 1 || t < tms[i + 1]);
        R.pop(g, t, at, c.x + cw / 2, c.y + ch / 2, (g) => {
          R.card(g, c.x, c.y, cw, ch, { fill: gr.bg }); R.card(g, c.x, c.y, cw, ch, { fill: gr.field, stroke: active ? col : gr.fieldLine, width: active ? 4 : 2 });
          // top colour strip as a trace
          g.fillStyle = col; g.fillRect(c.x + 22, c.y, cw * 0.34, 6);
          R.badge(g, c.x + pad + 26, c.y + 56, 30, i + 1, col, { ink: inkOn(col), ringColor: gr.bg });
          if (c.st.icon) R.icon(g, c.st.icon, c.x + cw - pad - 52, c.y + 30, 52, R.textOn(col, gr));
          let y = c.y + 112; drawLines(g, c.ti, c.x + pad, y, gr.ink, 1.06); y += hOf(c.ti, 1.06) + 16; if (c.tx) drawLines(g, c.tx, c.x + pad, y, gr.soft, 1.25);
        }, 0.36);
        if (active && t < settled + 0.1) halo(g, c.x + pad + 26, c.y + 56, 30, col, t - at, 1.2);
        R.spark(g, c.x + pad + 26, c.y + 56, t, at + 0.1, col, { r: 34, len: 18 });
      });
    });
  };

  // ---------- cycle: stages around a ring trace with a dot orbiting it; centre label ----------
  S.cycle = (L, s, api) => {
    const gr = ground(L, s), g0 = R.g0(), acc = R.accent(s), T0 = s.t0, hd = header(g0, s, gr, { lines: 1 });
    const st = cap(s, s.stages, 6, 'cycle stages'), n = st.length;
    if (!n) { api.addFn(L, T0, (g, t) => hd.draw(g, t)); return; }
    const cardW = n >= 5 ? 360 : 410, cols = st.map((_, i) => sCol(i, n, s));
    const cards = st.map((it, i) => { const ti = fit(g0, s, it.title || '', 800, 42, 28, cardW - 140, 1, `stage ${i + 1} title`); const tx = it.text ? fit(g0, s, it.text, 500, 30, 24, cardW - 48, 2, `stage ${i + 1} text`) : null;
      return { it, ti, tx, h: 30 + hOf(ti) + (tx ? 10 + hOf(tx, 1.22) : 0) + 26 }; });
    const chH = Math.max(...cards.map((c) => c.h)), top = hd.bottom + 30 + chH / 2, bot = Y1 - chH / 2, ry = Math.min(250, (bot - top) / 2), cy = (top + bot) / 2, cx = 960, rx = n === 3 ? 470 : 560;
    const ang = (i) => -Math.PI / 2 + (i / n) * TAU, pt = (a) => [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
    const RING = []; for (let k = 0; k <= 160; k++) RING.push(pt(-Math.PI / 2 + (k / 160) * TAU)); const RL = R.plen(RING);
    cards.forEach((c, i) => { const [x, y] = pt(ang(i)); c.cx = x; c.cy = y; });
    const tms = inc(spreadIn(s, st), 0.3), tRing = T0 + 0.35, cen = s.centre || s.center || '';
    const cf = cen ? fit(g0, s, cen, 800, 72, 40, rx * 0.9, 2, 'centre') : null, csf = s.centreSub ? fit(g0, s, s.centreSub, 500, 34, 24, rx * 0.85, 2, 'centreSub') : null;
    const settled = tms[n - 1] + 0.4, period = Math.max(3.2, n * 0.9);
    // the orbit: before every stage has landed, the dot hops to each stage on its cue; afterwards it loops
    const Ks = [[tRing + 0.6, 0]]; tms.forEach((tm, i) => { if (i === 0) { Ks.push([tm, 0]); return; } const tr = Math.min(0.6, Math.max(0.2, tm - Ks[Ks.length - 1][0])); Ks.push([tm - tr, (i - 1) / n], [tm, i / n]); });
    const orbitU = (t) => (t < settled ? kf(t, Ks) : ((n - 1) / n + (t - settled) / period) % 1);
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      // ring: a double trace that draws on clockwise
      const f = E.p3o(R.prog(t, tRing, 0.9));
      g.save(); g.globalAlpha *= 0.5; R.trace(g, RING.map(([x, y]) => [cx + (x - cx) * 1.035, cy + (y - cy) * 1.06]), f, { w: 2, color: C.lilac, pad: 'none' }); g.restore();
      if (f > 0) { g.save(); g.lineWidth = 7; g.lineCap = 'round'; for (let k = 0; k < n; k++) { const a0 = k / n, a1 = (k + 1) / n; if (f <= a0) break;
        const P = RING.slice(Math.floor(a0 * 160), Math.ceil(Math.min(f, a1) * 160) + 1); g.strokeStyle = cols[k]; g.beginPath(); P.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } g.restore(); }
      // direction chevrons midway between stages
      if (f >= 1) for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, p = R.pointAt(RING, u, RL), q = R.pointAt(RING, u + 0.004, RL), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
        g.save(); g.translate(p[0], p[1]); g.rotate(a); g.strokeStyle = gr.bg; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-6, -9); g.lineTo(4, 0); g.lineTo(-6, 9); g.stroke(); g.restore(); }
      // orbiting dot
      if (t > tRing + 0.6) { const u = orbitU(t), p = R.pointAt(RING, u, RL); R.pulse(g, RING, cl(u + 0.02, 0.001, 0.999), { L: RL, color: gr.dark ? '#FFFFFF' : R.mix(acc, '#FFFFFF', 0.3), w: 5, len: 140 }); headDot(g, p[0], p[1], gr.dark ? '#FFFFFF' : C.navy, gr, 0.9); }
      // centre
      if (cf) R.rise(g, t, R.cue(s, s.centreCue, tRing + 0.3), (g) => { const hh = hOf(cf, 1.04) + (csf ? 14 + hOf(csf, 1.2) : 0); let y = cy - hh / 2; drawLines(g, cf, cx, y, gr.ink, 1.04, 'center'); y += hOf(cf, 1.04) + 14; if (csf) drawLines(g, csf, cx, y, gr.soft, 1.2, 'center'); }, 24);
      // stage cards
      cards.forEach((c, i) => {
        const at = tms[i], col = cols[i], x = c.cx - cardW / 2, y = c.cy - chH / 2;
        const lit = t >= settled ? Math.abs(((orbitU(t) * n) % n) - i) < 0.3 || Math.abs(((orbitU(t) * n) % n) - i - n) < 0.3 : t >= at && (i === n - 1 || t < tms[i + 1]);
        R.pop(g, t, at, c.cx, c.cy, (g) => {
          R.card(g, x, y, cardW, chH, { fill: gr.bg, notch: 20 }); R.card(g, x, y, cardW, chH, { fill: gr.field, stroke: lit ? col : gr.fieldLine, width: lit ? 4 : 2, notch: 20 });
          R.badge(g, x + 46, y + 30 + c.ti.size * 0.45, 24, i + 1, col, { ink: inkOn(col), ringColor: gr.bg });
          let yy = y + 30; drawLines(g, c.ti, x + 84, yy, gr.ink); yy += hOf(c.ti) + 10; if (c.tx) drawLines(g, c.tx, x + 26, yy, gr.soft, 1.22);
          if (c.it.icon) R.icon(g, c.it.icon, x + cardW - 58, y + 24, 36, R.textOn(col, gr));
        }, 0.36);
        R.spark(g, c.cx, c.cy - chH / 2, t, at + 0.05, col, { r: 30, len: 18 });
      });
    });
  };

  // ---------- funnel: stages narrowing by value, counts per stage, particles falling through and dropping out ----------
  S.funnel = (L, s, api) => {
    const gr = ground(L, s), g0 = R.g0(), T0 = s.t0, hd = header(g0, s, gr);
    const st = cap(s, s.stages, 6, 'funnel stages'), n = st.length;
    if (!n) { api.addFn(L, T0, (g, t) => hd.draw(g, t)); return; }
    const vals = st.map((x) => Math.max(0, parseFloat(String(x.value).replace(/[^\d.-]/g, '')) || 0)), vmax = Math.max(1e-9, ...vals);
    const LW = 440, cx = 1190, maxW = 2 * (X1 - cx), top = hd.bottom + 60, rowH = Math.min(140, (Y1 - top) / n), barH = Math.round(rowH * 0.62), y0 = top + Math.max(0, (Y1 - top - rowH * n) / 2);
    const cols = st.map((_, i) => sCol(i, n, s));
    const rows = st.map((it, i) => { const w = Math.max(36, maxW * vals[i] / vmax), y = y0 + rowH * i + (rowH - barH) / 2;
      const lf = fit(g0, s, it.label || '', 700, 38, 26, LW, 2, `stage ${i + 1} label`), disp = it.display ?? (it.value != null ? Number(vals[i]).toLocaleString('en-CA') : '');
      const rate = s.rates && i > 0 && vals[i - 1] > 0 ? Math.round(100 * vals[i] / vals[i - 1]) + '% of previous' : '', note = it.note || '';
      return { it, w, y, lf, disp, rate, note }; });
    const tms = inc(spreadIn(s, st), 0.25), N = 70, Tf = 3.4, yTop = rows[0].y, yBot = rows[n - 1].y + barH;
    const P = []; for (let k = 0; k < N; k++) P.push({ r: R.hash(k * 3.1 + 1), xr: R.hash(k * 5.7 + 2) - 0.5, ph: R.hash(k * 9.3 + 3), side: R.hash(k * 1.9) < 0.5 ? -1 : 1 });
    const widthAt = (y) => { for (let i = 0; i < n; i++) { const r = rows[i]; if (y < r.y) return i === 0 ? r.w : lerp(rows[i - 1].w, r.w, (y - rows[i - 1].y - barH) / Math.max(1, r.y - rows[i - 1].y - barH)); if (y <= r.y + barH) return r.w; } return rows[n - 1].w; };
    const rowAt = (y) => { for (let i = n - 1; i >= 0; i--) if (y >= rows[i].y - (rows[i].y - (i ? rows[i - 1].y + barH : rows[i].y))) return i; return 0; };
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      rows.forEach((r, i) => {
        const at = tms[i], col = cols[i], u = E.p3o(R.prog(t, at, 0.55)); if (u <= 0) return;
        // connector to the next stage (the funnel's taper)
        if (i < n - 1 && t >= tms[i + 1]) { const nx = rows[i + 1], v = E.p3o(R.prog(t, tms[i + 1], 0.5)), w2 = nx.w * v; g.save(); g.fillStyle = R.rgba(col, gr.dark ? 0.2 : 0.12); g.beginPath();
          g.moveTo(cx - r.w / 2, r.y + barH); g.lineTo(cx + r.w / 2, r.y + barH); g.lineTo(cx + w2 / 2, nx.y); g.lineTo(cx - w2 / 2, nx.y); g.closePath(); g.fill(); g.restore(); }
        // the bar: a thick trace that grows from the centre, ring pads at both ends
        const w = r.w * u; R.rr(g, cx - w / 2, r.y, w, barH, Math.min(barH / 2, 20)); g.fillStyle = col; g.fill();
        // label column, wired to the bar
        R.rise(g, t, at, (g) => { const hh = hOf(r.lf, 1.06) + (r.rate || r.note ? 34 : 0); let y = r.y + barH / 2 - hh / 2; drawLines(g, r.lf, X0, y, gr.ink, 1.06); y += hOf(r.lf, 1.06) + 30;
          if (r.rate || r.note) R.text(g, R.ellipsize(g0, [r.note, r.rate].filter(Boolean).join(' · ').toUpperCase(), R.mono(24, 600), LW), X0, y, R.mono(24, 600), gr.soft, { tracking: 0.1 }); }, 18);
        R.trace(g, [[X0 + LW + 20, r.y + barH / 2], [cx - w / 2 - 14, r.y + barH / 2]], E.p3o(R.prog(t, at + 0.1, 0.45)), { w: 2.5, color: col, start: 'ring', pad: 'ring', padR: 6, alpha: 0.8 });
      });
      // particles: each has a rank; it falls through every stage whose share it is under, then drifts out sideways
      const tP = tms[0] + 0.5; if (t > tP) { g.save();
        for (const p of P) { const ph = ((t - tP) / Tf + p.ph) % 1, y = lerp(yTop - 10, yBot + 10, ph); if ((t - tP) / Tf + p.ph < 1) continue;
          let dead = -1; for (let i = 0; i < n; i++) if (p.r >= vals[i] / vmax) { dead = i; break; }
          const j = rowAt(y); if (t < tms[j]) continue;
          const wy = widthAt(y); let x = cx + p.xr * wy * 0.86, a = 1, col = '#FFFFFF';
          if (dead >= 0 && y > rows[dead].y - 4) { const d = y - rows[dead].y + 4, k = cl(d / 120); if (k >= 1) continue; x = cx + (p.xr * widthAt(rows[dead].y - 6) * 0.86) + p.side * (rows[dead].w / 2 + 40) * E.p2o(k) * 1.1 + p.side * 60 * k; a = 1 - k; col = cols[Math.max(0, dead - 1)]; }
          g.globalAlpha = a * 0.95; g.fillStyle = col; g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fill(); }
        g.restore(); }
      // counts on top: inside the bar when they fit, else to the right
      rows.forEach((r, i) => { const at = tms[i], col = cols[i], u = E.p3o(R.prog(t, at, 0.55)); if (u <= 0 || r.disp === '') return; const w = r.w * u;
        const txt = R.count(r.disp, R.prog(t, at + 0.05, 0.8)), f = R.font(800, Math.min(56, barH * 0.62)), tw = R.measure(g, r.disp, f), inside = r.w > tw + 60;
        R.text(g, txt, inside ? cx : cx + w / 2 + 24, r.y + barH / 2 + Math.min(56, barH * 0.62) * 0.36, f, inside ? inkOn(col) : gr.ink, { align: inside ? 'center' : 'left' }); });
    });
  };

  // ---------- journey: touchpoints along a path, a mood curve above, the pain point flagged in coral ----------
  S.journey = (L, s, api) => {
    const gr = ground(L, s), g0 = R.g0(), acc = R.accent(s), T0 = s.t0, hd = header(g0, s, gr);
    const tp = cap(s, s.touchpoints, 7, 'journey touchpoints'), n = tp.length;
    if (!n) { api.addFn(L, T0, (g, t) => hd.draw(g, t)); return; }
    const xa = n === 1 ? 960 : 330, xb = n === 1 ? 960 : 1650, sp = n > 1 ? (xb - xa) / (n - 1) : 800, lw = Math.min(380, sp - 24), pathY = 732;
    const xs = tp.map((_, i) => (n === 1 ? 960 : xa + sp * i));
    const labs = tp.map((it, i) => ({ lf: fit(g0, s, it.label || '', 700, 32, 24, lw, 2, `touchpoint ${i + 1} label`), tf: it.text ? fit(g0, s, it.text, 500, 26, 24, lw, 1, `touchpoint ${i + 1} text`) : null }));
    const cTop = hd.bottom + 110, cBot = pathY - 86, score = (it) => cl(+it.score || 0, -2, 2), ys = tp.map((it) => lerp(cBot, cTop, (score(it) + 2) / 4)), yMid = (cTop + cBot) / 2;
    const moodCol = (v) => (v >= 1 ? C.green : v <= -1 ? C.coral : C.yellow);
    // a smooth mood curve through the points (Catmull-Rom, sampled)
    const CP = []; if (n === 1) CP.push([xs[0], ys[0]]); else for (let i = 0; i < n - 1; i++) { const p0 = [xs[Math.max(0, i - 1)], ys[Math.max(0, i - 1)]], p1 = [xs[i], ys[i]], p2 = [xs[i + 1], ys[i + 1]], p3 = [xs[Math.min(n - 1, i + 2)], ys[Math.min(n - 1, i + 2)]];
      for (let k = 0; k < 24; k++) { const u = k / 24, u2 = u * u, u3 = u2 * u; CP.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u3))); } }
    if (n > 1) CP.push([xs[n - 1], ys[n - 1]]);
    const tms = inc(spreadIn(s, tp), 0.3);
    const Ks = [[T0 + 0.2, -30]]; xs.forEach((x, i) => { const tr = Math.min(0.55, Math.max(0.2, tms[i] - Ks[Ks.length - 1][0])); Ks.push([tms[i] - tr, Ks[Ks.length - 1][1]], [tms[i], x]); }); Ks.push([tms[n - 1] + 0.3, xs[n - 1]], [tms[n - 1] + 0.9, X1]);
    const curveY = (x) => { for (let k = 1; k < CP.length; k++) if (CP[k][0] >= x) { const a = CP[k - 1], b = CP[k]; return lerp(a[1], b[1], (x - a[0]) / Math.max(1e-6, b[0] - a[0])); } return CP[CP.length - 1][1]; };
    const faint = gr.dark ? 'rgba(255,255,255,0.18)' : 'rgba(2,44,76,0.16)';
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      const hx = kf(t, Ks), settled = Ks[Ks.length - 1][0];
      // scale: neutral line and optional end labels
      const su = E.p3o(R.prog(t, T0 + 0.3, 0.6)); if (su > 0) { g.save(); g.strokeStyle = faint; g.lineWidth = 2; g.setLineDash([8, 10]); g.beginPath(); g.moveTo(X0, yMid); g.lineTo(X0 + (X1 - X0) * su, yMid); g.stroke(); g.restore(); }
      if (s.scaleTop) R.rise(g, t, T0 + 0.4, (g) => R.text(g, String(s.scaleTop).toUpperCase(), X0, cTop + 8, R.mono(24, 600), R.textOn(C.green, gr), { tracking: 0.12 }), 12);
      if (s.scaleBottom) R.rise(g, t, T0 + 0.45, (g) => R.text(g, String(s.scaleBottom).toUpperCase(), X0, cBot + 8, R.mono(24, 600), R.textOn(C.coral, gr), { tracking: 0.12 }), 12);
      // the path (a trace from the left edge) and the curve, both drawn up to the walker
      g.save(); g.lineCap = 'round'; g.strokeStyle = gr.dark ? 'rgba(255,255,255,0.55)' : 'rgba(2,44,76,0.45)'; g.lineWidth = 5; g.beginPath(); g.moveTo(-30, pathY); g.lineTo(Math.max(-30, hx), pathY); g.stroke(); g.restore();
      if (hx >= X1 - 1) R.pad(g, X1, pathY, 9, gr.soft, { fill: gr.bg });
      const cx1 = Math.min(hx, xs[n - 1]); if (n > 1 && cx1 > xs[0]) {
        const pts = CP.filter((p) => p[0] <= cx1); pts.push([cx1, curveY(cx1)]);
        const lg = g.createLinearGradient(0, cTop, 0, cBot); lg.addColorStop(0, C.green); lg.addColorStop(0.5, C.yellow); lg.addColorStop(1, C.coral);
        g.save(); g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineTo(cx1, yMid); g.lineTo(xs[0], yMid); g.closePath(); g.fillStyle = lg; g.globalAlpha = gr.dark ? 0.16 : 0.12; g.fill(); g.restore();
        g.save(); g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = lg; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); g.restore();
        if (t > settled) R.pulse(g, CP, ((t - settled) / 3) % 1, { color: '#FFFFFF', w: 4, len: 120, alpha: 0.9 });
      }
      // touchpoints
      tp.forEach((it, i) => {
        const x = xs[i], at = tms[i], v = score(it), mc = it.pain ? C.coral : moodCol(v), y = ys[i], lb = labs[i]; if (t < at - 0.05) return;
        R.trace(g, [[x, pathY - 14], [x, y + 20]], E.p3o(R.prog(t, at, 0.3)), { w: 2, color: faint, pad: 'none', dash: [5, 7] });
        R.pop(g, t, at - 0.05, x, pathY, (g) => R.pad(g, x, pathY, 13, it.pain ? C.coral : (gr.dark ? C.white : C.navy), { fill: it.pain ? C.coral : gr.bg, width: 5 }), 0.3);
        // mood marker: up chevron (good), dash (neutral), down chevron (bad)
        R.pop(g, t, at + 0.12, x, y, (g) => { const r = it.pain ? 26 : 20; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = mc; g.fill(); g.lineWidth = 4; g.strokeStyle = gr.bg; g.stroke();
          g.strokeStyle = inkOn(mc) === C.white ? '#FFFFFF' : C.navy; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); const k = r * 0.38;
          if (v >= 1) { g.moveTo(x - k, y + k * 0.5); g.lineTo(x, y - k * 0.6); g.lineTo(x + k, y + k * 0.5); } else if (v <= -1) { g.moveTo(x - k, y - k * 0.5); g.lineTo(x, y + k * 0.6); g.lineTo(x + k, y - k * 0.5); } else { g.moveTo(x - k, y); g.lineTo(x + k, y); } g.stroke(); }, 0.34);
        if (it.pain) { halo(g, x, y, 26, C.coral, t - at, 1.3);
          // flag: a pole up from the marker with a coral pennant carrying the note
          const fy = Math.max(hd.bottom + 22, y - 118), note = it.note || '', f = R.font(700, 28), nw = note ? Math.min(420, R.measure(g, note, f) + 36) : 54, fx = x + nw + 10 > X1 ? x - nw - 4 : x + 4;
          R.rise(g, t, at + 0.3, (g) => { g.strokeStyle = C.coral; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 28); g.lineTo(x, fy); g.stroke();
            R.rr(g, fx, fy, nw, 48, 8); g.fillStyle = C.coral; g.fill(); if (note) R.text(g, R.ellipsize(g, note, f, nw - 36), fx + 18, fy + 34, f, C.navy); }, 16);
        }
        R.rise(g, t, at + 0.05, (g) => { let yy = pathY + 30; drawLines(g, lb.lf, x, yy, it.pain ? R.textOn(C.coral, gr) : gr.ink, 1.08, 'center'); yy += hOf(lb.lf, 1.08) + 6; if (lb.tf) drawLines(g, lb.tf, x, yy, gr.soft, 1.2, 'center'); }, 14);
      });
      if (hx > -30 && hx < X1 - 2) { headDot(g, hx, pathY, gr.dark ? '#FFFFFF' : acc, gr, 0.85); if (n > 1 && hx >= xs[0] && hx <= xs[n - 1]) headDot(g, hx, curveY(hx), gr.dark ? '#FFFFFF' : C.navy, gr, 0.7); }
    });
  };

  // ---------- agent-loop: goal → plan → act (tools) → check → person approves → done ----------
  S['agent-loop'] = (L, s, api) => {
    const gr = ground(L, s), g0 = R.g0(), acc = R.accent(s), T0 = s.t0, hd = header(g0, s, gr, { lines: 1 });
    const NM = Object.assign({ goal: 'Goal', plan: 'Plan', act: 'Act', check: 'Check', gate: 'Approve', done: 'Done' }, s.names || {});
    const COLS = { goal: C.purple, plan: C.blue, act: C.pink, check: C.orange, gate: C.maroon, done: C.green };
    const keys = ['goal', 'plan', 'act', 'check', 'gate', 'done'].filter((k) => s[k]), n = keys.length;
    if (!n) { api.addFn(L, T0, (g, t) => hd.draw(g, t)); return; }
    const tools = cap(s, s.tools, 5, 'agent tools'), gap = n >= 6 ? 26 : 48, w = (X1 - X0 - gap * (n - 1)) / n, pad = 22;
    const nodes = keys.map((k, i) => { const f = fit(g0, s, s[k], 600, 34, 26, w - pad * 2, 4, `${k} text`); const nm = R.ellipsize(g0, String(NM[k]).toUpperCase(), R.mono(24, 600), w - pad * 2 - (k === 'act' ? 50 : 0));
      return { k, f, nm, x: X0 + i * (w + gap), col: COLS[k], h: 0 }; });
    const nh = Math.max(...nodes.map((o) => 78 + hOf(o.f, 1.22) + 30)), toolsH = tools.length ? 30 + tools.length * 56 : 0, loopH = s.retry && keys.includes('plan') && keys.includes('check') ? 110 : 0;
    const top = hd.bottom + 50 + loopH, avail = Y1 - top, ny = top + Math.max(0, (avail - nh - toolsH) / 2);
    if (nh + toolsH > avail + 10) warn(s, 'agent-loop: text or tools too tall');
    const cue = { goal: s.goalCue, plan: s.planCue, act: s.actCue, check: s.checkCue, gate: s.gateCue, done: s.doneCue };
    const tms = inc(spreadIn(s, keys.map((k) => ({ cue: cue[k] }))), 0.35);
    const iOf = (k) => keys.indexOf(k), midY = ny + nh / 2;
    const links = nodes.slice(1).map((o, j) => [[nodes[j].x + w + 4, midY], [o.x - 4, midY]]);
    const act = nodes.find((o) => o.k === 'act'), tIn = act ? tms[iOf('act')] : 0;
    const toolP = act ? tools.map((tl, k) => { const y = ny + nh + 34 + k * 56 + 22, x = act.x + 30; return { tl, y, P: [[act.x + 18, ny + nh], [act.x + 18, y], [x, y]], f: R.ellipsize(g0, String(tl), R.mono(24, 600), w + gap - 44) }; }) : [];
    const pl = nodes.find((o) => o.k === 'plan'), ck = nodes.find((o) => o.k === 'check'), loopY = ny - 60;
    const loopP = loopH ? [[ck.x + w / 2, ny - 4], [ck.x + w / 2, loopY], [pl.x + w / 2, loopY], [pl.x + w / 2, ny - 4]] : null, tRetry = loopP ? R.cue(s, s.retryCue, (tms[iOf('check')] + (tms[iOf('check') + 1] || tms[iOf('check')] + 1)) / 2) : 0;
    const settled = tms[n - 1] + 0.5;
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      // links: a signal hops from node to node on each cue
      links.forEach((P, j) => { const at = tms[j + 1], f = E.p3o(R.prog(t, at - 0.4, 0.4));
        R.trace(g, P, f, { w: 4, colors: [nodes[j].col, nodes[j + 1].col], pad: 'none', start: f > 0 ? 'ring' : 'none', padR: 7 });
        if (f > 0 && f < 1) { const p = R.pointAt(P, f); headDot(g, p[0], p[1], gr.dark ? '#FFF' : acc, gr, 0.8); }
        if (t > settled) R.pulse(g, P, ((t - settled) / 1.4 - j * 0.3 + 10) % 1, { color: gr.dark ? '#FFFFFF' : R.mix(nodes[j + 1].col, '#FFFFFF', 0.4), w: 4, len: 40 }); });
      // the loop back from check to plan (with its note)
      if (loopP) { const f = E.p3o(R.prog(t, tRetry - 0.1, 0.6)); R.trace(g, loopP, f, { w: 3, color: C.coral, pad: 'none', dash: [10, 8] });
        if (f >= 1) { const e = loopP[3]; g.save(); g.fillStyle = C.coral; g.beginPath(); g.moveTo(e[0] - 11, e[1] - 16); g.lineTo(e[0] + 11, e[1] - 16); g.lineTo(e[0], e[1]); g.closePath(); g.fill(); g.restore(); }
        if (t > tRetry && t < tRetry + 1) R.pulse(g, loopP, (t - tRetry) / 1, { color: C.coral, w: 5, len: 80 });
        R.rise(g, t, tRetry + 0.1, (g) => { const f = R.font(700, 28), txt = R.ellipsize(g, s.retry, f, (ck.x - pl.x) - 40), mx = (pl.x + ck.x + w) / 2, tw = R.measure(g, txt, f) + 36;
          R.rr(g, mx - tw / 2, loopY - 24, tw, 48, 24); g.fillStyle = gr.bg; g.fill(); g.strokeStyle = C.coral; g.lineWidth = 2.5; g.stroke(); R.text(g, txt, mx, loopY + 10, f, R.textOn(C.coral, gr), { align: 'center' }); }, -12); }
      // tools hang off the act node
      toolP.forEach((o, k) => { const at = tIn + 0.25 + k * 0.12; R.trace(g, o.P, E.p3o(R.prog(t, at, 0.3)), { w: 2.5, color: C.pink, pad: 'none' });
        R.pop(g, t, at + 0.15, o.P[2][0] + 60, o.y, (g) => { const f = R.mono(24, 600), tw = Math.min(w + gap - 10, R.measure(g, o.f, f) + 34); R.rr(g, o.P[2][0], o.y - 22, tw, 44, 10); g.fillStyle = gr.bg; g.fill(); g.fillStyle = R.rgba(C.pink, gr.dark ? 0.24 : 0.14); g.fill(); g.strokeStyle = C.pink; g.lineWidth = 2; g.stroke();
          R.text(g, o.f, o.P[2][0] + 17, o.y + 8, f, gr.ink); }, 0.3); });
      // nodes
      let activeI = -1; for (let i = 0; i < n; i++) if (t >= tms[i]) activeI = i;
      nodes.forEach((o, i) => {
        const at = tms[i], active = i === activeI, past = i < activeI, isGate = o.k === 'gate', col = o.col;
        R.pop(g, t, at, o.x + w / 2, midY, (g) => {
          R.card(g, o.x, ny, w, nh, { fill: gr.bg, notch: 22 });
          R.card(g, o.x, ny, w, nh, { fill: isGate ? R.rgba(C.maroon, gr.dark ? 0.3 : 0.08) : gr.field, stroke: active || isGate ? col : gr.fieldLine, width: active ? 5 : isGate ? 3 : 2, notch: 22 });
          if (isGate) { g.save(); g.setLineDash([8, 7]); R.card(g, o.x + 9, ny + 9, w - 18, nh - 18, { stroke: R.rgba(C.maroon, 0.7), width: 2, notch: 16 }); g.restore(); }
          R.pad(g, o.x + pad + 8, ny + 40, 9, col, { fill: past || active ? col : gr.bg, width: 3.5 });
          R.text(g, o.nm, o.x + pad + 28, ny + 49, R.mono(24, 600), R.textOn(col, gr), { tracking: 0.1 });
          
          drawLines(g, o.f, o.x + pad, ny + 78, gr.ink, 1.22);
        }, 0.36);
        if (active && t < settled + 2) halo(g, o.x + pad + 8, ny + 40, 12, col, t - at, 1.1);
        R.spark(g, o.x + w / 2, ny, t, at + 0.08, col, { r: 28, len: 16 });
        if (isGate) R.rise(g, t, at + 0.15, (g) => { const lbl = s.gateLabel || 'Human in the loop'; pill(g, lbl, o.x + w / 2, ny + nh + 34, C.maroon, C.white, 24); }, -10);
      });
    });
  };

  // ---------- countdown: a date and a number on rolling flip tiles, or value/unit pairs like a clock ----------
  S.countdown = (L, s, api) => {
    const gr = ground(L, s), g0 = R.g0(), acc = R.accent(s), T0 = s.t0, hd = header(g0, s, gr, { lines: 1 });
    const pairs = s.units && s.units.length ? cap(s, s.units, 4, 'countdown units') : (s.value != null ? [{ value: s.value, unit: s.unit || '' }] : []);
    const single = !(s.units && s.units.length), G = pairs.length;
    const tDate = R.cue(s, s.dateCue, T0 + 0.3), tVal = R.cue(s, s.valueCue, T0 + 0.6), tNote = R.cue(s, s.noteCue, tVal + 1.0);
    const chars = pairs.map((p) => String(p.value ?? '').slice(0, 6)), D = chars.reduce((a, c) => a + c.length, 0);
    const date = s.date || '', df = date ? fit(g0, s, date, 800, 72, 48, 1400, 1, 'date') : null, note = s.note ? fit(g0, s, s.note, 500, 42, 30, 1300, 2, 'note') : null;
    // tile geometry
    const unitF = single && pairs[0] && pairs[0].unit ? fit(g0, s, pairs[0].unit, 800, 92, 56, 640, 2, 'unit') : null;
    const tGap = 20, grpGap = 90; let tw = single ? Math.min(230, (1500 - (unitF ? unitF.w + 60 : 0) - tGap * (D - 1)) / Math.max(1, D)) : Math.min(200, (1560 - grpGap * (G - 1) - tGap * (D - G)) / Math.max(1, D));
    tw = Math.max(90, tw); const th = Math.round(tw * 1.36), dfont = R.font(900, tw * 1.02);
    const rowW = D * tw + (D - G) * tGap + (G - 1) * grpGap + (single && unitF ? 60 + unitF.w : 0);
    const blockH = (df ? 110 : 0) + th + (single ? 0 : 70) + (note ? 40 + hOf(note, 1.2) : 0), top = Math.max(hd.bottom + 40, 120), by = top + Math.max(0, (Y1 - top - blockH) / 2);
    const dateY = by, tileY = by + (df ? 110 : 0), x0 = 960 - rowW / 2;
    const tiles = []; let x = x0; pairs.forEach((p, gi) => { [...chars[gi]].forEach((ch, k) => { tiles.push({ ch, x, gi, k }); x += tw + tGap; }); x += grpGap - tGap; });
    const groupX = pairs.map((_, gi) => { const ts = tiles.filter((o) => o.gi === gi); return ts.length ? [ts[0].x, ts[ts.length - 1].x + tw] : [x0, x0]; });
    const unitX = single && tiles.length ? tiles[tiles.length - 1].x + tw + 60 : 0;
    const tileFill = gr.dark ? '#0E3557' : C.navy, busY = tileY + th + 42;
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      if (df) R.rise(g, t, tDate, (g) => { const w = df.w, cx = 960; drawLines(g, df, cx + 0, dateY, R.textOn(C.maroon, gr), 1, 'center'); }, 24);
      // a bus under the tiles: each tile is pinned to it, it runs out to both edges
      const bf = E.p3o(R.prog(t, tVal - 0.25, 0.7));
      if (tiles.length) { R.trace(g, [[-30, busY + 40], [x0 - 120, busY + 40], [x0 - 80, busY], [x0 + rowW / 2, busY]], bf, { w: 4, color: C.purple, pad: 'none' });
        R.trace(g, [[W + 30, busY + 40], [x0 + rowW + 120, busY + 40], [x0 + rowW + 80, busY], [x0 + rowW / 2, busY]], bf, { w: 4, color: C.green, pad: 'none' });
        if (bf >= 1) { const u = ((t - tVal) / 2.4) % 1; R.pulse(g, [[-30, busY + 40], [x0 - 120, busY + 40], [x0 - 80, busY], [x0 + rowW / 2, busY]], u, { color: gr.dark ? '#FFF' : R.mix(C.purple, '#FFF', 0.4), w: 4, len: 90 });
          R.pulse(g, [[W + 30, busY + 40], [x0 + rowW + 120, busY + 40], [x0 + rowW + 80, busY], [x0 + rowW / 2, busY]], (u + 0.5) % 1, { color: gr.dark ? '#FFF' : R.mix(C.green, '#FFF', 0.4), w: 4, len: 90 }); } }
      tiles.forEach((o, i) => {
        const at = tVal + i * 0.07, cxT = o.x + tw / 2;
        R.trace(g, [[cxT, tileY + th], [cxT, busY]], E.p3o(R.prog(t, at, 0.3)), { w: 3, color: R.spec(i / Math.max(1, tiles.length - 1)), pad: 'dot', padR: 6 });
        R.pop(g, t, at, cxT, tileY + th / 2, (g) => {
          R.card(g, o.x, tileY, tw, th, { fill: tileFill, r: 16, notch: tw * 0.14, stroke: gr.dark ? 'rgba(255,255,255,0.22)' : null, width: 2 });
          // odometer: the digit rolls up through 0..9 one or two times, then settles
          g.save(); R.rr(g, o.x, tileY, tw, th, 16); g.clip();
          const base = tileY + th / 2 + tw * 0.37;
          if (/\d/.test(o.ch)) { const d = +o.ch, spins = 1 + (i % 2), u = E.p3o(R.prog(t, at + 0.05, 1.1)), pos = (d + 10 * spins) * u, a = Math.floor(pos), fr = pos - a;
            for (const [v, dy] of [[a % 10, -fr * th], [(a + 1) % 10, (1 - fr) * th]]) if (Math.abs(dy) < th) R.text(g, String(v), cxT, base + dy, dfont, C.white, { align: 'center' }); }
          else R.text(g, o.ch, cxT, base, dfont, C.white, { align: 'center' });
          g.restore();
          // the flip-clock split
          g.fillStyle = gr.dark ? C.night : 'rgba(0,0,0,0.35)'; g.fillRect(o.x, tileY + th / 2 - 2, tw, 4);
          g.fillStyle = R.spec(i / Math.max(1, tiles.length - 1)); g.fillRect(o.x + 16, tileY + th - 8, tw * 0.4, 5);
        }, 0.34);
      });
      if (single && unitF) R.rise(g, t, tVal + tiles.length * 0.07 + 0.3, (g) => drawLines(g, unitF, unitX, tileY + th / 2 - hOf(unitF, 1.02) / 2, gr.ink, 1.02), 24);
      if (!single) pairs.forEach((p, gi) => { if (!p.unit) return; const [a, b] = groupX[gi]; R.rise(g, t, tVal + 0.4 + gi * 0.1, (g) => R.text(g, R.ellipsize(g, String(p.unit).toUpperCase(), R.mono(28, 600), b - a + grpGap - 10), (a + b) / 2, busY + 76, R.mono(28, 600), gr.soft, { align: 'center', tracking: 0.12 }), 14); });
      if (note) R.rise(g, t, tNote, (g) => drawLines(g, note, 960, busY + (single ? 70 : 120), gr.soft, 1.2, 'center'), 20);
    });
  };

  // ---------- phases: before → during → after, a progress trace filling across, the current phase emphasised ----------
  S.phases = (L, s, api) => {
    const gr = ground(L, s), g0 = R.g0(), acc = R.accent(s), T0 = s.t0, hd = header(g0, s, gr, { lines: 1, hi: 84 });
    const ph = cap(s, s.phases, 4, 'phases'), n = ph.length;
    if (!n) { api.addFn(L, T0, (g, t) => hd.draw(g, t)); return; }
    const gap = 40, cw = (X1 - X0 - gap * (n - 1)) / n, pad = 34, cur = s.current != null ? cl(Math.round(+s.current), 1, n) - 1 : -1;
    let busY = (s.headline || s.kicker ? hd.bottom + 70 : 230); const cols = ph.map((_, i) => sCol(i, n, s));
    const cs = ph.map((p, i) => { const iw = cw - pad * 2;
      return { p, nm: p.name ? R.ellipsize(g0, String(p.name).toUpperCase(), R.mono(28, 600), iw) : '', hf: p.headline ? fit(g0, s, p.headline, 800, n >= 4 ? 60 : 72, 40, iw, 3, `phase ${i + 1} headline`) : null,
        tf: p.text ? fit(g0, s, p.text, 500, n >= 4 ? 34 : 40, 24, iw, 4, `phase ${i + 1} text`) : null, x: X0 + i * (cw + gap) }; });
    const tms = inc(spreadIn(s, ph), 0.35), tCur = cur >= 0 ? R.cue(s, s.currentCue, tms[n - 1] + 0.5) : 0;
    const cH = Math.max(...cs.map((c) => 70 + hOf(c.hf, 1.04) + (c.tf ? 22 + hOf(c.tf, 1.25) : 0) + 40)); busY += Math.max(0, (Y1 - 40 - busY - 40 - cH) * 0.4); const cardTop = busY + 40, cardBot = Math.min(Y1, cardTop + cH);
    // fill keys: to the end of each phase as it lands; with a current phase, it ends in the middle of that phase
    const endX = (i) => (i >= n - 1 ? X1 : cs[i].x + cw + gap / 2), Ks = [[T0 + 0.3, X0]];
    tms.forEach((tm, i) => { if (cur >= 0 && i > cur) return; const tx = cur === i ? cs[i].x + cw / 2 : endX(i); Ks.push([Math.max(Ks[Ks.length - 1][0] + 0.05, tm - 0.15), Ks[Ks.length - 1][1]], [tm + 0.45, tx]); });
    const track = gr.dark ? 'rgba(255,255,255,0.14)' : 'rgba(2,44,76,0.1)';
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      const tf0 = E.p3o(R.prog(t, T0 + 0.2, 0.6)); if (tf0 > 0) { g.fillStyle = track; R.rr(g, X0, busY - 7, (X1 - X0) * tf0, 14, 7); g.fill(); }
      const fx = kf(t, Ks); if (fx > X0 + 1) { const lg = g.createLinearGradient(X0, 0, X1, 0); cols.forEach((c, k) => lg.addColorStop(n > 1 ? k / (n - 1) : 0, c)); g.fillStyle = lg; R.rr(g, X0, busY - 7, fx - X0, 14, 7); g.fill();
        headDot(g, fx, busY, gr.dark ? '#FFFFFF' : acc, gr, 0.9); }
      if (t > Ks[Ks.length - 1][0]) R.pulse(g, [[X0, busY], [fx, busY]], ((t - Ks[Ks.length - 1][0]) / 2.4) % 1, { color: '#FFFFFF', w: 5, len: 120 });
      cs.forEach((c, i) => {
        const at = tms[i], col = cols[i], isCur = i === cur, future = cur >= 0 && i > cur;
        // phase boundary pad on the track
        R.pop(g, t, at - 0.1, c.x, busY, (g) => R.pad(g, c.x + (i ? -gap / 2 : 0), busY, 13, col, { fill: fx >= c.x - gap / 2 ? col : gr.bg, width: 5 }), 0.3);
        if (isCur && t >= tCur) { const u = E.p3o(R.prog(t, tCur, 0.45)); g.save(); g.globalAlpha *= u;
          R.card(g, c.x - 6, cardTop - 6, cw + 12, cardBot - cardTop + 12, { fill: R.rgba(col, gr.dark ? 0.16 : 0.08), stroke: col, width: 4, notch: 30 }); g.restore();
          R.pop(g, t, tCur + 0.1, c.x + cw - 90, cardTop - 6, (g) => pill(g, s.currentLabel || 'We are here', Math.min(c.x + cw - 20 - R.measure(g, String(s.currentLabel || 'We are here'), R.mono(22, 600), 0.12, true) / 2 - 15, X1 - 140), cardTop - 6, C.maroon, C.white, 22), 0.3);
          halo(g, c.x + (i ? -gap / 2 : 0), busY, 14, col, t - tCur, 1.4); }
        R.rise(g, t, at, (g) => {
          g.globalAlpha *= future ? 0.5 : 1; let y = cardTop + 52, xx = c.x + pad;
          if (c.p.icon && R.icon(g, c.p.icon, xx, y - 34, 40, R.textOn(col, gr))) xx += 54;
          if (c.nm) R.text(g, c.nm, xx, y, R.mono(28, 600), R.textOn(col, gr), { tracking: 0.12 });
          y += 26; if (c.hf) { drawLines(g, c.hf, c.x + pad, y, gr.ink, 1.04); y += hOf(c.hf, 1.04) + 22; }
          if (c.tf) drawLines(g, c.tf, c.x + pad, y, gr.soft, 1.25);
        }, 28, 0.45);
        // chevron between phases
        if (i < n - 1) R.rise(g, t, tms[i + 1] - 0.1, (g) => { const mx = c.x + cw + gap / 2, my = (cardTop + cardBot) / 2; g.strokeStyle = cols[i + 1]; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(mx - 7, my - 14); g.lineTo(mx + 7, my); g.lineTo(mx - 7, my + 14); g.stroke(); }, 0);
      });
    });
  };

  K.addScenes(S);
})();
