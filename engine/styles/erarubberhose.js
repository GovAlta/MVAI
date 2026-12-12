/* STYLE: erarubberhose — 1930 rubber-hose cartoon on a worn monochrome film print.
 * Ported from the huashu-art-motion recipe 33_rubberhose (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf).
 * Re-implemented here (no library code loaded): RIG.smooth (Catmull-Rom closed paths), the boing() squash-and-stretch
 * about each object's own foot point, the pie-cut eye, the noodle "hose" limb, the four-finger white glove, the dancing
 * flower and the sun face with turning rays, P.gateWeave (24 fps weave), P.film (flicker, scratches that live several
 * frames, dust, hair, shifting grain, rounded gate) and the warm monochrome fade tint.
 * Look, not story: the girl and the cat of the source vignette are NOT ported.
 * Timing law of the source: every drawn thing steps on twos (12 fps, tq), only the film layer changes at 24 fps.
 * Bounce law: bnc = |sin(pi*(beatPhase + ph))| — 0 on the beat (landing, squash), 1 between beats (airborne, stretch),
 * phases staggered by quarter beats so the room dances in a ripple.
 * Medium: clean ink-and-paint cel shapes (fill + 6 px ink, round joins) over cached watercolour-washed paper backgrounds,
 * then the print: warm tint, flicker, scratches, dust, grain, gate vignette.
 * Composition rule: a proscenium on a floor line — the words take the centre of the wall like a title card, every
 * prop stands on the floor (or hill) and bounces about its own foot point in the flanks, the frame stays symmetric.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const INK = '#141210', PAPER = '#efe7d2', WHITE = '#fbf7ec', LT = '#d9d0b8', MID = '#a39a84', DK = '#5e574b', WOOD = '#bdb399', STRIPE = '#e5dcc5';
  const NIGHT = '#4a443a', NIGHTD = '#2b2722';
  const D = 'Shrikhand', S = 'Oswald';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const HERO = M.heroTest;   // emphasis comes from the content (M.hero), never from a word list
  const bare = (w) => w;
  const DUR = TL.duration || (CUES.length ? CUES[CUES.length - 1].t1 : 60);
  const FACTS = CUES.filter((c) => c.type === 'fact');
  const LYRICS = CUES.filter((c) => c.type === 'lyric');
  const MAINS = CUES.filter((c) => c.type !== 'caption');
  const MAIN0 = MAINS.length ? Math.min(...MAINS.map((c) => c.t0)) : 0, MAIN1 = MAINS.length ? Math.max(...MAINS.map((c) => c.t1)) : DUR;
  // the CTA's headline when the cue carries none: the film's title, else the last title card, else the last fact
  const lastOf = (ty, k) => { for (let i = CUES.length - 1; i >= 0; i--) if (CUES[i].type === ty && CUES[i][k]) return CUES[i][k]; return ''; };
  const CTA_FALLBACK = (TL.title || '').trim() || lastOf('title', 'text') || lastOf('fact', 'big');
  // ---------- line boil on twos: every 12 fps drawing re-inks each shape with a seeded wobble ----------
  // BD = drawing index (12 fps), BN = call counter reset per frame (call order is fixed, so this stays a pure function of t)
  let BD = 0, BN = 0;
  const hh = (a, b) => { let x = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x632be59b, 0xc2b2ae35); x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; x = Math.imul(x, 0x297a2d39); x ^= x >>> 15; return (x >>> 0) / 4294967296; };
  const jr = () => hh(BD, BN++) - 0.5;
  // iris state for this frame (centre + radius); props only show when they are fully inside it
  const IR = { x: 960, y: 540, r: 1e4 };
  let CARD = false;   // a full-width intertitle card is up: the troupe steps out so the card never covers a character
  const vis = (x, y, rad) => !CARD && (IR.r > 5000 || Math.hypot(x - IR.x, y - IR.y) + rad < IR.r);
  const BOXW = { winL: W - MG - 720, winR: 1200 - MG, room2: 1040, stage: W - 800, hills: W - MG * 2, night: W - MG - 460, call: 720 };
  // caption lift: floor props step back (up the floor) while a caption ribbon owns the bottom band
  let LIFT = 0;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  // ---------- helpers from the source library (re-implemented) ----------
  function smooth(pts, closed = true, k = 0.5) {
    const p = new Path2D(), n = pts.length;
    const P_ = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = P_(i - 1), p1 = P_(i), p2 = P_(i + 1), p3 = P_(i + 2);
      p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k / 3, p1[1] + (p2[1] - p0[1]) * k / 3, p2[0] - (p3[0] - p1[0]) * k / 3, p2[1] - (p3[1] - p1[1]) * k / 3, p2[0], p2[1]);
    }
    if (closed) p.closePath();
    return p;
  }
  const step = (t, fps) => Math.floor(t * fps + 1e-6) / fps;
  // beat phase 0..1 from the real beat grid (0 = on the beat)
  const BEATS = (M.A && M.A.beats) || [];
  const PER = BEATS.length > 1 ? (BEATS[BEATS.length - 1] - BEATS[0]) / (BEATS.length - 1) : 0.418;
  let _pk = NaN, _pv = 0;
  function phase(t) {
    if (t === _pk) return _pv;
    let v;
    if (!BEATS.length) v = (t / PER) % 1;
    else {
      const i = M.lastOf(BEATS, t);
      if (i < 0) v = ((((t - BEATS[0]) / PER) % 1) + 1) % 1;
      else if (i >= BEATS.length - 1) v = ((t - BEATS[i]) / PER) % 1;
      else v = (t - BEATS[i]) / (BEATS[i + 1] - BEATS[i]);
    }
    _pk = t; _pv = v; return v;
  }
  const bnc = (tq, ph = 0) => Math.abs(Math.sin(Math.PI * (phase(tq) + ph)));
  // squash on landing, stretch in the air, about the object's own foot point (ax, ay)
  function boing(g, ax, ay, b, amp, fn, k = 1) {
    g.save(); g.translate(ax + jr() * 2.2, ay - b * amp + jr() * 1.6); g.rotate(jr() * 0.014);
    const sq = (1 - b) * 0.09 * k, st = b * 0.05 * k;
    g.scale(1 + sq - st * 0.6, 1 - sq + st); g.translate(-ax, -ay); fn(); g.restore();
  }
  const ink = (g, w = 6, col = INK) => { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; };
  // ink and paint: fill, then a hand-inked line whose width varies per drawing, plus an offset second pass (thick/thin edge)
  const F = (g, p, col, w = 6) => {
    g.fillStyle = col; g.fill(p);
    const a = jr(), b = jr(), c2 = jr();
    ink(g, w * (1 + a * 0.4)); g.stroke(p);
    g.save(); g.translate(b * 3.2, c2 * 3.2); g.lineWidth = w * 0.55; g.stroke(p); g.restore();
  };
  const circ = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
  const ell = (x, y, rx, ry, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, TAU); return p; };
  function pieEye(g, x, y, rx, ry, look, blink, lash) {
    if (blink) { ink(g, 5); g.beginPath(); g.ellipse(x, y + ry * 0.2, rx, ry * 0.5, 0, 0.15, Math.PI - 0.15); g.stroke(); return; }
    F(g, ell(x, y, rx, ry), WHITE, Math.max(3, rx * 0.3));
    const px = x + look * rx * 0.35, py = y + ry * 0.25;
    g.save(); g.clip(ell(x, y, rx, ry)); g.fillStyle = INK; g.beginPath(); g.ellipse(px, py, rx * 0.62, ry * 0.7, 0, 0, TAU); g.fill();
    g.fillStyle = WHITE; g.beginPath(); g.moveTo(px + rx * 0.05, py - ry * 0.05); g.arc(px, py, ry, -1.45, -0.85); g.closePath(); g.fill(); g.restore();
    if (lash) { ink(g, 4); for (let k = 0; k < 3; k++) { const a = -2.5 + k * 0.45; g.beginPath(); g.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry); g.lineTo(x + Math.cos(a) * (rx + 14), y + Math.sin(a) * (ry + 14)); g.stroke(); } }
  }
  function hose(g, A, B, bend, w, col) {
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
    const C = [mx - dy / L * bend, my + dx / L * bend];
    g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = w + 10; g.beginPath(); g.moveTo(A[0], A[1]); g.quadraticCurveTo(C[0], C[1], B[0], B[1]); g.stroke();
    g.strokeStyle = col; g.lineWidth = w; g.stroke();
  }
  const GLOVE_P = smooth([[-30, -14], [-8, -24], [16, -22], [30, -12], [34, 4], [24, 20], [4, 24], [-20, 18], [-32, 4]]);
  const CUFF_P = smooth([[-30, -20], [-46, -26], [-50, 0], [-46, 26], [-30, 20], [-26, 0]]);
  function glove(g, x, y, ang, s = 1, point = false) {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
    F(g, GLOVE_P, WHITE, 5);
    if (point) { F(g, ell(48, -10, 26, 9), WHITE, 5); F(g, ell(28, 4, 11, 8, 0.2), WHITE, 5); F(g, ell(26, 14, 10, 7, 0.2), WHITE, 5); }
    else [[22, -18], [30, -6], [30, 8]].forEach(([fx, fy]) => F(g, ell(fx + 6, fy, 11, 8, 0.2), WHITE, 5));
    F(g, CUFF_P, WHITE, 5);
    ink(g, 3); [-6, 2, 10].forEach((xx) => { g.beginPath(); g.moveTo(xx - 10, xx * 0.2 - 2); g.lineTo(xx + 2, xx * 0.2 - 4); g.stroke(); });
    g.restore();
  }

  // ---------- cached layers (built once at load) ----------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  // polka-dot cloth tiles (screen aligned, like painted cels)
  const dotTile = (bgc, dot, p, r) => mk(p, p, (x) => { x.fillStyle = bgc; x.fillRect(0, 0, p, p); x.fillStyle = dot; [[p / 4, p / 4], [p * 3 / 4, p * 3 / 4]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }); });
  const TILE_MID = dotTile(MID, PAPER, 68, 7), TILE_DK = dotTile(DK, PAPER, 40, 6);
  let PAT = null;
  const pat = (g) => PAT || (PAT = { mid: g.createPattern(TILE_MID, 'repeat'), dk: g.createPattern(TILE_DK, 'repeat') });
  // watercolour wash for the backgrounds: soft blotches + darker corners (multiplied in)
  function wash(x, seed, dark = 1) {
    const r = M.rng(seed);
    x.save(); x.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 70; i++) {
      const cx = r() * W, cy = r() * H, rad = 80 + r() * 260, a = (0.04 + r() * 0.07) * dark;
      const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rad); gr.addColorStop(0, `rgba(120,104,80,${a})`); gr.addColorStop(1, 'rgba(120,104,80,0)');
      x.fillStyle = gr; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    const vg = x.createRadialGradient(960, 480, 320, 960, 520, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(60,50,35,${0.32 * dark})`);
    x.fillStyle = vg; x.fillRect(0, 0, W, H); x.restore();
  }
  // ROOM: wallpaper stripes + diamonds, dado rail, tiled floor
  const FLOOR = 780;
  const ROOM = mk(W, H, (x) => {
    x.fillStyle = PAPER; x.fillRect(0, 0, W, H);
    for (let X = 0; X < W; X += 64) { x.fillStyle = STRIPE; x.fillRect(X, 0, 30, FLOOR - 30); }
    x.fillStyle = '#d6cdb3'; for (let y = 30; y < FLOOR - 40; y += 70) for (let X = 47; X < W; X += 64) { x.beginPath(); x.moveTo(X, y - 7); x.lineTo(X + 6, y); x.lineTo(X, y + 7); x.lineTo(X - 6, y); x.fill(); }
    x.fillStyle = '#cdc3a8'; x.fillRect(0, FLOOR, W, H - FLOOR);
    ink(x, 3, '#8a816c'); for (let y = FLOOR + 50; y < H; y += 62) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    for (let k = 0; k < 48; k++) { const row = Math.floor(k / 8), y = FLOOR + row * 62, X = (k % 8) * 260 + (row % 2) * 130; x.beginPath(); x.moveTo(X, y); x.lineTo(X, y + 62); x.stroke(); }
    x.fillStyle = DK; x.fillRect(0, FLOOR - 26, W, 26); ink(x, 5); x.beginPath(); x.moveTo(0, FLOOR - 26); x.lineTo(W, FLOOR - 26); x.moveTo(0, FLOOR); x.lineTo(W, FLOOR); x.stroke();
    wash(x, 11);
  });
  // STAGE: board wall, plank floor, footlight domes; valance drawn on top separately
  const STAGEF = 860;
  const STAGE = mk(W, H, (x) => {
    x.fillStyle = '#e8dfc8'; x.fillRect(0, 0, W, H);
    ink(x, 3, '#c9bfa5'); for (let X = 20; X < W; X += 90) { x.beginPath(); x.moveTo(X, 0); x.lineTo(X, STAGEF); x.stroke(); }
    const sp = x.createRadialGradient(960, 520, 60, 960, 520, 620); sp.addColorStop(0, 'rgba(255,252,240,.85)'); sp.addColorStop(1, 'rgba(255,252,240,0)');
    x.fillStyle = sp; x.beginPath(); x.ellipse(960, 500, 640, 400, 0, 0, TAU); x.fill();
    x.fillStyle = WOOD; x.fillRect(0, STAGEF, W, H - STAGEF);
    ink(x, 3, '#8a816c'); for (let y = STAGEF + 40; y < H; y += 46) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    ink(x, 6); x.beginPath(); x.moveTo(0, STAGEF); x.lineTo(W, STAGEF); x.stroke();
    for (let X = 150; X < W; X += 180) { const p = new Path2D(); p.arc(X, H - 30, 34, Math.PI, 0); p.closePath(); x.fillStyle = WHITE; x.fill(p); ink(x, 5); x.stroke(p); }
    wash(x, 23);
  });
  const VALANCE = mk(W, 200, (x) => {
    const p = new Path2D(); p.moveTo(-10, 0); p.lineTo(W + 10, 0); p.lineTo(W + 10, 110);
    for (let X = W; X > -60; X -= 120) p.quadraticCurveTo(X - 60, 170, X - 120, 110);
    p.closePath(); x.fillStyle = DK; x.fill(p); ink(x, 6); x.stroke(p);
    x.fillStyle = PAPER; for (let X = 60; X < W; X += 120) { x.beginPath(); x.arc(X, 118, 8, 0, TAU); x.fill(); x.stroke(); }
    ink(x, 4); x.beginPath(); x.moveTo(0, 60); x.lineTo(W, 60); x.stroke();
  });
  // HILLS: sky (rays drawn live), back hill, front hill — separate layers so the sun can peek between them
  const SKY = mk(W, H, (x) => { x.fillStyle = '#f3ecda'; x.fillRect(0, 0, W, H); });
  const hillPath = (y0, amp, seed) => { const r = M.rng(seed), pts = []; for (let X = -80; X <= W + 80; X += 240) pts.push([X, y0 - amp * (0.4 + r() * 0.6)]); pts.push([W + 80, H + 20], [-80, H + 20]); return smooth(pts, true, 0.6); };
  const HILL_B = mk(W, H, (x) => { const p = hillPath(790, 60, 3); x.fillStyle = LT; x.fill(p); ink(x, 6); x.stroke(p); wash(x, 31, 0.6); });
  const HILL_F = mk(W, H, (x) => {
    const p = hillPath(900, 50, 9); x.fillStyle = WOOD; x.fill(p); ink(x, 6); x.stroke(p);
    ink(x, 3, '#8a816c'); const r = M.rng(5); for (let i = 0; i < 40; i++) { const X = r() * W, Y = 940 + r() * 120; x.beginPath(); x.moveTo(X - 10, Y); x.lineTo(X - 4, Y - 14); x.moveTo(X, Y); x.lineTo(X + 2, Y - 18); x.moveTo(X + 8, Y); x.lineTo(X + 12, Y - 12); x.stroke(); }
    x.save(); x.clip(p); wash(x, 37, 0.7); x.restore();
  });
  // NIGHT
  const NSKY = mk(W, H, (x) => { x.fillStyle = NIGHT; x.fillRect(0, 0, W, H); wash(x, 41, 1.2); });
  const NHILL = mk(W, H, (x) => { const p = hillPath(880, 70, 13); x.fillStyle = NIGHTD; x.fill(p); ink(x, 8); x.stroke(p); ink(x, 3, '#8a816c'); x.stroke(p); });
  const STARS = (() => { const r = M.rng(77), a = []; for (let i = 0; i < 26; i++) { const x = 120 + r() * 1680, y = 80 + r() * 640; if (x > 420 && x < 1840 && y > 130 && y < 720 && r() < 0.8) continue; a.push([x, y, 10 + r() * 14, r()]); } return a; })();
  // film grain: one noise plate, shifted every film frame
  const GRAIN = mk(W + 48, H + 48, (x, w, h) => {
    const id = x.createImageData(w, h), d = id.data, r = M.rng(99);
    for (let i = 0; i < d.length; i += 4) { const v = r(); if (v < 0.16) { const k = r() < 0.5 ? 20 : 250; d[i] = d[i + 1] = d[i + 2] = k; d[i + 3] = 18 + r() * 40; } }
    x.putImageData(id, 0, 0);
  });
  const GATE = mk(W, H, (x) => {
    const vg = x.createRadialGradient(960, 540, 460, 960, 540, 1180); vg.addColorStop(0, 'rgba(10,8,5,0)'); vg.addColorStop(0.75, 'rgba(10,8,5,.16)'); vg.addColorStop(1, 'rgba(10,8,5,.6)');
    x.fillStyle = vg; x.fillRect(0, 0, W, H);
    x.fillStyle = '#0c0a07'; x.beginPath(); x.rect(0, 0, W, H); x.roundRect(8, 6, W - 16, H - 12, 54); x.fill('evenodd');
  });

  // ---------- motifs ----------
  function sunFace(g, x, y, R, tq, ph, amp, dir = 1) {
    g.save(); g.translate(x, y); g.rotate(tq * 1.6 * dir);
    for (let k = 0; k < 12; k++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(-R * 0.2, -R * 1.1); g.lineTo(0, -R * (1.8 + (k % 2) * 0.27)); g.lineTo(R * 0.2, -R * 1.1); g.closePath(); g.fillStyle = WHITE; g.fill(); ink(g, 5); g.stroke(); }
    g.restore();
    boing(g, x, y + R, bnc(tq, ph), amp, () => {
      F(g, circ(x, y, R), WHITE, 6);
      pieEye(g, x - R * 0.33, y - R * 0.17, R * 0.18, R * 0.27, -0.4 * dir, 0, false); pieEye(g, x + R * 0.27, y - R * 0.17, R * 0.18, R * 0.27, -0.4 * dir, 0, false);
      ink(g, 6); g.beginPath(); g.arc(x - R * 0.03, y + R * 0.2, R * 0.43, 0.35, Math.PI - 0.35); g.stroke();
      g.fillStyle = MID; g.beginPath(); g.arc(x - R * 0.6, y + R * 0.23, R * 0.15, 0, TAU); g.arc(x + R * 0.53, y + R * 0.23, R * 0.15, 0, TAU); g.fill();
    });
  }
  const POT = smooth([[-24, 0], [-38, -40], [-30, -70], [30, -70], [38, -40], [24, 0]]);
  function flower(g, x, gy, s, tq, ph, amp, look = 0.3) {
    if (!vis(x, gy - 140 * s, 150 * s)) return;
    g.save(); g.translate(x, gy); g.scale(s, s);
    boing(g, 0, 0, bnc(tq, ph), amp / s, () => {
      F(g, POT, DK, 5);
      g.fillStyle = PAPER; [[-14, -40], [10, -26], [6, -54]].forEach(([a, b]) => { g.beginPath(); g.arc(a, b, 4.5, 0, TAU); g.fill(); });
      const sway = Math.sin(Math.PI * (phase(tq) + ph)) * 0.35, top = [Math.sin(sway) * 120, -70 - Math.cos(sway) * 120];
      ink(g, 12); g.beginPath(); g.moveTo(0, -68); g.quadraticCurveTo(-sway * 30, -128, top[0], top[1]); g.stroke(); g.strokeStyle = MID; g.lineWidth = 6; g.stroke();
      const leaf = (sg) => { g.save(); g.translate(-sway * 20, -116); g.rotate(sg * (0.9 + sway * 1.4 * sg)); F(g, ell(28 * sg, 0, 30, 11), MID, 4.5); g.restore(); };
      leaf(1); leaf(-1);
      g.save(); g.translate(top[0], top[1]); g.rotate(sway);
      for (let k = 0; k < 8; k++) { g.save(); g.rotate(k / 8 * TAU + tq * 2); F(g, ell(0, -36, 15, 24), WHITE, 4.5); g.restore(); }
      F(g, circ(0, 0, 28), LT, 5); pieEye(g, -9, -5, 6, 9, look, 0, false); pieEye(g, 9, -5, 6, 9, look, 0, false);
      ink(g, 4); g.beginPath(); g.arc(0, 6, 11, 0.3, Math.PI - 0.3); g.stroke(); g.restore();
    }, 1.2);
    g.restore();
  }
  // ---------- the recurring hose-limbed player (generic period type, no named studio character) ----------
  // black bean body, cel-white face mask with pie-cut eyes, boater hat, shorts with two buttons,
  // elbowless noodle arms and legs, four-finger gloves, big round shoes. Bounces on the beat about its feet.
  const BEAT_I = (tq) => Math.max(0, M.lastOf(BEATS, tq));
  function limb(g, A, B, bend, w) {
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
    bend += jr() * 7;
    g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = w * (1 + jr() * 0.25); g.beginPath(); g.moveTo(A[0], A[1]);
    g.quadraticCurveTo(mx - dy / L * bend, my + dx / L * bend, B[0], B[1]); g.stroke();
  }
  const SHOE = smooth([[-30, -4], [-26, -24], [4, -30], [40, -26], [58, -10], [52, 6], [10, 10], [-24, 8]]);
  const TORSO = smooth([[-34, 0], [-46, -50], [-40, -100], [-20, -122], [20, -122], [40, -100], [46, -50], [34, 0]]);
  const SHORTS = smooth([[-42, -36], [42, -36], [50, 6], [24, 20], [0, 8], [-24, 20], [-50, 6]]);
  const MASK = smooth([[-50, -6], [-34, -40], [-10, -30], [0, -46], [10, -30], [34, -40], [50, -6], [38, 30], [0, 44], [-38, 30]]);
  function player(g, x, fy, s, tq, ph, mode, face = 1) {
    if (!vis(x, fy - 230 * s, 260 * s)) return;
    const b = bnc(tq, ph), bi = BEAT_I(tq), alt = (bi & 1) ? 1 : -1;
    const p = phase(tq) + ph, sw = Math.sin(Math.PI * p);
    g.save(); g.translate(x + jr() * 2.4, fy); g.rotate(jr() * 0.01); g.scale(s * face, s);
    const jump = mode === 'jump', lift = jump ? b * 70 : b * 26;
    const hipY = -150 - lift;
    // feet: in 'step' one foot kicks up on alternate beats; in 'jump' both leave the floor
    const fL = [-46 - (mode === 'step' && alt < 0 ? 18 : 0), jump ? -b * 60 : (alt < 0 ? -b * 46 : 0)];
    const fR = [46 + (mode === 'step' && alt > 0 ? 18 : 0), jump ? -b * 60 : (alt > 0 ? -b * 46 : 0)];
    const bow = 16 + (1 - b) * 26; // knees bow out when squashed: elbowless hose
    limb(g, [-18, hipY], [fL[0], fL[1] - 14], -bow, 17); limb(g, [18, hipY], [fR[0], fR[1] - 14], bow, 17);
    [[fL, -1], [fR, 1]].forEach(([f, sg]) => { g.save(); g.translate(f[0], f[1]); g.scale(sg, 1); g.rotate(-0.12 * (f[1] < -4 ? 1 : 0)); F(g, SHOE, INK, 4); g.fillStyle = WHITE; g.beginPath(); g.ellipse(26, -18, 10, 5, -0.2, 0, TAU); g.fill(); g.restore(); });
    // upper body squashes / stretches about the hip
    const sq = (1 - b) * 0.08, st = b * 0.05;
    g.save(); g.translate(0, hipY); g.scale(1 + sq - st * 0.6, 1 - sq + st); g.rotate(sw * 0.06 * alt);
    const neck = -118, sh = neck + 26;
    // arms: wave = one glove high waving, swing = both swing, jump = both up in a V on the landing
    let aL, aR, bL, bR;
    if (jump) { const up = 1 - b; aL = [-150 - up * 20, sh - 120 - up * 70]; aR = [150 + up * 20, sh - 120 - up * 70]; bL = 30 * sw; bR = -30 * sw; }
    else if (mode === 'wave') { aL = [-100 + sw * 20, sh + 90]; aR = [120 + sw * 40, sh - 150]; bL = -30; bR = 50 * Math.sin(Math.PI * p * 2); }
    else if (mode === 'sway') { aL = [-110, sh + 70 - sw * 20]; aR = [110, sh + 70 - (1 - sw) * 20]; bL = -40; bR = 40; }
    else { aL = [-120 - sw * 30 * alt, sh + 60 - b * 40]; aR = [120 - sw * 30 * alt, sh + 60 - (1 - b) * 40]; bL = -40 * alt; bR = 40 * alt; }
    limb(g, [-30, sh], aL, bL, 15);
    F(g, SHORTS, DK, 5); g.fillStyle = WHITE; [[-18, -16], [18, -16]].forEach(([a, c]) => { g.beginPath(); g.ellipse(a, c, 8, 10, 0, 0, TAU); g.fill(); ink(g, 3); g.stroke(); });
    g.save(); g.translate(0, -30); g.fillStyle = INK; g.fill(TORSO); g.restore();
    // head
    const hy = neck - 70, look = 0.4 * face;
    g.save(); g.translate(0, hy); g.rotate(sw * 0.1 * alt);
    g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 70, 0, TAU); g.fill();
    g.save(); g.translate(0, 14); F(g, MASK, WHITE, 4); g.restore();
    pieEye(g, -17, -14, 12, 22, 0.5, 0, false); pieEye(g, 17, -14, 12, 22, 0.5, 0, false);
    g.fillStyle = INK; g.beginPath(); g.ellipse(4, 18, 14, 10, 0, 0, TAU); g.fill();
    ink(g, 5); g.beginPath(); g.arc(2, 22, 30, 0.35, Math.PI - 0.35); g.stroke();
    g.fillStyle = DK; g.beginPath(); g.arc(2, 22, 30, 0.75, Math.PI - 0.75); g.closePath(); g.fill();
    // boater hat, tips on the off-beat
    g.save(); g.translate(0, -58); g.rotate(-0.18 + (1 - b) * 0.08);
    F(g, ell(0, 0, 74, 13), LT, 5); F(g, smooth([[-44, -2], [-42, -40], [42, -40], [44, -2]], true, 0.2), LT, 5); g.fillStyle = DK; g.fillRect(-43, -18, 86, 13); ink(g, 4); g.strokeRect(-43, -18, 86, 13);
    g.restore(); g.restore();
    limb(g, [30, sh], aR, bR, 15);
    void look;
    glove(g, aL[0], aL[1], Math.atan2(aL[1] - sh, aL[0] + 30), 0.95);
    glove(g, aR[0], aR[1], Math.atan2(aR[1] - sh, aR[0] - 30) + (mode === 'wave' ? sw * 0.5 : 0), 0.95);
    g.restore();
    g.restore();
  }
  // the dancing gramophone: horn breathes on the beat, disc turns, the whole box hops
  const HORN = smooth([[0, 0], [30, -60], [70, -120], [140, -180], [190, -150], [150, -90], [80, -40], [20, 10]]);
  function gramophone(g, x, fy, s, tq, ph, face = 1) {
    if (!vis(x + face * 60 * s, fy - 180 * s, 220 * s)) return;
    g.save(); g.translate(x, fy); g.scale(s * face, s);
    boing(g, 0, 0, bnc(tq, ph), 18 / s, () => {
      // little hose legs
      limb(g, [-40, -60], [-50, -6], -12, 12); limb(g, [40, -60], [50, -6], 12, 12);
      [[-50, -1], [50, 1]].forEach(([fx, sg]) => { g.save(); g.translate(fx, 0); g.scale(sg * 0.7, 0.7); F(g, SHOE, INK, 4); g.restore(); });
      F(g, smooth([[-80, -60], [-84, -150], [84, -150], [80, -60]], true, 0.12), DK, 6);
      ink(g, 3, LT); g.strokeRect(-62, -138, 124, 64);
      F(g, ell(0, -154, 86, 16), INK, 4); g.save(); g.translate(0, -160); g.rotate(tq * 4); ink(g, 3, MID); g.beginPath(); g.ellipse(0, 0, 50, 8, 0, 0.2, 2.6); g.stroke(); g.restore();
      const br = 1 + (1 - bnc(tq, ph)) * 0.1;
      g.save(); g.translate(20, -164); g.scale(br, br); F(g, HORN, WHITE, 6);
      g.save(); g.translate(165, -165); g.rotate(-0.55); F(g, ell(0, 0, 48, 22), LT, 5); g.fillStyle = INK; g.beginPath(); g.ellipse(0, 0, 30, 12, 0, 0, TAU); g.fill(); g.restore();
      ink(g, 3); g.beginPath(); g.moveTo(28, -40); g.quadraticCurveTo(80, -100, 140, -150); g.stroke(); g.restore();
      ink(g, 7); g.beginPath(); g.moveTo(-60, -166); g.quadraticCurveTo(-30, -200, 6, -170); g.stroke();
    }, 1.2);
    g.restore();
  }
  // the alarm clock: bells shiver on the beat, face with pie-cut eyes, hands as eyebrows
  function clock(g, x, fy, s, tq, ph, face = 1) {
    if (!vis(x, fy - 150 * s, 170 * s)) return;
    g.save(); g.translate(x, fy); g.scale(s * face, s);
    const b = bnc(tq, ph), ring = (1 - b) * 0.18 * ((BEAT_I(tq) & 1) ? 1 : -1);
    boing(g, 0, 0, b, 30 / s, () => {
      limb(g, [-30, -60], [-46, -8], -14, 12); limb(g, [30, -60], [46, -8], 14, 12);
      [[-46, -1], [46, 1]].forEach(([fx, sg]) => { g.save(); g.translate(fx, 0); g.scale(sg * 0.7, 0.7); F(g, SHOE, INK, 4); g.restore(); });
      g.save(); g.translate(0, -150); g.rotate(ring);
      [-1, 1].forEach((sg) => { F(g, ell(sg * 56, -92, 34, 22, sg * 0.5), LT, 5); });
      ink(g, 7); g.beginPath(); g.moveTo(-10, -100); g.lineTo(10, -100); g.moveTo(0, -100); g.lineTo(0, -116); g.stroke();
      F(g, circ(0, 0, 96), DK, 7); F(g, circ(0, 0, 76), WHITE, 5);
      ink(g, 4); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 64, Math.sin(a) * 64); g.lineTo(Math.cos(a) * 72, Math.sin(a) * 72); g.stroke(); }
      pieEye(g, -20, -6, 13, 20, 0.4, 0, false); pieEye(g, 20, -6, 13, 20, 0.4, 0, false);
      ink(g, 6); g.beginPath(); g.moveTo(-36, -40); g.lineTo(-6, -32); g.moveTo(36, -40); g.lineTo(6, -32); g.stroke();
      ink(g, 5); g.beginPath(); g.arc(0, 24, 22, 0.3, Math.PI - 0.3); g.stroke();
      g.restore();
    }, 1.1);
    g.restore();
  }
  function cloud(g, x, y, s, tq, ph) {
    boing(g, x, y + 30 * s, bnc(tq, ph), 10, () => {
      const p = smooth([[-60, 30], [-70, 6], [-40, -18], [-6, -30], [30, -22], [62, -4], [66, 26]].map(([a, b]) => [x + a * s, y + b * s]));
      F(g, p, WHITE, 5);
    });
  }
  function note(g, x, y, s, ang, dbl) {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s); g.fillStyle = INK; ink(g, 7);
    g.beginPath(); g.ellipse(0, 0, 22, 15, -0.4, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(18, -6); g.lineTo(18, -110); g.stroke();
    if (dbl) { g.beginPath(); g.ellipse(70, -14, 22, 15, -0.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(88, -20); g.lineTo(88, -124); g.stroke(); g.lineWidth = 16; g.beginPath(); g.moveTo(18, -104); g.lineTo(88, -118); g.stroke(); }
    else { g.lineWidth = 8; g.beginPath(); g.moveTo(18, -110); g.bezierCurveTo(46, -90, 52, -70, 40, -46); g.stroke(); }
    g.restore();
  }
  // window with sky, sun face, clouds, a bouncing tree and swinging polka-dot curtains (source coords, shifted by dx)
  function windowSky(g, dx, tq) {
    g.save(); g.translate(dx, 0);
    g.save(); g.beginPath(); g.rect(360, 130, 440, 420); g.clip();
    g.fillStyle = '#f6f0e0'; g.fillRect(360, 130, 440, 420);
    g.fillStyle = LT; g.beginPath(); g.moveTo(360, 480); g.quadraticCurveTo(470, 410, 580, 470); g.quadraticCurveTo(690, 420, 800, 470); g.lineTo(800, 550); g.lineTo(360, 550); g.fill(); ink(g, 4); g.stroke();
    boing(g, 450, 500, bnc(tq, 0.25), 14, () => { F(g, smooth([[442, 500], [446, 440], [458, 440], [462, 500]]), DK, 4); F(g, smooth([[400, 440], [420, 380], [452, 360], [490, 380], [505, 430], [470, 455], [430, 455]]), MID, 5); });
    sunFace(g, 690, 240, 56, tq, 0, 8);
    const drift = (tq * 26) % 520;
    [[300 + drift, 418, 0.1], [40 + drift, 392, 0.6]].forEach(([x, y, ph]) => cloud(g, x, y, 0.9, tq, ph));
    g.restore();
    ink(g, 6); g.fillStyle = '#f4eedc';
    [[350, 120, 460, 18], [350, 542, 460, 18], [350, 120, 18, 440], [792, 120, 18, 440], [571, 120, 18, 440], [350, 328, 460, 16]].forEach((r) => { g.fillRect(r[0], r[1], r[2], r[3]); g.strokeRect(r[0], r[1], r[2], r[3]); });
    g.fillRect(320, 556, 520, 26); g.strokeRect(320, 556, 520, 26);
    const P = pat(g);
    [[330, 1], [830, -1]].forEach(([x, sg], k) => {
      const sw = (bnc(tq, 0.5 + k * 0.5) - 0.5) * 18 * sg;
      const p = smooth([[x, 96], [x + sg * 70, 96], [x + sg * 54, 260], [x + sg * 26, 330], [x + sg * 70 + sw, 520], [x + sg * 30 + sw, 600], [x - sg * 4, 600]]);
      g.fillStyle = P.mid; g.fill(p); ink(g, 5); g.stroke(p); g.fillStyle = INK; g.fillRect(x + sg * 10 - 10, 318, 50, 14);
    });
    ink(g, 8); g.beginPath(); g.moveTo(300, 96); g.lineTo(860, 96); g.stroke();
    g.restore();
  }
  function curtains(g, tq, close = 0) {
    const P = pat(g);
    [1, -1].forEach((sg, k) => {
      const cl = M.ease.inOutCubic(clamp(close)), sw = (bnc(tq, 0.5 + k * 0.5) - 0.5) * 26 * (1 - cl);
      const X = (v) => (sg > 0 ? v : W - v), mix = (v) => v + (964 - v) * cl, sf = clamp(cl * 3);
      // the bulge flattens first (hem straight by a third of the way), then the straight hem travels to the centre
      const inner = [[370, 40], [330, 260], [250, 520], [330 + sw, 760], [300 + sw, 900]].map(([a, b]) => [X(mix(370 + (a - 370) * (1 - sf))), b]);
      const p = smooth([[X(-40), 40], ...inner, [X(-40), 920]], true, 0.5 * (1 - cl));
      g.fillStyle = P.mid; g.fill(p);
      g.save(); g.clip(p); ink(g, 4, DK); for (let i = 1; i < 4; i++) { const fx = X(i * 80 + (i * 241 - i * 80) * cl); g.beginPath(); g.moveTo(fx, 60); g.quadraticCurveTo(X(i * 60 + (i * 241 - i * 60) * cl), 520, X(i * 80 + 20 + (i * 241 - i * 80 - 20) * cl + sw * 0.5), 900); g.stroke(); } g.restore();
      ink(g, 6 * (1 + jr() * 0.3)); g.stroke(p);
      if (sf < 1) { g.fillStyle = INK; g.save(); g.translate(X(250), 520); g.rotate(-0.3 * sg); g.fillRect(-36, -10, 72, 20); g.restore(); }
      else { g.fillStyle = DK; g.fillRect(sg > 0 ? X(mix(370)) - 22 : X(mix(370)), 40, 22, 880); ink(g, 4); g.beginPath(); g.moveTo(X(mix(370)) - sg * 22, 40); g.lineTo(X(mix(370)) - sg * 22, 920); g.stroke(); }
    });
    g.drawImage(VALANCE, 0, 0);
  }
  function starsMoon(g, tq) {
    for (let i = 0; i < STARS.length; i++) {
      const [x, y, r, ph] = STARS[i], k = 0.55 + 0.45 * bnc(tq, ph);
      g.save(); g.translate(x, y); g.scale(k, k);
      const p = new Path2D(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, rr = j % 2 ? r * 0.3 : r; j ? p.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : p.moveTo(rr, 0); } p.closePath();
      g.fillStyle = WHITE; g.fill(p); g.restore();
    }
    const mx = 250, my = 260;
    boing(g, mx, my + 120, bnc(tq, 0.1), 10, () => {
      F(g, circ(mx, my, 120), LT, 6);
      g.fillStyle = MID; [[-50, -50, 18], [44, 52, 14], [-20, 70, 10]].forEach(([a, b, r]) => { g.beginPath(); g.arc(mx + a, my + b, r, 0, TAU); g.fill(); });
      pieEye(g, mx - 2, my - 22, 16, 24, 0.8, 0, false); pieEye(g, mx + 44, my - 24, 16, 24, 0.8, 0, false);
      ink(g, 6); g.beginPath(); g.arc(mx + 20, my + 22, 40, 0.4, Math.PI - 0.6); g.stroke();
    });
  }
  function rays(g, cx, cy, tq, dir, n = 24, a = '#f3ecda', b = '#e1d6ba', hard = false) {
    g.fillStyle = a; g.fillRect(0, 0, W, H);
    // hard (chorus/outro): the wheel jumps one wedge on every downbeat — a state change on the bar
    const rot = tq * 0.3 * dir + (hard ? (M.lastOf(M.A.downbeats || [], tq) & 1) * (TAU / n) : 0);
    g.fillStyle = b; g.beginPath();
    for (let i = 0; i < n; i += 2) { const a0 = rot + i / n * TAU, a1 = rot + (i + 1) / n * TAU; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a0) * 2600, cy + Math.sin(a0) * 2600); g.lineTo(cx + Math.cos(a1) * 2600, cy + Math.sin(a1) * 2600); g.closePath(); }
    g.fill();
  }

  // ---------- type ----------
  const LAYC = {};
  function lay(g, key, words, maxW, maxH, sizes) {
    if (LAYC[key]) return LAYC[key];
    let best;
    for (const s of sizes) {
      const L = M.layoutWords(g, words, { size: s, family: D, maxW, lineH: 1.3, align: 'center', spaceMul: 1.6 });
      best = { L, s, h: (L.rows - 1) * s * 1.3 + s * 0.8 };
      if (best.h <= maxH && L.rows <= 3) break;
    }
    return (LAYC[key] = best);
  }
  // per-word drop-in on twos: falls stretched, lands squashed, one rebound, settles (5 drawings at 12 fps)
  const DROP = [[-46, 0.88, 1.16], [-10, 0.93, 1.08], [0, 1.14, 0.86], [-10, 0.96, 1.05], [0, 1.03, 0.98]];
  function word(g, str, x, y, size, o) {
    if (o.hero && o.plate) {   // on a white intertitle plate the cream hero would vanish: ink letters on a raised MID shadow
      M.text(g, str, x + size * 0.05, y + size * 0.07, { size, family: D, color: MID });
      M.text(g, str, x, y, { size, family: D, color: INK, stroke: WHITE, lineWidth: Math.max(6, size * 0.06) });
      M.text(g, str, x, y, { size, family: D, color: INK });
    } else if (o.hero) {
      M.text(g, str, x + size * 0.05, y + size * 0.07, { size, family: D, color: INK });
      M.text(g, str, x, y, { size, family: D, color: WHITE, stroke: INK, lineWidth: Math.max(8, size * 0.09) });
      M.text(g, str, x, y, { size, family: D, color: WHITE });
    } else M.text(g, str, x, y, { size, family: D, color: o.color });
  }
  // words spring up out of their own baseline slot (never leave it): squashed bud, stretch, squash, rebound, settle
  const WDROP = [[0, 0.86, 0.62], [0, 0.95, 1.12], [0, 1.04, 0.93], [0, 0.99, 1.03], [0, 1, 1]];
  function drawLine(g, T, cx, y0, t, o = {}) {
    const ex = o.exit != null ? clamp((t - o.exit) / 0.12) : 0;
    for (const w of T.L) {
      const x = cx + w.x, y = y0 + w.y;
      const hero = !o.plain && HERO.test(bare(w.w));
      const lt = t - ((w.s ?? -99) - 0.08);
      if (lt < 0) { if (lt > -0.45) { g.save(); g.globalAlpha = o.ghostA ?? 0.13; M.text(g, w.w, x, y, { size: T.s, family: D, color: o.ghost || INK }); g.restore(); } continue; }
      const f = Math.floor(lt * 12 + 1e-6);
      let [dy, sx, sy] = f < WDROP.length ? WDROP[f] : [0, 1, 1]; dy *= T.s;
      let a = 1;
      if (ex > 0) { const q = Math.floor(ex * 3) / 3; dy -= q * q * 420; sx *= 1 - 0.3 * q; sy *= 1 + 0.5 * q; a = 1 - q; }
      if (a <= 0) continue;
      g.save(); g.globalAlpha = a; g.translate(x + w.width / 2, y + dy); g.scale(sx, sy);
      word(g, w.w, -w.width / 2, 0, T.s, { hero: hero && !o.noHero, plate: !!o.plate, color: hero && o.heroColor ? o.heroColor : (o.color || INK) });
      g.restore();
    }
  }
  // a title row that drops in on twos as a whole
  function dropRow(g, str, x, y, size, lt, o = {}) {
    if (lt < 0) return;
    const f = Math.floor(lt * 12 + 1e-6);
    const [dy, sx, sy] = f < DROP.length ? DROP[f] : [0, 1, 1];
    g.save(); g.translate(x, y + dy * 1.6); g.scale(sx, sy);
    if (o.hero) word(g, str, -M.measure(g, str, { size, family: D }) / 2, 0, size, { hero: true });
    else M.text(g, str, 0, 0, { size, family: D, color: o.color || INK, align: 'center' });
    g.restore();
  }
  // split a display string into 1-3 balanced rows so each fits maxW at >= min size
  function dispRows(g, str, maxW, min, max) {
    const ws = str.split(/\s+/).filter(Boolean);
    for (let n = 1; n <= 3; n++) {
      if (n > ws.length) break;
      // greedy balanced: target width = total / n
      const tot = M.measure(g, str, { size: 100, family: D }), rows = []; let cur = [];
      ws.forEach((w) => { cur.push(w); if (rows.length < n - 1 && M.measure(g, cur.join(' '), { size: 100, family: D }) >= tot / n * 0.92) { rows.push(cur.join(' ')); cur = []; } });
      if (cur.length) rows.push(cur.join(' '));
      const size = Math.min(max, ...rows.map((r) => M.fit(g, r, maxW, { family: D }, 10, max)));
      if (size >= min || n === 3 || n === ws.length) return { rows, size: Math.max(size, Math.min(min, size)) };
    }
    return { rows: [str], size: min };
  }
  function sansW(g, str, size) { return M.measure(g, str, { size, family: S, weight: 600, tracking: 0.12 }); }
  // the ink ribbon: kickers, the caption, the CTA date (white caps on ink, folded tails), unrolls from its centre on twos
  function ribbon(g, cx, cy, str, size, p = 1, o = {}) {
    if (p <= 0 || !str) return 0;
    str = str.toUpperCase();
    const tw = sansW(g, str, size), w = tw + size * 1.6, h = size * 1.75;
    const x0 = o.left != null ? o.left : cx - w / 2, pq = Math.floor(clamp(p) * 6) / 6 || 0.17;
    g.save();
    const vis = w * pq; g.beginPath(); g.rect(o.left != null ? x0 - 60 : cx - vis / 2 - 60, cy - h, vis + 120, h * 2.2); g.clip();
    const tail = (sx, sg) => { const p2 = new Path2D(); const a = sx, b = sx - sg * 56; p2.moveTo(a, cy - h / 2 + 12); p2.lineTo(b, cy - h / 2 + 12); p2.lineTo(b + sg * 18, cy + 10); p2.lineTo(b, cy + h / 2 + 12); p2.lineTo(a, cy + h / 2 + 12); p2.closePath(); F(g, p2, DK, 4); };
    tail(x0 + 10, 1); tail(x0 + w - 10, -1);
    const band = new Path2D(); band.moveTo(x0, cy - h / 2); band.quadraticCurveTo(x0 + w / 2, cy - h / 2 - 8, x0 + w, cy - h / 2); band.lineTo(x0 + w, cy + h / 2); band.quadraticCurveTo(x0 + w / 2, cy + h / 2 - 8, x0, cy + h / 2); band.closePath();
    g.fillStyle = INK; g.fill(band); ink(g, 3, DK); g.stroke(band);
    M.text(g, str, x0 + size * 0.8, cy + size * 0.36, { size, family: S, weight: 600, tracking: 0.12, color: WHITE });
    g.restore();
    return w;
  }
  // balanced wrap: fewest lines, then the most even break; never breaks before a token that starts with a digit (dates, amounts)
  function balWrap(g, str, maxW, fo) {
    const ws = str.split(/\s+/).filter(Boolean), mw = (a) => M.measure(g, a, fo);
    if (mw(str) <= maxW || ws.length < 2) return [str];
    let best = null;
    for (let i = 1; i < ws.length; i++) {
      const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' ');
      if (/^\d/.test(ws[i])) continue;
      const m = Math.max(mw(a), mw(b)); if (m > maxW) continue;
      if (!best || m < best.m) best = { m, l: [a, b] };
    }
    return best ? best.l : M.wrap(g, str, maxW, fo);
  }
  function sansLines(g, str, cx, y, size, maxW, color, a = 1) {
    if (a <= 0 || !str) return y;
    const lines = balWrap(g, str, maxW, { size, family: S, weight: 500, tracking: 0.04 });
    g.save(); g.globalAlpha = a;
    lines.forEach((l, i) => M.text(g, l, cx, y + i * size * 1.3, { size, family: S, weight: 500, tracking: 0.04, color, align: 'center' }));
    g.restore();
    return y + lines.length * size * 1.3;
  }

  // opening cartouche: the title and sub must sit inside the oval's inner ring. The tuned layout is kept when it fits;
  // otherwise the block is restacked (smaller title, rewrapped rows, then a taller oval) until every row clears the ring.
  const TFC = new Map();
  function titleFit(g, cue) {
    if (TFC.has(cue)) return TFC.get(cue);
    const text = cue.text || '', subS = cue.sub ? cue.sub.toUpperCase() : '';
    const asc = (str, f) => { g.save(); g.font = f; const m = g.measureText(str); g.restore(); return [m.actualBoundingBoxAscent || 0, m.actualBoundingBoxDescent || 0]; };
    const fits = (ry, rows, size, ys, sub, ss, sy) => {
      const rx = 690 - 26, ryi = ry - 28 - 18;
      const inE = (x, y) => ((x - 960) / rx) ** 2 + ((y - 500) / ryi) ** 2 <= 1;
      const box = (str, y, w, f) => { const [a, d] = asc(str, f); return inE(960 - w / 2, y - a) && inE(960 + w / 2, y - a) && inE(960 - w / 2, y + d) && inE(960 + w / 2, y + d); };
      for (let i = 0; i < rows.length; i++) if (!box(rows[i], ys[i], M.measure(g, rows[i], { size, family: D }), `400 ${size}px "${D}"`)) return false;
      for (let j = 0; j < sub.length; j++) if (!box(sub[j], sy[j], M.measure(g, sub[j], { size: ss, family: S, weight: 500, tracking: 0.04 }), `500 ${ss}px "${S}"`)) return false;
      return true;
    };
    const DR = dispRows(g, text, 1180, 110, 210);
    const sub0 = subS ? balWrap(g, subS, 1000, { size: 46, family: S, weight: 500, tracking: 0.04 }) : [];
    const ys0 = DR.rows.map((r, i) => 500 + DR.size * 0.34 + (i - (DR.rows.length - 1) / 2) * DR.size * 1.08);
    let R = { ry: 290, rows: DR.rows, size: DR.size, ys: ys0, sub: sub0, ss: 46, sy: sub0.map((l, j) => 672 + j * 46 * 1.3) };
    if (!fits(R.ry, R.rows, R.size, R.ys, R.sub, R.ss, R.sy)) {
      let done = null;
      for (const ry of [290, 315, 340]) {
        for (let size = Math.min(DR.size, 150); size >= 60 && !done; size = Math.round(size * 0.93)) {
          for (const ss of [46, 40, 36]) {
            const rows = M.measure(g, DR.rows.reduce((a, b) => (a.length > b.length ? a : b), ''), { size, family: D }) <= 1240 ? DR.rows : M.wrap(g, text, 1240, { size, family: D });
            const sub = subS ? balWrap(g, subS, 1060, { size: ss, family: S, weight: 500, tracking: 0.04 }) : [];
            const tH = (rows.length - 1) * size * 1.08 + size * 0.72, gap = sub.length ? Math.max(30, size * 0.32) : 0, sH = sub.length ? (sub.length - 1) * ss * 1.3 + ss * 0.74 : 0;
            const top = 500 - (tH + gap + sH) / 2;
            const ys = rows.map((r, i) => top + size * 0.72 + i * size * 1.08), sy = sub.map((l, j) => top + tH + gap + ss * 0.74 + j * ss * 1.3);
            if (fits(ry, rows, size, ys, sub, ss, sy)) { done = { ry, rows, size, ys, sub, ss, sy }; break; }
          }
        }
        if (done) break;
      }
      if (done) R = done;
    }
    TFC.set(cue, R);
    return R;
  }

  // ---------- settings (each returns the text box it leaves free) ----------
  const SET = {
    winL(g, tq) { g.drawImage(ROOM, 0, 0); windowSky(g, -200, tq); player(g, 380, 985 - LIFT, 0.95, tq, 0, 'wave', 1); return { x0: 720, x1: W - MG, y0: 130, y1: 700 }; },
    winR(g, tq) { g.drawImage(ROOM, 0, 0); windowSky(g, 960, tq); player(g, 1540, 985 - LIFT, 0.95, tq, 0.5, 'step', -1); clock(g, 250, 985 - LIFT, 0.8, tq, 0.25); return { x0: MG, x1: 1200, y0: 130, y1: 700 }; },
    room2(g, tq) {
      g.drawImage(ROOM, 0, 0);
      player(g, 330, 990 - LIFT, 0.95, tq, 0, 'step', 1); gramophone(g, 1530, 990 - LIFT, 1.0, tq, 0.5, 1);
      // notes leave the horn mouth and rise in the right flank, outside the lyric block (x1 = 1480)
      notesRise(g, tq, [1712], 300, 700 - LIFT);
      return { x0: 440, x1: 1480, y0: 120, y1: 690 };
    },
    stage(g, tq, o = {}) {
      g.drawImage(STAGE, 0, 0);
      if (o.flowers) { flower(g, 560, STAGEF + 6, 0.9, tq, 0.25, 20, 0.6); flower(g, 1360, STAGEF + 6, 0.9, tq, 0.75, 20, -0.6); }
      curtains(g, tq, o.close || 0);   // drawn first: the troupe always stands in front of the curtain
      if (o.char) { player(g, 960, 1010, 0.88, tq, 0, 'step', 1); gramophone(g, 560, STAGEF + 30, 0.8, tq, 0.5, 1); clock(g, 1380, STAGEF + 30, 0.7, tq, 0.25, -1); }
      return { x0: 400, x1: W - 400, y0: 175, y1: o.char ? 560 : 680 };
    },
    hills(g, tq, o = {}) {
      const dir = o.dir || 1;
      rays(g, 960, 900, tq, dir, 24, '#f3ecda', o.hard ? '#dcd0b0' : '#e1d6ba', !!o.hard);
      g.drawImage(HILL_B, 0, 0);
      if (o.cta) sunFace(g, 960, 905, 72, tq, 0, 8, dir); else sunFace(g, 960, 860, 100, tq, 0, o.hard ? 16 : 10, dir);
      g.drawImage(HILL_F, 0, 0);
      const xs = o.b ? [240, 500, 1420, 1680] : [240, 560, 1360, 1680];
      const pi = o.b ? 2 : 1;
      xs.forEach((x, i) => { if (i === pi && !o.cta) player(g, x, 1045, 0.8, tq, i * 0.25 * dir, o.hard ? 'jump' : 'wave', x < 960 ? 1 : -1); else if (o.b && i === 0) clock(g, x, 1020, 0.75, tq, 0); else flower(g, x, 1010 - (i % 2) * 20, 1.1, tq, i * 0.25 * dir, o.hard ? 34 : 24, x < 960 ? 0.7 : -0.7); });
      if (o.b) notesRise(g, tq, [690, 1230], 760, 840);
      return { x0: MG, x1: W - MG, y0: 105, y1: o.cta ? 640 : 605 };
    },
    night(g, tq) {
      g.drawImage(NSKY, 0, 0); starsMoon(g, tq); g.drawImage(NHILL, 0, 0);
      player(g, 1640, 1010 - LIFT, 0.8, tq, 0.5, 'sway', -1);
      return { x0: 460, x1: W - MG, y0: 140, y1: 640, night: true };
    },
    call(g, tq, t) {
      g.fillStyle = INK; g.fillRect(0, 0, W, H);
      const r = 490 + 12 * (1 - bnc(tq));
      g.fillStyle = PAPER; g.beginPath(); g.arc(960, 500, r, 0, TAU); g.fill();
      g.save(); g.beginPath(); g.arc(960, 500, r, 0, TAU); g.clip(); g.drawImage(ROOM, 0, 0); player(g, 960, 1000, 0.62, tq, 0, 'wave', 1); g.restore();
      const wave = Math.sin(Math.PI * phase(tq)) * 0.5;
      hose(g, [W + 40, 1040], [1500, 820], -60, 16, WHITE); glove(g, 1490, 800, -2.2 + wave, 1.5);
      hose(g, [-40, 1040], [420, 820], 60, 16, WHITE); glove(g, 430, 800, -0.9 - wave, 1.5);
      return { x0: 600, x1: 1320, y0: 200, y1: 690 };
    },
  };
  function notesRise(g, tq, xs, top, yB = 740) {
    const bi = Math.floor(tq / PER);
    xs.forEach((x0, j) => {
      for (let k = 0; k < 3; k++) {
        const q = ((tq / PER / 3) + k / 3 + j * 0.17) % 1;
        const x = x0 + Math.sin(q * 6 + j) * 26 - 30, y = yB - q * (yB - top);
        note(g, x, y, 0.55 + 0.1 * k, Math.sin(q * 5 + bi) * 0.25, (k + j) % 2 === 0);
      }
    });
  }
  function settingFor(cue, li) {
    const sec = cue.section || 'verse', pair = Math.floor(li / 2), mir = cue.t0 > DUR / 2;
    if (sec === 'pre') return ['stage', { char: true }];
    if (sec === 'chorus') return ['hills', { b: pair % 2 === 1, dir: mir ? -1 : 1, hard: true }];
    if (sec === 'call') return ['call', {}];
    if (sec === 'bridge') return ['night', {}];
    if (sec === 'outro') return cue === LYRICS[LYRICS.length - 1] ? ['stage', { char: true }] : ['hills', { b: true, dir: -1, hard: true }];
    const seq = ['winL', 'winR', 'room2'];
    return [seq[(pair + LYRICS.indexOf(cue)) % 3], {}];
  }
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);

  // ---------- film print ----------
  const R = (seed) => M.rng(seed);
  function film(g, t) {
    const fq = Math.floor(t * 24 + 1e-6), r = R(fq * 7919 + 11);
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#f4ead4'; g.fillRect(0, 0, W, H); g.restore();
    g.fillStyle = `rgba(255,250,235,${0.02 + r() * 0.06})`; g.fillRect(0, 0, W, H);
    g.fillStyle = `rgba(20,16,10,${r() * 0.05})`; g.fillRect(0, 0, W, H);
    const r6 = R(Math.floor(t * 6 + 1e-6) * 131 + 5);
    for (let k = 0; k < 3; k++) { const x = r6() * W + (r() - 0.5) * 6; g.strokeStyle = r6() < 0.5 ? 'rgba(255,252,240,.5)' : 'rgba(20,16,10,.45)'; g.lineWidth = 1 + r6() * 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 12, H); g.stroke(); }
    for (let k = 0; k < 14; k++) { g.fillStyle = r() < 0.6 ? 'rgba(20,16,10,.7)' : 'rgba(255,252,240,.8)'; g.beginPath(); g.arc(r() * W, r() * H, 1 + r() * 3.5, 0, TAU); g.fill(); }
    if (r() < 0.5) { g.strokeStyle = 'rgba(20,16,10,.6)'; g.lineWidth = 1.6; const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 30, y - 20, x + 10, y + 40, x + 50, y + 30); g.stroke(); }
    g.drawImage(GRAIN, -24 + Math.round((r() - 0.5) * 40), -24 + Math.round((r() - 0.5) * 40));
    g.drawImage(GATE, 0, 0);
  }
  function iris(g, c) {
    if (IR.r > 5000) return;
    const r = IR.r;
    g.fillStyle = '#0c0a07'; g.beginPath(); g.rect(0, 0, W, H); g.arc(IR.x, IR.y, Math.max(0.1, r), 0, TAU, true); g.fill('evenodd');
    if (r > 2) { ink(g, 6, DK); g.beginPath(); g.arc(IR.x, IR.y, r, 0, TAU); g.stroke(); }
  }

  // ---------- fact sign ----------
  const SIGN_DROP = [[-700, 0.9, 1.1], [-330, 0.92, 1.08], [-70, 0.96, 1.05], [0, 1.08, 0.9], [-26, 0.97, 1.04], [0, 1.02, 0.98]];
  function sign(g, cx, cy, w, h, lt, fn) {
    if (lt < 0) return;
    const f = Math.floor(lt * 12 + 1e-6);
    const [dy, sx, sy] = f < SIGN_DROP.length ? SIGN_DROP[f] : [0, 1, 1];
    g.save(); g.translate(cx, cy + h / 2 + dy); g.scale(sx, sy); g.translate(-cx, -(cy + h / 2));
    // two hose ropes up to the flies
    [-1, 1].forEach((sg) => { ink(g, 18); g.beginPath(); g.moveTo(cx + sg * w * 0.32, cy - h / 2 - 900); g.quadraticCurveTo(cx + sg * (w * 0.32 + 20), cy - h / 2 - 300, cx + sg * w * 0.32, cy - h / 2 + 10); g.stroke(); g.strokeStyle = MID; g.lineWidth = 8; g.stroke(); });
    const x0 = cx - w / 2, y0 = cy - h / 2;
    const board = smooth([[x0, y0 + 10], [cx, y0 - 8], [x0 + w, y0 + 10], [x0 + w + 8, cy], [x0 + w, y0 + h - 10], [cx, y0 + h + 8], [x0, y0 + h - 10], [x0 - 8, cy]], true, 0.35);
    g.save(); g.translate(10, 14); g.fillStyle = DK; g.fill(board); g.restore();
    F(g, board, WHITE, 9);
    ink(g, 3, LT); g.save(); g.clip(board); g.beginPath(); g.ellipse(cx, cy, w / 2 - 24, h / 2 - 22, 0, 0, TAU); g.stroke(); g.restore();
    [[x0 + 30, y0 + 30], [x0 + w - 30, y0 + 30]].forEach(([a, b]) => { F(g, circ(a, b, 7), MID, 3); });
    fn();
    g.restore();
  }

  window.STYLE = {
    name: 'erarubberhose',
    fonts: [`400 100px "${D}"`, `600 30px "${S}"`, `500 30px "${S}"`],
    bg(g, c) {
      BD = Math.floor(c.t * 12 + 1e-6); BN = 0; CARD = false;
      // caption lift: ramps on twos 0.25 s around each caption
      LIFT = 0; for (const cp of CAPS) { const k = Math.min(clamp((step(c.t, 12) - cp.t0 + 0.3) / 0.25), clamp((cp.t1 + 0.3 - step(c.t, 12)) / 0.25)); if (k > 0) LIFT = Math.max(LIFT, 92 * M.ease.inOutCubic(k)); }
      // iris radius for this frame (centre may be moved by the cue)
      IR.x = 960; IR.y = 540; IR.r = 1e4;
      const cu = c.cue;
      if (cu && cu.t0 >= 0.05) {
        const lt = step(c.t - cu.t0, 12), left = cu.t1 - c.t; let k = 1;
        if (lt < 0.34) k = M.ease.outQuint(clamp((lt + 1 / 12) / 0.42));
        if (left < 0.17) k = Math.min(k, clamp(step(left, 12) / 0.17));
        if (k < 1) IR.r = 150 + 1000 * k;
      }
      g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
      g.drawImage(ROOM, 0, 0);
      // gate weave: the whole picture (bg + cues) shivers at 24 fps; restored in post
      const r = R(Math.floor(c.t * 24 + 1e-6) * 31 + 7);
      g.save(); g.translate(Math.round((r() - 0.5) * 3), Math.round((r() - 0.5) * 4));
      // before the first main cue / after the last one: a finished hills composition, never the bare room
      if (!cu && (c.t < MAIN0 || c.t >= MAIN1)) SET.hills(g, step(c.t, 12), { dir: 1 });
    },
    cues: {
      title(g, cue, c) {
        const { t, lt } = c, tq = step(t, 12);
        const first = cue.t0 < 0.05, LT = first ? lt + 2 : lt;
        if (first) {
          rays(g, 960, 540, tq, 1, 28, '#f1e9d4', '#d9cfb3');
          [[250, 1], [1670, -1]].forEach(([x, sg], i) => { const b = bnc(tq, i * 0.5); note(g, x - 40, 640 - b * 50, 1.3, sg * 0.15, i === 0); });
          player(g, 285, 1010, 0.78, tq, 0, 'step', 1); gramophone(g, 1720, 1010, 0.72, tq, 0.5, -1);
          const TC = titleFit(g, cue);
          const o = ell(960, 500, 720, TC.ry);
          g.save(); g.translate(12, 16); g.fillStyle = DK; g.fill(o); g.restore();
          F(g, o, WHITE, 10); ink(g, 4); g.stroke(ell(960, 500, 690, TC.ry - 28));
          TC.rows.forEach((r, i) => dropRow(g, r, 960, TC.ys[i], TC.size, LT - 0.2 - i * 0.1, { hero: false }));
          ribbon(g, 960, 500 - TC.ry - 25, cue.kicker || '', 34, clamp((LT - 0.1) / 0.3));
          const sa = clamp((LT - 0.5) / 0.2);
          if (sa > 0 && TC.sub.length) { g.save(); g.globalAlpha = sa; TC.sub.forEach((l, j) => M.text(g, l, 960, TC.sy[j], { size: TC.ss, family: S, weight: 500, tracking: 0.04, color: INK, align: 'center' })); g.restore(); }
        } else {
          const box = SET.stage(g, tq, {});
          const words = cue.text.split(' ');
          const rows = words.length === 4 ? [words.slice(0, 2).join(' '), words[2], words[3]] : words.length <= 2 ? words : [words.slice(0, 2).join(' '), words.slice(2).join(' ')];
          const size = Math.min(...rows.map((r) => M.fit(g, r, box.x1 - box.x0, { family: D }, 110, 175)));
          const lh = size * 1.06, total = (rows.length - 1) * lh + size * 0.8;
          let y = 205 + (560 - total) / 2 + size * 0.8;
          rows.forEach((r, i) => { dropRow(g, r, 960, y, size, lt - 0.25 - i * 0.12, { hero: r.split(' ').some((x) => HERO.test(x)) }); y += lh; });
          ribbon(g, 960, 230 - 20, cue.kicker || '', 30, clamp((lt - 0.1) / 0.3));
          if (cue.sub) sansLines(g, cue.sub, 960, 800, 42, 1100, INK, M.clamp((lt - 0.8) / 0.2));
        }
      },

      lyric(g, cue, c) {
        const { t } = c, tq = step(t, 12);
        const LEAD = 0.14;
        let li = 0; cue.lines.forEach((l, i) => { if (l.t0 - LEAD <= t) li = i; });
        const line = cue.lines[li], next = cue.lines[li + 1];
        const [set, o] = settingFor(cue, li);
        const minS = cue.hero ? 112 : 112;
        CARD = line.words.some((w) => M.measure(g, w.w, { size: minS, family: D }) > (BOXW[set] || 1e9));
        // last lyric of the film: the curtain closes after the last sung word, the words leave first
        const closing = set === 'stage' && cue.section === 'outro';
        const lastW = cue.lines[cue.lines.length - 1].words, lwE = lastW.length ? lastW[lastW.length - 1].e : cue.t1 - 0.6;
        const cS = Math.max(cue.t1 - 1.4, Math.min(lwE + 0.05, cue.t1 - 0.45)), cE = cue.t1 - 0.18;
        const box = SET[set](g, tq, Object.assign({}, o, closing ? { close: clamp((step(t, 12) - cS) / Math.max(0.2, cE - cS)) } : {}));
        const cap = capOver(line.t0 - 0.3, line.t1 + 0.3);
        const y1 = Math.min(box.y1, cap ? H - 260 : box.y1);
        const sizes = cue.hero ? [190, 170, 150, 135, 122, 112] : [160, 145, 132, 120, 112];
        let bx0 = box.x0, bx1 = box.x1;
        let T = lay(g, line.text + '|' + set + '|' + (bx1 - bx0), line.words, bx1 - bx0, y1 - box.y0, sizes);
        // a word wider than the setting's text box: use the full safe width for this line
        let wide = false;
        if (CARD || T.L.some((w) => w.width > bx1 - bx0)) { wide = true; bx0 = MG + 12; bx1 = W - MG - 12; T = lay(g, line.text + '|wide', line.words, bx1 - bx0, y1 - box.y0, sizes); }
        // too many rows for the box: page the line, a page of rows at a time, turning on the sung word
        const RH = T.s * 1.3, maxRows = Math.max(1, Math.floor((y1 - box.y0 - T.s * 0.8) / RH) + 1);
        if (T.L.rows > maxRows) {
          let wi = 0; T.L.forEach((w, i) => { if ((w.s ?? 1e9) - 0.08 <= t) wi = i; });
          const pg = Math.floor(T.L[wi].row / maxRows), r0 = pg * maxRows;
          const L = T.L.filter((w) => w.row >= r0 && w.row < r0 + maxRows).map((w) => Object.assign({}, w, { y: w.y - r0 * RH }));
          const nr = Math.min(maxRows, T.L.rows - r0);
          T = { L, s: T.s, h: (nr - 1) * RH + T.s * 0.8 };
        }
        const top = box.y0 + (y1 - box.y0 - T.h) / 2;
        let exitAt = next ? next.t0 - LEAD - 0.12 : (closing ? cS - 0.06 : cue.t1 - 0.12);
        // a line whose last word is still landing when the next line is due cuts straight over (no half-faded, lifted exit)
        const lw = line.words.length ? line.words[line.words.length - 1].s : null;
        if (lw != null && lw - 0.08 + 5 / 12 > exitAt) exitAt = null;
        let night = !!box.night;
        if (wide) {   // a full-width line gets its own inked title card (an intertitle) so it never sits on the props
          const cy0 = Math.max(MG, top - T.s * 0.3), cy1 = Math.min(H - MG - (cap ? 140 : 0), top + T.h + T.s * 0.52);   // even pad over caps and under descenders
          const card = new Path2D(); card.roundRect(MG, cy0, W - MG * 2, cy1 - cy0, 40);
          g.save(); g.translate(10, 14); g.fillStyle = DK; g.fill(card); g.restore();
          F(g, card, WHITE, 8); ink(g, 3, LT); g.stroke((() => { const q = new Path2D(); q.roundRect(MG + 16, cy0 + 16, W - MG * 2 - 32, cy1 - cy0 - 32, 28); return q; })());
          night = false;
        }
        CARD = false;
        drawLine(g, T, (bx0 + bx1) / 2, top + T.s * 0.8, t, { exit: exitAt, plate: wide, color: night ? WHITE : INK, ghost: night ? WHITE : INK, ghostA: night ? 0.2 : 0.16 });
      },

      fact(g, cue, c) {
        const { t, lt } = c, tq = step(t, 12);
        g.drawImage(ROOM, 0, 0);
        const late = FACTS.indexOf(cue) % 2 === 1;   // alternate facts get the window variant
        const big = cue.big || '';
        const size = Math.min(230, M.fit(g, big, late ? 820 : 1000, { family: D }, 80, 230));
        const tw = M.measure(g, big, { size, family: D });
        const w = tw + 180, h = size * 1.45, cx = late ? 700 : 960, cy = 380;
        IR.x = cx; IR.y = cy + 40;   // the iris opens and closes on the sign
        if (late) windowSky(g, 960, tq);
        if (late) gramophone(g, 1500, 985, 0.9, tq, 0.25, 1); else gramophone(g, 230, 985, 0.95, tq, 0.25, 1);
        if (!late) clock(g, 1700, 985, 0.85, tq, 0.75, -1);
        // while the iris is small the sign is pulled into it (squeezed to fit), like a cel shrunk under the iris
        const fitK = Math.min(1, (IR.r * 1.7) / (w + 40));
        g.save(); if (fitK < 1) { g.translate(cx, cy); g.scale(fitK, fitK); g.translate(-cx, -cy); }
        sign(g, cx, cy, w, h, lt - 0.05, () => { M.text(g, big, cx, cy + size * 0.33, { size, family: D, color: INK, align: 'center' }); });
        g.restore();
        if (fitK < 1) return;
        // the pointing glove swings in on its hose and wags on the beat
        const gp = clamp((lt - 0.45) / 0.3), gq = Math.floor(gp * 4) / 4;
        if (gq > 0 && vis(cx + w / 2 + 120, cy + 40, 120)) { const gx = cx + w / 2 + 70 + (1 - gq) * 500, gy = cy + 40 + bnc(tq, 0.2) * 16; if (!late) { hose(g, [W + 60, 760], [gx + 40, gy + 10], 50, 16, WHITE); glove(g, gx, gy, Math.PI, 1.3, true); } else { hose(g, [cx - w / 2 - 300, 1100], [cx - w / 2 - 70, cy + 120], 40, 16, WHITE); glove(g, cx - w / 2 - 60, cy + 110, -0.35 + bnc(tq) * 0.1, 1.3, true); } }
        ribbon(g, cx, cy - h / 2 - 70, cue.kicker || '', 32, clamp((lt - 0.55) / 0.3));
        const a = clamp((lt - 0.6) / 0.2);
        let y = cue.label ? sansLines(g, cue.label, cx, cy + h / 2 + 90, 54, late ? 1000 : 1200, INK, a) : cy + h / 2 + 60;
        if (cue.note) sansLines(g, cue.note.toUpperCase(), cx, y + 8, 38, 1100, INK, clamp((lt - 0.8) / 0.2));
      },

      facts(g, cue, c) {
        const { t, lt } = c, tq = step(t, 12);
        g.drawImage(STAGE, 0, 0); g.drawImage(VALANCE, 0, 0);
        const i = M.lastOf(cue.items, t);
        const n = cue.items.length, cw = (W - MG * 2) / n;
        cue.items.forEach((it, k) => {
          const cx = MG + cw * (k + 0.5), cy = 470, r = Math.min(190, cw * 0.44);
          const l2 = t - it.t + 0.04;
          if (l2 < 0) { g.save(); g.globalAlpha = 0.25; F(g, circ(cx, cy, r), WHITE, 6); g.restore(); return; }
          const f = Math.floor(l2 * 12 + 1e-6), [dy, sx, sy] = f < SIGN_DROP.length ? SIGN_DROP[f] : [0, 1, 1];
          g.save(); g.translate(cx, cy + r + dy); g.scale(sx, sy); g.translate(-cx, -(cy + r));
          ink(g, 14); g.beginPath(); g.moveTo(cx, cy - r - 800); g.lineTo(cx, cy - r); g.stroke(); g.strokeStyle = MID; g.lineWidth = 6; g.stroke();
          g.save(); g.translate(8, 12); g.fillStyle = DK; g.fill(circ(cx, cy, r)); g.restore();
          F(g, circ(cx, cy, r), WHITE, 9); ink(g, 3, LT); g.stroke(circ(cx, cy, r - 18));
          const parts = (it.big || '').split(' ');
          let s1 = M.fit(g, it.big, r * 1.55, { family: D }, 40, 120);
          if (s1 < 84 && parts.length > 1) {
            const s2 = Math.min(110, ...parts.map((p) => M.fit(g, p, r * 1.5, { family: D }, 40, 110)));
            parts.forEach((p, j) => M.text(g, p, cx, cy - (parts.length - 1) * s2 * 0.55 + j * s2 * 1.1 + s2 * 0.33, { size: s2, family: D, color: INK, align: 'center' }));
          } else M.text(g, it.big, cx, cy + s1 * 0.33, { size: s1, family: D, color: INK, align: 'center' });
          g.restore();
          if (it.label) sansLines(g, it.label.toUpperCase(), cx, cy + r + 80, 36, cw - 30, INK, clamp((l2 - 0.3) / 0.15));
        });
        if (i >= 0) { const it = cue.items[i], gx = MG + cw * (i + 0.5); glove(g, gx, 760 + 70 + bnc(tq) * 14, -Math.PI / 2, 1.2, true); hose(g, [gx + 30, H + 60], [gx, 880], 30, 14, WHITE); glove(g, gx, 840 - bnc(tq) * 14, -Math.PI / 2, 1.2, true); void it; }
        ribbon(g, 960, 205, cue.kicker || '', 32, clamp((lt - 0.05) / 0.25));
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const p = clamp(lt / 0.3) * (1 - clamp((lt - dur + 0.18) / 0.18));
        ribbon(g, 0, H - MG - 34, cue.text, 34, p, { left: MG + 60 });
      },

      cta(g, cue, c) {
        const { t, lt } = c, tq = step(t, 12);
        SET.hills(g, tq, { dir: 1, cta: true });
        let lines = (cue.text || CTA_FALLBACK).split('|').map((s) => s.trim()).filter(Boolean);
        const cw = W - MG * 2 - 300;
        lines = lines.flatMap((l) => (M.fit(g, l, cw, { family: D }, 10, 150) < 110 ? dispRows(g, l, cw, 110, 150).rows : [l]));
        const size = Math.min(150, ...lines.map((l) => M.fit(g, l, cw, { family: D }, 96, 150)));
        let y = 160 + size * 0.8;
        lines.forEach((l, i) => { dropRow(g, l, 960, y, size, lt - 0.3 - i * 0.14, { hero: i === lines.length - 1 }); y += size * 1.12; });
        y -= 30;
        if (cue.date) ribbon(g, 960, y + 6, cue.date, 46, clamp((lt - 1.0) / 0.35));
        const sub = cue.sub ? cue.sub.split(' · ') : [];
        const a = clamp((lt - 1.5) / 0.3);
        if (sub.length) {
          const l1 = sub.slice(0, Math.ceil(sub.length / 2)).join(' · '), l2 = sub.slice(Math.ceil(sub.length / 2)).join(' · ');
          g.save(); g.globalAlpha = a;
          M.text(g, l1, 960, y + 96, { size: 40, family: S, weight: 500, tracking: 0.03, color: INK, align: 'center' });
          M.text(g, l2, 960, y + 150, { size: 40, family: S, weight: 500, tracking: 0.03, color: INK, align: 'center' });
          g.restore();
        }
        if (cue.kicker) { g.save(); g.globalAlpha = clamp((lt - 0.1) / 0.2); M.text(g, cue.kicker.toUpperCase(), 960, 128, { size: 34, family: S, weight: 600, tracking: 0.14, color: INK, align: 'center' }); g.restore(); }
      },
    },
    post(g, c) {
      g.restore(); // end of gate weave
      iris(g, c);
      film(g, c.t);
    },
  };
})();
