/* STYLE: era8bit — 1985 8-bit side-scroller (NES-era platformer grammar).
 * Ported from the huashu-art-motion recipe 14_8bit (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf).
 * Kept from the recipe: the whole world is painted per pixel on a 240x135 framebuffer (1 low px = 8 screen px) and
 * blitted x8 nearest-neighbour; 16x6 bricks with a 1 px mortar highlight on the top and left edge, rows offset by 8;
 * skies in three flat blue bands joined only by (x+y)%2 checkerboard dither (the NES's one way to make a gradient);
 * every sprite part gets its own 1 px black outline (the "spriteize" pass: alpha threshold, palette, 4-neighbour
 * outline) — here applied to the Press Start 2P lettering, which is rasterised at 16 px and blown up on the grid;
 * the HUD sits on the full-res grid with a hard dark drop shadow; all loops are stepped animation in whole pixels
 * (coin spin 4 frames, block bump half-sine, clouds 1 px per step, palette-cycled ? blocks).
 * Not ported: the girl, the cat, the room. No characters, no game names, no logos.
 * Composition rule: one side-scrolling screen — the HUD row on top, a band of sky that holds the words on the
 * 8 px grid, a level of blocks / pipes / hills scrolling sideways under the fixed words, the ground slab across the
 * bottom sixth. Gold (the coin) is the one accent: the hero word, the key number, the date.
 */
(function () {
  const W = 1920, H = 1080, S = 8, LW = 240, LH = 135, PER = 480, GY = 112;
  const FONT = 'Press Start 2P';
  const C = {
    black: '#000000', white: '#fcfcfc', gray: '#bcbcbc', dgray: '#7c7c7c', navy: '#0b1d24',
    brick: '#d85214', mortar: '#fbe2a6', plate: '#881400',
    sky0: '#0856ef', sky1: '#47c4f8', sky2: '#aae9fb', blueDk: '#0838a8',
    gold: '#f1bc08', goldHi: '#f8e858', goldDk: '#c89010', wood: '#a77f06', woodHi: '#eeba18',
    green: '#0dc405', greenHi: '#62ee58', greenDk: '#0a8a04',
    red: '#e82704', ghostSky: '#e4e4e4', ghostDk: '#e4e4e4', ghostSun: '#e4e4e4', redDk: '#7c0b02', orange: '#f39d48', teal: '#0b988a', deep: '#064556',
  };
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const BEATS = M.A.beats, DOWNS = M.A.downbeats;
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const up = (s) => String(s || '').normalize('NFC').toUpperCase();   // every optional field (kicker, sub, label, date, note) may be missing
  const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); if (fn) fn(x, w, h); return cv; };
  const R = (x, X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
  const snap = (v) => Math.round(v / S) * S;

  // ---------- pixel primitives (low-res) ----------
  function disc(x, cx, cy, r, col) { for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy + 0.5)); R(x, cx - w, cy + dy, w * 2 + 1, 1, col); } }
  function cloud(x, cx, cy, k, body, shade) {
    const B = [[-9, 2, 6], [0, -2, 8], [9, 2, 6]].map(([dx, dy, r]) => [cx + Math.round(dx * k), cy + Math.round(dy * k), Math.round(r * k)]);
    const bw = Math.round(15 * k);
    B.forEach(([a, b, r]) => disc(x, a, b, r + 1, C.black)); R(x, cx - bw - 1, cy + 1, bw * 2 + 2, Math.round(6 * k) + 1, C.black);
    B.forEach(([a, b, r]) => disc(x, a, b, r, body)); R(x, cx - bw, cy + 1, bw * 2, Math.round(6 * k), body);
    if (shade) { R(x, cx - bw + 1, cy + Math.round(5 * k), bw * 2 - 2, 1, shade); B.forEach(([a, b, r]) => R(x, a - 2, b - r + 2, 2, 1, C.white)); }
  }
  function hill(x, cx, base, r, col, top, spot) {
    for (let X = cx - r - 1; X <= cx + r + 1; X++) {
      const dx = X - cx, ho = Math.sqrt(Math.max(0, (r + 1) * (r + 1) - dx * dx)), hi = Math.sqrt(Math.max(0, r * r - dx * dx));
      if (ho <= 0) continue;
      R(x, X, Math.round(base - ho * 1.15), 1, Math.ceil(ho * 1.15) + 1, top);
      if (hi > 0) R(x, X, Math.round(base - hi * 1.15), 1, Math.ceil(hi * 1.15) + 1, col);
    }
    if (spot) for (const [dx, dy] of [[-Math.round(r * 0.35), -Math.round(r * 0.5)], [Math.round(r * 0.3), -Math.round(r * 0.6)], [0, -Math.round(r * 0.25)]]) { R(x, cx + dx, base + dy, 2, 4, spot); }
  }
  function bricks(x, y0, y1, w, body, hi, mortar) {
    R(x, 0, y0, w, y1 - y0, mortar || C.black);
    for (let r = 0; y0 + 1 + r * 7 < y1; r++) { const y = y0 + 1 + r * 7; for (let X = -16 + (r % 2 ? 8 : 0); X < w; X += 16) { R(x, X, y, 15, 6, body); R(x, X, y, 15, 1, hi); R(x, X, y, 1, 6, hi); } }
  }
  function pipe(x, px, top) {
    R(x, px - 1, top - 1, 34, 14, C.black); R(x, px, top, 32, 12, C.green); R(x, px + 3, top, 3, 12, C.greenHi); R(x, px + 24, top, 6, 12, C.greenDk);
    R(x, px + 1, top + 12, 30, GY - top - 12, C.black); R(x, px + 2, top + 13, 28, GY - top - 13, C.green); R(x, px + 5, top + 13, 3, GY - top - 13, C.greenHi); R(x, px + 22, top + 13, 6, GY - top - 13, C.greenDk);
  }
  // ? block / used block / brick block, 16x16 low px
  const QM = ['.XXXX.', 'XX..XX', '....XX', '...XX.', '..XX..', '......', '..XX..'];
  function qblock(x, X, Y, kind, tone, u = 1) {
    const r = (a, b, w, h, col) => R(x, X + a * u, Y + b * u, w * u, h * u, col);
    r(0, 0, 16, 16, C.black);
    if (kind === 'b') { r(0, 0, 16, 15, C.brick); for (const yy of [0, 4, 8, 12]) { r(0, yy, 16, 1, C.mortar); const off = (yy / 4) % 2 ? 4 : 0; for (let xx = off; xx < 16; xx += 8) r(xx, yy, 1, 4, C.mortar); } r(0, 15, 16, 1, C.black); return; }
    const base = kind === 'u' ? C.wood : tone;
    r(1, 1, 14, 14, base); r(1, 1, 14, 1, kind === 'u' ? C.woodHi : C.mortar); r(1, 1, 1, 14, kind === 'u' ? C.woodHi : C.mortar);
    for (const [a, b] of [[2, 2], [13, 2], [2, 13], [13, 13]]) r(a, b, 1, 1, C.black);
    if (kind === 'q') QM.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'X') { r(5 + i, 4 + j, 1, 1, C.redDk); r(6 + i, 5 + j, 1, 1, C.black); } }));
    if (kind === 'q') QM.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'X') r(5 + i, 4 + j, 1, 1, C.redDk); }));
  }
  const COINW = [6, 4, 2, 4];
  function coin(x, X, Y, f, u = 1) {
    const w = COINW[f & 3], ox = X + ((6 - w) >> 1) * u;
    R(x, ox - u, Y - u, (w + 2) * u, 14 * u, C.black); R(x, ox, Y, w * u, 12 * u, C.gold);
    R(x, ox, Y, Math.max(1, w >> 2) * u, 12 * u, C.goldHi);
    if (w >= 4) R(x, ox + (w >> 1) * u, Y + 3 * u, u, 6 * u, C.goldDk);
  }
  // sky: flat bands, 2-row checkerboard dither at each boundary (NES gradient)
  function skyBands(x, bands) {
    for (let y = 0; y < LH; y++) {
      let k = 0; while (k < bands.length - 1 && y >= bands[k][1]) k++;
      R(x, 0, y, LW, 1, bands[k][0]);
      for (let b = 0; b < bands.length - 1; b++) {
        const e = bands[b][1];
        if (y >= e - 2 && y < e + 2) for (let X = (y & 1); X < LW; X += 2) R(x, X, y, 1, 1, y < e ? bands[b + 1][0] : bands[b][0]);
      }
    }
  }
  const twice = (fn) => { fn(0); fn(PER); fn(-PER); };

  // ---------- worlds ----------
  const DAYSKY = [[C.sky0, 62], [C.sky1, 92], [C.sky2, 999]];
  const WORLDS = {
    day: {
      spd: 16, ghost: C.ghostSky,
      sky: (x) => skyBands(x, DAYSKY),
      far: (x) => twice((o) => {
        hill(x, o + 60, GY, 26, C.green, C.black, C.greenDk); hill(x, o + 96, GY, 14, C.greenHi, C.black, C.green);
        hill(x, o + 300, GY, 20, C.green, C.black, C.greenDk); hill(x, o + 420, GY, 12, C.greenHi, C.black, C.green);
        cloud(x, o + 40, 9, 0.8, C.white, C.sky1); cloud(x, o + 180, 8, 0.9, C.white, C.sky1); cloud(x, o + 330, 10, 0.7, C.white, C.sky1);
      }),
      near: (x) => {
        twice((o) => { cloud(x, o + 150, GY - 4, 0.8, C.green, C.greenDk); cloud(x, o + 380, GY - 4, 1, C.green, C.greenDk); pipe(x, o + 236, 96); pipe(x, o + 440, 98); });
        bricks(x, GY, LH, PER, C.brick, C.mortar);
      },
      blocks: [[64, 84, 'q'], [96, 84, 'b'], [112, 84, 'q'], [128, 84, 'b'], [144, 84, 'q'], [316, 80, 'q'], [372, 84, 'b'], [388, 84, 'b']],
    },
    tree: {
      spd: 18, ghost: C.ghostSky,
      sky: (x) => skyBands(x, DAYSKY),
      far: (x) => twice((o) => { cloud(x, o + 90, 9, 0.9, C.white, C.sky1); cloud(x, o + 260, 8, 0.7, C.white, C.sky1); cloud(x, o + 400, 10, 0.8, C.white, C.sky1); }),
      near: (x) => {
        const tree = (o, cx, top, half) => {
          R(x, o + cx - 5, top + 6, 10, LH - top, C.black); R(x, o + cx - 4, top + 6, 8, LH - top, C.wood); R(x, o + cx - 2, top + 6, 2, LH - top, C.woodHi);
          R(x, o + cx - half - 1, top - 1, half * 2 + 2, 9, C.black); R(x, o + cx - half, top, half * 2, 7, C.green); R(x, o + cx - half, top, half * 2, 1, C.greenHi);
          for (let X = cx - half + 3; X < cx + half - 3; X += 6) R(x, o + X, top + 3, 2, 2, C.greenDk);
          R(x, o + cx - half - 1, top - 1, 1, 1, C.sky2); R(x, o + cx + half, top - 1, 1, 1, C.sky2);
        };
        twice((o) => { tree(o, 40, 96, 26); tree(o, 128, 88, 18); tree(o, 210, 100, 30); tree(o, 330, 92, 22); tree(o, 430, 98, 20); });
        R(x, 0, GY + 4, PER, LH - GY - 4, C.blueDk); R(x, 0, GY + 4, PER, 2, C.sky0);
      },
      water: true,
      blocks: [[124, 72, 'q'], [330, 66, 'q']],
    },
    under: {
      spd: 12, ghost: C.ghostDk,
      sky: (x) => R(x, 0, 0, LW, LH, C.black),
      far: null,
      near: (x) => {
        bricks(x, 0, 8, PER, C.teal, C.sky2);
        twice((o) => {
          for (const [cx, h] of [[40, 1], [176, 1], [360, 1]]) for (let j = 0; j < h; j++) qblock(x, o + cx, GY - 16 - j * 16, 'b', 0);
          pipe(x, o + 270, 98);
        });
        bricks(x, GY, LH, PER, C.teal, C.sky2);
        // recolour the brick columns to the underground teal
        const im = x.getImageData(0, 0, PER, LH), d = im.data;
        for (let i = 0; i < d.length; i += 4) { if (d[i] === 0xd8 && d[i + 1] === 0x52) { d[i] = 0x0b; d[i + 1] = 0x98; d[i + 2] = 0x8a; } else if (d[i] === 0xfb && d[i + 1] === 0xe2) { d[i] = 0xaa; d[i + 1] = 0xe9; d[i + 2] = 0xfb; } }
        x.putImageData(im, 0, 0);
      },
      coins: [[90, 88], [100, 88], [110, 88], [120, 88], [220, 84], [230, 84], [240, 84], [400, 90], [410, 90], [420, 90], [430, 90]],
      blocks: [[300, 80, 'q']],
    },
    sky: {
      spd: 30, ghost: C.ghostSky, beatBump: true,
      sky: (x) => skyBands(x, [[C.sky0, 70], [C.sky1, 100], [C.sky2, 999]]),
      far: (x) => twice((o) => { cloud(x, o + 100, 96, 1.1, C.white, C.sky1); cloud(x, o + 340, 98, 1, C.white, C.sky1); }),
      near: (x) => {
        twice((o) => { for (const [cx, cy, k] of [[30, 100, 1], [200, 98, 1.1], [420, 100, 1]]) cloud(x, o + cx, cy, k, C.white, C.gray); });
        for (let X = -8; X < PER + 8; X += 16) { disc(x, X, GY + 4, 9, C.black); }
        R(x, 0, GY + 4, PER, LH, C.black);
        for (let X = -8; X < PER + 8; X += 16) { disc(x, X, GY + 4, 8, C.white); }
        R(x, 0, GY + 5, PER, LH, C.white); R(x, 0, GY + 12, PER, 1, C.gray);
      },
      coins: [[20, 82], [30, 82], [40, 82], [140, 74], [150, 74], [160, 74], [170, 74], [290, 84], [300, 84], [310, 84], [410, 78], [420, 78], [430, 78]],
      blocks: [[220, 80, 'q'], [236, 80, 'q'], [470, 78, 'q']],
    },
    night: {
      spd: 10, ghost: C.ghostDk,
      sky: (x) => { R(x, 0, 0, LW, LH, C.black); disc(x, 204, 26, 9, C.mortar); disc(x, 208, 23, 8, C.black); },
      far: (x) => twice((o) => { hill(x, o + 70, GY, 30, C.deep, C.teal, null); hill(x, o + 240, GY, 22, C.deep, C.teal, null); hill(x, o + 390, GY, 34, C.deep, C.teal, null); }),
      near: (x) => { twice((o) => { cloud(x, o + 170, GY - 4, 0.9, C.deep, C.teal); pipe(x, o + 320, 98); }); bricks(x, GY, LH, PER, C.brick, C.mortar); },
      stars: true,
      blocks: [[150, 84, 'q']],
    },
    castle: {
      spd: 14, ghost: C.ghostDk,
      sky: (x) => R(x, 0, 0, LW, LH, C.black),
      far: (x) => twice((o) => {
        for (const cx of [30, 150, 270, 390]) { R(x, o + cx, 70, 24, GY - 70, '#202020'); for (let y = 72; y < GY; y += 8) { R(x, o + cx, y, 24, 1, '#3a3a3a'); R(x, o + cx + ((y >> 3) % 2 ? 6 : 14), y, 1, 8, '#3a3a3a'); } R(x, o + cx + 8, 80, 8, 10, C.black); }
      }),
      near: (x) => {
        R(x, 0, GY, PER, LH - GY, C.black);
        for (let X = 0; X < PER; X += 16) {
          if ((X >= 96 && X < 144) || (X >= 320 && X < 352)) continue;
          for (let y = GY; y < LH; y += 16) { R(x, X, y, 15, 15, C.dgray); R(x, X, y, 15, 1, C.gray); R(x, X, y, 1, 15, C.gray); R(x, X + 3, y + 3, 9, 9, C.dgray); R(x, X + 3, y + 3, 9, 1, '#5c5c5c'); }
        }
        for (const [a, b] of [[96, 144], [320, 352]]) { R(x, a, GY + 6, b - a, LH, C.red); R(x, a, GY + 9, b - a, 1, C.redDk); }
      },
      lava: [[96, 144], [320, 352]],
      blocks: [[112, 84, 'u'], [336, 80, 'u']], firebar: true,
    },
    sunset: {
      spd: 10, ghost: C.ghostSun,
      sky: (x) => { skyBands(x, [[C.blueDk, 46], [C.redDk, 70], [C.brick, 92], [C.orange, 999]]); disc(x, 176, 100, 18, C.gold); R(x, 158, 90, 37, 1, C.orange); R(x, 158, 96, 37, 1, C.orange); },
      far: (x) => twice((o) => { hill(x, o + 50, GY, 24, C.redDk, C.black, null); hill(x, o + 210, GY, 16, C.redDk, C.black, null); hill(x, o + 360, GY, 28, C.redDk, C.black, null); }),
      near: (x) => { twice((o) => { cloud(x, o + 120, GY - 4, 0.9, C.greenDk, C.black); pipe(x, o + 290, 98); }); bricks(x, GY, LH, PER, C.brick, C.mortar); },
      blocks: [[200, 84, 'q'], [216, 84, 'b']],
    },
    end: {
      spd: 0, ghost: C.ghostSky,
      sky: (x) => skyBands(x, DAYSKY),
      far: (x) => { hill(x, 40, GY, 22, C.green, C.black, C.greenDk); cloud(x, 156, 9, 0.9, C.white, C.sky1); },
      near: (x) => {
        bricks(x, GY, LH, PER, C.brick, C.mortar);
        // castle (bricks, battlements, door) on the right
        const cx = 220, top = 76;
        const wall = (a, b, w, h) => { R(x, a - 1, b - 1, w + 2, h + 1, C.black); for (let y = b; y < b + h; y += 4) for (let X = a + ((y - b) / 4 % 2 ? 4 : 0) - 8; X < a + w; X += 8) { const x0 = Math.max(a, X), x1 = Math.min(a + w, X + 7); if (x1 > x0) { R(x, x0, y, x1 - x0, 3, C.brick); R(x, x0, y, x1 - x0, 1, C.mortar); } } };
        wall(cx, top + 16, 44, GY - top - 16); wall(cx + 10, top, 24, 16);
        for (let k = 0; k < 4; k++) wall(cx + 8 + k * 8 - 2, top - 4, 4, 4);
        for (let k = 0; k < 6; k++) wall(cx - 2 + k * 8, top + 12, 4, 4);
        R(x, cx + 17, GY - 14, 10, 14, C.black); disc(x, cx + 21, GY - 14, 5, C.black);
        R(x, cx + 15, top + 5, 3, 6, C.black); R(x, cx + 26, top + 5, 3, 6, C.black);
        // flagpole
        R(x, 211, 25, 4, GY - 25, C.black); R(x, 212, 26, 2, GY - 26, C.greenDk); R(x, 212, 26, 1, GY - 26, C.greenHi); disc(x, 213, 22, 3, C.black); disc(x, 213, 22, 2, C.green);
        R(x, 207, GY - 8, 12, 8, C.black); R(x, 208, GY - 7, 10, 7, C.wood);
      },
      blocks: [], flag: true,
    },
  };
  WORLDS.nightc = { ...WORLDS.night, far: null, near: (x) => bricks(x, GY, LH, PER, C.brick, C.mortar), blocks: [] };
  WORLDS.underc = { ...WORLDS.under, near: (x) => { bricks(x, 0, 8, PER, C.teal, C.sky2); bricks(x, GY, LH, PER, C.teal, C.sky2); }, coins: null, blocks: [] };
  for (const k in WORLDS) {
    const w = WORLDS[k];
    w.SKY = mk(LW, LH, w.sky);
    w.FAR = w.far ? mk(PER, LH, w.far) : null;
    w.NEAR = mk(PER, LH, w.near);
  }
  const STARS = [0, 1].map((p) => { const r = M.rng(30 + p), s = []; for (let i = 0; i < 26; i++) s.push([Math.floor(r() * LW), 4 + Math.floor(r() * 96)]); return s; });

  const prevBeat = (arr, t) => { const i = M.lastOf(arr, t); return i < 0 ? [-1, -9] : [i, arr[i]]; };
  function drawWorld(x, key, t, clear = 0) {
    const w = WORLDS[key];
    const cam = Math.floor(t * w.spd);
    x.drawImage(w.SKY, 0, 0);
    const [bi, bt] = prevBeat(BEATS, t);
    if (w.stars) for (const [sx, sy] of STARS[bi & 1]) { R(x, sx, sy, 1, 1, C.white); }
    if (w.stars) for (const [sx, sy] of STARS[(bi + 1) & 1].slice(0, 8)) R(x, sx, sy, 1, 1, C.dgray);
    const strip = (cv, off) => { const o = ((off % PER) + PER) % PER; x.drawImage(cv, -o, 0); if (PER - o < LW) x.drawImage(cv, PER - o, 0); };
    if (w.FAR) strip(w.FAR, Math.floor(cam * 0.5));
    strip(w.NEAR, cam);
    const sxOf = (X, c) => { let s = ((X - c) % PER + PER) % PER; if (s > LW + 16) s -= PER; return s; };
    // water ripples (tree world): two-frame step on the beat
    if (w.water) for (let X = (bi & 1) * 4 - (cam % 8); X < LW; X += 8) { R(x, X, GY + 4, 4, 1, C.sky1); R(x, X + 2, GY + 8, 3, 1, C.sky0); }
    if (w.lava) for (const [a, b] of w.lava) { const s = sxOf(a, cam); for (let X = 0; X < b - a; X += 4) R(x, s + X + ((bi & 1) * 2), GY + 5, 2, 1, C.orange); }
    // coin rows: spin one frame per half beat
    const nb = BEATS[bi + 1] || bt + 0.5, half = (t - bt) > (nb - bt) / 2 ? 1 : 0, cf = (Math.max(0, bi) * 2 + half) & 3;
    if (w.coins) for (const [X, Y0] of w.coins) { const Y = Math.max(Y0, clear); if (Y > GY - 14) continue; const s = sxOf(X, cam); if (s > -8 && s < LW) coin(x, s, Y, cf); }
    // blocks: palette-cycled ? blocks; the one nearest the centre is bumped on each downbeat (each beat in a chorus)
    const arr = w.beatBump ? BEATS : DOWNS;
    const [pi, pt] = prevBeat(arr, t), dt = t - pt;
    const camP = Math.floor(pt * w.spd);
    let hitK = -1, best = 1e9;
    w.blocks.forEach(([X, , kind], k) => { if (kind !== 'q') return; const d = Math.abs(sxOf(X, camP) + 8 - 120 - ((pi * 37) % 60 - 30)); if (d < best) { best = d; hitK = k; } });
    const tone = [C.gold, C.orange, C.brick, C.orange][((bi % 4) + 4) % 4];
    const f = Math.floor(dt * 30), BUMP = [-3, -5, -4, -2, -1];
    w.blocks.forEach(([X, Y0, kind], k) => {
      const Y = Math.min(GY - 16, Math.max(Y0, clear + 3));
      const s = sxOf(X, cam); if (s < -16 || s > LW) return;
      const amp = Math.max(0, Math.min(5, Y - clear));
      const by = Y + (k === hitK && f < BUMP.length ? Math.max(-amp, BUMP[f]) : 0);
      const room = Y - 14 - clear;
      if (k === hitK && dt < 0.45 && room >= 0) { const q = dt / 0.45; coin(x, s + 5, Y - 14 - Math.round(Math.sin(q * Math.PI) * Math.min(26, room)), (f >> 1) & 3); }
      qblock(x, s, by, kind, tone);
    });
    if (w.firebar) {
      const s = sxOf(112, cam) + 8, step = ((bi % 16) + 16) % 16, a = step / 16 * Math.PI * 2, cy = Math.min(GY - 16, Math.max(84, clear + 3)) + 8;
      for (let k = 0; k < 5; k++) { const fx = Math.round(s + Math.cos(a) * k * 6) - 2, fy = Math.round(cy + Math.sin(a) * k * 6) - 2; if (fy - 1 < clear) break; R(x, fx - 1, fy - 1, 6, 6, C.black); R(x, fx, fy, 4, 4, C.red); R(x, fx + 1, fy + 1, 2, 2, C.orange); }
    }
  }
  const L = mk(LW, LH), LX = L.getContext('2d');
  const L2 = mk(LW, LH), LX2 = L2.getContext('2d');

  // world per main cue
  // the opening title (first main cue) gets the title screen; later titles get the black WORLD-intro card
  const OPENER = MAIN[0] && MAIN[0].type === 'title' ? MAIN[0] : null;
  const SEC = { pre: 'under', chorus: 'sky', call: 'night', bridge: 'castle', outro: 'sunset' };
  const LYR = CUES.filter((c) => c.type === 'lyric');
  // verses after the first chorus move to the tree level (no chorus: after the first ~37% of the film)
  const FIRST_CHORUS = (LYR.find((c) => c.section === 'chorus') || { t0: (TL.duration || 0) * 0.37 }).t0;
  // a film with no song sections (narration, explainer) still walks through the levels, one per lyric cue
  const HAS_SECTIONS = LYR.some((c) => c.section === 'verse' || SEC[c.section]);
  const ROT = ['day', 'sky', 'tree', 'under', 'night', 'sunset'];
  function worldOf(c) {
    if (!c) return 'day';
    if (c.type === 'title') return c === OPENER ? 'day' : 'card';
    if (c.type === 'fact') return 'nightc';
    if (c.type === 'facts') return 'underc';
    if (c.type === 'cta') return 'end';
    if (!HAS_SECTIONS) return ROT[Math.max(0, LYR.indexOf(c)) % ROT.length];
    const s = c.section || 'verse';
    if (s === 'verse') return c.t0 >= FIRST_CHORUS ? 'tree' : 'day';
    return SEC[s] || 'day';
  }
  const PREV = new Map(); MAIN.forEach((c, i) => PREV.set(c, i ? worldOf(MAIN[i - 1]) : null));

  // ---------- lettering: Press Start 2P rasterised at 16 px, thresholded, 1 px outline, blown up on the grid ----------
  // Press Start 2P has no capital accented glyphs (É, Ü, Ç fall back to a small lowercase-looking form): every string is
  // decomposed, the base capitals drawn, and the diacritics added as pixel accents (font px; rows -3..-2 above the cap
  // line, or rows 7..8 below the baseline for a cedilla/ogonek)
  const ACC = {
    '́': [[0, 4], [0, 5], [1, 3], [1, 4]], '̀': [[0, 2], [0, 3], [1, 3], [1, 4]],
    '̂': [[0, 3], [1, 2], [1, 4]], '̌': [[0, 2], [0, 4], [1, 3]], '̈': [[1, 1], [1, 2], [1, 4], [1, 5]],
    '̃': [[0, 2], [0, 3], [0, 5], [1, 1], [1, 4]], '̊': [[0, 2], [0, 3], [0, 4], [1, 2], [1, 4]],
    '̄': [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5]], '̆': [[0, 1], [0, 5], [1, 2], [1, 3], [1, 4]],
    '̋': [[0, 2], [0, 5], [1, 1], [1, 4]], '̇': [[1, 3]],
    '̧': [[7, 3], [8, 2], [8, 3]], '̨': [[7, 4], [8, 4], [8, 5]],
  };
  function deAccent(str) {
    let base = '', marks = [];
    for (const ch of str.normalize('NFC')) {
      const d = ch.normalize('NFD'), b = d[0];
      if (d.length > 1 && /[̀-ͯ]/.test(d.slice(1))) {
        for (const m of d.slice(1)) if (ACC[m]) marks.push([base.length, ACC[m]]);
        base += b;
      } else base += ch;
    }
    return { base, marks };
  }
  // light the accent font pixels of `marks` on context x: font px = k canvas px, glyph i at ox + i * 8k, cap line at oy
  function paintAccents(x, marks, ox, oy, k) {
    for (const [i, cells] of marks) for (const [r, c] of cells) x.fillRect(ox + (i * 8 + c) * k, oy + (r < 7 ? r - 3 : r) * k, k, k);
  }
  const TX = new Map();
  function bmp(str, col, mode) {
    const key = str + '|' + col + '|' + mode;
    let b = TX.get(key); if (b) return b;
    const { base, marks } = deAccent(str), top = marks.some(([, c]) => c.some(([r]) => r < 7)) ? 6 : 0;
    const m = mk(4, 4).getContext('2d'); m.font = `16px "${FONT}"`;
    const w = Math.ceil(m.measureText(base).width) + 6, h = 22 + top;
    const cv = mk(w, h), x = cv.getContext('2d', { willReadFrequently: true });
    x.font = `16px "${FONT}"`; x.textBaseline = 'top'; x.fillStyle = '#fff'; x.fillText(base, 2, 2 + top);
    paintAccents(x, marks, 2, 2 + top, 2);
    const im = x.getImageData(0, 0, w, h), d = im.data, op = new Uint8Array(w * h);
    const [cr, cg, cb] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16));
    for (let i = 0; i < w * h; i++) { if (d[i * 4 + 3] >= 128) { op[i] = 1; d[i * 4] = cr; d[i * 4 + 1] = cg; d[i * 4 + 2] = cb; d[i * 4 + 3] = 255; } else d[i * 4 + 3] = 0; }
    if (mode !== 'n') for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
      const i = y * w + X; if (op[i]) continue;
      let on = false;
      if (mode === 'o') on = (X > 0 && op[i - 1]) || (X < w - 1 && op[i + 1]) || (y > 0 && op[i - w]) || (y < h - 1 && op[i + w]) || (X > 0 && y > 0 && op[i - w - 1]) || (X < w - 1 && y < h - 1 && op[i + w + 1]) || (X > 0 && y < h - 1 && op[i + w - 1]) || (X < w - 1 && y > 0 && op[i - w + 1]);
      else on = (X > 1 && y > 1 && op[i - 2 * w - 2]) || (X > 0 && y > 0 && op[i - w - 1]);   // hard drop shadow 2 px down-right
      if (on) { const s = mode === 'o' ? [0, 0, 0] : [0x0b, 0x1d, 0x24]; d[i * 4] = s[0]; d[i * 4 + 1] = s[1]; d[i * 4 + 2] = s[2]; d[i * 4 + 3] = 255; }
    }
    x.putImageData(im, 0, 0);
    b = { cv, w, h, top }; TX.set(key, b); return b;
  }
  // draw text whose glyph cell is `size` screen px (size = 8 font px); top-left at (x, y)
  function txt(g, str, x, y, size, col, mode = 'o', n) {
    if (n !== undefined) str = str.slice(0, Math.max(0, n));
    if (!str) return 0;
    const b = bmp(str, col, mode), k = size / 16;
    g.imageSmoothingEnabled = false;
    g.drawImage(b.cv, Math.round(x - 2 * k), Math.round(y - (2 + b.top) * k), b.w * k, b.h * k);
    return [...str.normalize('NFC')].length * size;
  }
  const tw = (str, size) => str.length * size;
  // typed text: 30 characters per second (one per frame) unless cps given
  const typed = (lt, cps = 30) => Math.floor(Math.max(0, lt) * cps);
  // HUD label (shadow mode)
  const hud = (g, str, x, y, size = 32, col = C.white, n) => txt(g, str.toUpperCase(), x, y, size, col, 's', n);

  // NES dialog box: black, 8 px white border inset 8 px
  function box(g, x, y, w, h, border = C.white) {
    x = snap(x); y = snap(y); w = snap(w); h = snap(h);
    g.fillStyle = C.black; g.fillRect(x, y, w, h);
    g.fillStyle = border; g.fillRect(x + 8, y + 8, w - 16, 8); g.fillRect(x + 8, y + h - 16, w - 16, 8); g.fillRect(x + 8, y + 8, 8, h - 16); g.fillRect(x + w - 16, y + 8, 8, h - 16);
  }
  // wrap by characters (monospace)
  function wrapChars(words, maxC) {
    const rows = [[]]; let n = 0;
    for (const w of words) { const L0 = w.w.length; if (n > 0 && n + 1 + L0 > maxC) { rows.push([]); n = 0; } rows[rows.length - 1].push({ ...w, c: n ? n + 1 : 0 }); n += (n ? 1 : 0) + L0; }
    return rows;
  }
  const wrapStr = (s, maxC) => wrapChars(s.split(' ').map((w) => ({ w })), maxC).map((r) => r.map((w) => w.w).join(' '));

  // brick lettering for big numbers: each font pixel becomes a gold block cell, glyph outlined in black
  const BR = new Map();
  function brickWord(str, B) {
    const key = str + '|' + B; let b = BR.get(key); if (b) return b;
    const { base, marks } = deAccent(str);
    const m = mk(4, 4).getContext('2d'); m.font = `8px "${FONT}"`;
    const w = Math.ceil(m.measureText(base).width) + 2, h = 13;
    const g8 = mk(w, h).getContext('2d', { willReadFrequently: true }); g8.font = `8px "${FONT}"`; g8.textBaseline = 'top'; g8.fillStyle = '#fff'; g8.fillText(base, 1, 4);
    paintAccents(g8, marks, 1, 4, 1);
    const d = g8.getImageData(0, 0, w, h).data, on = (X, Y) => X >= 0 && Y >= 0 && X < w && Y < h && d[(Y * w + X) * 4 + 3] >= 128;
    let y0 = h, y1 = 0; for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) if (on(X, Y)) { y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    const rows = y1 - y0 + 1, o = 8;
    const cv = mk(w * B + o * 2, rows * B + o * 2), x = cv.getContext('2d');
    const cells = [];
    for (let Y = y0; Y <= y1; Y++) for (let X = 0; X < w; X++) if (on(X, Y)) cells.push([X, Y - y0]);
    // per row canvases so the word can be built row by row
    const rowCv = [];
    for (let r = 0; r < rows; r++) {
      const rc = mk(cv.width, cv.height), rx = rc.getContext('2d');
      for (const [X, Y] of cells) if (Y === r) { rx.fillStyle = C.black; rx.fillRect(o + X * B - o, o + Y * B - o, B + o * 2, B + o * 2); }
      for (const [X, Y] of cells) if (Y === r) {
        const px = o + X * B, py = o + Y * B, e = Math.max(2, B >> 3);
        rx.fillStyle = C.goldDk; rx.fillRect(px, py, B, B);
        rx.fillStyle = C.gold; rx.fillRect(px, py, B - e, B - e);
        rx.fillStyle = C.goldHi; rx.fillRect(px, py, B - e, e); rx.fillRect(px, py, e, B - e);
        rx.fillStyle = C.black; rx.fillRect(px + B - e, py + B - e, e, e);
      }
      rowCv.push(rc);
    }
    // the black outline of the whole glyph drawn first, then the cells
    for (const [X, Y] of cells) { x.fillStyle = C.black; x.fillRect(X * B, Y * B, B + o * 2, B + o * 2); }
    b = { rows, rowCv, outline: cv, w: cv.width, h: cv.height, cols: w, B, o }; BR.set(key, b); return b;
  }
  const brickSize = (str, maxW) => { for (const B of [32, 24, 16, 8]) if (str.length * 8 * B <= maxW) return B; return 8; };

  // ? block at full res
  const qblockFull = (g, X, Y, kind, tone, u = 8) => qblock(g, X, Y, kind, tone, u);
  const coinFull = (g, X, Y, f, u = 8) => coin(g, X, Y, f, u);

  // lyric layout (shared by bg for the scenery clearance and by the lyric cue)
  // caption box (bottom left); other cues keep clear of the top of any caption that plays during them
  function capBox(cue) {
    const size = 48, rows = up(cue.text).split(' · ').map((s) => wrapStr(s, Math.floor(1632 / size))).flat();
    const w = Math.max(...rows.map((r) => tw(r, size))) + 96, h = rows.length * 64 - 16 + 80;
    return { rows, size, w, h, x: 96, y: snap(H - 96 - h) };
  }
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const CAPTOP = new Map();
  const capTop = (cue) => {
    if (!CAPTOP.has(cue)) CAPTOP.set(cue, Math.min(H, ...CAPS.filter((k) => k.t0 < cue.t1 && k.t1 > cue.t0).map((k) => capBox(k).y)));
    return CAPTOP.get(cue);
  };
  const lineWords = (line) => (line.words && line.words.length ? line.words
    : String(line.text || '').split(/\s+/).filter(Boolean).map((w, i) => ({ w, s: line.t0 + i * 0.3 })));
  function layLine(cue, line) {
    const key = worldOf(cue);
    const words = lineWords(line).map((w) => ({ ...w, w: w.w.toUpperCase() }));
    const centre = key === 'sky' || key === 'sunset' || key === 'night' || key === 'nightc';
    const y0 = snap(key === 'under' || key === 'castle' ? 160 : 144);
    // 128 px for up to three rows; otherwise the largest size whose longest word fits the width and whose rows stay
    // above the blocks and pipes (and above a caption box, if one plays)
    const limit = Math.min(768, capTop(cue) - 24), longest = Math.max(1, ...words.map((w) => w.w.length));
    let size = 128, rows = [], lh = 176;
    for (const s of [128, 112, 96, 80, 72, 64, 56]) {
      size = s; lh = s >= 112 ? s + 48 : s + snap(s * 0.4); rows = wrapChars(words, Math.floor(1728 / s));
      if (s === 128 && rows.length > 3) continue;
      if (longest * s <= 1728 && y0 + (rows.length - 1) * lh + s + 16 <= limit) break;
    }
    return { key, rows, size, lh, y0, centre, bottom: y0 + (rows.length - 1) * lh + size + 16 };
  }
  // title screen layout: title wrapped on the plaque, kicker above, sub below
  function openLay(cue) {
    const text = up(cue.text);
    let size = 96, rows = [text];
    for (const s of [96, 64, 48]) {
      size = s; rows = wrapStr(text, Math.floor(1600 / s));
      if (rows.length <= (s === 96 ? 2 : 3) && Math.max(...rows.map((r) => r.length)) * s <= 1600) break;
    }
    const gap = snap(size / 2), pw = snap(Math.max(...rows.map((r) => tw(r, size))) + 160), ph = 160 + rows.length * size + (rows.length - 1) * gap;
    const px = snap((W - pw) / 2), py = 216;
    let ks = 48, kick = up(cue.kicker) ? wrapStr(up(cue.kicker), 36) : [];
    if (kick.length > 1) { ks = 32; kick = wrapStr(up(cue.kicker), 54); }
    const sub = up(cue.sub) ? wrapStr(up(cue.sub), 40) : [], subY = py + ph + 72;
    return { rows, size, gap, pw, ph, px, py, kick, ks, sub, subY, bottom: subY + sub.length * 56 };
  }
  const CLEAR = new Map();
  CUES.forEach((c) => { if (c.type === 'lyric') CLEAR.set(c, Math.ceil(Math.max(...c.lines.map((l) => layLine(c, l).bottom)) / S) + 1); });
  if (OPENER) { const b = openLay(OPENER).bottom; if (b > 640) CLEAR.set(OPENER, Math.ceil(b / S) + 1); }
  // kicker rows (HUD lettering, top left): 48 px, wrapped; long kickers drop to 32 px
  const kickRows = (s) => { const k = up(s); if (!k) return { rows: [], size: 48 }; const r = wrapStr(k, 34); return r.length > 1 ? { rows: wrapStr(k, 52), size: 32 } : { rows: r, size: 48 }; };
  const hudRows = (g, k, x, y, n) => k.rows.forEach((r, i) => { hud(g, r, x, y + i * (k.size + 16), k.size, C.white, n); n -= r.length; });

  // ---------- STYLE ----------
  const STYLE = window.STYLE = {
    name: 'era8bit',
    fonts: [`400 16px "${FONT}"`, `400 8px "${FONT}"`],
    bg(g, c) {
      // between cues (and before the first one): stay in the last level; a lyric coming up shows its first line as
      // unsung ghost letters, so even frame 0 of a film that opens on narration is a finished screen
      let ghost = null, gapKey = null;
      if (!c.cue) {
        const prev = MAIN.filter((m) => m.t1 <= c.t + 1e-6).pop(), next = MAIN.find((m) => m.t0 > c.t);
        gapKey = prev && worldOf(prev) !== 'card' ? worldOf(prev) : worldOf(next);
        if (next && next.type === 'lyric' && next.lines.length && worldOf(next) === gapKey) ghost = next;
      }
      const key = gapKey || worldOf(c.cue);
      if (key === 'card') { g.fillStyle = C.black; g.fillRect(0, 0, W, H); return; }
      LX.setTransform(1, 0, 0, 1, 0, 0);
      const clear = ((c.cue || ghost) && CLEAR.get(c.cue || ghost)) || 0;
      drawWorld(LX, key, c.t, clear);
      // tile-column wipe from the previous world: two 16 px columns per frame
      const prev = c.cue ? PREV.get(c.cue) : null, lt = c.cue ? c.t - c.cue.t0 : 9;
      const k = Math.floor(lt * 30 + 1e-6) * 2;
      if (prev && prev !== key && k < 15) {
        if (prev === 'card') LX2.fillStyle = C.black, LX2.fillRect(0, 0, LW, LH); else drawWorld(LX2, prev, c.t, clear);
        LX.drawImage(L2, k * 16, 0, LW - k * 16, LH, k * 16, 0, LW - k * 16, LH);
        LX.fillStyle = C.black; LX.fillRect(k * 16, 0, 2, LH);
      }
      g.imageSmoothingEnabled = false;
      g.drawImage(L, 0, 0, LW, LH, 0, 0, W, H);
      g.imageSmoothingEnabled = true;
      if (ghost) { g.save(); STYLE.cues.lyric(g, ghost, { ...c, t: ghost.lines[0].t0 - 0.3 + 1e-6 }); g.restore(); }
    },
    cues: {
      title(g, cue, c) {
        const { lt, t } = c;
        if (cue === OPENER) {
          // title screen: a riveted plaque over the scrolling first level
          const { rows, size, gap, pw, ph, px, py, kick, ks, sub, subY } = openLay(cue);
          kick.forEach((r, i) => hud(g, r, snap((W - tw(r, ks)) / 2), 136 - (kick.length - 1 - i) * (ks + 16), ks));
          g.fillStyle = C.black; g.fillRect(px - 8, py - 8, pw + 16, ph + 16);
          g.fillStyle = C.plate; g.fillRect(px, py, pw, ph);
          g.fillStyle = C.brick; g.fillRect(px, py, pw, 8); g.fillRect(px, py, 8, ph);
          g.fillStyle = C.redDk; g.fillRect(px, py + ph - 8, pw, 8); g.fillRect(px + pw - 8, py, 8, ph);
          for (const [a, b] of [[24, 24], [pw - 40, 24], [24, ph - 40], [pw - 40, ph - 40]]) { g.fillStyle = C.mortar; g.fillRect(px + a, py + b, 16, 16); g.fillStyle = C.black; g.fillRect(px + a + 8, py + b + 8, 8, 8); }
          rows.forEach((r, i) => txt(g, r, rows.length > 1 ? snap((W - tw(r, size)) / 2) : px + 80, py + 80 + i * (size + gap), size, C.mortar, 'o'));
          // plaque underline drop shadow
          g.fillStyle = C.black; g.fillRect(px + 8, py + ph + 8, pw, 16);
          const sx0 = sub.length ? Math.min(...sub.map((r) => snap((W - tw(r, 40)) / 2))) : snap(W / 2 + 48);
          sub.forEach((r, i) => txt(g, r, snap((W - tw(r, 40)) / 2), subY + i * 56, 40, C.white, 'o'));
          // coin cursor, blinks on the beat
          const [bi] = prevBeat(BEATS, t);
          if (bi < 0 || bi % 2 === 0) coinFull(g, sx0 - 96, subY - 8, 0, 6);
          return;
        }
        // WORLD-intro card: black screen, typed one character per frame
        const kick = up(cue.kicker) ? wrapStr(up(cue.kicker), 36) : [];
        let kn = typed(lt - 0.1, 40);
        kick.forEach((r, i) => { hud(g, r, snap((W - tw(r, 48)) / 2), 200 + i * 64, 48, C.gray, kn); kn -= r.length; });
        const text = up(cue.text);
        let size = 96, step = 136, rows = wrapStr(text, 15);
        if (rows.length > 3) { size = 64; step = 96; rows = wrapStr(text, 26); }
        const ty0 = Math.max(344, 200 + kick.length * 64 + 88);
        let n = typed(lt - 0.2 - kick.join('').length / 40, 30);
        rows.forEach((r, i) => {
          const x = snap((W - tw(r, size)) / 2), y = ty0 + i * step;
          // hero word in gold: draw word by word
          let cx = x, used = 0;
          for (const w of r.split(' ')) { const m = Math.min(w.length, n - used); if (m > 0) txt(g, w, cx, y, size, HERO.test(w) ? C.gold : C.white, 'o', m); used += w.length + 1; cx += (w.length + 1) * size; }
          n -= r.length + 1;
        });
        const sub = up(cue.sub), ss = 40, srows = sub ? wrapStr(sub, Math.floor(1600 / ss)) : [];
        const sy0 = Math.max(712, ty0 + (rows.length - 1) * step + size + 88);
        const subStart = 0.3 + (kick.join('').length / 40) + text.length / 30;
        srows.forEach((r, i) => hud(g, r, snap((W - tw(r, ss)) / 2), sy0 + i * 64, ss, C.white, typed(lt - subStart - i * 0.4, 60)));
        const [bi] = prevBeat(BEATS, c.t), coinY = Math.max(864, sy0 + srows.length * 64 + 40);
        if (coinY + 96 <= Math.min(H - 64, capTop(cue) - 16)) coinFull(g, snap(W / 2 - 24), coinY, ((bi % 4) + 4) % 4, 8);
      },

      lyric(g, cue, c) {
        const { t } = c;
        const li = (() => { let k = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.3 <= t) k = i; }); return k; })();
        const line = cue.lines[li]; if (!line || t < line.t0 - 0.3) return;
        const { key, rows, size, lh, y0, centre } = layLine(cue, line), ghost = WORLDS[key].ghost;
        const sh = size >= 112 ? 8 : 4 * Math.max(1, Math.round(size / 64)), hop = size >= 112 ? [-16, -24, -8] : [-8, -16, -8];
        rows.forEach((r, ri) => {
          const rowC = r.length ? r[r.length - 1].c + r[r.length - 1].w.length : 0;
          const x0 = centre ? snap((W - rowC * size) / 2) : 128;
          for (const w of r) {
            const x = x0 + w.c * size, y = y0 + ri * lh;
            const lead = w.s - 0.06;
            // unsung: pale fill, black outline, flat on its slot. Sung: hops 2-3-1 low px, lands with a hard 1 px drop shadow
            if (t < lead) { txt(g, w.w, x, y, size, ghost, 'o'); continue; }
            const f = Math.floor((t - lead) * 30 + 1e-6), dy = hop[f] || 0;
            txt(g, w.w, x + sh, y + sh, size, C.black, 'o');
            txt(g, w.w, x, y + dy, size, HERO.test(w.w) ? C.gold : C.white, 'o');
          }
        });
      },

      fact(g, cue, c) {
        const { lt, t } = c;
        // the label in a dialog box above the word (laid out first: the bricks shrink if the box would not fit)
        const kick = kickRows(cue.kicker), topMin = 192 + Math.max(0, kick.rows.length - 1) * (kick.size + 16);
        const ls = 40, rows = up(cue.label) ? wrapStr(up(cue.label), Math.floor(1400 / ls)) : [];
        const note = up(cue.note) ? wrapStr(up(cue.note), Math.floor(1400 / 32)) : [];
        const maxC = Math.max(0, ...rows.map((r) => r.length * ls), ...note.map((r) => r.length * 32));
        const bh = rows.length || note.length ? 48 + rows.length * 64 + (note.length ? 16 + note.length * 48 : 0) + 24 - (rows.length ? 0 : 16) : 0;
        // the big claim is built of gold bricks standing on the ground (or on the caption box); split onto two rows when that makes bricks bigger
        const ground = Math.min(GY * S, snap(capTop(cue) - 24));
        const big = up(cue.big) || up(cue.label), parts = big.split(' ');
        let best = { B: brickSize(big, 1728), rows: [big] };
        for (let k = 1; k < parts.length; k++) {
          const r = [parts.slice(0, k).join(' '), parts.slice(k).join(' ')];
          const B = Math.min(...r.map((s) => brickSize(s, 1728)));
          if (B > best.B && 2 * 8 * B + 32 <= 480) best = { B, rows: r };
        }
        let B = best.B;
        const need = bh ? topMin + bh + 64 : topMin;
        while (B > 8 && ground - best.rows.length * (brickWord(best.rows[0], B).rows * B + 32) + 32 < need) B -= 8;
        const words = best.rows.map((s) => brickWord(s, B));
        const rowH = words[0].rows * B + 32;
        const [di, dt] = prevBeat(DOWNS, t), fh = Math.floor((t - dt) * 30 + 1e-6);
        let stepBase = 0, topY = ground;
        for (let wi = words.length - 1; wi >= 0; wi--) {
          const bw = words[wi], x0 = 128 - bw.o, y0 = ground - (words.length - wi) * rowH + 32 - bw.o;
          topY = y0 + bw.o;
          const built = Math.floor((lt - 0.1) * 30) - stepBase; stepBase += bw.rows;
          const vis = Math.max(0, Math.min(bw.rows, built));
          let hx = -1, hop = 0;
          if (built > bw.rows + 2 && di >= 0 && fh < 4) {
            const str = best.rows[wi], idx = [...str].map((ch, i) => (ch === ' ' ? -1 : i)).filter((i) => i >= 0);
            hx = idx[(((di + wi * 3) % idx.length) + idx.length) % idx.length]; hop = [B, B, B >> 1, 0][fh];
          }
          const word = (dy) => { g.drawImage(bw.outline, x0, y0 + dy); for (let r = bw.rows - vis; r < bw.rows; r++) g.drawImage(bw.rowCv[r], x0, y0 + dy); };
          if (vis > 0) {
            const top = y0 + (bw.rows - vis) * B;
            g.save(); g.beginPath();
            if (hx < 0) g.rect(0, top, W, H);
            else { const cx = x0 + bw.o + hx * 8 * B - 4; g.rect(0, top, cx, H); g.rect(cx + 8 * B, top, W, H); }
            g.clip(); word(0); g.restore();
            if (hx >= 0) { const cx = x0 + bw.o + hx * 8 * B - 4; g.save(); g.beginPath(); g.rect(cx, 0, 8 * B, H); g.clip(); word(-hop); g.restore(); }
          }
        }
        const y0 = topY;
        hudRows(g, kick, 128, 112, typed(lt, 40));
        const by = Math.max(topMin, y0 - bh - 64);
        if (bh && lt > 0.3) {
          box(g, 112, by, maxC + 96, bh);
          let n = typed(lt - 0.35, 60);
          rows.forEach((r, i) => { txt(g, r, 160, by + 48 + i * 64, ls, C.white, 'n', n); n -= r.length; });
          const ny = by + 48 + (rows.length ? rows.length * 64 + 16 : 0);
          note.forEach((r, i) => { txt(g, r, 160, ny + i * 48, 32, C.gray, 'n', n); n -= r.length; });
        }
      },

      facts(g, cue, c) {
        const { t, lt } = c;
        const kick = kickRows(cue.kicker);
        hudRows(g, kick, 128, 112, typed(lt, 40));
        const [bi] = prevBeat(BEATS, t);
        // grid of ? blocks (2x2 for up to four items, more rows / a third column for more); each block is hit on its
        // item's time and the value pops out beside it
        const items = cue.items || [], N = items.length, cols = N > 6 ? 3 : 2, nr = Math.max(1, Math.ceil(N / cols));
        const colW = Math.floor(1728 / cols / 8) * 8, top = 232 + Math.max(0, kick.rows.length - 1) * (kick.size + 16);
        const bottom = Math.min(GY * S - 16, capTop(cue) - 24);
        const rowStep = Math.min(320, Math.floor((bottom - top) / nr / 8) * 8);
        const vw = colW - 224, lw = colW - 208;
        items.forEach((it, k) => {
          const cx = 128 + (k % cols) * colW, cy = top + Math.floor(k / cols) * rowStep;
          const on = t >= it.t - 0.06, d = t - (it.t - 0.06), f = Math.floor(d * 30 + 1e-6);
          const bs = rowStep >= 200 ? 8 : 6;
          const by = cy + 24 + (on && f < 5 ? [-24, -40, -32, -16, -8][f] : 0);
          qblockFull(g, cx, by, on ? 'u' : 'q', [C.gold, C.orange, C.brick, C.orange][((bi % 4) + 4) % 4], bs);
          if (!on) return;
          if (f < 9) coinFull(g, cx + 5 * bs, cy - 40 - Math.round(Math.sin(Math.min(1, d / 0.3) * Math.PI) * (rowStep >= 300 ? 80 : 40)), (f >> 1) & 3, bs);
          const val = up(it.big), lab = up(it.label);
          const lrows = lab ? wrapStr(lab, Math.floor(lw / 32)) : [];
          const vr = val.length * 96 > vw ? wrapStr(val, Math.max(4, Math.floor(vw / 96) + 1)) : [val];
          const room = rowStep - 32 - lrows.length * 40;
          const vs = Math.max(32, Math.min(96, Math.floor(vw / Math.max(...vr.map((r) => r.length)) / 8) * 8, Math.floor((room / vr.length - 16) / 8) * 8));
          const step = [16, 8, 0][f] ?? 0;
          vr.forEach((r, i) => txt(g, r, cx + 22 * bs, cy + i * (vs + 16) + step, vs, C.gold, 'o'));
          let ln = typed(d - 0.12, 60);
          if (d > 0.12) lrows.forEach((r, i) => { txt(g, r, cx + 22 * bs, cy + vr.length * (vs + 16) + 16 + i * 40, 32, C.white, 's', ln); ln -= r.length; });
        });
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        if (lt > dur - 0.07) return;
        const { rows, size, w, h, x, y } = capBox(cue);
        box(g, x, y, w, h);
        let n = typed(lt, 60);
        rows.forEach((r, i) => { txt(g, r, x + 48, y + 40 + i * 64, size, C.white, 'n', n); n -= r.length; });
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        // flag slides down the pole (x 1696, right of every text block) one step per beat, on the full-res grid
        const [bi] = prevBeat(BEATS, t), b0 = M.lastOf(BEATS, cue.t0);
        const steps = Math.min(10, Math.max(0, bi - b0)), fy = (26 + steps * 7) * S;
        g.fillStyle = C.black; g.beginPath(); g.moveTo(211 * S, fy - S); g.lineTo(197 * S, fy + 5 * S); g.lineTo(211 * S, fy + 11 * S); g.fill();
        g.fillStyle = C.white; g.beginPath(); g.moveTo(211 * S, fy); g.lineTo(199 * S, fy + 5 * S); g.lineTo(211 * S, fy + 10 * S); g.fill();
        g.fillStyle = C.green; g.fillRect(205 * S, fy + 4 * S, 3 * S, 2 * S);
        const kick = up(cue.kicker) ? up(cue.kicker).split(' · ').map((s) => wrapStr(s, 36)).flat() : [];
        let kn = typed(lt, 50);
        kick.forEach((r, i) => { hud(g, r, 128, 112 + i * 56, 40, C.white, kn); kn -= r.length; });
        // no call-to-action text: the film's own title (or its first title card) closes the film
        const text = String(cue.text || '').trim() || TL.title || (CUES.find((k) => k.type === 'title' && k.text) || {}).text || '';
        const raw = text.split('|').map((s) => s.trim().toUpperCase()).filter(Boolean);
        let size = 96, lines = raw.map((l) => wrapStr(l, 15)).flat();
        if (lines.length > 3) { size = 64; lines = raw.map((l) => wrapStr(l, 22)).flat(); }
        const ty0 = Math.max(248, 192 + (kick.length - 1) * 56), lstep = size + 32;
        let n = typed(lt - 0.4, 30);
        lines.forEach((l, i) => {
          let cx = 128; const y = ty0 + i * lstep;
          for (const w of l.split(' ')) { const m = Math.min(w.length, n); if (m > 0) txt(g, w, cx, y, size, HERO.test(w) ? C.gold : C.white, 'o', m); n -= w.length + 1; cx += (w.length + 1) * size; }
        });
        const tTxt = 0.4 + text.length / 30;
        const dateY = snap(ty0 + (lines.length - 1) * lstep + size + 24);
        const date = up(cue.date);
        if (date && lt > tTxt) {
          const ds = 48;
          box(g, 112, dateY, tw(date, ds) + 96, ds + 64);
          txt(g, date, 160, dateY + 32, ds, C.gold, 'n', typed(lt - tTxt, 40));
        }
        const subs = up(cue.sub) ? up(cue.sub).split(' · ') : [];
        const tSub = tTxt + (date ? 0.6 : 0), subY = date ? dateY + 144 : dateY;
        if (subs.length && lt > tSub) {
          const ss = 32, rows = subs.map((s) => wrapStr(s, 40)).flat();
          const w = Math.max(...rows.map((r) => tw(r, ss))) + 160, h = rows.length * 48 + 72;
          box(g, 112, subY, w, h);
          let m = typed(lt - tSub, 60), ri = 0;
          subs.forEach((s) => {
            wrapStr(s, 40).forEach((r, j) => {
              const y = subY + 40 + ri * 48;
              if (j === 0 && m > 0) coinFull(g, 152, y - 4, ((bi % 4) + 4) % 4, 3);
              txt(g, r, 200, y, ss, C.white, 'n', m); m -= r.length; ri++;
            });
          });
        }
      },
    },
    post() {},
  };
})();
