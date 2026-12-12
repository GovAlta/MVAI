/* STYLE: crayonbook — "Crayon Picture Book" (ported from Lemo-Opuscar crayon-book, MIT, © 2026 LemoLab).
 * A picture-book page drawn live in wax crayon on toothy warm paper (#f4efe3). Wax sticks only to the
 * peaks of the paper tooth: every crayon layer is drawn into an offscreen layer and then the valleys of a
 * baked tooth map are cut out of it (heavy pressure = few holes, light pressure = many). Outlines are one
 * dark indigo (#2d3263), never black. A box of ten crayons; one red (#cf3b2e) with one meaning: the team
 * and the call to act (a red crayon loop drawn round the word). One watercolour, ultramarine, only in the
 * choruses: night falls as a brush band sweeps the page, pooling at band edges, granulating in the pits
 * and resisted by white-wax stars that were hidden on the page. Everything drawn boils on twos (12 fps).
 * Type: Patrick Hand (the printed words), Fredoka 700 (hand-lettered titles and numbers, outlined then
 * coloured in with zig-zag hatching that overshoots the outline). Transitions: page turns, the wash, eraser.
 */
(function () {
  const W = 1920, H = 1080, CX = 960, TAU = Math.PI * 2;
  const C = {
    paper: '#f4efe3', ink: '#2d3263', inkD: '#1f2347', red: '#cf3b2e', orange: '#e8792f', lemon: '#f2cc3d',
    leaf: '#8bbf4f', grass: '#4f9a43', sky: '#74b9e3', pink: '#f09ab0', brown: '#9a5b34', cream: '#fbf4dc',
  };
  const PH = 'Patrick Hand', FR = 'Fredoka';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const TEAM = M.keyTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');
  const clamp = M.clamp, hash = M.hash;
  // the video's own main title (the old song hard-coded its team name; now it comes from the timeline)
  const MAINTITLE = (TL.title && String(TL.title).trim()) || (CUES.filter((c) => c.type === 'title' && c.text).map((c) => c.text).sort((a, b) => b.split(/\s+/).length - a.split(/\s+/).length)[0]) || '';
  // the key word of a printed line that gets the red loop: the longest word M.key() accepts (glyph range [a, b])
  function keySpan(ln) {
    let best = null; const re = /[^\s|·]+/g; let m;
    while ((m = re.exec(ln))) { const w = m[0].replace(/[^\p{L}\p{N}'’]+$/u, ''); if (w && M.key(w) && (!best || w.length > best[2])) best = [m.index, m.index + w.length - 1, w.length]; }
    return best;
  }

  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); if (fn) fn(x, w, h); return cv; }

  // ---------------- paper tooth, holes, paper, wash (baked once) ----------------
  function vh(a, b, s) { let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(s, 1442695041); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
  function vn(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = vh(xi, yi, s), b = vh(xi + 1, yi, s), c = vh(xi, yi + 1, s), d = vh(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const T = new Float32Array(W * H);
  // the tooth has a fibre: 2-5 px cells stretched along a slight diagonal (laid paper), not pixel dither
  const FCA = Math.cos(-0.3), FSA = Math.sin(-0.3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x * FCA + y * FSA, v = -x * FSA + y * FCA;
    T[y * W + x] = 0.42 * vn(u / 5, v / 2.3, 1) + 0.24 * vn(x / 2.8, y / 2.8, 2) + 0.16 * vn(x / 10, y / 10, 3) + 0.18 * vn(u / 38, v / 2, 4);
  }
  const samp = []; for (let i = 0; i < T.length; i += 97) samp.push(T[i]); samp.sort((a, b) => a - b);
  const pct = (p) => samp[Math.floor(p * (samp.length - 1))];
  const thH = pct(0.1), thL = pct(0.27), thW = pct(0.3);
  // wax streaks along the stroke: a tiling alpha map of long thin skips, rotated to each hatch row's angle
  const vhp = (a, b, s, pa, pb) => vh(((a % pa) + pa) % pa, ((b % pb) + pb) % pb, s);
  function vnp(x, y, s, pa, pb) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = vhp(xi, yi, s, pa, pb), b = vhp(xi + 1, yi, s, pa, pb), c = vhp(xi, yi + 1, s, pa, pb), d = vhp(xi + 1, yi + 1, s, pa, pb);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const STREAK = document.createElement('canvas'); STREAK.width = STREAK.height = 256;
  {
    const x = STREAK.getContext('2d'), d = x.createImageData(256, 256), D = d.data;
    for (let y = 0; y < 256; y++) for (let xx = 0; xx < 256; xx++) {
      const n = 0.55 * vnp(xx / 16, y / 2, 31, 16, 128) + 0.3 * vnp(xx / 4, y / 2, 32, 64, 128) + 0.15 * vnp(xx / 8, y / 8, 33, 32, 32);
      D[(y * 256 + xx) * 4 + 3] = clamp((0.36 - n) / 0.07) * 255;
    }
    x.putImageData(d, 0, 0);
  }
  function holes(th) {
    return mk(W, H, (x) => {
      const d = x.createImageData(W, H), D = d.data;
      for (let i = 0; i < T.length; i++) { const a = clamp((th + 0.025 - T[i]) / 0.05); D[i * 4 + 3] = a * 255; }
      x.putImageData(d, 0, 0);
    });
  }
  const HOLE_H = holes(thH), HOLE_L = holes(thL);
  const PAPER = mk(W, H, (x) => {
    const d = x.createImageData(W, H), D = d.data;
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const i = y * W + xx, m = 1 + 0.022 * (vn(xx / 170, y / 170, 7) * 2 - 1);
      let e = (y > 0 && xx > 0 && y < H - 1 && xx < W - 1) ? (T[i - W - 1] - T[i + W + 1]) : 0; e = e > 0.16 ? 5 : e < -0.16 ? -5 : 0;
      const dx = (xx - 960) / 960, dy = (y - 540) / 540, r2 = dx * dx * 0.8 + dy * dy;
      D[i * 4] = 244 * m * (1 - 0.07 * r2) + e; D[i * 4 + 1] = 239 * m * (1 - 0.1 * r2) + e; D[i * 4 + 2] = 227 * m * (1 - 0.16 * r2) + e; D[i * 4 + 3] = 255;
    }
    x.putImageData(d, 0, 0);
  });

  // stars + moon hidden in white wax (wax resist) for the night pages
  const MOON = { x: 1722, y: 210, r: 92 };
  const STARS = [];
  {
    const r = M.rng(77);
    for (let k = 0; k < 420 && STARS.length < 120; k++) {
      const x = 110 + r() * 1700, y = 100 + r() * 700;
      const inText = x > 250 && x < 1670 && y > 180 && y < 730;
      if (Math.hypot(x - MOON.x, y - MOON.y) < MOON.r + 40) continue;
      if (x < 470 && y > 640) continue;
      let s = 6 + r() * 8;
      if (inText) { if (r() > 0.22) continue; s = 3; }
      if (STARS.some((q) => Math.hypot(q.x - x, q.y - y) < 46)) continue;
      STARS.push({ x, y, s, a: r() * TAU });
    }
  }
  function starPath(x, sx, sy, s, a) {
    x.beginPath();
    for (let i = 0; i < 10; i++) { const ang = a + i * Math.PI / 5, rr = i % 2 ? s * 0.45 : s; x.lineTo(sx + Math.cos(ang) * rr, sy + Math.sin(ang) * rr); }
    x.closePath();
  }
  const WASH = mk(W, H, (x) => {
    const wax = mk(W, H, (w) => {
      w.fillStyle = '#fff';
      for (const s of STARS) { starPath(w, s.x, s.y, s.s, s.a); w.fill(); }
      w.beginPath(); w.arc(MOON.x, MOON.y, MOON.r + 4, 0, TAU); w.fill();
    }).getContext('2d').getImageData(0, 0, W, H).data;
    const d = x.createImageData(W, H), D = d.data, wc = [50, 63, 138], bandH = 150;
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const i = y * W + xx, t = T[i];
      // the brush is dragged sideways: long horizontal streak rows, granulation in 3-8 px clumps
      let dd = 0.9 + 0.13 * (vn(xx / 240, y / 240, 11) * 2 - 1) + 0.16 * (0.5 - vn(xx / 9, y / 4, 21)) + 0.1 * (vn(xx / 260, y / 5, 13) * 2 - 1) + 0.07 * (vn(xx / 60, y / 2.5, 14) * 2 - 1);
      const yy = y + 10 * (vn(xx / 70, 3.5, 12) * 2 - 1), fb = ((yy % bandH) + bandH) % bandH, ed = Math.min(fb, bandH - fb);
      dd += 0.14 * Math.exp(-(ed * ed) / 60);
      dd *= 1.06 - 0.12 * y / H;
      const wx = wax[i * 4 + 3] / 255; if (wx > 0) dd *= 1 - 0.93 * wx * (t > thW ? 1 : 0.55);
      dd = Math.round(clamp(dd, 0, 1.12) * 36) / 36;
      D[i * 4] = 255 - dd * (255 - wc[0]); D[i * 4 + 1] = 255 - dd * (255 - wc[1]); D[i * 4 + 2] = 255 - dd * (255 - wc[2]); D[i * 4 + 3] = 255;
    }
    x.putImageData(d, 0, 0);
  });

  // ---------------- crayon layers (RGB = colour; tooth cut-out = pressure) ----------------
  function layer() { const c = mk(W, H), x = c.getContext('2d'); x.lineCap = 'round'; x.lineJoin = 'round'; return { c, x, d: null }; }
  const LH = layer(), LL = layer(), SC = layer(), HS = layer();
  const SPAT = HS.x.createPattern(STREAK, 'repeat');
  function touch(L, a, b, c, d) { if (!L.d) L.d = [a, b, c, d]; else { L.d[0] = Math.min(L.d[0], a); L.d[1] = Math.min(L.d[1], b); L.d[2] = Math.max(L.d[2], c); L.d[3] = Math.max(L.d[3], d); } }
  function flushL(g, L, hole) {
    if (!L.d) return;
    const a = Math.max(0, Math.floor(L.d[0] - 6)), b = Math.max(0, Math.floor(L.d[1] - 6)), c = Math.min(W, Math.ceil(L.d[2] + 6)), d = Math.min(H, Math.ceil(L.d[3] + 6));
    L.d = null; const w = c - a, h = d - b; if (w <= 0 || h <= 0) return;
    L.x.save(); L.x.globalCompositeOperation = 'destination-out'; L.x.globalAlpha = 1; L.x.drawImage(hole, a, b, w, h, a, b, w, h); L.x.restore();
    g.drawImage(L.c, a, b, w, h, a, b, w, h);
    L.x.clearRect(a, b, w, h);
  }
  function flush(g) { flushL(g, LL, HOLE_L); flushL(g, LH, HOLE_H); }

  let BS = 0, BAMP = 1; // boil step (12 fps) and amplitude
  function boilAt(t) { BS = Math.floor(t * 12); BAMP = 0.55 + 0.45 * clamp(M.energy(t) * 1.6); }

  function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.round(clamp(v * k, 0, 255)); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; }
  function resample(pts, step, closed) {
    const q = closed ? pts.concat([pts[0]]) : pts, out = [q[0]], L = [0]; let acc = 0, total = 0;
    for (let i = 1; i < q.length; i++) {
      const ax = q[i - 1][0], ay = q[i - 1][1], bx = q[i][0], by = q[i][1], d = Math.hypot(bx - ax, by - ay); if (d < 1e-6) continue;
      let pos = step - acc;
      while (pos <= d) { const u = pos / d; out.push([ax + (bx - ax) * u, ay + (by - ay) * u]); total += step; L.push(total); pos += step; }
      acc = d - (pos - step);
    }
    const last = q[q.length - 1], lp = out[out.length - 1], rem = Math.hypot(last[0] - lp[0], last[1] - lp[1]);
    if (rem > 0.3) { out.push(last); total += rem; L.push(total); }
    return { p: out, L, total };
  }
  // a wax ribbon: hand wobble, boil jitter, width ±15 %, tapered ends, darker core, faint light streaks
  function cline(L, pts, o = {}) {
    const part = o.part ?? 1; if (part <= 0.002 || pts.length < 2) return;
    const R = resample(pts, 6, o.closed), n = R.p.length; if (n < 2) return;
    const w = o.w ?? 6, seed = o.seed ?? 1, bo = (o.boil ?? 1) * BAMP, wob = o.wob ?? 1, lim = R.total * part;
    const jx = (hash(seed * 3.1 + BS * 7.7) - 0.5) * 1.5 * bo, jy = (hash(seed * 5.3 + BS * 3.9) - 0.5) * 1.5 * bo;
    const tl = Math.min(R.total * 0.25, 26), P = [], Wd = [];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) {
      const s = R.L[i]; if (s > lim) break;
      const a = R.p[Math.max(0, i - 1)], b = R.p[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const tn = Math.hypot(tx, ty) || 1; tx /= tn; ty /= tn;
      const off = M.noise(s / 85, seed) * 1.6 * wob + M.noise(s / 30, seed + BS * 1.37 + 11) * 0.7 * bo;
      const px = R.p[i][0] - ty * off + jx, py = R.p[i][1] + tx * off + jy;
      P.push([px, py]);
      const e0 = o.closed ? 1 : clamp(s / (tl + 1e-3)), e1 = o.closed ? 1 : clamp((Math.min(lim, R.total) - s) / (tl + 1e-3));
      Wd.push(w * (0.86 + 0.15 * M.noise(s / 55, seed + 3)) * (0.42 + 0.58 * Math.min(e0, e1)));
      if (px < x0) x0 = px; if (py < y0) y0 = py; if (px > x1) x1 = px; if (py > y1) y1 = py;
    }
    if (P.length < 2) return;
    const x = L.x, K = 4;
    const passes = [[o.col || C.ink, 1], [shade(o.col || C.ink, 0.82), 0.45]];
    for (const [col, mul] of passes) {
      x.strokeStyle = col;
      for (let i = 0; i < P.length - 1; i += K) {
        const j = Math.min(i + K, P.length - 1);
        x.lineWidth = Wd[Math.min(P.length - 1, i + 2)] * mul;
        x.beginPath(); x.moveTo(P[i][0], P[i][1]); for (let k = i + 1; k <= j; k++) x.lineTo(P[k][0], P[k][1]); x.stroke();
      }
    }
    if (w > 4) {
      x.strokeStyle = 'rgba(255,250,235,0.12)'; x.lineWidth = 1.1;
      for (const sgn of [-0.28, 0.22]) {
        x.beginPath(); for (let i = 0; i < P.length; i++) { const k = Wd[i] * sgn; (i ? x.lineTo : x.moveTo).call(x, P[i][0] + k * 0.7, P[i][1] - k * 0.7); } x.stroke();
      }
    }
    touch(L, x0 - w, y0 - w, x1 + w, y1 + w);
  }
  // back-and-forth colouring rows across a (convex) polygon, overshooting the outline; part = rows done
  function hatch(L, poly, o = {}) {
    const part = o.part ?? 1; if (part <= 0) return;
    const a = o.ang ?? -0.42, ca = Math.cos(a), sa = Math.sin(a), sp = o.sp ?? 10, seed = o.seed ?? 3, ov = o.ov ?? 6, bo = (o.boil ?? 0) * BAMP;
    const R = poly.map((p) => [p[0] * ca + p[1] * sa, -p[0] * sa + p[1] * ca]);
    let v0 = 1e9, v1 = -1e9; for (const p of R) { v0 = Math.min(v0, p[1]); v1 = Math.max(v1, p[1]); }
    const rows = [];
    for (let v = v0 + sp * 0.5; v < v1; v += sp) {
      let u0 = 1e9, u1 = -1e9;
      for (let i = 0; i < R.length; i++) {
        const A = R[i], B = R[(i + 1) % R.length];
        if ((A[1] - v) * (B[1] - v) <= 0 && A[1] !== B[1]) { const u = A[0] + (B[0] - A[0]) * (v - A[1]) / (B[1] - A[1]); u0 = Math.min(u0, u); u1 = Math.max(u1, u); }
      }
      if (u1 > u0) rows.push([u0, u1, v]);
    }
    const nr = rows.length * part, x = HS.x; x.strokeStyle = o.col; x.lineWidth = sp * (o.wf ?? 0.8); x.lineCap = 'round';
    const back = (u, v) => [u * ca - v * sa, u * sa + v * ca];
    for (let i = 0; i < nr; i++) {
      const r = rows[i], h1 = hash(seed + i * 1.37), h2 = hash(seed + i * 2.71 + 5), h3 = hash(seed + i * 0.93 + 9);
      const jb = bo ? (hash(seed + i * 0.61 + BS * 0.77) - 0.5) * 2 * bo : 0;
      let ua = r[0] - ov * (0.3 + h1) + jb * 2, ub = r[1] + ov * (0.3 + h2) - jb * 2;
      const fr = Math.min(1, nr - i); if (i % 2) ua = ub - (ub - ua) * fr; else ub = ua + (ub - ua) * fr;
      const v = r[2] + jb, p0 = back(ua, v + (i % 2 ? sp * 0.3 : 0)), p1 = back(ub, v + (i % 2 ? 0 : sp * 0.3));
      x.globalAlpha = (o.alpha ?? 0.92) * (0.74 + 0.26 * h3);
      x.beginPath(); x.moveTo(p0[0], p0[1]); x.lineTo(p1[0], p1[1]); x.stroke();
    }
    x.globalAlpha = 1;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of poly) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const pad = ov + sp * 2, bx = Math.max(0, Math.floor(x0 - pad)), by = Math.max(0, Math.floor(y0 - pad)), bw = Math.min(W, Math.ceil(x1 + pad)) - bx, bh = Math.min(H, Math.ceil(y1 + pad)) - by;
    if (bw > 0 && bh > 0) {
      if (o.streak !== false) {
        x.save(); x.globalCompositeOperation = 'destination-out';
        SPAT.setTransform(new DOMMatrix().translateSelf(hash(seed * 1.3) * 256, hash(seed * 2.9) * 256).rotateSelf(a * 180 / Math.PI));
        x.fillStyle = SPAT; x.fillRect(bx, by, bw, bh); x.restore();
      }
      L.x.drawImage(HS.c, bx, by, bw, bh, bx, by, bw, bh); x.clearRect(bx, by, bw, bh);
    }
    touch(L, x0 - pad, y0 - pad, x1 + pad, y1 + pad);
  }
  function colour(L, poly, col, o = {}) {
    hatch(L, poly, { col, ...o });
    if (o.cross !== false) hatch(L, poly, { col, ...o, ang: (o.ang ?? -0.42) + 1.15, sp: (o.sp ?? 10) * 1.7, alpha: 0.35, seed: (o.seed ?? 3) + 40 });
  }
  const circ = (cx, cy, r, n = 30, ry) => { const P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * (ry ?? r)]); } return P; };
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  // the red loop a child draws round a word (1.15 turns, never closes neatly)
  function loop(L, cx, cy, rx, ry, part, seed) {
    const P = []; for (let i = 0; i <= 44; i++) { const u = i / 44, a = -2.5 + u * TAU * 1.12, k = 1 + 0.06 * Math.sin(u * 9 + seed) + u * 0.05; P.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    cline(L, P, { col: C.red, w: 7, part, seed });
  }

  // ---------------- hand-printed glyphs ----------------
  const GL = new Map();
  function glyphs(x, str, font) {
    const k = font + '|' + str; let G = GL.get(k); if (G) return G;
    x.font = font; const xs = [], ws = [];
    for (let i = 0; i < str.length; i++) { xs.push(x.measureText(str.slice(0, i)).width); ws.push(x.measureText(str[i]).width); }
    G = { xs, ws, total: x.measureText(str).width }; GL.set(k, G); return G;
  }
  // n = glyphs written (fractional: the newest glyph is revealed left to right). mode: fill | outline | mask
  function ctext(L, str, x, y, o) {
    const g = L.x, size = o.size, font = M.font(size, o.fam || PH, o.wt || 400), G = glyphs(g, str, font);
    const x0 = o.align === 'left' ? x : x - G.total / 2, n = o.n ?? str.length, seed = o.seed ?? 1, bo = (o.boil ?? 1) * BAMP;
    if (n <= 0) return { x0, w: G.total };
    g.font = font; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    for (let i = 0; i < str.length && i < n; i++) {
      const ch = str[i]; if (ch === ' ') continue;
      const rot = (hash(seed + i * 7.13) - 0.5) * 0.07 + (hash(seed + i * 3.7 + BS * 1.91) - 0.5) * 0.016 * bo;
      const dx = (hash(seed + i * 5.3 + BS * 0.37) - 0.5) * 1.2 * bo, dy = (hash(seed + i * 9.1) - 0.5) * size * 0.035 + (hash(seed + i * 2.2 + BS * 0.53) - 0.5) * 1.2 * bo;
      const cw = G.ws[i], gx = x0 + G.xs[i];
      g.save();
      if (i + 1 > n) { g.beginPath(); g.rect(gx - 8, y - size * 1.2, (cw + 16) * (n - i), size * 1.6); g.clip(); }
      g.translate(gx + cw / 2, y); g.rotate(rot);
      if (o.mode === 'outline') { g.strokeStyle = o.col; g.lineWidth = o.sw || 8; g.strokeText(ch, -cw / 2 + dx, dy); }
      else if (o.mode === 'mask') { g.fillStyle = '#000'; g.fillText(ch, -cw / 2 + dx, dy); g.strokeStyle = '#000'; g.lineWidth = o.sw || 12; g.strokeText(ch, -cw / 2 + dx, dy); }
      else { g.fillStyle = o.col; g.fillText(ch, -cw / 2 + dx, dy); if (o.sw) { g.strokeStyle = o.col; g.lineWidth = o.sw; g.strokeText(ch, -cw / 2 + dx, dy); } }
      g.restore();
    }
    touch(L, x0 - 30, y - size * 1.05, x0 + G.total + 30, y + size * 0.4);
    return { x0, w: G.total, G };
  }
  // letters written one after another: count of glyphs visible at t
  const written = (t, t0, str, cps = 22) => (t < t0 ? 0 : Math.min(str.length, (t - t0) * cps));
  // outlined letters coloured in with zig-zag hatching masked to the (dilated) glyphs
  const MK = layer();
  function colourText(str, x, y, o, col, part) {
    if (part <= 0) return;
    const r = ctext(MK, str, x, y, { ...o, mode: 'mask', sw: o.size * 0.06 });
    const d = MK.d; if (!d) return; MK.d = null;
    const a = Math.max(0, Math.floor(d[0])), b = Math.max(0, Math.floor(d[1])), w = Math.min(W, Math.ceil(d[2])) - a, h = Math.min(H, Math.ceil(d[3])) - b;
    if (w <= 0 || h <= 0) return;
    hatch(SC, rect(a, b, w, h), { col, sp: Math.max(8, o.size * 0.06), part, seed: o.seed + 17, ov: 0, ang: -0.6, alpha: 1, boil: 0.6 });
    SC.d = null;
    SC.x.save(); SC.x.globalCompositeOperation = 'destination-in'; SC.x.drawImage(MK.c, a, b, w, h, a, b, w, h); SC.x.restore();
    LL.x.drawImage(SC.c, a, b, w, h, a, b, w, h); touch(LL, a, b, a + w, b + h);
    SC.x.clearRect(a, b, w, h); MK.x.clearRect(a, b, w, h);
    return r;
  }

  // ---------------- drawings (child logic) ----------------
  function house(h) {
    const { x, b, w, ht, gh, sd } = h, top = b - ht, ax = x + w / 2, k = 0.35;
    return {
      wall: [[x, b], [x + w, b], [x + w, top], [x, top]],
      gable: [[x, top], [ax, top - gh], [x + w, top]],
      side: [[x + w, b], [x + w + sd, b - sd * k], [x + w + sd, top - sd * k], [x + w, top]],
      roof: [[ax, top - gh], [ax + sd, top - gh - sd * k], [x + w + sd + 12, top - sd * k + 4], [x + w + 12, top + 4]],
      win: rect(x + w * 0.16, top + ht * 0.2, w * 0.3, w * 0.3),
      door: rect(x + w * 0.58, b - ht * 0.55, w * 0.26, ht * 0.55),
    };
  }
  function drawHouseLines(L, h, seed, part = 1) {
    const s = house(h);
    cline(L, s.wall, { closed: true, w: 6.5, seed, boil: 0.6, part });
    cline(L, [...s.gable], { w: 6.5, seed: seed + 1, boil: 0.6, part });
    cline(L, s.side.slice(0, 3).concat([s.side[3]]), { w: 6, seed: seed + 2, boil: 0.6, part });
    cline(L, s.roof, { w: 6.5, seed: seed + 3, boil: 0.6, part });
    cline(L, s.win, { closed: true, w: 4.5, seed: seed + 4, boil: 0.6, part });
    const wi = s.win; cline(L, [[(wi[0][0] + wi[1][0]) / 2, wi[0][1]], [(wi[0][0] + wi[1][0]) / 2, wi[2][1]]], { w: 3.5, seed: seed + 5, boil: 0.6, part });
    cline(L, [[wi[0][0], (wi[0][1] + wi[2][1]) / 2], [wi[1][0], (wi[0][1] + wi[2][1]) / 2]], { w: 3.5, seed: seed + 6, boil: 0.6, part });
    cline(L, s.door.slice(0, 4).concat([s.door[0]]).slice(1), { w: 5, seed: seed + 7, boil: 0.6, part });
  }
  function colourHouse(L, h, seed) {
    const s = house(h);
    colour(L, s.wall, h.wall, { seed, sp: 9 }); colour(L, s.side, shade(h.wall, 0.82), { seed: seed + 1, sp: 9, ang: 0.9 });
    colour(L, s.gable, h.wall, { seed: seed + 2, sp: 9 }); colour(L, s.roof, h.roof, { seed: seed + 3, sp: 9, ang: 0.3 });
    colour(L, s.win, h.lit || C.sky, { seed: seed + 4, sp: 8 }); colour(L, s.door, C.brown, { seed: seed + 5, sp: 8, ang: 1.2 });
  }
  const HOUSES = [
    { x: 150, b: 990, w: 210, ht: 150, gh: 92, sd: 68, wall: C.lemon, roof: C.orange },
    { x: 1400, b: 985, w: 170, ht: 128, gh: 78, sd: 54, wall: C.sky, roof: C.brown, lit: C.lemon },
    { x: 1640, b: 1000, w: 120, ht: 104, gh: 62, sd: 42, wall: C.pink, roof: C.orange },
  ];
  const NIGHTHOUSE = { x: 150, b: 1000, w: 230, ht: 160, gh: 100, sd: 80, wall: C.lemon, roof: C.orange, lit: C.lemon };
  const hillA = (x) => 868 + 34 * Math.sin(x / 290 + 1) + 14 * Math.sin(x / 97);
  const hillB = (x) => 950 + 26 * Math.sin(x / 210 + 2.5) + 8 * Math.sin(x / 61);
  const hillPts = (f, dy = 0) => { const P = []; for (let x = -20; x <= W + 20; x += 40) P.push([x, f(x) + dy]); return P; };
  const hillPoly = (f, dy = 0) => hillPts(f, dy).concat([[W + 20, H + 10], [-20, H + 10]]);
  function bake(fn, hole) { const c = mk(W, H); const L = { c, x: c.getContext('2d'), d: null }; L.x.lineCap = 'round'; BS = 0; BAMP = 0; fn(L); const x = L.x; x.globalCompositeOperation = 'destination-out'; x.drawImage(hole, 0, 0); x.globalCompositeOperation = 'source-over'; return c; }
  // big areas are coloured in long rows, so split them into bands (each band its own pass pressure)
  function colourBand(L, f, col, seed, dy = 0) {
    for (let k = 0; k < 6; k++) {
      const x0 = -20 + k * 330, x1 = x0 + 360, P = [];
      for (let x = x0; x <= x1; x += 30) P.push([x, f(x) + dy]);
      colour(L, P.concat([[x1, H + 10], [x0, H + 10]]), col, { seed: seed + k * 7, sp: 11, ang: -0.35 + (k % 2) * 0.12 });
    }
  }
  const HILLS = bake((L) => { colourBand(L, hillA, C.leaf, 10); colourBand(L, hillB, C.grass, 30); }, HOLE_L);
  const TOWN = bake((L) => HOUSES.forEach((h, i) => colourHouse(L, h, 100 + i * 20)), HOLE_L);
  const NIGHT = bake((L) => colourHouse(L, NIGHTHOUSE, 300), HOLE_H);
  const GROUND = bake((L) => colourBand(L, hillB, C.grass, 50, -10), HOLE_L);
  const TREEPOS = [[230, 940, 80], [430, 975, 56], [1560, 960, 70]];
  const TREES = bake((L) => TREEPOS.forEach(([x, b, r], i) => {
    colour(L, [[x - 14, b], [x - 10, b - r * 1.2], [x + 10, b - r * 1.2], [x + 14, b]], C.brown, { seed: 450 + i, sp: 7, ang: 1.3 });
    colour(L, circ(x, b - r * 1.9, r, 30, r * 0.9), i % 2 ? C.leaf : C.grass, { seed: 460 + i, sp: 10 });
    [[-0.3, -0.2], [0.35, 0.1], [0, 0.4]].forEach(([dx, dy], k) => hatch(L, circ(x + dx * r, b - r * 1.9 + dy * r, 8, 10), { col: C.red === C.red ? C.orange : C.red, sp: 4, seed: 470 + i * 3 + k, ov: 2 }));
  }), HOLE_L);
  const DUSK = bake((L) => {
    // the outro sun, rising: lemon disc with an orange rim, coloured round and round
    const P = circ(CX, 1130, 330, 60);
    colour(L, P, C.lemon, { seed: 400, sp: 12, ang: -0.2 });
  }, HOLE_L);
  const SUNFILL = bake((L) => { colour(L, circ(1735, 200, 66, 36), C.lemon, { seed: 500, sp: 9 }); }, HOLE_L);
  // bridge page: a rainbow on two clouds (top left), a road that climbs to a house on the far hill
  const BHOUSE = { x: 1590, b: 905, w: 150, ht: 112, gh: 70, sd: 44, wall: C.lemon, roof: C.orange, lit: C.sky };
  const BTREES = [[470, 960, 46], [1395, 905, 40]];
  const RB = { x: 262, y: 284, r: [146, 126, 106, 86], col: [C.orange, C.lemon, C.leaf, C.sky] };
  const BCLOUDS = [[RB.x - 116, RB.y + 4, 62, 28], [RB.x + 116, RB.y + 4, 62, 28]];
  const arcPts = (cx, cy, r) => { const P = []; for (let i = 0; i <= 40; i++) { const a = Math.PI + i / 40 * Math.PI; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return P; };
  const cloudPoly = (x, y, rx, ry) => { const P = []; for (let i = 0; i < 36; i++) { const u = i / 36 * TAU, top = Math.sin(u) < 0; P.push([x + Math.cos(u) * rx, y + Math.sin(u) * (top ? ry * (1 + 0.45 * Math.abs(Math.sin(u * 2.5))) : ry * 0.6)]); } return P; };
  const BRIDGE = bake((L) => {
    RB.r.forEach((r, i) => cline(L, arcPts(RB.x, RB.y, r), { w: 21, col: RB.col[i], seed: 560 + i, boil: 0 }));
    BCLOUDS.forEach(([x, y, rx, ry], i) => hatch(L, cloudPoly(x, y, rx, ry), { col: C.sky, sp: 8, seed: 570 + i, alpha: 0.45 }));
    colourHouse(L, BHOUSE, 580);
    BTREES.forEach(([x, b, r], i) => {
      colour(L, [[x - 12, b], [x - 9, b - r * 1.2], [x + 9, b - r * 1.2], [x + 12, b]], C.brown, { seed: 590 + i, sp: 7, ang: 1.3 });
      colour(L, circ(x, b - r * 1.9, r, 30, r * 0.9), i % 2 ? C.grass : C.leaf, { seed: 595 + i, sp: 9 });
    });
  }, HOLE_L);
  function bridgeOcc() { const s = house(BHOUSE); return [s.wall, s.side, s.gable, s.roof].concat(BTREES.flatMap(([x, b, r]) => [rect(x - 14, b - r * 1.3, 28, r * 1.3), circ(x, b - r * 1.9, r * 1.06, 24, r * 0.96)])); }
  const MOONFILL = bake((L) => {
    colour(L, circ(MOON.x, MOON.y, MOON.r, 40), C.lemon, { seed: 520, sp: 9, ang: -1.1 });
    [[-40, -36, 15], [32, 30, 12], [-12, 46, 9], [48, -20, 8]].forEach(([dx, dy, r], i) => colour(L, circ(MOON.x + dx, MOON.y + dy, r, 16), C.orange, { seed: 530 + i, sp: 5, cross: false }));
  }, HOLE_L);

  // faces on things: substitution poses on downbeats (no in-betweens)
  function face(L, cx, cy, r, pose, seed, cream) {
    const ex = r * 0.34, ey = -r * 0.12, er = Math.max(4, r * 0.07);
    for (const s of [-1, 1]) {
      const x = cx + s * ex, y = cy + ey;
      if (pose === 1) { cline(L, [[x - er * 1.6, y], [x, y + er * 1.1], [x + er * 1.6, y]], { w: 4.5, seed: seed + s }); }
      else if (pose === 2) { cline(L, [[x - er * 1.8, y - er * 0.3], [x + er * 1.8, y - er * 0.3]], { w: 4.5, seed: seed + s + 3 }); hatch(L, circ(x, y + er * 0.4, er * 0.8, 10), { col: C.ink, sp: 3.5, seed: seed + 9, ov: 1 }); }
      else { hatch(L, circ(x, y, er, 12), { col: C.ink, sp: 3.5, seed: seed + s * 5, ov: 1 }); L.x.fillStyle = C.cream; L.x.beginPath(); L.x.arc(x - er * 0.35, y - er * 0.35, er * 0.32, 0, TAU); L.x.fill(); }
    }
    for (const s of [-1, 1]) hatch(L, circ(cx + s * r * 0.5, cy + r * 0.22, r * 0.14, 12), { col: C.pink, sp: 4, seed: seed + 20 + s, ov: 2, boil: 1 });
    const sm = []; for (let i = 0; i <= 10; i++) { const a = 0.35 + i / 10 * (Math.PI - 0.7); sm.push([cx + Math.cos(a) * r * 0.3, cy + r * 0.12 + Math.sin(a) * r * 0.22]); }
    cline(L, sm, { w: 4.5, seed: seed + 30 });
  }
  function poseAt(t) { return Math.max(0, M.lastOf(M.A.downbeats, t)) % 3; }

  // doodles that draw themselves, one per lyric line
  function doodle(L, kind, x, y, part, seed) {
    if (part <= 0) return;
    if (kind === 'cloud') {
      const P = []; for (let i = 0; i <= 40; i++) { const u = i / 40 * TAU, top = Math.sin(u) < 0; P.push([x + Math.cos(u) * 90, y - 6 + Math.sin(u) * (top ? 42 + 14 * Math.abs(Math.sin(u * 2.5)) : 24)]); }
      hatch(L, P, { col: C.sky, sp: 9, seed, part: M.map(part, 0.5, 1), alpha: 0.6 });
      cline(L, P, { w: 5, seed, part: Math.min(1, part * 1.6), boil: 0.8 });
    } else if (kind === 'birds') {
      [[0, 0, 1], [70, 26, 0.8], [-60, 34, 0.7]].forEach(([dx, dy, s], i) => {
        const bx = x + dx, by = y + dy;
        cline(L, [[bx - 24 * s, by - 8 * s], [bx - 10 * s, by - 12 * s], [bx, by], [bx + 10 * s, by - 12 * s], [bx + 24 * s, by - 8 * s]], { w: 4.5, seed: seed + i, part: M.map(part, i * 0.2, i * 0.2 + 0.6) });
      });
    } else if (kind === 'flower') {
      const pts = []; for (let i = 0; i <= 12; i++) pts.push([x + Math.sin(i / 12 * 3) * 8, y + 70 - i * 6]);
      cline(L, pts, { col: C.grass, w: 5, seed, part: Math.min(1, part * 2) });
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; hatch(L, circ(x + Math.cos(a) * 15, y - 4 + Math.sin(a) * 15, 10, 12), { col: k % 2 ? C.pink : C.red === '' ? C.pink : C.orange, sp: 4, seed: seed + k, part: M.map(part, 0.4 + k * 0.08, 0.6 + k * 0.08), ov: 2 }); }
      hatch(L, circ(x, y - 4, 8, 12), { col: C.lemon, sp: 4, seed: seed + 9, part: M.map(part, 0.8, 1), ov: 2 });
    } else if (kind === 'kite') {
      const K = [[x, y - 52], [x + 34, y - 6], [x, y + 46], [x - 34, y - 6]];
      hatch(L, K, { col: seed % 2 ? C.orange : C.sky, sp: 7, seed, part: M.map(part, 0.45, 1) });
      cline(L, K, { closed: true, w: 5, seed, part: Math.min(1, part * 2) });
      const tail = []; for (let i = 0; i <= 10; i++) tail.push([x - i * 9, y + 46 + i * 4 + Math.sin(i * 1.3) * 8]);
      cline(L, tail, { w: 3.5, seed: seed + 2, part: M.map(part, 0.4, 1) });
    } else if (kind === 'plane') {
      const P = [[x - 70, y + 6], [x + 70, y - 24], [x - 30, y + 30], [x - 70, y + 6], [x - 22, y + 12], [x - 30, y + 30]];
      hatch(L, [[x - 70, y + 6], [x + 70, y - 24], [x - 30, y + 30]], { col: C.cream, sp: 6, seed, part: M.map(part, 0.5, 1) });
      cline(L, P, { w: 4.5, seed, part });
      const tr = []; for (let i = 0; i <= 14; i++) tr.push([x - 80 - i * 12, y + 10 + Math.sin(i * 0.8) * 10]);
      cline(L, tr, { w: 2.5, seed: seed + 4, part: M.map(part, 0.3, 1), col: C.sky });
    } else if (kind === 'star') {
      const P = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 14 : 34; P.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
      hatch(L, P, { col: C.lemon, sp: 6, seed, part: M.map(part, 0.5, 1) });
      cline(L, P, { w: 4.5, seed, part });
    }
  }
  const SLOTS = [[250, 172, 'cloud'], [1300, 160, 'birds'], [620, 155, 'birds'], [800, 935, 'flower'], [1010, 172, 'cloud'], [1100, 925, 'flower'], [1500, 172, 'cloud'], [620, 950, 'flower']];
  const SLOTS2 = [[260, 165, 'kite'], [1350, 160, 'plane'], [760, 160, 'star'], [1080, 165, 'kite'], [520, 165, 'plane'], [1560, 165, 'star'], [860, 935, 'flower'], [1150, 940, 'flower']];

  // ---------------- pages (backgrounds by section) ----------------
  const FIRSTCHORUS = (MAIN.find((c) => c.type === 'lyric' && c.section === 'chorus') || {}).t0;
  function kindOf(cue) {
    if (!cue) return 'title';
    if (cue.type !== 'lyric') return cue.type;
    let s = cue.section || 'verse';
    if (s === 'chorus') return MAIN.filter((c) => c.type === 'lyric' && c.section === 'chorus').indexOf(cue) % 2 ? 'chorus2' : 'chorus1';
    if (!/^(pre|bridge|outro|call)$/.test(s)) s = 'verse';
    // verses before the first chorus get the first doodle set, later ones the second (no chorus: second half of the film)
    if (s === 'verse') return cue.t0 >= (FIRSTCHORUS ?? TL.duration / 2) ? 'verse2' : 'verse1';
    return s;
  }
  const isNight = (cue) => /chorus/.test(kindOf(cue));
  function sun(g, t, x = 1735, y = 200) {
    const r = 66;
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + 0.2, b = M.beatIndex(t) % 2 ? 0.16 : 0; cline(LH, [[x + Math.cos(a + b) * (r + 14), y + Math.sin(a + b) * (r + 14)], [x + Math.cos(a + b) * (r + 32), y + Math.sin(a + b) * (r + 32)]], { w: 5, col: C.orange, seed: 70 + k, boil: 0.6 }); }
    face(LH, x, y, r, poseAt(t), 80);
    flush(g);
  }
  function hillLines(L, dy = 0) {
    cline(L, hillPts(hillA, dy), { w: 5, seed: 11, boil: 0.6, col: C.ink });
    cline(L, hillPts(hillB, dy), { w: 5, seed: 12, boil: 0.6, col: C.ink });
  }
  // static colouring of each page is composited once (lazily, deterministic) so a frame costs one blit
  const STATIC = new Map();
  function occluders(dy, town, trees) {
    const out = [];
    if (town) HOUSES.forEach((h) => { const s = house({ ...h, b: h.b + dy }); out.push(s.wall, s.side, s.gable, s.roof); });
    if (trees) TREEPOS.forEach(([x, b, r]) => { out.push(rect(x - 16, b - r * 1.3, 32, r * 1.3)); out.push(circ(x, b - r * 1.9, r * 1.06, 24, r * 0.96)); });
    return out;
  }
  function polyPath(g, list) { for (const P of list) { P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); } }
  function staticPage(key) {
    let cv = STATIC.get(key); if (cv) return cv;
    cv = mk(W, H); const g = cv.getContext('2d');
    g.drawImage(PAPER, 0, 0);
    const [kind, a, b, c2] = key.split(':');
    if (kind === 'night') {
      g.save(); if (a === '1') { g.translate(W, 0); g.scale(-1, 1); }
      g.drawImage(GROUND, 0, 0);
      g.globalCompositeOperation = 'multiply'; g.drawImage(WASH, 0, 0); g.globalCompositeOperation = 'source-over';
      g.drawImage(NIGHT, 0, 0); g.drawImage(MOONFILL, 0, 0);
      g.restore();
    } else if (kind === 'bridge') {
      g.drawImage(HILLS, 0, 0);
      g.save(); g.beginPath(); polyPath(g, bridgeOcc()); g.clip(); g.drawImage(PAPER, 0, 0); g.restore();
      g.drawImage(BRIDGE, 0, 0);
    } else if (kind === 'day') {
      const dy = +a, town = b === '1', trees = c2 === '1';
      g.drawImage(HILLS, 0, dy);
      // knock-out: houses and trees keep the paper white behind them (drawn first, coloured around)
      g.save(); g.beginPath(); polyPath(g, occluders(dy, town, trees)); g.clip(); g.drawImage(PAPER, 0, 0); g.restore();
      if (town) g.drawImage(TOWN, 0, dy);
      if (trees) g.drawImage(TREES, 0, 0);
      if (town || trees) g.drawImage(SUNFILL, 1600, 60, 270, 280, 1600, 60, 270, 280);
    }
    STATIC.set(key, cv); return cv;
  }
  // background line work boils through three key drawings (cached with the page's colouring)
  const FRAMED = new Map();
  function framed(key, fn) {
    const v = BS % 3, k2 = key + '|' + v; let cv = FRAMED.get(k2);
    if (!cv) {
      cv = mk(W, H); const x = cv.getContext('2d'); x.drawImage(staticPage(key), 0, 0);
      const bs = BS, ba = BAMP; BS = v * 7 + 1; BAMP = 0.8; fn(x); BS = bs; BAMP = ba;
      FRAMED.set(k2, cv);
    }
    return cv;
  }
  function page(g, cue, t) {
    boilAt(t);
    const k = kindOf(cue), lt = cue ? t - cue.t0 : t;
    if (k === 'chorus1' || k === 'chorus2') {
      const flip = k === 'chorus2';
      g.drawImage(framed('night:' + (flip ? 1 : 0), (x) => {
        cline(LH, circ(fx0(MOON.x, flip), MOON.y, MOON.r, 44), { closed: true, w: 6, seed: 91, boil: 0.6 });
        if (!flip) drawHouseLines(LH, NIGHTHOUSE, 140);
        else { LH.x.save(); LH.x.translate(W, 0); LH.x.scale(-1, 1); drawHouseLines(LH, NIGHTHOUSE, 140); LH.x.restore(); touch(LH, W - 520, 700, W, H); }
        flush(x);
      }), 0, 0);
      const fx = (x) => (flip ? W - x : x);
      const mx = fx(MOON.x), ph = poseAt(t);
      face(LH, mx + (flip ? 14 : -14), MOON.y + 4, MOON.r * 0.82, ph, 92);
      const hh = { ...NIGHTHOUSE, x: flip ? W - NIGHTHOUSE.x - NIGHTHOUSE.w - NIGHTHOUSE.sd : NIGHTHOUSE.x };
      // the mirrored house is re-drawn (line) at its mirrored place; its baked colour is mirrored with the page
      flush(g);
      // one white-crayon shooting star drawn across the sky for each sung line
      if (cue && cue.lines) {
        const li = M.lineAt(cue, t), l = cue.lines[li];
        if (t >= l.t0 - 0.1) {
          const sx0 = fx(330 + hash(li * 7.7 + cue.t0) * 1000), sy0 = 118 + hash(li * 3.1) * 40, dir = flip ? -1 : 1, P = [];
          for (let i = 0; i <= 16; i++) P.push([sx0 + dir * i * 18, sy0 + i * 2.2 + Math.sin(i / 16 * Math.PI) * -10]);
          const q = M.map(t, l.t0 - 0.1, l.t0 + 0.35);
          cline(LH, P, { w: 4, col: C.cream, seed: 60 + li, part: q });
          if (q >= 1) { const e = P[16]; starPath(LH.x, e[0], e[1], 16, -Math.PI / 2); LH.x.fillStyle = C.lemon; LH.x.fill(); touch(LH, e[0] - 20, e[1] - 20, e[0] + 20, e[1] + 20); }
        }
      }
      // twinkles: on each beat three white-wax stars flare, at 24 fps
      const bi = Math.max(0, M.beatIndex(t)), pb = c0beat(t);
      for (let j = 0; j < 3; j++) {
        const s = STARS[Math.floor(hash(bi * 3.7 + j * 11.3) * STARS.length)]; if (!s || s.s < 5) continue;
        const sx = fx(s.x), r = s.s * (1.4 + 1.6 * pb);
        cline(LH, [[sx - r, s.y], [sx + r, s.y]], { w: 3.5, col: C.cream, seed: j + bi });
        cline(LH, [[sx, s.y - r], [sx, s.y + r]], { w: 3.5, col: C.cream, seed: j + bi + 5 });
      }
      flush(g);
      return;
    }
    if (k === 'pre') {
      g.drawImage(framed('day:60:0:0', (x) => { hillLines(LH, 60); flush(x); }), 0, 0);
      // block towers built one block per two beats, alternating sides
      // toy blocks drawn as a child draws a cube: wonky front, a top and a side face, a shape on the front
      const j0 = Math.max(0, M.lastOf(M.A.beats, cue.t0)), cols = [C.orange, C.sky, C.lemon, C.leaf, C.pink];
      for (let n = 0; n < 12; n++) {
        const tb = M.beat(j0 + 1 + n * 2) - 0.05; if (t < tb) break;
        const side = n % 2, lev = Math.floor(n / 2), bw = 118 + hash(n * 1.7) * 20, bh = 80, d = 22;
        const cx = (side ? 1668 : 236) + (hash(n * 2.3) - 0.5) * 18 + (side ? -1 : 1) * lev * 3;
        const drop = (1 - M.e(t, tb, tb + 0.2, M.ease.outBack)) * 40;
        const y1 = 1000 - lev * (bh + d * 0.55 + 3) - (side ? 0 : 5) - drop, y0 = y1 - bh, x0 = cx - bw / 2, x1 = cx + bw / 2;
        const j = (k) => (hash(n * 9.1 + k * 3.3) - 0.5) * 9, dk = d * 0.55;
        const F = [[x0 + j(1), y0 + j(2)], [x1 + j(3), y0 + j(4)], [x1 + j(5), y1], [x0 + j(7), y1]];
        const Tp = [F[0], [F[0][0] + d, F[0][1] - dk], [F[1][0] + d, F[1][1] - dk], F[1]];
        const S = [F[1], Tp[2], [F[2][0] + d, F[2][1] - dk], F[2]];
        const col = cols[n % 5], fp = M.map(t, tb + 0.05, tb + 0.3), q = M.map(t, tb, tb + 0.2);
        colour(LL, F, col, { sp: 9, seed: 600 + n, part: fp, ang: -0.5 + hash(n) * 0.3 });
        hatch(LL, Tp, { col: shade(col, 1.12), sp: 6, seed: 650 + n, part: fp, ang: 0.1 });
        hatch(LL, S, { col: shade(col, 0.74), sp: 7, seed: 670 + n, part: fp, ang: 1.25 });
        cline(LH, F, { closed: true, w: 5.5, seed: 620 + n, part: q, wob: 1.6 });
        cline(LH, [F[0], Tp[1], Tp[2], S[2], F[2]], { w: 5, seed: 690 + n, part: q, wob: 1.6 });
        cline(LH, [F[1], Tp[2]], { w: 4.5, seed: 700 + n, part: q });
        if (q >= 1) {
          const mx = cx + j(9) * 0.5, my = (y0 + y1) / 2, k = n % 4, dc = cols[(n + 2) % 5];
          let P;
          if (k === 0) P = circ(mx, my, 22, 20);
          else if (k === 1) P = [[mx, my - 24], [mx + 25, my + 20], [mx - 25, my + 20]];
          else if (k === 2) { P = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 11 : 26; P.push([mx + Math.cos(a) * rr, my + Math.sin(a) * rr]); } }
          else P = rect(mx - 20, my - 20, 40, 40);
          hatch(LL, k === 2 ? circ(mx, my, 15, 12) : P, { col: dc, sp: 5, seed: 710 + n, ov: 2, part: M.map(t, tb + 0.25, tb + 0.45) });
          cline(LH, P, { closed: true, w: 4, seed: 730 + n });
        }
      }
      flush(g);
      return;
    }
    if (k === 'outro') {
      const rise = M.e(lt, 0, 2.6, M.ease.outQuint), oy = (1 - rise) * 260;
      g.drawImage(PAPER, 0, 0);
      g.drawImage(DUSK, 0, 700, W, H - 700 - oy, 0, 700 + oy, W, H - 700 - oy);
      cline(LH, circ(CX, 1130 + oy, 330, 80), { closed: true, w: 7, seed: 700, boil: 0.6 });
      const j0 = Math.max(0, M.lastOf(M.A.beats, cue.t0));
      for (let n = 0; n < 13; n++) {
        const tb = M.beat(j0 + 2 + n) - 0.05; if (t < tb) break;
        const a = Math.PI + (n + 0.5) / 13 * Math.PI, r0 = 352, r1 = 352 + 52 + (n % 2) * 16;
        cline(LH, [[CX + Math.cos(a) * r0, 1130 + oy + Math.sin(a) * r0], [CX + Math.cos(a) * r1, 1130 + oy + Math.sin(a) * r1]], { w: 7, col: C.orange, seed: 710 + n, part: M.map(t, tb, tb + 0.12) });
      }
      face(LH, CX, 920 + oy, 150, poseAt(t), 720);
      flush(g);
      g.drawImage(GROUND, 0, 860, W, H - 900, 0, 900, W, H - 900); cline(LH, hillPts(hillB, 30), { w: 6, seed: 12, boil: 0.6, col: shade(C.grass, 0.55) }); flush(g);
      return;
    }
    if (k === 'bridge') {
      g.drawImage(framed('bridge', (x) => {
        hillLines(LH, 0);
        x.save(); x.beginPath(); x.rect(0, 0, W, H); polyPath(x, bridgeOcc()); x.clip('evenodd'); flush(x); x.restore();
        drawHouseLines(LH, BHOUSE, 590);
        BTREES.forEach(([tx, b, r], i) => { cline(LH, [[tx - 12, b], [tx - 9, b - r * 1.2], [tx + 9, b - r * 1.2], [tx + 12, b]], { w: 5.5, seed: 600 + i, boil: 0.6 }); const P = []; for (let a = 0; a <= 26; a++) { const u = a / 26 * TAU; P.push([tx + Math.cos(u) * r * (1 + 0.08 * Math.sin(u * 7)), b - r * 1.9 + Math.sin(u) * r * 0.9 * (1 + 0.08 * Math.sin(u * 7))]); } cline(LH, P, { closed: true, w: 5.5, seed: 610 + i, boil: 0.6 }); });
        BCLOUDS.forEach(([cx, cy, rx, ry], i) => cline(LH, cloudPoly(cx, cy, rx, ry), { closed: true, w: 5, seed: 620 + i, boil: 0.6 }));
        flush(x);
      }), 0, 0);
      if (!cue) return;
      // the road draws itself toward the house; a flag is planted at each new line; a child walks it
      const road = []; for (let x = 120; x <= 1665; x += 30) road.push([x, 1010 - (x - 120) / 1680 * 110 + 22 * Math.sin(x / 190)]);
      const part = M.map(t, cue.t0, cue.t1 - 1.2);
      const up = road.map((p) => [p[0], p[1] - 22]), dn = road.map((p) => [p[0], p[1] + 22]);
      const nP = Math.max(2, Math.floor(road.length * part));
      for (let i = 0; i < nP - 1; i += 3) {
        const j = Math.min(nP - 1, i + 3);
        hatch(LL, [up[i], up[j], dn[j], dn[i]], { col: C.brown, sp: 8, seed: 900 + i, ov: 3, alpha: 0.75 });
      }
      cline(LH, up, { w: 6, seed: 910, part }); cline(LH, dn, { w: 6, seed: 911, part });
      for (let i = 1; i < nP - 1; i += 2) cline(LH, [road[i], road[i + 1]], { w: 4, col: C.cream, seed: 920 + i });
      cue.lines.forEach((l, i) => {
        if (t < l.t0) return;
        const u = M.map(l.t0, cue.t0, cue.t1 - 1.2), p = road[Math.min(road.length - 1, Math.floor(road.length * u))], q = M.map(t, l.t0, l.t0 + 0.35);
        if (p[0] > 1560) return;
        cline(LH, [[p[0], p[1] - 20], [p[0], p[1] - 96]], { w: 5, seed: 930 + i, part: q });
        const F = [[p[0], p[1] - 96], [p[0] + 46, p[1] - 84], [p[0], p[1] - 72]];
        hatch(LL, F, { col: i % 2 ? C.lemon : C.sky, sp: 6, seed: 940 + i, part: M.map(t, l.t0 + 0.2, l.t0 + 0.45) });
        cline(LH, F, { w: 4.5, seed: 950 + i, part: M.map(t, l.t0 + 0.15, l.t0 + 0.4) });
      });
      // the walker: a stick child in a sky-blue dress, legs swap on every beat (substitution, no in-betweens)
      const wi = clamp(part * 0.97) * (road.length - 1), w0 = Math.floor(wi), wf = wi - w0, ra = road[w0], rb = road[Math.min(road.length - 1, w0 + 1)];
      const px = ra[0] + (rb[0] - ra[0]) * wf + 14, py = ra[1] + (rb[1] - ra[1]) * wf - 4, st = Math.max(0, M.beatIndex(t)) % 2;
      hatch(LL, [[px, py - 64], [px + 19, py - 26], [px - 19, py - 26]], { col: C.sky, sp: 5, seed: 960, ov: 2 });
      hatch(LL, circ(px, py - 80, 15, 14), { col: C.pink, sp: 4, seed: 961, ov: 1, alpha: 0.7 });
      cline(LH, circ(px, py - 80, 15, 18), { closed: true, w: 4, seed: 962 });
      cline(LH, [[px, py - 64], [px + 19, py - 26], [px - 19, py - 26], [px, py - 64]], { w: 4, seed: 963 });
      cline(LH, st ? [[px - 8, py - 26], [px - 16, py]] : [[px - 7, py - 26], [px - 3, py]], { w: 4, seed: 964 });
      cline(LH, st ? [[px + 8, py - 26], [px + 14, py]] : [[px + 7, py - 26], [px + 4, py]], { w: 4, seed: 965 });
      cline(LH, [[px - 8, py - 56], [px - 26, py - (st ? 44 : 66)]], { w: 4, seed: 966 });
      cline(LH, [[px + 8, py - 56], [px + 26, py - (st ? 66 : 44)]], { w: 4, seed: 967 });
      flush(g);
      return;
    }
    // daylight pages
    const dy = k === 'cta' ? 40 : 0, town = k === 'verse1' || k === 'title' || k === 'cta' || k === 'verse2', trees = k === 'fact' || k === 'facts' || k === 'call';
    // while a caption is up the houses slide out sideways (a pull-tab page), so the words sit on open paper
    const sl = town ? capSlide(g, t) : null, live = !!(sl && (sl.l > 0 || sl.r > 0)), tw = town && !live;
    const key = 'day:' + dy + ':' + (town ? (live ? 2 : 1) : 0) + ':' + (trees ? 1 : 0);
    g.drawImage(framed(key, (x) => {
      hillLines(LH, dy);
      x.save(); x.beginPath(); x.rect(0, 0, W, H); polyPath(x, occluders(dy, tw, trees)); x.clip('evenodd'); flush(x); x.restore();
      if (tw) { HOUSES.forEach((h, i) => drawHouseLines(LH, { ...h, b: h.b + dy }, 150 + i * 10)); flush(x); }
      if (trees) {
        TREEPOS.forEach(([tx, b, r], i) => { cline(LH, [[tx - 14, b], [tx - 10, b - r * 1.2], [tx + 10, b - r * 1.2], [tx + 14, b]], { w: 6, seed: 170 + i, boil: 0.6 }); const P = []; for (let a = 0; a <= 26; a++) { const u = a / 26 * TAU; P.push([tx + Math.cos(u) * r * (1 + 0.08 * Math.sin(u * 7)), b - r * 1.9 + Math.sin(u) * r * 0.9 * (1 + 0.08 * Math.sin(u * 7))]); } cline(LH, P, { closed: true, w: 6, seed: 180 + i, boil: 0.6 }); });
        flush(x);
      }
      if (town || trees) { cline(LH, circ(1735, 200, 66, 40), { closed: true, w: 6, seed: 61, boil: 0.6 }); flush(x); }
    }), 0, 0);
    if (live) liveHouses(g, dy, sl);
    sun(g, t);
    if ((k === 'verse1' || k === 'verse2') && cue) {
      const S = k === 'verse1' ? SLOTS : SLOTS2, li = M.lineAt(cue, t);
      for (let i = Math.max(0, li - S.length + 1); i <= li; i++) {
        const l = cue.lines[i]; if (t < l.t0 - 0.1) continue;
        const [x, y, kind] = S[i % S.length];
        doodle(LH, kind, x, y, M.map(t, l.t0 - 0.1, l.t0 + 0.7), 800 + i * 13);
      }
      flush(g);
    }
  }
  const CAPSIZE = 54, CAPY = 782;
  const capSize = (g, s) => Math.min(CAPSIZE, M.fit(g, s || '', 1580, { family: PH }, 38, CAPSIZE));
  function capSlide(g, t) {
    for (const cp of CAPS) {
      if (t < cp.t0 - 0.6 || t > cp.t1 + 0.7) continue;
      const s = M.e(t, cp.t0 - 0.5, cp.t0 - 0.04, M.ease.inOutCubic) * (1 - M.e(t, cp.t1 + 0.04, cp.t1 + 0.5, M.ease.inOutCubic));
      const hw = M.measure(g, cp.text, { size: capSize(g, cp.text), family: PH }) / 2 + 70;
      return { l: CX - hw < 520 ? s : 0, r: CX + hw > 1380 ? s : 0 };
    }
    return null;
  }
  function liveHouses(g, dy, sl) {
    const groups = [[[0], -1, sl.l, [110, 690, 400, 330]], [[1, 2], 1, sl.r, [1370, 720, 470, 300]]];
    for (const [ids, dir, s, bb] of groups) {
      const ox = dir * 700 * s;
      g.save(); g.translate(ox, 0);
      g.save(); g.beginPath(); polyPath(g, ids.flatMap((i) => { const q = house({ ...HOUSES[i], b: HOUSES[i].b + dy }); return [q.wall, q.side, q.gable, q.roof]; })); g.clip(); g.drawImage(PAPER, 0, 0); g.restore();
      g.beginPath(); g.rect(bb[0], bb[1] + dy, bb[2], bb[3]); g.clip(); g.drawImage(TOWN, 0, dy);
      g.restore();
      ids.forEach((i) => drawHouseLines(LH, { ...HOUSES[i], x: HOUSES[i].x + ox, b: HOUSES[i].b + dy }, 150 + i * 10));
    }
    flush(g);
  }
  const fx0 = (x, flip) => (flip ? W - x : x);
  function c0beat(t) { return M.pulse(t, M.A.beats, 7); }

  // ---------------- cues ----------------
  const MAXW = 1300;
  const LAY = new Map();
  function lineLayout(g, cue, li) {
    const key = cue.t0 + ':' + li; if (LAY.has(key)) return LAY.get(key);
    const line = cue.lines[li], hero = !!cue.hero;
    let lay, size;
    // long lines may go to four rows at a smaller (still readable) size; the bridge page keeps clear of its rainbow
    const maxW = cue.section === 'pre' ? 1160 : cue.section === 'bridge' ? 1060 : MAXW;
    for (const s of (hero ? [168, 152, 140, 128, 118, 110] : [150, 138, 126, 116, 110]).concat([100, 92, 86, 80])) {
      lay = M.layoutWords(g, line.words, { size: s, family: PH, weight: 400, maxW, lineH: 1.1, align: 'center' });
      size = s; if ((lay.rows <= 3 && lay.rows * s * 1.1 <= 450) || (s <= 100 && lay.rows <= 5 && lay.rows * s * 1.1 <= 450)) break;
    }
    const r = { lay, size, h: lay.rows * size * 1.1, x0: Math.min(...lay.map((w) => w.x)), x1: Math.max(...lay.map((w) => w.x + w.width)) };
    LAY.set(key, r); return r;
  }
  function lyricCue(g, cue, c) {
    const t = c.t, li = M.lineAt(cue, t), line = cue.lines[li];
    if (!line || t < line.t0 - 0.3) return;
    const night = isNight(cue), L = lineLayout(g, cue, li), size = L.size, CY = 440;
    const top = CY - L.h / 2 + size * 0.8;
    const nx = cue.lines[li + 1], wipe = nx ? M.e(t, nx.t0 - 0.2, nx.t0 - 0.07) : 0;
    const clipX = CX + L.x0 - 40 + (L.x1 - L.x0 + 80) * wipe;
    for (const L2 of [LH, LL]) { L2.x.save(); L2.x.beginPath(); L2.x.rect(clipX, 0, W, H); L2.x.clip(); }
    L.lay.forEach((w, wi) => {
      const x = CX + w.x, y = top + w.y, b = bare(w.w), st = w.s - 0.07;
      if (t < st) return;
      const dur = clamp((w.e - w.s) * 0.8, 0.12, 0.34), n = w.w.length * M.map(t, st, st + dur);
      const team = TEAM.test(b), hot = !team && HERO.test(b);
      if (hot && !night) hatch(LL, rect(x - 12, y - size * 0.6, w.width + 24, size * 0.72), { col: C.lemon, sp: 10, seed: 1000 + wi, part: M.map(t, st, st + 0.3), ov: 6, boil: 1, alpha: 0.85 });
      const col = night ? (hot ? C.lemon : C.cream) : C.ink;
      ctext(LH, w.w, x, y, { size, fam: PH, col, n, align: 'left', seed: 31 + wi * 17 + li * 3, sw: size * 0.03 });
      if (team) loop(LH, x + w.width / 2, y - size * 0.3, w.width / 2 + 26, size * 0.6, M.map(t, st + 0.1, st + 0.5), 40 + wi);
    });
    flush(g);
    for (const L2 of [LH, LL]) L2.x.restore();
  }

  function titleCue(g, cue, c) {
    const { t, lt } = c, first = cue.t0 === 0, T0 = first ? -9 : 0.3;
    if (cue.kicker) ctext(LH, cue.kicker, CX, 230, { size: Math.min(50, M.fit(g, cue.kicker, 1500, { family: PH }, 36, 50)), col: C.ink, n: written(lt, T0, cue.kicker, 40), seed: 5, sw: 1.5 });
    let size = 168, lines;
    // short titles: one or two lines at display size; long ones go to three or four lines, never below 84 px
    for (const s of [168, 152, 138, 126, 116, 108, 100, 92, 84]) { size = s; lines = M.wrap(g, cue.text, 1400, { size: s, family: FR, weight: 700 }); if (lines.length <= 2 || (s <= 108 && lines.length <= 3) || (s <= 92 && lines.length <= 4)) break; }
    const y0 = lines.length === 1 ? 470 : lines.length === 2 ? 405 : 470 - (lines.length - 1) * size * 1.08 * 0.5;
    let cum = 0, endY = y0;
    const spans = lines.map(keySpan), kl = spans.reduce((b, sp, i) => (sp && (b < 0 || sp[2] > spans[b][2]) ? i : b), -1);
    lines.forEach((ln, i) => {
      const y = y0 + i * size * 1.08; endY = y;
      const n = written(lt, T0 + 0.35 + cum / 30, ln, 30); cum += ln.length;
      const r = ctext(LH, ln, CX, y, { size, fam: FR, wt: 700, col: C.ink, n, seed: 50 + i * 31 });
      const ks = i === kl ? spans[i] : null;
      if (ks && r.G) {
        const m = ks[0], e = ks[1], wx = r.x0 + r.G.xs[m], ww = r.G.xs[e] + r.G.ws[e] - r.G.xs[m];
        const tl = T0 + 0.35 + (cum - ln.length + e + 1) / 30;
        loop(LH, wx + ww / 2, y - size * 0.34, ww / 2 + 30, size * 0.62, M.map(lt, tl, tl + 0.5), 7);
      }
    });
    // an orange crayon underline scribbled under the title
    const tw = Math.min(1400, Math.max(...lines.map((l) => M.measure(g, l, { size, family: FR, weight: 700 }))));
    const ul = []; for (let i = 0; i <= 24; i++) ul.push([CX - tw / 2 + tw * i / 24, endY + 34 + Math.sin(i * 0.9) * 5]);
    cline(LH, ul, { w: 9, col: C.orange, seed: 9, part: first ? 1 : M.map(lt, T0 + 0.4 + cum / 30, T0 + 0.8 + cum / 30) });
    if (cue.sub) ctext(LH, cue.sub, CX, endY + 128, { size: 54, col: C.ink, n: first ? cue.sub.length : written(lt, T0 + 0.5 + cum / 30, cue.sub, 60), seed: 77, sw: 1.5 });
    flush(g);
  }

  // the one fact that gets the red loop (the call to act): a date-like fact (or the cta's date), else the last fact
  const FACTS1 = MAIN.filter((x) => x.type === 'fact' && x.big), CTA = MAIN.find((x) => x.type === 'cta');
  const DATEISH = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d/i;
  const LOOPFACT = FACTS1.filter((x) => DATEISH.test(x.big) || (CTA && CTA.date && x.big.trim() === CTA.date.trim())).pop() || FACTS1[FACTS1.length - 1];
  const FACTCOL = [C.lemon, C.sky, C.orange, C.leaf, C.pink];
  function factCue(g, cue, c) {
    const { lt } = c, fi = MAIN.filter((x) => x.type === 'fact').indexOf(cue);
    if (cue.kicker) ctext(LH, cue.kicker, CX, 220, { size: Math.min(54, M.fit(g, cue.kicker, 1500, { family: PH }, 36, 54)), col: C.ink, n: written(lt, 0.25, cue.kicker, 36), seed: 13, sw: 1.5 });
    const big = String(cue.big || ""), size = Math.min(250, M.fit(g, big, 1300, { family: FR, weight: 700 }, 96, 250)), y = 520;
    const o = { size, fam: FR, wt: 700, seed: 200 + fi * 7 };
    const n = written(lt, 0.3, big, 14);
    colourText(big, CX, y, { ...o, n }, FACTCOL[fi % FACTCOL.length], M.map(lt, 0.5, 0.5 + 0.08 * big.length + 0.5));
    const r = ctext(LH, big, CX, y, { ...o, n, mode: 'outline', col: C.ink, sw: Math.max(6, size * 0.035) });
    if (cue === LOOPFACT) loop(LH, CX, y - size * 0.35, r.w / 2 + 60, size * 0.66, M.map(lt, 1.2, 1.8), 21);
    const lines = M.wrap(g, cue.label || '', 1400, { size: 62, family: PH });
    let ly = y + 150, cum = 0;
    lines.forEach((ln, i) => { ctext(LH, ln, CX, ly + i * 70, { size: 62, col: C.ink, n: written(lt, 0.6 + cum / 75, ln, 75), seed: 300 + i * 9, sw: 1.6 }); cum += ln.length; });
    if (cue.note) ctext(LH, cue.note, CX, ly + lines.length * 70 + 18, { size: Math.min(44, M.fit(g, cue.note, 1500, { family: PH }, 32, 44)), col: C.ink, n: written(lt, 0.8 + cum / 75, cue.note, 75), seed: 340, sw: 1.2 });
    flush(g);
  }

  function factsCue(g, cue, c) {
    const { t, lt } = c, N = cue.items.length, i = Math.max(0, M.lastOf(cue.items, t + 0.06)), it = cue.items[i];
    if (cue.kicker) ctext(LH, cue.kicker, CX, 200, { size: Math.min(54, M.fit(g, cue.kicker, 1500, { family: PH }, 36, 54)), col: C.ink, n: written(lt, 0, cue.kicker, 40), seed: 15, sw: 1.5 });
    // tally: one crayon circle per item, coloured in when its item lands
    for (let k = 0; k < N; k++) {
      const x = CX + (k - (N - 1) / 2) * 96, y = 280, on = t >= cue.items[k].t - 0.06;
      if (on) hatch(LL, circ(x, y, 26, 18), { col: FACTCOL[k % 5], sp: 6, seed: 400 + k, part: M.map(t, cue.items[k].t - 0.06, cue.items[k].t + 0.14), boil: 1 });
      cline(LH, circ(x, y, 26, 24), { closed: true, w: 5, seed: 410 + k });
    }
    const nx = cue.items[i + 1], wipe = nx ? M.e(t, nx.t - 0.16, nx.t - 0.07) : 0;
    const ilt = t - it.t + 0.06;
    const size = Math.min(220, M.fit(g, it.big, 1300, { family: FR, weight: 700 }, 96, 220)), y = 560;
    for (const L2 of [LH, LL]) { L2.x.save(); L2.x.beginPath(); L2.x.rect(200 + 1520 * wipe, 0, W, H); L2.x.clip(); }
    const o = { size, fam: FR, wt: 700, seed: 500 + i * 7 }, n = written(ilt, 0, it.big, 40);
    colourText(it.big, CX, y, { ...o, n }, FACTCOL[i % 5], M.map(ilt, 0.1, 0.45));
    ctext(LH, it.big, CX, y, { ...o, n, mode: 'outline', col: C.ink, sw: Math.max(6, size * 0.035) });
    ctext(LH, it.label, CX, y + 130, { size: Math.min(66, M.fit(g, it.label || '', 1500, { family: PH }, 44, 66)), col: C.ink, n: written(ilt, 0.12, it.label, 70), seed: 520 + i, sw: 1.6 });
    flush(g);
    for (const L2 of [LH, LL]) L2.x.restore();
  }

  function captionCue(g, cue, c) {
    const { lt, dur } = c, size = capSize(g, cue.text), cy = CAPY;
    const tw = M.measure(g, cue.text, { size, family: PH });
    const x0 = CX - tw / 2 - 46, x1 = CX + tw / 2 + 46, y0 = cy - size * 0.95, y1 = cy + size * 0.42;
    const open = M.e(lt, 0, 0.16), gone = M.e(lt, dur - 0.18, dur);
    if (open <= 0 || gone >= 1) return;
    // a ragged knock-out patch of blank paper (boils on twos)
    const P = [], nn = 26;
    for (let i = 0; i <= nn; i++) P.push([x0 + (x1 - x0) * i / nn, y0 + (hash(i * 3.1 + BS * 0.7) - 0.5) * 9]);
    for (let i = 0; i <= 4; i++) P.push([x1 + (hash(i + 40 + BS) - 0.5) * 10, y0 + (y1 - y0) * i / 4]);
    for (let i = nn; i >= 0; i--) P.push([x0 + (x1 - x0) * i / nn, y1 + (hash(i * 2.3 + 9 + BS * 0.7) - 0.5) * 9]);
    for (let i = 4; i >= 0; i--) P.push([x0 + (hash(i + 60 + BS) - 0.5) * 10, y0 + (y1 - y0) * i / 4]);
    g.save();
    const cx0 = x0 - 20 + (x1 - x0 + 40) * gone, cx1 = x0 - 20 + (x1 - x0 + 40) * open;
    g.beginPath(); g.rect(cx0, 0, cx1 - cx0, H); g.clip();
    g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
    g.save(); g.shadowColor = 'rgba(60,40,20,0.25)'; g.shadowBlur = 10; g.fillStyle = C.paper; g.fill(); g.restore();
    g.save(); g.clip(); g.drawImage(PAPER, 0, 0); g.restore();
    LH.x.save(); LH.x.beginPath(); LH.x.rect(cx0, 0, cx1 - cx0, H); LH.x.clip();
    ctext(LH, cue.text, CX, cy, { size, col: C.ink, n: written(lt, 0.1, cue.text, cue.text.length / 0.35), seed: 900, sw: 1.4 });
    flush(g); LH.x.restore();
    g.restore();
  }

  function ctaCue(g, cue, c) {
    const { lt } = c;
    if (cue.kicker) ctext(LH, cue.kicker, CX, 176, { size: Math.min(44, M.fit(g, cue.kicker, 1500, { family: PH }, 34, 44)), col: C.ink, n: written(lt, 0.5, cue.kicker, 50), seed: 3, sw: 1.3 });
    // an end card with no text of its own shows the video's title; a single line is set as the big line
    const lines = (String(cue.text || '').trim() || MAINTITLE).split('|').map((s) => s.trim()).filter(Boolean);
    if (lines.length === 1) lines.unshift('');
    const s2 = Math.min(150, M.fit(g, lines[1] || lines[0] || ' ', 1300, { family: FR, weight: 700 }, 90, 150));
    let cum = 0;
    const spans = lines.map(keySpan), kl = spans.reduce((b, sp, i) => (sp && (b < 0 || sp[2] > spans[b][2]) ? i : b), -1);   // one loop, round the longest key word
    lines.forEach((ln, i) => {
      if (!ln) return;
      const size = i === 0 ? 96 : s2, y = i === 0 ? 300 : 300 + 40 + s2;
      const r = ctext(LH, ln, CX, y, { size, fam: FR, wt: 700, col: C.ink, n: written(lt, 0.8 + cum / 20, ln, 20), seed: 60 + i * 9 });
      cum += ln.length;
      const ks = i === kl ? spans[i] : null;
      if (ks && r.G) { const m = ks[0], e = ks[1], wx = r.x0 + r.G.xs[m], ww = r.G.xs[e] + r.G.ws[e] - r.G.xs[m]; loop(LH, wx + ww / 2, y - size * 0.34, ww / 2 + 30, size * 0.6, M.map(lt, 1.0 + cum / 20, 1.5 + cum / 20), 4); }
    });
    if (cue.date) {
      const ds = 70, dy = 300 + 40 + s2 + 150, tD = 1.2 + cum / 20;
      const r = ctext(LH, cue.date, CX, dy, { size: ds, fam: FR, wt: 600, col: C.ink, n: written(lt, tD, cue.date, 24), seed: 88 });
      loop(LH, CX, dy - ds * 0.34, r.w / 2 + 50, ds * 0.78, M.map(lt, tD + 0.9, tD + 1.5), 12);
    }
    if (cue.sub) {
      const parts = cue.sub.split(' · '), rows = [parts.slice(0, 2).join('  ·  '), parts.slice(2).join('  ·  ')].filter(Boolean);
      rows.forEach((rw, i) => ctext(LH, rw, CX, 300 + 40 + s2 + 250 + i * 54, { size: 40, col: C.ink, n: written(lt, 3.0 + i * 0.8, rw, 60), seed: 120 + i, sw: 1 }));
    }
    flush(g);
  }

  // ---------------- transitions: page turns and the wash (pure functions of t) ----------------
  const TRANS = [];
  let chorusN = 0;
  MAIN.forEach((cue, i) => {
    if (cue.type === 'lyric' && cue.section === 'chorus') { TRANS.push({ t: cue.t0, prev: MAIN[i - 1], kind: 'wash', dir: chorusN++ % 2 ? -1 : 1, d: 0.95 }); return; }
    if (i > 0) TRANS.push({ t: cue.t0, prev: MAIN[i - 1], kind: 'turn', d: 0.5 });
  });
  const SNAP = mk(W, H), SNAPG = SNAP.getContext('2d');
  let snapKey = null;
  const CUEFN = {};
  function ctxFor(cue, t) {
    return { t, frame: Math.round(t * 30), W, H, M, beat: M.pulse(t, M.A.beats, 7), down: M.pulse(t, M.A.downbeats, 4.5), hit: M.pulse(t, M.A.hits, 10), energy: M.energy(t), beatIdx: M.beatIndex(t), section: 0, cue, lt: t - cue.t0, dur: cue.t1 - cue.t0, u: (t - cue.t0) / (cue.t1 - cue.t0) };
  }
  function snapshot(prev, t) {
    const key = prev.t0 + ':' + t; if (snapKey === key) return SNAP;
    SNAPG.setTransform(1, 0, 0, 1, 0, 0); SNAPG.globalAlpha = 1; SNAPG.globalCompositeOperation = 'source-over';
    page(SNAPG, prev, t);
    SNAPG.save(); CUEFN[prev.type](SNAPG, prev, ctxFor(prev, t)); SNAPG.restore();
    snapKey = key; return SNAP;
  }
  function transitions(g, t) {
    for (const tr of TRANS) {
      if (t < tr.t || t >= tr.t + tr.d) continue;
      const old = snapshot(tr.prev, tr.t - 0.001);
      boilAt(t);
      if (tr.kind === 'turn') {
        const p = M.ease.inOutCubic(M.map(t, tr.t, tr.t + tr.d)), fx = W * (1 - p), f0 = Math.max(0, 2 * fx - W);
        g.save(); g.beginPath(); g.rect(0, 0, f0, H); g.clip(); g.drawImage(old, 0, 0); g.restore();
        // the back of the leaf, mirrored paper, darker toward the fold
        g.save(); g.beginPath(); g.rect(f0, 0, fx - f0, H); g.clip();
        g.translate(2 * fx, 0); g.scale(-1, 1); g.drawImage(PAPER, 0, 0); g.restore();
        if (fx - f0 > 1) {
          const gr = g.createLinearGradient(f0, 0, fx, 0);
          gr.addColorStop(0, 'rgba(90,60,30,0.04)'); gr.addColorStop(0.8, 'rgba(90,60,30,0.12)'); gr.addColorStop(1, 'rgba(60,40,20,0.3)');
          g.fillStyle = gr; g.fillRect(f0, 0, fx - f0, H);
          const sh = g.createLinearGradient(fx, 0, fx + 60, 0); sh.addColorStop(0, 'rgba(50,30,15,0.28)'); sh.addColorStop(1, 'rgba(50,30,15,0)');
          g.fillStyle = sh; g.fillRect(fx, 0, 60, H);
          g.strokeStyle = 'rgba(60,40,20,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(f0, 0); g.lineTo(f0, H); g.stroke();
        }
      } else {
        // the brush band: night is behind the edge, the old page still ahead of it; darker wet leading edge
        const p = M.ease.inOutSine(M.map(t, tr.t, tr.t + tr.d)), ex = -120 + (W + 240) * p;
        const edge = (y) => ex + 26 * M.noise(y / 70, 3) + 9 * M.noise(y / 13, 7);
        const ahead = [];
        for (let y = 0; y <= H; y += 20) ahead.push([tr.dir > 0 ? edge(y) : W - edge(y), y]);
        g.save(); g.beginPath();
        if (tr.dir > 0) { g.moveTo(W + 10, 0); ahead.forEach((q) => g.lineTo(q[0], q[1])); g.lineTo(W + 10, H); }
        else { g.moveTo(-10, 0); ahead.forEach((q) => g.lineTo(q[0], q[1])); g.lineTo(-10, H); }
        g.closePath(); g.clip(); g.drawImage(old, 0, 0); g.restore();
        g.save(); g.globalCompositeOperation = 'multiply';
        for (let y = 0; y < H; y += 20) {
          const x = ahead[y / 20][0], w = 38, x0 = tr.dir > 0 ? x - w : x;
          const gr = g.createLinearGradient(x0, 0, x0 + w, 0);
          gr.addColorStop(tr.dir > 0 ? 0 : 1, 'rgba(60,72,150,0)'); gr.addColorStop(tr.dir > 0 ? 1 : 0, 'rgba(40,50,120,0.55)');
          g.fillStyle = gr; g.fillRect(x0, y, w, 21);
        }
        g.restore();
      }
    }
  }

  // ---------------- the end: the page pulled back onto a desk, taped down ----------------
  const DESK = mk(W, H, (x) => {
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#6e4a33'); gr.addColorStop(1, '#4e3424'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    const r = M.rng(5);
    for (let k = 0; k < 90; k++) { const y = r() * H; x.strokeStyle = `rgba(${r() > 0.5 ? '30,18,10' : '140,100,70'},${0.12 + r() * 0.15})`; x.lineWidth = 1 + r() * 3; x.beginPath(); x.moveTo(0, y); for (let xx = 0; xx <= W; xx += 80) x.lineTo(xx, y + Math.sin(xx / 300 + k) * 8); x.stroke(); }
  });
  const FULL = mk(W, H), FULLG = FULL.getContext('2d');
  function pullBack(g, t) {
    const cta = MAIN.find((c) => c.type === 'cta'); if (!cta || t < cta.t0 + 4.2) return;
    const s = 1 - 0.18 * M.e(t, cta.t0 + 4.2, cta.t0 + 6.2, M.ease.inOutCubic); if (s >= 0.9999) return;
    FULLG.drawImage(g.canvas, 0, 0);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(DESK, 0, 0);
    const pw = W * s, ph = H * s, px = (W - pw) / 2, py = (H - ph) / 2 - 4;
    g.save(); g.shadowColor = 'rgba(20,10,5,0.5)'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.fillStyle = C.paper; g.fillRect(px, py, pw, ph); g.restore();
    g.drawImage(FULL, px, py, pw, ph);
    for (const [tx, ang] of [[px + 30, -0.6], [px + pw - 30, 0.6]]) {
      g.save(); g.translate(tx, py + 8); g.rotate(ang); g.fillStyle = 'rgba(236,226,196,0.78)'; g.fillRect(-70, -20, 140, 40); g.restore();
    }
    g.restore();
  }

  // every main cue rubs its words out (eraser wipe, left to right) just before the next page arrives, so a
  // page turn or the night wash never shows two cues' words at once
  function withExit(fn) {
    return (g, cue, c) => {
      const te = cue.t1, w = M.e(c.t, te - 0.24, te - 0.05, M.ease.inOutCubic);
      if (w >= 1) return;
      if (w <= 0) return fn(g, cue, c);
      const xw = 60 + (W - 120) * w;
      for (const L2 of [LH, LL]) { L2.x.save(); L2.x.beginPath(); L2.x.rect(xw, 0, W, H); L2.x.clip(); }
      try { fn(g, cue, c); } finally { for (const L2 of [LH, LL]) L2.x.restore(); }
    };
  }
  Object.assign(CUEFN, { title: withExit(titleCue), lyric: withExit(lyricCue), fact: withExit(factCue), facts: withExit(factsCue), caption: captionCue, cta: ctaCue });
  window.STYLE = {
    name: 'crayonbook',
    fonts: [`400 100px "${PH}"`, `700 100px "${FR}"`, `600 100px "${FR}"`],
    bg(g, c) {
      page(g, c.cue, c.t);
      // before the first cue the page is a finished cover: the video's title, already written
      if (!c.cue && MAIN.length && c.t < MAIN[0].t0 && MAIN[0].type !== 'title' && MAINTITLE) titleCue(g, { text: MAINTITLE, t0: 0 }, { t: c.t, lt: c.t });
    },
    cues: CUEFN,
    post(g, c) { transitions(g, c.t); pullBack(g, c.t); },
  };
})();
