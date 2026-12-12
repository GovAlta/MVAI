/* STYLE: eraegypt — New Kingdom tomb painting (c. 1350 BC): flat mineral pigments on buff plaster, uneven brown
 * outline, stacked registers on painted ground lines, hieroglyph columns between red rules, four-colour block bands.
 * Ported from the huashu-art-motion recipe 02_egypt (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf):
 * palette, glyph library (re-drawn from scenes/02_egypt.js GL), block band + khekher frieze, Aten rays ending in
 * hands that open and close, stepped 12 fps water zigzag, inscriptions "written" stroke by stroke (dash reveal),
 * plaster mottle multiplied over everything + hairline cracks (lib/medium.js MEDIUM.plaster idea, re-implemented).
 * The girl, the cat and the room of the source vignette are NOT ported.
 * Motion logic: nothing moves in depth. The painter works: words are drafted in red ochre, then filled in black
 * by the brush on their timestamp; finished lines are plastered over. Motifs step (birds 8 fps, water 12 fps,
 * geese one stride per beat, scarab one push per beat, stars and amulets painted in one per beat).
 * Accent (one meaning): red ochre "rubric" = the key word (hero words, fact numbers, the date).
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const C = {
    wall: '#e6d6ad', wall2: '#cdb889', field: '#f1e8d0', line: '#3b2215', rule: '#a8342a',
    red: '#b8322a', rubric: '#a3281f', blue: '#2a58a8', green: '#2e8a55', yellow: '#e2b13a', black: '#231a14',
    ochre: '#d9b25a', gold: '#e0ab38', goldD: '#a8741c', cream: '#f2ead6', navy: '#1c2236', white: '#f6f2e8',
    terra: '#d4936a', turq: '#3fa6a0', lapis: '#2c56b0', disk: '#c8372b', skin: '#c9773f', grey: '#8d8a7c',
  };
  const BAND = [C.red, C.blue, C.yellow, C.green];
  const D = 'Fraunces', N = 'Archivo Narrow';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  // the video's main title: the title cue with the most words, else the timeline title (fallback for an empty cta / idle frame)
  const MAIN = (CUES.filter((c) => c.type === 'title' && c.text).map((c) => c.text).sort((a, b) => b.split(/\s+/).length - a.split(/\s+/).length)[0] || TL.title || '').trim();
  const LYRICS = CUES.filter((c) => c.type === 'lyric'), CHORUS = LYRICS.filter((c) => c.section === 'chorus');
  const NOSEC = ['verse', 'pre', 'bridge', 'verse', 'outro'];   // lyric cues without sections still change register scenes
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');
  const BEATS = M.A.beats || [], DOWNS = M.A.downbeats || [];
  const beatAt = (t) => { const i = M.lastOf(BEATS, t); return [i, i >= 0 ? t - BEATS[i] : 9]; };
  const downAt = (t) => { const i = M.lastOf(DOWNS, t); return [i, i >= 0 ? t - DOWNS[i] : 9]; };

  // ---------- small tools ----------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  const poly = (g, pts, close = true) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (close) g.closePath(); };
  const fs = (g, fill, stroke, lw = 2.6) => { if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
  const clamp = M.clamp;
  // 2-D value noise for the plaster (load time only)
  const vn = (x, y, s) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const h = (a, b) => M.hash(a * 57.31 + b * 113.7 + s * 7.9);
    const a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), d = h(ix + 1, iy + 1);
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy; };
  const fbm = (x, y, s) => vn(x, y, s) * 0.55 + vn(x * 2.1, y * 2.1, s + 3) * 0.3 + vn(x * 4.3, y * 4.3, s + 9) * 0.15;
  // medium: brush streaks inside a flat fill (pigment dragged by a reed brush), cached layers only
  function streaks(g, x0, y0, w, h, seed, n, light, dark) {
    const r = M.rng(seed); g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h, l = 20 + r() * 70; g.strokeStyle = r() < 0.5 ? light : dark; g.globalAlpha = 0.05 + r() * 0.08; g.lineWidth = 3 + r() * 7;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (r() - 0.5) * 6, x + l, y + (r() - 0.5) * 4); g.stroke(); }
    g.restore();
  }
  // medium: tempera on plaster, applied per shape to every cached layer (load time only, never per frame).
  // PN: coarse pigment-density patches (R) + mid-scale abrasion field (G), 1920x1080, upscaled from value noise.
  let PN = null;
  function pnField() {
    if (PN) return PN;
    const s = mk(480, 270, (x, w, h) => { const im = x.createImageData(w, h), d = im.data;
      for (let y = 0; y < h; y++) for (let k = 0; k < w; k++) { const i = (y * w + k) * 4; d[i] = fbm(k * 0.07, y * 0.07, 71) * 255; d[i + 1] = fbm(k * 0.19 + 5, y * 0.19, 83) * 255; d[i + 2] = 0; d[i + 3] = 255; }
      x.putImageData(im, 0, 0); });
    const big = mk(W, H, (g) => { g.imageSmoothingEnabled = true; g.drawImage(s, 0, 0, W, H); });
    return (PN = big.getContext('2d').getImageData(0, 0, W, H).data);
  }
  // pig(): patchy ochre / Egyptian-blue density (thin = plaster shows through, thick = darker), chalky abrasion
  // speckle inside fills, and an irregular brown outline (dark strokes break toward umber).
  function pig(cv, ox = 0, oy = 0, amt = 1) {
    const P = pnField(), x = cv.getContext('2d'), w = cv.width, h = cv.height, im = x.getImageData(0, 0, w, h), d = im.data;
    const mir = (v, n) => { v = ((v % (2 * n)) + 2 * n) % (2 * n); return v < n ? v : 2 * n - 1 - v; };
    for (let y = 0; y < h; y++) { const py = mir(y + oy, H);
      for (let k = 0; k < w; k++) { const i = (y * w + k) * 4; if (d[i + 3] < 10) continue;
        const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), s = (mx - mn) / 255, lum = (r + gg + b) / 765;
        const pi = (py * W + mir(k + ox, W)) * 4, n1 = P[pi] / 255 - 0.5, n2 = P[pi + 1] / 255;
        let hs = (Math.imul(k + 7 * ox, 73856093) ^ Math.imul(y + 3 * oy, 19349663)) >>> 0; hs = Math.imul(hs ^ (hs >>> 13), 1274126177) >>> 0; const sp = (hs & 1023) / 1023;
        let f = 0, tr = 232, tg = 218, tb = 182;
        if (s > 0.16) {
          const dn = (n1 * 1.7 + (n2 - 0.5) * 0.45 + (sp - 0.5) * 0.12) * amt;
          if (dn < 0) f = Math.min(0.5, -dn * 0.75); else { const m = 1 - Math.min(0.3, dn * 0.34); d[i] = r * m; d[i + 1] = gg * m; d[i + 2] = b * m; }
          if (n2 > 0.6 && sp > 0.5) f = Math.max(f, Math.min(0.75, 0.3 + (n2 - 0.6) * 2.2) * amt);
        } else if (lum < 0.3) { f = (0.12 + sp * 0.35 + Math.max(0, n1) * 0.4) * amt; tr = 112; tg = 70; tb = 42; }
        if (f > 0) { d[i] += (tr - d[i]) * f; d[i + 1] += (tg - d[i + 1]) * f; d[i + 2] += (tb - d[i + 2]) * f; }
      } }
    x.putImageData(im, 0, 0); return cv;
  }
  // edge bleed: pigment creeps a little past the drawn line (a soft offset copy), then the medium pass
  function tempera(cv, seed = 0, opaque = false) {
    const out = mk(cv.width, cv.height, (x) => {
      if (opaque) { x.filter = 'blur(0.7px) saturate(0.9)'; x.drawImage(cv, 0, 0); x.filter = 'blur(2.4px)'; x.globalAlpha = 0.22; x.drawImage(cv, 2, 1); }
      else { x.filter = 'blur(2.2px)'; x.globalAlpha = 0.5; x.drawImage(cv, 1.5, 1); x.globalAlpha = 1; x.filter = 'blur(0.6px) saturate(0.9)'; x.drawImage(cv, 0, 0); }
      x.filter = 'none'; x.globalAlpha = 1; });
    return pig(out, (seed * 397) % W, (seed * 211) % H);
  }
  // cached sprite: fn draws around (ox, oy); returned canvas is drawn at (x - ox*sc, y - oy*sc)
  const SPR = {};
  function sprite(key, w, h, ox, oy, fn) { return SPR[key] || (SPR[key] = { cv: tempera(mk(w, h, (g) => { g.translate(ox, oy); fn(g); }), key.length * 31 + w), ox, oy }); }
  const put = (g, S, x, y, sc = 1, flip = 1) => { g.save(); g.translate(x, y); g.scale(sc * flip, sc); g.drawImage(S.cv, -S.ox, -S.oy); g.restore(); };

  // ---------- plaster: the wall itself, and the surface that is multiplied over every frame ----------
  const WALL = mk(W, H, (g) => {
    const s = mk(480, 270, (x, w, h) => { const im = x.createImageData(w, h), d = im.data, base = [230, 214, 173];
      for (let y = 0; y < h; y++) for (let k = 0; k < w; k++) { const n = fbm(k * 0.018, y * 0.018, 3) - 0.5, m = fbm(k * 0.09, y * 0.09, 8) - 0.5, i = (y * w + k) * 4;
        d[i] = base[0] + n * 34 + m * 10; d[i + 1] = base[1] + n * 36 + m * 10; d[i + 2] = base[2] + n * 34 + m * 8; d[i + 3] = 255; }
      x.putImageData(im, 0, 0); });
    g.imageSmoothingEnabled = true; g.drawImage(s, 0, 0, W, H);
    const r = M.rng(13); for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,96,60,.12)' : 'rgba(255,250,235,.16)'; const z = 1 + r() * 2; g.fillRect(r() * W, r() * H, z, z); }
  });
  const SURF = mk(W, H, (g) => {
    const s = mk(480, 270, (x, w, h) => { const im = x.createImageData(w, h), d = im.data;
      for (let y = 0; y < h; y++) for (let k = 0; k < w; k++) { const n = fbm(k * 0.012 + 40, y * 0.012, 21), m = fbm(k * 0.07, y * 0.07, 33), i = (y * w + k) * 4;
        const v = 255 - Math.max(0, n - 0.42) * 70 - m * 14; d[i] = v; d[i + 1] = v - 5; d[i + 2] = v - 14; d[i + 3] = 255; }
      x.putImageData(im, 0, 0); });
    g.drawImage(s, 0, 0, W, H);
    // pits (dark dot with a lit lower rim)
    const r = M.rng(5);
    for (let i = 0; i < 1400; i++) { const x = r() * W, y = r() * H, z = 0.6 + r() * 1.8; g.fillStyle = `rgba(110,85,60,${0.15 + r() * 0.25})`; g.beginPath(); g.arc(x, y, z, 0, TAU); g.fill(); }
    // hairline cracks (wall ageing; random walks, kept thin)
    g.lineCap = 'round';
    [[0, 610, 0.1], [700, 0, 1.3], [1250, 0, 1.1], [1500, 1080, -0.9], [380, 1080, -1.2], [1920, 420, 2.9], [1920, 900, 3.3]].forEach(([x, y, a0]) => {
      let a = a0; g.strokeStyle = 'rgba(95,72,50,.55)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 30; k++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 15; y += Math.sin(a) * 15; g.lineTo(x, y); if (r() < 0.1) g.moveTo(x, y); }
      g.stroke(); });
  });
  // paint losses at the wall's edges (bare darker plaster with a lit broken rim), never over the text fields
  const LOSS = mk(W, H, (g) => {
    const r = M.rng(41);
    const blob = (cx, cy, rad) => { const pts = []; const n = 22; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = rad * (0.6 + r() * 0.55); pts.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k * 0.8]); }
      poly(g, pts); g.fillStyle = '#b39f7c'; g.fill(); g.save(); g.clip(); g.drawImage(WALL, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#b8a37f'; g.fillRect(cx - rad * 2, cy - rad * 2, rad * 4, rad * 4); g.restore();
      poly(g, pts); g.strokeStyle = 'rgba(250,240,215,.55)'; g.lineWidth = 2.2; g.stroke(); poly(g, pts.map(([x, y]) => [x + 2, y + 2])); g.strokeStyle = 'rgba(80,60,40,.35)'; g.lineWidth = 1.2; g.stroke(); };
    blob(0, 0, 70); blob(30, 40, 34); blob(1920, 0, 56); blob(1880, 30, 28); blob(0, 1080, 64); blob(1920, 1080, 80); blob(1860, 1060, 36); blob(1010, 1084, 30); blob(-6, 560, 22);
  });

  // ---------- hieroglyph library (re-drawn from scenes/02_egypt.js, ~50 px box, origin centred) ----------
  const GL = {
    ankh: { h: 60, cols: [C.blue, C.green, C.black], d(g) { g.lineWidth = 3.6; g.beginPath(); g.ellipse(0, -17, 8, 11, 0, 0, TAU); g.moveTo(-16, -3); g.lineTo(16, -3); g.moveTo(0, -5); g.lineTo(0, 29); g.stroke(); } },
    sun: { h: 40, cols: [C.black, C.red], d(g) { g.beginPath(); g.arc(0, 0, 15, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill(); } },
    bread: { h: 26, cols: [C.red, C.blue, C.green], d(g) { g.beginPath(); g.arc(0, 9, 19, Math.PI, 0); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-12, 4); g.lineTo(12, 4); g.stroke(); } },
    reed: { h: 62, cols: [C.black, C.green], d(g) { g.beginPath(); g.moveTo(-2, 29); g.quadraticCurveTo(-11, 0, 1, -29); g.quadraticCurveTo(7, -2, 4, 29); g.stroke(); g.beginPath(); g.moveTo(1, -29); g.quadraticCurveTo(9, -31, 10, -24); g.stroke(); } },
    owl: { h: 60, cols: [C.black, C.blue], d(g) { g.beginPath(); g.ellipse(3, 6, 12, 19, 0.1, 0, TAU); g.stroke(); g.beginPath(); g.arc(-2, -18, 10, 0, TAU); g.stroke(); g.beginPath(); g.arc(-6, -19, 2.4, 0, TAU); g.arc(2, -19, 2.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(9, 22); g.lineTo(18, 29); g.moveTo(-3, 24); g.lineTo(-5, 30); g.moveTo(4, 24); g.lineTo(3, 30); g.stroke(); } },
    falcon: { h: 60, cols: [C.black, C.blue], d(g) { g.beginPath(); g.arc(-6, -20, 7, 0, TAU); g.fill(); poly(g, [[-12, -21], [-19, -16], [-11, -15]]); g.fill(); g.beginPath(); g.ellipse(2, 1, 10, 20, -0.35, 0, TAU); g.stroke(); poly(g, [[8, 16], [20, 30], [6, 27]]); g.fill(); g.beginPath(); g.moveTo(-3, 19); g.lineTo(-5, 30); g.moveTo(2, 19); g.lineTo(1, 30); g.stroke(); } },
    heron: { h: 64, cols: [C.green, C.black], d(g) { g.beginPath(); g.moveTo(-20, -22); g.lineTo(-8, -26); g.quadraticCurveTo(0, -28, -1, -18); g.quadraticCurveTo(-6, -8, 2, -2); g.stroke(); g.beginPath(); g.ellipse(8, 4, 13, 8, 0.4, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(4, 11); g.lineTo(2, 31); g.moveTo(10, 11); g.lineTo(12, 31); g.stroke(); } },
    snake: { h: 30, cols: [C.green, C.black], d(g) { g.lineWidth = 3.2; g.beginPath(); g.moveTo(22, 8); g.bezierCurveTo(10, -4, 4, 14, -6, 6); g.bezierCurveTo(-14, 0, -16, -4, -20, -2); g.stroke(); g.beginPath(); g.moveTo(-20, -2); g.lineTo(-23, -9); g.moveTo(-17, -3); g.lineTo(-15, -10); g.stroke(); } },
    eye: { h: 36, cols: [C.green, C.black, C.blue], d(g) { g.beginPath(); g.moveTo(-18, 0); g.quadraticCurveTo(0, -12, 18, 0); g.quadraticCurveTo(0, 9, -18, 0); g.stroke(); g.beginPath(); g.arc(0, -1, 4.5, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-18, -12); g.quadraticCurveTo(0, -20, 20, -11); g.moveTo(-4, 6); g.lineTo(-6, 16); g.moveTo(6, 5); g.quadraticCurveTo(14, 18, 4, 16); g.stroke(); } },
    scarab: { h: 46, cols: [C.blue, C.black], d(g) { g.beginPath(); g.ellipse(0, 6, 10, 14, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(0, -11, 6, 0, TAU); g.fill(); g.beginPath(); for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { g.moveTo(s * 9, 6 + k * 8); g.lineTo(s * 17, 2 + k * 11); } g.stroke(); } },
    seated: { h: 58, cols: [C.red, C.black, C.blue], d(g) { g.beginPath(); g.arc(-2, -21, 6.5, 0, TAU); g.fill(); poly(g, [[-6, -13], [4, -13], [6, 6], [16, 8], [17, 18], [-10, 18], [-10, 2]]); g.fill(); g.beginPath(); g.moveTo(-6, -8); g.lineTo(-17, -16); g.stroke(); g.beginPath(); g.moveTo(-14, 26); g.lineTo(18, 26); g.stroke(); } },
    leg: { h: 50, cols: [C.green, C.black], d(g) { poly(g, [[-3, -24], [6, -24], [6, 18], [16, 22], [16, 26], [-4, 26]]); g.stroke(); } },
    basket: { h: 26, cols: [C.blue, C.green, C.black], d(g) { g.beginPath(); g.moveTo(-20, -4); g.lineTo(20, -4); g.quadraticCurveTo(18, 12, 0, 12); g.quadraticCurveTo(-18, 12, -20, -4); g.stroke(); g.beginPath(); g.arc(22, 2, 5, -1.5, 1.6); g.stroke(); } },
    house: { h: 36, cols: [C.black, C.red], d(g) { g.beginPath(); g.moveTo(-6, 14); g.lineTo(-18, 14); g.lineTo(-18, -14); g.lineTo(18, -14); g.lineTo(18, 14); g.lineTo(6, 14); g.stroke(); } },
    strokes: { h: 34, cols: [C.red, C.black], d(g) { g.beginPath(); for (const x of [-8, 0, 8]) { g.moveTo(x, -14); g.lineTo(x, 14); } g.stroke(); } },
    feather: { h: 60, cols: [C.blue, C.green, C.black], d(g) { g.beginPath(); g.moveTo(-2, 29); g.quadraticCurveTo(-8, -10, 4, -29); g.quadraticCurveTo(12, -18, 6, 0); g.quadraticCurveTo(3, 15, 2, 29); g.stroke(); } },
    djed: { h: 62, cols: [C.blue, C.green], d(g) { g.beginPath(); g.moveTo(-6, 29); g.lineTo(-6, -10); g.moveTo(6, 29); g.lineTo(6, -10); for (let k = 0; k < 4; k++) { g.moveTo(-13, -12 - k * 5); g.lineTo(13, -12 - k * 5); } g.moveTo(-12, 29); g.lineTo(12, 29); g.stroke(); } },
    shen: { h: 42, cols: [C.red, C.blue], d(g) { g.beginPath(); g.arc(0, -4, 13, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(-14, 13); g.lineTo(14, 13); g.stroke(); } },
    jug: { h: 50, cols: [C.red, C.green, C.blue], d(g) { g.beginPath(); g.moveTo(-6, -22); g.lineTo(6, -22); g.lineTo(5, -14); g.quadraticCurveTo(16, -6, 12, 12); g.quadraticCurveTo(8, 22, 0, 22); g.quadraticCurveTo(-8, 22, -12, 12); g.quadraticCurveTo(-16, -6, -5, -14); g.closePath(); g.stroke(); } },
    lotus: { h: 56, cols: [C.green, C.blue], d(g) { g.beginPath(); g.moveTo(0, 27); g.lineTo(0, -6); g.stroke(); poly(g, [[0, -6], [-12, -18], [-6, -26], [0, -16], [6, -26], [12, -18]]); g.stroke(); } },
    nfr: { h: 56, cols: [C.black, C.red], d(g) { g.beginPath(); g.ellipse(0, 12, 10, 14, 0, 0, TAU); g.moveTo(0, -2); g.lineTo(0, -26); g.moveTo(-6, -18); g.lineTo(6, -18); g.moveTo(-6, -12); g.lineTo(6, -12); g.stroke(); } },
    mouth: { h: 20, cols: [C.red], d(g) { g.beginPath(); g.moveTo(-18, 0); g.quadraticCurveTo(0, -9, 18, 0); g.quadraticCurveTo(0, 9, -18, 0); g.stroke(); } },
    water: { h: 30, cols: [C.blue], d(g) { g.lineWidth = 2.6; for (let r = -1; r <= 1; r++) { g.beginPath(); for (let i = 0; i <= 16; i++) { const x = -21 + i * 2.625, y = r * 9 + (i % 2 < 1 ? -3 : 3); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } } },
  };
  const GN = Object.keys(GL);
  function glyph(g, n, x, y, s, col, p = 1) {
    if (p <= 0) return;
    g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 3.1; g.lineCap = 'round'; g.lineJoin = 'round';
    if (p < 1) { g.setLineDash([Math.max(0.01, p * 95), 999]); if (p < 0.6) g.fillStyle = 'rgba(0,0,0,0)'; }
    GL[n].d(g); g.restore();
  }
  // a column of glyphs between two red rules; seeded; written in from t0 (dash reveal, top to bottom)
  function column(seed, x0, x1, y0, y1) {
    const r = M.rng(seed), out = []; let y = y0 + 10, prev = '', guard = 0;
    while (guard++ < 40) {
      let n; do { n = GN[(r() * GN.length) | 0]; } while (n === prev);
      prev = n; const gl = GL[n], s = (x1 - x0) / 66 * (1 + r() * 0.12);
      if (y + gl.h * s > y1) break;
      out.push({ n, x: (x0 + x1) / 2, y: y + gl.h * s / 2, s, col: gl.cols[(r() * gl.cols.length) | 0] });
      y += gl.h * s + 3 + r() * 4;
    }
    return out;
  }
  const COLC = {};
  function drawColumn(g, seed, x0, x1, y0, y1, t, t0, rate = 0.07) {
    const key = seed + ':' + x0 + ':' + y0; const L = COLC[key] || (COLC[key] = column(seed, x0, x1, y0, y1));
    g.strokeStyle = C.rule; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y1); g.moveTo(x1, y0); g.lineTo(x1, y1); g.stroke();
    L.forEach((q, i) => glyph(g, q.n, q.x, q.y, q.s, q.col, clamp((t - t0 - i * rate) / 0.3)));
  }

  // ---------- architectural motifs ----------
  function blocks(g, x0, y0, x1, y1, len, off = 0) {
    const L = x1 - x0;
    g.fillStyle = C.cream; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let s = 0, k = off; s < L; s += len, k++) {
      g.fillStyle = BAND[k % 4]; g.fillRect(x0 + s + 3, y0 + 3, Math.min(len - 6, L - s - 3), y1 - y0 - 6);
      g.fillStyle = C.black; g.fillRect(x0 + s, y0, 2, y1 - y0);
    }
    g.fillStyle = C.black; g.fillRect(x0, y0, L, 2); g.fillRect(x0, y1 - 2, L, 2);
  }
  // khekher frieze (tied reed bundles along the top of a tomb wall)
  function khekher(g, y0, y1, w = 34) {
    const cols = [C.red, C.blue, C.green, C.blue];
    for (let x = -6, k = 0; x < W; x += w, k++) {
      const cx = x + w / 2, h = y1 - y0;
      g.beginPath(); g.moveTo(cx - w * 0.36, y1); g.lineTo(cx - w * 0.36, y0 + h * 0.55); g.quadraticCurveTo(cx - w * 0.2, y0 + h * 0.42, cx - w * 0.3, y0 + h * 0.28);
      g.arc(cx, y0 + h * 0.2, w * 0.3, Math.PI * 0.85, Math.PI * 0.15, false); g.quadraticCurveTo(cx + w * 0.2, y0 + h * 0.42, cx + w * 0.36, y0 + h * 0.55); g.lineTo(cx + w * 0.36, y1); g.closePath();
      fs(g, cols[k % 4], C.line, 2);
      g.fillStyle = C.cream; g.fillRect(cx - w * 0.36, y0 + h * 0.62, w * 0.72, 5); g.fillRect(cx - w * 0.36, y0 + h * 0.76, w * 0.72, 5);
      g.beginPath(); g.arc(cx, y0 + h * 0.2, w * 0.12, 0, TAU); g.fillStyle = C.yellow; g.fill();
    }
    g.fillStyle = C.black; g.fillRect(0, y1 - 2, W, 3);
  }
  const TOP0 = mk(W, 92, (g) => { khekher(g, 0, 62); blocks(g, -20, 62, W + 20, 90, 60, 1); });
  const TOP = tempera(TOP0, 3, true);

  // ---------- register geometry for lyrics ----------
  const UP0 = 90, UP1 = 384, TX0 = 412, TX1 = 806, LO0 = 830;
  const COLX = [[118, 196], [1724, 1802]];
  const FRAME0 = mk(W, H, (g) => {
    g.fillStyle = C.black; g.fillRect(0, UP1, W, 4); blocks(g, -20, UP1 + 4, W + 20, TX0, 48, 2);
    g.save(); g.globalAlpha = 0.8; g.fillStyle = C.field; g.fillRect(0, TX0, W, TX1 - TX0); g.restore();
    g.fillStyle = C.rule; g.fillRect(250, TX0 + 22, W - 500, 2.2); g.fillRect(250, TX1 - 24, W - 500, 2.2);
    blocks(g, -20, TX1, W + 20, LO0, 48, 0);
  });
  const FRAME = tempera(FRAME0, 5);

  // ---------- painted motifs ----------
  function papyrus(g, x, gy, hgt, n, seed) {
    const r = M.rng(seed);
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * 0.09 + (r() - 0.5) * 0.04, h = hgt * (0.78 + r() * 0.24), tx = x + Math.sin(a) * h, ty = gy - Math.cos(a) * h;
      g.strokeStyle = C.green; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x + (i - n / 2) * 3, gy); g.lineTo(tx, ty); g.stroke();
      g.save(); g.translate(tx, ty); g.rotate(a);
      poly(g, [[0, 6], [-24, -30], [24, -30]]); fs(g, C.green, C.line, 2.2);
      g.fillStyle = r() < 0.5 ? C.red : C.blue; poly(g, [[-24, -30], [24, -30], [21, -36], [-21, -36]]); g.fill(); g.strokeStyle = C.line; g.lineWidth = 1.6; g.stroke();
      g.strokeStyle = 'rgba(20,60,35,.7)'; g.lineWidth = 1.3; g.beginPath(); for (const k of [-12, 0, 12]) { g.moveTo(0, 4); g.lineTo(k, -28); } g.stroke();
      g.restore();
    }
    g.fillStyle = C.green; g.beginPath(); g.ellipse(x, gy, 26, 8, 0, Math.PI, 0); g.fill();
  }
  function lotusFlower(g, x, y, s, open, col = C.blue) {
    g.save(); g.translate(x, y); g.scale(s, s);
    if (open) { poly(g, [[0, 0], [-22, -34], [-9, -30], [0, -44], [9, -30], [22, -34]]); fs(g, col, C.line, 2.2); poly(g, [[0, 0], [-8, -30], [0, -40], [8, -30]]); fs(g, C.white, C.line, 1.6); }
    else { poly(g, [[0, 0], [-10, -22], [0, -38], [10, -22]]); fs(g, col, C.line, 2.2); }
    poly(g, [[0, 4], [-12, -8], [12, -8]]); fs(g, C.green, C.line, 1.8);
    g.restore();
  }
  // Nebamun garden trees: sycamore fig and persea (crowns built from rows of single leaves in mixed greens,
  // scalloped silhouette, fruit), date palm (chevron trunk, fronds with leaflets, hanging red dates). Each tree seeded.
  const LEAF = ['#2e7a48', '#3f8a4c', '#246640', '#5a9450', '#357040'];
  function leafRows(g, x0, x1, y0, y1, lr, seed, tones) {
    for (let row = 0, yy = y0; yy < y1 + lr; yy += lr * 1.15, row++) for (let xx = x0 - lr + (row % 2) * lr * 0.9; xx < x1 + lr; xx += lr * 1.8) {
      const hsh = M.hash(xx * 0.37 + yy * 1.91 + seed), c = tones[(hsh * tones.length) | 0], j = (M.hash(xx + yy * 3 + seed) - 0.5) * lr * 0.4;
      g.beginPath(); g.moveTo(xx + j, yy + lr); g.quadraticCurveTo(xx - lr * 0.75 + j, yy + lr * 0.1, xx + j * 0.5, yy - lr); g.quadraticCurveTo(xx + lr * 0.75 + j, yy + lr * 0.1, xx + j, yy + lr);
      g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(28,48,24,.75)'; g.lineWidth = 1.1; g.stroke();
      g.beginPath(); g.moveTo(xx + j, yy + lr * 0.8); g.lineTo(xx + j * 0.5, yy - lr * 0.6); g.strokeStyle = 'rgba(200,220,150,.35)'; g.stroke();
    }
  }
  function palm(g, x, gy, h, seed) {
    const r = M.rng(seed * 3 + 1), th = h * (0.66 + r() * 0.12), lean = (r() - 0.5) * 16, tx = x + lean, ty = gy - th;
    poly(g, [[x - 9, gy], [tx - 5, ty], [tx + 5, ty], [x + 9, gy]]); fs(g, '#b4743e', C.line, 2.2);
    g.strokeStyle = '#5a3418'; g.lineWidth = 1.6; g.beginPath();
    for (let k = 0.04; k < 0.98; k += 0.055) { const cx = x + lean * k, cy = gy - th * k, w = 9 - 4 * k; g.moveTo(cx - w, cy - 5); g.lineTo(cx, cy); g.lineTo(cx + w, cy - 5); } g.stroke();
    // dates
    for (const s of [-1, 1]) { g.fillStyle = r() < 0.5 ? C.red : '#d0622c'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(tx + s * (10 + (k % 3) * 6), ty + 10 + ((k / 3) | 0) * 7, 3.6, 0, TAU); g.fill(); } }
    const n = 7 + ((r() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI + (i + 0.5) / n * Math.PI + (r() - 0.5) * 0.15, L = h * (0.24 + r() * 0.08), ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.75 + Math.abs(Math.cos(a)) * L * 0.35;
      const mx = tx + Math.cos(a) * L * 0.5, my = ty + Math.sin(a) * L * 0.6 - 10;
      g.strokeStyle = C.green; g.lineWidth = 3; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
      g.lineWidth = 2.2;
      for (let k = 2; k < 10; k++) { const u = k / 10, px = (1 - u) * (1 - u) * tx + 2 * u * (1 - u) * mx + u * u * ex, py = (1 - u) * (1 - u) * ty + 2 * u * (1 - u) * my + u * u * ey, ll = 13 * (1 - u * 0.5);
        g.strokeStyle = LEAF[(i + k) % 5]; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 4, py + ll); g.moveTo(px, py); g.lineTo(px + 4, py + ll); g.stroke(); }
    }
  }
  function tree(g, x, gy, h, seed) {
    const r = M.rng(seed), kind = seed % 3;
    if (kind === 1) return palm(g, x, gy, h, seed);
    const tw = 6 + r() * 4, th = h * (0.34 + r() * 0.1);
    poly(g, [[x - tw, gy], [x - tw * 0.55 + (r() - 0.5) * 4, gy - th - 6], [x + tw * 0.55, gy - th - 6], [x + tw, gy]]); fs(g, r() < 0.5 ? C.terra : '#b8784a', C.line, 2);
    const rx = h * (0.22 + r() * 0.08), ry = h * (0.26 + r() * 0.06), cy = gy - th - ry * 0.85;
    const path = () => { g.beginPath(); const n = 30, ph = r() * 6; for (let i = 0; i <= n; i++) { const a = i / n * TAU, rr = 1 + 0.05 * Math.sin(i * 1.7 + ph) + (i % 2 ? 0.035 : -0.02); const px = x + Math.cos(a) * rx * rr, py = cy + Math.sin(a) * ry * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); };
    path(); g.fillStyle = kind === 0 ? '#245e3a' : '#3a7a40'; g.fill();
    g.save(); g.clip(); leafRows(g, x - rx, x + rx, cy - ry, cy + ry, kind === 0 ? 7 + r() * 2 : 9 + r() * 2, seed, kind === 0 ? LEAF : [LEAF[1], LEAF[3], LEAF[4], '#6e9a48']); g.restore();
    g.strokeStyle = C.line; g.lineWidth = 2.2; g.stroke();
    const nf = kind === 0 ? 10 + ((r() * 8) | 0) : 5 + ((r() * 4) | 0), fc = kind === 0 ? C.red : C.yellow;
    for (let i = 0; i < nf; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.78; g.beginPath(); g.arc(x + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, kind === 0 ? 4 : 5.5, 0, TAU); g.fillStyle = fc; g.fill(); g.strokeStyle = 'rgba(60,20,10,.6)'; g.lineWidth = 1; g.stroke(); }
  }
  function zigzag(g, x0, y0, x1, y1, ph, rowH = 15, amp = 5, step = 13, col = C.black) {
    g.strokeStyle = col; g.lineWidth = 2.2; g.lineJoin = 'miter'; g.beginPath();
    for (let y = y0 + rowH * 0.7, row = 0; y < y1 - 3; y += rowH, row++) {
      for (let i = 0, x = x0 - step * 2; x <= x1 + step; i++, x += step) { const yy = y + (((i + ph + row) % 2) < 1 ? -amp : amp); if (i === 0) g.moveTo(x, yy); else g.lineTo(x, yy); }
    }
    g.stroke();
  }
  function fish(g, x, y, s, dir, col = C.grey) {
    g.save(); g.translate(x, y); g.scale(s * dir, s);
    g.beginPath(); g.moveTo(-34, 0); g.quadraticCurveTo(-4, -26, 30, -4); g.quadraticCurveTo(34, 0, 30, 4); g.quadraticCurveTo(-4, 24, -34, 0); g.closePath(); fs(g, col, C.line, 2.2);
    poly(g, [[-30, 0], [-50, -14], [-46, 0], [-50, 14]]); fs(g, col, C.line, 2);
    poly(g, [[-10, -16], [8, -26], [16, -10]]); fs(g, C.red, C.line, 1.6);
    g.strokeStyle = 'rgba(30,40,50,.6)'; g.lineWidth = 1.4; g.beginPath(); for (const k of [-14, -4, 6]) { g.moveTo(k, -12); g.lineTo(k + 4, 12); } g.stroke();
    g.fillStyle = C.black; g.beginPath(); g.arc(22, -3, 2.6, 0, TAU); g.fill();
    g.restore();
  }
  function bird(g, x, y, s, up, col, wcol) {
    g.save(); g.translate(x, y); g.scale(s, s);
    // wing behind
    if (up) poly(g, [[-6, -4], [-26, -46], [-2, -40], [14, -6]]); else poly(g, [[-6, 2], [-30, 34], [-4, 30], [14, 4]]);
    fs(g, wcol, C.line, 2);
    g.beginPath(); g.moveTo(-34, 4); g.quadraticCurveTo(-10, -12, 18, -6); g.quadraticCurveTo(30, -4, 30, 2); g.quadraticCurveTo(6, 14, -34, 4); g.closePath(); fs(g, col, C.line, 2.2);
    poly(g, [[-30, 2], [-48, -8], [-46, 8]]); fs(g, wcol, C.line, 1.8);
    g.beginPath(); g.arc(30, -6, 8, 0, TAU); fs(g, col, C.line, 2); poly(g, [[37, -8], [50, -4], [37, -2]]); fs(g, C.yellow, C.line, 1.4);
    g.fillStyle = C.black; g.beginPath(); g.arc(32, -8, 1.8, 0, TAU); g.fill();
    // near wing
    if (up) poly(g, [[0, -6], [10, -54], [28, -46], [16, -6]]); else poly(g, [[0, 2], [8, 44], [26, 36], [16, 4]]);
    fs(g, wcol, C.line, 2); g.strokeStyle = 'rgba(20,20,40,.55)'; g.lineWidth = 1.3; g.beginPath(); if (up) { g.moveTo(6, -24); g.lineTo(22, -26); g.moveTo(9, -38); g.lineTo(24, -38); } else { g.moveTo(6, 20); g.lineTo(22, 20); } g.stroke();
    g.restore();
  }
  // Meidum geese: three species, bodies with feather-scale rows, banded wing coverts, long dark primaries with pale
  // tips, irregular brown outline. v = variant 0..3, leg = -1/1 stride, down = grazing pose (head to the ground).
  const GV = [
    { body: '#b9a27a', breast: '#9a8058', bands: ['#8a7452', '#e2cfa4', '#6a5538'], prim: '#3a2c20', neck: '#a08a64', head: '#a08a64' },
    { body: '#cdb48a', breast: '#a8825a', bands: ['#a08058', '#efe0bc', '#7a5c3c'], prim: '#4a3624', neck: '#8e6e4c', head: '#8e6e4c', blaze: true, bars: true },
    { body: '#2e2620', breast: '#b8322a', bands: ['#3a302a', '#f0e6d0', '#2a221c'], prim: '#1e1814', neck: '#b8322a', head: '#2a221c', red: true },
    { body: '#efe4c8', breast: '#d9c49a', bands: ['#d9b25a', '#f6efda', '#b08848'], prim: '#7a5c3c', neck: '#efe4c8', head: '#efe4c8' },
  ];
  function goose(g, x, y, s, leg, v = 0, down = false) {
    const V = GV[v];
    g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
    g.strokeStyle = C.line; g.lineWidth = 6; g.lineCap = 'round'; const legs = () => { g.beginPath(); g.moveTo(-6, -24); g.lineTo(-10 - leg * 9, -1); g.lineTo(-18 - leg * 9, 0); g.moveTo(6, -24); g.lineTo(8 + leg * 9, -1); g.lineTo(16 + leg * 9, 0); g.stroke(); };
    legs(); g.strokeStyle = '#d0622c'; g.lineWidth = 3.6; legs();
    // primaries behind the body, past the tail
    for (let k = 0; k < 3; k++) { poly(g, [[-10, -54 + k * 3], [-64 - k * 4, -52 + k * 5], [-58 - k * 4, -45 + k * 5], [-10, -46 + k * 3]]); fs(g, V.prim, C.line, 1.4); poly(g, [[-64 - k * 4, -52 + k * 5], [-70 - k * 4, -49 + k * 5], [-58 - k * 4, -45 + k * 5]]); fs(g, '#efe4c8', null); }
    const body = () => { g.beginPath(); g.moveTo(-50, -44); g.quadraticCurveTo(-30, -74, 20, -62); g.quadraticCurveTo(42, -56, 40, -40); g.quadraticCurveTo(22, -17, -20, -22); g.quadraticCurveTo(-46, -26, -50, -44); g.closePath(); };
    body(); g.fillStyle = V.body; g.fill();
    g.save(); body(); g.clip();
    // breast: red-breasted has a block, others scale rows
    if (V.red) { g.beginPath(); g.ellipse(34, -44, 22, 20, 0, 0, TAU); g.fillStyle = V.breast; g.fill(); g.fillStyle = '#f0e6d0'; g.fillRect(8, -66, 4, 46); }
    g.strokeStyle = V.red ? 'rgba(240,230,210,.6)' : V.breast; g.lineWidth = 1.5;
    for (let row = 0; row < 6; row++) for (let i = 0; i < 9; i++) { const px = -30 + i * 8 + (row % 2) * 4, py = -50 + row * 5.5; if (px < -4 + row * 2) continue; g.beginPath(); g.arc(px, py, 3.2, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    if (V.bars) { g.strokeStyle = '#2a1e16'; g.lineWidth = 2.6; g.beginPath(); for (const bx of [-6, 2, 10]) { g.moveTo(bx, -30); g.lineTo(bx + 4, -22); } g.stroke(); }
    g.restore();
    body(); g.strokeStyle = C.line; g.lineWidth = 2.4; g.stroke();
    // wing coverts: three bands of rounded feathers, laid back to front
    for (let b = 2; b >= 0; b--) {
      const y0 = -60 + b * 6, n = 7 - b;
      for (let i = 0; i < n; i++) { const fx = 22 - b * 4 - i * (10 + b * 1.5), fy = y0 + i * 0.6; g.beginPath(); g.moveTo(fx, fy - 2); g.lineTo(fx - 14, fy); g.quadraticCurveTo(fx - 20, fy + 5, fx - 13, fy + 8); g.lineTo(fx + 1, fy + 6); g.closePath(); fs(g, V.bands[b], C.line, 1.2); }
    }
    // neck and head
    let hx, hy, ang;
    if (down) { g.beginPath(); g.moveTo(24, -58); g.quadraticCurveTo(58, -64, 60, -28); g.lineTo(50, -24); g.quadraticCurveTo(50, -48, 34, -42); g.closePath(); hx = 58; hy = -20; ang = 1.25; }
    else { g.beginPath(); g.moveTo(26, -58); g.quadraticCurveTo(44, -70, 40, -96); g.lineTo(52, -98); g.quadraticCurveTo(56, -70, 40, -42); g.closePath(); hx = 46; hy = -100; ang = 0.2; }
    fs(g, V.neck, C.line, 2.2);
    if (V.red) { g.strokeStyle = '#f0e6d0'; g.lineWidth = 2; g.beginPath(); if (down) { g.moveTo(32, -58); g.quadraticCurveTo(52, -60, 54, -32); } else { g.moveTo(44, -64); g.quadraticCurveTo(50, -78, 46, -94); } g.stroke(); }
    g.save(); g.translate(hx, hy); g.rotate(ang);
    g.beginPath(); g.ellipse(0, 0, 10, 8.5, 0, 0, TAU); fs(g, V.head, C.line, 2);
    if (V.red) { g.beginPath(); g.ellipse(2, 2, 4.5, 4, 0, 0, TAU); g.fillStyle = C.red; g.fill(); }
    if (V.blaze) { g.fillStyle = '#f6efda'; g.fillRect(7, -5, 3, 7); }
    poly(g, [[8, -4], [22, 1], [8, 4]]); fs(g, V.red ? '#2a221c' : '#d0622c', C.line, 1.4);
    g.fillStyle = V.red ? '#e2b13a' : C.black; g.beginPath(); g.arc(1, -2, 1.9, 0, TAU); g.fill();
    g.restore();
    g.restore();
  }
  const gooseS = (v, leg, down) => sprite(`goose${v}${leg}${down ? 'd' : ''}`, 250, 210, 125, 190, (g) => goose(g, 0, 0, 1.6, leg, v, down));
  const birdS = (up, col, wcol) => sprite(`bird${up ? 1 : 0}${col}${wcol}`, 190, 190, 95, 95, (g) => bird(g, 0, 0, 1.6, up, col, wcol));
  const fishS = (col) => sprite('fish' + col, 130, 84, 68, 42, (g) => fish(g, 0, 0, 1.15, 1, col));
  function duck(g, up) {
    g.beginPath(); g.moveTo(-30, 0); g.quadraticCurveTo(-34, -16, -14, -14); g.quadraticCurveTo(10, -18, 22, -6); g.quadraticCurveTo(20, 6, 0, 8); g.quadraticCurveTo(-24, 8, -30, 0); g.closePath(); fs(g, '#cdb48a', C.line, 2);
    poly(g, [[-20, -12], [10, -14], [4, -4], [-18, -4]]); fs(g, C.blue, C.line, 1.4); g.fillStyle = '#f0e6d0'; g.fillRect(-14, -9, 18, 2.4);
    g.beginPath(); g.moveTo(14, -10); g.quadraticCurveTo(20, -30 + up * 3, 26, -30 + up * 3); g.lineTo(28, -24); g.quadraticCurveTo(24, -18, 22, -6); g.closePath(); fs(g, C.green, C.line, 1.6);
    poly(g, [[28, -30 + up * 3], [38, -26 + up * 3], [28, -24 + up * 3]]); fs(g, C.yellow, C.line, 1.2);
    g.fillStyle = C.black; g.beginPath(); g.arc(26, -28 + up * 3, 1.6, 0, TAU); g.fill();
  }
  const duckS = (up) => sprite('duck' + up, 110, 70, 50, 46, (g) => { g.scale(1.3, 1.3); duck(g, up); });
  function hand(g, x, y, ang, open, col = '#b4452c') {
    g.save(); g.translate(x, y); g.rotate(ang); g.lineCap = 'round';
    const sc = 1.75 * (0.9 + 0.25 * open); g.scale(sc, sc);
    for (let k = 0; k < 4; k++) { const a = (k - 1.5) * (0.04 + open * 0.38); g.beginPath(); g.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); g.lineTo(Math.cos(a) * 13.5, Math.sin(a) * 13.5); g.strokeStyle = '#5a1c10'; g.lineWidth = 5.4; g.stroke(); g.strokeStyle = col; g.lineWidth = 3.2; g.stroke(); }
    g.beginPath(); g.moveTo(1, -5); g.lineTo(5, -10 - open * 3); g.strokeStyle = '#5a1c10'; g.lineWidth = 5.2; g.stroke(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.ellipse(0, 0, 8, 6.6, 0, 0, TAU); g.fillStyle = col; g.fill(); g.strokeStyle = '#5a1c10'; g.lineWidth = 1.2; g.stroke();
    g.restore();
  }
  // Aten: disc, rays ending in hands that open on the beat; ext swells on downbeats
  function aten(g, cx, cy, R, rays, a0, a1, len, t, o = {}) {
    const [bi, bs] = beatAt(t), [, ds] = downAt(t);
    const open = Math.exp(-bs * 6), ext = 1 + 0.06 * Math.exp(-ds * 5);
    g.save(); g.lineCap = 'round';
    for (let k = 0; k < rays; k++) {
      const a = a0 + (a1 - a0) * (k / (rays - 1)), L = len * (o.lens ? o.lens(a) : 1) * ext;
      const ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L;
      g.strokeStyle = '#c23a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(ex, ey); g.stroke();
      const op = clamp(open * (0.6 + 0.4 * (((k + bi) % 3) === 0 ? 1 : 0.4)));
      hand(g, ex, ey, a, op);
      if (o.ankh && k % 4 === 1) glyph(g, 'ankh', ex + Math.cos(a) * 26, ey + Math.sin(a) * 26, 0.55, C.blue);
    }
    g.beginPath(); g.arc(cx, cy, R, 0, TAU); fs(g, C.disk, '#7a1c14', 3.4);
    g.beginPath(); g.arc(cx, cy, R * 0.82, 0, TAU); g.strokeStyle = 'rgba(255,205,150,.35)'; g.lineWidth = 2; g.stroke();
    // uraeus
    g.fillStyle = C.gold; g.beginPath(); g.ellipse(cx, cy + R * 0.82, R * 0.14, R * 0.2, 0, 0, TAU); g.fill(); g.strokeStyle = C.black; g.lineWidth = 1.6; g.stroke();
    g.restore();
  }
  // winged sun disc (cached)
  const WING = tempera(mk(1300, 250, (g) => {
    const cx = 650, cy = 110, R = 52;
    for (const s of [-1, 1]) {
      g.save(); g.translate(cx, cy); g.scale(s, 1);
      const rows = [[C.blue, 22], [C.red, 18], [C.green, 22], [C.blue, 24]];
      let y = -30;
      rows.forEach(([col, h], ri) => {
        const L0 = 70, L1 = 600 - ri * 46;
        poly(g, [[L0, y], [L1, y - 34 + ri * 10], [L1 - 10, y + h - 30 + ri * 10], [L0, y + h]]); fs(g, col, C.line, 2.2);
        g.strokeStyle = C.line; g.lineWidth = 1.5; g.beginPath();
        for (let x = L0 + 22; x < L1 - 12; x += ri === 1 ? 16 : 26) { const f = (x - L0) / (L1 - L0); g.moveTo(x, y + h - f * (24 - ri * 6)); g.lineTo(x + 6, y - f * (34 - ri * 10)); }
        g.stroke(); y += h;
      });
      // uraeus at the disc side
      g.beginPath(); g.moveTo(R + 6, 30); g.quadraticCurveTo(R + 24, 0, R + 10, -26); g.quadraticCurveTo(R + 4, -40, R + 18, -44); g.lineWidth = 7; g.strokeStyle = C.line; g.stroke(); g.lineWidth = 4.5; g.strokeStyle = C.green; g.stroke();
      g.restore();
    }
    g.beginPath(); g.arc(cx, cy, R, 0, TAU); fs(g, C.disk, '#7a1c14', 3.4);
    g.beginPath(); g.arc(cx, cy, R * 0.8, 0, TAU); g.strokeStyle = 'rgba(255,205,150,.35)'; g.lineWidth = 2; g.stroke();
    streaks(g, 0, 0, 1300, 250, 3, 120, 'rgba(255,255,255,1)', 'rgba(0,0,30,1)');
  }), 11);
  function scarab(g, x, y, s, leg) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.strokeStyle = C.line; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath();
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const yy = -10 + k * 18, sw = ((k + leg) % 2 ? 6 : -6); g.moveTo(-10 + k * 6, yy * sd * 0 + sd * 22); g.lineTo(-18 + k * 14 + sw, sd * (40 + k * 4)); }
    g.stroke();
    g.beginPath(); g.ellipse(-8, 0, 40, 30, 0, 0, TAU); fs(g, C.lapis, C.line, 2.6);
    g.strokeStyle = C.turq; g.lineWidth = 3; g.beginPath(); g.moveTo(-46, 0); g.lineTo(26, 0); g.stroke();
    g.beginPath(); g.ellipse(40, 0, 16, 20, 0, 0, TAU); fs(g, C.lapis, C.line, 2.4);
    g.beginPath(); g.ellipse(58, 0, 7, 22, 0, 0, TAU); fs(g, C.turq, C.line, 2);
    g.restore();
  }
  const STAR = mk(44, 44, (g) => { g.translate(22, 22); const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 19; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } poly(g, pts); fs(g, C.yellow, '#6b4a10', 1.6); });
  const STARD = mk(44, 44, (g) => { g.translate(22, 22); const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 19; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } poly(g, pts); g.strokeStyle = 'rgba(200,80,60,.55)'; g.lineWidth = 1.4; g.stroke(); });

  // ---------- register strips (static parts cached; dynamic parts painted per frame) ----------
  const UPH = UP1 - UP0, LOH = H - LO0;
  const STRIP = {};
  let SEEDN = 1;
  const soften = (cv) => { const o = tempera(cv, SEEDN++ * 7, true); const x = o.getContext('2d'); x.globalAlpha = 0.06; x.fillStyle = '#f4ead2'; x.fillRect(0, 0, o.width, o.height); return o; };
  const strip = (key, h, fn) => STRIP[key] || (STRIP[key] = soften(mk(W, h, fn)));
  const ground = (g, w, h, col, seed, light = 'rgba(255,255,255,1)', dark = 'rgba(80,40,0,1)') => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.save(); g.globalAlpha = col === 'wall' ? 1 : 0.22; g.drawImage(WALL, 0, 0, w, h, 0, 0, w, h); g.restore(); streaks(g, 0, 0, w, h, seed, 260, light, dark); };
  const MARSH_BIRDS = (() => { const r = M.rng(91), a = []; for (let i = 0; i < 9; i++) a.push({ x0: r() * 2200, y: 150 + r() * 70, s: 1.35 + r() * 0.4, v: 22 + r() * 26, ph: r() * 4, col: [C.white, C.cream, C.ochre][i % 3], w: [C.blue, C.green, C.terra, C.lapis][i % 4] }); return a; })();
  const PAINT_UP = {
    marsh(g, t, k) {
      const S = strip('marsh', UPH, (x) => { x.drawImage(WALL, 0, UP0, W, UPH, 0, 0, W, UPH); x.fillStyle = C.blue; x.fillRect(0, UPH - 34, W, 34); zigzag(x, 0, UPH - 34, W, UPH, 0, 11, 3, 10); x.fillStyle = C.black; x.fillRect(0, UPH - 36, W, 2.5);
        [[150, 9], [430, 7], [760, 10], [1150, 8], [1480, 9], [1780, 7]].forEach(([px, n], i) => papyrus(x, px, UPH - 34, 150 + (i % 3) * 22, n, 30 + i)); });
      g.drawImage(S, 0, UP0);
      MARSH_BIRDS.forEach((b, i) => { if ((i + k) % 3 === 2 || i > 6) return; const ts = Math.floor(t * 12) / 12, x = ((b.x0 + ts * b.v + k * 260) % 2200) - 140, up = (Math.floor(t * 8 + b.ph) % 2) === 0;
        put(g, birdS(up, b.col, b.w), x, UP0 + b.y - 40, b.s / 1.6); });
    },
    pool(g, t, k) {
      const px0 = 560, px1 = 1360, py0 = UP0 + 30, py1 = UP1 - 16;
      const S = strip('pool', UPH, (x) => { x.drawImage(WALL, 0, UP0, W, UPH, 0, 0, W, UPH);
        const r = M.rng(77), gy = UPH - 8;
        // Nebamun garden: mixed trees in a row on each side, uneven heights and kinds, small plants at their feet
        const side = (xs, base) => xs.forEach((tx, i) => { const sd = base + i * 5 + ((r() * 3) | 0); tree(x, tx + (r() - 0.5) * 14, gy, 200 + r() * 64, sd); });
        side([70, 160, 250, 345, 440], 50); side([1480, 1575, 1665, 1755, 1850], 81);
        x.fillStyle = C.black; x.fillRect(0, gy, W, 3);
        for (let i = 0; i < 16; i++) { const fx = i < 8 ? 40 + i * 62 + r() * 20 : 1400 + (i - 8) * 62 + r() * 20; if (fx > 500 && fx < 1420) continue; x.strokeStyle = C.green; x.lineWidth = 2.2; x.beginPath(); for (const a of [-0.5, -0.15, 0.2, 0.5]) { x.moveTo(fx, gy); x.lineTo(fx + Math.sin(a) * 18, gy - Math.cos(a) * 18); } x.stroke(); x.fillStyle = r() < 0.5 ? C.red : C.yellow; x.beginPath(); x.arc(fx, gy - 20, 4, 0, TAU); x.fill(); }
        // the pool, seen from above, with an ochre sand rim
        x.fillStyle = C.ochre; x.fillRect(px0 - 14, py0 - UP0 - 12, px1 - px0 + 28, py1 - py0 + 24); x.strokeStyle = C.line; x.lineWidth = 2.4; x.strokeRect(px0 - 14, py0 - UP0 - 12, px1 - px0 + 28, py1 - py0 + 24);
        x.fillStyle = C.blue; x.fillRect(px0, py0 - UP0, px1 - px0, py1 - py0); streaks(x, px0, py0 - UP0, px1 - px0, py1 - py0, 8, 80, 'rgba(255,255,255,1)', 'rgba(0,0,40,1)');
        x.strokeStyle = C.line; x.lineWidth = 3; x.strokeRect(px0, py0 - UP0, px1 - px0, py1 - py0);
        for (let i = 0; i < 15; i++) lotusFlower(x, px0 + 26 + i * 53 + (r() - 0.5) * 10, py0 - UP0 + 2, 0.62 + r() * 0.24, r() < 0.55, r() < 0.2 ? C.red : C.blue); });
      // lotus pads float on the water (cached), drawn over the moving zigzag
      const PADS = sprite('pads', px1 - px0, py1 - py0, 0, 0, (x) => { const r = M.rng(19);
        for (let i = 0; i < 9; i++) { const cx = 40 + r() * (px1 - px0 - 80), cy = 50 + r() * (py1 - py0 - 70), rr = 13 + r() * 9, a = r() * TAU;
          x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, rr, a + 0.35, a + TAU - 0.35); x.closePath(); fs(x, LEAF[i % 5], C.line, 1.6);
          if (i % 3 === 0) { x.save(); x.translate(cx + rr * 0.3, cy); x.scale(0.55, 0.55); poly(x, [[0, 0], [-16, -26], [0, -36], [16, -26]]); fs(x, C.white, C.line, 2); x.restore(); } } });
      g.drawImage(S, 0, UP0);
      g.save(); g.beginPath(); g.rect(px0 + 2, py0 + 26, px1 - px0 - 4, py1 - py0 - 28); g.clip();
      zigzag(g, px0, py0 + 26, px1, py1, Math.floor(t * 12) * 0.5, 16, 4, 14, 'rgba(15,20,45,.85)');
      put(g, PADS, px0, py0);
      const ts = Math.floor(t * 12) / 12;
      for (let i = 0; i < 4; i++) { const dir = i % 2 ? -1 : 1, span = px1 - px0 + 160, x = dir > 0 ? px0 - 80 + ((ts * 34 + i * 170 + k * 90) % span) : px1 + 80 - ((ts * 30 + i * 150) % span);
        put(g, fishS([C.grey, C.turq, '#7f8a96', C.terra][(i + k) % 4]), x, py0 + 80 + (i % 2) * 80 + (i > 1 ? 40 : 0), 0.9 + (i % 3) * 0.12, dir); }
      for (let i = 0; i < 2; i++) { const dir = i ? -1 : 1, span = px1 - px0 + 120, x = dir > 0 ? px0 - 60 + ((ts * 22 + 300 + k * 140) % span) : px1 + 60 - ((ts * 18 + 520) % span);
        put(g, duckS(Math.floor(t * 4 + i) % 2), x, py0 + 70 + i * 120, 1, dir); }
      g.restore();
    },
    geese(g, t, k) {
      const S = strip('geese', UPH, (x) => { ground(x, W, UPH, C.ochre, 21); x.fillStyle = C.black; x.fillRect(0, UPH - 10, W, 3);
        const r = M.rng(4); for (let i = 0; i < 30; i++) { const gx = r() * W; x.strokeStyle = C.green; x.lineWidth = 2.4; x.beginPath(); for (const a of [-0.5, -0.2, 0.1, 0.4]) { x.moveTo(gx, UPH - 10); x.lineTo(gx + Math.sin(a) * 24, UPH - 10 - Math.cos(a) * 24); } x.stroke(); } });
      g.drawImage(S, 0, UP0);
      const [bi, bs] = beatAt(t), step = M.ease.outQuint(clamp(bs / 0.2)), stride = 46;
      const VV = [0, 2, 1, 3, 0, 1], SC = [1, 0.92, 1.06, 0.96, 1.03, 0.9], GAP = [0, 300, 650, 980, 1290, 1660];
      for (let i = 0; i < 6; i++) { const x = ((GAP[i] + (bi + step) * stride + k * 120) % 2160) - 160, down = ((i * 3 + Math.floor((bi + i) / 4)) % 5) === 0;
        put(g, gooseS(VV[(i + k) % 6], ((bi + i) % 2) ? 1 : -1, down), x, UP1 - 12, SC[i]); }
    },
    aten(g, t, k, o = {}) {
      const S = strip('aten' + (o.alt ? 1 : 0), UPH, (x) => { ground(x, W, UPH, o.alt ? C.cream : C.ochre, 33); });
      g.drawImage(S, 0, UP0);
      g.save(); g.beginPath(); g.rect(0, UP0, W, UPH); g.clip();
      const cx = (o.alt ? [560, 1360, 960] : [960, 520, 1400])[k % 3];
      aten(g, cx, UP0 + 84, 74, 17, 0.03 * Math.PI, 0.97 * Math.PI, 560, t, { ankh: true, lens: (a) => Math.min(1, (UPH - 118 - 60 * Math.abs(Math.cos(a * 3))) / Math.max(1, Math.sin(a) * 560)) });
      g.restore();
    },
    scarab(g, t, k) {
      const S = strip('scarab', UPH, (x) => { ground(x, W, UPH, C.ochre, 44); x.fillStyle = C.black; x.fillRect(0, UPH - 22, W, 3);
        for (let i = 0; i < 9; i++) { const lx = 110 + i * 212; lotusFlower(x, lx, UPH - 22, 1.1, i % 2 === 0, i % 3 ? C.blue : C.red); } });
      g.drawImage(S, 0, UP0);
      const [bi, bs] = beatAt(t), p = M.ease.outQuint(clamp(bs / 0.22)), x = 260 + ((bi + p) * 64) % 1500;
      const roll = (bi + p) * 0.9;
      g.save(); g.translate(x + 150, UP1 - 82); g.rotate(roll); g.beginPath(); g.arc(0, 0, 58, 0, TAU); fs(g, C.disk, '#7a1c14', 3.4); g.strokeStyle = 'rgba(255,205,150,.45)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 46, 0.3, 1.6); g.stroke(); g.restore();
      scarab(g, x, UP1 - 82, 1.25, bi % 2);
    },
    stars(g, t, k, o = {}) { starfield(g, UP0, UP1, t, o.t0 || 0, 7); },
    akhet(g, t, k, o = {}) {
      const S = strip('akhet', UPH, (x) => { ground(x, W, UPH, C.ochre, 55); });
      g.drawImage(S, 0, UP0);
      const [di, ds] = downAt(t), d0 = M.lastOf(DOWNS, o.t0 || 0), n = Math.max(0, di - d0), p = M.ease.outQuint(clamp(ds / 0.4));
      const sy = UP1 - 150 - Math.min(110, (n + p) * 18);
      g.save(); g.beginPath(); g.rect(0, UP0, W, UPH); g.clip();
      aten(g, 960, sy, 72, 17, 0.02 * Math.PI, 0.98 * Math.PI, 260, t, { lens: (a) => Math.min(1, Math.max(0.25, (UP1 - sy - 30) / Math.max(1, Math.sin(a) * 260))) });
      g.restore();
      g.drawImage(HILLS, 960 - HILLS.width / 2, UP1 - HILLS.height);
    },
  };
  const HILLS = tempera(mk(900, 150, (g) => { g.beginPath(); g.moveTo(0, 150); g.quadraticCurveTo(80, 10, 300, 30); g.quadraticCurveTo(380, 40, 390, 150); g.closePath(); fs(g, C.green, C.line, 3);
    g.beginPath(); g.moveTo(510, 150); g.quadraticCurveTo(520, 40, 600, 30); g.quadraticCurveTo(820, 10, 900, 150); g.closePath(); fs(g, C.green, C.line, 3);
    g.fillStyle = 'rgba(200,170,60,.75)'; const r = M.rng(8); for (let i = 0; i < 70; i++) { const x = r() < 0.5 ? 40 + r() * 330 : 530 + r() * 330; g.beginPath(); g.arc(x, 70 + r() * 70, 3, 0, TAU); g.fill(); } }), 13);
  function starfield(g, y0, y1, t, t0, seed) {
    const key = 'stars' + y0, S = strip(key, y1 - y0, (x) => { x.fillStyle = C.navy; x.fillRect(0, 0, W, y1 - y0); streaks(x, 0, 0, W, y1 - y0, seed, 300, 'rgba(120,140,200,1)', 'rgba(0,0,0,1)'); });
    g.drawImage(S, 0, y0);
    const b0 = M.lastOf(BEATS, t0), [bi, bs] = beatAt(t), n = bi - b0;
    const r = M.rng(seed * 11), cols = Math.floor(W / 64), rows = Math.max(1, Math.floor((y1 - y0 - 20) / 60)), N = cols * rows;
    const order = []; for (let i = 0; i < N; i++) order.push(i); for (let i = N - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
    const done = new Uint8Array(N); for (let k = 0; k < Math.min(N, Math.max(0, n * 3 + 8)); k++) done[order[k]] = 1;
    for (let i = 0; i < N; i++) { const c = i % cols, rr = (i / cols) | 0, x = 32 + c * 64 + (rr % 2) * 32 - 22, y = y0 + 16 + rr * 60 + 8;
      g.drawImage(done[i] ? STAR : STARD, x, y); }
    void bs;
  }
  const PAINT_LO = {
    river(g, t, k) {
      const S = strip('river', LOH, (x) => { x.fillStyle = C.blue; x.fillRect(0, 0, W, LOH); streaks(x, 0, 0, W, LOH, 12, 300, 'rgba(255,255,255,1)', 'rgba(0,0,40,1)');
        for (let i = 0; i < 26; i++) lotusFlower(x, 30 + i * 76, 44, 0.8, i % 3 === 0); });
      g.drawImage(S, 0, LO0);
      zigzag(g, 0, LO0 + 50, W, H, Math.floor(t * 12) * 0.5, 18, 5, 14, 'rgba(15,20,45,.85)');
      for (let i = 0; i < 5; i++) { const ts = Math.floor(t * 12) / 12, dir = i % 2 ? -1 : 1, x = dir > 0 ? ((ts * 40 + i * 420 + k * 130) % 2200) - 140 : W + 140 - ((ts * 36 + i * 390) % 2200);
        put(g, fishS([C.grey, C.turq, C.terra, '#7f8a96'][(i + k) % 4]), x, LO0 + 96 + (i % 3) * 46, (0.95 + (i % 2) * 0.12) / 1.15, dir); }
    },
    lotus(g, t, k, o = {}) {
      const S = strip('lotusLo', LOH, (x) => { ground(x, W, LOH, C.cream, 17, 'rgba(255,255,255,1)', 'rgba(120,90,40,1)'); x.fillStyle = C.black; x.fillRect(0, 150, W, 3); x.fillStyle = C.blue; x.fillRect(0, 153, W, LOH - 153); zigzag(x, 0, 153, W, LOH, 0, 14, 4, 12); });
      g.drawImage(S, 0, LO0);
      const b0 = M.lastOf(BEATS, o.t0 || 0), [bi] = beatAt(t), n = bi - b0;
      for (let i = 0; i < 24; i++) { const x = 40 + i * 80, open = i % 2 === 0 ? 1 : ((i >> 1) < n % 13 ? 1 : 0);
        g.strokeStyle = C.green; g.lineWidth = 3; g.beginPath(); g.moveTo(x, LO0 + 150); g.lineTo(x, LO0 + 110); g.stroke(); lotusFlower(g, x, LO0 + 110, 1.15, !!open, i % 4 === 1 ? C.red : C.blue); }
    },
    amulet(g, t, k, o = {}) {
      const S = strip('amulet', LOH, (x) => { ground(x, W, LOH, C.cream, 19, 'rgba(255,255,255,1)', 'rgba(120,90,40,1)'); x.fillStyle = C.black; x.fillRect(0, 168, W, 3); blocks(x, -20, 171, W + 20, 196, 48, 1); x.fillStyle = C.navy; x.fillRect(0, 196, W, LOH - 196); });
      g.drawImage(S, 0, LO0);
      const b0 = M.lastOf(BEATS, o.t0 || 0), [bi, bs] = beatAt(t), n = Math.max(0, bi - b0), seq = ['ankh', 'djed', 'shen', 'nfr'], cnt = 22;
      const lit = n % (cnt + 4);
      for (let i = 0; i < cnt; i++) { const x = 60 + i * 86, nm = seq[i % 4], col = GL[nm].cols[0];
        const p = i < lit ? 1 : i === lit ? clamp(bs / 0.18) : 0;
        glyph(g, nm, x, LO0 + 88, 1.45, 'rgba(176,48,38,.45)'); if (p > 0) glyph(g, nm, x, LO0 + 88, 1.45, i % 2 ? C.green : col, p); }
    },
    stars(g, t, k, o = {}) { starfield(g, LO0, H, t, o.t0 || 0, 9); },
  };
  const LOOK = {
    verse: (k) => [k % 2 ? 'pool' : 'marsh', k % 3 === 2 ? 'lotus' : 'river'],
    pre: () => ['geese', 'lotus'],
    chorus: (k, cue) => CHORUS.indexOf(cue) > 0 ? ['aten', 'river', { alt: true }] : ['aten', 'amulet'],
    call: () => ['scarab', 'amulet'],
    bridge: (k) => [k % 2 ? 'geese' : 'stars', 'stars'],
    outro: () => ['akhet', 'amulet'],
  };

  // ---------- painted words ----------
  // draft (red ochre sketch, the painter's first pass) -> brush fill on the word's time -> plastered over at the exit
  const DRAFT = 'rgba(176,48,38,0.10)';
  function paintText(g, str, x, y, o, p, xr) {
    // p: 0..1 fill progress left->right; xr: right edge of an exit wipe (null = none)
    const w = M.measure(g, str, o);
    if (p < 1) M.text(g, str, x, y, { ...o, color: null, noFill: true, stroke: DRAFT, lineWidth: Math.max(1.2, o.size * 0.009) });
    if (p <= 0) return w;
    g.save();
    const L = x - o.size * 0.08, R = x + w + o.size * 0.08;
    g.beginPath(); g.rect(L, y - o.size * 1.05, (R - L) * p, o.size * 1.5); g.clip();
    M.text(g, str, x, y, o);
    g.restore();
    if (p < 1) { const xe = L + (R - L) * p; g.strokeStyle = 'rgba(42,24,16,.85)'; g.lineWidth = Math.max(3, o.size * 0.045); g.lineCap = 'round'; g.beginPath(); g.moveTo(xe + o.size * 0.06, y - o.size * 0.72); g.lineTo(xe - o.size * 0.04, y + o.size * 0.04); g.stroke(); }
    void xr; return w;
  }
  // exit: the finished block is lifted off as a whole (fade + short rise), never sliced through the glyphs
  function withWipe(g, x0, x1, y0, y1, q, fn) {
    if (q <= 0) return fn();
    if (q >= 1) return;
    const e = M.ease.inOutSine(q);
    g.save(); g.globalAlpha = 1 - e; g.translate(0, -e * 26); fn(); g.restore();
  }
  // balanced wrap: two lines of near-equal width; a month + day + year stays together
  function balance(g, str, maxW, o) {
    const ws = str.replace(/([A-Z]+) (\d{1,2},?) (\d{4})/g, '$1\u00a0$2\u00a0$3').split(' ');
    if (M.measure(g, str, o) <= maxW || ws.length < 2) return [ws.join(' ').replace(/\u00a0/g, ' ')];
    let best = null;
    for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' ').replace(/\u00a0/g, ' '), b = ws.slice(i).join(' ').replace(/\u00a0/g, ' '), m = Math.max(M.measure(g, a, o), M.measure(g, b, o));
      if (!best || m < best.m) best = { m, L: [a, b] }; }
    return best.m <= maxW ? best.L : M.wrap(g, str, maxW, o);
  }
  // k rows of near-equal width (smallest widest row), by bisecting the wrap width
  function splitRows(g, str, k, o) {
    const ws = str.split(/\s+/).filter(Boolean); if (k <= 1 || ws.length < 2) return [ws.join(' ')];
    const oo = { ...o, size: 100 }; let lo = 0, hi = M.measure(g, ws.join(' '), oo), best = [ws.join(' ')];
    for (let it = 0; it < 22; it++) { const mid = (lo + hi) / 2, r = M.wrap(g, ws.join(' '), mid, oo); if (r.length <= k) { best = r; hi = mid; } else lo = mid; }
    return best;
  }
  const LAYC = {};
  function layLine(g, key, words, maxW, maxH, sizes) {
    if (LAYC[key]) return LAYC[key];
    const toks = words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    let best, last110 = null;
    const fits = (L) => L.every((w) => w.width <= maxW);
    for (const s of sizes) {
      const L = M.layoutWords(g, toks, { size: s, family: D, weight: 800, tracking: 0.01, maxW, lineH: 1.04, align: 'center' });
      const cand = { L, s, h: (L.rows - 1) * s * 1.04 + s * 0.74 };
      // as tuned: the largest size >= 110 px with <= 3 rows inside the box
      if (s >= 110) { best = last110 = cand; if (L.rows <= 3 && cand.h <= maxH) break; continue; }
      // none: the 110 px layout as tuned if it is only a hair over the box, else long lines go on down to 66 px
      if (last110 && last110.L.rows <= 3 && last110.h <= maxH + 16 && fits(last110.L)) { best = last110; break; }
      last110 = null; best = cand;
      if (cand.h <= maxH && fits(L)) break;
    }
    return (LAYC[key] = best);
  }
  function textWipeLine(g, str, cx, y, o, p) {
    const w = M.measure(g, str, o); paintText(g, str, cx - w / 2, y, o, p); return w;
  }
  // horizontal cartouche: stadium with double outline and the tie bar at the right end
  function cartouche(g, x, y, w, h, p = 1) {
    const r = h / 2;
    const path = () => { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); g.lineTo(x + r, y + h); g.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); g.closePath(); };
    path(); g.fillStyle = C.cream; g.fill();
    const per = 2 * (w - h) + Math.PI * h;
    g.save(); if (p < 1) g.setLineDash([per * p, per + 10]);
    path(); g.strokeStyle = C.line; g.lineWidth = 5.5; g.stroke();
    g.beginPath(); g.moveTo(x + r, y + 12); g.lineTo(x + w - r, y + 12); g.arc(x + w - r, y + r, r - 12, -Math.PI / 2, Math.PI / 2); g.lineTo(x + r, y + h - 12); g.arc(x + r, y + r, r - 12, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.strokeStyle = C.rule; g.lineWidth = 2.5; g.stroke();
    g.restore();
    if (p > 0.6) { const a = clamp((p - 0.6) / 0.4); g.globalAlpha = a; g.fillStyle = C.line; g.fillRect(x + w + 6, y + 10, 12, h - 20); for (let k = 0; k < 3; k++) g.fillRect(x + w + 18, y + h / 2 - 22 + k * 20, 16, 4); g.globalAlpha = 1; }
  }
  function stelaPath(g, x0, y0, x1, y1, rh) { const cx = (x0 + x1) / 2; g.beginPath(); g.moveTo(x0, y1); g.lineTo(x0, y0 + rh); g.ellipse(cx, y0 + rh, (x1 - x0) / 2, rh, 0, Math.PI, TAU); g.lineTo(x1, y1); g.closePath(); }
  function stela(g, x0, y0, x1, y1, rh, p, seed) {
    g.save(); stelaPath(g, x0, y0, x1, y1, rh); g.fillStyle = C.field; g.fill(); g.clip(); g.globalAlpha = 0.35; g.drawImage(WALL, 0, 0); g.globalAlpha = 1; g.restore();
    g.save(); const per = 2 * (y1 - y0) + (x1 - x0) * 2.4; if (p < 1) g.setLineDash([per * p, per]); stelaPath(g, x0, y0, x1, y1, rh); g.strokeStyle = C.line; g.lineWidth = 5; g.stroke(); g.restore();
    void seed;
  }
  function papyrusColumn(g, x, y0, y1, w) {
    g.fillStyle = C.terra; g.fillRect(x - w / 2, y0 + 90, w, y1 - y0 - 90); g.strokeStyle = C.line; g.lineWidth = 3; g.strokeRect(x - w / 2, y0 + 90, w, y1 - y0 - 90);
    for (let y = y0 + 110, k = 0; y < y1 - 20; y += 60, k++) { g.fillStyle = BAND[k % 4]; g.fillRect(x - w / 2, y, w, 10); g.strokeRect(x - w / 2, y, w, 10); }
    poly(g, [[x - w * 1.3, y0], [x + w * 1.3, y0], [x + w * 0.5, y0 + 90], [x - w * 0.5, y0 + 90]]); fs(g, C.green, C.line, 3);
    g.strokeStyle = C.blue; g.lineWidth = 4; g.beginPath(); for (let k = -2; k <= 2; k++) { g.moveTo(x + k * w * 0.18, y0 + 84); g.lineTo(x + k * w * 0.5, y0 + 6); } g.stroke();
    g.fillStyle = C.red; g.fillRect(x - w * 1.3, y0 - 8, w * 2.6, 10);
  }

  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const LBL = { size: 34, family: N, weight: 700, tracking: 0.12, color: C.black };

  // abrasion: pale worn patches where pigment has rubbed off (kept off the text field)
  const ABR = mk(W, H, (g) => {
    const s = mk(480, 270, (x, w, h) => { const im = x.createImageData(w, h), d = im.data;
      for (let y = 0; y < h; y++) for (let k = 0; k < w; k++) { const n = fbm(k * 0.03 + 7, y * 0.03, 61), i = (y * w + k) * 4, a = Math.max(0, n - 0.66) * 3.6;
        d[i] = 236; d[i + 1] = 224; d[i + 2] = 192; d[i + 3] = Math.min(255, a * 255 * 0.3); }
      x.putImageData(im, 0, 0); });
    g.drawImage(s, 0, 0, W, H);
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fillRect(220, TX0 + 10, W - 440, TX1 - TX0 - 20); g.fillRect(MG, H - MG - 90, W - 2 * MG, 100);
  });

  // idle wall (no main cue at this time): marsh over river, the inscription field holding the video's title, columns written in
  function idle(g, t) {
    const o = { t0: 0 };
    PAINT_UP.marsh(g, t, 0, o); PAINT_LO.river(g, t, 0, o);
    g.drawImage(FRAME, 0, UP1, W, LO0 - UP1, 0, UP1, W, LO0 - UP1);
    COLX.forEach(([a, b], j) => drawColumn(g, 60 + j * 3, a, b, TX0 + 40, TX1 - 40, t + 9, 0, 0.05));
    if (!MAIN) return;
    const toks = MAIN.split(/\s+/).filter(Boolean).map((w) => ({ w, s: 0, e: 0 }));
    const T = layLine(g, 'idle|' + MAIN, toks, 1440, TX1 - TX0 - 90, [150, 136, 124, 116, 110, 100, 90, 80, 72, 66]);
    const y0 = (TX0 + TX1) / 2 - T.h / 2 + T.s * 0.74;
    for (const w of T.L) M.text(g, w.w, 960 + w.x, y0 + w.y, { size: T.s, family: D, weight: 800, tracking: 0.01, color: HERO.test(bare(w.w)) ? C.rubric : C.black });
  }
  const OVER = mk(W, H, (g) => { g.drawImage(ABR, 0, 0); g.drawImage(LOSS, 0, 0); });
  const BG = mk(W, H, (g) => { g.drawImage(WALL, 0, 0); g.drawImage(TOP, 0, 0); });
  window.STYLE = {
    name: 'eraegypt',
    fonts: [`800 100px "${D}"`, `900 100px "${D}"`, `700 30px "${N}"`, `600 30px "${N}"`],
    bg(g, c) {
      g.drawImage(BG, 0, 0);
      if (!c.cue) idle(g, c.t);   // before the first cue / between cues: the registers stay painted
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c;
        const first = cue.t0 < 0.05;
        const out = M.map(lt, dur - 0.22, dur);
        const two = !first;
        // text: the cue's own title ('|' = explicit row break), else the video's main title; rows balanced to fit
        const TXT = String(cue.text || MAIN).toUpperCase().trim();
        const kOpt = { size: 36, family: N, weight: 700, tracking: 0.22, color: C.black };
        const tOpt = { size: 100, family: D, weight: 900, tracking: 0.02 };
        const sOpt = { size: 34, family: N, weight: 600, tracking: 0.1, color: C.black };
        const subL = cue.sub ? balance(g, cue.sub.toUpperCase(), 1300, sOpt) : [];
        const capS = two ? 150 : 180, nW = TXT.split(/\s+/).length;
        const lay = (regY1) => {
          const chMax = (H - 110) - (regY1 + 120) - (subL.length ? 70 + (subL.length - 1) * 44 + 10 : 0);
          const opts = TXT.includes('|') ? [TXT.split('|').map((r) => r.trim()).filter(Boolean)] : [];
          if (!opts.length) for (let k = (two && nW > 1) ? 2 : 1; k <= Math.min(5, nW); k++) opts.push(splitRows(g, TXT, k, tOpt));
          let best = null;
          for (const rows of opts) {
            let size = Math.min(capS, ...rows.map((r) => M.fit(g, r, 1220, tOpt, 30, 200)));
            size = Math.min(size, (chMax - 80) / (rows.length * 1.02));
            if (!best || size > best.size * 1.08) best = { rows, size };
          }
          return best;
        };
        // a long title on the opening card gets the lower Aten register (more room for the cartouche)
        let regY1 = two ? 360 : 470, LY = lay(regY1);
        if (!two && LY.size < 110) { regY1 = 380; LY = lay(regY1); }
        const { rows, size } = LY;
        // reveal clock: the opening card is already finished at frame 0 (however many rows); a short title cue is carved
        // faster so it reads for most of its screen time (as tuned when the cue is long enough: 1x)
        const revEnd = Math.max(0.8 + (rows.length - 1) * 0.35, subL.length ? 1.4 + (subL.length - 1) * 0.15 : 0);
        const LT = first ? lt + Math.max(1.6, revEnd + 0.05) : lt * Math.max(1, revEnd / Math.max(0.3, 0.38 * dur));
        // upper register: Aten (first) or the winged disc (second)
        g.save(); g.beginPath(); g.rect(0, 90, W, regY1 - 90); g.clip();
        if (!two) { g.fillStyle = C.ochre; g.fillRect(0, 90, W, regY1 - 90); g.drawImage(strip('aten0', UPH, (x) => ground(x, W, UPH, C.ochre, 33)), 0, 90, W, regY1 - 90);
          aten(g, 960, 170, 66, 25, 0.04 * Math.PI, 0.96 * Math.PI, 330, t, { ankh: true, lens: (a) => Math.min(1, (regY1 - 190) / Math.max(1, Math.sin(a) * 330)) }); }
        else { g.drawImage(WING, 960 - 650, 100); }
        g.restore();
        g.fillStyle = C.black; g.fillRect(0, regY1, W, 4); blocks(g, -20, regY1 + 4, W + 20, regY1 + 30, 48, 2);
        g.save(); g.globalAlpha = 0.8; g.fillStyle = C.field; g.fillRect(0, regY1 + 30, W, H - regY1 - 30); g.restore();
        // flanking columns written in
        const cy0 = regY1 + 60, cy1 = H - 120;
        drawColumn(g, 7 + (two ? 5 : 0), 118, 196, cy0, cy1, LT, 0.2); drawColumn(g, 9 + (two ? 5 : 0), 1724, 1802, cy0, cy1, LT, 0.3);
        const ch = rows.length * size * 1.02 + 80, cw = Math.max(...rows.map((r) => M.measure(g, r, { ...tOpt, size }))) + 200;
        let cy = (two ? 650 : 760) - ch / 2;
        const bot = (y) => y + ch + (subL.length ? 70 + (subL.length - 1) * 44 + 10 : 0);
        if (bot(cy) > H - 110) cy -= bot(cy) - (H - 110);
        cy = Math.max(cy, regY1 + 120);
        const cx0 = 960 - cw / 2;
        withWipe(g, 200, 1720, regY1 + 40, H - 100, out, () => {
          if (cue.kicker) textWipeLine(g, cue.kicker.toUpperCase(), 960, cy - 44, kOpt, clamp((LT - 0.15) / 0.3));
          g.fillStyle = C.rule; g.fillRect(260, cy - 24, W - 520, 2.2);
          cartouche(g, cx0, cy, cw, ch, M.ease.outQuint(clamp((LT - 0.1) / 0.45)));
          rows.forEach((r, i) => { const y = cy + 40 + size * 0.76 + i * size * 1.02; textWipeLine(g, r, 960 - 18, y, { ...tOpt, size, color: (two && rows.length > 1 && i === rows.length - 1) ? C.rubric : C.black }, clamp((LT - 0.4 - i * 0.35) / 0.4)); });
          if (subL.length) { const sy = cy + ch + 70; g.fillStyle = C.rule; g.fillRect(260, sy - 46, W - 520, 2.2); subL.forEach((l, j) => textWipeLine(g, l, 960, sy + j * 44, sOpt, clamp((LT - 1.0 - j * 0.15) / 0.4))); }
        });
      },

      lyric(g, cue, c) {
        const { t } = c;
        const sec = cue.section || NOSEC[Math.max(0, LYRICS.indexOf(cue)) % NOSEC.length], hero = !!cue.hero;
        const li = M.lineAt(cue, t + 0.32);
        const look = (LOOK[sec] || LOOK.verse)(li, cue);
        const o = { ...(look[2] || {}), t0: cue.t0 };
        PAINT_UP[look[0]](g, t, li, o);
        PAINT_LO[look[1]](g, t, li, o);
        g.drawImage(FRAME, 0, UP1, W, LO0 - UP1, 0, UP1, W, LO0 - UP1);
        // side columns: re-written per line
        const lt0 = (cue.lines[li] ? cue.lines[li].t0 : cue.t0) - 0.32;
        COLX.forEach(([a, b], j) => drawColumn(g, Math.round(cue.t0 * 10) + li * 7 + j * 3, a, b, TX0 + 40, TX1 - 40, t, lt0, 0.05));
        // the line(s): outgoing one is plastered over, incoming one drafted then painted word by word
        // a line leaves only after its last word has been sung; it lifts off while the next is drafted
        const EX = 0.14, lastE = (l) => l.words.length ? l.words[l.words.length - 1].e : l.t1;
        const exitAt = (k) => { const l = cue.lines[k], nx = cue.lines[k + 1];
          if (!nx) return lastE(l) > cue.t1 - EX - 0.05 ? cue.t1 + 1 : cue.t1 - EX;
          return Math.min(Math.max(lastE(l), nx.t0 - 0.32 - EX), Math.max(lastE(l), nx.words.length ? nx.words[0].s - 0.1 : nx.t0)); };
        for (let k = 0; k < cue.lines.length; k++) {
          const line = cue.lines[k];
          const start = k ? Math.max(line.t0 - 0.32, Math.min(exitAt(k - 1) + EX, line.words.length ? line.words[0].s - 0.06 : line.t0)) : line.t0 - 0.32;
          const end = exitAt(k);
          if (t < Math.min(start, line.words.length ? line.words[0].s - 0.06 : start) || t > end + EX) continue;
          const T = layLine(g, line.text + hero, line.words, 1440, TX1 - TX0 - 90, hero ? [176, 160, 146, 132, 120, 112, 100, 90, 80, 72, 66] : [150, 136, 124, 116, 110, 100, 90, 80, 72, 66]);
          const y0 = (TX0 + TX1) / 2 - T.h / 2 + T.s * 0.74;
          const q = clamp((t - end) / EX), showDraft = t >= start;
          withWipe(g, 236, 1688, TX0 + 26, TX1 - 26, q, () => {
            for (const w of T.L) {
              const isHero = HERO.test(bare(w.w));
              const p = clamp((t - (w.s - 0.06)) / 0.14);
              if (p <= 0 && !showDraft) continue;
              paintText(g, w.w, 960 + w.x, y0 + w.y, { size: T.s, family: D, weight: 800, tracking: 0.01, color: isHero ? C.rubric : C.black }, p);
            }
          });
        }
        void capOver;
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c;
        const out = M.map(lt, dur - 0.26, dur - 0.02);
        const idx = CUES.filter((q) => q.type === 'fact').indexOf(cue);
        const x0 = 420, x1 = 1500, y0 = 110, y1 = 984, rh = 170;
        // flanking: alternate hieroglyph columns and papyrus columns
        if (idx % 2 === 0) { [[150, 222], [232, 304], [314, 386], [1534, 1606], [1616, 1688], [1698, 1770]].forEach(([a, b], j) => drawColumn(g, 300 + idx * 13 + j, a, b, 130, 970, lt, 0.1 + j * 0.12, 0.06)); }
        else { papyrusColumn(g, 250, 140, 980, 70); papyrusColumn(g, 1670, 140, 980, 70); drawColumn(g, 400 + idx, 342, 408, 160, 960, lt, 0.1, 0.06); drawColumn(g, 410 + idx, 1512, 1578, 160, 960, lt, 0.2, 0.06); }
        stela(g, x0, y0, x1, y1, rh, M.ease.outQuint(clamp(lt / 0.35)), idx);
        g.save(); stelaPath(g, x0, y0, x1, y1, rh); g.clip();
        g.save(); g.translate(960, y0 + 22); g.scale(0.78, 0.78); g.drawImage(WING, -650, 0); g.restore();
        g.restore();
        withWipe(g, x0 + 20, x1 - 20, y0 + 260, y1 - 10, out, () => {
          const kOpt = { size: 34, family: N, weight: 700, tracking: 0.24, color: C.black };
          g.fillStyle = C.rule; g.fillRect(x0 + 60, 318, x1 - x0 - 120, 2.4);
          if (cue.kicker) textWipeLine(g, cue.kicker.toUpperCase(), 960, 372, kOpt, clamp((lt - 0.25) / 0.25));
          const bOpt = { size: 100, family: D, weight: 900, tracking: 0.0 };
          const lOpt = { size: 44, family: N, weight: 700, tracking: 0.06, color: C.black };
          const nOpt = { size: 30, family: N, weight: 600, tracking: 0.12, color: C.black };
          const lines = cue.label ? balance(g, cue.label.toUpperCase(), 1000, lOpt) : [];
          const notes = cue.note ? balance(g, cue.note.toUpperCase(), 1000, nOpt) : [];
          // the stela's foot: the bottom rule, or the top of a caption plate shown at the same time
          const foot = capOver(cue.t0, cue.t1) ? H - MG - 96 : y1 - 24;
          const rest = 60 + 50 + lines.length * 58 + (notes.length ? 20 + notes.length * 40 : 0);
          const bs = Math.max(80, Math.min(270, M.fit(g, cue.big, 900, bOpt, 80, 270), foot - 420 - rest));
          textWipeLine(g, cue.big, 960, 420 + bs * 0.78, { ...bOpt, size: bs, color: C.rubric }, M.ease.inOutSine(clamp((lt - 0.35) / 0.45)));
          let y = 420 + bs + 60;
          g.fillStyle = C.rule; g.fillRect(x0 + 60, y - 10, x1 - x0 - 120, 2.4);
          lines.forEach((l, i) => { textWipeLine(g, l, 960, y + 50 + i * 58, lOpt, clamp((lt - 0.8 - i * 0.18) / 0.3)); });
          y += 50 + lines.length * 58;
          if (notes.length) { g.fillStyle = C.rule; g.fillRect(x0 + 60, y - 14, x1 - x0 - 120, 2.4); notes.forEach((l, j) => textWipeLine(g, l, 960, y + 36 + j * 40, nOpt, clamp((lt - 1.3 - j * 0.15) / 0.3))); }
        });
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        const out = M.map(lt, dur - 0.18, dur);
        const X0 = 200, X1 = 1720, Y0 = 200, Y1 = capOver(cue.t0, cue.t1) ? H - MG - 100 : 984;   // keep clear of a caption plate
        g.save(); g.globalAlpha = 0.85; g.fillStyle = C.field; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0); g.restore();
        g.strokeStyle = C.line; g.lineWidth = 5; g.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
        blocks(g, X0, Y0 - 30, X1, Y0, 48, 0);
        if (cue.kicker) textWipeLine(g, cue.kicker.toUpperCase(), 960, 150, { size: 36, family: N, weight: 700, tracking: 0.24, color: C.black }, clamp(lt / 0.25));
        // grid of offering cells: 2x2 for four items (as tuned), 3 across for five or more, one row for up to three
        const n = cue.items.length, NC = n <= 3 ? Math.max(1, n) : n === 4 ? 2 : 3, NR = Math.ceil(n / NC);
        const cw = (X1 - X0) / NC, chh = (Y1 - Y0) / NR, heads = ['bread', 'jug', 'lotus', 'ankh', 'eye', 'reed', 'scarab', 'sun', 'djed'];
        const gs = Math.min(1.4, chh / 280);
        g.strokeStyle = C.line; g.lineWidth = 3; g.beginPath();
        for (let i = 1; i < NC; i++) { g.moveTo(X0 + cw * i, Y0); g.lineTo(X0 + cw * i, Y1); }
        for (let i = 1; i < NR; i++) { g.moveTo(X0, Y0 + chh * i); g.lineTo(X1, Y0 + chh * i); }
        g.stroke();
        withWipe(g, X0, X1, Y0 + 4, Y1 - 4, out, () => cue.items.forEach((it, k) => {
          const px = X0 + (k % NC) * cw, py = Y0 + Math.floor(k / NC) * chh, l2 = t - it.t + 0.06, hd = heads[k % heads.length];
          glyph(g, hd, px + 50 * gs, py + 76 * gs / 1.4, gs, 'rgba(176,48,38,.45)');
          glyph(g, hd, px + 50 * gs, py + 76 * gs / 1.4, gs, GL[hd].cols[0], clamp(l2 / 0.25));
          const bOpt = { size: 100, family: D, weight: 900 };
          const bs = Math.min(190, chh * 0.5, M.fit(g, it.big, cw - (NC > 2 ? 140 : 220), bOpt, NC > 2 ? 56 : 90, 190));
          textWipeLine(g, it.big, px + cw / 2 + (NC > 2 ? 20 : 30), py + chh / 2 + bs * 0.32, { ...bOpt, size: bs, color: C.rubric }, clamp(l2 / 0.22));
          if (it.label) {
            g.fillStyle = C.rule; g.fillRect(px + 60, py + chh - 96, cw - 120, 2.2);
            const lo = { ...LBL, size: Math.max(24, Math.min(LBL.size, M.fit(g, it.label.toUpperCase(), cw - 100, LBL, 24, LBL.size))) };
            textWipeLine(g, it.label.toUpperCase(), px + cw / 2, py + chh - 46, lo, clamp((l2 - 0.08) / 0.16));
          }
        }));
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const o = { size: 34, family: N, weight: 700, tracking: 0.08, color: C.black };
        const w = M.measure(g, cue.text.toUpperCase(), o), bw = w + 80, x = MG, y1 = H - MG, y0 = y1 - 76;
        const p = M.ease.outQuint(clamp(lt / 0.25)), out = M.map(lt, dur - 0.16, dur);
        withWipe(g, x, x + bw, y0 - 4, y1 + 4, out, () => {
          g.save(); g.beginPath(); g.rect(x, y0 - 4, bw * p, 86); g.clip();
          g.fillStyle = C.cream; g.fillRect(x, y0, bw, 76); g.fillStyle = C.rule; g.fillRect(x, y0, bw, 3); g.fillRect(x, y1 - 3, bw, 3);
          g.fillStyle = C.line; g.fillRect(x, y0, 4, 76); g.fillRect(x + bw - 4, y0, 4, 76);
          g.restore();
          paintText(g, cue.text.toUpperCase(), x + 40, y0 + 50, o, clamp((lt - 0.1) / 0.3));
        });
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        const x0 = 330, x1 = 1590, y0 = 104, y1 = 984, rh = 160;
        papyrusColumn(g, 190, 140, 980, 64); papyrusColumn(g, 1730, 140, 980, 64);
        // flanking glyph columns: re-written one glyph per beat (the scribe keeps working)
        const [bi] = beatAt(t);
        drawColumn(g, 500 + Math.floor(bi / 16), 252, 312, 170, 960, t, BEATS[Math.max(0, bi - (bi % 16))] || cue.t0, 0.25);
        drawColumn(g, 520 + Math.floor(bi / 16), 1608, 1668, 170, 960, t, (BEATS[Math.max(0, bi - (bi % 16))] || cue.t0) + 0.12, 0.25);
        stela(g, x0, y0, x1, y1, rh, M.ease.outQuint(clamp(lt / 0.4)), 9);
        g.save(); stelaPath(g, x0, y0, x1, y1, rh); g.clip(); g.save(); g.translate(960, y0 + 18); g.scale(0.74, 0.74); g.drawImage(WING, -650, 0); g.restore(); g.restore();
        const kOpt = { size: 30, family: N, weight: 700, tracking: 0.2, color: C.black };
        g.fillStyle = C.rule; g.fillRect(x0 + 50, 300, x1 - x0 - 100, 2.4);
        if (cue.kicker) textWipeLine(g, cue.kicker.toUpperCase(), 960, 346, kOpt, clamp((lt - 0.3) / 0.3));
        // text: the cue's own ('|' = row break), else the video's main title; a row too long for the stela is split in two
        const tOpt = { size: 100, family: D, weight: 900, tracking: 0.01 };
        const sub = cue.sub ? cue.sub.split(' · ').map((s) => s.trim()).filter(Boolean) : [];
        const sRows = Math.ceil(sub.length / 2);
        let lines = String(cue.text || MAIN).toUpperCase().split('|').map((s) => s.trim()).filter(Boolean);
        lines = lines.flatMap((l) => M.fit(g, l, 1080, tOpt, 10, 124) < 80 ? splitRows(g, l, 2, tOpt) : [l]);
        const room = 940 - 400 - 50 - (cue.date ? 122 : 0) - (sRows ? 52 + (sRows - 1) * 54 : 0);
        const ts = Math.max(56, Math.min(124, (room + 30) / (lines.length * 1.04 + 0.0), ...lines.map((l) => M.fit(g, l, 1080, tOpt, 56, 124))));
        // with no date and no sub lines the inscription sits in the middle of the stela's body, not at its top
        const TY = (cue.date || sub.length) ? 400 : 400 + Math.max(0, (940 - 400 - (lines.length * ts * 1.04 + 50)) / 2) - 40;
        lines.forEach((l, i) => textWipeLine(g, l, 960, TY + ts * 0.76 + i * ts * 1.04, { ...tOpt, size: ts, color: i === lines.length - 1 ? C.rubric : C.black }, clamp((lt - 0.5 - i * 0.4) / 0.45)));
        let y = TY + ts * 0.76 + (lines.length - 1) * ts * 1.04 + 50;
        if (cue.date) {
          const dOpt = { size: 52, family: D, weight: 900, tracking: 0.04, color: C.rubric };
          const dw = M.measure(g, cue.date, dOpt) + 120, ch = 92;
          cartouche(g, 960 - dw / 2 - 14, y, dw, ch, M.ease.outQuint(clamp((lt - 1.3) / 0.4)));
          textWipeLine(g, cue.date, 960 - 14, y + ch / 2 + 19, dOpt, clamp((lt - 1.6) / 0.4));
          y += ch + 30;
        }
        const sOpt = { size: 28, family: N, weight: 600, tracking: 0.06, color: C.black };
        g.fillStyle = C.rule; g.fillRect(x0 + 50, y, x1 - x0 - 100, 2.4);
        sub.forEach((s, i) => { const col = i % 2, row = (i / 2) | 0, lone = i === sub.length - 1 && col === 0, sx = lone ? 960 : 960 + (col ? 300 : -300), sy = y + 52 + row * 54;
          const so = { ...sOpt, size: Math.min(28, M.fit(g, s.toUpperCase(), lone ? 1100 : 640, sOpt, 20, 28)) };
          textWipeLine(g, s.toUpperCase(), sx, sy, so, clamp((lt - 2.0 - i * 0.2) / 0.3)); });
      },
    },
    post(g, c) {
      g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(SURF, 0, 0); g.restore();
      g.drawImage(OVER, 0, 0);
      M.grain(g, c.W, c.H, c.frame, 0.03);
    },
  };
})();
