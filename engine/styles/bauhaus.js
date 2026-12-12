/* STYLE: bauhaus — 1923 Bauhaus poster, built from circle, square and triangle on a strict grid.
 * Ported from the huashu-art-motion recipe 12_bauhaus (github.com/alchaincyf/huashu-art-motion, MIT,
 * (c) 2026 alchaincyf): old paper EBE3CF, black 161514, primaries red / blue / yellow, a pointer rod that
 * turns on its hub, a 3x3 colour window that swaps cells on beats, concentric arcs that push out like sound,
 * screen-printed uneven ink on the shapes, a circular-hole transition between grounds.
 * Type: Syne 800 caps for display, Space Grotesk 700 lowercase (Bayer's universal alphabet idea) for lyrics.
 * Motion: modules of the construction frieze assemble one per beat when a cue starts; on every downbeat one
 * state changes (rod steps 22.5 deg, quarter-disc turns 90 deg, triangle flips). Words are laid as a solid
 * bar that collapses to an underline and leaves the word. Yellow block = hero word (the one accent meaning).
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const P = { paper: '#EBE3CF', ink: '#161514', red: '#C42227', blue: '#2A58B4', yellow: '#EFC12F', lblue: '#B9CEE0', grey: '#C6C3BB', cream: '#F2ECDF' };
  const DISP = 'Syne', TXT = 'Space Grotesk';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  // the film's own name: timeline title, else the main title cue (the one with the most words)
  const TITLES = MAIN.filter((c) => c.type === 'title' && String(c.text || '').trim());
  const MAINTITLE = String(TL.title || '').trim() || (TITLES.slice().sort((a, b) => String(b.text).split(' ').length - String(a.text).split(' ').length)[0] || {}).text || '';
  // vertical word in the frieze: last word of the title (was the song's band name); empty -> the bar alone
  const BRAND = String(MAINTITLE).split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).pop()?.replace(/[^\p{L}\p{N}'’-]/gu, '').toLowerCase() || '';
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const FACTS = MAIN.filter((c) => c.type === 'fact'), LASTFACT = FACTS[FACTS.length - 1];
  const DUR = TL.duration || (CUES.length ? Math.max(...CUES.map((c) => c.t1)) : 1);
  // lyric cues without a known section still change ground: cycle through the grounds by order
  const KNOWN = new Set(['verse', 'pre', 'chorus', 'call', 'bridge', 'outro']);
  const ODD = MAIN.filter((c) => c.type === 'lyric' && !KNOWN.has(c.section));

  // ---------- grounds (each text pair >= 4.5:1) ----------
  const MODES = {
    paper: { bg: P.paper, fg: P.ink, ghost: 'rgba(22,21,20,0.30)', hero: P.yellow, heroFg: P.ink, bar: P.ink, shapes: ['red', 'blue', 'yellow', 'ink'] },
    yellow: { bg: P.yellow, fg: P.ink, ghost: 'rgba(22,21,20,0.32)', hero: P.red, heroFg: P.cream, bar: P.ink, shapes: ['red', 'blue', 'cream', 'ink'] },
    ink: { bg: P.ink, fg: P.cream, ghost: 'rgba(242,236,223,0.34)', hero: P.yellow, heroFg: P.ink, bar: P.red, shapes: ['red', 'blue', 'yellow', 'cream'] },
    blue: { bg: P.blue, fg: P.cream, ghost: 'rgba(242,236,223,0.5)', hero: P.yellow, heroFg: P.ink, bar: P.ink, shapes: ['red', 'yellow', 'ink', 'cream'] },
    red: { bg: P.red, fg: P.cream, ghost: 'rgba(242,236,223,0.5)', hero: P.yellow, heroFg: P.ink, bar: P.ink, shapes: ['yellow', 'blue', 'ink', 'cream'] },
  };
  const COL = { red: P.red, blue: P.blue, yellow: P.yellow, ink: P.ink, cream: P.cream, lblue: P.lblue, grey: P.grey };
  function modeOf(cue) {
    if (!cue) return MODES.paper;
    if (cue.type === 'facts') return MODES.ink;
    // the closing fact (the last one, in the second half of the film) sits on yellow
    if (cue.type === 'fact') return cue === LASTFACT && cue.t0 > DUR * 0.5 ? MODES.yellow : MODES.paper;
    if (cue.type === 'cta' || cue.type === 'title') return MODES.paper;
    const s = cue.section;
    if (s === 'pre') return MODES.yellow;
    if (s === 'chorus') return MODES.ink;
    if (s === 'call') return MODES.red;
    if (s === 'bridge') return MODES.blue;
    if (s === 'outro') return MODES.red;
    if (cue.type === 'lyric' && !KNOWN.has(s)) return [MODES.paper, MODES.yellow, MODES.blue, MODES.paper, MODES.red][ODD.indexOf(cue) % 5] || MODES.paper;
    return MODES.paper;
  }
  let K = MODES.paper;

  // ---------- cached textures ----------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d', { willReadFrequently: true }), w, h); return cv; }
  const SMALL_N = mk(240, 135, (x, w, h) => { const r = M.rng(12); const d = x.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() - 0.5) * 120; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); });
  // mottled old paper: two octaves of smoothed noise, multiplied in
  const MOTTLE = mk(W, H, (x) => {
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.globalAlpha = 1; x.drawImage(SMALL_N, 0, 0, W, H);
    x.globalAlpha = 0.5; x.drawImage(SMALL_N, 60, 30, 120, 68, 0, 0, W, H);
  });
  // printed specks and fibres (dark), and screen-print ink voids (light) for the shapes
  const SPECK = mk(W, H, (x) => {
    const r = M.rng(41);
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(30,24,18,${0.06 + r() * 0.16})`; const s = 0.8 + r() * 1.8; x.fillRect(r() * W, r() * H, s, s); }
    for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(80,60,30,0.05)'; x.beginPath(); x.ellipse(r() * W, r() * H, 20 + r() * 80, 10 + r() * 40, r() * 3, 0, TAU); x.fill(); }
  });
  const VOIDS = mk(W, H, (x) => {
    x.imageSmoothingEnabled = true; x.globalAlpha = 0.22; x.globalCompositeOperation = 'source-over';
    // light blotches = ink starved by the screen
    const r = M.rng(77);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(245,238,222,${0.04 + r() * 0.1})`; x.beginPath(); x.ellipse(r() * W, r() * H, 3 + r() * 26, 2 + r() * 10, r() * 3, 0, TAU); x.fill(); }
    x.globalAlpha = 1;
    for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(245,238,222,${0.12 + r() * 0.25})`; const s = 0.7 + r() * 1.5; x.fillRect(r() * W, r() * H, s, s); }
  });
  const LAYER = mk(W, H, () => {});
  const LG = LAYER.getContext('2d');

  // ---------- helpers ----------
  const dbs = () => M.A.downbeats;
  const beatsIn = (a, b) => { const B = M.A.beats; let n = 0; for (const x of B) { if (x >= a && x <= b) n++; if (x > b) break; } return n; };
  const downsSince = (t0, t) => { const D = dbs(); let n = 0; for (const x of D) { if (x > t0 + 0.05 && x <= t) n++; if (x > t) break; } return n; };
  const lastDownSince = (t0, t) => { const D = dbs(); let v = -1; for (const x of D) { if (x > t0 + 0.05 && x <= t) v = x; if (x > t) break; } return v; };
  // eased, stepping value: +step on every downbeat after t0
  function stepped(t0, t, step, dur = 0.24) {
    const D = dbs(); let v = 0;
    for (const x of D) { if (x <= t0 + 0.05) continue; if (x > t) break; v += step * M.ease.outExpo(M.map(t, x, x + dur)); }
    return v;
  }
  function tri(g, x0, y0, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.closePath(); }

  // ---------- the construction frieze: modules that assemble on beats ----------
  const KINDS = ['circle', 'square', 'window', 'tri', 'rod', 'half', 'word', 'dots', 'bars'];
  function modulesFor(zone, seed) {
    const vertical = zone.h > zone.w;
    const long = vertical ? zone.h : zone.w, short = vertical ? zone.w : zone.h;
    const n = Math.max(2, Math.min(6, Math.round(long / short)));
    const r = M.rng(seed * 13 + 5);
    const pool = KINDS.slice(); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    // keep a circle and a square in every frieze
    const pick = ['circle', 'square'];
    for (const k of pool) if (pick.length < n && !pick.includes(k) && (k !== 'word' || vertical)) pick.push(k);
    for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pick[i], pick[j]] = [pick[j], pick[i]]; }
    const gap = 18, size = (long - gap * (n - 1)) / n;
    return pick.map((kind, i) => ({ kind, i, seed: seed * 7 + i, x: vertical ? zone.x : zone.x + i * (size + gap), y: vertical ? zone.y + i * (size + gap) : zone.y, w: vertical ? zone.w : size, h: vertical ? size : zone.h }));
  }
  function shapeCol(i) { return COL[K.shapes[i % K.shapes.length]]; }

  function drawModule(g, m, t, t0, appear, out) {
    const p = M.sp(t - appear, 'snappy') * (1 - out);
    if (p <= 0.001) return;
    const { x, y, w, h } = m, s = Math.min(w, h), cx = x + w / 2, cy = y + h / 2;
    const n = downsSince(t0, t);
    switch (m.kind) {
      case 'circle': {
        const R = s * 0.46 * M.ease.outBack(M.clamp(p)) , beat = M.pulse(t, M.A.beats, 6);
        g.fillStyle = COL[K.shapes[0]]; g.beginPath(); g.arc(cx, cy, Math.max(0, R * (1 + 0.025 * beat)), 0, TAU); g.fill();
        // concentric arcs push outward on beats
        g.strokeStyle = K.fg; g.lineCap = 'butt';
        const bi = M.lastOf(M.A.beats, t), bl = bi >= 0 ? t - M.A.beats[bi] : 9;
        for (let k = 0; k < 3; k++) {
          const rr = R + 18 + k * s * 0.07 + (1 - Math.exp(-bl * 5)) * 8, a = 0.4 + 0.5 * M.e(t - appear, 0.1 + k * 0.05, 0.5);
          g.lineWidth = Math.max(2, s * 0.018); g.beginPath(); g.arc(cx, cy, rr, -a, a); g.stroke();
        }
        break;
      }
      case 'square': {
        const q = s * 0.82, sx = cx - q / 2, sy = cy - q / 2;
        g.fillStyle = COL[K.shapes[1]]; g.fillRect(sx, sy + q * (1 - p), q, q * p);
        // quarter disc in a corner, turns 90 deg per downbeat
        const ang = stepped(t0, t, Math.PI / 2, 0.3);
        g.save(); g.translate(cx, cy); g.rotate(ang);
        g.fillStyle = COL[K.shapes[2]]; g.beginPath(); g.moveTo(-q / 2, -q / 2); g.arc(-q / 2, -q / 2, q * 0.62 * M.e(t - appear, 0.12, 0.45), 0, Math.PI / 2); g.closePath(); g.fill();
        g.restore();
        break;
      }
      case 'tri': {
        const q = s * 0.86, bx = cx - q / 2, by = cy + q / 2;
        const flip = n % 2 ? -1 : 1, f = M.track(t, [[0, 1], ...dbs().filter((d) => d > t0 + 0.05 && d <= t + 0.001).map((d, k) => [d, k % 2 ? 1 : -1])], 0.8, 3);
        g.save(); g.translate(cx, cy); g.scale(f, 1); g.translate(-cx, -cy);
        g.beginPath(); g.rect(x - 10, y - 10, w + 20, h + 20); g.clip();
        const dy = (1 - p) * q;
        g.fillStyle = COL[K.shapes[2]]; tri(g, bx, by + dy, bx + q, by + dy, bx, by - q + dy); g.fill();
        g.fillStyle = K.fg; g.fillRect(bx, by - 14 + dy, q, 14);
        g.restore();
        void flip;
        break;
      }
      case 'window': {
        const gap = s * 0.035, cs = (s * 0.86 - gap * 2) / 3, ox = cx - s * 0.43, oy = cy - s * 0.43;
        const bi = Math.max(0, M.beatIndex(t));
        const pal = K.shapes.concat(['lblue', 'grey']);
        g.fillStyle = K.fg; g.fillRect(ox - gap, oy - gap, s * 0.86 + gap * 2, (s * 0.86 + gap * 2) * Math.min(1, p * 1.4));
        for (let k = 0; k < 9; k++) {
          const i = k % 3, j = Math.floor(k / 3), pk = M.sp(t - appear - k * 0.03, 'snappy') * (1 - out);
          const sw = M.hash(m.seed + k * 3.1) * 9 | 0, live = (bi + 2 * sw) % 9 < 6 && k !== 4;
          const ci = live ? (Math.floor((bi + sw) / 2) + k) % pal.length : (k === 4 ? -1 : k % pal.length);
          g.fillStyle = ci < 0 ? K.bg : COL[pal[ci]] || COL[pal[0]];
          const ccx = ox + i * (cs + gap) + cs / 2, ccy = oy + j * (cs + gap) + cs / 2, z = cs * pk;
          g.fillRect(ccx - z / 2, ccy - z / 2, z, z);
        }
        break;
      }
      case 'rod': {
        // pointer rod turning on a hub (recipe: 28 deg -> 49.5 deg ease-out, here one step per downbeat)
        const ang = -0.9 + stepped(t0, t, Math.PI / 8, 0.22) + (1 - p) * -1.2;
        const L = s * 0.62;
        g.save(); g.translate(cx, cy); g.rotate(ang);
        g.fillStyle = K.fg; g.fillRect(-L * 0.35, -s * 0.03, L * 1.3 * p, s * 0.06);
        g.fillStyle = COL[K.shapes[0]]; g.fillRect(-L * 0.35, -s * 0.11, L * 0.5 * p, s * 0.035);
        g.restore();
        g.fillStyle = K.fg; g.beginPath(); g.arc(cx, cy, s * 0.09 * p, 0, TAU); g.fill();
        g.fillStyle = K.bg; g.beginPath(); g.arc(cx, cy, s * 0.035 * p, 0, TAU); g.fill();
        // the thin parallel guide
        g.strokeStyle = K.fg; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 6, y + h - 6); g.lineTo(x + 6 + (w - 12) * p, y + h - 6 - (h - 12) * p); g.stroke();
        break;
      }
      case 'half': {
        const R = s * 0.42, ang = stepped(t0, t, Math.PI, 0.32);
        g.save(); g.translate(cx, cy); g.rotate(ang); g.scale(p, p);
        g.fillStyle = COL[K.shapes[3]]; g.beginPath(); g.arc(0, 0, R, Math.PI, TAU); g.closePath(); g.fill();
        g.fillStyle = COL[K.shapes[0]]; g.beginPath(); g.arc(0, R * 0.04, R * 0.62, 0, Math.PI); g.closePath(); g.fill();
        g.restore();
        break;
      }
      case 'word': {
        // vertical type, read bottom to top, scaled to the module height (recipe: rotated "bauhaus" 820 px)
        const bw = Math.min(w * 0.4, s * 0.34);
        g.fillStyle = K.fg; g.fillRect(cx - bw / 2, y + h * (1 - p), bw, h * p);
        g.save(); g.beginPath(); g.rect(cx - bw / 2, y, bw, h); g.clip();
        g.translate(cx + bw * 0.3, y + h - 12); g.rotate(-Math.PI / 2);
        const fs = BRAND ? Math.min(bw * 0.86, M.fit(g, BRAND, h - 24, { family: DISP, weight: 800, tracking: -0.02 }, 20, 400)) : 0;
        if (BRAND) M.text(g, BRAND, (1 - p) * -h, 0, { size: fs, family: DISP, weight: 800, tracking: -0.02, color: K.bg });
        g.restore();
        break;
      }
      case 'bars': {
        // three bars of stepped length, the middle one slides to a new length on every downbeat
        const bh = s * 0.16, gap = s * 0.1, L0 = w * 0.84, y0 = cy - (bh * 3 + gap * 2) / 2;
        const lens = [1, 0.62, 0.8], cols = [K.fg, COL[K.shapes[0]], COL[K.shapes[1]]];
        for (let k = 0; k < 3; k++) {
          const pk = M.sp(t - appear - k * 0.06, 'snappy') * (1 - out);
          let L = lens[k];
          if (k === 1) { const ld = lastDownSince(t0, t), v = (j) => 0.4 + 0.55 * M.hash(j * 1.7 + m.seed); L = n ? M.lerp(v(n - 1), v(n), M.ease.outExpo(M.map(t, ld, ld + 0.25))) : v(0); }
          g.fillStyle = cols[k]; g.fillRect(x + w * 0.08, y0 + k * (bh + gap), L0 * L * pk, bh);
        }
        break;
      }
      case 'dots': {
        const nD = 4, gap = s * 0.04, R0 = s * 0.2;
        let yy = y + h * 0.5 - (nD - 1) * 0;
        for (let k = 0; k < nD; k++) {
          const R = R0 * (1 - k * 0.18), bi = M.beatIndex(t), on = ((bi % nD) + nD) % nD === k ? M.pulse(t, M.A.beats, 9) : 0;
          const xx = x + w * 0.12 + R + k * (R0 * 2 + gap) * 0.88;
          const pk = M.sp(t - appear - k * 0.05, 'snappy') * (1 - out);
          g.fillStyle = COL[K.shapes[k % 4]];
          g.beginPath(); g.arc(Math.min(xx, x + w - R), yy - on * s * 0.08, R * pk, 0, TAU); g.fill();
        }
        g.fillStyle = K.fg; g.fillRect(x + w * 0.06, yy + R0 + 10, (w * 0.88) * p, 10);
        break;
      }
    }
  }

  // draw a frieze into the layer, with assembly + exit, then print it with uneven ink
  function frieze(g, zone, seed, t, t0, t1, o = {}) {
    const mods = modulesFor(zone, seed);
    const B = M.A.beats, first = B.findIndex((b) => b >= t0 - 0.02);
    const out = M.ease.inExpo(M.map(t, t1 - 0.22, t1));
    const snap = (x) => { const i = M.lastOf(B, x + 0.12); return i >= 0 ? B[i] : x; };
    for (const m of mods) {
      const order = o.order ? o.order(m.i) : m.i;
      const appear = (o.instant ? t0 - 2 : o.clock ? t0 + 0.1 + order * 0.16 : (first >= 0 && B[first + order] !== undefined ? B[first + order] - 0.04 : t0 + order * 0.4));
      // swaps: on each new lyric line one module trades its motif for another (something new every line)
      const hist = [{ at: appear, kind: m.kind }];
      (o.swaps || []).forEach((ts, k) => {
        if (k === 0) return;
        if ((k * 3 + seed) % mods.length !== m.i) return;
        const used = new Set(mods.map((q) => q.kind)); const pool = KINDS.filter((q) => !used.has(q) && (q !== 'word' || mods[0].h > mods[0].w * 1.2));
        hist.push({ at: snap(ts) - 0.02, kind: pool[(k * 5 + seed) % pool.length] });
      });
      let h = 0; for (let k = 0; k < hist.length; k++) if (hist[k].at <= t) h = k;
      const cur = hist[h], nxt = hist[h + 1];
      const xo = nxt ? M.ease.inExpo(M.map(t, nxt.at - 0.16, nxt.at)) : 0;
      drawModule(g, { ...m, kind: cur.kind, seed: m.seed + h * 11 }, t, t0, cur.at, Math.max(out, xo));
    }
    // ground rule and a thin construction diagonal
    if (!o.noRule) {
      const gp = (o.instant ? 1 : M.e(t, t0, t0 + 0.6, M.ease.outQuint)) * (1 - out);
      g.fillStyle = K.fg;
      if (zone.h > zone.w) g.fillRect(zone.x - 30, zone.y, 12, zone.h * gp);
      else g.fillRect(zone.x, zone.y + zone.h + 22, zone.w * gp, 12);
    }
  }
  function printLayer(g, fn) {
    LG.setTransform(1, 0, 0, 1, 0, 0); LG.globalCompositeOperation = 'source-over'; LG.globalAlpha = 1;
    LG.clearRect(0, 0, W, H);
    fn(LG);
    LG.globalCompositeOperation = 'source-atop'; LG.drawImage(VOIDS, 0, 0);
    LG.globalCompositeOperation = 'source-over';
    g.drawImage(LAYER, 0, 0);
  }

  // ---------- lyric layout ----------
  const LAYC = {};
  function lay(g, line, maxW, maxH, sizes, o) {
    const key = line.text + '|' + maxW + '|' + maxH + '|' + (o.key || '');
    if (LAYC[key]) return LAYC[key];
    const words = line.words.map((w) => ({ ...w, w: o.lower ? w.w.toLowerCase() : w.w }));
    let best = null;
    for (const s of sizes) {
      const L = M.layoutWords(g, words, { size: s, family: o.family, weight: o.weight, tracking: o.tracking, maxW, lineH: o.lineH });
      const right = Math.max(...L.map((w) => w.x + w.width));
      best = { L, size: s, h: (L.rows - 1) * s * o.lineH + s * 0.78, rows: L.rows };
      if (L.rows <= (o.maxRows || 3) && right <= maxW && best.h <= maxH) break;
    }
    return (LAYC[key] = best);
  }
  const LOPT = { family: TXT, weight: 700, tracking: -0.035, lineH: 1.0, lower: true, maxRows: 3 };
  const SIZES = [200, 180, 160, 145, 132, 120, 112];
  const SIZES_HERO = [230, 210, 190, 170, 150, 135, 120, 112];
  // where text sits for a lyric cue: 'bottom' (frieze on top) or 'top' (frieze below)
  function lyricPlan(g, cue) {
    if (cue._plan) return cue._plan;
    const top = cue.section === 'bridge' || cue.section === 'call';
    const cap = capOver(cue.t0, cue.t1);
    const floor = H - MG - (cap ? 64 + 46 : 0);
    const maxH = top ? 400 : 420;
    let hmax = 0;
    const lines = cue.lines.map((l) => { const r = lay(g, l, W - MG * 2, maxH, cue.hero ? SIZES_HERO : SIZES, LOPT); hmax = Math.max(hmax, r.h); return r; });
    let zone;
    if (top) zone = { x: MG, y: MG + hmax + 70 + 30, w: W - MG * 2, h: floor - (MG + hmax + 100) - 34 };
    else zone = { x: MG, y: MG, w: W - MG * 2, h: floor - hmax - MG - 70 - 34 - 20 };
    zone.h = Math.max(150, Math.min(zone.h, 420));
    if (!top) { /* keep frieze top-anchored */ } else zone.y = Math.min(zone.y, floor - zone.h - 34);
    return (cue._plan = { top, floor, lines, zone, hmax });
  }

  // a word: bar wipes in, collapses to an underline and leaves the word
  function word(g, w, x, y, size, t, nextS, isLast, lineEnd) {
    const lt = t - w.s + 0.06;
    const hero = HERO.test(w.w);
    M.text(g, w.w, x, y, { size, family: TXT, weight: 700, tracking: -0.035, color: K.ghost });
    if (lt < 0) return;
    const wp = M.e(lt, 0, 0.07, M.ease.outQuint), cp = M.e(lt, 0.03, 0.2, M.ease.outQuint);
    const asc = size * 0.74, desc = size * 0.24;
    const top = y - asc, full = asc + desc;
    if (hero) {
      g.fillStyle = K.hero; g.fillRect(x - size * 0.08, top - size * 0.06, (w.width + size * 0.16) * wp, full + size * 0.1);
      if (wp > 0.6) M.text(g, w.w, x, y, { size, family: TXT, weight: 700, tracking: -0.035, color: K.heroFg });
      return;
    }
    if (cp > 0.02) M.text(g, w.w, x, y, { size, family: TXT, weight: 700, tracking: -0.035, color: K.fg });
    // the bar
    const active = t < (nextS ?? lineEnd) - 0.06;
    const ulH = Math.max(8, size * 0.06);
    const bh = M.lerp(full, ulH, cp), by = M.lerp(top, y + desc * 0.55, cp);
    let bw = (w.width) * wp;
    if (!active) bw *= 1 - M.e(t, (nextS ?? lineEnd) - 0.06, (nextS ?? lineEnd) + 0.12, M.ease.inExpo);
    if (bw > 0.5) { g.fillStyle = K.bar; g.fillRect(x, by, bw, bh); }
  }

  function drawLine(g, R, line, x0, yTop, t, enterT, exitT) {
    const size = R.size, base = yTop + size * 0.78;
    const ex = M.ease.inExpo(M.map(t, exitT, exitT + 0.2));
    const en = M.sp(t - enterT, 'snappy');
    R.L.forEach((w, i) => {
      const x = x0 + w.x, y = base + w.y;
      g.save();
      g.beginPath(); g.rect(x - size * 0.12, y - size * 0.92, w.width + size * 0.3, size * 1.22); g.clip();
      g.translate(0, (1 - en) * size * 0.9 - ex * size * 1.1);
      const nx = R.L[i + 1];
      word(g, w, x, y, size, t, nx ? nx.s : null, !nx, line.t1);
      g.restore();
    });
  }

  // ---------- text helpers ----------
  function kicker(g, str, x, y, a, col) {
    g.globalAlpha = a;
    g.fillStyle = P.red; g.beginPath(); g.arc(x + 12, y - 10, 12, 0, TAU); g.fill();
    M.text(g, str.toUpperCase(), x + 38, y, { size: 26, family: TXT, weight: 700, tracking: 0.14, color: col || K.fg });
    g.globalAlpha = 1;
  }
  function stackFit(g, words, maxW, maxH, fam, wt, tr) {
    let sizes = words.map((w) => M.fit(g, w, maxW, { family: fam, weight: wt, tracking: tr }, 60, 300));
    const tot = sizes.reduce((a, s) => a + s * 0.86, 0);
    if (tot > maxH) sizes = sizes.map((s) => s * maxH / tot);
    return sizes;
  }

  // ---------- caption-aware fixed zones for non-lyric cues ----------
  const RIGHT = { x: 96 + 8 * 144 + 30, y: MG, w: W - MG - (96 + 8 * 144 + 30), h: H - MG * 2 };

  // no main cue (before the first cue, in gaps, after the last): never an empty ground.
  // Before the first cue the film's title card is already standing; elsewhere a held frieze band.
  function idle(g, t, c) {
    let prev = -Infinity, next = Infinity;
    for (const q of MAIN) { if (q.t1 <= t + 1e-6) prev = Math.max(prev, q.t1); if (q.t0 > t) next = Math.min(next, q.t0); }
    if (prev === -Infinity && MAINTITLE) {
      const t1 = next === Infinity ? DUR : next;
      window.STYLE.cues.title(g, { type: 'title', text: MAINTITLE.toUpperCase(), t0: -2, t1 }, { ...c, lt: t + 2, dur: t1 + 3.3 });   // title() times the letter exit on its own clock; this lands it at t1 - 0.25
      return;
    }
    const t0 = prev === -Infinity ? -2 : prev, t1 = next === Infinity ? DUR + 10 : next;
    const band = { x: MG, y: H / 2 - 130, w: W - MG * 2, h: 260 };
    printLayer(g, (x) => frieze(x, band, 50 + Math.round(t0), t, t0, t1, { instant: t0 < 0, clock: true }));   // gaps may have no beats: assemble on a fixed clock
  }

  window.STYLE = {
    name: 'bauhaus',
    fonts: [`800 100px "${DISP}"`, `700 100px "${TXT}"`, `500 30px "${TXT}"`, `600 30px "${TXT}"`],
    bg(g, c) {
      const { t } = c;
      const cue = c.cue;
      K = modeOf(cue);
      // circular-hole transition from the previous ground (recipe: circle-hole wipe, 0.2 s; here 0.45 s)
      const idx = cue ? MAIN.indexOf(cue) : -1, prev = idx > 0 ? modeOf(MAIN[idx - 1]) : K;
      const lt = cue ? t - cue.t0 : 9;
      if (prev.bg !== K.bg && lt < 0.5) {
        g.fillStyle = prev.bg; g.fillRect(0, 0, W, H);
        const u = M.ease.outQuint(M.map(lt, 0, 0.45));
        g.fillStyle = K.bg; g.beginPath(); g.arc(W * 0.7, H * 0.32, u * 2300, 0, TAU); g.fill();
      } else { g.fillStyle = K.bg; g.fillRect(0, 0, W, H); }
      // old paper: mottled, multiplied
      g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = K === MODES.ink ? 0.25 : 0.16; g.drawImage(MOTTLE, 0, 0); g.restore();
      // chorus: a giant red disc behind the text, breathing on downbeats, plus a thin diagonal
      const sec = cue && cue.section;
      if (cue && cue.type === 'lyric' && (sec === 'chorus' || sec === 'outro')) {
        const d = c.down, R = 430 * (1 + 0.03 * d) * M.e(lt, 0, 0.6, M.ease.outBack);
        printLayer(g, (x) => {
          x.fillStyle = sec === 'chorus' ? P.red : P.blue; x.beginPath(); x.arc(W * 0.8, H * 0.87, R, 0, TAU); x.fill();
          if (sec === 'chorus') { x.fillStyle = P.blue; const q = 330 * M.e(lt, 0.2, 0.8, M.ease.outQuint), ang = stepped(cue.t0, t, Math.PI / 4, 0.3); x.save(); x.translate(W * 0.8 - 430, H * 0.87); x.rotate(ang); x.fillRect(-q / 2, -q / 2, q, q); x.restore(); }
        });
      }
      g.strokeStyle = K.fg; g.globalAlpha = 0.35; g.lineWidth = 2;
      g.beginPath(); g.moveTo(40, 170); g.lineTo(W - 20, 840); g.stroke(); g.globalAlpha = 1;
      if (!cue) idle(g, t, c);
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c;
        const first = cue.t0 < 0.05, LT = first ? lt + 1.4 : lt, T0 = first ? cue.t0 - 1.4 : cue.t0;
        printLayer(g, (x) => frieze(x, RIGHT, 1 + Math.round(cue.t0), t, T0, cue.t1, { instant: first }));
        const maxW = RIGHT.x - MG - 80;
        let words = String(cue.text || '').toUpperCase().split(' ').filter(Boolean);   // display face in caps: its lowercase reads poorly
        let sizes = stackFit(g, words, maxW, 560, DISP, 800, -0.03);
        // long titles: one word per row gets too small, so wrap into rows at one size instead
        if (words.length > 5 || Math.min(...sizes) < 80) {
          const o = { family: DISP, weight: 800, tracking: -0.03 };
          let rows = words, s = 64;
          for (let z = 220; z >= 64; z -= 6) { rows = M.wrap(g, words.join(' '), maxW, { ...o, size: z }); s = z; if (rows.length * z * 0.88 <= 560 && rows.every((r) => M.measure(g, r, { ...o, size: z }) <= maxW)) break; }
          words = rows; sizes = rows.map((r) => Math.min(s, M.fit(g, r, maxW, o, 20, 600)));
        }
        if (!words.length) return;
        const total = sizes.reduce((a, s) => a + s * 0.88, 0);
        let y = MG + 150 + (560 - total) / 2 + sizes[0] * 0.74;
        const out = dur - 0.3;
        words.forEach((w, i) => {
          // a big first glyph with a negative side bearing (A, J, V...) must not poke past the margin
          g.font = M.font(sizes[i], DISP, 800); const bbL = g.measureText(w[0] || '').actualBoundingBoxLeft || 0;
          const tx = MG - 4 + Math.max(0, bbL + sizes[i] * 0.015);
          M.letters(g, w, tx, y, LT - 0.15 - i * 0.12, { size: sizes[i], family: DISP, weight: 800, color: i === words.length - 1 ? P.red : K.fg, stagger: 0.025, out: out - i * 0.03, tracking: -0.03 });
          y += sizes[i] * 0.12 + (sizes[i + 1] || 0) * 0.76;
        });
        if (cue.kicker) { kicker(g, cue.kicker, MG, MG + 26, M.e(LT, 0.1, 0.5) * (1 - M.map(lt, out, out + 0.2))); }
        if (cue.sub) {
          const a = M.e(LT, 0.6, 1.0) * (1 - M.map(lt, out, out + 0.2));
          const sl = M.wrap(g, cue.sub, maxW, { size: 36, family: TXT, weight: 600 }).slice(0, 3);
          const yb = H - MG - 8 - (capOver(cue.t0, cue.t1) ? 110 : 0) - (sl.length - 1) * 46;
          g.globalAlpha = a; g.fillStyle = K.fg; g.fillRect(MG, yb - 62, 64, 10);
          sl.forEach((l, i) => M.text(g, l, MG, yb + i * 46, { size: 36, family: TXT, weight: 600, color: K.fg })); g.globalAlpha = 1;
        }
      },

      lyric(g, cue, c) {
        const { t } = c;
        const plan = lyricPlan(g, cue);
        // frieze assembles at cue start; a new seed on every line keeps it moving
        const li = (() => { let k = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.32 <= t) k = i; }); return k; })();
        printLayer(g, (x) => frieze(x, plan.zone, 31 + cue.lines.length + Math.round(cue.t0), t, cue.t0, cue.t1, { swaps: cue.lines.map((l) => l.t0) }));
        for (const k of [li - 1, li]) {
          const line = cue.lines[k]; if (!line) continue;
          const next = cue.lines[k + 1];
          const exitT = Math.min(line.t1 + 0.12, next ? next.t0 - 0.3 : Infinity);
          if (t < line.t0 - 0.32 || t > exitT + 0.22) continue;
          const R = plan.lines[k];
          const yTop = plan.top ? MG + 20 : plan.floor - R.h - R.size * 0.2;
          const pv = cue.lines[k - 1], pEx = pv ? Math.min(pv.t1 + 0.12, line.t0 - 0.3) + 0.16 : -9;
          if (t < pEx) continue;
          drawLine(g, R, line, MG, yTop, t, Math.max(line.t0 - 0.3, pEx), exitT);
        }
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c;
        printLayer(g, (x) => frieze(x, RIGHT, 7 + Math.round(cue.t0), t, cue.t0, cue.t1));
        const out = M.ease.inExpo(M.map(lt, dur - 0.25, dur));
        const maxW = RIGHT.x - MG - 90;
        const size = Math.min(M.fit(g, cue.big, maxW, { family: DISP, weight: 800, tracking: -0.03 }, 72, 300), 300);
        const bw = M.measure(g, cue.big, { size, family: DISP, weight: 800, tracking: -0.03 });
        const yB = MG + 170 + size * 0.74;
        // yellow band from the left edge (paper) / red band (yellow ground) behind the big claim
        const sw = M.e(lt, 0, 0.4, M.ease.outQuint) * (1 - out);
        g.fillStyle = K === MODES.yellow ? P.cream : P.yellow; g.fillRect(0, yB - size * 0.8, (MG + bw + 40) * sw, size * 0.98);
        g.fillStyle = K.fg; g.fillRect(0, yB + size * 0.18, (MG + bw + 40) * sw, 12);
        M.letters(g, cue.big, MG, yB, lt - 0.08, { size, family: DISP, weight: 800, color: P.ink, stagger: 0.035, tracking: -0.03, out: dur - 0.3 });
        const a = M.e(lt, 0.3, 0.7) * (1 - out);
        if (cue.kicker) kicker(g, cue.kicker, MG, MG + 90, a);
        g.globalAlpha = a;
        const lines = cue.label ? M.wrap(g, cue.label, maxW - 40, { size: 60, family: TXT, weight: 700 }) : [];
        const ly = yB + size * 0.18 + 120;
        lines.forEach((l, i) => M.text(g, l, MG, ly + i * 70 + (1 - M.sp(lt - 0.3 - i * 0.06)) * 30, { size: 60, family: TXT, weight: 700, tracking: -0.02, color: K.fg }));
        if (cue.note) M.text(g, cue.note, MG, ly + lines.length * 70 + 16, { size: 32, family: TXT, weight: 500, color: K.fg });
        g.globalAlpha = 1;
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        const i = M.lastOf(cue.items, t); if (i < 0) return;
        const it = cue.items[i], ilt = t - it.t;
        const out = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
        // one module per item, each slams in on its own time: circle, square, triangle, half
        const n = cue.items.length, gap = 40, s = Math.min(250, (W - MG * 2 - gap * (n - 1)) / n), x0 = MG, y0 = MG + 70;
        const lift = capOver(cue.t0, cue.t1) ? 100 : 0;
        const shapes = ['circle', 'square', 'tri', 'half'], cols = [P.red, P.blue, P.yellow, P.cream];
        printLayer(g, (x) => {
          cue.items.forEach((itm, k) => {
            const p = M.e(t, itm.t - 0.04, itm.t + 0.2, M.ease.outBack) * (1 - out); if (p <= 0) return;
            const cx = x0 + k * (s + gap) + s / 2, cy = y0 + s / 2, on = k === i;
            x.globalAlpha = 1;
            x.fillStyle = cols[k % 4];
            x.save(); x.translate(cx, cy); x.scale(p, p);
            const sh = shapes[k % 4];
            if (sh === 'circle') { x.beginPath(); x.arc(0, 0, s / 2, 0, TAU); x.fill(); }
            else if (sh === 'square') x.fillRect(-s / 2, -s / 2, s, s);
            else if (sh === 'tri') { tri(x, -s / 2, s / 2, s / 2, s / 2, -s / 2, -s / 2); x.fill(); }
            else { x.beginPath(); x.arc(0, s * 0.1, s / 2, Math.PI, TAU); x.closePath(); x.fill(); }
            x.restore(); x.globalAlpha = 1;
            if (on) { x.strokeStyle = P.cream; x.lineWidth = 8; x.strokeRect(cx - s / 2 - 22, cy - s / 2 - 22, s + 44, s + 44); }
          });
          // rod pointing at the active item
          const tx = x0 + M.track(t, cue.items.map((itm, k) => [itm.t, k * (s + gap) + s / 2]), 0.8, 3.2);
          x.fillStyle = P.cream; x.fillRect(x0, y0 + s + 34, (n * (s + gap) - gap) * M.e(lt, 0, 0.4), 10);
          x.fillStyle = P.yellow; x.beginPath(); x.arc(tx, y0 + s + 39, 22, 0, TAU); x.fill();
        });
        if (cue.kicker) {
          const kw = 38 + M.measure(g, cue.kicker.toUpperCase(), { size: 26, family: TXT, weight: 700, tracking: 0.14 });
          kicker(g, cue.kicker, Math.max(MG, Math.min(W - MG - 330, W - MG - kw)), MG + 26, M.e(lt, 0.05, 0.3) * (1 - out));
        }
        const size = Math.min(250, M.fit(g, it.big, W - MG * 2, { family: DISP, weight: 800, tracking: -0.03 }, 72, 250));
        const by = H - MG - 120 - lift;
        const pp = M.sp(ilt, 'snappy');
        g.save(); g.beginPath(); g.rect(0, by - size * 0.95, W, size * 1.2); g.clip();
        M.text(g, it.big, MG, by + (1 - pp) * size, { size, family: DISP, weight: 800, tracking: -0.03, color: P.cream });
        g.restore();
        g.globalAlpha = M.e(ilt, 0.08, 0.3) * (1 - out);
        if (it.label) M.text(g, String(it.label).toLowerCase(), MG, H - MG - 28 - lift, { size: 56, family: TXT, weight: 700, tracking: -0.02, color: P.yellow });
        g.globalAlpha = 1;
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const p = M.sp(lt, 'panel') * (1 - M.ease.inExpo(M.map(lt, dur - 0.25, dur)));
        const dark = K === MODES.paper || K === MODES.yellow;
        const bg = dark ? P.ink : P.cream, fg = dark ? P.cream : P.ink;
        const tw = M.measure(g, cue.text, { size: 32, family: TXT, weight: 600 });
        const w = tw + 64 + 56, y = H - MG - 64;
        g.fillStyle = bg; g.fillRect(MG, y, w * p, 64);
        g.fillStyle = K === MODES.red ? P.yellow : P.red; g.beginPath(); g.arc(MG + 32, y + 32, 15 * M.e(lt, 0.1, 0.35, M.ease.outBack), 0, TAU); g.fill();
        g.save(); g.beginPath(); g.rect(MG, y, w * p, 64); g.clip();
        M.text(g, cue.text, MG + 64, y + 43, { size: 32, family: TXT, weight: 600, color: fg });
        g.restore();
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        // no end-card text: fall back to the film's own title
        // the display face is set in caps (its lowercase reads poorly), like the opening title
        let lines = String(cue.text || MAINTITLE || '').split('|').map((s) => s.trim().toUpperCase()).filter(Boolean);
        const maxW = W - MG * 2, CO = { family: DISP, weight: 800, tracking: -0.03 };
        const subN = cue.sub ? Math.min(3, M.wrap(g, cue.sub, maxW, { size: 34, family: TXT, weight: 600 }).length) : 0;
        // headline size for a frieze band of height bh: room below the band, above the date pill and sub lines
        const sizeFor = (bh) => {
          const roomH = (H - MG) - (MG + 70 + bh + 56) - (cue.date ? 140 : 0) - (subN ? 30 + subN * 46 : 0);
          let size = lines.length ? Math.min(...lines.map((l) => M.fit(g, l, maxW, CO, 70, 165))) : 70;
          // a short or long headline below full size: wrap at one size, the biggest whose rows fit the room (never below 64)
          if (size < 165) {
            for (let z = 165; z >= 64; z -= 4) {
              const rows = lines.flatMap((l) => M.wrap(g, l, maxW, { ...CO, size: z }));
              if (rows.length * z * 0.98 <= roomH && rows.every((r) => M.measure(g, r, { ...CO, size: z }) <= maxW)) { size = Math.max(size, z); break; }
            }
          }
          return size;
        };
        let bandH = 200, size = sizeFor(200);
        if (size < 110) { bandH = 120; size = sizeFor(120); }   // long headline: a slimmer frieze gives the words the room
        const band = { x: MG, y: MG + 70, w: W - MG * 2, h: bandH };
        printLayer(g, (x) => frieze(x, band, 99, t, cue.t0, cue.t1 + 10));
        lines = lines.flatMap((l) => M.measure(g, l, { ...CO, size }) > maxW ? M.wrap(g, l, maxW, { ...CO, size }) : [l]);
        let y = band.y + band.h + 56 + size * 0.75;
        lines.forEach((l, i) => { M.letters(g, l, MG - 3, y, lt - 0.3 - i * 0.12, { size, family: DISP, weight: 800, color: i === lines.length - 1 ? P.red : K.fg, stagger: 0.02, tracking: -0.03 }); y += size * 0.98; });
        y -= size * 0.98;
        const a = M.e(lt, 0.9, 1.4);
        if (cue.kicker) kicker(g, cue.kicker, MG, MG + 26, a);
        let yy = y + 40;
        if (cue.date) {
          const ds = 60, dw = M.measure(g, cue.date, { size: ds, family: DISP, weight: 800, tracking: -0.02 }) + 70;
          const dp = M.e(lt, 1.0, 1.5, M.ease.outQuint);
          g.fillStyle = P.yellow; g.fillRect(MG, yy, dw * dp, 100);
          g.fillStyle = P.ink; g.beginPath(); g.arc(MG + dw * dp, yy + 50, 50 * dp, -Math.PI / 2, Math.PI / 2); g.fill();
          g.save(); g.beginPath(); g.rect(MG, yy, dw * dp, 100); g.clip();
          M.text(g, cue.date, MG + 34, yy + 72, { size: ds, family: DISP, weight: 800, tracking: -0.02, color: P.ink });
          g.restore();
          yy += 100;
        }
        g.globalAlpha = a;
        if (cue.sub) M.wrap(g, cue.sub, maxW, { size: 34, family: TXT, weight: 600 }).forEach((l, i) => M.text(g, l, MG, yy + 62 + i * 46, { size: 34, family: TXT, weight: 600, color: K.fg }));
        g.globalAlpha = 1;
      },
    },
    post(g, c) {
      g.save(); g.globalAlpha = 0.5; g.drawImage(SPECK, 0, 0); g.restore();
      c.M.grain(g, c.W, c.H, c.frame, 0.05);
    },
  };
})();
