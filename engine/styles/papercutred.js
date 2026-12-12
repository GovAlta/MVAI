/* STYLE: papercutred — Chinese red window-flower paper-cut (剪纸 / 窗花), front-lit opaque paper on paper.
 * Ported from Lemo-Opuscar "Red Paper-cut" (MIT, (c) 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/papercut-red.
 * Techniques re-implemented from its STYLE.md and demo engine notes: neutral-grey fibre grain in soft-light inside each
 * piece with alpha restored (holes stay holes), 1 px light rim upper-left / dark rim lower-right (the cut face), tight
 * paper shadow, inset contour slit, folk cut vocabulary (sawtooth, crescent, plum, coin, tapered slits), an 8-fold
 * rosette designed as one 45 deg wedge mirrored D4 with fold creases, fold-unfold flaps, backlit rosette whose holes
 * glow and project onto the snow, red banner subtitles with swallow-tail ends. Pieces step at 12 fps; light and snow on ones.
 * No story, characters or shots from the demo film.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2, Q = Math.PI / 4;
  const P = {
    red: '#d2201f', deep: '#b00f26', letter: '#b3161d', sub: '#a8111f', back: '#de3b30', dark: '#8a0c20', trans: '#b51d18',
    rice: '#f2e8d0', rice2: '#e6d6b2', inkT: '#2b1a14',
    indigo: '#1c2446', inky: '#0f142a', far: '#1f2a55', hill: '#29356e', house: '#35457f', snow: '#7a88ba', flake: '#e4e8f6',
    jade: '#1d4a40', jadeFar: '#2a5c50', jadeNear: '#143a31',
    paleRed: '#e0877f', midRed: '#cf4f4a',
    gold: '#e9bb52', goldT: '#f2c75c', cream: '#fff1d6', warm: '#ffcf7a', warm2: '#ffe9b8',
    shadow: 'rgba(52,6,10,.38)',
  };
  const F = 'Fraunces';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const DUR = TL.duration || (CUES.length ? CUES[CUES.length - 1].t1 : 60);
  // the closing fact (the original song's deadline card) is the one in the last 15% of the film: gold on deep red at dawn
  const lateFact = (cue) => cue.type === 'fact' && cue.t0 > DUR * 0.85;
  const SECT = new Set(['verse', 'pre', 'call', 'bridge', 'chorus', 'outro']);
  const HASSECT = MAIN.some((c) => c.type === 'lyric' && SECT.has(c.section));
  const LYR = MAIN.filter((c) => c.type === 'lyric'), CHOR = LYR.filter((c) => c.section === 'chorus');
  const heldCue = (t) => { let h = null; for (const c of MAIN) if (c.t1 <= t) h = c; return h; }; // gaps keep the last sheet
  const st12 = (x) => Math.floor(x * 12);           // 12 fps step index
  const q24 = (t) => Math.floor(t * 24) / 24;       // on ones

  // ---------- canvases, noise ----------
  function cv(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
  const h2 = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
  const rnd = (k, s = 0) => h2(k * 1.37 + 0.5, s * 2.11 + 0.3, 9.1);
  function tnoise(Pd) {
    return (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      const w = (a, b) => h2(((a % Pd) + Pd) % Pd, ((b % Pd) + Pd) % Pd, Pd);
      return (w(i, j) * (1 - u) + w(i + 1, j) * u) * (1 - v) + (w(i, j + 1) * (1 - u) + w(i + 1, j + 1) * u) * v;
    };
  }
  function fibers(g, N, n, col, a, len, w, seed) {
    g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const x = rnd(k, seed) * N, y = rnd(k, seed + 1) * N, an = rnd(k, seed + 2) * TAU, L = len * (0.35 + rnd(k, seed + 3));
      g.globalAlpha = a * (0.4 + 0.6 * rnd(k, seed + 4));
      for (const [ox, oy] of [[0, 0], [-N, 0], [N, 0], [0, -N], [0, N]]) {
        g.beginPath(); g.moveTo(x + ox, y + oy);
        g.quadraticCurveTo(x + ox + Math.cos(an + 0.4) * L * 0.5, y + oy + Math.sin(an + 0.4) * L * 0.5, x + ox + Math.cos(an) * L, y + oy + Math.sin(an) * L); g.stroke();
      }
    }
    g.restore();
  }
  // neutral grey grain (soft-light, 128 = no change) for red pieces
  const GRAIN = (() => {
    const N = 384, c = cv(N, N), g = c.getContext('2d'), id = g.createImageData(N, N), d = id.data;
    const n1 = tnoise(3), n2 = tnoise(12), n3 = tnoise(48);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const f = (n1(x / 128, y / 128) - 0.5) + (n2(x / 32, y / 32) - 0.5) * 0.45 + (n3(x / 8, y / 8) - 0.5) * 0.25;
      const v = 128 + f * 46 + (h2(x, y, 3) > 0.993 ? -38 : 0), i = (y * N + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, v)); d[i + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    fibers(g, N, 260, '#ffffff', 0.22, 30, 1.1, 11); fibers(g, N, 100, '#000000', 0.12, 22, 0.9, 17);
    return c;
  })();
  // full-colour ground papers
  function groundTile(rgb, amp, fib) {
    const N = 512, c = cv(N, N), g = c.getContext('2d'), id = g.createImageData(N, N), d = id.data;
    const n1 = tnoise(2), n2 = tnoise(8), n3 = tnoise(64);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const f = (n1(x / 256, y / 256) - 0.5) * 1.2 + (n2(x / 64, y / 64) - 0.5) * 0.5 + (n3(x / 8, y / 8) - 0.5) * 0.25;
      const k = 1 + f * amp, i = (y * N + x) * 4;
      d[i] = rgb[0] * k; d[i + 1] = rgb[1] * k; d[i + 2] = rgb[2] * (1 + f * amp * 1.1); d[i + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    fib.forEach(([col, n, a, len, w], i) => fibers(g, N, n, col, a, len, w, 21 + i * 4));
    return c;
  }
  const TILE = {
    rice: groundTile([242, 232, 208], 0.05, [['#ffffff', 500, 0.35, 56, 1.2], ['#9a8a64', 260, 0.13, 40, 0.8], ['#8a7650', 24, 0.2, 8, 1.6]]),
    indigo: groundTile([28, 36, 70], 0.13, [['#5e6ea8', 500, 0.16, 56, 1.1], ['#0a0e22', 220, 0.25, 40, 0.9]]),
    jade: groundTile([29, 74, 64], 0.12, [['#6fa292', 460, 0.15, 56, 1.1], ['#0a201b', 200, 0.25, 40, 0.9]]),
  };
  const PAT = {};
  function ground(g, kind) { const p = PAT[kind] || (PAT[kind] = g.createPattern(TILE[kind], 'repeat')); g.fillStyle = p; g.fillRect(0, 0, W, H); }

  // ---------- paper finishing: grain, cut-face rims, alpha restored, baked shadow ----------
  function finish(c, o = {}) {
    const g = c.getContext('2d'), Wc = c.width, Hc = c.height, m = cv(Wc, Hc); m.getContext('2d').drawImage(c, 0, 0);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    if (o.grain !== false) {
      const pat = g.createPattern(GRAIN, 'repeat'), s = o.seed || 0;
      pat.setTransform(new DOMMatrix([1, 0, 0, 1, (s * 137) % 384, (s * 71) % 384]));
      g.globalCompositeOperation = 'soft-light'; g.globalAlpha = o.grainA ?? 1; g.fillStyle = pat; g.fillRect(0, 0, Wc, Hc); g.globalAlpha = 1;
    }
    const e = o.edge ?? 1.4;
    if (e > 0) {
      const r = cv(Wc, Hc), rg = r.getContext('2d');
      rg.drawImage(m, 0, 0); rg.globalCompositeOperation = 'destination-out'; rg.drawImage(m, e, e);
      rg.globalCompositeOperation = 'source-in'; rg.fillStyle = o.lite || 'rgba(255,200,180,.55)'; rg.fillRect(0, 0, Wc, Hc);
      g.globalCompositeOperation = 'source-atop'; g.drawImage(r, 0, 0);
      rg.globalCompositeOperation = 'source-over'; rg.clearRect(0, 0, Wc, Hc);
      rg.drawImage(m, 0, 0); rg.globalCompositeOperation = 'destination-out'; rg.drawImage(m, -e, -e);
      rg.globalCompositeOperation = 'source-in'; rg.fillStyle = o.darkR || 'rgba(50,0,8,.5)'; rg.fillRect(0, 0, Wc, Hc);
      g.drawImage(r, 0, 0);
    }
    g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0);
    g.restore();
    return c;
  }
  // bake a piece: draw(g) in local coords [0,w]x[0,h]; returns {c, pad}
  function bake(w, h, draw, o = {}) {
    const a = cv(w, h), ag = a.getContext('2d'); ag.lineJoin = 'round'; ag.lineCap = 'round';
    draw(ag); finish(a, o);
    const pad = o.pad ?? 16, out = cv(w + pad * 2, h + pad * 2), og = out.getContext('2d');
    if (o.shadow !== false) { const z = o.z || 1; og.shadowColor = o.shCol || P.shadow; og.shadowBlur = 5 * z; og.shadowOffsetX = 2.6 * z; og.shadowOffsetY = 3.6 * z; }
    og.drawImage(a, pad, pad);
    return { c: out, pad, w, h };
  }
  const put = (g, p, x, y) => g.drawImage(p.c, x - p.pad, y - p.pad);

  // ---------- cut vocabulary ----------
  function trace(g, pts, closed = true) { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (closed) g.closePath(); }
  function densify(pts, closed = true, step = 5) {
    const o = [], n = pts.length, m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / step)); for (let j = 0; j < k; j++) o.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); }
    if (!closed) o.push(pts[n - 1]); return o;
  }
  function wob(poly, amp = 0.8, seed = 1, freq = 0.06) { // hand-cut low-frequency wobble along arc length
    let s = 0; const out = [];
    for (let i = 0; i < poly.length; i++) {
      if (i) s += Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]);
      const a = poly[Math.max(0, i - 1)], b = poly[Math.min(poly.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const x = s * freq, j = Math.floor(x), f = x - j, u = f * f * (3 - 2 * f);
      const nz = (rnd(j, seed) * (1 - u) + rnd(j + 1, seed) * u - 0.5) * 2;
      out.push([poly[i][0] - dy / l * nz * amp, poly[i][1] + dx / l * nz * amp]);
    }
    return out;
  }
  const Pl = (pts, closed = true, amp = 0.8, seed = 1) => wob(densify(pts, closed), amp, seed);
  function cut(g, fn, rule = 'nonzero') { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); fn(g); g.fill(rule); g.restore(); }
  function cutTaper(g, pts, w) {
    const n = pts.length; if (n < 2) return; const L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const ww = w * (Math.sin(Math.PI * (i / (n - 1))) * 0.92 + 0.08) / 2;
      L.push([pts[i][0] - dy / l * ww, pts[i][1] + dx / l * ww]); R.push([pts[i][0] + dy / l * ww, pts[i][1] - dx / l * ww]);
    }
    cut(g, (q) => { trace(q, L.concat(R.reverse())); });
  }
  function along(pts, step) {
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const tot = L[L.length - 1], n = Math.max(1, Math.round(tot / step)), out = []; let j = 0;
    for (let k = 0; k <= n; k++) {
      const s = tot * k / n; while (j < pts.length - 2 && L[j + 1] < s) j++;
      const u = (s - L[j]) / ((L[j + 1] - L[j]) || 1), a = pts[j], b = pts[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      out.push({ x: a[0] + dx * u, y: a[1] + dy * u, nx: dy / l, ny: -dx / l });
    }
    return out;
  }
  function sawRow(g, pts, h, sp, side = 1, gap = 0.78) { // row of thin triangle holes -> red teeth left
    const S = along(pts, sp);
    cut(g, (q) => {
      for (let i = 0; i < S.length - 1; i++) {
        const a = S[i], b = S[i + 1], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, hw = gap / 2;
        q.moveTo(a.x + (b.x - a.x) * (0.5 - hw), a.y + (b.y - a.y) * (0.5 - hw)); q.lineTo(a.x + (b.x - a.x) * (0.5 + hw), a.y + (b.y - a.y) * (0.5 + hw));
        q.lineTo(mx + a.nx * h * side, my + a.ny * h * side); q.closePath();
      }
    });
  }
  function sawEdge(pts, h, sp, side = 1) { const S = along(pts, sp / 2); return S.map((p, i) => [p.x + p.nx * (i % 2 ? h * side : 0), p.y + p.ny * (i % 2 ? h * side : 0)]); }
  function crescentPts(cx, cy, r, a0, a1, t, n = 16) {
    const o = [], ins = [];
    for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + (a1 - a0) * u, k = Math.sin(Math.PI * u); o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); ins.push([cx + Math.cos(a) * (r - t * k), cy + Math.sin(a) * (r - t * k)]); }
    return o.concat(ins.reverse());
  }
  function crescentRows(g, x0, y0, x1, y1, r, t, span = 0.7) {
    cut(g, (q) => {
      let row = 0;
      for (let y = y0; y < y1; y += r * 1.05, row++) for (let x = x0 + (row % 2) * r; x < x1; x += r * 2) trace(q, crescentPts(x, y, r, Math.PI * (0.5 - span / 2), Math.PI * (0.5 + span / 2), t, 10));
    });
  }
  function plum(g, cx, cy, r, rot = -Math.PI / 2) { cut(g, (q) => { for (let k = 0; k < 5; k++) { const a = rot + k * TAU / 5, x = cx + Math.cos(a) * r * 0.62, y = cy + Math.sin(a) * r * 0.62; q.moveTo(x + r * 0.42, y); q.arc(x, y, r * 0.42, 0, TAU); } }); }
  function coin(g, cx, cy, r) { cut(g, (q) => { q.arc(cx, cy, r, 0, TAU); q.moveTo(cx - r * 0.38, cy - r * 0.38); q.rect(cx - r * 0.38, cy - r * 0.38, r * 0.76, r * 0.76); }, 'evenodd'); }
  function petals(g, cx, cy, r, n = 6, rot = 0) {
    cut(g, (q) => {
      for (let k = 0; k < n; k++) {
        const a = rot + k * TAU / n, ca = Math.cos(a), sa = Math.sin(a), r0 = r * 0.26, wd = r * Math.sin(Math.PI / n) * 0.72;
        const Pp = (u, v) => [cx + ca * u - sa * v, cy + sa * u + ca * v];
        q.moveTo(...Pp(r0, 0)); q.quadraticCurveTo(...Pp((r0 + r) * 0.5, wd * 1.25), ...Pp(r, 0)); q.quadraticCurveTo(...Pp((r0 + r) * 0.5, -wd * 1.25), ...Pp(r0, 0)); q.closePath();
      }
    });
  }
  // inset contour: a thin slit a few px inside the outline (the classic double outline)
  function inset(g, pts, ins = 7, gap = 2.2, col = P.red) {
    g.save(); g.beginPath(); trace(g, pts); g.clip();
    g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; g.lineJoin = 'round'; g.lineWidth = 2 * (ins + gap); g.beginPath(); trace(g, pts); g.stroke();
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = col; g.lineWidth = 2 * ins; g.beginPath(); trace(g, pts); g.stroke();
    g.restore();
  }

  // ---------- the rosette (团花): one 45 deg wedge x D4 ----------
  const TR = 400;
  const pol = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
  const outerR = (a) => TR * (0.9 + 0.1 * Math.pow(Math.abs(Math.cos(a * 8)), 0.6));
  function wedgePoly(m = 0.012) { const pts = [[0, 0]]; for (let i = 0; i <= 60; i++) { const a = -m + (Q + 2 * m) * i / 60; pts.push(pol(outerR(a), a)); } return pts; }
  function wedgeArt(g, col) {
    const R = TR, mid = Q / 2;
    const arc = (r, a0, a1, n = 24) => { const o = []; for (let i = 0; i <= n; i++) o.push(pol(r, a0 + (a1 - a0) * i / n)); return o; };
    const redStroke = (w, pts) => { g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); trace(g, pts, false); g.stroke(); g.restore(); };
    g.fillStyle = col; g.beginPath(); trace(g, wedgePoly()); g.fill();
    // heart: teardrop petal on the mid line, centre hole, crescent, sawtooth ring (yin cut)
    cut(g, (q) => { const Pm = (u, v) => [Math.cos(mid) * u - Math.sin(mid) * v, Math.sin(mid) * u + Math.cos(mid) * v]; q.moveTo(...Pm(R * 0.05, 0)); q.quadraticCurveTo(...Pm(R * 0.13, R * 0.075), ...Pm(R * 0.22, 0)); q.quadraticCurveTo(...Pm(R * 0.13, -R * 0.075), ...Pm(R * 0.05, 0)); });
    cut(g, (q) => { q.arc(0, 0, R * 0.028, 0, TAU); });
    cut(g, (q) => trace(q, crescentPts(0, 0, R * 0.3, mid - 0.3, mid + 0.3, R * 0.05)));
    sawRow(g, arc(R * 0.34, -0.02, Q + 0.02, 12), R * 0.045, R * 0.02, -1, 0.72);
    // middle ring: yang cut (band cut away, red lines left)
    const r0 = R * 0.39, r1 = R * 0.68;
    cut(g, (q) => trace(q, arc(r0, -0.05, Q + 0.05).concat(arc(r1, Q + 0.05, -0.05))));
    redStroke(R * 0.017, arc(r0 + R * 0.007, -0.05, Q + 0.05));
    redStroke(R * 0.017, arc(r1 - R * 0.007, -0.05, Q + 0.05));
    for (const [r, s] of [[r0 + R * 0.012, 1], [r1 - R * 0.012, -1]]) {
      const S = along(arc(r, -0.03, Q + 0.03, 40), R * 0.03);
      g.fillStyle = col; g.beginPath();
      for (let i = 0; i < S.length - 1; i++) { const A = S[i], B = S[i + 1], mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, d = Math.hypot(mx, my); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.lineTo(mx + mx / d * s * R * 0.034, my + my / d * s * R * 0.034); g.closePath(); }
      g.fill();
    }
    // scroll (ruyi) lines on the fold axes, paired by the mirror
    for (const [a, dir] of [[0, 1], [Q, -1]]) {
      const c = pol(R * 0.535, a), pts = [];
      for (let i = 0; i <= 48; i++) { const u = i / 48, an = a + dir * (Math.PI * 0.5 + u * Math.PI * 2.1), rr = R * 0.085 * (1 - u * 0.85); pts.push([c[0] + Math.cos(an) * rr, c[1] + Math.sin(an) * rr]); }
      redStroke(R * 0.015, pts); redStroke(R * 0.015, [pts[0], pol(r1 - R * 0.01, a)]); redStroke(R * 0.015, [pol(R * 0.45, a), pol(r0 + R * 0.01, a)]);
    }
    // lantern in the middle ring: red body with tapered rib windows, caps, cord and tassel
    {
      const c = pol(R * 0.535, mid), ux = Math.cos(mid), uy = Math.sin(mid), h = R * 0.2, w = R * 0.15;
      const Pq = (u, v) => [c[0] + ux * u - uy * v, c[1] + uy * u + ux * v];
      const body = []; for (let i = 0; i <= 36; i++) { const t = i / 36 * TAU; body.push(Pq(Math.cos(t) * h * 0.5, Math.sin(t) * w * 0.5)); }
      g.fillStyle = col; g.beginPath(); trace(g, body); g.fill();
      for (const v of [-0.34, -0.11, 0.11, 0.34]) { const pts = []; for (let i = 0; i <= 14; i++) { const u = -h * 0.38 + h * 0.76 * i / 14, b = Math.sqrt(Math.max(0, 1 - (u / (h * 0.5)) ** 2)); pts.push(Pq(u, v * w * b)); } cutTaper(g, pts, w * 0.12); }
      g.beginPath(); trace(g, [Pq(-h * 0.57, -w * 0.24), Pq(-h * 0.57, w * 0.24), Pq(-h * 0.47, w * 0.3), Pq(-h * 0.47, -w * 0.3)]); g.fill();
      g.beginPath(); trace(g, [Pq(h * 0.57, -w * 0.2), Pq(h * 0.57, w * 0.2), Pq(h * 0.47, w * 0.28), Pq(h * 0.47, -w * 0.28)]); g.fill();
      redStroke(w * 0.08, [Pq(-h * 0.56, 0), pol(r0 + R * 0.005, mid)]);
      redStroke(w * 0.07, [Pq(h * 0.56, 0), pol(r1 - R * 0.005, mid)]);
    }
    // outer ring: yin cut fans of tapered slits, crescents, plum holes, serrated rim
    for (const pa of [Q * 0.25, Q * 0.75]) {
      for (let k = -3; k <= 3; k++) { const an = pa + k * 0.055, L = R * (0.13 - Math.abs(k) * 0.012), p0 = pol(R * 0.735, pa + k * 0.02), p1 = [p0[0] + Math.cos(an) * L, p0[1] + Math.sin(an) * L]; cutTaper(g, [p0, [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2], p1], R * 0.022); }
      cut(g, (q) => trace(q, crescentPts(...pol(R * 0.74, pa), R * 0.06, pa + Math.PI - 1.1, pa + Math.PI + 1.1, R * 0.02, 10)));
    }
    for (const a of [0, Q]) plum(g, ...pol(R * 0.8, a), R * 0.032, a);
    plum(g, ...pol(R * 0.79, mid), R * 0.026, mid);
    const edge = []; for (let i = 0; i <= 50; i++) { const a = -0.01 + (Q + 0.02) * i / 50; edge.push(pol(outerR(a) - R * 0.03, a)); }
    sawRow(g, edge, R * 0.026, R * 0.016, 1, 0.7);
    g.save(); g.globalCompositeOperation = 'destination-in'; g.beginPath(); trace(g, wedgePoly()); g.fill(); g.restore();
  }
  const RS = 1.1, RC = Math.ceil((TR + 12) * 2 * RS); // rosette canvas: radius 440 px
  function wedgeImg(col) { const c = cv(RC, RC), g = c.getContext('2d'); g.setTransform(RS, 0, 0, RS, RC / 2, RC / 2); wedgeArt(g, col); return c; }
  const D4 = []; for (let k = 0; k < 4; k++) { const c = Math.round(Math.cos(k * Math.PI / 2)), s = Math.round(Math.sin(k * Math.PI / 2)); D4.push([c, s, -s, c]); D4.push([-s, c, c, s]); }
  function assemble(wimg) {
    const c = cv(RC, RC), g = c.getContext('2d');
    for (const m of D4) { g.setTransform(m[0], m[1], m[2], m[3], RC / 2, RC / 2); g.drawImage(wimg, -RC / 2, -RC / 2); }
    return c;
  }
  const WEDGE = { red: finish(wedgeImg(P.red), { seed: 5 }), back: finish(wedgeImg(P.back), { seed: 6, grainA: 0.8 }), dark: wedgeImg('rgba(40,4,8,.45)') };
  const ROSE = (() => { // full rosette: assembled, grained, cut-face rims, fold creases, baked shadow
    const a = assemble(wedgeImg(P.red)); finish(a, { seed: 61 });
    const g = a.getContext('2d'); g.save(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(255,220,200,.16)'; g.lineWidth = 1.2;
    for (let k = 0; k < 4; k++) { const an = k * Q; g.beginPath(); g.moveTo(RC / 2 - Math.cos(an) * RC, RC / 2 - Math.sin(an) * RC); g.lineTo(RC / 2 + Math.cos(an) * RC, RC / 2 + Math.sin(an) * RC); g.stroke(); }
    g.restore();
    const out = cv(RC + 40, RC + 40), og = out.getContext('2d'); og.shadowColor = P.shadow; og.shadowBlur = 7; og.shadowOffsetX = 3.5; og.shadowOffsetY = 5; og.drawImage(a, 20, 20);
    return out;
  })();
  const ROSE_DEEP = (() => { const a = assemble(wedgeImg(P.trans)); return finish(a, { seed: 62, edge: 1 }); })();
  // backlit rosette: light field behind, paper multiplies it, holes at full light; two-level bloom; projected hole mask
  const BACKLIT = (() => {
    const c = cv(RC, RC), g = c.getContext('2d'), r = RS * TR * 0.97;
    const rg = g.createRadialGradient(RC / 2, RC / 2, 0, RC / 2, RC / 2, r); rg.addColorStop(0, '#fff6d6'); rg.addColorStop(0.55, '#ffc46e'); rg.addColorStop(1, '#ec782e');
    g.fillStyle = rg; g.beginPath(); for (let i = 0; i <= 256; i++) { const a = i / 256 * TAU, p = pol(outerR(a) * RS - 2, a); if (i) g.lineTo(RC / 2 + p[0], RC / 2 + p[1]); else g.moveTo(RC / 2 + p[0], RC / 2 + p[1]); } g.fill();
    const lit = cv(RC, RC), lg = lit.getContext('2d'); lg.drawImage(c, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.drawImage(ROSE_DEEP, 0, 0);
    // holes-only mask for the projection and bloom
    lg.globalCompositeOperation = 'destination-out'; lg.drawImage(ROSE_DEEP, 0, 0);
    const bloom = cv(RC, RC), bg = bloom.getContext('2d'); bg.filter = 'blur(26px)'; bg.drawImage(lit, 0, 0); bg.filter = 'blur(8px)'; bg.globalAlpha = 0.7; bg.drawImage(lit, 0, 0);
    return { c, lit, bloom };
  })();
  // unfolding rosette: stage k = stage k-1 + its mirror across axis AX[k]; the flap swings by cos(pi s)
  const AX = [0, Q, Math.PI / 2, 0];
  function drawStage(g, k, mats, s) {
    if (k === 0) {
      for (const [m, kind] of mats) {
        g.save(); g.transform(...m, 0, 0);
        g.drawImage(WEDGE.dark, -RC / 2 + 3, -RC / 2 + 4);
        g.drawImage(kind === 'back' ? WEDGE.back : WEDGE.red, -RC / 2, -RC / 2); g.restore();
      }
      return;
    }
    void s;
  }
  function mul(a, b) { return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3]]; }
  function flapM(phi, s) { const c = Math.cos(phi), sn = Math.sin(phi), k = Math.cos(Math.PI * s); return mul(mul([c, sn, -sn, c], [1, 0, 0, k]), [c, -sn, sn, c]); }
  // p: 0 = folded wedge, 3 = flat. Each unit of p is one flap swing (folded -> flat, ease-out "pa!").
  function unfold(g, cx, cy, scale, p, rot = 0) {
    if (p >= 3) { g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(scale, scale); g.drawImage(ROSE, -ROSE.width / 2, -ROSE.height / 2); g.restore(); return; }
    const k = Math.floor(p), s = M.ease.outCubic(p - k);
    // list of [matrix, kind] for every wedge in the current stack
    let list = [[[1, 0, 0, 1], 'red']];
    for (let i = 1; i <= k; i++) { const F2 = flapM(AX[i], 1); list = list.concat(list.map(([m]) => [mul(F2, m), 'red'])); }
    const Fs = flapM(AX[k + 1], s), front = s > 0.5;
    const flap = list.map(([m]) => [mul(Fs, m), front ? 'red' : 'back']);
    g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(scale, scale);
    drawStage(g, 0, list.concat(flap));
    g.restore();
  }
  const roseAt = (g, cx, cy, r, rot = 0) => { const s = r / (TR * RS); g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(s, s); g.drawImage(ROSE, -ROSE.width / 2, -ROSE.height / 2); g.restore(); };

  // ---------- night village (indigo papers, three layers, parallax) ----------
  const LW = W + 700;
  function layer(h, y0, draw, o) { return bake(LW, h, draw, { pad: 12, ...o }); }
  const FAR = layer(560, 520, (g) => {
    const ridge = []; for (let x = -10; x <= LW + 10; x += 40) ridge.push([x, 90 + 70 * Math.sin(x / 260) + 40 * Math.sin(x / 97 + 1)]);
    const pts = sawEdge(densify(ridge, false, 8), 16, 26, 1).concat([[LW + 10, 570], [-10, 570]]);
    g.fillStyle = P.far; g.beginPath(); trace(g, wob(pts, 1.2, 3)); g.fill();
    sawRow(g, ridge.map(([x, y]) => [x, y + 40]), 18, 11, -1);
    crescentRows(g, 0, 210, LW, 300, 22, 6);
  }, { seed: 2, edge: 1.2, lite: 'rgba(160,180,240,.4)', shCol: 'rgba(5,8,20,.45)' });
  // mid layer: a second cut row one tone step nearer (tiered roofs, sawtooth eave fringe, lattice windows, eave lanterns)
  const MIDWIN = [];
  const MID = layer(430, 560, (g) => {
    const r = M.rng(41); let x = 40; const col = '#2b386c';
    while (x < LW - 80) {
      const w = 230 + r() * 200, B = 430, E = 150 + r() * 70, e = 34 + r() * 14, two = r() < 0.55;
      const roof = (x0, w0, E0, e0, hgt) => {
        const pts = [[x0 - e0 - 14, E0 - 22], [x0 - e0 + 6, E0 - 10], [x0 + 16, E0 - hgt], [x0 + w0 - 16, E0 - hgt], [x0 + w0 + e0 - 6, E0 - 10], [x0 + w0 + e0 + 14, E0 - 22], [x0 + w0 + e0, E0], [x0 - e0, E0]];
        g.fillStyle = col; g.beginPath(); trace(g, Pl(pts, true, 0.7, Math.floor(x0))); g.fill();
        // eave fringe: yang teeth hanging under the eave
        g.beginPath(); for (let xx = x0 - e0 + 4; xx < x0 + w0 + e0 - 10; xx += 13) { g.moveTo(xx, E0 - 1); g.lineTo(xx + 13, E0 - 1); g.lineTo(xx + 6.5, E0 + 11); g.closePath(); } g.fill();
        sawRow(g, [[x0 - e0 + 12, E0 - 14], [x0 + w0 + e0 - 12, E0 - 14]], 9, 10, -1);
        g.save(); g.beginPath(); trace(g, pts); g.clip(); crescentRows(g, x0 - e0, E0 - hgt + 6, x0 + w0 + e0, E0 - 22, 11, 3.5); g.restore();
      };
      g.fillStyle = col; g.fillRect(x, E + 8, w, B - E);
      roof(x, w, E, e, 54);
      if (two) { g.fillStyle = col; g.fillRect(x + w * 0.22, E - 100, w * 0.56, 60); roof(x + w * 0.22, w * 0.56, E - 92, e * 0.7, 46); }
      // lattice windows: a 3x3 grid with a diamond knot in the middle pane
      const nw = w > 330 ? 3 : 2, ww = 46, wh = 52, wy = E + 46;
      const holes = [];
      for (let i = 0; i < nw; i++) { const wx = x + (i + 1) * w / (nw + 1) - ww / 2; holes.push([wx, wy]); MIDWIN.push([wx, wy + 560, ww, wh]); }
      cut(g, (q) => { for (const [wx, wy2] of holes) { const b = 4, pw = (ww - b * 4) / 3, ph = (wh - b * 4) / 3; for (let a = 0; a < 3; a++) for (let c2 = 0; c2 < 3; c2++) if (!(a === 1 && c2 === 1)) q.rect(wx + b + a * (pw + b), wy2 + b + c2 * (ph + b), pw, ph); } });
      cut(g, (q) => { for (const [wx, wy2] of holes) { const cx = wx + ww / 2, cy = wy2 + wh / 2; q.moveTo(cx, cy - 7); q.lineTo(cx + 6, cy); q.lineTo(cx, cy + 7); q.lineTo(cx - 6, cy); q.closePath(); } });
      // door with a coin knocker and couplet slits beside it
      cut(g, (q) => { const dx = x + w / 2 - 26; q.rect(dx, B - 96, 52, 96); q.rect(dx - 22, B - 120, 8, 100); q.rect(dx + 66, B - 120, 8, 100); });
      // red eave lanterns (a different paper family on the indigo)
      for (const lx of [x - e * 0.5, x + w + e * 0.5]) {
        g.fillStyle = col; g.fillRect(lx - 1.5, E, 3, 16);
        g.fillStyle = P.red; g.beginPath(); g.ellipse(lx, E + 34, 15, 18, 0, 0, TAU); g.fill(); g.fillRect(lx - 8, E + 13, 16, 5); g.fillRect(lx - 7, E + 50, 14, 5); g.fillRect(lx - 1.5, E + 55, 3, 12);
        cut(g, (q) => { for (const v of [-6, 0, 6]) { q.rect(lx + v - 1.2, E + 23, 2.4, 22); } });
      }
      x += w + e * 2 + 50 + r() * 60;
    }
  }, { seed: 3, edge: 1.2, lite: 'rgba(165,185,245,.42)', shCol: 'rgba(5,8,20,.45)' });
  const WIN = []; // window positions in layer coords (x, y relative to layer top at 620)
  const HOUSES = layer(470, 620, (g) => {
    const r = M.rng(77); let x = 10;
    g.fillStyle = P.house;
    const holes = [];
    while (x < LW - 60) {
      const w = 190 + r() * 150, h = 130 + r() * 110, base = 330, top = base - h, eave = 26 + r() * 16, tall = r() < 0.25;
      const T = tall ? top - 70 : top;
      const roof = [[x - eave, T + 6], [x + w * 0.5, T - 70 - r() * 30], [x + w + eave, T + 6], [x + w + eave * 0.6, T + 22], [x + w, T + 30], [x + w, base], [x, base], [x, T + 30], [x - eave * 0.6, T + 22]];
      g.beginPath(); trace(g, Pl(roof, true, 0.9, Math.floor(x))); g.fill();
      sawRow(g, [[x - eave + 14, T + 12], [x + w + eave - 14, T + 12]], 12, 9, -1);
      g.save(); g.beginPath(); trace(g, roof.slice(0, 3)); g.clip(); crescentRows(g, x - eave, T - 100, x + w + eave, T - 4, 13, 4); g.restore();
      const nw = w > 260 ? 2 : 1;
      for (let i = 0; i < nw; i++) {
        const ww = 54 + r() * 14, wh = 58 + r() * 10, wx = x + (i + 1) * w / (nw + 1) - ww / 2, wy = T + 52 + r() * 24;
        holes.push([wx, wy, ww, wh]); WIN.push([wx, wy + 620, ww, wh, r()]);
      }
      if (r() < 0.5) coin(g, x + w * 0.5, base - 34, 15);
      x += w + 40 + r() * 70;
    }
    // window lattice: four panes cut, cross bars left
    cut(g, (q) => { for (const [wx, wy, ww, wh] of holes) { const b = 6, pw = (ww - b * 3) / 2, ph = (wh - b * 3) / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) q.rect(wx + b + i * (pw + b), wy + b + j * (ph + b), pw, ph); } });
    // window flower inside each pane: the lattice keeps a small cross knot (yang lines left in the hole)
    g.fillStyle = P.house; for (const [wx, wy, ww, wh] of holes) { const b = 6, pw = (ww - b * 3) / 2, ph = (wh - b * 3) / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const px = wx + b + i * (pw + b), py = wy + b + j * (ph + b); g.fillRect(px + pw / 2 - 1.5, py, 3, ph); g.fillRect(px, py + ph / 2 - 1.5, pw, 3); g.beginPath(); g.arc(px + pw / 2, py + ph / 2, 4.5, 0, TAU); g.fill(); } }
  }, { seed: 4, edge: 1.3, lite: 'rgba(170,190,250,.45)', shCol: 'rgba(5,8,20,.5)' });
  const SNOW = layer(240, 880, (g) => {
    const top = []; for (let x = -10; x <= LW + 10; x += 30) top.push([x, 40 + 18 * Math.sin(x / 180) + 10 * Math.sin(x / 61)]);
    g.fillStyle = P.snow; g.beginPath(); trace(g, wob(densify(top, false, 8).concat([[LW + 10, 250], [-10, 250]]), 1.2, 9)); g.fill();
    const r = M.rng(9); cut(g, (q) => { for (let i = 0; i < 90; i++) { const x = r() * LW, y = 90 + r() * 130, rr = 3 + r() * 4; q.moveTo(x + rr, y); q.arc(x, y, rr, 0, TAU); } });
    cut(g, (q) => { for (let i = 0; i < 40; i++) { const x = r() * LW, y = 100 + r() * 110; trace(q, crescentPts(x, y, 16, Math.PI * 0.15, Math.PI * 0.85, 5, 8)); } });
  }, { seed: 8, edge: 1.2, lite: 'rgba(240,245,255,.6)', shCol: 'rgba(5,8,20,.4)' });
  const LANTERN = bake(90, 150, (g) => {
    g.fillStyle = P.red; g.fillRect(43, 0, 4, 22);
    g.beginPath(); g.ellipse(45, 75, 40, 48, 0, 0, TAU); g.fill(); g.fillRect(25, 22, 40, 10); g.fillRect(27, 118, 36, 10);
    for (let i = 0; i < 5; i++) { const x = 32 + i * 6.5; g.fillRect(x, 128, 3, 20); }
    for (const v of [-0.5, -0.17, 0.17, 0.5]) { const pts = []; for (let i = 0; i <= 12; i++) { const u = -36 + 72 * i / 12, b = Math.sqrt(Math.max(0, 1 - (u / 48) ** 2)); pts.push([45 + v * 36 * b, 75 + u]); } cutTaper(g, pts, 6); }
  }, { seed: 13, pad: 10 });
  const FLAKES = (() => { const r = M.rng(31), a = []; for (let i = 0; i < 70; i++) a.push([r() * W, r() * (H + 60), 2.5 + r() * 4, 22 + r() * 30, r()]); return a; })();
  const ORDER = WIN.map((w, i) => [w[4], i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

  function nightScene(g, t, o = {}) {
    ground(g, 'indigo');
    const pan = 320 + 300 * M.noise(t * 0.035 + (o.seed || 0), 3);
    // moon: a rice-paper disk with crescents cut (verse variant)
    if (o.moon) {
      const mx = 1560 - pan * 0.1, my = 210;
      g.save(); g.fillStyle = 'rgba(5,8,20,.4)'; g.beginPath(); g.arc(mx + 4, my + 6, 92, 0, TAU); g.fill();
      g.fillStyle = P.rice; g.beginPath(); g.arc(mx, my, 92, 0, TAU); g.fill();
      g.fillStyle = P.indigo; for (let k = 0; k < 3; k++) { g.beginPath(); trace(g, crescentPts(mx - 20 + k * 22, my - 10 + k * 16, 26, 0.3, 2.6, 7, 10)); g.fill(); }
      g.restore();
    }
    put(g, FAR, -pan * 0.35, 520);
    const mx = -pan * 0.5; g.fillStyle = 'rgba(255,207,122,.62)';
    for (const [wx, wy, ww, wh] of MIDWIN) { const X = wx + mx; if (X > -80 && X < W + 10) g.fillRect(X, wy, ww, wh); }
    put(g, MID, mx, 560);
    // lit windows: warm light behind the house layer, one more on every beat
    const lit = o.lit ?? 99;
    const hx = -pan * 0.65;
    g.fillStyle = P.warm;
    for (let n = 0; n < Math.min(lit, ORDER.length); n++) { const [wx, wy, ww, wh] = WIN[ORDER[n]], X = wx + hx; if (X > -80 && X < W + 10) { g.fillStyle = P.warm; g.fillRect(X, wy, ww, wh); g.fillStyle = P.warm2; g.fillRect(X + ww * 0.2, wy + wh * 0.2, ww * 0.6, wh * 0.6); } }
    put(g, HOUSES, hx, 620);
    // light pools on the snow under lit windows
    put(g, SNOW, -pan, 880);
    if (o.lanterns) {
      const n = o.lanterns, dn = M.lastOf(M.A.downbeats, t), td = dn >= 0 ? M.A.downbeats[dn] : 0, k = st12(t - td) / 12;
      for (let i = 0; i < n; i++) {
        const x = 150 + i * (W - 300) / Math.max(1, n - 1), len = 40 + (i % 3) * 50;
        const sw = 0.09 * Math.exp(-k * 2.5) * Math.cos(k * 9 + i) * (i % 2 ? 1 : -1);
        g.save(); g.translate(x, 0); g.rotate(sw); g.fillStyle = P.red; g.fillRect(-2, 0, 4, len + 14); put(g, LANTERN, -45, len); g.restore();
      }
    }
    if (o.snowfall !== false) {
      const tq = q24(t); g.fillStyle = P.flake;
      g.beginPath();
      for (const [x0, y0, r, sp, ph] of FLAKES) { const y = (y0 + tq * sp) % (H + 60) - 30, x = (x0 + Math.sin(tq * 0.6 + ph * 6) * 18 + W) % W; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
      g.fill();
    }
    return pan;
  }

  // ---------- day / dawn / jade grounds ----------
  const DAYHILLS = bake(LW, 380, (g) => {
    const far = []; for (let x = -10; x <= LW + 10; x += 40) far.push([x, 60 + 50 * Math.sin(x / 300 + 2) + 30 * Math.sin(x / 110)]);
    g.fillStyle = P.paleRed; g.beginPath(); trace(g, wob(sawEdge(densify(far, false, 8), 12, 24, 1).concat([[LW + 10, 390], [-10, 390]]), 1, 5)); g.fill();
    sawRow(g, far.map(([x, y]) => [x, y + 34]), 14, 10, -1);
  }, { seed: 21, lite: 'rgba(255,230,220,.6)' });
  const DAYNEAR = bake(LW, 260, (g) => {
    const near = []; for (let x = -10; x <= LW + 10; x += 30) near.push([x, 70 + 40 * Math.sin(x / 210) + 18 * Math.sin(x / 70 + 1)]);
    const pts = wob(densify(near, false, 8).concat([[LW + 10, 270], [-10, 270]]), 1, 6);
    g.fillStyle = P.midRed; g.beginPath(); trace(g, pts); g.fill();
    crescentRows(g, 0, 150, LW, 260, 20, 6);
    const r = M.rng(5); for (let i = 0; i < 14; i++) plum(g, r() * LW, 120 + r() * 30, 11 + r() * 5);
  }, { seed: 22, lite: 'rgba(255,220,210,.55)' });
  const SUN = bake(520, 520, (g) => {
    const pts = []; for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, rr = i % 2 ? 230 : 256; pts.push([260 + Math.cos(a) * rr, 260 + Math.sin(a) * rr]); }
    g.fillStyle = P.gold; g.beginPath(); trace(g, wob(densify(pts, true, 6), 0.8, 2)); g.fill();
    cut(g, (q) => { q.arc(260, 260, 196, 0, TAU); q.arc(260, 260, 188, 0, TAU, true); });
    for (let k = 0; k < 8; k++) { const a = k * Q; cut(g, (q) => trace(q, crescentPts(260 + Math.cos(a) * 120, 260 + Math.sin(a) * 120, 40, a + 2.2, a + 4.1, 12, 10))); }
    petals(g, 260, 260, 70, 8, 0);
    sawRow(g, (() => { const o = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU; o.push([260 + Math.cos(a) * 172, 260 + Math.sin(a) * 172]); } return o; })(), 12, 13, -1);
    for (let k = 0; k < 16; k++) { const a = k * Q / 2 + Q / 4; coin(g, 260 + Math.cos(a) * 214, 260 + Math.sin(a) * 214, 9); }
    for (let k = 0; k < 8; k++) { const a = k * Q + Q / 2; cutTaper(g, [[260 + Math.cos(a) * 88, 260 + Math.sin(a) * 88], [260 + Math.cos(a) * 125, 260 + Math.sin(a) * 125], [260 + Math.cos(a) * 160, 260 + Math.sin(a) * 160]], 14); }
  }, { seed: 41, lite: 'rgba(255,250,220,.9)', darkR: 'rgba(90,50,0,.5)' });
  function dayScene(g, t, o = {}) {
    ground(g, 'rice');
    const pan = 320 + 280 * M.noise(t * 0.03 + 7, 5);
    if (o.sun) { const y = o.sunY ?? 520; put(g, SUN, W * 0.5 - 260, y - 260); }
    if (o.hills !== false) {
      put(g, DAYHILLS, -pan * 0.4, o.hillY ?? 760);
      put(g, DAYNEAR, -pan, (o.hillY ?? 760) + 120);
    }
  }
  const JADEFAR = bake(LW, 420, (g) => {
    const ridge = []; for (let x = -10; x <= LW + 10; x += 40) ridge.push([x, 80 + 90 * Math.sin(x / 340 + 4) + 40 * Math.sin(x / 120)]);
    g.fillStyle = P.jadeFar; g.beginPath(); trace(g, wob(sawEdge(densify(ridge, false, 8), 14, 30, 1).concat([[LW + 10, 430], [-10, 430]]), 1.2, 15)); g.fill();
    sawRow(g, ridge.map(([x, y]) => [x, y + 44]), 16, 12, -1);
    crescentRows(g, 0, 250, LW, 420, 24, 7);
  }, { seed: 31, lite: 'rgba(180,230,210,.4)', shCol: 'rgba(0,15,10,.45)' });
  const BRANCH = bake(760, 420, (g) => {
    g.fillStyle = P.jadeNear; g.strokeStyle = P.jadeNear; g.lineCap = 'round';
    const br = (x, y, a, L, w, d) => { const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + 14, (y + y2) / 2 - 10, x2, y2); g.stroke(); if (d > 0) { br(x2, y2, a - 0.5, L * 0.66, w * 0.62, d - 1); br(x2, y2, a + 0.42, L * 0.6, w * 0.6, d - 1); } };
    br(0, 40, 0.28, 280, 26, 3);
    sawRow(g, [[20, 46], [250, 116]], 7, 9, 1);
  }, { seed: 33, lite: 'rgba(160,220,200,.4)', shCol: 'rgba(0,15,10,.5)' });
  const PLUMS = (() => { const r = M.rng(91), a = []; for (let i = 0; i < 9; i++) a.push([120 + r() * 560, 40 + r() * 300, 18 + r() * 10]); return a; })();
  const PLUM = bake(60, 60, (g) => { g.fillStyle = P.red; for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - Math.PI / 2; g.beginPath(); g.arc(30 + Math.cos(a) * 13, 30 + Math.sin(a) * 13, 12, 0, TAU); g.fill(); } cut(g, (q) => q.arc(30, 30, 6, 0, TAU)); }, { seed: 35, pad: 8 });
  function jadeScene(g, t) {
    ground(g, 'jade');
    const pan = 320 + 280 * M.noise(t * 0.04 + 3, 8);
    put(g, JADEFAR, -pan * 0.5, 680);
    put(g, BRANCH, W - 760 + 30, 60);
    const bi = M.beatIndex(t);
    PLUMS.forEach(([x, y, r], i) => { if (i <= (bi % 12)) { const s = r / 22; g.save(); g.translate(W - 760 + 30 + x, 60 + y); g.scale(s, s); put(g, PLUM, -30, -30); g.restore(); } });
  }

  // ---------- type pieces ----------
  const WC = {};
  // kind 'cut': red paper letters (yang cut) with grain, rims and shadow; 'hole': letters cut out of a red banner,
  // showing the warm paper behind, with the cut face of the banner as a dark rim on the upper-left inside the hole;
  // 'gold': gold-foil letters.
  function wordImg(str, size, kind = 'cut') {
    const key = kind + size + '|' + str; if (WC[key]) return WC[key];
    const font = M.font(size, F, kind === 'hole' ? 700 : 800);
    const m = cv(4, 4).getContext('2d'); m.font = font; const tw = Math.ceil(m.measureText(str).width);
    const pad = 14, w = tw + 12, h = Math.ceil(size * 1.32), base = Math.round(size * 1.0);
    const col = kind === 'hole' ? P.cream : kind === 'gold' ? P.goldT : P.letter;
    const draw = (g) => { g.font = font; g.fillStyle = col; g.textBaseline = 'alphabetic'; g.fillText(str, 6, base); };
    let p;
    if (kind === 'hole') {
      const a = cv(w, h), ag = a.getContext('2d'); draw(ag);
      const r = cv(w, h), rg = r.getContext('2d'); draw(rg); rg.globalCompositeOperation = 'destination-out'; rg.translate(2.6, 3.2); draw(rg);
      rg.setTransform(1, 0, 0, 1, 0, 0); rg.globalCompositeOperation = 'source-in'; rg.fillStyle = 'rgba(70,0,10,.75)'; rg.fillRect(0, 0, w, h);
      ag.drawImage(r, 0, 0);
      const out = cv(w + pad * 2, h + pad * 2); out.getContext('2d').drawImage(a, pad, pad); p = { c: out, pad, w, h };
    } else p = bake(w, h, draw, { pad, seed: str.length * 7 + size, edge: 1.2, lite: kind === 'gold' ? 'rgba(255,250,220,.9)' : undefined });
    p.ox = 6; p.base = base; p.tw = tw;
    return (WC[key] = p);
  }
  const putWord = (g, p, x, y) => g.drawImage(p.c, x - p.pad - p.ox, y - p.pad - p.base); // (x, y) = text origin, baseline
  // printed ink text (credits, labels): allowed by the source
  const ink = (g, s, x, y, size, o = {}) => M.text(g, s, x, y, { size, family: F, weight: o.weight || 600, style: o.style, color: o.color || P.inkT, tracking: o.tracking || 0, align: o.align || 'center' });

  // paper strip (rice or red banner) with serrated long edges, swallow-tail ends, inset slit, grain, shadow
  const SC = {};
  function strip(w, h, kind) {
    const key = kind + Math.round(w) + 'x' + Math.round(h); if (SC[key]) return SC[key];
    const col = kind === 'rice' ? P.rice : kind === 'deep' ? P.dark : P.sub;
    const pts = [];
    const tail = Math.min(34, h * 0.3), sp = 14;
    for (let x = 0; x <= w; x += sp) pts.push([x, 6 + ((x / sp) % 2) * 5]);
    pts.push([w - tail, h / 2]);
    for (let x = Math.floor(w / sp) * sp; x >= 0; x -= sp) pts.push([x, h - 6 - ((x / sp) % 2) * 5]);
    pts.push([tail, h / 2]);
    const poly = wob(densify(pts, true, 6), 0.7, Math.round(w) % 17);
    const p = bake(w, h, (g) => {
      g.fillStyle = col; g.beginPath(); trace(g, poly); g.fill();
      if (kind !== 'rice') {
        for (let k = 0; k < 50; k++) { g.fillStyle = `rgba(222,178,84,${0.18 + rnd(k, 3) * 0.3})`; g.beginPath(); g.arc(tail + rnd(k, 1) * (w - tail * 2), 14 + rnd(k, 2) * (h - 28), 0.8 + rnd(k, 4) * 1.4, 0, TAU); g.fill(); }
      } else {
        sawRow(g, [[tail + 10, 20], [w - tail - 10, 20]], 8, 12, 1); sawRow(g, [[tail + 10, h - 20], [w - tail - 10, h - 20]], 8, 12, -1);
      }
      inset(g, poly, 9, 2.4, col);
      if (kind !== 'rice') { petals(g, tail + 30, h / 2, Math.min(18, h * 0.16), 6, 0); petals(g, w - tail - 30, h / 2, Math.min(18, h * 0.16), 6, 0); }
      else { plum(g, tail + 32, h / 2, Math.min(18, h * 0.14)); plum(g, w - tail - 32, h / 2, Math.min(18, h * 0.14)); }
    }, { seed: Math.round(w + h), pad: 18, edge: 1.4, lite: kind === 'rice' ? 'rgba(255,255,250,.8)' : undefined, darkR: kind === 'rice' ? 'rgba(90,60,30,.4)' : undefined, z: 1.3 });
    return (SC[key] = p);
  }
  // pasted entrance on two 12 fps steps (the strip drops like a couplet being pasted), peel-off exit on ones
  function pasteY(t, tIn) { const k = st12(t - tIn); return k < 0 ? null : k === 0 ? -26 : k === 1 ? -8 : 0; }

  // lyric layout cache
  const LC = {};
  function layLine(g, line, maxW, sizes, wt = 800, maxRows = 2) {
    const key = line.text + '|' + maxW + sizes[0] + wt; if (LC[key]) return LC[key];
    let best;
    for (const s of sizes) {
      const L = M.layoutWords(g, line.words, { size: s, family: F, weight: wt, maxW, lineH: 1.08, align: 'center', spaceMul: 1.6 });
      const wd = Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x));
      best = { L, s, w: wd, rows: L.rows };
      if (L.rows <= maxRows && wd <= maxW + 1) break;
    }
    return (LC[key] = best);
  }
  function words(g, T, ox, oy, t, kind) {
    for (const w of T.L) {
      const k = st12(t - (w.s - 0.06));
      if (k < 0) { M.text(g, w.w, ox + w.x, oy + w.y, { size: T.s, family: F, weight: kind === 'hole' ? 700 : 800, color: kind === 'hole' ? 'rgba(70,0,12,.32)' : 'rgba(120,70,40,.13)' }); continue; }
      const p = wordImg(w.w, T.s, kind), sc = k === 0 ? 1.05 : 1; // one-step pop, centred on the word: layout advance never changes
      const x = ox + w.x, y = oy + w.y;
      if (sc !== 1) { g.save(); g.translate(x + w.width / 2, y - T.s * 0.35); g.scale(sc, sc); putWord(g, p, -w.width / 2, T.s * 0.35); g.restore(); }
      else putWord(g, p, x, y);
    }
  }

  // rows for a display line: keep the given rows when they fit at >= minS, else re-wrap (2 rows, then up to maxRows)
  function fitRows(g, rows0, maxW, wt, minS, maxS, maxRows = 3) {
    const o = { family: F, weight: wt }, fits = (L, s) => L.every((r) => M.measure(g, r, { ...o, size: s }) <= maxW + 1);
    const s0 = Math.min(...rows0.map((r) => M.fit(g, r, maxW, o, minS, maxS)));
    if (s0 > minS || fits(rows0, s0)) return { rows: rows0, size: s0 }; // M.fit hit no floor: every row fits
    const text = rows0.join(' ');
    for (let lim = 2; lim <= maxRows; lim++) for (let s = maxS; s >= minS; s -= 2) { const L = M.wrap(g, text, maxW, { ...o, size: s }); if (L.length <= lim && fits(L, s)) return { rows: L, size: s }; }
    return { rows: M.wrap(g, text, maxW, { ...o, size: minS }), size: minS };
  }
  function subLines(g, str, s0) {
    const o = { family: F, weight: 600, style: 'italic' }; let s = s0, L = M.wrap(g, str, W - MG * 2 - 80, { ...o, size: s });
    while (L.length > 2 && s > 30) { s -= 4; L = M.wrap(g, str, W - MG * 2 - 80, { ...o, size: s }); }
    return { L: L.slice(0, 3), s };
  }

  // ---------- scene selection ----------
  function modeOf(cue) {
    if (!cue) return 'rice';
    if (cue.type === 'title') return cue.t0 < 1 ? 'rice' : 'night';
    if (cue.type === 'cta') return 'dawn';
    if (cue.type === 'fact') return lateFact(cue) ? 'dawn' : 'night';
    if (cue.type === 'facts') return HASSECT ? 'night' : 'jade';
    if (!HASSECT && cue.type === 'lyric') return LYR.indexOf(cue) % 2 ? 'night' : 'rice'; // no song structure: alternate sheets
    const s = cue.section;
    return s === 'pre' || s === 'call' ? 'rice' : s === 'bridge' ? 'jade' : s === 'outro' ? 'dawn' : s === 'chorus' ? 'chorus' : 'night';
  }
  const prevMain = (cue) => { const i = MAIN.indexOf(cue); return i > 0 ? MAIN[i - 1] : null; };
  function beatsSince(t, t0) { const a = M.A.beats; let n = 0; for (let i = 0; i < a.length; i++) { if (a[i] > t) break; if (a[i] >= t0) n++; } return n; }
  function scene(g, mode, t, cue) {
    const t0 = cue ? cue.t0 : 0;
    if (mode === 'night') {
      const vi = cue && cue.type === 'lyric' ? MAIN.filter((c) => c.type === 'lyric' && c.section === 'verse').indexOf(cue) : -1;
      nightScene(g, t, { lit: 3 + beatsSince(t, t0), lanterns: vi === 1 ? 7 : cue && cue.type === 'title' ? 5 : 0, moon: vi === 2 || (cue && cue.type === 'fact'), snowfall: vi !== 2, seed: vi });
    } else if (mode === 'chorus') {
      nightScene(g, t, { lit: 99, lanterns: 0, snowfall: true, seed: 5 });
    } else if (mode === 'jade') jadeScene(g, t);
    else if (mode === 'dawn') {
      const rise = cue ? M.e(t, t0, t0 + 2.5, M.ease.outCubic) : 1;
      dayScene(g, t, { sun: true, sunY: cue && cue.type === 'cta' ? 1130 : 820 - rise * 200, hillY: cue && cue.type === 'cta' ? 900 : 780 });
    } else dayScene(g, t, { hills: !(cue && cue.section === 'call'), hillY: 790 });
  }

  // chorus backlit rosette + projected pattern
  function backlit(g, c, cx, cy, r, dir) {
    const nd = Math.max(0, M.lastOf(M.A.downbeats, c.t)), td = M.A.downbeats[nd] || 0, k = Math.min(2, st12(c.t - td));
    const rot = dir * (nd * Q / 2 + (k < 2 ? -(Q / 2) * (1 - k / 2) : 0));
    const s = r / (TR * RS);
    // projected hole pattern on the snow (squashed), additive
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.22 + 0.12 * c.down;
    g.setTransform(1.25 * s * 1.6, 0, -0.9 * s * 0.5, 0.3 * s * 1.6, cx + 40, 985); g.rotate(rot); g.drawImage(BACKLIT.lit, -RC / 2, -RC / 2);
    g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45 + 0.35 * c.down; g.translate(cx, cy); g.scale(s * 1.25, s * 1.25); g.rotate(rot); g.drawImage(BACKLIT.bloom, -RC / 2, -RC / 2); g.restore();
    g.save(); g.translate(cx, cy); g.scale(s, s); g.rotate(rot); g.drawImage(BACKLIT.c, -RC / 2, -RC / 2); g.restore();
  }

  const TURN = 0.36;
  function turnY(cue, t) {
    if (!cue) return null; const pc = prevMain(cue), pm = pc && modeOf(pc), lt = t - cue.t0;
    if (pm && pm !== modeOf(cue) && lt < TURN && cue.t0 - pc.t1 < 0.05) return M.ease.outCubic(q24(lt) / TURN) * (H + 30);
    return null;
  }
  window.STYLE = {
    name: 'papercutred',
    fonts: [`800 100px "${F}"`, `700 100px "${F}"`, `600 40px "${F}"`, `italic 600 40px "${F}"`],
    bg(g, c) {
      if (!c.cue) {
        const h = heldCue(c.t);
        if (h) { scene(g, modeOf(h), c.t, h); return; }
        // before the first cue: the emblem on the rice sheet (the title, if the video has one)
        dayScene(g, c.t, { hillY: 790 });
        const nd = Math.max(0, M.lastOf(M.A.downbeats, c.t)), td = M.A.downbeats[nd] || 0, k = Math.min(2, st12(c.t - td));
        const ttl = String(TL.title || '').trim();
        roseAt(g, W / 2, ttl ? 380 : 440, 250, nd * Q / 2 - (k < 2 ? (Q / 2) * (1 - k / 2) : 0));
        if (ttl) { const s = Math.min(64, M.fit(g, ttl, W - MG * 2 - 40, { family: F, weight: 700 }, 40, 64)); ink(g, ttl, W / 2, 760, s, { weight: 700, color: P.letter }); }
        return;
      }
      const cue = c.cue, mode = modeOf(cue);
      const pc = cue && prevMain(cue), pm = pc && modeOf(pc);
      const lt = cue ? c.t - cue.t0 : 9;
      const y = turnY(cue, c.t);
      if (y !== null) {
        // page turn: the new sheet is laid down from the top edge over the old one (on ones)
        scene(g, pm, c.t, pc);
        g.save(); g.beginPath(); g.rect(0, 0, W, y); g.clip(); scene(g, mode, c.t, cue); g.restore();
        g.save(); g.fillStyle = 'rgba(30,6,8,.35)'; g.fillRect(0, y, W, 10); g.fillStyle = 'rgba(30,6,8,.18)'; g.fillRect(0, y + 10, W, 14); g.restore();
      } else scene(g, mode, c.t, cue);
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c, first = cue.t0 < 0.05, LT = first ? lt + 1.4 : lt;
        const out = lt > dur - 0.18;
        const text = String(cue.text || TL.title || '').trim();
        const rows0 = first ? [text] : (() => { const w = text.split(' '); return w.length >= 4 ? [w.slice(0, 2).join(' '), w.slice(2).join(' ')] : [text]; })();
        const maxW = W - MG * 2 - 260;
        const { rows, size } = fitRows(g, rows0, maxW, 700, 90, first ? 190 : 150);
        const bh = rows.length * size * 1.1 + 90, bw = Math.max(...rows.map((r) => M.measure(g, r, { size, family: F, weight: 700 }))) + 260;
        const subL = cue.sub ? subLines(g, cue.sub, first ? 44 : 40) : null, subH = subL ? 66 + (subL.L.length - 1) * subL.s * 1.25 + 20 : 0;
        const by = first ? (rows.length > 1 || (subL && subL.L.length > 1) ? Math.min(650, H - MG + 8 - bh - subH) : 650) : 150, dy = pasteY(LT, 0.0);
        if (dy === null || out) return;
        const kick = String(cue.kicker || '').toUpperCase();
        if (first) {
          // the emblem: a full rosette, rotating one notch per downbeat on 12 fps steps
          const nd = Math.max(0, M.lastOf(M.A.downbeats, t)), td = M.A.downbeats[nd] || 0, k = Math.min(2, st12(t - td));
          const rr = Math.min(250, (by - 150) / 2);
          if (rr > 70) roseAt(g, W / 2, 80 + rr, rr, nd * Q / 2 - (k < 2 ? (Q / 2) * (1 - k / 2) : 0));
          if (kick) ink(g, kick, W / 2, by - 32, Math.min(30, M.fit(g, kick, W - MG * 2, { family: F, weight: 600 }, 20, 30)), { tracking: 0.24 });
        } else {
          // the unfold on the cue's start: folded wedge -> three flaps
          const p = M.clamp((t - cue.t0) / 0.42, 0, 3);
          let ry = 760, sc = 0.42;
          if (rows.length > 2 || (subL && subL.L.length > 1)) { const top = by + bh + subH + 10; sc = Math.min(0.42, (H - 10 - top) / RC); ry = top + RC * sc / 2; }
          if (capOver(cue.t0, cue.t1)) ry = Math.min(ry, H - MG - 84 - 24 - RC * sc / 2); // keep the caption strip clear
          if (sc > 0.15) unfold(g, W / 2, ry, sc, p >= 3 ? 3 : p);
          if (kick) ink(g, kick, W / 2, 128, Math.min(30, M.fit(g, kick, W - MG * 2, { family: F, weight: 600 }, 20, 30)), { tracking: 0.24, color: P.cream });
        }
        const S = strip(bw, bh, 'red');
        put(g, S, W / 2 - bw / 2, by + dy);
        // letters cut out one per 12 fps step
        let n = 0;
        rows.forEach((r, ri) => {
          const y = by + dy + 45 + size * 0.86 + ri * size * 1.1;
          const tw = M.measure(g, r, { size, family: F, weight: 700 });
          let x = W / 2 - tw / 2;
          for (const ch of r) {
            const cw = M.measure(g, ch, { size, family: F, weight: 700 });
            const k = first ? 9 : Math.floor((LT - 0.12) * 24) - n; n++; // the opening title is finished on frame 0
            if (k >= 0 && ch !== ' ') { const p = wordImg(ch, size, 'hole'); if (k === 0) { g.save(); g.translate(x + cw / 2, y - size * 0.35); g.scale(1.15, 1.15); putWord(g, p, -cw / 2, size * 0.35); g.restore(); } else putWord(g, p, x, y); }
            x += cw;
          }
        });
        if (subL && st12(LT - 0.5) >= 0) {
          const sy = by + dy + bh + 66;
          subL.L.forEach((l, i) => ink(g, l, W / 2, sy + i * subL.s * 1.25, subL.s, first ? { style: 'italic' } : { style: 'italic', color: P.cream }));
        }
      },

      lyric(g, cue, c) {
        const { t } = c, sec = cue.section || 'verse';
        const li = M.lineAt(cue, t + 0.2), line = cue.lines[li], next = cue.lines[li + 1];
        const tIn = line.t0 - 0.2;
        void next;
        const cap = capOver(line.t0 - 0.3, line.t1 + 0.3);
        const dy = pasteY(t, tIn) || 0;
        const banner = sec === 'chorus' || sec === 'outro';
        const onPaper = sec === 'pre' || sec === 'call';
        if (sec === 'chorus') backlit(g, c, W / 2, 300, 210, CHOR.indexOf(cue) % 2 ? -1 : 1);
        if (sec === 'bridge') {
          // fold - cut - unfold on every line: flaps open on the line's first beats, folds shut fast before the next line
          const side = li % 2 ? 1 : -1, p = M.clamp((t - line.t0) / 0.2, 0, 3), shut = next ? M.clamp((t - (next.t0 - 0.45)) / 0.08, 0, 3) : 0;
          unfold(g, W / 2 + side * 560, 300, 0.42, Math.max(0, p - shut), li * 0.2);
        }
        if (onPaper) {
          // red couplet strips frame the sheet on both sides (pasted on two 12 fps steps)
          [MG + 8, W - MG - 8 - 150].forEach((x, i) => { const d = pasteY(t, cue.t0 - 0.1 + i * 0.08); if (d !== null) put(g, COUPLET, x, 150 + d); });
        }
        if (sec === 'call') {
          // a row of 8 small rosettes on the axis above the strip, one unfolds on each beat
          const n = beatsSince(t, cue.t0);
          const ORD8 = [3, 4, 2, 5, 1, 6, 0, 7]; for (let j = 0; j < 8; j++) { const i = ORD8[j], x = W / 2 + (i - 3.5) * 172, y = 236; const bi = M.A.beats[M.lastOf(M.A.beats, cue.t0) + j + 1] || 0; const p = M.clamp((t - bi) / 0.12, 0, 3); if (j < n) unfold(g, x, y, 0.15, p, (i % 2) * Q / 2); else { g.save(); g.fillStyle = 'rgba(120,70,40,.16)'; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); g.restore(); } }
        }
        if (sec === 'pre') {
          // one rosette on the centre axis unfolds on each line (flaps on 12 fps steps)
          const p = M.clamp((t - line.t0) / 0.18, 0, 3);
          unfold(g, W / 2, 268, 0.32, p, (li % 2) * Q / 2);
        }
        let maxW = banner ? 1540 : onPaper ? 1160 : 1500;
        let T = layLine(g, line, maxW, [150, 136, 124, 116, 110], banner ? 700 : 800);
        if (T.rows > 3) T = layLine(g, line, maxW, [100, 92, 84], banner ? 700 : 800, 3); // very long lines: smaller, still readable
        const lh = T.s * 1.08, th = (T.rows - 1) * lh + T.s * 0.74;
        const kind = banner ? 'hole' : 'cut';
        let cy;
        const bw = Math.min(onPaper ? 1400 : W - MG * 2, T.w + 220), bh = th + 150;
        if (sec === 'chorus') cy = 720; else if (sec === 'outro') cy = Math.max(250, 112 + bh / 2); else if (sec === 'bridge') cy = 660; else if (sec === 'call') cy = 600; else if (sec === 'pre') cy = 640; else cy = li % 2 ? 420 : 340;
        if (cap) cy = Math.min(cy, H - MG - 84 - 40 - (th / 2 + 80));
        cy = Math.max(cy, MG + th / 2 - 20); if (!cap) cy = Math.min(cy, H - MG - th / 2);
        put(g, strip(bw, bh, banner ? 'red' : 'rice'), W / 2 - bw / 2, cy - bh / 2 + dy);
        words(g, T, W / 2, cy - th / 2 + T.s * 0.70 + dy, t, kind);
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c;
        if (lt > dur - 0.12) return;
        const late = lateFact(cue);
        const dy = pasteY(lt, 0) || 0;
        const sw = 1400, sh = 640, sx = W / 2 - sw / 2, sy = 190 + dy;
        put(g, strip(sw, sh, late ? 'deep' : 'rice'), sx, sy);
        const col = late ? P.cream : P.inkT;
        if (cue.kicker) { const kk = cue.kicker.toUpperCase(); ink(g, kk, W / 2, sy + 118, Math.min(34, M.fit(g, kk, sw - 200, { family: F, weight: 600 }, 22, 34)), { tracking: 0.26, color: col }); }
        const big = String(cue.big || '');
        const { rows: bigR, size: bs } = fitRows(g, [big], 1100, 800, 96, 230, 2);
        const size = Math.min(230, bs);
        // big claim: cut letters, one per 12 fps step
        let n = 0, y = sy + 210 + size * 0.74;
        bigR.forEach((r, ri) => {
          const tw = M.measure(g, r, { size, family: F, weight: 800 }); let x = W / 2 - tw / 2; y = sy + 210 + size * 0.74 + ri * size * 1.0;
          for (const ch of r) {
            const cw = M.measure(g, ch, { size, family: F, weight: 800 }), k = st12(lt - 0.1) - n; n++;
            if (k >= 0 && ch !== ' ') { const p = wordImg(ch, size, late ? 'gold' : 'cut'); if (k === 0) { g.save(); g.translate(x + cw / 2, y - size * 0.35); g.scale(1.15, 1.15); putWord(g, p, -cw / 2, size * 0.35); g.restore(); } else putWord(g, p, x, y); }
            x += cw;
          }
        });
        if (cue.label && st12(lt - 0.45) >= 0) {
          let ls = 46, L = M.wrap(g, cue.label, 1150, { size: ls, family: F, weight: 600, style: 'italic' });
          while (L.length > 2 && ls > 34) { ls -= 4; L = M.wrap(g, cue.label, 1150, { size: ls, family: F, weight: 600, style: 'italic' }); }
          L.slice(0, 3).forEach((l, i) => ink(g, l, W / 2, y + 100 + i * ls * 1.26, ls, { style: 'italic', color: col }));
        }
        if (cue.note && st12(lt - 0.7) >= 0) ink(g, cue.note, W / 2, sy + sh - 52, 32, { color: late ? P.cream : '#5a3a2a' });
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        if (lt > dur - 0.12) return;
        if (cue.kicker) ink(g, cue.kicker.toUpperCase(), W / 2, 132, 32, { tracking: 0.26, color: P.cream });
        const N = cue.items.length, cols = N > 4 ? 3 : 2, nr = Math.ceil(N / cols), gx = 30, top = 180;
        const pw = (W - MG * 2 - gx * (cols - 1)) / cols, ph = Math.min(360, Math.floor((H - MG + 20 - (capOver(cue.t0, cue.t1) ? 84 + 44 : 0) - top - (nr - 1) * 34) / nr)); // leave the caption band clear
        cue.items.forEach((it, k) => {
          if (t < it.t) return;
          const px = MG + (k % cols) * (pw + gx), py = top + Math.floor(k / cols) * (ph + 34);
          // the panel unfolds from its top crease: hinge flap on ones, darker while it stands up, then a snap bump
          const u = M.clamp((t - it.t) / 0.2), s = M.ease.outCubic(u), sy = Math.max(0.04, s);
          g.save(); g.translate(px + pw / 2, py); g.scale(u >= 1 && st12(t - it.t - 0.2) === 0 ? 1.03 : 1, sy);
          put(g, strip(pw, ph, 'rice'), -pw / 2, 0);
          if (s < 1) { g.fillStyle = `rgba(40,10,10,${0.5 * (1 - s)})`; g.fillRect(-pw / 2, 0, pw, ph); }
          g.restore();
          if (u < 1) return;
          const size = Math.min(150, ph * 0.42, M.fit(g, it.big, pw - (cols > 2 ? 190 : 200), { family: F, weight: 800 }, 64, 150));
          const tw = M.measure(g, it.big, { size, family: F, weight: 800 });
          putWord(g, wordImg(it.big, size, 'cut'), px + pw / 2 - tw / 2, py + Math.min(70, ph * 0.2) + size * 0.8);
          if (it.label) ink(g, it.label, px + pw / 2, py + ph - Math.min(70, ph * 0.2), Math.min(44, M.fit(g, it.label, pw - 110, { family: F, weight: 600, style: 'italic' }, 28, 44)), { style: 'italic' });
        });
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        if (lt > dur - 0.1) return;
        const dy = pasteY(lt, 0) || 0;
        if (!cue.text) return;
        const size = Math.min(44, M.fit(g, cue.text, W - MG * 2 - 170, { family: F, weight: 600 }, 28, 44)), tw = M.measure(g, cue.text, { size, family: F, weight: 600 }), bw = Math.min(W - MG * 2, tw + 170), bh = 84;
        const x = W / 2 - bw / 2, y = H - MG - bh + dy * 0.6;
        put(g, strip(bw, bh, 'red'), x, y);
        ink(g, cue.text, W / 2, y + bh / 2 + 15, size, { color: P.cream });
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        // couplet strips paste in beside the card, then the banner, then the gold-foil date seal
        const cw = 150, chh = 760;
        [MG + 10, W - MG - 10 - cw].forEach((x, i) => {
          const d = pasteY(lt, 0.1 + i * 0.12); if (d === null) return;
          put(g, COUPLET, x, 180 + d);
        });
        const text = String(cue.text || TL.title || '').trim(), emblem = !text;
        const { rows, size } = emblem ? { rows: [], size: 0 } : fitRows(g, text.split('|').map((s) => s.trim()).filter(Boolean), 1150, 700, 90, 140, 3);
        const bw = emblem ? 0 : Math.max(...rows.map((r) => M.measure(g, r, { size, family: F, weight: 700 }))) + 240, bh = emblem ? 420 : rows.length * size * 1.1 + 90, by = 190;
        const d = pasteY(lt, 0.3);
        if (emblem && d !== null) {
          // nothing to say: the sign-off is the full rosette, unfolding on the sheet
          unfold(g, W / 2, by + bh / 2 + 40 + d, 0.46, M.clamp((lt - 0.3) / 0.36, 0, 3));
        } else if (d !== null) {
          put(g, strip(bw, bh, 'red'), W / 2 - bw / 2, by + d);
          let n = 0;
          rows.forEach((r, ri) => {
            const y = by + d + 45 + size * 0.86 + ri * size * 1.1, tw = M.measure(g, r, { size, family: F, weight: 700 });
            let x = W / 2 - tw / 2;
            for (const ch of r) { const cw2 = M.measure(g, ch, { size, family: F, weight: 700 }), k = st12(lt - 0.4) - n; n++; if (k >= 0 && ch !== ' ') putWord(g, wordImg(ch, size, 'hole'), x, y); x += cw2; }
          });
        }
        if (cue.kicker && st12(lt - 0.2) >= 0) ink(g, cue.kicker.toUpperCase(), W / 2, 150, 28, { tracking: 0.22 });
        const dd = pasteY(lt, 1.6);
        if (cue.date && dd !== null) {
          const sz = Math.min(64, M.fit(g, cue.date, 1200, { family: F, weight: 800 }, 40, 64)), tw = M.measure(g, cue.date, { size: sz, family: F, weight: 800 }), sw = tw + 160, sh = 130, sy = by + bh + 50 + dd;
          put(g, strip(sw, sh, 'deep'), W / 2 - sw / 2, sy);
          putWord(g, wordImg(cue.date, sz, 'gold'), W / 2 - tw / 2, sy + sh / 2 + sz * 0.36);
        }
        if (cue.sub && st12(lt - 2.2) >= 0) {
          const parts = cue.sub.split(' · ');
          const lines = [parts.slice(0, 2).join(' · '), parts.slice(2).join(' · ')].filter(Boolean)
            .flatMap((l) => M.wrap(g, l, 1140, { size: 36, family: F, weight: 600, style: 'italic' })).slice(0, 3);
          const sw2 = Math.min(1360, Math.max(...lines.map((l) => M.measure(g, l, { size: 36, family: F, weight: 600, style: 'italic' }))) + 220), sh2 = lines.length * 54 + 96;
          const sy2 = by + bh + 230 + (pasteY(lt, 2.2) || 0);
          put(g, strip(sw2, sh2, 'rice'), W / 2 - sw2 / 2, sy2);
          lines.forEach((l, i) => ink(g, l, W / 2, sy2 + 48 + 38 + i * 54, 36, { style: 'italic' }));
        }
      },
    },
    post(g, c) {
      // no film grain: the paper fibres are the texture. A faint warm paper vignette only.
      c.M.vignette(g, c.W, c.H, 0.22, '40,10,10');
    },
  };
  // main cues live on the new sheet: while it is being laid down, they are clipped to it (no text on the old ground)
  for (const k of ['title', 'lyric', 'fact', 'facts', 'cta']) {
    const f = window.STYLE.cues[k];
    window.STYLE.cues[k] = (g, cue, c) => { const y = turnY(cue, c.t); if (y === null) return f(g, cue, c); g.save(); g.beginPath(); g.rect(0, 0, W, y); g.clip(); f(g, cue, c); g.restore(); };
  }
  const COUPLET = bake(150, 760, (g) => {
    const pts = []; for (let y = 0; y <= 760; y += 14) pts.push([4 + ((y / 14) % 2) * 5, y]);
    pts.push([75, 730]); for (let y = Math.floor(760 / 14) * 14; y >= 0; y -= 14) pts.push([146 - ((y / 14) % 2) * 5, y]);
    const poly = wob(densify([[4, 0], [146, 0], [146, 760], [75, 720], [4, 760]], true, 6), 0.7, 3);
    g.fillStyle = P.red; g.beginPath(); trace(g, poly); g.fill();
    inset(g, poly, 9, 2.4, P.red);
    for (let k = 0; k < 5; k++) { const y = 80 + k * 140; petals(g, 75, y, 40, 8, k * 0.2); coin(g, 75, y + 70, 14); }
    sawRow(g, [[30, 20], [30, 700]], 8, 12, 1); sawRow(g, [[120, 20], [120, 700]], 8, 12, -1);
  }, { seed: 71, z: 1.3 });
})();
