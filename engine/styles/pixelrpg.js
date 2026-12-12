/* STYLE: pixelrpg — "The Save Point" (ported from Lemo-Opuscar "16-bit Pixel RPG", MIT, © 2026 LemoLab).
 * A mid-90s console RPG as a film grammar. Everything, text included, lives in one 320×180 INDEXED
 * framebuffer (Uint8Array of palette indices) that is presented through a lookup table and scaled ×6
 * nearest-neighbour. Palette = feeling: colour depth (16-bit → 8-bit → 4-colour), night and step fades
 * are whole-table swaps, never alpha. Gradients are 4×4 Bayer ordered dither. Sprites come from a small
 * rig (capsule parts, 3-tone shading from the upper left, global 1 px ink outline). Words arrive in the
 * dialog box (layered ink/white/silver border, dithered blue fill, a portrait slot) and type on their
 * sung timestamps; system messages (captions) sit in a thin top window; facts are item/level windows;
 * the rapid-fire facts are an inventory with a hand cursor; the end card is the save screen.
 * One protected index (gold) is exempt from every palette effect: it marks the team and the key facts.
 * The original pixel font below is drawn by hand (caps, 7 px cap height, 1 px shadow); no web font is used.
 */
(function () {
  const M = window.M, TL = window.TIMELINE;
  const LW = 320, LH = 180, SC = 6, N = LW * LH;
  // ENDESGA-32 master palette (free palette) + protected duplicates
  const HEX = ['be4a2f', 'd77643', 'ead4aa', 'e4a672', 'b86f50', '733e39', '3e2731', 'a22633', 'e43b44', 'f77622', 'feae34', 'fee761',
    '63c74d', '3e8948', '265c42', '193c3e', '124e89', '0099db', '2ce8f5', 'ffffff', 'c0cbdc', '8b9bb4', '5a6988', '3a4466', '262b44', '181425',
    'ff0044', '68386c', 'b55088', 'f6757a', 'e8b796', 'c28569'];
  const PG = 32, PW = 33; // protected: gold (the team, key facts, save crystal) · warm lamplight
  HEX[PG] = 'fee761'; HEX[PW] = 'feae34';
  // UI duplicates: skinned by era, never faded or night-shifted
  const U = { INK: 40, FR1: 41, FR2: 42, FA: 43, FB: 44, TX: 45, SH: 46, DIM: 47, KEY: 48, CUR: 49 };
  const G4 = ['15261c', '3e5c3a', '8ca85c', 'd8e6aa'];
  const SKIN = {
    16: ['181425', 'ffffff', 'c0cbdc', '124e89', '262b44', 'ffffff', '181425', 'c0cbdc', 'fee761', 'ffffff'],
    8: ['000000', 'fcfcfc', 'fcfcfc', '000000', '000000', 'fcfcfc', '000000', 'bcbcbc', 'f8b800', 'fcfcfc'],
    4: [G4[0], G4[0], G4[1], G4[3], G4[3], G4[0], G4[2], G4[1], G4[0], G4[0]],
  };
  const NES = ['000000', 'fcfcfc', 'bcbcbc', '7c7c7c', 'a80020', 'e40058', 'f83800', 'fca044', 'f8b800', '00a800', '005800', '503000',
    'ac7c00', '0058f8', '3cbcfc', '6844fc', 'd800cc', '004058', 'f0d0b0', '881400'];
  const rgb = (h) => { const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const PRGB = HEX.map(rgb);
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const dist = (a, b) => { const r = (a[0] + b[0]) / 2, dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2]; return (2 + r / 256) * dr * dr + 4 * dg * dg + (2 + (255 - r) / 256) * db * db; };
  const nearest = (c, set, skip = -1) => { let bi = 0, bd = 1e18; set.forEach((s, i) => { if (i === skip) return; const d = dist(c, s); if (d < bd) { bd = d; bi = i; } }); return bi; };
  const WORLD = PRGB.slice(0, 32);
  // index-stepping tables: DARK moves each index one step down its ramp, NIGHT shifts it to moonlight
  const DARK = WORLD.map((c, i) => { const tgt = [c[0] * 0.6, c[1] * 0.6, c[2] * 0.66]; const L0 = lum(c); let bi = 25, bd = 1e18; WORLD.forEach((s, j) => { if (j === i || lum(s) >= L0 * 0.92) return; const d = dist(tgt, s); if (d < bd) { bd = d; bi = j; } }); return bi; });
  const NIGHT = WORLD.map((c) => nearest([c[0] * 0.3 + 6, c[1] * 0.38 + 10, c[2] * 0.6 + 34], WORLD));
  const NESRGB = NES.map(rgb), G4RGB = G4.map(rgb);
  function eraRGB(era, j) {
    const c = WORLD[j];
    if (era === 8) return NESRGB[nearest(c, NESRGB)];
    if (era === 4) { const l = Math.pow(lum(c), 0.45); return G4RGB[l < 0.3 ? 0 : l < 0.5 ? 1 : l < 0.72 ? 2 : 3]; }
    return c;
  }
  const pack = (c) => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0;
  const LUTS = new Map();
  function lut(era, fade, night) {
    const k = era + '|' + fade + '|' + night; let L = LUTS.get(k); if (L) return L;
    L = new Uint32Array(256).fill(pack([255, 0, 255]));
    for (let i = 0; i < 32; i++) { let j = i; if (night) j = NIGHT[j]; for (let f = 0; f < fade; f++) j = DARK[j]; L[i] = pack(eraRGB(era, j)); }
    L[PG] = pack(PRGB[PG]); L[PW] = pack(PRGB[PW]);
    SKIN[era].forEach((h, q) => { L[40 + q] = pack(rgb(h)); });
    LUTS.set(k, L); return L;
  }

  // ---------- Bayer + layers ----------
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const bay = (x, y) => B4[((y & 3) << 2) | (x & 3)];
  const layer = (w, h, f = 255) => ({ w, h, d: new Uint8Array(w * h).fill(f) });
  const fb = layer(LW, LH, 25);
  function R(L, x, y, w, h, i) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const x0 = Math.max(0, x), x1 = Math.min(L.w, x + w), y0 = Math.max(0, y), y1 = Math.min(L.h, y + h);
    if (x1 <= x0) return; for (let yy = y0; yy < y1; yy++) L.d.fill(i, yy * L.w + x0, yy * L.w + x1);
  }
  const P = (L, x, y, i) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < L.w && y < L.h) L.d[y * L.w + x] = i; };
  function DR(L, x, y, w, h, a, b, f) { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) P(L, xx, yy, bay(xx, yy) < f(xx, yy) ? b : a); }
  function circ(L, cx, cy, r, i, f) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const d = Math.hypot(x - cx, y - cy); if (d <= r && (!f || f(x, y, d))) P(L, x, y, i); } }
  function poly(L, pts, i) {
    let y0 = 1e9, y1 = -1e9; pts.forEach((p) => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    for (let y = Math.ceil(y0); y <= Math.floor(y1); y++) {
      const xs = []; for (let k = 0; k < pts.length; k++) { const a = pts[k], b = pts[(k + 1) % pts.length]; if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }
      xs.sort((p, q) => p - q); for (let k = 0; k + 1 < xs.length; k += 2) R(L, Math.round(xs[k]), y, Math.round(xs[k + 1]) - Math.round(xs[k]) + 1, 1, i);
    }
  }
  // gradient of index list across rows with ordered dither; flat in each band, dithered at the seams
  function vgrad(L, x, y, w, h, list, y0, y1) {
    for (let yy = y; yy < y + h; yy++) {
      const v = M.clamp((yy - y0) / (y1 - y0)) * (list.length - 1), b = Math.min(list.length - 2, Math.floor(v)), fr = M.clamp((v - b - 0.3) / 0.7);
      for (let xx = x; xx < x + w; xx++) P(L, xx, yy, bay(xx, yy) < fr ? list[b + 1] : list[b]);
    }
  }
  // blit with 255 = transparent; o: {flip, wrap, map:{from:to}, dissolve, solid}
  function blit(src, dx, dy, o = {}) {
    dx = Math.round(dx); dy = Math.round(dy); const D = o.dst || fb, sw = src.w, sh = src.h, sd = src.d, dd = D.d, Dw = D.w;
    const sub = o.sub, dis = o.dissolve;
    for (let y = 0; y < sh; y++) {
      const Y = dy + y; if (Y < 0 || Y >= D.h) continue;
      for (let x = 0; x < sw; x++) {
        let X = dx + x;
        if (o.wrap) X = ((X % o.wrap) + o.wrap) % o.wrap;
        if (X < 0 || X >= Dw) continue;
        let v = sd[y * sw + (o.flip ? sw - 1 - x : x)]; if (v === 255) continue;
        if (dis != null && bay(X, Y) >= dis) continue;
        if (sub) v = sub[v] ?? v;
        dd[Y * Dw + X] = v;
      }
    }
  }
  // scroll a wide layer horizontally (wraps), dst row-wise
  function scroll(src, off, dy = 0) {
    off = ((Math.round(off) % src.w) + src.w) % src.w;
    for (let y = 0; y < src.h; y++) {
      const Y = dy + y; if (Y < 0 || Y >= LH) continue;
      const row = y * src.w;
      for (let x = 0; x < LW; x++) { const v = src.d[row + ((x + off) % src.w)]; if (v !== 255) fb.d[Y * LW + x] = v; }
    }
  }
  function outline(L, ink = 25) {
    const o = new Uint8Array(L.d); for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      if (L.d[y * L.w + x] !== 255) continue;
      const n = (xx, yy) => xx >= 0 && yy >= 0 && xx < L.w && yy < L.h && L.d[yy * L.w + xx] !== 255 && L.d[yy * L.w + xx] !== ink;
      if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) o[y * L.w + x] = ink;
    }
    L.d = o; return L;
  }
  function rows2layer(rows, map) { const L = layer(rows[0].length, rows.length); rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = r[x]; if (c !== '.' && map[c] != null) L.d[y * L.w + x] = map[c]; } }); return L; }

  // ---------- original pixel font (caps, cap height 7, variable width) ----------
  const F = {};
  const def = (ch, rows) => { F[ch] = rows.split(' '); };
  def('A', '.###. #...# #...# ##### #...# #...# #...#'); def('B', '####. #...# #...# ####. #...# #...# ####.');
  def('C', '.###. #...# #.... #.... #.... #...# .###.'); def('D', '####. #...# #...# #...# #...# #...# ####.');
  def('E', '##### #.... #.... ####. #.... #.... #####'); def('F', '##### #.... #.... ####. #.... #.... #....');
  def('G', '.###. #...# #.... #.### #...# #...# .####'); def('H', '#...# #...# #...# ##### #...# #...# #...#');
  def('I', '### .#. .#. .#. .#. .#. ###'); def('J', '..### ...#. ...#. ...#. #..#. #..#. .##..');
  def('K', '#...# #..#. #.#.. ##... #.#.. #..#. #...#'); def('L', '#.... #.... #.... #.... #.... #.... #####');
  def('M', '#...# ##.## #.#.# #.#.# #...# #...# #...#'); def('N', '#...# ##..# #.#.# #..## #...# #...# #...#');
  def('O', '.###. #...# #...# #...# #...# #...# .###.'); def('P', '####. #...# #...# ####. #.... #.... #....');
  def('Q', '.###. #...# #...# #...# #.#.# #..#. .##.#'); def('R', '####. #...# #...# ####. #.#.. #..#. #...#');
  def('S', '.###. #...# #.... .###. ....# #...# .###.'); def('T', '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..');
  def('U', '#...# #...# #...# #...# #...# #...# .###.'); def('V', '#...# #...# #...# #...# .#.#. .#.#. ..#..');
  def('W', '#...# #...# #...# #.#.# #.#.# ##.## #...#'); def('X', '#...# #...# .#.#. ..#.. .#.#. #...# #...#');
  def('Y', '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..'); def('Z', '##### ....# ...#. ..#.. .#... #.... #####');
  def('0', '.###. #...# #..## #.#.# ##..# #...# .###.'); def('1', '.#. ##. .#. .#. .#. .#. ###');
  def('2', '.###. #...# ....# ...#. ..#.. .#... #####'); def('3', '####. ....# ....# .###. ....# ....# ####.');
  def('4', '...#. ..##. .#.#. #..#. ##### ...#. ...#.'); def('5', '##### #.... ####. ....# ....# #...# .###.');
  def('6', '.###. #.... #.... ####. #...# #...# .###.'); def('7', '##### ....# ...#. ..#.. .#... .#... .#...');
  def('8', '.###. #...# #...# .###. #...# #...# .###.'); def('9', '.###. #...# #...# .#### ....# ....# .###.');
  def('.', '. . . . . . #'); def(',', '.. .. .. .. .. .# .# #.'); def("'", '# # . . . . .'); def('’', '# # . . . . .');
  def('?', '.###. #...# ....# ...#. ..#.. ..... ..#..'); def('!', '# # # # # . #'); def('-', '... ... ... ### ... ... ...');
  def('–', '.... .... .... #### .... .... ....'); def('·', '.. .. .. ## ## .. ..'); def(':', '. # . . . # .');
  def('×', '..... #...# .#.#. ..#.. .#.#. #...# .....'); def('/', '....# ....# ...#. ..#.. .#... #.... #....');
  def('&', '.##.. #..#. #.#.. .#... #.#.# #..#. .##.#'); def('(', '.# #. #. #. #. #. .#'); def(')', '#. .# .# .# .# .# #.');
  def('+', '..... ..#.. ..#.. ##### ..#.. ..#.. .....'); def('▼', '##### .###. ..#..'); def('“', '#.# #.# . . . . .'); def('”', '#.# #.# . . . . .'); def('"', '#.# #.# . . . . .');
  const SPACE = 3;
  def('$', '..#.. .#### #.#.. .###. ..#.# ####. ..#..'); def('%', '##..# ##..# ...#. ..#.. .#... #..## #..##');
  def(';', '. . # . . # #'); def('#', '.#.#. ##### .#.#. .#.#. .#.#. ##### .#.#.'); def('*', '..... #.#.# .###. ##### .###. #.#.# .....');
  def('=', '.... .... #### .... #### .... ....'); def('@', '.###. #...# #.### #.#.# #.### #.... .####'); def('_', '.... .... .... .... .... .... ####');
  def('<', '...# ..#. .#.. #... .#.. ..#. ...#'); def('>', '#... .#.. ..#. ...# ..#. .#.. #...'); def('[', '## #. #. #. #. #. ##'); def(']', '## .# .# .# .# .# ##');
  def('€', '..### .#... ####. .#... ####. .#... ..###'); def('£', '..##. .#..# .#... ####. .#... .#... #####'); def('¡', '# . # # # # #'); def('¿', '..#.. ..... ..#.. .#... #.... #...# .###.');
  def('«', '...... ..#..# .#..#. #..#.. .#..#. ..#..# ......'); def('»', '...... #..#.. .#..#. ..#..# .#..#. #..#.. ......'); def('…', '..... ..... ..... ..... ..... ..... #.#.#');
  def('°', '.#. #.# .#. ... ... ... ...'); def('|', '# # # # # # #');
  // accented capitals: base glyph + a mark drawn in the two rows above the cap (or below, for the cedilla/ogonek)
  const MARK = { '\u0301': ['..#', '.#.'], '\u0300': ['#..', '.#.'], '\u0302': ['.#.', '#.#'], '\u0308': ['...', '#.#'], '\u0303': ['.#.#', '#.#.'],
    '\u030a': ['.#.', '#.#'], '\u030c': ['#.#', '.#.'], '\u0306': ['#.#', '.#.'], '\u0307': ['...', '.#.'], '\u0304': ['...', '###'], '\u030b': ['.#.#', '#.#.'], '\u0327': ['.#.', '##.'], '\u0328': ['.#.', '.##'] };
  const BELOW = { '\u0327': 1, '\u0328': 1 };
  const SUBST = { 'Ø': 'O', 'Ł': 'L', 'Đ': 'D', 'Ð': 'D', 'Þ': 'P', 'Æ': 'AE', 'Œ': 'OE', 'ẞ': 'SS', 'ı': 'I' };
  const GL = new Map();
  function glyph(ch) { // -> { g: rows, marks: [[rows, below]] } or null
    let r = GL.get(ch); if (r !== undefined) return r;
    if (F[ch]) r = { g: F[ch], marks: null };
    else { const d = ch.normalize('NFD'), b = F[d[0]]; r = b ? { g: b, marks: [...d.slice(1)].filter((m) => MARK[m]).map((m) => [MARK[m], !!BELOW[m]]) } : null; if (r && !r.marks.length) r.marks = null; }
    GL.set(ch, r); return r;
  }
  const up = (s) => String(s).toUpperCase().replace(/[—]/g, '–').replace(/[ØŁĐÐÞÆŒẞı]/g, (c) => SUBST[c]);
  const hasAcc = (str) => [...up(str)].some((ch) => { const G = ch !== ' ' && glyph(ch); return !!(G && G.marks && G.marks.some((m) => !m[1])); });
  function textW(str, s) { str = up(str); let w = 0; for (const ch of str) { if (ch === ' ') { w += SPACE; continue; } const g = glyph(ch); if (g) w += g.g[0].length + 1; } return Math.max(0, w - 1) * s; }
  const TCACHE = new Map();
  // mask codes: 1 fill, 2 shadow, 3 outline
  function tmask(str, s, mode) {
    str = up(str); const key = str + '|' + s + '|' + mode; let T = TCACHE.get(key); if (T) return T;
    const so = mode === 'shadow' ? (s >= 3 ? 2 : 1) : 0, pad = mode === 'outline' ? 1 : 0;
    let top = 0; for (const ch of str) { const G = ch !== ' ' && glyph(ch); if (G && G.marks && G.marks.some((m) => !m[1])) { top = 2 * s; break; } }
    const w = textW(str, s) + so + pad * 2 + 1, h = 9 * s + so + pad * 2 + 1 + top;
    const d = new Uint8Array(Math.max(1, w * h)); let cx = pad;
    const dot = (px, py) => { for (let yy = 0; yy < s; yy++) for (let xx = 0; xx < s; xx++) { const Y = pad + top + py * s + yy, X = cx + px * s + xx; if (Y >= 0 && Y < h && X >= 0 && X < w) d[Y * w + X] = 1; } };
    for (const ch of str) {
      if (ch === ' ') { cx += SPACE * s; continue; }
      const G = glyph(ch); if (!G) continue; const g = G.g;
      g.forEach((row, ry) => { for (let rx = 0; rx < row.length; rx++) if (row[rx] === '#') dot(rx, ry); });
      if (G.marks) for (const [mk, below] of G.marks) { const mw = mk[0].length, mx = Math.floor(g[0].length / 2) - Math.floor(mw / 2); mk.forEach((row, ry) => { for (let rx = 0; rx < mw; rx++) if (row[rx] === '#') dot(mx + rx, below ? 7 + ry : ry - 2); }); }
      cx += (g[0].length + 1) * s;
    }
    if (so) for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) if (!d[y * w + x] && x >= so && y >= so && d[(y - so) * w + x - so] === 1) d[y * w + x] = 2;
    if (pad) { const o = new Uint8Array(d); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (d[y * w + x]) continue; let n = 0; for (let dy = -1; dy <= 1 && !n; dy++) for (let dx = -1; dx <= 1 && !n; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && d[Y * w + X] === 1) n = 1; } if (n) o[y * w + x] = 3; } T = { w, h, d: o, pad, top }; }
    else T = { w, h, d, pad, top };
    TCACHE.set(key, T); return T;
  }
  // draw text with top-left of the cap box at (x, y). o: {s, fill, shadow, outline, grad:[idx..], dissolve, mode}
  function text(str, x, y, o = {}) {
    const s = o.s || 1, mode = o.mode || (o.outline != null ? 'outline' : 'shadow');
    const T = tmask(str, s, mode); x = Math.round(x) - T.pad; y = Math.round(y) - T.pad - T.top;
    const cap = 7 * s;
    for (let yy = 0; yy < T.h; yy++) {
      const Y = y + yy; if (Y < 0 || Y >= LH) continue;
      for (let xx = 0; xx < T.w; xx++) {
        const v = T.d[yy * T.w + xx]; if (!v) continue;
        const X = x + xx; if (X < 0 || X >= LW) continue;
        if (o.dissolve != null && bay(X, Y) >= o.dissolve) continue;
        let c;
        if (v === 1) c = o.grad ? o.grad[Math.min(o.grad.length - 1, Math.max(0, Math.floor((yy - T.pad - T.top) / cap * o.grad.length)))] : (o.fill ?? U.TX);
        else if (v === 2) { if (o.shadow === null) continue; c = o.shadow ?? U.SH; }
        else c = o.outline;
        fb.d[Y * LW + X] = c;
      }
    }
    return textW(str, s);
  }
  function wrapWords(words, s, maxW) {
    const rows = [[]]; let x = 0; const gap = (SPACE + 1) * s;
    for (const w of words) { const ww = textW(w.w, s); if (x > 0 && x + ww > maxW) { rows.push([]); x = 0; } rows[rows.length - 1].push({ ...w, x, ww }); x += ww + gap; }
    return rows;
  }
  const wrapStr = (str, s, maxW) => wrapWords(String(str).split(/\s+/).filter(Boolean).map((w) => ({ w })), s, maxW).map((r) => r.map((t) => t.w).join(' '));

  // ---------- UI ----------
  function win(x, y, w, h) {
    x = Math.round(x); y = Math.round(y);
    R(fb, x + 2, y, w - 4, h, U.INK); R(fb, x, y + 2, w, h - 4, U.INK); R(fb, x + 1, y + 1, w - 2, h - 2, U.INK);
    R(fb, x + 2, y + 1, w - 4, h - 2, U.FR1); R(fb, x + 1, y + 2, w - 2, h - 4, U.FR1);
    R(fb, x + 2, y + 2, w - 4, h - 4, U.FR2);
    R(fb, x + 3, y + 3, w - 6, h - 6, U.INK);
    const fx = x + 4, fy = y + 4, fw = w - 8, fh = h - 8;
    for (let yy = 0; yy < fh; yy++) { const fr = M.clamp(yy / fh * 1.25 - 0.15), Y = fy + yy; if (Y < 0 || Y >= LH) continue; for (let xx = 0; xx < fw; xx++) { const X = fx + xx; if (X < 0 || X >= LW) continue; fb.d[Y * LW + X] = bay(X, Y) < fr ? U.FB : U.FA; } }
  }
  const HAND = rows2layer(['.kk......', 'kwwk.....', 'kwwwkkkk.', 'kwwwwwwwk', 'kwwwwkkk.', 'kwwwwk...', '.kkkk....'], { k: U.INK, w: U.CUR });
  const ARROW = rows2layer(['kkkkkkk', 'kwwwwwk', '.kwwwk.', '..kwk..', '...k...'], { k: U.INK, w: U.TX });

  // ---------- timing ----------
  const BEATS = () => M.A.beats, DOWNS = () => M.A.downbeats;
  const lastT = (arr, t) => { const i = M.lastOf(arr, t); return i < 0 ? -1e9 : arr[i]; };
  const nextT = (arr, t) => { for (const v of arr) if (v >= t) return v; return 1e9; };
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const TEAM = M.keyTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const capAt = (t) => CAPS.find((c) => t >= c.t0 && t < c.t1);
  // the system window (caption) owns the top strip while it is up: other windows start below it
  const capGeom = (cue, t) => { const lt = t - cue.t0, dur = cue.t1 - cue.t0, rows = wrapStr(cue.text, 1, 264), h = 14 + rows.length * 10;
    const sl = Math.round((1 - M.e(lt, 0, 0.3, M.ease.outCubic) + M.e(lt, dur - 0.18, dur, M.ease.inCubic)) * (h + 20)); return { rows, h, sl, y: 16 - sl }; };
  const capRes = (t) => { const c = capAt(t); if (!c) return 0; const G = capGeom(c, t); return Math.max(0, G.y + G.h + 3 - 16); };
  const firstTitle = CUES.find((c) => c.type === 'title' && String(c.text || '').trim());
  const FILM_TITLE = String(TL.title || '').trim() || (firstTitle ? firstTitle.text : '');
  // scene for every main cue; facts freeze the scene of the cue before them
  const SCN = new Map(); let chorusN = 0, verseN = 0, otherN = 0;
  MAIN.forEach((c, k) => {
    let s;
    if (c.type === 'title') s = { id: 'hall' };
    else if (c.type === 'cta') s = { id: 'hall', fade: 1 };
    else if (c.type === 'lyric') {
      const sec = c.section;
      if (sec === 'verse') { s = c.t0 < 60 ? { id: 'side', v: 'day' } : { id: 'over' }; verseN++; }
      else if (sec === 'pre') s = { id: 'tower' };
      else if (sec === 'chorus') s = { id: 'battle', n: chorusN++ };
      else if (sec === 'call') s = { id: 'shrine' };
      else if (sec === 'bridge') s = { id: 'side', v: 'bridge' };
      else if (sec === 'outro') s = { id: 'side', v: 'night' };
      else s = [{ id: 'side', v: 'day' }, { id: 'over' }, { id: 'side', v: 'night' }, { id: 'shrine' }][otherN++ % 4]; // no song structure: still travel
    } else {
      const prev = MAIN[k - 1]; const ps = prev ? SCN.get(prev) : { id: 'hall' };
      s = { ...ps, freeze: ps.freeze ?? c.t0, fact: true };
      if (ps.id === 'battle') s.win = true;
      if (ps.id === 'hall' && !prev) s = { id: 'hall' };
      if (ps.id === 'hall') s.freeze = undefined;
      if (ps.id === 'hall' && prev && c.type === 'facts') s = { id: 'shrine', fact: true }; // the inventory opens at the shrine
    }
    SCN.set(c, s);
  });
  const mainAt = (t) => { let r = MAIN[0]; for (const c of MAIN) if (t >= c.t0) r = c; return r; };
  // colour depth plan: the bridge collapses 16 → 8 → 4 on beats, the second chorus floods back
  const BR = MAIN.find((c) => c.section === 'bridge');
  const BR_8 = BR ? BR.t0 : 1e9, BR_4 = BR ? nextT(DOWNS(), BR.t0 + 0.9) : 1e9, BR_END = BR ? BR.t1 : 1e9;
  const eraAt = (t) => (t >= BR_8 && t < BR_4 ? 8 : t >= BR_4 && t < BR_END ? 4 : 16);

  // ---------- sprites (rig: parts + 3-tone shading + global ink outline) ----------
  function heroSide(f, pose) { // facing right; f walk frame 0..3
    const L = layer(20, 28); const bob = pose === 'walk' && f % 2 === 1 ? -1 : 0, kneel = pose === 'kneel' ? 4 : 0;
    const by = 26; // feet row
    const legs = pose === 'walk' ? [[2, 0, -2, 0][f], [-2, 0, 2, 0][f]] : [0, 0];
    if (kneel) { R(L, 10, by - 4, 5, 2, 23); R(L, 13, by - 3, 2, 3, 23); R(L, 14, by - 1, 2, 1, 6); R(L, 5, by - 2, 5, 2, 24); R(L, 3, by - 1, 3, 1, 6); }
    else {
      for (let k = 0; k < 2; k++) { const lx = 8 + (k ? 2 : 0) + legs[k]; R(L, lx, by - 7 + bob + 1, 2, 6 - bob - 1, k ? 23 : 24); R(L, lx, by - 1, 3, 1, 6); R(L, lx, by - 2, 2, 1, 6); }
    }
    const ty = by - 14 + bob + kneel;
    R(L, 7, ty, 6, 7, 17); R(L, 12, ty, 1, 7, 16); R(L, 7, ty + 6, 6, 1, 16); P(L, 7, ty, 18); R(L, 7, ty + 5, 6, 1, 5);
    // arm swing
    const sw = pose === 'walk' ? [1, 0, -1, 0][f] : 0;
    R(L, 9 + sw, ty + 1, 2, 4, 16); R(L, 9 + sw, ty + 5, 2, 1, 30);
    // head
    const hy = ty - 8;
    R(L, 6, hy, 8, 8, 30); R(L, 6, hy + 6, 8, 2, 31); R(L, 13, hy + 2, 1, 5, 31);
    R(L, 5, hy - 1, 8, 3, 5); R(L, 5, hy, 3, 6, 5); R(L, 6, hy - 1, 5, 1, 4); P(L, 7, hy - 2, 5); P(L, 8, hy - 3, 5); P(L, 10, hy - 2, 5); P(L, 4, hy + 1, 5); P(L, 4, hy + 3, 5); P(L, 12, hy + 2, 5);
    P(L, 11, hy + 4, 25); P(L, 13, hy + 3, 30);
    // scarf: the silhouette mark
    const fl = Math.floor(f / 2) % 2;
    R(L, 6, ty - 1, 7, 2, 8); R(L, 6, ty, 7, 1, 7);
    R(L, 3, ty + fl, 3, 2, 8); P(L, 2, ty + 1 + fl, 8); P(L, 1, ty + 2 - fl, 7); P(L, 3, ty + 1 + fl, 7);
    return outline(L);
  }
  function heroBack() {
    const L = layer(20, 28), by = 26;
    R(L, 7, by - 7, 2, 6, 24); R(L, 11, by - 7, 2, 6, 23); R(L, 6, by - 1, 3, 1, 6); R(L, 11, by - 1, 3, 1, 6);
    const ty = by - 14; R(L, 6, ty, 8, 7, 17); R(L, 12, ty, 2, 7, 16); R(L, 6, ty + 5, 8, 1, 5); R(L, 4, ty + 1, 2, 5, 16); R(L, 14, ty + 1, 2, 5, 16); P(L, 4, ty + 6, 30); P(L, 15, ty + 6, 30);
    R(L, 6, ty - 1, 8, 2, 8); R(L, 9, ty + 1, 2, 5, 8); R(L, 10, ty + 1, 1, 6, 7); P(L, 11, ty + 6, 8);
    const hy = ty - 8; R(L, 5, hy, 10, 8, 5); R(L, 6, hy - 1, 8, 1, 5); R(L, 6, hy + 1, 4, 2, 4); P(L, 7, hy - 2, 5); P(L, 10, hy - 3, 5); P(L, 13, hy - 2, 5); P(L, 4, hy + 2, 30); P(L, 15, hy + 2, 30);
    return outline(L);
  }
  function mage(f, pose) { // facing right, pointed hat silhouette, staff
    const L = layer(20, 30), by = 28, bob = pose === 'walk' && f % 2 ? -1 : 0;
    const legs = pose === 'walk' ? [[1, 0, -1, 0][f], [-1, 0, 1, 0][f]] : [0, 0];
    R(L, 8 + legs[0], by - 3, 2, 3, 6); R(L, 11 + legs[1], by - 3, 2, 3, 6);
    const ty = by - 13 + bob; poly(L, [[6, ty], [13, ty], [15, by - 2], [5, by - 2]], 13); R(L, 12, ty, 2, 11, 14); R(L, 5, by - 3, 10, 1, 14); P(L, 7, ty + 1, 12);
    R(L, 15, ty - 6, 1, 20, 4); R(L, 14, ty - 8, 3, 3, 18); P(L, 15, ty - 7, 19);
    R(L, 13, ty + 3, 3, 2, 30);
    const hy = ty - 7; R(L, 7, hy, 6, 7, 30); R(L, 7, hy + 5, 6, 2, 31); P(L, 11, hy + 3, 25);
    poly(L, [[4, hy + 1], [15, hy + 1], [9, hy - 9]], 27); R(L, 4, hy, 12, 2, 28); P(L, 9, hy - 8, 28); R(L, 5, hy + 1, 3, 4, 27);
    return outline(L);
  }
  function heroTop(f) { // overworld, seen from above
    const L = layer(12, 15); R(L, 3, 9, 2, 3 + (f % 2), 6); R(L, 7, 9, 2, 3 + ((f + 1) % 2), 6);
    R(L, 2, 6, 8, 5, 17); R(L, 8, 6, 2, 5, 16); R(L, 2, 5, 8, 2, 8); R(L, 1, 6, 1, 3, 8); P(L, 0, 8 + (f % 2), 7);
    circ(L, 5.5, 3.5, 3.4, 5); P(L, 4, 2, 4); P(L, 5, 1, 4); P(L, 2, 0, 5); P(L, 8, 0, 5);
    return outline(L);
  }
  const HERO_W = [0, 1, 2, 3].map((f) => heroSide(f, 'walk')), HERO_S = heroSide(0, 'stand'), HERO_K = heroSide(0, 'kneel'), HERO_B = heroBack();
  const MAGE_W = [0, 1, 2, 3].map((f) => mage(f, 'walk')), MAGE_S = mage(0, 'stand');
  const HERO_T = [0, 1].map(heroTop);
  const feet = (S, x, y, o) => blit(S, x - S.w / 2, y - S.h + 1, o);

  // ---------- prebaked scenes ----------
  const rnd = M.rng(2026);
  // HALL (title screen, the poster)
  const HALL = layer(LW, LH);
  (function () {
    const L = HALL; R(L, 0, 0, LW, LH, 23);
    for (let row = 0; row < 19; row++) {
      const y = row * 8, off = (row % 2) * 8;
      R(L, 0, y, LW, 1, 24);
      for (let x = -off; x < LW; x += 16) { R(L, x, y, 1, 8, 24); const r = rnd(); if (r < 0.3) R(L, x + 1, y + 1, 15, 1, 22); else if (r < 0.45) R(L, x + 1, y + 1, 15, 7, 24); else if (r < 0.52) { R(L, x + 1, y + 1, 15, 7, 22); R(L, x + 1, y + 7, 15, 1, 23); } }
    }
    // gate of light
    const gx0 = 116, gx1 = 204, gc = 160, gw = 44;
    for (let y = 0; y < 142; y++) for (let x = gx0; x < gx1; x++) {
      const v = 1 - Math.abs(x + 0.5 - gc) / gw + (y > 120 ? (y - 120) / 120 : 0);
      const lv = v * 3.2 - 0.2, b = Math.floor(lv), fr = lv - b; const lst = [9, 10, 11, 19, 19];
      const i = Math.max(0, Math.min(3, b)); P(L, x, y, bay(x, y) < fr ? lst[i + 1] : lst[i]);
    }
    // door leaves
    for (const [x0, dir] of [[106, 1], [204, -1]]) { R(L, x0, 4, 10, 138, 24); R(L, x0 + (dir > 0 ? 9 : 0), 4, 1, 138, 22); for (let y = 14; y < 140; y += 18) { R(L, x0 + 2, y, 6, 1, 22); P(L, x0 + 3, y + 6, 21); P(L, x0 + 6, y + 6, 21); } }
    // pillars
    for (const px of [72, 216]) {
      R(L, px, 12, 32, 120, 21); R(L, px + 2, 12, 4, 120, 20); R(L, px + 26, 12, 4, 120, 22); R(L, px + 30, 12, 2, 120, 23);
      for (let k = 10; k < 26; k += 6) R(L, px + k, 14, 1, 116, 22);
      R(L, px - 4, 2, 40, 10, 20); R(L, px - 4, 10, 40, 2, 22); R(L, px - 2, 0, 36, 2, 21);
      R(L, px - 4, 130, 40, 10, 20); R(L, px - 4, 130, 40, 1, 19); R(L, px - 4, 138, 40, 2, 22);
      if (px === 216) DR(L, px, 12, 6, 118, 21, 11, () => 0.25); else DR(L, px + 26, 12, 6, 118, 22, 11, () => 0.25);
    }
    // banners
    for (const bx of [22, 278]) {
      R(L, bx - 2, 10, 24, 3, 5); R(L, bx, 13, 20, 72, 8); R(L, bx + 15, 13, 5, 72, 7); R(L, bx, 13, 1, 72, 10); R(L, bx + 19, 13, 1, 72, 10); R(L, bx, 16, 20, 1, 10);
      poly(L, [[bx, 84], [bx + 20, 84], [bx + 20, 96], [bx + 10, 88], [bx, 96]], 8); poly(L, [[bx + 15, 84], [bx + 20, 84], [bx + 20, 96], [bx + 15, 92]], 7);
      poly(L, [[bx + 10, 34], [bx + 16, 44], [bx + 10, 54], [bx + 4, 44]], 10); poly(L, [[bx + 10, 38], [bx + 13, 44], [bx + 10, 50], [bx + 7, 44]], 7);
    }
    // sconces
    for (const sx of [56, 264]) { R(L, sx - 3, 104, 7, 2, 5); R(L, sx - 1, 106, 3, 4, 6); R(L, sx - 2, 100, 5, 4, 2); }
    // floor + stairs, light spill from the gate
    R(L, 0, 140, LW, 40, 22); R(L, 0, 140, LW, 1, 21);
    for (let k = 0; k < 6; k++) { const y = 146 + k * 6; R(L, 0, y, LW, 1, 21); R(L, 0, y + 4, LW, 2, 23); }
    for (let y = 141; y < 180; y++) for (let x = 0; x < LW; x++) { const v = 1 - Math.abs(x - 160) / (60 + (y - 140) * 2.2); if (v > 0 && bay(x, y) < v * 0.85) { const c = L.d[y * LW + x]; L.d[y * LW + x] = c === 23 ? 21 : c === 22 ? 20 : 19; } }
  })();

  // SIDE-SCROLL layers (wrap 640)
  const SW = 640;
  const SKY_DAY = layer(LW, 100); vgrad(SKY_DAY, 0, 0, LW, 100, [16, 17, 21, 20], 0, 84);
  const SKY_NIGHT = layer(LW, 100); vgrad(SKY_NIGHT, 0, 0, LW, 100, [25, 24, 23, 27], 0, 88);
  const STARS = []; for (let k = 0; k < 60; k++) STARS.push([Math.floor(rnd() * LW), Math.floor(rnd() * 70), rnd()]);
  const CLOUDS = layer(SW, 60);
  for (let k = 0; k < 7; k++) { const cx = k * 92 + rnd() * 40, cy = 14 + rnd() * 26; for (let j = 0; j < 4; j++) circ(CLOUDS, cx + j * 9 - 12, cy - (j % 2) * 4, 7 + (j % 2) * 3, 19); R(CLOUDS, cx - 20, cy + 3, 46, 4, 20); }
  const MTN = layer(SW, 100);
  (function () { let x = 0; while (x < SW + 40) { const w = 50 + rnd() * 60, h = 34 + rnd() * 34, px = x + w / 2, base = 92; poly(MTN, [[x - 10, base], [px, base - h], [x + w + 10, base]], 22); poly(MTN, [[px, base - h], [x + w + 10, base], [px + 4, base]], 23); poly(MTN, [[px, base - h], [px - h * 0.28, base - h * 0.7], [px - 2, base - h * 0.74], [px + h * 0.2, base - h * 0.76]], 20); P(MTN, px, base - h, 19); x += w * 0.75; } })();
  for (let x = 0; x < SW; x++) for (let y = 0; y < 100; y++) if (MTN.d[y * SW + x] !== 255 && x + 1 >= SW) MTN.d[y * SW + x] = MTN.d[y * SW];
  const HILLS = layer(SW, 100);
  for (let x = 0; x < SW; x++) { const h = 80 - 6 * Math.sin(x / SW * Math.PI * 6) - 3 * Math.sin(x / SW * Math.PI * 14); for (let y = Math.round(h); y < 100; y++) P(HILLS, x, y, y < h + 2 ? 13 : 14); }
  (function () { const cx = 420; R(HILLS, cx, 54, 30, 22, 22); R(HILLS, cx + 26, 54, 4, 22, 23); for (let k = 0; k < 4; k++) R(HILLS, cx + k * 8, 50, 5, 4, 22); R(HILLS, cx + 10, 40, 10, 14, 21); R(HILLS, cx + 10, 36, 3, 4, 21); R(HILLS, cx + 16, 36, 3, 4, 21); R(HILLS, cx + 14, 26, 1, 10, 25); R(HILLS, cx + 15, 26, 5, 3, 8); R(HILLS, cx + 13, 64, 5, 12, 25); })();
  function pine(L, x, base, h) { for (let k = 0; k < 3; k++) { const ty = base - h + k * h * 0.28, w = 5 + k * 3; poly(L, [[x, ty], [x + w, ty + h * 0.4], [x - w, ty + h * 0.4]], 14); poly(L, [[x, ty], [x - w, ty + h * 0.4], [x - w + 2, ty + h * 0.4], [x, ty + 3]], 13); } R(L, x - 1, base - 4, 3, 4, 5); }
  function house(L, x, base, w, night) {
    const h = 18; R(L, x, base - h, w, h, 2); R(L, x + w - 3, base - h, 3, h, 3); poly(L, [[x - 3, base - h], [x + w / 2, base - h - 12], [x + w + 3, base - h]], 0); poly(L, [[x + w / 2, base - h - 12], [x + w + 3, base - h], [x + w / 2, base - h]], 7);
    R(L, x + 4, base - 10, 5, 10, 5); P(L, x + 7, base - 5, 10);
    R(L, x + w - 10, base - 14, 5, 5, night ? PW : 16); P(L, x + w - 8, base - 14, 25); R(L, x + w - 10, base - 12, 5, 1, 25);
  }
  function mkNear(kind) {
    const L = layer(SW, 100);
    if (kind === 'fields') { for (let x = 10; x < SW; x += 46 + Math.floor(rnd() * 30)) { circ(L, x, 86, 6, 13); circ(L, x + 7, 87, 5, 13); circ(L, x - 2, 84, 3, 12); } for (let x = 0; x < SW; x += 12) { R(L, x, 80, 2, 8, 5); } R(L, 0, 82, SW, 1, 4); }
    if (kind === 'forest') { for (let x = 0; x < SW; x += 14 + Math.floor(rnd() * 10)) pine(L, x, 88, 40 + rnd() * 30); }
    if (kind === 'town' || kind === 'nighttown') { for (let x = 6; x < SW; x += 62 + Math.floor(rnd() * 20)) { house(L, x, 88, 30 + Math.floor(rnd() * 10), kind === 'nighttown'); pine(L, x + 50, 88, 30); } R(L, 0, 60, SW, 0, 0); }
    return L;
  }
  const NEAR = { fields: mkNear('fields'), forest: mkNear('forest'), town: mkNear('town'), nighttown: mkNear('nighttown') };
  const GROUND = layer(SW, 92);
  (function () { const L = GROUND; R(L, 0, 0, SW, 92, 13); R(L, 0, 0, SW, 1, 12); R(L, 0, 4, SW, 9, 3); R(L, 0, 4, SW, 1, 4); R(L, 0, 12, SW, 1, 4); for (let k = 0; k < 90; k++) P(L, rnd() * SW, 6 + rnd() * 6, 4); DR(L, 0, 13, SW, 79, 13, 14, (x, y) => (y - 13) / 60); for (let k = 0; k < 80; k++) { const x = rnd() * SW, y = 18 + rnd() * 70; P(L, x, y, 12); P(L, x + 1, y - 1, 12); } for (let k = 0; k < 30; k++) { const x = rnd() * SW, y = 20 + rnd() * 60; P(L, x, y, k % 2 ? 29 : 11); } })();

  // TOWER (pre-chorus tilt)
  const TW = layer(LW, 520);
  (function () {
    const L = TW; vgrad(L, 0, 0, LW, 520, [25, 24, 16, 27], 0, 500);
    for (let k = 0; k < 140; k++) { const x = rnd() * LW, y = rnd() * 440; P(L, x, y, rnd() < 0.3 ? 19 : 20); }
    circ(L, 60, 48, 14, 2); circ(L, 66, 44, 12, 255); circ(L, 60, 48, 14, 2, (x, y) => Math.hypot(x - 66, y - 44) > 12);
    for (let x = 0; x < LW; x++) { const h = 470 - 14 * Math.sin(x / 40) - 8 * Math.sin(x / 13); for (let y = Math.round(h); y < 520; y++) P(L, x, y, 24); }
    const x0 = 116, x1 = 204; R(L, x0, 70, x1 - x0, 450, 22);
    for (let y = 70; y < 520; y += 6) { R(L, x0, y, x1 - x0, 1, 23); const off = (y / 6) % 2 ? 0 : 6; for (let x = x0 + off; x < x1; x += 12) R(L, x, y, 1, 6, 23); }
    R(L, x0, 70, 6, 450, 21); R(L, x1 - 10, 70, 10, 450, 23); R(L, x1 - 4, 70, 4, 450, 24);
    for (let k = 0; k < 6; k++) R(L, x0 - 6 + k * 18, 52, 12, 12, 22); R(L, x0 - 6, 62, x1 - x0 + 12, 10, 22); R(L, x0 - 6, 70, x1 - x0 + 12, 2, 24); for (let k = 0; k < 6; k++) R(L, x0 - 6 + k * 18, 52, 2, 12, 21);
    R(L, 159, 20, 1, 32, 25); poly(L, [[160, 20], [178, 25], [160, 30]], 8); poly(L, [[166, 22], [178, 25], [166, 28]], 7);
    for (let y = 100; y < 480; y += 64) for (const wx of [136, 172]) { const yy = y + (wx > 150 ? 30 : 0); R(L, wx, yy, 10, 16, 25); circ(L, wx + 5, yy, 5, 25); R(L, wx + 2, yy + 2, 6, 12, PW); circ(L, wx + 5, yy + 1, 3, PW); R(L, wx + 2, yy + 10, 6, 1, 10); }
    for (let k = 0; k < 18; k++) { const y = 140 + rnd() * 340, x = x0 + rnd() * 70; for (let j = 0; j < 14; j++) P(L, x + Math.sin(j) * 2, y + j, j % 3 ? 14 : 13); }
    R(L, 0, 506, LW, 14, 14); R(L, 0, 506, LW, 1, 13); R(L, 150, 470, 20, 36, 5); R(L, 152, 472, 16, 34, 6); P(L, 164, 490, 10);
  })();

  // BATTLE (side view)
  function mkBattleSky(list, castle) {
    const L = layer(LW, 100); vgrad(L, 0, 0, LW, 100, list, 0, 80);
    if (castle === 'sunset') { circ(L, 252, 70, 16, 11); circ(L, 252, 70, 13, 19); }
    for (const [x, w, h] of [[150, 22, 54], [184, 18, 70], [214, 26, 40], [266, 20, 60], [300, 26, 48]]) {
      const base = 80, c = castle === 'sunset' ? 6 : 22, c2 = castle === 'sunset' ? 6 : 23;
      R(L, x, base - h, w, h + 20, c); R(L, x + w - 3, base - h, 3, h + 20, c2); for (let k = 0; k < w; k += 6) R(L, x + k, base - h - 4, 4, 4, c);
      R(L, x + 8, base - h + 12, 3, 5, castle === 'sunset' ? PW : 25);
      if (castle !== 'sunset') { poly(L, [[x - 2, base - h - 4], [x + w / 2, base - h - 18], [x + w + 2, base - h - 4]], 7); }
    }
    for (let x = 0; x < LW; x++) { const h = 76 + 4 * Math.sin(x / 30) + 2 * Math.sin(x / 7); for (let y = Math.round(h); y < 100; y++) P(L, x, y, castle === 'sunset' ? 6 : 14); }
    return L;
  }
  const BSKY = [mkBattleSky([27, 28, 29, 9, 10], 'sunset'), mkBattleSky([16, 17, 21, 20], 'day')];
  const BFLOOR = layer(LW, 110);
  (function () { const L = BFLOOR; R(L, 0, 0, LW, 110, 4); let y = 0, hgt = 3, row = 0; while (y < 110) { R(L, 0, y, LW, 1, 5); const bw = 12 + hgt * 3, off = (row % 2) * bw / 2; for (let x = -off; x < LW; x += bw) { R(L, x, y, 1, hgt, 5); if (rnd() < 0.3) R(L, x + 1, y + 1, bw - 2, 1, 3); if (rnd() < 0.15) R(L, x + 1, y + 1, bw - 2, hgt - 1, 31); } y += hgt; hgt = Math.min(12, hgt + 1); row++; } R(L, 0, 0, LW, 1, 6); })();
  function mkMonster(seed) {
    const r = M.rng(seed), L = layer(110, 90);
    const blobs = [[55, 52, 30], [32, 58, 22], [78, 58, 24], [44, 30, 22], [68, 32, 20], [55, 70, 22], [24, 72, 16], [88, 72, 16]];
    for (const [x, y, rr] of blobs) circ(L, x, y, rr, 25, (X, Y, d) => d < rr - 2 || r() < 0.7);
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const i = y * L.w + x; if (L.d[i] === 25 && bay(x, y) < 0.18 && y < 60) L.d[i] = 24; }
    for (let k = 0; k < 40; k++) { const a = r() * Math.PI * 2, d = 26 + r() * 10; P(L, 55 + Math.cos(a) * d * 1.1, 50 + Math.sin(a) * d * 0.9, 25); }
    for (let j = 0; j < 12; j++) { P(L, 40 - j, 10 - j * 0.8, 25); P(L, 70 + j, 10 - j * 0.8, 25); }
    R(L, 38, 44, 10, 2, 26); R(L, 62, 44, 10, 2, 26); R(L, 38, 46, 10, 1, 7); R(L, 62, 46, 10, 1, 7);
    R(L, 40, 62, 32, 1, 7); for (let k = 0; k < 6; k++) R(L, 42 + k * 5, 60, 1, 2, 19);
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const i = y * L.w + x; if (L.d[i] !== 255) continue; const n = (X, Y) => X >= 0 && Y >= 0 && X < L.w && Y < L.h && L.d[Y * L.w + X] === 25; if ((n(x - 1, y) || n(x + 1, y) || n(x, y - 1)) && bay(x, y) < 0.6) L.d[i] = 27; }
    return L;
  }
  const MON = [mkMonster(7), mkMonster(8)];

  // SHRINE (call, inventory)
  const SHR = layer(LW, LH);
  (function () {
    const L = SHR; R(L, 0, 0, LW, LH, 24);
    for (let row = 0; row < 13; row++) { const y = row * 8, off = (row % 2) * 8; R(L, 0, y, LW, 1, 25); for (let x = -off; x < LW; x += 16) { R(L, x, y, 1, 8, 25); if (rnd() < 0.25) R(L, x + 1, y + 1, 15, 1, 23); } }
    for (const px of [40, 256]) { R(L, px, 0, 24, 100, 23); R(L, px + 2, 0, 3, 100, 22); R(L, px + 20, 0, 4, 100, 24); R(L, px - 3, 92, 30, 8, 22); }
    R(L, 0, 100, LW, 80, 23); for (let y = 100, h = 3; y < 180; y += h, h++) { R(L, 0, y, LW, 1, 24); for (let x = ((y / 3) % 2) * 10; x < LW; x += 20 + h * 2) R(L, x, y, 1, h, 24); }
    for (let y = 92; y < 120; y++) for (let x = 90; x < 230; x++) { const d = Math.hypot((x - 160) / 60, (y - 106) / 11); if (Math.abs(d - 1) < 0.08) P(L, x, y, 17); else if (Math.abs(d - 0.7) < 0.06 && bay(x, y) < 0.6) P(L, x, y, 16); }
    R(L, 140, 98, 40, 6, 22); R(L, 140, 98, 40, 1, 20); R(L, 144, 104, 32, 4, 23);
  })();
  // flat-shaded octahedron crystal, quantised to 4 indices, 8 frames per 90°
  function crystal(cx, cy, size, frame, cols) {
    const a = (frame % 8) / 8 * Math.PI / 2, V = [[0, -1.5, 0], [0, 1.5, 0]];
    for (let k = 0; k < 4; k++) { const b = a + k * Math.PI / 2; V.push([Math.cos(b), 0, Math.sin(b)]); }
    const faces = []; for (let k = 0; k < 4; k++) { faces.push([0, 2 + k, 2 + (k + 1) % 4]); faces.push([1, 2 + (k + 1) % 4, 2 + k]); }
    const lightv = [-0.6, -0.6, -0.55];
    for (const f of faces) {
      const p = f.map((i) => V[i]); const u = p[1].map((v, i) => v - p[0][i]), w = p[2].map((v, i) => v - p[0][i]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const nl = Math.hypot(...n);
      if (n[2] / nl > 0.05) continue;
      const sh = -(n[0] * lightv[0] + n[1] * lightv[1] + n[2] * lightv[2]) / nl;
      const c = cols[sh > 0.6 ? 3 : sh > 0.25 ? 2 : sh > -0.1 ? 1 : 0];
      poly(fb, p.map((v) => [cx + v[0] * size, cy + v[1] * size]), c);
    }
  }
  function glow(cx, cy, r, idx, amt) { // Bayer-thresholded ring glow
    for (let y = Math.floor(cy - r); y <= cy + r; y++) { if (y < 0 || y >= LH) continue; for (let x = Math.floor(cx - r); x <= cx + r; x++) { if (x < 0 || x >= LW) continue; const d = Math.hypot(x - cx, y - cy) / r; if (d < 1 && bay(x, y) < (1 - d) * amt) fb.d[y * LW + x] = idx; } }
  }

  // OVERWORLD (top-down)
  const OW = layer(800, 560);
  const ROUTE = [[90, 470], [190, 430], [300, 400], [360, 320], [460, 280], [560, 300], [640, 230], [600, 140], [480, 110], [360, 130], [250, 170], [170, 120]];
  (function () {
    const L = OW; R(L, 0, 0, 800, 560, 12); for (let k = 0; k < 2600; k++) { const x = rnd() * 800, y = rnd() * 560; P(L, x, y, 13); P(L, x + 1, y, 13); }
    // river
    for (let y = 0; y < 560; y++) { const cx = 410 + 60 * Math.sin(y / 70) + 20 * Math.sin(y / 23); R(L, cx - 9, y, 18, 1, 16); R(L, cx - 7, y, 14, 1, 17); if (y % 9 === 0) R(L, cx - 3 + (y % 4), y, 3, 1, 18); }
    // mountains NE
    for (let k = 0; k < 26; k++) { const x = 560 + rnd() * 230, y = 20 + rnd() * 160, s = 12 + rnd() * 12; poly(L, [[x - s, y + s], [x, y - s * 0.6], [x + s, y + s]], 22); poly(L, [[x, y - s * 0.6], [x + s, y + s], [x + 2, y + s]], 23); poly(L, [[x, y - s * 0.6], [x - s * 0.3, y - s * 0.1], [x + s * 0.25, y - s * 0.1]], 20); }
    // roads along the route
    for (let k = 0; k + 1 < ROUTE.length; k++) { const [a, b] = [ROUTE[k], ROUTE[k + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let j = 0; j <= n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n; R(L, x - 4, y - 3, 8, 7, 4); } }
    for (let k = 0; k + 1 < ROUTE.length; k++) { const [a, b] = [ROUTE[k], ROUTE[k + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let j = 0; j <= n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n; R(L, x - 3, y - 2, 6, 5, 3); } }
    // forests
    const tree = (x, y) => { circ(L, x, y, 5, 14); circ(L, x - 1, y - 1, 4, 13); P(L, x - 2, y - 3, 12); P(L, x - 3, y - 2, 12); R(L, x - 1, y + 4, 2, 2, 5); };
    const near = (x, y) => ROUTE.some((p) => Math.hypot(p[0] - x, p[1] - y) < 26) || ROUTE.some((p, k) => { const q = ROUTE[k + 1]; if (!q) return false; const vx = q[0] - p[0], vy = q[1] - p[1], l2 = vx * vx + vy * vy, s = M.clamp(((x - p[0]) * vx + (y - p[1]) * vy) / l2); return Math.hypot(p[0] + vx * s - x, p[1] + vy * s - y) < 14; });
    for (let k = 0; k < 900; k++) { const cx = [120, 260, 520, 700, 300, 90][k % 6], cy = [300, 520, 450, 420, 60, 200][k % 6]; const x = cx + (rnd() - 0.5) * 200, y = cy + (rnd() - 0.5) * 140; const rx = 410 + 60 * Math.sin(y / 70) + 20 * Math.sin(y / 23); if (Math.abs(x - rx) > 16 && !near(x, y) && x > 4 && x < 796 && y > 4 && y < 556) tree(Math.round(x), Math.round(y)); }
    // towns at route stops
    const town = (x, y) => { for (const [dx, dy] of [[-22, -18], [8, -20], [-18, 8], [12, 10]]) { const hx = x + dx, hy = y + dy; R(L, hx, hy + 4, 12, 7, 2); R(L, hx + 9, hy + 4, 3, 7, 3); R(L, hx - 1, hy, 14, 5, 0); R(L, hx - 1, hy + 3, 14, 1, 7); P(L, hx + 5, hy + 8, 5); P(L, hx + 5, hy + 9, 5); } };
    [ROUTE[2], ROUTE[5], ROUTE[8], ROUTE[11]].forEach((p) => town(p[0], p[1]));
    const cs = ROUTE[7]; R(L, cs[0] - 18, cs[1] - 34, 36, 22, 22); R(L, cs[0] - 18, cs[1] - 34, 36, 3, 20); for (const dx of [-22, 14]) { R(L, cs[0] + dx, cs[1] - 42, 8, 30, 21); R(L, cs[0] + dx, cs[1] - 46, 8, 4, 7); } R(L, cs[0] - 4, cs[1] - 22, 8, 10, 25);
    for (let k = 0; k + 1 < ROUTE.length; k++) { const a = ROUTE[k], b = ROUTE[k + 1]; for (let j = 0; j < 40; j++) { const y = a[1] + (b[1] - a[1]) * j / 40, x = a[0] + (b[0] - a[0]) * j / 40, rx = 410 + 60 * Math.sin(y / 70) + 20 * Math.sin(y / 23); if (Math.abs(x - rx) < 10) { R(L, x - 6, y - 4, 12, 9, 5); R(L, x - 6, y - 4, 12, 1, 4); R(L, x - 6, y + 4, 12, 1, 6); } } }
  })();
  const OWV = MAIN.filter((c) => c.type === 'lyric' && SCN.get(c).id === 'over');
  const OWL = []; OWV.forEach((c) => c.lines.forEach((l) => OWL.push(l)));

  // ---------- world drawing ----------
  let FX = { flood: null, era: 16, fade: 0, night: 0 };
  function camT(s, t) { return s.freeze != null ? Math.min(t, s.freeze) : t; }
  function drawHall(t, c, s) {
    fb.d.set(HALL.d);
    // gate light breathes on the beat: Bayer rings of white spill
    const p = c.beat;
    glow(160, 120, 54 + p * 10, 19, 0.35 + p * 0.25);
    for (const sx of [56, 264]) { const f = Math.floor(t * 12) % 3; glow(sx, 96, 14 + f, 3, 0.5); R(fb, sx - 1, 94 - f, 3, 6 + f, PW); R(fb, sx, 92 - f, 1, 3, 11); P(fb, sx, 97, 19); }
    feet(HERO_B, 160, 140);
  }
  function drawSide(t, c, s) {
    const ct = camT(s, t), night = s.v === 'night', x = ct * 26;
    blit(night ? SKY_NIGHT : SKY_DAY, 0, 0);
    if (night) { for (const [sx, sy, r] of STARS) { const on = M.hash(r * 99 + (c.beatIdx >> 1)) > 0.25; if (on) P(fb, sx, sy, r < 0.3 ? 19 : 20); } circ(fb, 262, 26, 9, 2); circ(fb, 266, 23, 8, 23); }
    else scroll(CLOUDS, x * 0.08 + t * 3, 0);
    scroll(MTN, x * 0.18, 0); scroll(HILLS, x * 0.4, 6);
    // location changes on every lyric line (cut), with a mosaic cross at the cut
    const cue = s.cue; let li = 0; if (cue && cue.lines) li = M.lineAt(cue, ct + 0.1);
    let kind = night ? 'nighttown' : s.v === 'bridge' ? ['town', 'forest'][li % 2] : ['fields', 'forest', 'town'][li % 3];
    scroll(NEAR[kind], x, 0); scroll(GROUND, x, 88);
    const moving = s.freeze == null || t < s.freeze, f = moving ? Math.floor(t * 8) % 4 : 0;
    feet(moving ? MAGE_W[f] : MAGE_S, 92, 93); feet(moving ? HERO_W[(f + 2) % 4] : HERO_S, 118, 93);
    if (cue && cue.lines) { for (const l of cue.lines) { const d = t - (l.t0 - 0.1); if (d > -0.12 && d < 0.12 && l !== cue.lines[0]) mosaic(Math.max(1, Math.round(8 * (1 - Math.abs(d) / 0.12)))); } }
  }
  function drawTower(t, c, s) {
    const cue = s.cue, b = BEATS(); let k0 = M.lastOf(b, cue.t0), k1 = M.lastOf(b, cue.t1 - 0.01); const nB = Math.max(1, k1 - k0);
    const k = M.lastOf(b, t); const step = M.clamp(k - k0, 0, nB), part = k >= 0 ? M.e(t, b[k], b[k] + 0.16, M.ease.outCubic) : 0;
    const prog = M.clamp((step - 1 + part) / nB), yo = Math.round(340 * (1 - prog));
    const src = TW.d, o = yo * LW; fb.d.set(src.subarray(o, o + N));
    const twk = Math.floor(t * 4); for (let j = 0; j < 8; j++) { const sx = Math.floor(M.hash(j * 7.1 + twk) * LW), sy = Math.floor(M.hash(j * 3.3 + twk * 1.7) * 90); if (Math.abs(sx - 160) > 50) P(fb, sx, sy, 19); }
    glow(160, 470 - yo, 30, 3, 0.4);
  }
  function drawBattle(t, c, s) {
    const n = s.n || 0, sky = BSKY[n % 2];
    const lastD = lastT(DOWNS(), t), dd = t - lastD; const fr = Math.floor(dd * 24);
    const SH = [3, -3, 2, -2, 1, -1]; const shake = (s.win ? 0 : (fr >= 2 && fr < 8 ? SH[fr - 2] : 0));
    fb.d.set(sky.d.subarray(0, Math.min(sky.d.length, N)));
    if (shake) { const tmp = new Uint8Array(fb.d.subarray(0, 100 * LW)); for (let y = 0; y < 100; y++) for (let x = 0; x < LW; x++) { const X = M.clamp(x - shake, 0, LW - 1); fb.d[y * LW + x] = tmp[y * LW + X]; } }
    blit(BFLOOR, shake, 80);
    // embers rise in the sunset battle
    if (n % 2 === 0) for (let j = 0; j < 14; j++) { const ph = M.fract(t * 0.12 + M.hash(j * 5.3)); P(fb, (M.hash(j) * 300 + 10 + Math.sin(ph * 6 + j) * 3), 80 - ph * 80, j % 3 ? 9 : 10); }
    // the enemy: wobbles at 12 fps, flashes white and recoils on the downbeat strike
    const cue = s.cue; let gone = 0;
    if (s.win) gone = 1;
    else if (n % 2 === 1 && cue && cue.lines) gone = M.clamp(M.lineAt(cue, t) / (cue.lines.length - 1)) * 0.85 + (t > cue.lines[cue.lines.length - 1].t0 ? 0.15 : 0);
    const hit = dd < 0.32 && !s.win, rec = hit && fr >= 3 ? -3 : 0;
    if (gone < 1) blit(MON[Math.floor(t * 12) % 2], 14 + rec + shake, 82 - 90 + (Math.floor(t * 4) % 2), { sub: hit && fr >= 3 && fr < 6 ? { 25: 19, 24: 20, 27: 20, 26: 19, 7: 20 } : null, dissolve: 1 - gone });
    // party: the hero hops forward and strikes on the downbeat
    const hop = hit && dd < 0.28 ? Math.sin(Math.PI * dd / 0.28) : 0;
    const hx = 212 - Math.round(hop * 34), hy = 80 - Math.round(hop * 8);
    const cheer = s.win ? Math.round(Math.max(0, Math.sin(Math.PI * M.clamp((t - lastT(BEATS(), t)) / 0.25))) * 4) : 0;
    feet(MAGE_S, 254, 80 - cheer, { flip: true }); feet(HERO_S, hx, hy - cheer, { flip: true });
    if (hit && fr >= 2 && fr < 6) { for (let a = -1.2; a < 1.2; a += 0.05) { const r = 18 + (fr - 2) * 2; P(fb, hx - 14 + Math.cos(a + Math.PI) * r * 0.5, hy - 14 + Math.sin(a) * r, 19); P(fb, hx - 13 + Math.cos(a + Math.PI) * r * 0.5, hy - 14 + Math.sin(a) * r, 18); } }
    // ATB gauges over the party fill with the beat (no numbers)
    const bi = Math.max(0, c.beatIdx);
    for (const [gx, ph] of [[204, 0], [246, 2]]) { const fill = ((bi + ph) % 4) + 1; R(fb, gx, 44, 18, 4, 25); for (let q = 0; q < 4; q++) R(fb, gx + 1 + q * 4, 45, 3, 2, q < fill ? (fill === 4 ? 11 : 17) : 23); }
  }
  function drawShrine(t, c, s) {
    fb.d.set(SHR.d);
    const bob = Math.floor(t * 4) % 2, p = c.beat;
    glow(160, 58, 30 + p * 8, 16, 0.6); glow(160, 58, 18 + p * 6, 17, 0.5);
    crystal(160, 58 - bob, 11, Math.floor(t * 8), [16, 17, 18, 19]);
    glow(160, 106, 40, 17, 0.25 + p * 0.3);
    feet(HERO_K, 112, 104); feet(MAGE_S, 214, 104, { flip: true });
  }
  function drawOver(t, c, s) {
    const ct = camT(s, t);
    let k = 0; for (let i = 0; i < OWL.length; i++) if (OWL[i].t0 - 0.2 <= ct) k = i;
    const l = OWL[k], a = ROUTE[Math.min(k, ROUTE.length - 1)], b = ROUTE[Math.min(k + 1, ROUTE.length - 1)];
    const u = M.e(ct, l.t0 - 0.2, Math.min(l.t1, l.t0 + 2.4), M.ease.inOutSine);
    const hx = a[0] + (b[0] - a[0]) * u, hy = a[1] + (b[1] - a[1]) * u;
    const cx = Math.round(M.clamp(hx - 160, 0, OW.w - LW)), cy = Math.round(M.clamp(hy - 56, 0, OW.h - LH));
    for (let y = 0; y < LH; y++) fb.d.set(OW.d.subarray((cy + y) * OW.w + cx, (cy + y) * OW.w + cx + LW), y * LW);
    const moving = u > 0 && u < 1 && s.freeze == null; blit(HERO_T[moving ? Math.floor(t * 8) % 2 : 0], Math.round(hx - cx - 6), Math.round(hy - cy - 12));
    // water glints cycle on the beat
    const ph = c.beatIdx % 3; for (let y = 0; y < LH; y += 3) for (let x = 0; x < LW; x++) { const v = fb.d[y * LW + x]; if (v === 17 && ((x + y + ph * 5) % 23) === 0) fb.d[y * LW + x] = 18; }
  }
  function mosaic(sz) {
    if (sz <= 1) return; const d = fb.d;
    for (let y = 0; y < LH; y += sz) for (let x = 0; x < LW; x += sz) { const v = d[y * LW + x]; for (let yy = y; yy < Math.min(LH, y + sz); yy++) d.fill(v, yy * LW + x, yy * LW + Math.min(LW, x + sz)); }
  }
  // encounter swirl into the first chorus: polar twist + mosaic, then white
  const SWTMP = new Uint8Array(N);
  function swirl(amt) {
    SWTMP.set(fb.d); const cx = 160, cy = 90;
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + amt * 4 * (1 - r / 190); const sx = Math.round(cx + Math.cos(a) * r), sy = Math.round(cy + Math.sin(a) * r); fb.d[y * LW + x] = sx >= 0 && sy >= 0 && sx < LW && sy < LH ? SWTMP[sy * LW + sx] : 25; }
    mosaic(1 + Math.round(amt * 6));
    for (let i = 0; i < N; i++) { const x = i % LW, y = (i / LW) | 0; if (bay(x, y) < (amt - 0.4) / 0.6) fb.d[i] = 19; }
  }

  function bg(g, c) {
    const t = c.t; const cue = c.cue || mainAt(t);
    // before the first cue the film opens on the title screen (the hall with the film's name), never an empty world
    const pre = MAIN.length && t < MAIN[0].t0 && t >= 0;
    const s0 = pre ? { id: 'hall' } : SCN.get(cue) || { id: 'hall' }; const s = { ...s0, cue };
    if (s.fact && s.freeze != null) { const prev = MAIN[MAIN.indexOf(cue) - 1]; if (prev) { let p = prev, ps = SCN.get(p); while (ps && ps.fact && MAIN.indexOf(p) > 0) { p = MAIN[MAIN.indexOf(p) - 1]; ps = SCN.get(p); } s.cue = p; } }
    if (s.id === 'hall') drawHall(t, c, s); else if (s.id === 'side') drawSide(t, c, s); else if (s.id === 'tower') drawTower(t, c, s);
    else if (s.id === 'battle') drawBattle(t, c, s); else if (s.id === 'shrine') drawShrine(t, c, s); else drawOver(t, c, s);
    // transitions
    const ch1 = MAIN.find((q) => q.section === 'chorus');
    if (ch1) { const d = t - ch1.t0; if (d > -0.55 && d < 0) swirl(M.clamp((d + 0.55) / 0.55)); if (d >= 0 && d < 0.3) { const p = 1 - d / 0.3; for (let i = 0; i < N; i++) if (bay(i % LW, (i / LW) | 0) < p) fb.d[i] = 19; } }
    if (eraAt(t) === 4) mosaic(2);
    // mosaic cross at every big scene change (not into the chorus, which has the swirl)
    for (const q of MAIN) { if (q === ch1) continue; const d = t - q.t0; if (Math.abs(d) < 0.14 && q.t0 > 0.5) { const sz = Math.round(10 * (1 - Math.abs(d) / 0.14)); mosaic(Math.max(1, sz)); } }
    if (pre) { const tx = MAIN[0].type === 'title' ? MAIN[0].text : FILM_TITLE; if (String(tx || '').trim()) drawTitle({ text: tx }, { t, lt: t + 1, dur: MAIN[0].t0 + 1 }, true); }
    // palette plan
    const era = eraAt(t); let fade = s.fade ? Math.min(s.fade, Math.floor((t - cue.t0) / 0.18)) : 0;
    const night = s.id === 'side' && s.v === 'night' ? 1 : 0;
    // step fade (4 levels) out of the title and in again: palette steps, never alpha
    FX = { era, fade, night, flood: null };
    if (BR && t >= BR_END && t < BR_END + 0.6) FX.flood = { from: lut(4, 0, 0), u: (t - BR_END) / 0.6 };
    g.fillStyle = '#181425'; g.fillRect(0, 0, c.W, c.H);
  }

  // ---------- cues ----------
  const slide = (lt, dur, inT = 0.3, outT = 0.18) => { const a = M.e(lt, 0, inT, M.ease.outCubic), b = M.e(lt, dur - outT, dur, M.ease.inCubic); return (1 - a) + b; };
  const nextMainStartsAt = (cue) => { const n = MAIN[MAIN.indexOf(cue) + 1]; return n ? n.t0 : 1e9; };
  function titleCue(g, cue, c) { drawTitle(cue, c, cue.t0 < 0.5); }
  function drawTitle(cue, c, first) {
    const lt = c.lt, out = c.dur - lt;
    const kick = cue.kicker ? wrapStr(cue.kicker, 1, 248) : [], sub = cue.sub ? wrapStr(cue.sub, 1, 252) : [];
    const y0 = 16 + capRes(c.t), room = LH - 8 - y0;
    // the big title is set at 3×; a long one steps to 2× (never smaller) so the window always fits the screen
    let s = 3, rows, pitch, h;
    for (s = 3; s >= 2; s--) { rows = wrapStr(cue.text, s, s === 3 ? 248 : 256); pitch = 7 * s + 5 + (rows.slice(1).some(hasAcc) ? s : 0); h = 12 + kick.length * 10 + 4 + rows.length * pitch + 4 + sub.length * 10 + 8; if ((rows.length <= 3 && h <= room) || s === 2) break; }
    const dIn = first ? 1 : M.clamp(lt / 0.3), dOut = M.clamp(out / 0.15);
    const sl = first ? 0 : Math.round(-h * (1 - M.e(lt, 0, 0.3, M.ease.outCubic)));
    win(24, y0 + sl, 272, h);
    let y = y0 + sl + 10;
    for (const r of kick) { text(r, 160 - textW(r, 1) / 2, y, { s: 1, fill: U.DIM, dissolve: Math.min(dIn, dOut) }); y += 10; }
    y += 4;
    rows.forEach((r, i) => {
      const d = M.clamp((lt - 0.12 - i * 0.12) / 0.3); const key = TEAM.test(r);
      const grad = key ? [PG, PG, 10, 10, 9] : [19, 11, 11, 10, 10, 9];
      text(r, 160 - textW(r, s) / 2, y, { s, grad, outline: 25, dissolve: Math.min(first ? 1 : d, dOut) }); y += pitch;
    });
    y += 4;
    for (const r of sub) { text(r, 160 - textW(r, 1) / 2, y, { s: 1, fill: U.TX, dissolve: Math.min(first ? 1 : M.clamp((lt - 0.4) / 0.3), dOut) }); y += 10; }
  }
  const LAY = new WeakMap();
  const boxH = (L) => { const pitch = L.s === 3 ? 26 : L.s === 2 ? 19 : 12; return 18 + L.rows.length * pitch - (pitch - 7 * L.s); };
  function lineLayout(line, hero, maxH = 140) {
    let M2 = LAY.get(line); if (!M2) LAY.set(line, M2 = new Map()); let L = M2.get(maxH); if (L) return L;
    const words = line.words && line.words.length ? line.words : line.text.split(' ').map((w, i) => ({ w, s: line.t0 + i * 0.2, e: line.t0 + i * 0.2 + 0.2 }));
    const tries = hero ? [[3, true], [3, false], [2, true], [2, false]] : [[2, true], [2, false]];
    for (const [s, por] of tries) { const maxW = por ? 226 : 268; const rows = wrapWords(words, s, maxW); if (rows.length <= 2 || (s === 2 && !por)) { L = { s, por, rows }; break; } }
    // a very long line under a system window drops to the 1× system type rather than run off the top
    if (boxH(L) > maxH) L = { s: 1, por: false, rows: wrapWords(words, 1, 268) };
    M2.set(maxH, L); return L;
  }
  function lyricCue(g, cue, c) {
    const t = c.t, li = M.lineAt(cue, t), line = cue.lines[li]; if (!line) return;
    const scn = SCN.get(cue) || {};
    const hero = scn.id === 'battle' || cue.section === 'outro';
    const res = capRes(t), L = lineLayout(line, hero, res ? 146 - 16 - res : 140), s = L.s, pitch = s === 3 ? 26 : s === 2 ? 19 : 12;
    const h = boxH(L), bottom = 146, y0 = bottom - h;
    const holdNext = Math.abs(nextMainStartsAt(cue) - cue.t1) < 0.05 && MAIN[MAIN.indexOf(cue) + 1] && MAIN[MAIN.indexOf(cue) + 1].type === 'lyric';
    const prev = MAIN[MAIN.indexOf(cue) - 1], cameIn = prev && prev.type === 'lyric' && Math.abs(prev.t1 - cue.t0) < 0.05;
    const sIn = cameIn ? 0 : 1 - M.e(c.lt, 0, 0.2, M.ease.outCubic), sOut = holdNext ? 0 : M.e(c.lt, c.dur - 0.18, c.dur, M.ease.inCubic);
    const off = Math.round((sIn + sOut) * (LH - y0 + 4));
    const y = y0 + off; win(16, y, 288, h);
    let tx = 28;
    if (L.por) { // portrait: the save crystal, the speaker of this film
      const px = 26, py = y + Math.round((h - 34) / 2); R(fb, px - 1, py - 1, 36, 36, U.INK); R(fb, px, py, 34, 34, U.FB);
      const era = eraAt(t); crystal(px + 17, py + 17, 9, Math.floor(t * 8), era === 4 ? [U.FR2, U.FR2, U.FA, U.FA] : [16, 17, 18, 19]); tx = px + 44;
    }
    const ty = y + 9 + (s === 3 ? 0 : 0);
    let lastDone = true;
    L.rows.forEach((row, ri) => row.forEach((w) => {
      const st = w.s - 0.07; if (t < st) { lastDone = false; return; }
      const n = Math.min(w.w.length, 1 + Math.floor((t - st) * 60));
      const key = TEAM.test(w.w);
      text(w.w.slice(0, n), tx + w.x, ty + ri * pitch, { s, fill: key ? (eraAt(t) === 16 ? U.KEY : U.TX) : U.TX });
    }));
    const lastW = line.words && line.words[line.words.length - 1];
    if (lastW && t > lastW.e && (Math.max(0, c.beatIdx) % 2 === 0)) blit(ARROW, 288, y + h - 11);
    if (cue.section === 'call') { const bx = Math.floor(t * 4) % 2; blit(HAND, 300 - 30 + bx, y - 12); }
  }
  function factCue(g, cue, c) {
    const lt = c.lt, dur = c.dur;
    const sIn = 1 - M.e(lt, 0, 0.3, M.ease.outCubic), sOut = M.e(lt, dur - 0.18, dur, M.ease.inCubic);
    // kicker: a thin top system window
    const res = capRes(c.t), kick = cue.kicker ? wrapStr(cue.kicker, 1, 272) : [];
    const kw = Math.max(0, ...kick.map((r) => textW(r, 1))) + 28, kh = 9 + kick.length * 10, ky = 16 + res - Math.round((sIn + sOut) * (50 + res));
    if (kick.length) { win(160 - kw / 2, ky, kw, kh); kick.forEach((r, i) => text(r, 160 - textW(r, 1) / 2 + 1, ky + 6 + i * 10, { s: 1, fill: U.DIM })); }
    const top = 16 + res + (kick.length ? kh + 3 : 0);
    let s = 4; while (s > 2 && textW(cue.big, s) > 236) s--;
    const bigRows = textW(cue.big, s) > 236 ? wrapStr(cue.big, s, 236) : [String(cue.big)], bigH = bigRows.length * 7 * s + (bigRows.length - 1) * 5;
    const lab = cue.label ? wrapStr(cue.label, 1, 236) : [];
    let note = cue.note ? wrapStr(cue.note, 1, 236) : [];
    const hOf = () => 14 + bigH + 10 + lab.length * 10 + (note.length ? 4 + note.length * 10 : 0) + 8;
    if (140 - hOf() < top) note = []; // a crowded screen keeps the number and its label, drops the footnote
    const h = hOf(), y0 = Math.max(top, 140 - h);
    const off = Math.round((sIn + sOut) * (LH - y0 + 4)); const y = y0 + off; win(30, y, 260, h);
    if (off > 2) return;
    const bw = Math.max(...bigRows.map((r) => textW(r, s))), bx = 160 - bw / 2, by = y + 12;
    const d = M.clamp((lt - 0.2) / 0.25);
    // item fanfare: Bayer glow behind the number, a white flash at the reveal
    if (lt > 0.2 && lt < 0.32) R(fb, 34, y + 4, 252, bigH + 14, U.FR1);
    bigRows.forEach((r, i) => text(r, 160 - textW(r, s) / 2, by + i * (7 * s + 5), { s, fill: U.KEY, outline: U.INK, dissolve: d }));
    // twinkles land on beats
    const bi = Math.max(0, c.beatIdx); const tw = [[bx - 8, by + 2], [bx + bw + 6, by + bigH - 4], [bx + bw + 4, by - 2], [bx - 6, by + bigH - 2]][bi % 4];
    if (lt > 0.45) { const q = Math.round(c.beat * 3); R(fb, tw[0] - q, tw[1], 2 * q + 1, 1, U.FR1); R(fb, tw[0], tw[1] - q, 1, 2 * q + 1, U.FR1); }
    let yy = by + bigH + 10;
    lab.forEach((r, i) => { const dd = M.clamp((lt - 0.45 - i * 0.08) / 0.2); if (dd > 0) text(r, 160 - textW(r, 1) / 2, yy, { s: 1, fill: U.TX, dissolve: dd }); yy += 10; });
    if (note.length) { yy += 4; note.forEach((r) => { const dd = M.clamp((lt - 0.75) / 0.2); if (dd > 0) text(r, 160 - textW(r, 1) / 2, yy, { s: 1, fill: U.DIM, dissolve: dd }); yy += 10; }); }
  }
  function factsCue(g, cue, c) {
    const t = c.t, lt = c.lt, dur = c.dur;
    const sIn = 1 - M.e(lt, 0, 0.3, M.ease.outCubic), sOut = M.e(lt, dur - 0.18, dur, M.ease.inCubic);
    // the list keeps its 22 px rows while they fit; a long list (or one under a system window) tightens them
    const n = cue.items.length, hasK = !!String(cue.kicker || '').trim(), head = hasK ? 24 : 10, res = capRes(t), top = res ? 16 + res : 6;
    const pitch = Math.max(16, Math.min(22, Math.floor((146 - top - head - 4) / Math.max(1, n)))), h = head + 4 + n * pitch, y0 = Math.max(top, 146 - h);
    const off = Math.round((sIn + sOut) * (LH - y0 + 4)); const y = y0 + off; win(18, y, 284, h);
    if (off > 2) return;
    if (hasK) { text(cue.kicker, 34, y + 9, { s: 1, fill: U.DIM }); R(fb, 30, y + 19, 260, 1, U.FR2); }
    let cur = 0; cue.items.forEach((it, i) => { if (t >= it.t - 0.06) cur = i; });
    cue.items.forEach((it, i) => {
      const iy = y + head + i * pitch; if (t < it.t - 0.06) return;
      const lw = textW(it.label || '', 1); let s = textW(it.big, 2) > 200 || 46 + textW(it.big, 2) + 8 > 288 - lw ? 1 : 2;
      text(it.big, 46, iy, { s, fill: i === cur ? U.KEY : U.TX });
      const lab = 46 + textW(it.big, s) + 8 > 288 - lw ? wrapStr(it.label || '', 1, 234 - textW(it.big, s)) : [it.label || ''];
      lab.forEach((r, k) => text(r, 288 - textW(r, 1), iy + 7 * s - 7 - (lab.length - 1 - k) * 9, { s: 1, fill: U.DIM }));
    });
    const cy = y + head + cur * pitch + 3, jump = M.e(t, cue.items[cur].t - 0.06, cue.items[cur].t + 0.06, M.ease.outCubic);
    const prevY = y + head + Math.max(0, cur - 1) * pitch + 3;
    blit(HAND, 30 + (Math.floor(t * 4) % 2), Math.round(prevY + (cy - prevY) * jump));
  }
  function captionCue(g, cue, c) {
    const lt = c.lt, dur = c.dur;
    const { rows, h, sl, y } = capGeom(cue, c.t);
    const w = Math.max(...rows.map((r) => textW(r, 1))) + 30;
    win(160 - w / 2, y, w, h);
    if (sl > 2) return;
    const n = Math.floor(lt * 45); let used = 0;
    rows.forEach((r, i) => { const vis = r.slice(0, Math.max(0, n - used)); used += r.length + 1; text(vis, 160 - textW(r, 1) / 2, y + 8 + i * 10, { s: 1 }); });
  }
  function ctaCue(g, cue, c) {
    const t = c.t, lt = c.lt, res = capRes(t);
    // top system window: the kicker (only when there is one)
    const kick = String(cue.kicker || '').trim() ? wrapStr(cue.kicker, 1, 272) : [], kh = 9 + kick.length * 10, kw = Math.max(0, ...kick.map((r) => textW(r, 1))) + 30;
    const ks = Math.round((1 - M.e(lt, 0.2, 0.5, M.ease.outCubic)) * (kh + 20 + res));
    if (kick.length) { win(160 - kw / 2, 16 + res - ks, kw, kh); kick.forEach((r, i) => text(r, 160 - textW(r, 1) / 2, 16 + res - ks + 5 + i * 10, { s: 1, fill: U.DIM })); }
    // the save screen: file slots written one by one. Slot 1 = the call (or the film's title), slot 2 = the date
    const src = String(cue.text || '').trim() || FILM_TITLE;
    let ts = 2, rows = src ? src.split('|').flatMap((seg) => wrapStr(seg, 2, 226)) : [];
    if (rows.length > 3) { ts = 1; rows = src.split('|').flatMap((seg) => wrapStr(seg, 1, 226)); }
    const rp = (ts === 2 ? 15 : 10) + (rows.slice(1).some(hasAcc) ? 2 * ts : 0), date = String(cue.date || '').trim();
    const sub = String(cue.sub || '').trim() ? wrapStr(cue.sub, 1, 262) : [];
    const s1h = Math.max(1, rows.length) * rp + 5, s2h = 19;
    const top = 16 + res + (kick.length ? kh + 3 : 0), full = 146 - top;
    const need = 5 + s1h + (date ? 2 + s2h : 0) + 3 + sub.length * 10 + 12;
    const h = Math.min(full, Math.max(need, 44)), y0 = 146 - h;
    const off = Math.round((1 - M.e(lt, 0.35, 0.7, M.ease.outCubic)) * (LH - y0 + 4)); const y = y0 + off;
    win(16, y, 288, h); if (off > 2) return;
    const slot = (sy, sh, on) => { R(fb, 26, sy, 268, sh, U.INK); R(fb, 27, sy + 1, 266, sh - 2, on ? U.FA : U.FB); };
    const s1 = y + 5; slot(s1, s1h, !date);
    crystal(42, s1 + s1h / 2, 8, Math.floor(t * 8), [PG, 10, 11, 19]);
    const ry0 = s1 + Math.round((s1h - rows.length * rp) / 2) + (ts === 2 ? 0 : 1);
    rows.forEach((r, i) => { const d = M.clamp((lt - 0.8 - i * 0.15) / 0.3); text(r, 62, ry0 + i * rp, { s: ts, fill: TEAM.test(r) ? U.KEY : U.TX, dissolve: d }); });
    let s3 = s1 + s1h + 2;
    if (date) {
      const s2 = s3; slot(s2, s2h, true); s3 = s2 + s2h + 2;
      const dd = M.clamp((lt - 1.4) / 0.3); text(date, 62, s2 + 3, { s: 2, fill: U.KEY, dissolve: dd });
      if (lt > 1.6) blit(HAND, 40 + (Math.floor(t * 4) % 2), s2 + 7);
    }
    let yy = s3 + 1;
    sub.forEach((r, i) => { const d = M.clamp((lt - 2.0 - i * 0.2) / 0.3); text(r, 30, yy, { s: 1, fill: U.DIM, dissolve: d }); yy += 10; });
    // save ticks: a bar of cells written on beats
    const bi = Math.max(0, c.beatIdx - M.lastOf(BEATS(), cue.t0)); const cells = Math.min(16, bi);
    if (yy + 5 < y + h - 5) for (let q = 0; q < 16; q++) R(fb, 30 + q * 16, yy + 2, 14, 3, q < cells ? U.KEY : U.FR2);
  }

  // ---------- present: index buffer → LUT → ×6 ----------
  const lo = document.createElement('canvas'); lo.width = LW; lo.height = LH; const lg = lo.getContext('2d');
  const img = lg.createImageData(LW, LH), o32 = new Uint32Array(img.data.buffer);
  function post(g, c) {
    const L = lut(FX.era, FX.fade, FX.night), d = fb.d;
    if (FX.flood) {
      const A = FX.flood.from, u = FX.flood.u, UI = u < 0.5 ? A : L;
      for (let i = 0; i < N; i++) { const v = d[i]; if (v >= 40) { o32[i] = UI[v]; continue; } const x = i % LW, y = (i / LW) | 0; const th = u * 1.6 - (x / LW) * 0.6; o32[i] = bay(x, y) < th ? L[v] : A[v]; }
    } else for (let i = 0; i < N; i++) o32[i] = L[d[i]];
    lg.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = false; g.drawImage(lo, 0, 0, LW * SC, LH * SC);
  }

  window.STYLE = {
    name: 'pixelrpg',
    fonts: [],
    bg,
    cues: { title: titleCue, lyric: lyricCue, fact: factCue, facts: factsCue, caption: captionCue, cta: ctaCue },
    post,
  };
})();
