/* STYLE: teardown — "Exploded Teardown" (ported from Lemo-Opuscar "Exploded Teardown", MIT, © 2026 LemoLab).
 * One product (a 4×3 pad module: tray, brass posts, circuit board, plate, keypads) lit like a studio packshot
 * on a graphite seamless and taken apart on one axis. A software orbit camera (orthographic, monotone-cubic
 * keyed, never stops) travels between the layers. Every word hangs in one label column joined to a named
 * point on the part by a leader (dot, diagonal, horizontal); numbers are drawn as dimension lines in the
 * object's own projection, in the one accent. Materials: soft-sheen plastic, clearcoat board painted from a
 * drawn layout (traces in raised relief, gold pads, vias, silkscreen), brushed anodised plate, brass posts.
 * Light: warm key from above front, cool rim on the back edges, softbox reflection that slides with the orbit,
 * soft contact shadows. Ground #34363a → #0d0e10, ink #f1efe9 (names) / 62 % (specs), accent #ff6b3d.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const C = {
    g0: '#34363a', g1: '#0d0e10', ink: '#f1efe9', dim: 'rgba(241,239,233,0.62)', ghost: 'rgba(241,239,233,0.15)', spec: 'rgba(241,239,233,0.84)',
    acc: '#ff6b3d', line: 'rgba(241,239,233,0.78)', plate: 'rgba(14,15,17,0.8)',
  };
  const SANS = 'Inter', MONO = 'JetBrains Mono';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const FIRST = MAIN[0] || null, DUR = TL.duration || (CUES.length ? CUES[CUES.length - 1].t1 : 60);
  // song-relative landmarks (tuned on a 217 s song: "late" verses after ~90 s, the closing outro after ~195 s)
  const LATE = DUR * 0.415, CLOSE = DUR * 0.9;
  const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; };
  const rgb = (c, k) => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
  const pad2 = (n) => String(n).padStart(2, '0');

  // ---------------- product geometry (mm, z up) ----------------
  const PPM = 4, GAP = 30;
  const KX = [-57, -19, 19, 57], KY = [-38, 0, 38];
  const PADS = [];
  for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) {
    const x = KX[q], y = KY[r];
    const tone = (q === 3 && r === 0) ? 'acc' : (q === 0 ? 'grey' : 'white');
    PADS.push({ x, y, tone, d: Math.hypot(x + 57, y + 38) / Math.hypot(114, 76) });
  }
  const POSTS = [[-78, -48], [78, -48], [78, 48], [-78, 48]];
  const LEDS = PADS.map((p) => [p.x, p.y + 11]);
  const CHIP = [0, -19];
  const MAT = {
    tray: [62, 65, 71], pcb: [58, 86, 62], plate: [92, 96, 104], chip: [44, 45, 50], led: [222, 219, 210],
    white: [231, 226, 215], grey: [146, 150, 157], acc: [255, 107, 61],
  };

  // ---------------- textures, painted once at load ----------------
  const rnd = M.rng(6006);
  const TEX_PCB = mk(168 * PPM, 108 * PPM, (x) => {
    x.scale(PPM, PPM); x.translate(84, 54);              // mm, origin at board centre, +y = back
    const gr = x.createLinearGradient(-84, -54, 84, 54); gr.addColorStop(0, '#225c3e'); gr.addColorStop(1, '#173f2b');
    x.fillStyle = gr; x.fillRect(-84, -54, 168, 108);
    // copper pour (slightly lighter under the mask), clearances around footprints
    x.fillStyle = 'rgba(70,140,95,0.16)'; x.fillRect(-80, -50, 160, 100);
    x.fillStyle = 'rgba(10,30,20,0.35)';
    PADS.forEach((p) => { x.fillRect(p.x - 10, p.y - 10, 20, 20); });
    x.fillRect(CHIP[0] - 10, CHIP[1] - 10, 20, 20);
    // traces: raised relief (shadow line, then a lighter crest), 45° bends, vias at the bends
    const trace = (pts, w) => {
      x.lineJoin = 'round'; x.lineCap = 'round';
      x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0] + 0.25, p[1] + 0.3) : x.moveTo(p[0] + 0.25, p[1] + 0.3)));
      x.strokeStyle = 'rgba(6,24,14,0.85)'; x.lineWidth = w + 0.35; x.stroke();
      x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
      x.strokeStyle = '#3f9463'; x.lineWidth = w; x.stroke();
      x.strokeStyle = 'rgba(160,230,180,0.25)'; x.lineWidth = w * 0.35; x.stroke();
    };
    const via = (vx, vy) => { x.fillStyle = '#c9a44a'; x.beginPath(); x.arc(vx, vy, 0.9, 0, TAU); x.fill(); x.fillStyle = '#10261a'; x.beginPath(); x.arc(vx, vy, 0.4, 0, TAU); x.fill(); };
    PADS.forEach((p, j) => {
      const sx = p.x + 3, sy = p.y + 5, ex = CHIP[0] + (j % 4 - 1.5) * 2.4, ey = CHIP[1] + (p.y > CHIP[1] ? 7 : -7);
      const my = sy + (ey > sy ? 4 + j % 3 : -(4 + j % 3)), dx = ex - sx, k = Math.sign(dx) * Math.min(Math.abs(dx), Math.abs(ey - my));
      const pts = [[sx, sy], [sx, my], [ex - k, my], [ex, my + (ey - my) * 0.0 + Math.abs(k) * Math.sign(ey - my)], [ex, ey]];
      trace(pts, 0.55); via(pts[2][0], pts[2][1]);
      const lx = p.x, ly = p.y + 11; trace([[lx + 2.5, ly], [lx + 7, ly], [lx + 7, ly - 6 - (j % 3)], [lx + 13, ly - 12]], 0.4);
    });
    for (let i = 0; i < 22; i++) {           // bus traces along the board edge
      const yy = -46 + i * 0.0 + (i % 2 ? 44 : -2) + (i >> 1) * 0.0, xx = -76 + i * 7;
      trace([[xx, -49], [xx, -47 + (i % 4)], [xx + 3, -44 + (i % 4)]], 0.4); void yy;
    }
    for (let i = 0; i < 40; i++) via(-78 + rnd() * 156, -50 + rnd() * 100);
    // footprints: silkscreen outline, two gold switch pads, centre hole, LED pads
    PADS.forEach((p) => {
      x.strokeStyle = 'rgba(232,229,220,0.75)'; x.lineWidth = 0.35; x.strokeRect(p.x - 9, p.y - 9, 18, 18);
      x.fillStyle = '#d4ae55';
      x.beginPath(); x.arc(p.x - 3.8, p.y + 2.5, 1.3, 0, TAU); x.fill();
      x.beginPath(); x.arc(p.x + 2.5, p.y + 5, 1.3, 0, TAU); x.fill();
      x.fillStyle = '#0c1f15'; x.beginPath(); x.arc(p.x, p.y, 2, 0, TAU); x.fill();
      x.fillStyle = '#d4ae55'; x.fillRect(p.x - 2.8, p.y + 10.2, 1.4, 1.6); x.fillRect(p.x + 1.4, p.y + 10.2, 1.4, 1.6);
      x.strokeStyle = 'rgba(232,229,220,0.6)'; x.strokeRect(p.x - 3.6, p.y + 9, 7.2, 4);
    });
    // chip footprint: pin rows
    x.fillStyle = '#d4ae55';
    for (let i = 0; i < 10; i++) { const o = -5.4 + i * 1.2; x.fillRect(CHIP[0] + o - 0.25, CHIP[1] - 7.6, 0.5, 1.4); x.fillRect(CHIP[0] + o - 0.25, CHIP[1] + 6.2, 0.5, 1.4); x.fillRect(CHIP[0] - 7.6, CHIP[1] + o - 0.25, 1.4, 0.5); x.fillRect(CHIP[0] + 6.2, CHIP[1] + o - 0.25, 1.4, 0.5); }
    x.strokeStyle = 'rgba(232,229,220,0.7)'; x.lineWidth = 0.35; x.strokeRect(CHIP[0] - 8.6, CHIP[1] - 8.6, 17.2, 17.2);
    // mounting holes
    POSTS.forEach(([px, py]) => { x.fillStyle = '#d4ae55'; x.beginPath(); x.arc(px, py, 3.2, 0, TAU); x.fill(); x.fillStyle = '#121416'; x.beginPath(); x.arc(px, py, 1.7, 0, TAU); x.fill(); });
    // edge connector pads at the back
    for (let i = 0; i < 12; i++) { x.fillStyle = '#d9b55c'; x.fillRect(-21 + i * 3.6, 48.5, 2, 4.5); }
    x.strokeStyle = 'rgba(200,240,210,0.25)'; x.lineWidth = 0.6; x.strokeRect(-83.7, -53.7, 167.4, 107.4);
  });
  const TEX_PLATE = mk(168 * PPM, 108 * PPM, (x) => {
    x.scale(PPM, PPM); x.translate(84, 54);
    const gr = x.createLinearGradient(-84, -54, 84, 54); gr.addColorStop(0, '#5a5e66'); gr.addColorStop(0.5, '#4a4e55'); gr.addColorStop(1, '#3f4248');
    x.fillStyle = gr; x.fillRect(-84, -54, 168, 108);
    for (let i = 0; i < 520; i++) {          // brushed grain
      const y = -54 + rnd() * 108, x0 = -84 + rnd() * 168, l = 10 + rnd() * 50;
      x.strokeStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${0.03 + rnd() * 0.05})`; x.lineWidth = 0.15 + rnd() * 0.2;
      x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + l, y); x.stroke();
    }
    const hole = (hx, hy, w, h) => {
      x.save(); x.globalCompositeOperation = 'destination-out'; x.fillRect(hx - w / 2, hy - h / 2, w, h); x.restore();
      x.strokeStyle = 'rgba(255,255,255,0.28)'; x.lineWidth = 0.4; x.beginPath(); x.moveTo(hx - w / 2, hy - h / 2 - 0.2); x.lineTo(hx + w / 2, hy - h / 2 - 0.2); x.stroke();
      x.strokeStyle = 'rgba(0,0,0,0.5)'; x.beginPath(); x.moveTo(hx - w / 2, hy + h / 2 + 0.2); x.lineTo(hx + w / 2, hy + h / 2 + 0.2); x.stroke();
    };
    PADS.forEach((p) => { hole(p.x, p.y, 14, 14); hole(p.x, p.y + 11, 6, 3.4); });
    hole(CHIP[0], CHIP[1], 18, 14);
    POSTS.forEach(([px, py]) => { x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(px, py, 1.8, 0, TAU); x.fill(); x.restore(); });
    x.strokeStyle = 'rgba(255,255,255,0.22)'; x.lineWidth = 0.5; x.strokeRect(-83.6, -53.6, 167.2, 107.2);
  });
  const TEX_TRAY = mk(180 * PPM, 120 * PPM, (x) => {
    x.scale(PPM, PPM); x.translate(90, 60);
    x.fillStyle = '#4b4e55'; x.fillRect(-90, -60, 180, 120);
    const gr = x.createLinearGradient(0, -57, 0, 57); gr.addColorStop(0, '#202226'); gr.addColorStop(1, '#2b2d32');
    x.fillStyle = gr; M.rr(x, -86, -56, 172, 112, 3); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 1.2; M.rr(x, -85.4, -55.4, 170.8, 110.8, 3); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 0.5; M.rr(x, -89.6, -59.6, 179.2, 119.2, 4); x.stroke();
    POSTS.forEach(([px, py]) => { x.fillStyle = '#3a3d43'; x.beginPath(); x.arc(px, py, 4.2, 0, TAU); x.fill(); x.fillStyle = '#17181b'; x.beginPath(); x.arc(px, py, 1.6, 0, TAU); x.fill(); });
    for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(255,255,255,0.05)'; x.fillRect(-60 + i * 15, -40, 1.2, 80); }   // ribs
  });
  const SHADOW = mk(260, 200, (x) => { x.filter = 'blur(18px)'; x.fillStyle = '#000'; x.fillRect(40, 40, 180, 120); });
  const VIG = mk(W, H, (x) => M.vignette(x, W, H, 0.4, '4,4,6'));
  const GLOW = mk(96, 96, (x) => { const r = x.createRadialGradient(48, 48, 0, 48, 48, 48); r.addColorStop(0, 'rgba(255,244,222,0.95)'); r.addColorStop(0.25, 'rgba(255,214,170,0.45)'); r.addColorStop(1, 'rgba(255,190,140,0)'); x.fillStyle = r; x.fillRect(0, 0, 96, 96); });
  const SWEEP = mk(3200, 1800, (x) => {
    x.scale(2, 2); const r = x.createRadialGradient(800, 430, 0, 800, 450, 760);
    r.addColorStop(0, '#3a3c41'); r.addColorStop(0.35, C.g0); r.addColorStop(0.75, '#16171a'); r.addColorStop(1, C.g1);
    x.fillStyle = r; x.fillRect(0, 0, 1600, 900);
  });

  // ---------------- monotone cubic camera keys (no overshoot, so a held macro holds) ----------------
  function monotone(keys) {
    const n = keys.length, T = keys.map((k) => k[0]), V = keys.map((k) => k[1]);
    if (n === 1) return () => V[0];
    const d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d[i] = (V[i + 1] - V[i]) / (T[i + 1] - T[i]);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
    }
    return (t) => {
      if (t <= T[0]) return V[0]; if (t >= T[n - 1]) return V[n - 1];
      let lo = 0, hi = n - 1; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (T[md] <= t) lo = md; else hi = md; }
      const h = T[hi] - T[lo], u = (t - T[lo]) / h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * V[lo] + (u3 - 2 * u2 + u) * h * m[lo] + (-2 * u3 + 3 * u2) * V[hi] + (u3 - u2) * h * m[hi];
    };
  }

  // ---------------- shots: one per cue, keyed per line ----------------
  const BASE = { az: 0.5, el: 0.5, s: 3.3, cx: 520, cy: 520, fl: 2, fx: 0, fy: 0, fa: 1 };
  const KEYS = [], EK = [[0, 0]], SHOT = new Map(), FACTN = new Map();
  const firstDown = (t) => { const d = M.A.downbeats || []; for (const x of d) if (x >= t) return x; return t; };
  let nFact = 0, nVerse = 0;
  MAIN.forEach((cue, ci) => {
    const key = (t, o) => KEYS.push([t, { ...BASE, ...o }]);
    const late = cue.t0 > LATE, sec = cue.type === 'lyric' ? (cue.section || 'verse') : cue.type;
    const sh = { side: 1, lights: cue.hero ? 1 : 0, anchors: [4, 3, 2, 0, 1], macro: false, sec };
    const per = (fn) => cue.lines.forEach((l, k) => key(Math.max(cue.t0 + 0.2, l.t0 + 0.25), fn(k, cue.lines.length)));
    if (cue.type === 'title') {
      if (ci === 0) { EK.push([0.01, 0]); key(0, { az: 0.5, el: 0.46, s: 4.3, cx: 540, cy: 560, fl: 1.4, fa: 0 }); key(cue.t1 - 0.1, { az: 0.64, el: 0.46, s: 4.3, cx: 540, cy: 560, fl: 1.4, fa: 0 }); sh.anchors = [4]; }
      else { EK.push([firstDown(cue.t0 + 0.7), 1]); key(cue.t0 + 0.7, { az: 0.72, el: 0.5, s: 3.6, cx: 540, cy: 545, fl: 1.8, fa: 0.5 }); key(cue.t1 - 0.2, { az: 0.9, el: 0.52, s: 3.2, cx: 540, cy: 530, fl: 2, fa: 0.8 }); sh.anchors = [4]; }
    } else if (cue.type === 'fact') {
      const k = nFact++; FACTN.set(cue, k + 1);
      EK.push([cue.t0 - 0.25, 0]);
      const az = 0.1 + 0.06 * (k % 3);
      key(cue.t0 + 0.45, { az, el: 0.44, s: 4.4, cx: 600, cy: 370, fl: 1.3, fa: 0 });
      key(cue.t1 - 0.15, { az: az + 0.07, el: 0.46, s: 4.45, cx: 600, cy: 370, fl: 1.3, fa: 0 });
      sh.anchors = [4];
    } else if (cue.type === 'facts') {
      EK.push([cue.t0 - 0.1, 1.05]);
      key(cue.t0 + 0.35, { az: 0.42, el: 0.5, s: 2.95, cx: 520, cy: 530, fl: 2, fa: 0.6 });
      key(cue.t1 - 0.1, { az: 0.5, el: 0.5, s: 2.95, cx: 520, cy: 530, fl: 2, fa: 0.6 });
      sh.anchors = [4, 3, 2, 0];
    } else if (cue.type === 'cta') {
      EK.push([cue.t0 - 0.2, 0]);
      key(cue.t0 + 0.6, { az: 0.06, el: 0.72, s: 3.7, cx: 520, cy: 340, fl: 1.3, fa: 0 });
      key(cue.t1, { az: 0.2, el: 0.74, s: 3.6, cx: 520, cy: 340, fl: 1.3, fa: 0 });
      sh.anchors = [4];
    } else if (sec === 'chorus' || (sec === 'outro' && cue.t0 > CLOSE)) {
      sh.side = -1; sh.lights = 1; sh.anchors = [4, 3, 2, 0, 1, 4, 3, 2];
      EK.push([cue.t0 - 0.2, sec === 'chorus' ? 1.15 : 1.0]);
      if (sec === 'chorus') per((k) => ({ az: late ? -0.2 - 0.1 * k : 0.95 - 0.1 * k, el: 0.56, s: 3.15, cx: 1390, cy: 520, fl: 2, fa: 1 }));
      else per(() => ({ az: 0.8, el: 0.5, s: 3.4, cx: 1380, cy: 520, fl: 2, fa: 1 }));
    } else if (sec === 'pre') {
      sh.macro = true; sh.anchors = ['chip', 'led', 3, 'led'];
      EK.push([cue.t0 - 0.2, 1.25]);
      per((k) => ({ az: 0.3 + 0.09 * k, el: 0.3, s: 6.8, cx: 470, cy: 560, fl: 2, fx: [-30, 8, 34, -12][k % 4], fy: -19, fa: 0 }));
    } else if (sec === 'call') {
      sh.macro = true; sh.lights = 2; sh.anchors = ['chip']; sh.side = -1;
      EK.push([cue.t0 - 0.2, 1.2]);
      key(cue.t0 + 0.3, { az: 0.5, el: 0.42, s: 6, cx: 1420, cy: 560, fl: 2, fx: 0, fy: -19, fa: 0 });
      key(cue.t1 - 0.1, { az: 0.56, el: 0.42, s: 7.6, cx: 1420, cy: 560, fl: 2, fx: 0, fy: -19, fa: 0 });
    } else if (sec === 'bridge') {
      sh.macro = true; sh.anchors = ['led', 3, 'chip', 2, 'led', 3, 'chip'];
      EK.push([cue.t0 - 0.2, 1.4]);
      per((k, n) => ({ az: 0.18 + 0.05 * k, el: 0.22, s: 4.1, cx: 400, cy: 560, fl: 2.5, fx: -30 + 30 * k / Math.max(1, n - 1), fy: 0, fa: 0 }));
    } else if (sec === 'outro') {
      sh.lights = 1;
      EK.push([cue.t0 - 0.2, 1.3]);
      per((k) => ({ az: 0.55 + 0.14 * k, el: 0.62, s: 2.7, cx: 540, cy: 520, fl: 2, fa: 1 }));
    } else { // verse
      if (!late && nVerse > 0) sh.parts = true;   // the second (and later early) verse shows the parts column
      nVerse++;
      EK.push([cue.t0 - 0.2, 0.85]);
      per((k) => late ? { az: -0.2 - 0.09 * k, el: 0.92, s: 3.0, cx: 520, cy: 470, fl: 2, fa: 1 }
        : { az: 0.3 + 0.06 * k, el: 0.5, s: 3.45, cx: 480, cy: 550, fl: [2.7, 2.1, 1.9, 2.5, 2.0, 2.4, 2.2][k % 7], fa: 1 });
    }
    SHOT.set(cue, sh);
    // hold the cue's last framing (drifting slightly) until its text has gone, then move
    let last = null; for (let i = KEYS.length - 1; i >= 0; i--) if (KEYS[i][0] <= cue.t1 && KEYS[i][0] >= cue.t0 - 0.5) { last = KEYS[i]; break; }
    if (last && cue.t1 - last[0] > 0.35) KEYS.push([cue.t1 - 0.02, { ...last[1], az: last[1].az + 0.03 }]);
  });
  KEYS.sort((a, b) => a[0] - b[0]);
  // part-label windows: a fixed column of indexed part labels (index, name, spec) joined by leaders,
  // drawn in bg so it can bridge cue boundaries. Specs describe only the drawn materials.
  // Each row names its part after a word from the cue's own text (emphasised words first) and gives the
  // drawn part's measured size (mm) as the spec, so no label is foreign to the video.
  const PARTS_FULL = [[4, '32 × 32 × 9'], [3, '168 × 108 × 1.5'], [2, '168 × 108 × 1.6'], [1, 'Ø 5.2 × 7.5'], [0, '180 × 120 × 10']];
  const PARTS_CHIP = [['chip', '12 × 12 × 1.2'], ['led', '3.6 × 2.8 × 0.9'], [2, '168 × 108 × 1.6']];
  const NAMEW = 176, nameCv = mk(4, 4, () => {}).getContext('2d');
  const cueWords = (cue) => (cue.lines ? cue.lines.flatMap((l) => (l.words || []).map((w) => w.w)) : String(cue.text || '').split(/\s+/));
  function partNames(cue, n) {
    const clean = (w) => String(w).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    const seen = new Set(), pool = [];
    const add = (w, pri) => { const x = clean(w), k = x.toLowerCase(); if (x.length < 3 || seen.has(k)) return; seen.add(k); pool.push([x, pri]); };
    const own = cueWords(cue);
    own.forEach((w) => { if (M.hero(w)) add(w, 0); });
    own.forEach((w) => { if (clean(w).length >= 4) add(w, 1); });
    TL.cues.forEach((c) => cueWords(c).forEach((w) => { if (clean(w).length >= 4) add(w, 2); }));
    const fit = (x) => M.measure(nameCv, x, { size: 34, family: SANS, weight: 600 }) <= NAMEW;
    const pick = pool.filter(([x]) => fit(x)).sort((a, b) => a[1] - b[1]).map(([x]) => x);
    const rest = pool.filter(([x]) => !fit(x)).map(([x]) => x);
    const out = pick.concat(rest).slice(0, n).map((x) => x.length <= 3 && x === x.toUpperCase() ? x : x.charAt(0).toUpperCase() + x.slice(1).toLowerCase());   // sentence case, acronyms kept
    while (out.length < n) out.push('');
    return out;
  }
  const PW = [];
  MAIN.forEach((cue) => {
    const sh = SHOT.get(cue);
    const rows = (R) => { const nm = partNames(cue, R.length); return R.map(([id, spec], i) => [id, nm[i], spec]); };
    if (sh.parts) PW.push({ cue, sh, t0: cue.t0 + 0.35, t1: cue.t1 - 0.25, base: PARTS_FULL, rows: null, mkRows: rows });
    if (sh.sec === 'call') PW.push({ cue, sh, t0: cue.t0 - 0.3, t1: cue.t1 - 0.2, base: PARTS_CHIP, rows: null, mkRows: rows });
  });
  const KK = []; for (const k of KEYS) { if (KK.length && k[0] - KK[KK.length - 1][0] < 0.3) KK[KK.length - 1] = k; else KK.push(k); }
  const P = {}; Object.keys(BASE).forEach((n) => { P[n] = monotone(KK.map((k) => [k[0], k[1][n]])); });

  // explode: each change animates per layer; opening top first (0.17 s apart, inOutCubic, 1.1 s),
  // closing bottom first and quicker (0.1 s apart, 0.75 s); pads add a wave by distance from a corner.
  EK.sort((a, b) => a[0] - b[0]);
  const LANDS = [];
  for (let k = 1; k < EK.length; k++) if (EK[k][1] === 0 && EK[k - 1][1] > 0) LANDS.push(EK[k][0] + 0.3 + 0.75 + 0.12);
  function layerE(i, t, extra = 0) {
    let v = EK[0][1];
    for (let k = 1; k < EK.length; k++) {
      const dv = EK[k][1] - EK[k - 1][1]; if (!dv) continue;
      const T = EK[k][0], open = dv > 0;
      const dl = (open ? (4 - i) * 0.17 : (i - 1) * 0.1) + extra * (open ? 1 : 0.4), du = open ? 1.1 : 0.75;
      v += dv * M.ease.inOutCubic(M.map(t, T + dl, T + dl + du));
    }
    return v;
  }

  // ---------------- camera + projection ----------------
  const CAM = {}; const OFF = [0, 0, 0, 0, 0]; let PADZ = []; const BB = [0, 0, 0, 0];
  const Z0 = [0, 3, 10.4, 15, 16.5], HZ = [10, 7.5, 1.6, 1.5, 9];
  function proj(x, y, z) {
    const xp = x * CAM.ca - y * CAM.sa, d = x * CAM.sa + y * CAM.ca;
    return [CAM.X0 + CAM.s * xp, CAM.Y0 - CAM.s * (z * CAM.ce + d * CAM.se)];
  }
  function setScene(t, c) {
    const fa = P.fa(t);
    for (let i = 1; i < 5; i++) { const e = layerE(i, t); OFF[i] = e * i * GAP + fa * Math.min(1, e) * 1.3 * Math.sin(t * 1.2 + i * 1.9); }
    // pads: wave lift while opening, a downbeat wave in the choruses, a real key-press on landing
    const sh = c.cue ? SHOT.get(c.cue) : null, chorus = sh && sh.lights === 1;
    const li = M.lastOf(LANDS, t), land = li >= 0 ? t - LANDS[li] : 99;
    PADZ = PADS.map((p, j) => {
      const e = layerE(4, t, p.d * 0.3);
      let z = Z0[4] + e * 4 * GAP + fa * Math.min(1, e) * 1.3 * Math.sin(t * 1.2 + 4 * 1.9 + p.d * 2);
      if (chorus) z += 6 * M.pulse(t - p.d * 0.22, M.A.downbeats, 5);
      if (land < 0.32) z -= 3.2 * Math.sin(Math.PI * land / 0.32) * (1 - p.d * 0.5);
      return z;
    });
    const az = P.az(t), el = P.el(t);
    CAM.az = az; CAM.ca = Math.cos(az); CAM.sa = Math.sin(az); CAM.ce = Math.cos(el); CAM.se = Math.sin(el); CAM.s = P.s(t);
    const fl = P.fl(t), i0 = Math.floor(M.clamp(fl, 0, 3.999)), u = fl - i0;
    const zc = (i) => Z0[i] + HZ[i] / 2 + OFF[i];
    const fz = M.lerp(zc(i0), zc(i0 + 1), u), fx = P.fx(t), fy = P.fy(t);
    const xp = fx * CAM.ca - fy * CAM.sa, d = fx * CAM.sa + fy * CAM.ca;
    CAM.X0 = P.cx(t) - CAM.s * xp; CAM.Y0 = P.cy(t) + CAM.s * (fz * CAM.ce + d * CAM.se);
    // screen footprint of the product (conservative box over all layers)
    BB[0] = BB[1] = 1e9; BB[2] = BB[3] = -1e9;
    const zs = [0, Z0[2] + OFF[2] + 1.6, Z0[3] + OFF[3] + 1.5, Math.max(...PADZ) + 9];
    for (const z of zs) for (const [x, y] of [[-90, -60], [90, -60], [90, 60], [-90, 60]]) {
      const p = proj(x, y, z); BB[0] = Math.min(BB[0], p[0]); BB[1] = Math.min(BB[1], p[1]); BB[2] = Math.max(BB[2], p[0]); BB[3] = Math.max(BB[3], p[1]);
    }
  }
  // draw in a world plane at height z: 1 unit = 1 mm, origin at (x0, y0)
  function plane(g, x0, y0, z, fn) {
    const a = proj(x0, y0, z), b = proj(x0 + 1, y0, z), c = proj(x0, y0 + 1, z);
    g.save(); g.transform(b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1], a[0], a[1]); fn(); g.restore();
  }
  function quad(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }

  // a lit box: two visible sides (key from front-left, AO toward the bottom), top (texture or colour) with
  // a softbox reflection that slides with the orbit, cool rim on the back edges, warm bevel on the front.
  function box(g, x0, y0, x1, y1, z0, z1, m) {
    const ins = m.ins || 0;
    const B = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const T = [[x0 + ins, y0 + ins], [x1 - ins, y0 + ins], [x1 - ins, y1 - ins], [x0 + ins, y1 - ins]];
    const N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const nd = N.map((n) => n[0] * CAM.sa + n[1] * CAM.ca);
    for (let k = 0; k < 4; k++) {
      if (nd[k] > -0.01) continue;
      const n = N[k], nx = n[0] * CAM.ca - n[1] * CAM.sa;
      const a = B[k], b = B[(k + 1) % 4], ta = T[k], tb = T[(k + 1) % 4];
      const p0 = proj(a[0], a[1], z0), p1 = proj(b[0], b[1], z0), p2 = proj(tb[0], tb[1], z1), p3 = proj(ta[0], ta[1], z1);
      const lit = (m.sideK || 1) * (0.5 + 0.32 * (-nd[k]) - 0.2 * nx);
      const gr = g.createLinearGradient(0, Math.min(p2[1], p3[1]), 0, Math.max(p0[1], p1[1]) + 0.01);
      gr.addColorStop(0, rgb(m.rgb, lit * 1.15)); gr.addColorStop(1, rgb(m.rgb, lit * 0.58));
      quad(g, [p0, p1, p2, p3]); g.fillStyle = gr; g.fill();
    }
    const w = x1 - x0 - 2 * ins, h = y1 - y0 - 2 * ins;
    plane(g, T[0][0], T[0][1], z1, () => {
      if (m.tex) g.drawImage(m.tex, 0, 0, w, h);
      else { g.fillStyle = rgb(m.rgb, m.topK || 1.02); g.fillRect(0, 0, w, h); }
      if (m.emit) { g.fillStyle = `rgba(255,246,228,${m.emit})`; g.fillRect(0, 0, w, h); }
      const fall = g.createLinearGradient(0, 0, 0, h);
      fall.addColorStop(0, 'rgba(255,236,214,0.07)'); fall.addColorStop(1, 'rgba(0,0,0,0.2)');
      g.fillStyle = fall; g.fillRect(0, 0, w, h);
      const pos = 0.5 + 0.42 * Math.sin(2 * CAM.az + (m.ph || 0)), sw = m.metal ? 0.07 : 0.16, sa = m.spec ?? 0.12;
      const sp = g.createLinearGradient(0, 0, w, h);
      sp.addColorStop(M.clamp(pos - sw), 'rgba(255,255,255,0)'); sp.addColorStop(M.clamp(pos), `rgba(255,250,240,${sa})`); sp.addColorStop(M.clamp(pos + sw), 'rgba(255,255,255,0)');
      g.fillStyle = sp; g.fillRect(0, 0, w, h);
      if (m.dish) { const r = g.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h / 2, w * 0.62); r.addColorStop(0, 'rgba(0,0,0,0.1)'); r.addColorStop(0.7, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(255,255,255,0.1)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
    });
    // rim (cool, behind) and front bevel (warm)
    g.lineWidth = m.rimW || 1.4;
    for (let k = 0; k < 4; k++) {
      const a = T[k], b = T[(k + 1) % 4], pa = proj(a[0], a[1], z1), pb = proj(b[0], b[1], z1);
      if (nd[k] > 0.05) { g.strokeStyle = `rgba(178,204,232,${0.5 * nd[k] + 0.15})`; g.beginPath(); g.moveTo(pa[0], pa[1]); g.lineTo(pb[0], pb[1]); g.stroke(); }
      else if (nd[k] < -0.2) { g.strokeStyle = 'rgba(255,238,215,0.22)'; g.beginPath(); g.moveTo(pa[0], pa[1]); g.lineTo(pb[0], pb[1]); g.stroke(); }
    }
  }
  function shadowOn(g, x0, y0, x1, y1, z, a) {
    if (a <= 0.01) return;
    const fw = x1 - x0, fh = y1 - y0;
    plane(g, x0 - fw * 40 / 180, y0 - fh * 40 / 120, z, () => { g.globalAlpha = a; g.drawImage(SHADOW, 0, 0, fw * 260 / 180, fh * 200 / 120); g.globalAlpha = 1; });
  }
  function post(g, x, y, z0, z1) {
    const lo = Math.max(z0, 10.02); if (z1 <= lo + 0.2) return;
    const r = 2.6, b = proj(x, y, lo), tp = proj(x, y, z1), rx = r * CAM.s, ry = r * CAM.s * CAM.se;
    const gr = g.createLinearGradient(b[0] - rx, 0, b[0] + rx, 0);
    gr.addColorStop(0, '#5e471f'); gr.addColorStop(0.35, '#e6c677'); gr.addColorStop(0.5, '#fff0c2'); gr.addColorStop(0.62, '#c99f4f'); gr.addColorStop(1, '#4a3816');
    g.fillStyle = gr; g.beginPath(); g.ellipse(b[0], b[1], rx, ry, 0, 0, Math.PI); g.lineTo(tp[0] - rx, tp[1]); g.ellipse(tp[0], tp[1], rx, ry, 0, Math.PI, 0, true); g.closePath(); g.fill();
    g.fillStyle = '#d9b862'; g.beginPath(); g.ellipse(tp[0], tp[1], rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = '#3a2c12'; g.beginPath(); g.ellipse(tp[0], tp[1], rx * 0.45, ry * 0.45, 0, 0, TAU); g.fill();
  }

  function drawProduct(g, c, lights) {
    const t = c.t;
    // floor contact shadow
    shadowOn(g, -96, -64, 96, 66, 0, 0.9);
    box(g, -90, -60, 90, 60, 0, 10, { rgb: MAT.tray, tex: TEX_TRAY, spec: 0.08, ph: 0.4 });
    const gap = (i) => OFF[i] - OFF[i - 1];
    shadowOn(g, -84, -54, 84, 54, 10, 0.55 * M.clamp(1 - (OFF[2] + 0.4) / 60));
    const order = POSTS.map((p, i) => [p, p[0] * CAM.sa + p[1] * CAM.ca]).sort((a, b) => b[1] - a[1]);
    for (const [p] of order) post(g, p[0], p[1], Z0[1] + OFF[1], Z0[1] + HZ[1] + OFF[1]);
    const zp = Z0[2] + OFF[2];
    box(g, -84, -54, 84, 54, zp, zp + 1.6, { rgb: MAT.pcb, tex: TEX_PCB, spec: 0.2, ph: 1.3, sideK: 1.1 });
    const zt = zp + 1.6;
    box(g, CHIP[0] - 6, CHIP[1] - 6, CHIP[0] + 6, CHIP[1] + 6, zt, zt + 1.2, { rgb: MAT.chip, spec: 0.16, ph: 2, rimW: 1 });
    const glow = [];
    LEDS.forEach(([lx, ly], j) => {
      let on = 0;
      if (lights === 1) on = 0.55 + 0.45 * c.beat;
      else if (lights === 2) on = (((c.beatIdx + j) % 3 + 3) % 3 === 0) ? 0.5 + 0.5 * c.beat : 0.12;
      on *= M.clamp(layerE(3, t) * 1.5);
      box(g, lx - 1.8, ly - 1.4, lx + 1.8, ly + 1.4, zt, zt + 0.9, { rgb: MAT.led, emit: on * 0.9, spec: 0.1, rimW: 0.8 });
      if (on > 0.02) glow.push([proj(lx, ly, zt + 0.9), on]);
    });
    if (glow.length) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const [p, on] of glow) { const r = 5.5 * CAM.s * (0.7 + 0.5 * on); g.globalAlpha = Math.min(1, on); g.drawImage(GLOW, p[0] - r, p[1] - r, 2 * r, 2 * r); }
      g.restore();
    }
    const zq = Z0[3] + OFF[3];
    shadowOn(g, -84, -54, 84, 54, zt, 0.6 * M.clamp(1 - gap(3) / 45));
    box(g, -84, -54, 84, 54, zq, zq + 1.5, { rgb: MAT.plate, tex: TEX_PLATE, metal: true, spec: 0.28, ph: 2.6, sideK: 1.2 });
    shadowOn(g, -76, -54, 76, 54, zq + 1.5, 0.55 * M.clamp(1 - (PADZ[0] - zq - 1.5) / 45));
    const ord = PADS.map((p, j) => [j, p.x * CAM.sa + p.y * CAM.ca]).sort((a, b) => b[1] - a[1]);
    for (const [j] of ord) {
      const p = PADS[j], z = PADZ[j];
      box(g, p.x - 16, p.y - 16, p.x + 16, p.y + 16, z, z + 9, { rgb: MAT[p.tone], ins: 3, dish: true, spec: p.tone === 'acc' ? 0.16 : 0.12, ph: p.d * 2, topK: 1.05 });
    }
  }

  // ---------------- anchors on the product ----------------
  function anchorWorld(id, side, tRef, sh) {
    const az = P.az(tRef), ca = Math.cos(az), sa = Math.sin(az), dx = side * ca, dy = -side * sa;
    const fx = P.fx(tRef), fy = P.fy(tRef);
    const boxPt = (hx, hy, z) => {
      if (sh && sh.macro) return [fx + dx * 14, fy + dy * 14 - 8, z];
      const k = 0.72 / Math.max(Math.abs(dx) / hx, Math.abs(dy) / hy); return [dx * k, dy * k, z];
    };
    if (id === 0) return boxPt(90, 60, 10);
    if (id === 2) return boxPt(84, 54, Z0[2] + OFF[2] + 1.6);
    if (id === 3) return boxPt(84, 54, Z0[3] + OFF[3] + 1.5);
    if (id === 1) { let b = 0, bv = -1e9; POSTS.forEach((p, i) => { const v = p[0] * dx + p[1] * dy - 0.5 * (p[0] * sa + p[1] * ca); if (v > bv) { bv = v; b = i; } }); return [POSTS[b][0], POSTS[b][1], Z0[1] + HZ[1] + OFF[1]]; }
    if (id === 'chip') return [CHIP[0], CHIP[1], Z0[2] + OFF[2] + 2.8];
    if (id === 'led') { let b = 0, bv = 1e9; LEDS.forEach((l, i) => { const v = Math.hypot(l[0] - fx - dx * 12, l[1] - fy - dy * 12); if (v < bv) { bv = v; b = i; } }); return [LEDS[b][0], LEDS[b][1], Z0[2] + OFF[2] + 2.5]; }
    let b = 0, bv = -1e9; PADS.forEach((p, i) => { const v = p.x * dx + p.y * dy - 0.4 * (p.x * sa + p.y * ca); if (v > bv) { bv = v; b = i; } });
    return [PADS[b].x, PADS[b].y, PADZ[b] + 9];
  }
  function anchorScreen(id, side, tRef, sh) { const w = anchorWorld(id, side, tRef, sh); const p = proj(w[0], w[1], w[2]); return [M.clamp(p[0], MG, W - MG), M.clamp(p[1], MG, H - MG)]; }

  // leader: anchor dot (ring opens), diagonal, horizontal into the label edge
  function leader(g, a, ex, ey, side, p, alpha) {
    if (p <= 0 || alpha <= 0) return;
    const [ax, ay] = a, bx = ex - side * 46, endx = ex - side * 14;
    g.save(); g.globalAlpha = alpha;
    g.fillStyle = C.ink; g.beginPath(); g.arc(ax, ay, 5, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(241,239,233,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.arc(ax, ay, 5 + 10 * p, 0, TAU); g.stroke();
    const s1 = Math.hypot(bx - ax, ey - ay), s2 = Math.abs(endx - bx), len = (s1 + s2) * p;
    g.strokeStyle = C.line; g.lineWidth = 2; g.beginPath(); g.moveTo(ax, ay);
    if (len <= s1) g.lineTo(ax + (bx - ax) * len / s1, ay + (ey - ay) * len / s1);
    else { g.lineTo(bx, ey); g.lineTo(bx + side * (len - s1), ey); }
    g.stroke(); g.restore();
  }
  // dark backing behind the label column (only where the product might reach under the text)
  function backing(g, side, a) {
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    const x0 = side > 0 ? 700 : 1220, gr = g.createLinearGradient(x0, 0, side > 0 ? x0 + 300 : x0 - 300, 0);
    gr.addColorStop(0, 'rgba(12,13,15,0)'); gr.addColorStop(0.6, 'rgba(12,13,15,0.5)'); gr.addColorStop(1, 'rgba(12,13,15,0.78)');
    g.fillStyle = gr; if (side > 0) g.fillRect(x0, 0, W - x0, H); else g.fillRect(0, 0, x0, H);
    g.restore();
  }
  // a dimension line with 45° ticks in the accent; returns [mx, my, angle]
  function dimLine(g, A, B, k, ext) {
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
    g.strokeStyle = C.acc; g.lineWidth = 2.2;
    for (const [p, q] of ext) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k); g.stroke(); }
    g.beginPath(); g.moveTo(mx + (A[0] - mx) * k, my + (A[1] - my) * k); g.lineTo(mx + (B[0] - mx) * k, my + (B[1] - my) * k); g.stroke();
    const ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
    if (k > 0.98) for (const p of [A, B]) { g.save(); g.translate(p[0], p[1]); g.rotate(ang - Math.PI / 4); g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.stroke(); g.restore(); }
    let ra = ang; if (ra > Math.PI / 2) ra -= Math.PI; if (ra < -Math.PI / 2) ra += Math.PI;
    return [mx, my, ra];
  }
  // dimension along the product's front edge, on the floor, with extension lines from the tray corners
  function frontDim(g, k, off = 24) {
    const A = proj(-90, -60 - off, 0), B = proj(90, -60 - off, 0);
    const ext = [[proj(-90, -62, 0), proj(-90, -66 - off, 0)], [proj(90, -62, 0), proj(90, -66 - off, 0)]];
    return dimLine(g, A, B, k, ext);
  }
  function dimText(g, str, mx, my, ra, size, a, o = {}) {
    if (a <= 0) return;
    const fam = o.family || MONO, wt = o.weight || 700;
    const tw = M.measure(g, str, { size, family: fam, weight: wt, tracking: 0.01 });
    g.save(); g.translate(mx, my); g.rotate(ra); g.globalAlpha = a;
    const top = 16, ph = size * 1.08;
    g.fillStyle = C.plate; g.fillRect(-tw / 2 - 22, top, tw + 44, ph);
    M.text(g, str, 0, top + size * 0.84 + (1 - a) * 8, { size, family: fam, weight: wt, tracking: 0.01, color: C.ink, align: 'center' });
    g.restore();
  }

  // ---------------- cues ----------------
  const LAYCACHE = new Map();
  function lineLayout(g, cue, k, sh) {
    const key = cue.t0 + ':' + k; if (LAYCACHE.has(key)) return LAYCACHE.get(key);
    const line = cue.lines[k], maxW = 844, wt = cue.hero ? 600 : 500;
    let size = sh.parts ? 124 : (cue.hero ? 150 : 140), lay;
    const lo = (sz) => M.layoutWords(g, line.words, { size: sz, family: SANS, weight: wt, maxW, lineH: 1.12, align: sh.side > 0 ? 'left' : 'right' });
    const hOf = (l, sz) => 58 + (l.rows - 1) * sz * 1.12 + sz * 0.78, hMax = sh.parts ? 600 : 730;
    let ok = false;
    for (; size >= 110; size -= 4) {
      lay = lo(size);
      const widest = Math.max(...lay.map((w) => w.width));
      if (lay.rows <= 3 && widest <= maxW) { ok = true; break; }
    }
    // long lines (or one very long word): keep shrinking, any number of rows, until it fits the column
    if (!ok) for (size = 110; size >= 64; size -= 4) { lay = lo(size); if (Math.max(...lay.map((w) => w.width)) <= maxW && hOf(lay, size) <= hMax) { ok = true; break; } }
    size = ok ? size : 64;
    lay = lo(size);
    const h = hOf(lay, size);
    const res = { lay, size, wt, h }; LAYCACHE.set(key, res); return res;
  }

  const blockTop = (L, sh) => sh.parts ? 104 : M.clamp(470 - L.h / 2, 120, Math.max(120, 860 - L.h));
  // a dark plate behind the text block whenever the product's screen footprint reaches under it
  function scrim(g, side, edge, top, L, a) {
    const ww = Math.max(...L.lay.map((w) => w.x + w.width)) - Math.min(...L.lay.map((w) => w.x));
    const x0 = side > 0 ? edge - 40 : edge - ww - 40;
    scrimRect(g, x0, top - 14, x0 + ww + 80, top + L.h + 12, a);
  }
  function scrimRect(g, x0, y0, x1, y1, a) {
    const ovx = Math.min(x1, BB[2]) - Math.max(x0, BB[0]), ovy = Math.min(y1, BB[3]) - Math.max(y0, BB[1]);
    const k = M.clamp(Math.min(ovx, ovy) / 90) * a; if (k <= 0.01) return;
    g.save(); g.globalAlpha = k;
    g.fillStyle = 'rgba(14,15,17,0.35)'; M.rr(g, x0 - 14, y0 - 14, x1 - x0 + 28, y1 - y0 + 28, 18); g.fill();
    g.fillStyle = 'rgba(14,15,17,0.88)'; M.rr(g, x0, y0, x1 - x0, y1 - y0, 6); g.fill();
    g.strokeStyle = 'rgba(241,239,233,0.12)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x0 + 6, y0 + 0.75); g.lineTo(x1 - 6, y0 + 0.75); g.stroke();
    g.restore();
  }
  function lineBlock(g, cue, k, c, sh) {
    const line = cue.lines[k], nx = cue.lines[k + 1], t = c.t;
    // the film's opening line is already set (ghosted) from frame 0, so the first frame is a finished composition
    const tin = (cue === FIRST && k === 0) ? -1 : Math.max(cue.t0 - 0.05, line.t0 - 0.3), tout = nx ? nx.t0 - 0.32 : cue.t1 - 0.16;
    if (t < tin) return;
    const out = 1 - M.ease.inCubic(M.map(t, tout, tout + 0.15)); if (out <= 0) return;
    const L = lineLayout(g, cue, k, sh), side = sh.side, edge = side > 0 ? 980 : 940;
    const top = blockTop(L, sh);
    const ly = top + 20;
    scrim(g, side, edge, top, L, out * M.e(t, tin + 0.12, tin + 0.4));
    const a = anchorScreen(sh.anchors[k % sh.anchors.length], side, line.t0, sh);
    leader(g, a, edge, ly, side, M.e(t, tin, tin + 0.38, M.ease.outCubic), out);
    const tx = M.e(t, tin + 0.18, tin + 0.5, M.ease.outCubic) * out; if (tx <= 0) return;
    g.save(); g.globalAlpha = tx;
    const idx = pad2(k + 1), tag = (sh.sec || '').toUpperCase();
    if (side > 0) { const iw = M.text(g, idx, edge, ly + 10, { size: 28, family: MONO, weight: 500, color: C.acc }); M.text(g, tag, edge + iw + 22, ly + 10, { size: 28, family: MONO, weight: 500, tracking: 0.12, color: C.spec }); }
    else { const tw = M.text(g, tag, edge, ly + 10, { size: 28, family: MONO, weight: 500, tracking: 0.12, color: C.spec, align: 'right' }); M.text(g, idx, edge - tw - 22, ly + 10, { size: 28, family: MONO, weight: 500, color: C.acc, align: 'right' }); }
    g.restore();
    const base = top + 58 + L.size * 0.78;
    for (const w of L.lay) {
      const x = edge + w.x, y = base + w.y, wl = t - (w.s - 0.06);
      const p = M.e(wl, 0, 0.16, M.ease.outCubic);
      g.globalAlpha = out * Math.min(1, tx * 1.5);
      if (wl < 0) { M.text(g, w.w, x, y, { size: L.size, family: SANS, weight: L.wt, color: C.ghost }); continue; }
      M.text(g, w.w, x - (1 - p) * 10 * side, y, { size: L.size, family: SANS, weight: L.wt, color: `rgba(241,239,233,${0.15 + 0.85 * p})` });
    }
    g.globalAlpha = 1;
    // the word being sung is measured: an accent dimension under it that slides word to word
    const wi = M.wordAt(line, t + 0.06);
    if (wi >= 0 && t < (line.words[line.words.length - 1].e || line.t1) + 0.25) {
      const cw = L.lay[wi], pw = L.lay[Math.max(0, wi - 1)];
      let u = M.e(t, cw.s - 0.06, cw.s + 0.08, M.ease.outCubic); if (pw.row !== cw.row) u = 1;
      const x0 = edge + M.lerp(pw.x, cw.x, u), x1 = edge + M.lerp(pw.x + pw.width, cw.x + cw.width, u), yy = base + cw.y + L.size * 0.24 + 4;
      g.save(); g.globalAlpha = out * M.e(t, line.words[0].s - 0.06, line.words[0].s + 0.1);
      dimLine(g, [x0, yy], [x1, yy], 1, [[[x0, yy - 12], [x0, yy + 8]], [[x1, yy - 12], [x1, yy + 8]]]);
      g.restore();
    }
  }

  function lyricCue(g, cue, c) {
    const sh = SHOT.get(cue), li = M.lineAt(cue, c.t);
    backing(g, sh.side, M.clamp((P.s(c.t) - 3.6) / 1.4));
    if (li > 0) lineBlock(g, cue, li - 1, c, sh);
    lineBlock(g, cue, li, c, sh);
    if (li + 1 < cue.lines.length) lineBlock(g, cue, li + 1, c, sh);   // lead-in of the next line
  }

  function titleCue(g, cue, c) {
    const L = c.lt, sh = SHOT.get(cue), edge = 980, maxW = 844;
    const q = 1 - M.ease.inCubic(M.map(c.lt, c.dur - 0.2, c.dur));
    const text = cue.text || TL.title || '';
    const kRows = cue.kicker ? M.wrap(g, cue.kicker.toUpperCase(), maxW, { size: 32, family: MONO, weight: 500, tracking: 0.1 }) : [''];
    const subRows = cue.sub ? M.wrap(g, cue.sub, maxW, { size: 44, family: SANS, weight: 400 }) : [];
    const kx = (kRows.length - 1) * 42, hOf = (n, sz) => 64 + kx + n * sz * 1.04 + 24 + subRows.length * 56;
    const widest = (rs, sz) => Math.max(...rs.map((r) => M.measure(g, r, { size: sz, family: SANS, weight: 600 })));
    let size = 150, rows, ok = false;
    for (; size > 96; size -= 6) { rows = M.wrap(g, text, maxW, { size, family: SANS, weight: 600 }); if (rows.length <= 3 && widest(rows, size) <= maxW) { ok = true; break; } }
    // long titles: more rows, smaller, but never below a readable 64 px
    if (!ok) for (size = 90; size >= 64; size -= 6) { rows = M.wrap(g, text, maxW, { size, family: SANS, weight: 600 }); if (widest(rows, size) <= maxW && hOf(rows.length, size) <= 740) { ok = true; break; } }
    if (!ok) size = Math.max(64, size);
    rows = M.wrap(g, text, maxW, { size, family: SANS, weight: 600 });
    const h = hOf(rows.length, size);
    const top0 = M.clamp(470 - h / 2, 120, Math.max(120, 860 - h)), ly = top0 + 18, top = top0 + kx;

    const a = anchorScreen(4, 1, cue.t0 + 0.5, sh);
    leader(g, a, edge, ly, 1, M.e(L, 0.1, 0.5, M.ease.outCubic), q);
    g.save(); g.globalAlpha = q * M.e(L, 0.3, 0.6);
    kRows.forEach((r, i) => M.text(g, r, edge, ly + 10 + i * 42, { size: 32, family: MONO, weight: 500, tracking: 0.1, color: C.spec }));
    g.restore();
    rows.forEach((r, i) => {
      const p = M.e(L, 0.45 + i * 0.12, 0.8 + i * 0.12, M.ease.outCubic);
      g.save(); g.globalAlpha = q * p;
      M.text(g, r, edge - (1 - p) * 10, top + 64 + size * 0.78 + i * size * 1.04, { size, family: SANS, weight: 600, color: C.ink });
      g.restore();
    });
    const sy = top + 64 + rows.length * size * 1.04 + 24;
    g.save(); g.globalAlpha = q * M.e(L, 0.9, 1.3);
    subRows.forEach((r, i) => M.text(g, r, edge, sy + 34 + i * 56, { size: 44, family: SANS, weight: 400, color: C.spec }));
    g.restore();
  }

  function factCue(g, cue, c) {
    const { lt, dur } = c, sh = SHOT.get(cue), q = 1 - M.ease.inCubic(M.map(lt, dur - 0.2, dur));
    const n = FACTN.get(cue) || 1;
    // the number is the dimension, drawn on the closed product
    g.save(); g.globalAlpha = q;
    const [mx, my, ra] = frontDim(g, M.e(lt, 0.45, 1.0, M.ease.outCubic));
    g.restore();
    const size = Math.min(150, M.fit(g, cue.big, 960, { family: MONO, weight: 700, tracking: 0.01 }, 90, 150));
    dimText(g, cue.big, mx, my, ra, size, q * M.e(lt, 0.8, 1.1, M.ease.outCubic));
    // label column: index + kicker, name, spec
    const edge = 1180, maxW = 1824 - edge;
    const rows = M.wrap(g, cue.label || '', maxW, { size: 52, family: SANS, weight: 500 });
    const nrows = cue.note ? M.wrap(g, cue.note, maxW, { size: 32, family: MONO, weight: 400 }) : [];
    const h = 50 + rows.length * 62 + nrows.length * 44 + 10, top = M.clamp(400 - h / 2, 130, 860 - h), ly = top + 18;
    const a = anchorScreen(4, 1, cue.t0 + 1, sh);
    leader(g, a, edge, ly, 1, M.e(lt, 0.75, 1.13, M.ease.outCubic), q);
    const tx = q * M.e(lt, 0.93, 1.25, M.ease.outCubic), dx = (1 - tx) * 10;
    g.save(); g.globalAlpha = tx;
    const iw = M.text(g, pad2(n), edge - dx, ly + 10, { size: 32, family: MONO, weight: 500, color: C.acc });
    const kick = (cue.kicker || '').toUpperCase();
    M.text(g, kick, edge + iw + 22 - dx, ly + 10, { size: Math.min(30, M.fit(g, kick, maxW - iw - 22, { family: MONO, weight: 500, tracking: 0.1 }, 22, 30)), family: MONO, weight: 500, tracking: 0.1, color: C.spec });
    rows.forEach((r, i) => M.text(g, r, edge - dx, top + 50 + 44 + i * 62, { size: 52, family: SANS, weight: 500, color: C.ink }));
    nrows.forEach((r, i) => M.text(g, r, edge - dx, top + 50 + rows.length * 62 + 34 + i * 44, { size: 32, family: MONO, weight: 400, color: C.spec }));
    g.restore();
  }

  function factsCue(g, cue, c) {
    const { t, lt, dur } = c, sh = SHOT.get(cue), q = 1 - M.ease.inCubic(M.map(lt, dur - 0.18, dur));
    const edge = 980, N = cue.items.length, top = 150;
    // the tuned pitch fits four rows; more rows tighten the pitch (and the figure size with it) to stay on screen
    const step = Math.min(158, (880 - top - 56 - 104) / Math.max(1, N - 1)), BS = Math.min(92, step - 40);
    const wmax = Math.max(...cue.items.map((it) => M.measure(g, it.big, { size: BS, family: SANS, weight: 600 })), 600);
    let grow = 0; cue.items.forEach((it, i) => { if (i) grow += M.e(t, it.t - 0.3, it.t + 0.05, M.ease.outCubic); });
    scrimRect(g, edge - 40, top - 44, edge + Math.min(844, wmax) + 40, top + 56 + grow * step + 120, q * M.e(lt, 0, 0.25));
    g.save(); g.globalAlpha = q * M.e(lt, 0, 0.3);
    M.text(g, (cue.kicker || '').toUpperCase(), edge, top, { size: 32, family: MONO, weight: 500, tracking: 0.1, color: C.spec });
    g.restore();
    cue.items.forEach((it, i) => {
      const t0 = it.t - 0.3; if (t < t0) return;
      const ly = top + 56 + i * step;
      const a = anchorScreen(sh.anchors[i % sh.anchors.length], 1, cue.t0 + 0.5, sh);
      leader(g, a, edge, ly, 1, M.e(t, t0, t0 + 0.32, M.ease.outCubic), q);
      const tx = q * M.e(t, it.t - 0.08, it.t + 0.14, M.ease.outCubic), dx = (1 - tx) * 10;
      g.save(); g.globalAlpha = tx;
      const iw = M.text(g, pad2(i + 1), edge - dx, ly + 10, { size: 28, family: MONO, weight: 500, color: C.acc });
      const lab = (it.label || '').toUpperCase();
      M.text(g, lab, edge + iw + 22 - dx, ly + 10, { size: Math.min(30, M.fit(g, lab, 800 - iw, { family: MONO, weight: 500, tracking: 0.08 }, 22, 30)), family: MONO, weight: 500, tracking: 0.08, color: C.spec });
      const bs = Math.min(BS, M.fit(g, it.big, 820, { family: SANS, weight: 600 }, 56, BS));
      M.text(g, it.big, edge - dx, ly + 26 + bs * 0.82, { size: bs, family: SANS, weight: 600, color: C.ink });
      g.restore();
    });
    void N;
  }

  function captionCue(g, cue, c) {
    const { lt, dur } = c, a = M.e(lt, 0, 0.25) * (1 - M.ease.inCubic(M.map(lt, dur - 0.15, dur)));
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    const gr = g.createLinearGradient(0, 860, 0, H); gr.addColorStop(0, 'rgba(10,11,13,0)'); gr.addColorStop(0.6, 'rgba(10,11,13,0.72)'); gr.addColorStop(1, 'rgba(10,11,13,0.8)');
    g.fillStyle = gr; g.fillRect(0, 860, W, H - 860);
    g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 14; g.shadowOffsetY = 2;
    M.text(g, cue.text, W / 2, H - MG - 12 + (1 - a) * 6, { size: 42, family: SANS, weight: 500, color: C.ink, align: 'center' });
    g.restore();
  }

  function ctaCue(g, cue, c) {
    const { lt } = c, sh = SHOT.get(cue), edge = 1040, maxW = 1824 - edge;
    // the deadline is the dimension drawn on the closed product
    // (no date: no dimension, rather than an empty one)
    if (cue.date) {
      const [mx, my, ra] = frontDim(g, M.e(lt, 0.9, 1.5, M.ease.outCubic), 22);
      dimText(g, cue.date, mx, my, ra, Math.min(60, M.fit(g, cue.date, 800, { family: MONO, weight: 700 }, 36, 60)), M.e(lt, 1.4, 1.8, M.ease.outCubic));
    }
    const titleCue0 = MAIN.find((x) => x.type === 'title' && x.text);
    const text = cue.text || TL.title || (titleCue0 ? titleCue0.text : '');
    if (!text && !cue.kicker && !cue.sub) return;
    const parts = text.split('|').map((s) => s.trim()).filter(Boolean);
    let size = 120, rows;
    for (; size > 80; size -= 4) { rows = []; parts.forEach((p) => rows.push(...M.wrap(g, p, maxW, { size, family: SANS, weight: 600 }))); if (rows.length <= 3 && Math.max(...rows.map((r) => M.measure(g, r, { size, family: SANS, weight: 600 }))) <= maxW) break; }
    rows = []; parts.forEach((p) => rows.push(...M.wrap(g, p, maxW, { size, family: SANS, weight: 600 })));
    const kRows = M.wrap(g, (cue.kicker || '').toUpperCase(), maxW, { size: 30, family: MONO, weight: 500, tracking: 0.06 });
    const sRows = cue.sub ? M.wrap(g, cue.sub, maxW, { size: 32, family: MONO, weight: 400 }) : [];
    const h = kRows.length * 42 + 30 + rows.length * size * 1.04 + 30 + sRows.length * 46;
    const top = M.clamp(450 - h / 2, 120, 860 - h), ly = top + 14;
    const a = anchorScreen(4, 1, cue.t0 + 1, sh);
    leader(g, a, edge, ly, 1, M.e(lt, 0.3, 0.7, M.ease.outCubic), 1);
    g.save(); g.globalAlpha = M.e(lt, 0.5, 0.8);
    kRows.forEach((r, i) => M.text(g, r, edge, ly + 11 + i * 42, { size: 30, family: MONO, weight: 500, tracking: 0.06, color: C.spec }));
    g.restore();
    const ty = top + kRows.length * 42 + 30;
    rows.forEach((r, i) => {
      const p = M.e(lt, 0.6 + i * 0.12, 0.95 + i * 0.12, M.ease.outCubic);
      g.save(); g.globalAlpha = p;
      M.text(g, r, edge - (1 - p) * 10, ty + size * 0.8 + i * size * 1.04, { size, family: SANS, weight: 600, color: C.ink });
      g.restore();
    });
    const sy = ty + rows.length * size * 1.04 + 30;
    g.save(); g.globalAlpha = M.e(lt, 2.0, 2.5);
    sRows.forEach((r, i) => M.text(g, r, edge, sy + 30 + i * 46, { size: 32, family: MONO, weight: 400, color: C.spec }));
    g.restore();
  }

  // the fixed part-label column: index (accent), name (Inter 600), spec (mono, 84 % ink), one leader each
  const PWY = new Map();
  function partsColumn(g, c) {
    const t = c.t;
    for (const w of PW) {
      if (t < w.t0 || t > w.t1 + 0.2) continue;
      const side = w.sh.side, edge = side > 0 ? 980 : 940;
      if (!w.rows) w.rows = w.mkRows(w.base);   // names measured once fonts are ready
      if (!PWY.has(w)) {   // fixed y for the whole window: under the tallest text block of the cue
        let bot = 0;
        if (w.cue.lines) w.cue.lines.forEach((l, k) => { const L = lineLayout(g, w.cue, k, w.sh); bot = Math.max(bot, blockTop(L, w.sh) + L.h); });
        const pitch = 48, y0 = Math.max(600, bot + 36) + 28;
        const n = Math.max(2, Math.min(w.rows.length, Math.floor((852 - y0) / pitch) + 1));
        PWY.set(w, { y0, pitch, n });
      }
      const { y0, pitch, n } = PWY.get(w);
      const out = 1 - M.ease.inCubic(M.map(t, w.t1, w.t1 + 0.16));
      // keep the rows legible if the product passes under them
      const x0 = side > 0 ? edge - 30 : edge - 700, x1 = x0 + 730, yA = y0 - 40, yB = y0 + (n - 1) * pitch + 22;
      const ovx = Math.min(x1, BB[2]) - Math.max(x0, BB[0]), ovy = Math.min(yB, BB[3]) - Math.max(yA, BB[1]);
      const k = M.clamp(Math.min(ovx, ovy) / 90) * out * M.e(t, w.t0, w.t0 + 0.3);
      if (k > 0.01) { g.save(); g.globalAlpha = k; g.fillStyle = 'rgba(14,15,17,0.86)'; M.rr(g, x0, yA, x1 - x0, yB - yA, 6); g.fill(); g.restore(); }
      for (let i = 0; i < n; i++) {
        const [id, name, spec] = w.rows[i], ts = w.t0 + i * 0.14, y = y0 + i * pitch;
        const a = anchorScreen(id, side, w.cue.t0 + 1, w.sh);
        leader(g, a, edge, y - 11, side, M.e(t, ts, ts + 0.34, M.ease.outCubic), out * 0.9);
        const tx = out * M.e(t, ts + 0.2, ts + 0.48, M.ease.outCubic); if (tx <= 0) continue;
        const dx = (1 - tx) * 10 * side;
        g.save(); g.globalAlpha = tx;
        if (side > 0) {
          M.text(g, pad2(i + 1), edge - dx, y, { size: 28, family: MONO, weight: 500, color: C.acc });
          M.text(g, name, edge + 62 - dx, y, { size: Math.min(34, M.fit(g, name, NAMEW, { family: SANS, weight: 600 }, 24, 34)), family: SANS, weight: 600, color: C.ink });
          M.text(g, spec, edge + 250 - dx, y, { size: 28, family: MONO, weight: 400, color: C.spec });
        } else {
          M.text(g, pad2(i + 1), edge - dx, y, { size: 28, family: MONO, weight: 500, color: C.acc, align: 'right' });
          M.text(g, name, edge - 62 - dx, y, { size: Math.min(34, M.fit(g, name, NAMEW, { family: SANS, weight: 600 }, 24, 34)), family: SANS, weight: 600, color: C.ink, align: 'right' });
          M.text(g, spec, edge - 250 - dx, y, { size: 28, family: MONO, weight: 400, color: C.spec, align: 'right' });
        }
        g.restore();
      }
    }
  }

  // the opening cue is drawn already built (its entrance happened "before" frame 0), and holds that state
  // from frame 0 until it starts, so the first frame is never empty
  const shiftC = (cue, c) => cue === FIRST && cue.type !== 'lyric' ? { ...c, lt: c.lt + FIRST.t0 + 1.4, dur: c.dur + FIRST.t0 + 1.4 } : c;
  const first = (fn) => (g, cue, c) => fn(g, cue, shiftC(cue, c));
  const HANDLERS = { title: titleCue, fact: factCue, facts: factsCue, cta: ctaCue };
  window.STYLE = {
    name: 'teardown',
    fonts: [`500 100px "${SANS}"`, `600 100px "${SANS}"`, `400 40px "${SANS}"`, `500 30px "${MONO}"`, `700 30px "${MONO}"`, `400 30px "${MONO}"`],
    bg(g, c) {
      g.fillStyle = C.g1; g.fillRect(0, 0, W, H);
      setScene(c.t, c);
      // graphite seamless sweep, centred behind the product (screen space)
      const bx = M.clamp(P.cx(c.t), 320, 1600), by = M.clamp(P.cy(c.t) - 40, 180, 900);
      g.drawImage(SWEEP, Math.round(bx - 1600), Math.round(by - 900));
      const sh = c.cue ? SHOT.get(c.cue) : null;
      if (sh && sh.lights) { // lights on inside: a faint warm lift of the sweep, swelling on downbeats
        g.save(); g.globalAlpha = 0.05 + 0.05 * c.down; const r = g.createRadialGradient(bx, by, 0, bx, by, 700); r.addColorStop(0, 'rgba(255,190,140,1)'); r.addColorStop(1, 'rgba(255,190,140,0)'); g.fillStyle = r; g.fillRect(Math.max(0, bx - 700), Math.max(0, by - 700), 1400, 1400); g.restore();
      }
      if (sh && sh.sec === 'bridge') { g.save(); g.globalAlpha = 0.06; g.fillStyle = '#6f8fb0'; g.fillRect(0, 0, W, H); g.restore(); }
      drawProduct(g, c, sh ? sh.lights : 0);
    },
    cues: { title: first(titleCue), lyric: lyricCue, fact: first(factCue), facts: first(factsCue), caption: captionCue, cta: first(ctaCue) },
    post(g, c) {
      // before the first cue the frame already holds that cue's finished composition
      if (FIRST && !c.cue && c.t < FIRST.t0) { const fn = FIRST.type === 'lyric' ? lyricCue : HANDLERS[FIRST.type]; if (fn) { g.save(); fn(g, FIRST, shiftC(FIRST, { ...c, lt: c.t - FIRST.t0, dur: FIRST.t1 - FIRST.t0 })); g.restore(); } }
      partsColumn(g, c);
      g.drawImage(VIG, 0, 0);
      M.grain(g, W, H, c.frame, 0.035);
    },
  };
})();
