/* goa-kinetic-explainer: the explainer scene family (how · ai · integrations · try) plus the optional Budget-2027 NARRATION band.
 * Re-created from explainers/explainer.{js,css} on the deck engine; every value below (px, s, easing) is the measured or
 * authored value of the original. Content box: x 120..1800, y 150..900. Fields are camelCase. A "cue" is an exact phrase from the
 * scene's narration ("word#2" = 2nd occurrence) or seconds from the scene start; uncued items spread evenly over the voice
 * (T0 + pad + span·(i+.5)/n, as in the original).
 *
 *   how           steps[{label, heading, caption?, cue, device, screen, title, items, values?, button?, columns?, query?, footer?, ground?}]
 *                 one opaque beat per step (grounds alternate light/navy), step rail at (440,100), 84 px heading, window frame at
 *                 x 120..1800 y 420..900 with the 64 px navy title bar, and one of ten devices: form queue document list meter chart
 *                 voice search timeline card.
 *   ai            headline, points[{text,cue}], assuranceTitle, assurance[{label,cue}], assuranceCue, held, heldCue
 *   integrations  headline, caption, source{kind,name}, systems[{name, mode: live|simulated|planned|later, cue}]
 *   try           headline, items[{text,cue}], url, urlCue, team, teamCue (second signature at the top right, headline kept clear of it)
 *   kit_options.caption_style = "band": a bottom NARRATION band (Budget 2027 slide videos) replaces the burned captions. While the
 *                 band is on, it carries the scene label (the footer label is not drawn) and the progress rail is hidden, as in the B27
 *                 original, where the band never shared a frame with a rail.
 * Nothing is dropped silently: content past a fixed cap (8 steps, 6 systems) or past what a device box holds is listed in
 * window.__kitWarnings ('<scene id>: …'), and text cut to a line limit ends in an ellipsis.
 */
(function () {
  const K = window.GOA_KINETIC; if (!K) return;
  const R = K.R, C = R.C, E = R.E, cl = R.cl, W = 1920, H = 1080;
  const TL0 = window.TIMELINE || {};
  // default wipe direction of each type in the original (problem left, who right, how left, ai top, integrations left, try bottom)
  const DEF_WIPE = { how: 'left', ai: 'top', integrations: 'left', try: 'bottom' };
  for (const s of TL0.scenes || []) if (DEF_WIPE[s.type] && !s.wipe) s.wipe = DEF_WIPE[s.type];
  const BAND = ((TL0.kit_options || {}).caption_style === 'band');
  if (BAND) TL0.captions = false;   // the band is the caption: the engine's pill captions are switched off (VTT/SRT files are still written)
  // burned pill captions (deck.js: band y 786..926, x 340..1580): when they are on, frames, cards and rows stop at y 772 (the deck's
  // image-frame rule) so the captions never cover them
  let CAPS = false; try { CAPS = TL0.captions !== false && new URLSearchParams(location.search).get('captions') !== '0'; } catch (e) { CAPS = TL0.captions !== false; }
  const LIM = CAPS ? 772 : 900;

  // ---------- shared helpers ----------
  const SIG_W = '../../engine/kits/assets/alberta-signature-white.png', SIG_D = '../../engine/kits/assets/alberta.svg';
  const A = (sz) => R.font(500, sz), AB = (w, sz) => R.font(w, sz), MO = (sz) => R.mono(sz);
  // baseline of a CSS line box: Archivo (ascent .878, descent .21) and IBM Plex Mono (1.025 / .275); lh = line-height in em (null = normal)
  const bA = (top, f, lh) => top + ((lh || 1.088) - 1.088) / 2 * f + 0.878 * f;
  const bM = (top, f, lh) => top + ((lh || 1.3) - 1.3) / 2 * f + 1.025 * f;
  const txt = (it) => (it == null ? '' : typeof it === 'string' ? it : String(it.text ?? it.label ?? it.name ?? ''));
  // NOTE: while a builder measures its content (dry run), every cut is reported through it, so no text is shortened silently
  let NOTE = null;
  const ell = (g, str, font, maxW, tr = 0, up = false) => { let s = up ? String(str).toUpperCase() : String(str); if (R.measure(g, s, font, tr) <= maxW) return s;
    if (NOTE) NOTE(`"${String(str)}" is cut to fit (${Math.round(maxW)} px)`);
    while (s.length > 1 && R.measure(g, s + '…', font, tr) > maxW) s = s.slice(0, -1); return s.replace(/\s+$/, '') + '…'; };
  // wrap to at most n lines; when more text remains, the last kept line ends in an ellipsis (never a silent cut)
  const wrapN = (g, str, font, maxW, n, tr = 0) => { const wl = R.wrap(g, str, font, maxW, tr); if (wl.length <= n) return wl;
    if (NOTE) NOTE(`"${String(str)}" is cut to ${n} line${n > 1 ? 's' : ''}`);
    const nt = NOTE; NOTE = null; const out = wl.slice(0, n); out[n - 1] = ell(g, out[n - 1] + ' ' + wl[n], font, maxW, tr); NOTE = nt; return out; };
  // run fn with every cut reported as a warning of scene s (prefix names the part)
  const noting = (s, prefix, fn) => { const nt = NOTE; NOTE = (m) => warn(s, prefix + m); try { return fn(); } finally { NOTE = nt; } };
  const warn = (s, msg) => { const k = (s.id || s.type) + ': ' + msg, w = window.__kitWarnings || []; if (!w.includes(k)) window.__kitWarnings = w.concat([k]); };
  const monoT = (g, str, x, y, sz, color, o = {}) => R.text(g, str, x, y, MO(sz), color, { upper: true, tracking: 0.14, ...o });
  const voiceWin = (s) => ({ T0: s.voice ? s.voice.t0 : s.t0 + 0.4, T1: s.voice ? s.voice.t1 : s.t1 - 0.4 });
  // the original cue rule: explicit cue, else T0 + pad + span·(i+.5)/n with span = max(1, T1 - T0 - 2·pad)
  const at = (s, cue, i, n, pad = 1.2) => { const { T0, T1 } = voiceWin(s), span = Math.max(1, T1 - T0 - 2 * pad);
    return R.cue(s, cue, T0 + pad + span * (i + 0.5) / Math.max(1, n)); };
  const fade = (t, a, d) => cl((t - a) / d);
  const groundPlain = (L, s, dflt) => { const gr = R.ground(s, dflt); L.gr = gr; s.__ground = gr;
    if (s.grid === true) R.setGround(L, s, dflt); else L.bgFn = (g) => { g.fillStyle = gr.bg; g.fillRect(0, 0, W, H); }; return gr; };
  const withA = (g, a, fn) => { if (a <= 0) return; g.save(); g.globalAlpha *= Math.min(1, a); fn(g); g.restore(); };
  const clipX = (g, x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(g); g.restore(); };
  // 40-unit SVG paths of the original (tick, sparkle, cross), drawn on with a fraction
  const P40 = { tick: [[8, 21], [17, 30], [33, 11]], sparkle: [[20, 4], [24, 16], [36, 20], [24, 24], [20, 36], [16, 24], [4, 20], [16, 16], [20, 4]] };
  const path40 = (g, name, x, y, size, color, frac, width) => { const k = size / 40; R.drawPath(g, P40[name].map((p) => [x + p[0] * k, y + p[1] * k]), frac, { color, width }); };
  const MIC = typeof Path2D !== 'undefined' ? new Path2D('M12 15a4 4 0 0 0 4-4V6a4 4 0 1 0-8 0v5a4 4 0 0 0 4 4Zm6-4h-2a4 4 0 0 1-8 0H6a6 6 0 0 0 5 5.91V20H8v2h8v-2h-3v-3.09A6 6 0 0 0 18 11Z') : null;
  // headline: Archivo 800, `hi` px (104 head / 84 head.sm), lh 1.02, -0.02em, line-mask reveal (yPercent 110 -> 0, .55 s power3.out)
  function headline(g0, str, hi, lo, maxW, maxLines) {
    const sz = R.fitSize(g0, str, 800, hi, lo, maxW, maxLines, -0.02), lines = R.wrap(g0, str, R.font(800, sz), maxW, -0.02).slice(0, maxLines + 1);
    return { sz, lines, h: lines.length * sz * 1.02 };
  }
  function drawHead(g, t, hd, x, top, tAt, color) {
    hd.lines.forEach((ln, k) => { const y = bA(top + k * hd.sz * 1.02, hd.sz, 1.02); R.reveal(g, t, tAt + k * 0.08, x, y, hd.sz, (g) => R.text(g, ln, x, y, R.font(800, hd.sz), color, { tracking: -0.02 })); });
  }
  const g0 = (api) => api.mk(1, 1).getContext('2d');
  // frame 0 is a finished composition (deck rule): in a scene that opens the film, entrances are pulled forward 1.25 s, easing back
  // to real time over 2.5 s (monotonic, so every motion still plays forward)
  const warp = (s) => (s.t0 <= 0.01 ? (t) => t + 1.25 * Math.max(0, 1 - (t - s.t0) / 2.5) : (t) => t);

  // ---------- the ten synthetic devices (body box: x 159, y 510, w 1602, bottom 871; header mono 24 soft, mb 18) ----------
  // each device: dv(g, t, t0, step, gr, B, gm) with t0 = step start + 0.5 (the original schedule() time)
  const split = (x) => String(x == null ? '' : x).split('|');
  const itemsOf = (st) => (st.items || []).map(txt);
  function header(g, st, gr, B) { const h = st.title ? txt(st.title) : ''; if (h) monoT(g, ell(g, h, MO(24), B.w, 0.14, true), B.x, bM(B.y, 24), 24, gr.soft); return h ? B.y + 31 + 18 : B.y; }
  const DV = {};
  DV.form = (g, t, t0, st, gr, B) => {
    let y = header(g, st, gr, B); const rows = itemsOf(st), btn = st.button ? txt(st.button) : '';
    const n = Math.min(rows.length, Math.max(0, Math.floor((B.b - y - (btn ? 22 + 61 : 0) + 14) / 80)));
    if (B.note && n < rows.length) B.note(`form shows ${n} of ${rows.length} rows`);
    for (let i = 0; i < n; i++) {
      const [lab, val] = split(rows[i]), ry = y + i * 80, u = E.p2o(fade(t, t0 + 0.2 + i * 0.18, 0.3));
      withA(g, u, (g) => { g.translate(0, (1 - u) * 14);
        g.strokeStyle = gr.soft; g.lineWidth = 2; R.rr(g, B.x + 1, ry + 1, B.w - 2, 64, 12); g.stroke();
        monoT(g, ell(g, lab, MO(22), 300, 0.14, true), B.x + 24, bM(ry + 2 + 12 + (40 - 28.6) / 2, 22), 22, gr.soft);
        const vu = fade(t, t0 + 0.45 + i * 0.18, 0.5), vx = B.x + 24 + 300 + 24, vs = ell(g, val || '', A(32), B.w - 372);
        if (vu > 0) clipX(g, vx, ry, (R.measure(g, vs, A(32)) + 4) * vu, 66, (g) => R.text(g, vs, vx, bA(ry + 2 + 12, 32, 1.25), A(32), gr.ink));
      });
    }
    if (btn) {
      const by = y + n * 80 + 8, bw = R.measure(g, btn, AB(700, 30)) + 68, u = fade(t, t0 + 0.5 + n * 0.18, 0.3), sc = 0.9 + 0.1 * E.p3o(u);
      withA(g, u, (g) => { g.translate(B.x + bw / 2, by + 30.5); g.scale(sc, sc); g.translate(-B.x - bw / 2, -by - 30.5);
        g.fillStyle = gr.accent; R.rr(g, B.x, by, bw, 61, 12); g.fill(); R.text(g, btn, B.x + 34, bA(by + 14, 30, 1.1), AB(700, 30), C.navy); });
    }
  };
  DV.queue = (g, t, t0, st, gr, B) => {
    let y = header(g, st, gr, B); const cols = split(st.columns || 'Reference|Subject|Status'), rows = itemsOf(st);
    const cx = [B.x + 20, B.x + 20 + 260 + 20], cr = B.x + B.w - 20, w1 = cr - 260 - 20 - cx[1];
    const cell = (g, arr, yy, f, col, colLast, up) => {
      const tr = up ? 0.14 : 0;
      if (arr[0] != null) R.text(g, ell(g, arr[0], f, 260, tr, up), cx[0], yy, f, col, { tracking: tr });
      if (arr[1] != null) R.text(g, ell(g, arr[1], f, arr.length > 2 ? w1 : cr - cx[1], tr, up), cx[1], yy, f, col, { tracking: tr });
      if (arr.length > 2) R.text(g, ell(g, arr[arr.length - 1], f, 260, tr, up), cr, yy, f, colLast, { align: 'right', tracking: tr });
    };
    cell(g, cols, bM(y + 14, 22), MO(22), gr.soft, gr.soft, true);
    g.fillStyle = gr.soft; g.fillRect(B.x, y + 14 + 29 + 14, B.w, 3); y += 60;
    const n = Math.min(rows.length, Math.max(0, Math.floor((B.b - y) / 63)));
    if (B.note && n < rows.length) B.note(`queue shows ${n} of ${rows.length} rows`);
    const hiA = fade(t, t0 + 0.4 + rows.length * 0.12, 0.4);
    for (let i = 0; i < n; i++) {
      const ry = y + i * 63, u = fade(t, t0 + 0.25 + i * 0.12, 0.32), e = E.p3o(u);
      withA(g, u, (g) => { g.translate((1 - e) * 30, 0);
        if (i === 0 && hiA > 0) withA(g, hiA, (g) => { g.fillStyle = gr.field; R.rr(g, B.x, ry, B.w, 61, 10); g.fill(); });
        cell(g, split(rows[i]), bA(ry + 14, 30, 1.1), A(30), gr.ink, gr.soft, false);
        g.fillStyle = gr.soft; g.fillRect(B.x, ry + 61, B.w, 2); });
    }
  };
  DV.document = (g, t, t0, st, gr, B) => {
    let y = header(g, st, gr, B); const lines = itemsOf(st); let k = 0;
    for (let i = 0; i < lines.length; i++) {
      const wl = R.wrap(g, lines[i], A(32), B.w); if (y + 12 + wl.length * 43.2 > B.b - (st.footer ? 50 : 0)) { if (B.note) B.note(`document shows ${i} of ${lines.length} paragraphs`); break; }
      const u = fade(t, t0 + 0.3 + i * 0.5, 0.55);
      if (u > 0) wl.forEach((ln, j) => { const ly = y + 6 + j * 43.2, lu = cl(u * wl.length - j); if (lu > 0) clipX(g, B.x - 2, ly, (R.measure(g, ln, A(32)) + 6) * lu, 44, (g) => R.text(g, ln, B.x, bA(ly, 32, 1.35), A(32), gr.ink)); });
      y += 12 + wl.length * 43.2; k++;
    }
    if (st.footer) withA(g, fade(t, Math.min(t0 + 0.5 + lines.length * 0.5, B.T1 - 0.6), 0.3), (g) => monoT(g, ell(g, txt(st.footer), MO(22), B.w, 0.14, true), B.x, bM(y + 20, 22), 22, gr.soft));
  };
  DV.list = (g, t, t0, st, gr, B) => {
    let y = header(g, st, gr, B); const items = itemsOf(st);
    let shown = 0;
    items.forEach((it, i) => {
      const wl = wrapN(g, it, A(36), B.w - 60, 2), rh = Math.max(40, wl.length * 39.2) + 24; if (y + rh > B.b + 6) { y = Infinity; return; }
      shown++;
      const tA = st.items[i] && st.items[i].cue != null ? R.cue(B.s, st.items[i].cue, null) : null, a0 = tA != null ? tA : t0 + 0.2 + i * 0.35;
      const u = fade(t, a0, 0.3), e = E.p2o(u), yy = y;
      withA(g, u, (g) => { g.translate(0, (1 - e) * 16);
        path40(g, 'tick', B.x, yy + rh / 2 - 20, 40, gr.accent, E.p2o(fade(t, a0 + 0.15, 0.35)), 4);
        const ty = yy + (rh - wl.length * 39.2) / 2; wl.forEach((ln, j) => R.text(g, ln, B.x + 60, bA(ty + j * 39.2, 36), A(36), gr.ink)); });
      y += rh;
    });
    if (B.note && shown < items.length) B.note(`list shows ${shown} of ${items.length} items`);
  };
  // meter value text (valueFormat): "auto" (default) hides it when the item labels already carry numbers ("1,602 of 1,868"), so
  // a ratio is never read as a score beside a count, and shows the two-decimal ratio otherwise; "ratio" 0.86, "percent" 86 %, "none"
  const meterFmt = (st, items) => { const f = String(st.valueFormat || 'auto').toLowerCase();
    return f === 'ratio' || f === 'percent' || f === 'none' ? f : items.some((x) => /\d/.test(x)) ? 'none' : 'ratio'; };
  DV.meter = (g, t, t0, st, gr, B) => {
    let y = header(g, st, gr, B); const items = itemsOf(st), vals = st.values || [], thr = st.heldBelow ?? 0.6, hl = st.heldLabel === false ? '' : txt(st.heldLabel || 'held for a person');
    const fmt = meterFmt(st, items), valW = fmt === 'none' ? 0 : 110;
    const n = Math.min(items.length, Math.max(0, Math.floor((B.b - y + 4) / 63)));
    if (B.note && n < items.length) B.note(`meter shows ${n} of ${items.length} rows`);
    // label column: 420 px (the original), widened up to 760 px for longer labels while the track keeps at least 300 px
    const anyHeld = hl && items.some((_, i) => vals[i] != null && cl(+vals[i]) < thr), chipMax = anyHeld ? R.measure(g, hl, MO(22), 0.14, true) + 36 : 0;
    const need = Math.max(0, ...items.slice(0, n).map((x) => R.measure(g, x, A(32)))) + 4;
    const lw = Math.round(cl(need, 420, Math.min(760, B.w - 24 - (valW ? 24 + valW : 0) - 24 - chipMax - 300)));
    for (let i = 0; i < n; i++) {
      const v = vals[i] == null ? null : cl(+vals[i]), ry = y + i * 63, held = v != null && v < thr && hl;
      const chipW = held ? R.measure(g, hl, MO(22), 0.14, true) + 36 : 0, trackW = B.w - lw - 24 - (valW ? 24 + valW : 0) - 24 - chipW, tx = B.x + lw + 24, cy = ry + 14 + 17.5;
      const vx = tx + trackW + (valW ? 24 + valW : 0);
      withA(g, fade(t, t0 + 0.2 + i * 0.4, 0.25), (g) => {
        R.text(g, ell(g, items[i], A(32), lw), B.x, bA(ry + 14, 32), A(32), gr.ink);
        g.fillStyle = gr.field; R.rr(g, tx, cy - 10, trackW, 20, 10); g.fill(); g.strokeStyle = gr.soft; g.lineWidth = 2; R.rr(g, tx + 1, cy - 9, trackW - 2, 18, 9); g.stroke();
        if (v != null) { const fu = v * E.p2o(fade(t, t0 + 0.3 + i * 0.4, 0.7)); if (fu > 0) { g.save(); R.rr(g, tx + 2, cy - 8, trackW - 4, 16, 8); g.clip(); g.fillStyle = gr.accent; g.fillRect(tx + 2, cy - 8, (trackW - 4) * fu, 16); g.restore(); }
          if (valW) withA(g, fade(t, t0 + 0.8 + i * 0.4, 0.2), (g) => R.text(g, fmt === 'percent' ? Math.round(v * 100) + '%' : v.toFixed(2), vx, bM(cy - 18.2, 28), MO(28), gr.ink, { align: 'right' })); }
        if (held) { const u = fade(t, t0 + 0.9 + i * 0.4, 0.3), cx = vx + 24;
          withA(g, u, (g) => { g.translate(-10 * (1 - u), 0); g.strokeStyle = gr.soft; g.lineWidth = 2; R.rr(g, cx + 1, cy - 20, chipW - 2, 40, 20); g.stroke(); monoT(g, hl, cx + 17, bM(cy - 14.3, 22), 22, gr.soft); }); }
      });
    }
  };
  DV.chart = (g, t, t0, st, gr, B) => {
    const y = header(g, st, gr, B), items = itemsOf(st), vals = st.values || [], n = Math.max(1, items.length);
    const gap = n > 6 ? 24 : 40, cw = (B.w - gap * (n - 1)) / n, top = y + 10, base = top + 290 - 44, maxH = 246;
    items.forEach((lab, i) => {
      const cx = B.x + i * (cw + gap) + cw / 2, bw = Math.min(260, cw * 0.7), v = vals[i] == null ? 0 : cl(+vals[i]), u = E.p3o(fade(t, t0 + 0.3 + i * 0.12, 0.6)), bh = maxH * v * u;
      if (bh > 0.5) { g.fillStyle = gr.accent; g.beginPath(); g.roundRect(cx - bw / 2, base - bh, bw, bh, [Math.min(10, bh), Math.min(10, bh), 0, 0]); g.fill(); }
      withA(g, fade(t, t0 + 0.35 + i * 0.12, 0.25), (g) => monoT(g, ell(g, lab, MO(22), cw + gap - 8, 0.14, true), cx, top + 290 - 4 - 7, 22, gr.soft, { align: 'center' }));
    });
  };
  const WAVE = (() => { const a = []; let x = 11; for (let i = 0; i < 56; i++) { x = (x * 9301 + 49297) % 233280; a.push(0.25 + 0.75 * (x / 233280)); } return a; })();
  DV.voice = (g, t, t0, st, gr, B) => {
    const y = header(g, st, gr, B), sx = B.w / 672, sy = 170 / 120;
    g.fillStyle = gr.accent;
    WAVE.forEach((h, i) => {
      // GSAP scaleY with transformOrigin "6px 60px" is relative to each bar's own box: origin y = (60 - 50h) + 60
      const a1 = t0 + 0.2 + i * 0.02, a2 = t0 + 1.7 + i * 0.015;
      let s = 0.08; if (t >= a1) s = 0.08 + 0.92 * E.p2o(fade(t, a1, 0.25)); if (t >= a2) s = 1 - 0.8 * (1 - (1 - fade(t, a2, 0.3)) ** 2);
      const oy = 120 - 50 * h, top = oy - 60 * s, hh = 100 * h * s;
      const rh = Math.max(0.5, hh * sy); g.beginPath(); g.roundRect(B.x + (i * 12 + 3) * sx, y + top * sy, 6 * sx, rh, { x: Math.min(3 * sx, 3 * sx), y: Math.min(rh / 2, 3 * sy * s) }); g.fill();
    });
    const tx = txt((st.items || [])[0]); if (!tx) return;
    const wl = wrapN(g, tx, A(34), B.w, 2), ty = y + 170 + 20, u = fade(t, t0 + 0.9, 1.4);
    const tot = wl.reduce((a, l) => a + R.measure(g, l, A(34)), 0); let left = tot * u;
    wl.forEach((ln, j) => { const lw = R.measure(g, ln, A(34)), show = Math.min(lw, left); left -= show; if (show > 0) clipX(g, B.x - 2, ty + j * 44.2, show + 4, 46, (g) => R.text(g, ln, B.x, bA(ty + j * 44.2, 34, 1.3), A(34), gr.ink)); });
  };
  DV.search = (g, t, t0, st, gr, B) => {
    let y = header(g, st, gr, B); const items = itemsOf(st), q = st.query ? txt(st.query) : items[0] || '', res = st.query ? items : items.slice(1);
    g.strokeStyle = gr.accent; g.lineWidth = 3; R.rr(g, B.x + 1.5, y + 1.5, B.w - 3, 79, 14); g.stroke();
    const qs = ell(g, q, A(34), B.w - 54), u = fade(t, t0 + 0.2, 0.8);
    if (u > 0) clipX(g, B.x + 27, y, (R.measure(g, qs, A(34)) + 4) * u, 82, (g) => R.text(g, qs, B.x + 27, bA(y + 19, 34, 1.3), A(34), gr.ink));
    y += 82 + 20;
    const n = Math.min(res.length, Math.max(0, Math.floor((B.b - y + 2) / 59)));
    if (B.note && n < res.length) B.note(`search shows ${n} of ${res.length} results`);
    for (let i = 0; i < n; i++) {
      const [l, r] = split(res[i]), ry = y + i * 59, a = fade(t, t0 + 1.1 + i * 0.14, 0.3);
      withA(g, a, (g) => { g.translate(0, (1 - E.p2o(a)) * 12);
        const rw = r ? Math.min(B.w * 0.45, R.measure(g, r, MO(24), 0.14, true)) : 0;
        R.text(g, ell(g, l, A(30), B.w - 16 - rw - 30), B.x + 8, bA(ry + 12, 30, 1.1), A(30), gr.ink);
        if (r) monoT(g, ell(g, r, MO(24), B.w * 0.45, 0.14, true), B.x + B.w - 8, bA(ry + 12, 30, 1.1) - 2, 24, gr.soft, { align: 'right' });
        g.fillStyle = gr.soft; g.fillRect(B.x, ry + 57, B.w, 2); });
    }
  };
  DV.timeline = (g, t, t0, st, gr, B) => {
    const y = header(g, st, gr, B) + 40, items = itemsOf(st), n = Math.max(1, items.length);
    const u = fade(t, t0 + 0.2, 1.2); g.fillStyle = gr.accent; g.fillRect(B.x, y + 40, B.w * u, 6);
    const lw = Math.min(300, B.w / n - 12);
    items.forEach((lab, i) => {
      const cx = B.x + B.w * (i + 0.5) / n, a = fade(t, t0 + 0.25 + 1.2 * (i + 0.5) / n, 0.3);
      withA(g, a, (g) => { g.translate(0, (1 - a) * 10);
        g.fillStyle = gr.accent; g.beginPath(); g.arc(cx, y + 24 + 3 + 13, 13, 0, Math.PI * 2); g.fill();
        wrapN(g, lab, A(28), lw, 3).forEach((ln, j) => R.text(g, ln, cx, bA(y + 69 + j * 35, 28, 1.25), A(28), gr.ink, { align: 'center' })); });
    });
  };
  DV.card = (g, t, t0, st, gr, B) => {
    let y = header(g, st, gr, B); const items = itemsOf(st);
    let shown = 0;
    items.forEach((it, i) => {
      const wl = wrapN(g, it, A(34), B.w, 2), rh = 16 + wl.length * 45.9 + 2; if (y + rh > B.b + 4) { y = Infinity; return; }
      shown++;
      const a = fade(t, t0 + 0.2 + i * 0.2, 0.3), yy = y;
      withA(g, a, (g) => { g.translate(0, (1 - E.p2o(a)) * 14); wl.forEach((ln, j) => R.text(g, ln, B.x, bA(yy + 8 + j * 45.9, 34, 1.35), A(34), gr.ink)); g.fillStyle = gr.soft; g.fillRect(B.x, yy + rh - 2, B.w, 2); });
      y += rh;
    });
    if (B.note && shown < items.length) B.note(`card shows ${shown} of ${items.length} items`);
  };

  // ---------- scene types ----------
  const S = {};
  const STEP_GROUNDS = ['light', 'navy'], STEP_WIPES = ['left', 'bottom', 'right', 'top'];
  // how: one opaque beat per step. Step i (> 0) wipes in on its cue (0.3 s power3.inOut, directions cycle left, bottom, right, top);
  // heading reveals at +0.15, the window frame enters at +0.25 (opacity, scale .94 -> 1, y 20 -> 0, .5 s power3.out, origin bottom
  // centre) and drifts to 1.03 from +0.75 until the next cue; the device runs from +0.5. The rail marks the current step on its cue.
  S.how = (L, s, api) => {
    const gm = g0(api), steps = (s.steps || []).slice(0, 8), n = steps.length, opt = R.opt();
    if ((s.steps || []).length > 8) warn(s, `how: ${s.steps.length} steps, 8 shown`);
    const grs = steps.map((st, i) => R.ground({ ground: st.ground || STEP_GROUNDS[i % 2] }));
    const gr0 = grs[0] || R.ground(s, 'light'); L.gr = gr0; s.__ground = gr0;
    const { T0, T1 } = voiceWin(s);
    // step start: explicit cue, else the compiled step time (the compiler resolves `steps[].cue` to `t`, 0.12 s early), else even spread
    const cueT = steps.map((st, i) => (st.cue != null ? R.cue(s, st.cue, null) : null) ?? (st.t != null ? st.t + 0.12 : at(s, null, i, n, 0.4)));
    const st0 = cueT.map((c, i) => (i === 0 ? s.t0 : c));
    for (let i = 1; i < n; i++) st0[i] = Math.max(st0[i], st0[i - 1] + 0.6);
    const heads = steps.map((st) => headline(gm, txt(st.heading || st.label || ''), 84, 60, 1680, 2));
    const stepTag = (st, i) => `step ${i + 1} (${txt(st.label || st.heading || '')}): `;
    const caps = steps.map((st, i) => (st.caption ? noting(s, stepTag(st, i) + 'caption ', () => wrapN(gm, txt(st.caption), A(36), 1500, 2)) : []));
    // window frame: x 120..1800, y 420..900; with burned captions on it moves up under the heading (44 px gap) and stops at y 772
    const geo = steps.map((st, i) => { if (!CAPS) return { Y: 420, Hd: 480 };
      const tb = 150 + heads[i].h + (caps[i].length ? 16 + caps[i].length * 46.8 : 0), Y = Math.round(Math.min(420, tb + 44)); return { Y, Hd: LIM - Y }; });
    // dry run of each device at its end state: whatever its box cannot hold, and every text it shortens, is reported (the device draws only what fits)
    steps.forEach((st, i) => { const { Y, Hd } = geo[i], tag = stepTag(st, i), B = { x: 159, y: Y + 93, w: 1602, b: Y + Hd - 29, s, T1, note: (m) => warn(s, tag + m) };
      noting(s, tag, () => { try { (DV[st.device] || DV.card)(gm, 1e9, 0, st, grs[i], B, gm); } catch (e) { /* drawing errors surface in the real frame */ }
        ell(gm, txt(st.screen || s.system || opt.name || st.label || ''), MO(24), 1680 - 120, 0.14, true); }); });
    const railLabels = steps.map((st, i) => [String(i + 1).padStart(2, '0'), txt(st.label || '')]);
    let railSz = 24; const railW = (sz) => railLabels.reduce((a, [nn, lb]) => a + R.measure(gm, nn, MO(sz), 0.14) + 10 + R.measure(gm, lb, MO(sz), 0.14, true) + 40, -40);
    while (railSz > 16 && railW(railSz) > 1800 - 440) railSz -= 2;
    const visibleIdx = (t) => { let k = 0; for (let i = 0; i < n; i++) if (t >= st0[i]) k = i; return k; };
    const wipeU = (t, i) => (i === 0 ? 1 : E.p3io(cl((t - st0[i]) / 0.3)));
    L.bgFn = (g, t) => { const k = visibleIdx(t), j = k > 0 && wipeU(t, k) < 1 ? k - 1 : k; g.fillStyle = (grs[j] || gr0).bg; g.fillRect(0, 0, W, H); };
    function drawStep(g, t, i) {
      const st = steps[i], gr = grs[i], ts = st0[i], hd = heads[i];
      drawHead(g, t, hd, 120, 150, ts + 0.15, gr.ink);
      let cy = 150 + hd.h + 16;
      caps[i].forEach((ln, k) => withA(g, fade(t, ts + 0.5, 0.3), (g) => R.text(g, ln, 120, bA(cy + k * 46.8, 36, 1.3), A(36), gr.soft)));
      // window frame
      const eu = fade(t, ts + 0.25, 0.5); if (eu <= 0) return;
      const e = E.p3o(eu), next = i < n - 1 ? st0[i + 1] : s.t1 + 0.4, du = cl((t - ts - 0.75) / Math.max(0.5, next - ts - 0.75));
      const sc = (0.94 + 0.06 * e) * (1 + 0.03 * du), X = 120, Wd = 1680, { Y, Hd } = geo[i], Yb = Y + Hd;
      g.save(); g.globalAlpha *= eu; g.translate(960, Yb + (1 - e) * 20); g.scale(sc, sc); g.translate(-960, -Yb);
      g.fillStyle = gr.bg; R.rr(g, X, Y, Wd, Hd, 22); g.fill(); g.fillStyle = gr.field; g.fill();
      g.save(); R.rr(g, X, Y, Wd, Hd, 22); g.clip();
      g.fillStyle = C.navy; g.fillRect(X, Y, Wd, 64 + 3);
      g.fillStyle = C.sky; g.beginPath(); g.arc(X + 3 + 28 + 9, Y + 3 + 32, 9, 0, Math.PI * 2); g.fill();
      const scr = txt(st.screen || s.system || opt.name || st.label || '');
      if (scr) monoT(g, ell(g, scr, MO(24), Wd - 120, 0.14, true), X + 3 + 28 + 18 + 18, bM(Y + 3 + 32 - 15.6, 24), 24, C.white);
      const B = { x: X + 3 + 36, y: Y + 3 + 64 + 26, w: Wd - 6 - 72, b: Y + Hd - 3 - 26, s, T1 };
      (DV[st.device] || DV.card)(g, t, ts + 0.5, st, gr, B, gm);
      g.restore();
      g.strokeStyle = gr.soft; g.lineWidth = 3; R.rr(g, X + 1.5, Y + 1.5, Wd - 3, Hd - 3, 21); g.stroke();
      g.restore();
    }
    const TW = warp(s);
    api.addFn(L, s.t0, (g, t0w) => { const t = TW(t0w);
      if (!n) return;
      const k = visibleIdx(t), wu = wipeU(t, k), prev = k > 0 && wu < 1 ? k - 1 : -1;
      if (prev >= 0) drawStep(g, t, prev);
      if (prev >= 0) {
        const dir = steps[k].wipe || STEP_WIPES[k % 4];
        g.save(); g.beginPath();
        if (dir === 'left') g.rect(0, 0, W * wu, H); else if (dir === 'right') g.rect(W * (1 - wu), 0, W * wu, H);
        else if (dir === 'top') g.rect(0, 0, W, H * wu); else g.rect(0, H * (1 - wu), W, H * wu);
        g.clip(); g.fillStyle = grs[k].bg; g.fillRect(0, 0, W, H); drawStep(g, t, k); g.restore();
      } else drawStep(g, t, k);
      // ground swaps (lock-up, rail and label colours) at the middle of the wipe
      const sw = prev >= 0 && t < st0[k] + 0.15 ? prev : k, gr = grs[sw]; s.__ground = gr;
      // step rail at (440, 100): mono 24, "01" in accent, inactive steps at .45 once the first step's cue has passed
      if (t >= s.t0 + 0.3) {
        let cur = -1; for (let i = 0; i < n; i++) if (t >= cueT[i] && (i === 0 || t >= st0[i])) cur = i;
        let x = 440; const y = bM(100, railSz);
        railLabels.forEach(([nn, lb], i) => { g.save(); g.globalAlpha = cur < 0 || cur === i ? 1 : 0.45;
          x += R.text(g, nn, x, y, MO(railSz), gr.accent, { tracking: 0.14 }) + 10; x += R.text(g, lb, x, y, MO(railSz), gr.soft, { upper: true, tracking: 0.14 }) + 40; g.restore(); });
      }
    });
  };

  // ai: headline; two columns 1fr / 680 px, gap 60, from 50 px under it. Points 40 px with a 40 px sparkle that draws on (enter x -24,
  // .4 s power3.out, on cue); the assurance card (border 3, radius 22, padding 30×32) rises 24 px on assuranceCue; each row's track
  // fills (.5 s power2.out) then its tick draws (+.45, .3 s); the held chip fades in on heldCue.
  S.ai = (L, s, api) => {
    const gr = groundPlain(L, s, 'navy'), gm = g0(api);
    const pts = (s.points || []).map(txt).filter(Boolean), asr = s.assurance === false ? [] : (s.assurance || []).map((a) => ({ label: txt(a), cue: a && a.cue }));
    const title = s.assuranceTitle ? txt(s.assuranceTitle) : '', held = s.held ? txt(s.held) : '';
    const card = !!(title || asr.length || held), colW = card ? 940 : 1680;
    const hd = headline(gm, txt(s.headline || s.title || ''), 104, 72, 1680, 2), tHead = R.cue(s, s.headlineCue, s.t0 + 0.2);
    const top = 150 + hd.h + 50, N = pts.length + asr.length + 1;
    const pl = pts.map((p) => R.wrap(gm, p, A(40), colW - 62)), pt = (s.points || []).map((p, i) => at(s, p && p.cue, i, N, 0.8));
    const tCard = s.assuranceCue != null ? R.cue(s, s.assuranceCue, at(s, null, pts.length, N, 0.8)) : at(s, null, pts.length, N, 0.8);
    const rows = asr.map((a, i) => ({ ...a, lines: noting(s, 'assurance row ', () => wrapN(gm, a.label, A(28), 400, 3)), t: a.cue != null ? R.cue(s, a.cue, tCard + 0.4 + i * 0.6) : tCard + 0.4 + i * 0.6 }));
    const heldL = held ? R.wrap(gm, held.toUpperCase(), MO(22), 600 - 36, 0.14) : [], tHeld = R.cue(s, s.heldCue, tCard + 0.6 + asr.length * 0.6);
    const rowH = rows.map((r) => 24 + Math.max(34, r.lines.length * 30.5));
    const heldW = heldL.length ? (heldL.length > 1 ? 600 : Math.min(600, R.measure(gm, heldL[0], MO(22), 0.14) + 36)) : 0, heldH = heldL.length * 28.6 + 16;
    const cardH = 30 + (title ? 51 : 0) + rowH.reduce((a, b) => a + b, 0) + (held ? 20 + heldH : 0) + 30 + 6;
    if (title) noting(s, 'assurance title ', () => ell(gm, title, MO(24), 616, 0.14, true));
    const ptsBottom = top + pl.reduce((a, l) => a + 24 + l.length * 50, 0) - 24;
    if (ptsBottom > LIM + 4) warn(s, `ai: the points reach y ${Math.round(ptsBottom)}, below ${LIM}${CAPS ? ' where the burned captions start' : ''}; shorten them or use fewer`);
    if (card && Math.max(150, Math.min(top, LIM - cardH)) + cardH > LIM + 4) warn(s, `ai: the assurance card is ${Math.round(cardH)} px tall and runs past y ${LIM}; use fewer or shorter rows`);
    const TW = warp(s);
    api.addFn(L, s.t0, (g, t0w) => { const t = TW(t0w);
      drawHead(g, t, hd, 120, 150, tHead, gr.ink);
      let y = top;
      pl.forEach((lines, i) => {
        const u = fade(t, pt[i], 0.4), e = E.p3o(u), yy = y;
        withA(g, u, (g) => { g.translate(-24 * (1 - e), 0); path40(g, 'sparkle', 120, yy + 16, 40, gr.accent, E.p2o(fade(t, pt[i] + 0.05, 0.4)), 3);
          lines.forEach((ln, j) => R.text(g, ln, 182, bA(yy + 12 + j * 50, 40, 1.25), A(40), gr.ink)); });
        y += 24 + lines.length * 50;
      });
      if (!card) return;
      const cu = fade(t, tCard, 0.45); if (cu <= 0) return;
      const X = 1120, Y = Math.max(150, Math.min(top, LIM - cardH));
      withA(g, cu, (g) => {
        g.translate(0, 24 * (1 - E.p3o(cu)));
        g.fillStyle = gr.field; R.rr(g, X, Y, 680, cardH, 22); g.fill(); g.strokeStyle = gr.soft; g.lineWidth = 3; R.rr(g, X + 1.5, Y + 1.5, 677, cardH - 3, 21); g.stroke();
        let yy = Y + 3 + 30;
        if (title) { monoT(g, ell(g, title, MO(24), 616, 0.14, true), X + 35, bM(yy, 24), 24, gr.soft); yy += 51; }
        rows.forEach((r, i) => {
          const h = rowH[i], cy = yy + h / 2, tx = X + 35;
          g.fillStyle = gr.field; R.rr(g, tx, cy - 10, 150, 20, 10); g.fill(); g.strokeStyle = gr.soft; g.lineWidth = 2; R.rr(g, tx + 1, cy - 9, 148, 18, 9); g.stroke();
          const fu = E.p2o(fade(t, r.t, 0.5)); if (fu > 0) { g.save(); R.rr(g, tx + 2, cy - 8, 146, 16, 8); g.clip(); g.fillStyle = gr.accent; g.fillRect(tx + 2, cy - 8, 146 * fu, 16); g.restore(); }
          const lh = r.lines.length * 30.5; r.lines.forEach((ln, j) => R.text(g, ln, tx + 168, bA(cy - lh / 2 + j * 30.5, 28), A(28), gr.ink));
          path40(g, 'tick', X + 680 - 3 - 32 - 34, cy - 17, 34, gr.accent, E.p2o(fade(t, r.t + 0.45, 0.3)), 4);
          yy += h;
        });
        if (held) withA(g, fade(t, tHeld, 0.35), (g) => { const hy = yy + 20;
          g.strokeStyle = gr.soft; g.lineWidth = 2; R.rr(g, X + 36, hy + 1, heldW - 2, heldH - 2, 18); g.stroke();
          heldL.forEach((ln, j) => monoT(g, ln, X + 35 + 18, bM(hy + 8 + j * 28.6, 22, 1.3), 22, gr.soft)); });
      });
    });
  };

  // integrations: headline, 34 px soft caption at +.7, then the hub (520 px tall, 40 px under the caption): dashed source box at x 120
  // (400 wide, 4 px dash, radius 22) scaling .9 -> 1 at +.9; one cubic per system M0 260 C300 260, 400 y, 1000 y in a 1000×520 box
  // stretched over x 550..1110 (stroke 3, drawn on .5 s power2.out on the system's cue; solid as drawn); rows at x 1120 (680×74,
  // radius 16, Archivo 600 32) slide in x 20 -> 0 at +.3, with a mono chip: LIVE (accent), SIMULATED, PLANNED or LATER.
  const MODE = (m) => { m = String(m || '').toLowerCase(); return m === 'live' ? 'live' : m === 'planned' ? 'planned' : (m === 'later' || m === 'not-needed-for-demo') ? 'later' : 'simulated'; };
  S.integrations = (L, s, api) => {
    const gr = groundPlain(L, s, 'light'), gm = g0(api), opt = R.opt();
    const sys = (s.systems || []).slice(0, 6), n = sys.length;
    if ((s.systems || []).length > 6) warn(s, `integrations: ${s.systems.length} systems, 6 shown (${s.systems.slice(6).map(txt).join(', ')} not shown)`);
    const hd = headline(gm, txt(s.headline || s.title || ''), 104, 72, 1680, 2), tHead = R.cue(s, s.headlineCue, s.t0 + 0.2);
    const cap = s.caption ? noting(s, 'caption ', () => wrapN(gm, txt(s.caption), A(34), 1500, 2)) : [];
    // the hub is 520 px tall; with burned captions on it shrinks to end at y 772 (rows scale down when a slot is under 80 px)
    const capTop = 150 + hd.h + 16, fanMin = capTop + (cap.length ? cap.length * 44.2 : 0) + 40;
    const HUB = CAPS ? Math.round(cl(LIM - fanMin, 300, 520)) : 520, fanTop = Math.min(fanMin, LIM - HUB + 4), hc = HUB / 2;
    if (Math.min(1, (HUB / Math.max(1, sys.length) - 6) / 74) < 0.8) warn(s, `integrations: ${sys.length} systems in a ${HUB} px hub, rows drawn at ${Math.round(100 * Math.min(1, (HUB / Math.max(1, sys.length) - 6) / 74))}% size (use fewer systems or a shorter headline / caption)`);
    if (CAPS && fanTop + HUB > LIM + 8) warn(s, `integrations: the headline and caption leave ${Math.round(LIM - fanMin)} px for the systems; the last rows meet the burned captions (shorten the headline or caption)`);
    noting(s, 'integrations ', () => { sys.forEach((x) => ell(gm, txt(x), AB(600, 32), 1800 - 3 - 24 - (R.measure(gm, MODE(x.mode).toUpperCase(), MO(26), 0.14) + 42) - 1144 - 20)); });
    const src = s.source || {}, srcName = txt(src.name || opt.shortName || opt.name || ''), srcKind = txt(src.kind || (srcName ? 'system' : ''));
    const tSys = sys.map((x, i) => at(s, x && x.cue, i, n, 1.6)), tCap = R.cue(s, s.captionCue, s.t0 + 0.7);
    const slot = HUB / Math.max(1, n), rk = Math.min(1, (slot - 6) / 74);
    const TW = warp(s);
    api.addFn(L, s.t0, (g, t0w) => { const t = TW(t0w);
      drawHead(g, t, hd, 120, 150, tHead, gr.ink);
      withA(g, fade(t, tCap, 0.3), (g) => cap.forEach((ln, k) => R.text(g, ln, 120, bA(capTop + k * 44.2, 34, 1.3), A(34), gr.soft)));
      if (srcName || srcKind) {
        const bh = 145, by = fanTop + hc - bh / 2, u = fade(t, s.t0 + 0.9, 0.4), sc = 0.9 + 0.1 * E.p3o(u);
        withA(g, u, (g) => { g.translate(320, by + bh / 2); g.scale(sc, sc); g.translate(-320, -by - bh / 2);
          g.strokeStyle = gr.soft; g.lineWidth = 4; g.setLineDash([12, 8]); R.rr(g, 122, by + 2, 396, bh - 4, 20); g.stroke(); g.setLineDash([]);
          if (srcKind) monoT(g, ell(g, srcKind, MO(22), 336, 0.14, true), 148, bM(by + 30, 22), 22, gr.soft);
          if (srcName) R.text(g, ell(g, srcName, AB(700, 40), 336), 148, bA(by + 30 + 28.6 + 10, 40, 1.15), AB(700, 40), gr.ink); });
      }
      sys.forEach((x, i) => {
        const yy = HUB * (i + 0.5) / n, X = (v) => 550 + v * 0.56;
        R.drawPath(g, { cubic: [[X(0), fanTop + hc], [X(300), fanTop + hc], [X(400), fanTop + yy], [X(1000), fanTop + yy]] }, E.p2o(fade(t, tSys[i], 0.5)), { color: gr.accent, width: 3 });
        const u = fade(t, tSys[i] + 0.3, 0.35), ry = fanTop + slot * (i + 0.5) - 37, m = MODE(x.mode), lab = m.toUpperCase();
        withA(g, u, (g) => { g.translate(20 * (1 - E.p3o(u)), 0); if (rk < 1) { g.translate(1120, ry + 37); g.scale(rk, rk); g.translate(-1120, -ry - 37); }
          g.strokeStyle = gr.soft; g.lineWidth = 3; R.rr(g, 1121.5, ry + 1.5, 677, 71, 15); g.stroke();
          const cw = R.measure(g, lab, MO(26), 0.14) + 42, chipC = m === 'live' ? gr.accent : gr.soft, cx = 1800 - 3 - 24 - cw;
          R.text(g, ell(g, txt(x), AB(600, 32), cx - 1144 - 20), 1144, bA(ry + 37 - 17.4, 32), AB(600, 32), gr.ink);
          g.strokeStyle = chipC; g.lineWidth = 3; R.rr(g, cx + 1.5, ry + 11 + 1.5, cw - 3, 49, 24.5); g.stroke();
          monoT(g, lab, cx + 21, bM(ry + 11 + 3 + 6 + (33.8 - 33.8) / 2, 26), 26, chipC); });
      });
    });
  };

  // try: forced navy (light in the light theme). Headline; items 42 px after a 48×6 accent dash (enter x -20, dash grows at +.1);
  // URL mono 30 accent 44 px under the items; mic icon + team line 34 px soft; a second 64 px signature fades in at the top right at
  // the end of the narration. The headline wraps short of that signature, so the two never collide.
  S.try = (L, s, api) => {
    const gr = groundPlain(L, s, 'navy'), gm = g0(api), opt = R.opt();
    const sig2 = opt.signature !== false && s.signature !== false && s.signature2 !== false, sigW = 64 * 275 / 77;
    const hd = headline(gm, txt(s.headline || s.title || ''), 104, 64, sig2 ? 1680 - sigW - 48 : 1680, 2), tHead = R.cue(s, s.headlineCue, s.t0 + 0.2);
    const items = noting(s, 'try item ', () => (s.items || []).map((x) => ({ lines: wrapN(gm, txt(x), A(42), 1680 - 72, 2), cue: x && x.cue }))), n = items.length + 2;
    const url = s.url ? txt(s.url) : '', team = txt(s.team || s.atlas || ''), teamL = team ? noting(s, 'team ', () => wrapN(gm, team, A(34), 1400 - 60, 3)) : [];
    if (url) noting(s, 'url ', () => ell(gm, url, MO(30), 1680, 0.14, true));
    // gaps (headline 50, items 22, url 44, team 30); with burned captions on they tighten so the block ends above y 772
    const GP = { top: 50, item: 22, url: 44, team: 30 };
    const blockEnd = () => { let y = 150 + hd.h + GP.top; items.forEach((it) => { y += it.lines.length * 52.5 + GP.item; }); if (items.length) y -= GP.item;
      if (url) y += GP.url + 39; if (teamL.length) y += GP.team + teamL.length * 44.2; return y; };
    if (CAPS && blockEnd() > LIM) { Object.assign(GP, { top: 28, item: 10, url: 24, team: 16 }); if (blockEnd() > LIM) warn(s, `try: the content ends at y ${Math.round(blockEnd())}, under the burned captions (from ${LIM}); use fewer or shorter items`); }
    const ti = items.map((x, i) => at(s, x.cue, i, n, 1.0)), tUrl = at(s, s.urlCue, items.length, n, 1.0), tTeam = at(s, s.teamCue ?? s.atlasCue, items.length + 1, n, 1.0);
    const tSig = (s.voice ? s.voice.t1 : s.t1 - 2) - 0.4;
    const TW = warp(s);
    api.addFn(L, s.t0, (g, t0w) => { const t = TW(t0w);
      drawHead(g, t, hd, 120, 150, tHead, gr.ink);
      let y = 150 + hd.h + GP.top;
      items.forEach((it, i) => {
        const h = it.lines.length * 52.5, u = fade(t, ti[i], 0.35), yy = y;
        withA(g, u, (g) => { g.translate(-20 * (1 - E.p3o(u)), 0); g.fillStyle = gr.accent; g.fillRect(120, yy + h / 2 - 3, 48 * cl((t - ti[i] - 0.1) / 0.3), 6);
          it.lines.forEach((ln, j) => R.text(g, ln, 192, bA(yy + j * 52.5, 42, 1.25), A(42), gr.ink)); });
        y += h + GP.item;
      });
      if (items.length) y -= GP.item;
      if (url) { const yy = y + GP.url; withA(g, fade(t, tUrl, 0.35), (g) => monoT(g, ell(g, url, MO(30), 1680, 0.14, true), 120, bM(yy, 30), 30, gr.accent)); y = yy + 39; }
      if (teamL.length) {
        const yy = y + GP.team, th = teamL.length * 44.2, u = fade(t, tTeam, 0.4);
        withA(g, u, (g) => { g.translate(0, 16 * (1 - E.p2o(u)));
          if (MIC) { g.save(); g.translate(120, yy + th / 2 - 20); g.scale(40 / 24, 40 / 24); g.fillStyle = gr.accent; g.fill(MIC); g.restore(); }
          teamL.forEach((ln, j) => R.text(g, ln, 180, bA(yy + j * 44.2, 34, 1.3), A(34), gr.soft)); });
      }
      // second signature through the base kit's R.signature (white PNG on dark grounds, solid navy mark on light ones), right-aligned at 1800
      if (sig2) { const im = api.img(gr.dark ? SIG_W : SIG_D); if (im) withA(g, fade(t, tSig, 0.5), (g) => { const w = 64 * (im.naturalWidth || 275) / (im.naturalHeight || 77);
        if (R.signature) R.signature(g, api, gr, 1800 - w, 150, 64); else g.drawImage(im, 1800 - w, 150, w, 64); }); }
    });
  };
  K.addScenes(S);

  // ---------- Budget 2027 NARRATION band (kit_options.caption_style = "band") ----------
  // full width, bottom; 3 px #00B6ED top border; fill #EAF6FE on light grounds, rgba(0,182,237,.12) on navy; padding 22/96/26;
  // "NARRATION" Archivo 700 20 .16em caps in #0077CD (#00B6ED on navy), 8 px under it the text, 25 px up to 420 characters, 22 to 560,
  // 20 to 700, else 18 (max 110ch, 7 lines). The band fades in over .6 s after .2 s. Narration is shown a sentence group at a time
  // as it is spoken, so a long scene never fills the frame.
  function bandChunks(s) {
    if (s.__band) return s.__band;
    const ws = (s.words || []).filter((w) => w && w.w), out = []; let cur = [];
    const len = (a) => a.reduce((x, w) => x + w.w.length + 1, 0);
    ws.forEach((w, i) => { cur.push(w); const L = len(cur), end = /[.!?…]["'”’)]*$/.test(w.w), comma = /[,;:—]$/.test(w.w);
      if ((end && L > 120) || (comma && L > 200) || L > 240 || i === ws.length - 1) { out.push({ t: cur[0].s, text: cur.map((x) => x.w).join(' ') }); cur = []; } });
    return (s.__band = out);
  }
  const baseChrome = K.chrome;
  K.chrome = function (g, t, i, u, api) {
    const s = api.SC[i], ch = BAND && s && s.band !== false ? bandChunks(s) : [];
    if (!ch.length) return baseChrome.call(this, g, t, i, u, api);
    // band on: the band carries the scene label and replaces the progress rail (no double label, no rail on the band's top border)
    const a2 = Object.create(api), sc = api.SC.slice(); sc[i] = Object.assign(Object.create(s), { label: null, eyebrowRight: null, rail: false }); a2.SC = sc;
    baseChrome.call(this, g, t, i, u, a2);
    let c = ch[0]; for (const x of ch) if (t >= x.t - 0.1) c = x;
    const a = cl((t - s.t0 - 0.2) / 0.6); if (a <= 0) return;
    const gr = s.__ground || R.ground(s, 'navy'), n = c.text.length, sz = n <= 420 ? 25 : n <= 560 ? 22 : n <= 700 ? 20 : 18, f = A(sz), lh = sz * 1.45;
    g.font = f; const maxW = Math.min(W - 192, g.measureText('0').width * 110), lines = R.wrap(g, c.text, f, maxW).slice(0, 7);
    const h = Math.max(150, 22 + 24 + 8 + lines.length * lh + 26), y = H - h;
    g.save(); g.globalAlpha = a;
    g.fillStyle = gr.bg; g.fillRect(0, y, W, h);
    g.fillStyle = gr.dark ? 'rgba(0,182,237,0.12)' : C.light; g.fillRect(0, y, W, h);
    g.fillStyle = C.sky; g.fillRect(0, y, W, 3);
    R.text(g, 'NARRATION', 96, y + 22 + 20, AB(700, 20), gr.dark ? C.sky : C.mid, { tracking: 0.16 });
    const label = s.label || s.eyebrowRight; if (label) R.text(g, label, W - 96, y + 22 + 20, MO(20), gr.dark ? C.pale : C.mid, { align: 'right', upper: true, tracking: 0.14 });
    lines.forEach((ln, k) => R.text(g, ln, 96, y + 22 + 24 + 8 + k * lh + sz * 1.05, f, gr.dark ? C.white : C.navy));
    g.restore();
  };
})();
