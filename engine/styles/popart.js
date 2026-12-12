/* STYLE: popart — 1962 Pop Art comic page (Lichtenstein grammar: Ben-Day dots, thick black outline, primary flats).
 * Ported from the huashu-art-motion recipe 13_pop (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf):
 * Ben-Day dots as zero-cost createPattern tiles on a 45 deg grid (wall: pitch 24 r 5.6 blue on white; red on
 * yellow), panel frames 8 px black, every shape "thick black outline + flat fill", the action burst with stepped
 * hash jitter (+-8 px at 15 fps), radiating action lines, yellow narration boxes. No figures, no specific artwork.
 * Type: Archivo Black caps (balloon lettering), Archivo 800 caps for narration boxes.
 * Motion: each lyric line is a new panel layout (a page cut on the line's entrance) with a speech balloon that
 * pops from its tail; words pop 1.3x -> 1x on their timestamp; choruses swap to jagged shout balloons and speed
 * lines; on downbeats speed lines kick, the dot sun pulses, the shout balloon spikes re-cut.
 * Red word = hero word (the accent meaning).
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const P = { ink: '#141414', paper: '#F3EEDB', white: '#FBF8EE', blue: '#2F5CC8', yellow: '#F7D52C', red: '#D8232A', dred: '#A8161C', skin: '#FAE0CC' };
  const D = 'Archivo Black', U = 'Archivo';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');
  const OUT = 8;            // outline width
  const M0 = 26, GUT = 20;  // page margin and gutter

  // ---------- Ben-Day patterns (tile: 4 corners + centre = 45 deg grid) ----------
  const PAT = {};
  function benday(g, key, bg, dot, pitch, r) {
    if (PAT[key]) return PAT[key];
    const cv = document.createElement('canvas'); cv.width = cv.height = pitch; const x = cv.getContext('2d', { willReadFrequently: true });
    x.fillStyle = bg; x.fillRect(0, 0, pitch, pitch); x.fillStyle = dot;
    for (const [px, py] of [[0, 0], [pitch, 0], [0, pitch], [pitch, pitch], [pitch / 2, pitch / 2]]) { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
    return (PAT[key] = g.createPattern(cv, 'repeat'));
  }
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d', { willReadFrequently: true }), w, h); return cv; }
  // printed paper: faint grain and register specks over everything
  const SPECK = mk(W, H, (x) => { const r = M.rng(4); for (let i = 0; i < 2200; i++) { x.fillStyle = `rgba(40,30,20,${0.04 + r() * 0.1})`; const s = 0.8 + r() * 1.5; x.fillRect(r() * W, r() * H, s, s); } });
  // a dot "sun": halftone radial gradient, dots shrink outward (cached once)
  const SUN = mk(900, 900, (x) => { M.halftone(x, 0, 0, 900, 900, 26, (px, py) => { const d = Math.hypot(px - 450, py - 450) / 450; return d > 1 ? 0 : (1 - d) * 1.05; }, P.yellow); });
  const SUNR = mk(900, 900, (x) => { M.halftone(x, 0, 0, 900, 900, 26, (px, py) => { const d = Math.hypot(px - 450, py - 450) / 450; return d > 1 ? 0 : (1 - d) * 1.05; }, P.red); });

  // ---------- geometry ----------
  function poly(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  function burstPts(cx, cy, rx, ry, n, seed, inner = 0.66, rot = 0) {
    const r = M.rng(seed), pts = [];
    for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n + (r() - 0.5) * 0.12, k = i % 2 ? inner * (0.9 + r() * 0.2) : 0.88 + r() * 0.24; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    return pts;
  }
  // stack text on rows: balanced split of the words into n rows, choosing n for the biggest size that fits maxW x maxH
  // (preset rows win when they already reach `good`); never below lo
  function stack(g, words, maxW, maxH, lo, hi, lh, preset, good) {
    const at = (rows, k) => { const s = Math.min(...rows.map((r) => M.fit(g, r, maxW, { family: D }, lo, hi)), maxH / (rows.length * k)); return { rows, size: Math.max(lo, Math.floor(s)), lh: k }; };
    if (preset) { const r = at(preset, lh); if (r.size >= good) return r; }
    lh = 1.24;   // wide rebalanced rows: extra leading so the tilted, extruded rows never touch
    const ws = words.filter(Boolean), mw = ws.map((w) => M.measure(g, w, { size: 100, family: D })), sp = M.measure(g, ' ', { size: 100, family: D });
    let best = null;
    for (let n = 1; n <= Math.min(6, ws.length); n++) {
      // DP: minimal widest row splitting ws into n rows
      const N = ws.length, wd = (i, j) => { let x = 0; for (let k = i; k < j; k++) x += mw[k] + (k > i ? sp : 0); return x; };
      const dp = Array.from({ length: n + 1 }, () => new Array(N + 1).fill(Infinity)), cut = Array.from({ length: n + 1 }, () => new Array(N + 1).fill(0));
      dp[0][0] = 0;
      for (let r = 1; r <= n; r++) for (let j = r; j <= N; j++) for (let i = r - 1; i < j; i++) { const v = Math.max(dp[r - 1][i], wd(i, j)); if (v < dp[r][j]) { dp[r][j] = v; cut[r][j] = i; } }
      const rows = []; let j = N; for (let r = n; r >= 1; r--) { const i = cut[r][j]; rows.unshift(ws.slice(i, j).join(' ')); j = i; }
      const res = at(rows, lh); if (!best || res.size > best.size + 2) best = res;
    }
    return best || at(preset || [''], lh);
  }
  // narration box text that must fit a width: shrink to lo, then wrap
  function fitLines(g, str, maxW, size, lo = 24) {
    const o = (s) => ({ size: s, family: U, weight: 800, tracking: 0.04 });
    let s = size; while (s > lo && M.measure(g, str, o(s)) > maxW) s -= 2;
    return { s, lines: M.wrap(g, str, maxW, o(s)) };
  }
  const titleText = () => { const t = CUES.find((c) => c.type === 'title' && c.text); return (TL.title || (t && t.text) || (CUES.find((c) => c.type === 'lyric' && c.lines && c.lines[0]) || { lines: [{ text: '' }] }).lines[0].text || '').toUpperCase(); };
  const FACTS = CUES.filter((c) => c.type === 'fact');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const jit = (t, seed, amp) => { const f = Math.floor(t * 15); return [(M.hash(f * 1.3 + seed) - 0.5) * 2 * amp, (M.hash(f * 2.1 + seed + 7) - 0.5) * 2 * amp]; };

  // ---------- panel layouts (page cut per lyric line) ----------
  const iw = W - M0 * 2, ih = H - M0 * 2;
  const LAYOUTS = [
    () => [rect(M0, M0, iw, ih)],
    () => { const a = iw * 0.62; return [rect(M0, M0, a, ih), rect(M0 + a + GUT, M0, iw - a - GUT, (ih - GUT) / 2), rect(M0 + a + GUT, M0 + (ih + GUT) / 2, iw - a - GUT, (ih - GUT) / 2)]; },
    () => { const b = ih * 0.36; return [rect(M0, M0 + b + GUT, iw, ih - b - GUT), rect(M0, M0, iw * 0.4, b), rect(M0 + iw * 0.4 + GUT, M0, iw * 0.6 - GUT, b)]; },
    () => { const x1 = M0 + iw * 0.6, x2 = M0 + iw * 0.44; return [[[M0, M0], [x1, M0], [x2, M0 + ih], [M0, M0 + ih]], [[x1 + GUT, M0], [M0 + iw, M0], [M0 + iw, M0 + ih], [x2 + GUT, M0 + ih]]]; },
    () => { const a = iw * 0.3; return [rect(M0 + a + GUT, M0, iw - a - GUT, ih), rect(M0, M0, a, ih * 0.55), rect(M0, M0 + ih * 0.55 + GUT, a, ih * 0.45 - GUT)]; },
    () => { const y1 = M0 + ih * 0.42, y2 = M0 + ih * 0.58; return [[[M0, y1 + GUT], [M0 + iw, y2 + GUT], [M0 + iw, M0 + ih], [M0, M0 + ih]], [[M0, M0], [M0 + iw, M0], [M0 + iw, y2], [M0, y1]]]; },
  ];
  const FILLS = {
    verse: ['dotsBlue', 'yellowDots', 'speed', 'sun', 'white'],
    pre: ['yellowDots', 'red', 'sunR', 'speed'],
    chorus: ['speedRed', 'yellowDots', 'speed', 'sun', 'red'],
    call: ['rings'],
    bridge: ['blueDots', 'navy', 'speedBlue', 'sun'],
    outro: ['rings', 'speedRed', 'yellowDots', 'red'],
  };
  function fillPanel(g, pts, kind, t, seed, focus) {
    g.save(); poly(g, pts); g.clip();
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const fx = focus ? focus[0] : cx, fy = focus ? focus[1] : cy;
    const dn = M.pulse(t, M.A.downbeats, 5), bt = M.pulse(t, M.A.beats, 8);
    const speed = (bg, line, n) => {
      g.fillStyle = bg; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      g.fillStyle = line; const r = M.rng(seed), rot = (M.lastOf(M.A.downbeats, t) % 7) * 0.03;
      g.beginPath();
      for (let i = 0; i < n; i++) { const a = rot + i / n * TAU + (r() - 0.5) * 0.04, w = 0.008 + r() * 0.018, R0 = 260 + r() * 160 - dn * 60; g.moveTo(fx + Math.cos(a) * R0, fy + Math.sin(a) * R0); g.lineTo(fx + Math.cos(a - w) * 2400, fy + Math.sin(a - w) * 2400); g.lineTo(fx + Math.cos(a + w) * 2400, fy + Math.sin(a + w) * 2400); }
      g.fill();
    };
    switch (kind) {
      case 'dotsBlue': g.fillStyle = benday(g, 'b', P.white, P.blue, 24, 5.6); g.fillRect(x0, y0, x1 - x0, y1 - y0); break;
      case 'blueDots': g.fillStyle = benday(g, 'bd', P.blue, '#4F7BE0', 22, 7); g.fillRect(x0, y0, x1 - x0, y1 - y0); break;
      case 'yellowDots': g.fillStyle = benday(g, 'y', P.yellow, P.red, 28, 4.6); g.fillRect(x0, y0, x1 - x0, y1 - y0); break;
      case 'white': g.fillStyle = benday(g, 'w', P.white, '#E9DFC8', 14, 2.6); g.fillRect(x0, y0, x1 - x0, y1 - y0); break;
      case 'red': g.fillStyle = benday(g, 'r', P.red, P.dred, 20, 6); g.fillRect(x0, y0, x1 - x0, y1 - y0); break;
      case 'navy': g.fillStyle = benday(g, 'n', '#1E3A8A', P.blue, 16, 5); g.fillRect(x0, y0, x1 - x0, y1 - y0); break;
      case 'speed': speed(P.white, P.ink, 64); break;
      case 'speedRed': speed(P.yellow, P.red, 56); break;
      case 'speedBlue': speed(P.blue, P.white, 48); break;
      case 'sun': case 'sunR': {
        g.fillStyle = kind === 'sun' ? benday(g, 'b', P.white, P.blue, 24, 5.6) : benday(g, 'y', P.yellow, P.red, 28, 4.6); g.fillRect(x0, y0, x1 - x0, y1 - y0);
        const R = Math.min(x1 - x0, y1 - y0) * 0.75 * (1 + 0.06 * dn);
        g.drawImage(kind === 'sun' ? SUN : SUNR, fx - R, fy - R, R * 2, R * 2);
        break;
      }
      case 'rings': {
        g.fillStyle = P.yellow; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        const n = 12, step = 120, ph = (M.lastOf(M.A.beats, t) % 2) * step * 0 + bt * 18;
        for (let k = n; k >= 0; k--) { g.fillStyle = k % 2 ? P.red : P.yellow; g.beginPath(); g.arc(fx, fy, Math.max(0, k * step + ph), 0, TAU); g.fill(); }
        break;
      }
    }
    g.restore();
    g.lineWidth = OUT; g.strokeStyle = P.ink; g.lineJoin = 'miter'; poly(g, pts); g.stroke();
  }
  function page(g, layoutIdx, fills, t, seed, focus, o = {}) {
    const L = LAYOUTS[layoutIdx % LAYOUTS.length]();
    L.forEach((pts, i) => fillPanel(g, pts, fills[(i + seed) % fills.length], t, seed * 3 + i, i === 0 ? focus : null));
    return L;
  }

  // ---------- balloons ----------
  // bulging rounded box: sides bow outward a little, like hand-inked balloons
  function balloonPath(g, x, y, w, h, tail) {
    const r = Math.min(h / 2, 130), b = 16;
    g.beginPath();
    g.moveTo(x + r, y);
    g.quadraticCurveTo(x + w / 2, y - b, x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.quadraticCurveTo(x + w + b, y + h / 2, x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    if (tail) {
      const [bx0, bx1, tx, ty] = tail;
      g.lineTo(Math.max(bx0, bx1), y + h + (b * 0.3)); g.quadraticCurveTo((bx1 + tx) / 2, y + h + 20, tx, ty); g.quadraticCurveTo((bx0 + tx) / 2 + 10, y + h + 30, Math.min(bx0, bx1), y + h);
    }
    g.quadraticCurveTo(x + w / 2, y + h + b, x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.quadraticCurveTo(x - b, y + h / 2, x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  }
  function shoutPts(x, y, w, h, seed) {
    // spikes around the box perimeter
    const r = M.rng(seed), pts = [], cx = x + w / 2, cy = y + h / 2, n = 34;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, ca = Math.cos(a), sa = Math.sin(a);
      // ray to rectangle edge
      const k = Math.min(Math.abs((w / 2) / (ca || 1e-6)), Math.abs((h / 2) / (sa || 1e-6)));
      const spike = i % 2 ? 1.0 : 1.0 + (60 + r() * 70) / Math.max(1, k);
      pts.push([cx + ca * k * spike * 1.04, cy + sa * k * spike * 1.04]);
    }
    return pts;
  }

  const LAYC = {};
  function textLay(g, key, words, maxW, maxH, sizes) {
    if (LAYC[key]) return LAYC[key];
    const toks = words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    let best;
    for (const s of sizes) {
      const L = M.layoutWords(g, toks, { size: s, family: D, tracking: 0.0, maxW, lineH: 1.08, align: 'center' });
      const rw = Math.max(...L.map((w) => Math.abs(w.x) + w.width)), wd = Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x));
      best = { L, s, w: wd, h: (L.rows - 1) * s * 1.08 + s * 0.74 };
      if (L.rows <= 3 && best.h <= maxH && wd <= maxW + 1) return (LAYC[key] = best);
      void rw;
    }
    // long lines: allow more rows and smaller lettering (never below 64 px)
    for (let s = sizes[sizes.length - 1] - 8; s >= 64; s -= 8) {
      const L = M.layoutWords(g, toks, { size: s, family: D, tracking: 0.0, maxW, lineH: 1.08, align: 'center' });
      const wd = Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x));
      best = { L, s, w: wd, h: (L.rows - 1) * s * 1.08 + s * 0.74 };
      if (best.h <= maxH && wd <= maxW + 1) break;
    }
    return (LAYC[key] = best);
  }
  function popWords(g, T, ox, oy, t, o = {}) {
    for (const w of T.L) {
      const x = ox + w.x, y = oy + w.y, lt = t - (w.s ?? -9) + 0.06;
      const hero = !o.plain && HERO.test(w.w);
      if (lt < 0) { M.text(g, w.w, x, y, { size: T.s, family: D, color: o.ghost || 'rgba(20,20,20,0.4)' }); continue; }
      const k = 1 + 0.3 * (1 - M.ease.outBack(M.clamp(lt / 0.16)));
      g.save(); g.translate(x + w.width / 2, y - T.s * 0.36); g.scale(k, k);
      M.text(g, w.w, -w.width / 2, T.s * 0.36, { size: T.s, family: D, color: hero ? (o.hero || P.red) : (o.color || P.ink) });
      g.restore();
    }
  }
  // narration box: yellow, black outline, caps
  function narr(g, str, x, y, size, p = 1, o = {}) {
    const s = size, tw = M.measure(g, str, { size: s, family: U, weight: 800, tracking: 0.04 });
    const w = tw + s * 1.1, h = s * 1.7;
    g.save(); g.translate(x, y); g.scale(1, p);
    g.fillStyle = o.bg || P.yellow; g.fillRect(0, 0, w, h); g.lineWidth = 5; g.strokeStyle = P.ink; g.strokeRect(0, 0, w, h);
    M.text(g, str, s * 0.55, h / 2 + s * 0.36, { size: s, family: U, weight: 800, tracking: 0.04, color: o.fg || P.ink });
    g.restore();
    return w;
  }
  // big comic lettering with outline + extruded block shadow
  function letter(g, str, x, y, size, o = {}) {
    const st = { size, family: D, tracking: o.tracking ?? 0.0 };
    const depth = o.depth ?? size * 0.09;
    g.save(); g.lineJoin = 'round';
    for (let k = depth; k > 0; k -= 2) M.text(g, str, x + k, y + k, { ...st, color: o.shadow || P.ink, align: o.align });
    M.text(g, str, x, y, { ...st, color: o.fill || P.yellow, align: o.align, stroke: P.ink, lineWidth: o.line || Math.max(6, size * 0.06) });
    M.text(g, str, x, y, { ...st, color: o.fill || P.yellow, align: o.align });
    g.restore();
  }
  function burst(g, cx, cy, rx, ry, seed, t, o = {}) {
    const [jx, jy] = o.still ? [0, 0] : jit(t, seed, o.jit ?? 6);
    const p = o.p ?? 1;
    g.save();
    if (o.clip) { poly(g, o.clip); g.clip(); } else { g.beginPath(); g.rect(M0 + OUT / 2, M0 + OUT / 2, W - 2 * M0 - OUT, H - 2 * M0 - OUT); g.clip(); }
    // action lines
    g.save(); g.translate(cx + jx, cy + jy); g.scale(p, p);
    g.fillStyle = P.ink;
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.2, l = (0.85 + 0.25 * Math.sin(i * 2 + Math.floor(t * 15))) * 0.32; const r0 = 1.12; poly(g, [[Math.cos(a - 0.03) * rx * r0, Math.sin(a - 0.03) * ry * r0], [Math.cos(a) * rx * (r0 + l), Math.sin(a) * ry * (r0 + l)], [Math.cos(a + 0.03) * rx * r0, Math.sin(a + 0.03) * ry * r0]]); g.fill(); }
    const outer = burstPts(0, 0, rx, ry, 14, seed, 0.72);
    poly(g, outer); g.fillStyle = o.outer || P.white; g.fill(); g.lineWidth = OUT; g.strokeStyle = P.ink; g.lineJoin = 'miter'; g.stroke();
    const inner = burstPts(0, 0, rx * 0.8, ry * 0.8, 12, seed + 5, 0.78, 0.2);
    poly(g, inner); g.fillStyle = o.inner || P.yellow; g.fill(); g.lineWidth = 5; g.stroke();
    g.restore(); g.restore();
  }

  // ---------- section look ----------
  function secOf(cue) { return (cue && cue.section) || 'verse'; }

  window.STYLE = {
    name: 'popart',
    fonts: [`400 100px "${D}"`, `800 30px "${U}"`, `700 30px "${U}"`],
    bg(g, c) {
      g.fillStyle = P.paper; g.fillRect(0, 0, W, H);
      // pages are drawn by cues (each cue owns its panel layout); captions only overlay
      if (c.cue || !MAIN.length) return;
      if (c.t < MAIN[0].t0) { STYLE.cues.title(g, { type: 'title', t0: 0, text: titleText() }, { ...c, lt: 2, dur: 1e9 }); return; }
      const gi = MAIN.filter((q) => q.t1 <= c.t).length;
      page(g, gi % LAYOUTS.length, FILLS.verse, c.t, 7 + gi, [W * 0.5, H * 0.5]);
      const tt = titleText(); if (tt) { const k = fitLines(g, tt, W - MG * 2 - 40, 30); k.lines.forEach((l, i) => narr(g, l, MG, MG + i * k.s * 1.7, k.s)); }
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c;
        const first = cue.t0 < 0.05, LT = first ? lt + 1.2 : lt;
        page(g, 0, first ? ['sun'] : ['navy'], t, 2, [W * 0.5, H * 0.52]);
        const words = String(cue.text || titleText()).toUpperCase().split(/\s+/).filter(Boolean);
        // stack the title on two or three rows (long titles: balanced rows, as many as it takes)
        const preset = words.length <= 2 ? words : words.length === 4 ? [words.slice(0, 2).join(' '), words[2], words[3]] : [words.slice(0, 2).join(' '), words.slice(2).join(' ')];
        const maxW = W - MG * 2 - 120;
        const { rows, size, lh } = stack(g, words, maxW, H - MG * 2 - 230, 72, first ? 250 : 200, 1.02, preset, 130);
        const out = M.ease.inExpo(M.map(lt, dur - 0.25, dur));
        const total = rows.length * size * lh;
        let y = H * 0.5 - total / 2 + size * 0.76;
        // long titles set smaller: a solid ink-outlined plate behind the rows and a heavier outline keep them off the dots
        const plate = size < 130;
        if (plate) {
          const pp = M.ease.outBack(M.clamp((LT - 0.1) / 0.3)) * (1 - out);
          if (pp > 0) {
            const pw2 = Math.min(W - MG * 2 + 40, Math.max(...rows.map((r) => M.measure(g, r, { size, family: D }))) + size * 0.9), ph2 = total + size * 0.5;
            g.save(); g.translate(W / 2, H * 0.5 + size * 0.02); g.scale(pp, pp); g.rotate(-0.04);
            g.fillStyle = P.ink; g.fillRect(-pw2 / 2 + 14, -ph2 / 2 + 14, pw2, ph2);
            g.fillStyle = first ? P.blue : P.red; g.fillRect(-pw2 / 2, -ph2 / 2, pw2, ph2);
            g.lineWidth = OUT; g.strokeStyle = P.ink; g.strokeRect(-pw2 / 2, -ph2 / 2, pw2, ph2);
            g.restore();
          }
        }
        rows.forEach((r, i) => {
          const p = M.ease.outBack(M.clamp((LT - 0.15 - i * 0.12) / 0.3)) * (1 - out);
          if (p <= 0) { y += size * lh; return; }
          const x = W / 2;
          g.save(); g.translate(x, y - size * 0.35); g.scale(p, p); g.rotate(-0.04);
          letter(g, r, 0, size * 0.35, size, { align: 'center', fill: i === rows.length - 1 ? P.yellow : P.white, shadow: P.ink, line: plate ? Math.max(9, size * 0.1) : undefined });
          g.restore();
          y += size * lh;
        });
        const a = M.clamp((LT - 0.1) / 0.2) * (1 - out);
        if (cue.kicker) { const k = fitLines(g, cue.kicker.toUpperCase(), W - MG * 2 - 40, 30); k.lines.forEach((l, i) => narr(g, l, MG, MG + i * k.s * 1.7, k.s, a)); }
        if (cue.sub) {
          const k = fitLines(g, cue.sub.toUpperCase(), W - MG * 2 - 40, 30), n = k.lines.length;
          k.lines.forEach((l, i) => narr(g, l, W / 2 - M.measure(g, l, { size: k.s, family: U, weight: 800, tracking: 0.04 }) / 2 - k.s * 0.55, H - MG - k.s * 1.7 * (n - i), k.s, M.clamp((LT - 0.5) / 0.2) * (1 - out), { bg: P.white }));
        }
      },

      lyric(g, cue, c) {
        const { t } = c;
        const sec = secOf(cue), shout = !!cue.hero;
        // per-line schedule: a balloon pops at S (0.32 s before its line, never before the previous line is nearly done)
        // and the previous balloon is gone before it does, so two balloons never stack
        const SCH = cue.__sch || (cue.__sch = (() => {
          const L = cue.lines, S = L.map((l, k) => k ? Math.min(l.t0 - 0.08, Math.max(l.t0 - 0.32, L[k - 1].t1 - 0.1)) : l.t0 - 0.32);
          return L.map((l, k) => {
            const ex = k + 1 < L.length ? Math.max(S[k] + 0.3, Math.min(l.t1 + 0.12, S[k + 1] - 0.16)) : l.t1 + 0.12;
            // words reveal on their timestamps, compressed when a line's words run past its own end (or the cue's)
            const end = Math.min(l.t1, cue.t1, ex) - 0.2, ws = l.words || [], a = l.t0, z = ws.length ? ws[ws.length - 1].s : a;
            const f = z > end && z > a ? Math.max(0, end - a) / (z - a) : 1;
            return { s: S[k], ex, words: ws.map((w) => ({ ...w, s: w.s == null ? w.s : a + (w.s - a) * f })) };
          });
        })());
        const li = (() => { let k = 0; SCH.forEach((q, i) => { if (q.s <= t) k = i; }); return k; })();
        const balloon = (k, drawPage, pageOnly) => {
          const line = cue.lines[k]; if (!line) return;
          const seed = k + Math.round(cue.t0);
          const cap = capOver(line.t0 - 0.3, line.t1 + 0.3);
          const floor = H - MG - (cap ? 64 + 50 : 0);
          const T = textLay(g, line.text + line.t0 + (cap ? 'c' : '') + shout, SCH[k].words, shout ? 1240 : 1500, (floor - MG) - (shout ? 360 : 220), shout ? [210, 190, 170, 150, 135, 120, 112] : [170, 150, 135, 120, 112]);
          const padX = shout ? 100 : 90, padY = shout ? 80 : 70, inset = shout ? 120 : 0;
          const bw = T.w + padX * 2, bh = T.h + padY * 2;
          const r = M.rng(seed * 7 + 1);
          const bx = M.clamp(W / 2 - bw / 2 + (r() - 0.5) * 260, MG + inset, W - MG - inset - bw);
          const by = M.clamp(MG + inset * 0.7 + (floor - MG - inset * 1.4 - bh - 90) * (0.25 + r() * 0.4), MG + inset * 0.7, floor - bh - 90 - inset * 0.5);
          const tailRight = r() < 0.5;
          if (drawPage) page(g, sec === 'call' ? 0 : (seed * 5 + (shout ? 1 : 0)) % LAYOUTS.length, FILLS[sec] || FILLS.verse, t, seed, [bx + bw * (tailRight ? 0.85 : 0.15), Math.min(H - 120, by + bh + 160)]);
          if (pageOnly) return;
          const S0 = SCH[k].s, exitT = SCH[k].ex;
          if (t < S0 || t > exitT + 0.15) return;
          const pin = M.ease.outBack(M.clamp((t - S0) / 0.24)), pout = M.ease.inExpo(M.map(t, exitT, exitT + 0.15));
          const p = pin * (1 - pout); if (p <= 0.001) return;
          const tx = bx + bw * (tailRight ? 0.78 : 0.22), ty = by + bh + 90;
          g.save(); g.translate(tx, ty); g.scale(p, p); g.translate(-tx, -ty);
          if (shout) {
            const pts = shoutPts(bx, by, bw, bh, seed * 13 + (M.lastOf(M.A.downbeats, t) % 3));
            g.fillStyle = P.white; g.strokeStyle = P.ink; g.lineWidth = OUT; g.lineJoin = 'miter';
            poly(g, [[tx - 50, by + bh - 20], [tx + (tailRight ? 60 : -60), ty + 30], [tx + 40, by + bh - 20]]); g.fill(); g.stroke();
            poly(g, pts); g.fill(); g.stroke();
          } else {
            g.fillStyle = P.white; g.strokeStyle = P.ink; g.lineWidth = OUT; g.lineJoin = 'round';
            const b0 = bx + bw * (tailRight ? 0.66 : 0.24), b1 = b0 + 70;
            balloonPath(g, bx, by, bw, bh, [b0, b1, tx + (tailRight ? 40 : -40), ty]); g.fill(); g.stroke();
          }
          if (pin >= 0.4 && pout <= 0.6) popWords(g, T, bx + bw / 2, by + padY + T.s * 0.74, t);
          g.restore();
        };
        // the page belongs to the current line; the outgoing balloon has shrunk away before the new one pops
        balloon(li, true, true);
        if (li > 0 && t <= SCH[li - 1].ex + 0.15) balloon(li - 1, false, false);
        balloon(li, false, false);
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c;
        const out = M.ease.inExpo(M.map(lt, dur - 0.22, dur));
        const last = FACTS.length > 1 && cue === FACTS[FACTS.length - 1];   // the closing fact (was keyed on the song's time) gets the split page
        page(g, last ? 3 : 0, last ? ['speedRed', 'dotsBlue'] : ['speed'], t, Math.round(cue.t0), [W * 0.38, H * 0.45]);
        const p = M.ease.outBack(M.clamp((lt - 0.05) / 0.3)) * (1 - out);
        const tsz = Math.min(250, M.fit(g, cue.big, 1000, { family: D }, 110, 250));
        const tw = M.measure(g, cue.big, { size: tsz, family: D });
        const rx = Math.max(420, tw * 0.5 + 170), ry = Math.max(250, tsz * 1.0);
        const cx = MG + rx * 0.98, cy = MG + 110 + ry * 0.95;
        burst(g, Math.min(cx, W - MG - rx), cy, rx, ry, 11 + Math.round(cue.t0), t, { p });
        if (p > 0.3) {
          g.save(); g.translate(Math.min(cx, W - MG - rx), cy); g.scale(p, p); g.rotate(-0.05);
          letter(g, cue.big, 0, tsz * 0.36, tsz, { align: 'center', fill: P.red, depth: tsz * 0.07 });
          g.restore();
        }
        const a = M.clamp((lt - 0.3) / 0.15) * (1 - out);
        if (cue.kicker) narr(g, cue.kicker.toUpperCase(), MG, MG, 30, a);
        // label as a narration box, wrapped (lifted above a caption)
        const lift = capOver(cue.t0, cue.t1) ? 74 : 0;
        const lines = cue.label ? M.wrap(g, cue.label.toUpperCase(), 1100, { size: 46, family: U, weight: 800, tracking: 0.04 }) : [];
        let ly = H - MG - lines.length * 80 - (cue.note ? 60 : 0) - lift;
        lines.forEach((l, i) => { narr(g, l, W - MG - M.measure(g, l, { size: 46, family: U, weight: 800, tracking: 0.04 }) - 51, ly + i * 80, 46, M.clamp((lt - 0.4 - i * 0.08) / 0.15) * (1 - out), { bg: i % 2 ? P.yellow : P.white }); });
        if (cue.note) narr(g, cue.note.toUpperCase(), W - MG - M.measure(g, cue.note.toUpperCase(), { size: 28, family: U, weight: 800, tracking: 0.04 }) - 31, H - MG - 48 - lift, 28, M.clamp((lt - 0.6) / 0.15) * (1 - out), { bg: P.blue, fg: P.white });
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        // more than four rapid items: the reveals are compressed into the first 40 % of the cue so every panel gets read
        const z = cue.items.length ? cue.items[cue.items.length - 1].t : cue.t0, span = (cue.t1 - cue.t0) * 0.4;
        const fk = cue.items.length > 4 && z - cue.t0 > span ? span / (z - cue.t0) : 1;
        const IT = cue.items.map((it) => ({ ...it, t: cue.t0 + (it.t - cue.t0) * fk }));
        const i = M.lastOf(IT, t); if (i < 0) return;
        const out = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
        // four-panel grid (Warhol-ish repetition): each panel lights up on its item; 5-6 items use a 3 x 2 grid, more a 4 x 2 / 3 x 3
        const N = cue.items.length, cols = N <= 4 ? 2 : N <= 6 ? 3 : N <= 8 ? 4 : 3, rws = Math.max(2, Math.ceil(N / cols));
        const pw = (iw - GUT * (cols - 1)) / cols, ph = (ih - GUT * (rws - 1)) / rws;
        const fills = ['dotsBlue', 'yellowDots', 'red', 'speed'];
        const cap = capOver(cue.t0, cue.t1);
        IT.forEach((it, k) => {
          const col = k % cols, row = Math.floor(k / cols);
          const px = M0 + col * (pw + GUT), py = M0 + row * (ph + GUT);
          const on = t >= it.t;
          fillPanel(g, rect(px, py, pw, ph), on ? fills[(k + (cols === 3 ? row : 0)) % fills.length] : 'white', t, 40 + k, [px + pw / 2, py + ph / 2]);
          if (!on) return;
          const lt2 = t - it.t, p = M.ease.outBack(M.clamp(lt2 / 0.22)) * (1 - out);
          const big = String(it.big || '');
          let tsz = Math.min(170, M.fit(g, big, pw * 0.74, { family: D }, 60, 170));
          const brx = Math.min(pw * 0.47, M.measure(g, big, { size: tsz, family: D }) * 0.5 + 130);
          // the number stays inside the yellow inner burst (narrow panels: scale it down, never below 60 px)
          const half = M.measure(g, big, { size: tsz, family: D }) * 0.5 + tsz * 0.07; if (half > brx * 0.55) tsz = Math.max(60, Math.floor(tsz * brx * 0.55 / half));
          const cx = px + pw / 2, cy = py + ph / 2 - 30;
          burst(g, cx, cy, brx, ph * 0.4, 60 + k, t, { p, jit: k === i ? 6 : 0, still: k !== i, clip: rect(px + OUT / 2, py + OUT / 2, pw - OUT, ph - OUT) });
          if (p > 0.3) { g.save(); g.translate(cx, cy); g.scale(p, p); g.rotate(-0.05); letter(g, big, 0, tsz * 0.36, tsz, { align: 'center', fill: P.red, depth: tsz * 0.07 }); g.restore(); }
          if (!it.label) return;
          const L = fitLines(g, it.label.toUpperCase(), pw - 80, 34, 24);
          // bottom-row labels move to the panel top when a caption sits on the page bottom
          const ly0 = cap && row === rws - 1 ? py + 30 : py + ph - 100 - (L.lines.length - 1) * L.s * 1.7;
          L.lines.forEach((l, j) => { const lw = M.measure(g, l, { size: L.s, family: U, weight: 800, tracking: 0.04 }) + L.s * 1.1; narr(g, l, cx - lw / 2, ly0 + j * L.s * 1.7, L.s, M.clamp((lt2 - 0.1) / 0.12) * (1 - out), { bg: P.white }); });
        });
        // kicker: on the gutter crossing of a 2 x 2 grid; other grids have no free crossing, so it takes the top-left corner
        if (cue.kicker) { const ks = cue.kicker.toUpperCase(); if (cols === 2) narr(g, ks, W / 2 - M.measure(g, ks, { size: 30, family: U, weight: 800, tracking: 0.04 }) / 2 - 16, H / 2 - 26, 30, M.clamp(lt / 0.15) * (1 - out), { bg: P.white }); else narr(g, ks, M0 + 30, M0 + 30, 30, M.clamp(lt / 0.15) * (1 - out), { bg: P.white }); }
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const p = M.ease.outBack(M.clamp(lt / 0.25)) * (1 - M.ease.inExpo(M.map(lt, dur - 0.2, dur)));
        const L = fitLines(g, String(cue.text || '').toUpperCase(), W - MG * 2 - 40, 32, 24);
        L.lines.forEach((l, i) => narr(g, l, MG, H - MG - 54 - (L.lines.length - 1 - i) * L.s * 1.7, L.s, p));
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        // last page: a wide top panel for the name, two panels below (details | date burst)
        const top = ih * 0.56, lw2 = iw * 0.58;
        const PAN = [rect(M0, M0, iw, top), rect(M0, M0 + top + GUT, lw2, ih - top - GUT), rect(M0 + lw2 + GUT, M0 + top + GUT, iw - lw2 - GUT, ih - top - GUT)];
        const fills = ['red', 'dotsBlue', 'yellowDots'];
        PAN.forEach((pts, i) => fillPanel(g, pts, fills[i], t, 90 + i, i === 0 ? [W / 2, M0 + top * 0.55] : null));
        const txt = String(cue.text || titleText()).toUpperCase();
        const preset = txt.split('|').map((s) => s.trim()).filter(Boolean);
        const { rows: lines, size, lh } = stack(g, txt.replace(/\|/g, ' ').split(/\s+/), W - MG * 2 - 160, top - 160, 70, 190, 1.04, preset, 110);
        let y = M0 + top * 0.5 - (lines.length * size * lh) / 2 + size * 0.76 + 20;
        lines.forEach((l, i) => {
          const p = M.ease.outBack(M.clamp((lt - 0.3 - i * 0.14) / 0.3)); if (p <= 0) { y += size * lh; return; }
          g.save(); g.translate(W / 2, y - size * 0.35); g.scale(p, p); g.rotate(-0.03);
          letter(g, l, 0, size * 0.35, size, { align: 'center', fill: i === lines.length - 1 ? P.yellow : P.white });
          g.restore(); y += size * lh;
        });
        if (cue.kicker) { const k = fitLines(g, cue.kicker.toUpperCase(), W - MG * 2 - 40, 28); k.lines.forEach((l, i) => narr(g, l, MG, MG + i * k.s * 1.7, k.s, M.clamp((lt - 0.8) / 0.2))); }
        if (cue.date) {
          const p = M.ease.outBack(M.clamp((lt - 1.0) / 0.3));
          const parts = cue.date.match(/^(.*?)\s+(\w+\s+\d+,?\s*\d*)$/) || [null, '', cue.date];
          const cx = M0 + lw2 + GUT + (iw - lw2 - GUT) / 2, cy = M0 + top + GUT + (ih - top - GUT) / 2;
          burst(g, cx, cy, 370, 205, 77, t, { p, jit: 4, clip: PAN[2] });
          if (p > 0.3) { g.save(); g.translate(cx, cy); g.scale(p, p); g.rotate(-0.05); const s2 = Math.min(76, M.fit(g, parts[2], 470, { family: D }, 40, 76)); if (parts[1]) { const s1 = Math.min(54, M.fit(g, parts[1], 470, { family: D }, 34, 54)); letter(g, parts[1], 0, -22, s1, { align: 'center', fill: P.white, depth: 5 }); } letter(g, parts[2], 0, parts[1] ? 62 : 26, s2, { align: 'center', fill: P.red, depth: 6 }); g.restore(); }
        }
        const sub = cue.sub ? cue.sub.toUpperCase().split(' · ').flatMap((l) => { const k = fitLines(g, l, lw2 - (MG - M0) - 90, 32, 26); return k.lines.map((x) => [x, k.s]); }) : [];
        const sy = M0 + top + GUT + 50, step = Math.min(74, (ih - top - GUT - 80) / Math.max(1, sub.length));
        sub.forEach(([l, s], i) => narr(g, l, MG + (i % 2) * 30, sy + i * step, Math.min(s, step / 2.1), M.clamp((lt - 1.4 - i * 0.12) / 0.2), { bg: i % 2 ? P.yellow : P.white }));
      },
    },
    post(g, c) {
      g.save(); g.globalAlpha = 0.5; g.drawImage(SPECK, 0, 0); g.restore();
      c.M.grain(g, c.W, c.H, c.frame, 0.04);
    },
  };
})();
