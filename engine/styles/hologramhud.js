/* STYLE: hologramhud — "Spec Scan Hologram" (ported from Lemo-Opuscar "Sci-fi Hologram HUD", MIT, © 2026 LemoLab).
 * Near-black stage 02080B, one cold hue (ice cyan 70E2FF) for lines/HUD/fills, near-white E2F4F8 = heat,
 * one warm accent (amber FFA53D) spent only on values at the frame they lock true.
 * A line wireframe of light over a perspective projector pad, grown by a scan plane; target boxes lock
 * onto parts; values and words roll from scrambled glyphs; every text block sits on its own dark plate.
 * Re-implemented from STYLE.md; no demo code copied.
 */
(function () {
  const W = 1920, H = 1080, TAU = Math.PI * 2;
  const HUE = 192, ACC = 32;
  const T = {
    line: (a) => `hsla(${HUE},100%,72%,${a})`,
    hi: (a) => `hsla(${HUE},60%,93%,${a})`,
    dim: (a) => `hsla(${HUE},70%,52%,${a})`,
    acc: (a) => `hsla(${ACC},100%,62%,${a})`,
    bg0: '#02080B', bg1: '#071B22',
  };
  const UI = 'Oswald', MONO = 'JetBrains Mono';
  const SCR_BG = 'rgba(112,226,255,0.10)', SCR_FG = 'hsla(192,70%,52%,0.8)', GHOST = '#4A9DB3';
  let CAM = null;
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const clamp = M.clamp, lerp = M.lerp;
  const DB = () => M.A.downbeats || [];
  function nextDown(t, lo, hi) { for (const d of DB()) if (d >= lo && d <= hi) return d; return null; }
  function lastDown(t) { const d = DB(); const i = M.lastOf(d, t); return i < 0 ? null : d[i]; }
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }

  // ---------------- 3D model builders (y up, pad at y=0, height ~2.2) ----------------
  function circ(r, y, n, a0 = 0, a1 = TAU) { const P = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return P; }
  function tube(r, y0, y1, nR, nL, n = 48) {
    const L = [];
    for (let i = 0; i < nR; i++) L.push(circ(r, lerp(y0, y1, nR > 1 ? i / (nR - 1) : 0), n));
    for (let j = 0; j < nL; j++) { const a = j / nL * TAU; L.push([[Math.cos(a) * r, y0, Math.sin(a) * r], [Math.cos(a) * r, y1, Math.sin(a) * r]]); }
    return L;
  }
  function spokes(r0, r1, y, n) { const L = []; for (let j = 0; j < n; j++) { const a = j / n * TAU; L.push([[Math.cos(a) * r0, y, Math.sin(a) * r0], [Math.cos(a) * r1, y, Math.sin(a) * r1]]); } return L; }
  function part(name, lines, o = {}) { return Object.assign({ name, lines, axis: [0, 1, 0], dist: 0, hot: false, internal: false, rots: null, pivot: [0, 0, 0] }, o); }

  function towerModel() {
    return { name: 'tower', top: 2.3, R: 1.0, parts: [
      part('base', [...tube(0.95, 0, 0.12, 2, 20, 56), circ(0.8, 0.12, 48), ...spokes(0.2, 0.8, 0.12, 8)], { dist: 0 }),
      part('tier1', [...tube(0.66, 0.2, 0.76, 4, 14), circ(0.66, 0.2, 48), ...spokes(0.16, 0.66, 0.76, 6)], { dist: 0.1 }),
      part('tier2', [...tube(0.5, 0.84, 1.32, 3, 12), ...spokes(0.16, 0.5, 1.32, 6)], { dist: 0.22 }),
      part('tier3', [...tube(0.34, 1.4, 1.74, 3, 10, 36), ...spokes(0.0, 0.34, 1.74, 5)], { dist: 0.33 }),
      part('mast', [[[0, 1.74, 0], [0, 2.26, 0]], circ(0.11, 1.92, 18), circ(0.07, 2.06, 14), [[0, 2.26, 0], [0.06, 2.18, 0], [0, 2.1, 0], [-0.06, 2.18, 0], [0, 2.26, 0]]], { dist: 0.42 }),
      part('core', tube(0.14, 0.12, 1.78, 9, 6, 20), { internal: true, hot: true }),
    ] };
  }
  function globeModel() {
    const R = 0.8, cy = 1.1, sph = [];
    for (let k = 1; k < 8; k++) { const ph = -Math.PI / 2 + k * Math.PI / 8; sph.push(circ(R * Math.cos(ph), cy + R * Math.sin(ph), 56)); }
    for (let j = 0; j < 6; j++) { const th = j / 6 * Math.PI, P = []; for (let i = 0; i <= 56; i++) { const a = i / 56 * TAU; P.push([R * Math.cos(th) * Math.cos(a), cy + R * Math.sin(a), R * Math.sin(th) * Math.cos(a)]); } sph.push(P); }
    const arm = []; for (let i = 0; i <= 40; i++) { const a = -1.25 + 2.5 * i / 40; arm.push([-0.93 * Math.cos(a), cy + 0.93 * Math.sin(a), 0]); }
    const r = 0.18, oct = [[r, 0, 0], [0, r, 0], [-r, 0, 0], [0, -r, 0], [r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r], [r, 0, 0]].map((p) => [p[0], p[1] + cy, p[2]]);
    const oct2 = [[0, r, 0], [0, 0, r], [0, -r, 0], [0, 0, -r], [0, r, 0]].map((p) => [p[0], p[1] + cy, p[2]]);
    return { name: 'globe', top: 2.05, R: 1.05, sphere: { c: [0, cy, 0], r: R }, parts: [
      part('sphere', sph, { rots: (t) => [['y', t * 0.25]], pivot: [0, cy, 0], axis: [0, 1, 0], dist: 0.12 }),
      part('orbit', [circ(1.04, cy, 72), circ(1.0, cy, 72), ...spokes(1.0, 1.04, cy, 24).map((l) => l)], { rots: (t) => [['y', t * 0.6], ['z', 0.42]], pivot: [0, cy, 0], axis: [0, 1, 0], dist: 0.3 }),
      part('arm', [arm, [[0, 0.12, 0], [0, cy - 0.93 * Math.sin(1.25), 0]], [[-0.93 * Math.cos(1.25), cy - 0.93 * Math.sin(1.25), 0], [0, cy - 0.93 * Math.sin(1.25), 0]]], { axis: [-1, 0, 0], dist: 0.2 }),
      part('base', [circ(0.42, 0.03, 40), circ(0.32, 0.12, 36), ...tube(0.42, 0.0, 0.03, 1, 12, 40)], { dist: 0 }),
      part('core', [oct, oct2], { internal: true, hot: true, rots: (t) => [['y', -t * 0.9]], pivot: [0, cy, 0] }),
    ] };
  }
  function dialModel() {
    const ticks = []; for (let j = 0; j < 12; j++) { const a = -2.4 + j * (4.8 / 11), r0 = j % 5 === 0 ? 0.74 : 0.79; ticks.push([[Math.cos(a) * r0, 0.14, Math.sin(a) * r0], [Math.cos(a) * 0.9, 0.14, Math.sin(a) * 0.9]]); }
    const ribs = []; for (let j = 0; j < 28; j++) { const a = j / 28 * TAU; ribs.push([[Math.cos(a) * 0.56, 0.24, Math.sin(a) * 0.56], [Math.cos(a) * 0.56, 1.3, Math.sin(a) * 0.56]]); }
    const step = (t) => { const i = M.beatIndex(t); const b = i < 0 ? t : M.beat(i); return (Math.max(0, i) + M.ease.outBack(clamp((t - b) / 0.12))) * (TAU / 28); };
    return { name: 'dial', top: 1.75, R: 1.0, parts: [
      part('base', [...tube(0.95, 0, 0.1, 2, 24, 64), ...ticks, circ(0.9, 0.14, 64, -2.4, 2.4)], { dist: 0 }),
      part('knob', [circ(0.56, 0.24, 56), circ(0.56, 0.78, 56), circ(0.56, 1.3, 56), circ(0.46, 1.4, 48), ...ribs,
        [[0, 1.4, 0], [0.42, 1.4, 0]], [[0.36, 1.4, -0.05], [0.44, 1.4, 0], [0.36, 1.4, 0.05]]], { rots: (t) => [['y', -step(t)]], pivot: [0, 0, 0], dist: 0.32 }),
      part('collar', [circ(0.64, 0.18, 56), circ(0.64, 0.26, 56), ...spokes(0.56, 0.64, 0.26, 16)], { dist: 0.12 }),
      part('shaft', [...tube(0.1, 0.0, 1.55, 6, 6, 16), [[0, 1.55, 0], [0, 1.72, 0]]], { internal: true, hot: true }),
    ] };
  }
  function gyroModel() {
    const cy = 1.15;
    function band(r) { const a = circ(r, 0, 72), b = circ(r * 0.95, 0, 72), L = [a, b]; for (let j = 0; j < 24; j++) { const q = j / 24 * TAU; L.push([[Math.cos(q) * r, 0, Math.sin(q) * r], [Math.cos(q) * r * 0.95, 0, Math.sin(q) * r * 0.95]]); } return L.map((P) => P.map((p) => [p[0], p[1] + cy, p[2]])); }
    const core = [circ(0.22, cy, 28), circ(0.16, cy + 0.15, 24), circ(0.16, cy - 0.15, 24)];
    for (let j = 0; j < 4; j++) { const th = j / 4 * Math.PI, P = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU; P.push([0.22 * Math.cos(th) * Math.cos(a), cy + 0.22 * Math.sin(a), 0.22 * Math.sin(th) * Math.cos(a)]); } core.push(P); }
    return { name: 'gyro', top: 2.15, R: 1.0, parts: [
      part('outer', band(0.95), { rots: (t) => [['x', Math.PI / 2], ['y', t * 0.35]], pivot: [0, cy, 0], dist: 0.18 }),
      part('middle', band(0.76), { rots: (t) => [['z', Math.PI / 2], ['x', t * 0.8], ['y', t * 0.35]], pivot: [0, cy, 0], dist: 0.1 }),
      part('inner', band(0.58), { rots: (t) => [['z', t * 1.3], ['x', t * 0.8], ['y', t * 0.35]], pivot: [0, cy, 0], dist: 0.04 }),
      part('stand', [circ(0.5, 0.02, 48), circ(0.36, 0.12, 40), [[0, 0.12, 0], [0, cy - 0.95, 0]], [[-0.3, 0.12, 0], [0, 0.2, 0], [0.3, 0.12, 0]]], { dist: 0 }),
      part('core', core, { internal: true, hot: true, rots: (t) => [['y', t * 3]], pivot: [0, cy, 0] }),
    ] };
  }
  function padModel() {
    const L = [circ(1.25, 0, 96), circ(0.95, 0, 80), circ(0.42, 0, 48)];
    const dash = []; for (let i = 0; i < 48; i++) { if (i % 2) continue; dash.push(circ(1.1, 0, 4, i / 48 * TAU, (i + 1) / 48 * TAU)); }
    const ticks = []; for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, r1 = i % 6 === 0 ? 1.36 : 1.3; ticks.push([[Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25], [Math.cos(a) * r1, 0, Math.sin(a) * r1]]); }
    const rays = spokes(0.45, 0.93, 0, 12);
    return { parts: [part('rings', L), part('dash', dash), part('ticks', ticks), part('rays', rays, { internal: true })] };
  }
  const MODELS = { tower: towerModel(), globe: globeModel(), dial: dialModel(), gyro: gyroModel() };
  const PAD = padModel();
  const lockable = (m) => m.parts.map((p, i) => i).filter((i) => !m.parts[i].internal);

  // ---------------- plan: per main cue model, side and camera ----------------
  function sectionOf(cue) { return cue.section || cue.type; }
  const modelFor = (cue) => {
    const s = sectionOf(cue);
    if (cue.type === 'title' || cue.type === 'cta' || s === 'chorus') return 'globe';
    if (s === 'pre' || s === 'outro') return 'dial';
    if (s === 'call') return 'globe'; // the chorus globe stays built under the call line
    if (s === 'bridge') return 'gyro';
    return 'tower';
  };
  // shrink / slide the subject until pad + model stay inside its free side, the 96 px margin and clear of corner telemetry
  function fitSubject(p) {
    const mdl = MODELS[p.model];
    let rx0, rx1;
    if (p.side === 'C') { rx0 = 132 + 560 + 40; rx1 = 1824 - 36 - 520 - 30; }
    else if (p.side === 'L') { rx0 = p.x0 + p.pw + 36; rx1 = 1824 - 12; }
    else { rx0 = 96 + 12; rx1 = p.x0 - 36; }
    const ry0 = 160, ry1 = 905;
    const lyr = p.cue.type === 'lyric';
    const pitches = lyr ? [0, 0.22, -0.12, 0.34].map((d) => p.pitch + d) : [p.pitch];
    const smul = lyr ? 1.1 : 1;
    const pts = [];
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; pts.push([Math.cos(a) * 1.37, 0, Math.sin(a) * 1.37]);
      [0.2, mdl.top * 0.5, mdl.top + (/fact/.test(p.cue.type) ? 0.45 : p.s === 'chorus' || p.s === 'outro' ? 0.25 : 0.05)].forEach((y) => pts.push([Math.cos(a) * mdl.R * 1.05, y, Math.sin(a) * mdl.R * 1.05])); }
    const o = [0, 0, 0, 0];
    for (let it = 0; it < 40; it++) {
      let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
      for (const pi of pitches) for (let yi = 0; yi < 8; yi++) {
        setCam({ cx: p.scx, cy: p.scy, s: p.scale * smul, pitch: pi, yaw: yi / 8 * TAU, D: 6 });
        for (const q of pts) { proj(q[0], q[1], q[2], o); bx0 = Math.min(bx0, o[0]); bx1 = Math.max(bx1, o[0]); by0 = Math.min(by0, o[1]); by1 = Math.max(by1, o[1]); }
      }
      // centre horizontally in the free side, vertically between the limits
      p.scx += ((rx0 + rx1) / 2 - (bx0 + bx1) / 2) * 0.8;
      p.scy += ((ry0 + ry1) / 2 - (by0 + by1) / 2) * 0.5;
      if (bx1 - bx0 <= rx1 - rx0 && by1 - by0 <= ry1 - ry0 && bx0 >= rx0 - 2 && bx1 <= rx1 + 2 && by0 >= ry0 - 2 && by1 <= ry1 + 2) break;
      if (bx1 - bx0 > rx1 - rx0 || by1 - by0 > ry1 - ry0) p.scale *= 0.96;
    }
  }
  let lyricN = 0;
  const PLAN = MAIN.map((cue) => {
    const s = sectionOf(cue), p = { cue, s, model: modelFor(cue) };
    if (cue.type === 'lyric') { p.side = s === 'call' ? ((lyricN - 1) % 2 ? 'R' : 'L') : (lyricN++ % 2) ? 'R' : 'L'; p.pw = /chorus|call/.test(s) ? 1000 : 920; }
    else if (cue.type === 'facts') { p.side = 'C'; p.pw = 560; }
    else if (cue.type === 'fact') { p.side = 'L'; p.pw = 800; }
    else if (cue.type === 'cta') { p.side = 'L'; p.pw = 960; }
    else { p.side = 'L'; p.pw = 920; }
    if (p.side === 'C') { p.scx = 960; p.scale = 225; }
    else {
      const free = 1824 - 132 - p.pw;
      p.x0 = p.side === 'L' ? 132 : W - 132 - p.pw;
      p.scx = p.side === 'L' ? (132 + p.pw + 1824) / 2 : (96 + W - 132 - p.pw) / 2;
      p.scale = Math.min(cue.type === 'fact' ? 255 : 300, (free - 40) / 2 / 1.5);
    }
    if (p.model === 'dial') p.scale *= 1.2;
    p.pitch = { title: 0.5, verse: 0.36, pre: 0.3, chorus: 0.26, call: 0.55, bridge: 1.05, outro: 0.24, fact: 0.32, facts: 1.0, cta: 0.2 }[s] ?? 0.36;
    p.scy = s === 'outro' ? 450 : s === 'bridge' ? 540 : s === 'facts' ? 540 : s === 'fact' ? 590 : 500;
    fitSubject(p);
    return p;
  });
  PLAN.forEach((p, i) => {
    const prev = PLAN[i - 1], next = PLAN[i + 1];
    p.scanIn = !prev ? -0.85 : prev.model !== p.model ? p.cue.t0 : null;
    p.erase = next && next.model !== p.model ? p.cue.t1 - 0.28 : null;
  });
  const planOf = (cue) => PLAN.find((p) => p.cue === cue);
  const planAt = (t) => { let r = PLAN[0]; for (const p of PLAN) if (p.cue.t0 <= t) r = p; return r; };
  const keys = (f) => { const K = [[-10, f(PLAN[0])]]; PLAN.forEach((p) => K.push([p.cue.t0 - 0.35, f(p)])); return K; };
  const KX = [[-10, PLAN[0].scx]]; PLAN.forEach((p) => KX.push([p.cue.t0 - 0.12, p.scx]));
  const KS = keys((p) => p.scale), KP = keys((p) => p.pitch), KY = keys((p) => p.scy);
  // per-line camera grammar inside lyric cues: crane up/down and push in/out alternately
  PLAN.forEach((p) => { if (p.cue.type !== 'lyric') return; p.cue.lines.forEach((l, i) => { if (!i) return;
    const ph = [0, 0.22, -0.12, 0.34][i % 4], sc = [1, 1.0, 1.1, 0.94][i % 4];
    KP.push([l.t0 - 0.35, p.pitch + ph]); KS.push([l.t0 - 0.35, p.scale * sc]); }); });
  [KP, KS].forEach((K) => K.sort((a, b) => a[0] - b[0]));
  // yaw: cumulative whips; chorus lines whip, other lines nudge
  const KYAW = [[-10, 0.6]]; let yawAcc = 0.6;
  for (const p of PLAN) {
    const c = p.cue;
    if (c.type === 'lyric') for (const l of c.lines) { yawAcc += p.s === 'chorus' ? 0.85 : p.s === 'outro' ? 0.5 : 0.22; KYAW.push([l.t0 - 0.28, yawAcc]); }
    else if (c.type === 'facts') for (const it of c.items) { yawAcc += 0.7; KYAW.push([it.t - 0.25, yawAcc]); }
    else { yawAcc += 0.45; KYAW.push([c.t0 - 0.35, yawAcc]); }
  }
  const yawAt = (t) => t * 0.07 + M.track(t, KYAW, 0.92, 1.25);
  function camAt(t) {
    return { cx: M.track(t, KX, 0.92, 1.6), cy: M.track(t, KY, 0.95, 0.85), s: M.track(t, KS, 0.95, 0.85), pitch: M.track(t, KP, 0.95, 0.7), yaw: yawAt(t), D: 6 };
  }
  // target locks: per lyric line / fact / facts item
  const LOCKS = [];
  PLAN.forEach((p) => {
    const c = p.cue, L = lockable(MODELS[p.model]);
    if (c.type === 'lyric') c.lines.forEach((l, i) => LOCKS.push({ t: l.t0 - 0.1, end: c.t1, part: L[(i + 1) % L.length], model: p.model }));
    else if (c.type === 'fact') LOCKS.push({ t: c.t0 + 0.1, end: c.t1, part: L[1 + (MAIN.indexOf(c) % (L.length - 1))], model: p.model, fact: true });
    else if (c.type === 'facts') c.items.forEach((it, i) => LOCKS.push({ t: it.t + 0.02, end: c.t1, part: L[(i + 1) % L.length], model: p.model, fact: true }));
  });
  const lockAt = (t) => { let r = null; for (const k of LOCKS) if (k.t <= t && t < k.end) r = k; return r; };
  const GLITCH = (() => { const ch = PLAN.find((p) => p.s === 'chorus'); const d = ch ? nextDown(0, ch.cue.t0 - 0.05, ch.cue.t0 + 1) : null; return d ?? (ch ? ch.cue.t0 : -9); })();

  // ---------------- projection & wireframe render ----------------
  function setCam(cam) {
    CAM = cam; cam.cyw = Math.cos(cam.yaw); cam.syw = Math.sin(cam.yaw); cam.cp = Math.cos(cam.pitch); cam.spt = Math.sin(cam.pitch); cam.f = cam.s * cam.D;
  }
  function proj(x, y, z, out) {
    const c = CAM; y -= 1.05;
    const x1 = x * c.cyw - z * c.syw, z1 = x * c.syw + z * c.cyw;
    const y2 = y * c.cp + z1 * c.spt, z2 = -y * c.spt + z1 * c.cp;
    const k = c.f / (c.D + z2);
    out[0] = c.cx + x1 * k; out[1] = c.cy - y2 * k; out[2] = z2; out[3] = k;
    return out;
  }
  function rotPt(p, rr) { // rr: [[ax, cos, sin]] about pivot
    let x = p[0], y = p[1], z = p[2];
    for (const r of rr) {
      const c = r[1], s = r[2];
      if (r[0] === 'y') { const nx = x * c + z * s, nz = -x * s + z * c; x = nx; z = nz; }
      else if (r[0] === 'x') { const ny = y * c - z * s, nz = y * s + z * c; y = ny; z = nz; }
      else { const nx = x * c - y * s, ny = x * s + y * c; x = nx; y = ny; }
    }
    return [x, y, z];
  }
  const FOG_A = [0.95, 0.68, 0.44, 0.24], FOG_W = [1.9, 1.7, 1.5, 1.35];
  const PA = [0, 0, 0, 0], PB = [0, 0, 0, 0];
  // returns per-part screen bboxes
  function renderModel(x, mdl, t, o) {
    const B = [[], [], [], [], []];
    const hs = o.hs ?? 99, wave = o.wave, bbs = [];
    mdl.parts.forEach((pt, pi) => {
      const e = o.expl ? o.expl(pi) : 0;
      const off = [pt.axis[0] * pt.dist * e, pt.axis[1] * pt.dist * e, pt.axis[2] * pt.dist * e];
      const rr = pt.rots ? pt.rots(t).map((r) => [r[0], Math.cos(r[1]), Math.sin(r[1])]) : null;
      const pv = pt.pivot;
      const hotPart = (pi === o.ping && o.pingK > 0) || (pt.hot && (e > 0.25 || o.coreHot));
      const bb = [1e9, 1e9, -1e9, -1e9];
      for (const line of pt.lines) {
        let prev = null;
        for (const q0 of line) {
          let q = q0;
          if (rr) { const r = rotPt([q[0] - pv[0], q[1] - pv[1], q[2] - pv[2]], rr); q = [r[0] + pv[0], r[1] + pv[1], r[2] + pv[2]]; }
          q = [q[0] + off[0], q[1] + off[1], q[2] + off[2]];
          if (prev) {
            let a = prev, b = q;
            if (!(a[1] > hs && b[1] > hs)) {
              if (a[1] > hs) { const u = (hs - b[1]) / (a[1] - b[1]); a = [lerp(b[0], a[0], u), hs, lerp(b[2], a[2], u)]; }
              else if (b[1] > hs) { const u = (hs - a[1]) / (b[1] - a[1]); b = [lerp(a[0], b[0], u), hs, lerp(a[2], b[2], u)]; }
              proj(a[0], a[1], a[2], PA); proj(b[0], b[1], b[2], PB);
              const ym = (a[1] + b[1]) / 2;
              let k;
              if (hotPart || (wave != null && Math.abs(ym - wave) < 0.07) || (o.scanning && hs - ym < 0.06)) k = 4;
              else if (pt.internal) k = 3;
              else k = clamp(Math.floor(((PA[2] + PB[2]) / 2 + 1.2) / 2.4 * 4), 0, 3);
              B[k].push(PA[0], PA[1], PB[0], PB[1]);
              if (!pt.internal) { bb[0] = Math.min(bb[0], PA[0], PB[0]); bb[1] = Math.min(bb[1], PA[1], PB[1]); bb[2] = Math.max(bb[2], PA[0], PB[0]); bb[3] = Math.max(bb[3], PA[1], PB[1]); }
            }
          }
          prev = q;
        }
      }
      bbs[pi] = bb[0] < 1e8 ? bb : null;
    });
    const am = o.alpha ?? 1, wm = o.wmul ?? 1;
    x.lineCap = 'round';
    for (let k = 0; k < 5; k++) {
      const A = B[k]; if (!A.length) continue;
      x.beginPath();
      for (let i = 0; i < A.length; i += 4) { x.moveTo(A[i], A[i + 1]); x.lineTo(A[i + 2], A[i + 3]); }
      if (k === 4) { x.strokeStyle = T.hi(0.95 * am); x.lineWidth = 2.5 * wm; }
      else { x.strokeStyle = T.line(FOG_A[k] * am * (o.fog ?? 1)); x.lineWidth = FOG_W[k] * wm; }
      x.stroke();
    }
    return bbs;
  }
  function ringPath(x, r, y, n) { for (let i = 0; i <= n; i++) { const a = i / n * TAU; proj(Math.cos(a) * r, y, Math.sin(a) * r, PA); i ? x.lineTo(PA[0], PA[1]) : x.moveTo(PA[0], PA[1]); } }

  // ---------------- cached layers ----------------
  let CACHE = null;
  function cache() {
    if (CACHE) return CACHE;
    const dots = mk(W + 200, H + 200, (x, w, h) => {
      x.fillStyle = T.bg0; x.fillRect(0, 0, w, h);
      const lg = x.createRadialGradient(w / 2, h / 2 + 40, 0, w / 2, h / 2 + 40, 900); lg.addColorStop(0, T.bg1); lg.addColorStop(1, 'rgba(7,27,34,0)'); x.fillStyle = lg; x.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 48) for (let xx = 0; xx < w; xx += 48) {
        const d = Math.hypot(xx - w / 2, y - h / 2) / (w * 0.55); if (d > 1) continue;
        const s = (1 - d) * 1.8 + 0.6; x.fillStyle = T.dim(0.1 + 0.22 * (1 - d)); x.fillRect(xx - s / 2, y - s / 2, s, s);
      }
    });
    const plan = mk(W + 200, H + 200, (x, w, h) => {
      x.strokeStyle = T.dim(0.1); x.lineWidth = 1; x.beginPath();
      for (let y = 0; y < h; y += 64) { x.moveTo(0, y + 0.5); x.lineTo(w, y + 0.5); }
      for (let xx = 0; xx < w; xx += 64) { x.moveTo(xx + 0.5, 0); x.lineTo(xx + 0.5, h); }
      x.stroke(); x.strokeStyle = T.dim(0.2); x.beginPath();
      for (let y = 0; y < h; y += 320) { x.moveTo(0, y + 0.5); x.lineTo(w, y + 0.5); }
      for (let xx = 0; xx < w; xx += 320) { x.moveTo(xx + 0.5, 0); x.lineTo(xx + 0.5, h); }
      x.stroke();
    });
    const polar = mk(1400, 1400, (x, w) => {
      const c = w / 2; x.strokeStyle = T.dim(0.16); x.lineWidth = 1;
      for (let r = 120; r < c; r += 70) { x.beginPath(); x.arc(c, c, r, 0, TAU); x.stroke(); }
      x.beginPath(); for (let j = 0; j < 36; j++) { const a = j / 36 * TAU; x.moveTo(c + Math.cos(a) * 120, c + Math.sin(a) * 120); x.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c); } x.strokeStyle = T.dim(0.08); x.stroke();
      x.strokeStyle = T.dim(0.3); x.setLineDash([4, 10]); x.beginPath(); x.arc(c, c, 470, 0, TAU); x.stroke();
    });
    const vig = mk(W, H, (x) => {
      const r = x.createRadialGradient(W / 2, H * 0.52, H * 0.32, W / 2, H / 2, W * 0.66);
      r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,0.72)'); x.fillStyle = r; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(0,0,0,0.2)'; for (let y = 0; y < H; y += 4) x.fillRect(0, y, W, 1);
    });
    const lift = mk(256, 256, (x) => { const r = x.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, T.bg1); r.addColorStop(1, 'rgba(7,27,34,0)'); x.fillStyle = r; x.fillRect(0, 0, 256, 256); });
    const inter = mk(8, 4, (x) => { x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, 0, 8, 1); });
    const stripes = mk(8, 6, (x) => { x.fillStyle = T.line(0.22); x.fillRect(0, 0, 8, 2); });
    const wc = mk(W, H, () => {}), g1 = mk(W / 4, H / 4, () => {}), g2 = mk(W / 8, H / 8, () => {});
    CACHE = { lift, dots, plan, polar, vig, inter, stripes, wc, g1, g2, interP: null };
    return CACHE;
  }

  // ---------------- HUD primitives ----------------
  function corners(g, x0, y0, x1, y1, L) {
    g.beginPath();
    g.moveTo(x0, y0 + L); g.lineTo(x0, y0); g.lineTo(x0 + L, y0);
    g.moveTo(x1 - L, y0); g.lineTo(x1, y0); g.lineTo(x1, y0 + L);
    g.moveTo(x1, y1 - L); g.lineTo(x1, y1); g.lineTo(x1 - L, y1);
    g.moveTo(x0 + L, y1); g.lineTo(x0, y1); g.lineTo(x0, y1 - L);
    g.stroke();
  }
  function plate(g, x, y, w, h, a = 1, o = {}) {
    if (a <= 0 || w <= 2 || h <= 2) return;
    g.save();
    g.fillStyle = `rgba(1,8,12,${(o.op ?? 0.82) * a})`; g.fillRect(x, y, w, h);
    g.strokeStyle = (o.accent ? T.acc : T.line)(0.3 * a); g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    g.strokeStyle = (o.accent ? T.acc : T.line)(0.85 * a); g.lineWidth = 2; corners(g, x - 1, y - 1, x + w + 1, y + h + 1, 14);
    g.restore();
  }
  function targetBox(g, bb, k, o = {}) {
    if (!bb || k <= 0) return;
    const pad = o.pad ?? 22;
    const x0 = bb[0] - pad, y0 = bb[1] - pad, x1 = bb[2] + pad, y1 = bb[3] + pad;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, e = M.ease.outCubic(clamp(k));
    const s = lerp(1.9, 1, e), rot = lerp(Math.PI / 4, 0, e);
    const hw = (x1 - x0) / 2 * s, hh = (y1 - y0) / 2 * s, a = (o.alpha ?? 1) * clamp(k * 4) * (e < 1 ? 0.55 + 0.45 * e : 1);
    g.save(); g.translate(cx, cy); g.rotate(rot); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = o.flash ? T.hi(a) : T.line(0.9 * a); g.lineWidth = o.flash ? 3.2 : 2.2;
    corners(g, -hw, -hh, hw, hh, Math.min(hw, hh) * 0.36 + 8);
    g.lineWidth = 1.2; g.strokeStyle = T.line(0.55 * a); g.beginPath();
    g.moveTo(-12, 0); g.lineTo(12, 0); g.moveTo(0, -12); g.lineTo(0, 12);
    g.moveTo(-hw, 0); g.lineTo(-hw + 12, 0); g.moveTo(hw, 0); g.lineTo(hw - 12, 0);
    g.moveTo(0, -hh); g.lineTo(0, -hh + 12); g.moveTo(0, hh); g.lineTo(0, hh - 12); g.stroke();
    g.restore();
  }
  function leader(g, from, elbow, to, prog, pulse) {
    if (prog <= 0) return;
    const d1 = Math.hypot(elbow[0] - from[0], elbow[1] - from[1]), d2 = Math.hypot(to[0] - elbow[0], to[1] - elbow[1]);
    let L = (d1 + d2) * clamp(prog);
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = T.line(0.9); g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(from[0], from[1]);
    if (L <= d1) g.lineTo(lerp(from[0], elbow[0], L / d1), lerp(from[1], elbow[1], L / d1));
    else { g.lineTo(elbow[0], elbow[1]); L -= d1; g.lineTo(lerp(elbow[0], to[0], L / d2), lerp(elbow[1], to[1], L / d2)); }
    g.stroke();
    const ra = clamp(prog * 5);
    g.beginPath(); g.arc(from[0], from[1], 11 * ra, 0, TAU); g.stroke();
    g.fillStyle = T.hi(1); g.beginPath(); g.arc(from[0], from[1], 3.5, 0, TAU); g.fill();
    if (pulse > 0.02) { g.strokeStyle = T.line(0.8 * pulse); g.beginPath(); g.arc(from[0], from[1], 11 + 30 * (1 - pulse), 0, TAU); g.stroke(); }
    g.restore();
  }
  const GLY_D = '0123456789', GLY_A = '#%&@*+=<>/\\[]{}$?';
  function rollText(str, k, frame, seed = 0) {
    if (k >= 1) return str;
    let out = ''; const n = str.length;
    for (let i = 0; i < n; i++) {
      const ch = str[i];
      const lockAt = 0.2 + (n - 1 - i) / Math.max(1, n) * 0.75;
      if (ch === ' ' || k >= lockAt) { out += ch; continue; }
      if (k <= 0) { out += ' '; continue; }
      const set = /\d/.test(ch) ? GLY_D : GLY_A;
      out += set[Math.floor(M.hash(frame * 13.7 + i * 7.1 + seed) * set.length)];
    }
    return out;
  }
  // draw a string in fixed per-character cells taken from the final string (no jitter while rolling)
  function cellText(g, shown, final, x, y, size, weight, tracking, family = UI) {
    g.font = `${weight} ${size}px "${family}"`; if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    const tr = tracking * size; let cx = x;
    for (let i = 0; i < final.length; i++) {
      const cw = g.measureText(final[i]).width, ch = shown[i] || ' ';
      if (ch !== ' ' && ch === final[i]) g.fillText(ch, cx, y);
      else if (ch !== ' ') {
        // scrambling cell: monospaced glyph in a dim cell, clearly not a letter of the word
        const fs = g.fillStyle, cs = Math.round(size * 0.62);
        g.fillStyle = SCR_BG; g.fillRect(cx + 1, y - size * 0.7, cw - 2, size * 0.74);
        g.font = `500 ${cs}px "${MONO}"`; g.fillStyle = SCR_FG; const w = g.measureText(ch).width;
        g.fillText(ch, cx + (cw - w) / 2, y - size * 0.12);
        g.font = `${weight} ${size}px "${family}"`; g.fillStyle = fs;
      }
      cx += cw + tr;
    }
    return cx - x - tr;
  }
  function cellW(g, final, size, weight, tracking, family = UI) {
    g.font = `${weight} ${size}px "${family}"`; if ('letterSpacing' in g) g.letterSpacing = '0px';
    let w = 0; for (const ch of final) w += g.measureText(ch).width + tracking * size; return w - tracking * size;
  }
  function wrapCells(g, str, maxW, size, weight, tr, family) {
    const words = str.split(' '), rows = []; let cur = '';
    for (const w of words) { const t2 = cur ? cur + ' ' + w : w; if (cur && cellW(g, t2, size, weight, tr, family) > maxW) { rows.push(cur); cur = w; } else cur = t2; }
    if (cur) rows.push(cur); return rows;
  }
  // mono header text: shrink a little to stay on one row, otherwise wrap (never below 20 px)
  function kickFit(g, str, maxW, size0, weight, tr) {
    if (!str) return { size: size0, rows: [] };
    for (let s = size0; s >= Math.max(20, size0 - 6); s--) if (cellW(g, str, s, weight, tr, MONO) <= maxW) return { size: s, rows: [str] };
    const s = Math.max(20, size0 - 4); return { size: s, rows: wrapCells(g, str, maxW, s, weight, tr, MONO) };
  }
  function voiceBars(g, x, y, n, h, active, frame, a = 1) {
    g.save(); g.fillStyle = T.line(0.85 * a);
    for (let i = 0; i < n; i++) {
      const v = active ? 0.25 + 0.75 * M.hash(Math.floor(frame / 2) * 3.1 + i * 1.7) * (0.5 + 0.5 * Math.sin(i * 0.9)) : 0.12;
      const bh = Math.max(3, h * v); g.fillRect(x + i * 9, y - bh / 2, 5, bh);
    }
    g.restore();
  }
  const capActive = (t) => CAPS.some((c) => t >= c.t0 - 0.3 && t < c.t1 + 0.1);

  // ---------------- per-frame scene (computed in bg, read by cues) ----------------
  let F = null;
  function bg(g, c) {
    const t = c.t, C = cache(), P = planAt(t), cue = P.cue, mdl = MODELS[P.model];
    const cam = camAt(t); setCam(cam);
    // background layer by section, slow parallax with yaw
    const par = cam.yaw * 60;
    const ox = -100 + (((par % 48) + 48) % 48) - 24, oy = -100;
    const outroDim = P.s === 'outro' ? 1 - 0.6 * M.map(t, cue.t0, cue.t1) : 1;
    if (P.s === 'bridge' || P.s === 'facts') { g.fillStyle = T.bg0; g.fillRect(0, 0, W, H); }
    else g.drawImage(C.dots, ox, oy);
    if (P.s === 'bridge' || P.s === 'facts') { g.globalAlpha = 0.9; g.drawImage(C.plan, -100 + (((par * 1.3) % 64) + 64) % 64 - 32, -100 + ((cam.pitch * 200) % 64)); g.globalAlpha = 1; }
    if (P.s === 'chorus' || P.s === 'call') {
      const pa = 0.55 + 0.45 * c.down, rot = t * 0.04 + cam.yaw * 0.15, pcx = cam.cx, pcy = cam.cy + 40;
      g.save(); g.lineWidth = 1; g.strokeStyle = T.dim(0.16 * pa); g.beginPath();
      for (let r = 120; r < 700; r += 70) { g.moveTo(pcx + r, pcy); g.ellipse(pcx, pcy, r, r * 0.92, 0, 0, TAU); }
      g.stroke(); g.strokeStyle = T.dim(0.08 * pa); g.beginPath();
      for (let j = 0; j < 36; j++) { const a = rot + j / 36 * TAU; g.moveTo(pcx + Math.cos(a) * 120, pcy + Math.sin(a) * 110); g.lineTo(pcx + Math.cos(a) * 700, pcy + Math.sin(a) * 644); }
      g.stroke(); g.setLineDash([4, 10]); g.lineDashOffset = -rot * 470; g.strokeStyle = T.dim(0.3 * pa); g.beginPath(); g.ellipse(pcx, pcy, 470, 432, 0, 0, TAU); g.stroke(); g.restore();
    }
    if (P.s === 'pre') {
      const d = lastDown(t); if (d != null) { const u = M.map(t, d, d + 1.6); const y = lerp(150, 930, M.ease.inOutSine(u));
        const gr = g.createLinearGradient(0, y - 40, 0, y + 4); gr.addColorStop(0, T.line(0)); gr.addColorStop(1, T.line(0.16 * (1 - u)));
        g.fillStyle = gr; g.fillRect(96, y - 40, W - 192, 44); }
    }
    // floor glow under pad
    proj(0, 0, 0, PA);
    g.save(); g.translate(PA[0], PA[1]); g.scale(1, Math.max(0.12, Math.abs(cam.spt)) );
    const fl = g.createRadialGradient(0, 0, 0, 0, 0, 1.5 * cam.s);
    fl.addColorStop(0, T.line(0.12 + 0.06 * c.beat)); fl.addColorStop(1, T.line(0)); g.fillStyle = fl;
    g.beginPath(); g.arc(0, 0, 1.5 * cam.s, 0, TAU); g.fill(); g.restore();

    // scan state
    let hs = 99, scanning = false;
    if (P.scanIn != null && t < P.scanIn + 0.8) { hs = lerp(-0.05, mdl.top + 0.05, M.ease.outCubic(M.map(t, P.scanIn, P.scanIn + 0.75))); scanning = true; }
    if (P.erase != null && t >= P.erase) { hs = lerp(mdl.top + 0.05, -0.05, M.ease.inCubic(M.map(t, P.erase, cue.t1))); scanning = true; }
    // explode
    const lk = lockAt(t);
    let expl = null;
    if (cue.type === 'fact' || cue.type === 'facts') {
      const ek = M.sp(t - cue.t0 - 0.25, 'panel') * (1 - M.ease.inCubic(M.map(t, cue.t1 - 0.3, cue.t1 - 0.05)));
      expl = () => ek;
    } else if (P.s === 'chorus' || P.s === 'outro') { const ek = (P.s === 'outro' ? 0.6 : 0.35) * c.down; expl = () => ek; }
    let wave = null;
    if (P.s === 'chorus' || P.s === 'outro') { const d = lastDown(t); if (d != null && t - d < 0.65) wave = M.map(t, d, d + 0.6) * (mdl.top + 0.2) - 0.1; }
    // CTA ignition
    let ig = 0;
    if (cue.type === 'cta') {
      const igT = nextDown(t, cue.t0 + 0.6, cue.t0 + 2.2) ?? cue.t0 + 1;
      ig = M.e(t, igT, igT + 0.8, M.ease.outCubic);
      const wv = M.map(t, igT, igT + 1.3); if (wv > 0 && wv < 1) wave = wv * 2.3 - 0.1;
    }
    const ping = lk && lk.model === P.model ? lk.part : -1, pingK = lk ? 1 - M.map(t, lk.t + 0.15, lk.t + 0.4) : 0;
    const layer = (x) => {
    const WM = x === g ? 1 : 3.2;
    // pad
    const padRot = (t2) => [['y', t2 * 0.12]];
    PAD.parts.forEach((p) => { p.rots = padRot; });
    const padF = 0.75 + 0.25 * c.beat;
    renderModel(x, PAD, t, { fog: padF, alpha: outroDim, wmul: 0.9 * WM });
    // beat ring on pad
    x.strokeStyle = T.hi(0.5 * c.beat); x.lineWidth = 2; x.beginPath(); ringPath(x, 1.25, 0, 96); x.stroke();
    // solid hologram faces (globe, once, CTA) under lines
    if (ig > 0 && mdl.sphere) {
      proj(mdl.sphere.c[0], mdl.sphere.c[1], mdl.sphere.c[2], PA);
      const r = mdl.sphere.r * PA[3];
      const fr = x.createRadialGradient(PA[0], PA[1], 0, PA[0], PA[1], r);
      fr.addColorStop(0, T.line(0.03 * ig)); fr.addColorStop(0.62, T.line(0.08 * ig)); fr.addColorStop(0.9, T.line(0.3 * ig)); fr.addColorStop(1, T.hi(0.5 * ig));
      x.fillStyle = fr; x.beginPath(); x.arc(PA[0], PA[1], r, 0, TAU); x.fill();
      x.save(); x.beginPath(); x.arc(PA[0], PA[1], r, 0, TAU); x.clip();
      const pat = x.createPattern(C.stripes, 'repeat'); x.translate(0, (t * 30) % 6); x.globalAlpha = ig; x.fillStyle = pat; x.fillRect(PA[0] - r, PA[1] - r - 6, 2 * r, 2 * r + 12); x.restore();
      // beam
      proj(-1.1, 0, 0, PA); const l0 = [PA[0], PA[1]]; proj(1.1, 0, 0, PA); const r0 = [PA[0], PA[1]];
      proj(-0.55, 2.5, 0, PA); const l1 = [PA[0], PA[1]]; proj(0.55, 2.5, 0, PA); const r1 = [PA[0], PA[1]];
      const bmg = x.createLinearGradient(0, l0[1], 0, l1[1]); bmg.addColorStop(0, T.line(0.16 * ig)); bmg.addColorStop(1, T.line(0));
      x.fillStyle = bmg; x.beginPath(); x.moveTo(l0[0], l0[1]); x.lineTo(r0[0], r0[1]); x.lineTo(r1[0], r1[1]); x.lineTo(l1[0], l1[1]); x.closePath(); x.fill();
      x.fillStyle = T.hi(0.6 * ig);
      for (let i = 0; i < 46; i++) { const u = M.fract(M.hash(i * 3.3) + t * 0.06 * (0.5 + M.hash(i))), xx = (M.hash(i * 7.7) - 0.5) * 2 * (1 - 0.5 * u); proj(xx, u * 2.4, (M.hash(i * 1.9) - 0.5), PA); x.fillRect(PA[0] - 1.2, PA[1] - 1.2, 2.4, 2.4); }
    }
        // model, with sub-frame motion blur only inside a whip
    const yawPrev = yawAt(t - 1 / 60), vel = Math.abs(cam.yaw - yawPrev) * 60;
    const mo = { hs, scanning, expl, ping, pingK, wave, coreHot: ig > 0.5, wmul: (1 + 0.5 * ig) * WM, alpha: outroDim };
    let bbs;
    if (vel > 1.6) {
      for (let k = 2; k >= 1; k--) { const cy2 = camAt(t - k / 120); setCam(cy2); renderModel(x, mdl, t, { ...mo, alpha: 0.38 * outroDim }); }
      setCam(cam); bbs = renderModel(x, mdl, t, { ...mo, alpha: 0.7 * outroDim });
    } else bbs = renderModel(x, mdl, t, mo);
    // scan front
    if (scanning && hs > -0.04 && hs < mdl.top + 0.04) {
      const rr = mdl.R * 1.18;
      x.fillStyle = T.line(0.07); x.beginPath(); ringPath(x, rr, hs, 72); x.fill();
      x.strokeStyle = T.hi(0.95); x.lineWidth = 2.4; x.beginPath(); ringPath(x, rr, hs, 72); x.stroke();
      x.strokeStyle = T.line(0.5); x.lineWidth = 1.2; x.beginPath(); ringPath(x, rr * 1.06, hs, 72); x.stroke();
    }
      return bbs;
    };
    // glow source: the same layer stroked at 1/4 resolution with thick lines, blurred once more at 1/8
    const g1 = C.g1.getContext('2d'), g2 = C.g2.getContext('2d');
    g1.setTransform(1, 0, 0, 1, 0, 0); g1.globalCompositeOperation = 'source-over'; g1.clearRect(0, 0, W / 4, H / 4);
    g1.setTransform(0.25, 0, 0, 0.25, 0, 0); g1.globalCompositeOperation = 'lighter'; g1.lineJoin = 'round';
    layer(g1);
    g1.setTransform(1, 0, 0, 1, 0, 0);
    g2.globalCompositeOperation = 'copy'; g2.drawImage(C.g1, 0, 0, W / 8, H / 8);
    g1.globalCompositeOperation = 'lighter'; g1.globalAlpha = 0.9; g1.drawImage(C.g2, 0, 0, W / 4, H / 4); g1.globalAlpha = 1;
    g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true;
    g.globalAlpha = 0.42 + 0.15 * c.beat + 0.25 * ig; g.drawImage(C.g1, 0, 0, W, H);
    g.globalAlpha = 1;
    const bbs = layer(g);
    g.restore();
    // target box (lyrics: on the locked part; facts: drawn here too)
    let box = null;
    if (lk && lk.model === P.model && bbs[lk.part]) {
      const k = (t - lk.t) / 0.2, flash = c.down > 0.62 && t - lk.t > 0.18;
      targetBox(g, bbs[lk.part], k, { flash, pad: 20 });
      box = { bb: bbs[lk.part], k, lk };
    }
    F = { t, cam, P, bbs, box, ig };
  }

  // ---------------- title ----------------
  function titleCue(g, cue, c) {
    const P = planOf(cue), x0 = P.x0, pw = P.pw;
    const close = 1 - M.e(c.t, cue.t1 - 0.2, cue.t1, M.ease.inExpo);
    const str = (cue.text || TL.title || '').toUpperCase();
    if (!str.trim()) return;
    const kick = (cue.kicker || '').toUpperCase(), sub = cue.sub || '';
    const K = kickFit(g, kick, pw - 64, 26, 500, 0.12);
    const subRows = sub ? wrapCells(g, sub.toUpperCase(), pw - 64, 38, 400, 0.04, UI) : [];
    const top = K.rows.length ? 40 + 30 + 34 + (K.rows.length - 1) * 34 : 64;
    const hOf = (rs, sz) => top + rs.length * sz * 1.02 + 30 + subRows.length * 50 + 30;
    const fits = (rs, sz) => rs.every((r) => cellW(g, r, sz, 200, 0.12, UI) <= pw - 64);
    let size = 170, rows;
    for (; size >= 92; size -= 4) { rows = wrapCells(g, str, pw - 64, size, 200, 0.12, UI); if (rows.length <= 2 && fits(rows, size)) break; }
    // long titles: smaller, up to four rows, always inside the 190..860 band
    if (size < 92) for (size = 88; size >= 60; size -= 4) { rows = wrapCells(g, str, pw - 64, size, 200, 0.12, UI); if (rows.length <= 4 && fits(rows, size) && hOf(rows, size) <= 670) break; }
    size = Math.max(60, size); rows = wrapCells(g, str, pw - 64, size, 200, 0.12, UI);
    const h = hOf(rows, size);
    // a title that opens the film is already resolved on frame 0
    const lead = cue.t0 <= 0.05 ? Math.max(0.9, 1.1, 0.75 + (rows.length - 1) * 0.12, subRows.length ? 1.2 + (subRows.length - 1) * 0.1 : 0) + 0.02 : 0;
    const lt = c.lt + lead;
    const y0 = clamp(520 - h / 2, 190, 860 - h);
    const open = M.e(lt, 0, 0.3) * close;
    plate(g, x0, y0, pw * open, h, 1, { op: 0.66 });
    g.save(); g.beginPath(); g.rect(x0, y0, pw * open, h); g.clip();
    let y = y0 + 52;
    g.fillStyle = T.line(0.9);
    K.rows.forEach((r, i) => { cellText(g, rollText(r, M.map(lt, 0.05, 0.4), c.frame, 3 + i), r, x0 + 32, y, K.size, 500, 0.12, MONO); if (i < K.rows.length - 1) y += 34; });
    y += (K.rows.length ? 40 : 12) + size * 0.86;
    rows.forEach((r, i) => {
      const k = M.map(lt, 0.15 + i * 0.12, 0.75 + i * 0.12);
      g.fillStyle = k >= 1 ? T.hi(1) : T.line(0.95); cellText(g, rollText(r, k, c.frame, 11 + i), r, x0 + 32, y, size, 200, 0.12);
      y += size * 1.02;
    });
    y += -size * 1.02 + size * 0.14 + 26;
    g.strokeStyle = T.line(0.6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0 + 32, y); g.lineTo(x0 + 32 + (pw - 64) * M.e(lt, 0.6, 1.1), y); g.stroke();
    y += 52;
    subRows.forEach((r, i) => { g.fillStyle = T.hi(0.95); cellText(g, rollText(r, M.map(lt, 0.8 + i * 0.1, 1.2 + i * 0.1), c.frame, 21 + i), r, x0 + 32, y, 38, 400, 0.04); y += 50; });
    g.restore();
  }

  // ---------------- lyric ----------------
  const LCACHE = new Map();
  // word layout measured with the same per-cell widths cellText draws with, so text never leaves its plate
  function layCells(g, words, size, maxW) {
    const sp = size * 0.24, lh = size * 1.04, out = []; let x = 0, row = 0;
    for (const w of words) {
      const ww = cellW(g, w.w, size, 400, 0.02, UI);
      if (x > 0 && x + ww > maxW) { row++; x = 0; }
      out.push({ ...w, x, y: row * lh, width: ww, row }); x += ww + sp;
    }
    out.rows = row + 1; return out;
  }
  function lyricLayout(g, cue, P) {
    if (LCACHE.has(cue)) return LCACHE.get(cue);
    const base = { verse: 120, pre: 124, chorus: 146, call: 150, bridge: 120, outro: 150 }[P.s] || 120;
    const maxW = P.pw - 64;
    const lines = cue.lines.map((l) => {
      const words = l.words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
      let size = base, lay;
      for (; size >= 110; size -= 4) {
        lay = layCells(g, words, size, maxW);
        if (lay.rows <= 3 && !lay.some((w) => w.width > maxW)) break;
      }
      size = Math.max(110, size);
      lay = layCells(g, words, size, maxW);
      const hOf = (ly, sz) => 64 + 30 + (ly.rows - 1) * sz * 1.04 + sz * 0.84 + 40;
      // long lines or long words: step down (not below 64 px) until the card fits the 190..860 band and every word fits its row
      if (hOf(lay, size) > 670 || lay.some((w) => w.width > maxW)) {
        for (size = 106; size > 64; size -= 4) { lay = layCells(g, words, size, maxW); if (hOf(lay, size) <= 670 && !lay.some((w) => w.width > maxW)) break; }
        lay = layCells(g, words, size, maxW);
      }
      const h = hOf(lay, size);
      let hero = -1; words.forEach((w, i) => { if (hero < 0 && HERO.test(w.w)) hero = i; });
      return { size, lay, h, hero };
    });
    const maxH = Math.max(...lines.map((l) => l.h));
    const top = clamp(530 - maxH / 2, 190, 860 - maxH);
    const HK = [[-10, lines[0].h]]; cue.lines.forEach((l, i) => HK.push([l.t0 - 0.3, lines[i].h]));
    const r = { lines, top, HK }; LCACHE.set(cue, r); return r;
  }
  function lyricCue(g, cue, c) {
    const P = planOf(cue), L = lyricLayout(g, cue, P), t = c.t;
    const x0 = P.x0, pw = P.pw;
    const lastL = cue.lines[cue.lines.length - 1], endT = Math.min(cue.t1, lastL.t1 + 1.0 + 0.18);
    const open = M.e(c.lt, -0.02, 0.28), close = 1 - M.e(t, endT - 0.18, endT, M.ease.inExpo);
    if (close <= 0) return;
    // panel height follows the current line: it snaps open to a taller line (so no line is ever clipped
    // mid-reveal) and eases down to a shorter one quickly (so no stale, oversized panel lingers)
    const li = M.lineAt(cue, t + 0.3), line = cue.lines[li], LL = L.lines[li];
    // a shrink runs in the 0.12 s before the next line shows, alongside the outgoing line's wipe
    const nj = M.lineAt(cue, t + 0.42), NH = L.lines[nj].h;
    let ph = LL.h;
    if (nj > li && NH < LL.h) { const s = cue.lines[nj].t0 - 0.3; ph = LL.h + (NH - LL.h) * M.e(t, s - 0.12, s, M.ease.outCubic); }
    const wOpen = pw * open * close;
    plate(g, P.side === 'L' ? x0 : x0 + pw - wOpen, L.top, wOpen, ph, 1);
    g.save(); g.beginPath(); g.rect(x0, L.top, pw, ph); g.clip();
    // header row: line counter + voiceprint
    const wi = M.wordAt(line, t + 0.07), wAct = wi >= 0 && t < (line.words[wi].e + 0.05);
    g.fillStyle = T.line(0.9); M.text(g, 'LN ' + String(li + 1).padStart(2, '0') + ' / ' + String(cue.lines.length).padStart(2, '0'), x0 + 32, L.top + 42, { size: 24, family: MONO, weight: 500, tracking: 0.14 });
    voiceBars(g, x0 + pw - 32 - 14 * 9, L.top + 34, 14, 26, wAct, c.frame);
    g.strokeStyle = T.line(0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + 32, L.top + 62.5); g.lineTo(x0 + pw - 32, L.top + 62.5); g.stroke();
    // current line
    const nx = cue.lines[li + 1];
    const show0 = line.t0 - 0.3, show1 = Math.min(nx ? nx.t0 - 0.3 : Infinity, line.t1 + 1.0, cue.t1);
    if (t >= show0 && t < show1) {
      const outK = M.e(t, show1 - 0.12, show1, M.ease.inExpo);
      const by = L.top + 64 + 30 + LL.size * 0.84;
      if (outK > 0) { const tb = L.top + 66; g.beginPath(); g.rect(x0, tb, pw, (L.top + ph - tb) * (1 - outK)); g.clip(); }
      LL.lay.forEach((w, i) => {
        const rs = w.s - 0.07, k = (t - rs) / 0.12;
        const xx = x0 + 32 + w.x, yy = by + w.y;
        let shown;
        if (k <= 0) { g.fillStyle = GHOST; shown = w.w; }
        else { shown = rollText(w.w, k, c.frame, i * 5 + li * 31); g.fillStyle = (i === wi && wAct) ? T.hi(1) : (i === LL.hero && k >= 1) ? T.hi(0.96) : T.line(1); }
        cellText(g, shown, w.w, xx, yy, LL.size, 400, 0.02);
        if (i === wi && wAct && k >= 1) { g.fillStyle = T.hi(0.9); g.fillRect(xx, yy + 12, w.width * M.e(t, w.s, w.s + 0.12, M.ease.outCubic), 4); }
        if (i === LL.hero && k > 0) {
          const bk = (t - w.s) / 0.2;
          targetBox(g, [xx - 4, yy - LL.size * 0.8, xx + w.width + 4, yy + 6], bk, { pad: 12, flash: c.down > 0.62 && bk > 1, alpha: 0.9 });
        }
      });
    }
    g.restore();
  }

  // ---------------- fact ----------------
  function factCue(g, cue, c) {
    const P = planOf(cue), t = c.t, x0 = P.x0, pw = P.pw, lt = c.lt;
    const close = 1 - M.e(t, cue.t1 - 0.2, cue.t1, M.ease.inExpo);
    const big = String(cue.big || '').toUpperCase(), kick = (cue.kicker || '').toUpperCase();
    let size = Math.min(230, M.fit(g, big, pw - 72, { family: UI, weight: 300, tracking: 0.06 }, 80, 230));
    // a value too long for one row at 80 px wraps onto two
    let bigRows = [big];
    if (cellW(g, big, size, 300, 0.06) > pw - 72) { size = 80; bigRows = wrapCells(g, big, pw - 72, size, 300, 0.06, UI); }
    const K = kickFit(g, kick ? '// ' + kick : '', pw - 72, 26, 500, 0.12);
    const hd = 64 + Math.max(0, K.rows.length - 1) * 30;
    const labRows = cue.label ? wrapCells(g, cue.label.toUpperCase(), pw - 72, 42, 400, 0.03, UI) : [];
    const noteRows = cue.note ? wrapCells(g, cue.note.toUpperCase(), pw - 72, 26, 400, 0.04, MONO) : [];
    const h = hd + 30 + size * 0.82 + (bigRows.length - 1) * size * 1.02 + (labRows.length ? 40 + labRows.length * 54 : 10) + (noteRows.length ? 16 + noteRows.length * 38 : 0) + 30;
    const y0 = clamp(520 - h / 2, 190, 860 - h);
    const by = y0 + hd + 30 + size * 0.82;
    // leader from the locked part to the card's edge
    const bx = F && F.box && F.box.lk.fact ? F.box.bb : null;
    if (bx) {
      const from = [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2], to = [x0 + pw + 4, by - size * 0.4];
      const elbow = [Math.max(to[0] + 60, from[0] - Math.abs(from[1] - to[1]) * 0.7), to[1]];
      leader(g, from, elbow, to, M.e(lt, 0.35, 0.85, M.ease.outCubic) * close, c.beat);
    }
    const open = M.e(lt, 0, 0.3) * close;
    plate(g, x0, y0, pw * open, h, 1);
    g.save(); g.beginPath(); g.rect(x0, y0, pw * open, h); g.clip();
    g.fillStyle = T.line(0.9); K.rows.forEach((r, i) => cellText(g, rollText(r, M.map(lt, 0.08, 0.35), c.frame, 4 + i), r, x0 + 36, y0 + 44 + i * 30, K.size, 500, 0.12, MONO));
    g.strokeStyle = T.line(0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + 36, y0 + hd + 0.5); g.lineTo(x0 + pw - 36, y0 + hd + 0.5); g.stroke();
    const lockT = nextDown(t, cue.t0 + 0.6, cue.t0 + 1.05) ?? cue.t0 + 0.8;
    const k = M.map(t, cue.t0 + 0.25, lockT);
    g.fillStyle = t < lockT ? T.line(0.95) : t < lockT + 1 / 30 ? T.hi(1) : T.acc(1);
    bigRows.forEach((r, i) => cellText(g, rollText(r, k, c.frame, 7 + i), r, x0 + 36, by + i * size * 1.02, size, 300, 0.06));
    let y = by + (bigRows.length - 1) * size * 1.02 + 40 + 40;
    labRows.forEach((r, i) => { g.fillStyle = T.hi(0.96); cellText(g, rollText(r, M.map(lt, 0.5 + i * 0.08, 0.8 + i * 0.08), c.frame, 9 + i), r, x0 + 36, y, 42, 400, 0.03); y += 54; });
    if (noteRows.length) { y += 6; noteRows.forEach((r, i) => { g.fillStyle = T.line(0.85); cellText(g, rollText(r, M.map(lt, 0.8 + i * 0.08, 1.1 + i * 0.08), c.frame, 19 + i), r, x0 + 36, y, 26, 400, 0.04, MONO); y += 38; }); }
    g.restore();
  }

  // ---------------- facts (rapid fire + chip rail) ----------------
  function factsCue(g, cue, c) {
    const t = c.t, lt = c.lt, items = cue.items;
    const close = 1 - M.e(t, cue.t1 - 0.2, cue.t1, M.ease.inExpo);
    const cx0 = 132, cw = 560, ch = 300, cy0 = 300;
    const rx = 1824 - 36 - 520, rw = 520;
    // chip rail: 104 px chips, tighter when many values have to dock above the bottom margin
    const step = Math.min(122, (900 - 290) / Math.max(1, items.length - 1)), chipH = Math.min(104, step - 12);
    let cur = 0; items.forEach((it, i) => { if (it.t <= t + 0.02) cur = i; });
    // leader from locked part to the card
    if (F && F.box && F.box.lk.fact) {
      const bx = F.box.bb, from = [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2], to = [cx0 + cw + 4, cy0 + ch / 2];
      leader(g, from, [Math.max(to[0] + 40, from[0] - 80), to[1]], to, M.e(t, items[cur].t, items[cur].t + 0.3, M.ease.outCubic) * close, c.beat);
    }
    const open = M.e(lt, 0, 0.25) * close;
    plate(g, cx0, cy0, cw * open, ch, 1);
    g.save(); g.beginPath(); g.rect(cx0, cy0, cw * open, ch); g.clip();
    const kick = cue.kicker ? '// ' + cue.kicker.toUpperCase() : '//';
    const kS = Math.max(18, Math.min(26, M.fit(g, kick, cw - 64 - 90, { family: MONO, weight: 500, tracking: 0.12 }, 18, 26)));
    g.fillStyle = T.line(0.9); M.text(g, kick, cx0 + 32, cy0 + 44, { size: kS, family: MONO, weight: 500, tracking: 0.12 });
    g.strokeStyle = T.line(0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(cx0 + 32, cy0 + 64.5); g.lineTo(cx0 + cw - 32, cy0 + 64.5); g.stroke();
    M.text(g, String(cur + 1).padStart(2, '0') + '/' + String(items.length).padStart(2, '0'), cx0 + cw - 32, cy0 + 44, { size: 24, family: MONO, weight: 500, align: 'right', color: T.line(0.9) });
    const it = items[cur], big = String(it.big || '').toUpperCase();
    const size = Math.min(150, M.fit(g, big, cw - 64, { family: UI, weight: 300, tracking: 0.05 }, 60, 150));
    const lockT = it.t + 0.3, k = M.map(t, it.t, lockT);
    g.fillStyle = t < lockT ? T.line(0.95) : t < lockT + 1 / 30 ? T.hi(1) : T.acc(1);
    cellText(g, rollText(big, k, c.frame, cur * 9), big, cx0 + 32, cy0 + 90 + size * 0.82, size, 300, 0.05);
    const lab = String(it.label || '').toUpperCase(), lS = Math.max(26, Math.min(42, M.fit(g, lab, cw - 64, { family: UI, weight: 400, tracking: 0.03 }, 26, 42)));
    g.fillStyle = T.hi(0.96); cellText(g, rollText(lab, M.map(t, it.t + 0.05, it.t + 0.22), c.frame, cur * 9 + 3), lab, cx0 + 32, cy0 + ch - 40, lS, 400, 0.03);
    g.restore();
    // chip rail: finished values dock and stay
    g.fillStyle = T.line(0.9); M.text(g, '// REF', rx, 262, { size: 24, family: MONO, weight: 500, tracking: 0.14 });
    items.forEach((itm, i) => {
      const nxt = items[i + 1]; if (!nxt) return;
      const d = M.e(t, nxt.t - 0.05, nxt.t + 0.25, M.ease.outCubic); if (d <= 0) return;
      const sy = 290 + i * step;
      const xx = lerp(cx0 + cw - rw, rx, d), yy = lerp(cy0 + 60, sy, d), a = clamp(d * 3) * close;
      plate(g, xx, yy, rw, chipH, a, { accent: true });
      g.save(); g.globalAlpha = a;
      const cb = String(itm.big || '').toUpperCase(), cl = String(itm.label || '').toUpperCase(), cs = 54 * chipH / 104;
      const bS = Math.min(cs, M.fit(g, cb, rw * 0.5, { family: UI, weight: 300, tracking: 0.04 }, 24, cs));
      const bW = M.measure(g, cb, { family: UI, weight: 300, tracking: 0.04, size: bS });
      const lS2 = Math.min(30, M.fit(g, cl, rw - 52 - bW - 24, { family: UI, weight: 400, tracking: 0.04 }, 18, 30));
      g.fillStyle = T.acc(1); M.text(g, cb, xx + 26, yy + chipH * 66 / 104 - (cs - bS) * 0.35, { size: bS, family: UI, weight: 300, tracking: 0.04 });
      g.fillStyle = T.hi(0.95); M.text(g, cl, xx + rw - 26, yy + chipH * 64 / 104 - (30 - lS2) * 0.35, { size: lS2, family: UI, weight: 400, tracking: 0.04, align: 'right' });
      g.restore();
    });
  }

  // ---------------- caption (subtitle HUD) ----------------
  function captionCue(g, cue, c) {
    const lt = c.lt, str = String(cue.text || '').toUpperCase();
    if (!str.trim()) return;
    const room = 1500 - (64 + 14 * 9 + 28);
    // long captions: shrink to 30 px, then wrap onto two rows
    let cs = 38; while (cs > 30 && cellW(g, str, cs, 500, 0.04, UI) > room) cs -= 2;
    const crow = cellW(g, str, cs, 500, 0.04, UI) > room ? wrapCells(g, str, room, cs, 500, 0.04, UI) : [str];
    const tw = Math.max(...crow.map((r) => cellW(g, r, cs, 500, 0.04, UI))), w = Math.min(1500, tw + 64 + 14 * 9 + 28), h = 84 + (crow.length - 1) * cs * 1.2;
    const x0 = (W - w) / 2, y0 = H - 96 - h;
    const open = M.e(lt, -0.05, 0.25) * (1 - M.e(c.t, cue.t1 - 0.15, cue.t1, M.ease.inExpo));
    const ww = w * open;
    plate(g, W / 2 - ww / 2, y0, ww, h, 1, { op: 0.86 });
    g.save(); g.beginPath(); g.rect(W / 2 - ww / 2, y0, ww, h); g.clip();
    voiceBars(g, x0 + 30, y0 + h / 2, 14, 36, lt > 0.1 && c.t < cue.t1 - 0.3, c.frame);
    g.fillStyle = T.hi(1);
    crow.forEach((r, i) => cellText(g, rollText(r, M.map(lt, 0.05, 0.4), c.frame, 77 + i), r, x0 + 30 + 14 * 9 + 24, y0 + h / 2 + cs * 0.37 + (i - (crow.length - 1) / 2) * cs * 1.2, cs, 500, 0.04));
    g.restore();
  }

  // ---------------- CTA (final spec sheet) ----------------
  function ctaCue(g, cue, c) {
    const P = planOf(cue), lt = c.lt, x0 = P.x0, pw = P.pw, t = c.t;
    // the call to action falls back to the film's own title when the cue carries no text
    const firstTitle = TL.cues.find((q) => q.type === 'title' && q.text);
    const text = cue.text || TL.title || (firstTitle ? firstTitle.text : '');
    if (!String(text).trim()) return;
    let rows = String(text).toUpperCase().split('|').map((r) => r.trim()).filter(Boolean);
    let size = 130; for (; size > 80; size -= 4) if (rows.every((r) => cellW(g, r, size, 300, 0.08) <= pw - 64)) break;
    if (!rows.every((r) => cellW(g, r, size, 300, 0.08) <= pw - 64)) rows = rows.flatMap((r) => wrapCells(g, r, pw - 64, size, 300, 0.08, UI));
    const kick = (cue.kicker || '').toUpperCase(), date = (cue.date || '').toUpperCase();
    const K = kickFit(g, kick ? '// ' + kick : '', pw - 64, 24, 500, 0.1);
    const hd = 64 + Math.max(0, K.rows.length - 1) * 28;
    const subRows = cue.sub ? wrapCells(g, cue.sub.toUpperCase(), pw - 64, 32, 400, 0.03, UI) : [];
    let dSize = 64; while (dSize > 40 && cellW(g, date, dSize, 400, 0.06) + 48 > pw - 64) dSize -= 4;
    const dW = cellW(g, date, dSize, 400, 0.06) + 48, dH = date ? 96 + 30 : 0;
    const h = hd + 26 + rows.length * size * 1.02 + 30 + dH + subRows.length * 44 + 26;
    const y0 = clamp(520 - h / 2, 170, 860 - h);
    const open = M.e(lt, 0, 0.3);
    plate(g, x0, y0, pw * open, h, 1);
    g.save(); g.beginPath(); g.rect(x0, y0, pw * open, h); g.clip();
    g.fillStyle = T.line(0.9); K.rows.forEach((r, i) => cellText(g, rollText(r, M.map(lt, 0.1, 0.5), c.frame, 5 + i), r, x0 + 32, y0 + 44 + i * 28, K.size, 500, 0.1, MONO));
    g.strokeStyle = T.line(0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + 32, y0 + hd + 0.5); g.lineTo(x0 + pw - 32, y0 + hd + 0.5); g.stroke();
    let y = y0 + hd + 26 + size * 0.84;
    rows.forEach((r, i) => { const k = M.map(lt, 0.2 + i * 0.15, 0.85 + i * 0.15); g.fillStyle = k >= 1 ? T.hi(1) : T.line(0.95); cellText(g, rollText(r, k, c.frame, 41 + i), r, x0 + 32, y, size, 300, 0.08); y += size * 1.02; });
    y += -size * 1.02 + size * 0.16 + 30;
    // date value plate, locks amber on a downbeat
    const lockT = nextDown(t, cue.t0 + 1.4, cue.t0 + 2.6) ?? cue.t0 + 1.8;
    const dk = M.map(t, cue.t0 + 0.8, lockT), locked = t >= lockT;
    if (date) {
      plate(g, x0 + 32, y, dW * M.e(lt, 0.7, 1.0), 96, 1, { accent: locked, op: 0.9 });
      g.fillStyle = !locked ? T.line(0.95) : t < lockT + 1 / 30 ? T.hi(1) : T.acc(1);
      cellText(g, rollText(date, dk, c.frame, 51), date, x0 + 32 + 24, y + 48 + dSize * 0.36, dSize, 400, 0.06);
    }
    y += dH + 32;
    subRows.forEach((r, i) => { g.fillStyle = T.hi(0.95); cellText(g, rollText(r, M.map(lt, 1.6 + i * 0.12, 1.95 + i * 0.12), c.frame, 61 + i), r, x0 + 32, y, 32, 400, 0.03); y += 44; });
    g.restore();
  }

  // ---------------- post: HUD chrome (sharp foreground), interlace, vignette, grain, one glitch ----------------
  function post(g, c) {
    const C = cache(), t = c.t, cam = F ? F.cam : camAt(t), P = F ? F.P : planAt(t);
    g.save();
    g.drawImage(C.vig, 0, 0);
    // chrome
    const m = 96, dimOut = P.s === 'outro' ? 1 - 0.5 * M.map(t, P.cue.t0, P.cue.t1) : 1;
    g.strokeStyle = T.line(0.55 * dimOut); g.lineWidth = 1.6; corners(g, m, m, W - m, H - m, 46);
    g.strokeStyle = T.dim(0.6 * dimOut); g.lineWidth = 1; g.beginPath();
    const off = (((cam.yaw * 140) % 24) + 24) % 24;
    for (let y = 200 + off; y < H - 200; y += 24) {
      const big = Math.round((y - off - 200) / 24) % 5 === 0;
      g.moveTo(m + 8, y); g.lineTo(m + 8 + (big ? 16 : 8), y); g.moveTo(W - m - 8, y); g.lineTo(W - m - 8 - (big ? 16 : 8), y);
    }
    g.stroke();
    // section name from the timeline; cue types without one get a generic HUD mode word
    const mode = (P.cue.section || { title: 'INTRO', fact: 'NOTE', facts: 'SHEET', cta: 'END', lyric: 'TRACK' }[P.cue.type] || 'TRACK').toUpperCase();
    M.text(g, '// ' + mode, m + 28, m + 42, { size: 24, family: MONO, weight: 500, tracking: 0.12, color: T.line(0.85 * dimOut) });
    const tc = 'T ' + t.toFixed(2).padStart(6, '0') + '  B ' + String(Math.max(0, c.beatIdx)).padStart(3, '0');
    M.text(g, tc, W - m - 28, m + 42, { size: 24, family: MONO, weight: 500, align: 'right', color: T.line(0.85 * dimOut) });
    if (!capActive(t)) {
      const yd = ((cam.yaw * 180 / Math.PI) % 360 + 360) % 360;
      M.text(g, 'AZ ' + yd.toFixed(1).padStart(5, '0') + '°', m + 28, H - m - 26, { size: 24, family: MONO, weight: 400, color: T.line(0.8 * dimOut) });
      M.text(g, 'EL ' + (cam.pitch * 180 / Math.PI).toFixed(1).padStart(4, '0') + '°', W - m - 28, H - m - 26, { size: 24, family: MONO, weight: 400, align: 'right', color: T.line(0.8 * dimOut) });
    }
    g.restore();
    M.grain(g, W, H, c.frame, 0.035);
    // one three-frame glitch on the biggest change
    const gf = Math.round(GLITCH * 30);
    if (c.frame >= gf && c.frame < gf + 3) {
      const r = M.rng(9000 + c.frame - gf);
      for (let i = 0; i < 7; i++) { const y = Math.floor(r() * H), hh = 8 + Math.floor(r() * 60), dx = Math.round((r() - 0.5) * 80); g.drawImage(g.canvas, 0, y, W, hh, dx, y, W, hh); }
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = T.hi(0.08); g.fillRect(0, 0, W, H); g.restore();
    }
  }

  window.STYLE = {
    name: 'hologramhud',
    fonts: ['200 100px "Oswald"', '300 100px "Oswald"', '400 100px "Oswald"', '500 40px "Oswald"', '400 24px "JetBrains Mono"', '500 24px "JetBrains Mono"'],
    bg,
    cues: { title: titleCue, lyric: lyricCue, fact: factCue, facts: factsCue, caption: captionCue, cta: ctaCue },
    post,
  };
})();
