/* STYLE: glass — Apple-keynote launch look.
 * Ground F5F5F7 with large soft colour fields that change per section. Frosted glass squircles with a
 * bright 1 px edge carry the type. Inter 800, tracking -0.04em. One or two system accents per scene.
 * Motion: springs on width and height separately (width leads, height follows 80 ms later); the lyric
 * card grows word by word as each word is sung. Fields drift to new spots on downbeats.
 * Frost is faked from a cached 1/10-scale copy of the field layer, blurred, then whitened.
 */
(function () {
  const SAFE = 96, D = 'Inter', U = 'Inter';
  const INK = '#1D1D1F', INK2 = '#6E6E73', GROUND = '#F5F5F7';
  // system accents (Apple light-mode system colours); text accents are the darker AA variants
  const C = { blue: '#0A84FF', green: '#30D158', orange: '#FF9F0A', yellow: '#FFD60A', pink: '#FF375F', teal: '#64D2FF', red: '#FF453A' };
  const TXT = { blue: '#0062CC', green: '#1E7A35', orange: '#B83A00', pink: '#C8102E', teal: '#00668A' };
  // a scene palette: colour fields + the one text accent
  const PAL = {
    title:  { f: ['orange', 'yellow', 'pink'], a: 'orange', amt: 0.55 },
    verse:  { f: ['yellow', 'orange', 'teal'], a: 'orange', amt: 0.5 },
    pre:    { f: ['pink', 'orange', 'yellow'], a: 'pink', amt: 0.6 },
    chorus: { f: ['blue', 'green', 'teal'], a: 'blue', amt: 1.0 },
    call:   { f: ['orange', 'pink', 'yellow'], a: 'orange', amt: 0.65 },
    fact:   { f: ['teal', 'green', 'yellow'], a: 'teal', amt: 0.55 },
    facts:  { f: ['green', 'yellow', 'teal'], a: 'green', amt: 0.6 },
    bridge: { f: ['green', 'teal', 'yellow'], a: 'green', amt: 0.6 },
    outro:  { f: ['orange', 'blue', 'yellow'], a: 'blue', amt: 0.8 },
    cta:    { f: ['blue', 'teal', 'orange'], a: 'blue', amt: 0.7 },
  };
  const palOf = (cue) => !cue ? PAL.title : cue.type === 'lyric' ? (PAL[cue.section] || PAL.verse) : (PAL[cue.type] || PAL.verse);
  const HERO = M.keyTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const tr = -0.04;
  const normT = (x) => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  function isDateFact(cue) {
    const cta = (window.TIMELINE.cues || []).find((q) => q.type === 'cta' && q.date);
    if (!cta || !cue.big) return false;
    const b = normT(cue.big), d = normT(cta.date);
    return b.length >= 3 && d.length >= 3 && (d.includes(b) || b.includes(d));
  }

  // ---------- geometry ----------
  // continuous-curvature corner (squircle-ish): curve starts 1.45 r from the corner
  function sq(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2 / 1.45, h / 2 / 1.45)); const a = r * 1.45, k = a * 0.36;
    g.beginPath();
    g.moveTo(x + a, y); g.lineTo(x + w - a, y);
    g.bezierCurveTo(x + w - k, y, x + w, y + k, x + w, y + a);
    g.lineTo(x + w, y + h - a);
    g.bezierCurveTo(x + w, y + h - k, x + w - k, y + h, x + w - a, y + h);
    g.lineTo(x + a, y + h);
    g.bezierCurveTo(x + k, y + h, x, y + h - k, x, y + h - a);
    g.lineTo(x, y + a);
    g.bezierCurveTo(x, y + k, x + k, y, x + a, y);
    g.closePath();
  }

  // ---------- colour fields ----------
  const lo = document.createElement('canvas'); lo.width = 192; lo.height = 108; const lg = lo.getContext('2d');
  const fr = document.createElement('canvas'); fr.width = 192; fr.height = 108; const fg = fr.getContext('2d');
  // base slots for the three fields (fractions of the frame), radius as fraction of W
  const SLOT = [[0.18, 0.3, 0.42], [0.82, 0.72, 0.4], [0.62, 0.12, 0.28]];
  function fieldPos(M, slot, k, chorus) {
    const r = M.rng(k * 31 + slot * 7 + 11);
    const amp = chorus ? 0.16 : 0.09;
    return [SLOT[slot][0] + (r() - 0.5) * amp * 2, SLOT[slot][1] + (r() - 0.5) * amp * 2];
  }
  function fields(g, c, s, pal, alpha) {
    const { M, t, W, H } = c, Dn = M.A.downbeats, i = M.lastOf(Dn, t);
    const chorus = pal === PAL.chorus || pal === PAL.outro;
    for (let slot = 0; slot < 3; slot++) {
      // sum of springs over the last few downbeat moves (closed form, continuous)
      let p = fieldPos(M, slot, Math.max(0, i - 3), chorus);
      for (let k = Math.max(0, i - 2); k <= i; k++) {
        const q = fieldPos(M, slot, k, chorus), a = M.spring(t - Dn[k], 0.9, 0.9);
        p = [p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a];
      }
      const col = C[pal.f[slot]], br = chorus ? 1 + 0.06 * c.beat : 1;
      const R = SLOT[slot][2] * W * br * s, x = p[0] * W * s, y = p[1] * H * s;
      const gr = g.createRadialGradient(x, y, 0, x, y, R);
      const A = pal.amt * alpha * (slot === 2 ? 0.7 : 1);
      gr.addColorStop(0, M.hex(col, A)); gr.addColorStop(0.55, M.hex(col, A * 0.45)); gr.addColorStop(1, M.hex(col, 0));
      g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2);
    }
  }
  const MAIN = () => (window.TIMELINE.cues || []).filter((q) => q.type !== 'caption').sort((a, b) => a.t0 - b.t0);
  let mainCues = null;
  // frame 0 is a finished composition: the first main cue, if it starts within PRE s, is drawn already settled from t = 0
  const PRE = 1.5, PRELUDE = {};
  const firstMain = () => (mainCues = mainCues || MAIN())[0];
  const preShift = (cue) => (cue === firstMain() && cue.t0 < PRE ? 1.2 + cue.t0 : 0);
  // a title for the end card / prelude when the content gives none: the video title, else its main title cue
  function mainTitle() {
    const TL = window.TIMELINE; if (TL.title && String(TL.title).trim()) return String(TL.title).trim();
    const ts = (TL.cues || []).filter((q) => q.type === 'title' && q.text && q.text.trim());
    ts.sort((a, b) => b.text.split(/\s+/).length - a.text.split(/\s+/).length);
    return ts.length ? ts[0].text.trim() : '';
  }
  function paintFields(g, c, s) {
    mainCues = mainCues || MAIN();
    const t = c.t; let k = 0; mainCues.forEach((q, i) => { if (q.t0 <= t) k = i; });
    const cur = palOf(mainCues[k]), prev = k > 0 ? palOf(mainCues[k - 1]) : cur;
    // scene change: old fields clear to the bare ground on the cut, new ones bloom in (never mix hues)
    if (prev === cur || k === 0) { fields(g, c, s, cur, 1); return; }
    const t0 = mainCues[k].t0, M = c.M;
    const pout = M.ease.inCubic(M.map(t, t0 - 0.2, t0 + 0.05)), pin = M.ease.outCubic(M.map(t, t0 + 0.02, t0 + 0.7));
    if (pout < 1) fields(g, c, s, prev, 1 - pout);
    if (pin > 0) fields(g, c, s, cur, pin);
  }

  // frosted panel: blurred field copy, whitened, 1 px bright edge + faint outer hairline
  function glass(g, c, x, y, w, h, r, o = {}) {
    if (w < 2 || h < 2) return;
    const tint = o.tint ?? 0.58, a = o.alpha ?? 1;
    g.save(); g.globalAlpha = a;
    g.shadowColor = 'rgba(30,30,40,0.08)'; g.shadowBlur = 60; g.shadowOffsetY = 24;
    sq(g, x, y, w, h, r); g.fillStyle = GROUND; g.fill();
    g.shadowColor = 'transparent';
    g.save(); sq(g, x, y, w, h, r); g.clip();
    g.imageSmoothingEnabled = true; g.drawImage(fr, 0, 0, c.W, c.H);
    g.fillStyle = `rgba(255,255,255,${tint})`; g.fillRect(x, y, w, h);
    g.restore();
    sq(g, x + 0.5, y + 0.5, w - 1, h - 1, r); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,0.07)'; g.stroke();
    sq(g, x + 1.5, y + 1.5, w - 3, h - 3, r - 1); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.stroke();
    g.restore();
  }
  // solid accent pill with white label
  function pill(g, c, str, x, y, colKey, p = 1, o = {}) {
    const { M } = c, size = o.size || 30;
    const tw = M.measure(g, str, { size, family: U, weight: 700, tracking: 0.01 });
    const w = (tw + size * 1.6) * M.clamp(p), h = size * 1.9 * M.clamp(p * 1.4);
    if (w < 4 || h < 4) return tw + size * 1.6;
    g.save(); sq(g, x, y - h / 2, w, h, h / 2); g.fillStyle = o.fill || C[colKey]; g.fill(); g.clip();
    M.text(g, str, x + size * 0.8, y + size * 0.36, { size, family: U, weight: 700, tracking: 0.01, color: o.color || '#FFFFFF' });
    g.restore();
    return tw + size * 1.6;
  }
  const W1 = (M, lt) => M.spring(lt, 0.8, 2.4);          // width spring (leads)
  const H1 = (M, lt) => M.spring(lt - 0.08, 0.86, 2.0);  // height spring (follows)
  const outP = (M, lt, dur, d = 0.24) => M.ease.inExpo(M.map(lt, dur - d, dur));
  const captionAt = (t) => (window.TIMELINE.cues || []).some((q) => q.type === 'caption' && t >= q.t0 - 0.4 && t < q.t1 + 0.2);

  // blurred, rising word (masked to a rect)
  function word(g, M, str, x, y, lt, o) {
    if (lt < 0) return;
    const p = M.sp(lt, 'snappy'), a = M.clamp(p * 1.6) * (o.alpha ?? 1);
    if (a <= 0.01) return;
    g.save(); g.globalAlpha = a;
    const b = (1 - M.clamp(p)) * 10; if (b > 0.4) g.filter = `blur(${b.toFixed(1)}px)`;
    M.text(g, str, x, y + (1 - p) * o.size * 0.22, { size: o.size, family: D, weight: 800, tracking: tr, color: o.color });
    g.restore();
  }

  // M.letters per word with a real word gap (tight tracking eats Inter's space)
  const GAP = 0.24;
  // M.letters adds tracking twice per glyph, so pass half and measure the way it draws
  const lw = (g, M, w, o) => { let a = 0; for (const ch of w) a += M.measure(g, ch, o) + (o.tracking || 0) * o.size; return a; };
  function wmeasure(g, M, str, o) { o = { ...o, tracking: (o.tracking || 0) / 2 }; const ws = str.split(' '); return ws.reduce((a, w) => a + lw(g, M, w, o), 0) + (ws.length - 1) * GAP * o.size; }
  function letters(g, M, str, x, y, lt, o) {
    o = { ...o, tracking: (o.tracking || 0) / 2 };
    const ws = str.split(' '), total = ws.reduce((a, w) => a + lw(g, M, w, o), 0) + (ws.length - 1) * GAP * o.size;
    let cx = o.align === 'center' ? x - total / 2 : x, k = 0;
    for (const w of ws) { M.letters(g, w, cx, y, lt - k * o.stagger, { ...o, align: 'left' }); k += w.length + 1; cx += lw(g, M, w, o) + GAP * o.size; }
  }

  // ---------- lyric card cache ----------
  const LC = new Map();
  function lyricPlan(g, M, cue, W, H) {
    if (LC.has(cue)) return LC.get(cue);
    // long lines step down past the tuned sizes (never below 120 px) instead of running off the frame
    const sizes = cue.hero ? [250, 232, 216, 200, 184, 168, 152, 136, 120] : [150, 140, 130, 120];
    const PX = cue.hero ? 72 : 60, PY = cue.hero ? 44 : 36;
    const maxW = W - SAFE * 2 - PX * 2;
    const lines = cue.lines.map((line, li) => {
      let lay, size;
      for (const s of sizes) { lay = M.layoutWords(g, line.words, { size: s, family: D, weight: 800, tracking: tr, maxW, lineH: 1.08 }); size = s; if (lay.rows <= 2) break; }
      const lh = size * 1.08;
      const ext = (k) => { // card size after word k sung
        const rows = lay[k].row + 1; let wmax = 0;
        lay.forEach((w, j) => { if (j <= k) wmax = Math.max(wmax, w.x + w.width); });
        return [wmax + PX * 2, PY * 2 + size * 0.06 + rows * lh];
      };
      const full = ext(lay.length - 1);
      const cap = captionAt(line.t0) || captionAt(line.t1);
      const bottom = cap ? H - SAFE - 210 : H - SAFE;
      const top = SAFE + (bottom - SAFE - full[1]) / 2 - (cap ? 0 : 10);
      const pos = cue.hero ? 1 : [0, 2, 1][li % 3];   // verse cards step left / right / centre, line by line
      const left = pos === 0 ? SAFE + 24 : pos === 2 ? W - SAFE - 24 - full[0] : (W - full[0]) / 2;
      const dy = cue.hero ? 0 : [-50, 40, 0][li % 3] * (cap ? 0.4 : 1);
      return { line, lay, size, lh, ext, full, top: top + dy, left, PX, PY };
    });
    // width/height/top/left tracks over the whole cue
    const pre = preShift(cue) > 0 && lines[0].lay.length > 0;
    // prelude: the whole first line is already set at frame 0 (a finished composition, not a lone first word)
    const e0 = pre ? lines[0].full : [0, 0];
    const wk = [[cue.t0 - 1, e0[0]]], hk = [[cue.t0 - 1, e0[1]]], tk = [[cue.t0 - 1, lines[0].top]], xk = [[cue.t0 - 1, lines[0].left]];
    lines.forEach((L, i) => {
      // a new line's card collapses to the pill 0.22 s before its first word (keyed on the sung word, not the line start,
      // so the card is never left empty for long), and never before the previous line's last word has landed
      const s0 = L.lay.length ? Math.min(L.lay[0].s, L.line.t0 + 0.5) : L.line.t0;
      let ts = i === 0 ? (pre ? -1 : Math.max(cue.t0, L.line.t0 - 0.4)) : Math.max(L.line.t0 - 0.3, s0 - 0.22);
      const prevLast = i > 0 && lines[i - 1].lay.length ? lines[i - 1].lay[lines[i - 1].lay.length - 1].s : null;
      if (prevLast != null) ts = Math.max(ts, Math.min(prevLast + 0.3, s0 - 0.14));
      // hold the previous line at full contrast until it has been sung out (back-to-back lines hand over at the seam)
      if (i > 0) ts = Math.max(ts, Math.min(lines[i - 1].line.t1 - 0.02, s0 - 0.04));
      L.ts = ts;
      const pillW = L.PX * 2 + L.size * 0.5, pillH = L.PY * 2 + L.size * 0.06 + L.lh;
      if (!(pre && i === 0)) { wk.push([ts, pillW]); hk.push([ts, pillH]); tk.push([ts, L.top + (L.full[1] - pillH) / 2]); }
      xk.push([ts, L.left]);
      if (!(pre && i === 0)) L.lay.forEach((w, k) => { const [ew, eh] = L.ext(k); wk.push([Math.max(ts + 0.01, w.s - 0.13), ew]); hk.push([Math.max(ts + 0.01, w.s - 0.1), eh]);
        if (k > 0 && w.row !== L.lay[k - 1].row) tk.push([Math.max(ts + 0.01, w.s - 0.1), L.top]); });
      // a new row opens in time for its first word even when words come fast (height floor, eased in over <= 0.3 s)
      L.rowIn = []; L.lay.forEach((w, k) => { if (k > 0 && w.row !== L.lay[k - 1].row) L.rowIn.push({ row: w.row, a: Math.max(L.lay[k - 1].s, w.s - 0.3), b: w.s }); });
    });
    const plan = { lines, wk, hk, tk, xk, pre };
    LC.set(cue, plan); return plan;
  }

  window.STYLE = {
    name: 'glass',
    fonts: [`800 100px "${D}"`, `700 30px "${U}"`, `600 30px "${U}"`, `500 30px "${U}"`],
    bg(g, c) {
      const { W, H } = c;
      g.fillStyle = GROUND; g.fillRect(0, 0, W, H);
      paintFields(g, c, 1);
      // low-res copy for the frost
      lg.setTransform(1, 0, 0, 1, 0, 0); lg.fillStyle = GROUND; lg.fillRect(0, 0, 192, 108);
      paintFields(lg, c, 0.1);
      fg.filter = 'blur(2.5px)'; fg.clearRect(0, 0, 192, 108); fg.drawImage(lo, 0, 0); fg.filter = 'none';
    },
    cues: {
      title(g, cue, c) {
        const { W, H, M, dur } = c;
        const sh = cue.pre ? 1.2 : preShift(cue);                 // frame 0 is a finished composition
        const lt = c.lt + sh, D_ = dur + sh, out = outP(M, lt, D_);
        const pal = PAL.title, maxW = W - SAFE * 2 - 160;
        let size = 220, lines;
        for (const s of [220, 200, 184, 168, 152, 136, 120]) { size = s; lines = M.wrap(g, cue.text, maxW, { size: s, family: D, weight: 800, tracking: tr }); if (lines.length <= 2) break; }
        const lh = size * 1.0, tw = Math.max(...lines.map((l) => wmeasure(g, M, l, { size, family: D, weight: 800, tracking: tr })));
        const cw = tw + 160, ch = lines.length * lh + 96 + size * 0.1;
        const cy = H / 2 + 10 - ch / 2;
        const w = cw * W1(M, lt) * (1 - out * 0.15), h = ch * H1(M, lt) * (1 - out * 0.15);
        g.globalAlpha = 1 - out;
        glass(g, c, W / 2 - w / 2, cy + ch / 2 - h / 2, w, h, 56);
        g.save(); sq(g, W / 2 - w / 2, cy + ch / 2 - h / 2, w, h, 56); g.clip();
        lines.forEach((l, i) => letters(g, M, l, W / 2, cy + 48 + size * 0.84 + i * lh, lt - 0.22 - i * 0.1, { size, family: D, weight: 800, tracking: tr, color: INK, stagger: 0.02, align: 'center', out: D_ - 0.3 }));
        g.restore();
        if (cue.kicker) {
          const kw = M.measure(g, cue.kicker, { size: 30, family: U, weight: 700, tracking: 0.01 }) + 30 * 1.6;
          pill(g, c, cue.kicker, W / 2 - kw / 2, cy - 64, pal.a, M.e(lt, 0.15, 0.6, M.ease.outQuint));
        }
        if (cue.sub) {
          const a = M.e(lt, 0.55, 1.0) * (1 - out);
          g.globalAlpha = a; M.text(g, cue.sub, W / 2, cy + ch + 78 + (1 - M.sp(lt - 0.55)) * 20, { size: 38, family: U, weight: 600, tracking: -0.01, color: INK2, align: 'center' });
        }
        g.globalAlpha = 1;
      },

      lyric(g, cue, c) {
        const { W, H, M, t, lt, dur } = c;
        const plan = lyricPlan(g, M, cue, W, H);
        const out = outP(M, lt, dur, 0.22);
        const w = M.track(t, plan.wk, 0.82, 3.2); let h = M.track(t, plan.hk, 0.86, 2.1);
        const top = M.track(t, plan.tk, 0.9, 1.8), left = M.track(t, plan.xk, 0.9, 1.8);
        let li = 0; plan.lines.forEach((L, i) => { if (L.ts <= t) li = i; });
        const L = plan.lines[li];
        if (t >= L.ts && !(plan.pre && li === 0)) {
          const need = (r) => L.PY * 2 + L.size * 0.06 + (r + 1) * L.lh;
          for (const R of L.rowIn) if (t > R.a) h = Math.max(h, need(R.row - 1) + (need(R.row) - need(R.row - 1)) * M.ease.outCubic(M.map(t, R.a, R.b)));
        }
        const sc = 1 - out * 0.2, ww = w * sc, hh = h * sc, x = left + (w - ww) / 2, y = top + (h - hh) / 2;
        const chorus = !!cue.hero;
        g.globalAlpha = 1 - out;
        glass(g, c, x, y, ww, hh, chorus ? 64 : 48, { tint: chorus ? 0.46 : 0.6 });
        // chorus: the edge brightens on each beat
        if (chorus && c.beat > 0.05) { g.save(); sq(g, x + 1.5, y + 1.5, ww - 3, hh - 3, 63); g.lineWidth = 2; g.strokeStyle = `rgba(255,255,255,${0.9 * c.beat})`; g.stroke(); g.restore(); }
        // words of the current line, revealed on their sung timestamps, clipped by the growing card
        const next = plan.lines[li + 1];
        const fadeOut = next ? M.map(t, next.ts - 0.08, next.ts) : 0;
        if (t >= L.ts) {
          g.save(); sq(g, x, y, ww, hh, 48); g.clip();
          const a = 1 - fadeOut;
          L.lay.forEach((wd, k) => {
            const col = HERO.test(wd.w) ? TXT[palOf(cue).a] || TXT.blue : INK;
            const s0 = plan.pre && li === 0 ? -0.6 : wd.s;   // prelude: the first line is already in at frame 0
            word(g, M, wd.w, left + L.PX + wd.x, top + L.PY + L.size * 0.86 + wd.row * L.lh, t - (s0 - 0.06), { size: L.size, color: col, alpha: a });
          });
          g.restore();
        }
        g.globalAlpha = 1;
      },

      fact(g, cue, c) {
        const { W, H, M } = c, sh = preShift(cue), lt = c.lt + sh, dur = c.dur + sh;
        const out = outP(M, lt, dur), pal = PAL.fact;
        // the fact that announces the end-card date (same text as the cta date) takes the CTA blue
        const acc = isDateFact(cue) ? 'blue' : pal.a;
        const PX = 80, maxW = W - SAFE * 2 - PX * 2;
        const size = Math.min(300, M.fit(g, cue.big, maxW, { family: D, weight: 800, tracking: tr }, 120, 300));
        const bw = wmeasure(g, M, cue.big, { size, family: D, weight: 800, tracking: tr });
        const lab = !cue.label ? [] : M.wrap(g, cue.label, maxW, { size: 56, family: U, weight: 700, tracking: -0.02 });
        const cw = Math.max(bw, ...lab.map((l) => M.measure(g, l, { size: 56, family: U, weight: 700, tracking: -0.02 }))) + PX * 2;
        const desc = /[,;gjpqy()\[\]{}|]/.test(cue.big) ? Math.round(size * 0.2) : 0;   // commas / descenders need a baseline gap
        const ch = 64 + size * 0.86 + (lab.length ? 40 + desc + lab.length * 68 : 0) + 56;
        const noteH = cue.note ? 64 : 0, kickH = cue.kicker ? 80 : 0;
        const y0 = (H - (kickH + ch + noteH)) / 2 + kickH, x0 = SAFE + 40;
        const w = cw * W1(M, lt) * (1 - out * 0.15), h = ch * H1(M, lt) * (1 - out * 0.15);
        g.globalAlpha = 1 - out;
        if (cue.kicker) pill(g, c, cue.kicker.toUpperCase(), x0, y0 - 52, acc, M.e(lt, 0.1, 0.5, M.ease.outQuint), { size: 30 });
        glass(g, c, x0, y0, w, h, 52);
        g.save(); sq(g, x0, y0, w, h, 52); g.clip();
        letters(g, M, cue.big, x0 + PX - size * 0.03, y0 + 52 + size * 0.86, lt - 0.18, { size, family: D, weight: 800, tracking: tr, color: TXT[acc], stagger: 0.03, out: dur - 0.3 });
        lab.forEach((l, i) => word(g, M, l, x0 + PX, y0 + 52 + size * 0.86 + 40 + desc + 56 + i * 68, lt - 0.4 - i * 0.08, { size: 56, color: INK }));
        g.restore();
        if (cue.note) { g.globalAlpha = M.e(lt, 0.7, 1.1) * (1 - out); M.text(g, cue.note, x0 + 8, y0 + ch + 60, { size: 34, family: U, weight: 600, tracking: -0.01, color: INK2 }); }
        g.globalAlpha = 1;
      },

      facts(g, cue, c) {
        const { W, H, M, t, lt, dur } = c;
        const out = outP(M, lt, dur, 0.2), n = cue.items.length, gap = 24;
        const cur = Math.max(0, M.lastOf(cue.items, t));
        // up to four items keep the tuned 42 % hero tile; more items give the small tiles more room
        const avail = W - SAFE * 2 - gap * (n - 1), BIG = avail * (n <= 4 ? 0.42 : 0.34), SM = (avail - BIG) / Math.max(1, n - 1);
        // more than four items: while only a few have arrived the small tiles use the free room (never wider than 0.6 BIG)
        const SMk = (k) => (n <= 4 || k < 1 ? SM : Math.min(BIG * 0.6, (avail - BIG) / k));
        // every tile keeps its label: 24 px, stepping down (not below 15 px) until the longest label word fits the tile
        const smallPad = n <= 4 ? 44 : 28;
        const labSize = (it, inner) => { const ws = String(it.label || '').toUpperCase().split(/\s+/).filter(Boolean); let z = 24;
          while (z > 15 && ws.some((wd) => M.measure(g, wd, { size: z, family: D, weight: 800, tracking: tr }) > inner)) z--; return z; };
        // width of tile j when item k is active; tiles not yet started have width 0 (they spring in)
        const target = (j, k) => (j > k ? 0 : j === k ? BIG : SMk(k));
        const keysFor = (j) => cue.items.map((it, k) => [it.t - 0.06, target(j, k)]);
        const hT = (j, k) => (j > k ? 0 : j === k ? 620 : 420);
        if (cue.kicker) { g.globalAlpha = 1 - out; pill(g, c, cue.kicker.toUpperCase(), SAFE, SAFE + 30, 'green', M.e(lt, 0, 0.4, M.ease.outQuint)); g.globalAlpha = 1; }
        // positions: tiles laid out left to right with spring widths
        let x = SAFE; const cy = H / 2 + 50;
        const ws = cue.items.map((_, j) => { const k = [[cue.t0 - 1, 0], ...keysFor(j)]; return Math.max(0, M.track(t, k, 0.8, 2.6)); });
        const total = ws.reduce((a, b) => a + b, 0) + gap * Math.max(0, ws.filter((w) => w > 1).length - 1);
        x = (W - total) / 2;
        cue.items.forEach((it, j) => {
          const w = ws[j]; if (w < 2) return;
          const h = M.track(t, [[cue.t0 - 1, 0], ...cue.items.map((q, k) => [q.t - 0.06 + 0.08, hT(j, k)])], 0.86, 2.1);
          const active = j === cur, y = cy - h / 2;
          g.globalAlpha = 1 - out;
          glass(g, c, x, y, w, h, 48, { tint: active ? 0.5 : 0.66 });
          g.save(); sq(g, x, y, w, h, 48); g.clip();
          // while a tile grows in, its contents scale with it from the bottom-left (never spill over the index)
          const hv = hT(j, cur), tsc = h < hv ? Math.max(0.05, h / hv) : 1;
          if (tsc < 1) { g.translate(x, y + h); g.scale(tsc, tsc); g.translate(-x, -(y + h)); }
          const H0 = h, W0 = w;
          { const y = tsc < 1 ? cy + H0 / 2 - hv : cy - H0 / 2, h = tsc < 1 ? hv : H0, w = W0 / tsc;
          const pad = active ? 44 : smallPad, inner = Math.max(40, w - pad * 2);
          const fs = Math.min(active ? 210 : 72, M.fit(g, it.big, inner, { family: D, weight: 800, tracking: tr }, 30, 220));
          const ltj = t - it.t + 0.06;
          const ls = active ? 34 : labSize(it, inner), lab = it.label ? M.wrap(g, String(it.label).toUpperCase(), inner, { size: ls, family: D, weight: 800, tracking: tr }) : [];
          const up = (Math.max(1, lab.length) - 1) * ls * 1.15;
          lab.forEach((l, q) => word(g, M, l, x + pad, y + h - pad - up + q * ls * 1.15, ltj - 0.16, { size: ls, color: INK2 }));
          word(g, M, it.big, x + pad, y + h - pad - (lab.length ? 64 : 0) - (active ? 10 : 0) - up, ltj - 0.08, { size: Math.max(fs, 30), color: active ? TXT.green : INK });
          M.text(g, String(j + 1).padStart(2, '0'), x + pad, y + pad + 26, { size: 26, family: U, weight: 700, color: INK2 }); }
          g.restore();
          x += w + gap;
        });
        g.globalAlpha = 1;
      },

      caption(g, cue, c) {
        const { W, H, M, lt, dur } = c;
        const out = outP(M, lt, dur, 0.24), size = 34;
        const tw = M.measure(g, cue.text, { size, family: U, weight: 700, tracking: -0.01 });
        const cw = tw + 64 + 44, ch = 84;
        const w = cw * M.spring(lt, 0.8, 2.6), h = ch * M.spring(lt - 0.08, 0.86, 2.2);
        const x = (W - cw) / 2, y = H - SAFE - ch / 2 - h / 2;
        g.globalAlpha = 1 - out;
        glass(g, c, x, y, w, h, 42, { tint: 0.62 });
        g.save(); sq(g, x, y, w, h, 42); g.clip();
        g.fillStyle = C.blue; g.beginPath(); g.arc(x + 40, y + h / 2, 7 * M.sp(lt - 0.15), 0, M.TAU); g.fill();
        word(g, M, cue.text, x + 64, y + h / 2 + size * 0.35, lt - 0.12, { size, color: INK });
        g.restore(); g.globalAlpha = 1;
      },

      cta(g, cue, c) {
        const { W, H, M, lt } = c;
        // an end card with no text of its own carries the video's title (never an empty card)
        let lines = (cue.text && cue.text.replace(/\|/g, '').trim() ? cue.text : mainTitle()).split('|').map((s) => s.trim()).filter(Boolean);
        if (!lines.length) return;
        const PX = 90, maxW = W - SAFE * 2 - PX * 2 - 40;
        let size = 170; for (const s of [170, 156, 144, 132, 120]) { size = s; if (lines.every((l) => M.measure(g, l, { size: s, family: D, weight: 800, tracking: tr }) <= maxW)) break; }
        // still too long at the smallest size: wrap each line instead of running off the card
        if (!lines.every((l) => wmeasure(g, M, l, { size, family: D, weight: 800, tracking: tr }) <= maxW)) lines = lines.flatMap((l) => M.wrap(g, l, maxW * 0.94, { size, family: D, weight: 800, tracking: tr }));
        const lh = size * 1.0, tw = Math.max(...lines.map((l) => wmeasure(g, M, l, { size, family: D, weight: 800, tracking: tr })));
        const cw = tw + PX * 2, ch = lines.length * lh + 88 + size * 0.08;
        const subL = cue.sub && cue.sub.trim() ? M.wrap(g, cue.sub, 1500, { size: 30, family: U, weight: 600 }) : [];
        const hasDate = !!(cue.date && cue.date.trim()), dateH = hasDate ? 112 + 40 : 0;
        const blockH = (cue.kicker ? 70 : 0) + ch + 40 + dateH + subL.length * 42;
        const y0 = (H - blockH) / 2 + (cue.kicker ? 70 : 0);
        const w = cw * W1(M, lt - 0.1), h = ch * H1(M, lt - 0.1);
        if (cue.kicker) { const kw = M.measure(g, cue.kicker, { size: 30, family: U, weight: 700, tracking: 0.01 }) + 30 * 1.6; pill(g, c, cue.kicker, W / 2 - kw / 2, y0 - 48, 'teal', M.e(lt, 0.3, 0.8, M.ease.outQuint), { fill: '#FFFFFF', color: INK }); }
        glass(g, c, W / 2 - w / 2, y0 + ch / 2 - h / 2, w, h, 60, { tint: 0.5 });
        g.save(); sq(g, W / 2 - w / 2, y0 + ch / 2 - h / 2, w, h, 60); g.clip();
        lines.forEach((l, i) => letters(g, M, l, W / 2, y0 + 44 + size * 0.84 + i * lh, lt - 0.35 - i * 0.12, { size, family: D, weight: 800, tracking: tr, color: i === lines.length - 1 ? TXT.blue : INK, stagger: 0.018, align: 'center' }));
        g.restore();
        const by = y0 + ch + 40, dh = 112;
        if (hasDate) {
          // the date button: solid blue squircle, width then height on separate springs; pulses on downbeats
          const ds = 52, dw = M.measure(g, cue.date, { size: ds, family: D, weight: 800, tracking: -0.02 }) + 110;
          const p1 = M.spring(lt - 1.0, 0.8, 2.4), p2 = M.spring(lt - 1.08, 0.86, 2.0);
          const bw = dw * p1, bh = dh * p2;
          if (bw > 4 && bh > 4) {
            const s = 1 + 0.015 * c.down;
            g.save(); g.translate(W / 2, by + dh / 2); g.scale(s, s);
            sq(g, -bw / 2, -bh / 2, bw, bh, 56); g.fillStyle = C.blue === '#0A84FF' ? '#0071E3' : C.blue; g.fill(); g.clip();
            word(g, M, cue.date, -dw / 2 + 55, ds * 0.36, lt - 1.15, { size: ds, color: '#FFFFFF' });
            g.restore();
          }
        }
        const sy = hasDate ? by + dh + 64 : y0 + ch + 64, sd = hasDate ? 1.6 : 0.9;
        subL.forEach((l, i) => { g.globalAlpha = M.e(lt, sd + i * 0.1, sd + 0.5 + i * 0.1); M.text(g, l, W / 2, sy + i * 42, { size: 30, family: U, weight: 600, color: INK2, align: 'center' }); });
        g.globalAlpha = 1;
      },
    },
    // before the first main cue: draw it already settled (lyric, title, fact), or a title card from the video's own title
    post(g, c) {
      const f = firstMain(); if (!f || c.t >= f.t0) return;
      const S = window.STYLE.cues;
      g.save();
      if (f.t0 < PRE && (f.type === 'lyric' || f.type === 'title' || f.type === 'fact')) S[f.type](g, f, { ...c, lt: c.t - f.t0, dur: f.t1 - f.t0 });
      else { const txt = mainTitle(); if (txt) S.title(g, PRELUDE[txt] || (PRELUDE[txt] = { type: 'title', t0: 0, t1: f.t0, text: txt, pre: true }), { ...c, lt: c.t, dur: f.t0 }); }
      g.restore();
    },
  };
})();
