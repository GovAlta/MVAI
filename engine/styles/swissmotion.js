/* STYLE: swissmotion — Swiss Motion Graphics (International Typographic Style in motion).
 * Ported from Lemo-Opuscar "Swiss Motion Graphics" (MIT, (c) 2026 LemoLab), styles/swiss-motion (STYLE.md / DEMO.md / poster).
 * Grammar re-implemented for typographic cues, no demo code or story reused:
 *  - the frame is a spread on a 12-column grid (96 px margins, 24 px gutters, 122 px columns, 24 px baseline);
 *    left page = the programme (statement, numerals, notes), right page = the artifact (a white poster on a 6 x 16 grid)
 *  - one family (Archivo 400/500/700/800), lowercase flush-left headlines, -2.2 % tracking at >= 90 px
 *  - paper, ink, light greys and ONE signal colour (orange); the orange circle is the exception: the only thing that
 *    moves linearly and off-grid, everything else snaps with cubic-bezier(.7,0,.2,1) and lands on a beat
 *  - entrances are clip reveals and wipes, exits are knife cuts (2 px line crosses, element collapses to its midline)
 *  - poster bars: flat ink rects, one per beat, merged and overdrawn 1 px; light-grey secondary bars underneath
 *  - no gradients, shadows, glow, particles or grain.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, FC = 122, FG = 24;
  const fx = (i) => MG + i * (FC + FG);
  const C = { page: '#ECEAE4', paper: '#FFFFFF', ink: '#141414', mute: '#5C5A55', sig: '#FF5A00',
    gPage: '#D5D3CC', gBuild: '#C9C8C2', gPaper: '#ECEBE6', bar2: '#CFCEC9' };
  const F = 'Archivo';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');
  // the film's name: timeline title, else its first title card, else its first line (a narrated explainer may have none)
  const TITLE = (TL.title || (CUES.find((c) => c.type === 'title' && c.text) || {}).text
    || ((CUES.find((c) => c.lines && c.lines.length) || { lines: [{}] }).lines[0].text) || '').replace(/\|/g, ' ').toLowerCase().trim();
  const NAME = TL.title || TITLE;   // small caption-row label
  const TITLE_L = (() => { const w = TITLE.split(' '); return w.length > 1 ? [w.slice(0, -1).join(' '), w[w.length - 1]] : [TITLE]; })();

  // ---------- time: the one precise ease, snaps, beats ----------
  function bez(x1, y1, x2, y2) {
    const bx = (u) => 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u;
    const by = (u) => 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
    return (t) => { if (t <= 0) return 0; if (t >= 1) return 1; let lo = 0, hi = 1, u = t; for (let i = 0; i < 22; i++) { const x = bx(u); if (x < t) lo = u; else hi = u; u = (lo + hi) / 2; } return by(u); };
  }
  const E = bez(0.7, 0, 0.2, 1);
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const lerp = (a, b, u) => a + (b - a) * u;
  const BT = M.A.beats || [];
  const BEAT = (() => { const d = []; for (let i = 1; i < BT.length; i++) d.push(BT[i] - BT[i - 1]); d.sort((a, b) => a - b); return d.length ? d[d.length >> 1] : 0.4; })();
  const E8 = BEAT / 2, E16 = BEAT / 4;
  const snap = (t, arrive, d = E8) => E(seg(t, arrive - d, arrive));        // starts one note early, lands on time
  function bIdx(t) { let lo = 0, hi = BT.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (BT[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
  const beatAfter = (a, k) => { const i = bIdx(a) + 1 + k; return i < BT.length ? BT[i] : a + (k + 1) * BEAT; };
  const steps = (t, a, b, n) => { const p = seg(t, a, b) * n, i = Math.floor(p); return i >= n ? 1 : (i + E(p - i)) / n; };
  const capOn = (t) => CAPS.some((c) => t >= c.t0 - 0.1 && t < c.t1);

  // ---------- type ----------
  const tr = (size) => (size >= 90 ? -0.022 : 0);
  const txt = (g, s, x, y, size, wt, color, o = {}) => M.text(g, s, x, y, { size, family: F, weight: wt, tracking: o.tracking ?? tr(size), color, align: o.align });
  const meas = (g, s, size, wt) => M.measure(g, s, { size, family: F, weight: wt, tracking: tr(size) });
  // clip reveal: rises out of a rect from below its baseline (p 0->1), leaves upward (q 0->1)
  function reveal(g, s, x, y, size, wt, color, p, q = 0) {
    if (p <= 0 || q >= 1) return;
    const w = meas(g, s, size, wt) + size * 0.12;
    g.save(); g.beginPath(); g.rect(x - size * 0.1, y - size * 1.02, w + size * 0.2, size * 1.3); g.clip();
    txt(g, s, x, y + (1 - p) * size * 1.05 - q * size * 1.3, size, wt, color);
    g.restore();
  }
  // optical flush left: subtract the glyph's left bearing
  function lsb(g, s, size, wt) { g.font = `${wt} ${size}px "${F}"`; if ('letterSpacing' in g) g.letterSpacing = tr(size) * size + 'px'; const m = g.measureText(s); if ('letterSpacing' in g) g.letterSpacing = '0px'; return m.actualBoundingBoxLeft || 0; }
  // knife cut state: line crosses in 1/16, element collapses to its midline in 1/8
  function knife(t, tc) {
    const d1 = Math.min(E16, 0.1), d2 = Math.min(E8, 0.16);
    if (t < tc) return { sy: 1, line: 0, gone: false };
    if (t < tc + d1) return { sy: 1, line: seg(t, tc, tc + d1), gone: false };
    if (t < tc + d1 + d2) return { sy: 1 - E(seg(t, tc + d1, tc + d1 + d2)), line: 1, gone: false };
    return { sy: 0, line: 1, gone: true };
  }

  // ---------- cached layers ----------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  const colLines = (x, col, y0, y1) => { x.fillStyle = col; for (let i = 0; i < 12; i++) { x.fillRect(fx(i), y0, 1, y1 - y0); x.fillRect(fx(i) + FC - 1, y0, 1, y1 - y0); } };
  const GRID_PAGE = mk(W, H, (x) => colLines(x, C.gPage, 0, H));
  const GRID_PAPER = mk(W, H, (x) => { x.fillStyle = C.paper; x.fillRect(0, 0, W, H); colLines(x, C.gPaper, 0, H); x.fillStyle = C.gPaper; for (let y = MG; y < H; y += 72) x.fillRect(0, y, W, 1); });

  // ---------- the artifact: poster variants from one programme ----------
  const PC = 6, PR = 16, PW = 706, PH = 888;
  const LENS = [4, 1, 1, 3, 1, 2, 1, 3, 2, 1, 4, 1];
  const VAR = {};
  let HS = 0, HL = TITLE_L;   // poster headline size + lines, measured once
  // the original split (last word alone) when it fits; a long title wraps to <= 3 lines at the largest size that fits
  function headlineLay(g, maxW) {
    const o = { family: F, weight: 800, tracking: -0.022 };
    HS = Math.min(118, M.fit(g, TITLE_L[TITLE_L.length - 1], maxW, o, 40, 140)); HL = TITLE_L;
    if (TITLE_L.every((l) => meas(g, l, HS, 800) <= maxW)) return;
    for (let s = 112; s >= 40; s -= 4) {
      const L = M.wrap(g, TITLE, maxW, { ...o, size: s });
      if (L.length <= 3 && L.every((l) => meas(g, l, s, 800) <= maxW)) { HS = s; HL = L; return; }
    }
    HS = 40; HL = M.wrap(g, TITLE, maxW, { ...o, size: 40 }).slice(0, 3);
  }
  function variant(seed) {
    if (VAR[seed]) return VAR[seed];
    const r = M.rng(seed * 7 + 11), bars = [];
    let row = Math.floor(r() * 2), off = Math.floor(r() * 6);
    for (let c = 0; c < PC; c++) {
      const len = LENS[(off + c * 2 + Math.floor(r() * 2)) % LENS.length];
      if (row + len > 11) break;
      const b = { c, r: row, len };
      if (r() < 0.55 && row + len + 1 <= 12) b.grey = { r: row + len, len: Math.min(12 - row - len, 1 + Math.floor(r() * 3)) };
      bars.push(b); row += len;
    }
    // one wide bleeding bar on the right edge (bleeds off the paper)
    const cr = [[-0.55, 9.4], [3.7, 1.2], [0.6, 6.2], [4.3, 8.6], [2.2, 3.4]][seed % 5];
    return (VAR[seed] = { bars, circle: { c: cr[0], r: cr[1] } });
  }
  // draws a poster with its top-left at (0,0) in the current transform.
  // o: {seed, t, build (bars arrive on beats after this time), cut (knife time), circle:[c,r] override, info:[...], wipe 0..1}
  function poster(g, o) {
    const v = variant(o.seed), mw = PW / PC, mh = PH / PR, t = o.t;
    const wipe = o.wipe ?? 1;
    if (wipe <= 0) return;
    g.save(); g.beginPath(); g.rect(0, 0, PW, PH * wipe); g.clip();
    g.fillStyle = C.paper; g.fillRect(0, 0, PW, PH);
    g.fillStyle = C.gPaper;
    for (let i = 1; i < PC; i++) g.fillRect(Math.round(i * mw), 0, 1, PH);
    for (let j = 1; j < PR; j++) g.fillRect(0, Math.round(j * mh), PW, 1);
    // circle (the exception) under the type, bleeding off the paper
    const cc = o.circle || [v.circle.c, v.circle.r], d = mw * 2.15 * (o.cs || 1);
    g.fillStyle = C.sig; g.beginPath(); g.arc(cc[0] * mw + d / 2, cc[1] * mh + d / 2, d / 2, 0, Math.PI * 2); g.fill();
    // bars: secondary grey first, black on top; each arrives on its beat and grows along its length
    const K = o.cut != null ? knife(t, o.cut) : { sy: 1, line: 0 };
    if (K.sy > 0) {
      v.bars.forEach((b, k) => {
        const a1 = o.build == null ? -1e9 : beatAfter(o.build, k), a2 = o.build == null ? -1e9 : beatAfter(o.build, k + 1);
        const x = b.c * mw + 4, bw = mw - 8;
        if (b.grey) { const p = snap(t, a2, E8); if (p > 0) { const y0 = b.grey.r * mh, h = b.grey.len * mh * p; const ym = y0 + b.grey.len * mh / 2; g.fillStyle = C.bar2; g.fillRect(x, ym + (y0 - ym) * K.sy, bw, Math.max(0, (h + 1) * K.sy)); } }
        const p = snap(t, a1, E8); if (p <= 0) return;
        const y0 = b.r * mh, h = b.len * mh * p, ym = y0 + b.len * mh / 2;
        g.fillStyle = C.ink; g.fillRect(x, ym + (y0 - ym) * K.sy, bw, Math.max(0, (h + 1) * K.sy));
      });
    }
    if (K.line > 0 && K.sy > 0) { g.fillStyle = C.ink; g.fillRect(0, 5.5 * mh, PW * K.line, 2); }
    // headline: the film's title, lowercase, flush left, overprinting the circle
    if (o.headline !== false) {
    if (!HS) headlineLay(g, PW - mw * 0.5);
    const hs = HS;
    HL.forEach((l, i) => txt(g, l, mw * 0.22, PH - mh * 0.75 - (HL.length - 1 - i) * hs * 0.98, hs, 800, C.ink));
    }
    // info block: small medium-weight notes on the poster's grid
    if (o.info) { let y = mh * 1.05 + 6; o.info.forEach((s, i) => { if (!s) return; const sz = i ? 30 : 34, wt = i ? 500 : 700;
      M.wrap(g, s, 3 * mw - 16, { size: sz, family: F, weight: wt }).forEach((l) => { txt(g, l, 3 * mw + 4, y, sz, wt, C.ink); y += sz + 8; }); y += i ? 0 : 8; }); }
    g.restore();
  }

  // static wall tiles: finished posters, rendered once
  const TILES = {};
  const tile = (sd) => TILES[sd] || (TILES[sd] = mk(PW, PH, (x) => poster(x, { seed: sd, t: 0, info: null, headline: false })));

  // ---------- caption row: 1 px rule above small notes ----------
  function captionRow(g, slots, x0, x1, p, q = 0) {
    if (p <= 0 || q >= 1) return;
    g.fillStyle = C.ink; g.fillRect(x0, MG, (x1 - x0) * p * (1 - q), 1);
    const xs = slots.filter((sl) => sl[0]).map((sl) => sl[1]).sort((a, b) => a - b);
    slots.forEach(([s, x]) => { if (!s) return;
      const nx = xs.find((v) => v > x), mw = (nx != null ? nx - 24 : Math.max(x1, x + 300)) - x;   // a label never runs into the next one
      let sz = 26, str = String(s), w = meas(g, str, sz, 500);
      if (w > mw) { sz = Math.max(20, Math.floor(sz * mw / w)); w = meas(g, str, sz, 500); }
      if (w > mw) { const ws = str.split(' '); while (ws.length > 1 && meas(g, ws.join(' ').replace(/[\s,;:—–-]+$/, '') + '…', sz, 500) > mw) ws.pop(); str = ws.join(' ').replace(/[\s,;:—–-]+$/, '') + (ws.length < str.split(' ').length ? '…' : ''); }
      reveal(g, str, x, MG + 36, sz, 500, C.ink, p, q); });
  }

  // ---------- mode per cue ----------
  const modeOf = (cue) => {
    if (!cue) return 'title';
    if (cue.type !== 'lyric') return cue.type;
    return { verse: 'spread', pre: 'pre', chorus: 'full', call: 'call', bridge: 'bridge', outro: 'wall' }[cue.section] || 'spread';
  };
  let CAPX = fx(0), CAPW = 900;
  // which verse spreads push into the artifact: those after a chorus (alternating), or every other one when there is no chorus
  const PUSH = (() => { const S = new Set(), anyFull = MAIN.some((c) => modeOf(c) === 'full'); let seenFull = false, prev = false, n = 0;
    for (const c of MAIN) { const m = modeOf(c); if (m === 'full') seenFull = true; if (c.type !== 'lyric' || m !== 'spread') continue;
      const p = (anyFull ? seenFull : n >= 1) && !prev; if (p) S.add(c); prev = p; n++; }
    return S; })();        // where the caption label sits in the current composition

  // ---------- lyric layout ----------
  const LAY = {};
  function lineLay(g, line, key, maxW, full) {
    if (LAY[key]) return LAY[key];
    const toks = line.words.map((w) => ({ ...w, w: w.w.toLowerCase() }));
    const tries = full ? [[230, 2], [206, 2], [184, 2], [164, 3], [146, 3], [128, 3], [112, 4], [96, 4], [84, 5], [72, 5]] : [[150, 2], [136, 3], [124, 3], [114, 4], [110, 5], [96, 6], [84, 7], [72, 8], [64, 9]];
    let best;
    for (const [s, rows] of tries) {
      const L = M.layoutWords(g, toks, { size: s, family: F, weight: 700, tracking: tr(s), maxW, lineH: 1.04 });
      const wd = Math.max(...L.map((w) => w.x + w.width));
      best = { L, s, rows: L.rows };
      if (L.rows <= rows && wd <= maxW + 1) break;
    }
    return (LAY[key] = best);
  }
  // the largest size (step 4) at which text wraps into <= maxL lines that each fit maxW
  function wrapFit(g, str, maxW, hi, lo, maxL, wt) {
    for (let s = hi; s >= lo; s -= 4) { const L = M.wrap(g, str, maxW, { size: s, family: F, weight: wt, tracking: tr(s) }); if (L.length <= maxL && L.every((l) => meas(g, l, s, wt) <= maxW)) return { lines: L, size: s }; }
    return { lines: M.wrap(g, str, maxW, { size: lo, family: F, weight: wt, tracking: tr(lo) }), size: lo };
  }
  // title card text: balanced two-line split; a long title wraps to <= 4 lines instead of overflowing
  function titleLay(g, text) {
    text = String(text || '').toLowerCase();
    const words = text.split(' ');
    let lines = [text];
    if (words.length > 2) { let best = 1e9; for (let k = 1; k < words.length; k++) { const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '); const d = Math.max(meas(g, a, 100, 700), meas(g, b, 100, 700)); if (d < best) { best = d; lines = [a, b]; } } }
    const size = Math.min(lines.length > 1 ? 122 : 148, ...lines.map((l) => M.fit(g, l, 920, { family: F, weight: 700, tracking: -0.022 }, 20, 160)));
    if (size >= 72) return { lines, size };
    // a long title wraps; its first line stays below the caption row (baseline of the last line stays on the signal line)
    const clear = (n, s) => 378 - (n - 1) * s - s * 0.8 >= MG + 56;
    for (let s = 112; s >= 44; s -= 2) { const L = M.wrap(g, text, 920, { size: s, family: F, weight: 700, tracking: tr(s) }); if (L.length <= 4 && clear(L.length, s) && L.every((l) => meas(g, l, s, 700) <= 920)) return { lines: L, size: s }; }
    return wrapFit(g, text, 920, 112, 44, 4, 700);
  }
  const BASE = 860;   // baseline of the last row (caption-safe bottom stays free)
  function lineCut(cue, li) {
    const line = cue.lines[li], nx = cue.lines[li + 1];
    const lastS = line.words.length ? line.words[line.words.length - 1].s : line.t0;
    let tc = nx ? nx.t0 - 0.3 : cue.t1 - 0.3;      // hold each line until the next one rises in
    tc = Math.min(tc, cue.t1 - 0.3);
    tc = Math.max(tc, lastS + 0.35);
    return nx ? Math.min(tc, nx.t0 - 0.3) : tc;
  }
  // draws a lyric line flush left at X; returns the layout + geometry for the circle
  function drawLine(g, cue, li, t, X, maxW, full) {
    const line = cue.lines[li];
    const T = lineLay(g, line, cue.t0 + ':' + li + ':' + maxW, maxW, full);
    const tc = lineCut(cue, li), K = knife(t, tc);
    if (K.gone || t < line.t0 - 0.2) return T;
    const s = T.s, lh = s * 1.04, y0 = BASE - (T.rows - 1) * lh;
    // the cut line runs in the gap under the middle row (below descenders, above the next row's ascenders); the line collapses onto it
    const midY = y0 + Math.max(0, Math.ceil(T.rows / 2) - 1) * lh + s * 0.25;
    // long lines (4+ rows): word entries are compressed so the whole line has settled ~1 s after it starts
    const lastS = line.words.length ? line.words[line.words.length - 1].s : line.t0;
    const kz = T.rows >= 4 && lastS - line.t0 > 0.8 ? 0.8 / (lastS - line.t0) : 1;
    g.save(); g.translate(0, midY); g.scale(1, Math.max(0.001, K.sy)); g.translate(0, -midY);
    for (const w of T.L) {
      const p = snap(t, line.t0 + (w.s - line.t0) * kz + 0.04, Math.min(E16 * 1.2, 0.13));
      reveal(g, w.w, X + w.x, y0 + w.y, s, 700, C.ink, p);
    }
    g.restore();
    if (K.line > 0 && K.sy > 0.02) { g.fillStyle = C.ink; const wd = Math.max(...T.L.map((w) => w.x + w.width)); g.fillRect(X, midY, wd * K.line, 2); }
    T.y0 = y0; T.lh = lh;
    return T;
  }
  const activeLines = (cue, t) => cue.lines.map((l, i) => i).filter((i) => t >= cue.lines[i].t0 - 0.2 && t < lineCut(cue, i) + 0.3);

  // circle positions (poster units) per lyric line: the exception's path
  const CPATH = [[-0.55, 9.4], [3.6, 1.0], [1.4, 6.0], [4.4, 8.8], [0.3, 2.6], [2.6, 4.2], [4.0, 0.2], [-0.4, 5.6]];
  function circleOnPoster(cue, t) {
    const li = M.lineAt(cue, t), line = cue.lines[li];
    const base = (MAIN.indexOf(cue) * 3) % CPATH.length;
    const A = CPATH[(base + Math.max(0, li - 1)) % CPATH.length], B = CPATH[(base + li) % CPATH.length];
    if (li === 0) return { pos: B, off: false };
    const a = line.t0 - 0.25;
    const f = seg(t, a, a + 0.3) * 0.45 + seg(t, a + 0.3 + E8, a + 0.75 + E8) * 0.55;   // linear, pauses one eighth mid-flight
    return { pos: [lerp(A[0], B[0], f), lerp(A[1], B[1], f)], off: f > 0 && f < 1 };
  }
  function readout(pos, off) { return `x ${pos[0].toFixed(2)} · y ${pos[1].toFixed(2)}` + (off ? ' · live' : ''); }

  const barNo = (t) => { const i = Math.max(0, bIdx(t)); return `tc ${String(Math.floor(i / 4) + 1).padStart(2, '0')}.${(i % 4) + 1}`; };
  const pad = (n) => String(n).padStart(2, '0');

  // poster placement on the spread (right page) and mirrored (left page)
  const PX_R = fx(7), PX_L = fx(0), PY = MG;

  window.STYLE = {
    name: 'swissmotion',
    fonts: [`400 100px "${F}"`, `500 30px "${F}"`, `700 100px "${F}"`, `800 100px "${F}"`],

    bg(g, c) {
      const { t } = c, cue = c.cue, mode = modeOf(cue);
      g.fillStyle = C.page; g.fillRect(0, 0, W, H);
      if (!cue) {
        // before the first cue / between cues: the finished opening spread (title on the line, built poster, caption row)
        g.drawImage(GRID_PAGE, 0, 0);
        g.fillStyle = C.sig; g.fillRect(0, 398, W, 5);
        g.save(); g.translate(PX_R, PY); poster(g, { seed: 1, t, info: null }); g.restore();
        captionRow(g, [[NAME !== TITLE ? NAME : '', fx(0)], [barNo(t), fx(4)]], fx(0), fx(6) - FG, 1);
        const { lines, size } = titleLay(g, TITLE);
        lines.forEach((l, i) => txt(g, l, fx(0) + lsb(g, l, size, 700), (lines.length > 1 ? 378 : 368) - (lines.length - 1 - i) * size, size, 700, C.ink));
        CAPX = fx(0); CAPW = 900;
        return;
      }
      if (mode === 'full') {
        // paper appears by a vertical wipe landing on the cue's first downbeat
        const p = cue ? snap(t, cue.t0 + E8 * 2, E8 * 2) : 1;
        g.drawImage(GRID_PAPER, 0, 0, W, H * p, 0, 0, W, H * p);
        if (p < 1) { g.fillStyle = C.ink; g.fillRect(0, H * p - 1, W, 2); }
        return;
      }
      if (mode === 'title' || mode === 'call') {
        // grid columns grow out of the line / the dot, one column per sixteenth
        const y = mode === 'title' ? 400 : 540, t0 = cue ? (cue.t0 === 0 ? -1 : cue.t0) : -1;
        g.fillStyle = C.gBuild;
        for (let i = 0; i < 12; i++) {
          const p = snap(t, t0 + 0.25 + (i + 1) * E16 * 0.8, E16 * 2);
          if (p <= 0) continue;
          for (const xx of [fx(i), fx(i) + FC - 1]) { g.fillRect(xx, y - y * p, 1, y * p); g.fillRect(xx, y, 1, (H - y) * p); }
        }
        return;
      }
      g.drawImage(GRID_PAGE, 0, 0);
      if (mode === 'pre') {   // pre-chorus: baseline rules draw on the beat, one per beat, linear
        const i0 = bIdx(cue.t0), n = bIdx(t) - i0;
        g.fillStyle = C.gBuild;
        for (let k = 0; k < Math.min(n + 1, 40); k++) { const a = BT[i0 + k] || 0; const p = seg(t, a, a + E8); g.fillRect(0, MG + k * 24, W * p, 1); }
      }
    },

    cues: {
      title(g, cue, c) {
        const { t } = c, lt = cue.t0 === 0 ? c.lt + 1.5 : c.lt, dur = c.dur, T0 = t - lt;
        const out = cue.t1 - Math.min(E16, 0.1) - Math.min(E8, 0.16) - 0.02;   // knife lands on the cut
        const A0 = cue.t0 === 0 ? 0.35 : 0.1 - E8;   // later titles rise in at once, no empty page
        const q = snap(t, out + 0.2, 0.2);
        // the signal line strikes across the frame (linear), the poster wipes in on the right page
        const lp = seg(lt, 0, 0.35);
        g.fillStyle = C.sig; g.fillRect(0, 398, W * lp, 5);
        g.save(); g.translate(PX_R, PY);
        poster(g, { seed: 1 + MAIN.indexOf(cue), t, build: cue.t0 === 0 ? null : T0 + 0.1, wipe: snap(lt, A0 + E8 * 2, E8 * 2), cut: out, circle: [3.9, 13.1], cs: 0.8, info: [cue.kicker ? cue.kicker.toLowerCase() : '', cue.sub && cue.sub.length < 28 ? cue.sub.toLowerCase() : ''] });
        g.restore();
        captionRow(g, [[cue.kicker, fx(0)], [barNo(t), fx(4)]], fx(0), fx(6) - FG, snap(lt, 0.2, E8), q);
        // title: lowercase, two lines flush left, sitting on the line
        const { lines, size } = titleLay(g, cue.text || TITLE);
        const K = knife(t, out);
        lines.forEach((l, i) => {
          const y = (lines.length > 1 ? 378 : 368) - (lines.length - 1 - i) * size * 1.0;
          const p = snap(lt, A0 + i * E8 + E8, E8);
          g.save(); const my = y - size * 0.36; g.translate(0, my); g.scale(1, Math.max(0.001, K.sy)); g.translate(0, -my);
          reveal(g, l, fx(0) + lsb(g, l, size, 700), y, size, 700, C.ink, p);
          g.restore();
        });
        if (cue.sub) {
          const lines2 = M.wrap(g, cue.sub, 852, { size: 34, family: F, weight: 500 });
          const y0 = 984 - (lines2.length - 1) * 44;
          const p = snap(lt, 1.0, E8);
          g.fillStyle = C.ink; g.fillRect(fx(0), y0 - 58, 852 * p * (1 - q), 1);
          lines2.forEach((l, i) => reveal(g, l, fx(0), y0 + i * 44, 34, 500, C.ink, snap(lt, 1.0 + i * E16 + E16, E16), q));
        }
        CAPX = fx(0); CAPW = 900;
      },

      lyric(g, cue, c) {
        const { t } = c, mode = modeOf(cue), lt = c.lt;
        const li = M.lineAt(cue, t), N = cue.lines.length;
        const seed = 20 + MAIN.indexOf(cue) * 5;
        const row = (extra, x0, x1) => captionRow(g, [[NAME, fx(0)], [`no ${pad(li + 1)} / ${pad(N)}`, x0], [extra, x1]], fx(0), mode === 'full' || mode === 'pre' ? W - MG : fx(6) - FG, snap(lt, E8, E8), 0);
        const lineBuild = (i) => cue.lines[i].t0 - 0.35;

        if (mode === 'spread') {
          // verse: locked spread; the poster hard-pans one page on every second line
          const push = PUSH.has(cue);   // a verse after the chorus: push into the artifact, it bleeds past the frame
          const side = (i) => (push ? 0 : i % 2);
          const cur = side(li), prev = li > 0 ? side(li - 1) : cur;
          const a = cue.lines[li].t0 - 0.32, pp = E(seg(t, a, a + 0.24));
          const px = lerp(prev ? PX_L : PX_R, cur ? PX_L : PX_R, pp);
          const cp = circleOnPoster(cue, t);
          g.save();
          if (push) { const z = lerp(1, 1.7, E(seg(lt, 0.05, 0.05 + BEAT * 1.5))); g.beginPath(); g.rect(fx(7) - 1, 0, W, H); g.clip(); g.translate(px, PY + 40 * (z - 1)); g.scale(z, z); }
          else g.translate(px, PY);
          poster(g, { seed: seed + li, t, build: lineBuild(li), cut: lineCut(cue, li), circle: cp.pos, wipe: snap(lt, E8 * 2, E8 * 2), info: push ? null : [cue.section, `no ${pad(li + 1)} / ${pad(N)}`, barNo(t)] });
          g.restore();
          const X = cur ? fx(6) : fx(0), mw = cur ? 852 : 900;
          captionRow(g, [[NAME, X], [`no ${pad(li + 1)} / ${pad(N)}`, X + 438]], X, X + mw, snap(lt, E8, E8));
          for (const i of activeLines(cue, t)) drawLine(g, cue, i, t, side(i) ? fx(6) : fx(0), side(i) ? 852 : 900, false);
          CAPX = X; CAPW = mw;
          return;
        }

        if (mode === 'pre') {
          // programme: a giant line numeral climbs in 4 eased steps on the right page; rule notes beside it
          row(cue.section, fx(4), fx(8));
          for (const i of activeLines(cue, t)) {
            const l = cue.lines[i], a = l.t0 - 0.3, out = lineCut(cue, i);
            const n = String(i + 1);
            const size = Math.min(980, M.fit(g, n, W - fx(7) - 20, { family: F, weight: 700, tracking: tr(980) }, 200, 980));
            g.font = `700 ${size}px "${F}"`; const dsc = Math.max(0, g.measureText(n).actualBoundingBoxDescent || 0);
            const base = H - MG - dsc - 2, h = size * 0.715;
            const up = steps(t, a, a + BEAT, 4), down = snap(t, out + 0.2, 0.2);
            g.save(); g.beginPath(); g.rect(fx(7) - 40, base - h - 40, W - fx(7) + 40, h + 40 + dsc + 2); g.clip();
            txt(g, n, fx(7) + lsb(g, n, size, 700), base + (1 - up) * (h + 40) + down * (h + 40), size, 700, C.ink);
            g.restore();
            const notes = [`no ${pad(i + 1)} / ${pad(N)}`, `total ${pad(l.words.length)}`, barNo(t)];
            const nx = fx(10);
            g.fillStyle = C.ink; g.fillRect(nx, 200, (FC * 2 + FG) * snap(t, a + BEAT, E8) * (1 - down), 1);
            notes.forEach((s, k) => reveal(g, s, nx, 234 + k * 32, 24, 500, C.ink, snap(t, a + BEAT + (k + 1) * E16, E16), down));
            drawLine(g, cue, i, t, fx(0), 900, false);
          }
          // the hesitation: the circle twitches off its grid cell on downbeats and snaps back
          const dI = M.lastOf(M.A.downbeats, t), dT = dI >= 0 ? M.A.downbeats[dI] : 0;
          const tw = Math.max(0, 1 - (t - dT) / (E8 * 1.5)) * 0.3;
          g.fillStyle = C.sig; g.beginPath(); g.arc(fx(8) + FC / 2 + tw * 146, 250 + FC / 2, FC / 2, 0, Math.PI * 2); g.fill();
          CAPX = fx(0); CAPW = 900;
          return;
        }

        if (mode === 'full') {
          // chorus: the grid extends past the page; one diagonal of bars across 12 columns; the circle at 2x
          for (const i of activeLines(cue, t)) {
            const T = lineLay(g, cue.lines[i], cue.t0 + ':' + i + ':1728', 1728, true);
            const top = BASE - (T.rows - 1) * T.s * 1.04 - T.s * 0.78 - 36;
            const y0 = 170, RH = Math.max(80, top - y0);
            const K = knife(t, lineCut(cue, i)), a = lineBuild(i);
            const r = M.rng(seed * 13 + i * 7);
            const pat = [6, 2, 3, 1, 5, 2, 4, 1, 3, 2, 5, 1], off = Math.floor(r() * 12);
            if (K.sy > 0) for (let k = 0; k < 12; k++) {
              const hh = Math.max(36, RH * pat[(k + off) % 12] / 6);
              const yy = y0 + (RH - hh) * (i % 2 ? (11 - k) / 11 : k / 11);
              const x = fx(k);
              const arr = (m) => beatAfter(a, m >> 1) + (m & 1) * E8;
              const p2 = snap(t, arr(k + 1), E16);
              if (p2 > 0 && k < 11 && (k + off) % 3 !== 0) { g.fillStyle = C.bar2; const h2 = hh * 0.62; const ym = yy + hh / 2 + 12; g.fillRect(fx(k + 1) - FG - 1, ym - h2 / 2 * K.sy, FC * 0.5 + FG, h2 * p2 * K.sy); }
              const p = snap(t, arr(k), E16); if (p <= 0) continue;
              const ym = yy + hh / 2;
              g.fillStyle = C.ink; g.fillRect(x, ym + (yy - ym) * K.sy, FC + 1, hh * p * K.sy + 1);
            }
          }
          // the circle: goes linearly (unsnapped) to sit behind the line's hero word
          const tgt = (i) => {
            const T = lineLay(g, cue.lines[i], cue.t0 + ':' + i + ':1728', 1728, true);
            const y0 = BASE - (T.rows - 1) * T.s * 1.04;
            const hw = T.L.find((w) => HERO.test(w.w));
            if (hw) return [fx(0) + hw.x + Math.min(hw.width, T.s * 2.2) * 0.55, y0 + hw.y - T.s * 0.34, T.s * 1.9];
            return [fx(9) + 60, 330, 420];
          };
          const A = tgt(Math.max(0, li - 1)), B = tgt(li), a = cue.lines[li].t0 - 0.3;
          const f = li === 0 ? 1 : seg(t, a, a + 0.3) * 0.45 + seg(t, a + 0.3 + E8, a + 0.8 + E8) * 0.55;
          const enter = li === 0 ? E(seg(lt, 0, E8 * 3)) : 1;
          const cx = lerp(A[0], B[0], f), cy = lerp(A[1], B[1], f), cd = lerp(A[2], B[2], f) * enter;
          g.fillStyle = C.sig; g.beginPath(); g.arc(cx, cy, cd / 2, 0, Math.PI * 2); g.fill();
          for (const i of activeLines(cue, t)) drawLine(g, cue, i, t, fx(0), 1728, true);
          row(readout([(cx - MG) / 146, (cy - MG) / 24], f > 0 && f < 1), fx(4), fx(8));
          CAPX = fx(0); CAPW = 1200;
          return;
        }

        if (mode === 'call') {
          // a single dot is placed on the page; the grid grows from it
          const d = 292 + 30 * c.beat;   // on the page from the cue's first frame
          g.fillStyle = C.sig; g.beginPath(); g.arc(fx(9) + FC / 2 + 73, 540, d / 2, 0, Math.PI * 2); g.fill();
          captionRow(g, [[NAME, fx(0)], [`no ${pad(li + 1)} / ${pad(N)}`, fx(4)], [cue.section, fx(8)]], fx(0), W - MG, 1);
          for (const i of activeLines(cue, t)) drawLine(g, cue, i, t, fx(0), 900, false);
          CAPX = fx(0); CAPW = 900;
          return;
        }

        if (mode === 'bridge') {
          // rotate the artifact 90 degrees in 1.5 beats and stop; then bar labels; then a linear playhead reads it as a score
          const rd = BEAT * 1.5, rp = E(seg(lt, 0.1, 0.1 + rd));
          const s = lerp(1, 0.94, rp), cx = lerp(PX_R + PW / 2, fx(6) + 426, rp), cy = 540;
          g.save(); g.translate(cx, cy); g.rotate(-Math.PI / 2 * rp); g.scale(s, s); g.translate(-PW / 2, -PH / 2);
          const cp = circleOnPoster(cue, t);
          poster(g, { seed: seed + li, t, build: lineBuild(li), cut: lineCut(cue, li), circle: cp.pos, info: null });
          g.restore();
          const RW = PH * 0.94, RH = PW * 0.94, rx = cx - RW / 2, ry = cy - RH / 2;
          if (rp >= 1) {
            const la = cue.t0 + 0.1 + rd + E8;
            for (let k = 0; k < 4; k++) {
              const x = rx + k * RW / 4;
              g.fillStyle = C.ink; g.fillRect(x, ry + RH + 14, 1, 18 * snap(t, la + k * E16, E16));
              reveal(g, `no ${pad(k + 1)}`, x + 8, ry + RH + 46, 24, 500, C.ink, snap(t, la + k * E16 + E16, E16));
            }
            const pa = la + BEAT, bar = BEAT * 4;
            if (t > pa) { const u = ((t - pa) % bar) / bar; g.fillStyle = C.ink; g.fillRect(rx + u * RW, ry - 18, 2, RH + 36); }
          }
          row(cue.section, fx(4), fx(8));
          for (const i of activeLines(cue, t)) drawLine(g, cue, i, t, fx(0), 830, false);
          CAPX = fx(0); CAPW = 830;
          return;
        }

        // wall: pull out to many posters from the same programme
        // the window is exactly one poster (x 1118..1824, y 96..984); it pulls out to a 3 x 3 wall inside it
        const sp = E(seg(lt, 0.05, 0.05 + BEAT * 1.5));
        const S1 = (PW - 2 * FG) / 3 / PW, s = lerp(1, S1, sp), ccx = PX_R + PW / 2, ccy = PY + PH / 2;
        const gx = lerp(PW + 200, PW + FG / S1, sp), gy = lerp(PH + 200, PH + (PH - 3 * PH * S1) / 2 / S1, sp);
        g.save(); g.beginPath(); g.rect(PX_R, PY, PW, PH); g.clip();
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const wx = ccx + (i * gx - PW / 2) * s, wy = ccy + (j * gy - PH / 2) * s;
          if (wx > PX_R + PW || wy > PY + PH || wx + PW * s < PX_R || wy + PH * s < PY) continue;
          g.save(); g.translate(wx, wy); g.scale(s, s);
          const hero = i === 0 && j === 0;
          if (hero) poster(g, { seed: seed + li, t, build: lineBuild(li), cut: lineCut(cue, li), info: null });
          else g.drawImage(tile(40 + (i + 2) * 5 + (j + 2)), 0, 0);
          g.restore();
        }
        g.restore();
        row(cue.section, fx(3), fx(5));
        for (const i of activeLines(cue, t)) drawLine(g, cue, i, t, fx(0), 852, false);
        CAPX = fx(0); CAPW = 852;
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c, out = cue.t0 + dur - 0.28, q = snap(t, out + 0.2, 0.2), K = knife(t, out);
        const idx = MAIN.indexOf(cue);
        g.save(); g.translate(PX_R, PY);
        poster(g, { seed: 60 + idx, t, build: cue.t0 - 0.2, cut: out, wipe: snap(lt, E8 * 2, E8 * 2), info: null });
        g.restore();
        captionRow(g, [[cue.kicker, fx(0)], [NAME, fx(3)]], fx(0), fx(6) - FG, snap(lt, E8, E8), q);
        // extreme scale contrast: the claim climbs one module at a time
        const big = cue.big.toLowerCase(), size = Math.min(330, M.fit(g, big, 920, { family: F, weight: 800, tracking: -0.022 }, 72, 340));
        const base = 560, h = size * 0.74;
        const up = steps(lt, 0.05, 0.05 + BEAT, 4);
        g.save(); const my = base - h / 2; g.translate(0, my); g.scale(1, Math.max(0.001, K.sy)); g.translate(0, -my);
        g.beginPath(); g.rect(fx(0) - 30, base - h - 40, 1000, h + 40 + size * 0.05); g.clip();
        txt(g, big, fx(0) + lsb(g, big, size, 800), base + (1 - up) * (h + 40), size, 800, C.ink);
        g.restore();
        if (K.line > 0 && K.sy > 0) { g.fillStyle = C.ink; g.fillRect(fx(0), base - h / 2, meas(g, big, size, 800) * K.line, 2); }
        let ls = 50, lab = M.wrap(g, cue.label || '', 900, { size: ls, family: F, weight: 700 });
        if (lab.length > 3) { ls = 40; lab = M.wrap(g, cue.label, 900, { size: ls, family: F, weight: 700 }).slice(0, 5); }
        const lh = ls + 10;
        if (lab.length) { g.fillStyle = C.ink; g.fillRect(fx(0), base + 40, 900 * snap(lt, BEAT, E8) * (1 - q), 1); }
        lab.forEach((l, i) => reveal(g, l, fx(0), base + 50 + ls * 1.2 + i * lh, ls, 700, C.ink, snap(lt, BEAT + (i + 1) * E16, E16), q));
        if (cue.note) { const ns = Math.min(32, M.fit(g, cue.note, 900, { family: F, weight: 500 }, 20, 32));
          reveal(g, cue.note, fx(0), base + 50 + ls * 1.2 + lab.length * lh + 20, ns, 500, C.mute, snap(lt, BEAT + E8 * 2, E16), q); }
        CAPX = fx(0); CAPW = 900;
      },

      facts(g, cue, c) {
        const { t, lt } = c, n = cue.items.length, out = cue.t1 - 0.25, q = snap(t, out + 0.2, 0.2);
        const i = Math.max(0, M.lastOf(cue.items, t));
        captionRow(g, [[cue.kicker, fx(0)], [`${pad(i + 1)} / ${pad(n)}`, fx(4)], [NAME, fx(8)]], fx(0), W - MG, snap(lt, E8 * 0.5, E8 * 0.5), q);
        // split frame into equal cells; each cell's paper wipes down on its item's time
        // up to 4 items: 2 x 2 cells; more: 3 columns, as many rows as needed, cells shrink to stay inside the page
        const NC = n <= 4 ? 2 : 3, NR = Math.ceil(n / NC);
        const cw = NC === 2 ? 852 : (W - 2 * MG - (NC - 1) * 24) / NC, ch = Math.min(330, Math.floor((H - MG - 168 - (NR - 1) * 24) / NR)), K = knife(t, out);
        const cellXY = (k) => [fx(0) + (k % NC) * (cw + 24), 168 + Math.floor(k / NC) * (ch + 24)];
        cue.items.forEach((it, k) => {
          const [x, y] = cellXY(k);
          const p = snap(t, it.t + 0.02, E8 * 0.7);
          if (p <= 0) { g.strokeStyle = C.gBuild; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1); return; }
          g.save(); const my = y + ch / 2; g.translate(0, my); g.scale(1, Math.max(0.001, K.sy)); g.translate(0, -my);
          g.fillStyle = C.paper; g.fillRect(x, y, cw, ch * p);
          g.beginPath(); g.rect(x, y, cw, ch * p); g.clip();
          g.fillStyle = C.gPaper; for (let m = 1; m < 6; m++) g.fillRect(x + m * cw / 6, y, 1, ch);
          const s = Math.min(170, (ch - 140) / 0.74, M.fit(g, it.big.toLowerCase(), cw - 80, { family: F, weight: 800, tracking: -0.022 }, 48, 180));
          const bp = snap(t, it.t + E8, E8);
          reveal(g, it.big.toLowerCase(), x + 36 + lsb(g, it.big.toLowerCase(), s, 800), y + 40 + s * 0.74, s, 800, C.ink, bp);
          g.fillStyle = C.ink; g.fillRect(x + 36, y + ch - 86, (cw - 72) * snap(t, it.t + E8 * 1.5, E8), 1);
          if (it.label) reveal(g, it.label, x + 36, y + ch - 40, Math.min(32, M.fit(g, it.label, cw - 72, { family: F, weight: 500 }, 20, 32)), 500, C.ink, snap(t, it.t + E8 * 2, E16));
          g.restore();
        });
        // the circle hops linearly to the active cell's corner
        const pos = (k) => { const [x, y] = cellXY(k); return [x + cw - 76, y + ch - 76]; };
        const A = pos(Math.max(0, i - 1)), B = pos(i), it = cue.items[i];
        const f = i === 0 ? 1 : seg(t, it.t - 0.12, it.t + 0.18);
        if (K.sy > 0.05) { g.fillStyle = C.sig; g.beginPath(); g.arc(lerp(A[0], B[0], f), lerp(A[1], B[1], f), 44 * (i === 0 ? snap(lt, E8, E8) : 1), 0, Math.PI * 2); g.fill(); }
        CAPX = fx(0); CAPW = 1200;
      },

      caption(g, cue, c) {
        const { t, lt, dur } = c;
        const p = snap(lt, E8, E8), q = snap(lt, dur, 0.18);
        const size = Math.min(34, M.fit(g, cue.text, CAPW, { family: F, weight: 500 }, 24, 34));
        const y = H - MG - 6;
        g.fillStyle = C.ink; g.fillRect(CAPX, y - size - 22, Math.min(CAPW, meas(g, cue.text, size, 500) + 40) * seg(lt, 0, 0.3) * (1 - q), 1);
        reveal(g, cue.text, CAPX, y, size, 500, C.ink, p, q);
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        // end card: the opening spread again; the hero poster rebuilds on the right page
        let lines = (cue.text || TITLE).split('|').map((s) => s.trim().toLowerCase()).filter(Boolean);
        let size = Math.min(140, ...lines.map((l) => M.fit(g, l, 900, { family: F, weight: 700, tracking: -0.022 }, 20, 150)));
        if (size < 60) ({ lines, size } = wrapFit(g, lines.join(' '), 900, 96, 56, 4, 700));
        const lp = seg(lt, 0.1, 0.5);
        g.fillStyle = C.sig; g.fillRect(0, 418, W * lp, 5);
        g.save(); g.translate(PX_R, PY);
        poster(g, { seed: 1, t, build: cue.t0, wipe: snap(lt, 0.4 + E8 * 2, E8 * 2), info: null });
        g.restore();
        captionRow(g, [[cue.kicker, fx(0)]], fx(0), fx(6) - FG, snap(lt, E8, E8));
        lines.forEach((l, i) => reveal(g, l, fx(0) + lsb(g, l, size, 700), 388 - (lines.length - 1 - i) * size, size, 700, C.ink, snap(lt, 0.5 + i * E8 + E8, E8)));
        const fb = !cue.date && !cue.sub ? CUES.filter((x) => x.type === 'fact' && x.t0 < cue.t0).pop() : null;   // nothing below: restate the last fact
        if (cue.date) reveal(g, cue.date.toLowerCase(), fx(0), 520, Math.min(54, M.fit(g, cue.date.toLowerCase(), 900, { family: F, weight: 800 }, 30, 54)), 800, C.ink, snap(lt, 0.6 + BEAT, E8));
        else if (fb && fb.big) reveal(g, fb.big.toLowerCase(), fx(0), 520, Math.min(54, M.fit(g, fb.big.toLowerCase(), 900, { family: F, weight: 800 }, 30, 54)), 800, C.ink, snap(lt, 0.6 + BEAT, E8));
        if (cue.sub) {
          const parts = cue.sub.split(' · ');
          const y0 = 984 - (parts.length - 1) * 42;
          g.fillStyle = C.ink; g.fillRect(fx(0), y0 - 54, 852 * snap(lt, 0.8 + BEAT, E8), 1);
          parts.forEach((s, i) => reveal(g, s, fx(0), y0 + i * 42, Math.min(30, M.fit(g, s, 852, { family: F, weight: 500 }, 20, 30)), 500, C.ink, snap(lt, 0.8 + BEAT + (i + 1) * E16, E16)));
        }
        CAPX = fx(0); CAPW = 900;
      },
    },
    post() {},
  };
})();
