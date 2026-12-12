/* STYLE: eraroman — "Pompeii Floor Mosaic" (opus tessellatum / vermiculatum, AD 79).
 * Ported from huashu-art-motion recipe 04_roman (MIT, (c) 2026 alchaincyf,
 * github.com/alchaincyf/huashu-art-motion). Re-implemented from the recipe text: stones are fixed
 * square tesserae with independently jittered half-sides and rotation, cut by grout
 * (mortar rgb(112,103,92)), bevel lit from the top-left (-0.6,-0.8), dome term, per-stone colour jitter
 * (+-5..8 %, +-7 grey, 9 % warm, 7 % cool). The vignette (girl, cat, Vesuvius) is NOT ported.
 *
 * Pipeline per frame:
 *  1. clean forms: the floor field is computed per stone (coarse 12 px grid, one palette index per
 *     stone); text panels and letters are drawn as clean paths into class layers on two finer grids
 *     (6 px "emblema" stones for panels and big type, 3 px vermiculatum stones for small type).
 *  2. medium pass: every grid cell becomes ONE stone of ONE class colour (no anti-aliasing, no
 *     gradients), coloured with its own fixed jitter, then the cached grout + bevel layer of that
 *     grid is laid over it. Stones never move; colour travels across them.
 * Composition rule: a Roman floor is axial and framed - a border band (running wave) around a
 * repeating geometric carpet, with one framed tabula ansata / emblema on the centre axis carrying
 * the words. Motion: stones are set one by one (seeded dither) on each word's timestamp, carpets
 * step one stone per beat, the wave runs round the border, cubes flip on downbeats, stones are
 * lifted (faster) on exit.
 */
(function () {
  const W = 1920, H = 1080, CX = 960;
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const AB = 'Archivo Black';
  // emphasis comes from the content (M.hero / M.key), never from a word list in the style
  const UP = (v) => String(v == null ? '' : v).toUpperCase();
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function mk(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }
  const ctx2 = (cv) => cv.getContext('2d', { willReadFrequently: true });

  // ---------------- stone palette (coarse floor) ----------------
  // 0 wall cream, 1 halo white, 2 light limestone, 3 grey, 4 basalt black, 5 brown, 6 Pompeian red,
  // 7 deep red, 8 gold, 9 ochre, 10 slate, 11 green, 12 terracotta, 13 ground ochre
  const PALH = ['#e4ddcd', '#f5f1e8', '#c9c1b2', '#908981', '#2c2829', '#63554d', '#a8322a', '#7c221d', '#d0a23c', '#9d8e6f', '#5d7288', '#6f9341', '#b4472e', '#cba344'];
  const PAL = PALH.map(hex);

  // ---------------- wear: low-frequency mottle of an old floor in raking daylight (cached) ----------------
  const WEAR = (() => {
    const cv = mk(W, H), g = cv.getContext('2d'), r = M.rng(99);
    for (let k = 0; k < 70; k++) {
      const x = r() * W, y = r() * H, rad = 80 + r() * 260, dark = r() < 0.6;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, dark ? 'rgba(70,50,30,0.06)' : 'rgba(255,248,230,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    const lg = g.createLinearGradient(0, 0, W, H); lg.addColorStop(0, 'rgba(255,246,225,0.05)'); lg.addColorStop(1, 'rgba(40,25,10,0.08)');
    g.fillStyle = lg; g.fillRect(0, 0, W, H); return cv;
  })();

  // ---------------- grout + bevel layer (cached at load, one per grid) ----------------
  function buildMortar(s, gMin, gMax, seed) {
    const cv = mk(W, H), g = ctx2(cv), img = g.createImageData(W, H), d = img.data, r = M.rng(seed);
    const cols = W / s, rows = H / s, bw = Math.max(1.2, s * 0.2);
    for (let cj = 0; cj < rows; cj++) for (let ci = 0; ci < cols; ci++) {
      const cx = ci * s + s / 2 + (r() - 0.5) * s * 0.06, cy = cj * s + s / 2 + (r() - 0.5) * s * 0.06;
      const th = (r() - 0.5) * 0.12, co = Math.cos(th), si = Math.sin(th);
      const hg = () => s / 2 - (gMin + r() * (gMax - gMin));
      const hu0 = hg(), hu1 = hg(), hv0 = hg(), hv1 = hg();
      for (let py = cj * s; py < cj * s + s; py++) for (let px = ci * s; px < ci * s + s; px++) {
        const dx = px + 0.5 - cx, dy = py + 0.5 - cy;
        const u = dx * co + dy * si, v = -dx * si + dy * co;
        const hu = u >= 0 ? hu1 : hu0, hv = v >= 0 ? hv1 : hv0;
        const eu = hu - Math.abs(u), ev = hv - Math.abs(v), e = Math.min(eu, ev);
        const k = (py * W + px) * 4, n = (r() - 0.5);
        if (e < 0.5) {
          const a = M.clamp(0.5 - e);
          const m = 8 * n * 2;
          d[k] = 124 + m; d[k + 1] = 114 + m; d[k + 2] = 102 + m; d[k + 3] = Math.round(255 * Math.max(a, e < 0 ? 1 : a));
          continue;
        }
        let nx, ny;
        if (eu < ev) { const sg = u >= 0 ? 1 : -1; nx = sg * co; ny = sg * si; } else { const sg = v >= 0 ? 1 : -1; nx = -sg * si; ny = sg * co; }
        const dot = -0.6 * nx - 0.8 * ny;
        const D = Math.max(Math.abs(u) / hu, Math.abs(v) / hv);
        let sh = (e < bw ? (1 - e / bw) * dot * 0.2 : 0) - 0.06 * D * D + n * 0.06;
        if (sh > 0) { d[k] = 255; d[k + 1] = 250; d[k + 2] = 238; d[k + 3] = Math.round(255 * Math.min(0.4, sh)); }
        else { d[k] = 20; d[k + 1] = 14; d[k + 2] = 10; d[k + 3] = Math.round(255 * Math.min(0.45, -sh)); }
      }
    }
    g.putImageData(img, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.drawImage(WEAR, 0, 0);   // wear baked into the grout layer
    return cv;
  }

  // per-stone colour jitter, fixed for the life of the floor (the stone keeps its character)
  function jitter(n, jit, seed, darkFrac) {
    const r = M.rng(seed), mul = new Float32Array(n), add = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      mul[i] = 1 + (r() - 0.5) * 2 * jit - (r() < darkFrac ? 0.12 : 0);
      const gr = (r() - 0.5) * 14, q = r();
      let a = [gr, gr, gr];
      if (q < 0.09) a = [gr + 12, gr + 4, gr - 8]; else if (q < 0.16) a = [gr - 6, gr, gr + 9];
      add[i * 3] = a[0]; add[i * 3 + 1] = a[1]; add[i * 3 + 2] = a[2];
    }
    return { mul, add };
  }

  // ---------------- fine grids: class layers -> one stone per cell ----------------
  const NLEV = 12;
  function Grid(s, classes, seed, gMin, gMax, jit) {
    const G = { s, cols: W / s, rows: H / s, classes, lay: {}, scr: {}, used: new Set() };
    const n = G.cols * G.rows;
    classes.forEach((c) => { G.lay[c.name] = ctx2(mk(G.cols, G.rows)); G.scr[c.name] = ctx2(mk(G.cols, G.rows)); c.rgb = hex(c.col); });
    G.out = ctx2(mk(G.cols, G.rows)); G.img = G.out.createImageData(G.cols, G.rows);
    G.mortar = buildMortar(s, gMin, gMax, seed);
    G.jit = jitter(n, jit, seed + 1, 0);
    G.tmp = mk(W, H).getContext('2d');
    // stone-setting order: seeded threshold per cell, NLEV cached removal masks
    const r = M.rng(seed + 2), thr = new Float32Array(n);
    for (let i = 0; i < n; i++) thr[i] = r();
    G.masks = [];
    for (let k = 0; k < NLEV; k++) {
      const cv = mk(G.cols, G.rows), g = ctx2(cv), im = g.createImageData(G.cols, G.rows), lv = (k + 0.5) / NLEV;
      for (let i = 0; i < n; i++) if (thr[i] > lv) im.data[i * 4 + 3] = 255;
      g.putImageData(im, 0, 0); G.masks.push(cv);
    }
    G.K = (name) => {
      const cx = G.lay[name];
      if (!G.used.has(name)) { G.used.add(name); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, G.cols, G.rows); }
      cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
      cx.setTransform(1 / s, 0, 0, 1 / s, 0, 0); return cx;
    };
    G.K.s = s;
    G.m0 = ctx2(mk(G.cols, G.rows)); G.m1 = ctx2(mk(G.cols, G.rows)); G.m2 = ctx2(mk(G.cols, G.rows));
    return G;
  }
  // draw fn(K) and keep only the stones already set at progress p (seeded random order)
  function laid(G, p, fn) {
    // small inscriptions are set (and lifted) three times faster, so a partial label never reads on a phone
    if (G === SMALL) p = Math.min(1, p * 3);
    if (!(p > 0.001)) return;
    if (p >= 0.999) { fn(G.K); return; }
    const used = new Set();
    const KS = (name) => {
      const cx = G.scr[name];
      if (!used.has(name)) { used.add(name); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, G.cols, G.rows); }
      cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
      cx.setTransform(1 / G.s, 0, 0, 1 / G.s, 0, 0); return cx;
    };
    KS.s = G.s;
    fn(KS);
    const m = G.masks[Math.min(NLEV - 1, Math.floor(p * NLEV))];
    for (const name of used) {
      const cx = G.scr[name]; cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.globalCompositeOperation = 'destination-out'; cx.drawImage(m, 0, 0); cx.globalCompositeOperation = 'source-over';
      const L = G.K(name); L.setTransform(1, 0, 0, 1, 0, 0); L.drawImage(cx.canvas, 0, 0);
    }
  }
  function resolve(G, g) {
    if (!G.used.size) return;
    const n = G.cols * G.rows, cls = G.classes.filter((c) => G.used.has(c.name)).reverse();
    const data = cls.map((c) => G.lay[c.name].getImageData(0, 0, G.cols, G.rows).data);
    const o = G.img.data, mul = G.jit.mul, add = G.jit.add;
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let i = 0; i < n; i++) {
      let k = -1;
      for (let c = 0; c < data.length; c++) if (data[c][i * 4 + 3] >= 128) { k = c; break; }
      const q = i * 4;
      if (k < 0) { o[q + 3] = 0; continue; }
      const rgb = cls[k].rgb, m = mul[i] * (cls[k].jm || 1);
      o[q] = rgb[0] * m + add[i * 3]; o[q + 1] = rgb[1] * m + add[i * 3 + 1]; o[q + 2] = rgb[2] * m + add[i * 3 + 2]; o[q + 3] = 255;
      const x = i % G.cols, y = (i / G.cols) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    G.used.clear();
    if (x1 < 0) return;
    G.out.putImageData(G.img, 0, 0);
    const s = G.s, bx = x0, by = y0, bw = x1 - x0 + 1, bh = y1 - y0 + 1, t = G.tmp;
    t.globalCompositeOperation = 'source-over'; t.imageSmoothingEnabled = false;
    t.clearRect(bx * s, by * s, bw * s, bh * s);
    t.drawImage(G.out.canvas, bx, by, bw, bh, bx * s, by * s, bw * s, bh * s);
    t.globalCompositeOperation = 'source-atop';
    t.drawImage(G.mortar, bx * s, by * s, bw * s, bh * s, bx * s, by * s, bw * s, bh * s);
    t.globalCompositeOperation = 'source-over';
    g.drawImage(t.canvas, bx * s, by * s, bw * s, bh * s, bx * s, by * s, bw * s, bh * s);
  }

  // emblema grid (6 px stones): tabula frames, big letters. Order = priority (later wins).
  const FINE = Grid(6, [
    { name: 'dk1', col: '#2c2829' }, { name: 'key', col: '#2a2526' }, { name: 'gold', col: '#d0a23c' }, { name: 'red', col: '#a8322a' },
    { name: 'dk2', col: '#46322a' }, { name: 'panel', col: '#f0ebdf' }, { name: 'night', col: '#2a2624' }, { name: 'haloG', col: '#f8f4ec' }, { name: 'ghost', col: '#c4b08f' }, { name: 'ghostN', col: '#5e554d' },
    { name: 'halo', col: '#f8f4ec' }, { name: 'ink', col: '#24201d' }, { name: 'accent', col: '#a3291f' }, { name: 'goldT', col: '#d6a63e' },
  ], 41, 0.35, 0.7, 0.05);
  // vermiculatum grid (3 px stones, half the emblema size): small type
  const SMALL = Grid(3, [{ name: 'halo', col: '#f8f4ec' }, { name: 'ink', col: '#24201d' }, { name: 'accent', col: '#a3291f' }], 77, 0.2, 0.42, 0.04);
  const SS = SMALL.s;

  // ---------------- coarse floor (12 px stones) ----------------
  const S = 12, COLS = W / S, ROWS = H / S, NC = COLS * ROWS;
  const CMORT = buildMortar(S, 0.45, 1.0, 13);
  const CJ = jitter(NC, 0.08, 14, 0.07);
  const CTHR = (() => { const r = M.rng(15), a = new Float32Array(NC); for (let i = 0; i < NC; i++) a[i] = r(); return a; })();
  const CIDX = new Uint8Array(NC);
  const COUT = ctx2(mk(COLS, ROWS)), CIMG = COUT.createImageData(COLS, ROWS);
  const mir = (i, n) => (i < n / 2 ? n / 2 - 1 - i : i - n / 2);   // mirrored distance from the axis

  // tile authored as clean paths, sampled once to one palette index per stone
  function tile(wc, hc, draw) {
    const R = 10, cv = mk(wc * R, hc * R), g = ctx2(cv);
    g.scale(R, R); draw(g); const d = g.getImageData(0, 0, wc * R, hc * R).data, a = new Uint8Array(wc * hc);
    for (let j = 0; j < hc; j++) for (let i = 0; i < wc; i++) {
      const q = ((j * R + R / 2) * wc * R + i * R + R / 2) * 4; let best = 0, bd = 1e9;
      for (let p = 0; p < PAL.length; p++) { const e = (d[q] - PAL[p][0]) ** 2 + (d[q + 1] - PAL[p][1]) ** 2 + (d[q + 2] - PAL[p][2]) ** 2; if (e < bd) { bd = e; best = p; } }
      a[j * wc + i] = best;
    }
    return { w: wc, h: hc, a };
  }
  // running-wave (Vitruvian scroll) band, period 14 stones, 6 rows (row 0 = outer edge)
  const WAVE = tile(14, 6, (g) => {
    g.fillStyle = PALH[1]; g.fillRect(0, 0, 14, 6); g.fillStyle = PALH[4];
    for (let k = -1; k <= 1; k++) {
      const x = k * 14;
      g.beginPath(); g.moveTo(x, 6); g.lineTo(x, 4.6);
      g.bezierCurveTo(x + 3.5, 4.6, x + 5, 0.6, x + 9, 0.6);
      g.bezierCurveTo(x + 12.4, 0.6, x + 12.6, 4.0, x + 10.2, 4.0);
      g.bezierCurveTo(x + 8.6, 4.0, x + 8.4, 2.4, x + 9.8, 2.3);
      g.bezierCurveTo(x + 8.0, 1.8, x + 7.0, 4.0, x + 9.4, 4.9);
      g.bezierCurveTo(x + 11.5, 5.4, x + 13, 4.6, x + 14, 4.6);
      g.lineTo(x + 14, 6); g.closePath(); g.fill();
    }
  });
  // tumbling blocks (3 faces: 0 top, 1 left, 2 right)
  const CUBE = (() => {
    const w = 10, a = 6, h = 18, cv = mk(w * 10, h * 10), g = ctx2(cv); g.scale(10, 10);
    const cs = [];
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) { cs.push([w / 2 + ox * w, a + oy * h]); cs.push([ox * w, 2.5 * a + oy * h]); }
    const poly = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
    for (const [x, y] of cs) {
      const T = [x, y - a], UR = [x + w / 2, y - a / 2], LR = [x + w / 2, y + a / 2], B = [x, y + a], LL = [x - w / 2, y + a / 2], UL = [x - w / 2, y - a / 2], C = [x, y];
      poly([T, UR, C, UL], '#ff0000'); poly([UL, C, B, LL], '#00ff00'); poly([C, UR, LR, B], '#0000ff');
    }
    const d = g.getImageData(0, 0, w * 10, h * 10).data, out = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = ((j * 10 + 5) * w * 10 + i * 10 + 5) * 4; out[j * w + i] = d[q] > 128 ? 0 : d[q + 1] > 128 ? 1 : 2; }
    return { w, h, a: out };
  })();
  // black rinceau scroll on white (after the black-and-white floors of Roman Africa and Ostia), 32 x 15 stones
  const SCROLL = tile(32, 15, (g) => {
    g.fillStyle = PALH[1]; g.fillRect(0, 0, 32, 15);
    g.strokeStyle = PALH[4]; g.fillStyle = PALH[4]; g.lineCap = 'round'; g.lineWidth = 1.05;
    for (let k = -1; k <= 1; k++) {
      const x = k * 32;
      g.beginPath(); for (let u = 0; u <= 32; u += 0.5) { const y = 7.5 + 3.2 * Math.sin((u / 32) * Math.PI * 2); u ? g.lineTo(x + u, y) : g.moveTo(x + u, y); } g.stroke();
      [[8, 4.3, 1], [24, 10.7, -1]].forEach(([u, y, sg]) => {
        g.beginPath(); g.moveTo(x + u, y);
        for (let q = 0; q <= 1.75; q += 0.05) { const rr = 3.4 * (1 - q * 0.45), an = sg * (Math.PI / 2 + q * Math.PI * 2); g.lineTo(x + u + 3 + rr * Math.cos(an) * -1, y + sg * 0 + rr * Math.sin(an) * -1 + sg * 3.4); }
        g.stroke();
        g.beginPath(); g.ellipse(x + u - 3.2, y - sg * 2.4, 1.3, 2.1, sg * 0.6, 0, Math.PI * 2); g.fill();
      });
    }
  });

  // floor carpets: f(i, j, ctx) -> palette index; sx, sy are mirrored stone distances from the axes
  // beat / downbeat index, computed once per frame in floor() (not once per stone)
  let _bi = 0, _di = 0;
  const BI = () => _bi, DI = () => _di;
  const MODES = {
    dots(i, j, t, v) {   // Pompeii white floor with scattered black crosslets; a red ring travels out on beats
      const sx = mir(i, COLS), sy = mir(j, ROWS), mx = sx % 6, my = sy % 6;
      const cross = (mx === 2 && my >= 1 && my <= 3) || (my === 2 && mx >= 1 && mx <= 3);
      if (!cross) return 0;
      const ring = Math.floor(Math.max(sx, sy * 1.6) / 6);
      return ring % 9 === BI(t) % 9 ? 6 : (ring + v) % 9 === 4 ? 9 : 4;
    },
    squares(i, j, t, v) {  // black lattice with rosette inserts, colour steps square to square
      const sx = mir(i, COLS), sy = mir(j, ROWS), mx = (sx + 5) % 10, my = (sy + 5) % 10;
      if (mx === 0 || my === 0) return 4;
      if ((mx === 5 && my >= 4 && my <= 6) || (my === 5 && mx >= 4 && mx <= 6)) {
        const q = Math.floor((sx + 5) / 10) + Math.floor((sy + 5) / 10);
        return (q + BI(t)) % 3 === 0 ? 8 : 6;
      }
      if ((mx === 2 || mx === 8) && (my === 2 || my === 8)) return 3;
      return 0;
    },
    checker(i, j, t, v) {  // black and white compartments; they invert on each downbeat, stone by stone
      const sx = mir(i, COLS), sy = mir(j, ROWS);
      const b = (Math.floor(sx / 3) + Math.floor(sy / 3)) % 2;
      const dI = DI(t), dt = t - (M.A.downbeats[dI] || 0);
      let inv = dI % 2; if (dt < 0.22 && CTHR[j * COLS + i] > dt / 0.22) inv = 1 - inv;
      const ring = (sx % 12 === 0 || sy % 12 === 0);
      if (ring) return 6;
      return (b ^ inv) ? 4 : 1;
    },
    scales(i, j, t, v) {   // imbricated scales; colour rows climb one row per beat
      const sh = BI(t), jj = j + sh * 2, r = Math.floor(jj / 4), lx = (i + (r % 2) * 3) % 6, ly = jj % 4;
      const dd = Math.hypot(lx - 2.5, ly + 0.2);
      if (dd > 3.3) return 4; if (dd > 2.55) return 5;
      return [9, 0, 13, 0, 12, 1][((r % 6) + 6) % 6];
    },
    cubes(i, j, t, v) {    // tumbling blocks; colours rotate between faces on downbeats (the cube flips)
      const dI = DI(t), shift = Math.floor(j / CUBE.h);
      const f = CUBE.a[(j % CUBE.h) * CUBE.w + (i % CUBE.w)];
      const sch = v % 2 ? [1, 3, 4] : [8, 6, 4];
      return sch[(f + dI + shift * 0) % 3];
    },
    rings(i, j, t, v) {    // concentric rings expanding one band per beat (the call goes out)
      const r = Math.hypot(mir(i, COLS) + 0.5, (mir(j, ROWS) + 0.5) * 1.15);
      const k = Math.floor(r / 3) - BI(t);
      return [4, 1, 6, 1, 8, 1][((k % 6) + 6) % 6];
    },
    scroll(i, j, t, v) {   // black vine scroll; the vine travels one stone per beat
      const sy = mir(j, ROWS), u = (i + BI(t) * (j < ROWS / 2 ? 1 : -1)) % SCROLL.w;
      return SCROLL.a[(sy % SCROLL.h) * SCROLL.w + ((u + SCROLL.w) % SCROLL.w)];
    },
    lozenge(i, j, t, v) {  // Pompeian red field, gold lozenge net, white stone in each lozenge; light runs on beats
      const sx = mir(i, COLS), sy = mir(j, ROWS), a = (sx + sy) % 8, b = Math.abs(sx - sy) % 8;
      if (a === 0 || b === 0) { const d = Math.floor((sx + sy) / 8); return d % 6 === BI(t) % 6 ? 1 : 8; }
      if (a === 4 && b === 4) return 1;
      return (Math.floor((sx + sy) / 8) + Math.floor(Math.abs(sx - sy) / 8)) % 2 ? 6 : 7;
    },
  };
  // carpet schedule: one entry per main cue / lyric line, each new carpet re-laid stone by stone
  const SCHED = [];
  MAIN.forEach((cue) => {
    if (cue.type === 'lyric') {
      const sec = cue.section || 'verse';
      (cue.lines || []).forEach((l, k) => {
        const t = Math.max(cue.t0, (l.words && l.words.length ? l.words[0].s : l.t0) - 0.6);   // re-laid before the line, never under its first word
        let m = 'dots';
        if (sec === 'verse' || !/^(pre|chorus|call|bridge|outro)$/.test(sec)) m = ['dots', 'squares', 'scroll'][k % 3];
        else if (sec === 'pre') m = 'scales';
        else if (sec === 'chorus') m = 'cubes';
        else if (sec === 'call') m = 'rings';
        else if (sec === 'bridge') m = k % 2 ? 'rings' : 'scroll';
        else if (sec === 'outro') m = 'cubes';
        SCHED.push({ t, m, v: k + (sec === 'outro' ? 1 : 0) });
      });
    } else if (cue.type === 'title') SCHED.push({ t: cue.t0, m: 'lozenge', v: 0 });
    else if (cue.type === 'fact' || cue.type === 'facts') SCHED.push({ t: cue.t0, m: 'checker', v: 0 });
    else if (cue.type === 'cta') SCHED.push({ t: cue.t0, m: 'lozenge', v: 1 });
  });
  SCHED.sort((a, b) => a.t - b.t);

  function floor(t) {
    _bi = Math.max(0, M.beatIndex(t)); _di = Math.max(0, M.lastOf(M.A.downbeats, t));
    let k = 0; for (let i = 0; i < SCHED.length; i++) if (SCHED[i].t <= t) k = i;
    const cur = SCHED[k], prev = SCHED[Math.max(0, k - 1)];
    const prog = k === 0 ? 1 : M.clamp((t - cur.t) / 0.32);
    const fc = MODES[cur.m], fp = MODES[prev.m];
    const chorus = cur.m === 'cubes';
    // the wave runs clockwise one stone per beat (two in the chorus) plus a lurch of 4 on downbeats
    const phase = BI(t) * (chorus ? 2 : 1) + DI(t) * 4;
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const n = j * COLS + i, d = Math.min(i, j, COLS - 1 - i, ROWS - 1 - j);
      let ix;
      if (d <= 10) {
        const ci = Math.min(i, COLS - 1 - i), cj = Math.min(j, ROWS - 1 - j);
        if (ci <= 10 && cj <= 10) {        // corner squares: stepped red/black rosette
          const a = Math.max(Math.abs(ci - 5.5), Math.abs(cj - 5.5));
          ix = a >= 4.5 ? 4 : a < 1.5 ? 6 : Math.floor(a) % 2 ? 1 : 4;
          if (d === 0) ix = 0;
        } else if (d === 0) ix = 0;
        else if (d === 1 || d === 8 || d === 10) ix = 4;
        else if (d === 9) ix = 6;
        else {
          let u;
          if (j === d) u = i; else if (COLS - 1 - i === d) u = COLS + j; else if (ROWS - 1 - j === d) u = COLS + ROWS + (COLS - 1 - i); else u = 2 * COLS + ROWS + (ROWS - 1 - j);
          const uu = (((u - phase) % WAVE.w) + WAVE.w) % WAVE.w;
          ix = WAVE.a[(d - 2) * WAVE.w + uu];
        }
      } else ix = (prog >= 1 || CTHR[n] < prog) ? fc(i, j, t, cur.v) : fp(i, j, t, prev.v);
      CIDX[n] = ix;
    }
  }

  // andamento: coarse field stones that follow the free-standing letters' contour (two rows), so the
  // carpet bends around the figure instead of ending in a straight grid cut
  const CN0 = ctx2(mk(COLS, ROWS)), CN1 = ctx2(mk(COLS, ROWS)), CN2 = ctx2(mk(COLS, ROWS)), CNT = ctx2(mk(COLS, ROWS));
  function contourRows() {
    if (!FINE.used.has('key')) return;
    CN0.setTransform(1, 0, 0, 1, 0, 0); CN0.clearRect(0, 0, COLS, ROWS); CN0.imageSmoothingEnabled = true;
    CN0.drawImage(FINE.lay.key.canvas, 0, 0, COLS, ROWS);
    const dil = (dst, r) => {
      CNT.clearRect(0, 0, COLS, ROWS); for (let d = -r; d <= r; d++) CNT.drawImage(CN0.canvas, d, 0);
      dst.clearRect(0, 0, COLS, ROWS); for (let d = -r; d <= r; d++) dst.drawImage(CNT.canvas, 0, d);
    };
    dil(CN1, 1);
    const a0 = CN0.getImageData(0, 0, COLS, ROWS).data, a1 = CN1.getImageData(0, 0, COLS, ROWS).data;
    for (let n = 0; n < NC; n++) {
      const q = n * 4 + 3, i = n % COLS, j = (n / COLS) | 0;
      if (Math.min(i, j, COLS - 1 - i, ROWS - 1 - j) <= 10) continue;   // never into the border band
      if (a0[q] > 24) CIDX[n] = 0;
    }
  }

  // ---------------- per-frame state (rebuilt every frame in bg; nothing carried over) ----------------
  let HALOS = [];
  const MC = mk(8, 8).getContext('2d');
  const fontOf = (size) => `400 ${size}px "${AB}"`;
  const meas = (str, size) => { MC.font = fontOf(size); return MC.measureText(str).width; };
  // small vermiculatum type: glyphs set one by one on the 3 px stone grid, every letter's ink starting on a
  // stone edge, a fixed 2-stone joint between letters and a 5-stone word space (no sub-stone kerning gaps)
  const GLC = new Map();
  function glyphs(str, size, s) {
    const key = str + '|' + size + '|' + s; if (GLC.has(key)) return GLC.get(key);
    MC.font = fontOf(size);
    const gap = s, wsp = Math.max(5, Math.round((size * 0.5) / s)) * s;
    let x = 0, prev = false; const out = [];
    for (const ch of str) {
      if (ch === ' ') { if (prev) { x += wsp; prev = false; } continue; }
      const m = MC.measureText(ch), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight;
      if (prev) x += gap;
      out.push({ ch, x: x + l });
      x += Math.max(s, Math.round((l + r) / s) * s); prev = true;
    }
    const res = { g: out, w: x }; GLC.set(key, res); return res;
  }
  const measS = (str, size) => glyphs(str, size, SS).w;
  function wrapS(str, maxW, size) {
    const out = []; let cur = '';
    for (const w of str.split(/\s+/).filter(Boolean)) { const t = cur ? cur + ' ' + w : w; if (cur && measS(t, size) > maxW) { out.push(cur); cur = w; } else cur = t; }
    if (cur) out.push(cur); return out;
  }
  const fitS = (str, size, maxW) => { let z = size; while (z > 30 && measS(str, z) > maxW) z -= 2; return z; };
  // square (Chebyshev) dilation of a stone-resolution mask: rows of stones that step around each letter
  function dilate(G, src, dst, r) {
    const t = G.m2; t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, G.cols, G.rows);
    for (let d = -r; d <= r; d++) t.drawImage(src.canvas, d, 0);
    dst.setTransform(1, 0, 0, 1, 0, 0); dst.globalCompositeOperation = 'source-over';
    for (let d = -r; d <= r; d++) dst.drawImage(t.canvas, 0, d);
  }
  function txt(K, str, x, y, size, o = {}) {
    if (K.s === SS) {   // per-glyph small type
      if (o.maxW) size = fitS(str, size, o.maxW);
      const L = glyphs(str, size, SS), x0 = Math.round((o.align === 'left' ? x : x - L.w / 2) / SS) * SS;
      const draw = (c, stroke) => { c.font = fontOf(size); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; for (const q of L.g) stroke ? c.strokeText(q.ch, x0 + q.x, y) : c.fillText(q.ch, x0 + q.x, y); };
      if (o.halo !== false) { const h = K(o.haloClass || 'halo'); h.lineJoin = 'miter'; h.lineWidth = Math.max(8, size * 0.2); h.strokeStyle = '#fff'; draw(h, true); }
      const f = K(o.cls || 'ink'); f.fillStyle = '#000'; draw(f, false);
      return L.w;
    }
    const w = meas(str, size), ax = o.align === 'left' ? 0 : -w / 2;
    if (o.ring) {   // free-standing letters (opus vermiculatum figure on the floor): square-stepped contour rows
      const G = o.ring, m = G.m0, s = G.s, tr = FTR * size, wt = M.measure(MC, str, { size, family: AB, weight: 400, tracking: FTR }) - tr;
      m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, G.cols, G.rows);
      m.setTransform(1 / s, 0, 0, 1 / s, 0, 0); m.font = fontOf(size); m.textBaseline = 'alphabetic'; m.textAlign = 'left';
      m.letterSpacing = tr + 'px'; m.fillStyle = '#000'; m.fillText(str, x - wt / 2, y); m.letterSpacing = '0px';
      // threshold the letter mask so the dilation steps by whole stones
      m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over';
      for (let k = 0; k < 3; k++) m.drawImage(m.canvas, 0, 0);
      if (o.ghost) {   // sinopia guide on the floor: a pale halo field and pale letters, no keyline yet
        dilate(G, m, K('haloG'), 2);
        const f = K('ghost'); f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.drawImage(m.canvas, 0, 0);
        return w;
      }
      dilate(G, m, K('key'), 3);
      dilate(G, m, K('halo'), 2);
      const f = K(o.cls || 'ink'); f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.drawImage(m.canvas, 0, 0);
      return w;
    }
    if (o.halo !== false) {
      const h = K(o.haloClass || 'halo'); h.font = fontOf(size); h.textBaseline = 'alphabetic'; h.textAlign = 'left';
      h.lineJoin = 'round'; h.lineWidth = Math.max(8, size * 0.2); h.strokeStyle = '#fff'; h.strokeText(str, x + ax, y);
    }
    const f = K(o.cls || 'ink'); f.font = fontOf(size); f.textBaseline = 'alphabetic'; f.textAlign = 'left'; f.fillStyle = '#000'; f.fillText(str, x + ax, y);
    return w;
  }
  const FTR = 0.16;   // free-standing letters are spaced so each gets its own contour rows
  const snap = (v, s = 12) => Math.round(v / s) * s;
  // tabula ansata: dark / red / dark rows of 6 px stones, cream field, dovetail ears with a gold peg
  function tabula(K, x0, y0, x1, y1, o = {}) {
    const rect = (name, ins) => { const c = K(name); c.fillStyle = '#000'; c.fillRect(x0 + ins, y0 + ins, x1 - x0 - 2 * ins, y1 - y0 - 2 * ins); };
    if (o.ears !== false) {
      const cy = (y0 + y1) / 2, hh = Math.min(150, (y1 - y0) * 0.36), ew = 72;
      [[x0, -1], [x1, 1]].forEach(([x, sg]) => {
        const d = K('dk1'); d.fillStyle = '#000'; d.beginPath(); d.moveTo(x - sg * 6, cy); d.lineTo(x + sg * ew, cy - hh); d.lineTo(x + sg * ew, cy + hh); d.closePath(); d.fill();
        const r = K('red'); r.fillStyle = '#000'; r.beginPath(); r.moveTo(x + sg * 14, cy); r.lineTo(x + sg * (ew - 12), cy - hh + 26); r.lineTo(x + sg * (ew - 12), cy + hh - 26); r.closePath(); r.fill();
        const gd = K('gold'); gd.fillStyle = '#000'; gd.beginPath(); gd.arc(x + sg * (ew - 30), cy, 13, 0, Math.PI * 2); gd.fill();
      });
    }
    rect('dk1', 0); rect('red', 12); rect('dk2', 24); rect('panel', 30);
    if (o.dark) rect('night', 36);   // inverted panel (black-and-white floors set dark fields too)
  }
  function addHalo(x0, y0, x1, y1, ears) { HALOS.push([x0 - (ears ? 84 : 12), y0 - 12, x1 + (ears ? 84 : 12), y1 + 12]); }
  function captionAt(t0, t1) { return CAPS.some((c) => c.t0 < t1 && c.t1 > t0); }
  const lin = (t, a, b) => M.clamp((t - a) / (b - a));

  // ---------------- lyric ----------------
  // One tabula per lyric cue: it is laid once (0.26 s) before the first word and lifted at the cue end (0.16 s).
  // Inside it the lines swap: the old line's letters are lifted in LOUT, the new line appears at once as a pale
  // sinopia guide, and each word is set stone by stone in LIN, finishing ~20 ms before its onset. Exactly one line
  // state occupies the slab at any time (no overlap of old and new letters).
  const LCACHE = new Map(), LT = new Map();
  const XIN = 0.26, XOUT = 0.16, LIN = 0.07, LOUT = 0.05;
  const isFree = (cue) => cue.section === 'chorus' || cue.section === 'outro';
  const fw = (l) => (l.words && l.words.length ? l.words[0].s : l.t0);
  const lw = (l) => (l.words && l.words.length ? l.words[l.words.length - 1].s : l.t0);
  function lineTimes(cue) {
    if (LT.has(cue)) return LT.get(cue);
    const ls = slots(cue), out = [];
    const lead = cue === MAIN[0] && cue.t0 < 2.5;   // the film opens on this cue: frame 0 already shows its slab
    const pA = lead ? 0 : ls.length ? Math.max(cue.t0, fw(ls[0]) - 0.1 - XIN - 0.04) : cue.t0;
    // a cue that starts right on its first word gets its slab ready-laid (no empty or half-built frame)
    const xin = lead ? 0 : M.clamp(fw(ls[0] || { t0: cue.t0 }) - 0.14 - pA, 0, XIN);
    const pE = Math.max(pA + 0.5, cue.t1 - XOUT);
    ls.forEach((l, i) => {
      const n = ls[i + 1], S = i === 0 ? pA : out[i - 1].E + LOUT;
      let E = pE;
      if (n) E = Math.min(pE, Math.max(lw(l) + 0.22, fw(n) - 0.13 - LOUT - 0.03, S + 0.3));
      out.push({ S, E, last: !n });
    });
    const res = { pA, pE, xin, L: out }; LT.set(cue, res); return res;
  }
  function wordsOf(l) {
    if (l.words && l.words.length) return l.words.map((w) => ({ ...w, w: UP(w.w) }));
    return String(l.text || '').split(/\s+/).filter(Boolean).map((w) => ({ w: UP(w), s: l.t0, e: l.t1 }));
  }
  // a long sung line is split into pages of at most three rows (at the 112 px floor); each page is a slot
  const SLOTS = new Map();
  function slots(cue) {
    if (SLOTS.has(cue)) return SLOTS.get(cue);
    const out = [], free = isFree(cue);
    for (const l of cue.lines || []) {
      let ws = wordsOf(l);
      if (!ws.length) continue;
      for (let guard = 0; ws.length && guard < 50; guard++) {
        const lay = M.layoutWords(MC, ws, { size: 112, family: AB, weight: 400, maxW: 1400, lineH: 1.12, align: 'center', spaceMul: 1.7, tracking: free ? FTR : 0 });
        let n = lay.filter((w) => w.row < 3).length; n = Math.max(1, n);
        const part = ws.slice(0, n); ws = ws.slice(n);
        out.push({ text: part.map((w) => w.w).join(' '), t0: part[0].s, t1: ws.length ? ws[0].s : l.t1, words: part });
      }
    }
    SLOTS.set(cue, out); return out;
  }
  const CUEIDX = new Map(); MAIN.forEach((c, i) => CUEIDX.set(c, i));
  function lineLayout(cue, li) {
    const key = cue.t0 + ':' + li; if (LCACHE.has(key)) return LCACHE.get(key);
    const sec = cue.section || 'verse', line = slots(cue)[li], free = isFree(cue);
    let size = { chorus: 150, outro: 150, call: 160, pre: 132, bridge: 126, verse: 126 }[sec] || 126;
    const words = line.words;
    let lay;
    for (;;) {
      lay = M.layoutWords(MC, words, { size, family: AB, weight: 400, maxW: 1400, lineH: 1.12, align: 'center', spaceMul: 1.7, tracking: free ? FTR : 0 });
      let mw = 0; lay.forEach((w) => { mw = Math.max(mw, Math.abs(w.x), Math.abs(w.x + w.width)); });
      if ((lay.rows <= 3 && mw <= 700) || size <= 112) break; size -= 6;
    }
    let maxw = 0; lay.forEach((w) => { maxw = Math.max(maxw, Math.abs(w.x), Math.abs(w.x + w.width)); });
    const L = { size, lay, maxw, rows: Math.max(1, lay.rows), lh: size * 1.12, words };
    LCACHE.set(key, L); return L;
  }
  // the cue's slab: sized to its widest / tallest line, centred on the axis, lifted clear of a caption
  const PCACHE = new Map();
  function cuePanel(cue) {
    if (PCACHE.has(cue)) return PCACHE.get(cue);
    let mw = 300, mh = 0;
    slots(cue).forEach((l, i) => { const L = lineLayout(cue, i); mw = Math.max(mw, L.maxw); mh = Math.max(mh, L.rows * L.lh - L.size * 0.12); });
    const T = lineTimes(cue), pw = Math.min(1560, snap(mw * 2 + 2 * 78)), ph = snap(mh + 2 * 62);
    let cy = [468, 420, 516][(CUEIDX.get(cue) || 0) % 3];
    if (captionAt(T.pA, T.pE + XOUT)) cy = Math.min(cy, 744 - ph / 2);
    cy = Math.max(cy, 156 + ph / 2);
    const y0 = snap(cy - ph / 2), x0 = snap(CX - pw / 2);
    const P = { x0, y0, x1: 2 * CX - x0, y1: y0 + ph, cy: y0 + ph / 2 };
    PCACHE.set(cue, P); return P;
  }
  function lyricCue(g, cue, c) {
    const SL = slots(cue);
    if (!SL.length) return;
    const t = c.t, T = lineTimes(cue), free = isFree(cue), dark = cue.section === 'bridge';
    const P = cuePanel(cue);
    const pP = Math.min(T.xin < 0.08 ? 1 : lin(t, T.pA, T.pA + T.xin), 1 - lin(t, T.pE, T.pE + XOUT));
    if (!free && pP > 0) { addHalo(P.x0, P.y0, P.x1, P.y1, true); laid(FINE, pP, (K) => tabula(K, P.x0, P.y0, P.x1, P.y1, { dark })); }
    for (let li = 0; li < SL.length; li++) {
      const R = T.L[li];
      if (t < R.S || t >= R.E + LOUT) continue;
      lyricLine(cue, li, t, R, P, free, dark, pP);
    }
  }
  function lyricLine(cue, li, t, R, P, free, dark, pP) {
    const L = lineLayout(cue, li);
    const pOutT = 1 - lin(t, R.E, R.E + LOUT);     // letters lifted (faster than they were set)
    const pG = free ? Math.min(lin(t, R.S, R.S + 0.06), pOutT) : Math.min(pP, pOutT);   // the guide appears with the slab
    if (pOutT <= 0) return;
    const top = P.cy - (L.rows * L.lh - L.size * 0.12) / 2 + L.size * 0.86;
    L.lay.forEach((w, k) => {
      const x = CX + w.x + w.width / 2, y = top + w.y;
      // each word is set on its own timestamp (finished ~20 ms ahead), never before this line's slot opens
      const st = Math.max(w.s - 0.13, R.S);
      const pw = Math.min(lin(t, st, st + LIN), pOutT);
      const hero = M.hero(w.w) || M.key(w.w), cls = dark ? (hero ? 'goldT' : 'halo') : hero ? 'accent' : 'ink';
      if (pw < 0.999) laid(FINE, pG, (K) => txt(K, w.w, x, y, L.size, free ? { cls: 'ghost', ring: FINE, ghost: true } : { cls: dark ? 'ghostN' : 'ghost', halo: false }));
      laid(FINE, pw, (K) => {
        txt(K, w.w, x, y, L.size, { cls, ring: free ? FINE : null, halo: !dark });
        const nx = L.lay[k + 1];
        if (nx && nx.row === w.row) {   // triangular interpunct between words, as on Roman inscriptions
          const mx = CX + (w.x + w.width + nx.x) / 2, my = y - L.size * 0.34, r = L.size * 0.09;
          const p = K(dark ? 'goldT' : 'accent'); p.fillStyle = '#000'; p.beginPath(); p.moveTo(mx - r, my - r * 0.8); p.lineTo(mx + r, my - r * 0.8); p.lineTo(mx, my + r); p.closePath(); p.fill();
        }
      });
    });
  }

  // ---------------- title ----------------
  function titleCue(g, cue, c) {
    const lt = c.lt, first = cue.t0 === 0, size0 = 186;
    const TX = UP(cue.text), KK = UP(cue.kicker);
    const rowsT = M.wrap(MC, TX, 1360, { size: size0, family: AB, weight: 400 });
    let size = rowsT.length > 1 ? 156 : size0;
    const lhOf = () => size * 1.06;
    let rows = M.wrap(MC, TX, 1360, { size, family: AB, weight: 400 });
    while (rows.length * size * 1.06 > 560 && size > 84) { size -= 8; rows = M.wrap(MC, TX, 1400, { size, family: AB, weight: 400 }); }
    const lh = lhOf(), ks = KK ? 52 : 0, ss = 48;
    const sub = cue.sub ? wrapS(UP(cue.sub), 1300, ss) : [];
    const hgt = ks + (KK ? 44 : 0) + rows.length * lh + 30 + sub.length * ss * 1.25;
    const y0 = snap(540 - hgt / 2 - 72), y1 = snap(540 + hgt / 2 + 72);
    let maxw = Math.max(...rows.map((r) => meas(r, size)), KK ? Math.min(1300, measS(KK, ks)) : 0, ...sub.map((r) => measS(r, ss)));
    const x0 = snap(CX - Math.min(1560, maxw + 200) / 2), x1 = 2 * CX - x0;
    const pOut = 1 - lin(c.t, cue.t1 - 0.16, cue.t1);
    const pP = Math.min(first ? 1 : lin(lt, 0, 0.26), pOut);
    addHalo(x0, y0, x1, y1, true);
    laid(FINE, pP, (K) => tabula(K, x0, y0, x1, y1));
    let y = y0 + 72 + ks * 0.8;
    if (KK) laid(SMALL, Math.min(first ? 1 : lin(lt, 0.12, 0.3), pOut), (K) => txt(K, KK, CX, y, ks, { cls: 'accent', maxW: 1300 }));
    y += (KK ? 44 : -ks * 0.8) + size * 0.82;
    rows.forEach((r, k) => {
      const p = first ? 1 : lin(lt, 0.3 + k * 0.22, 0.48 + k * 0.22);
      laid(FINE, Math.min(p, pOut), (K) => txt(K, r, CX, y + k * lh, size));
    });
    y += (rows.length - 1) * lh + 30 + ss * 1.05;
    sub.forEach((r, k) => laid(SMALL, Math.min(first ? 1 : lin(lt, 0.8 + k * 0.15, 1.0 + k * 0.15), pOut), (K) => txt(K, r, CX, y + k * ss * 1.25, ss)));
  }

  // ---------------- fact ----------------
  function factCue(g, cue, c) {
    const lt = c.lt, big = UP(cue.big), KK = UP(cue.kicker);
    const bs = big ? Math.min(250, Math.max(110, M.fit(MC, big, 1240, { family: AB, weight: 400 }, 110, 250))) : 0;
    const ks = KK ? 54 : 0, ls = 52, ns = 48;
    const lab = wrapS((cue.label || '').toUpperCase(), 1240, ls);
    const note = cue.note ? wrapS(cue.note.toUpperCase(), 1240, ns) : [];
    const hgt = ks + (KK ? 40 : 0) + bs * 0.74 + 50 + lab.length * ls * 1.22 + (note.length ? 24 + note.length * ns * 1.25 : 0);
    const y0 = snap(530 - hgt / 2 - 70), y1 = snap(530 + hgt / 2 + 70);
    const maxw = Math.max(400, big ? meas(big, bs) : 0, KK ? measS(KK, ks) : 0, ...lab.map((r) => measS(r, ls)), ...note.map((r) => measS(r, ns)));
    const x0 = snap(CX - Math.min(1560, maxw + 200) / 2), x1 = 2 * CX - x0;
    const pOut = 1 - lin(c.t, cue.t1 - 0.16, cue.t1);
    addHalo(x0, y0, x1, y1, true);
    laid(FINE, Math.min(lin(lt, 0, 0.24), pOut), (K) => tabula(K, x0, y0, x1, y1));
    let y = y0 + 70 + ks * 0.8;
    if (KK) laid(SMALL, Math.min(lin(lt, 0.1, 0.28), pOut), (K) => txt(K, KK, CX, y, ks, { maxW: 1240 }));
    // the claim is set on the first downbeat after the panel
    const db = M.A.downbeats.find((d) => d > cue.t0 + 0.2) || cue.t0 + 0.4, tb = Math.min(db, cue.t0 + 0.9);
    y += (KK ? 40 : -ks * 0.8) + bs * 0.74;
    if (big) laid(FINE, Math.min(lin(c.t, tb - 0.06, tb + 0.14), pOut), (K) => txt(K, big, CX, y, bs, { cls: 'accent' }));
    y += 50 + ls * 0.8;
    lab.forEach((r, k) => laid(SMALL, Math.min(lin(c.t, tb + 0.25 + k * 0.1, tb + 0.42 + k * 0.1), pOut), (K) => txt(K, r, CX, y + k * ls * 1.22, ls)));
    y += (lab.length - 1) * ls * 1.22 + 24 + ns * 1.05;
    note.forEach((r, k) => laid(SMALL, Math.min(lin(c.t, tb + 0.6, tb + 0.78), pOut), (K) => txt(K, r, CX, y + k * ns * 1.25, ns)));
  }

  // ---------------- facts: a floor of compartments (2x2 up to four items, 3x2 up to six), one set per item ----------------
  function factsCue(g, cue, c) {
    const pOut = 1 - lin(c.t, cue.t1 - 0.14, cue.t1);
    const items = (cue.items || []).slice(0, 6), n = items.length, KK = UP(cue.kicker);
    const cols = n > 4 ? 3 : n > 1 ? 2 : 1, rows = Math.max(1, Math.ceil(n / cols));
    const top = KK ? 276 : 192, gx = 24, X0 = 216, X1 = 1704;
    let bot = 900;
    CAPS.forEach((cp) => { if (cp.t0 < cue.t1 && cp.t1 > cue.t0) bot = Math.min(bot, captionTop(cp) - 36); });
    if (KK) {
      const kw = Math.min(1100, measS(KK, 52) + 120), kx0 = snap(CX - kw / 2);
      addHalo(kx0, 144, 2 * CX - kx0, 240, false);
      laid(FINE, Math.min(lin(c.lt, 0, 0.2), pOut), (K) => tabula(K, kx0, 144, 2 * CX - kx0, 240, { ears: false }));
      laid(SMALL, Math.min(lin(c.lt, 0.05, 0.22), pOut), (K) => txt(K, KK, CX, 210, 52, { maxW: kw - 90 }));
    }
    const cw = (X1 - X0 - gx * (cols - 1)) / cols, ch = (bot - top - gx * (rows - 1)) / rows;
    items.forEach((it, k) => {
      const r = Math.floor(k / cols), inRow = Math.min(cols, n - r * cols), off = ((cols - inRow) * (cw + gx)) / 2;
      const x0 = snap(X0 + off + (k % cols) * (cw + gx)), x1 = snap(X0 + off + (k % cols) * (cw + gx) + cw), y0 = snap(top + r * (ch + gx)), y1 = snap(top + r * (ch + gx) + ch);
      const cx = (x0 + x1) / 2, p = Math.min(lin(c.t, it.t - 0.1, it.t + 0.12), pOut);
      if (p <= 0) return;
      addHalo(x0, y0, x1, y1, false);
      laid(FINE, p, (K) => tabula(K, x0, y0, x1, y1, { ears: false }));
      const big = UP(it.big), lab = UP(it.label), hasL = !!lab;
      const bs = big ? M.fit(MC, big, x1 - x0 - 120, { family: AB, weight: 400 }, 60, Math.min(140, (y1 - y0) * 0.4)) : 0;
      const by = hasL ? y0 + (y1 - y0) * 0.5 + bs * 0.2 : (y0 + y1) / 2 + bs * 0.36;
      if (big) laid(FINE, Math.min(lin(c.t, it.t, it.t + 0.14), pOut), (K) => txt(K, big, cx, by, bs, { cls: 'accent' }));
      if (hasL) laid(SMALL, Math.min(lin(c.t, it.t + 0.1, it.t + 0.24), pOut), (K) => txt(K, lab, cx, y1 - Math.min(74, (y1 - y0) * 0.2), cols > 2 ? 40 : 48, { maxW: x1 - x0 - 90 }));
    });
  }

  // ---------------- caption: a small tabula in the lower band ----------------
  function captionTop(cue) { const r = wrapS(UP(cue.text), 1440, 44).length; return r ? snap(972 - (r * 44 * 1.3 + 2 * 38) + 6) : 972; }
  function captionCue(g, cue, c) {
    const s = 44, rows = wrapS(UP(cue.text), 1440, s);
    if (!rows.length) return;
    const y1 = 972, y0 = snap(y1 - (rows.length * s * 1.3 + 2 * 38) + 6);
    const maxw = Math.max(...rows.map((r) => measS(r, s)));
    const x0 = snap(CX - (maxw + 140) / 2), x1 = 2 * CX - x0;
    const p = Math.min(lin(c.lt, 0, 0.22), 1 - lin(c.lt, c.dur - 0.14, c.dur));
    addHalo(x0, y0, x1, y1, false);
    laid(FINE, p, (K) => tabula(K, x0, y0, x1, y1, { ears: false }));
    rows.forEach((r, k) => laid(SMALL, Math.min(lin(c.lt, 0.12 + k * 0.08, 0.3 + k * 0.08), 1 - lin(c.lt, c.dur - 0.14, c.dur)), (K) => txt(K, r, CX, y0 + 38 + s * 0.82 + k * s * 1.3, s)));
  }

  // ---------------- cta: the dedication slab, held to the end ----------------
  // an empty cta still carries the film's name: its title, else the first title card, else the last claim
  function ctaText(cue) {
    if (String(cue.text || '').trim()) return cue.text;
    if (String(TL.title || '').trim()) return TL.title;
    const tc = MAIN.find((q) => q.type === 'title' && String(q.text || '').trim());
    if (tc) return tc.text;
    const fc = MAIN.filter((q) => q.type === 'fact' && String(q.big || '').trim()).pop();
    return fc ? fc.big : '';
  }
  function ctaCue(g, cue, c) {
    const lt = c.lt, ts = 132, ss = 44;
    const lines = String(ctaText(cue)).split('|').map((s) => UP(s.trim())).filter(Boolean);
    const KK = UP(String(cue.kicker || '').trim());
    // a date already spelled out in the text (same numbers) is not repeated under it
    let DT = UP(String(cue.date || '').trim());
    const nums = DT.match(/\d+/g), body = lines.join(' ');
    if (DT && nums && nums.every((d) => new RegExp('(^|\\D)' + d + '(\\D|$)').test(body))) DT = '';
    const ks = KK ? 44 : 0, ds = DT ? 84 : 0;
    const sub = cue.sub ? wrapS(UP(cue.sub), 1380, ss) : [];
    if (!lines.length && !KK && !DT && !sub.length) return;
    const hgt = (KK ? ks + 34 : 0) + lines.length * ts * 1.04 + (DT ? 26 + ds * 0.8 : 0) + (sub.length ? 40 + sub.length * ss * 1.3 : 0);
    const y0 = Math.max(144, snap(540 - hgt / 2 - 60)), y1 = Math.min(948, snap(540 + hgt / 2 + 60));
    const x0 = 216, x1 = 1704;
    addHalo(x0, y0, x1, y1, true);
    laid(FINE, lin(lt, 0, 0.3), (K) => tabula(K, x0, y0, x1, y1));
    let y = y0 + 78 + ks * 0.8;
    if (KK) laid(SMALL, lin(lt, 0.15, 0.35), (K) => txt(K, KK, CX, y, ks, { maxW: 1380 }));
    y += (KK ? 34 : -78 + 60) + ts * 0.8;
    lines.forEach((l, k) => laid(FINE, lin(lt, 0.35 + k * 0.3, 0.6 + k * 0.3), (K) => txt(K, l, CX, y + k * ts * 1.04, M.fit(MC, l, 1300, { family: AB, weight: 400 }, 48, ts))));
    y += (lines.length - 1) * ts * 1.04;
    const db = M.A.downbeats.find((d) => d > cue.t0 + 1.0) || cue.t0 + 1.2;
    if (DT) { y += 26 + ds * 0.85; laid(FINE, lin(c.t, db - 0.05, db + 0.18), (K) => txt(K, DT, CX, y, M.fit(MC, DT, 1300, { family: AB, weight: 400 }, 40, ds), { cls: 'accent' })); }
    else y += ts * 0.24;
    y += 40 + ss * 1.0;
    sub.forEach((r, k) => laid(SMALL, lin(c.t, (DT ? db + 0.4 : cue.t0 + 0.9) + k * 0.15, (DT ? db + 0.6 : cue.t0 + 1.1) + k * 0.15), (K) => txt(K, r, CX, y + k * ss * 1.3, ss)));
  }

  window.STYLE = {
    name: 'eraroman',
    fonts: ['400 100px "Archivo Black"'],
    bg(g, c) {
      g.fillStyle = PALH[0]; g.fillRect(0, 0, W, H);
      HALOS = []; FINE.used.clear(); SMALL.used.clear();
      floor(c.t);
      // before an opening lyric cue (narration that starts a moment in) its slab and sinopia guide are already
      // on the floor, so frame 0 is a finished composition
      const c0 = MAIN[0];
      if (c0 && c0.type === 'lyric' && c.t < c0.t0 && c0.t0 < 2.5) lyricCue(g, c0, { ...c, lt: c.t - c0.t0, dur: c0.t1 - c0.t0, u: 0 });
    },
    cues: { title: titleCue, lyric: lyricCue, fact: factCue, facts: factsCue, caption: captionCue, cta: ctaCue },
    post(g, c) {
      // halos: one row of white stones around every panel, as mosaicists ring each figure
      for (const [a, b, e, f] of HALOS) {
        const i0 = Math.max(0, Math.floor(a / S)), i1 = Math.min(COLS - 1, Math.floor((e - 1) / S)), j0 = Math.max(0, Math.floor(b / S)), j1 = Math.min(ROWS - 1, Math.floor((f - 1) / S));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) CIDX[j * COLS + i] = 1;
      }
      contourRows();
      const o = CIMG.data, mul = CJ.mul, add = CJ.add;
      for (let n = 0; n < NC; n++) {
        const rgb = PAL[CIDX[n]], m = mul[n], q = n * 4;
        o[q] = rgb[0] * m + add[n * 3]; o[q + 1] = rgb[1] * m + add[n * 3 + 1]; o[q + 2] = rgb[2] * m + add[n * 3 + 2]; o[q + 3] = 255;
      }
      COUT.putImageData(CIMG, 0, 0);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.imageSmoothingEnabled = false;
      g.drawImage(COUT.canvas, 0, 0, W, H);
      g.drawImage(CMORT, 0, 0);
      resolve(FINE, g);
      resolve(SMALL, g);
      g.restore();
    },
  };
})();
