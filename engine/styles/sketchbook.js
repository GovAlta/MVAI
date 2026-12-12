/* STYLE: sketchbook — graphite on a dot-grid notebook page, one terracotta accent.
 * Paper F2EAD8, ink 2A2420, graphite 6F6A63, terracotta D97757 (the hero word only, as a colour wash).
 * Every element is drawn in order: pencil construction lines first, then ink, then a terracotta wash.
 * Lines boil on twos (seeded tremor reseeds every 1/12 s). Type: Patrick Hand (lyrics), Caveat (notes),
 * Permanent Marker (hero: titles, chorus, numbers). Type itself never jitters, so the line being read is still.
 * Source: cth9191/animate styles/sketchbook (palette, pen model, page, order of drawing).
 */
(function () {
  const SK = { paper: '#F2EAD8', ink: '#2A2420', graph: '#6F6A63', graphL: '#9A948B', terra: '#D97757', sheet: '#FFFDF6' };
  const HANDF = 'Patrick Hand', NOTE = 'Caveat', HERO = 'Permanent Marker';
  const MARGIN = 96, PAD = 70, TAU = Math.PI * 2;
  const HEROW = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const map = (t, a, b) => clamp((t - a) / (b - a));
  const oq = (x) => 1 - Math.pow(1 - clamp(x), 3);           // ease-out for strokes being drawn
  let B = 0, T = 0;                                           // boil step + time, set at the top of every frame (pure)

  function seedOf(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
  const rngK = (key, b = 0) => M.rng(seedOf(key) ^ Math.imul(b + 1, 2654435761));

  // ---------- the hand: polylines that boil ----------
  function resample(P, step = 12) {
    const out = [P[0]];
    for (let i = 1; i < P.length; i++) {
      const [x0, y0] = P[i - 1], [x1, y1] = P[i], d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / step));
      for (let k = 1; k <= n; k++) out.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]);
    }
    return out;
  }
  function writeOn(P, part) {
    if (part >= 1) return P; if (part <= 0) return null;
    let L = 0; const seg = []; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(d); L += d; }
    let goal = L * part; const Q = [P[0]];
    for (let i = 1; i < P.length; i++) {
      if (goal >= seg[i - 1]) { Q.push(P[i]); goal -= seg[i - 1]; continue; }
      const u = goal / (seg[i - 1] || 1); Q.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u]); break;
    }
    return Q.length > 1 ? Q : null;
  }
  function wob(P, key, amp) {
    const R = rngK('w' + key, B), p1 = R() * TAU, p2 = R() * TAU, f1 = 0.28 + R() * 0.25, f2 = 0.9 + R() * 0.5, n = P.length, out = new Array(n);
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
      let nx = a[1] - b[1], ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const o = amp * (0.62 * Math.sin(i * f1 + p1) + 0.38 * Math.sin(i * f2 + p2));
      out[i] = [P[i][0] + nx * o, P[i][1] + ny * o];
    }
    return out;
  }
  function trace(g, P) { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); }
  // ink: one confident stroke plus a thin second pass that doesn't quite agree
  function ink(g, P, o = {}) {
    const { w = 5, col = SK.ink, a = 1, key = 'i', amp = 1.6, part = 1, second = true } = o;
    const Q = writeOn(resample(P, 12), part); if (!Q) return null;
    g.save(); g.globalAlpha *= a; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = w; trace(g, wob(Q, key, amp)); g.stroke();
    if (second) { g.globalAlpha *= 0.5; g.lineWidth = w * 0.4; trace(g, wob(Q, key + '~', amp * 1.6)); g.stroke(); }
    g.restore(); return Q;
  }
  // graphite: two light, looser passes (construction, provisional)
  function pencil(g, P, o = {}) {
    const { w = 2.4, col = SK.graph, a = 0.75, key = 'p', amp = 2.2, part = 1 } = o;
    const Q = writeOn(resample(P, 12), part); if (!Q) return null;
    g.save(); g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < 2; k++) { g.globalAlpha = a * (k ? 0.45 : 0.85); g.lineWidth = w * (k ? 0.8 : 1); trace(g, wob(Q, key + ':' + k, amp * (1 + k * 0.7))); g.stroke(); }
    g.restore(); return Q;
  }
  const loopPts = (cx, cy, rx, ry, over = 0.1, a0 = -2.4) => { const P = [], N = Math.max(28, Math.ceil((rx + ry) * 0.3)); for (let i = 0; i <= N; i++) { const u = i / N, a = a0 + u * TAU * (1 + over), s = 1 + 0.04 * u; P.push([cx + Math.cos(a) * rx * s, cy + Math.sin(a) * ry * s]); } return P; };
  const boxPts = (x, y, w, h, over = 0.05) => [[x, y], [x + w, y + 1.5], [x + w - 1, y + h], [x + 1, y + h - 1.5], [x, y - 2], [x + w * over, y - 3]];
  const rule = (x0, y0, x1, y1) => [[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2 + 1.5], [x1, y1]];

  // terracotta colour wash: flat base + a back-and-forth scribble, multiplied over the ink, clipped to a rough box
  function wash(g, x, y, w, h, part, key, a = 1) {
    if (part <= 0) return;
    const R = rngK('wash' + key);
    g.save(); g.globalCompositeOperation = 'multiply';
    const clipP = wob(resample([[x, y], [x + w, y + 3], [x + w + 4, y + h], [x - 3, y + h - 2]].concat([[x, y]]), 18), key + 'c', 3);
    trace(g, clipP); g.closePath(); g.clip();
    // the wash sweeps in left to right, then the scribble goes over it
    g.globalAlpha = 0.40 * a; g.fillStyle = SK.terra; g.fillRect(x - 6, y - 6, (w + 12) * oq(part * 1.4), h + 12);
    const Z = [], gap = Math.max(18, h * 0.16), sl = h * 0.35;
    for (let i = 0, xx = x - 10; xx < x + w + 20 + sl; i++, xx += gap) Z.push([xx + R() * 5 - (i % 2 ? 0 : sl), i % 2 ? y - 8 : y + h + 8]);
    g.globalAlpha = 1;
    ink(g, Z, { w: Math.max(5, h * 0.06), col: SK.terra, a: 0.32 * a, key: key + 'z', amp: 1.2, part: oq(part), second: false });
    g.restore();
  }

  // the pencil prop: tip at (tx, ty), body up and to the right; paper body, ink outline, graphite lead
  function pencilProp(g, tx, ty, s = 1) {
    const flip = tx > 1380; g.save(); g.translate(tx, ty); g.rotate((flip ? -(Math.PI - 0.95) : -0.95) + (rngK('pp', B)() - 0.5) * 0.02); g.scale(s, flip ? -s : s);
    g.fillStyle = SK.sheet; g.beginPath(); g.moveTo(0, 0); g.lineTo(34, -12); g.lineTo(230, -12); g.lineTo(232, 12); g.lineTo(34, 12); g.closePath(); g.fill();
    g.fillStyle = SK.ink; g.beginPath(); g.moveTo(0, 0); g.lineTo(11, -4); g.lineTo(11, 4); g.closePath(); g.fill();
    g.globalAlpha = 0.25; g.fillStyle = SK.graph; g.fillRect(206, -12, 26, 24); g.globalAlpha = 1;
    ink(g, [[0, 0], [34, -12], [230, -12], [232, 12], [34, 12], [0, 0]], { w: 3, key: 'pp1', amp: 0.7, second: false });
    ink(g, [[34, -12], [34, 12]], { w: 2, key: 'pp2', amp: 0.5, second: false });
    pencil(g, [[40, 0], [200, 0]], { w: 1.6, key: 'pp3', amp: 0.6, a: 0.6 });
    g.restore();
  }

  // ---------- type: written on left to right (clip), pencilled preview, no glyph jitter ----------
  const tf = (size, family, weight = 400) => ({ size, family, weight });
  function inkText(g, str, x, y, o, part, col = SK.ink) {
    if (part <= 0) return 0;
    const w = M.measure(g, str, o), size = o.size;
    g.save();
    if (part < 1) { g.beginPath(); g.rect(x - size * 0.2, y - size * 1.1, size * 0.2 + w * oq(part) + 2, size * 1.6); g.clip(); }
    M.text(g, str, x, y, { ...o, color: col, stroke: col, lineWidth: Math.max(1, size * 0.012) });
    g.restore();
    return w;
  }
  // graphite hatch shade: the hero type gets a hand-hatched shadow offset down-right (no blur, no flat drop shadow)
  let HATCH = null;
  function hatchPat(g) {
    if (HATCH) return HATCH; const cv = document.createElement('canvas'); cv.width = cv.height = 14; const h = cv.getContext('2d');
    h.strokeStyle = 'rgba(111,106,99,0.85)'; h.lineWidth = 2.2; h.lineCap = 'square'; h.beginPath(); h.moveTo(-2, 16); h.lineTo(16, -2); h.moveTo(-2, 2); h.lineTo(2, -2); h.moveTo(12, 16); h.lineTo(16, 12); h.stroke();
    return (HATCH = g.createPattern(cv, 'repeat'));
  }
  function shadeText(g, str, x, y, o, part) {
    if (part <= 0) return; const w = M.measure(g, str, o), size = o.size, d = Math.round(size * 0.055);
    g.save(); g.beginPath(); g.rect(x - size * 0.2, y - size * 1.1, size * 0.2 + w * oq(part) + d + 2, size * 1.6); g.clip();
    g.font = M.font(size, o.family, o.weight || 400); g.fillStyle = hatchPat(g); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillText(str, x + d, y + d);
    g.restore();
  }
  function pencilText(g, str, x, y, o, part, a = 0.32) {
    if (part <= 0) return;
    const w = M.measure(g, str, o), size = o.size;
    g.save(); g.beginPath(); g.rect(x - size * 0.2, y - size * 1.1, size * 0.2 + w * oq(part) + 2, size * 1.6); g.clip();
    g.globalAlpha = a; M.text(g, str, x, y, { ...o, color: 'rgba(0,0,0,0)', noFill: true, stroke: SK.graph, lineWidth: Math.max(1.4, size * 0.012) });
    g.restore();
  }
  // write a string on with pencil construction, ink, and a pencil prop at the pen
  function writeBlock(g, str, x, y, o, t0, t1, opt = {}) {
    const w = M.measure(g, str, o);
    if (opt.guide !== false) pencil(g, rule(x - 18, y + o.size * 0.12, x + w + 26, y + o.size * 0.12 + 2), { key: 'gd' + str + y, part: oq(map(T, t0 - 0.35, t0 - 0.05)), a: 0.5, w: 2 });
    if (opt.preview) pencilText(g, str, x, y, o, map(T, t0 - 0.3, t0));
    const p = map(T, t0, t1);
    if (o.family === HERO && o.size >= 100) shadeText(g, str, x, y, o, map(T, t0 + 0.12, t1 + 0.12));
    inkText(g, str, x, y, o, p, opt.col);
    if (p > 0 && p < 1 && opt.prop !== false) pencilProp(g, x + w * oq(p), y - o.size * 0.25, opt.propS || 0.8);
    return w;
  }

  // ---------- small graphite doodles that live in the free paper ----------
  const DOODLES = [
    (s) => { const P = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * TAU * 2 / 5, r = s; P.push([Math.cos(a) * r, Math.sin(a) * r]); } return [P]; },                          // star
    (s) => { const P = []; for (let i = 0; i <= 60; i++) { const a = i * 0.32, r = s * i / 60; P.push([Math.cos(a) * r, Math.sin(a) * r]); } return [P]; },                                         // spiral
    (s) => [[[-s, -s * 0.2], [-s * 0.5, -s * 0.5], [0, -s * 0.1], [s * 0.5, -s * 0.5], [s, -s * 0.2]], [[s * 0.2, s * 0.5], [s * 0.5, s * 0.3], [s * 0.75, s * 0.5], [s, s * 0.3], [s * 1.25, s * 0.5]]], // birds
    (s) => [[[-s, s * 0.4], [-s * 0.3, -s * 0.5], [s * 0.4, -s * 0.2], [s, s * 0.3]], [[s * 0.65, s * 0.05], [s, s * 0.3], [s * 0.7, s * 0.6]]],                                               // arrow
    (s) => { const L = [loopPts(0, 0, s * 0.42, s * 0.42, 0.08)]; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; L.push([[Math.cos(a) * s * 0.6, Math.sin(a) * s * 0.6], [Math.cos(a) * s, Math.sin(a) * s]]); } return L; }, // sun
    (s) => [[[-s * 0.2, -s], [s * 0.35, -s * 0.15], [-s * 0.1, -s * 0.05], [s * 0.3, s], [-s * 0.4, 0], [0, -s * 0.05], [-s * 0.45, -s * 0.8]]],                                                 // bolt
    (s) => [[[-s, 0], [s, 0]], [[0, -s], [0, s]], [[-s * 0.7, -s * 0.7], [s * 0.7, s * 0.7]], [[s * 0.7, -s * 0.7], [-s * 0.7, s * 0.7]]],                                                       // asterisk
    (s) => { const P = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = Math.PI + u * Math.PI; P.push([Math.cos(a) * s, Math.sin(a) * s * 0.55 + (Math.sin(u * TAU * 3) > 0 ? -Math.abs(Math.sin(u * TAU * 3)) * s * 0.25 : 0)]); } P.push([-s, 0]); return [P]; }, // cloud
  ];
  function doodles(g, c, rect, key, slots = 2) {
    const [rx, ry, rw, rh] = rect; if (rw < 140 || rh < 120) return;
    const bi = c.beatIdx, beats = M.A.beats, chorus = c.cue && c.cue.section === 'chorus', per = chorus ? 4 : 8;
    for (let k = 0; k < slots; k++) {
      const off = k * Math.floor(per / slots) + 1, idx = Math.floor((bi + per - off) / per); if (idx < 0) continue;
      const tb = M.beat(Math.max(0, idx * per - per + off)), R = rngK(key + ':' + k + ':' + idx);
      const s = Math.min(70, rh * 0.35) * (0.7 + R() * 0.5);
      const cx = rx + s + (k + R()) / slots * Math.max(1, rw - 2 * s) * 0.92, cy = ry + s + R() * Math.max(1, rh - 2 * s);
      const shape = DOODLES[Math.floor(R() * DOODLES.length)](s), p = oq(map(c.t, tb, tb + 0.45));
      g.save(); g.translate(cx, cy); g.rotate((R() - 0.5) * 0.6);
      shape.forEach((P, j) => { const pj = map(p, j / shape.length * 0.6, j / shape.length * 0.6 + 0.4 + 0.6 / shape.length); chorus ? ink(g, P, { w: 3.2, key: key + k + idx + j, part: pj, second: false, a: 0.85 }) : pencil(g, P, { w: 2.6, key: key + k + idx + j, part: pj, a: 0.8 }); });
      g.restore();
    }
  }

  // ---------- page textures, cached ----------
  const PAGES = {};
  function page(kind) {
    if (PAGES[kind]) return PAGES[kind];
    const W = 1920, H = 1080, cv = document.createElement('canvas'); cv.width = W + 2 * PAD; cv.height = H + 2 * PAD;
    const g = cv.getContext('2d'), R = rngK('page' + kind), PW = cv.width, PH = cv.height;
    g.fillStyle = SK.paper; g.fillRect(0, 0, PW, PH);
    const vg = g.createRadialGradient(PW / 2, PH * 0.48, 380, PW / 2, PH / 2, 1250);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(125,92,48,0.22)'); g.fillStyle = vg; g.fillRect(0, 0, PW, PH);
    if (kind === 'dots') { g.fillStyle = 'rgba(110,100,86,0.30)'; for (let y = 6; y < PH; y += 48) for (let x = 14; x < PW; x += 48) { g.beginPath(); g.arc(x, y, 2.1, 0, TAU); g.fill(); } }
    if (kind === 'ruled') { g.strokeStyle = 'rgba(90,120,170,0.20)'; g.lineWidth = 1.6; g.beginPath(); for (let y = 40; y < PH; y += 60) { g.moveTo(0, y); g.lineTo(PW, y + R() * 2); } g.stroke(); g.strokeStyle = 'rgba(200,90,80,0.22)'; g.beginPath(); g.moveTo(PAD + 150, 0); g.lineTo(PAD + 150, PH); g.stroke(); }
    if (kind === 'graph') { for (let x = 0, i = 0; x < PW; x += 24, i++) { g.strokeStyle = i % 5 ? 'rgba(110,100,86,0.10)' : 'rgba(110,100,86,0.20)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, PH); g.stroke(); }
      for (let y = 0, i = 0; y < PH; y += 24, i++) { g.strokeStyle = i % 5 ? 'rgba(110,100,86,0.10)' : 'rgba(110,100,86,0.20)'; g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(PW, y + 0.5); g.stroke(); } }
    for (const [rgb, al, n] of [['95,72,40', 0.03, 14000], ['95,72,40', 0.07, 8000], ['255,253,245', 0.08, 12000]]) { g.fillStyle = `rgba(${rgb},${al})`; g.beginPath(); for (let i = 0; i < n; i++) g.rect(R() * PW, R() * PH, 1 + R() * 1.6, 1 + R() * 1.6); g.fill(); }
    g.lineCap = 'round'; g.lineWidth = 0.8;
    for (let i = 0; i < 420; i++) { const x = R() * PW, y = R() * PH, a = R() * TAU, l = 6 + R() * 18; g.strokeStyle = `rgba(120,95,60,${(0.04 + R() * 0.06).toFixed(3)})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.5) * l * 0.5, y + Math.sin(a + 0.5) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    const smudge = (x, y, rx, ry, a, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, `rgba(90,84,76,${a})`); gr.addColorStop(1, 'rgba(90,84,76,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore(); };
    const sm = { dots: [[1700, 980, 200, 60, 0.10, -0.3], [300, 170, 160, 40, 0.06, 0.2]], ruled: [[1500, 200, 180, 50, 0.08, 0.4], [400, 1050, 220, 60, 0.09, -0.1]], graph: [[1780, 640, 150, 50, 0.07, 1.2], [600, 1080, 200, 55, 0.08, 0.1]] }[kind];
    sm.forEach((s) => smudge(...s));
    for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(150,100,50,${0.09 - k * 0.025})`; g.lineWidth = 7 - k * 2; g.beginPath(); g.ellipse(PW - 150 + k * 2, PH - 120 - k, 150 - k * 3, 140, 0.3, 0.2, 5.9); g.stroke(); }
    // spiral binding on the left: the notebook is the world
    for (let y = 40; y < PH; y += 62) { const hx = PAD - 16, hy = y; g.fillStyle = 'rgba(40,32,26,0.8)'; g.beginPath(); g.ellipse(hx + 30, hy, 9, 8, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(80,78,76,0.85)'; g.lineWidth = 5; g.beginPath(); g.moveTo(hx + 28, hy + 2); g.bezierCurveTo(hx - 10, hy - 6, hx - 40, hy + 18, hx - 70, hy + 14); g.stroke(); g.strokeStyle = 'rgba(235,232,226,0.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(hx + 26, hy - 2); g.bezierCurveTo(hx - 10, hy - 9, hx - 40, hy + 14, hx - 70, hy + 10); g.stroke(); }
    return (PAGES[kind] = cv);
  }
  const pageKind = (cue) => !cue ? 'dots' : cue.type === 'fact' || cue.type === 'facts' ? 'graph' : cue.section === 'pre' || cue.section === 'bridge' ? 'ruled' : 'dots';

  // camera lean: the page tilts a little on every new line / card (a spring per change, settles < 0.4 s)
  let CAM = null;
  function camKeys() {
    if (CAM) return CAM; const ks = [[0, 0]]; let n = 0;
    for (const cu of (window.TIMELINE.cues || []).slice().sort((a, b) => a.t0 - b.t0)) {
      if (cu.type === 'caption') continue;
      const starts = cu.type === 'lyric' ? cu.lines.map((l) => Math.max(cu.t0, l.t0)) : [cu.t0];
      for (const s of starts) { n++; const r = rngK('cam' + n); ks.push([s, (r() - 0.5) * 0.011]); }
    }
    return (CAM = ks);
  }
  const capSpan = (a, b) => (window.TIMELINE.cues || []).some((cu) => cu.type === 'caption' && cu.t0 < b && cu.t1 > a);
  // text from the timeline when a cue leaves a field empty: the film's title, else its main title card, else its last fact
  function filmName() {
    const TL = window.TIMELINE, cs = TL.cues || [], has = (x) => x && String(x).trim();
    const tt = cs.filter((cu) => cu.type === 'title' && has(cu.text)).sort((a, b) => b.text.split(' ').length - a.text.split(' ').length);
    const fs = cs.filter((cu) => cu.type === 'fact' && has(cu.big));
    return has(TL.title) ? TL.title : tt[0] ? tt[0].text : fs.length ? fs[fs.length - 1].big : '';
  }
  const captionAt = (t) => (window.TIMELINE.cues || []).some((cu) => cu.type === 'caption' && t >= cu.t0 && t < cu.t1);

  // eraser exit: a wipe that rubs out left to right (faster than the write-on)
  function eraseClip(g, W, H, p) { if (p <= 0) return; g.beginPath(); g.rect(W * oq(p) - 40, -200, W + 400, H + 400); g.clip(); }

  const STYLE = window.STYLE = {
    name: 'sketchbook',
    fonts: [`400 100px "${HANDF}"`, `400 60px "${NOTE}"`, `600 60px "${NOTE}"`, `700 60px "${NOTE}"`, `400 100px "${HERO}"`],
    bg(g, c) {
      const { W, H, t } = c; B = Math.floor(t * 12); T = t;
      g.fillStyle = SK.paper; g.fillRect(0, 0, W, H);
      const ang = M.track(t, camKeys(), 0.9, 2.4);
      g.translate(W / 2, H / 2); g.rotate(ang); g.translate(-W / 2, -H / 2);
      g.drawImage(page(pageKind(c.cue)), -PAD, -PAD);
      // frame 0 is a finished page even when the first cue starts late: the film's name, rubbed out as the first cue arrives
      const cs = window.TIMELINE.cues || [], first = cs.reduce((m, cu) => Math.min(m, cu.t0), Infinity), name = filmName();
      if (!c.cue && t < first && name) { g.save(); STYLE.cues.title(g, { type: 'title', t0: 0, t1: first, text: name }, { ...c, lt: t, dur: first }); g.restore(); }
    },
    cues: {
      title(g, cue, c) {
        const { W, H, lt, dur } = c, t0 = cue.t0, first = cue.t0 === 0;
        g.save(); eraseClip(g, W, H, map(lt, dur - 0.22, dur));
        const text = String(cue.text || '').trim() || filmName(), maxW = W - MARGIN * 2 - 60, words = text.split(' ');
        let rows = [text], size = M.fit(g, text, maxW, tf(100, HERO), 60, 250);
        if (size < 170 && words.length > 1) { // two rows, balanced
          let best = null; for (let k = 1; k < words.length; k++) { const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '); const m = Math.max(M.measure(g, a, tf(100, HERO)), M.measure(g, b, tf(100, HERO))); if (!best || m < best.m) best = { m, rows: [a, b] }; }
          rows = best.rows; size = Math.min(230, 100 * maxW / best.m);
          if (size < 120 && words.length > 2) { // a very long title: three or four rows at a readable size instead of two small ones
            for (const s of [130, 120, 110, 100, 92, 84]) { const r = M.wrap(g, text, maxW, tf(s, HERO)); rows = r; size = s; if (r.length <= 3 || (s <= 100 && r.length <= 4)) break; }
          }
        }
        const lh = size * 1.08, blockH = rows.length * lh, x = MARGIN + 30;
        let y = H / 2 - blockH / 2 + size * 0.72 + 10;
        const kStart = first ? -1 : t0 + 0.05;
        if (cue.kicker) {
          const ko = tf(56, NOTE, 600), ky = y - size * 0.95 - 26;
          const kw = writeBlock(g, cue.kicker, x, ky, ko, kStart, kStart + 0.45, { guide: false, col: SK.graph, prop: false });
          ink(g, rule(x, ky + 14, x + kw, ky + 18), { w: 3, key: 'kick' + t0, part: oq(map(T, kStart + 0.3, kStart + 0.6)), second: false, col: SK.graph });
        }
        // construction: a pencil frame around the whole title, drawn before anything is inked
        const fw = Math.max(...rows.map((r) => M.measure(g, r, tf(size, HERO)))) + 60;
        pencil(g, boxPts(x - 30, y - size * 0.86, fw, blockH + size * 0.1), { key: 'tf' + t0, part: first ? 1 : oq(map(T, t0, t0 + 0.4)), a: 0.45 });
        rows.forEach((r, i) => {
          const s0 = first ? -3 + i * 0.1 : t0 + 0.25 + i * 0.45;
          const rw = writeBlock(g, r, x, y, tf(size, HERO), s0, s0 + 0.5, { preview: true, propS: 1 });
          if (i === rows.length - 1) { // wash the last word: the hero
            const lw = r.split(' ').pop(), lx = x + M.measure(g, r.slice(0, r.length - lw.length), tf(size, HERO));
            wash(g, lx - 14, y - size * 0.78, M.measure(g, lw, tf(size, HERO)) + 28, size * 0.92, map(T, s0 + 0.55, s0 + 0.95), 'tw' + t0);
          }
          y += lh;
        });
        if (cue.sub) { const s0 = first ? -2 : t0 + 0.9 + rows.length * 0.2; M.wrap(g, cue.sub, maxW - 40, tf(52, HANDF)).forEach((l, i) => writeBlock(g, l, x, y - lh + size * 0.32 + 70 + i * 62, tf(52, HANDF), s0 + i * 0.3, s0 + 0.6 + i * 0.3, { col: SK.ink, prop: !first })); }
        g.restore();
        doodles(g, c, [W - MARGIN - 380, MARGIN + 10, 360, 200], 'ttl' + t0, 1);
      },

      lyric(g, cue, c) {
        const { W, H, t } = c;
        const li = M.lineAt(cue, t), line = cue.lines[li], prev = cue.lines[li - 1];
        if (!line || t > line.t1 + 0.25) return;
        const lead = (!prev || prev.t1 + 0.25 < line.t0 - 0.3) ? 0.3 : 0;
        if (t < line.t0 - lead) return;
        const hero = !!cue.hero, fam = hero ? HERO : HANDF, maxW = W - MARGIN * 2 - 80;
        let size = 120, lay;
        for (const s of hero ? [230, 210, 190, 172, 156, 140, 124, 112] : [200, 184, 168, 150, 132, 116]) {
          lay = M.layoutWords(g, line.words, { size: s, family: fam, weight: 400, maxW, lineH: 1.12 }); size = s;
          if (lay.rows <= 2 && Math.max(...lay.map((w) => w.x + w.width)) <= maxW) break;
        }
        const x0 = MARGIN + 50, blockH = lay.rows * size * 1.12;
        const capL = (window.TIMELINE.cues || []).some((cu) => cu.type === 'caption' && cu.t0 < line.t1 && cu.t1 > line.t0 - 0.3);
        const yTop = Math.max(MARGIN + 110, Math.min((capL ? H - 300 : H - MARGIN - 120) - blockH, 545 - blockH / 2));
        const yBase = yTop + size * 0.8;
        const tIn = line.t0 - lead;
        g.save(); eraseClip(g, W, H, map(t, line.t1 + 0.02, line.t1 + 0.22));
        // tag: section + line count, in graphite note hand
        const tag = (cue.section || 'verse') + '  ·  ' + (li + 1) + ' / ' + cue.lines.length;
        M.text(g, tag, x0, yTop - 26, { size: 44, family: NOTE, weight: 600, color: SK.graph });
        // construction lines for every row
        for (let r = 0; r < lay.rows; r++) {
          const ws = lay.filter((w) => w.row === r), rw = ws[ws.length - 1].x + ws[ws.length - 1].width, yb = yBase + r * size * 1.12 + size * 0.12;
          pencil(g, rule(x0 - 22, yb, x0 + rw + 30, yb + 2), { key: 'lg' + li + r + line.t0, part: oq(map(t, tIn + r * 0.06, tIn + 0.25 + r * 0.06)), a: 0.5, w: 2 });
        }
        let pen = null;
        for (const w of lay) {
          const x = x0 + w.x, y = yBase + w.y, o = tf(size, fam), ws = w.s - 0.06, wd = clamp((w.e - w.s) * 0.8, 0.1, 0.28);
          pencilText(g, w.w, x, y, o, map(t, tIn + 0.05, tIn + 0.3), 0.28);
          const p = map(t, ws, ws + wd);
          if (hero) shadeText(g, w.w, x, y, o, map(t, ws + 0.08, ws + wd + 0.1));
          inkText(g, w.w, x, y, o, p);
          if (p > 0 && p < 1) pen = [x + w.width * oq(p), y - size * 0.3];
          if (HEROW.test(w.w)) {
            wash(g, x - 12, y - size * 0.74, w.width + 24, size * 0.9, map(t, ws + wd, ws + wd + 0.3), 'lw' + w.s);
            if (hero) ink(g, loopPts(x + w.width / 2, y - size * 0.3, w.width / 2 + 34, size * 0.62, 0.12), { w: 4, key: 'll' + w.s, part: oq(map(t, ws + wd + 0.1, ws + wd + 0.45)), a: 0.9 });
          }
        }
        if (pen) pencilProp(g, pen[0], pen[1], 0.85);
        g.restore();
        // doodles in the free paper below the block (above the caption zone) and to the right
        const widest = Math.max(...lay.map((w) => w.x + w.width));
        const bottom = yTop + blockH + 40, floor = captionAt(t) ? H - 250 : H - MARGIN - 40;
        doodles(g, c, [x0, bottom, W - MARGIN - x0, floor - bottom], 'ld' + cue.t0, hero ? 3 : 2);
        if (W - MARGIN - (x0 + widest) > 260) doodles(g, c, [x0 + widest + 80, yTop + 10, W - MARGIN - (x0 + widest + 80), Math.min(blockH, 300)], 'lr' + cue.t0, 1);
      },

      fact(g, cue, c) {
        const { W, H, lt, dur } = c, t0 = cue.t0;
        g.save(); eraseClip(g, W, H, map(lt, dur - 0.22, dur));
        const x = MARGIN + 40, maxW = W - MARGIN * 2 - 140;
        const size = Math.min(290, M.fit(g, cue.big, maxW, tf(100, HERO), 120, 290));
        const ky = MARGIN + 92, by = ky + 70 + size * 0.86;
        if (cue.kicker) { const kw = writeBlock(g, cue.kicker, x, ky, tf(60, NOTE, 700), t0 + 0.02, t0 + 0.35, { guide: false, col: SK.graph, prop: false }); ink(g, rule(x, ky + 14, x + kw, ky + 17), { w: 3, key: 'fk' + t0, col: SK.graph, part: oq(map(T, t0 + 0.25, t0 + 0.5)), second: false }); }
        const bw = M.measure(g, cue.big, tf(size, HERO));
        pencil(g, boxPts(x - 30, by - size * 0.9, bw + 60, size * 1.1), { key: 'fb' + t0, part: oq(map(T, t0, t0 + 0.35)), a: 0.5 });
        writeBlock(g, cue.big, x, by, tf(size, HERO), t0 + 0.2, t0 + 0.75, { guide: false, preview: true, propS: 1.1 });
        wash(g, x - 24, by - size * 0.84, bw + 48, size * 1.0, map(T, t0 + 0.8, t0 + 1.2), 'fw' + t0);
        ink(g, rule(x - 10, by + size * 0.2, x + bw + 10, by + size * 0.2 + 3), { w: 5, key: 'fu' + t0, part: oq(map(T, t0 + 0.7, t0 + 0.95)) });
        // label + note
        let ly = by + size * 0.2 + 120;
        const lines = M.wrap(g, cue.label, W - MARGIN * 2 - 200, tf(72, HANDF));
        lines.forEach((l, i) => { writeBlock(g, l, x, ly, tf(72, HANDF), t0 + 0.6 + i * 0.3, t0 + 1.0 + i * 0.3, { prop: i === lines.length - 1 }); ly += 86; });
        if (cue.note) writeBlock(g, cue.note, x, ly + 6, tf(54, NOTE, 600), t0 + 1.2, t0 + 1.6, { guide: false, col: SK.graph, prop: false });
        g.restore();
        doodles(g, c, [x + bw + 120, by - size * 0.9, W - MARGIN - (x + bw + 120), size], 'fd' + t0, 1);
      },

      facts(g, cue, c) {
        const { W, H, t } = c, t0 = cue.t0;
        const x = MARGIN + 40, ky = MARGIN + 80;
        if (cue.kicker) { const kw = writeBlock(g, cue.kicker, x, ky, tf(60, NOTE, 700), t0 - 0.05, t0 + 0.25, { guide: false, col: SK.graph, prop: false }); ink(g, rule(x, ky + 14, x + kw, ky + 17), { w: 3, key: 'fsk', col: SK.graph, part: oq(map(t, t0 + 0.15, t0 + 0.4)), second: false }); }
        const n = cue.items.length, floor = capSpan(t0, cue.t1) ? H - 250 : H - MARGIN - 40;
        const rowH = Math.min(170, (floor - ky - 140) / Math.max(1, n - 1 + 0.64)), size = Math.min(136, Math.round(rowH * 0.8)), k = size / 136;
        const cur = M.lastOf(cue.items, t);
        cue.items.forEach((it, i) => {
          if (t < it.t - 0.05) return;
          const y = ky + 140 + i * rowH + size * 0.6, s0 = it.t - 0.05;
          const bx = x, bs = Math.round(84 * k), byy = y - size * 0.55;
          pencil(g, boxPts(bx, byy, bs, bs), { key: 'cb' + i, part: oq(map(t, s0, s0 + 0.12)), a: 0.7, w: 2.6 });
          const tx = bx + bs + Math.round(50 * k), bw = M.measure(g, it.big, tf(size, HERO));
          shadeText(g, it.big, tx, y, tf(size, HERO), map(t, s0 + 0.1, s0 + 0.38));
          inkText(g, it.big, tx, y, tf(size, HERO), map(t, s0 + 0.03, s0 + 0.3));
          if (i === cur) wash(g, tx - 14, y - size * 0.76, bw + 28, size * 0.9, map(t, s0 + 0.28, s0 + 0.52), 'fs' + i);
          const lx = tx + bw + 36, lo = tf(Math.max(40, M.fit(g, it.label || '', W - MARGIN - 20 - lx, tf(68, HANDF), 40, Math.round(68 * Math.max(0.75, k)))), HANDF);
          if (it.label) inkText(g, it.label, lx, y - 6, lo, map(t, s0 + 0.2, s0 + 0.45), SK.ink);
          ink(g, [[bx + 12 * k, byy + bs * 0.5], [bx + bs * 0.42, byy + bs - 8 * k], [bx + bs + 14 * k, byy - 18 * k]], { w: 6, key: 'ck' + i, part: oq(map(t, s0 + 0.32, s0 + 0.5)) });
          if (i === cur) { const p = map(t, s0 + 0.05, s0 + 0.3); if (p > 0 && p < 1) pencilProp(g, tx + bw * oq(p), y - size * 0.3, 0.85); }
        });
        doodles(g, c, [W - MARGIN - 420, ky + 120, 400, 260], 'fsd', 1);
      },

      caption(g, cue, c) {
        const { W, H, lt, dur, t } = c, t0 = cue.t0;
        const o = tf(52, HANDF), tw = M.measure(g, cue.text, o), w = tw + 90, h = 90;
        const x = MARGIN, y = H - MARGIN - h;
        g.save(); g.translate(x, y + h / 2); g.rotate(-0.008); g.translate(-x, -(y + h / 2));
        const ex = map(lt, dur - 0.2, dur);
        if (ex > 0) { g.beginPath(); g.rect(x + w * oq(ex) - 20, y - 60, W, h + 120); g.clip(); }
        const op = map(t, t0, t0 + 0.22);
        if (op > 0) {
          g.save(); g.beginPath(); g.rect(x - 20, y - 30, (w + 40) * oq(op), h + 60); g.clip();
          g.fillStyle = 'rgba(90,84,76,0.16)'; g.fillRect(x + 6, y + 8, w, h);      // a smudge, not a drop shadow
          g.fillStyle = SK.sheet; g.fillRect(x, y, w, h);
          g.restore();
        }
        pencil(g, boxPts(x, y, w, h, 0.03), { key: 'cp' + t0, part: oq(op), a: 0.7 });
        ink(g, boxPts(x, y, w, h, 0.03), { w: 3, key: 'ci' + t0, part: oq(map(t, t0 + 0.12, t0 + 0.4)), second: false });
        inkText(g, cue.text, x + 45, y + h / 2 + 18, o, map(t, t0 + 0.15, t0 + 0.75));
        g.restore();
      },

      cta(g, cue, c) {
        const { W, H, lt, t } = c, t0 = cue.t0;
        const x = MARGIN + 40, maxW = W - MARGIN * 2 - 120, rows = (String(cue.text || '').trim() || filmName()).split('|').map((s) => s.trim()).filter(Boolean);
        const size = Math.min(190, ...rows.map((r) => M.fit(g, r, maxW, tf(100, HERO), 80, 190)));
        const bare = !String(cue.date || '').trim() && !cue.sub;   // nothing below the rows: centre the block on the page instead of leaving it at the top
        const ky = bare ? Math.max(MARGIN + 70, H / 2 - (40 + rows.length * size * 1.04) / 2 - 10) : MARGIN + 70;
        if (cue.kicker) { const kw = writeBlock(g, cue.kicker, x, ky, tf(54, NOTE, 700), t0 + 0.05, t0 + 0.5, { guide: false, col: SK.graph, prop: false }); ink(g, rule(x, ky + 14, x + kw, ky + 17), { w: 3, key: 'ctk', col: SK.graph, part: oq(map(t, t0 + 0.4, t0 + 0.7)), second: false }); }
        let y = ky + 40 + size * 0.86;
        rows.forEach((r, i) => { const s0 = t0 + 0.35 + i * 0.55; writeBlock(g, r, x, y, tf(size, HERO), s0, s0 + 0.6, { preview: true, propS: 1 }); y += size * 1.04; });
        // the date: pencilled box, inked date, terracotta wash, then a loop drawn round it
        const date = String(cue.date || '').trim(), dO = tf(84, HERO), dw = date ? M.measure(g, date, dO) : 0, dy = date ? y - size * 1.04 + size * 0.32 + 120 : y - size * 1.04 - 40;
        if (date) {
        pencil(g, boxPts(x - 24, dy - 84, dw + 48, 116), { key: 'ctb', part: oq(map(t, t0 + 1.5, t0 + 1.8)), a: 0.55 });
        writeBlock(g, date, x, dy, dO, t0 + 1.7, t0 + 2.3, { guide: false, propS: 0.9 });
        wash(g, x - 18, dy - 78, dw + 36, 104, map(t, t0 + 2.35, t0 + 2.8), 'ctw');
        ink(g, loopPts(x + dw / 2, dy - 28, dw / 2 + 44, 84, 0.12), { w: 4.5, key: 'ctl', part: oq(map(t, t0 + 2.9, t0 + 3.5)) });
        }
        if (cue.sub) {
          const ls = M.wrap(g, cue.sub, W - MARGIN * 2 - 140, tf(46, HANDF));
          ls.forEach((l, i) => inkText(g, l, x, dy + 128 + i * 54, tf(46, HANDF), map(t, t0 + 3.0 + i * 0.4, t0 + 3.6 + i * 0.4), SK.ink));
        }
        const r0w = M.measure(g, rows[0], tf(size, HERO));
        doodles(g, c, [x + r0w + 120, ky + 40, W - MARGIN - (x + r0w + 120), size * 0.9], 'ctd', 2);
      },
    },
    post(g, c) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      c.M.grain(g, c.W, c.H, Math.floor(c.t * 12), 0.045);   // grain boils on twos too
    },
  };
})();
