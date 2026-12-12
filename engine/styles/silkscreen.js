/* STYLE: silkscreen — a screen-printed travel poster of Alberta, printed on camera.
 * Port of the "Silkscreen Travel Poster" grammar from Lemo-Opuscar (MIT, © 2026 LemoLab,
 * github.com/lemomo-ai/lemo-opuscar, styles/silkscreen-poster/STYLE.md). Original code, none of theirs.
 * Flat opaque inks (≤ 6 per palette + paper), stepped-band skies (no gradients), 1–3 px registration
 * offsets with paper slivers, ink rims, paper fibre + pinholes. Generic Rockies / foothills / prairie
 * planes. Every reveal is a linear squeegee pull; nothing fades. Each section is re-inked in a new
 * palette by a diagonal squeegee; on chorus downbeats the layers slip loose and snap into register.
 * Type: Bebas Neue (display), Oswald (tracked labels), Archivo Narrow (strip text).
 */
(function () {
  const W = 1920, H = 1080, MG = 96;
  const PAPER = '#F2E8D2';
  const D = 'Bebas Neue', LB = 'Oswald', NW = 'Archivo Narrow';
  const TEXT_BASE = 540;               // last lyric baseline: the sky zone above the landscape

  // ---------- palettes (≤ 6 inks each; paper is the 7th "colour") ----------
  const PAL = {
    dawn:    { sky1: '#F6CD98', sky2: '#EE9A73', far: '#9A7FA8', mid: '#3E7079', near: '#1E3B3F', sun: '#FFD15C' },
    noon:    { sky1: '#E6EFE2', sky2: '#86BCD0', far: '#D6B25E', mid: '#7C9A4A', near: '#1D4331', sun: '#F7D44C' },
    golden:  { sky1: '#F7D787', sky2: '#E9A94F', far: '#A57C68', mid: '#5E7A45', near: '#2B3A28', sun: '#FFE9A6' },
    dusk:    { sky1: '#F4B461', sky2: '#D8613F', far: '#7C3E5F', mid: '#43325A', near: '#1B1B2F', sun: '#FFD580' },
    harvest: { sky1: '#F8E3A8', sky2: '#E8A04A', far: '#D9A441', mid: '#9C5B2E', near: '#2A2420', sun: '#FFDF6E' },
    winter:  { sky1: '#EEF1F4', sky2: '#B8C9D9', far: '#8B9BB0', mid: '#4A5D78', near: '#1F2A3C', sun: '#F2B134' },
    night:   { sky1: '#1E2944', sky2: '#2C3C5E', far: '#44587E', mid: '#2A3756', near: '#0F1527', sun: '#F3D37A' },
    ember:   { sky1: '#F8CDB4', sky2: '#E0705A', far: '#B5486A', mid: '#5A2E52', near: '#24162E', sun: '#FFD98A' },
    sunrise: { sky1: '#FBE1B0', sky2: '#F29B6B', far: '#C47C8E', mid: '#3F6A7A', near: '#1B3340', sun: '#FFD36E' },
  };
  // [time the new pull lands, scene, palette, role] — built from the timeline in build(): a new pull on each section change,
  // on a long stretch of singing, after a chorus, and for the call to action (the tuning song gave 0, 21.8, 49.2, 61.25, 84 ...).
  let SCHED = [[0, 'A', 'dawn', 'start']];
  const OTHER = [['B', 'noon'], ['A', 'golden'], ['B', 'harvest'], ['A', 'winter'], ['B', 'harvest']];
  function buildSched(TL) {
    const cues = (TL.cues || []).filter((c) => c.type !== 'caption').slice().sort((a, b) => a.t0 - b.t0);
    const dur = TL.duration || (cues.length ? Math.max(...cues.map((c) => c.t1)) : 10);
    let marks = [], prevSec = null, chorusOpen = false;
    for (const c of cues) {
      if (c.t0 <= 0.5) { if (c.type === 'lyric') prevSec = c.section || 'verse'; continue; }
      if (c.type === 'lyric') {
        const sec = c.section || 'verse';
        if (prevSec !== null && (sec !== prevSec || c.t1 - c.t0 >= 8)) { marks.push([c.t0, sec]); chorusOpen = sec === 'chorus'; }
        prevSec = sec;
      } else if (c.type === 'cta') { marks.push([c.t0, 'cta']); chorusOpen = false; }
      else if (chorusOpen) { marks.push([c.t0, 'other']); chorusOpen = false; }
    }
    // a film with little or no section structure (narration, explainers): re-ink on its title / fact cards too
    if (marks.length < 2 + dur / 40) {
      const extra = cues.filter((c) => c.t0 > 0.5 && /^(title|fact|facts)$/.test(c.type)).map((c) => [c.t0, 'other']);
      marks = marks.concat(extra).sort((a, b) => a[0] - b[0]);
    }
    const out = [[0, 'start']];
    for (const m of marks) { const last = out[out.length - 1];
      if (m[0] - last[0] >= 2.5) out.push(m); else if (out.length > 1 && last[1] === 'other') out[out.length - 1] = m; }
    let nOther = 0, nChorus = 0;
    return out.map(([t, role], i) => {
      let sp;
      if (i === 0) sp = ['A', 'dawn'];
      else if (role === 'chorus') sp = ['A', nChorus++ % 2 ? 'ember' : 'dusk'];
      else if (role === 'bridge') sp = ['C', 'night'];
      else if (role === 'outro') sp = ['C', 'sunrise'];
      else if (role === 'cta') sp = ['A', 'dawn'];
      else sp = OTHER[nOther++ % OTHER.length];
      return [t, sp[0], sp[1], role];
    }).map((e, i, a) => { // never re-ink in the palette already on the press
      if (i > 0 && e[2] === a[i - 1][2]) { let k = 0; do { const o = OTHER[(nOther + k++) % OTHER.length]; e[1] = o[0]; e[2] = o[1]; } while (e[2] === a[i - 1][2]); }
      return e;
    });
  }
  const PRE = 0.30, POST = 0.06;       // squeegee crosses the frame from T-PRE to T+POST (linear)
  const BLADE_TAN = Math.tan(-12 * Math.PI / 180);
  const HERO = { test: (w) => window.M.hero(w) };   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)

  // ---------- colour helpers ----------
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const lum = (h) => { const c = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const accentOn = (bg, acc) => (contrast(acc, bg) >= 4.5 ? acc : PAPER);
  const pick = (bg, opts) => opts.reduce((best, o) => (contrast(o, bg) > contrast(best, bg) ? o : best), opts[0]);
  const shade = (h, k) => { const c = rgb(h); return `rgb(${c.map((v) => Math.round(v * k)).join(',')})`; };
  const tint = (h, k) => { const c = rgb(h), p = rgb(PAPER); return `rgb(${c.map((v, i) => Math.round(v + (p[i] - v) * k)).join(',')})`; };

  let M, S = null;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // ---------- geometry ----------
  function md(a, b, amp, depth, r, out) { // midpoint displacement between a and b (excl. a)
    if (depth <= 0) { out.push(b); return; }
    const m = [(a[0] + b[0]) / 2 + (r() - 0.5) * amp * 0.4, (a[1] + b[1]) / 2 + (r() - 0.5) * amp];
    md(a, m, amp * 0.55, depth - 1, r, out); md(m, b, amp * 0.55, depth - 1, r, out);
  }
  function ridgePts(keys, seed, rough = 36, depth = 4) {
    const r = M.rng(seed), pts = [keys[0]];
    for (let i = 1; i < keys.length; i++) md(keys[i - 1], keys[i], rough * Math.min(1, Math.hypot(keys[i][0] - keys[i - 1][0], keys[i][1] - keys[i - 1][1]) / 160), depth, r, pts);
    return pts;
  }
  function polyPath(pts, closeBottom = H + 40) {
    const p = new Path2D(); p.moveTo(pts[0][0], closeBottom);
    for (const q of pts) p.lineTo(q[0], q[1]);
    p.lineTo(pts[pts.length - 1][0], closeBottom); p.closePath(); return p;
  }
  function pine(p, x, base, h, w, seed) { // one outline of drooping tiers + trunk
    const r = M.rng(seed), tiers = 5 + Math.floor(r() * 3);
    const pts = [[x, base - h]];
    for (let i = 1; i <= tiers; i++) {
      const u = i / tiers, y = base - h + h * 0.88 * u, hw = w * (0.18 + 0.82 * u) * (0.9 + r() * 0.2);
      pts.push([x + hw, y + h * 0.035]); pts.push([x + hw * 0.42, y - h * 0.035]);
    }
    const right = pts.slice(1);
    p.moveTo(x, base - h);
    right.forEach((q) => p.lineTo(q[0], q[1]));
    p.lineTo(x + w * 0.07, base - h * 0.1); p.lineTo(x + w * 0.07, base + 4); p.lineTo(x - w * 0.07, base + 4); p.lineTo(x - w * 0.07, base - h * 0.1);
    for (let i = right.length - 1; i >= 0; i--) p.lineTo(2 * x - right[i][0], right[i][1]);
    p.closePath();
  }
  function cloud(p, x, base, w, seed) { // flat stacked cumulus, flat bottom
    const r = M.rng(seed), n = 5;
    for (let i = 0; i < n; i++) { const cx = x + (i + 0.5) * w / n + (r() - 0.5) * 20, rad = w / n * (0.6 + r() * 0.55) * (i === 2 ? 1.4 : 1); p.moveTo(cx + rad, base); p.arc(cx, base, rad, 0, Math.PI, true); }
    p.rect(x, base - 1, w, 2);
  }
  function peaksOf(pts, keys) { return keys.slice(1, -1).map((k, i) => ({ k, i: i + 1 })).filter((o) => o.k[1] < keys[o.i - 1][1] && o.k[1] < keys[o.i + 1][1]).map((o) => ({ x: o.k[0], y: o.k[1], lx: keys[o.i - 1][0], ly: keys[o.i - 1][1], rx: keys[o.i + 1][0] })); }
  function facetPath(pk, depth) { // lit left face: from the peak along the left slope, back up a jagged crease
    const p = new Path2D(), r = M.rng(Math.round(pk.x * 3 + pk.y));
    p.moveTo(pk.x, pk.y - 2);
    p.lineTo(pk.lx - 4, pk.ly + 6); p.lineTo(pk.lx + (pk.x - pk.lx) * 0.25, pk.y + depth * 1.2);
    for (let i = 4; i >= 1; i--) { const u = i / 5; p.lineTo(pk.x + (r() - 0.3) * 26 * u + 8, pk.y + depth * u); }
    p.closePath(); return p;
  }
  function snowPath(pk, depth, seed) {
    const p = new Path2D(), r = M.rng(seed), x0 = pk.x - depth * 1.9, x1 = pk.x + depth * 1.5;
    p.moveTo(x0, pk.y - 40); p.lineTo(x1, pk.y - 40);
    const n = 7; for (let i = 0; i <= n; i++) { const x = x1 - (x1 - x0) * i / n; p.lineTo(x, pk.y + depth * (0.55 + r() * 0.6) * (1 - Math.abs(i / n - 0.45) * 0.9)); }
    p.closePath(); return p;
  }

  // Each layer: {path, ink, depth, seed, clipParts:[{path, ink}]}
  function buildA() {
    const farK = [[-40, 700], [120, 612], [260, 690], [430, 582], [600, 700], [770, 628], [905, 720], [1065, 596], [1225, 702], [1330, 664], [1440, 792], [1565, 676], [1705, 600], [1845, 690], [1960, 650]];
    const midK = [[-40, 830], [190, 722], [370, 806], [560, 700], [770, 826], [985, 734], [1150, 836], [1340, 770], [1505, 846], [1700, 744], [1960, 830]];
    const far = ridgePts(farK, 11, 40), mid = ridgePts(midK, 23, 34);
    const farP = polyPath(far), midP = polyPath(mid);
    const farParts = [], midParts = [];
    for (const pk of peaksOf(far, farK)) { farParts.push({ path: facetPath(pk, pk.lx ? (pk.ly - pk.y) * 0.9 : 80), ink: 'sky1L' }); farParts.push({ path: snowPath(pk, 46, pk.x | 0), ink: 'paper' }); }
    for (const pk of peaksOf(mid, midK)) midParts.push({ path: facetPath(pk, (pk.ly - pk.y) * 0.85), ink: 'far' });
    // prairie: base field + perspective stripes
    const pra = new Path2D(); pra.rect(-40, 872, W + 80, H - 832);
    const stripes = new Path2D(); let y = 884, h = 3;
    while (y < H) { stripes.rect(-40, y, W + 80, h); y += h * 2.4 + 6; h *= 1.45; }
    // foreground: rolling ground + pine clusters
    const fg = new Path2D(); const gr = M.rng(5); fg.moveTo(-40, H + 40); for (let x = -40; x <= W + 40; x += 40) fg.lineTo(x, 1010 - 40 * Math.exp(-Math.pow((x - 140) / 260, 2)) - 46 * Math.exp(-Math.pow((x - 1800) / 240, 2)) + gr() * 4); fg.lineTo(W + 40, H + 40); fg.closePath();
    const pines = new Path2D();
    [[70, 1012, 360, 92], [180, 1000, 300, 78], [270, 1016, 230, 62], [350, 1022, 160, 46], [1590, 1022, 180, 50], [1690, 1006, 280, 72], [1800, 994, 400, 98], [1880, 1004, 250, 66]].forEach((a, i) => pine(pines, a[0], a[1], a[2], a[3], 40 + i));
    return {
      sun: { x: 1440, y: 770 }, skyTop: 560, skyBand: 700,
      layers: [
        { path: farP, ink: 'far', depth: 0.4, seed: 1, parts: farParts },
        { path: midP, ink: 'mid', depth: 0.7, seed: 2, parts: midParts },
        { path: pra, ink: 'sky2', depth: 0.85, seed: 3, parts: [{ path: stripes, ink: 'far' }] },
        { path: fg, ink: 'near', depth: 1.0, seed: 4, parts: [] },
        { path: pines, ink: 'near', depth: 1.15, seed: 5, parts: [] },
      ],
    };
  }
  function buildB() {
    const VP = [980, 800];
    const far = ridgePts([[860, 800], [960, 760], [1060, 728], [1150, 770], [1260, 704], [1380, 760], [1470, 716], [1600, 776], [1720, 722], [1840, 770], [1960, 742]], 31, 18);
    const farP = polyPath(far, 812);
    const fields = new Path2D(); fields.rect(-40, 798, W + 80, H - 758);
    const wedges = new Path2D(); const n = 26;
    for (let i = 0; i < n; i += 2) { const a = -1.2 + i * 2.4 / n, b = -1.2 + (i + 1) * 2.4 / n; wedges.moveTo(VP[0], VP[1]); wedges.lineTo(VP[0] + Math.tan(a) * 900, H + 40); wedges.lineTo(VP[0] + Math.tan(b) * 900, H + 40); wedges.closePath(); }
    const road = new Path2D(); road.moveTo(VP[0] - 3, VP[1]); road.lineTo(VP[0] + 3, VP[1]); road.lineTo(VP[0] + 230, H + 40); road.lineTo(VP[0] - 230, H + 40); road.closePath();
    const belt = new Path2D(); const br = M.rng(77);
    for (const [x0, x1] of [[-40, 640], [1240, 1960]]) { belt.moveTo(x0, 808); for (let x = x0; x <= x1; x += 18) belt.lineTo(x, 790 - br() * 16); belt.lineTo(x1, 808); belt.closePath(); }
    const clouds = new Path2D(); cloud(clouds, 180, 742, 420, 3); cloud(clouds, 1000, 726, 560, 9);
    const fence = new Path2D(); for (let i = 0; i < 9; i++) { const x = W - 130 - i * 92 + i * i * 2.5, h = 120 - i * 9; fence.rect(x, 1080 - 30 - h, 10 - i * 0.6, h); }
    fence.rect(W - 870, 1080 - 132, 760, 5); fence.rect(W - 850, 1080 - 92, 740, 5);
    const ground = new Path2D(); ground.moveTo(-40, H + 40); for (let x = -40; x <= W + 40; x += 30) ground.lineTo(x, 1046 + 6 * Math.sin(x * 0.03) + (x % 60 ? -6 : 4)); ground.lineTo(W + 40, H + 40); ground.closePath();
    return {
      sun: { x: 1560, y: 760 }, skyTop: 600, skyBand: 740, VP,
      layers: [
        { path: clouds, ink: 'paper', depth: 0.25, seed: 11, parts: [], drift: 5 },
        { path: farP, ink: 'far', depth: 0.4, seed: 12, parts: [], farMtn: true },
        { path: fields, ink: 'far', depth: 0.7, seed: 13, parts: [{ path: wedges, ink: 'mid' }] },
        { path: belt, ink: 'near', depth: 0.75, seed: 14, parts: [] },
        { path: road, ink: 'near', depth: 0.9, seed: 15, parts: [], road: true },
        { path: ground, ink: 'near', depth: 1.0, seed: 16, parts: [] },
        { path: fence, ink: 'near', depth: 1.1, seed: 17, parts: [] },
      ],
    };
  }
  function buildC() {
    const farK = [[-40, 720], [160, 640], [330, 716], [520, 596], [700, 690], [820, 650], [960, 742], [1110, 640], [1300, 600], [1460, 708], [1620, 620], [1800, 700], [1960, 660]];
    const far = ridgePts(farK, 51, 34); const farP = polyPath(far, 768);
    const farParts = []; for (const pk of peaksOf(far, farK)) farParts.push({ path: snowPath(pk, 40, pk.x | 0), ink: 'paper' });
    const refl = new Path2D(); refl.moveTo(-40, 768); for (const q of far) refl.lineTo(q[0], 768 + (768 - q[1]) * 0.55); refl.lineTo(W + 40, 768); refl.closePath();
    const lake = new Path2D(); lake.rect(-40, 764, W + 80, 220);
    const shore = new Path2D(); shore.moveTo(-40, H + 40); for (let x = -40; x <= W + 40; x += 40) shore.lineTo(x, 972 - 30 * Math.exp(-Math.pow((x - 100) / 300, 2)) - 26 * Math.exp(-Math.pow((x - 1840) / 260, 2)) + Math.sin(x * 0.07) * 3); shore.lineTo(W + 40, H + 40); shore.closePath();
    const pines = new Path2D();
    [[60, 980, 400, 96], [170, 968, 330, 82], [262, 986, 250, 64], [1650, 984, 220, 58], [1760, 970, 360, 86], [1870, 976, 300, 74]].forEach((a, i) => pine(pines, a[0], a[1], a[2], a[3], 90 + i));
    return {
      sun: { x: 960, y: 700 }, skyTop: 560, skyBand: 690, lakeY: 764,
      layers: [
        { path: farP, ink: 'far', depth: 0.4, seed: 21, parts: farParts },
        { path: lake, ink: 'sky2', depth: 0.6, seed: 22, parts: [{ path: refl, ink: 'mid' }], lake: true },
        { path: shore, ink: 'near', depth: 1.0, seed: 23, parts: [] },
        { path: pines, ink: 'near', depth: 1.15, seed: 24, parts: [] },
      ],
    };
  }

  function buildTextures() {
    // paper fibre + mottle tile (multiply), full frame, built once
    const tex = mk(W, H), g = tex.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    const mot = mk(96, 54), mg = mot.getContext('2d'), md_ = mg.createImageData(96, 54), r = M.rng(4);
    for (let i = 0; i < md_.data.length; i += 4) { const v = 243 + r() * 12; md_.data[i] = v; md_.data[i + 1] = v - 1; md_.data[i + 2] = v - 4; md_.data[i + 3] = 255; }
    mg.putImageData(md_, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(mot, 0, 0, W, H);
    g.strokeStyle = 'rgba(120,100,70,0.10)'; g.lineWidth = 1;
    for (let i = 0; i < 2600; i++) { const x = r() * W, y = r() * H, a = r() * 6.28, l = 4 + r() * 14; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 2, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    // pinholes in paper colour (show only on ink)
    const pin = mk(W, H), pg = pin.getContext('2d'); pg.fillStyle = PAPER;
    for (let i = 0; i < 520; i++) { const x = r() * W, y = r() * H, s = 0.6 + r() * 1.5; pg.beginPath(); pg.arc(x, y, s, 0, 6.283); pg.fill(); }
    // drag streaks: faint paper-coloured horizontal scratches (squeegee drag)
    pg.globalAlpha = 0.18; for (let i = 0; i < 60; i++) pg.fillRect(r() * W, r() * H, 30 + r() * 160, 1);
    return { tex, pin };
  }

  function build() {
    M = window.M;
    SCHED = buildSched(window.TIMELINE || {});
    S = { A: buildA(), B: buildB(), C: buildC(), ...buildTextures() };
    S.captions = (window.TIMELINE.cues || []).filter((q) => q.type === 'caption');
    for (const k of ['A', 'B', 'C']) S[k].layers.forEach((L) => { const r = M.rng(L.seed * 31 + 7); L.reg = [(r() - 0.5) * 4, (r() - 0.5) * 3]; const a = r() * 6.283; L.dir = [Math.cos(a), Math.sin(a) * 0.6]; });
    // stars (night): seeded, printed in batches on beats
    const r = M.rng(808); S.stars = []; for (let i = 0; i < 140; i++) S.stars.push([MG + r() * (W - 2 * MG), 40 + Math.pow(r(), 1.3) * 560, 1 + r() * 2.2, r()]);
    const rs = M.rng(909); S.snow = []; for (let i = 0; i < 160; i++) S.snow.push([rs() * W, rs() * H, 1.5 + rs() * 2.5, 20 + rs() * 40, rs() * 6.28]);
  }

  // ---------- timeline state ----------
  function schedIdx(t) { let k = 0; for (let i = 0; i < SCHED.length; i++) if (t >= SCHED[i][0] - PRE) k = i; return k; }
  // returns {cur:[scene,pal], prev, u (blade progress) or -1}
  function stateAt(t) {
    const k = schedIdx(t), T = SCHED[k][0];
    if (k > 0 && t < T + POST) return { cur: SCHED[k], prev: SCHED[k - 1], u: (t - (T - PRE)) / (PRE + POST), T };
    return { cur: SCHED[k], prev: null, u: -1, T };
  }
  const bladeX = (u, y) => -260 + u * (W + 520) + (y - H / 2) * BLADE_TAN;
  // palette in effect at a point (for text ink choice during a re-ink)
  function palAt(t, x = W / 2, y = H / 2) { const s = stateAt(t); if (s.u < 0) return PAL[s.cur[2]]; return x < bladeX(s.u, y) ? PAL[s.cur[2]] : PAL[s.prev[2]]; }
  const INTRO_END = () => (M.A.downbeats && M.A.downbeats.length ? M.A.downbeats[0] : 0); // first downbeat (4.389 on the tuning song)
  function sectionOf(t) { // for slip rules
    if (t < INTRO_END()) return 'intro';
    const r = SCHED[schedIdx(t)][3];
    return r === 'chorus' || r === 'outro' || r === 'bridge' ? r : 'verse';
  }
  // registration looseness in px: layers drift loose before a downbeat, snap on it
  function slipAt(t) {
    const DB = M.A.downbeats;
    const IE = INTRO_END();
    if (t < IE) return 10 + 2 * Math.sin(t * 2.1);
    let n = -1; for (let i = 0; i < DB.length; i++) if (DB[i] > t) { n = i; break; }
    const sec = sectionOf(t);
    const rule = sec === 'chorus' ? [1, 11] : sec === 'outro' ? [2, 7] : sec === 'bridge' ? [4, 4] : [4, 4];
    let v = 0;
    if (n >= 0 && n % rule[0] === 0) { const lead = DB[n] - t; if (lead < 0.36) v = rule[1] * (1 - lead / 0.36); }
    const p = n > 0 ? DB[n - 1] : -9, after = t - p; // tiny overshoot after the snap
    if (after < 0.12 && (n - 1) % rule[0] === 0) v -= rule[1] * 0.18 * (1 - after / 0.12);
    if (t < IE + 0.12) v -= 2 * (1 - (t - IE) / 0.12);
    return v;
  }

  // ---------- printing ----------
  const inkOf = (pal, role) => role === 'paper' ? PAPER : role === 'sky1L' ? pal.sky1 : pal[role];
  function inkFill(g, path, color, off, rim = true) {
    g.save(); g.translate(off[0], off[1]);
    if (rim) { g.fillStyle = shade(color, 0.86); g.translate(1.2, 1.2); g.fill(path); g.fillStyle = tint(color, 0.22); g.translate(-2.0, -2.0); g.fill(path); g.translate(0.8, 0.8); }
    g.fillStyle = color; g.fill(path); g.restore();
  }
  function drawSky(g, sc, pal) {
    g.fillStyle = pal.sky1; g.fillRect(0, 0, W, H);
    // stepped bands: thin stripes of sky2 that thicken toward the horizon, then solid sky2
    g.fillStyle = pal.sky2; let y = sc.skyTop, h = 3, gap = 22;
    while (y < sc.skyBand) { g.fillRect(0, y, W, h); y += h + gap; h *= 1.55; gap *= 0.78; }
    g.fillRect(0, sc.skyBand, W, H - sc.skyBand);
  }
  function drawSun(g, sc, pal, t, c, rings, sx, sy) {
    const x = sx ?? sc.sun.x, y = sy ?? sc.sun.y;
    g.fillStyle = pal.sun;
    g.beginPath(); g.arc(x, y, 138, 0, 6.283); g.fill();
    for (let i = 0; i < rings; i++) { const r0 = 168 + i * 34; g.beginPath(); g.arc(x, y, r0 + 12, 0, 6.283); g.arc(x, y, r0, 0, 6.283, true); g.fill('evenodd'); }
  }
  function drawRays(g, sc, pal, t) { // chorus: stepped sunburst wedges, re-inked a step on every downbeat
    const n = 18, DB = M.A.downbeats, k = Math.max(0, M.lastOf(DB, t)), rot = (k % 2) * Math.PI / n;
    g.save(); g.beginPath(); g.rect(0, 0, W, sc.skyBand + 4); g.clip();
    g.fillStyle = pal.sky2; g.beginPath();
    for (let i = 0; i < n; i++) { const a = rot + i * 2 * Math.PI / n, b = a + Math.PI / n * 0.62; g.moveTo(sc.sun.x, sc.sun.y); g.lineTo(sc.sun.x + Math.cos(a) * 2600, sc.sun.y + Math.sin(a) * 2600); g.lineTo(sc.sun.x + Math.cos(b) * 2600, sc.sun.y + Math.sin(b) * 2600); g.closePath(); }
    g.fill(); g.restore();
    // re-establish the clean sky1 reading zone behind type: rays only outside the type block
  }

  function drawScene(g, sid, pname, t, c, k) { // k: schedule entry being printed (its start / end time drive stars and sunrise)
    const T0 = SCHED[k][0], T1 = SCHED[k + 1] ? SCHED[k + 1][0] : (window.TIMELINE.duration || T0 + 26);
    const sc = S[sid], pal = PAL[pname], slip = slipAt(t), loose = Math.max(0, slip);
    drawSky(g, sc, pal);
    const chorus = pname === 'dusk' || pname === 'ember';
    if (chorus) drawRays(g, sc, pal, t);
    if (pname === 'night') { // stars: printed in batches, one batch per beat
      const b = Math.max(0, M.beatIndex(t) - M.beatIndex(T0)), nStar = Math.min(S.stars.length, 30 + b * 6);
      g.fillStyle = PAPER; for (let i = 0; i < nStar; i++) { const s = S.stars[i]; g.fillRect(s[0], s[1], s[2], s[2]); }
    }
    // sun: ring count grows on beats through a section (a ring per downbeat, up to 4)
    const st = stateAt(t), dbs = Math.max(0, M.lastOf(M.A.downbeats, t) - M.lastOf(M.A.downbeats, st.T));
    let sy = sc.sun.y; if (pname === 'sunrise') sy = sc.sun.y + 70 - 120 * M.clamp((t - T0) / (T1 - T0));
    drawSun(g, sc, pal, t, c, Math.min(3, 1 + Math.floor(dbs / 2)), sc.sun.x, sy);
    for (const L of sc.layers) {
      const k = loose * L.depth, off = [L.reg[0] + L.dir[0] * k, L.reg[1] + L.dir[1] * k];
      if (L.drift) off[0] += ((t * L.drift) % 400) - 200;
      const col = inkOf(pal, L.ink);
      if (loose > 1.5) { g.save(); g.globalAlpha = 0.28 * Math.min(1, loose / 8); g.translate(off[0] + 7, off[1] + 7); g.fillStyle = pal.near; g.fill(L.path); g.restore(); }
      // paper sliver: the registered position is bare paper where the ink has slipped
      g.save(); g.translate(L.drift ? off[0] - L.reg[0] : 0, 0); g.fillStyle = PAPER; g.fill(L.path); g.restore();
      inkFill(g, L.path, col, off, L.ink !== 'paper');
      for (const P of L.parts) { g.save(); g.translate(off[0], off[1]); g.clip(L.path); g.translate(1.5, 1); g.fillStyle = inkOf(pal, P.ink); g.fill(P.path); g.restore(); }
      if (L.road) drawRoute(g, sc, pal, t, off);
      if (L.lake) drawGlints(g, sc, pal, t, off, sy);
    }
    if (pname === 'winter') { // falling snow in paper ink, pure function of t
      g.fillStyle = PAPER;
      for (const s of S.snow) { const y = (s[1] + t * s[3]) % (H + 20) - 10, x = (s[0] + Math.sin(t * 0.6 + s[4]) * 18 + W) % W; if (y > 96 && y < TEXT_BASE + 20 && x > MG - 20 && x < W - MG + 20) continue; g.fillRect(x, y, s[2], s[2]); }
    }
  }
  function drawRoute(g, sc, pal, t, off) { // accent dashes stamped one per beat from the viewer out to the horizon
    const T0 = stateAt(t).T, n = Math.max(0, M.beatIndex(t) - M.beatIndex(T0) + 1), VP = sc.VP;
    g.save(); g.translate(off[0] + 2, off[1] + 1); g.fillStyle = pal.sun;
    for (let i = 0; i < Math.min(n, 18); i++) {
      const z0 = 1 + i * 0.62, z1 = z0 + 0.3, y0 = VP[1] + 300 / z0, y1 = VP[1] + 300 / z1, w0 = 22 / z0, w1 = 22 / z1;
      if (y0 > H + 20) continue;
      g.beginPath(); g.moveTo(VP[0] - w0, y0); g.lineTo(VP[0] + w0, y0); g.lineTo(VP[0] + w1, y1); g.lineTo(VP[0] - w1, y1); g.closePath(); g.fill();
    }
    g.restore();
  }
  function drawGlints(g, sc, pal, t, off, sy) { // glint bars under the moon/sun, re-picked on each beat
    const b = Math.max(0, M.beatIndex(t)), r = M.rng(b * 13 + 5);
    g.fillStyle = pal.sun;
    for (let i = 0; i < 9; i++) { const y = sc.lakeY + 26 + i * 22 + r() * 6, w = (150 - i * 9) * (0.5 + r() * 0.7); g.fillRect(sc.sun.x - w / 2 + (r() - 0.5) * 60 + off[0], y + off[1], w, 5 + i * 0.5); }
  }

  // squeegee blade with an ink bead (flat inks only): drawn at a slanted line x = bx(y)
  function blade(g, xAt, y0, y1, pal, w = 1, beadInk) {
    const bw = 16 * w, bead = 26 * w;
    g.save();
    // bead of fresh ink just ahead of the rubber
    g.beginPath(); g.moveTo(xAt(y0) + bw * 0.5, y0); g.lineTo(xAt(y0) + bw * 0.5 + bead, y0); g.lineTo(xAt(y1) + bw * 0.5 + bead, y1); g.lineTo(xAt(y1) + bw * 0.5, y1); g.closePath();
    g.fillStyle = beadInk || pal.sky2; g.fill();
    g.beginPath(); g.moveTo(xAt(y0) + bw * 0.5 + bead * 0.55, y0); g.lineTo(xAt(y0) + bw * 0.5 + bead * 0.75, y0); g.lineTo(xAt(y1) + bw * 0.5 + bead * 0.75, y1); g.lineTo(xAt(y1) + bw * 0.5 + bead * 0.55, y1); g.closePath();
    g.fillStyle = tint(beadInk || pal.sky2, 0.45); g.fill();
    // rubber blade and a sliver of the wooden handle behind it
    g.beginPath(); g.moveTo(xAt(y0) - bw * 0.5, y0); g.lineTo(xAt(y0) + bw * 0.5, y0); g.lineTo(xAt(y1) + bw * 0.5, y1); g.lineTo(xAt(y1) - bw * 0.5, y1); g.closePath();
    g.fillStyle = pal.near; g.fill();
    g.beginPath(); g.moveTo(xAt(y0) - bw * 2.6, y0); g.lineTo(xAt(y0) - bw * 0.5, y0); g.lineTo(xAt(y1) - bw * 0.5, y1); g.lineTo(xAt(y1) - bw * 2.6, y1); g.closePath();
    g.fillStyle = '#8A6A44'; g.fill();
    g.restore();
  }
  // ragged clip between two x positions (a pull front never has a perfectly straight edge)
  function pullClip(g, xa, xb, y0, y1, seed = 1) {
    g.beginPath(); const n = 14, j = (i, s) => (M.hash(i * 7.3 + seed * 1.7 + s) - 0.5) * 7;
    g.moveTo(xa + j(0, 0), y0);
    for (let i = 0; i <= n; i++) g.lineTo(xb + j(i, 3), y0 + (y1 - y0) * i / n);
    for (let i = n; i >= 0; i--) g.lineTo(xa + j(i, 9), y0 + (y1 - y0) * i / n);
    g.closePath(); g.clip();
  }
  const lin = (t, a, b) => M.clamp((t - a) / (b - a));

  // two-colour text: an underprint ink slightly off-register, then the key ink
  function inkText(g, str, x, y, o, main, under, offK = 0.028) {
    if (under) { const d = o.size * offK; M.text(g, str, x + d, y + d * 0.8, { ...o, color: under }); }
    M.text(g, str, x, y, { ...o, color: main });
  }
  function skyInks(pal) {
    const main = pick(pal.sky1, [pal.near, PAPER]);
    const under = main === PAPER ? pal.near : (contrast(pal.sky2, pal.sky1) > 1.25 ? pal.sky2 : pal.far);
    return { main, under };
  }
  function captionActive(t) { return S.captions.some((q) => t >= q.t0 && t < q.t1); }

  // printed strip: a dark band pulled left→right, text printed into it (captions, subs)
  function strip(g, str, lt, dur, c, o = {}) {
    const pal = palAt(c.t, MG + 200, H - MG - 30), size = o.size || 36;
    const tw = M.measure(g, str, { size, family: NW, weight: 600, tracking: 0.01 });
    const bw = Math.min(W - 2 * MG, tw + 72), bh = 76, x = MG, y = o.top ? MG : H - MG - bh;
    const p = lin(lt, 0, 0.32), q = lin(lt, dur - 0.18, dur);
    if (p <= 0 || q >= 1) return;
    const band = pal.near, ink = pick(band, [PAPER, pal.sun]);
    const xa = x - 10 + (bw + 20) * q, xb = x - 10 + (bw + 20) * p;
    g.save(); pullClip(g, xa, xb, y - 6, y + bh + 6, 3);
    g.fillStyle = PAPER; g.fillRect(x, y, bw, bh);
    g.fillStyle = band; g.fillRect(x + 2, y + 1.5, bw, bh);
    g.fillStyle = pal.sun; g.fillRect(x + 22, y + 22, 8, bh - 44);
    M.text(g, str, x + 44, y + bh / 2 + size * 0.36, { size, family: NW, weight: 600, tracking: 0.01, color: ink });
    g.restore();
    if (p < 1) blade(g, () => xb, y - 14, y + bh + 14, pal, 0.7, pal.near);
    else if (q > 0) blade(g, () => xa, y - 14, y + bh + 14, pal, 0.7, pal.sky1);
  }
  function label(g, str, x, y, color, o = {}) { return M.text(g, str.toUpperCase(), x, y, { size: o.size || 28, family: LB, weight: o.weight || 600, tracking: o.tracking ?? 0.3, color, align: o.align }); }

  // info band at the foot: printed last; holds facts
  const BAND_Y = 676;
  function infoBand(g, c, lt, dur, seed) {
    const pal = palAt(c.t, W / 2, BAND_Y + 100), p = lin(lt, 0, 0.3), q = lin(lt, dur - 0.22, dur);
    const xa = -40 + (W + 80) * q, xb = -40 + (W + 80) * p;
    return { pal, xa, xb, p, q, on: p > 0 && q < 1, draw(fn) {
      if (!(p > 0 && q < 1)) return;
      g.save(); pullClip(g, xa, xb, BAND_Y - 10, H + 10, seed);
      g.fillStyle = PAPER; g.fillRect(0, BAND_Y, W, H - BAND_Y);
      g.fillStyle = pal.near; g.fillRect(2, BAND_Y + 2, W, H - BAND_Y);
      g.fillStyle = pal.sun; g.fillRect(MG, BAND_Y + 34, W - 2 * MG, 4);
      fn(pal); g.restore();
      const xAt = (x) => (y) => x + (y - H) * BLADE_TAN * 0.5;
      if (p < 1) blade(g, xAt(xb), BAND_Y - 20, H + 10, pal, 1, pal.near);
      else if (q > 0) blade(g, xAt(xa), BAND_Y - 20, H + 10, pal, 1, pal.sky2);
    } };
  }

  window.STYLE = {
    name: 'silkscreen',
    fonts: [`400 100px "${D}"`, `600 30px "${LB}"`, `500 30px "${LB}"`, `600 30px "${NW}"`, `700 30px "${NW}"`],

    bg(g, c) {
      if (!S) build();
      const { t } = c, s = stateAt(t);
      const k = schedIdx(t);
      drawScene(g, s.prev ? s.prev[1] : s.cur[1], s.prev ? s.prev[2] : s.cur[2], t, c, s.prev ? k - 1 : k);
      if (s.prev) {
        g.save(); g.beginPath(); g.moveTo(-600, -10); g.lineTo(bladeX(s.u, -10), -10); g.lineTo(bladeX(s.u, H + 10), H + 10); g.lineTo(-600, H + 10); g.closePath(); g.clip();
        drawScene(g, s.cur[1], s.cur[2], t, c, k); g.restore();
      }
    },

    cues: {
      title(g, cue, c) {
        const { lt: lt0, dur, t } = c;
        const lead = cue.t0 === 0 ? 1.2 : 0, lt = lt0 + lead;
        const pal = palAt(t, W / 2, 300), ink = skyInks(pal);
        const words = cue.text.split(' ');
        let lines = [cue.text];
        if (M.measure(g, cue.text, { size: 250, family: D }) > W - 2 * MG) {
          let best = 1, bd = 1e9;
          for (let k = 1; k < words.length; k++) { const a = M.measure(g, words.slice(0, k).join(' '), { size: 100, family: D }), b = M.measure(g, words.slice(k).join(' '), { size: 100, family: D }); if (Math.abs(a - b) < bd) { bd = Math.abs(a - b); best = k; } }
          lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
        }
        const TW = W - 2 * MG - 10;   // room for the off-register underprint
        let size = Math.min(lines.length > 1 ? 232 : 330, ...lines.map((l) => M.fit(g, l, TW, { family: D, tracking: 0.02 }, 120, 400)));
        if (lines.some((l) => M.measure(g, l, { size, family: D, tracking: 0.02 }) > TW)) { // very long title: wrap to up to 4 rows
          for (size of [150, 132, 116, 104, 96]) { lines = M.wrap(g, cue.text, TW, { size, family: D, tracking: 0.02 });
            const top = TEXT_BASE - (lines.length - 1) * size * 0.9 - (cue.kicker ? size * 0.7 + 80 : size * 0.8);   // the block must stay below the top margin
            if (lines.length <= 4 && top >= MG && lines.every((l) => M.measure(g, l, { size, family: D, tracking: 0.02 }) <= TW)) break; }
        }
        const lh = size * 0.9, out = dur + lead - 0.2;
        let y = TEXT_BASE - (lines.length - 1) * lh;
        if (cue.kicker) { const kp = lin(lt, 0.0, 0.3), kq = lin(lt, out, out + 0.16), kw = M.measure(g, cue.kicker.toUpperCase(), { size: 30, family: LB, weight: 600, tracking: 0.3 });
          const ky = y - size * 0.7 - 50;
          g.save(); pullClip(g, MG - 10 + (kw + 20) * kq, MG - 10 + (kw + 20) * kp, ky - 40, ky + 14, 5); label(g, cue.kicker, MG, ky, ink.main, { size: 30 }); g.restore(); }
        lines.forEach((ln, i) => {
          const o = { size, family: D, tracking: 0.02 }, lw = M.measure(g, ln, o);
          const a = 0.18 + i * 0.4, p = lin(lt, a, a + 0.32), q = lin(lt, out, out + 0.2);
          if (p > 0 && q < 1) {
            g.save(); pullClip(g, MG - 20 + (lw + 40) * q, MG - 20 + (lw + 40) * p, y - size * 0.8, y + size * 0.2, 7 + i);
            const hero = i === lines.length - 1 && lines.length > 1;
            inkText(g, ln, MG, y, o, ink.main, hero ? pal.sun : ink.under, 0.03);
            g.restore();
          }
          y += lh;
        });
        if (cue.sub) strip(g, cue.sub, lt - 0.9, dur + lead - 0.9, c);
      },

      lyric(g, cue, c) {
        const { t } = c;
        const hero = !!cue.hero;
        for (let li = 0; li < cue.lines.length; li++) {
          const line = cue.lines[li], next = cue.lines[li + 1];
          const ws = line.words.length ? line.words : [{ w: line.text, s: line.t0, e: line.t1 }];
          const first = ws[0].s - 0.06, last = ws[ws.length - 1].s;
          const nextStart = next ? (next.words[0] ? next.words[0].s : next.t0) - 0.06 : cue.t1 - 0.02;
          const exitEnd = Math.min(line.t1 + 0.3, nextStart - 0.02, cue.t1 - 0.01);
          const exitDur = M.clamp(exitEnd - (last + 0.22), 0.1, 0.2), exitStart = exitEnd - exitDur;
          if (t < first || t >= exitEnd) continue;
          const words = ws.map((w) => ({ ...w, w: w.w.toUpperCase() }));
          const maxW = W - 2 * MG - 20;
          let size, lay;
          for (const s of (hero ? [250, 225, 200, 180, 160, 145] : [190, 170, 152, 138, 124, 116])) { size = s; lay = M.layoutWords(g, words, { size: s, family: D, tracking: 0.02, maxW, lineH: 0.9 }); if (lay.rows <= 2) break; }
          const y0 = TEXT_BASE - (lay.rows - 1) * size * 0.9;
          const minX = MG, maxX = MG + Math.max(...lay.map((w) => w.x + w.width));
          const cut = exitStart < t ? minX - 30 + (maxX - minX + 60) * lin(t, exitStart, exitEnd) : -1e9;
          const top = y0 - size * 0.78, bot = TEXT_BASE + size * 0.16;
          const banner = new Set(hero ? lay.filter((w) => HERO.test(w.w)).slice(0, 3) : []);   // at most three banners a line
          for (const w of lay) {
            const p = lin(t, w.s - 0.06, w.s + 0.05);
            if (p <= 0) continue;
            const x = MG + w.x, y = y0 + w.y, isHero = banner.has(w);
            const pal = palAt(t, x + w.width / 2, y - size * 0.3), ink = skyInks(pal);
            g.save(); pullClip(g, Math.max(x - 14, cut), x - 14 + (w.width + 28) * p, y - size * 0.82, y + size * 0.2, Math.round(w.s * 10));
            const o = { size, family: D, tracking: 0.02 };
            if (isHero) { // hero words: a dark banner pulled first, the word printed into it in the accent
              g.fillStyle = PAPER; g.fillRect(x - 14, y - size * 0.78, w.width + 28, size * 0.9);
              g.fillStyle = pal.near; g.fillRect(x - 12, y - size * 0.77, w.width + 28, size * 0.9);
              M.text(g, w.w, x + 1, y - size * 0.02, { ...o, color: accentOn(pal.near, pal.sun) });
            } else inkText(g, w.w, x, y, o, ink.main, ink.under);
            g.restore();
          }
          if (cut > minX - 30 && cut < maxX + 30) blade(g, (yy) => cut + (yy - bot) * BLADE_TAN * 0.4, top - 20, bot + 16, palAt(t, cut, top), 0.8, palAt(t, cut, top).sky1);
        }
      },

      fact(g, cue, c) {
        const { lt, dur } = c;
        const B = infoBand(g, c, lt, dur, Math.round(cue.t0));
        { // the label, printed into the sky as a header, one pull per row
          const pal = palAt(c.t, W / 2, 300), ink = skyInks(pal), str = (cue.label || '').toUpperCase();
          let size = 150, rows; for (size of [150, 136, 122, 112]) { rows = M.wrap(g, str, W - 2 * MG, { size, family: D, tracking: 0.02 }); if (rows.length <= 2) break; }
          const lh = size * 0.92, out = dur - 0.2;
          rows.forEach((r, i) => { const y = TEXT_BASE - (rows.length - 1 - i) * lh, rw = M.measure(g, r, { size, family: D, tracking: 0.02 }), a = 0.75 + i * 0.2, p = lin(lt, a, a + 0.26), q = lin(lt, out, out + 0.16);
            if (p <= 0 || q >= 1) return;
            g.save(); pullClip(g, MG - 20 + (rw + 40) * q, MG - 20 + (rw + 40) * p, y - size * 0.8, y + size * 0.2, 90 + i); inkText(g, r, MG, y, { size, family: D, tracking: 0.02 }, ink.main, ink.under); g.restore(); });
        }
        B.draw((pal) => {
          const inkKey = accentOn(pal.near, pal.sun);
          const kp = lin(lt, 0.25, 0.45);
          if (cue.kicker) { const kw = M.measure(g, cue.kicker.toUpperCase(), { size: 30, family: LB, weight: 600, tracking: 0.3 }); g.save(); pullClip(g, MG - 10, MG - 10 + (kw + 20) * kp, BAND_Y + 44, BAND_Y + 98, 2); label(g, cue.kicker, MG, BAND_Y + 86, PAPER, { size: 30 }); g.restore(); }
          if (!cue.big) return;
          const bigO = { size: 100, family: D, tracking: 0.02 };
          const desc = /[,;]/.test(cue.big);   // a comma hangs below the baseline: print it a little smaller and higher
          bigO.size = Math.min(desc ? 236 : 268, M.fit(g, cue.big, (W - 2 * MG) * 0.62, bigO, 140, 268));
          const bw = M.measure(g, cue.big, bigO), bp = lin(lt, 0.42, 0.72), by = H - MG - (desc ? bigO.size * 0.13 : 8);
          g.save(); pullClip(g, MG - 16, MG - 16 + (bw + 32) * bp, by - bigO.size * 0.8, by + 20, 4);
          inkText(g, cue.big, MG, by, bigO, inkKey, pal.mid, 0.022); g.restore();
          // note printed into the right column (the label is printed into the sky, below)
          if (cue.note) { const cx = MG + bw + 80, nw = M.measure(g, cue.note.toUpperCase(), { size: 30, family: LB, weight: 500, tracking: 0.16 }), pp = lin(lt, 0.8, 1.0), ly = by - bigO.size * 0.35 + 12;
            g.save(); pullClip(g, cx - 10, cx - 10 + (nw + 20) * pp, ly - 30, ly + 14, 20); label(g, cue.note, cx, ly, inkKey, { size: 30, weight: 500, tracking: 0.16 }); g.restore(); }
        });
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        const B = infoBand(g, c, lt, dur, 77);
        const i = Math.max(0, M.lastOf(cue.items, t));
        B.draw((pal) => {
          const inkKey = accentOn(pal.near, pal.sun);
          if (cue.kicker) label(g, cue.kicker, MG, BAND_Y + 96, PAPER, { size: 30 });
          const n = cue.items.length, colW = (W - 2 * MG) / n;
          cue.items.forEach((it, k) => {
            const pp = lin(t, it.t - 0.04, it.t + 0.12); if (pp <= 0) return;
            const x = MG + k * colW, o = { size: 100, family: D, tracking: 0.02 };
            o.size = Math.min(170, M.fit(g, it.big, colW - 40, o, 90, 170));
            const vw = M.measure(g, it.big, o), by = BAND_Y + 150 + 170 * 0.7 + 4;
            g.save(); pullClip(g, x - 10, x - 10 + (colW) * pp, BAND_Y + 120, H, 30 + k);
            inkText(g, it.big, x, by, o, k === i ? inkKey : PAPER, pal.mid, 0.022);
            g.fillStyle = k === i ? inkKey : PAPER; g.fillRect(x, by + 26, Math.min(vw, colW - 40), 4);
            if (it.label) label(g, it.label, x, by + 76, PAPER, { size: 30, weight: 500, tracking: 0.16 });
            g.restore();
          });
        });
        // the current item, printed huge into the sky on its beat
        const it = cue.items[i], pal = palAt(t, W / 2, 300), ink = skyInks(pal);
        const o = { size: 100, family: D, tracking: 0.02 }; o.size = Math.min(330, M.fit(g, it.big, W - 2 * MG, o, 140, 330));
        const nextT = cue.items[i + 1] ? cue.items[i + 1].t - 0.04 : cue.t1;
        const p = lin(t, it.t - 0.05, it.t + 0.13), q = lin(t, nextT - 0.1, nextT), vw = M.measure(g, it.big, o);
        if (B.p >= 1 || i > 0) { g.save(); pullClip(g, MG - 20 + (vw + 40) * q, MG - 20 + (vw + 40) * p, TEXT_BASE - o.size * 0.8, TEXT_BASE + 30, 50 + i); inkText(g, it.big, MG, TEXT_BASE, o, ink.main, ink.under, 0.03); g.restore(); }
      },

      caption(g, cue, c) { // over a foot band the strip is printed at the head of the sheet instead
        if (!cue.text) return;
        const top = (window.TIMELINE.cues || []).some((q) => /^(fact|facts|cta)$/.test(q.type) && q.t0 < cue.t1 && q.t1 > cue.t0);
        strip(g, cue.text, c.lt, c.dur, c, { top });
      },

      cta(g, cue, c) {
        const { lt, t } = c;
        const pal = palAt(t, W / 2, 300), ink = skyInks(pal);
        const TL = window.TIMELINE, titles = (TL.cues || []).filter((q) => q.type === 'title' && q.text);
        const text = cue.text || TL.title || (titles.length ? titles[titles.length - 1].text : '');   // an empty cta still closes on the film's name
        const band = !!(cue.date || cue.sub);   // nothing to print at the foot: no empty band
        let lines = text.split('|').map((s) => s.trim().toUpperCase()).filter(Boolean);
        let size = Math.min(232, ...lines.map((l) => M.fit(g, l, W - 2 * MG - 10, { family: D, tracking: 0.02 }, 120, 260)));
        if (lines.some((l) => M.measure(g, l, { size, family: D, tracking: 0.02 }) > W - 2 * MG - 10)) {
          for (size of [132, 116, 104, 96]) { lines = text.split('|').flatMap((s) => M.wrap(g, s.trim().toUpperCase(), W - 2 * MG - 10, { size, family: D, tracking: 0.02 })); if (lines.length <= 3) break; }
        }
        const lh = size * 0.92;
        let y = (band ? BAND_Y - 60 : TEXT_BASE) - (lines.length - 1) * lh;
        if (cue.kicker) { const kp = lin(lt, 0.2, 0.5), kw = M.measure(g, cue.kicker.toUpperCase(), { size: 28, family: LB, weight: 600, tracking: 0.26 }); const ky = y - size * 0.7 - 46;
          g.save(); pullClip(g, MG - 10, MG - 10 + (kw + 20) * kp, ky - 36, ky + 12, 61); label(g, cue.kicker, MG, ky, ink.main, { size: 28, tracking: 0.26 }); g.restore(); }
        lines.forEach((ln, i) => { const o = { size, family: D, tracking: 0.02 }, lw = M.measure(g, ln, o), a = 0.5 + i * 0.4, p = lin(lt, a, a + 0.34);
          g.save(); pullClip(g, MG - 20, MG - 20 + (lw + 40) * p, y - size * 0.8, y + size * 0.2, 62 + i);
          inkText(g, ln, MG, y, o, ink.main, i === lines.length - 1 ? pal.sun : ink.under, 0.03); g.restore(); y += lh; });
        if (!band) return;
        const B = infoBand(g, c, lt - 1.4, 1e9, 63);
        B.draw((bp) => {
          const key = accentOn(bp.near, bp.sun);
          if (cue.date) { const o = { size: 150, family: D, tracking: 0.03 }, dw = M.measure(g, cue.date, o), p = lin(lt, 1.9, 2.25), dy = BAND_Y + 64 + 150 * 0.7 + 10;
            g.save(); pullClip(g, MG - 16, MG - 16 + (dw + 32) * p, dy - 130, dy + 20, 64); inkText(g, cue.date, MG, dy, o, key, bp.mid, 0.022); g.restore(); }
          if (cue.sub) { const parts = cue.sub.split(' · '), o = { size: 34, family: NW, weight: 600 };
            // facts print left to right as a stat row, one per beat
            let x = MG, row = 0; const y0 = BAND_Y + 64 + 150 * 0.7 + 10 + 86;
            parts.forEach((pt, k) => { const pw = M.measure(g, pt, o); if (x + pw > W - MG) { x = MG; row++; }
              const a = 2.5 + k * 0.4, p = lin(lt, a, a + 0.18);
              g.save(); pullClip(g, x - 8, x - 8 + (pw + 16) * p, y0 + row * 52 - 36, y0 + row * 52 + 14, 70 + k);
              M.text(g, pt, x, y0 + row * 52, { ...o, color: PAPER }); g.restore();
              if (k < parts.length - 1) { g.fillStyle = key; if (p >= 1) g.fillRect(x + pw + 16, y0 + row * 52 - 13, 8, 8); }
              x += pw + 40; });
          }
        });
      },
    },

    post(g, c) {
      if (!S) build();
      const { t } = c, s = stateAt(t);
      // before the first cue (a film that opens on narration or silence) the sheet still carries its masthead
      const TL = window.TIMELINE, cs = (TL.cues || []).filter((q) => q.type !== 'caption');
      const first = cs.length ? Math.min(...cs.map((q) => q.t0)) : 1e9;
      if (t < first) { const tc = cs.find((q) => q.type === 'title' && (q.text || q.kicker));
        const name = TL.title || (tc ? tc.text || tc.kicker : '');
        if (name) { const pal = palAt(t, W / 2, 200), ink = skyInks(pal), str = name.toUpperCase(), o = { size: 34, family: LB, weight: 600, tracking: 0.3 };
          let sz = 34; while (sz > 24 && M.measure(g, str, { ...o, size: sz }) > W - 2 * MG) sz -= 2;
          const nw = Math.min(W - 2 * MG, M.measure(g, str, { ...o, size: sz })), q = lin(t, first - 0.2, first);
          g.save(); pullClip(g, MG - 10 + (nw + 20) * q, MG + nw + 10, MG - 6, MG + 70, 81);
          g.fillStyle = pal.sun; g.fillRect(MG, MG, Math.min(nw, 240), 6);
          label(g, str, MG, MG + 56, ink.main, { size: sz }); g.restore(); }
      }
      // the re-ink squeegee rides over everything while it crosses
      if (s.prev && s.u > 0 && s.u < 1) blade(g, (y) => bladeX(s.u, y), -20, H + 20, PAL[s.cur[2]], 1.6, PAL[s.cur[2]].sky2);
      g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(S.tex, 0, 0); g.restore();
      g.save(); g.globalAlpha = 0.7; g.drawImage(S.pin, 0, 0); g.restore();
      M.grain(g, W, H, c.frame, 0.035);
    },
  };
})();
