/* goa-kinetic-diagram: diagrams that draw on to the narration (scene types added with K.addScenes, see goa-kinetic.js).
 * Re-created from the Prototype Lab film (kinetic/scenes s01 method chain, s02/s03 dependency fans, s04b converge) and the
 * story-briefing story briefings (day-one: peer mesh, fan-out, wake flow; day-6.1: access rings, two homes; day-7: branch/promotion flow,
 * architecture block diagram, many drums into one, the D7 camera). Read-only study; every value below is taken from those sources.
 *
 * Types: flow, dependency-fan, fan-out, converge, merge, mesh, rings, exchange, architecture, promotion. Field names are camelCase.
 * Shared fields: headline, headlineAccent (a 2nd part in the accent colour), headlineCue, headlineAccentCue, headlineStyle ("big"|"head"),
 * headlineSize, eyebrow, tag + tagCue (NOW / WILL / PROPOSED ...), camera: [{ cue, until, nodes: [ids] | box: [x, y, w] }].
 * Every element the narration names takes a "cue" (exact phrase, "word#2", or seconds from scene start); uncued items spread evenly.
 * Pure functions of t: all layout is computed once per scene, the per-frame functions only read t.
 */
(function () {
  const K = window.GOA_KINETIC; if (!K || !K.R) return;
  const R = K.R, C = R.C, E = R.E, cl = R.cl, W = 1920;
  const lerp = (a, b, u) => a + (b - a) * u;
  const P2IO = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);   // power2.inOut
  const P1IO = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);    // power1.inOut
  const fpx = (font) => parseFloat(font.match(/(\d+(?:\.\d+)?)px/)[1]);
  const hexA = (hex, a) => { let h = String(hex).replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
  const str = (x) => (x == null ? '' : String(x));
  // content that cannot be fitted is never cut silently: one note per scene and problem in window.__kitWarnings (read by the job page)
  const warn = (s, msg) => { try { const k = (s.id || s.type) + ': ' + msg, w = window.__kitWarnings || []; if (!w.includes(k)) window.__kitWarnings = w.concat([k]); } catch (e) { /* no window */ } };
  const obj = (x, key = 'label') => (x == null ? {} : typeof x === 'object' ? x : { [key]: String(x) });
  const MW = (g, s, f, tr = 0, up = false) => R.measure(g, s, f, tr, up);
  const wrapU = (g, s, f, maxW, tr = 0, up = false) => R.wrap(g, up ? str(s).toUpperCase() : str(s), f, maxW, tr);
  // largest size (hi..lo) at which the whole string fits maxW on one line (R.fitSize counts wrapped lines, so a single long word never shrinks)
  const fitW = (g, s, weight, hi, lo, maxW, tr = 0, family) => { for (let z = hi; z > lo; z -= 1) if (MW(g, s, R.font(weight, z, family), tr) <= maxW) return z; return lo; };
  // first line of a wrap, with an ellipsis when the text goes on (nothing is silently dropped)
  const line1 = (g, s, f, maxW, tr = 0) => { const ls = R.wrap(g, str(s), f, maxW, tr); if (ls.length <= 1) return ls[0] || ''; let a = ls[0]; while (a.length > 1 && MW(g, a + '…', f, tr) > maxW) a = a.slice(0, -1); return a.replace(/[\s,.;:]+$/, '') + '…'; };
  // one line that always fits maxW: cut at the last fitting character with an ellipsis (works for one long word too)
  const cut1 = (g, s, f, maxW, tr = 0) => { let a = str(s); if (MW(g, a, f, tr) <= maxW) return a; while (a.length > 1 && MW(g, a + '…', f, tr) > maxW) a = a.slice(0, -1); return a.replace(/[\s,.;:-]+$/, '') + '…'; };
  const linesN = (g, s, f, maxW, n, tr = 0) => { const ls = R.wrap(g, str(s), f, maxW, tr); if (ls.length <= n) return ls; const out = ls.slice(0, n); out[n - 1] = line1(g, ls.slice(n - 1).join(' '), f, maxW, tr); return out; };

  // ---------- colour roles per ground (adds the story-briefing extras: amber, red, green, solid-chip ink, white cards, zones) ----------
  function pal(gr) {
    const dark = !!gr.dark;
    return { ...gr, solidInk: dark || gr.name === 'sky' ? C.navy : C.white, amber: dark ? C.amberOnNavy : C.amberOnLight, amberLine: dark ? C.amberOnNavy : C.amber,
      amberBg: 'rgba(232,163,23,0.12)', red: dark ? C.redOnNavy : C.red, green: dark ? '#7BD88F' : C.green,
      card: dark ? 'rgba(255,255,255,0.08)' : C.white, cardInk: dark ? C.white : C.navy, zone: dark ? hexA(C.pale, 0.75) : C.mid,
      inner: dark ? '#0A2338' : '#C9DDEB' };
  }

  // ---------- drawing primitives ----------
  function chipSize(g, text, o) { const lw = o.lw ?? 3, sz = fpx(o.font), tw = MW(g, text, o.font, o.tracking || 0, o.upper);
    return { w: o.w || Math.ceil(tw + 2 * o.padX + 2 * lw), h: o.h || Math.ceil(sz * 1.2 + 2 * o.padY + 2 * lw), tw }; }
  function chip(g, text, x, y, o) {
    const z = chipSize(g, text, o), lw = o.lw ?? 3, sz = fpx(o.font);
    R.rr(g, x + lw / 2, y + lw / 2, z.w - lw, z.h - lw, o.r ?? z.h / 2);
    if (o.fill) { g.fillStyle = o.fill; g.fill(); }
    if (o.stroke && lw) { g.lineWidth = lw; g.strokeStyle = o.stroke; if (o.dash) g.setLineDash(o.dash); g.stroke(); g.setLineDash([]); }
    const left = o.align === 'left';
    R.text(g, text, left ? x + lw + o.padX : x + z.w / 2, y + z.h / 2 + sz * 0.36, o.font, o.color, { align: left ? 'left' : 'center', upper: o.upper, tracking: o.tracking });
    return z;
  }
  // status tags (story briefings): NOW / LIVE / DECIDED solid; WILL / PROPOSED / PLANNED dashed; BEING CHECKED / OPEN amber
  function tagStyle(kind, P, sz = 24) {
    const k = str(kind).toLowerCase(), base = { font: R.mono(sz), padX: 14, padY: 6, r: 8, lw: 2, upper: true, tracking: 0.1 };
    if (/^(now|live|decided|done|approved)/.test(k)) return { ...base, fill: P.accent, stroke: P.accent, color: P.solidInk };
    if (/(check|open|warn|amber|wait)/.test(k)) return { ...base, fill: P.amberBg, stroke: P.amberLine, color: P.amber, dash: [6, 4] };
    return { ...base, stroke: P.accent, color: P.accent, dash: [6, 4] };
  }
  const tagOf = (t) => (t == null || t === false ? null : typeof t === 'object' ? { text: str(t.text || t.kind), kind: t.kind || t.text, cue: t.cue } : { text: str(t), kind: str(t) });
  function box(g, x, y, w, h, P, o = {}) {
    const lw = o.lw ?? 4; R.rr(g, x + lw / 2, y + lw / 2, w - lw, h - lw, o.r ?? 22);
    if (o.fill !== null) { g.fillStyle = o.fill || P.field; g.fill(); }
    if (lw) { g.lineWidth = lw; g.strokeStyle = o.stroke || P.soft; if (o.dash) g.setLineDash(o.dash); g.stroke(); g.setLineDash([]); }
  }
  // database drum (border-radius 50% / ry with an ellipse cap)
  function drum(g, x, y, w, h, ry, P, o = {}) {
    const lw = o.lw ?? 4, cx = x + w / 2, rx = w / 2 - lw / 2, r2 = ry - lw / 2, t = y + lw / 2 + r2, b = y + h - lw / 2 - r2;
    g.beginPath(); g.ellipse(cx, t, rx, r2, 0, Math.PI, 2 * Math.PI); g.lineTo(cx + rx, b); g.ellipse(cx, b, rx, r2, 0, 0, Math.PI); g.closePath();
    g.fillStyle = o.fill || P.field; g.fill(); g.lineWidth = lw; g.strokeStyle = o.stroke || P.soft; g.stroke();
    g.beginPath(); g.ellipse(cx, t, rx, r2, 0, 0, Math.PI * 2); g.stroke();
  }
  const arrow = (g, pts, frac, color, o = {}) => R.drawPath(g, pts, frac, { color, width: o.width ?? 6, head: o.head === false ? null : (o.head || 'triangle'), headSize: o.headSize ?? 24, dash: o.dash });
  // shorten the last segment of a polyline by d (so a triangle head lands on the box edge, as the SVG marker did)
  const trim = (pts, d) => { if (!d || pts.length < 2) return pts; const p = pts.slice(), a = p[p.length - 2], b = p[p.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L <= d + 1) return p; p[p.length - 1] = [b[0] - (b[0] - a[0]) * d / L, b[1] - (b[1] - a[1]) * d / L]; return p; };
  const cubicAt = (c, u) => { const [p0, p1, p2, p3] = c, v = 1 - u; return [v ** 3 * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u ** 3 * p3[0], v ** 3 * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u ** 3 * p3[1]]; };
  const polyAt = (pts, u) => { let tot = 0; const sg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); sg.push(d); tot += d; }
    let left = tot * cl(u); for (let i = 1; i < pts.length; i++) { if (left <= sg[i - 1] || i === pts.length - 1) { const k = sg[i - 1] ? Math.min(1, left / sg[i - 1]) : 0; return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]; } left -= sg[i - 1]; } return pts[pts.length - 1]; };
  function cover(g, im, x, y, w, h, px = 0.5, py = 0.14) { const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height; if (!iw || !ih) return; const k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k; g.drawImage(im, (iw - sw) * px, (ih - sh) * py, sw, sh, x, y, w, h); }
  const dot = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const initials = (s) => { const w = str(s).split(/\s+/).filter(Boolean); return w.length ? (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase() : ''; };
  // initials that never collide: first + last word; on a clash, the first letters of every word (number tokens kept whole), then a suffix
  const uniqueInitials = (labels) => {
    const a = labels.map(initials), cnt = (arr, v) => arr.filter((q) => q === v).length;
    const alt = (s) => { const w = str(s).split(/\s+/).filter(Boolean), num = w.filter((x) => /^\d+$/.test(x)); return (num.length ? w[0][0].toUpperCase() + num.join('') : w.map((x) => x[0].toUpperCase()).join('')).slice(0, 4); };
    const b = a.map((v, i) => (cnt(a, v) > 1 ? alt(labels[i]) : v)), seen = {};
    return b.map((v) => { if (cnt(b, v) <= 1) return v; seen[v] = (seen[v] || 0) + 1; return v + seen[v]; });
  };
  // the largest size (hi..lo, step) at which s wraps to <= maxLines lines that all fit maxW; null if none (a lone over-long word)
  const fitLines = (g, s, weight, hi, lo, maxW, maxLines, step = 2, tr = 0) => {
    for (let z = hi; z >= lo; z -= step) { const f = R.font(weight, z), ls = R.wrap(g, str(s), f, maxW, tr); if (ls.length <= maxLines && ls.every((l) => MW(g, l, f, tr) <= maxW + 0.5)) return { z, lines: ls, font: f }; }
    return null;
  };
  // wrap that also breaks a word longer than maxW (with a hyphen), so nothing is ever cut
  const wrapHard = (g, s, f, maxW) => { const out = []; for (const ln of R.wrap(g, str(s), f, maxW)) { if (MW(g, ln, f) <= maxW) { out.push(ln); continue; }
    let cur = ''; for (const ch of ln) { if (cur && MW(g, cur + ch + '-', f) > maxW) { out.push(cur + '-'); cur = ch.trim() ? ch : ''; } else cur += ch; } if (cur) out.push(cur); } return out; };
  // text set along a circular arc, centred on angle a0 (radians; -PI/2 = top), letters upright to the outside
  const arcText = (g, s, cx, cy, r, a0, f, color) => {
    g.save(); g.font = f; g.letterSpacing = '0px'; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    const chars = [...str(s)], ws = chars.map((c) => g.measureText(c).width), tot = ws.reduce((p, q) => p + q, 0); let a = a0 - tot / r / 2;
    chars.forEach((c, i) => { const am = a + ws[i] / 2 / r; g.save(); g.translate(cx + Math.cos(am) * r, cy + Math.sin(am) * r); g.rotate(am + Math.PI / 2); g.fillText(c, 0, 0); g.restore(); a += ws[i] / r; });
    g.restore();
  };

  // motion: slide in from dx (kicker: x -26 -> 0, .28 s), scale-in from k (node: .9 -> 1, .42 s power3.out), settle push (1 -> to, power2.inOut)
  const slideX = (g, t, at, dx, dur, fn, dy = 0) => { const u = R.prog(t, at, dur); if (u <= 0) return; const e = E.p3o(u); g.save(); g.globalAlpha *= cl(u * 1.6); g.translate((1 - e) * dx, (1 - e) * dy); fn(g); g.restore(); };
  const scaleIn = (g, t, at, dur, k0, cx, cy, fn) => { const u = R.prog(t, at, dur); if (u <= 0) return; const k = k0 + (1 - k0) * E.p3o(u); g.save(); g.globalAlpha *= cl(u * 1.6); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); fn(g); g.restore(); };
  const settle = (g, t, at, dur, to, cx, cy) => { if (at == null || t <= at) return; const k = 1 + (to - 1) * P2IO(R.prog(t, at, dur)); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); };
  const yoyo = (t, at, dur, to) => { if (at == null || t <= at || t >= at + 2 * dur) return 1; const u = t < at + dur ? (t - at) / dur : 1 - (t - at - dur) / dur; return 1 + (to - 1) * P2IO(u); };
  const fade = (t, at, dur = 0.3) => cl((t - at) / dur);

  // ---------- small stroke icons (88-unit grid, from the converge cards; stroke 4) ----------
  const IC = {
    download: { p: [[[8, 52], [8, 80], [80, 80], [80, 52]], [[44, 8], [44, 58]], [[24, 38], [44, 58], [64, 38]]] },
    lines: { p: [[[10, 16], [78, 16]], [[10, 40], [78, 40]], [[10, 64], [50, 64]]] },
    graph: { c: [[14, 18, 10], [72, 18, 10], [44, 70, 10]], p: [[[18, 27], [40, 61]], [[68, 27], [48, 61]], [[24, 18], [62, 18]]] },
    chip: { r: [[19, 19, 50, 50, 7]], p: [[[34, 4], [34, 19]], [[54, 4], [54, 19]], [[34, 69], [34, 84]], [[54, 69], [54, 84]], [[4, 34], [19, 34]], [[4, 54], [19, 54]], [[69, 34], [84, 34]], [[69, 54], [84, 54]]] },
    database: { e: [[44, 18, 30, 10]], p: [[[14, 18], [14, 70]], [[74, 18], [74, 70]]], a: [[44, 70, 30, 10], [44, 44, 30, 10]] },
    doc: { p: [[[18, 6], [54, 6], [72, 24], [72, 82], [18, 82], [18, 6]], [[30, 40], [60, 40]], [[30, 56], [60, 56]], [[30, 70], [48, 70]]] },
    person: { c: [[44, 28, 16]], p: [[[12, 82], [14, 66], [26, 54], [44, 51], [62, 54], [74, 66], [76, 82]]] },
    shield: { p: [[[44, 6], [76, 18], [74, 48], [62, 68], [44, 82], [26, 68], [14, 48], [12, 18], [44, 6]], [[30, 44], [40, 54], [60, 34]]] },
    mail: { r: [[8, 18, 72, 52, 6]], p: [[[10, 22], [44, 48], [78, 22]]] },
    check: { p: [[[10, 46], [32, 68], [78, 18]]] },
    clock: { c: [[44, 44, 36]], p: [[[44, 22], [44, 46], [60, 56]]] },
    gear: { c: [[44, 44, 14], [44, 44, 32]], p: [] },
    search: { c: [[38, 38, 26]], p: [[[58, 58], [80, 80]]] },
  };
  function ico(g, name, x, y, size, color, frac = 1, width = 4) {
    const d = IC[name]; if (!d) return R.icon(g, name, x, y, size, color, frac, width * 0.8); if (frac <= 0) return;
    const k = size / 88, T = (p) => [x + p[0] * k, y + p[1] * k];
    g.save(); g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const p of d.p || []) R.drawPath(g, p.map(T), frac, { color, width });
    for (const c of d.c || []) { g.beginPath(); g.arc(x + c[0] * k, y + c[1] * k, c[2] * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); g.stroke(); }
    for (const e of d.e || []) { g.beginPath(); g.ellipse(x + e[0] * k, y + e[1] * k, e[2] * k, e[3] * k, 0, 0, Math.PI * 2 * frac); g.stroke(); }
    for (const e of d.a || []) { g.beginPath(); g.ellipse(x + e[0] * k, y + e[1] * k, e[2] * k, e[3] * k, 0, 0, Math.PI * frac); g.stroke(); }
    g.globalAlpha *= frac; for (const r of d.r || []) { R.rr(g, x + r[0] * k, y + r[1] * k, r[2] * k, r[3] * k, r[4] * k); g.stroke(); }
    g.restore();
  }

  // ---------- scene start: ground, palette, cue resolver (frame 0 of the film is a finished composition) ----------
  function begin(L, s, api, dflt) {
    const gr = R.setGround(L, s, dflt); s.__ground = gr;
    const P = pal(gr), g0 = api.mk(1, 1).getContext('2d'), first = s.t0 <= 0.01;
    const FX = (x) => (first && x >= s.t0 - 0.05 && x < s.t0 + 1.2 ? x - 1.85 : x);   // the engine moves items before t0 + 1.2 back 1.25 s; .6 s more so their motion has finished at frame 0
    const at = (c, fb) => FX(R.cue(s, c, fb));
    const spread = (items, key = 'cue', pad, end) => R.spread(s, items, key, pad, end).map(FX);
    const img = (id) => { const a = id && api.TL.assets && api.TL.assets[id]; return a && a.src ? api.img(a.src) : null; };
    return { gr, P, g0, at, FX, spread, img, s, api };
  }
  const T0 = (X, d) => X.FX(X.s.t0 + d);

  // ---------- header: "big" (Lab film: Archivo 900 uppercase, -.03em, lh .92, 2nd part in accent, mono eyebrow above)
  //            or "head" (story-briefing .h1: 800, -.02em, lh 1.1, at 120,140) ----------
  function header(X, o = {}) {
    const { s, P, g0 } = X, style = s.headlineStyle || o.style || 'head', eyebrow = str(s.eyebrow), maxW = (o.maxW || 1680);
    const L1 = str(s.headline), L2 = str(s.headlineAccent), center = (s.headlineAlign || o.align) === 'center', x0 = center ? 960 : 120;
    const items = []; let bottom = o.empty ?? 150, sz = 0;
    const tHead = X.at(s.headlineCue, s.t0 + (o.delay ?? 0.2)), tAcc = X.at(s.headlineAccentCue, tHead + 0.3), tEye = T0(X, 0.08);
    if (style === 'big') {
      sz = s.headlineSize || o.size || 110; const tr = -0.03, maxL = o.maxLines || 2;
      const fit = (z) => { const f = R.font(900, z); return [L1 ? wrapU(g0, L1, f, maxW, tr, true) : [], L2 ? wrapU(g0, L2, f, maxW, tr, true) : []]; };
      const inline = s.headlineInline ?? o.inline ?? false;
      if (inline && L2) {   // Lab s01 lock-up: one run of words, the accent part in the accent colour, each word rising 54 px over .34 s
        const toks = [...L1.split(/\s+/).filter(Boolean).map((w) => ({ w: w.toUpperCase(), a: 0 })), ...L2.split(/\s+/).filter(Boolean).map((w) => ({ w: w.toUpperCase(), a: 1 }))];
        const wrapT = (z) => { const f = R.font(900, z), ls = []; let cur = []; for (const tk of toks) { const tryL = [...cur, tk]; if (cur.length && MW(g0, tryL.map((q) => q.w).join(' '), f, tr) > maxW) { ls.push(cur); cur = [tk]; } else cur = tryL; } if (cur.length) ls.push(cur); return ls; };
        let ls = wrapT(sz); while (sz > (o.min || 64) && ls.length > maxL) { sz -= 4; ls = wrapT(sz); }
        // headlineInline: true asked for by the spec means one run of words: shrink (to 72 % of the size, not below the minimum) to keep
        // it on one line; only a headline too long for that wraps
        if (s.headlineInline === true && ls.length > 1) { const lo = Math.max(o.min || 64, Math.round(sz * 0.72)); let z = sz; while (z > lo && wrapT(z).length > 1) z -= 2; if (wrapT(z).length === 1) { sz = z; ls = wrapT(z); } }
        const top = o.top ?? (ls.length > 1 ? 200 : 240), f = R.font(900, sz), idx = [0, 0];
        // a centred line is centred on its visible words: while its accent words are still hidden the line sits half their width to
        // the right and glides back as each one rises, so frame 0 is a balanced, centred lock-up (Lab s01)
        ls.forEach((ln, k) => { const y = top + 0.77 * sz + k * 1.02 * sz, Wl = MW(g0, ln.map((q) => q.w).join(' '), f, tr); let x = center ? 960 - Wl / 2 : 120;
          const row = { acc: [] }, mixed = center && ln.some((q) => !q.a);
          ln.forEach((tk) => { const it = { ln: tk.w, y, x, f, c: tk.a ? P.accent : P.ink, tr, word: true, at: (tk.a ? tAcc : tHead) + idx[tk.a]++ * 0.12, row }; items.push(it);
            if (mixed && tk.a) row.acc.push({ at: it.at, adv: MW(g0, ' ' + tk.w, f, tr) }); x += MW(g0, tk.w + ' ', f, tr); }); });
        if (ls.length) bottom = top + ls.length * 1.02 * sz;
      } else {
      let ab = fit(sz); while (sz > (o.min || 64) && ab[0].length + ab[1].length > maxL) { sz -= 4; ab = fit(sz); }
      const n = ab[0].length + ab[1].length, top = o.top ?? (n > 1 ? 200 : 240); let k = 0;
      ab.forEach((ls, part) => ls.forEach((ln, j) => { items.push({ ln, y: top + 0.77 * sz + k * 0.92 * sz, f: R.font(900, sz), c: part ? P.accent : P.ink, tr, at: (part ? tAcc : tHead) + j * 0.08 }); k++; }));
      if (n) bottom = top + n * 0.92 * sz;
      }
    } else {
      sz = s.headlineSize || o.size || 88; const tr = -0.02, f0 = (z) => R.font(800, z);
      const fit = (z) => [L1 ? R.wrap(g0, L1, f0(z), maxW, tr) : [], L2 ? R.wrap(g0, L2, f0(z), maxW, tr) : []];
      let ab = fit(sz); while (sz > (o.min || 56) && ab[0].length + ab[1].length > (o.maxLines || 2)) { sz -= 4; ab = fit(sz); }
      const top = o.top ?? (eyebrow ? 186 : 140); let k = 0;
      ab.forEach((ls, part) => ls.forEach((ln, j) => { items.push({ ln, y: top + 0.9 * sz + k * 1.1 * sz, f: f0(sz), c: part ? P.accent : P.ink, tr, at: (part ? tAcc : tHead) + j * 0.08 }); k++; }));
      if (k) bottom = top + k * 1.1 * sz;
    }
    const big = style === 'big', ef = big ? R.mono(30) : R.mono(28);
    const draw = (g, t) => {
      g.save(); if (X.cam) g.globalAlpha *= X.cam.alpha('header', t);
      if (eyebrow) slideX(g, t, tEye, -26, 0.28, (g) => R.text(g, eyebrow, 120, big ? 164 : 164, ef, P.soft, { upper: true, tracking: big ? 0.14 : 0.12 }));
      for (const it of items) { if (it.word) { const dx = it.row.acc.reduce((a, q) => a + q.adv / 2 * (1 - E.p3o(R.prog(t, q.at, 0.34))), 0);
        R.rise(g, t, it.at, (g) => R.text(g, it.ln, it.x + dx, it.y, it.f, it.c, { tracking: it.tr }), 54, 0.34); continue; }
        R.reveal(g, t, it.at, center ? 0 : x0, it.y, fpx(it.f), (g) => R.text(g, it.ln, x0, it.y, it.f, it.c, { tracking: it.tr, upper: big, align: center ? 'center' : 'left' })); }
      g.restore();
    };
    X.hdrBox = { l: 120, t: eyebrow ? 136 : (items.length ? items[0].y - sz : bottom - 10), r: 1800, b: bottom + 10 };
    return { bottom, draw, tHead, size: sz, top: items.length ? items[0].y - (big ? 0.77 : 0.9) * sz : bottom };
  }
  // PROPOSED / NOW tag at the top right (right 120, top 166, mono 24, 2 px dashed accent, padding 6 14, radius 8, .1em). It is header
  // chrome: drawn before (outside) the camera transform, and it fades out while the camera is zoomed in, as the headline does
  function topTag(X, size = 24) {
    const tg = tagOf(X.s.tag); if (!tg) return { w: 0, draw: () => {} };
    const st = tagStyle(tg.kind, X.P, size), z = chipSize(X.g0, tg.text, st), x = 1800 - z.w, y = 166, tAt = X.at(X.s.tagCue ?? tg.cue, X.s.t0 + 0.6);
    X.tagBox = { l: x, t: y, r: x + z.w, b: y + z.h };
    return { w: z.w, draw: (g, t) => { g.save(); if (X.cam) g.globalAlpha *= 1 - cl((X.cam.at(t).k - 1) / 0.06); if (g.globalAlpha <= 0.001) { g.restore(); return; } R.rise(g, t, tAt, (g) => chip(g, tg.text, x, y, st)); g.restore(); } };
  }

  // ---------- camera (D7.cam): viewport 80,130 1760x790, frame = union of named parts + 36 px, capped at 2.2x, moves .6 s power2.inOut;
  // parts the frame would cut at its edge fade out for the shot ----------
  const VP = { x: 80, y: 130, w: 1760, h: 790 }, MAXS = 2.2, PAD = 36, RAIL_CLEAR = 925 - 24;   // goa-kinetic rail at y 925..930
  function makeCam(X, boxes, cutIds = []) {
    const shots0 = Array.isArray(X.s.camera) ? X.s.camera : [];
    if (!shots0.length) return null;
    if (X.hdrBox) { boxes.header = boxes.header || X.hdrBox; cutIds = [...cutIds, 'header']; }
    if (X.tagBox) { boxes.tag = boxes.tag || X.tagBox; cutIds = [...cutIds, 'tag']; }
    const A = VP.w / VP.h;
    const frameOf0 = (B) => { let bw = B.r - B.l, bh = B.b - B.t; if (bw / bh < A) bw = bh * A; else bh = bw / A; bw = Math.max(bw, VP.w / MAXS); bh = bw / A;
      const cx = (B.l + B.r) / 2, cy = (B.t + B.b) / 2; let l = cx - bw / 2, t = cy - bh / 2;
      l = Math.max(VP.x, Math.min(l, VP.x + VP.w - bw)); t = Math.max(VP.y, Math.min(t, VP.y + VP.h - bh)); if (bw >= VP.w) return { l: VP.x, t: VP.y, r: VP.x + VP.w, b: VP.y + VP.h };
      return { l, t, r: l + bw, b: t + bh }; };
    // the framed part (nb = its bottom without the pad) must end RAIL_CLEAR or higher on screen: move the frame down (content up) if not
    const frameOf = (B, nb) => { const F = frameOf0(B); if (nb == null) return F; const k = VP.w / (F.r - F.l), y = VP.y + (nb - F.t) * k;
      if (y <= RAIL_CLEAR) return F; const d = (y - RAIL_CLEAR) / k; return { l: F.l, t: F.t + d, r: F.r, b: F.b + d }; };
    const shots = [];
    shots0.forEach((sh) => {
      let B = null, nb = null;
      if (Array.isArray(sh.box) && sh.box.length >= 3) { const [x, y, w] = sh.box.map(Number); B = { l: x, t: y, r: x + w, b: y + w / A }; }
      else { const bs = [].concat(sh.nodes || sh.frame || []).map((id) => boxes[id]).filter(Boolean); if (!bs.length) return;
        B = { l: Math.min(...bs.map((q) => q.l)) - PAD, t: Math.min(...bs.map((q) => q.t)) - PAD, r: Math.max(...bs.map((q) => q.r)) + PAD, b: Math.max(...bs.map((q) => q.b)) + PAD }; nb = B.b - PAD; }
      shots.push({ a: X.at(sh.cue, X.s.t0 + 1), until: sh.until, F: frameOf(B, nb) });
    });
    shots.sort((p, q) => p.a - q.a);
    shots.forEach((sh, i) => { const nx = shots[i + 1]; sh.b = sh.until != null ? X.at(sh.until, nx ? nx.a : X.s.t1 - 0.4) : (nx ? nx.a : X.s.t1 - 0.4); if (sh.b < sh.a + 0.2) sh.b = sh.a + 0.2; });
    const full = { k: 1, tx: 0, ty: 0 }, trs = [];
    shots.forEach((sh, i) => { const k = VP.w / (sh.F.r - sh.F.l); trs.push({ at: sh.a, to: { k, tx: VP.x - sh.F.l * k, ty: VP.y - sh.F.t * k } }); const nx = shots[i + 1]; if (!nx || nx.a > sh.b + 0.3) trs.push({ at: sh.b, to: full }); });
    trs.sort((p, q) => p.at - q.at);
    const ev = (t, upto) => { let tr = null; for (let j = 0; j < upto; j++) if (trs[j].at <= t) tr = trs[j]; if (!tr) return full; const u = P2IO(cl((t - tr.at) / 0.6));
      return { k: lerp(tr.from.k, tr.to.k, u), tx: lerp(tr.from.tx, tr.to.tx, u), ty: lerp(tr.from.ty, tr.to.ty, u) }; };
    trs.forEach((tr, j) => { tr.from = ev(tr.at, j); });
    // which parts each zoomed shot cuts
    shots.forEach((sh) => { const F = sh.F, k = VP.w / (F.r - F.l); sh.cut = new Set(); if (k <= 1.01) return;
      for (const id of cutIds) { const q = boxes[id]; if (!q) continue; const hit = q.l < F.r && q.r > F.l && q.t < F.b && q.b > F.t, inside = q.l >= F.l - 1 && q.r <= F.r + 1 && q.t >= F.t - 1 && q.b <= F.b + 1; if (hit && !inside) sh.cut.add(id); } });
    return X.cam = {
      at: (t) => ev(t, trs.length),
      // a cut part fades out as the shot starts and comes back only when the move out has (nearly) finished (.6 s move: + .45 s, .2 s fade),
      // so nothing ghosts in over the zoomed view
      alpha: (id, t) => { let a = 1; for (const sh of shots) if (sh.cut.has(id)) { const f = t < sh.a ? 1 : t < sh.b ? 1 - fade(t, sh.a, 0.25) : fade(t, sh.b + 0.45, 0.2); a = Math.min(a, f); } return a; },
      // a part whose reveal falls inside a shot that cuts it (or during the move back out) is revealed after the camera is back
      defer: (id, at) => { let x = at; for (const sh of shots) if (sh.cut.has(id) && x >= sh.a - 0.3 && x < sh.b + 0.45) x = sh.b + 0.45; return x; },
      zoomed: (t) => ev(t, trs.length).k > 1.01,
    };
  }
  function camApply(g, cam, t) {
    if (!cam) return; const c = cam.at(t); if (c.k <= 1.0005 && Math.abs(c.tx) < 0.5 && Math.abs(c.ty) < 0.5) return;
    g.beginPath(); g.rect(VP.x, VP.y, VP.w, VP.h); g.clip(); g.translate(c.tx, c.ty); g.scale(c.k, c.k);
  }
  const bx = (x, y, w, h) => ({ l: x, t: y, r: x + w, b: y + h });
  const unionB = (bs) => (bs.length ? { l: Math.min(...bs.map((q) => q.l)), t: Math.min(...bs.map((q) => q.t)), r: Math.max(...bs.map((q) => q.r)), b: Math.max(...bs.map((q) => q.b)) } : null);

  const S = {};
  // split items (widths w, joined by gap) into r contiguous rows of at most maxW, with the widest row as narrow as possible and,
  // on a tie, the rows' counts as even as possible (earlier rows take the extra item); null when no split fits
  function balanceRows(w, gap, r, maxW) {
    const n = w.length, rowW = (a, b) => w.slice(a, b).reduce((p, q) => p + q, 0) + gap * (b - a - 1); let best = null;
    const go = (a, k, acc) => { if (k === 1) { if (rowW(a, n) > maxW) return; const rs = [...acc, [a, n]], mx = Math.max(...rs.map(([p, q]) => rowW(p, q))), sp = Math.max(...rs.map(([p, q]) => q - p)) - Math.min(...rs.map(([p, q]) => q - p));
        const key = [Math.round(mx / 40), sp, -(rs[0][1] - rs[0][0])]; if (!best || key[0] < best.key[0] || (key[0] === best.key[0] && (key[1] < best.key[1] || (key[1] === best.key[1] && key[2] < best.key[2])))) best = { key, rs }; return; }
      for (let b = a + 1; b <= n - k + 1; b++) { if (rowW(a, b) > maxW) break; go(b, k - 1, [...acc, [a, b]]); } };
    go(0, r, []); return best ? best.rs.map(([a, b]) => Array.from({ length: b - a }, (_, j) => a + j)) : null;
  }

  // =====================================================================================================================================
  // flow: a chain of steps. style "stations" (Lab method chain, s01): centred big headline, mono stations 92 px tall, 4 px soft border,
  // radius 18, gap 110, straight shaft + open chevron (stroke 5, accent); stations rise 40 px over .32 s on their cue, arrows draw .3 s,
  // .16 s apart, then the chain pushes to 1.03. style "numbered" (story-briefing wake flow): a line drawn over 1.5 s, numbered 300x260 nodes
  // (3 px pale border, radius 20, number 64/900 sky, title 38/800) that pop on their cues; the current node is lit; a pulse dot travels.
  // =====================================================================================================================================
  S.flow = (L, s, api) => {
    const X = begin(L, s, api, 'navy'), { P, g0 } = X, n = (s.steps || []).length;
    // the builder resolves "steps" cues itself (each item comes back with an absolute t = cue - .12 and no cue): turn it back into a scene-relative cue
    const steps = (s.steps || []).map((x) => { const o = obj(x); if (o.cue == null && typeof o.t === 'number') o.cue = Math.max(0, o.t + 0.12 - s.t0); return o; });
    const style = s.style === 'numbered' || s.numbered ? 'numbered' : 'stations', boxes = {};
    const draws = [];
    if (style === 'stations') {
      let fz = 32, gap = 110; const ws = () => steps.map((st) => Math.max(150, Math.ceil(MW(g0, st.label, R.mono(fz), 0.14, true) + 76)));
      let w = ws(), tot = () => w.reduce((a, b) => a + b, 0) + gap * (n - 1);
      while (tot() > 1680 && fz > 24) { fz -= 2; gap = Math.max(80, gap - 8); w = ws(); }
      // rows (several when the chain is too long for one): greedy fill of 1680
      let rows = []; let cur = [], cw = 0; w.forEach((ww, i) => { if (cur.length && cw + gap + ww > 1680) { rows.push(cur); cur = []; cw = 0; } cw += (cur.length ? gap : 0) + ww; cur.push(i); }); if (cur.length) rows.push(cur);
      if (rows.length > 1) rows = balanceRows(w, gap, rows.length, 1680) || rows;   // as many rows as the greedy fill, but even (3 + 2, not 4 + 1)
      // a wrapped chain needs room for the row-to-row connector (96 px between rows), so its headline is set on one line
      const multi = rows.length > 1, ROW_GAP = 96;
      const hdr = header(X, { style: s.headlineStyle || 'big', size: multi ? 150 : 196, min: 64, align: s.headlineAlign || 'center', inline: true,
        top: s.headlineStyle === 'head' ? undefined : multi ? 190 : 230, maxLines: multi ? 1 : 2, delay: 0.25 });
      draws.push(hdr.draw);
      const rowH = multi ? 92 + ROW_GAP : 150, chainH = rows.length * 92 + (rows.length - 1) * ROW_GAP;
      const chainTop = s.chainTop ?? (multi ? Math.min(Math.max(hdr.bottom + 46, (hdr.bottom + 905) / 2 - chainH / 2) - 24, 905 - chainH - 24)
        : Math.min(Math.max(hdr.bottom + 70, Math.min(718, 900 - rowH + 30)), 900 - 116));
      const pos = []; rows.forEach((r, ri) => { const rw = r.reduce((a, i) => a + w[i], 0) + gap * (r.length - 1); let x = 120 + (1680 - rw) / 2; r.forEach((i) => { pos[i] = { x, y: chainTop + ri * rowH + 24, w: w[i], h: 92 }; x += w[i] + gap; }); });
      const tS = X.spread(steps).map((tt) => tt + 0.06), tA = Math.min(X.at(s.arrowsCue, (tS[n - 1] ?? s.t0 + 1) + 0.12), s.t1 - 0.8 - Math.max(0, n - 2) * 0.16);   // every arrow drawn .5 s before the cut
      const arrows = []; for (let i = 0; i + 1 < n; i++) { const a = pos[i], b = pos[i + 1], cy = a.y + 46;
        if (Math.abs(a.y - b.y) < 1) arrows.push({ pts: [[a.x + a.w + 18, cy], [b.x - 24, cy]], head: [[b.x - 50, cy - 20], [b.x - 22, cy], [b.x - 50, cy + 20]] });
        else { const my = a.y + 92 + (b.y - a.y - 92) / 2, bx0 = b.x + b.w / 2; arrows.push({ pts: [[a.x + a.w / 2, a.y + 92 + 12], [a.x + a.w / 2, my], [bx0, my], [bx0, b.y - 12]], head: [[bx0 - 18, b.y - 36], [bx0, b.y - 12], [bx0 + 18, b.y - 36]] }); } }
      const ch = unionB(pos.map((p) => bx(p.x, p.y, p.w, p.h))) || bx(120, chainTop, 1680, 92), ccx = (ch.l + ch.r) / 2, ccy = (ch.t + ch.b) / 2;
      pos.forEach((p, i) => { boxes[steps[i].id || 'step' + i] = bx(p.x, p.y, p.w, p.h); }); boxes.chain = ch;
      const tPush = X.at(s.settleCue, tA + 0.4);
      draws.push((g, t) => {
        g.save(); settle(g, t, tPush, 1.0, 1.03, ccx, ccy);
        arrows.forEach((ar, i) => { const u = E.p2o(R.prog(t, tA + i * 0.16, 0.3)); if (u <= 0) return; R.drawPath(g, ar.pts, u, { color: P.accent, width: 5, cap: 'butt' }); R.drawPath(g, ar.head, u, { color: P.accent, width: 5, cap: 'butt' }); });
        steps.forEach((st, i) => { const p = pos[i]; R.rise(g, t, tS[i], (g) => { box(g, p.x, p.y, p.w, p.h, P, { r: 18, stroke: st.active ? P.accent : P.soft });
          R.text(g, st.label, p.x + p.w / 2, p.y + 46 + fz * 0.36, R.mono(fz), P.ink, { align: 'center', upper: true, tracking: 0.14 }); }, 40, 0.32); });
        g.restore();
      });
    } else {
      // numbered: up to 6 nodes on one row (as the wake flow); more wrap onto 2 (3) rows of full-size nodes (at most 6 a row, rows
      // balanced: 8 -> 4 + 4), laid out as a snake, with the line running above each row and turning down at the row's end, so the line
      // and the pulse dot pass every node in order. The headline is then set on one line.
      const nRows = n <= 6 ? 1 : Math.ceil(n / 6), per = Math.ceil(n / nRows), multi = nRows > 1;
      const hdr = header(X, { style: 'head', size: 100, min: 64, maxLines: multi ? 1 : 2 }); draws.push(hdr.draw);
      let pitch, w, x0;
      if (!multi) { pitch = n > 5 ? (1680 + 45) / n : 345; w = Math.min(300, pitch - 45); x0 = 120; }
      else { const TURN = 50; pitch = Math.min(420, (1725) / per); w = Math.min(300, pitch - 45);
        for (let k = 0; k < 3 && (per - 1) * pitch + w > 1680 - 2 * TURN; k++) { pitch = (1680 - 2 * TURN - w) / Math.max(1, per - 1); w = Math.min(300, pitch - 45); }
        x0 = 120 + (1680 - ((per - 1) * pitch + w)) / 2; }
      const rowW = (per - 1) * pitch + w, nz = multi ? 56 : 64, sz0 = multi ? 24 : 26, tw = w - 44, maxTL = multi ? 2 : 3;
      const lineY0 = s.lineY ?? Math.round(hdr.bottom + (multi ? 50 : 90)), dropN = multi ? 40 : 80, ROWG = 56;
      const top0 = lineY0 + dropN, avail = multi ? Math.floor((905 - top0 - (nRows - 1) * (ROWG + dropN)) / nRows) : 900 - top0;
      // titles: one common size for every node (38 -> 24 px), wrapped at word boundaries to <= 3 (multi-row: 2) lines that fit the node;
      // subs: one common size (26/24 -> 18 px), <= 2 lines. Only text that still cannot fit is broken or cut, with a warning.
      const titles = steps.map((st) => str(st.label)), subs = steps.map((st) => str(st.sub));
      const subAt = (z) => subs.map((q) => (q ? fitLines(g0, q, 500, z, z, tw, 2, 1) : { lines: [] }));
      let sz = sz0, SLr = subAt(sz); while (sz > 18 && SLr.some((r) => !r)) { sz -= 1; SLr = subAt(sz); }
      const SL = SLr.map((r, i) => { if (r) return r.lines; warn(s, `flow step "${titles[i]}": the sub "${subs[i]}" does not fit its node; it is cut`); const f = R.font(500, sz); return linesN(g0, subs[i], f, tw, 2).map((l) => cut1(g0, l, f, tw)); });
      const contentH = (tf, TLn) => 22 + nz + 14 + TLn * tf * 1.15 + (SL.some((l) => l.length) ? 10 + Math.max(...SL.map((l) => l.length)) * sz * 1.23 : 0) + 22;
      // a title that cannot fit even at 24 px (one over-long word) does not pull the others down: it is hyphen-broken at the common size
      const ok24 = titles.map((q) => !!fitLines(g0, q, 800, 24, 24, tw, maxTL, 2)), brk = (q, z) => { const f = R.font(800, z), ls = wrapHard(g0, q, f, tw);
        warn(s, `flow step title "${q}" is too long for its ${Math.round(w)} px node; it is broken${ls.length > maxTL ? ' and cut' : ''}`); return ls.length > maxTL ? [...ls.slice(0, maxTL - 1), cut1(g0, ls.slice(maxTL - 1).join(''), f, tw)] : ls; };
      const linesAt = (z) => titles.map((q, i) => (ok24[i] ? (fitLines(g0, q, 800, z, z, tw, maxTL, 2) || null) : { lines: brk(q, z), z }));
      let tf = 24, TL = null;
      for (let z = 38; z >= 24; z -= 2) { const r = titles.map((q, i) => (ok24[i] ? fitLines(g0, q, 800, z, z, tw, maxTL, 2) : { lines: wrapHard(g0, q, R.font(800, z), tw).slice(0, maxTL) }));
        if (r.every(Boolean) && contentH(z, Math.max(...r.map((q) => q.lines.length))) <= avail) { tf = z; break; } }
      TL = linesAt(tf).map((r, i) => (r ? r.lines : brk(titles[i], tf)));
      const need = contentH(tf, Math.max(...TL.map((l) => l.length)));
      if (need > avail + 1) warn(s, `flow: ${n} numbered steps need ${Math.round(need)} px tall nodes but only ${avail} px fit`);
      const h = multi ? Math.min(260, Math.max(avail, 0)) : Math.min(900 - top0, Math.max(260, need));
      const rowY = (r) => lineY0 + r * (dropN + h + ROWG);   // the line of row r
      const pos = steps.map((_, i) => { const r = Math.floor(i / per), j = i % per, rev = multi && r % 2 === 1, x = rev ? x0 + rowW - w - j * pitch : x0 + j * pitch; return { x, y: rowY(r) + dropN, r }; });
      // the line: one row (120..1800) as the reference, or a snake that turns 50 px outside the row ends; s of each node along it
      let path, sAt;
      if (!multi) { path = [[120, lineY0], [1800, lineY0]]; sAt = pos.map((p) => p.x + w / 2 - 120); }
      else { path = []; sAt = []; let acc = 0; const turnR = x0 + rowW + 50, turnL = x0 - 50, last = Math.floor((n - 1) / per);
        for (let r = 0; r <= last; r++) { const y = rowY(r), rev = r % 2 === 1, idx = pos.map((p, i) => i).filter((i) => pos[i].r === r);
          const xa = r === 0 ? x0 : rev ? turnR : turnL, xEnd = r === last ? (rev ? Math.min(...idx.map((i) => pos[i].x)) : Math.max(...idx.map((i) => pos[i].x + w))) : (rev ? turnL : turnR);
          if (r === 0) path.push([xa, y]);
          idx.forEach((i) => { sAt[i] = acc + Math.abs(pos[i].x + w / 2 - xa); });
          path.push([xEnd, y]); acc += Math.abs(xEnd - xa);
          if (r < last) { const y2 = rowY(r + 1); path.push([xEnd, y2]); acc += y2 - y; } } }
      let totL = 0; for (let i = 1; i < path.length; i++) totL += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      const tLine = X.at(s.lineCue, s.t0 + 0.1), tS = X.spread(steps, 'cue', 0.4 + 1.2), lineDur = 1.5 + 0.7 * (nRows - 1);
      steps.forEach((st, i) => { boxes[st.id || 'step' + i] = bx(pos[i].x, pos[i].y, w, h); });
      boxes.chain = unionB(pos.map((p) => bx(p.x, p.y, w, h)));
      const pulse = s.pulse !== false && n > 1;
      // the dot reaches node i + 1 as it pops (it sets off d s before: .4 s + 1 s per 900 px of line, within the gap between the cues)
      const sOf = (t) => { if (t <= tS[0]) return sAt[0]; for (let i = 0; i + 1 < n; i++) if (t < tS[i + 1]) { const d = Math.max(0.1, Math.min(tS[i + 1] - tS[i], 0.4 + Math.abs(sAt[i + 1] - sAt[i]) / 900));
        return lerp(sAt[i], sAt[i + 1], P1IO(cl((t - (tS[i + 1] - d)) / d))); } return sAt[n - 1]; };
      draws.push((g, t) => {
        R.drawPath(g, path, E.p2o(R.prog(t, tLine, lineDur)), { color: P.accent, width: 5 });
        steps.forEach((st, i) => {
          const { x, y: top } = pos[i], on = t >= tS[i] + 0.2 && (i === n - 1 || t < tS[i + 1] + 0.2) && s.highlight !== false;
          R.pop(g, t, tS[i], x + w / 2, top + h / 2, (g) => {
            box(g, x, top, w, h, P, { lw: 3, r: 20, stroke: on ? P.accent : P.soft, fill: on ? hexA(P.accent === C.white ? C.navy : P.accent, 0.14) : (P.dark ? 'rgba(255,255,255,0.05)' : P.field) });
            R.text(g, str(st.number ?? i + 1), x + 22, top + 22 + nz * 0.86, R.font(900, nz), P.accent);
            let y = top + 22 + nz + 14 + tf * 0.9; for (const ln of TL[i]) { R.text(g, ln, x + 22, y, R.font(800, tf), P.ink); y += tf * 1.15; }
            y += 10 - tf * 0.9 + sz * 0.9; for (const ln of SL[i]) { R.text(g, ln, x + 22, y, R.font(500, sz), P.soft); y += sz * 1.23; }
          });
        });
        if (pulse && t >= Math.min(tS[0], tLine + 0.4)) { const [px, py] = polyAt(path, sOf(t) / Math.max(1, totL)); dot(g, px, py, 15, P.ink); }
      });
    }
    const cam = makeCam(X, boxes);
    api.addFn(L, s.t0 - 5, (g, t) => { camApply(g, cam, t); for (const d of draws) d(g, t); });
  };

  // =====================================================================================================================================
  // dependency-fan (Lab s02 E / s03 F): a source card at x 120 (420 wide, 4 px soft border, radius 20; mono 26 kicker, 44/700 title,
  // optional chip) and a column of targets (96 tall, mono 32 label). Right-angle edges M srcRight y0 H elbowX V y H targetX, with the elbow
  // x stepped per edge so the vertical runs never overlap; targets slide in x +110 over .42 s, edges draw .44 s, .12 s apart.
  // =====================================================================================================================================
  S['dependency-fan'] = (L, s, api) => {
    const X = begin(L, s, api, 'navy'), { P, g0 } = X, src = obj(s.source, 'title'), all = (s.targets || []).map((x) => obj(x));
    // rows never go below 64 px (pitch 76) and a 22 px label. When the targets do not fit under the 110 px headline, the headline steps
    // down (to 72 px) and the gap under it closes (72 -> 48 px) before targets past what fits fold into one "+N more" row (first hidden cue)
    let hdr = null, top = 0, fitN = 0;
    for (const hz of [110, 100, 92, 84, 76, 72]) { hdr = header(X, { style: 'big', size: hz, min: 64 });
      top = Math.round(hdr.bottom + 72); fitN = Math.max(1, Math.floor((900 - top) / 76)); if (fitN >= all.length) break;
      const t2 = Math.round(hdr.bottom + 48), f2 = Math.max(1, Math.floor((900 - t2) / 76)); if (f2 >= all.length || hz === 72) { top = t2; fitN = f2; if (f2 >= all.length) break; } }
    if (all.length > fitN) warn(s, `dependency-fan: ${all.length} targets do not fit; the last ${all.length - fitN + 1} fold into "+N more"`);
    const more = all.length > fitN ? all.length - fitN + 1 : 0;
    const tg = more ? [...all.slice(0, fitN - 1), { label: str(s.moreLabel || '+{n} more').replace('{n}', more), cue: all[fitN - 1].cue, more: true }] : all, n = tg.length;
    const pitch = Math.max(76, Math.min(120, (900 - top) / Math.max(1, n))), th = Math.max(64, Math.min(96, Math.round(pitch - (pitch >= 110 ? 24 : 12))));
    const tx = s.targetX ?? (n > 4 || tg.some((x) => x.chip) ? 980 : 1100), tw = 1800 - tx, lf0 = Math.max(22, Math.min(32, th * 0.34));
    // chip at x + 450 (s03), pushed right of a long label; the label shrinks (to 22 px) before the two would touch
    const cst = (c) => ({ font: R.mono(24), padX: 16, padY: 6, upper: true, tracking: 0.14 });
    const lay = tg.map((x) => { const cz = x.chip ? chipSize(g0, x.chip, cst(x.chip)) : null, limit = cz ? 1800 - 24 - cz.w - 24 : 1800 - 32; let f = lf0;
      while (f > 22 && tx + 32 + MW(g0, x.label, R.mono(f), 0.14, true) > limit) f -= 1;
      const lw = MW(g0, x.label, R.mono(f), 0.14, true), chipX = cz ? Math.min(1800 - 24 - cz.w, Math.max(tx + 450, tx + 32 + lw + 24)) : 0;
      // a label still too long is ellipsised so it ends 24 px before its chip (or the box edge), never under it
      const room = (cz ? chipX - 24 : 1800 - 32) - (tx + 32), text = lw <= room ? str(x.label) : cut1(g0, str(x.label).toUpperCase(), R.mono(f), room, 0.14);
      if (lw > room) warn(s, `dependency-fan target "${str(x.label)}" is too long for its row; it is cut`);
      return { f, chipX, text }; });
    const ys = tg.map((_, i) => top + i * pitch), yc = ys.map((y) => y + th / 2);
    const sw = 420, sh = src.chip ? 220 : 200, mid = (yc[0] + yc[n - 1]) / 2 || 570, scy = Math.round(Math.min(top + 150, mid)), sy = scy - sh / 2, sx = 120, sr = sx + sw;
    const e0 = sr + 160, step = n > 1 ? Math.min(60, (tx - 100 - e0) / (n - 1)) : 0;
    const paths = yc.map((y, i) => [[sr, scy], [e0 + i * step, scy], [e0 + i * step, y], [tx, y]]);
    const tSrc = X.at(src.cue, s.t0 + 0.06), tT = X.at(s.targetsCue, tSrc + 0.6), tTi = tg.map((x, i) => X.at(x.cue, tT + i * 0.09));
    const tE = X.at(s.edgesCue, Math.max(...tTi, tSrc) + 0.3), tC = X.at(s.chipsCue, tE + 0.6), tSet = s.settleCue != null ? X.at(s.settleCue, null) : null;
    const cnt = obj(s.tally, 'text'), tCnt = X.at(cnt.cue, tE + 0.5);
    const sch = src.chip ? chipSize(g0, src.chip, { font: R.mono(26), padX: 20, padY: 8, upper: true, tracking: 0.14 }) : null;
    const boxes = { source: bx(sx, sy, sw, sh), targets: bx(tx, top, tw, n * pitch) }; tg.forEach((x, i) => { boxes[x.id || 'target' + i] = bx(tx, ys[i], tw, th); });
    const chipSt = (c) => ({ font: R.mono(24), padX: 16, padY: 6, upper: true, tracking: 0.14, stroke: /live|now/i.test(c) ? P.accent : P.soft, color: /live|now/i.test(c) ? P.accent : P.soft, fill: null });
    const cam = makeCam(X, boxes);
    api.addFn(L, s.t0 - 5, (g, t) => {
      camApply(g, cam, t); hdr.draw(g, t);
      paths.forEach((p, i) => R.drawPath(g, p, E.p2o(R.prog(t, tE + i * 0.12, 0.44)), { color: P.accent, width: 5, cap: 'butt', head: s.arrows ? 'chevron' : null, headSize: 22 }));
      scaleIn(g, t, tSrc, 0.42, 0.9, sx, scy, (g) => {
        box(g, sx, sy, sw, sh, P, { r: 20 });
        if (src.kicker) R.text(g, src.kicker, sx + 32, sy + 30 + 21, R.mono(26), P.soft, { upper: true, tracking: 0.14 });
        const tf = Math.max(30, Math.min(44, fitW(g, str(src.title), 700, 44, 30, sw - 64))), tls = linesN(g, str(src.title), R.font(700, tf), sw - 64, sch ? 1 : 2);
        tls.forEach((ln, j) => R.text(g, ln, sx + 32, sy + (src.kicker ? 80 : 60) + tf * 0.8 + j * tf * 1.1, R.font(700, tf), P.ink));
        if (sch) chip(g, src.chip, sx + 32, sy + 150, { font: R.mono(26), padX: 20, padY: 8, upper: true, tracking: 0.14, stroke: P.accent, color: P.accent, fill: null });
      });
      tg.forEach((x, i) => {
        g.save(); settle(g, t, tSet != null ? tSet + i * 0.04 : null, 0.9, 1.02, 1800, yc[i]);
        slideX(g, t, tTi[i], 120, 0.42, (g) => {
          box(g, tx, ys[i], tw, th, P, { r: 20 });
          const lf = lay[i].f; R.text(g, lay[i].text, tx + 32, ys[i] + th / 2 + lf * 0.36, R.mono(lf), P.ink, { tracking: 0.14, upper: true });
          if (x.chip) R.punch(g, t, Math.max(tC + i * 0.1, X.at(x.chipCue, -1e9)), lay[i].chipX + 80, yc[i], (g) => { const st = chipSt(x.chip), z = chipSize(g, x.chip, st); chip(g, x.chip, lay[i].chipX, yc[i] - z.h / 2, st); });
        });
        g.restore();
      });
      if (cnt.text) slideX(g, t, tCnt, -26, 0.3, (g) => R.text(g, cnt.text, 120, sy + sh + 70 + 24, R.mono(30), P.soft, { upper: true, tracking: 0.14 }));
    });
  };

  // =====================================================================================================================================
  // fan-out (story-briefing day-one s05 d): a source (portrait 360x420 with a name strip, or a card) at 120,330; horizontal-tangent cubics
  // M480 560 C760 560, 800 y, 1060 y drawn .5 s, .18 s apart; target cards 780x100 (white, 3 px accent border, radius 16, title 38/800,
  // mono 28 sub) rise .35 s; small dots travel the curves (.8 s power2.inOut).
  // =====================================================================================================================================
  S['fan-out'] = (L, s, api) => {
    const X = begin(L, s, api, 'light'), { P, g0 } = X, src = obj(s.source, 'title'), tg = (s.targets || []).map((x) => obj(x, 'title')), n = tg.length;
    const hdr = header(X, { style: 'head', size: 100, min: 60 });
    const pitch = Math.min(118, (880 - (hdr.bottom + 50)) / Math.max(1, n)), th = Math.min(100, pitch - 18), totalH = (n - 1) * pitch + th;
    const top0 = Math.max(hdr.bottom + 50, Math.min(596 - totalH / 2, 900 - totalH)), ys = tg.map((_, i) => top0 + i * pitch), yc = ys.map((y) => y + th / 2);
    const im = X.img(src.image), sx = 120, sw = 360, sh = im ? 420 : Math.max(200, 200), oy = 560, sy = im ? 330 : oy - sh / 2, tx = 1060, tw = 780;
    const cur = yc.map((y) => ({ cubic: [[sx + sw, oy], [760, oy], [800, y], [tx, y]] }));
    const tSrc = X.at(src.cue, s.t0 + 0.2), tE = X.at(s.edgesCue, tSrc + 0.4), tTi = tg.map((x, i) => X.at(x.cue, tE + 0.2 + i * 0.18)), tEi = tg.map((x, i) => (x.cue != null ? tTi[i] - 0.2 : tE + i * 0.18));
    const tD = s.dotsCue != null ? X.at(s.dotsCue, null) : (s.dots === false ? null : Math.max(...tEi) + 0.9);
    const subF = R.mono(Math.min(28, th * 0.28)), titF = (z) => R.font(800, z);
    const boxes = { source: bx(sx, sy, sw, sh), targets: bx(tx, top0, tw, totalH) }; tg.forEach((x, i) => { boxes[x.id || 'target' + i] = bx(tx, ys[i], tw, th); });
    const cam = makeCam(X, boxes);
    api.addFn(L, s.t0 - 5, (g, t) => {
      camApply(g, cam, t); hdr.draw(g, t);
      cur.forEach((c, i) => R.drawPath(g, c, E.p2o(R.prog(t, tEi[i], 0.5)), { color: P.accent, width: 5 }));
      R.rise(g, t, tSrc, (g) => {
        if (im) { g.save(); R.rr(g, sx, sy, sw, sh, 16); g.clip(); g.fillStyle = P.inner; g.fillRect(sx, sy, sw, sh);
          const k = 1 + 0.08 * cl((t - tSrc) / 6); g.translate(sx + sw / 2, sy + sh / 2); g.scale(k, k); g.translate(-sx - sw / 2, -sy - sh / 2); cover(g, im, sx, sy, sw, sh, 0.5, 0.16); g.restore();
          if (src.name || src.title) { g.save(); R.rr(g, sx, sy, sw, sh, 16); g.clip(); const gd = g.createLinearGradient(0, sy + sh - 90, 0, sy + sh); gd.addColorStop(0, 'rgba(0,20,40,0)'); gd.addColorStop(1, 'rgba(0,20,40,0.92)'); g.fillStyle = gd; g.fillRect(sx, sy + sh - 90, sw, 90); g.restore();
            R.text(g, R.wrap(g, str(src.name || src.title), R.font(800, 30), sw - 28)[0] || '', sx + 14, sy + sh - 14, R.font(800, 30), C.white); }
        } else {
          box(g, sx, sy, sw, sh, P, { r: 16 }); let y = sy + 40;
          if (src.kicker) { R.text(g, src.kicker, sx + 28, y + 10, R.mono(24), P.soft, { upper: true, tracking: 0.12 }); y += 46; }
          const tf = R.fitSize(g, str(src.title || src.name), 800, 44, 28, sw - 56, 3); for (const ln of R.wrap(g, str(src.title || src.name), R.font(800, tf), sw - 56)) { R.text(g, ln, sx + 28, y + tf * 0.8, R.font(800, tf), P.ink); y += tf * 1.12; }
          if (src.sub) R.text(g, R.wrap(g, str(src.sub), R.font(500, 26), sw - 56)[0] || '', sx + 28, y + 30, R.font(500, 26), P.soft);
        }
      }, 50, 0.4);
      tg.forEach((x, i) => R.rise(g, t, tTi[i], (g) => {
        R.rr(g, tx + 1.5, ys[i] + 1.5, tw - 3, th - 3, 16); g.fillStyle = P.card; g.fill(); g.lineWidth = 3; g.strokeStyle = P.accent; g.stroke();
        const tz = Math.min(38, th * 0.38), hasSub = !!x.sub, ty = hasSub ? ys[i] + 14 + tz * 0.95 : ys[i] + th / 2 + tz * 0.36;
        R.text(g, line1(g, x.title, titF(tz), tw - 52), tx + 26, ty, titF(tz), P.cardInk);
        if (hasSub) { const hi = x.highlightCue != null && t >= X.at(x.highlightCue, 1e9); R.text(g, line1(g, str(x.sub).toUpperCase(), subF, tw - 52, 0.12), tx + 26, ty + fpx(subF) * 1.25, subF, hi ? P.amber : P.accent, { tracking: 0.12 }); }
      }, 50, 0.35));
      if (tD != null) cur.forEach((c, i) => { const a = tD - 0.4 + i * 0.12, u = (t - a) / 0.8; if (u < 0 || u > 1.125) return; const e = P2IO(cl(u)), [x, y] = cubicAt(c.cubic, e); g.save(); g.globalAlpha *= u > 1 ? 1 - (u - 1) / 0.125 : cl(u * 4); dot(g, x, y, 11, P.accent); g.restore(); });
    });
  };

  // =====================================================================================================================================
  // converge (Lab s04b beat 3): a mono kicker at 120,170, input cards across the top (top 250, 230 tall, 4 px soft border, radius 22,
  // mono 26 kicker, 52/800 title, 6 px accent rule that grows to 300, a stroke icon), S-curves M x 484 C x 560, X 530, X 602 into a
  // block (660x244 at 630,606, 5 px accent border, radius 26, Archivo 900 76 px uppercase title, chip icon); cards fly in from three sides.
  // =====================================================================================================================================
  S.converge = (L, s, api) => {
    const X = begin(L, s, api, 'light'), { P, g0 } = X, ins = (s.inputs || []).map((x) => obj(x, 'title')), n = Math.max(1, ins.length), tgt = obj(s.target, 'title');
    const hasHead = !!(s.headline || s.headlineAccent), hdr = hasHead ? header(X, { style: 'head', size: 72, min: 56, maxLines: 1 }) : null;
    const cTop = hasHead ? Math.round(hdr.bottom + 40) : 250, ch = hasHead ? 200 : 230, cw = 1680 / n, cards = ins.map((_, i) => ({ x: 120 + i * cw, y: cTop, w: cw - (n > 3 ? 16 : 0), h: ch }));
    if (n > 3) cards.forEach((c, i) => { c.x = 120 + i * (1680 + 16) / n; c.w = (1680 + 16) / n - 16; });
    const bf = (z) => R.font(900, z), tl = (z) => R.wrap(g0, str(tgt.title).toUpperCase(), bf(z), 760, -0.03);
    let bz = 76; while (bz > 48 && (tl(bz).length > 2 || tl(bz).some((l) => MW(g0, l, bf(bz), -0.03) > 760))) bz -= 4;
    let bl = tl(bz); if (bl.length > 2 || bl.some((l) => MW(g0, l, bf(bz), -0.03) > 760)) { warn(s, `converge target title "${str(tgt.title)}" does not fit 2 lines at 48 px; it is cut`); bl = linesN(g0, str(tgt.title).toUpperCase(), bf(bz), 760, 2, -0.03).map((l) => cut1(g0, l, bf(bz), 760, -0.03)); }
    const btw = Math.max(0, ...bl.map((l) => MW(g0, l, bf(bz), -0.03)));
    const hasIco = !!tgt.icon, bw = Math.max(660, Math.ceil(btw + (hasIco ? 172 : 60) + 60)), bh = 244, bxl = 960 - bw / 2, by = cTop + ch + 126, wireTop = cTop + ch + 4;
    const ends = ins.map((_, i) => (n === 1 ? 960 : lerp(bxl + 130, bxl + bw - 130, i / (n - 1))));
    const wires = cards.map((c, i) => { const x0 = c.x + c.w / 2, x1 = ends[i]; return Math.abs(x0 - x1) < 2 ? [[x0, wireTop], [x1, by - 4]] : { cubic: [[x0, wireTop], [x0, wireTop + 76], [x1, wireTop + 46], [x1, by - 4]] }; });
    const tK = T0(X, 0.08), tB = X.at(tgt.cue, s.t0 + 0.6), tI = X.spread(ins), tW = X.at(s.wiresCue, Math.max(...tI) + 0.5);
    const off = [[340, 0], [0, -170], [0, 240]];
    // card titles: one line at 52 down to 42; then wrap (2-3 lines, as the card allows) down to 24; ellipsise only below that
    // every card title is set at one common size (the largest size at which every title fits), so siblings read as one set
    const capL = (c, z) => Math.max(1, Math.floor(1 + (c.h - 124 - 0.8 * z) / (1.1 * z)));
    const fitAt = (i, z) => { const c = cards[i], mw = c.w - 60, mw2 = mw - (ins[i].icon ? Math.min(88, c.h * 0.38) + 12 : 0);   // wrapped lines climb to the icon's band: keep clear of it
      return (z >= 42 && fitLines(g0, ins[i].title, 800, z, z, mw, 1, 2, -0.01)) || (z <= 40 ? fitLines(g0, ins[i].title, 800, z, z, mw2, capL(c, z), 2, -0.01) : null); };
    let tz = 52; while (tz > 24 && !cards.every((_, i) => fitAt(i, tz))) tz -= 2;
    const TT = cards.map((c, i) => { const r = fitAt(i, tz); if (r) return r; const mw2 = c.w - 60 - (ins[i].icon ? Math.min(88, c.h * 0.38) + 12 : 0), f = R.font(800, 24);
      warn(s, `converge card title "${str(ins[i].title)}" is too long for its card; it is cut`); return { z: 24, font: f, lines: linesN(g0, ins[i].title, f, mw2, capL(c, 24), -0.01).map((l) => cut1(g0, l, f, mw2, -0.01)) }; });
    const boxes = { target: bx(bxl, by, bw, bh), inputs: bx(120, cTop, 1680, ch) }; cards.forEach((c, i) => { boxes[ins[i].id || 'input' + i] = bx(c.x, c.y, c.w, c.h); });
    const cam = makeCam(X, boxes);
    api.addFn(L, s.t0 - 5, (g, t) => {
      camApply(g, cam, t);
      if (hdr) hdr.draw(g, t);
      if (s.eyebrow && !hasHead) slideX(g, t, tK, -30, 0.28, (g) => R.text(g, s.eyebrow, 120, 196, R.mono(32), P.soft, { upper: true, tracking: 0.14 }));
      wires.forEach((w, i) => R.drawPath(g, w, E.p2o(R.prog(t, tW + i * 0.1, 0.42)), { color: P.accent, width: 5 }));
      ins.forEach((it, i) => {
        const c = cards[i], a = tI[i], [dx, dy] = off[i % 3], u = E.p3o(R.prog(t, a - 0.06, 0.5)), al = fade(t, a + 0.06, 0.22); if (al <= 0) return;
        g.save(); g.globalAlpha *= al; g.translate(dx * (1 - u), dy * (1 - u));
        box(g, c.x, c.y, c.w, c.h, P, { r: 22 });
        R.text(g, it.kicker ?? `input ${String(i + 1).padStart(2, '0')}`, c.x + 30, c.y + 28 + 21, R.mono(26), P.soft, { upper: true, tracking: 0.14 });
        const iz = it.icon ? Math.min(88, c.h * 0.38) : 0, T = TT[i], lastY = T.lines.length > 1 ? c.y + c.h - 60 : c.y + c.h - 118 + 52 * 0.8;
        T.lines.forEach((ln, k) => R.text(g, ln, c.x + 30, lastY - (T.lines.length - 1 - k) * T.z * 1.1, T.font, P.ink, { tracking: -0.01 }));
        const rw = Math.min(300, c.w - 60) * E.p3o(R.prog(t, a + 0.22, 0.45)); if (rw > 0) { g.fillStyle = P.accent; g.fillRect(c.x + 30, c.y + c.h - 34, rw, 6); }
        if (it.icon) ico(g, it.icon, c.x + c.w - 26 - iz, c.y + 26, iz, P.soft, 1, 4);
        g.restore();
      });
      g.save(); const push = t > tW + 0.35 ? 1 + 0.07 * P2IO(R.prog(t, tW + 0.35, 0.7)) : 1; g.translate(960, by + bh / 2); g.scale(push, push); g.translate(-960, -by - bh / 2);
      scaleIn(g, t, tB, 0.45, 0.86, 960, by + bh / 2, (g) => {
        box(g, bxl, by, bw, bh, P, { lw: 5, r: 26, stroke: P.accent, fill: null });
        const icx = bxl + 40, tx0 = bxl + (hasIco ? 172 : 60), lh = bz * 0.92, ty0 = by + bh / 2 - (bl.length * lh) / 2 + bz * 0.77;
        if (hasIco) ico(g, tgt.icon, icx, by + bh / 2 - 52, 104, P.accent, 1, 5);
        bl.forEach((ln, k) => R.text(g, ln, tx0, ty0 + k * lh, bf(bz), P.ink, { tracking: -0.03 }));
      });
      g.restore();
    });
  };

  // =====================================================================================================================================
  // merge (story-briefing day-7 s07): many small drums (140x150 at top 290, x 120 + i*170, mono 28 label) fly into one point (.8 s power2.in,
  // .05 s apart, scale .4, fade), then one 640x640 drum pops at 780,270 with section chips in two columns; notes on the left.
  // =====================================================================================================================================
  S.merge = (L, s, api) => {
    const X = begin(L, s, api, 'light'), { P, g0 } = X, srcs = (s.sources || []).map((x) => obj(x)), n = srcs.length, tgt = obj(s.target, 'title');
    const secs = (s.sections || []).map((x) => obj(x)), notes = (s.notes || []).map((x) => obj(x, 'title'));
    const tag = topTag(X), hdr = header(X, { style: 'head', size: 84, min: 56, maxW: 1680 - (tag.w ? tag.w + 40 : 0) });
    const pitch = n > 10 ? 1680 / n : 170, dw = Math.min(140, pitch - 24), dh = Math.round(dw * 150 / 140), dTop = Math.max(290, hdr.bottom + 50), lf = Math.min(28, dw * 0.2);
    const xs = srcs.map((_, i) => 120 + i * pitch);
    // drum labels: one common mono size for every drum (28 px at most, 14 at the least) so the row reads as one set; a label that is still
    // too wide for its drum wraps to 2 lines, and only then is ellipsised (with a warning)
    const dIn = dw - 18, monoW = (q, z) => MW(g0, q, R.mono(z));
    const fit2 = (q, z) => { const ls = R.wrap(g0, q, R.mono(z), dIn); return ls.length <= 2 && ls.every((l) => monoW(l, z) <= dIn); };
    const can = srcs.filter((d) => fit2(str(d.label), 14));   // a label that cannot fit even at 14 px is cut and does not shrink the others
    const z0 = Math.floor(lf), fits1 = (z) => can.every((d) => monoW(str(d.label), z) <= dIn), fits2 = (z) => can.every((d) => fit2(str(d.label), z));
    let dz = z0; while (dz > Math.max(14, z0 - 6) && !fits1(dz)) dz -= 1;   // one line: shrink up to 6 px
    if (!fits1(dz)) { dz = z0; while (dz > 14 && !fits2(dz)) dz -= 1; }       // else 2 lines, from the full size down to 14 px
    const DL = srcs.map((d) => { const f = R.mono(dz), q = str(d.label); if (monoW(q, dz) <= dIn) return [q];
      const ls = R.wrap(g0, q, f, dIn); if (ls.length <= 2 && ls.every((l) => monoW(l, dz) <= dIn)) return ls;
      warn(s, `merge source label "${q}" is too long for its ${Math.round(dw)} px drum; it is cut`); return linesN(g0, q, f, dIn, 2).map((l) => cut1(g0, l, f, dIn)); });
    const tSC = s.sourcesCue != null ? X.at(s.sourcesCue, s.t0 + 0.5) : (srcs.some((q) => q.cue != null) ? null : T0(X, 0.5)), tSrc = X.spread(srcs, 'cue', 0.9, 1.6).map((v, i) => (srcs[i].cue == null && tSC != null ? tSC + 0.3 + i * 0.06 : v)), tM = X.at(s.mergeCue, Math.max(Math.max(...tSrc, s.t0) + 1.0, s.voice ? (s.voice.t0 + s.voice.t1) / 2 : s.t0 + (s.t1 - s.t0) * 0.35)) - 0.4;
    const big = { x: 780, y: Math.max(270, hdr.bottom + 30), w: 640 }; big.h = Math.min(640, 900 - big.y);   // ends 25 px above the rail
    const tBig = Math.max(X.at(tgt.cue, -1e9), tM + Math.max(0, n - 1) * 0.05 + 0.85);
    const bigTl = R.wrap(g0, str(tgt.title), R.font(800, 34), big.w - 120).slice(0, 2), tSec = X.at(s.sectionsCue, tBig + 0.6) - 0.2, cols = secs.length > 8 ? 2 : 1, rows = Math.ceil(secs.length / cols), sTop = big.y + 118 + bigTl.length * 39 + 23;
    const rowP = Math.min(62, (big.y + big.h - 40 - sTop) / Math.max(1, rows)), secW = cols === 2 ? 270 : 400;
    // section chips share one size; it shrinks (to 14 px) until the longest label fits its chip, and a label still too long is ellipsised
    let sz = Math.min(21, rowP * 0.36); while (sz > 14 && secs.some((c) => MW(g0, str(c.label), R.font(700, sz)) > secW - 26)) sz -= 1;
    const secL = secs.map((c) => { const q = str(c.label); if (MW(g0, q, R.font(700, sz)) <= secW - 26) return q; warn(s, `merge section "${q}" is too long for its chip; it is cut`); return cut1(g0, q, R.font(700, sz), secW - 26); });
    const notesY = notes.map((_, i) => big.y + 60 + i * Math.min(185, 560 / Math.max(1, notes.length)));
    const tN = notes.map((x, i) => X.at(x.cue, tBig + 0.8 + i * 1.2));
    const boxes = { target: bx(big.x, big.y, big.w, big.h), sources: bx(120, dTop, Math.max(1, n) * pitch, dh), notes: unionB(notesY.map((y) => bx(120, y, 600, 150))) || bx(120, 330, 600, 150) };
    notes.forEach((x, i) => { boxes[x.id || 'note' + i] = bx(120, notesY[i], 600, 150); });
    const cam = makeCam(X, boxes, ['notes', 'target']);
    if (cam) notes.forEach((x, i) => { tN[i] = cam.defer('notes', tN[i]); });   // a note cued inside the zoom rises once the camera is back
    const tF = X.at(s.flagsCue, (tSrc[n - 1] ?? s.t0) + 0.4);
    api.addFn(L, s.t0 - 5, (g, t) => {
      tag.draw(g, t); camApply(g, cam, t); hdr.draw(g, t);
      srcs.forEach((d, i) => {
        const x = xs[i], u = R.prog(t, tM + i * 0.05, 0.8); if (u >= 1) return; const e = E.p2i(u), cx = lerp(x, 1030, e) + dw / 2, cy = lerp(dTop, 520, e) + dh / 2, k = 1 - 0.6 * e;
        R.rise(g, t, tSrc[i] - 0.3, (g) => { g.save(); g.globalAlpha *= 1 - e; g.translate(cx, cy); g.scale(k, k); g.translate(-dw / 2, -dh / 2);
          drum(g, 0, 0, dw, dh, Math.min(34, dw * 0.24), P); const ls = DL[i], lh = dz * 1.15; ls.forEach((ln, k) => R.text(g, ln, dw / 2, dh * 0.5 + dz * 0.9 + (k - (ls.length - 1) / 2) * lh, R.mono(dz), P.ink, { align: 'center' })); g.restore(); }, 50, 0.35);
        if (d.flag) { const al = Math.min(fade(t, X.at(d.flagCue, tF), 0.2), 1 - fade(t, tM, 0.3)); if (al > 0) R.pop(g, t, X.at(d.flagCue, tF), x + dw / 2, dTop + dh + 30, (g) => { g.globalAlpha *= al; const st = { font: R.font(700, 22), padX: 10, padY: 4, r: 12, stroke: P.amberLine, fill: P.amberBg, color: P.amber }, z = chipSize(g, d.flag, st); chip(g, d.flag, x + dw / 2 - z.w / 2, dTop + dh + 18, st); }); }
      });
      g.save(); g.globalAlpha *= cam ? cam.alpha('target', t) : 1;
      R.pop(g, t, tBig, big.x + big.w / 2, big.y + big.h / 2, (g) => {
        drum(g, big.x, big.y, big.w, big.h, 50, P, { stroke: P.accent });
        const tz = 34, ls = R.wrap(g, str(tgt.title), R.font(800, tz), big.w - 120).slice(0, 2); ls.forEach((ln, k) => R.text(g, ln, big.x + big.w / 2, big.y + 118 + tz * 0.86 + k * tz * 1.15, R.font(800, tz), P.ink, { align: 'center' }));
      });
      secs.forEach((c, i) => { const col = i % cols, row = Math.floor(i / cols), x = cols === 2 ? big.x + 40 + col * 290 : big.x + (big.w - secW) / 2, y = sTop + row * rowP;
        R.rise(g, t, tSec + i * 0.06, (g) => chip(g, secL[i], x, y, { font: R.font(700, sz), padX: 12, padY: 6, r: 12, w: secW, h: Math.round(rowP - 12), stroke: P.soft, fill: P.field, color: P.ink }), 50, 0.3); });
      g.restore();
      g.save(); g.globalAlpha *= cam ? cam.alpha('notes', t) : 1;
      notes.forEach((x, i) => R.rise(g, t, tN[i], (g) => { let y = notesY[i];
        if (x.value != null) { R.text(g, str(x.value), 120, y + 86, R.font(900, 96), P.amber, { tracking: -0.02 }); y += 100; }
        if (x.title) for (const ln of R.wrap(g, str(x.title), R.font(800, 38), 600).slice(0, 2)) { R.text(g, ln, 120, y + 34, R.font(800, 38), P.ink); y += 44; }
        if (x.text) for (const ln of R.wrap(g, str(x.text), R.font(500, 26), 600).slice(0, 3)) { R.text(g, ln, 120, y + 6 + 26, R.font(500, 26), P.soft); y += 32; }
      }));
      g.restore();
    });
  };

  // =====================================================================================================================================
  // mesh (story-briefing day-one s05 a): peers on an ellipse (centre 1240,560, rx 375, ry 300), 150 px circles with a 5 px sky border; every
  // link drawn in a ripple (pale, 2.5 px, .55 opacity, .4 s each, (i % 22) * .04 s apart); message dots (26 px) travel between pairs.
  // =====================================================================================================================================
  S.mesh = (L, s, api) => {
    const X = begin(L, s, api, 'navy'), { P, g0 } = X, nodes = (s.nodes || []).map((x, i) => ({ ...obj(x), i })), n = nodes.length;
    const hdr = header(X, { style: 'head', size: 100, min: 64, maxW: 600 });
    const lab = s.labels ?? nodes.some((nd) => !nd.image), lay = s.layout || {};
    const dOf = (rx, ry) => Math.round(Math.min(150, (2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2)) / Math.max(1, n) * 0.78));
    let cx = lay.cx ?? (lab ? 1260 : 1240), cy = lay.cy ?? 560, rx = lay.rx ?? (lay.shape === 'circle' ? 300 : 375), ry = lay.ry ?? 300, D = dOf(rx, ry);
    // labelled nodes: name labels sit radially outside each node, so the ellipse shrinks until the top label clears y 120 and the
    // bottom label ends 40 px above the progress rail (y 920)
    const lz = n > 8 ? 20 : Math.max(18, Math.min(24, D * 0.17)), lh = lz * 1.18, labH = 2 * lh;
    if (lab && lay.ry == null) for (let k = 0; k < 3; k++) { if (lay.cy == null) cy = 500; ry = Math.min(300, Math.min(cy - 120, 880 - cy) - D / 2 - 12 - labH); if (lay.shape === 'circle' && lay.rx == null) rx = ry; D = dOf(rx, ry); }
    if (!lab && lay.ry == null && cy + ry + D / 2 > 905) { ry = 905 - cy - D / 2; D = dOf(rx, ry); }   // bottom node clears the rail
    const pts = nodes.map((nd, i) => (nd.x != null && nd.y != null ? [nd.x, nd.y] : [cx + Math.cos((i / n) * Math.PI * 2 - Math.PI / 2) * rx, cy + Math.sin((i / n) * Math.PI * 2 - Math.PI / 2) * ry]));
    const idx = new Map(nodes.map((nd, i) => [nd.id || nd.label, i]));
    let links = [];
    if (Array.isArray(s.edges)) links = s.edges.map((e) => [idx.get(e.from), idx.get(e.to), e.cue]).filter((e) => e[0] != null && e[1] != null && e[0] !== e[1]);
    else for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) links.push([i, j]);
    const tN = nodes.map((nd, i) => X.at(nd.cue, X.at(s.nodesCue, s.t0 + 0.3) + i * 0.05)), tL = X.at(s.linksCue, s.t0 + 0.6);
    const tLi = links.map((e, i) => (e[2] != null ? X.at(e[2], tL) : tL + (i % 22) * 0.04));
    let msgs = Array.isArray(s.messages) ? s.messages.map((m, k) => [idx.get(m.from), idx.get(m.to), X.at(m.cue, tL + 0.6 + k * 0.55)]).filter((m) => m[0] != null && m[1] != null)
      : n > 2 && s.messages !== false && s.messages !== 0 ? [[0, 5], [3, 9], [8, 1], [6, 11], [2, 7], [10, 4], [5, 8], [9, 0]].slice(0, typeof s.messages === 'number' ? s.messages : 8).map(([a, b], k) => [a % n, (b % n === a % n ? (b + 1) % n : b % n), T0(X, 1.2 + k * 0.55)]) : [];
    const sub = str(s.sub), sl = sub ? R.wrap(g0, sub, R.font(800, 60), 520, -0.02).slice(0, 4) : [], tSub = X.at(s.subCue, s.t0 + 1.0), subY = Math.max(290, hdr.bottom + 40);
    // initials (a node without an image): the node's own "initials" field when given, else derived from the label (see uniqueInitials)
    const ini = uniqueInitials(nodes.map((nd) => nd.label)).map((v, i) => (nodes[i].initials != null && str(nodes[i].initials).trim() ? str(nodes[i].initials).trim().slice(0, 4) : v));
    nodes.forEach((nd) => { if (nd.initials != null && str(nd.initials).trim().length > 4) warn(s, `mesh node "${str(nd.label)}": initials are cut to 4 characters`); });
    const LB = lab ? nodes.map((nd, i) => { const dx = pts[i][0] - cx, dy = pts[i][1] - cy, m = Math.hypot(dx, dy) || 1, ux = dx / m, uy = dy / m, side = Math.abs(ux) >= 0.35, mw = side ? 170 : 240;
      const ft = fitLines(g0, nd.label, 700, lz, 16, mw, 2) || { z: 16, font: R.font(700, 16), lines: linesN(g0, nd.label, R.font(700, 16), mw, 2) }, h = ft.lines.length * ft.z * 1.18;
      const ax = pts[i][0] + ux * (D / 2 + 12), ay = pts[i][1] + uy * (D / 2 + 12);
      const y0 = side ? ay - h / 2 : uy < 0 ? ay - h : ay;   // top of the block
      return { ...ft, x: ax, y0, align: side ? (ux > 0 ? 'left' : 'right') : 'center' }; }) : [];
    const boxes = {}; nodes.forEach((nd, i) => { boxes[nd.id || 'node' + i] = bx(pts[i][0] - D / 2, pts[i][1] - D / 2, D, D); }); boxes.mesh = unionB(Object.values(boxes)) || bx(cx - rx, cy - ry, 2 * rx, 2 * ry);
    const cam = makeCam(X, boxes);
    api.addFn(L, s.t0 - 5, (g, t) => {
      camApply(g, cam, t); hdr.draw(g, t);
      sl.forEach((ln, k) => R.rise(g, t, tSub + k * 0.05, (g) => R.text(g, ln, 120, subY + 60 * 0.9 + k * 66, R.font(800, 60), P.ink, { tracking: -0.02 })));
      g.save(); g.globalAlpha *= 0.55; links.forEach((e, i) => { const u = E.p2o(R.prog(t, tLi[i], 0.4)); if (u > 0) R.drawPath(g, [pts[e[0]], pts[e[1]]], u, { color: P.soft, width: 2.5 }); }); g.restore();
      msgs.forEach(([a, b, at]) => { const u = (t - at) / 0.9; if (u < 0 || u > 1 + 0.15 / 0.9) return; const e = P1IO(cl(u)); g.save(); g.globalAlpha *= u > 1 ? 1 - (u - 1) * 6 : cl(u * 3); dot(g, lerp(pts[a][0], pts[b][0], e), lerp(pts[a][1], pts[b][1], e), 13, P.ink); g.restore(); });
      nodes.forEach((nd, i) => { const [x, y] = pts[i]; R.pop(g, t, tN[i], x, y, (g) => {
        const im = X.img(nd.image); g.save(); g.beginPath(); g.arc(x, y, D / 2, 0, Math.PI * 2); g.clip(); g.fillStyle = im ? P.inner : (P.dark ? '#0A3A60' : C.white); g.fillRect(x - D / 2, y - D / 2, D, D);
        if (im) cover(g, im, x - D / 2, y - D / 2, D, D, 0.5, 0.14); else { const iz = fitW(g, ini[i], 800, D * 0.3, 12, D - 30); R.text(g, ini[i], x, y + iz * 0.36, R.font(800, iz), P.accent, { align: 'center' }); } g.restore();
        g.lineWidth = Math.max(3, D / 30); g.strokeStyle = P.accent; g.beginPath(); g.arc(x, y, D / 2 - g.lineWidth / 2, 0, Math.PI * 2); g.stroke();
        if (lab && nd.label) { const q = LB[i]; q.lines.forEach((ln, k) => R.text(g, ln, q.x, q.y0 + q.z * 0.86 + k * q.z * 1.18, q.font, P.ink, { align: q.align })); }
      }); });
    });
  };

  // =====================================================================================================================================
  // rings (story-briefing day-6.1 s03): concentric access rings (640 / 420 / 200 px at centre 480,590; 4 px pale and sky borders, light fills;
  // 26/700 ring labels; a solid sky centre with a 110/900 number); on the right rows of 36/800 + a NOW/WILL tag + 30 px pale lines,
  // white name cards 400x84 and role chips. Each ring pops on its cue with its row.
  // =====================================================================================================================================
  S.rings = (L, s, api) => {
    const X = begin(L, s, api, 'navy'), { P, g0 } = X, rings = (s.rings || []).map((x) => obj(x)), ctr = obj(s.center, 'value');
    const names = (s.names || []).map((x) => obj(x, 'name')), roles = (s.roles || s.chips || []).map((x) => obj(x, 'text'));
    const hdr = header(X, { style: 'head', size: 88, min: 60 });
    const nR = rings.length, ccx = 480, ccy = Math.max(590, hdr.bottom + 30 + 320), Do = 640, Di = 200, dia = rings.map((_, j) => Do - j * ((Do - Di) / Math.max(1, nR)));
    const rows = [...rings.map((r, j) => ({ ...r, ring: j })), ...(ctr.title || ctr.text ? [{ ...ctr, ring: -1 }] : [])].filter((r) => r.title || r.text);
    const rTop = Math.max(290, hdr.bottom + 50), lowTop = names.length || roles.length ? 640 : 900, rp = Math.min(110, (lowTop - 20 - rTop) / Math.max(1, rows.length));
    const tR = rings.map((r, j) => X.at(r.cue, s.t0 + 0.6 + j * 0.8)), tC = X.at(ctr.cue, (tR[nR - 1] ?? s.t0) + 0.8);
    const rowAt = (r) => (r.ring >= 0 ? tR[r.ring] + 0.1 : tC + 0.1);
    const nTop = Math.max(rTop + rows.length * rp + 20, Math.min(640, 905 - Math.max(names.length * 100 - 16, roles.length * 80))), tNm = X.spread(names), tRo = X.spread(roles);
    // name cards keep the reference size (400 x 84, 16 apart; 64 tall at the least) and never cut a name: when the column is full they
    // go to 2 (then 3) columns; a name too wide for its card shrinks (34 -> 22 px) and then wraps to 2 lines
    const nmRegion = roles.length ? 880 - 440 - 24 : 880, availH = 905 - nTop;
    let nCols = 1, nH = 84, nGap = 16;
    for (const [c, h, gp] of [[1, 84, 16], [1, 72, 12], [2, 84, 16], [2, 76, 12], [2, 64, 12], [3, 64, 12], [4, 64, 10]]) { nCols = c; nH = h; nGap = gp; if (Math.ceil(names.length / c) * (h + gp) - gp <= availH) break; }
    const nRowsN = Math.ceil(names.length / nCols), nW = Math.min(400, (nmRegion - (nCols - 1) * 16) / nCols), nP = nH + nGap;
    const hyFit = (q, z0, z1, iw, nl) => { for (let z = z0; z >= z1; z -= 1) { const f = R.font(800, z), ls = R.wrap(g0, q.replace(/-(?=\S)/g, '- '), f, iw).map((l) => l.replace(/- /g, '-'));
      if (ls.length <= nl && ls.every((l) => MW(g0, l, f) <= iw + 0.5)) return { z, font: f, lines: ls }; } return null; };
    const NM = names.map((nm) => { const iw = nW - 56;
      const one = fitLines(g0, nm.name, 800, 34, 22, iw, 1); if (one) return one;
      const two = hyFit(str(nm.name), Math.min(28, Math.floor((nH - 16) / 2.24)), 18, iw, 2); if (two) return two;
      const f = R.font(800, 18); return { z: 18, font: f, lines: wrapHard(g0, nm.name, f, iw).slice(0, 3) }; });
    const nPos = names.map((_, i) => ({ x: 960 + Math.floor(i / nRowsN) * (nW + 16), y: nTop + (i % nRowsN) * nP }));
    const roleX = names.length ? (roles.length ? 960 + nmRegion + 24 : 1400) : 960, roleW = names.length ? 440 : 600, roP = Math.min(80, (905 - nTop) / Math.max(1, roles.length)), roF = Math.min(30, (roP - 22) / 1.2), tPulse = s.pulseCue != null ? X.at(s.pulseCue, null) : null;
    const lightFill = (c, a) => hexA(c === C.white ? C.navy : c, a);
    // ring labels sit flat in the band above the next ring (as the reference: 26/700, one line); a label that does not fit the band
    // flat (the narrow inner rings) is set along the band's mid arc instead, shrinking to 18 px; it is never cut
    const RL = rings.map((r, j) => { if (!r.label) return null; const R1 = dia[j] / 2, R0 = (dia[j + 1] ?? Di) / 2, band = R1 - R0, pad = Math.min(36, band * 0.25);
      // the block starts at the reference pad below the ring top and may slide down (up to half the band) where the band is wide
      const flat = (z, maxL = 2) => { const f = R.font(700, z), chord = (yy) => 2 * Math.sqrt(Math.max(0, (R1 - 6) ** 2 - (ccy - yy) ** 2)) - 14;
        for (let capTop = ccy - R1 + pad; capTop <= ccy - R1 + Math.max(pad, band * 0.5); capTop += 6) {
          const ls = R.wrap(g0, str(r.label), f, chord(capTop)); if (ls.length > maxL) continue;
          if (capTop + z * 0.75 + (ls.length - 1) * z * 1.15 + z * 0.25 > ccy - R0 - 6) break;
          if (!ls.every((l, k) => MW(g0, l, f) <= chord(capTop + k * z * 1.15))) continue;
          return { z, font: f, lines: ls, arc: false, y: capTop + z * 0.75 }; }
        return null; };
      const rm = (R1 + R0) / 2, arcAt = (z) => (MW(g0, r.label, R.font(700, z)) <= rm * Math.PI * 1.15 ? { arc: true, text: str(r.label), r: rm, z, font: R.font(700, z) } : null);
      const a = flat(26, 1) || flat(24, 1) || flat(26) || arcAt(26) || flat(24) || flat(22); if (a) return a;
      let z = 24; while (z > 18 && !arcAt(z)) z -= 1; return arcAt(z) || { arc: true, text: str(r.label), r: rm, z: 18, font: R.font(700, 18) }; });
    const boxes = { rings: bx(ccx - Do / 2, ccy - Do / 2, Do, Do), rows: bx(960, rTop, 880, rows.length * rp), names: bx(960, nTop, nCols * (nW + 16) - 16, nRowsN * nP), roles: bx(roleX, nTop, roleW, roles.length * roP) };
    const cam = makeCam(X, boxes);
    api.addFn(L, s.t0 - 5, (g, t) => {
      camApply(g, cam, t); hdr.draw(g, t);
      rings.forEach((r, j) => { const d = dia[j], inner = j > 0; R.pop(g, t, tR[j] - 0.1, ccx, ccy, (g) => {
        g.beginPath(); g.arc(ccx, ccy, d / 2 - 2, 0, Math.PI * 2); g.fillStyle = inner ? lightFill(P.accent, 0.10) : lightFill(P.soft, 0.06); g.fill(); g.lineWidth = 4; g.strokeStyle = inner ? P.accent : P.soft; g.stroke();
        const q = RL[j]; if (!q) return;
        if (q.arc) arcText(g, q.text, ccx, ccy, q.r, -Math.PI / 2, q.font, P.ink);
        else q.lines.forEach((ln, k) => R.text(g, ln, ccx, q.y + k * q.z * 1.15, q.font, P.ink, { align: 'center' }));
      }); });
      g.save(); const k = yoyo(t, tPulse, 0.5, 1.08); g.translate(ccx, ccy); g.scale(k, k); g.translate(-ccx, -ccy);
      R.pop(g, t, tC - 0.1, ccx, ccy, (g) => { g.beginPath(); g.arc(ccx, ccy, Di / 2, 0, Math.PI * 2); g.fillStyle = P.accent; g.fill();
        const v = str(ctr.value), vz = fitW(g, v, 900, 110, 30, Di - 44); R.text(g, v, ccx, ccy + vz * 0.36, R.font(900, vz), P.solidInk, { align: 'center' }); });
      g.restore();
      rows.forEach((r, i) => R.rise(g, t, rowAt(r), (g) => { const y = rTop + i * rp, kz = Math.min(36, rp * 0.33);
        const tw = r.title ? R.text(g, r.title, 960, y + kz * 0.9, R.font(800, kz), P.ink) : 0;
        const tg = tagOf(r.tag); if (tg) { const st = tagStyle(tg.kind, P, 22); st.padY = 4; st.padX = 10; const z = chipSize(g, tg.text, st); chip(g, tg.text, 960 + tw + 12, y + kz * 0.5 - z.h / 2 + 2, st); }
        if (r.text) R.text(g, R.wrap(g, str(r.text), R.font(500, Math.min(30, rp * 0.28)), 880)[0] || '', 960, y + kz * 1.1 + 34, R.font(500, Math.min(30, rp * 0.28)), P.soft);
      }));
      names.forEach((nm, i) => R.rise(g, t, tNm[i], (g) => { const { x, y } = nPos[i], h = nH, q = NM[i]; R.rr(g, x, y, nW, h, 14); g.fillStyle = C.white; g.fill(); if (!P.dark) { g.lineWidth = 3; g.strokeStyle = P.accent; g.stroke(); }
        const lhh = q.z * 1.12, y0 = y + h / 2 - (q.lines.length - 1) * lhh / 2 + q.z * 0.36; q.lines.forEach((ln, k) => R.text(g, ln, x + 28, y0 + k * lhh, q.font, C.navy)); }));
      roles.forEach((ro, i) => R.pop(g, t, tRo[i], roleX + roleW / 2, nTop + i * roP + 30, (g) => chip(g, line1(g, ro.text, R.font(500, roF), roleW - 52), roleX, nTop + i * roP, { font: R.font(500, roF), padX: 26, padY: Math.min(10, (roP - 18 - roF * 1.2) / 2), w: roleW, stroke: P.accent, fill: P.accent, color: P.solidInk })));
    });
  };

  // =====================================================================================================================================
  // exchange (story-briefing day-6.1 s05): two homes (560x560 boxes at x 120 and 1240, top 300, 46/800 titles), a link bar (8 px accent at
  // y 576) that grows .7 s on its cue with a mono 28 label; cards (250x70, white, 3 px accent border, 28/800) rise, then fly across
  // (1.2 s power2.inOut, .18 s apart) and back; tick badges (44 px) pop; borders turn green on the check cue; a status tag below.
  // =====================================================================================================================================
  S.exchange = (L, s, api) => {
    const X = begin(L, s, api, 'light'), { P, g0 } = X, Lh = obj(s.left, 'title'), Rh = obj(s.right, 'title'), lnk = obj(s.link);
    const li = (Lh.items || []).map((x) => obj(x)), ri = (Rh.items || []).map((x) => obj(x)), stt = tagOf(s.status);
    const hdr = header(X, { style: 'head', size: 88, min: 60 });
    // the status pill sits 20 px under the boxes and ends 12 px above the rail (y 925): the boxes give up the height it needs
    const stH = stt ? chipSize(g0, stt.text, tagStyle(stt.kind, P, 24)).h : 0, bTop = Math.max(300, hdr.bottom + 60), bH = Math.min(560, (stt ? 925 - 12 - stH - 20 : 860) - bTop), bW = 560, lx = 120, rxx = 1240, lkY = bTop + 276;
    const titleH = (h) => { const ls = R.wrap(g0, str(h.title), R.font(800, 46), bW - 56).slice(0, 3); return { ls, h: 26 + ls.length * 50.6 + 20 }; };
    const LT = titleH(Lh), RT = titleH(Rh), cardTop = (T, cnt) => { const lo = bTop + T.h + 30, hi = bTop + bH - 30, p = Math.min(90, (hi - lo + 14) / Math.max(1, cnt)), tot = (cnt - 1) * p + Math.min(70, p - 14);
      return { y0: Math.max(lo, Math.min(hi - tot, bTop + bH * 0.58 - tot / 2)), p }; };
    const LC = cardTop(LT, li.length), RC = cardTop(RT, ri.length), cw = 250, ch = (p) => Math.min(70, p - 14);
    // uncued beats fall at fixed fractions of the spoken span (link 8 %, items 18 %, across 30 %, back items 48 %, back 60 %, ticks 80 %, check 90 %)
    const v0 = s.voice ? s.voice.t0 : s.t0 + 0.4, v1 = s.voice ? s.voice.t1 : s.t1 - 1.2, fr = (k) => v0 + (v1 - v0) * k;
    const tBox = T0(X, 0.4), tLk = X.at(lnk.cue, fr(0.08)), tLi = X.at(Lh.itemsCue, Math.max(tLk + 0.4, fr(0.18))) - 0.2, tSend = X.at(s.sendCue, Math.max(tLi + 0.8, fr(0.3)));
    const tRi = X.at(Rh.itemsCue, Math.max(tSend + 1.2, fr(0.48))) - 0.2, tBack = X.at(s.returnCue, Math.max(tRi + 0.6, fr(0.6))), tSign = X.at(s.signCue, Math.max(tBack + 1.2, fr(0.8))), tChk = X.at(s.checkCue, Math.max(tSign + 0.4, fr(0.9))), tSt = X.at(stt && stt.cue, tLk + 0.3);
    const lOut = ri.length ? tRi - 0.3 : 1e9;
    const card = (g, txt, x, y, h, border, tick, tickU) => {
      R.rr(g, x + 1.5, y + 1.5, cw - 3, h - 3, 12); g.fillStyle = C.white; g.fill(); g.lineWidth = 3; g.strokeStyle = border; g.stroke();
      const f = R.font(800, Math.min(28, h * 0.4)); R.text(g, R.wrap(g, str(txt), f, cw - 24)[0] || '', x + cw / 2, y + h / 2 + fpx(f) * 0.36, f, C.navy, { align: 'center' });
      if (tick && tickU > 0) { const u = tickU, k = 0.6 + 0.4 * E.backo(u); g.save(); g.globalAlpha *= cl(u * 2); g.translate(x + cw - 4, y + 4); g.scale(k, k); dot(g, 0, 0, 22, P.dark ? C.sky : C.mid); R.icon(g, 'check', -11, -11, 22, C.white, 1, 3); g.restore(); }
    };
    const boxes = { left: bx(lx, bTop, bW, bH), right: bx(rxx, bTop, bW, bH), link: bx(680, lkY - 60, 560, 100) };
    const cam = makeCam(X, boxes);
    api.addFn(L, s.t0 - 5, (g, t) => {
      camApply(g, cam, t); hdr.draw(g, t);
      [[lx, LT], [rxx, RT]].forEach(([x, T], k) => R.pop(g, t, tBox + k * 0.2, x + bW / 2, bTop + bH / 2, (g) => { box(g, x, bTop, bW, bH, P, { r: 22, stroke: P.accent });
        T.ls.forEach((ln, j) => R.text(g, ln, x + 4 + 28, bTop + 4 + 22 + 46 * 0.9 + j * 50.6, R.font(800, 46), P.ink)); }));
      const u = E.p3o(R.prog(t, tLk, 0.7)); if (u > 0) { g.fillStyle = P.accent; g.fillRect(lx + bW, lkY, (rxx - lx - bW) * u, 8); }
      if (lnk.label) R.rise(g, t, X.at(lnk.labelCue, tLk + 0.3), (g) => R.text(g, lnk.label, 960, lkY - 28, R.mono(28), P.accent, { align: 'center', upper: true, tracking: 0.14 }));
      if (stt) R.rise(g, t, tSt, (g) => { const st = tagStyle(stt.kind, P, 24), z = chipSize(g, stt.text, st); chip(g, stt.text, 960 - z.w / 2, bTop + bH + 20, st); });
      const h1 = ch(LC.p), h2 = ch(RC.p);
      li.forEach((c, i) => { const a = tLi + i * 0.15, al = Math.min(fade(t, a, 0.3), 1 - fade(t, lOut, 0.3)); if (al <= 0) return; const m = P2IO(R.prog(t, tSend + i * 0.18, 1.2)), y = LC.y0 + i * LC.p, ry = (1 - E.p3o(R.prog(t, a, 0.3))) * 30;
        g.save(); g.globalAlpha *= al; card(g, c.label, lerp(lx + 60, rxx + 60, m), y + ry, h1, P.dark ? C.sky : C.mid, false, 0); g.restore(); });
      ri.forEach((c, i) => { const a = tRi + i * 0.12, al = fade(t, a, 0.3); if (al <= 0) return; const m = P2IO(R.prog(t, tBack + i * 0.18, 1.2)), y = RC.y0 + i * RC.p, ry = (1 - E.p3o(R.prog(t, a, 0.3))) * 30;
        const gu = fade(t, tChk + i * 0.1, 0.3), bc = gu >= 1 ? C.green : (P.dark ? C.sky : C.mid);
        g.save(); g.globalAlpha *= al; card(g, c.label, lerp(rxx + 60, lx + 60, m), y + ry, h2, bc, s.signCue != null || s.ticks !== false, R.prog(t, tSign + i * 0.12, 0.36)); g.restore(); });
    });
  };

  // =====================================================================================================================================
  // architecture (story-briefing day-7 s03): nested boxes (.bx: 4 px soft border, radius 22, title 40/800, sub 26; inner boxes 3 px, 34/800,
  // 22), dashed zones (3 px mid, radius 30, 20 px out), database drums, module chips (24/700), orthogonal arrows (6 px, triangle heads,
  // mid on light, sky on navy), a PROPOSED tag, and a camera that frames named parts. Nodes are laid out automatically: a layered layout
  // over the edges ("lr" or "tb"), children stacked inside their parent, chips flowed in rows, "below" nodes in a band underneath; any
  // top-level node with x and y is placed by hand. Edges are routed as right-angle paths that avoid every other box.
  // =====================================================================================================================================
  function archLayout(X, top0, grow = 0, ts = 1) {
    const { s, g0 } = X;
    const nodes = (s.nodes || []).map((n, i) => ({ ...obj(n), id: str((n && n.id) || 'n' + i), idx: i, kids: [], wFixed: !!(n && n.w != null), hFixed: !!(n && n.h != null) }));
    const byId = new Map(nodes.map((n) => [n.id, n]));
    nodes.forEach((n) => { const p = n.parent != null && byId.get(str(n.parent)); if (p && p !== n) n.par = p; });
    nodes.forEach((n) => { let a = n.par, d = 0; while (a && d < 6) { if (a === n) { n.par = null; break; } a = a.par; d++; } if (d >= 6) n.par = null; });
    nodes.forEach((n) => { if (n.par) n.par.kids.push(n); });
    nodes.forEach((n) => { let d = 0, a = n.par; while (a) { d++; a = a.par; } n.depth = d; n.kind = n.kind || 'box'; });
    // ts: text scale, > 1 when the diagram is scaled down a lot, so titles and subs keep a readable size on screen
    const TF = (d) => (d === 0 ? { t: Math.round(40 * ts), s: Math.round(26 * ts), py: 22, px: 28, lw: 4, minW: 280, minH: 0 } : { t: Math.round(34 * ts), s: Math.round(22 * ts), py: 18, px: 24, lw: 3, minW: 260, minH: 110 });
    const fT = (tf) => R.font(800, tf.t), fS = (tf) => R.font(500, tf.s);
    function measure(n) {
      if (n.kind === 'chip') { const f = R.font(700, 24); n.w = n.w || Math.ceil(MW(g0, str(n.label), f) + 32 + 6); n.h = n.h || 51; return; }
      // a drum alone in its layer keeps the Day 7 size (370 x 380); a drum that shares its layer (a stack of stores) is 300 x 230, so a
      // column of drums does not dwarf the boxes next to it
      if (n.kind === 'drum') { n.dt = Math.round(40 * ts); n.ds = Math.round(26 * ts); const f = R.font(800, n.dt); n.tl = R.wrap(g0, str(n.label), f, (n.short ? 260 : 300) * ts); n.w = n.w || Math.max(n.short ? 300 : 370, Math.ceil(Math.max(0, ...n.tl.map((l) => MW(g0, l, f))) + 80));
        n.h = n.h || (n.short ? Math.max(230, 140 + n.tl.length * n.dt * 1.1 + (n.sub ? n.ds * 1.25 + 14 : 0)) : 380); n.sl = n.sub ? R.wrap(g0, str(n.sub), R.font(500, n.ds), n.w - 60) : []; return; }
      const tf = TF(n.depth), maxTW = n.w ? n.w - 2 * (tf.px + tf.lw) : n.kids.length ? 640 : 520;
      n.tf = tf; n.tl = R.wrap(g0, str(n.label), fT(tf), maxTW); n.sl = n.sub ? R.wrap(g0, str(n.sub), fS(tf), maxTW) : [];
      const textW = Math.max(0, ...n.tl.map((l) => MW(g0, l, fT(tf))), ...n.sl.map((l) => MW(g0, l, fS(tf))));
      const hh = tf.lw + tf.py + n.tl.length * tf.t * 1.1 + (n.sl.length ? 8 + n.sl.length * tf.s * 1.25 : 0) + tf.py + tf.lw;
      const w0 = Math.max(tf.minW, Math.ceil(textW + 2 * (tf.px + tf.lw)));
      if (!n.kids.length) { n.w = n.w || w0; n.h = n.h || Math.max(tf.minH, Math.ceil(hh)); n.hh = hh; return; }
      n.kids.forEach(measure);
      const inset = 40, blocks = n.kids.filter((k) => k.kind !== 'chip');
      let inner = Math.max(n.w ? n.w - 2 * inset : 0, 440, ...blocks.map((k) => k.w), w0 - 2 * inset);
      const chipsW = n.kids.filter((k) => k.kind === 'chip').reduce((a, k) => a + k.w + 14, -14); if (!n.w && chipsW > inner && blocks.length === 0) inner = Math.min(640, chipsW);
      let y = Math.round(hh - 6), prev = null, rowX = inset, rowY = 0;
      for (const k of n.kids) {
        if (k.kind === 'chip') {   // chips flow in rows (gap 14, row pitch 70); 60 px below a box
          if (prev !== 'chip') { if (prev) y += 60; rowX = inset; rowY = y; }
          else if (rowX + k.w > inset + inner) { rowX = inset; rowY += 70; }
          k.rx = rowX; k.ry = rowY; rowX += k.w + 14; prev = 'chip'; continue;
        }
        if (prev === 'chip') y = rowY + 51 + 50; else if (prev) y += 70;
        if (k.kind !== 'drum' && !k.kids.length) k.w = inner; k.rx = inset + (inner - k.w) / 2; k.ry = y; y += k.h; prev = 'box';
      }
      const bottom = prev === 'chip' ? rowY + 51 : y;
      n.w = n.w || inner + 2 * inset; n.h = n.h || Math.ceil(bottom + 56); n.hh = hh;
    }
    const tops = nodes.filter((n) => !n.par); tops.forEach(measure);
    const anc = (n) => { let a = n; while (a.par) a = a.par; return a; };
    const edges = (s.edges || []).map((e, i) => ({ ...e, i, a: byId.get(str(e.from)), b: byId.get(str(e.to)) })).filter((e) => e.a && e.b && e.a !== e.b);
    const manual = tops.filter((n) => n.x != null && n.y != null), main = tops.filter((n) => n.place !== 'below' && !manual.includes(n)), below = tops.filter((n) => n.place === 'below' && !manual.includes(n));
    const dir = (s.layout && s.layout.direction) === 'tb' ? 'tb' : 'lr', G = (s.layout && s.layout.gap) ?? (dir === 'lr' ? 80 : 70), SG = (s.layout && s.layout.stackGap) ?? 50;
    const tE = []; edges.forEach((e) => { const a = anc(e.a), b = anc(e.b); if (a !== b && main.includes(a) && main.includes(b)) tE.push([a, b]); });
    main.forEach((n) => { n.L = typeof n.layer === 'number' ? n.layer : 0; });
    for (let it = 0; it < main.length; it++) for (const [a, b] of tE) if (typeof b.layer !== 'number' && b.L <= a.L && a.L < main.length) b.L = a.L + 1;
    const layers = []; main.forEach((n) => { (layers[n.L] = layers[n.L] || []).push(n); });
    const LY = layers.filter(Boolean);
    LY.forEach((ly) => { if (ly.length < 2) return; const ds = ly.filter((n) => n.kind === 'drum'); ds.forEach((n) => { n.short = true; if (!n.wFixed) n.w = 0; if (!n.hFixed) n.h = 0; measure(n); });
      const dw = Math.max(0, ...ds.map((n) => n.w)), dh = Math.max(0, ...ds.map((n) => n.h)); ds.forEach((n) => { if (!n.wFixed) n.w = dw; if (!n.hFixed) n.h = dh; if (n.sub) n.sl = R.wrap(g0, str(n.sub), R.font(500, n.ds), n.w - 60); }); });   // stacked drums share one size
    LY.forEach((ly, li) => { if (li) ly.forEach((n) => { const pr = tE.filter(([, b]) => b === n).map(([a]) => a.ord ?? 0); n.bc = pr.length ? pr.reduce((p, q) => p + q, 0) / pr.length : n.idx; });
      ly.sort((p, q) => (p.order ?? (li ? p.bc : p.idx)) - (q.order ?? (li ? q.bc : q.idx))); ly.forEach((n, k) => (n.ord = k)); });
    // widen (lr only): when the diagram is limited by height, the caller asks each layer to grow by "grow" natural px, so the diagram
    // fills the content width as the reference does (day-7: x 120..1800); nodes are re-measured at the new width (fewer wrapped lines)
    const growable = (ly) => ly.filter((n) => !n.wFixed && n.kind !== 'chip' && n.kind !== 'drum'); let nGrow = 0;   // drums keep their width (no flat pancakes)
    if (dir === 'lr') LY.forEach((ly) => { const gs = growable(ly); if (!gs.length) return; nGrow++; if (!(grow > 0)) return; const thick = Math.max(...ly.map((n) => n.w));
      gs.forEach((n) => { n.w = Math.round(thick + grow); if (!n.hFixed) n.h = 0; measure(n); }); });
    // place layers
    let cur = 0; const along = dir === 'lr' ? 'w' : 'h', across = dir === 'lr' ? 'h' : 'w';
    const span = LY.map((ly) => ly.reduce((a, n) => a + n[across], 0) + SG * (ly.length - 1)), maxSpan = Math.max(0, ...span);
    LY.forEach((ly, li) => { const thick = Math.max(...ly.map((n) => n[along])); let c = (maxSpan - span[li]) / 2;
      ly.forEach((n) => { const off = (thick - n[along]) / 2; if (dir === 'lr') { n.ax = cur + off; n.ay = c; } else { n.ay = cur + off; n.ax = c; } c += n[across] + SG; }); cur += thick + G; });
    let cw = Math.max(0, cur - G), chh = maxSpan; if (dir === 'tb') { const tmp = cw; cw = chh; chh = tmp; }
    // below band
    let by = chh + (main.length ? 60 : 0);
    below.forEach((n) => { let l = 0, r = cw; if (Array.isArray(n.span)) { const sp = n.span.map((id) => byId.get(str(id))).filter((q) => q && q.ax != null); if (sp.length) { l = Math.min(...sp.map((q) => q.ax)); r = Math.max(...sp.map((q) => q.ax + q.w)); } }
      if (!n.wFixed && n.w < r - l) { n.w = r - l; if (!n.hFixed && !n.kids.length && n.kind === 'box') { n.h = 0; measure(n); } }   // re-wrap at the spanned width
      n.ax = l; n.ay = by; by += n.h + 30; if (r > cw) cw = r; });
    const chTot = below.length ? by - 30 : chh;
    // fit into 120..1800 x top0..890 (uniform scale, never above 1), centred horizontally
    const k = Math.min(1, 1680 / Math.max(1, cw), (890 - top0) / Math.max(1, chTot)), ox = 120 + (1680 - cw * k) / 2, oy = top0;
    const toNat = (x, y) => [(x - ox) / k, (y - oy) / k];
    manual.forEach((n) => { const [x, y] = toNat(n.x, n.y); n.ax = x; n.ay = y; if (n.w0 == null) {} });
    // absolute positions of children (natural units)
    const place = (n) => { for (const c of n.kids) { c.ax = n.ax + c.rx; c.ay = n.ay + c.ry; place(c); } };
    tops.forEach(place);
    nodes.forEach((n) => { n.box = { l: n.ax, t: n.ay, r: n.ax + n.w, b: n.ay + n.h }; });
    // zones
    const zones = (s.zones || []).map((z, i) => { const zz = obj(z); const ms = (zz.contains || []).map((id) => byId.get(str(id))).filter(Boolean); if (!ms.length) return null; const u = unionB(ms.map((m) => m.box)); const pad = zz.pad ?? 20;
      return { ...zz, id: str(zz.id || 'zone' + i), box: { l: u.l - pad, t: u.t - pad, r: u.r + pad, b: u.b + pad } }; }).filter(Boolean);
    // routing: right-angle candidates, the first one that crosses no other box wins
    const isAnc = (a, n) => { let p = n.par; while (p) { if (p === a) return true; p = p.par; } return false; };
    const segHit = (p, q, r) => { const e = 0.5; if (Math.abs(p[1] - q[1]) < e) { const y = p[1], x1 = Math.min(p[0], q[0]), x2 = Math.max(p[0], q[0]); return y > r.t && y < r.b && x2 > r.l && x1 < r.r; }
      if (Math.abs(p[0] - q[0]) < e) { const x = p[0], y1 = Math.min(p[1], q[1]), y2 = Math.max(p[1], q[1]); return x > r.l && x < r.r && y2 > r.t && y1 < r.b; } return false; };
    function route(e) {
      const a = e.a, b = e.b, A = a.box, B = b.box, obst = nodes.filter((n) => n !== a && n !== b && !isAnc(n, a) && !isAnc(n, b) && !isAnc(a, n) && !isAnc(b, n)).map((n) => ({ l: n.box.l - 6, t: n.box.t - 6, r: n.box.r + 6, b: n.box.b + 6 }));
      const clean = (pts) => { for (let i = 1; i < pts.length; i++) for (const r of obst) if (segHit(pts[i - 1], pts[i], r)) return false; return true; };
      const acx = (A.l + A.r) / 2, acy = (A.t + A.b) / 2, bcx = (B.l + B.r) / 2, bcy = (B.t + B.b) / 2;
      const oy0 = Math.max(A.t, B.t), oy1 = Math.min(A.b, B.b), ox0 = Math.max(A.l, B.l), ox1 = Math.min(A.r, B.r);
      const dx = Math.max(B.l - A.r, A.l - B.r), dy = Math.max(B.t - A.b, A.t - B.b), H = [], V = [];
      if (B.l >= A.r - 1 || B.r <= A.l + 1) { const rt = B.l >= A.r - 1, sx = rt ? A.r : A.l, ex = rt ? B.l : B.r;
        if (oy1 - oy0 > 16) H.push([[sx, (oy0 + oy1) / 2], [ex, (oy0 + oy1) / 2]]);
        for (const mx of [(sx + ex) / 2, sx + (rt ? 30 : -30), ex + (rt ? -30 : 30)]) H.push([[sx, acy], [mx, acy], [mx, bcy], [ex, bcy]]);
        if (dy > 0) H.push([[sx, acy], [bcx, acy], [bcx, B.t > A.b ? B.t : B.b]]); }
      if (B.t >= A.b - 1 || B.b <= A.t + 1) { const dn = B.t >= A.b - 1, sy = dn ? A.b : A.t, ey = dn ? B.t : B.b;
        if (ox1 - ox0 > 16) V.push([[(ox0 + ox1) / 2, sy], [(ox0 + ox1) / 2, ey]]);
        for (const my of [(sy + ey) / 2, sy + (dn ? 30 : -30), ey + (dn ? -30 : 30)]) V.push([[acx, sy], [acx, my], [bcx, my], [bcx, ey]]);
        if (dx > 0) V.push([[acx, sy], [acx, bcy], [B.l > A.r ? B.l : B.r, bcy]]); }
      const cands = e.prefer === 'vertical' || (dy > dx && e.prefer !== 'horizontal') ? [...V, ...H] : [...H, ...V];
      const allT = Math.min(...nodes.map((n) => n.box.t)) - 34, allB = Math.max(...nodes.map((n) => n.box.b)) + 34;
      cands.push([[acx, A.t], [acx, allT], [bcx, allT], [bcx, B.t]], [[acx, A.b], [acx, allB], [bcx, allB], [bcx, B.b]]);
      for (const c of cands) if (clean(c)) return c;
      return cands[0] || [[acx, acy], [bcx, bcy]];
    }
    edges.forEach((e) => { e.pts = route(e); });
    return { nodes, byId, tops, edges, zones, k, ox, oy, cw, ch: chTot, dir, nGrow };
  }
  S.architecture = (L, s, api) => {
    const X = begin(L, s, api, 'light'), { P } = X;
    const tag = topTag(X), hdr = header(X, { style: 'head', size: 84, min: 56, maxW: 1680 - (tag.w ? tag.w + 40 : 0) });
    const top0 = Math.round(hdr.bottom + 38); let A = archLayout(X, top0), ts = 1;
    // a diagram scaled well down gets larger text (up to 1.4x) so a top-level sub reads at about 23 px on screen
    if (!(s.layout && s.layout.textScale != null)) for (let it = 0; it < 3 && A.k < 0.88; it++) { const nt = Math.min(1.4, Math.max(1, 23 / (26 * A.k))); if (Math.abs(nt - ts) < 0.03) break; ts = nt; A = archLayout(X, top0, 0, ts); }
    else { ts = Math.max(0.6, Math.min(2, +s.layout.textScale || 1)); A = archLayout(X, top0, 0, ts); }
    // a height-limited diagram (k < 1 set by the height) is widened until it fills the 1680 px content box (each layer at most +480 px)
    if (!(s.layout && s.layout.widen === false)) for (let it = 0, gr = 0; it < 4 && A.nGrow && A.k < 1 && A.cw * A.k < 1680 - 24 && gr < 480; it++) {
      gr = Math.min(480, gr + (1680 / A.k - A.cw) / A.nGrow); A = archLayout(X, top0, gr, ts); }
    const { nodes, edges, zones, k, ox, oy } = A;
    // cue times: top-level nodes spread over the scene when uncued; children follow their parent (+.3 s, .12 s apart)
    const tops = A.tops, tTop = X.spread(tops);
    tops.forEach((n, i) => { n.at = tTop[i]; });
    const setKids = (n) => { n.kids.forEach((c, j) => { c.at = c.cue != null ? X.at(c.cue, n.at + 0.3 + j * 0.12) : n.at + 0.3 + j * 0.12; if (c.cue != null && c.kind === 'chip') { /* stagger chips that share a cue */ const same = n.kids.filter((q) => q.kind === 'chip' && q.cue === c.cue); c.at += same.indexOf(c) * 0.12 - 0.2; } setKids(c); }); };
    tops.forEach(setKids);
    zones.forEach((z, i) => { z.at = X.at(z.cue, Math.min(...(z.contains || []).map((id) => (A.byId.get(str(id)) || {}).at ?? 1e9)) - 0.2) + i * 0.15; });
    edges.forEach((e) => { e.at = X.at(e.cue, Math.max(e.a.at, e.b.at) + 0.4); e.draw = trim(e.pts, e.head === false ? 0 : 14); });
    // a zone grows with its members: it appears around the first member(s) and widens (.45 s, power3.out) as each later member appears,
    // so it never stands as a big empty box; its final box is the union of all members + pad
    zones.forEach((z) => { const ms = (z.contains || []).map((id) => A.byId.get(str(id))).filter(Boolean), pad = z.pad ?? 20;
      const ts = [...new Set(ms.map((m) => Math.max(m.at, z.at)))].sort((p, q) => p - q);
      z.steps = ts.map((tt) => { const u = unionB(ms.filter((m) => Math.max(m.at, z.at) <= tt).map((m) => m.box)); return { at: tt, b: { l: u.l - pad, t: u.t - pad, r: u.r + pad, b: u.b + pad } }; });
      z.boxAt = (t) => { const st = z.steps; let k = 0; while (k + 1 < st.length && st[k + 1].at <= t) k++; if (k === 0) return st[0].b;
        const u = E.p3o(R.prog(t, st[k].at, 0.45)), a = st[k - 1].b, b = st[k].b; return { l: lerp(a.l, b.l, u), t: lerp(a.t, b.t, u), r: lerp(a.r, b.r, u), b: lerp(a.b, b.b, u) }; }; });
    const S2 = (q) => ({ l: ox + q.l * k, t: oy + q.t * k, r: ox + q.r * k, b: oy + q.b * k });
    const boxes = {}; nodes.forEach((n) => { boxes[n.id] = S2(n.box); }); zones.forEach((z) => { boxes[z.id] = S2(z.box); });
    const cutIds = [...tops.map((n) => n.id), ...zones.map((z) => z.id)];
    const cam = makeCam(X, boxes, cutIds);
    const stl = (n) => { const st = str(n.style).toLowerCase(); return {
      stroke: st === 'solid' ? P.accent : st === 'amber' ? P.amberLine : st === 'red' ? P.red : n.kind === 'drum' && n.depth === 0 ? P.soft : P.soft,
      fill: st === 'solid' ? P.accent : st === 'amber' ? P.amberBg : st === 'red' ? 'rgba(192,57,43,0.10)' : P.field,
      ink: st === 'solid' ? P.solidInk : st === 'amber' ? P.amber : st === 'red' ? P.red : P.ink, sub: st === 'solid' ? P.solidInk : P.soft, dash: st === 'dashed' ? [12, 8] : null }; };
    function paint(g, n) {
      const { l, t } = n.box, w = n.w, h = n.h, c = stl(n);
      if (n.kind === 'chip') { chip(g, str(n.label), l, t, { font: R.font(700, 24), padX: 16, padY: 8, r: 12, w, stroke: c.stroke, fill: c.fill, color: c.ink, dash: c.dash, align: 'left' }); return; }
      if (n.kind === 'drum') { const ry = Math.min(50, Math.max(24, h * 0.09)); drum(g, l, t, w, h, ry, P, { stroke: c.stroke, fill: c.fill }); const f = R.font(800, n.dt), lh = n.dt * 1.1, sh = n.ds * 1.25, all = n.tl.length * lh + (n.sl.length ? 14 + n.sl.length * sh : 0), cy = t + h / 2 + ry / 2 - 8;
        n.tl.forEach((ln, j) => R.text(g, ln, l + w / 2, cy - all / 2 + j * lh + n.dt * 0.8, f, c.ink, { align: 'center' })); n.sl.forEach((ln, j) => R.text(g, ln, l + w / 2, cy - all / 2 + n.tl.length * lh + 14 + j * sh + n.ds * 0.8, R.font(500, n.ds), c.sub, { align: 'center' })); return; }
      const tf = n.tf; box(g, l, t, w, h, P, { lw: tf.lw, r: 22, stroke: c.stroke, fill: c.fill, dash: c.dash });
      let y = t + tf.lw + tf.py + tf.t * 0.9; const x = l + tf.lw + tf.px;
      n.tl.forEach((ln) => { R.text(g, ln, x, y, R.font(800, tf.t), c.ink); y += tf.t * 1.1; });
      y += 8 - tf.t * 0.2 + tf.s * 0.3; n.sl.forEach((ln) => { R.text(g, ln, x, y, R.font(500, tf.s), c.sub); y += tf.s * 1.25; });
      const tg = tagOf(n.tag); if (tg) { const st = tagStyle(tg.kind, P, 20); const z = chipSize(g, tg.text, st); chip(g, tg.text, l + w - tf.lw - 14 - z.w, t + tf.lw + 14, st); }
    }
    function drawNode(g, n, t) {
      if (t < n.at) return;
      const body = (g) => { paint(g, n); for (const c of n.kids) drawNode(g, c, t); };
      const cx = (n.box.l + n.box.r) / 2, cy = (n.box.t + n.box.b) / 2;
      if (n.depth === 0 || n.kind === 'drum') R.pop(g, t, n.at, cx, cy, body);
      else R.rise(g, t, n.at, body, 50, n.kind === 'chip' ? 0.3 : 0.4);
    }
    api.addFn(L, s.t0 - 5, (g, t) => {
      tag.draw(g, t); camApply(g, cam, t); hdr.draw(g, t);
      g.save(); g.translate(ox, oy); g.scale(k, k);
      zones.forEach((z) => { if (t < z.at) return; g.save(); g.globalAlpha *= cam ? cam.alpha(z.id, t) : 1; const zb = z.boxAt(t); R.pop(g, t, z.at, (zb.l + zb.r) / 2, (zb.t + zb.b) / 2, (g) => {
        R.rr(g, zb.l + 1.5, zb.t + 1.5, zb.r - zb.l - 3, zb.b - zb.t - 3, 30); g.lineWidth = 3; g.strokeStyle = P.zone; g.setLineDash([9, 7]); g.stroke(); g.setLineDash([]);
        if (z.label) { const f = R.mono(22), w = MW(g, z.label, f, 0.12, true); g.fillStyle = P.bg; g.fillRect(zb.l + 28, zb.t - 14, w + 20, 28); R.text(g, z.label, zb.l + 38, zb.t + 8, f, P.zone, { upper: true, tracking: 0.12 }); }
      }); g.restore(); });
      for (const n of A.tops) { g.save(); g.globalAlpha *= cam ? cam.alpha(n.id, t) : 1; drawNode(g, n, t); g.restore(); }
      edges.forEach((e) => {
        if (t < e.at) return; const col = e.style === 'amber' ? P.amberLine : P.accent;
        g.save(); if (cam) { const top = (n) => { let a = n; while (a.par) a = a.par; return a.id; }; g.globalAlpha *= Math.min(cam.alpha(top(e.a), t), cam.alpha(top(e.b), t)); }
        if (e.dashed) { g.save(); g.globalAlpha *= fade(t, e.at, 0.5); arrow(g, e.draw, 1, col, { dash: [14, 12], head: e.head === false ? false : undefined }); g.restore(); }
        else arrow(g, e.draw, E.p2o(R.prog(t, e.at, 0.5)), col, { head: e.head === false ? false : undefined });
        if (e.label) { // a mono chip sitting on the edge (day-7 "CONTRACT"): above the middle of its longest horizontal run, or beside a vertical one
          let best = null; for (let i = 1; i < e.pts.length; i++) { const a = e.pts[i - 1], b = e.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!best || L > best.L) best = { a, b, L }; }
          const st = { font: R.mono(26), padX: 10, padY: 3, r: 8, lw: 3, upper: true, tracking: 0.1, stroke: P.soft, fill: P.dark ? hexA(C.navy, 0.9) : C.white, color: P.ink }, z = chipSize(g, e.label, st);
          const hz = Math.abs(best.a[1] - best.b[1]) < 1, mx = (best.a[0] + best.b[0]) / 2, my = (best.a[1] + best.b[1]) / 2, lx = hz ? mx - z.w / 2 : mx + 14, ly = hz ? my - z.h - 8 : my - z.h / 2;
          R.pop(g, t, e.at + 0.3, lx + z.w / 2, ly + z.h / 2, (g) => chip(g, e.label, lx, ly, st)); }
        g.restore();
      });
      g.restore();
    });
  };

  // =====================================================================================================================================
  // promotion (story-briefing day-7 s02): optional origin (a 70 px sky dot, 44/800 label, a 38 px chip) or a trunk with branches (S-curves
  // M x 385 C x+60 385, x+60 y, x+130 y L x+330 y); stage chips (340 wide, 46/700, top 600, the last solid) joined by 6 px arrows that
  // draw on their cues; a dashed (14 12) curved return arrow M1475 700 C1475 800, 390 800, 390 712 that fades in, with a 38 px note.
  // =====================================================================================================================================
  S.promotion = (L, s, api) => {
    const X = begin(L, s, api, 'navy'), { P, g0 } = X, st = (s.stages || []).map((x) => obj(x)), n = st.length, org = s.origin ? obj(s.origin) : null, br = s.branches ? obj(s.branches, 'count') : null, ret = s.return ? obj(s.return) : null;
    const tag = topTag(X, 30), hdr = header(X, { style: 'head', size: 84, min: 56, maxW: 1680 - (tag.w ? tag.w + 40 : 0) });
    // stage pills keep the reference type (46/700, at the least 30/700) and are never cut: the pill widens to its label (uniform width,
    // 340 at the least for 1-3 stages), a label wraps to 2 lines at 30 px, and a chain that does not fit 1680 px wraps to 2 (3) rows
    const GAP = 110, fitRow = (per) => { const wMax = Math.min(560, (1680 - (per - 1) * GAP) / per), wMin = Math.min(wMax, n <= 3 ? 340 : 200);
      for (let z = 46; z >= 30; z -= 2) { const ww = Math.max(...st.map((q) => MW(g0, str(q.label), R.font(700, z)))) + 44; if (ww <= wMax) return { z, w: Math.max(wMin, Math.ceil(ww)), lines: st.map((q) => [str(q.label)]) }; }
      const L2 = st.map((q) => R.wrap(g0, str(q.label), R.font(700, 30), wMax - 44)); if (L2.every((l) => l.length <= 2 && l.every((x) => MW(g0, x, R.font(700, 30)) <= wMax - 44))) return { z: 30, w: Math.max(wMin, Math.ceil(Math.max(...L2.flat().map((x) => MW(g0, x, R.font(700, 30)))) + 44)), lines: L2 };
      return null; };
    let nRows = 1, LY = null; for (nRows = 1; nRows <= 3 && !(LY = fitRow(Math.ceil(n / nRows))); nRows++);
    if (!LY) { nRows = Math.min(3, n); const per = Math.ceil(n / nRows), wMax = Math.min(560, (1680 - (per - 1) * GAP) / per); LY = { z: 30, w: wMax, lines: st.map((q) => wrapHard(g0, q.label, R.font(700, 30), wMax - 44)) }; }
    const per = Math.ceil(n / nRows), w = LY.w, fz = LY.z, maxL = Math.max(1, ...LY.lines.map((l) => l.length)), chH = Math.round(Math.max(76, maxL * fz * 1.15 + 26)), rowP = chH + 120;
    const top = s.stagesTop ?? (nRows > 1 ? (org || br ? 500 : Math.max(400, hdr.bottom + 120)) : org || br ? 600 : Math.max(480, hdr.bottom + 200));
    const pitch = per > 1 ? Math.min(560, (1680 - w) / (per - 1)) : 0, x0 = per > 1 ? Math.max(120, Math.min(200, (1920 - ((per - 1) * pitch + w)) / 2)) : 960 - w / 2;
    const pos = st.map((_, i) => ({ x: x0 + (i % per) * pitch, y: top + Math.floor(i / per) * rowP })), xs = pos.map((p) => p.x);
    const tS = X.spread(st), tA = st.map((q, i) => (i < n - 1 ? X.at(q.arrowCue, tS[i] + 0.4) : null));
    const ar = st.slice(0, -1).map((_, i) => { const a = pos[i], b = pos[i + 1];
      if (Math.abs(a.y - b.y) < 1) return [[a.x + w + 5, a.y + chH / 2], [b.x - 15, b.y + chH / 2]];
      const my = a.y + chH + (b.y - a.y - chH) / 2, ax = a.x + w / 2, bx0 = b.x + w / 2; return [[ax, a.y + chH + 6], [ax, my], [bx0, my], [bx0, b.y - 14]]; });
    let rp = null, tRet = null, note = null;
    if (ret && n > 1) { const fi = Math.min(n - 1, ret.from ?? n - 1), ti = Math.max(0, Math.min(n - 1, ret.to ?? 0)), A = pos[fi], Bp = pos[ti];
      tRet = X.at(ret.cue, (tS[n - 1] ?? s.t0) + 1.0);
      if (Math.abs(A.y - Bp.y) < 1) { const sx = A.x + w / 2 - 15, ex = Bp.x + w / 2 + 20, y0 = A.y + chH + 19, y1 = A.y + chH + 31, cyy = A.y + chH + 119;
        rp = Array.from({ length: 41 }, (_, j) => cubicAt([[sx, y0], [sx, cyy], [ex, cyy], [ex, y1]], j / 40)); note = ret.label ? { x: (sx + ex) / 2, y: A.y + chH + 150 + 38 * 0.9 } : null; }
      else { const by = A.y + chH + 60, lx = Math.max(60, x0 - 60), sx = A.x + w / 2;   // under the lower row, up the left side, into the first stage
        rp = [[sx, A.y + chH + 16], [sx, by], [lx, by], [lx, Bp.y + chH / 2], [Bp.x - 16, Bp.y + chH / 2]]; note = ret.label ? { x: 960, y: Math.min(965, by + 34 + 38 * 0.9) } : null; }
      if (note) { note.text = str(ret.label); note.at = X.at(ret.labelCue, tRet + 0.2); } }
    const tO = org ? X.at(org.cue, s.t0 + 0.6) : 0, tOn = org ? X.at(org.noteCue, tO + 0.5) : 0;
    const B = br ? Array.from({ length: Math.max(1, Math.min(8, +br.count || 5)) }, (_, i) => [200 + i * 210, i % 2 ? 470 : 300]) : [];
    const tTr = br ? X.at(br.trunkCue, s.t0 + 0.4) : 0, tB = br ? X.at(br.cue, tTr + 0.6) - 0.2 : 0;
    const boxes = { stages: unionB(pos.map((p) => bx(p.x, p.y, w, chH))) || bx(200, top, w, chH) }; st.forEach((q, i) => { boxes[q.id || 'stage' + i] = bx(pos[i].x, pos[i].y, w, chH); }); if (org) boxes.origin = bx(200, 300, 700, 140);
    const cam = makeCam(X, boxes);
    api.addFn(L, s.t0 - 5, (g, t) => {
      tag.draw(g, t); camApply(g, cam, t); hdr.draw(g, t);
      if (br) { R.drawPath(g, [[140, 385], [1780, 385]], E.p2o(R.prog(t, tTr, 0.9)), { color: P.accent, width: 6 });
        B.forEach(([x, y], i) => R.drawPath(g, { cubic: [[x, 385], [x + 60, 385], [x + 60, y], [x + 130, y]] }, E.p2o(R.prog(t, tB + i * 0.18, 0.4)), { color: P.accent, width: 6 }));
        B.forEach(([x, y], i) => R.drawPath(g, [[x + 130, y], [x + 330, y]], E.p2o(R.prog(t, tB + i * 0.18 + 0.3, 0.3)), { color: P.accent, width: 6 })); }
      if (org) {
        R.pop(g, t, tO, 235, 335, (g) => dot(g, 235, 335, 35, P.accent));
        if (org.label) R.rise(g, t, tO + 0.1, (g) => R.text(g, org.label, 300, 306 + 44 * 0.9, R.font(800, 44), P.ink));
        if (org.note) R.pop(g, t, tOn, 450, 420, (g) => chip(g, str(org.note), 300, 390, { font: R.font(700, 38), padX: 20, padY: 10, r: 12, stroke: P.soft, fill: P.field, color: P.ink }));
      }
      ar.forEach((p, i) => arrow(g, p, E.p2o(R.prog(t, tA[i], 0.5)), P.accent));
      st.forEach((q, i) => {
        const solid = q.solid ?? (i === n - 1 && s.lastSolid !== false);
        const { x, y } = pos[i], cy = y + chH / 2, ls = LY.lines[i], f = R.font(700, fz);
        R.pop(g, t, tS[i], x + w / 2, cy, (g) => { R.rr(g, x + 1.5, y + 1.5, w - 3, chH - 3, 12); g.fillStyle = solid ? P.accent : P.field; g.fill(); g.lineWidth = 3; g.strokeStyle = solid ? P.accent : P.soft; g.stroke();
          ls.forEach((ln, k) => R.text(g, ln, x + w / 2, cy - (ls.length - 1) * fz * 1.15 / 2 + fz * 0.36 + k * fz * 1.15, f, solid ? P.solidInk : P.ink, { align: 'center' })); });
        if (q.strike) { const u = E.p2o(R.prog(t, X.at(q.strikeCue, tS[i] + 0.8), 0.4)); if (u > 0) R.drawPath(g, [[x - 16, cy + 4], [x + w + 16, cy - 4]], u, { color: P.red, width: 7 }); }
      });
      if (rp) { g.save(); g.globalAlpha *= fade(t, tRet, 0.5); arrow(g, rp, 1, P.accent, { dash: [14, 12] }); g.restore(); }
      if (note) R.rise(g, t, note.at, (g) => R.text(g, note.text, note.x, note.y, R.font(500, 38), P.soft, { align: 'center' }));
    });
  };

  K.addScenes(S);
})();
