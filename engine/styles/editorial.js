/* STYLE: editorial — warm-dark editorial ("Claude-like").
 * Ground 141413, cream F0EEE6, one coral accent D97757 that means "the word to remember"
 * (chorus hero words, title emphasis, the deadline). Instrument Serif display with italics for
 * emphasis, Inter labels, JetBrains Mono meta. Grain + vignette + a slowly drifting dot grid that
 * changes by section; chorus/outro downbeats send a soft ring of light through the grid.
 * Motion: masked serif rises (outExpo 0.55 s), exits inExpo at ~half that, hairline rules draw on.
 */
(function () {
  const P = {
    bg: '#141413', panel: '#1F1E1C', cream: '#F0EEE6', coral: '#D97757',
    dim: 'rgba(240,238,230,0.68)', mute: 'rgba(240,238,230,0.42)', ghost: 'rgba(240,238,230,0.15)',
    rule: 'rgba(240,238,230,0.28)', faint: 'rgba(240,238,230,0.10)',
  };
  const SERIF = 'Instrument Serif', SANS = 'Inter', MONO = 'JetBrains Mono';
  const MARGIN = 120, SAFE = 96;
  const EMPH = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)

  // ---------- cached textures ----------
  const tiles = {};
  function tile(kind, s) {
    const k = kind + s; if (tiles[k]) return tiles[k];
    const c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d');
    x.fillStyle = '#F0EEE6';
    if (kind === 'cross') { x.fillRect(s / 2 - 4, s / 2 - 0.75, 8, 1.5); x.fillRect(s / 2 - 0.75, s / 2 - 4, 1.5, 8); }
    else { x.beginPath(); x.arc(s / 2, s / 2, 1.6, 0, Math.PI * 2); x.fill(); }
    return (tiles[k] = c);
  }

  // per-section grid recipe: spacing, alpha, drift (px/s), kind, ring trigger
  function recipe(c) {
    const cue = c.cue || {}, sec = cue.section || cue.type;
    switch (sec) {
      case 'verse': return { s: 44, a: 0.10, vx: -5, vy: -4, kind: 'dot' };
      case 'pre': return { s: 36, a: 0.13, vx: 0, vy: -14, kind: 'dot', rules: true };
      case 'chorus': return { s: 44, a: 0.14, vx: 9, vy: 0, kind: 'dot', ring: 'down' };
      case 'call': return { s: 28, a: 0.12, vx: 0, vy: 0, kind: 'dot', ring: 'beat' };
      case 'bridge': return { s: 64, a: 0.12, vx: 0, vy: 5, kind: 'cross' };
      case 'outro': return { s: 36, a: 0.15, vx: 0, vy: -10, kind: 'dot', ring: 'down' };
      case 'facts': return { s: 32, a: 0.11, vx: -12, vy: 0, kind: 'dot', ring: 'beat' };
      case 'fact': return { s: 56, a: 0.10, vx: 4, vy: 0, kind: 'cross', rules: true };
      case 'cta': return { s: 44, a: 0.12, vx: 0, vy: -3, kind: 'dot', ring: 'down4' };
      default: return { s: 48, a: 0.10, vx: -3, vy: -2, kind: 'dot' };
    }
  }

  function grid(g, c) {
    const { t, W, H, M } = c, R = recipe(c);
    const ox = ((t * R.vx) % R.s + R.s) % R.s, oy = ((t * R.vy) % R.s + R.s) % R.s;
    g.save();
    g.globalAlpha = R.a + (R.ring ? c.down * 0.04 : 0);
    g.fillStyle = g.createPattern(tile(R.kind, R.s), 'repeat');
    g.translate(ox - R.s, oy - R.s); g.fillRect(0, 0, W + R.s * 2, H + R.s * 2);
    g.restore();
    if (R.rules) { // editorial page rules
      g.fillStyle = 'rgba(240,238,230,0.05)';
      for (let y = 180; y < H - 100; y += 180) g.fillRect(SAFE, y, W - SAFE * 2, 1);
    }
    if (!R.ring) return;
    // ring of light through the grid
    const arr = R.ring === 'beat' ? M.A.beats : M.A.downbeats;
    let i = M.lastOf(arr, t); if (i < 0) return;
    if (R.ring === 'down4') i -= i % 4;
    const lt = t - arr[i]; if (lt > 1.6) return;
    const r = 80 + lt * 900, fade = Math.exp(-lt * 2.0) * (R.ring === 'beat' ? 0.45 : 0.75);
    const cx = W * 0.5, cy = H * 0.5, buckets = [[], [], [], [], []];
    for (let y = oy - R.s + R.s / 2; y < H + R.s; y += R.s) for (let x = ox - R.s + R.s / 2; x < W + R.s; x += R.s) {
      const d = Math.hypot(x - cx, (y - cy) * 1.25), b = Math.exp(-(((d - r) / 70) ** 2)) * fade;
      if (b > 0.04) buckets[Math.min(4, Math.floor(b * 5))].push(x, y);
    }
    g.fillStyle = P.cream;
    buckets.forEach((pts, k) => {
      if (!pts.length) return; g.globalAlpha = (k + 1) / 5 * 0.55; g.beginPath();
      for (let j = 0; j < pts.length; j += 2) { g.moveTo(pts[j] + 2.2, pts[j + 1]); g.arc(pts[j], pts[j + 1], 2.2, 0, Math.PI * 2); }
      g.fill();
    });
    g.globalAlpha = 1;
  }

  // ---------- helpers ----------
  const F = (size, fam, w = 400, st = 'normal') => ({ size, family: fam, weight: w, style: st });
  function rule(g, x, y, w, color = P.rule) { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), Math.max(0, w), 1.5); }
  function kickerRow(g, M, text, x, y, p, a = 1) {
    if (!text) return;
    g.globalAlpha = a;
    rule(g, x, y - 9, 56 * p, P.coral === null ? P.rule : P.dim);
    g.globalAlpha = a * M.clamp(p * 1.6 - 0.3);
    M.text(g, text.toUpperCase(), x + 76, y, { ...F(26, SANS, 500), tracking: 0.2, color: P.dim });
    g.globalAlpha = 1;
  }
  // masked rise of a whole string (serif). p 0..1
  function rise(g, M, str, x, y, p, o) {
    const size = o.size, w = M.measure(g, str, o);
    if (p <= 0.001) return w;
    g.save(); g.beginPath(); g.rect(x - size * 0.2, y - size * 1.0, w + size * 0.5, size * 1.26); g.clip();
    g.translate(x, y + (1 - p) * size * 1.0); g.rotate((1 - p) * 0.03);
    M.text(g, str, 0, 0, o); g.restore();
    return w;
  }
  // per-word style: italic for emphasis words; coral when `hot`
  function styled(words, hero, fallbackLast = true) {
    let any = false;
    const out = words.map((w) => { const e = EMPH.test(w.w); if (e) any = true; return { ...w, it: e, hot: hero && HERO.test(w.w) }; });
    if (!any && fallbackLast && out.length) out[out.length - 1].it = true;
    return out;
  }
  function layout(g, M, words, size, maxW) {
    const space = size * 0.24, rows = [[]]; let x = 0;
    for (const w of words) {
      const ww = M.measure(g, w.w, F(size, SERIF, 400, w.it ? 'italic' : 'normal'));
      if (x > 0 && x + ww > maxW) { rows.push([]); x = 0; }
      rows[rows.length - 1].push({ ...w, x, width: ww }); x += ww + space;
    }
    const out = []; let widest = 0;
    rows.forEach((r, ri) => { const l = r[r.length - 1], rw = l.x + l.width; widest = Math.max(widest, rw); r.forEach((w) => out.push({ ...w, row: ri, rw })); });
    out.rows = rows.length; out.widest = widest; return out;
  }
  function spark(g, x, y, r, rot, p, color) { // 8-ray asterisk
    g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = color; g.lineWidth = Math.max(2, r * 0.16); g.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const k = Math.max(0, Math.min(1, p * 1.6 - i * 0.08)); if (k <= 0) continue; const a = i * Math.PI / 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k); g.stroke(); }
    g.restore();
  }
  // frame 0 is a finished composition: the first main cue is shown settled from frame 0, even if it starts later
  const TL = window.TIMELINE || { cues: [] };
  const FIRST = (TL.cues || []).filter((c) => c.type !== 'caption').sort((a, b) => a.t0 - b.t0)[0] || null;
  const enterT = (cue, lt) => (cue === FIRST ? lt + 2.0 : lt);
  // end-card text when the cta has none: the timeline title, else the main title cue (never invented)
  function ctaText(cue) {
    if (cue.text && cue.text.trim()) return cue.text;
    if (TL.title && TL.title.trim()) return TL.title;
    const ts = (TL.cues || []).filter((c) => c.type === 'title' && c.text && c.text.trim());
    ts.sort((a, b) => b.text.split(' ').length - a.text.split(' ').length);
    return ts[0] ? ts[0].text : '';
  }

  window.STYLE = {
    name: 'editorial',
    fonts: [`400 100px "${SERIF}"`, `italic 400 100px "${SERIF}"`, `300 30px "${SANS}"`, `400 30px "${SANS}"`, `500 30px "${SANS}"`, `400 30px "${MONO}"`, `500 30px "${MONO}"`],
    bg(g, c) {
      g.fillStyle = P.bg; g.fillRect(0, 0, c.W, c.H);
      grid(g, c);
      if (!c.cue && FIRST && c.t < FIRST.t0 && this.cues[FIRST.type]) {   // before the first cue: show it already set
        this.cues[FIRST.type](g, FIRST, { ...c, cue: FIRST, lt: c.t - FIRST.t0, dur: FIRST.t1 - FIRST.t0, u: 0 });
      }
    },
    cues: {
      title(g, cue, c) {
        const { W, H, M, dur } = c, lt = enterT(cue, c.lt);
        const outP = M.ease.inExpo(M.map(c.lt, dur - 0.32, dur));
        const maxW = W - MARGIN * 2;
        let words = styled(cue.text.split(' ').map((w) => ({ w })), false, true);
        // hot = the longest hero word (one coral hit per title), else the last word
        let hotIdx = -1; words.forEach((w, i) => { if (HERO.test(w.w) && (hotIdx < 0 || w.w.length > words[hotIdx].w.length)) hotIdx = i; });
        if (hotIdx < 0) hotIdx = words.length - 1;
        words = words.map((w, i) => ({ ...w, it: i === hotIdx, hot: i === hotIdx }));
        let size = 300, lay;
        for (const s of [300, 280, 250, 220, 200, 180, 160, 140]) { size = s; lay = layout(g, M, words, s, maxW); if (lay.rows <= 2 && lay.widest <= maxW) break; }
        const lh = size * 0.98, blockH = lay.rows * lh;
        const y0 = H * 0.5 - blockH / 2 + size * 0.72;
        g.save(); g.globalAlpha = 1 - outP; g.translate(0, -outP * 36);
        kickerRow(g, M, cue.kicker, MARGIN, y0 - size * 0.78 - 34, M.e(lt, 0.05, 0.7), 1);
        lay.forEach((w, i) => {
          const p = M.e(lt, 0.15 + i * 0.09, 0.85 + i * 0.09);
          rise(g, M, w.w, MARGIN + w.x, y0 + w.row * lh, p, { ...F(size, SERIF, 400, w.it ? 'italic' : 'normal'), tracking: -0.01, color: w.hot ? P.coral : P.cream });
        });
        if (cue.sub) {
          const sy = y0 + (lay.rows - 1) * lh + size * 0.30 + 44, pr = M.e(lt, 0.6, 1.3, M.ease.inOutQuart);
          rule(g, MARGIN, sy, (maxW) * pr, P.faint);
          g.globalAlpha = (1 - outP) * M.e(lt, 0.8, 1.3);
          M.text(g, cue.sub, MARGIN, sy + 60, { ...F(36, SANS, 300), color: P.dim });
        }
        g.restore();
      },

      lyric(g, cue, c) {
        const { W, H, M, t } = c;
        let li = -1; cue.lines.forEach((l, i) => { if (l.t0 - 0.06 <= t) li = i; });
        const pre = li < 0 && cue === FIRST && cue.lines.length > 0;
        if (pre) li = 0;   // pre-roll: first line waits in ghost, meta already set
        const line = cue.lines[li];
        if (!line) return;
        // hold the sung line until the next one arrives (max 2.5 s); a back-to-back line is a hard cut
        const nxt = cue.lines[li + 1], holdEnd = Math.min(nxt ? nxt.t0 - 0.06 : c.t - c.lt + c.dur, line.t1 + 2.5);
        const cut = nxt && holdEnd - line.t1 < 0.3;
        if (t > holdEnd) return;
        const maxW = W - MARGIN * 2;
        const words = styled(line.words, !!cue.hero, true);
        let size, lay;
        for (const s of (cue.hero ? [300, 270, 240, 215, 190, 170, 150, 130] : [230, 205, 185, 165, 148, 132, 118])) {
          size = s; lay = layout(g, M, words, s, maxW); if (lay.rows <= 2 && lay.widest <= maxW) break;
        }
        const lh = size * 0.98, blockH = lay.rows * lh;
        const right = !cue.hero && (cue.section === 'bridge' ? li % 2 === 0 : li % 2 === 1);
        let y0 = H * (cue.hero ? 0.5 : right ? 0.56 : 0.47) - blockH / 2 + size * 0.74;
        const X = (w) => right ? W - MARGIN - w.rw + w.x : MARGIN + w.x;
        const lastBase = y0 + (lay.rows - 1) * lh;
        if (lastBase + size * 0.24 > H - 250) y0 -= lastBase + size * 0.24 - (H - 250);
        const exitP = cut ? 0 : M.ease.inExpo(M.map(t, holdEnd - 0.26, holdEnd));
        // the film's first line is already set at frame 0 and stays set (no fade back to ghost when it starts)
        const set0 = cue === FIRST && li === 0;
        const enter = pre || set0 ? 1 : M.e(t, line.t0 - 0.06, line.t0 + 0.35);
        g.save(); g.globalAlpha = 1 - exitP; g.translate(0, -exitP * 34);
        // meta: section and line counter, attached to the block
        const my = y0 - size * 0.80 - 30;
        const meta = `${(cue.section || '').toUpperCase()}   ${String(li + 1).padStart(2, '0')} / ${String(cue.lines.length).padStart(2, '0')}`;
        const mo = { ...F(24, MONO, 500), tracking: 0.14, color: P.dim };
        if (right) { const mw = M.measure(g, meta, mo); rule(g, W - MARGIN - 56 * enter, my - 9, 56 * enter, P.dim); g.globalAlpha = (1 - exitP) * enter; M.text(g, meta, W - MARGIN - 76 - mw, my, mo); }
        else { rule(g, MARGIN, my - 9, 56 * enter, P.dim); g.globalAlpha = (1 - exitP) * enter; M.text(g, meta, MARGIN + 76, my, mo); }
        if (cue.hero) { // chorus: hairline frame above and below the block, redrawn on each downbeat
          const di = M.lastOf(M.A.downbeats, t), dp = di >= 0 ? M.e(t - M.A.downbeats[di], 0, 0.5, M.ease.inOutQuart) : 1;
          g.globalAlpha = (1 - exitP) * enter;
          const by = y0 + (lay.rows - 1) * lh + size * 0.30;
          rule(g, MARGIN, by, (W - MARGIN * 2) * dp, P.rule);
        }
        g.globalAlpha = 1 - exitP;
        for (const w of lay) {
          const o = { ...F(size, SERIF, 400, w.it ? 'italic' : 'normal'), tracking: -0.012 };
          const x = X(w), y = y0 + w.row * lh, wl = set0 ? 1 : t - w.s + 0.09;
          // a word lights in place: ghost and lit copies share one position and cross-fade, with a few px of
          // unmasked rise, so a frame caught mid-entrance shows one word, never a doubled or cropped one
          const p = wl >= 0 ? M.e(wl, 0, 0.22) : 0;
          if (p < 0.999) { g.globalAlpha = (1 - exitP) * (1 - p); M.text(g, w.w, x, y, { ...o, color: P.ghost }); }
          if (p > 0.001) {
            g.globalAlpha = (1 - exitP) * p;
            const col = w.hot ? P.coral : P.cream, dy = (1 - p) * size * 0.04;
            if (cue.hero) { // chorus lands a touch harder: tiny settle from 1.05
              const s = 1 + 0.05 * (1 - M.sp(wl, 'snappy'));
              g.save(); g.translate(x, y + dy); g.scale(s, s); M.text(g, w.w, 0, 0, { ...o, color: col }); g.restore();
            } else M.text(g, w.w, x, y + dy, { ...o, color: col });
          }
        }
        g.restore();
      },

      fact(g, cue, c) {
        const { W, H, M, dur } = c, lt = enterT(cue, c.lt);
        const outP = M.ease.inExpo(M.map(c.lt, dur - 0.3, dur));
        const maxW = W - MARGIN * 2;
        const isDate = /\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\b/i.test(cue.big);
        const size = Math.min(330, M.fit(g, cue.big, maxW, F(100, SERIF), 140, 330));
        const nl = M.wrap(g, cue.label, maxW * 0.85, F(80, SERIF, 400, 'italic')).slice(0, 2).length;
        const blockH = 70 + size * 0.88 + 26 + 104 + (nl - 1) * 88 + (cue.note ? 60 : 0);
        const ky = Math.round(H * 0.5 - blockH / 2 + 10), by = ky + 70 + size * 0.72;
        g.save(); g.globalAlpha = 1 - outP; g.translate(0, -outP * 30);
        kickerRow(g, M, cue.kicker, MARGIN, ky, M.e(lt, 0, 0.6));
        // big serif numeral, letter by letter
        g.save(); g.globalAlpha = 1 - outP;
        M.letters(g, cue.big, MARGIN - size * 0.03, by, lt - 0.08, { ...F(size, SERIF, 400, 'normal'), tracking: -0.015, color: isDate ? P.coral : P.cream, stagger: 0.035, spring: 'ui', rise: 0.7 });
        g.restore();
        const ry = by + size * 0.16 + 26;
        rule(g, MARGIN, ry, maxW * M.e(lt, 0.25, 1.0, M.ease.inOutQuart), P.rule);
        const lines = M.wrap(g, cue.label, maxW * 0.85, F(80, SERIF, 400, 'italic'));
        lines.slice(0, 2).forEach((l, i) => rise(g, M, l, MARGIN, ry + 104 + i * 88, M.e(lt, 0.4 + i * 0.08, 1.0 + i * 0.08), { ...F(80, SERIF, 400, 'italic'), color: P.cream }));
        if (cue.note) {
          g.globalAlpha = (1 - outP) * M.e(lt, 0.8, 1.3);
          M.text(g, cue.note.toUpperCase(), MARGIN, ry + 104 + Math.min(2, lines.length) * 88 + 24, { ...F(28, MONO, 400), tracking: 0.1, color: P.dim });
        }
        g.restore();
      },

      facts(g, cue, c) {
        const { W, H, M, t, lt, dur } = c;
        const i = M.lastOf(cue.items, t); if (i < 0) return;
        const maxW = W - MARGIN * 2, n = cue.items.length;
        const outP = M.ease.inExpo(M.map(lt, dur - 0.22, dur));
        const ky = 300;
        g.save(); g.globalAlpha = 1 - outP;
        kickerRow(g, M, cue.kicker, MARGIN, ky, M.e(lt, 0, 0.4));
        g.globalAlpha = 1 - outP;
        M.text(g, `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`, W - MARGIN, ky, { ...F(26, MONO, 500), tracking: 0.12, color: P.dim, align: 'right' });
        const it = cue.items[i], il = t - it.t;
        const size = Math.min(320, M.fit(g, it.big, maxW, F(100, SERIF), 140, 320));
        const by = ky + 70 + size * 0.72;
        // previous item exits upward fast while the new one rises
        if (i > 0 && il < 0.12) {
          const pv = cue.items[i - 1], ps = Math.min(320, M.fit(g, pv.big, maxW, F(100, SERIF), 140, 320)), q = M.ease.inExpo(M.map(il, 0, 0.12));
          g.save(); g.beginPath(); g.rect(0, ky + 30, W, size * 1.1 + 60); g.clip();
          M.text(g, pv.big, MARGIN, ky + 70 + ps * 0.72 - q * ps, { ...F(ps, SERIF), tracking: -0.015, color: P.cream });
          g.restore();
        }
        rise(g, M, it.big, MARGIN, by, M.e(il - 0.1, 0, 0.4), { ...F(size, SERIF), tracking: -0.015, color: P.cream });
        const ry = Math.max(by, ky + 70 + 320 * 0.72) + 320 * 0.16 + 26;
        // segmented hairline: one segment per item
        const gap = 24, sw = (maxW - gap * (n - 1)) / n;
        for (let k = 0; k < n; k++) {
          rule(g, MARGIN + k * (sw + gap), ry, sw, P.faint);
          if (k <= i) rule(g, MARGIN + k * (sw + gap), ry, sw * (k < i ? 1 : M.e(t - cue.items[k].t, 0, 0.35, M.ease.inOutQuart)), P.cream);
        }
        rise(g, M, it.label, MARGIN, ry + 104, M.e(il, 0.14, 0.5), { ...F(80, SERIF, 400, 'italic'), color: P.cream });
        g.restore();
      },

      caption(g, cue, c) {
        const { W, H, M, lt, dur } = c;
        const outP = M.ease.inExpo(M.map(lt, dur - 0.3, dur));
        const y = H - SAFE - 6, o = { ...F(36, SANS, 400), color: P.cream };
        const w = M.measure(g, cue.text, o);
        g.save(); g.globalAlpha = 1 - outP;
        rule(g, MARGIN, y - 64, (w) * M.e(lt, 0, 0.6, M.ease.inOutQuart), P.rule);
        g.save(); g.beginPath(); g.rect(MARGIN - 10, y - 48, w + 40, 64); g.clip();
        M.text(g, cue.text, MARGIN, y + (1 - M.e(lt, 0.1, 0.6)) * 44, o);
        g.restore(); g.restore();
      },

      cta(g, cue, c) {
        const { W, H, M, lt, t } = c;
        const maxW = W - MARGIN * 2;
        const lines = ctaText(cue).split('|').map((s) => s.trim()).filter(Boolean);
        if (!lines.length) return;
        let size = 210;
        for (const l of lines) size = Math.min(size, M.fit(g, l, maxW * 0.92, F(100, SERIF), 110, 210));
        const lh = size * 0.98;
        // with nothing below the rule (no date, no sub) the block sits on the optical centre instead of the top
        const ky = cue.date || cue.sub ? 180 : Math.round(H * 0.46 - (60 + size + (lines.length - 1) * lh + 30) / 2), y0 = ky + 60 + size * 0.74;
        kickerRow(g, M, cue.kicker, MARGIN, ky, M.e(lt, 0.1, 0.8));
        lines.forEach((l, li) => {
          const ws = l.split(' '); let x = MARGIN;
          ws.forEach((w, k) => {
            const it = HERO.test(w), o = { ...F(size, SERIF, 400, it ? 'italic' : 'normal'), tracking: -0.012, color: P.cream };
            rise(g, M, w, x, y0 + li * lh, M.e(lt, 0.25 + (li * 2 + k) * 0.09, 0.95 + (li * 2 + k) * 0.09), o);
            x += M.measure(g, w, o) + size * 0.24;
          });
        });
        const ry = y0 + (lines.length - 1) * lh + size * 0.26 + 30;
        rule(g, MARGIN, ry, maxW * M.e(lt, 0.9, 1.7, M.ease.inOutQuart), P.rule);
        {
          const ds = 124, dy = cue.date ? ry + 44 + ds * 0.74 : ry - 36, pr = M.e(lt, 1.4, 2.0);
          const sp = M.e(lt, 1.3, 2.1);
          if (cue.date) {
            spark(g, MARGIN + 36, dy - ds * 0.3, 34, t * 0.25, sp, P.coral);
            rise(g, M, cue.date, MARGIN + 100, dy, pr, { ...F(ds, SERIF, 400, 'italic'), color: P.coral });
          }
          if (cue.sub) {
            g.globalAlpha = M.e(lt, 2.0, 2.6);
            // break only at the ' · ' separators so no line starts with a dot
            const segs = cue.sub.split(' · '), so = F(34, SANS, 300), out = []; let cur = '';
            for (const sg of segs) { const test = cur ? cur + ' · ' + sg : sg; if (cur && M.measure(g, test, so) > maxW * 0.86) { out.push(cur); cur = sg; } else cur = test; }
            if (cur) out.push(cur);
            out.slice(0, 3).forEach((l, i) => M.text(g, l, MARGIN, Math.min(dy + 96 + i * 50, H - SAFE - (out.length - 1 - i) * 50), { ...so, color: P.dim }));
            g.globalAlpha = 1;
          }
        }
      },
    },
    post(g, c) {
      c.M.vignette(g, c.W, c.H, 0.55, '6,6,5');
      c.M.grain(g, c.W, c.H, Math.floor(c.frame / 2), 0.10);
    },
  };
})();
