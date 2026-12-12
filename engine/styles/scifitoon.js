/* STYLE: scifitoon — "Boiling Line, Wrong Universe" (ported from Lemo-Opuscar "Sci-Fi Sitcom Toon", MIT, © 2026 LemoLab).
 * An adult-animation sci-fi sitcom cartoon: every outline is a near-black (#1b1422) round-joined stroke of
 * constant screen width that BOILS (re-sampled every 7 px, displaced along its normal by low-frequency noise,
 * 3 drawings cycled at 12 fps). Fills are flat, shadows are hard-edged darker shapes clipped inside the fill,
 * skies are flat colour bands. One palette per world; every lyric section jumps to a new world through the
 * portal (swirl wipe). The portal is the ONLY thing that glows and owns the one accent (cyan): hero words,
 * the CTA date pill and the orbit ring wear it, nothing else does.
 * A non-human duo (a deadpan bean with heavy lids, a nervous blob with trembling pupils) reacts on twos.
 * Type: Fredoka 700 (white with an 11–14 px ink outline: the cartoon's own captions), Archivo Black (title
 * lettering with hard offset shadow), VT323 (terminal tags and the CRT gadget readouts).
 */
(function () {
  const W = 1920, H = 1080, TAU = Math.PI * 2, MG = 96;
  const INK = '#1b1422', EYE = '#fbfaf4', CREAM = '#fff4dc', WHITE = '#fffaf0';
  const PORT = { rim: '#27c4dc', in: '#5fe3f2', a: '#b4f8ff', b: '#0e86b0', core: '#e6feff', glow: 'rgba(120,236,255,' , hero: '#9ff2ff' };
  const FR = 'Fredoka', AB = 'Archivo Black', VT = 'VT323';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const capAt = (t) => CAPS.find((c) => t >= c.t0 - 0.3 && t < c.t1 + 0.1);
  const HERO = M.keyTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)

  // ================= boil engine (screen space, constant line width) =================
  let BF = 0, SID = 0;
  let CAM = { s: 1, x: 0, y: 0, cx: 960, cy: 540 };
  const ID = { s: 1, x: 0, y: 0, cx: 960, cy: 540 };
  const cam = (p) => [(p[0] - CAM.cx) * CAM.s + CAM.cx + CAM.x, (p[1] - CAM.cy) * CAM.s + CAM.cy + CAM.y];
  function resample(s, closed, step) {
    const out = [s[0]]; let acc = 0; const n = closed ? s.length : s.length - 1;
    for (let i = 0; i < n; i++) {
      const a = s[i], b = s[(i + 1) % s.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let pos = step - acc;
      while (pos < d) { const u = pos / d; out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); pos += step; }
      acc = d - (pos - step);
    }
    if (!closed) out.push(s[s.length - 1]);
    return out;
  }
  function boilPts(s, closed, amp, seed) {
    const n = s.length; if (amp <= 0 || n < 3) return s;
    const out = new Array(n), L = n * 7 / 38;
    for (let i = 0; i < n; i++) {
      const ia = closed ? s[(i - 1 + n) % n] : s[Math.max(0, i - 1)], ib = closed ? s[(i + 1) % n] : s[Math.min(n - 1, i + 1)];
      let nx = -(ib[1] - ia[1]), ny = ib[0] - ia[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const x = i * 7 / 38;
      let v = M.noise(x + seed);
      if (closed) v = M.lerp(v, M.noise(x - L + seed), i / n);
      const d = (v * 0.8 + M.noise(x * 2.3 + seed * 1.7 + 50) * 0.35) * amp;
      out[i] = [s[i][0] + nx * d, s[i][1] + ny * d];
    }
    return out;
  }
  function path(s, closed) { const P = new Path2D(); P.moveTo(s[0][0], s[0][1]); for (let i = 1; i < s.length; i++) P.lineTo(s[i][0], s[i][1]); if (closed) P.closePath(); return P; }
  // o: {fill, lw, line, boil, closed, shade(g), alpha, id}
  function shp(g, pts, o = {}) {
    const closed = o.closed !== false, id = o.id ?? SID++;
    let s = pts.map(cam);
    const amp = (o.boil ?? 1) * 1.7;
    if (amp > 0) { s = resample(s, closed, 7); s = boilPts(s, closed, amp, M.hash(id * 1.37 + 3) * 90 + BF * 23.7); }
    const P = path(s, closed);
    if (o.alpha != null) { g.save(); g.globalAlpha *= o.alpha; }
    if (o.fill && closed) { g.fillStyle = o.fill; g.fill(P); }
    if (o.shade) { g.save(); g.clip(P); o.shade(g); g.restore(); }
    if (o.lw !== 0 && o.line !== null) { g.lineWidth = o.lw ?? 7; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = o.line || INK; g.stroke(P); }
    if (o.alpha != null) g.restore();
    return P;
  }
  const fl = (g, pts, fill, o = {}) => shp(g, pts, { ...o, fill, lw: 0 });
  const ln = (g, pts, lw = 5, o = {}) => shp(g, pts, { ...o, closed: false, lw });
  function ell(cx, cy, rx, ry, n = 0, a0 = 0) {
    if (!n) n = Math.max(16, Math.min(72, Math.round((rx + ry) * 0.25)));
    const p = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p;
  }
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); const p = [];
    const c = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]];
    for (const [cx, cy, a] of c) for (let i = 0; i <= 6; i++) { const b = a + i / 6 * Math.PI / 2; p.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r]); }
    return p;
  }
  function spline(c, closed = true, k = 8) {
    const n = c.length, out = [], P = (i) => closed ? c[(i + n) % n] : c[M.clamp(i, 0, n - 1)];
    const m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      for (let j = 0; j < k; j++) {
        const t = j / k, t2 = t * t, t3 = t2 * t, f = (d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3);
        out.push([f(0), f(1)]);
      }
    }
    if (!closed) out.push(c[n - 1]);
    return out;
  }
  function lump(cx, cy, rx, ry, n, amt, seed) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + amt * (M.hash(i * 3.1 + seed) - 0.5) * 2; p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } return spline(p, true, 6); }
  function bands(g, cols, y0, y1) { const n = cols.length; for (let i = 0; i < n; i++) { g.fillStyle = cols[i]; const a = cam([0, M.lerp(y0, y1, i / n)]), b = cam([0, M.lerp(y0, y1, (i + 1) / n)]); g.fillRect(0, i === 0 ? 0 : a[1], W, b[1] - (i === 0 ? 0 : a[1]) + 2); } }
  function hills(x0, x1, y, amp, n, seed) { const p = [[x0, 1300]]; for (let i = 0; i <= n; i++) { const x = M.lerp(x0, x1, i / n); p.push([x, y - amp * (0.5 + 0.5 * Math.sin(i * 1.7 + seed) * (0.6 + 0.4 * M.hash(i + seed)))]); } p.push([x1, 1300]); return [p[0], ...spline(p.slice(1, -1), false, 6), p[p.length - 1]]; }
  function star4(g, x, y, r, col) { const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, k = i % 2 ? 0.28 : 1; p.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]); } shp(g, p, { fill: col, lw: 4, boil: 0.5 }); }

  // ================= text (cartoon captions: white, thick ink outline, hard offset shadow) =================
  function ttext(g, str, x, y, o) {
    const size = o.size, fam = o.family || FR, wt = o.weight ?? 700;
    g.font = `${wt} ${size}px "${fam}"`; g.textBaseline = 'alphabetic'; g.textAlign = o.align || 'left';
    if ('letterSpacing' in g) g.letterSpacing = ((o.tracking || 0) * size) + 'px';
    const ow = o.ow ?? Math.max(6, size * 0.1);
    g.lineJoin = 'round'; g.miterLimit = 2;
    if (o.shadow !== false) { const d = o.sh ?? Math.max(4, size * 0.06); g.fillStyle = o.shCol || INK; g.strokeStyle = o.shCol || INK; g.lineWidth = ow * 2; g.strokeText(str, x + d, y + d * 1.1); g.fillText(str, x + d, y + d * 1.1); }
    g.strokeStyle = o.line || INK; g.lineWidth = ow * 2; g.strokeText(str, x, y);
    g.fillStyle = o.color || WHITE; g.fillText(str, x, y);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
  }
  const meas = (g, str, size, fam = FR, wt = 700, tr = 0) => M.measure(g, str, { size, family: fam, weight: wt, tracking: tr });
  // 12 fps pop: squash, stretch, settle — starts at >= 75 % scale and settles in 2 steps (0.17 s)
  const POP = [[0.84, 1.1, 0.9], [1.07, 0.97, 1.05], [1, 1, 1], [1, 1, 1]];
  function popK(t, ts) { const k = Math.floor((t - ts) * 12); return k < 0 ? -1 : Math.min(3, k); }

  // ================= the portal: the only thing that glows =================
  function portal(g, cx, cy, r, t, o = {}) {
    const open = o.open ?? 1; if (open <= 0.001) return;
    const R = r * open, sx = 0.74, spin = o.spin ?? 1, dim = o.dim ?? 1, base = o.id ?? 9000;
    const sv = (p) => p.map((q) => [cx + q[0] * sx, cy + q[1]]);
    g.save(); if (dim < 1) g.globalAlpha *= dim;
    fl(g, sv(ell(0, 0, R * 1.6, R * 1.5, 48)), PORT.glow + '0.13)', { boil: 0.6, id: base });
    fl(g, sv(ell(0, 0, R * 1.3, R * 1.24, 48)), PORT.glow + '0.18)', { boil: 0.6, id: base + 1 });
    const rim = []; const N = 22, tq = Math.floor(t * 12) / 12;
    for (let i = 0; i < N; i++) { const a = i / N * TAU, k = 1 + 0.08 * M.noise(i * 1.7 + tq * 3, 4) + 0.045 * Math.sin(a * 5 + tq * 6); rim.push([Math.cos(a) * R * k, Math.sin(a) * R * k]); }
    shp(g, sv(spline(rim)), {
      fill: PORT.rim, lw: 8, id: base + 2, shade: (g) => {
        fl(g, sv(ell(0, 0, R * 0.9, R * 0.9, 40)), PORT.in, { boil: 0.3, id: base + 3 });
        for (let k = 0; k < 5; k++) {
          const p1 = [], p2 = [];
          for (let j = 0; j <= 20; j++) {
            const u = j / 20, rr_ = R * (1 - u) * 0.95, a = k / 5 * TAU + u * 3.6 + t * 2.6 * spin;
            p1.push([Math.cos(a) * rr_, Math.sin(a) * rr_]); const a2 = a + 0.55 * (1 - u * 0.7); p2.push([Math.cos(a2) * rr_, Math.sin(a2) * rr_]);
          }
          fl(g, sv([...p1, ...p2.reverse()]), k % 2 ? PORT.a : PORT.b, { boil: 0.4, id: base + 4 + k });
        }
        fl(g, sv(ell(0, 0, R * 0.3, R * 0.3, 24)), PORT.core, { boil: 0.5, id: base + 10 });
        fl(g, sv(ell(0, 0, R * 0.13, R * 0.13, 16)), '#ffffff', { boil: 0.5, id: base + 11 });
      },
    });
    for (let i = 0; i < 10; i++) {
      const a = M.hash(i) * TAU + t * (1.5 + M.hash(i + 4) * 2), d = R * (1.07 + 0.25 * M.fract(t * 0.8 + M.hash(i + 9)));
      const p = cam([cx + Math.cos(a) * d * sx, cy + Math.sin(a) * d]);
      g.fillStyle = i % 3 ? PORT.a : '#ffffff'; g.beginPath(); g.arc(p[0], p[1], (4 + M.hash(i + 2) * 4) * CAM.s, 0, TAU); g.fill();
    }
    if (open > 0.6) for (let i = 0; i < 3; i++) {
      const u = M.fract(t * 0.9 + i / 3), x = (-0.4 + i * 0.4) * R, y0 = R * 0.9;
      shp(g, sv(spline([[x - 10, y0], [x + 10, y0], [x + 7, y0 + 18 + u * 36], [x, y0 + 30 + u * 46], [x - 7, y0 + 18 + u * 36]])), { fill: PORT.rim, lw: 6, id: base + 20 + i });
    }
    g.restore();
  }
  // open with a gentle ~12 % overshoot (back-ease 0.32 s)
  const backOpen = (lt) => M.ease.outBack(M.map(lt, 0, 0.32)) * 0.92 + 0.08 * M.map(lt, 0, 0.32);

  // ================= the duo (non-human): deadpan bean + nervous blob =================
  function eyes(g, x, y, rx, ry, o) {
    const lids = o.lids ?? 0, px = o.px || 0, py = o.py || 0, blink = o.blink, idb = o.id;
    [-1, 1].forEach((s, k) => {
      const ex = x + s * rx * 0.98;
      shp(g, ell(ex, y, rx, ry, 28), {
        fill: EYE, lw: 6, id: idb + k, shade: (g) => {
          if (blink) { fl(g, rect(ex - rx * 1.2, y - ry * 1.3, rx * 2.4, ry * 2.6), o.lidCol, { boil: 0, id: idb + 4 + k }); return; }
          const pp = cam([ex + px * rx * 0.5, y + py * ry * 0.45]); g.fillStyle = INK; g.beginPath(); g.arc(pp[0], pp[1], o.pr || 5 * Math.max(1, CAM.s * 0.8), 0, TAU); g.fill();
          if (lids > 0) fl(g, rect(ex - rx * 1.2, y - ry * 1.3, rx * 2.4, ry * 2.6 * lids * 0.5 + ry * 0.3 * lids), o.lidCol, { boil: 0, id: idb + 6 + k });
        },
      });
      if (lids > 0 && !blink) ln(g, [[ex - rx * 0.92, y - ry + ry * 2 * lids * 0.5 + ry * 0.15 * lids], [ex + rx * 0.92, y - ry + ry * 2 * lids * 0.5 + ry * 0.15 * lids]], 5, { id: idb + 8 + k });
      if (o.bags) ln(g, [[ex - rx * 0.6, y + ry * 1.15], [ex, y + ry * 1.3], [ex + rx * 0.6, y + ry * 1.15]], 4, { id: idb + 10 + k });
    });
  }
  function mouth(g, x, y, w, open, curl, id) {
    if (open < 0.08) { ln(g, [[x - w / 2, y + curl * 8], [x, y], [x + w / 2, y - curl * 10]], 6, { id }); return; }
    const h = open * w * 0.55;
    shp(g, spline([[x - w / 2, y], [x, y - 4], [x + w / 2, y], [x + w * 0.2, y + h], [x - w * 0.2, y + h]]), {
      fill: '#5a1830', lw: 6, id, shade: (g) => { fl(g, rect(x - w / 2, y - 6, w, 14), EYE, { boil: 0, id: id + 1 }); fl(g, ell(x + 4, y + h, w * 0.26, h * 0.42, 14), '#ff7b8f', { boil: 0.3, id: id + 2 }); },
    });
  }
  // ================= the duo (non-human, full bodies, gesture poses) =================
  // a limb is a thick ink tube with a colour core (same boil id, so both strokes boil together)
  function limb(g, pts, w, col, id) { ln(g, pts, w + 12, { id }); ln(g, pts, w, { line: col, id }); }
  function armPts(sx, sy, side, a1, a2, l1, l2) {
    const e = [sx + side * Math.sin(a1) * l1, sy + Math.cos(a1) * l1];
    return [[sx, sy], e, [e[0] + side * Math.sin(a2) * l2, e[1] + Math.cos(a2) * l2]];
  }
  // [upper, fore] angles from straight down, positive = outward. 'act' = the arm on the words side
  const BPOSE = { deadpan: { act: [0.3, -1.25], rest: [0.12, 0.05], gadget: true }, point: { act: [1.85, 2.15], rest: [0.12, 0.05] }, hips: { act: [0.8, -1.15], rest: [0.8, -1.15] }, shrug: { act: [0.9, 2.55], rest: [0.9, 2.55] } };
  const BPOSES = ['deadpan', 'point', 'hips', 'shrug'];
  const OPOSE = { panic: { act: [2.35, 2.85], rest: [2.35, 2.85] }, wave: { act: [1.9, 2.75], rest: [0.45, -0.7] }, fret: { act: [0.6, -1.45], rest: [0.6, -1.45] } };
  const OPOSES = ['fret', 'wave', 'fret', 'panic'];
  const COAT = '#f6f3ea', COATS = '#d3cfc2', PANTS = '#5d5470', SHIRT = '#5b4a8f', SHIRTS = '#463873';
  function arms(g, x, y, dx, dir, pose, l1, l2, w, col, hand, hr, id, jit = 0) {
    [-1, 1].forEach((side, k) => {
      const p = side === dir ? pose.act : pose.rest, j = jit * (M.hash(Math.floor(BF * 7 + k * 3.3) + id) - 0.5);
      const A = armPts(x + side * dx, y, side, p[0] + j, p[1] + j, l1, l2);
      limb(g, A, w, col, id + k * 4);
      shp(g, ell(A[2][0], A[2][1], hr, hr, 14), { fill: hand, lw: 6, id: id + 1 + k * 4 });
      if (pose.gadget && side === dir) { // a junk-tech remote held in the hand
        shp(g, rr(A[2][0] - hr * 0.7, A[2][1] - hr * 2.4, hr * 1.4, hr * 2.6, hr * 0.3), { fill: '#d9d6c8', lw: 6, id: id + 2 + k * 4 });
        shp(g, ell(A[2][0], A[2][1] - hr * 1.6, hr * 0.38, hr * 0.38, 10), { fill: '#e2407a', lw: 4, id: id + 3 + k * 4 });
      }
    });
  }
  // deadpan bean: x = centre, fy = feet line, h = full height in px. o: {pose, dir, look, talk, panic}
  function bean(g, x, fy, h, P, t, c, o = {}) {
    const tq = Math.floor(t * 12) / 12, br = 1 + 0.012 * Math.sin(tq * 2.1), panic = o.panic || 0;
    const by = fy - h * 0.17, hh = h * 0.62 * br, hw = h * 0.2, dir = o.dir || 1;
    const pose = BPOSE[o.pose] || BPOSE.deadpan;
    [-1, 1].forEach((s, k) => {
      limb(g, [[x + s * hw * 0.4, by - 8], [x + s * hw * 0.44, fy - h * 0.03]], h * 0.045, PANTS, 700 + k * 3);
      shp(g, ell(x + s * hw * 0.44 + s * h * 0.03, fy - h * 0.025, h * 0.07, h * 0.032, 18), { fill: P.hat, lw: 6, id: 701 + k * 3 });
    });
    const body = spline([[x - hw * 0.8, by], [x - hw, by - hh * 0.5], [x - hw * 0.75, by - hh * 0.95], [x, by - hh * 1.08], [x + hw * 0.8, by - hh * 0.9], [x + hw, by - hh * 0.45], [x + hw * 0.85, by]]);
    shp(g, body, { fill: P.a, lw: 7, id: 710, shade: (g) => {
      fl(g, ell(x + hw * 1.25, by - hh * 0.5, hw * 0.75, hh * 0.9, 30), P.aS, { boil: 0.4, id: 711 });
      fl(g, rect(x - hw * 1.4, by - hh * 0.3, hw * 2.8, hh * 0.45), COAT, { boil: 0, id: 712 });
      fl(g, rect(x + hw * 0.5, by - hh * 0.3, hw, hh * 0.45), COATS, { boil: 0, id: 713 });
    } });
    ln(g, [[x - hw * 0.97, by - hh * 0.3], [x - hw * 0.25, by - hh * 0.3], [x, by - hh * 0.1], [x + hw * 0.25, by - hh * 0.3], [x + hw * 0.97, by - hh * 0.3]], 6, { id: 714 });
    ln(g, [[x, by - hh * 0.1], [x, by]], 5, { id: 715 });
    arms(g, x, by - hh * 0.28, hw * 0.88, dir, pose, h * 0.16, h * 0.14, h * 0.05, COAT, P.a, h * 0.034, 720);
    // absurd costume: a colander helmet with one antenna
    const s = h / 339;
    shp(g, spline([[x - hw * 1.02, by - hh * 0.84], [x - hw * 0.7, by - hh * 1.08], [x, by - hh * 1.17], [x + hw * 0.7, by - hh * 1.07], [x + hw * 1.02, by - hh * 0.82], [x, by - hh * 0.86]]), { fill: '#b9bcc4', lw: 7, id: 740, shade: (g) => { fl(g, rect(x + hw * 0.45, by - hh * 1.3, hw, hh * 0.5), '#9a9ea8', { boil: 0, id: 743 }); for (let i = 0; i < 4; i++) { const p = cam([x - hw * 0.45 + i * hw * 0.3, by - hh * 1.0 - (i % 2) * 10 * s]); g.fillStyle = INK; g.beginPath(); g.arc(p[0], p[1], 5 * s, 0, TAU); g.fill(); } } });
    ln(g, [[x + hw * 0.1, by - hh * 1.15], [x + hw * 0.3, by - hh * 1.42]], 6, { id: 741 });
    shp(g, ell(x + hw * 0.3, by - hh * 1.46, 13 * s, 13 * s, 14), { fill: P.hat, lw: 6, id: 742 });
    const blink = M.fract(tq / 3.3 + 0.27) < 0.05;
    eyes(g, x - hw * 0.05, by - hh * 0.68, 30 * s, 32 * s, { lids: 0.55 + 0.1 * panic, px: o.look ?? 0.6, py: 0.2, blink, lidCol: P.a, bags: true, id: 750, pr: 4.5 * s });
    mouth(g, x + hw * 0.05, by - hh * 0.42, 50 * s, (o.talk || 0) * 0.5, -0.4, 770);
  }
  // nervous blob: 12 fps jitter that grows with panic, trembling pupils, raised brows, sweat on beats
  function blob(g, xb, fy, h, P, t, c, o = {}) {
    const panic = o.panic || 0, f = Math.floor(t * 12), dir = o.dir || 1;
    const jx = (M.hash(f * 1.3) - 0.5) * (3 + 6 * panic) * 2, jy = (M.hash(f * 2.7 + 5) - 0.5) * (3 + 6 * panic);
    const x = xb + jx, r = h * 0.3, cy = fy - h * 0.15 - r + jy;
    const pose = OPOSE[panic > 0.6 ? 'panic' : o.pose] || OPOSE.fret;
    [-1, 1].forEach((s, k) => {
      limb(g, [[x + s * r * 0.38, cy + r * 0.8], [x + s * r * 0.44, fy - h * 0.03]], h * 0.05, PANTS, 800 + k * 3);
      shp(g, ell(x + s * r * 0.44 + s * h * 0.03, fy - h * 0.025, h * 0.075, h * 0.034, 18), { fill: P.hat, lw: 6, id: 801 + k * 3 });
    });
    shp(g, lump(x, cy, r * 1.05, r, 9, 0.06, 3), { fill: P.b, lw: 7, id: 810, shade: (g) => {
      fl(g, ell(x - r * 1.15, cy + r * 0.2, r * 0.7, r * 0.95, 26), P.bS, { boil: 0.4, id: 811 });
      fl(g, rect(x - r * 1.3, cy + r * 0.42, r * 2.6, r), SHIRT, { boil: 0, id: 812 });
      fl(g, rect(x - r * 1.3, cy + r * 0.42, r * 0.6, r), SHIRTS, { boil: 0, id: 813 });
    } });
    ln(g, [[x - r * 0.98, cy + r * 0.42], [x + r * 0.98, cy + r * 0.42]], 6, { id: 814 });
    shp(g, rr(x + r * 0.22, cy + r * 0.56, r * 0.34, r * 0.26, 6), { fill: SHIRTS, lw: 5, id: 815 });
    arms(g, x, cy + r * 0.45, r * 0.9, dir, pose, h * 0.15, h * 0.13, h * 0.05, SHIRT, P.b, h * 0.036, 820, 0.25 + panic * 0.3);
    const tr = (M.hash(f * 0.7) - 0.5) * 0.5;
    const ex = r * 0.34;
    eyes(g, x, cy - r * 0.3, ex, ex * 1.12, { lids: 0, px: (o.look ?? -0.3) + tr, py: -0.3 + tr, lidCol: P.b, id: 840, pr: ex * 0.13 });
    [-1, 1].forEach((sg, k) => ln(g, [[x + sg * r * 0.15, cy - r * 0.78 - panic * 6], [x + sg * r * 0.66, cy - r * 0.9 - panic * 10]], 6, { id: 860 + k }));
    mouth(g, x, cy + r * 0.12, r * 0.5, 0.35 + 0.65 * Math.max(panic, o.talk || 0), 0.6, 870);
    if (c.beat > 0.25) { const dy = (1 - c.beat) * r * 0.3, sx = x + r * 0.92, sy = cy - r * 0.78 + dy, k = r / 82; shp(g, spline([[sx, sy - 22 * k], [sx + 12 * k, sy + 2 * k], [sx, sy + 14 * k], [sx - 12 * k, sy + 2 * k]]), { fill: EYE, lw: 5, id: 880 }); }
  }

  // ================= worlds: one palette per world =================
  const WORLDS = {
    lab: { tag: '#ffcf6e', crt: '#ffcf6e', duo: { a: '#e7a16a', aS: '#c57d48', b: '#f4d35e', bS: '#d1ac2e', hat: '#ff8a3d' },
      draw(g, t) {
        g.fillStyle = '#a7c3b1'; g.fillRect(0, 0, W, H);
        fl(g, rect(-200, -200, 2400, 330), '#8fae9b', { boil: 0, id: 1 });
        for (let i = 0; i < 9; i++) ln(g, [[-60 + i * 260, 130], [-60 + i * 260, 760]], 4, { line: '#7c9d8a', id: 2 + i });
        shp(g, rr(700, 40, 520, 44, 10), { fill: '#eef6f0', lw: 6, id: 12 });
        // shelf with flasks
        shp(g, rect(1360, 300, 470, 22), { fill: '#b07a4a', lw: 6, id: 13 });
        [['#ff8a3d', 1400], ['#e8e2c8', 1500], ['#f4d35e', 1610], ['#ff8a3d', 1720]].forEach(([col, x], k) => shp(g, spline([[x, 300], [x + 50, 300], [x + 44, 230], [x + 32, 200], [x + 32, 160], [x + 18, 160], [x + 18, 200], [x + 6, 230]]), { fill: col, lw: 6, id: 14 + k }));
        // wall clock
        shp(g, ell(1640, 520, 70, 70, 30), { fill: EYE, lw: 7, id: 20 }); ln(g, [[1640, 520], [1640, 470]], 6, { id: 21 }); ln(g, [[1640, 520], [1676, 530]], 6, { id: 22 });
        // floor + counter
        shp(g, rect(-200, 760, 2400, 600), { fill: '#6c7c75', lw: 6, id: 23 });
        for (let k = 0; k < 3; k++) ln(g, [[-200, 820 + k * 70 + k * k * 14], [2200, 820 + k * 70 + k * k * 14]], 4, { line: '#58665f', id: 24 + k });
        shp(g, rect(-200, 730, 2400, 32), { fill: '#557065', lw: 6, id: 27 });
        shp(g, rect(80, 520, 560, 240), { fill: '#b07a4a', lw: 7, id: 28, shade: (g) => fl(g, rect(80, 520, 560, 40), '#8a5a34', { boil: 0, id: 29 }) });
        for (let i = 0; i < 3; i++) shp(g, rr(110 + i * 180, 590, 150, 140, 10), { fill: '#c08c5a', lw: 5, id: 30 + i });
        // a machine with a sulking face (household junk sci-fi)
        shp(g, rr(140, 300, 300, 220, 22), { fill: '#d9d6c8', lw: 7, id: 34, shade: (g) => fl(g, rect(380, 300, 70, 220), '#b8b4a2', { boil: 0, id: 35 }) });
        shp(g, rr(170, 330, 190, 140, 14), { fill: '#24323a', lw: 6, id: 36 });
        ln(g, [[215, 380], [235, 372]], 5, { line: '#ffcf6e', id: 37 }); ln(g, [[290, 372], [310, 380]], 5, { line: '#ffcf6e', id: 38 }); ln(g, spline([[220, 435], [265, 418], [310, 435]], false, 6), 5, { line: '#ffcf6e', id: 39 });
        shp(g, ell(400, 350, 14, 14, 12), { fill: '#ff8a3d', lw: 5, id: 40 });
      } },
    office: { tag: '#ffd36e', crt: '#ffd36e', duo: { a: '#9fb7c9', aS: '#7d95a8', b: '#e88f6a', bS: '#c86e4b', hat: '#d8443a' },
      draw(g, t, c) {
        g.fillStyle = '#f1e3c6'; g.fillRect(0, 0, W, H);
        fl(g, rect(-200, 470, 2400, 330), '#e2cfa8', { boil: 0, id: 1 });
        ln(g, [[-200, 470], [2200, 470]], 5, { line: '#b89c70', id: 2 });
        shp(g, rect(-200, 780, 2400, 600), { fill: '#8a5a3c', lw: 6, id: 3, shade: (g) => { for (let i = 0; i < 12; i++) fl(g, rect(-200 + i * 220, 780, 6, 600), '#774a2f', { boil: 0, id: 4 + i }); } });
        // filing cabinets
        [[150, 380], [1640, 330]].forEach(([x, y], k) => {
          shp(g, rect(x, y, 200, 780 - y), { fill: '#c9b48f', lw: 7, id: 20 + k * 8, shade: (g) => fl(g, rect(x + 150, y, 60, 800 - y), '#a9946e', { boil: 0, id: 21 + k * 8 }) });
          for (let d = 0; d < 3; d++) { shp(g, rect(x + 18, y + 20 + d * ((780 - y) / 3), 164, (780 - y) / 3 - 34), { fill: '#d8c6a2', lw: 5, id: 22 + k * 8 + d }); ln(g, [[x + 75, y + 50 + d * ((780 - y) / 3)], [x + 125, y + 50 + d * ((780 - y) / 3)]], 6, { id: 25 + k * 8 + d }); }
        });
        // paper towers that tremble on the beat (12 fps jitter)
        const tr = 2 + 7 * c.beat;
        [[420, 14], [560, 20], [1400, 17], [1520, 11]].forEach(([x, n], k) => {
          for (let i = 0; i < n; i++) {
            const jx = (M.hash(Math.floor(t * 12) * 0.31 + i * 7.1 + k) - 0.5) * tr * (i / n) * 2;
            shp(g, rect(x + jx + (M.hash(i + k * 9) - 0.5) * 16, 780 - (i + 1) * 26, 120, 26), { fill: i % 5 === 4 ? '#ece4d2' : WHITE, lw: 4, id: 60 + k * 30 + i });
          }
        });
        // red tape strips coming down
        if (c.cue && c.cue.type === 'lyric') {
          const T0 = 38.6; if (t > T0 && t < 49.2) for (let i = 0; i < 6; i++) {
            const u = (t - T0) * 260 - i * 120, x = 300 + i * 270 + Math.sin(i * 2.1) * 40;
            if (u > 0) { const y = Math.min(u, 760 - 40 * i % 3); shp(g, [[x, -40], [x + 34, -40], [x + 34 + Math.sin(i) * 20, y], [x + Math.sin(i) * 20, y + 18]], { fill: '#d8443a', lw: 5, id: 200 + i }); }
          }
        }
      } },
    ultra: { tag: '#ffd84a', crt: '#ffd84a', duo: { a: '#e8c84a', aS: '#b8952a', b: '#ff9e6b', bS: '#d9774a', hat: '#e8c84a' },
      draw(g, t) {
        bands(g, ['#1e0f3d', '#2a1450', '#3b1f66', '#4f2a85'], 0, 760);
        for (let i = 0; i < 14; i++) { const x = M.hash(i * 3.3) * 1920, y = M.hash(i * 7.7) * 600; const tw = M.fract(t * 0.6 + M.hash(i)) < 0.5 ? 1 : 0.6; star4(g, x, y, 12 * tw, '#ffe9a0'); }
        shp(g, ell(1450, 260, 170, 170, 48), { fill: '#e8c84a', lw: 7, id: 30, shade: (g) => { fl(g, ell(1530, 320, 170, 170, 40), '#b8952a', { boil: 0.4, id: 31 }); fl(g, ell(1390, 210, 34, 26, 16), '#c9a53a', { boil: 0.4, id: 32 }); fl(g, ell(1470, 300, 22, 16, 12), '#c9a53a', { boil: 0.4, id: 33 }); } });
        shp(g, ell(1450, 270, 280, 46, 40), { fill: null, lw: 7, id: 34 });
        shp(g, lump(330, 300, 90, 60, 8, 0.12, 4), { fill: '#6b3fa8', lw: 6, id: 35 });
        shp(g, hills(-200, 2200, 800, 90, 10, 2), { fill: '#2a1450', lw: 7, id: 36, shade: (g) => fl(g, hills(-200, 2200, 860, 60, 10, 5), '#1e0f3d', { boil: 0.3, id: 37 }) });
      } },
    orange: { tag: '#2b9c98', crt: '#ffb862', duo: { a: '#fff1d6', aS: '#e3cfa6', b: '#2b9c98', bS: '#1f7a77', hat: '#ff7a2f' },
      draw(g, t, c) {
        bands(g, ['#ff7a2f', '#ff8c3f', '#ffa250', '#ffb862'], 0, 720);
        shp(g, ell(1500, 260, 120, 120, 40), { fill: '#fff1d6', lw: 7, id: 30 });
        shp(g, hills(-200, 2200, 640, 120, 8, 1), { fill: '#3fb3ae', lw: 7, id: 31 });
        shp(g, hills(-200, 2200, 800, 110, 9, 4), { fill: '#2b9c98', lw: 7, id: 32, shade: (g) => fl(g, hills(-200, 2200, 860, 80, 9, 7), '#1f7a77', { boil: 0.3, id: 33 }) });
        // cream mushroom towers that bounce on downbeats
        const sq = 1 - 0.1 * c.down;
        [[260, 760, 1], [1680, 740, 1.2], [1180, 640, 0.6]].forEach(([x, y, s], k) => {
          ln(g, [[x, y], [x, y - 220 * s * sq]], 26 * s, { line: INK, id: 40 + k * 4 }); ln(g, [[x, y], [x, y - 220 * s * sq]], 14 * s, { line: '#fff1d6', id: 41 + k * 4, boil: 0.5 });
          shp(g, [...spline([[x - 120 * s, y - 220 * s * sq], [x, y - 330 * s * sq], [x + 120 * s, y - 220 * s * sq]], false, 8)], { fill: '#fff1d6', lw: 7, id: 42 + k * 4, shade: (g) => fl(g, ell(x + 30 * s, y - 270 * s * sq, 26 * s, 18 * s, 12), '#2b9c98', { boil: 0.3, id: 43 + k * 4 }) });
        });
      } },
    gum: { tag: '#ffd1da', crt: '#ff8fa6', duo: { a: '#fbf6ec', aS: '#d9d0c0', b: '#ffd166', bS: '#e0ac36', hat: '#c3122f' },
      draw(g, t, c) {
        bands(g, ['#8f0c22', '#a30f27', '#c3122f', '#d8283f'], 0, 700);
        // teeth pillars (top and bottom jaws) chomp on downbeats
        const ch = 30 * c.down;
        for (let i = 0; i < 7; i++) { const x = 60 + i * 290; shp(g, rr(x, -60, 210, 260 + ch, 60), { fill: '#fbf6ec', lw: 7, id: 30 + i, shade: (g) => fl(g, rect(x + 150, -60, 70, 330), '#d9d0c0', { boil: 0, id: 40 + i }) }); }
        shp(g, hills(-200, 2200, 760, 60, 12, 3), { fill: '#ff8fa6', lw: 7, id: 50, shade: (g) => fl(g, hills(-200, 2200, 830, 40, 12, 8), '#e46b86', { boil: 0.3, id: 51 }) });
      } },
    jelly: { tag: '#b8f03c', crt: '#b8f03c', duo: { a: '#52e0a0', aS: '#2fb57a', b: '#ffe36b', bS: '#e0bf38', hat: '#ff4f9a' },
      draw(g, t, c) {
        bands(g, ['#ff4f9a', '#ff6fae', '#ff86bc', '#ff9bcb'], 0, 740);
        shp(g, hills(-200, 2200, 800, 70, 10, 6), { fill: '#d23a7e', lw: 7, id: 30 });
        // lime jelly cubes, squash on beats
        [[220, 800, 200], [520, 800, 130], [1380, 800, 160], [1650, 800, 230]].forEach(([x, y, s], k) => {
          const q = 1 - 0.08 * c.beat, hw = s * (2 - q) / 2, hh = s * q;
          shp(g, rr(x - hw, y - hh, hw * 2, hh, s * 0.22), { fill: '#b8f03c', lw: 7, id: 40 + k * 3, shade: (g) => { fl(g, rect(x + hw * 0.45, y - hh, hw, hh), '#86c21e', { boil: 0, id: 41 + k * 3 }); fl(g, rr(x - hw * 0.7, y - hh * 0.85, hw * 0.35, hh * 0.18, 8), '#efffc0', { boil: 0.3, id: 42 + k * 3 }); } });
        });
      } },
    desert: { tag: '#ffd27a', crt: '#ffd27a', duo: { a: '#ff7b5c', aS: '#d9583c', b: '#f4f1e6', bS: '#cfcabb', hat: '#1d4fb8' },
      draw(g, t, c) {
        bands(g, ['#173f99', '#1d4fb8', '#2f6bd8', '#4a86ea'], 0, 720);
        shp(g, ell(380, 230, 90, 90, 30), { fill: '#ffe9b0', lw: 7, id: 30 });
        shp(g, hills(-200, 2200, 700, 90, 7, 9), { fill: '#f0c56a', lw: 7, id: 31 });
        shp(g, hills(-200, 2200, 820, 80, 8, 2), { fill: '#e9b44c', lw: 7, id: 32, shade: (g) => fl(g, hills(-200, 2200, 880, 60, 8, 6), '#c48c2a', { boil: 0.3, id: 33 }) });
        // colander satellite dishes, they tilt on downbeats
        [[300, 760], [1620, 740], [1150, 690]].forEach(([x, y], k) => {
          const a = -0.5 + 0.25 * Math.sin(Math.floor(c.beatIdx / 4) * 1.9 + k);
          ln(g, [[x, y], [x, y - 170]], 8, { id: 40 + k * 3 });
          const dx = Math.cos(a) * 90, dy = Math.sin(a) * 90;
          shp(g, [[x - dx, y - 170 - dy], ...spline([[x - dx, y - 170 - dy], [x - dy * 0.6, y - 170 + dx * 0.6], [x + dx, y - 170 + dy]], false, 8).slice(1)], { fill: '#7a3b1e', lw: 7, id: 41 + k * 3 });
        });
      } },
    night: { tag: '#e8e6dc', crt: '#e8e6dc', duo: { a: '#8fd0a8', aS: '#6aad85', b: '#f3a6c8', bS: '#d27fa6', hat: '#e8e6dc' },
      draw(g, t, c) {
        bands(g, ['#1a2340', '#1f2a48', '#2c3a5e', '#3d5080', '#5f78a8'], 0, 760);
        for (let i = 0; i < 18; i++) { const x = M.hash(i * 5.3) * 1920, y = M.hash(i * 2.9) * 520; const on = (c.beatIdx + i) % 6 === 0 ? 1.4 : 1; star4(g, x, y, 9 * on, '#e8e6dc'); }
        shp(g, ell(1520, 220, 110, 110, 40), { fill: '#e8e6dc', lw: 7, id: 30, shade: (g) => { fl(g, ell(1580, 250, 110, 110, 40), '#c3c0b4', { boil: 0.4, id: 31 }); fl(g, ell(1490, 190, 22, 16, 12), '#cfccc0', { boil: 0.3, id: 32 }); } });
        // skyline
        let x = -60; for (let i = 0; i < 14; i++) { const w = 120 + M.hash(i * 1.7) * 90, h = 160 + M.hash(i * 4.1) * 300; shp(g, rect(x, 800 - h, w, h + 400), { fill: i % 2 ? '#6b7487' : '#8a93a6', lw: 6, id: 40 + i, shade: (g) => { for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) if (M.hash(i * 9 + r * 3 + q + Math.floor(c.beatIdx / 8)) > 0.5) { const p = cam([x + 24 + q * (w / 2 - 10), 800 - h + 30 + r * 60]); g.fillStyle = '#ffe9a0'; g.fillRect(p[0], p[1], 26 * CAM.s, 30 * CAM.s); } } }); x += w + 10; }
        shp(g, rect(-200, 800, 2400, 500), { fill: '#2c3a5e', lw: 6, id: 70 });
      } },
    mint: { tag: '#ff6f61', crt: '#ff8f84', duo: { a: '#ffe08a', aS: '#e0bb52', b: '#7a5cff', bS: '#5a3fd6', hat: '#ff6f61' },
      draw(g, t, c) {
        bands(g, ['#86dcb8', '#9be3c4', '#b4ecd3', '#c8f2de'], 0, 740);
        shp(g, hills(-200, 2200, 800, 100, 9, 3), { fill: '#ff6f61', lw: 7, id: 30, shade: (g) => fl(g, hills(-200, 2200, 870, 70, 9, 7), '#d9503f', { boil: 0.3, id: 31 }) });
        // coral blob trees that wobble on downbeats
        [[200, 720, 1], [1720, 720, 1.2], [1300, 700, 0.7]].forEach(([x, y, s], k) => {
          ln(g, [[x, y], [x + 10 * c.down * s, y - 200 * s]], 22 * s, { line: INK, id: 40 + k * 3 }); ln(g, [[x, y], [x + 10 * c.down * s, y - 200 * s]], 10 * s, { line: '#d9503f', id: 41 + k * 3 });
          shp(g, lump(x + 10 * c.down * s, y - 270 * s, 120 * s, 90 * s * (1 + 0.06 * c.down), 9, 0.14, k * 4), { fill: '#ff6f61', lw: 7, id: 42 + k * 3 });
        });
      } },
    clone: { tag: '#3b1f66', crt: '#e8d84a', duo: { a: '#ff6aa8', aS: '#d9468a', b: '#4fd1ff', bS: '#2aa9d6', hat: '#3b1f66' },
      draw(g, t, c) {
        bands(g, ['#e8d84a', '#efe066', '#f3e57f', '#f6ea98'], 0, 760);
        // inverted checker floor
        shp(g, rect(-200, 760, 2400, 600), { fill: '#3b1f66', lw: 7, id: 30, shade: (g) => { for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) if ((i + j + Math.floor(c.beatIdx / 2)) % 2) fl(g, rect(-200 + i * 180, 760 + j * 90, 180, 90), '#2a1450', { boil: 0, id: 31 + i * 4 + j }); } });
        // purple pylons
        [[180, 760], [1700, 760], [1320, 760]].forEach(([x, y], k) => shp(g, [[x - 70, y], [x, y - 360 + 30 * c.down], [x + 70, y]], { fill: '#5b34a0', lw: 7, id: 100 + k, shade: (g) => fl(g, [[x, y - 360], [x + 70, y], [x + 90, y]], '#3b1f66', { boil: 0, id: 110 + k }) }));
      } },
  };
  const CTA_BG = ['#140c24', '#1b1230', '#22163a', '#2a1b48'];

  // ================= segments: who/where at each time =================
  const LEAD = 0.28;
  const SEG = [];
  // world per lyric line: by section, moving on as the film progresses (thresholds are fractions of the duration, so any
  // length works); sections the map does not know (narration, none) cycle through the worlds line by line
  // (the fractions are the original tuning, written as seconds of its 216.8 s timeline)
  const DUR = TL.duration || 1, fr = (t) => t / DUR;
  const CYCLE = ['office', 'jelly', 'orange', 'night', 'desert', 'mint', 'gum', 'ultra'];
  let lineN = 0; const LINEIDX = new Map();
  const lyricWorld = (cue, li) => {
    const t = cue.lines[li].t0, u = fr(t);
    if (cue.section === 'verse') return u < 60 / 216.8 ? 'office' : u < 110 / 216.8 ? 'jelly' : 'desert';
    if (cue.section === 'pre') return 'ultra';
    if (cue.section === 'chorus') return u < 100 / 216.8 ? 'orange' : 'mint';
    if (cue.section === 'call') return 'gum';
    if (cue.section === 'bridge') return 'night';
    if (cue.section === 'outro') return u < 190 / 216.8 ? 'clone' : 'lab';
    const k = cue.lines[li]; if (!LINEIDX.has(k)) LINEIDX.set(k, lineN++);
    return CYCLE[LINEIDX.get(k) % CYCLE.length];
  };
  const FACTW = ['night', 'clone', 'jelly', 'mint'];
  MAIN.forEach((cue) => {
    if (cue.type === 'lyric') cue.lines.forEach((l, li) => SEG.push({ t0: li === 0 ? cue.t0 : Math.max(cue.t0, l.t0 - LEAD), world: lyricWorld(cue, li), cue, li, kind: 'lyric' }));
    else if (cue.type === 'facts') cue.items.forEach((it, k) => SEG.push({ t0: k === 0 ? cue.t0 : it.t - 0.06, world: FACTW[k % 4], cue, li: k, kind: 'facts' }));
    else if (cue.type === 'fact') {
      const prev = SEG[SEG.length - 1], nx = MAIN[MAIN.indexOf(cue) + 1];
      const w = fr(cue.t0) < 13 / 216.8 ? 'lab' : fr(cue.t0) > 189 / 216.8 ? 'lab' : nx && nx.type === 'lyric' ? lyricWorld(nx, 0) : prev ? prev.world : 'lab';
      SEG.push({ t0: cue.t0, world: w, cue, li: 0, kind: 'fact' });
    } else SEG.push({ t0: cue.t0, world: cue.type === 'cta' ? 'cta' : 'lab', cue, li: 0, kind: cue.type });
  });
  SEG.sort((a, b) => a.t0 - b.t0);
  SEG.forEach((s, i) => { s.i = i; s.t1 = SEG[i + 1] ? SEG[i + 1].t0 : TL.duration; });
  const segAt = (t) => { let k = 0; for (let i = 0; i < SEG.length; i++) if (SEG[i].t0 <= t) k = i; return SEG[k]; };
  // layout per segment: which side the portal sits on (the two-shot), camera framing
  const CAMS = [{ s: 1, x: 0, y: 0 }, { s: 1.22, x: 0, y: -40 }, { s: 1.45, x: 0, y: -90 }, { s: 1.12, x: 0, y: -20 }];
  function layoutOf(seg) {
    const sec = seg.cue.section;
    const centre = seg.kind === 'lyric' && (sec === 'chorus' || sec === 'call' || sec === 'outro');
    const side = (seg.i % 2) ? 1 : -1; // -1 portal left, +1 portal right
    const ci = Math.floor(M.hash(seg.i * 3.7) * 4);
    if (seg._close == null) seg._close = !centre && seg.kind === 'lyric' && (sec === 'verse' || sec === 'pre' || sec === 'bridge') && seg.i % 3 === 2 && !CAPS.some((cp) => cp.t0 - 0.3 < seg.t1 && cp.t1 + 0.1 > seg.t0);
    return { centre, side, close: seg._close, cam: CAMS[seg.kind === 'fact' ? 2 : ci] };
  }

  function setCam(seg, c, k) {
    const L = layoutOf(seg), lt = c.t - seg.t0, sec = seg.cue.section;
    let s = L.cam.s * (1 + 0.012 * lt), x = L.cam.x, y = L.cam.y;
    if (sec === 'bridge') s = L.cam.s * (1 + 0.03 * lt); // very slow push-in on a still two-shot
    if (sec === 'chorus' || sec === 'outro' || sec === 'call') s *= 1 + 0.035 * c.down; // punch on downbeats
    // tight close-up + short shake on downbeats in choruses
    if (sec === 'chorus' && c.down > 0.5) { x += (M.hash(Math.floor(c.t * 24)) - 0.5) * 14; y += (M.hash(Math.floor(c.t * 24) + 3) - 0.5) * 10; }
    CAM = { s, x, y, cx: 960 + L.side * 300, cy: 600 };
  }
  function drawWorld(g, name, seg, c) {
    if (name === 'cta') { bands(g, CTA_BG, 0, 1080); for (let i = 0; i < 16; i++) { const x = M.hash(i * 5.1) * 1920, y = M.hash(i * 3.7) * 1000; const on = (c.beatIdx + i) % 5 === 0 ? 1.4 : 1; star4(g, x, y, 9 * on, '#fff4dc'); } return; }
    setCam(seg, c);
    WORLDS[name].draw(g, c.t, c);
    CAM = ID;
  }
  // portal position per segment (screen space)
  function portalOf(seg, c) {
    const L = layoutOf(seg), sec = seg.cue.section;
    if (seg.kind === 'title') return { x: 1550, y: 430, r: 140 };
    if (seg.kind === 'cta') return { x: 360, y: 560, r: 210, dim: 0.55 };
    if (seg.kind === 'fact' || seg.kind === 'facts') return { x: 235, y: 310, r: 100 };
    if (L.centre) return { x: 960, y: 735, r: sec === 'call' ? 215 : 190 };
    return { x: L.side < 0 ? 370 : 1550, y: 420, r: 150 };
  }

  // ================= swirl wipe through the travel device =================
  function swirl(g, cx, cy, R, t) {
    if (R < 2) return;
    g.save();
    const P = path(boilPts(resample(ell(cx, cy, R, R, 64), true, 9), true, 2.5, BF * 23.7), true);
    g.fillStyle = PORT.rim; g.fill(P); g.save(); g.clip(P);
    for (let k = 0; k < 6; k++) {
      const p1 = [], p2 = [];
      for (let j = 0; j <= 24; j++) { const u = j / 24, r = R * 1.05 * (1 - u), a = k / 6 * TAU + u * 4.2 + t * 7; p1.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); const a2 = a + 0.5 * (1 - u * 0.7); p2.push([cx + Math.cos(a2) * r, cy + Math.sin(a2) * r]); }
      g.fillStyle = k % 2 ? PORT.a : PORT.b; g.fill(path([...p1, ...p2.reverse()], true));
    }
    g.fillStyle = PORT.core; g.beginPath(); g.arc(cx, cy, R * 0.16, 0, TAU); g.fill();
    g.restore();
    g.lineWidth = 10; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(P);
    g.restore();
  }

  // ================= background: world + portal + duo + wipe =================
  function bg(g, c) {
    BF = Math.floor(c.t * 12 + 1e-6) % 3; SID = 0; CAM = ID;
    const t = c.t; let seg = segAt(t);
    g.fillStyle = '#a7c3b1'; g.fillRect(0, 0, W, H);
    drawWorld(g, seg.world, seg, c);
    const sec = seg.cue.section, P = portalOf(seg, c), lt = t - seg.t0;
    const firstOfWorld = seg.i === 0 || SEG[seg.i - 1].world !== seg.world;
    let open = 1;
    if (seg.i === 0) open = 1; // the opening world is already there on frame 0 (nothing to travel from)
    else if (firstOfWorld || seg.kind !== 'lyric' || layoutOf(seg).side !== layoutOf(SEG[seg.i - 1]).side) open = backOpen(lt + 0.05);
    if (seg.kind === 'facts') open = backOpen(lt + 0.12);
    const hot = sec === 'chorus' || sec === 'call' || sec === 'outro';
    const R = P.r * (1 + (hot ? 0.06 : 0.03) * c.beat);
    if (hot && open > 0.5) { g.fillStyle = PORT.glow + '0.06)'; g.fillRect(0, 0, W, H); }
    const LO = layoutOf(seg);
    if (!(seg.kind === 'lyric' && LO.close)) portal(g, P.x, P.y, R, t, { open, spin: hot ? 1.8 : 1, dim: P.dim ?? 1 });
    // the duo: full-body two-shot by the portal (feet stay above the caption band), or a reaction close-up
    const D = WORLDS[seg.world] ? WORLDS[seg.world].duo : WORLDS.lab.duo;
    const panic = hot ? 0.5 + 0.5 * c.down : seg.kind === 'facts' ? 0.8 : sec === 'pre' ? 0.3 : 0;
    const talk = c.energy > 0.5 ? (Math.floor(t * 12) % 2) * 0.6 : 0;
    const FY = 868;
    if (seg.kind === 'lyric' && LO.close) {
      const x = LO.side < 0 ? 370 : 1550, dir = LO.side < 0 ? 1 : -1;
      if (Math.floor(seg.i / 3) % 2 === 0) bean(g, x, 1240, 1300, D, t, c, { pose: 'deadpan', dir, look: dir * 0.9, talk, panic });
      else blob(g, x, 1005, 1000, D, t, c, { pose: 'fret', dir, look: dir * 0.9, panic: panic + 0.2 });
    } else if (seg.kind === 'lyric' && !LO.centre) {
      const dir = LO.side < 0 ? 1 : -1;
      const xa = LO.side < 0 ? 185 : 1735, xb = LO.side < 0 ? 560 : 1360;
      bean(g, xa, FY, 450, D, t, c, { pose: BPOSES[seg.i % 4], dir, look: dir * 0.8, talk, panic });
      blob(g, xb, FY, 380, D, t, c, { pose: OPOSES[(seg.i + 1) % 4], dir, look: dir * 0.8, panic });
    } else if (seg.kind === 'lyric') {
      bean(g, 560, FY, 390, D, t, c, { pose: panic > 0.7 ? 'shrug' : 'point', dir: 1, look: 0.8, talk, panic });
      blob(g, 1360, FY, 340, D, t, c, { pose: 'wave', dir: -1, look: -0.8, panic });
    } else if (seg.kind === 'title') {
      bean(g, 1400, FY, 440, D, t, c, { pose: seg.cue.t0 > 1 ? 'point' : 'deadpan', dir: -1, look: -0.8, panic: seg.cue.t0 > 1 ? 0.25 : 0 });
      blob(g, 1705, FY, 360, D, t, c, { pose: 'wave', dir: -1, look: -0.8, panic: seg.cue.t0 > 1 ? 0.25 : 0 });
    }
    // swirl wipe at every jump between worlds
    for (const s of SEG) {
      if (s.i === 0 || SEG[s.i - 1].world === s.world) continue;
      const ts = s.t0, dt = t - ts;
      if (dt < -0.22 || dt > 0.24) continue;
      const Pn = dt < 0 ? portalOf(SEG[s.i - 1], c) : portalOf(s, c);
      const RR = dt < 0 ? M.ease.inCubic(M.map(dt, -0.22, 0)) * 2300 : (1 - M.ease.outCubic(M.map(dt, 0, 0.24))) * 2300;
      swirl(g, Pn.x, Pn.y, RR, t);
    }
  }

  // ================= terminal tag (VT323), typed in, coloured per world =================
  function tag(g, str, lt, col, x = MG + 14, y = MG + 8) {
    if (!str) return;
    const size = Math.min(66, M.fit(g, str, W - MG - x - 110, { family: VT, weight: 400 }, 44, 66)), n = Math.min(str.length, Math.floor(Math.max(0, lt - 0.1) * 32));
    const full = meas(g, str, size, VT, 400, 0.02), w = full + 80, h = 92 * size / 66;
    shp(g, rr(x, y, w, h, 14), { fill: '#141019', lw: 6, id: 7000 });
    const s = str.slice(0, n);
    g.font = `400 ${size}px "${VT}"`; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    if ('letterSpacing' in g) g.letterSpacing = (0.02 * size) + 'px';
    g.fillStyle = col; g.fillText(s, x + 32, y + h * 0.72);
    const cw = g.measureText(s).width;
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    if (n < str.length || Math.floor(lt * 4) % 2 === 0) { g.fillStyle = col; g.fillRect(x + 34 + cw, y + h * 0.24, 24 * size / 66, h * 0.54); }
  }

  // ================= cues =================
  function titleLetters(g, str, cx, y, size, lt, o = {}) {
    // chunky block letters: cream, ink outline, hard magenta offset shadow, popped on 12 fps steps
    const k = o.instant ? 3 : popK(lt, 0), st = k < 0 ? null : POP[k];
    if (!st) return;
    g.save(); g.translate(cx, y); g.scale(st[0] * st[1], st[0] * st[2]);
    ttext(g, str, 0, size * 0.36, { size, family: AB, weight: 400, align: 'center', color: CREAM, ow: Math.max(7, size * 0.07), sh: size * 0.07, shCol: '#e2407a', tracking: 0.01 });
    g.restore();
  }
  function orbit(g, cx, cy, rx, ry, t, front, part) {
    const a0 = front ? 0 : Math.PI, P = []; const tilt = -0.12;
    for (let i = 0; i <= 40; i++) { const a = a0 + i / 40 * Math.PI * part; const x = Math.cos(a) * rx, y = Math.sin(a) * ry; P.push([cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)]); }
    ln(g, P, 16, { id: front ? 7100 : 7101 }); ln(g, P, 7, { line: PORT.a, id: front ? 7102 : 7103, boil: 0.6 });
    // a tiny planet flies around the ring (on ones)
    const a = t * 1.9; const on = Math.sin(a) > 0;
    if (on === front) { const x = Math.cos(a) * rx, y = Math.sin(a) * ry; const px = cx + x * Math.cos(tilt) - y * Math.sin(tilt), py = cy + x * Math.sin(tilt) + y * Math.cos(tilt); shp(g, ell(px, py, 18, 18, 14), { fill: '#ffcf6e', lw: 6, id: front ? 7104 : 7105 }); }
  }
  // title lettering in lines: one line if it fits at full size, else the tuned two-line split (last two words below),
  // else an even word wrap at the largest size whose block fits maxH (never below 72 px; then more lines)
  function blockLines(g, text, maxW, big, maxH) {
    const words = String(text || '').split(/\s+/).filter(Boolean), F = { family: AB, weight: 400 };
    if (!words.length) return { lines: [], size: big };
    const one = Math.min(big, M.fit(g, words.join(' '), maxW, F, 70, 170));
    if (one >= big - 0.5 || words.length === 1) return { lines: [words.join(' ')], size: Math.max(one, 70) };
    let two = [words.slice(0, words.length - 2).join(' '), words.slice(-2).join(' ')];
    if (!two[0]) { const h = Math.ceil(words.length / 2); two = [words.slice(0, h).join(' '), words.slice(h).join(' ')]; }
    const s2 = Math.min(big, ...two.map((l) => M.fit(g, l, maxW, F, 70, 170)));
    if (s2 >= 100) return { lines: two, size: s2 };
    for (let size = 130; size >= 72; size -= 4) {
      const L = M.wrap(g, words.join(' '), maxW, { size, ...F });
      if (L.every((l) => meas(g, l, size, AB, 400) <= maxW) && L.length * size * 1.08 <= maxH) return { lines: L, size };
    }
    return { lines: M.wrap(g, words.join(' '), maxW, { size: 72, ...F }), size: 72 };
  }
  function titleCue(g, cue, c) {
    const { t, lt } = c, first = cue.t0 < 1;
    const col = WORLDS.lab.tag;
    tag(g, cue.kicker, first ? lt + 2 : lt, col);
    const maxW = 1080;
    // subtitle first (wrapped, shrinks a little when long), so the lettering knows how much height it may use
    let sz = 62, lines2 = [];
    if (cue.sub) { for (; sz > 46; sz -= 4) { lines2 = M.wrap(g, cue.sub, maxW, { size: sz, family: FR, weight: 700 }); if (lines2.length <= 2) break; } lines2 = M.wrap(g, cue.sub, maxW, { size: sz, family: FR, weight: 700 }); }
    const subH = lines2.length ? 126 + (lines2.length - 1) * sz * 1.18 + sz * 0.3 : 0;
    const topY = cue.kicker ? MG + 120 : MG;
    const { lines, size } = blockLines(g, cue.text, maxW, 150, H - MG - topY - 40 - subH);
    const lh = size * 1.08, cx = 720;
    const blockH = lines.length * lh, rx = Math.min(640, Math.max(...lines.map((l) => meas(g, l, size, AB, 400))) / 2 + 110), ry = blockH * 0.5 + 50;
    // the block sits on y 330 (one or two lines, as tuned); taller blocks grow upward, but stay below the tag and above the bottom margin
    let cy0 = 330 - Math.max(0, lines.length - 2) * lh * 0.5;
    const over = cy0 + (lines.length - 1) * lh + (subH ? lh * 0.5 + subH : size * 0.3) - (H - MG);
    if (over > 0) cy0 -= over;
    if (lines.length > 2 || over > 0) cy0 = Math.max(cy0, topY + size * 0.75);
    const hit = first ? 0 : 0.0;
    const ringP = first ? 1 : M.e(lt, 0.15, 0.6, M.ease.outCubic);
    const cyc = cy0 + (lines.length - 1) * lh / 2;
    orbit(g, cx, cyc, rx, ry, t, false, ringP);
    lines.forEach((l, i) => titleLetters(g, l, cx, cy0 + i * lh, size, lt - hit - i * 0.08, { instant: first }));
    orbit(g, cx, cyc, rx, ry, t, true, ringP);
    // twinkling four-point stars on beats
    [[cx - rx - 40, cy0 - 80], [cx + rx + 30, cy0 + 40], [cx + rx * 0.6, cy0 - 150]].forEach(([x, y], k) => star4(g, x, y, 16 + 10 * ((c.beatIdx + k) % 3 === 0 ? c.beat : 0), CREAM));
    if (cue.sub) {
      const k = first ? 3 : popK(lt, 0.45); if (k >= 0) {
        const sy = cyc + ry + 76, st = POP[k];
        g.save(); g.translate(cx, sy); g.scale(st[1], st[2]);
        lines2.forEach((l, i) => ttext(g, l, 0, i * sz * 1.18, { size: sz, align: 'center', ow: 8 }));
        g.restore();
      }
    }
    // exit: squash into a line (faster than the entrance)
  }

  function lyricCue(g, cue, c) {
    const { t } = c;
    let li = 0; cue.lines.forEach((l, i) => { if (l.t0 - LEAD <= t) li = i; });
    const line = cue.lines[li]; const seg = SEG.find((s) => s.cue === cue && s.li === li) || segAt(t);
    const L = layoutOf(seg), sec = cue.section;
    const cap = capAt(t);
    // region
    let x0, x1, ymid;
    if (L.centre) { x0 = MG + 40; x1 = W - MG - 40; ymid = 285; }
    else if (L.side < 0) { x0 = 720; x1 = W - MG; ymid = 420; }
    else { x0 = MG; x1 = 1200; ymid = 420; }
    const maxW = x1 - x0, cx = (x0 + x1) / 2;
    const key = 'lay2' + (L.centre ? 'c' : 's');
    if (!line[key]) {
      let size = L.centre ? 156 : 146, lay;
      for (; size >= 112; size -= 6) { lay = M.layoutWords(g, line.words, { size, family: FR, weight: 700, maxW, lineH: 1.16, align: 'center' }); if (lay.rows <= (L.centre && size > 124 ? 2 : 3) && lay.every((w) => w.width <= maxW)) break; }
      line[key] = { size: Math.max(size, 112), lay };
    }
    const { size, lay } = line[key];
    let yTop = ymid - lay.height / 2 + size * 0.8;
    const bottom = yTop + (lay.rows - 1) * size * 1.16 + size * 0.25;
    const limit = L.centre ? 470 : cap ? H - 230 : H - MG - 20;
    if (bottom > limit) yTop -= bottom - limit;
    if (yTop - size * 0.8 < MG) yTop = MG + size * 0.8;
    // exit: sucked into the portal (stretching toward its centre) when there is a gap before the next line
    const next = cue.lines[li + 1], P = portalOf(seg, c);
    const gapEnd = next ? next.t0 - LEAD : cue.t1;
    let suck = 0; if (t > line.t1 && gapEnd - line.t1 > 0.12) suck = M.ease.inCubic(M.map(t, line.t1, line.t1 + Math.min(0.2, gapEnd - line.t1)));
    if (suck >= 0.999) return;
    const ow = Math.max(9, size * 0.085);
    for (const w of lay) {
      const ts = w.s - 0.06, k = popK(t, ts);
      let x = cx + w.x + w.width / 2, y = yTop + w.y;
      const hero = HERO.test(w.w);
      g.save();
      if (suck > 0) { x = M.lerp(x, P.x, suck); y = M.lerp(y, P.y, suck); g.translate(x, y); const sc = 1 - suck * 0.9; g.scale(sc * (1 - suck * 0.3), sc * (1 + suck * 0.6)); }
      else g.translate(x, y);
      if (k < 0) {
        // unsung words are not drawn (no ghost preview over busy props)
      } else {
        const st = POP[k];
        g.translate(0, -size * 0.32); g.scale(st[0] * st[1], st[0] * st[2]); g.translate(0, size * 0.32);
        ttext(g, w.w, 0, 0, { size, align: 'center', color: hero ? PORT.hero : WHITE, ow, sh: size * 0.06 });
      }
      g.restore();
    }
  }

  // ================= fact: insert close-up of a junk-tech CRT gadget =================
  function crt(g, x, y, w, h, body, bodyS, lt, t, c) {
    const pop = M.ease.outBack(M.map(lt, 0, 0.3));
    const sy = 0.2 + 0.8 * pop;
    const cy = y + h;
    const T = (p) => p.map((q) => [x + w / 2 + (q[0] - x - w / 2) * (0.9 + 0.1 * pop), cy + (q[1] - cy) * sy]);
    // antenna (wobbles on downbeats)
    const wob = 30 * c.down;
    ln(g, T([[x + w * 0.45, y], [x + w * 0.32 - wob, y - 110]]), 7, { id: 8000 }); ln(g, T([[x + w * 0.55, y], [x + w * 0.7 + wob, y - 120]]), 7, { id: 8001 });
    shp(g, T(ell(x + w * 0.32 - wob, y - 116, 14, 14, 12)), { fill: '#ff8a3d', lw: 6, id: 8002 }); shp(g, T(ell(x + w * 0.7 + wob, y - 126, 14, 14, 12)), { fill: '#ff8a3d', lw: 6, id: 8003 });
    // legs
    ln(g, T([[x + 120, y + h], [x + 90, y + h + 60]]), 10, { id: 8004 }); ln(g, T([[x + w - 120, y + h], [x + w - 90, y + h + 60]]), 10, { id: 8005 });
    shp(g, T(rr(x, y, w, h, 46)), { fill: body, lw: 8, id: 8006, shade: (g) => fl(g, T(rect(x + w - 150, y, 160, h)), bodyS, { boil: 0, id: 8007 }) });
    // knobs
    for (let i = 0; i < 2; i++) { shp(g, T(ell(x + w - 78, y + 110 + i * 120, 30, 30, 16)), { fill: '#d9d6c8', lw: 6, id: 8008 + i }); ln(g, T([[x + w - 78, y + 110 + i * 120], [x + w - 78 + Math.cos(i * 2 + c.beatIdx * 0.5) * 22, y + 110 + i * 120 + Math.sin(i * 2 + c.beatIdx * 0.5) * 22]]), 5, { id: 8010 + i }); }
    const scr = T(rr(x + 40, y + 36, w - 190, h - 72, 40));
    shp(g, scr, { fill: '#121a20', lw: 7, id: 8012 });
    return { sx: x + 40, sy: y + 36, sw: w - 190, sh: h - 72, ready: pop > 0.95 };
  }
  const SCAN = (() => { const cv = document.createElement('canvas'); cv.width = 8; cv.height = 6; const x = cv.getContext('2d'); x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, 0, 8, 2); return cv; })();
  function bigReadout(g, str, S, lt, col, c) {
    const n = Math.min(str.length, Math.floor(Math.max(0, lt) * 24) + 1);
    const size = Math.min(330, M.fit(g, str, S.sw - 110, { family: VT, weight: 400 }, 110, 330));
    g.save(); g.beginPath(); g.roundRect(S.sx + 6, S.sy + 6, S.sw - 12, S.sh - 12, 34); g.clip();
    g.font = `400 ${size}px "${VT}"`; g.textAlign = 'left'; g.textBaseline = 'middle';
    const full = g.measureText(str).width, x = S.sx + S.sw / 2 - full / 2;
    g.fillStyle = col; g.fillText(str.slice(0, n), x, S.sy + S.sh / 2 + size * 0.04);
    if (n < str.length || Math.floor(lt * 4) % 2 === 0) { const cw = g.measureText(str.slice(0, n)).width; g.fillRect(x + cw + 8, S.sy + S.sh / 2 - size * 0.3, size * 0.28, size * 0.56); }
    g.fillStyle = g.createPattern(SCAN, 'repeat'); g.fillRect(S.sx, S.sy, S.sw, S.sh);
    // a flat, hard-edged glass highlight (no gradient)
    g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.moveTo(S.sx, S.sy); g.lineTo(S.sx + S.sw * 0.42, S.sy); g.lineTo(S.sx + S.sw * 0.2, S.sy + S.sh); g.lineTo(S.sx, S.sy + S.sh); g.fill();
    g.restore();
  }
  function factBlock(g, cue, it, lt, wname, c, kicker) {
    const Wd = WORLDS[wname] || WORLDS.lab;
    tag(g, kicker, c.lt, Wd.tag === '#3b1f66' ? '#e8d84a' : Wd.tag);
    const S = crt(g, 470, 220, 1360, 470, Wd.duo.a, Wd.duo.aS, lt, c.t, c);
    if (lt > 0.18) bigReadout(g, it.big, S, lt - 0.18, Wd.crt, c);
    const k = popK(lt, 0.35);
    if (k >= 0 && it.label) {
      const st = POP[k]; g.save(); g.translate(1190, 850); g.scale(st[1], st[2]);
      const sz = Math.min(58, M.fit(g, it.label, 1080, { family: FR, weight: 700 }, 34, 58));
      ttext(g, it.label, 0, 0, { size: sz, align: 'center', ow: 8 }); g.restore();
    }
    const k2 = popK(lt, 0.6);
    if (k2 >= 0 && it.note) { const st = POP[k2]; g.save(); g.translate(1190, 940); g.scale(st[1], st[2]); ttext(g, it.note, 0, 0, { size: Math.min(48, M.fit(g, it.note, 1080, { family: FR, weight: 700 }, 34, 48)), weight: 700, align: 'center', ow: 6, sh: 3 }); g.restore(); }
    // reaction close-up: the nervous one peeks in from the left, eyes huge
    reaction(g, Wd.duo, c, lt);
  }
  function reaction(g, D, c, lt) {
    // reaction close-up: the nervous one rises into frame bottom-left, eyes huge, staring at the gadget
    const rise = M.ease.outBack(M.map(lt, 0.4, 0.72));
    if (rise <= 0) return;
    blob(g, 265, 1218 + 560 * (1 - rise), 760, D, c.t, c, { pose: 'fret', dir: 1, look: 0.85, panic: 0.45 + 0.3 * c.beat });
  }
  function factCue(g, cue, c) {
    const seg = segAt(c.t);
    factBlock(g, cue, cue, c.lt, seg.world, c, cue.kicker);
  }
  function factsCue(g, cue, c) {
    let k = 0; cue.items.forEach((it, i) => { if (it.t - 0.06 <= c.t) k = i; });
    const it = cue.items[k], lt = c.t - Math.max(cue.t0, it.t - 0.06);
    factBlock(g, cue, it, lt, FACTW[k % 4], c, cue.kicker);
  }

  // ================= caption: the cartoon's own subtitles + speaker pill =================
  const CAPIMG = {};
  function captionCue(g, cue, c) {
    const { lt, dur, t } = c;
    if (lt > dur - 0.12) return; // clip before the next beat (exits are fast)
    const maxW = 1440;
    let size = Math.min(50, M.fit(g, cue.text, maxW, { family: FR, weight: 700 }, 40, 50));
    let rows = [cue.text];
    if (meas(g, cue.text, size) > maxW) { // break evenly (at the middle dot if there is one), never an orphan word
      size = 50; const parts = cue.text.split(' · ');
      if (parts.length > 1) { const h = Math.ceil(parts.length / 2); rows = [parts.slice(0, h).join(' · '), parts.slice(h).join(' · ')]; }
      else { const w = cue.text.split(' '), h = Math.ceil(w.length / 2); rows = [w.slice(0, h).join(' '), w.slice(h).join(' ')]; }
    }
    const k = popK(lt, 0); if (k < 0) return;
    const st = POP[Math.min(3, k)];
    const yb = H - 118 - (rows.length - 1) * size * 1.12;
    const wmax = Math.max(...rows.map((r) => meas(g, r, size)));
    const px = Math.max(MG + 30, 960 + 60 - wmax / 2 - 140), tx = px + 110 + wmax / 2;
    // speaker pill (in the nervous one's colour) with tiny eyes
    const seg = segAt(t), D = (WORLDS[seg.world] || WORLDS.lab).duo;
    shp(g, rr(px - 30, yb - 46, 96, 58, 29), { fill: D.b, lw: 6, id: 9500 });
    [0, 1].forEach((q) => { shp(g, ell(px + 4 + q * 28, yb - 17, 12, 13, 12), { fill: EYE, lw: 4, id: 9501 + q }); g.fillStyle = INK; g.beginPath(); g.arc(px + 8 + q * 28, yb - 15, 3.5, 0, TAU); g.fill(); });
    // the outlined caption text is rasterised once per caption (fallback glyphs like '·' and '–' are slow to stroke every frame)
    const key = rows.join('|') + size;
    if (!CAPIMG[key]) {
      const pad = 40, cv = document.createElement('canvas'); cv.width = Math.ceil(wmax + pad * 2); cv.height = Math.ceil(rows.length * size * 1.12 + pad * 2);
      const x = cv.getContext('2d'); rows.forEach((r, i) => ttext(x, r, cv.width / 2, pad + size * 0.8 + i * size * 1.12, { size, align: 'center', ow: 11, sh: 3 }));
      CAPIMG[key] = { cv, ox: cv.width / 2, oy: pad + size * 0.8 };
    }
    const CI = CAPIMG[key];
    g.save(); g.translate(tx, yb); g.scale(st[1], st[2]); g.drawImage(CI.cv, -CI.ox, -CI.oy); g.restore();
  }

  // ================= CTA: end card =================
  function ctaCue(g, cue, c) {
    const { t, lt } = c;
    tag(g, cue.kicker, lt, '#ffcf6e');
    // empty end-card text falls back to the film's own title (timeline title, else its main title cue)
    const tc = TL.cues.filter((q) => q.type === 'title' && q.text).sort((a, b) => b.text.length - a.text.length)[0];
    const text = (cue.text || '').trim() || (TL.title || '').trim() || (tc ? tc.text : '');
    const cx = 1150, maxW = 1300;
    let lines = text.split('|').map((s) => s.trim()).filter(Boolean);
    let size = Math.min(140, ...lines.map((l) => M.fit(g, l, maxW, { family: AB, weight: 400 }, 70, 150)));
    if (lines.some((l) => meas(g, l, size, AB, 400) > maxW)) { const B = blockLines(g, lines.join(' '), maxW, 140, 300); lines = B.lines; size = B.size; }
    const lh = size * 1.1, y0 = 330 - Math.max(0, lines.length - 2) * lh * 0.5;
    orbit(g, cx, y0 + (lines.length - 1) * lh / 2, 720, 190 + Math.max(0, lines.length - 2) * lh * 0.5, t, false, M.e(lt, 0.2, 0.7, M.ease.outCubic));
    lines.forEach((l, i) => titleLetters(g, l, cx, y0 + i * lh, size, lt - 0.1 - i * 0.12));
    orbit(g, cx, y0 + (lines.length - 1) * lh / 2, 720, 190 + Math.max(0, lines.length - 2) * lh * 0.5, t, true, M.e(lt, 0.2, 0.7, M.ease.outCubic));
    if (cue.date) {
      const k = popK(lt, 0.9); if (k >= 0) {
        const st = POP[k], dsz = 64, dw = meas(g, cue.date, dsz, FR, 700) + 90, dy = 660;
        g.save(); g.translate(cx, dy); g.scale(st[0] * st[1], st[0] * st[2]);
        shp(g, rr(-dw / 2, -56, dw, 112, 56), { fill: PORT.hero, lw: 8, id: 9600 });
        ttext(g, cue.date, 0, 22, { size: dsz, align: 'center', color: INK, line: INK, ow: 0.1, shadow: false });
        g.restore();
      }
    }
    if (cue.sub) {
      const k = popK(lt, 1.4); if (k >= 0) {
        const st = POP[k], parts = cue.sub.split(' · ');
        const rows = [parts.slice(0, 2).join(' · '), parts.slice(2).join(' · ')].filter(Boolean);
        g.save(); g.translate(cx, 810); g.scale(st[1], st[2]);
        rows.forEach((r, i) => { const sz = Math.min(38, M.fit(g, r, 1340, { family: FR, weight: 600 }, 28, 38)); ttext(g, r, 0, i * 54, { size: sz, weight: 600, align: 'center', ow: 6, sh: 3 }); });
        g.restore();
      }
    }
  }

  window.STYLE = {
    name: 'scifitoon',
    fonts: [`700 100px "${FR}"`, `600 100px "${FR}"`, `400 100px "${AB}"`, `400 100px "${VT}"`],
    bg,
    cues: { title: titleCue, lyric: lyricCue, fact: factCue, facts: factsCue, caption: captionCue, cta: ctaCue },
    post(g, c) { M.grain(g, W, H, Math.floor(c.t * 12), 0.03); },
  };
})();
