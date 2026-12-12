/* goa-agency-story: the narrative and text screens of the Agency 2026 kit, added with GOA_AGENCY.addScenes.
 * Types: bullets, icons, quote, question, definition, myth-fact, compare, checklist, people, chat, picture.
 * Every connection is a circuit trace, every marker a ring pad; things land on their narration cues (a phrase, "phrase#2", or seconds
 * from the scene start); items without a cue spread across the narration. Pure function of t. Nothing is cut silently: dropped items
 * and ellipses push '<scene id>: ...' to window.__kitWarnings.
 */
(function () {
  const K = window.GOA_AGENCY; if (!K) return;
  const R = K.R, C = R.C, E = R.E, cl = R.cl, W = 1920, H = 1080;
  const X0 = 144, X1 = 1776, HEAD_Y = 168, BOTTOM = 900;
  const SP = R.SPECTRUM;
  const G0 = document.createElement('canvas').getContext('2d');
  const TAU = Math.PI * 2;

  // ---------- helpers ----------
  const warn = (s, msg) => { const m = (s.id || s.type) + ': ' + msg; try { const w = window.__kitWarnings || []; if (!w.includes(m)) window.__kitWarnings = w.concat([m]); } catch (e) { /* none */ } };
  const short = (str, n = 40) => { const x = String(str || '').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n - 1) + '…' : x; };
  const capN = (s, arr, n, what) => { const a = Array.isArray(arr) ? arr : []; if (a.length > n) warn(s, `${a.length - n} of ${a.length} ${what} dropped (at most ${n})`); return a.slice(0, n); };
  const obj = (x, k = 'text') => (x && typeof x === 'object' ? x : { [k]: x == null ? '' : String(x) });
  // fit text: largest size hi..lo that wraps into maxLines; past that, ellipsize the last line (with a warning)
  const fit = (s, str, weight, hi, lo, maxW, maxLines, what = 'text', tracking = 0) => {
    str = String(str || ''); const size = R.fitSize(G0, str, weight, hi, lo, maxW, maxLines, tracking), font = R.font(weight, size);
    let lines = R.wrap(G0, str, font, maxW, tracking), cut = false;
    if (lines.length > maxLines) { lines = [...lines.slice(0, maxLines - 1), R.ellipsize(G0, lines.slice(maxLines - 1).join(' '), font, maxW)]; cut = true; }
    lines = lines.map((l) => { if (R.measure(G0, l, font, tracking) > maxW) { cut = true; return R.ellipsize(G0, l, font, maxW); } return l; });
    if (cut) warn(s, `${what} shortened with "…" (${maxLines} line${maxLines > 1 ? 's' : ''} at ${size} px): "${short(str)}"`);
    return { size, font, lines, cut };
  };
  const rgb = (c) => { const m = String(R.mix(c, c, 0)).match(/\d+/g).map(Number); return m; };
  const lum = (c) => { const [r, g, b] = rgb(c).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const inkOn = (c) => (lum(c) > 0.32 ? C.navy : C.white);                     // text on a filled accent
  const tc = (c, gr) => R.textOn(c, gr);                                         // accent as text on this ground
  const colAt = (s, k) => { const a = R.accent(s), i = Math.max(0, SP.indexOf(a)); return SP[(i + k) % SP.length]; };   // named spectrum steps from the accent
  const loopU = (t, at, period, phase = 0) => (t < at ? -1 : (((t - at) / period) + phase) % 1);
  const padFill = (gr) => (gr.dark ? (gr.name === 'navy' ? C.navy : C.night) : (gr.name === 'paper' ? C.paper : C.white));
  const RED = (gr) => (gr.dark ? '#FF7B7B' : '#D3373A'), GREEN = (gr) => (gr.dark ? '#9FD95C' : '#5A9A1C');
  const after = (ats, min, step = 0.12) => ats.map((a, i) => Math.max(a, min + i * step));
  // a scene headline top-left (or at o.x/o.y): fitted, highlight words in the accent, rises on its cue
  function headBlock(s, gr, o = {}) {
    const str = s.headline || ''; if (!str) return null;
    const f = fit(s, str, 800, o.hi || 92, o.lo || 60, o.maxW || 1560, o.lines || 2, 'headline');
    if (f.lines.length > 1 && !f.cut) {   // balance the lines (no one-word orphan): narrow the measure while the line count holds
      let w = o.maxW || 1560; const n0 = f.lines.length; while (w > 600 && R.wrap(G0, str, f.font, w - 20).length === n0) w -= 20; f.lines = R.wrap(G0, str, f.font, w);
    }
    const at = R.cue(s, s.headlineCue, s.t0 + 0.3), lh = f.size * 1.04;
    return { ...f, at, h: f.lines.length * lh, words: f.lines.join(' ').split(' ').length,
      draw: (g, t, x = o.x ?? X0, y = o.y ?? HEAD_Y, col = gr.ink) => R.headline(g, t, s, f.lines, x, y, f.size, col, { at }) };
  }
  // a check mark drawn on as a trace
  const check = (g, cx, cy, r, frac, color, w) => R.trace(g, [[cx - r * 0.42, cy + r * 0.02], [cx - r * 0.1, cy + r * 0.32], [cx + r * 0.44, cy - r * 0.3]], frac, { w, color, pad: 'none' });
  // an image asset (spec.assets id) cropped into a circle
  const assetImg = (api, id) => { if (!id) return null; const a = (api.TL.assets || {})[id]; const im = a && a.src ? api.img(a.src) : null; return im && (im.naturalWidth || im.width) ? im : null; };
  function circleImg(g, im, cx, cy, r) {
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.max(2 * r / iw, 2 * r / ih), dw = iw * k, dh = ih * k;
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip(); g.drawImage(im, cx - dw / 2, cy - r - (dh - 2 * r) * 0.2, dw, dh); g.restore();
  }
  const initials = (name) => String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  // a pill with mono caps text; returns its width
  function pill(g, str, x, y, color, o = {}) {
    const sz = o.size || 24, f = R.mono(sz, 600), w = R.measure(g, str, f, 0.12, true) + sz * 1.3, h = sz * 1.6, xx = o.align === 'right' ? x - w : x;
    g.save(); R.rr(g, xx, y - h / 2, w, h, h / 2); if (o.fill) { g.fillStyle = o.fill; g.fill(); } g.lineWidth = 2; g.strokeStyle = color; g.stroke();
    R.text(g, str, xx + sz * 0.65, y + sz * 0.36, f, o.ink || color, { upper: true, tracking: 0.12 }); g.restore(); return w;
  }
  // a simple person glyph (head + shoulders) for the person side of a chat
  function personGlyph(g, cx, cy, r, color) {
    g.save(); g.fillStyle = color; g.beginPath(); g.arc(cx, cy - r * 0.22, r * 0.3, 0, TAU); g.fill();
    g.beginPath(); g.arc(cx, cy + r * 0.62, r * 0.55, Math.PI, TAU); g.closePath(); g.fill(); g.restore();
  }

  const S = {};

  // ---------- bullets: a headline and 2–6 points on a vertical bus; a signal runs down the bus and lights each ring pad as its point lands ----------
  S.bullets = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), acc = R.accent(s), T0 = s.t0;
    const hd = headBlock(s, gr, { maxW: 1500 });
    const pts = capN(s, s.points || s.items, 6, 'points').map((p) => obj(p)), n = pts.length;
    const top0 = hd ? HEAD_Y + hd.h + 64 : 190, rowH = Math.min(170, (BOTTOM - top0) / Math.max(1, n)), top = hd ? top0 : top0 + (BOTTOM - top0 - n * rowH) / 2, bx = 196, tx = 290, maxW = X1 - tx - 40;
    const linesAt = (z) => (rowH >= z * 2.5 ? 2 : 1); let sz = Math.max(36, Math.min(56, Math.floor(rowH * 0.42) & ~1));
    while (sz > 36 && !pts.every((p) => R.wrap(G0, p.text, R.font(500, sz), maxW).length <= linesAt(sz))) sz -= 2;
    const maxLines = linesAt(sz);
    pts.forEach((p, i) => { p.f = fit(s, p.text, 500, sz, sz, maxW, maxLines, 'point ' + (i + 1)); p.cy = top + rowH * (i + 0.5); p.col = colAt(s, i); });
    const ats = after(R.spread(s, pts), (hd ? hd.at + 0.35 : T0 + 0.45), 0.3);
    const yIn = top - 46, P = [[bx - 70, yIn], [bx - 46, yIn], [bx, yIn + 46], [bx, (pts[n - 1] || { cy: top }).cy]], Lp = R.plen(P), tot = Lp[Lp.length - 1];
    const dAt = pts.map((p) => (Lp[2] + (p.cy - (yIn + 46))) / tot);
    const rr = pts.some((p) => p.icon) ? 30 : 22;
    const front = (t) => { let f = 0; for (let i = 0; i < n; i++) { const prev = i ? dAt[i - 1] : 0, u = E.p3io(R.prog(t, ats[i] - 0.38, 0.38)); if (u <= 0) break; f = prev + (dAt[i] - prev) * u; } return f; };
    api.addFn(L, T0, (g, t) => {
      if (hd) hd.draw(g, t);
      const f = front(t);
      // ghost pads (where points will land) so the bus has somewhere to go
      pts.forEach((p, i) => { if (t < ats[i]) { g.save(); g.globalAlpha *= 0.35 * cl((t - T0 - 0.3) / 0.4); g.setLineDash([5, 6]); R.pad(g, bx, p.cy, rr, gr.soft, { width: 2 }); g.restore(); } });
      R.trace(g, P, Math.max(f, 0.0001 + 0.02 * E.p3o(R.prog(t, T0 + 0.3, 0.3))), { L: Lp, w: 5, colors: [acc, colAt(s, Math.max(1, n - 1))], pad: 'none', start: 'ring', padR: 9 });
      // the travelling signal at the bus front while it moves, then a loop down the bus once every point has landed
      const moving = pts.findIndex((p, i) => t > ats[i] - 0.38 && t < ats[i]);
      if (moving >= 0) R.pulse(g, P, Math.min(0.999, f * 1.0), { L: Lp, color: gr.dark ? '#FFFFFF' : R.mix(acc, '#FFFFFF', 0.5), w: 5, len: 80 });
      const done = n ? ats[n - 1] + 0.5 : T0; const lu = loopU(t, done, 2.4); if (lu >= 0) R.pulse(g, P, lu, { L: Lp, color: gr.dark ? '#FFFFFF' : R.mix(acc, '#FFFFFF', 0.45), w: 4, len: 70 });
      pts.forEach((p, i) => {
        const at = ats[i]; if (t < at) return;
        const u = E.backo(R.prog(t, at, 0.34), 2.2), r = rr * (0.6 + 0.4 * u);
        R.pad(g, bx, p.cy, r, p.col, { fill: padFill(gr), width: 6 });
        if (p.icon) R.icon(g, p.icon, bx - rr * 0.58, p.cy - rr * 0.58, rr * 1.16, tc(p.col, gr), { alpha: cl(u) });
        else { g.beginPath(); g.arc(bx, p.cy, r * 0.42 * cl(u), 0, TAU); g.fillStyle = p.col; g.fill(); }
        R.spark(g, bx, p.cy, t, at, p.col, { r: rr + 6, n: 8, len: 18 });
        // stub from the pad to the text
        R.trace(g, [[bx + rr + 3, p.cy], [tx - 22, p.cy]], E.p3o(R.prog(t, at + 0.05, 0.25)), { w: 3, color: p.col, pad: 'dot', padR: 5 });
        const lh = p.f.size * 1.2, by = p.cy - (p.f.lines.length - 1) * lh / 2 + p.f.size * 0.36;
        R.rise(g, t, at + 0.1, (g) => p.f.lines.forEach((ln, k) => R.text(g, ln, tx, by + k * lh, p.f.font, gr.ink)), 26);
      });
    });
  };

  // ---------- icons: a 2×2, 2×3 or 3×3 grid of feature cards (tinted icon, title, one line), wired to each other by short traces ----------
  S.icons = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0;
    const hd = headBlock(s, gr, { maxW: 1500 });
    const its = capN(s, s.items, 9, 'items').map((x) => obj(x, 'title')), n = its.length;
    const cols = n <= 2 ? Math.max(1, n) : n === 3 ? 3 : n === 4 ? 2 : 3, rows = Math.ceil(n / cols), gap = 48;
    const top = hd ? HEAD_Y + hd.h + 56 : 180, avail = BOTTOM - top, chMax = Math.min(rows === 1 ? 360 : 300, (avail - gap * (rows - 1)) / rows);
    const cw = (X1 - X0 - gap * (cols - 1)) / cols;
    // the card height comes from its content (icon, title, wrapped line, padding), never the other way round. Icon above the text
    // when that fits ("stacked"), else beside it; sizes step down only when even the side layout would not fit.
    const measure = (stacked, tsz, lsz, ic) => {
      const pad = stacked ? 30 : 28, textW = stacked ? cw - pad * 2 : cw - pad * 3 - ic;
      const tl = Math.max(...its.map((it) => R.wrap(G0, it.title, R.font(800, tsz), textW).length)), ll = Math.max(0, ...its.map((it) => it.text ? R.wrap(G0, it.text, R.font(500, lsz), textW).length : 0));
      const block = Math.min(2, tl) * tsz * 1.12 + (ll ? 10 + Math.min(3, ll) * lsz * 1.3 : 0);
      return { stacked, tsz, lsz, ic, pad, textW, need: stacked ? pad + ic + 22 + block + pad : pad * 2 + Math.max(ic, block), ok: tl <= 2 && ll <= 3 };
    };
    let L0 = null;
    for (const st of (cols === 1 ? [false] : [true, false])) for (const [tsz, lsz] of [[cols === 2 ? 40 : 36, cols === 2 ? 32 : 30], [34, 28], [30, 26], [28, 24]]) {
      const m = measure(st, tsz, lsz, st ? 72 : 80); if (!L0 && m.ok && m.need <= chMax) L0 = m;
    }
    L0 = L0 || measure(false, 28, 24, 64);
    const { stacked, pad, textW, ic: its0 } = L0, ch = Math.min(chMax, L0.need), tsz = L0.tsz, lsz = L0.lsz;
    const gridH = rows * ch + (rows - 1) * gap, y0 = top + Math.max(0, (avail - gridH) / 2);
    its.forEach((it, i) => {
      const r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols), c = i % cols, off = (cols - inRow) * (cw + gap) / 2;   // a short last row is centred
      it.x = X0 + off + c * (cw + gap); it.y = y0 + r * (ch + gap); it.c = c; it.r = r; it.col = colAt(s, i * 2);
      it.tf = fit(s, it.title, 800, tsz, tsz, textW, 2, 'item ' + (i + 1) + ' title'); it.lf = fit(s, it.text, 500, lsz, lsz, textW, 3, 'item ' + (i + 1) + ' line');
    });
    const ats = after(R.spread(s, its), hd ? hd.at + 0.35 : T0 + 0.4, 0.14);
    // wires: right neighbour and the card below, drawn just before the later card pops
    const wires = [];
    its.forEach((it, i) => {
      const rn = its[i + 1]; if (rn && rn.r === it.r) for (const dy of [-10, 10]) wires.push({ P: [[it.x + cw + 6, it.y + ch / 2 + dy], [rn.x - 6, it.y + ch / 2 + dy]], at: ats[i + 1] - 0.18, a: it.col, b: rn.col });
      // down to every card of the next row whose span overlaps this one: a short last row is centred, so its cards sit half a column
      // over and the card in the same grid column may not be under this one at all. Cards exactly above one another keep the wire at
      // 22% of the width; offset cards are wired at the middle of their overlap, so both ends meet a card edge. No overlap, no wire.
      for (let j = i + 1; j < n; j++) {
        const dn = its[j]; if (dn.r !== it.r + 1) continue;
        const lo = Math.max(it.x, dn.x), hi = Math.min(it.x + cw, dn.x + cw); if (hi - lo < 48) continue;
        const x = Math.abs(dn.x - it.x) < 0.5 ? it.x + cw * 0.22 : (lo + hi) / 2;
        wires.push({ P: [[x, it.y + ch + 6], [x, dn.y - 6]], at: ats[j] - 0.18, a: it.col, b: dn.col });
      }
    });
    wires.forEach((w) => { w.L = R.plen(w.P); w.ph = R.hash(w.P[0][0] + w.P[0][1]); });
    const settle = n ? ats[n - 1] + 0.6 : T0;
    api.addFn(L, T0, (g, t) => {
      if (hd) hd.draw(g, t);
      for (const w of wires) { const f = E.p3o(R.prog(t, w.at, 0.3)); R.trace(g, w.P, f, { L: w.L, w: 3, colors: [w.a, w.b], pad: 'ring', start: 'ring', padR: 6 });
        const u = loopU(t, settle, 1.8, w.ph); if (u >= 0) R.pulse(g, w.P, u, { L: w.L, color: gr.dark ? '#FFFFFF' : R.mix(w.b, '#FFFFFF', 0.4), w: 3, len: 24 }); }
      its.forEach((it, i) => {
        R.pop(g, t, ats[i], it.x + cw / 2, it.y + ch / 2, (g) => {
          R.card(g, it.x, it.y, cw, ch, { fill: gr.dark ? R.rgba('#FFFFFF', 0.06) : (gr.name === 'paper' ? C.white : '#F4F7FB'), stroke: R.rgba(it.col, gr.dark ? 0.6 : 0.55), width: 2, notch: 22, r: 16 });
          const ix = it.x + pad, iy = stacked ? it.y + pad : it.y + (ch - its0) / 2;
          R.rr(g, ix, iy, its0, its0, its0 * 0.24); g.fillStyle = R.rgba(it.col, gr.dark ? 0.22 : 0.16); g.fill();
          g.lineWidth = 2; g.strokeStyle = R.rgba(it.col, 0.7); g.stroke();
          if (it.icon) R.icon(g, it.icon, ix + its0 * 0.22, iy + its0 * 0.22, its0 * 0.56, tc(it.col, gr));
          else R.pad(g, ix + its0 / 2, iy + its0 / 2, its0 * 0.18, it.col, { fill: padFill(gr) });
          const tl = it.tf.size * 1.12, ll = it.lf.size * 1.3, blockH = it.tf.lines.length * tl + (it.lf.lines.length ? 10 + it.lf.lines.length * ll : 0);
          const tx = stacked ? it.x + pad : ix + its0 + pad, ty = stacked ? iy + its0 + 22 : it.y + (ch - blockH) / 2;
          it.tf.lines.forEach((ln, k) => R.text(g, ln, tx, ty + it.tf.size * 0.86 + k * tl, it.tf.font, gr.ink, { tracking: -0.01 }));
          it.lf.lines.forEach((ln, k) => R.text(g, ln, tx, ty + it.tf.lines.length * tl + 10 + it.lf.size * 0.9 + k * ll, it.lf.font, gr.soft));
        });
      });
    });
  };

  // ---------- quote: a pull quote; big quote marks drawn as traces, the quote reveals line by line, then the attribution ----------
  S.quote = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), acc = R.accent(s), acc2 = colAt(s, 2), T0 = s.t0;
    const tx = 360, maxW = 1340, f = fit(s, s.quote || s.text || '', 700, 80, 46, maxW, 5, 'quote', -0.015), lh = f.size * 1.24;
    const name = s.name || '', role = s.role || '', hasAttr = !!(name || role);
    const blockH = f.lines.length * lh + (hasAttr ? 150 : 0), y0 = Math.max(170, 500 - blockH / 2);
    const hi = new Set((s.highlight || []).map((w) => String(w).toLowerCase().replace(/[^\p{L}\p{N}%$'-]/gu, '')));
    const space = R.measure(G0, ' ', f.font, -0.015);
    const lines = f.lines.map((ln) => { let x = 0; return ln.split(' ').map((w) => { const ww = R.measure(G0, w, f.font, -0.015), key = w.toLowerCase().replace(/[^\p{L}\p{N}%$'-]/gu, ''), o = { w, x, ww, hi: hi.has(key) }; x += ww + space; return o; }); });
    const items = f.lines.map(() => ({})); if (hasAttr) items.push({ cue: s.attributionCue });
    const ats0 = R.spread(s, items, 'cue', 0.5), ats = after(ats0, T0 + 0.5, 0.22), tAttr = hasAttr ? ats[ats.length - 1] : null;
    // the quote marks: a filled ring pad with a trace tail that climbs up and right (a circuit-board “)
    const mk = 120, mx = 150, my = y0 - 6;
    const marks = [0, 1].map((k) => { const cx = mx + k * mk * 0.78 + mk * 0.28, cy = my + mk * 0.78; return { cx, cy, P: [[cx, cy], [cx, cy - mk * 0.3], [cx + mk * 0.32, cy - mk * 0.62]], at: T0 + 0.25 + k * 0.12 }; });
    const ay = y0 + f.lines.length * lh + 60, attrP = [[tx - 80, ay], [tx + 40, ay]];
    api.addFn(L, T0, (g, t) => {
      g.save(); R.drift(g, t, s, 960, 520, 1.02);
      // one typographic opening quote mark in the accent (an editorial pull quote, not an illustration)
      R.rise(g, t, T0 + 0.2, (g) => R.text(g, '\u201C', mx + 6, my + mk * 1.45, R.font(800, mk * 2.1), tc(acc, gr)), 24, 0.4);
      lines.forEach((ws, i) => {
        const at = ats[i], by = y0 + f.size * 0.86 + i * lh;
        R.reveal(g, t, at, tx, by, f.size * 1.1, (g) => ws.forEach((w) => {
          if (w.hi) { const hu = E.p3o(R.prog(t, at + 0.3, 0.4)); if (hu > 0) { g.save(); g.globalAlpha *= gr.dark ? 0.35 : 0.24; g.fillStyle = acc; g.fillRect(tx + w.x - 6, by - f.size * 0.3, (w.ww + 12) * hu, f.size * 0.42); g.restore(); } }
          R.text(g, w.w, tx + w.x, by, f.font, w.hi ? tc(acc, gr) : gr.ink, { tracking: -0.015 });
        }));
      });
      if (hasAttr) {
        R.trace(g, attrP, E.p3o(R.prog(t, tAttr, 0.35)), { w: 4, color: acc, start: 'ring', pad: 'ring', padR: 8 });
        if (name) R.rise(g, t, tAttr + 0.12, (g) => R.text(g, name, tx + 72, ay + 15, R.font(800, 44), gr.ink, { tracking: -0.01 }), 20);
        if (role) R.rise(g, t, tAttr + 0.22, (g) => R.text(g, R.ellipsize(g, role.toUpperCase(), R.mono(26, 600), 1300), tx + 72, ay + (name ? 64 : 12), R.mono(26, 600), gr.soft, { upper: true, tracking: 0.12 }), 16);
        const pu = loopU(t, tAttr + 0.6, 2.2); if (pu >= 0) R.pulse(g, attrP, pu, { color: gr.dark ? '#FFFFFF' : R.mix(acc, '#FFFFFF', 0.5), w: 4, len: 40 });
      }
      g.restore();
    });
  };

  // ---------- question: a big question, a beat, then it shrinks up and the answer punches in; the "?" chip flips to "!" ----------
  S.question = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), acc = R.accent(s), T0 = s.t0;
    const tx = 200, maxW = 1200;
    const qf = fit(s, s.question || s.headline || '', 800, 112, 66, maxW, 3, 'question'), qH = qf.lines.length * qf.size * 1.04;
    const ks = cl(58 / qf.size, 0.42, 0.75), qy0 = Math.max(190, 500 - qH / 2), qy1 = 160;
    const af = s.answer ? fit(s, s.answer, 800, 100, 58, maxW, 3, 'answer') : null, aH = af ? af.lines.length * af.size * 1.04 : 0;
    const df = s.detail ? fit(s, s.detail, 500, 44, 34, maxW, 3, 'detail') : null, dl = df ? df.size * 1.3 : 0;
    const ay = qy1 + qH * ks + 72, dy = ay + aH + 34;
    const vEnd = s.voice ? s.voice.t1 : s.t1 - 0.6, ta = af ? Math.max(T0 + 1.1, R.cue(s, s.answerCue, T0 + Math.max(1.6, (vEnd - T0) * 0.48))) : Infinity;
    const cs = 200, cx = 1500, cy = qy0 + qH / 2 - cs / 2 - 10, ccx = cx + cs / 2;
    const busY = Math.min(BOTTOM, (df ? dy + df.lines.length * dl : ay + aH) + 40);
    const bus = [[ccx, cy + cs + 30], [ccx, busY - 40], [ccx - 40, busY], [tx, busY]], bL = R.plen(bus);
    api.addFn(L, T0, (g, t) => {
      const u = af ? E.p3io(R.prog(t, ta - 0.05, 0.5)) : 0, k = 1 + (ks - 1) * u, qy = qy0 + (qy1 - qy0) * u;
      // no scaling: the big question fades up and out while the small one fades in at its final size (scaled text shimmers)
      if (u < 1) { g.save(); g.globalAlpha *= 1 - u; g.translate(0, Math.round((qy1 - qy0) * u * 0.35)); R.headline(g, t, s, qf.lines, tx, qy0, qf.size, gr.ink, { at: T0 + 0.3 }); g.restore(); }
      if (u > 0) { g.save(); g.globalAlpha *= u; R.headline(g, 1e9, s, qf.lines, tx, qy1, Math.round(qf.size * ks), gr.soft, { at: 0, highlight: [] }); g.restore(); }
      // chip: pops in, waits (a ring pulse), flips at the answer: "?" in the accent becomes "!" in green
      const fu = af ? R.prog(t, ta, 0.42) : 0, flipped = fu >= 0.5, col = flipped ? GREEN(gr) : acc, sx = Math.abs(Math.cos(Math.PI * fu));
      const wu = loopU(t, T0 + 0.9, 1.1); if (wu >= 0 && t < ta) { g.save(); g.globalAlpha *= (1 - wu) * 0.6; R.rr(g, cx - 30 * wu, cy - 30 * wu, cs + 60 * wu, cs + 60 * wu, 24 + 10 * wu); g.lineWidth = 3; g.strokeStyle = acc; g.stroke(); g.restore(); }
      // the flip is a crossfade between the "?" tile and the "!" tile (no squash: scaled text shimmers)
      const cf = E.p3o(fu), gu = R.prog(t, T0 + 0.6, 0.3), tf = E.p3o(R.prog(t, T0 + 0.35, 0.5));
      [[acc, '?', 1 - cf], [GREEN(gr), '!', cf]].forEach(([c, ch, a]) => { if (a <= 0.001) return; g.save(); g.globalAlpha *= a;
        R.chip(g, cx, cy, cs, { color: c, frac: tf }); if (gu > 0) { g.globalAlpha *= cl(gu * 2); R.text(g, ch, ccx, cy + cs * 0.5 + cs * 0.17, R.font(900, cs * 0.46), C.navy, { align: 'center' }); } g.restore(); });
      if (af) {
        R.spark(g, ccx, cy + cs / 2, t, ta + 0.2, GREEN(gr), { r: cs * 0.72, n: 12, len: 34, w: 4 });
        R.trace(g, bus, E.p3o(R.prog(t, ta + 0.2, 0.5)), { L: bL, w: 4, colors: [GREEN(gr), acc], pad: 'ring', padR: 8 });
        const pu = loopU(t, ta + 0.9, 2); if (pu >= 0) R.pulse(g, bus, pu, { L: bL, color: gr.dark ? '#FFFFFF' : R.mix(GREEN(gr), '#FFFFFF', 0.5), w: 4, len: 60 });
        R.punch(g, t, ta + 0.25, tx + 300, ay + aH / 2, (g) => af.lines.forEach((ln, i) => R.text(g, ln, tx, ay + af.size * 0.84 + i * af.size * 1.04, af.font, gr.ink, { tracking: -0.025 })), 0.4);
        if (df) df.lines.forEach((ln, i) => R.rise(g, t, ta + 0.6 + i * 0.07, (g) => R.text(g, ln, tx, dy + df.size * 0.9 + i * dl, df.font, gr.soft), 22));
      }
    });
  };

  // ---------- definition: a dictionary entry (term, pronunciation, part of speech, definition, example) with a silkscreen tag ----------
  S.definition = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), acc = R.accent(s), T0 = s.t0;
    const tx = 200, tf = fit(s, s.term || '', 900, 156, 84, 1440, 1, 'term', -0.03);
    const tag = s.tag ?? 'Definition', pron = s.pronunciation || '', part = s.part || '';
    const df = fit(s, s.definition || '', 600, 54, 38, 1380, 4, 'definition'), dl = df.size * 1.28;
    const ef = s.example ? fit(s, '“' + s.example + '”', 500, 40, 32, 1300, 2, 'example') : null, el = ef ? ef.size * 1.3 : 0;
    const termH = tf.size * 1.0, metaH = (pron || part) ? 70 : 0, total = 60 + termH + metaH + 60 + df.lines.length * dl + (ef ? 50 + ef.lines.length * el : 0);
    const y0 = Math.max(160, 520 - total / 2), tagY = y0 + 10, termBase = y0 + 60 + tf.size * 0.82, metaY = termBase + 62, ruleY = termBase + metaH + 44;
    const defY = ruleY + 64, exY = defY + df.lines.length * dl + 30;
    const tAt = R.cue(s, s.termCue, T0 + 0.3), dAt = Math.max(tAt + 0.6, R.cue(s, s.definitionCue, T0 + 1.2)), eAt = Math.max(dAt + 0.5, R.cue(s, s.exampleCue, T0 + Math.max(2.4, ((s.voice ? s.voice.t1 : s.t1) - T0) * 0.62)));
    const rule = [[tx - 20, ruleY], [1700, ruleY]], rL = R.plen(rule);
    const fork = [[tx - 20, ruleY], [tx - 20, defY + df.size * 0.5 - 30]];
    const chars = [...tf.lines[0]]; let cx = 0; const cxs = chars.map((ch) => { const x = cx; cx += R.measure(G0, ch, tf.font, -0.03); return x; });
    api.addFn(L, T0, (g, t) => {
      g.save(); R.drift(g, t, s, 900, 520, 1.02);
      if (tag) R.rise(g, t, T0 + 0.15, (g) => R.silk(g, tag, tx, tagY, tc(acc, gr), { size: 24 }), 14);
      chars.forEach((ch, i) => { const at = tAt + i * 0.035; R.rise(g, t, at, (g) => R.text(g, ch, tx + cxs[i], termBase, tf.font, gr.ink), tf.size * 0.3, 0.3); });
      // a type cursor that runs along the term as it lands
      const cu = R.prog(t, tAt, chars.length * 0.035 + 0.1); if (cu > 0 && cu < 1) { g.fillStyle = acc; g.fillRect(tx + cx * cu + 6, termBase - tf.size * 0.74, Math.max(6, tf.size * 0.06), tf.size * 0.8); }
      let mx = tx;
      if (pron) R.rise(g, t, tAt + 0.35, (g) => R.text(g, pron, tx, metaY, R.mono(34, 500), gr.soft, { tracking: 0.02 }), 16);
      if (pron) mx += R.measure(g, pron, R.mono(34, 500), 0.02) + 28;
      if (part) R.pop(g, t, tAt + 0.45, mx + 60, metaY - 12, (g) => pill(g, part, mx, metaY - 12, tc(acc, gr), { size: 28 }));
      R.trace(g, rule, E.p3o(R.prog(t, tAt + 0.25, 0.6)), { L: rL, w: 3, colors: [acc, colAt(s, 3)], pad: 'ring', start: 'ring', padR: 8 });
      R.trace(g, fork, E.p3o(R.prog(t, dAt - 0.15, 0.25)), { w: 3, color: acc, pad: 'none' });
      const pu = loopU(t, tAt + 1.2, 2.6); if (pu >= 0) R.pulse(g, rule, pu, { L: rL, color: gr.dark ? '#FFFFFF' : R.mix(acc, '#FFFFFF', 0.5), w: 4, len: 70 });
      R.pop(g, t, dAt - 0.05, tx - 20, defY + df.size * 0.5 - 10, (g) => R.badge(g, tx - 20, defY + df.size * 0.5 - 4, 22, '1', acc, { ink: inkOn(acc), ringColor: padFill(gr) }));
      df.lines.forEach((ln, i) => R.reveal(g, t, dAt + i * 0.08, tx + 40, defY + df.size * 0.84 + i * dl, df.size * 1.1, (g) => R.text(g, ln, tx + 40, defY + df.size * 0.84 + i * dl, df.font, gr.ink)));
      if (ef) {
        const bu = E.p3o(R.prog(t, eAt, 0.35)); g.fillStyle = R.rgba(acc, 0.8); g.fillRect(tx + 40, exY + 6, 6, (ef.lines.length * el + 8) * bu);
        ef.lines.forEach((ln, i) => R.rise(g, t, eAt + 0.1 + i * 0.07, (g) => R.text(g, ln, tx + 70, exY + ef.size * 0.9 + 6 + i * el, ef.font, gr.soft), 18));
      }
      g.restore();
    });
  };

  // ---------- myth-fact: a myth struck through by a red trace, then the fact rises with a green check pad ----------
  S['myth-fact'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, red = RED(gr), green = GREEN(gr);
    const tx = 300, maxW = 1420, px = 200;
    const hd = headBlock(s, gr, { maxW: 1500, hi: 72, lo: 52, lines: 1 });
    const mf = fit(s, s.myth || '', 700, 68, 44, maxW, 3, 'myth'), ml = mf.size * 1.2;
    const ff = fit(s, s.fact || '', 800, 76, 48, maxW, 3, 'fact'), fl = ff.size * 1.14;
    const labM = s.mythLabel || 'Myth', labF = s.factLabel || 'Fact';
    const top = hd ? HEAD_Y + hd.h + 50 : 160, total = 60 + mf.lines.length * ml + 90 + 60 + ff.lines.length * fl;
    const y0 = top + Math.max(0, (BOTTOM - top - total) / 2), mY = y0 + 60, fY0 = mY + mf.lines.length * ml + 90, fY = fY0 + 60;
    const vEnd = s.voice ? s.voice.t1 : s.t1 - 0.6, span = vEnd - T0;
    const tM = R.cue(s, s.mythCue, (hd ? hd.at + 0.4 : T0 + 0.3)), tS = Math.max(tM + 0.6, R.cue(s, s.strikeCue, T0 + Math.max(1.3, span * 0.36))), tF = Math.max(tS + 0.5, R.cue(s, s.factCue, T0 + Math.max(2, span * 0.52)));
    const mPad = [px, mY + mf.size * 0.4], fPad = [px, fY + ff.size * 0.45];
    const strikes = mf.lines.map((ln, i) => { const y = mY + mf.size * 0.86 + i * ml - mf.size * 0.32, w = R.measure(G0, ln, mf.font); return { P: [[tx - 18, y], [tx + w + 18, y]], at: tS + i * 0.2 }; });
    const link = [[px, mPad[1] + 40], [px, fPad[1] - 44]];
    api.addFn(L, T0, (g, t) => {
      if (hd) hd.draw(g, t);
      const dim = E.p3o(R.prog(t, tS + 0.2, 0.5));
      R.pop(g, t, tM, mPad[0], mPad[1], (g) => { R.pad(g, mPad[0], mPad[1], 34, red, { fill: padFill(gr), width: 6 });
        const xu = E.p3o(R.prog(t, tS, 0.3)), d = 12; if (xu > 0) { g.save(); g.strokeStyle = red; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(mPad[0] - d, mPad[1] - d); g.lineTo(mPad[0] - d + 2 * d * xu, mPad[1] - d + 2 * d * xu); if (xu > 0.5) { const v = (xu - 0.5) * 2; g.moveTo(mPad[0] + d, mPad[1] - d); g.lineTo(mPad[0] + d - 2 * d * v, mPad[1] - d + 2 * d * v); } g.stroke(); g.restore(); } });
      R.rise(g, t, tM + 0.05, (g) => pill(g, labM, tx, mY - 28, red, { size: 26 }), 14);
      g.save(); g.globalAlpha *= 1 - dim * 0.5;
      mf.lines.forEach((ln, i) => R.rise(g, t, tM + 0.1 + i * 0.07, (g) => R.text(g, ln, tx, mY + mf.size * 0.86 + i * ml, mf.font, gr.ink, { tracking: -0.015 }), 24));
      g.restore();
      strikes.forEach((st) => { R.trace(g, st.P, E.p3o(R.prog(t, st.at, 0.28)), { w: 7, color: red, start: 'ring', pad: 'ring', padR: 9, glow: gr.dark }); R.spark(g, st.P[1][0], st.P[1][1], t, st.at + 0.26, red, { r: 18, n: 7, len: 14 }); });
      // the fact: link trace from the myth pad, green check pad, label, text
      R.trace(g, link, E.p3o(R.prog(t, tF - 0.25, 0.3)), { w: 4, colors: [red, green], pad: 'none' });
      const lu = loopU(t, tF + 0.4, 1.6); if (lu >= 0) R.pulse(g, link, lu, { color: gr.dark ? '#FFFFFF' : R.mix(green, '#FFFFFF', 0.5), w: 4, len: 30 });
      R.pop(g, t, tF, fPad[0], fPad[1], (g) => { g.beginPath(); g.arc(fPad[0], fPad[1], 40, 0, TAU); g.fillStyle = green; g.fill(); check(g, fPad[0], fPad[1], 40, E.p3o(R.prog(t, tF + 0.15, 0.3)), gr.dark ? C.night : C.white, 7); });
      R.spark(g, fPad[0], fPad[1], t, tF + 0.1, green, { r: 50, n: 10, len: 20 });
      R.rise(g, t, tF + 0.05, (g) => pill(g, labF, tx, fY0 + 32, green, { size: 26 }), 14);
      ff.lines.forEach((ln, i) => R.rise(g, t, tF + 0.12 + i * 0.07, (g) => R.text(g, ln, tx, fY + ff.size * 0.84 + i * fl, ff.font, gr.ink, { tracking: -0.02 }), 40));
    });
  };

  // ---------- compare: two columns of rows joined in the middle by a "vs" chip on a bus; rows land alternately ----------
  S.compare = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, cA = R.accent(s), cB = colAt(s, 4);
    const hd = headBlock(s, gr, { maxW: 1600, hi: 80, lo: 56, lines: 2 });
    const sides = [s.left || {}, s.right || {}].map((sd, k) => ({ title: sd.title || '', icon: sd.icon, rows: capN(s, sd.rows, 5, (k ? 'right' : 'left') + ' rows').map((r) => obj(r)), col: k ? cB : cA, k }));
    const colW = 730, xs = [X0, X1 - colW], mid = W / 2, top = hd ? HEAD_Y + hd.h + 56 : 170;
    const nMax = Math.max(1, ...sides.map((sd) => sd.rows.length)), rowsTop = top + 96, rowH = Math.min(150, (BOTTOM - rowsTop) / nMax), rh = rowH - 20;
    const hasIcon = sides.some((sd) => sd.rows.some((r) => r.icon)), rtx = hasIcon ? 96 : 32, rW = colW - rtx - 28, rLines = rh >= 96 ? 2 : 1;
    let rsz = 42; while (rsz > 28 && !sides.every((sd) => sd.rows.every((r) => R.wrap(G0, r.text, R.font(500, rsz), rW).length <= rLines))) rsz -= 2;
    sides.forEach((sd) => { sd.tf = fit(s, sd.title, 800, 54, 36, colW - (sd.icon ? 80 : 0) - 20, 1, (sd.k ? 'right' : 'left') + ' title');
      sd.rows.forEach((r, i) => { r.f = fit(s, r.text, 500, rsz, rsz, rW, rLines, (sd.k ? 'right' : 'left') + ' row ' + (i + 1)); r.y = rowsTop + i * rowH; }); });
    // alternate L1, R1, L2, R2 …
    const seq = []; for (let i = 0; i < nMax; i++) for (const sd of sides) if (sd.rows[i]) seq.push(sd.rows[i]);
    const ats = after(R.spread(s, seq), (hd ? hd.at + 0.5 : T0 + 0.6) + 0.3, 0.16); seq.forEach((r, i) => { r.at = ats[i]; });
    const tT = hd ? hd.at + 0.3 : T0 + 0.3, rowsBot = rowsTop + nMax * rowH - 20, chipS = 118, chipY = rowsTop + (rowsBot - rowsTop) / 2 - chipS / 2;
    const bus = [[mid, top - 10], [mid, rowsBot + 10]], bL = R.plen(bus);
    sides.forEach((sd) => sd.rows.forEach((r) => { const yy = r.y + rh / 2, x0 = sd.k ? xs[1] : xs[0] + colW, x1 = sd.k ? mid + 18 : mid - 18; r.stub = [[x0, yy], [x1, yy]]; }));
    api.addFn(L, T0, (g, t) => {
      if (hd) hd.draw(g, t);
      R.trace(g, bus, E.p3o(R.prog(t, tT, 0.6)), { L: bL, w: 6, colors: [cA, cB], pad: 'ring', start: 'ring', padR: 10 });
      const settle = seq.length ? seq[seq.length - 1].at + 0.5 : T0 + 1;
      sides.forEach((sd) => {
        const x = xs[sd.k], tcol = tc(sd.col, gr);
        R.rise(g, t, tT + sd.k * 0.12, (g) => {
          g.fillStyle = sd.col; g.fillRect(x, top + 62, colW, 6);
          let xx = x; if (sd.icon && R.icon(g, sd.icon, x, top - 2, 56, tcol)) xx += 76;
          R.text(g, sd.tf.lines[0] || '', xx, top + 42, sd.tf.font, gr.ink, { tracking: -0.02 });
        }, 24);
        sd.rows.forEach((r) => {
          const sl = E.p3o(R.prog(t, r.at, 0.4)); if (sl <= 0) return;
          R.trace(g, r.stub, E.p3o(R.prog(t, r.at + 0.1, 0.3)), { w: 3, color: sd.col, pad: 'ring', padR: 7 });
          const pu = loopU(t, settle, 2.2, R.hash(r.y + sd.k * 13)); if (pu >= 0) { R.pulse(g, r.stub, pu, { color: gr.dark ? '#FFFFFF' : R.mix(sd.col, '#FFFFFF', 0.45), w: 3, len: 30 }); }
          g.save(); g.globalAlpha *= cl(sl * 1.8); g.translate((sd.k ? 1 : -1) * (1 - sl) * 70, 0);
          R.rr(g, x, r.y, colW, rh, 14); g.fillStyle = gr.dark ? R.rgba('#FFFFFF', 0.06) : '#F4F7FB'; g.fill(); g.lineWidth = 2; g.strokeStyle = R.rgba(sd.col, 0.45); g.stroke();
          g.fillStyle = sd.col; g.fillRect(sd.k ? x : x + colW - 6, r.y + 14, 6, rh - 28);
          if (r.icon) R.icon(g, r.icon, x + 28, r.y + rh / 2 - 24, 48, tcol);
          const lh = r.f.size * 1.22, by = r.y + rh / 2 - (r.f.lines.length - 1) * lh / 2 + r.f.size * 0.36;
          r.f.lines.forEach((ln, k) => R.text(g, ln, x + rtx, by + k * lh, r.f.font, gr.ink));
          g.restore();
        });
      });
      // the vs chip in the middle of the bus
      const vu = E.p3o(R.prog(t, tT + 0.25, 0.5)); if (vu > 0) {
        R.chip(g, mid - chipS / 2, chipY, chipS, { color: C.pink, frac: vu, pins: 6 });
        g.save(); g.globalAlpha *= cl(vu * 2); R.text(g, s.vs || 'vs', mid, chipY + chipS / 2 + 15, R.font(900, 44), C.navy, { align: 'center', tracking: -0.02 }); g.restore();
      }
      const bu = loopU(t, tT + 1, 2.4); if (bu >= 0) R.pulse(g, bus, bu, { L: bL, color: gr.dark ? '#FFFFFF' : R.mix(cA, '#FFFFFF', 0.5), w: 5, len: 60 });
    });
  };

  // ---------- checklist: up to 7 items tick off one by one (pad fills, check draws); a progress ring counts the ticks ----------
  S.checklist = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), acc = R.accent(s), T0 = s.t0, green = GREEN(gr);
    const hd = headBlock(s, gr, { maxW: 1560 });
    const its = capN(s, s.items, 7, 'items').map((x) => obj(x)), n = its.length;
    const px0 = X0, px1 = 1290, top0 = hd ? HEAD_Y + hd.h + 60 : 180, rowH = Math.min(112, (BOTTOM - top0) / Math.max(1, n)), top = hd ? top0 : top0 + (BOTTOM - top0 - n * rowH) / 2, padX = px0 + 46, txx = px0 + 100;
    const stF = R.mono(26, 600), stW = Math.max(0, ...its.map((it) => (it.status ? R.measure(G0, it.status, stF, 0.12, true) + 34 : 0)));
    const textW = px1 - txx - (stW ? stW + 30 : 20);
    let sz = 44; while (sz > 30 && !its.every((it) => R.measure(G0, it.text, R.font(600, sz)) <= textW)) sz -= 2;
    its.forEach((it, i) => { it.f = fit(s, it.text, 600, sz, sz, textW, 1, 'item ' + (i + 1)); it.y = top + i * rowH + rowH / 2; it.state = ['done', 'todo', 'warn'].includes(it.state) ? it.state : 'done'; });
    const tIn = hd ? hd.at + 0.3 : T0 + 0.3, ats = after(R.spread(s, its), tIn + 0.3 + n * 0.06, 0.25);
    const ticks = its.map((it, i) => (it.state === 'todo' ? Infinity : ats[i])), doneN = (t) => ticks.filter((a) => t >= a).length;
    const total = its.filter((it) => it.state !== 'todo').length;
    const gcx = 1556, gcy = Math.max(top + n * rowH / 2, top0 + 180), gr0 = 170;
    const stCol = (it) => (it.state === 'warn' ? (gr.dark ? '#F7BD6B' : '#A85A00') : it.state === 'todo' ? gr.soft : (gr.dark ? '#B5DE7C' : '#4E7A12'));
    api.addFn(L, T0, (g, t) => {
      if (hd) hd.draw(g, t);
      // a bus joins the pads
      const busP = [[padX, its.length ? its[0].y : top], [padX, its.length ? its[n - 1].y : top]];
      R.trace(g, busP, E.p3o(R.prog(t, tIn + 0.1, 0.5)), { w: 3, color: gr.fieldLine, pad: 'none' });
      its.forEach((it, i) => {
        const ta = ticks[i], tu = R.prog(t, ta, 0.36), ticked = tu > 0, col = it.state === 'warn' ? C.orange : green;
        R.rise(g, t, tIn + 0.3 + i * 0.06, (g) => {
          if (i < n - 1) { g.fillStyle = gr.fieldLine; g.fillRect(txx, it.y + rowH / 2 - 1, px1 - txx, 2); }
          // row sweep at the tick
          const sw = E.p3o(R.prog(t, ta, 0.45)); if (sw > 0 && sw < 1) { g.save(); g.globalAlpha *= (1 - sw) * 0.5; g.fillStyle = R.rgba(col, 0.35); g.fillRect(px0, it.y - rowH / 2 + 6, (px1 - px0) * sw, rowH - 12); g.restore(); }
          const r = Math.min(26, rowH * 0.28);
          if (!ticked) { g.save(); if (it.state === 'todo') g.setLineDash([6, 6]); R.pad(g, padX, it.y, r, it.state === 'todo' ? gr.soft : R.rgba(gr.ink, 0.35), { fill: padFill(gr), width: 3 }); g.restore(); }
          else { const k = 0.6 + 0.4 * E.backo(tu, 2); g.beginPath(); g.arc(padX, it.y, r * k, 0, TAU); g.fillStyle = col; g.fill();
            if (it.state === 'warn') R.text(g, '!', padX, it.y + r * 0.42, R.font(900, r * 1.3), C.navy, { align: 'center' });
            else check(g, padX, it.y, r, E.p3o(R.prog(t, ta + 0.08, 0.28)), C.navy, Math.max(4, r * 0.22)); }
          R.text(g, it.f.lines[0] || '', txx, it.y + it.f.size * 0.36, it.f.font, ticked || it.state === 'todo' ? gr.ink : R.mix(gr.ink, gr.bg, 0.4));
          if (it.status) { const show = it.state === 'todo' ? 1 : cl((t - ta) / 0.2); if (show > 0) { g.save(); g.globalAlpha *= show; pill(g, it.status, px1, it.y, stCol(it), { size: 24, align: 'right' }); g.restore(); } }
        }, 18, 0.32);
        R.spark(g, padX, it.y, t, ta, col, { r: 34, n: 8, len: 14 });
      });
      // the progress ring: a circular trace that fills as items tick, with one pad per item round it
      if (n) {
        const gu = E.p3o(R.prog(t, tIn + 0.2, 0.5)); if (gu > 0) {
          g.save(); g.globalAlpha *= gu; g.lineWidth = 16; g.strokeStyle = gr.dark ? R.rgba('#FFFFFF', 0.1) : 'rgba(2,44,76,0.08)'; g.beginPath(); g.arc(gcx, gcy, gr0, 0, TAU); g.stroke();
          let v = 0; ticks.forEach((a) => { v += E.p3io(R.prog(t, a, 0.45)); }); const fr = v / n;
          if (fr > 0) { const lg = g.createLinearGradient(gcx - gr0, gcy - gr0, gcx + gr0, gcy + gr0); lg.addColorStop(0, acc); lg.addColorStop(1, green); g.strokeStyle = lg; g.lineCap = 'round'; g.beginPath(); g.arc(gcx, gcy, gr0, -Math.PI / 2, -Math.PI / 2 + TAU * fr); g.stroke(); }
          its.forEach((it, i) => { const a = -Math.PI / 2 + TAU * (i + 1) / n, on = t >= ticks[i]; R.pad(g, gcx + Math.cos(a) * gr0, gcy + Math.sin(a) * gr0, 9, on ? (it.state === 'warn' ? C.orange : green) : (gr.dark ? '#5C7A94' : '#AEBBC8'), { fill: padFill(gr), width: 4 }); });
          const dn = doneN(t), nf = R.font(900, gr0 * 0.62), sf = R.font(600, gr0 * 0.26), nw = R.measure(g, String(dn), nf, -0.03), sw2 = R.measure(g, '/' + n, sf);
          g.save();
          R.text(g, String(dn), gcx - (nw + sw2) / 2, gcy + gr0 * 0.22, nf, gr.ink, { tracking: -0.03 }); R.text(g, '/' + n, gcx - (nw + sw2) / 2 + nw + 4, gcy + gr0 * 0.22, sf, gr.soft);
          g.restore(); g.restore();
          if (total && dn === total) { const ta = Math.max(...ticks.filter(isFinite)); R.spark(g, gcx, gcy, t, ta + 0.3, green, { r: gr0 + 20, n: 14, len: 30, w: 4 }); }
        }
      }
    });
  };

  // ---------- people: 2–5 role cards (portrait or icon in a circle, name, role, what they do) hung on a shared bus ----------
  S.people = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0;
    const hd = headBlock(s, gr, { maxW: 1560 });
    const ps = capN(s, s.people, 5, 'people').map((x) => obj(x, 'name')), n = ps.length;
    const gap = 40, cw = Math.min(520, (X1 - X0 - gap * (n - 1)) / Math.max(1, n)), gw = n * cw + (n - 1) * gap, gx = W / 2 - gw / 2;
    const top = hd ? HEAD_Y + hd.h + 60 : 180, inner = cw - 48; let av = Math.min(92, cw * 0.24);
    const nOk = (z) => ps.every((p) => { const ls = R.wrap(G0, p.name, R.font(800, z), inner); return ls.length <= 2 && ls.every((l) => R.measure(G0, l, R.font(800, z)) <= inner); });
    let nsz = 46; while (nsz > 20 && !nOk(nsz)) nsz -= 2;   // one name size for every card, small enough for the longest name
    let bsz = n >= 5 ? 30 : 34; while (bsz > 26 && !ps.every((p) => R.wrap(G0, p.text, R.font(500, bsz), inner).length <= 4)) bsz -= 2;
    ps.forEach((p, i) => { p.x = gx + i * (cw + gap); p.col = colAt(s, i * 2); p.nf = fit(s, p.name, 800, nsz, nsz, inner, 2, 'person ' + (i + 1) + ' name');
      p.rf = p.role ? { lines: [] } : null;
      p.bf = p.text ? fit(s, p.text, 500, bsz, bsz, inner, 4, 'person ' + (i + 1) + ' text') : null; });
    if (ps.some((p) => p.rf)) ps.forEach((p) => { if (p.rf) { p.rf.lines = R.wrap(G0, p.role.toUpperCase(), R.mono(24, 600), inner, 0.12); if (p.rf.lines.length > 2) { warn(s, 'role shortened: "' + short(p.role) + '"'); p.rf.lines = [p.rf.lines[0], R.ellipsize(G0, p.rf.lines.slice(1).join(' '), R.mono(24, 600), inner)]; } } });
    const contentH = (p) => 30 + av * 2 + 28 + p.nf.lines.length * nsz * 1.1 + (p.rf ? 10 + p.rf.lines.length * 32 : 0) + (p.bf ? 18 + p.bf.lines.length * bsz * 1.3 : 0) + 40;
    // the cards grow with their content; when the tallest would not fit, the body text and then the avatar step down until it does
    const availH = BOTTOM - 70 - top;
    for (let k = 0; k < 12 && Math.max(...ps.map(contentH)) > availH; k++) {
      if (bsz > 24) { bsz -= 2; ps.forEach((p, i) => { if (p.text) p.bf = fit(s, p.text, 500, bsz, bsz, inner, 4, 'person ' + (i + 1) + ' text'); }); }
      else if (av > 52) av -= 8; else break;
    }
    const ch = Math.min(availH, Math.max(...ps.map(contentH), 300)), busY = Math.min(BOTTOM + 10, top + ch + 60);
    const ats = after(R.spread(s, ps), hd ? hd.at + 0.4 : T0 + 0.5, 0.2), tBus = hd ? hd.at + 0.2 : T0 + 0.3;
    const bus = [[gx - 60, busY], [n ? ps[n - 1].x + cw + 60 : 400, busY]], bL = R.plen(bus);
    api.addFn(L, T0, (g, t) => {
      if (hd) hd.draw(g, t);
      R.trace(g, bus, E.p3o(R.prog(t, tBus, 0.7)), { L: bL, w: 6, colors: [colAt(s, 0), colAt(s, Math.max(1, 2 * n - 2))], pad: 'ring', start: 'ring', padR: 10 });
      const bu = loopU(t, (n ? ats[n - 1] : T0) + 0.5, 2.6); if (bu >= 0) R.pulse(g, bus, bu, { L: bL, color: gr.dark ? '#FFFFFF' : R.mix(colAt(s, 0), '#FFFFFF', 0.5), w: 5, len: 80 });
      ps.forEach((p, i) => {
        const at = ats[i], cx = p.x + cw / 2, drop = [[cx, top + ch], [cx, busY]];
        R.trace(g, drop, E.p3o(R.prog(t, at + 0.15, 0.3)), { w: 4, color: p.col, pad: 'dot', padR: 7 });
        const du = loopU(t, at + 0.8, 1.9, i * 0.3); if (du >= 0) R.pulse(g, [drop[1], drop[0]], du, { color: gr.dark ? '#FFFFFF' : R.mix(p.col, '#FFFFFF', 0.4), w: 4, len: 26 });
        R.rise(g, t, at, (g) => {
          R.card(g, p.x, top, cw, ch, { fill: gr.dark ? R.rgba('#FFFFFF', 0.06) : '#F4F7FB', stroke: R.rgba(p.col, 0.55), width: 2, notch: 24 });
          const acy = top + 30 + av, im = assetImg(api, p.portrait);
          const au = E.p3o(R.prog(t, at + 0.1, 0.4)); g.save(); g.globalAlpha *= au;
          if (im) circleImg(g, im, cx, acy, av);
          else { g.beginPath(); g.arc(cx, acy, av, 0, TAU); g.fillStyle = R.rgba(p.col, gr.dark ? 0.24 : 0.16); g.fill();
            if (!(p.icon && R.icon(g, p.icon, cx - av * 0.5, acy - av * 0.5, av, tc(p.col, gr)))) R.text(g, initials(p.name), cx, acy + av * 0.28, R.font(800, av * 0.78), tc(p.col, gr), { align: 'center' }); }
          R.pad(g, cx, acy, av + 4, p.col, { width: 6 }); g.restore();
          let y = acy + av + 28 + nsz * 0.86;
          p.nf.lines.forEach((ln, k) => R.text(g, ln, cx, y + k * nsz * 1.1, p.nf.font, gr.ink, { align: 'center', tracking: -0.01 })); y += (p.nf.lines.length - 1) * nsz * 1.1;
          if (p.rf) { y += 40; p.rf.lines.forEach((ln, k) => R.text(g, ln, cx, y + k * 32, R.mono(24, 600), tc(p.col, gr), { align: 'center', upper: true, tracking: 0.12 })); y += (p.rf.lines.length - 1) * 32; }
          if (p.bf) { y += 18 + bsz * 1.2; p.bf.lines.forEach((ln, k) => R.text(g, ln, cx, y + k * bsz * 1.3, p.bf.font, gr.soft, { align: 'center' })); }
        }, 40);
      });
    });
  };

  // ---------- chat: a person and an AI agent; bubbles slide in, the agent's replies type themselves out behind a cursor ----------
  S.chat = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), acc = R.accent(s), T0 = s.t0;
    const msgs = capN(s, s.messages, 6, 'messages').map((m) => ({ ...obj(m), from: m && m.from === 'person' ? 'person' : 'agent' })), n = msgs.length;
    const hd = headBlock(s, gr, { maxW: 1400, hi: 64, lo: 48, lines: 1 });
    const cx0 = 330, cx1 = 1590, av = 36, bMax = 860, padH = 30, padV = 24, nameH = (s.agent || s.person) ? 38 : 0;
    let sz = 38; const lh = () => sz * 1.32;
    const layout = () => { let y = 0; msgs.forEach((m) => { const f = R.font(500, sz); m.lines = R.wrap(G0, m.text, f, bMax - padH * 2); m.f = f;
      m.bw = Math.min(bMax, Math.max(...m.lines.map((l) => R.measure(G0, l, f))) + padH * 2 + (m.from === 'agent' ? 20 : 0)); m.bh = m.lines.length * lh() + padV * 2; m.y = y + nameH; y = m.y + m.bh + 26; }); return y - 26; };
    let total = layout(); while (sz > 30 && total > 1800) { sz -= 2; total = layout(); }
    msgs.forEach((m, i) => { if (m.lines.length > 6) { m.lines = [...m.lines.slice(0, 5), R.ellipsize(G0, m.lines.slice(5).join(' '), m.f, bMax - padH * 2)]; warn(s, `message ${i + 1} shortened to 6 lines`); } });
    total = msgs.reduce((a, m) => Math.max(a, m.y + m.lines.length * lh() + padV * 2), 0);
    msgs.forEach((m) => { m.bh = m.lines.length * lh() + padV * 2; m.chars = m.lines.join(' ').length; });
    const winTop = hd ? HEAD_Y + hd.h + 40 : 190, winBot = BOTTOM + 10, winH = winBot - winTop, ys = winTop + Math.max(0, (winH - total) / 2);
    const ats = after(R.spread(s, msgs, 'cue', 0.5, 0.2), hd ? hd.at + 0.3 : T0 + 0.35, 0.5);
    msgs.forEach((m, i) => { const next = i < n - 1 ? ats[i + 1] : (s.voice ? s.voice.t1 : s.t1 - 0.4); m.at = ats[i];
      m.think = m.from === 'agent' ? Math.min(0.45, Math.max(0, (next - m.at) * 0.15)) : 0; m.type = m.from === 'agent' ? cl(m.chars / 55, 0.4, Math.max(0.4, next - m.at - m.think - 0.25)) : 0;
      m.scroll = Math.max(0, ys + m.y + m.bh - winBot); });
    const scrollAt = (t) => { let v = 0, prev = 0; msgs.forEach((m) => { const d = m.scroll - prev; if (d > 0) { v += d * E.p3io(R.prog(t, m.at - 0.05, 0.45)); prev = m.scroll; } }); return v; };
    const bubbleCol = acc, bubbleInk = inkOn(acc);
    api.addFn(L, T0, (g, t) => {
      if (hd) hd.draw(g, t);
      const sc = scrollAt(t);
      g.save(); g.beginPath(); g.rect(0, winTop - 6, W, winBot - winTop + 16); g.clip(); g.translate(0, -sc);
      msgs.forEach((m, i) => {
        const at = m.at, u = E.p3o(R.prog(t, at, 0.4)); if (u <= 0) return;
        const y = ys + m.y, isA = m.from === 'agent', bx = isA ? cx0 + av * 2 + 40 : cx1 - av * 2 - 40 - m.bw;
        if (y + m.bh < winTop - 6 + sc) return;
        g.save(); g.globalAlpha *= cl(u * 1.8) * cl((y - sc - winTop + 36) / 36); g.translate((isA ? -1 : 1) * (1 - u) * 80, 0);
        const ay = y + Math.min(m.bh, 90) / 2;
        if (isA) { R.chip(g, cx0, ay - av, av * 2, { color: acc, frac: cl(u * 1.3), label: s.agent_initials || 'AI' }); R.trace(g, [[cx0 + av * 2 + 10, ay], [bx - 2, ay]], E.p3o(R.prog(t, at + 0.1, 0.25)), { w: 3, color: acc, pad: 'dot', padR: 5 }); }
        else { R.pad(g, cx1 - av, ay, av, colAt(s, 4), { fill: padFill(gr), width: 4 }); personGlyph(g, cx1 - av, ay + 3, av * 0.92, tc(colAt(s, 4), gr)); }
        const nm = isA ? s.agent : s.person; if (nm) R.text(g, nm, isA ? bx + 4 : bx + m.bw - 4, y - 12, R.mono(22, 600), gr.soft, { upper: true, tracking: 0.12, align: isA ? 'left' : 'right' });
        if (isA) R.card(g, bx, y, m.bw, m.bh, { fill: gr.dark ? R.rgba('#FFFFFF', 0.07) : '#F2F5F9', stroke: R.rgba(acc, 0.75), width: 2.5, notch: 18, r: 22 });
        else { R.rr(g, bx, y, m.bw, m.bh, 26); g.fillStyle = bubbleCol; g.fill(); }
        const tx = bx + padH + (isA ? 6 : 0), ink = isA ? gr.ink : bubbleInk;
        if (isA) {
          const t1 = at + m.think, tu = R.prog(t, t1, m.type);
          if (t < t1) { for (let k = 0; k < 3; k++) { const b = 0.5 + 0.5 * Math.sin((t - at) * 12 - k * 0.9); g.beginPath(); g.arc(tx + 12 + k * 26, y + m.bh / 2 + (m.lines.length > 1 ? -(m.lines.length - 1) * lh() / 2 : 0), 7, 0, TAU); g.fillStyle = R.rgba(gr.ink, 0.3 + 0.5 * b); g.fill(); } }
          else { let left = Math.floor(m.chars * tu), lx = tx, ly = y + padV + sz * 0.98;
            for (let k = 0; k < m.lines.length && left >= 0; k++) { const ln = m.lines[k], part = ln.slice(0, Math.max(0, left)); ly = y + padV + sz * 0.98 + k * lh();
              R.text(g, part, tx, ly, m.f, ink); lx = tx + R.measure(g, part, m.f); left -= ln.length + 1; if (left < 0) break; }
            const typing = tu < 1, blink = Math.floor((t - t1) * 2.6) % 2 === 0, show = typing || (t < t1 + m.type + 1.2 && blink) || (i === n - 1 && blink);
            if (show) { g.fillStyle = acc; g.fillRect(lx + 4, ly - sz * 0.78, Math.max(4, sz * 0.14), sz * 0.92); } }
        } else m.lines.forEach((ln, k) => R.text(g, ln, tx, y + padV + sz * 0.98 + k * lh(), m.f, ink));
        g.restore();
      });
      g.restore();
    });
  };

  // ---------- picture: one large picture (an illustration or a video) on one side, the words on the other ----------
  // The picture rises in once and then stays still (no zoom, push or drift). A scene that follows a picture scene with the same image
  // and side does not re-enter: the transition is a cut (K transition) and the picture is drawn in place, so only the words change.
  const PIC_TOP = 128, PIC_BOT = 928, PIC_GAP = 84;
  const picAsset = (api, s) => { const im = s.image, AS = api.TL.assets || {};
    if (typeof im === 'string') return AS[im] || null;
    return im && typeof im === 'object' && im.src ? im : null; };   // the build resolves the id to the asset (src, w, h, video)
  const picSide = (s) => (s.side === 'left' ? 'left' : 'right');
  const picKey = (s, api) => { const a = picAsset(api, s); return a ? `${a.src}|${picSide(s)}` : null; };
  R.pictureContinues = (prev, s, api) => !!(prev && s && prev.type === 'picture' && s.type === 'picture' && picKey(prev, api) && picKey(prev, api) === picKey(s, api));
  const focusOf = (s) => { const f = Array.isArray(s.focus_xy) ? s.focus_xy : Array.isArray(s.focus) && s.focus.length === 2 && s.focus.every((v) => typeof v === 'number') ? s.focus : [0.5, 0.35];
    return [cl(+f[0] || 0), cl(+f[1] || 0)]; };
  // where the frame sits for this picture: portrait and square pictures take the full height of the content zone; a wide one takes
  // the top of its column at the column's width (its frame never gets wider than 820 px)
  function picFrame(s, a) {
    const ar = a && a.w && a.h ? a.w / a.h : 0.8, H0 = PIC_BOT - PIC_TOP, right = picSide(s) === 'right';
    let w, h, y;
    if (ar <= 1.05) { h = H0; w = Math.round(h * cl(ar, 0.62, 1.0)); y = PIC_TOP; }
    else { w = 820; h = Math.round(Math.min(H0, w / Math.min(ar, 1.9))); y = PIC_TOP; }
    const x = right ? X1 - w : X0;
    return { x, y, w, h, right, ar };
  }
  // the image drawn into its frame: cover crops round the focal point; contain fits it whole on the frame's field colour
  function drawPic(g, src, F, s, gr, fitMode) {
    const iw = src.naturalWidth || src.videoWidth || src.width, ih = src.naturalHeight || src.videoHeight || src.height; if (!iw || !ih) return;
    g.save(); R.card(g, F.x, F.y, F.w, F.h, { r: 26, notch: 34 }); g.clip();
    if (fitMode === 'contain') { g.fillStyle = gr.field; g.fillRect(F.x, F.y, F.w, F.h); const k = Math.min(F.w / iw, F.h / ih), dw = iw * k, dh = ih * k; g.imageSmoothingQuality = 'high'; g.drawImage(src, F.x + (F.w - dw) / 2, F.y + (F.h - dh) / 2, dw, dh); }
    else { const k = Math.max(F.w / iw, F.h / ih), dw = iw * k, dh = ih * k, [fx, fy] = focusOf(s);
      const ox = cl(fx * dw - F.w / 2, 0, dw - F.w), oy = cl(fy * dh - F.h / 2, 0, dh - F.h); g.imageSmoothingQuality = 'high'; g.drawImage(src, F.x - ox, F.y - oy, dw, dh); }
    g.restore();
  }
  S.picture = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), acc = R.accent(s), T0 = s.t0, a = picAsset(api, s), F = picFrame(s, a);
    if (!a) warn(s, 'picture has no image asset (image: an asset id from the spec\'s assets)');
    const idx = api.SC.indexOf(s), prev = idx > 0 ? api.SC[idx - 1] : null, cont = R.pictureContinues(prev, s, api);
    const fitMode = s.fit === 'contain' ? 'contain' : 'cover';
    // the words column: everything on the other side of the picture
    const cx0 = F.right ? X0 : F.x + F.w + PIC_GAP, cx1 = F.right ? F.x - PIC_GAP : X1, cw = cx1 - cx0;
    const notes = capN(s, s.notes, 4, 'notes').map((x) => obj(x)), nN = notes.length;
    const hf = s.headline ? fit(s, s.headline, 800, nN ? 80 : 96, 52, cw, 3, 'headline') : null, hlh = hf ? hf.size * 1.04 : 0;
    const sf = s.subtitle ? fit(s, s.subtitle, 500, nN ? 34 : 40, 28, cw, 3, 'subtitle') : null, slh = sf ? sf.size * 1.3 : 0;
    const kick = String(s.kicker || ''), kH = kick ? 54 : 0, hH = hf ? hf.lines.length * hlh : 0, sH = sf ? 22 + sf.lines.length * slh : 0;
    // notes: cards with a pad (?, check or the accent), wired to the picture
    const tone = (n) => (n.tone === 'question' ? 'question' : n.tone === 'gain' ? 'gain' : 'goal');
    const toneCol = (n) => (tone(n) === 'question' ? C.coral : tone(n) === 'gain' ? GREEN(gr) : acc);
    const pad = 64, NX = cx0, NW = cw, ntx = NX + 28 + pad + 24, nTW = NW - (ntx - NX) - 28;
    const NF = notes.map((n, i) => ({ n, i, f: fit(s, n.text || '', 700, 34, 26, nTW, 2, 'note ' + (i + 1)) }));
    NF.forEach((q) => { q.h = Math.max(pad + 32, q.f.lines.length * q.f.size * 1.2 + 44); });
    const notesH = NF.reduce((x, q) => x + q.h, 0) + Math.max(0, nN - 1) * 22;
    const blockH = kH + hH + sH + (nN ? 52 + notesH : 0), zoneTop = PIC_TOP + 10, zoneBot = PIC_BOT - 10;
    const y0 = nN ? Math.max(zoneTop, Math.min(HEAD_Y, zoneBot - blockH)) : Math.max(zoneTop, (zoneTop + zoneBot) / 2 - blockH / 2);
    const kY = y0 + 22, hY = y0 + kH, sY = hY + hH + 22, nY0 = hY + hH + sH + 52;
    let ny = nY0; NF.forEach((q) => { q.y = ny; ny += q.h + 22; });
    if (ny - 22 > zoneBot + 1) warn(s, `notes run ${Math.round(ny - 22 - zoneBot)} px below the content zone: shorten the headline or the notes`);
    const tH = R.cue(s, s.headlineCue, T0 + 0.3), ats = after(R.spread(s, notes), tH + 0.5, 0.18);
    // wires: from the note's edge across the gap to the picture's edge, at the note's middle (clamped to the frame)
    NF.forEach((q) => { const my = q.y + q.h / 2, fy = cl(my, F.y + 40, F.y + F.h - 40), ex = F.right ? NX + NW : NX, px = F.right ? F.x : F.x + F.w;
      q.P = Math.abs(fy - my) < 1 ? [[ex, my], [px, my]] : R.route([ex, my], [px, fy], 'h', 0.5); q.L = R.plen(q.P); });
    // the name plate on the picture's lower edge, and the credit
    const tags = capN(s, s.tags, 3, 'tags').map(String), name = String(s.name || '');
    const pnf = name ? fit(s, name, 800, 44, 32, F.w - 72, 1, 'name') : null, tagF = R.mono(22, 600), tagStr = tags.join('  ·  ').toUpperCase();
    // tags break between tags, never inside one: as many as fit on a line, joined by a dot; a tag wider than the plate is shortened
    const tagLines = []; for (const tg of tags.map((x) => R.ellipsize(G0, x.toUpperCase(), tagF, F.w - 72))) {
      const last = tagLines[tagLines.length - 1], joined = last ? last + '  ·  ' + tg : tg;
      if (last && R.measure(G0, joined, tagF, 0.08) <= F.w - 72) tagLines[tagLines.length - 1] = joined; else tagLines.push(tg); }
    if (tagLines.length > 3) warn(s, 'tags run past three lines on the name plate');
    tagLines.splice(3);
    void tagStr; const crF = R.mono(18, 500), credit = s.credit ? R.ellipsize(G0, String(s.credit), crF, F.w - 72) : '';
    const plH = name || tags.length ? 30 + (pnf ? pnf.size * 1.05 : 0) + (tagLines.length ? 10 + tagLines.length * 30 : 0) + (credit ? 8 + 24 : 0) + 22 : 0;
    const plX = F.x + 22, plW = F.w - 44, plY = F.y + F.h - plH - 22;
    const tPic = cont ? -Infinity : T0 + 0.15, tPlate = Math.max(tH, T0 + 0.5);
    api.addFn(L, T0, (g, t) => {
      // the picture: rises in once (none when it continues from the scene before), then holds still
      const drawFrame = (g) => {
        const im = a ? ((a.video && api.M.vidFrame && api.M.vidFrame(s, a, t)) || api.img(a.src)) : null;
        if (im) drawPic(g, im, F, s, gr, fitMode);
        else { R.card(g, F.x, F.y, F.w, F.h, { r: 26, notch: 34, fill: gr.field }); R.text(g, 'image', F.x + F.w / 2, F.y + F.h / 2, R.mono(24, 600), gr.soft, { align: 'center', upper: true, tracking: 0.12 }); }
        R.card(g, F.x, F.y, F.w, F.h, { r: 26, notch: 34, stroke: gr.dark ? R.rgba('#FFFFFF', 0.22) : R.rgba(C.navy, 0.16), width: 2 });
      };
      if (cont) drawFrame(g); else R.rise(g, t, tPic, drawFrame, 40, 0.5);
      if (plH) R.rise(g, t, tPlate, (g) => {
        R.card(g, plX, plY, plW, plH, { r: 18, notch: 22, fill: gr.dark ? R.rgba(C.night, 0.9) : R.rgba('#FFFFFF', 0.94), stroke: R.rgba(acc, gr.dark ? 0.7 : 0.55), width: 2 });
        let yy = plY + 26; if (pnf) { R.text(g, pnf.lines[0], plX + 26, yy + pnf.size * 0.8, pnf.font, gr.ink, { tracking: -0.015 }); yy += pnf.size * 1.05; }
        if (tagLines.length) { yy += 10; tagLines.forEach((ln, k) => R.text(g, ln, plX + 26, yy + 22 + k * 30, tagF, tc(acc, gr), { tracking: 0.08 })); yy += tagLines.length * 30; }
        if (credit) R.text(g, credit, plX + 26, yy + 8 + 18, crF, gr.soft, {});
      }, 18);
      // the words
      if (kick) R.rise(g, t, T0 + 0.12, (g) => R.text(g, kick, cx0, kY + 4, R.mono(26, 600), tc(acc, gr), { upper: true, tracking: 0.14 }), 16);
      if (hf) R.headline(g, t, s, hf.lines, cx0, hY, hf.size, gr.ink, { at: tH });
      if (sf) sf.lines.forEach((ln, k) => R.rise(g, t, tH + 0.4 + k * 0.06, (g) => R.text(g, ln, cx0, sY + sf.size * 0.9 + k * slh, sf.font, gr.soft), 20));
      NF.forEach((q, i) => {
        const at = ats[i], col = toneCol(q.n), kind = tone(q.n), fw = E.p3o(R.prog(t, at + 0.15, 0.4));
        R.trace(g, q.P, fw, { L: q.L, w: 4, colors: [col, R.mix(col, gr.dark ? '#FFFFFF' : C.navy, 0.15)], padR: 7, start: 'ring', padFill: padFill(gr) });
        if (fw >= 1) R.pulse(g, q.P, loopU(t, at + 0.8, 2.0, i * 0.27), { L: q.L, color: gr.dark ? '#FFFFFF' : R.mix(col, '#FFFFFF', 0.45), w: 4, len: 44 });
        R.rise(g, t, at, (g) => {
          R.card(g, NX, q.y, NW, q.h, { r: 16, notch: 20, fill: gr.dark ? R.rgba(col, 0.12) : R.mix(col, '#FFFFFF', 0.9), stroke: R.rgba(col, gr.dark ? 0.75 : 0.7), width: 2 });
          const px = NX + 28 + pad / 2, py = q.y + q.h / 2;
          if (kind === 'question') { R.chip(g, px - pad / 2, py - pad / 2, pad, { color: col, frac: 1 }); R.text(g, '?', px, py + pad * 0.2, R.font(900, pad * 0.56), gr.dark ? tc(col, gr) : C.navy, { align: 'center' }); }
          else if (kind === 'gain') { g.beginPath(); g.arc(px, py, pad / 2, 0, TAU); g.fillStyle = col; g.fill(); check(g, px, py, pad * 0.42, 1, inkOn(col), 5); }
          else { g.beginPath(); g.arc(px, py, pad / 2, 0, TAU); g.fillStyle = col; g.fill();
            if (!(q.n.icon && R.icon(g, q.n.icon, px - pad * 0.3, py - pad * 0.3, pad * 0.6, inkOn(col)))) R.text(g, String(i + 1), px, py + pad * 0.17, R.font(800, pad * 0.46), inkOn(col), { align: 'center' }); }
          const lh = q.f.size * 1.2, by = q.y + q.h / 2 - (q.f.lines.length * lh) / 2 + q.f.size * 0.86;
          q.f.lines.forEach((ln, k) => R.text(g, ln, ntx, by + k * lh, q.f.font, gr.ink, { tracking: -0.01 }));
        }, 22);
      });
    });
  };

  K.addScenes(S);
})();
