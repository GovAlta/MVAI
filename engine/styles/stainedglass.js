/* STYLE: stainedglass — "Light Through the Lancets".
 * A dark stone hall with a five-lancet window of jewel glass (cobalt ground, ruby medallions, touches of
 * green / murrey) in near-black lead. Glass glows only where a moving band of sunlight passes; the sun's
 * colour is the clock (dawn → noon → gold → dusk → moonlight). Panels assemble cell by cell on eighth notes,
 * cells ignite on beats in the choruses, the bridge cracks the window and re-leads it one weld per beat.
 * Lyrics are painted in dark grisaille on a pale white-glass banner; the one accent is a gold glass piece
 * leaded in behind the word or number that matters. Titles are incised Roman capitals on a limestone tablet.
 * Ported from Lemo-Opuscar "Stained Glass" (MIT, © 2026 LemoLab). Secular: no religious imagery.
 */
(function () {
  const W = 1920, H = 1080, MARGIN = 96, WS = 1.25;       // world canvases are drawn at WS× for camera zoom
  const SERIF = 'DM Serif Display', ROMAN = 'Cormorant Garamond';
  const INK = '#22170E', INK_SOFT = '#4A3A2A';
  const GLASS = { cobalt: [36, 72, 200], ruby: [192, 24, 42], gold: [236, 170, 40], green: [46, 139, 62], murrey: [138, 44, 94], white: [214, 228, 204] };
  const GOLD = '#F0B83A';
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)

  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const lerp3 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  const hex3 = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

  // ---------------- geometry ----------------
  const LW = [220, 250, 300, 250, 220], GAP = 46, SPRING = 300, BOTTOM = 880, SILL = 906, BW = 20;
  const LX = []; { let x = (W - (LW.reduce((a, b) => a + b, 0) + GAP * 4)) / 2; for (const w of LW) { LX.push(x); x += w + GAP; } }
  function lancetPoly(xl, w, ys, yb, n = 26) {
    const R = 0.85 * w, th = Math.acos(w / (2 * R) - 1), pts = [[xl, yb], [xl, ys]];
    for (let i = 1; i <= n; i++) { const a = Math.PI - (Math.PI - th) * i / n; pts.push([xl + R + R * Math.cos(a), ys - R * Math.sin(a)]); }
    for (let i = 1; i <= n; i++) { const a = (Math.PI - th) - (Math.PI - th) * i / n; pts.push([xl + w - R + R * Math.cos(a), ys - R * Math.sin(a)]); }
    pts.push([xl + w, yb]); return pts;
  }
  const toPath = (pts) => { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); p.closePath(); return p; };
  // Sutherland–Hodgman clip of a polygon against a convex (CCW or CW) polygon
  function clipPoly(subject, clip) {
    let out = subject;
    const area = clip.reduce((s, p, i) => { const q = clip[(i + 1) % clip.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = Math.sign(area);
    for (let i = 0; i < clip.length && out.length; i++) {
      const A = clip[i], B = clip[(i + 1) % clip.length], inp = out; out = [];
      const side = (p) => sg * ((B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0])) >= 0;
      for (let k = 0; k < inp.length; k++) {
        const P = inp[k], Q = inp[(k + 1) % inp.length], pi = side(P), qi = side(Q);
        if (pi) out.push(P);
        if (pi !== qi) {
          const d1 = (B[0] - A[0]) * (P[1] - A[1]) - (B[1] - A[1]) * (P[0] - A[0]), d2 = (B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0]);
          const u = d1 / (d1 - d2); out.push([P[0] + (Q[0] - P[0]) * u, P[1] + (Q[1] - P[1]) * u]);
        }
      }
    }
    return out;
  }
  const polyArea = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
  const centroid = (p) => { let x = 0, y = 0; p.forEach((q) => { x += q[0]; y += q[1]; }); return [x / p.length, y / p.length]; };
  const resample = (pts, n) => { // even arc-length resample of an open polyline
    const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const out = [], L = d[d.length - 1]; let k = 0;
    for (let i = 0; i <= n; i++) { const s = L * i / n; while (k < d.length - 2 && d[k + 1] < s) k++; const u = (s - d[k]) / (d[k + 1] - d[k] || 1); out.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u]); }
    return out;
  };

  let S = null;
  function build(M) {
    const r = M.rng(4711);
    S = { cells: [], lancets: [], crack: [] };
    const cells = S.cells;
    const add = (pts, col, li, kind, extra = {}) => { if (pts.length < 3 || polyArea(pts) < 12) return; const c = centroid(pts); cells.push({ pts, path: toPath(pts), col, li, kind, cx: c[0], cy: c[1], small: polyArea(pts) < 900, ...extra }); };
    const pick = (opts) => { let x = r(), acc = 0; for (const [k, w] of opts) { acc += w; if (x <= acc) return GLASS[k]; } return GLASS[opts[0][0]]; };

    LW.forEach((w, li) => {
      const xl = LX[li], outer = lancetPoly(xl, w, SPRING, BOTTOM), inner = lancetPoly(xl + BW, w - 2 * BW, SPRING, BOTTOM - BW);
      const L = { li, xl, w, outer, inner, outerPath: toPath(outer), innerPath: toPath(inner), meds: [] };
      S.lancets.push(L);
      // medallions
      const iw = w - 2 * BW, rad = iw * 0.43, mx = xl + w / 2;
      const medY = [SPRING + 30, (SPRING + BOTTOM) / 2 + 60, BOTTOM - BW - rad - 34];
      const meds = [{ x: mx, y: medY[0] - 10, r: rad * 0.82 }, { x: mx, y: medY[1], r: rad }, { x: mx, y: medY[2], r: rad * 0.9 }];
      L.meds = meds;
      // quarries (lozenge lattice), clipped to the inner lancet
      const s = 58, ox = xl + w / 2, oy = 20;
      const vtx = (i, j) => { const h = M.hash(i * 31.7 + j * 91.3 + li * 13.1), h2 = M.hash(i * 17.9 + j * 53.1 + li * 7.7 + 3); return [ox + (i - j) * s / 2 + (h - 0.5) * s * 0.16, oy + (i + j) * s * 0.62 + (h2 - 0.5) * s * 0.16]; };
      for (let i = -2; i < 34; i++) for (let j = -2; j < 34; j++) {
        const q = [vtx(i, j), vtx(i + 1, j), vtx(i + 1, j + 1), vtx(i, j + 1)];
        const c = centroid(q); if (c[0] < xl - s || c[0] > xl + w + s || c[1] < 0 || c[1] > BOTTOM + s) continue;
        const cut = clipPoly(q, inner); if (cut.length < 3) continue;
        const cc = centroid(cut), hidden = meds.some((m) => Math.hypot(cc[0] - m.x, cc[1] - m.y) < m.r * 0.9);
        const col = r() < 0.1 ? GLASS.murrey : r() < 0.08 ? GLASS.green : GLASS.cobalt;
        add(cut, col, li, hidden ? 'qh' : 'q', { motif: !hidden && r() < 0.7 });
      }
      // medallion rings
      meds.forEach((m, mi) => {
        const ring = (r0, r1, n, rot, palette) => {
          for (let k = 0; k < n; k++) {
            const a0 = rot + k / n * M.TAU, a1 = rot + (k + 1) / n * M.TAU, pts = [];
            for (let u = 0; u <= 6; u++) { const a = a0 + (a1 - a0) * u / 6; pts.push([m.x + Math.cos(a) * r1, m.y + Math.sin(a) * r1]); }
            for (let u = 6; u >= 0; u--) { const a = a0 + (a1 - a0) * u / 6; pts.push([m.x + Math.cos(a) * r0, m.y + Math.sin(a) * r0]); }
            add(pts, palette[k % palette.length], li, 'm', { med: mi });
          }
        };
        ring(m.r * 0.80, m.r, 14, 0.1 * li, [GLASS.ruby, GLASS.ruby, GLASS.white]);
        ring(m.r * 0.50, m.r * 0.80, 8, 0.4 + mi, mi === 1 ? [GLASS.green, GLASS.murrey] : [GLASS.cobalt, GLASS.green]);
        // centre: six-point star of ruby + gold
        for (let k = 0; k < 6; k++) {
          const a = k / 6 * M.TAU + mi, b = (k + 1) / 6 * M.TAU + mi, am = (a + b) / 2;
          add([[m.x, m.y], [m.x + Math.cos(a) * m.r * 0.5, m.y + Math.sin(a) * m.r * 0.5], [m.x + Math.cos(am) * m.r * 0.5 * 0.98, m.y + Math.sin(am) * m.r * 0.5 * 0.98], [m.x + Math.cos(b) * m.r * 0.5, m.y + Math.sin(b) * m.r * 0.5]], k % 2 ? GLASS.ruby : (li === 2 && mi === 1 ? GLASS.gold : GLASS.murrey), li, 'm', { med: mi });
        }
      });
      // border band, segmented, with pearls
      const ro = resample(outer.slice(1, outer.length - 1).concat([]), 60), ri = resample(inner.slice(1, inner.length - 1), 60);
      // include the vertical sides: outer from bottom-left up, over, down to bottom-right
      const oFull = resample([outer[0], ...outer.slice(1, outer.length - 1), outer[outer.length - 1]], 64);
      const iFull = resample([inner[0], ...inner.slice(1, inner.length - 1), inner[inner.length - 1]], 64);
      for (let k = 0; k < 64; k++) add([oFull[k], oFull[k + 1], iFull[k + 1], iFull[k]], k % 2 ? GLASS.ruby : GLASS.cobalt, li, 'b');
      for (let k = 1; k < 64; k += 2) { const p = oFull[k], q = iFull[k], cx = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2, pts = []; for (let u = 0; u < 10; u++) pts.push([cx + Math.cos(u / 10 * M.TAU) * 5.5, cy + Math.sin(u / 10 * M.TAU) * 5.5]); add(pts, GLASS.white, li, 'p'); }
      void ro; void ri;
    });
    // oculi between the arches
    S.oculi = [];
    for (let k = 0; k < 4; k++) {
      const x = LX[k] + LW[k] + GAP / 2, y = 128, rr = 40;
      S.oculi.push({ x, y, r: rr });
      for (let s2 = 0; s2 < 6; s2++) {
        const a0 = s2 / 6 * M.TAU, a1 = (s2 + 1) / 6 * M.TAU, pts = [[x, y]];
        for (let u = 0; u <= 5; u++) { const a = a0 + (a1 - a0) * u / 5; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
        add(pts, s2 % 2 ? GLASS.ruby : GLASS.cobalt, k < 2 ? 1 : 3, 'o');
      }
    }
    // assembly order: centre lancet + oculi first, then 2/4, then 1/5; each bottom to top
    const rank = [2, 1, 0, 1, 2];
    cells.forEach((c, i) => { c.key = (c.kind === 'o' ? 0 : rank[c.li]) * 10000 + (1200 - c.cy) + M.hash(i) * 40; });
    const order = cells.slice().sort((a, b) => a.key - b.key);
    order.forEach((c, i) => { c.order = i; });
    S.order = order;
    S.n0 = order.filter((c) => c.kind === 'o' || c.li === 2).length;
    S.byY = cells.slice().sort((a, b) => b.cy - a.cy);

    // ---------- textures into canvases ----------
    S.base = mk(W * WS, H * WS); S.lit = mk(W * WS, H * WS);
    paintWall(M, S.base.getContext('2d'));
    paintGlass(M, S.base.getContext('2d'), false);
    paintGlass(M, S.lit.getContext('2d'), true);
    // floor projection: flipped, squashed, blurred, desaturated copy of the lit glass
    const PW = W / 2, PH = (H - SILL) / 2;
    S.proj = mk(PW, PH); const pg = S.proj.getContext('2d');
    pg.filter = 'blur(7px) saturate(0.75)';
    pg.save(); pg.translate(PW / 2, 0); pg.scale(1.18, -1); pg.translate(-PW / 2, -PH);
    pg.drawImage(S.lit, 0, 40 * WS, W * WS, (BOTTOM - 40) * WS, 0, 0, PW, PH * 1.0);
    pg.restore(); pg.filter = 'none';
    // pale-glass banner tile and limestone tile
    S.paleTile = makeTile(M, 512, 256, [228, 233, 212], 41, 0.05);
    S.goldTile = makeTile(M, 256, 256, hex3(GOLD), 57, 0.07);
    S.stoneTile = makeStone(M, 512, 256);
    S.parch = makeTile(M, 512, 128, [234, 222, 194], 77, 0.05);
    S.scratch = mk(W, H); S.sg = S.scratch.getContext('2d');
    S.windowClip = new Path2D(); S.lancets.forEach((L) => S.windowClip.addPath(L.outerPath));
    // cracks (bridge)
    const cr = M.rng(909), ix = W / 2 + 10, iy = 205;
    for (let k = 0; k < 10; k++) {
      let a = k / 10 * M.TAU + (cr() - 0.5) * 0.5, x = ix, y = iy; const pts = [[x, y]], len = 380 + cr() * 620;
      for (let d = 0; d < len; d += 26 + cr() * 18) { a += (cr() - 0.5) * 0.5; x += Math.cos(a) * 34; y += Math.sin(a) * 34; pts.push([x, y]); }
      S.crack.push(pts);
    }
    S.dust = []; const dr = M.rng(31337);
    for (let i = 0; i < 80; i++) S.dust.push({ x: dr() * W, y: dr() * H, v: 6 + dr() * 14, f: 0.2 + dr() * 0.5, ph: dr() * 6.28, s: 1 + dr() * 1.8, a: 0.25 + dr() * 0.45 });
    // timeline anchors
    const cues = window.TIMELINE.cues;
    S.captions = cues.filter((q) => q.type === 'caption');
    // the light/camera keyframes below were authored on a 216.8 s song; other videos replay them on a scaled clock
    // (R = 1 on the original, so it is unchanged there). Section-bound effects use the cues' own times.
    S.R = cl((window.TIMELINE.duration || 216.8) / 216.8, 0.04, 4);
    S.tIntro = 13.4 * S.R;
    // the cell-by-cell assembly plays only under an opening title with room to breathe; otherwise the window starts whole
    S.assemble = cues.some((q) => q.type === 'title' && q.t0 < 0.05) && S.tIntro >= 4;
    const bridge = cues.find((q) => q.section === 'bridge');
    S.tBridge = bridge ? bridge.t0 : 128.3 * S.R; S.tBridgeEnd = bridge ? bridge.t1 : 144.8 * S.R;
    S.tCrack = 131.3 * S.R; S.tRelead = 134.14 * S.R;
    if (bridge) {
      const l1 = bridge.lines[1], l3 = bridge.lines[3];
      if (l1 && l1.words.length) S.tCrack = l1.words[l1.words.length - 1].s;
      if (l3 && l3.words.length) S.tRelead = l3.words[0].s;
    }
    const bi = M.lastOf(M.A.beats, S.tRelead);
    S.weld = S.crack.map((_, k) => M.beat(Math.max(0, bi) + 1 + k * 2));
  }

  function makeTile(M, w, h, base, seed, streak) {
    const c = mk(w, h), g = c.getContext('2d'), r = M.rng(seed);
    g.fillStyle = rgb(base); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const y = r() * h, a = (r() - 0.5) * 0.08; g.strokeStyle = `rgba(${r() < 0.5 ? '255,255,250' : '90,100,80'},${streak * (0.4 + r())})`; g.lineWidth = 1 + r() * 5; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + a * w); g.stroke(); }
    for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, rr = 20 + r() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(255,255,245,${0.05 + r() * 0.06})`); gr.addColorStop(1, 'rgba(255,255,245,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(r() * w, r() * h, 0.6 + r() * 1.2, 0, M.TAU); g.fill(); } // seed bubbles
    return c;
  }
  function makeStone(M, w, h) {
    const c = mk(w, h), g = c.getContext('2d'), r = M.rng(515);
    g.fillStyle = '#CBC2AF'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? `rgba(80,70,55,${r() * 0.10})` : `rgba(255,250,235,${r() * 0.12})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
    for (let i = 0; i < 12; i++) { const x = r() * w, y = r() * h, rr = 30 + r() * 90; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(120,105,85,0.08)'); gr.addColorStop(1, 'rgba(120,105,85,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    return c;
  }

  function paintWall(M, g) {
    g.setTransform(WS, 0, 0, WS, 0, 0);
    const r = M.rng(202);
    g.fillStyle = '#121110'; g.fillRect(0, 0, W, H);
    // ashlar
    for (let y = 0, row = 0; y < SILL; y += 60, row++) {
      let x = -((row % 2) * 70) - r() * 40;
      while (x < W) {
        const bw = 120 + r() * 110, v = 30 + r() * 14;
        g.fillStyle = `rgb(${v + 6},${v + 2},${v - 2})`; g.fillRect(x + 2, y + 2, bw - 4, 56);
        g.fillStyle = 'rgba(255,240,220,0.035)'; g.fillRect(x + 2, y + 2, bw - 4, 3);
        x += bw;
      }
    }
    // darker away from the window (room depth)
    const vg = g.createRadialGradient(W / 2, 520, 300, W / 2, 520, 1150);
    vg.addColorStop(0, 'rgba(8,7,6,0)'); vg.addColorStop(1, 'rgba(8,7,6,0.7)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    // embrasures (lighter splay around each lancet)
    g.lineJoin = 'round';
    for (const L of S.lancets) {
      for (const [lw, col] of [[86, '#24211e'], [56, '#36322d'], [30, '#4a443d'], [12, '#5a534a']]) { g.strokeStyle = col; g.lineWidth = lw; g.stroke(L.outerPath); }
    }
    for (const o of S.oculi) { g.fillStyle = '#4a443d'; g.beginPath(); g.arc(o.x, o.y, o.r + 12, 0, M.TAU); g.fill(); }
    // sill
    g.fillStyle = '#5b544b'; g.fillRect(LX[0] - 60, BOTTOM, LX[4] + LW[4] - LX[0] + 120, SILL - BOTTOM);
    g.fillStyle = '#6f675c'; g.fillRect(LX[0] - 60, BOTTOM, LX[4] + LW[4] - LX[0] + 120, 5);
    // floor: large irregular flagstones in perspective
    g.fillStyle = '#0f0e0d'; g.fillRect(0, SILL, W, H - SILL);
    const rowsY = [SILL, 934, 972, 1024, 1100];
    for (let ri = 0; ri < rowsY.length - 1; ri++) {
      const y0 = rowsY[ri], y1 = rowsY[ri + 1], sc = 1 + (y0 - SILL) / 50;
      let x = -r() * 120;
      while (x < W + 100) {
        const bw = (110 + r() * 120) * sc, v = 26 + r() * 12;
        const sk = (x + bw / 2 - W / 2) * 0.08;
        g.fillStyle = `rgb(${v + 4},${v + 1},${v - 2})`;
        g.beginPath(); g.moveTo(x + 3, y0 + 2); g.lineTo(x + bw - 3, y0 + 2); g.lineTo(x + bw - 3 + sk * (y1 - y0) / 60, y1 - 2); g.lineTo(x + 3 + sk * (y1 - y0) / 60, y1 - 2); g.closePath(); g.fill();
        x += bw;
      }
    }
    const fg = g.createLinearGradient(0, SILL, 0, H); fg.addColorStop(0, 'rgba(0,0,0,0.35)'); fg.addColorStop(1, 'rgba(0,0,0,0.05)');
    g.fillStyle = fg; g.fillRect(0, SILL, W, H - SILL);
  }

  function paintGlass(M, g, lit) {
    g.setTransform(WS, 0, 0, WS, 0, 0);
    const r = M.rng(lit ? 99 : 99); // same seed → same drift in both
    for (const c of S.cells) {
      const drift = 0.9 + r() * 0.2, hd = (r() - 0.5) * 18, ang = r() * Math.PI, thick = 0.91 + r() * 0.18;
      let col = [c.col[0] * drift + hd, c.col[1] * drift - hd * 0.3, c.col[2] * drift];
      if (lit) col = col.map((v) => cl(v * thick, 0, 255));
      else col = lerp3(col.map((v) => v * 0.16), [24, 26, 30], 0.35);
      g.save(); g.clip(c.path);
      g.fillStyle = rgb(col); g.fill(c.path);
      // thickness cloud
      const rr = c.small ? 14 : 46, gr = g.createRadialGradient(c.cx + (r() - 0.5) * 20, c.cy + (r() - 0.5) * 20, 0, c.cx, c.cy, rr);
      gr.addColorStop(0, lit ? 'rgba(255,255,240,0.22)' : 'rgba(150,160,170,0.05)'); gr.addColorStop(1, 'rgba(255,255,240,0)');
      g.fillStyle = gr; g.fillRect(c.cx - rr * 1.5, c.cy - rr * 1.5, rr * 3, rr * 3);
      // streaks at a per-piece angle
      g.strokeStyle = lit ? 'rgba(0,0,20,0.13)' : 'rgba(200,210,220,0.035)'; g.lineWidth = 1.2;
      const dx = Math.cos(ang), dy = Math.sin(ang);
      for (let k = -5; k <= 5; k++) { const ox = c.cx - dy * k * 7, oy = c.cy + dx * k * 7; g.beginPath(); g.moveTo(ox - dx * 60, oy - dy * 60); g.lineTo(ox + dx * 60, oy + dy * 60); g.stroke(); }
      // aged, darker edge by the lead
      g.strokeStyle = lit ? 'rgba(10,0,20,0.32)' : 'rgba(0,0,0,0.25)'; g.lineWidth = c.small ? 6 : 14; g.stroke(c.path);
      // grisaille motif on quarries
      if (c.motif) { g.strokeStyle = lit ? 'rgba(30,15,5,0.45)' : 'rgba(0,0,0,0.3)'; g.lineWidth = 1.6; g.beginPath(); g.arc(c.cx, c.cy, 6, 0, M.TAU); g.stroke(); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(c.cx + Math.cos(k * 1.5708) * 12, c.cy + Math.sin(k * 1.5708) * 12, 1.8, 0, M.TAU); g.fillStyle = g.strokeStyle; g.fill(); } }
      g.restore();
    }
    // lead network
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (const c of S.cells) { g.strokeStyle = '#0b0a09'; g.lineWidth = (c.small ? 3.6 : 5.6) * (lit ? 0.85 : 1); g.stroke(c.path); }
    for (const L of S.lancets) { g.strokeStyle = '#0b0a09'; g.lineWidth = 8; g.stroke(L.innerPath); g.lineWidth = 9; g.stroke(L.outerPath); }
    g.strokeStyle = 'rgba(140,135,125,0.22)'; g.lineWidth = 1; for (const c of S.cells) if (!c.small) g.stroke(c.path);
    // iron saddle bars
    for (const L of S.lancets) for (let y = SPRING - 40; y < BOTTOM - 40; y += 150) { g.fillStyle = '#080807'; g.fillRect(L.xl - 6, y, L.w + 12, 6); g.fillStyle = 'rgba(150,140,130,0.18)'; g.fillRect(L.xl - 6, y, L.w + 12, 1); }
  }

  // ---------------- light & camera state (pure functions of t) ----------------
  const SUN = [[0, '#B9CFFF'], [13.4, '#D6E2FF'], [40, '#FFF6E6'], [61.25, '#FFFAF0'], [84, '#FFDA94'], [124, '#FFC56C'], [128.3, '#FF9E58'], [144.8, '#FFB65E'], [169, '#FF9A4C'], [178, '#FF8F48'], [186, '#8DA4DC'], [217, '#8DA4DC']].map(([t, h]) => [t, hex3(h)]);
  function sunAt(t) {
    for (let i = 0; i < SUN.length - 1; i++) if (t < SUN[i + 1][0]) return lerp3(SUN[i][1], SUN[i + 1][1], sm((t - SUN[i][0]) / (SUN[i + 1][0] - SUN[i][0])));
    return SUN[SUN.length - 1][1];
  }
  function secName(c) {
    const cue = c.cue; if (!cue) return 'verse';
    if (cue.section) return cue.section;
    if (cue.type === 'cta') return 'cta';
    if (c.t < S.tIntro) return 'intro';
    return cue.type;
  }
  const BASE_KEYS = [[0, 0.04], [9.36, 0.18], [13.4, 0.08], [17.72, 0.24], [21.8, 0.08], [49.2, 0.2], [55.58, 0.34], [61.25, 0.6], [84, 0.32], [88.4, 0.52], [91.65, 0.1], [124.4, 0.3], [128.3, 0.05], [144.8, 0.64], [169, 0.42], [175.4, 0.6], [182.06, 0.25], [185.86, 0.08], [189.9, 0.1], [201.6, 0.05]];
  function lightAt(c) {
    const { t, M } = c, sec = secName(c), T = t / S.R;   // T: song clock for the authored keys
    const pc = c.cue && c.cue.section === 'pre' ? c.cue : { t0: 49.2 * S.R, t1: 61.25 * S.R };
    const base = cl(M.track(T, BASE_KEYS, 1, 1.4) + (t > S.tCrack && t < S.tBridgeEnd ? 0.22 * M.e(t, S.tCrack, S.tCrack + 0.5) : 0), 0, 1);
    const bands = [];
    const span0 = LX[0] - 80, span1 = LX[4] + LW[4] + 80;
    if (sec === 'intro' || t < S.tIntro) {
      // knife-thin dawn ray widening on the centre lancet, then drifting outwards
      const wB = 30 + 300 * M.e(T, 0, 3.0, M.ease.inOutCubic), x = W / 2 + 520 * Math.sin(Math.max(0, T - 3) * 0.32) * M.e(T, 3, 6);
      bands.push({ x, w: wB, a: 1 });
    } else if (sec === 'chorus' || (sec === 'outro' && T < 182)) {
      const i = M.lastOf(M.A.downbeats, t), lt = t - M.A.downbeats[i];
      bands.push({ x: span0 + (span1 - span0 + 400) * M.ease.outCubic(cl(lt / 0.75)) - 200, w: 380, a: 1 - 0.5 * cl(lt / 1.4) });
    } else if (sec === 'bridge') {
      bands.push({ x: W / 2 + 380 * Math.sin((t - S.tBridge) * 0.5), w: 160, a: t < S.tCrack ? 0.8 : 0.5 });
    } else if (sec === 'cta' || T > 185) {
      // moonlight only; a thin blue dawn ray returns on the first lancet near the end
      const a = M.e(T, 208.5, 210.5, M.ease.inOutCubic);
      if (a > 0) bands.push({ x: LX[0] + LW[0] / 2, w: 26 + 120 * a, a: a * 0.9 });
    } else {
      // verses/facts/call: the light trucks across the window — the clock
      const dir = T > 91 && T < 128 ? -1 : 1, P = 9.6, u = M.fract((t - S.tIntro) / P);
      const x = dir > 0 ? span0 + (span1 - span0) * u : span1 - (span1 - span0) * u;
      bands.push({ x, w: sec === 'pre' ? 300 + 200 * M.e(t, pc.t0, pc.t1 - 0.25) : 280, a: 1 });
      if (sec === 'pre') bands.push({ x: dir > 0 ? x - (span1 - span0) * 0.5 : x + (span1 - span0) * 0.5, w: 240, a: 0.7 * M.e(t, pc.t0 + 6.38, pc.t0 + 7.8) });
    }
    const inner = M.e(T, 182.06, 184.5, M.ease.inOutCubic);
    return { base, bands, sun: sunAt(T), inner, sec };
  }
  const CAM_Z = [[0, 1.25], [4.39, 1.16], [9.36, 1.0], [13.4, 1.22], [17.72, 1.06], [21.8, 1.24], [49.2, 1.12], [61.25, 1.0], [84, 1.18], [88.4, 1.06], [91.65, 1.26], [124.4, 1.08], [128.3, 1.24], [144.8, 1.0], [169, 1.1], [175.4, 1.02], [189.9, 1.12], [197.5, 1.2], [201.6, 1.08]];
  const CAM_Y = [[0, 470], [9.36, 540], [13.4, 500], [128.3, 380], [144.8, 540], [175.4, 520], [201.6, 470]];
  const FOLLOW = [[0, 0], [13.4, 0.5], [49.2, 0.3], [61.25, 0], [91.65, 0.55], [124.4, 0.2], [128.3, 0], [175.4, 0]];
  function camAt(c, L) {
    const { t, M } = c, T = t / S.R;
    let z = M.track(T, CAM_Z, 1, 0.5), cy = M.track(T, CAM_Y, 1, 0.5);
    const f = M.track(T, FOLLOW, 1, 0.4), bx = L.bands.length ? L.bands[0].x : W / 2;
    let cx = W / 2 + (bx - W / 2) * f;
    if (L.sec === 'chorus') z += 0.012 * c.down;
    // crack shake: two frames
    if (t >= S.tCrack && t < S.tCrack + 0.07) { cx += (Math.round((t - S.tCrack) * 30) % 2 ? -7 : 7); cy += 4; }
    z = cl(z, 1, WS);
    const hw = W / 2 / z, hh = H / 2 / z;
    cx = cl(cx, hw, W - hw); cy = cl(cy, hh, H - hh);
    return { z, x0: cx - hw, y0: cy - hh };
  }
  const camT = (g, cam) => g.setTransform(cam.z, 0, 0, cam.z, -cam.x0 * cam.z, -cam.y0 * cam.z);
  const toScreenX = (cam, x) => (x - cam.x0) * cam.z;

  // alpha profile along the (skewed) band axis, sampled into gradient stops
  function maskGradient(g, L, cam) {
    const dir = [1, 0.32], n = Math.hypot(dir[0], dir[1]), ux = dir[0] / n, uy = dir[1] / n;
    const s0 = -200, s1 = W + 200 + H * uy;
    const gr = g.createLinearGradient(s0 * ux, s0 * uy, s1 * ux, s1 * uy);
    const N = 40;
    for (let i = 0; i <= N; i++) {
      const s = s0 + (s1 - s0) * i / N; let a = L.base;
      for (const b of L.bands) {
        const sb = toScreenX(cam, b.x) * ux + 540 * uy, hw = b.w * cam.z / 2 * ux, d = Math.abs(s - sb) / Math.max(hw, 1);
        a = Math.max(a, b.a * (d < 0.6 ? 1 : Math.exp(-(d - 0.6) * (d - 0.6) * 3.2)));
      }
      gr.addColorStop(i / N, `rgba(0,0,0,${cl(a)})`);
    }
    return gr;
  }

  function drawWindow(g, c) {
    const { M, t } = c;
    const L = lightAt(c), cam = camAt(c, L);
    c.L = L; c.cam = cam;
    const sx = cam.x0 * WS, sy = cam.y0 * WS, sw = W / cam.z * WS, sh = H / cam.z * WS;
    g.drawImage(S.base, sx, sy, sw, sh, 0, 0, W, H);
    // lit glass through the moving light
    const sg = S.sg;
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.globalAlpha = 1;
    sg.clearRect(0, 0, W, H);
    sg.drawImage(S.lit, sx, sy, sw, sh, 0, 0, W, H);
    sg.globalCompositeOperation = 'source-atop'; sg.fillStyle = rgb(L.sun, L.sec === 'cta' || t / S.R > 186 ? 0.42 : 0.22); sg.fillRect(0, 0, W, H);
    sg.globalCompositeOperation = 'destination-in'; sg.fillStyle = maskGradient(sg, L, cam); sg.fillRect(0, 0, W, H);
    sg.globalCompositeOperation = 'source-over';
    g.drawImage(S.scratch, 0, 0);
    if (L.sec === 'chorus' || (L.sec === 'outro' && t / S.R < 182)) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.18 + 0.5 * c.down + 0.12 * c.beat; g.drawImage(S.scratch, 0, 0); g.restore(); }
    // the centre lancet holds its own warm light at night
    if (L.inner > 0) {
      if (!S.scratch2) { S.scratch2 = mk(W, H); S.sg2 = S.scratch2.getContext('2d'); }
      const s2 = S.sg2; s2.setTransform(1, 0, 0, 1, 0, 0); s2.globalCompositeOperation = 'source-over'; s2.clearRect(0, 0, W, H);
      camT(s2, cam); s2.save(); s2.clip(S.lancets[2].outerPath); s2.setTransform(1, 0, 0, 1, 0, 0); s2.drawImage(S.lit, sx, sy, sw, sh, 0, 0, W, H); s2.restore();
      s2.setTransform(1, 0, 0, 1, 0, 0); s2.globalCompositeOperation = 'source-atop'; s2.fillStyle = 'rgba(255,190,110,0.35)'; s2.fillRect(0, 0, W, H);
      s2.globalCompositeOperation = 'source-over';
      g.save(); g.globalAlpha = L.inner * (0.82 + 0.12 * c.beat); g.drawImage(S.scratch2, 0, 0); g.restore();
    }
    // cells ignite on beats (lit glass through a clip of the chosen cells)
    flashCells(g, c, L, cam, sx, sy, sw, sh);
    // assembly (intro): unassembled cells are empty dark openings
    if (S.assemble && t < S.tIntro) assembly(g, c, cam, sx, sy, sw, sh);
    // cracks / re-leading
    if (t >= S.tCrack) drawCracks(g, c, cam);
    // floor projection + shafts + dust
    floorAndShafts(g, c, L, cam);
  }

  function eighthIdx(M, t) { const b = M.beatIndex(t); if (b < 0) return 0; const t0 = M.beat(b), t1 = M.beat(b + 1); return b * 2 + (t > (t0 + t1) / 2 ? 1 : 0); }
  function eighthTime(M, k) { const b = k >> 1, t0 = M.beat(b), t1 = M.beat(b + 1); return k % 2 ? (t0 + t1) / 2 : t0; }

  function assembly(g, c, cam, sx, sy, sw, sh) {
    const { M, t } = c, total = S.order.length;
    const k0 = eighthIdx(M, 0.2), kEnd = eighthIdx(M, 11.8 * S.R), kNow = eighthIdx(M, t);
    const steps = Math.max(1, kEnd - k0), per = Math.ceil((total - S.n0) / steps);
    const nAt = (k) => Math.min(total, S.n0 + Math.max(0, k - k0) * per);
    const n = t < 0.2 ? S.n0 : nAt(kNow);
    if (n < total) {
      g.save(); camT(g, cam); const p = new Path2D();
      for (let i = n; i < total; i++) p.addPath(S.order[i].path);
      g.fillStyle = '#060607'; g.fill(p); g.restore();
    }
    // the batch just placed flashes in (appears by being lit)
    for (let k = Math.max(k0, kNow - 2); k <= kNow; k++) {
      if (t < 0.2) break;
      const a = nAt(k - 1), b = nAt(k), lt = t - eighthTime(M, k); if (b <= a || lt < 0) continue;
      const p = new Path2D(); for (let i = a; i < b; i++) p.addPath(S.order[i].path);
      g.save(); camT(g, cam); g.clip(p); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.9 * Math.exp(-lt * 5); g.drawImage(S.lit, sx, sy, sw, sh, 0, 0, W, H); g.restore();
    }
  }

  function flashCells(g, c, L, cam, sx, sy, sw, sh) {
    const { M, t } = c, sec = L.sec;
    let per = 0, useDown = false;
    if (sec === 'chorus') per = 30; else if (sec === 'outro' && t / S.R < 186) per = 34; else if (sec === 'pre') per = 14; else if (sec === 'cta') { per = 10; useDown = true; } else if (t > S.tIntro && sec !== 'bridge') { per = 10; useDown = true; }
    if (!per) return;
    const arr = useDown ? M.A.downbeats : M.A.beats, i = M.lastOf(arr, t); if (i < 0) return;
    for (let k = Math.max(0, i - 1); k <= i; k++) {
      const lt = t - arr[k], a = Math.exp(-lt * (useDown ? 2.5 : 4.5)) * (sec === 'cta' ? 0.5 : 0.75); if (a < 0.03) continue;
      const r = M.rng(k * 131 + (useDown ? 7 : 0)), p = new Path2D(), N = S.cells.length;
      if (sec === 'pre') { // rising: cells picked from a band climbing the window
        const pc = c.cue && c.cue.section === 'pre' ? c.cue : { t0: 49.2 * S.R, t1: 61.25 * S.R };
        const u = M.map(t, pc.t0, pc.t1), lo = Math.floor((1 - u) * (N - 120));
        for (let j = 0; j < per; j++) p.addPath(S.byY[cl(lo + Math.floor(r() * 120), 0, N - 1)].path);
      } else if (sec === 'cta') { for (let j = 0; j < per; j++) { const cc = S.cells[Math.floor(r() * N)]; if (cc.li === 2) p.addPath(cc.path); } }
      else for (let j = 0; j < per; j++) { const cc = S.cells[Math.floor(r() * N)]; if (cc.kind !== 'p' && cc.kind !== 'qh') p.addPath(cc.path); }
      g.save(); camT(g, cam); g.clip(p); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a;
      g.drawImage(S.lit, sx, sy, sw, sh, 0, 0, W, H); g.restore();
    }
  }

  function drawCracks(g, c, cam) {
    const { M, t } = c, lt = t - S.tCrack;
    g.save(); camT(g, cam); g.clip(S.windowClip); g.lineJoin = 'round'; g.lineCap = 'round';
    S.crack.forEach((pts, k) => {
      const p = M.map(lt, k * 0.012, 0.26 + k * 0.012), n = Math.max(1, Math.floor(p * (pts.length - 1)));
      if (p <= 0) return;
      const path = new Path2D(); path.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= n; i++) path.lineTo(pts[i][0], pts[i][1]);
      const tw = S.weld[k], leaded = t >= tw;
      if (!leaded) {
        g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,236,200,0.22)'; g.lineWidth = 10; g.stroke(path);
        g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(255,250,236,0.95)'; g.lineWidth = 2.6; g.stroke(path);
      } else {
        g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#0b0a09'; g.lineWidth = 6; g.stroke(path);
        g.strokeStyle = 'rgba(150,140,130,0.25)'; g.lineWidth = 1; g.stroke(path);
        const sl = t - tw;
        if (sl < 0.35) { const e = pts[pts.length - 1], m = pts[Math.floor(pts.length / 2)]; for (const q of [m, e]) { const rr = 26 * (1 - sl / 0.35) + 4; const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], rr); gr.addColorStop(0, `rgba(255,240,200,${0.95 * (1 - sl / 0.35)})`); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(q[0] - rr, q[1] - rr, rr * 2, rr * 2); } }
      }
    });
    g.restore();
    if (lt < 0.45) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,245,225,${0.32 * (1 - lt / 0.45)})`; g.fillRect(0, 0, W, H); g.restore(); }
  }

  function floorAndShafts(g, c, L, cam) {
    const { M, t } = c;
    let amt = L.base * 0.5; for (const b of L.bands) amt = Math.max(amt, b.a * 0.55);
    amt = Math.max(amt, L.inner * 0.5);
    g.save(); camT(g, cam);
    g.beginPath(); g.rect(0, SILL, W, H - SILL); g.clip();
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.55 * amt;
    g.drawImage(S.proj, 0, SILL, W, H - SILL);
    // a soft sun-coloured patch under each band
    for (const b of L.bands) {
      const x = b.x + 140, gr = g.createRadialGradient(x, SILL + 90, 0, x, SILL + 90, b.w * 1.1);
      gr.addColorStop(0, rgb(L.sun, 0.22 * b.a)); gr.addColorStop(1, rgb(L.sun, 0));
      g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x - b.w * 1.2, SILL, b.w * 2.4, H - SILL);
    }
    g.restore();
    // shafts (additive, near 0 at the window, peaking ~40% down) + dust inside them
    g.save(); camT(g, cam); g.globalCompositeOperation = 'lighter';
    for (const b of L.bands) {
      const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, dx = 260;
      const gr = g.createLinearGradient(0, 120, 0, H);
      gr.addColorStop(0, rgb(L.sun, 0)); gr.addColorStop(0.4, rgb(L.sun, 0.07 * b.a)); gr.addColorStop(1, rgb(L.sun, 0.015 * b.a));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0, 120); g.lineTo(x1, 120); g.lineTo(x1 + dx, H); g.lineTo(x0 + dx * 0.7, H); g.closePath(); g.fill();
    }
    g.restore();
    if (L.bands.length) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const d of S.dust) {
        const y = ((d.y + t * d.v) % H + H) % H, x = d.x + 14 * Math.sin(t * d.f + d.ph);
        let inS = 0; for (const b of L.bands) { const bx = toScreenX(cam, b.x + 260 * (y / H)), hw = b.w * cam.z / 2; inS = Math.max(inS, b.a * cl(1 - Math.abs(x - bx) / hw)); }
        if (inS < 0.05) continue;
        g.fillStyle = rgb(L.sun, d.a * inS * 0.7); g.fillRect(x, y, d.s, d.s);
      }
      g.restore();
    }
  }

  // ---------------- type surfaces ----------------
  // pale white-glass banner (screen space), with sag, rolled ends, lead border and seams
  function bannerPath(x0, y0, x1, y1, sag) {
    const p = new Path2D(); const cx = (x0 + x1) / 2;
    p.moveTo(x0, y0); p.quadraticCurveTo(cx, y0 + sag, x1, y0); p.lineTo(x1, y1); p.quadraticCurveTo(cx, y1 + sag, x0, y1); p.closePath(); return p;
  }
  function drawBanner(g, c, box, o = {}) {
    const { x0, y0, x1, y1 } = box, sag = o.sag ?? 10, tile = o.tile || S.paleTile;
    const p = bannerPath(x0, y0, x1, y1, sag);
    g.save();
    // shadow on the wall/glass behind
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.translate(10, 14); g.fill(p); g.translate(-10, -14);
    g.fillStyle = g.createPattern(tile, 'repeat'); g.fill(p);
    // sun warms the glass a little; the banner is always lit from behind
    g.save(); g.clip(p);
    const L = c.L; if (L) { g.fillStyle = rgb(L.sun, 0.10); g.fillRect(x0, y0 - 20, x1 - x0, y1 - y0 + 40); }
    const vg = g.createLinearGradient(0, y0, 0, y1 + sag); vg.addColorStop(0, 'rgba(255,255,250,0.10)'); vg.addColorStop(1, 'rgba(60,70,50,0.10)');
    g.fillStyle = vg; g.fillRect(x0, y0 - 20, x1 - x0, y1 - y0 + 40);
    // gold pieces (accent) leaded into the banner
    for (const q of o.gold || []) {
      if (q.p <= 0) continue;
      g.fillStyle = g.createPattern(S.goldTile, 'repeat'); g.globalAlpha = 1; g.fillRect(q.x, q.y, q.w, q.h);
      if (q.flash > 0) { g.fillStyle = `rgba(255,248,220,${0.55 * q.flash})`; g.fillRect(q.x, q.y, q.w, q.h); }
      g.strokeStyle = '#0d0c0b'; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeRect(q.x, q.y, q.w, q.h);
    }
    // seams
    g.strokeStyle = '#0d0c0b'; g.lineWidth = 5;
    for (const sx of o.seams || []) { g.beginPath(); g.moveTo(sx, y0 - 10); g.lineTo(sx, y1 + sag + 10); g.stroke(); }
    for (const sy of o.hseams || []) { g.beginPath(); g.moveTo(x0, sy); g.lineTo(x1, sy); g.stroke(); }
    g.restore();
    g.strokeStyle = '#0d0c0b'; g.lineWidth = 9; g.lineJoin = 'round'; g.stroke(p);
    // rolled ends
    if (o.rolls !== false) for (const [x, s] of [[x0, -1], [x1, 1]]) {
      const rw = 28, rx = s < 0 ? x - rw + 6 : x - 6, ry0 = y0 - 16, ry1 = y1 + 16;
      const gr = g.createLinearGradient(rx, 0, rx + rw, 0);
      gr.addColorStop(0, '#A9AE98'); gr.addColorStop(0.45, '#EEF1E2'); gr.addColorStop(1, '#8E937D');
      g.fillStyle = gr; M_rr(g, rx, ry0, rw, ry1 - ry0, 12); g.fill();
      g.strokeStyle = '#0d0c0b'; g.lineWidth = 6; g.stroke();
    }
    g.restore();
  }
  function M_rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

  // a soft light band revealing a surface: shade beyond the front; front moves 0→1 over the box
  function shade(g, box, u, dark = 0.82, glint = true) {
    if (u >= 1) return;
    const { x0, y0, x1, y1 } = box, w = x1 - x0, soft = 260, fx = x0 - soft + (w + soft * 2) * u;
    g.save(); g.beginPath(); g.rect(x0 - 40, y0 - 40, w + 80, y1 - y0 + 80); g.clip();
    const gr = g.createLinearGradient(fx - soft, 0, fx + soft, 0);
    gr.addColorStop(0, 'rgba(10,8,6,0)'); gr.addColorStop(1, `rgba(10,8,6,${dark})`);
    g.fillStyle = gr; g.fillRect(fx - soft, y0 - 40, soft * 2, y1 - y0 + 80);
    g.fillStyle = `rgba(10,8,6,${dark})`; g.fillRect(fx + soft, y0 - 40, Math.max(0, x1 + 40 - fx - soft), y1 - y0 + 80);
    if (glint && u > 0) { const gg = g.createLinearGradient(fx - 120, 0, fx + 60, 0); gg.addColorStop(0, 'rgba(255,240,210,0)'); gg.addColorStop(0.7, 'rgba(255,240,210,0.16)'); gg.addColorStop(1, 'rgba(255,240,210,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = gg; g.fillRect(fx - 120, y0 - 40, 180, y1 - y0 + 80); }
    g.restore();
  }

  // limestone tablet with incised capitals
  function tablet(g, box) {
    const { x0, y0, x1, y1 } = box;
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x0 + 12, y0 + 16, x1 - x0, y1 - y0);
    g.fillStyle = g.createPattern(S.stoneTile, 'repeat'); g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = 'rgba(255,250,235,0.35)'; g.fillRect(x0, y0, x1 - x0, 3);
    g.fillStyle = 'rgba(40,32,22,0.45)'; g.fillRect(x0, y1 - 4, x1 - x0, 4);
    // carved border rule
    g.strokeStyle = 'rgba(60,50,38,0.55)'; g.lineWidth = 2.5; g.strokeRect(x0 + 18, y0 + 18, x1 - x0 - 36, y1 - y0 - 36);
    g.strokeStyle = 'rgba(255,250,235,0.4)'; g.lineWidth = 1.5; g.strokeRect(x0 + 20, y0 + 20, x1 - x0 - 36, y1 - y0 - 36);
    g.restore();
  }
  function incised(M, g, str, x, y, o) {
    M.text(g, str, x, y + 2, { ...o, color: 'rgba(255,250,236,0.75)' });   // light lower lip
    M.text(g, str, x, y, { ...o, color: '#2A2219' });
  }

  function captionActive(t) { return S.captions.some((q) => t >= q.t0 && t < q.t1); }
  const strip = (w) => w.replace(/[^A-Za-z'’]/g, '');

  window.STYLE = {
    name: 'stainedglass',
    fonts: [`400 100px "${SERIF}"`, `600 100px "${ROMAN}"`, `700 100px "${ROMAN}"`, `italic 600 60px "${ROMAN}"`],

    bg(g, c) {
      if (!S) build(c.M);
      g.fillStyle = '#0a0908'; g.fillRect(0, 0, W, H);
      drawWindow(g, c);
    },

    cues: {
      title(g, cue, c) {
        const { M, lt, dur } = c;
        const lead = cue.t0 === 0 ? 1.1 : 0, L = lt + lead;
        const o = { size: 150, family: ROMAN, weight: 700, tracking: 0.08 };
        let lines = [cue.text];
        if (M.measure(g, cue.text, o) > 1300) {
          const ws = cue.text.split(' '); let best = 1, bd = 1e9;
          for (let k = 1; k < ws.length; k++) { const a = M.measure(g, ws.slice(0, k).join(' '), o), b = M.measure(g, ws.slice(k).join(' '), o); if (Math.max(a, b) < bd) { bd = Math.max(a, b); best = k; } }
          lines = [ws.slice(0, best).join(' '), ws.slice(best).join(' ')];
        }
        o.size = Math.min(170, ...lines.map((l) => M.fit(g, l, 1300, { ...o }, 90, 170)));
        if (Math.max(...lines.map((l) => M.measure(g, l, o))) > 1300) {   // too long for two lines: wrap (3–4 lines), never below 84 px
          for (const s of [110, 100, 92, 84]) { o.size = s; lines = M.wrap(g, cue.text, 1300, o); if (lines.length <= 3) break; }
        }
        const lh = o.size * 1.0, ko = { size: 38, family: ROMAN, weight: 700, tracking: 0.22 }, so = { size: 52, family: ROMAN, weight: 600, style: 'italic' };
        const kick = cue.kicker ? cue.kicker.toUpperCase() : '';
        if (kick) ko.size = Math.max(28, Math.min(38, M.fit(g, kick, 1400, { ...ko }, 28, 38)));
        const subs = cue.sub ? M.wrap(g, cue.sub, 1400, so) : [];
        const tw = Math.max(...lines.map((l) => M.measure(g, l, o)), kick ? M.measure(g, kick, ko) : 0, ...subs.map((l) => M.measure(g, l, so)));
        const kH = kick ? 76 : 0, sH = subs.length ? 90 + (subs.length - 1) * 62 : 0;
        const bw = Math.min(Math.max(tw, 900) + 200, W - 2 * MARGIN + 40), bh = kH + lines.length * lh + sH + 120;
        const cy = 500, box = { x0: W / 2 - bw / 2, y0: cy - bh / 2, x1: W / 2 + bw / 2, y1: cy + bh / 2 };
        tablet(g, box);
        let y = box.y0 + 60;
        if (kick) { incised(M, g, kick, W / 2, y + 32, { ...ko, align: 'center' }); y += kH; }
        lines.forEach((l) => { y += lh * 0.80; incised(M, g, l, W / 2, y, { ...o, align: 'center' }); y += lh * 0.20; });
        if (subs.length) { g.fillStyle = 'rgba(60,50,38,0.5)'; g.fillRect(W / 2 - 50, y + 12, 100, 2); subs.forEach((l, i) => M.text(g, l, W / 2, y + 68 + i * 62, { ...so, color: INK_SOFT, align: 'center' })); }
        // revealed by a band of light; exit: the light leaves fast
        const u = M.e(L, 0.0, 0.85, M.ease.inOutSine), out = M.e(lt, dur - 0.25, dur, M.ease.inExpo);
        shade(g, box, u);
        if (out > 0) { g.fillStyle = `rgba(10,8,6,${0.9 * out})`; g.fillRect(box.x0 - 20, box.y0 - 20, bw + 60, bh + 60); }
      },

      lyric(g, cue, c) {
        const { M, t } = c;
        const lines = cue.lines, hero = !!cue.hero;
        const cont = lines.map((l, i) => i > 0 && l.t0 - lines[i - 1].t1 < 0.9);
        const start = lines.map((l, i) => l.t0 - (cont[i] ? 0.2 : 0.4));
        const end = lines.map((l, i) => (i + 1 < lines.length && cont[i + 1]) ? start[i + 1] : Math.min(l.t1 + 0.35, cue.t1));
        let li = -1; for (let i = 0; i < lines.length; i++) if (t >= start[i] && t < end[i]) li = i;
        if (li < 0) return;
        const layout = (i) => {
          const ln = lines[i], maxW = 1380; let size, lay;
          for (const s of (hero ? [168, 156, 144, 132, 120, 112] : [132, 124, 116, 112])) { size = s; lay = M.layoutWords(g, ln.words, { size: s, family: SERIF, weight: 400, maxW, lineH: 1.06, align: 'center' }); if (lay.rows <= 2) break; }
          const widest = Math.max(...lay.map((w) => Math.abs(w.x) + w.width, 0), ...lay.map((w) => -w.x));
          let rw = 0; for (const w of lay) rw = Math.max(rw, Math.abs(w.x + w.width), Math.abs(w.x));
          const bw = Math.max(rw * 2 + 170, 820), bh = lay.rows * size * 1.06 + size * 0.62;
          void widest; return { lay, size, bw, bh };
        };
        const cur = layout(li);
        let bw = cur.bw, bh = cur.bh;
        if (cont[li]) { const pv = layout(li - 1), m = M.sp(t - start[li], 'snappy'); bw = pv.bw + (cur.bw - pv.bw) * m; bh = pv.bh + (cur.bh - pv.bh) * m; }
        const open = cont[li] ? 1 : M.sp(t - start[li], 'snappy');
        const nextCont = li + 1 < lines.length && cont[li + 1];
        const close = nextCont ? 0 : M.ease.inExpo(M.map(t, end[li] - 0.2, end[li]));
        const k = cl(open) * (1 - close);
        if (k <= 0.01) return;
        const CY = { verse: c.t / S.R > 91 ? 430 : 545, pre: 455, chorus: 480, call: 520, bridge: 520, outro: 500 };
        const cy = Math.min(CY[cue.section] ?? 490, 860 - bh / 2) - (captionActive(t) ? 10 : 0);
        const w = bw * k, box = { x0: W / 2 - w / 2, y0: cy - bh / 2, x1: W / 2 + w / 2, y1: cy + bh / 2 };
        const { lay, size } = cur, lh = size * 1.06;
        const textOn = k >= 0.75 && !(cont[li] && t - start[li] < 0.1);
        const yTop = cy - (lay.rows * lh) / 2 + size * 0.74 - size * 0.02;
        // seams between some words, gold pieces behind hero words
        const seams = [], gold = [];
        if (textOn) {
          let acc = 0;
          lay.forEach((wd, j) => {
            const nx = lay[j + 1];
            acc += wd.width;
            if (nx && nx.row === wd.row && acc > 380) { seams.push(W / 2 + (wd.x + wd.width + nx.x) / 2); acc = 0; }
            if (nx && nx.row !== wd.row) acc = 0;
            if (HERO.test(strip(wd.w))) {
              const p = t >= wd.s - 0.06 ? 1 : 0;
              const lt = t - wd.s + 0.06;
              gold.push({ x: W / 2 + wd.x - 14, y: yTop + wd.row * lh - size * 0.80, w: wd.width + 28, h: size * 1.02, p, flash: p ? Math.exp(-lt * 6) : 0 });
            }
          });
        }
        drawBanner(g, c, box, { gold, sag: 8 });
        if (!textOn) return;
        g.save(); g.beginPath(); g.rect(box.x0, box.y0 - 20, box.x1 - box.x0, box.y1 - box.y0 + 40); g.clip();
        for (const wd of lay) {
          const x = W / 2 + wd.x, y = yTop + wd.row * lh, o = { size, family: SERIF, weight: 400, color: INK };
          const lt = t - wd.s + 0.06;
          // unsung: faint grisaille already painted on the glass
          g.globalAlpha = 0.14; M.text(g, wd.w, x, y, o); g.globalAlpha = 1;
          if (lt >= 0) {
            const p = M.ease.outCubic(cl(lt / 0.12));
            g.save(); g.beginPath(); g.rect(x - 12, y - size, (wd.width + 24) * p, size * 1.35); g.clip();
            if (!HERO.test(strip(wd.w))) { const h = Math.exp(-lt * 5); if (h > 0.03) { g.fillStyle = `rgba(255,246,214,${0.5 * h})`; g.fillRect(x - 12, y - size * 0.8, wd.width + 24, size * 1.02); } }
            M.text(g, wd.w, x, y, o);
            g.restore();
          }
        }
        g.restore();
      },

      fact(g, cue, c) {
        const { M, lt, dur } = c;
        panel(g, c, { kicker: cue.kicker, big: cue.big, label: cue.label, note: cue.note, lt, dur, bigT: 0.22, bigMax: 230 });
      },

      facts(g, cue, c) {
        const { M, t, lt, dur } = c;
        const i = Math.max(0, M.lastOf(cue.items, t)), it = cue.items[i];
        const bigMax = 210;
        // fixed panel size across items
        const fixedW = Math.max(...cue.items.map((q) => M.measure(g, q.big, { size: Math.min(bigMax, M.fit(g, q.big, 1200, { family: SERIF }, 100, bigMax)), family: SERIF })));
        panel(g, c, { kicker: cue.kicker, big: it.big, label: it.label, lt, dur, bigT: i === 0 ? 0.22 : it.t - cue.t0, bigMax, fixedW, prog: [i, cue.items.length], swapAt: it.t - cue.t0 });
      },

      caption(g, cue, c) {
        const { M, lt, dur } = c;
        const o = { size: 40, family: ROMAN, weight: 700, tracking: 0.02 }, maxW = W - 2 * MARGIN - 160;
        if (!cue.text) return;
        let cl2 = [cue.text];
        if (M.measure(g, cue.text, o) > maxW) { o.size = 34; if (M.measure(g, cue.text, o) > maxW) cl2 = M.wrap(g, cue.text, Math.max(maxW * 0.6, M.measure(g, cue.text, o) / 2 + 60), o); }
        const tw = Math.max(...cl2.map((l) => M.measure(g, l, o))), bw = tw + 120, bh = 74 + (cl2.length - 1) * 46, cy = H - MARGIN - bh / 2 - 8;
        const open = M.sp(lt, 'snappy') * (1 - M.ease.inExpo(M.map(lt, dur - 0.2, dur)));
        if (open <= 0.01) return;
        const w = bw * open, box = { x0: W / 2 - w / 2, y0: cy - bh / 2, x1: W / 2 + w / 2, y1: cy + bh / 2 };
        drawBanner(g, c, box, { tile: S.parch, sag: 5 });
        if (open >= 0.75) cl2.forEach((l, i) => M.text(g, l, W / 2, cy + 12 + (i - (cl2.length - 1) / 2) * 46, { ...o, color: INK, align: 'center' }));
      },

      cta(g, cue, c) {
        const { M, lt } = c;
        const TLc = window.TIMELINE.cues, mainTitle = TLc.filter((q) => q.type === 'title' && q.text).sort((a, b) => b.text.split(' ').length - a.text.split(' ').length)[0];
        const text = cue.text || window.TIMELINE.title || (mainTitle && mainTitle.text) || '';
        let lines = text.split('|').map((s) => s.trim()).filter(Boolean);
        const o = { size: 128, family: ROMAN, weight: 700, tracking: 0.06 };
        o.size = Math.min(128, ...lines.map((l) => M.fit(g, l, 1240, { ...o }, 80, 128)));
        if (lines.some((l) => M.measure(g, l, o) > 1240)) lines = lines.flatMap((l) => {   // balanced two-way split of an over-long line
          if (M.measure(g, l, o) <= 1240) return [l];
          const ws = l.split(' '); let best = [l], bd = 1e9;
          for (let k = 1; k < ws.length; k++) { const A = ws.slice(0, k).join(' '), B = ws.slice(k).join(' '), m = Math.max(M.measure(g, A, o), M.measure(g, B, o)); if (m < bd) { bd = m; best = [A, B]; } }
          return best.flatMap((x) => (M.measure(g, x, o) > 1240 ? M.wrap(g, x, 1240, o) : [x]));
        });
        if (!lines.length && !cue.date && !cue.sub) return;   // nothing to carve: leave the window alone
        const tw = Math.max(0, ...lines.map((l) => M.measure(g, l, o)));
        const bw = tw + 200, bh = 80 + lines.length * o.size * 1.0 + 70;
        const box = { x0: W / 2 - bw / 2, y0: 112, x1: W / 2 + bw / 2, y1: 112 + bh };
        if (!lines.length) box.y1 = box.y0 - 46;   // no tablet: the date/sub still hang where they would
        else tablet(g, box);
        let y = box.y0 + 58;
        if (cue.kicker && lines.length) incised(M, g, cue.kicker.toUpperCase(), W / 2, y + 22, { size: 28, family: ROMAN, weight: 700, tracking: 0.2, align: 'center' });
        y += 50;
        lines.forEach((l) => { y += o.size * 0.82; incised(M, g, l, W / 2, y, { ...o, align: 'center' }); y += o.size * 0.18; });
        if (lines.length) shade(g, box, M.e(lt, 0.1, 1.0, M.ease.inOutSine));
        // the date: a gold glass piece leaded in on a downbeat
        if (cue.date) {
          const D_ = M.A.downbeats, di = M.lastOf(D_, cue.t0 + 1.2), td = (D_[di + 1] ?? cue.t0 + 1.4) - cue.t0;
          const dO = { size: 76, family: SERIF, weight: 400, tracking: 0.03 };
          const dw = M.measure(g, cue.date, dO) + 110, dh = 124, dy = box.y1 + 46;
          if (lt >= td - 0.06) {
            const fl = Math.exp(-(lt - td) * 4);
            const b2 = { x0: W / 2 - dw / 2, y0: dy, x1: W / 2 + dw / 2, y1: dy + dh };
            drawBanner(g, c, b2, { tile: S.goldTile, sag: 0, rolls: false });
            if (fl > 0.02) { g.fillStyle = `rgba(255,248,220,${0.5 * fl})`; g.fillRect(b2.x0, b2.y0, dw, dh); }
            M.text(g, cue.date, W / 2, dy + dh / 2 + 27, { ...dO, color: INK, align: 'center' });
          }
        }
        if (cue.sub) {
          const so = { size: 34, family: ROMAN, weight: 700 };
          const parts = cue.sub.split(' · ');
          let ls = [cue.sub];
          if (M.measure(g, cue.sub, so) > 1300) { let best = 1e9; for (let k = 1; k < parts.length; k++) { const A = parts.slice(0, k).join(' · '), B = parts.slice(k).join(' · '), m = Math.max(M.measure(g, A, so), M.measure(g, B, so)); if (m < best) { best = m; ls = [A, B]; } } }
          const sw = Math.max(...ls.map((l) => M.measure(g, l, so))) + 120, sh = ls.length * 46 + 40;
          const sy = H - MARGIN - sh - 6;
          const ts = 2.4, open = M.sp(lt - ts, 'snappy');
          if (open > 0.01) {
            const w = sw * open; drawBanner(g, c, { x0: W / 2 - w / 2, y0: sy, x1: W / 2 + w / 2, y1: sy + sh }, { tile: S.parch, sag: 5 });
            if (open >= 0.75) ls.forEach((l, i) => M.text(g, l, W / 2, sy + 52 + i * 46, { ...so, color: INK, align: 'center' }));
          }
        }
      },
    },

    post(g, c) {
      c.M.vignette(g, c.W, c.H, 0.42, '6,5,4');
    },
  };

  // fact panel: ruby border with pearls that light cell by cell on sixteenths, pale glass inner,
  // the value on a gold glass piece (the accent), dark grisaille text.
  function panel(g, c, o) {
    const M = c.M, { lt, dur } = o;
    const big = o.big, bigSize = Math.min(o.bigMax, M.fit(g, big, 1200, { family: SERIF }, 100, o.bigMax));
    const bigW = o.fixedW || M.measure(g, big, { size: bigSize, family: SERIF });
    const lo = { size: 56, family: ROMAN, weight: 700 };
    let labLines = o.label ? M.wrap(g, o.label, 1150, lo) : [];
    if (labLines.length === 2) labLines = M.wrap(g, o.label, M.measure(g, o.label, lo) / 2 + 80, lo);
    const labW = Math.max(0, ...labLines.map((l) => M.measure(g, l, lo)));
    const pw = cl(Math.max(bigW + 220, labW + 200, 900), 0, 1500);
    const kH = o.kicker ? 64 : 0, gH = bigSize * 1.05, lH = labLines.length * 64, nH = o.note ? 56 : 0;
    const ph = 60 + kH + gH + 40 + lH + nH + 50;
    const cy = 500, box = { x0: W / 2 - pw / 2, y0: cy - ph / 2, x1: W / 2 + pw / 2, y1: cy + ph / 2 };
    const out = M.e(lt, dur - 0.22, dur, M.ease.inExpo);
    // border: ruby segments with pearls
    const B = 26, per = 2 * (pw + ph), nSeg = Math.round(per / 90), sixteenth = 60 / M.A.bpm / 4;
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(box.x0 - B + 12, box.y0 - B + 16, pw + 2 * B, ph + 2 * B);
    const ptAt = (s) => { s = ((s % per) + per) % per; const e = 2; if (s < pw) return [box.x0 + s, box.y0 - B / 2]; s -= pw; if (s < ph) return [box.x1 + B / 2, box.y0 + s]; s -= ph; if (s < pw) return [box.x1 - s, box.y1 + B / 2]; s -= pw; return [box.x0 - B / 2, box.y1 - s]; };
    g.fillStyle = '#2a0a0e'; g.fillRect(box.x0 - B, box.y0 - B, pw + 2 * B, ph + 2 * B);
    for (let k = 0; k < nSeg; k++) {
      const on = lt >= Math.floor(k * 0.6 / nSeg / sixteenth) * sixteenth;
      const s0 = per * k / nSeg + pw / 2, a = ptAt(s0 + per / nSeg * 0.5);
      const col = on ? (k % 2 ? GLASS.ruby : GLASS.cobalt) : [40, 14, 20];
      // draw segment as a thick line along the border path
      g.strokeStyle = rgb(col); g.lineWidth = B; g.lineCap = 'butt';
      g.beginPath(); const steps = 6; for (let u = 0; u <= steps; u++) { const p = ptAt(s0 + per / nSeg * u / steps); u ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke();
      if (on) { g.fillStyle = 'rgba(236,240,226,0.95)'; g.beginPath(); g.arc(a[0], a[1], 5.5, 0, M.TAU); g.fill(); }
      const e0 = ptAt(s0); g.fillStyle = '#0d0c0b'; g.fillRect(e0[0] - 3, e0[1] - 3, 6, 6);
    }
    g.strokeStyle = '#0d0c0b'; g.lineWidth = 8; g.strokeRect(box.x0 - B, box.y0 - B, pw + 2 * B, ph + 2 * B);
    g.restore();
    // inner pale glass with horizontal seams
    const gy0 = box.y0 + 40 + kH, gy1 = gy0 + gH;
    const gw = bigW + 120;
    const swapLt = o.swapAt !== undefined ? lt - o.swapAt : lt;
    const goldOn = lt >= o.bigT - 0.06;
    drawBanner(g, c, box, { sag: 0, rolls: false, hseams: [gy0 - 6, gy1 + 6], seams: [W / 2 - gw / 2 - 30, W / 2 + gw / 2 + 30].filter(() => true),
      gold: goldOn ? [{ x: W / 2 - gw / 2, y: gy0 + 4, w: gw, h: gH - 8, p: 1, flash: Math.exp(-Math.max(0, swapLt - (o.swapAt !== undefined ? 0 : o.bigT)) * 6) }] : [] });
    // text
    if (o.kicker) M.text(g, o.kicker.toUpperCase(), W / 2, box.y0 + 66, { size: 36, family: ROMAN, weight: 700, tracking: 0.22, color: INK, align: 'center' });
    if (goldOn) {
      const p = M.ease.outCubic(cl((o.swapAt !== undefined && o.prog[0] > 0 ? swapLt + 0.06 : lt - o.bigT + 0.06) / 0.16));
      const bw2 = M.measure(g, big, { size: bigSize, family: SERIF });
      g.save(); g.beginPath(); g.rect(W / 2 - bw2 / 2 - 10, gy0, (bw2 + 20) * p, gH); g.clip();
      M.text(g, big, W / 2, gy0 + gH * 0.5 + bigSize * 0.34, { size: bigSize, family: SERIF, color: INK, align: 'center' });
      g.restore();
    }
    let y = gy1 + 40 + 44;
    const la = lt >= o.bigT + 0.12 || (o.swapAt !== undefined);
    if (la) labLines.forEach((l) => { M.text(g, l, W / 2, y, { ...lo, color: INK, align: 'center' }); y += 64; });
    if (o.note && lt > o.bigT + 0.3) M.text(g, o.note, W / 2, y + 8, { size: 36, family: ROMAN, weight: 600, style: 'italic', color: INK_SOFT, align: 'center' });
    if (o.prog) { const [i, n] = o.prog; for (let k = 0; k < n; k++) { const x = W / 2 + (k - (n - 1) / 2) * 40, yy = box.y0 - B / 2; g.save(); g.translate(x, yy); g.rotate(Math.PI / 4); g.fillStyle = k <= i ? GOLD : 'rgba(34,23,14,0.18)'; g.fillRect(-7, -7, 14, 14); g.strokeStyle = '#0d0c0b'; g.lineWidth = 2.5; g.strokeRect(-7, -7, 14, 14); g.restore(); } }
    // first light: the panel is revealed by a light band; exit: shade returns fast
    shade(g, { x0: box.x0 - B, y0: box.y0 - B, x1: box.x1 + B, y1: box.y1 + B }, M.e(lt, 0, 0.45, M.ease.inOutSine), 0.8);
    if (out > 0) { g.fillStyle = `rgba(10,8,6,${0.92 * out})`; g.fillRect(box.x0 - B - 20, box.y0 - B - 20, pw + 2 * B + 60, ph + 2 * B + 60); }
  }
})();
