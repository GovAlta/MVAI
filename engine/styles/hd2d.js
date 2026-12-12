/* STYLE: hd2d — "Lantern-Lit Diorama" (ported from Lemo-Opuscar "HD-2D", MIT, © 2026 LemoLab).
 * A pixel-textured miniature set (boxes, gable roofs, piers, cliffs) rasterised at load in an oblique
 * high 3/4 view at one texel density, lit per texel by a dim cold key and warm practical point lights
 * with ray-tested shadows, fogged by depth. Flat stepped pixel sprites cast live shadows from the
 * practicals. Per frame: lights flicker / pop on beats (additive pre-baked patches), the camera glides,
 * then tilt-shift (far + near blur), bloom, heavy ink vignette. Words live in RPG UI: chapter cards,
 * gold-rimmed dialogue boxes typed on the sung timestamps, an item window, a menu with a cursor,
 * italic serif subtitles. One accent: crimson = the team / the call.
 */
(function () {
  const W = 1920, H = 1080, TAU = Math.PI * 2;
  const LW = 560, LH = 360, PX = 4, FW = LW * PX, FH = LH * PX;
  const KX = 0.22, KZ = 0.5, Y0 = 300;
  const VX = -KX, VY = -KZ, VZ = 1;                       // view direction (into the set)
  const SER = 'Cormorant Garamond';
  const C = { ink: '#120E14', gold: '#E2C989', goldT: '#E8D5A4', paper: '#F4EFE4', crim: '#A3242B', crimHi: '#C8323A' };
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const TEAM = M.keyTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');

  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; if (fn) fn(cv.getContext('2d'), w, h); return cv; }
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bay = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  function h2(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  const hx = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const pal = (s) => s.split(' ').map(hx);
  const R = (p, v, px, py, band = 0.9) => { const n = p.length, f = M.clamp(v) * (n - 1) + (bay(px, py) - 0.5) * band; return p[Math.max(0, Math.min(n - 1, Math.round(f)))]; };
  const fl = Math.floor;
  const B = () => M.A.beats;
  function beatsFrom(t) { const b = B(); let i = 0; while (i < b.length && b[i] < t) i++; return i; }
  const proj = (x, y, z) => [x + KX * z, Y0 - KZ * z - y];

  // ---------------- palettes and materials (world-space UVs, 1 texel = 1 unit) ----------------
  const PAL = {
    wood: pal('#24160F #3E2718 #5E3B22 #80532E #A6713E'),
    woodD: pal('#1A100C #2C1C12 #44291A #5E3A22'),
    cob: pal('#1E1B21 #322D33 #4A434A #645B5E #80746F'),
    stone: pal('#1F1F27 #33333D #4B4952 #67626A #857F7E'),
    plas: pal('#4A403C #6E625A #928474 #B4A48C #D0C0A4'),
    slate: pal('#171B28 #232A40 #334060 #4A5A80'),
    tile: pal('#2A1612 #44221A #643226 #844634'),
    water: pal('#09101F #0F1B36 #18294E #26406C #3E6294'),
    iron: pal('#141218 #24202A #383240 #524A5A'),
    snow: pal('#7C8898 #9AA6B6 #B8C4D0 #D6DEE6 #EEF2F6'),
    rock: pal('#23222A #36343E #4E4A55 #686270 #847C88'),
    pine: pal('#0F1C18 #183026 #224436 #2E5A46'),
    clothA: pal('#3A2440 #5A3866 #7A5088'), clothB: pal('#C8B8A0 #E0D2BA #F0E6D2'),
    crys: pal('#1E6A50 #34A47A #6CF0B0 #C8FFE6'),
  };
  const mPlanksZ = (p) => (u, v, px, py, wx, wy, wz) => {
    const k = fl(wx / 6), lx = wx - k * 6; if (lx < 1) return R(p, 0.02, px, py);
    const zz = wz + h2(k, 7) * 40, seg = fl(zz / 34); if (zz - seg * 34 < 1) return R(p, 0.12, px, py);
    return R(p, 0.58 + 0.26 * (h2(k, seg) - 0.5) + 0.14 * (h2(k * 3 + fl(wz / 4), seg) - 0.5) - (lx > 5 ? 0.14 : 0), px, py);
  };
  const mPlanksX = (p) => (u, v, px, py) => { const k = fl(v / 5); if (v - k * 5 < 1) return R(p, 0.04, px, py); return R(p, 0.5 + 0.3 * (h2(k, fl(u / 7)) - 0.5) - (v - k * 5 < 2 ? 0 : 0.1), px, py); };
  const mCob = (p) => (u, v, px, py, wx, wy, wz) => {
    const row = fl(wz / 5), off = (row % 2) * 3, col = fl((wx + off) / 6), lx = wx + off - col * 6, lz = wz - row * 5;
    if (lx < 1 || lz < 1) return R(p, 0.05, px, py);
    return R(p, 0.42 + 0.34 * (h2(col, row) - 0.5) + (lz > 3.8 ? 0.14 : 0) - (lx > 5 ? 0.12 : 0), px, py);
  };
  const mWall = (p) => (u, v, px, py) => {
    const row = fl(v / 5), off = (row % 2) * 5, col = fl((u + off) / 10), lu = u + off - col * 10, lv = v - row * 5;
    if (lu < 1 || lv < 1) return R(p, 0.06, px, py);
    return R(p, 0.46 + 0.32 * (h2(col, row, 3) - 0.5) + (lv > 3.6 ? 0.12 : 0), px, py);
  };
  const mPlas = (p, w) => (u, v, px, py, wx, wy) => {
    if (u % 22 < 2.5 || v % 24 < 2) return R(w, 0.35, px, py);
    return R(p, 0.62 + 0.18 * (h2(fl(wx / 3), fl(wy / 3), 5) - 0.5), px, py);
  };
  const mRoof = (p) => (u, v, px, py) => {
    const row = fl(v / 3.2), col = fl((u + (row % 2) * 2.5) / 5), lv = v - row * 3.2;
    if (lv < 0.8) return R(p, 0.05, px, py);
    return R(p, 0.34 + 0.32 * (h2(col, row, 9) - 0.5) + lv * 0.07, px, py);
  };
  const mWater = (p) => (u, v, px, py, wx, wy, wz) => {
    const row = fl(wz / 3), ph = h2(row, 3) * 50, d = h2(fl((wx + ph) / 9), row, 1);
    return R(p, 0.3 + (d > 0.84 ? 0.36 : d > 0.7 ? 0.14 : 0) + 0.06 * Math.sin(wz * 0.31), px, py);
  };
  const mFlat = (p, v0 = 0.5, k = 0.25) => (u, v, px, py, wx, wy, wz) => R(p, v0 + k * (h2(fl(wx / 2) + fl(wz / 2) * 7, fl(wy / 2), 2) - 0.5), px, py);
  const mSnow = (p) => (u, v, px, py, wx, wy, wz) => R(p, 0.7 + 0.2 * (h2(fl(wx / 4), fl(wz / 3), 4) - 0.5) + 0.12 * Math.sin(wx * 0.05 + wz * 0.07), px, py, 0.6);
  const mRock = (p) => (u, v, px, py, wx, wy, wz) => { const cx = fl(wx / 9 + h2(fl(wy / 7), 1) * 2), cy = fl(wy / 7); const e = (wx / 9 + h2(cy, 1) * 2) % 1; return R(p, (e < 0.12 ? 0.1 : 0.45) + 0.3 * (h2(cx, cy, 6) - 0.5), px, py); };
  const mStripe = (a, b) => (u, v, px, py) => (fl(u / 6) % 2 ? R(a, 0.5 + v * 0.01, px, py) : R(b, 0.6 - v * 0.012, px, py));
  const mWin = (ww, wh, gl) => (u, v) => {
    if (u < 1.2 || u > ww - 1.2 || v < 1.2 || v > wh - 1.2 || Math.abs(u - ww / 2) < 0.7 || Math.abs(v - wh * 0.55) < 0.7) return [44, 28, 20];
    const c = gl || [24, 32, 48]; return [c[0], c[1], c[2], 1];
  };
  const mGlass = (gl) => () => [gl[0], gl[1], gl[2], 1];

  // ---------------- scene builder ----------------
  function Scene() { return { faces: [], cast: [], spr: [], spots: [], strings: [], fires: [] }; }
  function face(S, O, A, Bv, mat, o = {}) { S.faces.push({ O, A, B: Bv, mat, tri: !!o.tri, emit: o.emit ?? -1 }); }
  function box(S, x0, y0, z0, x1, y1, z1, m, o = {}) {
    const mt = m.top || m, mf = m.front || m, ms = m.side || mf;
    face(S, [x0, y1, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], mt, o);
    face(S, [x0, y0, z0], [x1 - x0, 0, 0], [0, y1 - y0, 0], mf, o);
    face(S, [x1, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], ms, o);
    if (o.cast !== false) S.cast.push([x0, y0, z0, x1, y1, z1]);
  }
  function house(S, x0, z0, w, d, h, rh, wall, roof, wins, y0 = 0) {
    box(S, x0, y0, z0, x0 + w, y0 + h, z0 + d, { top: roof, front: wall, side: wall });
    const ov = 3, yh = y0 + h;
    face(S, [x0 - ov, yh - 1, z0 - ov], [w + 2 * ov, 0, 0], [0, rh + 1, d / 2 + ov], roof);
    face(S, [x0 - ov, yh + rh, z0 + d / 2], [w + 2 * ov, 0, 0], [0, -rh - 1, d / 2 + ov], roof);
    face(S, [x0 + w, yh, z0], [0, 0, d], [0, rh, d / 2], wall, { tri: true });
    S.cast.push([x0 - ov, yh, z0, x0 + w + ov, yh + rh * 0.6, z0 + d]);
    for (const wn of wins || []) {
      const [u, v, ww, wh, id] = wn;
      face(S, [x0 + u, y0 + v, z0 - 0.4], [ww, 0, 0], [0, wh, 0], id === 'door' ? mPlanksX(PAL.woodD) : mWin(ww, wh), { emit: id === 'door' ? -1 : id });
    }
  }
  function tree(S, x, z, s, mat) {
    box(S, x - 2, 0, z - 2, x + 2, 8 * s, z + 2, mFlat(PAL.woodD, 0.4));
    for (let k = 0; k < 3; k++) { const w = (26 - k * 6) * s, y = (6 + k * 11) * s; face(S, [x - w / 2, y, z - 3 - k], [w, 0, 0], [w / 2, 22 * s, 0], mat, { tri: true }); }
    S.cast.push([x - 9 * s, 6 * s, z - 3, x + 9 * s, 38 * s, z + 3]);
  }

  // rasterise faces into a G-buffer
  function raster(S) {
    const N = LW * LH, G = { alb: new Float32Array(N * 3), pos: new Float32Array(N * 3), nrm: new Float32Array(N * 3), dep: new Float32Array(N).fill(1e9), em: new Int16Array(N).fill(-1) };
    for (const f of S.faces) {
      const [ox, oy, oz] = f.O, A = f.A, Bv = f.B;
      const sox = ox + KX * oz, soy = Y0 - KZ * oz - oy;
      const ax = A[0] + KX * A[2], ay = -KZ * A[2] - A[1], bx = Bv[0] + KX * Bv[2], by = -KZ * Bv[2] - Bv[1];
      const det = ax * by - ay * bx; if (Math.abs(det) < 1e-4) continue;
      let nx = A[1] * Bv[2] - A[2] * Bv[1], ny = A[2] * Bv[0] - A[0] * Bv[2], nz = A[0] * Bv[1] - A[1] * Bv[0];
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      if (nx * VX + ny * VY + nz * VZ > 0) { nx = -nx; ny = -ny; nz = -nz; }
      const la = Math.hypot(...A), lb = Math.hypot(...Bv);
      const xs = [sox, sox + ax, sox + bx, sox + ax + bx], ys = [soy, soy + ay, soy + by, soy + ay + by];
      const x0 = Math.max(0, fl(Math.min(...xs))), x1 = Math.min(LW - 1, Math.ceil(Math.max(...xs)));
      const y0 = Math.max(0, fl(Math.min(...ys))), y1 = Math.min(LH - 1, Math.ceil(Math.max(...ys)));
      for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
        const dx = px + 0.5 - sox, dy = py + 0.5 - soy;
        const a = (dx * by - dy * bx) / det, b = (ax * dy - ay * dx) / det;
        if (a < 0 || a > 1 || b < 0 || b > 1 || (f.tri && a + b > 1)) continue;
        const wx = ox + a * A[0] + b * Bv[0], wy = oy + a * A[1] + b * Bv[1], wz = oz + a * A[2] + b * Bv[2];
        const d = VX * wx + VY * wy + VZ * wz, i = py * LW + px;
        if (d >= G.dep[i]) continue;
        const c = f.mat(a * la, b * lb, px, py, wx, wy, wz); if (!c) continue;
        G.dep[i] = d; G.alb[i * 3] = c[0] / 255; G.alb[i * 3 + 1] = c[1] / 255; G.alb[i * 3 + 2] = c[2] / 255;
        G.pos[i * 3] = wx; G.pos[i * 3 + 1] = wy; G.pos[i * 3 + 2] = wz;
        G.nrm[i * 3] = nx; G.nrm[i * 3 + 1] = ny; G.nrm[i * 3 + 2] = nz;
        G.em[i] = c[3] ? f.emit : -1;
      }
    }
    return G;
  }
  function occl(ox, oy, oz, dx, dy, dz, boxes) {
    for (const bx of boxes) {
      let t0 = 0.002, t1 = 0.995, ok = true;
      for (let a = 0; a < 3 && ok; a++) {
        const o = a === 0 ? ox : a === 1 ? oy : oz, d = a === 0 ? dx : a === 1 ? dy : dz, lo = bx[a], hi = bx[a + 3];
        if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) ok = false; continue; }
        let ta = (lo - o) / d, tb = (hi - o) / d; if (ta > tb) { const s = ta; ta = tb; tb = s; }
        if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) ok = false;
      }
      if (ok) return true;
    }
    return false;
  }
  // bake one lighting variant: ambient + key base, one additive patch per practical
  function bake(S, G, P) {
    const N = LW * LH, base = mk(LW, LH), bc = base.getContext('2d'), img = bc.createImageData(LW, LH), d = img.data;
    const fog = new Float32Array(N), kd = P.key ? P.key.dir : null;
    for (let py = 0; py < LH; py++) for (let px = 0; px < LW; px++) {
      const i = py * LW + px, o = i * 4;
      if (G.dep[i] > 1e8) { const u = py / LH, c0 = P.skyTop, c1 = P.skyBot; for (let k = 0; k < 3; k++) d[o + k] = c0[k] + (c1[k] - c0[k]) * u; d[o + 3] = 255; fog[i] = 1; continue; }
      const nx = G.nrm[i * 3], ny = G.nrm[i * 3 + 1], nz = G.nrm[i * 3 + 2], wx = G.pos[i * 3], wy = G.pos[i * 3 + 1], wz = G.pos[i * 3 + 2];
      const hy = (ny + 1) / 2; let kr = 0;
      if (kd) { const ndl = nx * kd[0] + ny * kd[1] + nz * kd[2]; if (ndl > 0 && !occl(wx + nx * 0.6, wy + ny * 0.6, wz + nz * 0.6, kd[0] * 700, kd[1] * 700, kd[2] * 700, S.cast)) kr = ndl; }
      let f = P.fog.max * M.clamp((wz - P.fog.z0) / (P.fog.z1 - P.fog.z0)) + P.fog.low * M.clamp((P.fog.h - wy) / (P.fog.h + 12));
      f = Math.min(0.92, f); fog[i] = f;
      for (let k = 0; k < 3; k++) {
        const amb = P.gnd[k] + (P.amb[k] - P.gnd[k]) * hy, key = kd ? P.key.col[k] * kr : 0;
        const v = G.alb[i * 3 + k] * (amb + key) * 255;
        d[o + k] = v * (1 - f) + P.fog.col[k] * f;
      }
      d[o + 3] = 255;
    }
    bc.putImageData(img, 0, 0);
    const patches = P.lights.map((L, id) => {
      const [sx, sy] = proj(L.x, L.y, L.z), r = L.r;
      const x0 = Math.max(0, fl(sx - r * 1.1)), x1 = Math.min(LW, Math.ceil(sx + r * 1.1)), y0 = Math.max(0, fl(sy - r * 0.9)), y1 = Math.min(LH, Math.ceil(sy + r * 1.1));
      const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0), cv = mk(w, h), cx = cv.getContext('2d'), im = cx.createImageData(w, h), q = im.data;
      for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) {
        const i = py * LW + px, o = ((py - y0) * w + (px - x0)) * 4; q[o + 3] = 255;
        if (G.dep[i] > 1e8) continue;
        let add = [0, 0, 0];
        if (G.em[i] === id) add = L.e.map((v) => v * (1 - fog[i] * 0.35));
        const wx = G.pos[i * 3], wy = G.pos[i * 3 + 1], wz = G.pos[i * 3 + 2];
        const lx = L.x - wx, ly = L.y - wy, lz = L.z - wz, dist = Math.hypot(lx, ly, lz);
        if (dist < r) {
          const nx = G.nrm[i * 3], ny = G.nrm[i * 3 + 1], nz = G.nrm[i * 3 + 2];
          const ndl = Math.max(0, (nx * lx + ny * ly + nz * lz) / (dist || 1)) * 0.82 + 0.18;
          const att = Math.pow(1 - (dist / r) * (dist / r), 2);
          if (att > 0.004 && !(G.em[i] === id) && !occl(wx + nx * 0.6, wy + ny * 0.6, wz + nz * 0.6, lx - nx * 0.6, ly - ny * 0.6, lz - nz * 0.6, S.cast)) {
            const s = att * ndl * L.i * (1 - fog[i] * 0.55) * 255;
            for (let k = 0; k < 3; k++) add[k] += G.alb[i * 3 + k] * L.col[k] * s;
          }
        }
        q[o] = add[0]; q[o + 1] = add[1]; q[o + 2] = add[2];
      }
      cx.putImageData(im, 0, 0);
      return { cv, x: x0, y: y0 };
    });
    return { base, patches };
  }

  // ---------------- the sets ----------------
  const WARM = [1, 0.66, 0.32], AMBER = [1, 0.76, 0.42], PINK = [1, 0.5, 0.6], GREEN = [0.35, 1, 0.66];
  const EW = [255, 196, 110], EP = [255, 150, 168], EG = [130, 255, 190];
  // HARBOUR (poster grammar: plank pier over night water, cobbled quay, lit houses, brazier)
  const HAR = (() => {
    const S = Scene();
    face(S, [-200, -10, -160], [1000, 0, 0], [0, 0, 760], mWater(PAL.water));
    box(S, -200, -10, 150, 175, 0, 600, { top: mCob(PAL.cob), front: mWall(PAL.stone), side: mWall(PAL.stone) });
    house(S, 20, 300, 80, 50, 44, 24, mPlas(PAL.plas, PAL.woodD), mRoof(PAL.slate), [[10, 20, 12, 14, 3], [56, 20, 12, 14, 4], [34, 0, 12, 22, 'door']]);
    house(S, -110, 360, 100, 50, 54, 26, mWall(PAL.stone), mRoof(PAL.tile), [[18, 26, 12, 14, 5], [66, 26, 12, 14, 6], [44, 0, 12, 22, 'door']]);
    house(S, 108, 430, 62, 44, 40, 22, mPlas(PAL.plas, PAL.woodD), mRoof(PAL.tile), [[24, 16, 12, 14, 7]]);
    house(S, -60, 470, 90, 50, 62, 28, mWall(PAL.stone), mRoof(PAL.slate), [[16, 34, 10, 12, 8], [60, 34, 10, 12, 9]]);
    box(S, 149, 0, 249, 153, 48, 253, mFlat(PAL.iron, 0.4));
    box(S, 146, 48, 246, 156, 59, 256, { top: mFlat(PAL.iron, 0.5), front: mGlass([60, 50, 36]), side: mGlass([60, 50, 36]) }, { emit: 1, cast: false });
    box(S, 40, 0, 262, 56, 14, 276, { top: mPlanksX(PAL.wood), front: mPlanksX(PAL.wood), side: mPlanksX(PAL.woodD) });
    box(S, 60, 0, 270, 72, 10, 282, { top: mPlanksX(PAL.wood), front: mPlanksX(PAL.wood), side: mPlanksX(PAL.woodD) });
    box(S, 185, -10, 120, 470, 1, 330, { top: mPlanksZ(PAL.wood), front: mPlanksX(PAL.woodD), side: mPlanksX(PAL.woodD) });
    box(S, 195, 1, 124, 201, 9, 130, mFlat(PAL.woodD, 0.5)); box(S, 455, 1, 124, 461, 9, 130, mFlat(PAL.woodD, 0.5));
    box(S, 420, 1, 240, 426, 22, 246, mFlat(PAL.iron, 0.45));
    box(S, 413, 22, 233, 433, 28, 253, mFlat(PAL.iron, 0.55));
    box(S, 205, 1, 282, 225, 19, 302, { top: mPlanksX(PAL.wood), front: mPlanksX(PAL.wood), side: mPlanksX(PAL.woodD) });
    box(S, 228, 1, 290, 242, 13, 304, { top: mPlanksX(PAL.wood), front: mPlanksX(PAL.wood), side: mPlanksX(PAL.woodD) });
    box(S, 290, -10, 380, 400, -1, 410, { top: mPlanksZ(PAL.woodD), front: mPlanksX(PAL.wood), side: mPlanksX(PAL.woodD) });
    box(S, 343, -1, 393, 347, 50, 397, mFlat(PAL.woodD, 0.45));
    house(S, 250, 520, 60, 30, 30, 16, mWall(PAL.stone), mRoof(PAL.slate), [[22, 12, 10, 10, 10]], -2);
    house(S, 330, 515, 70, 30, 38, 18, mPlas(PAL.plas, PAL.woodD), mRoof(PAL.tile), [[14, 16, 10, 10, 11], [46, 16, 10, 10, 12]], -2);
    house(S, 420, 525, 60, 30, 28, 16, mWall(PAL.stone), mRoof(PAL.slate), [[24, 10, 10, 10, 13]], -2);
    box(S, 230, -10, 505, 520, -2, 560, { top: mCob(PAL.cob), front: mWall(PAL.stone), side: mWall(PAL.stone) });
    S.spr = [{ x: 300, z: 205, y: 1, k: 0 }, { x: 330, z: 214, y: 1, k: 1 }, { x: 272, z: 222, y: 1, k: 2 }, { x: 356, z: 226, y: 1, k: 3 }];
    S.spots = [{ x: 315, y: 14, z: 214 }, { x: 410, y: 20, z: 240 }, { x: 70, y: 30, z: 300 }, { x: 250, y: 12, z: 260 }, { x: 360, y: 20, z: 470 }];
    S.water = true;
    return S;
  })();
  const harL = (o = {}) => [
    { x: 423, y: 36, z: 243, col: WARM, i: 1.9 * (o.k || 1), r: 175, fire: 1, flame: 1.3, glow: 70, e: [0, 0, 0], refl: 1 },
    { x: 151, y: 54, z: 251, col: AMBER, i: 1.5, r: 120, e: EW, glow: 40, refl: 1, off: o.dawn },
    { x: 307, y: 13, z: 200, col: WARM, i: 1.35, r: 80, fire: 1, glow: 26, e: [0, 0, 0], lantern: 1, off: o.dawn },
    ...[[36, 27, 299], [82, 27, 299], [-86, 33, 359], [-38, 33, 359], [138, 23, 429], [-39, 40, 469], [5, 40, 469]].map((p, k) => ({ x: p[0], y: p[1], z: p[2], col: AMBER, i: 1.1, r: 80, e: EW, glow: 22, seq: o.dawn ? null : k + 1, off: o.dawn })),
    ...[[277, 15, 518], [349, 19, 513], [381, 19, 513], [449, 13, 523]].map((p, k) => ({ x: p[0], y: p[1], z: p[2], col: AMBER, i: 0.9, r: 40, e: EW, glow: 16, refl: 1, seq: o.dawn ? null : k + 8, off: o.dawn })),
  ];
  // MARKET at dusk: back row of houses, striped stalls, pink paper lantern strings
  const MKT = (() => {
    const S = Scene();
    face(S, [-200, 0, -160], [1000, 0, 0], [0, 0, 760], mCob(PAL.cob));
    const hs = [[-40, 50, 66, 30], [36, 60, 50, 24], [112, 70, 74, 32], [198, 56, 58, 26], [270, 72, 80, 30], [358, 60, 56, 26], [432, 76, 70, 32]];
    let id = 0; const wl = [];
    hs.forEach(([x, w, h, rh], k) => {
      const wins = [[w * 0.25 - 5, h * 0.45, 10, 13, 8 + id], [w * 0.7 - 5, h * 0.45, 10, 13, 9 + id]];
      wins.forEach((wn) => wl.push([x + wn[0] + 5, wn[1] + 7, 418]));
      house(S, x, 420 + (k % 2) * 16, w, 46, h, rh, k % 2 ? mPlas(PAL.plas, PAL.woodD) : mWall(PAL.stone), mRoof(k % 3 ? PAL.slate : PAL.tile), [...wins, [w * 0.47 - 6, 0, 12, 22, 'door']]);
      id += 2;
    });
    const stall = (x, z, a, b) => {
      box(S, x, 0, z, x + 44, 14, z + 18, { top: mPlanksX(PAL.wood), front: mPlanksX(PAL.wood), side: mPlanksX(PAL.woodD) });
      for (const px of [x, x + 41]) box(S, px, 14, z + 15, px + 3, 36, z + 18, mFlat(PAL.woodD, 0.4), { cast: false });
      face(S, [x - 4, 36, z - 6], [52, 0, 0], [0, 8, 28], mStripe(a, b));
      S.cast.push([x - 4, 36, z - 6, x + 48, 42, z + 22]);
    };
    stall(70, 300, PAL.clothA, PAL.clothB); stall(190, 330, PAL.slate, PAL.clothB); stall(330, 300, PAL.clothA, PAL.clothB); stall(440, 340, PAL.slate, PAL.clothB);
    const lan = [];
    for (const [z, y, n] of [[250, 56, 8], [370, 72, 7]]) for (let k = 0; k < n; k++) {
      const x = 30 + k * (480 / (n - 1)) + (z > 300 ? 20 : 0), yy = y - 6 * Math.sin(((k + 0.5) / n) * Math.PI);
      box(S, x - 3, yy - 7, z - 3, x + 3, yy, z + 3, mGlass([90, 40, 52]), { emit: lan.length, cast: false });
      lan.push([x, yy - 3.5, z - 4]);
    }
    for (const x of [22, 518]) box(S, x - 2, 0, 248, x + 2, 60, 252, mFlat(PAL.woodD, 0.4));
    S.strings = [[[20, 58, 250], [520, 58, 250], 8], [[40, 74, 370], [540, 74, 370], 8]];
    S.lan = lan; S.wl = wl;
    S.spr = [{ x: 262, z: 168, y: 0, k: 0 }, { x: 292, z: 178, y: 0, k: 1 }, { x: 236, z: 186, y: 0, k: 2 }, { x: 318, z: 192, y: 0, k: 3 }];
    S.spots = [{ x: 278, y: 14, z: 178 }, { x: 110, y: 30, z: 300 }, { x: 300, y: 50, z: 250 }, { x: 360, y: 20, z: 310 }, { x: 260, y: 40, z: 430 }];
    return S;
  })();
  const mktL = () => [
    { x: 268, y: 13, z: 163, col: WARM, i: 1.3, r: 80, fire: 1, glow: 26, e: [0, 0, 0], lantern: 1 },
    ...MKT.lan.map((p, k) => ({ x: p[0], y: p[1], z: p[2], col: PINK, i: 1.25, r: 72, e: EP, glow: 26, seq: k < 8 ? k : k - 8 + 0.5 })),
    ...MKT.wl.map((p, k) => ({ x: p[0], y: p[1], z: p[2], col: AMBER, i: 0.9, r: 50, e: EW, glow: 14, seq: k % 3 === 0 ? null : 6 + (k * 7) % 9, dim: 1 })),
  ];
  // PLAZA: central beacon tower, ring of lamp posts, a row of houses
  const PLZ = (() => {
    const S = Scene();
    face(S, [-200, 0, -160], [1000, 0, 0], [0, 0, 760], mCob(PAL.cob));
    box(S, 250, 0, 250, 310, 70, 290, { top: mWall(PAL.stone), front: mWall(PAL.stone), side: mWall(PAL.stone) });
    box(S, 242, 0, 242, 318, 8, 298, { top: mFlat(PAL.stone, 0.55), front: mWall(PAL.stone), side: mWall(PAL.stone) });
    box(S, 243, 70, 243, 317, 77, 297, { top: mFlat(PAL.iron, 0.45), front: mFlat(PAL.iron, 0.5), side: mFlat(PAL.iron, 0.4) });
    const lamps = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU + 0.39, x = 280 + Math.cos(a) * 190, z = 270 + Math.sin(a) * 120;
      box(S, x - 2, 0, z - 2, x + 2, 40, z + 2, mFlat(PAL.iron, 0.4));
      box(S, x - 4, 40, z - 4, x + 4, 49, z + 4, mGlass([60, 50, 36]), { emit: 2 + k, cast: false });
      lamps.push([x, 44.5, z - 5]);
    }
    const hs = [[-60, 80, 70], [30, 70, 58], [110, 90, 82], [210, 64, 62], [284, 88, 76], [382, 70, 60], [462, 90, 80]];
    const wl = [];
    hs.forEach(([x, w, h], k) => {
      const wins = [[w * 0.22, h * 0.5, 10, 13, 10 + k * 2], [w * 0.66, h * 0.5, 10, 13, 11 + k * 2]];
      wins.forEach((wn) => wl.push([x + wn[0] + 5, wn[1] + 7, 448]));
      house(S, x, 450 + (k % 2) * 14, w, 46, h, 30, k % 2 ? mPlas(PAL.plas, PAL.woodD) : mWall(PAL.stone), mRoof(k % 3 ? PAL.tile : PAL.slate), [...wins, [w * 0.45, 0, 12, 22, 'door']]);
    });
    S.lamps = lamps; S.wl = wl;
    S.spr = [{ x: 168, z: 196, y: 0, k: 0 }, { x: 198, z: 206, y: 0, k: 1 }, { x: 142, z: 214, y: 0, k: 2 }, { x: 222, z: 220, y: 0, k: 3 }];
    S.spots = [{ x: 280, y: 60, z: 270 }, { x: 185, y: 14, z: 206 }, { x: 420, y: 40, z: 330 }, { x: 120, y: 40, z: 300 }, { x: 300, y: 50, z: 460 }];
    return S;
  })();
  const plzL = (o = {}) => [
    { x: 280, y: 92, z: 268, col: WARM, i: 2.3 * (o.k || 1), r: 270, fire: 1, flame: 3.2, glow: 120, e: [0, 0, 0], seq: o.pre ? null : 0, pulse: 0.25 },
    { x: 174, y: 13, z: 191, col: WARM, i: 1.25, r: 80, fire: 1, glow: 26, e: [0, 0, 0], lantern: 1 },
    ...PLZ.lamps.map((p, k) => ({ x: p[0], y: p[1], z: p[2], col: AMBER, i: 1.35 * (o.lk || 1), r: 110, e: EW, glow: 34, seq: o.pre ? null : 4 + k * 2, off: o.lampsOff })),
    ...PLZ.wl.map((p, k) => ({ x: p[0], y: p[1], z: p[2], col: AMBER, i: 0.9, r: 50, e: EW, glow: 14, seq: o.pre ? null : 8 + (k * 5) % 14, off: o.lampsOff })),
  ];
  // MINE: snow ground, rock cliff with snow caps, timber mine mouth, rails, pines, green crystals
  const MIN = (() => {
    const S = Scene();
    face(S, [-200, 0, -160], [1000, 0, 0], [0, 0, 760], mSnow(PAL.snow));
    const cl = [[-200, 120, 380, 110], [-80, 90, 400, 130], [120, 170, 410, 100], [290, 130, 395, 120], [420, 260, 380, 90]];
    cl.forEach(([x, w, z, h]) => { box(S, x, 0, z, x + w, h, z + 70, { top: mSnow(PAL.snow), front: mRock(PAL.rock), side: mRock(PAL.rock) }); });
    face(S, [180, 0, 409.4], [44, 0, 0], [0, 50, 0], mFlat(PAL.iron, 0.05, 0.08));
    box(S, 174, 0, 404, 182, 56, 410, mPlanksX(PAL.wood)); box(S, 222, 0, 404, 230, 56, 410, mPlanksX(PAL.wood));
    box(S, 170, 54, 402, 234, 62, 410, mPlanksX(PAL.wood));
    for (const x of [192, 210]) box(S, x, 0, 120, x + 2, 1, 405, mFlat(PAL.iron, 0.5), { cast: false });
    for (let z = 130; z < 400; z += 12) box(S, 188, 0, z, 216, 0.6, z + 3, mFlat(PAL.woodD, 0.5), { cast: false });
    box(S, 189, 1, 300, 215, 16, 324, { top: mFlat(PAL.iron, 0.35), front: mPlanksX(PAL.woodD), side: mPlanksX(PAL.woodD) });
    [[60, 250, 1.2], [20, 300, 1.4], [110, 340, 1.1], [400, 260, 1.3], [470, 310, 1.5], [350, 340, 1.0], [-20, 220, 1.2]].forEach(([x, z, s]) => tree(S, x, z, s, mFlat(PAL.pine, 0.5, 0.4)));
    const cr = [[150, 30, 409], [262, 46, 394], [330, 70, 394], [96, 52, 399], [440, 40, 379], [300, 8, 230], [130, 8, 200]];
    cr.forEach(([x, y, z], k) => { box(S, x - 4, y - 4, z - 6, x + 4, y + 10, z - 1, mFlat(PAL.crys, 0.6, 0.6), { emit: 1 + k, cast: false }); });
    S.cr = cr;
    S.spr = [{ x: 246, z: 196, y: 0, k: 0 }, { x: 276, z: 206, y: 0, k: 1 }, { x: 222, z: 214, y: 0, k: 2 }, { x: 300, z: 220, y: 0, k: 3 }];
    S.spots = [{ x: 262, y: 14, z: 206 }, { x: 205, y: 30, z: 405 }, { x: 300, y: 30, z: 300 }, { x: 120, y: 30, z: 300 }, { x: 400, y: 50, z: 400 }];
    return S;
  })();
  const minL = () => [
    { x: 252, y: 13, z: 191, col: WARM, i: 1.0, r: 70, fire: 1, glow: 22, e: [0, 0, 0], lantern: 1 },
    ...MIN.cr.map((p, k) => ({ x: p[0], y: p[1] + 3, z: p[2] - 9, col: GREEN, i: 1.4, r: 85, e: EG, glow: 36, seq: k * 3 + 2, crys: 1 })),
  ];

  const SC = { HAR, MKT, PLZ, MIN };
  const GB = {}; for (const k in SC) GB[k] = raster(SC[k]);
  const n3 = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
  const VARS = {
    harN: { s: 'HAR', amb: [0.42, 0.52, 0.86], gnd: [0.2, 0.22, 0.36], key: { dir: n3(-0.5, 0.75, 0.6), col: [0.25, 0.32, 0.5] }, fog: { col: [42, 58, 94], z0: 250, z1: 600, max: 0.5, h: 2, low: 0.3 }, skyTop: [16, 20, 38], skyBot: [40, 56, 92], lights: harL(), step: 2, dark: 0.45, haze: '42,58,94', part: 'embers' },
    harS: { s: 'HAR', amb: [0.36, 0.46, 0.46], gnd: [0.16, 0.2, 0.2], key: { dir: n3(0.4, 0.8, 0.5), col: [0.2, 0.26, 0.26] }, fog: { col: [44, 60, 62], z0: 150, z1: 520, max: 0.6, h: 4, low: 0.35 }, skyTop: [14, 20, 22], skyBot: [44, 60, 62], lights: harL({ k: 0.8 }), step: 1, dark: 0.5, haze: '44,60,62', part: 'rain' },
    harW: { s: 'HAR', bloom: 0.45, amb: [1.0, 0.82, 0.78], gnd: [0.5, 0.42, 0.48], key: { dir: n3(0.7, 0.45, 0.35), col: [0.75, 0.5, 0.32] }, fog: { col: [214, 170, 150], z0: 200, z1: 600, max: 0.55, h: 2, low: 0.25 }, skyTop: [120, 110, 150], skyBot: [226, 176, 150], lights: [...harL({ dawn: 1, k: 0.6 }), { x: 286, y: 22, z: 200, col: [0.6, 0.9, 1], i: 1.3, r: 90, e: [0, 0, 0], glow: 40, save: 1 }], step: 2, dark: 0.12, haze: '230,190,170', part: 'dust' },
    mktD: { s: 'MKT', amb: [0.62, 0.48, 0.82], gnd: [0.3, 0.22, 0.36], key: { dir: n3(0.6, 0.35, 0.7), col: [0.55, 0.32, 0.4] }, fog: { col: [92, 62, 110], z0: 300, z1: 640, max: 0.5, h: 2, low: 0.1 }, skyTop: [44, 30, 70], skyBot: [150, 96, 128], lights: mktL(), step: 1, dark: 0.32, haze: '110,74,120', part: 'petals' },
    plzN: { s: 'PLZ', amb: [0.4, 0.44, 0.74], gnd: [0.2, 0.18, 0.3], key: { dir: n3(-0.4, 0.8, 0.6), col: [0.22, 0.26, 0.46] }, fog: { col: [40, 44, 82], z0: 320, z1: 640, max: 0.5, h: 2, low: 0.1 }, skyTop: [14, 16, 34], skyBot: [44, 48, 88], lights: plzL(), step: 1, dark: 0.42, haze: '50,52,96', part: 'embers' },
    plzF: { s: 'PLZ', amb: [0.4, 0.44, 0.74], gnd: [0.2, 0.18, 0.3], key: { dir: n3(-0.4, 0.8, 0.6), col: [0.22, 0.26, 0.46] }, fog: { col: [40, 44, 82], z0: 320, z1: 640, max: 0.5, h: 2, low: 0.1 }, skyTop: [14, 16, 34], skyBot: [44, 48, 88], lights: plzL({ pre: 1, k: 1.1 }), step: 1, dark: 0.4, haze: '50,52,96', part: 'embers' },
    plzW: { s: 'PLZ', bloom: 0.45, amb: [1.0, 0.8, 0.74], gnd: [0.48, 0.38, 0.44], key: { dir: n3(-0.75, 0.4, 0.4), col: [0.8, 0.52, 0.34] }, fog: { col: [220, 168, 146], z0: 300, z1: 640, max: 0.5, h: 2, low: 0.1 }, skyTop: [118, 104, 150], skyBot: [232, 178, 150], lights: plzL({ pre: 1, k: 0.75, lampsOff: 1 }), step: 1, dark: 0.12, haze: '236,190,166', part: 'embers' },
    minD: { s: 'MIN', bloom: 0.12, amb: [0.56, 0.62, 0.74], gnd: [0.34, 0.38, 0.46], key: { dir: n3(-0.55, 0.7, -0.45), col: [0.42, 0.4, 0.36] }, fog: { col: [150, 164, 182], z0: 300, z1: 520, max: 0.45, h: 2, low: 0.08 }, skyTop: [120, 134, 156], skyBot: [160, 172, 188], lights: minL(), step: 1, dark: 0.1, haze: '150,164,182', part: 'snow' },
  };
  for (const k in VARS) { const V = VARS[k]; V.scene = SC[V.s]; V.G = GB[V.s]; Object.assign(V, bake(V.scene, V.G, V)); }

  // ---------------- sprites (flat, stepped, selout outline) ----------------
  const SW = 14, SH = 28, INK = [18, 14, 20];
  const KIN = [
    { c: pal('#5A1016 #8A1C24 #B8323A'), hat: 'hood', lan: 1 },
    { c: pal('#1C2030 #2E3448 #444C66'), hat: 'brim' },
    { c: pal('#2C3020 #464C30 #646A44'), hat: 'hood' },
    { c: pal('#3A2618 #5A3C26 #7C5634'), hat: 'cap' },
  ];
  function figure(o, fr) {
    const grid = Array.from({ length: SH }, () => Array(SW).fill(null));
    const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < SW && y < SH) grid[y][x] = c; };
    const sh = (x, cx, hw) => (x < cx - hw * 0.35 ? 2 : x > cx + hw * 0.4 ? 0 : 1);
    const cx = 6.5, top = 3 + fr;
    for (let y = 10 + fr; y <= 24; y++) { const hw = 2.6 + (y - 10) * 0.2 - (fr && y > 22 ? 0.3 : 0); for (let x = fl(cx - hw); x <= Math.ceil(cx + hw); x++) set(x, y, o.c[sh(x, cx, hw)]); }
    for (let y = 25; y <= 26; y++) { set(4, y, [34, 24, 22]); set(5, y, [34, 24, 22]); set(8, y, [34, 24, 22]); set(9, y, [30, 22, 20]); }
    const skin = [196, 146, 112], skinD = [150, 104, 82];
    if (o.hat === 'hood') {
      for (let y = top; y <= top + 7; y++) for (let x = 3; x <= 10; x++) { const dx = (x + 0.5 - cx - 0.5) / 3.9, dy = (y + 0.5 - top - 4) / 4.3; if (dx * dx + dy * dy <= 1) set(x, y, o.c[sh(x, cx, 3.5)]); }
      for (let y = top + 3; y <= top + 5; y++) for (let x = 6; x <= 8; x++) set(x, y, y === top + 3 ? [40, 26, 30] : x === 8 ? skinD : skin);
    } else {
      for (let y = top + 2; y <= top + 7; y++) for (let x = 5; x <= 9; x++) set(x, y, x === 9 ? skinD : skin);
      set(5, top + 2, [40, 30, 26]); set(5, top + 3, [40, 30, 26]);
      if (o.hat === 'brim') { for (let x = 2; x <= 11; x++) set(x, top + 1, [26, 24, 34]); for (let y = top - 2; y <= top; y++) for (let x = 4; x <= 9; x++) set(x, y, x < 6 ? [56, 54, 70] : [32, 30, 42]); }
      else { for (let y = top; y <= top + 1; y++) for (let x = 4; x <= 10; x++) set(x, y, x < 6 ? [140, 100, 64] : [100, 70, 44]); set(11, top + 1, [100, 70, 44]); }
    }
    if (o.lan) { set(11, 14, [60, 46, 30]); set(11, 15, [60, 46, 30]); for (let y = 16; y <= 18; y++) { set(10, y, [90, 66, 30]); set(11, y, [255, 214, 130]); set(12, y, [90, 66, 30]); } set(11, 19, [60, 46, 30]); }
    // selout: transparent neighbours take the darkened neighbour colour
    const add = [];
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      if (grid[y][x]) continue;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const n = grid[y + dy] && grid[y + dy][x + dx]; if (n) { add.push([x, y, n.map((v, k) => Math.round(INK[k] + (v - INK[k]) * 0.3))]); break; } }
    }
    for (const [x, y, c] of add) grid[y][x] = c;
    const cv = mk(SW, SH), g = cv.getContext('2d'), im = g.createImageData(SW, SH);
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const c = grid[y][x]; if (!c) continue; const i = (y * SW + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
    const sil = mk(SW, SH, (x) => { x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = C.ink; x.fillRect(0, 0, SW, SH); });
    return { cv, sil };
  }
  const SPR = KIN.map((o) => [figure(o, 0), figure(o, 1)]);
  // pixel fire atlas (4 frames, stepped at 10 fps)
  const FIRE = [0, 1, 2, 3].map((f) => {
    const w = 9, h = 13, cv = mk(w, h), g = cv.getContext('2d'), im = g.createImageData(w, h);
    const cols = [[255, 250, 220], [255, 214, 110], [255, 150, 50], [210, 70, 30]];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = 1 - y / (h - 1), hw = 0.6 + 3.6 * Math.sin(Math.min(1, (1 - v) * 1.15) * Math.PI * 0.5) * (0.75 + 0.25 * h2(y, f, 2)) ;
      const sway = (h2(f, fl(y / 3), 8) - 0.5) * 2 * v;
      const dx = Math.abs(x - 4 - sway);
      if (dx > hw || (y < 3 && h2(x, y + f * 13, 4) > 0.55)) continue;
      const k = Math.min(3, fl((dx / Math.max(0.5, hw)) * 2 + v * 1.6));
      const i = (y * w + x) * 4, c = cols[k]; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return cv;
  });
  const CRYS = [0, 1].map((f) => mk(9, 13, (g) => {
    const cols = ['#E6FFFF', '#9FE8FF', '#4AA8D8', '#245C88'];
    for (let y = 0; y < 13; y++) { const hw = Math.round(4 - Math.abs(y - 6) * 0.66); for (let x = 4 - hw; x <= 4 + hw; x++) { g.fillStyle = cols[x < 4 ? (y < 6 ? 0 : 1) : y < 6 ? 2 : 3]; if (f && x === 4 && y === 3) g.fillStyle = '#FFFFFF'; g.fillRect(x, y, 1, 1); } }
  }));
  // glow halos
  const HALO = {};
  function halo(col) {
    const k = col.join(','); if (HALO[k]) return HALO[k];
    return (HALO[k] = mk(128, 128, (x) => {
      const r = x.createRadialGradient(64, 64, 0, 64, 64, 64), c = col.map((v) => Math.round(Math.min(1, v) * 255));
      r.addColorStop(0, `rgba(255,248,230,0.9)`); r.addColorStop(0.12, `rgba(${c},0.55)`); r.addColorStop(0.4, `rgba(${c},0.16)`); r.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = r; x.fillRect(0, 0, 128, 128);
    }));
  }

  // ---------------- shots (one per lyric line / cue), camera keys ----------------
  // the set changes (harbour, market, plaza, snow...) at fixed points of the film; those points were tuned on a
  // 216.8 s song, so they are placed by fraction of the running time and any length of film walks the same route
  const TSC = 216.8 / Math.max(1, TL.duration || (CUES.length ? CUES[CUES.length - 1].t1 : 216.8));
  function varFor(cue, li) {
    const t = cue.t0 * TSC;
    if (cue.type === 'cta') return 'harW';
    if (t < 21.7) return 'harN';
    if (cue.type === 'lyric' && cue.section === 'verse' && t < 49) return li >= 4 ? 'mktD' : 'harN';
    if (t < 61) return 'mktD';
    if (t < 91.6) return 'plzN';
    if (t < 128) return 'minD';
    if (t < 144.7) return 'harS';
    if (t < 175.3) return 'plzF';
    if (t < 197) return 'plzW';
    return 'harW';
  }
  const KINDS = ['wide', 'push', 'track', 'dive', 'pull', 'track', 'push', 'wide'];
  const SHOTS = [];
  let gk = 0;
  for (const cue of MAIN) {
    if (cue.type === 'lyric') {
      cue.lines.forEach((l, i) => {
        const t0 = i === 0 ? cue.t0 : l.t0 - 0.2, t1 = i < cue.lines.length - 1 ? cue.lines[i + 1].t0 - 0.2 : cue.t1;
        const ch = cue.section === 'chorus'; SHOTS.push({ t0, t1, v: varFor(cue, i), kind: ch ? (i % 2 ? 'track' : 'wide') : KINDS[gk % KINDS.length], spot: ch ? (i % 2 ? 1 : 0) : gk, cue }); gk++;
      });
    } else {
      const kind = cue.type === 'title' ? 'high' : cue.type === 'cta' ? 'save' : cue.type === 'facts' ? 'wide' : 'push';
      SHOTS.push({ t0: cue.t0, t1: cue.t1, v: varFor(cue, 0), kind, spot: cue.type === 'fact' ? 1 : 0, cue }); gk++;
    }
  }
  SHOTS.sort((a, b) => a.t0 - b.t0);
  SHOTS.forEach((s, i) => { s.seg = i > 0 && SHOTS[i - 1].v === s.v ? SHOTS[i - 1].seg : s.t0; });
  const CUTS = SHOTS.filter((s, i) => i > 0 && SHOTS[i - 1].v !== s.v).map((s) => s.t0);
  function shotAt(t) { let s = SHOTS[0]; for (const x of SHOTS) if (x.t0 <= t) s = x; return s; }
  function camKey(S, sp, z, dx, frac) {
    const [sx, sy] = proj(sp.x, sp.y, sp.z);
    let cx = sx + dx, cy = sy + (0.5 - frac) * 270 / z;
    const hw = 240 / z, hh = 135 / z;
    cx = M.clamp(cx, hw, LW - hw); cy = M.clamp(cy, hh, LH - hh);
    return { cx, cy, z };
  }
  function camAt(sh, t) {
    const S = VARS[sh.v].scene, n = S.spots.length;
    const sp = S.spots[sh.spot % n], hero = S.spots[0], u = M.ease.inOutSine(M.map(t, sh.t0, sh.t1));
    let A, Bk;
    switch (sh.kind) {
      case 'high': A = camKey(S, hero, 1.0, -14, 0.34); Bk = camKey(S, hero, 1.1, 6, 0.34); break;
      case 'save': A = camKey(S, hero, 1.5, 0, 0.2); Bk = camKey(S, hero, 1.12, 0, 0.18); break;
      case 'wide': A = camKey(S, sp, 1.0, -16, 0.36); Bk = camKey(S, sp, 1.07, 14, 0.36); break;
      case 'push': A = camKey(S, sp, 1.22, 0, 0.34); Bk = camKey(S, sp, 1.45, 0, 0.34); break;
      case 'track': A = camKey(S, sp, 1.38, sh.spot % 2 ? 40 : -40, 0.34); Bk = camKey(S, sp, 1.38, sh.spot % 2 ? -40 : 40, 0.34); break;
      case 'dive': A = camKey(S, hero, 1.65, 0, 0.36); Bk = camKey(S, hero, 1.95, 0, 0.36); break;
      default: A = camKey(S, sp, 1.8, 0, 0.34); Bk = camKey(S, sp, 1.25, 0, 0.36);
    }
    let z = M.lerp(A.z, Bk.z, u);
    const cam = { cx: M.lerp(A.cx, Bk.cx, u), cy: M.lerp(A.cy, Bk.cy, u), z };
    const sub = sh.kind === 'dive' || sh.kind === 'high' || sh.kind === 'save' ? hero : sp, [, sy] = proj(sub.x, sub.y, sub.z);
    cam.band = M.clamp((sy - cam.cy) * 4 * z + 540, 0.2 * H, 0.62 * H);
    // composition rule: the lit party stands in the upper half, in focus, above every plate
    const P = S.spr; let px = 0, py = 0; for (const q of P) { const [a, b] = proj(q.x, q.y, q.z); px += a / P.length; py = Math.max(py, b); }
    const scx = 960 + (px - cam.cx) * PX * z;
    if (scx > -200 && scx < W + 200) {
      const T = Math.min(560, uiTop(sh.cue) - 80), head = SH * PX * z + 24, Tt = 120 + head;
      let fy = 540 + (py - cam.cy) * PX * z;
      if (fy > T || fy < Tt) {
        const tgt = M.clamp(fy, Tt, Math.max(Tt, T));
        const need = (1080 - tgt) / (PX * (LH - py));
        if (need > z) { cam.z = z = Math.min(2.4, need); }
        cam.cy = M.clamp(py - (tgt - 540) / (PX * z), 135 / z, LH - 135 / z);
        cam.cx = M.clamp(cam.cx, 240 / z, LW - 240 / z);
        fy = 540 + (py - cam.cy) * PX * z;
      }
      cam.band = M.clamp(fy - 40, 0.2 * H, 0.62 * H);
    }
    return cam;
  }
  function levelOf(V, L, k, t, sh, down) {
    if (L.off && !L.fire && !L.save) return 0;
    let on = -1e9;
    if (L.seq != null) { const q = L.seq * V.step, j = beatsFrom(sh.seg) + fl(q); on = M.beat(j) + (q % 1) * (M.beat(j + 1) - M.beat(j)); }
    if (t < on) return 0;
    let v = L.off ? 0.45 : 1;
    if (on > -1e8) v *= 1 + 0.5 * Math.pow(1 - M.clamp((t - on) / 0.25), 2);
    if (L.fire) v *= 1 + 0.09 * Math.sin(t * 13.1 + k * 1.7) + 0.06 * Math.sin(t * 23.7 + k * 4.1) + 0.04 * Math.sin(t * 7.3 + k * 2.3);
    if (L.pulse) v *= 1 + L.pulse * down;
    return v;
  }

  // ---------------- per-frame world ----------------
  const Lc = mk(LW, LH), Lg = Lc.getContext('2d');
  const Fc = mk(FW, FH), Fg = Fc.getContext('2d');
  const TS = mk(480, 270), tg = TS.getContext('2d'), T2 = mk(120, 68), t2 = T2.getContext('2d');
  const B1 = mk(240, 135), b1 = B1.getContext('2d'), B2 = mk(240, 135), b2 = B2.getContext('2d'), B3 = mk(60, 34), b3 = B3.getContext('2d');
  const flash = (dt) => (dt < 0 ? 0 : dt < 0.05 ? 1 : dt < 0.1 ? M.lerp(1, 0.2, (dt - 0.05) / 0.05) : dt < 0.16 ? M.lerp(0.2, 0.85, (dt - 0.1) / 0.06) : 0.85 * Math.exp(-(dt - 0.16) / 0.28));

  function world(g, c) {
    const t = c.t, sh = shotAt(t), V = VARS[sh.v], S = V.scene;
    const lv = V.lights.map((L, k) => levelOf(V, L, k, t, sh, c.down));
    Lg.globalCompositeOperation = 'copy'; Lg.globalAlpha = 1; Lg.drawImage(V.base, 0, 0);
    Lg.globalCompositeOperation = 'lighter';
    V.patches.forEach((p, k) => { const v = lv[k]; if (v > 0.01) { Lg.globalAlpha = Math.min(1, v); Lg.drawImage(p.cv, p.x, p.y); if (v > 1.02) { Lg.globalAlpha = v - 1; Lg.drawImage(p.cv, p.x, p.y); } } });
    Lg.globalAlpha = 1; Lg.globalCompositeOperation = 'source-over';
    Fg.imageSmoothingEnabled = false; Fg.globalCompositeOperation = 'copy'; Fg.drawImage(Lc, 0, 0, FW, FH); Fg.globalCompositeOperation = 'source-over';
    // lantern strings (market)
    if (S.strings.length) {
      Fg.strokeStyle = 'rgba(20,14,22,0.85)'; Fg.lineWidth = 3;
      for (const [a, b, sag] of S.strings) { const [ax, ay] = proj(...a), [bx, by] = proj(...b); Fg.beginPath(); Fg.moveTo(ax * PX, ay * PX); Fg.quadraticCurveTo((ax + bx) * PX / 2, ((ay + by) / 2 + sag * 2) * PX, bx * PX, by * PX); Fg.stroke(); }
    }
    // sprites: live shadows from every practical, then the flat sprite, darkened by the ambient
    const fr = (i) => ((Math.max(0, c.beatIdx) >> 1) + i) % 2;
    S.spr.forEach((sp, i) => {
      const [sx, sy] = proj(sp.x, sp.y, sp.z), fx = Math.round(sx) * PX, fy = Math.round(sy) * PX;
      Fg.save(); Fg.globalAlpha = 0.5; Fg.fillStyle = C.ink; Fg.beginPath(); Fg.ellipse(fx, fy - 2, 26, 8, 0, 0, TAU); Fg.fill(); Fg.restore();
      let warm = 0;
      V.lights.forEach((L, k) => {
        const v = lv[k]; if (v <= 0.01 || (L.lantern && i === 0) || L.crys) return;
        const dx = sp.x - L.x, dz = sp.z - L.z, dxz = Math.hypot(dx, dz), d3 = Math.hypot(dx, 14 - L.y, dz);
        if (d3 > L.r * 1.3) return;
        const s = v * L.i * Math.pow(1 - Math.min(1, d3 / (L.r * 1.3)), 1.5); warm += s;
        if (s < 0.06 || dxz < 2) return;
        const len = M.clamp(28 * dxz / Math.max(6, L.y - 14), 10, 70), ux = dx / dxz, uz = dz / dxz;
        const dsx = ux + KX * uz, dsy = -KZ * uz, k2 = len / SH;
        Fg.save(); Fg.imageSmoothingEnabled = true; Fg.globalAlpha = Math.min(0.62, s * 0.7);
        Fg.setTransform(PX, 0, -PX * k2 * dsx, -PX * k2 * dsy, fx - 7 * PX + PX * k2 * dsx * SH, fy + PX * k2 * dsy * SH);
        Fg.drawImage(SPR[sp.k][0].sil, 0, 0); Fg.restore();
      });
      const f = SPR[sp.k][fr(i)];
      Fg.imageSmoothingEnabled = false;
      const ox = fx - 7 * PX, oy = fy - SH * PX;
      Fg.drawImage(f.cv, ox, oy, SW * PX, SH * PX);
      const dk = V.dark * (1 - M.clamp(warm * 0.9 + (i === 0 ? 0.4 : 0)));
      if (dk > 0.02) { Fg.globalAlpha = dk; Fg.drawImage(f.sil, ox, oy, SW * PX, SH * PX); Fg.globalAlpha = 1; }
    });
    // fire sprites (stepped 10 fps) and the save crystal
    const ff = fl(t * 10);
    V.lights.forEach((L, k) => {
      if (L.save) { const [sx, sy] = proj(L.x, L.y, L.z), bob = (Math.max(0, c.beatIdx) >> 1) % 2; Fg.imageSmoothingEnabled = false; Fg.drawImage(CRYS[bob], Math.round(sx - 4.5) * PX, Math.round(sy - 6.5 - bob) * PX, 9 * PX, 13 * PX); return; }
      if (!L.flame || lv[k] <= 0.01) return;
      const [sx, sy] = proj(L.x, L.y - 8, L.z), s = L.flame;
      Fg.imageSmoothingEnabled = false; Fg.drawImage(FIRE[(ff + k) % 4], Math.round(sx - 4.5 * s) * PX, Math.round(sy - 12 * s) * PX, Math.round(9 * s) * PX, Math.round(13 * s) * PX);
    });
    // camera: the set never moves, only the camera glides over it
    const cam = camAt(sh, t), z = cam.z;
    g.fillStyle = C.ink; g.fillRect(0, 0, W, H);
    g.save(); g.imageSmoothingEnabled = true;
    g.setTransform(z, 0, 0, z, 960 - cam.cx * PX * z, 540 - cam.cy * PX * z);
    g.drawImage(Fc, 0, 0);
    // light columns on the water, glows, particles
    g.globalCompositeOperation = 'lighter';
    V.lights.forEach((L, k) => {
      const v = lv[k]; if (v <= 0.01) return;
      const [sx, sy] = proj(L.x, L.y, L.z), X = sx * PX, Y = sy * PX;
      if (S.water && L.refl) {
        const [wx, wy] = proj(L.x, -10, L.z - 30), col = L.col.map((q) => Math.round(q * 255)).join(',');
        for (let j = 0; j < 9; j++) {
          const yy = (wy + j * 7) * PX, w = (10 + 14 * (0.5 + 0.5 * M.noise(t * 1.6 + j * 3.1 + k, 2))) * (1 - j / 12) * PX * (L.r / 120);
          g.fillStyle = `rgba(${col},${0.22 * Math.min(1, v) * (1 - j / 10)})`; g.fillRect(wx * PX - w / 2 + M.noise(t * 0.9 + j, k) * 12, yy, w, PX * 1.2);
        }
      }
      const hs = L.glow * PX * (0.82 + 0.18 * Math.min(1.5, v)) * 2;
      g.globalAlpha = Math.min(1, 0.75 * v); g.drawImage(halo(L.col), X - hs / 2, Y - hs / 2, hs, hs);
    });
    g.globalAlpha = 1;
    particles(g, V, S, t, lv);
    g.restore();
    // lightning (bridge storm) lifts sky, fill and exposure together, on every second downbeat
    if (V.part === 'rain') {
      const D = M.A.downbeats; let fv = 0;
      for (let i = 0; i < D.length; i++) if (i % 2 === 0 && D[i] >= sh.seg - 0.01 && D[i] <= t) fv = Math.max(fv, flash(t - D[i]));
      rain(g, t);
      if (fv > 0.01) { g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(170,200,230,${0.42 * fv})`; g.fillRect(0, 0, W, H); g.restore(); }
    }
    if (V.part === 'snow') snow(g, t);
    // tilt-shift: far (above the band) and near (below) blur
    tiltShift(g, cam.band);
    bloom(g, V.bloom ?? 1);
    // grade: fog haze at the far edge + a heavy warm-ink vignette
    const hz = g.createLinearGradient(0, 0, 0, H * 0.45); hz.addColorStop(0, `rgba(${V.haze},0.32)`); hz.addColorStop(1, `rgba(${V.haze},0)`);
    g.fillStyle = hz; g.fillRect(0, 0, W, H * 0.45);
    M.vignette(g, W, H, 0.78, '18,14,20');
    // set changes: fade to ink and up
    for (const tc of CUTS) {
      const a = t < tc ? M.map(t, tc - 0.25, tc) : 1 - M.map(t, tc, tc + 0.35);
      if (a > 0 && Math.abs(t - tc) < 0.4) { g.fillStyle = `rgba(18,14,20,${a})`; g.fillRect(0, 0, W, H); }
    }
  }
  function particles(g, V, S, t, lv) {
    if (V.part === 'embers') {
      V.lights.forEach((L, k) => {
        if (!L.flame || lv[k] <= 0.01) return;
        const [sx, sy] = proj(L.x, L.y, L.z), n = L.flame > 2 ? 26 : 12;
        for (let i = 0; i < n; i++) {
          const ph = M.fract(t * 0.32 + M.hash(i * 7.3 + k)), x = sx + M.noise(t * 0.7 + i * 3.7, k) * 18 * L.flame + (M.hash(i) - 0.5) * 10, y = sy - ph * 90 * Math.sqrt(L.flame);
          g.fillStyle = `rgba(255,${150 + 80 * M.hash(i * 3)},80,${0.85 * (1 - ph)})`; g.fillRect(x * PX, y * PX, PX * 0.9, PX * 0.9);
        }
      });
    }
    const dust = V.part === 'petals' ? 50 : V.part === 'dust' || V.part === 'embers' ? 34 : 0;
    for (let i = 0; i < dust; i++) {
      const x = (M.hash(i * 1.37) * LW + t * (6 + 6 * M.hash(i))) % LW, y = (M.hash(i * 2.11) * LH + M.noise(t * 0.3 + i, 3) * 20 + (V.part === 'petals' ? t * 9 : -t * 2)) % LH;
      const yy = y < 0 ? y + LH : y;
      g.fillStyle = V.part === 'petals' ? 'rgba(255,170,190,0.55)' : 'rgba(255,226,180,0.35)';
      g.fillRect(x * PX, yy * PX, PX * (0.5 + M.hash(i * 5)), PX * (0.5 + M.hash(i * 5)));
    }
  }
  function rain(g, t) {
    g.save(); g.strokeStyle = 'rgba(176,196,214,0.32)'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i < 170; i++) { const sp = 1500 + 600 * M.hash(i * 2.7), y = (M.hash(i * 1.9) * (H + 200) + t * sp) % (H + 200) - 100, x = ((M.hash(i * 3.3) * (W + 400) - t * sp * 0.25) % (W + 400) + W + 400) % (W + 400) - 200; g.moveTo(x, y); g.lineTo(x - 12, y + 46); }
    g.stroke(); g.restore();
  }
  function snow(g, t) {
    g.save(); g.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 120; i++) { const r = 2 + 3 * M.hash(i * 4.1), y = (M.hash(i * 1.3) * (H + 40) + t * (40 + 50 * M.hash(i))) % (H + 40) - 20, x = (M.hash(i * 2.9) * W + M.noise(t * 0.4 + i, 5) * 40 + W) % W; g.fillRect(x, y, r, r); }
    g.restore();
  }
  function tiltShift(g, band) {
    tg.globalCompositeOperation = 'copy'; tg.imageSmoothingEnabled = true; tg.drawImage(g.canvas, 0, 0, 480, 270);
    t2.globalCompositeOperation = 'copy'; t2.imageSmoothingEnabled = true; t2.drawImage(TS, 0, 0, 120, 68);
    tg.drawImage(T2, 0, 0, 480, 270);
    tg.globalCompositeOperation = 'destination-in';
    const b0 = (band - 130) / H, b1v = (band + 150) / H, gr = tg.createLinearGradient(0, 0, 0, 270);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(M.clamp(b0 - 0.26), 'rgba(0,0,0,0.92)'); gr.addColorStop(M.clamp(b0), 'rgba(0,0,0,0)');
    gr.addColorStop(M.clamp(b1v), 'rgba(0,0,0,0)'); gr.addColorStop(M.clamp(b1v + 0.22), 'rgba(0,0,0,0.95)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
    tg.fillStyle = gr; tg.fillRect(0, 0, 480, 270); tg.globalCompositeOperation = 'source-over';
    g.save(); g.imageSmoothingEnabled = true; g.drawImage(TS, 0, 0, W, H); g.restore();
  }
  function bloom(g, k) {
    b1.globalCompositeOperation = 'copy'; b1.drawImage(g.canvas, 0, 0, 240, 135);
    b2.globalCompositeOperation = 'copy'; b2.drawImage(B1, 0, 0); b2.globalCompositeOperation = 'multiply'; b2.drawImage(B1, 0, 0); b2.drawImage(B1, 0, 0);
    b3.globalCompositeOperation = 'copy'; b3.drawImage(B2, 0, 0, 60, 34);
    b2.globalCompositeOperation = 'copy'; b2.drawImage(B3, 0, 0, 240, 135);
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.85 * k; g.drawImage(B2, 0, 0, W, H); g.globalAlpha = 0.5 * k; g.drawImage(B3, -80, -45, W + 160, H + 90); g.restore();
  }

  // ---------------- RPG UI ----------------
  function plate(g, x, y, w, h, a = 1) {
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(16,20,38,0.95)'); gr.addColorStop(1, 'rgba(7,9,20,0.97)');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(226,201,137,0.92)'; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    g.strokeStyle = 'rgba(226,201,137,0.36)'; g.lineWidth = 1.5; g.strokeRect(x + 11, y + 11, w - 22, h - 22);
    for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { diamond(g, cx, cy, 11, C.gold); diamond(g, cx, cy, 4, '#5A4628'); }
    g.restore();
  }
  function diamond(g, x, y, r, col) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fillStyle = col; g.fill(); }
  function flameIcon(g, x, y, s) {
    const P = [[0, -5], [1, -4], [-1, -3], [1, -3], [0, -3], [-1, -2], [0, -2], [1, -2], [2, -1], [-2, -1], [-1, -1], [0, -1], [1, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1]];
    for (const [i, j] of P) { g.fillStyle = j > -1 && Math.abs(i) < 2 ? '#FFF3CF' : C.gold; g.fillRect(x + i * s - s / 2, y + j * s, s, s); }
  }
  function namePlate(g, x, y, text, a = 1, crim) {
    g.save(); g.globalAlpha = a;
    const tw = text ? M.measure(g, text.toUpperCase(), { size: 30, family: SER, weight: 700, tracking: 0.14 }) : 30, w = tw + 64, h = 54;
    g.fillStyle = crim ? C.crim : 'rgba(10,12,24,0.96)'; g.fillRect(x, y - h / 2, w, h);
    g.strokeStyle = 'rgba(226,201,137,0.92)'; g.lineWidth = 2; g.strokeRect(x + 1, y - h / 2 + 1, w - 2, h - 2);
    if (text) M.text(g, text.toUpperCase(), x + 32, y + 11, { size: 30, family: SER, weight: 700, tracking: 0.14, color: crim ? C.paper : C.goldT });
    else flameIcon(g, x + w / 2, y + 6, 4);
    g.restore(); return w;
  }
  function goldFill(g, y, size) { const gr = g.createLinearGradient(0, y - size * 0.75, 0, y + size * 0.05); gr.addColorStop(0, '#FFF3CF'); gr.addColorStop(0.55, '#E2C27C'); gr.addColorStop(1, '#A8803E'); return gr; }
  function shadowText(g, s, x, y, o) { M.text(g, s, x + o.size * 0.025, y + o.size * 0.035, { ...o, color: 'rgba(4,4,10,0.85)' }); return M.text(g, s, x, y, o); }
  function typed(str, t, t0, per) { return str.slice(0, M.clamp(Math.ceil((t - t0) / per), 0, str.length)); }
  const capActive = (t) => CAPS.some((c) => t >= c.t0 - 0.3 && t < c.t1);
  function caret(g, x, y, c) { if (Math.max(0, c.beatIdx) % 2) return; g.beginPath(); g.moveTo(x - 12, y - 8); g.lineTo(x + 12, y - 8); g.lineTo(x, y + 8); g.closePath(); g.fillStyle = C.gold; g.fill(); }

  const LAY = new Map();
  function lineLayout(g, cue, li) {
    const key = cue.t0 + ':' + li; if (LAY.has(key)) return LAY.get(key);
    const big = cue.section === 'chorus' || cue.hero;
    let lay, size;
    for (const s of big ? [140, 128, 118, 112] : [124, 116, 112]) { size = s; lay = M.layoutWords(g, cue.lines[li].words, { size: s, family: SER, weight: 600, maxW: 1400, lineH: 1.08 }); if (lay.rows <= 2) break; }
    const r = { lay, size, rows: lay.rows }; LAY.set(key, r); return r;
  }

  // plate inner height (before line pitch) for line li: as tuned, the cue's most rows at this line's size, so the box
  // holds still across lines of up to two rows; a line that wraps further grows the box for itself only, so a short
  // big line after a long wrapped one keeps a two-row box instead of covering the scene and running past the frame
  function lyricInner(g, cue, li) {
    const L = cue.lines.map((l, i) => lineLayout(g, cue, i)), maxRows = Math.max(...L.map((x) => x.rows)), cur = L[li];
    return Math.max(cur.rows * cur.size, Math.min(maxRows, 2) * cur.size);
  }
  function lyricCue(g, cue, c) {
    const { t, lt, dur } = c, li = M.lineAt(cue, t), line = cue.lines[li];
    if (!line) return;
    const Ly = lineLayout(g, cue, li), size = Ly.size;
    const inner = lyricInner(g, cue, li);
    const bh = inner * 1.08 + 110, bx = 180, bw = 1560, by0 = 868 - bh;
    const a = M.ease.outCubic(M.map(lt, 0, 0.35)) * (1 - M.ease.inCubic(M.map(lt, dur - 0.2, dur)));
    if (a <= 0) return;
    const by = by0 + (1 - a) * 14;
    plate(g, bx, by, bw, bh, a);
    namePlate(g, bx + 52, by, null, a);
    g.save(); g.globalAlpha = a;
    const top = by + 58 + size * 0.78 + (inner - Ly.rows * size) * 0.54;
    let lastX = 0, lastY = 0, done = true;
    for (const w of Ly.lay) {
      const x = bx + 84 + w.x, y = top + w.y, t0 = w.s - 0.06;
      if (t < t0) { done = false; continue; }
      const per = M.clamp((w.e - w.s) * 0.6, 0.05, 0.14) / Math.max(1, w.w.length);
      const s = typed(w.w, t, t0, per), b = bare(w.w);
      const o = { size, family: SER, weight: 600 };
      if (TEAM.test(b)) {
        const pw = M.measure(g, s, o);
        g.fillStyle = C.crim; g.fillRect(x - 14, y - size * 0.74, pw + 28, size * 0.92);
        g.strokeStyle = 'rgba(226,201,137,0.7)'; g.lineWidth = 2; g.strokeRect(x - 14, y - size * 0.74, pw + 28, size * 0.92);
        M.text(g, s, x, y, { ...o, color: C.paper });
      } else if (HERO.test(b)) { shadowText(g, s, x, y, { ...o, color: goldFill(g, y, size) }); }
      else shadowText(g, s, x, y, { ...o, color: C.paper });
      lastX = x + w.width; lastY = y;
    }
    if (done && t > line.t1 - 0.05) caret(g, bx + bw - 64, by + bh - 44, c);
    g.restore();
  }

  // title layout: one line, or two (first two words small over the rest) as tuned; a title too long for either
  // wraps into up to three even lines at a still-large size instead of running off the frame
  const TG = new Map();
  function titleGeom(g, cue) {
    if (TG.has(cue)) return TG.get(cue);
    const text = cue.text || '', words = text.split(' '), F = { family: SER, weight: 700 }, MAXW = 1640;
    const wid = (l, size, tracking) => M.measure(g, l, { ...F, size, tracking });
    let r = null;
    if (text.length <= 16) {
      const size = M.fit(g, text, 1300, { ...F, tracking: 0.16 }, 96, 160);
      if (wid(text, size, 0.16) <= MAXW) r = { mode: 'one', lines: [text], sizes: [size], cy: 740, ys: [740], ky: 580, top: 540 };
    }
    if (!r && words.length > 1) {
      const l0 = words.slice(0, 2).join(' '), l1 = words.slice(2).join(' ');
      const s1 = M.fit(g, l1, 1500, { ...F, tracking: 0.12 }, 96, 150);
      if (l1 && wid(l0, 88, 0.2) <= MAXW && wid(l1, s1, 0.12) <= MAXW) r = { mode: 'two', lines: [l0, l1], sizes: [88, s1], cy: 690, ys: [620, 750], ky: 512, top: 470 };
    }
    if (!r) {
      let size = 84, lines;
      for (size of [84, 78, 72, 66, 60]) { lines = M.wrap(g, text, MAXW, { ...F, size, tracking: 0.12 }); if (lines.length <= 3 && lines.every((l) => wid(l, size, 0.12) <= MAXW)) break; }
      const n = lines.length, gap = size * 1.18, ys = lines.map((l, i) => 750 - (n - 1 - i) * gap);
      r = { mode: 'many', lines, sizes: lines.map(() => size), cy: 690, ys, ky: ys[0] - size - 34, top: ys[0] - size - (cue.kicker ? 100 : 40) };
    }
    const so = { family: SER, weight: 600, style: 'italic' };
    r.subSize = cue.sub ? M.fit(g, cue.sub, 1640, so, 40, 56) : 56;
    r.sub = cue.sub ? (M.measure(g, cue.sub, { ...so, size: r.subSize }) > 1700 ? M.wrap(g, cue.sub, 1640, { ...so, size: r.subSize }) : [cue.sub]) : [];
    TG.set(cue, r); return r;
  }

  function titleCue(g, cue, c) {
    const { t, lt, dur } = c, L = cue.t0 === 0 ? lt + 1.4 : lt;
    const ex = 1 - M.ease.inCubic(M.map(lt, dur - 0.22, dur));
    g.save(); g.globalAlpha = ex;
    const dim = g.createLinearGradient(0, 520, 0, 1000); dim.addColorStop(0, 'rgba(18,14,20,0)'); dim.addColorStop(0.3, 'rgba(18,14,20,0.55)'); dim.addColorStop(1, 'rgba(18,14,20,0.7)');
    g.fillStyle = dim; g.fillRect(0, 520, W, 560);
    const T = titleGeom(g, cue), two = T.mode !== 'one', lines = T.lines, sizes = T.sizes, cy = T.cy;
    const band = (y, h, w) => { const bg = g.createLinearGradient(W / 2 - w / 2, 0, W / 2 + w / 2, 0); bg.addColorStop(0, 'rgba(8,8,16,0)'); bg.addColorStop(0.18, 'rgba(8,8,16,0.86)'); bg.addColorStop(0.82, 'rgba(8,8,16,0.86)'); bg.addColorStop(1, 'rgba(8,8,16,0)'); g.fillStyle = bg; g.fillRect(W / 2 - w / 2, y, w, h); g.fillStyle = 'rgba(226,201,137,0.55)'; g.fillRect(W / 2 - w * 0.36, y, w * 0.72, 1.5); g.fillRect(W / 2 - w * 0.36, y + h - 1.5, w * 0.72, 1.5); };
    if (cue.kicker) {
      const ky = T.ky, ko = { size: 38, family: SER, weight: 700, tracking: 0.2, color: '#F2E2B4', align: 'center' };
      const kw = M.measure(g, cue.kicker.toUpperCase(), ko) + 260;
      band(ky - 44, 62, kw);
      M.text(g, typed(cue.kicker.toUpperCase(), L, 0.05, 0.022), W / 2, ky, ko);
    }
    lines.forEach((l, i) => {
      const size = sizes[i], y = T.ys[i], p = M.sp(L - 0.2 - i * 0.14, 'snappy');
      g.save(); g.beginPath(); g.rect(0, y - size * 0.95, W, size * 1.15); g.clip();
      g.shadowColor = 'rgba(255,190,110,0.5)'; g.shadowBlur = 36;
      M.text(g, l, W / 2, y + (1 - p) * size, { size, family: SER, weight: 700, tracking: T.mode === 'two' && i === 0 ? 0.2 : 0.12, color: goldFill(g, y, size), align: 'center' });
      g.restore();
    });
    const oy = cy + (two ? 110 : 60), ow = 360 * M.ease.outExpo(M.map(L, 0.4, 1.1));
    if (ow > 2) { g.fillStyle = C.gold; g.fillRect(W / 2 - ow, oy, ow * 2, 2); diamond(g, W / 2, oy + 1, 10, C.gold); diamond(g, W / 2 - ow, oy + 1, 5, C.gold); diamond(g, W / 2 + ow, oy + 1, 5, C.gold); }
    if (cue.sub) {
      const p = M.sp(L - 0.7, 'ui'), so = { size: T.subSize, family: SER, weight: 600, style: 'italic', color: C.paper, align: 'center' };
      g.globalAlpha = ex * M.clamp(p * 1.4);
      const sw = Math.max(...T.sub.map((l) => M.measure(g, l, so)));
      band(oy + 28, 76 + (T.sub.length - 1) * T.subSize * 1.15, Math.min(W - 120, sw + 300));
      T.sub.forEach((l, i) => M.text(g, l, W / 2, oy + 82 + i * T.subSize * 1.15 + (1 - p) * 16, so));
    }
    g.restore();
  }

  // the "call" fact (crimson) is the deadline: a fact whose value the cta's date repeats, else the last fact if it reads as a date
  const FACTS = MAIN.filter((c) => c.type === 'fact'), CTA = MAIN.filter((c) => c.type === 'cta').pop();
  const DATEISH = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d|\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}/i;
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const CALL = new Set(FACTS.filter((f) => CTA && CTA.date && norm(f.big).length >= 3 && norm(CTA.date).includes(norm(f.big))));
  if (!CALL.size && FACTS.length && DATEISH.test(FACTS[FACTS.length - 1].big || '')) CALL.add(FACTS[FACTS.length - 1]);
  const FG = new Map();
  function factGeom(g, cue) {
    if (FG.has(cue.t0)) return FG.get(cue.t0);
    const big = cue.big || '', size = Math.min(190, M.fit(g, big, 1150, { family: SER, weight: 700, tracking: 0.08 }, 84, 190));
    const lab = !cue.label ? [] : M.wrap(g, cue.label, 1220, { size: 54, family: SER, weight: 600, style: 'italic' });
    // the rule sits 40 px under the baseline as tuned, or further when the figure has descenders (old-style 3/4/5/7/9,
    // commas) so it never cuts through them
    g.font = M.font(size, SER, 700); const desc = g.measureText(big).actualBoundingBoxDescent || 0, rg = Math.max(40, Math.ceil(desc) + 22);
    // rows: top pad + big + rule + label rows + note row + bottom pad (the note sits well inside the inner rim)
    const bh = 64 + size * 0.78 + rg + 72 + (lab.length - 1) * 64 + (cue.note ? 46 + 24 : 0) + 64;
    const ns = cue.note ? M.fit(g, cue.note.toUpperCase(), 1300, { family: SER, weight: 700, tracking: 0.14 }, 24, 32) : 32;
    const r = { big, size, lab, bh, ns, rg }; FG.set(cue.t0, r); return r;
  }
  // top edge of the main text plate of a cue (screen px), so the camera keeps the party above it
  const MG = mk(16, 16).getContext('2d');
  function uiTop(cue) {
    if (!cue) return H;
    if (cue.type === 'lyric') return 868 - (Math.max(...cue.lines.map((l, i) => lyricInner(MG, cue, i))) * 1.08 + 110);
    if (cue.type === 'fact') return 868 - factGeom(MG, cue).bh;
    if (cue.type === 'facts') return 868 - (cue.items.length * factsGeom(MG, cue).rh + 96);
    if (cue.type === 'title') return titleGeom(MG, cue).top;
    if (cue.type === 'cta') return ctaGeom(MG, cue) ? ctaGeom(MG, cue).by : H;
    return H;
  }
  function factCue(g, cue, c) {
    const { t, lt, dur } = c;
    const a = M.ease.outCubic(M.map(lt, 0.05, 0.4)) * (1 - M.ease.inCubic(M.map(lt, dur - 0.2, dur)));
    if (a <= 0) return;
    const { big, size, lab, bh, ns, rg } = factGeom(g, cue), bw = 1440, bx = (W - bw) / 2, by = 868 - bh + (1 - a) * 14;
    const call = CALL.has(cue);
    plate(g, bx, by, bw, bh, a);
    g.save(); g.globalAlpha = a;
    const y0 = by + 64 + size * 0.78;
    // the item name is typed in counted letters, one per half-beat
    const j = beatsFrom(cue.t0 + 0.3), hb = (M.beat(j + 1) - M.beat(j)) / 2, n = big.length;
    const per = Math.min(hb / 2, (dur * 0.25) / n), shown = typed(big, t, M.beat(j) - 0.04, per);
    const bwid = M.measure(g, big, { size, family: SER, weight: 700, tracking: 0.08 });
    if (call) { g.fillStyle = C.crim; g.fillRect(W / 2 - bwid / 2 - 40, y0 - size * 0.76, bwid + 80, size * 0.94); g.strokeStyle = 'rgba(226,201,137,0.8)'; g.lineWidth = 2; g.strokeRect(W / 2 - bwid / 2 - 40, y0 - size * 0.76, bwid + 80, size * 0.94); }
    g.save(); if (!call) { g.shadowColor = 'rgba(255,190,110,0.45)'; g.shadowBlur = 30; }
    M.text(g, shown, W / 2 - bwid / 2, y0, { size, family: SER, weight: 700, tracking: 0.08, color: call ? C.paper : goldFill(g, y0, size) });
    g.restore();
    const ry = y0 + rg, rw = 300 * M.ease.outExpo(M.map(lt, 0.4, 0.9));
    if (rw > 2) { g.fillStyle = C.gold; g.fillRect(W / 2 - rw, ry, rw * 2, 2); diamond(g, W / 2, ry + 1, 8, C.gold); }
    lab.forEach((l, i) => { const p = M.sp(lt - 0.5 - i * 0.1, 'ui'); g.globalAlpha = a * M.clamp(p * 1.5); M.text(g, l, W / 2, ry + 72 + i * 64 + (1 - p) * 12, { size: 54, family: SER, weight: 600, style: 'italic', color: C.paper, align: 'center' }); });
    if (cue.note) { g.globalAlpha = a * M.map(lt, 0.9, 1.2); M.text(g, cue.note.toUpperCase(), W / 2, ry + 78 + lab.length * 64, { size: ns, family: SER, weight: 700, tracking: 0.14, color: C.goldT, align: 'center' }); }
    g.restore();
    namePlate(g, bx + 56, by, cue.kicker, a, call);
  }

  // menu rows: 100 px each as tuned; many items shrink the row pitch so the window stays on screen, and a long
  // value + label pair shrinks both (never below a readable floor) so they cannot run into each other
  const FSG = new Map();
  function factsGeom(g, cue) {
    if (FSG.has(cue)) return FSG.get(cue);
    const N = Math.max(1, cue.items.length), rh = Math.min(100, Math.floor((868 - 140 - 96) / N));
    let bs = Math.min(74, rh * 0.74), ls = Math.min(50, rh * 0.5);
    const room = 1240 - 120 - 70 - 48;
    for (let k = 0; k < 8; k++) {
      const wb = Math.max(...cue.items.map((it) => M.measure(g, it.big || '', { size: bs, family: SER, weight: 700, tracking: 0.06 })));
      const wl = Math.max(...cue.items.map((it) => M.measure(g, it.label || '', { size: ls, family: SER, weight: 600, style: 'italic' })));
      if (wb + wl <= room || bs <= 46) break;
      bs = Math.max(46, bs * 0.92); ls = Math.max(34, ls * 0.92);
    }
    const r = { rh, bs, ls }; FSG.set(cue, r); return r;
  }
  function factsCue(g, cue, c) {
    const { t, lt, dur } = c, N = cue.items.length;
    const a = M.ease.outCubic(M.map(lt, 0, 0.3)) * (1 - M.ease.inCubic(M.map(lt, dur - 0.2, dur)));
    if (a <= 0) return;
    const { rh, bs, ls: lsz } = factsGeom(g, cue), bw = 1240, bh = N * rh + 96, bx = (W - bw) / 2, by = 868 - bh + (1 - a) * 14;
    plate(g, bx, by, bw, bh, a);
    g.save(); g.globalAlpha = a;
    const cur = Math.max(0, M.lastOf(cue.items, t + 0.06));
    const cyv = M.track(t, cue.items.map((it, k) => [it.t - 0.1, k]), 0.9, 6);
    const ry = (k) => by + 56 + k * rh;
    g.fillStyle = 'rgba(226,201,137,0.13)'; g.fillRect(bx + 30, ry(cyv), bw - 60, rh - 12);
    // the menu cursor: a pixel pointer that steps to each item on its time
    const px = bx + 70, py = ry(cyv) + rh / 2 - 6;
    for (let i = 0; i < 5; i++) { g.fillStyle = C.gold; g.fillRect(px - 16 + i * 5, py - 18 + i * 5, 6, 36 - i * 10); }
    cue.items.forEach((it, k) => {
      if (t < it.t - 0.06) return;
      const y = ry(k) + rh * 0.66, on = k === cur;
      const s = typed(it.big, t, it.t - 0.06, 0.025);
      M.text(g, s, bx + 120, y, { size: bs, family: SER, weight: 700, tracking: 0.06, color: on ? goldFill(g, y, bs) : 'rgba(232,213,164,0.62)' });
      const ls = typed(it.label || '', t, it.t + 0.05, 0.018);
      M.text(g, ls, bx + bw - 70, y - 4, { size: lsz, family: SER, weight: 600, style: 'italic', color: on ? C.paper : 'rgba(244,239,228,0.6)', align: 'right' });
    });
    g.restore();
    namePlate(g, bx + 56, by, cue.kicker, a);
  }

  function captionCue(g, cue, c) {
    const { lt, dur } = c;
    const a = M.ease.outCubic(M.map(lt, 0, 0.35)) * (1 - M.ease.inCubic(M.map(lt, dur - 0.22, dur)));
    if (a <= 0) return;
    const y = H - 112, size = 50, o = { size, family: SER, weight: 600, style: 'italic' };
    const tw = M.measure(g, cue.text, o);
    g.save(); g.globalAlpha = a;
    const sh = g.createLinearGradient(0, y - 64, 0, y + 30); sh.addColorStop(0, 'rgba(10,8,16,0)'); sh.addColorStop(0.5, 'rgba(10,8,16,0.84)'); sh.addColorStop(1, 'rgba(10,8,16,0)');
    g.fillStyle = sh; g.fillRect(W / 2 - tw / 2 - 180, y - 64, tw + 360, 94);
    shadowText(g, cue.text, W / 2, y + (1 - a) * 6, { ...o, color: C.paper, align: 'center' });
    g.restore();
  }

  // cta plate: [small line over] big line, ornament, optional crimson date, optional sub rows. The plate is sized
  // to what the cue carries (bottom edge fixed where it was tuned), so a missing date/sub leaves no empty space;
  // a cta with no text of its own falls back to the film's title, then the first title card.
  const CG = new Map();
  function ctaGeom(g, cue) {
    if (CG.has(cue)) return CG.get(cue);
    const firstTitle = MAIN.find((x) => x.type === 'title' && x.text);
    const text = cue.text || TL.title || (firstTitle && firstTitle.text) || '';
    let r = null;
    if (text || cue.date || cue.sub) {
      const F = { family: SER, weight: 700 }, IN = 1360;
      const lines = text.split('|').map((x) => x.trim()).filter(Boolean);
      const bigL = lines.length > 1 ? lines[1] : lines[0] || '', smallL = lines.length > 1 ? lines[0] : '';
      const s0 = smallL ? Math.min(80, M.fit(g, smallL, IN, { ...F, tracking: 0.22 }, 56, 80)) : 0;
      let s2 = bigL ? M.fit(g, bigL, 1240, { ...F, tracking: 0.1 }, 96, 150) : 0, big = bigL ? [bigL] : [];
      if (bigL && M.measure(g, bigL, { ...F, size: s2, tracking: 0.1 }) > IN) {
        for (s2 of [96, 88, 80, 72]) { big = M.wrap(g, bigL, IN, { ...F, size: s2, tracking: 0.1 }); if (big.length <= 2) break; }
      }
      const so = { size: 40, family: SER, weight: 600, style: 'italic' };
      const parts = (cue.sub || '').split(' · ').map((x) => x.trim()).filter(Boolean);
      let rows = [parts.slice(0, 2).join('  ·  '), parts.slice(2).join('  ·  ')].filter(Boolean);
      rows = rows.flatMap((x) => (M.measure(g, x, so) > 1400 ? M.wrap(g, x, 1400, so) : [x])).slice(0, 4);
      const ds = 58, dw = cue.date ? M.measure(g, cue.date, { size: ds, family: SER, weight: 700, tracking: 0.1 }) + 90 : 0;
      // offsets from the plate top, as tuned for the full cue: small 130, big 270, ornament 316, date 400, rows 506 (+52), height 600
      let y = 0; const L = [];
      if (smallL) { L.push([smallL, s0, 130, 0.22]); y = 270; } else y = big.length ? 64 + s2 * 0.82 : 40;
      if (smallL) big.forEach((l, i) => L.push([l, s2, y + (i - big.length + 1) * s2 * 1.1, 0.1]));
      else { big.forEach((l, i) => L.push([l, s2, y + i * s2 * 1.1, 0.1])); y += (big.length - 1) * s2 * 1.1; }
      if (smallL && big.length > 1) { L.forEach((x, i) => { if (i > 0) x[2] += (big.length - 1) * s2 * 1.1; }); y += (big.length - 1) * s2 * 1.1; }
      const oy = y + 46; y = oy;
      const dy = cue.date ? oy + 84 : 0; if (cue.date) y = dy + 42;
      const ry0 = cue.date ? dy + 106 : oy + 80; if (rows.length) y = ry0 + (rows.length - 1) * 52;
      const bh = Math.max(rows.length ? y + 42 : cue.date ? y + 58 : y + 64, 260), by = 960 - bh;
      r = { by, bh, L, oy, dy, dw, ds, rows, ry0 };
    }
    CG.set(cue, r); return r;
  }
  function ctaCue(g, cue, c) {
    const { t, lt } = c, G = ctaGeom(g, cue);
    if (!G) return;
    const a = M.ease.outCubic(M.map(lt, 0.1, 0.6));
    const bx = 200, bw = 1520, by = G.by, bh = G.bh;
    plate(g, bx, by, bw, bh, a);
    g.save(); g.globalAlpha = a;
    G.L.forEach(([l, size, yo, tr], i) => {
      const y = by + yo, p = M.sp(lt - 0.35 - Math.min(i, 1) * 0.14, 'snappy');
      g.save(); g.beginPath(); g.rect(0, y - size * 0.95, W, size * 1.15); g.clip(); g.shadowColor = 'rgba(255,190,110,0.5)'; g.shadowBlur = 34;
      M.text(g, l, W / 2, y + (1 - p) * size, { size, family: SER, weight: 700, tracking: tr, color: goldFill(g, y, size), align: 'center' }); g.restore();
    });
    const oy = by + G.oy, ow = 380 * M.ease.outExpo(M.map(lt, 0.6, 1.2));
    if (ow > 2) { g.fillStyle = C.gold; g.fillRect(W / 2 - ow, oy, ow * 2, 2); diamond(g, W / 2, oy + 1, 10, C.gold); }
    if (cue.date) {
      const p = M.e(lt, 1.0, 1.4, M.ease.outCubic), ds = G.ds, dw = G.dw, dy = by + G.dy;
      if (p > 0) {
        g.save(); g.globalAlpha = a * p;
        g.fillStyle = C.crim; g.fillRect(W / 2 - dw / 2, dy - 50, dw, 92); g.strokeStyle = 'rgba(226,201,137,0.92)'; g.lineWidth = 3; g.strokeRect(W / 2 - dw / 2, dy - 50, dw, 92);
        diamond(g, W / 2 - dw / 2, dy - 4, 9, C.gold); diamond(g, W / 2 + dw / 2, dy - 4, 9, C.gold);
        M.text(g, typed(cue.date, t, cue.t0 + 1.1, 0.03), W / 2 - (dw - 90) / 2, dy + 18, { size: ds, family: SER, weight: 700, tracking: 0.1, color: C.paper });
        g.restore();
      }
    }
    G.rows.forEach((r, i) => { const p = M.sp(lt - 1.8 - i * 0.12, 'ui'); g.globalAlpha = a * M.clamp(p * 1.5); M.text(g, r, W / 2, by + G.ry0 + i * 52 + (1 - p) * 10, { size: 40, family: SER, weight: 600, style: 'italic', color: C.paper, align: 'center' }); });
    g.restore();
    if (cue.kicker) namePlate(g, W / 2 - (M.measure(g, cue.kicker.toUpperCase(), { size: 30, family: SER, weight: 700, tracking: 0.14 }) + 64) / 2, by, cue.kicker, a);
  }

  window.STYLE = {
    name: 'hd2d',
    fonts: [`700 100px "${SER}"`, `600 100px "${SER}"`, `italic 600 50px "${SER}"`],
    bg(g, c) { world(g, c); },
    cues: { title: titleCue, lyric: lyricCue, fact: factCue, facts: factsCue, caption: captionCue, cta: ctaCue },
    post(g, c) {},
  };
})();
