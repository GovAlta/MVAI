/* STYLE: eragauguin — Gauguin's Synthetism / cloisonnism (Pont-Aven 1888 to Tahiti 1897).
 * Ported from the huashu-art-motion recipe 48_gauguin and its scene code (github.com/alchaincyf/huashu-art-motion,
 * MIT, (c) 2026 alchaincyf). Re-implemented here (no library code loaded): MEDIUM.flat (a flat field filled, then
 * parallel near-tone brush strokes along one direction inside it, then an uneven dark Prussian contour), the
 * Catmull-style smooth() closed curve (Gauguin's forms are round, never polyline), the diagonal-trunk composition.
 * New here: a cached jute-canvas weave + thin-paint mottle multiplied over the frame, wrapped hatch tiles (one per
 * colour, lights lean warm, darks lean cool), a dashed triple-pass contour that swells and thins like a loaded brush.
 * The source's Breton women, boy and goat are NOT ported. Only the look: symbolic flat colour fields, the tilted-up
 * ground, a diagonal that slices the picture, a cropped dark foreground mass, outlined round forms, matte jute.
 * Composition rule: the ground is tilted up into stacked bands of symbolic colour, one diagonal slices the frame,
 * and a dark foreground mass is cropped by the frame edge; the words are painted into that dark mass, and the
 * claims go into a chrome-yellow corner cartouche, the way Gauguin lettered his titles into his canvases.
 * Accent: chrome yellow = the hero word and the call (date). Text always sits on a dark mass or on the cartouche.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const C = {
    verm: '#C4381B', vermD: '#A32E16', cream: '#EFE6C8', bonnet: '#DCD3B6', ink: '#1B2A44', ultra: '#2A3A6A',
    night: '#13232F', teal: '#164150', tealM: '#2B5560', tealL: '#4C6F66', gold: '#A8884A',
    chrome: '#E8B830', ochre: '#D4A02C', ochreD: '#B07E1C', rust: '#B5501C', rustD: '#7E3414', olive: '#857140',
    green: '#55663E', greenL: '#6E7C48', greenD: '#1F3326', violet: '#5B2C48', violetL: '#7E4560', violetD: '#2A1A2C',
    pink: '#C98068', orange: '#DE9A5A', lilac: '#8A7AA8', lagoon: '#3E6680', bluegrey: '#6D7790', sky: '#C9C0A0',
  };
  const D = 'Fraunces';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  // the film's own name: the timeline title, else its first title card, else its key terms
  const NAME = (TL.title || '').trim() || ((CUES.find((c) => c.type === 'title' && c.text) || {}).text || '').trim() || (M.keyWords ? M.keyWords().join(' ') : '');
  const FIRST_T0 = CUES.length ? CUES[0].t0 : Infinity;
  // the "call" fact (painted on the sun scene, note in chrome): the fact whose claim the closing date repeats,
  // or, with no dated call to action, the last fact of the film
  const FACTS = CUES.filter((c) => c.type === 'fact');
  const NORM = (s) => String(s || '').toUpperCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const CTA_DATE = NORM((CUES.find((c) => c.type === 'cta' && c.date) || {}).date);
  const CALL = (CTA_DATE && FACTS.filter((f) => NORM(f.big) && (' ' + CTA_DATE + ' ').includes(' ' + NORM(f.big) + ' ')).pop()) || FACTS[FACTS.length - 1];
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
  const cnt = (arr, a, b) => { let n = 0; for (const v of arr) { if (v > b) break; if (v >= a) n++; } return n; };
  const BEATS = M.A.beats || [], DOWNS = M.A.downbeats || [];
  const hexv = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); const x = cv.getContext('2d'); if (fn) fn(x, cv.width, cv.height); return cv; }

  // ---------- smooth closed curve (recipe smooth()) ----------
  function smooth(pts) {
    const p = new Path2D(), n = pts.length, m = (i) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
    const s = m(n - 1); p.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) { const e = m(i); p.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); }
    p.closePath(); return p;
  }
  const mir = (pts) => pts.map(([x, y]) => [W - x, y]);

  // ---------- medium: dry-brush tiles (MEDIUM.flat strokes, wrapped so the tile repeats seamlessly) ----------
  // Every field gets ITS OWN stroke angle (passed by the caller) and a near-tone PAIR: the light strokes lean warm,
  // the dark strokes lean cool. Strokes are loaded-brush bundles of bristles that break up toward the dry end.
  const TS = 512, HT = {};
  const rgb = (R, G, B, a) => `rgba(${clamp(R, 0, 255) | 0},${clamp(G, 0, 255) | 0},${clamp(B, 0, 255) | 0},${a})`;
  function shade(col, k) { const f = hexv(col), d = [27, 42, 68]; return '#' + f.map((v, i) => Math.round(lerp(v, d[i], k)).toString(16).padStart(2, '0')).join(''); }
  function hatchTile(col, ang) {
    const k = col + '|' + ang.toFixed(2); if (HT[k]) return HT[k];
    const f = hexv(col), r = M.rng(Math.round(f[0] * 7 + f[1] * 13 + f[2] * 3 + ang * 100)), lum = (f[0] * 0.3 + f[1] * 0.59 + f[2] * 0.11) / 255;
    const amp = lum > 0.55 ? 26 : lum > 0.25 ? 22 : 16;
    const LIGHT = [f[0] + amp + 10, f[1] + amp * 0.8 + 4, f[2] + amp * 0.3 - 10], DARK = [f[0] - amp - 6, f[1] - amp * 0.7, f[2] - amp * 0.2 + 14];
    const wrap = (x, y, m, fn) => { for (const ox of [-TS, 0, TS]) for (const oy of [-TS, 0, TS]) { if (x + ox > TS + m || x + ox < -m || y + oy > TS + m || y + oy < -m) continue; fn(x + ox, y + oy); } };
    return (HT[k] = mk(TS, TS, (g) => {
      g.fillStyle = col; g.fillRect(0, 0, TS, TS); g.lineCap = 'round';
      // thin-paint pooling: a few broad flat patches of the pair, irregular, low alpha
      for (let i = 0; i < 14; i++) {
        const x = r() * TS, y = r() * TS, rx = 80 + r() * 160, ry = rx * (0.4 + r() * 0.5), tone = r() < 0.5 ? LIGHT : DARK, a = 0.12 + r() * 0.12;
        g.fillStyle = rgb(tone[0], tone[1], tone[2], a);
        wrap(x, y, 260, (X, Y) => { g.beginPath(); g.ellipse(X, Y, rx, ry, ang + (r() - 0.5) * 0.4, 0, TAU); g.fill(); });
      }
      // loaded-brush bundles
      const n = 70;
      for (let i = 0; i < n; i++) {
        const x = r() * TS, y = r() * TS, L = 110 + r() * 230, wd = 22 + r() * 40, a = ang + (r() - 0.5) * 0.34, bend = (r() - 0.5) * 0.35;
        const tone = i % 2 ? LIGHT : DARK, jit = (r() - 0.5) * 14, nb = 5 + Math.floor(r() * 6);
        const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca;
        const brs = [];
        for (let b = 0; b < nb; b++) {
          const off = (b / Math.max(1, nb - 1) - 0.5) * wd + (r() - 0.5) * 4, bl = L * (0.55 + r() * 0.45), s0 = r() * L * 0.12;
          const dash = [bl * (0.45 + r() * 0.35), 4 + r() * 18, 6 + r() * 30, 3 + r() * 14, 4 + r() * 20, 8 + r() * 30];
          brs.push({ off, bl, s0, lw: 2.5 + r() * 5, al: 0.22 + r() * 0.38, dash, dj: (r() - 0.5) * 10 });
        }
        wrap(x, y, 360, (X, Y) => {
          for (const q of brs) {
            const sx = X + nx * q.off + ca * q.s0, sy = Y + ny * q.off + sa * q.s0, ex = sx + ca * q.bl, ey = sy + sa * q.bl;
            const mx = (sx + ex) / 2 + nx * q.bl * bend, my = (sy + ey) / 2 + ny * q.bl * bend;
            g.strokeStyle = rgb(tone[0] + jit + q.dj, tone[1] + jit + q.dj, tone[2] + jit, q.al); g.lineWidth = q.lw; g.setLineDash(q.dash);
            g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
          }
        });
      }
      g.setLineDash([]);
    }));
  }
  function pat(g, col, ang) { const m = g.__gpat || (g.__gpat = {}); const k = col + '|' + ang.toFixed(2); return m[k] || (m[k] = g.createPattern(hatchTile(col, ang), 'repeat')); }
  // uneven cloisonne contour: a thin base line plus two dashed swelling passes (loaded brush, then running dry)
  function contour(g, path, lw, seed, col = C.ink) {
    const r = M.rng(seed * 31 + 7), d1 = [], d2 = [];
    for (let i = 0; i < 8; i++) { d1.push(18 + r() * 110); d2.push(12 + r() * 70); }
    g.save(); g.strokeStyle = col; g.lineJoin = 'round'; g.lineCap = 'round';
    g.lineWidth = lw * 0.62; g.stroke(path);
    g.setLineDash(d1); g.lineDashOffset = r() * 300; g.lineWidth = lw * 1.45; g.globalAlpha = 0.92; g.stroke(path);
    g.setLineDash(d2); g.lineDashOffset = r() * 300; g.lineWidth = lw * 1.05; g.stroke(path);
    g.restore();
  }
  function field(g, path, col, ang = -0.5, lw = 7, seed = 1, line = C.ink) {
    g.fillStyle = pat(g, col, ang); g.fill(path);
    if (lw) contour(g, path, lw, seed, line);
  }

  // ---------- medium: jute weave + thin-paint mottle (cached once). Per pixel: thread valleys are pre-alpha'd dark umber,
  //            thread tops a faint warm cream, so one source-over blit both sinks and lifts the weave through the paint ----------
  const hh = (x, y, s) => M.hash(x * 57.13 + y * 113.7 + s * 7.31);
  function vn(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(hh(xi, yi, s), hh(xi + 1, yi, s), ux), lerp(hh(xi, yi + 1, s), hh(xi + 1, yi + 1, s), ux), uy); }
  const JUTE = mk(W, H, (g) => {
    const im = g.createImageData(W, H), d = im.data;
    // jute threads are irregular: each thread 5-8 px wide, so the weave never forms a regular grid (no moire when scaled)
    const threads = (n, seed) => { const idx = new Int32Array(n), fr = new Float32Array(n); let i = 0, k = 0; while (i < n) { const w = 5 + Math.floor(hh(k, seed, 21) * 4); for (let j = 0; j < w && i < n; j++, i++) { idx[i] = k; fr[i] = (j + 0.5) / w; } k++; } return { idx, fr }; };
    const TX = threads(W, 3), TY = threads(H, 9);
    const rowSlub = new Float32Array(H), colSlub = new Float32Array(W);
    for (let y = 0; y < H; y++) rowSlub[y] = hh(TY.idx[y], 3, 11) < 0.1 ? 12 : 0;
    for (let x = 0; x < W; x++) colSlub[x] = hh(TX.idx[x], 5, 17) < 0.08 ? 10 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const cx = TX.idx[x], cy = TY.idx[y], over = (cx + cy) & 1;
      const fy = TY.fr[y], fx = TX.fr[x];
      const sh = over ? Math.sin(fy * Math.PI) : Math.sin(fx * Math.PI);
      const thin = vn(x / 240, y / 240, 4) * 0.7 + vn(x / 70, y / 70, 8) * 0.3;      // thin paint lets more weave through
      const depth = 0.55 + thin * 0.75;
      const dark = ((1 - sh) * 78 + (over ? rowSlub[y] : colSlub[x]) + hh(cx, cy, 2) * 22) * depth + thin * 26;
      const lift = sh > 0.8 ? (sh - 0.8) * 5 * 34 * depth : 0;
      const i = (y * W + x) * 4;
      if (lift > dark * 0.6) { d[i] = 246; d[i + 1] = 232; d[i + 2] = 198; d[i + 3] = clamp(lift, 0, 255); }
      else { d[i] = 22; d[i + 1] = 16; d[i + 2] = 12; d[i + 3] = clamp(0.64 * dark, 0, 255); }
    }
    g.putImageData(im, 0, 0);
  });

  // ---------- sprites: flattened round motifs (cached) ----------
  const SP = {};
  function sprite(key, w, h, ox, oy, fn) { if (SP[key]) return SP[key]; const cv = mk(w, h, (g) => { g.translate(ox, oy); fn(g); }); return (SP[key] = { cv, ox, oy }); }
  function put(g, s, x, y, rot = 0, sc = 1, a = 1) {
    if (!s) return; g.save(); g.globalAlpha = a; g.translate(x, y); if (rot) g.rotate(rot); if (sc !== 1) g.scale(sc, sc); g.drawImage(s.cv, -s.ox, -s.oy); g.restore();
  }
  // broad flat frond (banana leaf torn into lobes): two flat near-tone halves, one contour, no drawn veins. Base at origin.
  const frond = (k, L, col) => sprite(`fr${k}|${L}|${col}`, L * 1.1 + 60, L + 60, L * 0.55 + 30, L + 30, (g) => {
    const r = M.rng(k * 13 + 3), wd = L * 0.4, lean = (r() - 0.5) * L * 0.12;
    const P = [[0, 0], [-wd * 0.35, -L * 0.12], [-wd * (0.85 + r() * 0.15), -L * 0.4], [-wd * 0.7, -L * 0.72], [lean - wd * 0.15, -L * 0.98], [lean + wd * 0.2, -L],
      [wd * 0.75, -L * 0.8], [wd * 0.32, -L * 0.7], [wd * (0.95 + r() * 0.15), -L * 0.58], [wd * 0.4, -L * 0.44], [wd * (0.9 + r() * 0.15), -L * 0.3], [wd * 0.3, -L * 0.1]];
    const p = smooth(P);
    field(g, p, col, [-1.45, -1.15][k & 1], 0);
    g.save(); g.clip(p); const half = new Path2D(); half.moveTo(-4, 10); half.quadraticCurveTo(lean * 0.6 + wd * 0.1, -L * 0.5, lean + wd * 0.02, -L - 20); half.lineTo(wd * 2, -L - 20); half.lineTo(wd * 2, 20); half.closePath();
    g.fillStyle = pat(g, shade(col, 0.32), -0.55); g.fill(half); g.restore();
    contour(g, p, 7, k);
  });
  // five-petal tiare, large and few
  const flower = (k, R, col = C.cream) => sprite(`fl${k}|${R}|${col}`, R * 2.6 + 30, R * 2.6 + 30, R * 1.3 + 15, R * 1.3 + 15, (g) => {
    const r = M.rng(k * 7 + 1), a0 = r() * TAU, pts = [];
    for (let i = 0; i < 10; i++) { const a = a0 + i / 10 * TAU, rr = i % 2 ? R * 0.78 : R * (1.05 + r() * 0.12); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    const p = smooth(pts); field(g, p, col, 0.5, Math.max(3, R * 0.08), k);
    const c0 = new Path2D(); c0.ellipse(0, 0, R * 0.2, R * 0.17, a0, 0, TAU); g.fillStyle = shade(C.ochre, 0.1); g.fill(c0);
  });
  // round crown joined to the ground: a wide flat crown sitting on a thick short trunk whose foot is buried in the band in front
  const tree = (k, Hh, col) => sprite(`tr${k}|${Hh}|${col}`, Hh * 1.6 + 60, Hh + 60, Hh * 0.8 + 30, Hh + 30, (g) => {
    const r = M.rng(k * 17 + 5), tw = Hh * 0.13, cr = Hh * 0.42, cy = -Hh + cr + 10;
    field(g, smooth([[-tw * 1.6, 10], [-tw, -Hh * 0.3], [-tw * 0.8, cy + cr * 0.4], [tw * 0.8, cy + cr * 0.4], [tw * 1.1, -Hh * 0.3], [tw * 1.7, 10]]), C.violet, -1.5, 6, k);
    const pts = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, j = 0.86 + r() * 0.22; pts.push([Math.cos(a) * cr * 1.3 * j, cy + Math.sin(a) * cr * (a > 0 && a < Math.PI ? 0.95 : 1.1) * j]); }
    const cp = smooth(pts); field(g, cp, col, [0.2, 0.6][k & 1], 0);
    g.save(); g.clip(cp); const ip = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, j = 0.8 + r() * 0.3; ip.push([cr * 0.6 + Math.cos(a) * cr * 1.0 * j, cy + cr * 0.55 + Math.sin(a) * cr * 0.6 * j]); }
    field(g, smooth(ip), shade(col, 0.3), -0.8, 0); g.restore();
    contour(g, cp, 7, k + 2);
  });
  // foliage clump hanging from the Vision trunk
  const clump = (k, R, col) => sprite(`cl${k}|${R}|${col}`, R * 2.4 + 60, R * 1.8 + 60, R * 1.2 + 30, 30, (g) => {
    const r = M.rng(k * 23 + 9), pts = [];
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, j = 0.82 + r() * 0.3; pts.push([Math.cos(a) * R * 1.1 * j, R * 0.75 + Math.sin(a) * R * 0.7 * j]); }
    const p = smooth(pts); field(g, p, col, [0.7, 1.1][k & 1], 0);
    g.save(); g.clip(p); const ip = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; ip.push([-R * 0.35 + Math.cos(a) * R * 0.55, R * 0.45 + Math.sin(a) * R * 0.35]); }
    field(g, smooth(ip), C.greenL, -0.3, 0); g.restore();
    contour(g, p, 6, k);
  });
  // cream curling wave crest (the Pouldu wave), base along y=0
  const crest = (k, w) => sprite(`cr${k}|${w}`, w + 40, w * 0.5 + 40, 20, w * 0.42 + 20, (g) => {
    const p = smooth([[0, 0], [w * 0.15, -w * 0.18], [w * 0.45, -w * 0.38], [w * 0.75, -w * 0.4], [w * 0.92, -w * 0.28], [w * 0.8, -w * 0.15], [w * 0.68, -w * 0.24], [w * 0.6, -w * 0.12], [w, 0]]);
    field(g, p, C.cream, -0.2, 5, k);
  });
  const disk = (k, R, col) => sprite(`dk${k}|${R}|${col}`, R * 2 + 40, R * 2 + 40, R + 20, R + 20, (g) => { const p = new Path2D(); p.ellipse(0, 0, R, R * 0.97, 0, 0, TAU); field(g, p, col, -0.4, 9, k); });

  // ---------- scenes: the tilted-up ground in symbolic bands. Each field has its own brush angle. 'front' bands are drawn
  //            after the motifs so crowns and fronds grow out from behind the ground, not stuck on it. ----------
  function wave(y0, amp, ph, n = 6) { const pts = []; for (let i = 0; i <= n; i++) pts.push([-80 + i * (W + 160) / n, y0 + Math.sin(i * 1.3 + ph) * amp]); return pts; }
  function band(top) { return smooth([[-120, H + 200], ...top, [W + 120, H + 200]]); }
  const FULL = new Path2D('M-20 -20H1940V1100H-20Z');
  const slashy = (sh) => /^slash/.test(sh);
  // the frame-slicing trunk of the slash layouts (lower-left to upper-right, purple-brown, swelling), mirrored for slashR
  function trunkPts(shape) {
    const T = [[1200, 1200], [1400, 900], [1620, 620], [1820, 380], [2060, 120], [2060, 330], [1870, 540], [1690, 740], [1520, 960], [1390, 1200]];
    return shape === 'slashR' ? mir(T) : T;
  }
  function sceneBg(g, s, shape, front) {
    const R = M.rng(s.length * 97);
    if (s === 'vision' || s === 'sun') {
      if (front) return;
      field(g, FULL, C.verm, -0.62, 0);
      field(g, smooth([[1100, 420], [1500, 330], [2000, 360], [2000, 1100], [1300, 1100], [1000, 700]]), C.vermD, 0.12, 0);
      if (s === 'sun') {
        field(g, smooth([[-100, 1200], [-100, 760], [400, 700], [900, 760], [1400, 690], [2020, 740], [2020, 1200]]), C.olive, 1.35, 8, 3);
      } else if (slashy(shape)) {
        const tp = smooth(trunkPts(shape)); field(g, tp, C.violet, shape === 'slashR' ? 0.85 : -0.85, 10, 4);
        g.save(); g.clip(tp); const st = trunkPts(shape).slice(0, 5).map(([x, y], i) => [x + (shape === 'slashR' ? -40 : 40), y + 30]);
        g.strokeStyle = C.violetL; g.lineCap = 'round'; g.lineWidth = 30; g.beginPath(); st.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore();
      } else {
        // the diagonal trunk that slices the picture (recipe: purple-brown, swelling, slightly bent)
        const trunk = smooth([[-80, 150], [200, 70], [560, 150], [900, 300], [1220, 410], [1540, 450], [2010, 410], [2010, 560], [1520, 600], [1170, 560], [840, 440], [500, 320], [200, 270], [-80, 320]]);
        field(g, trunk, C.violet, 0.32, 10, 4);
        field(g, smooth([[-60, 175], [220, 105], [560, 180], [880, 320], [1200, 430], [1520, 470], [1990, 440], [1520, 500], [1180, 470], [860, 360], [520, 230], [200, 165]]), C.violetL, 0.38, 0, 5);
      }
    } else if (s === 'yellow') {
      if (!front) {
        field(g, FULL, C.sky, 0.04, 0);
        field(g, band(wave(250, 26, 0.4)), C.olive, 1.3, 7, 3);
        field(g, band(wave(330, 40, 1.9)), C.ochre, -0.32, 8, 4);
      } else {
        field(g, band(wave(600, 50, 0.8, 5)), C.chrome, 0.28, 8, 5);
        field(g, band(wave(840, 40, 2.7, 4)), C.ochreD, -1.05, 8, 6);
      }
    } else if (s === 'arearea') {
      if (!front) {
        field(g, FULL, C.greenL, 1.4, 0);
        field(g, band(wave(250, 34, 0.2)), C.pink, 0.08, 7, 3);
        field(g, band(wave(400, 30, 2.2)), C.chrome, -0.55, 8, 4);
        field(g, smooth([[1300, -80], [1480, -80], [1500, 300], [1530, 700], [1560, 1160], [1340, 1160], [1360, 700], [1330, 300]]), C.bluegrey, -1.5, 9, 6);
        g.save(); g.strokeStyle = C.ink; g.lineCap = 'round'; g.lineWidth = 26; g.beginPath(); g.moveTo(-40, 110); g.bezierCurveTo(400, -10, 700, 210, 1360, 90); g.stroke();
        g.strokeStyle = C.bluegrey; g.lineWidth = 14; g.stroke(); g.restore();
      } else {
        field(g, smooth([[-120, H + 200], ...wave(680, 46, 1.1, 5).filter((q) => q[0] < 1350), [1330, 700], [1350, H + 200]]), C.green, 0.75, 8, 5);
        field(g, smooth([[1550, H + 200], [1560, 700], ...wave(690, 40, 0.3, 5).filter((q) => q[0] > 1560), [W + 120, H + 200]]), C.green, 0.75, 8, 15);
      }
    } else if (s === 'night') {
      if (!front) {
        field(g, FULL, C.night, -0.08, 0);
        field(g, band(wave(200, 40, 1.4)), C.tealM, 1.2, 7, 3);
        field(g, band(wave(330, 30, 0.3)), C.teal, -0.4, 7, 4);
        field(g, band(wave(700, 60, 2.0, 4)), C.tealL, 0.55, 8, 5);
        g.save(); g.lineCap = 'round';
        for (let i = 0; i < 4; i++) { const x = 200 + i * 470 + R() * 100; g.strokeStyle = C.ink; g.lineWidth = 22; g.beginPath(); g.moveTo(x, 700); g.bezierCurveTo(x - 80, 480, x + 160, 360, x + 40, 120); g.stroke(); g.strokeStyle = '#5B86A0'; g.lineWidth = 12; g.stroke(); }
        g.restore();
      } else field(g, smooth([[-100, 1200], [-100, 900], [500, 840], [1000, 920], [1500, 860], [2020, 900], [2020, 1200]]), C.gold, -1.2, 8, 6);
    } else if (s === 'shore') {
      if (!front) {
        field(g, FULL, C.greenD, 1.1, 0);
        field(g, smooth([[-100, 260], [200, 120], [520, 210], [820, 90], [1180, 200], [1500, 110], [2020, 220], [2020, 600], [-100, 600]]), '#2F5A3A', -0.75, 8, 3);
        field(g, band(wave(270, 22, 0.9)), C.lagoon, 0.02, 7, 4);
        field(g, band(wave(420, 26, 2.4)), C.lilac, -0.18, 7, 5);
        field(g, band(wave(560, 44, 0.5, 5)), C.pink, 0.45, 8, 6);
      } else field(g, smooth([[1000, 780], [1500, 690], [2020, 730], [2020, 1200], [800, 1200]]), C.orange, -1.0, 8, 7);
    }
  }
  // the dark foreground mass, cropped by the frame edge (the black dresses / bonnets of the Vision, the dark hill of Arearea)
  const slashX = (y) => 1010 + 640 * (y + 80) / 1240;
  const MASS = {
    low: [[-80, H + 80], [-80, 470], [300, 410], [700, 440], [1100, 500], [1500, 520], [1800, 560], [W + 80, 620], [W + 80, H + 80]],
    left: [[-80, -80], [760, -80], [1050, 30], [1210, 250], [1250, 560], [1200, 870], [1120, H + 80], [-80, H + 80]],
    // the Vision cut: one straight diagonal edge slicing the whole frame, the mass cropped on three sides
    slash: [[-80, -80], [slashX(-80), -80], [slashX(300), 300], [slashX(700), 700], [slashX(H + 80), H + 80], [-80, H + 80]],
    // the Where-Do-We-Come-From frieze: one long dark ground band across the picture, cropped left and right
    frieze: [[-80, 360], [300, 326], [700, 350], [1100, 318], [1500, 344], [W + 80, 326], [W + 80, 830], [1500, 806], [1000, 842], [500, 808], [-80, 830]],
    cta: [[-80, -80], [1350, -80], [1530, 120], [1580, 520], [1540, 900], [1460, H + 80], [-80, H + 80]],
  };
  MASS.right = mir(MASS.left); MASS.lowR = mir(MASS.low); MASS.slashR = mir(MASS.slash);
  // flat shadow pool inside each mass: no gradient
  const POOL = { low: [[1560, H + 80], [1640, 940], [1760, 840], [W + 80, 800], [W + 80, H + 80]], left: [[-80, 880], [300, 960], [700, 1000], [1100, H + 80], [-80, H + 80]],
    slash: [[700, H + 80], [1000, 760], [1240, 600], [1500, H + 80]], frieze: [[1480, 840], [1640, 560], [1800, 420], [W + 80, 400], [W + 80, 860]],
    cta: [[1100, H + 80], [1380, 820], [1520, 700], [1560, 900], [1460, H + 80]] };
  POOL.right = mir(POOL.left); POOL.lowR = mir(POOL.low); POOL.slashR = mir(POOL.slash);
  const MANG = { low: 0.1, lowR: -0.1, left: 1.35, right: -1.35, slash: 1.0, slashR: -1.0, frieze: -0.05, cta: 1.45 };
  const MASSP = {}; for (const k in MASS) MASSP[k] = smooth(MASS[k]);
  const MASSCOL = { vision: C.bonnet, sun: C.violetD, yellow: C.ink, arearea: C.greenD, night: '#3A2230', shore: C.bonnet };
  const massCol = (scene, shape) => shape === 'frieze' ? (scene === 'vision' ? C.violetD : '#14303A') : slashy(shape) && scene === 'shore' ? C.ink : MASSCOL[scene];
  // light masses (the cream bonnets) carry Prussian lettering with the hero word in deep vermilion; dark masses carry cream with chrome
  const TONE = (col) => col === C.bonnet ? { txt: C.ink, hero: '#A32E16', sub: '#3A2A40' } : { txt: C.cream, hero: C.chrome, sub: C.bonnet };
  const TAS = { low: [MG + 60, 590, W - MG - 60, H - MG], lowR: [MG + 60, 590, W - MG - 60, H - MG], left: [MG + 40, MG + 80, 1060, H - MG], right: [W - 1060, MG + 80, W - MG - 40, H - MG],
    slash: [MG + 40, 300, MG + 40 + 1010, H - MG], slashR: [W - MG - 40 - 1010, 300, W - MG - 40, H - MG], frieze: [MG + 60, 390, W - MG - 60, 780], cta: [MG + 30, MG + 30, 1400, H - MG] };
  const STAIR = { slash: 56, slashR: -56 };
  const FREE = { low: [MG, MG, W - MG, 430], lowR: [MG, MG, W - MG, 430], left: [1260, MG, W - MG, H - MG], right: [MG, MG, 660, H - MG],
    slash: [1520, MG, W - MG, H - MG], slashR: [MG, MG, 400, H - MG], frieze: [MG, MG, W - MG, 330], cta: [1590, MG, W - MG, H - MG], none: [MG, MG, W - MG, H - MG] };

  const PL = new Map();
  // a plate = back scene + front bands + the cropped foreground mass, each its own cached layer
  function plate(scene, shape) {
    const k = scene + '|' + shape; if (PL.has(k)) { const v = PL.get(k); PL.delete(k); PL.set(k, v); return v; }
    const bg = mk(W, H, (g) => sceneBg(g, scene, shape, false));
    const hasFront = ['yellow', 'arearea', 'night', 'shore'].includes(scene) && !/^low|^frieze/.test(shape);
    // the front bands only occupy the lower part of the frame: cache them cropped, so the per-frame blit stays small
    const fy0 = { yellow: 520, arearea: 600, night: 800, shore: 650 }[scene] || 0;
    const front = hasFront ? { cv: mk(W, H - fy0, (g) => { g.translate(0, -fy0); sceneBg(g, scene, shape, true); }), y0: fy0 } : null;
    if (!hasFront && /^low|^frieze/.test(shape)) { const x = bg.getContext('2d'); sceneBg(x, scene, shape, true); }
    let mass = null;
    if (shape !== 'none') {
      const xs = MASS[shape].map((q) => q[0]), ys = MASS[shape].map((q) => q[1]);
      const x0 = Math.max(0, Math.floor(Math.min(...xs) - 30)), y0 = Math.max(0, Math.floor(Math.min(...ys) - 60)), x1 = Math.min(W, Math.ceil(Math.max(...xs) + 30)), y1 = Math.min(H, Math.ceil(Math.max(...ys) + 30));
      const col = massCol(scene, shape);
      const cv = mk(x1 - x0, y1 - y0, (g) => {
        g.translate(-x0, -y0);
        g.fillStyle = pat(g, col, MANG[shape]); g.fill(MASSP[shape]);
        const pp = smooth(POOL[shape]); g.save(); g.clip(MASSP[shape]);
        field(g, pp, col === C.bonnet ? '#CFC9D0' : (col === C.ink ? '#2C2A52' : col === C.greenD ? '#2C2A3E' : col === '#14303A' ? '#23264A' : '#4A2A44'), MANG[shape] - 0.9, 0); g.restore();
        contour(g, MASSP[shape], 11, 77);
      });
      mass = { cv, x0, y0, col };
    }
    const v = { bg, front, mass }; PL.set(k, v); if (PL.size > 8) PL.delete(PL.keys().next().value);
    return v;
  }
  function scenePaint(g, scene, shape, t, t0, seed, c, hot) {
    const P = plate(scene, shape);
    g.drawImage(P.bg, 0, 0);
    motifs(g, scene, shape, t, t0, seed, c, hot);
    if (P.front) g.drawImage(P.front.cv, 0, P.front.y0);
    flowers(g, scene, shape, t, t0, seed, hot);
    if (P.mass) g.drawImage(P.mass.cv, P.mass.x0, P.mass.y0);
    return P.mass ? P.mass.col : C.ink;
  }

  // ---------- motifs: few, large, rooted. Each moves in the picture's own logic (crowns and fronds sway from the root on
  //            downbeats, clumps swing from the trunk, crests roll, the sun breathes) ----------
  const kick = (t, ph) => 0.07 * M.pulse(t, DOWNS, 5) * (Math.sin(ph * 3.1) > 0 ? 1 : -1) + 0.03 * M.pulse(t, BEATS, 7);
  const ROOT = { yellow: 640, arearea: 720, night: 900, shore: 780 };
  function rootY(scene, shape) { return /^low/.test(shape) ? 540 : shape === 'frieze' ? 380 : ROOT[scene] || 700; }
  function xsFor(shape, n, r) {
    const [x0, , x1] = FREE[shape] || [MG, 0, W - MG];
    const out = []; for (let i = 0; i < n; i++) out.push(lerp(x0 + 110, x1 - 110, n === 1 ? 0.5 : i / (n - 1)) + (r() - 0.5) * 70); return out;
  }
  function motifs(g, scene, shape, t, t0, seed, c, hot) {
    const r = M.rng(seed), ry = rootY(scene, shape), wide = (FREE[shape][2] - FREE[shape][0]) > 900, sw = hot ? 1.6 : 1;
    if (scene === 'vision') {
      // foliage clumps swinging from the trunk
      const A = slashy(shape) ? trunkPts(shape).slice(1, 4).map(([x, y]) => [x + (shape === 'slashR' ? -30 : 30), y + 20])
        : [[300, 150], [760, 250], [1180, 420], [1650, 470]].filter(([x]) => x > FREE[shape][0] && x < FREE[shape][2]);
      A.forEach(([x, y], i) => put(g, clump(seed + i, Math.round(110 + r() * 50), i % 2 ? C.green : '#3F5F38'), x, y, 0.06 * Math.sin(t * 0.9 + i * 2) + kick(t, i + seed) * sw));
    } else if (scene === 'sun') {
      const [x0, y0, x1, y1] = FREE[shape], cx = (x0 + x1) / 2, cy = /low/.test(shape) ? 230 : (y0 + y1) / 2 - 60, base = Math.min(x1 - x0, y1 - y0) * (/low/.test(shape) ? 0.5 : 0.32);
      put(g, disk(seed, Math.round(Math.min(base, 230)), C.chrome), cx, cy, 0, 1 + 0.07 * c.beat + 0.05 * c.down);
    } else if (scene === 'yellow') {
      const xs = xsFor(shape, wide ? 3 : 2, r);
      xs.forEach((x, i) => put(g, tree(seed + i, Math.round((/^low|frieze/.test(shape) ? 260 : 360) + r() * 80), i % 3 === 1 ? C.green : C.rust), x, ry + 30, 0.03 * Math.sin(t * 0.9 + i * 1.7) + kick(t, seed + i) * 0.5 * sw));
    } else if (scene === 'arearea' || scene === 'night' || scene === 'shore') {
      const col = scene === 'arearea' ? C.rustD : scene === 'night' ? '#4F7E8A' : '#2F5A3A';
      const xs = xsFor(shape, wide ? 2 : 1, r), L = /^low|frieze/.test(shape) ? 330 : 470;
      xs.forEach((x, i) => put(g, frond(seed + 40 + i, Math.round(L + r() * 60), col), x, ry + 30, (i % 2 ? 0.28 : -0.28) + 0.05 * Math.sin(t * 1.0 + i) + kick(t, seed + i) * sw));
      if (scene === 'shore') {
        // crests roll along the lagoon band (exact period, so they never jump) and swell on downbeats
        const per = 520, sp = 34;
        for (let i = -1; i < 5; i++) { const x = ((i * per + t * sp + seed * 37) % (per * 5) + per * 5) % (per * 5) - per; const y = 420 + Math.sin(i * 2.1) * 18;
          put(g, crest(seed + (i & 3), 150 + ((i * 37) % 40)), x, y, 0, 1 + 0.06 * M.pulse(t, DOWNS, 6)); }
      }
    }
  }
  // at most three large tiare per plate: one already open, the others open on the beats after the plate began
  function flowers(g, scene, shape, t, t0, seed, hot) {
    if (scene === 'yellow' || scene === 'sun') return;
    const max = hot ? 3 : 2, [x0, y0, x1, y1] = FREE[shape], rr = M.rng(seed + 5), bs = BEATS.filter((b) => b >= t0 - 0.01).slice(0, max), n = cnt(bs, -1, t);
    const fy = Math.min(y1 - 70, rootY(scene, shape) + (/^low|frieze/.test(shape) ? -60 : 50));
    for (let i = 0; i < max; i++) {
      const x = lerp(x0 + 90, x1 - 90, (i + 0.3 + rr() * 0.4) / max), y = fy - rr() * 50, R0 = Math.round(48 + rr() * 14), rot = rr() * TAU;
      const col = scene === 'night' ? '#BFD4D0' : C.cream;
      if (i === 0) { put(g, flower(seed + i, R0, col), x, y, rot); continue; }
      if (i - 1 >= n) continue;
      const lt = t - bs[i - 1], sc = M.ease.outBack(clamp(lt / 0.26));
      put(g, flower(seed + i, R0, col), x, y, rot + (1 - sc) * 0.6, Math.max(0.01, sc));
    }
  }

  // ---------- painted lettering: cream paint with its own brush streaks, stroked on in one pull ----------
  const WC = {};
  function word(str, size, col, italic) {
    const k = str + '|' + size + '|' + col + (italic ? 'i' : ''); if (WC[k]) return WC[k];
    const o = { size, family: D, weight: italic ? 600 : 700, style: italic ? 'italic' : 'normal' };
    const tw = M.measure(mk(4, 4).getContext('2d'), str, o), pad = Math.round(size * 0.2) + 6, w = tw + pad * 2, h = size * 1.45 + pad;
    const cv = mk(w, h, (g) => { M.text(g, str, pad, pad + size * 0.98, { ...o, color: col }); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.75; g.fillStyle = pat(g, col, -0.15); g.fillRect(0, 0, w, h); });
    return (WC[k] = { cv, ox: pad, oy: pad + size * 0.98, w: tw });
  }
  const LC = {};
  function layout(key, g, words, maxW, maxH, sizes, align = 'left', italic = false) {
    if (LC[key]) return LC[key];
    let best;
    // the tuned sizes first; when long text fits none of them, keep stepping down to a readable floor (64 px)
    // and allow more rows, so text always wraps inside its mass instead of spilling past it
    const all = sizes.slice(); for (let z = Math.round(sizes[sizes.length - 1] * 0.9); z >= 64; z = Math.round(z * 0.9)) all.push(z);
    if (all[all.length - 1] > 64) all.push(64);
    for (let i = 0; i < all.length; i++) {
      const s = all[i], extra = i >= sizes.length;
      const L = M.layoutWords(g, words, { size: s, family: D, weight: italic ? 600 : 700, style: italic ? 'italic' : 'normal', maxW, lineH: 1.1, align });
      const wd = Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x));
      best = { L, s, w: wd, h: (L.rows - 1) * s * 1.1 + s * 0.82 };
      if (best.h <= maxH && wd <= maxW + 1 && (L.rows <= 4 || extra)) break;
    }
    return (LC[key] = best);
  }
  // each word is painted on its own timestamp: the brush pulls across it left to right in 0.15 s; unsung words wait as a 14% ghost
  function paint(g, T, ox, oy, t, o = {}) {
    for (const w of T.L) {
      const hero = !o.plain && M.hero(w.w);
      const col = hero ? (o.hero || C.chrome) : (o.color || C.cream);
      const s = word(w.w, T.s, col, o.italic);
      const x = Math.round(ox + w.x - s.ox + (o.stair || 0) * (w.row || 0)), y = Math.round(oy + w.y - s.oy);
      const lt = t - ((w.s ?? -9) - 0.06);
      const a = o.alpha ?? 1;
      if (lt < 0) { g.save(); g.globalAlpha = (o.ghost ?? 0.14) * a; g.drawImage(s.cv, x, y); g.restore(); continue; }
      const p = M.ease.outCubic ? M.ease.outCubic(clamp(lt / 0.15)) : M.ease.outQuint(clamp(lt / 0.15));
      g.save(); g.globalAlpha = a;
      if (p < 1) {
        const cw = Math.max(1, s.cv.width * p);
        g.globalAlpha = 0.14 * a; g.drawImage(s.cv, x, y); g.globalAlpha = a;
        g.drawImage(s.cv, 0, 0, cw, s.cv.height, x, y, cw, s.cv.height);
        // the loaded brush tip: a short stroke of the same paint riding the edge
        g.fillStyle = col; g.globalAlpha = 0.5 * a * (1 - p); g.fillRect(x + cw - 6, y + s.oy - T.s * 0.72, 10, T.s * 0.8);
      } else g.drawImage(s.cv, x, y);
      g.restore();
    }
  }
  function label(g, str, x, y, size, col, align = 'left', a = 1) { if (a <= 0) return; g.save(); g.globalAlpha = a; M.text(g, str, x, y, { size, family: D, weight: 600, style: 'italic', color: col, align }); g.restore(); }

  // ---------- the chrome-yellow cartouche (Gauguin's painted title panel) ----------
  const CC = {};
  function cartouche(key, w, h) {
    if (CC[key]) return CC[key];
    const r = M.rng(key.length * 19 + Math.round(w)), j = () => (r() - 0.5) * 18;
    const p = smooth([[0 + j(), 6], [w * 0.25, j()], [w * 0.75, j()], [w + j(), 4], [w + 6, h * 0.5], [w + j(), h - 4], [w * 0.7, h + j()], [w * 0.3, h + j()], [j(), h - 6], [-6, h * 0.5]]);
    const cv = mk(w + 60, h + 60, (g) => { g.translate(30, 30); field(g, p, C.chrome, -0.35, 8, key.length, C.ultra); });
    return (CC[key] = { cv, w, h });
  }
  function putCart(g, cr, x, y, p = 1) {   // painted in along a diagonal (the same brush direction as the field)
    if (p <= 0) return;
    if (p >= 1) { g.drawImage(cr.cv, x - 30, y - 30); return; }
    g.save(); const e = p * (cr.w + 400) - 200; g.beginPath(); g.moveTo(x - 40, y - 40); g.lineTo(x + e + 200, y - 40); g.lineTo(x + e - 100, y + cr.h + 40); g.lineTo(x - 40, y + cr.h + 40); g.closePath(); g.clip();
    g.drawImage(cr.cv, x - 30, y - 30); g.restore();
  }

  // ---------- section plan ----------
  const SEC = {
    verse: ['shore', 'arearea', 'yellow'],
    pre: ['yellow', 'arearea', 'vision'],
    chorus: ['vision', 'arearea', 'vision', 'yellow', 'vision', 'shore'],
    call: ['sun'],
    bridge: ['night', 'night', 'vision'],
    outro: ['shore', 'vision', 'night'],
  };
  // composition by section: verses use the full-height side mass or the low mass, the pre-chorus starts to tilt,
  // the chorus is the Vision cut (one diagonal slicing the frame), the bridge is the Where-Do-We-Come-From frieze
  function shapeFor(sec, k, ci, long) {
    const j = (k + ci) % 2;
    if (sec === 'chorus') return j ? 'slashR' : 'slash';
    if (sec === 'bridge') return 'frieze';
    if (sec === 'outro') return ['slashR', 'frieze', 'slash'][(k + ci) % 3];
    if (sec === 'pre') return long ? (j ? 'lowR' : 'low') : (j ? 'slashR' : 'slash');
    if (sec === 'call') return 'low';
    return long ? (j ? 'lowR' : 'low') : j ? 'right' : 'left';
  }
  function lineSpec(cue, k) {
    const line = cue.lines[k], ci = CUES.indexOf(cue), seed = ci * 17 + k * 5 + 1, list = SEC[cue.section] || SEC.verse;
    let scene = list[(k + ci) % list.length];
    const long = line.text.length > 26 || cue.hero;
    const shape = shapeFor(cue.section, k, ci, long);
    if (shape === 'frieze' && scene === 'shore') scene = 'night';
    const cap = capOver(line.t0 - 0.3, line.t1 + 0.3);
    return { line, seed, scene, shape, cap, ci };
  }
  function drawLine(g, cue, k, t, c, ta = 1, ghost = 0.14) {
    const S = lineSpec(cue, k); if (!S.line) return;
    const hot = cue.section === 'chorus' || cue.section === 'outro';
    const mc = scenePaint(g, S.scene, S.shape, t, k === 0 ? cue.t0 : S.line.t0 - 0.3, S.seed, c, hot);
    if (ta <= 0) return;
    const TA = TAS[S.shape].slice(); if (S.cap) TA[3] = Math.min(TA[3], H - 250);
    const maxW = TA[2] - TA[0], maxH = TA[3] - TA[1];
    const sizes = cue.hero ? [196, 176, 160, 146, 132, 120, 112] : [164, 150, 136, 124, 114];
    const st = STAIR[S.shape] || 0;
    const T = layout(S.line.text + '|' + S.shape + S.cap, g, S.line.words, maxW - Math.abs(st) * 1.5, maxH, sizes, 'left');
    const oy = TA[1] + (maxH - T.h) * 0.5 + T.s * 0.8;
    const ox = st < 0 ? TA[0] - st * (T.L.rows - 1) : TA[0];
    const tn = TONE(mc); paint(g, T, ox, oy, t, { color: tn.txt, hero: tn.hero, stair: st, alpha: ta, ghost });
  }
  // a new plate is laid in along the picture's diagonal with its own dark contour on the seam
  function diagWipe(g, p, dir, drawNew) {
    const sl = 420, e = p * (W + sl + 120) - 60;
    const pts = dir > 0 ? [[-40, -40], [e + sl, -40], [e, H + 40], [-40, H + 40]] : [[W + 40, -40], [W - e - sl, -40], [W - e, H + 40], [W + 40, H + 40]];
    const cp = new Path2D(); pts.forEach((q, i) => i ? cp.lineTo(q[0], q[1]) : cp.moveTo(q[0], q[1])); cp.closePath();
    g.save(); g.clip(cp); drawNew(); g.restore();
    const seam = new Path2D(); seam.moveTo(pts[1][0], pts[1][1]); seam.lineTo(pts[2][0], pts[2][1]);
    contour(g, seam, 12, 5);
  }

  // the facts grid: four tilted fields meeting at one off-centre cross (as tuned); other counts get the same leaning
  // seams on one row (up to three) or two rows, the upper row one wider when the count is odd
  const QUAD4 = [[[-60, -60], [990, -60], [960, 548], [-60, 572]], [[990, -60], [W + 60, -60], [W + 60, 520], [960, 548]], [[-60, 572], [960, 548], [930, H + 60], [-60, H + 60]], [[960, 548], [W + 60, 520], [W + 60, H + 60], [930, H + 60]]];
  const QC = {};
  function factQuads(n) {
    if (n === 4) return QUAD4;
    if (QC[n]) return QC[n];
    const T0 = -60, B0 = H + 60, split = (x) => 572 - 52 * (x + 60) / (W + 120);
    const rows = n <= 3 ? [n] : [Math.ceil(n / 2), n - Math.ceil(n / 2)];
    const out = [];
    rows.forEach((m, r) => {
      const seam = (i, y) => i === 0 ? -60 : i === m ? W + 60 : (W * i / m) + 30 - 60 * (y - T0) / (B0 - T0);
      for (let i = 0; i < m; i++) {
        const xa = seam(i, 0), xb = seam(i + 1, 0);
        const yT = (x) => rows.length === 1 || r === 0 ? T0 : split(x), yB = (x) => rows.length === 1 || r === 1 ? B0 : split(x);
        const a = [seam(i, yT(xa)), yT(xa)], b = [seam(i + 1, yT(xb)), yT(xb)], c = [seam(i + 1, yB(xb)), yB(xb)], d = [seam(i, yB(xa)), yB(xa)];
        out.push([a, b, c, d]);
      }
    });
    return (QC[n] = out);
  }

  window.STYLE = {
    name: 'eragauguin',
    fonts: [`700 100px "${D}"`, `italic 600 40px "${D}"`],
    bg(g, c) {
      // before the first cue: the opening plate already lettered with the film's name, never an empty mass
      if (c && c.t < FIRST_T0 && NAME) { window.STYLE.cues.title(g, { type: 'title', t0: 0, t1: FIRST_T0, text: NAME }, { ...c, lt: c.t, dur: Math.max(FIRST_T0, 0.4) }); return; }
      const P = plate('vision', 'low'); g.drawImage(P.bg, 0, 0); g.drawImage(P.mass.cv, P.mass.x0, P.mass.y0);
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c, first = cue.t0 < 0.05, scene = first ? 'vision' : 'night', shape = first ? 'low' : 'frieze';
        const seed = first ? 3 : 11;
        const mc = scenePaint(g, scene, shape, t, first ? -3 : cue.t0, seed, c, false);
        const TA = TAS[shape], out = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
        const words = cue.text.split(' ').map((w, i) => ({ w, s: (first ? -1.5 : cue.t0 + 0.3) + i * 0.18 }));
        const subL = cue.sub ? M.wrap(g, cue.sub, TA[2] - TA[0], { size: 46, family: D, weight: 600, style: 'italic' }).slice(0, 2) : [];
        const ky = TA[1] + (first ? 40 : 10), roomH = Math.min(280, H - MG - ky - 26 - (subL.length ? 92 + (subL.length - 1) * 56 : 0));
        const T = layout('title' + cue.text + roomH, g, words, TA[2] - TA[0], roomH, [200, 184, 168, 152, 140, 128], 'left');
        const ty = ky + 26 + T.s * 0.82;
        const a = 1 - out, tn = TONE(mc);
        label(g, cue.kicker, TA[0], ky, 46, tn.hero, 'left', clamp((first ? 1 : lt - 0.05) / 0.2) * a);
        paint(g, T, TA[0], ty, t, { plain: true, alpha: a, color: tn.txt });
        subL.forEach((l, i) => label(g, l, TA[0], ty + T.h - T.s * 0.82 + 92 + i * 56, 46, tn.sub, 'left', clamp((first ? 1 : lt - 0.7) / 0.2) * a));
      },

      lyric(g, cue, c) {
        const { t } = c;
        // a line's plate is laid in 0.3 s before its first word, but never before the outgoing line's last word is sung
        const ST = (i) => i === 0 ? -1e9 : Math.max(cue.lines[i].t0 - 0.3, cue.lines[i - 1].t1 ?? -1e9);
        let li = 0; cue.lines.forEach((l, i) => { if (ST(i) <= t) li = i; });
        const p = li === 0 ? 1 : M.ease.outQuint(clamp((t - ST(li)) / 0.34));
        if (p >= 1) { drawLine(g, cue, li, t, c); return; }
        // the outgoing line stays fully painted under the advancing plate until the seam has passed over it
        drawLine(g, cue, li - 1, t, c, 1);
        diagWipe(g, p, li % 2 ? 1 : -1, () => drawLine(g, cue, li, t, c, 1, 0.14 * p * p));
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c, ci = CUES.indexOf(cue), seed = ci * 11 + 2;
        const call = cue === CALL;
        const scenes = ['arearea', 'vision', 'yellow', 'shore', 'night', 'vision'];
        const scene = call ? 'sun' : scenes[ci % scenes.length];
        const mc = scenePaint(g, scene, 'low', t, cue.t0, seed, c, call);
        const out = M.ease.inExpo(M.map(lt, dur - 0.2, dur)), a = 1 - out;
        // corner cartouche with the claim, painted in along the diagonal
        const words = cue.big.split(' ').map((w, i) => ({ w, s: cue.t0 + 0.28 + i * 0.16 }));
        const T = layout('fact' + cue.big, g, words, 1300, 230, [230, 210, 190, 170, 150], 'left');
        const kh = cue.kicker ? 64 : 0, cw = Math.max(640, Math.round(T.w + 170)), ch = Math.round(T.h + kh + 110);
        const cr = cartouche('f' + ci + cue.big, cw, ch), cx = MG + 14, cy = MG + 26;
        g.save(); g.globalAlpha = a; putCart(g, cr, cx, cy - out * 30, M.ease.outQuint(clamp(lt / 0.3))); g.restore();
        if (lt > 0.12) {
          if (cue.kicker) label(g, cue.kicker, cx + 80, cy + 82 - out * 30, 46, C.ink, 'left', clamp((lt - 0.15) / 0.15) * a);
          paint(g, T, cx + 85, cy + kh + 50 + T.s * 0.8 - out * 30, t, { color: C.ink, plain: true, alpha: a, ghost: 0 });
        }
        const lines = M.wrap(g, cue.label, 1560, { size: 64, family: D, weight: 600, style: 'italic' }).slice(0, 2);
        const ly = Math.max(640, cy + ch + 150);
        const tn = TONE(mc);
        lines.forEach((l, i) => label(g, l, MG + 70, ly + i * 80, 64, tn.txt, 'left', clamp((lt - 0.55 - i * 0.12) / 0.18) * a));
        if (cue.note) label(g, cue.note, MG + 70, ly + lines.length * 80 + 30, 46, call ? tn.hero : tn.sub, 'left', clamp((lt - 0.85) / 0.18) * a);
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c, ci = CUES.indexOf(cue);
        const out = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
        scenePaint(g, 'arearea', 'none', t, cue.t0, 41, c, true);
        // four outlined dark fields, each laid in on its item, tilted like the stacked grounds
        const cols = [C.ink, C.violetD, C.greenD, '#4A1E14'];
        const Q = factQuads(cue.items.length), KY = cue.items.length <= 3 ? MG + 40 : 548, capB = capOver(cue.t0, cue.t1) ? H - 230 : H - MG;
        cue.items.forEach((it, k) => {
          if (t < it.t - 0.05) return;
          const l2 = t - (it.t - 0.05), p = M.ease.outQuint(clamp(l2 / 0.26));
          const path = smooth(Q[k]);
          const xs = Q[k].map((q) => q[0]), ys = Q[k].map((q) => q[1]), bx0 = Math.max(MG, Math.min(...xs) + MG), bx1 = Math.min(W - MG, Math.max(...xs) - MG), by0 = Math.max(MG, Math.min(...ys) + 70), by1 = Math.min(capB, Math.max(...ys) - 70);
          g.save();
          if (p < 1) { const e = p * 1500 - 200, x0 = Math.min(...xs); const cp = new Path2D(); cp.moveTo(x0 - 60, -80); cp.lineTo(x0 + e + 300, -80); cp.lineTo(x0 + e, H + 80); cp.lineTo(x0 - 60, H + 80); cp.closePath(); g.clip(cp); }
          field(g, path, cols[k % 4], [-0.2, 1.3, -1.1, 0.35][k % 4], 10, 60 + k);
          g.restore();
          const cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2;
          const T = layout('fs' + it.big + '|' + Q.length, g, [{ w: it.big, s: it.t }], bx1 - bx0 - 40, 200, [170, 156, 140, 126, 114], 'center');
          paint(g, T, cx, cy + 20, t, { color: C.chrome, plain: true, alpha: 1 - out, ghost: 0 });
          M.wrap(g, it.label || '', bx1 - bx0 - 20, { size: 56, family: D, weight: 600, style: 'italic' }).slice(0, 2)
            .forEach((l, i) => label(g, l, cx, cy + 120 + i * 64, 56, C.cream, 'center', clamp((l2 - 0.12) / 0.14) * (1 - out)));
        });
        if (cue.kicker) {
          const kw = Math.round(M.measure(g, cue.kicker, { size: 46, family: D, weight: 600, style: 'italic' }) + 90), cr = cartouche('fk' + ci, kw, 84);
          putCart(g, cr, W / 2 - kw / 2, KY - 42, M.ease.outQuint(clamp(lt / 0.25)) * (1 - out));
          label(g, cue.kicker, W / 2, KY + 16, 46, C.ink, 'center', clamp((lt - 0.1) / 0.15) * (1 - out));
        }
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const inn = M.ease.outQuint(clamp(lt / 0.25)), out = M.ease.inExpo(M.map(lt, dur - 0.16, dur));
        const size = 44, tw = M.measure(g, cue.text, { size, family: D, weight: 600, style: 'italic' }), w = Math.round(tw + 80);
        const cr = cartouche('cap' + cue.t0, w, 78), x = MG, y = H - MG - 78;
        g.save(); g.globalAlpha = 1 - out; putCart(g, cr, x, y, inn); g.restore();
        label(g, cue.text, x + 40, y + 53, size, C.ink, 'left', clamp((lt - 0.12) / 0.15) * (1 - out));
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        scenePaint(g, 'night', 'cta', t, cue.t0, 91, c, false);
        const TA = TAS.cta, maxW = TA[2] - TA[0];
        const ctaText = cue.text || cue.date ? cue.text : NAME;
        const Ls = String(ctaText || '').split('|').map((x) => x.trim()).filter(Boolean).map((l, i) =>
          layout('cta' + l, g, l.split(' ').map((w, j) => ({ w, s: cue.t0 + 0.35 + i * 0.4 + j * 0.16 })), maxW, 150, [168, 156, 144, 132, 120, 110], 'left'));
        const Td = cue.date ? layout('ctad' + cue.date, g, cue.date.split(' ').map((w, j) => ({ w, s: cue.t0 + 1.3 + j * 0.15 })), maxW, 110, [112, 104, 96, 88], 'left') : null;
        const subs = cue.sub ? M.wrap(g, cue.sub, maxW, { size: 40, family: D, weight: 600, style: 'italic' }).slice(0, 3) : [];
        // block height as laid out below; a sparse card (just a name) sits at the optical centre of its mass, not in the corner
        const bh = 110 + Ls.reduce((a, T) => a + T.h + T.s * 0.26, 0) + (Td ? 30 + Td.h + Td.s * 0.18 : 0) + (subs.length ? 70 + (subs.length - 1) * 52 : 0);
        const room = TA[3] - TA[1], dy = bh < room * 0.45 ? Math.round((room - bh) * 0.42) : 0;
        if (cue.kicker) label(g, cue.kicker, TA[0], TA[1] + dy + 50, 40, C.bonnet, 'left', clamp((lt - 0.1) / 0.2));
        let y = TA[1] + dy + 110;
        Ls.forEach((T) => { paint(g, T, TA[0], y + T.s * 0.8, t, { plain: true }); y += T.h + T.s * 0.26; });
        if (Td) { paint(g, Td, TA[0], y + 30 + Td.s * 0.8, t, { color: C.chrome, plain: true }); y += 30 + Td.h + Td.s * 0.18; }
        subs.forEach((l, i) => label(g, l, TA[0], y + 70 + i * 52, 40, C.cream, 'left', clamp((lt - 1.9 - i * 0.15) / 0.2)));
      },
    },
    post(g) {
      // jute canvas and thin matte paint: one cached multiply pass
      g.drawImage(JUTE, 0, 0);
    },
  };
})();
