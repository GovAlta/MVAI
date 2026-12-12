/* STYLE: eraraytrace — 1993 early ray-traced CGI ("the render on the demo disk").
 * Re-implemented from the huashu-art-motion recipe 15_raytrace and its scene code
 * (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf). Ported: the plastic shading
 * convention (base -> radial highlight -> violet edge darkening -> teal environment rim -> one hard white
 * specular), the per-pixel perspective checkerboard floor (vanishing point 960,480, 2x2 supersampled, cached),
 * floor reflections mirrored about each object's own contact line and composited as one translucent layer,
 * the env-mapped chrome sphere (floor below, sunset sky above, Fresnel rim), the spinning torus of balls
 * sorted by depth, the teal room with the sunset window and pink wireframe mountains, and the
 * "wireframe first, then render" transition. Not ported: the girl, the cat, the furniture, the lens flare
 * (STYLE_API bans flares). New here: text is a ray-traced object (extruded plastic letters, hard shadow,
 * floor reflection) that renders in with a scanline sweep on each word's timestamp; 8-bit ordered dither
 * on the cached backdrops (the medium layer: a 1993 frame shown on a 256-colour display).
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const HZ = 480, VPX = 960, GY = 790;           // eye level / vanishing point; room wall foot
  const BL = 'Archivo Black', AR = 'Archivo';
  const TZ = 0.00029, TX = 0.27;
  const C = { ink: '#1b0b2e', cream: '#fbf3e6', red: '#e3283c', redDeep: '#b81f30', navy: '#14234f', tealDark: '#0f3a40' };
  const BEATS = M.A.beats, DOWNS = M.A.downbeats;
  const CUES = window.TIMELINE.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capPresence = (t) => { let p = 0; for (const c of CAPS) p = Math.max(p, Math.min(M.map(t, c.t0 - 0.35, c.t0 - 0.1), 1 - M.map(t, c.t1, c.t1 + 0.25))); return p; };
  const FACTS = CUES.filter((c) => c.type === 'fact');
  const HERO = { test: (w) => M.hero(w) || M.key(w) };   // emphasis comes from the content (engine/motion.js), never from this song
  const DUR = window.TIMELINE.duration || (CUES.length ? CUES[CUES.length - 1].t1 : 60);
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');
  const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const css = (a, al = 1) => `rgba(${a[0]},${a[1]},${a[2]},${al})`;
  const VIO = [10, 0, 30], WHITE = [255, 255, 255];
  const clamp = M.clamp, lerp = M.lerp;
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); fn && fn(x, w, h); return cv; }

  // ---------- medium layer: 8-bit ordered dither (Bayer 4x4) baked into cached plates ----------
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function dither(cv, step, y0 = 0, y1 = cv.height) {
    const g = cv.getContext('2d'), im = g.getImageData(0, y0, cv.width, y1 - y0), d = im.data, w = cv.width;
    for (let i = 0, n = d.length; i < n; i += 4) {
      const p = i >> 2, x = p % w, y = (p / w) | 0, b = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * step;
      d[i] = clamp(Math.round((d[i] + b) / step) * step, 0, 255); d[i + 1] = clamp(Math.round((d[i + 1] + b) / step) * step, 0, 255); d[i + 2] = clamp(Math.round((d[i + 2] + b) / step) * step, 0, 255);
    }
    g.putImageData(im, 0, y0); return cv;
  }

  // ---------- plastic shading (recipe: every part goes through this) ----------
  function plastic(c, path, base, hx, hy, R, o = {}) {
    const dark = o.dark ?? 0.42, spec = o.spec ?? 0.85, specR = o.specR ?? 0.16;
    c.fillStyle = base; c.fill(path);
    c.save(); c.clip(path);
    const g = c.createRadialGradient(hx, hy, 0, hx + R * 0.25, hy + R * 0.3, R);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.28, 'rgba(255,255,255,.06)'); g.addColorStop(0.62, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(10,0,30,${dark})`);
    c.fillStyle = g; c.fillRect(hx - R * 3, hy - R * 3, R * 6, R * 6);
    if (o.rim !== false) { c.globalCompositeOperation = 'lighter'; c.lineWidth = R * 0.18; c.strokeStyle = 'rgba(70,150,150,.28)'; c.translate(-R * 0.04, 0); c.stroke(path); c.globalCompositeOperation = 'source-over'; }
    c.restore();
    if (spec) { c.save(); c.clip(path); c.fillStyle = `rgba(255,255,255,${spec})`; c.beginPath(); c.ellipse(hx, hy, R * specR, R * specR * 0.55, o.specAng ?? -0.5, 0, TAU); c.fill(); c.restore(); }
  }

  // ---------- palettes ----------
  const SKIES = {
    sunset: { stops: ['#a24cc4', '#df62ae', '#f5a08a', '#f8c070'], mtn: [['#b06ab8', '#8a50a8'], ['#8f5aa8', '#6c3f94']], wire: 'rgba(255,170,230,.45)', snow: '#fbeef6' },
    dusk: { stops: ['#2a1458', '#6a2a8e', '#c2508f', '#f08a6c'], mtn: [['#5a2f86', '#3e1f66'], ['#3a1c5c', '#24113e']], wire: 'rgba(255,140,220,.55)', snow: '#e8d4f0' },
    dawn: { stops: ['#5d7fc4', '#b49ad0', '#f6b9a0', '#ffe2a6'], mtn: [['#8f86c0', '#6d68a6'], ['#6e5f9c', '#4f4684']], wire: 'rgba(255,230,250,.5)', snow: '#ffffff' },
  };
  function mountains(g, x0, x1, base, sky, seed, scale = 1) {
    const r = M.rng(seed);
    const layer = (hmax, col, wire, snowK) => {
      const pts = []; let x = x0; while (x < x1 + 60) { pts.push([x, base - (0.35 + r() * 0.65) * hmax * scale]); x += (50 + r() * 90) * scale; }
      g.save(); g.beginPath(); g.moveTo(x0, base + 2); pts.forEach((p) => g.lineTo(p[0], p[1])); g.lineTo(x1, base + 2); g.closePath();
      const mg = g.createLinearGradient(0, base - hmax * scale, 0, base); mg.addColorStop(0, col[0]); mg.addColorStop(1, col[1]); g.fillStyle = mg; g.fill();
      g.clip(); g.strokeStyle = wire; g.lineWidth = 1.5;
      for (let xx = x0; xx < x1; xx += 28 * scale) { g.beginPath(); g.moveTo(xx, base - hmax * scale - 10); g.lineTo(xx, base); g.stroke(); }
      for (let yy = base - hmax * scale; yy < base; yy += 26 * scale) { g.beginPath(); g.moveTo(x0, yy); g.lineTo(x1, yy); g.stroke(); }
      g.fillStyle = sky.snow;
      pts.forEach((p, i) => { if (i % snowK || p[1] > base - hmax * scale * 0.7) return; const w = 18 * scale + r() * 10 * scale, [sx, sy] = p; g.beginPath(); g.moveTo(sx - w, sy + w * 0.9); g.lineTo(sx, sy); g.lineTo(sx + w, sy + w * 0.9); g.lineTo(sx + w * 0.4, sy + w * 0.6); g.lineTo(sx, sy + w * 0.95); g.lineTo(sx - w * 0.5, sy + w * 0.6); g.closePath(); g.fill(); });
      g.restore();
    };
    layer(150, sky.mtn[0], sky.wire, 2); layer(80, sky.mtn[1], sky.wire, 3);
  }
  function skyGrad(g, sky, y0, y1) { const sg = g.createLinearGradient(0, y0, 0, y1); sky.stops.forEach((s, i) => sg.addColorStop([0, 0.45, 0.8, 1][i], s)); return sg; }

  // ---------- per-pixel perspective checkerboard (cached) ----------
  function floorPix(g, y0, A, B, fog, fogR, zoff = 0, near = null) {
    const im = g.createImageData(W, H - y0), d = im.data;
    for (let y = y0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let s = 0;
        for (let k = 0; k < 4; k++) {
          const yy = y + (k >> 1) * 0.5 + 0.25, xx = x + (k & 1) * 0.5 + 0.25, dy = yy - HZ;
          const X = (xx - VPX) / dy, Z = 1 / dy + zoff;
          s += (Math.floor(X / TX + 0.5) + Math.floor(Z / TZ)) & 1;
        }
        const q = s / 4, i = ((y - y0) * W + x) * 4, dy = y - HZ;
        const f = near ? clamp(1 - (y - y0) / near) * 0.35 : Math.pow(clamp(1 - (dy - 4) / fogR), 2.2);
        for (let ch = 0; ch < 3; ch++) d[i + ch] = lerp(lerp(A[ch], B[ch], q), fog[ch], f);
        d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, y0);
  }

  // ---------- cached plates ----------
  function room(side) {
    return mk(W, H, (g) => {
      const wx = side === 'L' ? 150 : 1370, wy = 110, ww = 400, wh = 380;
      const lx = wx + ww / 2;
      const wg = g.createRadialGradient(lx, 260, 50, lx + (side === 'L' ? 140 : -140), 400, 1500); wg.addColorStop(0, '#7dbcb9'); wg.addColorStop(0.45, '#64a6a6'); wg.addColorStop(1, '#3f8285');
      g.fillStyle = wg; g.fillRect(0, 0, W, GY);
      { const sx = side === 'L' ? 26 : -26; g.fillStyle = 'rgba(38,16,72,.40)'; g.fillRect(wx + sx, wy + 24, ww + 5, wh + 20); g.fillRect(wx - 25 + sx, wy + wh + 17 + 24, ww + 55, 16); }
      g.save(); g.beginPath(); g.rect(wx + 20, wy + 17, ww - 37, wh - 17); g.clip();
      g.fillStyle = skyGrad(g, SKIES.sunset, wy, wy + wh - 60); g.fillRect(wx, wy, ww, wh);
      mountains(g, wx, wx + ww, wy + wh, SKIES.sunset, side === 'L' ? 3 : 8, 0.9);
      g.restore();
      const frame = (x, y, w, h) => { const fg = g.createLinearGradient(x, y, x + w, y + h); fg.addColorStop(0, '#ffffff'); fg.addColorStop(1, '#d6dde0'); g.fillStyle = fg; g.fillRect(x, y, w, h); };
      frame(wx, wy, ww + 5, 18); frame(wx, wy, 20, wh + 20); frame(wx + ww - 17, wy, 17, wh + 20); frame(wx, wy + wh, ww + 5, 17); frame(wx + ww / 2 - 7, wy + 17, 14, wh - 17); frame(wx + 20, wy + wh * 0.52, ww - 37, 14);
      g.fillStyle = 'rgba(0,40,60,.25)'; g.fillRect(wx + 20, wy + 18, ww - 37, 4); g.fillRect(wx + 20, wy + 18, 4, wh - 18);
      const sl = g.createLinearGradient(0, wy + wh + 17, 0, wy + wh + 33); sl.addColorStop(0, '#ffffff'); sl.addColorStop(1, '#c9d2d6'); g.fillStyle = sl; g.fillRect(wx - 25, wy + wh + 17, ww + 55, 16);
      
      const bb = g.createLinearGradient(0, GY - 30, 0, GY); bb.addColorStop(0, '#ffffff'); bb.addColorStop(1, '#d9dde0'); g.fillStyle = bb; g.fillRect(0, GY - 30, W, 30);
      g.fillStyle = 'rgba(0,40,50,.25)'; g.fillRect(0, GY - 34, W, 4);
      floorPix(g, GY, rgb('#d9dadf'), rgb('#3e5d62'), [150, 190, 192], 1, 0, 140);
      const lg = g.createRadialGradient(lx + (side === 'L' ? 60 : -60), 920, 20, lx, 920, 560); lg.addColorStop(0, 'rgba(255,200,230,.22)'); lg.addColorStop(1, 'rgba(255,200,230,0)');
      g.fillStyle = lg; g.fillRect(0, GY, W, H - GY);
      dither(g.canvas, 9);
    });
  }
  function voidPlate(skyKey, A, B) {
    const sky = SKIES[skyKey];
    return mk(W, H, (g) => {
      g.fillStyle = skyGrad(g, sky, 0, HZ); g.fillRect(0, 0, W, HZ + 2);
      mountains(g, 0, W, HZ + 1, sky, skyKey.length * 7);
      floorPix(g, HZ + 1, rgb(A), rgb(B), rgb(sky.stops[3]), 150);
      dither(g.canvas, 9);
    });
  }
  const PLATE = {
    roomL: room('L'), roomR: room('R'),
    sunset: voidPlate('sunset', '#dcdbe2', '#3e5d62'),
    dusk: voidPlate('dusk', '#d6cfe0', '#2c3a5e'),
    dawn: voidPlate('dawn', '#f1ece6', '#46708a'),
  };
  // chorus: the floor flows toward the camera, one tile per beat (12 cached phases of a two-tile loop)
  const CH_SKY = mk(W, HZ + 2, (g) => { g.fillStyle = skyGrad(g, SKIES.sunset, 0, HZ); g.fillRect(0, 0, W, HZ + 2); mountains(g, 0, W, HZ + 1, SKIES.sunset, 41); dither(g.canvas, 9); });
  const CH_FLOOR = [];
  for (let k = 0; k < 12; k++) CH_FLOOR.push(mk(W, H, (g) => { floorPix(g, HZ + 1, rgb('#f4e9f1'), rgb('#6c2a8c'), rgb('#f8c070'), 150, (k / 12) * 2 * TZ); }));
  // studio: black velvet backdrop, glossy dark checker, one spotlight pool
  const STUDIO = mk(W, H, (g) => {
    const bg = g.createLinearGradient(0, 0, 0, HZ); bg.addColorStop(0, '#07040f'); bg.addColorStop(1, '#1c1233'); g.fillStyle = bg; g.fillRect(0, 0, W, HZ + 2);
    const sp = g.createRadialGradient(960, 260, 20, 960, 300, 760); sp.addColorStop(0, 'rgba(120,90,170,.35)'); sp.addColorStop(1, 'rgba(120,90,170,0)'); g.fillStyle = sp; g.fillRect(0, 0, W, HZ);
    floorPix(g, HZ + 1, rgb('#4a3d6e'), rgb('#120d22'), rgb('#1c1233'), 120);
    const pool = g.createRadialGradient(960, 780, 30, 960, 780, 700); pool.addColorStop(0, 'rgba(255,220,250,.28)'); pool.addColorStop(1, 'rgba(255,220,250,0)');
    g.save(); g.translate(960, 780); g.scale(1, 0.32); g.translate(-960, -780); g.fillStyle = pool; g.fillRect(0, 0, W, H * 4); g.restore();
    dither(g.canvas, 9);
  });

  // ---------- sprites ----------
  const BALL = mk(64, 64, (g) => { const r = 30, x = 32, y = 32, gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 1, x, y, r); gr.addColorStop(0, '#ffe6ff'); gr.addColorStop(0.3, '#d850f6'); gr.addColorStop(0.75, '#9a28c4'); gr.addColorStop(1, 'rgba(110,20,150,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); });
  const REDBALL = mk(132, 132, (g) => { const p = new Path2D(); p.arc(66, 66, 62, 0, TAU); plastic(g, p, '#e3283c', 46, 44, 90, { spec: 0.9, specR: 0.14 }); });
  const CONE = mk(150, 190, (g) => {
    const p = new Path2D(); p.moveTo(75, 4); p.lineTo(140, 172); p.ellipse(75, 172, 65, 13, 0, 0, Math.PI); p.closePath();
    g.fillStyle = '#25835a'; g.fill(p);
    g.save(); g.clip(p); const gr = g.createLinearGradient(8, 0, 142, 0); gr.addColorStop(0, 'rgba(0,30,20,.35)'); gr.addColorStop(0.3, 'rgba(160,255,200,.55)'); gr.addColorStop(0.4, 'rgba(255,255,255,.15)'); gr.addColorStop(1, 'rgba(0,20,10,.55)');
    g.fillStyle = gr; g.fillRect(0, 0, 150, 190); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(52, 70, 4, 22, -0.37, 0, TAU); g.fill(); g.restore();
  });
  // Bayer tile for frame-level dither over live gradients
  const DTILE = mk(4, 4, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = BAYER[i] > 7 ? 'rgba(255,255,255,1)' : 'rgba(0,0,0,1)'; g.fillRect(i % 4, (i / 4) | 0, 1, 1); } });

  // ---------- chrome sphere: env-mapped per pixel, lookup cached per radius ----------
  const LUT = {};
  function sphereLUT(r) {
    if (LUT[r]) return LUT[r];
    const D = 2 * r + 2, n = D * D, L = { r, D, m: new Uint8Array(n), u: new Float32Array(n), v: new Float32Array(n), k: new Float32Array(n), f: new Float32Array(n), a: new Float32Array(n) };
    for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
      const i = y * D + x, nx = (x + 0.5 - r - 1) / r, ny = (y + 0.5 - r - 1) / r, q = nx * nx + ny * ny; if (q > 1) continue;
      const nz = Math.sqrt(1 - q), rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz * nz - 1;
      L.a[i] = clamp((1 - Math.sqrt(q)) * r * 1.2);
      if (ry > 0.05) { L.m[i] = 1; L.u[i] = rx / ry * 0.9; L.v[i] = rz / ry * 0.9; }
      else { L.m[i] = (Math.abs(rx - 0.4) < 0.08 && ry < -0.2 && ry > -0.7) ? 3 : 2; L.k[i] = clamp(-ry * 1.4); }
      L.f[i] = 0.35 + 0.65 * Math.pow(1 - nz, 0.3) * 0.5 + 0.3;
    }
    L.cv = mk(D, D); L.im = L.cv.getContext('2d').createImageData(D, D);
    return (LUT[r] = L);
  }
  function chrome(r, rot, sky, A, B) {
    const L = sphereLUT(r), key = rot + '|' + sky.stops[0] + '|' + A + '|' + B;
    if (L.key === key) return L.cv;   // same sphere this frame (reflection pass, twin spheres): reuse
    L.key = key;
    const d = L.im.data, s0 = rgb(sky.stops[3]), s1 = rgb(sky.stops[1]), s2 = rgb(sky.stops[0]);
    for (let i = 0, n = L.D * L.D; i < n; i++) {
      const m = L.m[i], o = i * 4; if (!m) { d[o + 3] = 0; continue; }
      let c0, c1, c2;
      if (m === 1) { const ck = (Math.floor(L.u[i] * 2 + rot) + Math.floor(L.v[i] * 2)) & 1; const cc = ck ? B : A; c0 = cc[0]; c1 = cc[1]; c2 = cc[2]; }
      else if (m === 3) { c0 = 255; c1 = 255; c2 = 255; }
      else { const k = L.k[i], a = k < 0.5 ? s0 : s1, b = k < 0.5 ? s1 : s2, kk = k < 0.5 ? k * 2 : k * 2 - 1; c0 = a[0] + (b[0] - a[0]) * kk; c1 = a[1] + (b[1] - a[1]) * kk; c2 = a[2] + (b[2] - a[2]) * kk; }
      const f = L.f[i]; d[o] = c0 * f + 20; d[o + 1] = c1 * f + 20; d[o + 2] = c2 * f + 25; d[o + 3] = L.a[i] * 255;
    }
    const g = L.cv.getContext('2d'); g.putImageData(L.im, 0, 0);
    const hx = r + 1 - r * 0.38, hy = r + 1 - r * 0.45, hg = g.createRadialGradient(hx, hy, 0, hx, hy, r * 0.3);
    hg.addColorStop(0, 'rgba(255,255,255,1)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = hg; g.beginPath(); g.arc(hx, hy, r * 0.3, 0, TAU); g.fill(); g.restore();
    return L.cv;
  }
  function torus(g, cx, cy, R, rr, th, tilt, N) {
    const out = [];
    for (let k = 0; k < N; k++) {
      const ph = k / N * TAU, x0 = R * Math.cos(ph), y0 = R * Math.sin(ph), X = x0 * Math.cos(th), Z = x0 * Math.sin(th);
      out.push([cx + X, cy + y0 * Math.cos(tilt) - Z * Math.sin(tilt), y0 * Math.sin(tilt) + Z * Math.cos(tilt)]);
    }
    out.sort((a, b) => a[2] - b[2]);
    g.fillStyle = '#5e1480'; for (const [x, y] of out) { g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); }
    for (const [x, y, z] of out) { g.globalAlpha = 0.7 + 0.3 * (0.5 + 0.5 * z / R); g.drawImage(BALL, x - rr * 1.02, y - rr * 1.02, rr * 2.04 * 1.07, rr * 2.04 * 1.07); }
    g.globalAlpha = 1;
  }
  // beat-landing bounce (the ball touches the floor on beats)
  function bounce(t, every, ph) {
    const i = Math.max(0, M.lastOf(BEATS, t)), a = i - (((i + ph) % every) + every) % every, b = a + every;
    const ta = a >= 0 ? BEATS[a] : BEATS[0] - 0.4 * every, tb = BEATS[Math.min(BEATS.length - 1, b)] ?? ta + 0.8;
    const p = clamp((t - ta) / Math.max(0.1, tb - ta));
    return { h: 4 * p * (1 - p), land: Math.max(0, t - ta) };
  }
  const ratchet = (t, k = 0.3) => { const i = M.lastOf(DOWNS, t); if (i < 0) return 0; return i + M.ease.inOutCubic(clamp((t - DOWNS[i]) / k)); };

  // ---------- scenes ----------
  const LAYOUT = {
    roomL: { ground: 770, mirror: GY, floorTop: GY, align: 'left', x0: 640, maxW: 1184, sizes: [150, 136, 124, 114], shadow: [0.14, 0.05], sky: SKIES.sunset, A: rgb('#d9dadf'), B: rgb('#3e5d62') },
    roomR: { ground: 770, mirror: GY, floorTop: GY, align: 'left', x0: MG + 28, maxW: 1160, sizes: [150, 136, 124, 114], shadow: [-0.14, 0.05], sky: SKIES.sunset, A: rgb('#d9dadf'), B: rgb('#3e5d62') },
    sunset: { ground: 548, mirror: 560, floorTop: HZ, align: 'center', x0: 960, maxW: 1560, sizes: [168, 150, 136, 124, 114], sky: SKIES.sunset, A: rgb('#dcdbe2'), B: rgb('#3e5d62') },
    dusk: { ground: 548, mirror: 560, floorTop: HZ, align: 'center', x0: 960, maxW: 1560, sizes: [168, 150, 136, 124, 114], sky: SKIES.dusk, A: rgb('#d6cfe0'), B: rgb('#2c3a5e') },
    dawn: { ground: 548, mirror: 560, floorTop: HZ, align: 'center', x0: 960, maxW: 1560, sizes: [168, 150, 136, 124, 114], sky: SKIES.dawn, A: rgb('#f1ece6'), B: rgb('#46708a') },
    chorus: { ground: 560, mirror: 572, floorTop: HZ, align: 'center', x0: 960, maxW: 1600, sizes: [204, 188, 172, 156, 140, 126, 114], sky: SKIES.sunset, A: rgb('#f4e9f1'), B: rgb('#6c2a8c') },
    studio: { ground: 650, mirror: 662, floorTop: HZ, align: 'center', x0: 960, maxW: 1500, sizes: [180, 160, 144, 128, 114], sky: SKIES.dusk, A: rgb('#4a3d6e'), B: rgb('#120d22') },
    wire: { ground: 600, mirror: 0, floorTop: HZ, align: 'center', x0: 960, maxW: 1560, sizes: [168, 150, 136, 124, 114], sky: SKIES.dusk, A: rgb('#ff6ec7'), B: rgb('#0b0920') },
  };
  const lineIdx = (cue, t) => { let k = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.3 <= t) k = i; }); return k; };
  function sceneOf(cue, t) {
    if (!cue) return { key: t > DUR * 0.88 ? 'dawn' : 'sunset', shot: -9 };
    const ty = cue.type;
    if (ty === 'title') return { key: cue.t0 < 1 ? 'sunset' : 'studio', shot: cue.t0 };
    if (ty === 'fact') return { key: ['sunset', 'dusk', 'dusk', 'sunset', 'dusk', 'dawn'][FACTS.indexOf(cue) % 6], shot: cue.t0 };
    if (ty === 'facts') return { key: 'sunset', shot: cue.t0 };
    if (ty === 'cta') return { key: 'dawn', shot: cue.t0 };
    const sec = cue.section || 'verse';
    if (sec === 'verse') { const li = lineIdx(cue, t), side = (li + (cue.t0 > DUR * 0.42 ? 1 : 0)) % 2; return { key: side ? 'roomR' : 'roomL', shot: li === 0 ? cue.t0 : cue.lines[li].t0 - 0.3 }; }
    return { key: { pre: 'dusk', chorus: 'chorus', call: 'studio', bridge: 'wire', outro: 'dawn' }[sec] || 'sunset', shot: cue.t0 };
  }
  // props per scene: each stands on its own contact line and is mirrored about it
  function propsOf(key, cue, t) {
    const ty = cue ? cue.type : '';
    if (ty === 'facts') return [];
    const P = [], spin = t * 0.9 + ratchet(t) * Math.PI / 2;
    const ch = (x, r, every, ph, hmax = 0) => { const b = every ? bounce(t, every, ph) : { h: 0, land: 9 }; P.push({ k: 'chrome', x, c: 930, r, h: b.h * hmax, land: b.land, rot: t * 1.4 }); };
    if (key === 'roomL' || key === 'roomR') {
      P.push({ k: 'cone', x: 1330, c: 915 }); P.push({ k: 'torus', x: 1760, c: 915, R: 48, rr: 17, th: spin });
      // rolling chrome sphere: one floor tile per beat, ping-pong over 12 beats, squash on each step
      // the sphere hops one floor tile per beat (landing on the beat), ping-pong over 12 beats
      const i = Math.max(0, M.lastOf(BEATS, t)), bt = BEATS[i] ?? 0, nb = BEATS[i + 1] ?? bt + 0.45, q = clamp((t - bt) / Math.max(0.1, nb - bt));
      const ph = (i + q) % 24, u = ph < 12 ? ph / 12 : 2 - ph / 12, x = 1010 + u * 560;
      P.push({ k: 'chrome', x, c: 985, r: 72, h: 4 * q * (1 - q) * 90, land: Math.max(0, t - bt), rot: x / 72 * 0.6 });
    }
    else if (key === 'sunset') { ch(280, 80, 2, 0, 200); P.push({ k: 'red', x: 1630, c: 935, r: 50 }); P.push({ k: 'cone', x: 1760, c: 940, s: 0.8 }); }
    else if (key === 'dusk') { P.push({ k: 'torus', x: 280, c: 935, R: 60, rr: 20, th: spin }); ch(1650, 80, 2, 1, 190); }
    else if (key === 'dawn' && cue && cue.section === 'outro') {
      // the outro: two rows of chrome spheres recede to the vanishing point and bounce in a wave on the beats
      [470, 330, 232, 162, 114].forEach((dy, k) => [-1, 1].forEach((sd) => { const b = bounce(t, 2, (k + (sd > 0 ? 1 : 0)) % 2); P.push({ k: 'chrome', x: VPX + sd * 1.62 * dy, c: HZ + dy, r: Math.round(dy * 0.16), h: b.h * dy * 0.42, land: b.land, rot: t * 1.4 + k }); }));
    }
    else if (key === 'dawn') { if (ty !== 'cta') { P.push({ k: 'red', x: 250, c: 935, r: 44 }); P.push({ k: 'cone', x: 390, c: 940, s: 0.75 }); } ch(1660, 78, 2, 0, 190); if (ty === 'cta') ch(250, 54, 2, 1, 150); }
    else if (key === 'chorus') { const second = t > DUR * 0.645; /* later in the film the chorus props swap sides */ ch(second ? 1640 : 290, 88, 2, 0, 240); ch(second ? 290 : 1640, 88, 2, 1, 240); P.push({ k: 'torus', x: second ? 470 : 1450, c: 945, R: 46, rr: 16, th: spin * 1.6 }); }
    else if (key === 'studio') { P.push({ k: 'torus', x: 310, c: 900, R: 105, rr: 26, th: spin }); P.push({ k: 'torus', x: 1610, c: 900, R: 105, rr: 26, th: -spin }); }
    return P;
  }
  function drawProp(g, p, L) {
    if (p.k === 'chrome') {
      const cv = chrome(p.r, p.rot, L.sky, L.A, L.B), sq = p.roll ? Math.exp(-p.land * 14) * 0.08 : p.h < 4 ? Math.exp(-p.land * 16) * 0.2 : 0;
      const sx = 1 + sq * 0.6, sy = 1 - sq, D = cv.width;
      g.drawImage(cv, p.x - D / 2 * sx, p.c - p.h - D * sy, D * sx, D * sy);
    } else if (p.k === 'red') { const D = p.r * 2.13; g.drawImage(REDBALL, p.x - D / 2, p.c - D, D, D); }
    else if (p.k === 'cone') { const s = p.s || 1; g.drawImage(CONE, p.x - 75 * s, p.c - 185 * s, 150 * s, 190 * s); }
    else if (p.k === 'torus') torus(g, p.x, p.c - p.R * 0.42 - p.rr, p.R, p.rr, p.th, p.tilt ?? 0.62, Math.round(p.R * 1.5));
  }
  function contactShadow(g, p) {
    const w = p.k === 'chrome' ? p.r * (1.1 - Math.min(0.6, p.h / 400)) : p.k === 'red' ? p.r : p.k === 'cone' ? 60 * (p.s || 1) : p.R + p.rr;
    g.fillStyle = 'rgba(10,20,35,.38)'; g.beginPath(); g.ellipse(p.x, p.c + 2, w, w * 0.14, 0, 0, TAU); g.fill();
  }

  // ---------- wireframe world (bridge) and the wireframe pass of transitions ----------
  function wireWorld(g, t, o = {}) {
    const col = o.col || '#ff6ec7';
    if (!o.noFill) {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#07051a'); bg.addColorStop(0.44, '#1d0f45'); bg.addColorStop(0.45, '#0b0920'); bg.addColorStop(1, '#0b0920');
      g.fillStyle = bg; g.fillRect(0, o.y0 || 0, W, H - (o.y0 || 0));
    }
    g.save(); if (o.y0) { g.beginPath(); g.rect(0, o.y0, W, H - o.y0); g.clip(); }
    g.strokeStyle = col; g.lineWidth = 1.5; g.globalAlpha = 0.75;
    g.beginPath(); g.moveTo(0, HZ); g.lineTo(W, HZ); g.stroke();
    g.beginPath();
    for (let i = -30; i <= 30; i++) { const X = (i + 0.5) * TX; g.moveTo(VPX + X * 2, HZ + 2); g.lineTo(VPX + X * (H - HZ), H); }
    const cam = (o.cam ?? 0) % (2 * TZ);
    for (let j = 0; j < 400; j++) { const Z = j * TZ - cam; if (Z <= 0) continue; const y = HZ + 1 / Z; if (y > H) continue; if (y - HZ < 6) break; g.moveTo(0, y); g.lineTo(W, y); }
    g.stroke();
    // wire mountains along the horizon
    const r = M.rng(5); g.globalAlpha = 0.6; g.beginPath(); g.moveTo(0, HZ); for (let x = 0; x <= W; x += 70) g.lineTo(x, HZ - (0.3 + r() * 0.7) * 120); g.stroke();
    g.restore();
  }
  function wireSphere(g, cx, cy, r, th, col) {
    g.save(); g.strokeStyle = col; g.lineWidth = 2;
    for (let k = 0; k < 8; k++) { const a = th + k / 8 * Math.PI, rx = Math.abs(Math.cos(a)) * r; g.beginPath(); g.ellipse(cx, cy, Math.max(0.5, rx), r, 0, 0, TAU); g.stroke(); }
    for (let k = 1; k < 6; k++) { const yy = -r + k * r / 3, rx = Math.sqrt(Math.max(0, r * r - yy * yy)); g.beginPath(); g.ellipse(cx, cy + yy, rx, rx * 0.22, 0, 0, TAU); g.stroke(); }
    g.restore();
  }

  // ---------- extruded plastic letters ----------
  const TXT = mk(W, H), TG = TXT.getContext('2d');
  const REF = mk(W, H), RG = REF.getContext('2d');
  function extVec(cx, cy, size) { const vx = VPX - cx, vy = HZ - cy, l = Math.hypot(vx, vy) || 1; const d = size * 0.11; return [vx / l * d, vy / l * d]; }
  // one word: shadow -> extrusion -> teal rim -> gradient face -> hard spec band. p = scanline render progress
  function word(g, str, x, y, size, base, o = {}) {
    const p = o.p ?? 1, top = y - size * 0.78, bot = y + size * 0.1, f = `400 ${size}px "${BL}"`;
    g.font = f; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; if ('letterSpacing' in g) g.letterSpacing = (size * 0.01) + 'px';
    const wd = g.measureText(str).width, [ex, ey] = extVec(x + wd / 2, y - size * 0.35, size);
    // flat low-sample preview: ink outline + flat face, legible on every backdrop (bright sky or the dark wire grid)
    const flat = () => {
      g.lineJoin = 'round'; g.lineWidth = Math.max(4, size * 0.035); g.strokeStyle = C.ink; g.strokeText(str, x + ex * 0.5, y + ey * 0.5); g.fillStyle = css(mix(rgb(base), VIO, 0.55)); g.fillText(str, x + ex * 0.5, y + ey * 0.5);
      g.strokeText(str, x, y); g.fillStyle = css(mix(rgb(base), [200, 190, 220], 0.35)); g.fillText(str, x, y);
    };
    // unsung words wait as that flat preview with the pink wireframe of their extrusion still showing
    const ghost = () => { flat(); g.lineWidth = 1.6; g.strokeStyle = o.wire || 'rgba(255,175,232,.75)'; g.strokeText(str, x + ex, y + ey); };
    if (p <= 0) { if (o.mode !== 'ref') ghost(); if ('letterSpacing' in g) g.letterSpacing = '0px'; return wd; }
    if (p < 1 && o.mode === 'ref') { if ('letterSpacing' in g) g.letterSpacing = '0px'; return wd; }
    // the onset render pass is clipped to THIS word's own box (face + extrusion), never the line
    const bx0 = x + Math.min(0, ex) - size * 0.06, bx1 = x + wd + Math.max(0, ex) + size * 0.06, by0 = top + Math.min(0, ey) - size * 0.08, by1 = bot + Math.max(0, ey) + size * 0.1;
    const yS = by0 + p * (by1 - by0);
    if (p < 1) {
      // flat first pass (low-sample preview): the whole word is already legible, the shaded pass scans down over it
      g.save(); g.beginPath(); g.rect(bx0, yS, bx1 - bx0, by1 - yS + 2); g.clip();
      flat();
      g.restore();
    }
    g.save();
    if (p < 1) { g.beginPath(); g.rect(bx0, by0, bx1 - bx0, yS - by0); g.clip(); }
    const b = rgb(base), dark = mix(b, VIO, 0.7), side = mix(b, VIO, 0.42);
    const N = 7; g.lineJoin = 'round';
    g.lineWidth = Math.max(5, size * 0.05); g.strokeStyle = C.ink; g.strokeText(str, x + ex, y + ey);
    for (let k = N; k >= 1; k--) { const q = k / N; g.fillStyle = css(mix(side, dark, q)); g.fillText(str, x + ex * q, y + ey * q); }
    g.lineWidth = Math.max(4, size * 0.035); g.strokeStyle = C.ink; g.strokeText(str, x, y);
    g.fillStyle = 'rgba(90,205,205,1)'; g.fillText(str, x - Math.max(2, size * 0.02), y);
    const fg = g.createLinearGradient(0, top, 0, y);
    fg.addColorStop(0, css(mix(b, WHITE, 0.6))); fg.addColorStop(0.22, css(mix(b, WHITE, 0.15))); fg.addColorStop(0.58, base); fg.addColorStop(1, css(mix(b, VIO, 0.38)));
    g.fillStyle = fg; g.fillText(str, x, y);
    const sg = g.createLinearGradient(0, top, 0, y);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.13, 'rgba(255,255,255,0)'); sg.addColorStop(0.13, 'rgba(255,255,255,.78)'); sg.addColorStop(0.22, 'rgba(255,255,255,.78)'); sg.addColorStop(0.22, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sg; g.fillText(str, x, y);
    g.restore();
    if (p < 1) { g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(bx0, yS - 1.5, bx1 - bx0, 3); }
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    return wd;
  }
  function shadowWord(g, str, x, y, size, off, p = 1) {
    g.save(); g.beginPath(); g.rect(0, 0, W, GY - 30); g.clip();
    g.font = `400 ${size}px "${BL}"`; if ('letterSpacing' in g) g.letterSpacing = (size * 0.01) + 'px';
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const dx = off[0] * size, dy = off[1] * size, top = y - size * 0.78;
    if (p < 1) { const wd = g.measureText(str).width; g.beginPath(); g.rect(x + dx - size * 0.1, top + dy - size * 0.1, wd + size * 0.2, (size * 1.1) * p + size * 0.1); g.clip(); }
    g.fillStyle = 'rgba(34,14,66,.55)'; g.fillText(str, x + dx, y + dy);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.restore();
  }
  const LAYC = {};
  function lay(g, key, words, o) {
    if (LAYC[key]) return LAYC[key];
    const toks = words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    let best;
    for (const s of o.sizes) {
      const L = M.layoutWords(g, toks, { size: s, family: BL, weight: 400, tracking: 0.01, maxW: o.maxW, lineH: 1.07, align: o.align });
      const wd = Math.max(...L.map((q) => q.x + q.width)) - Math.min(...L.map((q) => q.x));
      best = { L, s, w: wd, rows: L.rows, lh: s * 1.07 };
      if (L.rows <= (o.rows || 3) && (L.rows - 1) * s * 1.07 + s * 0.8 <= o.maxH && wd <= o.maxW + 1) { best.ok = 1; break; }
    }
    // long lines (narration, long or accented words): more rows, then smaller steps down to a readable floor
    if (!best.ok) for (const s of [o.sizes[o.sizes.length - 1], 104, 96, 88, 80, 72]) {
      const L = M.layoutWords(g, toks, { size: s, family: BL, weight: 400, tracking: 0.01, maxW: o.maxW, lineH: 1.07, align: o.align });
      const wd = Math.max(...L.map((q) => q.x + q.width)) - Math.min(...L.map((q) => q.x));
      best = { L, s, w: wd, rows: L.rows, lh: s * 1.07 };
      if ((L.rows - 1) * s * 1.07 + s * 0.95 <= o.maxH && wd <= o.maxW + 1) break;
    }
    return (LAYC[key] = best);
  }

  // stage: [floor reflections of props + text] -> contact shadows -> props -> transition wire pass -> text
  // items: [{str, x, y, size, base, p, out, wire}] in absolute coordinates
  function stage(g, c, items, o = {}) {
    const S = sceneOf(c.cue, c.t), L = LAYOUT[S.key], t = c.t;
    const props = propsOf(S.key, c.cue, t);
    const lowY = items.length ? Math.max(...items.map((it) => it.y)) : 0;
    const drawItems = (ctx, mode, bottomOnly) => {
      for (const it of items) {
        if (it.p <= 0 && mode === 'ref') continue;
        if (bottomOnly && it.y < lowY - 1) continue;
        const out = it.out || 0, dy = M.ease.inExpo(out) * (it.size * 1.15);
        ctx.save();
        if (out > 0) { ctx.beginPath(); ctx.rect(0, 0, W, (it.ground ?? L.ground) + it.size * 0.12); ctx.clip(); }
        word(ctx, it.str, it.x, it.y + dy, it.size, it.base, { p: it.p, mode, wire: it.wire });
        ctx.restore();
      }
    };
    if (S.key === 'wire') {
      for (const p of props) drawProp(g, p, L);
    } else {
      RG.clearRect(0, L.floorTop, W, H - L.floorTop);
      for (const p of props) { RG.save(); RG.translate(0, 2 * p.c); RG.scale(1, -1); drawProp(RG, p, L); RG.restore(); }
      // text stands at the wall foot (room) or on the studio floor and mirrors there; in the open plane it floats over the horizon, so it casts no floor reflection
      const refA = (L.floorTop === HZ && S.key !== 'studio') ? 0 : (1 - capPresence(t)) * (o.refA ?? 1) * 0.6;
      if (items.length && refA > 0.01) { RG.save(); RG.globalAlpha = refA; RG.translate(0, 2 * L.mirror); RG.scale(1, -1); drawItems(RG, 'ref', true); RG.restore(); }
      // reflections fade with distance from their contact line
      RG.save(); RG.globalCompositeOperation = 'destination-out'; const fg = RG.createLinearGradient(0, L.floorTop, 0, H); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,.7)'); RG.fillStyle = fg; RG.fillRect(0, L.floorTop, W, H - L.floorTop); RG.restore();
      { const ft = L.floorTop + 1; g.save(); g.globalAlpha = S.key === 'studio' ? 0.42 : 0.32; g.drawImage(REF, 0, ft, W, H - ft, 0, ft, W, H - ft); g.restore(); }
      for (const p of props) contactShadow(g, p);
      for (const p of props) drawProp(g, p, L);
    }
    // transition: the new shot renders top-to-bottom over its own wireframe preview (0.34 s)
    const tl = t - S.shot;
    if (S.shot > 0.5 && tl < 0.34) {
      const yS = M.ease.inOutSine(clamp(tl / 0.34)) * H;
      wireWorld(g, t, { y0: yS, col: '#ff8fd6' });
      g.fillStyle = '#ffffff'; g.fillRect(0, yS - 2, W, 4);
    }
    if (!items.length) return;
    if (L.shadow && !o.noShadow) for (const it of items) if (it.p > 0 && (it.out || 0) < 1) shadowWord(g, it.str, it.x, it.y + M.ease.inExpo(it.out || 0) * it.size * 1.15, it.size, L.shadow, it.p);
    drawItems(g, 'main');
  }
  const revealP = (t, s0, d = 0.12) => clamp((t - s0) / d);
  // big ray-traced rows that must fit maxW: keep the given rows when they fit at >= min, else re-wrap the text, down to a readable floor
  function fitRows(g, rows, maxW, min, max, maxRows = 4) {
    const fo = { family: BL, weight: 400, tracking: 0.01 };
    let size = Math.min(...rows.map((r) => M.fit(g, r, maxW, { family: BL, weight: 400 }, min, max)));
    if (rows.every((r) => M.measure(g, r, { ...fo, size }) <= maxW * 1.02 + 4)) return { rows, size };   // M.fit sizes without tracking: allow the 1% letter spacing
    const text = rows.join(' ');
    for (let s = Math.min(size, min); s >= 56; s -= 8) {
      const R = M.wrap(g, text, maxW, { ...fo, size: s });
      if (R.length <= maxRows && R.every((r) => M.measure(g, r, { ...fo, size: s }) <= maxW)) return { rows: R, size: s };
    }
    return { rows: M.wrap(g, text, maxW, { ...fo, size: 56 }), size: 56 };
  }
  // the film's own name, for the frames before the first cue and an empty call to action
  const TITLE_CUE = CUES.find((c) => c.type === 'title' && c.text);
  const FILM_NAME = (window.TIMELINE.title || (TITLE_CUE && TITLE_CUE.text) || (FACTS[0] && FACTS[0].big) || '').trim();

  // ---------- small text on plastic tiles (kickers, labels, captions) ----------
  function tile(g, str, x, y, size, o = {}) {
    const fam = o.family || AR, wt = o.weight || 700, tr = o.tracking ?? 0.06;
    const tw = M.measure(g, str, { size, family: fam, weight: wt, tracking: tr });
    const w = tw + size * 1.3, h = size * 1.9, th = Math.max(6, size * 0.22);
    const X = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    const p = o.p ?? 1, out = o.out ?? 0; if (p <= 0 || out >= 1) return w;
    const base = o.base || '#f3eee6', b = rgb(base);
    g.save();
    if (out > 0) { g.globalAlpha = 1 - (out * out); g.translate(0, (out * out) * 26); }
    if (p < 1) { g.beginPath(); g.rect(X - 10, y - 10, w + 20, (h + th + 20) * p); g.clip(); }
    M.rr(g, X, y + th, w, h, 10); g.fillStyle = css(mix(b, VIO, 0.6)); g.fill();
    g.lineWidth = 3; g.strokeStyle = C.ink; g.stroke();
    const path = new Path2D(); path.roundRect(X, y, w, h, 10);
    plastic(g, path, base, X + w * 0.1, y + h * 0.2, Math.max(w * 0.95, h * 2), { spec: 0, dark: 0.22 });
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(X + h * 0.42, y + h * 0.2, h * 0.26, h * 0.08, -0.15, 0, TAU); g.fill();
    g.lineWidth = 2.5; g.strokeStyle = C.ink; g.stroke(path);
    M.text(g, str, X + size * 0.65, y + h / 2 + size * 0.36, { size, family: fam, weight: wt, tracking: tr, color: o.fg || C.ink });
    g.restore();
    if (p < 1) { const yy = y - 10 + (h + th + 20) * p - 1.5; g.fillStyle = '#fff'; g.fillRect(X - 30, yy, 20, 3); g.fillRect(X + w + 10, yy, 20, 3); }
    return w;
  }

  // a tile line that would run off the frame wraps onto further tiles; returns the number of rows drawn
  function tiles(g, str, x, y, size, step, o = {}, maxW = W - 2 * MG - 60) {
    const f = { size, family: o.family || AR, weight: o.weight || 700, tracking: o.tracking ?? 0.06 };
    const rows = M.measure(g, str, f) + size * 1.3 <= maxW ? [str] : M.wrap(g, str, maxW - size * 1.3, f);
    rows.forEach((r, i) => tile(g, r, x, y + (o.up ? -(rows.length - 1 - i) : i) * step, size, o));
    return rows.length;
  }

  // ---------- section look (bg) ----------
  window.STYLE = {
    name: 'eraraytrace',
    fonts: [`400 100px "${BL}"`, `700 30px "${AR}"`, `800 30px "${AR}"`],
    bg(g, c) {
      const S = sceneOf(c.cue, c.t), t = c.t;
      if (S.key === 'chorus') {
        g.drawImage(CH_SKY, 0, 0);
        const i = Math.max(0, M.lastOf(BEATS, t)), bt = BEATS[i] ?? 0, nx = BEATS[i + 1] ?? bt + 0.4;
        const ph = (i % 2) * 0.5 + 0.5 * M.ease.outQuint(clamp((t - bt) / (nx - bt)));
        const k = Math.floor(ph * 12) % 12; const fl = CH_FLOOR[t > DUR * 0.65 ? 11 - k : k];
        g.drawImage(fl, 0, HZ + 1, W, H - HZ - 1, 0, HZ + 1, W, H - HZ - 1);
      } else if (S.key === 'studio') g.drawImage(STUDIO, 0, 0);
      else if (S.key === 'wire') {
        const i = Math.max(0, M.lastOf(BEATS, t)), bt = BEATS[i] ?? 0;
        wireWorld(g, t, { cam: (i + M.ease.outQuint(clamp((t - bt) / 0.3))) * TZ });
        wireSphere(g, 1660, 800, 120, t * 0.8 + ratchet(t) * 0.6, 'rgba(140,255,230,.85)');
        g.save(); g.strokeStyle = 'rgba(255,230,140,.85)'; g.lineWidth = 2; const cx = 1400, cb = 900;
        for (let k = 0; k < 10; k++) { const a = t * 0.8 + k / 10 * TAU; g.beginPath(); g.moveTo(cx, cb - 190); g.lineTo(cx + Math.cos(a) * 70, cb + Math.sin(a) * 14); g.stroke(); }
        g.beginPath(); g.ellipse(cx, cb, 70, 14, 0, 0, TAU); g.stroke(); g.restore();
      } else g.drawImage(PLATE[S.key], 0, 0);
      if (!c.cue) {
        // before the first cue the opening frame is a finished title card of the film's own name, never an empty set
        const first = CUES.length ? CUES[0].t0 : DUR;
        if (FILM_NAME && t < first) {
          const F = fitRows(g, [FILM_NAME.toUpperCase()], 1560, 100, 170), L = LAYOUT[S.key], lh = F.size * 1.07, out = M.map(t, first - 0.25, first);
          stage(g, c, F.rows.map((r, i) => { const wd = M.measure(g, r, { size: F.size, family: BL, weight: 400, tracking: 0.01 }); return { str: r, x: 960 - wd / 2, y: L.ground - (F.rows.length - 1 - i) * lh, size: F.size, base: i === F.rows.length - 1 && F.rows.length > 1 ? C.red : C.cream, p: 1, out }; }));
        } else stage(g, c, []);
      }
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c, S = sceneOf(cue, t), L = LAYOUT[S.key];
        const first = cue.t0 < 0.05, LT = first ? lt + 2 : lt;
        const words = cue.text.split(' ');
        const rows0 = words.length <= 2 ? [cue.text] : words.length === 4 ? [words.slice(0, 2).join(' '), words[2], words[3]] : [words.slice(0, 2).join(' '), words.slice(2).join(' ')];
        const F = fitRows(g, rows0, 1560, 100, first ? 220 : 170), size = F.size, rows = F.rows;
        const lh = size * 1.07, ground = L.ground;
        const out = M.map(lt, dur - 0.22, dur);
        const items = rows.map((r, i) => {
          const y = ground - (rows.length - 1 - i) * lh, wd = M.measure(g, r, { size, family: BL, weight: 400, tracking: 0.01 });
          return { str: r, x: 960 - wd / 2, y, size, base: i === rows.length - 1 && rows.length > 1 ? C.red : C.cream, p: revealP(LT, 0.15 + i * 0.16, 0.3), out, ground };
        });
        stage(g, c, items);
        const top = ground - (rows.length - 1) * lh - size * 0.8;
        const tout = M.map(lt, dur - 0.14, dur);
        if (cue.kicker) tile(g, cue.kicker.toUpperCase(), 960, rows === rows0 ? top - 130 : Math.max(MG - 20, top - 130), 36, { align: 'center', p: revealP(LT, 0.05, 0.2), out: tout });
        if (cue.sub) tiles(g, cue.sub, 960, ground + 70, 36, 80, { align: 'center', p: revealP(LT, 0.6, 0.2), out: tout, weight: 600, tracking: 0.02 });
      },

      lyric(g, cue, c) {
        const { t } = c, S = sceneOf(cue, t), L = LAYOUT[S.key];
        const li = lineIdx(cue, t), line = cue.lines[li], next = cue.lines[li + 1];
        const items = [];
        const exitT = Math.min(line.t1 + 0.15, next ? next.t0 - 0.3 : Infinity, cue.t1 - 0.12);
        if (t < exitT + 0.13) {
          const T = lay(g, line.text + '|' + S.key, line.words, { maxW: L.maxW, maxH: L.ground - MG - 20, sizes: L.sizes, align: L.align });
          const oy = L.ground - (T.rows - 1) * T.lh, out = M.map(t, exitT, exitT + 0.13);
          T.L.forEach((w, i) => {
            const hero = HERO.test(bare(w.w));
            // each word renders on its own timestamp, but a slow line never waits long: by 0.6 s in, the rest cascade in quickly
            const s0 = Math.min(w.s - 0.06, line.t0 + 0.6 + i * 0.08);
            items.push({ str: w.w, x: L.x0 + w.x, y: oy + w.y, size: T.s, base: hero ? C.red : C.cream, p: revealP(t, s0, 0.12), out });
          });
        }
        stage(g, c, items);
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c, S = sceneOf(cue, t), L = LAYOUT[S.key];
        const out = M.map(lt, dur - 0.2, dur);
        const size = Math.min(250, M.fit(g, cue.big, 1300, { family: BL, weight: 400 }, M.measure(g, cue.big, { size: 110, family: BL, weight: 400 }) > 1640 ? 72 : 110, 250));
        const wd = M.measure(g, cue.big, { size, family: BL, weight: 400, tracking: 0.01 });
        stage(g, c, [{ str: cue.big, x: 960 - wd / 2, y: L.ground, size, base: C.red, p: revealP(lt, 0.1, 0.3), out }]);
        const tout = M.map(lt, dur - 0.12, dur), a = (k) => revealP(lt, k, 0.2);
        if (cue.kicker) tile(g, cue.kicker.toUpperCase(), 960, L.ground - size * 0.8 - 130, 36, { align: 'center', p: a(0.02), out: tout });
        const lines = cue.label ? M.wrap(g, cue.label, 1150,  { size: 40, family: AR, weight: 700, tracking: 0.02 }) : [];
        lines.forEach((l, i) => tile(g, l, 960, L.ground + 64 + i * 92, 40, { align: 'center', p: a(0.42 + i * 0.08), out: tout, tracking: 0.02 }));
        if (cue.note) tile(g, cue.note.toUpperCase(), 960, L.ground + 64 + lines.length * 92 + 10, 30, { align: 'center', p: a(0.6), out: tout, base: '#ece6f4', fg: '#2a0f4f', weight: 800 });
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c, S = sceneOf(cue, t), L = LAYOUT[S.key];
        const i = Math.max(0, M.lastOf(cue.items, t)), it = cue.items[i], nxt = cue.items[i + 1];
        const out = Math.max(M.map(lt, dur - 0.2, dur), nxt ? M.map(t, nxt.t - 0.14, nxt.t) : 0);
        const size = Math.min(230, M.fit(g, it.big, 1300, { family: BL, weight: 400 }, M.measure(g, it.big, { size: 110, family: BL, weight: 400 }) > 1640 ? 72 : 110, 230));
        const wd = M.measure(g, it.big, { size, family: BL, weight: 400, tracking: 0.01 });
        stage(g, c, [{ str: it.big, x: 960 - wd / 2, y: L.ground, size, base: C.red, p: revealP(t, it.t + 0.02, 0.18), out }]);
        if (cue.kicker) tile(g, cue.kicker.toUpperCase(), 960, L.ground - size * 0.8 - 130, 36, { align: 'center', p: revealP(lt, 0, 0.16), out: M.map(lt, dur - 0.12, dur) });
        if (it.label) tiles(g, it.label.toUpperCase(), 960, L.ground + 64, 40, 92, { align: 'center', p: revealP(t, it.t + 0.1, 0.16), out, weight: 800 });
        // the tally: one tile per item along the front of the floor, every item present from the start (the current one lit,
        // the ones still to come on darker tiles); more than three items go on two rows so each tile stays legible
        const n = cue.items.length, cols = n > 3 ? Math.ceil(n / 2) : n, nr = Math.ceil(n / cols), TS = 30, step = 72;
        const slot = (W - 2 * MG) / cols, tallyY = H - MG - 58 - (nr - 1) * step - M.ease.inOutCubic(capPresence(t)) * 90;   // a caption owns the bottom band: the tally steps up over it
        const tf = { size: TS, family: AR, weight: 800, tracking: 0.06 }, tout2 = M.map(lt, dur - 0.12, dur);
        cue.items.forEach((q, k) => {
          let str = q.label ? `${q.big} · ${q.label.toUpperCase()}` : q.big;
          if (M.measure(g, str, tf) + TS * 1.3 > slot - 20) str = q.big;
          while (str.length > 3 && M.measure(g, str, tf) + TS * 1.3 > slot - 20) str = str.slice(0, -2).trimEnd() + '…';
          const r = Math.floor(k / cols), cc = k % cols, inRow = Math.min(cols, n - r * cols), x = 960 + (cc - (inRow - 1) / 2) * slot;
          const seen = t >= q.t;
          tile(g, str, x, tallyY + r * step, TS, { align: 'center', p: revealP(lt, 0.1 + k * 0.05, 0.16), out: tout2, weight: 800, base: k === i && seen ? '#ffffff' : seen ? '#d9d2e2' : '#a99cbf', fg: seen ? C.ink : '#2a0f4f' });
        });
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        tiles(g, cue.text, MG, H - MG - 66, 32, 74, { p: revealP(lt, 0, 0.2), out: M.map(lt, dur - 0.12, dur), weight: 700, tracking: 0.02, up: 1 });
      },

      cta(g, cue, c) {
        const { t, lt } = c, S = sceneOf(cue, t), L = LAYOUT[S.key];
        // an empty call to action falls back to the film's own name (never an empty stage)
        const F = fitRows(g, (cue.text || FILM_NAME.toUpperCase()).split('|').map((s) => s.trim()).filter(Boolean), 1500, 90, 170, 3), lines = F.rows, size = F.size;
        const lh = size * 1.07, ground = 470;
        const items = lines.map((l, i) => { const wd = M.measure(g, l, { size, family: BL, weight: 400, tracking: 0.01 }); return { str: l, x: 960 - wd / 2, y: ground - (lines.length - 1 - i) * lh, size, base: i === lines.length - 1 ? C.red : C.cream, p: revealP(lt, 0.25 + i * 0.2, 0.32), ground }; });
        stage(g, c, items, { refA: 0 });
        const top = ground - (lines.length - 1) * lh - size * 0.8;
        if (cue.kicker) tile(g, cue.kicker.toUpperCase(), 960, Math.max(MG, top - 110), 28, { align: 'center', p: revealP(lt, 0.9, 0.2) });
        if (cue.date) tile(g, cue.date, 960, ground + 56, 50, { align: 'center', p: revealP(lt, 1.1, 0.25), base: '#c01f33', fg: '#ffffff', family: BL, weight: 400, tracking: 0.04 });
        const sub = cue.sub ? cue.sub.split(' · ') : [];
        let sy = ground + (cue.date ? 176 : 70);
        sub.forEach((s, i) => { sy += 78 * tiles(g, s, 960, sy, 30, 78, { align: 'center', p: revealP(lt, 1.5 + i * 0.12, 0.18), weight: 600, tracking: 0.01 }); });
      },
    },
    post(g, c) {
      // a whisper of the same 4x4 ordered dither over live gradients, screen-aligned (never swims)
      g.save(); g.globalAlpha = 0.035; g.globalCompositeOperation = 'overlay'; g.fillStyle = g.createPattern(DTILE, 'repeat'); g.fillRect(0, 0, W, H); g.restore();
    },
  };
})();
