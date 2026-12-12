/* STYLE: watercolor — "Field Journal in Watercolour" (ported from Lemo-Opuscar "Watercolor Brush", MIT, © 2026 LemoLab).
 * One sheet of warm cotton paper (#f1e9da) is the white. A painted world (a handscroll panorama: far hills,
 * mid hills, ground, trees, shrubs, grass) drifts sideways; every object paints itself in stroke by stroke,
 * structure first (trunk -> limbs -> leaves), each start snapped to a beat. Strokes are variable-width ribbons
 * at partial opacity plus bristle tracks that break into dashes (dry-brush flying white). Washes are three
 * jittered passes so edges pool darker. Palette carries the song: red-ochre desert (verse) -> sage (pre) ->
 * green with blooms bursting on downbeats (chorus) -> rain blue-grey (bridge) -> gold-green (outro).
 * Type: Cormorant Garamond (lyrics, titles, numbers), Caveat (hand notes with pen leader lines),
 * IBM Plex Mono tracked caps (measured labels). One accent: vermilion #c8442a = the team's sun and nothing else
 * (the sun in the sky, the deadline sun, the end-card sun). Word underlines are yellow-ochre washes.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const PAPER = '#f1e9da', INK = '#2b2520', INK2 = '#3d3129', VER = '#c8442a', RAIN = '#7f9cb0', OCHRE = '#c4923f';
  const CG = 'Cormorant Garamond', CV = 'Caveat', PM = 'IBM Plex Mono';
  const GY = 822;                       // ground line
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const PLATES = new Set(['fact', 'facts']);
  const TEAM = M.keyTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const DUR = TL.duration || 216.8;

  // ---------------- seeded rng + helpers ----------------
  let R = M.rng(20260924);
  const rnd = (a = 0, b = 1) => a + (b - a) * R();
  const pick = (a) => a[Math.floor(R() * a.length)];
  function withSeed(seed, fn) { const keep = R; R = M.rng(seed); try { return fn(); } finally { R = keep; } }
  const clamp = M.clamp, lerp = M.lerp;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ss = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  const eo = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const vnoise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(M.hash(i), M.hash(i + 1), u); };
  const fbm = (x) => vnoise(x) * 0.55 + vnoise(x * 2.1 + 17) * 0.3 + vnoise(x * 4.3 + 41) * 0.15;
  const _rgb = {};
  const hex2rgb = (h) => _rgb[h] || (_rgb[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const rgba = (h, a) => { const c = typeof h === 'string' ? hex2rgb(h) : h; return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a).toFixed(3)})`; };
  const B = () => M.A.beats, DB = () => M.A.downbeats;
  function nextIn(arr, t) { for (let i = 0; i < arr.length; i++) if (arr[i] >= t) return arr[i]; return t; }
  function cv(w, h, fn) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); if (fn) fn(c.getContext('2d'), c.width, c.height); return c; }

  // ---------------- the stroke engine ----------------
  function qcurve(x0, y0, x1, y1, bend = 0, n = 12) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
    const cx = mx - dy / L * bend, cy = my + dx / L * bend, out = [];
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]); }
    return out;
  }
  const polar = (x, y, a, len, bend = 0, n = 8) => qcurve(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, bend, n);
  // one stroke: centre line + width profile with roughness + bristle tracks (dry-brush flying white)
  function mk(pts, w, col, o = {}) {
    const n = pts.length, ws = [], nx = [], ny = [];
    const seed = rnd(0, 1000), rough = o.rough ?? 0.22, prof = o.prof || 'brush';
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1); let f;
      if (prof === 'leaf') f = Math.pow(Math.sin(Math.PI * (s * 0.94 + 0.03)), 0.7);
      else if (prof === 'even') f = Math.min(1, s / 0.06 + 0.35) * Math.min(1, (1 - s) / 0.08 + 0.4);
      else if (prof === 'tip') f = Math.pow(1 - s * 0.92, 0.85) * Math.min(1, s / 0.05 + 0.6);
      else if (prof === 'trunk') f = (1 - s * 0.62) * (1 + Math.max(0, 0.06 - s) * 9);
      else f = Math.min(1, s / 0.1 + 0.3) * Math.pow(1 - s * 0.85, 0.6);
      ws.push(Math.max(0.5, w * f * (1 + rough * (vnoise(seed + i * 0.9) * 2 - 1))));
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      nx.push(-dy / L); ny.push(dx / L);
    }
    const nb = o.nb ?? (w >= 6 ? Math.min(9, Math.max(3, Math.round(w / 3.2))) : 0);
    let br = null;
    if (nb > 0) {
      br = [];
      for (let j = 0; j < nb; j++) {
        const dash = []; for (let k = 0; k < 6; k++) dash.push(k % 2 ? rnd(1, w * 0.5 + 3) : rnd(18, 90));
        br.push({ off: rnd(-0.46, 0.46), bw: Math.max(0.7, w / nb * rnd(0.6, 1.3)), a: rnd(0.3, 0.85), end: rnd(0.72, 1), dash });
      }
    }
    return { pts, ws, nx, ny, col, a: o.a ?? 0.92, rib: o.rib ?? (nb ? 0.6 : 0.92), br };
  }
  function drawS(c, s, p = 1, am = 1) {
    if (p <= 0) return;
    const P = s.pts, n = P.length, m = (n - 1) * clamp(p), k = Math.floor(m), f = m - k;
    const cnt = f > 0.001 && k < n - 1 ? k + 2 : k + 1;
    const X = (i) => (i <= k ? P[i][0] : lerp(P[k][0], P[k + 1][0], f)), Y = (i) => (i <= k ? P[i][1] : lerp(P[k][1], P[k + 1][1], f));
    c.beginPath();
    for (let i = 0; i < cnt; i++) { const j = Math.min(i, n - 1), hw = s.ws[j] / 2 * (p < 1 && i === cnt - 1 ? 0.5 : 1); const x = X(i) + s.nx[j] * hw, y = Y(i) + s.ny[j] * hw; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    for (let i = cnt - 1; i >= 0; i--) { const j = Math.min(i, n - 1), hw = s.ws[j] / 2 * (p < 1 && i === cnt - 1 ? 0.5 : 1); c.lineTo(X(i) - s.nx[j] * hw, Y(i) - s.ny[j] * hw); }
    c.closePath(); c.fillStyle = rgba(s.col, s.a * s.rib * am); c.fill();
    if (s.br) {
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (const b of s.br) {
        const e = Math.min(m, (n - 1) * b.end), kk = Math.floor(e); if (kk < 1) continue;
        c.beginPath();
        for (let i = 0; i <= kk; i++) { const hw = s.ws[i] * b.off, x = P[i][0] + s.nx[i] * hw, y = P[i][1] + s.ny[i] * hw; i ? c.lineTo(x, y) : c.moveTo(x, y); }
        c.setLineDash(b.dash); c.lineWidth = b.bw; c.strokeStyle = rgba(s.col, s.a * b.a * am); c.stroke();
      }
      c.setLineDash([]);
    }
  }
  // a list of strokes painted in order; p in 0..1 (each stroke takes its slice: structure first)
  function drawList(c, L, p = 1, am = 1) {
    const N = L.length; if (!N || p <= 0) return;
    if (p >= 1) { for (const s of L) drawS(c, s, 1, am); return; }
    const dur = Math.min(0.5, Math.max(0.12, 4 / N));
    for (let j = 0; j < N; j++) { const t0 = j / N * (1 - dur); const q = (p - t0) / dur; if (q <= 0) break; drawS(c, L[j], q, am); }
  }
  function bbox(L, pad = 8) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const s of L) for (let i = 0; i < s.pts.length; i++) { const [x, y] = s.pts[i], w = s.ws[i]; x0 = Math.min(x0, x - w); y0 = Math.min(y0, y - w); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + w); }
    return [Math.floor(x0 - pad), Math.floor(y0 - pad), Math.ceil(x1 + pad), Math.ceil(y1 + pad)];
  }
  function sprite(L) {
    const [x0, y0, x1, y1] = bbox(L);
    const c = cv(x1 - x0, y1 - y0, (x) => { x.translate(-x0, -y0); for (const s of L) drawS(x, s, 1); });
    return { cv: c, x0, y0, x1, y1 };
  }
  function clump(S, cx, cy, r, n, cols, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), rr = r * Math.sqrt(rnd());
      const x = cx + Math.cos(a) * rr * (o.sx ?? 1.25), y = cy + Math.sin(a) * rr * (o.sy ?? 0.8);
      const d = o.dir !== undefined ? o.dir + rnd(-(o.spread ?? 0.6), o.spread ?? 0.6) : rnd(0, TAU);
      const len = rnd(o.l0 ?? 10, o.l1 ?? 22), w = rnd(o.w0 ?? 6, o.w1 ?? 12);
      S.push(mk(qcurve(x, y, x + Math.cos(d) * len, y + Math.sin(d) * len, rnd(-3, 3), 5), w, pick(cols), { prof: 'leaf', nb: w > 9 ? 3 : 0, a: rnd(o.a0 ?? 0.72, o.a1 ?? 0.95), rough: 0.3 }));
    }
  }
  function edgeOf(s, side, w, col, a = 0.85) {
    const pts = s.pts.map((p, i) => [p[0] + s.nx[i] * s.ws[i] * 0.47 * side, p[1] + s.ny[i] * s.ws[i] * 0.47 * side]);
    return mk(pts, w, col, { prof: 'even', nb: 0, a, rough: 0.35 });
  }

  // ---------------- plant generators (root at 0,0, y up is negative) ----------------
  const COL = {
    straw: ['#b59a55', '#a38d4b', '#8c8446', '#c2a864'],
    mulga: ['#8a9577', '#77866a', '#9aa487', '#6c7a60'],
    gum: ['#7f9677', '#6b8466', '#93a88a', '#5f7a5c'],
    lush: ['#5f8a52', '#4e7a46', '#6f9a5e', '#3f6a3e', '#86a868'],
    rain: ['#4f7466', '#5f8576', '#3f6458', '#6f9283'],
    gold: ['#c9b06a', '#b19c5a', '#d4bd78', '#a8a061'],
    wattle: ['#e0ae35', '#ecc24a', '#d69f2c'],
    bloom: ['#d08a86', '#c9737a', '#e0ae35', '#e7c46a', '#d99a8e'],
  };
  function gum(sc, leafCols = COL.gum) {
    const woody = [], leaves = [], tips = [];
    const Hh = rnd(300, 380) * sc, lean = rnd(-0.1, 0.1), tx = lean * Hh * 0.55, ty = -Hh * rnd(0.42, 0.5);
    const trunkPts = qcurve(0, 0, tx, ty, rnd(-14, 14) * sc, 12), tw = rnd(15, 21) * sc;
    const trunk = mk(trunkPts, tw, '#d8cdb9', { prof: 'trunk', nb: 0, a: 1, rib: 1, rough: 0.12 });
    woody.push(trunk, edgeOf(trunk, 1, 2.6 * sc, INK), edgeOf(trunk, -1, 1.4 * sc, '#8c7d68', 0.7));
    for (let i = 0; i < 3; i++) { const k = Math.floor(rnd(2, 10)), p = trunkPts[k]; woody.push(mk(qcurve(p[0] - 3, p[1], p[0] + 3, p[1] - rnd(8, 18) * sc, 2, 3), rnd(4, 7) * sc, pick(['#b3a58e', '#a6977f', '#c2b39b']), { prof: 'leaf', nb: 0, a: 0.7 })); }
    function limb(x, y, ang, len, w, depth) {
      const pts = polar(x, y, ang, len, rnd(-0.28, 0.28) * len, 8);
      const s = mk(pts, w, pick(['#d3c6ae', '#c8b99f']), { prof: 'tip', nb: 0, a: 1, rib: 1 });
      woody.push(s, edgeOf(s, 1, Math.max(1.1, w * 0.16), INK, 0.8));
      const e = pts[pts.length - 1];
      if (depth <= 0 || len < 26 * sc) { tips.push(e); return; }
      const nk = rnd() < 0.4 ? 3 : 2;
      for (let k = 0; k < nk; k++) limb(e[0], e[1], ang + (k - (nk - 1) / 2) * 0.6 + rnd(-0.3, 0.3), len * rnd(0.6, 0.78), w * 0.62, depth - 1);
    }
    const nl = rnd() < 0.5 ? 3 : 2;
    for (let k = 0; k < nl; k++) limb(tx, ty, -Math.PI / 2 + (k - (nl - 1) / 2) * 0.62 + rnd(-0.2, 0.2), Hh * rnd(0.24, 0.3), tw * 0.6, 2);
    for (const [x, y] of tips) clump(leaves, x, y + 4 * sc, rnd(26, 38) * sc, Math.round(15 * Math.min(1.2, sc + 0.3)), leafCols, { dir: Math.PI / 2, spread: 0.55, l0: 10 * sc, l1: 20 * sc, w0: 4 * sc, w1: 7.5 * sc, sx: 1.2, sy: 0.75 });
    return { S: woody.concat(leaves), anchor: [tx, ty - Hh * 0.25] };
  }
  function mulga(sc, cols = COL.mulga) {
    const S = [], Hh = rnd(120, 170) * sc, n = 4 + Math.floor(rnd(0, 3)), tips = [];
    for (let i = 0; i < n; i++) {
      const bx = rnd(-5, 5) * sc, ang = -Math.PI / 2 + (i - (n - 1) / 2) * 0.27 + rnd(-0.08, 0.08), len = Hh * rnd(0.62, 0.8);
      const pts = polar(bx, 0, ang, len, rnd(-8, 8) * sc, 8);
      S.push(mk(pts, rnd(4, 6) * sc, INK2, { prof: 'tip', nb: 3 }));
      const e = pts[pts.length - 1];
      for (const da of [-0.35, 0.3]) { const t = polar(e[0], e[1], ang + da, len * 0.28, 0, 4); S.push(mk(t, 2.2 * sc, INK2, { prof: 'tip', nb: 0 })); tips.push(t[t.length - 1]); }
    }
    for (const [x, y] of tips) clump(S, x, y - 6 * sc, 20 * sc, 12, cols, { dir: -Math.PI / 2, spread: 0.5, l0: 10 * sc, l1: 20 * sc, w0: 4 * sc, w1: 7 * sc, sx: 1.4, sy: 0.6 });
    return { S, anchor: [0, -Hh * 0.8] };
  }
  function spinifex(sc) {
    const S = [], r = rnd(45, 75) * sc, hh = r * rnd(0.5, 0.62);
    S.push(mk(qcurve(-r * 1.05, 2, r * 1.05, 2, -hh * 1.1, 12), hh * 0.9, '#c9a15e', { prof: 'leaf', a: 0.32, nb: 5 }));
    const N = Math.round(40 * sc + 14);
    for (let i = 0; i < N; i++) {
      const u = rnd(-1, 1), a = Math.PI + (u + 1) / 2 * Math.PI;
      const bx = Math.cos(a) * r * 0.55, by = Math.sin(a) * hh * 0.45, ang = a + rnd(-0.25, 0.25), len = r * rnd(0.4, 0.62);
      S.push(mk(polar(bx, by, ang, len, rnd(-0.18, 0.18) * len, 6), rnd(2.2, 3.4) * sc, pick(COL.straw), { prof: 'tip', nb: 0, a: rnd(0.75, 0.95) }));
    }
    return { S, anchor: [0, -hh * 0.6] };
  }
  function wattle(sc) {
    const S = [], Hh = rnd(80, 115) * sc;
    for (let i = 0; i < 4; i++) S.push(mk(polar(rnd(-4, 4), 0, -Math.PI / 2 + rnd(-0.5, 0.5), Hh * rnd(0.6, 0.9), rnd(-6, 6), 6), 2.5 * sc, INK2, { prof: 'tip', nb: 0 }));
    clump(S, 0, -Hh * 0.75, Hh * 0.35, 18, ['#7d8f5c', '#6e8052'], { l0: 8 * sc, l1: 15 * sc, w0: 3 * sc, w1: 5 * sc, sy: 0.9 });
    for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), r = Hh * 0.45 * Math.sqrt(rnd()), x = Math.cos(a) * r * 1.2, y = -Hh * 0.75 + Math.sin(a) * r * 0.9; S.push(mk(qcurve(x, y, x + 2, y + 1, 0, 3), rnd(6, 9) * sc, pick(COL.wattle), { prof: 'leaf', nb: 0, a: 0.92 })); }
    return { S, anchor: [0, -Hh * 0.75] };
  }
  function tussock(sc, cols = COL.gold, n = 14) {
    const S = [];
    for (let i = 0; i < n; i++) {
      const side = rnd(-1, 1), ang = -Math.PI / 2 + side * 0.95, len = rnd(28, 58) * sc;
      S.push(mk(polar(side * 6 * sc, 0, ang, len, side * len * 0.25, 6), rnd(2, 3.2) * sc, pick(cols), { prof: 'tip', nb: 0, a: rnd(0.7, 0.92) }));
    }
    return { S, anchor: [0, -30 * sc] };
  }
  // blooms: a meadow patch of stems with petal dabs
  function bloom(sc, n = 7) {
    const S = [], heads = [];
    for (let i = 0; i < n; i++) {
      const bx = rnd(-60, 60) * sc, h = rnd(40, 95) * sc, ang = -Math.PI / 2 + rnd(-0.25, 0.25);
      const pts = polar(bx, 0, ang, h, rnd(-8, 8) * sc, 6); S.push(mk(pts, 2.4 * sc, '#5f7a4c', { prof: 'tip', nb: 0, a: 0.85 }));
      S.push(mk(polar(bx + 2, -h * 0.3, ang + rnd(-0.9, -0.5), h * 0.3, 2, 4), 6 * sc, pick(COL.lush), { prof: 'leaf', nb: 0, a: 0.8 }));
      heads.push(pts[pts.length - 1]);
    }
    for (const [x, y] of heads) {
      const c = pick(COL.bloom), k = 5 + Math.floor(rnd(0, 2)), r0 = rnd(0, TAU);
      for (let j = 0; j < k; j++) { const a = r0 + j / k * TAU; S.push(mk(polar(x, y, a, rnd(10, 15) * sc, 2, 4), rnd(8, 11) * sc, c, { prof: 'leaf', nb: 0, a: rnd(0.7, 0.9) })); }
      S.push(mk(qcurve(x - 2, y, x + 2, y, 0, 3), 6 * sc, '#8a5a2e', { prof: 'leaf', nb: 0, a: 0.85 }));
    }
    return { S, anchor: [0, -70 * sc] };
  }
  function fern(sc) {
    const S = [];
    for (let i = 0; i < 6; i++) {
      const ang = -Math.PI / 2 + (i / 5 - 0.5) * 2.4, len = rnd(50, 80) * sc;
      const ex = Math.cos(ang) * len, ey = Math.sin(ang) * len * 0.6 + len * 0.15;
      const pts = qcurve(0, 0, ex, ey, -len * 0.25 * Math.sign(ex || 1), 10);
      S.push(mk(pts, 2.6 * sc, '#3a5a36', { prof: 'tip', nb: 0 }));
      for (let j = 1; j < pts.length - 1; j++) { const s = j / (pts.length - 1), [px, py] = pts[j], d = Math.atan2(pts[j + 1][1] - py, pts[j + 1][0] - px), L = 14 * sc * (1 - s * 0.7); for (const side of [-1, 1]) S.push(mk(polar(px, py, d + side * 1.15, L, side * 2, 3), 3 * sc * (1 - s * 0.4), pick(COL.rain), { prof: 'tip', nb: 0, a: 0.88 })); }
    }
    return { S, anchor: [0, -40 * sc] };
  }
  function cloud(sc, col) {
    const S = [], w = rnd(300, 560) * sc;
    for (let i = 0; i < 5; i++) { const y = rnd(-16, 16) * sc, x = rnd(-w * 0.2, w * 0.2); S.push(mk(qcurve(x - w / 2, y, x + w / 2, y + rnd(-8, 8), rnd(-12, 12) * sc, 14), rnd(16, 30) * sc, col, { prof: 'leaf', nb: 7, a: rnd(0.16, 0.26) })); }
    return { S };
  }
  // the vermilion sun: horizontal dry strokes over a thin wash disk
  function sunStrokes(r) {
    const S = [];
    S.push(...(() => { const out = []; for (let i = 0; i < 3; i++) { const pts = []; for (let k = 0; k <= 24; k++) { const a = k / 24 * TAU; pts.push([Math.cos(a) * r * (0.97 + rnd(-0.02, 0.02)), Math.sin(a) * r * (0.97 + rnd(-0.02, 0.02))]); } out.push({ poly: pts }); } return []; })());
    for (let y = -r * 0.92; y <= r * 0.92; y += r * 0.13) {
      const hw = Math.sqrt(Math.max(0, r * r - y * y)) * rnd(0.9, 1.0);
      S.push(mk(qcurve(-hw, y + rnd(-2, 2), hw, y + rnd(-2, 2), rnd(-3, 3), 10), r * 0.2, VER, { prof: 'even', nb: 6, a: rnd(0.55, 0.8), rough: 0.18 }));
    }
    return S;
  }
  function washDisk(g, x, y, r, col, a, seed) {
    const rr = M.rng(seed);
    for (let p = 0; p < 3; p++) {
      g.beginPath();
      for (let k = 0; k <= 28; k++) { const an = k / 28 * TAU, q = r * (0.96 + rr() * 0.06); k ? g.lineTo(x + Math.cos(an) * q, y + Math.sin(an) * q) : g.moveTo(x + Math.cos(an) * q, y + Math.sin(an) * q); }
      g.closePath(); g.fillStyle = rgba(col, a / 3 * 1.6); g.fill();
    }
  }
  // limit a generator's height by retrying smaller under the same seed
  function grow(seed, gen, sc, maxH, maxW = 1e9) {
    let s = sc, o;
    for (let k = 0; k < 6; k++) { o = withSeed(seed, () => gen(s)); const bb = bbox(o.S, 0); if (-bb[1] <= maxH && bb[2] - bb[0] <= maxW) break; s *= 0.86; }
    return o;
  }

  // ---------------- paper (cached at load) ----------------
  const PAPERC = cv(W, H, (x) => {
    x.fillStyle = PAPER; x.fillRect(0, 0, W, H);
    const r = M.rng(3);
    for (const [sc, a] of [[240, 0.5], [90, 0.32], [25, 0.18]]) {
      const w = Math.ceil(W / sc) + 2, h = Math.ceil(H / sc) + 2;
      const n = cv(w, h, (y) => { const d = y.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } y.putImageData(d, 0, 0); });
      x.save(); x.globalAlpha = a * 0.22; x.globalCompositeOperation = 'soft-light'; x.imageSmoothingEnabled = true; x.drawImage(n, -sc, -sc, w * sc, h * sc); x.restore();
    }
    // fibres
    x.lineWidth = 1;
    for (let i = 0; i < 2600; i++) {
      let px = r() * W, py = r() * H, a = r() * Math.PI; const L = 8 + r() * 32, dark = r() < 0.5;
      x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 4; k++) { a += (r() - 0.5) * 0.7; px += Math.cos(a) * L / 4; py += Math.sin(a) * L / 4; x.lineTo(px, py); }
      x.strokeStyle = dark ? `rgba(120,100,70,${0.04 + r() * 0.05})` : `rgba(255,252,244,${0.08 + r() * 0.1})`; x.stroke();
    }
    const v = x.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.7);
    v.addColorStop(0, 'rgba(120,95,60,0)'); v.addColorStop(1, 'rgba(120,95,60,0.07)');
    x.fillStyle = v; x.fillRect(0, 0, W, H);
  });
  // pigment granulation + fibre texture laid over painted areas in post (multiply)
  const TEX = cv(W, H, (x) => {
    const r = M.rng(77);
    for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(90,70,45,${0.03 + r() * 0.06})`; const s = 0.6 + r() * 1.6; x.fillRect(r() * W, r() * H, s, s); }
    x.lineWidth = 0.8;
    for (let i = 0; i < 1200; i++) { const px = r() * W, py = r() * H, a = r() * Math.PI, L = 6 + r() * 20; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 0.4) * L * 0.5, py + Math.sin(a + 0.4) * L * 0.5, px + Math.cos(a) * L, py + Math.sin(a) * L); x.strokeStyle = `rgba(110,90,60,${0.05 + r() * 0.06})`; x.stroke(); }
  });

  // ---------------- zones, palette as data, camera ----------------
  const ZP = {
    dawn:   { far: '#d6b4a2', mid: '#cf9b80', gr: '#e6c9a0', sky: '#f3dcc0', speed: 34, sunY: 545 },
    verse:  { far: '#cda08c', mid: '#c4866a', gr: '#e3bd8c', sky: '#f2d9bd', speed: 72, sunY: 540 },
    pre:    { far: '#bdb7a0', mid: '#a9ad87', gr: '#dccb98', sky: '#efe0c4', speed: 96, sunY: 532 },
    chorus: { far: '#a9b6ae', mid: '#88a462', gr: '#c9d095', sky: '#eee4c8', speed: 150, sunY: 525 },
    call:   { far: '#a9b6ae', mid: '#88a462', gr: '#c9d095', sky: '#eee4c8', speed: 0, sunY: 525 },
    bridge: { far: '#9fb4c4', mid: '#7f97a3', gr: '#b8c4ab', sky: '#e3e2d8', speed: 56, sunY: 585 },
    outro:  { far: '#c7b18a', mid: '#6f8a5c', gr: '#d8c88c', sky: '#f1dcb8', speed: 46, sunY: 545 },
  };
  // a film whose lyric cues carry no known section (narration, no beat structure) still travels: desert -> sage -> green -> rain -> gold
  const ARC = ['verse', 'pre', 'chorus', 'bridge', 'outro'];
  const mainAt = (t) => { let m = null; for (const c of MAIN) if (t >= c.t0 && t < c.t1) m = c; return m; };
  const DT = 0.05, NS = Math.ceil((DUR + 2) / DT) + 1;
  const ZONE = [], SPD = [], CAM = new Float64Array(NS), PAL = [];
  {
    let last = 'dawn';
    for (let i = 0; i < NS; i++) {
      const t = i * DT, c = mainAt(t);
      let z = last;
      if (!c || c.type === 'title') z = 'dawn';
      else if (c.type === 'lyric') z = ZP[c.section] ? c.section : ARC[Math.min(ARC.length - 1, Math.floor((c.t0 + c.t1) / 2 / DUR * ARC.length))];
      ZONE.push(z); last = z;
      const plate = c && (PLATES.has(c.type));
      SPD.push(plate ? 26 : ZP[z].speed);
    }
    const win = 30; let x = 0;
    for (let i = 0; i < NS; i++) {
      let s = 0, n = 0; for (let k = Math.max(0, i - win); k <= i; k++) { s += SPD[k]; n++; }
      CAM[i] = x; x += (s / n) * DT;
      const acc = { far: [0, 0, 0], mid: [0, 0, 0], gr: [0, 0, 0], sky: [0, 0, 0], sunY: 0 }; let m = 0;
      for (let k = Math.max(0, i - win); k <= i; k++) { const z = ZP[ZONE[k]]; for (const key of ['far', 'mid', 'gr', 'sky']) { const c = hex2rgb(z[key]); for (let j = 0; j < 3; j++) acc[key][j] += c[j]; } acc.sunY += z.sunY; m++; }
      for (const key of ['far', 'mid', 'gr', 'sky']) acc[key] = acc[key].map((v) => v / m); acc.sunY /= m;
      PAL.push(acc);
    }
  }
  const idx = (t) => clamp(Math.floor(t / DT), 0, NS - 2);
  const camAt = (t) => { const i = idx(t), f = clamp((t - i * DT) / DT); return lerp(CAM[i], CAM[i + 1], f); };
  const palAt = (t) => PAL[idx(t)];
  const zoneAt = (t) => ZONE[idx(t)];
  function timeForCam(x) { if (x <= CAM[0]) return -1; let lo = 0, hi = NS - 1; if (x >= CAM[hi]) return 1e9; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (CAM[m] < x) lo = m; else hi = m; } return lo * DT; }

  // ---------------- the world: objects placed along the scroll ----------------
  const OBJ = [];
  const KINDS = {
    dawn: [['mulga', 0.9], ['spinifex', 1], ['mulga', 1]],
    verse: [['mulga', 1], ['spinifex', 1.1], ['gumDry', 0.8], ['mulga', 1.1]],
    pre: [['gumDry', 0.85], ['wattle', 1.3], ['mulga', 1.1], ['gum', 0.85]],
    chorus: [['gum', 0.95], ['bloom', 1.1], ['gum', 0.9], ['bloom', 1.2], ['wattle', 1.3]],
    call: [['gum', 0.95], ['bloom', 1.1]],
    bridge: [['gumRain', 0.95], ['fern', 1.2], ['gumRain', 0.9]],
    outro: [['gumGold', 0.95], ['tussock', 1.5], ['gum', 0.9], ['bloom', 1]],
  };
  function makeKind(kind, sc, seed, maxH) {
    switch (kind) {
      case 'gum': return grow(seed, (s) => gum(s, COL.lush), sc, maxH, 420);
      case 'gumDry': return grow(seed, (s) => gum(s, COL.mulga), sc, maxH, 420);
      case 'gumRain': return grow(seed, (s) => gum(s, COL.rain), sc, maxH, 420);
      case 'gumGold': return grow(seed, (s) => gum(s, COL.gum), sc, maxH, 420);
      case 'mulga': return grow(seed, (s) => mulga(s), sc, maxH);
      case 'spinifex': return grow(seed, (s) => spinifex(s), sc, maxH);
      case 'wattle': return grow(seed, (s) => wattle(s), sc, maxH);
      case 'bloom': return grow(seed, (s) => bloom(s), sc, maxH);
      case 'fern': return grow(seed, (s) => fern(s), sc, maxH);
      default: return grow(seed, (s) => tussock(s), sc, maxH);
    }
  }
  {
    const r = M.rng(5150), endX = CAM[NS - 1] + W + 600;
    // main layer (parallax 1): one hero object every ~300-480 px, painted stroke by stroke
    let x = -260, n = 0;
    while (x < endX) {
      const tE = timeForCam(x - W * 0.86), z = zoneAt(Math.max(0, tE + 1.5));
      const list = KINDS[z]; const [kind, sc] = list[n % list.length];
      const seed = 900 + n * 37;
      const big = /gum/.test(kind);
      const o = makeKind(kind, sc, seed, big ? 330 : 190);
      const dy = big ? r() * 18 : 6 + r() * 70;
      // start painting on a beat (blooms burst together on the next downbeat)
      let tb = tE < 0 ? -20 + (x / W) * 0 : nextIn(kind === 'bloom' ? DB() : B(), tE);
      if (tE < 0 && x > W * 0.15) tb = 0.4 + (x / W) * 3.2;  // the first screen paints in left to right
      if (tE < 0 && x <= W * 0.15) tb = -20;
      const pd = kind === 'bloom' ? 0.75 : big ? 2.4 : 1.4;
      OBJ.push({ wx: x, dy, par: 1, kind, S: o.S, spr: sprite(o.S), tb, pd, phi: r() * TAU, sway: big ? 0.006 : 0.018 });
      x += big ? 330 + r() * 170 : 220 + r() * 140; n++;
    }
    // foreground patches on the near ground: what grows here tells the section (blooms burst on downbeats)
    const FG = { dawn: ['spinifex', 0.8], verse: ['spinifex', 0.9], pre: ['wattle', 1.0], chorus: ['bloom', 1.35], call: ['bloom', 1.35], bridge: ['fern', 1.3], outro: ['tussock', 1.9] };
    x = -120; n = 0;
    while (x < endX) {
      const tE = timeForCam(x - W * 0.9), z = zoneAt(Math.max(0, tE + 1.0));
      const [kind, sc] = FG[z], seed = 4400 + n * 53;
      const o = makeKind(kind, sc * (0.85 + r() * 0.3), seed, 200);
      let tb = tE < 0 ? (x > W * 0.15 ? 0.6 + (x / W) * 3 : -20) : nextIn(kind === 'bloom' ? DB() : B(), tE);
      OBJ.push({ wx: x, dy: 30 + r() * 80, par: 1, kind, S: o.S, spr: sprite(o.S), tb, pd: kind === 'bloom' ? 0.6 : 1.0, phi: r() * TAU, sway: 0.02 });
      x += (z === 'chorus' || z === 'call' ? 140 : 260) + r() * 160; n++;
    }
    // ground grass marks (parallax 1, small, cheap sprites reused)
    const tus = []; for (let i = 0; i < 6; i++) { const o = withSeed(300 + i, () => tussock(0.5 + (i % 3) * 0.15, i % 2 ? COL.straw : COL.gold, 9)); tus.push(sprite(o.S)); }
    x = -200; n = 0;
    while (x < endX) { const tE = timeForCam(x - W * 0.9); OBJ.push({ wx: x, dy: 30 + r() * 210, par: 1, kind: 'grass', spr: tus[n % 6], tb: tE < 0 ? -20 : nextIn(B(), tE), pd: 0.5, phi: r() * TAU, sway: 0.03, small: true }); x += 70 + r() * 120; n++; }
    OBJ.sort((a, b) => a.dy - b.dy);
  }
  // mid layer (parallax .5): small, paler trees revealed by an upward brush wipe
  const MIDO = [];
  {
    const r = M.rng(77), end = CAM[NS - 1] * 0.5 + W + 600; let x = -200, n = 0;
    const sp = [];
    for (let i = 0; i < 8; i++) { const o = withSeed(500 + i, () => (i % 3 === 2 ? mulga(0.5) : gum(0.42, i % 2 ? COL.gum : COL.mulga))); sp.push(sprite(o.S)); }
    while (x < end) { const tE = timeForCam((x - W * 0.95) / 0.5); MIDO.push({ wx: x, spr: sp[n % 8], dy: r() * 14, tb: tE < 0 ? -20 : nextIn(B(), tE) }); x += 160 + r() * 260; n++; }
  }
  const CLOUDS = [];
  for (let i = 0; i < 7; i++) { const o = withSeed(40 + i, () => cloud(0.8 + (i % 3) * 0.2, i % 2 ? '#9fb0b8' : '#b3bec0')); CLOUDS.push({ spr: sprite(o.S), wx: i * 760 + (i * 137) % 300, y: 505 + (i * 71) % 45 }); }
  const SUN = withSeed(11, () => sprite(sunStrokes(74)));
  const SUNS = withSeed(11, () => sunStrokes(74));

  // ground texture strip (tileable): dry-brush streaks and the ink horizon line
  const TW = 2048;
  const GROUND = cv(TW, 300, (x) => {
    withSeed(91, () => {
      const L = [];
      for (let i = 0; i < 22; i++) { const y = 50 + rnd(0, 230), x0 = rnd(0, TW), len = rnd(260, 700); const s = mk(qcurve(x0, y, x0 + len, y + rnd(-6, 6), rnd(-10, 10), 16), rnd(18, 46), pick(['#a88a5c', '#9b7f55', '#b39566']), { prof: 'leaf', nb: 6, a: rnd(0.1, 0.18), rough: 0.35 }); L.push(s, edgeOf(s, 1, 1.6, '#7d6a4a', 0.22)); }
      for (let i = 0; i < 70; i++) { const y = 26 + Math.pow(rnd(), 1.4) * 270, x0 = rnd(0, TW), len = rnd(60, 260); L.push(mk(qcurve(x0, y, x0 + len, y + rnd(-3, 3), rnd(-4, 4), 10), rnd(2, 5), pick(['#8c7550', '#9b8a62', '#7d6a4a']), { prof: 'brush', nb: 0, a: rnd(0.18, 0.35) })); }
      for (let k = 0; k < 4; k++) { const x0 = k * TW / 4 - 40; L.push(mk(qcurve(x0, 20 + rnd(-1.5, 1.5), x0 + TW / 4 + 80, 20 + rnd(-1.5, 1.5), rnd(-2, 2), 30), 5.5, INK2, { prof: 'even', nb: 4, a: 0.8, rough: 0.3 })); }
      for (const off of [-TW, 0, TW]) { x.save(); x.translate(off, 0); for (const s of L) drawS(x, s, 1); x.restore(); }
    });
  });
  // bridge rain: a tile of thin dry-brush streaks
  const RAINT = cv(640, 640, (x) => withSeed(66, () => {
    const L = []; for (let i = 0; i < 46; i++) { const x0 = rnd(0, 640), y0 = rnd(0, 640), len = rnd(40, 110); L.push(mk(qcurve(x0, y0, x0 - len * 0.18, y0 + len, 0, 5), rnd(1.4, 2.4), '#6f8aa0', { prof: 'tip', nb: 0, a: rnd(0.25, 0.45) })); }
    for (const ox of [-640, 0, 640]) for (const oy of [-640, 0, 640]) { x.save(); x.translate(ox, oy); for (const s of L) drawS(x, s, 1); x.restore(); }
  }));

  // ---------------- scene painting ----------------
  // granulation tile: pigment settling into the paper tooth, clustered (cached at load, world-aligned when drawn)
  const GW = 1024, GH = 420;
  const GRAN = cv(GW, GH, (x) => {
    const r = M.rng(4242);
    for (let i = 0; i < 16000; i++) {
      const px = r() * GW, py = r() * GH;
      const d = 0.5 + 0.5 * Math.sin(px * 0.021 + Math.sin(py * 0.017) * 2.2) * Math.sin(py * 0.033 + px * 0.004);
      if (r() > 0.25 + d * 0.75) continue;
      const sz = 0.7 + r() * 1.9; x.fillStyle = `rgba(70,48,30,${0.10 + r() * 0.22})`;
      for (const ox of [-GW, 0, GW]) x.fillRect(px + ox, py, sz, sz * (0.7 + r() * 0.6));
    }
    // a few backruns (cauliflower blooms): pale rings with darker rims
    for (let i = 0; i < 9; i++) {
      const cx = r() * GW, cy = 60 + r() * (GH - 120), rr = 30 + r() * 60;
      for (const ox of [-GW, 0, GW]) {
        x.beginPath(); for (let k = 0; k <= 30; k++) { const an = k / 30 * TAU, q = rr * (0.85 + M.hash(i * 31 + k) * 0.3); k ? x.lineTo(cx + ox + Math.cos(an) * q, cy + Math.sin(an) * q * 0.55) : x.moveTo(cx + ox + Math.cos(an) * q, cy + Math.sin(an) * q * 0.55); }
        x.closePath(); x.strokeStyle = 'rgba(80,55,35,0.16)'; x.lineWidth = 2.2; x.stroke();
      }
    }
  });
  // the top edge of a hill wash, one jittered pass (world-aligned vertices: no shimmer)
  function hillEdge(cam, par, baseY, amp, freq, seed, step, p) {
    const off = cam * par, i0 = Math.floor((off - 60) / step), i1 = Math.ceil((off + W + 60) / step), out = [];
    for (let i = i0; i <= i1; i++) {
      const wx = i * step;
      out.push([wx - off, baseY - amp * fbm(wx * freq + seed) + (M.hash(i * 13.1 + p * 7 + seed) - 0.5) * 12 + p * 6 + Math.sin(wx * 0.05 + p * 2) * 2]);
    }
    return out;
  }
  // wash bands: 3 offset passes (edges stagger and overlap), wet-to-pale gradient, a darker pooled rim and granulation.
  // Each band is painted ONCE at load into a world-length strip: a white alpha mask (coloured per frame by the
  // palette, so colour still follows the song) and a detail strip (rims + granulation) laid on with multiply.
  const HL = [
    { par: 0.18, baseY: 660, amp: 150, freq: 0.0016, seed: 3, a: 0.62, step: 24, ga: 0.45, key: 'far' },
    { par: 0.25, baseY: 700, amp: 90, freq: 0.0024, seed: 9, a: 0.45, step: 24, ga: 0, key: 'far' },
    { par: 0.5, baseY: 780, amp: 80, freq: 0.0022, seed: 21, a: 0.62, step: 20, ga: 0.6, key: 'mid' },
    { par: 1, baseY: GY - 4, amp: 0, freq: 0, seed: 0, a: 1, step: 40, ga: 0.5, key: 'gr', ground: true },
  ];
  const HS = 0.5;   // wash masks are soft: kept at half resolution
  const HPAD = 100;
  for (const L of HL) {
    L.y0 = L.baseY - L.amp - 40; L.h = H - L.y0; L.hs = Math.ceil(L.h * HS);
    const ww = Math.ceil(CAM[NS - 1] * L.par + W + 2 * HPAD);
    const edge = (p) => { const out = []; for (let i = Math.floor(-HPAD / L.step) - 1; i * L.step < ww; i++) { const wx = i * L.step; out.push([wx + HPAD, L.ground ? L.baseY + (M.hash(i * 3.7 + p * 11) - 0.5) * 8 - L.y0 : L.baseY - L.amp * fbm(wx * L.freq + L.seed) + (M.hash(i * 13.1 + p * 7 + L.seed) - 0.5) * 12 + p * 6 + Math.sin(wx * 0.05 + p * 2) * 2 - L.y0]); } return out; };
    const E = [0, 1, 2].map(edge);
    L.mask = cv(ww * HS, L.hs, (x) => {
      x.scale(HS, HS);
      for (const P of E) {
        x.beginPath(); x.moveTo(P[0][0], L.h + 10); for (const [px, py] of P) x.lineTo(px, py); x.lineTo(P[P.length - 1][0], L.h + 10); x.closePath();
        let gr;
        if (L.ground) { gr = x.createLinearGradient(0, 40, 0, L.h); gr.addColorStop(0, 'rgba(255,255,255,0.58)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0.42)'); }
        else { gr = x.createLinearGradient(0, 40, 0, L.amp + 200); gr.addColorStop(0, `rgba(255,255,255,${L.a / 3 * 2.0})`); gr.addColorStop(1, `rgba(255,255,255,${L.a / 3 * 1.0})`); }
        x.fillStyle = gr; x.fill();
      }
    });
    L.det = cv(ww, L.h, (x) => {
      x.fillStyle = '#fff'; x.fillRect(0, 0, ww, L.h);
      if (!L.ground) E.forEach((P, p) => { x.beginPath(); P.forEach(([px, py], i) => (i ? x.lineTo(px, py + 1.5) : x.moveTo(px, py + 1.5))); x.strokeStyle = `rgba(168,168,168,${L.a * (p ? 0.28 : 0.5)})`; x.lineWidth = p ? 1.6 : 3.2; x.lineJoin = 'round'; x.stroke(); });
      if (L.ga > 0) {
        const P = E[0], dd = L.ground ? 260 : 230; x.beginPath(); for (const [px, py] of P) x.lineTo(px, py + (L.ground ? 6 : 0)); for (let i = P.length - 1; i >= 0; i--) x.lineTo(P[i][0], P[i][1] + dd); x.closePath();
        x.save(); x.clip(); x.globalAlpha = L.ga; for (let gx = 0; gx < ww; gx += GW) x.drawImage(GRAN, gx, 10); x.restore();
      }
    });
  }
  const TMP = cv(W * HS + 4, H * HS + 4), TMPX = TMP.getContext('2d');
  function hills(g, cam, k, col) {
    const L = HL[k], sx = cam * L.par + HPAD;
    const w2 = Math.ceil(W * HS) + 2;
    TMPX.globalCompositeOperation = 'copy'; TMPX.drawImage(L.mask, sx * HS, 0, w2, L.hs, 0, 0, w2, L.hs);
    TMPX.globalCompositeOperation = 'source-in'; TMPX.fillStyle = rgba(col, 1); TMPX.fillRect(0, 0, w2, L.hs);
    TMPX.globalCompositeOperation = 'source-over';
    g.drawImage(TMP, 0, 0, w2, L.hs, 0, L.y0, w2 / HS, L.hs / HS);
    g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(L.det, sx, 0, W, L.h, 0, L.y0, W, L.h); g.restore();
  }
  function mist(g, y0, y1, a) { if (a <= 0) return; const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, rgba(PAPER, 0)); gr.addColorStop(0.5, rgba(PAPER, a)); gr.addColorStop(1, rgba(PAPER, 0)); g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0); }

  function paintWorld(g, t, o = {}) {
    const cam = camAt(t), P = palAt(t), z = zoneAt(t);
    // sky: unpainted paper with a warm wash low near the hills
    const sk = g.createLinearGradient(0, 380, 0, GY);
    sk.addColorStop(0, rgba(P.sky, 0)); sk.addColorStop(1, rgba(P.sky, 0.85));
    g.fillStyle = sk; g.fillRect(0, 380, W, GY - 380);
    // clouds (far parallax)
    const coff = cam * 0.1 + t * 6;
    for (const c of CLOUDS) {
      const period = 7 * 760; let x = ((c.wx - coff) % period + period) % period - 500;
      g.drawImage(c.spr.cv, x + c.spr.x0, c.y + c.spr.y0);
    }
    // the sun (accent): rises/sets with the zone, behind the far hills
    const sy = P.sunY, sx = 1530 - (cam * 0.02) % 40, sunA = (o.sunA ?? 1) * (z === 'bridge' ? 0.45 : 1);
    g.save(); g.globalAlpha = sunA;
    { const E = hillEdge(cam, 0.18, 660, 150, 0.0016, 3, 24, 0); g.beginPath(); g.moveTo(E[0][0], -10); for (const [x, y] of E) g.lineTo(x, y - 2); g.lineTo(E[E.length - 1][0], -10); g.closePath(); g.clip(); }
    washDisk(g, sx, sy, 70, VER, 0.5, 5);
    if (sunA > 0) g.drawImage(SUN.cv, sx + SUN.x0, sy + SUN.y0);
    g.restore();
    // far hills, mist, mid hills, mid trees, mist, ground
    hills(g, cam, 0, P.far);
    hills(g, cam, 1, P.far);
    mist(g, 610, 750, 0.38);
    hills(g, cam, 2, P.mid);
    const moff = cam * 0.5;
    for (const m of MIDO) {
      const x = m.wx - moff; if (x < -200 || x > W + 200) continue;
      const p = ss((t - m.tb) / 0.9); if (p <= 0) continue;
      const s = m.spr, h = s.y1 - s.y0, y = 790 + m.dy;
      g.save(); g.globalAlpha = 0.55;
      if (p < 1) { g.beginPath(); g.rect(x + s.x0 - 4, y + s.y1 - h * p - 6, s.x1 - s.x0 + 8, h * p + 8); g.clip(); }
      g.drawImage(s.cv, x + s.x0, y + s.y0); g.restore();
    }
    mist(g, 720, 830, 0.42);
    // ground wash (cached strip, coloured by the palette)
    hills(g, cam, 3, P.gr);
    const gx = -((cam % TW) + TW) % TW;
    g.drawImage(GROUND, gx, GY - 20); g.drawImage(GROUND, gx + TW, GY - 20);
    // main objects
    for (const ob of OBJ) {
      const X = ob.wx - cam; if (X < -480 || X > W + 480) continue;
      const p = (t - ob.tb) / ob.pd; if (p <= 0) continue;
      const Y = GY + ob.dy, s = ob.spr;
      if (p >= 1) {
        const sk = ob.sway * (Math.sin(1.15 * t + ob.phi) + 0.4 * Math.sin(2.7 * t + 2 * ob.phi)) * ss(p - 1);
        g.setTransform(1, 0, -sk, 1, X, Y);
        g.drawImage(s.cv, s.x0, s.y0);
        g.setTransform(1, 0, 0, 1, 0, 0);
      } else if (ob.small) {
        const h = s.y1 - s.y0, q = ss(p);
        g.save(); g.beginPath(); g.rect(X + s.x0 - 4, Y + s.y1 - h * q - 4, s.x1 - s.x0 + 8, h * q + 8); g.clip(); g.drawImage(s.cv, X + s.x0, Y + s.y0); g.restore();
      } else {
        g.save(); g.translate(X, Y); drawList(g, ob.S, ss(p)); g.restore();
      }
    }
    if (z === 'bridge' || (o.rain ?? 0) > 0) {
      const a = 0.85 * ss(seg(t, 128.6, 130));
      if (a > 0) {
        g.save(); g.globalAlpha = a;
        const oy = (t * 520) % 640, ox = (t * 90) % 640;
        for (let x = -640; x < W + 640; x += 640) for (let y = -640; y < GY + 100; y += 640) g.drawImage(RAINT, x + ox, y + oy);
        g.restore();
      }
    }
  }

  // ---------------- text on paper ----------------
  // a line of type revealed left to right like writing; halo of paper under it
  function writeText(g, str, x, y, p, o) {
    if (p <= 0) return 0;
    const w = M.measure(g, str, o), x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    g.save();
    if (p < 1) { g.beginPath(); g.rect(x0 - 10, y - o.size * 1.2, (w + 20) * eo(p), o.size * 1.7); g.clip(); }
    if (o.halo) { g.shadowColor = rgba(PAPER, 0.95); g.shadowBlur = o.halo; }
    M.text(g, str, x, y, o);
    if (o.twice) M.text(g, str, x, y, o);
    g.restore();
    return w;
  }
  // a pen leader line that grows to its specimen, ending in a dot
  function leader(g, x0, y0, x1, y1, p, bend = 26, a = 0.75) {
    if (p <= 0) return;
    const pts = qcurve(x0, y0, x1, y1, bend, 18), m = Math.max(1, Math.round(18 * clamp(p)));
    g.beginPath(); for (let i = 0; i <= m; i++) i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]);
    g.strokeStyle = rgba(INK, a); g.lineWidth = 2.2; g.lineCap = 'round'; g.stroke();
    if (p >= 1) { g.beginPath(); g.arc(x1, y1, 4.5, 0, TAU); g.fillStyle = rgba(INK, a); g.fill(); }
  }
  // yellow-ochre wash under a team word, painted along it as it is sung
  const UNDER = {};
  function underWash(g, key, x, y, w, size, p) {
    if (p <= 0) return;
    const S = UNDER[key] || (UNDER[key] = withSeed(key.length * 31 + Math.round(w), () => [mk(qcurve(0, 0, w + 20, rnd(-4, 4), rnd(-6, 6), 16), size * 0.2, OCHRE, { prof: 'brush', nb: 7, a: 0.72, rough: 0.25 })]));
    g.save(); g.translate(x - 10, y + size * 0.12); drawS(g, S[0], p); g.restore();
  }
  // mist erase: keep only what is above a wavy rising edge, paper mist on the edge
  function mistClip(g, x0, y0, x1, y1, q, seed) {
    if (q <= 0) return;
    const e = y1 + 30 - q * (y1 - y0 + 90);
    g.beginPath(); g.moveTo(x0 - 60, y0 - 200);
    for (let x = x0 - 60; x <= x1 + 60; x += 40) g.lineTo(x, e + Math.sin(x * 0.011 + seed) * 18 + Math.sin(x * 0.027 + seed * 2) * 8);
    g.lineTo(x1 + 60, y0 - 200); g.closePath(); g.clip();
  }
  const capOn = (t) => CAPS.some((c) => t >= c.t0 - 0.2 && t < c.t1 + 0.2);

  // lyric line layout (cached)
  const LAY = {};
  function lineLayout(g, line, mode) {
    const key = line.t0 + mode; if (LAY[key]) return LAY[key];
    const hero = mode === 'chorus' || mode === 'outro';
    // the tail sizes are only reached by very long lines / very long words (never shrink below readable 84 px)
    const sizes = hero ? [168, 156, 144, 132, 122, 114, 104, 96, 88] : [150, 140, 130, 120, 112, 104, 96, 90, 84];
    const maxW = mode === 'left' || mode === 'right' ? 1380 : 1560, maxH = 345;
    let best;
    for (const s of sizes) {
      const L = M.layoutWords(g, line.words, { size: s, family: CG, weight: 600, maxW, lineH: 1.02, align: mode === 'left' ? 'left' : mode === 'right' ? 'right' : 'center' });
      const h = (L.rows - 1) * s * 1.02 + s * 0.72;
      best = { L, s, h, rows: L.rows };
      const wide = L.some((w) => w.width > maxW);
      if (h <= maxH && L.rows <= 3 && !wide) break;
    }
    return (LAY[key] = best);
  }

  // ---------------- plates (a new sheet for each fact) ----------------
  const FACTS = MAIN.filter((c) => c.type === 'fact');
  const SPEC = {};
  function specimenFor(cue) {
    const k = FACTS.indexOf(cue);
    if (SPEC[k]) return SPEC[k];
    const kinds = [
      () => grow(7001, (s) => gum(s, COL.gum), 2.1, 720, 900),
      () => withSeed(7002, () => { const a = mulga(3.4), b = mulga(2.5); const S = a.S.concat(b.S.map((s) => ({ ...s, pts: s.pts.map((p) => [p[0] + 190, p[1]]) }))); return { S, anchor: a.anchor }; }),
      () => grow(7003, (s) => gum(s, COL.lush), 2.1, 720, 900),
      () => withSeed(7004, () => { const a = bloom(4.2, 9), b = bloom(3.2, 7); const S = a.S.concat(b.S.map((s) => ({ ...s, pts: s.pts.map((p) => [p[0] + 230, p[1]]) }))); return { S, anchor: [0, -330] }; }),
      () => withSeed(7005, () => { const a = gum(1.6, COL.lush), b = gum(1.3, COL.gum); const S = a.S.concat(b.S.map((s) => ({ ...s, pts: s.pts.map((p) => [p[0] + 260, p[1]]) }))); return { S, anchor: a.anchor }; }),
      // the deadline: the vermilion sun setting over a strip of spinifex country
      () => withSeed(7006, () => { const a = mulga(2.1), b = spinifex(1.8), c = spinifex(1.3); const S = b.S.map((s) => ({ ...s, pts: s.pts.map((p) => [p[0] - 210, p[1] + 10]) })).concat(a.S, c.S.map((s) => ({ ...s, pts: s.pts.map((p) => [p[0] + 200, p[1] + 14]) }))); return { S, anchor: a.anchor, seal: true }; }),
    ];
    const o = kinds[k % kinds.length]();
    o.bb = bbox(o.S, 0);
    return (SPEC[k] = o);
  }
  // one deckled paper edge: a slow wave plus a fine torn-fibre jitter (fixed per sheet)
  const DECK = []; for (let i = 0; i <= 280; i++) DECK.push((M.hash(i * 7.31 + 3) - 0.5) * 7 + (M.hash(i * 1.7 + 11) - 0.5) * 3);
  const edgeX = (q) => -150 + q * (W + 300);
  function sheetPath(g, ex, seed, keepLeft) {
    const pts = [];
    for (let y = -10, i = 0; y <= H + 10; y += 4, i++) pts.push([ex + Math.sin(y * 0.006 + seed) * 34 + Math.sin(y * 0.019 + seed * 3) * 10 + DECK[i % DECK.length], y]);
    g.beginPath(); const X0 = keepLeft ? -40 : W + 40; g.moveTo(X0, -10);
    for (const [x, y] of pts) g.lineTo(x, y);
    g.lineTo(X0, H + 10); g.closePath();
  }
  // lay a sheet (drawn by fn) over what is already on the canvas: paper with a soft cast shadow on its leading edge
  function sheet(g, q, seed, keepLeft, fn) {
    // keepLeft: the sheet covers x < edge (enters left->right); otherwise it covers x > edge (leaves to the right)
    if (keepLeft ? q <= 0 : q >= 1) return;
    if (keepLeft ? q >= 1 : q <= 0) { fn(); return; }
    const ex = edgeX(q);
    g.save();
    g.shadowColor = 'rgba(70,50,30,0.32)'; g.shadowBlur = 26; g.shadowOffsetX = keepLeft ? 9 : -9;
    sheetPath(g, ex, seed, keepLeft); g.fillStyle = PAPER; g.fill();
    g.restore();
    g.save(); sheetPath(g, ex, seed, keepLeft); g.clip(); fn(); g.restore();
  }
  function drawFact(g, cue, t, frozen) {
    const lt = t - cue.t0, dur = cue.t1 - cue.t0, k = FACTS.indexOf(cue);
    const sp = specimenFor(cue), side = k % 2 === 0 ? 'L' : 'R';
    g.drawImage(PAPERC, 0, 0);
    const P = palAt(cue.t0);
    // a pooled wash of ground under the specimen
    const sx = side === 'L' ? 560 : W - 560, gy = 905;
    const textX = side === 'L' ? 1000 : MG + 40, colW = W - MG - 40 - 1000;
    const pS = frozen ? 1 : ss(seg(lt, 0.05, Math.min(2.0, dur * 0.55)));
    g.save();
    for (let p = 0; p < 4; p++) {
      const r0 = M.rng(k * 5 + p), rx = 440 - p * 70, ry = 46 - p * 7;
      g.beginPath();
      for (let j = 0; j <= 36; j++) { const an = j / 36 * TAU, q = 0.92 + r0() * 0.12; const x = sx + Math.cos(an) * rx * q, y = gy + 26 + Math.sin(an) * ry * q; j ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.closePath(); g.fillStyle = rgba(P.gr, 0.2 * ss(pS * 3)); g.fill();
    }
    g.restore();
    let ax, ay;
    const sunR = 165, sunY = 430;
    if (sp.seal) {
      g.save(); g.translate(sx, sunY);
      washDisk(g, 0, 0, sunR * ss(pS * 2), VER, 0.45, 9);
      const S = UNDER.seal || (UNDER.seal = withSeed(12, () => sunStrokes(sunR)));
      drawList(g, S, pS);
      g.restore();
      // a pale hill wash under the sun with pooled rim
      for (let p = 0; p < 3; p++) {
        g.beginPath(); g.moveTo(sx - 470, gy + 20);
        for (let j = 0; j <= 30; j++) { const x = sx - 470 + j * 940 / 30; g.lineTo(x, gy - 150 - 70 * Math.sin(j / 30 * Math.PI) * (0.8 + 0.4 * M.hash(j + p * 40)) + p * 6); }
        g.lineTo(sx + 470, gy + 20); g.closePath(); g.fillStyle = rgba('#c4866a', 0.11 * ss(pS * 2)); g.fill();
      }
    }
    g.save(); g.translate(sx - (sp.bb[0] + sp.bb[2]) / 2, gy); drawList(g, sp.S, sp.seal ? ss(seg(pS, 0.3, 1)) : pS); g.restore();
    ax = sx - (sp.bb[0] + sp.bb[2]) / 2 + sp.anchor[0] + (side === 'L' ? 70 : -70); ay = gy + sp.anchor[1];
    // text column
    const al = side === 'L' ? 'left' : 'left';
    const tx = textX;
    if (cue.kicker) writeText(g, cue.kicker.toUpperCase(), tx, 236, frozen ? 1 : seg(lt, 0.05, 0.45), { size: 28, family: PM, weight: 500, tracking: 0.3, color: INK2, align: al });
    const bs = Math.min(230, M.fit(g, cue.big, colW, { family: CG, weight: 600 }, 120, 230));
    writeText(g, cue.big, tx - bs * 0.03, 236 + 30 + bs * 0.8, frozen ? 1 : seg(lt, 0.08, 0.6), { size: bs, family: CG, weight: 600, color: INK, align: al });
    if (sp.seal) underWash(g, 'factbig' + k, tx, 236 + 30 + bs * 0.8, M.measure(g, cue.big, { size: bs, family: CG, weight: 600 }), bs * 0.6, frozen ? 1 : seg(lt, 0.7, 1.3));
    const ly = 236 + 30 + bs * 0.8 + 100;
    const lines = wrapNice(g, cue.label, colW, { size: 58, family: CV, weight: 600 });
    const lp = frozen ? 1 : seg(lt, 0.9, 1.9);
    lines.forEach((l, i) => writeText(g, l, tx, ly + i * 64, clamp(lp * lines.length - i), { size: 58, family: CV, weight: 600, color: INK, halo: 10, twice: true }));
    // leader from the note to the specimen
    const lx0 = side === 'L' ? tx - 22 : tx + Math.min(colW, M.measure(g, lines[0], { size: 58, family: CV, weight: 600 })) + 22;
    if (sp.seal) { const an = Math.atan2(ly - 18 - sunY, lx0 - sx); ax = sx + Math.cos(an) * sunR * 1.03; ay = sunY + Math.sin(an) * sunR * 1.03; }
    leader(g, lx0, ly - 18, ax, ay, frozen ? 1 : seg(lt, 0.8, 1.5), side === 'L' ? 40 : -40);
    if (cue.note) {
      const ny = ly + lines.length * 64 + 46;
      const nl = M.wrap(g, cue.note, colW, { size: 40, family: CG, weight: 500, style: 'italic' });
      nl.forEach((l, i) => writeText(g, l, tx, ny + i * 48, frozen ? 1 : seg(lt, 1.6 + i * 0.3, 2.3 + i * 0.3), { size: 40, family: CG, weight: 500, style: 'italic', color: INK2 }));
    }
  }
  // balanced wrap: same line count as M.wrap, lines as even as possible, never ending on a small word
  const SMALL = /^(by|of|the|for|to|in|a|an|and|on|at)$/i;
  function wrapNice(g, str, maxW, f) {
    const base = M.wrap(g, str, maxW, f); if (base.length < 2) return base;
    let best = base;
    for (let w = maxW; w > maxW * 0.45; w -= 12) { const L = M.wrap(g, str, w, f); if (L.length > base.length) break; best = L; }
    const out = best.map((l) => l.split(' '));
    for (let i = 0; i < out.length - 1; i++) while (out[i].length > 1 && SMALL.test(out[i][out[i].length - 1])) out[i + 1].unshift(out[i].pop());
    const res = out.map((a) => a.join(' '));
    return res.every((l) => M.measure(g, l, f) <= maxW) ? res : base;
  }
  const prevMain = (cue) => MAIN[MAIN.indexOf(cue) - 1] || null;
  const nextMain = (cue) => MAIN[MAIN.indexOf(cue) + 1] || null;

  // facts: a painter's swatch card, one wash per item on its beat
  const SW = {};
  function swatch(k, w, h, col) {
    if (SW[k]) return SW[k];
    return (SW[k] = withSeed(8100 + k, () => {
      const L = []; const n = 7;
      for (let i = 0; i < n; i++) { const y = (i + 0.5) * h / n + rnd(-5, 5); L.push(mk(qcurve(rnd(-8, 8), y, w + rnd(-12, 12), y + rnd(-6, 6), rnd(-8, 8), 14), h / n * 1.9, col, { prof: 'even', nb: 7, a: rnd(0.42, 0.6), rough: 0.25 })); }
      return L;
    }));
  }

  window.STYLE = {
    name: 'watercolor',
    fonts: [`600 100px "${CG}"`, `italic 500 40px "${CG}"`, `500 40px "${CG}"`, `600 50px "${CV}"`, `500 28px "${PM}"`],

    bg(g, c) {
      g.drawImage(PAPERC, 0, 0);
      const cue = c.cue;
      // plates fully cover the world after their wipe; skip the world when covered
      if (cue && PLATES.has(cue.type) && c.t - cue.t0 > 0.6 && c.t < cue.t1 - 0.32) return;
      paintWorld(g, c.t, { sunA: cue && cue.type === 'cta' ? 1 - ss(seg(c.t - cue.t0, 0, 0.7)) : 1 });
    },

    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c;
        const first = cue.t0 < 0.05, LT = first ? lt + 1.6 : lt;
        const q = M.ease.inExpo(seg(lt, dur - 0.28, dur));
        const words = cue.text.split(' ');
        let rows = words.length <= 2 ? [cue.text] : [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')];
        let size = Math.min(rows.length === 1 ? 999 : 134, ...rows.map((r) => M.fit(g, r, 1500, { family: CG, weight: 600 }, 110, first ? 190 : 150)));
        // a title too long for two rows at 110 px: a balanced wrap into three rows at a readable size instead of clipping
        if (rows.some((r) => M.measure(g, r, { size, family: CG, weight: 600 }) > 1500)) {
          for (const s2 of [104, 96, 88, 80]) { size = s2; rows = wrapNice(g, cue.text, 1500, { size, family: CG, weight: 600 }); if (rows.length <= 3) break; }
        }
        const tight = rows.length > 2;
        const x = MG + 40;
        // everything sits in clear paper above the cloud line (y < 445)
        let y = rows.length === 1 ? 360 : (tight ? 132 : 150) + size * 0.75;
        let lastY = y;
        g.save(); mistClip(g, 0, 120, W, 500, q, 3);
        if (cue.kicker) writeText(g, cue.kicker.toUpperCase(), x + 4, rows.length === 1 ? 190 : 128, seg(LT, 0.1, 0.6), { size: 28, family: PM, weight: 500, tracking: 0.3, color: INK2 });
        rows.forEach((r, i) => {
          const p = seg(LT, 0.25 + i * 0.35, 0.95 + i * 0.35);
          const w = writeText(g, r, x, y, p, { size, family: CG, weight: 600, color: INK });
          if (TEAM.test(r)) {
            const ws = r.split(' '); let off = 0;
            for (const wd of ws) { const ww = M.measure(g, wd, { size, family: CG, weight: 600 }); if (TEAM.test(wd)) underWash(g, 'title' + wd, x + off, y, ww, size, seg(LT, 0.6 + i * 0.35, 1.3 + i * 0.35)); off += ww + M.measure(g, ' ', { size, family: CG, weight: 600 }); }
          }
          void w; lastY = y; y += size * (tight ? 0.92 : 0.98);
        });
        if (cue.sub) {
          const subS = Math.max(32, Math.min(42, M.fit(g, cue.sub, 1500, { family: CG, weight: 500, style: 'italic' }, 32, 42)));
          const sl = M.wrap(g, cue.sub, 1500, { size: subS, family: CG, weight: 500, style: 'italic' }).slice(0, 2);
          const sy = tight ? lastY + 56 : Math.min(436, lastY + 60);
          sl.forEach((l, i) => writeText(g, l, x + 4, sy + i * subS * 1.2, seg(LT, 1.0 + i * 0.3, 1.9 + i * 0.3), { size: subS, family: CG, weight: 500, style: 'italic', color: INK2 }));
        }
        g.restore();
      },

      lyric(g, cue, c) {
        const { t } = c;
        const sec = cue.section || 'verse';
        const li = M.lineAt(cue, t + 0.35);
        const draw = (k) => {
          const line = cue.lines[k]; if (!line || !line.words || !line.words.length) return;
          const prev = cue.lines[k - 1], next = cue.lines[k + 1];
          const tin = Math.max(line.t0 - 0.35, prev ? Math.min(line.t0 - 0.12, prev.t1 + 0.1) : cue.t0);
          const tout = next ? Math.min(line.t1 + 0.5, next.t0 - 0.35) : Math.min(line.t1 + 0.8, cue.t1 - 0.05);
          if (t < tin || t > tout + 0.2) return;
          const mode = sec === 'verse' ? (k % 2 ? 'right' : 'left') : sec === 'bridge' ? (k % 2 ? 'right' : 'left') : sec === 'chorus' || sec === 'outro' ? sec : 'center';
          const T = lineLayout(g, line, mode);
          const ax = mode === 'left' ? MG + 40 : mode === 'right' ? W - MG - 40 : W / 2;
          const top = 120, band = 470 - top;
          const y0 = Math.max(top + T.s * 0.72, top + (band - T.h) / 2 + T.s * 0.72);
          const q = M.ease.inExpo(seg(t, tout, tout + 0.2));
          g.save(); mistClip(g, 0, y0 - T.s, W, y0 + T.h, q, k + 1);
          const font = { size: T.s, family: CG, weight: 600 };
          for (const w of T.L) {
            const x = ax + w.x, y = y0 + w.y;
            const ws = w.s - 0.06, wd = Math.max(0.16, Math.min(0.42, (w.e - w.s) * 0.8));
            const p = (t - ws) / wd;
            if (p < 1) M.text(g, w.w, x, y, { ...font, color: rgba(INK, 0.1) });
            if (p > 0) writeText(g, w.w, x, y, p, { ...font, color: INK });
            if (TEAM.test(w.w)) underWash(g, 'ly' + line.t0 + w.s, x, y, w.width, T.s, seg(t, w.s, w.s + Math.max(0.35, w.e - w.s)));
          }
          g.restore();
        };
        if (li > 0) draw(li - 1);
        draw(li);
        if (li + 1 < cue.lines.length) draw(li + 1);
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c;
        const pv = prevMain(cue);
        const qIn = M.ease.outQuint(seg(lt, 0, 0.4));
        const nx = nextMain(cue), toPlate = nx && PLATES.has(nx.type);
        const qOut = toPlate ? 0 : ss(seg(lt, dur - 0.3, dur));
        // the previous plate stays under the incoming sheet
        if (qIn < 1 && pv && pv.type === 'fact' && Math.abs(pv.t1 - cue.t0) < 0.05) { drawFact(g, pv, pv.t1 - 0.001, true); }
        if (qOut > 0) {
          // exit: the world is laid back over the sheet from the left
          sheet(g, qOut, 5 + cue.t0, false, () => drawFact(g, cue, t, false));
          return;
        }
        sheet(g, qIn, 2 + cue.t0, true, () => drawFact(g, cue, t, false));
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        const qIn = M.ease.outQuint(seg(lt, 0, 0.42));
        const body = () => {
        g.drawImage(PAPERC, 0, 0);
        if (cue.kicker) writeText(g, cue.kicker.toUpperCase(), MG + 40, 236, seg(lt, 0.05, 0.4), { size: 28, family: PM, weight: 500, tracking: 0.3, color: INK2 });
        const n = cue.items.length, gap = 48, cw = (W - 2 * MG - 80 - gap * (n - 1)) / n;
        const cols = ['#c98a62', '#9aae78', '#8fa9bd', '#d4a85a'];
        // items that land too close to the exit are pulled forward (keeping order and a minimum spacing) so every
        // label is fully written and held before the sheet is torn away; items on time keep their beat
        const ET = [], dl = cue.t1 - 1.35;
        for (let k = n - 1; k >= 0; k--) ET[k] = Math.max(cue.t0, Math.min(cue.items[k].t, k === n - 1 ? dl : ET[k + 1] - 0.3));
        cue.items.forEach((it0, k) => {
          const it = { ...it0, t: ET[k] };
          const x = MG + 40 + k * (cw + gap), y = 290, sh = 300;
          const p = seg(t, it.t - 0.05, it.t + 0.4);
          if (p <= 0) {
            // the empty swatch frame: a faint pencil guide
            g.strokeStyle = rgba(INK, 0.12); g.lineWidth = 1.5; g.setLineDash([6, 8]); g.strokeRect(x, y, cw, sh); g.setLineDash([]);
            return;
          }
          g.save(); g.translate(x, y); drawList(g, swatch(k, cw, sh, cols[k % 4]), ss(p)); g.restore();
          const bs = Math.min(140, M.fit(g, it.big, cw, { family: CG, weight: 600 }, 60, 140));
          writeText(g, it.big, x, y + sh + 40 + bs * 0.75, seg(t, it.t + 0.05, it.t + 0.4), { size: bs, family: CG, weight: 600, color: INK });
          // a label may run into half the gutter; one that still needs two lines is set a little smaller (not below 40 px)
          // so the row stays on one even line, and only wraps when even that is too wide
          const lw = cw + gap * 0.55, lf = { family: CV, weight: 600 };
          const lsz = M.measure(g, it.label, { ...lf, size: 50 }) <= lw ? 50 : Math.max(40, Math.min(50, M.fit(g, it.label, lw, lf, 40, 50)));
          const ll = M.measure(g, it.label, { ...lf, size: lsz }) <= lw ? [it.label] : M.wrap(g, it.label, cw, { ...lf, size: 50 });
          const ls = ll.length > 1 ? 50 : lsz;
          ll.forEach((l, i) => writeText(g, l, x + 2, y + sh + 40 + bs * 0.75 + 70 + i * 54, seg(t, it.t + 0.2 + i * 0.1, it.t + 0.6 + i * 0.1), { size: ls, family: CV, weight: 600, color: INK, twice: true }));
        });
        };
        const qOut = ss(seg(lt, dur - 0.3, dur));
        if (qOut > 0) sheet(g, qOut, 9, false, body); else sheet(g, qIn, 7, true, body);
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const q = M.ease.inExpo(seg(lt, dur - 0.25, dur));
        const size = 50, st = { size, family: CG, weight: 500, style: 'italic', color: rgba(INK, 0.92), align: 'center', halo: 16, twice: true };
        g.save(); mistClip(g, 0, H - MG - 60, W, H - MG + 20, q, 9);
        writeText(g, cue.text, W / 2, H - MG - 12, seg(lt, 0.05, 0.75), st);
        g.restore();
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        // the world keeps painting below; a paper mist rises over the sky for the page
        const mA = ss(seg(lt, 0, 0.8));
        const gr = g.createLinearGradient(0, 0, 0, 900);
        gr.addColorStop(0, rgba(PAPER, 0.9 * mA)); gr.addColorStop(0.68, rgba(PAPER, 0.88 * mA)); gr.addColorStop(1, rgba(PAPER, 0));
        g.fillStyle = gr; g.fillRect(0, 0, W, 900);
        const x = MG + 40;
        if (cue.kicker) writeText(g, cue.kicker.toUpperCase(), x + 4, 170, seg(lt, 0.2, 0.9), { size: 28, family: PM, weight: 500, tracking: 0.26, color: INK2 });
        // an end card with no text of its own takes the film's title (or its first title card, or its last fact)
        const FTITLE = MAIN.find((m) => m.type === 'title' && m.text);
        const LFACT = MAIN.filter((m) => m.type === 'fact' && m.big).pop();
        const ctaText = cue.text || TL.title || (FTITLE && FTITLE.text) || (LFACT && LFACT.big) || '';
        const rows = ctaText.split('|').map((s) => s.trim()).filter(Boolean);
        const size = Math.min(...rows.map((r) => M.fit(g, r, 1150, { family: CG, weight: 600 }, 110, 150)));
        let y = 300;
        rows.forEach((r, i) => {
          writeText(g, r, x, y, seg(lt, 0.4 + i * 0.4, 1.1 + i * 0.4), { size, family: CG, weight: 600, color: INK });
          if (TEAM.test(r)) {
            let off = 0; for (const wd of r.split(' ')) { const ww = M.measure(g, wd, { size, family: CG, weight: 600 }); if (TEAM.test(wd)) underWash(g, 'cta' + wd, x + off, y, ww, size, seg(lt, 1.0, 1.8)); off += ww + M.measure(g, ' ', { size, family: CG, weight: 600 }); }
          }
          y += size * 1.02;
        });
        // the date beside the seal (the sun of the journey, painted large)
        const sx = 1620, sy = 330, r = 120;
        const sp = seg(lt, 1.4, 2.6);
        g.save(); g.translate(sx, sy); washDisk(g, 0, 0, r * ss(sp * 2), VER, 0.45, 21);
        const S = UNDER.ctaSeal || (UNDER.ctaSeal = withSeed(21, () => sunStrokes(r))); drawList(g, S, sp); g.restore();
        if (cue.date) writeText(g, cue.date, x + 4, y + 10, seg(lt, 1.9, 2.8), { size: 60, family: CG, weight: 600, tracking: 0.04, color: INK });
        // the sub as hand-written field notes, two columns, each with a painted dab
        if (cue.sub) {
          const items = cue.sub.split(' · ');
          const colW = 820, y0 = y + 110;
          items.forEach((it, i) => {
            const cx = x + (i % 2) * (colW + 40), cy = y0 + Math.floor(i / 2) * 66;
            const p0 = 2.6 + i * 0.45;
            const ll = M.wrap(g, it, colW - 40, { size: 46, family: CV, weight: 600 })[0];
            if (seg(lt, p0, p0 + 0.2) > 0) { g.save(); g.translate(cx + 8, cy - 14); const D = UNDER['dab' + i] || (UNDER['dab' + i] = withSeed(400 + i, () => [mk(qcurve(-8, 0, 8, 0, 0, 4), 16, ['#c98a62', '#9aae78', '#8fa9bd', '#d4a85a'][i % 4], { prof: 'leaf', nb: 0, a: 0.85 })])); drawS(g, D[0], seg(lt, p0, p0 + 0.2)); g.restore(); }
            writeText(g, ll, cx + 32, cy, seg(lt, p0 + 0.1, p0 + 0.9), { size: 46, family: CV, weight: 600, color: INK, halo: 10, twice: true });
          });
        }
        void t;
      },
    },

    post(g, c) {
      g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.55; g.drawImage(TEX, 0, 0); g.restore();
      c.M.grain(g, c.W, c.H, c.frame, 0.025);
    },
  };
})();
