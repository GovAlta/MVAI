/* STYLE: eracartoonscifi — "Dusty Desert Sci-Fi Cartoon".
 * Ported from the huashu-art-motion recipe 37_rick_morty (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf).
 * Only the generic drawing technique is kept: one thin, steady near-black outline (#222323, 3 px, details 2.2 px,
 * as the recipe's 2.35 px / 1.6-2.6 px) with round caps and joins, hard-edged flat fills with one same-hue darker
 * shadow shape, a visible dusty value-noise mottle on walls, skies and ground only (props stay clean), big white
 * eyeballs with small dot pupils (here only on alien plant stalks) and a warm palette: khaki wall with olive darks,
 * peach and coral skies, cream paper, brick rock. Words are hand-lettered on in-world objects (pinned paper, a cloth
 * banner, a painted sign). Motion is limited TV animation on twos. No characters, logos or story.
 * The value-noise mottle and the rounded-outline primitives are re-implemented from the recipe's svg-kit.js.
 * Accent: brick red has one meaning, the hero word / the thing to act on. Lime only on small goo props.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2, SS = 1.2;
  const INK = '#222323', LW = 3, LD = 2.2;
  const C = {
    wall: '#cdbf96', wallDk: '#b3a372', seam: '#8f8450', olive: '#7d7440', trim: '#eee6cf', floor: '#9b7752', floorDk: '#87643f', plank: '#7a5a3a',
    sky: '#a7d6ea', skyLt: '#c6e5ef', hill: '#86b553', hillDk: '#6d9a40', fence: '#f1efe4',
    table: '#a0683f', tableDk: '#83532f', rug: '#b85c4a', chair: '#5d6f8a', chairDk: '#4a5a72',
    lime: '#97ce4c', limeLt: '#c8ec7a', leaf: '#6f8f3c', leafDk: '#566f2c',
    pot: '#c4683f', potDk: '#a2532f', cream: '#f2f0e8', paper: '#f2ecd8', paperDk: '#d9cfb0', tape: '#e3d7a6',
    brick: '#a8382a', brickLt: '#b5523a', brickDk: '#7e3326', peach: '#f2b880', coral: '#e98f74',
    crt: '#2c3a2e', crtDk: '#1f2a22', yellow: '#f0cf63', red: '#d65a4f', pink: '#e58f98', orange: '#e99a4f', orangeDk: '#c4733a',
    grey: '#b9b5a8', greyDk: '#8f8b80', box: '#c9a06a', boxDk: '#a8824e',
  };
  const F = 'Patrick Hand', FL = 'Nunito';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const step = (t) => Math.floor(t * 12) / 12; // limited animation: on twos
  const DUR = TL.duration || (CUES.length ? CUES[CUES.length - 1].t1 : 60);
  const SECS = new Set(['verse', 'pre', 'chorus', 'call', 'bridge', 'outro']);
  // lyric cues with no known section (narration, untagged): cycle through the sets so the film still varies
  const FREE = CUES.filter((c) => c.type === 'lyric' && !SECS.has(c.section));
  const FREE_SETS = ['garage', 'meadow', 'city', 'desert', 'garageN', 'moon2'];
  const freeSet = (cue) => FREE_SETS[Math.max(0, FREE.indexOf(cue)) % FREE_SETS.length];
  // the film's own name, for a CTA that brings no text
  const MAIN = TL.title || (CUES.filter((c) => c.type === 'title' && c.text).sort((a, b) => b.text.split(' ').length - a.text.split(' ').length)[0] || {}).text || '';

  // ---------- primitives (rounded ink outline + flat fill + one shadow shape) ----------
  function smooth(x, pts) {
    const n = pts.length; x.beginPath();
    x.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; x.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    x.closePath();
  }
  function poly(x, pts) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); }
  function stroke(x, lw = LW, col = INK) { x.lineWidth = lw; x.strokeStyle = col; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); }
  function shape(x, build, fill, dark, shadow, lw = LW) {
    build(); x.fillStyle = fill; x.fill();
    if (dark && shadow) { x.save(); build(); x.clip(); shadow(); x.fillStyle = dark; x.fill(); x.restore(); }
    build(); stroke(x, lw);
  }
  const ell = (x, cx, cy, rx, ry) => () => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); };
  const rr = (x, a, b, w, h, r) => () => M.rr(x, a, b, w, h, r);
  const line = (x, pts, lw = LW, col = INK) => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); stroke(x, lw, col); };

  // ---------- mottle (value noise tile, baked once; backgrounds only) ----------
  function mottleTile(seed, cell, alpha, rgb, lo) {
    const s = 512, cv = document.createElement('canvas'); cv.width = cv.height = s;
    const x = cv.getContext('2d', { willReadFrequently: true }), img = x.createImageData(s, s), r = M.rng(seed);
    const grids = [cell, cell / 2, cell / 4, cell / 8, cell / 16].map((cs) => { const n = Math.ceil(s / cs); return { cs, n, v: Array.from({ length: n * n }, r) }; });
    const sm = (t) => t * t * (3 - 2 * t);
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
      let v = 0, ws = 0, wt = 1;
      for (const g of grids) {
        const gx = i / g.cs, gy = j / g.cs, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = sm(gx - x0), fy = sm(gy - y0);
        const at = (a, b) => g.v[((b % g.n) + g.n) % g.n * g.n + ((a % g.n) + g.n) % g.n];
        const a = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx, b = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
        v += (a * (1 - fy) + b * fy) * wt; ws += wt; wt *= 0.6;
      }
      v /= ws; const k = (j * s + i) * 4, a = Math.min(1, Math.max(0, (v - lo) / (0.72 - lo)));
      img.data[k] = rgb[0]; img.data[k + 1] = rgb[1]; img.data[k + 2] = rgb[2]; img.data[k + 3] = Math.round(a * alpha * 255);
    }
    x.putImageData(img, 0, 0); return cv;
  }
  // dark blotches + light dust, two seeds so they never line up: the dusty cartoon backdrop
  const MOT_DK = mottleTile(7, 128, 0.24, [70, 55, 30], 0.46);
  const MOT_LT = mottleTile(11, 64, 0.26, [255, 248, 228], 0.46);
  function mottle(x, build, tile = MOT_DK, a = 1) { x.save(); build(); x.clip(); x.globalAlpha = a; x.fillStyle = x.createPattern(tile, 'repeat'); x.fillRect(0, 0, W, H); x.restore(); }
  function dust(x, build, a = 1) { mottle(x, build, MOT_DK, a); mottle(x, build, MOT_LT, a); }

  // ---------- shared props ----------
  function stars(x, seed, n, big, col = C.cream) {
    const r = M.rng(seed);
    for (let i = 0; i < n; i++) { x.fillStyle = col; x.globalAlpha = 0.5 + r() * 0.5; x.beginPath(); x.arc(r() * W, r() * H * 0.95, 1.2 + r() * 2.2, 0, TAU); x.fill(); }
    x.globalAlpha = 1;
    for (let i = 0; i < big; i++) twinkle(x, r() * W, r() * H * 0.8, 9 + r() * 9, col);
  }
  function twinkle(x, cx, cy, s, col) {
    const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, k = i % 2 ? 0.28 : 1; p.push([cx + Math.cos(a) * s * k, cy + Math.sin(a) * s * k]); }
    poly(x, p); x.fillStyle = col; x.fill(); stroke(x, LD);
  }
  function crater(x, cx, cy, rx, ry, fill, dk) { shape(x, ell(x, cx, cy, rx, ry), fill, dk, ell(x, cx + rx * 0.18, cy + ry * 0.2, rx * 0.95, ry * 0.9), LD); }
  function moon(x, cx, cy, r, fill, dk, seed) {
    shape(x, ell(x, cx, cy, r, r), fill, dk, ell(x, cx + r * 0.38, cy + r * 0.3, r * 0.95, r * 0.95));
    const q = M.rng(seed); for (let i = 0; i < 4; i++) { const a = q() * TAU, d = q() * r * 0.55, s = r * (0.1 + q() * 0.12); crater(x, cx + Math.cos(a) * d, cy + Math.sin(a) * d, s, s * 0.75, fill, dk); }
  }
  function planet(x, cx, cy, r, base, band, dk, ring) {
    if (ring) { x.save(); x.beginPath(); x.rect(cx - r * 2, cy - r * 2, r * 4, r * 2); x.clip(); ringPath(x, cx, cy, r); x.fillStyle = C.cream; x.fill('evenodd'); stroke(x); x.restore(); }
    shape(x, ell(x, cx, cy, r, r), base, null, null);
    x.save(); ell(x, cx, cy, r, r)(); x.clip();
    for (let i = -3; i <= 3; i++) { const y = cy + i * r * 0.3; x.beginPath(); x.moveTo(cx - r, y); x.bezierCurveTo(cx - r * 0.3, y - r * 0.12, cx + r * 0.3, y + r * 0.14, cx + r, y); x.lineTo(cx + r, y + r * 0.11); x.bezierCurveTo(cx + r * 0.3, y + r * 0.24, cx - r * 0.3, y + r * 0.02, cx - r, y + r * 0.11); x.closePath(); x.fillStyle = band; x.fill(); stroke(x, LD); }
    ell(x, cx + r * 0.42, cy + r * 0.32, r * 0.98, r * 0.98)(); x.fillStyle = dk; x.globalAlpha = 0.55; x.fill(); x.globalAlpha = 1;
    x.restore(); ell(x, cx, cy, r, r)(); stroke(x);
    if (ring) { x.save(); x.beginPath(); x.rect(cx - r * 2, cy, r * 4, r * 2); x.clip(); ringPath(x, cx, cy, r); x.fillStyle = C.cream; x.fill('evenodd'); stroke(x); x.restore(); }
  }
  function ringPath(x, cx, cy, r) { x.beginPath(); x.ellipse(cx, cy, r * 1.75, r * 0.42, -0.18, 0, TAU); x.ellipse(cx, cy, r * 1.32, r * 0.27, -0.18, 0, TAU); }
  function cactus(x, cx, by, h, seed) {
    const r = M.rng(seed), w = h * 0.36;
    shape(x, () => { x.beginPath(); x.moveTo(cx - w, by); x.quadraticCurveTo(cx - w * 1.15, by - h * 0.9, cx, by - h); x.quadraticCurveTo(cx + w * 1.15, by - h * 0.9, cx + w, by); x.closePath(); }, C.leaf, C.leafDk, () => { x.beginPath(); x.rect(cx + w * 0.2, by - h, w, h); });
    for (let i = 0; i < 7; i++) { const yy = by - h * (0.15 + r() * 0.7), xx = cx + (r() - 0.5) * w * 1.2; line(x, [[xx, yy], [xx + (r() - 0.5) * 14, yy - 10]], LD); }
  }
  function saucer(x, cx, cy, s, lit) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    shape(x, () => { x.beginPath(); x.ellipse(0, -30, 70, 62, 0, Math.PI, TAU); x.closePath(); }, C.skyLt, null, null);
    line(x, [[-36, -64], [-14, -78]], 3, '#ffffff');
    shape(x, ell(x, 0, 0, 170, 44), C.grey, C.greyDk, () => { x.beginPath(); x.rect(-200, 4, 400, 60); });
    line(x, [[-160, -4], [160, -4]], LD);
    for (let i = 0; i < 5; i++) { const a = -1 + i * 0.5; shape(x, ell(x, a * 120, 18 - Math.abs(a) * 8, 11, 8), lit === i % 2 ? C.yellow : C.greyDk, null, null, LD); }
    x.restore();
  }
  // big white eyeball on a tube stalk: thin even outline, small dot pupil, lid closes on a blink
  function eyeStalk(x, bx, by, tx, ty, r, look, closed) {
    x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx + (tx - bx) * 0.15, by + (ty - by) * 0.65, tx, ty + r * 0.8);
    stroke(x, 15); stroke(x, 15 - 2 * LW, C.leaf);
    shape(x, ell(x, tx, ty, r, r * 1.08), C.cream, null, null);
    if (closed) { shape(x, ell(x, tx, ty, r, r * 1.08), C.leaf, null, null); line(x, [[tx - r * 0.75, ty + 3], [tx, ty + 7], [tx + r * 0.75, ty + 3]], LD); }
    else { x.fillStyle = INK; x.beginPath(); x.arc(tx + look[0] * r * 0.42, ty + look[1] * r * 0.38, r * 0.16, 0, TAU); x.fill(); }
  }
  function tuft(x, bx, by, s, dir) {
    [[-1, 0.7], [0, 1], [1, 0.8]].forEach(([k, h]) => shape(x, () => { x.beginPath(); x.moveTo(bx - 10 + k * 14, by); x.quadraticCurveTo(bx + k * 46 * s * dir, by - 40 * s * h, bx + k * 64 * s * dir + 6, by - 74 * s * h); x.quadraticCurveTo(bx + k * 26 * s * dir + 10, by - 26 * s, bx + 12 + k * 14, by); x.closePath(); }, C.leaf, null, null, LD));
  }
  // one cluster of eye stalks per side, on the low ground line
  function cluster(baseX, G, dir, seed) {
    return [[baseX, G, baseX - dir * 22, G - 230, 36, seed], [baseX + dir * 70, G, baseX + dir * 104, G - 150, 27, seed + 1], [baseX + dir * 140, G, baseX + dir * 188, G - 92, 20, seed + 2]];
  }
  const GROUND = { meadow: 935, desert: 990, dusk: 990, mesa: 955, moon2: 950, wall: 1015 };
  const PLANTS = {};
  Object.keys(GROUND).forEach((k, i) => { const G = GROUND[k]; PLANTS[k] = cluster(150, G, 1, i * 7).concat(cluster(W - 150, G, -1, i * 7 + 3)); });

  // ---------- sets: baked once at 1.2x so the medium framing stays crisp ----------
  function bake(fn) { const cv = document.createElement('canvas'); cv.width = W * SS; cv.height = H * SS; const x = cv.getContext('2d'); x.scale(SS, SS); fn(x); return cv; }
  const R = (x, a, b, w, h) => () => { x.beginPath(); x.rect(a, b, w, h); };

  function garage(x, night) {
    x.fillStyle = C.wall; x.fillRect(0, 0, W, H);
    dust(x, R(x, 0, 0, W, 600));
    x.fillStyle = C.wallDk; x.fillRect(0, 0, W, 64); line(x, [[0, 64], [W, 64]]);
    for (let bx = 60; bx < W; bx += 300) line(x, [[bx, 64], [bx, 600]], LD, C.seam);
    x.fillStyle = C.wallDk; x.fillRect(0, 600, W, 160); dust(x, R(x, 0, 600, W, 160), 0.8);
    for (let bx = -20; bx < W; bx += 96) line(x, [[bx, 610], [bx, 760]], LD, C.olive);
    shape(x, rr(x, -10, 590, W + 20, 18, 3), C.trim, null, null, LD);
    x.fillStyle = C.floor; x.fillRect(0, 760, W, 320);
    dust(x, R(x, 0, 760, W, 320));
    [800, 852, 918, 1000].forEach((y, i) => { line(x, [[0, y], [W, y]], LD, C.plank); for (let k = 0; k < 7; k++) { const sx = ((k * 331 + i * 197) % W); line(x, [[sx, y], [sx, [852, 918, 1000, 1080][i]]], LD, C.plank); } });
    line(x, [[0, 760], [W, 760]]);
    shape(x, rr(x, 120, 130, 400, 320, 6), C.trim, null, null);
    x.save(); M.rr(x, 146, 156, 348, 268, 3); x.clip();
    x.fillStyle = night ? '#2f4466' : C.peach; x.fillRect(140, 150, 360, 280);
    if (night) { x.fillStyle = C.cream; for (let i = 0; i < 18; i++) { x.beginPath(); x.arc(150 + (i * 97) % 340, 170 + (i * 53) % 150, 2, 0, TAU); x.fill(); } moon(x, 420, 220, 34, C.cream, '#d4ceb0', 9); }
    else { dust(x, R(x, 140, 150, 360, 280), 0.7); moon(x, 420, 220, 34, C.pink, '#cf7480', 9); }
    shape(x, () => smooth(x, [[100, 470], [100, 360], [230, 330], [360, 350], [540, 320], [540, 470]]), night ? '#6e3a2d' : C.brickLt, night ? '#55291f' : C.brickDk, R(x, 330, 300, 300, 200));
    for (let fx = 150; fx < 500; fx += 30) shape(x, () => poly(x, [[fx, 440], [fx, 395], [fx + 9, 385], [fx + 18, 395], [fx + 18, 440]]), night ? '#9da39a' : C.fence, null, null, LD);
    line(x, [[140, 408], [500, 408]], LD);
    x.restore();
    M.rr(x, 146, 156, 348, 268, 3); stroke(x);
    line(x, [[320, 156], [320, 424]]); line(x, [[146, 290], [494, 290]]);
    shape(x, rr(x, 1390, 190, 420, 300, 6), C.table, C.tableDk, R(x, 1390, 460, 420, 40));
    x.fillStyle = C.tableDk; for (let i = 0; i < 13; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(1412 + i * 31, 210 + j * 33, 3.2, 0, TAU); x.fill(); }
    shape(x, rr(x, 1430, 240, 30, 160, 8), C.grey, C.greyDk, R(x, 1446, 230, 20, 180), LD);
    shape(x, ell(x, 1445, 236, 30, 26), C.grey, null, null, LD); shape(x, ell(x, 1445, 226, 12, 14), C.table, null, null, LD);
    shape(x, rr(x, 1520, 230, 26, 170, 6), C.rug, null, null, LD); shape(x, rr(x, 1490, 222, 86, 38, 8), C.grey, C.greyDk, R(x, 1490, 244, 90, 20), LD);
    for (let k = 0; k < 4; k++) shape(x, ell(x, 1680, 300 + k * 16, 70, 26), C.orange, null, null, LD);
    shape(x, rr(x, 1240, 628, 640, 34, 4), C.table, C.tableDk, R(x, 1240, 648, 640, 20));
    shape(x, rr(x, 1280, 662, 30, 200, 3), C.tableDk, null, null); shape(x, rr(x, 1810, 662, 30, 200, 3), C.tableDk, null, null);
    shape(x, rr(x, 1262, 760, 600, 22, 3), C.tableDk, null, null, LD);
    shape(x, rr(x, 110, 790, 260, 190, 4), C.box, C.boxDk, R(x, 300, 780, 90, 220));
    shape(x, rr(x, 150, 660, 190, 130, 4), C.box, C.boxDk, R(x, 282, 650, 70, 150));
    line(x, [[110, 840], [370, 840]], LD, C.boxDk); line(x, [[245, 660], [245, 700]], LD, C.boxDk);
    shape(x, ell(x, 760, 960, 330, 56), C.rug, '#9e4a3c', ell(x, 790, 980, 330, 56));
  }

  // the khaki lab wall: facts get pinned here
  function wall(x) {
    x.fillStyle = C.wall; x.fillRect(0, 0, W, H);
    dust(x, R(x, 0, 0, W, 760));
    for (let bx = 140; bx < W; bx += 330) line(x, [[bx, 0], [bx, 760]], LD, C.seam);
    x.fillStyle = C.wallDk; x.fillRect(0, 760, W, 130); dust(x, R(x, 0, 760, W, 130));
    for (let bx = 30; bx < W; bx += 110) line(x, [[bx, 772], [bx, 890]], LD, C.olive);
    shape(x, rr(x, -10, 750, W + 20, 16, 3), C.trim, null, null, LD);
    x.fillStyle = C.floor; x.fillRect(0, 890, W, 190); dust(x, R(x, 0, 890, W, 190));
    [940, 1010].forEach((y) => line(x, [[0, y], [W, y]], LD, C.plank));
    line(x, [[0, 890], [W, 890]]);
    // old pin holes and a torn corner left on the wall
    const r = M.rng(5); x.fillStyle = C.olive; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(160 + r() * 1600, 120 + r() * 600, 2.6, 0, TAU); x.fill(); }
    shape(x, () => poly(x, [[1700, 120], [1760, 112], [1738, 168]]), C.paper, null, null, LD);
    // low crate on the right with a small CRT side prop
    shape(x, rr(x, 1380, 900, 300, 120, 4), C.box, C.boxDk, R(x, 1600, 890, 100, 140));
    line(x, [[1380, 950], [1680, 950]], LD, C.boxDk);
    // left: a wide clay pot the eye stalks grow from
    shape(x, () => poly(x, [[70, 1000], [400, 1000], [370, 1070], [100, 1070]]), C.pot, C.potDk, R(x, 300, 990, 120, 90));
    shape(x, () => poly(x, [[1520, 1000], [1850, 1000], [1820, 1070], [1550, 1070]]), C.pot, C.potDk, R(x, 1750, 990, 120, 90));
  }

  function desert(x, dusk) {
    const sky = dusk ? '#e2786a' : C.peach, band = dusk ? '#eb9a78' : '#f6cf9c';
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    dust(x, R(x, 0, 0, W, 760));
    shape(x, () => smooth(x, [[-80, 640], [400, 560], [900, 600], [1400, 560], [2000, 610], [2000, 800], [-80, 800]]), band, null, null, 0.01);
    dust(x, () => smooth(x, [[-80, 640], [400, 560], [900, 600], [1400, 560], [2000, 610], [2000, 800], [-80, 800]]), 0.8);
    if (dusk) shape(x, ell(x, 330, 690, 250, 250), C.yellow, '#e3b44a', ell(x, 420, 760, 250, 250));
    else { moon(x, 1660, 200, 112, '#e8e2c8', '#d4ceb0', 3); moon(x, 1430, 120, 40, C.pink, '#cf7480', 5); }
    const rock = dusk ? '#8a4a3a' : C.brickLt, rockDk = dusk ? '#6e3a2d' : C.brickDk;
    shape(x, () => smooth(x, [[-60, 760], [-60, 560], [60, 540], [180, 548], [300, 530], [380, 560], [440, 700], [520, 760]]), rock, rockDk, R(x, 250, 500, 300, 300));
    shape(x, () => smooth(x, [[1440, 760], [1500, 640], [1560, 600], [1700, 590], [1850, 600], [2000, 590], [2000, 760]]), rock, rockDk, R(x, 1800, 560, 220, 220));
    dust(x, () => smooth(x, [[-60, 760], [-60, 560], [60, 540], [180, 548], [300, 530], [380, 560], [440, 700], [520, 760]]), 0.7);
    const gnd = dusk ? '#9b5a3a' : '#d9a066', gndDk = dusk ? '#7e4630' : '#c4824a';
    shape(x, () => smooth(x, [[-80, 1200], [-80, 740], [500, 720], [1100, 750], [1600, 720], [2000, 745], [2000, 1200]]), gnd, null, null);
    dust(x, R(x, 0, 720, W, 360));
    shape(x, () => smooth(x, [[-80, 1200], [-80, 930], [600, 900], [1300, 950], [2000, 910], [2000, 1200]]), gndDk, null, null);
    dust(x, R(x, 0, 900, W, 180), 0.7);
    crater(x, 760, 820, 120, 22, gnd, gndDk); crater(x, 1250, 990, 160, 28, gndDk, rockDk);
    cactus(x, 600, 800, 70, 12);
  }

  // peach-to-coral banded sky over brick mesas and khaki sand (title, chorus 1)
  function mesa(x) {
    x.fillStyle = C.coral; x.fillRect(0, 0, W, H);
    const b1 = () => smooth(x, [[-100, 1200], [-100, 300], [500, 270], [1100, 320], [1600, 280], [2100, 310], [2100, 1200]]);
    const b2 = () => smooth(x, [[-100, 1200], [-100, 560], [600, 520], [1300, 570], [2100, 530], [2100, 1200]]);
    shape(x, b1, C.peach, null, null, 0.01); shape(x, b2, '#f6d3a4', null, null, 0.01);
    dust(x, R(x, 0, 0, W, 800)); dust(x, R(x, 0, 0, W, 500), 0.5);
    moon(x, 1500, 170, 58, C.cream, '#d9cfb0', 13);
    shape(x, () => poly(x, [[560, 760], [640, 600], [760, 592], [800, 640], [1080, 630], [1130, 760]]), '#d58a68', '#bf7556', () => poly(x, [[940, 600], [1140, 600], [1140, 780], [1000, 780]]));
    const m1 = () => poly(x, [[-40, 860], [-40, 470], [250, 455], [300, 490], [380, 482], [450, 640], [520, 860]]);
    const m2 = () => poly(x, [[1380, 860], [1450, 560], [1500, 530], [1760, 520], [1800, 560], [1960, 552], [1960, 860]]);
    shape(x, m1, C.brickLt, C.brickDk, () => poly(x, [[300, 440], [520, 440], [560, 900], [380, 900]]));
    shape(x, m2, C.brickLt, C.brickDk, () => poly(x, [[1380, 500], [1520, 500], [1500, 900], [1380, 900]]));
    dust(x, m1, 0.8); dust(x, m2, 0.8);
    [[60, 560, 340, 560], [1500, 640, 1880, 640]].forEach(([a, b, c, d]) => line(x, [[a, b], [c, d]], LD, C.brickDk));
    const gnd = () => smooth(x, [[-80, 1200], [-80, 800], [600, 780], [1200, 805], [2000, 785], [2000, 1200]]);
    shape(x, gnd, '#d6b77a', null, null); dust(x, gnd); dust(x, gnd, 0.6);
    shape(x, () => smooth(x, [[-80, 1200], [-80, 965], [700, 945], [1400, 975], [2000, 950], [2000, 1200]]), '#b9a063', null, null); dust(x, R(x, 0, 945, W, 140), 0.8);
    crater(x, 980, 880, 140, 20, '#c9a96b', '#a89155');
    [[700, 940, 26], [1260, 905, 18], [840, 1030, 34]].forEach(([a, b, s]) => shape(x, () => smooth(x, [[a - s, b], [a - s * 0.7, b - s * 0.7], [a + s * 0.4, b - s * 0.8], [a + s, b]]), C.brickLt, C.brickDk, R(x, a + s * 0.2, b - s, s, s), LD));
  }

  // pale sky meadow with olive hills (pre-chorus)
  function meadow(x) {
    x.fillStyle = C.sky; x.fillRect(0, 0, W, H);
    dust(x, R(x, 0, 0, W, 800), 0.8);
    moon(x, 1680, 190, 70, C.pink, '#cf7480', 23);
    const h1 = () => smooth(x, [[-100, 1200], [-100, 700], [300, 620], [700, 680], [1100, 600], [1500, 660], [2100, 610], [2100, 1200]]);
    shape(x, h1, '#9fbf6a', '#86a656', () => smooth(x, [[1000, 560], [1400, 560], [1500, 800], [1100, 800]])); dust(x, h1, 0.7);
    const h2 = () => smooth(x, [[-100, 1200], [-100, 820], [500, 760], [1000, 810], [1600, 760], [2100, 800], [2100, 1200]]);
    shape(x, h2, C.hill, C.hillDk, () => smooth(x, [[-100, 760], [400, 760], [500, 1100], [-100, 1100]])); dust(x, h2, 0.7);
    const g = () => smooth(x, [[-80, 1200], [-80, 925], [700, 910], [1300, 940], [2000, 915], [2000, 1200]]);
    shape(x, g, C.wall, null, null); dust(x, g); dust(x, g, 0.6);
    for (let fx = 620; fx < 1300; fx += 64) shape(x, () => poly(x, [[fx, 860], [fx, 815], [fx + 10, 804], [fx + 20, 815], [fx + 20, 860]]), C.fence, null, null, LD);
    line(x, [[610, 832], [1310, 832]], LD);
  }

  // night counterpoint: navy sky, cream crater ground (chorus 2)
  function moon2(x) {
    x.fillStyle = '#24304f'; x.fillRect(0, 0, W, H);
    mottle(x, R(x, 0, 0, W, H), MOT_LT, 0.45);
    stars(x, 41, 150, 14);
    planet(x, 1640, 250, 150, C.pink, '#cf7480', '#9a4b58', true);
    moon(x, 260, 190, 60, C.grey, C.greyDk, 43);
    const g = () => smooth(x, [[-80, 1200], [-80, 830], [500, 800], [1100, 840], [1600, 805], [2000, 830], [2000, 1200]]);
    shape(x, g, '#cfc6a8', null, null); dust(x, g); dust(x, g, 0.6);
    shape(x, () => smooth(x, [[-80, 1200], [-80, 960], [700, 940], [1400, 970], [2000, 945], [2000, 1200]]), '#b3aa8c', null, null);
    crater(x, 700, 880, 150, 24, '#cfc6a8', '#a89f80'); crater(x, 1250, 1010, 190, 30, '#b3aa8c', '#8f876c'); crater(x, 1500, 870, 70, 12, '#cfc6a8', '#a89f80');
  }

  const TOWERS = [[120, 230, 380, C.chair], [400, 160, 520, C.pot], [640, 200, 300, '#7a8a6a'], [1260, 220, 460, C.chair], [1520, 170, 340, C.pot], [1740, 210, 560, '#7a8a6a']];
  const WINDOWS = [];
  function city(x) {
    x.fillStyle = '#2e3a2c'; x.fillRect(0, 0, W, H);
    mottle(x, R(x, 0, 0, W, H), MOT_LT, 0.45);
    stars(x, 55, 110, 8);
    moon(x, 960, 150, 60, C.cream, '#d4ceb0', 17);
    x.beginPath(); x.moveTo(260, 470); x.bezierCurveTo(600, 380, 1000, 560, 1360, 400); stroke(x, 30); stroke(x, 30 - 2 * LW, C.skyLt);
    x.beginPath(); x.moveTo(500, 560); x.bezierCurveTo(900, 660, 1300, 520, 1620, 600); stroke(x, 26); stroke(x, 26 - 2 * LW, C.skyLt);
    TOWERS.forEach(([cx, w, h, col], k) => {
      const top = 900 - h, d = col === C.chair ? C.chairDk : col === C.pot ? C.potDk : '#5e6c52';
      shape(x, rr(x, cx - w / 2, top + w * 0.3, w, h, 10), col, d, R(x, cx + w * 0.18, top, w, h + 200));
      shape(x, ell(x, cx, top + w * 0.3, w * 0.62, w * 0.5), col, d, ell(x, cx + w * 0.3, top + w * 0.42, w * 0.62, w * 0.5));
      line(x, [[cx, top - w * 0.2], [cx, top - w * 0.55]], LD); shape(x, ell(x, cx, top - w * 0.6, 10, 10), C.red, null, null, LD);
      for (let j = 0; j < Math.floor(h / 90); j++) for (let i = -1; i <= 1; i += 2) WINDOWS.push([cx + i * w * 0.2 - 16, top + w * 0.55 + j * 90, 32, 44, k * 31 + j * 3 + i]);
    });
    shape(x, () => poly(x, [[-20, 880], [W + 20, 880], [W + 20, 1100], [-20, 1100]]), '#3a4a3a', null, null); dust(x, R(x, 0, 880, W, 200), 0.6);
    shape(x, () => smooth(x, [[-80, 1200], [-80, 960], [500, 940], [1000, 975], [1500, 940], [2000, 960], [2000, 1200]]), '#6cc0b0', '#4f9a8c', R(x, 0, 1010, W, 100));
  }

  const SET = {
    garage: bake((x) => garage(x, false)), garageN: bake((x) => garage(x, true)), desert: bake((x) => desert(x, false)), dusk: bake((x) => desert(x, true)),
    mesa: bake(mesa), meadow: bake(meadow), moon2: bake(moon2), wall: bake(wall), city: bake(city),
  };
  const FR = {
    garage: [[1, 960, 540], [1.2, 1180, 560], [1.2, 760, 520]], garageN: [[1, 960, 540], [1.2, 760, 560], [1.2, 1160, 520]],
    desert: [[1, 960, 540], [1.2, 760, 600], [1.2, 1160, 520]], dusk: [[1, 960, 540], [1.2, 800, 580], [1.2, 1140, 600]],
    mesa: [[1, 960, 540], [1.2, 760, 640], [1.2, 1160, 640]], meadow: [[1, 960, 540], [1.2, 760, 640], [1.2, 1160, 600]],
    moon2: [[1, 960, 540], [1.2, 1160, 640], [1.2, 760, 640]], wall: [[1, 960, 540]], city: [[1, 960, 540], [1.2, 760, 600], [1.2, 1160, 600]],
  };

  function lineIdx(cue, t) { let k = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.25 <= t) k = i; }); return k; }
  function setOf(cue) {
    if (!cue) return 'mesa';
    if (cue.type === 'title') return 'mesa';
    if (cue.type === 'fact' || cue.type === 'facts') return 'wall';
    if (cue.type === 'cta') return 'dusk';
    if (cue.type === 'lyric') {
      const s = cue.section;
      if (s === 'verse') return cue.t0 > DUR * 0.415 ? 'garageN' : 'garage';   // second half of the film: night
      if (s === 'pre') return 'meadow';
      if (s === 'chorus') return cue.t0 > DUR * 0.645 ? 'moon2' : 'mesa';
      if (s === 'call') return 'desert';
      if (s === 'bridge') return 'city';
      if (s === 'outro') return 'dusk';
      return freeSet(cue);
    }
    return 'garage';
  }
  function frameOf(cue, key, t) {
    const L = FR[key]; if (L.length === 1) return L[0];
    if (cue && cue.type === 'lyric') {
      if (cue.section === 'chorus' || cue.section === 'outro') { const d = M.lastOf(M.A.downbeats, t); return L[Math.max(0, Math.floor(d / 2)) % L.length]; }
      return L[lineIdx(cue, t) % L.length];
    }
    if (cue && cue.type === 'title') return L[Math.round(cue.t0) % 2 ? 1 : 0];
    return L[0];
  }

  // ---------- per-set living details (stepped on twos) ----------
  function flask(g, fx, by, k, s, bt) {
    const build = () => { g.beginPath(); g.moveTo(fx - 14, by - 76); g.lineTo(fx - 14, by - 58); g.lineTo(fx - 40, by - 8); g.quadraticCurveTo(fx, by + 2, fx + 40, by - 8); g.lineTo(fx + 14, by - 58); g.lineTo(fx + 14, by - 76); g.closePath(); };
    build(); g.fillStyle = 'rgba(198,229,239,.6)'; g.fill();
    g.save(); build(); g.clip(); const lv = by - 40 - (k ? 6 : 0) - bt * 4;
    g.beginPath(); g.rect(fx - 60, lv, 120, 60); g.fillStyle = k ? C.limeLt : C.pink; g.fill(); line(g, [[fx - 60, lv], [fx + 60, lv]], LD);
    for (let i = 0; i < 3; i++) { const y = by - 8 - ((s * 34 + i * 23 + k * 11) % 46); g.beginPath(); g.arc(fx - 12 + i * 12, y, 3.6, 0, TAU); g.fillStyle = C.cream; g.fill(); stroke(g, 1.8); }
    g.restore(); build(); stroke(g, LW);
  }
  function anim(g, key, t, c) {
    const s = step(t), bi = Math.max(0, c.beatIdx || 0), bt = M.pulse(t, M.A.beats, 10), dn = M.pulse(t, M.A.downbeats, 6);
    if (key === 'garage' || key === 'garageN') {
      const a = Math.sin(s * 1.7) * 0.04 + dn * 0.05;
      g.save(); g.translate(960, 64); g.rotate(a);
      line(g, [[0, 0], [0, 70]], LD);
      shape(g, () => poly(g, [[-46, 120], [-22, 70], [22, 70], [46, 120]]), C.chair, C.chairDk, R(g, 10, 60, 50, 70));
      shape(g, ell(g, 0, 124, 16, 10), key === 'garageN' ? C.yellow : C.cream, null, null, LD);
      g.restore();
      flask(g, 1330, 628, 1, s, bt); flask(g, 1440, 628, 0, s, bt);
      shape(g, rr(g, 1560, 520, 200, 108, 10), C.chair, C.chairDk, R(g, 1560, 600, 200, 40));
      shape(g, ell(g, 1620, 572, 34, 34), C.cream, null, null, LD);
      const na = -2.3 + ((bi * 7) % 5) * 0.4 + bt * 0.15; line(g, [[1620, 572], [1620 + Math.cos(na) * 26, 572 + Math.sin(na) * 26]], LD);
      shape(g, rr(g, 1672, 548, 62, 20, 6), C.crt, null, null, LD); shape(g, rr(g, 1672, 580, 62, 20, 6), C.crt, null, null, LD);
      line(g, [[1720, 520], [1740, 450]], LD); shape(g, ell(g, 1740, 446, 11, 11), bi % 2 ? C.red : C.greyDk, null, null, LD);
    } else if (key === 'wall') {
      // small CRT side prop on the crate: dot on the dark glass hops per beat
      shape(g, rr(g, 1420, 790, 170, 116, 16), C.chair, C.chairDk, R(g, 1420, 880, 170, 30));
      shape(g, rr(g, 1436, 806, 110, 80, 12), C.crt, null, null, LD);
      g.fillStyle = C.limeLt; g.beginPath(); g.arc(1456 + ((bi * 3) % 5) * 18, 846 + ((bi * 7) % 3 - 1) * 14, 5, 0, TAU); g.fill();
      shape(g, ell(g, 1568, 826, 9, 9), C.grey, null, null, LD); shape(g, ell(g, 1568, 860, 7, 7), C.grey, null, null, LD);
      line(g, [[1470, 790], [1450, 740]], LD); shape(g, ell(g, 1450, 736, 8, 8), bi % 2 ? C.red : C.greyDk, null, null, LD);
      flask(g, 1640, 900, 1, s, bt);
    } else if (key === 'desert' || key === 'dusk' || key === 'mesa' || key === 'meadow') {
      if (key === 'dusk') saucer(g, 1640, 150 + Math.sin(s * 1.2) * 8, 0.5, bi % 2);
      else {
        const ux = ((s * 70) % 2600) - 340; let uy = key === 'mesa' ? 360 : 590;
        const sp = c.avoid;   // a sky lyric is up: fly the saucer below (or above) the whole lyric block, never through it
        if (sp && uy + 70 > sp[0] && uy - 90 < sp[1]) uy = sp[1] + 100 < (GROUND[key] || 990) - 60 ? sp[1] + 100 : Math.max(60, sp[0] - 110);
        saucer(g, ux, uy + Math.sin(s * 1.5) * 18, 0.42, bi % 2);
      }
    } else if (key === 'moon2') {
      const ux = W + 400 - ((s * 110) % 2700); saucer(g, ux, 420 + Math.sin(s * 1.4) * 14, 0.5, bi % 2);
      const r = M.rng(900 + bi); for (let i = 0; i < 6; i++) twinkle(g, 120 + r() * 1680, 110 + r() * 600, 8 + 12 * bt + r() * 6, C.cream);
    } else if (key === 'city') {
      WINDOWS.forEach(([wx, wy, ww, wh, k]) => { const on = M.hash(k * 0.91 + Math.floor(bi / 2) * 0.13) > 0.45; shape(g, rr(g, wx, wy, ww, wh, 8), on ? C.yellow : C.crtDk, null, null, LD); });
      for (let i = 0; i < 9; i++) { const y = 975 + (i % 3) * 30, xx = ((i * 260 + s * 60 * (i % 2 ? 1 : -1)) % 2200 + 2200) % 2200 - 140; line(g, [[xx, y], [xx + 90, y]], LD, '#3f8478'); }
    }
    // the eyeball stalks: sway on twos, pupils re-aim every two beats, deterministic blinks
    const P = PLANTS[key];
    if (P) {
      P.forEach(([bx, by, tx, ty, r, k]) => {
        const sway = Math.sin(s * 1.3 + k) * 6 + dn * (k % 2 ? 4 : -4);
        const lk = [(M.hash(Math.floor(bi / 2) * 3.1 + k) - 0.5) * 2, (M.hash(Math.floor(bi / 2) * 5.7 + k) - 0.5) * 1.2];
        const ph = ((step(t) + k * 1.37) % 3.9); eyeStalk(g, bx, by, tx + sway, ty, r, lk, ph < 0.12);
      });
      [[150, 1], [W - 150, -1]].forEach(([bx, d]) => tuft(g, bx + d * 70, GROUND[key] + 4, 1, d));
    }
  }

  // ---------- text: hand-lettered words on in-world objects ----------
  const GHOST = 'rgba(34,35,35,0.5)';   // unsung words: pale but readable ahead of the singer (was 0.15)
  const LAYC = {};
  function lay(g, key, words, maxW, maxH, sizes, lh) {
    if (LAYC[key]) return LAYC[key];
    let best;
    for (const s of sizes) {
      const L = M.layoutWords(g, words, { size: s, family: F, weight: 400, maxW, lineH: lh, align: 'center' });
      const wd = Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x));
      best = { L, s, w: wd, h: (L.rows - 1) * s * lh + s * 0.72 };
      if (L.rows <= 3 && best.h <= maxH) break;
    }
    return (LAYC[key] = best);
  }
  // open-sky lyric layout, shared by the lyric cue and the set props that must keep clear of it.
  // Two stacked rows that both carry a taped hero plaque get extra leading so the plaques never touch.
  function skyLay(g, cue, li) {
    const line0 = cue.lines[li], cap = capOver(line0.t0 - 0.3, line0.t1 + 0.3), floor = H - MG - (cap ? 140 : 0);
    const sizes = [200, 180, 160, 145, 130, 118, 110], maxW = 1500, maxH = (floor - MG) - 120, key = cue.t0 + ':' + li + 'sky' + cap;
    let T = lay(g, key, line0.words, maxW, maxH, sizes, 1.0);
    const hr = [...new Set(T.L.filter((w) => HERO.test(w.w)).map((w) => Math.round(w.y / T.s)))].sort((a, b) => a - b);
    if (hr.some((r, i) => i && r - hr[i - 1] === 1)) T = lay(g, key + 'lh', line0.words, maxW, maxH, sizes, 1.22);
    const top = M.clamp(390 - T.h / 2, MG + 30, floor - T.h);
    return { T, floor, top, oy: top + T.s * 0.74, bottom: top + T.h + T.s * 0.3 };
  }
  function skySpan(g, cue) { // screen-space vertical band every line of a sky lyric cue occupies
    if (!cue || cue.type !== 'lyric' || !(cue.section === 'pre' || cue.section === 'call') || !cue.lines || !cue.lines.length) return null;
    let a = Infinity, b = -Infinity;
    cue.lines.forEach((_, i) => { const k = skyLay(g, cue, i); a = Math.min(a, k.top - k.T.s * 0.3); b = Math.max(b, k.bottom); });
    return [a, b];
  }
  function strip(g, x, y, w, h, seed) { // taped cream paper strip under a hero word in the open sky
    const a = (M.hash(seed) - 0.5) * 0.05;
    g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(a);
    shape(g, rr(g, -w / 2, -h / 2, w, h, 4), C.paper, C.paperDk, R(g, -w / 2, h / 2 - 12, w, 20), LD);
    [[-w / 2 + 6, -h / 2 + 4], [w / 2 - 6, -h / 2 + 4]].forEach(([tx, ty]) => { g.save(); g.translate(tx, ty); g.rotate(tx < 0 ? -0.6 : 0.6); g.globalAlpha = 0.85; shape(g, rr(g, -28, -11, 56, 22, 2), C.tape, null, null, 1.6); g.restore(); });
    g.restore();
  }
  // each word is lettered on in 3 steps on twos (a sign painter's left-to-right pass), then holds still
  function words(g, T, ox, oy, t, o) {
    const s = T.s;
    for (const w of T.L) {
      const x = ox + w.x, y = oy + w.y, lt = t - (w.s ?? -9) + 0.06;
      const hero = HERO.test(w.w);
      if (lt < 0) { M.text(g, w.w, x, y, { size: s, family: F, weight: 400, color: o.ghost || GHOST }); continue; }
      if (hero && o.strip) strip(g, x - s * 0.14, y - s * 0.76, w.width + s * 0.28, s * 0.98, w.x + oy);
      const p = Math.min(1, (Math.floor(lt * 12) + 1) / 3);
      if (p < 1) M.text(g, w.w, x, y, { size: s, family: F, weight: 400, color: o.ghost || GHOST });
      g.save(); g.beginPath(); g.rect(x - 20, y - s * 1.1, (w.width + 40) * p, s * 1.5); g.clip();
      M.text(g, w.w, x, y, { size: s, family: F, weight: 400, color: hero ? C.brick : INK });
      g.restore();
    }
  }
  function tag(g, str, x, y, size, o = {}) {
    const st = { size, family: FL, weight: 800, tracking: 0.04 }, tw = M.measure(g, str, st), w = tw + size * 1.1, h = size * 1.75;
    const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    shape(g, rr(g, x0, y, w, h, 6), o.bg || C.paper, o.dk || C.paperDk, R(g, x0, y + h * 0.82, w, h), LD);
    shape(g, ell(g, x0 + w / 2, y + 7, 5, 5), C.red, null, null, 1.6);
    M.text(g, str, x0 + size * 0.55, y + h * 0.5 + size * 0.38, { ...st, color: o.fg || INK });
    return w;
  }
  function tack(g, x, y, col) { shape(g, ell(g, x, y, 10, 10), col, null, null, LD); g.fillStyle = C.cream; g.beginPath(); g.arc(x - 3, y - 3, 2.6, 0, TAU); g.fill(); }
  function board(g, x, y, w, h) { // pinned paper sheet
    shape(g, rr(g, x, y, w, h, 6), C.paper, C.paperDk, R(g, x, y + h - 22, w, 40));
    tack(g, x + 30, y + 26, C.red); tack(g, x + w - 30, y + 26, C.yellow);
  }
  function banner(g, x, y, w, h, t) { // cloth banner on two poles, bottom edge flutters on twos
    const s = step(t), dn = M.pulse(t, M.A.downbeats, 6);
    [x - 40, x + w + 40].forEach((px) => { shape(g, rr(g, px - 11, y - 64, 22, H + 80 - y, 4), C.table, C.tableDk, R(g, px + 3, y - 70, 12, H)); shape(g, ell(g, px, y - 70, 15, 15), C.yellow, null, null, LD); });
    line(g, [[x - 40, y - 56], [x - 20, y - 30], [x, y]], LD); line(g, [[x + w + 40, y - 56], [x + w + 20, y - 30], [x + w, y]], LD);
    const build = () => {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h);
      const n = 12; for (let i = n - 1; i >= 0; i--) { const xx = x + w * i / n, yy = y + h + Math.sin(i * 1.4 + s * 4) * 5 + dn * Math.sin(i) * 4; g.lineTo(xx, yy); }
      g.closePath();
    };
    shape(g, build, C.paper, C.paperDk, R(g, x, y + h - 18, w, 60));
    line(g, [[x + 10, y + 14], [x + w - 10, y + 14]], LD, C.paperDk);
    [[x + 16, y + 16], [x + w - 16, y + 16]].forEach(([a, b]) => shape(g, ell(g, a, b, 6, 6), C.grey, null, null, 1.8));
  }
  function signboard(g, x, y, w, h) { // painted plank sign on two posts
    [x + w * 0.2, x + w * 0.8].forEach((px) => shape(g, rr(g, px - 16, y + h, 32, H + 60 - y - h, 3), C.table, C.tableDk, R(g, px + 4, y + h, 14, H)));
    shape(g, rr(g, x - 24, y - 24, w + 48, h + 48, 8), C.table, C.tableDk, R(g, x - 24, y + h + 4, w + 48, 30));
    shape(g, rr(g, x, y, w, h, 4), C.paper, C.paperDk, R(g, x, y + h - 16, w, 30), LD);
    [[x - 10, y - 10], [x + w + 10, y - 10], [x - 10, y + h + 10], [x + w + 10, y + h + 10]].forEach(([a, b]) => { g.fillStyle = INK; g.beginPath(); g.arc(a, b, 3.4, 0, TAU); g.fill(); });
  }
  function rise(lt, d = 0.25) { return M.ease.outBack(M.clamp(Math.floor(lt * 12) / 12 / d)); }
  function popAt(g, cx, cy, p, fn) { if (p <= 0.001) return; g.save(); g.translate(cx, cy); g.scale(p, p); g.translate(-cx, -cy); fn(); g.restore(); }
  function lettering(g, rows, cx, y0, size, LT, gap) { // title/cta rows lettered on, row after row
    let y = y0;
    rows.forEach((r, i) => {
      const st = { size, family: F, weight: 400 }, sp = M.measure(g, ' ', st); let wx = cx - M.measure(g, r, st) / 2;
      r.split(' ').forEach((w, j) => {
        const ww = M.measure(g, w, st), lt = LT - 0.25 - i * 0.22 - j * 0.07;
        if (lt >= 0) { const p = Math.min(1, (Math.floor(lt * 12) + 1) / 3); g.save(); g.beginPath(); g.rect(wx - 20, y - size, (ww + 40) * p, size * 1.4); g.clip(); M.text(g, w, wx, y, { ...st, color: HERO.test(w) ? C.brick : INK }); g.restore(); }
        wx += ww + sp;
      });
      y += size * gap;
    });
  }

  window.STYLE = {
    name: 'eracartoonscifi',
    fonts: [`400 100px "${F}"`, `800 30px "${FL}"`, `700 30px "${FL}"`],
    bg(g, c) {
      // before the first cue the film opens on that cue's set, so frame 0 is already a finished scene
      const cue = c.cue || (CUES[0] && c.t < CUES[0].t0 ? CUES[0] : null), key = setOf(cue), [z, fx, fy] = frameOf(cue, key, c.t);
      const hw = W / (2 * z), hh = H / (2 * z), cx = M.clamp(fx, hw, W - hw), cy = M.clamp(fy, hh, H - hh);
      g.fillStyle = C.wall; g.fillRect(0, 0, W, H);
      g.drawImage(SET[key], (cx - hw) * SS, (cy - hh) * SS, hw * 2 * SS, hh * 2 * SS, 0, 0, W, H);
      const sp = skySpan(g, cue), toSet = (y) => (y - H / 2) / z + cy;   // lyric band, in set coordinates
      g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-cx, -cy); anim(g, key, c.t, { ...c, avoid: sp && [toSet(sp[0]), toSet(sp[1])] }); g.restore();
    },
    cues: {
      title(g, cue, c) {
        const { lt, dur } = c, first = cue.t0 < 0.05, LT = first ? lt + 1.2 : lt;
        if (dur - lt < 0.12) return;
        if (!cue.text) return;
        const ws = cue.text.split(' '), maxW = W - MG * 2 - 340;
        let rows = ws.length <= 2 ? [cue.text] : [ws.slice(0, 2).join(' '), ws.slice(2).join(' ')];
        let size = Math.min(...rows.map((r) => M.fit(g, r, maxW, { family: F, weight: 400 }, 100, first ? 240 : 210)));
        if (rows.some((r) => M.measure(g, r, { size, family: F, weight: 400 }) > maxW)) {   // long title: wrap into more rows, never below 100 px
          for (size = 150; size >= 100; size -= 10) { rows = M.wrap(g, cue.text, maxW, { size, family: F, weight: 400 }); if (rows.length <= 3) break; }
          size = Math.max(100, size);
        }
        const tw = Math.max(...rows.map((r) => M.measure(g, r, { size, family: F, weight: 400 })));
        const sw = tw + 150, sh = rows.length * size * 0.95 + 90, sx = W / 2 - sw / 2, sy = 440 - sh / 2;
        const p = rise(LT, 0.25); if (p <= 0) return;
        g.save(); g.translate(0, (1 - p) * 500);
        signboard(g, sx, sy, sw, sh);
        lettering(g, rows, W / 2, sy + 45 + size * 0.74, size, LT, 0.95);
        if (cue.sub) { const lt2 = LT - 0.7; if (lt2 > 0) popAt(g, W / 2, sy + sh + 70, rise(lt2, 0.2), () => tag(g, cue.sub, W / 2, sy + sh + 70, 34, { align: 'center' })); }
        g.restore();
        if (cue.kicker) { const k2 = LT - 0.05; if (k2 > 0) popAt(g, W / 2, MG + 30, rise(k2, 0.2), () => tag(g, cue.kicker.toUpperCase(), W / 2, MG, 30, { align: 'center' })); }
      },

      lyric(g, cue, c) {
        const { t } = c, sec = cue.section;
        const mode = sec === 'verse' ? 'board' : (sec === 'pre' || sec === 'call') ? 'sky' : sec === 'bridge' ? 'sign' : 'banner';
        const li = lineIdx(cue, t), line0 = cue.lines[li], next = cue.lines[li + 1];
        const exitT = Math.min(line0.t1 + 0.4, next ? next.t0 - 0.25 : Infinity, cue.t1 - 0.05);
        if (t < line0.t0 - 0.25 || t > exitT) return;
        const cap = capOver(line0.t0 - 0.3, line0.t1 + 0.3);
        const floor = H - MG - (cap ? 140 : 0);
        const big = mode === 'banner' || mode === 'sky';
        const sizes = big ? [200, 180, 160, 145, 130, 118, 110] : [160, 145, 130, 118, 110];
        const maxW = mode === 'banner' ? 1440 : mode === 'sky' ? 1500 : 1380;
        const maxH = (floor - MG) - (mode === 'sky' ? 120 : 260);
        const T = mode === 'sky' ? skyLay(g, cue, li).T : lay(g, cue.t0 + ':' + li + mode + cap, line0.words, maxW, maxH, sizes, 1.0);
        const lt0 = t - (line0.t0 - 0.25), first = li === 0;
        if (mode === 'board') {
          const bw = T.w + 170, bh = T.h + 140, bx = W / 2 - bw / 2, by = M.clamp((MG + floor) / 2 - bh / 2 - 30, MG, floor - bh);
          popAt(g, W / 2, by, first ? rise(lt0, 0.2) : 1, () => board(g, bx, by, bw, bh));
          if (first && lt0 < 0.17) return;
          words(g, T, W / 2, by + 74 + T.s * 0.74, t, {});
        } else if (mode === 'sky') {
          words(g, T, W / 2, skyLay(g, cue, li).oy, t, { strip: true });
        } else if (mode === 'banner') {
          const bw = T.w + 150, bh = T.h + 120, bx = W / 2 - bw / 2, by = M.clamp((MG + floor) / 2 - bh / 2 - 70, MG + 70, floor - bh - 30);
          const dy = first ? (1 - rise(lt0, 0.25)) * -(by + bh + 40) : 0;
          g.save(); g.translate(0, dy); banner(g, bx, by, bw, bh, t); g.restore();
          if (first && lt0 < 0.2) return;
          words(g, T, W / 2, by + 62 + T.s * 0.74, t, {});
        } else {
          const bw = T.w + 150, bh = T.h + 110, bx = W / 2 - bw / 2, by = M.clamp((MG + floor) / 2 - bh / 2 - 80, MG + 30, floor - bh - 60);
          const dy = first ? (1 - rise(lt0, 0.25)) * 700 : 0;
          g.save(); g.translate(0, dy); signboard(g, bx, by, bw, bh); g.restore();
          if (first && lt0 < 0.2) return;
          words(g, T, W / 2, by + 55 + T.s * 0.74, t, {});
        }
      },

      fact(g, cue, c) {
        const { lt, dur } = c, outLt = lt - (dur - 0.16);
        const sw = 1000, sh = 600, sx = MG + 30, sy = MG + 120;
        const q = Math.floor(lt * 12) / 12, slap = M.clamp(q / 0.17), fall = outLt > 0 ? M.clamp(outLt / 0.16) : 0;
        const big = String(cue.big || '');   // a too-long multi-word fact wraps to rows at 110 px
        let tsz = M.fit(g, big, sw - 140, { family: F, weight: 400 }, 110, 300), bigL = [big];
        if (M.measure(g, big, { size: tsz, family: F, weight: 400 }) > (sw - 140) * 1.03 && big.includes(' ')) { tsz = 110; bigL = M.wrap(g, big, sw - 140, { size: tsz, family: F, weight: 400 }).slice(0, 3); }
        g.save(); g.translate(sx + sw / 2, sy); g.rotate(-0.014 + fall * 0.12); g.translate(0, (1 - slap) * -40 + fall * fall * 500); const k = 1 + (1 - slap) * 0.06; g.scale(k, k); g.translate(-(sx + sw / 2), -sy);
        if (lt >= 0) {
          shape(g, rr(g, sx, sy, sw, sh, 6), C.paper, C.paperDk, R(g, sx, sy + sh - 26, sw, 40));
          line(g, [[sx + 60, sy + sh - 120], [sx + sw - 60, sy + sh - 120]], LD, C.paperDk);
          tack(g, sx + 34, sy + 30, C.red); tack(g, sx + sw - 34, sy + 30, C.red);
          const l2 = lt - 0.25;
          if (l2 >= 0 && big) { const p = Math.min(1, (Math.floor(l2 * 12) + 1) / 4), tw = Math.max(...bigL.map((b) => M.measure(g, b, { size: tsz, family: F, weight: 400 })));
            g.save(); g.beginPath(); g.rect(sx + sw / 2 - tw / 2 - 20, sy, (tw + 40) * p, sh); g.clip();
            bigL.forEach((b, i) => M.text(g, b, sx + sw / 2, sy + sh / 2 + tsz * 0.3 - 20 + (i - (bigL.length - 1) / 2) * tsz * 0.95, { size: tsz, family: F, weight: 400, color: C.brick, align: 'center' })); g.restore(); }
        }
        g.restore();
        if (outLt > 0) return;
        if (cue.kicker) popAt(g, sx + 140, MG, rise(lt - 0.1, 0.2), () => tag(g, cue.kicker.toUpperCase(), sx, MG, 32));
        const lx = sx + sw + 70, lw = W - MG - lx;
        const lines = cue.label ? M.wrap(g, cue.label, lw - 70, { size: 46, family: FL, weight: 700 }) : [];
        const ch = lines.length * 60 + 80, cy0 = sy + 30;
        if (lines.length) popAt(g, lx + lw / 2, cy0, rise(lt - 0.45, 0.2), () => {
          g.save(); g.translate(lx + lw / 2, cy0); g.rotate(0.02); g.translate(-(lx + lw / 2), -cy0);
          shape(g, rr(g, lx, cy0, lw, ch, 4), C.cream, C.paperDk, R(g, lx, cy0 + ch - 16, lw, 30));
          tack(g, lx + lw / 2, cy0 + 22, C.yellow);
          lines.forEach((l, i) => M.text(g, l, lx + 36, cy0 + 92 + i * 60, { size: 46, family: FL, weight: 700, color: INK }));
          g.restore();
        });
        if (cue.note) {
          const nl = M.wrap(g, cue.note, lw - 60, { size: 32, family: FL, weight: 700 }), ny = lines.length ? cy0 + ch + 50 : cy0, nh = nl.length * 44 + 50;
          popAt(g, lx + lw / 2, ny, rise(lt - 0.65, 0.2), () => {
            g.save(); g.translate(lx + lw / 2, ny); g.rotate(-0.025); g.translate(-(lx + lw / 2), -ny);
            shape(g, rr(g, lx, ny, lw, nh, 4), C.paper, C.paperDk, R(g, lx, ny + nh - 12, lw, 24), LD);
            g.save(); g.translate(lx + 40, ny); g.rotate(-0.5); g.globalAlpha = 0.85; shape(g, rr(g, -32, -12, 64, 24, 2), C.tape, null, null, 1.6); g.restore();
            nl.forEach((l, i) => M.text(g, l, lx + 30, ny + 64 + i * 44, { size: 32, family: FL, weight: 700, color: INK }));
            g.restore();
          });
        }
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c, outLt = lt - (dur - 0.16);
        const n = (cue.items || []).length, cols = n <= 4 ? 2 : 3, nr = Math.ceil(n / cols), gx = cols === 2 ? 60 : 44;
        const cap = capOver(cue.t0, cue.t1) ? 110 : 0;   // keep the bottom caption strip clear
        const gw = (W - 2 * MG - gx * (cols - 1)) / cols, gh = Math.min(330, (H - 2 * MG - 100 - cap - 40 * (nr - 1)) / nr), rot = [-0.016, 0.012, 0.01, -0.013];
        (cue.items || []).forEach((it, k) => {
          const mx = MG + (k % cols) * (gw + gx), my = MG + 100 + Math.floor(k / cols) * (gh + 40);
          const l2 = t - Math.min(it.t, cue.t1 - 0.9 - (n - 1 - k) * 0.03); if (l2 < 0) return;   // a late item is pulled in so every card is lettered well before the exit
          const q = Math.floor(l2 * 12) / 12, slap = M.clamp(q / 0.17), fall = outLt > 0 ? M.clamp(outLt / 0.16) : 0;
          g.save(); g.translate(mx + gw / 2, my); g.rotate(rot[k % 4] + fall * (k % 2 ? 0.1 : -0.1)); g.translate(0, (1 - slap) * -30 + fall * fall * 600); const sc = 1 + (1 - slap) * 0.06; g.scale(sc, sc); g.translate(-(mx + gw / 2), -my);
          shape(g, rr(g, mx, my, gw, gh, 5), k % 2 ? C.cream : C.paper, C.paperDk, R(g, mx, my + gh - 20, gw, 30));
          tack(g, mx + gw / 2, my + 24, k % 2 ? C.yellow : C.red);
          const tsz = Math.min(gh * 0.5, M.fit(g, it.big, gw - 100, { family: F, weight: 400 }, 90, 170));
          if (l2 > 0.2) { const p = Math.min(1, (Math.floor((l2 - 0.2) * 12) + 1) / 3), tw = M.measure(g, it.big, { size: tsz, family: F, weight: 400 });
            g.save(); g.beginPath(); g.rect(mx + gw / 2 - tw / 2 - 20, my, (tw + 40) * p, gh); g.clip();
            M.text(g, it.big, mx + gw / 2, my + gh * 0.5 + tsz * 0.24, { size: tsz, family: F, weight: 400, color: C.brick, align: 'center' }); g.restore(); }
          if (l2 > 0.4 && it.label) M.text(g, it.label, mx + gw / 2, my + gh - 44, { size: M.fit(g, it.label, gw - 60, { family: FL, weight: 700 }, 26, 36), family: FL, weight: 700, color: INK, align: 'center' });
          g.restore();
        });
        if (cue.kicker && outLt < 0) popAt(g, W / 2, MG, rise(lt, 0.2), () => tag(g, cue.kicker.toUpperCase(), W / 2, MG - 4, 32, { align: 'center' }));
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        if (dur - lt < 0.1) return;
        if (!cue.text) return;
        const st = { size: 36, family: FL, weight: 700 }, cl = M.wrap(g, cue.text, W - 2 * MG - 64, st).slice(0, 3);
        const w = Math.max(...cl.map((l) => M.measure(g, l, st))) + 64, h = 78 + (cl.length - 1) * 46, x = MG, y = H - MG - h;
        popAt(g, x, y + h, rise(lt, 0.2), () => {
          shape(g, rr(g, x, y, w, h, 6), C.paper, C.paperDk, R(g, x, y + h - 14, w, 30));
          g.save(); g.translate(x + 10, y + 4); g.rotate(-0.5); g.globalAlpha = 0.85; shape(g, rr(g, -30, -11, 60, 22, 2), C.tape, null, null, 1.6); g.restore();
          cl.forEach((l, i) => M.text(g, l, x + 32, y + 52 + i * 46, { ...st, color: INK }));
        });
      },

      cta(g, cue, c) {
        const { lt } = c;
        const lines = String(cue.text || MAIN).split('|').map((s) => s.trim()).filter(Boolean);
        if (!lines.length && !cue.date && !cue.kicker && !cue.sub) return;
        const size = lines.length ? Math.min(...lines.map((l) => M.fit(g, l, W - MG * 2 - 360, { family: F, weight: 400 }, 90, 170))) : 0;
        const tw = lines.length ? Math.max(...lines.map((l) => M.measure(g, l, { size, family: F, weight: 400 }))) : 0;
        const sw = tw + 140, sh = lines.length ? lines.length * size * 0.95 + 80 : 0, sx = W / 2 - sw / 2, sy = MG + (lines.length ? 30 : 160);
        const p = rise(lt, 0.25);
        if (p > 0 && lines.length) { g.save(); g.translate(0, (1 - p) * 700); signboard(g, sx, sy, sw, sh); lettering(g, lines, W / 2, sy + 40 + size * 0.74, size, lt, 0.95); g.restore(); }
        let y = sy + sh + 50;
        if (cue.kicker) popAt(g, W / 2, y, rise(lt - 0.7, 0.2), () => tag(g, cue.kicker, W / 2, y, 30, { align: 'center' }));
        y += 80;
        if (cue.date) {
          const st = { size: 84, family: F, weight: 400 }, dw = M.measure(g, cue.date, st) + 110, dh = 112, dx = W / 2 - dw / 2, dy = y;
          popAt(g, W / 2, dy, rise(lt - 1.0, 0.25), () => {
            line(g, [[dx + 40, dy - 30], [dx + 40, dy]], LD); line(g, [[dx + dw - 40, dy - 30], [dx + dw - 40, dy]], LD);
            shape(g, rr(g, dx, dy, dw, dh, 8), C.brick, C.brickDk, R(g, dx, dy + dh - 16, dw, 30));
            M.text(g, cue.date, W / 2, dy + dh / 2 + 28, { ...st, color: C.paper, align: 'center' });
          });
        }
        if (cue.sub) {
          const parts = cue.sub.split(' · '), st = { size: 28, family: FL, weight: 800, tracking: 0.04 };
          const ws = parts.map((s) => M.measure(g, s, st) + 31), gap = 22, tot = ws.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
          const idx = parts.map((_, i) => i), half = Math.ceil(parts.length / 2);
          const rows = tot <= W - 2 * MG ? [idx] : [idx.slice(0, half), idx.slice(half)];
          rows.forEach((row, ri) => {
            const rw = row.reduce((a, i) => a + ws[i], 0) + gap * (row.length - 1); let x = W / 2 - rw / 2;
            const yy = H - MG - 49 - (rows.length - 1 - ri) * 66;
            row.forEach((i) => { const xx = x; popAt(g, xx + ws[i] / 2, yy + 49, rise(lt - 1.5 - i * 0.12, 0.2), () => tag(g, parts[i], xx, yy, 28)); x += ws[i] + gap; });
          });
        }
      },
    },
    post(g, c) { c.M.grain(g, c.W, c.H, c.frame, 0.02); },
  };
})();
