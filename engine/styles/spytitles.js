/* STYLE: spytitles — 60s cut-paper title sequence (Saul Bass / Maurice Binder grammar).
 * Ported from Lemo-Opuscar "spy-titles" (MIT, (c) 2026 LemoLab), adapted to typographic cues.
 * Four inks, flat, no gradients: black 1B1714, cream EFE4C9, red B5301B (a ground ink), mustard E2A52A
 * (the one accent: hero word / deadline, always black type on a mustard cut strip or mustard type on black).
 * Every shape and every display letter is a scissor-cut polygon: glyph raster -> marching squares ->
 * resample ~every 4–9 px -> seeded normal noise + rare notch, cached once in local space (edges never crawl).
 * Grounds hard-cut on line starts and (choruses) downbeats. Props move on twos; word onsets are exact.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const INK = { black: '#1B1714', cream: '#EFE4C9', red: '#B5301B', mustard: '#E2A52A' };
  const G = {
    red: { name: 'red', bg: '#B5301B', ink: INK.cream, dark: '#9A2A18', alt: INK.black },
    black: { name: 'black', bg: '#1B1714', ink: INK.cream, dark: '#3A322B', alt: '#B5301B' },
    cream: { name: 'cream', bg: '#EFE4C9', ink: INK.black, dark: '#D6C398', alt: '#C3A974' },
  };
  const D = 'Bebas Neue', A = 'Anton', U = 'Space Grotesk';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const q2 = (t) => Math.floor(t * 12) / 12;

  // ---------------- scissor-cut geometry ----------------
  function cutLoop(pts, seed, amp, step) {
    // resample a closed polyline every `step` px, then displace along the normal
    const n = pts.length; if (n < 3) return pts;
    let L = 0; const seg = [];
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push(l); L += l; }
    const m = Math.max(6, Math.round(L / step)), ds = L / m, R = [];
    let si = 0, acc = 0;
    for (let k = 0; k < m; k++) {
      const d = k * ds;
      while (si < n - 1 && acc + seg[si] < d) { acc += seg[si]; si++; }
      const a = pts[si], b = pts[(si + 1) % n], u = seg[si] ? (d - acc) / seg[si] : 0;
      R.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, d]);
    }
    const out = [];
    for (let k = 0; k < m; k++) {
      const p = R[(k - 1 + m) % m], q = R[(k + 1) % m], c = R[k];
      let nx = q[1] - p[1], ny = -(q[0] - p[0]); const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      let d = M.noise(c[2] / 46, seed) * amp + M.noise(c[2] / 13, seed + 3) * amp * 0.35;
      if (M.hash(seed * 13.7 + k * 1.31) < 0.022) d -= 1.6;
      out.push([c[0] + nx * d, c[1] + ny * d]);
    }
    return out;
  }
  function pathOf(loops) { const p = new Path2D(); for (const l of loops) { p.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length; i++) p.lineTo(l[i][0], l[i][1]); p.closePath(); } return p; }
  const SHAPE = new Map();
  // any polygon (local coords) -> cached cut Path2D
  function cutPoly(key, pts, seed, amp = 1.8) {
    let p = SHAPE.get(key); if (p) return p;
    p = pathOf([cutLoop(pts, seed, amp, 9)]); SHAPE.set(key, p); return p;
  }
  function rectPts(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  function circPts(cx, cy, r, n = 96) { const P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return P; }

  // ---------------- cut glyphs: raster -> marching squares -> cut loops ----------------
  const GLY = new Map();
  const scratch = document.createElement('canvas'); const sx = scratch.getContext('2d', { willReadFrequently: true });
  function cutText(str, size, family) {
    size = Math.round(size); const key = str + '|' + size + '|' + family;
    let r = GLY.get(key); if (r) return r;
    sx.font = M.font(size, family, 400); if ('letterSpacing' in sx) sx.letterSpacing = '0px';
    const mt = sx.measureText(str), pad = 8;
    const asc = Math.ceil(Math.max(mt.actualBoundingBoxAscent, size * 0.75)), desc = Math.ceil(Math.max(mt.actualBoundingBoxDescent, 2));
    const left = Math.ceil(Math.max(mt.actualBoundingBoxLeft, 0));
    const w = Math.ceil(Math.max(mt.width, mt.actualBoundingBoxRight) + left) + pad * 2, h = asc + desc + pad * 2;
    scratch.width = w; scratch.height = h;
    sx.font = M.font(size, family, 400); sx.fillStyle = '#fff'; sx.textBaseline = 'alphabetic';
    const ox = pad + left, oy = pad + asc;
    sx.fillText(str, ox, oy);
    const data = sx.getImageData(0, 0, w, h).data;
    const s = size > 170 ? 3 : 2, nx = Math.floor((w - 1) / s) + 1, ny = Math.floor((h - 1) / s) + 1;
    const V = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[j * nx + i] = data[((j * s) * w + i * s) * 4 + 3] / 255;
    const val = (i, j) => V[j * nx + i];
    const pos = new Map(), adj = new Map();
    const hId = (i, j) => (j * nx + i) * 2, vId = (i, j) => (j * nx + i) * 2 + 1;
    const pt = (id) => {
      if (pos.has(id)) return id;
      const k = id >> 1, i = k % nx, j = (k - i) / nx;
      if (id & 1) { const a = val(i, j), b = val(i, j + 1), u = (0.5 - a) / ((b - a) || 1e-6); pos.set(id, [i * s - ox, (j + M.clamp(u)) * s - oy]); }
      else { const a = val(i, j), b = val(i + 1, j), u = (0.5 - a) / ((b - a) || 1e-6); pos.set(id, [(i + M.clamp(u)) * s - ox, j * s - oy]); }
      return id;
    };
    const link = (a, b) => { pt(a); pt(b); (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const tl = val(i, j) > 0.5, tr = val(i + 1, j) > 0.5, br = val(i + 1, j + 1) > 0.5, bl = val(i, j + 1) > 0.5;
      const c = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
      if (c === 0 || c === 15) continue;
      const T = hId(i, j), B = hId(i, j + 1), Lf = vId(i, j), Rt = vId(i + 1, j);
      switch (c) {
        case 1: link(Lf, B); break; case 2: link(B, Rt); break; case 3: link(Lf, Rt); break; case 4: link(T, Rt); break;
        case 5: link(T, Rt); link(Lf, B); break; case 6: link(T, B); break; case 7: link(T, Lf); break; case 8: link(T, Lf); break;
        case 9: link(T, B); break; case 10: link(T, Lf); link(B, Rt); break; case 11: link(T, Rt); break; case 12: link(Lf, Rt); break;
        case 13: link(Rt, B); break; case 14: link(Lf, B); break;
      }
    }
    const seen = new Set(), loops = [], seed = (M.hash(key.length * 7.1 + size) * 1000) | 0;
    const amp = M.clamp(1.0 + size / 300, 1.2, 2.2), step = M.clamp(size * 0.032, 3.5, 8.5);
    for (const start of adj.keys()) {
      if (seen.has(start)) continue;
      const loop = []; let prev = -1, cur = start;
      while (cur !== undefined && !seen.has(cur)) {
        seen.add(cur); loop.push(pos.get(cur));
        const nb = adj.get(cur); const nxt = nb[0] !== prev ? nb[0] : nb[1]; prev = cur; cur = nxt;
      }
      if (loop.length > 4) loops.push(cutLoop(loop, seed + loops.length * 17, amp, step));
    }
    const width = M.measure(sx, str, { size, family });
    r = { path: pathOf(loops), width }; GLY.set(key, r); return r;
  }
  const CAPH = {};
  function capH(family) { if (!(family in CAPH)) { sx.font = M.font(100, family, 400); CAPH[family] = sx.measureText('H').actualBoundingBoxAscent / 100; } return CAPH[family]; }

  // paper piece: cut gap in ground colour, small paper shadow, flat ink
  function piece(g, path, color, K, o = {}) {
    if (o.gap !== false) { g.lineJoin = 'round'; g.strokeStyle = K.bg; g.lineWidth = o.gapW || 4.8; g.stroke(path); }
    if (o.shadow !== false) { g.shadowColor = 'rgba(20,10,5,0.32)'; g.shadowBlur = o.blur || 5; g.shadowOffsetX = o.sdx ?? 3; g.shadowOffsetY = o.sdy ?? 4; }
    g.fillStyle = color; g.fill(path, 'evenodd');
    g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0;
  }
  function drawWord(g, str, size, family, x, y, color, K, o = {}) {
    const r = cutText(str, size, family);
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.scale && o.scale !== 1) g.scale(o.scale, o.scale);
    piece(g, r.path, color, K, o); g.restore();
    return r.width;
  }
  // mustard cut strip behind a word (hero accent)
  function strip(g, key, x, y, w, h, color, K, rot = 0) {
    const p = cutPoly('strip|' + key + '|' + Math.round(w) + '|' + Math.round(h), rectPts(0, 0, w, h), (M.hash(w + h) * 999) | 0, 1.6);
    g.save(); g.translate(x, y); g.rotate(rot); piece(g, p, color, K, { gapW: 4 }); g.restore();
  }

  // ---------------- scene plan (cuts, grounds, set templates) ----------------
  const TPL = {
    title: ['bars', 'circle'], verse: ['bars', 'diag', 'steps', 'arrow', 'split'], pre: ['bars', 'arrow', 'diag'],
    chorus: ['circle', 'split', 'bars', 'diag'], call: ['circle'], bridge: ['diag', 'steps'], outro: ['circle', 'split', 'bars'],
    fact: ['steps', 'split', 'arrow'], facts: ['diag', 'bars', 'circle', 'split'], cta: ['circle'],
  };
  const GROUNDS = {
    title: ['cream', 'red'], verse: ['cream', 'red', 'black'], pre: ['red', 'black'], chorus: ['black', 'red'], call: ['black'],
    bridge: ['cream', 'black'], outro: ['red', 'black'], fact: ['black', 'red'], facts: ['red', 'black', 'cream'], cta: ['black'],
  };
  const SC = [];
  (function plan() {
    const raw = [];
    for (const c of CUES) {
      if (c.type === 'caption') continue;
      const kind = c.type === 'lyric' ? (c.section || 'verse') : c.type;
      raw.push({ t: c.t0, kind, cue: c });
      if (c.type === 'lyric') c.lines.forEach((l, i) => {
        if (i > 0 || l.t0 - c.t0 > 1.0) raw.push({ t: Math.max(c.t0, l.t0 - 0.06), kind, cue: c });
        if (c.section === 'chorus' || c.section === 'outro') for (const d of M.A.downbeats) if (d > l.t0 + 0.5 && d < l.t1 - 0.35) raw.push({ t: d, kind, cue: c, swap: true });
      });
      if (c.type === 'facts') c.items.forEach((it, i) => { if (i > 0) raw.push({ t: it.t, kind, cue: c }); });
    }
    raw.sort((a, b) => a.t - b.t);
    const r = M.rng(4242); let prevG = '', prevT = '', fi = 0;
    for (const s of raw) {
      if (SC.length && s.t - SC[SC.length - 1].t < 0.34) { if (!s.swap) Object.assign(SC[SC.length - 1], { kind: s.kind, cue: s.cue }); continue; }
      let gname, tpl;
      if (s.swap) { gname = prevG === 'red' ? 'black' : 'red'; tpl = prevT; }
      else {
        const gl = GROUNDS[s.kind] || GROUNDS.verse;
        if (s.kind === 'title') gname = s.cue === CUES[0] ? 'cream' : 'red';
        else if (s.kind === 'facts') gname = gl[(fi++) % gl.length];
        else { const opts = gl.filter((x) => x !== prevG); gname = opts.length ? opts[Math.floor(r() * opts.length)] : gl[0]; }
        const tl = TPL[s.kind] || TPL.verse;
        if (s.kind === 'title') tpl = s.cue === CUES[0] ? 'bars' : 'circle';
        else { const opts = tl.filter((x) => x !== prevT); tpl = opts.length ? opts[Math.floor(r() * opts.length)] : tl[0]; }
      }
      SC.push({ t: s.t, kind: s.kind, cue: s.cue, g: gname, tpl, seed: 100 + SC.length * 37, swap: !!s.swap });
      prevG = gname; prevT = tpl;
    }
  })();
  const sceneAt = (t) => { let k = 0; for (let i = 0; i < SC.length; i++) if (SC[i].t <= t + 1e-6) k = i; else break; return SC[k]; };
  const countIn = (arr, a, b) => { let n = 0; for (const v of arr) { if (v > a && v <= b) n++; else if (v > b) break; } return n; };
  // bridge stop-time: the set freezes for four beats where the bridge enters (was a fixed 128.3 s; none if the film has no bridge)
  const BRIDGE = CUES.find((c) => c.type === 'lyric' && c.section === 'bridge');
  const STOP = BRIDGE ? [BRIDGE.t0, BRIDGE.t0 + 4 * 60 / (M.A.bpm || 152)] : [Infinity, Infinity];
  // the film's own title text (for frames before the first cue and an empty end card)
  const TITLES = CUES.filter((c) => c.type === 'title' && c.text);
  const MAIN = String(TL.title || (TITLES.slice().sort((a, b) => b.text.split(' ').length - a.text.split(' ').length)[0] || {}).text || '').trim();
  const FIRST = CUES.find((c) => c.type !== 'caption');
  const FIRST_T0 = FIRST ? FIRST.t0 : Infinity;
  // the cta date (the deadline) and generic date shapes ("OCT 21", "MAR 31, 2027") get the mustard treatment
  const CTA = CUES.find((c) => c.type === 'cta');
  const normU = (x) => String(x || '').toUpperCase().replace(/\s+/g, ' ').trim();
  const DATE_RE = /\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\.?\s+\d/i;
  const isDeadline = (big) => { const b = normU(big); return !!b && ((CTA && CTA.date && normU(CTA.date).includes(b)) || DATE_RE.test(b)); };

  // ---------------- set templates (props in darker ground / the alt ink, never accent) ----------------
  function setBars(g, sc, K, pt, chorus) {
    const r = M.rng(sc.seed); const nb = countIn(M.A.beats, sc.t, pt), nd = countIn(M.A.downbeats, sc.t, pt);
    let x = 40 + r() * 80; const bars = [];
    while (x < W - 40) { const w = 26 + r() * (chorus ? 150 : 110); bars.push({ x, w, h: r() < 0.5 ? H + 40 : H * (0.35 + r() * 0.5), alt: r() < (chorus ? 0.35 : 0.18), up: r() < 0.4 }); x += w + 60 + r() * 170; }
    const jump = (M.rng(sc.seed + nd * 7)() - 0.5) * 110 * (nd > 0 ? 1 : 0);
    bars.forEach((b, k) => {
      const showAt = k < Math.ceil(bars.length * 0.6) ? 0 : k - Math.ceil(bars.length * 0.6) + 1;
      if (nb < showAt && sc.t > 0.01) return;
      const lt = q2(pt - (showAt ? M.beat(Math.max(0, M.beatIndex(sc.t) + showAt)) : sc.t));
      const drop = showAt && sc.t > 0.01 ? M.clamp(lt * 6) : 1;
      const p = cutPoly('bar|' + sc.seed + '|' + k, rectPts(0, 0, b.w, b.h), sc.seed + k, 2);
      g.save(); g.translate(b.x + jump * (k % 2 ? 1 : -0.6), b.up ? H - b.h + (1 - drop) * b.h : -20 - (1 - drop) * b.h);
      piece(g, p, b.alt ? K.alt : K.dark, K); g.restore();
    });
  }
  function setDiag(g, sc, K, pt) {
    const nd = countIn(M.A.downbeats, sc.t, pt), r = M.rng(sc.seed), cell = 170, a = -Math.PI / 6;
    g.save(); g.translate(W / 2, H / 2); g.rotate(a); g.translate((nd % 2) * cell * 0.5, 0);
    const L = 2600;
    for (let k = -8; k <= 8; k++) { const p = cutPoly('dg|' + k, rectPts(-L / 2, -6, L, 12), 300 + k, 1.6); g.save(); g.translate(0, k * cell); piece(g, p, K.dark, K, { shadow: false }); g.restore(); }
    for (let k = -9; k <= 9; k++) { const p = cutPoly('dv|' + k, rectPts(-5, -L / 2, 10, L), 400 + k, 1.6); g.save(); g.translate(k * cell * 1.3, 0); piece(g, p, K.dark, K, { shadow: false }); g.restore(); }
    // one solid cell in the alt ink jumps to a new cell on every downbeat
    const rr = M.rng(sc.seed + nd * 13); const ci = Math.floor(rr() * 6) - 1, cj = Math.floor(rr() * 4) - 2;
    const pc = cutPoly('dc', rectPts(0, 0, cell * 1.3 - 14, cell - 16), 77, 1.8);
    g.translate(ci * cell * 1.3 + 7, cj * cell + 8); piece(g, pc, K.alt, K); g.restore();
  }
  function setCircle(g, sc, K, pt) {
    const nb = countIn(M.A.beats, sc.t, pt), r = M.rng(sc.seed), lt = q2(pt - sc.t);
    const cta = sc.kind === 'cta'; const cx = cta ? W * 0.80 : W * (0.62 + r() * 0.14), cy = cta ? H * 0.40 : H * (0.46 + r() * 0.1), R = cta ? H * 0.34 : H * (0.40 + r() * 0.06);
    const s = sc.swap ? 1 : 0.86 + 0.14 * M.clamp(lt * 8);
    const p = cutPoly('circ', circPts(0, 0, 1000, 140), 51, 1.9);
    g.save(); g.translate(cx, cy); g.scale(s * R / 1000, s * R / 1000); piece(g, p, K.alt, K, { gapW: 4.8 * 1000 / R, blur: 5, sdx: 3 * 1000 / R, sdy: 4 * 1000 / R }); g.restore();
    if (sc.kind === 'cta') return;
    // a smaller disc steps around the rim, one position per beat (on twos)
    const a = -Math.PI * 0.75 + nb * 0.55, rr = R * 0.24;
    const pd = cutPoly('disc', circPts(0, 0, 1000, 80), 52, 1.9);
    g.save(); g.translate(cx + Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8); g.scale(rr / 1000, rr / 1000); piece(g, pd, K.dark, K, { gapW: 4.8 * 1000 / rr, shadow: false }); g.restore();
  }
  function setSplit(g, sc, K, pt) {
    const nd = countIn(M.A.downbeats, sc.t, pt), r = M.rng(sc.seed);
    const off = (nd % 3) * 70, x0 = W * (0.30 + r() * 0.15) + off;
    const p = cutPoly('split|' + Math.round(x0), [[x0, H + 40], [W + 60, H * 0.08 + off * 0.3], [W + 60, H + 40]], 61, 2.2);
    piece(g, p, K.alt, K);
    const b = cutPoly('splitb|' + Math.round(x0), [[x0 - 120, H + 40], [W + 60, H * 0.08 + off * 0.3 - 150], [W + 60, H * 0.08 + off * 0.3 - 110], [x0 - 70, H + 40]], 62, 1.8);
    piece(g, b, K.dark, K);
  }
  function setSteps(g, sc, K, pt) {
    const nb = countIn(M.A.beats, sc.t, pt), r = M.rng(sc.seed), n = 7, sw = 250, sh = 92, x0 = W - n * sw - 10;
    for (let k = 0; k < n; k++) {
      if (k >= 3 + nb) break;
      const p = cutPoly('step|' + k, rectPts(0, 0, sw - 6, (k + 1) * sh + 40), 500 + k, 2);
      g.save(); g.translate(x0 + k * sw, H - (k + 1) * sh); piece(g, p, k === (nb + 3) % n ? K.alt : K.dark, K); g.restore();
    }
  }
  function setArrow(g, sc, K, pt) {
    const nd = countIn(M.A.downbeats, sc.t, pt), lt = q2(pt - sc.t), r = M.rng(sc.seed);
    const y = H * (r() < 0.5 ? 0.78 : 0.2), len = 1300, th = 120;
    const P = [[0, -th / 2], [len, -th / 2], [len, -th * 1.6], [len + 300, 0], [len, th * 1.6], [len, th / 2], [0, th / 2]];
    const p = cutPoly('arrow', P, 71, 2.2);
    const x = -len * 0.55 + (1 - M.clamp(lt * 4)) * -900 + Math.min(nd, 6) * 70;
    g.save(); g.translate(x, y); piece(g, p, K.alt, K); g.restore();
    const p2 = cutPoly('arrow2', P, 72, 2.2);
    g.save(); g.translate(x - 380, y + (y > H / 2 ? -230 : 230)); g.scale(0.6, 0.6); piece(g, p2, K.dark, K, { gapW: 8 }); g.restore();
  }
  const SET = { bars: setBars, diag: setDiag, circle: setCircle, split: setSplit, steps: setSteps, arrow: setArrow };

  // ---------------- paper texture (baked once) ----------------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  const PAPER = mk(W, H, (x) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); const r = M.rng(9);
    for (let i = 0; i < 260; i++) { const px = r() * W, py = r() * H, rad = 40 + r() * 200; const gr = x.createRadialGradient(px, py, 0, px, py, rad); gr.addColorStop(0, `rgba(150,120,90,${0.025 + r() * 0.035})`); gr.addColorStop(1, 'rgba(150,120,90,0)'); x.fillStyle = gr; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
    x.lineWidth = 1; for (let i = 0; i < 700; i++) { const px = r() * W, py = r() * H, a = r() * TAU, l = 6 + r() * 26; x.strokeStyle = `rgba(120,95,70,${0.06 + r() * 0.08})`; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 0.7) * l * 0.5, py + Math.sin(a + 0.7) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    for (let i = 0; i < 14; i++) { const py = r() * H; x.fillStyle = `rgba(140,110,80,${0.02 + r() * 0.025})`; x.fillRect(0, py, W, 6 + r() * 30); }
  });
  const VOID = [0, 1, 2].map((k) => mk(W, H, (x) => { const r = M.rng(70 + k); x.fillStyle = 'rgba(239,228,201,0.55)'; for (let i = 0; i < 1400; i++) { const s = 0.7 + r() * 1.7; x.fillRect(r() * W, r() * H, s, s); } }));

  // ---------------- lyric layout (cached per line) ----------------
  const LAY = new Map();
  function lineLayout(g, cue, li) {
    const key = cue.t0 + '|' + li; let L = LAY.get(key); if (L) return L;
    const line = cue.lines[li], words = line.words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    const maxW = W - MG * 2 - 60, hero = !!cue.hero;
    const sizes = hero ? [330, 300, 270, 240, 215, 190, 165, 140, 124] : [270, 240, 215, 190, 165, 140, 124, 112];
    let pick = null;
    for (const maxRows of [2, 3]) {
      for (const s of sizes) { const lay = M.layoutWords(g, words, { size: s, family: D, maxW, lineH: 0.96, spaceMul: 1.1 }); if (lay.rows <= maxRows) { pick = { lay, size: s }; break; } }
      if (pick) break;
    }
    if (!pick) pick = { lay: M.layoutWords(g, words, { size: 112, family: D, maxW, lineH: 0.96 }), size: 112 };
    const ch = capH(D) * pick.size, bh = (pick.lay.rows - 1) * pick.size * 0.96 + ch;
    const cap = capOver(line.t0 - 0.3, line.t1 + 0.3);
    const r = M.rng(Math.round(line.t0 * 100));
    let top = H * (0.44 + r() * 0.08) - bh / 2;
    top = Math.max(MG + 40, Math.min(top, (cap ? H - 250 : H - MG - 30) - bh));
    const jit = pick.lay.map(() => ({ rot: (r() * 2 - 1) * 0.8 * Math.PI / 180, dy: (r() * 2 - 1) * 1.5 }));
    L = { lay: pick.lay, size: pick.size, top, ch, jit, x0: MG + 30 }; LAY.set(key, L); return L;
  }

  let K = G.cream, SCN = SC[0];
  function title(g, str, cx, y, maxW, sizeMax, K, lt, o = {}) {
    // jaunty cut title: alternate Anton/Bebas letters, uneven scale, staggered baselines, ±3° rotation
    str = String(str || '').toUpperCase();
    const r = M.rng(o.seed || 5), chars = [...str];
    const spec = chars.map((ch, i) => ({ ch, fam: (i + (o.seed || 0)) % 3 === 1 ? A : D, sc: 0.9 + r() * 0.2, rot: (r() * 2 - 1) * 3 * Math.PI / 180, dy: (r() * 2 - 1) * 0.045 }));
    const wAt = (size) => spec.reduce((a, s) => a + (s.ch === ' ' ? size * 0.28 : M.measure(g, s.ch, { size: size * s.sc * (s.fam === A ? 0.86 : 1), family: s.fam })) + size * 0.02, 0);
    let size = sizeMax; const w0 = wAt(100); size = Math.min(sizeMax, 100 * maxW / w0);
    size = Math.round(size);
    if (o.dry || !str.trim()) return { size, w: str.trim() ? wAt(size) : 0 };
    let x = o.align === 'left' ? cx : cx - wAt(size) / 2; let k = 0;
    const out = [];
    spec.forEach((s, i) => {
      if (s.ch === ' ') { x += size * 0.3; return; }
      const sz = Math.round(size * s.sc * (s.fam === A ? 0.86 : 1));
      const at = (o.stagger || 0) * k++, lk = lt - at;
      if (lk < 0) { x += M.measure(g, s.ch, { size: sz, family: s.fam }) + size * 0.02; return; }
      const land = M.clamp(q2(lk) * 6);  // two frames on twos
      const col = o.color ? o.color(i, s) : K.ink;
      const wch = drawWord(g, s.ch, sz, s.fam, x, y + s.dy * size, col, o.color ? { bg: INK.mustard } : K, { rot: s.rot * (2 - land), scale: 1 + (1 - land) * 0.25 });
      out.push(x); x += wch + size * 0.02;
    });
    return { size, w: wAt(size) };
  }

  // split a title into 1..maxRows balanced rows; the smallest row count that keeps the size >= minSize
  function titleRows(g, str, maxW, sizeMax, minSize, maxRows, seed) {
    const words = String(str || '').toUpperCase().split(/\s+/).filter(Boolean);
    let best = null;
    for (let n = 1; n <= Math.min(maxRows, Math.max(1, words.length)); n++) {
      const total = words.join(' ').length, rows = [[]]; let acc = 0;
      words.forEach((w, i) => { if (rows.length < n && acc > 0 && acc + w.length / 2 > total * rows.length / n) rows.push([]); rows[rows.length - 1].push(w); acc += w.length + 1; });
      const rs = rows.map((r) => r.join(' '));
      const size = Math.min(...rs.map((r) => title(g, r, 0, 0, maxW, sizeMax, K, 0, { seed, dry: true }).size));
      best = { rows: rs, size }; if (size >= minSize) break;
    }
    return best;
  }
  // a stacked block of title rows (cut letters), baselines centred on yMid, kept inside [yTop, yBot]
  function titleBlock(g, str, x, yMid, yTop, yBot, maxW, sizeMax, lt, o = {}) {
    const B = titleRows(g, str, maxW, sizeMax, o.min || 110, o.rows || 3, o.seed || 3);
    if (!B) return;
    const lh = B.size * 0.98, n = B.rows.length, ch = B.size * 0.88;
    let y0 = yMid - (n - 1) * lh / 2;
    y0 = Math.min(y0, yBot - (n - 1) * lh); y0 = Math.max(y0, yTop + ch);
    B.rows.forEach((r, i) => title(g, r, x, y0 + i * lh, 1e9, B.size, K, lt - i * 0.25, { ...o, seed: (o.seed || 3) + i, align: 'left' }));
  }
  function kicker(g, str, size, track, strip8, key) {
    const kt = String(str).toUpperCase(), maxW = W - MG * 2;
    const ks = Math.max(22, Math.min(size, size * maxW / (M.measure(g, kt, { size, family: U, weight: 700, tracking: track }) || 1)));
    M.text(g, kt, MG, MG + 34, { size: ks, family: U, weight: 700, tracking: track, color: K.ink });
    if (strip8) strip(g, key, MG, MG + 52, Math.min(maxW, M.measure(g, kt, { size: ks, family: U, weight: 700, tracking: track })), 8, K.ink, K);
  }

  window.STYLE = {
    name: 'spytitles',
    fonts: [`400 100px "${D}"`, `400 100px "${A}"`, `700 30px "${U}"`, `600 30px "${U}"`, `500 30px "${U}"`],
    bg(g, c) {
      const t = c.t; SCN = sceneAt(t); K = G[SCN.g];
      g.fillStyle = K.bg; g.fillRect(0, 0, W, H);
      let pt = q2(t); if (t >= STOP[0] && t < STOP[1]) pt = STOP[0];
      const chorus = SCN.kind === 'chorus' || SCN.kind === 'outro';
      g.save(); SET[SCN.tpl](g, SCN, K, Math.max(pt, SCN.t), chorus); g.restore();
      // before the first cue: the film's title is already on the set, so frame 0 is a finished card
      if (t < FIRST_T0 && MAIN) { g.save(); titleBlock(g, MAIN, MG - 6, H * 0.6, MG + 90, H - MG - 110, W - MG * 2 - 40, 330, 99, { seed: 3, color: () => K.ink }); g.restore(); }
    },
    cues: {
      title(g, cue, c) {
        const { lt } = c;
        const first = cue === CUES[0];
        if (cue.kicker) kicker(g, cue.kicker, 28, 0.2, true, 'kick' + first);
        const text = String(cue.text || '').trim(), words = text.split(/\s+/).filter(Boolean);
        // three-band title: the lead-in words, the key word on a mustard strip, the tail
        // (the song had THE DEPUTY'S / MAXIMALIST / TEAM; the key word now comes from M.key / M.hero, longest first)
        let hi = -1;
        for (const test of [M.key, M.hero]) { if (hi >= 0) break; words.forEach((w, i) => { if (test(w) && (hi < 0 || w.length > words[hi].length)) hi = i; }); }
        if (hi < 0) words.forEach((w, i) => { if (hi < 0 || w.length > words[hi].length) hi = i; });
        const l1 = words.slice(0, hi).join(' '), l2 = words[hi] || '', l3 = words.slice(hi + 1).join(' ');
        const fw = W - MG * 2 - 60, fits = (str, sz, min) => !str || title(g, str, 0, 0, fw, sz, K, 0, { dry: true }).size >= min;
        const bands = !first && words.length >= 2 && fits(l1, 170, 100) && fits(l2, 290, 130) && fits(l3, 250, 100);
        if (!bands) {
          titleBlock(g, text, MG - 6, first ? H * 0.6 : H * 0.55, MG + 90, H - MG - 110, W - MG * 2 - 40, 330, first ? 99 : lt, first ? { seed: 3, color: () => K.ink } : { seed: 3, stagger: 1 / 24 });
        } else {
          title(g, l1, MG - 4, MG + 250, fw, 170, K, lt, { seed: 1, align: 'left', stagger: 1 / 24 });
          const r2 = title(g, l2, MG - 4, MG + 520, W - MG * 2 - 60, 290, K, -9, { seed: 2, align: 'left' });
          const w2 = r2.w, ch2 = r2.size * 0.78;
          if (lt > 0.5) strip(g, 'm2', MG - 26, MG + 520 - ch2 - 26, w2 + 52, ch2 + 54, INK.mustard, K, -0.012);
          title(g, l2, MG - 4, MG + 520, W - MG * 2 - 60, 290, K, lt - 0.5, { seed: 2, align: 'left', stagger: 1 / 24, color: () => INK.black });
          title(g, l3, MG - 4, MG + 780, fw, 250, K, lt - 0.95, { seed: 4, align: 'left', stagger: 1 / 24 });
        }
        if (cue.sub) {
          const a = first ? 1 : M.clamp((lt - 1.4) * 8);
          if (a > 0) { const y = first ? H - MG - 14 : H - MG - 14; const ss = Math.max(26, Math.min(38, 38 * (W - MG * 2) / (M.measure(g, cue.sub, { size: 38, family: U, weight: 600 }) || 1))), sw = M.measure(g, cue.sub, { size: ss, family: U, weight: 600 });
            const x = MG + (1 - M.ease.outExpo(a)) * -(sw + 200);
            M.text(g, cue.sub, x, y, { size: ss, family: U, weight: 600, color: K.ink }); }
        }
      },

      lyric(g, cue, c) {
        const { t } = c;
        const li = M.lineAt(cue, t), line = cue.lines[li];
        if (!line || t < line.t0 - 0.25) return;
        const next = cue.lines[li + 1];
        const gapAfter = (next ? next.t0 : cue.t1) - line.t1;
        const exitT = gapAfter > 0.45 ? line.t1 + 0.1 : Infinity;
        if (t > exitT + 0.16) return;
        const ex = exitT === Infinity ? 0 : M.ease.inExpo(M.map(t, exitT, exitT + 0.16));
        const L = lineLayout(g, cue, li), size = L.size;
        for (let k = 0; k < L.lay.length; k++) {
          const w = L.lay[k], j = L.jit[k];
          const x = L.x0 + w.x + (w.row % 2 ? 1 : -1) * ex * (W + 200), y = L.top + L.ch + w.y + j.dy;
          const lt = t - (w.s - 0.06), hero = HERO.test(w.w);
          if (lt < 0) continue;
          const sl = M.e(lt, 0, 0.12), sc = 1 + 0.1 * (1 - sl);
          g.save(); g.translate(x + w.width / 2, y); g.scale(sc, sc); g.translate(-w.width / 2, 0);
          if (hero) strip(g, w.w + size, -18, -L.ch - 20, w.width + 36, L.ch + 42, INK.mustard, K, j.rot * 1.5);
          drawWord(g, w.w, size, D, 0, 0, hero ? INK.black : K.ink, hero ? { bg: INK.mustard } : K, { rot: j.rot, sdx: 3 + (1 - sl) * 6, sdy: 4 + (1 - sl) * 8 });
          g.restore();
        }
      },

      fact(g, cue, c) {
        const { lt } = c;
        const deadline = isDeadline(cue.big);   // was /OCT/: now the cta date or any date shape
        if (cue.kicker) kicker(g, cue.kicker, 30, 0.2, true, 'fk' + String(cue.kicker).length);
        const big = String(cue.big || '').toUpperCase(), maxW = W - MG * 2 - 40;
        let size = Math.round(Math.min(430, M.fit(g, big, maxW, { family: D }, 140, 430)) / 10) * 10;
        const ch = capH(D) * size, y = MG + 120 + ch;
        let x = MG - 4; const chars = [...big];
        chars.forEach((chr, i) => {
          const cw = M.measure(g, chr, { size, family: D }); if (chr === ' ') { x += cw; return; }
          const lk = lt - i / 12; if (lk < 0) { x += cw; return; }
          const land = M.clamp(q2(lk) * 6);
          const rot = ((M.hash(i * 3.3 + size) * 2 - 1) * 0.8 * Math.PI) / 180;
          drawWord(g, chr, size, D, x, y + (M.hash(i * 7.7) * 2 - 1) * 1.5, deadline ? INK.mustard : K.ink, K, { rot: rot * (1 + (1 - land) * 3), scale: 1 + (1 - land) * 0.2, sdx: 4, sdy: 6, blur: 6 });
          x += cw;
        });
        const a = M.clamp((lt - 0.35) / 0.18);
        if (a > 0 && cue.label) {
          const ls = 46, lines = M.wrap(g, cue.label, 1280, { size: ls, family: U, weight: 700 });
          const sw = Math.max(...lines.map((l) => M.measure(g, l, { size: ls, family: U, weight: 700 }))) + 64, sh = lines.length * 58 + 34;
          const sy = y + 70, sx0 = MG + (1 - M.ease.outExpo(a)) * -(sw + MG + 40);
          const stripCol = K.name === 'cream' ? INK.black : INK.cream, txt = K.name === 'cream' ? INK.cream : INK.black;
          strip(g, 'lab' + cue.t0, sx0, sy, sw, sh, stripCol, K, -0.01);
          g.save(); g.translate(sx0, sy); g.rotate(-0.01);
          lines.forEach((l, i) => M.text(g, l, 32, 64 + i * 58, { size: ls, family: U, weight: 700, color: txt }));
          g.restore();
          if (cue.note) { const na = M.clamp((lt - 0.6) / 0.18); g.globalAlpha = na; M.text(g, cue.note, MG, sy + sh + 60, { size: 32, family: U, weight: 600, color: K.ink }); g.globalAlpha = 1; }
        }
      },

      facts(g, cue, c) {
        const { t } = c;
        const i = M.lastOf(cue.items, t); if (i < 0) return;
        const it = cue.items[i], lt = t - it.t;
        if (cue.kicker) kicker(g, cue.kicker, 30, 0.2, false);
        const pip = Math.min(72, (W - MG * 2) / cue.items.length);
        cue.items.forEach((_, k) => { const p = cutPoly('pip' + k + '|' + Math.round(pip), rectPts(0, 0, pip * 0.75, 14), 900 + k, 1.2); g.save(); g.translate(MG + k * pip, MG + 58); piece(g, p, k <= i ? K.ink : K.dark, K, { shadow: k <= i }); g.restore(); });
        const size = Math.round(Math.min(400, M.fit(g, it.big, W - MG * 2 - 40, { family: D }, 140, 400)) / 10) * 10;
        const ch = capH(D) * size, y = H * 0.5 + ch / 2 - 20;
        const sl = M.e(lt, 0, 0.12);
        g.save(); g.translate(MG - 4 + (1 - sl) * -60, y);
        drawWord(g, it.big, size, D, 0, 0, K.ink, K, { sdx: 4, sdy: 6, blur: 6 });
        g.restore();
        const la = M.clamp((lt - 0.12) / 0.12);
        if (la > 0 && it.label) M.text(g, String(it.label).toUpperCase(), MG + (1 - M.ease.outExpo(la)) * -300, y + 92, { size: Math.max(28, Math.min(44, 44 * (W - MG * 2) / (M.measure(g, String(it.label).toUpperCase(), { size: 44, family: U, weight: 700, tracking: 0.14 }) || 1))), family: U, weight: 700, tracking: 0.14, color: K.ink });
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const inn = M.ease.outExpo(M.clamp(lt / 0.18)), out = M.ease.inExpo(M.map(lt, dur - 0.12, dur));
        const fs = 38, lines = M.wrap(g, String(cue.text || ''), W - MG * 2 - 140, { size: fs, family: U, weight: 700 });
        if (!lines.length || !lines.join('').trim()) return;
        const tw = Math.max(...lines.map((l) => M.measure(g, l, { size: fs, family: U, weight: 700 })));
        const sw = tw + 120, sh = 70 + (lines.length - 1) * 46, x = MG + (1 - inn) * -(sw + MG + 60) - out * (sw + MG + 60), y = H - MG - sh;
        const light = K.name !== 'cream';
        const col = light ? INK.cream : INK.black, txt = light ? INK.black : INK.cream;
        const p = cutPoly('cap|' + Math.round(sw) + '|' + sh, [[0, 4], [sw - 14, 0], [sw, sh * 0.45], [sw - 6, sh], [6, sh - 2], [-8, sh * 0.55]], 1300 + Math.round(sw), 1.4);
        g.save(); g.translate(x, y); g.rotate(-1.5 * Math.PI / 180);
        piece(g, p, col, K);
        const ap = cutPoly('capArrow', [[0, -6], [22, -6], [22, -15], [42, 0], [22, 15], [22, 6], [0, 6]], 1400, 1);
        g.save(); g.translate(26, sh / 2); g.fillStyle = INK.red; g.fill(ap); g.restore();
        lines.forEach((l, i) => M.text(g, l, 84, 35 + 13 + i * 46, { size: fs, family: U, weight: 700, color: txt }));
        g.restore();
      },

      cta(g, cue, c) {
        const { lt, t } = c;
        const b0 = M.beatIndex(cue.t0) + 1, bt = (k) => M.beat(b0 + k) - cue.t0 - 0.05;
        if (cue.kicker) kicker(g, cue.kicker, 28, 0.18, false);
        // "line one|line two"; without a bar, split the words in two; an empty card falls back to the film's title
        const src = String(cue.text || '').trim() || MAIN;
        let l1, l2;
        if (src.includes('|')) [l1, l2] = src.split('|').map((s) => s.trim());
        else { const ws = src.split(/\s+/).filter(Boolean), h = Math.ceil(ws.length / 2); l1 = ws.slice(0, h).join(' '); l2 = ws.slice(h).join(' '); }
        l1 = l1 || ''; l2 = l2 || '';
        title(g, l1, MG - 4, MG + 230, W - MG * 2 - 40, 170, K, lt - bt(0), { seed: 1, align: 'left', stagger: 1 / 24 });
        const w2 = l2.split(/\s+/).filter(Boolean), a2 = w2[0] || '', b2 = w2.slice(1).join(' ');
        let s2 = title(g, a2, 0, 0, 1100, 230, K, 0, { seed: 2, dry: true }).size;
        if (b2) {
          const sb = title(g, b2, 0, 0, 600, s2, K, 0, { seed: 4, dry: true }).size;
          if (sb < s2 * 0.8) s2 = Math.min(s2, title(g, l2, 0, 0, W - MG * 2 - 80, 230, K, 0, { seed: 2, dry: true }).size);
        }
        const r2 = title(g, a2, MG - 4, MG + 470, 1e9, s2, K, lt - bt(2), { seed: 2, align: 'left', stagger: 1 / 24 });
        if (b2) title(g, b2, MG + r2.w + 40, MG + 470, W - MG * 2 - r2.w - 40, r2.size, K, lt - bt(4), { seed: 4, align: 'left', stagger: 1 / 24 });
        const da = lt - bt(6);
        if (da > 0 && cue.date) {
          const ds = Math.round(Math.min(100, 100 * (W - MG * 2 - 70) / (M.measure(g, cue.date, { size: 100, family: D, tracking: 0.04 }) || 1))), dw = M.measure(g, cue.date, { size: ds, family: D, tracking: 0.04 }) + 70;
          const x = MG + (1 - M.ease.outExpo(M.clamp(da / 0.18))) * -(dw + MG + 60);
          strip(g, 'date', x, MG + 530, dw, 128, INK.mustard, K, -0.012);
          g.save(); g.translate(x + 35, MG + 530 + 100); g.rotate(-0.012); drawWord(g, cue.date, ds, D, 0, 0, INK.black, { bg: INK.mustard }, { shadow: false, gap: false }); g.restore();
        }
        const sa = M.clamp((lt - bt(8)) / 0.2);
        if (sa > 0 && cue.sub) {
          g.globalAlpha = 1;
          const parts = String(cue.sub).split(' · ');
          if (parts.length > 4) parts.splice(3, parts.length, parts.slice(3).join(' · '));
          parts.forEach((p, i) => {
            const pa = M.clamp((lt - bt(8 + i)) / 0.15); if (pa <= 0) return;
            const ps = Math.max(24, Math.min(34, 34 * (W - MG * 2) / (M.measure(g, p, { size: 34, family: U, weight: 600 }) || 1)));
            M.text(g, p, MG + (1 - M.ease.outExpo(pa)) * -400, MG + 740 + i * 46, { size: ps, family: U, weight: 600, color: K.ink });
          });
        }
      },
    },
    post(g, c) {
      g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(PAPER, 0, 0); g.restore();
      if (K.name !== 'cream') { g.save(); g.globalAlpha = 0.35; g.drawImage(VOID[Math.floor(c.t * 12) % 3], 0, 0); g.restore(); }
      M.grain(g, W, H, Math.floor(c.t * 12), 0.035);
    },
  };
})();
