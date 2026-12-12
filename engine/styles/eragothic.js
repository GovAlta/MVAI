/* STYLE: eragothic — "Gold Leaf and Rubric" (c. 1290 Gothic illuminated manuscript).
 * Ported from the huashu-art-motion recipe 05_gothic (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf).
 * What is kept from the recipe and its scene code (re-implemented here, no library code loaded):
 *   - parchment ground with low-frequency mottling, follicle specks and darkened edges;
 *   - burnished gold leaf as a per-pixel texture (large mottling + horizontal burnishing striae 20x finer in y
 *     + upper-left light + grain, interpolated goldLo -> gold -> goldHi), tooled with a 46 px diaper lattice
 *     (dark line + 1.2 px offset light line) and four-dot punches, with faint seams between leaf squares;
 *   - a "goldness" mask computed per pixel from each cached plate (clamp((r-b-70)/50)*clamp((g-b-30)/40)*clamp((r-140)/40)),
 *     so the slanted burnish highlight (slope 0.45, uniform speed) lands only on gold;
 *   - gabled arcades with crockets, pinnacles, colonnettes of red/blue/pink blocks with white pearls,
 *     lancet windows of red/blue lozenge glass that twinkle, three-lobed ivy-leaf vinework that sways,
 *     pen-flourished margins, rubrics in vermilion, line-fillers, the gold-and-blue initial.
 * Not ported: the girl, the cat, the mouse, the Latin text or the story. No people, no crosses, no halos.
 * Medium layer: every painted shape is a flat tempera fill with short pigment streaks and an uneven
 * double ink outline; a mottled multiply pass and pigment-wear specks are baked into each plate at load.
 * Composition rule: one architectural frame holds both the miniature (a gold-ground bay under a gable)
 * and the ruled text block; text lives only in the ruled parchment column, and every line opens with
 * an illuminated initial that anchors the block's top-left.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const INK = '#2b1a12';
  const C = {
    parch: '#ecdfc0', parchDk: '#c9ae80', gold: '#d9a63a', goldHi: '#f8de86', goldLo: '#9c6a1a',
    red: '#c3262e', redDk: '#7e1318', rubric: '#ad1f28', blue: '#24449e', blueDk: '#142a6a', pink: '#e7a3aa',
    green: '#55a03c', greenDk: '#2f6e26', white: '#f8f2e2', wood: '#8a5a2c', rose: '#a8252c', leaf: '#f6edd5',
  };
  const CG = 'Cormorant Garamond', FR = 'Fraunces';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const FACTS = CUES.filter((c) => c.type === 'fact');
  const LYR = CUES.filter((c) => c.type === 'lyric');
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, u) => a + (b - a) * u;

  // ---------------- noise (seeded, deterministic) ----------------
  const hash2 = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  function vn(x, y, s) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy, s), b = hash2(ix + 1, iy, s), c = hash2(ix, iy + 1, s), d = hash2(ix + 1, iy + 1, s);
    const top = a + (b - a) * u, bot = c + (d - c) * u; return top + (bot - top) * v;
  }
  function fbm(x, y, s, o = 3) { let f = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { f += a * vn(x, y, s + i * 13); n += a; x *= 2.03; y *= 2.03; a *= 0.5; } return f / n; }
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mixc = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); if (fn) fn(x, w, h); return cv; }

  // ---------------- base textures (built once) ----------------
  // parchment: low-res mottling upscaled smooth, then follicles, specks and darkened edges
  const PARCH = mk(W, H, (g) => {
    const lw = 480, lh = 270, lo = mk(lw, lh), lx = lo.getContext('2d'), im = lx.createImageData(lw, lh), d = im.data;
    const a = hex(C.parch), b = hex(C.parchDk);
    for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
      const f = fbm(x * 0.012, y * 0.012, 3, 4) * 0.8 + fbm(x * 0.05, y * 0.05, 8, 2) * 0.2;
      const k = clamp((f - 0.35) * 0.9), c = mixc(a, b, k * 0.55), i = (y * lw + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    lx.putImageData(im, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(lo, 0, 0, W, H);
    const r = M.rng(41);
    for (let i = 0; i < 9000; i++) { const s = 0.6 + r() * 1.6; g.fillStyle = `rgba(110,80,45,${0.05 + r() * 0.12})`; g.fillRect(r() * W, r() * H, s, s); }
    for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H; g.fillStyle = 'rgba(95,65,35,.18)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + k * 3.2, y + (k % 2) * 2.5, 0.9, 0, TAU); g.fill(); } }
    const v = g.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1180);
    v.addColorStop(0, 'rgba(120,80,30,0)'); v.addColorStop(1, 'rgba(110,70,25,.42)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
  });

  // burnished gold leaf: per-pixel at half resolution, tooled diaper lattice + punches + leaf seams at full resolution
  const GOLD = mk(W, H, (g) => {
    const hw = 960, hh = 540, lo = mk(hw, hh), lx = lo.getContext('2d'), im = lx.createImageData(hw, hh), d = im.data, r = M.rng(5);
    const cl = hex(C.goldLo), cm = hex(C.gold), ch = hex(C.goldHi);
    for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) {
      const X = x * 2, Y = y * 2;
      const big = fbm(X * 0.0035, Y * 0.0035 + 7, 2, 3) - 0.5;
      const brush = (vn(X * 0.004, Y * 0.09, 4) - 0.5) * 0.5 + (vn(X * 0.012, Y * 0.25, 6) - 0.5) * 0.3;
      const light = 0.16 - X / W * 0.12 - Y / H * 0.16;
      const f = clamp(0.5 + big * 0.84 + brush * 0.44 + light + (r() - 0.5) * 0.08);
      const c = f < 0.5 ? mixc(cl, cm, f * 2) : mixc(cm, ch, (f - 0.5) * 2), i = (y * hw + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    lx.putImageData(im, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(lo, 0, 0, W, H);
    // leaf laid square by square: each sheet (about 100-150 px, jittered grid) sits at its own tone and
    // takes the burnisher at its own angle; overlaps show as brighter double-leaf edges, gaps as dark seams
    const rl = M.rng(77), LW = 128, LH = 120;
    for (let j = -1; j < H / LH + 1; j++) for (let i = -1; i < W / LW + 1; i++) {
      const x = i * LW + (j % 2) * 40 + (rl() - 0.5) * 30, y = j * LH + (rl() - 0.5) * 26, w = LW + 6 + rl() * 18, h = LH + 6 + rl() * 16;
      const tone = rl() - 0.5;
      g.fillStyle = tone > 0 ? `rgba(255,236,160,${tone * 0.22})` : `rgba(110,62,8,${-tone * 0.26})`; g.fillRect(x, y, w, h);
      // burnisher strokes: long soft wipes in one direction per sheet
      const ang = -0.35 + (rl() - 0.5) * 0.9; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.lineCap = 'round';
      for (let k = 0; k < 7; k++) {
        const cx = x + rl() * w, cy = y + rl() * h, L = 40 + rl() * 110, hi = rl() < 0.6;
        g.strokeStyle = hi ? `rgba(255,246,200,${0.08 + rl() * 0.14})` : `rgba(120,70,10,${0.06 + rl() * 0.1})`; g.lineWidth = 4 + rl() * 16;
        g.beginPath(); g.moveTo(cx - Math.cos(ang) * L / 2, cy - Math.sin(ang) * L / 2); g.lineTo(cx + Math.cos(ang) * L / 2, cy + Math.sin(ang) * L / 2); g.stroke();
      }
      g.restore();
      // seams: broken, wandering hairlines on two edges; a bright lip where the next sheet overlaps
      g.lineWidth = 1 + rl() * 0.8;
      for (const [ax, ay, bx2, by2] of [[x, y, x + w, y], [x, y, x, y + h]]) {
        let px = ax, py = ay; const n = 8; g.strokeStyle = `rgba(96,52,6,${0.28 + rl() * 0.25})`; g.beginPath(); g.moveTo(px, py);
        for (let k = 1; k <= n; k++) { const qx = lerp(ax, bx2, k / n) + (ay === by2 ? 0 : (rl() - 0.5) * 3), qy = lerp(ay, by2, k / n) + (ay === by2 ? (rl() - 0.5) * 3 : 0); if (rl() < 0.22) g.moveTo(qx, qy); else g.lineTo(qx, qy); px = qx; py = qy; }
        g.stroke();
        g.strokeStyle = 'rgba(255,240,190,.28)'; g.beginPath(); g.moveTo(ax + (ay === by2 ? 0 : 1.5), ay + (ay === by2 ? 1.5 : 0)); g.lineTo(bx2 + (ay === by2 ? 0 : 1.5), by2 + (ay === by2 ? 1.5 : 0)); g.stroke();
      }
    }
    // tooled diaper, by hand: each diagonal is a slightly wandering incision of varying depth,
    // a dark cut with a light burr 1.2 px off; the tool skips now and then
    const s = 46, rt = M.rng(19);
    for (const fam of [1, -1]) for (let k = -30; k < 90; k++) {
      const u = k * s, segs = 24;
      const pts = []; for (let q = 0; q <= segs; q++) { const a = q / segs; pts.push([u - 1200 + 2400 * a + (rt() - 0.5) * 2.4, fam * (1200 - 2400 * a) + (rt() - 0.5) * 2.4]); }
      for (const [col, off, lwm] of [['255,240,180', 1.2, 0.9], ['105,62,8', 0, 1]]) {
        for (let q = 0; q < segs; q++) {
          if (rt() < 0.05) continue;
          const dep = 0.35 + rt() * 0.4; g.strokeStyle = `rgba(${col},${dep})`; g.lineWidth = (1.1 + rt() * 1.1) * lwm;
          g.beginPath(); g.moveTo(pts[q][0] + off, pts[q][1] + off); g.lineTo(pts[q + 1][0] + off, pts[q + 1][1] + off); g.stroke();
        }
      }
    }
    for (let a = -2; a < 90; a++) for (let b = -50; b < 50; b++) {
      const u = (a + 0.5) * s, v = (b + 0.5) * s, x = (u + v) / 2, y = (u - v) / 2;
      if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
      for (const [dx, dy] of [[-5, 0], [5, 0], [0, -5], [0, 5]]) {
        if (rt() < 0.06) continue; // a missed punch
        const jx = x + dx + (rt() - 0.5) * 1.6, jy = y + dy + (rt() - 0.5) * 1.6, pr = 1.3 + rt() * 0.8;
        g.fillStyle = 'rgba(255,245,200,.65)'; g.beginPath(); g.arc(jx - 0.6, jy - 0.6, pr + 0.3, 0, TAU); g.fill();
        g.fillStyle = `rgba(120,70,10,${0.4 + rt() * 0.3})`; g.beginPath(); g.arc(jx + 0.7, jy + 0.7, pr, 0, TAU); g.fill();
      }
    }
    // abrasion: where the leaf has worn through, the red bole shows (small ragged patches and scratches)
    for (let i = 0; i < 70; i++) {
      const x = rl() * W, y = rl() * H, R0 = 2 + rl() * 7;
      g.fillStyle = `rgba(150,60,30,${0.25 + rl() * 0.3})`; g.beginPath();
      for (let k = 0; k < 7; k++) { const an = k / 7 * TAU, rr = R0 * (0.5 + rl()); k ? g.lineTo(x + Math.cos(an) * rr * 1.6, y + Math.sin(an) * rr) : g.moveTo(x + rr * 1.6, y); }
      g.closePath(); g.fill();
    }
    g.lineWidth = 0.8;
    for (let i = 0; i < 140; i++) { const x = rl() * W, y = rl() * H, a = rl() * TAU, L = 6 + rl() * 26; g.strokeStyle = `rgba(130,70,20,${0.18 + rl() * 0.2})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  });
  const GOLDPAT = (g) => g.createPattern(GOLD, 'no-repeat');
  // pigment mottle (multiplied over painted areas) and wear specks
  const MOTTLE = mk(W, H, (g) => {
    const lw = 320, lh = 180, lo = mk(lw, lh), lx = lo.getContext('2d'), im = lx.createImageData(lw, lh), d = im.data;
    for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { const f = fbm(x * 0.05, y * 0.05, 21, 3), v = 255 - clamp(f - 0.3) * 120, i = (y * lw + x) * 4; d[i] = v; d[i + 1] = v * 0.97; d[i + 2] = v * 0.9; d[i + 3] = 255; }
    lx.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(lo, 0, 0, W, H);
  });

  // ---------------- drawing helpers (medium: flat tempera + uneven ink) ----------------
  const poly = (pts, closed = true) => { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); if (closed) p.closePath(); return p; };
  const rectP = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
  function arch(xl, xr, ys, yb, r) {
    const p = new Path2D(), w = xr - xl, mid = (xl + xr) / 2, h = Math.sqrt(r * r - (r - w / 2) ** 2);
    const a1 = Math.atan2(-h, mid - (xl + r)), a2 = Math.atan2(-h, mid - (xr - r));
    p.moveTo(xl, yb); p.lineTo(xl, ys); p.arc(xl + r, ys, r, Math.PI, a1 + TAU); p.arc(xr - r, ys, r, a2, 0); p.lineTo(xr, yb); p.closePath(); return p;
  }
  // quill line: a thin continuous hairline, then seeded runs of heavier pressure (dash pattern), a dry,
  // broken second pass slightly off-register, so the outline swells and thins like a pen, not a vector stroke
  let INKSEED = 1;
  function inkStroke(g, path, lw = 3, seed) {
    const r = M.rng((seed ?? INKSEED++) * 97 + 13), dash = [], dash2 = [];
    for (let i = 0; i < 12; i++) { dash.push(8 + r() * 46, 3 + r() * 14); dash2.push(2 + r() * 10, 6 + r() * 30); }
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK;
    g.lineWidth = lw * 0.62; g.stroke(path);
    g.setLineDash(dash); g.lineDashOffset = r() * 200; g.lineWidth = lw * (1.15 + r() * 0.25); g.stroke(path);
    g.setLineDash(dash2); g.lineDashOffset = r() * 200; g.globalAlpha = 0.55; g.lineWidth = lw * 1.6; g.stroke(path);
    g.setLineDash([]); g.globalAlpha = 0.35; g.translate(0.8 + r() * 0.8, 0.5 + r() * 0.8); g.lineWidth = lw * 0.45; g.stroke(path); g.restore();
  }
  // flat tempera: base fill, short pigment streaks of +/- value, uneven ink line
  function flat(g, path, fill, bb, seed, o = {}) {
    const f = hex(fill), r = M.rng(seed * 131 + 7);
    const [bx, by, bw, bh] = bb, n = Math.min(o.n ?? 90, Math.round(bw * bh / 1400));
    // registration drift: the paint is laid a little off the drawn line (it overruns on one side, and the
    // parchment shows through a hair-gap on the other); small shapes drift less
    const dr = o.drift ?? Math.min(3.2, 0.8 + Math.min(bw, bh) / 60), da = r() * TAU, ddx = Math.cos(da) * dr, ddy = Math.sin(da) * dr;
    g.save(); g.translate(ddx, ddy); g.fillStyle = fill; g.fill(path);
    if (Math.min(bw, bh) > 24) {
      // pigment builds up against the edge where the brush stops: a darker rim inside the shape
      g.save(); g.clip(path); g.strokeStyle = rgba([f[0] * 0.72, f[1] * 0.72, f[2] * 0.75], 0.3); g.lineWidth = 9 + r() * 6; g.stroke(path);
      g.strokeStyle = rgba([f[0] * 0.8, f[1] * 0.8, f[2] * 0.82], 0.25); g.lineWidth = 3; g.setLineDash([20 + r() * 30, 10 + r() * 20]); g.stroke(path); g.restore();
    }
    g.restore();
    if (n > 0) {
      g.save(); g.clip(path); g.translate(ddx, ddy); g.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const x = bx + r() * bw, y = by + r() * bh, L = 10 + r() * 34, a = (o.ang ?? 1.25) + (r() - 0.5) * 0.4, dd = (r() - 0.5) * 2 * (o.vari ?? 16);
        g.strokeStyle = rgba([f[0] + dd, f[1] + dd * 0.85, f[2] + dd * 0.7], 0.42); g.lineWidth = 3 + r() * 9;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
      }
      g.restore();
    }
    if (o.lw !== 0) inkStroke(g, path, o.lw ?? 3, seed * 7 + 3);
  }
  const dot = (g, x, y, r, fill, line = INK, lw = 1.5) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } };
  function goldFill(g, path) { g.save(); g.clip(path); g.drawImage(GOLD, 0, 0); g.restore(); }

  // ---------------- motifs inside a bay (no figures) ----------------
  function tree(g, cx, by, s, seed) {
    const r = M.rng(seed);
    const mound = new Path2D(); mound.ellipse(cx, by, 90 * s, 26 * s, 0, Math.PI, TAU); mound.closePath();
    flat(g, mound, C.green, [cx - 90 * s, by - 26 * s, 180 * s, 26 * s], seed + 1, { lw: 2.5 });
    const tr = poly([[cx - 9 * s, by - 4], [cx - 6 * s, by - 150 * s], [cx + 6 * s, by - 150 * s], [cx + 10 * s, by - 4]]);
    flat(g, tr, C.wood, [cx - 10 * s, by - 150 * s, 20 * s, 150 * s], seed + 2, { lw: 2.5, n: 6 });
    // three-lobed foliage clumps (Maciejowski trees): each a trefoil of leaves with darker veins
    const clumps = [[0, -210], [-52, -168], [52, -168], [-28, -250], [30, -246], [0, -150]];
    clumps.forEach(([dx, dy], k) => {
      const x = cx + dx * s, y = by + dy * s, R = (34 + r() * 8) * s, p = new Path2D();
      for (let j = 0; j < 3; j++) { const a = -Math.PI / 2 + (j - 1) * 0.95; p.moveTo(x + Math.cos(a) * R * 0.55 + R * 0.5, y + Math.sin(a) * R * 0.55); p.arc(x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.55, R * 0.5, 0, TAU); }
      p.moveTo(x + R * 0.5, y + R * 0.2); p.arc(x, y + R * 0.2, R * 0.5, 0, TAU);
      g.save(); g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(p); g.restore(); flat(g, p, k % 2 ? C.greenDk : C.green, [x - R, y - R, 2 * R, 2 * R], seed + 10 + k, { lw: 0, n: 10 });
      g.strokeStyle = 'rgba(20,50,15,.6)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y + R * 0.5); g.lineTo(x, y - R * 0.5); g.moveTo(x, y); g.lineTo(x - R * 0.35, y - R * 0.35); g.moveTo(x, y); g.lineTo(x + R * 0.35, y - R * 0.35); g.stroke();
    });
  }
  function tower(g, cx, by, s, seed) {
    const w = 96 * s, h = 250 * s, x0 = cx - w / 2, top = by - h;
    const body = rectP(x0, top, w, h); flat(g, body, C.pink, [x0, top, w, h], seed, { lw: 2.8, n: 30 });
    g.strokeStyle = 'rgba(126,19,24,.45)'; g.lineWidth = 1.4;
    for (let y = top + 22 * s, k = 0; y < by; y += 22 * s, k++) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke(); for (let x = x0 + ((k % 2) ? 16 : 32) * s; x < x0 + w; x += 32 * s) { g.beginPath(); g.moveTo(x, y - 22 * s); g.lineTo(x, y); g.stroke(); } }
    // crenellations
    for (let k = 0; k < 4; k++) { const mw = w / 7, mx = x0 + k * mw * 2; const m = rectP(mx, top - 20 * s, mw, 20 * s); flat(g, m, C.pink, [mx, top - 20 * s, mw, 20 * s], seed + k, { lw: 2.2, n: 0 }); }
    // pointed roof and finial
    const roof = poly([[x0 - 10 * s, top - 18 * s], [cx, top - 150 * s], [x0 + w + 10 * s, top - 18 * s]]);
    flat(g, roof, C.blue, [x0 - 10 * s, top - 150 * s, w + 20 * s, 132 * s], seed + 9, { lw: 2.8, n: 18 });
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(cx, top - 150 * s); g.lineTo(x0 - 10 * s + (w + 20 * s) * k / 4, top - 18 * s); g.stroke(); }
    dot(g, cx, top - 158 * s, 8 * s, C.gold, INK, 2);
    // windows
    const win = arch(cx - 15 * s, cx + 15 * s, top + 70 * s, top + 120 * s, 22 * s); flat(g, win, '#1b1410', [cx - 15 * s, top + 40 * s, 30 * s, 80 * s], seed + 3, { lw: 2, n: 0 });
    const door = arch(cx - 22 * s, cx + 22 * s, by - 50 * s, by, 30 * s); flat(g, door, C.blueDk, [cx - 22 * s, by - 80 * s, 44 * s, 80 * s], seed + 4, { lw: 2.2, n: 0 });
  }
  function rosette(g, cx, cy, R, seed, col = C.blue) {
    const q = new Path2D();
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const x = cx + Math.cos(a) * R * 0.48, y = cy + Math.sin(a) * R * 0.48; q.moveTo(x + R * 0.5, y); q.arc(x, y, R * 0.5, 0, TAU); }
    flat(g, q, C.red, [cx - R, cy - R, 2 * R, 2 * R], seed, { lw: 3, n: 20 });
    const inner = new Path2D(); inner.arc(cx, cy, R * 0.62, 0, TAU); flat(g, inner, col, [cx - R, cy - R, 2 * R, 2 * R], seed + 1, { lw: 2.6, n: 16 });
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; dot(g, cx + Math.cos(a) * R * 0.52, cy + Math.sin(a) * R * 0.52, 2.2, '#fff', null); }
    // eight-petal gold rose
    const p = new Path2D();
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; const x = cx + Math.cos(a) * R * 0.22, y = cy + Math.sin(a) * R * 0.22; p.moveTo(x + R * 0.14, y); p.arc(x, y, R * 0.14, 0, TAU); }
    goldFill(g, p); inkStroke(g, p, 1.8);
    dot(g, cx, cy, R * 0.11, C.red, INK, 1.6);
  }
  // lancet window pair under one pointed arch, with a quatrefoil rose; returns the glass paths
  function windowPair(g, cx, top, w, h, seed) {
    const xl = cx - w / 2, xr = cx + w / 2, ys = top + w * 0.55, yb = top + h;
    const WIN = arch(xl, xr, ys, yb, w * 0.55);
    g.save(); g.shadowColor = 'rgba(80,40,0,.35)'; g.shadowOffsetX = 5; g.shadowOffsetY = 5; g.fillStyle = '#f6eedb'; g.fill(WIN); g.restore();
    inkStroke(g, WIN, 4);
    const lw = (w - 3 * 24) / 2, lt = ys + w * 0.12;
    const L = [arch(xl + 24, xl + 24 + lw, lt, yb - 16, lw * 0.75), arch(xr - 24 - lw, xr - 24, lt, yb - 16, lw * 0.75)];
    const glass = [];
    L.forEach((P, li) => {
      g.save(); g.clip(P);
      const s = 34, gx0 = li ? xr - 24 - lw : xl + 24;
      for (let a = -40; a < 80; a++) for (let b = -40; b < 40; b++) {
        const u = a * s, v = b * s, x = (u + v) / 2 + gx0, y = (u - v) / 2 + top;
        if (x < gx0 - s || x > gx0 + lw + s || y < lt - lw || y > yb + s) continue;
        const dm = poly([[x, y - s / 2], [x + s / 2, y], [x, y + s / 2], [x - s / 2, y]]);
        g.fillStyle = (a + b) % 2 ? C.red : C.blue; g.fill(dm);
        if ((a + b) % 2 === 0) for (const [dx, dy] of [[-4, 0], [4, 0], [0, -4], [0, 4], [0, 0]]) dot(g, x + dx, y + dy, 1.7, '#fff', null);
        else dot(g, x, y, 3.6, C.gold, null);
      }
      g.strokeStyle = C.gold; g.lineWidth = 3; g.beginPath();
      for (let k = -80; k < 120; k++) { const c0 = (k + 0.5) * s; g.moveTo(gx0 + c0 - 1000, top + 1000); g.lineTo(gx0 + c0 + 1000, top - 1000); g.moveTo(gx0 + c0 - 1000, top - 1000); g.lineTo(gx0 + c0 + 1000, top + 1000); }
      g.stroke(); g.restore();
      inkStroke(g, P, 3.5);
      glass.push({ path: P, x0: gx0, x1: gx0 + lw, y0: lt - lw * 0.5, y1: yb - 16 });
    });
    const rc = [cx, top + w * 0.36], rr = w * 0.085;
    const q = new Path2D(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 - Math.PI / 2; const x = rc[0] + Math.cos(a) * rr, y = rc[1] + Math.sin(a) * rr; q.moveTo(x + rr, y); q.arc(x, y, rr, 0, TAU); }
    flat(g, q, C.red, [rc[0] - 2 * rr, rc[1] - 2 * rr, 4 * rr, 4 * rr], seed, { lw: 3, n: 0 });
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 - Math.PI / 2; dot(g, rc[0] + Math.cos(a) * rr, rc[1] + Math.sin(a) * rr, rr * 0.62, C.blue, INK, 2.2); dot(g, rc[0] + Math.cos(a) * rr, rc[1] + Math.sin(a) * rr, rr * 0.2, C.gold, INK, 1.4); }
    dot(g, rc[0], rc[1], rr * 0.42, C.gold, INK, 2.2);
    const sill = rectP(xl - 18, yb - 4, w + 36, 22); flat(g, sill, C.pink, [xl - 18, yb - 4, w + 36, 22], seed + 5, { lw: 3, n: 0 });
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(xl - 13, yb, w + 26, 4);
    return glass;
  }

  // ---------------- grounds ----------------
  function ground(g, path, kind, bb, seed) {
    const [bx, by, bw, bh] = bb;
    g.save(); g.clip(path);
    if (kind === 'gold') g.drawImage(GOLD, 0, 0);
    else if (kind === 'checker') {
      // Maciejowski-style diaper: red and blue squares, gold quatrefoil dot, white pearls, ink grid
      const s = 44;
      for (let y = Math.floor(by / s) * s, j = 0; y < by + bh; y += s, j++) for (let x = Math.floor(bx / s) * s, i = 0; x < bx + bw; x += s, i++) {
        const k = (Math.floor(x / s) + Math.floor(y / s)) & 1; g.fillStyle = k ? C.blue : C.red; g.fillRect(x, y, s, s);
        if (k) { for (const [dx, dy] of [[-6, 0], [6, 0], [0, -6], [0, 6]]) dot(g, x + s / 2 + dx, y + s / 2 + dy, 3.2, C.gold, null); }
        else { for (const [dx, dy] of [[-7, -7], [7, -7], [-7, 7], [7, 7], [0, 0]]) dot(g, x + s / 2 + dx, y + s / 2 + dy, 1.9, '#fff', null); }
      }
      g.strokeStyle = 'rgba(30,18,10,.75)'; g.lineWidth = 2; g.beginPath();
      for (let x = Math.floor(bx / s) * s; x < bx + bw; x += s) { g.moveTo(x, by); g.lineTo(x, by + bh); }
      for (let y = Math.floor(by / s) * s; y < by + bh; y += s) { g.moveTo(bx, y); g.lineTo(bx + bw, y); }
      g.stroke();
    } else if (kind === 'blue') {
      flat(g, path, C.blue, bb, seed, { lw: 0, n: 160, vari: 20 });
      const s = 52; g.strokeStyle = 'rgba(248,242,226,.45)'; g.lineWidth = 1.6; g.beginPath();
      for (let k = -60; k < 80; k++) { const u = k * s; g.moveTo(u - 1200, 1200); g.lineTo(u + 1200, -1200); g.moveTo(u - 1200, -1200); g.lineTo(u + 1200, 1200); }
      g.stroke();
      for (let a = -2; a < 80; a++) for (let b = -45; b < 45; b++) {
        const u = a * s, v = b * s, x = (u + v) / 2, y = (u - v) / 2; if (x < bx - 30 || x > bx + bw + 30 || y < by - 30 || y > by + bh + 30) continue;
        dot(g, x, y, 4.2, C.gold, null);
        const cx = x + s / 2, cy = y; // lozenge centre: a small six-point white star
        for (let k = 0; k < 6; k++) { const an = k / 6 * TAU; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * 6, cy + Math.sin(an) * 6); g.stroke(); }
      }
    } else if (kind === 'rose') {
      // vermilion ground with gold rinceaux scrolls (spirals that branch), the "chrysographic" ground
      flat(g, path, C.rose, bb, seed, { lw: 0, n: 160, vari: 18 });
      const r = M.rng(seed + 3); g.save(); g.strokeStyle = GOLDPAT(g); g.lineCap = 'round';
      for (let y = by + 40, j = 0; y < by + bh + 60; y += 110, j++) for (let x = bx + (j % 2) * 75 - 20; x < bx + bw + 80; x += 150) {
        const dir = (j + Math.round(x / 150)) % 2 ? 1 : -1;
        g.lineWidth = 5; g.beginPath();
        for (let a = 0; a < 10; a += 0.2) { const rr = 4 + a * 4.2; const px = x + Math.cos(a * dir) * rr, py = y + Math.sin(a * dir) * rr; a ? g.lineTo(px, py) : g.moveTo(px, py); }
        g.stroke();
        g.lineWidth = 3; g.beginPath(); g.moveTo(x + 46, y); g.quadraticCurveTo(x + 70, y + 30 + r() * 10, x + 98, y + 52); g.stroke();
      }
      g.restore();
      g.strokeStyle = 'rgba(60,20,8,.5)'; g.lineWidth = 1;
    }
    g.restore();
  }

  // ---------------- architecture ----------------
  // gable band: ink-edged coloured band with white pearls and gold crocket balls on the outer edge
  function band(g, pts, col, w, seed) {
    g.save(); g.lineJoin = 'miter'; g.lineCap = 'butt';
    const p = poly(pts, false);
    // the ink edge of the band is a pen line too: thin everywhere, heavier in seeded runs
    const rb = M.rng(seed * 53 + 11), dsh = []; for (let i = 0; i < 10; i++) dsh.push(10 + rb() * 50, 4 + rb() * 18);
    g.strokeStyle = INK; g.lineWidth = w + 3.5; g.stroke(p);
    g.setLineDash(dsh); g.lineDashOffset = rb() * 100; g.lineWidth = w + 8 + rb() * 2; g.stroke(p); g.setLineDash([]);
    g.save(); g.translate((rb() - 0.5) * 3, (rb() - 0.5) * 3); g.strokeStyle = col; g.lineWidth = w; g.stroke(p); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = w * 0.25; g.save(); g.translate(-w * 0.18, -w * 0.18); g.stroke(p); g.restore();
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 22);
      for (let k = 1; k < n; k++) { const q = k / n; dot(g, lerp(a[0], b[0], q), lerp(a[1], b[1], q), 2.6, '#fff', null); }
      const n2 = Math.floor(L / 36), nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L, sg = ny < 0 ? 1 : -1;
      for (let k = 1; k < n2; k++) {
        const q = k / n2, x = lerp(a[0], b[0], q) + nx * sg * (w / 2 + 9), y = lerp(a[1], b[1], q) + ny * sg * (w / 2 + 9);
        const cp = new Path2D(); cp.arc(x, y, 6.5, 0, TAU); goldFill(g, cp); inkStroke(g, cp, 2);
      }
    }
    g.restore();
  }
  function pinnacle(g, x, top, bot) {
    const sw = 22, st = top + 60;
    g.fillStyle = C.white; g.fillRect(x - sw / 2, st, sw, bot - st);
    g.fillStyle = C.blue; for (const dx of [-5, 3]) g.fillRect(x + dx, st + 8, 3, bot - st - 16);
    inkStroke(g, rectP(x - sw / 2, st, sw, bot - st), 2.5);
    flat(g, poly([[x - 15, st], [x, top], [x + 15, st]]), C.red, [x - 15, top, 30, 60], 3, { lw: 2.5, n: 0 });
    const cap = rectP(x - 15, st - 2, 30, 8); goldFill(g, cap); inkStroke(g, cap, 2);
    const fin = new Path2D(); fin.arc(x, top - 5, 6, 0, TAU); goldFill(g, fin); inkStroke(g, fin, 2);
  }
  function colonnette(g, x, y0, y1) {
    const cols = [C.red, C.blue, C.pink, C.blue];
    for (let y = y0, k = 0; y < y1; y += 31, k++) {
      const h = Math.min(31, y1 - y); g.fillStyle = cols[k % 4]; g.fillRect(x - 15, y, 30, h);
      g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x - 15, y, 30, h); if (h > 14) dot(g, x, y + h / 2, 4, '#fff', null);
    }
    const cap = rectP(x - 18, y0 - 12, 36, 12); goldFill(g, cap); inkStroke(g, cap, 2);
  }
  function baseBar(g, x0, x1, y) {
    for (let x = x0, k = 0; x < x1; x += 52, k++) {
      const w = Math.min(52, x1 - x); g.fillStyle = k % 2 ? C.blue : C.red; g.fillRect(x, y, w, 26);
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath();
      for (let s = 0; s <= w - 10; s += 2) { const yy = y + 13 + Math.sin(s / Math.max(1, w - 10) * TAU) * 4; s ? g.lineTo(x + 5 + s, yy) : g.moveTo(x + 5, yy); }
      g.stroke(); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x, y, w, 26);
    }
    g.lineWidth = 3; g.strokeStyle = INK; g.strokeRect(x0, y, x1 - x0, 26);
  }
  // a miniature: gabled bays over a ground, colonnettes, base bar, optional window and motifs
  function miniature(g, meta, x0, y0, x1, y1, o) {
    const bays = o.bays || 1, bw = (x1 - x0) / bays, gh = Math.min(150, bw * 0.44), seed = o.seed || 1;
    const pts = [[x0, y1], [x0, y0 + gh]];
    for (let b = 0; b < bays; b++) { pts.push([x0 + bw * (b + 0.5), y0]); pts.push([x0 + bw * (b + 1), y0 + gh]); }
    pts.push([x1, y1]);
    const PANEL = poly(pts);
    g.save(); g.shadowColor = 'rgba(70,40,10,.35)'; g.shadowOffsetX = 6; g.shadowOffsetY = 7; g.fillStyle = C.goldLo; g.fill(PANEL); g.restore();
    ground(g, PANEL, o.ground || 'gold', [x0, y0, x1 - x0, y1 - y0], seed);
    // trefoil arches incised under each gable
    g.save(); g.clip(PANEL);
    g.strokeStyle = o.ground === 'gold' || !o.ground ? 'rgba(110,66,10,.8)' : 'rgba(248,242,226,.7)'; g.lineWidth = 3;
    for (let b = 0; b < bays; b++) {
      const cx = x0 + bw * (b + 0.5), R = bw * 0.2, cy = y0 + gh + R * 0.6;
      g.beginPath(); g.arc(cx - R * 1.2, cy + R * 0.5, R * 0.9, Math.PI * 1.0, Math.PI * 1.85); g.arc(cx, cy - R * 0.25, R, Math.PI * 1.12, Math.PI * 1.88); g.arc(cx + R * 1.2, cy + R * 0.5, R * 0.9, Math.PI * 1.15, Math.PI * 2.0); g.stroke();
    }
    g.restore();
    const glass = [];
    (o.content || []).forEach((it, k) => {
      if (it.k === 'window') glass.push(...windowPair(g, it.x, it.y, it.w, it.h, seed + k));
      else if (it.k === 'tree') tree(g, it.x, it.y, it.s, seed + 20 + k);
      else if (it.k === 'tower') tower(g, it.x, it.y, it.s, seed + 40 + k);
      else if (it.k === 'rosette') rosette(g, it.x, it.y, it.r, seed + 60 + k, it.col);
      else if (it.k === 'groundline') {
        const gp = rectP(x0, it.y, x1 - x0, y1 - it.y); g.save(); g.clip(PANEL); flat(g, gp, C.green, [x0, it.y, x1 - x0, y1 - it.y], seed + 80, { lw: 0, n: 60 });
        g.fillStyle = C.greenDk; g.fillRect(x0, it.y, x1 - x0, 5);
        const r = M.rng(seed + 81); g.strokeStyle = C.greenDk; g.lineWidth = 2;
        for (let i = 0; i < (x1 - x0) / 10; i++) { const x = x0 + 10 + r() * (x1 - x0 - 20), y = it.y + 14 + r() * (y1 - it.y - 30); g.beginPath(); g.moveTo(x - 4, y - 6); g.lineTo(x, y + 2); g.lineTo(x + 5, y - 7); g.stroke(); }
        for (let i = 0; i < (x1 - x0) / 70; i++) { const x = x0 + 20 + r() * (x1 - x0 - 40), y = it.y + 16 + r() * Math.max(4, y1 - it.y - 40); for (let k2 = 0; k2 < 5; k2++) dot(g, x + Math.cos(k2 * 1.26) * 4, y + Math.sin(k2 * 1.26) * 4, 2.4, '#fff', null); dot(g, x, y, 2, '#f2c230', null); }
        g.restore();
      }
    });
    inkStroke(g, PANEL, 3);
    for (let b = 0; b < bays; b++) band(g, [[x0 + bw * b - 4, y0 + gh + 4], [x0 + bw * (b + 0.5), y0], [x0 + bw * (b + 1) + 4, y0 + gh + 4]], (b + (o.bandOff || 0)) % 2 ? C.blue : C.pink, bays > 3 ? 20 : 26, seed + b);
    for (let b = 0; b <= bays; b++) { const x = x0 + bw * b; if (b > 0 && b < bays) { flat(g, poly([[x - 15, y0 + gh + 30], [x + 15, y0 + gh + 30], [x, y0 + gh + 72]]), C.white, [x - 15, y0 + gh + 30, 30, 42], 5, { lw: 2.5, n: 0 }); dot(g, x, y0 + gh + 44, 4.5, C.red, null); } pinnacle(g, x, y0 + gh * 0.08 + 6, y0 + gh + 30); }
    colonnette(g, x0, y0 + gh + 36, y1); colonnette(g, x1, y0 + gh + 36, y1);
    if (o.base !== false) baseBar(g, x0 - 15, x1 + 15, y1);
    meta.glass.push(...glass);
    meta.panels.push({ x0, y0, x1, y1, path: PANEL });
    // medium: pigment mottle and wear, only on the painted panel
    g.save(); g.clip(PANEL); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.75; g.drawImage(MOTTLE, 0, 0); g.restore();
    const r = M.rng(seed * 17 + 5); g.save(); g.clip(PANEL); g.fillStyle = 'rgba(236,223,192,.55)';
    for (let i = 0; i < (x1 - x0) * (y1 - y0) / 3000; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), s = 0.8 + r() * 2.2; g.beginPath(); g.ellipse(x, y, s * 1.6, s, r() * 3, 0, TAU); g.fill(); }
    g.restore();
  }
  // pen flourishing in red and blue down a margin (the text column's edge)
  function penFlourish(g, x, y0, y1, seed) {
    const r = M.rng(seed); g.lineWidth = 2;
    g.strokeStyle = C.rubric; g.beginPath(); for (let y = y0; y < y1; y += 2) { const xx = x + Math.sin(y * 0.09) * 6; y === y0 ? g.moveTo(xx, y) : g.lineTo(xx, y); } g.stroke();
    g.strokeStyle = C.blue; g.beginPath(); for (let y = y0 + 20; y < y0 + (y1 - y0) * 0.45; y += 2) { const xx = x + 8 + Math.sin(y * 0.11 + 1) * 5; y === y0 + 20 ? g.moveTo(xx, y) : g.lineTo(xx, y); } g.stroke();
    for (let y = y0 + 30; y < y1 - 20; y += 60 + r() * 50) { g.strokeStyle = r() < 0.5 ? C.rubric : C.blue; g.lineWidth = 1.6; g.beginPath(); for (let a = 0; a < 8; a += 0.25) { const rr = 1 + a * 1.3; const px = x - 14 + Math.cos(-a) * rr, py = y + Math.sin(-a) * rr; a ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
  }

  // ---------------- plates (each cached once, with its goldness mask and live-motif metadata) ----------------
  const PL = {};
  function plate(key, build) {
    if (PL[key]) return PL[key];
    const savedSeed = INKSEED; INKSEED = 1 + [...key].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7);
    const meta = { glass: [], panels: [], vines: [], sparks: [], col: null };
    const cv = mk(W, H, (g) => { g.drawImage(PARCH, 0, 0); build(g, meta); g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.35; g.drawImage(MOTTLE, 0, 0, W, H, 0, 0, W, H); g.restore(); });
    // goldness mask (recipe formula): alpha = gold-ness of every pixel
    const src = cv.getContext('2d').getImageData(0, 0, W, H).data;
    const mask = mk(W, H), mx = mask.getContext('2d'), im = mx.createImageData(W, H), d = im.data;
    for (let i = 0; i < W * H * 4; i += 4) {
      const r = src[i], gg = src[i + 1], b = src[i + 2];
      const k = clamp((r - b - 70) / 50) * clamp((gg - b - 30) / 40) * clamp((r - 140) / 40);
      d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = k * 255;
    }
    mx.putImageData(im, 0, 0);
    // half-resolution copy for the live burnish (the highlight is soft, so a quarter of the pixels is enough)
    const maskH = mk(W / 2, H / 2, (q) => { q.imageSmoothingEnabled = true; q.drawImage(mask, 0, 0, W / 2, H / 2); });
    // sparks: seeded points that sit on strong gold
    const rr = M.rng(key.length * 31 + 7); let tries = 0;
    while (meta.sparks.length < 14 && tries++ < 4000) { const x = 120 + rr() * (W - 240) | 0, y = 110 + rr() * (H - 220) | 0; if (d[(y * W + x) * 4 + 3] > 220) meta.sparks.push([x, y]); }
    INKSEED = savedSeed;
    return (PL[key] = { cv, mask, maskH, meta, key });
  }
  // vines: polylines in the margins, leaves hung every few points (drawn live)
  // in: the side the leaves hang toward (1 = +normal, -1 = -normal), so nothing crosses the 96 px margin
  const vineH = (x0, x1, y, seed) => { const P = []; for (let x = x0; x <= x1; x += 8) P.push([x, y + 5 * Math.sin(x * 0.011 + seed) + 2.5 * Math.sin(x * 0.035 + 2 + seed)]); return { pts: P, seed, h: true, up: true }; };
  const vineV = (x, y0, y1, seed) => { const P = []; for (let y = y1; y >= y0; y -= 8) P.push([x + 6 * Math.sin(y * 0.0125 + seed) + 3 * Math.sin(y * 0.033 + 1), y]); return { pts: P, seed, inward: x < W / 2 ? 1 : -1 }; };
  const VX = 116, VY = 962; // vine centre lines: x = VX or W - VX, bottom vine y = VY

  // verse / pre / bridge / fact: a tall miniature on one side, text column on the other
  function halfPlate(side, groundKind, variant) {
    return plate(`half-${side}-${groundKind}-${variant}`, (g, meta) => {
      const px0 = side === "L" ? 128 : 1312, px1 = px0 + 480, y0 = 128, y1 = 952;
      const cx = (px0 + px1) / 2, content = [];
      if (variant === 'window') { content.push({ k: 'window', x: cx, y: y0 + 170, w: 340, h: 330 }); content.push({ k: 'groundline', y: 820 }); content.push({ k: 'tree', x: cx - 110, y: 836, s: 0.95 }); content.push({ k: 'tower', x: cx + 120, y: 842, s: 0.82 }); }
      else if (variant === 'roundels') { content.push({ k: 'rosette', x: cx, y: 360, r: 120 }); content.push({ k: 'rosette', x: cx - 110, y: 610, r: 86, col: C.greenDk }); content.push({ k: 'rosette', x: cx + 110, y: 610, r: 86, col: C.greenDk }); content.push({ k: 'rosette', x: cx, y: 830, r: 96 }); }
      else if (variant === 'towers') { content.push({ k: 'groundline', y: 800 }); content.push({ k: 'tower', x: cx - 100, y: 830, s: 1.15 }); content.push({ k: 'tower', x: cx + 120, y: 820, s: 0.9 }); content.push({ k: 'rosette', x: cx, y: 330, r: 92 }); }
      else { content.push({ k: 'groundline', y: 790 }); content.push({ k: 'tree', x: cx, y: 820, s: 1.35 }); content.push({ k: 'rosette', x: cx, y: 300, r: 80 }); }
      miniature(g, meta, px0, y0, px1, y1, { bays: 1, ground: groundKind, content, seed: side === 'L' ? 3 : 7, bandOff: variant === 'roundels' ? 1 : 0 });
      // text column ruling frame and pen flourish
      const tx0 = side === 'L' ? 690 : 196, tx1 = side === 'L' ? W - 196 : 1232;
      meta.col = { x0: tx0, x1: tx1, y0: MG + 10, y1: 900 };
      g.strokeStyle = 'rgba(150,90,60,.3)'; g.lineWidth = 1.2;
      for (const x of [tx0 - 12, tx1 + 12]) { g.beginPath(); g.moveTo(x, MG + 4); g.lineTo(x, H - MG - 4); g.stroke(); }
      // folio ruling: the whole column is pricked and ruled before writing
      g.strokeStyle = 'rgba(150,90,60,.16)'; for (let y = 150; y < 930; y += 58) { g.beginPath(); g.moveTo(tx0 - 12, y); g.lineTo(tx1 + 12, y); g.stroke(); }
      g.fillStyle = 'rgba(120,70,40,.35)'; for (let y = 150; y < 930; y += 58) { g.fillRect(side === 'L' ? tx1 + 22 : tx0 - 24, y - 1, 2, 2); }
      penFlourish(g, side === 'L' ? tx0 - 26 : tx1 + 30, 150, 930, 11);
      meta.vines.push(vineV(side === 'L' ? W - VX : VX, 140, 940, 1.3));
      meta.vines.push(vineH(tx0 + 10, tx1 - 10, VY, 0.4));
    });
  }
  // chorus / call / outro: full-width arcade over a ground, with a parchment leaf inset for the words
  function fullPlate(groundKind, bays) {
    return plate(`full-${groundKind}-${bays}`, (g, meta) => {
      const x0 = 196, x1 = W - 196, y0 = 126, y1 = 954, bw = (x1 - x0) / bays, content = [];
      for (let b = 0; b < bays; b++) content.push({ k: 'rosette', x: x0 + bw * (b + 0.5), y: y0 + 150 + 64, r: 54 });
      miniature(g, meta, x0, y0, x1, y1, { bays, ground: groundKind, content, seed: 13 + bays });
      // parchment leaf (the inscribed tablet), framed by a pink/blue band with pearls
      const lx0 = 270, lx1 = W - 270, ly0 = 340, ly1 = 896;
      const leaf = rectP(lx0, ly0, lx1 - lx0, ly1 - ly0);
      g.save(); g.shadowColor = 'rgba(60,30,5,.45)'; g.shadowOffsetX = 6; g.shadowOffsetY = 8; g.fillStyle = C.parch; g.fill(leaf); g.restore();
      g.save(); g.clip(leaf); g.drawImage(PARCH, 0, 0); g.restore();
      g.strokeStyle = INK; g.lineWidth = 22; g.strokeRect(lx0, ly0, lx1 - lx0, ly1 - ly0);
      g.strokeStyle = groundKind === 'gold' ? C.blue : C.pink; g.lineWidth = 16; g.strokeRect(lx0, ly0, lx1 - lx0, ly1 - ly0);
      for (let x = lx0 + 14; x < lx1; x += 22) { dot(g, x, ly0, 2.4, '#fff', null); dot(g, x, ly1, 2.4, '#fff', null); }
      for (let y = ly0 + 14; y < ly1; y += 22) { dot(g, lx0, y, 2.4, '#fff', null); dot(g, lx1, y, 2.4, '#fff', null); }
      for (const [x, y] of [[lx0, ly0], [lx1, ly0], [lx0, ly1], [lx1, ly1]]) { const cp = rectP(x - 18, y - 18, 36, 36); goldFill(g, cp); inkStroke(g, cp, 2.5); dot(g, x, y, 6, C.red, INK, 1.5); }
      meta.col = { x0: lx0 + 50, x1: lx1 - 50, y0: ly0 + 34, y1: ly1 - 30 };
      meta.vines.push(vineV(VX, 150, 970, 2.1)); meta.vines.push(vineV(W - VX, 150, 970, 0.7));
    });
  }
  // title / cta: arcade frieze across the top, text below on open parchment
  function friezePlate(key, bays, kinds) {
    return plate(`frieze-${key}`, (g, meta) => {
      const x0 = 176, x1 = W - 176, y0 = 126, y1 = 446, bw = (x1 - x0) / bays, content = [{ k: 'groundline', y: 404 }];
      kinds.forEach((k, b) => {
        const cx = x0 + bw * (b + 0.5);
        if (k === 'tree') content.push({ k: 'tree', x: cx, y: 420, s: 0.62 });
        else if (k === 'tower') content.push({ k: 'tower', x: cx, y: 420, s: 0.62 });
        else content.push({ k: 'rosette', x: cx, y: 320, r: 62 });
      });
      miniature(g, meta, x0, y0, x1, y1, { bays, ground: 'gold', content, seed: 29 });
      meta.col = { x0: 200, x1: W - 200, y0: 480, y1: H - MG };
      meta.vines.push(vineV(VX, 490, 970, 0.9)); meta.vines.push(vineV(W - VX, 490, 970, 2.4));
    });
  }
  // rapid-fire facts: four bays, values under each
  const FKINDS = ['rosette', 'tree', 'tower', 'rosette'];
  function factsPlate(nb = 4) {
    return plate('facts' + nb, (g, meta) => {
      const x0 = 190, x1 = W - 190, y0 = 126, y1 = 520, bw = (x1 - x0) / nb;
      const content = [{ k: 'groundline', y: 486 }], sc = Math.min(1, 4 / nb);
      Array.from({ length: nb }, (_, b) => (nb === 4 ? FKINDS[b] : b === 0 || b === nb - 1 ? 'rosette' : b % 2 ? 'tree' : 'tower')).forEach((k, b) => {
        const cx = x0 + bw * (b + 0.5);
        if (k === 'tree') content.push({ k, x: cx, y: 500, s: 0.72 * sc }); else if (k === 'tower') content.push({ k, x: cx, y: 500, s: 0.7 * sc }); else content.push({ k, x: cx, y: 370, r: 74 * Math.max(0.8, sc), col: b ? C.greenDk : C.blue });
      });
      miniature(g, meta, x0, y0, x1, y1, { bays: nb, ground: 'gold', content, seed: 33 });
      g.strokeStyle = 'rgba(150,90,60,.3)'; g.lineWidth = 1.2;
      for (let b = 1; b < nb; b++) { const x = x0 + bw * b; g.beginPath(); g.moveTo(x, 560); g.lineTo(x, 960); g.stroke(); }
      meta.bays = Array.from({ length: nb }, (_, b) => ({ x0: x0 + bw * b, x1: x0 + bw * (b + 1) }));
      meta.col = { x0: x0, x1: x1, y0: 560, y1: H - MG };
      meta.vines.push(vineV(VX, 150, 970, 1.1)); meta.vines.push(vineV(W - VX, 150, 970, 2.2));
    });
  }

  // ---------------- live layers ----------------
  const SCR = mk(W / 2, H / 2);
  const K = 0.45;
  // burnish highlight: slanted band, lands only on gold (mask), additive
  function sweep(g, pl, xc, alpha, clipX) {
    if (alpha <= 0.01) return;
    // one slanted band: the plate goldness mask, shaped by a soft gradient in a scratch canvas, added once
    const xl = clipX ? clipX[0] : 0, xr = clipX ? clipX[1] : W;
    const top = xc + K * 540, bot = xc - K * 540, HW = 270;
    const x0 = Math.max(xl, Math.floor(Math.min(top, bot) - HW)), x1 = Math.min(xr, Math.ceil(Math.max(top, bot) + HW));
    if (x1 - x0 >= 2) {
      const sx = SCR.getContext('2d'), h0 = x0 >> 1, h1 = (x1 + 1) >> 1, hw = h1 - h0;
      sx.save(); sx.globalCompositeOperation = 'copy'; sx.drawImage(pl.maskH, h0, 0, hw, H / 2, h0, 0, hw, H / 2);
      const nl = Math.hypot(1, K), nx = 1 / nl, ny = K / nl;
      const gr = sx.createLinearGradient((xc - nx * HW) / 2, (540 - ny * HW) / 2, (xc + nx * HW) / 2, (540 + ny * HW) / 2);
      for (const [u, al] of [[0, 0], [0.2, 0.1], [0.36, 0.28], [0.46, 0.55], [0.5, 0.7], [0.54, 0.55], [0.64, 0.28], [0.8, 0.1], [1, 0]]) gr.addColorStop(u, `rgba(255,255,255,${al})`);
      sx.globalCompositeOperation = 'destination-in'; sx.fillStyle = gr; sx.fillRect(h0, 0, hw, H / 2); sx.restore();
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha; g.beginPath(); g.rect(x0, 0, x1 - x0, H); g.clip(); g.drawImage(SCR, h0, 0, hw, H / 2, h0 * 2, 0, hw * 2, H); g.restore();
    }
    // four-point glints where the band crosses strong gold
    for (const [x, y] of pl.meta.sparks) {
      if (clipX && (x < clipX[0] || x > clipX[1])) continue;
      const u = x + K * (y - 540), k = clamp(1 - Math.abs(u - xc) / 70); if (k > 0) glint(g, x, y, k * 1.2, alpha);
    }
  }
  function glint(g, x, y, s, a = 1) {
    if (s <= 0.02) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = '#fff6d0';
    g.beginPath(); g.moveTo(x, y - 18 * s); g.quadraticCurveTo(x, y, x + 18 * s, y); g.quadraticCurveTo(x, y, x, y + 18 * s); g.quadraticCurveTo(x, y, x - 18 * s, y); g.quadraticCurveTo(x, y, x, y - 18 * s); g.fill();
    g.globalAlpha = a * 0.5; g.beginPath(); g.arc(x, y, 6 * s, 0, TAU); g.fill(); g.restore();
  }
  // the light source moves across the leaf: one pass per downbeat (every beat in a chorus)
  function burnish(g, pl, c, o = {}) {
    const arr = o.beats ? M.A.beats : M.A.downbeats;
    const i = M.lastOf(arr, c.t); let t0 = i >= 0 ? arr[i] : -9;
    if (o.from != null && o.from > t0 && o.from <= c.t) t0 = o.from;
    const dur = o.dur || 1.0, p = (c.t - t0) / dur;
    if (p < 0 || p > 1) return;
    const xa = o.x0 ?? -300, xb = o.x1 ?? W + 300, dir = o.rev ? -1 : 1;
    sweep(g, pl, dir > 0 ? lerp(xa, xb, p) : lerp(xb, xa, p), o.alpha ?? 0.8, o.clipX);
  }
  // stained glass twinkle: a few seeded lozenges flash on each beat
  function twinkle(g, pl, c, amt = 1) {
    if (!pl.meta.glass.length) return;
    const bi = Math.max(0, c.beatIdx), b = c.beat * amt;
    g.save(); g.globalCompositeOperation = 'lighter';
    pl.meta.glass.forEach((L, li) => {
      g.save(); g.clip(L.path);
      for (let k = 0; k < 7; k++) {
        const h1 = M.hash(bi * 7.1 + k * 3.3 + li * 11), h2 = M.hash(bi * 5.3 + k * 1.7 + li * 13 + 2);
        const x = lerp(L.x0, L.x1, h1), y = lerp(L.y0, L.y1, h2), a = (0.25 + 0.75 * b) * (0.5 + 0.5 * M.hash(k + li * 9 + bi));
        const gr = g.createRadialGradient(x, y, 0, x, y, 26); gr.addColorStop(0, `rgba(255,255,255,${0.75 * a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(x - 26, y - 26, 52, 52);
      }
      g.restore();
    });
    g.restore();
  }
  // three-lobed ivy leaf
  const LEAFCOL = [C.blue, C.red, C.gold, C.blue, C.red];
  const IVY = (() => { const p = new Path2D(); p.moveTo(0, 0); p.quadraticCurveTo(-10, -6, -14, -18); p.quadraticCurveTo(-6, -14, -2, -22); p.quadraticCurveTo(0, -30, 2, -22); p.quadraticCurveTo(6, -14, 14, -18); p.quadraticCurveTo(10, -6, 0, 0); p.closePath(); return p; })();
  function vines(g, pl, c, amp = 1) {
    const t = c.t, kick = 1 + c.beat * 0.8 * amp;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    pl.meta.vines.forEach((V, vi) => {
      const pts = V.pts.map((p, i) => [clamp(p[0] + Math.sin(t * 2.6 + i * 0.09 + vi) * 2.5 * kick, MG + 4, W - MG - 4), clamp(p[1] + Math.cos(t * 2.1 + i * 0.07) * 2 * kick, MG + 4, H - MG - 8)]);
      g.strokeStyle = '#3a2416'; g.lineWidth = 2.6; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
      const r = M.rng(31 + vi * 7 + Math.round(V.seed * 10));
      for (let i = 3, k = 0; i < pts.length - 3; i += 4 + ((r() * 3) | 0), k++) {
        const p = pts[i], q = pts[i + 1], ta = Math.atan2(q[1] - p[1], q[0] - p[0]);
        // which side faces into the page: vertical vines run bottom-to-top, horizontal left-to-right
        const side = V.h ? -1 : (V.inward > 0 ? 1 : -1) * (k % 3 === 2 ? 0.55 : 1);
        const na = ta + side * (Math.PI / 2 - 0.5) * (k % 2 ? 1 : 0.7), L = 9 + r() * 9, sw = Math.sin(t * 3.6 + k * 1.7 + vi) * 0.32 * kick;
        const ex = p[0] + Math.cos(na + sw * 0.5) * L, ey = p[1] + Math.sin(na + sw * 0.5) * L;
        g.strokeStyle = '#3a2416'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[0] + Math.cos(na) * L * 0.6 + side * 4, p[1] + Math.sin(na) * L * 0.6, ex, ey); g.stroke();
        if (r() < 0.64) {
          const s = 0.8 + r() * 0.22, col = LEAFCOL[(k + vi) % 5];
          g.save(); g.translate(ex, ey); g.rotate(na + Math.PI / 2 + sw); g.scale(s, s);
          g.fillStyle = col; g.fill(IVY); g.strokeStyle = INK; g.lineWidth = 1.6 / s; g.stroke(IVY); g.restore();
        } else {
          dot(g, ex, ey, 5.2, C.gold, INK, 1.4); g.strokeStyle = '#3a2416'; g.lineWidth = 1;
          for (let h = -1; h <= 1; h++) { const a2 = na + h * 0.6 + sw; g.beginPath(); g.moveTo(ex + Math.cos(a2) * 6, ey + Math.sin(a2) * 6); g.lineTo(ex + Math.cos(a2) * 12, ey + Math.sin(a2) * 12); g.stroke(); }
        }
      }
    });
    g.restore();
  }
  // drollery: a snail creeping along the lower vine
  function snail(g, pl, t) {
    const V = pl.meta.vines.find((v) => v.h);
    if (!V) return;
    const span = V.pts[V.pts.length - 1][0] - V.pts[0][0], ph = ((t * 16) % (span - 120));
    const x = V.pts[V.pts.length - 1][0] - 60 - ph, i = clamp(Math.round((x - V.pts[0][0]) / 8), 0, V.pts.length - 1), y = V.pts[i][1] - 6;
    g.save(); g.translate(x, y);
    const body = new Path2D(); body.moveTo(-26, 0); body.quadraticCurveTo(-30, -10, -22, -14); body.lineTo(26, -6); body.quadraticCurveTo(34, -3, 30, 0); body.closePath();
    g.fillStyle = '#efdcb4'; g.fill(body); inkStroke(g, body, 2, 901);
    const wob = Math.sin(t * 6) * 0.2;
    g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-22, -12); g.lineTo(-30, -26 + wob * 10); g.moveTo(-18, -13); g.lineTo(-22, -28 - wob * 8); g.stroke();
    dot(g, -30, -26 + wob * 10, 2.2, INK, null); dot(g, -22, -28 - wob * 8, 2.2, INK, null);
    const sh = new Path2D(); sh.arc(6, -20, 16, 0, TAU); g.fillStyle = C.pink; g.fill(sh); inkStroke(g, sh, 2.2, 902);
    g.strokeStyle = C.blue; g.lineWidth = 2.6; g.beginPath(); for (let a = 0; a < 12; a += 0.2) { const rr = 1 + a * 1.15; const px = 6 + Math.cos(a) * rr, py = -20 + Math.sin(a) * rr; a ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
    g.restore();
  }
  function live(g, pl, c, o = {}) {
    g.drawImage(pl.cv, 0, 0);
    burnish(g, pl, c, o.burnish || {});
    twinkle(g, pl, c, o.tw ?? 1);
    vines(g, pl, c, o.amp ?? 1);
    if (o.snail !== false) snail(g, pl, c.t);
  }

  // ---------------- writing ----------------
  const WET = hex('#0e0704'), DRY = hex(INK), RUB = hex(C.rubric), RUBW = hex('#6e0c10');
  // word written by the pen: left-to-right reveal, wet ink dries over 0.6 s; unsung words wait as leadpoint ghosts
  function penWord(g, str, x, y, size, t, ws, o = {}) {
    const lt = t - ws, font = { size, family: o.family || CG, weight: o.weight || 700, tracking: o.tracking || 0, style: o.style };
    if (lt < 0) { if (o.ghost !== false) inkText(g, str, x, y, { ...font, color: 'rgba(80,55,35,0.07)' }, o.hide); return; }
    const w = o.width || M.measure(g, str, font), p = M.ease.outQuint(clamp(lt / (o.dur || 0.16)));
    const dry = clamp(lt / 0.6), col = o.rubric ? mixc(RUBW, RUB, dry) : mixc(WET, DRY, dry);
    g.save();
    if (p < 1) { g.beginPath(); g.rect(x - size * 0.2, y - size * 1.1, (w + size * 0.4) * p, size * 1.6); g.clip(); }
    inkText(g, str, x, y, { ...font, color: rgba(col) }, o.hide);
    g.restore();
    if (p < 1 && p > 0) { // the nib: a short dark stroke at the writing edge
      g.fillStyle = 'rgba(14,7,4,.55)'; g.fillRect(x - size * 0.2 + (w + size * 0.4) * p - 2, y - size * 0.62, 3, size * 0.7);
    }
  }
  // the word whose first letter went into the illuminated initial: the whole word is written, its first letter
  // set behind the initial and masked off, so the visible glyphs are exactly those of the rest of the word
  function inkText(g, str, x, y, font, hide) {
    if (!hide) { M.text(g, str, x, y, font); return; }
    const off = M.measure(g, hide + str, font) - M.measure(g, str, font);
    g.save(); g.beginPath(); g.rect(x - font.size * 0.03, y - font.size * 1.3, W, font.size * 2); g.clip();
    M.text(g, hide + str, x - off, y, font); g.restore();
  }
  // illuminated initial: gold frame (real leaf), blue or rose field with white filigree, gold or blue letter
  function initial(g, ch, x, y, w, h, t, t0, kind = 0) {
    const lt = t - t0; if (lt < -0.001) return;
    const p = M.ease.outCubic ? M.ease.outCubic(clamp(lt / 0.22)) : M.ease.outQuint(clamp(lt / 0.22));
    g.save(); g.beginPath(); g.rect(x - 8, y - 8, w + 16, (h + 16) * p); g.clip();
    const ins = Math.max(9, w * 0.055);
    // the painted initial is static once laid: cache it (with its absolute gold sample) per letter and place
    const ck = `${ch}|${x}|${y}|${w}|${h}|${kind}`;
    if (!INIT[ck]) INIT[ck] = mk(Math.ceil(w) + 24, Math.ceil(h) + 24, (q) => { q.translate(12 - x, 12 - y); initialBody(q, ch, x, y, w, h, kind, ins); });
    g.drawImage(INIT[ck], x - 12, y - 12);
    g.restore();
    initialBurnish(g, x, y, w, h, lt, ins);
  }
  const INIT = {};
  function initialBody(g, ch, x, y, w, h, kind, ins) {
    g.save(); g.shadowColor = 'rgba(60,30,0,.32)'; g.shadowOffsetX = 4; g.shadowOffsetY = 4; g.fillStyle = C.gold; g.fillRect(x, y, w, h); g.restore();
    const fr = rectP(x, y, w, h); goldFill(g, fr);
    const field = rectP(x + ins, y + ins, w - 2 * ins, h - 2 * ins);
    flat(g, field, kind ? C.pink : C.blue, [x, y, w, h], 7 + kind, { lw: 2.5, n: 30, vari: 14 });
    inkStroke(g, fr, 2.5, ch.charCodeAt(0) + kind * 50);
    // filigree: white spirals in the corners and a pearl row
    g.strokeStyle = kind ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.85)'; g.lineWidth = 1.8;
    for (const [sx, sy, d] of [[x + ins + 22, y + ins + 22, 1], [x + w - ins - 22, y + h - ins - 22, -1], [x + w - ins - 22, y + ins + 22, 1], [x + ins + 22, y + h - ins - 22, -1]]) {
      g.beginPath(); for (let a = 0; a < 9; a += 0.25) { const rr = 1 + a * 1.5; const px = sx + Math.cos(a * d) * rr, py = sy + Math.sin(a * d) * rr; a ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
    }
    for (let k = 0; k < 9; k++) dot(g, x + ins + 14 + k * (w - 2 * ins - 28) / 8, y + h - ins - 9, 1.8, '#fff', null);
    // the letter
    g.font = `900 100px "${FR}"`; const gw = g.measureText(ch).width / 100;
    const s = Math.min(h * 0.8, (w - 2 * ins - 44) / Math.max(0.3, gw));
    g.font = `900 ${s}px "${FR}"`; g.textBaseline = 'alphabetic'; g.textAlign = 'center';
    const lx = x + w / 2, ly = y + h / 2 + s * 0.36;
    g.lineJoin = 'round'; g.lineWidth = Math.max(5, s * 0.045); g.strokeStyle = INK; g.strokeText(ch, lx, ly);
    if (kind) { g.fillStyle = C.blue; g.fillText(ch, lx, ly); }
    else { g.save(); g.fillStyle = GOLDPAT(g); g.translate(0, 0); g.fillText(ch, lx, ly); g.restore(); }
    g.textAlign = 'left';
  }
  function initialBurnish(g, x, y, w, h, lt, ins) {
    // gold laid, then burnished: a band crosses the frame and letter once
    const sp = (lt - 0.12) / 0.6;
    if (sp > 0 && sp < 1) {
      const xc = lerp(x - h * 0.6, x + w + h * 0.6, sp), yc = y + h / 2;
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.rect(x + ins, y + ins, w - 2 * ins, h - 2 * ins); g.clip('evenodd');
      const gr = g.createLinearGradient(xc - 60, yc - 60 * K, xc + 60, yc + 60 * K); gr.addColorStop(0, 'rgba(255,250,220,0)'); gr.addColorStop(0.5, 'rgba(255,250,220,.85)'); gr.addColorStop(1, 'rgba(255,250,220,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x, y, w, h); g.restore();
      glint(g, clamp(xc, x, x + w), y + ins * 0.5, 0.9, 1 - sp);
    }
  }

  // layout: initial spans the first two rows; rows after that return to full width
  const LAY = {};
  function layBlock(g, key, words, col, sizes, o = {}) {
    if (LAY[key]) return LAY[key];
    let best = null;
    const toks0 = words.map((w) => ({ ...w }));
    let letter = '', first = toks0[0] ? toks0[0].w : '';
    const m = first.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}])(.*)$/u);
    if (m) { letter = m[2].toUpperCase(); toks0[0] = { ...toks0[0], w: m[1] + m[3], hide: m[1] ? '' : m[2] }; }
    for (const s of sizes) {
      const lh = s * (o.lineH || 1.12), gap = s * 0.22;
      const font = { size: s, family: CG, weight: 700, tracking: o.tracking || 0 };
      const space = M.measure(g, ' ', font);
      const twoRows = true;
      const boxH = Math.round(lh + s * 0.9), boxW = Math.round(boxH * 0.92);
      const pad = Math.round(s * 0.22); // right padding: the last word and the nib never run flush to the frame
      const avail = (r) => (r < 2 ? col.x1 - col.x0 - boxW - gap : col.x1 - col.x0) - pad;
      const rows = [[]]; let x = 0;
      for (const w of toks0) {
        if (!w.w) { rows[0].push({ ...w, x: 0, width: 0, empty: true }); continue; }
        const str = o.caps ? w.w.toUpperCase() : w.w, ww = M.measure(g, str, font);
        if (x > 0 && x + ww > avail(rows.length - 1)) { rows.push([]); x = 0; }
        rows[rows.length - 1].push({ ...w, str, x, width: ww, hide: w.hide && (o.caps ? w.hide.toUpperCase() : w.hide) }); x += ww + space;
      }
      if (o.split && rows.length === 1) {
        const real = rows[0].filter((w) => !w.empty);
        if (real.length >= 2) {
          let bestJ = 1, bestM = 1e9;
          for (let j = 1; j < real.length; j++) { const w0 = real[j - 1].x + real[j - 1].width, w1 = real[real.length - 1].x + real[real.length - 1].width - real[j].x; const mm = Math.max(w0, w1) + (w1 > w0 ? 0.01 : 0); if (mm < bestM) { bestM = mm; bestJ = j; } }
          const off = real[bestJ].x, empties = rows[0].filter((w) => w.empty);
          rows.length = 0; rows.push([...empties, ...real.slice(0, bestJ)], real.slice(bestJ).map((w) => ({ ...w, x: w.x - off })));
        }
      }
      const n = rows.length;
      const one = n === 1 && !o.split, bh = one ? Math.round(s * 1.18) : boxH, bw = one ? Math.round(s * 1.12) : boxW;
      const textH = (n - 1) * lh + s * 0.9;
      const blockH = Math.max(bh, textH);
      const widest = Math.max(...rows.map((r, ri) => (r.length ? r[r.length - 1].x + r[r.length - 1].width : 0) + (ri < 2 ? bw + gap : 0)));
      best = { s, lh, gap, rows, n, boxW: bw, boxH: bh, letter, blockH, widest, font, fits: n <= (o.maxRows || 3) && blockH <= col.y1 - col.y0 && widest + pad <= col.x1 - col.x0 + 1 };
      if (best.fits) break;
    }
    return (LAY[key] = best);
  }
  // draw a laid-out block: ruling, initial, words, line filler. timing: o.t0 initial time, words carry .s
  function drawBlock(g, B, col, t, o = {}) {
    const ox = o.center ? Math.round((col.x0 + col.x1) / 2 - B.widest / 2) : col.x0;
    const top = Math.round(col.y0 + (col.y1 - col.y0 - B.blockH) * (o.vAlign ?? 0.5));
    const base0 = top + B.s * 0.7 + (B.n === 1 ? (B.boxH - B.s * 0.9) / 2 : 0);
    const alpha = o.alpha ?? 1; if (alpha <= 0.01) return;
    g.save(); g.globalAlpha = alpha;
    // ruling (leadpoint lines at each baseline)
    g.strokeStyle = 'rgba(150,90,60,.32)'; g.lineWidth = 1.2;
    for (let r = 0; r < B.n; r++) { const y = base0 + r * B.lh + 2; g.beginPath(); g.moveTo(r < 2 ? ox + B.boxW + B.gap * 0.5 : ox, y); g.lineTo(o.center ? ox + B.widest : col.x1, y); g.stroke(); }
    if (B.letter) initial(g, B.letter, ox, top, B.boxW, B.boxH, t, o.t0, o.kind || 0);
    let lastEnd = null;
    B.rows.forEach((row, ri) => {
      const rx = ri < 2 ? ox + B.boxW + B.gap : ox, y = base0 + ri * B.lh;
      row.forEach((w) => {
        if (w.empty) return;
        const hero = !o.plain && HERO.test(bare((w.hide || '') + w.w));
        penWord(g, w.str, rx + w.x, y, B.s, t, (w.s ?? 0) - 0.06, { rubric: hero || o.allRubric, width: w.width, tracking: B.font.tracking, ghost: o.ghost, hide: w.hide });
        lastEnd = { x: rx + w.x + w.width, y, s: w.s, e: w.e };
      });
    });
    // line filler: red and blue zigzag that fills the rest of the last ruled line once the line is sung
    if (lastEnd && o.filler !== false) {
      const fx0 = lastEnd.x + B.s * 0.2, fx1 = o.center ? ox + B.widest : col.x1, room = fx1 - fx0;
      const fp = M.ease.outQuint(clamp((t - (lastEnd.s ?? 0) - 0.18) / 0.45));
      if (room > 60 && fp > 0) {
        const n = Math.floor(room * fp / 12), yy = lastEnd.y - B.s * 0.2;
        g.lineWidth = 2.6; g.strokeStyle = C.rubric; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(fx0 + i * 12, yy - 10 + (i % 2) * 14); g.stroke();
        g.strokeStyle = C.blue; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(fx0 + 6 + i * 12, yy - 10 + (i % 2) * 14); g.stroke();
        if (n > 2) dot(g, fx0 + n * 12 + 10, yy - 3, 4, C.gold, INK, 1.2);
      }
    }
    g.restore();
  }
  // rubric label (kicker): vermilion caps with a pilcrow
  function rubric(g, str, x, y, size, p, o = {}) {
    if (p <= 0) return 0;
    g.save(); g.globalAlpha *= clamp(p * 1.5);
    const tw = M.measure(g, str.toUpperCase(), { size, family: CG, weight: 700, tracking: 0.16 });
    const pw = M.measure(g, '¶ ', { size, family: CG, weight: 700 });
    const x0 = o.center ? x - (tw + pw) / 2 : x;
    g.beginPath(); g.rect(x0 - 10, y - size * 1.2, (tw + pw + 20) * M.ease.outQuint(clamp(p)), size * 1.7); g.clip();
    M.text(g, '¶', x0, y, { size, family: CG, weight: 700, color: C.blue });
    M.text(g, str.toUpperCase(), x0 + pw, y, { size, family: CG, weight: 700, tracking: 0.16, color: C.rubric });
    g.restore();
    return tw + pw;
  }

  // wrap, then narrow the measure while the line count holds, so no line is left with one word
  function balWrap(g, str, maxW, font) {
    const lines = M.wrap(g, str, maxW, font); if (lines.length < 2) return lines;
    let lo = maxW * 0.4, hi = maxW;
    for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; const l2 = M.wrap(g, str, mid, font); if (l2.length <= lines.length && l2.every((l) => M.measure(g, l, font) <= mid + 1)) hi = mid; else lo = mid; }
    return M.wrap(g, str, hi + 1, font);
  }
  // exit: the leaf is scraped clean right-to-left (a wipe at full strength, never a translucent crossfade)
  function exitClip(g, out, x0, x1) {
    if (out <= 0) return; const e = M.ease.inOutCubic(clamp(out));
    g.beginPath(); g.rect(x0 + (x1 - x0) * e, 0, (x1 - x0) * (1 - e) + W, H); g.clip();
  }
  function secOf(cue) { return (cue && cue.section) || 'verse'; }
  // the pen keeps pace with the line: when sung word times run late (or past the line's end), the write-on
  // is compressed toward the line start so the last word is fully written by about t1 - 0.5
  const PACED = new Map();
  function paced(line) {
    if (PACED.has(line)) return PACED.get(line);
    const ws = line.words || [], t0 = line.t0, last = ws.length ? ws[ws.length - 1].s ?? t0 : t0;
    const E = Math.max(t0 + 0.1, Math.min(line.t1 - 0.68, t0 + (line.t1 - t0) * 0.85));
    let out = line;
    if (ws.length && last > E) {
      const k = (E - t0) / Math.max(0.01, last - t0);
      out = { ...line, words: ws.map((w) => ({ ...w, s: t0 + Math.max(0, (w.s ?? t0) - t0) * k })) };
    }
    PACED.set(line, out); return out;
  }
  // which plate a lyric line uses
  function lyricPlate(cue, k) {
    const sec = secOf(cue), ci = LYR.indexOf(cue), side = (k + ci) % 2 ? 'R' : 'L';
    // alternate returns of a section get the other arcade (was keyed on the first song's timestamps)
    const nth = LYR.filter((l) => secOf(l) === sec).indexOf(cue) % 2;
    if (sec === 'chorus') return fullPlate('gold', nth ? 4 : 3);
    if (sec === 'call') return fullPlate('rose', 3);
    if (sec === 'outro') return fullPlate(nth ? 'rose' : 'checker', nth ? 2 : 3);
    if (sec === 'pre') return halfPlate(side, 'checker', 'roundels');
    if (sec === 'bridge') return halfPlate(side, 'blue', k % 2 ? 'towers' : 'roundels');
    const vv = ['window', 'tree', 'towers', 'window'];
    return halfPlate(side, 'gold', vv[(k + ci) % 4]);
  }

  // title text: the cue's own, else the film's title, else its first title cue
  function titleText(cue) {
    const tx = (cue && cue.text || '').replace(/\|/g, ' ').trim();
    if (tx) return tx;
    const tc = CUES.find((c) => c.type === 'title' && c.text);
    return (TL.title || (tc ? tc.text : '') || '').trim();
  }
  // title block: two rows if any size allows it, else three rows down to a still-readable 84 px
  function titleBlock(g, key, words, col) {
    const B = layBlock(g, key, words, col, [210, 190, 170, 156, 140, 128, 116], { maxRows: 2, lineH: 1.05 });
    if (B.fits) return B;
    return layBlock(g, key + '-3', words, col, [116, 108, 100, 92, 84], { maxRows: 3, lineH: 1.05 });
  }
  // a one-line rubric that must not run off the page: drop words from the end (whole words only)
  function fitStr(g, str, size, maxW) {
    const f = { size, family: CG, weight: 700, tracking: 0.16 }, ws = String(str).split(' ');
    const n = ws.length; while (ws.length > 1 && M.measure(g, ws.join(' ').toUpperCase() + ' ¶', f) > maxW) ws.pop();
    return ws.length < n ? ws.join(' ').replace(/[,;:–—-]+$/, '') : str;
  }
  // a gap between cues (or before the first): the frontispiece, the title already written under the frieze
  function frontis(g, c) {
    const pl = friezePlate('a', 5, ['tree', 'rosette', 'tower', 'rosette', 'tree']);
    live(g, pl, c, {});
    const words = titleText(null).split(/\s+/).filter(Boolean).map((w) => ({ w, s: -10 }));
    if (!words.length) return;
    const col = { x0: 200, x1: W - 200, y0: 560, y1: 870 };
    drawBlock(g, titleBlock(g, 'frontis', words, col), col, c.t, { center: true, t0: -10, kind: 0, plain: true });
  }

  window.STYLE = {
    name: 'eragothic',
    fonts: [`700 100px "${CG}"`, `600 100px "${CG}"`, `italic 600 40px "${CG}"`, `900 100px "${FR}"`, `800 100px "${FR}"`],
    bg(g, c) { g.fillStyle = C.parch; g.fillRect(0, 0, W, H); if (c && !c.cue) frontis(g, c); },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c;
        const first = cue.t0 < 0.05, LT = first ? lt + 2.5 : lt;
        const pl = friezePlate(first ? 'a' : 'b', first ? 5 : 4, first ? ['tree', 'rosette', 'tower', 'rosette', 'tree'] : ['tower', 'rosette', 'rosette', 'tree']);
        live(g, pl, c, { burnish: { from: first ? null : cue.t0 + 0.1 } });
        const out = M.map(lt, dur - 0.1, dur), a = 1;
        g.save(); exitClip(g, out, 160, W - 160);
        // the sub: one italic line, or two balanced lines when long (the title column gives way)
        const subF = { size: 48, family: CG, weight: 600, style: 'italic' }, subMax = W - 2 * MG - 120;
        let subL = cue.sub ? [cue.sub] : [];
        if (cue.sub && M.measure(g, cue.sub, subF) > subMax) { subF.size = 44; if (M.measure(g, cue.sub, subF) > subMax) subL = balWrap(g, cue.sub, subMax, subF).slice(0, 2); }
        const cap = capOver(cue.t0, cue.t1);
        // a caption over the title takes the foot of the page: the sub (if any) and the block move up
        const lift = cap ? (subL.length ? 90 + (subL.length - 1) * 50 : 30) : 0;
        const col = { x0: 200, x1: W - 200, y0: 560, y1: (subL.length > 1 ? 850 : 870) - lift };
        const words = titleText(cue).split(/\s+/).filter(Boolean).map((w, i) => ({ w, s: cue.t0 + (first ? -2 : 0.35) + i * 0.16 }));
        const B = titleBlock(g, 'title' + cue.t0, words, col);
        drawBlock(g, B, col, t, { center: true, t0: cue.t0 + (first ? -2.4 : 0.15), alpha: a, kind: first ? 0 : 1, plain: true });
        if (cue.kicker) rubric(g, fitStr(g, cue.kicker, 40, W - 2 * MG - 80), W / 2, 525, 40, (LT - 0.1) / 0.35 * a, { center: true });
        if (subL.length) {
          const p = clamp((LT - 0.9) / 0.4) * a, y = (subL.length > 1 ? 912 : 935) - lift;
          if (p > 0) { g.save(); g.beginPath(); g.rect(W / 2 - 900 * p, 860 - lift, 1800 * p, 130); g.clip(); subL.forEach((l, li) => M.text(g, l, W / 2, y + li * subF.size * 1.12, { ...subF, color: INK, align: 'center' })); g.restore(); }
        }
        g.restore();
      },

      lyric(g, cue, c) {
        const { t, lt, dur } = c;
        const LEAD = 0.3, sec = secOf(cue), hero = !!cue.hero;
        // a line hands over only when it is done: the outgoing line stays fully inked until its own t1
        // (or the next line's t0 if they overlap), so the page is never left holding only ghosts
        const swAt = (i) => { const l = cue.lines[i], p = cue.lines[i - 1]; return Math.max(l.t0 - LEAD, Math.min(p.t1, l.t0)); };
        let k = 0; for (let i = 1; i < cue.lines.length; i++) if (swAt(i) <= t) k = i;
        const line = paced(cue.lines[k]), next = cue.lines[k + 1];
        const pl = lyricPlate(cue, k);
        const lineStart = line.t0 - LEAD;
        live(g, pl, c, { burnish: { beats: sec === 'chorus' || sec === 'outro', from: lineStart, dur: sec === 'chorus' ? 0.7 : 1.0, alpha: sec === 'chorus' ? 0.9 : 0.75, rev: (k % 2) === 1 }, tw: sec === 'chorus' ? 1.6 : 1, amp: hero ? 1.8 : 1 });
        const cap = capOver(line.t0 - 0.3, line.t1 + 0.3);
        const col0 = pl.meta.col, col = { ...col0, y1: cap ? Math.min(col0.y1, H - 210) : col0.y1 };
        const full = !!pl.key.startsWith('full');
        const sizes = full ? [196, 180, 164, 150, 138, 126, 116, 112] : [176, 160, 148, 136, 126, 118, 112];
        const B = layBlock(g, `${cue.t0}-${k}-${cap}-${pl.key}`, line.words, col, sizes, { maxRows: full ? 3 : 4, lineH: 1.1, split: true });
        const exitAt = Math.min(next ? swAt(k + 1) : Infinity, cue.t0 + dur);
        const alpha = 1 - M.map(t, exitAt - 0.04, exitAt);
        drawBlock(g, B, col, t, { center: full, t0: lineStart + 0.02, alpha, kind: (k + LYR.indexOf(cue)) % 2 });
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c;
        const big = cue.big == null ? '' : String(cue.big), label = cue.label || '';
        const fi = FACTS.indexOf(cue), side = fi % 2 ? 'L' : 'R';
        const pl = halfPlate(side, fi === FACTS.length - 1 ? 'rose' : 'gold', fi % 2 ? 'tree' : 'window');
        live(g, pl, c, { burnish: { from: cue.t0 + 0.05 } });
        const out = M.map(lt, dur - 0.1, dur), a = 1;
        const col = pl.meta.col, cx = (col.x0 + col.x1) / 2, cw = col.x1 - col.x0;
        g.save(); exitClip(g, out, col.x0 - 30, col.x1 + 30);
        // the value: chrysography (gold letters) on a blue plaque framed in leaf
        const vs = Math.min(210, M.fit(g, big, cw - 150, { family: FR, weight: 800 }, 90, 210));
        const vw = M.measure(g, big, { size: vs, family: FR, weight: 800 });
        const pw = Math.min(cw, vw + 130), ph = Math.round(vs * 1.32), px = col.x0;
        const lsz = 64, lines = label ? balWrap(g, label, cw, { size: lsz, family: CG, weight: 700 }) : [];
        const totH = 80 + ph + 90 + lines.length * lsz * 1.15 + (cue.note ? 70 : 0);
        const py = Math.round(Math.max(170, (col.y0 + col.y1) / 2 - totH / 2 + 80 - 20));
        if (cue.kicker) rubric(g, fitStr(g, cue.kicker, 46, cw), col.x0, py - 40, 46, (lt - 0.05) / 0.3 * a);
        const pp = M.ease.outQuint(clamp((lt - 0.1) / 0.3));
        if (pp > 0 && big) {
          g.save(); g.globalAlpha = a; g.beginPath(); g.rect(px - 10, py - 10, (pw + 20) * pp, ph + 20); g.clip();
          g.save(); g.shadowColor = 'rgba(60,30,0,.35)'; g.shadowOffsetX = 5; g.shadowOffsetY = 6; g.fillStyle = C.gold; g.fillRect(px, py, pw, ph); g.restore();
          goldFill(g, rectP(px, py, pw, ph));
          const f = rectP(px + 14, py + 14, pw - 28, ph - 28); flat(g, f, fi === FACTS.length - 1 ? C.blueDk : C.blue, [px, py, pw, ph], 50 + fi, { lw: 2.5, n: 60 });
          inkStroke(g, rectP(px, py, pw, ph), 3, 950 + fi);
          for (let x = px + 26; x < px + pw - 20; x += 20) { dot(g, x, py + 24, 2.2, '#fff', null); dot(g, x, py + ph - 24, 2.2, '#fff', null); }
          const bx = px + pw / 2 - vw / 2, by = py + ph / 2 + vs * 0.36;
          const wp = M.ease.outQuint(clamp((lt - 0.28) / 0.35));
          g.beginPath(); g.rect(bx - 20, py, (vw + 40) * wp, ph); g.clip();
          g.lineJoin = 'round';
          M.text(g, big, bx, by, { size: vs, family: FR, weight: 800, stroke: INK, lineWidth: Math.max(6, vs * 0.05), noFill: true });
          g.fillStyle = GOLDPAT(g); g.font = M.font(vs, FR, 800); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillText(big, bx, by);
          // burnish across the letters on each downbeat
          const di = M.lastOf(M.A.downbeats, t), d0 = Math.max(di >= 0 ? M.A.downbeats[di] : -9, cue.t0 + 0.5), sp = (t - d0) / 0.8;
          if (sp > 0 && sp < 1) {
            const xc = lerp(px - 200, px + pw + 200, sp);
            g.save(); g.beginPath(); g.moveTo(xc - 40 + ph * K, py); g.lineTo(xc + 40 + ph * K, py); g.lineTo(xc + 40 - ph * K * 0.2, py + ph); g.lineTo(xc - 40 - ph * K * 0.2, py + ph); g.closePath(); g.clip();
            g.fillStyle = '#fff4cc'; g.fillText(big, bx, by); g.restore();
          }
          g.restore();
        }
        // label and note in ink, written
        let y = py + ph + 90;
        g.save(); g.globalAlpha = a;
        lines.forEach((l, i) => { penWord(g, l, col.x0, y + i * lsz * 1.15, lsz, t, cue.t0 + 0.55 + i * 0.18, { dur: 0.32, ghost: false }); });
        y += lines.length * lsz * 1.15 + 30;
        if (cue.note) { const nl = balWrap(g, cue.note, cw, { size: 46, family: CG, weight: 600, style: 'italic' }); nl.forEach((l, i) => penWord(g, l, col.x0, y + 10 + i * 54, 46, t, cue.t0 + 0.9 + i * 0.12, { style: 'italic', weight: 600, dur: 0.3, ghost: false, rubric: true })); }
        g.restore();
        g.restore();
        void cx;
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        const items = cue.items || [], pl = factsPlate(Math.max(2, items.length));
        const i = M.lastOf(items, t);
        // a caption under the facts: values and labels move up so the banderole has the foot of the page
        const cap = capOver(cue.t0, cue.t1);
        live(g, pl, c, { burnish: { dur: 0.6 } });
        const out = M.map(lt, dur - 0.2, dur), a = 1 - out;
        // each item's bay is burnished as its value is written
        items.forEach((it, k) => {
          const bay = pl.meta.bays[k];
          const sp = (t - it.t + 0.02) / 0.55;
          if (sp > 0 && sp < 1) sweep(g, pl, lerp(bay.x0 - 300, bay.x1 + 300, sp), 0.95, [bay.x0, bay.x1]);
        });
        if (cue.kicker) rubric(g, cue.kicker, pl.meta.col.x0, cap ? 588 : 600, 40, (lt + 0.2) / 0.3 * a);
        g.save(); g.globalAlpha = a;
        items.forEach((it, k) => {
          const bay = pl.meta.bays[k], bw = bay.x1 - bay.x0 - 70, cx = (bay.x0 + bay.x1) / 2;
          let s = 120, rows;
          for (s = cap ? 96 : 108; s >= 60; s -= 4) { rows = M.wrap(g, String(it.big), bw, { size: s, family: FR, weight: 800 }); if (rows.length <= 2 && rows.every((r) => M.measure(g, r, { size: s, family: FR, weight: 800 }) <= bw)) break; }
          const y0 = cap ? (rows.length > 1 ? 668 : 720) : (rows.length > 1 ? 730 : 780);
          rows.forEach((r, ri) => {
            const rw = M.measure(g, r, { size: s, family: FR, weight: 800 });
            penWord(g, r, cx - rw / 2, y0 + ri * s * 0.98, s, t, it.t - 0.06 + ri * 0.08, { family: FR, weight: 800, rubric: true, dur: 0.22, width: rw });
          });
          if (it.label) {
            // the label: 40 px, down to 32 px to stay in its bay, then two balanced lines
            const lf = { size: 40, family: CG, weight: 600, style: 'italic' };
            while (lf.size > 32 && M.measure(g, it.label, lf) > bw + 50) lf.size -= 2;
            const ll = M.measure(g, it.label, lf) > bw + 50 ? balWrap(g, it.label, bw + 50, lf).slice(0, 2) : [it.label];
            const ly = (cap ? 850 : 930) - (ll.length - 1) * lf.size * 1.05;
            ll.forEach((l, li) => { const lw = M.measure(g, l, lf); penWord(g, l, cx - lw / 2, ly + li * lf.size * 1.05, lf.size, t, it.t + 0.12 + li * 0.08, { style: 'italic', weight: 600, dur: 0.2, width: lw }); });
          }
          if (k === i) { const p = clamp(1 - (t - it.t) / 0.5); if (p > 0) glint(g, cx, 545, 1.2 * p, 1); }
        });
        g.restore();
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const pin = M.ease.outQuint(clamp(lt / 0.32)), pout = M.ease.inExpo(M.map(lt, dur - 0.18, dur));
        const p = pin * (1 - pout); if (p <= 0.001) return;
        if (!cue.text) return;
        // one line at 46 px (42 px when long), else two balanced lines on a taller banderole
        const cf = { size: 46, family: CG, weight: 600, style: 'italic' }, maxW = W - 2 * MG - 300;
        if (M.measure(g, cue.text, cf) > maxW) cf.size = 42;
        const cl = M.measure(g, cue.text, cf) > maxW ? balWrap(g, cue.text, maxW, cf).slice(0, 2) : [cue.text], size = cf.size;
        const tw = Math.max(...cl.map((l) => M.measure(g, l, cf)));
        const w = tw + 130, h = 82 + (cl.length - 1) * 50, x = W / 2 - w / 2, y = H - MG - h - 18;
        // banderole: a parchment scroll with rolled ends that unrolls from the centre
        g.save(); g.beginPath(); g.rect(W / 2 - (w / 2 + 40) * p, y - 30, (w + 80) * p, h + 60); g.clip();
        const body = new Path2D(); body.moveTo(x + 18, y); body.quadraticCurveTo(W / 2, y - 10, x + w - 18, y); body.lineTo(x + w - 18, y + h); body.quadraticCurveTo(W / 2, y + h - 10, x + 18, y + h); body.closePath();
        g.save(); g.shadowColor = 'rgba(60,30,0,.3)'; g.shadowOffsetX = 4; g.shadowOffsetY = 5; g.fillStyle = C.leaf; g.fill(body); g.restore();
        flat(g, body, C.leaf, [x, y, w, h], 3, { lw: 2.8, n: 20, vari: 8 });
        for (const [ex, d] of [[x + 18, -1], [x + w - 18, 1]]) {
          const roll = new Path2D(); roll.ellipse(ex, y + h / 2 + 6, 16, h / 2 + 6, 0, 0, TAU);
          flat(g, roll, '#e2cfa4', [ex - 16, y - 6, 32, h + 12], 4, { lw: 2.6, n: 0 });
          g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.ellipse(ex + d * 3, y + h / 2 + 6, 7, h / 2 - 6, 0, 0, TAU); g.stroke();
        }
        cl.forEach((l, li) => M.text(g, l, W / 2, y + h / 2 + size * 0.32 + (li - (cl.length - 1) / 2) * 50, { size, family: CG, weight: 600, style: 'italic', color: INK, align: 'center' }));
        g.restore();
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        const pl = friezePlate('cta', 5, ['tower', 'rosette', 'tree', 'rosette', 'tower']);
        live(g, pl, c, { burnish: { from: cue.t0 + 0.1, alpha: 0.7 }, amp: 0.7 });
        if (cue.kicker) rubric(g, fitStr(g, cue.kicker, 34, W - 2 * MG - 80), W / 2, 512, 34, (lt - 0.1) / 0.35, { center: true });
        const ctaText = (cue.text || '').trim() || titleText(null);
        const lines = ctaText.split('|').map((s) => s.trim()).filter(Boolean);
        const words = []; lines.forEach((l, li) => l.split(/\s+/).forEach((w, wi) => words.push({ w, s: cue.t0 + 0.35 + (li * 2 + wi) * 0.16, br: li > 0 && wi === 0 })));
        const col = { x0: MG + 40, x1: W - MG - 40, y0: 540, y1: cue.date ? 770 : 840 };
        const key = 'cta' + cue.t0;
        if (words.length && lines.length !== 2) {
          // no forced break (or more than one): the usual balanced block, two rows
          if (!LAY[key]) LAY[key] = layBlock(g, key, words.map((w) => ({ w: w.w, s: w.s })), col, [150, 140, 130, 120, 112, 104, 96, 88], { maxRows: 2, lineH: 1.04, split: true });
        } else if (words.length && !LAY[key]) {
          // forced break at '|': lay row 0 and row 1 explicitly
          let B = null;
          for (const s of [150, 140, 130, 120, 112, 104]) {
            const lh = s * 1.04, gap = s * 0.22, font = { size: s, family: CG, weight: 700 }, space = M.measure(g, ' ', font);
            const boxH = Math.round(lh + s * 0.9), boxW = Math.round(boxH * 0.92);
            const rows = [[], []]; let x = 0, r = 0;
            words.forEach((w, i) => {
              if (w.br) { r = 1; x = 0; }
              let str = w.w, hide = ''; if (i === 0) { hide = str[0]; str = str.slice(1); }
              const ww = M.measure(g, str, font); rows[r].push({ ...w, str, x, width: ww, hide }); x += ww + space;
            });
            const widest = Math.max(...rows.map((rr) => rr[rr.length - 1].x + rr[rr.length - 1].width)) + boxW + gap;
            B = { s, lh, gap, rows, n: 2, boxW, boxH, letter: words[0].w[0], blockH: Math.max(boxH, lh + s * 0.9), widest, font };
            if (widest <= col.x1 - col.x0 && B.blockH <= col.y1 - col.y0) break;
          }
          LAY[key] = B;
        }
        if (LAY[key]) drawBlock(g, LAY[key], col, t, { center: true, t0: cue.t0 + 0.12, plain: true, kind: 0 });
        // date: a vermilion rubric band, white letters
        if (cue.date) {
          const p = M.ease.outQuint(clamp((lt - 1.0) / 0.35));
          if (p > 0) {
            const ds = 52, dw = M.measure(g, cue.date, { size: ds, family: CG, weight: 700, tracking: 0.12 }) + 120, dh = 72, dx = W / 2 - dw / 2, dy = 786;
            g.save(); g.beginPath(); g.rect(W / 2 - dw / 2 * p - 4, dy - 6, dw * p + 8, dh + 12); g.clip();
            flat(g, rectP(dx, dy, dw, dh), C.red, [dx, dy, dw, dh], 61, { lw: 3, n: 60 });
            for (let x = dx + 16; x < dx + dw - 10; x += 22) { dot(g, x, dy + 9, 2.2, '#fff', null); dot(g, x, dy + dh - 9, 2.2, '#fff', null); }
            M.text(g, cue.date, W / 2, dy + dh / 2 + ds * 0.34, { size: ds, family: CG, weight: 700, tracking: 0.12, color: '#fff8ea', align: 'center' });
            g.restore();
            const sp = (lt - 1.5) / 0.7;
            if (sp > 0 && sp < 1) glint(g, lerp(dx, dx + dw, sp), dy + 6, 1.1, 1);
          }
        }
        // sub: the clauses, each opened by a pilcrow alternating blue and red
        if (cue.sub) {
          const parts = cue.sub.split(' · '), sz = 36;
          const font = { size: sz, family: CG, weight: 700 };
          const pw = M.measure(g, '¶ ', font), sp = 34;
          const ws = parts.map((p) => M.measure(g, p, font) + pw);
          const rowsP = [[]]; let acc = 0; const maxW = W - 2 * MG - 40;
          ws.forEach((w, i) => { if (acc > 0 && acc + w > maxW) { rowsP.push([]); acc = 0; } rowsP[rowsP.length - 1].push(i); acc += w + sp; });
          rowsP.forEach((r, ri) => {
            const rw = r.reduce((s, i) => s + ws[i], 0) + sp * (r.length - 1);
            let x = W / 2 - rw / 2; const y = 960 + ri * 46 - (rowsP.length - 1) * 46;
            r.forEach((i) => {
              const ps = cue.t0 + 1.6 + i * 0.22;
              if (t >= ps) M.text(g, '¶', x, y, { ...font, color: i % 2 ? C.rubric : C.blue });
              penWord(g, parts[i], x + pw, y, sz, t, ps + 0.05, { dur: 0.3, ghost: false, width: ws[i] - pw });
              x += ws[i] + sp;
            });
          });
        }
      },
    },
    post(g, c) {
      // no film grain: the tooth of the parchment and the leaf is baked into each plate
    },
  };
})();
