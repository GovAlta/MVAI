/* STYLE: aurora — "Northern Signal". A cinematic Alberta night.
 * Parallax landscape drawn in code: Rocky ridgelines (5 depth layers), prairie horizon, an abstract
 * city skyline, stars and restrained green-teal northern lights. Words resolve from blur into crisp
 * Instrument Serif (gold for the hero word). Facts are framed by constellations. The bridge moves
 * dawn forward; the outro is a sunrise; the CTA sits over the sunrise horizon.
 * Ground #0A1020 → #111A2E, aurora #5FE3B0 → #2FB8A0 (+ rose tips), accent gold #E9C46A.
 */
(function () {
  const W = 1920, H = 1080, MARGIN = 96;
  const P = {
    skyTop: '#0A1020', skyLow: '#111A2E', gold: '#E9C46A', ivory: '#F3EFE6', mute: 'rgba(243,239,230,0.72)',
    green: '#5FE3B0', teal: '#2FB8A0', rose: '#D88FA4', line: 'rgba(243,239,230,0.55)',
  };
  const SERIF = 'Instrument Serif', SANS = 'Archivo', UI = 'Inter';
  const HY = Math.round(H * 0.80);           // prairie horizon
  const PAD = 420;                           // horizontal overscan of each layer
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const M_ = () => window.M;

  // ---------- small colour helpers ----------
  const hx = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mix = (a, b, u) => { const A = hx(a), B = hx(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * u)).join(',')})`; };
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = (u) => { u = cl(u); return u * u * (3 - 2 * u); };

  // ---------- precomputed scene (seeded, built once) ----------
  let S = null;
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // Rocky silhouettes: sharp tent-shaped peaks (seeded) + jagged ridged detail
  const PEAKS = {};
  function peaksFor(L, M) {
    if (PEAKS[L.seed]) return PEAKS[L.seed];
    const r = M.rng(L.seed * 101), out = [], LW = W + PAD * 2;
    const n = Math.round(LW * L.freq * 1.7);
    for (let i = 0; i < n; i++) out.push({ x: (i + 0.15 + r() * 0.7) * LW / n, h: 0.35 + 0.65 * Math.pow(r(), 0.8), sl: L.freq * 2.3 * (0.6 + r() * 0.8), sk: 0.7 + r() * 0.6 });
    return (PEAKS[L.seed] = out);
  }
  function ridge(x, L, M) {
    let v = 0;
    if (L.soft) {
      let a = 1, f = L.freq, n = 0; for (let o = 0; o < 4; o++) { v += (0.5 + 0.5 * M.noise(x * f, L.seed + o * 7)) * a; n += a; a *= 0.45; f *= 2.3; }
      v /= n;
    } else for (const p of peaksFor(L, M)) { const dx = x - p.x, s = p.sl * (dx < 0 ? p.sk : 2 - p.sk); v = Math.max(v, p.h - Math.abs(dx) * s); }
    let dtl = 0, a = 1, f = L.freq * 6;
    for (let o = 0; o < 4; o++) { dtl += (1 - Math.abs(M.noise(x * f, L.seed + o * 13))) * a; a *= 0.5; f *= 2.13; }
    if (!L.soft) v = Math.max(0, v) * (0.78 + 0.34 * (dtl / 1.875 - 0.5)) + 0.05 * M.noise(x * L.freq * 2, L.seed + 5);
    const u = (x - PAD) / W, env = L.env ? sm((u - L.env[0]) / (L.env[1] - L.env[0])) * (1 - L.floor) + L.floor : 1;
    return L.base - L.amp * v * env - L.lift * env;
  }

  const LAYERS = [
    // far → near.  d = parallax depth; colours night/dawn (top, bottom)
    { d: 0.10, base: HY - 20, amp: H * 0.34, lift: H * 0.05, freq: 0.0017, seed: 11, env: [0.08, 0.55], floor: 0.10, night: ['#283754', '#1B2640'], dawn: ['#5E6175', '#6E6672'], rim: 0.30 },
    { d: 0.18, base: HY - 10, amp: H * 0.25, lift: H * 0.03, freq: 0.0023, seed: 23, env: [0.14, 0.62], floor: 0.08, night: ['#1C2843', '#162036'], dawn: ['#474B5E', '#4F4B58'], rim: 0.14 },
    { d: 0.28, base: HY, amp: H * 0.19, lift: H * 0.01, freq: 0.0031, seed: 37, env: [0.22, 0.75], floor: 0.08, night: ['#141D33', '#10182B'], dawn: ['#33374A', '#393746'], rim: 0 },
    { d: 0.40, base: HY + 6, amp: H * 0.085, lift: 0, freq: 0.0030, seed: 53, soft: true, env: [0.15, 0.60], floor: 0.2, night: ['#0E1529', '#0C1323'], dawn: ['#24283A', '#282734'], rim: 0 },
    { d: 0.52, base: HY + 10, amp: H * 0.04, lift: 0, freq: 0.0040, seed: 71, soft: true, env: null, floor: 1, night: ['#0A1020', '#091020'], dawn: ['#1A1D2B', '#1B1C27'], rim: 0 },
  ];

  function buildLayer(L, M, pal, rimCol) {
    const LW = W + PAD * 2;
    const ys = new Float32Array(LW + 1); let top = H;
    for (let x = 0; x <= LW; x++) { ys[x] = ridge(x, L, M); top = Math.min(top, ys[x]); }
    top = Math.floor(top - 4);
    const c = mk(LW, H - top), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, H - top);
    gr.addColorStop(0, pal[0]); gr.addColorStop(1, pal[1]);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, H - top);
    for (let x = 0; x <= LW; x += 2) g.lineTo(x, ys[x] - top);
    g.lineTo(LW, H - top); g.closePath(); g.fill();
    // valley haze at the base (atmospheric perspective)
    const hz = g.createLinearGradient(0, HY - top - 120, 0, HY - top + 10);
    hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(1, pal === L.dawn ? 'rgba(150,130,130,0.10)' : 'rgba(60,80,120,0.10)');
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = hz; g.fillRect(0, 0, LW, H - top); g.globalCompositeOperation = 'source-over';
    let rim = null;
    if (L.rim > 0) {
      rim = mk(LW, H - top); const r = rim.getContext('2d');
      r.strokeStyle = rimCol; r.lineWidth = 1.2; r.beginPath();
      for (let x = 0; x <= LW; x += 2) { const y = ys[x] - top + 0.8; x ? r.lineTo(x, y) : r.moveTo(x, y); }
      r.stroke();
    }
    return { c, top, rim };
  }

  function buildCity(M) {
    // abstract towers on the prairie, centre-left. Generic, no landmarks.
    const r = M.rng(4242), CW = 640, CH = 200, c = mk(CW, CH), g = c.getContext('2d');
    const win = mk(CW, CH), wg = win.getContext('2d'), win2 = mk(CW, CH), wg2 = win2.getContext('2d');
    const towers = [];
    let x = 20;
    while (x < CW - 30) {
      const centre = 1 - Math.abs((x / CW) - 0.5) * 1.7;
      const w = 14 + r() * 28, h = 18 + r() * 28 + Math.pow(r(), 1.8) * 120 * Math.max(0.15, centre);
      towers.push({ x, w, h }); x += w + 2 + r() * 8;
    }
    // back row (lower, lighter) then front row
    g.fillStyle = '#0E1527';
    for (const t of towers) { const bx = t.x + 10 + r() * 14, bh = t.h * (0.45 + r() * 0.3); g.fillRect(bx, CH - bh, t.w * 0.8, bh); }
    g.fillStyle = '#070B16';
    for (const t of towers) {
      g.fillRect(t.x, CH - t.h, t.w, t.h);
      if (r() < 0.25) g.fillRect(t.x + t.w * 0.4, CH - t.h - 10 - r() * 18, 2, 30); // mast
      // windows
      for (let wy = CH - t.h + 8; wy < CH - 6; wy += 7) for (let wx = t.x + 3; wx < t.x + t.w - 4; wx += 5) {
        const k = r();
        if (k < 0.16) { wg.fillStyle = `rgba(243,227,190,${0.35 + r() * 0.5})`; wg.fillRect(wx, wy, 2, 3); }
        else if (k < 0.24) { wg2.fillStyle = `rgba(243,227,190,${0.4 + r() * 0.5})`; wg2.fillRect(wx, wy, 2, 3); }
      }
    }
    return { c, win, win2, CW, CH };
  }

  function buildStars(M) {
    const r = M.rng(777), stars = [];
    for (let i = 0; i < 900; i++) {
      const y = Math.pow(r(), 1.25) * (HY + 40);
      const big = r() < 0.06;
      stars.push({ x: r() * (W + 300) - 150, y, s: big ? 1.6 + r() * 1.3 : 0.6 + r() * 0.9, b: big ? 0.75 + r() * 0.25 : 0.25 + r() * 0.5, f: 0.6 + r() * 2.4, ph: r() * 6.28, warm: r() < 0.15 });
    }
    return stars;
  }

  function buildRay() {
    // one soft vertical aurora ray: sharp-ish lower hem, fades upward, rose at the top edge
    const c = mk(4, 256), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 256, 0, 0);
    gr.addColorStop(0.00, 'rgba(95,227,176,0)');
    gr.addColorStop(0.04, 'rgba(95,227,176,0.95)');
    gr.addColorStop(0.22, 'rgba(70,205,170,0.65)');
    gr.addColorStop(0.55, 'rgba(47,184,160,0.28)');
    gr.addColorStop(0.80, 'rgba(216,143,164,0.14)');
    gr.addColorStop(1.00, 'rgba(216,143,164,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    return c;
  }

  function build(M) {
    S = { layers: [], dawnLayers: [] };
    for (const L of LAYERS) {
      S.layers.push(buildLayer(L, M, L.night, 'rgba(120,230,195,0.9)'));
      S.dawnLayers.push(buildLayer(L, M, L.dawn, 'rgba(240,200,140,0.9)'));
    }
    S.city = buildCity(M);
    S.stars = buildStars(M);
    S.ray = buildRay();
    S.AW = 480; S.AH = 270; S.aur = mk(S.AW, S.AH); S.ag = S.aur.getContext('2d');
    S.aur2 = mk(S.AW, S.AH); S.ag2 = S.aur2.getContext('2d');
    // fine dither tile for the sky (kills banding), static
    const d = mk(128, 128), dg = d.getContext('2d'), id = dg.createImageData(128, 128), rr = M.rng(99);
    for (let i = 0; i < id.data.length; i += 4) { const v = rr() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 10; }
    dg.putImageData(id, 0, 0); S.dither = d;
    const TL = window.TIMELINE, cues = TL.cues || [];
    S.captions = cues.filter((q) => q.type === 'caption');
    // the scene's time arc (dawn, dolly, zoom) was keyed on a 216.8 s song; scale it to this video's length
    S.k = (TL.duration || 216.8) / 216.8;
    S.lyrics = cues.filter((q) => q.type === 'lyric').sort((a, b) => a.t0 - b.t0);
    S.firstLyric = S.lyrics.length ? S.lyrics[0].t0 : -1;
    S.firstCue = cues.length ? Math.min(...cues.map((q) => q.t0)) : (TL.duration || 1);
    const firstTitle = cues.find((q) => q.type === 'title' && q.text), facts = cues.filter((q) => q.type === 'fact' && q.big);
    S.name = (TL.title || (firstTitle && firstTitle.text) || (facts.length && facts[facts.length - 1].big) || '').trim();
    // lines that name the city / the beat light the skyline windows on the beat
    S.cityLines = [];
    for (const q of S.lyrics) for (const l of q.lines || []) if (/\b(city|beat)\b/i.test(l.text || '')) S.cityLines.push([l.t0, l.t1]);
  }
  const K = (keys) => keys.map(([t, v]) => [t * S.k, v]);

  // ---------- timeline-driven scene state ----------
  function dawnAt(M, t) {
    return cl(M.track(t, K([[0, 0], [128.3, 0.5], [175.4, 0.74], [186, 1.0]]), 1, 0.11));
  }
  function camAt(M, t) {
    const x = 230 * Math.sin(t * 0.027 + 0.4) + 80 * Math.sin(t * 0.083 + 1.3) + M.track(t, K([[0, 0], [91.6, -160], [128.3, 40], [201.6, -60]]), 1, 0.12);
    const zoom = M.track(t, K([[0, 1.0], [49.2, 1.02], [61.25, 1.085], [84.0, 1.01], [128.3, 1.03], [144.8, 1.095], [169.0, 1.03], [175.4, 1.06], [201.6, 1.0]]), 1, 0.16) + 0.004 * Math.sin(t * 0.21);
    const y = 10 * Math.sin(t * 0.05) + M.track(t, K([[0, 0], [175.4, -18], [201.6, -8]]), 1, 0.1);
    return { x, y, zoom };
  }
  function sectionName(c) {
    const cue = c.cue; if (!cue) return 'verse';
    if (cue.section) return cue.section;
    if (cue.type === 'cta') return 'cta';
    if (c.t < S.firstLyric) return 'intro';                    // before the first sung/spoken line
    let prev = null; for (const q of S.lyrics) { if (q.t0 > c.t) break; prev = q; }
    if (prev && prev.section === 'chorus' && c.t >= prev.t1) return 'chorus';   // facts riding a chorus's tail
    return cue.type;
  }

  // ---------- background ----------
  function drawSky(g, c, dawn) {
    const gr = g.createLinearGradient(0, 0, 0, HY);
    gr.addColorStop(0, mix(P.skyTop, '#17223A', dawn));
    gr.addColorStop(0.55, mix(P.skyLow, '#2A3850', sm(dawn * 1.1)));
    gr.addColorStop(0.86, mix('#13203A', '#6E6A70', sm((dawn - 0.15) / 0.85)));
    gr.addColorStop(1, mix('#172440', '#D99A63', sm((dawn - 0.2) / 0.8)));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }

  function drawStars(g, c, cam, dawn) {
    const { t, M } = c, vis = 1 - sm(dawn / 0.85) * 0.92;
    if (vis <= 0.02) return;
    const ox = -cam.x * 0.04;
    for (const s of S.stars) {
      const tw = 0.62 + 0.38 * Math.sin(t * s.f + s.ph) * Math.sin(t * s.f * 0.37 + s.ph * 2);
      const a = s.b * tw * vis * (s.y > HY - 160 ? 0.55 : 1);
      if (a < 0.03) continue;
      const x = s.x + ox, y = s.y + cam.y * 0.1;
      g.fillStyle = s.warm ? `rgba(255,236,205,${a})` : `rgba(232,240,255,${a})`;
      if (s.s < 1.2) g.fillRect(x, y, s.s, s.s);
      else { g.beginPath(); g.arc(x, y, s.s * 0.6, 0, 6.283); g.fill(); }
    }
  }

  function auroraIntensity(c, dawn) {
    const sec = sectionName(c);
    const base = { intro: 0.55, title: 0.55, fact: 0.5, facts: 0.6, verse: 0.62, pre: 0.78, chorus: 1.0, call: 0.7, bridge: 0.62, outro: 0.4, cta: 0.15 }[sec] ?? 0.6;
    return (base * (0.72 + 0.4 * c.energy) + 0.16 * c.down) * (1 - sm(dawn / 0.95) * 0.88);
  }

  const CURTAINS = [
    { y: 0.50, h: 0.42, x0: -0.1, x1: 0.62, sp: 1.0, seed: 3, a: 0.85 },
    { y: 0.42, h: 0.34, x0: 0.30, x1: 1.10, sp: 0.8, seed: 7, a: 0.75 },
    { y: 0.60, h: 0.30, x0: 0.10, x1: 0.95, sp: 1.25, seed: 13, a: 0.55 },
    { y: 0.33, h: 0.26, x0: 0.45, x1: 1.05, sp: 0.6, seed: 19, a: 0.45 },
  ];
  function drawAurora(g, c, cam, dawn) {
    const { t, M } = c, I = auroraIntensity(c, dawn);
    if (I < 0.02) return;
    const ag = S.ag, AW = S.AW, AH = S.AH;
    ag.globalCompositeOperation = 'source-over'; ag.clearRect(0, 0, AW, AH);
    ag.globalCompositeOperation = 'lighter';
    const chorus = sectionName(c) === 'chorus';
    const nC = chorus ? 4 : 3;
    const ox = -cam.x * 0.06 / 4;
    for (let k = 0; k < nC; k++) {
      const C = CURTAINS[k], sp = C.sp * (0.6 + 0.6 * c.energy);
      const xa = C.x0 * AW, xb = C.x1 * AW;
      for (let x = xa; x < xb; x += 1.3) {
        const u = (x - xa) / (xb - xa), env = Math.sin(Math.PI * u);
        const nx = x * 0.010;
        const by = C.y * AH + 26 * M.noise(nx + t * 0.045 * sp, C.seed) + 9 * M.noise(nx * 3.1 - t * 0.12 * sp, C.seed + 1) + 0.06 * AH * (u - 0.5);
        const fold = 0.5 + 0.5 * M.noise(nx * 4.0 + t * 0.32 * sp, C.seed + 2);
        const ray = 0.55 + 0.45 * M.noise(x * 0.28 + t * 0.9 * sp, C.seed + 3);
        const h = C.h * AH * (0.65 + 0.55 * (0.5 + 0.5 * M.noise(nx * 1.7 + t * 0.06, C.seed + 4)));
        const a = env * env * fold * ray * C.a * 0.68 * I;
        if (a < 0.004) continue;
        ag.globalAlpha = Math.min(1, a);
        ag.drawImage(S.ray, x + ox, by - h, 1.8, h);
      }
    }
    ag.globalAlpha = 1;
    // soften: blur into the second buffer, then upscale
    const g2 = S.ag2; g2.globalCompositeOperation = 'source-over'; g2.clearRect(0, 0, AW, AH);
    g2.filter = 'blur(1.6px)'; g2.drawImage(S.aur, 0, 0); g2.filter = 'none';
    g.save(); g.globalCompositeOperation = 'screen'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    const z = 1 + (cam.zoom - 1) * 0.35;
    g.translate(W / 2, HY); g.scale(z, z); g.translate(-W / 2, -HY);
    g.globalAlpha = 0.85; g.drawImage(S.aur2, 0, cam.y * 0.2 - 30, W, H * 0.9);
    g.restore();
  }

  function drawSun(g, c, cam, dawn) {
    if (dawn < 0.3) return;
    const rise = sm((dawn - 0.62) / 0.38);
    const sx = W * 0.17 - cam.x * 0.1, sy = HY + 50 - rise * 110 + cam.y * 0.2;
    // horizon warmth: a wide, low ellipse (filled across the whole sky, so no edges)
    const wa = sm((dawn - 0.3) / 0.7);
    g.save(); g.translate(sx, HY); g.scale(2.6, 1);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 520);
    gr.addColorStop(0, `rgba(240,186,120,${0.50 * wa})`); gr.addColorStop(0.4, `rgba(222,150,104,${0.18 * wa})`); gr.addColorStop(1, 'rgba(200,130,90,0)');
    g.fillStyle = gr; g.fillRect(-sx / 2.6 - 10, -HY, W / 2.6 + 20, HY + 40);
    g.restore();
    if (rise > 0) {
      const R = 54, dg = g.createRadialGradient(sx, sy, 0, sx, sy, R);
      dg.addColorStop(0, 'rgba(255,240,205,1)'); dg.addColorStop(0.7, 'rgba(250,222,160,1)'); dg.addColorStop(0.93, 'rgba(244,200,130,0.9)'); dg.addColorStop(1, 'rgba(240,190,120,0)');
      g.globalAlpha = rise; g.fillStyle = dg; g.beginPath(); g.arc(sx, sy, R, 0, 6.283); g.fill(); g.globalAlpha = 1;
    }
  }

  function drawLayers(g, c, cam, dawn) {
    const I = auroraIntensity(c, dawn);
    for (let i = 0; i < LAYERS.length; i++) {
      const L = LAYERS[i], A = S.layers[i], B = S.dawnLayers[i];
      const z = 1 + (cam.zoom - 1) * (0.35 + 0.65 * L.d * 1.6);
      g.save(); g.translate(W / 2, HY); g.scale(z, z); g.translate(-W / 2, -HY);
      const x = -PAD - cam.x * L.d, y = A.top + cam.y * L.d;
      if (dawn < 0.999) g.drawImage(A.c, x, y);
      if (dawn > 0.001) { g.globalAlpha = dawn; g.drawImage(B.c, x, y); g.globalAlpha = 1; }
      // aurora light on the ridge tops (teal by night, warm by dawn)
      if (A.rim && I > 0.03) { g.globalAlpha = L.rim * Math.min(1, I) * 0.8; g.drawImage(A.rim, x, y); }
      if (B.rim && dawn > 0.3) { g.globalAlpha = L.rim * sm((dawn - 0.3) / 0.7) * 0.9; g.drawImage(B.rim, x, y); }
      g.globalAlpha = 1;
      g.restore();
      if (i === LAYERS.length - 1) drawCity(g, c, cam, dawn);
    }
  }

  function drawCity(g, c, cam, dawn) {
    const { t, M } = c, C = S.city, d = 0.46;
    const z = 1 + (cam.zoom - 1) * (0.35 + 0.65 * d * 1.6);
    g.save(); g.translate(W / 2, HY); g.scale(z, z); g.translate(-W / 2, -HY);
    const x = W * 0.56 - cam.x * d, y = HY + 14 - C.CH + cam.y * d;
    g.globalAlpha = 1 - dawn * 0.15; g.drawImage(C.c, x, y);
    // windows: steady set + beat-driven set (city "in the beat" and choruses)
    const sec = sectionName(c), beatCity = S.cityLines.some(([a, b]) => t > a && t < b) || sec === 'chorus';
    g.globalAlpha = (0.85 - dawn * 0.55); g.drawImage(C.win, x, y);
    g.globalAlpha = (0.35 + (beatCity ? 0.6 * c.beat : 0.15 * c.down)) * (1 - dawn * 0.6); g.drawImage(C.win2, x, y);
    g.globalAlpha = 1; g.restore();
  }

  function drawPrairie(g, c, cam, dawn) {
    const gr = g.createLinearGradient(0, HY, 0, H);
    gr.addColorStop(0, mix('#0A1121', '#1A1C27', dawn)); gr.addColorStop(1, mix('#05080F', '#0C0D13', dawn));
    g.fillStyle = gr; g.fillRect(0, HY + 8, W, H - HY);
    // the horizon hairline catching the sky
    g.fillStyle = `rgba(150,170,210,${0.10 + dawn * 0.12})`; g.fillRect(0, HY + 8, W, 1);
    // faint field rows in perspective (move with the dolly)
    g.strokeStyle = `rgba(140,160,200,${0.05 + 0.03 * dawn})`; g.lineWidth = 1;
    const vx = W / 2 - cam.x * 0.9;
    for (let i = -14; i <= 14; i++) {
      g.beginPath(); g.moveTo(vx + i * 60, HY + 10); g.lineTo(vx + i * 900, H + 200); g.stroke();
    }
  }

  // ---------- type ----------
  function wordFont(size, italic) { return { size, family: SERIF, weight: 400, style: italic ? 'italic' : 'normal' }; }

  // cheap blur: render the glyphs small into a scratch canvas, then upscale with smoothing
  let BL = null;
  function blurText(g, M, str, x, y, o, blur, alpha) {
    if (!BL) { BL = mk(900, 300); BL.g = BL.getContext('2d', { willReadFrequently: true }); }
    const k = Math.max(1.6, blur / 2.2), w = M.measure(g, str, o);
    const ax = o.align === 'center' ? x - w / 2 : x;
    const pad = o.size * 0.5, sw = Math.ceil((w + pad * 2) / k), sh = Math.ceil((o.size * 1.5 + pad) / k);
    if (sw > 900 || sh > 300) return;
    const b = BL.g; b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, sw + 2, sh + 2);
    b.setTransform(1 / k, 0, 0, 1 / k, 0, 0);
    M.text(b, str, pad, o.size * 1.05 + pad * 0.5, { ...o, align: 'left' });
    g.save(); g.globalAlpha = alpha; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(BL, 0, 0, sw, sh, ax - pad, y - o.size * 1.05 - pad * 0.5, sw * k, sh * k);
    g.restore();
  }

  // resolve a word from blur + 8% scale to crisp. p: 0..1 progress, out: 0..1 exit
  function resolveText(g, M, str, x, y, o, p, out = 0) {
    if (p <= 0.001) return;
    const a = cl(p * 1.4) * (1 - out);
    if (a <= 0.002) return;
    const s = 1 + 0.08 * (1 - p) + 0.03 * out;
    const blur = 16 * (1 - p) + 10 * out;
    const w = M.measure(g, str, o);
    const ax = o.align === 'center' ? x : x + w / 2, ay = y - o.size * 0.32;
    g.save();
    g.translate(ax, ay); g.scale(s, s); g.translate(-ax, -ay);
    const crisp = sm(cl(1 - blur / 9));
    if (crisp < 1) blurText(g, M, str, x, y, o, Math.max(blur, 3), a * (1 - crisp * 0.85));
    if (crisp > 0) { g.globalAlpha = a * crisp; M.text(g, str, x, y, o); }
    g.restore();
  }

  // custom word layout with per-word italics; centred rows
  function layoutLine(g, M, words, size, maxW) {
    const space = size * 0.24, rows = [[]]; let x = 0;
    for (const w of words) {
      const hero = HERO.test(w.w), ww = M.measure(g, w.w, wordFont(size, hero));
      if (x > 0 && x + ww > maxW) { rows.push([]); x = 0; }
      rows[rows.length - 1].push({ ...w, hero, x, width: ww }); x += ww + space;
    }
    const out = []; let widest = 0;
    rows.forEach((r, ri) => { const rw = r.length ? r[r.length - 1].x + r[r.length - 1].width : 0; widest = Math.max(widest, rw); r.forEach((w) => out.push({ ...w, x: w.x - rw / 2, row: ri })); });
    out.rows = rows.length; out.widest = widest; return out;
  }

  function captionActive(t) { return S.captions.some((q) => t >= q.t0 && t < q.t1); }

  // ---------- constellations ----------
  function framePoints(M, box, seed) {
    const r = M.rng(seed), [x0, y0, x1, y1] = box, pts = [], j = (v) => (r() - 0.5) * v;
    const nTop = 2 + Math.floor(r() * 2), nBot = 1 + Math.floor(r() * 2);
    pts.push([x0 + j(30), y0 + j(24)]);
    for (let i = 1; i <= nTop; i++) pts.push([x0 + (x1 - x0) * (i / (nTop + 1)) + j(60), y0 + j(36)]);
    pts.push([x1 + j(30), y0 + j(24)]);
    pts.push([x1 + 14 + j(14), (y0 + y1) / 2 + j(40)]);
    pts.push([x1 + j(30), y1 + j(24)]);
    for (let i = nBot; i >= 1; i--) pts.push([x0 + (x1 - x0) * (i / (nBot + 1)) + j(60), y1 + j(30)]);
    pts.push([x0 + j(30), y1 + j(24)]);
    pts.push([x0 - 14 + j(14), (y0 + y1) / 2 + j(40)]);
    return pts;
  }
  function drawConstellation(g, M, pts, prog, alpha, beat = 0) {
    if (alpha <= 0.01) return;
    const n = pts.length, segs = n; // closed loop
    const done = prog * segs;
    g.save(); g.globalAlpha = alpha; g.lineCap = 'round';
    g.strokeStyle = P.line; g.lineWidth = 1.5;
    g.beginPath();
    for (let i = 0; i < segs; i++) {
      const f = cl(done - i); if (f <= 0) break;
      const a = pts[i], b = pts[(i + 1) % n];
      g.moveTo(a[0], a[1]); g.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
    }
    g.stroke();
    for (let i = 0; i < n; i++) {
      const on = cl((done - i + 0.4) * 3); if (on <= 0) continue;
      const [x, y] = pts[i], big = i % 3 === 0;
      const rad = (big ? 3.4 : 2.4) * (0.6 + 0.4 * M.sp(on * 0.4, 'playful')) * (1 + 0.25 * beat);
      const hg = g.createRadialGradient(x, y, 0, x, y, rad * 5);
      hg.addColorStop(0, `rgba(243,239,230,${0.35 * on})`); hg.addColorStop(1, 'rgba(243,239,230,0)');
      g.fillStyle = hg; g.fillRect(x - rad * 5, y - rad * 5, rad * 10, rad * 10);
      g.fillStyle = `rgba(250,248,240,${on})`; g.beginPath(); g.arc(x, y, rad, 0, 6.283); g.fill();
    }
    g.restore();
  }

  function label(g, M, str, x, y, o = {}) {
    return M.text(g, str.toUpperCase(), x, y, { size: o.size || 26, family: SANS, weight: o.weight || 500, tracking: 0.15, color: o.color || P.mute, align: o.align || 'center' });
  }

  // fade-in alpha for small labels (sine), fast exit
  const fadeIO = (M, lt, a, b, dur, outLen = 0.3) => M.e(lt, a, b, M.ease.inOutSine) * (1 - M.e(lt, dur - outLen, dur, M.ease.inCubic));

  window.STYLE = {
    name: 'aurora',
    fonts: [`400 100px "${SERIF}"`, `italic 400 100px "${SERIF}"`, `500 30px "${SANS}"`, `600 30px "${SANS}"`, `400 30px "${UI}"`],

    bg(g, c) {
      const M = c.M; if (!S) build(M);
      const dawn = dawnAt(M, c.t), cam = camAt(M, c.t);
      if (sectionName(c) === 'chorus') cam.zoom += 0.006 * c.down;
      c.dawn = dawn; c.cam = cam;
      drawSky(g, c, dawn);
      drawStars(g, c, cam, dawn);
      drawAurora(g, c, cam, dawn);
      drawSun(g, c, cam, dawn);
      drawLayers(g, c, cam, dawn);
      drawPrairie(g, c, cam, dawn);
      // legibility: soft darkening behind the type zone (no box, just sky depth)
      const v = g.createLinearGradient(0, 0, 0, HY);
      v.addColorStop(0, 'rgba(6,10,20,0.35)'); v.addColorStop(0.6, 'rgba(6,10,20,0.10)'); v.addColorStop(1, 'rgba(6,10,20,0)');
      g.fillStyle = v; g.fillRect(0, 0, W, HY);
      // before the first cue: the video's name set full size in the serif (hero words in gold), so frame 0
      // is already a finished title card even when the timeline has no title of its own
      if (c.t < S.firstCue && S.name) {
        const a = 1 - M.e(c.t, Math.max(0, S.firstCue - 0.3), S.firstCue, M.ease.inCubic);
        const maxW = W - 2 * 220;
        let size = 150, lines = M.wrap(g, S.name, maxW, wordFont(size, true));
        while (size > 96 && (lines.length > 2 || lines.some((l) => M.measure(g, l, wordFont(size, true)) > maxW))) { size -= 6; lines = M.wrap(g, S.name, maxW, wordFont(size, true)); }
        const all = S.name.split(/\s+/), anyHero = all.some((w) => HERO.test(w));
        const gold = anyHero ? null : all.reduce((b, w) => (w.length > b.length ? w : b), '');
        const lh = size * 1.02;
        let y = H * 0.40 - (lines.length * lh) / 2 + size * 0.74;
        for (const ln of lines) {
          const ws = ln.split(' '), o = { size, family: SERIF, weight: 400, tracking: 0.02 };
          const isH = ws.map((w) => (anyHero ? HERO.test(w) : w === gold));
          const widths = ws.map((w, k) => M.measure(g, w, { ...o, style: isH[k] ? 'italic' : 'normal' }));
          const sp = size * 0.26, tot = widths.reduce((p, q) => p + q, 0) + sp * (ws.length - 1);
          let x = W / 2 - tot / 2;
          ws.forEach((w, k) => { resolveText(g, M, w, x, y, { ...o, style: isH[k] ? 'italic' : 'normal', color: isH[k] ? P.gold : P.ivory }, 1, 1 - a); x += widths[k] + sp; });
          y += lh;
        }
        g.globalAlpha = 1;
      }
    },

    cues: {
      title(g, cue, c) {
        const { M, lt, dur } = c;
        const first = cue.t0 === 0, lead = first ? 0.55 : 0;   // frame 0 already composed
        const L = lt + lead, out = M.e(lt, dur - 0.32, dur, M.ease.inCubic);
        const words = cue.text.split(' ');
        // split into ≤2 balanced lines
        let lines = [cue.text];
        const size0 = 168;
        if (M.measure(g, cue.text, wordFont(size0)) > W - 2 * 200) {
          let best = 1, bd = 1e9;
          for (let k = 1; k < words.length; k++) { const a = M.measure(g, words.slice(0, k).join(' '), wordFont(size0)), b = M.measure(g, words.slice(k).join(' '), wordFont(size0)); if (Math.abs(a - b) < bd) { bd = Math.abs(a - b); best = k; } }
          lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
        }
        let size = Math.min(size0, ...lines.map((l) => M.fit(g, l, W - 2 * 200, wordFont(100), 110, 220)));
        // a very long title: wrap at a readable size instead of running off the frame
        if (lines.some((l) => M.measure(g, l, wordFont(size, true)) > W - 2 * 200)) { size = 110; lines = M.wrap(g, cue.text, W - 2 * 220, wordFont(size, true)); }
        const nW = words.length, kStep = first ? Math.min(0.12, 0.36 / Math.max(1, nW - 1)) : 0.12, lStep = first && lines.length > 1 ? Math.min(0.35, 0.3 / (lines.length - 1)) : 0.35;
        const lh = size * 1.02, cy = H * 0.40;
        let y = cy - (lines.length * lh) / 2 + size * 0.74;
        if (cue.kicker) { g.globalAlpha = fadeIO(M, L, 0, 0.9, dur + lead); label(g, M, cue.kicker, W / 2, y - size * 0.95 - 10); g.globalAlpha = 1; }
        lines.forEach((ln, i) => {
          const ws = ln.split(' '), o = { size, family: SERIF, weight: 400, tracking: 0.02 };
          const widths = ws.map((w) => M.measure(g, w, { ...o, style: HERO.test(w) ? 'italic' : 'normal' }));
          const sp = size * 0.26, tot = widths.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
          let x = W / 2 - tot / 2;
          ws.forEach((w, k) => {
            const hero = HERO.test(w), p = M.e(L, 0.15 + i * lStep + k * kStep, 0.85 + i * lStep + k * kStep, M.ease.outQuint);
            resolveText(g, M, w, x, y, { ...o, style: hero ? 'italic' : 'normal', color: hero ? P.gold : P.ivory }, p, out);
            x += widths[k] + sp;
          });
          y += lh;
        });
        if (cue.sub) {
          const a = fadeIO(M, L, 1.0, 1.9, dur + lead);
          g.globalAlpha = a;
          const so = { size: 46, family: SERIF, style: 'italic', weight: 400, color: P.ivory, align: 'center' };
          M.wrap(g, cue.sub, W - 2 * 240, so).forEach((l, j) => M.text(g, l, W / 2, y - lh + size * 0.30 + 70 + j * 56, so));
          g.globalAlpha = 1;
        }
      },

      lyric(g, cue, c) {
        const { M, t } = c;
        const hero = !!cue.hero, maxW = W - 2 * 170;
        const capUp = captionActive(t);
        for (let li = 0; li < cue.lines.length; li++) {
          const line = cue.lines[li], next = cue.lines[li + 1];
          const first = line.words.length ? line.words[0].s : line.t0;
          const exitEnd = Math.min(line.t1 + 0.35, next ? (next.words[0] ? next.words[0].s : next.t0) - 0.1 : cue.t1);
          const exitStart = exitEnd - 0.22;
          if (t < first - 0.12 || t >= exitEnd) continue;
          let size, lay;
          const sizes = hero ? [230, 210, 190, 172, 156, 140, 126] : [140, 132, 124, 116];
          for (const s of sizes) { size = s; lay = layoutLine(g, M, line.words, s, maxW); if (lay.rows <= 2) break; }
          const lh = size * 1.06;
          const cy = H * (hero ? 0.39 : 0.38) - (capUp ? 10 : 0);
          const y0 = cy - (lay.rows * lh) / 2 + size * 0.74;
          const out = M.e(t, exitStart, exitEnd, M.ease.inCubic);
          const ghostA = M.e(t, first - 0.12, first + 0.25, M.ease.inOutSine) * (1 - out);
          for (const w of lay) {
            const p = M.e(t, w.s - 0.07, w.s + 0.30, M.ease.outQuint);
            if (p < 1 && ghostA > 0) { g.globalAlpha = ghostA * 0.11 * (1 - p); M.text(g, w.w, W / 2 + w.x, y0 + w.row * lh, { ...wordFont(size, w.hero), color: P.ivory }); g.globalAlpha = 1; }
            resolveText(g, M, w.w, W / 2 + w.x, y0 + w.row * lh, { ...wordFont(size, w.hero), color: w.hero ? P.gold : P.ivory }, p, out);
          }
        }
      },

      fact(g, cue, c) {
        const { M, lt, dur } = c;
        const out = M.e(lt, dur - 0.3, dur, M.ease.inCubic);
        const o = { size: 100, family: SERIF, weight: 400, tracking: 0.02 };
        o.size = Math.min(260, M.fit(g, cue.big, 1150, o, 120, 260));
        const bw = M.measure(g, cue.big, o);
        const by = H * 0.43;                         // baseline of the number
        const box = [W / 2 - bw / 2 - 80, by - o.size * 0.80 - 46, W / 2 + bw / 2 + 80, by + 46];
        const pts = framePoints(M, box, Math.round(cue.t0 * 100));
        drawConstellation(g, M, pts, M.e(lt, 0.05, 1.35, M.ease.inOutSine), 1 - out, c.down * 0.6);
        resolveText(g, M, cue.big, W / 2, by, { ...o, color: P.gold, align: 'center' }, M.e(lt, 0.25, 0.85, M.ease.outQuint), out);
        const a = fadeIO(M, lt, 0.5, 1.3, dur);
        g.globalAlpha = a;
        if (cue.kicker) label(g, M, cue.kicker, W / 2, box[1] - 44);
        const lines = M.wrap(g, cue.label, 1300, { size: 56, family: SERIF, style: 'italic' });
        lines.forEach((l, i) => M.text(g, l, W / 2, box[3] + 92 + i * 64, { size: 56, family: SERIF, style: 'italic', weight: 400, color: P.ivory, align: 'center' }));
        if (cue.note) label(g, M, cue.note, W / 2, box[3] + 92 + lines.length * 64 + 30, { size: 24 });
        g.globalAlpha = 1;
      },

      facts(g, cue, c) {
        const { M, t, lt, dur } = c;
        const i = Math.max(0, M.lastOf(cue.items, t)), it = cue.items[i], ilt = t - it.t;
        const nextT = cue.items[i + 1] ? cue.items[i + 1].t : cue.t1;
        const out = M.e(t, nextT - 0.13, nextT, M.ease.inCubic);
        const o = { size: 100, family: SERIF, weight: 400, tracking: 0.02 };
        const by = H * 0.45;
        const boxFor = (k) => { const s = Math.min(230, M.fit(g, cue.items[k].big, 1100, o, 110, 230)), w = M.measure(g, cue.items[k].big, { ...o, size: s }); return { s, box: [W / 2 - w / 2 - 70, by - s * 0.8 - 40, W / 2 + w / 2 + 70, by + 40] }; };
        const cur = boxFor(i), prev = boxFor(Math.max(0, i - 1));
        const pa = framePoints(M, cur.box, 9100 + i * 31), pb = framePoints(M, prev.box, 9100 + Math.max(0, i - 1) * 31);
        const m = i === 0 ? 1 : M.sp(ilt, 'snappy');
        const n = Math.min(pa.length, pb.length), pts = [];
        for (let k = 0; k < pa.length; k++) { const b = pb[Math.min(k, pb.length - 1)]; pts.push([b[0] + (pa[k][0] - b[0]) * m, b[1] + (pa[k][1] - b[1]) * m]); }
        const cueOut = M.e(lt, dur - 0.18, dur, M.ease.inCubic);
        drawConstellation(g, M, pts, i === 0 ? M.e(lt, 0, 0.55, M.ease.outCubic) : 1, 1 - cueOut, c.beat * 0.5);
        const lastOut = i === cue.items.length - 1 ? cueOut : out;
        resolveText(g, M, it.big, W / 2, by, { ...o, size: cur.s, color: P.gold, align: 'center' }, M.e(t, it.t - 0.05, it.t + 0.22, M.ease.outQuint), lastOut);
        g.globalAlpha = M.e(t, it.t, it.t + 0.18) * (1 - lastOut);
        label(g, M, it.label, W / 2, cur.box[3] + 80, { size: 34, color: P.ivory });
        g.globalAlpha = 1 - cueOut;
        if (cue.kicker) label(g, M, cue.kicker, W / 2, 150);
        // progress: small stars in a row
        cue.items.forEach((_, k) => { g.fillStyle = k <= i ? P.ivory : 'rgba(243,239,230,0.25)'; g.beginPath(); g.arc(W / 2 + (k - (cue.items.length - 1) / 2) * 34, 190, k === i ? 4 : 3, 0, 6.283); g.fill(); });
        g.globalAlpha = 1;
      },

      caption(g, cue, c) {
        const { M, lt, dur } = c;
        const a = fadeIO(M, lt, 0, 0.7, dur, 0.3);
        if (a <= 0) return;
        const y = H - MARGIN - 4;
        const w = M.measure(g, cue.text.toUpperCase(), { size: 26, family: SANS, weight: 500, tracking: 0.15 });
        const rw = Math.min(w, 520) * M.e(lt, 0.1, 1.1, M.ease.inOutSine) * (1 - M.e(lt, dur - 0.3, dur));
        g.fillStyle = 'rgba(243,239,230,0.45)'; g.fillRect(W / 2 - rw / 2, y - 50, rw, 1);
        g.globalAlpha = a;
        label(g, M, cue.text, W / 2, y, { size: 26, color: P.ivory });
        g.globalAlpha = 1;
      },

      cta(g, cue, c) {
        const { M, lt, dur } = c;
        const lines = String(cue.text || S.name || '').split('|').map((s) => s.trim()).filter(Boolean);
        const size = Math.min(146, ...lines.map((l) => M.fit(g, l, W - 2 * 170, { size: 100, family: SERIF, weight: 400, tracking: 0.02 }, 96, 146))), lh = size * 1.04;
        let y = 330;
        if (cue.kicker) { g.globalAlpha = M.e(lt, 0.2, 1.4, M.ease.inOutSine); label(g, M, cue.kicker, W / 2, 168); g.globalAlpha = 1; }
        lines.forEach((ln, i) => {
          const ws = ln.split(' '), o = { size, family: SERIF, weight: 400, tracking: 0.02 };
          const widths = ws.map((w) => M.measure(g, w, { ...o, style: HERO.test(w) ? 'italic' : 'normal' }));
          const sp = size * 0.26, tot = widths.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
          let x = W / 2 - tot / 2;
          ws.forEach((w, k) => {
            const hero = HERO.test(w), p = M.e(lt, 0.4 + i * 0.45 + k * 0.15, 1.2 + i * 0.45 + k * 0.15, M.ease.outQuint);
            resolveText(g, M, w, x, y, { ...o, style: hero ? 'italic' : 'normal', color: hero ? P.gold : P.ivory }, p);
            x += widths[k] + sp;
          });
          y += lh;
        });
        if (cue.date) {
          const o = { size: 72, family: SERIF, weight: 400, tracking: 0.06 };
          const dy = y + 40, dw = M.measure(g, cue.date, o);
          const box = [W / 2 - dw / 2 - 60, dy - 72 * 0.78 - 34, W / 2 + dw / 2 + 60, dy + 34];
          drawConstellation(g, M, framePoints(M, box, 2026), M.e(lt, 1.6, 3.2, M.ease.inOutSine), 1, c.down * 0.4);
          resolveText(g, M, cue.date, W / 2, dy, { ...o, color: P.gold, align: 'center' }, M.e(lt, 2.0, 2.8, M.ease.outQuint));
        }
        if (cue.sub) {
          g.globalAlpha = M.e(lt, 3.0, 4.2, M.ease.inOutSine);
          const parts = cue.sub.split(' · '), so = { size: 28, family: UI, weight: 400, tracking: 0.03 };
          let ls = [cue.sub], bestW = M.measure(g, cue.sub, so);
          if (bestW > 1400) { bestW = 1e9; for (let k = 1; k < parts.length; k++) { const A = parts.slice(0, k).join(' · '), B = parts.slice(k).join(' · '), m = Math.max(M.measure(g, A, so), M.measure(g, B, so)); if (m < bestW) { bestW = m; ls = [A, B]; } } }
          ls.forEach((l, i) => M.text(g, l, W / 2, H - MARGIN - 50 - (ls.length - 1 - i) * 42 + 14, { size: 28, family: UI, weight: 400, tracking: 0.03, color: P.ivory, align: 'center' }));
          g.globalAlpha = 1;
        }
      },
    },

    post(g, c) {
      c.M.vignette(g, c.W, c.H, 0.32, '4,6,14');
      c.M.grain(g, c.W, c.H, c.frame, 0.055);
    },
  };
})();
