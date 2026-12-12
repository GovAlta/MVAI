/* STYLE: lowpolyisland — a faceted hex island under an orthographic isometric lens.
 * Ported from Lemo-Opuscar "Low-poly Isometric Island" (MIT, (c) 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar,
 * styles/lowpoly-island. Re-implemented in Canvas 2D (no three.js): pointy-top hex columns with a thin top cap over a
 * darker side, flat-shaded per facet by a keyframed sun + hemisphere ambient (light, not texture, tells time), primitive
 * props (box houses + gable roofs, cone pines, icosahedron trees, a striped lighthouse, lamp posts, a dock, boats),
 * a screen-space faceted sea that dissolves into a vertical sky gradient (no horizon), stars only where haze is thick,
 * warm emissive windows + lamp glow at night, a Gaussian beam ribbon that steps like a clock hand on the beat.
 * Growth is scheduled on the beat grid: tiles rise from the sea with a damped overshoot and a splash ring, floors drop
 * and squash, trees pop (1 - e^-9s cos 17s). Every shot is an orthographic turntable; cuts are hard, on the beat.
 * Type: Geist 600 wide-tracked caps for titles (Josefin Sans stand-in), Fredoka 600 for lyrics/subtitles (Quicksand
 * stand-in). Words rise from under a water line and settle. Pure function of t; all geometry seeded at load.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2, SQ3 = Math.sqrt(3);
  const FT = 'Geist', FS = 'Fredoka';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const CAPS = CUES.filter((c) => c.type === 'caption');
  // the island's day, growth and nightfall were scheduled on the original 216.8 s song; scale that schedule to this
  // video's length (identity on the original). A short film (an explainer) runs one dawn-to-night arc instead of the
  // song's two, and its growth events are spaced evenly rather than on a sparse speech beat grid.
  const D0 = 216.8, DUR = TL.duration || (CUES.length ? Math.max(...CUES.map((c) => c.t1)) : D0);
  const SHORT = DUR / D0 < 0.6, TS = SHORT ? DUR / 140 : DUR / D0, SPC = SHORT ? Math.max(0.2, TS) : 1;
  const ts = (t) => t * TS;
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const B = (M.A && M.A.beats) || [], DB = (M.A && M.A.downbeats) || [];
  const clamp = M.clamp, lerp = M.lerp;
  const ss = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const hash = (x) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // ---------------- colour ----------------
  const hx = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const mixc = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  const mulc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const rgb = (c, a) => { const r = Math.round(clamp(c[0]) * 255), g = Math.round(clamp(c[1]) * 255), b = Math.round(clamp(c[2]) * 255); return a === undefined ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`; };
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const lum = (c) => 0.2126 * lin(clamp(c[0])) + 0.7152 * lin(clamp(c[1])) + 0.0722 * lin(clamp(c[2]));
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const INK = hx('#1C2546'), CREAM = hx('#FFF7EA'), WARM = hx('#FFC676'), WIN = hx('#4D5C74');

  const PAL = {
    sandTop: hx('#F3DFAB'), sandSide: hx('#E2C68E'), grass: hx('#93C96C'), grass2: hx('#7FBD62'), earth: hx('#C99C6E'),
    rockTop: hx('#B4B8BD'), rockSide: hx('#8F949C'),
    walls: ['#FBF3E6', '#F5C2B0', '#B5DCCB', '#A9CBE8', '#F7DF8F', '#E9C9E6'].map(hx),
    roofs: ['#D9644A', '#4F7FB8', '#E0874F', '#6A5A8E', '#C9504A', '#3F8F86'].map(hx),
    pine: [hx('#3F8A5A'), hx('#4F9C63')], leaf: [hx('#7FC36A'), hx('#9AD06F'), hx('#6FB35E')], trunk: hx('#8A5A3C'),
    wood: hx('#A8764E'), wood2: hx('#B8845A'), red: hx('#D9544A'), white: hx('#F6F2EA'), dark: hx('#3D4250'), sail: hx('#FBF6EA'),
  };

  // time of day: [zen, hor, deep, shallow, sun, sunI, ambSky, ambGround, ambI, sunEl, sunAz, night]
  const K = (a) => ({ zen: hx(a[0]), hor: hx(a[1]), deep: hx(a[2]), shal: hx(a[3]), sun: hx(a[4]), sunI: a[5], amb: hx(a[6]), gnd: hx(a[7]), ambI: a[8], el: a[9], az: a[10], night: a[11] });
  const DAWN = K(['#9FB6CF', '#F3D2C4', '#4F8EA3', '#8FC9C4', '#FFD9BF', 1.3, '#DFE6F2', '#B89A8A', 1.05, 12, 200, 0]);
  const MORN = K(['#A9C4DC', '#F6DCCD', '#4F93A8', '#93D0C8', '#FFE2C8', 1.7, '#E3ECF6', '#BFA590', 1.1, 22, 190, 0]);
  const DAY = K(['#8FCBE6', '#E9F3F0', '#3AA3B8', '#86E0D2', '#FFF4E2', 2.5, '#EEF6FB', '#C2B59A', 1.15, 48, 150, 0]);
  const NOON = K(['#88C8E8', '#EAF5F2', '#38A5BC', '#86E2D4', '#FFF6E8', 2.7, '#EEF6FB', '#C6B89C', 1.15, 52, 175, 0]);
  const AFT = K(['#8CC4E4', '#F0F2E6', '#3AA0BA', '#8ADED0', '#FFF0D8', 2.6, '#EFF3F4', '#C6B89C', 1.12, 40, 95, 0]);
  const GOLD = K(['#9AB8D8', '#FFD9B0', '#4F8FB0', '#9ED6C8', '#FFC98E', 2.2, '#F3E2D4', '#C89A80', 1.0, 22, 120, 0]);
  const VIVID = K(['#6FBDEE', '#F2F8EC', '#2C9DC2', '#7FE8D8', '#FFF2D6', 2.9, '#F0F7FB', '#CBBB98', 1.18, 55, 140, 0]);
  const DUSK = K(['#6F6FA8', '#FFA888', '#5A6A9E', '#B08AA6', '#FF9A68', 1.5, '#D8B8C8', '#A07A80', 0.8, 8, 105, 0.15]);
  const TWI = K(['#2A2E5E', '#8A6A9C', '#2E3160', '#474A80', '#FF8A70', 0.35, '#7A80B8', '#5A5070', 0.55, 1, 100, 0.6]);
  const NIGHT = K(['#12163A', '#4A4478', '#23264A', '#363A66', '#A9B0E8', 0.9, '#5C5EA8', '#2A2640', 0.55, 30, 300, 1]);
  const DEEPN = K(['#0C1030', '#36305E', '#1B1E40', '#2C2F5A', '#9AA2E0', 0.75, '#4E5098', '#221F38', 0.5, 40, 250, 1]);
  const KEYS = [[0, DAWN], [8.8, MORN], [13.2, DAY], [47.5, NOON], [49.4, AFT], [60.9, GOLD], [61.2, GOLD], [61.3, VIVID], [83.9, VIVID],
    [86.6, DUSK], [90.2, TWI], [92.4, NIGHT], [127.9, NIGHT], [128.4, DEEPN], [144.7, DEEPN], [146.6, DAWN], [150.5, MORN], [156, DAY],
    [163, AFT], [168.8, GOLD], [175.3, GOLD], [181, DUSK], [187.5, TWI], [190.4, NIGHT], [217, NIGHT]];
  KEYS.forEach((k) => (k[0] *= TS));
  function todAt(t) {
    let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= t) i++;
    const [t0, a] = KEYS[i], [t1, b] = KEYS[i + 1], u = ss(t0, t1, t);
    const o = {};
    for (const k in a) o[k] = Array.isArray(a[k]) ? mixc(a[k], b[k], u) : lerp(a[k], b[k], u);
    return o;
  }

  // ---------------- arrival curves ----------------
  const popS = (s) => (s < 0 ? 0 : s > 1.2 ? 1 : 1 - Math.exp(-s * 9) * Math.cos(s * 17));
  const riseY = (s, dep) => { if (s < -0.5) return null; if (s < 0) { const u = 1 + s / 0.5; return -dep * (1 - u * u * u); } return Math.sin(s * 13) * Math.exp(-s * 7) * 0.18; };
  const dropY = (s, h0 = 2.4, dur = 0.22) => {
    if (s < -dur) return null;
    if (s < 0) { const u = 1 + s / dur; return { y: h0 * (1 - u * u), sy: 1 + 0.12 * u }; }
    return { y: Math.abs(Math.sin(s * 15)) * Math.exp(-s * 9) * 0.22, sy: 1 - 0.16 * Math.exp(-s * 12) * Math.cos(s * 26) };
  };
  const beatsFrom = (t0, n, every = 1) => { if (SHORT) return Array.from({ length: n }, (_, k) => t0 + k * every * 0.42 * SPC); const out = []; let i = B.findIndex((b) => b >= t0); if (i < 0) i = B.length; for (let k = 0; k < n; k++) { const b = B[i + k * every]; out.push(b !== undefined ? b : t0 + k * every * 0.42); } return out; };
  const downsFrom = (t0, n) => { if (SHORT) return Array.from({ length: n }, (_, k) => t0 + k * 1.65 * SPC); const out = []; let i = DB.findIndex((b) => b >= t0); for (let k = 0; k < n; k++) { const b = DB[i + k]; out.push(b !== undefined && i >= 0 ? b : t0 + k * 1.65); } return out; };
  const snapBeat = (t, lo) => { let best = t, bd = 0.2; for (const b of B) { const d = Math.abs(b - t); if (d < bd && b >= lo) { bd = d; best = b; } if (b > t + 0.3) break; } return best; };
  const CHORUS = MAIN.filter((c) => c.type === 'lyric' && (c.section === 'chorus' || c.section === 'outro')).map((c) => [c.t0, c.t1]);
  const inChorus = (t) => CHORUS.some(([a, b]) => t >= a && t < b);

  // ---------------- mesh templates (convex, outward faces) ----------------
  function finalize(verts, faces) {
    const c = [0, 0, 0]; verts.forEach((v) => { c[0] += v[0]; c[1] += v[1]; c[2] += v[2]; }); c[0] /= verts.length; c[1] /= verts.length; c[2] /= verts.length;
    faces.forEach((f) => {
      const [a, b, d] = [verts[f.i[0]], verts[f.i[1]], verts[f.i[2]]];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const m = [0, 0, 0]; f.i.forEach((k) => { m[0] += verts[k][0]; m[1] += verts[k][1]; m[2] += verts[k][2]; }); m[0] /= f.i.length; m[1] /= f.i.length; m[2] /= f.i.length;
      if (n[0] * (m[0] - c[0]) + n[1] * (m[1] - c[1]) + n[2] * (m[2] - c[2]) < 0) { f.i.reverse(); n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; }
      const l = Math.hypot(n[0], n[1], n[2]) || 1; f.n = [n[0] / l, n[1] / l, n[2] / l];
    });
    return { verts, faces };
  }
  function tPrism(n, rb, rt, h, rot = 0, sx = 1, sz = 1) {
    const v = [], f = [];
    for (let k = 0; k < n; k++) { const a = rot + k / n * TAU; v.push([Math.cos(a) * rb * sx, 0, Math.sin(a) * rb * sz]); }
    if (rt > 0) { for (let k = 0; k < n; k++) { const a = rot + k / n * TAU; v.push([Math.cos(a) * rt * sx, h, Math.sin(a) * rt * sz]); } for (let k = 0; k < n; k++) { const k1 = (k + 1) % n; f.push({ i: [k, k1, n + k1, n + k], r: 's' }); } f.push({ i: Array.from({ length: n }, (_, k) => n + k), r: 't' }); }
    else { v.push([0, h, 0]); for (let k = 0; k < n; k++) f.push({ i: [k, (k + 1) % n, n], r: 's' }); }
    return finalize(v, f);
  }
  function tBox(w, d, h) { return tPrism(4, Math.SQRT1_2, Math.SQRT1_2, h, Math.PI / 4, w, d); }
  function tGable(w, d, hr) {
    const v = [[-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2], [-w / 2, hr, 0], [w / 2, hr, 0]];
    return finalize(v, [{ i: [3, 2, 5, 4], r: 't' }, { i: [0, 1, 5, 4], r: 't' }, { i: [0, 3, 4], r: 's' }, { i: [1, 2, 5], r: 's' }]);
  }
  function tIco(r) {
    const v = [[0, r, 0]], yy = r / Math.sqrt(5), rr = 2 * r / Math.sqrt(5);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; v.push([Math.cos(a) * rr, yy, Math.sin(a) * rr]); }
    for (let k = 0; k < 5; k++) { const a = (k + 0.5) / 5 * TAU; v.push([Math.cos(a) * rr, -yy, Math.sin(a) * rr]); }
    v.push([0, -r, 0]); const f = [];
    for (let k = 0; k < 5; k++) { const k1 = (k + 1) % 5; f.push({ i: [0, 1 + k, 1 + k1] }); f.push({ i: [1 + k, 6 + k, 1 + k1] }); f.push({ i: [1 + k1, 6 + k, 6 + k1] }); f.push({ i: [11, 6 + k, 6 + k1] }); }
    return finalize(v, f);
  }

  // ---------------- camera + lighting (per frame) ----------------
  let C = null; // {cx, cy, S, ca, sa, se, ce, tx, tz, V}
  function camera(cx, cy, S, az, el, tx = 0, tz = 0) {
    const ca = Math.cos(az), sa = Math.sin(az), se = Math.sin(el), ce = Math.cos(el);
    return { cx, cy, S, ca, sa, se, ce, tx, tz, V: [ce * sa, se, ce * ca] };
  }
  function P(x, y, z) {
    const dx = x - C.tx, dz = z - C.tz, xr = dx * C.ca - dz * C.sa, zr = dx * C.sa + dz * C.ca;
    return [C.cx + xr * C.S, C.cy + (zr * C.se - y * C.ce) * C.S];
  }
  const depthOf = (x, y, z) => { const dx = x - C.tx, dz = z - C.tz; return (dx * C.sa + dz * C.ca) * C.ce + y * C.se; };
  let LT = null; // lighting
  function lighting(tod) {
    const el = tod.el * Math.PI / 180, az = tod.az * Math.PI / 180;
    const ak = 0.6 + 0.85 * tod.night;
    LT = { L: [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)], sun: mulc(tod.sun, tod.sunI * (0.2 + 0.12 * tod.night)), sky: mulc(tod.amb, tod.ambI * ak), gnd: mulc(tod.gnd, tod.ambI * ak), night: tod.night, tod };
  }
  function shade(base, n) {
    const d = Math.max(0, n[0] * LT.L[0] + n[1] * LT.L[1] + n[2] * LT.L[2]), hk = (n[1] + 1) / 2;
    return [base[0] * (LT.gnd[0] + (LT.sky[0] - LT.gnd[0]) * hk + LT.sun[0] * d), base[1] * (LT.gnd[1] + (LT.sky[1] - LT.gnd[1]) * hk + LT.sun[1] * d), base[2] * (LT.gnd[2] + (LT.sky[2] - LT.gnd[2]) * hk + LT.sun[2] * d)];
  }
  function poly(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
  // draw a convex mesh: world anchor (x,y,z), uniform scale sc, vertical squash sy, colours by role
  function drawMesh(g, tpl, x, y, z, sc, sy, col, top, emis) {
    const sxz = sc / Math.sqrt(sy), syy = sc * sy, pv = tpl.verts.map((v) => P(x + v[0] * sxz, y + v[1] * syy, z + v[2] * sxz));
    for (const f of tpl.faces) {
      const n = f.n; if (n[0] * C.V[0] + n[1] * C.V[1] + n[2] * C.V[2] <= 0.0) continue;
      const base = f.r === 't' && top ? top : col;
      g.fillStyle = emis ? rgb(base) : rgb(shade(base, n));
      g.beginPath(); const i0 = f.i[0]; g.moveTo(pv[i0][0], pv[i0][1]); for (let k = 1; k < f.i.length; k++) g.lineTo(pv[f.i[k]][0], pv[f.i[k]][1]); g.closePath(); g.fill();
    }
  }

  // cached sprites
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  const GLOW = mk(128, 128, (x) => { const r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,214,140,0.9)'); r.addColorStop(0.25, 'rgba(255,190,110,0.35)'); r.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); });
  const BEAM = mk(512, 96, (x, w, h) => {
    const im = x.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w, v = (j - h / 2) / (h / 2), wid = 0.18 + 0.82 * u; const a = Math.exp(-(v * v) / (2 * wid * wid * 0.09)) * Math.pow(1 - u, 1.4) * (0.4 + 0.6 * Math.min(1, u * 8)); const k = (j * w + i) * 4; im.data[k] = 255; im.data[k + 1] = 238; im.data[k + 2] = 196; im.data[k + 3] = a * 255; }
    x.putImageData(im, 0, 0);
  });
  const STARS = [0, 1].map((L) => mk(W, Math.round(H * 0.6), (x, w, h) => { const r = M.rng(77 + L); for (let i = 0; i < 260; i++) { const px = r() * w, py = r() * h, s = 0.8 + r() * (L ? 1.6 : 1.1); x.fillStyle = `rgba(235,238,255,${0.45 + r() * 0.55})`; x.beginPath(); x.arc(px, py, s, 0, TAU); x.fill(); } }));

  // ---------------- the island ----------------
  const tplTile = tPrism(6, 0.94, 0.94, 1, Math.PI / 6);
  const hexC = (r) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 6 + k / 6 * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const HEX94 = hexC(0.94), HEXSH = hexC(1.45), HEXFOAM = hexC(1.06);
  const TILES = [];
  for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) {
    const s = -q - r, d = Math.max(Math.abs(q), Math.abs(r), Math.abs(s)); if (d > 4) continue;
    const hs = hash(q * 7.13 + r * 13.71);
    if (d === 4 && hs > 0.52) continue;
    const x = SQ3 * (q + r / 2), z = 1.5 * r;
    const h = [1.05, 0.72, 0.5, 0.34, 0.18][d] + (hash(q * 3.1 + r * 5.7) - 0.5) * 0.12;
    let top, side;
    if (d === 0) { top = PAL.rockTop; side = PAL.rockSide; }
    else if (d === 4 || (d === 3 && hs < 0.4)) { top = PAL.sandTop; side = PAL.sandSide; }
    else { top = hs < 0.5 ? PAL.grass : PAL.grass2; side = PAL.earth; }
    const j = 0.96 + hash(q * 9.7 + r * 2.3) * 0.08;
    TILES.push({ q, r, d, x, z, h, top: mulc(top, j), side, sand: top === PAL.sandTop, ang: Math.atan2(z, x), props: [], t0: -10 });
  }
  TILES.sort((a, b) => a.d - b.d || a.ang - b.ang);
  const tileAt = (q, r) => TILES.find((t) => t.q === q && t.r === r);
  // growth schedule on the beat grid
  { const r2 = TILES.filter((t) => t.d === 2), r3 = TILES.filter((t) => t.d === 3), r4 = TILES.filter((t) => t.d === 4);
    beatsFrom(ts(3.5), r2.length).forEach((b, i) => (r2[i].t0 = b));
    beatsFrom(ts(9.4), r3.length).forEach((b, i) => (r3[i].t0 = b));
    beatsFrom(ts(22.0), r4.length, 2).forEach((b, i) => (r4[i].t0 = b)); }
  const T_OF = (t) => t; void T_OF;

  // props: {tpl, dx, dy, dz, col, top, t0, kind:'pop'|'drop', emisFn}
  const TPL = {
    pineA: tPrism(6, 0.3, 0, 0.55), pineB: tPrism(6, 0.22, 0, 0.42), trunk: tPrism(5, 0.06, 0.05, 0.2), ico: tIco(0.28),
    post: tPrism(5, 0.03, 0.03, 0.5), lampHead: tBox(0.09, 0.09, 0.11), plank: tBox(0.5, 0.62, 0.07), pile: tPrism(5, 0.05, 0.05, 0.42),
    hull: tPrism(4, 0.42, 0.5, 0.16, 0, 1.0, 0.45),
    lhBase: tPrism(8, 0.42, 0.38, 0.28), lhR: [tPrism(8, 0.36, 0.32, 0.32), tPrism(8, 0.32, 0.28, 0.32), tPrism(8, 0.28, 0.25, 0.32)],
    gal: tPrism(8, 0.36, 0.36, 0.06), lamp: tPrism(8, 0.2, 0.2, 0.24), cap: tPrism(8, 0.3, 0, 0.3), ball: tIco(0.05),
  };
  const PIECES = []; // all props (for schedule lookups)
  function addProp(tile, p) { p.tile = tile; tile.props.push(p); PIECES.push(p); return p; }
  // lighthouse on the centre rock: drops and stacks on the pre-chorus downbeats ("every note takes us higher")
  const LH = tileAt(0, 0);
  { const dts = downsFrom(ts(49.3), 8); let y = 0; const parts = [[TPL.lhBase, PAL.red, 0.28], [TPL.lhR[0], PAL.white, 0.32], [TPL.lhR[1], PAL.red, 0.32], [TPL.lhR[2], PAL.white, 0.32], [TPL.gal, PAL.dark, 0.06], [TPL.lamp, hx('#FFF3CF'), 0.24], [TPL.cap, PAL.red, 0.3], [TPL.ball, PAL.dark, 0.1]];
    parts.forEach(([tpl, col, hgt], i) => { addProp(LH, { tpl, dx: 0, dy: y + (tpl === TPL.ball ? 0.02 : 0), dz: 0, col, t0: dts[Math.min(i, 7)] + (i === 7 ? 0.21 : 0), kind: i >= 6 ? 'pop' : 'drop', lamp: tpl === TPL.lamp }); y += hgt; });
    LH.lampY = 0.28 + 0.32 * 3 + 0.06 + 0.12; }
  const LH_DONE = PIECES[PIECES.length - 1].t0;
  // houses: floors drop, roofs clack, through verse 1 (one piece per half-bar)
  const HOUSE_SPOTS = [[1, 1], [-2, 1], [2, -1], [-1, -1], [0, 2], [-2, 3], [3, -2], [1, -3], [-3, 1], [2, 1]];
  const HOUSES = [];
  { const ev = beatsFrom(ts(22.2), 40, 2); let e = 0;
    HOUSE_SPOTS.forEach(([q, r], i) => {
      const tile = tileAt(q, r); if (!tile) return;
      const floors = hash(i * 4.7) < 0.4 ? 2 : 1, rot = hash(i * 2.9) < 0.5, bw = rot ? 0.52 : 0.62, bd = rot ? 0.62 : 0.52;
      const wall = PAL.walls[i % PAL.walls.length], roof = PAL.roofs[i % PAL.roofs.length], fh = 0.4;
      const box = tBox(bw, bd, fh);
      const hs = { tile, floors, wins: [], litT: 0 };
      for (let f = 0; f < floors; f++) addProp(tile, { tpl: box, dx: 0, dy: f * fh, dz: 0, col: wall, t0: ev[e++] || 40, kind: 'drop' });
      const roofP = addProp(tile, { tpl: tGable(bw + 0.14, bd + 0.14, 0.3), dx: 0, dy: floors * fh, dz: 0, col: mulc(wall, 0.92), top: roof, t0: ev[e++] || 41, kind: 'drop' });
      // windows: one per floor on the two camera-facing-capable walls (+x and +z), emissive
      for (let f = 0; f < floors; f++) {
        const wy = f * fh + 0.12, wh = 0.17, ww = 0.13;
        const hx2 = bw / 2 + 0.006, hz2 = bd / 2 + 0.006;
        const quads = [
          [[hx2, wy, -ww / 2], [hx2, wy + wh, -ww / 2], [hx2, wy + wh, ww / 2], [hx2, wy, ww / 2]],
          [[-hx2, wy, -ww / 2], [-hx2, wy + wh, -ww / 2], [-hx2, wy + wh, ww / 2], [-hx2, wy, ww / 2]],
          [[-ww / 2, wy, hz2], [-ww / 2, wy + wh, hz2], [ww / 2, wy + wh, hz2], [ww / 2, wy, hz2]],
          [[-ww / 2, wy, -hz2], [-ww / 2, wy + wh, -hz2], [ww / 2, wy + wh, -hz2], [ww / 2, wy, -hz2]],
        ];
        quads.forEach((qd) => {
          const c = [qd.reduce((s, p) => s + p[0], 0) / 4, 0, qd.reduce((s, p) => s + p[2], 0) / 4];
          const n = Math.hypot(c[0], c[2]); const nn = [c[0] / n, 0, c[2] / n];
          hs.wins.push(addProp(tile, { win: true, quad: qd, n: nn, dx: 0, dy: 0, dz: 0, t0: roofP.t0 - 0.05, kind: 'win', house: hs }));
        });
      }
      HOUSES.push(hs);
    }); }
  // windows switch on one house per two beats at nightfall (verse 2: spreadsheets into starlight)
  beatsFrom(ts(92.0), HOUSES.length, 2).forEach((b, i) => (HOUSES[(i * 3) % HOUSES.length].litT = b));
  // trees pop
  const TREE_T = beatsFrom(ts(13.6), 7, 2).concat(beatsFrom(ts(62.0), 9, 4));
  { let k = 0; const free = TILES.filter((t) => t.d >= 1 && t.d <= 3 && !t.sand && !t.props.length && t !== LH);
    for (let i = 0; i < free.length && k < TREE_T.length; i++) {
      const tile = free[(i * 7) % free.length]; if (tile.props.length) continue;
      const pine = hash(i * 1.7) < 0.5, ox = (hash(i * 3.3) - 0.5) * 0.4, oz = (hash(i * 5.1) - 0.5) * 0.4, t0 = TREE_T[k++];
      addProp(tile, { tpl: TPL.trunk, dx: ox, dy: 0, dz: oz, col: PAL.trunk, t0, kind: 'pop' });
      if (pine) { addProp(tile, { tpl: TPL.pineA, dx: ox, dy: 0.16, dz: oz, col: PAL.pine[i % 2], t0, kind: 'pop' }); addProp(tile, { tpl: TPL.pineB, dx: ox, dy: 0.44, dz: oz, col: PAL.pine[(i + 1) % 2], t0: t0 + 0.05, kind: 'pop' }); }
      else addProp(tile, { tpl: TPL.ico, dx: ox, dy: 0.42, dz: oz, col: PAL.leaf[i % 3], t0, kind: 'pop' });
      if (pine && hash(i * 8.1) < 0.6) { const t2 = tile; void t2; }
    } }
  // lamp posts on the sand ring pop one per beat at dusk (the call)
  const LAMPS = [];
  { const sand = TILES.filter((t) => t.sand && !t.props.length); const lt = beatsFrom(ts(84.2), 8);
    for (let i = 0; i < 8 && i < sand.length; i++) { const tile = sand[(i * 5) % sand.length]; if (tile.props.length) continue; const t0 = lt[i];
      addProp(tile, { tpl: TPL.post, dx: 0.3, dy: 0, dz: 0.2, col: PAL.dark, t0, kind: 'pop' });
      LAMPS.push(addProp(tile, { tpl: TPL.lampHead, dx: 0.3, dy: 0.5, dz: 0.2, col: hx('#FFF0C8'), t0, kind: 'pop', lampHead: true })); } }
  // dock: planks drop one per beat off the edge tile pointing at +x, early in verse 2
  const DOCK = [];
  { const edge = TILES.filter((t) => t.d >= 3).reduce((a, b) => (b.x > a.x ? b : a));
    const dt = beatsFrom(ts(95.0), 5);
    for (let i = 0; i < 5; i++) DOCK.push({ x: edge.x + 1.0 + i * 0.52, z: edge.z, t0: dt[i] }); }
  const BOATS = [{ t0: beatsFrom(ts(100.4), 1)[0], R: 7.4, a0: 0.6, w: 0.05, col: PAL.roofs[0] }, { t0: beatsFrom(ts(146.0), 1)[0], R: 8.6, a0: 3.4, w: -0.04, col: PAL.roofs[1] }];

  function seaH(x, z, t) { return Math.sin(x * 0.9 + t * 1.3) * 0.5 + Math.sin(z * 1.1 - t * 1.1 + x * 0.3) * 0.5; }
  function islandRadius(t) { let r = 1.9; for (const ti of TILES) if (ti.t0 - 0.4 <= t) r = Math.max(r, Math.hypot(ti.x, ti.z) + 1.0); for (const d of DOCK) if (d.t0 - 0.3 <= t) r = Math.max(r, Math.hypot(d.x, d.z) + 0.4); return r; }
  function islandTop(t) { let h = 1.4; for (const p of LH.props) if (p.t0 - 0.3 <= t) h = Math.max(h, 1.05 + p.dy + 0.4); return h; }

  // hop: every downbeat in a chorus a radial wave lifts the island
  function hop(t, d) {
    if (!inChorus(t)) return 0;
    const k = M.lastOf(DB, t + 0.3); let y = 0;
    for (let j = Math.max(0, k - 1); j <= k; j++) { const s = t - (DB[j] + d * 0.045); if (s > 0 && s < 0.9) y += Math.abs(Math.sin(s * 12)) * Math.exp(-s * 7) * 0.16; }
    return y;
  }

  // ---------------- drawing the world ----------------
  function drawSea(g, tod, t) {
    const sx = 64, sy = 36, y0 = H * 0.3, rows = Math.ceil((H - y0) / sy) + 2, cols = Math.ceil(W / sx) + 3;
    const hg = [];
    for (let j = 0; j < rows; j++) { const row = []; const yy = y0 + j * sy; for (let i = 0; i < cols; i++) { const xx = (i - 1) * sx + (j % 2 ? sx / 2 : 0) + (hash(i * 3.1 + j * 7.7) - 0.5) * 26; const h = Math.sin(xx * 0.0105 + t * 0.9 + yy * 0.004) * 0.55 + Math.sin(yy * 0.031 - t * 1.25 + xx * 0.0021) * 0.5 + Math.sin((xx * 0.7 - yy) * 0.012 + t * 0.6) * 0.35; row.push([xx, yy - h * 6 + (hash(i * 5.3 + j * 1.9) - 0.5) * 14, h + (hash(i * 1.3 + j * 4.1) - 0.5) * 0.5]); } hg.push(row); }
    const LV = 9, Ls = [-0.35, -0.55, 0.76];
    for (let j = 0; j < rows - 1; j++) {
      const ym = y0 + (j + 0.5) * sy, haze = 1 - ss(H * 0.34, H * 0.92, ym);
      const paths = Array.from({ length: LV }, () => []);
      const A = hg[j], Bb = hg[j + 1], odd = j % 2;
      for (let i = 0; i < cols - 1; i++) {
        const tris = odd ? [[A[i], Bb[i + 1], A[i + 1]], [A[i], Bb[i], Bb[i + 1]]] : [[A[i], Bb[i], A[i + 1]], [A[i + 1], Bb[i], Bb[i + 1]]];
        for (const tr of tris) {
          const [a, b, c] = tr, u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * 40], v = [c[0] - a[0], c[1] - a[1], (c[2] - a[2]) * 40];
          let nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0]; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
          const l = Math.hypot(nx, ny, nz), dd = (nx * Ls[0] + ny * Ls[1] + nz * Ls[2]) / l;
          paths[clamp(Math.floor((dd - 0.35) * 1.6 * LV), 0, LV - 1)].push(tr);
        }
      }
      for (let l = 0; l < LV; l++) {
        if (!paths[l].length) continue;
        let c = mixc(tod.deep, tod.shal, 0.08 + l / LV * 0.42);
        if (l === LV - 1) c = mixc(c, [1, 1, 1], 0.18 * (1 - tod.night * 0.6));
        c = mixc(c, tod.hor, haze * 0.9);
        g.fillStyle = rgb(c); g.beginPath();
        for (const [a, b, cc] of paths[l]) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(cc[0], cc[1]); g.closePath(); }
        g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 1; g.stroke();
      }
    }
  }
  function bgColorAt(tod, y) {
    const sky = mixc(tod.zen, tod.hor, clamp(y / (H * 0.4)));
    if (y < H * 0.3) return sky;
    const haze = 1 - ss(H * 0.34, H * 0.92, y);
    return mixc(mixc(tod.deep, tod.shal, 0.3), tod.hor, haze * 0.9);
  }
  function drawSky(g, tod, t) {
    const gr = g.createLinearGradient(0, 0, 0, H * 0.4); gr.addColorStop(0, rgb(tod.zen)); gr.addColorStop(1, rgb(tod.hor));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (tod.night > 0.05) {
      const tw = 0.5 + 0.5 * Math.sin(t * 2.1);
      g.save(); g.globalAlpha = tod.night * (0.55 + 0.25 * tw); g.drawImage(STARS[0], 0, 0); g.globalAlpha = tod.night * (0.8 - 0.3 * tw); g.drawImage(STARS[1], 0, 0); g.restore();
    }
  }
  // world pass: shallows + foam + splash, then tiles + props sorted back to front
  function drawIsland(g, t, tod) {
    const items = [];
    for (const ti of TILES) {
      const s = t - ti.t0, ry = riseY(s, ti.h + 2.6); if (ry === null) continue;
      const y = ry + hop(t, ti.d), top = ti.h + y; ti._y = y; ti._top = top; ti._s = s;
      items.push({ d: depthOf(ti.x, 0, ti.z), ti });
    }
    // shallows (one path) and foam
    g.fillStyle = rgb(mixc(tod.shal, tod.hor, 0.15), 0.55 + 0.2 * (1 - tod.night)); g.beginPath();
    for (const { ti } of items) { if (ti._top < -0.3) continue; const k = clamp((ti._s + 0.5) / 0.8); const pts = HEXSH.map(([a, b]) => P(ti.x + a * k, 0, ti.z + b * k)); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < 6; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
    g.fill();
    g.strokeStyle = `rgba(255,255,255,${0.42 * (1 - 0.5 * tod.night)})`; g.lineWidth = Math.max(1.5, C.S * 0.035); g.beginPath();
    for (const { ti } of items) { if (ti._top < 0.02) continue; const pts = HEXFOAM.map(([a, b]) => P(ti.x + a, 0, ti.z + b)); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < 6; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
    g.stroke();
    // splash rings + spray at the moment a tile breaks the surface
    for (const { ti } of items) {
      const s = ti._s + 0.12; if (s < 0 || s > 0.7) continue;
      const k = 1.05 + s * 1.6, pts = HEXFOAM.map(([a, b]) => P(ti.x + a * k, 0, ti.z + b * k));
      g.strokeStyle = `rgba(255,255,255,${0.75 * (1 - s / 0.7)})`; g.lineWidth = Math.max(2, C.S * 0.05); poly(g, pts); g.stroke();
      g.fillStyle = `rgba(244,253,255,${0.9 * (1 - s / 0.7)})`;
      for (let k2 = 0; k2 < 7; k2++) { const a = hash(ti.q * 3 + ti.r * 5 + k2) * TAU, sp = 0.6 + hash(k2 + ti.q) * 0.8; const p = P(ti.x + Math.cos(a) * (0.8 + s * sp), (s * 3.2 - s * s * 5.5) * (0.8 + hash(k2 * 2) * 0.6), ti.z + Math.sin(a) * (0.8 + s * sp)); const r = Math.max(2, C.S * 0.05); g.beginPath(); g.moveTo(p[0], p[1] - r); g.lineTo(p[0] + r, p[1] + r * 0.6); g.lineTo(p[0] - r, p[1] + r * 0.6); g.fill(); }
    }
    // dock + boats as sortable items
    for (const dk of DOCK) { const r = dropY(t - dk.t0, 1.6); if (r) items.push({ d: depthOf(dk.x, 0, dk.z), dock: dk, r }); }
    for (const bt of BOATS) { const s = t - bt.t0; if (s < -0.3) continue; const a = bt.a0 + Math.max(0, s - 0.6) * bt.w, x = Math.cos(a) * bt.R, z = Math.sin(a) * bt.R; items.push({ d: depthOf(x, 0, z), boat: bt, x, z, s, a }); }
    items.sort((a, b) => a.d - b.d);
    const glows = [];
    for (const it of items) {
      if (it.ti) drawTile(g, it.ti, t, tod, glows);
      else if (it.dock) { const dk = it.dock; drawMesh(g, TPL.pile, dk.x, -0.1 + it.r.y, dk.z + 0.26, 1, 1, PAL.wood2); drawMesh(g, TPL.plank, dk.x, 0.3 + it.r.y, dk.z, 1, it.r.sy, (DOCK.indexOf(dk) % 2) ? PAL.wood : PAL.wood2); }
      else if (it.boat) {
        const bt = it.boat, d = dropY(it.s, 1.2), bob = seaH(it.x, it.z, t) * 0.05 + (d ? d.y : 0);
        drawMesh(g, TPL.hull, it.x, bob, it.z, 1, d ? d.sy : 1, bt.col, PAL.white);
        g.fillStyle = rgb(shade(PAL.sail, [0, 0.3, 0.95])); const p1 = P(it.x, bob + 0.17, it.z), p2 = P(it.x, bob + 0.75, it.z), p3 = P(it.x + 0.34, bob + 0.17, it.z + 0.05); poly(g, [p1, p2, p3]); g.fill();
        if (tod.night > 0.3) glows.push([P(it.x, bob + 0.3, it.z), 0.5]);
      }
    }
    // emissive glow (bloom, stronger at night)
    if (glows.length && tod.night > 0.05) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const [p, k] of glows) { const r = C.S * 1.3 * k; g.globalAlpha = clamp(tod.night * 0.75 * k); g.drawImage(GLOW, p[0] - r, p[1] - r, r * 2, r * 2); }
      g.restore();
    }
  }
  function drawTile(g, ti, t, tod, glows) {
    const top = ti._top; if (top <= 0.02) return;
    const capY = Math.max(0, top - 0.07);
    // warm local light from lit windows and the lighthouse lamp (night only)
    let wk = 0;
    if (tod.night > 0.05) {
      for (const h of HOUSES) if (h.litT && t > h.litT) wk += clamp((t - h.litT) / 0.15) * Math.max(0, 1 - Math.hypot(h.tile.x - ti.x, h.tile.z - ti.z) / 2.8);
      if (t > LH_DONE + 0.3) wk += Math.max(0, 1 - Math.hypot(ti.x, ti.z) / 3.4) * 0.8;
      wk = clamp(wk) * tod.night * 0.6;
    }
    const warm = (base, c) => (wk > 0 ? [c[0] + base[0] * WARM[0] * wk, c[1] + base[1] * WARM[1] * wk * 0.92, c[2] + base[2] * WARM[2] * wk * 0.8] : c);
    const tp = HEX94.map(([a, b]) => P(ti.x + a, top, ti.z + b)), cp = HEX94.map(([a, b]) => P(ti.x + a, capY, ti.z + b)), bp = HEX94.map(([a, b]) => P(ti.x + a, 0, ti.z + b));
    for (let k = 0; k < 6; k++) {
      const f = tplTile.faces[k], n = f.n; if (n[0] * C.V[0] + n[2] * C.V[2] + n[1] * C.V[1] <= 0) continue;
      const i0 = k, i1 = (k + 1) % 6;
      g.fillStyle = rgb(warm(ti.side, shade(ti.side, n))); poly(g, [bp[i0], bp[i1], cp[i1], cp[i0]]); g.fill();
      g.fillStyle = rgb(warm(ti.top, shade(ti.top, n))); poly(g, [cp[i0], cp[i1], tp[i1], tp[i0]]); g.fill();
      // AO band at the water line (contact darkening)
      const ah = Math.min(capY, 0.16); if (ah > 0.01) { const a0 = P(ti.x + HEX94[i0][0], ah, ti.z + HEX94[i0][1]), a1 = P(ti.x + HEX94[i1][0], ah, ti.z + HEX94[i1][1]); g.fillStyle = 'rgba(28,30,70,0.16)'; poly(g, [bp[i0], bp[i1], a1, a0]); g.fill(); }
    }
    g.fillStyle = rgb(warm(ti.top, shade(ti.top, [0, 1, 0]))); poly(g, tp); g.fill();
    // props
    let shadowed = false;
    for (const p of ti.props) {
      const s = t - p.t0;
      if (p.win) {
        const n = p.n; if (s < 0 || n[0] * C.V[0] + n[2] * C.V[2] <= 0.02) continue;
        const h = p.house, lit = h.litT ? clamp((t - h.litT) / 0.12) * (t - h.litT < 0.25 ? 1.3 : 1) : 0;
        const dropk = 1;
        const c = mixc(shade(WIN, n), WARM, clamp(lit) * (0.35 + 0.65 * tod.night));
        g.fillStyle = rgb(c); poly(g, p.quad.map((q) => P(ti.x + q[0] * dropk, top + q[1], ti.z + q[2] * dropk))); g.fill();
        if (lit > 0 && glows) { const cq = p.quad[0]; glows.push([P(ti.x + cq[0], top + cq[1] + 0.08, ti.z + cq[2]), 0.45 * lit]); }
        continue;
      }
      let sc = 1, sy = 1, dy = 0;
      if (p.kind === 'pop') { sc = popS(s); if (sc <= 0.001) continue; }
      else { const r = dropY(s); if (!r) continue; dy = r.y; sy = r.sy; }
      if (!shadowed && s > -0.05) { shadowed = true; const sh = HEX94.map(([a, b]) => P(ti.x + a * 0.55, top + 0.002, ti.z + b * 0.55)); g.fillStyle = 'rgba(30,32,72,0.13)'; poly(g, sh); g.fill(); }
      let col = p.col, emis = false;
      if (p.lamp) { const on = clamp((t - (LH_DONE + 0.3)) / 0.2); col = mixc(p.col, WARM, on * (0.4 + 0.6 * tod.night)); emis = on > 0.5; if (on > 0 && glows) glows.push([P(ti.x, top + LH.lampY, ti.z), 1.2]); }
      if (p.lampHead) { const on = clamp(s / 0.2); col = mixc(p.col, WARM, on * tod.night); emis = tod.night > 0.4; if (glows) glows.push([P(ti.x + p.dx, top + 0.55, ti.z + p.dz), 0.6 * sc]); }
      drawMesh(g, p.tpl, ti.x + p.dx, top + p.dy + dy, ti.z + p.dz, sc, sy, col, p.top, emis);
    }
  }
  // lighthouse beam: a camera-facing Gaussian ribbon, stepping one notch per beat like a clock hand
  function drawBeam(g, t, tod) {
    if (tod.night < 0.2 || t < LH_DONE + 0.3) return;
    const top = LH._top; if (!top) return;
    const k = M.lastOf(B, t); const fr = k >= 0 && k < B.length - 1 ? (t - B[k]) / (B[k + 1] - B[k]) : 0;
    const phi = 0.4 + (k + M.ease.outQuint(clamp(fr * 2.2))) * (TAU / 24);
    const o = P(LH.x, top + LH.lampY, LH.z), e = P(LH.x + Math.cos(phi) * 9, top + LH.lampY - 0.4, LH.z + Math.sin(phi) * 9);
    const dx = e[0] - o[0], dy = e[1] - o[1], len = Math.hypot(dx, dy); if (len < 30) return;
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(o[0], o[1]); g.rotate(Math.atan2(dy, dx));
    const wd = C.S * 1.1; g.globalAlpha = clamp((tod.night - 0.2) * 1.2) * 0.75; g.drawImage(BEAM, 0, -wd / 2, len * 1.25, wd);
    g.globalAlpha *= 0.4; g.drawImage(BEAM, 0, -wd * 1.4, len * 1.1, wd * 2.8);
    g.restore();
  }

  // ---------------- facts world: a row of stepping-stone pillars, lateral truck ----------------
  const ROW_TPL = [tPrism(6, 0.94, 0.94, 1, Math.PI / 6)];
  function drawRow(g, cue, t, tod) {
    const items = cue.items, n = items.length, xs = items.map((_, i) => (i - (n - 1) / 2) * 2.4);
    const list = items.map((it, i) => ({ i, x: xs[i], z: 0, h: 0.9 + i * 0.32, t0: it.t, d: 0 })).map((p) => ({ ...p, d: depthOf(p.x, 0, p.z) }));
    list.sort((a, b) => a.d - b.d);
    for (const p of list) {
      const s = t - p.t0, ry = riseY(s, p.h + 2.6); if (ry === null) continue;
      const top = p.h + ry; const fake = { x: p.x, z: 0, top, _top: top, d: 2, h: p.h };
      // shallow + splash
      g.fillStyle = rgb(mixc(tod.shal, tod.hor, 0.15), 0.6); poly(g, HEXSH.map(([a, b]) => P(p.x + a, 0, b))); g.fill();
      if (s > -0.12 && s < 0.6) { const u = (s + 0.12) / 0.72, k = 1.05 + u * 1.6; g.strokeStyle = `rgba(255,255,255,${0.8 * (1 - u)})`; g.lineWidth = 4; poly(g, HEXFOAM.map(([a, b]) => P(p.x + a * k, 0, b * k))); g.stroke(); }
      if (top <= 0.02) continue;
      const tp = HEX94.map(([a, b]) => P(p.x + a, top, b)), cp = HEX94.map(([a, b]) => P(p.x + a, top - 0.08, b)), bp = HEX94.map(([a, b]) => P(p.x + a, 0, b));
      const topc = [PAL.sandTop, PAL.grass, PAL.grass2, PAL.rockTop][p.i % 4], side = [PAL.sandSide, PAL.earth, PAL.earth, PAL.rockSide][p.i % 4];
      for (let k = 0; k < 6; k++) { const f = ROW_TPL[0].faces[k], nn = f.n; if (nn[0] * C.V[0] + nn[2] * C.V[2] <= 0) continue; const a = k, b = (k + 1) % 6; g.fillStyle = rgb(shade(side, nn)); poly(g, [bp[a], bp[b], cp[b], cp[a]]); g.fill(); g.fillStyle = rgb(shade(topc, nn)); poly(g, [cp[a], cp[b], tp[b], tp[a]]); g.fill(); }
      g.fillStyle = rgb(shade(topc, [0, 1, 0])); poly(g, tp); g.fill();
      // one primitive on each stone: pine, house, icosa tree, lamp
      const ps = popS(s - 0.12); if (ps <= 0) continue;
      if (p.i === 0) { drawMesh(g, TPL.trunk, p.x, top, 0, ps, 1, PAL.trunk); drawMesh(g, TPL.pineA, p.x, top + 0.16 * ps, 0, ps, 1, PAL.pine[0]); drawMesh(g, TPL.pineB, p.x, top + 0.44 * ps, 0, ps, 1, PAL.pine[1]); }
      else if (p.i === 1) { drawMesh(g, tBoxC, p.x, top, 0, ps, 1, PAL.walls[1]); drawMesh(g, tRoofC, p.x, top + 0.4 * ps, 0, ps, 1, mulc(PAL.walls[1], 0.92), PAL.roofs[0]); }
      else if (p.i === 2) { drawMesh(g, TPL.trunk, p.x, top, 0, ps, 1, PAL.trunk); drawMesh(g, TPL.ico, p.x, top + 0.42 * ps, 0, ps, 1, PAL.leaf[0]); }
      else { drawMesh(g, TPL.lhBase, p.x, top, 0, ps, 1, PAL.red); drawMesh(g, TPL.lhR[0], p.x, top + 0.28 * ps, 0, ps, 1, PAL.white); drawMesh(g, TPL.cap, p.x, top + 0.6 * ps, 0, ps, 1, PAL.red); }
      void fake;
    }
  }
  const tBoxC = tBox(0.62, 0.52, 0.4), tRoofC = tGable(0.76, 0.66, 0.3);

  // ---------------- shots (built once): every main cue / lyric line is a hard cut on the beat ----------------
  const SHOTS = [];
  const LAST_FACT = MAIN.filter((c) => c.type === 'fact').pop();
  const CYCLE = { verse: ['top', 'left', 'close', 'right'], pre: ['close', 'right', 'top', 'left'], chorus: ['top', 'close', 'left', 'top', 'right', 'close', 'top'], call: ['low'], bridge: ['mapL', 'mapR', 'mapL', 'mapR'], outro: ['top', 'close', 'left', 'right'] };
  { let gl = 0, fi = 0;
    for (const cue of MAIN) {
      if (cue.type === 'title') SHOTS.push({ t0: cue.t0, t1: cue.t1, kind: 'title', cue });
      else if (cue.type === 'fact') SHOTS.push({ t0: cue.t0, t1: cue.t1, kind: fi++ % 2 ? 'factR' : 'factL', cue });
      else if (cue.type === 'facts') SHOTS.push({ t0: cue.t0, t1: cue.t1, kind: 'row', cue });
      else if (cue.type === 'cta') SHOTS.push({ t0: cue.t0, t1: cue.t1, kind: 'poster', cue });
      else if (cue.type === 'lyric') {
        const cyc = CYCLE[cue.section] || CYCLE.verse;
        cue.lines.forEach((ln, k) => {
          const s = k === 0 ? cue.t0 : snapBeat(Math.max(cue.t0, ln.t0 - 0.3), cue.t0);
          const nx = cue.lines[k + 1], e = nx ? snapBeat(Math.max(cue.t0, nx.t0 - 0.3), cue.t0) : cue.t1;
          SHOTS.push({ t0: s, t1: e, kind: cyc[(k + (cue.section === 'chorus' && cue.t0 > ts(120) ? 2 : 0)) % cyc.length], cue, line: k, gl: gl++ });
        });
      }
    }
    SHOTS.forEach((sh, i) => {
      sh.az0 = 0.35 + hash(i * 3.7 + 1) * TAU; sh.Rw = islandRadius(sh.t1); sh.Hm = islandTop(sh.t1);
      sh.cap = capOver(sh.t0, sh.t1); sh.ch = inChorus(sh.t0 + 0.01);
      sh.spin = (sh.ch ? 0.16 : sh.kind.startsWith('map') ? 0.035 : 0.065) * (i % 2 ? -1 : 1);
    });
  }
  const shotAt = (t) => { let s = SHOTS[0]; for (const x of SHOTS) if (x.t0 <= t) s = x; else break; return s; };
  // camera for a shot: fit the island into the space the text leaves free
  function shotCam(sh, t) {
    const R = sh.Rw, Hm = sh.Hm; let el = 0.6, cx = W / 2, cy, S, tx = 0, tz = 0;
    const bot = sh.cap ? H - 215 : H - 70;
    const k = sh.kind;
    const up = (e) => Math.max(R * Math.sin(e) + 0.9 * Math.cos(e), Hm * Math.cos(e) + 0.6 * Math.sin(e)), dn = (e) => R * Math.sin(e) + 0.2;
    const fitV = (top, bottom, e) => (bottom - top) / (up(e) + dn(e));
    if (k === 'top' || k === 'title' || k === 'low') {
      el = k === 'low' ? 0.4 : sh.ch ? 0.46 : 0.58; const topY = k === 'title' ? Math.max(545, (sh.textBot || 0) + 30) : sh.textBot ? sh.textBot + 50 : 470;
      const bb = k === 'title' ? bot : H + 40, bc = k === 'title' ? bot : H - 50;
      S = Math.min(820 / R, fitV(topY, bb, el), 190); cy = Math.max(topY + up(el) * S, (topY + bc) / 2 + (up(el) - dn(el)) * S / 2);
    } else if (k === 'close') {
      el = 0.4; const topY = Math.max(450, sh.textBot ? sh.textBot + 50 : 0);
      S = Math.min(fitV(topY, H + 260, el), 240); cy = topY + up(el) * S;
    } else if (k === 'poster') {
      // a call to action with no headline (or date) leaves the whole frame to the island
      const bare = !String(sh.cue.text || '').trim(), pt = bare ? 230 : 462, pb = bare ? (sh.cue.date ? 820 : bot - 40) : 846;
      el = 0.42; S = Math.min((bare ? 820 : 640) / R, fitV(pt, pb, el)); cy = pt + up(el) * S;
    } else if (k === 'row') {
      el = 0.5; S = 125; cy = 640 + 1.6 * Math.cos(el) * S;
    } else {
      const map = k.startsWith('map'); el = map ? 0.9 : 0.55;
      const right = k === 'left' || k === 'mapL' || k === 'factL'; // text left → island right
      const x0 = right ? 980 : 96, x1 = right ? W - 96 : W - 980;
      S = Math.min((x1 - x0) / (2 * R), fitV(130, H - 60, el), 170); cx = (x0 + x1) / 2;
      cy = (130 + H - 60) / 2 + (up(el) - dn(el)) * S / 2;
    }
    let az = sh.az0 + (t - sh.t0) * sh.spin;
    if (k === 'row') {
      const items = sh.cue.items, n = items.length; tx = (0 - (n - 1) / 2) * 2.4;
      for (let i = 1; i < n; i++) tx += 2.4 * M.sp(t - items[i].t + 0.15, 'camera');
      az = 0.22; tz = 0;
    }
    if (sh.ch) S *= 1 + 0.03 * M.pulse(t, DB, 6);
    return camera(cx, cy, S, az, el, tx, tz);
  }

  // ---------------- type ----------------
  function textColor(tod, y0, y1) {
    const bs = [bgColorAt(tod, y0), bgColorAt(tod, (y0 + y1) / 2), bgColorAt(tod, y1)];
    const ci = Math.min(...bs.map((b) => contrast(INK, b))), cw = Math.min(...bs.map((b) => contrast(CREAM, b)));
    return ci >= cw ? { c: INK, light: false } : { c: CREAM, light: true };
  }
  function shadowOn(g, tc, k = 1) { if (tc.light) { g.shadowColor = 'rgba(14,20,58,0.6)'; g.shadowBlur = 18 * k; g.shadowOffsetY = 4 * k; } }
  function shadowOff(g) { g.shadowColor = 'rgba(0,0,0,0)'; g.shadowBlur = 0; g.shadowOffsetY = 0; }
  // rise from under a water line: cubic ease up, damped-sine overshoot, settle by ~0.4 s
  function riseOff(s, size) { if (s < 0.16) return size * 1.05 * Math.pow(1 - s / 0.16, 3); const u = s - 0.16; return -size * 0.07 * Math.exp(-u * 10) * Math.sin(u * 22); }
  // letters (titles, fact numbers) rise one by one from under a water line
  function riseLetters(g, str, x, y, lt, o) {
    const size = o.size, tr = (o.tracking || 0) * size, total = M.measure(g, str, o);
    let cx = o.align === 'center' ? x - total / 2 + tr / 2 : x;
    const out = o.out ?? Infinity, st = o.stagger ?? 0.035;
    g.save(); g.beginPath(); g.rect(cx - 40, y - size * 1.25, total + 80, size * 1.25 + size * 0.2); g.clip();
    for (let i = 0; i < str.length; i++) {
      const ch = str[i], cw = M.measure(g, ch, { ...o, tracking: 0 }) + tr;
      const s = lt - i * st; if (s >= 0 && ch !== ' ') {
        let dy = riseOff(s, size); if (lt > out) dy += M.ease.inExpo(clamp((lt - out - i * st * 0.4) / 0.18)) * size * 1.2;
        M.text(g, ch, cx, y + dy, { ...o, tracking: 0, align: 'left' });
      }
      cx += cw;
    }
    g.restore();
    return total;
  }
  // title rows: one row, or two halves when long; a title too long for two rows at 80 px wraps to three or four rows
  const TLAYC = new Map();
  function titleLayout(g, cue) {
    if (TLAYC.has(cue)) return TLAYC.get(cue);
    const text = String(cue.text || '').trim(), words = text ? text.split(/\s+/) : [];
    const o = { family: FT, weight: 600, tracking: 0.14 };
    let rows = words.length > 2 && text.length > 16 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : text ? [text] : [];
    const need = (rs) => Math.min(...rs.map((r) => M.fit(g, r, 1500, o, 1, 999)));
    let size = rows.length ? Math.min(...rows.map((r) => M.fit(g, r, 1500, o, 80, rows.length > 1 ? 118 : 150))) : 0;
    if (rows.length && need(rows) < 80) {
      for (const n of [3, 4]) {
        const per = Math.ceil(words.length / n), rs = []; for (let i = 0; i < words.length; i += per) rs.push(words.slice(i, i + per).join(' '));
        rows = rs; size = Math.min(104, need(rs)); if (size >= 72) break;
      }
      size = Math.max(64, size);
    }
    const ky = 150, y0 = ky + 40 + size * 0.8, ly = y0 + (rows.length - 1) * size * 1.12 + size * 0.2;
    const bot = rows.length ? ly + (cue.sub ? 70 : 10) : ky + 20;
    const r = { rows, size, o, ky, y0, ly, bot }; TLAYC.set(cue, r); return r;
  }
  const LAYC = {};
  function lyricLayout(g, sh, line) {
    const key = sh.t0 + ':' + sh.kind; if (LAYC[key]) return LAYC[key];
    const hero = !!sh.cue.hero, side = !['top', 'close', 'low'].includes(sh.kind);
    const maxW = side ? 790 : 1660, bandTop = side ? 120 : 112, bandBot = side ? (sh.cap ? H - 230 : H - 120) : 430;
    const sizes = side ? (hero ? [150, 136, 124, 114, 110] : [138, 126, 116, 110]) : hero ? [184, 168, 152, 140, 128, 118, 112] : [156, 142, 130, 120, 112, 110];
    let L, s, over = false;
    const lay = (sz) => M.layoutWords(g, line.words, { size: sz, family: FS, weight: 600, maxW, lineH: 1.04, align: side ? 'left' : 'center' });
    // a single word may run a little past a left-hand column (there is clear sea before the island), never past the frame
    const right = sh.kind === 'right' || sh.kind === 'mapR', slack = side && !right ? 80 : 0;
    const wide = (L) => L.some((w) => w.width > maxW + slack);
    let ok = false;
    for (s of sizes) { L = lay(s); if (L.rows * s * 1.04 <= bandBot - bandTop && L.rows <= (side ? 5 : 2) && !wide(L)) { ok = true; break; } }
    // a line too long (or a word too wide) for the usual band: more rows, a little smaller, and the band grows downwards
    // (the camera then frames the island below the text)
    let bb = bandBot;
    if (!ok) {
      over = true; bb = side ? bandBot : 660;
      for (s of [110, 100, 92, 84, 76]) { L = lay(s); if (L.rows * s * 1.04 <= bb - bandTop && L.rows <= (side ? 7 : 5) && !wide(L)) break; }
    }
    const hgt = (L.rows - 1) * s * 1.04 + s * 0.78;
    const y0 = side ? (bandTop + bb) / 2 - hgt / 2 : bandTop + Math.max(0, Math.min(40, (bb - bandTop - hgt) / 2));
    const x0 = side ? (right ? W - 96 - maxW + 20 : 96) : W / 2;
    return (LAYC[key] = { L, s, x0, y0: y0 + s * 0.76, top: y0, bot: y0 + hgt, over });
  }

  // flat-shaded mini hex tile icon whose top colour follows the time of day
  function tileIcon(g, x, y, r) {
    const prev = C; C = camera(x, y, r, 0.5, 0.62);
    const top = 0.55, tp = HEX94.map(([a, b]) => P(a, top, b)), bp = HEX94.map(([a, b]) => P(a, 0, b));
    for (let k = 0; k < 6; k++) { const f = tplTile.faces[k], n = f.n; if (n[0] * C.V[0] + n[2] * C.V[2] <= 0) continue; const a = k, b = (k + 1) % 6; g.fillStyle = rgb(shade(PAL.earth, n)); poly(g, [bp[a], bp[b], tp[b], tp[a]]); g.fill(); }
    g.fillStyle = rgb(shade(PAL.grass, [0, 1, 0])); poly(g, tp); g.fill();
    C = prev;
  }

  let CUR = { sh: null, tod: null };
  window.STYLE = {
    name: 'lowpolyisland',
    fonts: [`600 100px "${FT}"`, `700 100px "${FT}"`, `500 30px "${FT}"`, `600 100px "${FS}"`, `500 50px "${FS}"`],
    bg(g, c) {
      const t = c.t, tod = todAt(t); lighting(tod);
      const sh = shotAt(t); CUR = { sh, tod };
      if (sh.cue.type === 'lyric' && sh.textBot === undefined) { const Ly = lyricLayout(g, sh, sh.cue.lines[sh.line]); sh.textBot = sh.kind === 'top' || Ly.over ? Ly.bot : 0; }
      if (sh.kind === 'title' && sh.textBot === undefined) sh.textBot = titleLayout(g, sh.cue).bot;
      drawSky(g, tod, t);
      C = shotCam(sh, t);
      drawSea(g, tod, t);
      if (sh.kind === 'row') drawRow(g, sh.cue, t, tod);
      else { drawIsland(g, t, tod); drawBeam(g, t, tod); }
    },
    cues: {
      title(g, cue, c) {
        const { lt, dur } = c, tod = CUR.tod, first = cue.t0 < 0.05, LT = first ? lt + 1.4 : lt;
        const { rows, size, o, ky, y0 } = titleLayout(g, cue);
        if (!rows.length) return;
        const out = dur - 0.2;
        const tc = textColor(tod, 100, 430);
        g.fillStyle = rgb(tc.c); shadowOn(g, tc);
        if (cue.kicker) { const a = clamp((LT - 0.05) / 0.2) * (1 - clamp((lt - out) / 0.12)); g.globalAlpha = a; M.text(g, cue.kicker.toUpperCase(), W / 2, ky, { size: 28, family: FT, weight: 500, tracking: 0.32, align: 'center', color: rgb(tc.c) }); g.globalAlpha = 1; }
        rows.forEach((r, i) => riseLetters(g, r, W / 2, y0 + i * size * 1.12, LT - 0.15 - i * 0.18, { size, ...o, color: rgb(tc.c), align: 'center', out: out - 0.15 - i * 0.18, stagger: rows.length > 1 ? 0.028 : 0.04 }));
        // the water line the letters rose from
        const ly = y0 + (rows.length - 1) * size * 1.12 + size * 0.2, lw = Math.min(1100, 340 + size * 4) * M.ease.outExpo(clamp(LT / 0.6)) * (1 - M.ease.inExpo(clamp((lt - out) / 0.15)));
        shadowOff(g); g.fillStyle = rgb(tc.c, 0.7); g.fillRect(W / 2 - lw / 2, ly, lw, 2);
        if (cue.sub) { shadowOn(g, tc); g.globalAlpha = clamp((LT - 0.55) / 0.25) * (1 - clamp((lt - out) / 0.12)); M.text(g, cue.sub, W / 2, ly + 58, { size: 36, family: FS, weight: 500, align: 'center', color: rgb(tc.c) }); g.globalAlpha = 1; }
        shadowOff(g);
      },

      lyric(g, cue, c) {
        const t = c.t, sh = CUR.sh; if (!sh || sh.cue !== cue) return;
        const line = cue.lines[sh.line]; if (!line) return;
        const Ly = lyricLayout(g, sh, line), tc = textColor(CUR.tod, Ly.top, Ly.bot);
        const exitT = sh.t1 - 0.16;
        shadowOn(g, tc);
        for (const w of Ly.L) {
          const s = t - (w.s - 0.07); if (s < 0) continue;
          const x = Ly.x0 + w.x, y = Ly.y0 + w.y;
          let dy = riseOff(s, Ly.s); if (t > exitT) dy += M.ease.inExpo(clamp((t - exitT) / 0.15)) * Ly.s * 1.15;
          g.save(); g.beginPath(); g.rect(x - 30, y - Ly.s * 1.2, w.width + 60, Ly.s * 1.2 + Ly.s * 0.27); g.clip();
          M.text(g, w.w, x, y + dy, { size: Ly.s, family: FS, weight: 600, color: rgb(tc.c) });
          g.restore();
          // splash ring at the word's water line as it breaks the surface
          const u = (s - 0.08) / 0.4; if (u > 0 && u < 1) { shadowOff(g); g.strokeStyle = rgb(tc.c, 0.45 * (1 - u)); g.lineWidth = 3; g.beginPath(); g.ellipse(x + w.width / 2, y + Ly.s * 0.2, w.width * (0.35 + 0.3 * u), Ly.s * 0.05 * (1 + u), 0, 0, TAU); g.stroke(); shadowOn(g, tc); }
        }
        shadowOff(g);
      },

      fact(g, cue, c) {
        const { lt, dur } = c, tod = CUR.tod, sh = CUR.sh;
        const right = sh && sh.kind === 'factR', x0 = right ? W - 96 - 800 : 112, out = dur - 0.22;
        const o = { family: FT, weight: 700, tracking: 0.05 };
        const size = Math.min(210, M.fit(g, cue.big, 790, o, 80, 210));
        const label = M.wrap(g, cue.label, 780, { size: 50, family: FS, weight: 500 });
        const blockH = 50 + size * 0.86 + 40 + label.length * 62 + (cue.note ? 70 : 0);
        const top = Math.max(150, (H - blockH) / 2 - 20);
        const tc = textColor(tod, top - 40, top + blockH);
        const accent = cue === LAST_FACT && tod.night > 0.5;
        const fade = (a) => clamp((lt - a) / 0.2) * (1 - clamp((lt - out) / 0.13));
        shadowOn(g, tc);
        g.globalAlpha = fade(0.05); if (cue.kicker) M.text(g, String(cue.kicker).toUpperCase(), x0, top, { size: 30, family: FT, weight: 500, tracking: 0.3, color: rgb(tc.c) }); g.globalAlpha = 1;
        const by = top + 50 + size * 0.78;
        riseLetters(g, cue.big, x0, by, lt - 0.12, { size, ...o, color: accent ? rgb(WARM) : rgb(tc.c), out: out - 0.1, stagger: 0.045 });
        shadowOff(g); const lw = 760 * M.ease.outExpo(clamp((lt - 0.1) / 0.5)) * (1 - M.ease.inExpo(clamp((lt - out) / 0.15))); g.fillStyle = rgb(tc.c, 0.65); g.fillRect(x0, by + size * 0.14, lw, 2); shadowOn(g, tc);
        label.forEach((l, i) => { g.globalAlpha = fade(0.45 + i * 0.08); M.text(g, l, x0, by + size * 0.14 + 70 + i * 62, { size: 50, family: FS, weight: 500, color: rgb(tc.c) }); });
        if (cue.note) { g.globalAlpha = fade(0.7); M.text(g, cue.note, x0, by + size * 0.14 + 70 + label.length * 62 + 26, { size: 34, family: FS, weight: 500, color: rgb(tc.c) }); }
        g.globalAlpha = 1; shadowOff(g);
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c, tod = CUR.tod, i = M.lastOf(cue.items, t); if (i < 0) return;
        const it = cue.items[i], nx = cue.items[i + 1], out = nx ? nx.t - 0.12 : dur + 9, lti = t - it.t;
        const tc = textColor(tod, 100, 440);
        shadowOn(g, tc);
        g.globalAlpha = clamp(lt / 0.2) * (1 - clamp((lt - dur + 0.15) / 0.12));
        M.text(g, (cue.kicker || '').toUpperCase(), W / 2, 150, { size: 28, family: FT, weight: 500, tracking: 0.32, align: 'center', color: rgb(tc.c) }); g.globalAlpha = 1;
        const o = { family: FT, weight: 700, tracking: 0.05 }, size = Math.min(190, M.fit(g, it.big, 1500, o, 80, 190));
        riseLetters(g, it.big, W / 2, 200 + size * 0.8, lti + 0.06, { size, ...o, align: 'center', color: rgb(tc.c), out: nx ? out - it.t : 99, stagger: 0.025 });
        const ex = nx ? clamp((t - out) / 0.1) : clamp((lt - dur + 0.15) / 0.12);
        g.globalAlpha = clamp((lti - 0.12) / 0.15) * (1 - ex);
        M.text(g, it.label || '', W / 2, 200 + size * 0.8 + 76, { size: 50, family: FS, weight: 500, align: 'center', color: rgb(tc.c) });
        g.globalAlpha = 1; shadowOff(g);
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const a = clamp(lt / 0.2) * (1 - clamp((lt - dur + 0.15) / 0.15)); if (a <= 0) return;
        const size = 40, y = H - 96 - 14, tw = M.measure(g, cue.text, { size, family: FS, weight: 600 }), ic = 34;
        const x0 = W / 2 - (tw + ic * 2 + 20) / 2;
        g.save(); g.globalAlpha = a;
        // soft dark-blue pool behind the subtitle (a drop shadow, not a box)
        const cx = W / 2, cy = y - size * 0.32, rx = tw / 2 + 140;
        const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rx); gr.addColorStop(0, 'rgba(14,20,56,0.62)'); gr.addColorStop(0.6, 'rgba(14,20,56,0.42)'); gr.addColorStop(1, 'rgba(14,20,56,0)');
        g.setTransform(1, 0, 0, 0.2, 0, cy * 0.8); g.fillStyle = gr; g.fillRect(cx - rx, cy - rx, rx * 2, rx * 2); g.setTransform(1, 0, 0, 1, 0, 0);
        const rise = (1 - M.ease.outBack(clamp(lt / 0.3))) * 14;
        tileIcon(g, x0 + ic, y - size * 0.3 + rise, ic * 0.95);
        shadowOn(g, { light: true }, 0.9);
        M.text(g, cue.text, x0 + ic * 2 + 20, y + rise, { size, family: FS, weight: 600, color: rgb(CREAM) });
        g.restore(); shadowOff(g);
      },

      cta(g, cue, c) {
        const { lt } = c, tod = CUR.tod;
        const tc = textColor(tod, 100, 450);
        const lines = String(cue.text || '').split('|').map((s) => s.trim()).filter(Boolean);
        const o = { family: FT, weight: 600, tracking: 0.14 }, size = lines.length ? Math.min(...lines.map((l) => M.fit(g, l, 1500, o, 80, 116))) : 0;
        shadowOn(g, tc);
        g.globalAlpha = clamp((lt - 0.9) / 0.3); M.text(g, (cue.kicker || '').toUpperCase(), W / 2, 146, { size: 26, family: FT, weight: 500, tracking: 0.3, align: 'center', color: rgb(tc.c) }); g.globalAlpha = 1;
        lines.forEach((l, i) => riseLetters(g, l, W / 2, 196 + size * 0.8 + i * size * 1.14, lt - 0.2 - i * 0.3, { size, ...o, align: 'center', color: rgb(tc.c), stagger: 0.03 }));
        const ly = 196 + size * 0.8 + (lines.length - 1) * size * 1.14 + size * 0.24, lw = 980 * M.ease.outExpo(clamp((lt - 0.4) / 0.8));
        shadowOff(g); if (lines.length) { g.fillStyle = rgb(tc.c, 0.7); g.fillRect(W / 2 - lw / 2, ly, lw, 2); }
        // the date: the one accent (lamp light = the call to act)
        const dc = textColor(tod, 840, 900);
        shadowOn(g, dc);
        if (cue.date) riseLetters(g, cue.date, W / 2, 900, lt - 1.2, { size: 56, family: FT, weight: 700, tracking: 0.12, align: 'center', color: dc.light ? rgb(WARM) : rgb(INK), stagger: 0.02 });
        const sub = cue.sub ? cue.sub.split(' · ') : [];
        const l1 = sub.slice(0, 2).join(' · '), l2 = sub.slice(2).join(' · ');
        g.globalAlpha = clamp((lt - 1.9) / 0.3); M.text(g, l1, W / 2, 946, { size: 30, family: FS, weight: 500, align: 'center', color: rgb(dc.c) });
        g.globalAlpha = clamp((lt - 2.1) / 0.3); M.text(g, l2, W / 2, 982, { size: 30, family: FS, weight: 500, align: 'center', color: rgb(dc.c) });
        g.globalAlpha = 1; shadowOff(g);
      },
    },
    post(g, c) {
      // pastel grade: a faint warm/cool lift; very light edge falloff standing in for tilt-shift
      const tod = CUR.tod || todAt(c.t);
      M.vignette(g, W, H, 0.16 + 0.12 * tod.night, '20,24,60');
    },
  };
})();
