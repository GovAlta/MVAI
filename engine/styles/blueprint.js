/* STYLE: blueprint — engineering drawing, kinetic.
 * Prussian blue 0E3A6E ground with a diazo grid, white hairline construction lines, dimension arrows,
 * IBM Plex Mono annotations + Archivo Narrow lettering. One accent: safety orange FF7A1A = "this is the
 * live part" (the sung word's dimension and underline, the deadline box).
 * Every line draws on by its length. Unsung words are drawn as hidden lines (dashed outlines); a word
 * is "machined" solid when it is sung. Each cue gets its own seeded construction drawing in the back.
 */
(function () {
  const P = { bg: '#0E3A6E', bg2: '#0B305C', ink: '#F2F6FA', line: 'rgba(242,246,250,0.9)', faint: 'rgba(242,246,250,0.16)',
    grid: 'rgba(242,246,250,0.06)', grid2: 'rgba(242,246,250,0.12)', mute: '#B9CCE2', orange: '#FF7A1A', navy: '#0A2747' };
  const D = 'Archivo Narrow', MONO = 'IBM Plex Mono';
  const W = 1920, H = 1080, MG = 96;
  const TL = window.TIMELINE || { cues: [] };
  const SEQ = TL.cues.filter((c) => c.type !== 'caption').slice().sort((a, b) => a.t0 - b.t0);
  const IDX = new Map(SEQ.map((c, i) => [c, i]));
  const DENSE = (cue) => cue && cue.type === 'lyric' && (cue.section === 'chorus' || cue.section === 'outro');

  // ---------- drawing primitives (all draw on by length, p 0..1) ----------
  function poly(g, pts, p, closed) {
    const P2 = closed ? [...pts, pts[0]] : pts;
    let L = 0; const seg = [];
    for (let i = 1; i < P2.length; i++) { const l = Math.hypot(P2[i][0] - P2[i - 1][0], P2[i][1] - P2[i - 1][1]); seg.push(l); L += l; }
    let rem = L * M.clamp(p); if (rem <= 0) return;
    g.beginPath(); g.moveTo(P2[0][0], P2[0][1]);
    for (let i = 1; i < P2.length && rem > 0; i++) {
      const l = seg[i - 1], u = Math.min(1, rem / l);
      g.lineTo(M.lerp(P2[i - 1][0], P2[i][0], u), M.lerp(P2[i - 1][1], P2[i][1], u)); rem -= l;
    }
    g.stroke();
  }
  const line = (g, x1, y1, x2, y2, p) => poly(g, [[x1, y1], [x2, y2]], p);
  function arrowHead(g, x, y, ang, s = 16) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(ang - 0.28) * s, y - Math.sin(ang - 0.28) * s);
    g.lineTo(x - Math.cos(ang + 0.28) * s, y - Math.sin(ang + 0.28) * s); g.closePath(); g.fill();
  }
  // horizontal dimension: extension lines at x1/x2 down to yRef, dimension line at y, arrows, label
  function dimH(g, x1, x2, y, yRef, p, label, color = P.line, lw = 1.5) {
    if (p <= 0) return;
    g.strokeStyle = color; g.fillStyle = color; g.lineWidth = lw;
    const e = M.clamp(p * 2);
    line(g, x1, yRef - 8, x1, yRef + (y - yRef) * e - 10 * Math.sign(y - yRef || -1), 1);
    line(g, x2, yRef - 8, x2, yRef + (y - yRef) * e - 10 * Math.sign(y - yRef || -1), 1);
    const q = M.ease.outCubic(M.clamp(p * 1.6 - 0.3)), mx = (x1 + x2) / 2, hw = (x2 - x1) / 2 * q;
    if (q > 0) {
      line(g, mx - hw, y, mx + hw, y, 1);
      if (q > 0.98) { arrowHead(g, x1, y, Math.PI); arrowHead(g, x2, y, 0); }
    }
    if (label && p > 0.6) {
      g.globalAlpha *= M.map(p, 0.6, 0.9);
      const tw = M.measure(g, label, { size: 24, family: MONO, weight: 500 }) + 20;
      g.fillStyle = P.bg; g.fillRect(mx - tw / 2, y - 16, tw, 32);
      M.text(g, label, mx, y + 8, { size: 24, family: MONO, weight: 500, color, align: 'center' });
      g.globalAlpha = 1;
    }
  }
  function centerMark(g, x, y, s, p) { line(g, x - s, y, x + s, y, p); line(g, x, y - s, x, y + s, p); }

  // ---------- construction drawing per cue (seeded) ----------
  const DRAW = new Map();
  for (const c of SEQ) {
    const r = M.rng(IDX.get(c) * 97 + 13), items = [];
    const cx = 960 + (r() - 0.5) * 900, cy = 300 + r() * 300, R0 = 160 + r() * 260;
    items.push({ k: 'circle', x: cx, y: cy, r: R0, d: 0 });
    items.push({ k: 'circle', x: cx, y: cy, r: R0 * (0.45 + r() * 0.2), d: 0.15 });
    items.push({ k: 'center', x: cx, y: cy, r: R0 + 40, d: 0.05 });
    items.push({ k: 'hline', y: cy, d: 0.1 });
    items.push({ k: 'vline', x: cx, d: 0.2 });
    const a = r() * Math.PI * 2;
    items.push({ k: 'radius', x: cx, y: cy, r: R0, a, d: 0.35 });
    const rx = MG + r() * 900, ry = 160 + r() * 500;
    items.push({ k: 'rect', x: rx, y: ry, w: 240 + r() * 400, h: 140 + r() * 220, d: 0.25 });
    items.push({ k: 'diag', x1: rx, y1: ry, x2: cx, y2: cy, d: 0.45 });
    DRAW.set(c, items);
  }
  function drawItem(g, it, p) {
    if (p <= 0) return;
    g.strokeStyle = P.faint; g.fillStyle = P.faint; g.lineWidth = 1.5;
    if (it.k === 'circle') { g.beginPath(); g.arc(it.x, it.y, it.r, -Math.PI / 2, -Math.PI / 2 + M.TAU * p); g.stroke(); }
    else if (it.k === 'center') { g.setLineDash([40, 10, 6, 10]); centerMark(g, it.x, it.y, it.r, p); g.setLineDash([]); }
    else if (it.k === 'hline') { g.setLineDash([40, 10, 6, 10]); line(g, 0, it.y, W, it.y, p); g.setLineDash([]); }
    else if (it.k === 'vline') { g.setLineDash([40, 10, 6, 10]); line(g, it.x, 0, it.x, H, p); g.setLineDash([]); }
    else if (it.k === 'radius') { const ex = it.x + Math.cos(it.a) * it.r, ey = it.y + Math.sin(it.a) * it.r; line(g, it.x, it.y, ex, ey, p); if (p >= 1) arrowHead(g, ex, ey, it.a, 14); }
    else if (it.k === 'rect') { poly(g, [[it.x, it.y], [it.x + it.w, it.y], [it.x + it.w, it.y + it.h], [it.x, it.y + it.h]], p, true); }
    else if (it.k === 'diag') { g.setLineDash([8, 8]); line(g, it.x1, it.y1, it.x2, it.y2, p); g.setLineDash([]); }
  }

  // ---------- helpers ----------
  const countStr = (str, p) => str.replace(/\d+/g, (m) => (parseInt(m, 10) < 10 ? m : String(Math.round(parseInt(m, 10) * p)).padStart(m.length, '0')));
  const pad2 = (n) => String(n).padStart(2, '0');
  function hidden(g, str, x, y, size, a = 0.5) { // dashed outline lettering = hidden line
    g.save(); g.globalAlpha *= a; g.setLineDash([9, 7]); g.lineWidth = 1.6; g.strokeStyle = P.ink;
    M.text(g, str, x, y, { size, family: D, weight: 700, noFill: true, stroke: P.ink, lineWidth: 1.6 }); g.restore();
  }
  function machined(g, str, x, y, size, p, color = P.ink) { // wipe from left; outline leads the fill
    if (p <= 0) return;
    const w = M.measure(g, str, { size, family: D, weight: 700 });
    g.save(); g.beginPath(); g.rect(x - 4, y - size, (w + 8) * Math.min(1, p * 1.4), size * 1.3); g.clip();
    M.text(g, str, x, y, { size, family: D, weight: 700, noFill: true, stroke: color, lineWidth: 2 });
    g.restore();
    g.save(); g.beginPath(); g.rect(x - 4, y - size, (w + 8) * M.clamp(p * 1.4 - 0.25), size * 1.3); g.clip();
    M.text(g, str, x, y, { size, family: D, weight: 700, color }); g.restore();
    return w;
  }
  const capAt = (t) => TL.cues.some((c) => c.type === 'caption' && t >= c.t0 && t < c.t1);
  // the video's own name: timeline title, else its longest title cue, else the last fact / first sung line
  const TITLES = TL.cues.filter((c) => c.type === 'title' && c.text && c.text.trim()).sort((a, b) => b.text.length - a.text.length);
  const FACTS = SEQ.filter((c) => c.type === 'fact' && c.big);
  const firstLine = (() => { const l = SEQ.find((c) => c.type === 'lyric' && c.lines && c.lines.length); return l ? l.lines[0].words.map((w) => w.w).join(' ') : ''; })();
  const NAME = (TL.title && TL.title.trim()) || (TITLES[0] && TITLES[0].text) || (FACTS.length && FACTS[FACTS.length - 1].big) || firstLine;
  const FIRST = SEQ.length ? SEQ[0].t0 : Infinity;

  window.STYLE = {
    name: 'blueprint',
    fonts: [`700 100px "${D}"`, `500 40px "${D}"`, `400 30px "${MONO}"`, `500 30px "${MONO}"`],
    bg(g, c) {
      const { t, M } = c;
      g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
      const dense = DENSE(c.cue);
      const step = dense ? 24 : 48;
      g.fillStyle = P.grid;
      for (let x = 0; x <= W; x += step) g.fillRect(x, 0, 1, H);
      for (let y = 0; y <= H; y += step) g.fillRect(0, y, W, 1);
      g.fillStyle = P.grid2;
      for (let x = 0; x <= W; x += 240) g.fillRect(x, 0, 1, H);
      for (let y = 0; y <= H; y += 240) g.fillRect(0, y, W, 1);
      // construction drawing of the current main cue: draws on, erases fast at the end
      const cue = c.cue;
      if (!cue) { // before the first cue: a finished title sheet (frame 0 is never empty)
        if (t < FIRST && NAME && !(SEQ[0] && SEQ[0].type === 'title' && SEQ[0].t0 <= 0)) {
          const first = SEQ[0], items = first ? DRAW.get(first) : [];
          const o = isFinite(FIRST) ? 1 - M.map(t, FIRST - 0.25, FIRST) : 1;
          g.globalAlpha = o; for (const it of items || []) drawItem(g, it, 1); g.globalAlpha = 1;
          window.STYLE.cues.title(g, { text: NAME, t0: 0, t1: FIRST }, { t, lt: t, dur: isFinite(FIRST) ? FIRST : 1e9 });
        }
        return;
      }
      const items = DRAW.get(cue) || [], lt = t - cue.t0, dur = cue.t1 - cue.t0;
      const out = M.map(lt, dur - 0.3, dur);
      for (const it of items) drawItem(g, it, M.e(lt, it.d, it.d + 1.1, M.ease.inOutCubic) * (1 - out));
      // choruses: a new part is drafted on every downbeat
      if (dense) {
        const DB = M.A.downbeats, i = M.lastOf(DB, t);
        for (let k = Math.max(0, i - 3); k <= i; k++) {
          if (DB[k] < cue.t0) continue;
          const r = M.rng(k * 31 + 5), ll = t - DB[k];
          const x = MG + r() * (W - MG * 2), y = 140 + r() * 640, rr = 40 + r() * 120;
          const fade = k < i - 2 ? 1 - M.map(t - DB[i], 0, 0.3) : 1;
          g.globalAlpha = fade;
          drawItem(g, { k: 'circle', x, y, r: rr }, M.e(ll, 0, 0.35, M.ease.outCubic));
          drawItem(g, { k: 'center', x, y, r: rr + 20 }, M.e(ll, 0.05, 0.4));
          g.globalAlpha = 1;
        }
      }
    },
    cues: {
      title(g, cue, c) {
        const { lt, dur, t } = c;
        const out = M.ease.inExpo(M.map(lt, dur - 0.25, dur));
        const text = cue.text.toUpperCase(), maxW = W - MG * 2;
        let rows, size;
        const lay0 = (n, s) => 560 - (n - 1) * s * 0.45 + s * 0.36;
        const fits = (n, s) => { const b = lay0(n, s); return b - s * 0.72 - 60 >= MG && b + (n - 1) * s * 0.92 + (cue.sub ? 100 : s * 0.25) <= H - MG; };
        for (const s of [300, 260, 230, 200, 170, 150, 130, 115]) { rows = M.wrap(g, text, maxW, { size: s, family: D, weight: 700 }); size = s; if (rows.length <= 2 || (s <= 170 && fits(rows.length, s))) break; }
        let base0 = lay0(rows.length, size);
        const over = base0 + (rows.length - 1) * size * 0.92 + (cue.sub ? 100 : size * 0.25) - (H - MG);
        if (over > 0) base0 = Math.max(MG + 60 + size * 0.72, base0 - over);
        g.globalAlpha = 1 - out;
        const fresh = cue.t0 <= 0;
        let maxR = 0;
        rows.forEach((r, i) => {
          const y = base0 + i * size * 0.92;
          const w = M.measure(g, r, { size, family: D, weight: 700 }); maxR = Math.max(maxR, w);
          // construction lines at baseline and cap height
          g.strokeStyle = P.faint; g.lineWidth = 1.5;
          line(g, 0, y + 0.5, W, y + 0.5, fresh ? 1 : M.e(lt, 0, 0.6));
          line(g, W, y - size * 0.72, 0, y - size * 0.72, fresh ? 1 : M.e(lt, 0.05, 0.65));
          hidden(g, r, MG, y, size, 0.55 * (1 - M.e(lt, 0.5 + i * 0.15, 0.8 + i * 0.15)));
          machined(g, r, MG, y, size, fresh ? 1 : M.e(lt, 0.25 + i * 0.15, 0.95 + i * 0.15, M.ease.outCubic));
        });
        const topY = base0 - size * 0.72;
        dimH(g, MG, MG + maxR, topY - 60, topY - 10, fresh ? 1 : M.e(lt, 0.3, 1.1), (cue.kicker || '').toUpperCase());
        if (cue.sub) {
          const a = fresh ? 1 : M.e(lt, 0.9, 1.3);
          g.globalAlpha = a * (1 - out);
          const y = base0 + (rows.length - 1) * size * 0.92 + 90;
          M.text(g, 'NOTE —', MG, y, { size: 28, family: MONO, weight: 500, color: P.mute });
          const ss = Math.max(28, M.fit(g, cue.sub, W - MG * 2 - 130, { family: D, weight: 500 }, 28, 40));
          M.text(g, cue.sub, MG + 130, y, { size: ss, family: D, weight: 500, color: P.ink });
        }
        g.globalAlpha = 1;
      },

      lyric(g, cue, c) {
        const { t } = c;
        const li = M.lineAt(cue, t), ln = cue.lines[li];
        if (!ln) return;
        const nx = cue.lines[li + 1], end = Math.min(nx ? nx.t0 - 0.02 : cue.t1 - 0.1, ln.t1 + 1.6);
        if (t < ln.t0 - 0.3 || t > end + 0.15) return;
        const ex = M.map(t, end, end + 0.15);
        const maxW = W - MG * 2, words = ln.words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
        let lay, size;
        const sizes = cue.hero ? [240, 220, 200, 180, 160, 140, 120] : [190, 170, 150, 130, 115];
        for (const s of sizes) { lay = M.layoutWords(g, words, { size: s, family: D, weight: 700, maxW, lineH: 0.95 }); size = s; if (lay.rows <= 2) break; }
        const bottom = capAt(t) ? 840 : 860;
        const base0 = bottom - (lay.rows - 1) * size * 0.95;
        g.globalAlpha = 1 - ex;
        // annotation: line index and section with a leader
        const top = base0 - size * 0.75, pin = M.e(t, ln.t0 - 0.3, ln.t0 + 0.2);
        g.strokeStyle = P.line; g.lineWidth = 1.5;
        line(g, MG, top - 120, MG + 60, top - 120, pin);
        M.text(g, `SHEET ${pad2(li + 1)}/${pad2(cue.lines.length)}  ·  ${(cue.section || 'verse').toUpperCase()}`, MG + 80, top - 112, { size: 26, family: MONO, weight: 500, color: P.mute });
        // dimension rides along over the sung word
        let cur = -1; lay.forEach((w, i) => { if (t >= w.s - 0.06) cur = i; });
        lay.forEach((w, i) => {
          const x = MG + w.x, y = base0 + w.y, lt = t - w.s + 0.06;
          g.strokeStyle = P.faint; g.lineWidth = 1;
          if (i === 0 || lay[i - 1].row !== w.row) line(g, 0, y + 0.5, W, y + 0.5, pin);
          if (lt < 0.2) hidden(g, w.w, x, y, size, 0.5 * (1 - M.map(lt, 0, 0.2)));
          if (lt >= 0) machined(g, w.w, x, y, size, M.e(lt, 0, 0.16, M.ease.outCubic));
        });
        if (cur >= 0) {
          const keys = lay.map((w) => [w.s - 0.06, w]);
          const xs = M.track(t, keys.map(([s, w]) => [s, MG + w.x]), 0.85, 3.2), xe = M.track(t, keys.map(([s, w]) => [s, MG + w.x + w.width]), 0.85, 3.2);
          const ys = M.track(t, keys.map(([s, w]) => [s, base0 + w.y]), 0.85, 3.2);
          const wcur = lay[cur], lt = t - wcur.s + 0.06;
          dimH(g, xs, xe, ys - size * 0.86, ys - size * 0.74, M.e(lt, 0, 0.18) + (cur > 0 ? 1 : 0), null, P.orange, 2.5);
          g.fillStyle = P.orange; g.fillRect(xs, ys + size * 0.1, (xe - xs), 6);
        }
        g.globalAlpha = 1;
      },

      fact(g, cue, c) {
        const { lt, dur } = c;
        const out = M.ease.inExpo(M.map(lt, dur - 0.25, dur));
        g.globalAlpha = 1 - out;
        const big = cue.big, size = Math.min(320, M.fit(g, big, W - MG * 2 - 40, { family: D, weight: 700 }, 120, 320));
        const y = 600, bw = M.measure(g, countStr(big, 1), { size, family: D, weight: 700 });
        g.strokeStyle = P.faint; g.lineWidth = 1.5; line(g, 0, y + 0.5, W, y + 0.5, M.e(lt, 0, 0.5));
        const p = M.e(lt, 0.05, 0.5, M.ease.outCubic);
        machined(g, countStr(big, p), MG, y, size, M.e(lt, 0.05, 0.45, M.ease.outCubic));
        dimH(g, MG, MG + bw, y - size * 0.72 - 60, y - size * 0.72 - 10, M.e(lt, 0.2, 0.9), (cue.kicker || '').toUpperCase());
        // callout leader from the value to the label
        const la = M.e(lt, 0.45, 0.9);
        g.strokeStyle = P.line; g.lineWidth = 1.5;
        const lx = MG + 30, ly = y + 40;
        if (cue.label) poly(g, [[lx, ly], [lx, ly + 70], [lx + 50, ly + 70]], la);
        g.globalAlpha = la * (1 - out);
        const lines = M.wrap(g, cue.label || '', 1300, { size: 54, family: D, weight: 500 });
        lines.forEach((l, i) => M.text(g, l, lx + 70, ly + 88 + i * 62, { size: 54, family: D, weight: 500, color: P.ink }));
        if (cue.note) M.text(g, 'NOTE — ' + cue.note.toUpperCase(), lx + 70, ly + 88 + lines.length * 62 + 20, { size: 26, family: MONO, weight: 500, color: P.mute });
        g.globalAlpha = 1;
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        const out = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
        g.globalAlpha = 1 - out;
        const n = cue.items.length, x0 = MG, x1 = W - MG, top = n > 4 ? 190 : 250, rowH = Math.min(150, (H - MG - top) / Math.max(1, n));
        const bs = Math.min(120, rowH * 0.8), br = Math.min(30, rowH * 0.22);
        const head = [(cue.kicker || '').toUpperCase(), `PART NO. 01–${pad2(n)}`].filter(Boolean).join(' — ');
        M.text(g, head, x0, top - 40, { size: 28, family: MONO, weight: 500, color: P.mute });
        g.strokeStyle = P.line; g.lineWidth = 2; line(g, x0, top, x1, top, M.e(lt, 0, 0.4));
        const i = M.lastOf(cue.items, t);
        cue.items.forEach((it, k) => {
          const rl = t - it.t; if (rl < 0) return;
          const y = top + k * rowH, base = y + rowH * 0.75;
          g.strokeStyle = P.line; g.lineWidth = 1.5; line(g, x0, y + rowH, x1, y + rowH, M.e(rl, 0, 0.3));
          // balloon
          g.strokeStyle = k === i ? P.orange : P.line; g.lineWidth = k === i ? 3 : 1.5;
          g.beginPath(); g.arc(x0 + 40, y + rowH / 2, br, -Math.PI / 2, -Math.PI / 2 + M.TAU * M.e(rl, 0, 0.25)); g.stroke();
          M.text(g, String(k + 1), x0 + 40, y + rowH / 2 + br * 0.37, { size: br, family: MONO, weight: 500, color: k === i ? P.orange : P.ink, align: 'center' });
          const bw = M.measure(g, countStr(it.big, 1), { size: bs, family: D, weight: 700 });
          machined(g, countStr(it.big, M.e(rl, 0.02, 0.35, M.ease.outCubic)), x0 + 110, base, bs, M.e(rl, 0, 0.18));
          g.globalAlpha = M.e(rl, 0.1, 0.3) * (1 - out);
          const lab = (it.label || '').toUpperCase(), ls = Math.max(22, M.fit(g, lab, x1 - x0 - 110 - bw - 60, { family: MONO, weight: 500 }, 22, 34));
          if (lab) M.text(g, lab, x1, base - 20, { size: ls, family: MONO, weight: 500, color: P.ink, align: 'right' });
          g.globalAlpha = 1 - out;
        });
        g.globalAlpha = 1;
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const out = M.ease.inExpo(M.map(lt, dur - 0.22, dur));
        const p = M.e(lt, 0, 0.35, M.ease.outCubic);
        const y = H - MG - 6;
        g.globalAlpha = 1 - out;
        g.strokeStyle = P.line; g.fillStyle = P.line; g.lineWidth = 1.5;
        poly(g, [[MG + 260, y - 46], [MG + 30, y - 46], [MG, y - 16]], p);
        if (p > 0.95) arrowHead(g, MG, y - 16, Math.atan2(30, -30), 14);
        g.globalAlpha = M.e(lt, 0.15, 0.4) * (1 - out);
        M.text(g, 'NOTE', MG + 40, y - 58, { size: 24, family: MONO, weight: 500, color: P.mute });
        M.text(g, cue.text.toUpperCase(), MG + 280, y - 34, { size: 38, family: D, weight: 500, color: P.ink, tracking: 0.02 });
        g.globalAlpha = 1;
      },

      cta(g, cue, c) {
        const { lt } = c;
        const bx = 200, by = 150, bw = W - 400, bh = 780;
        g.strokeStyle = P.line; g.lineWidth = 2;
        poly(g, [[bx, by], [bx + bw, by], [bx + bw, by + bh], [bx, by + bh]], M.e(lt, 0, 1.0, M.ease.inOutCubic), true);
        if (cue.kicker) { g.lineWidth = 1.5; line(g, bx, by + 90, bx + bw, by + 90, M.e(lt, 0.4, 1.0)); }
        const kp = M.e(lt, 0.6, 1.0); g.globalAlpha = kp;
        M.text(g, (cue.kicker || '').toUpperCase(), bx + 50, by + 58, { size: 26, family: MONO, weight: 500, color: P.mute });
        g.globalAlpha = 1;
        const src = (cue.text && cue.text.trim()) || NAME || '';
        let lines = src.split('|').map((s) => s.trim().toUpperCase()).filter(Boolean);
        let size = Math.min(180, ...lines.map((l) => M.fit(g, l, bw - 100, { family: D, weight: 700 }, 80, 180)));
        if (lines.some((l) => M.measure(g, l, { size, family: D, weight: 700 }) > bw - 100)) { // too long even at 80 px: wrap
          const wr = lines.flatMap((l) => M.wrap(g, l, bw - 100, { size: 120, family: D, weight: 700 }));
          if (wr.length <= 4) { lines = wr; size = Math.min(120, ...lines.map((l) => M.fit(g, l, bw - 100, { family: D, weight: 700 }, 80, 120))); }
        }
        // content height; with nothing below the lettering, centre it in the frame
        const bodyH = (lines.length - 1) * size * 0.92 + size * 0.8 + (cue.date ? 210 : 0) + (cue.sub ? 100 : 0);
        const y0 = by + 120 + (!cue.date && !cue.sub ? Math.max(0, (bh - 120 - 60 - bodyH) / 2) : 0);
        lines.forEach((l, i) => {
          const y = y0 + size * 0.8 + i * size * 0.92;
          hidden(g, l, bx + 50, y, size, 0.5 * (1 - M.e(lt, 1.0 + i * 0.2, 1.4 + i * 0.2)));
          machined(g, l, bx + 50, y, size, M.e(lt, 0.8 + i * 0.2, 1.5 + i * 0.2, M.ease.outCubic));
        });
        let y = y0 + size * 0.8 + (lines.length - 1) * size * 0.92 + 60;
        if (cue.date) {
          const dw = M.measure(g, cue.date, { size: 60, family: D, weight: 700 }) + 60;
          const dp = M.e(lt, 1.6, 2.0, M.ease.outCubic);
          g.fillStyle = P.orange; g.fillRect(bx + 50, y, dw * dp, 96);
          if (dp > 0.6) M.text(g, cue.date, bx + 80, y + 70, { size: 60, family: D, weight: 700, color: P.navy });
          dimH(g, bx + 50, bx + 50 + dw, y - 30, y - 4, M.e(lt, 2.0, 2.6), null, P.ink);
          y += 150;
        }
        if (cue.sub) {
          g.globalAlpha = M.e(lt, 2.4, 2.9);
          M.wrap(g, cue.sub.toUpperCase(), bw - 100, { size: 28, family: MONO, weight: 500 }).forEach((l, i) => M.text(g, l, bx + 50, y + i * 40, { size: 28, family: MONO, weight: 500, color: P.ink }));
          g.globalAlpha = 1;
        }
      },
    },
    post(g, c) { c.M.vignette(g, c.W, c.H, 0.28, '5,20,40'); c.M.grain(g, c.W, c.H, c.frame, 0.04); },
  };
})();
