/* goa-academy — the Alberta AI Academy course format: long-form lessons (5 to 30 minutes) in a series. It shares the Government of
 * Alberta family's structure with goa-agency (the three zones: a top banner, the content, a caption bar with the spoken word
 * highlighted; the same motion rules: nothing scales, boxes fit their content, lists build in order) and reuses every goa-agency scene
 * type, restyled through the runtime's skin. Its own look: Plus Jakarta Sans, an engineering graph-paper board (and a slate board for
 * dark), a tighter Alberta palette (GoA blue, teal, green, gold, coral, violet), highlighter marks, a learning-path motif on covers
 * instead of circuit traces, a tab-wipe transition, and a progress line that spans the whole lesson with chapter ticks.
 *
 * Spec: { kit: "goa-academy", theme: "academy-light" | "academy-dark", kit_options: { course, lesson, lesson_title, lessons, instructor,
 *   brand }, scenes: [...] } — every goa-agency type plus the academy types (this file: course-open, lesson-title, objectives, agenda,
 *   recap, lesson-end; goa-academy-learn.js and goa-academy-ai.js add the rest).
 */
(function () {
  // the goa-agency runtime and its scene files first (the document.write order puts them before the academy files)
  if (!window.GOA_AGENCY && document.readyState === 'loading') {
    document.write('<script src="../../engine/kits/goa-agency.js"><\/script><script src="../../engine/kits/goa-academy.js"><\/script>');
    return;
  }
  const AG = window.GOA_AGENCY, R = AG.R, W = 1920, H = 1080, cl = R.cl, E = R.E, lerp = R.lerp;

  // ---------- the academy palette and grounds ----------
  const P = { navy: '#002C4E', ink: '#0B2545', blue: '#0070C4', sky: '#00AAD2', teal: '#0F8B8D', green: '#2E8B57', gold: '#E5A100', coral: '#D9573B',
    violet: '#6A4C9C', maroon: '#8A2432', slate: '#0B1A2C', slate2: '#13273F', paper: '#F3F5F8', white: '#FFFFFF', hi: '#FFD24D', grey: '#5F6A72' };
  const SPECTRUM = [P.blue, P.teal, P.green, P.gold, P.coral, P.violet];
  // every colour name the shared scene types use, mapped onto academy hues (so the imported screens recolour sensibly)
  const C = { navy: P.navy, ink: P.ink, night: P.slate, night2: P.slate2, maroon: P.maroon, grey: P.grey, sky: P.sky, white: P.white, paper: P.paper,
    line: 'rgba(0,44,78,0.14)', mute: '#4A5C70', purple: P.violet, blue: P.blue, lilac: '#7F8FD0', pink: '#C94F7C', rose: '#E58FA8', coral: P.coral,
    orange: '#E07B24', yellow: P.gold, lime: '#9BBF3B', green: P.green, cyan: P.teal, teal: P.teal, gold: P.gold, violet: P.violet, hi: P.hi };
  const NAMED = { purple: C.purple, violet: C.violet, blue: C.blue, lilac: C.lilac, pink: C.pink, rose: C.rose, coral: C.coral, orange: C.orange, yellow: C.yellow,
    gold: C.gold, green: C.green, cyan: C.cyan, teal: C.teal, maroon: C.maroon, navy: C.navy };
  const ON_LIGHT = { [P.blue]: '#005FA6', [P.teal]: '#0B6E70', [P.green]: '#236C43', [P.gold]: '#8A6100', [P.coral]: '#B13F26', [P.violet]: P.violet, [C.lilac]: '#4F5DA8',
    [C.pink]: '#A8325E', [C.rose]: '#A8325E', [C.orange]: '#A55210', [C.lime]: '#5A7419', [P.maroon]: P.maroon, [P.navy]: P.navy, [P.sky]: '#00738F' };
  const ON_DARK = { [P.blue]: '#7DB9EC', [P.teal]: '#6FD0D1', [P.green]: '#8FD4A9', [P.gold]: '#FFD467', [P.coral]: '#F4A08B', [P.violet]: '#C3B1E6', [C.lilac]: '#B9C3EE',
    [C.pink]: '#F2A6C2', [C.rose]: '#F2A6C2', [C.orange]: '#F6B37A', [C.lime]: '#C8E27F', [P.maroon]: '#E79AA2', [P.navy]: '#9CC3E4', [P.sky]: '#7FDDF0' };
  const GROUNDS = {
    board: { bg: P.white, ink: P.navy, soft: '#4A5C70', field: '#F3F6FA', fieldLine: 'rgba(0,44,78,0.12)', dark: false, trace: 1, grid: 'rgba(0,112,196,0.07)', major: 'rgba(0,112,196,0.11)' },
    paper: { bg: P.paper, ink: P.navy, soft: '#4A5C70', field: P.white, fieldLine: 'rgba(0,44,78,0.12)', dark: false, trace: 1, grid: 'rgba(0,44,78,0.06)', major: 'rgba(0,44,78,0.1)' },
    night: { bg: P.slate, ink: P.white, soft: '#A8BCD0', field: 'rgba(255,255,255,0.06)', fieldLine: 'rgba(255,255,255,0.16)', dark: true, trace: 1, grid: 'rgba(255,255,255,0.045)', major: 'rgba(255,255,255,0.08)' },
    navy: { bg: P.navy, ink: P.white, soft: '#B4CBDF', field: 'rgba(255,255,255,0.07)', fieldLine: 'rgba(255,255,255,0.18)', dark: true, trace: 1, grid: 'rgba(255,255,255,0.05)', major: 'rgba(255,255,255,0.09)' },
    spectrum: { bg: P.blue, ink: P.white, soft: 'rgba(255,255,255,0.88)', field: 'rgba(255,255,255,0.14)', fieldLine: 'rgba(255,255,255,0.3)', dark: true, trace: 0, spectrum: true },
  };
  const DARK_SWAP = { board: 'night', paper: 'navy', night: 'night', navy: 'navy', spectrum: 'spectrum' };
  const FONT = { display: 'Plus Jakarta Sans', mono: 'JetBrains Mono' };

  // graph paper: a fine 32 px grid with a major line every 160 px (static, so nothing shimmers); spectrum = a solid accent block
  const ground = (g, t, s, gr) => {
    if (gr.spectrum) {
      const acc = R.accent(s), lg = g.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, R.mix(acc, '#001A30', 0.18)); lg.addColorStop(1, R.mix(acc, '#001A30', 0.42));
      g.fillStyle = lg; g.fillRect(0, 0, W, H); gridLines(g, 'rgba(255,255,255,0.07)', 'rgba(255,255,255,0.12)'); return;
    }
    g.fillStyle = gr.bg; g.fillRect(0, 0, W, H);
    if (gr.dark) { const rg = g.createRadialGradient(W * 0.3, H * 0.2, 40, W * 0.4, H * 0.4, W * 0.8); rg.addColorStop(0, R.rgba('#16385E', 0.55)); rg.addColorStop(1, R.rgba(gr.bg, 0)); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
    gridLines(g, gr.grid, gr.major);
  };
  ground.spectrum = true;
  function gridLines(g, minor, major) {
    g.save(); g.lineWidth = 1;
    g.strokeStyle = minor; g.beginPath(); for (let x = 0.5; x < W; x += 32) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0.5; y < H; y += 32) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
    g.strokeStyle = major; g.beginPath(); for (let x = 0.5; x < W; x += 160) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0.5; y < H; y += 160) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
    g.restore();
  }
  // the cover motif: a learning path. A dashed route curves across the lower part of the frame and draws itself on, milestone dots
  // land along it, the last one ringed (where this lesson sits). Deterministic per scene.
  const PATHS = new Map();
  function pathFor(s) {
    const k = s.id || s.index || 0; if (PATHS.has(k)) return PATHS.get(k);
    const rnd = R.rng(R.seed('path' + k)), y0 = 760 + rnd() * 80, P0 = [-40, y0], P3 = [W + 40, 560 + rnd() * 120];
    const c1 = [W * (0.25 + rnd() * 0.1), y0 + 160], c2 = [W * (0.62 + rnd() * 0.1), 420 + rnd() * 80], pts = [];
    for (let i = 0; i <= 80; i++) { const u = i / 80, v = 1 - u; pts.push([v ** 3 * P0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u ** 3 * P3[0], v ** 3 * P0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u ** 3 * P3[1]]); }
    const o = { pts, L: R.plen(pts), stops: [0.12, 0.3, 0.5, 0.7, 0.86] }; PATHS.set(k, o); return o;
  }
  const motif = (g, t, s, gr) => {
    const p = pathFor(s), f = E.p3o(R.prog(t, s.t0 + 0.15, 1.1)), acc = R.accent(s);
    g.save(); g.globalAlpha *= gr.dark ? 0.9 : 0.85;
    R.trace(g, p.pts, f, { L: p.L, w: 4, color: gr.dark ? 'rgba(255,255,255,0.35)' : 'rgba(0,44,78,0.22)', pad: 'none', dash: [2, 14], cap: 'round' });
    p.stops.forEach((u, k) => { if (f < u) return; const [x, y] = R.pointAt(p.pts, u, p.L), last = k === p.stops.length - 1, col = SPECTRUM[k % SPECTRUM.length];
      const a = E.p3o(R.prog(t, s.t0 + 0.15 + u * 1.1, 0.3)); g.save(); g.globalAlpha *= a; g.beginPath(); g.arc(x, y, last ? 14 : 9, 0, Math.PI * 2); g.fillStyle = last ? (gr.dark ? P.slate : P.white) : col; g.fill();
      if (last) { g.lineWidth = 5; g.strokeStyle = acc; g.stroke(); } g.restore(); });
    g.restore();
  };

  R.setSkin({ C, SPECTRUM, NAMED, ON_LIGHT, ON_DARK, GROUNDS, DARK_SWAP, FONT, ground, motif, progress: 'film', capFamily: 'Plus Jakarta Sans',
    bar: { bg: P.navy, darkBg: '#06121F', hi: P.hi, hiInk: P.navy } });

  // ---------- themes ----------
  const themeBase = (dark) => ({
    name: dark ? 'academy-dark' : 'academy-light', dark,
    palette: { bg: dark ? P.slate : P.white, surface: dark ? P.slate2 : P.paper, ink: dark ? P.white : P.navy, mute: dark ? '#A8BCD0' : '#4A5C70', line: dark ? 'rgba(255,255,255,0.16)' : C.line,
      accent: dark ? '#7DB9EC' : P.blue, 'accent-ink': dark ? P.slate : P.white, good: '#236C43', warn: '#8A6100' },
    surface2: dark ? '#183152' : '#E8EEF5', chartBase: '#8FA3B6',
    chapter: { bg: P.slate, ink: P.white, mute: '#A8BCD0', accent: P.gold, line: 'rgba(255,255,255,0.16)' },
    caption: { bg: 'rgba(0,44,78,0.92)', ink: '#FFFFFF', dim: 'rgba(255,255,255,0.74)', chip: P.hi, border: null },
    code: { bg: '#081625', bar: '#0E2238', ink: '#E6F0FA', mute: '#8FA6BF', kw: '#7DB9EC', str: '#8FD4A9', num: '#FFD467', com: '#7F95AD', fn: '#F4A08B' },
    fonts: { display: { family: FONT.display, weight: 800, tracking: -0.02 }, body: { family: FONT.display, weight: 500 }, strong: { family: FONT.display, weight: 700 },
      ui: { family: FONT.display, weight: 600 }, mono: { family: FONT.mono, weight: 500 }, quote: { family: FONT.display, weight: 700, tracking: -0.02 } },
    radius: 16, shadow: null, border: true, texture: { grain: 0, grid: null, glow: false, vignette: 0, motif: null }, marker: 'square', kicker: 'caps', chrome: false,
  });

  // ---------- runtime helpers for academy scenes ----------
  let A = null, DARK = false, OPT = {};
  const X = {};   // academy helpers, shared with goa-academy-*.js as window.GOA_ACADEMY.X
  X.P = P; X.SPECTRUM = SPECTRUM;
  // a highlighter swipe behind a word or line (x, y = text baseline start; w = its width), wiping left to right on `at`
  X.highlight = (g, t, at, x, y, w, size, color = P.hi, dur = 0.35) => { const u = E.p3o(R.prog(t, at, dur)); if (u <= 0) return;
    // light: a highlighter band behind the lower half of the words; dark: a marker underline just under the baseline (a band reads as a strike there)
    // light: multiply, like highlighter ink on paper, so the letters stay crisp even where the band is drawn over them
    g.save(); g.globalAlpha *= DARK ? 0.9 : 0.7; if (!DARK) g.globalCompositeOperation = 'multiply'; g.fillStyle = color; const h = DARK ? Math.max(4, size * 0.1) : size * 0.46, yy = DARK ? y + size * 0.12 : y - size * 0.3; g.beginPath(); g.moveTo(x - 6, yy + 3); g.lineTo(x - 6 + (w + 12) * u, yy);
    g.lineTo(x - 6 + (w + 12) * u, yy + h); g.lineTo(x - 6, yy + h + 2); g.closePath(); g.fill(); g.restore(); };
  // a small mono tag in a rounded outline ("LESSON 3", "8 MIN", "FOUNDATIONS")
  X.tag = (g, str, x, y, color, o = {}) => { const f = R.mono(o.size || 22, 600), w = R.measure(g, str, f, 0.12, true) + 28, h = (o.size || 22) * 1.7;
    g.save(); if (o.fill) { R.rr(g, x, y - h * 0.7, w, h, h / 2); g.fillStyle = o.fill; g.fill(); } g.strokeStyle = color; g.lineWidth = 1.5; R.rr(g, x, y - h * 0.7, w, h, h / 2); g.stroke();
    R.text(g, str, x + 14, y, f, o.ink || color, { upper: true, tracking: 0.12 }); g.restore(); return w; };
  X.lessonLabel = () => [OPT.lesson ? 'Lesson ' + OPT.lesson : '', OPT.lesson_title || ''].filter(Boolean).join(' · ');

  // ---------- chrome: the academy banner (top-left), the Alberta logo (top-right), the bar with whole-lesson progress ----------
  const banner = (g, gr) => {
    const dark = gr && gr.dark, x = 96, base = 80, brand = OPT.brand || 'AI Academy';
    // the mark: a blue square with a gold corner tab (a page with its tab)
    g.save(); R.rr(g, x, base - 32, 34, 34, 6); g.fillStyle = gr && gr.spectrum ? P.white : P.blue; g.fill(); g.beginPath(); g.moveTo(x + 20, base - 32); g.lineTo(x + 34, base - 32); g.lineTo(x + 34, base - 18); g.closePath(); g.fillStyle = P.gold; g.fill(); g.restore();
    let xx = x + 48; xx += R.text(g, 'Alberta ', xx, base, R.font(500, 30), dark ? 'rgba(255,255,255,0.8)' : '#4A5C70');
    xx += R.text(g, brand, xx, base, R.font(800, 30), dark ? P.white : P.navy, { tracking: -0.01 });
    return xx - x;
  };
  function chrome(g, t, i, api) {
    const s = api.SC[i]; if (!s) return; const gr = s.__ground || R.ground(s, 'board');
    if (s.bar !== false && OPT.bar !== false) R.bottomBar(g, t, i, api);
    if (s.chrome === false || ['course-open', 'lesson-end'].includes(s.type)) return;
    const bw = banner(g, gr); R.logo(g, api, gr, W - 96, 46, 50, { align: 'right' });
    const lab = s.label || X.lessonLabel(); if (lab) { const x = 96 + bw + 30; g.fillStyle = gr.dark ? 'rgba(255,255,255,0.3)' : 'rgba(0,44,78,0.2)'; g.fillRect(x - 15, 52, 2, 34);
      R.text(g, R.ellipsize(g, lab, R.mono(22, 600), 900), x + 2, 78, R.mono(22, 600), gr.dark ? 'rgba(255,255,255,0.75)' : 'rgba(0,44,78,0.65)', { upper: true, tracking: 0.12 }); }
  }

  // ---------- transition: the tab wipe. A straight edge crosses the frame (alternating direction) led by three colour bars ----------
  function transition(g, x, api) {
    const ty = ['tab', 'cut', 'sweep', 'rise', 'iris'].includes(x.s.transition) ? x.s.transition : ['tab', 'cut', 'sweep', 'rise', 'iris'].includes(x.type) ? x.type : (OPT.transition || 'tab');
    if (ty === 'cut') return false;
    if (ty !== 'tab') return R.transition(g, x, api);
    const u = E.p3io(cl(x.lt / 0.5)); if (u >= 1) { x.drawScene(g, x.i, x.t); return true; }
    x.drawScene(g, x.i - 1, x.t);
    const bars = [P.blue, P.teal, P.gold], bw = 16, gap = 8, lead = bars.length * (bw + gap), e = lerp(-lead, W + lead, u), flip = x.i % 2 === 1;
    g.save(); g.beginPath(); if (!flip) g.rect(0, 0, Math.max(0, e - lead), H); else g.rect(W - Math.max(0, e - lead), 0, W, H); g.clip(); x.drawScene(g, x.i, x.t); g.restore();
    bars.forEach((c, k) => { const xx = e - k * (bw + gap) - bw; g.fillStyle = c; g.fillRect(flip ? W - xx - bw : xx, 0, bw, H); });
    return true;
  }

  // ---------- frame scenes ----------
  const S = {};
  const G0 = () => R.g0();
  // course-open: the series opener. Fields: course (kit_options.course), lesson (number), lessons (total), title (the lesson title),
  // instructor, kicker (default "Alberta AI Academy"). The learning path draws across; the lesson's stop is ringed.
  S['course-open'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'board', { cover: true }); const g0 = G0(), T0 = s.t0, acc = R.accent(s);
    const course = s.course ?? OPT.course ?? '', lesson = s.lesson ?? OPT.lesson, lessons = s.lessons ?? OPT.lessons, title = s.title ?? OPT.lesson_title ?? '', who = s.instructor ?? OPT.instructor ?? '';
    const tsz = R.fitSize(g0, title, 800, 120, 64, 1500, 2), tl = R.wrap(g0, title, R.font(800, tsz), 1500), kick = s.kicker || ('Alberta ' + (OPT.brand || 'AI Academy'));
    api.addFn(L, T0, (g, t) => {
      const ink = gr.ink, y0 = 300;
      R.rise(g, t, T0 + 0.1, (g) => { banner(g, gr); R.logo(g, api, gr, W - 96, 46, 64, { align: 'right' }); }, -12);
      R.rise(g, t, T0 + 0.25, (g) => R.text(g, kick, 144, y0 - 60, R.mono(28, 600), R.textOn(acc, gr), { upper: true, tracking: 0.16 }), 20);
      if (course) R.rise(g, t, T0 + 0.35, (g) => R.text(g, course, 144, y0 + 10, R.font(700, 52), gr.soft, { tracking: -0.01 }), 24);
      if (lesson != null && tl.length) X.highlight(g, t, T0 + 0.9, 144, y0 + 50 + tsz * 0.82, R.measure(g, tl[0], R.font(800, tsz), -0.025), tsz);   // behind the title
      R.headline(g, t, s, tl, 144, y0 + 50, tsz, ink, { at: T0 + 0.55 });
      const ty = y0 + 50 + tl.length * tsz * 1.04 + 60; let x = 144;
      if (lesson != null) R.rise(g, t, T0 + 1.0, (g) => { x = 144; x += X.tag(g, 'Lesson ' + lesson + (lessons ? ' of ' + lessons : ''), x, ty, gr.dark ? P.white : P.navy, { size: 24 }) + 16;
        if (who) R.text(g, who, x + 10, ty, R.font(600, 32), gr.soft); }, 16);
    });
  };
  // lesson-title: a chapter-like card for a lesson inside a longer film. Fields: number, title, subtitle, duration ("18 min"), level.
  S['lesson-title'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'night', { cover: true }); const g0 = G0(), T0 = s.t0, acc = R.accent(s);
    const num = s.number != null ? String(s.number).padStart(2, '0') : String((OPT.lesson ?? (s.index || 0) + 1)).padStart(2, '0'), title = s.title || s.headline || '';
    const tsz = R.fitSize(g0, title, 800, 110, 64, 1150, 2), tl = R.wrap(g0, title, R.font(800, tsz), 1150), sub = R.wrap(g0, s.subtitle || '', R.font(500, 42), 1100);
    api.addFn(L, T0, (g, t) => {
      const u = E.p3o(R.prog(t, T0 + 0.1, 0.5)); g.save(); g.globalAlpha *= u; g.font = R.font(800, 300); g.lineWidth = 4; g.strokeStyle = R.rgba(gr.ink, 0.5); g.strokeText(num, 150, 560); g.restore();
      const fu = E.p3o(R.prog(t, T0 + 0.35, 0.6)); if (fu > 0) { g.save(); g.beginPath(); g.rect(150, 560 - 240 * fu, 700, 260); g.clip(); g.font = R.font(800, 300); g.fillStyle = acc; g.fillText(num, 150, 560); g.restore(); }
      R.text(g, 'Lesson', 160, 640, R.mono(28, 600), R.textOn(acc, gr), { upper: true, tracking: 0.16 });
      R.headline(g, t, s, tl, 760, 330, tsz, gr.ink, { at: T0 + 0.45 });
      const yy = 330 + tl.length * tsz * 1.04 + 40;
      sub.forEach((ln, k) => R.rise(g, t, T0 + 0.8 + k * 0.06, (g) => R.text(g, ln, 760, yy + k * 54, R.font(500, 42), gr.soft), 20));
      let x = 760; const ty = yy + sub.length * 54 + 50;
      R.rise(g, t, T0 + 1.0, (g) => { x = 760; if (s.duration_label || s.length_label) x += X.tag(g, s.duration_label || s.length_label, x, ty, gr.ink) + 14; if (s.level) X.tag(g, s.level, x, ty, R.textOn(acc, gr)); }, 14);
    });
  };
  // objectives: "By the end of this lesson, you can:" and 2-6 objectives. The first word of each (the verb) is highlighted; a box ticks
  // as each is said. Fields: headline, items [{text, cue}] (or strings), lead (default as above).
  S.objectives = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'); const g0 = G0(), T0 = s.t0, acc = R.accent(s);
    const head = s.headline || 'By the end of this lesson, you can', hsz = R.fitSize(g0, head, 800, 84, 56, 1560, 2), hl = R.wrap(g0, head, R.font(800, hsz), 1560);
    const its = (s.items || []).slice(0, 6).map((x) => (typeof x === 'string' ? { text: x } : x)), n = its.length;
    const top = 170 + hl.length * hsz * 1.04 + 50, rowH = Math.min(120, (900 - top) / Math.max(1, n)), fsz = Math.min(46, Math.max(30, rowH * 0.4));
    const rows = its.map((it) => { const f = R.font(600, fsz); let size = R.fitSize(g0, it.text || '', 600, fsz, 26, 1440, 2); return { it, size, lines: R.wrap(g0, it.text || '', R.font(600, size), 1440) }; });
    const ats = R.spread(s, its).map((x) => Math.max(x, T0 + 0.8));
    api.addFn(L, T0, (g, t) => {
      R.headline(g, t, s, hl, 144, 170, hsz, gr.ink, { at: T0 + 0.25 });
      rows.forEach((r, k) => {
        const y = top + k * rowH, at = ats[k];
        R.rise(g, t, at, (g) => {
          R.rr(g, 144, y, 48, 48, 10); g.lineWidth = 3; g.strokeStyle = SPECTRUM[k % SPECTRUM.length]; g.stroke();
          const tk = E.p3o(R.prog(t, at + 0.15, 0.3)); if (tk > 0) R.trace(g, [[156, y + 25], [166, y + 35], [182, y + 14]], tk, { w: 5, color: SPECTRUM[k % SPECTRUM.length], pad: 'none' });
          const first = (r.lines[0] || '').split(' ')[0], f = R.font(600, r.size);
          X.highlight(g, t, at + 0.2, 230, y + 36, R.measure(g, first, f), r.size, P.hi);
          r.lines.forEach((ln, j) => R.text(g, ln, 230, y + 36 + j * r.size * 1.15, f, gr.ink));
        }, 30);
      });
    });
  };
  // agenda: the lesson's chapters as a vertical path, with times; `current` (1-based) is highlighted, earlier ones are ticked. Shown
  // at the start and again between chapters of a long lesson. Fields: headline, items [{title, time, cue}], current.
  S.agenda = (L, s, api) => {
    const gr = R.setGround(L, s, 'paper'); const g0 = G0(), T0 = s.t0, acc = R.accent(s);
    const head = s.headline || 'In this lesson', hsz = R.fitSize(g0, head, 800, 84, 56, 1560, 1), its = (s.items || []).slice(0, 8).map((x) => (typeof x === 'string' ? { title: x } : x)), n = its.length;
    const cur = s.current || 0, top = 170 + hsz * 1.04 + 50, rowH = Math.min(96, (900 - top) / Math.max(1, n)), fsz = Math.min(42, rowH * 0.42);
    const tsz = Math.min(fsz, ...its.map((it) => R.fitSize(g0, it.title || '', 700, fsz, 24, 1200, 1)));
    const ats = R.spread(s, its).map((x) => Math.max(x, T0 + 0.6)), dotX = 168;
    api.addFn(L, T0, (g, t) => {
      R.headline(g, t, s, [head], 144, 170, hsz, gr.ink, { at: T0 + 0.2 });
      const lu = E.p3o(R.prog(t, T0 + 0.4, 0.8)); if (n > 1) { g.save(); g.strokeStyle = gr.dark ? 'rgba(255,255,255,0.25)' : 'rgba(0,44,78,0.2)'; g.lineWidth = 3; g.setLineDash([3, 10]);
        g.beginPath(); g.moveTo(dotX, top + rowH * 0.4); g.lineTo(dotX, top + rowH * 0.4 + (n - 1) * rowH * lu); g.stroke(); g.restore(); }
      its.forEach((it, k) => {
        const y = top + k * rowH, at = ats[k], done = cur && k + 1 < cur, here = k + 1 === cur, col = SPECTRUM[k % SPECTRUM.length];
        R.rise(g, t, at, (g) => {
          if (here) { g.save(); R.rr(g, 120, y - 10, 1680, rowH - 8, 14); g.fillStyle = gr.dark ? 'rgba(255,255,255,0.07)' : P.white; g.fill(); g.strokeStyle = acc; g.lineWidth = 3; g.stroke(); g.restore(); }
          g.beginPath(); g.arc(dotX, y + rowH * 0.4, here ? 15 : 11, 0, Math.PI * 2); g.fillStyle = done || here ? col : (gr.dark ? P.slate : P.white); g.fill(); g.lineWidth = 3; g.strokeStyle = col; g.stroke();
          if (done) R.trace(g, [[dotX - 6, y + rowH * 0.4], [dotX - 1, y + rowH * 0.4 + 5], [dotX + 7, y + rowH * 0.4 - 5]], 1, { w: 3, color: P.white, pad: 'none' });
          R.text(g, String(k + 1).padStart(2, '0'), 210, y + rowH * 0.4 + tsz * 0.35, R.mono(Math.round(tsz * 0.7), 600), gr.dark ? 'rgba(255,255,255,0.55)' : 'rgba(0,44,78,0.5)');
          R.text(g, it.title || '', 280, y + rowH * 0.4 + tsz * 0.35, R.font(here ? 800 : 700, tsz), done ? gr.soft : gr.ink);
          if (it.time) R.text(g, it.time, 1760, y + rowH * 0.4 + tsz * 0.3, R.mono(Math.round(tsz * 0.66), 600), gr.soft, { align: 'right' });
        }, 24);
      });
    });
  };
  // recap: key takeaways, 2-5 numbered cards; a highlight lands on each card's key words (`highlight` field per item). Fields: headline,
  // items [{text, highlight, cue}].
  S.recap = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'); const g0 = G0(), T0 = s.t0;
    const head = s.headline || 'Key takeaways', hsz = R.fitSize(g0, head, 800, 84, 56, 1560, 1), its = (s.items || []).slice(0, 5).map((x) => (typeof x === 'string' ? { text: x } : x)), n = its.length;
    const top = 170 + hsz * 1.04 + 56, gap = 22, cardH = Math.min(150, (900 - top - gap * (n - 1)) / Math.max(1, n));
    const fsz0 = Math.min(42, cardH * 0.34), fsz = Math.min(fsz0, ...its.map((it) => R.fitSize(g0, it.text || '', 600, fsz0, 24, 1420, 2)));
    const rows = its.map((it) => ({ it, lines: R.wrap(g0, it.text || '', R.font(600, fsz), 1420) }));
    const ats = R.spread(s, its).map((x) => Math.max(x, T0 + 0.6));
    api.addFn(L, T0, (g, t) => {
      R.headline(g, t, s, [head], 144, 170, hsz, gr.ink, { at: T0 + 0.2 });
      rows.forEach((r, k) => {
        const y = top + k * (cardH + gap), at = ats[k], col = SPECTRUM[k % SPECTRUM.length], f = R.font(600, fsz);
        R.rise(g, t, at, (g) => {
          R.card(g, 144, y, 1632, cardH, { fill: gr.field, stroke: R.rgba(col, 0.6), width: 2, notch: 22, r: 16 }); g.fillStyle = col; g.fillRect(144, y + 18, 6, cardH - 36);
          R.text(g, String(k + 1), 196, y + cardH / 2 + 18, R.font(800, 54), R.textOn(col, gr));
          const by = y + cardH / 2 - (r.lines.length - 1) * fsz * 0.6 + fsz * 0.34;
          const hw = String(r.it.highlight || '').toLowerCase();
          r.lines.forEach((ln, j) => { const yy = by + j * fsz * 1.2; if (hw) { const ix = ln.toLowerCase().indexOf(hw); if (ix >= 0) X.highlight(g, t, at + 0.25, 270 + R.measure(g, ln.slice(0, ix), f), yy, R.measure(g, ln.slice(ix, ix + hw.length), f), fsz); }
            R.text(g, ln, 270, yy, f, gr.ink); });
        }, 30);
      });
    });
  };
  // lesson-end: what's next. Fields: headline (default "Up next"), next (the next lesson's title), lesson / lessons (course progress dots),
  // lines [up to 3], cta. The path completes and the next stop is ringed.
  S['lesson-end'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'night', { cover: true }); const g0 = G0(), T0 = s.t0, acc = R.accent(s);
    const head = s.headline || 'Up next', nxt = s.next || '', nsz = R.fitSize(g0, nxt, 800, 110, 60, 1500, 2), nl = R.wrap(g0, nxt, R.font(800, nsz), 1500);
    const lesson = s.lesson ?? OPT.lesson, lessons = s.lessons ?? OPT.lessons, lines = (s.lines || []).slice(0, 3);
    api.addFn(L, T0, (g, t) => {
      R.rise(g, t, T0 + 0.1, (g) => { banner(g, gr); R.logo(g, api, gr, W - 96, 46, 64, { align: 'right' }); }, -12);
      R.rise(g, t, T0 + 0.2, (g) => R.text(g, head, 144, 300, R.mono(30, 600), R.textOn(P.gold, gr), { upper: true, tracking: 0.16 }), 16);
      R.headline(g, t, s, nl, 144, 330, nsz, gr.ink, { at: T0 + 0.4 });
      let y = 330 + nl.length * nsz * 1.04 + 50;
      lines.forEach((ln, k) => R.rise(g, t, T0 + 0.8 + k * 0.1, (g) => R.text(g, ln, 144, y + k * 56, R.font(500, 40), gr.soft), 18));
      y += lines.length * 56 + 40;
      if (lessons) { const n = Math.min(24, lessons); for (let k = 0; k < n; k++) { const at = T0 + 1.0 + k * 0.05, u = E.p3o(R.prog(t, at, 0.3)); if (u <= 0) continue; const x = 160 + k * 56, here = k + 1 === lesson, done = lesson && k + 1 < lesson;
        g.save(); g.globalAlpha *= u; g.beginPath(); g.arc(x, y, here ? 14 : 10, 0, Math.PI * 2); g.fillStyle = done ? SPECTRUM[k % SPECTRUM.length] : here ? acc : 'rgba(255,255,255,0.12)'; g.fill(); if (k + 1 === (lesson || 0) + 1) { g.lineWidth = 4; g.strokeStyle = P.gold; g.stroke(); } g.restore(); }
        R.rise(g, t, T0 + 1.2, (g) => R.text(g, 'Lesson ' + (lesson ?? '') + ' of ' + lessons + ' complete', 160 + Math.min(24, lessons) * 56 + 20, y + 10, R.mono(24, 600), gr.soft, { upper: true, tracking: 0.12 }), 10); }
      if (s.cta) R.rise(g, t, T0 + 1.4, (g) => { const f = R.font(800, 38), w = R.measure(g, s.cta, f) + 72; R.rr(g, 144, y + 70, w, 80, 40); g.fillStyle = P.gold; g.fill(); R.text(g, s.cta, 144 + 36, y + 122, f, P.navy); }, 16);
    });
  };

  const WK = (962 - 140) / H, WALK_BOX = { k: WK, ox: (W - W * WK) / 2, oy: 140 };
  const K = {
    themes: { 'academy-light': themeBase(false), 'academy-dark': themeBase(true) },
    defaultTheme: 'academy-light',
    assets: AG.assets,
    scenes: Object.assign({}, AG.scenes),
    transition, chrome: (g, t, i, u, api) => { X.bind(api); chrome(g, t, i, api); },
    ownCaptions: true, ownMarking: true,
    // content screens use the shared box; full-frame app walkthroughs (goa-kinetic walk) are fitted between the banner and the bar
    sceneBox: (s) => (s && s.type === 'walk' ? WALK_BOX : R.sceneBox(s)),
    R, X,
  };
  // every academy scene binds the shared runtime (and the academy helpers) to this film before it builds
  K.addScenes = (obj) => { for (const [k, fn] of Object.entries(obj)) K.scenes[k] = (L, s, api, b) => { A = api; DARK = !!api.TH.dark; OPT = api.TL.kit_options || {}; AG.bind(api); return fn(L, s, api, b); }; };
  X.bind = (api) => { A = api; DARK = !!api.TH.dark; OPT = api.TL.kit_options || {}; };
  X.opt = () => OPT; X.dark = () => DARK;
  delete K.scenes.splash; delete K.scenes.end;   // the Agency event opener and closer; the academy has course-open and lesson-end
  K.addScenes(S);
  // imported from goa-kinetic: walk (an app walkthrough on screenshots or recordings: highlights, cursor, clicks, typing, pages)
  K.scenes.walk = (L, s, api, b) => window.GOA_KINETIC.scenes.walk(L, s, api, b);
  K.fonts = ['800 40px "Archivo"', '700 40px "Archivo"', '500 40px "Archivo"', '500 40px "IBM Plex Mono"', '800 40px "Plus Jakarta Sans"', '700 40px "Plus Jakarta Sans"', '600 40px "Plus Jakarta Sans"', '500 40px "Plus Jakarta Sans"', '500 40px "JetBrains Mono"', '600 40px "JetBrains Mono"'];
  (window.DECK_KITS = window.DECK_KITS || {})['goa-academy'] = K;
  window.GOA_ACADEMY = K;
  if (document.readyState === 'loading') for (const f of ['goa-academy-learn.js', 'goa-academy-ai.js', 'goa-kinetic.js'])
    document.write('<script src="../../engine/kits/' + f + '" onerror="this.remove()"><\/script>');
})();
