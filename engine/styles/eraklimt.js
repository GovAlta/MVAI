/* STYLE: eraklimt — Vienna Secession "golden period" (Klimt, 1907-1911): gold leaf, flat ornament, a flower carpet.
 * Ported from the huashu-art-motion recipe 18_klimt (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf).
 * Kept from the recipe and its scene code: the per-pixel gold leaf (fbm mottle + horizontal brush drag + grain, ramped
 * through dark -> mid -> light gold), the 96 px leaf seams, the Kiss-wall multiply mottle with scattered gold and dark
 * dust, the four-point gold-dust stars and their upward drift, the falling, flipping leaf flakes, the uniform diagonal
 * sheen band (520 px, alpha .24, transform(1,0,-.45,1), 1.15 s), the robe vocabulary (tri-colour concentric discs, gold
 * spirals on brown discs that turn, Horus-like eyes that blink in turns, white dot clusters with a red heart, vertical
 * black/ivory rectangles with gold rims), the 3 px dark contour around flat gold forms, the Wiener Werkstaette black/ivory
 * checker, and the concentric-flower meadow that nods. The girl, the cat, the window, the table and the cup are not
 * ported. Helpers (perlin noise, fbm, particles, cached canvases) are re-implemented inside this IIFE.
 * Composition rule: one tall, densely patterned gold mantle stands against a quiet gold field; the words are inscribed on
 * the quiet field beside it (on the Kiss halo in choruses), and a flower carpet runs along the foot.
 * Accent (one meaning): the black lacquer plaque with ivory letters marks the sung hero word and the date.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const C = { ink: '#1d140c', ivory: '#f4efe2', black: '#141010', gold: '#d6a845', goldHi: '#f2cf6a', brown: '#3a2410',
    red: '#c03a2a', blue: '#2a4a9a', purple: '#6a3a8a', green: '#2a7a5a', grass: '#2c4a2a' };
  const D = 'Cormorant Garamond', N = 'Archivo Narrow';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const FACTS = CUES.filter((c) => c.type === 'fact');
  // the closing fact (the date / deadline card): last of several facts, carrying a number
  const isDate = (cue) => FACTS.length > 1 && cue === FACTS[FACTS.length - 1] && /\d/.test(cue.big || '');
  const TITLES = CUES.filter((c) => c.type === 'title');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }

  // ---------- noise (perlin 2D + fbm, seeded; after lib/paint.js) ----------
  const perm = new Uint8Array(512);
  { const r = M.rng(1337), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const grad = (h, x, y) => { const u = (h & 1) ? x : -x, v = (h & 2) ? y : -y; return (h & 4) ? u + v * 0.5 : u * 0.5 + v; };
  function noise(x, y) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
    const u = fade(x), v = fade(y), a = perm[X] + Y, b = perm[X + 1] + Y;
    return lerp(lerp(grad(perm[a], x, y), grad(perm[b], x - 1, y), u), lerp(grad(perm[a + 1], x, y - 1), grad(perm[b + 1], x - 1, y - 1), u), v);
  }
  const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise(x * f, y * f); a *= 0.5; f *= 2; } return s; };

  // ---------- medium 1: gold leaf (per pixel, once, at half resolution) ----------
  const HW = 960, HH = 540;
  const FIELD = (() => { const f = new Float32Array(HW * HH), r = M.rng(19);
    for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) { const X = x * 2, Y = y * 2;
      f[y * HW + x] = clamp(0.5 + fbm(X * 0.004 + 3, Y * 0.004, 4) * 0.55 + noise(X * 0.003, Y * 0.08) * 0.45 * 0.5 + (r() - 0.5) * 0.1); }
    return f; })();
  const MOTT = (() => { const f = new Float32Array(240 * 135); for (let y = 0; y < 135; y++) for (let x = 0; x < 240; x++) f[y * 240 + x] = fbm(x * 0.048 + 9, y * 0.048, 4); return f; })();
  function leaf(lo, mi, hi, o = {}) {
    return mk(W, H, (g) => {
      const half = mk(HW, HH, (h) => { const im = h.createImageData(HW, HH), d = im.data;
        for (let i = 0; i < HW * HH; i++) { const v = FIELD[i]; const c = v < 0.5 ? mix(lo, mi, v * 2) : mix(mi, hi, (v - 0.5) * 2); d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
        h.putImageData(im, 0, 0); });
      g.drawImage(half, 0, 0, W, H);
      if (o.mott) { // the Kiss wall: brown-gold blotches (multiply)
        const m = mk(240, 135, (h) => { const im = h.createImageData(240, 135), d = im.data; for (let i = 0; i < 240 * 135; i++) { const v = clamp(0.8 + MOTT[i] * 0.45); d[i * 4] = 255 * v; d[i * 4 + 1] = 235 * v; d[i * 4 + 2] = 190 * v; d[i * 4 + 3] = 255; } h.putImageData(im, 0, 0); });
        g.globalCompositeOperation = 'multiply'; g.drawImage(m, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
      }
      if (o.seams !== false) { g.strokeStyle = o.seamCol || 'rgba(90,55,10,.16)'; g.lineWidth = 1;
        for (let y = 0; y < H; y += 96) for (let x = (y / 96 % 2) * 48 - 48; x < W; x += 96) g.strokeRect(x + 0.5, y + 0.5, 96, 96); }
      const r = M.rng(o.seed || 23), n = o.dust || 7000;
      for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, s = 0.6 + r() * 2.2; g.fillStyle = r() < (o.light ?? 0.7) ? `rgba(250,226,140,${0.25 + r() * 0.5})` : `rgba(70,40,10,${0.15 + r() * 0.3})`; g.fillRect(x, y, s, s); }
      if (o.tool) { // medium 2: tooled gesso spirals pressed into the leaf (dark groove + light ridge)
        const rr = M.rng(o.seed + 5);
        for (let i = 0; i < o.tool; i++) { const x = rr() * W, y = rr() * H, R = 18 + rr() * 34, rot = rr() * TAU;
          spiral(g, x + 1, y + 1.2, R, rot, 'rgba(90,55,10,.20)', 1.6); spiral(g, x, y, R, rot, 'rgba(255,240,180,.22)', 1.2); }
      }
    });
  }
  // spiral path (after the scene's spiral(): 5.2 pi of arc, radius grows linearly)
  function spiral(g, x, y, R, rot, col, lw = 2.2, turns = 5.2) {
    g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath();
    const end = Math.PI * turns; for (let a = 0; a < end; a += 0.22) { const rr = R * a / end, px = x + Math.cos(a + rot) * rr, py = y + Math.sin(a + rot) * rr; a ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke();
  }
  // grounds: bright leaf (Adele), olive Kiss wall, pale cartoon paper (Stoclet), night (call)
  const LEAF = leaf([184, 138, 52], [214, 168, 72], [248, 222, 140], { seed: 23, tool: 46 });
  const KISS = leaf([92, 70, 30], [138, 110, 56], [190, 160, 86], { seed: 29, mott: true, dust: 9000 });
  const PALE = leaf([200, 178, 134], [221, 199, 156], [238, 223, 188], { seed: 31, dust: 2500, light: 0.35, seamCol: 'rgba(110,90,50,.10)' });
  const NIGHT = leaf([22, 15, 9], [40, 28, 15], [66, 46, 22], { seed: 37, dust: 5000, light: 0.85, seamCol: 'rgba(214,168,69,.06)', tool: 30 });
  // fine oil-on-gesso mottle used to break up every flat painted motif
  const PAINTM = mk(240, 135, (h) => { const im = h.createImageData(240, 135), d = im.data; for (let i = 0; i < 240 * 135; i++) { const v = clamp(0.86 + MOTT[(i * 7) % (240 * 135)] * 0.35); d[i * 4] = 255 * v; d[i * 4 + 1] = 245 * v; d[i * 4 + 2] = 225 * v; d[i * 4 + 3] = 255; } h.putImageData(im, 0, 0); });

  // ---------- medium 3: flat paint with an uneven dark contour ----------
  function wob(g, x, y, r, seed) { g.beginPath(); const n = Math.max(14, (r * 0.9) | 0);
    for (let i = 0; i <= n; i++) { const a = i / n * TAU, k = 1 + 0.045 * Math.sin(a * 3 + seed) + 0.025 * Math.sin(a * 5 + seed * 2.3), px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * k; i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.closePath(); }
  function contour(g, lw = 2.2) { g.strokeStyle = 'rgba(29,20,12,.85)'; g.lineWidth = lw; g.stroke(); g.save(); g.translate(0.9, 1.1); g.strokeStyle = 'rgba(29,20,12,.35)'; g.lineWidth = lw * 0.8; g.stroke(); g.restore(); }
  const RINGS = [['#c03a2a', '#f4efe2', '#2a4a9a'], ['#2a4a9a', '#d6a845', '#c03a2a'], ['#6a3a8a', '#f4efe2', '#d6a845'], ['#f4efe2', '#2a7a5a', '#141010']];
  function rings(g, x, y, R, k, seed) { RINGS[k % RINGS.length].forEach((col, j) => { const dx = j ? Math.sin(seed * 7.1 + j) * R * 0.07 : 0, dy = j ? Math.cos(seed * 5.3 + j) * R * 0.07 : 0; g.fillStyle = col; wob(g, x + dx, y + dy, R * (1 - j * 0.3), seed + j); g.fill(); if (!j) contour(g, 1.8); }); }
  function dots(g, x, y, s) { g.fillStyle = C.ivory; for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(x + Math.cos(j * 1.26) * 9 * s, y + Math.sin(j * 1.26) * 9 * s, 3.2 * s, 0, TAU); g.fill(); } g.fillStyle = C.red; g.beginPath(); g.arc(x, y, 4 * s, 0, TAU); g.fill(); }
  function eye(g, x, y, L, open, iris) {
    const h = L * 0.42 * open;
    g.fillStyle = '#f6f0e0'; g.strokeStyle = C.ink; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(x - L / 2, y); g.quadraticCurveTo(x, y - h * 2, x + L / 2, y); g.quadraticCurveTo(x, y + h * 2, x - L / 2, y); g.closePath(); g.fill(); g.stroke();
    if (open > 0.25) { g.save(); g.clip(); g.fillStyle = iris; g.beginPath(); g.arc(x, y, L * 0.22, 0, TAU); g.fill(); g.fillStyle = C.ink; g.beginPath(); g.arc(x, y, L * 0.1, 0, TAU); g.fill(); g.restore(); }
    g.beginPath(); g.moveTo(x - L / 2 - 4, y); g.quadraticCurveTo(x, y - L * 0.84 - 3, x + L / 2 + 4, y); g.stroke();
  }
  function rectMotif(g, x, y, w, h, dark, r) {
    g.fillStyle = dark ? C.black : C.ivory; g.fillRect(x, y, w, h);
    if (r() < 0.45) { g.fillStyle = dark ? C.ivory : C.black; const s = Math.max(4, w * 0.22); for (let yy = y + s * 0.6; yy < y + h - s; yy += s * 1.8) g.fillRect(x + w / 2 - s / 2, yy, s, s); }
    g.strokeStyle = C.gold; g.lineWidth = 2.4; g.strokeRect(x, y, w, h); g.strokeStyle = 'rgba(29,20,12,.6)'; g.lineWidth = 1; g.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3);
  }
  function checker(g, x, y, w, h, s) { for (let yy = 0; yy < h; yy += s) for (let xx = 0; xx < w; xx += s) { g.fillStyle = (((xx / s) | 0) + ((yy / s) | 0)) % 2 ? C.black : C.ivory; g.fillRect(x + xx, y + yy, Math.min(s, w - xx), Math.min(s, h - yy)); } }

  // ---------- mantle patterns (each cached once; spirals and eyes are animated on top) ----------
  const MW = 660;
  const ANIM = {};
  function mantle(kind, seed) {
    const r = M.rng(seed), A = (ANIM[kind] = { spir: [], eyes: [] });
    return mk(MW, H, (g) => {
      if (kind === 'dark') { g.fillStyle = '#120c07'; g.fillRect(0, 0, MW, H); g.globalAlpha = 0.35; g.drawImage(NIGHT, 600, 0, MW, H, 0, 0, MW, H); g.globalAlpha = 1; } else g.drawImage(LEAF, 600, 0, MW, H, 0, 0, MW, H);
      const N0 = kind === 'his' ? 0 : 1;
      if (kind === 'his') { // the man's mantle: vertical black/ivory rectangles, some with inner squares; a few spirals
        for (let y = 20; y < H; y += 58) for (let x = 4; x < MW - 10; x += 32) { if (r() < 0.07) continue; const w = 13 + r() * 14, h = 40 + r() * 56; rectMotif(g, x + r() * 6, y + r() * 14, w, h, r() < 0.55, r); }
        for (let i = 0; i < 160; i++) { const x = r() * MW, y = r() * H; g.fillStyle = r() < 0.5 ? C.goldHi : '#a8782a'; g.fillRect(x, y, 5 + r() * 5, 5 + r() * 5); }
        for (let i = 0; i < 20; i++) { const x = 40 + r() * (MW - 80), y = 120 + r() * 800; g.fillStyle = C.brown; wob(g, x, y, 22, i); g.fill(); contour(g, 1.6); A.spir.push([x, y, 19, i % 2 ? 1 : -1]); }
      } else if (kind === 'hers') { // the woman's mantle: concentric discs, gold spirals, dot clusters, flowers lower down
        for (let i = 0; i < 240; i++) spiral(g, r() * MW, r() * H, 10 + r() * 14, r() * TAU, 'rgba(120,80,20,.7)', 1.6);
        for (let i = 0; i < 640; i++) { const x = 6 + r() * (MW - 12), y = 10 + r() * (H - 20), k = r();
          if (k < 0.36) rings(g, x, y, 9 + r() * 13, i, i * 3);
          else if (k < 0.5) { g.fillStyle = C.brown; wob(g, x, y, 15 + r() * 4, i); g.fill(); contour(g, 1.4); if (A.spir.length < 44) A.spir.push([x, y, 13, i % 2 ? 1 : -1]); }
          else if (k < 0.86) dots(g, x, y, 0.9 + r() * 0.5);
          else { g.fillStyle = ['#e08aa0', '#8a4ab0', '#3a5ab0', '#d8402a'][i % 4]; for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(x + Math.cos(j * 1.256) * 9, y + Math.sin(j * 1.256) * 9, 7, 0, TAU); g.fill(); } g.fillStyle = '#f4d65a'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
        }
      } else if (kind === 'adele') { // Adele's dress: eyes in almond frames, small gold squares, checker tiles, spiral bands
        for (let y = 30; y < H; y += 46) for (let x = 14; x < MW; x += 42) { const k = r(), jx = x + (r() - 0.5) * 10, jy = y + (r() - 0.5) * 8;
          if (k < 0.26) { const L = 26 + r() * 8; eye(g, jx, jy, L, 1, ['#2a4a9a', '#2a7a5a', '#8a2a2a'][(x + y) % 3]); A.eyes.push([jx, jy, L]); }
          else if (k < 0.48) { g.fillStyle = r() < 0.5 ? C.black : '#a8782a'; g.fillRect(jx - 12, jy - 12, 24, 24); g.strokeStyle = C.goldHi; g.lineWidth = 2; g.strokeRect(jx - 8, jy - 8, 16, 16); }
          else if (k < 0.6) checker(g, jx - 15, jy - 15, 30, 30, 7.5);
          else if (k < 0.9) spiral(g, jx, jy, 15, r() * TAU, 'rgba(120,80,20,.85)', 2);
          else dots(g, jx, jy, 0.8);
        }
      } else { // dark: Beethoven-frieze night, gold spirals and dot clusters on brown-black
        for (let i = 0; i < 720; i++) { const x = 10 + r() * (MW - 20), y = 10 + r() * (H - 20), k = r();
          if (k < 0.2) { if (A.spir.length < 46) A.spir.push([x, y, 20 + r() * 10, i % 2 ? 1 : -1]); else spiral(g, x, y, 18, r() * TAU, 'rgba(232,192,96,.7)', 1.8); } else if (k < 0.75) rings(g, x, y, 14 + r() * 10, 1 + (i % 2) * 1, i); else dots(g, x, y, 1); }
      }
      void N0;
      abrade(g, MW, H, seed);
      g.globalCompositeOperation = 'multiply'; g.drawImage(PAINTM, (seed % 5) * 30, 0, 160, 135, 0, 0, MW, H); g.globalCompositeOperation = 'source-over';
    });
  }
  // medium: worn oil over leaf; gold shows through tiny abrasions, dark grime settles in specks
  function abrade(g, w, h, seed) { const r = M.rng(seed + 101);
    for (let i = 0; i < 4200; i++) { const x = r() * w, y = r() * h, s = 0.8 + r() * 1.8; g.fillStyle = r() < 0.6 ? `rgba(246,214,130,${0.2 + r() * 0.35})` : `rgba(40,24,8,${0.15 + r() * 0.25})`; g.fillRect(x, y, s, s * (0.6 + r())); } }
  const MANT = { his: mantle('his', 71), hers: mantle('hers', 77), adele: mantle('adele', 83), dark: mantle('dark', 89) };
  // his and hers in one mantle (The Kiss): his rectangles fill the upper / left, her circles the lower / right
  const KB = (y) => MW * (0.8 - 0.56 * y / H) + 28 * Math.sin(y / 80);
  MANT.kiss = mk(MW, H, (g) => {
    g.drawImage(MANT.hers, 0, 0);
    const p = new Path2D(); p.moveTo(0, 0); for (let y = 0; y <= H; y += 10) p.lineTo(KB(y), y); p.lineTo(0, H); p.closePath();
    g.save(); g.clip(p); g.drawImage(MANT.his, 0, 0); g.restore();
    const q = new Path2D(); for (let y = 0; y <= H; y += 10) y ? q.lineTo(KB(y), y) : q.moveTo(KB(y), y);
    g.lineJoin = 'round'; g.strokeStyle = C.ink; g.lineWidth = 9; g.stroke(q); g.strokeStyle = C.goldHi; g.lineWidth = 5; g.stroke(q);
  });
  ANIM.kiss = { spir: ANIM.his.spir.filter(([x, y]) => x < KB(y) - 20).concat(ANIM.hers.spir.filter(([x, y]) => x > KB(y) + 20)), eyes: [] };

  // mantle silhouette (The Kiss): an irregular draped column. A head / shoulder bulge sits off-centre at the top, a
  // dip at the neck, the far shoulder rounds out, the drape swells down one side, pinches at the knees and the hem flares
  // into the flower carpet. Points are (u across, v down); the whole column leans by `lean` at the top.
  const MSHAPE = [[0.07, 1.0], [0.16, 0.87], [0.14, 0.7], [0.06, 0.52], [0.07, 0.36], [0.13, 0.22], [0.22, 0.12], [0.3, 0.03], [0.42, -0.02], [0.55, 0.0],
    [0.63, 0.07], [0.66, 0.13], [0.76, 0.15], [0.87, 0.22], [0.95, 0.36], [0.99, 0.55], [0.93, 0.71], [0.85, 0.86], [0.96, 1.0]];
  function mantleGeom(x, w, top, bot, lean, mir) {
    const P = MSHAPE.map(([u, v]) => [x + (mir ? 1 - u : u) * w + lean * (1 - v), top + v * (bot - top)]), n = P.length, pts = [];
    for (let i = 0; i < n - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n - 1, i + 2)];
      for (let s = 0; s < 8; s++) { const q = s / 8, q2 = q * q, q3 = q2 * q;
        pts.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * q + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * q2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * q3))); } }
    const A = P[n - 1], B = P[0], sc = 7; // scalloped hem back along the foot
    for (let i = 0; i < sc; i++) for (let s = 0; s <= 5; s++) { const q = (i + s / 5) / sc; pts.push([lerp(A[0], B[0], q), bot + Math.sin(Math.PI * s / 5) * 16]); }
    let ar = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; ar += p[0] * q[1] - q[0] * p[1]; }
    const sg = ar > 0 ? 1 : -1, off = (d) => pts.map((p, i) => { const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length]; let tx = b[0] - a[0], ty = b[1] - a[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L; return [p[0] - ty * d * sg, p[1] + tx * d * sg]; });
    const path = (ps) => { const q = new Path2D(); ps.forEach((p, i) => (i ? q.lineTo(p[0], p[1]) : q.moveTo(p[0], p[1]))); q.closePath(); return q; };
    return { outer: path(pts), inner: path(off(26)), mid: off(13) };
  }
  function sheenBand(g, x0, a = 0.24, y0 = 0, y1 = H) {
    const gr = g.createLinearGradient(x0 - 260, 0, x0 + 260, 0);
    gr.addColorStop(0, 'rgba(255,240,180,0)'); gr.addColorStop(0.5, `rgba(255,240,180,${a})`); gr.addColorStop(1, 'rgba(255,240,180,0)');
    g.save(); g.globalCompositeOperation = 'lighter'; g.transform(1, 0, -0.45, 1, 0, 0); g.fillStyle = gr; g.fillRect(x0 - 260 + y0 * 0.45 - 700, y0, 520 + 1400, y1 - y0); g.restore();
  }
  // the sheen sweeps uniformly across in 1.15 s from each downbeat (every downbeat in choruses, every other one elsewhere)
  function sheenX(t, every) { const i = M.lastOf(M.A.downbeats, t); if (i < 0) return null; const j = i - (i % every), t0 = M.A.downbeats[j]; const q = (t - t0) / 1.15; return q > 1 ? null : lerp(-300, 2700, q); }

  function drawMantle(g, kind, x, w, top, bot, lean, t, o = {}) {
    const G = mantleGeom(x, w, top, bot, lean, !!o.mir), A = ANIM[kind], ox = x - (MW - w) / 2;
    g.save(); if (o.alpha != null) g.globalAlpha = o.alpha; g.lineJoin = 'round';
    // gold border band (bright leaf, black tesserae and ivory dots), then the patterned body inside it
    const bx = Math.max(0, Math.floor(x - 60)), bw = Math.min(W - bx, Math.ceil(w + 120));
    g.save(); g.clip(G.outer); g.drawImage(LEAF, bx, 0, bw, H, bx, 0, bw, H); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,226,140,.22)'; g.fill(G.outer); g.globalCompositeOperation = 'source-over';
    let acc = 0, k = 0; for (let i = 1; i < G.mid.length; i++) { const p = G.mid[i], q = G.mid[i - 1]; acc += Math.hypot(p[0] - q[0], p[1] - q[1]); if (acc < 22) continue; acc = 0; k++;
      if (k % 2) { g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(p[1] - q[1], p[0] - q[0])); g.fillStyle = C.black; g.fillRect(-5, -6, 10, 12); g.strokeStyle = C.goldHi; g.lineWidth = 1.2; g.strokeRect(-2.5, -3, 5, 6); g.restore(); }
      else { g.fillStyle = C.ivory; g.beginPath(); g.arc(p[0], p[1], 3.6, 0, TAU); g.fill(); g.fillStyle = C.red; g.beginPath(); g.arc(p[0], p[1], 1.5, 0, TAU); g.fill(); } }
    g.restore();
    g.save(); g.clip(G.inner); g.drawImage(MANT[kind], ox, 0);
    const bi = Math.max(0, M.beatIndex(t)), bp = M.ease.outQuint(clamp((t - (M.A.beats[bi] || 0)) / 0.3));
    for (const [sx, sy, R, dir] of A.spir) spiral(g, ox + sx, sy, R, dir * (bi + bp) * 0.9 + sx, kind === 'dark' ? '#e8c060' : C.goldHi, 2);
    A.eyes.forEach(([ex, ey, L], i) => { // eyes blink in turns, one group per beat: a gold lid closes over the cached open eye
      if ((bi + i) % 9) return; const cl = Math.sin(clamp((t - (M.A.beats[bi] || 0)) / 0.22) * Math.PI); if (cl < 0.05) return;
      const X = ox + ex, h = L * 0.42 * 2.1 * cl; g.fillStyle = '#c4943a'; g.strokeStyle = C.ink; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(X - L / 2 - 1, ey); g.quadraticCurveTo(X, ey - L * 0.9, X + L / 2 + 1, ey); g.quadraticCurveTo(X, ey - L * 0.9 + h * 1.6, X - L / 2 - 1, ey); g.closePath(); g.fill(); g.stroke(); });
    const sx = sheenX(t, o.every || 2); if (sx != null) sheenBand(g, sx + 200, 0.26);
    g.strokeStyle = 'rgba(29,20,12,.75)'; g.lineWidth = 2.4; g.stroke(G.inner);
    g.restore();
    g.strokeStyle = C.ink; g.lineWidth = 3.6; g.stroke(G.outer); g.save(); g.translate(1.2, 1.4); g.strokeStyle = 'rgba(29,20,12,.35)'; g.lineWidth = 2; g.stroke(G.outer); g.restore();
    g.restore();
  }

  // ---------- flower carpet (the Kiss meadow): cached base + cached flower sprites that nod on the beat ----------
  const FCOL = [['#d8402a', '#f4d65a'], ['#3a5ab0', '#f2eee0'], ['#f2eee0', '#d8402a'], ['#8a4ab0', '#f4d65a'], ['#e08aa0', '#3a5ab0']];
  const FSPR = FCOL.map((fc) => mk(64, 64, (g) => { g.fillStyle = fc[0]; wob(g, 32, 32, 28, fc[0].length); g.fill(); g.strokeStyle = 'rgba(29,20,12,.55)'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = fc[1]; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 17, 0, TAU); g.stroke(); g.fillStyle = fc[1]; g.beginPath(); g.arc(32, 32, 7, 0, TAU); g.fill(); }));
  const MEAD = mk(W, 420, (g) => { const gr = g.createLinearGradient(0, 0, 0, 420); gr.addColorStop(0, '#2c4a2a'); gr.addColorStop(1, '#162818'); g.fillStyle = gr; g.fillRect(0, 0, W, 420);
    const r = M.rng(61); for (let i = 0; i < 2600; i++) { g.strokeStyle = r() < 0.5 ? '#4f7a3a' : '#7aa04a'; g.lineWidth = 2; const x = r() * W, y = 6 + r() * 414; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 8, y - 8 - r() * 14); g.stroke(); }
    for (let i = 0; i < 2600; i++) { const x = r() * W, y = 10 + r() * 400; g.fillStyle = ['#f4d65a', '#f2eee0', '#e08aa0', '#8a4ab0'][i % 4]; g.beginPath(); g.arc(x, y, 1.5 + r() * 2.5, 0, TAU); g.fill(); } });
  const FLOW = (() => { const r = M.rng(57), o = []; for (let i = 0; i < 170; i++) { const q = Math.pow(r(), 0.8); o.push([r() * W, q, (r() * 5) | 0, r() * TAU, 0.6 + r() * 0.6]); } return o.sort((a, b) => a[1] - b[1]); })();
  function meadow(g, top, t, beat) {
    g.drawImage(MEAD, 0, top); g.fillStyle = C.gold; g.fillRect(0, top - 4, W, 6); g.fillStyle = 'rgba(29,20,12,.7)'; g.fillRect(0, top + 2, W, 2);
    const span = H - top;
    for (const [x, q, k, ph, s] of FLOW) { const y = top + 14 + q * (span - 10), sz = (8 + q * 18) * s, nod = Math.sin(t * 2.1 + ph) * sz * (0.12 + 0.4 * beat);
      g.drawImage(FSPR[k], x + nod - sz, y - sz, sz * 2, sz * 2); }
  }

  // ---------- gold dust (four-point stars that twinkle on beats and drift up) and falling leaf flakes ----------
  const DUST = (() => { const r = M.rng(31), o = []; for (let i = 0; i < 260; i++) o.push([r() * W, r() * H, 1.5 + r() * 3.2, r() * TAU, (r() * 6) | 0]); return o; })();
  function stars(g, t, beat, bi, amt = 1) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [x0, y0, s, ph, grp] of DUST) {
      const on = ((bi + grp) % 6 === 0) ? beat : 0, base = 0.5 + 0.5 * Math.sin(t * 1.3 + ph); const a = clamp(on * 1.1 + (base - 0.75) * 1.2) * amt; if (a <= 0.02) continue;
      const x = x0 + Math.sin(t * 0.8 + ph) * 14, y = ((y0 - t * 26) % H + H) % H, R = s * (0.6 + a * 1.1);
      g.fillStyle = `rgba(255,236,160,${0.8 * a})`; g.beginPath(); g.moveTo(x, y - R * 2); g.lineTo(x + R * 0.35, y - R * 0.35); g.lineTo(x + R * 2, y); g.lineTo(x + R * 0.35, y + R * 0.35); g.lineTo(x, y + R * 2); g.lineTo(x - R * 0.35, y + R * 0.35); g.lineTo(x - R * 2, y); g.lineTo(x - R * 0.35, y - R * 0.35); g.closePath(); g.fill();
    }
    g.restore();
  }
  const FLAKE = [mk(32, 32, (g) => { const gr = g.createLinearGradient(0, 0, 32, 32); gr.addColorStop(0, '#fbe6a0'); gr.addColorStop(1, '#a8741e'); g.fillStyle = gr; g.fillRect(2, 2, 28, 28); g.strokeStyle = 'rgba(70,40,10,.6)'; g.strokeRect(2, 2, 28, 28); }),
    mk(32, 32, (g) => { const gr = g.createLinearGradient(0, 0, 32, 32); gr.addColorStop(0, '#fbe6a0'); gr.addColorStop(1, '#a8741e'); g.fillStyle = gr; g.beginPath(); g.arc(16, 16, 14, 0, TAU); g.fill(); })];
  function flakes(g, t, n, speed) {
    const r = M.rng(77), life = 4.2;
    for (let i = 0; i < n; i++) { const bx = r() * W, ph = r() * life, sp = 0.6 + r() * 0.8, s = 7 + r() * 8, a0 = r() * TAU, rs = (r() - 0.5) * 3;
      const q = ((t * sp * speed / 150 + ph) % life) / life, x = bx + Math.sin((t + ph) * 1.7 + i) * 36, y = lerp(-30, H + 30, q);
      g.save(); g.translate(x, y); g.rotate(a0 + t * rs); g.scale(1, Math.cos(t * 5 + i)); g.drawImage(FLAKE[i % 3 ? 0 : 1], -s, -s, s * 2, s * 2); g.restore(); }
  }

  // ---------- Tree of Life (bridge): spiral branches grow, one per beat ----------
  const TREE = (() => { const r = M.rng(97), br = [];
    const add = (x, y, ang, len, R, dir, depth) => { const pts = []; let a = ang, px = x, py = y; const n = 26;
      for (let i = 0; i < n; i++) { px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; a += dir * 0.025 * (i / n); pts.push([px, py]); }
      // curl into a spiral at the end
      let sa = a - dir * Math.PI / 2, rr = R; const cx = px + Math.cos(a + dir * Math.PI / 2) * R, cy = py + Math.sin(a + dir * Math.PI / 2) * R;
      sa = Math.atan2(py - cy, px - cx); for (let k = 0; k < 40; k++) { sa += dir * 0.22; rr *= 0.955; pts.push([cx + Math.cos(sa) * rr, cy + Math.sin(sa) * rr]); }
      br.push({ pts, depth, w: depth === 0 ? 16 : depth === 1 ? 9 : 6 });
      if (depth < 2) { const m = depth === 0 ? 5 : 2; for (let j = 0; j < m; j++) { const at = pts[8 + ((j * 7 + (r() * 6) | 0) % 16)]; const d2 = (j % 2 ? 1 : -1); add(at[0], at[1], ang + d2 * (0.7 + r() * 0.5), len * (0.45 + r() * 0.2), R * 0.6, -d2, depth + 1); } }
    };
    add(0, 0, -Math.PI / 2 - 0.05, 640, 60, 1, 0); add(0, -200, -Math.PI / 2 - 1.0, 420, 50, -1, 1); add(0, -260, -Math.PI / 2 + 1.0, 420, 50, 1, 1);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9; br.forEach((b) => b.pts.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); }));
    br.box = { x0: x0 - 30, x1: x1 + 30, y0: y0 - 30 };
    return br; })();
  // the tree is fitted into a zone [zx, zx + zw] above the ground line zy
  function tree(g, zx, zw, zy, mirror, grow, t) {
    const B = TREE.box, sc = Math.min(zw / (B.x1 - B.x0), (zy - 120) / -B.y0), bx = mirror ? zx + B.x1 * sc : zx - B.x0 * sc;
    g.save(); g.translate(bx, zy); g.scale(mirror ? -sc : sc, sc); g.lineCap = 'round'; g.lineJoin = 'round';
    TREE.forEach((b, i) => { const p = clamp(grow - i * 0.6); if (p <= 0) return; const n = Math.max(2, Math.floor(b.pts.length * M.ease.outQuint(p)));
      g.beginPath(); g.moveTo(b.pts[0][0], b.pts[0][1]); for (let k = 1; k < n; k++) g.lineTo(b.pts[k][0], b.pts[k][1]);
      g.strokeStyle = 'rgba(29,20,12,.8)'; g.lineWidth = b.w + 4; g.stroke(); g.strokeStyle = '#a8822e'; g.lineWidth = b.w; g.stroke(); g.strokeStyle = 'rgba(246,216,128,.8)'; g.lineWidth = b.w * 0.35; g.stroke();
      if (p >= 1 && b.depth > 0) { const q = b.pts[18]; if (q) { g.save(); g.translate(q[0], q[1]); g.scale(mirror ? -1 : 1, 1); const bi = Math.max(0, M.beatIndex(t)); eye(g, 0, 0, 30, ((bi + i) % 7 === 0) ? 0.15 : 1, C.blue); g.restore(); } }
    });
    g.restore();
  }

  // ---------- type ----------
  const LAYC = {};
  function lay(g, key, words, maxW, maxH, sizes, lh = 1.1) {
    if (LAYC[key]) return LAYC[key];
    const toks = words.map((w) => ({ ...w, w: w.w.toUpperCase() })); let best;
    for (const s of sizes) {
      const L = M.layoutWords(g, toks, { size: s, family: D, weight: 700, tracking: 0.02, maxW, lineH: lh, align: 'left' });
      const wd = Math.max(...L.map((w) => w.x + w.width));
      best = { L, s, w: wd, h: (L.rows - 1) * s * lh + s * 0.72, rows: L.rows };
      if (L.rows <= 3 && best.h <= maxH && wd <= maxW + 1) return (LAYC[key] = best);
    }
    // long text (any video): allow more rows and step down, but never below a readable size
    const s0 = sizes[sizes.length - 1];
    for (let s = s0; s >= 64; s -= 8) {
      const L = M.layoutWords(g, toks, { size: s, family: D, weight: 700, tracking: 0.02, maxW, lineH: lh, align: 'left' });
      const wd = Math.max(...L.map((w) => w.x + w.width));
      best = { L, s, w: wd, h: (L.rows - 1) * s * lh + s * 0.72, rows: L.rows };
      if (best.h <= maxH && wd <= maxW + 1) break;
    }
    return (LAYC[key] = best);
  }
  const FT = (s, o = {}) => ({ size: s, family: D, weight: 700, tracking: 0.02, ...o });
  // a word inscribed into the leaf: only a tooled groove until sung (no ghost letters), then gilded ink wipes on left to right
  function inscribe(g, w, x, y, s, t, o) {
    const lt = t - (w.s ?? -9) + 0.06, hero = o.hero && HERO.test(bare(w.w));
    const ink = o.light ? C.ivory : C.ink;
    if (lt < 0) { // not sung yet: only the tooled groove it will be gilded into (no ghost letters)
      g.fillStyle = o.light ? 'rgba(214,168,69,.35)' : 'rgba(90,55,10,.35)'; g.fillRect(x, y + s * 0.12, w.width, 2);
      g.fillStyle = o.light ? 'rgba(0,0,0,.4)' : 'rgba(255,240,190,.4)'; g.fillRect(x, y + s * 0.12 + 2, w.width, 1.5);
      return;
    }
    const p = M.ease.outQuint(clamp(lt / 0.16));
    if (hero) { // black lacquer plaque with gold rim, opens from its midline
      const ph = s * 0.98, py = y - s * 0.76, pw = w.width + s * 0.2, k = M.ease.outQuint(clamp(lt / 0.14));
      g.save(); g.translate(0, py + ph / 2); g.scale(1, k); g.fillStyle = C.black; g.fillRect(x - s * 0.1, -ph / 2, pw, ph); g.strokeStyle = C.gold; g.lineWidth = 3; g.strokeRect(x - s * 0.1, -ph / 2, pw, ph); g.restore();
    }
    g.save(); g.beginPath(); g.rect(x - 8, y - s * 1.1, (w.width + 16) * p, s * 1.5); g.clip();
    M.text(g, w.w, x, y, FT(s, { color: hero ? C.ivory : ink }));
    g.restore();
    if (p < 1) { const ex = x + (w.width + 16) * p; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,236,160,.7)'; g.fillRect(ex - 6, y - s * 0.8, 6, s * 0.95); g.restore(); }
  }
  function label(g, str, x, y, s, col, o = {}) { return M.text(g, str, x, y, { size: s, family: N, weight: 600, tracking: o.tr ?? 0.28, color: col, align: o.align }); }
  // the Kiss halo: an irregular patch of brighter, burnished leaf behind the words. No outline: its edge is ragged laid
  // leaf squares that fade softly into the darker wall (mask computed once, per pixel, at load).
  const HMASK = mk(640, 360, (h) => { const im = h.createImageData(640, 360), d = im.data, r = M.rng(211), cell = [];
    for (let i = 0; i < 40 * 23; i++) cell.push(r());
    for (let y = 0; y < 360; y++) for (let x = 0; x < 640; x++) { const nx = (x / 640 - 0.5) * 2, ny = (y / 360 - 0.5) * 2, ang = Math.atan2(ny, nx);
      const R = 1 + 0.05 * noise(Math.cos(ang) * 1.8 + 4, Math.sin(ang) * 1.8) + 0.018 * Math.sin(ang * 5 + 1);
      const dd = Math.pow(Math.pow(Math.abs(nx), 6) + Math.pow(Math.abs(ny), 6), 1 / 6) / R, rc = cell[((y / 16) | 0) * 40 + ((x / 16) | 0)];
      const e0 = 0.9 + 0.035 * rc, f = clamp(1 - (dd - e0) / 0.11), a = dd < e0 ? 1 : f * f * (0.5 + 0.2 * rc);
      d[(y * 640 + x) * 4 + 3] = 255 * a; d[(y * 640 + x) * 4] = d[(y * 640 + x) * 4 + 1] = d[(y * 640 + x) * 4 + 2] = 255; }
    h.putImageData(im, 0, 0); });
  // the halo patch is baked once (leaf + burnish + ragged soft mask) and only stretched per frame
  const HALO = mk(1280, 720, (h) => { h.drawImage(LEAF, 300, 180, 1280, 720, 0, 0, 1280, 720); h.globalCompositeOperation = 'lighter'; h.fillStyle = 'rgba(255,236,170,.14)'; h.fillRect(0, 0, 1280, 720);
    h.globalCompositeOperation = 'destination-in'; h.drawImage(HMASK, 0, 0, 1280, 720); });
  function aura(g, x, y, w, h, t) {
    g.drawImage(HALO, x, y, w, h);
    const sx = sheenX(t, 1); if (sx != null) { g.save(); g.beginPath(); g.rect(x + w * 0.06, y + h * 0.08, w * 0.88, h * 0.84); g.clip(); sheenBand(g, sx, 0.16); g.restore(); }
  }

  // ---------- section look ----------
  const LOOK = {
    verse: { field: LEAF, kinds: ['kiss', 'his', 'hers'], meadow: 930 },
    pre: { field: LEAF, kinds: ['adele', 'kiss'], meadow: 0 },
    chorus: { field: KISS, kinds: ['kiss', 'hers'], meadow: 900, aura: true },
    call: { field: NIGHT, kinds: ['dark'], meadow: 0, light: true },
    bridge: { field: PALE, kinds: [], meadow: 960 },
    outro: { field: KISS, kinds: ['kiss'], meadow: 800, aura: true },
  };
  function lookOf(cue) {
    if (!cue) return LOOK.verse;
    if (cue.type === 'lyric') return LOOK[cue.section] || LOOK.verse;
    if (cue.type === 'cta') return { field: KISS, kinds: ['kiss'], meadow: 880, aura: true };
    if (cue.type === 'fact') return isDate(cue) ? { field: KISS, kinds: ['kiss'], meadow: 900, aura: true } : { field: LEAF, kinds: ['adele'], meadow: 930 };
    if (cue.type === 'facts') return { field: LEAF, kinds: [], meadow: 930 };
    return { field: LEAF, kinds: ['hers'], meadow: 930 };
  }

  // pre-chorus floor: Adele's green with a checker border
  function adeleFloor(g) { g.fillStyle = '#2f5a3e'; g.fillRect(0, 960, W, 120); g.fillStyle = 'rgba(0,0,0,.18)'; for (let x = 0; x < W; x += 6) g.fillRect(x, 960, 2, 120); checker(g, 0, 940, W, 20, 20); g.fillStyle = C.gold; g.fillRect(0, 936, W, 4); }

  // ---------- one composition: mantle on one side, inscription on the other ----------
  // side 0: mantle right, text left; side 1: mantle left, text right
  const COLW = 1120;
  const colX = (side) => side ? W - MG - COLW : MG;
  const mantX = (side, w) => side ? MG + 8 : W - MG - w - 8;  // whole silhouette (lean included) stays inside the 96 px margin

  function scene(g, c, look, kind, side, p, t, o = {}) {
    const mw = o.mw || 560;
    if (kind) drawMantle(g, kind, mantX(side, mw), mw, 130 + (1 - p) * 140, look.meadow ? look.meadow + 30 : (look.field === LEAF ? 960 : 960), side ? 30 : -30, t, { alpha: clamp(p * 2), every: look.aura ? 1 : 2, mir: !side });
  }

  window.STYLE = {
    name: 'eraklimt',
    fonts: [`700 100px "${D}"`, `600 100px "${D}"`, `italic 600 50px "${D}"`, `600 30px "${N}"`],
    bg(g, c) {
      const look = lookOf(c.cue), t = c.t;
      g.drawImage(look.field, 0, 0);
      const bi = Math.max(0, M.beatIndex(t));
      if (look.field !== PALE) { const sx = sheenX(t, look.aura ? 1 : 2); if (sx != null) sheenBand(g, sx, look.field === NIGHT ? 0.08 : 0.2); }
      stars(g, t, c.beat, bi, look.field === NIGHT ? 1.4 : look.aura ? 1.1 : 0.8);
      flakes(g, t, look.aura ? 34 : look.field === NIGHT ? 14 : 20, look.aura ? 150 : 110);
      if (!c.cue) { scene(g, c, look, 'kiss', 0, 1, t); meadow(g, look.meadow, t, c.beat); }
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c, look = lookOf(cue), first = cue.t0 < 0.05, LT = first ? lt + 1.6 : lt;
        const side = first ? 0 : 1, kind = first ? 'kiss' : 'his';
        const out = M.ease.inExpo(M.map(lt, dur - 0.22, dur));
        scene(g, c, look, kind, side, M.ease.outQuint(clamp(LT / 0.5)) * (1 - out), t);
        meadow(g, look.meadow, t, c.beat);
        // the opening card (t0 at 0) is already fully inscribed on frame 0, whatever its length
        const x = colX(side), words = cue.text.split(' ').map((w, i) => ({ w, s: first ? Math.min(cue.t0 + 0.25 + i * 0.22 - 1.6, cue.t0 - 0.3) : cue.t0 + 0.25 + i * 0.22 }));
        const T = lay(g, 'T' + cue.text, words, COLW, 520, [200, 180, 160, 144, 130], 1.04);
        const SF = { size: 46, family: D, weight: 600, style: 'italic', color: C.ink };
        const subL = cue.sub ? M.wrap(g, cue.sub, COLW, SF).slice(0, 3) : [];
        const kick = (cue.kicker || '').trim();
        // the block is centred on 470 as before; long titles / subs are pushed up off the carpet, never into the margin
        let y0 = 470 - T.h / 2 + T.s * 0.72;
        const bot = y0 + T.h - T.s * 0.72 + (subL.length ? 40 + (subL.length - 1) * 58 : 0) + 20, lim = look.meadow - 50;
        if (bot > lim) y0 -= bot - lim;
        y0 = Math.max(y0, MG + (kick ? 70 : 20) + T.s * 0.72);
        g.save(); g.globalAlpha = 1 - out;
        if (kick) { label(g, kick.toUpperCase(), x, y0 - T.s - 30, 32, C.ink);
          g.fillStyle = C.ink; g.fillRect(x, y0 - T.s - 8, 140 * M.ease.outQuint(clamp((LT - 0.1) / 0.4)), 3); }
        T.L.forEach((w) => inscribe(g, w, x + w.x, y0 + w.y, T.s, t, { hero: false }));
        if (subL.length) { const a = clamp((LT - 0.9) / 0.3); g.globalAlpha = a * (1 - out); subL.forEach((l, i) => M.text(g, l, x, y0 + T.h + 40 + i * 58, SF)); }
        g.restore();
      },

      lyric(g, cue, c) {
        const { t } = c, look = lookOf(cue), light = !!look.light;
        const li = (() => { let k = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.07 <= t) k = i; }); return k; })();
        const line = cue.lines[li], next = cue.lines[li + 1];
        const S = Math.max(cue.t0 - 0.07, line.t0 - 0.07), E = next ? next.t0 - 0.07 : cue.t1;
        const pair = Math.floor(li / 2), side = (pair + Math.round(cue.t0)) % 2;
        const kind = look.kinds.length ? look.kinds[pair % look.kinds.length] : null;
        const prevPair = li > 0 ? Math.floor((li - 1) / 2) : pair, changed = prevPair !== pair && t - S < 0.6;
        // mantle: rises on the pair change (0.45 s outQuint), stays put while the pair is read
        const mp = changed ? M.ease.outQuint(clamp((t - S) / 0.45)) : (li === 0 ? M.ease.outQuint(clamp((t - cue.t0 + 0.2) / 0.45)) : 1);
        const cueOut = M.ease.inExpo(M.map(t, cue.t1 - 0.2, cue.t1));
        if (cue.section === 'bridge') {
          const bs = Math.max(0, M.lastOf(M.A.beats, cue.t0)), grow = (Math.max(0, M.beatIndex(t)) - bs) * 0.5 + clamp((t - (M.A.beats[Math.max(0, M.beatIndex(t))] || 0)) / 0.3) * 0.5;
          tree(g, side ? MG - 20 : W - MG - 780, 800, 990, !!side, grow, t);
        } else if (kind) scene(g, c, look, kind, side, mp * (1 - cueOut), t);
        if (look.meadow) meadow(g, look.meadow, t, c.beat); else if (look.field === LEAF) adeleFloor(g);
        const cap = capOver(line.t0 - 0.2, line.t1 + 0.2);
        const floor = Math.min(look.meadow || 920, cap ? H - 230 : H) - 60;
        const bridge = cue.section === 'bridge';
        const AW = COLW - 220, AH = floor - 230;
        const T = lay(g, line.text + '|' + (cap ? 1 : 0) + look.meadow, line.words, bridge ? 900 : look.aura ? AW : COLW, look.aura ? AH : floor - 170, [150, 136, 124, 116, 110]);
        const x = (bridge ? (side ? W - MG - 900 : MG) : colX(side)) + (look.aura ? 110 : 0), yc = Math.max(MG + 30 + T.h / 2, Math.min(470, floor - T.h / 2 - (look.aura ? 80 : 20))), y0 = yc - T.h / 2 + T.s * 0.72;
        if (look.aura) { // the halo reshapes between lines (heavy spring), drawn under the words
          const pl = cue.lines[li - 1], pcap = pl && capOver(pl.t0 - 0.2, pl.t1 + 0.2), pfl = pl ? Math.min(look.meadow || 920, pcap ? H - 230 : H) - 60 : 0;
          const prev = li > 0 ? lay(g, pl.text + '|' + (pcap ? 1 : 0) + look.meadow, pl.words, AW, pfl - 230, [150, 136, 124, 116, 110]) : T;
          const k = li > 0 && !changed ? M.sp(t - S, 'heavy') : 1;
          const bw = Math.max(lerp(prev.w, T.w, k), T.w) + 220, bh = Math.max(lerp(prev.h, T.h, k), T.h) + 200;
          const ax = x - 110, ay = yc - bh / 2;
          const ap = (li === 0 ? M.ease.outQuint(clamp((t - line.words[0].s + 0.2) / 0.25)) : changed ? M.ease.outQuint(clamp((t - S) / 0.3)) : 1) * (1 - cueOut);
          if (ap > 0.01) { g.save(); g.translate(ax + bw / 2, yc); g.scale(lerp(0.85, 1, ap), ap); g.translate(-(ax + bw / 2), -yc); aura(g, ax, ay, bw, bh, t); g.restore(); }
        }
        // the inscription: enters 70 ms before its first word, wiped out in 0.1 s before the next line
        const out = M.ease.inExpo(M.map(t, E - 0.1, E)), inn = clamp((t - S) / 0.04);
        const a = inn * (1 - cueOut); if (a <= 0.01 || out >= 1) return;
        // exit: the leaf closes over the words from the top (full contrast while visible, never a fading ghost)
        g.save(); g.globalAlpha = a; if (out > 0) { g.beginPath(); g.rect(0, y0 - T.s + (T.h + T.s * 0.5) * out, W, H); g.clip(); }
        T.L.forEach((w) => inscribe(g, w, x + w.x, y0 + w.y, T.s, t, { hero: cue.hero || look.light || cue.section === 'pre', light }));
        g.restore();
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c, look = lookOf(cue);
        const out = M.ease.inExpo(M.map(lt, dur - 0.2, dur)), p = M.ease.outQuint(clamp(lt / 0.45)) * (1 - out);
        const side = 1, kind = look.kinds[0], date = isDate(cue);
        scene(g, c, look, kind, side, p, t, { mw: 520 });
        meadow(g, look.meadow, t, c.beat);
        const cw = 940, x = W - MG - 110 - cw + (date ? 30 : 0);
        const bs = Math.min(230, M.fit(g, cue.big, cw - (date ? 110 : 0), FT(100), 110, 230));
        const lines = M.wrap(g, cue.label || '', cw, { size: 50, family: D, weight: 600, style: 'italic' });
        const gap = date ? 60 + bs * 0.14 : 0, blockH = 40 + gap + bs * 0.9 + 40 + lines.length * 60 + (cue.note ? 70 : 0);
        const top = Math.max(200, 450 - blockH / 2);
        if (look.aura) { const ap = M.ease.outQuint(clamp(lt / 0.35)) * (1 - out); g.save(); g.globalAlpha = ap; aura(g, W - MG - cw - 220, top - 110, cw + 220, blockH + 200, t); g.restore(); }
        g.save(); g.globalAlpha = 1 - out;
        label(g, (cue.kicker || '').toUpperCase(), x, top, 32, C.ink);
        const by = top + 40 + gap + bs * 0.78;  // date: the black bar starts 60 px under the kicker baseline
        const bw = M.measure(g, cue.big, FT(bs));
        if (date) { const k = M.ease.outQuint(clamp((lt - 0.15) / 0.2)); g.save(); g.translate(0, by - bs * 0.36); g.scale(1, k); g.fillStyle = C.black; g.fillRect(x - 24, -bs * 0.56, bw + 48, bs * 1.04); g.strokeStyle = C.gold; g.lineWidth = 4; g.strokeRect(x - 24, -bs * 0.56, bw + 48, bs * 1.04); g.restore(); }
        // the big claim is gilded on letter by letter (tesserae laid on the beat grid, 50 ms apart)
        const chars = [...cue.big]; let cx = x;
        chars.forEach((ch, i) => { const cw2 = M.measure(g, ch, FT(bs)); const q = clamp((lt - 0.2 - i * 0.05) / 0.12);
          if (q > 0) { g.save(); g.globalAlpha = (1 - out) * q; M.text(g, ch, cx, by + (1 - q) * 10, FT(bs, { color: date ? C.ivory : C.ink })); g.restore(); }
          cx += cw2 + 0.02 * bs; });
        g.fillStyle = C.ink; g.fillRect(x, by + 34, Math.min(cw, bw) * M.ease.outQuint(clamp((lt - 0.4) / 0.5)), 3);
        lines.forEach((l, i) => { g.globalAlpha = clamp((lt - 0.55 - i * 0.1) / 0.25) * (1 - out); M.text(g, l, x, by + 100 + i * 60, { size: 50, family: D, weight: 600, style: 'italic', color: C.ink }); });
        if (cue.note) { g.globalAlpha = clamp((lt - 0.9) / 0.25) * (1 - out); label(g, cue.note.toUpperCase(), x, by + 100 + lines.length * 60 + 30, 28, C.ink, { tr: 0.2 }); }
        g.restore();
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c, look = lookOf(cue);
        meadow(g, look.meadow, t, c.beat);
        const out = M.ease.inExpo(M.map(lt, dur - 0.18, dur));
        label(g, (cue.kicker || '').toUpperCase(), MG, 150, 32, C.ink);
        // two columns for up to four items (as tuned); more items go three across and the tiles shorten to stay off the carpet
        const n = cue.items.length, cols = n <= 4 ? 2 : 3, nr = Math.ceil(n / cols);
        const tw = (W - MG * 2 - 40 * (cols - 1)) / cols, th = Math.min(300, (look.meadow - 50 - 200 - (nr - 1) * 36) / nr);
        cue.items.forEach((it, k) => {
          const x = MG + (k % cols) * (tw + 40), y = 200 + Math.floor(k / cols) * (th + 36);
          const lt2 = t - it.t + 0.06, q = M.ease.outQuint(clamp(lt2 / 0.2)) * (1 - out);
          // empty tile: tooled outline in the leaf
          g.strokeStyle = 'rgba(90,55,10,.4)'; g.lineWidth = 2; g.strokeRect(x + 0.5, y + 0.5, tw, th); g.strokeStyle = 'rgba(255,240,190,.4)'; g.strokeRect(x + 2.5, y + 2.5, tw, th);
          if (q <= 0) return;
          const dark = k % 2 === 1;
          g.save(); g.translate(x + tw / 2, y + th / 2); g.scale(1, q); g.translate(-(x + tw / 2), -(y + th / 2));
          g.fillStyle = dark ? C.black : C.ivory; g.fillRect(x, y, tw, th);
          checker(g, x, y, tw, 24, 24); g.fillStyle = C.gold; g.fillRect(x, y + 24, tw, 5);
          g.strokeStyle = C.gold; g.lineWidth = 4; g.strokeRect(x, y, tw, th); g.strokeStyle = C.ink; g.lineWidth = 2; g.strokeRect(x - 3, y - 3, tw + 6, th + 6);
          g.restore();
          if (q < 0.6) return;
          const ls = Math.min(34, M.fit(g, (it.label || '').toUpperCase(), tw - 100, { size: 100, family: N, weight: 600, tracking: 0.22 }, 22, 34));
          const ly = y + th - 40, ltop = (it.label || '').trim() ? ly - ls * 0.78 - 12 : y + th - 24;
          // old-style numerals (Cormorant) descend below the baseline: measure ink and keep the value clear of its label
          let bs = Math.min(150, th * 0.5, M.fit(g, it.big, tw - 120, FT(100), 64, 150));
          const ink = (sz) => { g.font = M.font(sz, D, 700); const m = g.measureText(String(it.big)); return [m.actualBoundingBoxAscent || sz * 0.7, m.actualBoundingBoxDescent || 0]; };
          let [as, ds] = ink(bs); const room = ltop - (y + 40);
          if (as + ds > room) { bs = Math.max(48, bs * room / (as + ds)); [as, ds] = ink(bs); }
          const by = Math.max(y + 40 + as, Math.min(y + 60 + bs * 0.95, ltop - ds));
          M.text(g, it.big, x + 50, by, FT(bs, { color: dark ? C.ivory : C.ink }));
          label(g, (it.label || '').toUpperCase(), x + 54, ly, ls, dark ? C.goldHi : C.ink, { tr: 0.22 });
        });
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const p = M.ease.outQuint(clamp(lt / 0.3)) * (1 - M.ease.inExpo(M.map(lt, dur - 0.18, dur))); if (p <= 0) return;
        const s = Math.min(32, M.fit(g, cue.text.toUpperCase(), W - MG * 2 - 80, { size: 100, family: N, weight: 600, tracking: 0.16 }, 22, 32)), w = M.measure(g, cue.text.toUpperCase(), { size: s, family: N, weight: 600, tracking: 0.16 }) + 80, h = 72, x = MG, y = H - MG - h;
        g.save(); g.translate(x, y + h); g.scale(1, p); g.translate(-x, -(y + h));
        g.fillStyle = C.ivory; g.fillRect(x, y, w, h); checker(g, x, y, 12, h, 12); checker(g, x + w - 12, y, 12, h, 12);
        g.strokeStyle = C.gold; g.lineWidth = 3; g.strokeRect(x, y, w, h); g.strokeStyle = C.ink; g.lineWidth = 1.5; g.strokeRect(x - 2.5, y - 2.5, w + 5, h + 5);
        M.text(g, cue.text.toUpperCase(), x + 40, y + h / 2 + s * 0.36, { size: s, family: N, weight: 600, tracking: 0.16, color: C.ink });
        g.restore();
      },

      cta(g, cue, c) {
        const { t, lt } = c, look = lookOf(cue);
        scene(g, c, look, 'kiss', 0, M.ease.outQuint(clamp(lt / 0.6)), t, { mw: 440 });
        meadow(g, look.meadow, t, c.beat);
        const x = MG + 110, cw = 1060;
        // an end card without text falls back to the film's own title (timeline title, else the first title card)
        const txt = (cue.text || '').trim() || (TL.title || '').trim() || ((TITLES[0] && TITLES[0].text) || '').trim();
        let rows = txt ? txt.split('|').map((s) => s.trim()).filter(Boolean) : [];
        let size = Math.min(150, ...rows.map((r) => M.fit(g, r, cw, FT(100), 80, 150)));
        if (rows.some((r) => M.measure(g, r, FT(size)) > cw + 1)) { // long rows wrap (at most five lines), never below 64 px
          for (size = 120; size >= 64; size -= 8) { const rr = rows.flatMap((r) => M.wrap(g, r, cw, FT(size))); if (rr.length <= 5 && rr.every((r) => M.measure(g, r, FT(size)) <= cw + 1)) break; }
          size = Math.max(64, size); rows = rows.flatMap((r) => M.wrap(g, r, cw, FT(size)));
        }
        const SUBF = { size: 28, family: N, weight: 600, tracking: 0.16 };
        const subs = cue.sub ? cue.sub.split(' · ').flatMap((s) => M.wrap(g, s.toUpperCase(), cw, SUBF)) : [];
        if (!rows.length && !cue.date && !subs.length) return; // nothing to say: the mantle and the carpet alone
        const blockH = 50 + rows.length * size * 1.04 + 110 + subs.length * 44;
        const top = Math.max(190, 440 - blockH / 2);
        const ap = M.ease.outQuint(clamp(lt / 0.4)); g.save(); g.globalAlpha = ap; aura(g, MG, top - 100, cw + 220, blockH + 190, t); g.restore();
        label(g, (cue.kicker || '').toUpperCase(), x, top + 10, 28, C.ink, { tr: 0.22 });
        let y = top + 50 + size * 0.8;
        rows.forEach((r, i) => { const words = r.split(' ').map((w, j) => ({ w, s: cue.t0 + 0.3 + i * 0.35 + j * 0.15 }));
          let wx = x; words.forEach((w) => { const ww = M.measure(g, w.w, FT(size)); inscribe(g, { ...w, width: ww }, wx, y, size, t, { hero: false }); wx += ww + M.measure(g, ' ', FT(size)); });
          y += size * 1.04; });
        if (cue.date) { const k = M.ease.outQuint(clamp((lt - 1.1) / 0.2)), ds = 46, dw = M.measure(g, cue.date, FT(ds, { tracking: 0.08 }));
          g.save(); g.translate(0, y - 6); g.scale(1, k); g.fillStyle = C.black; g.fillRect(x, -36, dw + 50, 74); g.strokeStyle = C.gold; g.lineWidth = 3; g.strokeRect(x, -36, dw + 50, 74); g.restore();
          if (k > 0.6) M.text(g, cue.date, x + 25, y + 10, FT(ds, { tracking: 0.08, color: C.ivory })); }
        y += 80;
        subs.forEach((s, i) => { g.save(); g.globalAlpha = clamp((lt - 1.5 - i * 0.15) / 0.3); label(g, s.toUpperCase(), x, y + i * 44, 28, C.ink, { tr: 0.16 }); g.restore(); });
      },
    },
    post(g, c) {
      c.M.grain(g, c.W, c.H, c.frame, 0.035);
    },
  };
})();
