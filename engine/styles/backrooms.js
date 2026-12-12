/* STYLE: backrooms — "Liminal Found Footage": a 1990s camcorder tape recovered from empty, endless,
 * fluorescent-lit interiors. Ported from Lemo-Opuscar (MIT, (c) 2026 LemoLab), styles/backrooms (STYLE.md).
 * Look: 4:3 pillarboxed picture; rooms are ray-cast once at load (axis-aligned partitions, a drop ceiling
 * with recessed panels on a grid, "thousands of lights, no shadows": every sample sums the nearby panels
 * emitter-cosine x Lambert / (d^2 + e), plus bounce; fog follows the local light and the far field falls to
 * fog x 0.15). The VHS pass (chroma smeared right, luma blur + ringing, lifted blacks, soft clip) is baked
 * into the cached rooms; per frame only tape-rate noise, flicker blackouts with AE lag, a head-switching band
 * and tracking tears are added. Text: camcorder title-generator (VT323, black outline, the same font as the
 * OSD), CEA-608 captions (IBM Plex Mono 600, white on solid black rows, paint-on per word), printed notices
 * on yellowed paper (Archivo Narrow condensed headers). One saturated signal: red (REC dot, the alarm lamp
 * in the open hall, the deadline). No figures, no invented text: only timeline strings are shown.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const PX = 240, PW = 1440;                          // the 4:3 picture inside the 16:9 frame
  const RW = 768, RH = 432, VW = 576;                 // ray-cast cache size and the 4:3 window of it
  const P = {
    paper: '#ECE4C6', paper2: '#F2EEDD', ink: '#1D1B17', ink2: '#3A362D', cork: '#A07A4A', trim: '#4D3D26',
    wall: '#D5BD66', carpet: '#8C763C', red: '#E3261B', redD: '#B81E16', osd: '#F4F1E6',
  };
  const TG = 'VT323', CC = 'IBM Plex Mono', NH = 'Archivo Narrow', NB = 'Archivo';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const DUR = TL.duration || (CUES.length ? CUES[CUES.length - 1].t1 : 60);
  // 608 caption rows (<= 32 characters) for a timeline caption, and the top of the highest one over [a, b]
  const capRowsOf = (text) => { const rows = []; let cur = ''; for (const w of String(text || '').split(' ')) { const s = cur ? cur + ' ' + w : w; if (s.length > 32 && cur) { rows.push(cur); cur = w; } else cur = s; } rows.push(cur); return rows; };
  const capTop = (a, b) => { let top = null; for (const c of CAPS) if (c.t0 < b && c.t1 > a) { const y = 944 - (capRowsOf(c.text).length - 1) * 44 * 1.3 - 44 * 0.95; top = top == null ? y : Math.min(top, y); } return top; };
  // split a string into n rows of roughly equal length (word boundaries)
  const balance = (str, n) => {
    const ws = String(str).split(' ').filter(Boolean), tot = ws.join(' ').length, rows = []; let cur = '';
    for (const w of ws) { const q = cur ? cur + ' ' + w : w; if (cur && rows.length < n - 1 && q.length > tot / n + 2) { rows.push(cur); cur = w; } else cur = q; }
    if (cur) rows.push(cur); return rows;
  };
  // fit text at [min, max]; if it cannot fit on one line at min, break into up to maxRows balanced rows
  function fitRows(g, str, maxW, o, min, max, maxRows = 4) {
    const fits = (rows, s) => rows.every((r) => M.measure(g, r, { ...o, size: s }) <= maxW * 1.02);
    for (let n = 1; n <= maxRows; n++) {
      const rows = n === 1 ? [String(str)] : balance(str, n);
      const s = Math.min(...rows.map((r) => M.fit(g, r, maxW, o, min, max)));
      if (fits(rows, s)) return { rows, size: s };
    }
    return { rows: M.wrap(g, str, maxW, { ...o, size: min }), size: min };
  }
  const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); fn(x, w, h); return cv; };
  const hsh = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, y, s = 0) => { // smooth 2D value noise 0..1
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hsh(ix, iy, s), b = hsh(ix + 1, iy, s), c = hsh(ix, iy + 1, s), d = hsh(ix + 1, iy + 1, s);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const hex3 = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const lin = (h) => hex3(h).map((v) => v * v);   // rough sRGB -> linear

  // =====================================================================================================
  // Ray-cast rooms (load time only)
  // =====================================================================================================
  function box(x0, z0, x1, z1) { return [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]; }
  function corridorWalls(gapsL, gapsR, len, hw, depth) {
    const segs = [];
    const side = (x, gaps, sgn) => {
      let z = -4;
      for (const [a, b] of gaps) {
        segs.push([x, z, x, a]);
        // side room behind the gap: back wall and two flanks
        segs.push([x + sgn * depth, a - 2.6, x + sgn * depth, b + 2.6]);
        segs.push([x, a, x + 0.0001, a]); // stub (keeps the jamb visible)
        segs.push([x, a - 0.0, x + sgn * 0.0, a]);
        segs.push([x + sgn * 0.0, a - 2.6, x + sgn * depth, a - 2.6]);
        segs.push([x, b + 2.6, x + sgn * depth, b + 2.6]);
        z = b;
      }
      segs.push([x, z, x, len]);
    };
    side(-hw, gapsL, -1); side(hw, gapsR, 1);
    return segs;
  }
  const SCENES = {
    corr: {
      walls: corridorWalls([[8.6, 10.4], [22, 23.8]], [[14.2, 16.0], [33, 34.8]], 70, 1.25, 4.2),
      cam: [-0.12, -1.2], yaw: 0.0, ceil: 2.62, eye: 1.55, lights: { ox: 0, oz: 0.6, sx: 2.4, sz: 2.4 },
      inside: (x, z) => (Math.abs(x) < 1.25 && z < 66) || (Math.abs(x) < 5.4 && ((z > 6 && z < 13) || (z > 11.6 && z < 18.6) || (z > 19.4 && z < 26.4) || (z > 30.4 && z < 37.4))),
      dead: 0.06, flick: 0.12, fog: '#B8A46A', fogD: 18, darkD: 15, mat: 'mustard', seed: 11, deadZone: (x, z) => z > 27 && z < 32,
    },
    junc: {
      walls: [[-1.25, -4, -1.25, 9.2], [1.25, -4, 1.25, 6.4], [1.25, 8.2, 1.25, 9.2], [-1.25, 9.2, -18, 9.2], [1.25, 9.2, 22, 9.2],
        [-6, 11.8, 22, 11.8], [1.25, 6.4, 4.8, 6.4], [1.25, 8.2, 4.8, 8.2], [4.8, 6.4, 4.8, 8.2], [-6, 11.8, -6, 16], [-6, 16, -22, 16], [-1.25, 11.8, -1.25, 16]],
      cam: [0.1, -1.0], yaw: -0.06, ceil: 2.62, eye: 1.55, lights: { ox: 0, oz: 0.6, sx: 2.4, sz: 2.4 },
      inside: (x, z) => (Math.abs(x) < 1.25 && z < 9.6) || (z > 9.2 && z < 11.8 && x > -18 && x < 22) || (x > 1.25 && x < 4.8 && z > 6.4 && z < 8.2) || (x < -1.25 && x > -6 && z > 11.8 && z < 16),
      dead: 0.04, flick: 0.1, fog: '#B8A46A', fogD: 20, darkD: 20, mat: 'mustard', seed: 23,
    },
    hall: null, hall2: null, dark: null, pool: null,
  };
  SCENES.corr2 = { ...SCENES.corr, cam: [0.55, 4.6], yaw: -0.34, seed: 17, dead: 0.08, deadZone: (x, z) => z > 20 && z < 27 };
  // open office: grid partitions with gaps and stubs, pillars
  (function () {
    const r = M.rng(77), segs = [];
    for (let gx = -4; gx <= 4; gx++) for (let gz = 1; gz <= 9; gz++) {
      const x = gx * 6 - 3, z = gz * 6;
      if (r() < 0.32 && !(Math.abs(x) < 4 && z < 20)) segs.push([x, z, x + 6 * (0.3 + r() * 0.6), z]);
      if (r() < 0.25 && !(Math.abs(x) < 3 && z < 30)) segs.push([x, z, x, z + 6 * (0.3 + r() * 0.5)]);
      if (r() < 0.4 && !(Math.abs(x + 3) < 2 && z < 14)) segs.push(...box(x + 2.7, z + 2.7, x + 3.3, z + 3.3));
    }
    segs.push(...box(1.6, 7.7, 2.2, 8.3), ...box(-3.0, 13.7, -2.4, 14.3), ...box(2.6, 19.7, 3.2, 20.3));
    const base = { walls: segs, cam: [0.2, 0], yaw: 0.1, ceil: 2.7, eye: 1.55, lights: { ox: 0.0, oz: 1.2, sx: 2.4, sz: 2.4 },
      inside: (x, z) => Math.abs(x) < 27 && z > -4 && z < 58, fog: '#B9A56C', fogD: 20, darkD: 18, mat: 'mustard', lamp: [1.9, 2.05, 7.69] };
    SCENES.hall = { ...base, dead: 0.04, flick: 0.1, seed: 31, deadZone: (x, z) => x > -9 && x < -1 && z > 22 && z < 32 };
    SCENES.hall2 = { ...base, yaw: -0.18, cam: [0.6, 1.5], dead: 0.1, flick: 0.16, seed: 31, deadZone: (x, z) => (x > -2 && x < 7 && z > 15 && z < 27) || (x < -10) };
    SCENES.dark = { ...SCENES.corr, cam: [0.1, -1.2], dead: 0.05, flick: 0.2, seed: 41, fogD: 14, darkD: 12,
      deadZone: (x, z) => (z > 8 && z < 29) || z > 33 };
    SCENES.pool = {
      walls: [[-3.2, -4, -3.2, 40], [3.2, -4, 3.2, 14], [3.2, 16.4, 3.2, 40], [3.2, 14, 7, 14], [3.2, 16.4, 7, 16.4], [7, 14, 7, 16.4], ...box(-0.3, 11.7, 0.3, 12.3), ...box(-0.3, 23.7, 0.3, 24.3)],
      cam: [1.5, -1.5], yaw: -0.07, ceil: 3.0, eye: 1.55, lights: { ox: -1.6, oz: 0.6, sx: 3.2, sz: 3.0 },
      inside: (x, z) => (Math.abs(x) < 3.2 && z < 38) || (x > 3 && x < 7 && z > 14 && z < 16.4),
      dead: 0.06, flick: 0.12, fog: '#9DB8AE', fogD: 18, darkD: 22, mat: 'pool', seed: 53, deadZone: (x, z) => z > 30,
    };
  })();

  function albedo(S, kind, u, v, x, z, dist, segH) {
    // returns linear rgb
    const far = Math.max(0, 1 - dist / 14);
    if (S.mat === 'pool') {
      if (kind === 2) { // wall tiles 15 cm, grout
        const tu = (u / 0.15) % 1, tv = (v / 0.15) % 1, gr = (tu < 0.07 || tv < 0.07) ? far : 0;
        const m = 0.9 + 0.12 * vnoise(u * 0.7, v * 0.7, segH);
        const tide = v < 0.35 ? 0.82 + 0.18 * Math.min(1, v / 0.35) : 1;
        const c = gr ? [0.79, 0.84, 0.79] : [0.35, 0.56, 0.52];
        return [c[0] * m * tide, c[1] * m * tide, c[2] * m * tide];
      }
      if (kind === 0) { // floor: tiles; a sunken water channel on the left
        if (x < -0.9 && x > -2.9) { const rp = 0.85 + 0.25 * vnoise(x * 3, z * 1.2, 4); return [0.07 * rp, 0.2 * rp, 0.23 * rp]; }
        if (Math.abs(x + 0.9) < 0.12 || Math.abs(x + 2.9) < 0.12) return [0.75, 0.78, 0.74];
        const tu = ((x + 40) / 0.3) % 1, tv = (z / 0.3) % 1, gr = (tu < 0.06 || tv < 0.06) ? 0.75 * far : 0;
        const m = 0.85 + 0.2 * vnoise(x * 2, z * 2, 9);
        return gr ? [0.62, 0.66, 0.62] : [0.44 * m, 0.5 * m, 0.46 * m];
      }
    }
    if (kind === 2) { // mustard wallpaper roll 0.53 m: 8 columns, double lines, alternating band, diamonds
      if (v < 0.11) return lin(P.trim).map((c) => c * (0.9 + 0.2 * hsh(Math.floor(u * 40))));
      const roll = ((u % 0.53) + 0.53) % 0.53, col = roll / 0.06625, k = Math.floor(col), f = col - k;
      let m = 1;
      if (k % 2) m -= 0.07 * far;
      if (f < 0.07 || (f > 0.17 && f < 0.22)) m -= 0.22 * far;
      const dz = Math.abs(((v / 0.0625 + (k % 2) * 0.5) % 1) - 0.5) * 2, dx = Math.abs(f - 0.6) * 6;
      if (dz + dx < 0.55) m -= 0.16 * far;
      if (roll < 0.004) m += 0.12 * far;
      m *= 0.92 + 0.12 * vnoise(u * 1.3, v * 1.6, segH);
      // decay: tide marks at the foot of some walls, a discoloured band under the ceiling
      const tide = hsh(Math.floor(u / 1.7), segH) < 0.35 ? 0.11 + 0.22 * vnoise(u * 2.4, 3, segH) : 0;
      let c = [0.66, 0.5, 0.15];
      if (v < 0.11 + tide) { const k2 = 0.72 + 0.18 * (v - 0.11) / Math.max(0.01, tide); c = [c[0] * k2, c[1] * k2 * 0.97, c[2] * k2 * 0.9]; }
      if (v > S.ceil - 0.2) { const k3 = 0.86; c = [c[0] * k3, c[1] * k3 * 0.95, c[2] * 0.8]; }
      return [c[0] * m, c[1] * m, c[2] * m];
    }
    if (kind === 0) { // carpet: mustard brown, mottled, damp patches
      const fine = 0.82 + 0.36 * hsh(Math.floor(x * 60), Math.floor(z * 60)) * far + 0.18 * (1 - far);
      const mot = 0.8 + 0.3 * vnoise(x * 0.9, z * 0.9, 7), damp = vnoise(x * 0.35, z * 0.35, 3) > 0.72 ? 0.78 : 1;
      const k = fine * mot * damp;
      return [0.26 * k, 0.18 * k, 0.05 * k];
    }
    return [0.7, 0.66, 0.52];
  }

  function renderScene(S) {
    const F = (RH / 2) / Math.tan(0.52), cx = S.cam[0], cz = S.cam[1];
    const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw);
    const L = S.lights, R = M.rng(S.seed);
    // light states on the grid
    const st = new Map();
    const state = (gi, gk) => {
      const key = gi * 1000 + gk; if (st.has(key)) return st.get(key);
      const lx = L.ox + gi * L.sx, lz = L.oz + gk * L.sz;
      let s = null;
      if (S.inside(lx, lz)) {
        const h = hsh(gi, gk, S.seed), h2 = hsh(gk, gi, S.seed + 1);
        const dead = h < S.dead || (S.deadZone && S.deadZone(lx, lz));
        s = { lx, lz, I: (0.9 + 0.2 * h2) * (dead ? 0 : 1), fl: !dead && h > 1 - S.flick, tint: h2 };
      }
      st.set(key, s); return s;
    };
    const Rm = 6.5, Rm2 = Rm * Rm;
    const light = (px, py, pz, nx, ny, nz, out) => {
      let dA = 0, dB = 0, bA = 0, bB = 0;
      const g0 = Math.ceil((px - Rm - L.ox) / L.sx), g1 = Math.floor((px + Rm - L.ox) / L.sx);
      const k0 = Math.ceil((pz - Rm - L.oz) / L.sz), k1 = Math.floor((pz + Rm - L.oz) / L.sz);
      for (let gi = g0; gi <= g1; gi++) for (let gk = k0; gk <= k1; gk++) {
        const s = state(gi, gk); if (!s || s.I === 0) continue;
        const dx = s.lx - px, dy = S.ceil - 0.03 - py, dz = s.lz - pz, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > Rm2) continue;
        const win = (1 - d2 / Rm2) ** 2, d = Math.sqrt(d2);
        const ec = dy / d, lam = Math.max(0, (nx * dx + ny * dy + nz * dz) / d);
        const c = s.I * ec * lam / (d2 + 0.25) * win, b = s.I / (d2 + 1) * win;
        dA += c; bA += b; if (!s.fl) { dB += c; bB += b; }
      }
      out[0] = dA; out[1] = dB; out[2] = bA; out[3] = bB;
    };
    const lo = [0, 0, 0, 0];
    light(cx, 1.2, cz + 4, 0, 1, 0, lo); const avg = Math.max(0.05, lo[2]);
    const fog = lin(S.fog);
    const A = new Float32Array(RW * RH * 3), B = new Float32Array(RW * RH * 3);
    const KD = 5.0, KB = 1.2, EXP = 1.08;
    for (let i = 0; i < RW; i++) {
      const xs = (i + 0.5 - RW / 2) / F;
      const Dx = sy + cy * xs, Dz = cy - sy * xs;
      // nearest wall
      let sw = Infinity, wu = 0, wnx = 0, wnz = 0, wid = 0;
      for (let q = 0; q < S.walls.length; q++) {
        const [ax, az, bx, bz] = S.walls[q], ex = bx - ax, ez = bz - az;
        const den = Dx * ez - Dz * ex; if (Math.abs(den) < 1e-9) continue;
        const s = ((ax - cx) * ez - (az - cz) * ex) / den, u = ((ax - cx) * Dz - (az - cz) * Dx) / den;
        if (s > 1e-4 && u >= 0 && u <= 1 && s < sw) {
          const len = Math.hypot(ex, ez); let nx = -ez / len, nz = ex / len;
          if (nx * Dx + nz * Dz > 0) { nx = -nx; nz = -nz; }
          sw = s; wu = u * len + (Math.abs(ex) > Math.abs(ez) ? ax : az); wnx = nx; wnz = nz; wid = q;
        }
      }
      for (let j = 0; j < RH; j++) {
        const ys = (RH / 2 - j - 0.5) / F;
        let s, kind;
        if (ys > 0) { s = (S.ceil - S.eye) / ys; kind = 1; } else if (ys < 0) { s = S.eye / -ys; kind = 0; } else { s = 1e9; kind = 0; }
        let px, py, pz, nx, ny, nz;
        if (sw < s) { s = sw; kind = 2; px = cx + s * Dx; py = S.eye + s * ys; pz = cz + s * Dz; nx = wnx; ny = 0; nz = wnz; }
        else { px = cx + s * Dx; pz = cz + s * Dz; py = kind ? S.ceil : 0; nx = 0; nz = 0; ny = kind ? -1 : 1; }
        const dist = s * Math.sqrt(Dx * Dx + Dz * Dz + ys * ys);
        const o = (j * RW + i) * 3;
        let cA, cB;
        if (dist > 80) { cA = cB = [fog[0] * 0.05, fog[1] * 0.05, fog[2] * 0.05]; }
        else {
          light(px, py, pz, nx, ny, nz, lo);
          let alb, emA = 0, emB = 0;
          if (kind === 1) {
            // drop ceiling: 0.6 x 1.2 tiles on the light grid, T-bars, recessed panels
            const gi = Math.round((px - L.ox) / L.sx), gk = Math.round((pz - L.oz) / L.sz), sL = state(gi, gk);
            const inPanel = sL && Math.abs(px - sL.lx) < 0.3 && Math.abs(pz - sL.lz) < 0.6;
            const far = Math.max(0, 1 - dist / 16);
            const tu = (((px - L.ox + 0.3) / 0.6) % 1 + 1) % 1, tv = (((pz - L.oz + 0.6) / 1.2) % 1 + 1) % 1;
            const bar = (tu < 0.04 || tu > 0.96 || tv < 0.02 || tv > 0.98);
            const tileH = hsh(Math.floor((px - L.ox + 0.3) / 0.6), Math.floor((pz - L.oz + 0.6) / 1.2), S.seed + 5);
            alb = bar ? [0.62, 0.6, 0.52] : (tileH < 0.05 ? [0.5, 0.42, 0.22] : [0.56, 0.53, 0.42]);
            if (!bar) { const pore = 0.9 + 0.2 * hsh(Math.floor(px * 90), Math.floor(pz * 90)) * far; alb = alb.map((v) => v * pore); }
            if (inPanel) {
              const edge = Math.abs(px - sL.lx) > 0.27 || Math.abs(pz - sL.lz) > 0.57;
              if (edge) alb = [0.3, 0.3, 0.27];
              else if (sL.I > 0) {
                const tube = 0.85 + 0.25 * Math.max(0, 1 - Math.abs(Math.abs(px - sL.lx) - 0.14) / 0.06) * far;
                emA = 2.6 * sL.I * tube; emB = sL.fl ? 0.04 : emA; alb = [0.2, 0.2, 0.18];
              } else { alb = [0.3, 0.29, 0.25]; }
            }
            if (inPanel && sL && sL.I === 0 && !(Math.abs(px - sL.lx) > 0.27)) { // dead insects in a dead diffuser
              if (hsh(Math.floor(px * 40), Math.floor(pz * 40), 3) < 0.02) alb = [0.1, 0.09, 0.07];
            }
          } else alb = albedo(S, kind, kind === 2 ? wu : 0, py, px, pz, dist, wid * 7.1 + S.seed);
          // ambient occlusion at the seams
          let ao = 1;
          if (kind === 2) ao = Math.min(1, 0.55 + py * 1.4) * Math.min(1, 0.6 + (S.ceil - py) * 1.6);
          else if (kind === 0 && sw < Infinity) { const hd = (sw - s) * Math.abs(ys) * 1.2; ao = Math.min(1, 0.6 + hd); }
          const fogK = 1 - Math.exp(-dist / S.fogD), dk = 0.15 + 0.85 * Math.exp(-dist / S.darkD);
          const tint = [1.0, 0.97, 0.86];
          cA = [0, 0, 0]; cB = [0, 0, 0];
          for (let ch = 0; ch < 3; ch++) {
            const la = alb[ch] * (lo[0] * KD + lo[2] * KB) * ao * tint[ch] + emA * tint[ch];
            const lb = alb[ch] * (lo[1] * KD + lo[3] * KB) * ao * tint[ch] + emB * tint[ch];
            const fa = fog[ch] * Math.min(1.3, lo[2] / avg) * dk, fb = fog[ch] * Math.min(1.3, lo[3] / avg) * dk;
            cA[ch] = la * (1 - fogK) + fa * fogK; cB[ch] = lb * (1 - fogK) + fb * fogK;
          }
        }
        A[o] = cA[0] * EXP; A[o + 1] = cA[1] * EXP; A[o + 2] = cA[2] * EXP;
        B[o] = cB[0] * EXP; B[o + 1] = cB[1] * EXP; B[o + 2] = cB[2] * EXP;
      }
    }
    // camera projection for the alarm lamp
    if (S.lamp) {
      const rx = S.lamp[0] - cx, rz = S.lamp[2] - cz, zc = rx * sy + rz * cy, xc = rx * cy - rz * sy;
      S.lampPx = [RW / 2 + xc / zc * F, RH / 2 - (S.lamp[1] - S.eye) / zc * F, 0.09 / zc * F];
    }
    S.vp = [RW / 2 - Math.tan(S.yaw) * F, RH / 2];
    return [vhsBake(A, S.seed), vhsBake(B, S.seed + 1)];
  }

  // VHS camcorder pass baked into the cache: tonemap + soft clip, lifted blacks, luma blur + edge ringing,
  // chroma smeared right, AGC noise in the darks
  function vhsBake(F, seed) {
    const n = RW * RH, Y = new Float32Array(n), U = new Float32Array(n), V = new Float32Array(n), r = M.rng(seed * 13 + 1);
    for (let p = 0; p < n; p++) {
      let R = F[p * 3], G = F[p * 3 + 1], B = F[p * 3 + 2];
      R = 1 - Math.exp(-R * 1.15); G = 1 - Math.exp(-G * 1.15); B = 1 - Math.exp(-B * 1.15);
      R = Math.sqrt(R); G = Math.sqrt(G); B = Math.sqrt(B);   // back to display gamma
      const y = 0.299 * R + 0.587 * G + 0.114 * B;
      Y[p] = y + (r() - 0.5) * 0.05 * (1 - y); U[p] = B - y; V[p] = R - y;
    }
    const cv = mk(RW, RH, () => {}), x = cv.getContext('2d'), img = x.createImageData(RW, RH), d = img.data;
    for (let j = 0; j < RH; j++) {
      const row = j * RW;
      for (let i = 0; i < RW; i++) {
        // luma: 3-tap blur + ringing (unsharp offset to the right)
        const a = Y[row + Math.max(0, i - 1)], b = Y[row + i], c = Y[row + Math.min(RW - 1, i + 1)];
        const bl = (a + 2 * b + c) / 4, far = Y[row + Math.max(0, i - 3)];
        const y = bl + 0.22 * (bl - far) * 0.5;
        // chroma: box blur 9 px, shifted 3 px right
        let u = 0, v = 0;
        for (let k = -7; k <= 1; k++) { const q = row + M.clamp(i + k - 0, 0, RW - 1); u += U[q]; v += V[q]; }
        u /= 9; v /= 9;
        let R = y + v, B = y + u, G = (y - 0.299 * R - 0.114 * B) / 0.587;
        // lifted blacks, soft shoulder
        const lift = (q) => 0.05 + 0.93 * Math.min(1, q < 0.9 ? q : 0.9 + (q - 0.9) * 0.5);
        const p = (row + i) * 4;
        d[p] = lift(R) * 255; d[p + 1] = lift(G) * 255; d[p + 2] = lift(B) * 255; d[p + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    return cv;
  }

  const ROOM = {};
  for (const k of Object.keys(SCENES)) {
    const S = SCENES[k]; const [a, b] = renderScene(S);
    const blur = mk(RW, RH, (x) => { const sm = mk(RW / 8, RH / 8, (y) => { y.drawImage(a, 0, 0, RW / 8, RH / 8); }); x.imageSmoothingQuality = 'high'; x.drawImage(sm, 0, 0, RW, RH); });
    ROOM[k] = { A: a, B: b, blur, S };
  }

  // ---- wall close-ups for printed matter (picture layer, baked soft) ----
  function wallpaper2D(x, w, h, seed, cork) {
    const r = M.rng(seed);
    x.fillStyle = P.wall; x.fillRect(0, 0, w, h);
    const roll = 210, cw = roll / 8;
    for (let X = -roll; X < w + roll; X += cw) {
      const k = Math.round(X / cw);
      if (k % 2) { x.fillStyle = 'rgba(150,120,40,.12)'; x.fillRect(X, 0, cw, h); }
      x.fillStyle = 'rgba(140,112,40,.62)'; x.fillRect(X + 1, 0, 2, h); x.fillRect(X + 5, 0, 1.4, h);
      for (let j = 0; j < h / 14; j++) {
        const cx = X + cw * 0.6, cy = j * 14 + 7 + (k % 2) * 7;
        x.beginPath(); x.moveTo(cx, cy - 3.2); x.lineTo(cx + 2.4, cy); x.lineTo(cx, cy + 3.2); x.lineTo(cx - 2.4, cy); x.closePath();
        if ((j + k) % 2) { x.fillStyle = 'rgba(150,122,48,.5)'; x.fill(); } else { x.strokeStyle = 'rgba(150,122,48,.55)'; x.lineWidth = 0.9; x.stroke(); }
      }
    }
    for (let X = 0; X < w; X += roll) { x.fillStyle = 'rgba(255,245,200,.3)'; x.fillRect(X + 37, 0, 1.2, h); }
    for (let i = 0; i < 9000; i++) { x.fillStyle = ['#8a7433', '#f3e6ad', '#6b5a26'][i % 3]; x.globalAlpha = 0.05 + r() * 0.07; x.fillRect(r() * w, r() * h, 1 + r(), 1 + r()); }
    x.globalAlpha = 1;
    // a peeling seam, a stain
    x.fillStyle = 'rgba(110,80,20,.10)'; x.beginPath(); x.ellipse(w * 0.83, h * 0.86, 90, 50, 0.3, 0, TAU); x.fill();
    // fluorescent light from above: brighter top, falling off, warm
    const gr = x.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,250,225,.32)'); gr.addColorStop(0.45, 'rgba(255,250,225,0)'); gr.addColorStop(1, 'rgba(40,28,6,.42)');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const sg = x.createRadialGradient(w * 0.5, -h * 0.25, 40, w * 0.5, -h * 0.1, w * 0.9);
    sg.addColorStop(0, 'rgba(255,252,235,.22)'); sg.addColorStop(1, 'rgba(255,252,235,0)'); x.fillStyle = sg; x.fillRect(0, 0, w, h);
    if (cork) { // cork board: dark wood trim, cork grain, lit from above
      const [bx, by, bw, bh] = cork;
      x.fillStyle = 'rgba(30,20,5,.35)'; x.fillRect(bx + 4, by + 7, bw, bh);
      x.fillStyle = P.trim; x.fillRect(bx, by, bw, bh);
      x.fillStyle = 'rgba(255,230,170,.18)'; x.fillRect(bx, by, bw, 2); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(bx, by + bh - 2, bw, 2);
      const ix = bx + 11, iy = by + 11, iw = bw - 22, ih = bh - 22;
      x.fillStyle = P.cork; x.fillRect(ix, iy, iw, ih);
      for (let i = 0; i < 26000; i++) { x.fillStyle = ['#6e4f2a', '#c49a62', '#8a6436', '#d8b07a'][i % 4]; x.globalAlpha = 0.25 + r() * 0.4; x.fillRect(ix + r() * iw, iy + r() * ih, 1 + r() * 1.4, 1 + r() * 1.4); }
      x.globalAlpha = 1;
      const cg = x.createLinearGradient(0, iy, 0, iy + ih); cg.addColorStop(0, 'rgba(0,0,0,.28)'); cg.addColorStop(0.08, 'rgba(0,0,0,0)'); cg.addColorStop(1, 'rgba(0,0,0,.2)');
      x.fillStyle = cg; x.fillRect(ix, iy, iw, ih);
    }
  }
  function soften(src, k = 0.5) { // bake VHS softness + right chroma smear into a 2D layer
    const w = src.width, h = src.height;
    const sm = mk(Math.round(w * k), Math.round(h * k), (x) => { x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, x.canvas.width, x.canvas.height); });
    return mk(w, h, (x) => {
      x.imageSmoothingQuality = 'high'; x.drawImage(sm, 0, 0, w, h);
      x.globalAlpha = 0.22; x.globalCompositeOperation = 'lighten'; x.drawImage(sm, 3, 0, w, h);
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    });
  }
  const WALL = soften(mk(720, 540, (x, w, h) => wallpaper2D(x, w, h, 5, [86, 30, 548, 486])), 0.75);
  const WALL2 = soften(mk(720, 540, (x, w, h) => wallpaper2D(x, w, h, 9, null)), 0.75);
  const WALL3 = soften(mk(720, 540, (x, w, h) => wallpaper2D(x, w, h, 13, [30, 44, 660, 452])), 0.75);

  // tape noise at tape rate (30 fps): streaky luma specks + dropouts
  const NOISE = [];
  for (let k = 0; k < 10; k++) NOISE.push(mk(240, 540, (x, w, h) => {
    const img = x.createImageData(w, h), d = img.data, r = M.rng(900 + k);
    for (let p = 0; p < w * h; p++) { const v = r(); d[p * 4] = d[p * 4 + 1] = d[p * 4 + 2] = v > 0.5 ? 255 : 0; d[p * 4 + 3] = Math.abs(v - 0.5) * 70; }
    x.putImageData(img, 0, 0);
    for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(r() * w, r() * h, 6 + r() * 30, 1); }
  }));
  // vignette + darkened rounded corners of the picture
  const VIG = mk(PW, H, (x, w, h) => {
    const r = x.createRadialGradient(w / 2, h / 2, h * 0.38, w / 2, h / 2, w * 0.68);
    r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(0.7, 'rgba(10,6,0,.22)'); r.addColorStop(1, 'rgba(0,0,0,.7)');
    x.fillStyle = r; x.fillRect(0, 0, w, h);
    x.fillStyle = '#000'; x.beginPath(); x.rect(0, 0, w, h); x.roundRect(6, 6, w - 12, h - 12, 46); x.fill('evenodd');
  });

  // =====================================================================================================
  // Camera plan (what the tape shows at time t)
  // =====================================================================================================
  const SEC_SCENES = { verse: ['corr', 'junc', 'corr2', 'hall', 'dark', 'corr'], pre: ['dark', 'corr'], chorus: ['hall', 'hall'], call: ['dark'], bridge: ['pool', 'pool', 'junc'], outro: ['hall2', 'dark'] };
  const MOVES = ['walk', 'panL', 'hold', 'panR', 'push', 'walk'];
  // cut list: every main cue start, plus a tape break every two lyric lines (scene change)
  const CUTS = [];
  const SEG = new Map(); // lyric cue -> segment boundaries
  for (const c of MAIN) {
    CUTS.push(c.t0);
    if (c.type === 'lyric') {
      const b = [c.t0];
      c.lines.forEach((l, k) => { if (k > 0 && k % 2 === 0) { const tt = l.t0 - 0.25; b.push(tt); CUTS.push(tt); } });
      SEG.set(c, b);
    }
  }
  CUTS.sort((a, b) => a - b);
  const sec2 = (cue) => (cue.section === 'chorus' && cue.t0 > DUR * 0.645) ? 'chorus2' : cue.section;   // the later chorus(es)
  function plan(cue, t) {
    if (!cue) return { room: 'corr', mv: 'hold', lt: t, zoom: 1.08, pan: 0, fear: 0.3 };
    const lt = t - cue.t0;
    switch (cue.type) {
      case 'title': {
        if (cue.t0 < 0.05) return { wall: WALL3, lt, fear: 0.15 };
        const k = MAIN.filter((c) => c.type === 'title' && c.t0 >= 0.05).indexOf(cue);
        return { room: ['corr', 'junc', 'hall2'][Math.max(0, k) % 3], mv: 'walk', lt, a: 0, fear: 0.4 };
      }
      case 'fact': { const k = MAIN.filter((c) => c.type === 'fact').indexOf(cue); return { wall: [WALL, WALL2, WALL, WALL2, WALL, WALL2][k % 6], lt, fear: 0 }; }
      case 'facts': return { wall: WALL2, lt, fear: 0 };
      case 'cta': return { room: 'corr', mv: 'set', lt, fear: 0 };
      case 'lyric': {
        const b = SEG.get(cue), si = Math.max(0, M.lastOf(b, t)), segT = b[si];
        let list = SEC_SCENES[cue.section] || SEC_SCENES.verse;
        if (sec2(cue) === 'chorus2') list = ['hall2', 'hall'];
        const room = list[(si + Math.round(cue.t0)) % list.length];
        const k = M.lineAt(cue, t);
        const mv = cue.section === 'call' ? 'hunt' : cue.section === 'chorus' ? 'chorus' : MOVES[(si * 2 + Math.round(cue.t0)) % MOVES.length];
        const fear = { verse: 0.35, pre: 0.6, chorus: 0.9, call: 0.2, bridge: 0.45, outro: 0.8 }[cue.section] ?? 0.4;
        return { room, mv, lt: t - segT, segDur: (b[si + 1] ?? cue.t1) - segT, line: k, fear };
      }
    }
    return { room: 'corr', mv: 'walk', lt, fear: 0.4 };
  }
  function camera(pl, t) {
    const lt = pl.lt, mv = pl.mv;
    let zoom = 1.07, pan = 0, tilt = 0;
    const ease = M.ease.inOutSine, L = pl.segDur || 5;
    if (mv === 'walk') zoom = 1.07 + 0.16 * Math.min(1, lt / Math.max(4, L));
    else if (mv === 'panL') { pan = 70 - 140 * ease(M.clamp(lt / Math.max(3, L))); zoom = 1.1; }
    else if (mv === 'panR') { pan = -70 + 140 * ease(M.clamp(lt / Math.max(3, L))); zoom = 1.1; }
    else if (mv === 'push') zoom = 1.08 + 0.3 * ease(M.clamp(lt / Math.max(4, L)));
    else if (mv === 'hold') { zoom = 1.12; pan = -20; }
    else if (mv === 'set') { zoom = 1.12; tilt = 6; }
    else if (mv === 'hunt') { zoom = 1.1 + 0.9 * M.ease.inOutCubic(M.clamp(lt / 2.8)); }
    else if (mv === 'chorus') {
      // zoom servo steps one notch per downbeat (a held, eased move), walking on top
      const db = M.A.downbeats, i = M.lastOf(db, t), start = M.lastOf(db, t - lt);
      const n = Math.max(0, i - start), ph = i >= 0 ? M.ease.inOutCubic(M.clamp((t - db[i]) / 0.35)) : 1;
      zoom = 1.08 + ((n % 4) - 1 + ph) * 0.045 * (n > 0 ? 1 : 0); if (zoom < 1.08) zoom = 1.08;
      pan = ((Math.floor(n / 4) % 3) - 1) * 50;
    }
    // handheld: walking gait (bob, sway, roll) + breathing + tremor scaled by fear; frozen when set down
    const f = pl.fear ?? 0.4, walk = (mv === 'walk' || mv === 'chorus' || mv === 'push') ? 1 : 0.25;
    const step = t * 1.9 * TAU;
    const hx = (Math.sin(step / 2) * 1.6 * walk + M.noise(t * 1.3, 3) * 1.5 + M.noise(t * 7, 5) * 0.5 * f) * (0.4 + f);
    const hy = (Math.abs(Math.sin(step / 2)) * 2.2 * walk + Math.sin(t * 0.27 * TAU) * 0.9 + M.noise(t * 6.2, 9) * 0.5 * f) * (0.4 + f);
    const roll = (M.noise(t * 0.7, 11) * 0.006 + Math.sin(step / 2) * 0.002 * walk) * (0.4 + f);
    const still = mv === 'set' ? 0 : 1;
    return { zoom, pan: pan + hx * still, tilt: tilt + hy * still, roll: roll * still };
  }
  // light flicker: short blackouts (~0.1 s) on chosen downbeats, AE catches up (~0.45 s) with gain pump
  function flicker(t, cue) {
    const sec = cue && cue.type === 'lyric' ? cue.section : null;
    const p = { pre: 0.5, chorus: 0.35, outro: 0.45, call: 0.25, bridge: 0.2, verse: 0.08 }[sec] || 0;
    let black = 0, gain = 0, bad = 0;
    const db = M.A.downbeats, i = M.lastOf(db, t);
    if (i >= 0 && p > 0 && hsh(i, 3) < p) {
      const a = t - db[i];
      if (a < 0.1) black = 0.86; else if (a < 0.55) { const e = (a - 0.1) / 0.45; gain = Math.sin(e * Math.PI) * 0.22; black = 0.35 * (1 - e) * (1 - e); }
    }
    const bi = M.lastOf(M.A.beats, t);
    if (bi >= 0 && p > 0 && hsh(bi, 7) < p * 0.8) { const a = t - M.A.beats[bi]; if (a < 0.24) bad = hsh(Math.floor(t * 30), bi) < 0.6 ? 1 : 0.2; }
    return { black, gain, bad };
  }

  // tracking tear across the picture (self-copy of the canvas in displaced bands + noise lines)
  function tear(g, a, t) {
    const k = 1 - a / 0.3, seedF = Math.floor(t * 30);
    const r = M.rng(seedF * 7 + 3);
    g.save(); g.beginPath(); g.rect(PX, 0, PW, H); g.clip();
    const nb = 3;
    for (let i = 0; i < nb; i++) {
      const y = ((r() * 0.6 + i / nb) * H + a * 2400) % H, h = 20 + r() * 90 * k;
      const off = (r() - 0.3) * 160 * k;
      g.drawImage(g.canvas, PX, y, PW, h, PX + off, y, PW, h);
      g.globalAlpha = 0.5 * k; g.drawImage(NOISE[(seedF + i) % NOISE.length], 0, 0, 240, 40, PX, y + h * 0.4, PW, Math.max(4, h * 0.25)); g.globalAlpha = 1;
      g.fillStyle = `rgba(255,255,255,${0.35 * k})`; g.fillRect(PX, y + h - 3, PW, 2);
    }
    g.restore();
  }

  function drawRoom(g, name, cam, fl, t, pl) {
    const R = ROOM[name], S = R.S;
    const sc = (PW / VW) * cam.zoom;
    let cx = RW / 2 + (S.vp[0] - RW / 2) * 0.6 + cam.pan, cy = RH / 2 + cam.tilt;
    const hw = 960 / sc / 1.0, hh = 540 / sc;
    cx = M.clamp(cx, hw * 0.75 + 8 + 2, RW - hw * 0.75 - 10);
    cy = M.clamp(cy, hh + 6, RH - hh - 6);
    g.save(); g.beginPath(); g.rect(PX, 0, PW, H); g.clip();
    g.translate(960, 540); g.rotate(cam.roll); g.scale(sc, sc); g.translate(-cx, -cy);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium';
    g.drawImage(R.A, 0, 0);
    if (fl.bad > 0) { g.globalAlpha = fl.bad; g.drawImage(R.B, 0, 0); g.globalAlpha = 1; }
    if (pl.blur > 0) { g.globalAlpha = pl.blur; g.drawImage(R.blur, 0, 0); g.globalAlpha = 1; }
    if (S.lampPx) { // the alarm lamp: the one saturated thing, the only thing that blooms (on beats)
      const [lx, ly, ls] = S.lampPx, on = (M.lastOf(M.A.beats, t) % 2 === 0 ? 1 : 0.25) * (0.6 + 0.4 * M.pulse(t, M.A.beats, 6));
      g.fillStyle = '#3a0c08'; g.fillRect(lx - ls * 0.8, ly - ls * 0.2, ls * 1.6, ls * 1.3);
      g.fillStyle = on > 0.5 ? '#ff6a4a' : P.redD; g.beginPath(); g.arc(lx, ly, ls * 0.62, 0, TAU); g.fill();
      g.globalCompositeOperation = 'lighter';
      const bg2 = g.createRadialGradient(lx, ly, 0, lx, ly, ls * 7);
      bg2.addColorStop(0, `rgba(255,60,30,${0.75 * on})`); bg2.addColorStop(0.25, `rgba(230,30,15,${0.28 * on})`); bg2.addColorStop(1, 'rgba(200,20,10,0)');
      g.fillStyle = bg2; g.beginPath(); g.arc(lx, ly, ls * 7, 0, TAU); g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
  }

  // =====================================================================================================
  // Printed matter (notices), cached per cue: laser print on yellowed paper
  // =====================================================================================================
  const NCACHE = new Map();
  function paperBase(x, w, h, seed) {
    const r = M.rng(seed);
    x.fillStyle = P.paper; x.fillRect(0, 0, w, h);
    const eg = x.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.8);
    eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(150,120,50,.26)'); x.fillStyle = eg; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { x.fillStyle = i % 2 ? '#8c7c55' : '#fff9e6'; x.globalAlpha = 0.03 + r() * 0.05; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    x.globalAlpha = 1;
    for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(30,30,30,${r() * 0.22})`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 1.5); }
    x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(0, h * 0.52, w, 2); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(0, h * 0.52 + 2, w, 2);
    const lg = x.createLinearGradient(0, 0, 0, h); lg.addColorStop(0, 'rgba(255,252,235,.12)'); lg.addColorStop(1, 'rgba(60,40,10,.12)'); x.fillStyle = lg; x.fillRect(0, 0, w, h);
  }
  function wrapW(g, str, maxW, o) { return M.wrap ? M.wrap(g, str, maxW, o) : [str]; }
  function noticeFact(g, cue) {
    if (NCACHE.has(cue)) return NCACHE.get(cue);
    const w = 860, h = cue.note ? 800 : 720, ink = P.ink, m = 62;
    const sharp = mk(w, h, (x) => {
      paperBase(x, w, h, Math.round(cue.t0 * 10));
      let y = m + 34;
      if (cue.kicker) { const K = cue.kicker.toUpperCase(), ks = Math.min(36, M.fit(x, K, w - 2 * m, { family: NH, weight: 700, tracking: 0.12 }, 24, 36)); M.text(x, K, m, y, { size: ks, family: NH, weight: 700, tracking: 0.12, color: ink }); }
      x.fillStyle = ink; x.fillRect(m, y + 20, w - 2 * m, 6);
      const bs = Math.min(250, M.fit(x, cue.big, w - 2 * m, { family: NH, weight: 700 }, 80, 250));
      y += 34 + bs * 0.86 + 34;
      M.text(x, cue.big, m - bs * 0.02, y, { size: bs, family: NH, weight: 700, color: ink, tracking: -0.01 });
      y += 44; x.fillRect(m, y, w - 2 * m, 2); y += 22;
      const lines = wrapW(x, cue.label, w - 2 * m, { size: 56, family: NB, weight: 500 });
      lines.slice(0, 4).forEach((l, i) => M.text(x, l, m, y + 56 + i * 70, { size: 56, family: NB, weight: 500, color: ink }));
      if (cue.note) {
        x.fillRect(m, h - 118, w - 2 * m, 2);
        const nl = wrapW(x, cue.note, w - 2 * m, { size: 36, family: NB, weight: 400 });
        nl.slice(0, 2).forEach((l, i) => M.text(x, l, m, h - 66 + i * 42, { size: 36, family: NB, weight: 400, color: P.ink2 }));
      }
    });
    const v = { w, h, sharp: soften(sharp, 0.62), blur: soften(sharp, 0.08) };
    NCACHE.set(cue, v); return v;
  }
  function noticeList(g, cue) {
    if (NCACHE.has(cue)) return NCACHE.get(cue);
    const w = 1040, h = 830, ink = P.ink, m = 60, n = Math.max(1, cue.items.length);
    const rowH = Math.min(156, Math.floor((h - m - 100 - 20) / n)), k = rowH / 156, bx = 64 * k;   // rows shrink to fit every item
    const sharp = mk(w, h, (x) => {
      paperBase(x, w, h, 88);
      if (cue.kicker) { const K = cue.kicker.toUpperCase(), ks = Math.min(38, M.fit(x, K, w - 2 * m, { family: NH, weight: 700, tracking: 0.12 }, 24, 38)); M.text(x, K, m, m + 36, { size: ks, family: NH, weight: 700, tracking: 0.12, color: ink }); }
      x.fillStyle = ink; x.fillRect(m, m + 58, w - 2 * m, 6);
      const lx = m + 104 + 490, lw = w - lx - 6;    // labels may run into the right margin, not off the sheet
      cue.items.forEach((it, i) => {
        const y = m + 100 + i * rowH;
        x.lineWidth = 4; x.strokeStyle = ink; x.strokeRect(m + 4, y + 30 * k, bx, bx);
        const bmax = Math.round(96 * Math.min(1, k * 1.05));
        const bs = Math.min(bmax, M.fit(x, it.big, 470, { family: NH, weight: 700 }, Math.min(60, bmax), bmax));
        M.text(x, it.big, m + 104, y + 96 * k, { size: bs, family: NH, weight: 700, color: ink });
        // label: one line at 44 if it fits, else smaller, else two lines
        const lo = { family: NB, weight: 500 }, lmax = Math.round(44 * Math.min(1, k * 1.1));
        let ls = Math.min(lmax, M.fit(x, it.label, lw, lo, 30, lmax)), L = [it.label || ''];
        if (M.measure(x, it.label, { ...lo, size: ls }) > lw) { ls = Math.min(lmax, 34); L = M.wrap(x, it.label, lw, { ...lo, size: ls }).slice(0, 2); }
        L.forEach((l, j) => M.text(x, l, lx, y + 92 * k - (L.length - 1 - j) * ls * 1.1, { size: ls, family: NB, weight: 500, color: ink }));
        if (i < cue.items.length - 1) { x.fillStyle = 'rgba(29,27,23,.45)'; x.fillRect(m, y + rowH - 16 * k, w - 2 * m, 2); }
      });
    });
    const v = { w, h, sharp: soften(sharp, 0.62), blur: soften(sharp, 0.08), rowH, m, k, bx };
    NCACHE.set(cue, v); return v;
  }
  // where a sheet sits: centred on the picture, or lifted and scaled to clear 608 caption rows under it
  function sheetPlace(N, cue, cy0) {
    const ct = capTop(cue.t0, cue.t1);
    if (ct == null || cy0 + N.h / 2 <= ct - 16) return { cy: cy0, sc: 1 };
    const top = 70, bot = ct - 18, sc = Math.min(1, (bot - top) / N.h);
    return { cy: (top + bot) / 2, sc };
  }
  // focus hunt: blur -> lock -> slip -> lock (pulled near, then settled)
  const focusAt = (lt) => lt < 0.28 ? 1 - M.ease.outQuint(lt / 0.28) * 0.9 : lt < 0.42 ? 0.1 - 0.1 * ((lt - 0.28) / 0.14) : lt < 0.55 ? 0.35 * Math.sin((lt - 0.42) / 0.13 * Math.PI / 2) : lt < 0.75 ? 0.35 * (1 - M.ease.outQuint((lt - 0.55) / 0.2)) : 0;
  function drawPaper(g, N, x, y, rot, lt, out, sc = 1) {
    g.save(); g.translate(x + N.w / 2, y + N.h / 2); g.rotate(rot); g.scale(sc, sc); g.translate(-N.w / 2, -N.h / 2);
    g.globalAlpha = 1 - out;
    g.fillStyle = 'rgba(25,15,0,.32)'; g.fillRect(8, 12, N.w, N.h);
    const b = focusAt(lt);
    g.drawImage(N.sharp, 0, 0);
    if (b > 0.01) { g.globalAlpha = Math.min(1, b * 1.3) * (1 - out); g.drawImage(N.blur, 0, 0); }
    g.globalAlpha = 1 - out;
    // pins / tape
    g.fillStyle = 'rgba(232,226,200,.55)'; g.save(); g.translate(N.w / 2, -6); g.rotate(-0.04); g.fillRect(-60, -16, 120, 40); g.restore();
    g.restore();
  }

  // =====================================================================================================
  // Type: title generator (same face as the OSD), CEA-608 captions
  // =====================================================================================================
  function tgText(g, str, x, y, size, o = {}) {
    const st = { size, family: TG, weight: 400, tracking: o.tracking ?? 0.04, align: o.align || 'center' };
    g.save(); g.lineJoin = 'miter'; g.miterLimit = 2;
    M.text(g, str, x, y, { ...st, color: '#000', stroke: '#000', lineWidth: Math.max(6, size * 0.11) });
    M.text(g, str, x, y, { ...st, color: o.color || P.osd, stroke: o.color || P.osd, lineWidth: Math.max(1.5, size * 0.022) });
    g.restore();
  }
  // CEA-608 rows: white on solid black, per-row boxes, paint-on per word
  function ccRows(g, L, ox, oy, size, t, o = {}) {
    const lh = size * 1.22, pad = size * 0.32, rows = {};
    for (const w of L) {
      const on = o.all || (w.s ?? -1) - 0.06 <= t;
      if (!on) continue;
      const r = rows[w.row] || (rows[w.row] = { x0: Infinity, x1: -Infinity, ws: [] });
      r.x0 = Math.min(r.x0, w.x); r.x1 = Math.max(r.x1, w.x + w.width); r.ws.push(w);
    }
    g.fillStyle = '#000';
    for (const k in rows) { const r = rows[k]; g.fillRect(ox + r.x0 - pad, oy + r.ws[0].y - size * 0.92, r.x1 - r.x0 + pad * 2, lh); }
    for (const k in rows) for (const w of rows[k].ws) M.text(g, w.w, ox + w.x, oy + w.y, { size, family: CC, weight: 600, color: '#FFFFFF' });
  }
  const LCACHE = new Map();
  // up to 3 rows at 104-116 px; a longer line takes more rows (down to 80 px) as long as they fit availH
  function ccLayout(g, key, words, size, maxW, availH = 1e9) {
    if (LCACHE.has(key)) return LCACHE.get(key);
    let s = size, L;
    const lay = (q) => M.layoutWords(g, words, { size: q, family: CC, weight: 600, maxW, lineH: 1.22, align: 'center' });
    for (; s >= 104; s -= 6) { L = lay(s); if (L.rows <= 3) break; }
    if (L.rows > 3) for (s = 104; s >= 80; s -= 6) { L = lay(s); if (L.rows * s * 1.22 <= availH) break; }
    const v = { L, s }; LCACHE.set(key, v); return v;
  }
  function tgLayout(g, key, words, maxW, sizes, availH = 1e9) {
    if (LCACHE.has(key)) return LCACHE.get(key);
    let best;
    const lay = (s) => ({ L: M.layoutWords(g, words.map((w) => ({ ...w, w: w.w.toUpperCase() })), { size: s, family: TG, weight: 400, tracking: 0.04, maxW, lineH: 0.98, align: 'center' }), s });
    for (const s of sizes) { best = lay(s); if (best.L.rows <= 3) break; }
    const hOf = (b) => (b.L.rows - 1) * b.s * 0.98 + b.s * 0.75;
    if (hOf(best) > availH) for (const s of [108, 100, 92, 86]) { best = lay(s); if (hOf(best) <= availH) break; }
    LCACHE.set(key, best); return best;
  }

  // =====================================================================================================
  window.STYLE = {
    name: 'backrooms',
    fonts: [`400 100px "${TG}"`, `600 60px "${CC}"`, `700 80px "${NH}"`, `500 40px "${NB}"`, `400 30px "${NB}"`],
    bg(g, c) {
      const { t } = c, cue = c.cue;
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      const pl = plan(cue, t);
      if (pl.wall) {
        // close-up: lens parallel to the wall, camera held still (a held breath)
        const br = 0.6 * Math.sin(t * 0.27 * TAU);
        g.save(); g.beginPath(); g.rect(PX, 0, PW, H); g.clip();
        g.drawImage(pl.wall, PX - 12, -10 + br, PW + 24, H + 20);
        g.restore();
      } else {
        const cam = camera(pl, t);
        if (pl.mv === 'hunt') pl.blur = Math.max(0, Math.min(1, pl.lt < 1.2 ? 0.2 : pl.lt < 2.2 ? (pl.lt - 1.2) : pl.lt < 2.9 ? 1 - (pl.lt - 2.2) * 1.4 : pl.lt < 3.3 ? 0.4 * Math.sin((pl.lt - 2.9) / 0.4 * Math.PI) : 0));
        drawRoom(g, pl.room, cam, flicker(t, cue), t, pl);
      }
      // auto exposure: blackout then lagging recovery with gain pump
      const fl = pl.wall ? { black: 0, gain: 0 } : flicker(t, cue);
      g.save(); g.beginPath(); g.rect(PX, 0, PW, H); g.clip();
      if (fl.black > 0) { g.fillStyle = `rgba(4,3,1,${fl.black})`; g.fillRect(PX, 0, PW, H); }
      if (fl.gain > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(60,52,30,${fl.gain})`; g.fillRect(PX, 0, PW, H); g.globalCompositeOperation = 'source-over'; }
      // drifting white balance
      const wb = M.noise(t * 0.05, 2);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = wb > 0 ? `rgb(255,${248 - wb * 10},${226 - wb * 30})` : `rgb(${246 + wb * 8},252,255)`; g.fillRect(PX, 0, PW, H);
      g.globalCompositeOperation = 'source-over';
      g.restore();
      // tape: noise at 30 fps, tracking tear at every tape break, head-switching band, vignette
      const ft = Math.floor(t * 30);
      g.save(); g.beginPath(); g.rect(PX, 0, PW, H); g.clip();
      const ci = M.lastOf(CUTS, t), age = ci >= 0 ? t - CUTS[ci] : 9;
      if (age < 0.3 && t > 0.5) tear(g, age, t);
      g.imageSmoothingEnabled = false; g.globalAlpha = 0.55; g.drawImage(NOISE[((ft * 7) % 10 + 10) % 10], PX, 0, PW, H); g.globalAlpha = 1; g.imageSmoothingEnabled = true;
      // head-switching band at the bottom of the picture
      const hb = 16;
      g.fillStyle = 'rgba(12,10,6,.55)'; g.fillRect(PX, H - hb - 2, 18 + hsh(ft) * 22, hb + 2);
      g.globalAlpha = 0.7; g.drawImage(NOISE[ft % 10], 0, 500, 240, 8, PX + 18 + hsh(ft) * 22, H - hb - 2, PW, hb + 2); g.globalAlpha = 1;
      g.drawImage(VIG, PX, 0);
      g.restore();
    },
    cues: {
      title(g, cue, c) {
        const { lt, dur, t } = c;
        const text = String(cue.text || '');
        // the opening title is already typed on frame 0 (a finished composition), sub included
        const first = cue.t0 < 0.05, LT = first ? lt + Math.max(3, 0.4 + (text.length + 6) / 30) : lt;
        const out = M.ease.inExpo(M.map(lt, dur - 0.18, dur));
        if (out >= 1) return;
        const words = text.split(' '), TO = { family: TG, weight: 400, tracking: 0.04 };
        let rows = words.length <= 2 ? [text] : words.length === 4 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')];
        let size = Math.min(...rows.map((r) => M.fit(g, r, PW - 300, TO, 110, 220)));
        if (rows.some((r) => M.measure(g, r, { ...TO, size }) > (PW - 300) * 1.02)) ({ rows, size } = fitRows(g, text, PW - 300, TO, 110, 220, 4));
        const total = rows.length * size * 0.98;
        let y = 520 - total / 2 + size * 0.72;
        // title generator: characters typed one per frame
        const nch = Math.floor((LT - 0.3) * 30);
        let used = 0;
        g.globalAlpha = 1 - out;
        rows.forEach((r) => { const n = M.clamp(nch - used, 0, r.length); used += r.length; if (n > 0) { const full = M.measure(g, r, { size, family: TG, weight: 400, tracking: 0.04 }); tgText(g, r.slice(0, n), 960 - full / 2, y, size, { align: 'left' }); } y += size * 0.98; });
        const ka = LT > 0.15 ? 1 : 0;
        if (cue.kicker && ka) { const K = cue.kicker.toUpperCase(), ks = Math.min(58, M.fit(g, K, PW - 200, { family: TG, weight: 400, tracking: 0.08 }, 40, 58)); tgText(g, K, 960, 520 - total / 2 - 40, ks, { tracking: 0.08 }); }
        if (cue.sub && nch > used + 4) {
          const SO = { size: 52, family: TG, weight: 400, tracking: 0.02 }, sr = M.measure(g, cue.sub, SO) > PW - 200 ? M.wrap(g, cue.sub, PW - 200, SO).slice(0, 3) : [cue.sub];
          sr.forEach((r, i) => tgText(g, r, 960, 520 + total / 2 + 92 + i * 58, 52, { tracking: 0.02 }));
        }
        g.globalAlpha = 1;
        void t;
      },

      lyric(g, cue, c) {
        const { t } = c;
        const k = M.lineAt(cue, t), line = cue.lines[k];
        const next = cue.lines[k + 1];
        if (t < line.t0 - 0.3) return;
        const endT = Math.min(cue.t1, next ? next.t0 - 0.1 : cue.t1, line.t1 + 1.2);
        if (t > endT) return;
        const cap = capOver(line.t0 - 0.3, line.t1 + 0.3);
        if (cue.hero) {
          // camcorder title generator over the shot, word by word on the vocal
          const top = cap ? 200 : 230, bot = cap ? 760 : 900;
          const T = tgLayout(g, 'tg' + cue.t0 + ':' + k + (cap ? 'c' : ''), line.words, PW - 240, [200, 184, 168, 152, 140, 128, 118], bot - top);
          const hgt = (T.L.rows - 1) * T.s * 0.98;
          const oy = Math.max(top + T.s * 0.7, (top + bot) / 2 - hgt / 2 + T.s * 0.3);
          for (const w of T.L) {
            const a = t - (w.s ?? -9) + 0.06; if (a < 0) continue;
            const n = Math.min(w.w.length, 1 + Math.floor(a * 60));
            tgText(g, w.w.slice(0, n), 960 + w.x, oy + w.y, T.s, { align: 'left' });
          }
          return;
        }
        // CEA-608 paint-on captions
        const bottom = cap ? 740 : 920, ccTop = 190;   // rows stay below the REC / battery OSD
        const T = ccLayout(g, 'cc' + cue.t0 + ':' + k + (cap ? 'c' : ''), line.words, 116, PW - 260, bottom - ccTop);
        const oy = Math.max(ccTop + T.s * 0.92, bottom - (T.L.rows - 1) * T.s * 1.22 - T.s * 0.3);
        ccRows(g, T.L, 960, oy, T.s, t);
      },

      fact(g, cue, c) {
        const { lt, dur } = c;
        if (lt < 0.2) return;   // tracking tear first, then the picture settles on the notice
        const N = noticeFact(g, cue), k = Math.round(cue.t0);
        const out = M.ease.inExpo(M.map(lt, dur - 0.16, dur));
        const pp = sheetPlace(N, cue, 540 - 6);
        const x = 960 - N.w / 2 + ((k % 3) - 1) * 40 * pp.sc, y = pp.cy - N.h / 2;
        drawPaper(g, N, x, y, ((k % 5) - 2) * 0.006, lt - 0.2, out, pp.sc);
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        if (lt < 0.15) return;
        const N = noticeList(g, cue), out = M.ease.inExpo(M.map(lt, dur - 0.16, dur));
        const pp = sheetPlace(N, cue, 540 - 10);
        const x = 960 - N.w / 2, y = pp.cy - N.h / 2;
        drawPaper(g, N, x, y, -0.004, lt - 0.15, out, pp.sc);
        // ticks drawn in pencil as each item comes in
        g.save(); g.translate(x + N.w / 2, y + N.h / 2); g.rotate(-0.004); g.scale(pp.sc, pp.sc); g.translate(-N.w / 2, -N.h / 2);
        g.strokeStyle = 'rgba(25,30,40,.92)'; g.lineWidth = 9 * Math.max(0.7, N.k); g.lineCap = 'round'; g.lineJoin = 'round';
        const q = N.k;
        cue.items.forEach((it, i) => {
          const a = M.clamp((t - it.t + 0.06) / 0.16); if (a <= 0) return;
          const bx = N.m + 4, by = N.m + 100 + i * N.rowH + 30 * q;
          const p0 = [bx + 10 * q, by + 34 * q], p1 = [bx + 28 * q, by + 56 * q], p2 = [bx + 78 * q, by - 6 * q];
          g.beginPath(); g.moveTo(...p0);
          if (a < 0.35) g.lineTo(p0[0] + (p1[0] - p0[0]) * a / 0.35, p0[1] + (p1[1] - p0[1]) * a / 0.35);
          else { g.lineTo(...p1); const b = (a - 0.35) / 0.65; g.lineTo(p1[0] + (p2[0] - p1[0]) * b, p1[1] + (p2[1] - p1[1]) * b); }
          g.stroke();
        });
        g.restore();
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        if (lt > dur - 0.05) return;
        // 608 row(s), <= 32 characters, centred in the 4:3 picture above the OSD
        const rows = capRowsOf(cue.text);
        const size = 44, lh = size * 1.3;
        const show = Math.min(rows.length, 1 + Math.floor(lt / 0.25));
        rows.slice(0, show).forEach((r, i) => {
          const y = 944 - (rows.length - 1 - i) * lh;
          const w = M.measure(g, r, { size, family: CC, weight: 600 });
          g.fillStyle = '#000'; g.fillRect(960 - w / 2 - 16, y - size * 0.95, w + 32, lh);
          M.text(g, r, 960 - w / 2, y, { size, family: CC, weight: 600, color: '#fff' });
        });
      },

      cta(g, cue, c) {
        const { lt, t } = c;
        // end-card text: the cta's own, else the film's title (never an empty card)
        const firstTitle = MAIN.find((q) => q.type === 'title' && q.text);
        const src = cue.text || TL.title || (firstTitle ? firstTitle.text : '');
        const CO = { family: TG, weight: 400, tracking: 0.04 };
        let lines = String(src).split('|').map((s) => s.trim()).filter(Boolean);
        const size = lines.length ? Math.min(...lines.map((l) => M.fit(g, l, PW - 300, CO, 110, 160))) : 110;
        lines = lines.flatMap((l) => M.measure(g, l, { ...CO, size }) > PW - 300 ? M.wrap(g, l, PW - 300, { ...CO, size }) : [l]);
        const nch = Math.floor((lt - 0.4) * 30);
        let used = 0, y = 270;
        if (cue.kicker && lt > 0.2) tgText(g, cue.kicker.toUpperCase(), 960, 248, 44, { tracking: 0.06 });
        lines.forEach((l) => { const n = M.clamp(nch - used, 0, l.length); used += l.length; if (n > 0) { const full = M.measure(g, l, { size, family: TG, weight: 400, tracking: 0.04 }); tgText(g, l.slice(0, n), 960 - full / 2, y + size * 0.7, size, { align: 'left' }); } y += size * 0.96; });
        if (cue.date && nch > used + 6) {
          // the one signal: the deadline on a red title-generator plate
          const ds = 78, dw = M.measure(g, cue.date, { size: ds, family: TG, weight: 400, tracking: 0.06 });
          const by = y + 24, p = M.ease.outQuint(M.clamp((nch - used - 6) / 8));
          g.fillStyle = '#000'; g.fillRect(960 - dw / 2 - 34, by - 4, (dw + 68) * p + 8, 104);
          g.fillStyle = P.redD; g.fillRect(960 - dw / 2 - 30, by, (dw + 60) * p, 96);
          if (p > 0.9) M.text(g, cue.date, 960 - dw / 2, by + 72, { size: ds, family: TG, weight: 400, tracking: 0.06, color: '#FFFFFF' });
        }
        if (cue.sub) {
          const rows = []; let cur = '';
          for (const w of cue.sub.split(' ')) { const q = cur ? cur + ' ' + w : w; if (q.length > 44 && cur) { rows.push(cur); cur = w; } else cur = q; }
          rows.push(cur);
          const sz = 38, lh = sz * 1.3, show = Math.floor((lt - 2.2) / 0.4) + 1;
          rows.slice(0, Math.max(0, show)).forEach((r, i) => {
            const yy = 900 - (rows.length - 1 - i) * lh, w = M.measure(g, r, { size: sz, family: CC, weight: 600 });
            g.fillStyle = '#000'; g.fillRect(960 - w / 2 - 14, yy - sz * 0.95, w + 28, lh);
            M.text(g, r, 960 - w / 2, yy, { size: sz, family: CC, weight: 600, color: '#fff' });
          });
        }
        void t;
      },
    },
    post(g, c) {
      const { t, frame } = c;
      const cue = c.cue;
      // pillarbox
      g.fillStyle = '#000'; g.fillRect(0, 0, PX, H); g.fillRect(PX + PW, 0, W - PX - PW, H);
      // OSD: REC, battery, tape counter (not barrelled, not torn)
      M.text(g, 'REC', 372, 158, { size: 64, family: TG, weight: 400, color: '#000', stroke: '#000', lineWidth: 8, tracking: 0.06 });
      M.text(g, 'REC', 372, 158, { size: 64, family: TG, weight: 400, color: P.osd, tracking: 0.06 });
      g.fillStyle = '#000'; g.beginPath(); g.arc(337, 138, 19, 0, TAU); g.fill();
      g.fillStyle = P.red; g.beginPath(); g.arc(337, 138, 14, 0, TAU); g.fill();
      // battery drains by section; blinks empty in the last seconds
      const fr = t / DUR * 216.8, lvl = fr > 211 ? 0 : fr > 175 ? 1 : fr > 128 ? 2 : 3;   // drains with the tape (tuned on a 216.8 s tape)
      const blink = fr > 211 && Math.floor(t * 2) % 2 === 1;
      if (!blink) {
        const bx = 1468, by = 116, bw = 92, bh = 42;
        g.fillStyle = '#000'; g.fillRect(bx - 5, by - 5, bw + 10, bh + 10); g.fillRect(bx + bw, by + 9, 12, bh - 18);
        g.strokeStyle = P.osd; g.lineWidth = 4; g.strokeRect(bx, by, bw, bh); g.fillStyle = P.osd; g.fillRect(bx + bw + 2, by + 13, 6, bh - 26);
        for (let i = 0; i < lvl; i++) g.fillRect(bx + 8 + i * 27, by + 8, 21, bh - 16);
      }
      // tape counter (true tape time) and, at the end card, the date stamp from the timeline
      const s = Math.max(0, Math.floor(t)), hh = Math.floor(s / 3600), mm = Math.floor(s / 60) % 60, ss = s % 60;
      const tc = `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
      const isCta = cue && cue.type === 'cta';
      if (!isCta) {
        M.text(g, tc, 1572, 984, { size: 60, family: TG, weight: 400, color: '#000', stroke: '#000', lineWidth: 8, align: 'right', tracking: 0.06 });
        M.text(g, tc, 1572, 984, { size: 60, family: TG, weight: 400, color: P.osd, align: 'right', tracking: 0.06 });
      }
      if (isCta && cue.date) {
        const m = cue.date.match(/([A-Z]{3})\w*\s+(\d+),?\s*(\d{4})/i);
        if (m) { const ds = `${m[1].toUpperCase()}.${m[2]}.${m[3]}`; M.text(g, ds, 1572, 984, { size: 60, family: TG, weight: 400, color: '#000', stroke: '#000', lineWidth: 8, align: 'right', tracking: 0.06 }); M.text(g, ds, 1572, 984, { size: 60, family: TG, weight: 400, color: P.osd, align: 'right', tracking: 0.06 }); }
      }
      void frame;
    },
  };
})();
