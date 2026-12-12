/* STYLE: gameshow — "Rhythm Round" (ported from Lemo-Opuscar "Game Show Flat", MIT, (c) 2026 LemoLab).
 * A rhythm-game variety show in flat vector. Ink #1B1B1B, white, cream #FFF6E5, eight candy hues plus
 * navy/plum night sets. One set = one hue: a saturated ground with a same-hue pattern one step lighter
 * (scrolling diagonal stripes, offset polka dots, a rotating sunburst, night stars) and a darker floor band
 * with an ink line. Toy bean contestants (one construction, own body colour, belly patch, one head
 * accessory) stand on the floor, hop on the beat (neighbours on the off-beat), squash on downbeats,
 * throw their arms up on hero words. Telops: Fredoka 700, white/yellow fill over an ink stroke ~14 % of
 * the size, with a hard offset ink shadow. Cards and stickers: flat fill, heavy ink outline, hard offset
 * shadow (10-14 px), never a gradient, blur or texture. Every lyric line is a new round: hard cut on the
 * beat with a 2-frame white flash. Facts are round cards whose number stamps in as a judgement word;
 * rapid-fire facts are score plates dropping from the sky on their beats; the end card is a report card
 * with a typewritten name and a date stamp. Beat punches (zoom) breathe the frame in choruses.
 */
(function () {
  const W = 1920, H = 1080, CX = 960, MG = 96, TAU = Math.PI * 2;
  const K = { ink: '#1B1B1B', white: '#FFFFFF', cream: '#FFF6E5', yellow: '#FFD23F', pink: '#FF8FB1', red: '#FF5A5F', gold: '#FFC83D' };
  const HUE = {
    yellow: '#FFD23F', tang: '#FFB870', orange: '#FF8C42', red: '#FF5A5F', pink: '#FF8FB1', green: '#5BD68A', lime: '#C6F16D',
    sky: '#8ED1FC', blue: '#4D7CFE', teal: '#3FB8AF', purple: '#6B4FBB', navy: '#26264A', plum: '#46318F',
  };
  const FR = 'Fredoka';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  // missing fields draw as nothing (no kicker / label / sub / date / note is fine)
  const STR = (v) => (v == null ? '' : String(v));
  for (const c of CUES) {
    if (c.type === 'fact') { c.big = STR(c.big); c.label = STR(c.label); }
    if (c.type === 'facts') c.items = (c.items || []).map((it, i) => ({ ...it, t: it.t != null ? it.t : c.t0 + i * 0.8, big: STR(it.big), label: STR(it.label) }));
    if (c.type === 'cta' || c.type === 'title' || c.type === 'caption') c.text = STR(c.text);
    if (c.type === 'lyric') c.lines = (c.lines || []).map((l) => ({ ...l, text: STR(l.text), words: l.words || [] }));
  }
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  // emphasis comes from the content (M.hero: hook / fact / title words or TIMELINE.emphasis), never from this file
  const HERO = M.heroTest;
  const bare = (w) => String(w || '');
  const SHOUT = /^(hey|oh|ho|yeah|whoa|woo)\b/i;
  const FLOOR = 872, FEET = 992;
  // the opening title is finished at frame 0; its sub plate pops at T1 and the whole set punches at T2
  const OPEN = MAIN[0] && MAIN[0].type === 'title' && MAIN[0].t0 < 0.05 ? MAIN[0] : null;
  const OPEN_T1 = OPEN ? Math.min(1.3, (OPEN.t1 - OPEN.t0) * 0.3) : -9, OPEN_T2 = OPEN ? Math.min(2.6, (OPEN.t1 - OPEN.t0) * 0.6) : -9;
  const LASTLYR = MAIN.filter((c) => c.type === 'lyric').pop() || null;

  // ---------- colour ----------
  const hx = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const lum = (h) => { const [r, g, b] = hx(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

  // ---------- beat grid ----------
  const BT = M.A.beats.length ? M.A.beats : [0];
  const DB = (M.A.downbeats || []).map((v) => (typeof v === 'number' ? v : v.t));
  const PER = 60 / (M.A.bpm || 152);
  function bs(arr, t) { let lo = 0, hi = arr.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
  function beatAt(t) {
    const i = bs(BT, t), n = BT.length;
    let a, b, idx;
    if (i < 0) { idx = Math.floor((t - BT[0]) / PER); a = BT[0] + idx * PER; b = a + PER; }
    else if (i >= n - 1) { const k = Math.floor((t - BT[n - 1]) / PER); a = BT[n - 1] + k * PER; b = a + PER; idx = n - 1 + k; }
    else { a = BT[i]; b = BT[i + 1]; idx = i; }
    return { idx, a, b, f: M.clamp((t - a) / (b - a)) };
  }
  const beatT = (idx) => { const n = BT.length; if (idx < 0) return BT[0] + idx * PER; if (idx >= n) return BT[n - 1] + (idx - n + 1) * PER; return BT[idx]; };
  const lastDown = (t) => { const i = bs(DB, t); return i < 0 ? -9 : DB[i]; };
  const nearestBeat = (x) => { const i = bs(BT, x); const a = beatT(i), b = beatT(i + 1); return (x - a < b - x) ? a : b; };
  const hitSq = (t, t0, amt) => (t >= t0 && t < t0 + 0.4) ? 1 - amt * Math.exp(-(t - t0) * 12) * Math.cos((t - t0) * 30) : 1;

  // ---------- rounds (segments): every lyric line and every other main cue is one round with its own set ----------
  const SEQ = {
    verse: ['yellow', 'teal', 'tang', 'sky', 'green', 'pink', 'blue', 'lime', 'red', 'orange', 'purple'],
    pre: ['pink', 'teal', 'yellow', 'blue'],
    chorus: ['red', 'blue', 'purple', 'orange', 'teal', 'pink', 'green', 'yellow'],
    bridge: ['navy', 'plum'],
    outro: ['navy', 'red', 'plum', 'blue', 'navy'],
    call: ['orange'],
    fact: ['teal', 'orange', 'blue', 'green', 'pink', 'red', 'sky'],
    facts: ['yellow'], title: ['purple', 'blue'], cta: ['purple'],
  };
  const KIND = { pre: 'dots', chorus: 'rays', bridge: 'stars', outro: 'rays', call: 'stripes', fact: 'stripes', facts: 'dots', title: 'rays', cta: 'rays' };
  const SEG = [];
  for (const cue of MAIN) {
    if (cue.type === 'lyric') {
      cue.lines.forEach((l, k) => {
        const prev = SEG[SEG.length - 1];
        let s = k === 0 ? cue.t0 : nearestBeat(l.t0 - 0.24);
        // the line being sung stays lit to its own end: the next round never cuts in before it
        if (k > 0) { const pl = cue.lines[k - 1], pe = Math.min(Math.max(pl.t1 || 0, ...(pl.words || []).map((w) => w.e || 0)), l.t0 - 0.02); s = M.clamp(Math.max(s, pe), prev.t0 + 0.4, Math.max(l.t0 - 0.06, pe)); }
        SEG.push({ t0: s, cue, line: k, sec: cue.section || 'verse' });
      });
    } else SEG.push({ t0: cue.t0, cue, sec: cue.type });
  }
  const cnt = {}; let prevHue = '';
  SEG.forEach((s, i) => {
    s.t1 = i + 1 < SEG.length ? SEG[i + 1].t0 : TL.duration;
    const list = SEQ[s.sec] || SEQ.verse; cnt[s.sec] = cnt[s.sec] || 0;
    let key = list[cnt[s.sec]++ % list.length];
    if (key === prevHue) key = list[cnt[s.sec]++ % list.length];
    if (key === prevHue) key = key === 'navy' ? 'plum' : 'yellow';
    prevHue = key; s.key = key;
    s.kind = KIND[s.sec] || ((s.line + MAIN.indexOf(s.cue)) % 2 ? 'dots' : 'stripes');
    if (s.sec === 'outro' && key !== 'navy') s.kind = (i % 2) ? 'dots' : 'stripes';
    s.i = i;
  });
  const segAt = (t) => { let lo = 0, hi = SEG.length - 1, r = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (SEG[m].t0 <= t) { r = m; lo = m + 1; } else hi = m - 1; } return SEG[r]; };
  function setOf(key) {
    const bg = HUE[key], dark = key === 'navy' || key === 'plum';
    return { key, bg, dark, pat: dark ? mix(bg, '#FFFFFF', 0.09) : mix(bg, '#FFFFFF', 0.2), floor: mix(bg, K.ink, dark ? 0.35 : 0.3), rays: key === 'navy' ? mix(bg, K.gold, 0.6) : null };
  }

  // ---------- cast: one bean construction, identity = body colour + belly + one accessory ----------
  const CAST = [
    { key: 'green', col: '#5BD68A', belly: '#B4F0CB', acc: 'ball', accCol: K.white },
    { key: 'orange', col: '#FF8C42', belly: '#FFD2A8', acc: 'beret' },
    { key: 'blue', col: '#4D7CFE', belly: '#C9D6FF', acc: 'heart' },
    { key: 'pink', col: '#FF8FB1', belly: '#FFD6E4', acc: 'sprout' },
    { key: 'cream', col: '#F4E9D8', belly: '#FFFFFF', acc: 'ears' },
    { key: 'purple', col: '#8B6CFF', belly: '#DCD2FF', acc: 'bolt' },
    { key: 'yellow', col: '#FFD23F', belly: '#FFF1B8', acc: 'captain' },
    { key: 'gray', col: '#C9CEDC', belly: '#EEF0F5', acc: 'ball', accCol: K.red, box: true },
    { key: 'teal', col: '#3FB8AF', belly: '#B5EAE5', acc: 'cloud' },
    { key: 'red', col: '#FF5A5F', belly: '#FFC9CB', acc: 'star' },
  ];
  const AVOID = { yellow: ['yellow'], tang: ['orange', 'yellow'], orange: ['orange'], red: ['red', 'pink'], pink: ['pink', 'red'], green: ['green', 'teal'], lime: ['green', 'yellow'], sky: ['blue', 'teal', 'gray'], blue: ['blue', 'purple'], teal: ['teal', 'green'], purple: ['purple', 'blue'], navy: [], plum: ['purple'] };
  function castFor(seg, n, key) {
    const av = AVOID[key] || [], out = []; let k = (seg.i * 3) % CAST.length;
    while (out.length < n) { const m = CAST[k % CAST.length]; if (!av.includes(m.key) && !out.includes(m)) out.push(m); k++; if (k > 60) break; }
    return out;
  }

  // ---------- drawing kit ----------
  const OL = 8;
  function ink(g, w) { g.lineWidth = w || OL; g.strokeStyle = K.ink; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
  function fillInk(g, col, w) { g.fillStyle = col; g.fill(); ink(g, w); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  // card / sticker: hard offset ink shadow, flat fill, ink outline
  function plate(g, x, y, w, h, r, col, sh, lw) { rr(g, x + sh, y + sh, w, h, r); g.fillStyle = K.ink; g.fill(); rr(g, x, y, w, h, r); fillInk(g, col, lw || OL); }
  const font = (size, wt) => `${wt || 700} ${size}px "${FR}"`;
  // telop: hard offset shadow, ink stroke under the fill
  function telop(g, str, x, y, size, o = {}) {
    g.font = font(size, o.weight); g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.miterLimit = 2;
    const sw = size * (o.sw || 0.16);
    if (!o.noShadow) { g.fillStyle = K.ink; g.strokeStyle = K.ink; g.lineWidth = sw; const d = Math.max(4, size * 0.06); g.strokeText(str, x + d, y + d); g.fillText(str, x + d, y + d); }
    g.lineWidth = sw; g.strokeStyle = K.ink; g.strokeText(str, x, y);
    g.fillStyle = o.color || K.white; g.fillText(str, x, y);
  }
  function plain(g, str, x, y, size, col, o = {}) { g.font = font(size, o.weight || 600); g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(str, x, y); }
  const MW = {}; function mw(g, str, size, wt) { str = str == null ? '' : String(str); const k = str + size + (wt || 700); if (MW[k] == null) { g.font = font(size, wt); MW[k] = g.measureText(str).width; } return MW[k]; }

  function starPath(g, n, r1, r2, rot) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU - Math.PI / 2, r = i % 2 ? r2 : r1; if (i) g.lineTo(Math.cos(a) * r, Math.sin(a) * r); else g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }
  // the source's hit burst: star + ring + speed lines, 0.3 s
  function burst(g, x, y, t, t0, col, size) {
    const p = (t - t0) / 0.32; if (p < 0 || p > 1) return;
    const e = 1 - Math.pow(1 - p, 3);
    g.save(); g.translate(x, y); g.scale(size * (0.55 + 0.75 * e), size * (0.55 + 0.75 * e));
    g.beginPath(); g.arc(0, 0, 50 + 70 * p, 0, TAU); g.lineWidth = 12 * (1 - p); g.strokeStyle = K.white; if (p < 0.95) g.stroke();
    g.save(); g.rotate(p * 0.5); starPath(g, 8, 72, 30, 0); fillInk(g, col, 6); g.restore();
    g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, r0 = 92 + 30 * p, r1 = 132 + 40 * p; g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); }
    g.lineWidth = 8 * (1 - p * 0.6); g.strokeStyle = K.ink; g.lineCap = 'round'; g.stroke();
    g.restore();
  }

  // ---------- sets ----------
  const DOTP = {};
  function dotPattern(g, col, step, r) {
    const k = col + step + r; if (DOTP[k]) return DOTP[k];
    const cv = document.createElement('canvas'); cv.width = step; cv.height = step; const x = cv.getContext('2d');
    x.fillStyle = col; for (const [px, py] of [[step / 4, step / 4], [step * 3 / 4, step * 3 / 4]]) { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
    return (DOTP[k] = g.createPattern(cv, 'repeat'));
  }
  const STARS = (() => { const r = M.rng(31), a = []; for (let i = 0; i < 46; i++) a.push([60 + r() * 1800, 40 + r() * 800, 6 + r() * 12, r()]); return a; })();
  // the sunburst clicks one ray-step on every downbeat (and on the opening punch), with back-ease
  function ratchet(t) {
    const i = bs(DB, t); let v = 0;
    if (i >= 0) v += i + M.ease.outBack(M.clamp((t - DB[i]) / 0.22));
    if (OPEN && t >= OPEN_T2) v += M.ease.outBack(M.clamp((t - OPEN_T2) / 0.22));
    return v * TAU / 24;
  }
  // confetti drifting down from the valance (seeded, a pure function of t)
  const CONF = (() => { const r = M.rng(77), cols = ['#FFD23F', '#FFFFFF', '#FF8FB1', '#8ED1FC', '#5BD68A', '#FF8C42'], a = []; for (let i = 0; i < 70; i++) a.push({ x: r() * W, ph: r(), sp: 60 + r() * 70, c: cols[i % cols.length], w: 10 + r() * 10, h: 5 + r() * 5, spin: (r() - 0.5) * 6, sw: 10 + r() * 20, f: r() * TAU }); return a; })();
  function confetti(g, S, t) {
    const R = 300;
    for (const p of CONF) {
      if (S.key && HUE[S.key] === p.c) continue;
      const y = 50 + ((p.ph * R + t * p.sp) % R), x = p.x + Math.sin(t * 1.7 + p.f) * p.sw;
      g.save(); g.translate(x, y); g.rotate(p.f + t * p.spin); g.scale(1, Math.cos(t * 3 + p.f) * 0.8 + 0.2);
      g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore();
    }
  }
  function paintSet(g, S, t, x0, x1) {
    const w = x1 - x0;
    g.fillStyle = S.bg; g.fillRect(x0, -40, w, H + 80);
    const kind = S.kind;
    if (kind === 'stripes') {
      g.save(); g.beginPath(); g.rect(x0, -40, w, H + 80); g.clip();
      g.translate(CX, H / 2); g.rotate(-0.5); const sw = 64, off = (t * 70) % (sw * 2);
      g.fillStyle = S.pat; g.beginPath(); for (let x = -1500; x < 1500; x += sw * 2) g.rect(x + off, -1300, sw, 2600); g.fill();
      g.restore();
    } else if (kind === 'dots') {
      g.save(); const st = 96, off = (t * 24) % st; g.translate(off, off * 0.5);
      g.fillStyle = dotPattern(g, S.dark ? S.pat : 'rgba(255,255,255,0.24)', st, 14); g.fillRect(x0 - off - 2, -off - 40, w + 4, H + 140);
      g.restore();
    } else if (kind === 'rays') {
      g.save(); g.beginPath(); g.rect(x0, -40, w, H + 80); g.clip();
      const cx = (x0 + x1) / 2, cy = 470, n = 24, rot = t * 0.08 + ratchet(t);
      g.translate(cx, cy); g.rotate(rot); g.fillStyle = S.rays || S.pat; g.beginPath();
      for (let i = 0; i < n; i += 2) { const a = i / n * TAU, da = Math.PI / n; g.moveTo(0, 0); g.lineTo(Math.cos(a - da) * 2200, Math.sin(a - da) * 2200); g.lineTo(Math.cos(a + da) * 2200, Math.sin(a + da) * 2200); g.closePath(); }
      g.fill(); g.restore();
    } else if (kind === 'stars') {
      g.save(); g.fillStyle = dotPattern(g, S.pat, 72, 5); g.fillRect(x0, -40, w, H + 80);
      const b = beatAt(t);
      for (let i = 0; i < STARS.length; i++) {
        const [sx, sy, sr, ph] = STARS[i]; if (sx < x0 || sx > x1) continue;
        const on = ((b.idx + i) % 4 === 0) ? 1 + 0.5 * Math.exp(-(t - b.a) * 8) : 1;
        g.save(); g.translate(sx, sy); g.scale(on, on); starPath(g, 4, sr, sr * 0.38, ph); g.fillStyle = K.gold; g.fill(); g.restore();
      }
      g.restore();
    }
  }
  function floor(g, S, t, x0, x1) {
    g.fillStyle = S.floor; g.fillRect(x0, FLOOR, x1 - x0, H - FLOOR + 40);
    g.beginPath(); g.moveTo(x0, FLOOR); g.lineTo(x1, FLOOR); g.lineWidth = OL; g.strokeStyle = K.ink; g.stroke();
  }
  // front-row audience heads: a darker silhouette that bobs on the off-beat
  // the audience: on the big sets a back row of mini contestants bobbing on the beat, always a front row of
  // dark head-and-shoulder silhouettes bobbing on the off-beat
  function audience(g, S, t, crowd, seg) {
    const b = beatAt(t), col = mix(S.floor, K.ink, 0.6);
    if (crowd) {
      const minis = castFor(seg, 8, S.key);
      for (let i = 0; i < 12; i++) {
        const x = 160 + i * 145, f = (b.f + (i % 3) / 3) % 1, y = 1086 - 8 * 4 * f * (1 - f);
        bean(g, minis[(i * 3) % minis.length], x, y, 0.34, { hey: (b.idx + i) % 6 === 0 && b.f < 0.5 ? 1 : 0 });
      }
    }
    g.fillStyle = col; g.beginPath();
    for (let i = 0; i < 15; i++) {
      const x = 4 + i * 137, f = (b.f + 0.5 + (i % 2) * 0.25) % 1, y = 1098 - 6 * 4 * f * (1 - f) + (i % 3) * 6;
      g.moveTo(x + 50, y); g.arc(x, y, 50, 0, TAU);
      g.moveTo(x - 92, y + 90); g.bezierCurveTo(x - 92, y + 30, x - 60, y + 26, x, y + 26); g.bezierCurveTo(x + 60, y + 26, x + 92, y + 30, x + 92, y + 90); g.closePath();
    }
    g.fill();
  }
  // proscenium valance: red scallops with an ink edge
  function valance(g, t) {
    const n = 16, w = W / n, d = 1 + 0.06 * M.pulse(t, DB, 6);
    g.beginPath(); g.moveTo(-10, -10); g.lineTo(W + 10, -10); g.lineTo(W + 10, 36);
    for (let i = n - 1; i >= 0; i--) { const xa = (i + 1) * w, xb = i * w; g.quadraticCurveTo((xa + xb) / 2, 36 + 58 * d, xb, 36); }
    g.closePath(); g.fillStyle = K.red; g.fill(); ink(g, OL);
  }

  // ---------- the bean ----------
  function heart(g, s) { g.beginPath(); g.moveTo(0, s * 0.35); g.bezierCurveTo(-s * 1.1, -s * 0.3, -s * 0.5, -s * 1.05, 0, -s * 0.45); g.bezierCurveTo(s * 0.5, -s * 1.05, s * 1.1, -s * 0.3, 0, s * 0.35); g.closePath(); }
  function bean(g, m, x, y, s, P) {
    const hey = P.hey || 0, sq = P.sq || 1;
    g.save(); g.translate(x, y); g.scale(s, s); g.rotate(P.lean || 0); g.scale(1 / Math.sqrt(sq), sq);
    // arms (behind the body): rounded sleeve + white mitten
    const aL = (18 + 140 * hey) * Math.PI / 180;
    const arms = () => { for (const sd of [-1, 1]) {
      g.save(); g.translate(sd * 70, -100); g.rotate(-sd * aL);
      rr(g, -14, -4, 28, 76, 14); fillInk(g, m.col, OL);
      g.beginPath(); g.arc(0, 76, 18, 0, TAU); fillInk(g, K.white, 6);
      g.restore();
    } };
    if (hey < 0.3) arms();
    for (const fx of [-34, 34]) { g.beginPath(); g.ellipse(fx, -8, 30, 15, 0, 0, TAU); fillInk(g, m.col, OL); }
    // head accessory (behind for ears)
    if (m.acc === 'ears') for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 30, -160); g.bezierCurveTo(sd * 34, -230, sd * 60, -250, sd * 64, -210); g.bezierCurveTo(sd * 66, -180, sd * 56, -160, sd * 50, -150); g.closePath(); fillInk(g, m.col, OL); }
    // body
    if (m.box) { rr(g, -80, -170, 160, 162, 34); } else { g.beginPath(); g.moveTo(-80, -20); g.bezierCurveTo(-88, -112, -52, -172, 0, -172); g.bezierCurveTo(52, -172, 88, -112, 80, -20); g.bezierCurveTo(72, -2, -72, -2, -80, -20); g.closePath(); }
    fillInk(g, m.col, OL);
    g.beginPath(); g.ellipse(0, -48, 44, 32, 0, 0, TAU); g.fillStyle = m.belly; g.fill();
    if (hey >= 0.3) arms();
    // accessory on top
    const ant = (top) => { g.beginPath(); g.moveTo(0, -172); g.lineTo(0, top); ink(g, 7); };
    switch (m.acc) {
      case 'ball': ant(-212); g.beginPath(); g.arc(0, -220, 15, 0, TAU); fillInk(g, m.accCol || K.white, 6); break;
      case 'heart': ant(-204); g.save(); g.translate(0, -222); heart(g, 22); fillInk(g, K.red, 5); g.restore(); break;
      case 'bolt': ant(-200); g.save(); g.translate(0, -224); g.beginPath(); g.moveTo(6, -26); g.lineTo(-14, 4); g.lineTo(0, 4); g.lineTo(-6, 28); g.lineTo(16, -4); g.lineTo(2, -4); g.closePath(); fillInk(g, K.yellow, 5); g.restore(); break;
      case 'star': ant(-200); g.save(); g.translate(0, -222); starPath(g, 5, 24, 11, 0); fillInk(g, K.yellow, 5); g.restore(); break;
      case 'sprout': ant(-196); g.save(); g.translate(0, -206); for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, 10); g.bezierCurveTo(sd * 30, -4, sd * 30, -24, sd * 6, -20); g.closePath(); fillInk(g, '#5BD68A', 5); } g.restore(); break;
      case 'cloud': ant(-200); g.save(); g.translate(0, -222); g.beginPath(); g.moveTo(-26, 10); g.bezierCurveTo(-40, 10, -40, -10, -24, -10); g.bezierCurveTo(-24, -26, 0, -30, 6, -16); g.bezierCurveTo(20, -24, 34, -10, 26, 4); g.bezierCurveTo(36, 10, 30, 20, 20, 18); g.lineTo(-24, 18); g.closePath(); fillInk(g, K.white, 5); g.restore(); break;
      case 'beret': g.save(); g.translate(12, -168); g.rotate(-0.21); g.beginPath(); g.ellipse(0, 0, 74, 24, 0, 0, TAU); fillInk(g, '#2B2F77', OL); g.restore(); g.beginPath(); g.arc(18, -196, 9, 0, TAU); fillInk(g, '#2B2F77', 5); break;
      case 'captain': g.beginPath(); g.moveTo(-60, -150); g.bezierCurveTo(-60, -210, 60, -210, 60, -150); g.closePath(); fillInk(g, K.white, OL); g.beginPath(); g.moveTo(-78, -150); g.lineTo(78, -150); g.lineTo(70, -134); g.lineTo(-70, -134); g.closePath(); g.fillStyle = K.ink; g.fill(); g.beginPath(); g.arc(0, -176, 10, 0, TAU); fillInk(g, K.yellow, 4); break;
      case 'ears': g.beginPath(); g.arc(-20, -168, 18, 0, TAU); g.arc(20, -168, 18, 0, TAU); g.fillStyle = K.white; g.fill(); break;
    }
    // eyes: ovals with a catch-light, or happy arcs on a blink/shout
    if (P.blink || hey > 0.6) {
      g.beginPath(); g.moveTo(-40, -108); g.quadraticCurveTo(-28, -126, -16, -108); g.moveTo(16, -108); g.quadraticCurveTo(28, -126, 40, -108); ink(g, 7);
    } else {
      g.fillStyle = K.ink; g.beginPath(); g.ellipse(-28, -112, 11, 16, 0, 0, TAU); g.ellipse(28, -112, 11, 16, 0, 0, TAU); g.fill();
      g.fillStyle = K.white; g.beginPath(); g.arc(-24, -118, 4, 0, TAU); g.arc(32, -118, 4, 0, TAU); g.fill();
    }
    g.fillStyle = 'rgba(255,143,177,0.85)'; g.beginPath(); g.ellipse(-54, -86, 14, 8, 0, 0, TAU); g.ellipse(54, -86, 14, 8, 0, 0, TAU); g.fill();
    if (P.open || hey > 0.5) { g.beginPath(); g.ellipse(0, -74, 17, 19, 0, 0, TAU); g.fillStyle = K.ink; g.fill(); g.beginPath(); g.ellipse(0, -64, 10, 7, 0, 0, TAU); g.fillStyle = K.red; g.fill(); }
    else { g.beginPath(); g.moveTo(-14, -80); g.quadraticCurveTo(0, -68, 14, -80); ink(g, 6); }
    g.restore();
  }

  // stage line-up: symmetric slots across the floor
  function lineup(g, seg, S, t, o = {}) {
    const n = o.n || 5, scale = (o.s || 0.64) * 1.4 * (n >= 7 ? 0.85 : 1), x0 = o.x0 ?? 0, x1 = o.x1 ?? W;
    const cast = o.cast || castFor(seg, n, S.key);
    // half-width of a contestant with both arms out (arm pivot 70 + sleeve/mitten 94 + squash): the outer
    // mittens must stay inside the 96 px safe margin, and neighbours must not touch
    const hw = 172 * scale, lo = Math.max(x0 + 30, MG) + hw, hi = Math.min(x1 - 30, W - MG) - hw;
    const span = Math.max(0, Math.min(hi - lo, (n - 1) * 300)), mid = (lo + hi) / 2, b = beatAt(t), dn = lastDown(t);
    const hopH = o.hop ?? 20, half = !!o.half;
    for (let j = 0; j < n; j++) {
      const m = cast[j]; if (!m) continue;
      let x = mid + (n > 1 ? (j / (n - 1) - 0.5) * span : 0);
      // a caption plate parts the line-up: contestants under it step aside to the wings
      let f = (b.f + (j % 2) * 0.5) % 1; if (half) f = (((b.idx % 2) + b.f) / 2 + (j % 2) * 0.5) % 1;
      let y = FEET - hopH * 4 * f * (1 - f), sq = hitSq(t, dn, 0.1);
      // the round-start leap: the whole cast is already on the floor at the cut and jumps once (rising stakes);
      // centre first, the wings 50 ms later each step; the leap peaks well below the telop band
      let leapUp = 0;
      if (o.leap != null) {
        const st = o.leap + Math.abs(j - (n - 1) / 2) * 0.05, dur = PER * 1.5, p = (t - st) / dur;
        if (p >= 0 && p < 1) { leapUp = (o.leapH || 110) * 4 * p * (1 - p); if (p > 0.92) sq = hitSq(t, st + dur, 0.2); }
        if (t - st >= dur && t - st < dur + 0.4) sq = hitSq(t, st + dur, 0.2);
      }
      y = Math.min(y, FEET - leapUp);
      const P = o.pose ? o.pose(j, m) : {};
      if (leapUp > 30) P.hey = 1;
      const blink = !P.hey && ((Math.floor(t / (PER * 8)) + j * 3) % 5 === 0) && ((t / (PER * 8)) % 1) < 0.06;
      bean(g, m, x, y, scale, { ...P, sq: sq * (P.sq || 1), blink });
    }
  }

  // ---------- telop layout cache ----------
  const LAY = {};
  function lay(g, key, words, maxW, maxH, sizes, lh = 1.12) {
    if (LAY[key]) return LAY[key];
    let best = null;
    for (const mW of [maxW, W - 2 * MG - 40]) {
      for (const s of sizes) {
        const L = M.layoutWords(g, words, { size: s, family: FR, weight: 700, maxW: mW, lineH: lh, align: 'center' });
        best = { L, s, rows: L.rows, h: (L.rows - 1) * s * lh + s * 0.72 };
        if (best.h <= maxH && L.rows <= (best.s <= 120 ? 4 : 3)) return (LAY[key] = best);
      }
    }
    return (LAY[key] = best);
  }
  // a caption that only repeats the label of the fact card on screen is not drawn twice
  const nrm = (s) => STR(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const dupCap = (q) => MAIN.some((f) => f.t0 < q.t1 && f.t1 > q.t0 && ((f.type === 'fact' && nrm(f.label) && nrm(f.label) === nrm(q.text)) || (f.type === 'facts' && f.items.some((it) => nrm(it.label) && nrm(it.label) === nrm(q.text)))));
  const activeCap = (t) => CAPS.some((c) => t >= c.t0 - 0.2 && t < c.t1 + 0.2);

  // ---------- main lyric telop ----------
  function lyricTelop(g, seg, line, t, S, o = {}) {
    const words = line.words.length ? line.words : line.text.split(' ').map((w) => ({ w, s: line.t0, e: line.t1 }));
    const judge = !!o.judge;
    // a caption anywhere during this line reserves the plate band for the whole line (the block never jumps)
    const capLine = CAPS.some((c) => c.t0 - 0.2 < (line.t1 || line.t0 + 1) && c.t1 + 0.2 > line.t0);
    const lim = capLine ? 640 : 760, topLim = MG + 30;
    const L = lay(g, line.text + (judge ? 'J' : '') + lim, words, judge ? 1460 : 1640, Math.min(judge ? 470 : 480, lim - topLim), judge ? [210, 190, 170, 150, 130, 116, 110] : [170, 156, 142, 128, 116, 110], 1.12);
    const lh = L.s * 1.12;
    // the block sits centre-top; it never rises into the 96 px margin and stays above a caption plate (or the cast)
    const cy = M.clamp(o.cy || 400, topLim + L.h / 2, Math.max(topLim + L.h / 2, lim - L.h / 2));
    const top = cy - L.h / 2 + L.s * 0.72;
    const heroCol = S.key === 'yellow' || S.key === 'lime' ? K.pink : K.yellow;
    g.save();
    if (judge) { g.translate(CX, cy); g.rotate(L.rows > 2 ? -0.025 : -0.05); g.translate(-CX, -cy); }
    // pass 1: ghosts for unsung words, shadows+strokes for sung ones; pass 2: fills (so neighbours never cut each other)
    const items = [];
    for (const w of L.L) {
      const x = CX + w.x, y = top + w.y, lt = t - (w.s - 0.06);
      if (lt < 0) { plain(g, w.w, x, y, L.s, S.ghost || (S.ghost = S.dark ? mix(S.bg, K.white, 0.17) : mix(S.bg, K.ink, lum(S.bg) > 0.4 ? 0.16 : 0.2)), { weight: 700 }); continue; }
      const e = M.ease.outBack(M.clamp(lt / 0.18));
      const k = 0.55 + 0.45 * e, dy = (1 - M.clamp(lt / 0.12)) * -26;
      const hero = HERO.test(w.w);
      items.push({ w, x, y: y + dy, k, col: judge ? (o.judgeCol || K.pink) : hero ? heroCol : K.white });
    }
    // judgement stars behind the marked words (hero words, else the line's last word): pop on the word, then stay
    // one star at a time: it sits on the latest sung marked word (each marked word still fires its own burst)
    let lastMk = null; for (const it of items) if (o.marks && o.marks.has(it.w.s) && t >= it.w.s) lastMk = it;
    // the star sits outside the text block: at the end of the word's row, else at its start, else above/below the block
    const r = L.s * 0.4, pad = r * 1.15 + 10, blockTop = top - L.s * 0.78, blockBot = top + (L.rows - 1) * lh + L.s * 0.26;
    const spot = (it) => {
      const row = L.L.filter((w) => w.row === it.w.row), rx1 = CX + Math.max(...row.map((w) => w.x + w.width)), rx0 = CX + Math.min(...row.map((w) => w.x));
      const ry = top + it.w.row * lh - L.s * 0.3;
      if (rx1 + pad <= W - MG - r) return [rx1 + pad, ry];
      if (rx0 - pad >= MG + r) return [rx0 - pad, ry];
      const sx = M.clamp(it.x + it.w.width / 2, MG + r, W - MG - r);
      if (blockTop - pad >= MG + r) return [sx, blockTop - pad + r * 0.15];
      return [sx, blockBot + pad - r * 0.15];
    };
    for (const it of items) {
      if (!o.marks || !o.marks.has(it.w.s)) continue;
      const lt2 = t - it.w.s; if (lt2 < 0) continue;
      if (it !== lastMk) { const [bx, by] = spot(it); burst(g, bx, by, t, it.w.s, K.white, 0.75 * M.clamp(r / 60, 0.6, 1)); continue; }
      const [sx, sy] = spot(it);
      const k = M.ease.outBack(M.clamp(lt2 / 0.22)), wob = 0.12 * M.pulse(t, BT, 8);
      g.save(); g.translate(sx, sy); g.rotate(-0.2 + lt2 * 0.6 + wob); g.scale(k * r / 72, k * r / 72);
      starPath(g, 8, 72, 40, 0); g.fillStyle = K.ink; g.save(); g.translate(8, 8); g.fill(); g.restore(); fillInk(g, heroCol, 7);
      g.restore();
      burst(g, sx, sy, t, it.w.s, K.white, 0.75 * M.clamp(r / 60, 0.6, 1));
    }
    for (const it of items) {
      g.save(); g.translate(it.x + it.w.width / 2, it.y - L.s * 0.34); g.scale(it.k, it.k); g.translate(-it.w.width / 2, L.s * 0.34);
      telop(g, it.w.w, 0, 0, L.s, { color: it.col, sw: judge ? 0.18 : 0.16 });
      g.restore();
    }
    g.restore();
    return { top: top - L.s * 0.72, bottom: top + (L.rows - 1) * lh + L.s * 0.2, L };
  }

  // corner sticker banner (kicker): slides in from the left with back-ease
  function sticker(g, str, x, y, size, col, p, rot = -0.05) {
    if (p <= 0.001 || !str) return;
    size = Math.max(30, Math.min(size, 100 * 980 / mw(g, str, 100)));
    const tw = mw(g, str, size), w = tw + size * 1.3, h = size * 1.75;
    g.save(); g.translate(M.lerp(-w - 200, x, p), y + w * 0.05); g.rotate(rot);
    plate(g, 0, 0, w, h, 22, col, 12, 7);
    telop(g, str, size * 0.65, h / 2 + size * 0.36, size, { noShadow: true, sw: 0.2 });
    g.restore();
  }
  // judgement-word stamp: pops at an angle with back-ease
  function stamp(g, str, cx, cy, size, col, t, t0, rot = -0.07) {
    const p = M.clamp((t - t0) / 0.22); if (t < t0) return;
    const k = 1.5 - 0.5 * M.ease.outBack(p);
    g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(k, k);
    telop(g, str, 0, size * 0.36, size, { align: 'center', color: col, sw: 0.18 });
    g.restore();
  }

  // ---------- punch (zoom) per beat, felt in the frame ----------
  function punch(t, seg) {
    const sec = seg.sec, b = beatAt(t), dt = t - b.a, dd = t - lastDown(t);
    let z = 0;
    if (sec === 'chorus' || (sec === 'outro')) z = 0.014 * Math.exp(-dt * 18) + 0.024 * Math.exp(-dd * 16);
    else if (sec === 'call' || sec === 'pre') z = 0.016 * Math.exp(-dd * 16);
    else z = 0.008 * Math.exp(-dd * 16);
    return Math.min(z, 0.05);
  }

  let CUR = null; const CAPW = { p: 0, w: 0 };
  function capState(g, t) {
    const c = CAPS.find((c) => t >= c.t0 - 0.3 && t < c.t1 + 0.3);
    if (!c) { CAPW.p = 0; return; }
    CAPW.w = Math.min(W - 2 * MG, mw(g, c.text, 44, 600) + 80);
    CAPW.p = M.ease.inOutCubic(M.map(t, c.t0 - 0.3, c.t0)) * (1 - M.ease.inOutCubic(M.map(t, c.t1, c.t1 + 0.3)));
  }
  const STYLE = window.STYLE = {
    name: 'gameshow',
    fonts: [`700 100px "${FR}"`, `600 40px "${FR}"`],
    bg(g, c) {
      const t = c.t, seg = segAt(t); CUR = seg; capState(g, t);
      const z = punch(t, seg);
      if (z > 0) { g.translate(CX, H / 2); g.scale(1 + z, 1 + z); g.translate(-CX, -H / 2); }
      const S = { ...setOf(seg.key), kind: seg.kind };
      if (seg.kind === 'split') {
        const L = { ...setOf('orange'), kind: 'stripes' }, R = { ...setOf('sky'), kind: 'dots' };
        paintSet(g, L, t, -40, CX); paintSet(g, R, t, CX, W + 40);
        floor(g, L, t, -40, CX); floor(g, R, t, CX, W + 40);
        g.beginPath(); g.moveTo(CX, -40); g.lineTo(CX, H + 40); g.lineWidth = 10; g.strokeStyle = K.ink; g.stroke();
      } else { paintSet(g, S, t, -40, W + 40); floor(g, S, t, -40, W + 40); }
      seg.S = S;
      const sec = seg.sec, cue = seg.cue;
      const big = sec === 'title' || sec === 'chorus' || sec === 'cta' || sec === 'outro';
      if (big) { confetti(g, S, t); valance(g, t); }
      // contestants on the floor
      const line = cue.type === 'lyric' ? cue.lines[seg.line] : null;
      const word = line ? (() => { let k = -1; line.words.forEach((w, i) => { if (w.s - 0.05 <= t) k = i; }); return k >= 0 ? line.words[k] : null; })() : null;
      const singing = word && t < word.e;
      const heyOn = word && (HERO.test(word.w) || SHOUT.test(word.w)) && t - word.s < 0.3 ? 1 : 0;
      const pose = (j) => ({ hey: heyOn * ((sec === 'chorus' || sec === 'outro' || j % 2 === 0) ? 1 : 0), open: singing && (j % 2 === 0 || sec === 'chorus') });
      if (sec === 'call') {
        const wi = line ? line.words.indexOf(word) : -1;
        const six = castFor(seg, 6, S.key), castL = six.slice(0, 3), castR = six.slice(3);
        lineup(g, seg, S, t, { n: 3, x0: 0, x1: CX, cast: castL, hop: 22, pose: () => ({ hey: word && wi % 2 === 0 && t - word.s < 0.3 ? 1 : 0, open: word && wi % 2 === 0 && t < word.e }) });
        lineup(g, seg, S, t, { n: 3, x0: CX, x1: W, cast: castR, hop: 22, pose: () => ({ hey: word && wi % 2 === 1 && t - word.s < 0.3 ? 1 : 0, open: word && wi % 2 === 1 && t < word.e }) });
      } else if (sec === 'title') {
        const first = cue.t0 < 0.05;
        lineup(g, seg, S, t, { n: 5, hop: 16, leap: first ? (cue === OPEN ? OPEN_T2 : null) : seg.t0, pose: (j) => ({ hey: !first && t > cue.t1 - 0.5 ? 1 : 0 }) });
      } else if (sec === 'pre') {
        lineup(g, seg, S, t, { n: 5, hop: 18, leap: seg.t0, leapH: 120, pose });
      } else if (sec === 'chorus') {
        lineup(g, seg, S, t, { n: 7, s: 0.6, hop: 28, pose });
      } else if (sec === 'outro') {
        lineup(g, seg, S, t, { n: 9, s: 0.56, hop: 30, pose: (j) => ({ hey: heyOn || (cue === LASTLYR && t - lastDown(t) < 0.25) ? 1 : 0, open: singing }) });
      } else if (sec === 'bridge') {
        lineup(g, seg, S, t, { n: 5, hop: 14, half: true, pose });
      } else if (sec === 'cta') {
        lineup(g, seg, S, t, { n: 7, s: 0.52, hop: 20, leap: seg.t0, leapH: 70, pose: (j) => ({ hey: t > cue.t0 + 4 && (beatAt(t).idx + j) % 8 === 0 ? 1 : 0 }) });
      } else if (sec === 'facts') {
        lineup(g, seg, S, t, { n: 4, s: 0.6, hop: 20, pose: (j) => ({ hey: cue.items.some((it) => t >= it.t && t - it.t < 0.3) ? 1 : 0 }) });
      } else {
        lineup(g, seg, S, t, { n: 5, hop: sec === 'fact' ? 16 : 20, pose });
      }
      audience(g, S, t, big, seg);
      // before the first cue (a narrated film that starts after a breath) frame 0 is already a round: the first
      // lyric line stands ghosted when it comes soon, otherwise the opening title card is up and finished
      if (MAIN[0] && t < MAIN[0].t0) {
        const f = MAIN[0];
        const tt = STR(TL.title) || (MAIN.find((q) => q.type === 'title' && q.text) || {}).text || '';
        if (tt) STYLE.cues.title(g, { type: 'title', t0: 0, t1: f.t0, text: tt }, { t, lt: t + 9, dur: 99 });
        else if (f.type === 'lyric' && f.lines[0]) {
          // no title anywhere: the first line stands fully lit (a finished card, not ghost text)
          const l0 = f.lines[0], tl = Math.max(l0.t0, ...(l0.words || []).map((w) => w.s || 0)) + 0.4;
          STYLE.cues.lyric(g, f, { t: tl, lt: tl - f.t0, dur: f.t1 - f.t0 });
        }
      }
    },
    cues: {
      title(g, cue, c) {
        const first = cue.t0 < 0.05, LT = first ? c.lt + 1.6 : c.lt, t = c.t;
        const out = M.ease.inExpo(M.map(c.lt, c.dur - 0.18, c.dur));
        const S = CUR.S;
        g.save(); g.translate(CX, H / 2); g.scale(1 - out, 1 - out); g.translate(-CX, -H / 2);
        if (cue.kicker) sticker(g, cue.kicker, MG, MG + 10, 46, K.red, M.ease.outBack(M.clamp((LT - 0.02) / 0.32)));
        // title rows, glyph by glyph
        const txt = String(cue.text || ''); const words = txt.split(' ');
        let rows = [txt];
        const size0 = 200;
        if (mw(g, txt, size0) > 1560 && words.length > 1) {
          if (words.length <= 4 || mw(g, txt, 100) < 2400) { let best = null; for (let k = 1; k < words.length; k++) { const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '); const m = Math.max(mw(g, a, 100), mw(g, b, 100)); if (!best || m < best.m) best = { m, r: [a, b] }; } rows = best.r; }
          else for (const sz of [150, 130, 116, 104]) {
            const rr2 = []; let cur = '';
            for (const wd of words) { const nx = cur ? cur + ' ' + wd : wd; if (cur && mw(g, nx, sz) > 1560) { rr2.push(cur); cur = wd; } else cur = nx; }
            if (cur) rr2.push(cur); rows = rr2; if (rr2.length <= 3) break;
          }
        }
        const size = Math.min(first ? 220 : 190, ...rows.map((r) => 100 * 1560 / mw(g, r, 100)));
        const lh = size * 1.08, yc = rows.length > 2 ? 360 : 420, y0 = yc - (rows.length - 1) * lh / 2 + size * 0.34;
        let gi = 0; const nG = rows.reduce((a, r) => a + r.length, 0), step = Math.min(PER / 4, 1.8 / Math.max(1, nG), Math.max(0.2, (c.dur || 9) * 0.4) / Math.max(1, nG));
        const glyphs = [];
        rows.forEach((r, ri) => {
          const rw = mw(g, r, size); let x = CX - rw / 2;
          for (let i = 0; i < r.length; i++) {
            const ch = r[i], cw = mw(g, r.slice(0, i + 1), size) - mw(g, r.slice(0, i), size);
            const tg = 0.12 + gi * step * 0.5; gi++;
            const p = M.clamp((LT - tg) / 0.2);
            if (ch !== ' ' && LT >= tg) glyphs.push({ ch, x: x + cw / 2, y: y0 + ri * lh, k: 0.3 + 0.7 * M.ease.outBack(p), dy: -60 * (1 - M.ease.outQuint(p)) });
            x += cw;
          }
        });
        const col = (gi2) => K.white;
        // the opening punch: the title squashes on T2 while a burst fires off its top-right corner
        if (cue === OPEN) {
          const sq = hitSq(t, OPEN_T2, 0.12);
          if (sq !== 1) { g.translate(CX, 420); g.scale(1 / Math.sqrt(sq), sq); g.translate(-CX, -420); }
        }
        for (const pass of [0, 1, 2]) for (const G of glyphs) {
          g.save(); g.translate(G.x, G.y + G.dy - size * 0.34); g.scale(G.k, G.k);
          g.font = font(size); g.textAlign = 'center'; g.lineJoin = 'round'; const sw = size * 0.16, d = size * 0.06;
          if (pass === 0) { g.fillStyle = K.ink; g.strokeStyle = K.ink; g.lineWidth = sw; g.strokeText(G.ch, d, size * 0.34 + d); g.fillText(G.ch, d, size * 0.34 + d); }
          else if (pass === 1) { g.lineWidth = sw; g.strokeStyle = K.ink; g.strokeText(G.ch, 0, size * 0.34); }
          else { g.fillStyle = col(); g.fillText(G.ch, 0, size * 0.34); }
          g.restore();
        }
        // the hero row gets the yellow fill (repaint fill only)
        if (rows.length > 1) {
          // nothing extra: white keeps one accent for the judgement words
        }
        // sub plate
        if (cue.sub) {
          const ts = cue === OPEN ? OPEN_T1 + 1.6 : gi * step * 0.5 + 0.3, p = M.ease.outBack(M.clamp((LT - ts) / 0.26));
          if (p > 0.01) {
            const s = Math.max(28, Math.min(44, 100 * 1560 / mw(g, cue.sub, 100, 600))), tw = mw(g, cue.sub, s, 600), w = tw + 70, h = 84, y = y0 + (rows.length - 1) * lh + size * 0.32 + 60;
            g.save(); g.translate(CX, y + h / 2); g.scale(p, p);
            plate(g, -w / 2, -h / 2, w, h, 42, K.cream, 10, 7);
            plain(g, cue.sub, 0, s * 0.36, s, K.ink, { align: 'center', weight: 600 });
            g.restore();
          }
        }
        g.restore();
        if (cue === OPEN && rows.length) { const rw = Math.max(...rows.map((r) => mw(g, r, size))); burst(g, Math.min(W - MG - 120, CX + rw / 2 + 40), y0 - size * 0.9, t, OPEN_T2, K.yellow, 1); }
        void S;
      },

      lyric(g, cue, c) {
        const t = c.t, seg = CUR; if (!seg || seg.cue !== cue) return;
        const line = cue.lines[seg.line]; if (!line) return;
        const judge = cue.section === 'outro' || !!cue.hero && cue.section !== 'outro' && false;
        const cy = seg.sec === 'call' ? 330 : 350;
        const ws = line.words || [];
        let mk = ws.filter((w) => HERO.test(w.w) || SHOUT.test(w.w)).slice(0, 3);
        if (!mk.length && ws.length) mk = [ws[ws.length - 1]];
        const r = lyricTelop(g, seg, line, t, seg.S, { judge, cy, judgeCol: seg.line % 2 ? K.yellow : K.pink, marks: new Set(mk.map((w) => w.s)) });

        // judgement burst on the first word of a shouted line
        if (judge && line.words[0]) { const row0 = r.L.L.filter((w) => w.row === 0); const minX = Math.min(...row0.map((w) => w.x)); burst(g, Math.max(MG + 60, CX + minX - 120), r.top + 60, t, line.words[0].s - 0.04, K.yellow, 0.9); }
      },

      fact(g, cue, c) {
        const t = c.t, lt = c.lt, S = CUR.S;
        const pin = M.ease.outBack(M.clamp(lt / 0.3)), pout = M.ease.inExpo(M.map(lt, c.dur - 0.18, c.dur));
        const w = 1300, x = M.lerp(2400, CX, pin) - 2300 * pout;
        g.save(); g.translate(x, 0); g.rotate(M.lerp(0.08, -0.012, pin));
        const labL = cue.label ? M.wrap(g, cue.label, 1080, { size: 50, family: FR, weight: 600 }) : [];
        const bigS = Math.min(210, 100 * 1080 / mw(g, cue.big, 100));
        const h = 120 + bigS * 0.95 + labL.length * 64 + (cue.note ? 66 : 0) + 30, capIn = CAPS.some((q) => q.t0 < cue.t1 && q.t1 > cue.t0 && !dupCap(q));
        const y = capIn ? Math.max(MG + 50, Math.min(470 - h / 2 - 20, 634 - h)) : 470 - h / 2 - 20;
        plate(g, -w / 2, y, w, h, 50, K.cream, 14, 10);
        // round tag (kicker) on the top edge, in the set hue
        if (cue.kicker) {
          const ks = 44, kw = mw(g, cue.kicker, ks) + 80;
          plate(g, -kw / 2, y - 42, kw, 84, 42, S.bg, 0, 8);
          telop(g, cue.kicker, 0, y + ks * 0.36, ks, { align: 'center', noShadow: true, sw: 0.2 });
        }
        let yy = y + 92 + bigS * 0.72;
        const land = beatT(beatAt(cue.t0 + 0.3).idx + 1);
        g.restore();
        // the number stamps in as the judgement word on the beat after the card lands
        const cx = x;
        burst(g, cx + Math.min(560, mw(g, cue.big, bigS) / 2 + 60), yy - bigS * 0.6, t, land, K.yellow, 0.9);
        g.save(); g.translate(cx, yy - bigS * 0.35); g.rotate(-0.04); g.scale(1 - pout, 1 - pout);
        if (t >= land) { const p = M.clamp((t - land) / 0.22), k = 1.45 - 0.45 * M.ease.outBack(p); g.scale(k, k); telop(g, cue.big, 0, bigS * 0.35, bigS, { align: 'center', color: S.key === 'yellow' ? K.pink : K.yellow, sw: 0.17 }); }
        else plain(g, cue.big, 0, bigS * 0.35, bigS, 'rgba(27,27,27,0.12)', { align: 'center', weight: 700 });
        g.restore();
        g.save(); g.translate(x, 0); g.rotate(M.lerp(0.08, -0.012, pin));
        yy += 30;
        labL.forEach((l, i) => { yy += 64; const a = M.clamp((lt - 0.35 - i * PER / 2) / 0.12); if (a > 0) plain(g, l, 0, yy, 50, K.ink, { align: 'center', weight: 600 }); });
        if (cue.note) { const a = M.clamp((lt - 0.35 - labL.length * PER / 2) / 0.12); if (a > 0) plain(g, cue.note, 0, yy + 62, 38, '#4A4A4A', { align: 'center', weight: 600 }); }
        g.restore();
      },

      facts(g, cue, c) {
        const t = c.t, lt = c.lt, S = CUR.S;
        const out = M.ease.inExpo(M.map(lt, c.dur - 0.16, c.dur));
        const ks = 46; if (cue.kicker) sticker(g, cue.kicker, MG, MG, ks, K.red, M.ease.outBack(M.clamp(lt / 0.25)) * (1 - out));
        const n = cue.items.length, gap = 44, pw = Math.min(540, (W - 2 * MG - (n - 1) * gap) / n), x0 = CX - (n * pw + (n - 1) * gap) / 2;
        const cols = ['#4D7CFE', '#FF5A5F', '#3FB8AF', '#FF8C42'];
        // a caption under this round: the plates sit higher and shorter so the caption pill never touches them
        const capIn = CAPS.some((q) => q.t0 < cue.t1 && q.t1 > cue.t0), ph = capIn ? 350 : 400, py0 = capIn ? 220 : 250;
        cue.items.forEach((it, k) => {
          const land = Math.max(it.t, cue.t0 + 0.24);
          if (t < land - 0.26) return;
          const p = M.clamp((t - (land - 0.26)) / 0.26), dy = t < land ? -140 * (1 - p * p) : 0, sq = hitSq(t, land, 0.14);
          const px = x0 + k * (pw + gap), py = py0 + [30, 0, 50, 20][k % 4];
          g.save(); g.translate(px + pw / 2, py + ph + dy); g.scale(1 / Math.sqrt(sq), sq); const kin = t < land ? 0.7 + 0.3 * p : 1; g.scale((1 - out) * kin, (1 - out) * kin); g.translate(-(px + pw / 2), -(py + ph));
          plate(g, px, py, pw, ph, 40, K.cream, 14, 10);
          // coloured header band
          g.save(); rr(g, px, py, pw, ph, 40); g.clip(); g.fillStyle = cols[k % 4]; g.fillRect(px, py, pw, 96); g.beginPath(); g.moveTo(px, py + 96); g.lineTo(px + pw, py + 96); ink(g, 8); g.restore();
          for (let d = 0; d < 3; d++) { g.beginPath(); g.arc(px + pw / 2 + (d - 1) * 44, py + 48, 13, 0, TAU); fillInk(g, d <= k ? K.yellow : K.white, 5); }
          rr(g, px, py, pw, ph, 40); ink(g, 10);
          const bs2 = Math.min(150, 100 * (pw - 70) / mw(g, it.big, 100));
          const ls = Math.min(46, 100 * (pw - 60) / mw(g, it.label, 100, 600));
          const mid = py + 96 + (ph - 96) / 2;
          telop(g, it.big, px + pw / 2, mid - 20 + bs2 * 0.2, bs2, { align: 'center', color: k === n - 1 ? K.yellow : K.white, sw: 0.17 });
          plain(g, it.label, px + pw / 2, mid + bs2 * 0.2 + 70, ls, K.ink, { align: 'center', weight: 600 });
          g.restore();
          burst(g, px + pw - 20, py + 20, t, land, K.yellow, 0.6);
        });
        void S;
      },

      caption(g, cue, c) {
        if (dupCap(cue)) return;
        const p = M.ease.outBack(M.clamp(c.lt / 0.22)) * (1 - M.ease.inExpo(M.map(c.lt, c.dur - 0.16, c.dur)));
        if (p <= 0.01) return;
        g.setTransform(1, 0, 0, 1, 0, 0);
        const s = 44, tw = mw(g, cue.text, s, 600), w = Math.min(W - 2 * MG, tw + 80), h = 86, y = 664;
        g.save(); g.translate(CX, y + h / 2); g.scale(p, p);
        plate(g, -w / 2, -h / 2, w, h, 43, K.cream, 10, 7);
        plain(g, cue.text, 0, s * 0.36, s, K.ink, { align: 'center', weight: 600 });
        g.restore();
      },

      cta(g, cue, c) {
        const t = c.t, lt = c.lt;
        const pin = M.ease.outBack(M.clamp(lt / 0.32));
        // report card: raised so the contestants' heads stay clear below it
        // missing fields fall back to the video's own text: the name is the film title (or the opening title,
        // or the last fact), the checklist the rapid-fire fact words; a card with nothing to say is not drawn
        const name = cue.text || STR(TL.title) || (MAIN.find((q) => q.type === 'title' && q.text) || {}).text || (MAIN.filter((q) => q.type === 'fact' && q.big).pop() || {}).big || '';
        if (!name.trim()) return;
        const subTxt = cue.sub || MAIN.filter((q) => q.type === 'facts').flatMap((q) => q.items.map((it) => it.big)).filter(Boolean).slice(0, 4).join(' · ');
        const lines = name.split('|').map((s) => s.trim()).filter(Boolean);
        const sparse = !subTxt && !cue.date, nSub = subTxt ? subTxt.split(' · ').length : 0;
        const x0 = 200, w = 1520, HB = 92;
        const ts = Math.min(sparse ? 150 : 108, ...lines.map((l) => 100 * (w - 200) / mw(g, l, 100)));
        // without a date stamp the card hugs its content (the full card is kept for the stamp's right third)
        const hC = HB + 30 + ts * 0.8 + (lines.length - 1) * ts * 1.04 + (nSub ? 86 + (nSub - 1) * 58 + 50 : 80);
        const h = cue.date ? 610 : Math.min(610, hC), y0 = cue.date ? 100 : Math.max(MG, 405 - h / 2);
        g.save(); g.translate(CX, y0 + h / 2); g.rotate(M.lerp(-0.05, -0.008, pin)); const k0 = 0.4 + 0.6 * pin; g.scale(k0, k0); g.translate(-CX, -(y0 + h / 2));
        plate(g, x0, y0, w, h, 44, K.cream, 14, 10);
        g.save(); rr(g, x0, y0, w, h, 44); g.clip(); g.fillStyle = HUE.blue; g.fillRect(x0, y0, w, HB); g.beginPath(); g.moveTo(x0, y0 + HB); g.lineTo(x0 + w, y0 + HB); ink(g, 8); g.restore();
        rr(g, x0, y0, w, h, 44); ink(g, 10);
        const ks = Math.min(40, 100 * (w - 100) / mw(g, STR(cue.kicker), 100, 600));
        if (cue.kicker) telop(g, cue.kicker, CX, y0 + HB / 2 + ks * 0.36, ks, { align: 'center', noShadow: true, sw: 0.2, weight: 600 });
        // typewritten name, centred on the card (each row's start is fixed, so the text never moves)
        const nCh = lines.reduce((a, l) => a + l.length, 0);
        let ci = 0; const cstep = Math.min(PER / 4, 1.7 / Math.max(1, nCh), c.dur * 0.35 / Math.max(1, nCh)), t0 = 0.22;
        lines.forEach((l, i) => {
          const nShow = M.clamp(Math.floor((lt - t0) / cstep) - ci + 1, 0, l.length); ci += l.length;
          const lw = mw(g, l, ts, 700);
          if (nShow > 0) plain(g, l.slice(0, nShow), CX - lw / 2, y0 + HB + 30 + ts * 0.8 + i * ts * 1.04, ts, K.ink, { weight: 700 });
        });
        const tEnd = t0 + ci * cstep;
        // checklist (left two thirds) pops one per beat, right after the name
        const sub = subTxt ? subTxt.split(' · ') : [];
        const sy = y0 + HB + 30 + ts * 0.8 + (lines.length - 1) * ts * 1.04 + 86;
        const cx0 = x0 + 110;
        sub.forEach((l, i) => {
          const tt = tEnd + 0.15 + i * Math.min(PER, Math.max(0.12, (c.dur - tEnd - 0.8) / Math.max(1, sub.length))); if (lt < tt) return;
          const p = M.ease.outBack(M.clamp((lt - tt) / 0.2)), y = sy + i * 58;
          g.save(); g.translate(cx0, y - 12); g.scale(p, p);
          rr(g, -16, -16, 32, 32, 8); fillInk(g, K.white, 5);
          g.beginPath(); g.moveTo(-9, 0); g.lineTo(-2, 8); g.lineTo(11, -9); ink(g, 6);
          g.restore();
          const ls = Math.min(38, 100 * 820 / mw(g, l, 100, 600));
          plain(g, l, cx0 + 36, y, ls, K.ink, { weight: 600 });
        });
        g.restore();
        // the date stamp: a grade stamp on the right third, landing on the first beat after the name is typed
        if (cue.date) {
          const tStamp = beatT(beatAt(cue.t0 + tEnd + 0.05).idx + 1);
          if (t >= tStamp) {
            const m = cue.date.match(/^(\D+?)\s+(\w+\s+\d.*)$/) || [null, '', cue.date];
            const cx = 1440, cy = sy + 70, p = M.clamp((t - tStamp) / 0.22), k = 1.6 - 0.6 * M.ease.outBack(p), sq = hitSq(t, tStamp + 0.22, 0.08);
            g.save(); g.translate(cx, cy); g.rotate(-0.1); g.scale(k / Math.sqrt(sq), k * sq);
            const sw = 420, sh = 200;
            plate(g, -sw / 2, -sh / 2, sw, sh, 34, K.red, 12, 9);
            rr(g, -sw / 2 + 14, -sh / 2 + 14, sw - 28, sh - 28, 24); g.lineWidth = 5; g.strokeStyle = K.white; g.stroke();
            if (m[1]) telop(g, m[1], 0, -30, 48, { align: 'center', noShadow: true, sw: 0.2 });
            const ds = Math.min(74, 100 * (sw - 70) / mw(g, m[2], 100));
            telop(g, m[2], 0, m[1] ? 50 : ds * 0.36, ds, { align: 'center', color: K.yellow, noShadow: true, sw: 0.2 });
            g.restore();
            burst(g, cx + 230, cy - 110, t, tStamp, K.yellow, 0.8);
          }
        }
      },
    },
    post(g, c) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      // hard cut + a very short white flash on every new round
      const seg = segAt(c.t), dt = c.t - seg.t0;
      // 2 frames: a white iris that already opens onto the new set (never a blank frame)
      if (seg.t0 > 0.05 && dt >= 0 && dt < 2 / 30) {
        // outside the iris: the closing set's stage colour (never flat white)
        const r = dt < 1 / 30 ? 900 : 1060, pv = SEG[seg.i - 1];
        g.beginPath(); g.rect(0, 0, W, H); g.arc(CX, H / 2, r, 0, TAU, true); g.fillStyle = pv ? setOf(pv.key).bg : seg.S.bg; g.fill('evenodd');
        g.beginPath(); g.arc(CX, H / 2, r, 0, TAU); g.lineWidth = OL; g.strokeStyle = K.ink; g.stroke();
      }
    },
  };
  void lum;
})();
