/* STYLE: eraharing — 1982 New York subway-chalk / Pop Shop marker mural (Keith Haring grammar).
 * Ported from the huashu-art-motion recipe 31_haring (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf).
 * Kept from the recipe and its scene code (re-implemented here, no recipe code runs):
 *   - every shape is one even-weight round-cap black marker line (13 px) + a flat unshaded fill;
 *   - faceless dancing figures built from capsule limbs: ALL parts are stroked 2x line width in black first,
 *     then ALL parts are filled, so the figure reads as one union silhouette (no joint seams);
 *   - poses HARD-CUT (no interpolation) - here on beats / half-beats instead of a free 8 fps clock;
 *   - radiating "action lines": short straight dashes on an ellipse around a thing, re-cut each half-beat;
 *   - everything bounces to the beat: figures hop (feet land on the beat), squash at landing, "jump" dashes on the ground;
 *   - flat wall + ground band split by a thick black horizon line.
 * Added medium passes (cached at load): wall paint speckle, hand-wobbled marker outlines with paint drips, and the
 * subway-chalk variant (white chalk lines on black matte paper, dry-chalk dropout mask, ghosts of erased drawings).
 * Not ported: the girl, the cat, the window, the radiant-baby and barking-dog trademarks.
 * Accent: red = hero words and the heart (the team / the call). Text is black marker on white blocks, or chalk on black.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2, LW = 13;
  const C = { yel: '#FFD51C', green: '#16A54A', red: '#E8262B', blue: '#1F62D6', pink: '#FF6FB0', org: '#FF8A1C', white: '#FFFFFF', ink: '#111111', board: '#141312', chalk: '#F2EFE6' };
  const F = 'Permanent Marker';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const HERO = { test: (w) => M.heroTest.test(w) || M.keyTest.test(w) };   // emphasis comes from the content, never from this file
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');
  const BEATS = M.A.beats;
  const GY = 872;                                   // horizon line (feet of the wall figures)

  // ---------- beat clock (pure function of t) ----------
  function clock(t) {
    const i = M.lastOf(BEATS, t);
    if (i < 0) { const p = 0.418, k = Math.floor(t / p); return { i: k - 20, ph: (t - k * p) / p }; }
    const a = BEATS[i], b = BEATS[i + 1] ?? a + 0.418;
    return { i, ph: M.clamp((t - a) / (b - a)) };
  }
  const stepOf = (t, sub = 2) => { const k = clock(t); return k.i * sub + Math.floor(k.ph * sub); };

  // ---------- cached medium layers ----------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d', { willReadFrequently: true }), w, h); return cv; }
  // house-paint / acrylic wall: uneven roller coverage, brush streaks, dry patches, speckle (one cached layer)
  const WALLTEX = mk(W, H, (x) => {
    const r = M.rng(31);
    // uneven coverage: blotches painted on a 1/8 canvas and upscaled (bilinear = soft, no blur filter needed)
    const lo = mk(240, 135, (y) => { for (let i = 0; i < 60; i++) { y.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.03 + r() * 0.035})` : `rgba(255,255,255,${0.045 + r() * 0.055})`; y.beginPath(); y.ellipse(r() * 240, r() * 135, 10 + r() * 32, 5 + r() * 15, r() * 3, 0, TAU); y.fill(); } });
    x.imageSmoothingEnabled = true; x.drawImage(lo, 0, 0, W, H);
    for (let i = 0; i < 520; i++) { const y0 = r() * H, x0 = r() * W - 200, L = 160 + r() * 520; x.strokeStyle = r() < 0.5 ? `rgba(0,0,0,${0.014 + r() * 0.022})` : `rgba(255,255,255,${0.04 + r() * 0.05})`; x.lineWidth = 2 + r() * 7; x.beginPath(); x.moveTo(x0, y0); x.bezierCurveTo(x0 + L * 0.3, y0 + (r() - 0.5) * 14, x0 + L * 0.7, y0 + (r() - 0.5) * 14, x0 + L, y0 + (r() - 0.5) * 20); x.stroke(); }
    for (let i = 0; i < 16000; i++) { const s = 0.8 + r() * 2.4; x.fillStyle = r() < 0.55 ? `rgba(0,0,0,${0.04 + r() * 0.08})` : `rgba(255,255,255,${0.06 + r() * 0.1})`; x.fillRect(r() * W, r() * H, s, s * (0.6 + r())); }
  });
  // marker edge: a cached ink-speckle pattern stroked a few px wider than each outline, so the edge of every
  // marker line is nibbled and bleeds a little into the wall paint (felt tip on porous paint), at no per-pixel cost
  const SPECK = mk(256, 256, (x) => { const r = M.rng(909); for (let i = 0; i < 4200; i++) { x.fillStyle = `rgba(17,17,17,${0.55 + r() * 0.45})`; const s = 0.9 + r() * 1.8; x.beginPath(); x.arc(r() * 256, r() * 256, s, 0, TAU); x.fill(); } });
  const SPECK_W = mk(256, 256, (x) => { const r = M.rng(910); for (let i = 0; i < 4200; i++) { x.fillStyle = `rgba(255,255,255,${0.55 + r() * 0.45})`; const s = 0.9 + r() * 1.8; x.beginPath(); x.arc(r() * 256, r() * 256, s, 0, TAU); x.fill(); } });
  let INKPAT = null, WHPAT = null;
  const pat = (g) => (INKPAT ||= g.createPattern(SPECK, 'repeat'));
  const patW = (g) => (WHPAT ||= g.createPattern(SPECK_W, 'repeat'));
  // horror-vacui filler field: zigzags, crosses, rayed circles, wavy lines, x-bars, dot runs, spirals (two cached takes, hard-cut on beats)
  function inkPath(x, pts, lw, r) {
    // marker stroke: drawn twice slightly offset for a ragged edge, with ink pools where the pen lands and lifts
    x.lineWidth = lw; x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke();
    x.lineWidth = lw * 0.8; x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px + 0.9, py + 0.7) : x.moveTo(px + 0.9, py + 0.7))); x.stroke();
    const a = pts[0], b = pts[pts.length - 1];
    x.beginPath(); x.arc(a[0], a[1], lw * (0.62 + r() * 0.12), 0, TAU); x.fill();
    x.beginPath(); x.arc(b[0], b[1], lw * (0.56 + r() * 0.1), 0, TAU); x.fill();
  }
  function markShape(x, kind, sz, r) {
    const P = [];
    if (kind === 0) { const pts = []; for (let i = 0; i <= 5; i++) pts.push([-sz + i * sz * 0.4, i % 2 ? -sz * 0.32 : sz * 0.32]); P.push(pts); }
    else if (kind === 1) { P.push([[-sz * 0.45, 0], [sz * 0.45, 0]], [[0, -sz * 0.45], [0, sz * 0.45]]); }
    else if (kind === 2) { const c = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU; c.push([Math.cos(a) * sz * 0.3, Math.sin(a) * sz * 0.3]); } P.push(c); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; P.push([[Math.cos(a) * sz * 0.55, Math.sin(a) * sz * 0.55], [Math.cos(a) * sz * 0.85, Math.sin(a) * sz * 0.85]]); } }
    else if (kind === 3) { const pts = []; for (let i = 0; i <= 14; i++) pts.push([-sz + i * (2 * sz / 14), Math.sin(i * 0.95) * sz * 0.22]); P.push(pts); }
    else if (kind === 4) { P.push([[-sz * 0.3, -sz * 0.3], [sz * 0.3, sz * 0.3]], [[sz * 0.3, -sz * 0.3], [-sz * 0.3, sz * 0.3]], [[-sz * 0.6, sz * 0.62], [sz * 0.6, sz * 0.62]]); }
    else if (kind === 5) { for (let i = -1; i <= 1; i++) P.push([[i * sz * 0.5, 0], [i * sz * 0.5 + 0.5, 0.5]]); }
    else { const pts = []; for (let i = 0; i <= 26; i++) { const a = i * 0.5, rr = sz * 0.06 + i * sz * 0.026; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); } P.push(pts); }
    return P;
  }
  const FIELD = [0, 1].map((take) => mk(W, H, (x) => {
    const r = M.rng(4400 + take * 17);
    x.strokeStyle = C.ink; x.fillStyle = C.ink; x.lineCap = 'round'; x.lineJoin = 'round';
    for (let gy = 40; gy < H; gy += 96) for (let gx = 30 + ((gy / 96) % 2) * 55; gx < W; gx += 112) {
      const px = gx + (r() - 0.5) * 60, py = gy + (r() - 0.5) * 50, kind = Math.floor(r() * 7), sz = 20 + r() * 20, rot = r() * TAU;
      x.save(); x.translate(px, py); x.rotate(rot + take * 0.18);
      for (const pts of markShape(x, kind, sz, r)) { const j = pts.map(([a, b]) => [a + (r() - 0.5) * 1.6, b + (r() - 0.5) * 1.6]); inkPath(x, j, kind === 5 ? 11 : 7, r); }
      x.restore();
    }
  }));
  // dry chalk dropout: holes punched out of chalk strokes (destination-out)
  const CHALKMASK = mk(W, H, (x) => {
    const r = M.rng(77);
    for (let i = 0; i < 60000; i++) { x.fillStyle = `rgba(0,0,0,${0.35 + r() * 0.65})`; const s = 0.8 + r() * 2.2; x.fillRect(r() * W, r() * H, s, s); }
    x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 1.2;
    for (let i = 0; i < 2600; i++) { const px = r() * W, py = r() * H, l = 6 + r() * 22; x.beginPath(); x.moveTo(px, py); x.lineTo(px + l * 0.9, py - l * 0.45); x.stroke(); }
  });
  // black specks on chalk lettering (lighter dropout so words stay crisp)
  const DUST = mk(W, H, (x) => { const r = M.rng(78); for (let i = 0; i < 14000; i++) { x.fillStyle = `rgba(20,19,18,${0.4 + r() * 0.5})`; const s = 0.8 + r() * 1.6; x.fillRect(r() * W, r() * H, s, s); } });
  // black subway ad paper with the grey ghosts of erased chalk drawings
  const BOARD = mk(W, H, (x) => {
    x.fillStyle = C.board; x.fillRect(0, 0, W, H);
    const r = M.rng(5);
    x.filter = 'blur(6px)'; x.lineCap = 'round'; x.lineJoin = 'round';
    for (let k = 0; k < 9; k++) {
      x.strokeStyle = `rgba(230,225,215,${0.035 + r() * 0.03})`; x.lineWidth = 30 + r() * 30;
      const cx = r() * W, cy = 200 + r() * 700; x.beginPath(); x.arc(cx, cy - 160, 40, 0, TAU); x.moveTo(cx, cy - 120); x.lineTo(cx + (r() - 0.5) * 40, cy); x.lineTo(cx - 60, cy + 120); x.moveTo(cx, cy); x.lineTo(cx + 70, cy + 110); x.moveTo(cx, cy - 90); x.lineTo(cx - 90, cy - 150); x.stroke();
    }
    for (let k = 0; k < 14; k++) { x.strokeStyle = `rgba(230,225,215,${0.03 + r() * 0.03})`; x.lineWidth = 60 + r() * 80; x.beginPath(); const a = r() * W, b = r() * H; x.moveTo(a, b); x.lineTo(a + 300 + r() * 300, b + (r() - 0.5) * 120); x.stroke(); }
    x.filter = 'none';
    for (let i = 0; i < 20000; i++) { x.fillStyle = `rgba(255,255,255,${0.012 + r() * 0.03})`; x.fillRect(r() * W, r() * H, 1.5, 1.5); }
  });
  const CH = mk(W, H, () => {}), chx = CH.getContext('2d');

  // hand-drawn horizon: a slightly wavy marker line (cached points)
  const GLINE = (() => { const pts = []; for (let x = -20; x <= W + 20; x += 40) pts.push([x, M.noise(x * 0.004, 3) * 4]); return pts; })();
  function horizon(g, y, col = C.ink, lw = 14) { g.save(); g.lineCap = 'round'; g.beginPath(); GLINE.forEach(([x, dy], i) => (i ? g.lineTo(x, y + dy) : g.moveTo(x, y + dy))); if (col === C.ink) { g.strokeStyle = pat(g); g.lineWidth = lw + 6; g.stroke(); } g.strokeStyle = col; g.lineWidth = lw; g.stroke(); g.restore(); }

  // ---------- marker block (wobbly rounded rect + drips) ----------
  function blockPts(x, y, w, h, seed) {
    const r = Math.min(34, h / 3), pts = [], per = 2 * (w + h), n = Math.max(40, Math.round(per / 36));
    for (let i = 0; i < n; i++) {
      let d = (i / n) * per, px, py;
      if (d < w) { px = x + d; py = y; } else if ((d -= w) < h) { px = x + w; py = y + d; } else if ((d -= h) < w) { px = x + w - d; py = y + h; } else { d -= w; px = x; py = y + h - d; }
      // round the corners
      const cx = M.clamp(px, x + r, x + w - r), cy = M.clamp(py, y + r, y + h - r), dx = px - cx, dy = py - cy, L = Math.hypot(dx, dy);
      if (L > 0.01) { const k = Math.min(1, r / L); px = cx + dx * k; py = cy + dy * k; }
      const j = M.noise(i * 0.37, seed) * 3.2;
      pts.push([px + j * 0.6, py + j]);
    }
    const rr = M.rng(seed * 7 + 3), drips = [];
    const nd = 1 + Math.floor(rr() * 2.5);
    for (let k = 0; k < nd; k++) drips.push([x + w * (0.12 + rr() * 0.76), 26 + rr() * 40]);
    return { pts, drips, x, y, w, h };
  }
  function block(g, B, fill = C.white, o = {}) {
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); B.pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath();
    g.fillStyle = fill; g.fill(); g.strokeStyle = pat(g); g.lineWidth = (o.lw || 14) + 4.5; g.stroke(); g.strokeStyle = C.ink; g.lineWidth = o.lw || 14; g.stroke();
    if (!o.noDrip) { g.fillStyle = C.ink; g.strokeStyle = C.ink; for (const [dx, L] of B.drips) { g.beginPath(); g.moveTo(dx - 6, B.y + B.h - 2); g.quadraticCurveTo(dx - 3, B.y + B.h + L * 0.5, dx - 4, B.y + B.h + L); g.lineTo(dx + 4, B.y + B.h + L); g.quadraticCurveTo(dx + 3, B.y + B.h + L * 0.5, dx + 6, B.y + B.h - 2); g.fill(); g.beginPath(); g.ellipse(dx, B.y + B.h + L, 7, 8.5, 0, 0, TAU); g.fill(); } }
    g.restore();
  }

  // ---------- action lines (radiating dashes, re-cut each half-beat) ----------
  function action(g, cx, cy, rx, ry, n, step, seed, len = 32, lw = 9, col = C.ink, a0 = 0, a1 = TAU) {
    const r = M.rng(seed * 97 + step * 13);
    g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + 0.5 + (r() - 0.5) * 0.5) / n * (a1 - a0), x0 = cx + Math.cos(a) * rx, y0 = cy + Math.sin(a) * ry, L = len * (0.7 + r() * 0.6);
      g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * L, y0 + Math.sin(a) * L);
    }
    g.stroke();
    // ink pools where the marker landed (inner end of each dash)
    const r2 = M.rng(seed * 97 + step * 13); g.fillStyle = col; g.beginPath();
    for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5 + (r2() - 0.5) * 0.5) / n * (a1 - a0); r2(); const x0 = cx + Math.cos(a) * rx, y0 = cy + Math.sin(a) * ry; g.moveTo(x0 + lw * 0.68, y0); g.arc(x0, y0, lw * 0.68, 0, TAU); }
    g.fill(); g.restore();
  }

  // ---------- heart ----------
  function heartPath(g, x, y, s) {
    g.beginPath(); g.moveTo(x, y + 40 * s); g.bezierCurveTo(x - 72 * s, y - 8 * s, x - 42 * s, y - 62 * s, x, y - 28 * s); g.bezierCurveTo(x + 42 * s, y - 62 * s, x + 72 * s, y - 8 * s, x, y + 40 * s); g.closePath();
  }
  function heart(g, x, y, s, step, seed, o = {}) {
    g.save(); g.lineJoin = 'round'; heartPath(g, x, y, s); g.fillStyle = o.fill || C.red; g.fill(); g.strokeStyle = o.line || C.ink; g.lineWidth = o.lw || LW; g.stroke(); g.restore();
    if (!o.noLines) action(g, x, y - 6 * s, 80 * s, 72 * s, 10, step, seed, 22 + 10 * s, 8, o.line || C.ink);
  }

  // ---------- dancing figure (union outline, hard-cut poses) ----------
  // local keypoints, origin = between the feet, up is negative (from the recipe, plus two extra)
  const POSES = [
    { head: [0, -210], neck: [0, -168], hip: [0, -86], hl: [-74, -150], hr: [70, -250], kl: [-30, -42], kr: [34, -42], fl: [-46, 0], fr: [44, 0] },
    { head: [10, -200], neck: [6, -160], hip: [0, -84], hl: [-90, -220], hr: [86, -200], kl: [-40, -50], kr: [58, -64], fl: [-36, 0], fr: [96, -40] },
    { head: [-12, -206], neck: [-6, -166], hip: [0, -86], hl: [-70, -250], hr: [80, -150], kl: [-50, -60], kr: [26, -40], fl: [-100, -36], fr: [40, 0] },
    { head: [0, -224], neck: [0, -182], hip: [0, -100], hl: [-84, -256], hr: [84, -256], kl: [-40, -54], kr: [40, -54], fl: [-60, -14], fr: [60, -14] },
    { head: [-34, -192], neck: [-24, -152], hip: [8, -80], hl: [-120, -150], hr: [66, -112], kl: [-36, -40], kr: [64, -44], fl: [-56, 0], fr: [86, 0] },
    { head: [0, -156], neck: [0, -116], hip: [0, -62], hl: [-96, -170], hr: [96, -170], kl: [-64, -34], kr: [64, -34], fl: [-84, 0], fr: [84, 0] },
    // high kick, arms thrown back
    { head: [-30, -196], neck: [-22, -156], hip: [0, -88], hl: [-130, -120], hr: [36, -258], kl: [-24, -44], kr: [76, -118], fl: [-34, 0], fr: [158, -150] },
    // bent double, hands near the ground (breakdance)
    { head: [-112, -110], neck: [-74, -122], hip: [18, -112], hl: [-150, -14], hr: [-60, -6], kl: [-6, -56], kr: [62, -52], fl: [-30, 0], fr: [90, 0] },
    // diagonal lean, one arm to the sky one to the ground
    { head: [46, -200], neck: [34, -162], hip: [0, -88], hl: [-60, -60], hr: [130, -262], kl: [-46, -46], kr: [36, -44], fl: [-80, 0], fr: [40, 0] },
  ];
  // "hold up" poses: both hands over the head at +-0.45 hip width (for carrying a block or a heart)
  const HOLD = [
    { head: [0, -200], neck: [0, -160], hip: [0, -84], hl: [-44, -262], hr: [44, -262], kl: [-34, -44], kr: [34, -44], fl: [-50, 0], fr: [50, 0] },
    { head: [0, -200], neck: [0, -160], hip: [0, -86], hl: [-44, -262], hr: [44, -262], kl: [-48, -54], kr: [24, -40], fl: [-74, -20], fr: [44, 0] },
  ];
  function limbs(g, P, s, flip, which) {
    const T = (q) => [q[0] * flip, q[1]];
    const seg = (a, b, bend) => { a = T(a); b = T(b); g.moveTo(a[0], a[1]); const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; g.quadraticCurveTo(mx - dy / L * bend, my + dx / L * bend, b[0], b[1]); };
    if (which === 0) { seg(P.neck, P.hip, 0); }
    else if (which === 1) { seg(P.neck, P.hl, -14 * flip); seg(P.neck, P.hr, 14 * flip); }
    else { seg(P.hip, P.kl, -6); seg(P.kl, P.fl, 4); seg(P.hip, P.kr, 6); seg(P.kr, P.fr, -4); }
  }
  // per-figure proportions: arm length, leg length and upper-body lean (so no two figures are the same gingerbread)
  function vary(P, d) {
    const a = d.arm || 1, l = d.leg || 1, lean = d.lean || 0;
    if (a === 1 && l === 1 && !lean) return P;
    const hip = P.hip, Q = {};
    for (const k of ['kl', 'kr', 'fl', 'fr']) Q[k] = [hip[0] + (P[k][0] - hip[0]) * (k[0] === 'f' ? l : l), hip[1] + (P[k][1] - hip[1]) * l];
    const up = { neck: P.neck, head: P.head, hl: [P.neck[0] + (P.hl[0] - P.neck[0]) * a, P.neck[1] + (P.hl[1] - P.neck[1]) * a], hr: [P.neck[0] + (P.hr[0] - P.neck[0]) * a, P.neck[1] + (P.hr[1] - P.neck[1]) * a] };
    const cs = Math.cos(lean), sn = Math.sin(lean);
    for (const k in up) { const dx = up[k][0] - hip[0], dy = up[k][1] - hip[1]; Q[k] = [hip[0] + dx * cs - dy * sn, hip[1] + dx * sn + dy * cs]; }
    Q.hip = hip.slice();
    const f0 = Math.max(P.fl[1], P.fr[1]), f1 = Math.max(Q.fl[1], Q.fr[1]), sh = f0 - f1;
    for (const k in Q) Q[k] = [Q[k][0], Q[k][1] + sh];
    return Q;
  }
  function varied(d, r) { d.arm = 0.86 + r() * 0.34; d.leg = 0.84 + r() * 0.36; d.lean = (r() - 0.5) * 0.42; return d; }
  // d = {x, y, s, col, flip}; P = pose; o = {line, lw, hollow, air, squash}
  function figure(g, d, P, o = {}) {
    P = vary(P, d);
    const s = d.s, flip = d.flip || 1, lw = (o.lw || LW) / s;
    const widths = [62, 30, 32], headR = 38;
    g.save(); g.translate(d.x, d.y - (o.air || 0)); const sq = o.squash || 0; g.scale(s * (1 + 0.05 * sq), s * (1 - 0.07 * sq));
    g.lineCap = 'round'; g.lineJoin = 'round';
    const pass = (col, extra, erase) => {
      if (erase) g.globalCompositeOperation = 'destination-out';
      g.strokeStyle = col; g.fillStyle = col;
      for (let k = 0; k < 3; k++) { g.beginPath(); limbs(g, P, s, flip, k); g.lineWidth = widths[k] + extra; g.stroke(); }
      g.beginPath(); g.arc(P.head[0] * flip, P.head[1], headR + extra / 2, 0, TAU); g.fill();
      g.globalCompositeOperation = 'source-over';
    };
    if (!o.line) pass(pat(g), lw * 2 + 4.5 / s);
    pass(o.line || C.ink, lw * 2);
    if (o.hollow === 'erase') pass('#000', 0, true); else pass(o.hollow || d.col, 0);
    // motion arcs beside the hands
    g.strokeStyle = o.line || C.ink; g.lineWidth = lw * 0.62;
    [P.hl, P.hr].forEach((h, i) => { if (o.noArcs) return; const q = [h[0] * flip, h[1]], right = (i === 1) === (flip > 0); g.beginPath(); g.arc(q[0], q[1], 44, right ? -0.7 : 2.5, right ? 0.5 : 3.7); g.stroke(); });
    g.restore();
  }
  // hop: feet on the ground on the beat, top of the hop between beats
  function hop(t, ph) { const k = clock(t); const p = (((k.ph + ph) % 1) + 1) % 1; return { air: Math.sin(p * Math.PI), land: Math.pow(1 - Math.sin(p * Math.PI), 6) }; }
  function jumpMarks(g, x, y, s, air, col = C.ink) {
    const L = (18 + 26 * air) * Math.max(0.6, s);
    g.save(); g.strokeStyle = col; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath();
    g.moveTo(x - 70 * s - L, y + 18); g.lineTo(x - 70 * s, y + 18); g.moveTo(x + 70 * s, y + 18); g.lineTo(x + 70 * s + L, y + 18); g.stroke(); g.restore();
  }
  function dance(g, d, t, o = {}) {
    const st = stepOf(t, o.sub || 1) + (d.ph2 || 0);
    let P = (o.poses || POSES)[((st % (o.poses || POSES).length) + (o.poses || POSES).length) % (o.poses || POSES).length];
    if (o.jumpOnDown && o.down > 0.55) P = POSES[3];
    const h = o.still ? { air: 0, land: 0 } : hop(t, d.ph || 0);
    const air = h.air * (o.hopH ?? 22) * d.s;
    figure(g, d, P, { ...o, air, squash: h.land });
    if (!o.noMarks && air > 4) jumpMarks(g, d.x, d.y, d.s, h.air, o.line);
  }

  // ---------- text ----------
  const LAYC = {};
  function textLay(g, key, words, maxW, maxH, sizes) {
    if (LAYC[key]) return LAYC[key];
    const toks = words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    let best;
    for (const s of sizes) {
      const L = M.layoutWords(g, toks, { size: s, family: F, maxW, lineH: 1.1, align: 'center', spaceMul: 1.6 });
      const wd = Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x));
      best = { L, s, w: wd, h: (L.rows - 1) * s * 1.1 + s * 0.86 };
      if ((L.rows <= 3 || s === sizes[sizes.length - 1]) && best.h <= maxH && wd <= maxW + 1) break;
    }
    return (LAYC[key] = best);
  }
  // words written on their timestamps: hard cut in, one stepped beat of 1.12x, three emphasis dashes
  function writeWords(g, T, ox, oy, t, o = {}) {
    const ink = o.ink || C.ink;
    for (const w of T.L) {
      const x = ox + w.x, y = oy + w.y, lt = t - (w.s ?? -9) + 0.06;
      if (lt < 0) {
        // unsung words wait as solid mid-tone marker (>= 4.5:1 on their ground), sung words snap to full ink
        if (o.ghost !== 'none') M.text(g, w.w, x, y, { size: T.s, family: F, color: o.ghost || '#454545' });
        continue;
      }
      const hero = !o.plain && HERO.test(bare(w.w));
      const k = lt < 0.1 ? 1.06 : 1;
      g.save(); g.translate(x + w.width / 2, y - T.s * 0.36); g.scale(k, k);
      if (ink === C.ink && !hero) M.text(g, w.w, -w.width / 2, T.s * 0.36, { size: T.s, family: F, color: hero ? (o.hero || C.red) : ink, stroke: pat(g), lineWidth: 3.5 });
      else M.text(g, w.w, -w.width / 2, T.s * 0.36, { size: T.s, family: F, color: hero ? (o.hero || C.red) : ink });
      g.restore();
      if (hero && o.underline) { g.save(); g.strokeStyle = ink; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 8; i++) { const px = x + w.width * i / 8, py = y + T.s * 0.16 + Math.sin(i * 1.7) * 4; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.restore(); }
      if (lt < 0.32) { const cx = x + w.width / 2, cy = y - T.s * 0.78; g.save(); g.strokeStyle = ink; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); [-0.55, 0, 0.55].forEach((a) => { const ang = -Math.PI / 2 + a; const r0 = 8; g.moveTo(cx + Math.cos(ang) * (w.width * 0.25 * Math.abs(Math.sin(a)) + r0), cy + Math.sin(ang) * r0); g.lineTo(cx + Math.cos(ang) * (w.width * 0.25 * Math.abs(Math.sin(a)) + r0 + 20), cy + Math.sin(ang) * (r0 + 20)); }); g.stroke(); g.restore(); }
    }
  }
  // outlined marker lettering (union outline like the figures)
  function bigLetters(g, str, x, y, size, fill = C.white, o = {}) {
    const st = { size, family: F, align: o.align || 'center', tracking: o.tracking || 0 };
    g.save(); g.lineJoin = 'round';
    M.text(g, str, x, y, { ...st, color: fill, stroke: pat(g), lineWidth: (o.lw || Math.max(16, size * 0.12)) + 6, noFill: true });
    M.text(g, str, x, y, { ...st, color: fill, stroke: o.line || C.ink, lineWidth: o.lw || Math.max(16, size * 0.12), noFill: true });
    M.text(g, str, x, y, { ...st, color: fill });
    g.restore();
  }
  function labelBlock(g, str, x, y, size, seed, o = {}) {
    const lines = Array.isArray(str) ? str : [str];
    const tw = Math.max(...lines.map((l) => M.measure(g, l, { size, family: F })));
    const lh = size * 1.25, w = tw + size * 1.2, h = lines.length * lh + size * 0.55;
    const bx = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
    const B = blockPts(bx, y, w, h, seed);
    if (o.p !== undefined && o.p < 1) { g.save(); const cx = bx + w / 2, cy = y + h / 2; g.translate(cx, cy); g.scale(o.p, o.p); g.translate(-cx, -cy); }
    block(g, B, o.fill || C.white, { noDrip: o.noDrip ?? true, lw: 10 });
    lines.forEach((l, i) => M.text(g, l, bx + w / 2, y + size * 0.3 + i * lh + size * 0.95, { size, family: F, align: 'center', color: o.color || C.ink }));
    if (o.p !== undefined && o.p < 1) g.restore();
    return { x: bx, y, w, h };
  }

  // ---------- scene modes ----------
  const MODE = { verse: 'mural', pre: 'build', chorus: 'allover', call: 'chalk', bridge: 'chalk', outro: 'hearts' };
  const WALLS = {
    mural: [[C.yel, C.green, [C.red, C.blue, C.pink, C.org]], [C.white, C.blue, 'hollow'], [C.blue, C.yel, [C.yel, C.pink, C.white, C.org]], [C.org, C.blue, [C.white, C.yel, C.green, C.pink]], [C.green, C.yel, [C.yel, C.white, C.pink, C.org]]],
    build: [[C.org, C.blue, [C.yel, C.white, C.pink, C.green]], [C.yel, C.org, [C.blue, C.pink, C.green, C.white]]],
    allover: [[C.white, null, 'hollow'], [C.yel, null, [C.red, C.blue, C.pink, C.green, C.org, C.white]], [C.pink, null, [C.yel, C.blue, C.white, C.green, C.org]], [C.blue, null, [C.yel, C.pink, C.white, C.org, C.green]]],
    hearts: [[C.pink, C.yel, [C.white, C.blue, C.yel, C.org]], [C.yel, C.pink, [C.blue, C.white, C.green, C.org]]],
  };
  let FIELD_T = 0;  // set per frame in bg(): which of the two cached filler takes shows (hard-cut on each beat)
  function wall(g, col, ground, gy = GY, holes) {
    g.fillStyle = col; g.fillRect(0, 0, W, H);
    if (ground) { g.fillStyle = ground; g.fillRect(0, gy, W, H - gy); }
    g.save();
    if (holes && holes.length) { g.beginPath(); g.rect(0, 0, W, H); for (const [hx, hy, hw, hh] of holes) { g.moveTo(hx, hy); g.lineTo(hx, hy + hh); g.lineTo(hx + hw, hy + hh); g.lineTo(hx + hw, hy); g.closePath(); } g.clip('evenodd'); }
    g.globalAlpha = col === C.white ? 0.75 : 0.9; g.drawImage(FIELD[FIELD_T], 0, 0); g.restore();
    if (ground) horizon(g, gy);
  }
  const colOf = (pal, i) => (pal === 'hollow' ? C.white : pal[i % pal.length]);

  // layout of one lyric line (cached): text block + figure field
  const LINEC = {};
  function lineLayout(g, cue, li) {
    const line = cue.lines[li];
    const cap = capOver(line.t0 - 0.3, line.t1 + 0.3);
    const key = cue.t0 + ':' + li + ':' + cap;
    if (LINEC[key]) return LINEC[key];
    const sec = cue.section || 'verse', mode = MODE[sec] || 'mural', hero = !!cue.hero;
    const seed = Math.round(cue.t0 * 10) + li * 7;
    const idx = Math.round(cue.t0) + li;
    // long lines (any video): measure at the 110 px floor; if they cannot fit a side block in 3 rows, use the wide top block
    const len110 = line.words.reduce((a, w) => a + M.measure(g, w.w.toUpperCase() + '  ', { size: 110, family: F }), 0);
    const long = len110 > 2600;
    const v = long ? 0 : mode === 'mural' ? idx % 3 : mode === 'build' ? li % 2 : 0;
    const set = WALLS[mode] ? WALLS[mode][(Math.round(cue.t0 / 3) + li) % WALLS[mode].length] : null;
    const floor = cap ? H - MG - 66 - 34 : H - MG;
    const sizes = hero ? [196, 176, 158, 142, 128, 116, 110] : [156, 140, 126, 116, 110];
    let T, bx, by, bw, bh, fig = [];
    const padX = 76, padY = 50;
    const r = M.rng(seed);
    if (mode === 'mural' && v === 0 || mode === 'hearts' || (long && mode === 'build')) {
      const maxH = (long ? Math.min(GY - 150, floor) - MG : mode === 'hearts' ? 400 : 480) - padY * 2;
      T = textLay(g, key, line.words, long ? 1620 : 1460, maxH, sizes);
      bw = T.w + padX * 2; bh = T.h + padY * 2; bx = W / 2 - bw / 2 + (r() - 0.5) * 120; by = MG + 6;
      bx = M.clamp(bx, MG, W - MG - bw);
      if (mode === 'hearts') { const xs = [250, 640, 1280, 1670]; xs.forEach((x, i) => fig.push(varied({ x, y: GY + 4, s: 0.85, col: colOf(set[2], i), flip: i % 2 ? -1 : 1, ph: (i % 2) * 0.5, ph2: i }, r))); [445, 960, 1475].forEach((x, i) => fig.push(varied({ x, y: GY + 4, s: 0.6, col: colOf(set[2], i + 1), flip: i % 2 ? 1 : -1, ph: 0.25, ph2: i + 3, small: true }, r))); }
      else {
        // a chain of overlapping dancers whose arms cross into each other, plus a 2-on-1 acrobat stack in the middle
        const n = 7; for (let i = 0; i < n; i++) { if (i === 3) continue; fig.push(varied({ x: 190 + i * (W - 380) / (n - 1) + (r() - 0.5) * 40, y: GY + 4, s: 0.84 + r() * 0.26, col: colOf(set[2], i + li), flip: i < 3 ? 1 : -1, ph: (i % 2) * 0.5, ph2: i }, r)); }
        const topY = by + (T.h + padY * 2) + 30;
        const ts = M.clamp((GY + 4 - topY) / (250 + 262), 0.5, 0.82);
        fig.push({ x: W / 2 - 92 * ts, y: GY + 4, s: ts, col: colOf(set[2], 9 + li), flip: 1, still: true, hold: true }, { x: W / 2 + 92 * ts, y: GY + 4, s: ts, col: colOf(set[2], 10 + li), flip: -1, still: true, hold: true }, { x: W / 2, y: GY + 4 - 250 * ts, s: ts, col: colOf(set[2], 11 + li), flip: 1, ph2: 3, top: true });
      }
    } else if (mode === 'mural' || mode === 'build') {
      const left = mode === 'build' ? li % 2 === 0 : v === 1;
      const maxW = 1000, maxH = Math.min(GY - 60, floor) - MG - 30 - padY * 2;
      T = textLay(g, key, line.words, maxW, maxH, sizes);
      bw = T.w + padX * 2; bh = T.h + padY * 2;
      bx = left ? MG + 10 : W - MG - 10 - bw; by = MG + Math.max(0, (GY - 60 - MG - bh) * 0.42);
      const fx0 = left ? bx + bw + 60 : MG, fx1 = left ? W - MG : bx - 60;
      if (mode === 'mural' && v === 1) {
        // interlocking pair: two big dancers overlap, arms crossing, one smaller one tucked under
        const cx = (fx0 + fx1) / 2, s = M.clamp((fx1 - fx0) / 520, 1.0, 1.55);
        fig.push(varied({ x: cx - 70 * s, y: GY + 4, s, col: colOf(set[2], li), flip: 1, ph: 0, ph2: 0 }, r));
        fig.push(varied({ x: cx + 80 * s, y: GY + 4, s: s * 0.9, col: colOf(set[2], li + 1), flip: -1, ph: 0.5, ph2: 2 }, r));
        fig.push(varied({ x: cx + (left ? 1 : -1) * 190 * s, y: GY + 4, s: s * 0.5, col: colOf(set[2], li + 2), flip: left ? -1 : 1, ph: 0.25, ph2: 5 }, r));
      } else if (mode === 'mural') {
        // 2-on-1 acrobat stack next to a big solo dancer
        const cx = fx0 + (fx1 - fx0) * 0.38, s = 0.86;
        fig.push({ x: cx - 92 * s, y: GY + 4, s, col: colOf(set[2], li), flip: 1, still: true, hold: true }, { x: cx + 92 * s, y: GY + 4, s, col: colOf(set[2], li + 1), flip: -1, still: true, hold: true }, varied({ x: cx, y: GY + 4 - 250 * s, s, col: colOf(set[2], li + 2), flip: 1, ph2: 4, top: true }, r));
        if (fx1 - fx0 > 600) fig.push(varied({ x: fx0 + (fx1 - fx0) * 0.84, y: GY + 4, s: 1.25, col: colOf(set[2], li + 3), flip: left ? -1 : 1, ph: 0.5, ph2: 1 }, r));
      } else {
        // acrobat pyramid: 3 / 2 / 1, each tier stands on the shoulders below
        const cx = (fx0 + fx1) / 2, s = 0.94, tier = 250 * s, dx = 205 * s;
        const rows = [3, 2, 1]; let k = 0;
        rows.forEach((n, ri) => { for (let i = 0; i < n; i++) fig.push({ arm: 0.9 + ((k * 7) % 5) * 0.06, lean: ri === 2 ? 0.15 : 0, x: cx + (i - (n - 1) / 2) * dx, y: GY + 4 - ri * tier, s, col: colOf(set[2], k + li), flip: i % 2 ? -1 : 1, ph: 0, ph2: k, tier: ri, order: k++ }); });
      }
    } else if (mode === 'allover') {
      const maxW = 1380, maxH = 560 - padY * 2;
      T = textLay(g, key, line.words, maxW, maxH, sizes);
      bw = T.w + padX * 2; bh = T.h + padY * 2; bx = W / 2 - bw / 2; by = M.clamp(H / 2 - bh / 2 - 30, MG, floor - bh - 20);
      const rows = [300, 560, 820, 1080, 1340];
      rows.forEach((y, ri) => { for (let i = -1; i < 10; i++) { const x = i * 220 + (ri % 2) * 110 + ((seed * 37) % 110); const dd = { arm: 0.88 + ((i * 7 + ri * 3 + 40) % 6) * 0.06, leg: 0.9 + ((i * 5 + ri + 20) % 5) * 0.05, lean: (((i * 3 + ri * 5 + 30) % 5) - 2) * 0.07, x, y, s: 0.86 + ((i + ri * 2 + 20) % 3) * 0.06, col: colOf(set[2], i * 3 + ri * 2 + li + 30), flip: (i + ri + 2) % 2 ? -1 : 1, ph: ((i + ri + 2) % 2) * 0.5, ph2: (i * 5 + ri * 3 + 30) % 6 };
        // skip figures fully hidden behind the block
        if (x > bx + 90 && x < bx + bw - 90 && y - 200 > by + 20 && y < by + bh + 40) continue; fig.push(dd); } });
    } else { // chalk
      const vv = li % 2;
      if (vv === 0) {
        T = textLay(g, key, line.words, 1500, 500 - padY, sizes);
        bw = T.w + padX * 2; bh = T.h + padY * 2; bx = W / 2 - bw / 2; by = MG + 20;
        const n = 3; for (let i = 0; i < n; i++) fig.push({ x: W / 2 + (i - 1) * 420, y: 990, s: 1.0, flip: i % 2 ? -1 : 1, ph: (i % 2) * 0.5, ph2: i * 2 });
      } else {
        const left = (li >> 1) % 2 === 0;
        T = textLay(g, key, line.words, 1060, floor - MG - 80 - padY * 2, sizes);
        bw = T.w + padX * 2; bh = T.h + padY * 2; bx = left ? MG + 10 : W - MG - 10 - bw; by = MG + Math.max(0, (floor - MG - bh) * 0.4);
        fig.push({ x: left ? 1500 : 420, y: 1000, s: 2.6, flip: left ? -1 : 1, ph: 0, ph2: 1 });
      }
    }
    const B = blockPts(bx, by, bw, bh, seed);
    // horror-vacui filler marks in the empty wall (mural / build)
    const marks = [];
    if (false) {
      const rm = M.rng(seed + 501);
      for (let gy = MG + 40; gy < GY - 60; gy += 150) for (let gx = MG + 40; gx < W - MG; gx += 170) {
        const x = gx + (rm() - 0.5) * 80, y = gy + (rm() - 0.5) * 60, kind = Math.floor(rm() * 5), rot = rm() * 3;
        if (x > bx - 70 && x < bx + bw + 70 && y > by - 70 && y < by + bh + 110) continue;
        if (fig.some((d) => Math.abs(x - d.x) < 170 * d.s && y > d.y - (mode === 'build' ? 280 + 250 * 0.94 * 2 : 300 * d.s))) continue;
        marks.push([x, y, kind, rot]);
      }
    }
    return (LINEC[key] = { mode, v, set, T, B, fig, marks, ox: bx + bw / 2, oy: by + padY + T.s * 0.8, seed, cap });
  }

  function doodles(g, marks, st) {
    g.save(); g.strokeStyle = C.ink; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [x, y, kind, rot] of marks) {
      g.save(); g.translate(x, y); g.rotate(rot + ((st + kind) % 2) * 0.12); g.beginPath();
      if (kind === 0) { for (let i = 0; i <= 4; i++) { const px = -36 + i * 18, py = i % 2 ? -12 : 12; i ? g.lineTo(px, py) : g.moveTo(px, py); } }
      else if (kind === 1) { g.moveTo(-16, 0); g.lineTo(16, 0); g.moveTo(0, -16); g.lineTo(0, 16); }
      else if (kind === 2) { g.arc(0, 0, 12, 0, TAU); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.moveTo(Math.cos(a) * 22, Math.sin(a) * 22); g.lineTo(Math.cos(a) * 34, Math.sin(a) * 34); } }
      else if (kind === 3) { for (let i = 0; i <= 12; i++) { const px = -40 + i * (80 / 12), py = Math.sin(i * 0.9) * 9; i ? g.lineTo(px, py) : g.moveTo(px, py); } }
      else { g.moveTo(-10, -10); g.lineTo(10, 10); g.moveTo(10, -10); g.lineTo(-10, 10); g.moveTo(-26, 22); g.lineTo(26, 22); }
      g.stroke(); g.restore();
    }
    g.restore();
  }
  function drawField(g, L, t, c, lineT0) {
    const { mode, set, fig, seed } = L;
    const st = stepOf(t, 2);
    if (mode === 'chalk') {
      const x = chx; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
      horizon(x, 1004, C.chalk, 10);
      for (const d of fig) dance(x, d, t, { line: C.chalk, lw: d.s > 2 ? 12 : 11, hollow: 'erase', noMarks: d.s > 2, line2: C.chalk, hopH: d.s > 2 ? 6 : 22, sub: 1 });
      for (const d of fig) if (d.s < 2) action(x, d.x, d.y - 120 * d.s, 150 * d.s, 170 * d.s, 8, st, seed + d.x, 30, 8, C.chalk); else action(x, d.x, d.y - 130 * d.s, 150 * d.s, 175 * d.s, 12, st, seed, 40, 10, C.chalk);
      x.globalCompositeOperation = 'destination-out'; x.drawImage(CHALKMASK, 0, 0); x.globalCompositeOperation = 'source-over';
      g.drawImage(CH, 0, 0);
      return;
    }
    const hollow = set[2] === 'hollow';
    wall(g, set[0], set[1]);
    if (mode === 'allover') {
      for (const d of fig) dance(g, d, t, { hollow: hollow ? C.white : null, sub: 2, jumpOnDown: true, down: c.down, hopH: 10, noMarks: true });
      // gaps between figures get short action lines
      const r = M.rng(seed + st * 3);
      for (let k = 0; k < 10; k++) { const d = fig[Math.floor(r() * fig.length)]; if (d) action(g, d.x, d.y - 120 * d.s, 120, 150, 6, st, seed + k, 24, 8); }
      return;
    }
    if (L.marks.length) doodles(g, L.marks, stepOf(t, 1));
    if (mode === 'build') {
      const n = M.lastOf(BEATS, t) - M.lastOf(BEATS, lineT0 - 0.3) + 1;   // one acrobat lands per beat
      for (const d of fig) {
        if (d.order >= n) continue;
        const fresh = d.order === n - 1;
        dance(g, d, t, { poses: d.tier < 2 ? HOLD : POSES, still: d.tier < 2, noMarks: true, sub: 1 });
        if (fresh) action(g, d.x, d.y - 110 * d.s, 130 * d.s, 150 * d.s, 8, st, seed + d.order, 30, 8);
      }
      return;
    }
    if (mode === 'hearts') {
      for (const d of fig) {
        if (d.small) { dance(g, d, t, { sub: 2, noArcs: true, hopH: 30 }); continue; }
        const h = hop(t, d.ph || 0), air = h.air * 18 * d.s;
        const pump = 1 + 0.12 * c.beat;
        heart(g, d.x, d.y - air - 262 * d.s - 64 * pump, 1.2 * pump, st, seed + d.ph2);
        figure(g, d, HOLD[(stepOf(t, 1) + d.ph2) % 2], { air, squash: h.land, noArcs: true });
        if (air > 4) jumpMarks(g, d.x, d.y, d.s, h.air);
      }
      return;
    }
    // mural
    for (const d of fig) {
      if (d.hold) { figure(g, d, HOLD[0], { hollow: hollow ? C.white : null, noArcs: true, squash: 0.25 * c.beat }); continue; }
      dance(g, d, t, { hollow: hollow ? C.white : null, sub: 1, still: d.top, noMarks: d.top });
      action(g, d.x, d.y - 120 * d.s, 130 * d.s, 150 * d.s, 8, st, seed + (d.ph2 || 0), 22 + 8 * d.s, 8);
    }
  }

  // no cue on screen (before the first cue, or a gap): still a finished mural, a dancing crowd on the ground, with the
  // film's title on the wall when it has one (any video; nothing is invented)
  function idle(g, c) {
    const t = c.t, st = stepOf(t, 2), title = String(TL.title || '').toUpperCase();
    wall(g, C.yel, C.green, 840);
    const pal = [C.red, C.blue, C.pink, C.org, C.white], rr = M.rng(73);
    [190, 380, 570, 760, 1160, 1350, 1540, 1730].forEach((x, i) => dance(g, varied({ x, y: 844, s: 0.8 + rr() * 0.36, col: pal[(i * 3) % pal.length], flip: i < 4 ? 1 : -1, ph: (i % 2) * 0.5, ph2: i * 3 }, rr), t, { sub: 1 }));
    const ps = 0.62; figure(g, { x: W / 2 - 92 * ps, y: 844, s: ps, col: C.blue, flip: 1 }, HOLD[0], { noArcs: true, squash: 0.2 * c.beat }); figure(g, { x: W / 2 + 92 * ps, y: 844, s: ps, col: C.pink, flip: -1 }, HOLD[0], { noArcs: true, squash: 0.2 * c.beat });
    dance(g, { x: W / 2, y: 844 - 250 * ps, s: ps, col: C.white, flip: 1, ph2: 2 }, t, { still: true, noMarks: true });
    if (title) {
      const tMax = W - MG * 2 - 200; let rows = [title], size = M.fit(g, title, tMax, { family: F }, 60, 220);
      if (size < 110) { rows = M.wrap(g, title, tMax, { size: 110, family: F }).slice(0, 3); size = Math.min(110, ...rows.map((r) => M.fit(g, r, tMax, { family: F }, 60, 110))); }
      const lh = size * 1.08, top = 330 - (rows.length - 1) * lh / 2;
      rows.forEach((r, i) => bigLetters(g, r, W / 2, top + i * lh + size * 0.35, size, C.white));
    } else heart(g, W / 2, 844 - 250 * ps - 330 * ps - 70, 1.2 + 0.1 * c.beat, st, 95);
  }

  // ---------- STYLE ----------
  window.STYLE = {
    name: 'eraharing',
    fonts: [`400 100px "${F}"`],
    bg(g, c) {
      const cue = c.cue, chalk = cue && cue.type === 'lyric' && MODE[cue.section] === 'chalk';
      FIELD_T = ((clock(c.t).i % 2) + 2) % 2;
      if (chalk) g.drawImage(BOARD, 0, 0); else { g.fillStyle = C.yel; g.fillRect(0, 0, W, H); }
      if (!cue) idle(g, c);
    },
    cues: {
      title(g, cue, c) {
        const { t, lt } = c;
        const first = cue.t0 < 0.05, LT = first ? lt + 2 : lt;
        const st = stepOf(t, 2);
        const wallC = first ? C.yel : C.blue, ground = first ? C.green : C.yel;
        const words = cue.text.split(' '), tMax = W - MG * 2 - 200;
        let rows = words.length <= 2 ? [cue.text] : words.length === 4 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')];
        let size = Math.min(...rows.map((r) => M.fit(g, r, tMax, { family: F }, 60, first ? 250 : 190)));
        if (size < 100) { for (let sz = 150; sz >= 64; sz -= 8) { const rw = M.wrap(g, cue.text, tMax, { size: sz, family: F }); if (rw.length <= 3 && rw.every((r) => M.measure(g, r, { size: sz, family: F }) <= tMax)) { rows = rw; size = sz; break; } } size = Math.min(size, ...rows.map((r) => M.fit(g, r, tMax, { family: F }, 48, size))); }
        const lh = size * 1.08, top = first ? 400 - (rows.length - 1) * lh / 2 : 360 - (rows.length - 1) * lh / 2;
        const holes = rows.map((r, i) => { const w = M.measure(g, r, { size, family: F }) + 60; return [W / 2 - w / 2, top + i * lh - size * 0.62, w, size * 1.12]; });
        wall(g, wallC, ground, 840, holes);
        // an interlocking crowd on the ground at both sides, every one with its own proportions
        const pal = first ? [C.red, C.blue, C.pink, C.org, C.white] : [C.yel, C.pink, C.white, C.org, C.green];
        const rr = M.rng(first ? 71 : 72);
        const xs = [190, 340, 500, 660, 1260, 1420, 1580, 1730];
        xs.forEach((x, i) => { if (LT < 0.25 + i * 0.06) return; const d = varied({ x, y: 844, s: 0.72 + rr() * 0.36, col: pal[(i * 3) % pal.length], flip: i < 4 ? (i % 3 ? 1 : -1) : (i % 3 ? -1 : 1), ph: (i % 2) * 0.5, ph2: i * 3 }, rr); dance(g, d, t, { sub: 1 }); });
        // a small acrobat pair in the middle under the title
        if (LT > 0.6) { const ps = 0.5; figure(g, { x: W / 2, y: 844, s: ps, col: pal[1], flip: 1 }, HOLD[0], { noArcs: true, squash: 0.2 * c.beat }); dance(g, { x: W / 2, y: 844 - 250 * ps, s: ps, col: pal[2], flip: -1, ph2: 2, arm: 1.15 }, t, { still: true, noMarks: true }); }
        rows.forEach((r, i) => { if (LT < 0.12 + i * 0.25) return; bigLetters(g, r, W / 2, top + i * lh + size * 0.35, size, i === rows.length - 1 ? C.white : (first ? C.white : C.yel)); });
        if (LT > 0.5) action(g, W / 2, top + (rows.length - 1) * lh / 2, Math.min(860, size * rows[0].length * 0.33), size * 0.7 + (rows.length - 1) * lh / 2 + 30, 16, st, 3, 34, 10);
        if (cue.kicker && LT > 0.3) labelBlock(g, cue.kicker.toUpperCase(), MG + 28, MG + 28, 34, 11);
        if (cue.sub && LT > 0.7) { g.font = `400 34px "${F}"`; labelBlock(g, cue.sub.toUpperCase(), W / 2, 900, first ? 38 : 32, 12, { align: 'center' }); }
      },

      lyric(g, cue, c) {
        const { t } = c;
        let li = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.25 <= t) li = i; });
        const L = lineLayout(g, cue, li), line = cue.lines[li], next = cue.lines[li + 1];
        drawField(g, L, t, c, line.t0);
        const end = Math.min(next ? next.t0 - 0.25 : cue.t1, line.t1 + 0.9);
        if (t < line.t0 - 0.25 || t > end) return;
        const pop = t - (line.t0 - 0.25) < 0.08 ? 1.04 : 1;
        if (L.mode === 'chalk') {
          // a wiped patch of board under the words (the old ghost drawings rubbed out), then chalk words appear as they are sung
          g.save(); g.fillStyle = C.board; g.globalAlpha = 0.9; g.beginPath(); g.ellipse(L.B.x + L.B.w / 2, L.B.y + L.B.h / 2, L.B.w * 0.56, L.B.h * 0.72, 0, 0, TAU); g.fill(); g.restore();
          writeWords(g, L.T, L.ox, L.oy, t, { ink: C.chalk, ghost: 'none', hero: C.chalk, underline: true });
          g.save(); g.beginPath(); g.rect(L.B.x - 40, L.B.y - 40, L.B.w + 80, L.B.h + 80); g.clip(); g.globalAlpha = 0.55; g.drawImage(DUST, 0, 0); g.restore();
          return;
        }
        g.save(); if (pop !== 1) { const cx = L.B.x + L.B.w / 2, cy = L.B.y + L.B.h / 2; g.translate(cx, cy); g.scale(pop, pop); g.translate(-cx, -cy); }
        block(g, L.B, C.white);
        g.restore();
        writeWords(g, L.T, L.ox, L.oy, t);
      },

      fact(g, cue, c) {
        const { t, lt } = c;
        const st = stepOf(t, 2), seed = Math.round(cue.t0);
        const sets = [[C.blue, C.yel, [C.yel, C.pink]], [C.green, C.yel, [C.white, C.org]], [C.org, C.blue, [C.yel, C.white]], [C.pink, C.green, [C.yel, C.blue]]];
        const set = sets[seed % sets.length];
        wall(g, set[0], set[1], 820);
        const call = M.keyTest.test(String(cue.big).split(/\s+/)[0] || '');
        const size = Math.min(230, M.fit(g, cue.big, 1240, { family: F }, 120, 230));
        const tw = M.measure(g, cue.big, { size, family: F });
        const bw = Math.max(1000, tw + 180), bh = size * 0.9 + 110, bx = W / 2 - bw / 2, by = MG + 110;
        const B = blockPts(bx, by, bw, bh, seed);
        // two carriers hold the block over their heads
        const s = (820 - (by + bh + 6)) / 262;
        // small dancers crowding the ground under the sign
        [MG + 90, MG + 300, W - MG - 300, W - MG - 90].forEach((x, i) => { if (lt < 0.2 + i * 0.06) return; dance(g, { x, y: 824, s: 0.62, col: [C.red, C.white, C.pink, C.yel][(i + seed) % 4] === set[0] ? C.white : [C.red, C.white, C.pink, C.yel][(i + seed) % 4], flip: i < 2 ? 1 : -1, ph: (i % 2) * 0.5, ph2: i * 2 + 1, arm: 0.9 + i * 0.08, lean: (i - 1.5) * 0.08 }, t, { sub: 2, noArcs: true, hopH: 26 }); });
        [bx + 150, bx + bw - 150].forEach((x, i) => { if (lt < 0.1 + i * 0.1) return; const P = HOLD[(stepOf(t, 1) + i) % 2]; figure(g, { x, y: 824, s, col: set[2][i], flip: i ? -1 : 1 }, P, { squash: 0.15 * c.beat, noArcs: true }); });
        if (lt > 0.05) { block(g, B, C.white, { noDrip: true }); M.text(g, cue.big, W / 2, by + bh / 2 + size * 0.34, { size, family: F, align: 'center', color: call ? C.red : C.ink }); action(g, W / 2, by + bh / 2, bw / 2 + 24, bh / 2 + 24, 18, st, seed, 30, 9); }
        if (cue.kicker && lt > 0.15) labelBlock(g, cue.kicker.toUpperCase(), MG + 28, MG + 22, 34, seed + 1);
        if (lt > 0.35 && cue.label) {
          const maxW = bw - 2 * (150 + 150 * s * 0.5) - 40;
          const lines = M.wrap(g, (cue.label || '').toUpperCase(), Math.max(520, maxW), { size: 42, family: F });
          labelBlock(g, lines, W / 2, by + bh + 50, 42, seed + 2, { align: 'center' });
        }
        if (cue.note && lt > 0.55) labelBlock(g, cue.note.toUpperCase(), W / 2, 870, 32, seed + 3, { align: 'center', fill: C.yel === set[1] ? C.white : C.yel });
      },

      facts(g, cue, c) {
        const { t, lt } = c;
        const st = stepOf(t, 2), i0 = M.lastOf(cue.items, t);
        wall(g, C.yel, C.green, 948);
        const nRows = Math.max(1, Math.ceil(cue.items.length / 2)), gap = nRows > 2 ? 26 : 40;
        const gw = (W - 2 * MG - 50) / 2, gh = Math.min(330, (912 - 196 - (nRows - 1) * gap) / nRows);
        const pal = [C.red, C.blue, C.pink, C.org, C.white, C.blue, C.red];
        if (nRows <= 2) for (let k = 0; k < 7; k++) dance(g, { x: 180 + k * 260, y: 950, s: 0.42, col: pal[k], flip: k % 2 ? -1 : 1, ph: (k % 2) * 0.5, ph2: k }, t, { sub: 2, lw: 9, noMarks: true, hopH: 30, noArcs: true });
        if (cue.kicker) labelBlock(g, cue.kicker.toUpperCase(), W / 2, MG + 24, 34, 41, { align: 'center' });
        cue.items.forEach((it, k) => {
          if (t < it.t) return;
          const x = MG + (k % 2) * (gw + 50), y = 196 + Math.floor(k / 2) * (gh + gap);
          const B = blockPts(x, y, gw, gh, 50 + k);
          const lt2 = t - it.t, pop = lt2 < 0.08 ? 1.05 : 1;
          g.save(); if (pop !== 1) { g.translate(x + gw / 2, y + gh / 2); g.scale(pop, pop); g.translate(-x - gw / 2, -y - gh / 2); }
          block(g, B, C.white, { noDrip: true });
          const lbs = gh < 300 ? 36 : 44, sz = Math.min(150, (gh - lbs - 90) * 0.95, M.fit(g, String(it.big), gw - 120, { family: F }, 60, 150));
          M.text(g, String(it.big), x + gw / 2, y + (gh - lbs - 40) / 2 + sz * 0.42, { size: sz, family: F, align: 'center', color: C.ink });
          if (it.label) M.text(g, it.label.toUpperCase(), x + gw / 2, y + gh - (gh < 300 ? 30 : 44), { size: Math.min(lbs, M.fit(g, it.label.toUpperCase(), gw - 60, { family: F }, 24, lbs)), family: F, align: 'center', color: C.blue });
          g.restore();
          if (k === i0) action(g, x + gw / 2, y + gh / 2, gw / 2 + 16, gh / 2 + 16, 16, st, 60 + k, 26, 9);
        });
        void lt;
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        if (lt > dur - 0.05) return;
        const chalk = c.cue && c.cue.type === 'lyric' && MODE[c.cue.section] === 'chalk';
        labelBlock(g, cue.text.toUpperCase(), MG, H - MG - 66, 34, 900 + Math.round(cue.t0), { p: lt < 0.08 ? 1.06 : 1, fill: chalk ? C.yel : C.white });
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        const st = stepOf(t, 2);
        wall(g, C.yel, C.blue, 900);
        // no CTA text (any video): fall back to the film's own title; with neither, no empty block is drawn
        const lines = String(cue.text || TL.title || '').split('|').map((s) => s.trim()).filter(Boolean);
        const size = lines.length ? Math.min(...lines.map((l) => M.fit(g, l, 1500, { family: F }, 80, 150))) : 0;
        const bh = lines.length ? lines.length * size * 1.1 + 90 : -50, B = blockPts(MG + 20, MG, W - 2 * MG - 40, Math.max(60, bh), 88);
        if (lt > 0.1 && lines.length) { block(g, B, C.white); lines.forEach((l, i) => { if (lt < 0.2 + i * 0.25) return; M.text(g, l, W / 2, MG + 50 + size * 0.8 + i * size * 1.1, { size, family: F, align: 'center', color: i === lines.length - 1 ? C.red : C.ink }); }); }
        const y2 = MG + bh + 50;
        const sub = cue.sub ? cue.sub.toUpperCase().split(' · ') : [];
        if (lt > 0.9 && sub.length) labelBlock(g, sub, MG + 20, y2, 34, 89);
        // the date block, carried by two figures
        if (cue.date && lt > 0.6) {
          const dsz = 54, dw = Math.max(620, M.measure(g, cue.date, { size: dsz, family: F }) + 120), dx = W - MG - 20 - dw, dh = 130;
          const DB = blockPts(dx, y2, dw, dh, 90);
          const s = (900 - (y2 + dh + 6)) / 262;
          [dx + 130, dx + dw - 130].forEach((x, i) => figure(g, { x, y: 904, s, col: [C.pink, C.white][i], flip: i ? -1 : 1 }, HOLD[(stepOf(t, 1) + i) % 2], { squash: 0.15 * c.beat, noArcs: true }));
          block(g, DB, C.red, { noDrip: true });
          M.text(g, cue.date, dx + dw / 2, y2 + dh / 2 + dsz * 0.36, { size: dsz, family: F, align: 'center', color: C.white });
          action(g, dx + dw / 2, y2 + dh / 2, dw / 2 + 20, dh / 2 + 22, 14, st, 91, 26, 9);
          heart(g, dx + dw / 2, y2 + dh + 110 + 8 * c.beat, 0.9 + 0.1 * c.beat, st, 92);
        }
        if (!cue.date && lt > 0.6) {
          // no date: the call is a heart held up by one dancer, flanked by two more (centred when there is no text either)
          const cx = lines.length || sub.length ? W - MG - 330 : W / 2, s = lines.length ? 0.86 : 1.05, pump = 1 + 0.12 * c.beat, h = hop(t, 0), air = h.air * 14 * s;
          const hy = 904 - air - 262 * s - 64 * pump * (s / 0.85);
          action(g, cx, hy, 150 * s, 130 * s, 12, st, 94, 30, 9);
          heart(g, cx, hy, 1.4 * pump * (s / 0.85), st, 92, { noLines: true });
          figure(g, { x: cx, y: 904, s, col: C.white, flip: 1, arm: 1 }, HOLD[stepOf(t, 1) % 2], { air, squash: h.land, noArcs: true });
          (cx === W / 2 ? [-2.2, -1, 1, 2.2] : [-1, 1]).forEach((k, i) => dance(g, { x: cx + k * 250 * s, y: 904, s: s * 0.78, col: [C.pink, C.org, C.red, C.blue][i], flip: -Math.sign(k), ph: 0.5, ph2: i * 2 + 1 }, t, { sub: 2, noArcs: true, hopH: 26 }));
        }
        if (cue.kicker && lt > 1.2) labelBlock(g, cue.kicker.toUpperCase(), W - MG - 20, 925, 30, 93, { align: 'right' });
        // ground dancers at the left
        if (lt > 1.4 && (cue.date || lines.length || sub.length)) [200, 470, 740].forEach((x, i) => dance(g, { x, y: 904, s: 0.5, arm: 0.9 + i * 0.12, lean: (i - 1) * 0.12, col: [C.red, C.pink, C.white][i], flip: i % 2 ? -1 : 1, ph: (i % 2) * 0.5, ph2: i }, t, { sub: 2, lw: 10, noArcs: true, hopH: 26, noMarks: true }));
      },
    },
    post(g, c) {
      const cue = c.cue, chalk = cue && cue.type === 'lyric' && MODE[cue.section] === 'chalk';
      if (!chalk) { g.save(); g.globalAlpha = 0.9; g.drawImage(WALLTEX, 0, 0); g.restore(); }
      c.M.grain(g, c.W, c.H, c.frame, 0.035);
    },
  };
})();
