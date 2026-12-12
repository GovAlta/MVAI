/* STYLE: eracutout — construction-paper cut-out TV cartoon (generic technique, no characters).
 * Ported from the huashu-art-motion recipe 52_south_park (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf).
 * Kept from the source: every shape is a scissor-cut polygon (outline resampled every ~18 px, each point jittered
 * +-2.5 px, joined by straight segments: the recipe's P.cut), flat solid construction-paper fills with one thin
 * even black outline, paper fibre multiplied over the whole frame, a front-on flat stage (sky band, layered hill
 * planes, one ground line, no perspective), stacked-triangle pines, boxy houses, and limited animation: pieces
 * are rigid, they slide whole or rotate on a pivot, positions step at 12 fps, and changes are pose swaps / hard cuts.
 * Not ported: the scene's characters, vehicles, story or any franchise design.
 * Words: each sung word is its own cut paper strip slapped onto the set on its timestamp. Red paper = hero word / date.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2, HZ = 700;
  const OUT = '#17140f';
  const C = {
    paper: '#f5f1e6', sky: '#8fc4e4', skyL: '#b4d8ec', mtn: '#7d91a6', mtnD: '#66798e', cap: '#f4f5f1',
    hill: '#6aa84f', hillD: '#4f8b3c', grass: '#5d9a44', pine: '#2f5e3d', pineD: '#244b31', trunk: '#6e4529',
    red: '#c9342a', yellow: '#f0c330', orange: '#e57a2c', blue: '#4f74b8', teal: '#3d8f86', brown: '#8a5a34',
    grey: '#8d9296', road: '#5c6165', walk: '#bab4a8', cream: '#efe4c8', navy: '#22305c', navyD: '#18234a',
    rust: '#8c4a2c', pink: '#e8908a', peach: '#f6b25a', gold: '#f8d57a', snow: '#f2f5f5', snowS: '#cfdbe2', lilac: '#b7c4d6',
  };
  const DISP = 'Archivo Black', ROUND = 'Fredoka';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const q12 = (t) => Math.floor(t * 12 + 1e-6) / 12;   // limited animation: positions step at 12 fps
  const clamp = M.clamp;
  // content-derived structure (was: absolute times of one song)
  const FACTS = CUES.filter((c) => c.type === 'fact'), LASTFACT = FACTS[FACTS.length - 1];
  const CH0 = CUES.find((c) => c.type === 'lyric' && c.section === 'chorus'), CH0T = CH0 ? CH0.t0 : Infinity;   // second verse / later choruses = after the first chorus
  const TITLES = CUES.filter((c) => c.type === 'title' && c.text && c.text.trim());
  const firstLine = (CUES.find((c) => c.type === 'lyric' && c.lines && c.lines.length) || { lines: [{}] }).lines[0].text || '';
  const MAINTITLE = ((TL.title && TL.title.trim()) || (TITLES[0] && TITLES[0].text) || (FACTS[0] && FACTS[0].big) || firstLine).trim();
  const capAt = (t) => CAPS.find((k) => t >= k.t0 - 0.2 && t < k.t1 + 0.2);
  const same = (a, b) => String(a || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '') === String(b || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

  // ---------- scissor cut (after the recipe's P.cut) ----------
  function cutPts(pts, seed, step = 18, amp = 2.5) {
    const r = M.rng(seed), out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step));
      for (let k = 0; k < n; k++) { const q = k / n; out.push([a[0] + (b[0] - a[0]) * q + (r() - 0.5) * amp * 2, a[1] + (b[1] - a[1]) * q + (r() - 0.5) * amp * 2]); }
    }
    return out;
  }
  function path(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
  // one paper piece: cut edge, flat fill, thin black outline
  function piece(g, pts, fill, seed, o = {}) {
    const p = cutPts(pts, seed, o.step || 18, o.amp ?? 2.4);
    path(g, p); g.fillStyle = fill; g.fill();
    if (TEX && o.tex !== false) { const op = g.globalCompositeOperation, ga = g.globalAlpha; g.globalCompositeOperation = 'multiply'; g.globalAlpha = ga * 0.6; g.fillStyle = TEXP(g); g.fill(); g.globalCompositeOperation = op; g.globalAlpha = ga; }
    if (o.lw !== 0) { g.lineWidth = o.lw || 3.2; g.strokeStyle = OUT; g.lineJoin = 'round'; g.stroke(); }
    return p;
  }
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const ellP = (x, y, rx, ry, n = 28, a0 = 0, a1 = TAU) => Array.from({ length: n }, (_, i) => [x + Math.cos(a0 + (a1 - a0) * i / (n - (a1 - a0 < TAU ? 1 : 0))) * rx, y + Math.sin(a0 + (a1 - a0) * i / (n - (a1 - a0 < TAU ? 1 : 0))) * ry]);
  const circle = (g, x, y, r, fill, seed, lw) => piece(g, ellP(x, y, r, r, Math.max(14, Math.round(r / 5))), fill, seed, { lw, amp: 1.2, step: 12 });
  // blob made of several circles with one outer outline (clouds, round tree crowns)
  function blob(g, cs, fill, seed, lw = 3.2) {
    const ps = cs.map(([x, y, r], i) => cutPts(ellP(x, y, r, r, Math.max(14, Math.round(r / 5))), seed + i, 12, 1.2));
    g.strokeStyle = OUT; g.lineWidth = lw * 2; g.lineJoin = 'round';
    ps.forEach((p) => { path(g, p); g.stroke(); });
    g.fillStyle = fill; ps.forEach((p) => { path(g, p); g.fill(); });
  }
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); fn(x, w, h); return cv; }

  // ---------- medium layer: construction paper fibre, a 512 px tile multiplied into every piece as it is cut ----------
  let TEX = null; const PATS = new WeakMap();
  const TEXP = (g) => { let p = PATS.get(g); if (!p) { p = g.createPattern(TEX, 'repeat'); PATS.set(g, p); } return p; };
  TEX = mk(512, 512, (x) => { const W = 512, H = 512;
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); const r = M.rng(5);
    // seamless: every mark is stamped at all nine wrap offsets, so the tile has no edges when repeated
    const wrap = (fn) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { x.save(); x.translate(ox, oy); fn(); x.restore(); } };
    for (let i = 0; i < 1300; i++) { const px = r() * W, py = r() * H, a = r() * TAU, l = 3 + r() * 13, st = r() < 0.55 ? `rgba(120,108,90,${0.1 + r() * 0.14})` : 'rgba(255,255,255,.6)', lw = 0.7 + r() * 0.5; wrap(() => { x.strokeStyle = st; x.lineWidth = lw; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 0.6) * l * 0.5, py + Math.sin(a + 0.6) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }); }
    for (let i = 0; i < 220; i++) { const fs = `rgba(90,80,64,${0.08 + r() * 0.15})`, s = 0.8 + r() * 1.6, fx = r() * W, fy = r() * H; wrap(() => { x.fillStyle = fs; x.fillRect(fx, fy, s, s); }); }
  });

  // ---------- set pieces ----------
  function pine(g, x, y, s, seed, col = C.pine) {
    piece(g, rect(x - 9 * s, y - 34 * s, 18 * s, 36 * s), C.trunk, seed, { step: 14 });
    for (let k = 2; k >= 0; k--) { const top = y - (96 + k * 58) * s, hw = (72 - k * 15) * s, base = y - (24 + k * 58) * s; piece(g, [[x, top], [x + hw, base], [x - hw, base]], col, seed + 3 + k, { step: 22, amp: 2 }); }
  }
  function lolli(g, x, y, s, seed, col) {
    piece(g, rect(x - 10 * s, y - 120 * s, 20 * s, 122 * s), C.trunk, seed, { step: 14 });
    blob(g, [[x, y - 170 * s, 70 * s], [x - 50 * s, y - 132 * s, 46 * s], [x + 52 * s, y - 136 * s, 48 * s]], col, seed + 7);
  }
  const WINS = {};
  function house(g, world, x, base, w, h, body, roof, seed, o = {}) {
    piece(g, rect(x, base - h, w, h), body, seed, { step: 22 });
    piece(g, [[x - 22, base - h + 4], [x + w / 2, base - h - w * 0.42], [x + w + 22, base - h + 4]], roof, seed + 1, { step: 22 });
    if (o.chimney) piece(g, rect(x + w * 0.68, base - h - w * 0.42 + 10, 34, 64), C.brown, seed + 2, { step: 14 });
    const dw = Math.min(70, w * 0.22), dh = Math.min(130, h * 0.48);
    piece(g, rect(x + w * 0.5 - dw / 2, base - dh, dw, dh), o.door || C.brown, seed + 3, { step: 14 });
    const ws = Math.min(64, w * 0.2), cols = w > 260 ? [0.2, 0.8] : [0.22, 0.78];
    const rows = h > 260 ? [0.22, 0.52] : [0.3];
    let k = 0;
    for (const ry of rows) for (const cx of cols) {
      const wx = x + w * cx - ws / 2, wy = base - h + h * ry;
      piece(g, rect(wx, wy, ws, ws), o.win || C.skyL, seed + 10 + k, { step: 14, amp: 1.4 });
      (WINS[world] = WINS[world] || []).push([wx, wy, ws, seed + k]); k++;
    }
  }
  function hills(g, y, amp, col, seed, n = 5) {
    const pts = [[-40, H + 40]];
    for (let i = 0; i <= 40; i++) { const x = -40 + i * (W + 80) / 40; const v = Math.sin(i * 0.55 + seed) * 0.5 + Math.sin(i * 0.21 + seed * 2.3) * 0.5; pts.push([x, y - amp * (0.5 + 0.5 * v)]); }
    pts.push([W + 40, H + 40]);
    piece(g, pts, col, seed * 13, { step: 30, amp: 3 });
  }
  function mountains(g, list, seed) {
    list.forEach(([x, w, h], i) => {
      piece(g, [[x - w / 2, HZ + 20], [x, HZ - h], [x + w / 2, HZ + 20]], i % 2 ? C.mtnD : C.mtn, seed + i * 5, { step: 30, amp: 3 });
      const k = 0.3; piece(g, [[x - w / 2 * k, HZ - h + h * k], [x, HZ - h], [x + w / 2 * k, HZ - h + h * k], [x + w * 0.06, HZ - h + h * k * 0.75], [x - w * 0.04, HZ - h + h * k * 1.05], [x - w * 0.1, HZ - h + h * k * 0.8]], C.cap, seed + i * 5 + 2, { step: 16, amp: 1.6 });
    });
  }
  function bands(g, cols, y0, y1, seed) {
    const n = cols.length, hh = (y1 - y0) / n;
    cols.forEach((c, i) => piece(g, [[-30, y0 + i * hh - 6], [W + 30, y0 + i * hh - 6 + (i % 2 ? 8 : -6)], [W + 30, y1 + 40], [-30, y1 + 40]], c, seed + i, { step: 40, amp: 3.5, lw: i ? 3 : 0 }));
  }

  // ---------- worlds: static layers baked once ----------
  // sky bands baked separately for worlds whose sun must sit behind the hill planes (flat stage depth order)
  const WBACK = {
    dusk: mk(W, H, (g) => { g.fillStyle = C.gold; g.fillRect(0, 0, W, H); bands(g, ['#e8743a', C.orange, C.peach, C.gold], 0, HZ - 40, 400); }),
    sunrise: mk(W, H, (g) => { g.fillStyle = C.gold; g.fillRect(0, 0, W, H); bands(g, ['#f2b7a0', C.pink, C.peach, C.gold], 0, HZ - 30, 900); }),
  };
  const WORLDS = {
    day: mk(W, H, (g) => {
      g.fillStyle = C.sky; g.fillRect(0, 0, W, H);
      mountains(g, [[260, 760, 420], [760, 900, 520], [1300, 820, 450], [1760, 700, 380]], 100);
      hills(g, HZ + 10, 60, C.hill, 3); hills(g, HZ + 90, 46, C.hillD, 7);
      piece(g, [[-30, 860], [W + 30, 845], [W + 30, H + 30], [-30, H + 30]], C.grass, 120, { step: 40, amp: 3 });
      [[120, 870, 1.25], [250, 900, 1.0], [1650, 880, 1.2], [1800, 905, 0.95], [700, 830, 0.7], [1180, 820, 0.62]].forEach(([x, y, s], i) => pine(g, x, y, s, 140 + i * 9));
    }),
    street: mk(W, H, (g) => {
      g.fillStyle = C.skyL; g.fillRect(0, 0, W, H);
      hills(g, 640, 80, C.hill, 11);
      [[60, 300, 330, C.yellow, C.red, 1], [400, 240, 260, C.teal, C.brown, 0], [680, 340, 300, C.pink, C.navy, 1], [1060, 260, 360, C.blue, C.rust, 0], [1360, 300, 280, C.cream, C.teal, 1], [1690, 200, 250, C.orange, C.brown, 0]]
        .forEach(([x, w, h, b, r, ch], i) => house(g, 'street', x, 860, w, h, b, r, 200 + i * 31, { chimney: ch }));
      piece(g, [[-30, 858], [W + 30, 858], [W + 30, 900], [-30, 900]], C.walk, 300, { step: 40 });
      piece(g, [[-30, 900], [W + 30, 900], [W + 30, H + 30], [-30, H + 30]], C.road, 301, { step: 40 });
      for (let i = 0; i < 12; i++) piece(g, rect(i * 170 + 30, 984, 90, 14), C.yellow, 310 + i, { lw: 0, amp: 1.2 });
    }),
    streetB: mk(W, H, (g) => {
      g.fillStyle = C.skyL; g.fillRect(0, 0, W, H);
      hills(g, 640, 80, C.hill, 11);
      [[60, 300, 330, C.yellow, C.red], [400, 240, 260, C.teal, C.brown], [680, 340, 300, C.pink, C.navy], [1060, 260, 360, C.blue, C.rust], [1360, 300, 280, C.cream, C.teal], [1690, 200, 250, C.orange, C.brown]]
        .forEach(([x, w, h, b, r], i) => house(g, 'streetB', x, 860, w, h, b, r, 200 + i * 31, {}));
      piece(g, [[-30, 858], [W + 30, 858], [W + 30, 900], [-30, 900]], C.walk, 300, { step: 40 });
      piece(g, [[-30, 900], [W + 30, 900], [W + 30, H + 30], [-30, H + 30]], C.road, 301, { step: 40 });
      for (let i = 0; i < 12; i++) piece(g, rect(i * 170 + 30, 984, 90, 14), C.yellow, 310 + i, { lw: 0, amp: 1.2 });
    }),
    dusk: mk(W, H, (g) => {
      hills(g, 690, 120, C.rust, 17);
      [[90, 280, 300, '#7a5a8a', OUT, 1], [440, 320, 360, '#9a3d2e', OUT, 0], [860, 260, 280, '#3c5a6e', OUT, 1], [1200, 340, 330, '#6b4a2e', OUT, 0], [1600, 240, 300, '#455c3a', OUT, 1]]
        .forEach(([x, w, h, b, r, ch], i) => house(g, 'dusk', x, 880, w, h, b, '#2a2420', 500 + i * 37, { chimney: ch, win: '#3a3450' }));
      piece(g, [[-30, 878], [W + 30, 870], [W + 30, H + 30], [-30, H + 30]], '#4d6b35', 560, { step: 40 });
    }),
    burst: mk(W, H, (g) => {
      // sky is the live sunburst; this layer is the ground only (transparent above)
      hills(g, HZ + 40, 70, C.hill, 23); hills(g, HZ + 130, 50, C.hillD, 29);
      piece(g, [[-30, 900], [W + 30, 890], [W + 30, H + 30], [-30, H + 30]], C.grass, 620, { step: 40 });
      [[150, 940, 1.2], [330, 960, 0.95], [1590, 950, 1.15], [1770, 965, 1.0]].forEach(([x, y, s], i) => pine(g, x, y, s, 640 + i * 9));
    }),
    autumn: mk(W, H, (g) => {
      g.fillStyle = '#f1dc9a'; g.fillRect(0, 0, W, H);
      hills(g, HZ - 20, 110, '#c98a3a', 31); hills(g, HZ + 80, 60, '#a8692e', 37);
      piece(g, [[-30, 880], [W + 30, 870], [W + 30, H + 30], [-30, H + 30]], '#7f8a3a', 720, { step: 40 });
      // a picket fence across the field
      for (let i = 0; i < 24; i++) { const x = 40 + i * 80; piece(g, [[x, 900], [x, 828], [x + 18, 812], [x + 36, 828], [x + 36, 900]], C.paper, 740 + i, { step: 14, amp: 1.4 }); }
      piece(g, rect(20, 846, W - 40, 16), C.paper, 790, { step: 30 });
      [[180, 900, 1.25, C.red], [420, 870, 0.9, C.orange], [1500, 880, 1.1, C.yellow], [1760, 905, 1.3, C.red], [980, 830, 0.7, C.orange]].forEach(([x, y, s, c], i) => lolli(g, x, y, s, 760 + i * 11, c));
    }),
    night: mk(W, H, (g) => {
      g.fillStyle = C.navy; g.fillRect(0, 0, W, H);
      hills(g, 700, 110, '#1f3d30', 41);
      [[120, 300, 300, '#5a4a6e', 1], [520, 260, 340, '#6e3a34', 0], [900, 320, 280, '#34506a', 1], [1300, 280, 360, '#4a5a3a', 0], [1640, 220, 260, '#6a5030', 1]]
        .forEach(([x, w, h, b, ch], i) => house(g, 'night', x, 890, w, h, b, '#191512', 820 + i * 41, { chimney: ch, win: '#2c3352' }));
      piece(g, [[-30, 888], [W + 30, 880], [W + 30, H + 30], [-30, H + 30]], '#24402f', 880, { step: 40 });
    }),
    sunrise: mk(W, H, (g) => {
      hills(g, HZ + 20, 90, C.snowS, 47); hills(g, HZ + 110, 50, C.snow, 53);
      piece(g, [[-30, 900], [W + 30, 892], [W + 30, H + 30], [-30, H + 30]], C.snow, 920, { step: 40 });
      [[140, 950, 1.3], [300, 975, 1.0], [1620, 960, 1.2], [1790, 985, 1.05], [760, 860, 0.6], [1140, 850, 0.55]].forEach(([x, y, s], i) => pine(g, x, y, s, 940 + i * 9));
    }),
  };
  // sunburst sky (two palettes), rotated live one notch per downbeat
  const RAYS = (a, b) => mk(2400, 2400, (g) => { g.fillStyle = a; g.fillRect(0, 0, 2400, 2400); const n = 24; for (let i = 0; i < n; i += 2) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU; piece(g, [[1200, 1200], [1200 + Math.cos(a0) * 1700, 1200 + Math.sin(a0) * 1700], [1200 + Math.cos(a1) * 1700, 1200 + Math.sin(a1) * 1700]], b, 1000 + i, { step: 60, amp: 4, lw: 3 }); } });
  const RAY1 = RAYS(C.yellow, C.orange), RAY2 = RAYS('#5f86c8', C.blue);
  const RAYF = {};
  [['burst', RAY1], ['burstB', RAY2]].forEach(([n, cv]) => { RAYF[n] = [0, 1].map((k) => mk(W, H, (g) => { g.translate(W / 2, HZ + 60); g.rotate(k * TAU / 24); g.drawImage(cv, -1200, -1200); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(WORLDS.burst, 0, 0); })); });

  // ---------- live motifs (rigid pieces, stepped at 12 fps) ----------
  function cloud(g, x, y, s, seed) { blob(g, [[x, y, 50 * s], [x + 55 * s, y - 22 * s, 60 * s], [x + 115 * s, y, 46 * s], [x + 55 * s, y + 16 * s, 50 * s]], C.paper, seed); }
  function clouds(g, t, n, y0, seed) {
    const tq = q12(t), r = M.rng(seed);
    for (let i = 0; i < n; i++) { const sp = 18 + r() * 22, x0 = r() * (W + 500), y = y0 + r() * 220, s = 0.7 + r() * 0.6; const x = ((x0 - tq * sp) % (W + 500) + (W + 500)) % (W + 500) - 250; cloud(g, x, y, s, seed + i * 7); }
  }
  function sun(g, x, y, r, t, col = C.yellow) {
    const bi = Math.max(0, M.beatIndex(t)), a0 = bi * TAU / 24;   // one notch per beat (pose swap)
    g.save(); g.translate(x, y); g.rotate(a0);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; piece(g, [[Math.cos(a - 0.12) * r * 1.12, Math.sin(a - 0.12) * r * 1.12], [Math.cos(a) * r * 1.62, Math.sin(a) * r * 1.62], [Math.cos(a + 0.12) * r * 1.12, Math.sin(a + 0.12) * r * 1.12]], col, 1100 + i, { step: 20, amp: 1.6 }); }
    g.restore(); circle(g, x, y, r, col, 1130, 3.2);
  }
  function windowsLit(g, world, t, col = C.gold) {
    const bi = Math.max(0, M.beatIndex(t));
    (WINS[world] || []).forEach(([x, y, s, sd], i) => { if (M.hash(sd * 0.37 + Math.floor((bi + i * 3) / 4) * 1.7) > 0.42) piece(g, rect(x + 4, y + 4, s - 8, s - 8), col, sd + bi, { lw: 0, amp: 1.2, step: 12, tex: false }); });
  }
  function fall(g, t, n, seed, kind) {
    const tq = q12(t), r = M.rng(seed);
    for (let i = 0; i < n; i++) {
      const vx = (r() - 0.5) * 50, vy = 70 + r() * 90, x0 = r() * W, y0 = r() * H, s = kind === 'snow' ? 4 + r() * 6 : kind === 'leaf' ? 10 + r() * 10 : 18 + r() * 16, rot = r() * TAU;
      const x = ((x0 + tq * vx + Math.sin(tq * 2 + i) * 14) % W + W) % W, y = ((y0 + tq * vy) % H + H) % H;
      if (kind === 'snow') { g.fillStyle = '#fff'; g.strokeStyle = 'rgba(40,40,40,.55)'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); g.stroke(); continue; }
      const cols = kind === 'leaf' ? [C.red, C.orange, C.yellow, C.brown] : [C.red, C.yellow, C.blue, C.teal, C.paper, C.orange];
      g.save(); g.translate(x, y); g.rotate(rot + Math.floor(tq * 4 + i) * 0.7);
      if (kind === 'leaf') piece(g, [[0, -s], [s * 0.6, 0], [0, s], [-s * 0.6, 0]], cols[i % cols.length], seed + i, { lw: 2, step: 10, amp: 1, tex: false });
      else piece(g, rect(-s / 2, -s * 0.35, s, s * 0.7), cols[i % cols.length], seed + i, { lw: 2, step: 10, amp: 0.8, tex: false });
      g.restore();
    }
  }
  function birds(g, t, seed) {
    const tq = q12(t), r = M.rng(seed);
    for (let i = 0; i < 3; i++) {
      const x = ((r() * W + tq * (60 + r() * 30)) % (W + 300)) - 150, y = 170 + r() * 160, up = Math.floor(tq * 6 + i) % 2;
      g.save(); g.translate(x, y); g.lineWidth = 5; g.strokeStyle = OUT; g.lineCap = 'round'; g.beginPath();
      g.moveTo(-22, up ? -12 : 8); g.lineTo(0, 0); g.lineTo(22, up ? -12 : 8); g.stroke(); g.restore();
    }
  }
  function smoke(g, t, list) {
    const tq = Math.floor(t * 6) / 6;
    list.forEach(([x, y], j) => { for (let k = 0; k < 4; k++) { const ph = ((tq * 0.6 + k / 4 + j * 0.13) % 1); circle(g, x + Math.sin(ph * 5 + j) * 14 + ph * 40, y - ph * 230, 14 + ph * 26, '#e9e6df', 1200 + j * 10 + k, 2.6); } });
  }
  function stars(g, t, seed) {
    const bi = Math.max(0, M.beatIndex(t)), r = M.rng(seed);
    for (let i = 0; i < 26; i++) {
      const x = 120 + r() * (W - 240), y = 60 + r() * 520, s = 9 + r() * 10, big = (bi + i) % 5 === 0 ? 1.45 : 1;
      const pts = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = (k % 2 ? 0.45 : 1) * s * big; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
      piece(g, pts, C.gold, seed + i, { lw: 2, step: 8, amp: 0.8, tex: false });
    }
  }
  // two foreground pines that rock on their trunk pivot: a 2-frame pose swap on each downbeat
  function rockPine(g, t, x, y, s, seed, col) {
    const d = M.lastOf(M.A.downbeats, t), dt = d >= 0 ? t - M.A.downbeats[d] : 9, ang = dt < 1 / 12 ? 0.07 * (d % 2 ? 1 : -1) : dt < 2 / 12 ? -0.03 * (d % 2 ? 1 : -1) : 0;
    g.save(); g.translate(x, y); g.rotate(ang); pine(g, 0, 0, s, seed, col); g.restore();
  }

  // ---------- shots: a world + a camera (hard cuts only, like a TV cut) ----------
  function worldDraw(g, name, t, sh) {
    const board = sh.board;   // a billboard / sign card is up: nothing may poke out behind its edges
    if ((board || sh.title) && name === 'street') name = 'streetB';
    g.save();
    if (sh.z !== 1) { const hw = W / 2 / sh.z, hh = H / 2 / sh.z, cx = clamp(sh.cx, hw, W - hw), cy = clamp(sh.cy, hh, H - hh); g.translate(W / 2, H / 2); g.scale(sh.z, sh.z); g.translate(-cx, -cy); }
    if (name === 'burst' || name === 'burstB') {
      // 24 wedges, two colours: turning one notch per beat is the same as swapping the two cached poses
      const d = Math.max(0, M.beatIndex(t));
      g.drawImage(RAYF[name][d % 2], 0, 0);
      fall(g, t, 40, 1300 + (name === 'burst' ? 0 : 50), 'confetti');
    } else {
      if (WBACK[name]) g.drawImage(WBACK[name], 0, 0);
      if (name === 'dusk') circle(g, 960, HZ - 50, 150, '#c9342a', 1520, 3.2);
      if (name === 'sunrise') sun(g, 960, HZ - 5, 120, t, '#d9482b');
      g.drawImage(WORLDS[name], 0, 0);
      if (name === 'day') { sun(g, 1560, 190, 70, t); if (!board) clouds(g, t, 5, 110, 1400); if (!sh.title) birds(g, t, 1450); rockPine(g, t, 980, 1010, 0.9, 1460); }
      if (name === 'streetB') { /* billboard up: empty sky */ }
      if (name === 'street') { clouds(g, t, 4, 90, 1500); smoke(g, t, [[60 + 300 * 0.68 + 17, 860 - 330 - 300 * 0.42 + 6], [680 + 340 * 0.68 + 17, 860 - 300 - 340 * 0.42 + 6], [1360 + 300 * 0.68 + 17, 860 - 280 - 300 * 0.42 + 6]]); }
      if (name === 'dusk') { windowsLit(g, 'dusk', t); if (!sh.title) birds(g, t, 1530); }
      if (name === 'autumn') { if (!board) clouds(g, t, 3, 120, 1600); fall(g, t, 34, 1610, 'leaf'); }
      if (name === 'night') { stars(g, t, 1700); windowsLit(g, 'night', t); smoke(g, t, [[120 + 300 * 0.68 + 17, 890 - 300 - 300 * 0.42 + 6], [900 + 320 * 0.68 + 17, 890 - 280 - 320 * 0.42 + 6]]); }
      if (name === 'sunrise') { fall(g, t, 70, 1800, 'snow'); rockPine(g, t, 520, 1040, 1.0, 1810, C.pineD); rockPine(g, t, 1400, 1050, 1.1, 1820, C.pineD); }
    }
    g.restore();
    // the moon hangs in screen space, inside the safe margin whatever the camera does
    if (name === 'night') { circle(g, 1690, 196, 80, C.cream, 801, 3.2); circle(g, 1722, 175, 73, C.navy, 802, 0); }
  }
  const SHOTS = {
    verse: [['day', 1, 960, 540], ['street', 1, 960, 540], ['day', 1.22, 1250, 600], ['street', 1.18, 760, 640]],
    pre: [['dusk', 1, 960, 540], ['dusk', 1.2, 600, 620], ['dusk', 1.2, 1320, 620]],
    chorus: [['burst', 1, 960, 540], ['street', 1, 960, 540], ['burstB', 1, 960, 540], ['day', 1, 960, 540]],
    call: [['day', 1.25, 1400, 420]],
    verse2: [['autumn', 1, 960, 540], ['autumn', 1.2, 700, 620], ['street', 1, 960, 540], ['autumn', 1.22, 1320, 600]],
    bridge: [['night', 1, 960, 540], ['night', 1.2, 760, 640], ['night', 1.2, 1200, 600]],
    outro: [['sunrise', 1, 960, 540], ['burst', 1, 960, 540]],
  };
  function shotFor(cue, t) {
    if (!cue) return ['day', 1, 960, 540];
    if (cue.type === 'title') return cue.t0 < 1 ? ['day', 1, 960, 540] : ['street', 1, 960, 540];
    if (cue.type === 'fact') { const L = [['street', 1, 960, 540], ['day', 1, 960, 540], ['autumn', 1, 960, 540], ['dusk', 1, 960, 540], ['day', 1, 960, 540], ['street', 1, 960, 540]]; return L[FACTS.indexOf(cue) % L.length]; }
    if (cue.type === 'facts') return ['street', 1, 960, 540];
    if (cue.type === 'cta') return ['dusk', 1, 960, 540];
    let sec = cue.section || 'verse'; if (sec === 'verse' && cue.t0 > CH0T) sec = 'verse2';
    const L = SHOTS[sec] || SHOTS.verse, li = M.lineAt(cue, t + 0.06) + Math.round(cue.t0) * (sec === 'chorus' && cue.t0 > CH0T ? 1 : 0);
    return L[li % L.length];
  }

  // ---------- paper text pieces ----------
  // a paper strip with a word on it; o: {size, family, weight, fill, ink, rot, padX, padY}
  function strip(g, str, x, y, o) {
    const size = o.size, f = { size, family: o.family || ROUND, weight: o.weight || 700, tracking: o.tracking || 0 };
    const tw = M.measure(g, str, f), px = o.padX ?? size * 0.22, py = o.padY ?? size * 0.16;
    const asc = size * (o.family === DISP ? 0.74 : 0.72), w = tw + px * 2, h = asc + py * 2 + size * 0.06;
    g.save(); g.translate(x + tw / 2, y - asc / 2); g.rotate(o.rot || 0); if (o.k && o.k !== 1) g.scale(o.k, o.k);
    piece(g, rect(-w / 2, -h / 2, w, h), o.fill || C.paper, o.seed || 1, { step: 20, amp: 2.2, lw: o.lw || 3.4 });
    M.text(g, str, -tw / 2, asc / 2, { ...f, color: o.ink || OUT });
    g.restore();
    return w;
  }
  // big cut-out letters, each its own paper piece, slapped on one after another
  function cutLetters(g, str, cx, y, size, lt, o = {}) {
    const f = { size, family: DISP, weight: 400 }, tw = M.measure(g, str, f) + size * 0.04 * (str.length - 1);
    let x = cx - tw / 2; const r = M.rng(o.seed || 7);
    const cols = o.cols || [C.paper, C.yellow];
    for (let i = 0; i < str.length; i++) {
      const ch = str[i], cw = M.measure(g, ch, f), rot = (r() - 0.5) * 0.14, dy = (r() - 0.5) * size * 0.06, at = (o.t0 || 0) + i * (o.stagger ?? 0.06);
      if (ch !== ' ' && lt >= at) {
        const k = lt - at < 1 / 12 ? 1.18 : 1;   // two-frame slap, then still
        g.save(); g.translate(x + cw / 2, y - size * 0.36 + dy); g.rotate(rot); g.scale(k, k);
        g.lineJoin = 'round';
        M.text(g, ch, -cw / 2, size * 0.36, { ...f, color: OUT, stroke: OUT, lineWidth: size * 0.075 });
        M.text(g, ch, -cw / 2, size * 0.36, { ...f, color: o.colFn ? o.colFn(i) : cols[(i + (o.seed || 0)) % cols.length] });
        g.restore();
      }
      x += cw + size * 0.04;
    }
    return tw;
  }
  function tag(g, str, x, y, size, o = {}) { return strip(g, str.toUpperCase(), x, y, { size, family: ROUND, weight: 700, fill: o.fill || C.yellow, rot: o.rot ?? -0.03, seed: o.seed || 3, padX: size * 0.5, padY: size * 0.34, tracking: 0.06, lw: 3 }); }
  const dropIn = (lt, d = 0.32) => { const q = clamp(q12(lt) / d); return q >= 1 ? 0 : -(1 - M.ease.outBack(q)) * 760; };

  // title rows: the classic 2-word / rest split while it stays big; long titles re-balance over up to 4 rows
  const TLAY = {};
  function titleLay(g, text, first) {
    const k = text + '|' + first; if (TLAY[k]) return TLAY[k];
    const maxW = W - MG * 2 - 200, hi = first ? 230 : 190, f = { family: DISP };
    const words = text.split(/\s+/).filter(Boolean);
    const sz = (rows) => Math.min(...rows.map((r) => M.fit(g, r, maxW, f, 40, hi)));
    let rows = words.length <= 2 ? [words.join(' ')] : [words.slice(0, 2).join(' '), words.slice(2).join(' ')], size = sz(rows);
    if (size < 120 && words.length > 1) {
      for (let n = 2; n <= Math.min(4, words.length); n++) {
        // balanced split: greedy wrap at a shrinking width until it gives n rows
        const tot = M.measure(g, words.join(' '), { size: 100, family: DISP });
        let cand = null;
        for (let w = tot / n; w <= tot; w *= 1.05) { const R = M.wrap(g, words.join(' '), w, { size: 100, family: DISP }); if (R.length <= n) { cand = R; break; } }
        if (!cand) continue;
        const s2 = Math.min(sz(cand), 640 / (cand.length * 1.16));
        if (s2 > size + 4) { rows = cand; size = s2; }
      }
    }
    return (TLAY[k] = { rows, size: Math.max(56, size) });
  }
  // lyric layout cache
  const LAY = {}; let CTAC = null;
  function lineLay(g, line, hero, floorY) {
    const key = line.t0 + '|' + hero + '|' + floorY;
    if (LAY[key]) return LAY[key];
    const sizes = hero ? [178, 162, 148, 134, 122, 112, 104, 96] : [150, 138, 126, 116, 110, 104, 96];
    const maxW = W - MG * 2 - 120, top = MG + 30;
    let best;
    for (const s of sizes) {
      const L = M.layoutWords(g, line.words, { size: s, family: ROUND, weight: 700, maxW, lineH: 1.36, align: 'center', spaceMul: 2.2 });
      const h = (L.rows - 1) * s * 1.36 + s * 0.72;
      best = { L, s, h };
      if (L.rows <= 3 && top + h <= floorY) break;
    }
    // vertical: centred in the sky band
    best.y0 = Math.max(top, top + (floorY - top - best.h) * 0.45) + best.s * 0.72;
    return (LAY[key] = best);
  }

  window.STYLE = {
    name: 'eracutout',
    fonts: [`400 100px "${DISP}"`, `700 100px "${ROUND}"`, `600 40px "${ROUND}"`],
    bg(g, c) {
      g.fillStyle = C.sky; g.fillRect(0, 0, W, H);
      const cue = c.cue;
      const sh = shotFor(cue, c.t);
      const ty = cue && cue.type;
      const pre = !cue && CUES.length && c.t < CUES[0].t0 && MAINTITLE;   // before the first cue: the film's title card, already pasted
      worldDraw(g, sh[0], c.t, { z: sh[1], cx: sh[2], cy: sh[3], board: ty === 'fact' || ty === 'facts' || ty === 'cta', title: ty === 'title' || !!pre });
      if (pre) { const T = titleLay(g, MAINTITLE, true); let y = 440 - T.rows.length * T.size * 1.16 / 2 + T.size * 0.76; T.rows.forEach((r, i) => { cutLetters(g, r, W / 2, y, T.size, 99, { seed: 11 + i, cols: i === T.rows.length - 1 ? [C.yellow, C.paper] : [C.paper, C.paper] }); y += T.size * 1.16; }); }
    },
    cues: {
      title(g, cue, c) {
        const { lt, dur } = c, first = cue.t0 < 0.05, LT = first ? lt + 1.0 : lt;
        const out = lt > dur - 0.18;
        if (out) return;   // exits are a hard cut
        const text = (cue.text || '').trim() || MAINTITLE; if (!text) return;
        const { rows, size } = titleLay(g, text, first);
        const total = rows.length * size * 1.16;
        let y = 440 - total / 2 + size * 0.76;
        const nAll = rows.reduce((a, r) => a + r.length, 0), stg = first ? Math.min(0.055, 0.72 / Math.max(1, nAll)) : Math.min(0.055, Math.max(0.012, (dur * 0.45 - 0.25) / Math.max(1, nAll)));   // the opening title is complete on frame 0
        let n = 0;
        rows.forEach((r, i) => { cutLetters(g, r, W / 2, y, size, LT, { t0: 0.25 + n * stg, stagger: stg, seed: 11 + i, cols: i === rows.length - 1 ? [C.yellow, C.paper] : [C.paper, C.paper] }); n += r.length; y += size * 1.16; });
        if (cue.kicker && LT > 0.12) tag(g, cue.kicker, MG + 20, MG + 50, 32, { seed: 21 });
        if (cue.sub && LT > 0.6 + n * stg) { const s = M.fit(g, cue.sub, W - MG * 2 - 80, { size: 40, family: ROUND, weight: 600 }, 32, 40); const sl = M.wrap(g, cue.sub, W - MG * 2 - 80, { size: s, family: ROUND, weight: 600 }); sl.forEach((l, i) => { const tw = M.measure(g, l, { size: s, family: ROUND, weight: 600 }); strip(g, l, W / 2 - tw / 2, y - size * 0.3 + 30 + i * s * 1.6, { size: s, weight: 600, rot: 0.012, seed: 23 + i }); }); }
      },

      lyric(g, cue, c) {
        const { t } = c, hero = !!cue.hero;
        const li = M.lineAt(cue, t + 0.06), line = cue.lines[li]; if (!line) return;
        const capOn = CAPS.some((k) => t >= k.t0 - 0.2 && t < k.t1 + 0.2);
        const floorY = capOn ? H - 250 : 690;
        const T = lineLay(g, line, hero, Math.min(floorY, 690));
        // the whole cue exits by dropping out (rigid, stepped) in its last 0.16 s
        const endIn = cue.t1 - t, drop = endIn < 0.16 ? (1 - endIn / 0.16) : 0, dropY = q12(drop * 0.16) / 0.16 * 900 * drop;
        const r = M.rng(Math.round(line.t0 * 100));
        for (const w of T.L) {
          const rot = (r() - 0.5) * 0.07, yj = (r() - 0.5) * 14, at = w.s - 0.06;
          if (t < at) continue;   // not pasted yet: its slot stays reserved (layout is fixed per line) but empty
          const isHero = HERO.test(w.w);
          const k = t - at < 1 / 12 ? 1.14 : 1;
          strip(g, w.w, W / 2 + w.x, T.y0 + w.y + yj + dropY, { size: T.s, weight: 700, rot: rot + drop * 0.3, seed: Math.round(w.s * 100), fill: isHero ? C.red : C.paper, ink: isHero ? '#ffffff' : OUT, k });
        }
      },

      fact(g, cue, c) {
        const { lt, dur } = c;
        if (lt > dur - 0.12) return;
        const dy = dropIn(lt);
        const bs = Math.min(230, M.fit(g, cue.big, 1180, { family: DISP }, 110, 230));
        const bw = Math.max(900, M.measure(g, cue.big, { size: bs, family: DISP }) + bs * 0.04 * cue.big.length + 220), bh = bs * 1.3 + 120;
        const fi = FACTS.indexOf(cue), last = cue === LASTFACT && FACTS.length > 1, shift = [0, -230, 230, -200, 200, 0][fi % 6], bx = clamp(W / 2 - bw / 2 + shift, MG + 14, W - MG - 14 - bw), by = 640 - bh, bc = fi % 2 && !last ? C.yellow : C.paper;
        const fstg = Math.min(0.05, Math.max(0.012, (dur * 0.4 - 0.36) / Math.max(1, cue.big.length)));
        g.save(); g.translate(0, dy);
        piece(g, rect(bx + bw * 0.18 - 20, by + bh - 10, 40, 880 - (by + bh)), C.brown, 2001, { step: 20 });
        piece(g, rect(bx + bw * 0.82 - 20, by + bh - 10, 40, 880 - (by + bh)), C.brown, 2002, { step: 20 });
        piece(g, rect(bx - 14, by - 14, bw + 28, bh + 28), C.brown, 2003, { step: 24 });
        piece(g, rect(bx, by, bw, bh), bc, 2004, { step: 24 });
        cutLetters(g, cue.big, bx + bw / 2, by + bh / 2 + bs * 0.36, bs, lt, { t0: 0.36, stagger: fstg, seed: 5, colFn: () => last ? C.red : C.blue });
        g.restore();
        if (cue.kicker && lt > 0.3) tag(g, cue.kicker, bx + 10, by - 6 + dy * 0.6, 32, { seed: 2010, rot: -0.04 });
        const cap = capAt(c.t), label = cue.label && !(cap && same(cap.text, cue.label)) ? cue.label : '';   // a caption already saying it: don't say it twice
        if (lt > 0.62 && (label || cue.note)) {
          const s = 46, lines = label ? M.wrap(g, label, 1300, { size: s, family: ROUND, weight: 600 }) : [];
          let y = (cue.note ? 905 : 950) - Math.max(0, lines.length - 1) * 76 - (cap ? 80 : 0);
          lines.forEach((l, i) => { if (lt > 0.62 + i * 0.12) { const tw = M.measure(g, l, { size: s, family: ROUND, weight: 600 }); strip(g, l, clamp(bx + bw / 2, MG + tw / 2 + 30, W - MG - tw / 2 - 30) - tw / 2, y, { size: s, weight: 600, rot: (i % 2 ? 0.01 : -0.012), seed: 2020 + i }); } y += 76; });
          if (cue.note && lt > 0.9) { const s2 = 30, tw = M.measure(g, cue.note, { size: s2, family: ROUND, weight: 600 }); strip(g, cue.note, clamp(bx + bw / 2, MG + tw / 2 + 30, W - MG - tw / 2 - 30) - tw / 2, y - 6, { size: s2, weight: 600, fill: C.yellow, seed: 2030 }); }
        }
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        if (lt > dur - 0.1) return;
        const NC = cue.items.length > 4 ? 3 : 2, NR = Math.ceil(cue.items.length / NC);
        const gap = 40, sw = (W - MG * 2 - 120 - gap * (NC - 1)) / NC, bh = NR <= 2 ? 250 : Math.floor((660 - (NR - 1) * 40) / NR);
        if (cue.kicker) tag(g, cue.kicker, MG + 10, MG + 44, 32, { seed: 2100 });
        cue.items.forEach((it, k) => {
          if (t < it.t - 0.04) return;
          const ilt = t - it.t + 0.04, dy = dropIn(ilt, 0.24);
          const x = MG + 60 + (k % NC) * (sw + gap), by = 170 + Math.floor(k / NC) * (bh + (NR <= 2 ? 60 : 40));
          g.save(); g.translate(0, dy);
          piece(g, rect(x + sw * 0.2 - 18, by + bh - 10, 36, 880 - by - bh), C.brown, 2110 + k, { step: 20 });
          piece(g, rect(x + sw * 0.8 - 18, by + bh - 10, 36, 880 - by - bh), C.brown, 2140 + k, { step: 20 });
          piece(g, rect(x - 12, by - 12, sw + 24, bh + 24), C.brown, 2150 + k, { step: 22 });
          piece(g, rect(x, by, sw, bh), k % 3 ? C.paper : C.yellow, 2120 + k, { step: 22 });
          const bs = Math.min(124, bh * 0.5, M.fit(g, it.big, sw - 80, { family: DISP }, 56, 124));
          cutLetters(g, it.big, x + sw / 2, by + 40 + bs * 0.76, bs, ilt, { t0: 0.1, stagger: 0.025, seed: 31 + k, colFn: () => C.blue });
          if (ilt > 0.25 && it.label) { const s = M.fit(g, it.label, sw - 40, { size: 38, family: ROUND, weight: 600 }, 28, 38), tw = M.measure(g, it.label, { size: s, family: ROUND, weight: 600 }); M.text(g, it.label, x + sw / 2 - tw / 2, by + bh - 34, { size: s, family: ROUND, weight: 600, color: OUT }); }
          g.restore();
        });
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        if (lt > dur - 0.08) return;
        // slides in from the left as one rigid strip, stepped at 12 fps
        const q = clamp(q12(lt) / 0.25), x = MG + (1 - M.ease.outQuint(q)) * -1400;
        if (!cue.text) return;
        const s = M.fit(g, cue.text, W - MG * 2 - 80, { family: ROUND, weight: 600 }, 28, 36), ls = M.wrap(g, cue.text, W - MG * 2 - 80, { size: s, family: ROUND, weight: 600 });
        ls.forEach((l, i) => strip(g, l, x + 18, H - MG - 22 - (ls.length - 1 - i) * s * 1.7, { size: s, weight: 600, fill: C.paper, seed: 2200 + i, rot: -0.008, padX: 22, padY: 14 }));
      },

      cta(g, cue, c) {
        // once every piece is pasted the card is static: bake it once (pure: same pixels as drawing it at lt = 4)
        if (c.lt >= 4) { if (!CTAC || CTAC.cue !== cue) { CTAC = mk(W, H, (x) => window.STYLE.cues.ctaDraw(x, cue, 4)); CTAC.cue = cue; } g.drawImage(CTAC, 0, 0); return; }
        window.STYLE.cues.ctaDraw(g, cue, c.lt);
      },
      ctaDraw(g, cue, lt) {
        const dy = dropIn(lt - 0.1, 0.4);
        const lines = ((cue.text || '').trim() || MAINTITLE).split('|').map((s) => s.trim()).filter(Boolean);   // no cta text: the film's own title
        if (!lines.length) return;
        const size = Math.min(...lines.map((l) => M.fit(g, l, 1300, { family: DISP }, 80, 140)));
        const bw = 1500, bh = lines.length * size * 1.18 + 90, bx = W / 2 - bw / 2, by = MG + 50;
        if (lt >= 0.1) {
          g.save(); g.translate(0, dy);
          piece(g, rect(W / 2 - 110, by + 40, 40, 880 - by), C.brown, 2301, { step: 20 });
          piece(g, rect(W / 2 + 70, by + 40, 40, 880 - by), C.brown, 2302, { step: 20 });
          piece(g, rect(bx, by, bw, bh), C.paper, 2303, { step: 26 });
          let y = by + 50 + size * 0.76;
          lines.forEach((l, i) => { cutLetters(g, l, W / 2, y, size, lt, { t0: 0.5 + i * 0.5, stagger: 0.035, seed: 41 + i, colFn: () => i === lines.length - 1 ? C.blue : OUT }); y += size * 1.18; });
          g.restore();
        }
        if (cue.kicker && lt > 1.2) tag(g, cue.kicker, bx + 20, by - 4, 30, { seed: 2310 });
        const yB = by + bh + 50;
        if (cue.date && lt > 1.6) { const s = 64, tw = M.measure(g, cue.date, { size: s, family: DISP, weight: 400 }); strip(g, cue.date, W / 2 - tw / 2, yB + 70, { size: s, family: DISP, weight: 400, fill: C.red, ink: '#ffffff', seed: 2320, rot: -0.015, k: lt - 1.6 < 1 / 12 ? 1.15 : 1 }); }
        const sub = cue.sub ? cue.sub.split(' · ') : [];
        sub.forEach((l, i) => { if (lt > 2.2 + i * 0.25) { const s = 36, tw = M.measure(g, l, { size: s, family: ROUND, weight: 600 }), cx = W / 2 + (i % 2 ? 420 : -420), sy = yB + 190 + Math.floor(i / 2) * 78; strip(g, l, cx - tw / 2, sy, { size: s, weight: 600, seed: 2330 + i, rot: i % 2 ? 0.01 : -0.01, fill: i % 3 ? C.paper : C.yellow }); } });
      },
    },
    post(g, c) {
      // the paper fibre is already inside every cut piece (see piece()); nothing full-frame here keeps frames fast
    },
  };
})();
