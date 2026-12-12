/* STYLE: riot — maximalist risograph collage (Paula Scher type on a three-ink riso print).
 * Paper F2ECE3. Inks: fluoro pink FF48B0, blue 0078BF, yellow FFE800, overprinting with 'multiply'
 * (pink+blue = purple, blue+yellow = green, pink+yellow = red). No black ink, no white ink: white is paper.
 * Type: Anton / Dela Gothic One / Bebas Neue slabs sized row by row to fill the measure, Fraunces italic
 * for the small words, Permanent Marker for hand notes (sparingly).
 * Motion: words slam 1.25 -> 1 over 5 frames on their timestamp; plates misregister 2–6 px and re-jitter on
 * every beat; marquee bands scroll as a function of t; starburst stickers carry the timeline's facts;
 * pattern tiles stamp on downbeats; the chorus densifies and swaps plates on every downbeat.
 * The hero line always sits on a solid paper or ink block (knockout), so it reads over the chaos.
 */
(function () {
  const PAPER = '#F2ECE3';
  const INK = { pink: '#FF48B0', blue: '#0078BF', yellow: '#FFE800' };
  const ANG = { blue: 15, pink: 75, yellow: 45 };           // screen angles (deg)
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const F = { anton: 'Anton', dela: 'Dela Gothic One', bebas: 'Bebas Neue', fr: 'Fraunces', mk: 'Permanent Marker' };
  const TRK = { Anton: -0.005, 'Dela Gothic One': -0.02, 'Bebas Neue': 0.01, 'Permanent Marker': 0 };
  const IT = 0.48, GAP = 0.22, IT_MIN = 112;
  const TL = window.TIMELINE;
  const CAPS = TL.cues.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const capAt = (t) => CAPS.some((c) => t >= c.t0 - 0.2 && t < c.t1 + 0.1);
  // the marquee word: the video's own name — last word of its title, else its key/hero term as written in the timeline
  const nrm = (w) => String(w || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '').replace(/(?:'s|s)$/, '');
  const SURF = new Map();   // normalised word -> first spelling in the timeline
  TL.cues.forEach((c) => [c.text, c.big, c.kicker, c.label, ...(c.lines || []).map((l) => l.text), ...(c.items || []).map((i) => i.big)]
    .forEach((s) => String(s || '').split(/[\s|/\-–—]+/).forEach((w) => { const b = w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''), k = nrm(b); if (k && b.length >= 3 && !SURF.has(k)) SURF.set(k, b); })));
  const brandWord = () => {
    const tw = String(TL.title || '').trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
    if (tw.length) return tw[tw.length - 1].replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    const hw = M.heroWords(), pick = hw.find((w) => M.key(w) && SURF.has(w)) || hw.find((w) => SURF.has(w) && !/^\d/.test(w));
    if (pick) return SURF.get(pick);
    return [...SURF.values()].sort((a, b) => b.length - a.length)[0] || '';
  };
  const BRAND = brandWord().toUpperCase();
  const MARQ = BRAND ? BRAND + ' · ' : '· ✦ · ';
  const MAIN = cueSorted().filter((c) => c.type !== 'caption');
  function cueSorted() { return TL.cues.slice().sort((a, b) => a.t0 - b.t0); }
  const FIRST_T0 = MAIN.length ? MAIN[0].t0 : Infinity;
  // the cover shown before the first cue (only when the film does not open on a cue)
  const COVER = { type: 'title', t0: -1, t1: FIRST_T0, text: String(TL.title || BRAND).replace(/[|]/g, ' ').trim(), kicker: '', sub: '' };

  // stickers carry only facts that are in the timeline
  const BADGES = [];
  TL.cues.forEach((c) => { if (c.type === 'facts') c.items.forEach((it) => BADGES.push({ top: '', big: it.big, bot: it.label })); });
  TL.cues.forEach((c) => { if (c.type === 'fact' && c.big && c.big.length <= 10) BADGES.push({ top: c.kicker || '', big: c.big, bot: '' }); });
  if (!BADGES.length) { // no facts in this video: stickers carry its hero terms instead
    const hw = M.heroWords().filter((w) => SURF.has(w)).map((w) => SURF.get(w).toUpperCase()).filter((w) => w.length <= 10);
    (hw.length ? hw.slice(0, 4) : BRAND ? [BRAND] : []).forEach((w) => BADGES.push({ top: '', big: w, bot: '' }));
  }
  const LINES = []; TL.cues.filter((c) => c.type === 'lyric').sort((a, b) => a.t0 - b.t0).forEach((c) => c.lines.forEach((l) => LINES.push(l)));
  const FACTS = TL.cues.filter((c) => c.type === 'fact').sort((a, b) => a.t0 - b.t0);

  const SMALL = new Set(['a', 'the', 'to', 'of', 'in', 'on', 'and', 'by', 'for', 'into', 'that', 'but', 'with', 'at', 'as', 'or', 'an']);
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');

  // ---------------- plates ----------------
  const OFF = { pink: [0, 0], blue: [0, 0], yellow: [0, 0] };
  const INKS = ['pink', 'blue', 'yellow'];
  function setPlates(c, lvl, boost) {
    const bi = Math.max(0, c.beatIdx);
    const lo = [2, 2.5, 3][lvl], hi = [3, 4.5, 6][lvl];
    INKS.forEach((n, k) => {
      const r = M.rng(bi * 31 + k * 7 + 11), a = r() * TAU, m = M.lerp(lo, hi, r()) * boost;
      OFF[n] = [Math.cos(a) * m, Math.sin(a) * m];
    });
  }
  function ink(g, name, fn, k = 1) {
    const o = OFF[name]; g.save(); g.globalCompositeOperation = 'multiply'; g.translate(o[0] * k, o[1] * k);
    g.fillStyle = g.strokeStyle = INK[name]; fn(INK[name], name); g.restore();
  }
  function knock(g, fn) { g.save(); g.globalCompositeOperation = 'source-over'; g.fillStyle = g.strokeStyle = PAPER; fn(PAPER); g.restore(); }
  function print(g, list, fn, k = 1) { for (const n of list) { if (n === 'knock') knock(g, fn); else ink(g, n, fn, k); } }

  // ---------------- screens ----------------
  const HT = {};
  function htPat(g, name, tone, pitch = 11, tx = 0, ty = 0) {
    tone = M.clamp(tone, 0.04, 0.74);
    const q = Math.round(tone * 20) / 20, key = name + q + '_' + pitch;
    let p = HT[key];
    if (!p) {
      const cv = document.createElement('canvas'); cv.width = cv.height = pitch; const x = cv.getContext('2d');
      x.fillStyle = INK[name]; x.beginPath(); x.arc(pitch / 2, pitch / 2, pitch * Math.sqrt(q / Math.PI), 0, TAU); x.fill();
      p = HT[key] = g.createPattern(cv, 'repeat');
    }
    p.setTransform(new DOMMatrix().translateSelf(tx, ty).rotateSelf(ANG[name]));
    return p;
  }
  function mkCanvas(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  // halftone fields printed once at load with M.halftone, the grid turned to each ink's screen angle
  function field(name, w, h, step, fn) {
    return mkCanvas(w, h, (x) => {
      const a = ANG[name] * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), cx = w / 2, cy = h / 2, R = Math.hypot(w, h) / 2 + step;
      x.translate(cx, cy); x.rotate(a); x.translate(-cx, -cy);
      M.halftone(x, cx - R, cy - R, 2 * R, 2 * R, step, (px, py) => {
        const dx = px - cx, dy = py - cy, ix = cx + dx * ca - dy * sa, iy = cy + dx * sa + dy * ca;
        if (ix < 0 || iy < 0 || ix > w || iy > h) return 0;
        return fn(ix, iy);
      }, INK[name]);
    });
  }
  const SUN = {}, RINGS = {}, RAMP = {};
  INKS.forEach((n) => {
    SUN[n] = field(n, 1100, 1100, 15, (x, y) => { const d = Math.hypot(x - 550, y - 550) / 540; return d > 1 ? 0 : Math.pow(1 - d, 0.6) * 1.02; });
    RINGS[n] = field(n, 1100, 1100, 13, (x, y) => { const d = Math.hypot(x - 550, y - 550); if (d > 540) return 0; return (0.5 + 0.5 * Math.cos(d / 30)) * (1 - d / 600); });
    RAMP[n] = field(n, 2200, 640, 15, (x, y) => (y / 640) * 0.95);
  });
  // paper: grain and fibres (under the inks) and plate wear (paper specks over the inks, 3 variants on 2s)
  const GRAIN = mkCanvas(W, H, (x) => {
    const r = M.rng(77);
    for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(110,90,70,${0.05 + r() * 0.08})`; x.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1 + r() * 1.6); }
    x.lineWidth = 1; for (let i = 0; i < 260; i++) { const px = r() * W, py = r() * H, a = r() * TAU, l = 8 + r() * 22; x.strokeStyle = `rgba(120,100,80,${0.05 + r() * 0.07})`; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 0.6) * l * 0.6, py + Math.sin(a + 0.6) * l * 0.6, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  });
  const WEAR = [0, 1, 2].map((k) => mkCanvas(W, H, (x) => {
    const r = M.rng(500 + k * 17); x.fillStyle = PAPER;
    for (let i = 0; i < 3800; i++) { const s = 0.8 + r() * 1.8; x.fillRect(r() * W, r() * H, s, s); }
    x.globalAlpha = 0.14; for (let i = 0; i < 90; i++) { x.beginPath(); x.ellipse(r() * W, r() * H, 6 + r() * 30, 2 + r() * 6, r() * 3, 0, TAU); x.fill(); }
  }));

  // ---------------- geometry ----------------
  function poly(g, P) { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); g.closePath(); }
  function tornRect(x, y, w, h, seed, amp = 5, step = 20) {
    const r = M.rng(seed), P = [];
    for (let u = 0; u < w; u += step) P.push([x + u, y + (r() * 2 - 1) * amp]);
    P.push([x + w, y + (r() * 2 - 1) * amp]); P.push([x + w + (r() * 2 - 1) * amp * 0.6, y + h * 0.5]);
    const B = []; for (let u = 0; u < w; u += step) B.push([x + u, y + h + (r() * 2 - 1) * amp]);
    B.push([x + w, y + h + (r() * 2 - 1) * amp]); B.reverse(); P.push(...B);
    P.push([x + (r() * 2 - 1) * amp * 0.6, y + h * 0.5]);
    return P;
  }
  function star(g, x, y, R, n, inner, rot) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? R * inner : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath();
  }

  // ---------------- type measuring + Scher row layout ----------------
  const MW = {};
  function m100(g, d, fam, it) {
    const k = d + '|' + fam + '|' + (it ? 1 : 0);
    if (!(k in MW)) MW[k] = M.measure(g, d, { size: 100, family: it ? F.fr : fam, weight: it ? 600 : 400, style: it ? 'italic' : 'normal', tracking: it ? 0 : (TRK[fam] || 0) });
    return MW[k];
  }
  const CAP = {};
  function capH(g, fam) { if (!(fam in CAP)) { g.font = M.font(100, fam, 400); CAP[fam] = g.measureText('H').actualBoundingBoxAscent / 100; } return CAP[fam]; }
  function tokens(words, at) {
    return words.map((w, i) => {
      const b = bare(w.w), small = SMALL.has(b);
      return { d: small ? b : w.w.toUpperCase(), s: at ? at(i, w) : w.s, small, hero: HERO.test(b), raw: b, i };
    });
  }
  function famDefault(toks, ri) { return toks.some((t) => t.hero && t.raw.length > 3) ? F.dela : (ri % 2 ? F.bebas : F.anton); }
  function rowFit(g, toks, fam, maxW, minS, maxS) {
    let wS = 0, wI = 0;
    for (const t of toks) { if (t.small) wI += m100(g, t.d, fam, true); else wS += m100(g, t.d, fam, false); }
    if (!wS) return null;
    const n = toks.length;
    let S = maxW / ((wS + wI * IT) / 100 + (n - 1) * GAP), itS = IT * S;
    if (wI && itS < IT_MIN) { itS = IT_MIN; S = (maxW - wI * itS / 100) / (wS / 100 + (n - 1) * GAP); }
    if (S < minS) return null;
    S = Math.min(S, maxS); itS = wI ? Math.max(IT_MIN, IT * S) : 0;
    let x = 0; const out = [];
    for (const t of toks) { const size = t.small ? itS : S, w = m100(g, t.d, fam, t.small) * size / 100; out.push({ ...t, x, w, size }); x += w + GAP * S; }
    const desc = toks.some((t) => t.small && /[fgjpqy]/.test(t.d));
    return { toks: out, fam, S, itS, width: x - GAP * S, cap: capH(g, fam) * S, desc };
  }
  // vertical stacking of rows (sets r.gap), returns the total height
  function stack(rows) {
    let h = 0; rows.forEach((r, i) => { h += r.cap; if (i) r.gap = 0.2 * Math.min(r.S, rows[i - 1].S) + 0.07 * Math.max(r.S, rows[i - 1].S) + 12 + (rows[i - 1].desc ? 0.12 * rows[i - 1].itS : 0); else r.gap = 0; h += r.gap; });
    return h;
  }
  // long text (more words or rows than the search covers): greedy rows at the largest size that fits, each row then filled to the measure
  function greedy(g, toks, o, ff) {
    for (let S = Math.min(o.maxS, 220); S >= 56; S *= 0.94) {
      const itS = Math.max(IT * S, Math.min(IT_MIN, S * 0.8)), parts = [[]];
      const wOf = (t, fam) => m100(g, t.d, fam, t.small) * (t.small ? itS : S) / 100;
      const rowW = (rt, fam) => rt.reduce((a, t) => a + wOf(t, fam), 0) + (rt.length - 1) * GAP * S;
      let ok = true;
      for (const t of toks) {
        const cur = parts[parts.length - 1], ri = parts.length - 1, cand = cur.concat([t]);
        if (!cur.length || cur.every((k) => k.small) || rowW(cand, ff(cand, ri)) <= o.maxW) cur.push(t);
        else parts.push([t]);
      }
      const rows = [];
      for (let ri = 0; ri < parts.length && ok; ri++) {
        const rt = parts[ri], fam = ff(rt, ri);
        if (rowW(rt, fam) > o.maxW + 0.5) { ok = false; break; }
        let x = 0; const out = [];
        for (const t of rt) { const size = t.small ? itS : S, w = wOf(t, fam); out.push({ ...t, x, w, size }); x += w + GAP * S; }
        rows.push({ toks: out, fam, S, itS: rt.some((t) => t.small) ? itS : 0, width: x - GAP * S, cap: capH(g, fam) * S, desc: rt.some((t) => t.small && /[fgjpqy]/.test(t.d)) });
      }
      if (!ok || stack(rows) + tail(rows[rows.length - 1]) > o.maxH) continue;
      const filled = parts.map((rt, ri) => (rt.every((t) => t.small) ? null : rowFit(g, rt, rows[ri].fam, o.maxW, S, Math.min(o.maxS, S * 1.35))));
      if (filled.every(Boolean)) { const h2 = stack(filled) + tail(filled[filled.length - 1]); if (h2 <= o.maxH) return { rows: filled, h: h2, score: 0 }; }
      return { rows, h: stack(rows) + tail(rows[rows.length - 1]), score: 0 };
    }
    return null;
  }
  // how far the last row's ink drops below its baseline (commas, Q, J, italic descenders), beyond the 8 px the safe area forgives
  const DSC = {};
  function tail(r) {
    if (!r) return 0; let d = 0;
    for (const k of r.toks) {
      const f = k.small ? F.fr : r.fam, key = k.d + '|' + f;
      if (!(key in DSC)) { g0.font = M.font(100, f, k.small ? 600 : 400, k.small ? 'italic' : 'normal'); DSC[key] = Math.max(0, g0.measureText(k.d).actualBoundingBoxDescent || 0) / 100; }
      d = Math.max(d, DSC[key] * k.size);
    }
    return Math.max(0, d - 8);
  }
  const g0 = document.createElement('canvas').getContext('2d');
  function inkFit(g, r, maxW) {
    if (!r.toks.length) return false;
    const ink = (k) => { const f = k.small ? F.fr : r.fam; g.save(); g.font = M.font(k.size, f, k.small ? 600 : 400, k.small ? 'italic' : 'normal');
      if ('letterSpacing' in g) g.letterSpacing = (k.small ? 0 : (TRK[f] || 0)) * k.size + 'px'; const m = g.measureText(k.d); g.restore(); return m; };
    const a = r.toks[0], b = r.toks[r.toks.length - 1];
    const L = Math.max(0, ink(a).actualBoundingBoxLeft || 0), R = b.x + (ink(b).actualBoundingBoxRight || b.w), span = R + L;
    if (span <= maxW + 1 && L <= 2) return false;
    const f = Math.min(1, maxW / span), dx = L > 2 ? L * f : 0;
    r.S *= f; r.itS *= f; r.cap *= f; r.width = (r.width) * f + dx;
    r.toks = r.toks.map((k) => ({ ...k, x: k.x * f + dx, w: k.w * f, size: k.size * f }));
    return true;
  }
  const LAY = {};
  function layout(g, key, toks, o) {
    if (LAY[key]) return LAY[key];
    const n = toks.length, famFn = o.fam || famDefault;
    let best = null;
    const tryRows = (parts, minS) => {
      const rows = [];
      for (let ri = 0; ri < parts.length; ri++) {
        const rt = parts[ri]; if (rt.every((t) => t.small)) return;
        const r = rowFit(g, rt, famFn(rt, ri), o.maxW, minS, o.maxS); if (!r) return; rows.push(r);
      }
      let h = 0; rows.forEach((r, i) => { h += r.cap; if (i) r.gap = 0.2 * Math.min(r.S, rows[i - 1].S) + 0.07 * Math.max(r.S, rows[i - 1].S) + 12 + (rows[i - 1].desc ? 0.12 * rows[i - 1].itS : 0); else r.gap = 0; h += r.gap; });
      h += tail(rows[rows.length - 1]);
      if (h > o.maxH) return;
      let fill = 0; rows.forEach((r) => { fill += r.width * r.cap; });
      fill /= o.maxW * o.maxH;
      const Ss = rows.map((r) => r.S), disp = Math.max(...Ss) / Math.min(...Ss);
      const score = fill - 0.1 * Math.max(0, disp - 2.0) - 0.02 * rows.length;
      if (!best || score > best.score) best = { rows, h, score };
    };
    if (o.forced) tryRows(o.forced, o.minS);
    else {
      if (n <= 13) for (const minS of [o.minS, 120, 100]) {
        for (let mask = 0; mask < (1 << (n - 1)); mask++) {
          const parts = [[toks[0]]]; for (let i = 1; i < n; i++) { if (mask & (1 << (i - 1))) parts.push([]); parts[parts.length - 1].push(toks[i]); }
          if (parts.length > (o.maxRows || 4)) continue;
          tryRows(parts, minS);
        }
        if (best) break;
      }
    }
    if (!best && n) { // a wide face did not fit: same search on the condensed faces
      const f0 = famFn, f2 = (rt, ri) => { const f = f0(rt, ri); return f === F.dela ? F.anton : f; };
      if (o.forced) tryRowsF(o.forced, o.minS, f2);
      if (!best && n <= 13) for (const minS of [o.minS, 120, 100]) {
        for (let mask = 0; mask < (1 << (n - 1)); mask++) {
          const parts = [[toks[0]]]; for (let i = 1; i < n; i++) { if (mask & (1 << (i - 1))) parts.push([]); parts[parts.length - 1].push(toks[i]); }
          if (parts.length > (o.maxRows || 4)) continue;
          tryRowsF(parts, minS, f2);
        }
        if (best) break;
      }
      if (!best) best = greedy(g, toks, o, f2);
    }
    if (!best) { // last resort: shrink everything to fit
      const tk = toks.length ? (toks.every((t) => t.small) ? toks.map((t) => ({ ...t, small: false, d: t.d.toUpperCase() })) : toks) : [{ d: ' ', s: 0, small: false, raw: '', i: 0 }];
      const r = rowFit(g, tk, famFn(tk, 0), o.maxW, 10, o.maxS);
      if (r) { r.gap = 0; best = { rows: [r], h: r.cap }; } else best = { rows: [], h: 0 };
    }
    function tryRowsF(parts, minS, ff) {
      const rows = [];
      for (let ri = 0; ri < parts.length; ri++) {
        const rt = parts[ri]; if (rt.every((t) => t.small)) return;
        const r = rowFit(g, rt, ff(rt, ri), o.maxW, minS, o.maxS); if (!r) return; rows.push(r);
      }
      const h = stack(rows) + tail(rows[rows.length - 1]); if (h > o.maxH) return;
      let fill = 0; rows.forEach((r) => { fill += r.width * r.cap; }); fill /= o.maxW * o.maxH;
      const Ss = rows.map((r) => r.S), disp = Math.max(...Ss) / Math.min(...Ss);
      const score = fill - 0.1 * Math.max(0, disp - 2.0) - 0.02 * rows.length;
      if (!best || score > best.score) best = { rows, h, score };
    }
    // the chosen rows, measured at their real size: glyph ink past the advance (negative tracking on the last letter, a slanted
    // first letter, rounding of the 100 px measure) is pulled back inside the measure
    let fixed = false;
    best.rows.forEach((r) => { if (inkFit(g, r, o.maxW)) fixed = true; });
    if (fixed) best.h = stack(best.rows) + tail(best.rows[best.rows.length - 1]);
    best.maxRowW = best.rows.length ? Math.max(...best.rows.map((r) => r.width)) : 0;
    return (LAY[key] = best);
  }
  // place rows in a box -> absolute baselines / x
  function place(L, box, align, vAlign = 'center') {
    let y = box.y + (vAlign === 'top' ? 0 : (box.h - L.h) / 2);
    return L.rows.map((r, i) => {
      y += r.gap + r.cap;
      const al = typeof align === 'function' ? align(i) : align;
      const x = al === 'right' ? box.x + box.w - r.width : al === 'center' ? box.x + (box.w - r.width) / 2 : box.x;
      return { ...r, x, y, ri: i, al };
    });
  }
  // accents above the cap height (Ã Ó É) and below the baseline (Ç Ą) on the row's display words: the plate covers them,
  // so paper-coloured text on a plate never loses its marks to the paper around it
  const ACC = {};
  function accOf(r) {
    let up = 0, dn = 0;
    for (const k of r.toks) {
      if (k.small || !/[^\x00-\x7f]/.test(k.d)) continue;
      const key = k.d + '|' + r.fam;
      if (!(key in ACC)) { g0.font = M.font(100, r.fam, 400); const m = g0.measureText(k.d), m0 = g0.measureText(k.d.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''));
        ACC[key] = [Math.max(0, (m.actualBoundingBoxAscent || 0) - (m0.actualBoundingBoxAscent || 0)) / 100, Math.max(0, (m.actualBoundingBoxDescent || 0) - (m0.actualBoundingBoxDescent || 0)) / 100]; }
      up = Math.max(up, ACC[key][0] * k.size); dn = Math.max(dn, ACC[key][1] * k.size);
    }
    return [up, dn];
  }
  function stripBox(r) {
    const [au, ad] = accOf(r);
    const px = 0.12 * r.S, pt = 0.08 * r.S + (au ? au + 0.02 * r.S : 0), pb = 0.08 * r.S + (r.desc ? 0.2 * r.itS : 0) + (ad ? ad + 0.02 * r.S : 0);
    return { x: r.x - px, y: r.y - r.cap - pt, w: r.width + px * 2, h: r.cap + pt + pb };
  }

  // ---------------- colour duos (each passes 4.5:1) ----------------
  const DUO = {
    paper: { block: [], text: ['blue', 'pink'], line: 'yellow' },       // purple on paper   ~12:1
    pink: { block: ['pink'], text: ['blue'], line: 'yellow' },          // purple on pink     ~5.4:1
    yellow: { block: ['yellow'], text: ['blue'], line: 'pink' },        // green on yellow    ~5.3:1
    purple: { block: ['blue', 'pink'], text: ['knock', 'yellow'], line: 'yellow' }, // yellow on purple ~11:1
    purpleP: { block: ['blue', 'pink'], text: ['knock'], line: 'yellow' },          // paper on purple ~12:1
    green: { block: ['blue', 'yellow'], text: ['knock'], line: 'pink' },            // paper on green ~5.9:1
  };
  const DUOS = {
    verse: ['paper', 'pink', 'purpleP'], bridge: ['yellow', 'green'], pre: ['paper', 'yellow', 'purple'],
    chorus: ['purple', 'yellow', 'paper', 'pink', 'green', 'purpleP'], outro: ['yellow', 'purple', 'pink', 'paper', 'green'],
    call: ['yellow', 'purple'], intro: ['paper', 'paper'], fact: ['purple', 'yellow', 'pink', 'green', 'purpleP', 'yellow'],
  };
  const INKSET = { verse: ['blue', 'pink'], bridge: ['blue', 'yellow'] };
  const PERMS = [['pink', 'blue', 'yellow'], ['blue', 'yellow', 'pink'], ['yellow', 'pink', 'blue'], ['pink', 'yellow', 'blue'], ['blue', 'pink', 'yellow'], ['yellow', 'blue', 'pink']];
  // marquee band + text in a readable overprint for a given ink
  function bandFor(n, set) {
    if (n === 'yellow') return { band: ['yellow'], text: ['blue'] };
    if (n === 'pink') return { band: ['pink'], text: ['blue'] };
    if (set && !set.includes('pink')) return { band: ['blue', 'yellow'], text: ['knock'] };
    return { band: ['blue', 'pink'], text: ['knock', 'yellow'] };
  }

  function modeOf(cue) {
    if (!cue) return 'verse';
    if (cue.type === 'lyric') return cue.section || 'verse';
    return { title: 'intro', fact: 'fact', facts: 'facts', cta: 'cta' }[cue.type] || 'verse';
  }
  const LEVEL = { verse: 0, bridge: 0, intro: 1, fact: 1, pre: 1, call: 2, cta: 1, facts: 2, chorus: 2, outro: 2 };
  const db = (t) => M.lastOf(M.A.downbeats, t);
  function firstBeatAfter(t, arr = M.A.beats) { for (const b of arr) if (b >= t - 0.02) return b; return t; }

  // ---------------- background pieces ----------------
  function marquee(g, c, o) {
    const { band, text } = o.col;
    g.save(); g.translate(W / 2 + (o.dx || 0), o.y); g.rotate(o.ang * Math.PI / 180);
    const L = 2700, h = o.h, size = h * 0.8, fam = o.fam || F.anton, ch = capH(g, fam) * size;
    const unit = m100(g, MARQ, fam, false) * size / 100;
    const sh = (((c.t * o.speed) % unit) + unit) % unit;
    const x0 = -L / 2 - sh, reps = Math.ceil(L / unit) + 2;
    if (o.p != null && o.p < 1) { g.beginPath(); g.rect(-L / 2, -h, L * o.p, h * 2); g.clip(); }
    knock(g, () => poly(g, tornRect(-L / 2, -h / 2, L, h, o.seed || 3, 4, 26))); g.fill();
    print(g, band, () => { poly(g, tornRect(-L / 2, -h / 2, L, h, o.seed || 3, 4, 26)); g.fill(); }, 0.8);
    // the band's words are a printed texture that bleeds off the sheet: one cached unit, stamped along the band
    print(g, text, (col) => { const u = marqUnit(g, fam, size, col); for (let i = 0; i < reps; i++) g.drawImage(u.cv, x0 + i * unit - u.pad, ch / 2 - u.base); }, 0.6);
    g.restore();
  }
  const MQ = {};
  function marqUnit(g, fam, size, col) {
    const k = fam + '|' + size + '|' + col;
    if (MQ[k]) return MQ[k];
    const unit = m100(g, MARQ, fam, false) * size / 100, pad = Math.ceil(size * 0.3), base = Math.ceil(size * 1.1);
    const cv = mkCanvas(Math.ceil(unit + 2 * pad), Math.ceil(size * 1.5), (x) => M.text(x, MARQ, pad, base, { size, family: fam, tracking: TRK[fam] || 0, color: col }));
    return (MQ[k] = { cv, pad, base });
  }
  function sunField(g, kind, n, x, y, s, rot) {
    const img = (kind === 'rings' ? RINGS : SUN)[n];
    ink(g, n, () => { g.translate(x, y); g.rotate(rot); g.scale(s, s); g.drawImage(img, -550, -550); });
  }
  function rampField(g, n, x, y, w, h, flip) {
    ink(g, n, () => { g.translate(x, y); if (flip) { g.scale(1, -1); } g.drawImage(RAMP[n], 0, flip ? -h : 0, w, h); });
  }
  const MOTIFS = 8;
  function motif(g, kind, x, y, s, n, rot, solid) {
    g.save(); g.translate(x + s / 2, y + s / 2); g.rotate(rot * Math.PI / 2); g.translate(-s / 2, -s / 2);
    g.fillStyle = solid ? INK[n] : htPat(g, n, 0.5, 9, x, y);
    g.beginPath();
    switch (kind) {
      case 0: g.moveTo(0, 0); g.arc(0, 0, s, 0, Math.PI / 2); g.closePath(); break;                     // quarter
      case 1: g.arc(s / 2, s, s / 2, Math.PI, 0); g.closePath(); break;                                     // half-disc
      case 2: g.moveTo(0, s); g.lineTo(s / 2, 0); g.lineTo(s, s); g.closePath(); break;                    // triangle
      case 3: for (let i = 0; i < 3; i++) g.rect(0, i * s / 3 + s / 12, s, s / 6); break;                  // stripes
      case 4: g.arc(s / 2, s / 2, s * 0.42, 0, TAU); break;                                                // dot
      case 5: g.rect(s * 0.36, 0, s * 0.28, s); g.rect(0, s * 0.36, s, s * 0.28); break;                   // cross
      case 6: g.rect(0, 0, s / 2, s / 2); g.rect(s / 2, s / 2, s / 2, s / 2); break;                       // checker
      default: g.moveTo(0, 0); g.lineTo(s, 0); g.lineTo(0, s); g.closePath(); break;                        // half-square
    }
    g.fill(); g.restore();
  }
  function tiles(g, c, keep, inkOf, since, region) {
    const D = M.A.downbeats, i = db(c.t);
    for (let k = Math.max(0, i - keep + 1); k <= i; k++) {
      if (D[k] < since - 0.01) continue;
      const r = M.rng(k * 13 + 5), cell = r() < 0.5 ? 108 : 132;
      const cols = 2 + Math.floor(r() * 4), rows = 1 + Math.floor(r() * 3);
      const R = region || { x: MG, y: MG, w: W - 2 * MG, h: H - 2 * MG };
      const nx = Math.max(1, Math.floor(R.w / cell) - cols), ny = Math.max(1, Math.floor(R.h / cell) - rows);
      const x0 = R.x + Math.floor(r() * nx) * cell, y0 = R.y + Math.floor(r() * ny) * cell;
      const kind = Math.floor(r() * MOTIFS), n = inkOf(k), kind2 = Math.floor(r() * MOTIFS);
      ink(g, n, () => {
        for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) {
          const ta = D[k] - 0.03 + (a + b) * 0.022; if (c.t < ta) continue;
          const alt = (a + b) % 2;
          motif(g, alt ? kind2 : kind, x0 + a * cell, y0 + b * cell, cell, n, (a + b * 3 + k) % 4, !alt);
        }
      });
    }
  }
  function tornDecor(g, c, k, n, tone) {
    const r = M.rng(k * 41 + 9), y = MG + r() * (H - 2 * MG), ang = (r() * 2 - 1) * 0.22, h = 60 + r() * 90;
    const D = M.A.downbeats, t0 = D[k] ?? 0, p = M.e(c.t, t0 - 0.05, t0 + 0.25, M.ease.outExpo), dir = r() < 0.5 ? -1 : 1;
    g.save(); g.translate(W / 2 + dir * (1 - p) * 2400, y); g.rotate(ang);
    ink(g, n, () => { g.fillStyle = tone ? htPat(g, n, tone, 11) : INK[n]; poly(g, tornRect(-1500, -h / 2, 3000, h, k * 7 + 1, 7, 18)); g.fill(); });
    g.restore();
  }
  function badge(g, c, x, y, R, data, cols, ta, te) {
    const t = c.t; if (t < ta) return;
    const pin = M.ease.outBack(M.map(t, ta, ta + 0.32)), pout = M.ease.inExpo(M.map(t, te - 0.12, te));
    const s = pin * (1 - pout); if (s <= 0.01) return;
    const spin = (t - ta) * 0.45 + c.beat * 0.04, tilt = -0.1;
    g.save(); g.translate(x, y); g.scale(s, s);
    knock(g, () => { star(g, 0, 0, R * 1.04, 18, 0.84, spin); g.fill(); });
    ink(g, cols.fill, () => { star(g, 0, 0, R, 18, 0.84, spin); g.fill(); }, 0.8);
    ink(g, cols.rim, () => { star(g, 0, 0, R * 0.74, 18, 0.9, -spin * 0.7); g.lineWidth = 5; g.stroke(); }, 0.8);
    g.rotate(tilt);
    const bw = R * 1.22;
    const bs = Math.min(R * 0.5, 100 * bw / m100(g, data.big, F.anton, false));
    const lab = data.top || data.bot, ls = lab ? Math.max(28, Math.min(R * 0.17, 100 * bw * 0.95 / m100(g, lab.toUpperCase(), F.bebas, false))) : 0;
    g.font = M.font(bs, F.anton, 400); const bm = g.measureText(data.big);
    const cap0 = capH(g, F.anton) * bs, ch = Math.max(cap0, bm.actualBoundingBoxAscent || 0), lch = capH(g, F.bebas) * ls, gap = 16 + Math.max(0, (bm.actualBoundingBoxDescent || 0) - 0.02 * bs);
    const tot = ch + (lab ? lch + gap : 0);
    let yy = -tot / 2;
    print(g, cols.text, (col) => {
      let y2 = yy;
      if (data.top) { M.text(g, data.top.toUpperCase(), 0, y2 + lch, { size: ls, family: F.bebas, tracking: 0.06, color: col, align: 'center' }); y2 += lch + gap; }
      M.text(g, data.big, 0, y2 + ch, { size: bs, family: F.anton, tracking: TRK.Anton, color: col, align: 'center' }); y2 += ch + gap;
      if (data.bot) M.text(g, data.bot.toUpperCase(), 0, y2 + lch, { size: ls, family: F.bebas, tracking: 0.06, color: col, align: 'center' });
    }, 0.5);
    g.restore();
  }
  function dial(g, c, x, y, R, line, te) {
    const t = c.t, w = line.words, find = (re) => (w.find((o) => re.test(o.w)) || {}).s;
    const k1 = find(/dial/i) ?? line.t0 + 0.8, k2 = find(/past/i) ?? k1 + 0.5, k3 = find(/^ten/i) ?? k2 + 0.4;
    const a0 = -Math.PI * 0.75, aMax = Math.PI * 0.75;
    const ang = M.track(t, [[line.t0 - 0.1, a0], [k1 - 0.05, -0.6], [k2 - 0.05, 0.9], [k3 - 0.05, aMax + 0.55]], 0.45, 2.6);
    const s = M.ease.outBack(M.map(t, line.t0 - 0.15, line.t0 + 0.2)) * (1 - M.ease.inExpo(M.map(t, te - 0.12, te)));
    if (s <= 0.01) return;
    g.save(); g.translate(x, y); g.scale(s, s);
    knock(g, () => { g.beginPath(); g.arc(0, 0, R * 1.02, 0, TAU); g.fill(); });
    ink(g, 'yellow', () => { g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); });
    ink(g, 'pink', () => { g.fillStyle = htPat(g, 'pink', 0.35, 9); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * 0.9, a0 - Math.PI / 2, ang - Math.PI / 2); g.closePath(); g.fill(); });
    ink(g, 'blue', () => {
      for (let i = 0; i <= 10; i++) { const a = a0 + (aMax - a0) * i / 10 - Math.PI / 2; g.save(); g.rotate(a); g.fillRect(R * 0.72, -6, R * (i % 5 ? 0.16 : 0.24), 12); g.restore(); }
      g.lineWidth = 8; g.beginPath(); g.arc(0, 0, R * 0.62, a0 - Math.PI / 2, aMax - Math.PI / 2); g.stroke();
    });
    print(g, ['blue', 'pink'], () => { g.save(); g.rotate(ang); g.beginPath(); g.moveTo(-14, 0); g.lineTo(0, -R * 0.86); g.lineTo(14, 0); g.closePath(); g.fill(); g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill(); g.restore(); }, 0.6);
    g.restore();
  }

  // exits whip off the sheet; the sub-frame creep before the whip is dropped so text holds still, then goes
  const whip = (u) => Math.max(0, M.ease.inExpo(u) - 0.035) / 0.965;
  // ---------------- hero rows: strips + words ----------------
  function drawStrips(g, rows, duo, t, tIn, tOut, rot, seed) {
    rows.forEach((r, i) => {
      const b = stripBox(r), first = Math.min(...r.toks.map((k) => k.s)) - 0.12;
      const t0 = Math.max(tIn, first); if (t < t0) return;
      const ks = r.toks.slice().sort((a, b) => a.s - b.s);
      const keys = [[t0, 0]]; let reach = 0;
      for (const k of ks) { const right = (k.x + k.w) / r.width; if (right > reach) { reach = right; keys.push([Math.max(t0, k.s - 0.26), reach]); } }
      let prog = M.clamp(M.track(t, keys, 0.95, 8), 0, 1);
      // never behind a word that has started its slam: the plate already spans it, padding included
      for (const k of ks) if (t >= k.s - 0.05) prog = Math.max(prog, (k.x + k.w) / r.width);
      const p = M.clamp((prog * r.width + 0.24 * r.S) / b.w, 0, 1);
      r._pl = b.x; r._pr = b.x + b.w * p;
      const ex = whip(M.map(t, tOut - 0.12 + i * 0.015, tOut)) * (i % 2 ? -1 : 1) * 2300;
      r._ex = ex; r._vis = true;
      g.save(); rowXf(g, r, rot, ex, i, seed);
      const w = b.w * p, x = b.x;
      const P = tornRect(x, b.y, w, b.h, seed * 13 + i, 5, 18);
      knock(g, () => { poly(g, P); g.fill(); });
      if (duo.block.length) print(g, duo.block, () => { poly(g, P); g.fill(); }, 0.5);
      g.restore();
    });
  }
  function rowXf(g, r, rot, ex, i, seed) {
    if (r._brk) { /* break bands handled by caller */ }
    const a = rot ? (M.hash(seed * 3 + i) * 2 - 1) * rot : 0;
    const cx = r.x + r.width / 2, cy = r.y - r.cap / 2;
    g.translate(cx + ex, cy); g.rotate(a); g.translate(-cx, -cy);
  }
  // draw one word (baseline-left x,y) through the duo's plates
  function drawWord(g, k, r, duo, t, o = {}) {
    const s0 = k.s - 0.05; if (t < s0) return false;
    const fam = k.small ? F.fr : r.fam, size = k.size, x = r.x + k.x, y = r.y;
    const p = M.map(t, s0, s0 + 5 / 30), kick = 1 - p;
    // the slam (1.25 -> 1) grows from the word's middle; next to a word already printed, or near the sheet's edge, it grows away from it
    let amp = 0.25, ax = k.w / 2;
    if (p < 1 && !o.build) {
      const gap = 0.9 * GAP * r.S;
      let lr = o.leftVis ? gap : Math.max(0, x - MG - 8), rr = o.rightVis ? gap : Math.max(0, W - MG - 8 - x - k.w);   // 8 px: the plates' kick
      if (r._pr != null) { lr = Math.min(lr, Math.max(0, x - r._pl - 6)); rr = Math.min(rr, Math.max(0, r._pr - 6 - x - k.w)); }   // a plated word slams inside its plate
      amp = Math.min(0.25, (lr + rr) / k.w);
      if (amp * k.w / 2 > Math.min(lr, rr)) ax = lr + rr > 0 ? k.w * lr / (lr + rr) : k.w / 2;
    }
    const sc = o.build ? 1 : 1 + amp - amp * M.ease.outCubic(p);
    const ch = k.small ? size * 0.7 : r.cap;
    const draw = (col) => M.text(g, k.d, x, y, { size, family: fam, weight: k.small ? 600 : 400, style: k.small ? 'italic' : 'normal', tracking: k.small ? 0 : (TRK[fam] || 0), color: col });
    g.save();
    const cx = x + ax, cy = y - ch / 2;
    g.translate(cx, cy); g.scale(sc, sc); g.translate(-cx, -cy);
    if (o.build) { // bricks: four bands stack bottom-up over four frames
      const top = y - ch - size * 0.06, bh = (ch + size * 0.12) / 4, dt = 1 / 30;
      for (let b = 0; b < 4; b++) {
        const tb = s0 + b * dt; if (t < tb) continue;
        const dy = -(1 - M.e(t, tb, tb + dt * 2, M.ease.outCubic)) * 34;
        g.save(); g.beginPath(); g.rect(x - 30, top + (3 - b) * bh, k.w + 60, bh + 1); g.clip(); g.translate(0, dy);
        print(g, duo.text, draw, 0.6); g.restore();
      }
    } else print(g, duo.text, draw, 0.6 * (1 + kick * 2.5));
    if (o.crack) { // a torn crack knocked through the word
      const r2 = M.rng(k.i * 7 + 3), P = []; const n = 7;
      for (let i = 0; i <= n; i++) P.push([x + k.w / 2 + (i % 2 ? 1 : -1) * size * 0.06 + (r2() - 0.5) * size * 0.05 - size * 0.05 + i * size * 0.016, y - ch - size * 0.1 + i * (ch + size * 0.2) / n]);
      knock(g, () => { g.lineWidth = Math.max(6, size * 0.04); g.lineJoin = 'miter'; g.beginPath(); P.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); });
    }
    g.restore();
    return true;
  }
  function drawRowsText(g, rows, duo, t, rot, seed, fx = {}) {
    rows.forEach((r, i) => {
      if (!r._vis) return;
      g.save(); rowXf(g, r, rot, r._ex || 0, i, seed);
      r.toks.forEach((k, j) => drawWord(g, k, r, duo, t, { build: fx.build && fx.build(k), crack: fx.crack && fx.crack(k) && t > k.s + 0.12,
        leftVis: j > 0 && t >= r.toks[j - 1].s - 0.05, rightVis: j < r.toks.length - 1 && t >= r.toks[j + 1].s - 0.05 }));
      // one marker underline under the hero word (chorus / outro only)
      if (fx.mark && fx.mark.row === i) {
        const k = r.toks[fx.mark.k], t0 = k.s + 0.2, p = M.e(t, t0, t0 + 0.28, M.ease.outCubic);
        if (p > 0) ink(g, duo.line, () => {
          g.lineWidth = Math.max(10, r.S * 0.035); g.lineCap = 'round'; g.beginPath();
          const x0 = r.x + k.x - 6, x1 = x0 + (k.w + 12) * p, yb = r.y + r.S * 0.045 + (r.desc ? 0.1 * r.itS : 0);
          for (let x = x0; x <= x1; x += 12) g.lineTo(x, yb + Math.sin(x * 0.03 + k.i) * 4);
          g.stroke();
        }, 0.6);
      }
      g.restore();
    });
  }
  // sliced 'break' for whole rows: content drawn inside 4 horizontal bands that jump apart
  function withBreak(g, rows, amt, seed, fn) {
    if (amt <= 0.001) { fn(); return; }
    const top = Math.min(...rows.map((r) => stripBox(r).y)) - 20, bot = Math.max(...rows.map((r) => { const b = stripBox(r); return b.y + b.h; })) + 20;
    const n = 5, bh = (bot - top) / n;
    for (let b = 0; b < n; b++) {
      const r = M.rng(seed * 17 + b), dx = (r() * 2 - 1) * 120 * amt, dy = (r() * 2 - 1) * 18 * amt, a = (r() * 2 - 1) * 0.05 * amt;
      g.save(); g.beginPath(); g.rect(0, top + b * bh, W, bh + 0.5); g.clip();
      g.translate(W / 2 + dx, top + b * bh + bh / 2 + dy); g.rotate(a); g.translate(-W / 2, -(top + b * bh + bh / 2));
      fn(); g.restore();
    }
  }

  // ---------------- lyric line windows ----------------
  const WIN = new Map();
  function windows(cue) {
    if (WIN.has(cue)) return WIN.get(cue);
    const ws = cue.lines.map((l) => ({ vs: Math.max(cue.t0, (l.words[0] ? l.words[0].s : l.t0) - 0.14), l }));
    ws.forEach((w, i) => { const nx = ws[i + 1]; w.ve = Math.min(nx ? nx.vs - 0.02 : cue.t1 + 0.001, w.l.t1 + 1.25); if (!nx) w.ve = Math.max(w.ve, Math.min(cue.t1, w.l.t1 + 1.25)); });
    WIN.set(cue, ws); return ws;
  }

  // ---------------- the style ----------------
  let MODE = 'verse', PERM = PERMS[0];
  window.STYLE = {
    name: 'riot',
    fonts: ['400 100px "Anton"', '400 100px "Dela Gothic One"', '400 100px "Bebas Neue"', 'italic 600 100px "Fraunces"', 'normal 600 100px "Fraunces"', '400 100px "Permanent Marker"'],
    bg(g, c) {
      const { t } = c, m = modeOf(c.cue), lvl = LEVEL[m] ?? 1, cue = c.cue;
      MODE = m;
      const intro = t < 4.4 ? 1 + 2.2 * (1 - M.e(t, 0.0, 3.0, M.ease.inOutCubic)) : 1;
      setPlates(c, lvl, intro);
      g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
      g.drawImage(GRAIN, 0, 0);
      const set = INKSET[m] || INKS, D = M.A.downbeats, di = Math.max(0, db(t));
      const swap = m === 'chorus' || m === 'outro' || m === 'facts' || m === 'call';
      PERM = swap ? PERMS[di % 6] : m === 'verse' ? ['pink', 'blue', 'pink'] : m === 'bridge' ? ['yellow', 'blue', 'yellow'] : PERMS[(FACTS.indexOf(cue) + 6) % 6];
      const [A, B, C] = PERM, since = cue ? cue.t0 : 0, cap = capAt(t);
      const ci = cue && cue.type === 'lyric' ? M.lineAt(cue, t) : 0;
      const side = ci % 2; // verse/bridge text side alternates; decor goes on the free side
      const bop = 1 + 0.035 * c.down;
      const bkey = (cue ? Math.round(cue.t0 * 10) : 0) + ci * 7;
      const band = (j, o) => { const r = M.rng(bkey * 5 + j * 97 + 3), ys = [0.2, 0.36, 0.5, 0.64, 0.8];
        const y = H * ys[Math.floor(r() * 5)], ang = (r() < 0.5 ? -1 : 1) * (3 + r() * 7);
        if (cap && y > H * 0.6 && Math.abs(ang) < 6) return;
        marquee(g, c, { y, ang, seed: bkey + j, h: 96, speed: (r() < 0.5 ? -1 : 1) * (120 + r() * 160), ...o }); };
      if (m === 'verse') {
        const fx = side ? W * 0.27 : W * 0.73;
        rampField(g, 'blue', -100, H - 420, W + 200, 420, false);
        sunField(g, 'sun', 'pink', fx, H * 0.47, 0.5 * bop, t * 0.05);
        band(0, { h: 92, speed: 70, col: bandFor('pink', set) });
        tiles(g, c, 1, () => 'blue', since, { x: side ? MG : W * 0.56, y: H * 0.56, w: W * 0.36, h: H * 0.3 });
      } else if (m === 'bridge') {
        const u = c.u ?? 0, fx = side ? W * 0.27 : W * 0.73;
        rampField(g, 'yellow', -100, 0, W + 200, 520, true);
        sunField(g, 'rings', 'blue', fx, H * 0.5, 0.55 * bop, -t * 0.04);
        band(0, { col: bandFor('yellow', set), speed: -60 - 160 * u });
        if (u > 0.35) band(1, { h: 80, col: bandFor('blue', set), speed: 120 + 200 * u });
        tiles(g, c, 1 + Math.floor(u * 3), (k) => (k % 2 ? 'yellow' : 'blue'), since);
      } else if (m === 'intro') {
        sunField(g, 'sun', 'yellow', W * 0.78, H * 0.42, 0.95 * bop, t * 0.06);
        rampField(g, 'pink', -100, H - 380, W + 200, 380, false);
        marquee(g, c, { y: H * 0.5, h: 120, ang: -7, speed: 90, col: bandFor('blue'), seed: 2 });
        tiles(g, c, 2, (k) => INKS[k % 3], 3.2);
      } else if (m === 'fact') {
        sunField(g, 'sun', C, W * 0.8, H * 0.35, 0.9 * bop, t * 0.07);
        tornDecor(g, c, Math.max(0, db(cue.t0 + 0.05)), B, 0.45);
        band(0, { col: bandFor(A) });
        tiles(g, c, 2, (k) => PERM[k % 3], since);
      } else if (m === 'facts') {
        sunField(g, 'rings', C, W / 2, H / 2, 1.1 * bop, t * 0.1);
        marquee(g, c, { y: H * 0.5, h: 110, ang: -5, speed: 260, col: bandFor(A), seed: 6 });
        tiles(g, c, 3, (k) => PERMS[k % 6][1], since);
      } else if (m === 'call') {
        sunField(g, 'rings', 'pink', W / 2, H / 2, 1.3 + 0.08 * c.beat, t * 0.2);
        marquee(g, c, { y: 150, h: 100, ang: -4, speed: 300, col: bandFor(A), seed: 1 });
        marquee(g, c, { y: H - 150, h: 100, ang: 3, speed: -300, col: bandFor(B), seed: 2 });
      } else if (m === 'cta') {
        const calm = cue ? M.e(t, cue.t1 - 2.2, cue.t1 - 1.4) : 0;   // the band settles in the card's last seconds
        sunField(g, 'sun', 'yellow', W * 0.84, H * 0.3, 0.85 + 0.03 * c.down * (1 - calm), t * 0.05);
        rampField(g, 'pink', -100, H - 300, W + 200, 300, false);
        marquee(g, c, { y: H - 132, h: 84, ang: 0, speed: 90 * (1 - calm), col: bandFor('blue'), seed: 7 });
      } else { // pre, chorus, outro — densify
        const dense = m === 'pre' ? 1 : 2;
        sunField(g, m === 'outro' ? 'rings' : 'sun', C, W * (0.5 + 0.3 * Math.sin(di * 1.7)), H * 0.5, (dense > 1 ? 1.25 : 0.9) * bop, t * 0.08);
        if (dense > 1) { tornDecor(g, c, Math.max(0, di - (di % 2)), B, 0); tornDecor(g, c, Math.max(0, di - (di % 2) - 1), A, 0.5); }
        tiles(g, c, dense > 1 ? 4 : 2, (k) => PERMS[k % 6][dense > 1 ? 1 : 2], since);
        band(0, { h: 104, col: bandFor(A) });
        if (dense > 1) band(1, { h: 130, col: bandFor(B), fam: F.dela });
        band(2, { col: bandFor(dense > 1 ? C : B), fam: F.bebas });
      }
      // before the first cue the sheet is never bare: the video's name, printed as a finished title card
      if (!cue && t < FIRST_T0 && COVER.text) this.cues.title(g, COVER, { ...c, lt: t - COVER.t0, dur: COVER.t1 - COVER.t0, u: (t - COVER.t0) / (COVER.t1 - COVER.t0) });
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c;
        const first = cue.t0 <= 0.01, beats = M.A.beats.filter((b) => b >= cue.t0 + 0.05);
        const words = String(cue.text || '').split(/\s+/).filter(Boolean);
        const toks = tokens(words.map((w) => ({ w, s: 0 })), (i) => (first ? -1 : (beats[i] ?? cue.t0 + i * 0.4) - 0.0));
        const SUBO = { size: 50, family: F.fr, weight: 600, style: 'italic' };
        const subL = cue.sub ? M.wrap(g, cue.sub, W - 2 * MG - 40, SUBO) : [];
        // a wrapped sub keeps its last line's descenders inside the safe area
        const lift = subL.length > 1 ? (g.font = M.font(50, F.fr, 600, 'italic'), Math.max(0, (g.measureText(subL[subL.length - 1]).actualBoundingBoxDescent || 0) + 2)) : 0;
        const kSize = cue.kicker ? Math.max(30, Math.min(46, 46 * (W - 2 * MG - 40) / M.measure(g, cue.kicker.toUpperCase(), { size: 46, family: F.bebas, tracking: 0.14 }))) : 46;
        const box = { x: MG, y: MG + 92, w: W - 2 * MG, h: H - 2 * MG - 92 - 110 - Math.max(0, subL.length - 1) * 62 };
        const L = layout(g, 'title' + cue.t0 + '|' + cue.text, toks, { maxW: box.w, maxH: box.h, minS: 150, maxS: 520, maxRows: 3 });
        const rows = toks.length ? place(L, box, 'left') : [];
        const duo = DUO[first ? 'paper' : 'purple'], tOut = cue.t1;
        drawStrips(g, rows, duo, t, cue.t0 - 1, tOut, 0, 21);
        drawRowsText(g, rows, duo, t, 0, 21);
        const a = first ? 1 : M.e(lt, 0.1, 0.3), ex = whip(M.map(lt, dur - 0.12, dur));
        g.save(); g.translate(-ex * 1400, 0);
        if (cue.kicker && a > 0) {
          const ko = { size: kSize, family: F.bebas, tracking: 0.14 }, kw = M.measure(g, cue.kicker.toUpperCase(), ko), kh = 52 * kSize / 46;
          ink(g, 'yellow', () => { g.fillRect(MG - 14, MG + 6 + (52 - kh), (kw + 28) * a, kh); }, 0.8);
          print(g, ['blue', 'pink'], (col) => M.text(g, cue.kicker.toUpperCase(), MG, MG + 48, { ...ko, color: col }), 0.5);
        }
        if (subL.length) {
          const sa = first ? 1 : M.e(lt, 0.9, 1.2);
          if (sa > 0) subL.forEach((s, i) => {
            const y = H - MG - lift - (subL.length - 1 - i) * 62, sw = M.measure(g, s, SUBO);
            knock(g, () => { poly(g, tornRect(MG - 18, y - 58, (sw + 36) * sa, 76, 99 + i, 4, 16)); g.fill(); });
            g.save(); g.beginPath(); g.rect(0, y - 70, MG + sw * sa + 20, 100); g.clip();
            print(g, ['blue', 'pink'], (col) => M.text(g, s, MG, y, { ...SUBO, color: col }), 0.5);
            g.restore();
          });
        }
        g.restore();
      },

      lyric(g, cue, c) {
        const { t } = c, m = MODE === 'facts' ? 'chorus' : modeOf(cue);
        const ws = windows(cue), li = ws.findIndex((w) => t >= w.vs && t < w.ve);
        if (li < 0) return;
        const { l: line, vs, ve } = ws[li];
        const gi = LINES.indexOf(line);
        const capL = capOver(vs, ve), bottom = H - MG - (capL ? 200 : 0);
        const isDial = /dial/i.test(line.text) && /\bten\b/i.test(line.text);
        const bw0 = line.words.find((w) => /^break/i.test(w.w));
        const isBuild = !!bw0 && /\bbreak/i.test(line.text) && /\bbuild/i.test(line.text);
        // layout variant
        let variant = 'full';
        if (m === 'verse' || m === 'bridge') variant = li % 2 ? 'right' : 'left';
        else if (m === 'pre') variant = li % 2 ? 'right' : 'left';
        else if (m === 'chorus') variant = isDial ? 'right' : isBuild ? 'full' : (li % 3 === 0 ? 'full' : li % 3 === 1 ? 'left' : 'right');
        else if (m === 'outro') variant = li % 2 ? 'left' : 'full';
        const narrow = { verse: 1120, bridge: 1180, pre: 1200, chorus: 1220, outro: 1220 }[m] || 1220;
        const boxW = variant === 'full' ? W - 2 * MG : narrow;
        const box = { x: variant === 'right' ? W - MG - boxW : MG, y: MG, w: boxW, h: bottom - MG };
        const maxS = { verse: 330, bridge: 340, pre: 360, call: 380 }[m] || 460;
        const famFn = m === 'call' ? () => F.mk : undefined;
        const toks = tokens(line.words);
        const L = layout(g, 'l' + line.t0 + '|' + boxW + '|' + box.h + m, toks, { maxW: box.w, maxH: box.h, minS: m === 'verse' ? 130 : 140, maxS, fam: famFn, maxRows: 4 });
        const rows = place(L, box, variant === 'right' ? 'right' : 'left');
        const pal = DUOS[m] || DUOS.chorus;
        let di = gi;
        if (m === 'chorus' || m === 'outro') di += Math.max(0, db(t) - db(vs));
        const duo = DUO[pal[((di % pal.length) + pal.length) % pal.length]];
        const rot = m === 'chorus' || m === 'outro' || m === 'call' ? 0.014 : 0;
        // break / build
        let amt = 0, fx = {};
        if (isBuild) {
          const bw = line.words.find((w) => /^break/i.test(w.w)), rb = line.words.find((w) => /^build/i.test(w.w) && w.s > bw.s);
          const bT = bw.s, rT = rb ? rb.s : bT + 0.6;
          amt = t < bT - 0.05 ? 0 : t < rT - 0.05 ? M.e(t, bT - 0.05, bT + 0.08, M.ease.outCubic) : Math.max(0, 1 - M.sp(t - rT + 0.05, 'snappy'));
          fx.build = (k) => /^build/i.test(k.raw); fx.crack = (k) => /^break/i.test(k.raw);
        }
        if ((m === 'chorus' || m === 'outro') && !isBuild) {
          let best = null; rows.forEach((r, ri) => r.toks.forEach((k, ki) => { if (k.hero && !k.small && k.raw.length > 3 && !best) best = { row: ri, k: ki }; }));
          fx.mark = best;
        }
        // free slot: sticker / dial / nothing
        if (variant !== 'full' && m !== 'verse' && m !== 'bridge') {
          const used = L.maxRowW, freeX0 = variant === 'right' ? MG : MG + used + 40, freeX1 = variant === 'right' ? W - MG - used - 40 : W - MG;
          const fw = freeX1 - freeX0, R = Math.min(250, fw / 2 - 6, (bottom - MG) / 2 - 6);
          const cx = (freeX0 + freeX1) / 2, cy = (MG + bottom) / 2;
          if (R >= 150) {
            if (isDial) dial(g, c, cx, cy, R, line, ve);
            else {
              const ta = Math.min(vs + 0.6, firstBeatAfter(vs + 0.1, M.A.downbeats));
              const fill = PERM[(gi + 1) % 3] === 'blue' ? 'yellow' : PERM[(gi + 1) % 3];
              badge(g, c, cx, cy, R, BADGES[gi % BADGES.length], { fill, rim: fill === 'yellow' ? 'pink' : 'yellow', text: ['blue'] }, ta, ve);
            }
          }
        }
        withBreak(g, rows, amt, gi, () => {
          drawStrips(g, rows, duo, t, vs, ve, rot, gi + 3);
          drawRowsText(g, rows, duo, t, rot, gi + 3, fx);
        });
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c, fi = FACTS.indexOf(cue);
        const beats = M.A.beats.filter((b) => b >= cue.t0 - 0.02);
        const toks = tokens(String(cue.big || '').split(/\s+/).filter(Boolean).map((w) => ({ w, s: 0 })), (i) => (i === 0 ? cue.t0 + 0.04 : (beats[i * 2] ?? cue.t0 + i * 0.4)));
        toks.forEach((k) => { k.small = false; k.d = k.d.toUpperCase(); });
        const capL = capOver(cue.t0, cue.t1), bottom = H - MG - (capL ? 200 : 0);
        const lbl = cue.label ? M.wrap(g, cue.label, 1700, { size: 62, family: F.fr, weight: 600, style: 'italic' }) : [];
        const lblH = lbl.length * 74 + (cue.note ? 64 : 0);
        const box = { x: MG, y: MG + 96, w: W - 2 * MG, h: bottom - MG - 96 - lblH - 70 };
        const L = layout(g, 'f' + cue.t0, toks, { maxW: box.w, maxH: Math.min(box.h, 560), minS: 150, maxS: 520, maxRows: 2, fam: (rt, ri) => (ri % 2 ? F.dela : F.anton) });
        const rows = toks.length ? place(L, { ...box, h: Math.min(box.h, 560) }, 'left', 'top') : [];
        const pal = DUOS.fact;
        let duo = DUO[pal[fi % pal.length]];
        if (dur > 5) duo = DUO[pal[(fi + Math.max(0, db(t) - db(cue.t0 + 0.05))) % pal.length]];
        drawStrips(g, rows, duo, t, cue.t0, cue.t1, 0, 40 + fi);
        drawRowsText(g, rows, duo, t, 0, 40 + fi);
        const ex = whip(M.map(lt, dur - 0.12, dur)) * -1600;
        g.save(); g.translate(ex, 0);
        if (cue.kicker) {
          const ka = M.e(lt, 0.0, 0.25, M.ease.outBack);
          const kz = Math.max(36, Math.min(58, 58 * (W - 2 * MG - 40) / M.measure(g, cue.kicker, { size: 58, family: F.mk })));
          g.save(); g.translate(MG + 4, MG + 58); g.rotate(-0.03); g.scale(ka, ka);
          print(g, ['blue', 'pink'], (col) => M.text(g, cue.kicker, 0, 0, { size: kz, family: F.mk, color: col }), 0.6);
          g.restore();
        }
        const last = rows[rows.length - 1], ly0 = last ? last.y + last.S * 0.1 + 96 : box.y + 60;
        const ta = beats[1] ?? cue.t0 + 0.4;
        lbl.forEach((s, i) => {
          const p = M.e(t, ta + i * 0.08, ta + i * 0.08 + 0.18, M.ease.outCubic); if (p <= 0) return;
          const sw = M.measure(g, s, { size: 62, family: F.fr, weight: 600, style: 'italic' });
          const y = ly0 + i * 74;
          g.font = M.font(62, F.fr, 600, 'italic'); const ol = Math.max(0, (g.measureText(s).actualBoundingBoxLeft || 0) - 4);
          knock(g, () => { poly(g, tornRect(MG - 16, y - 58, (sw + 32) * p, 78, 60 + i + fi * 5, 4, 16)); g.fill(); });
          g.save(); g.beginPath(); g.rect(0, y - 80, MG + sw * p + 20, 110); g.clip();
          print(g, ['blue', 'pink'], (col) => M.text(g, s, MG + ol, y, { size: 62, family: F.fr, weight: 600, style: 'italic', color: col }), 0.5);
          g.restore();
        });
        if (cue.note) {
          const p = M.e(t, ta + 0.4, ta + 0.6); if (p > 0) {
            const y = ly0 + lbl.length * 74 + 30, s = cue.note.toUpperCase();
            const nz = Math.max(28, Math.min(42, 42 * (W - 2 * MG - 30) / M.measure(g, s, { size: 42, family: F.bebas, tracking: 0.12 })));
            const sw = M.measure(g, s, { size: nz, family: F.bebas, tracking: 0.12 });
            ink(g, 'yellow', () => g.fillRect(MG - 12, y - 40 * nz / 42, (sw + 24) * p, 52 * nz / 42), 0.8);
            print(g, ['blue'], (col) => M.text(g, s, MG, y, { size: nz, family: F.bebas, tracking: 0.12, color: col }), 0.5);
          }
        }
        g.restore();
      },

      facts(g, cue, c) {
        const { t } = c, n = cue.items.length;
        const kz = 72, kw0 = cue.kicker ? M.measure(g, cue.kicker, { size: kz, family: F.mk }) : 0;
        let R = 232, xs, ys;
        const zig = (R) => {
          xs = cue.items.map((_, k) => MG + R + 10 + k * (W - 2 * MG - 2 * R - 20) / Math.max(1, n - 1));
          ys = cue.items.map((_, k) => (k % 2 ? H - MG - R - 6 : MG + R + 6));
        };
        zig(R);
        if (n > 4) { // many rapid facts: two staggered rows, the lower one starting after the kicker; stickers shrink until none touch
          const spread = (cnt, x0, x1) => Array.from({ length: cnt }, (_, i) => (cnt < 2 ? (x0 + x1) / 2 : x0 + i * (x1 - x0) / (cnt - 1)));
          for (R = 232; R >= 120; R -= 4) {
            const top = Math.ceil(n / 2), bot = n - top, kx = cue.kicker ? MG + kw0 + 50 : MG;
            const xt = spread(top, MG + R + 10, W - MG - R - 10), xb = spread(bot, Math.max(MG + R + 10, kx + R), W - MG - R - 10);
            xs = cue.items.map((_, k) => (k % 2 ? xb[k >> 1] : xt[k >> 1])); ys = cue.items.map((_, k) => (k % 2 ? H - MG - R - 6 : MG + R + 6));
            let ok = true;
            for (let i = 0; i < n && ok; i++) for (let j = i + 1; j < n; j++) if (Math.hypot(xs[i] - xs[j], ys[i] - ys[j]) < 2.14 * R) { ok = false; break; }
            if (ok) break;
          }
        }
        cue.items.forEach((it, k) => {
          const fill = PERMS[k % 6][0] === 'blue' ? 'yellow' : PERMS[k % 6][0];
          badge(g, c, xs[k], ys[k], R, { top: '', big: it.big, bot: it.label }, { fill, rim: fill === 'yellow' ? 'pink' : 'yellow', text: ['blue'] }, it.t - 0.05, cue.t1);
        });
        if (cue.kicker) {
          const p = M.e(t, cue.t0, cue.t0 + 0.25, M.ease.outBack);
          g.save(); g.translate(n > 4 ? MG + 20 : xs[0] - R + 10, H - MG - 40); g.rotate(-0.05); g.scale(p, p);
          const kw = M.measure(g, cue.kicker, { size: 72, family: F.mk });
          knock(g, () => { poly(g, tornRect(-20, -78, kw + 40, 104, 333, 5, 16)); g.fill(); });
          print(g, ['blue', 'pink'], (col) => M.text(g, cue.kicker, 0, 0, { size: 72, family: F.mk, color: col }), 0.6);
          g.restore();
        }
      },

      caption(g, cue, c) {
        const { lt, dur } = c, s = cue.text, size = 50;
        const tw = M.measure(g, s, { size, family: F.bebas, tracking: 0.05 }), w = tw + 64, h = 86, x = MG, y = H - MG - h;
        const pin = M.e(lt, 0, 0.28, M.ease.outExpo), pout = M.ease.inExpo(M.map(lt, dur - 0.17, dur));
        const ww = w * pin, x0 = x + w * pout;
        const P = tornRect(x0, y, Math.max(1, ww - w * pout), h, 777, 4, 16);
        knock(g, () => { poly(g, P); g.fill(); });
        print(g, ['blue', 'pink'], () => { poly(g, P); g.fill(); }, 0.5);
        g.save(); g.beginPath(); g.rect(x0, y - 10, Math.max(0, ww - w * pout), h + 20); g.clip();
        print(g, ['knock', 'yellow'], (col) => M.text(g, s, x + 32, y + h / 2 + capH(g, F.bebas) * size / 2, { size, family: F.bebas, tracking: 0.05, color: col }), 0.5);
        g.restore();
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        // an end card without its own text carries the video's last fact (else its title / name)
        const lastFact = FACTS[FACTS.length - 1];
        const text = String(cue.text || '').trim() || String(TL.title || (lastFact && lastFact.big) || BRAND);
        const parts = text.split('|').map((p) => p.trim().split(/\s+/).filter(Boolean)).filter((p) => p.length);
        const beats = M.A.beats.filter((b) => b >= cue.t0 - 0.02);
        let n = 0; const forced = parts.map((ws) => tokens(ws.map((w) => ({ w, s: 0 })), () => (beats[n++ * 2] ?? cue.t0) - 0.0));
        const all = [].concat(...forced);
        const box = { x: MG, y: MG + 80, w: W - 2 * MG, h: 520 };
        const L = layout(g, 'cta' + cue.t0, all, { maxW: box.w, maxH: box.h, minS: 120, maxS: 300, forced });
        const rows = all.length ? place(L, box, 'left', 'top') : [];
        const duo = DUO.purple;
        drawStrips(g, rows, duo, t, cue.t0, 1e9, 0, 88);
        drawRowsText(g, rows, duo, t, 0, 88);
        const a = M.e(lt, 0.1, 0.35);
        if (cue.kicker && a > 0) {
          const s = cue.kicker.toUpperCase(), ks = Math.max(28, Math.min(40, 40 * (W - 2 * MG - 30) / M.measure(g, s, { size: 40, family: F.bebas, tracking: 0.14 })));
          const kw = M.measure(g, s, { size: ks, family: F.bebas, tracking: 0.14 }), kh = 48 * ks / 40;
          ink(g, 'yellow', () => g.fillRect(MG - 12, MG + 4 + 48 - kh, (kw + 24) * a, kh), 0.8);
          print(g, ['blue', 'pink'], (col) => M.text(g, s, MG, MG + 42, { size: ks, family: F.bebas, tracking: 0.14, color: col }), 0.5);
        }
        const last = rows[rows.length - 1], yd = (last ? last.y : box.y) + 70, ds = cue.date ? Math.max(60, Math.min(104, 104 * (W - 2 * MG - 60) / M.measure(g, cue.date, { size: 104, family: F.dela, tracking: -0.02 }))) : 104, dh = capH(g, F.dela) * ds;
        if (cue.date || cue.sub) {
          const td = beats[n * 2 + 1] ?? cue.t0 + 2;
          const p = M.e(t, td - 0.05, td + 0.12, M.ease.outCubic), sc = 1.25 - 0.25 * p;
          if (cue.date && t >= td - 0.05) {
            const dw = M.measure(g, cue.date, { size: ds, family: F.dela, tracking: -0.02 });
            g.save(); const cx = MG + dw / 2, cy = yd + dh / 2 + 30; g.translate(cx, cy); g.scale(sc, sc); g.translate(-cx, -cy);
            const P = tornRect(MG - 30, yd, dw + 60, dh + 60, 919, 5, 18);
            knock(g, () => { poly(g, P); g.fill(); });
            print(g, ['pink'], () => { poly(g, P); g.fill(); }, 0.5);
            print(g, ['blue'], (col) => M.text(g, cue.date, MG, yd + 30 + dh, { size: ds, family: F.dela, tracking: -0.02, color: col }), 0.5);
            g.restore();
          }
          if (cue.sub) {
            const sa = M.e(t, td + 0.8, td + 1.2); if (sa > 0) {
              const lines = M.wrap(g, cue.sub, 1250, { size: 40, family: F.fr, weight: 600, style: 'italic' });
              const y0 = cue.date ? yd + dh + 60 + 76 : yd + 20;
              lines.forEach((s, i) => {
                const sw = M.measure(g, s, { size: 40, family: F.fr, weight: 600, style: 'italic' });
                knock(g, () => { poly(g, tornRect(MG - 14, y0 + i * 54 - 40, (sw + 28) * sa, 56, 950 + i, 3, 16)); g.fill(); });
                g.save(); g.beginPath(); g.rect(0, y0 + i * 54 - 60, MG + sw * sa + 14, 80); g.clip();
                print(g, ['blue', 'pink'], (col) => M.text(g, s, MG, y0 + i * 54, { size: 40, family: F.fr, weight: 600, style: 'italic', color: col }), 0.5);
                g.restore();
              });
            }
          }
        }
      },
    },
    post(g, c) {
      g.drawImage(WEAR[Math.floor(c.frame / 2) % 3], 0, 0);
    },
  };
})();
