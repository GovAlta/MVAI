/* STYLE: cutpaper — collage animation in torn paper.
 * Paper FBF6EA, ink 2A1D18, orange EC7A4F reserved for the hero (the sung hero word, the key fact,
 * the deadline). Every shape is a torn-edge cutout with a soft drop shadow, grain and crayon in the fill,
 * patterns clipped inside. Each section gets its own full-bleed paper world. Shapes and boil move on
 * twos (t quantised to 1/12 s); lyric word onsets stay exact. Words arrive as paper cards that pop in.
 * Source: cth9191/animate cut-paper spec (reference only).
 */
(function () {
  const P = {
    ink: '#2a1d18', paper: '#fbf6ea', cream: '#f3ead6', navy: '#26315f', night: '#1d2650', wood: '#c08048', woodD: '#97582b',
    mustard: '#d9a441', yellow: '#f6cf55', teal: '#3f9f9a', tealD: '#2f7f7b', mint: '#a9d9c6', pink: '#f3a3bf', pinkD: '#e283a5',
    sky: '#cfe2ee', purple: '#8c7ad8', blue: '#4c6fb5', green: '#5aa05a', greenD: '#3d7c46', orange: '#ec7a4f', orangeD: '#c4542e',
  };
  const DISP = 'Shrikhand', HANDF = 'Patrick Hand';
  const MARGIN = 96, TAU = Math.PI * 2;
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const q2 = (x) => Math.floor(x * 12 + 1e-6) / 12;            // on twos
  const hs = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  // pulse with an exact onset and stepped decay
  function qpulse(t, arr, k) { const i = M.lastOf(arr, t); if (i < 0) return 0; return Math.exp(-q2(t - arr[i]) * k); }
  // pop scale on twos with overshoot, visible from the onset frame
  const pop = (lt) => lt < 0 ? 0 : M.spring(q2(lt) + 1 / 12, 0.48, 2.4);

  // ---------- torn geometry ----------
  function densify(pts, step) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step));
      for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    return out;
  }
  function tear(pts, seed, amt) {
    const r = M.rng(seed), n = pts.length;
    return pts.map((p, i) => {
      const a = pts[(i + 1) % n], b = pts[(i - 1 + n) % n], nx = a[1] - b[1], ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1;
      const j = (r() - 0.5) * 2 * amt + (r() < 0.06 ? (r() - 0.5) * amt * 3 : 0);
      return [p[0] + nx / l * j, p[1] + ny / l * j];
    });
  }
  const rectPts = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
  const circPts = (cx, cy, r, n = 40) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * TAU) * r, cy + Math.sin(i / n * TAU) * r]);
  const starPts = (cx, cy, r1, r2, n = 5, a0 = -Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? r2 : r1, a = a0 + i / (n * 2) * TAU; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  function trace(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }

  // ---------- fills ----------
  const pat = {
    stripes: (c, w, gap, a = 0) => (g, W, H) => { g.save(); g.translate(W / 2, H / 2); g.rotate(a); const R = Math.hypot(W, H) / 2 + 10; g.fillStyle = c; for (let x = -R; x < R; x += gap) g.fillRect(x, -R, w, 2 * R); g.restore(); },
    dots: (c, r, gap) => (g, W, H) => { g.fillStyle = c; g.beginPath(); let row = 0; for (let y = 0; y < H + gap; y += gap, row++) for (let x = (row % 2) * gap / 2; x < W + gap; x += gap) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); },
    gingham: (c, w) => (g, W, H) => { pat.stripes(c, w, w * 2, 0)(g, W, H); pat.stripes(c, w, w * 2, Math.PI / 2)(g, W, H); },
    lines: (c, gap) => (g, W, H) => { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); for (let y = gap; y < H; y += gap) { g.moveTo(0, y); g.lineTo(W, y + 2); } g.stroke(); },
  };
  function crayon(g, W, H, color, seed, al = 0.35, per = 40, a = -0.9) {
    const r = M.rng(seed), n = Math.min(4000, Math.floor(W * H / per));
    g.save(); g.strokeStyle = color; g.globalAlpha = al; g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, L = 10 + r() * 16, aa = a + (r() - 0.5) * 0.3; g.moveTo(x, y); g.lineTo(x + Math.cos(aa) * L, y + Math.sin(aa) * L); }
    g.stroke(); g.restore();
  }
  function grainIn(g, W, H, seed, k = 1) {
    const r = M.rng(seed), n = Math.min(6000, Math.floor(W * H / 140 * k));
    g.fillStyle = 'rgba(255,255,255,0.32)'; g.beginPath(); for (let i = 0; i < n; i++) g.rect(r() * W, r() * H, 1.6, 1.6); g.fill();
    g.fillStyle = 'rgba(60,35,15,0.10)'; g.beginPath(); for (let i = 0; i < n; i++) g.rect(r() * W, r() * H, 1.6, 1.6); g.fill();
  }

  // ---------- sprites: a cutout baked with shadow, grain, crayon, pattern ----------
  const SPR = new Map();
  let SPR_PX = 0;
  // bounded cache: evict oldest canvases past a pixel budget (rebuilt deterministically on demand)
  function sprSet(key, val) {
    SPR.set(key, val); if (val && val.c) SPR_PX += val.c.width * val.c.height;
    while (SPR_PX > 6e6 && SPR.size > 1) { const k = SPR.keys().next().value, v = SPR.get(k); SPR.delete(k); if (v && v.c) { SPR_PX -= v.c.width * v.c.height; v.c.width = v.c.height = 0; } }
  }
  function sprGet(key) { const v = SPR.get(key); if (v !== undefined) { SPR.delete(key); SPR.set(key, v); } return v; }
  // pts in local space (0..w, 0..h). o: {tear, pat, crayon, crAl, shadow, rim, grain, shade}
  function cutSprite(key, w, h, fill, o = {}, ptsFn) {
    let s = sprGet(key); if (s) return s;
    const pad = 34, seed = hs(key);
    const raw = ptsFn ? ptsFn(w, h) : rectPts(w, h);
    const pts = tear(densify(raw, o.step ?? 9), seed, o.tear ?? 2.2).map(([x, y]) => [x + pad, y + pad]);
    const c = mk(w + pad * 2, h + pad * 2), g = c.getContext('2d');
    g.save();
    if (o.shadow !== false) { g.shadowColor = 'rgba(35,20,10,0.32)'; g.shadowBlur = o.sb ?? 14; g.shadowOffsetX = 3; g.shadowOffsetY = o.sy ?? 7; }
    trace(g, pts); g.fillStyle = fill; g.fill(); g.restore();
    g.save(); trace(g, pts); g.clip(); g.translate(pad, pad);
    if (o.pat) o.pat(g, w, h);
    if (o.crayon) crayon(g, w, h, o.crayon, seed + 1, o.crAl ?? 0.32, o.crPer ?? 42);
    if (o.grain !== false) grainIn(g, w, h, seed + 2, o.grain ?? 1);
    if (o.shade !== false) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(30,15,5,0.12)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    g.restore();
    if (o.rim) { g.strokeStyle = 'rgba(255,253,245,0.75)'; g.lineWidth = 2.2; trace(g, pts); g.stroke(); }
    s = { c, pad, w, h }; sprSet(key, s); return s;
  }
  // draw sprite centred at x,y
  function put(g, s, x, y, rot = 0, sc = 1) {
    if (sc <= 0.001) return;
    g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sc !== 1) g.scale(sc, sc);
    g.drawImage(s.c, -s.w / 2 - s.pad, -s.h / 2 - s.pad); g.restore();
  }

  // ---------- faces ----------
  function face(g, x, y, s, mood) {
    g.fillStyle = 'rgba(236,120,130,0.5)'; g.beginPath(); g.ellipse(x - 27 * s, y + 11 * s, 7 * s, 4.5 * s, 0, 0, TAU); g.ellipse(x + 27 * s, y + 11 * s, 7 * s, 4.5 * s, 0, 0, TAU); g.fill();
    g.fillStyle = P.ink; g.strokeStyle = P.ink; g.lineCap = 'round'; g.lineWidth = 3.6 * s;
    if (mood === 'blink') { g.beginPath(); g.moveTo(x - 23 * s, y); g.lineTo(x - 9 * s, y); g.moveTo(x + 9 * s, y); g.lineTo(x + 23 * s, y); g.stroke(); }
    else { for (const ex of [-16, 16]) { g.beginPath(); g.arc(x + ex * s, y, (mood === 'wow' ? 7.5 : 6) * s, 0, TAU); g.fill(); } g.fillStyle = '#fff'; for (const ex of [-14, 18]) { g.beginPath(); g.arc(x + ex * s, y - 2.4 * s, 2 * s, 0, TAU); g.fill(); } g.fillStyle = P.ink; }
    if (mood === 'wow') { g.beginPath(); g.ellipse(x, y + 18 * s, 6 * s, 8 * s, 0, 0, TAU); g.fill(); }
    else { g.beginPath(); g.arc(x, y + 9 * s, 10 * s, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
  }

  // ---------- timeline lookups ----------
  const TL = window.TIMELINE || { cues: [] };
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capAt = (t) => CAPS.some((c) => t >= c.t0 - 0.2 && t < c.t1 + 0.1);

  // ---------- worlds ----------
  const W_ = {
    title:  { wall: P.mustard, wp: pat.stripes('rgba(255,250,235,0.16)', 26, 64), ground: 'table', deco: ['bunting', 'sun', 'stickers'] },
    title2: { wall: P.pink, wp: pat.dots('rgba(255,250,240,0.35)', 7, 46), ground: 'table', deco: ['bunting', 'sun', 'stickers'] },
    factA:  { wall: P.cream, wp: pat.gingham('rgba(76,111,181,0.09)', 22), deco: ['stickers', 'tape'] },
    factB:  { wall: P.sky, wp: pat.dots('rgba(255,255,255,0.5)', 6, 40), deco: ['stickers', 'clouds'] },
    factC:  { wall: P.mint, wp: pat.stripes('rgba(255,255,255,0.22)', 18, 56, 0.6), deco: ['stickers'] },
    factD:  { wall: P.yellow, wp: pat.stripes('rgba(255,255,255,0.25)', 30, 70), deco: ['stickers', 'sun'] },
    verse1: { wall: P.sky, wp: null, ground: 'hills', deco: ['clouds', 'sun', 'city', 'birds', 'stickers'] },
    pre:    { wall: P.mint, wp: pat.gingham('rgba(255,255,255,0.22)', 30), ground: 'grass', deco: ['balloons', 'bunting', 'stickers'] },
    chorus: { wall: P.teal, wp: null, deco: ['burst', 'bunting', 'stickers'], burst: P.mint },
    chorus2:{ wall: P.blue, wp: null, deco: ['burst', 'bunting', 'stickers'], burst: P.sky },
    call:   { wall: P.pink, wp: pat.dots('rgba(255,255,255,0.4)', 9, 54), deco: ['rings', 'stickers'] },
    facts:  { wall: P.yellow, wp: pat.stripes('rgba(255,255,255,0.28)', 34, 80, -0.4), deco: ['stickers'] },
    verse2: { wall: P.purple, wp: null, ground: 'hills2', deco: ['stars', 'planes', 'clouds', 'stickers'] },
    bridge: { wall: P.night, wp: null, ground: 'road', deco: ['stars', 'moon', 'stickers'] },
    outro:  { wall: P.mustard, wp: null, deco: ['burst', 'bunting', 'stickers'], burst: P.yellow },
    cta:    { wall: P.navy, wp: pat.dots('rgba(255,255,255,0.06)', 5, 44), ground: 'table', deco: ['bunting', 'stars', 'stickers'] },
  };
  // assign worlds to main cues
  (function assign() {
    let nTitle = 0, nFact = 0, nChorus = 0, nVerse = 0, nOutro = 0;
    for (const c of MAIN) {
      let k = 'factA';
      if (c.type === 'title') k = nTitle++ ? 'title2' : 'title';
      else if (c.type === 'fact') k = ['factA', 'factB', 'factC', 'factD', 'factA', 'factB'][nFact++ % 6];
      else if (c.type === 'facts') k = 'facts';
      else if (c.type === 'cta') k = 'cta';
      else if (c.type === 'lyric') {
        const s = c.section;
        if (s === 'chorus') k = nChorus++ % 2 ? 'chorus2' : 'chorus';
        else if (s === 'verse') k = nVerse++ % 2 ? 'verse2' : 'verse1';
        else if (s === 'pre') k = 'pre';
        else if (s === 'call') k = 'call';
        else if (s === 'bridge') k = 'bridge';
        else if (s === 'outro') k = nOutro++ % 2 ? 'chorus' : 'outro';
        else k = 'verse1';
      }
      c._world = k;
    }
  })();

  const STATIC = new Map();
  function staticWorld(key, W, H) {
    let c = STATIC.get(key); if (c) { STATIC.delete(key); STATIC.set(key, c); return c; }
    if (STATIC.size >= 2) { const k = STATIC.keys().next().value; const o = STATIC.get(k); STATIC.delete(k); o.width = o.height = 0; }
    const w = W_[key]; c = mk(W, H); const g = c.getContext('2d');
    g.fillStyle = w.wall; g.fillRect(0, 0, W, H);
    if (w.wp) w.wp(g, W, H);
    crayon(g, W, H, 'rgba(255,255,255,0.9)', hs(key), 0.05, 260, -0.6);
    grainIn(g, W, H, hs(key) + 5, 0.5);
    const seed = hs(key + 'g');
    if (w.ground === 'table') {
      const s = cutSprite(key + 'table', W + 80, 150, P.wood, { pat: pat.lines('rgba(120,70,35,0.35)', 22), crayon: P.woodD, crAl: 0.25, rim: true, sy: -6 });
      put(g, s, W / 2, H - 50);
    } else if (w.ground === 'hills' || w.ground === 'hills2') {
      const cols = w.ground === 'hills' ? [P.green, P.greenD] : [P.navy, P.blue];
      [[W * 0.22, 1150, 520], [W * 0.78, 1180, 600], [W * 0.5, 1240, 560]].forEach(([x, y, r], i) => {
        const s = cutSprite(key + 'hill' + i, r * 2, r * 2, cols[i % 2], { crayon: 'rgba(20,40,20,0.6)', crAl: 0.2, rim: true, pat: i === 2 ? pat.stripes('rgba(255,255,255,0.08)', 16, 44, 0.8) : null }, (a, b) => circPts(a / 2, b / 2, a / 2, 60));
        put(g, s, x, y);
      });
    } else if (w.ground === 'grass') {
      const s = cutSprite(key + 'grass', W + 80, 130, P.green, { pat: pat.stripes('rgba(255,255,255,0.12)', 10, 30, 0.3), crayon: P.greenD, rim: true }, (a, b) => { const p = [[0, b]]; for (let x = 0; x <= a; x += 40) p.push([x, (x / 40) % 2 ? 0 : 40]); p.push([a, b]); return p; });
      put(g, s, W / 2, H - 40);
    } else if (w.ground === 'road') {
      const s = cutSprite(key + 'hillN', W * 1.3, 420, '#34457a', { crayon: '#4c5f9a', crAl: 0.3, rim: false }, (a, b) => { const p = [[0, b]]; for (let x = 0; x <= a; x += 60) p.push([x, 120 + Math.sin(x * 0.004) * 80]); p.push([a, b]); return p; });
      put(g, s, W / 2, H - 70);
      if (0) { const r = cutSprite(key + 'road', 1500, 330, P.mustard, { crayon: P.wood, crAl: 0.3, pat: pat.stripes('rgba(255,250,235,0.7)', 14, 120, 0), rim: true }, (a, b) => [[a * 0.46, 0], [a * 0.54, 0], [a, b], [0, b]]);
      put(g, r, W * 0.5, H - 120); }
    }
    STATIC.set(key, c); return c;
  }

  // ---------- deco ----------
  const FLAGC = [P.teal, P.yellow, P.pink, P.blue, P.mint, P.purple, P.paper];
  const FLAGP = [null, pat.dots('rgba(255,255,255,0.6)', 4, 16), pat.stripes('rgba(255,255,255,0.5)', 6, 16, 0.8), pat.gingham('rgba(255,255,255,0.35)', 6)];
  function bunting(g, c, tq, seed, y0, n) {
    const { W, M } = c, sag = 46, bt = qpulse(c.t, M.A.beats, 6);
    g.strokeStyle = P.ink; g.lineWidth = 2.5; g.beginPath();
    for (let i = 0; i <= 40; i++) { const x = -20 + i / 40 * (W + 40), y = y0 + Math.sin(i / 40 * Math.PI) * sag; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, x = -20 + u * (W + 40), y = y0 + Math.sin(u * Math.PI) * sag;
      const ci = (i + seed) % FLAGC.length, col = FLAGC[ci] === P.paper && seed % 2 ? P.yellow : FLAGC[ci];
      const s = cutSprite('flag' + ci + '_' + (i % 4) + col, 70, 86, col, { pat: FLAGP[i % 4], tear: 1.4, sb: 8, sy: 5, rim: true }, (a, b) => [[0, 0], [a, 0], [a / 2, b]]);
      const sw = Math.sin(tq * 2.4 + i * 1.3) * 0.05 + bt * 0.16 * (i % 2 ? 1 : -1);
      g.save(); g.translate(x, y); g.rotate(sw); g.drawImage(s.c, -s.w / 2 - s.pad, -s.pad - 4); g.restore();
    }
  }
  function sun(g, c, tq, x, y, r) {
    const { t, M } = c, rays = cutSprite('sunrays' + r, r * 2.8, r * 2.8, P.yellow, { crayon: P.mustard, crAl: 0.3, rim: true, tear: 1.6 }, (a, b) => starPts(a / 2, b / 2, a / 2, a / 2 * 0.72, 14));
    const body = cutSprite('sunbody' + r, r * 1.7, r * 1.7, P.yellow, { crayon: P.mustard, crAl: 0.25, rim: true, sb: 8, tear: 1.2 }, (a, b) => circPts(a / 2, b / 2, a / 2, 44));
    const bt = qpulse(t, M.A.downbeats, 5), yy = y - bt * 14 + Math.sin(tq * 2) * 4;
    put(g, rays, x, yy, tq * 0.25, 1 + bt * 0.06);
    put(g, body, x, yy);
    const B = Math.floor(t * 12), blink = (B % 47) < 2;
    face(g, x, yy + 4, r / 70, blink ? 'blink' : bt > 0.5 ? 'wow' : 'smile');
  }
  function clouds(g, c, tq, seed, n, yMax) {
    const { W } = c;
    for (let i = 0; i < n; i++) {
      const r = M.rng(seed + i * 13), w = 220 + r() * 160, y = 70 + r() * (yMax - 70), sp = 14 + r() * 18;
      const x = ((r() * (W + 500) + tq * sp) % (W + 500)) - 250;
      const s = cutSprite('cloud' + (i % 3), w, w * 0.45, P.paper, { tear: 1.5, sb: 10, grain: 0.6 }, (a, b) => { const p = []; for (let k = 0; k <= 24; k++) { const an = Math.PI + k / 24 * Math.PI; const bump = 1 + 0.18 * Math.abs(Math.sin(k * 0.9)); p.push([a / 2 + Math.cos(an) * a / 2, b * 0.95 + Math.sin(an) * b * 0.95 * bump]); } return p; });
      put(g, s, x, y);
    }
  }
  function city(g, c, tq) {
    const { W, H, t, M } = c, bt = qpulse(t, M.A.beats, 7);
    const cols = [P.blue, P.navy, P.purple, P.teal, P.pink, P.mustard];
    for (let i = 0; i < 9; i++) {
      const r = M.rng(500 + i), w = 120 + r() * 90, h = 220 + r() * 260, x = 60 + i * (W - 120) / 8;
      const s = cutSprite('bld' + i, w, h, cols[i % cols.length], { pat: pat.gingham('rgba(255,250,235,0.55)', 14), rim: true, tear: 1.6 }, (a, b) => i % 3 === 0 ? [[0, 30], [a / 2, 0], [a, 30], [a, b], [0, b]] : rectPts(a, b));
      const tr = bt * 0.03 * (i % 2 ? 1 : -1);
      g.save(); g.translate(x, H + 30); g.rotate(tr); g.drawImage(s.c, -s.w / 2 - s.pad, -h - s.pad); g.restore();
    }
  }
  function birds(g, c, tq) {
    const { W } = c; g.strokeStyle = P.ink; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const x = ((260 + i * 120 + tq * 40) % (W + 200)) - 100, y = 150 + Math.sin(i * 2) * 30, f = Math.floor(tq * 6 + i) % 2 ? 10 : -4;
      g.beginPath(); g.moveTo(x - 18, y - f); g.quadraticCurveTo(x - 9, y - 6, x, y); g.quadraticCurveTo(x + 9, y - 6, x + 18, y - f); g.stroke(); }
  }
  function balloons(g, c, tq) {
    const { W, H, t, M } = c, cols = [P.pink, P.teal, P.yellow, P.blue, P.purple];
    for (let i = 0; i < 6; i++) {
      const r = M.rng(900 + i), x = i < 3 ? 90 + i * 110 + r() * 40 : W - 90 - (i - 3) * 110 - r() * 40, sp = 30 + r() * 25;
      const y = H + 120 - ((r() * 900 + tq * sp) % (H + 300)), bob = Math.sin(tq * 2 + i) * 8;
      g.strokeStyle = 'rgba(42,29,24,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + bob, y + 70); g.quadraticCurveTo(x + bob + 14, y + 130, x + bob - 4, y + 190); g.stroke();
      const s = cutSprite('bal' + i, 110, 140, cols[i % 5], { crayon: 'rgba(255,255,255,0.8)', crAl: 0.18, rim: true, tear: 1.2 }, (a, b) => { const p = []; for (let k = 0; k < 36; k++) { const an = k / 36 * TAU; p.push([a / 2 + Math.cos(an) * a / 2, b / 2 + Math.sin(an) * b / 2 * (Math.sin(an) > 0 ? 1.0 : 0.9)]); } return p; });
      put(g, s, x + bob, y);
    }
  }
  function burst(g, c, tq, col) {
    const { W, H, t, M } = c, n = 18, R = 1400, rot = tq * 0.06 + Math.floor(M.lastOf(M.A.downbeats, t)) * 0.0;
    const key = 'burst' + col;
    let pts = sprGet(key + 'pts');
    if (!pts) { pts = []; const r = M.rng(hs(key)); for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 0.5) / n * TAU, w = []; w.push([0, 0]); for (let k = 0; k <= 6; k++) { const a = a0 + (a1 - a0) * k / 6; w.push([Math.cos(a) * R, Math.sin(a) * R]); } pts.push(tear(densify(w, 30), hs(key) + i, 6)); } sprSet(key + 'pts', pts); }
    g.save(); g.translate(W / 2, H * 0.52); g.rotate(rot);
    g.shadowColor = 'rgba(20,20,10,0.22)'; g.shadowBlur = 12; g.shadowOffsetY = 6;
    g.fillStyle = col; for (const w of pts) { trace(g, w); g.fill(); }
    g.restore();
  }
  function rings(g, c, tq) {
    const { W, H, t, M } = c, bt = qpulse(t, M.A.beats, 6), cols = [P.paper, P.pinkD, P.yellow, P.pink];
    for (let i = 4; i >= 1; i--) { const r = 160 * i + 60, s = cutSprite('ring' + i, r * 2, r * 2, cols[i % 4], { rim: true, tear: 2.5, crayon: 'rgba(255,255,255,0.7)', crAl: 0.12, crPer: 120 }, (a, b) => circPts(a / 2, b / 2, a / 2, 90)); put(g, s, W / 2, H * 0.52, tq * 0.05 * (i % 2 ? 1 : -1), 1 + bt * 0.035 * (5 - i)); }
  }
  function stars(g, c, tq, n) {
    const { W, H, t, M } = c, bi = M.lastOf(M.A.beats, t), bt = qpulse(t, M.A.beats, 6);
    for (let i = 0; i < n; i++) {
      const r = M.rng(77 + i * 7), x = 60 + r() * (W - 120), y = 40 + r() * 330, sz = 22 + r() * 26;
      const s = cutSprite('star' + (i % 4), sz * 2, sz * 2, i % 3 ? P.yellow : P.paper, { rim: true, tear: 1, sb: 6, sy: 3, grain: 0.5 }, (a, b) => starPts(a / 2, b / 2, a / 2, a / 5));
      const on = (bi + i) % 5 === 0 ? 1 + bt * 0.5 : 1;
      put(g, s, x, y, i * 0.4, on);
    }
  }
  function moon(g, c, tq) {
    const { W, t, M } = c, s = cutSprite('moon', 200, 200, P.cream, { crayon: '#d8cdb0', crAl: 0.35, rim: true, pat: pat.dots('rgba(160,150,120,0.25)', 9, 60) }, (a, b) => circPts(a / 2, b / 2, a / 2, 50));
    const bt = qpulse(t, M.A.downbeats, 5), y = 190 + Math.sin(tq * 1.5) * 6 - bt * 10;
    put(g, s, W - 260, y); const B = Math.floor(t * 12); face(g, W - 260, y + 6, 1.15, (B % 53) < 2 ? 'blink' : 'smile');
  }
  function planes(g, c, tq) {
    const { W, H, t, M } = c, D = M.A.downbeats, i = M.lastOf(D, t);
    for (let k = Math.max(0, i - 3); k <= i; k++) {
      if (k < 0) continue; const lt = q2(t - D[k]); if (lt > 4) continue;
      const r = M.rng(k * 31 + 5), y0 = 160 + r() * 300, x = -120 + lt * (W + 240) / 4, y = y0 - lt * 40 + Math.sin(lt * 3) * 20;
      const s = cutSprite('plane' + (k % 2), 140, 70, k % 2 ? P.paper : P.yellow, { tear: 0.8, sb: 8, rim: true, pat: pat.lines('rgba(42,29,24,0.15)', 18) }, (a, b) => [[0, 0], [a, b * 0.55], [0, b], [a * 0.25, b * 0.55]]);
      put(g, s, x, y, -0.12 + Math.sin(lt * 3) * 0.06);
    }
  }
  // stickers pop onto the wall on downbeats and accumulate in the margins
  const SLOTS = (() => { const s = [], r = M.rng(4242); for (let i = 0; i < 40; i++) { const side = i % 4; let x, y; if (side === 0) { x = 60 + r() * 150; y = 200 + r() * 600; } else if (side === 1) { x = 1920 - 60 - r() * 150; y = 200 + r() * 600; } else if (side === 2) { x = 320 + r() * 1280; y = 990 + r() * 50; } else { x = 260 + r() * 1400; y = 60 + r() * 50; } s.push([x, y]); } return s; })();
  const STK = [P.yellow, P.pink, P.teal, P.paper, P.blue, P.mint, P.purple];
  function stickers(g, c, cue, keep) {
    const { t, M } = c, D = M.A.downbeats, i = M.lastOf(D, t);
    for (let k = Math.max(0, i - keep + 1); k <= i; k++) {
      if (D[k] < cue.t0 + 0.2) continue;
      const lt = t - D[k], r = M.rng(k * 17 + 3), [x, y] = SLOTS[(k * 7) % SLOTS.length], sh = k % 4, col = STK[k % STK.length], sz = 80 + r() * 50;
      const s = cutSprite('stk' + sh + col, sz, sz, col, { rim: true, tear: 1.3, sb: 8, sy: 5, pat: [pat.dots('rgba(255,255,255,0.55)', 5, 18), pat.stripes('rgba(255,255,255,0.45)', 6, 18, 0.7), null, pat.gingham('rgba(42,29,24,0.12)', 8)][sh] },
        [(a, b) => starPts(a / 2, b / 2, a / 2, a / 4.5), (a, b) => circPts(a / 2, b / 2, a / 2, 30), (a, b) => { const p = []; for (let k2 = 0; k2 < 40; k2++) { const an = k2 / 40 * TAU, rr = a / 2 * (0.75 + 0.25 * Math.cos(an * 6)); p.push([a / 2 + Math.cos(an) * rr, b / 2 + Math.sin(an) * rr]); } return p; }, (a, b) => [[a / 2, 0], [a, b / 2], [a / 2, b], [0, b / 2]]][sh]);
      put(g, s, x, y, (r() - 0.5) * 0.6, pop(lt));
    }
  }
  // the buddy: a yellow paper star with a face, reacting to downbeats
  function buddy(g, c, x, y, r, sc) {
    if (sc <= 0.01) return;
    const { t, M } = c, tq = q2(t), bt = qpulse(t, M.A.downbeats, 5);
    const s = cutSprite('buddy' + r, r * 2, r * 2, P.yellow, { crayon: P.mustard, crAl: 0.3, rim: true, pat: pat.dots('rgba(255,255,255,0.45)', 5, 22) }, (a, b) => starPts(a / 2, b / 2, a / 2, a / 2 * 0.62, 6));
    const yy = y - bt * 22 + Math.sin(tq * 2.2) * 6;
    g.save(); g.translate(x, yy); g.scale(sc, sc); g.rotate(Math.sin(tq * 1.7) * 0.06 + bt * 0.08);
    put(g, s, 0, 0); const B = Math.floor(t * 12); face(g, 0, 10, r / 62, (B % 41) < 2 ? 'blink' : bt > 0.45 ? 'wow' : 'smile');
    g.restore();
  }
  function tape(g, x, y, w, rot, key) { const s = cutSprite('tape' + key, w, 34, 'rgba(240,226,180,0.78)', { shadow: false, tear: 1.2, grain: 0.4, shade: false }); put(g, s, x, y, rot); }

  function drawWorld(g, c, key, cue) {
    const w = W_[key], tq = q2(c.t);
    g.drawImage(staticWorld(key, c.W, c.H), 0, 0);
    const d = w.deco, dense = key.startsWith('chorus') || key === 'outro';
    if (d.includes('burst')) burst(g, c, tq, w.burst);
    if (d.includes('rings')) rings(g, c, tq);
    if (d.includes('stars')) stars(g, c, tq, key === 'cta' ? 14 : 18);
    if (d.includes('moon')) moon(g, c, tq);
    if (d.includes('clouds')) clouds(g, c, tq, hs(key), key.startsWith('fact') ? 2 : 3, 300);
    if (d.includes('sun')) sun(g, c, tq, c.W - 190, 180, 72);
    if (d.includes('city')) city(g, c, tq);
    if (d.includes('birds')) birds(g, c, tq);
    if (d.includes('balloons')) balloons(g, c, tq);
    if (d.includes('planes')) planes(g, c, tq);
    if (d.includes('stickers') && cue) stickers(g, c, cue, dense ? 12 : 5);
    if (d.includes('bunting')) { bunting(g, c, tq, hs(key) % 7, -8, 13); if (dense) bunting(g, c, tq + 0.4, hs(key) % 7 + 3, 64, 17); }
  }

  // ---------- word cards ----------
  const ASC = 0.8, DESC = 0.27;
  function cardLayout(g, words, size, maxW, family = DISP) {
    const pad = size * 0.2, gap = size * 0.1, items = [];
    for (const w of words) { const tw = M.measure(g, w.w, { size, family, weight: 400 }); items.push({ ...w, tw, cw: tw + pad * 2 }); }
    const rows = [[]]; let x = 0;
    for (const it of items) { if (x > 0 && x + it.cw > maxW) { rows.push([]); x = 0; } rows[rows.length - 1].push(it); x += it.cw + gap; }
    const out = []; let maxRow = 0;
    rows.forEach((r, ri) => { const rw = r.reduce((a, it) => a + it.cw, 0) + gap * (r.length - 1); maxRow = Math.max(maxRow, rw); let xx = -rw / 2; r.forEach((it) => { out.push({ ...it, x: xx + it.cw / 2, row: ri }); xx += it.cw + gap; }); });
    out.rows = rows.length; out.rowH = size * (ASC + DESC + 0.12); out.size = size; out.maxRow = maxRow; out.ch = size * (ASC + DESC);
    return out;
  }
  const LAY = new Map();
  function fitCards(g, key, words, sizes, maxW, maxH, maxRows = 3) {
    const k = key + '|' + maxW + '|' + maxH; let L = LAY.get(k); if (L) return L;
    const ok = (L, rows) => L.rows <= rows && L.rows * L.rowH <= maxH && L.maxRow <= maxW;   // same test as before the sweep
    L = null;
    for (const s of sizes) { const T = cardLayout(g, words, s, maxW); if (ok(T, maxRows)) { L = T; break; } }
    // long text: allow more rows (and a few smaller, still readable sizes) before giving up; never below 84px
    if (!L) { const lo = sizes[sizes.length - 1], more = [...sizes, lo * 0.9, lo * 0.8, lo * 0.72].filter((x) => x >= 84);
      for (const s of more) { const T = cardLayout(g, words, s, maxW); if (ok(T, 7)) { L = T; break; } } }
    if (!L) L = cardLayout(g, words, Math.max(84, sizes[sizes.length - 1] * 0.72), maxW);
    LAY.set(k, L); return L;
  }
  // a word on a torn card. sc = pop scale; hero = orange
  function card(g, it, cx, cy, size, rot, sc, hero, key, family = DISP, tilt = 0) {
    if (sc <= 0.001) return;
    const h = size * (ASC + DESC), col = hero ? P.orange : P.paper;
    const s = cutSprite('card' + key + '|' + Math.round(it.cw) + '|' + Math.round(h) + col, it.cw, h, col, hero ? { crayon: P.orangeD, crAl: 0.35, rim: true, tear: 2.4 } : { crayon: '#e3d5b5', crAl: 0.4, tear: 2.4 });
    g.save(); g.translate(cx, cy); g.rotate(rot + tilt); g.scale(sc, sc);
    g.drawImage(s.c, -s.w / 2 - s.pad, -s.h / 2 - s.pad);
    M.text(g, it.w, -it.tw / 2, -h / 2 + size * (ASC + 0.03), { size, family, weight: 400, color: P.ink });
    g.restore();
  }
  // a hand-lettered tag. returns its height
  function tag(g, str, x, y, size, o = {}) {
    const tw = M.measure(g, str, { size, family: HANDF, weight: 400 }), w = tw + size * 0.9, h = size * 1.45, col = o.color || P.paper;
    const s = cutSprite('tag' + str + size + col, w, h, col, { tear: 1.6, sb: 10, sy: 5, crayon: o.color ? 'rgba(255,255,255,0.5)' : '#e6d9bd', crAl: 0.3 });
    const ax = o.align === 'center' ? -w / 2 : o.align === 'right' ? -w : 0;
    g.save(); g.translate(x + ax + w / 2, y + h / 2); g.rotate(o.rot || 0); g.scale(o.sc ?? 1, o.sc ?? 1);
    g.drawImage(s.c, -w / 2 - s.pad, -h / 2 - s.pad);
    M.text(g, str, -tw / 2, size * 0.36, { size, family: HANDF, weight: 400, color: o.ink || P.ink });
    if (o.tape) tape(g, 0, -h / 2, 110, -0.05, 'k');
    g.restore();
    return { w, h };
  }

  // ---------- the film's own title (for pre-roll, gaps and an empty end card) ----------
  const MAIN_TITLE = (() => {
    const ts = MAIN.filter((c) => c.type === 'title' && String(c.text || '').trim());
    if (String(TL.title || '').trim()) return String(TL.title).trim();
    if (ts.length) return ts.slice().sort((a, b) => b.text.split(/\s+/).length - a.text.split(/\s+/).length)[0].text.trim();
    const f = MAIN.find((c) => c.type === 'fact' && c.big); return f ? String(f.big) : '';
  })();
  const FIRST_T0 = MAIN.length ? MAIN[0].t0 : Infinity;
  const mainBefore = (t) => { let p = null; for (const c of MAIN) if (c.t1 <= t) p = c; return p; };
  // no main cue on screen: before the first cue the title is already laid out (frame 0 is a finished card);
  // in a mid-film gap the buddy bounces with the title on a tag.
  function idle(g, c, lt, pre) {
    const { W, H } = c;
    const words = MAIN_TITLE.split(/\s+/).filter(Boolean).map((w) => ({ w }));
    if (pre && words.length) {
      const L = fitCards(g, 'idle' + MAIN_TITLE, words, [230, 210, 190, 170, 150, 130], W - MARGIN * 2 - 60, H - 560, 3);
      const hi = words.findIndex((w) => HERO.test(w.w)), hI = hi >= 0 ? hi : words.length - 1;
      const y0 = Math.max(MARGIN + 20 + L.ch / 2, H * 0.52 - (L.rows - 1) * L.rowH / 2);
      L.forEach((it, i) => { const r = M.rng(hs(it.w) + i); card(g, it, W / 2 + it.x, y0 + it.row * L.rowH, L.size, (r() - 0.5) * 0.08, 1, i === hI, 'i' + i + it.w, DISP); });
      return;
    }
    buddy(g, c, W / 2, H * 0.5, 170, pop(lt - 0.05));
    if (MAIN_TITLE) { const tw = M.measure(g, MAIN_TITLE, { size: 54, family: HANDF }), sz = tw > W - MARGIN * 2 - 80 ? 40 : 54; const ln = M.wrap(g, MAIN_TITLE, W - MARGIN * 2 - 80, { size: sz, family: HANDF });
      ln.slice(0, 2).forEach((l, i) => { const s = pop(lt - 0.3 - i * 0.1); if (s > 0) tag(g, l, W / 2, H * 0.5 + 230 + i * sz * 1.6, sz, { align: 'center', rot: i % 2 ? 0.015 : -0.02, sc: s, tape: i === 0 }); }); }
  }

  // ---------- context ----------
  function prevMain(cue) { const i = MAIN.indexOf(cue); return i > 0 ? MAIN[i - 1] : null; }
  const EDGE = (() => { const r = M.rng(99), p = []; for (let y = -20; y <= 1100; y += 18) p.push([(r() - 0.5) * 34, y]); return p; })();

  window.STYLE = {
    name: 'cutpaper',
    fonts: [`400 100px "${DISP}"`, `400 40px "${HANDF}"`],
    bg(g, c) {
      const { W, H } = c, cue = c.cue;
      const before = cue ? null : mainBefore(c.t);
      const key = cue ? cue._world : before ? before._world : (MAIN.find((x) => x.type === 'title') || {})._world || 'title';
      const prev = cue && prevMain(cue), lt = cue ? c.t - cue.t0 : 1;
      const p = prev && prev._world !== key ? M.ease.outCubic(M.clamp((q2(lt) + 1 / 12) / 0.34)) : 1;
      if (p < 1) {
        drawWorld(g, c, prev._world, prev);
        const X = -60 + p * (W + 140);
        g.save(); g.beginPath(); g.moveTo(-10, -30); EDGE.forEach(([dx, y]) => g.lineTo(X + dx, y)); g.lineTo(-10, H + 30); g.closePath();
        g.shadowColor = 'rgba(35,20,10,0.4)'; g.shadowBlur = 18; g.shadowOffsetX = 8; g.fillStyle = W_[key].wall; g.fill(); g.restore();
        g.save(); g.beginPath(); g.moveTo(-10, -30); EDGE.forEach(([dx, y]) => g.lineTo(X + dx, y)); g.lineTo(-10, H + 30); g.closePath(); g.clip();
        drawWorld(g, c, key, cue); g.restore();
        g.strokeStyle = 'rgba(255,252,240,0.95)'; g.lineWidth = 7; g.beginPath(); EDGE.forEach(([dx, y], i) => i ? g.lineTo(X + dx, y) : g.moveTo(X + dx, y)); g.stroke();
      } else drawWorld(g, c, key, cue);
      if (!cue) idle(g, c, before ? c.t - before.t1 : 1, c.t < FIRST_T0);
    },
    cues: {
      title(g, cue, c) {
        const { W, H, M, lt, dur } = c;
        const words = String(cue.text || '').split(/\s+/).filter(Boolean).map((w) => ({ w }));
        if (!words.length) return;
        let L = fitCards(g, 'title' + cue.text, words, [230, 210, 190, 170, 150, 130], W - MARGIN * 2 - 60, H - 560, 3);
        if (L.size < 130) L = fitCards(g, 'title' + cue.text, words, [130, 120, 110, 100], W - MARGIN * 2 - 60, H - (cue.kicker ? 280 : MARGIN + 20) - MARGIN - (cue.sub ? 140 : 20), 5);
        const heroI = Math.max(0, words.findIndex((w) => HERO.test(w.w))) || words.length - 1;
        const hi = words.findIndex((w) => HERO.test(w.w)); const hI = hi >= 0 ? hi : words.length - 1;
        const out = M.ease.inExpo(M.map(lt, dur - 0.25, dur));
        const subH = cue.sub ? 44 + 52 * 1.45 : 0, kickB = cue.kicker ? 280 : MARGIN + 20;
        const y0 = M.clamp(H * 0.52 - (L.rows - 1) * L.rowH / 2, kickB + L.ch / 2, Math.max(kickB + L.ch / 2, H - MARGIN - subH - L.ch / 2 - (L.rows - 1) * L.rowH));
        const off = cue.t0 === 0 ? -0.45 : 0;
        L.forEach((it, i) => {
          const r = M.rng(hs(it.w) + i), rot = (r() - 0.5) * 0.08;
          const s = pop(lt - 0.12 * i - 0.1 - off);
          card(g, it, W / 2 + it.x, y0 + it.row * L.rowH + q2(out) * 0 + out * 700, L.size, rot, s, i === hI, 't' + i + it.w, DISP, out * 0.4);
        });
        void heroI;
        if (cue.kicker) { const s = pop(lt - 0.05 - off * 0.5); if (s > 0) tag(g, cue.kicker, W / 2, 200 - out * 300, 50, { align: 'center', rot: -0.03, sc: s, tape: true }); }
        if (cue.sub) { const s = pop(lt - 0.7); if (s > 0) M.wrap(g, cue.sub, W - MARGIN * 2 - 120, { size: 52, family: HANDF }).slice(0, 2).forEach((ln, k) => tag(g, ln, W / 2, y0 + (L.rows - 1) * L.rowH + L.ch / 2 + 44 + k * 82 + out * 500, 52, { align: 'center', rot: k % 2 ? -0.015 : 0.02, sc: s })); }
      },

      lyric(g, cue, c) {
        const { W, H, M, t } = c;
        const li = M.lineAt(cue, t), line = cue.lines[li];
        if (!line || t < line.t0 - 0.3 || t > line.t1 + 0.25) return;
        const cap = capAt(t), top = 215, bottom = H - MARGIN - (cap ? 200 : 40);
        const sizes = cue.hero ? [290, 260, 235, 210, 190, 170, 150, 130] : [250, 225, 205, 185, 165, 145, 125];
        const L = fitCards(g, 'l' + line.t0 + (cap ? 'c' : ''), line.words, sizes, W - MARGIN * 2 - 40, bottom - top, 3);
        const blockH = (L.rows - 1) * L.rowH + L.ch;
        const cy0 = (top + bottom) / 2 - blockH / 2 + L.ch / 2;
        const ex = M.clamp(q2(t - line.t1) / 0.22);
        L.forEach((it, i) => {
          const r = M.rng(hs(it.w) + i * 31 + Math.round(line.t0 * 10)), rot = (r() - 0.5) * 0.07;
          const s = pop(t - it.s + 0.08);
          const hero = HERO.test(it.w);
          const dy = ex * ex * (500 + r() * 300), dr = ex * (r() - 0.5) * 0.8;
          card(g, it, W / 2 + it.x, cy0 + it.row * L.rowH + dy, L.size, rot, s, hero, 'l' + line.t0 + i, DISP, dr);
        });
      },

      fact(g, cue, c) {
        const { W, H, M, lt, dur } = c;
        const out = M.ease.inExpo(M.map(lt, dur - 0.25, dur));
        const size = Math.min(M.fit(g, cue.big, W * 0.62, { family: DISP, weight: 400 }, 120, 300), 300);
        const L = cardLayout(g, [{ w: cue.big }], size, 4000);
        const it = L[0], cx = MARGIN + 30 + it.cw / 2, cy = 300 + L.ch / 2;
        if (cue.kicker) tag(g, cue.kicker, MARGIN + 20, 140 - out * 300, 50, { rot: -0.04, sc: pop(lt - 0.05), tape: true });
        card(g, it, cx, cy - (cue.kicker ? 0 : 60) + out * 900, size, -0.035, pop(lt - 0.15), true, 'f' + cue.big, DISP, out * 0.5);
        const lines = M.wrap(g, cue.label, 1150, { size: 66, family: HANDF });
        let y = cy + L.ch / 2 + 50;
        lines.forEach((l, i) => { const s = pop(lt - 0.45 - i * 0.1); if (s > 0) tag(g, l, MARGIN + 50 + i * 30, y + out * 800, 66, { rot: (i % 2 ? 0.015 : -0.012), sc: s }); y += 66 * 1.45 + 14; });
        buddy(g, c, W - 290, H - 300, 150, pop(lt - 0.6) * (1 - out));
        if (cue.note) { const s = pop(lt - 0.9); if (s > 0) M.wrap(g, cue.note, W - MARGIN * 2 - 560, { size: 44, family: HANDF }).forEach((ln, k) => tag(g, ln, MARGIN + 80, y + 10 + k * 70 + out * 800, 44, { rot: 0.02, sc: s, color: P.yellow })); }
      },

      facts(g, cue, c) {
        const { W, H, M, t } = c;
        const i = M.lastOf(cue.items, t); if (i < 0) return;
        if (cue.kicker) tag(g, cue.kicker, W / 2, 130, 50, { align: 'center', rot: -0.02, sc: pop(t - cue.t0), tape: true });
        // progress pegs
        cue.items.forEach((_, k) => { const s = cutSprite('peg' + (k <= i), 40, 40, k <= i ? P.ink : P.paper, { tear: 1, sb: 5, sy: 3, grain: 0.4 }, (a, b) => circPts(a / 2, b / 2, a / 2, 24)); put(g, s, W / 2 - (cue.items.length - 1) * 35 + k * 70, 260, 0, k === i ? pop(t - cue.items[k].t) : 1); });
        for (let k = Math.max(0, i - 1); k <= i; k++) {
          const it = cue.items[k], lt = t - it.t, leaving = k < i ? M.clamp(q2(t - cue.items[i].t) / 0.15) : 0;
          if (leaving >= 1) continue;
          const size = Math.min(M.fit(g, it.big, W * 0.66, { family: DISP, weight: 400 }, 120, 270), 270);
          const L = cardLayout(g, [{ w: it.big }], size, 4000), cd = L[0];
          const r = M.rng(k * 9 + 1), rot = (r() - 0.5) * 0.09;
          const cx = W / 2 - leaving * leaving * 1400 * (k % 2 ? -1 : 1), cy = 560;
          card(g, cd, cx, cy, size, rot, k === i ? pop(lt) : 1, k === i, 'fs' + it.big, DISP, leaving * 0.6);
          if (k === i) { const s = pop(lt - 0.12); if (s > 0) tag(g, it.label, W / 2, cy + L.ch / 2 + 50, 64, { align: 'center', rot: -rot * 0.6, sc: s }); }
        }
      },

      caption(g, cue, c) {
        const { W, H, M, lt, dur } = c;
        const pin = M.e(q2(lt), 0, 0.35, M.ease.outBack), pout = M.e(q2(lt), dur - 0.22, dur, M.ease.inCubic);
        const size = 46, y = H - MARGIN - size * 1.45 + (1 - pin) * 220 + pout * 220;
        tag(g, cue.text, MARGIN + 10, y, size, { rot: -0.01, tape: true });
      },

      cta(g, cue, c) {
        const { W, H, M, lt } = c;
        const lines = String(cue.text || MAIN_TITLE).split('|').map((s) => s.trim()).filter(Boolean);
        if (!lines.length && !cue.date) { idle(g, c, lt, false); return; }
        if (cue.kicker) tag(g, cue.kicker, W / 2, 110, 42, { align: 'center', rot: -0.02, sc: pop(lt - 0.5), tape: true });
        const Ls = lines.map((ln) => fitCards(g, 'cta' + ln, ln.split(/\s+/).map((w) => ({ w })), [180, 165, 150, 135, 120], W - MARGIN * 2 - 80, lines.length > 1 ? 240 : 420, 1));
        const dsize = 88, DL = cue.date ? cardLayout(g, [{ w: cue.date }], dsize, 4000) : null;
        const subs = cue.sub ? M.wrap(g, cue.sub, 1680, { size: 38, family: HANDF }) : [];
        const total = Ls.reduce((a, L) => a + L.rows * L.rowH, 0) + (DL ? DL.ch + 40 : 0) + (subs.length ? (subs.length - 1) * 66 + 56 : 0);
        let y = Math.max(200, (200 + H - MARGIN - total) / 2);
        Ls.forEach((L, li) => {
          const cy = y + L.ch / 2;
          L.forEach((it, i) => { const r = M.rng(hs(it.w) + li), rot = (r() - 0.5) * 0.06; card(g, it, W / 2 + it.x, cy + it.row * L.rowH, L.size, rot, pop(lt - 0.55 - li * 0.25 - i * 0.1), false, 'cta' + li + i, DISP); });
          y += L.rows * L.rowH;
        });
        if (DL) { card(g, DL[0], W / 2, y + 14 + DL.ch / 2, dsize, -0.025, pop(lt - 1.2), true, 'ctad', DISP); y += DL.ch + 40; }
        subs.forEach((l, i) => { const s = pop(lt - 1.6 - i * 0.12); if (s > 0) tag(g, l, W / 2, y + i * 66, 38, { align: 'center', rot: i % 2 ? 0.01 : -0.01, sc: s }); });
      },
    },
    post(g, c) { M.vignette(g, c.W, c.H, 0.16, '60,35,15'); },
  };
})();
