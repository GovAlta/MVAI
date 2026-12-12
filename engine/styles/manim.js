/* STYLE: manim — a 3Blue1Brown / manim math-explainer look.
 * Flat 0E0E10 stage, faint blueD number plane, manim palette with fixed meanings:
 * white = text, blue 58C4DD = the word being sung, teal 5CD0B3 = the figure, green 83C167 = f(x),
 * gold F0AC5F = the bridge construction, pure yellow FFFF00 = Flash / Indicate only (sparingly).
 * Serif type (Cormorant Garamond, the italic for variables) is Written: outline first, then fill, lagged
 * per glyph. Shapes ShowCreation then fill at 25%. Shapes Transform between lines. Numbers move as
 * smooth trackers. Camera never moves. Easing is manim's `smooth` sigmoid. No grain, no texture.
 * Source spec: github.com/cth9191/animate (styles/math).
 */
(function () {
  const MC = { bg: '#0E0E10', white: '#FFFFFF', grey: '#BBBBBB', greyC: '#888888', greyD: '#444444', blueD: '#29ABCA',
    blue: '#58C4DD', teal: '#5CD0B3', green: '#83C167', gold: '#F0AC5F', yellowP: '#FFFF00' };
  const SERIF = 'Fraunces', MONO = 'JetBrains Mono';
  const W = 1920, H = 1080, MG = 96;
  const TL = window.TIMELINE || { cues: [] };
  const SEQ = TL.cues.filter((c) => c.type !== 'caption').slice().sort((a, b) => a.t0 - b.t0);
  const PREV = new Map(SEQ.map((c, i) => [c, SEQ[i - 1] || null]));

  // ---- manim rate functions
  const sig = (x) => 1 / (1 + Math.exp(-x));
  const smoothM = (u) => { u = M.clamp(u); return (sig(10 * (u - 0.5)) - sig(-5)) / (sig(5) - sig(-5)); };
  const thereBack = (u) => smoothM(u < 0.5 ? 2 * u : 2 - 2 * u);
  const run = (t, t0, d) => smoothM((t - t0) / d);
  function keysM(ks, t) {
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return M.lerp(ks[i - 1][1], ks[i][1], smoothM((t - ks[i - 1][0]) / Math.max(0.001, ks[i][0] - ks[i - 1][0])));
    return ks[ks.length - 1][1];
  }
  // a film with no song structure (no pre/chorus/bridge sections) still varies: every other lyric cue gets the f(x) graph
  const STRUCT = SEQ.some((c) => c.type === 'lyric' && /^(pre|chorus|bridge)$/.test(c.section || ''));
  const LYR = SEQ.filter((c) => c.type === 'lyric');
  const secOf = (cue) => { const s = cue.section || 'verse'; if (STRUCT || s === 'outro') return s; return LYR.indexOf(cue) % 2 === 1 ? 'chorus' : s; };
  // the film's name for frame 0 / gaps / an empty end card: the video's own title, else its first title card, else its last fact
  const NAMEC = SEQ.find((c) => c.type === 'title' && c.text && c.t0 <= 1), LASTF = SEQ.filter((c) => c.type === 'fact' && c.big).pop();
  const NAME = TL.title || (NAMEC && NAMEC.text) || (LASTF && LASTF.big) || '';
  const NAMEK = !TL.title && !NAMEC && LASTF ? LASTF.kicker || '' : '';
  function rest(g, a, p = 1) { // the figure over the film's name, Written (p) and faded (a)
    drawShape(g, SHAPES[0], W / 2, 400, FIG.r, MC.teal, p, p, a);
    if (NAMEK) writeStr(g, NAMEK, W / 2, 596, fitS(g, NAMEK, W - MG * 2, 44, 30, true), p, { align: 'center', it: true, color: MC.grey, alpha: a });
    if (NAME) { const sz = fitS(g, NAME, W - MG * 2, 96, 56); wrapS(g, NAME, W - MG * 2, sz).slice(0, 2).forEach((r, i) => writeStr(g, r, W / 2, 722 + i * sz * 1.05, sz, p, { align: 'center', alpha: a })); }
  }
  const capAt = (t) => TL.cues.some((c) => c.type === 'caption' && t >= c.t0 && t < c.t1);

  // ---- Write: per glyph, the outline draws on over the first half, the fill fades in over the second
  const font = (size, it, w = 500) => `${it ? 'italic ' : ''}${w} ${size}px "${SERIF}"`;
  function glyphs(g, str, size, it) { g.font = font(size, it); const out = []; let x = 0; for (const ch of str) { const w = g.measureText(ch).width; out.push({ ch, x, w }); x += w; } return { list: out, w: x }; }
  function writeStr(g, str, x, y, size, p, o = {}) {
    const it = !!o.it, color = o.color || MC.white, lag = o.lag ?? 1.3, alpha = o.alpha ?? 1;
    const G = glyphs(g, str, size, it), x0 = o.align === 'center' ? x - G.w / 2 : o.align === 'right' ? x - G.w : x;
    if (p <= 0 || alpha <= 0) return G.w;
    g.save(); g.font = font(size, it); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.lineJoin = 'round'; g.lineCap = 'round';
    const vis = G.list.filter((c) => c.ch !== ' '), n = vis.length;
    vis.forEach((c, i) => {
      const pi = M.clamp(p * (1 + lag) - (lag * i) / Math.max(1, n - 1));
      if (pi <= 0) return;
      const dashP = smoothM(pi * 2), fillA = smoothM(pi * 2 - 1);
      if (fillA < 1) { g.globalAlpha = alpha * (1 - fillA * 0.9); g.setLineDash([dashP * size * 4, 99999]); g.lineWidth = Math.max(1.4, size * 0.02); g.strokeStyle = color; g.strokeText(c.ch, x0 + c.x, y); g.setLineDash([]); }
      if (fillA > 0) { g.globalAlpha = alpha * fillA; g.fillStyle = color; g.fillText(c.ch, x0 + c.x, y); }
    });
    g.restore();
    return G.w;
  }
  const textW = (g, str, size, it) => { g.font = font(size, it); return g.measureText(str).width; };
  function wrapS(g, str, maxW, size, it) { const ws = str.split(' '), out = []; let l = ''; for (const w of ws) { const tt = l ? l + ' ' + w : w; if (textW(g, tt, size, it) > maxW && l) { out.push(l); l = w; } else l = tt; } if (l) out.push(l); return out; }

  // ---- shapes as 96 points on a unit outline, starting at the top, clockwise, evenly by length
  const NPT = 96;
  function resample(poly) {
    const P = [...poly, poly[0]]; let L = 0; const seg = [];
    for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(l); L += l; }
    const out = []; let k = 0, acc = 0;
    for (let i = 0; i < NPT; i++) {
      const d = L * i / NPT; while (acc + seg[k] < d) { acc += seg[k]; k++; }
      const u = (d - acc) / seg[k]; out.push([M.lerp(P[k][0], P[k + 1][0], u), M.lerp(P[k][1], P[k + 1][1], u)]);
    }
    return out;
  }
  const ngon = (n, r0 = 1, star = 0) => { const p = []; const m = star ? n * 2 : n; for (let i = 0; i < m; i++) { const a = -Math.PI / 2 + i * M.TAU / m, r = star && i % 2 ? r0 * star : r0; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };
  const SHAPES = [
    resample(ngon(64)),                       // circle
    resample([[0, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([x, y]) => [x * 0.86, y * 0.86])), // square
    resample(ngon(3, 1.1).map(([x, y]) => [x, y + 0.15])),                   // triangle
    resample(ngon(6)),                         // hexagon
    resample(ngon(5, 1.08, 0.48)),             // star
    resample(ngon(4, 1.05)),                   // diamond
  ];
  const LINE_IDX = new Map(); { let k = 0; for (const c of SEQ) if (c.type === 'lyric') c.lines.forEach((l) => LINE_IDX.set(l, k++)); }
  function drawShape(g, pts, cx, cy, r, color, strokeP, fillA, alpha = 1) {
    g.save(); g.globalAlpha = alpha;
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(cx + x * r, cy + y * r) : g.moveTo(cx + x * r, cy + y * r))); g.closePath();
    if (fillA > 0) { g.fillStyle = M.hex(color, 0.25 * fillA); g.fill(); }
    const L = 2 * Math.PI * r * 1.1;
    g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = color;
    if (strokeP < 1) g.setLineDash([L * strokeP, 1e5]);
    g.stroke(); g.setLineDash([]); g.restore();
  }
  function flash(g, x, y, u, r = 120, color = MC.yellowP) { // manim Flash: radial lines fly out and shrink
    if (u <= 0 || u >= 1) return;
    g.save(); g.strokeStyle = color; g.lineWidth = 4; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = i * M.TAU / 12, r0 = r * (0.55 + 0.6 * smoothM(u)), r1 = r * (0.55 + 0.6 * smoothM(Math.min(1, u * 1.6)));
      const a0 = Math.max(r0, r1 - 40 * (1 - u));
      g.beginPath(); g.moveTo(x + Math.cos(a) * a0, y + Math.sin(a) * a0); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.stroke();
    }
    g.restore();
  }
  function brace(g, x1, x2, y, p, color = MC.white) { // GrowFromCenter brace
    if (p <= 0) return;
    const mx = (x1 + x2) / 2, hw = (x2 - x1) / 2 * p, a = mx - hw, b = mx + hw, h = 34, q = Math.min(24, hw / 3);
    g.save(); g.strokeStyle = color; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(a, y); g.quadraticCurveTo(a, y + h / 2, a + q, y + h / 2); g.lineTo(mx - q, y + h / 2); g.quadraticCurveTo(mx, y + h / 2, mx, y + h);
    g.quadraticCurveTo(mx, y + h / 2, mx + q, y + h / 2); g.lineTo(b - q, y + h / 2); g.quadraticCurveTo(b, y + h / 2, b, y); g.stroke(); g.restore();
  }
  // numbers as trackers: 1,250,000 and 98.6 are one number each; years (19xx/20xx) are labels, they do not count
  const NUM = /\d[\d,]*(?:\.\d+)?/g, isYear = (m) => /^(19|20)\d\d$/.test(m);
  const nums = (s) => (String(s).match(NUM) || []).map((m) => (isYear(m) ? -1 : Number(m.replace(/,/g, ''))));
  const withNums = (s, vals) => { let k = 0; return String(s).replace(NUM, (m) => { const v = vals[k++]; if (isYear(m) || v == null || v < 0) return m;
    const dec = (m.split('.')[1] || '').length, r = dec ? v.toFixed(dec) : String(Math.round(v));
    return m.includes(',') ? r.replace(/^(\d+)/, (d) => Number(d).toLocaleString('en-US')) : r; }); };

  // ---- figure region (upper band) and the axes used by f(x)
  const AX = { x0: 150, x1: 1300, y: 300, top: 170, bot: 430 };
  const FIG = { x: 1580, y: 300, r: 120 };
  const f = (x) => Math.sin((x - AX.x0) / 1150 * Math.PI * 4) * 95 * Math.exp(-((x - AX.x0) / 1150) * 0.4);

  function sectionOf(cue) { return cue && cue.type === 'lyric' ? secOf(cue) : cue ? cue.type : 'none'; }
  // fit a serif string into maxW: the largest of the given size or smaller, never below min (then the caller wraps)
  const fitS = (g, str, maxW, size, min, it) => { const w = textW(g, str, size, it); return w <= maxW ? size : Math.max(min, Math.floor(size * maxW / w)); };

  window.STYLE = {
    name: 'manim',
    fonts: [`500 100px "${SERIF}"`, `italic 500 100px "${SERIF}"`, `500 40px "${SERIF}"`, `italic 500 40px "${SERIF}"`, `400 30px "${MONO}"`],
    bg(g, c) {
      const { t } = c;
      g.fillStyle = MC.bg; g.fillRect(0, 0, W, H);
      // number plane (always there; ShowCreation is the film's opening move, already complete at frame 0)
      g.strokeStyle = M.hex(MC.blueD, 0.16); g.lineWidth = 1.5;
      g.beginPath();
      for (let x = 60; x <= W; x += 120) { g.moveTo(x, 0); g.lineTo(x, H); }
      for (let y = 60; y <= H; y += 120) { g.moveTo(0, y); g.lineTo(W, y); }
      g.stroke();
      const cue = c.cue, sec = sectionOf(cue);
      if (!cue) { // frame 0 before the first cue, or a gap: a finished composition — the figure over the film's name
        const nx = SEQ.find((q) => q.t0 > t), pv = SEQ.filter((q) => q.t1 <= t).pop();
        const a = Math.min(1, pv ? (t - pv.t1) / 0.3 : 1, nx ? (nx.t0 - t) / 0.3 : 1);
        if (a <= 0) return;
        rest(g, a); return;
      }
      const lt = t - cue.t0, dur = cue.t1 - cue.t0, out = smoothM(M.map(lt, dur - 0.35, dur));
      // f(x) on axes during pre-chorus and chorus: axes -> ticks -> graph, a dot tracks the beat
      if (sec === 'pre' || sec === 'chorus') {
        const a = 1 - out;
        g.save(); g.globalAlpha = a;
        g.strokeStyle = MC.grey; g.lineWidth = 3;
        const pa = run(t, cue.t0, 0.8);
        g.beginPath(); g.moveTo(AX.x0, AX.y); g.lineTo(M.lerp(AX.x0, AX.x1, pa), AX.y); g.moveTo(AX.x0, AX.y); g.lineTo(AX.x0, M.lerp(AX.y, AX.top, pa)); g.moveTo(AX.x0, AX.y); g.lineTo(AX.x0, M.lerp(AX.y, AX.bot, pa)); g.stroke();
        const pt = run(t, cue.t0 + 0.5, 0.6);
        for (let x = AX.x0 + 115, i = 0; x < AX.x1; x += 115, i++) { if (i / 10 > pt) break; g.beginPath(); g.moveTo(x, AX.y - 10); g.lineTo(x, AX.y + 10); g.stroke(); }
        const pg = sec === 'pre' ? smoothM(M.map(t, cue.t0 + 0.8, cue.t1 - 1)) : run(t, cue.t0 + 0.6, 1.0);
        g.strokeStyle = MC.green; g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath(); const xe = M.lerp(AX.x0, AX.x1, pg);
        for (let x = AX.x0; x <= xe; x += 6) { const y = AX.y - f(x); x === AX.x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
        if (pg > 0.3) { g.globalAlpha = a * M.map(pg, 0.3, 0.6); M.text(g, 'f(x)', AX.x1 + 22, AX.y - f(AX.x1) - 14, { size: 44, family: SERIF, weight: 500, style: 'italic', color: MC.green }); g.globalAlpha = a; }
        if (sec === 'chorus') { // tracking dot: hops one tick per beat, smooth between
          const B = M.A.beats, bi = M.lastOf(B, t), u = bi >= 0 ? smoothM(M.map(t - B[bi], 0, 0.3)) : 0;
          const k = Math.max(0, bi - M.lastOf(B, cue.t0)), step = 57.5;
          const span = AX.x1 - AX.x0, xx = AX.x0 + ((k - 1 + u) * step % span + span) % span;
          const yy = AX.y - f(xx);
          g.setLineDash([8, 8]); g.strokeStyle = M.hex(MC.white, 0.5); g.lineWidth = 2; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, AX.y); g.stroke(); g.setLineDash([]);
          g.fillStyle = MC.white; g.beginPath(); g.arc(xx, yy, 11, 0, M.TAU); g.fill();
        }
        g.restore();
      }
      // bridge: a construction — circle, radius that turns a quarter on every downbeat, arc swept
      if (sec === 'bridge') {
        const a = 1 - out, cx = 1460, cy = 300, r = 150;
        g.save(); g.globalAlpha = a;
        const pc = run(t, cue.t0, 1.0);
        g.strokeStyle = MC.gold; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r, 0, M.TAU * pc); g.stroke();
        g.strokeStyle = MC.grey; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - r - 60, cy); g.lineTo(cx + r + 60, cy); g.moveTo(cx, cy - r - 40); g.lineTo(cx, cy + r + 40); g.stroke();
        let ang = 0; for (const d of M.A.downbeats) if (d > cue.t0 + 0.8 && d < cue.t1) ang += Math.PI / 2 * smoothM((t - d) / 0.5);
        const pr = run(t, cue.t0 + 0.6, 0.6);
        const ex = cx + Math.cos(-ang) * r * pr, ey = cy + Math.sin(-ang) * r * pr;
        g.strokeStyle = MC.white; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(ex, ey); g.stroke();
        const sw = (ang % M.TAU) || 0;
        if (pr >= 1 && sw > 0.01) { g.strokeStyle = MC.gold; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 46, 0, -sw, true); g.stroke(); }
        g.fillStyle = MC.white; g.beginPath(); g.arc(ex, ey, 10, 0, M.TAU); g.fill();
        if (pr >= 1) M.text(g, 'r', (cx + ex) / 2 + 18, (cy + ey) / 2 - 14, { size: 48, family: SERIF, weight: 500, style: 'italic', color: MC.white });
        g.restore();
      }
    },
    cues: {
      title(g, cue, c) {
        const { lt, dur } = c, fresh = cue.t0 <= 0;
        const out = smoothM(M.map(lt, dur - 0.3, dur));
        const a = 1 - out, maxW = W - MG * 2;
        let size = 190, rows;
        for (const s of [190, 170, 150, 130]) { rows = wrapS(g, cue.text, maxW, s); size = s; if (rows.length <= 2) break; }
        const y0 = 540 - (rows.length - 1) * size * 0.5 + size * 0.3;
        if (cue.kicker) writeStr(g, cue.kicker, W / 2, y0 - size - 30, 44, fresh ? 1 : run(lt, 0, 0.8), { align: 'center', color: MC.grey, it: true, alpha: a });
        rows.forEach((r, i) => writeStr(g, r, W / 2, y0 + i * size * 1.0, size, fresh ? 1 : run(lt, 0.15 + i * 0.25, 1.0), { align: 'center', alpha: a }));
        const yl = y0 + (rows.length - 1) * size + 60, wl = Math.max(...rows.map((r) => textW(g, r, size)));
        const pl = fresh ? 1 : run(lt, 0.9, 0.6);
        g.globalAlpha = a; g.strokeStyle = MC.blue; g.lineWidth = 4; g.beginPath(); g.moveTo(W / 2 - wl / 2, yl); g.lineTo(W / 2 - wl / 2 + wl * pl, yl); g.stroke(); g.globalAlpha = 1;
        if (cue.sub) writeStr(g, cue.sub, W / 2, yl + 80, 46, fresh ? 1 : run(lt, 1.2, 0.9), { align: 'center', color: MC.grey, alpha: a });
      },

      lyric(g, cue, c) {
        const { t, lt, dur } = c, sec = secOf(cue);
        const li = M.lineAt(cue, t), ln = cue.lines[li];
        // figure: Write on at cue start, Transform between lines, Indicate on chorus downbeats
        if (sec !== 'bridge' && ln) {
          const k = LINE_IDX.get(ln) || 0, A = SHAPES[(k + SHAPES.length - 1) % SHAPES.length], B = SHAPES[k % SHAPES.length];
          const u = li === 0 ? 1 : run(t, ln.t0 - 0.1, 0.8);
          const pts = A.map((p, i) => [M.lerp(p[0], B[i][0], u), M.lerp(p[1], B[i][1], u)]);
          const fresh = PREV.get(cue) && PREV.get(cue).type === 'lyric' && secOf(PREV.get(cue)) !== 'bridge';
          const sp = fresh ? 1 : run(lt, 0, 0.9), fa = fresh ? 1 : run(lt, 0.6, 0.5);
          const exitP = smoothM(M.map(lt, dur - 0.3, dur));
          let r = FIG.r * (1 - 0.3 * exitP), col = MC.teal;
          const outro = sec === 'outro';
          if (outro) r *= M.lerp(1, 0.35, smoothM(M.map(lt, 0, dur - 0.5)));
          if (sec === 'chorus') {
            const DB = M.A.downbeats, di = M.lastOf(DB, t), dl = di >= 0 ? t - DB[di] : 9;
            if (dl < 0.45) { const v = thereBack(dl / 0.45); r *= 1 + 0.18 * v; if (di % 4 === 0) col = MC.yellowP; }
          }
          drawShape(g, pts, FIG.x, FIG.y, r, col, sp, fa, 1 - exitP);
          if (sec === 'chorus') { const DB = M.A.downbeats, di = M.lastOf(DB, t); if (di >= 0 && di % 8 === 0 && DB[di] >= cue.t0) flash(g, FIG.x, FIG.y, (t - DB[di]) / 0.45, FIG.r * 1.5); }
        }
        if (!ln) return;
        const nx = cue.lines[li + 1], end = Math.min(nx ? nx.t0 - 0.02 : cue.t1 - 0.1, ln.t1 + 1.6);
        const prevL = cue.lines[li - 1];
        const drawLine = (L, alpha, dy) => {
          const hero = !!cue.hero, maxW = W - MG * 2;
          let size, lay;
          const bottom = capAt(t) ? 820 : 870, minS = hero ? 112 : 114;
          // tuned sizes first; a long line keeps shrinking (not below 72) until it stays under the figure / graph band
          for (const s of hero ? [170, 150, 135, 120, 112, 100, 90, 80, 72] : [140, 126, 114, 100, 90, 80, 72]) {
            lay = M.layoutWords(g, L.words, { size: s, family: SERIF, weight: 500, maxW, lineH: 1.05, align: 'center' }); size = s;
            if ((lay.rows <= 2 || s <= minS) && bottom - (lay.rows - 1) * s * 1.05 - s * 0.75 >= 450) break;
          }
          const base0 = bottom - (lay.rows - 1) * size * 1.05;
          let cur = -1; L.words.forEach((w, i) => { if (t >= w.s - 0.06) cur = i; });
          const done = t > L.t1 + 0.1;
          lay.forEach((w, i) => {
            const p = run(t, w.s - 0.07, 0.32);
            writeStr(g, w.w, W / 2 + w.x, base0 + w.y + dy, size, p, { color: i === cur && !done ? MC.blue : MC.white, alpha, lag: 0.9 });
          });
        };
        if (prevL) { const pe = Math.min(ln.t0 - 0.02, prevL.t1 + 1.6); if (t >= pe && t < pe + 0.2) drawLine(prevL, 1 - smoothM(M.map(t, pe, pe + 0.2)), -30 * smoothM(M.map(t, pe, pe + 0.2))); }
        if (t > end + 0.2) return;
        const ex = smoothM(M.map(t, end, end + 0.2));
        drawLine(ln, 1 - ex, -30 * ex);
      },

      fact(g, cue, c) {
        const { lt, dur } = c, out = smoothM(M.map(lt, dur - 0.3, dur)), a = 1 - out;
        const target = nums(cue.big), vals = target.map((v) => (v < 10 ? v : v * smoothM(M.map(lt, 0.1, 0.6))));
        const str = withNums(cue.big, vals);
        const size = Math.min(230, M.fit(g, cue.big, W - MG * 2 - 100, { family: SERIF, weight: 500 }, 100, 230));
        const y = 560;
        if (cue.kicker) writeStr(g, cue.kicker, W / 2, y - size * 0.82 - 50, fitS(g, cue.kicker, W - MG * 2, 48, 32, true), run(lt, 0, 0.6), { align: 'center', it: true, color: MC.grey, alpha: a });
        const bw = textW(g, withNums(cue.big, target), size);
        // the number is a tracker: drawn already-written, its digits move smoothly
        writeStr(g, str, W / 2, y, size, run(lt, 0.05, 0.8), { align: 'center', alpha: a });
        brace(g, W / 2 - bw / 2, W / 2 + bw / 2, y + 40, run(lt, 0.7, 0.5));
        g.globalAlpha = 1;
        let yy = y + 150;
        if (cue.label) wrapS(g, cue.label, 1400, 54).slice(0, 3).forEach((l, i) => { writeStr(g, l, W / 2, yy, 54, run(lt, 1.0 + i * 0.15, 0.8), { align: 'center', color: MC.blue, alpha: a }); yy += 64; });
        if (cue.note) writeStr(g, cue.note, W / 2, yy + 10, fitS(g, cue.note, W - MG * 2, 40, 30, true), run(lt, 1.3, 0.7), { align: 'center', color: MC.grey, it: true, alpha: a });
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c, out = smoothM(M.map(lt, dur - 0.25, dur)), a = 1 - out;
        const i = M.lastOf(cue.items, t); if (i < 0) return;
        const it = cue.items[i], pv = cue.items[i - 1], rl = t - it.t, y = 540;
        const size = Math.min(210, ...cue.items.map((x) => fitS(g, x.big, W - MG * 2 - 100, 210, 110)));
        if (cue.kicker) writeStr(g, cue.kicker, W / 2, 250, 48, run(lt, 0, 0.5), { align: 'center', it: true, color: MC.grey, alpha: a });
        const nT = nums(it.big), nP = pv ? nums(pv.big) : nT.map(() => 0);
        const u = smoothM(M.map(rl, 0, 0.6));
        if (false) {
          // TransformMatchingTex: the numbers glide to their new values, the new words Write in
          const s = withNums(it.big, nT.map((v, k) => M.lerp(nP[k], v, u)));
          writeStr(g, s, W / 2, y, size, 1, { align: 'center', alpha: a });
        } else {
          if (pv && rl < 0.12) writeStr(g, pv.big, W / 2, y - 140 * smoothM(rl / 0.12), size, 1, { align: "center", alpha: a * (1 - smoothM(rl / 0.12)) });
          const s = nT.length ? withNums(it.big, nT.map((v) => (v < 10 ? v : v * smoothM(M.map(rl, 0, 0.45))))) : it.big;
          writeStr(g, s, W / 2, y, size, pv ? run(rl, 0.08, 0.35) : run(rl, 0.05, 0.5), { align: 'center', alpha: a });
        }
        // brace width is a tracker that follows the value
        let bw = textW(g, cue.items[0].big, size); cue.items.forEach((x, k) => { if (k) bw += (textW(g, x.big, size) - textW(g, cue.items[k - 1].big, size)) * smoothM((t - x.t) / 0.5); });
        g.globalAlpha = a; brace(g, W / 2 - bw / 2, W / 2 + bw / 2, y + 40, run(lt, 0.2, 0.4)); g.globalAlpha = 1;
        if (it.label) wrapS(g, it.label, 1400, 56).slice(0, 2).forEach((l, k) => writeStr(g, l, W / 2, y + 150 + k * 64, 56, run(rl, 0.1 + k * 0.1, 0.5), { align: 'center', color: MC.blue, alpha: a }));
        const yd = it.label && wrapS(g, it.label, 1400, 56).length > 1 ? y + 300 : y + 240;
        // progress: one dot per item
        cue.items.forEach((_, k) => { g.globalAlpha = a; g.fillStyle = k <= i ? MC.white : MC.greyD; g.beginPath(); g.arc(W / 2 + (k - (cue.items.length - 1) / 2) * 44, yd, 9, 0, M.TAU); g.fill(); });
        g.globalAlpha = 1;
      },

      caption(g, cue, c) {
        const { lt, dur } = c, a = 1 - smoothM(M.map(lt, dur - 0.25, dur));
        if (!cue.text) return;
        const size = 46, rows = wrapS(g, cue.text, W - MG * 2 - 60, size).slice(0, 2), w = Math.max(...rows.map((r) => textW(g, r, size))) + 60, y = 972 - (rows.length - 1) * 58;
        g.globalAlpha = a * run(lt, 0, 0.35); g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(W / 2 - w / 2, y - 56, w, 78 + (rows.length - 1) * 58); g.globalAlpha = 1;
        rows.forEach((r, i) => writeStr(g, r, W / 2, y + i * 58, size, run(lt, 0.05 + i * 0.2, 0.7), { align: 'center', alpha: a, lag: 1.1 }));
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        // an empty end card falls back to the film's own title, else its last fact (with that fact's kicker)
        const empty = !(cue.text || '').trim(), kicker = cue.kicker || '';
        if (empty && !cue.date && !cue.sub && !kicker) { rest(g, 1, run(lt, 0, 1.2)); return; }
        const maxW = W - MG * 2;
        let lines = (empty ? NAME : cue.text).split('|').map((s) => s.trim()).filter(Boolean);
        let size = Math.min(150, ...lines.map((l) => fitS(g, l, maxW, 150, 100)));
        lines = lines.flatMap((l) => wrapS(g, l, maxW, size)).slice(0, 4);
        const y0 = 330;
        if (kicker) writeStr(g, kicker, W / 2, 190, 40, run(lt, 0, 0.8), { align: 'center', it: true, color: MC.grey });
        lines.forEach((l, i) => writeStr(g, l, W / 2, y0 + i * size, size, run(lt, 0.3 + i * 0.3, 1.0), { align: 'center' }));
        let y = y0 + (lines.length - 1) * size + 140;
        if (cue.date) {
          const dw = textW(g, cue.date, 72), x1 = W / 2 - dw / 2 - 30, x2 = W / 2 + dw / 2 + 30, ya = y - 70, yb = y + 30;
          writeStr(g, cue.date, W / 2, y, 72, run(lt, 1.4, 0.9), { align: 'center', color: MC.blue });
          // SurroundingRectangle by ShowCreation, then one Circumscribe in pure yellow
          const pr = run(lt, 2.2, 0.8), per = 2 * (x2 - x1 + yb - ya);
          g.strokeStyle = MC.blue; g.lineWidth = 4; g.setLineDash([per * pr, 1e5]); g.strokeRect(x1, ya, x2 - x1, yb - ya); g.setLineDash([]);
          const cu = M.map(lt, 3.2, 4.2);
          if (cu > 0 && cu < 1) { const s0 = per * smoothM(cu), len = per * 0.3 * thereBack(cu); g.strokeStyle = MC.yellowP; g.lineWidth = 6; g.setLineDash([len, per]); g.lineDashOffset = -s0 + len; g.strokeRect(x1 - 12, ya - 12, x2 - x1 + 24, yb - ya + 24); g.setLineDash([]); g.lineDashOffset = 0; }
          y += 120;
        }
        if (cue.sub) wrapS(g, cue.sub, 1500, 40).forEach((l, i) => writeStr(g, l, W / 2, y + i * 54, 40, run(lt, 2.4 + i * 0.2, 1.0), { align: 'center', color: MC.grey }));
      },
    },
    post() {},
  };
})();
