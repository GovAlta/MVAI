/* STYLE: morph — "One shape, never cut". Dribbble UI-morph product-film grammar.
 * Warm-gray canvas ECEAE5, ink 0B0B0B, white components, one accent: blue 1F5BFF (= "now / act").
 * One container is always on screen. It morphs size, radius and fill between states on
 * M.track springs (zeta 0.8); its content swaps behind a short blur. A drawn arrow cursor
 * drives every change with real clicks (press dip 0.92) that land on beats. Soft log-zoom camera.
 * The whole film is a precomputed state list (built once, after fonts load); every frame is a
 * pure function of t. Sources: AbubakrChan/product-launch-motion v2, Barty-Bart motion-broll,
 * howseen-ai/claude-motion-design.
 */
(function () {
  const P = { canvas: '#ECEAE5', ink: '#0B0B0B', white: '#FFFFFF', blue: '#1F5BFF', mute: '#66635D', muteD: '#A8A59F',
    soft: '#F2F1ED', line: '#DCD9D2', inkLine: '#2A2A2A' };
  const F = 'Geist', FM = 'Geist Mono';
  const W = 1920, H = 1080, SAFE = 96, MAXW = W - SAFE * 2, MAXH = H - SAFE * 2;
  const TL = window.TIMELINE;
  const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const MONTHL = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  // UI microcopy (interface verbs, not claims). Everything else comes from the timeline.
  // (the button / toast labels come from the video's own CTA, see ctaVerb / toastLabel below)
  const CTA = TL.cues.find((c) => c.type === 'cta') || null;
  const UI = { button: ctaVerb(CTA), toast: toastLabel(CTA) };
  function ctaVerb(c) {
    // a short call-to-action verb from the video's CTA: the words before its date ("APPLY BY OCT 21" -> "Apply"), else a short kicker
    if (!c) return '';
    const sc = (s) => s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s;
    const d = String(c.date || '').split(/\s+/).filter(Boolean), out = [];
    for (const w of d) { if (/\d/.test(w) || MONTHS.some((m) => w.toUpperCase().startsWith(m))) break; out.push(w); }
    while (out.length && /^(by|on|before|until|at|the|for|to|from)$/i.test(out[out.length - 1])) out.pop();
    const v = out.join(' ');
    if (v && v.length <= 22) return sc(v);
    const k = String(c.kicker || '').split(/\s+·\s+/)[0].trim();
    return k && k.length <= 22 && k.split(/\s+/).length <= 3 && !/\d/.test(k) ? sc(k) : '';
  }
  function toastLabel(c) { const k = String(c && c.kicker || '').split(/\s+·\s+/)[0].trim(); return k.length && k.length <= 28 ? k : ''; }
  // captions are lower-thirds: containers lift above them while one is on screen
  const CAPS = TL.cues.filter((c) => c.type === 'caption');
  const CAPLIFT = 150;
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  function capAt(t) { let v = 0; for (const c of CAPS) v = Math.max(v, M.smooth(M.map(t, c.t0 - 0.45, c.t0 - 0.05)) * (1 - M.smooth(M.map(t, c.t1 + 0.05, c.t1 + 0.45)))); return v; }
  // the video's main title (for a CTA with no text)
  const MAINTITLE = (() => { const ts = TL.cues.filter((c) => c.type === 'title' && c.text).sort((a, b) => b.text.length - a.text.length); return TL.title || (ts[0] && ts[0].text) || ''; })();
  const MORPH = [0.8, 2.3], CAM = [1, 1.25], CUR = [0.9, 1.9];

  let BLUR = 0;
  const _text = M.text;
  M.text = function (g, str, x, y, o = {}) {
    if (BLUR < 0.4 || o.noFill) return _text(g, str, x, y, o);
    const a0 = g.globalAlpha, r = BLUR * 0.55, offs = [[0, 0, 0.34], [r, 0, 0.2], [-r, 0, 0.2], [0, r, 0.2], [0, -r, 0.2], [r * 0.7, r * 0.7, 0.12], [-r * 0.7, -r * 0.7, 0.12]];
    let w = 0; for (const [dx, dy, k] of offs) { g.globalAlpha = a0 * k; w = _text(g, str, x + dx, y + dy, o); }
    g.globalAlpha = a0; return w;
  };
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(M.clamp(v, 0, 255))).join(',')},${a})`;
  const lum = (c) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
  const T = (g, s, x, y, size, o = {}) => M.text(g, s, x, y, { size, family: o.family || F, weight: o.weight || 700, tracking: o.tr ?? -0.02, color: o.color, align: o.align });
  const MS = (g, s, size, o = {}) => M.measure(g, s, { size, family: o.family || F, weight: o.weight || 700, tracking: o.tr ?? -0.02 });
  const fitSize = (g, s, maxW, weight, tr, lo, hi) => { const w = MS(g, s, 100, { weight, tr }); return M.clamp(100 * maxW / w, lo, hi); };
  const beats = () => M.A.beats || [];
  // nearest beat to t within ±tol (or t)
  function snap(t, tol = 0.12, arr) { arr = arr || beats(); let best = t, d = tol; for (const b of arr) { const e = Math.abs(b - t); if (e < d) { d = e; best = b; } if (b > t + tol) break; } return best; }
  function beatIn(a, b, arr) { arr = arr || beats(); for (const x of arr) if (x >= a && x <= b) return x; return null; }
  function wrapW(g, str, maxW, size, weight) { return M.wrap(g, str, maxW, { size, family: F, weight, tracking: -0.01 }); }
  // a label paragraph: one line if it fits, else wrapped to <= maxL lines, shrinking (to 0.72x at most) only if needed
  function paraFit(g, str, maxW, size, weight, maxL = 2) {
    str = String(str || ''); let sz = size, ls = [str];
    for (let k = 0; k < 6; k++) { sz = Math.round(size * (1 - k * 0.056)); ls = wrapW(g, str, maxW, sz, weight); if (ls.length <= maxL) break; }
    return { lines: ls.slice(0, maxL + 1), size: sz, lh: sz * 1.22 };
  }
  function para(g, str, x, y, maxW, size, o = {}) {
    const P2 = paraFit(g, str, maxW, size, o.weight || 700, o.maxL || 2);
    P2.lines.forEach((l, i) => T(g, l, x, y + i * P2.lh, P2.size, { weight: o.weight || 700, tr: o.tr ?? -0.02, color: o.color }));
    return P2.lines.length * P2.lh;
  }

  // ------------------------------------------------------------------ state list
  let S = null; // built lazily (needs loaded fonts for measuring)
  function build(g) {
    const cues = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
    const main = cues.filter((c) => c.type !== 'caption');
    const segs = [], groups = [], presses = [], sats = [];
    let gi = 0;
    const place = () => { const k = gi++; return [960 + 110 * Math.sin(k * 1.9), 540 + 60 * Math.cos(k * 1.37)]; };
    function group(cue, t0, chrome, extra = {}) { const gr = { cue, t0, t1: Infinity, chrome, ...extra }; groups.push(gr); return gr; }
    function seg(gr, t, o) {
      const s = { group: gr, cue: gr.cue, t, z: 1, r: 40, fill: P.white, hit: [0, 0], click: true, ...o };
      if (s.wx === undefined) { s.wx = gr.wx; s.wy = gr.wy; }
      segs.push(s); return s;
    }
    const press = (t, s, dx, dy, kind = 'click', t1) => presses.push({ t, t1: t1 ?? t, seg: s, dx, dy, kind });

    main.forEach((cue, ci) => {
      const next = main[ci + 1], tEnd = next ? next.t0 : TL.duration;
      const [wx, wy] = place();
      const B = (fn) => fn;
      if (cue.type === 'title') {
        const gr = group(cue, cue.t0, null); gr.wx = wx; gr.wy = wy;
        const ps = MS(g, cue.text, 104, { weight: 800, tr: -0.03 });
        let pillW = Math.min(MAXW, ps + 190), pillSize = 104, pillLines = [cue.text], pillH = 210;
        if (ps + 190 > MAXW) {
          pillSize = fitSize(g, cue.text, MAXW - 190, 800, -0.03, 40, 104);
          // too long for one readable line -> a taller pill with wrapped lines (never below 64 px)
          if (pillSize < 72) {
            for (const s0 of [96, 88, 80, 72, 64]) { pillSize = s0; pillLines = M.wrap(g, cue.text, MAXW - 220, { size: s0, family: F, weight: 800, tracking: -0.03 }); if (pillLines.length <= 3) break; }
            pillW = Math.min(MAXW, Math.max(...pillLines.map((l) => MS(g, l, pillSize, { weight: 800, tr: -0.03 }))) + 220);
            pillH = pillLines.length * pillSize * 1.04 + 130;
          }
        }
        seg(gr, cue.t0, { kind: 'pill', w: pillW, h: pillH, r: Math.min(105, pillH / 2), fill: ci === 0 ? P.white : P.ink, z: pillH > 210 ? 1.0 : 1.75, size: pillSize, lines: pillLines, hit: [pillW / 2 - 90, pillH > 210 ? pillH / 2 - 60 : 0] });
        // card
        const tCard = ci === 0 ? cue.t0 + Math.min(1.2, (tEnd - cue.t0) * 0.3) : (beatIn(cue.t0 + 1.2, cue.t0 + 2.2, M.A.downbeats) ?? cue.t0 + 1.6);
        let size = 110, lines = [cue.text];
        const fitsL = (ls, sz, n) => ls.length <= n && ls.every((l) => MS(g, l, sz, { weight: 800, tr: -0.04 }) <= 1420);
        for (const s0 of [210, 190, 170, 150, 130, 110, 100, 92, 84, 76]) { size = s0; lines = M.wrap(g, cue.text, 1420, { size, family: F, weight: 800, tracking: -0.04 }); if (fitsL(lines, size, s0 >= 110 ? 2 : 4)) break; }
        const subLines = cue.sub ? wrapW(g, cue.sub, 1300, 38, 600).slice(0, 2) : [];
        const ch = 120 + lines.length * size * 0.98 + (subLines.length ? 110 + (subLines.length - 1) * 48 : 40) + 40;
        seg(gr, tCard, { kind: 'card', w: 1600, h: Math.min(MAXH, ch), r: 52, fill: P.white, z: 1.12, size, lines, subLines, hit: [800 - 92, Math.min(MAXH, ch) / 2 - 92] });
        const tBtn = beatIn(tCard + 1.4, tEnd - 1.2, M.A.downbeats);
        if (tBtn && ci > 0 && UI.button) {
          const bw = MS(g, UI.button, 104, { weight: 700 }) + 340;
          seg(gr, tBtn, { kind: 'button', w: bw, h: 230, r: 115, fill: P.blue, z: 1.6, hit: [bw / 2 - 135, 0] });
        }
      } else if (cue.type === 'fact') {
        const gr = group(cue, cue.t0, null); gr.wx = wx; gr.wy = wy;
        const big = String(cue.big || cue.label || ''); gr.big = big;
        const mo = MONTHS.findIndex((m) => big.toUpperCase().startsWith(m) && /^[A-Z]{3,9}\.?\s+\d/i.test(big));
        const t1 = beatIn(cue.t0 + 0.7, cue.t0 + 1.4) ?? cue.t0 + 0.9;
        if (mo >= 0 && /\d/.test(big)) {
          const day = parseInt((big.match(/\d{1,2}/) || ['1'])[0], 10), yr = parseInt(((cue.label || '') + ' ' + big + ' ' + (cue.note || '') + ' ' + (CTA && CTA.date || '')).match(/\b(20\d\d)\b/)?.[1] || '2026', 10);
          const s = seg(gr, cue.t0, { kind: 'calendar', w: MAXW, h: 820, r: 52, fill: P.white, z: 1.0, mo, day, yr });
          s.day = M.clamp(day || 1, 1, calLayout(s).n); const cal = calLayout(s); s.cal = cal;
          const tc = beatIn(cue.t0 + 0.9, cue.t0 + 1.8, M.A.downbeats) ?? beatIn(cue.t0 + 0.9, cue.t0 + 1.8) ?? cue.t0 + 1.2;
          s.tRing = tc; press(tc, s, cal.dx, cal.dy);
          s.hit = [cal.dx, cal.dy];
        } else if (gr === groups[groups.findIndex((x) => x.cue.type === 'fact')]) {
          // first fact → toggle
          const pl = paraFit(g, cue.label, 1424, 46, 700), pn = cue.note ? paraFit(g, cue.note, 1424, 34, 600) : null;
          const th = 680 + (pl.lines.length - 1) * pl.lh + (pn ? (pn.lines.length - 1) * pn.lh : 0);
          const s = seg(gr, cue.t0, { kind: 'toggle', w: 1600, h: Math.min(MAXH, th), r: 52, fill: P.white, z: 1.1, pl, pn });
          s.sw = [1600 / 2 - 64 - 70, s.h / 2 - 64 - 46]; s.tOn = t1; press(t1, s, s.sw[0], s.sw[1]); s.hit = s.sw;
        } else if (/FULL|%/i.test(big)) {
          const s = seg(gr, cue.t0, { kind: 'slider', w: 1600, h: 640, r: 52, fill: P.white, z: 1.1, pl: paraFit(g, cue.label, 1424, 46, 700) });
          const a = t1, b = Math.min(beatIn(a + 1.0, a + 1.8) ?? a + 1.3, tEnd - 0.7);
          s.drag = [a, b]; s.trk = [-1600 / 2 + 72, 1600 / 2 - 72, 640 / 2 - 92];
          press(a, s, s.trk[0], s.trk[2], 'drag', b); s.hit = [s.trk[1], s.trk[2]];
        } else if (/×|\bX\b|WEEK/i.test(big)) {
          const pl = paraFit(g, cue.label, 1424, 44, 700);
          const s = seg(gr, cue.t0, { kind: 'week', w: 1600, h: 640 + (pl.lines.length - 1) * pl.lh, r: 52, fill: P.white, z: 1.1, pl });
          const n = M.clamp(parseInt(big, 10) || 2, 1, 7);
          const bs = beats().filter((b) => b > cue.t0 + 0.5 && b < tEnd - 0.6);
          s.picks = []; const cells = [1, 3, 5, 0, 2, 4, 6];
          for (let k = 0; k < n && k < bs.length; k++) { const i = cells[k], t = bs[k * 2] ?? bs[k]; s.picks.push({ i, t }); }
          s.cell = (i) => [-1600 / 2 + 72 + i * 212 + 92, s.h / 2 - 72 - 60];
          s.picks.forEach((p) => { const [x, y] = s.cell(p.i); press(p.t, s, x, y); });
          const lp = s.picks[s.picks.length - 1]; s.hit = lp ? s.cell(lp.i) : [0, 0];
        } else if (/^THE\b/i.test(big) && cue.label) {
          const sA = seg(gr, cue.t0, { kind: 'select', w: 1600, h: 470, r: 52, fill: P.white, z: 1.12, open: false });
          sA.chev = [1600 / 2 - 72 - 60, 470 / 2 - 72 - 110]; sA.hit = sA.chev;
          const sB = seg(gr, t1, { kind: 'select', w: 1600, h: 690, r: 52, fill: P.white, z: 1.05, open: true });
          sB.chev = [1600 / 2 - 72 - 60, -690 / 2 + 72 + 56 + 110]; sB.hit = [0, 690 / 2 - 72 - 64];
        } else {
          // label words land one per beat; wrapped to rows when long
          const ll = M.layoutWords(g, String(cue.label || '').split(/\s+/).filter(Boolean).map((w) => ({ w })), { size: 50, family: F, weight: 700, tracking: -0.01, maxW: 1424, lineH: 1.24 });
          const s = seg(gr, cue.t0, { kind: 'dark', w: 1600, h: 600 + Math.max(0, (ll.rows || 1) - 1) * 62, r: 52, fill: P.ink, z: 1.1, ll });
          s.hit = [1600 / 2 - 100, 600 / 2 - 100];
        }
      } else if (cue.type === 'facts') {
        const gr = group(cue, cue.t0, null); gr.wx = wx; gr.wy = wy;
        if (!cue.items || !cue.items.length) return;
        // late items enter a little earlier so every card is settled and legible well before the cue ends
        const nI = cue.items.length;
        const items = cue.items.map((it, k) => ({ ...it, t: Math.max(cue.t0 + k * 0.12, Math.min(typeof it.t === 'number' ? it.t : cue.t0 + k * (tEnd - cue.t0) * 0.7 / nI, tEnd - 0.9 - (nI - 1 - k) * 0.2)) }));
        const n = items.length, cols = n <= 2 ? n : n > 6 ? 3 : 2, rows = Math.ceil(n / cols), gap = 24;
        const lift = capOver(cue.t0, tEnd) ? CAPLIFT - 30 : 0; // keep the grid clear of a lower-third caption
        const cw = (MAXW - (cols - 1) * gap) / cols, chh = Math.min(380, (MAXH - lift - (rows - 1) * gap) / rows);
        const GW = MAXW, GH = rows * chh + (rows - 1) * gap;
        const slot = (k) => [-GW / 2 + cw / 2 + (k % cols) * (cw + gap), -GH / 2 + chh / 2 + Math.floor(k / cols) * (chh + gap)];
        gr.slot = slot; gr.cw = cw; gr.ch = chh; gr.items = items; gr.tEnd = tEnd;
        items.forEach((it, k) => {
          const [sx, sy] = slot(0);
          const s = seg(gr, k === 0 ? cue.t0 : it.t, { kind: 'facts', w: cw, h: chh, r: 40, fill: k === 0 ? P.blue : P.white, z: 1.0,
            wx: wx + sx, wy: wy + sy, camx: wx, camy: wy + lift / 2, click: k === 0 });
          if (k > 0) { const [px, py] = slot(k - 1); press(it.t - 0.03, s, px - sx + cw / 2 - 80, py - sy + chh / 2 - 70); }
          const [lx, ly] = slot(n - 1); s.hit = [lx - sx + cw / 2 - 80, ly - sy + chh / 2 - 70];
        });
        for (let k = 1; k < n; k++) sats.push({ gr, k, t: items[k].t, tNext: items[k + 1] ? items[k + 1].t : Infinity });
      } else if (cue.type === 'lyric') {
        const LN = (cue.lines || []).filter((l) => l.words && l.words.length);
        if (!LN.length) return;
        const capH = capOver(cue.t0, tEnd) ? CAPLIFT : 0;
        const sec = cue.section || 'verse';
        const isToast = cue.hero && LN.length === 1 && LN[0].words.length <= 4 && next && next.type === 'cta';
        if (isToast) {
          const gr = group(cue, cue.t0, null); gr.wx = wx; gr.wy = wy;
          const line = LN[0];
          const size = Math.min(150, fitSize(g, line.text, MAXW - 420, 800, -0.04, 72, 150));
          const tw = MS(g, line.text, size, { weight: 800, tr: -0.04 });
          const w = Math.min(MAXW, Math.max(tw + 420, UI.toast ? MS(g, UI.toast.toUpperCase(), 30, { weight: 700, tr: 0.12 }) + 420 : 0));
          seg(gr, cue.t0, { kind: 'toast', w, h: 400, r: 64, fill: P.white, z: 1.25, line, size, hit: [w / 2 - 110, 0] });
        } else if (cue.hero || sec === 'chorus' || sec === 'outro') {
          const gr = group(cue, cue.t0, null); gr.wx = wx; gr.wy = wy; gr.n = LN.length;
          LN.forEach((line, li) => {
            const lay = heroLayout(g, line, sec === 'outro' && li % 2 === 1 ? 1.12 : 1, MAXH - capH);
            const t = li === 0 ? cue.t0 : lineSwitch(LN[li - 1], line);
            const fill = line.words.some((w) => M.key(w.w)) ? P.blue : P.ink; // the video's own title terms
            // the card grows row by row as the words are sung
            const dims = (n) => { const rw = Math.max(...lay.lay.filter((w) => w.row < n).map((w) => w.x + w.width)); return [Math.min(MAXW, Math.max(rw + 176, 760)), Math.min(MAXH - capH, n * lay.size * 0.98 + 210)]; };
            const [w1, h1] = dims(1);
            const s = seg(gr, t, { kind: 'hero', w: w1, h: h1, r: 56, fill, z: 0.94, line, lay, li, hit: [w1 / 2 - 96, h1 / 2 - 64] });
            for (let r = 1; r < lay.lay.rows; r++) {
              const fw = lay.lay.find((w) => w.row === r), [wr, hr] = dims(r + 1);
              seg(gr, Math.max(t + 0.2, fw.s - 0.16), { kind: 'hero', base: s, click: false, w: wr, h: hr, r: 56, fill, z: 0.94, line, lay, li, hit: [wr / 2 - 96, hr / 2 - 64] });
            }
          });
        } else if (sec === 'call') {
          const gr = group(cue, cue.t0, null); gr.wx = wx; gr.wy = wy;
          const line = LN[0];
          let size = Math.max(110, Math.min(130, fitSize(g, line.text, MAXW - 300, 800, -0.04, 110, 130)));
          let lay = M.layoutWords(g, line.words, { size, family: F, weight: 800, tracking: -0.04, maxW: MAXW - 300, lineH: 1.0 });
          // a long call wraps (2-3 rows) instead of running out of the pill
          for (const s0 of [110, 100, 92, 84, 76]) { if (lay.rows <= 2) break; size = s0; lay = M.layoutWords(g, line.words, { size, family: F, weight: 800, tracking: -0.04, maxW: MAXW - 300, lineH: 1.0 }); }
          const tw = Math.max(...lay.map((w) => w.x + w.width));
          const w = Math.min(MAXW, tw + 300), h = lay.rows > 1 ? lay.rows * size + 130 : 240;
          seg(gr, cue.t0, { kind: 'call', w, h, r: Math.min(120, h / 2), fill: P.blue, z: h > 240 ? 1.0 : 1.2, line, size, lay, tw, hit: [w / 2 - 120, 0] });
        } else {
          // text-field states: verse = white field, pre = black field, bridge = call/response
          const gr = group(cue, cue.t0, null, { sec, history: LN.length > 8 }); gr.wx = wx; gr.wy = wy; gr.n = LN.length;
          const all = LN.flatMap((l) => l.words); gr.prog = all.map((w, k) => [w.s - 0.05, (k + 1) / all.length]); gr.prog.unshift([cue.t0, 0]);
          LN.forEach((line, li) => {
            const lay = fieldLayout(g, line, gr.history && li > 0, sec, MAXH - 120 - capH);
            const t = li === 0 ? cue.t0 : lineSwitch(LN[li - 1], line);
            const they = sec === 'bridge' && isCall(line, LN); // call/response: a line whose opening repeats is the call
            const fill = sec === 'pre' ? P.ink : sec === 'bridge' ? (they ? P.white : P.ink) : P.white;
            const fh = (n) => Math.min(MAXH - 120 - capH, lay.top + n * lay.size * 1.04 + 64);
            const s = seg(gr, t, { kind: 'field', w: MAXW, h: fh(1), r: 40, fill, z: 1.0, line, lay, li, prev: li > 0 ? LN[li - 1] : null, they });
            s.hit = [MAXW / 2 - 64 - 42, -fh(1) / 2 + 52 + 42];
            for (let r = 1; r < lay.lay.rows; r++) {
              const fw = lay.lay.find((w) => w.row === r);
              seg(gr, Math.max(t + 0.2, fw.s - 0.16), { kind: 'field', base: s, click: false, w: MAXW, h: fh(r + 1), r: 40, fill, z: 1.0, line, lay, li, hit: [MAXW / 2 - 64 - 42, -fh(r + 1) / 2 + 52 + 42] });
            }
          });
        }
      } else if (cue.type === 'cta') {
        const gr = group(cue, cue.t0, null); gr.wx = wx; gr.wy = wy;
        const lay = ctaLayout(g, cue);
        const s = seg(gr, cue.t0, { kind: 'cta', w: MAXW, h: lay.h, r: 56, fill: P.white, z: 1.0, lay });
        const tc = Math.min(beatIn(cue.t0 + 2.4, cue.t0 + 4.2, M.A.downbeats) ?? cue.t0 + 3, cue.t0 + Math.max(0.8, (tEnd - cue.t0) * 0.55));
        s.tClick = tc;
        if (lay.hasBtn) { press(tc, s, s.lay.btn[0] + s.lay.btn[2] / 2, s.lay.btn[1] + s.lay.btn[3] / 2); s.hit = [s.lay.btn[0] + s.lay.btn[2] - 60, s.lay.btn[1] + s.lay.btn[3] / 2]; }
        else s.hit = [MAXW / 2 - 150, lay.h / 2 - 70];
        const ds = M.A.downbeats.filter((d) => d > tc + 0.3);
        s.chipT = s.lay.chips.map((_, k) => ds[k] ?? tc + 1 + k);
      }
    });
    segs.sort((a, b) => a.t - b.t);
    // frame 0 is a finished composition: if the first cue starts late, its first state is already built at t = 0
    if (segs.length && segs[0].t > 0) { const f = segs[0]; f.t = -0.8; f.group.t0 = -0.8; f.preroll = true; }
    // group spans + clicks between states
    groups.sort((a, b) => a.t0 - b.t0);
    groups.forEach((gr, k) => { gr.t1 = groups[k + 1] ? groups[k + 1].t0 : TL.duration + 1; });
    segs.forEach((s, k) => {
      s.tNext = segs[k + 1] ? segs[k + 1].t : TL.duration + 1;
      if (!s.base) { const nx = segs.slice(k + 1).find((o) => o.base !== s); s.tEnd = nx ? nx.t : TL.duration + 1; }
      const pv = segs[k - 1];
      if (pv && s.click && s.kind !== 'facts' || (pv && s.kind === 'facts' && s.click)) press(s.t - 0.03, pv, pv.hit[0], pv.hit[1]);
    });
    presses.sort((a, b) => a.t - b.t);
    // tracks (world units; log zoom)
    const K = (f) => segs.map((s) => [s.t, f(s)]);
    const tr = {
      wx: K((s) => s.wx), wy: K((s) => s.wy), w: K((s) => s.w), h: K((s) => s.h), r: K((s) => s.r),
      lz: K((s) => Math.log(s.z)), camx: K((s) => s.camx ?? s.wx), camy: K((s) => s.camy ?? s.wy),
      fr: K((s) => rgb(s.fill)[0]), fg: K((s) => rgb(s.fill)[1]), fb: K((s) => rgb(s.fill)[2]),
    };
    // cursor keys (world): approach 0.36 s before each press, drift away after
    const ck = [];
    const pw = (p) => [p.seg.wx + p.dx / p.seg.z, p.seg.wy + p.dy / p.seg.z];
    const s0 = segs[0]; ck.push([0, s0.wx + (s0.w / 2 - 40) / s0.z, s0.wy + 150 / s0.z]);
    presses.forEach((p, k) => {
      const [x, y] = pw(p), nx = presses[k + 1];
      if (p.kind === 'drag') {
        ck.push([p.t - 0.38, x, y]);
        const [x2] = [p.seg.wx + p.seg.trk[1] / p.seg.z];
        ck.push([p.t + 0.06, x2, y]);
        if (!nx || nx.t - p.t1 > 0.9) ck.push([p.t1 + 0.25, x2 + 70 / p.seg.z, y + 90 / p.seg.z]);
      } else {
        ck.push([p.t - 0.36, x, y]);
        if (!nx) { const sg = segs[segs.length - 1]; ck.push([p.t + 0.3, sg.wx + (sg.w / 2 - 150) / sg.z, sg.wy + (sg.h / 2 - 70) / sg.z]); }
        else if (nx.t - p.t > 0.95) {
          // hover near the next affordance it will press (affordances sit at edges, away from the type)
          const [nx2, ny2] = pw(nx);
          const far = nx.t - p.t > 2.2;
          ck.push([p.t + 0.28, far ? nx2 + 56 / nx.seg.z : x + 64 / p.seg.z, far ? ny2 + 76 / nx.seg.z : y + 84 / p.seg.z]);
        }
      }
    });
    ck.sort((a, b) => a[0] - b[0]);
    tr.cx = ck.map((k) => [k[0], k[1]]); tr.cy = ck.map((k) => [k[0], k[2]]);
    S = { segs, groups, presses, sats, tr };
  }

  const knobU = (s, t) => { const [d0, d1] = s.drag; return M.clamp(M.track(t, [[0, 0], [d0 + 0.02, 0.33], [d0 + 0.4, 0.7], [d1 - 0.3, 1]], 0.9, 2.6), 0, 1.004); };
  function lineSwitch(prev, line) {
    const lw = prev.words[prev.words.length - 1];
    // switch late in the gap (the field / card never sits empty for long): on the beat nearest 0.1 s before the first word
    const first = line.words[0].s, aim = first - 0.1;
    const lo = Math.max(lw ? lw.s + 0.18 : prev.t0, first - 0.24), hi = first - 0.04;
    if (hi <= lo) return Math.max(lo - 0.06, (lw ? lw.s + 0.08 : line.t0 - 0.1));
    let b = null; for (const x of beats()) { if (x > hi) break; if (x >= lo && (b === null || Math.abs(x - aim) < Math.abs(b - aim))) b = x; }
    return b ?? Math.max(lo, aim);
  }

  // call/response: the line's first two words open another line of the same cue too ("They said ..." / "They said ...")
  function isCall(line, lines) {
    const head = (l) => l.words.slice(0, 2).map((w) => String(w.w).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')).join(' ');
    const h = head(line); return line.words.length > 2 && lines.some((l) => l !== line && l.words.length > 2 && head(l) === h);
  }
  function heroLayout(g, line, mul = 1, maxH = MAXH) {
    let lay, size;
    const sizes = [240, 224, 208, 192, 180, 164, 150, 136, 124, 112];
    for (let i = 0; i < sizes.length; i++) {
      size = Math.round(sizes[i] * mul);
      lay = M.layoutWords(g, line.words, { size, family: F, weight: 800, tracking: -0.04, maxW: MAXW - 176, lineH: 0.98 });
      const wide = Math.max(...lay.map((w) => w.width)) > MAXW - 176;
      const fitsH = lay.rows * size * 0.98 + 210 <= maxH;
      if (!wide && (i < 5 ? lay.rows <= 3 && (maxH >= MAXH || fitsH) : fitsH)) break;
    }
    const rw = Math.max(...lay.map((w) => w.x + w.width));
    const w = Math.min(MAXW, Math.max(rw + 176, 760)), h = Math.min(maxH, lay.rows * size * 0.98 + 210);
    return { lay, size, w, h, rw };
  }
  function fieldLayout(g, line, hist, sec, maxH = MAXH - 120) {
    let lay, size;
    const top = hist ? 168 : 140;
    const sizes = sec === 'pre' ? [176, 160, 144, 128, 116] : [168, 152, 138, 124, 114];
    const more = [104, 96, 88, 80];   // long lines: smaller, until all rows fit the field
    const L = (s0) => M.layoutWords(g, line.words, { size: s0, family: F, weight: 700, tracking: -0.035, maxW: MAXW - 160, lineH: 1.04 });
    const fits = (l, s0) => top + l.rows * s0 * 1.04 + 64 <= maxH;
    for (const s0 of sizes) { size = s0; lay = L(s0); if (lay.rows <= 2) break; }
    if (lay.rows > 2) {
      let ok = false;
      for (const s0 of [...sizes, ...more]) { const l = L(s0); if (l.rows <= 3 && fits(l, s0)) { size = s0; lay = l; ok = true; break; } }
      if (!ok) for (const s0 of more) { size = s0; lay = L(s0); if (fits(lay, s0)) break; }
    }
    return { lay, size, top, h: Math.min(maxH, top + lay.rows * size * 1.04 + 64) };
  }
  function calLayout(s) {
    // Zeller-free weekday: days since a known Monday (2024-01-01) — integer arithmetic only
    const dim = (y, m) => [31, (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m];
    let days = 0; for (let y = 2024; y < s.yr; y++) days += (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 366 : 365;
    for (let m = 0; m < s.mo; m++) days += dim(s.yr, m);
    const first = ((days % 7) + 7) % 7; // 0 = Monday
    const n = dim(s.yr, s.mo), cell = 92, cw = 104, x0 = 60, y0 = -s.h / 2 + 200;
    const pos = (d) => { const k = first + d - 1; return [x0 + (k % 7) * cw + cw / 2, y0 + Math.floor(k / 7) * cell + cell / 2]; };
    const [dx, dy] = pos(s.day);
    return { first, n, cell, cw, x0, y0, pos, dx, dy };
  }
  function ctaLayout(g, cue) {
    // no CTA text → the video's own title (else its last fact); long lines wrap instead of shrinking past 80 px
    const lastFact = TL.cues.filter((c) => c.type === 'fact' && c.big).pop();
    const text = String(cue.text || MAINTITLE || (lastFact && lastFact.big) || '');
    let lines = text.split('|').map((l) => l.trim()).filter(Boolean);
    let size = Math.min(156, ...lines.map((l) => fitSize(g, l, MAXW - 180, 800, -0.04, 80, 156)));
    if (lines.some((l) => MS(g, l, size, { weight: 800, tr: -0.04 }) > MAXW - 180)) {
      size = 96; lines = lines.flatMap((l) => M.wrap(g, l, MAXW - 180, { size, family: F, weight: 800, tracking: -0.04 })).slice(0, 5);
    }
    const hasBtn = !!cue.date, chips = (cue.sub || '').split(/\s+·\s+/).filter(Boolean);
    const bw = hasBtn ? Math.min(MAXW - 176, MS(g, cue.date, 58, { weight: 700, tr: -0.01 }) + 200) : 0;
    // content height first (top-anchored); the card is only as tall as what it holds
    const rel = { by: 70 + lines.length * size * 0.96 + 30 };
    let y = rel.by + (hasBtn ? 140 + 70 : 60), x = 0; const cxr = [];
    const x0r = 88, maxX = MAXW - 88;
    for (const c of chips) { const w = Math.min(maxX - x0r, MS(g, c, 36, { weight: 600, tr: -0.01 }) + 64); if (x0r + x + w > maxX && x > 0) { x = 0; y += 88; } cxr.push([x, y, w, c]); x += w + 18; }
    const bottom = chips.length ? y + 36 : hasBtn ? rel.by + 140 : rel.by - 30;
    const hc = 84 + bottom + 96, h = hc > MAXH * 0.8 ? MAXH : Math.max(420, hc);
    const x0 = -MAXW / 2 + 88, y0 = -h / 2 + 84;
    return { lines, size, x0, y0, h, hasBtn, btn: [x0, y0 + rel.by, bw, 140], chips: cxr.map(([cx, cy, w, c]) => [x0 + cx, y0 + cy, w, c]) };
  }

  // ------------------------------------------------------------------ live state at t
  let cache = { t: NaN };
  function live(t) {
    if (cache.t === t) return cache;
    const tr = S.tr, mt = (k) => M.track(t, tr[k], ...MORPH);
    const z = Math.exp(M.track(t, tr.lz, ...CAM));
    const st = {
      t, wx: mt('wx'), wy: mt('wy'), w: Math.max(40, mt('w')), h: Math.max(40, mt('h')), r: Math.max(0, mt('r')),
      fill: [mt('fr'), mt('fg'), mt('fb')], z, camx: M.track(t, tr.camx, ...CAM), camy: M.track(t, tr.camy, ...CAM),
      cx: M.track(t, tr.cx, ...CUR), cy: M.track(t, tr.cy, ...CUR),
    };
    // container lives in screen px; the camera may only shrink it while it catches up (never overflow)
    const zf = Math.exp(M.track(t, tr.lz, ...MORPH));
    st.k = Math.min(1, z / zf);
    st.w *= st.k; st.h *= st.k; st.r = Math.min(st.r * st.k, st.w / 2, st.h / 2);
    let sx = (st.wx - st.camx) * z + W / 2, sy = (st.wy - st.camy) * z + H / 2;
    const mx = 40;
    if (st.w < W - 2 * mx) sx = M.clamp(sx, mx + st.w / 2, W - mx - st.w / 2); else sx = W / 2;
    if (st.h < H - 2 * mx) sy = M.clamp(sy, mx + st.h / 2, H - mx - st.h / 2); else sy = H / 2;
    // lift clear of a lower-third caption while one is on screen
    const lift = CAPS.length ? CAPLIFT * capAt(t) : 0;
    if (lift > 0) sy = Math.max(Math.min(sy, H - mx - lift - st.h / 2), Math.min(H / 2, mx + st.h / 2));
    st.sx = sx; st.sy = sy;
    // press: gaussian dip at each click; held during drags
    let pr = 0, prs = 0;
    for (const p of S.presses) {
      if (p.t > t + 0.3) break;
      const v = p.kind === 'drag' ? M.smooth(M.map(t, p.t - 0.06, p.t)) * (1 - M.smooth(M.map(t, p.t1, p.t1 + 0.1))) : Math.exp(-(((t - p.t) / 0.055) ** 2));
      if (v > pr) pr = v;
      if (p.kind !== 'drag' && v > prs) prs = v;
    }
    st.press = pr; st.shapePress = prs;
    // while dragging, the cursor holds the knob (direct manipulation)
    for (const p of S.presses) {
      if (p.kind !== 'drag' || t < p.t - 0.05 || t > p.t1 + 0.3) continue;
      const sg = p.seg, wgt = M.smooth(M.map(t, p.t - 0.05, p.t)) * (1 - M.smooth(M.map(t, p.t1, p.t1 + 0.3)));
      const kx = sg.wx + (sg.trk[0] + (sg.trk[1] - sg.trk[0]) * knobU(sg, t)) / sg.z;
      st.cx = M.lerp(st.cx, kx, wgt); st.cy = M.lerp(st.cy, sg.wy + sg.trk[2] / sg.z, wgt);
    }
    let k = -1; for (let i = 0; i < S.segs.length; i++) if (S.segs[i].t <= t) k = i; st.seg = S.segs[Math.max(0, k)];
    cache = st; return st;
  }
  function camera(g, L) { g.translate(W / 2, H / 2); g.scale(L.z, L.z); g.translate(-L.camx, -L.camy); }
  const toScreen = (L, x, y) => [(x - L.camx) * L.z + W / 2, (y - L.camy) * L.z + H / 2];
  const swapIn = (t, a) => a <= 0 ? 1 : M.e(t, a + 0.09, a + 0.32, M.ease.outCubic);
  const swapOut = (t, b) => 1 - M.ease.inCubic(M.map(t, b - 0.12, b - 0.01));
  const tcol = (fill) => lum(fill) < 0.5 ? P.white : P.ink;
  const mcol = (fill) => lum(fill) < 0.5 ? P.muteD : P.mute;
  // muted text on a card that may be (or be turning into) the blue accent: light tint on blue, grey elsewhere
  const accentV = (fill) => M.clamp((fill[2] - Math.max(fill[0], fill[1] * 0.9)) / 150);
  const mcolA = (fill) => { const v = accentV(fill), m = rgb(mcol(fill)), l = [220, 229, 255]; return css(m.map((x, i) => x + (l[i] - x) * v)); };

  // ------------------------------------------------------------------ drawing primitives
  function check(g, x, y, s, color, p = 1) { // check mark, drawn on with p
    g.save(); g.strokeStyle = color; g.lineWidth = s * 0.16; g.lineCap = 'round'; g.lineJoin = 'round';
    const pts = [[-0.32, 0.02], [-0.08, 0.26], [0.36, -0.24]];
    const l1 = Math.hypot(0.24, 0.24), l2 = Math.hypot(0.44, 0.5), L = (l1 + l2) * p;
    g.beginPath(); g.moveTo(x + pts[0][0] * s, y + pts[0][1] * s);
    if (L <= l1) g.lineTo(x + (pts[0][0] + 0.24 * L / l1) * s, y + (pts[0][1] + 0.24 * L / l1) * s);
    else { g.lineTo(x + pts[1][0] * s, y + pts[1][1] * s); const u = (L - l1) / l2; g.lineTo(x + (pts[1][0] + 0.44 * u) * s, y + (pts[1][1] - 0.5 * u) * s); }
    g.stroke(); g.restore();
  }
  function arrow(g, x, y, s, color) {
    g.save(); g.strokeStyle = color; g.lineWidth = s * 0.13; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - s * 0.3, y); g.lineTo(x + s * 0.3, y); g.moveTo(x + s * 0.06, y - s * 0.24); g.lineTo(x + s * 0.3, y); g.lineTo(x + s * 0.06, y + s * 0.24); g.stroke(); g.restore();
  }
  function chevron(g, x, y, s, color, rot) {
    g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = color; g.lineWidth = s * 0.14; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-s * 0.28, -s * 0.12); g.lineTo(0, s * 0.16); g.lineTo(s * 0.28, -s * 0.12); g.stroke(); g.restore();
  }
  function roundBtn(g, x, y, r, fill, icon) { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, M.TAU); g.fill(); arrow(g, x, y, r * 0.95, icon); }
  function label(g, s, x, y, color, size = 26) { T(g, s.toUpperCase(), x, y, size, { weight: 700, tr: 0.12, color }); }
  // typed words: each word appears on its own sung timestamp, characters typed quickly within the word
  function typed(g, lay, x0, y0, t, o) {
    let last = null;
    for (const w of lay) {
      // o.pre: before the first cue the first word already stands typed in full contrast (a readable frame 0)
      const pre = o.pre && w === lay[0], start = w.s - 0.06; if (t < start && !pre) break;
      const n = w.w.length, dt = M.clamp((w.e - w.s) / Math.max(1, n) * 0.5, 0.012, 0.032);
      const k = pre ? n : Math.min(n, 1 + Math.floor((t - start) / dt)), str = w.w.slice(0, k);
      T(g, str, x0 + w.x, y0 + w.y, o.size, { weight: o.weight, tr: -0.035, color: o.color });
      last = { x: x0 + w.x + MS(g, str, o.size, { weight: o.weight, tr: -0.035 }), y: y0 + w.y, tEnd: start + dt * n };
    }
    return last;
  }
  function caret(g, at, size, t, color) {
    if (!at) return;
    const bi = M.beatIndex(t), b = beats()[bi] ?? 0, nb = beats()[bi + 1] ?? b + 0.41;
    const on = t < at.tEnd + 0.25 || (t - b) / (nb - b) < 0.55;
    if (!on) return;
    g.fillStyle = color; g.fillRect(at.x + size * 0.06, at.y - size * 0.76, Math.max(5, size * 0.045), size * 0.9);
  }

  // per-kind content (origin = container centre, units = target screen px)
  const DRAW = {
    pill(g, s, t, fill) {
      const n = s.lines.length, lh = s.size * 1.04;
      s.lines.forEach((l, i) => T(g, l, 0, s.size * 0.35 + (i - (n - 1) / 2) * lh, s.size, { weight: 800, tr: -0.03, color: tcol(fill), align: 'center' }));
    },
    card(g, s, t, fill) {
      const x0 = -s.w / 2 + 92, y0 = -s.h / 2 + 92;
      if (s.cue.kicker) label(g, s.cue.kicker, x0, y0 + 20, P.mute, 28);
      let y = y0 + 54 + s.size * 0.86;
      s.lines.forEach((l, i) => { M.letters(g, l, x0 - 4, y, t - s.t - 0.12 - i * 0.08, { size: s.size, family: F, weight: 800, tracking: -0.04, color: P.ink, stagger: 0.016, spring: 'ui', rise: 0.5 }); y += s.size * 0.98; });
      if (s.subLines.length) { g.save(); g.globalAlpha *= M.e(t, s.t + 0.5, s.t + 0.9); const n = s.subLines.length; s.subLines.forEach((l, i) => T(g, l, x0, s.h / 2 - 82 - (n - 1 - i) * 48, 38, { weight: 600, tr: -0.01, color: P.mute })); g.restore(); }
      roundBtn(g, s.w / 2 - 92, s.h / 2 - 92, 44, P.ink, P.white);
    },
    button(g, s, t) {
      const tw = MS(g, UI.button, 104, { weight: 700 });
      const x = -(tw + 150) / 2;
      T(g, UI.button, x, 36, 104, { weight: 700, color: P.white });
      roundBtn(g, s.w / 2 - 135, 0, 72, P.white, P.blue);
    },
    toggle(g, s, t) {
      const cue = s.cue, x0 = -s.w / 2 + 88, y0 = -s.h / 2 + 88;
      if (cue.kicker) label(g, cue.kicker, x0, y0 + 20, P.mute, 28);
      const bs = Math.min(230, fitSize(g, s.group.big, 1100, 800, -0.04, 120, 230));
      M.letters(g, s.group.big, x0 - 6, y0 + 60 + bs * 0.8, t - s.t - 0.1, { size: bs, family: F, weight: 800, tracking: -0.04, color: P.ink, stagger: 0.02, spring: 'ui', rise: 0.5 });
      let y = y0 + 60 + bs * 0.8 + 92;
      const a = M.e(t, s.t + 0.3, s.t + 0.7); g.save(); g.globalAlpha *= a;
      s.pl.lines.forEach((l, i) => T(g, l, x0, y + i * s.pl.lh, s.pl.size, { weight: 700, color: P.ink }));
      if (s.pn) { const yn = y + (s.pl.lines.length - 1) * s.pl.lh + 58; s.pn.lines.forEach((l, i) => T(g, l, x0, yn + i * s.pn.lh, s.pn.size, { weight: 600, tr: -0.01, color: P.mute })); }
      g.restore();
      // toggle row
      const rx = x0, ry = s.h / 2 - 64 - 92, rw = s.w - 176, rh = 92;
      g.fillStyle = P.soft; M.rr(g, rx - 24, ry, rw + 48, rh, 46); g.fill();
      const on = M.sp(t - s.tOn, 'snappy');
      const txt = s.group.big.charAt(0) + s.group.big.slice(1).toLowerCase();
      T(g, txt, rx + 10, ry + 60, 38, { weight: 700, tr: -0.01, color: P.ink });
      const tw = MS(g, txt, 38, { weight: 700, tr: -0.01 });
      const cp = M.e(t, s.tOn + 0.08, s.tOn + 0.4, M.ease.outCubic);
      if (cp > 0) { g.fillStyle = P.blue; g.beginPath(); g.arc(rx + tw + 46, ry + rh / 2, 22 * M.sp(t - s.tOn - 0.04, 'snappy'), 0, M.TAU); g.fill(); check(g, rx + tw + 46, ry + rh / 2, 28, P.white, cp); }
      const [sx, sy] = s.sw, tw2 = 140, th = 76;
      const trk = [rgb('#C9C6BF'), rgb(P.blue)].reduce((a2, b2) => a2.map((v, i) => v + (b2[i] - v) * M.clamp(on)));
      g.fillStyle = css(trk); M.rr(g, sx - tw2 / 2, sy - th / 2, tw2, th, th / 2); g.fill();
      // knob: leading edge stiffer than trailing → it stretches
      const lead = M.spring(t - s.tOn, 0.9, 4.2), trail = M.spring(t - s.tOn, 0.9, 2.2);
      const k0 = sx - tw2 / 2 + 6, travel = tw2 - th;
      const l = k0 + travel * Math.min(lead, trail), r = k0 + th - 12 + travel * Math.max(lead, trail);
      g.fillStyle = P.white; M.rr(g, l, sy - th / 2 + 6, r - l, th - 12, (th - 12) / 2); g.fill();
    },
    dark(g, s, t) {
      const cue = s.cue, x0 = -s.w / 2 + 88, y0 = -s.h / 2 + 88;
      if (cue.kicker) label(g, cue.kicker, x0, y0 + 20, P.muteD, 28);
      const bs = Math.min(240, fitSize(g, s.group.big, s.w - 176, 800, -0.04, 120, 240));
      M.letters(g, s.group.big, x0 - 6, y0 + 60 + bs * 0.8, t - s.t - 0.1, { size: bs, family: F, weight: 800, tracking: -0.04, color: P.white, stagger: 0.02, spring: 'ui', rise: 0.5 });
      // label words land one per beat
      const bs2 = beats().filter((b) => b >= s.t + 0.35), nr = s.ll.rows || 1;
      const y = s.h / 2 - 88 - (nr - 1) * 62;
      // one word per beat; if the beats run out before the cue ends, the rest come faster (never left half-built)
      const span = Math.max(0.6, (s.tNext - s.t) - 0.9), step = Math.min(0.4, span / Math.max(1, s.ll.length));
      s.ll.forEach((w, i) => {
        const tb = Math.min(bs2[i] ?? Infinity, s.t + 0.4 + i * step);
        const p = M.sp(t - tb + 0.04, 'snappy');
        if (p > 0.001) { g.save(); g.globalAlpha *= M.clamp(p * 1.4); T(g, w.w, x0 + w.x, y + w.row * 62 + (1 - p) * 18, 50, { weight: 700, tr: -0.01, color: P.white }); g.restore(); }
      });
      // underline sweep in accent on the first downbeat
      const td = beatIn(s.t + 0.2, s.t + 1.6, M.A.downbeats) ?? s.t + 0.6;
      const u = M.e(t, td, td + 0.5, M.ease.outQuint), bw = MS(g, s.group.big, bs, { weight: 800, tr: -0.04 });
      g.fillStyle = P.blue; g.fillRect(x0, y0 + 60 + bs * 0.8 + 28, bw * u, 12);
    },
    select(g, s, t) {
      const cue = s.cue, x0 = -s.w / 2 + 72, y0 = -s.h / 2 + 72;
      if (cue.kicker) label(g, cue.kicker, x0 + 10, y0 + 22, P.mute, 28);
      const bx = x0, by = y0 + 56, bw = s.w - 144, bh = 220;
      g.strokeStyle = s.open ? P.blue : P.line; g.lineWidth = 4; M.rr(g, bx, by, bw, bh, 32); g.stroke();
      const bs = Math.min(170, fitSize(g, s.group.big, bw - 260, 800, -0.04, 110, 170));
      T(g, s.group.big, bx + 56, by + bh / 2 + bs * 0.36, bs, { weight: 800, tr: -0.04, color: P.ink });
      const rot = s.open ? Math.PI * M.spring(t - s.t, 0.85, 2.6) : 0;
      chevron(g, bx + bw - 100, by + bh / 2, 64, P.ink, rot);
      if (s.open) {
        const oy = by + bh + 26, oh = s.h / 2 - 72 - oy;
        const p = M.sp(t - s.t - 0.08, 'ui');
        g.save(); g.globalAlpha *= M.clamp(p * 1.3);
        g.fillStyle = P.soft; M.rr(g, bx, oy + (1 - p) * -20, bw, oh, 32); g.fill();
        g.fillStyle = P.blue; g.beginPath(); g.arc(bx + 70, oy + oh / 2, 30, 0, M.TAU); g.fill(); check(g, bx + 70, oy + oh / 2, 36, P.white, M.e(t, s.t + 0.2, s.t + 0.5));
        const pf = paraFit(g, cue.label, bw - 200, 42, 700), ls = pf.size, lines = pf.lines, lh = ls * 1.24;
        lines.forEach((l, i) => T(g, l, bx + 130, oy + oh / 2 + ls * 0.36 - (lines.length - 1) * lh / 2 + i * lh, ls, { weight: 700, tr: -0.01, color: P.ink }));
        g.restore();
      }
    },
    slider(g, s, t) {
      const cue = s.cue, x0 = -s.w / 2 + 88, y0 = -s.h / 2 + 88;
      if (cue.kicker) label(g, cue.kicker, x0, y0 + 20, P.mute, 28);
      const bs = Math.min(220, fitSize(g, s.group.big, s.w - 176, 800, -0.04, 120, 220));
      M.letters(g, s.group.big, x0 - 6, y0 + 60 + bs * 0.8, t - s.t - 0.1, { size: bs, family: F, weight: 800, tracking: -0.04, color: P.ink, stagger: 0.02, spring: 'ui', rise: 0.5 });
      const a = M.e(t, s.t + 0.3, s.t + 0.7); g.save(); g.globalAlpha *= a;
      s.pl.lines.forEach((l, i) => T(g, l, x0, y0 + 60 + bs * 0.8 + 86 + i * s.pl.lh, s.pl.size, { weight: 700, color: P.ink })); g.restore();
      const [ax, bx, y] = s.trk, [d0, d1] = s.drag;
      const u = knobU(s, t);
      g.fillStyle = '#DEDBD4'; M.rr(g, ax, y - 10, bx - ax, 20, 10); g.fill();
      g.fillStyle = P.blue; M.rr(g, ax, y - 10, (bx - ax) * u, 20, 10); g.fill();
      // ticks at thirds, filled as the knob passes
      for (let k = 1; k < 3; k++) { const tx = ax + (bx - ax) * k / 3; g.fillStyle = u * 3 >= k ? P.white : '#C9C6BF'; g.beginPath(); g.arc(tx, y, 5, 0, M.TAU); g.fill(); }
      const kx = ax + (bx - ax) * u, ks = 1 + 0.1 * live(t).press;
      g.fillStyle = P.white; g.strokeStyle = P.ink; g.lineWidth = 4; g.beginPath(); g.arc(kx, y, 30 * ks, 0, M.TAU); g.fill(); g.stroke();
    },
    week(g, s, t) {
      const cue = s.cue, x0 = -s.w / 2 + 88, y0 = -s.h / 2 + 88;
      if (cue.kicker) label(g, cue.kicker, x0, y0 + 20, P.mute, 28);
      const bs = Math.min(210, fitSize(g, s.group.big, s.w - 176, 800, -0.04, 110, 210));
      M.letters(g, s.group.big, x0 - 6, y0 + 60 + bs * 0.8, t - s.t - 0.1, { size: bs, family: F, weight: 800, tracking: -0.04, color: P.ink, stagger: 0.02, spring: 'ui', rise: 0.5 });
      const a = M.e(t, s.t + 0.3, s.t + 0.7); g.save(); g.globalAlpha *= a;
      s.pl.lines.forEach((l, i) => T(g, l, x0, y0 + 60 + bs * 0.8 + 80 + i * s.pl.lh, s.pl.size, { weight: 700, color: P.ink })); g.restore();
      for (let i = 0; i < 7; i++) {
        const [cx, cy] = s.cell(i), pk = s.picks.find((p) => p.i === i), p = pk ? M.sp(t - pk.t, 'snappy') : 0;
        const fillC = rgb(P.soft).map((v, j) => v + (rgb(P.blue)[j] - v) * M.clamp(p));
        g.fillStyle = css(fillC); M.rr(g, cx - 92, cy - 50, 184, 100, 30); g.fill();
        if (pk && p > 0.02) check(g, cx, cy, 52, P.white, M.e(t, pk.t + 0.05, pk.t + 0.35));
      }
    },
    calendar(g, s, t) {
      const cue = s.cue, c = s.cal, x0 = -s.w / 2 + 88, y0 = -s.h / 2 + 88;
      if (cue.kicker) label(g, cue.kicker, x0, y0 + 20, P.mute, 28);
      const bs = Math.min(220, fitSize(g, s.group.big, 700, 800, -0.04, 110, 220));
      M.letters(g, s.group.big, x0 - 6, y0 + 60 + bs * 0.8, t - s.t - 0.1, { size: bs, family: F, weight: 800, tracking: -0.04, color: P.ink, stagger: 0.02, spring: 'ui', rise: 0.5 });
      const a = M.e(t, s.t + 0.35, s.t + 0.8); g.save(); g.globalAlpha *= a;
      const pf = paraFit(g, cue.label, 640, 44, 700, 4); pf.lines.forEach((l, i) => T(g, l, x0, y0 + 60 + bs * 0.8 + 90 + i * pf.size * 1.27, pf.size, { weight: 700, color: P.ink }));
      g.restore();
      // month grid
      T(g, MONTHL[s.mo] + ' ' + s.yr, c.x0 + 8, c.y0 - 70, 30, { weight: 700, tr: 0.06, color: P.ink });
      ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, i) => T(g, d, c.x0 + i * c.cw + c.cw / 2, c.y0 - 16, 26, { weight: 600, color: P.mute, align: 'center' }));
      g.fillStyle = P.line; g.fillRect(c.x0, c.y0 - 2, c.cw * 7, 2);
      for (let d = 1; d <= c.n; d++) {
        const [x, y] = c.pos(d), pd = M.sp(t - s.t - 0.15 - d * 0.012, 'ui');
        const target = d === s.day, on = target ? M.sp(t - s.tRing, 'snappy') : 0;
        g.save(); g.globalAlpha *= M.clamp(pd * 1.2);
        if (target && on > 0.001) { g.fillStyle = P.blue; g.beginPath(); g.arc(x, y, 40 * on, 0, M.TAU); g.fill(); }
        T(g, String(d), x, y + 12 + (1 - pd) * 10, 34, { weight: target ? 800 : 600, tr: -0.01, color: target && on > 0.5 ? P.white : d < s.day ? '#8B8780' : P.ink, align: 'center' });
        if (target) { const rp = M.e(t, s.tRing + 0.12, s.tRing + 0.62, M.ease.outCubic); g.strokeStyle = P.blue; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 52, -Math.PI / 2, -Math.PI / 2 + M.TAU * rp); g.stroke(); }
        g.restore();
      }
    },
    call(g, s, t, fill) {
      const tw = s.tw, lay = s.lay;
      const at = typed(g, lay, -tw / 2 - 40, s.size * 0.35 - (lay.rows - 1) * s.size / 2, t, { size: s.size, weight: 800, color: P.white });
      caret(g, at, s.size, t, P.white);
      roundBtn(g, s.w / 2 - 120, 0, 62, P.white, P.blue);
    },
    toast(g, s, t) {
      const x0 = -s.w / 2 + 80;
      const p = M.sp(t - s.line.words[0].s + 0.1, 'snappy');
      g.fillStyle = P.blue; g.beginPath(); g.arc(x0 + 100, 0, 100 * M.clamp(p, 0, 1.03), 0, M.TAU); g.fill();
      check(g, x0 + 100, 0, 120, P.white, M.e(t, s.line.words[0].s, s.line.words[0].s + 0.45));
      if (UI.toast) label(g, UI.toast, x0 + 250, -70, P.mute, 30);
      const lay = M.layoutWords(g, s.line.words, { size: s.size, family: F, weight: 800, tracking: -0.04, maxW: 9999 });
      typed(g, lay, x0 + 246, (UI.toast ? 40 : 0) + s.size * 0.3, t, { size: s.size, weight: 800, color: P.ink });
    },
    cta(g, s, t) {
      const cue = s.cue, L = s.lay;
      if (cue.kicker) label(g, cue.kicker, L.x0, L.y0 + 28, P.mute, 28);
      let y = L.y0 + 70 + L.size * 0.84;
      L.lines.forEach((l, i) => { M.letters(g, l, L.x0 - 6, y, t - s.t - 0.25 - i * 0.12, { size: L.size, family: F, weight: 800, tracking: -0.04, color: i === L.lines.length - 1 ? P.ink : P.ink, stagger: 0.018, spring: 'ui', rise: 0.5 }); y += L.size * 0.96; });
      const [bx, by, bw, bh] = L.btn, bp = M.sp(t - s.t - 0.7, 'ui');
      if (L.hasBtn && bp > 0.001) {
        const dip = 1 - 0.04 * Math.exp(-(((t - s.tClick) / 0.055) ** 2));
        g.save(); g.translate(bx + bw / 2, by + bh / 2); g.scale(dip, dip);
        const ww = 300 + (bw - 300) * M.clamp(bp, 0, 1.02);
        g.fillStyle = P.blue; M.rr(g, -bw / 2, -bh / 2, ww, bh, bh / 2); g.fill();
        g.save(); M.rr(g, -bw / 2, -bh / 2, ww, bh, bh / 2); g.clip();
        T(g, cue.date, -bw / 2 + 66, 21, 58, { weight: 700, tr: -0.01, color: P.white });
        const done = M.e(t, s.tClick + 0.05, s.tClick + 0.4);
        if (done > 0) { g.fillStyle = P.white; g.beginPath(); g.arc(bw / 2 - 64, 0, 34 * M.sp(t - s.tClick, 'snappy'), 0, M.TAU); g.fill(); check(g, bw / 2 - 64, 0, 40, P.blue, done); }
        else arrow(g, bw / 2 - 64, 0, 50, P.white);
        g.restore(); g.restore();
      }
      L.chips.forEach(([x, cy, w, c], k) => {
        const tk = s.chipT[k], p = M.sp(t - tk, 'snappy');
        g.save(); g.globalAlpha *= M.clamp(0.0 + p);
        g.fillStyle = P.soft; M.rr(g, x, cy - 36, w, 72, 36); g.fill();
        T(g, c, x + 32, cy + 12, 36, { weight: 600, tr: -0.01, color: P.ink });
        g.restore();
      });
    },
  };

  // facts card content (shared by the container's card 0 and the split-out satellites)
  function factsCard(g, gr, k, w, h, fill, t) {
    const it = gr.items[k], x0 = -w / 2 + 56, col = tcol(fill);
    const mc = mcolA(fill);
    T(g, String(k + 1).padStart(2, '0'), x0, -h / 2 + 70, 26, { family: FM, weight: 500, tr: 0, color: mc });
    if (k === 0 && gr.cue.kicker) label(g, gr.cue.kicker, x0 + 60, -h / 2 + 70, mc, 26);
    const bs = Math.min(150, (h - 196) / 0.74, fitSize(g, String(it.big || ''), w - 112, 800, -0.04, 64, 150));
    M.letters(g, String(it.big || ''), x0 - 4, h / 2 - 110, t - it.t - 0.06, { size: bs, family: F, weight: 800, tracking: -0.04, color: col, stagger: 0.018, spring: 'ui', rise: 0.5 });
    if (it.label) T(g, it.label, x0, h / 2 - 52, Math.min(36, fitSize(g, it.label, w - 112, 600, -0.01, 26, 36)), { weight: 600, tr: -0.01, color: mc });
  }
  function satFill(sat, t) {
    const a = rgb(P.white), b = rgb(P.blue);
    const v = M.spring(t - sat.t, ...MORPH) - M.spring(t - sat.tNext, ...MORPH);
    return a.map((x, i) => x + (b[i] - x) * v);
  }

  // field (text-input) chrome + line
  // before the first cue, the first line waits as placeholder text (a finished frame 0); it hands over as the words are sung
  function ghost(g, s, lay, x0, y0, t, o) {
    if (!s.preroll || s.li !== 0 || !lay.length) return;
    const a = 1 - M.e(t, lay[0].s - 0.36, lay[0].s - 0.06); if (a <= 0.001) return;
    g.save(); g.globalAlpha *= a;
    for (const w of lay) if (w.row === 0 && w !== lay[0] && t < w.s - 0.06) T(g, w.w, x0 + w.x, y0 + w.y, o.size, { weight: o.weight, tr: o.tr, color: o.color });
    g.restore();
  }
  function fieldDraw(g, s, t, fill, liveH, liveW) {
    const gr = s.group, x0 = -liveW / 2 + 80, top = -liveH / 2;
    const col = tcol(fill), mc = mcol(fill);
    const lay = s.lay;
    // previous line, small, as history (verse 2)
    if (gr.history && s.prev) T(g, s.prev.text, x0, top + 66, 34, { weight: 600, tr: -0.01, color: mc });
    const y0 = top + lay.top + lay.size * 0.8;
    const color = gr.sec === 'bridge' && s.they ? P.mute : col;
    ghost(g, s, lay.lay, x0, y0, t, { size: lay.size, weight: 700, tr: -0.035, color: lum(fill) < 0.5 ? P.inkLine : P.line });
    const at = typed(g, lay.lay, x0, y0, t, { size: lay.size, weight: 700, color, pre: s.preroll && s.li === 0 });
    caret(g, at, lay.size, t, P.blue);
  }
  function fieldChrome(g, s, t, fill, liveH, liveW) {
    const gr = s.group, x0 = -liveW / 2 + 80, top = -liveH / 2, mc = mcol(fill);
    if (!gr.history || s.li === 0) T(g, String(s.li + 1).padStart(2, '0') + ' / ' + String(gr.n).padStart(2, '0'), x0, top + 66, 28, { family: FM, weight: 500, tr: 0, color: mc });
    // progress bar along the bottom: grows with every sung word
    const u = M.clamp(M.track(t, gr.prog, 0.9, 3));
    const py = liveH / 2 - 34, pw = liveW - 160;
    g.fillStyle = lum(fill) < 0.5 ? P.inkLine : P.soft; M.rr(g, x0, py, pw, 8, 4); g.fill();
    g.fillStyle = P.blue; M.rr(g, x0, py, Math.max(8, pw * u), 8, 4); g.fill();
    // send button: ink while typing, accent once the line is complete
    const lw = s.line.words[s.line.words.length - 1], done = M.sp(t - lw.s - 0.1, 'snappy');
    const base = lum(fill) < 0.5 ? rgb(P.white) : rgb(P.ink), bc = base.map((v, i) => v + (rgb(P.blue)[i] - v) * M.clamp(done));
    const ic = lum(fill) < 0.5 && done < 0.5 ? P.ink : P.white;
    roundBtn(g, liveW / 2 - 64 - 42, top + 52 + 42, 42, css(bc), ic);
  }
  function heroDrawLive(g, s, t, fill, lw, lh) {
    const L = s.lay, x0 = -lw / 2 + 88, y0 = -lh / 2 + 128 + L.size * 0.78;
    const gr = s.group;
    T(g, String(s.li + 1).padStart(2, '0') + ' / ' + String(gr.n).padStart(2, '0'), x0, -lh / 2 + 76, 26, { family: FM, weight: 500, tr: 0, color: lum(fill) < 0.5 && fill[2] < 200 ? P.muteD : 'rgba(255,255,255,0.78)' });
    const ox = 0;
    ghost(g, s, L.lay, x0, y0, t, { size: L.size, weight: 800, tr: -0.04, color: 'rgba(255,255,255,0.22)' });
    for (const w of L.lay) {
      const lt = s.preroll && s.li === 0 && w === L.lay[0] ? 9 : t - w.s + 0.06; if (lt < 0) continue;
      const p = M.sp(lt, 'ui'), a = M.clamp(lt / 0.12);
      const b = (1 - M.clamp(lt / 0.16)) * 12;
      g.save(); g.globalAlpha *= a; const b0 = BLUR; BLUR = Math.max(BLUR, b);
      T(g, w.w, x0 + ox + w.x, y0 + w.y + (1 - p) * L.size * 0.14, L.size, { weight: 800, tr: -0.04, color: P.white });
      BLUR = b0; g.restore();
    }
  }

  // draw the content of one group's segments, inside the container
  function drawContent(g, gr, L, t) {
    const segs = S.segs.filter((s) => s.group === gr && t >= s.t - 0.001 && t < s.tNext + 0.001);
    if (!segs.length) return;
    const gA = swapIn(t, gr.t0) * swapOut(t, gr.t1);
    if (gA <= 0.001) return;
    const s = segs[0].base || segs[0];
    g.save(); g.translate(L.sx, L.sy);
    const ps = 1 - 0.035 * L.shapePress; g.scale(ps, ps);
    M.rr(g, -L.w / 2, -L.h / 2, L.w, L.h, L.r); g.clip();
    g.scale(L.k, L.k);
    const liveH = L.h / L.k;
    const blur = (a) => { BLUR = (1 - a) * 10; };
    if (s.kind === 'facts') {
      // container is card 0; translate to its live centre already done
      g.globalAlpha = gA; blur(gA); factsCard(g, gr, 0, s.w, s.h, L.fill, t);
    } else if (s.kind === 'field') {
      g.globalAlpha = gA; blur(gA); fieldChrome(g, s, t, L.fill, liveH, L.w / L.k);
      const a = gA * swapOut(t, s.tEnd);
      g.globalAlpha = a; blur(a); fieldDraw(g, s, t, L.fill, liveH, L.w / L.k);
    } else if (s.kind === 'hero') {
      const a = (s.t === gr.t0 ? gA : swapIn(t, s.t - 0.09)) * swapOut(t, s.tEnd);
      g.globalAlpha = a; blur(a); heroDrawLive(g, s, t, L.fill, L.w / L.k, liveH);
    } else {
      const a = swapIn(t, s.t) * swapOut(t, s.tNext);
      g.globalAlpha = a; blur(a); DRAW[s.kind](g, s, t, L.fill);
    }
    BLUR = 0; g.restore();
  }

  // ------------------------------------------------------------------ background
  function grid(g, L, c) {
    const sec = c.cue ? (c.cue.section || c.cue.type) : 'title';
    const step = 48, z = L.z;
    const x0w = L.camx - (W / 2) / z, y0w = L.camy - (H / 2) / z;
    const sx = Math.floor(x0w / step) * step, sy = Math.floor(y0w / step) * step;
    const amt = sec === 'chorus' || sec === 'outro' ? 0.0 : sec === 'pre' ? 0.13 : 0.085;
    // fade the pattern between sections with a short crossfade
    if (sec === 'bridge') {
      g.strokeStyle = 'rgba(11,11,11,0.06)'; g.lineWidth = 1; g.beginPath();
      for (let x = sx; x < x0w + W / z + step; x += step * 2) { const X = Math.round((x - L.camx) * z + W / 2) + 0.5; g.moveTo(X, 0); g.lineTo(X, H); }
      for (let y = sy; y < y0w + H / z + step; y += step * 2) { const Y = Math.round((y - L.camy) * z + H / 2) + 0.5; g.moveTo(0, Y); g.lineTo(W, Y); }
      g.stroke(); return;
    }
    if (amt <= 0) return;
    g.fillStyle = `rgba(11,11,11,${amt})`; g.beginPath();
    const rr = 1.7;
    for (let y = sy; y < y0w + H / z + step; y += step) for (let x = sx; x < x0w + W / z + step; x += step) {
      const X = (x - L.camx) * z + W / 2, Y = (y - L.camy) * z + H / 2; g.moveTo(X + rr, Y); g.arc(X, Y, rr, 0, M.TAU);
    }
    g.fill();
  }

  function drawShape(g, L) {
    g.save(); g.translate(L.sx, L.sy);
    const ps = 1 - 0.035 * L.shapePress; g.scale(ps, ps);
    // soft neutral UI shadow — chrome stays flat
    g.fillStyle = 'rgba(20,18,14,0.05)'; M.rr(g, -L.w / 2, -L.h / 2 + 2, L.w, L.h, L.r); g.fill();
    g.save(); g.shadowColor = 'rgba(20,18,14,0.14)'; g.shadowBlur = 40; g.shadowOffsetY = 14;
    g.fillStyle = css(L.fill); M.rr(g, -L.w / 2, -L.h / 2, L.w, L.h, L.r); g.fill(); g.restore();
    g.restore();
  }

  // a card still entering is drawn on top (over the container and its neighbours) so its own word is never hidden;
  // settled and collapsing cards stay under the container
  const SAT_IN = 0.34;
  const entering = (sat, t) => t - sat.t < SAT_IN && t < sat.gr.tEnd;
  function drawSats(g, L, t, over) {
    for (const sat of (over ? S.sats : S.sats.slice().reverse())) {
      const gr = sat.gr; if (t < sat.t || t > gr.tEnd + 0.9) continue;
      if (entering(sat, t) !== !!over) continue;
      const p = M.spring(t - sat.t, ...MORPH), q = M.spring(t - gr.tEnd, 0.9, 3.4);
      const [sx, sy] = gr.slot(sat.k);
      // card centre (world): from the container's live centre to its slot, then back into the container
      const [slotX, slotY] = toScreen(L, gr.wx + sx, gr.wy + sy);
      // each card splits out of the one before it (card 1 out of the container itself)
      const pW = sat.k === 1 ? L.w : gr.cw, pH = sat.k === 1 ? L.h : gr.ch;
      // it buds in its own slot (small, grows to size) beside the predecessor, so it never passes over or under that card
      const srcX = slotX, srcY = slotY, srcW = Math.min(pW, gr.cw) * 0.42, srcH = Math.min(pH, gr.ch) * 0.42;
      const fx = M.lerp(srcX, slotX, p), fy = M.lerp(srcY, slotY, p);
      const x = M.lerp(fx, L.sx, q), y = M.lerp(fy, L.sy, q);
      const w = M.lerp(M.lerp(srcW, gr.cw, p), L.w, q), h = M.lerp(M.lerp(srcH, gr.ch, p), L.h, q);
      const alpha = (1 - M.smooth(M.map(q, 0.25, 0.8))) * M.clamp((t - sat.t) / 0.08);
      if (alpha <= 0.001) continue;
      const fill = satFill(sat, t);
      g.save(); g.translate(x, y); g.globalAlpha = alpha;
      g.save(); g.shadowColor = 'rgba(20,18,14,0.12)'; g.shadowBlur = 36; g.shadowOffsetY = 12;
      g.fillStyle = css(fill); M.rr(g, -w / 2, -h / 2, w, h, 40); g.fill(); g.restore();
      M.rr(g, -w / 2, -h / 2, w, h, 40); g.clip();
      const a = swapIn(t, sat.t - 0.04) * (1 - M.map(t, gr.tEnd - 0.1, gr.tEnd));
      // the content scales with the card while it grows, so its word is whole (never cut by its own edge)
      const cs = M.clamp(Math.min(w / gr.cw, h / gr.ch), 0.2, 1);
      if (a > 0.001) { g.globalAlpha = alpha * a; BLUR = (1 - a) * 10; g.scale(cs, cs); factsCard(g, gr, sat.k, gr.cw, gr.ch, fill, t); BLUR = 0; }
      g.restore();
    }
  }

  function drawCursor(g, L, t) {
    let [x, y] = toScreen(L, L.cx, L.cy);
    x = M.clamp(x, 70, W - 90); y = M.clamp(y, 70, H - 110);
    // click ripples (hairline ring, no glow)
    for (const p of S.presses) {
      if (p.kind === 'drag') continue;
      const lt = t - p.t; if (lt < 0 || lt > 0.45) continue;
      const u = M.ease.outCubic(lt / 0.45);
      g.strokeStyle = `rgba(11,11,11,${0.45 * (1 - u)})`; g.lineWidth = 2.5; g.beginPath(); g.arc(x + 2, y + 2, 12 + 40 * u, 0, M.TAU); g.stroke();
    }
    const s = 1.0 * (1 - 0.08 * L.press);
    g.save(); g.translate(x, y); g.scale(s, s);
    g.shadowColor = 'rgba(20,18,14,0.28)'; g.shadowBlur = 12; g.shadowOffsetY = 5;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 46); g.lineTo(11, 35.5); g.lineTo(19, 53); g.lineTo(27, 49.5); g.lineTo(19.5, 32.5); g.lineTo(34, 32.5); g.closePath();
    g.fillStyle = P.ink; g.fill(); g.shadowColor = 'transparent';
    g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = P.white; g.stroke();
    g.restore();
  }

  window.STYLE = {
    name: 'morph',
    fonts: ['500 30px "Geist"', '600 30px "Geist"', '700 30px "Geist"', '800 30px "Geist"', '500 30px "Geist Mono"'],
    bg(g, c) {
      if (!S) build(g);
      const L = live(c.t);
      g.fillStyle = P.canvas; g.fillRect(0, 0, W, H);
      grid(g, L, c);
      drawSats(g, L, c.t, false);
      drawShape(g, L);
      // content is drawn here (under the caption overlay), for whichever group owns the container at t —
      // so it also holds through gaps between cues and before the first cue
      for (const gr of S.groups) drawContent(g, gr, L, c.t);
      drawSats(g, L, c.t, true);
    },
    cues: (function () {
      const content = () => {}; // drawn in bg()
      return {
        title: content, lyric: content, fact: content, facts: content, cta: content,
        caption(g, cue, c) {
          const { lt, dur } = c;
          const pin = M.sp(lt, 'ui'), pout = M.ease.inCubic(M.map(lt, dur - 0.22, dur));
          const tw = MS(g, cue.text, 32, { weight: 600, tr: -0.01 });
          const fw = tw + 112, h = 76;
          const w = M.lerp(h, fw, M.spring(lt - 0.04, 0.85, 2.6)) * (1 - pout * 0.4);
          const hh = h * M.clamp(M.spring(lt, 0.85, 3.4), 0, 1.04);
          const y = H - SAFE - h / 2 + (1 - pin) * 30 + pout * 20;
          g.save(); g.globalAlpha = 1 - pout;
          g.shadowColor = 'rgba(20,18,14,0.18)'; g.shadowBlur = 28; g.shadowOffsetY = 10;
          g.fillStyle = P.ink; M.rr(g, W / 2 - w / 2, y - hh / 2, w, hh, hh / 2); g.fill(); g.shadowColor = 'transparent';
          M.rr(g, W / 2 - w / 2, y - hh / 2, w, hh, hh / 2); g.clip();
          g.fillStyle = P.blue; g.beginPath(); g.arc(W / 2 - fw / 2 + 44, y, 9, 0, M.TAU); g.fill();
          g.globalAlpha = (1 - pout) * M.e(lt, 0.14, 0.34);
          T(g, cue.text, W / 2 - fw / 2 + 72, y + 11, 32, { weight: 600, tr: -0.01, color: P.white });
          g.restore();
        },
      };
    })(),
    post(g, c) { if (!S) return; drawCursor(g, live(c.t), c.t); },
  };
})();
