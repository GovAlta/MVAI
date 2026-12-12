/* STYLE: asciicrt — "Amber Phosphor Terminal" (ported from Lemo-Opuscar "ASCII / CRT Terminal", MIT, © 2026 LemoLab).
 * One monochrome P3-amber tube: warm near-black glass 0A0705, phosphor ramp deep orange A44F06 → amber FFB000 →
 * overexposed FFEFD0. One soft second colour, ice CFE8FF, for one thing only (the team: "maximalist"), switched on
 * once at the first chorus downbeat and never taken back.
 * Everything is a VT323 glyph on a 1:2 character grid, drawn from a prerendered stroked atlas with drawImage.
 * Pictures are procedural grayscale negatives (lit ridges and sun, towers with lit and shadow faces, a perspective
 * road, contour map, a knurled dial, rays, rings, spreadsheets turning to stars), averaged per cell and mapped to
 * glyphs by measured ink density with an ordered dither; all baked once at load. The only camera is the grid scale.
 * Lyrics are terminal output typed word by word on the sung timestamps; facts are ASCII banners printed raster-wise
 * from the letters of the fact itself; captions are the LOG strip. CRT post: scanlines, multi-level bloom, rounded
 * glass with inner shadow and reflection, ~1 % flicker. Pure function of t.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, FONT = 'VT323';
  const C = { glass: '#0A0705', bezel: '#020101', deep: '#A44F06', amber: '#FFB000', hot: '#FFEFD0', ice: '#A8D2FF', iceDeep: '#5F93C6', ink: '#0A0705' };
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const DB = M.A.downbeats || [], BT = M.A.beats || [];
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const TEAM = M.keyTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.replace(/[^\p{L}\p{N}']/gu, '').replace(/'s$/i, '');
  const TEAMS = (s) => String(s || '').split(/\s+/).some((w) => TEAM.test(w));   // any key word in a line
  const KICK = (cue) => cue.kicker ? '> ' + cue.kicker.toUpperCase() : '';       // no kicker: no lonely prompt
  const FIRST_TITLE = (MAIN.find((c) => c.type === 'title' && c.text) || {}).text || '';
  const hsh = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

  // the single colour change: the downbeat at (or just before) the first sung key word (the video's own title terms),
  // looked for in the chorus first (in the original song: the first sung "maximalists"), else anywhere
  const ICE_ON = (() => {
    const at = (w) => { const k = M.lastOf(DB, w.s - 0.06); return k >= 0 ? DB[k] : w.s - 0.1; };
    for (const pass of [(c) => c.section === 'chorus' || !!c.hero, () => true])
      for (const c of MAIN) if (c.type === 'lyric' && pass(c)) for (const l of c.lines) for (const w of l.words || []) if (TEAM.test(w.w)) return at(w);
    return 1e9;
  })();

  // ---------------- glyph atlas ----------------
  const GS = 160, GW = 64, GH = 128, BASE = 102, PAD = 4, ACOLS = 16;
  const CH = []; for (let k = 32; k < 127; k++) CH.push(String.fromCharCode(k)); '·×–'.split('').forEach((ch) => CH.push(ch));
  // Latin-1 letters and typographic marks (accented words in any timeline); anything else folds to its base letter
  for (let k = 0xC0; k <= 0xFF; k++) if (k !== 0xD7 && k !== 0xF7) CH.push(String.fromCharCode(k));
  '’‘“”—…€£°%ŒœŸ'.split('').forEach((ch) => { if (!CH.includes(ch)) CH.push(ch); });
  const FOLD = new Map();
  const glyphOf = (ch) => {
    if (AT.pos[ch]) return AT.pos[ch];
    if (!FOLD.has(ch)) { const b = ch.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); FOLD.set(ch, AT.pos[b[0]] || AT.pos['?']); }
    return FOLD.get(ch);
  };
  let AT = null, AT_TMP = null;
  function initAtlas() {
    const rows = Math.ceil(CH.length / ACOLS), aw = ACOLS * (GW + PAD * 2), ah = rows * (GH + PAD * 2);
    const wc = document.createElement('canvas'); wc.width = aw; wc.height = ah;
    const x = wc.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.font = `${GS}px "${FONT}"`; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = 2.4;
    const pos = {};
    CH.forEach((ch, i) => {
      const px = (i % ACOLS) * (GW + PAD * 2) + PAD, py = Math.floor(i / ACOLS) * (GH + PAD * 2) + PAD;
      pos[ch] = [px, py];
      // tall glyphs (capitals with accents) are squeezed toward the baseline so the mark stays inside the 1:2 cell
      const asc = x.measureText(ch).actualBoundingBoxAscent || 0, hi = ch.charCodeAt(0) >= 0xC0 && asc > BASE - 2;
      const base = hi ? ch.normalize('NFKD').replace(/[̀-ͯ]/g, '')[0] : null;
      const capA = base ? x.measureText(base).actualBoundingBoxAscent || 0 : 0;
      if (hi && base && capA > 0 && asc > BASE + 8 && asc - capA > 8) {
        // accented capital: the letter keeps (nearly) its full capital height, only the accent is pressed into the
        // cell's top (squeezing the whole glyph made É read as a small lowercase é among capitals)
        if (!AT_TMP) { AT_TMP = document.createElement('canvas'); AT_TMP.width = GW; AT_TMP.height = 200; }
        const y = AT_TMP.getContext('2d'), TB = 170;
        y.clearRect(0, 0, GW, 200); y.fillStyle = '#fff'; y.strokeStyle = '#fff'; y.font = x.font; y.textBaseline = 'alphabetic'; y.lineJoin = 'round'; y.lineWidth = 2.4;
        y.fillText(ch, 0, TB); y.strokeText(ch, 0, TB);
        const bs = 0.9, cut = capA + 3, top = BASE - 1;                  // body: baseline..cap (+stroke); accent: above it
        const bodyH = cut * bs, accDst = Math.max(6, top - bodyH - 2), accSrc = asc + 2 - cut;
        x.save(); x.beginPath(); x.rect(px, py, GW, GH); x.clip();
        x.drawImage(AT_TMP, 0, TB - cut, GW, cut + (GH - BASE), px, py + BASE - bodyH, GW, (cut + (GH - BASE)) * bs);
        x.drawImage(AT_TMP, 0, TB - asc - 2, GW, accSrc, px, py + BASE - bodyH - 2 - accDst, GW, accDst);
        x.restore();
        return;
      }
      const sq = hi ? (BASE - 2) / asc : 1;
      x.save(); x.beginPath(); x.rect(px, py, GW, GH); x.clip(); x.translate(px, py + BASE); x.scale(1, sq); x.fillText(ch, 0, 0); x.strokeText(ch, 0, 0); x.restore();
    });
    const d = x.getImageData(0, 0, aw, ah).data, cov = {};
    for (const ch of CH) { const [px, py] = pos[ch]; let s = 0; for (let j = 0; j < GH; j += 2) for (let i = 0; i < GW; i += 2) s += d[((py + j) * aw + px + i) * 4 + 3]; cov[ch] = s / 255 / (GW * GH / 4); }
    const tint = (col) => { const c = document.createElement('canvas'); c.width = aw; c.height = ah; const y = c.getContext('2d'); y.drawImage(wc, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, aw, ah); return c; };
    AT = { pos, cov, amber: tint(C.amber), hot: tint(C.hot), deep: tint(C.deep), ice: tint(C.ice), iceDeep: tint(C.iceDeep), ink: tint(C.ink) };
    // density ramp by measured ink coverage
    const set = [...new Set('.,:;-=+*xoeaO8#%@'.split(''))];
    set.sort((a, b) => cov[a] - cov[b]);
    AT.ramp = set;
  }
  function gl(g, ch, x, y, cw, tint = 'amber', a = 1) {
    if (ch === ' ' || a <= 0.004) return;
    const p = glyphOf(ch);
    g.globalAlpha = Math.min(1, a);
    g.drawImage(AT[tint], p[0], p[1], GW, GH, x, y, cw, cw * 2);
    g.globalAlpha = 1;
  }
  function tstr(g, s, x, y, cw, tint, a = 1, n = Infinity) { for (let i = 0; i < s.length && i < n; i++) gl(g, s[i], x + i * cw, y, cw, tint, a); }
  function bold(g, s, x, y, cw, a = 1, hot = 0.32, tint = 'amber') { tstr(g, s, x, y, cw, tint, a); if (hot > 0) tstr(g, s, x, y, cw, 'hot', a * hot); }
  function inverse(g, s, x, y, cw, a = 1, col = C.amber) {
    const up = /[\u00C0-\u00DE\u0178]/.test(s) ? cw * 0.12 : 0;   // an accented capital: the box grows up to hold its accent
    g.globalAlpha = a; g.fillStyle = col; g.fillRect(x - cw * 0.1, y + cw * 0.12 - up, s.length * cw + cw * 0.2, cw * 1.72 + up); g.globalAlpha = 1;
    tstr(g, s, x, y, cw, 'ink', 1);
  }
  function cursor(g, x, y, cw, a = 1, col = C.amber) { g.globalAlpha = a; g.fillStyle = col; g.fillRect(x + cw * 0.08, y + cw * 0.2, cw * 0.84, cw * 1.5); g.globalAlpha = 1; }
  function clearCells(g, x, y, w, h) { g.fillStyle = C.glass; g.fillRect(x, y, w, h); }
  const blinkOn = (t) => M.beatIndex(t) % 2 === 0;

  // ---------------- picture pipeline: negative → cells → glyphs, baked once ----------------
  const PCW = 10, PC = 192, PR = 54, NW = PC * 2, NH = PR * 4; // 2×4 samples per 10×20 cell, 5 px per sample
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
  function inkCell(x, ch, X, Y, cw, L, ice) {
    if (L < 0.3) gl(x, ch, X, Y, cw, ice ? 'iceDeep' : 'deep', 0.5 + L * 1.4);
    else if (L < 0.74) gl(x, ch, X, Y, cw, ice ? 'ice' : 'amber', Math.min(1, 0.42 + 1.3 * (L - 0.3)));
    else { gl(x, ch, X, Y, cw, ice ? 'ice' : 'amber', 1); gl(x, ch, X, Y, cw, 'hot', Math.min(0.9, (L - 0.74) * 3.2)); }
  }
  function bake(fn, o = {}) {
    const acc = new Float32Array(PC * PR);
    for (let py = 0; py < NH; py++) {
      const y = (py + 0.5) * 5, row = (py >> 2) * PC;
      for (let px = 0; px < NW; px++) acc[row + (px >> 1)] += fn((px + 0.5) * 5, y, px);
    }
    const ramp = AT.ramp, n = ramp.length, cells = [];
    let r0 = PR, r1 = -1;
    for (let j = 0; j < PR; j++) for (let i = 0; i < PC; i++) {
      let L = acc[j * PC + i] / 8;
      if (L < 0.07) continue;
      L = Math.min(1, Math.pow(L * (o.gain || 1.3), 1.1));
      const d = (BAY[(j & 3) * 4 + (i & 3)] * 0.5 + (hsh(i, j) - 0.5) * 0.5) * 0.9;
      const k = Math.max(0, Math.min(n - 1, Math.round(L * (n - 1) + d)));
      cells.push([i, j, ramp[k], L]); if (j < r0) r0 = j; if (j > r1) r1 = j;
    }
    if (r1 < 0) { r0 = 0; r1 = 0; }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = (r1 - r0 + 1) * PCW * 2;
    const x = cv.getContext('2d');
    for (const [i, j, ch, L] of cells) inkCell(x, ch, i * PCW, (j - r0) * PCW * 2, PCW, L, o.ice);
    return { cv, y0: r0 * PCW * 2 };
  }
  // per-column caches for 1D ridge heights
  const ridgeN = (x, seed, wl) => { let h = 0, a = 1, f = 1 / wl; for (let k = 0; k < 4; k++) { h += a * (1 - Math.abs(M.noise(x * f, seed + k * 3.7))); a *= 0.5; f *= 2.13; } return h / 1.875; };
  function colArr(f) { const a = new Float32Array(NW + 2); for (let p = -1; p <= NW; p++) a[p + 1] = f((p + 0.5) * 5); return a; }

  function ridgeScene(o) {
    const L = [0, 1, 2].map((k) => { const yb = o.hor + k * o.gap; return colArr((x) => yb - o.amp[k] * ridgeN(x, o.seed + k * 11, o.wl[k])); });
    const base = o.base || [0.2, 0.36, 0.56];
    return (x, y, px) => {
      for (let k = 2; k >= 0; k--) {
        const hk = L[k][px + 1];
        if (y >= hk) {
          const d = y - hk;
          if (d < 9) return 0.92 - k * 0.04;                                 // thin bright rim between planes
          const slope = (L[k][px + 2] - L[k][px]) / 10;                       // >0 means ground falls to the right
          const side = Math.sign(o.sunX - x) || 1;
          const lit = M.clamp(0.5 - slope * side * 1.6);
          return base[k] * (0.55 + 0.8 * lit) * (1 - 0.45 * M.clamp(d / 380));
        }
      }
      const d = Math.hypot(x - o.sunX, y - o.sunY);
      if (d < o.sunR) return 0.98 - 0.34 * (d / o.sunR) ** 2 - ((Math.floor((y - o.sunY + o.sunR) / 30) % 4 === 3 && y > o.sunY) ? 0.5 : 0);
      return 0.3 * Math.exp(-(d - o.sunR) / 46);
    };
  }
  function towersScene(o) {
    const r = M.rng(o.seed), T = [], G = o.ground || 930;
    let x = 120;
    while (x < 1840) { const w = 80 + r() * 140; T.push({ cx: x + w / 2, w, h: (o.hmin || 260) + r() * (o.hvar || 430), a: (r() - 0.5) * (o.tilt || 0), id: T.length }); x += w + 14 + r() * 40; }
    T.sort((a, b) => b.h - a.h); // tall behind, short in front
    const tape = o.tape ? [0, 1, 2, 3, 4].map((k) => ({ y0: 140 + k * 150, s: 0.22 + 0.06 * k, ph: k * 1.7 })) : [];
    return (x, y) => {
      for (const tp of tape) { const yc = tp.y0 + x * tp.s + 46 * Math.sin(x / 170 + tp.ph); if (Math.abs(y - yc) < 9) return 0.9; if (Math.abs(y - yc) < 15) return 0.12; }
      for (let q = T.length - 1; q >= 0; q--) {
        const tw = T[q], dx = x - tw.cx, dy = y - G, ca = Math.cos(tw.a), sa = Math.sin(tw.a);
        const u = ca * dx + sa * dy, v = -sa * dx + ca * dy;
        if (Math.abs(u) > tw.w / 2 || v > 0 || v < -tw.h) continue;
        const fr = (u + tw.w / 2) / tw.w, up = -v / tw.h;
        if (up > 1 - 9 / tw.h) return 0.95;                                     // lit roof rim
        if (fr > 0.74) return 0.11;                                             // shadow face: sparse dots
        if (fr < 0.04) return 0.8;                                              // lit edge
        const wx = (u + tw.w / 2) % 26, wy = (-v) % 40;
        if (wx > 7 && wx < 19 && wy > 10 && wy < 30) {
          const lit = hsh(tw.id * 7 + Math.floor((u + tw.w / 2) / 26), Math.floor(-v / 40)) < 0.3;
          return lit ? 0.95 : 0.04;
        }
        return 0.26 + 0.32 * up;
      }
      if (y >= G) { const d = (y - G) / (H - G); return (Math.abs(((x - 960) / (d * 3 + 0.4)) % 120) < 5 ? 0.3 : 0.1) + 0.12 * d; }
      return 0;
    };
  }
  function roadScene(o) {
    const hor = o.hor || 560, far = colArr((x) => hor - 70 * ridgeN(x, o.seed || 4, 260));
    return (x, y, px) => {
      if (y < hor) { if (y >= far[px + 1]) return y - far[px + 1] < 6 ? 0.55 : 0.16; return 0; }
      const d = (y - hor) / (H - hor), z = 1 / (d + 0.015);
      const X = (x - 960 - (o.curve || 0) * 420 * (1 - d) * (1 - d)) / (d * 1300 + 4);
      const ax = Math.abs(X);
      if (y - hor < 4) return 0.7;
      if (ax < 0.5) {
        if (ax < 0.022 && M.fract(z * 0.35) < 0.5) return 0.97;
        if (ax > 0.47) return 0.88;
        return 0.2 + 0.32 * d;
      }
      return (M.fract(X * 2.5) < 0.05 ? 0.32 : 0.05) * (0.4 + d);
    };
  }
  function mapScene(o) {
    const r = M.rng(o.seed), G = [];
    for (let k = 0; k < 7; k++) G.push({ x: 700 + r() * 1300, y: 260 + r() * 820, s: 120 + r() * 220, a: 0.35 + r() * 0.6 });
    const f = (x, y) => { let v = 0; for (const q of G) v += q.a * Math.exp(-((x - q.x) ** 2 + (y - q.y) ** 2) / (2 * q.s * q.s)); return v; };
    return (x, y) => {
      const v = f(x, y), c = M.fract(v * 7);
      const mask = M.clamp((x - 520) / 500) * M.clamp((y - 150) / 300);
      if (c < 0.09) return (0.45 + 0.5 * M.clamp(v)) * mask;
      const sh = (f(x + 8, y + 8) - v) * 30;                                    // hillshade from the top-left
      return M.clamp(0.1 * v + Math.max(0, -sh) * 0.5) * mask;
    };
  }
  function dialScene(ang) {
    const cx = 1420, cy = 560, R = 290, lx = -0.55, ly = -0.65;
    const ticks = []; for (let i = 0; i <= 11; i++) ticks.push((135 + i * 27) * Math.PI / 180);
    const pa = ang;
    return (x, y) => {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
      if (r < R) {
        const q = r / R;
        const along = dx * Math.cos(pa) + dy * Math.sin(pa), perp = Math.abs(-dx * Math.sin(pa) + dy * Math.cos(pa));
        if (along > R * 0.12 && along < R * 0.8 && perp < 16) return 1;           // pointer
        if (q > 0.86) return M.clamp(0.25 + 0.45 * Math.max(0, Math.cos(th * 56)) * (0.6 - 0.5 * (Math.cos(th) * lx + Math.sin(th) * ly)));
        if (q > 0.82) return 0.04;
        const nz = Math.sqrt(1 - q * q * 0.6), nx = dx / R * 0.55, ny = dy / R * 0.55;
        return M.clamp(0.1 + 0.75 * Math.max(0, (nx * lx + ny * ly) * 1.5 + nz * 0.3) * (Math.floor(q * 9) % 2 ? 1 : 0.8));
      }
      if (r > R * 1.1 && r < R * 1.28) {
        for (let i = 0; i < ticks.length; i++) {
          let da = Math.abs(((th - ticks[i]) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
          if (da * r < (i === 11 ? 12 : 7)) return i === 11 ? 0.97 : (i % 5 === 0 ? 0.85 : 0.6);
        }
      }
      if (Math.abs(r - R * 1.36) < 4) return 0.3;
      return 0.18 * Math.exp(-(r - R) / 30) * (r > R ? 1 : 0);
    };
  }
  function raysScene(ph) {
    const ox = 960, oy = 1180;
    return (x, y) => {
      const dx = x - ox, dy = y - oy, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
      if (r < 380) return 0.97 - 0.3 * (r / 380) ** 2;
      if (r < 420) return 0.05;
      const v = Math.cos(th * 30 + ph);
      return v > 0.55 ? (0.3 + 0.6 * (1 - M.clamp((r - 420) / 900))) * M.clamp((v - 0.55) * 6) : 0;
    };
  }
  function ringsScene(ph) {
    const cx = 1360, cy = 600;
    return (x, y) => {
      const r = Math.hypot(x - cx, y - cy);
      if (r < 34) return 1;
      for (let k = 0; k < 12; k++) { const rk = (k + ph) * 92 + 40; if (Math.abs(r - rk) < 9) return (0.95 - 0.07 * k) * (y > cy - 520 ? 1 : 0.5); }
      return 0;
    };
  }
  function sheetsScene(o) {
    const hor = 660, r = M.rng(o.seed), S = [];
    for (let k = 0; k < 90; k++) { const alt = r(); S.push({ x: 640 + r() * 1240, y: hor - 30 - alt * 560, s: 70 * (1 - alt) ** 1.6 + 6, a: 0.5 + 0.5 * alt }); }
    return (x, y) => {
      for (const s of S) if (Math.abs(x - s.x) < s.s && Math.abs(y - s.y) < s.s * 0.6) {
        const e = Math.abs(x - s.x) > s.s - 6 || Math.abs(y - s.y) > s.s * 0.6 - 5 || Math.abs(x - s.x) < 3;
        return s.s < 16 ? 0.97 : (e ? 0.85 * s.a + 0.1 : 0.12);
      }
      if (y < hor) return 0;
      const d = (y - hor) / (H - hor), z = 1 / (d + 0.02), X = (x - 1240) / (d * 900 + 6);
      if (y - hor < 4) return 0.6;
      return (M.fract(X * 3) < 0.05 || M.fract(z * 0.5) < 0.06 ? 0.3 + 0.55 * d : 0.05 * d) * M.clamp((x - 300) / 500);
    };
  }

  // ---------------- banners: big text printed from its own letters ----------------
  const BCW = 12, FSMIN = 240, WIDE = W - 2 * MG + 12;   // below ~240 px the 12 px cell grid no longer spells the letters
  function bakeBanner(str0, maxW, maxH, ice) {
    const str = String(str0).toUpperCase();
    const m = document.createElement('canvas').getContext('2d');
    m.font = `100px "${FONT}"`;
    const wOf = (s) => m.measureText(s).width;
    let lines = [str], w100 = wOf(str);
    let fs = Math.floor(Math.min(maxW / w100 * 100, maxH / 0.62));
    const words = str.split(/\s+/).filter(Boolean);
    // too long for one line at a size the 12 px cell grid can spell: big terminal type instead (a two-line cell banner
    // was tried here, but at the sizes two lines allow the strokes close the counters, S reads as 8, the letters as noise)
    if (fs < (words.length === 1 ? 150 : FSMIN)) return plainBanner(str, WIDE, Math.max(maxH * 1.4, 120), ice);
    const tw = Math.ceil(w100 * fs / 100) + 24, th = Math.ceil(fs * 0.62 + (lines.length - 1) * fs * 0.66) + 24;
    const cols = Math.ceil(tw / BCW), rows = Math.ceil(th / (BCW * 2));
    const nc = document.createElement('canvas'); nc.width = cols * BCW; nc.height = rows * BCW * 2;
    const x = nc.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = fs * 0.05; x.lineJoin = 'miter';
    x.font = `${fs}px "${FONT}"`; x.textBaseline = 'alphabetic';
    lines.forEach((ln, k) => { const by = 12 + fs * 0.57 + k * fs * 0.66; x.fillText(ln, 12, by); x.strokeText(ln, 12, by); });
    const d = x.getImageData(0, 0, nc.width, nc.height).data, cov = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      let s = 0; for (let v = 0; v < BCW * 2; v += 2) for (let u = 0; u < BCW; u += 2) s += d[((j * BCW * 2 + v) * nc.width + i * BCW + u) * 4 + 3];
      cov[j * cols + i] = s / 255 / (BCW * BCW / 2);
    }
    const letters = str.replace(/[^\p{L}\p{N}]/gu, '').toUpperCase() || '#';
    const out = document.createElement('canvas'); out.width = nc.width + BCW * 2; out.height = nc.height + BCW * 4;
    const o = out.getContext('2d');
    const at = (i, j) => (i < 0 || j < 0 || i >= cols || j >= rows) ? 0 : cov[j * cols + i];
    let n = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const v = at(i, j), X = i * BCW, Y = j * BCW * 2;
      if (v > 0.5) {
        const top = at(i, j - 1) < 0.3, ch = letters[(n++) % letters.length];
        const shade = 1 - 0.3 * (j / rows);
        o.globalAlpha = 0.28 * shade; o.fillStyle = ice ? C.iceDeep : C.deep; o.fillRect(X, Y + 2, BCW, BCW * 2 - 4); o.globalAlpha = 1;   // the cell's own phosphor bleed
        gl(o, ch, X, Y, BCW, ice ? 'ice' : 'amber', shade); gl(o, ch, X, Y, BCW, ice ? 'ice' : 'amber', shade * 0.6);
        gl(o, ch, X, Y, BCW, 'hot', top ? 0.9 : 0.3);
      } else if (v > 0.14) gl(o, v > 0.32 ? '+' : ':', X, Y, BCW, ice ? 'ice' : 'amber', 0.7);
      else if (at(i - 1, j - 1) > 0.5) gl(o, '.', X, Y, BCW, ice ? 'iceDeep' : 'deep', 0.9);   // depth: a sparse dot shadow below-right
    }
    return { cv: out, w: out.width, h: out.height, rows: rows + 2 };
  }
  // fallback for a banner string too long for the cell grid: bold terminal type, wrapped, same reveal
  function plainBanner(str, maxW, maxH, ice) {
    const words = str.split(/\s+/).filter(Boolean).map((w) => ({ w }));
    let cw = 96, rows;
    for (; cw >= 32; cw -= 4) {
      rows = wrapWords(words, Math.floor(maxW / cw));
      const wide = Math.max(...rows.map((r) => r.length ? r[r.length - 1].col + r[r.length - 1].w.length : 0));
      if (wide * cw <= maxW && rows.length * cw * 2 <= maxH) break;
    }
    cw = Math.max(32, cw);
    const cols = Math.max(...rows.map((r) => r.length ? r[r.length - 1].col + r[r.length - 1].w.length : 0));
    const out = document.createElement('canvas'); out.width = cols * cw + BCW * 2; out.height = rows.length * cw * 2 + BCW * 2;
    const o = out.getContext('2d'), tint = ice ? 'ice' : 'amber';
    rows.forEach((r, j) => r.forEach((w) => {
      const y = BCW + j * cw * 2, x = BCW + w.col * cw;
      o.globalAlpha = 0.12; o.fillStyle = ice ? C.iceDeep : C.deep; o.fillRect(x, y + cw * 0.2, w.w.length * cw, cw * 1.6); o.globalAlpha = 1;
      tstr(o, w.w, x, y, cw, tint, 1); tstr(o, w.w, x, y, cw, 'hot', 0.35);
    }));
    return { cv: out, w: out.width, h: out.height, rows: Math.ceil(out.height / (BCW * 2)) };
  }
  function drawBanner(g, B, x, y, lt, dur = 0.36) {
    const p = M.clamp(lt / dur), rv = Math.floor(p * B.rows);
    if (rv <= 0) return;
    const hgt = Math.min(B.h, rv * BCW * 2);
    g.drawImage(B.cv, 0, 0, B.w, hgt, x, y, B.w, hgt);
    if (p < 1) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.drawImage(B.cv, 0, Math.max(0, hgt - BCW * 2), B.w, BCW * 2, x, y + Math.max(0, hgt - BCW * 2), B.w, BCW * 2); g.restore(); }
  }

  // ---------------- one-time build ----------------
  let SC = null, STARS = null, TWK = [], BAN = new Map();
  function init() {
    if (SC) return;
    initAtlas();
    SC = {};
    const def = {
      ridgeA: [ridgeScene({ hor: 660, gap: 120, amp: [210, 170, 120], wl: [380, 300, 230], seed: 3, sunX: 1440, sunY: 600, sunR: 175 }), 1440, 620],
      ridgeP0: [ridgeScene({ hor: 680, gap: 110, amp: [200, 150, 110], wl: [360, 280, 220], seed: 21, sunX: 1320, sunY: 720, sunR: 210 }), 1320, 700],
      ridgeP1: [ridgeScene({ hor: 680, gap: 110, amp: [200, 150, 110], wl: [360, 280, 220], seed: 21, sunX: 1320, sunY: 600, sunR: 210 }), 1320, 640],
      ridgeP2: [ridgeScene({ hor: 680, gap: 110, amp: [200, 150, 110], wl: [360, 280, 220], seed: 21, sunX: 1320, sunY: 470, sunR: 210 }), 1320, 560],
      ridgeP3: [ridgeScene({ hor: 680, gap: 110, amp: [200, 150, 110], wl: [360, 280, 220], seed: 21, sunX: 1320, sunY: 360, sunR: 210 }), 1320, 520],
      ridgeO0: [ridgeScene({ hor: 700, gap: 115, amp: [230, 170, 120], wl: [420, 320, 240], seed: 44, sunX: 1260, sunY: 520, sunR: 330 }), 1260, 620],
      ridgeO1: [ridgeScene({ hor: 640, gap: 140, amp: [260, 180, 120], wl: [300, 260, 200], seed: 57, sunX: 1500, sunY: 380, sunR: 250 }), 1500, 560],
      ridgeLow: [ridgeScene({ hor: 880, gap: 55, amp: [120, 80, 45], wl: [320, 240, 180], seed: 71, sunX: 1500, sunY: 900, sunR: 150, base: [0.16, 0.3, 0.5] }), 960, 900],
      towersA: [towersScene({ seed: 5 }), 1300, 700],
      towersT: [towersScene({ seed: 8, tilt: 0.16 }), 1100, 800],
      towersP: [towersScene({ seed: 5, tape: true }), 1300, 700],
      towersC: [towersScene({ seed: 12, hmin: 140, hvar: 300, ground: 960 }), 960, 860],
      road0: [roadScene({ seed: 4, curve: 0 }), 960, 560],
      road1: [roadScene({ seed: 9, curve: 1, hor: 520 }), 1100, 520],
      map0: [mapScene({ seed: 2 }), 1300, 650],
      map1: [mapScene({ seed: 31 }), 1300, 650],
      sheets0: [sheetsScene({ seed: 6 }), 1240, 640],
      sheets1: [sheetsScene({ seed: 19 }), 1240, 600],
    };
    for (let k = 0; k < 8; k++) def['dial' + k] = [dialScene((135 + k * 40) * Math.PI / 180), 1420, 560];
    for (let k = 0; k < 3; k++) def['rays' + k] = [raysScene(k * (2 * Math.PI / 30) / 3 * 1.0 + k * 0.7), 960, 1080];
    for (let k = 0; k < 4; k++) def['rings' + k] = [ringsScene(k / 4), 1360, 600];
    for (const key in def) { const L = bake(def[key][0]); L.fx = def[key][1]; L.fy = def[key][2]; SC[key] = L; }
    // stars: sparse dim cells, plus a few that twinkle on the beat
    STARS = document.createElement('canvas'); STARS.width = W; STARS.height = H;
    const sx = STARS.getContext('2d');
    for (let j = 2; j < PR - 2; j++) for (let i = 4; i < PC - 4; i++) {
      const hv = hsh(i * 1.37 + 5, j * 2.11 + 9);
      if (hv < 0.0065) gl(sx, '.', i * PCW, j * PCW * 2, PCW, 'deep', 0.95);
      else if (hv < 0.0085) { gl(sx, '+', i * PCW, j * PCW * 2, PCW, 'amber', 0.55); TWK.push([i * PCW, j * PCW * 2]); }
    }
    // banners
    const ban = (s, w, h, ice) => { const k = s + '|' + w + '|' + h + '|' + (ice ? 1 : 0); if (!BAN.has(k)) BAN.set(k, bakeBanner(s, w, h, ice)); return BAN.get(k); };
    for (const c of MAIN) {
      if (c.type === 'fact') c._ban = ban(c.big, 1720, 320, false);
      if (c.type === 'facts') c.items.forEach((it) => { it._ban = ban(it.big, 1500, 270, false); });
      if (c.type === 'cta') {
        // end card: its own text, else the video's title; one line takes the big slot; shrink until it all fits the glass
        const L = ctaText(c).split('|').map((s) => s.trim()).filter(Boolean);
        const slot = (i) => L.length === 1 ? [1720, 300] : i ? [1720, 250] : [1280, 190];
        const budget = (H - MG) - 190 - 34 - 14 * Math.max(0, L.length - 1) - (c.date ? 36 * 2 + 30 : 0) - ctaSubRows(c).length * (22 * 2 + 6);
        for (let sc = 1; sc > 0.4; sc -= 0.1) {
          c._ban = L.map((s, i) => ban(s, slot(i)[0], Math.round(slot(i)[1] * sc), TEAMS(s)));
          if (c._ban.reduce((a, B) => a + B.h, 0) <= budget) break;
        }
      }
    }
  }

  function ctaText(c) { return c.text || TL.title || FIRST_TITLE || ''; }
  function ctaSubRows(c) {
    if (!c.sub) return [];
    const parts = c.sub.toUpperCase().split(' · ');
    const rows = [parts.slice(0, 2).join(' · '), parts.slice(2).join(' · ')].filter(Boolean);
    const mc = Math.floor((W - 2 * MG) / 22);
    return rows.flatMap((r) => r.length <= mc ? [r] : wrapWords(r.split(' ').map((w) => ({ w })), mc).map((q) => q.map((w) => w.w).join(' ')));
  }

  // ---------------- scene plan: one picture per line / cue ----------------
  const PLAN = {
    verse: [['towersA'], ['rings', 'map0', 'towersA', 'road0', 'towersT', 'towersP', 'towersC'],
      ['sheets0', 'sheets1', 'towersC', 'road1', 'map1', 'rays', 'road0', 'ridgeP2', 'ridgeO1', 'towersT', 'towersC']],
    bridge: [['towersA', 'road1', 'map0', 'road0', 'rings', 'towersC', 'ridgeP3']],
    pre: [['ridgeP0', 'ridgeP1', 'ridgeP2', 'ridgeP3']],
    chorus: [['dial', 'dial', 'rays', 'towersC', 'rays', 'ridgeO0', 'dial', 'rings']],
    call: [['rings']],
    outro: [['ridgeO0', 'ridgeO1', 'rays', 'ridgeO1'], ['ridgeA']],
  };
  const SEG = [];
  {
    const cnt = {};
    for (const c of MAIN) {
      if (c.type === 'lyric') {
        const sec = c.section || 'verse', lists = PLAN[sec] || PLAN.verse, n = cnt[sec] = (cnt[sec] || 0) + 1;
        const list = lists[Math.min(n - 1, lists.length - 1)];
        c.lines.forEach((l, i) => SEG.push({ t: i === 0 ? c.t0 : Math.max(c.t0, l.t0 - 0.25), key: list[i % list.length], cue: c, chorus: sec === 'chorus' || sec === 'outro', mirror: n % 2 === 0 }));
      } else if (c.type === 'title') SEG.push({ t: c.t0, key: 'ridgeA', cue: c });
      else SEG.push({ t: c.t0, key: c.type === 'cta' ? null : 'ridgeLow', cue: c });
    }
    SEG.forEach((s, i) => { s.tEnd = (SEG[i + 1] || { t: TL.duration }).t; s.i = i; s.pushIn = i % 2 === 0; });
  }
  const segAt = (t) => { let k = 0; for (let i = 0; i < SEG.length; i++) if (SEG[i].t <= t) k = i; else break; return k; };
  function keyAt(seg, t) {
    const k = seg.key; if (!k) return null;
    if (k === 'dial') { const a = M.lastOf(DB, t), b = M.lastOf(DB, seg.cue.t0); const n = Math.max(0, a - b); return 'dial' + ((seg.mirror ? 7 - (n % 8) : n % 8)); }
    if (k === 'rays') return 'rays' + (Math.max(0, M.beatIndex(t)) % 3);
    if (k === 'rings') return 'rings' + (Math.max(0, M.beatIndex(t)) % 4);
    return k;
  }
  function camAt(seg, t) {
    const u = M.ease.inOutSine(M.map(t, seg.t, seg.tEnd));
    let s = seg.pushIn ? 1 + 0.07 * u : 1.09 - 0.07 * u;
    if (seg.chorus) { let i = M.lastOf(DB, t); while (i >= 0 && DB[i] >= seg.t) { s += 0.03 * M.sp(t - DB[i], 'snappy'); i--; } }
    return s;
  }
  function drawLayer(g, key, s, a, clipY) {
    const L = SC[key]; if (!L) return;
    g.save(); g.globalAlpha = a;
    if (clipY != null) { g.beginPath(); g.rect(0, 0, W, clipY); g.clip(); }
    g.translate(L.fx, L.fy); g.scale(s, s); g.translate(-L.fx, -L.fy);
    g.drawImage(L.cv, 0, L.y0);
    g.restore();
  }

  function bg(g, c) {
    init();
    const t = c.t;
    g.fillStyle = C.glass; g.fillRect(0, 0, W, H);
    g.drawImage(STARS, 0, 0);
    const bi = Math.max(0, M.beatIndex(t));
    for (let k = 0; k < TWK.length; k++) if ((k + bi) % 4 === 0) gl(g, '*', TWK[k][0], TWK[k][1], PCW, 'amber', 0.75);
    const si = segAt(t), seg = SEG[si], lt = t - seg.t;
    const kick = 0.86 + 0.14 * c.beat;
    // old picture decays (phosphor afterglow, tau 0.1 s) while the new one is redrawn from the top in cell rows
    if (si > 0 && lt < 0.45) { const ps = SEG[si - 1], k0 = keyAt(ps, seg.t - 0.001); if (k0) drawLayer(g, k0, camAt(ps, seg.t), Math.exp(-lt / 0.1) * kick); }
    const key = keyAt(seg, t);
    if (key) {
      const first = si === 0 && t < 1e-6 ? false : si === 0;
      const p = first ? 1 : M.clamp(lt / 0.32), clipY = p >= 1 ? null : Math.floor(p * PR) * PCW * 2;
      drawLayer(g, key, camAt(seg, t), kick, si === 0 ? null : clipY);
      if (clipY != null && si > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.07; g.fillStyle = C.amber; g.fillRect(0, clipY - PCW * 2, W, PCW * 2); g.restore(); }
    } else {
      // facts and end card: an empty, faintly ruled screen; the banner is the picture
      g.save(); g.globalAlpha = 0.5;
      for (let j = 3; j < PR - 3; j += 4) for (let i = 10; i < PC - 9; i += 8) gl(g, '.', i * PCW, j * PCW * 2, PCW, 'deep', 0.8);
      g.restore();
    }
    // no cue on screen (before the first one, or an instrumental gap): the terminal waits at its prompt under the title
    if (MAIN.length && t < MAIN[0].t0 && (TL.title || FIRST_TITLE)) {
      // before the first cue (a narrated film can open on a lead-in): the video's title, already typed in full
      const d0 = MAIN[0].t0;
      titleCue(g, { type: 'title', t0: 0, t1: d0, kicker: '', text: TL.title || FIRST_TITLE, sub: '' }, { ...c, lt: t, dur: d0 });
    } else if (!MAIN.some((q) => t >= q.t0 && t < q.t1)) {
      const head = (TL.title || FIRST_TITLE).toUpperCase(), cw = 56, y = 640 - cw * 2;
      if (head) { clearCells(g, MG - 20, 150, Math.min(W - 2 * MG, head.length * 22 + 2 * 22) + 40, 64); tstr(g, '> ' + head, MG, 160, 22, 'amber', 0.8, Math.floor((W - 2 * MG) / 22)); }
      clearCells(g, MG - cw * 0.5, y - cw * 0.3, cw * 4, cw * 2.6);
      gl(g, '>', MG, y, cw, 'deep', 1);
      if (blinkOn(t) || t < 0.5) cursor(g, MG + 2 * cw, y, cw, 0.85);
    }
  }

  // ---------------- terminal text helpers ----------------
  function wrapWords(words, maxCols) {
    const rows = [[]]; let col = 0;
    for (const w of words) {
      const len = w.w.length;
      if (col > 0 && col + len > maxCols) { rows.push([]); col = 0; }
      rows[rows.length - 1].push({ ...w, col }); col += len + 1;
    }
    return rows;
  }
  const capActive = (t) => CAPS.some((k) => t >= k.t0 && t < k.t1);

  // per-char time: machine-even for output, human-uneven for titles
  function typedLine(g, str, x, y, cw, t0, t, o = {}) {
    const step = o.step || 0.022, n = str.length;
    let last = -1, tl = t0;
    for (let i = 0; i < n; i++) {
      const ct = o.human ? tl : t0 + i * step;
      if (o.human) tl += (0.028 + 0.042 * hsh(i * 3.1 + 7, n) + (str[i] === ' ' ? 0.07 : 0)) * (o.pace || 1);
      if (t < ct) break;
      last = i;
      if (str[i] === ' ') continue;
      const tint = o.tint || 'amber';
      gl(g, str[i], x + i * cw, y, cw, tint, o.a ?? 1);
      const fl = Math.exp(-(t - ct) / 0.1);
      const hb = (o.hot || 0) + 0.7 * fl;
      if (hb > 0.01) gl(g, str[i], x + i * cw, y, cw, 'hot', Math.min(1, hb) * (o.a ?? 1));
    }
    return last; // index of last visible char
  }
  function endTime(str, t0, o = {}) {
    if (!o.human) return t0 + str.length * (o.step || 0.022);
    let tl = t0; for (let i = 0; i < str.length; i++) tl += (0.028 + 0.042 * hsh(i * 3.1 + 7, str.length) + (str[i] === ' ' ? 0.07 : 0)) * (o.pace || 1); return tl;
  }
  const decay = (c, tail = 0.16) => c.lt > c.dur - tail ? Math.exp(-(c.lt - (c.dur - tail)) / 0.05) : 1;

  // ---------------- cues ----------------
  function titleCue(g, cue, c) {
    const { t, lt } = c, first = cue.t0 === 0, a = decay(c);
    g.globalAlpha = 1;
    const kcw = 22, scw = 24, ty = 250, text = (cue.text || TL.title || '').toUpperCase();
    const kick = KICK(cue);
    const words = text.split(' ').filter(Boolean).map((w) => ({ w }));
    const subRows = cue.sub ? wrapWords(cue.sub.toUpperCase().split(' ').map((w) => ({ w })), Math.floor((W - 2 * MG) / scw)).map((r) => r.map((w) => w.w).join(' ')) : [];
    // long titles step down in size until title and sub sit above the caption strip (never below 56 px cells)
    let tcw = text.length > 16 ? 84 : 96, rows;
    for (const cw of [tcw, 72, 64, 56]) {
      if (cw > tcw) continue;
      tcw = cw; rows = wrapWords(words, Math.floor((W - 2 * MG) / cw));
      if (ty + rows.length * cw * 2 + 30 + subRows.length * scw * 2 <= H - MG - 130) break;
    }
    if (!rows.length || !rows[0].length) rows = [];
    const rh = tcw * 2, sy = ty + rows.length * rh + 30;
    const rowW = (r) => (r[r.length - 1].col + r[r.length - 1].w.length) * tcw;
    clearCells(g, MG - 20, 150, Math.max(0, ...rows.map(rowW), ...subRows.map((r) => r.length * scw)) + 60, sy - 110 + scw * 2 * Math.max(1, subRows.length) + 30);
    // a title that cannot be typed by hand inside its cue is typed faster (only long ones; normal titles keep their pace)
    const plain = rows.map((r) => r.map((w) => w.w).join(' '));
    let need = (kick ? kick.length * 0.022 + 0.2 : 0) + plain.reduce((a, s) => a + endTime(s, 0, { human: true }) + 0.12, 0) + subRows.reduce((a, s) => a + s.length * 0.018, 0.1);
    const pace = first ? 1 : Math.min(1, (c.dur * 0.85) / Math.max(0.01, need));
    const k0 = first ? -10 : cue.t0 + 0.05;
    if (kick) typedLine(g, kick, MG, 170, kcw, k0, t, { a });
    // title typed by hand: uneven, with pauses
    let tt = first ? -10 : (kick ? endTime(kick, k0) + 0.15 * pace : cue.t0 + 0.1), lastX = MG, lastY = ty;
    plain.forEach((s, ri) => {
      const team = TEAMS(s) && t >= ICE_ON;
      const li = typedLine(g, s, MG, ty + ri * rh, tcw, tt, t, { human: true, pace, hot: 0.4, a, tint: team ? 'ice' : 'amber' });
      if (li >= 0) { lastX = MG + (li + 1) * tcw; lastY = ty + ri * rh; }
      tt = endTime(s, tt, { human: true, pace }) + 0.12 * pace;
    });
    let cx = lastX, cy = lastY, ccw = tcw;
    let s0 = first ? 0.5 : tt + 0.1 * pace;
    subRows.forEach((sub, ri) => {
      const li = typedLine(g, sub, MG, sy + ri * scw * 2, scw, s0, t, { a, step: 0.018 * pace });
      if (li >= 0) { cx = MG + (li + 1) * scw; cy = sy + ri * scw * 2; ccw = scw; }
      s0 = endTime(sub, s0, { step: 0.018 * pace });
    });
    if (blinkOn(t) || lt < 0.3) cursor(g, cx, cy, ccw, 0.9 * a);
  }

  function lyricLayout(cue, li, hero, room = 490) {
    const cw0 = hero ? 66 : 56, span = cw0 * (hero ? 22 : 26);
    const words = (cue.lines[li].words || []).map((w) => ({ ...w, w: w.w.toUpperCase() }));
    // a long line steps down in cell size (to 40 px at least) instead of running off the top of the glass
    let cw = cw0, rows = wrapWords(words, Math.floor(span / cw));
    for (const c2 of [56, 48, 44, 40]) {
      if (rows.length * cw * 2 <= room) break;
      if (c2 < cw) { cw = c2; rows = wrapWords(words, Math.floor(span / cw)); }
    }
    return { cw, rows };
  }
  function drawLine(g, L, x0, y0, t, a, live) {
    const { cw, rows } = L; let cur = null;
    rows.forEach((r, ri) => {
      const y = y0 + ri * cw * 2;
      if (ri === 0) gl(g, '>', x0 - 2 * cw, y, cw, 'deep', a);
      for (const w of r) {
        const x = x0 + w.col * cw, b = bare(w.w);
        const team = TEAM.test(b) && t >= ICE_ON, hero = !team && HERO.test(b) && w.col + ri > 0;
        const t0 = w.s - 0.06, step = Math.min(0.03, Math.max(0.012, (w.e - w.s) / Math.max(1, w.w.length) * 0.6));
        if (!live) {
          if (hero) inverse(g, w.w, x, y, cw, a * 0.8); else tstr(g, w.w, x, y, cw, team ? 'iceDeep' : 'amber', a);
          continue;
        }
        if (t < t0) continue;
        const n = Math.min(w.w.length, Math.floor((t - t0) / step) + 1);
        if (hero) {
          inverse(g, w.w.slice(0, n), x, y, cw, a);
        } else {
          for (let i = 0; i < n; i++) {
            const ct = t0 + i * step;
            gl(g, w.w[i], x + i * cw, y, cw, team ? 'ice' : 'amber', a);
            const hb = team ? 0.08 + 0.45 * Math.exp(-(t - ct) / 0.1) : 0.12 + 0.75 * Math.exp(-(t - ct) / 0.1);
            gl(g, w.w[i], x + i * cw, y, cw, 'hot', hb * a);
          }
        }
        cur = { x: x + n * cw + (n === w.w.length ? cw : 0), y, typing: t - (t0 + (n - 1) * step) < 0.2 };
      }
    });
    return cur;
  }
  function lyricCue(g, cue, c) {
    const { t } = c, hero = !!cue.hero || cue.section === 'chorus' || cue.section === 'call';
    const li = M.lineAt(cue, t), line = cue.lines[li];
    if (!line) return;
    const a = decay(c);
    const yB = capActive(t) ? 600 : 640, room = yB - 150;
    const L = lyricLayout(cue, li, hero, room), cw = L.cw, rh = cw * 2;
    const x0 = MG + 2 * cw;
    const top = yB - L.rows.length * rh;
    // previous line: one jump up the buffer, dimmed
    let P = null, ptop = top;
    if (li > 0) { const pl = lyricLayout(cue, li - 1, hero, room); if (pl.rows.length + L.rows.length <= 4 && pl.cw === cw) { P = pl; ptop = top - pl.rows.length * rh; } }
    const width = (L2) => Math.max(...L2.rows.map((r) => r.length ? r[r.length - 1].col + r[r.length - 1].w.length : 0));
    const wMax = Math.max(width(L), P ? width(P) : 0);
    clearCells(g, MG - cw * 0.5, (P ? ptop : top) - cw * 0.3, (wMax + 3) * cw, yB - (P ? ptop : top) + cw * 0.6);
    if (P) drawLine(g, P, x0, ptop, t, 0.62 * a, false);
    const cur = drawLine(g, L, x0, top, t, a, true);
    const cx = cur ? cur.x : x0, cy = cur ? cur.y : top;
    if ((cur && cur.typing) || blinkOn(t)) cursor(g, cx, cy, cw, 0.85 * a);
  }

  function factCue(g, cue, c) {
    const { t, lt } = c, a = decay(c, 0.14);
    const B = cue._ban, kcw = 24, lcw = 30, ncw = 24;
    const kick = KICK(cue);
    if (kick) typedLine(g, kick, MG, 130, kcw, cue.t0 + 0.02, t, { a });
    const by = 210;
    g.globalAlpha = a; drawBanner(g, B, MG - 12, by, lt - 0.12, 0.34); g.globalAlpha = 1;
    let y = by + B.h + 30, cx = MG, cy = y, ccw = lcw;
    const lab = (cue.label || '').toUpperCase();
    const rows = wrapWords(lab.split(' ').map((w) => ({ w })), Math.floor((W - 2 * MG) / lcw)).map((r) => r.map((w) => w.w).join(' '));
    let t0 = cue.t0 + 0.5;
    rows.forEach((s) => { const li = typedLine(g, s, MG, y, lcw, t0, t, { a, hot: 0.15, step: 0.016 }); if (li >= 0) { cx = MG + (li + 1) * lcw; cy = y; ccw = lcw; } t0 = endTime(s, t0, { step: 0.016 }); y += lcw * 2; });
    if (cue.note) {
      y += 16; let n0 = t0 + 0.15;
      for (const s of wrapWords(cue.note.toUpperCase().split(' ').map((w) => ({ w })), Math.floor((W - 2 * MG) / ncw)).map((r) => r.map((w) => w.w).join(' '))) {
        const li = typedLine(g, s, MG, y, ncw, n0, t, { a: 0.85 * a, step: 0.014 });
        if (li >= 0) { cx = MG + (li + 1) * ncw; cy = y; ccw = ncw; }
        n0 = endTime(s, n0, { step: 0.014 }); y += ncw * 2;
      }
    }
    if (blinkOn(t) || lt < 0.6) cursor(g, cx, cy, ccw, 0.85 * a);
  }

  // item times, pulled earlier evenly when the last item would not finish typing and be read before the cut
  function factsTimes(cue) {
    if (cue._T) return cue._T;
    const its = cue.items, n = its.length, t0 = its[0].t, last = its[n - 1];
    const need = 0.18 + String(last.label || '').length * 0.014 + 0.4 + 0.12;
    let f = 1;
    if (n > 1 && last.t > t0 && cue.t1 - last.t < need) f = Math.max(0.5, (cue.t1 - need - t0) / (last.t - t0));
    return (cue._T = its.map((it) => t0 + (it.t - t0) * f));
  }
  function factsCue(g, cue, c) {
    const { t } = c, a = decay(c, 0.12);
    const kcw = 24, ocw = 22, lcw = 32;
    if (cue.kicker) typedLine(g, KICK(cue), MG, 120, kcw, cue.t0 + 0.02, t, { a });
    const T = factsTimes(cue);
    let k = -1; cue.items.forEach((it, i) => { if (t >= T[i]) k = i; });
    // earlier items scroll up as log rows; three to a column, further columns to the right when there are many
    const logS = (it) => (it.big + '  ' + it.label).toUpperCase();
    const colW = (Math.max(...cue.items.map((it) => logS(it).length)) + 4) * ocw;
    for (let i = 0; i < k; i++) {
      const x = MG + Math.floor(i / 3) * colW, y = 180 + (i % 3) * ocw * 2;
      tstr(g, logS(cue.items[i]), x + 2 * ocw, y, ocw, 'amber', 0.75 * a, Math.floor((W - MG - x) / ocw) - 2);
      gl(g, '+', x, y, ocw, 'deep', a);
    }
    if (k < 0) return;
    const it = cue.items[k], ilt = t - T[k], B = it._ban;
    const by = 330;
    g.globalAlpha = a; drawBanner(g, B, MG - 12, by, ilt, 0.22); g.globalAlpha = 1;
    // a short item banner (a name, a small number) lights much less glass than a full-width one: a second phosphor
    // pass keeps it as bright as the fact banners
    const lift = 0.3 * M.clamp(1 - B.w / 1400);
    if (lift > 0.01 && ilt >= 0.22) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = lift * a; g.drawImage(B.cv, MG - 12, by); g.restore(); }
    const ly = by + B.h + 24, lab = (it.label || '').toUpperCase();
    const li = typedLine(g, lab, MG, ly, lcw, T[k] + 0.18, t, { a, hot: 0.15, step: 0.014 });
    // a progress counter jumps cell by cell with the items
    const N = 24, filled = Math.round(N * (k + M.clamp(ilt / 0.5)) / cue.items.length);
    tstr(g, '[' + '#'.repeat(filled) + '.'.repeat(N - filled) + ']', MG, ly + lcw * 2 + 30, 22, 'deep', a);
    if (li >= 0 && (blinkOn(t) || ilt < 0.5)) cursor(g, MG + (li + 1) * lcw, ly, lcw, 0.85 * a);
  }

  function captionCue(g, cue, c) {
    const { t, lt, dur } = c;
    const a = lt > dur - 0.15 ? Math.exp(-(lt - (dur - 0.15)) / 0.05) : 1;
    const cw = 20, sy = H - MG - 112, ly = H - MG - 76;
    const s = cue.text.toUpperCase();
    clearCells(g, MG - 16, sy - 8, W - 2 * MG + 32, ly + cw * 2 + 8 - (sy - 8));
    const nSep = Math.floor((W - 2 * MG) / 16), sepN = Math.min(nSep, Math.floor(lt / 0.004));
    tstr(g, '-'.repeat(sepN), MG, sy, 16, 'deep', 0.9 * a);
    if (lt > 0.06) inverse(g, ' > ', MG, ly, cw, a);
    const li = typedLine(g, s, MG + 4 * cw, ly, cw, cue.t0 + 0.12, t, { a, step: 0.02 });
    if (li >= 0 && (blinkOn(t) || lt < 1.4)) cursor(g, MG + 4 * cw + (li + 1) * cw, ly, cw, 0.85 * a);
  }

  function ctaCue(g, cue, c) {
    const { t, lt } = c;
    const kcw = 22, dcw = 36, scw = 22;
    if (cue.kicker) typedLine(g, KICK(cue), MG, 120, kcw, cue.t0 + 0.05, t, { step: 0.016 });
    const B = cue._ban || [];
    let y = 190;
    B.forEach((b, i) => { drawBanner(g, b, MG - 12, y, lt - 0.5 - 0.45 * i, i ? 0.42 : 0.36); y += b.h + 14; });
    y += B.length ? 20 : 0;
    let cx = MG, cy = y, ccw = dcw;
    if (cue.date) {
      const s = cue.date.toUpperCase(), d0 = cue.t0 + 1.55;
      const n = Math.max(0, Math.min(s.length, Math.floor((t - d0) / 0.035) + 1));
      if (t >= d0) {
        if (t < d0 + s.length * 0.035 + 0.25) { tstr(g, s, MG, y, dcw, 'amber', 1, n); tstr(g, s, MG, y, dcw, 'hot', 0.4, n); }
        else inverse(g, s, MG, y, dcw, 1);                                           // the deadline flips to inverse video on the beat after typing
        cx = MG + n * dcw + dcw * 0.3; cy = y; ccw = dcw;
      }
      y += dcw * 2 + 30;
    }
    if (cue.sub) {
      const rows = ctaSubRows(cue);
      let s0 = cue.t0 + 2.6;
      rows.forEach((r) => { typedLine(g, r, MG, y, scw, s0, t, { step: 0.012, a: 0.92 }); s0 = endTime(r, s0, { step: 0.012 }) + 0.1; y += scw * 2 + 6; });
    }
    // the cursor stops blinking for the final held state
    const still = t > TL.duration - 3;
    if (still || blinkOn(t) || lt < 1.5) cursor(g, cx, cy, ccw, 0.9);
  }

  // ---------------- CRT post ----------------
  let PST = null;
  function initPost() {
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    PST = { h1: mk(960, 540), h2: mk(480, 270), h3: mk(240, 135), h4: mk(120, 68), scan: mk(W, H), glass: mk(W, H) };
    const s = PST.scan.getContext('2d');
    s.fillStyle = 'rgba(0,0,0,0.34)'; for (let y = 0; y < H; y += 4) s.fillRect(0, y + 2, W, 2);
    const q = PST.glass.getContext('2d');
    q.drawImage(PST.scan, 0, 0);
    // curved glass: rounded mask, soft inner shadow at the curvature, warm unlit edge, faint reflection
    const inner = new Path2D(); inner.roundRect(22, 18, W - 44, H - 36, 70);
    const outer = new Path2D(); outer.rect(-200, -200, W + 400, H + 400); outer.addPath(inner);
    q.save(); q.shadowColor = 'rgba(0,0,0,0.95)'; q.shadowBlur = 70; q.fillStyle = C.bezel; q.fill(outer, 'evenodd'); q.restore();
    q.fillStyle = C.bezel; q.fill(outer, 'evenodd');
    const rg = q.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 1.05);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.5)');
    q.save(); q.clip(inner); q.fillStyle = rg; q.fillRect(0, 0, W, H);
    const lg = q.createLinearGradient(200, 60, 900, 600); lg.addColorStop(0, 'rgba(255,225,190,0.022)'); lg.addColorStop(1, 'rgba(255,235,210,0)');
    q.fillStyle = lg; q.beginPath(); q.ellipse(560, 260, 620, 230, -0.32, 0, Math.PI * 2); q.fill();
    q.restore();
  }
  function post(g, c) {
    if (!PST) initPost();
    const P = PST;
    const d = (dst, src) => { const x = dst.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(src, 0, 0, dst.width, dst.height); };
    const x2 = P.h2.getContext('2d'); x2.imageSmoothingQuality = 'high'; d(P.h2, g.canvas); d(P.h3, P.h2); d(P.h4, P.h3);
    g.save();
    g.globalCompositeOperation = 'lighter';
    const e = c.energy || 0.5;
    g.globalAlpha = 0.5 + 0.12 * e; g.drawImage(P.h3, 0, 0, W, H);
    g.globalAlpha = 0.16; g.drawImage(P.h4, 0, 0, W, H);
    g.restore();
    g.drawImage(P.glass, 0, 0);
    g.fillStyle = `rgba(0,0,0,${(0.012 * M.hash(c.frame * 0.37)).toFixed(4)})`; g.fillRect(0, 0, W, H);
  }

  window.STYLE = {
    name: 'asciicrt',
    fonts: [`400 100px "${FONT}"`, `400 160px "${FONT}"`],
    bg,
    cues: { title: titleCue, lyric: lyricCue, fact: factCue, facts: factsCue, caption: captionCue, cta: ctaCue },
    post,
  };
})();
