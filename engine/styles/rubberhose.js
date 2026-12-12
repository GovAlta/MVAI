/* STYLE: rubberhose — 1930s rubber-hose cartoon (Fleischer-era grammar), ported from Lemo-Opuscar
 * "1930s Rubber Hose Cartoon" (MIT, (c) 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/rubber-hose.
 * Techniques kept from STYLE.md: 4:3 gate with rounded corners and pillarbox, strictly greyscale ramp (warm paper
 * greys), characters own the extremes (character white + ink) while the cached watercolour sets live in mid greys,
 * flat fills + one hard form-shadow band away from an upper-left light, constant ~6 px ink, line boil (3 drawings at
 * 12 fps), rubber-hose limbs, four-finger white gloves (union outline), pie eyes, big shoes, everything breathes with
 * cos(2*pi*beats) sampled on twos, Shrikhand titles with heavy ink outline and drop shadow, the bouncing-ball
 * singalong, period title-card subtitles, window-shade cards, iris transitions, film damage (weave, flicker,
 * scratches, dust, hair, vignette). Object cast (drum, cathedral radio, filing cabinet) is original to this port.
 * One accent, one meaning: the pure-white bouncing ball marks the word to sing / the thing to remember now.
 */
(function () {
  const W = 1920, H = 1080, TAU = Math.PI * 2;
  const GX = 240, GW = 1440, GR = 28;            // 4:3 gate
  const L0 = 300, L1 = 1620;                       // text column inside the gate
  const FLOOR = 950;
  const P = { white: '#FCFBF7', paper: '#EFEBE2', pale: '#DDD8CC', light: '#C6C1B5', mid: '#9C978B', dmid: '#706B62', dark: '#47443E', deep: '#2B2926', plate: '#1A1917', ink: '#0E0D0C' };
  const SH = 'Shrikhand', FR = 'Fraunces', CG = 'Cormorant Garamond';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const DUR = TL.duration || (CUES.length ? Math.max(...CUES.map((c) => c.t1)) : 60);
  // chorus/outro cues drive the staging rotation (tuned on the first song as: 1st chorus, later choruses, final bow);
  // films without them fall back to a point ~40% in, so the second half still stages differently
  const HEROC = CUES.filter((c) => c.type === 'lyric' && (c.section === 'chorus' || c.section === 'outro'));
  const HERO_T = HEROC.length ? HEROC[0].t0 + 1 : DUR * 0.415;
  const FIRST_TITLE = CUES.find((c) => c.type === 'title' && c.text);
  const FILM_TITLE = String(TL.title || (FIRST_TITLE && FIRST_TITLE.text) || '').trim();
  const capAt = (t) => CAPS.some((c) => t >= c.t0 - 0.2 && t < c.t1 + 0.1);
  const B = M.A.beats, DB = M.A.downbeats;
  const PER = 60 / (M.A.bpm || 152);

  // ---------- per-frame clock (recomputed from t every frame; no state carried between frames) ----------
  const F = { t: 0, tq: 0, ph: 0, n: 0, drw: 0, ballX: 960, ballY: 300, base: null };
  function beatPhase(t) {
    const i = M.lastOf(B, t);
    if (i < 0) return { ph: M.fract((t - B[0]) / PER), n: -1 };
    if (i + 1 < B.length) return { ph: (t - B[i]) / (B[i + 1] - B[i]), n: i };
    return { ph: M.fract((t - B[i]) / PER), n: i };
  }
  // cut points (cue starts and lyric line starts) for the frame jump on every cut
  const CUTS = [];
  CUES.forEach((c) => { if (c.type !== 'caption') CUTS.push(c.t0); if (c.lines) c.lines.forEach((l) => CUTS.push(l.t0)); });
  CUTS.sort((a, b) => a - b);

  // ---------- drawing helpers ----------
  let KK = 1;
  const LW = 6;
  const jit = (i) => (M.hash(i * 12.9898 + F.drw * 78.233) - 0.5) * 2.4 / KK;
  function ellP(cx, cy, rx, ry, n = 30, a0 = 0, a1 = TAU) { const p = []; const cl = Math.abs(a1 - a0) >= TAU - 1e-6; const m = cl ? n : n + 1; for (let i = 0; i < m; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
  function rrP(x, y, w, h, r) { const p = []; const c = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]]; for (const [cx, cy, a] of c) for (let i = 0; i <= 4; i++) { const b = a + i / 4 * Math.PI / 2; p.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r]); } return p; }
  function path(g, pts, seed = 0, closed = true, boil = true) {
    g.beginPath();
    for (let i = 0; i < pts.length; i++) { const x = pts[i][0] + (boil ? jit(seed + i) : 0), y = pts[i][1] + (boil ? jit(seed + i + 57) : 0); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    if (closed) g.closePath();
  }
  function ink(g, pts, fill, seed = 0, lw = LW) { path(g, pts, seed); if (fill) { g.fillStyle = fill; g.fill(); } g.lineWidth = lw / KK; g.strokeStyle = P.ink; g.lineJoin = 'round'; g.stroke(); }
  // flat fill + one hard form-shadow band on the lower-right (light from upper-left), then ink
  function shaded(g, pts, base, shade, ox, oy, seed = 0) {
    g.save(); path(g, pts, seed); g.fillStyle = shade; g.fill(); g.clip();
    g.translate(-ox, -oy); path(g, pts, seed); g.fillStyle = base; g.fill(); g.restore();
    path(g, pts, seed); g.lineWidth = LW / KK; g.strokeStyle = P.ink; g.lineJoin = 'round'; g.stroke();
  }
  function line(g, a, b, lw = LW, col = P.ink, seed = 0) { g.beginPath(); g.moveTo(a[0] + jit(seed), a[1] + jit(seed + 3)); g.lineTo(b[0] + jit(seed + 5), b[1] + jit(seed + 7)); g.lineWidth = lw / KK; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); }

  // ---------- anatomy kit ----------
  function pieEye(g, cx, cy, rx, ry, lx, ly, blink, seed) {
    if (blink > 0.5) { g.beginPath(); g.moveTo(cx - rx, cy + 2); g.quadraticCurveTo(cx, cy + ry * 0.5, cx + rx, cy + 2); g.lineWidth = LW * 1.2 / KK; g.strokeStyle = P.ink; g.lineCap = 'round'; g.stroke(); return; }
    ink(g, ellP(cx, cy, rx, ry, 26), P.white, seed, LW * 0.9);
    const prx = rx * 0.64, pry = ry * 0.74, pcx = cx + lx * rx * 0.3, pcy = cy + ly * ry * 0.22 + ry * 0.04;
    const w0 = -100 * Math.PI / 180, w1 = -40 * Math.PI / 180;
    g.save(); path(g, ellP(cx, cy, rx, ry, 26), seed); g.clip();
    g.beginPath(); g.moveTo(pcx + Math.cos((w0 + w1) / 2) * prx * 0.16, pcy + Math.sin((w0 + w1) / 2) * pry * 0.16);
    for (let i = 0; i <= 24; i++) { const a = w1 + i / 24 * (TAU - (w1 - w0)); g.lineTo(pcx + Math.cos(a) * prx, pcy + Math.sin(a) * pry); }
    g.closePath(); g.fillStyle = P.ink; g.fill(); g.restore();
  }
  function mouth(g, cx, cy, w, open, kind) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (kind === 'smile' || open < 0.12) {
      g.beginPath(); g.moveTo(cx - w / 2, cy - w * 0.06); g.quadraticCurveTo(cx, cy + w * 0.36, cx + w / 2, cy - w * 0.06);
      g.lineWidth = LW * 1.1 / KK; g.strokeStyle = P.ink; g.stroke();
      for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * (w / 2 + 2), cy - w * 0.06, w * 0.09, s < 0 ? Math.PI * 0.6 : -Math.PI * 0.4, s < 0 ? Math.PI * 1.4 : Math.PI * 0.4); g.lineWidth = LW * 0.8 / KK; g.stroke(); }
      return;
    }
    if (kind === 'o') { ink(g, ellP(cx, cy + w * 0.1, w * 0.2, w * 0.26 * (0.6 + open), 20), P.ink, 91); return; }
    const h = w * (0.25 + open * 0.55);
    g.beginPath(); g.moveTo(cx - w / 2, cy - w * 0.05); g.quadraticCurveTo(cx, cy + w * 0.06, cx + w / 2, cy - w * 0.05);
    g.quadraticCurveTo(cx, cy + h * 1.5, cx - w / 2, cy - w * 0.05); g.closePath();
    g.fillStyle = P.ink; g.fill();
    g.save(); g.clip(); g.fillStyle = P.dmid; g.beginPath(); g.ellipse(cx, cy + h * 0.95, w * 0.24, h * 0.4, 0, 0, TAU); g.fill();
    g.fillStyle = P.white; g.fillRect(cx - w / 2, cy - w * 0.2, w, w * 0.2 + h * 0.18); g.restore();
    g.beginPath(); g.moveTo(cx - w / 2, cy - w * 0.05); g.quadraticCurveTo(cx, cy + w * 0.06, cx + w / 2, cy - w * 0.05); g.quadraticCurveTo(cx, cy + h * 1.5, cx - w / 2, cy - w * 0.05);
    g.lineWidth = LW / KK; g.strokeStyle = P.ink; g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * (w / 2 + 3), cy - w * 0.05, w * 0.08, s < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, s < 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.lineWidth = LW * 0.8 / KK; g.stroke(); }
  }
  function face(g, cx, cy, s, o) {
    const ex = 30 * s, rx = 21 * s, ry = 30 * s;
    let lx = 0, ly = -0.2;
    if (o.look) { lx = M.clamp(o.look[0], -1, 1); ly = M.clamp(o.look[1], -1, 1); }
    pieEye(g, cx - ex, cy, rx, ry, lx, ly, o.blink, 11);
    pieEye(g, cx + ex, cy, rx, ry, lx, ly, o.blink, 23);
    // brows (inner end near the nose)
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx + sd * ex - sd * 12 * s, cy - ry - 12 * s - (o.brow || 0)); g.quadraticCurveTo(cx + sd * ex, cy - ry - 22 * s - (o.brow || 0), cx + sd * ex + sd * 14 * s, cy - ry - 13 * s); g.lineWidth = LW * 1.1 / KK; g.strokeStyle = P.ink; g.lineCap = 'round'; g.stroke(); }
    // nose
    g.fillStyle = P.ink; g.beginPath(); g.ellipse(cx, cy + ry * 0.95, 9 * s, 6.5 * s, 0, 0, TAU); g.fill();
    mouth(g, cx, cy + ry * 1.55, 62 * s, o.open ?? 0.4, o.mouth || 'grin');
  }
  // white four-finger glove, wrist at (x,y), fingers along angle a; union outline (ink pass, then white pass)
  function glove(g, x, y, a, kind = 'open', s = 1.25) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    const k = KK * s, lwI = (LW * 2) / k;
    const parts = [];
    const fing = (ang, len, w) => parts.push(['seg', 24, 0, 24 + Math.cos(ang) * len, Math.sin(ang) * len, w]);
    if (kind === 'open') { fing(-0.6, 31, 13.5); fing(-0.06, 34, 13.5); fing(0.47, 30, 13.5); fing(-1.55, 22, 14); }
    else if (kind === 'point') { fing(-0.1, 46, 12.5); fing(-1.6, 18, 14); }
    else if (kind === 'fist') { fing(-1.55, 14, 14); }
    const palmR = kind === 'open' ? 18 : 20;
    const cuff = [[-8, -13], [3, -21], [11, -16], [11, 16], [3, 21], [-8, 13], [-10, 0]];
    const drawAll = (col, extra) => {
      g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const p of parts) { g.beginPath(); g.moveTo(p[1], p[2]); g.lineTo(p[3], p[4]); g.lineWidth = p[5] + extra; g.stroke(); }
      g.beginPath(); g.arc(24, 0, palmR + extra / 2, 0, TAU); g.fill();
      g.beginPath(); cuff.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); if (extra) { g.lineWidth = extra; g.stroke(); } g.fill();
    };
    drawAll(P.ink, lwI); drawAll(P.white, 0);
    g.strokeStyle = P.ink; g.lineWidth = LW * 0.6 / k; g.lineCap = 'round';
    if (kind === 'open') for (const dy of [-6, 0, 6]) { g.beginPath(); g.moveTo(15, dy * 1.1); g.lineTo(26, dy * 1.4); g.stroke(); }
    else { g.beginPath(); g.arc(31, 0, 9, -1.2, 1.2); g.stroke(); }
    g.beginPath(); g.moveTo(2, -16); g.quadraticCurveTo(7, 0, 2, 16); g.stroke();
    g.restore();
  }
  function shoe(g, x, y, dir, s = 1.2) {
    g.save(); g.translate(x, y); g.scale(dir * s, s);
    const k = KK; KK = k * s;
    ink(g, [[-16, 0], [-18, -12], [-6, -20], [12, -22], [30, -19], [41, -8], [37, 3], [12, 5], [-8, 4]], P.ink, 300, LW);
    g.fillStyle = P.white; g.beginPath(); g.ellipse(25, -12, 8, 4, -0.2, 0, TAU); g.fill();
    KK = k; g.restore();
  }
  // rubber hose: constant-width tube with one smooth bend
  function hose(g, a, b, bend, w = 17) {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const cx = mx - dy / l * bend * l, cy = my + dx / l * bend * l;
    g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(cx + jit(401), cy + jit(402), b[0], b[1]);
    g.lineWidth = w; g.strokeStyle = P.ink; g.lineCap = 'round'; g.stroke();
    return Math.atan2(b[1] - cy, b[0] - cx);
  }

  // ---------- object characters ----------
  // local coords: origin = floor between the feet, y up negative
  const BODY = { drum: { w: 230, h: 175 }, radio: { w: 205, h: 275 }, cab: { w: 175, h: 295 } };
  const HIP = 72;
  function bodyDraw(g, type, o) {
    const b = BODY[type], w = b.w, h = b.h, y1 = -HIP, y0 = y1 - h;
    if (type === 'drum') {
      const ry = 30;
      const side = [...ellP(0, y1, w / 2, ry, 18, 0, Math.PI), ...ellP(0, y0, w / 2, ry, 18, Math.PI, 0).slice(0)];
      shaded(g, side, P.white, P.light, w * 0.14, h * 0.05, 120);
      // rims (ink bands following the ellipse)
      g.save(); path(g, side, 120); g.clip();
      g.fillStyle = P.dark;
      g.beginPath(); for (let i = 0; i <= 18; i++) { const a = Math.PI * i / 18; g.lineTo(Math.cos(a) * w / 2, y1 + Math.sin(a) * ry); } for (let i = 18; i >= 0; i--) { const a = Math.PI * i / 18; g.lineTo(Math.cos(a) * w / 2, y1 - 24 + Math.sin(a) * ry); } g.fill();
      g.beginPath(); for (let i = 0; i <= 18; i++) { const a = Math.PI * i / 18; g.lineTo(Math.cos(a) * w / 2, y0 + 4 + Math.sin(a) * ry); } for (let i = 18; i >= 0; i--) { const a = Math.PI * i / 18; g.lineTo(Math.cos(a) * w / 2, y0 + 26 + Math.sin(a) * ry); } g.fill();
      g.restore();
      // tension cords on the sides only
      g.lineWidth = 3 / KK; g.strokeStyle = P.ink;
      for (const s of [-1, 1]) { g.beginPath(); for (let i = 0; i < 4; i++) { const x0 = s * (w * 0.36 + (i % 2) * w * 0.1); const yy = y0 + 30 + i * (h - 56) / 3; i ? g.lineTo(x0, yy + Math.sin(Math.acos(M.clamp(x0 / (w / 2), -1, 1))) * ry * 0.8) : g.moveTo(x0, yy + Math.sin(Math.acos(M.clamp(x0 / (w / 2), -1, 1))) * ry * 0.8); } g.stroke(); }
      // drum head (top ellipse) boings on the beat
      const hb = (o.boing || 0) * 7;
      ink(g, ellP(0, y0 - hb, w / 2, ry, 30), P.paper, 140);
      g.fillStyle = P.pale; g.beginPath(); g.ellipse(w * 0.06, y0 - hb + 4, w * 0.36, ry * 0.55, 0, 0, TAU); g.fill();
      return { fx: 0, fy: y0 + h * 0.5 + 6, fs: 1.0, top: y0 - ry, sh: y0 + h * 0.42, sw: w / 2 - 4 };
    }
    if (type === 'radio') {
      const pts = [[-w / 2, y1], ...ellP(0, y0 + w / 2, w / 2, w / 2, 24, Math.PI, TAU), [w / 2, y1]];
      // cathedral cabinet seen a touch from above: a thin top face first
      shaded(g, pts, P.white, P.light, w * 0.12, h * 0.05, 200);
      // grille arch (cloth light grey + slats)
      const gx = w * 0.3, gy0 = y0 + h * 0.6, gy1 = y1 - 34;
      const gp = [[-gx, gy1], ...ellP(0, gy0, gx, gx * 0.6, 14, Math.PI, TAU), [gx, gy1]];
      ink(g, gp, P.light, 220, LW * 0.8);
      g.save(); path(g, gp, 220); g.clip(); g.strokeStyle = P.dmid; g.lineWidth = 5 / KK;
      for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * gx / 3.6, gy0 - gx); g.lineTo(i * gx / 3.6, gy1); g.stroke(); }
      g.restore();
      for (const kx of [-0.28, 0, 0.28]) ink(g, ellP(kx * w, y1 - 16, 9, 9, 12), P.ink, 260 + kx * 10, LW * 0.6);
      return { fx: 0, fy: y0 + h * 0.3, fs: 0.95, top: y0, sh: y0 + h * 0.5, sw: w / 2 - 3 };
    }
    // filing cabinet: projected box, face on the top panel, drawers below; the top drawer slides on downbeats
    const dx = 30, dy = 22;
    ink(g, [[w / 2, y0], [w / 2 + dx, y0 - dy], [w / 2 + dx, y1 - dy], [w / 2, y1]], P.light, 330);
    ink(g, [[-w / 2, y0], [-w / 2 + dx, y0 - dy], [w / 2 + dx, y0 - dy], [w / 2, y0]], P.paper, 340);
    shaded(g, rrP(-w / 2, y0, w, h, 8), P.white, P.light, w * 0.1, h * 0.04, 350);
    const dTop = y0 + h * 0.46;
    for (let i = 0; i < 3; i++) {
      const yy = dTop + i * (y1 - dTop) / 3 + 6, hh = (y1 - dTop) / 3 - 12;
      const out = i === 0 ? (o.drawer || 0) * 26 : 0;
      if (out > 1) { ink(g, [[-w / 2 + 12, yy - out * 0.7], [w / 2 - 12, yy - out * 0.7], [w / 2 - 12, yy], [-w / 2 + 12, yy]], P.pale, 360); for (let k = 0; k < 3; k++) ink(g, [[-w / 2 + 26 + k * 34, yy - out * 0.7 - 18 + k * 4], [-w / 2 + 70 + k * 34, yy - out * 0.7 - 22 + k * 4], [-w / 2 + 72 + k * 34, yy - out * 0.7 + 4], [-w / 2 + 28 + k * 34, yy - out * 0.7 + 4]], P.white, 370 + k * 9, LW * 0.7); }
      ink(g, rrP(-w / 2 + 12, yy + out * 0.3, w - 24, hh, 4), P.paper, 380 + i * 7, LW * 0.8);
      ink(g, rrP(-20, yy + out * 0.3 + hh * 0.42, 40, 12, 5), P.ink, 400 + i * 7, LW * 0.5);
    }
    return { fx: 0, fy: y0 + h * 0.2, fs: 0.9, top: y0 - dy, sh: y0 + h * 0.38, sw: w / 2 - 3 };
  }

  // o: {type, x, y, k, flip, amp, move, look, open, t, mood}
  function toon(g, o) {
    const ph = F.ph, n = F.n, tq = F.tq;
    const cs = Math.cos(TAU * ph);
    const amp = o.amp ?? 0.06;
    if (!o.free) { const m = 336 + 295 * o.k; o.x = M.clamp(o.x, m, W - m); }
    g.save(); g.translate(o.x, o.y); g.scale(o.k * (o.flip ? -1 : 1), o.k);
    KK = o.k;
    const move = o.move || 'pump';
    const even = ((n % 2) + 2) % 2 === 0;
    const snap = M.ease.outQuint(M.clamp(ph / 0.35));
    let sx = 1 - amp * 0.75 * cs, sy = 1 + amp * cs, lean = 0, lift = 0;
    if (move === 'walk') { lift = Math.abs(Math.sin(Math.PI * ph)) * 14; lean = 0.06; }
    if (move === 'bow') { const bw = M.clamp(Math.sin(Math.PI * M.fract(tq / (PER * 4))) * 1.2); lean = -0.35 * bw; }
    if (move === 'kick') lift = (1 - Math.abs(cs)) * 6;
    const b = BODY[o.type];
    // legs
    const hipL = [-b.w * 0.2, -HIP + 6], hipR = [b.w * 0.2, -HIP + 6];
    let fL = [-56, 0], fR = [56, 0];
    if (move === 'kick') { const kk = Math.sin(Math.PI * M.clamp(ph / 0.7)); if (even) fL = [-56 - 80 * kk, -110 * kk]; else fR = [56 + 80 * kk, -110 * kk]; }
    if (move === 'walk') { const s = Math.sin(Math.PI * ph) * 34 * (even ? 1 : -1); fL = [-40 + s, -Math.max(0, s) * 0.6]; fR = [40 - s, -Math.max(0, -s) * 0.6]; }
    if (move === 'drum' || move === 'sway') { fL = [-60, 0]; fR = [60, 0]; }
    g.save(); g.translate(0, -lift);
    const scaleY = (p) => [p[0] * sx, p[1] * sy];
    const hl = scaleY(hipL), hr = scaleY(hipR);
    hose(g, hl, [fL[0], fL[1] + lift], 0.12);
    hose(g, hr, [fR[0], fR[1] + lift], -0.12);
    shoe(g, fL[0], fL[1] + lift, -1); shoe(g, fR[0], fR[1] + lift, 1);
    g.translate(0, -HIP * (1 - sy) * 0); // body squashes around the floor
    g.rotate(lean);
    g.scale(sx, sy);
    const bd = bodyDraw(g, o.type, { boing: F.beat, drawer: F.down });
    // face
    const blink = (M.hash(n * 3.7 + o.x * 0.01) < 0.12 && ph > 0.1 && ph < 0.32) ? 1 : 0;
    g.save(); g.translate(bd.fx, bd.fy); g.scale(1 / sx, 1 / sy); g.scale(bd.fs, bd.fs);
    face(g, 0, 0, 1, { look: o.look, blink, open: o.open ?? (0.25 + F.beat * 0.6), mouth: o.mouth, brow: F.beat * 4 });
    g.restore();
    // arms
    const shL = [-bd.sw, bd.sh], shR = [bd.sw, bd.sh];
    const armTo = (sh, side, ang, len, kind, bend) => {
      const hd = [sh[0] + Math.cos(ang) * len, sh[1] + Math.sin(ang) * len];
      const a = hose(g, sh, hd, bend);
      glove(g, hd[0], hd[1], a, kind, 1.25);
      return hd;
    };
    const up = -Math.PI / 2;
    if (move === 'pump' || move === 'walk' || move === 'kick') {
      const aU = up + 0.5, aD = 0.8, mir = (q) => Math.PI - q;
      let r1 = even ? M.lerp(aD, aU, snap) : M.lerp(aU, aD, snap), l1 = even ? M.lerp(aU, aD, snap) : M.lerp(aD, aU, snap);
      if (move === 'kick') { r1 = -0.3 + 0.18 * cs; l1 = -0.3 + 0.18 * cs; }
      armTo(shL, -1, mir(l1), 112, 'open', 0.18);
      armTo(shR, 1, r1, 112, 'open', -0.18);
    } else if (move === 'wave') {
      armTo(shL, -1, Math.PI * 0.62, 70, 'fist', -0.5);
      armTo(shR, 1, up + 0.55 + 0.32 * cs, 118, 'open', -0.2);
    } else if (move === 'drum') {
      const hitL = even ? (1 - snap) : 0, hitR = even ? 0 : (1 - snap);
      for (const [sh, s, hit] of [[shL, -1, hitL], [shR, 1, hitR]]) {
        const ang = s < 0 ? Math.PI + 0.9 - hit * 0.0 - (1 - hit) * 1.4 : -0.9 + hit * 0.0 + (1 - hit) * 1.4 - 0.0;
        const a2 = s < 0 ? Math.PI - (1 - hit) * 1.9 + 0.1 : (1 - hit) * 1.9 - 0.1;
        const hd = [sh[0] + Math.cos(-Math.PI / 2 + s * (0.6 + hit * 0.5)) * 92, sh[1] + Math.sin(-Math.PI / 2 + s * (0.6 + hit * 0.5)) * 92];
        const aa = hose(g, sh, hd, -s * 0.2);
        // drumstick
        const sa = s < 0 ? -0.2 + hit * 1.1 : Math.PI + 0.2 - hit * 1.1;
        line(g, hd, [hd[0] + Math.cos(sa) * -110 * s * -1, hd[1] + Math.sin(sa) * 110], 13, P.ink, 500 + s);
        line(g, hd, [hd[0] + Math.cos(sa) * -110 * s * -1, hd[1] + Math.sin(sa) * 110], 6, P.pale, 510 + s);
        glove(g, hd[0], hd[1], aa, 'fist', 1.25);
        void ang; void a2;
      }
    } else if (move === 'hold') {
      for (const [sh, s] of [[shL, -1], [shR, 1]]) {
        const tg = o.hold ? [o.hold[s < 0 ? 0 : 1][0], o.hold[s < 0 ? 0 : 1][1]] : [s * 160, bd.top - 140];
        const hd = [(tg[0] - o.x) / o.k / sx * (o.flip ? -1 : 1), (tg[1] - o.y) / o.k / sy];
        const a = hose(g, sh, hd, s * 0.12);
        glove(g, hd[0], hd[1], a, 'open', 1.25);
      }
    } else if (move === 'point') {
      armTo(shL, -1, Math.PI * 0.6, 72, 'fist', -0.5);
      armTo(shR, 1, -0.35 + 0.05 * cs, 150, 'point', -0.15);
    } else if (move === 'bow') {
      armTo(shL, -1, Math.PI * 0.4, 80, 'open', 0.3);
      armTo(shR, 1, -0.2 + 0.2 * cs, 140, 'open', -0.25);
    } else { // sway
      armTo(shL, -1, Math.PI * 0.7 + 0.2 * cs, 105, 'open', 0.25);
      armTo(shR, 1, Math.PI * 0.3 - 0.2 * cs, 105, 'open', -0.25);
    }
    // radio's secondary feature: notes from the grille on each beat
    g.restore();
    if (o.type === 'radio' && o.notes !== false) {
      for (let j = 0; j < 3; j++) {
        const bi = n - j; if (bi < 0) continue; const age = F.tq - B[bi]; if (age < 0 || age > 1.1) continue;
        const s = (M.hash(bi * 1.7) < 0.5 ? -1 : 1);
        const nx = s * (120 + age * 90), ny = -HIP - 230 - age * 120;
        noteGlyph(g, nx, ny, 1.0 - age * 0.25, bi);
      }
    }
    g.restore(); KK = 1;
  }
  function noteGlyph(g, x, y, s, seed) {
    g.save(); g.translate(x, y); g.rotate(-0.25); g.scale(s, s);
    g.fillStyle = P.ink; g.beginPath(); g.ellipse(0, 0, 15, 11, -0.4, 0, TAU); g.fill();
    g.fillRect(10, -64, 6, 64);
    g.beginPath(); g.moveTo(16, -64); g.quadraticCurveTo(40, -48, 30, -22); g.quadraticCurveTo(34, -44, 16, -46); g.fill();
    void seed; g.restore();
  }

  // ---------- painted backgrounds (cached once, never boil) ----------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  function wash(x, w, h, seed) {
    const r = M.rng(seed);
    for (let i = 0; i < 70; i++) { const cx = r() * w, cy = r() * h, rad = 80 + r() * 260, a = 0.03 + r() * 0.05, dark = r() < 0.5; const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rad); gr.addColorStop(0, dark ? `rgba(30,26,20,${a})` : `rgba(255,252,240,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }
  }
  function finish(x, w, h, seed) {
    const r = M.rng(seed + 1);
    for (let i = 0; i < 9000; i++) { x.fillStyle = r() < 0.5 ? `rgba(20,18,14,${0.04 + r() * 0.06})` : `rgba(255,250,240,${0.03 + r() * 0.05})`; const s = 0.8 + r() * 1.6; x.fillRect(r() * w, r() * h, s, s); }
    const gr = x.createRadialGradient(w / 2, h * 0.48, h * 0.35, w / 2, h / 2, h * 0.95); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(10,8,6,0.32)'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  }
  const ol = (x, lw = 3) => { x.lineWidth = lw; x.strokeStyle = '#4A463F'; x.stroke(); };
  function checker(x, w, h, y0, a, b, vy) {
    const vx = w / 2, n = 16, rows = 7;
    for (let j = 0; j < rows; j++) {
      const v0 = j / rows, v1 = (j + 1) / rows; const f = (v) => y0 + (h - y0) * Math.pow(v, 1.6);
      const ya = f(v0), yb = f(v1);
      for (let i = -n; i < n; i++) {
        const xa = (yy, k) => vx + (k * 150) * ((yy - vy) / (y0 - vy));
        x.beginPath(); x.moveTo(xa(ya, i), ya); x.lineTo(xa(ya, i + 1), ya); x.lineTo(xa(yb, i + 1), yb); x.lineTo(xa(yb, i), yb); x.closePath();
        x.fillStyle = (i + j) % 2 ? a : b; x.fill();
      }
    }
    x.beginPath(); x.moveTo(0, y0); x.lineTo(w, y0); ol(x, 4);
  }

  // ---------- painted set props (cached): flat mid-grey fills, one hard form-shadow band, dark ink outline ----------
  const SI = '#2E2B27';
  function sp(x, fn, base, shade, ox = 10, oy = 6, lw = 4) {
    x.save(); x.beginPath(); fn(); x.fillStyle = shade; x.fill(); x.clip();
    x.translate(-ox, -oy); x.beginPath(); fn(); x.fillStyle = base; x.fill(); x.restore();
    x.beginPath(); fn(); x.lineWidth = lw; x.strokeStyle = SI; x.lineJoin = 'round'; x.stroke();
  }
  function pface(x, cx, cy, s) {
    for (const d of [-1, 1]) {
      x.beginPath(); x.ellipse(cx + d * 11 * s, cy, 8 * s, 11 * s, 0, 0, TAU); x.fillStyle = '#D9D4C8'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = SI; x.stroke();
      x.beginPath(); x.moveTo(cx + d * 11 * s, cy + 1 * s); x.ellipse(cx + d * 11 * s, cy + 1 * s, 5 * s, 7.5 * s, 0, -0.75, TAU - 1.75); x.closePath(); x.fillStyle = SI; x.fill();
    }
    x.beginPath(); x.moveTo(cx - 16 * s, cy + 15 * s); x.quadraticCurveTo(cx, cy + 30 * s, cx + 16 * s, cy + 15 * s); x.lineWidth = 3; x.strokeStyle = SI; x.lineCap = 'round'; x.stroke();
  }
  function shelf(x, x0, y, w) {
    sp(x, () => x.rect(x0, y, w, 16), '#8E897E', '#6E6A61', 0, -6);
    for (const bx of [x0 + 24, x0 + w - 40]) sp(x, () => { x.moveTo(bx, y + 16); x.lineTo(bx + 16, y + 16); x.lineTo(bx + 16, y + 30); x.lineTo(bx, y + 54); x.closePath(); }, '#7C776D', '#625E56', 4, 0, 3);
  }
  function jar(x, cx, by, w, h, f) {
    sp(x, () => x.roundRect(cx - w / 2, by - h, w, h, 10), '#B9B4A8', '#99948A', w * 0.22, 0);
    sp(x, () => x.roundRect(cx - w / 2 - 5, by - h - 16, w + 10, 18, 5), '#827D72', '#6A665E', w * 0.2, 0, 3);
    x.fillStyle = 'rgba(235,230,220,0.5)'; x.fillRect(cx - w / 2 + 8, by - h + 10, 6, h - 22);
    if (f) pface(x, cx, by - h * 0.6, Math.min(w, h) / 70);
  }
  function pot(x, cx, by, w, h, f) {
    sp(x, () => { x.moveTo(cx - w / 2, by - h); x.lineTo(cx + w / 2, by - h); x.quadraticCurveTo(cx + w / 2 + 6, by, cx + w / 2 - 14, by); x.lineTo(cx - w / 2 + 14, by); x.quadraticCurveTo(cx - w / 2 - 6, by, cx - w / 2, by - h); x.closePath(); }, '#A39E92', '#827D72', w * 0.2, 0);
    for (const d of [-1, 1]) sp(x, () => x.roundRect(cx + d * (w / 2 + 8) - 9, by - h + 10, 18, 12, 6), '#827D72', '#6A665E', 0, 0, 3);
    sp(x, () => x.ellipse(cx, by - h, w / 2 + 6, 13, 0, Math.PI, TAU), '#8E897E', '#706B62', w * 0.15, 0, 3);
    sp(x, () => x.arc(cx, by - h - 16, 8, 0, TAU), '#706B62', '#5F5B54', 3, 0, 3);
    if (f) pface(x, cx, by - h * 0.55, w / 100);
  }
  function clock(x, cx, by, r) {
    for (const d of [-1, 1]) { sp(x, () => x.arc(cx + d * r * 0.62, by - r * 2.05, r * 0.32, Math.PI, TAU), '#8E897E', '#706B62', 4, 0, 3); x.beginPath(); x.moveTo(cx + d * r * 0.5, by - 6); x.lineTo(cx + d * r * 0.72, by + 2); x.lineWidth = 7; x.strokeStyle = SI; x.lineCap = 'round'; x.stroke(); }
    sp(x, () => x.arc(cx, by - r - 6, r, 0, TAU), '#A7A296', '#86817A', r * 0.18, r * 0.06);
    sp(x, () => x.arc(cx, by - r - 6, r * 0.8, 0, TAU), '#CFCABE', '#B5B0A4', r * 0.12, r * 0.05, 3);
    x.fillStyle = SI; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.fillRect(cx + Math.cos(a) * r * 0.68 - 2, by - r - 6 + Math.sin(a) * r * 0.68 - 2, 4, 4); }
    pface(x, cx, by - r - 12, r / 62);
  }
  function shaker(x, cx, by, dark) {
    sp(x, () => { x.moveTo(cx - 20, by); x.lineTo(cx - 24, by - 64); x.quadraticCurveTo(cx, by - 92, cx + 24, by - 64); x.lineTo(cx + 20, by); x.closePath(); }, dark ? '#86817A' : '#BDB8AC', dark ? '#6A665E' : '#9C978B', 8, 0, 3);
    pface(x, cx, by - 50, 0.55);
  }
  function books(x, x0, by, n) { let bx = x0; const r = M.rng(n * 7 + x0); for (let i = 0; i < n; i++) { const w = 18 + r() * 12, h = 70 + r() * 30, c = ['#8E897E', '#706B62', '#A39E92', '#5F5B54'][i % 4]; sp(x, () => x.rect(bx, by - h, w, h), c, '#4C4943', 0, 0, 3); bx += w + 1; } }
  function table(x, cx, by, w, h) {
    sp(x, () => x.rect(cx - w / 2, by - h, w, 20), '#8E897E', '#6E6A61', 0, -8);
    for (const lx of [cx - w / 2 + 16, cx + w / 2 - 34]) sp(x, () => x.rect(lx, by - h + 20, 18, h - 20), '#7C776D', '#5F5B54', 6, 0, 3);
  }
  function lampT(x, cx, by) {
    sp(x, () => x.rect(cx - 6, by - 90, 12, 90), '#706B62', '#5F5B54', 3, 0, 3);
    sp(x, () => x.ellipse(cx, by, 32, 9, 0, 0, TAU), '#706B62', '#5F5B54', 4, 0, 3);
    sp(x, () => { x.moveTo(cx - 34, by - 90); x.lineTo(cx + 34, by - 90); x.lineTo(cx + 22, by - 150); x.lineTo(cx - 22, by - 150); x.closePath(); }, '#C9C4B8', '#A7A296', 14, 0);
  }
  function barrel(x, cx, by) {
    sp(x, () => { x.moveTo(cx - 50, by); x.quadraticCurveTo(cx - 64, by - 70, cx - 50, by - 140); x.lineTo(cx + 50, by - 140); x.quadraticCurveTo(cx + 64, by - 70, cx + 50, by); x.closePath(); }, '#8E897E', '#6E6A61', 22, 0);
    for (const yy of [by - 24, by - 116]) { x.beginPath(); x.moveTo(cx - 56, yy); x.lineTo(cx + 56, yy); x.lineWidth = 8; x.strokeStyle = '#4C4943'; x.stroke(); }
    for (const dx of [-22, 0, 22]) { x.beginPath(); x.moveTo(cx + dx, by - 136); x.quadraticCurveTo(cx + dx * 1.3, by - 70, cx + dx, by - 4); x.lineWidth = 2; x.strokeStyle = SI; x.stroke(); }
    sp(x, () => x.ellipse(cx, by - 140, 50, 12, 0, 0, TAU), '#A39E92', '#86817A', 8, 0, 3);
  }
  function crate(x, x0, by, s) {
    sp(x, () => x.rect(x0, by - s, s, s), '#9C978B', '#7C776D', s * 0.16, 0);
    x.beginPath(); x.moveTo(x0 + 6, by - 6); x.lineTo(x0 + s - 6, by - s + 6); x.moveTo(x0, by - s / 2); x.lineTo(x0 + s, by - s / 2); x.lineWidth = 3; x.strokeStyle = SI; x.stroke();
  }
  function hydrant(x, cx, by) {
    sp(x, () => x.rect(cx - 30, by - 14, 60, 14), '#827D72', '#6A665E', 6, 0, 3);
    sp(x, () => x.roundRect(cx - 22, by - 104, 44, 92, 6), '#A7A296', '#86817A', 12, 0);
    for (const d of [-1, 1]) sp(x, () => x.roundRect(cx + d * 30 - 9, by - 74, 18, 20, 4), '#8E897E', '#706B62', 3, 0, 3);
    sp(x, () => x.arc(cx, by - 104, 26, Math.PI, TAU), '#8E897E', '#706B62', 8, 0, 3);
    sp(x, () => x.rect(cx - 5, by - 140, 10, 14), '#706B62', '#5F5B54', 2, 0, 3);
    pface(x, cx, by - 82, 0.6);
  }
  function bin(x, cx, by) {
    sp(x, () => { x.moveTo(cx - 44, by - 120); x.lineTo(cx + 44, by - 120); x.lineTo(cx + 36, by); x.lineTo(cx - 36, by); x.closePath(); }, '#9C978B', '#7C776D', 18, 0);
    for (const dx of [-20, 0, 20]) { x.beginPath(); x.moveTo(cx + dx, by - 112); x.lineTo(cx + dx * 0.85, by - 8); x.lineWidth = 2; x.strokeStyle = SI; x.stroke(); }
    sp(x, () => x.ellipse(cx, by - 124, 52, 14, -0.18, 0, TAU), '#86817A', '#6A665E', 10, 0, 3);
    pface(x, cx, by - 74, 0.75);
  }
  function gramophone(x, cx, by) {
    sp(x, () => x.rect(cx - 70, by - 70, 140, 70), '#86817A', '#6A665E', 28, 0);
    sp(x, () => x.ellipse(cx, by - 74, 74, 14, 0, 0, TAU), '#706B62', '#5F5B54', 10, 0, 3);
    x.beginPath(); x.moveTo(cx + 30, by - 80); x.quadraticCurveTo(cx + 60, by - 150, cx + 20, by - 190); x.lineWidth = 10; x.strokeStyle = SI; x.stroke();
    sp(x, () => { x.moveTo(cx + 22, by - 186); x.quadraticCurveTo(cx - 20, by - 250, cx - 110, by - 300); x.quadraticCurveTo(cx - 80, by - 210, cx - 60, by - 130); x.quadraticCurveTo(cx - 10, by - 170, cx + 22, by - 186); x.closePath(); }, '#B5B0A4', '#938E83', -16, 10);
  }
  function trunk(x, x0, by) {
    sp(x, () => x.roundRect(x0, by - 120, 220, 120, 10), '#8E897E', '#6E6A61', 40, 0);
    sp(x, () => x.roundRect(x0 - 4, by - 132, 228, 30, 10), '#7C776D', '#5F5B54', 30, 0, 3);
    for (const sx of [x0 + 40, x0 + 162]) { sp(x, () => x.rect(sx, by - 132, 18, 132), '#5F5B54', '#4C4943', 4, 0, 3); }
    sp(x, () => x.roundRect(x0 + 96, by - 108, 28, 30, 4), '#B5B0A4', '#9C978B', 6, 0, 3);
    // top hat on the trunk
    sp(x, () => x.ellipse(x0 + 110, by - 136, 70, 12, 0, 0, TAU), '#4C4943', '#3A3732', 10, 0, 3);
    sp(x, () => x.rect(x0 + 70, by - 220, 80, 84), '#4C4943', '#3A3732', 18, 0, 3);
    x.fillStyle = '#9C978B'; x.fillRect(x0 + 70, by - 160, 80, 12);
  }
  function streetlamp(x, cx, by) {
    const hg = x.createRadialGradient(cx, by - 470, 10, cx, by - 470, 200); hg.addColorStop(0, 'rgba(225,220,208,0.42)'); hg.addColorStop(1, 'rgba(225,220,208,0)'); x.fillStyle = hg; x.fillRect(cx - 200, by - 670, 400, 400);
    sp(x, () => x.rect(cx - 9, by - 440, 18, 440), '#4C4943', '#3A3732', 5, 0, 3);
    sp(x, () => x.rect(cx - 26, by - 30, 52, 30), '#5F5B54', '#4C4943', 8, 0, 3);
    sp(x, () => { x.moveTo(cx - 34, by - 440); x.lineTo(cx + 34, by - 440); x.lineTo(cx + 24, by - 510); x.lineTo(cx - 24, by - 510); x.closePath(); }, '#DDD8CC', '#C6C1B5', 10, 0);
    sp(x, () => { x.moveTo(cx - 40, by - 510); x.lineTo(cx + 40, by - 510); x.lineTo(cx, by - 540); x.closePath(); }, '#4C4943', '#3A3732', 6, 0, 3);
  }
  function mailbox(x, cx, by) {
    sp(x, () => x.rect(cx - 8, by - 90, 16, 90), '#5F5B54', '#4C4943', 4, 0, 3);
    sp(x, () => { x.moveTo(cx - 50, by - 90); x.lineTo(cx - 50, by - 150); x.arc(cx, by - 150, 50, Math.PI, TAU); x.lineTo(cx + 50, by - 90); x.closePath(); }, '#9C978B', '#7C776D', 18, 0);
    sp(x, () => x.rect(cx + 50, by - 190, 8, 50), '#4C4943', '#3A3732', 0, 0, 3);
    pface(x, cx, by - 150, 0.85);
  }
  function fence(x, x0, x1, by) {
    x.fillStyle = '#7F7A70'; x.fillRect(x0, by - 70, x1 - x0, 12); x.fillRect(x0, by - 34, x1 - x0, 12);
    for (let fx = x0; fx < x1; fx += 36) sp(x, () => { x.moveTo(fx, by); x.lineTo(fx, by - 100); x.lineTo(fx + 12, by - 116); x.lineTo(fx + 24, by - 100); x.lineTo(fx + 24, by); x.closePath(); }, '#A39E92', '#86817A', 8, 0, 3);
  }
  const SETS = {};
  function build() {
    const w = GW, h = H;
    // parlour: patterned wallpaper, wainscot panels, window with curtains, checker floor
    SETS.parlour = mk(w, h, (x) => {
      x.fillStyle = '#A7A296'; x.fillRect(0, 0, w, h); wash(x, w, h, 3);
      x.fillStyle = 'rgba(70,66,58,0.16)'; for (let i = 0; i < 24; i++) { x.fillRect(i * 62, 0, 6, 640); x.fillRect(i * 62 + 14, 0, 2, 640); }
      x.fillStyle = 'rgba(245,240,228,0.22)'; for (let j = 0; j < 12; j++) for (let i = 0; i < 24; i++) { const cx = i * 62 + 39 + (j % 2) * 0, cy = 30 + j * 56; x.beginPath(); x.moveTo(cx, cy - 10); x.lineTo(cx + 7, cy); x.lineTo(cx, cy + 10); x.lineTo(cx - 7, cy); x.fill(); }
      // window (left) and framed picture (right)
      x.fillStyle = '#C9C4B8'; x.fillRect(90, 150, 260, 330); x.beginPath(); x.rect(90, 150, 260, 330); ol(x, 6);
      x.fillStyle = '#B5B0A4'; for (const [a, b] of [[90, 150], [220, 150], [90, 315], [220, 315]]) { x.fillRect(a + 10, b + 10, 110, 145); x.beginPath(); x.rect(a + 10, b + 10, 110, 145); ol(x, 3); }
      for (const s of [0, 1]) { x.fillStyle = '#E3DED3'; x.beginPath(); const cx = s ? 350 : 90; x.moveTo(cx - (s ? 40 : -40) * 0, 130); x.quadraticCurveTo(cx + (s ? 40 : -40), 300, cx + (s ? -10 : 10) + (s ? 50 : -50), 500); x.lineTo(cx + (s ? -60 : 60), 500); x.quadraticCurveTo(cx + (s ? -30 : 30), 300, cx + (s ? -70 : 70), 130); x.closePath(); x.fill(); ol(x, 3); }
      x.fillStyle = '#8C877C'; x.fillRect(60, 120, 320, 22); x.beginPath(); x.rect(60, 120, 320, 22); ol(x, 3);
      x.fillStyle = '#8F8A7F'; x.fillRect(1090, 190, 250, 200); x.beginPath(); x.rect(1090, 190, 250, 200); ol(x, 5); x.fillStyle = '#B9B4A8'; x.fillRect(1112, 212, 206, 156);
      x.fillStyle = '#9C978B'; x.beginPath(); x.moveTo(1112, 368); x.lineTo(1180, 270); x.lineTo(1230, 330); x.lineTo(1270, 290); x.lineTo(1318, 368); x.fill();
      // wainscot
      x.fillStyle = '#827D72'; x.fillRect(0, 610, w, 200); x.beginPath(); x.moveTo(0, 610); x.lineTo(w, 610); ol(x, 4);
      x.fillStyle = '#6F6A60'; x.fillRect(0, 600, w, 16);
      for (let i = 0; i < 9; i++) { x.beginPath(); x.rect(30 + i * 160, 640, 130, 140); x.fillStyle = '#8B867A'; x.fill(); ol(x, 3); }
      checker(x, w, h, 810, '#8E897E', '#5F5B54', 300);
      // left: side table with lamp and an alarm clock; right: wall shelf of jars and a pot, shakers on a stool
      table(x, 150, 900, 250, 190); lampT(x, 85, 710); clock(x, 200, 710, 54);
      shelf(x, 1150, 600, 280); jar(x, 1200, 600, 56, 84, true); jar(x, 1270, 600, 46, 62, false); pot(x, 1360, 600, 90, 58, true);
      books(x, 30, 600, 0); table(x, 1300, 905, 200, 140); shaker(x, 1260, 765, false); shaker(x, 1330, 765, true);
      finish(x, w, h, 7);
    });
    // stage: proscenium curtains, dark backdrop with a painted spot, floorboards, footlights
    SETS.stage = mk(w, h, (x) => {
      x.fillStyle = '#4C4943'; x.fillRect(0, 0, w, h); wash(x, w, h, 11);
      const sp = x.createRadialGradient(w / 2, 520, 40, w / 2, 520, 560); sp.addColorStop(0, 'rgba(200,195,184,0.42)'); sp.addColorStop(1, 'rgba(200,195,184,0)'); x.fillStyle = sp; x.fillRect(0, 0, w, h);
      // floorboards
      x.fillStyle = '#7A756B'; x.fillRect(0, 820, w, h - 820); x.beginPath(); x.moveTo(0, 820); x.lineTo(w, 820); ol(x, 4);
      for (let i = -12; i <= 12; i++) { x.beginPath(); x.moveTo(w / 2 + i * 70, 820); x.lineTo(w / 2 + i * 150, h); ol(x, 2); }
      for (const yy of [870, 940, 1030]) { x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy); ol(x, 1.5); }
      // curtains with folds
      for (const s of [0, 1]) {
        for (let i = 0; i < 6; i++) {
          const x0 = s ? w - 20 - (i + 1) * 34 : 20 + i * 34;
          x.fillStyle = i % 2 ? '#6B665D' : '#86817A'; x.beginPath(); x.moveTo(x0, 0); x.lineTo(x0 + 34, 0); x.quadraticCurveTo(x0 + 34 + (s ? -24 : 24) * (6 - i) / 6, 600, x0 + 34 + (s ? -10 : 10), 830); x.lineTo(x0 + (s ? -10 : 10), 830); x.quadraticCurveTo(x0 + (s ? -24 : 24) * (6 - i) / 6, 600, x0, 0); x.fill();
        }
        x.fillStyle = '#5A564F'; x.fillRect(s ? w - 20 : 0, 0, 20, 830);
        x.beginPath(); x.moveTo(s ? w - 224 : 224, 0); x.quadraticCurveTo(s ? w - 250 : 250, 600, s ? w - 238 : 238, 830); ol(x, 3);
      }
      // valance scallops
      x.fillStyle = '#5E5A52'; x.fillRect(0, 0, w, 60);
      for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(45 + i * 90, 60, 45, 0, Math.PI); x.fill(); x.beginPath(); x.arc(45 + i * 90, 60, 45, 0, Math.PI); ol(x, 3); }
      x.fillStyle = '#7C776D'; x.fillRect(0, 0, w, 16);
      // props on the boards in front of the curtains: a steamer trunk with a top hat, a gramophone
      trunk(x, 40, 905); gramophone(x, 1310, 905);
      finish(x, w, h, 13);
    });
    // brick street: brick wall, clapboard house, sidewalk
    SETS.brick = mk(w, h, (x) => {
      x.fillStyle = '#9A958A'; x.fillRect(0, 0, w, h); wash(x, w, h, 21);
      const r = M.rng(5);
      for (let j = 0; j < 22; j++) for (let i = -1; i < 22; i++) { const bx = i * 92 + (j % 2) * 46, by = j * 38; const v = r() * 22 | 0; x.fillStyle = `rgb(${120 + v},${116 + v},${108 + v})`; x.fillRect(bx + 3, by + 3, 86, 32); }
      // clapboard house front on the right
      x.fillStyle = '#B2ADA1'; x.fillRect(980, 140, 460, 720);
      for (let j = 0; j < 20; j++) { x.beginPath(); x.moveTo(980, 160 + j * 36); x.lineTo(1440, 160 + j * 36); ol(x, 2); x.fillStyle = 'rgba(60,56,50,0.12)'; x.fillRect(980, 160 + j * 36 - 6, 460, 6); }
      x.beginPath(); x.rect(980, 140, 460, 720); ol(x, 5);
      x.fillStyle = '#6E6A61'; x.fillRect(1100, 250, 160, 190); x.beginPath(); x.rect(1100, 250, 160, 190); ol(x, 5); x.beginPath(); x.moveTo(1180, 250); x.lineTo(1180, 440); x.moveTo(1100, 345); x.lineTo(1260, 345); ol(x, 4);
      // lamppost left
      x.fillStyle = '#5C5850'; x.fillRect(150, 300, 18, 540); x.beginPath(); x.rect(150, 300, 18, 540); ol(x, 3);
      x.fillStyle = '#C8C3B7'; x.beginPath(); x.moveTo(120, 300); x.lineTo(198, 300); x.lineTo(180, 220); x.lineTo(138, 220); x.closePath(); x.fill(); ol(x, 4);
      // sidewalk + street
      x.fillStyle = '#8A857A'; x.fillRect(0, 840, w, 60); x.beginPath(); x.moveTo(0, 840); x.lineTo(w, 840); ol(x, 4);
      for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(i * 130, 840); x.lineTo(i * 130 - 20, 900); ol(x, 2); }
      x.fillStyle = '#6A665E'; x.fillRect(0, 900, w, h - 900); x.beginPath(); x.moveTo(0, 900); x.lineTo(w, 900); ol(x, 4);
      // awning over the door, crates and a barrel on the left, hydrant and bin on the right
      sp(x, () => { x.moveTo(1000, 560); x.lineTo(1420, 560); x.lineTo(1440, 640); x.lineTo(980, 640); x.closePath(); }, '#B5B0A4', '#938E83', 0, 14);
      for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? 'rgba(60,56,50,0.35)' : 'rgba(0,0,0,0)'; x.fillRect(980 + i * 38.3, 600, 38.3, 40); }
      sp(x, () => x.rect(1080, 640, 200, 220), '#706B62', '#5F5B54', 30, 0);
      barrel(x, 80, 880); crate(x, 140, 880, 110); crate(x, 170, 770, 86);
      hydrant(x, 1240, 885); bin(x, 1360, 885);
      finish(x, w, h, 23);
    });
    // night street: mid-grey sky, moon, rooftops with lit windows, road
    SETS.night = mk(w, h, (x) => {
      x.fillStyle = '#5F5B54'; x.fillRect(0, 0, w, h); wash(x, w, h, 31);
      const r = M.rng(9);
      for (let i = 0; i < 60; i++) { const sx = r() * w, sy = r() * 380, ss = 3 + r() * 5; x.fillStyle = '#C9C4B8'; x.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, rr = k % 2 ? ss * 0.4 : ss; x.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } x.fill(); }
      const houses = [[0, 470, 260], [240, 420, 220], [440, 500, 260], [690, 440, 240], [920, 480, 230], [1140, 430, 300]];
      for (const [hx, hy, hw] of houses) {
        x.fillStyle = '#7F7A70'; x.fillRect(hx, hy, hw, 840 - hy);
        x.beginPath(); x.moveTo(hx - 14, hy); x.lineTo(hx + hw / 2, hy - 110); x.lineTo(hx + hw + 14, hy); x.closePath(); x.fillStyle = '#4E4A44'; x.fill(); ol(x, 4);
        x.beginPath(); x.rect(hx, hy, hw, 840 - hy); ol(x, 4);
        for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const lit = r() < 0.6; x.fillStyle = lit ? '#C2BDB1' : '#57534C'; const wx = hx + 30 + i * (hw - 110), wy = hy + 40 + j * 110; x.fillRect(wx, wy, 50, 66); x.beginPath(); x.rect(wx, wy, 50, 66); ol(x, 3); }
      }
      x.fillStyle = '#6E6A61'; x.fillRect(0, 840, w, h - 840); x.beginPath(); x.moveTo(0, 840); x.lineTo(w, 840); ol(x, 4);
      for (let i = 0; i < 10; i++) { x.fillStyle = '#9A958A'; x.fillRect(40 + i * 150, 960, 80, 10); }
      fence(x, 0, 300, 860); fence(x, 1150, 1440, 860); streetlamp(x, 110, 900); mailbox(x, 1320, 905);
      finish(x, w, h, 33);
    });
    // close-up wash for the call
    SETS.close = mk(w, h, (x) => {
      x.fillStyle = '#8F8A7F'; x.fillRect(0, 0, w, h); wash(x, w, h, 41);
      x.strokeStyle = 'rgba(60,56,50,0.22)'; x.lineWidth = 26; for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(w / 2, h * 0.78, 120 + i * 90, 0, TAU); x.stroke(); }
      finish(x, w, h, 43);
    });
    // gate overlay: pillarbox, rounded corners, soft inner shadow, strong vignette
    SETS.gate = mk(W, H, (x) => {
      x.fillStyle = '#000'; x.beginPath(); x.rect(0, 0, W, H); x.roundRect(GX, 0, GW, H, GR); x.fill('evenodd');
      x.save(); x.beginPath(); x.roundRect(GX, 0, GW, H, GR); x.clip();
      x.shadowColor = 'rgba(0,0,0,0.85)'; x.shadowBlur = 40; x.lineWidth = 40; x.strokeStyle = '#000'; x.beginPath(); x.roundRect(GX - 20, -20, GW + 40, H + 40, GR + 20); x.stroke();
      const v = x.createRadialGradient(W / 2, H / 2, H * 0.36, W / 2, H / 2, H * 0.92); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)'); x.fillStyle = v; x.fillRect(GX, 0, GW, H);
      x.restore();
    });
  }

  // ---------- lettering ----------
  // Shrikhand with heavy ink outline and ink drop shadow
  function letter(g, str, x, y, size, o = {}) {
    const face = o.face || P.white, out = o.outline ?? P.ink, sh = o.shadow === undefined ? P.ink : o.shadow;
    g.save(); g.font = M.font(size, SH, 400); g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    const d = size * 0.07;
    if (sh) { g.fillStyle = sh; g.strokeStyle = sh; g.lineWidth = size * (o.ow || 0.17); g.strokeText(str, x + d, y + d); g.fillText(str, x + d, y + d); }
    if (out) { g.strokeStyle = out; g.lineWidth = size * (o.ow || 0.17); g.strokeText(str, x, y); }
    g.fillStyle = face; g.fillText(str, x, y);
    g.restore();
  }
  // caps text that must fit maxW: shrink from size toward min, then wrap (never truncate); empty -> no lines
  function capsLines(g, str, maxW, size, min, o = {}) {
    const s0 = String(str || '').trim().toUpperCase(); if (!s0) return { size, lines: [] };
    const mo = { family: o.family || FR, weight: o.weight || 800, tracking: o.tracking ?? 0.14 };
    let sz = size; while (sz > min && M.measure(g, s0, { ...mo, size: sz }) > maxW) sz -= 1;
    return { size: sz, lines: M.wrap(g, s0, maxW, { ...mo, size: sz }) };
  }
  // Shrikhand display text: one row at up to max px (never below 90), else two or more rows at up to max2 px
  function bigRows(g, str, maxW, max, max2) {
    const s0 = String(str == null ? '' : str);
    const f = { family: SH, weight: 400 };
    const one = Math.min(max, M.fit(g, s0, maxW, f, 20, max));
    if (one >= 90) return { size: one, rows: [s0] };
    if (!s0.includes(' ')) return { size: Math.max(60, one), rows: [s0] };
    for (let sz = max2; sz >= 60; sz -= 4) { const r = M.wrap(g, s0, maxW, { ...f, size: sz }); if (r.length <= 2 && r.every((x) => M.measure(g, x, { ...f, size: sz }) <= maxW)) return { size: sz, rows: r }; }
    return { size: 60, rows: M.wrap(g, s0, maxW, { ...f, size: 60 }) };
  }
  function caps(g, str, x, y, size, col, o = {}) { M.text(g, str.toUpperCase(), x, y, { size, family: o.family || FR, weight: o.weight || 800, color: col, tracking: o.tracking ?? 0.14, align: o.align || 'center', style: o.style, stroke: o.stroke, lineWidth: o.lineWidth }); }
  // dark period plate with white double rule and dot-and-ring corners
  function plate(g, x, y, w, h, o = {}) {
    const fill = o.fill || P.plate, rule = o.rule || P.paper;
    g.save();
    if (o.drop !== false) { g.fillStyle = 'rgba(14,13,12,0.55)'; M.rr(g, x + 12, y + 14, w, h, 14); g.fill(); }
    M.rr(g, x, y, w, h, 14); g.fillStyle = fill; g.fill(); g.lineWidth = 5; g.strokeStyle = P.ink; g.stroke();
    const i1 = o.i1 ?? 12, i2 = o.i2 ?? 22;
    g.strokeStyle = rule; g.lineWidth = 3.5; M.rr(g, x + i1, y + i1, w - i1 * 2, h - i1 * 2, 8); g.stroke();
    g.lineWidth = 1.5; M.rr(g, x + i2, y + i2, w - i2 * 2, h - i2 * 2, 5); g.stroke();
    for (const [cx, cy] of [[x + i2, y + i2], [x + w - i2, y + i2], [x + i2, y + h - i2], [x + w - i2, y + h - i2]]) {
      g.fillStyle = fill; g.beginPath(); g.arc(cx, cy, 11, 0, TAU); g.fill();
      g.lineWidth = 2; g.strokeStyle = rule; g.beginPath(); g.arc(cx, cy, 9, 0, TAU); g.stroke();
      g.fillStyle = rule; g.beginPath(); g.arc(cx, cy, 3.5, 0, TAU); g.fill();
    }
    g.restore();
  }
  // the bouncing ball (the one accent)
  function ball(g, x, y, sq, o2) {
    g.save(); g.translate(x, y); g.scale(1 + sq * 0.35, 1 - sq * 0.3);
    const R = BR * (o2 || 1); g.fillStyle = 'rgba(14,13,12,0.45)'; g.beginPath(); g.arc(4, 5, R, 0, TAU); g.fill();
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.lineWidth = 5; g.strokeStyle = P.ink; g.stroke();
    g.fillStyle = P.pale; g.beginPath(); g.arc(4, 5, R * 0.48, 0.2, 1.6); g.lineTo(0, 0); g.fill();
    g.restore();
  }

  // ---------- singalong layout ----------
  const LAYC = {}, LH = 1.46, BR = 16, GHOST = '#949085';
  function lay(g, key, words, maxW, sizes, maxH = 9999) {
    if (LAYC[key]) return LAYC[key];
    let L = null, sz = sizes[sizes.length - 1];
    for (const s of sizes) { const l = M.layoutWords(g, words, { size: s, family: SH, weight: 400, maxW, lineH: LH, align: 'center' }); if (l.rows <= 3 && l.rows * s * LH <= maxH) { L = l; sz = s; break; } }
    // long lines (any content): keep stepping the size down, allowing more rows, until the block fits its card
    // (three rows at the smallest tuned size are kept as tuned, even if a little taller than maxH)
    if (!L) { const l = M.layoutWords(g, words, { size: sz, family: SH, weight: 400, maxW, lineH: LH, align: 'center' }); if (l.rows <= 3) L = l; }
    if (!L) for (let s = sz - 4; s >= 60; s -= 4) { const l = M.layoutWords(g, words, { size: s, family: SH, weight: 400, maxW, lineH: LH, align: 'center' }); if (l.rows <= 5 && l.rows * s * LH <= Math.min(maxH, 470)) { L = l; sz = s; break; } }
    if (!L) { sz = 60; L = M.layoutWords(g, words, { size: sz, family: SH, weight: 400, maxW, lineH: LH, align: 'center' }); }
    g.font = M.font(sz, SH, 400); L.forEach((w) => { const m = g.measureText(w.w); w.asc = m.actualBoundingBoxAscent; w.desc = Math.max(0, m.actualBoundingBoxDescent); });
    // one ball lane per row: above the tallest glyph of the row, below the lowest glyph (+outline+shadow) of the row above
    L.lanes = [];
    for (let r = 0; r < L.rows; r++) {
      const rw = L.filter((q) => q.row === r), pr = L.filter((q) => q.row === r - 1);
      if (!rw.length) { L.lanes.push(L.lanes[r - 1] || { y: 0, R: BR, hop: 40 }); continue; }
      const rowTop = Math.min(...rw.map((q) => q.y + sz * 0.86 - q.asc - sz * 0.09));
      const ceil = pr.length ? Math.max(...pr.map((q) => q.y + sz * 0.86 + q.desc + sz * 0.16)) : rowTop - 80;
      const R = M.clamp((rowTop - ceil - 4) / 2, 12, BR), y = rowTop - R - 3;
      L.lanes.push({ y, R, hop: pr.length ? Math.max(0, y - R - ceil - 2) : 46 });
    }
    L.size = sz; LAYC[key] = L; return L;
  }
  // words pop on their timestamp, the ball hops from word to word
  function singalong(g, line, cx, top, L, t, o = {}) {
    const S = L.size, lead = 0.06;
    let k = -1;
    L.forEach((w, i) => { if (t >= w.s - lead) k = i; });
    for (let i = 0; i < L.length; i++) {
      const w = L[i]; const lt = t - (w.s - lead);
      if (lt < 0) { letter(g, w.w, cx + w.x, top + w.y + S * 0.86, S, { face: GHOST, shadow: null, ow: 0.12 }); continue; }
      const p = M.sp(lt, 'snappy'), sq = (1 - p);
      const x = cx + w.x + w.width / 2, by = top + w.y + S * 0.86;
      g.save(); g.translate(x, by); g.scale(1 - sq * 0.25, 1 + sq * 0.35);
      letter(g, w.w, -w.width / 2, 0, S, o.letter || {});
      g.restore();
    }
    // ball path
    const pos = (i) => { const w = L[Math.max(0, Math.min(L.length - 1, i))], ln = L.lanes[w.row]; return [cx + w.x + w.width / 2, top + ln.y, ln.R, ln.hop]; };
    let bx, by, sq = 0, br = BR;
    if (k < 0) {
      const p1 = pos(0), p0 = [cx + L[0].x - 60, p1[1]];
      const t0 = Math.max(line.t0 - 0.3, L[0].s - lead - 0.5), u = M.clamp((t - t0) / (L[0].s - lead - t0));
      bx = M.lerp(p0[0], p1[0], u); by = M.lerp(p0[1], p1[1], u) - Math.sin(Math.PI * u) * p1[3]; br = p1[2];
    } else if (k < L.length - 1) {
      const a = pos(k), b = pos(k + 1), ta = L[k].s - lead, tb = L[k + 1].s - lead, u = M.clamp((t - ta) / Math.max(0.05, tb - ta));
      const hgt = Math.min(a[3], 30 + Math.abs(b[0] - a[0]) * 0.12);
      if (L[k].row === L[k + 1].row) { bx = M.lerp(a[0], b[0], u); by = M.lerp(a[1], b[1], u) - Math.sin(Math.PI * u) * hgt; br = a[2]; }
      else {
        // carriage return: hop off the end of the row, drop beside it, roll back along the gap above the next row
        const rw = L.filter((q) => q.row === L[k].row), xe = cx + rw[rw.length - 1].x + rw[rw.length - 1].width + 46;
        if (u < 0.3) { const v = u / 0.3; bx = M.lerp(a[0], xe, v); by = a[1] - Math.sin(Math.PI * v) * Math.min(40, a[3]); br = a[2]; }
        else if (u < 0.45) { const v = (u - 0.3) / 0.15; bx = xe; by = M.lerp(a[1], b[1], v * v); br = M.lerp(a[2], b[2], v); }
        else { const v = M.ease.inOutSine((u - 0.45) / 0.55); bx = M.lerp(xe, b[0], v); by = b[1]; br = b[2]; }
      }
      sq = Math.max(0, 1 - u / 0.12) * (1 - Math.min(1, (t - ta) / 0.12));
    } else {
      const a = pos(k); bx = a[0]; by = a[1] - (1 - Math.abs(Math.cos(Math.PI * F.ph))) * Math.min(26, a[3]); sq = F.beat * 0.6; br = a[2];
    }
    ball(g, bx, by, sq, br / BR);
    F.ballX = bx; F.ballY = by;
  }

  // ---------- cast staging ----------
  const look = (x, y) => [M.clamp((F.ballX - x) / 400, -1, 1), M.clamp((F.ballY - y) / 300, -1, 0.3)];
  function trio(g, k, move, amp, o = {}) {
    const xs = o.xs || [560, 960, 1360], types = o.types || ['radio', 'drum', 'cab'];
    types.forEach((ty, i) => toon(g, { type: ty, x: xs[i], y: o.floor || FLOOR, k, move: Array.isArray(move) ? move[i] : move, amp, look: look(xs[i], 650), mouth: o.mouth, open: o.open }));
  }
  function staging(g, cue, li, line, t, sec, rows) {
    const k = rows >= 3 ? 0.6 : 0.84;
    const ltl = t - line.t0, dl = line.t1 - line.t0;
    if (sec === 'chorus' || sec === 'outro') {
      const op = 0.35 + F.beat * 0.6, v = (li + (HEROC.indexOf(cue) > 0 ? 1 : 0)) % 3;
      if (HEROC.length > 1 && cue === HEROC[HEROC.length - 1]) { trio(g, 0.86, 'bow', 0.1, { mouth: 'grin', open: op }); return; }
      if (v === 0) trio(g, 0.86, 'kick', 0.12, { mouth: 'grin', open: op });
      else if (v === 1) trio(g, 0.86, ['pump', 'drum', 'pump'], 0.12, { mouth: 'grin', open: op, xs: [580, 960, 1340] });
      else { const px = M.lerp(-50, 50, M.clamp(ltl / Math.max(1, dl))); trio(g, 0.8, 'walk', 0.1, { mouth: 'grin', open: op, xs: [600 + px, 960 + px, 1320 + px], types: ['drum', 'cab', 'radio'] }); }
      return;
    }
    if (sec === 'bridge') {
      const v = li % 2;
      if (v === 0) { toon(g, { type: 'radio', x: 700, y: FLOOR, k: 0.78, move: 'sway', amp: 0.05, look: look(700, 650), mouth: 'smile' }); toon(g, { type: 'cab', x: 1220, y: FLOOR, k: 0.78, flip: true, move: 'sway', amp: 0.05, look: look(1220, 650), mouth: 'smile' }); }
      else toon(g, { type: 'drum', x: M.lerp(660, 1260, M.clamp(ltl / Math.max(1, dl))), y: FLOOR, k: 0.95, move: 'walk', amp: 0.05, look: look(960, 650), mouth: 'smile' });
      return;
    }
    const v = (li + (sec === 'pre' ? 1 : 0) + (cue.t0 > HERO_T ? 2 : 0)) % 4;
    if (v === 0) trio(g, k, 'pump', 0.065);
    else if (v === 1) toon(g, { type: 'drum', x: M.lerp(640, 1280, M.clamp(ltl / Math.max(1, dl))), y: FLOOR, k: k * 1.1, move: 'walk', amp: 0.05, look: look(960, 640) });
    else if (v === 2) { const ev = ((F.n % 2) + 2) % 2 === 0; toon(g, { type: 'radio', x: 640, y: FLOOR, k, move: ev ? 'wave' : 'sway', amp: 0.07, look: look(640, 640) }); toon(g, { type: 'cab', x: 1280, y: FLOOR, k, flip: true, move: ev ? 'sway' : 'wave', amp: 0.07, look: look(1280, 640) }); }
    else toon(g, { type: 'drum', x: 960, y: FLOOR, k: k * 1.15, move: 'drum', amp: 0.06, look: look(960, 640) });
  }

  // ---------- scene state per cue ----------
  function setFor(cue, t) {
    if (!cue) return 'stage';
    if (cue.type === 'title' || cue.type === 'cta' || cue.type === 'facts') return 'stage';
    if (cue.type === 'fact') return CUES.filter((c) => c.type === 'fact').indexOf(cue) % 2 ? 'brick' : 'parlour';
    const s = cue.section;
    if (s === 'chorus' || s === 'outro') return 'stage';
    if (s === 'pre') return 'brick';
    if (s === 'bridge') return 'night';
    if (s === 'call') return 'close';
    if (cue.t0 > HERO_T) { const li = M.lineAt(cue, t); return li % 2 ? 'brick' : 'parlour'; }
    return 'parlour';
  }

  window.STYLE = {
    name: 'rubberhose',
    fonts: ['400 120px "Shrikhand"', '800 40px "Fraunces"', '600 40px "Fraunces"', '700 40px "Cormorant Garamond"', '600 40px "Cormorant Garamond"'],
    bg(g, c) {
      if (!SETS.gate) build();
      const t = c.t;
      F.t = t; F.tq = Math.floor(t * 12) / 12; F.drw = Math.floor(t * 12) % 3;
      const bp = beatPhase(F.tq); F.ph = bp.ph; F.n = bp.n;
      F.beat = M.pulse(F.tq, B, 7); F.down = M.pulse(F.tq, DB, 4.5);
      F.ballX = 960; F.ballY = 300; F.irisX = 960; F.irisY = 540;
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      // gate weave + jump on every cut
      const cut = CUTS[Math.max(0, M.lastOf(CUTS, t))];
      const jump = t - cut < 0.085 && t > 0.1 ? 7 : 0;
      const rare = M.hash(Math.floor(t * 0.5) * 3.1) < 0.12 && M.fract(t * 0.5) < 0.04 ? 5 : 0;
      const dx = M.noise(t * 0.8, 3) * 1.2, dy = M.noise(t * 0.9, 7) * 1.2 + jump + rare;
      g.setTransform(1, 0, 0, 1, dx, dy);
      const set = SETS[setFor(c.cue, t)];
      const sec = c.cue && c.cue.section;
      // the whole world squashes around the floor line in choruses
      const world = (sec === 'chorus' || sec === 'outro' || (c.cue && c.cue.type === 'cta')) ? 0.022 : 0;
      const sy = 1 + world * Math.cos(TAU * F.ph), sx = 1 - world * 0.6 * Math.cos(TAU * F.ph);
      g.save(); g.translate(W / 2, FLOOR); g.scale(sx, sy); g.translate(-W / 2, -FLOOR);
      g.drawImage(set, GX, 0);
      g.restore();
      // footlights on the stage set brighten on each beat
      if (set === SETS.stage) {
        for (let i = 0; i < 9; i++) { const fx = GX + 120 + i * 150, on = 0.55 + 0.45 * F.beat; g.fillStyle = `rgba(222,218,208,${on})`; g.beginPath(); g.arc(fx, 1062, 34, Math.PI, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = P.ink; g.stroke(); }
      }
      // no cue on screen (before the first cue, or a gap between cues): the cast keeps the stage; before the
      // first cue the film's own title stands over them, so frame 0 is already a finished title card
      if (!c.cue) {
        if (FILM_TITLE && (!CUES.length || t < CUES[0].t0 + 0.01)) window.STYLE.cues.title(g, { type: 'title', t0: 0.0001, t1: 1, text: FILM_TITLE }, { ...c, lt: 9, dur: 1, u: 1 });
        else trio(g, 0.78, ['wave', 'drum', 'wave'], 0.07, { xs: [560, 960, 1360] });
      }
    },
    cues: {
      title(g, cue, c) {
        const t = c.t, lt = c.lt;
        trio(g, 0.78, cue.t0 < 1 ? ['wave', 'drum', 'wave'] : 'pump', 0.07, { xs: [560, 960, 1360] });
        const first = cue.t0 < 1;
        const pin = first ? 1 : M.sp(lt, 'snappy');
        // title wraps to <= 2 rows; letters hop in a travelling wave on downbeats
        const key = 'T' + cue.t0;
        let rows = LAYC[key], size = LAYC[key + 's'];
        if (!rows) {
          const txt = cue.text || FILM_TITLE;
          for (size = 190; size >= 96; size -= 6) { g.font = M.font(size, SH, 400); rows = M.wrap(g, txt, 1240, { size, family: SH, weight: 400 }); if (rows.length <= 2) break; }
          // long titles: smaller, up to four rows, as long as the whole block stays above the cast
          if (rows.length > 2) for (size = 92; size >= 64; size -= 4) { rows = M.wrap(g, txt, 1240, { size, family: SH, weight: 400 }); if (rows.length <= 4 && rows.length * size * 1.1 <= 380) break; }
          // kicker and sub wrap inside the 4:3 stage's safe area (not the 1920 canvas)
          const K = capsLines(g, cue.kicker, 1120, 36, 24, { tracking: 0.2 }), Sb = capsLines(g, cue.sub, 1120, 34, 24, { tracking: 0.12, weight: 700 });
          let y0 = rows.length > 1 ? 330 : 400;
          const top = () => y0 - size * 0.95 - (K.lines.length - 1) * K.size * 1.3 - K.size;
          const bot = () => y0 + (rows.length - 1) * size * 1.1 + (Sb.lines.length ? 92 + (Sb.lines.length - 1) * Sb.size * 1.3 : size * 0.3);
          // the sub stays above the cast's raised gloves and the gramophone horn
          if (bot() > 600) y0 -= bot() - 600;
          if (top() < 110) y0 += 110 - top();
          LAYC[key] = rows; LAYC[key + 's'] = size; LAYC[key + 'y'] = y0; LAYC[key + 'k'] = K; LAYC[key + 'b'] = Sb;
        }
        const y0 = LAYC[key + 'y'], KL = LAYC[key + 'k'], SL = LAYC[key + 'b'];
        KL.lines.forEach((l, i) => caps(g, l, 960, y0 - size * 0.95 - (KL.lines.length - 1 - i) * KL.size * 1.3, KL.size, P.paper, { tracking: 0.2, stroke: P.ink, lineWidth: KL.size * 0.24 }));
        const dLast = DB[Math.max(0, M.lastOf(DB, t))] || 0;
        rows.forEach((r, ri) => {
          g.font = M.font(size, SH, 400); const rw = g.measureText(r).width; let x = 960 - rw / 2;
          for (let i = 0; i < r.length; i++) {
            const ch = r[i]; const cw = (g.font = M.font(size, SH, 400), g.measureText(ch).width);
            const li = first ? 1 : M.sp(lt - 0.05 - i * 0.025 - ri * 0.08, 'snappy');
            const hop = Math.max(0, Math.sin(Math.PI * M.clamp((t - dLast - i * 0.018) / 0.2))) * 10;
            if (li > 0.01) { g.save(); g.translate(x + cw / 2, y0 + ri * size * 1.1 - hop); g.scale(1, M.lerp(0.2, 1, Math.min(1.2, li))); letter(g, ch, -cw / 2, 0, size); g.restore(); }
            x += cw;
          }
        });
        SL.lines.forEach((l, i) => caps(g, l, 960, y0 + (rows.length - 1) * size * 1.1 + 92 + i * SL.size * 1.3, SL.size, P.paper, { tracking: 0.12, weight: 700, stroke: P.ink, lineWidth: SL.size * 0.24 }));
        void pin;
      },
      lyric(g, cue, c) {
        const t = c.t, li = M.lineAt(cue, t), line = cue.lines[li];
        if (!line || !line.words || !line.words.length) return;
        const sec = cue.section || 'verse';
        const hero = sec === 'chorus' || sec === 'outro';
        const ltl = t - line.t0;
        if (sec === 'call') {
          // hard cut to a face close-up: the drum leans into camera and waves
          const L = lay(g, 'L' + cue.t0 + '_' + li, line.words, 1240, [150, 140, 130, 120, 112]);
          toon(g, { free: true, type: 'drum', x: 960, y: 1330, k: 2.3, move: 'wave', amp: 0.05, look: [M.clamp((F.ballX - 960) / 600, -1, 1), -0.8], mouth: 'o', open: 0.3 + F.beat * 0.6 });
          singalong(g, line, 960, 140, L, t);
          return;
        }
        const sizes = hero ? [176, 164, 150, 140, 128, 120, 114, 110] : [128, 120, 114, 110];
        const maxW = hero ? 1280 : 1180;
        const L = lay(g, 'L' + cue.t0 + '_' + li, line.words, maxW, sizes, 470);
        const rows = L.rows, S = L.size, th = rows * S * LH;
        staging(g, cue, li, line, t, sec, rows);
        if (hero) {
          const top = Math.max(150, 320 - th / 2);
          singalong(g, line, 960, top, L, t);
          return;
        }
        if (sec === 'bridge') {
          // hanging sign on two ropes, settles quickly after the cut
          const ph = Math.max(0, 1 - ltl / 0.4), rot = 0.05 * ph * Math.cos(ltl * 22);
          const w = Math.min(1280, Math.max(...Array.from({ length: rows }, (_, r) => { const rw = L.filter((q) => q.row === r); return rw.length ? rw[rw.length - 1].x + rw[rw.length - 1].width - rw[0].x : 0; })) + 140);
          const hh = th + 100, top = 120;
          g.save(); g.translate(960, 40); g.rotate(rot); g.translate(-960, -40);
          g.strokeStyle = P.ink; g.lineWidth = 6; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(960 + sx * (w / 2 - 70), 0); g.lineTo(960 + sx * (w / 2 - 70), top); g.stroke(); }
          ink(g, rrP(960 - w / 2, top, w, hh, 18), P.pale, 600);
          g.save(); M.rr(g, 960 - w / 2, top, w, hh, 18); g.clip(); g.fillStyle = P.light; for (let i = 0; i < 5; i++) g.fillRect(960 - w / 2, top + hh * (0.2 + i * 0.2), w, 3); g.restore();
          singalong(g, line, 960, top + 62, L, t);
          g.restore();
          return;
        }
        // verse: dark title-card plate; pre: the same card on a window-shade roller that unrolls on each line
        const w = 1320, hh = th + 104, top = rows >= 3 ? 100 : 112;
        let f = 1;
        if (sec === 'pre') f = M.ease.outQuint(M.clamp(ltl / 0.28));
        if (sec === 'pre') {
          g.save(); g.beginPath(); g.rect(0, top, W, hh * f + 2); g.clip();
          plate(g, 960 - w / 2, top, w, hh);
          singalong(g, line, 960, top + 58, L, t);
          g.restore();
          // roller and pull ring
          ink(g, rrP(960 - w / 2 - 30, top - 30, w + 60, 38, 19), P.dmid, 700);
          const ry = top + hh * f;
          g.strokeStyle = P.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(960, ry); g.lineTo(960, ry + 26); g.stroke();
          g.beginPath(); g.arc(960, ry + 40, 14, 0, TAU); g.lineWidth = 6; g.strokeStyle = P.ink; g.stroke(); g.lineWidth = 3; g.strokeStyle = P.pale; g.stroke();
        } else {
          plate(g, 960 - w / 2, top, w, hh);
          singalong(g, line, 960, top + 58, L, t);
        }
      },
      fact(g, cue, c) {
        const lt = c.lt, idx = CUES.filter((q) => q.type === 'fact').indexOf(cue);
        const types = ['radio', 'cab', 'drum'];
        const ty = types[idx % 3];
        const pIn = M.sp(lt - 0.08, 'playful'), pOut = M.ease.inExpo(M.map(lt, c.dur - 0.22, c.dur));
        const cw = 1080, ch = 470, cx = 960, top = 120 + (1 - Math.min(1, pIn)) * 120 + pOut * 700;
        // the character holds the placard up with both gloves
        const hold = [[cx - 300, top + ch + 4], [cx + 300, top + ch + 4]];
        toon(g, { type: ty, x: 960, y: FLOOR, k: 0.86, move: 'hold', hold, amp: 0.05, look: [0, -1], mouth: 'grin', open: 0.3 + F.beat * 0.5 });
        g.save();
        g.translate(cx, top + ch); g.scale(1, M.clamp(0.6 + 0.4 * pIn, 0, 1.08)); g.translate(-cx, -(top + ch));
        // placard: character-white card, ink outline, form shadow band, ink double rule
        g.fillStyle = 'rgba(14,13,12,0.5)'; M.rr(g, cx - cw / 2 + 14, top + 16, cw, ch, 12); g.fill();
        KK = 1; shaded(g, rrP(cx - cw / 2, top, cw, ch, 12), P.white, P.pale, 18, 14, 800);
        plate(g, cx - cw / 2 + 16, top + 16, cw - 32, ch - 32, { fill: 'rgba(0,0,0,0)', rule: P.ink, drop: false, i1: 6, i2: 16 });
        const K = capsLines(g, cue.kicker, 940, 32, 22, { tracking: 0.22 });
        if (K.lines.length) caps(g, K.lines.join(' '), cx, top + 92, K.size, P.deep, { tracking: 0.22 });
        const BG = bigRows(g, cue.big || cue.text, 840, 200, 100), bs = BG.size;
        BG.rows.forEach((r, i) => letter(g, r, cx, top + 120 + bs * 0.9 + i * bs * 1.05, bs, { align: 'center', ow: 0.13 }));
        let ls = 46; g.font = M.font(ls, CG, 700); let lines = M.wrap(g, cue.label || '', 900, { size: ls, family: CG, weight: 700 });
        if (lines.length > 2) { ls = 38; lines = M.wrap(g, cue.label || '', 940, { size: ls, family: CG, weight: 700 }); }
        let y = top + 120 + bs * 0.9 + (BG.rows.length - 1) * bs * 1.05 + 74;
        for (const l of lines.slice(0, 3)) { M.text(g, l, cx, y, { size: ls, family: CG, weight: 700, color: P.ink, align: 'center' }); y += ls + 4; }
        if (cue.note && lines.length < 2) caps(g, cue.note, cx, y + 8, 26, P.dark, { tracking: 0.16, weight: 700 });
        g.restore();
      },
      facts(g, cue, c) {
        const t = c.t;
        toon(g, { type: 'drum', x: 960, y: FLOOR, k: 0.95, move: 'drum', amp: 0.08, look: [0, -1], mouth: 'grin' });
        const items = cue.items; let k = 0; items.forEach((it, i) => { if (t >= it.t - 0.05) k = i; });
        const it = items[k], nx = items[k + 1];
        const down = k === 0 ? M.ease.outQuint(M.clamp((t - cue.t0) / 0.22)) : M.ease.outQuint(M.clamp((t - (it.t - 0.05)) / 0.18));
        const up = nx ? M.ease.inExpo(M.clamp((t - (nx.t - 0.16)) / 0.11)) : 0;
        const f = Math.min(down, 1 - up);
        const w = 1240, hh = 440, top = 150;
        g.save(); g.beginPath(); g.rect(0, top, W, hh * f + 2); g.clip();
        plate(g, 960 - w / 2, top, w, hh);
        const BG = bigRows(g, it.big, 1000, 210, 100), bs = BG.size;
        BG.rows.forEach((r, i) => letter(g, r, 960, top + 90 + bs * 0.85 + i * bs * 1.05, bs, { align: 'center', shadow: P.dmid }));
        const IL = capsLines(g, it.label, 1100, 42, 26, { tracking: 0.16 });
        IL.lines.forEach((l, i) => caps(g, l, 960, top + hh - 70 - (IL.lines.length - 1 - i) * IL.size * 1.25, IL.size, P.paper, { tracking: 0.16 }));
        g.restore();
        ink(g, rrP(960 - w / 2 - 30, top - 34, w + 60, 46, 23), P.dmid, 900);
        const FK = capsLines(g, cue.kicker, w - 60, 26, 18, { tracking: 0.3 });
        if (FK.lines.length) caps(g, FK.lines.join(' '), 960, top - 2, FK.size, P.white, { tracking: 0.3 });
        const ry = top + hh * f;
        g.strokeStyle = P.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(960, ry); g.lineTo(960, ry + 24); g.stroke();
        g.beginPath(); g.arc(960, ry + 38, 14, 0, TAU); g.lineWidth = 6; g.stroke(); g.lineWidth = 3; g.strokeStyle = P.pale; g.stroke();
      },
      caption(g, cue, c) {
        // period title card: pops on and off, no fades
        const C = capsLines(g, cue.text, 1280, 34, 26, { family: CG, weight: 700, tracking: 0.06 });
        if (!C.lines.length) return;
        const s = C.size, lh = s * 1.3;
        const tw = Math.max(...C.lines.map((l) => M.measure(g, l, { size: s, family: CG, weight: 700, tracking: 0.06 })));
        const w = Math.min(1340, tw + 120), h = 84 + (C.lines.length - 1) * lh, x = 960 - w / 2, y = 984 - h;
        plate(g, x, y, w, h, { i1: 8, i2: 15 });
        F.capBox = [x - 12, y - 12, x + w + 24, y + h + 26];   // film dust keeps off the caption plate (a speck there reads as the ball)
        C.lines.forEach((l, i) => M.text(g, l, 960, y + 42 + s * 0.34 + i * lh, { size: s, family: CG, weight: 700, color: P.white, tracking: 0.06, align: 'center' }));
        void c;
      },
      cta(g, cue, c) {
        const t = c.t, lt = c.lt;
        F.irisX = 1400; F.irisY = FLOOR - 120;   // the closing iris lands on the drum
        toon(g, { free: true, type: 'drum', x: 1400, y: FLOOR, k: 0.66, move: M.fract(t / 4) < 0.5 ? 'point' : 'wave', flip: true, amp: 0.07, look: [-1, -0.3], mouth: 'grin' });
        const pin = M.sp(lt - 0.1, 'snappy');
        const x = 300, w = 940, top = 112, hh = 820;
        g.save(); g.translate(x + w / 2, top); g.scale(1, Math.min(1.04, pin)); g.translate(-(x + w / 2), -top);
        plate(g, x, top, w, hh);
        const cx = x + w / 2;
        const CK = capsLines(g, cue.kicker, 840, 24, 18, { tracking: 0.05 });
        CK.lines.forEach((l, i) => caps(g, l, cx, top + 86 + i * CK.size * 1.3, CK.size, P.paper, { tracking: 0.05 }));
        const ck = 'C' + cue.t0;
        let rows = LAYC[ck], size = LAYC[ck + 's'];
        if (!rows) {
          // an end card without its own words falls back to the film's title
          const parts = String(cue.text || cue.big || FILM_TITLE || '').split('|').map((p) => p.trim()).filter(Boolean);
          const fitRows = (sz) => { const r = []; for (const p of parts) r.push(...M.wrap(g, p, 820, { size: sz, family: SH, weight: 400 })); return r; };
          for (size = 150; size >= 90; size -= 4) { rows = fitRows(size); if (rows.length <= 3) break; }
          if (rows.length > 3) for (size = 86; size >= 60; size -= 4) { rows = fitRows(size); if (rows.length <= 4 && rows.every((r) => M.measure(g, r, { size, family: SH, weight: 400 }) <= 840)) break; }
          LAYC[ck] = rows; LAYC[ck + 's'] = size;
        }
        // content block (title rows, date ticket, sub) sits at its tuned offset, or lower to stay centred when it is short
        const hasDate = !!String(cue.date || '').trim();
        g.font = M.font(32, CG, 700); const sl = M.wrap(g, cue.sub || '', 820, { size: 32, family: CG, weight: 700 });
        const blockH = rows.length * size * 1.06 + (hasDate ? 170 : 0) + sl.length * 40;
        const off = Math.max(150 + (CK.lines.length - 1) * CK.size * 1.3, (hh - blockH) / 2);
        const dLast = DB[Math.max(0, M.lastOf(DB, t))] || 0;
        rows.forEach((r, ri) => {
          const hop = Math.max(0, Math.sin(Math.PI * M.clamp((t - dLast - ri * 0.05) / 0.22))) * 8;
          letter(g, r, cx, top + off + size * 0.86 + ri * size * 1.06 - hop, size, { align: 'center', shadow: P.dmid });
        });
        let y = top + off + rows.length * size * 1.06 + 30;
        // the date ticket: where the ball lands
        const bu = 1 - Math.abs(Math.cos(Math.PI * F.ph));
        if (hasDate) {
          const dt = String(cue.date).toUpperCase(), ds = capsLines(g, dt, 760, 48, 30, { weight: 900, tracking: 0.06 }).size;
          const dw = M.measure(g, dt, { size: ds, family: FR, weight: 900, tracking: 0.06 }) + 90;
          const dIn = M.sp(lt - 0.6, 'playful');
          g.save(); g.translate(cx, y + 50); g.scale(Math.min(1.1, dIn), Math.min(1.1, dIn));
          KK = 1; shaded(g, rrP(-dw / 2, -46, dw, 92, 46), P.white, P.pale, 8, 8, 950);
          M.text(g, dt, 0, ds * 0.36, { size: ds, family: FR, weight: 900, color: P.ink, tracking: 0.06, align: 'center' });
          g.restore();
          // ball hops on the ticket on every beat
          if (lt > 0.9) ball(g, cx + dw / 2 - 10, y - 18 - bu * 40, F.beat * 0.7, 1.2);
          y += 140;
        } else {
          // no date: the ball hops beside the last title row instead
          g.font = M.font(size, SH, 400); const lw = g.measureText(rows[rows.length - 1] || '').width;
          if (lt > 0.9) ball(g, Math.min(x + w - 50, cx + lw / 2 + 44), y - 30 - size * 0.2 - size * 0.45 - bu * 40, F.beat * 0.7, 1.2);
          y += 10;
        }
        sl.forEach((l, i) => M.text(g, l, cx, y + i * 40, { size: 32, family: CG, weight: 700, color: P.paper, align: 'center' }));
        g.restore();
      },
    },
    post(g, c) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      const t = c.t, f24 = Math.floor(t * 24);
      // iris in on scene changes (title 2, facts, call, end card); iris out at the very end
      let r = 2000;
      const cu = c.cue;
      if (cu && cu.t0 > 1 && (cu.type === 'title' || cu.type === 'fact' || cu.type === 'facts' || cu.type === 'cta' || cu.section === 'call')) {
        const lt = t - cu.t0; if (lt < 0.5) r = M.lerp(0, 1100, M.ease.outQuint(M.clamp(lt / 0.42)));
      }
      // iris out at the end of the film: closes onto a small hole and holds it, then snaps shut on the last frames
      const tE = DUR - 1.1;
      if (t > tE) r = Math.min(r, M.lerp(1100, 150, M.ease.inOutCubic(M.clamp((t - tE) / 0.7))));
      if (t > DUR - 0.12) r = Math.min(r, M.lerp(150, 0, M.clamp((t - (DUR - 0.12)) / 0.1)));
      // the iris centre glides from frame centre to the end card's focus as it closes
      const iu = t > tE ? M.ease.inOutCubic(M.clamp((t - tE) / 0.7)) : 0, icx = M.lerp(960, F.irisX, iu), icy = M.lerp(540, F.irisY, iu);
      if (r < 1100) { g.fillStyle = '#000'; g.beginPath(); g.rect(0, 0, W, H); g.arc(icx, icy, Math.max(0.1, r), 0, TAU, true); g.fill('evenodd'); if (r > 2) { g.lineWidth = 6; g.strokeStyle = P.ink; g.beginPath(); g.arc(icx, icy, r, 0, TAU); g.stroke(); } }
      // film damage: flicker, scratches, dust, hair
      const fl = (M.hash(f24 * 1.31) - 0.5) * 0.08;
      g.fillStyle = fl > 0 ? `rgba(255,252,244,${fl * 0.6})` : `rgba(0,0,0,${-fl})`; g.fillRect(GX, 0, GW, H);
      const seg = Math.floor(t * 24 / 20);
      const ns = Math.floor(M.hash(seg * 2.7) * 4);
      for (let i = 0; i < ns; i++) {
        const x0 = GX + 60 + M.hash(seg * 5.1 + i * 13.7) * (GW - 120) + (t * 24 - seg * 20) * (M.hash(i + seg) - 0.5) * 2;
        g.strokeStyle = M.hash(seg + i * 3.3) < 0.5 ? 'rgba(235,230,220,0.28)' : 'rgba(10,9,8,0.3)'; g.lineWidth = 1.2 + M.hash(i * 9 + seg) * 1.4;
        g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + (M.hash(f24 + i) - 0.5) * 3, H); g.stroke();
      }
      const nd = 3 + Math.floor(M.hash(f24 * 0.77) * 6), cb = F.capBox; F.capBox = null;
      for (let i = 0; i < nd; i++) {
        const x = GX + M.hash(f24 * 3.1 + i * 7.7) * GW, y = M.hash(f24 * 5.3 + i * 2.9) * H, s = 1.5 + M.hash(f24 + i * 4.4) * 3.5;
        if (cb && x > cb[0] && x < cb[2] && y > cb[1] && y < cb[3]) continue;
        g.fillStyle = M.hash(f24 * 1.9 + i) < 0.7 ? 'rgba(12,11,10,0.75)' : 'rgba(245,240,230,0.7)';
        g.beginPath(); g.ellipse(x, y, s, s * (0.6 + M.hash(i + f24 * 2) * 0.6), i, 0, TAU); g.fill();
      }
      if (M.hash(Math.floor(t * 24 / 3) * 4.4) < 0.08) {
        const hx = GX + 200 + M.hash(f24 * 0.3) * (GW - 400), hy = 150 + M.hash(f24 * 0.7) * 700;
        g.strokeStyle = 'rgba(12,11,10,0.6)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(hx, hy); g.bezierCurveTo(hx + 40, hy - 30, hx + 10, hy + 60, hx + 70, hy + 40); g.bezierCurveTo(hx + 110, hy + 30, hx + 90, hy - 20, hx + 130, hy + 10); g.stroke();
      }
      M.grain(g, W, H, f24, 0.05);
      g.drawImage(SETS.gate, 0, 0);
    },
  };
})();
