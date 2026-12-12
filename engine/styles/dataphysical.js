/* STYLE: dataphysical — "Plates on a Walnut Dial" (ported from Lemo-Opuscar "Data Physicalization",
 * MIT, (c) 2026 LemoLab, github.com/lemomo-ai/lemo-opuscar, styles/data-physical).
 * One persistent studio set: a walnut dial on a seamless greige sweep, 12 sectors x 2 series of stacked
 * plates (sand-tinted metal and dusty-teal acrylic; every 10th plate is brass, the shared ruler). The set is
 * drawn in a small orthographic 3D rig (azimuth, elevation, scale) so every shot is a camera move inside
 * the same set: lateral track around the ring (verse), crane with the rising top (pre), three-quarter
 * pushes on downbeats (chorus), macro on one stack with unit brackets (call), near top-view orbit
 * (bridge), pull-back to the installation (cta).
 * Growth is assembly: every sung word places one plate (it lands on w.s - 60 ms, quintic ease-out, a yaw
 * that unwinds); a plate once landed never moves. Facts drop "the last object", a brass puck, with gravity
 * and one damped bounce. Light: warm key from camera front-right at 20-35 deg, long soft shadows to the
 * back-left (rendered at 1/6 resolution and blurred), cool rim on left-facing faces, light grain.
 * Type is screen space only: readings on 95% paper plates pinned to their object by a routed 1.6 px
 * leader from the swatch. Inter 300 for readings and lyrics, Inter 500 labels, IBM Plex Mono units/kickers, Instrument
 * Serif only for titles. One accent, signal orange, = the reading that matters (hero word, fact value, date).
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const P = {
    sw0: [222, 216, 206], sw1: [201, 194, 183], sw2: [186, 178, 166],
    ink: '#1C1D20', ink2: '#3F4044', ghost: '#6B6660', paper: '240,236,229', acc: '#A63A0C', accR: '#C9501A',
    alu: [206, 182, 150], acr: [112, 164, 162], brass: [212, 174, 112],
  };
  const SER = 'Instrument Serif', IN = 'Inter', MO = 'IBM Plex Mono';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');
  const rgb = (c, k = 1, add = [0, 0, 0], a = 1) => `rgba(${Math.round(M.clamp(c[0] * k + add[0], 0, 255))},${Math.round(M.clamp(c[1] * k + add[1], 0, 255))},${Math.round(M.clamp(c[2] * k + add[2], 0, 255))},${a})`;
  const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  const sectionOf = (cue) => !cue ? 'title' : cue.type === 'lyric' ? (cue.section || 'verse') : cue.type;

  // ---------------- the set ----------------
  const R = 520, T = 34, A = 34, PT = 8.6, TH = 7.0, NS = 12; // dial radius, slab thickness, plate half-size, pitch, thickness
  const STACKS = [];
  for (let k = 0; k < NS; k++) {
    const a = k / NS * TAU - Math.PI / 2;
    for (let s = 0; s < 2; s++) {
      const r = 200 + k * 9 + s * 96;
      STACKS.push({ k, ser: s ? 'acr' : 'alu', a, X: Math.cos(a) * r, Z: Math.sin(a) * r, yaw: a + (s ? 0.5 : 0.15),
        n0: s ? 1 + Math.floor(k * 0.75) : 3 + Math.floor(k * 0.42), lands: [] });
    }
  }
  const SID = (sector, ser) => ((sector % NS) + NS) % NS * 2 + ser;
  // landing schedule: each sung word places one plate on its line's stack
  const LINES = []; // {line, cue, sid}
  {
    let L = 0;
    for (const c of MAIN) if (c.type === 'lyric') for (const ln of c.lines) {
      const sid = SID(L, L % 2); LINES.push({ ln, cue: c, sid, L });
      for (const w of ln.words) STACKS[sid].lands.push(w.s - 0.06);
      if ((c.section || '') === 'chorus') {
        // choruses hit harder: on each downbeat in the line, the partner stack takes a 3-plate cascade
        const db = M.A.downbeats.filter((d) => d >= ln.t0 && d < ln.t1);
        for (const d of db) for (let j = 0; j < 3; j++) STACKS[sid ^ 1].lands.push(d + j * 0.09);
      }
      L++;
    }
    // titles: a plate lands on each beat, round the ring
    let j = 0;
    for (const c of MAIN) if (c.type === 'title') for (const b of M.A.beats) if (b >= c.t0 && b < c.t1 - 0.2) { STACKS[SID(j * 5, j % 2)].lands.push(b); j++; }
  }
  // per-plate jitter (seeded): offset, yaw, value
  const JIT = STACKS.map((st, si) => { const r = M.rng(101 + si * 7), a = []; for (let i = 0; i < 90; i++) a.push([(r() - 0.5) * 5, (r() - 0.5) * 5, (r() - 0.5) * 0.07, 1 + (r() - 0.5) * 0.14]); return a; });

  // ---------------- camera rig ----------------
  const KEYS = [];
  function stackFrontTheta(st, off) { return st.a - Math.PI / 2 + off; }
  function countAt(st, t) { let n = st.n0; for (const x of st.lands) if (x <= t) n++; return n; }
  function pose(o) { return Object.assign({ th: 0, ph: 0.5, s: 1, tx: 0, ty: 40, tz: 0, ax: 1300, ay: 620, dth: 0.01, dph: 0, ds: 0.004 }, o); }
  {
    for (const c of MAIN) {
      const sec = sectionOf(c);
      if (c.type === 'title') KEYS.push({ t: c.t0, p: pose({ th: c.t0 < 1 ? 0.25 : -0.55, ph: 0.62, s: 0.92, ty: 60, ax: 1440, ay: 600, dth: 0.035 }) });
      else if (c.type === 'fact') KEYS.push({ t: c.t0 - 0.3, p: pose({ th: KEYS.length * 0.9, ph: 0.55, s: 1.08, ty: 30, ax: 1310, ay: 640, dth: 0.02 }) });
      else if (c.type === 'facts') KEYS.push({ t: c.t0 - 0.3, p: pose({ th: 1.2, ph: 0.5, s: 1.0, ty: 60, ax: 1330, ay: 620, dth: 0.008 }) });
      else if (c.type === 'cta') KEYS.push({ t: c.t0 - 0.3, p: pose({ th: 0.4, ph: 0.98, s: 0.86, ty: 40, ax: 1330, ay: 570, dth: 0.022, ds: 0.002 }) });
      else if (c.type === 'lyric') {
        for (const L of LINES.filter((x) => x.cue === c)) {
          const st = STACKS[L.sid], ln = L.ln, hEnd = countAt(st, ln.t1) * PT, side = L.L % 2 ? 0.42 : -0.3;
          let p;
          if (sec === 'pre') p = pose({ th: stackFrontTheta(st, side), ph: 0.2, dph: 0.11, s: 1.55, tx: st.X, tz: st.Z, ty: hEnd * 0.55, ax: 1340, ay: 660, dth: 0.03 });
          else if (sec === 'chorus') p = L.L % 2 ? pose({ th: stackFrontTheta(st, 0.55), ph: 0.5, s: 1.1, tx: st.X * 0.6, tz: st.Z * 0.6, ty: hEnd * 0.45, ax: 1260, ay: 470, dth: 0.03 })
            : pose({ th: stackFrontTheta(st, -0.2), ph: 0.3, s: 1.7, tx: st.X, tz: st.Z, ty: hEnd * 0.5, ax: 1380, ay: 430, dth: -0.03 });
          else if (sec === 'call') p = pose({ th: stackFrontTheta(st, 0.25), ph: 0.3, s: 2.5, tx: st.X, tz: st.Z, ty: hEnd * 0.6, ax: 1440, ay: 640, dth: 0.012, ds: 0.01 });
          else if (sec === 'bridge') p = pose({ th: 2.2 + L.L * 0.32, ph: 1.12, s: 0.9, ty: 0, ax: 1320, ay: 580, dth: 0.05 });
          else if (sec === 'outro') p = pose({ th: stackFrontTheta(st, 0.6), ph: 0.8, s: 1.0, tx: st.X * 0.3, tz: st.Z * 0.3, ty: 0, ax: 1330, ay: 640, dth: 0.04 });
          else p = L.L % 2 ? pose({ th: stackFrontTheta(st, 0.5), ph: 0.42, s: 1.5, tx: st.X, tz: st.Z, ty: hEnd * 0.45, ax: 1400, ay: 680, dth: 0.022 })
            : pose({ th: stackFrontTheta(st, -0.35), ph: 0.2, s: 2.0, tx: st.X, tz: st.Z, ty: hEnd * 0.55, ax: 1420, ay: 700, dth: -0.02 });
          KEYS.push({ t: Math.max(c.t0 - 0.3, ln.t0 - 0.55), p, L: L.sid });
        }
      }
    }
    KEYS.sort((a, b) => a.t - b.t);
    for (let i = KEYS.length - 1; i > 0; i--) if (KEYS[i].t - KEYS[i - 1].t < 1.0) KEYS[i].t = KEYS[i - 1].t + 1.0;
    // unwrap azimuth so moves take the short way
    for (let i = 1; i < KEYS.length; i++) { let d = KEYS[i].p.th - KEYS[i - 1].p.th; d -= Math.round(d / TAU) * TAU; KEYS[i].p.th = KEYS[i - 1].p.th + d; }
  }
  function poseAt(k, t) { const p = k.p, dt = t - k.t; return { th: p.th + p.dth * dt, ph: M.clamp(p.ph + p.dph * Math.min(dt, 3.5), 0.1, 1.3), s: p.s * (1 + p.ds * dt), tx: p.tx, ty: p.ty, tz: p.tz, ax: p.ax, ay: p.ay }; }
  function camAt(t) {
    let i = 0; for (let j = 0; j < KEYS.length; j++) if (KEYS[j].t <= t) i = j;
    const k = KEYS[i], q = poseAt(k, t);
    if (i > 0) {
      const b = M.e(t, k.t, k.t + 1.0, M.ease.inOutCubic);
      if (b < 1) { const p = poseAt(KEYS[i - 1], t); for (const key in q) q[key] = M.lerp(p[key], q[key], b); }
    }
    return q;
  }
  let CAM = null;
  function factsTargets(cue) {
    setCam(camAt(cue.t0 + 1.5));
    const n = cue.items.length;
    return STACKS.map((s, i) => ({ i, p: proj(s.X, countAt(s, cue.t0) * PT, s.Z) })).filter((o) => o.p[0] > 980 && o.p[0] < W - MG - 60 && o.p[1] > 260 && o.p[1] < H - 260 && o.p[2] > -60)
      .sort((a, b) => a.p[0] - b.p[0]).slice(0, n).sort((a, b) => a.p[1] - b.p[1]).map((o) => o.i);
  }
  function setCam(q) {
    const cT = Math.cos(q.th), sT = Math.sin(q.th);
    CAM = { q, cT, sT, sP: Math.sin(q.ph), cP: Math.cos(q.ph), s: q.s, ax: q.ax, ay: q.ay, txr: q.tx * cT + q.tz * sT, tzr: -q.tx * sT + q.tz * cT, ty: q.ty };
  }
  function proj(X, Y, Z) {
    const C = CAM, xr = X * C.cT + Z * C.sT, zr = -X * C.sT + Z * C.cT;
    return [C.ax + C.s * (xr - C.txr), C.ay + C.s * ((zr - C.tzr) * C.sP - (Y - C.ty) * C.cP), zr * C.cP + Y * C.sP];
  }

  for (const c of MAIN) if (c.type === 'facts') {
    c._sids = factsTargets(c);
    c.items.forEach((it, i) => { const st = STACKS[c._sids[i]]; if (st) for (let j = 0; j < 5; j++) st.lands.push(it.t - 0.06 + j * 0.07); });
  }
  // ---------------- cached textures ----------------
  const TEX = 1040;
  const WOOD = mk(TEX, TEX, (x, w, h) => {
    const c = w / 2, r = M.rng(77);
    x.save(); x.beginPath(); x.arc(c, c, c, 0, TAU); x.clip();
    x.fillStyle = '#86603F'; x.fillRect(0, 0, w, h);
    // straight veneer grain with slow cathedral waves
    for (let i = 0; i < 420; i++) {
      const y0 = i * (h / 420) + (r() - 0.5) * 3, amp = 3 + r() * 9, f = 0.002 + r() * 0.004, ph = r() * 9;
      const dark = r() < 0.55;
      x.strokeStyle = dark ? `rgba(28,15,8,${0.10 + r() * 0.22})` : `rgba(150,100,65,${0.05 + r() * 0.12})`;
      x.lineWidth = 0.6 + r() * 2.2; x.beginPath();
      for (let X = 0; X <= w; X += 16) { const yy = y0 + Math.sin(X * f + ph) * amp + Math.sin(X * 0.011 + i) * 1.2; X ? x.lineTo(X, yy) : x.moveTo(X, yy); }
      x.stroke();
    }
    // pores
    for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(20,10,5,${0.15 + r() * 0.25})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1); }
    // satin finish falloff toward the rim
    const rg = x.createRadialGradient(c, c, c * 0.2, c, c, c);
    rg.addColorStop(0, 'rgba(255,220,180,0.06)'); rg.addColorStop(0.85, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.35)');
    x.fillStyle = rg; x.fillRect(0, 0, w, h);
    const k = c / R;
    const groove = (rad, lw) => { x.lineWidth = lw; x.strokeStyle = 'rgba(15,8,4,0.75)'; x.beginPath(); x.arc(c, c, rad * k, 0, TAU); x.stroke(); x.strokeStyle = 'rgba(214,180,130,0.25)'; x.lineWidth = 1; x.beginPath(); x.arc(c, c + 1.5, rad * k, 0, TAU); x.stroke(); };
    groove(R * 0.965, 2.5); groove(R * 0.86, 1.6); groove(150, 1.6); groove(100, 1.2);
    // brass-inlaid tick ring: 60 minor, 12 major
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * TAU - Math.PI / 2, maj = i % 5 === 0, r0 = R * (maj ? 0.875 : 0.9), r1 = R * 0.945;
      x.strokeStyle = maj ? 'rgba(214,182,124,0.95)' : 'rgba(200,165,110,0.55)'; x.lineWidth = maj ? 5 : 2;
      x.beginPath(); x.moveTo(c + Math.cos(a) * r0 * k, c + Math.sin(a) * r0 * k); x.lineTo(c + Math.cos(a) * r1 * k, c + Math.sin(a) * r1 * k); x.stroke();
    }
    // the two series' paths cut into the surface (spirals through the stack positions)
    for (let s = 0; s < 2; s++) {
      x.strokeStyle = 'rgba(15,8,4,0.55)'; x.lineWidth = 2; x.beginPath();
      for (let i = 0; i <= 110; i++) { const u = i / 110 * NS, a = u / NS * TAU - Math.PI / 2, rr = (200 + u * 9 + s * 96) * k; i ? x.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr) : x.moveTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr); }
      x.stroke();
    }
    x.restore();
  });
  // seamless sweep per section: tone, key-light position and warmth, vignette (cached at half res)
  const SWP = {
    title:  { top: [228, 221, 209], bot: [196, 186, 172], key: [1500, 160, 900], kc: '255,238,212', ka: 0.30, vig: 0.16 },
    verse:  { top: [224, 216, 203], bot: [186, 175, 160], key: [1560, 120, 950], kc: '255,236,208', ka: 0.26, vig: 0.22 },
    pre:    { top: [232, 213, 192], bot: [190, 162, 136], key: [1780, 380, 900], kc: '255,214,170', ka: 0.34, vig: 0.28 },
    chorus: { top: [216, 194, 166], bot: [142, 118, 94], key: [1380, 210, 820], kc: '255,226,182', ka: 0.42, vig: 0.42 },
    call:   { top: [196, 196, 190], bot: [124, 124, 120], key: [1300, 60, 620], kc: '255,246,232', ka: 0.46, vig: 0.52 },
    bridge: { top: [202, 208, 212], bot: [150, 160, 170], key: [960, -120, 1300], kc: '232,242,255', ka: 0.24, vig: 0.24 },
    outro:  { top: [222, 192, 152], bot: [128, 92, 62], key: [1900, 640, 1000], kc: '255,200,140', ka: 0.40, vig: 0.44 },
    fact:   { top: [232, 228, 220], bot: [202, 196, 186], key: [1460, 120, 1000], kc: '255,246,232', ka: 0.22, vig: 0.12 },
    facts:  { top: [230, 226, 216], bot: [196, 190, 178], key: [1600, 160, 1000], kc: '255,244,226', ka: 0.22, vig: 0.14 },
    cta:    { top: [228, 218, 202], bot: [178, 160, 136], key: [1640, 260, 1000], kc: '255,224,184', ka: 0.34, vig: 0.30 },
  };
  const SWEEPS = {};
  for (const k in SWP) {
    const o = SWP[k];
    SWEEPS[k] = mk(W / 2, H / 2, (x, w, h) => {
      x.scale(0.5, 0.5);
      const sw = x.createLinearGradient(0, 0, 0, H);
      sw.addColorStop(0, rgb(o.top)); sw.addColorStop(0.58, rgb(mix(o.top, o.bot, 0.55))); sw.addColorStop(1, rgb(o.bot));
      x.fillStyle = sw; x.fillRect(0, 0, W, H);
      const kg = x.createRadialGradient(o.key[0], o.key[1], 20, o.key[0], o.key[1], o.key[2]);
      kg.addColorStop(0, `rgba(${o.kc},${o.ka})`); kg.addColorStop(1, `rgba(${o.kc},0)`);
      x.fillStyle = kg; x.fillRect(0, 0, W, H);
      M.vignette(x, W, H, o.vig, '34,24,16');
    });
  }
  const SHW = 320, SHH = 180, SHK = SHW / W;
  const SHC = mk(SHW, SHH, () => {}); const shx = SHC.getContext('2d');

  // ---------------- light by section ----------------
  // el: key elevation; az: key azimuth in camera space (0 = from the right); sh: shadow strength
  const LIGHT = {
    title: { el: 0.5, az: 0.45, sh: 0.62, pool: 0.22 }, verse: { el: 0.46, az: 0.45, sh: 0.66, pool: 0.18 },
    pre: { el: 0.38, az: 0.25, sh: 0.72, pool: 0.24 }, chorus: { el: 0.36, az: 0.62, sh: 0.82, pool: 0.32 },
    call: { el: 0.52, az: 0.15, sh: 0.86, pool: 0.3 }, bridge: { el: 0.78, az: 0.95, sh: 0.5, pool: 0.12 },
    outro: { el: 0.3, az: 0.1, sh: 0.84, pool: 0.3 }, fact: { el: 0.48, az: 0.5, sh: 0.62, pool: 0.22 },
    facts: { el: 0.48, az: 0.5, sh: 0.62, pool: 0.22 }, cta: { el: 0.4, az: 0.3, sh: 0.74, pool: 0.26 },
  };
  function lightAt(t, cue) {
    const ka = sectionOf(cue), a = LIGHT[ka] || LIGHT.verse;
    const i = cue ? MAIN.indexOf(cue) : -1, kp = i > 0 ? sectionOf(MAIN[i - 1]) : ka, prev = LIGHT[kp] || LIGHT.verse;
    const b = cue ? M.e(t, cue.t0 - 0.2, cue.t0 + 0.8, M.ease.inOutCubic) : 1;
    const o = { ka: SWEEPS[ka] ? ka : 'verse', kp: SWEEPS[kp] ? kp : 'verse', b };
    for (const k of ['el', 'az', 'sh', 'pool']) o[k] = M.lerp(prev[k], a[k], b); return o;
  }

  // ---------------- per-frame scene (computed in bg, read by cues) ----------------
  let F = null;
  const PR = 80, PH = 26; // brass puck
  function puckY(t, cue) {
    if (!cue || (cue.type !== 'fact' && cue.type !== 'cta')) return null;
    const t0 = cue.t0 + 0.12, tf = 0.42, lt = t - t0;
    let y;
    if (lt < 0) y = 1200; else if (lt < tf) y = 520 * (1 - (lt / tf) * (lt / tf));
    else { const u = lt - tf; y = 22 * Math.abs(Math.sin(u * 14)) * Math.exp(-u * 9) * (u < 0.45 ? 1 : 0); }
    if (cue.type === 'fact') y += 700 * M.ease.inExpo(M.map(t, cue.t1 - 0.24, cue.t1));
    return y;
  }
  function hull(pts) {
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function poly(g, P) { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); g.closePath(); }

  // camera-space light (toward the light): from front-right, elevation el
  function lightVec(el, az) { const c = Math.cos(el); return [Math.cos(az) * c, Math.sin(el), Math.sin(az) * c]; }

  function drawStack(g, st, t, Lv) {
    const C = CAM, nL = countAt(st, t);
    // in-flight plates
    const fly = []; for (const x of st.lands) if (x > t && x - t < 0.34) fly.push(x);
    fly.sort((a, b) => a - b);
    const total = nL + fly.length;
    const mat = st.ser === 'alu' ? P.alu : P.acr;
    const core = st.ser === 'alu' ? [74, 58, 44] : [36, 74, 76];
    // which faces are visible (by stack yaw; plates jitter by < 2 deg)
    const faces = [];
    for (let j = 0; j < 4; j++) {
      const na = st.yaw + j * Math.PI / 2 + Math.PI / 2, nx = Math.cos(na), nz = Math.sin(na);
      const nxr = nx * C.cT + nz * C.sT, nzr = -nx * C.sT + nz * C.cT;
      const vis = nzr * C.sP; if (vis <= 0.0) continue;
      const lam = Math.max(0, nxr * Lv[0] + nzr * Lv[2]);
      faces.push({ j, lam, rim: Math.max(0, -nxr) });
    }
    const top = [];
    // dark core behind the plates (shows in the hairline gaps)
    {
      const hh = Math.max(0, total) * PT;
      for (const f of faces) {
        const c0 = corner(st, f.j, 0, -2), c1 = corner(st, (f.j + 1) % 4, 0, -2);
        const a0 = proj(c0[0], 0, c0[1]), a1 = proj(c1[0], 0, c1[1]), b0 = proj(c0[0], hh - 1, c0[1]), b1 = proj(c1[0], hh - 1, c1[1]);
        g.fillStyle = rgb(core, 0.7 + 0.3 * f.lam); poly(g, [a0, a1, b1, b0]); g.fill();
      }
    }
    const hl = []; // highlight edges
    for (let i = 0; i < total; i++) {
      const J = JIT[STACKS.indexOf(st)][i % 90];
      let y0 = i * PT, dyaw = J[2], dx = J[0], dz = J[1], alpha = 1;
      if (i >= nL) { const land = fly[i - nL], p = M.ease.outQuint(M.map(t, land - 0.34, land)); y0 += (1 - p) * 70; dyaw += (1 - p) * 0.5; dx += (1 - p) * 10; alpha = M.clamp(p * 3); }
      const brass = (i + 1) % 10 === 0, m = brass ? P.brass : mat, v = J[3];
      const cs = []; for (let j = 0; j < 4; j++) { const a = st.yaw + dyaw + j * Math.PI / 2 + Math.PI / 4, rr = A * Math.SQRT2; cs.push([st.X + dx + Math.cos(a) * rr, st.Z + dz + Math.sin(a) * rr]); }
      const lo = cs.map((c) => proj(c[0], y0, c[1])), hi = cs.map((c) => proj(c[0], y0 + TH, c[1]));
      g.globalAlpha = alpha;
      for (const f of faces) {
        const j = f.j, j1 = (j + 1) % 4;
        const k = (0.5 + 0.62 * f.lam) * v, add = [f.rim * -6 + f.lam * 14, f.rim * 4 + f.lam * 5, f.rim * 16 - f.lam * 6];
        g.fillStyle = rgb(m, k, add, st.ser === 'acr' && !brass ? 0.9 : 1);
        poly(g, [hi[j], hi[j1], lo[j1], lo[j]]); g.fill();
        hl.push([hi[j], hi[j1], brass ? 2 : st.ser === 'acr' ? 1 : 0]);
      }
      if (i === total - 1 || (i >= nL)) top.push({ hi, m, v, brass, alpha });
      g.globalAlpha = 1;
    }
    // edge highlights (metal specular hairline / acrylic transmitted edge)
    g.lineWidth = Math.max(1, C.s * 0.9);
    for (const typ of [0, 1, 2]) {
      g.strokeStyle = typ === 0 ? 'rgba(252,240,222,0.72)' : typ === 1 ? 'rgba(206,240,234,0.8)' : 'rgba(255,234,186,0.9)';
      g.beginPath(); for (const e of hl) if (e[2] === typ) { g.moveTo(e[0][0], e[0][1]); g.lineTo(e[1][0], e[1][1]); } g.stroke();
    }
    let tp = null;
    for (const tq of top) {
      g.globalAlpha = tq.alpha;
      const gr = g.createLinearGradient(tq.hi[0][0], tq.hi[0][1], tq.hi[2][0], tq.hi[2][1]);
      gr.addColorStop(0, rgb(tq.m, 1.05 * tq.v, [8, 6, 2])); gr.addColorStop(1, rgb(tq.m, 0.9 * tq.v, [0, 2, 6]));
      g.fillStyle = gr; poly(g, tq.hi); g.fill(); g.globalAlpha = 1;
    }
    if (top.length) { const hq = top[0].hi; tp = [(hq[0][0] + hq[2][0]) / 2, (hq[0][1] + hq[2][1]) / 2]; }
    if (total === 0) { const p = proj(st.X, 0, st.Z); tp = [p[0], p[1]]; }
    // top of the landed stack, for readings
    const ln = proj(st.X, nL * PT - PT + TH, st.Z);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let j = 0; j < 4; j++) { const cc = corner(st, j, 0, 5); for (const yy of [0, total * PT + TH]) { const p = proj(cc[0], yy, cc[1]); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } }
    st.scr = { top: [ln[0], ln[1]], n: nL, bb: [x0, y0, x1, y1] };
  }
  function corner(st, j, y, inset) { const a = st.yaw + j * Math.PI / 2 + Math.PI / 4, rr = (A + inset) * Math.SQRT2; return [st.X + Math.cos(a) * rr, st.Z + Math.sin(a) * rr]; }

  function drawPuck(g, y) {
    const C = CAM, c0 = proj(0, y, 0), c1 = proj(0, y + PH, 0), rx = PR * C.s, ry = PR * C.s * C.sP;
    const gr = g.createLinearGradient(c0[0] - rx, 0, c0[0] + rx, 0);
    gr.addColorStop(0, '#6E5426'); gr.addColorStop(0.35, '#B08A4C'); gr.addColorStop(0.72, '#E6C98E'); gr.addColorStop(0.82, '#F6E3B4'); gr.addColorStop(1, '#9C7A3E');
    g.fillStyle = gr; g.beginPath(); g.ellipse(c0[0], c0[1], rx, ry, 0, 0, Math.PI); g.lineTo(c1[0] - rx, c1[1]); g.ellipse(c1[0], c1[1], rx, ry, 0, Math.PI, 0, true); g.closePath(); g.fill();
    const tg = g.createRadialGradient(c1[0] + rx * 0.3, c1[1] - ry * 0.3, 2, c1[0], c1[1], rx * 1.1);
    tg.addColorStop(0, '#F3DCA4'); tg.addColorStop(0.6, '#D2B07A'); tg.addColorStop(1, '#A8864A');
    g.fillStyle = tg; g.beginPath(); g.ellipse(c1[0], c1[1], rx, ry, 0, 0, TAU); g.fill();
    for (const k of [0.82, 0.55]) { g.strokeStyle = 'rgba(90,64,24,0.55)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(c1[0], c1[1], rx * k, ry * k, 0, 0, TAU); g.stroke(); }
    return [c1[0], c1[1]];
  }

  // ---------------- text boxes (screen space, measured once, shared by bg framing and cues) ----------------
  const BOX = new Map();
  const capOver = (a, b) => CAPS.some((cc) => cc.t0 < b && cc.t1 > a);
  function lyricBox(g, cue, li) {
    const ln = cue.lines[li]; if (BOX.has(ln)) return BOX.get(ln);
    const chorus = cue.section === 'chorus' || cue.section === 'outro', call = cue.section === 'call';
    const fo = { family: IN, weight: 300, tracking: -0.01 }, maxW = 860;
    const nx = cue.lines[li + 1], start = Math.max(cue.t0, ln.t0 - 0.3), end = nx ? nx.t0 : cue.t1;
    const padX = 40, padT = 70, padB = 36;
    // the plate must end above the safe margin, or above a caption that shares its time
    const yMax = (capOver(start, end) ? H - MG - 18 - 84 + 14 - 28 : H - MG) - 150 - padT - padB;
    let size = chorus ? 150 : call ? 160 : 132, lay, mw = maxW;
    const fits = (L, w) => L.height - size * 0.06 <= yMax && Math.max(...L.map((x) => x.x + x.width)) <= w + 1;
    for (;;) { lay = M.layoutWords(g, ln.words, { ...fo, size, maxW, lineH: 1.06 }); if (lay.rows <= 3 || size <= 110) break; size -= 6; }
    // long lines (any video): widen the reading, then step the size down, never below a readable 72 px
    if (!fits(lay, maxW)) {
      search: for (size = Math.min(size, 110); size >= 72; size -= 4) for (mw of [maxW, 1000, 1100]) { lay = M.layoutWords(g, ln.words, { ...fo, size, maxW: mw, lineH: 1.06 }); if (fits(lay, mw)) break search; }
      if (size < 72) { size = 72; mw = 1100; lay = M.layoutWords(g, ln.words, { ...fo, size, maxW: mw, lineH: 1.06 }); }
    }
    const wMax = Math.max(...lay.map((w) => w.x + w.width));
    const ph = padT + lay.height + padB - size * 0.06;
    const low = false;
    const x = 130, px = x - padX, pw = Math.max(wMax + padX * 2, 300), py = low ? H - 120 - ph : 150;
    const b = { fo, size, lay, x, px, py, pw, ph, padT, start, right: px + pw };
    BOX.set(ln, b); return b;
  }
  function titleBox(g, cue) {
    if (BOX.has(cue)) return BOX.get(cue);
    const x = 128, maxW = 800; let size = 200, rows;
    for (; size > 110; size -= 6) {
      rows = M.wrap(g, cue.text, maxW, { size, family: SER, weight: 400 });
      if (rows.length <= 2 && rows.every((r) => M.measure(g, r, { size, family: SER, weight: 400 }) <= maxW)) break;
    }
    rows = M.wrap(g, cue.text, maxW, { size, family: SER, weight: 400 });
    const subS = 40, sub = cue.sub ? M.wrap(g, cue.sub, maxW - 40, { size: subS, family: IN, weight: 300 }) : [];
    const blockH = rows.length * size + 30 + sub.length * subS * 1.3 + 80;
    const y0 = Math.round(540 - blockH / 2 + size * 0.8);
    const tw = Math.max(...rows.map((r) => M.measure(g, r, { size, family: SER, weight: 400 })), ...sub.map((r) => M.measure(g, r, { size: subS, family: IN, weight: 300 })), 480);
    const b = { x, size, rows, sub, subS, y0, tw, right: x + tw + 40 }; BOX.set(cue, b); return b;
  }
  function factBox(g, cue) {
    if (BOX.has(cue)) return BOX.get(cue);
    const x = 130, maxW = 860;
    const bs = M.clamp(M.fit(g, cue.big, maxW, { family: IN, weight: 200, tracking: -0.02 }, 120, 200), 120, 200);
    const lab = cue.label ? M.wrap(g, cue.label, maxW - 60, { size: 42, family: IN, weight: 500 }) : [];
    const note = cue.note ? M.wrap(g, cue.note, maxW - 20, { size: 30, family: MO, weight: 500 }) : [];
    const bw = M.measure(g, cue.big, { size: bs, family: IN, weight: 200, tracking: -0.02 });
    const pw = Math.max(bw, ...lab.map((r) => M.measure(g, r, { size: 42, family: IN, weight: 500 })), ...note.map((r) => M.measure(g, r, { size: 30, family: MO, weight: 500 })), 560) + 80;
    const ph = 92 + bs * 0.92 + 30 + lab.length * 54 + note.length * 42 + 36;
    const b = { x, bs, lab, note, bw, pw, ph, px: x - 40, py: Math.round(520 - ph / 2), right: x - 40 + pw }; BOX.set(cue, b); return b;
  }
  function factsBox(g, cue) {
    if (BOX.has(cue)) return BOX.get(cue);
    const y0 = 180, yB = (capOver(cue.t0, cue.t1) ? H - MG - 18 - 84 + 14 - 24 : H - MG) - y0;
    const k = Math.min(1, (yB + 14) / (150 * Math.max(1, cue.items.length))), vs = Math.round(84 * k), ls = Math.max(24, Math.round(32 * k));
    const rows = cue.items.map((it) => Math.max(M.measure(g, it.big, { size: vs, family: IN, weight: 300 }), it.label ? M.measure(g, it.label, { size: ls, family: IN, weight: 500 }) : 0) + 110);
    const b = { rows, k, vs, ls, rowH: 150 * k, y0, right: 90 + Math.max(560, ...rows) }; BOX.set(cue, b); return b;
  }
  // an end card without text closes on the video's own title (timeline title, else its longest title cue)
  const TITLE_TEXT = (() => { if (TL.title) return String(TL.title); const ts = MAIN.filter((c) => c.type === 'title' && c.text).sort((a, b) => b.text.length - a.text.length); return ts[0] ? ts[0].text : ''; })();
  const ctaText = (cue) => String(cue.text || '').trim() || TITLE_TEXT;
  function ctaBox(g, cue) {
    if (BOX.has(cue)) return BOX.get(cue);
    const x = 130, maxW = 820, rows = ctaText(cue).split('|').map((r) => r.trim()).filter(Boolean);
    let size = Math.min(140, ...rows.map((r) => M.fit(g, r, maxW, { family: SER, weight: 400 }, 90, 140)));
    // a long end-card line wraps instead of shrinking below 90 px
    for (let i = rows.length - 1; i >= 0; i--) if (M.measure(g, rows[i], { size, family: SER, weight: 400 }) > maxW) rows.splice(i, 1, ...M.wrap(g, rows[i], maxW, { size, family: SER, weight: 400 }));
    const subs = cue.sub ? M.wrap(g, cue.sub, maxW, { size: 32, family: IN, weight: 400 }) : [];
    const tw = Math.max(...rows.map((r) => M.measure(g, r, { size, family: SER, weight: 400 })), ...subs.map((r) => M.measure(g, r, { size: 32, family: IN, weight: 400 })), cue.kicker ? M.measure(g, cue.kicker.toUpperCase(), { size: 28, family: MO, weight: 500, tracking: 0.06 }) : 0);
    const dw = cue.date ? M.measure(g, cue.date, { size: 54, family: IN, weight: 500 }) : 0;
    const b = { x, rows, size, subs, tw, dw, pw: tw + 80, px: x - 40, right: x - 40 + Math.max(tw + 80, dw + 80) }; BOX.set(cue, b); return b;
  }
  // one framing unit per lyric line and per non-lyric cue
  const UNITS = [];
  for (const c of MAIN) {
    if (c.type === 'lyric') c.lines.forEach((ln, i) => UNITS.push({ start: Math.max(c.t0, ln.t0 - 0.3), cue: c, li: i, wide: c.section === 'bridge' ? 1 : 0 }));
    else UNITS.push({ start: c.t0, cue: c, wide: 1 });
  }
  UNITS.sort((a, b) => a.start - b.start);
  function unitRight(g, u) {
    if (u.R != null) return u.R;
    const c = u.cue;
    const r = c.type === 'lyric' ? lyricBox(g, c, u.li).right : c.type === 'title' ? titleBox(g, c).right : c.type === 'fact' ? factBox(g, c).right
      : c.type === 'facts' ? factsBox(g, c).right : ctaBox(g, c).right;
    u.R = r + 80; return u.R;
  }
  // where the set may live this frame: right of the reading, inside the safe margin, above an active caption
  function region(g, t) {
    let k = 0; for (let i = 0; i < UNITS.length; i++) if (UNITS[i].start <= t) k = i;
    const u = UNITS[k], Rk = unitRight(g, u);
    let x0 = Rk;
    if (k > 0) { const Rp = unitRight(g, UNITS[k - 1]); if (Rk < Rp) x0 = M.lerp(Rp, Rk, M.e(t, u.start - 0.02, u.start + 0.5, M.ease.inOutCubic)); }
    // a bound that tightens moves before the next reading appears; one that loosens waits until the old one is gone
    let wide = u.wide;
    if (k > 0 && UNITS[k - 1].wide > u.wide) wide = M.lerp(UNITS[k - 1].wide, u.wide, M.e(t, u.start - 0.02, u.start + 0.6, M.ease.inOutCubic));
    const n = UNITS[k + 1];
    if (n) {
      const Rn = unitRight(g, n);
      if (Rn > Rk) x0 = Math.max(x0, M.lerp(Rk, Rn, M.e(t, n.start - 0.7, n.start - 0.05, M.ease.inOutCubic)));
      if (n.wide > u.wide) wide = Math.max(wide, M.lerp(u.wide, n.wide, M.e(t, n.start - 0.7, n.start - 0.05, M.ease.inOutCubic)));
    }
    let ck = 0; for (const cc of CAPS) ck = Math.max(ck, M.e(t, cc.t0 - 0.7, cc.t0 - 0.1, M.ease.inOutCubic) * (1 - M.e(t, cc.t1 + 0.2, cc.t1 + 0.8, M.ease.inOutCubic)));
    return { x0, x1: W - MG - 26, y0: 150, y1: M.lerp(H - MG - 14, H - 250, ck), wide };
  }
  // fractional stack height (in-flight plates count by their landing progress) so the framing never jumps
  function hF(st, t) { let n = st.n0; for (const x of st.lands) { if (x <= t) n++; else if (x - t < 0.34) n += M.ease.outQuint(M.map(t, x - 0.34, x)); } return n; }
  function unitSpan(g, u) {
    if (u.S) return u.S;
    if (u.cue.type !== 'lyric') u.S = [0, H];
    else { const B = lyricBox(g, u.cue, u.li); u.S = B.py > H / 2 ? [0, H] : [0, B.py + B.ph]; }
    return u.S;
  }
  function band(g, t) {
    let k = 0; for (let i = 0; i < UNITS.length; i++) if (UNITS[i].start <= t) k = i;
    let [y0, y1] = unitSpan(g, UNITS[k]);
    const inc = (u) => { const S = unitSpan(g, u); y0 = Math.min(y0, S[0]); y1 = Math.max(y1, S[1]); };
    if (UNITS[k + 1] && t > UNITS[k + 1].start - 0.75) inc(UNITS[k + 1]);
    if (k > 0 && t < UNITS[k].start + 0.65) inc(UNITS[k - 1]);
    return [y0 - 56, y1 + 56];
  }
  // fit the set into the frame: every object inside the safe area; anything level with the reading stays right of it
  function fitRaw(q, g, t, fixed) {
    setCam(q);
    const C = CAM, Rg = region(g, t), [B0, B1] = band(g, t), XL = MG + 14;
    const U = [];
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    const add = (p) => { const ux = (p[0] - C.ax) / C.s, uy = (p[1] - C.ay) / C.s; U.push(ux, uy); if (ux < a0) a0 = ux; if (ux > a1) a1 = ux; if (uy < b0) b0 = uy; if (uy > b1) b1 = uy; };
    for (const st of STACKS) {
      const h = hF(st, t) * PT + TH + 4;
      for (let j = 0; j < 4; j++) { const cc = corner(st, j, 0, 7); add(proj(cc[0], 0, cc[1])); add(proj(cc[0], h, cc[1])); }
    }
    const w = Rg.wide;
    if (w > 0.001) {
      const sa0 = a0, sa1 = a1, sb0 = b0, sb1 = b1;
      for (let i = 0; i < 20; i++) for (const yy of [0, -T]) {
        const an = i / 20 * TAU, p = proj(Math.cos(an) * R, yy, Math.sin(an) * R), ux = (p[0] - C.ax) / C.s, uy = (p[1] - C.ay) / C.s;
        const cx = M.clamp(ux, sa0, sa1), cy = M.clamp(uy, sb0, sb1), vx = M.lerp(cx, ux, w), vy = M.lerp(cy, uy, w);
        U.push(vx, vy); a0 = Math.min(a0, vx); a1 = Math.max(a1, vx); b0 = Math.min(b0, vy); b1 = Math.max(b1, vy);
      }
    }
    // the dial slab (ground) may run off the bottom or right, but never under a reading or off the left
    const D = [];
    for (let i = 0; i < 24; i++) for (const yy of [0, -T]) { const an = i / 24 * TAU, p = proj(Math.cos(an) * R, yy, Math.sin(an) * R); D.push((p[0] - C.ax) / C.s, (p[1] - C.ay) / C.s); }
    let dmx = -1e9; for (let i = 0; i < D.length; i += 2) dmx = Math.max(dmx, D[i]);
    a1 = Math.max(a1, dmx - (Rg.x1 - (W - 48)) / Math.max(q.s, 0.3)); // the slab may reach past the safe line but stays in frame
    const solve = (s) => {
      const lo = Rg.y0 - s * b0, hi = Rg.y1 - s * b1; if (lo > hi + 0.5) return null;
      const ay0 = M.clamp(q.ay, lo, Math.max(lo, hi)), xhi = Rg.x1 - s * a1;
      // try the preferred height first, then lower the set below the reading, then raise it above
      for (const ay of [ay0, Math.max(lo, hi), M.lerp(ay0, Math.max(lo, hi), 0.5), lo]) {
        let xlo = -1e9;
        for (let i = 0; i < U.length; i += 2) {
          const y = ay + s * U[i + 1], inb = Math.min(M.map(y, B0 - 50, B0), 1 - M.map(y, B1, B1 + 50));
          const lim = XL + (Rg.x0 - XL) * M.ease.inOutSine(M.clamp(inb));
          xlo = Math.max(xlo, lim - s * U[i]);
        }
        for (let i = 0; i < D.length; i += 2) {
          const y = ay + s * D[i + 1], inb = Math.min(M.map(y, B0 - 50, B0), 1 - M.map(y, B1, B1 + 50));
          xlo = Math.max(xlo, XL - 40 + (Rg.x0 - 30 - XL + 40) * M.ease.inOutSine(M.clamp(inb)) - s * D[i]);
        }
        if (xlo <= xhi + 0.5) return { s, ay, ax: M.clamp(q.ax, xlo, Math.max(xlo, xhi)) };
      }
      return null;
    };
    if (fixed) {
      // final pass: keep the smoothed scale and position, only clamp what the constraints demand
      let sF = fixed.s, out = null;
      for (let it = 0; it < 12 && !out; it++, sF *= 0.97) {
        const lo = Rg.y0 - sF * b0, hi = Rg.y1 - sF * b1; if (lo > hi + 0.5) continue;
        const ay = M.clamp(fixed.ay, lo, Math.max(lo, hi));
        let xlo = -1e9; const xhi = Rg.x1 - sF * a1;
        for (let i = 0; i < U.length; i += 2) { const y = ay + sF * U[i + 1], inb = Math.min(M.map(y, B0 - 50, B0), 1 - M.map(y, B1, B1 + 50)); xlo = Math.max(xlo, XL + (Rg.x0 - XL) * M.ease.inOutSine(M.clamp(inb)) - sF * U[i]); }
        for (let i = 0; i < D.length; i += 2) { const y = ay + sF * D[i + 1], inb = Math.min(M.map(y, B0 - 50, B0), 1 - M.map(y, B1, B1 + 50)); xlo = Math.max(xlo, XL - 40 + (Rg.x0 - 30 - XL + 40) * M.ease.inOutSine(M.clamp(inb)) - sF * D[i]); }
        if (xlo <= xhi + 0.5) out = { s: sF, ay, ax: M.clamp(fixed.ax, xlo, Math.max(xlo, xhi)) };
      }
      if (out) return Object.assign({}, q, out, { ucx: (a0 + a1) / 2, ucy: (b0 + b1) / 2 });
    }
    let r = solve(q.s);
    if (!r) {
      let lo = 0.15, hi = q.s, best = solve(lo) || { s: lo, ay: q.ay, ax: q.ax };
      for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2, x = solve(m); if (x) { best = x; lo = m; } else hi = m; }
      r = best;
    }
    return Object.assign({}, q, { s: r.s, ax: r.ax, ay: r.ay, ucx: (a0 + a1) / 2, ucy: (b0 + b1) / 2 });
  }

  // the framing is smoothed over a short window (corrections relative to the rig's pose), then made strict
  const FW = [-0.24, -0.12, 0, 0.12, 0.24, 0.36, 0.48];
  function fit(q, g, t) {
    let ks = 0, dx = 0, dy = 0;
    for (const o of FW) { const ts = Math.max(0, t + o), qs = camAt(ts), r = fitRaw(qs, g, ts); ks += Math.log(r.s / qs.s); dx += r.ax - qs.ax; dy += r.ay - qs.ay; }
    const n = FW.length;
    return fitRaw(q, g, t, { s: q.s * Math.exp(ks / n), ax: q.ax + dx / n, ay: q.ay + dy / n });
  }

  function scene(g, c) {
    const t = c.t, cue = c.cue;
    let q = fit(camAt(t), g, t);
    // chorus: the camera steps in on every downbeat (spring, one notch per bar), about the set's centre
    if (cue && cue.type === 'lyric' && cue.section === 'chorus') {
      const i = M.lastOf(M.A.downbeats, t), d0 = i >= 0 ? M.A.downbeats[i] : 0;
      const p = 0.03 * (1 - M.sp(t - d0, 'heavy')) * (i >= 0 ? 1 : 0), cx = q.ax + q.s * q.ucx, cy = q.ay + q.s * q.ucy;
      q = Object.assign({}, q, { s: q.s * (1 + p), ax: cx - (cx - q.ax) * (1 + p), ay: cy - (cy - q.ay) * (1 + p) });
    }
    setCam(q);
    const Lt = lightAt(t, cue), Lv = lightVec(Lt.el, Lt.az);
    // sweep
    g.imageSmoothingEnabled = true;
    g.drawImage(SWEEPS[Lt.kp], 0, 0, W, H);
    if (Lt.b > 0 && Lt.kp !== Lt.ka) { g.globalAlpha = Lt.b; g.drawImage(SWEEPS[Lt.ka], 0, 0, W, H); g.globalAlpha = 1; }
    const cen = proj(0, 0, 0);
    const pool = g.createRadialGradient(cen[0] + 160, cen[1] - 120, 40, cen[0] + 160, cen[1] - 120, 1100);
    pool.addColorStop(0, `rgba(255,236,206,${Lt.pool})`); pool.addColorStop(1, 'rgba(255,236,206,0)');
    g.fillStyle = pool; g.fillRect(0, 0, W, H);
    // shadow direction on the ground (camera space: back-left), length per unit height
    const sl = Math.cos(Lt.el) / Math.sin(Lt.el) * 1.25;
    const dxr = -Math.cos(Lt.az), dzr = -Math.sin(Lt.az);
    const dX = dxr * CAM.cT - dzr * CAM.sT, dZ = dxr * CAM.sT + dzr * CAM.cT;
    // slab cast shadow on the sweep (soft ellipse, back-left)
    {
      const sp = proj(dX * 70, -T, dZ * 70), rx = R * CAM.s * 1.06, ry = R * CAM.s * CAM.sP * 1.06 + 20;
      g.save(); g.translate(sp[0], sp[1] + 14); g.scale(1, ry / rx);
      const rg = g.createRadialGradient(0, 0, rx * 0.7, 0, 0, rx * 1.12);
      rg.addColorStop(0, 'rgba(40,30,22,0.32)'); rg.addColorStop(1, 'rgba(40,30,22,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rx * 1.12, 0, TAU); g.fill(); g.restore();
    }
    // slab edge
    const rx = R * CAM.s, ry = R * CAM.s * CAM.sP, bot = proj(0, -T, 0);
    {
      const eg = g.createLinearGradient(cen[0] - rx, 0, cen[0] + rx, 0);
      eg.addColorStop(0, '#24160D'); eg.addColorStop(0.55, '#3E2818'); eg.addColorStop(0.85, '#6A4630'); eg.addColorStop(1, '#3A2416');
      g.fillStyle = eg; g.beginPath(); g.ellipse(bot[0], bot[1], rx, ry, 0, 0, Math.PI); g.lineTo(cen[0] - rx, cen[1]); g.ellipse(cen[0], cen[1], rx, ry, 0, Math.PI, 0, true); g.closePath(); g.fill();
    }
    // slab top: walnut veneer, rotated with the camera azimuth
    g.save(); g.translate(cen[0], cen[1]); g.scale(CAM.s, CAM.s * CAM.sP); g.rotate(-CAM.q.th);
    g.drawImage(WOOD, -R, -R, 2 * R, 2 * R); g.restore();
    // satin sheen on the slab (moves with the camera, reflection of the key)
    {
      g.save(); g.beginPath(); g.ellipse(cen[0], cen[1], rx, ry, 0, 0, TAU); g.clip();
      const hx = cen[0] + rx * 0.35, hy = cen[1] + ry * 0.25;
      g.translate(hx, hy); g.scale(1, Math.max(0.2, CAM.sP));
      const rg = g.createRadialGradient(0, 0, 10, 0, 0, rx * 0.8);
      rg.addColorStop(0, 'rgba(255,226,190,0.16)'); rg.addColorStop(1, 'rgba(255,226,190,0)');
      g.fillStyle = rg; g.fillRect(-rx * 2, -rx * 2, rx * 4, rx * 4); g.restore();
      g.strokeStyle = 'rgba(255,225,185,0.25)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(cen[0], cen[1], rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    }
    // cast shadows of the stacks (and puck) on the slab, rendered small and blurred
    const py = puckY(t, cue);
    shx.setTransform(1, 0, 0, 1, 0, 0); shx.clearRect(0, 0, SHW, SHH); shx.setTransform(SHK, 0, 0, SHK, 0, 0);
    const shadowOf = (foot, h) => {
      const L = h * sl;
      for (const [f, a] of [[0.1, 0.7], [0.35, 0.42], [0.7, 0.28], [1.1, 0.18]]) {
        const pts = []; for (const p of foot) { const q0 = proj(p[0], 0, p[1]); pts.push([q0[0], q0[1]]); const q1 = proj(p[0] + dX * L * f, 0, p[1] + dZ * L * f); pts.push([q1[0], q1[1]]); }
        shx.fillStyle = `rgba(16,8,4,${a})`; poly(shx, hull(pts)); shx.fill();
      }
    };
    for (const st of STACKS) {
      const n = countAt(st, t); if (n <= 0) continue;
      const foot = []; for (let j = 0; j < 4; j++) foot.push(corner(st, j, 0, 3));
      shadowOf(foot, n * PT);
    }
    if (py != null && py < 600) { const foot = []; for (let j = 0; j < 14; j++) foot.push([Math.cos(j / 14 * TAU) * PR, Math.sin(j / 14 * TAU) * PR]); shadowOf(foot, PH + py * 0.3); }
    g.save(); g.beginPath(); g.ellipse(cen[0], cen[1], rx, ry, 0, 0, TAU); g.clip();
    g.globalAlpha = Lt.sh; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low';
    {
      const bx0 = M.clamp(Math.floor((cen[0] - rx) * SHK) - 1, 0, SHW), bx1 = M.clamp(Math.ceil((cen[0] + rx) * SHK) + 1, 0, SHW);
      const by0 = M.clamp(Math.floor((cen[1] - ry - 400) * SHK) - 1, 0, SHH), by1 = M.clamp(Math.ceil((cen[1] + ry) * SHK) + 1, 0, SHH);
      if (bx1 > bx0 && by1 > by0) g.drawImage(SHC, bx0, by0, bx1 - bx0, by1 - by0, bx0 / SHK, by0 / SHK, (bx1 - bx0) / SHK, (by1 - by0) / SHK);
    } g.restore(); g.globalAlpha = 1;
    // stacks, back to front
    const items = STACKS.map((st) => ({ st, d: proj(st.X, 0, st.Z)[2] }));
    if (py != null) items.push({ puck: true, d: 0 });
    items.sort((a, b) => a.d - b.d);
    let puckTop = null;
    for (const it of items) { if (it.puck) puckTop = drawPuck(g, py); else drawStack(g, it.st, t, Lv); }
    F = { t, puckTop, cen, rim: [cen[0] - rx, cen[1]] };
  }

  // ---------------- type kit ----------------
  function plate(g, x, y, w, h, a) { if (a <= 0.01) return; g.fillStyle = `rgba(${P.paper},${0.95 * a})`; M.rr(g, x, y, w, h, 4); g.fill(); }
  function dot(g, x, y, a) { g.globalAlpha = a; g.fillStyle = `rgba(${P.paper},0.95)`; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); g.fillStyle = P.ink; g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fill(); g.globalAlpha = 1; }
  // a leader drawn along a polyline (orthogonal elbows), revealed by k, with the pin dot on the object
  function leaderPath(g, pts, k, a) {
    if (k <= 0.01 || a <= 0.01 || pts.length < 2) return;
    let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    let left = L * k;
    g.globalAlpha = a * 0.9; g.strokeStyle = P.ink; g.lineWidth = 1.6; g.lineJoin = 'miter';
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length && left > 0; i++) {
      const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), u = Math.min(1, left / Math.max(d, 1e-6));
      g.lineTo(M.lerp(pts[i - 1][0], pts[i][0], u), M.lerp(pts[i - 1][1], pts[i][1], u)); left -= d;
    }
    g.stroke(); g.globalAlpha = 1;
    const e = pts[pts.length - 1]; if (k > 0.97) dot(g, e[0], e[1], a * M.map(k, 0.97, 1));
  }
  // leader from a plate's swatch to the top of a stack, routed above every stack it passes
  function stackClear(st) {
    const tp = st.scr.top;
    for (const o of STACKS) if (o !== st && o.scr && o.scr.bb[0] < tp[0] + 6 && o.scr.bb[2] > tp[0] - 6 && o.scr.bb[1] < tp[1] + 4) return false;
    return tp[1] > 140;
  }
  function routeToStack(sx, sy, st, exMin = 0) {
    let tgt = st;
    if (!st || !st.scr || !stackClear(st)) {
      const ref = st && st.scr ? st.scr.top : [1400, 500]; let best = null, bd = 1e9;
      for (const o of STACKS) if (o.scr && o.scr.top[0] > sx + 60 && stackClear(o)) { const d = Math.hypot(o.scr.top[0] - ref[0], o.scr.top[1] - ref[1]); if (d < bd) { bd = d; best = o; } }
      if (!best) return null; tgt = best;
    }
    const tp = tgt.scr.top, ex = Math.max(sx + 26, exMin);
    let minTop = 1e9; for (const o of STACKS) if (o.scr && o.scr.bb[2] > ex && o.scr.bb[0] < tp[0] + 6) minTop = Math.min(minTop, o.scr.bb[1]);
    const lane = Math.max(112, Math.min(sy, minTop - 28));
    const pts = [[sx, sy]];
    if (lane < sy - 1) pts.push([ex, sy], [ex, lane]);
    pts.push([tp[0], lane], [tp[0], tp[1]]);
    return pts;
  }
  // leader from a plate to the dial's rim (the near tick), for readings about the whole installation
  function routeToRim(sx, sy) { const r = F.rim; return [[sx, sy], [r[0] + 4, sy], [r[0] + 4, r[1]]]; }
  function swatch(g, x, y, ser, a) {
    const m = ser === 'acr' ? P.acr : ser === 'brass' ? P.brass : P.alu;
    g.globalAlpha = a; const gr = g.createLinearGradient(x, y, x + 22, y + 22); gr.addColorStop(0, rgb(m, 1.08)); gr.addColorStop(1, rgb(m, 0.78));
    g.fillStyle = gr; g.fillRect(x, y, 22, 22); g.strokeStyle = P.ink; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, 21, 21); g.globalAlpha = 1;
  }
  const KICK = { size: 30, family: MO, weight: 500, color: P.ink2, tracking: 0.06 };

  // ---------------- style ----------------
  window.STYLE = {
    name: 'dataphysical',
    fonts: [`300 120px "${IN}"`, `200 120px "${IN}"`, `400 40px "${IN}"`, `500 40px "${IN}"`, `500 30px "${MO}"`, `400 30px "${MO}"`, `400 140px "${SER}"`, `italic 400 60px "${SER}"`],
    bg(g, c) { scene(g, c); },
    cues: {
      title(g, cue, c) {
        const t = c.t, first = cue.t0 < 0.01 || c.hold, B = titleBox(g, cue);
        const aIn = first ? 1 : M.e(t, cue.t0, cue.t0 + 0.4, M.ease.outQuint), aOut = 1 - M.e(t, cue.t1 - 0.22, cue.t1, M.ease.inOutCubic);
        const a = aIn * aOut, x = B.x, size = B.size, lh = size, subS = B.subS;
        let y = B.y0;
        B.rows.forEach((r, i) => { const ai = first ? 1 : M.e(t, cue.t0 + i * 0.12, cue.t0 + i * 0.12 + 0.4, M.ease.outQuint); g.globalAlpha = a * ai; M.text(g, r, x, y + i * lh + (1 - ai) * 16, { size, family: SER, weight: 400, color: P.ink }); });
        y += (B.rows.length - 1) * lh + 30 + subS * 1.1;
        const as = first ? 1 : M.e(t, cue.t0 + 0.25, cue.t0 + 0.65, M.ease.outQuint);
        g.globalAlpha = a * as;
        B.sub.forEach((r, i) => M.text(g, r, x, y + i * subS * 1.3 + (1 - as) * 16, { size: subS, family: IN, weight: 300, color: P.ink }));
        y += (B.sub.length - 1) * subS * 1.3 + 36;
        const rk = first ? 1 : M.e(t, cue.t0 + 0.3, cue.t0 + 0.9, M.ease.outExpo);
        g.globalAlpha = a; g.fillStyle = P.ink; g.fillRect(x, y, B.tw * rk, 2);
        g.globalAlpha = a * as;
        if (cue.kicker) M.text(g, cue.kicker.toUpperCase(), x, y + 48, { ...KICK, weight: 600, color: P.ink });
        g.globalAlpha = 1;
        // the rule runs on as a leader to the dial's near rim
        leaderPath(g, routeToRim(x + B.tw, y + 1), first ? 1 : M.e(t, cue.t0 + 0.6, cue.t0 + 1.1, M.ease.outQuint), a);
      },

      lyric(g, cue, c) {
        const t = c.t, chorus = cue.section === 'chorus' || cue.section === 'outro', call = cue.section === 'call';
        let li = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.3 <= t) li = i; });
        const ln = cue.lines[li], nx = cue.lines[li + 1], B = lyricBox(g, cue, li);
        const start = B.start;
        const aIn = c.hold ? 1 : M.e(t, start, start + 0.25, M.ease.outQuint);
        const aOut = nx ? 1 - M.e(t, nx.t0 - 0.45, nx.t0 - 0.3, M.ease.inOutCubic) : 1 - M.e(t, cue.t1 - 0.15, cue.t1, M.ease.inOutCubic);
        const a = aIn * aOut; if (a <= 0.01) return;
        const LI = LINES.find((x) => x.ln === ln), st = STACKS[LI.sid];
        const { size, lay, x, px, py, pw, ph, fo } = B;
        plate(g, px, py, pw, ph, a);
        const swx = px + pw - 46, swy = py + 22;
        swatch(g, swx, swy, st.ser, a);
        // the reading's leader: from its swatch to the top of its stack, routed over the set
        const pts = routeToStack(swx + 22, swy + 11, st);
        if (pts) { pts[0] = [swx + 22, swy + 11]; leaderPath(g, pts, c.hold ? 1 : M.e(t, start + 0.05, start + 0.5, M.ease.outQuint), a); }
        const base = py + B.padT + size * 0.78;
        for (const w of lay) {
          const wa = c.hold ? 0 : M.e(t, w.s - 0.07, w.s + 0.12, M.ease.outQuint);
          const hero = HERO.test(w.w);
          g.globalAlpha = a;
          // upcoming words stay legible (#6B6660 on paper, 5:1); the sung word turns to ink (or the accent)
          M.text(g, w.w, x + w.x, base + w.y - wa * 0, { ...fo, size, weight: wa > 0.5 ? 400 : 300, color: wa > 0.5 ? (hero ? P.acc : P.ink) : P.ghost });
          if (hero) {
            const rk = M.e(t, w.s, Math.max(w.s + 0.25, w.e), M.ease.outQuint);
            g.fillStyle = P.acc; g.fillRect(x + w.x, base + w.y + size * 0.14, w.width * rk, 4);
          }
        }
        g.globalAlpha = 1;
        // the unit close-up: bracket one plate and one ruler plate (graphic only)
        if (call && st.scr) {
          const k = c.hold ? 1 : M.e(t, start + 0.3, start + 0.8, M.ease.outQuint);
          const nb = Math.floor((st.scr.n) / 10) * 10 - 1;
          const br = (i, ser) => {
            if (i < 0 || i >= st.scr.n) return;
            const p0 = proj(st.X, i * PT, st.Z), p1 = proj(st.X, i * PT + TH, st.Z), xr = Math.min(st.scr.bb[2] + 18, W - MG - 80);
            g.globalAlpha = a * k; g.strokeStyle = P.ink; g.lineWidth = 1.6;
            g.beginPath(); g.moveTo(xr - 10, p0[1]); g.lineTo(xr, p0[1]); g.lineTo(xr, p1[1]); g.lineTo(xr - 10, p1[1]); g.moveTo(xr, (p0[1] + p1[1]) / 2); g.lineTo(xr + 30 * k, (p0[1] + p1[1]) / 2); g.stroke();
            swatch(g, xr + 36, (p0[1] + p1[1]) / 2 - 11, ser, a * k); g.globalAlpha = 1;
          };
          br(Math.max(0, st.scr.n - 3), st.ser); br(nb, 'brass');
        }
      },

      fact(g, cue, c) {
        const t = c.t, B = factBox(g, cue);
        const aIn = M.e(t, cue.t0 + 0.45, cue.t0 + 0.85, M.ease.outQuint), aOut = 1 - M.e(t, cue.t1 - 0.2, cue.t1, M.ease.inOutCubic), a = aIn * aOut;
        if (a <= 0.01) return;
        const { x, bs, lab, note, bw, pw, ph, px, py } = B, rise = (1 - aIn) * 16;
        plate(g, px, py, pw, ph, a);
        g.globalAlpha = a;
        const swx = px + pw - 46, swy = py + 24;
        swatch(g, swx, swy, 'brass', a);
        if (cue.kicker) M.text(g, cue.kicker.toUpperCase(), x, py + 54 + rise, KICK);
        M.text(g, cue.big, x - bs * 0.04, py + 92 + bs * 0.78 + rise, { size: bs, family: IN, weight: 200, tracking: -0.02, color: P.acc });
        const rk = M.e(t, cue.t0 + 0.7, cue.t0 + 1.3, M.ease.outExpo);
        g.fillStyle = P.acc; g.fillRect(x, py + 92 + bs * 0.92, bw * rk, 3);
        const la = M.e(t, cue.t0 + 0.65, cue.t0 + 1.05, M.ease.outQuint);
        g.globalAlpha = a * la;
        let y = py + 92 + bs * 0.92 + 30 + 40;
        lab.forEach((r, i) => M.text(g, r, x, y + i * 54 + (1 - la) * 16, { size: 42, family: IN, weight: 500, color: P.ink }));
        y += lab.length * 54 + 4;
        note.forEach((r, i) => M.text(g, r, x, y + i * 42 + (1 - la) * 16, { size: 30, family: MO, weight: 500, color: P.ink2 }));
        g.globalAlpha = 1;
        leaderPath(g, routeToRim(swx + 22, swy + 11), M.e(t, cue.t0 + 0.6, cue.t0 + 1.0, M.ease.outQuint), a);
      },

      facts(g, cue, c) {
        const t = c.t, B = factsBox(g, cue);
        const aOut = 1 - M.e(t, cue.t1 - 0.18, cue.t1, M.ease.inOutCubic);
        const x = 130, rowH = B.rowH, y0 = B.y0, k = B.k;
        const ka = M.e(t, cue.t0, cue.t0 + 0.3, M.ease.outQuint) * aOut;
        if (cue.kicker) { plate(g, x - 40, y0 - 76, 560, 66, ka); g.globalAlpha = ka; M.text(g, cue.kicker.toUpperCase(), x, y0 - 32, KICK); g.globalAlpha = 1; }
        let cur = 0; cue.items.forEach((it, i) => { if (it.t <= t) cur = i; });
        cue.items.forEach((it, i) => {
          const ai = M.e(t, it.t - 0.05, it.t + 0.3, M.ease.outQuint) * aOut; if (ai <= 0.01) return;
          const y = y0 + i * rowH, vs = B.vs, pw = B.rows[i], ph = rowH - 14;
          plate(g, x - 40, y, pw, ph, ai);
          g.globalAlpha = ai;
          const ser = i % 2 ? 'acr' : 'alu', swx = x - 40 + pw - 46;
          swatch(g, swx, y + 22 * k, ser, ai);
          const yb = it.label ? 80 * k : (ph + vs * 0.7) / 2;
          M.text(g, it.big, x, y + yb + (1 - ai) * 16, { size: vs, family: IN, weight: 300, color: i === cur ? P.acc : P.ink });
          if (it.label) M.text(g, it.label, x, y + 122 * k + (1 - ai) * 16, { size: B.ls, family: IN, weight: 500, color: P.ink2 });
          g.globalAlpha = 1;
          // one reading at a time is pinned: the current item's leader runs to the stack it just grew
          if (i === cur) {
            const st = STACKS[(cue._sids || [])[i]];
            const pts = st ? routeToStack(swx + 22, y + 22 * k + 11, st, i ? x - 40 + Math.max(...B.rows.slice(0, i)) + 22 : 0) : null;
            const lk = M.e(t, it.t, it.t + 0.35, M.ease.outQuint) * (cue.items[i + 1] ? 1 - M.e(t, cue.items[i + 1].t - 0.12, cue.items[i + 1].t, M.ease.inOutCubic) : 1);
            if (pts) leaderPath(g, pts, Math.min(lk, M.e(t, it.t, it.t + 0.35, M.ease.outQuint)), ai * (lk > 0 ? 1 : 0));
          }
        });
      },

      caption(g, cue, c) {
        const t = c.t, aIn = M.e(t, cue.t0, cue.t0 + 0.3, M.ease.outQuint), a = aIn * (1 - M.e(t, cue.t1 - 0.18, cue.t1, M.ease.inOutCubic));
        if (a <= 0.01) return;
        let size = 40; while (size > 28 && M.measure(g, cue.text, { size, family: IN, weight: 500 }) > W - 2 * MG - 200) size -= 2;
        const tw = M.measure(g, cue.text, { size, family: IN, weight: 500 }), x = MG + 8, y = H - MG - 18, ph = size + 44;
        g.fillStyle = `rgba(${P.paper},${0.95 * a})`; M.rr(g, MG, y - ph + 14, tw + 64, ph, 4); g.fill();
        g.globalAlpha = a; g.fillStyle = P.ink; g.fillRect(MG, y - ph + 14, (tw + 64) * M.e(t, cue.t0, cue.t0 + 0.5, M.ease.outExpo), 2);
        M.text(g, cue.text, x + 24, y - 4 + (1 - aIn) * 16, { size, family: IN, weight: 500, color: P.ink });
        g.globalAlpha = 1;
      },

      cta(g, cue, c) {
        const t = c.t, a = M.e(t, cue.t0 + 0.2, cue.t0 + 0.6, M.ease.outQuint), B = ctaBox(g, cue);
        const { x, rows, size, subs, tw, dw, pw, px } = B;
        if (!rows.length && !subs.length && !cue.kicker && !cue.date) return; // nothing to read: the pull-back alone closes the film
        let y = 130;
        // the verdict: date on its own plate, accent, underlined by a growing rule, pinned to the dial
        const da = M.e(t, cue.t0 + 0.75, cue.t0 + 1.15, M.ease.outQuint);
        if (cue.date) {
          plate(g, px, y, dw + 80, 104, da); g.globalAlpha = da;
          M.text(g, cue.date, x, y + 70 + (1 - da) * 16, { size: 54, family: IN, weight: 500, color: P.acc });
          g.fillStyle = P.acc; g.fillRect(x, y + 84, dw * M.e(t, cue.t0 + 0.9, cue.t0 + 1.6, M.ease.outExpo), 3);
          g.globalAlpha = 1;
          leaderPath(g, routeToRim(px + dw + 80, y + 52), M.e(t, cue.t0 + 0.9, cue.t0 + 1.4, M.ease.outQuint), da);
          y += 104 + 26;
        }
        const ph = 40 + rows.length * size + 20 + subs.length * 44 + 40 + (cue.kicker ? 60 : 14);
        plate(g, px, y, pw, ph, a);
        rows.forEach((r, i) => { const ai = M.e(t, cue.t0 + 0.2 + i * 0.12, cue.t0 + 0.6 + i * 0.12, M.ease.outQuint); g.globalAlpha = ai; M.text(g, r, x, y + 30 + size * 0.82 + i * size + (1 - ai) * 16, { size, family: SER, weight: 400, color: P.ink }); });
        let yy = y + 30 + rows.length * size + 34;
        const sa = M.e(t, cue.t0 + 0.5, cue.t0 + 0.9, M.ease.outQuint); g.globalAlpha = sa;
        subs.forEach((r, i) => M.text(g, r, x, yy + i * 44 + (1 - sa) * 16, { size: 32, family: IN, weight: 400, color: P.ink }));
        yy += (subs.length - 1) * 44 + 28;
        g.fillStyle = P.ink; g.fillRect(x, yy, tw * M.e(t, cue.t0 + 0.6, cue.t0 + 1.3, M.ease.outExpo), 2);
        if (cue.kicker) M.text(g, cue.kicker.toUpperCase(), x, yy + 46, { ...KICK, size: 28 });
        g.globalAlpha = 1;
      },
    },
    // before the first cue (a film that opens on narration or silence) the first reading is already set, waiting
    post(g, c) {
      const f = MAIN[0]; if (!f || c.t >= f.t0) return;
      const fn = window.STYLE.cues[f.type]; if (!fn) return;
      const hold = f.type === 'lyric' || f.type === 'title' ? c.t : Math.min(f.t1 - 0.3, f.t0 + 1.6);
      g.save(); fn(g, f, { ...c, t: hold, hold: true }); g.restore();
    },
  };
})();
