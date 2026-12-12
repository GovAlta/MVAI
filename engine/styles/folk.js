/* STYLE: folk — Folk Frequency (after Terrazas): festive pattern and repetition.
 * White ground, hot pink FF1493 / cobalt 0047AB / sun yellow FFE000 / emerald 009B77, ink 1a1a1a.
 * Fredoka 700 display, Nunito 800 labels. Overshoot everywhere (outBack, playful springs).
 * Folk-art pattern tiles (zigzag, diamond, scallop, flower, dots, weave) in bands that swap on
 * downbeats, papel-picado garlands that swing on the beat, rosettes that bloom on downbeats.
 * Every text block sits on a white stitched card with a scalloped edge, so it always reads.
 * One accent, one meaning: PINK = "the hero right now" (the word being sung, the key fact).
 * Pink never carries text colour (3.6:1 on white); text on pink is ink (4.8:1).
 */
(function () {
  const P = { white: '#FFFFFF', ink: '#1a1a1a', pink: '#FF1493', cobalt: '#0047AB', yellow: '#FFE000', emerald: '#009B77' };
  const D = 'Fredoka', U = 'Nunito';
  const MARGIN = 96, TS = 120;
  const TL = window.TIMELINE;
  const CAPS = (TL.cues || []).filter((c) => c.type === 'caption');
  const captionAt = (t) => CAPS.find((c) => t >= c.t0 - 0.3 && t < c.t1 + 0.2);
  // the first main cue: when it starts a moment after 0 s, its card is already set at frame 0
  const MAIN = (TL.cues || []).filter((c) => c.type !== 'caption').sort((a, b) => a.t0 - b.t0);
  const FIRST = MAIN[0] && MAIN[0].t0 < 2.5 ? MAIN[0] : null;
  // a card's centre: nudged up so it clears a caption at the foot of the frame
  // caption chip layout: 54 px Nunito on one row, long captions wrap to two rows at 48 px (never smaller)
  const MC = document.createElement('canvas').getContext('2d');
  function capLayout(text, W) {
    const o = { size: 54, family: 'Nunito', weight: 800, color: '#FFFFFF' }, maxW = W - 2 * MARGIN - 120;
    let rows = [String(text)];
    if (M.measure(MC, text, o) > maxW) { o.size = 48; rows = M.wrap(MC, text, maxW, o); }
    const tw = Math.max(...rows.map((r) => M.measure(MC, r, o)));
    return { o, rows, w: tw + 120, h: 110 + (rows.length - 1) * 60, lh: 60 };
  }
  const capTop = (t) => { const cap = captionAt(t); return cap && cap.text ? capLayout(cap.text, TL.W || 1920).h + 16 : 0; };
  const cardY = (t, ch, cy) => { const cH = capTop(t); const lim = (cH ? H0 - MARGIN - cH - 40 : H0 - MARGIN + 20) - ch / 2; return Math.max(Math.min(cy, lim), ch / 2 + 40); };
  const H0 = TL.H || 1080;
  // fallback headline for an end card without text: the video's own title, else its main title cue, else the last fact
  const HEADLINE = (() => {
    if (TL.title && String(TL.title).trim()) return String(TL.title).trim();
    const ti = (TL.cues || []).filter((c) => c.type === 'title' && c.text).sort((a, b) => b.text.length - a.text.length)[0];
    if (ti) return ti.text;
    const f = (TL.cues || []).filter((c) => c.type === 'fact' && c.big).pop();
    return f ? f.big : '';
  })();
  const KNOWN = new Set(['verse', 'pre', 'chorus', 'outro', 'bridge', 'call']);
  const LYR = (TL.cues || []).filter((c) => c.type === 'lyric').sort((a, b) => a.t0 - b.t0);

  // ---------------- tiles (cached at load) ----------------
  function mk(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
  const TILES = {
    zig: mk(TS, TS, (x, w, h) => {
      x.fillStyle = P.yellow; x.fillRect(0, 0, w, h);
      x.lineJoin = 'round'; x.lineCap = 'round';
      for (const [y0, col, lw] of [[30, P.pink, 16], [90, P.pink, 16], [60, P.cobalt, 6], [0, P.cobalt, 6], [120, P.cobalt, 6]]) {
        x.strokeStyle = col; x.lineWidth = lw; x.beginPath();
        for (let i = -1; i <= 4; i++) x.lineTo(i * 30, y0 + (i % 2 ? -12 : 12));
        x.stroke();
      }
    }),
    diamond: mk(TS, TS, (x, w, h) => {
      x.fillStyle = P.cobalt; x.fillRect(0, 0, w, h);
      const dm = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r * 0.75, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r * 0.75, cy); x.closePath(); x.fill(); };
      for (const [cx, cy] of [[0, 0], [120, 0], [0, 120], [120, 120], [60, 60]]) { dm(cx, cy, 46, P.yellow); dm(cx, cy, 24, P.pink); x.fillStyle = P.white; x.beginPath(); x.arc(cx, cy, 6, 0, M.TAU); x.fill(); }
      for (const [cx, cy] of [[60, 0], [0, 60], [120, 60], [60, 120]]) { x.fillStyle = P.white; x.beginPath(); x.arc(cx, cy, 5, 0, M.TAU); x.fill(); }
    }),
    scallop: mk(TS, TS / 2, (x, w, h) => {
      x.fillStyle = P.emerald; x.fillRect(0, 0, w, h);
      for (let row = -1; row <= 1; row++) for (let i = -1; i <= 2; i++) {
        const cx = i * 60 + (row % 2 ? 30 : 0), cy = row * 30 + 30;
        x.fillStyle = P.white; x.beginPath(); x.arc(cx, cy, 30, Math.PI, 0); x.fill();
        x.fillStyle = P.emerald; x.beginPath(); x.arc(cx, cy, 20, Math.PI, 0); x.fill();
        x.fillStyle = P.yellow; x.beginPath(); x.arc(cx, cy - 8, 6, 0, M.TAU); x.fill();
      }
    }),
    flower: mk(TS, TS, (x, w, h) => {
      x.fillStyle = P.pink; x.fillRect(0, 0, w, h);
      const fl = (cx, cy, r) => {
        x.fillStyle = P.emerald;
        for (const a of [Math.PI / 4, Math.PI * 5 / 4]) { x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 1.2, r * 0.55, r * 0.25, a, 0, M.TAU); x.fill(); }
        x.fillStyle = P.yellow;
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6, r * 0.55, r * 0.38, a, 0, M.TAU); x.fill(); }
        x.fillStyle = P.cobalt; x.beginPath(); x.arc(cx, cy, r * 0.3, 0, M.TAU); x.fill();
      };
      for (const [cx, cy] of [[0, 0], [120, 0], [0, 120], [120, 120]]) fl(cx, cy, 26);
      fl(60, 60, 30);
    }),
    dots: mk(TS / 2, TS / 2, (x, w, h) => {
      x.fillStyle = P.yellow; x.fillRect(0, 0, w, h);
      x.fillStyle = P.cobalt; for (const [cx, cy, r] of [[15, 15, 9], [45, 45, 9]]) { x.beginPath(); x.arc(cx, cy, r, 0, M.TAU); x.fill(); }
      x.fillStyle = P.pink; for (const [cx, cy] of [[45, 15], [15, 45]]) { x.beginPath(); x.arc(cx, cy, 4, 0, M.TAU); x.fill(); }
    }),
    weave: mk(TS, TS, (x, w, h) => {
      x.fillStyle = P.white; x.fillRect(0, 0, w, h);
      x.fillStyle = P.cobalt; x.fillRect(0, 0, 40, h); x.fillRect(80, 0, 40, h);
      x.fillStyle = P.emerald; x.fillRect(50, 0, 20, h);
      x.fillStyle = P.yellow; for (let y = 0; y < h; y += 30) { x.beginPath(); x.moveTo(8, y + 4); x.lineTo(32, y + 15); x.lineTo(8, y + 26); x.fill(); x.beginPath(); x.moveTo(112, y + 4); x.lineTo(88, y + 15); x.lineTo(112, y + 26); x.fill(); }
      x.fillStyle = P.pink; for (let y = 15; y < h; y += 30) { x.beginPath(); x.arc(60, y, 6, 0, M.TAU); x.fill(); }
    }),
    starry: mk(240, 240, (x, w, h) => { // sparse yellow stars + emerald dots on cobalt (bridge)
      x.fillStyle = P.cobalt; x.fillRect(0, 0, w, h);
      const star = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, rr = k % 2 ? r * 0.42 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
      star(60, 60, 34, P.yellow); star(180, 180, 34, P.yellow); star(180, 60, 16, P.emerald); star(60, 180, 16, P.emerald);
      x.fillStyle = 'rgba(255,255,255,0.85)'; for (const [cx, cy] of [[120, 120], [0, 120], [120, 0], [240, 120], [120, 240]]) { x.beginPath(); x.arc(cx, cy, 5, 0, M.TAU); x.fill(); }
    }),
  };
  const ORDER = ['zig', 'diamond', 'flower', 'scallop', 'weave', 'dots'];

  // papel picado flags: a coloured sheet with cut-out holes and a zigzag hem
  const FLAG_W = 132, FLAG_H = 160;
  const FLAGS = [P.pink, P.cobalt, P.yellow, P.emerald].map((col, k) => mk(FLAG_W, FLAG_H, (x, w, h) => {
    x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, h - 18);
    for (let i = 6; i >= 0; i--) x.lineTo(i * w / 6, h - (i % 2 ? 0 : 18));
    x.closePath(); x.fill();
    x.globalCompositeOperation = 'destination-out';
    const cx = w / 2, cy = 66;
    for (let p = 0; p < 8; p++) { const a = p * Math.PI / 4; x.beginPath(); x.ellipse(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26, 11, 6, a, 0, M.TAU); x.fill(); }
    x.beginPath(); x.arc(cx, cy, 9, 0, M.TAU); x.fill();
    for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(14 + i * 26, 14); x.lineTo(27 + i * 26, 26); x.lineTo(14 + i * 26 + 26, 14); x.fill(); }
    for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(16 + i * 20, 118, 4 + (i % 2) * 2, 0, M.TAU); x.fill(); }
    if (k % 2) { x.beginPath(); x.moveTo(20, 104); x.lineTo(w - 20, 104); x.lineWidth = 3; x.stroke(); }
  }));

  let PAT = null;
  function pats(g) { if (!PAT) { PAT = {}; for (const k in TILES) PAT[k] = g.createPattern(TILES[k], 'repeat'); } return PAT; }
  function fillPat(g, name, x, y, w, h, ox = 0, oy = 0, scale = 1) {
    const p = pats(g)[name]; p.setTransform(new DOMMatrix().translate(ox, oy).scale(scale));
    g.fillStyle = p; g.fillRect(x, y, w, h);
  }

  // ---------------- beat clocks ----------------
  const BE = M.A.beats, DB = M.A.downbeats;
  function beatPhase(t) { const i = M.lastOf(BE, t); if (i < 0) return t * 2.5; const b0 = BE[i], b1 = BE[i + 1] || b0 + 0.4; return i + M.clamp((t - b0) / (b1 - b0)); }
  // stepped rotation: one notch per beat, landing with overshoot
  function notch(t, step) { const i = M.lastOf(BE, t); if (i < 0) return 0; return step * (i + M.ease.outBack(M.map(t - BE[i], 0, 0.28))); }
  const dbi = (t) => M.lastOf(DB, t);

  // ---------------- motifs ----------------
  function rosette(g, x, y, R, lt, seed, o = {}) {
    if (lt <= 0 || R <= 0) return;
    const r = M.rng(seed * 31 + 7);
    const cols = [P.pink, P.cobalt, P.yellow, P.emerald];
    const s0 = Math.floor(r() * 4);
    const ca = cols[s0], cb = cols[(s0 + 1 + Math.floor(r() * 2)) % 4], cc = cols[(s0 + 3) % 4];
    const n = 8 + 2 * Math.floor(r() * 4);
    const rot = (o.rot || 0) + r() * M.TAU;
    const out = o.out ?? Infinity;
    const q = out === Infinity ? 1 : 1 - M.ease.inExpo(M.map(lt, out, out + 0.22));
    if (q <= 0) return;
    const ring = (k) => M.ease.outBack(M.map(lt, k * 0.07, k * 0.07 + 0.42)) * q;
    g.save(); g.translate(x, y); g.rotate(rot);
    let s = ring(0);
    if (s > 0) { g.fillStyle = ca; for (let i = 0; i < n; i++) { const a = i / n * M.TAU; g.beginPath(); g.ellipse(Math.cos(a) * R * 0.62 * s, Math.sin(a) * R * 0.62 * s, R * 0.38 * s, R * 0.2 * s, a, 0, M.TAU); g.fill(); } }
    s = ring(1);
    if (s > 0) { g.rotate(Math.PI / n); g.fillStyle = cb; for (let i = 0; i < n; i++) { const a = i / n * M.TAU; g.beginPath(); g.ellipse(Math.cos(a) * R * 0.38 * s, Math.sin(a) * R * 0.38 * s, R * 0.24 * s, R * 0.13 * s, a, 0, M.TAU); g.fill(); } }
    s = ring(2);
    if (s > 0) {
      g.fillStyle = cc; g.beginPath(); g.arc(0, 0, R * 0.22 * s, 0, M.TAU); g.fill();
      g.fillStyle = P.white; for (let i = 0; i < n; i++) { const a = i / n * M.TAU; g.beginPath(); g.arc(Math.cos(a) * R * 0.15 * s, Math.sin(a) * R * 0.15 * s, R * 0.028 * s, 0, M.TAU); g.fill(); }
      g.fillStyle = ca; g.beginPath(); g.arc(0, 0, R * 0.07 * s, 0, M.TAU); g.fill();
    }
    g.restore();
  }

  // rosettes bloom on each downbeat at seeded slots, each living two bars
  function bloomers(g, c, slots, R, life = 3) {
    const { t } = c, i = dbi(t); if (i < 0) { slots.slice(0, 2).forEach((s, k) => rosette(g, s[0], s[1], R * (s[2] || 1), 1, k, { rot: notch(t, 0.18) })); return; }
    for (let k = Math.max(0, i - life + 1); k <= i; k++) {
      const s = slots[k % slots.length], lt = t - DB[k];
      const end = DB[k + life] !== undefined ? DB[k + life] - DB[k] - 0.22 : Infinity;
      rosette(g, s[0], s[1], R * (s[2] || 1), lt, k, { rot: notch(t, 0.16) * (k % 2 ? 1 : -1), out: end });
    }
  }

  function garland(g, c, y0, sag, n, seed = 0, alt = 0) {
    const { W, t } = c, ph = beatPhase(t);
    g.strokeStyle = P.ink; g.lineWidth = 3;
    const yAt = (x) => y0 + sag * (1 - Math.pow((x - W / 2) / (W / 2 + 60), 2));
    g.beginPath(); for (let x = -40; x <= W + 40; x += 40) g.lineTo(x, yAt(x)); g.stroke();
    const gap = (W + 80) / n;
    for (let k = 0; k < n; k++) {
      const x = -40 + gap * (k + 0.5), y = yAt(x);
      const a = 0.07 * Math.sin(Math.PI * ph + k * 0.9) + 0.03 * c.beat * (k % 2 ? 1 : -1);
      g.save(); g.translate(x, y); g.rotate(a);
      g.drawImage(FLAGS[(k + seed + alt) % 4], -FLAG_W / 2, 0);
      g.restore();
    }
  }

  // vertical pattern bands; on every downbeat each band takes the next pattern, wiping down with overshoot
  function bands(g, c, n, x0, x1, opt = {}) {
    const { t, H } = c, i = Math.max(0, dbi(t)), lt = i >= 0 && DB[i] ? t - DB[i] : 1;
    const bw = (x1 - x0) / n, order = opt.order || ORDER;
    for (let k = 0; k < n; k++) {
      const x = x0 + k * bw, cur = order[(k + i) % order.length], prev = order[(k + i - 1 + order.length) % order.length];
      const d = M.ease.outBack(M.map(lt, k * 0.035, k * 0.035 + 0.4));
      const oy = (k % 2 ? 1 : -1) * notch(t, 10);
      fillPat(g, prev, x, 0, bw + 1, H, x, oy);
      const hh = H * M.clamp(d, 0, 1.2);
      if (k % 2) fillPat(g, cur, x, H - hh, bw + 1, hh, x, oy); else fillPat(g, cur, x, 0, bw + 1, hh, x, oy);
    }
  }

  function sunburst(g, c, cx, cy, ca, cb, n = 24, k = 1) {
    const { W, H, t } = c, R = Math.hypot(W, H);
    g.fillStyle = ca; g.fillRect(0, 0, W, H);
    const a0 = notch(t, M.TAU / n / 2) * k;
    g.fillStyle = cb; g.beginPath();
    for (let i = 0; i < n; i += 2) { const a = a0 + i / n * M.TAU, b = a0 + (i + 1) / n * M.TAU; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(b) * R, cy + Math.sin(b) * R); g.closePath(); }
    g.fill();
  }

  // scalloped strip along a horizontal edge
  function scallopRow(g, y, r, col, up, W, off = 0) {
    g.fillStyle = col; g.beginPath();
    for (let x = -2 * r + (off % (2 * r)); x < W + 2 * r; x += 2 * r) { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI, up); }
    g.fill();
  }

  // ---------------- the stitched card ----------------
  function card(g, cx, cy, w, h, s, edge = P.yellow) {
    if (s <= 0.01) return;
    g.save(); g.translate(cx, cy); g.scale(s, s);
    const r = 46, sr = 17, step = 34;
    g.fillStyle = edge; M.rr(g, -w / 2 - 10, -h / 2 - 10, w + 20, h + 20, r + 6); g.fill();
    g.beginPath();
    const nx = Math.max(2, Math.round((w - 2 * r) / step)), ny = Math.max(1, Math.round((h - 2 * r) / step));
    for (let i = 0; i <= nx; i++) { const x = -w / 2 + r + i * (w - 2 * r) / nx; g.moveTo(x + sr, -h / 2 - 10); g.arc(x, -h / 2 - 10, sr, 0, M.TAU); g.moveTo(x + sr, h / 2 + 10); g.arc(x, h / 2 + 10, sr, 0, M.TAU); }
    for (let i = 0; i <= ny; i++) { const y = -h / 2 + r + i * (h - 2 * r) / ny; g.moveTo(-w / 2 - 10 + sr, y); g.arc(-w / 2 - 10, y, sr, 0, M.TAU); g.moveTo(w / 2 + 10 + sr, y); g.arc(w / 2 + 10, y, sr, 0, M.TAU); }
    g.fill();
    g.fillStyle = P.white; M.rr(g, -w / 2, -h / 2, w, h, r); g.fill();
    g.strokeStyle = P.cobalt; g.lineWidth = 4; g.setLineDash([14, 12]); g.lineCap = 'round';
    M.rr(g, -w / 2 + 18, -h / 2 + 18, w - 36, h - 36, r - 14); g.stroke(); g.setLineDash([]);
    g.restore();
  }
  // a rounded pill behind text
  function pill(g, x, y, w, h, col, s = 1) { if (s <= 0.01) return; g.save(); g.translate(x + w / 2, y + h / 2); g.scale(s, s); g.fillStyle = col; M.rr(g, -w / 2, -h / 2, w, h, h / 2); g.fill(); g.restore(); }
  function popText(g, str, x, y, p, o) { // scale-pop around the text centre-baseline
    if (p <= 0.01) return 0;
    const w = M.measure(g, str, o), ax = o.align === 'center' ? 0 : o.align === 'right' ? -w / 2 : w / 2;
    g.save(); g.translate(x + ax, y - o.size * 0.35); g.scale(p, p); g.translate(-(x + ax), -(y - o.size * 0.35));
    M.text(g, str, x, y, o); g.restore(); return w;
  }

  // wrap that splits an overflowing line into even rows (no one-word orphan)
  function balance(g, str, maxW, o) {
    const rows = M.wrap(g, str, maxW, o); if (rows.length < 2) return rows;
    const words = str.split(' '), n = rows.length; let lo = 0, hi = maxW;
    for (let it = 0; it < 18; it++) { const mid = (lo + hi) / 2; if (M.wrap(g, str, mid, o).length > n) lo = mid; else hi = mid; }
    return words.length ? M.wrap(g, str, hi + 1, o) : rows;
  }

  // ---------------- lyric layout (memoised; content only) ----------------
  const LAY = new Map();
  function lineLayout(g, line, hero, maxW) {
    const key = line.t0 + '|' + line.text + '|' + hero + '|' + maxW;
    if (LAY.has(key)) return LAY.get(key);
    let lay, size;
    const sizes = hero ? [220, 200, 180, 160, 145, 130, 118] : [176, 160, 145, 132, 120, 112];
    for (const maxRows of [2, 3]) {
      for (const s of sizes) {
        lay = M.layoutWords(g, line.words, { size: s, family: D, weight: 700, tracking: -0.01, maxW, lineH: 1.08, align: 'center' });
        size = s; if (lay.rows <= maxRows) break;
      }
      if (lay.rows <= maxRows) break;
    }
    const bw = Math.max(...lay.map((w) => w.x + w.width)) - Math.min(...lay.map((w) => w.x));
    const res = { lay, size, bw, bh: lay.rows * size * 1.08 };
    LAY.set(key, res); return res;
  }
  const SEG = new Map();
  function segments(cue) { // runs of lines with < 0.7 s gaps share one card appearance
    if (SEG.has(cue)) return SEG.get(cue);
    const segs = []; let cur = null;
    cue.lines.forEach((l, i) => { if (!cur || l.t0 - cur.t1 > 0.7) { cur = { t0: l.t0, t1: l.t1, lines: [i] }; segs.push(cur); } else { cur.t1 = l.t1; cur.lines.push(i); } });
    SEG.set(cue, segs); return segs;
  }

  // ---------------- background worlds ----------------
  const SLOTS_SIDE = [[200, 300, 1], [1720, 780, 1.1], [1720, 300, 0.9], [200, 800, 1.1], [330, 560, 0.7], [1590, 540, 0.7]];
  const SLOTS_WIDE = [[170, 540, 1.3], [1750, 540, 1.3], [480, 960, 0.8], [1440, 140, 0.8], [1440, 960, 0.8], [480, 140, 0.8]];

  function mode(c) {
    const cu = c.cue; if (!cu) return 'verse';
    if (cu.type === 'lyric') {
      if (KNOWN.has(cu.section)) return cu.section;
      // no song structure (narration, unlabelled): hero cues get the chorus bands, the rest rotate worlds
      if (cu.hero) return 'chorus';
      return ['verse', 'bridge', 'pre', 'chorus'][Math.max(0, LYR.indexOf(cu)) % 4];
    }
    return cu.type;
  }

  function world(g, c) {
    const { W, H, t } = c, m = mode(!c.cue && FIRST && t < FIRST.t0 ? { cue: FIRST } : c);
    g.fillStyle = P.white; g.fillRect(0, 0, W, H);
    if (m === 'title') {
      fillPat(g, 'flower', 0, 0, W, H, notch(t, 6), 0);
      bloomers(g, c, SLOTS_WIDE, 200, 3);
    } else if (m === 'verse') {
      // calm: white field, scalloped hem and garland, one rosette per bar
      fillPat(g, 'scallop', 0, H - 120, W, 120, notch(t, 8), H - 120);
      scallopRow(g, H - 120, 30, P.white, true, W, notch(t, 8));
      garland(g, c, -10, 60, 13, c.cue ? Math.round(c.cue.t0) : 0);
      bloomers(g, c, SLOTS_SIDE, 150, 2);
    } else if (m === 'pre') {
      // building: zigzag columns grow in from both sides on each downbeat
      const i = Math.max(0, dbi(t)), cu = c.cue, k0 = cu ? M.lastOf(DB, cu.t0) : 0;
      const grow = M.clamp((i - k0 + M.ease.outBack(M.map(t - (DB[i] || 0), 0, 0.4))) / 7, 0, 1);
      const cw = 120 + 330 * grow;
      fillPat(g, 'zig', 0, 0, cw, H, 0, notch(t, 12)); fillPat(g, 'zig', W - cw, 0, cw, H, W - cw, -notch(t, 12));
      g.fillStyle = P.cobalt; g.fillRect(cw - 10, 0, 10, H); g.fillRect(W - cw, 0, 10, H);
      garland(g, c, -10, 50, 11, 1);
      bloomers(g, c, [[cw * 0.5, 300, 0.9], [W - cw * 0.5, 780, 0.9], [W - cw * 0.5, 300, 0.9], [cw * 0.5, 780, 0.9]], 170, 2);
    } else if (m === 'chorus' || m === 'outro') {
      if (m === 'chorus') bands(g, c, 8, 0, W);
      else sunburst(g, c, W / 2, H / 2, P.yellow, P.pink, 28);
      if (m === 'outro') { fillPat(g, 'diamond', 0, 0, W, 150, notch(t, 10), 0); fillPat(g, 'diamond', 0, H - 150, W, 150, -notch(t, 10), H - 150); }
      bloomers(g, c, SLOTS_WIDE, 220, 3);
    } else if (m === 'call') {
      sunburst(g, c, W / 2, H * 0.5, P.yellow, P.pink, 24, 2);
      bloomers(g, c, SLOTS_WIDE, 240, 2);
    } else if (m === 'bridge') {
      fillPat(g, 'starry', 0, 0, W, H, notch(t, 5), notch(t, 3));
      garland(g, c, -10, 50, 11, 2);
      bloomers(g, c, SLOTS_SIDE, 160, 2);
    } else if (m === 'fact') {
      const k = Math.round(c.cue.t0) % 3;
      fillPat(g, ['diamond', 'weave', 'scallop'][k], 0, 0, W, H, notch(t, 8), 0);
      bloomers(g, c, SLOTS_WIDE, 200, 2);
    } else if (m === 'facts') {
      bands(g, c, 6, 0, W, { order: ['zig', 'dots', 'diamond', 'flower', 'weave', 'scallop'] });
    } else if (m === 'cta') {
      fillPat(g, 'diamond', 0, 0, W, H, notch(t, 4), 0);
      garland(g, c, -10, 50, 13, 3);
      bloomers(g, c, [[200, 880, 1.2], [1720, 880, 1.2], [200, 420, 0.9], [1720, 420, 0.9]], 190, 3);
    }
  }

  // ---------------- cues ----------------
  function kickerPill(g, str, cx, y, p, align = 'center') {
    const s = str.toUpperCase(), o = { size: 30, family: U, weight: 800, tracking: 0.14, color: P.ink };
    const w = M.measure(g, s, o) + 60, x = align === 'center' ? cx - w / 2 : cx;
    pill(g, x, y - 46, w, 62, P.yellow, p);
    if (p > 0.3) { g.save(); g.globalAlpha = M.clamp((p - 0.3) / 0.4); M.text(g, s, x + 30, y - 4, o); g.restore(); }
    return w;
  }

  window.STYLE = {
    name: 'folk',
    fonts: [`700 100px "${D}"`, `800 30px "${U}"`, `600 30px "${U}"`],
    bg(g, c) { world(g, c); },
    cues: {
      title(g, cue, c) {
        const { W, H, M, dur } = c;
        const lt = c.lt + (cue.t0 === 0 || cue === FIRST ? 1.6 : 0);   // the opening card is already set at frame 0

        const ex = 1 - M.ease.inExpo(M.map(c.lt, dur - 0.25, dur));
        const text = String(cue.text || HEADLINE || '');
        if (!text) return;
        const words = text.split(' ');
        // break into ≤2 rows of roughly equal length
        let rows = [text];
        if (words.length > 2) { let best = null; for (let k = 1; k < words.length; k++) { const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '); const d = Math.abs(a.length - b.length); if (!best || d < best.d) best = { d, r: [a, b] }; } rows = best.r; }
        else if (words.length === 2 && text.length > 10) rows = words;
        const maxW = W - 2 * MARGIN - 260;
        const TO = { family: D, weight: 700 };
        let size = Math.min(...rows.map((r) => M.fit(g, r, maxW, TO, 110, 250)));
        if (Math.max(...rows.map((r) => M.measure(g, r, { ...TO, size }))) > maxW) {
          // a long title: wrap into 3–4 rows at the largest size that fits (never below 84 px)
          for (const s of [110, 100, 92, 84]) { size = s; rows = M.wrap(g, text, maxW, { ...TO, size: s }); if (rows.length <= (s > 100 ? 3 : 4)) break; }
        }
        const subO = { size: 36, family: U, weight: 800 };
        const subL = cue.sub ? M.wrap(g, cue.sub, maxW, subO) : [];
        const kw = cue.kicker ? M.measure(g, String(cue.kicker).toUpperCase(), { size: 30, family: U, weight: 800, tracking: 0.14 }) + 180 : 0;
        const lh = size * 1.02, bh = rows.length * lh;
        const cw = Math.min(W - 2 * MARGIN, Math.max(kw, ...rows.map((r) => M.measure(g, r, { size, family: D, weight: 700 })), ...subL.map((l) => M.measure(g, l, subO))) + 200);
        const ch = bh + 260 + Math.max(0, subL.length - 1) * 46;
        const cs = M.ease.outBack(M.map(lt, 0, 0.45)) * ex;
        const cy = cardY(c.t, ch, H / 2 + 10);
        card(g, W / 2, cy, cw, ch, cs, P.cobalt);
        if (cs < 0.2) return;
        g.save(); g.translate(W / 2, cy); g.scale(cs, cs); g.translate(-W / 2, -cy);
        if (cue.kicker) kickerPill(g, cue.kicker, W / 2, cy - ch / 2 + 100, M.ease.outBack(M.map(lt, 0.1, 0.5)));
        let y = cy - bh / 2 + size * 0.78 + 10 - Math.max(0, subL.length - 1) * 23;
        rows.forEach((r, i) => {
          M.letters(g, r, W / 2, y, lt - 0.18 - i * 0.14, { size, family: D, weight: 700, color: P.cobalt, stagger: 0.03, spring: 'playful', rise: 0.9, align: 'center', out: dur - 0.3 + (lt - c.lt) });
          y += lh;
        });
        if (subL.length) {
          const p = M.ease.outBack(M.map(lt, 0.7, 1.1));
          subL.forEach((l, i) => popText(g, l, W / 2, cy + ch / 2 - 62 - (subL.length - 1 - i) * 46, p, { ...subO, color: P.ink, align: 'center' }));
        }
        g.restore();
      },

      lyric(g, cue, c) {
        const { W, H, M, t } = c;
        const segs = segments(cue);
        const held0 = cue === FIRST && segs[0] && t < segs[0].t0;   // opening line: card already set at frame 0
        const seg = held0 ? segs[0] : segs.find((s) => t >= s.t0 - 0.25 && t < s.t1 + 0.35);
        if (!seg) return;
        const held = cue === FIRST && seg === segs[0];
        const hero = !!cue.hero;
        const maxW = W - 2 * MARGIN - 200;
        const L = seg.lines.map((i) => ({ i, line: cue.lines[i], ...lineLayout(g, cue.lines[i], hero, maxW) }));
        // card size follows each line with a playful spring
        const kw = L.map((l, k) => [k ? l.line.t0 - 0.12 : -1e9, Math.max(760, l.bw + 170)]);
        const kh = L.map((l, k) => [k ? l.line.t0 - 0.12 : -1e9, l.bh + 120]);
        const cw = M.track(t, kw, 0.55, 3), ch = M.track(t, kh, 0.55, 3);
        const cap = captionAt(t);
        let cy = H * 0.5 + (hero ? 0 : 10);
        const limit = cap ? H - MARGIN - capTop(t) - 40 : H - MARGIN - 40;
        cy = Math.min(cy, limit - ch / 2 - 30);
        cy = Math.max(cy, MARGIN + Math.max(...L.map((l) => l.bh)) / 2 + 8);   // a tall line over a caption: text never rises into the top margin
        const cs = (held ? 1 : M.ease.outBack(M.map(t, seg.t0 - 0.25, seg.t0 + 0.15))) * (1 - M.ease.inExpo(M.map(t, seg.t1 + 0.12, seg.t1 + 0.35)));
        const sec = cue.section;
        card(g, W / 2, cy, cw, ch, cs, sec === 'chorus' ? P.cobalt : sec === 'bridge' ? P.yellow : sec === 'outro' ? P.cobalt : P.emerald);
        if (cs < 0.05) return;
        // the line being sung
        let li = -1; L.forEach((l, k) => { if (t >= l.line.t0 - 0.12) li = k; });
        if (li < 0) { if (!held) return; li = 0; }
        const cur = L[li], line = cur.line, size = cur.size;
        const next = L[li + 1];
        const endT = next ? next.line.t0 - 0.12 : seg.t1 + 0.12;
        const ex = 1 - M.ease.inExpo(M.map(t, endT - 0.13, endT));
        const top = cy - cur.bh / 2, baseOff = size * 0.80;
        const k = M.wordAt(line, t + 0.06);
        g.save(); g.translate(W / 2, cy); g.scale(cs, cs); g.translate(-W / 2, -cy);
        // pink pill = the word being sung now; slides word to word with overshoot
        if (k >= 0) {
          // the pill hops from the previous word to this one in ~0.15 s (overshoot), so it never lags its word
          const ws = cur.lay, a = ws[Math.max(0, k - 1)], b = ws[k];
          const hop = k ? M.ease.outBack(M.map(t, b.s - 0.1, b.s + 0.06)) : 1;
          const px = M.lerp(a.x, b.x, hop), py = hop < 0.5 ? a.y : b.y, pw = M.lerp(a.width, b.width, Math.min(1, hop));
          const ps = M.ease.outBack(M.map(t, ws[0].s - 0.06, ws[0].s + 0.2)) * ex;
          pill(g, W / 2 + px - 26, top + py + size * 0.06, pw + 52, size * 1.0, P.pink, ps);
        }
        for (let j = 0; j < cur.lay.length; j++) {
          const w = cur.lay[j];
          const p0 = M.ease.outBack(M.map(t, w.s - 0.1, w.s + 0.12));
          if (p0 <= 0.01) { // the line waits as a soft cobalt ghost until each word is sung (still legible, ~2.6:1)
            const ga = (held && li === 0 && t < line.t0 - 0.12 ? 0.62 : 0.5) * ex * (held && li === 0 ? 1 : M.map(t, line.t0 - 0.12, line.t0 + 0.05));
            M.text(g, w.w, W / 2 + w.x, top + w.y + baseOff, { size, family: D, weight: 700, tracking: -0.01, color: 'rgba(0,71,171,' + ga.toFixed(3) + ')' });
            continue;
          }
          // a sung word pops from 80 % to full size (never tiny), centred where the pill lands
          const p = (0.8 + 0.2 * p0) * ex;
          popText(g, w.w, W / 2 + w.x, top + w.y + baseOff, p, { size, family: D, weight: 700, tracking: -0.01, color: j === k && t - w.s > -0.04 ? P.ink : P.cobalt });
        }
        g.restore();
      },

      fact(g, cue, c) {
        const { W, H, M, lt, dur } = c;
        const ex = 1 - M.ease.inExpo(M.map(lt, dur - 0.22, dur));
        const big = String(cue.big || '');
        const bigSize = Math.min(M.fit(g, big, W - 2 * MARGIN - 420, { family: D, weight: 700 }, 140, 260), 260);
        const bw = M.measure(g, big, { size: bigSize, family: D, weight: 700 });
        const labelLines = !cue.label ? [] : M.wrap(g, cue.label, Math.max(bw + 60, 900), { size: 54, family: U, weight: 800 });
        const lw = Math.max(0, ...labelLines.map((l) => M.measure(g, l, { size: 54, family: U, weight: 800 })));
        const cw = Math.max(bw + 220, lw + 200, 900);
        const noteL = cue.note ? M.wrap(g, cue.note, cw - 160, { size: 34, family: U, weight: 800 }) : [];
        const ch = 120 + bigSize * 1.1 + 40 + labelLines.length * 66 + noteL.length * 46 + (noteL.length ? 14 : 0) + 90;
        const cy = cardY(c.t, ch, H / 2 + 10), top = cy - ch / 2;
        const cs = M.ease.outBack(M.map(lt, 0, 0.42)) * ex;
        card(g, W / 2, cy, cw, ch, cs, P.yellow);
        if (cs < 0.2) return;
        g.save(); g.translate(W / 2, cy); g.scale(cs, cs); g.translate(-W / 2, -cy);
        if (cue.kicker) kickerPill(g, cue.kicker, W / 2, top + 108, M.ease.outBack(M.map(lt, 0.1, 0.45)));
        const by = top + 140;
        const pp = M.ease.outBack(M.map(lt, 0.18, 0.6));
        pill(g, W / 2 - bw / 2 - 50, by, bw + 100, bigSize * 1.08, P.pink, pp);
        M.letters(g, big, W / 2, by + bigSize * 0.84, lt - 0.26, { size: bigSize, family: D, weight: 700, color: P.ink, stagger: 0.035, spring: 'playful', rise: 0.8, align: 'center' });
        let y = by + bigSize * 1.08 + 80;
        labelLines.forEach((l, i) => { popText(g, l, W / 2, y, M.ease.outBack(M.map(lt, 0.55 + i * 0.1, 0.9 + i * 0.1)), { size: 54, family: U, weight: 800, color: P.cobalt, align: 'center' }); y += 66; });
        noteL.forEach((l, i) => popText(g, l, W / 2, y + 6 + i * 46, M.ease.outBack(M.map(lt, 0.85 + i * 0.08, 1.2 + i * 0.08)), { size: 34, family: U, weight: 800, color: P.ink, align: 'center' }));
        g.restore();
      },

      facts(g, cue, c) {
        const { W, H, M, t, lt, dur } = c;
        const i = M.lastOf(cue.items, t); if (i < 0) return;
        const it = cue.items[i], il = t - it.t;
        const ex = 1 - M.ease.inExpo(M.map(lt, dur - 0.2, dur));
        // card sized once for the whole run (largest item), so it never jumps between items
        const BO = { family: D, weight: 700 }, LO = { size: 44, family: U, weight: 800, tracking: 0.08 };
        const cw = Math.min(W - 2 * MARGIN, Math.max(1300, cue.items.length * 96 + 200, ...cue.items.map((x) => M.measure(g, String(x.label || '').toUpperCase(), LO) + 200)));
        const sizeOf = (x) => Math.min(M.fit(g, String(x.big || ''), cw - 300, BO, 96, 230), 230);
        const sMax = Math.max(...cue.items.map(sizeOf));
        const kickH = cue.kicker ? 150 : 80;
        const ch = kickH + sMax * 1.08 + 76 + 30 + 120;
        const cy = cardY(t, ch, H / 2 + 10), top = cy - ch / 2;
        const cs = M.ease.outBack(M.map(lt, 0, 0.35)) * ex;
        card(g, W / 2, cy, cw, ch, cs, P.cobalt);
        if (cs < 0.2) return;
        g.save(); g.translate(W / 2, cy); g.scale(cs, cs); g.translate(-W / 2, -cy);
        if (cue.kicker) kickerPill(g, cue.kicker, W / 2, top + 108, M.ease.outBack(M.map(lt, 0.05, 0.35)));
        const big = String(it.big || ''), size = sizeOf(it);
        const bw = M.measure(g, big, { size, family: D, weight: 700 });
        const p = M.ease.outBack(M.map(il, -0.04, 0.3));
        const by = top + kickH + (sMax - size) * 0.54;
        pill(g, W / 2 - bw / 2 - 50, by, bw + 100, size * 1.08, P.pink, p);
        popText(g, big, W / 2, by + size * 0.84, p, { size, family: D, weight: 700, color: P.ink, align: 'center' });
        if (it.label) popText(g, String(it.label).toUpperCase(), W / 2, top + kickH + sMax * 1.08 + 76, M.ease.outBack(M.map(il, 0.08, 0.36)), { ...LO, color: P.cobalt, align: 'center' });
        // progress: one little rosette per item
        cue.items.forEach((_, k) => { const x = W / 2 + (k - (cue.items.length - 1) / 2) * 96, y = top + ch - 76; if (k <= i) rosette(g, x, y, 44, t - cue.items[k].t + 0.05, 40 + k); else { g.fillStyle = 'rgba(0,71,171,0.18)'; g.beginPath(); g.arc(x, y, 12, 0, M.TAU); g.fill(); } });
        g.restore();
      },

      caption(g, cue, c) {
        const { W, H, M, lt, dur } = c;
        const p = M.ease.outBack(M.map(lt, 0, 0.42)) * (1 - M.ease.inExpo(M.map(lt, dur - 0.25, dur)));
        if (p <= 0.01) return;
        if (!cue.text) return;
        // 54 px chip; long captions wrap to two rows (48 px) rather than run off the frame
        const CL = capLayout(cue.text, W), o = CL.o, rowsC = CL.rows, w = CL.w, h = CL.h;
        const x = W / 2 - w / 2, y = H - MARGIN - h + (1 - p) * 60;
        g.save(); g.translate(W / 2, y + h / 2); g.scale(p, p); g.translate(-W / 2, -(y + h / 2));
        g.fillStyle = P.yellow; M.rr(g, x - 8, y - 8, w + 16, h + 16, (h + 16) / 2); g.fill();
        pill(g, x, y, w, h, P.cobalt);
        g.fillStyle = P.pink; for (const xx of [x + 32, x + w - 32]) { g.beginPath(); g.arc(xx, y + h / 2, 11, 0, M.TAU); g.fill(); }
        rowsC.forEach((r, i) => M.text(g, r, W / 2, y + h / 2 + o.size * 0.36 + (i - (rowsC.length - 1) / 2) * CL.lh, { ...o, align: 'center' }));
        g.restore();
      },

      cta(g, cue, c) {
        const { W, H, M, lt } = c;
        const text = String(cue.text || HEADLINE || '');
        let lines = text ? text.split('|').map((s) => s.trim()).filter(Boolean) : [];
        if (!lines.length && !cue.date && !cue.kicker) return;   // nothing to say: leave the world, never an empty card
        const maxW = 1240, TO = { family: D, weight: 700 };
        let size = lines.length ? Math.min(...lines.map((l) => M.fit(g, l, maxW, TO, 96, 170))) : 110;
        if (lines.some((l) => M.measure(g, l, { ...TO, size }) > maxW)) {
          // too long for one row each: wrap every line at the largest size that keeps ≤4 rows
          let w;
          for (const s of [110, 100, 92, 84]) { size = s; w = [].concat(...lines.map((l) => balance(g, l, maxW, { ...TO, size: s }))); if (w.length <= 4) break; }
          lines = w;
        }
        const subL = cue.sub ? M.wrap(g, cue.sub, 1300, { size: 32, family: U, weight: 800 }) : [];
        const cw = 1500, ch = 150 + lines.length * size * 1.02 + (cue.date ? 140 + subL.length * 44 + 70 : subL.length ? subL.length * 44 + 62 - 0.16 * size : 60) - (cue.kicker ? 0 : 50);
        const cy = cardY(c.t, ch, H / 2 - 10), top = cy - ch / 2;
        const cs = M.ease.outBack(M.map(lt, 0, 0.5));
        card(g, W / 2, cy, cw, ch, cs, P.pink);
        if (cs < 0.2) return;
        g.save(); g.translate(W / 2, cy); g.scale(cs, cs); g.translate(-W / 2, -cy);
        let y = top + (cue.kicker ? 100 : 50);
        if (cue.kicker) kickerPill(g, cue.kicker, W / 2, y + 4, M.ease.outBack(M.map(lt, 0.2, 0.6)));
        y += 50 + size * 0.86;
        lines.forEach((l, i) => { M.letters(g, l, W / 2, y, lt - 0.35 - i * 0.15, { size, family: D, weight: 700, color: P.cobalt, stagger: 0.03, spring: 'playful', rise: 0.9, align: 'center' }); y += size * 1.02; });
        if (cue.date) {
          const o = { size: 64, family: D, weight: 700, color: P.ink };
          const dw = M.measure(g, cue.date, o) + 90, p = M.ease.outBack(M.map(lt, 1.0, 1.45));
          const dy = y - size * 0.86 + 34;
          pill(g, W / 2 - dw / 2, dy, dw, 96, P.pink, p * (1 + 0.04 * c.down));
          popText(g, cue.date, W / 2, dy + 70, p, { ...o, align: 'center' });
          y = dy + 96 + 58;
        } else y += 70 - size * 1.02;
        subL.forEach((l, i) => popText(g, l, W / 2, y + i * 44, M.ease.outBack(M.map(lt, 1.4 + i * 0.1, 1.8 + i * 0.1)), { size: 32, family: U, weight: 800, color: P.ink, align: 'center' }));
        g.restore();
      },
    },
    post(g, c) {
      // before the first cue: draw it in its resting state so frame 0 is already a finished composition
      if (!c.cue && FIRST && c.t < FIRST.t0) {
        const fn = this.cues[FIRST.type]; const dur = FIRST.t1 - FIRST.t0;
        if (fn) { g.save(); fn(g, FIRST, { ...c, lt: c.t - FIRST.t0, dur, u: (c.t - FIRST.t0) / dur }); g.restore(); }
      }
    },
  };
})();
