/* STYLE: constructivism — 1920s Soviet Constructivist poster (Rodchenko / Lissitzky grammar, no specific artwork).
 * Ported from the huashu-art-motion recipe 22_constructivism (github.com/alchaincyf/huashu-art-motion, MIT,
 * (c) 2026 alchaincyf): old paper E9DFC4, red C8231C, black 151311, cream F4ECD6; diagonal composition;
 * a red wedge that thrusts into a black disc; a red dashed ring that runs round it; a halftone
 * "photomontage" block (drawn, not a photo) with a lattice radio tower whose waves go out on the beat;
 * words stamped one by one (1.45x -> 1x in 0.12 s).
 * Type: Anton caps on solid bars set on the diagonal (the bar is the knockout, so text reads on any ground),
 * Oswald 600 caps for labels.
 * Motion: each lyric line drives in along its own diagonal, row bars staggered 70 ms; each sung word stamps on
 * its timestamp; on every downbeat a bar or wedge drives across the frame; the wedge thrusts on downbeats.
 * Red bar segment = hero word (the accent meaning).
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2, DEG = Math.PI / 180;
  const P = { paper: '#E9DFC4', red: '#C8231C', dred: '#8F1711', ink: '#151311', cream: '#F4ECD6', grey: '#8E877A' };
  const D = 'Anton', U = 'Oswald';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');

  // ---------- grounds; every text pair sits on a bar and passes 4.5:1 (unsung 'ghost' words >= 3:1) ----------
  const MODES = {
    paper: { bg: P.paper, bar: P.ink, fg: P.cream, ghost: 'rgba(244,236,214,0.5)', hBar: P.red, hFg: P.cream, disc: P.ink, wedge: P.red, line: P.ink, bars: [P.red, P.ink] },
    pre: { bg: P.paper, bar: P.ink, fg: P.cream, ghost: 'rgba(244,236,214,0.5)', hBar: P.red, hFg: P.cream, disc: P.ink, wedge: P.red, line: P.ink, bars: [P.red, P.ink], field: P.red },
    red: { bg: P.red, bar: P.ink, fg: P.cream, ghost: 'rgba(244,236,214,0.5)', hBar: P.cream, hFg: P.red, disc: P.ink, wedge: P.cream, line: P.ink, bars: [P.ink, P.cream] },
    ink: { bg: P.ink, bar: P.red, fg: P.cream, ghost: P.ink, hBar: P.cream, hFg: P.ink, disc: P.red, wedge: P.cream, line: P.cream, bars: [P.red, P.cream] },
    split: { bg: P.ink, bar: P.cream, fg: P.ink, ghost: 'rgba(21,19,17,0.55)', hBar: P.red, hFg: P.cream, disc: P.cream, wedge: P.red, line: P.cream, bars: [P.red, P.cream], field: P.red },
  };
  function modeOf(cue) {
    if (!cue) return MODES.paper;
    if (cue.type === 'facts') return MODES.red;
    if (cue.type === 'fact') return cue.t0 > TL.duration * 0.85 ? MODES.ink : MODES.paper;   // a fact in the closing stretch goes dark
    if (cue.type === 'title' || cue.type === 'cta') return MODES.paper;
    switch (cue.section) { case 'pre': return MODES.pre; case 'chorus': return MODES.red; case 'call': return MODES.ink; case 'bridge': return MODES.ink; case 'outro': return MODES.split; default: return MODES.paper; }
  }
  let K = MODES.paper;

  // ---------- cached textures ----------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d', { willReadFrequently: true }), w, h); return cv; }
  const SMALL_N = mk(200, 112, (x, w, h) => { const r = M.rng(5); const d = x.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r() - 0.5) * 130; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); });
  const MOTTLE = mk(W, H, (x) => { x.imageSmoothingEnabled = true; x.drawImage(SMALL_N, 0, 0, W, H); x.globalAlpha = 0.5; x.drawImage(SMALL_N, 40, 20, 100, 56, 0, 0, W, H); });
  const SPECK = mk(W, H, (x) => {
    const r = M.rng(9);
    for (let i = 0; i < 2400; i++) { x.fillStyle = `rgba(25,18,12,${0.06 + r() * 0.16})`; const s = 0.8 + r() * 1.8; x.fillRect(r() * W, r() * H, s, s); }
    x.strokeStyle = 'rgba(60,40,20,0.06)'; for (let i = 0; i < 14; i++) { x.lineWidth = 1 + r() * 2; const y = r() * H; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y + (r() - 0.5) * 60); x.stroke(); } // fold creases
  });
  const VOIDS = mk(W, H, (x) => {
    const r = M.rng(23);
    for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(240,230,205,${0.02 + r() * 0.04})`; x.beginPath(); x.ellipse(r() * W, r() * H, 3 + r() * 30, 2 + r() * 8, r() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 4200; i++) { x.fillStyle = `rgba(240,230,205,${0.1 + r() * 0.22})`; const s = 0.7 + r() * 1.4; x.fillRect(r() * W, r() * H, s, s); }
  });
  const LAYER = mk(W, H, () => {}), LG = LAYER.getContext('2d');
  function printLayer(g, fn) {
    LG.setTransform(1, 0, 0, 1, 0, 0); LG.globalCompositeOperation = 'source-over'; LG.globalAlpha = 1; LG.clearRect(0, 0, W, H);
    fn(LG);
    LG.setTransform(1, 0, 0, 1, 0, 0); LG.globalAlpha = 1; LG.globalCompositeOperation = 'source-atop'; LG.drawImage(VOIDS, 0, 0); LG.globalCompositeOperation = 'source-over';
    g.drawImage(LAYER, 0, 0);
  }

  // ---------- photomontage blocks: grey "photo" -> halftone at 45 deg, then crisp drawn lattice over it ----------
  function halftoneFrom(src, cell, gain, ang) {
    const w = src.width, h = src.height, d = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    return mk(w, h, (x) => {
      x.fillStyle = P.cream; x.fillRect(0, 0, w, h);
      x.fillStyle = P.ink; x.beginPath();
      const ca = Math.cos(ang), sa = Math.sin(ang), R = Math.hypot(w, h);
      for (let v = -R; v < R; v += cell) for (let u = -R; u < R; u += cell) {
        const px = w / 2 + u * ca - v * sa, py = h / 2 + u * sa + v * ca;
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const i = ((py | 0) * w + (px | 0)) * 4, L = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
        const rr = cell * gain * Math.sqrt(Math.max(0, 1 - L)) * 0.62; if (rr < 0.35) continue;
        x.moveTo(px + rr, py); x.arc(px, py, rr, 0, TAU);
      }
      x.fill();
    });
  }
  function tower(x, cx, base, top, rb, rt) {
    // hyperboloid sections: two families of straight generators per section
    const secs = 5; x.strokeStyle = P.ink; x.lineWidth = 1.6;
    for (let k = 0; k < secs; k++) {
      const y0 = base - (base - top) * k / secs, y1 = base - (base - top) * (k + 1) / secs;
      const r0 = M.lerp(rb, rt, k / secs) , r1 = M.lerp(rb, rt, (k + 1) / secs) * 0.92;
      for (let i = 0; i < 16; i++) for (const tw of [1.1, -1.1]) {
        const a = i / 16 * TAU, b = a + tw;
        if (Math.sin(a) < -0.2 && Math.sin(b) < -0.2) continue;
        x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, y0); x.lineTo(cx + Math.cos(b) * r1, y1); x.stroke();
      }
      x.lineWidth = 3; x.beginPath(); x.moveTo(cx - r1, y1); x.lineTo(cx + r1, y1); x.stroke(); x.lineWidth = 1.6;
    }
    x.lineWidth = 4; x.beginPath(); x.moveTo(cx, top); x.lineTo(cx, top - 40); x.stroke();
  }
  const MONT = [0, 1].map((v) => {
    const w = 600, h = 760;
    const src = mk(w, h, (x) => {
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, v ? '#d8d8d8' : '#6a6a6a'); gr.addColorStop(1, v ? '#5a5a5a' : '#ececec'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      const r = M.rng(30 + v);
      for (let i = 0; i < 6; i++) { const cg = x.createRadialGradient(r() * w, r() * h * 0.6, 10, r() * w, r() * h * 0.6, 160); cg.addColorStop(0, 'rgba(255,255,255,0.7)'); cg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = cg; x.fillRect(0, 0, w, h); }
      // factory silhouettes: blocks and chimneys (no real buildings)
      x.fillStyle = '#2a2a2a';
      let px = 0; while (px < w) { const bw = 40 + r() * 90, bh = 60 + r() * 140; x.fillRect(px, h - bh, bw, bh); if (r() < 0.4) x.fillRect(px + bw * 0.3, h - bh - 120 - r() * 80, 18, 200); px += bw + 6; }
    });
    const ht = halftoneFrom(src, 8, 0.95, Math.PI / 4);
    const x = ht.getContext('2d');
    if (v === 0) tower(x, w * 0.5, h - 60, 120, 120, 34);
    else { // a crane jib of girder lattice
      x.strokeStyle = P.ink; x.lineWidth = 3; const bx = w * 0.3, by = h - 40;
      x.beginPath(); x.moveTo(bx, by); x.lineTo(bx, 160); x.moveTo(bx + 40, by); x.lineTo(bx + 40, 160); x.stroke();
      x.lineWidth = 1.6; for (let y = by; y > 160; y -= 40) { x.beginPath(); x.moveTo(bx, y); x.lineTo(bx + 40, y - 40); x.moveTo(bx + 40, y); x.lineTo(bx, y - 40); x.stroke(); }
      x.lineWidth = 3; x.beginPath(); x.moveTo(bx - 120, 160); x.lineTo(w - 20, 120); x.moveTo(bx - 120, 190); x.lineTo(w - 20, 150); x.stroke();
      x.lineWidth = 1.6; for (let u = 0; u < 12; u++) { const xx = bx - 120 + u * 40; x.beginPath(); x.moveTo(xx, 160 - u * 3.3); x.lineTo(xx + 40, 190 - (u + 1) * 3.3); x.stroke(); }
      x.lineWidth = 2; x.beginPath(); x.moveTo(w - 60, 128); x.lineTo(w - 60, 420); x.stroke(); x.fillStyle = P.ink; x.fillRect(w - 80, 420, 40, 30);
    }
    // the cut-out white border
    return { cv: ht, w, h, tip: v === 0 ? [w * 0.5, 80] : [w - 60, 128] };
  });

  // ---------- geometry ----------
  function poly(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
  const lastDown = (t) => { const i = M.lastOf(M.A.downbeats, t); return i < 0 ? -9 : M.A.downbeats[i]; };

  // the black disc pierced by a red wedge, with a running dashed ring
  function discWedge(g, cx, cy, R, ang, t, t0, o = {}) {
    const p = M.sp(t - t0 - 0.05, 'heavy');
    if (p <= 0) return;
    g.fillStyle = o.disc || K.disc; g.beginPath(); g.arc(cx, cy, R * Math.min(1, p * 1.02), 0, TAU); g.fill();
    g.save(); g.strokeStyle = o.ring || P.red; g.lineWidth = 10; g.setLineDash([46, 22]); g.lineDashOffset = -(t - t0) * 120 - 60 * c_down(t);
    g.beginPath(); g.arc(cx, cy, R + 34, 0, TAU * M.e(t - t0, 0.2, 0.9, M.ease.outQuint)); g.stroke(); g.restore();
    // wedge: drives in along its axis at cue start, thrusts on every downbeat
    const thr = 70 * Math.exp(-(t - lastDown(t)) * 5) * M.clamp((t - t0) * 2);
    const drive = (1 - M.e(t - t0, 0.15, 0.7, M.ease.outExpo)) * 1400;
    const ax = Math.cos(ang), ay = Math.sin(ang);
    const tipD = R * 0.35 - thr - drive, tip = [cx - ax * tipD, cy - ay * tipD];
    const L = R * 2.4, half = R * 0.42;
    const bx = tip[0] - ax * L, by = tip[1] - ay * L;
    g.fillStyle = o.wedge || K.wedge;
    poly(g, [tip, [bx - ay * half, by + ax * half], [bx + ay * half, by - ax * half]]); g.fill();
  }
  let C_DOWN = 0; const c_down = () => C_DOWN;

  // bars and wedges that drive across the frame on downbeats (last two stay, older leave)
  function driveBars(g, t, t0, theta, heavy) {
    const D_ = M.A.downbeats, i = M.lastOf(D_, t); if (i < 0) return;
    const keep = heavy ? 3 : 2;
    for (let k = Math.max(0, i - keep); k <= i; k++) {
      if (D_[k] < t0 - 0.01) continue;
      const r = M.rng(k * 17 + 3), lt = t - D_[k];
      const age = i - k, out = age >= keep ? M.ease.inExpo(M.map(t - D_[k + keep] , 0, 0.22)) : 0;
      if (out >= 1) continue;
      const a = theta + (r() - 0.5) * 0.5 + (r() < 0.25 ? Math.PI / 2 : 0);
      const thick = (heavy ? 30 : 16) + r() * (heavy ? 90 : 50), off = (r() - 0.5) * H * 0.9;
      const col = K.bars[(k + (r() < 0.5 ? 1 : 0)) % K.bars.length];
      const p = M.e(lt, 0, 0.32, M.ease.outExpo);
      const len = 2600;
      g.save(); g.translate(W / 2, H / 2); g.rotate(a); g.translate(0, off);
      g.fillStyle = col;
      const sx = -len / 2 - (1 - p) * len * 1.1 + out * len * 1.2;
      if (r() < 0.35) { poly(g, [[sx, -thick * 1.6], [sx + len * 0.55, 0], [sx, thick * 1.6]]); g.fill(); }
      else g.fillRect(sx, -thick / 2, len, thick);
      g.restore();
    }
  }

  function montage(g, v, x, y, scale, rot, t, t0) {
    const m = MONT[v], p = M.e(t - t0, 0.1, 0.6, M.ease.outExpo);
    if (p <= 0) return;
    g.save(); g.translate(x + (1 - p) * 900, y); g.rotate(rot); g.scale(scale, scale);
    g.fillStyle = '#FBF7EA'; g.fillRect(-m.w / 2 - 14, -m.h / 2 - 14, m.w + 28, m.h + 28);
    g.drawImage(m.cv, -m.w / 2, -m.h / 2);
    // radio waves leave the tip on every beat
    const B = M.A.beats, bi = M.lastOf(B, t);
    g.save(); g.beginPath(); g.rect(-m.w / 2, -m.h / 2, m.w, m.h); g.clip();
    g.strokeStyle = P.red; const tx = -m.w / 2 + m.tip[0], ty = -m.h / 2 + m.tip[1];
    for (let k = 0; k < 4; k++) { const b = B[bi - k]; if (b === undefined) continue; const lt = t - b; const rr = 20 + lt * 260; const a = Math.max(0, 1 - lt / 1.6); if (a <= 0) continue; g.globalAlpha = a; g.lineWidth = 12 * a + 2; g.beginPath(); g.arc(tx, ty, rr, -Math.PI * 0.85, -Math.PI * 0.15); g.stroke(); }
    g.restore();
    g.restore();
  }

  // ---------- diagonal text block ----------
  const CAPH = {};
  function capH(g) { if (!CAPH[D]) { g.font = M.font(100, D, 400); CAPH[D] = g.measureText('H').actualBoundingBoxAscent / 100; } return CAPH[D]; }
  const LAYC = {};
  // row pitch: the plate (cap + pads) plus a clear gutter, so a row's plate never sits on the glyphs of the row above,
  // with extra room when accented capitals rise above cap height
  const rowLead = (s, cap, padY, acc) => cap + padY * 2 + s * (acc ? 0.34 : 0.2);
  // set a word glyph by glyph (same advance as one fillText with tracking), so each glyph's box is its own
  function glyphs(g, str, x, y, st) {
    let px = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i]; if (ch !== ' ') M.text(g, ch, x + px, y, st);
      px = M.measure(g, str.slice(0, i + 1), st);
    }
  }
  // lay a line in rows, bars per row, then find the largest size whose rotated box fits the frame region
  function block(g, key, words, theta, region, sizes, o = {}) {
    if (LAYC[key]) return LAYC[key];
    const toks = words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    const ACC = toks.some((w) => /[À-ÖØ-ÞŁŒŠŸŽ]/.test(w.w));   // accented capitals stand above cap height: give them room
    let best = null;
    for (const s of sizes) {
      for (const frac of [0.62, 0.72, 0.85, 1.0]) {
        const maxW = (region.w) * frac / Math.cos(Math.abs(theta));
        const cap = capH(g) * s, padX = s * 0.16, padY = s * 0.12, step = o.step ?? s * 0.35, lead = rowLead(s, cap, padY, ACC);
        const L = M.layoutWords(g, toks, { size: s, family: D, weight: 400, tracking: 0.01, maxW, lineH: lead / s });
        if (L.rows > (o.maxRows || 3)) continue;
        const rows = []; for (let r = 0; r < L.rows; r++) { const ws = L.filter((w) => w.row === r); const x1 = ws[ws.length - 1].x + ws[ws.length - 1].width; rows.push({ x0: r * step, x1: x1 + r * step, y: r * lead }); }
        L.forEach((w) => { w.x += w.row * step; });
        const bw = Math.max(...rows.map((r) => r.x1)) + padX * 2, bh = (L.rows - 1) * lead + cap + padY * 2 + (ACC ? s * 0.2 : 0);
        const ca = Math.abs(Math.cos(theta)), sa = Math.abs(Math.sin(theta));
        const ex = ca * bw / 2 + sa * bh / 2, ey = sa * bw / 2 + ca * bh / 2;
        if (ex * 2 <= region.w && ey * 2 <= region.h) { best = { L, rows, s, cap, padX, padY, bw, bh, ex, ey, theta, acc: ACC ? s * 0.2 : 0 }; break; }
      }
      if (best) break;
    }
    if (!best && !o.retry) {   // long text: allow more rows and a few smaller sizes (never below a readable floor) before giving up
      const last = sizes[sizes.length - 1], more = [0.9, 0.82, 0.75, 0.68, 0.62, 0.57, 0.52].map((f) => Math.round(last * f)).filter((v) => v >= 72);
      for (let mr = (o.maxRows || 3) + 1; mr <= (o.maxRows || 3) + 3 && !best; mr++) {
        const B2 = block(g, key + '#' + mr, words, theta, region, sizes.concat(more), { ...o, maxRows: mr, retry: true });
        if (!B2.fallback) best = B2;
      }
    }
    if (!best) { const s = sizes[sizes.length - 1]; const L = M.layoutWords(g, toks, { size: s, family: D, tracking: 0.01, maxW: region.w * 0.9, lineH: 1.12 }); const cap = capH(g) * s; const rows = []; for (let r = 0; r < L.rows; r++) { const ws = L.filter((w) => w.row === r); rows.push({ x0: 0, x1: ws[ws.length - 1].x + ws[ws.length - 1].width, y: r * s * 1.12 }); } best = { L, rows, s, cap, padX: s * 0.16, padY: s * 0.12, bw: region.w * 0.9, bh: L.rows * s * 1.12, acc: 0, ex: region.w / 2, ey: region.h / 2, theta: 0, fallback: true }; }
    return (LAYC[key] = best);
  }
  // draw a laid block, centred at (cx, cy); enter = time rows start driving in; exit = time rows leave
  function drawBlock(g, B, cx, cy, t, enter, exit, o = {}) {
    g.save(); g.translate(cx, cy); g.rotate(B.theta); g.translate(-B.bw / 2 + B.padX, -B.bh / 2 + B.padY + B.cap + (B.acc || 0));
    const s = B.s;
    B.rows.forEach((r, ri) => {
      const pin = M.e(t, enter + ri * 0.07, enter + ri * 0.07 + 0.38, M.ease.outExpo);
      const pout = M.ease.inExpo(M.map(t, exit + ri * 0.04, exit + ri * 0.04 + 0.2));
      if (pin <= 0 || pout >= 1) return;
      const dx = (ri % 2 ? 1 : -1) * ((1 - pin) * 2400) + pout * 2600 * (ri % 2 ? -1 : 1);
      g.save(); g.translate(dx, 0);
      const x0 = r.x0 - B.padX, y0 = r.y - B.cap - B.padY, bw = r.x1 - r.x0 + B.padX * 2, bh = B.cap + B.padY * 2;
      g.fillStyle = o.bar || K.bar; g.fillRect(x0, y0, bw, bh);
      for (const w of B.L) {
        if (w.row !== ri) continue;
        const hero = !o.plain && HERO.test(w.w);   // M.hero normalises (accents included)
        const lt = o.all ? 9 : t - (w.s ?? 0) + 0.06;
        if (hero && lt >= 0) { const hp = M.e(lt, 0, 0.1, M.ease.outQuint); g.fillStyle = o.hBar || K.hBar; g.fillRect(w.x - B.padX * 0.6, y0, (w.width + B.padX * 1.2) * hp, bh); }
        if (lt < 0) { glyphs(g, w.w, w.x, r.y, { size: s, family: D, tracking: 0.01, color: o.ghost || K.ghost }); continue; }
        // stamp: 1.45x -> 1x in 0.12 s
        const k = 1 + 0.45 * (1 - M.ease.outQuint(M.clamp(lt / 0.12)));
        g.save(); g.translate(w.x + w.width / 2, r.y - B.cap / 2); g.scale(k, k); g.globalAlpha = M.clamp(lt / 0.04);
        glyphs(g, w.w, -w.width / 2, B.cap / 2, { size: s, family: D, tracking: 0.01, color: hero ? (o.hFg || K.hFg) : (o.fg || K.fg) });
        g.restore();
      }
      g.restore();
    });
    g.restore();
  }
  // keep the rotated block inside [MG, W-MG] x [top, floor]
  function clampC(B, cx, cy, top, floor) { return [M.clamp(cx, MG + B.ex, W - MG - B.ex), M.clamp(cy, top + B.ey, floor - B.ey)]; }

  // ---------- per-cue plates (background composition) ----------
  function plate(g, cue, t, theta, kind) {
    const t0 = cue.t0, e0 = cue.elT0 ?? cue.t0, seed = Math.round(e0 * 10);
    const r = M.rng(seed), side = cue.side || (r() < 0.5 ? 1 : -1);
    printLayer(g, (x) => {
      if (K.field) { // a huge diagonal field
        const p = M.e(t - t0, 0, 0.5, M.ease.outExpo);
        x.save(); x.translate(W / 2, H / 2); x.rotate(theta - 0.04); x.fillStyle = K.field; x.fillRect(-1600 + (1 - p) * -2600, 40, 3200, 1400); x.restore();
      }
      driveBars(x, t, t0, theta, kind === 'chorus');
      if (kind === 'montage' || kind === 'both') montage(x, seed % 2, side > 0 ? W - 420 : 420, H * 0.5, 0.95, -theta * 0.6, t, e0);
      if (kind === 'cone') { // loudspeaker cone: rays fan out from a corner point, opening on the downbeat
        const ox = side > 0 ? -60 : W + 60, oy = H + 60, n = 9, p = M.e(t - e0, 0, 0.5, M.ease.outExpo), d = M.pulse(t, M.A.downbeats, 5);
        const a0 = side > 0 ? -Math.PI * 0.5 : -Math.PI * 0.95, span = Math.PI * 0.45 * p * (1 + 0.04 * d);
        for (let k = 0; k < n; k++) { const a = a0 + span * k / n, b = a0 + span * (k + 0.5) / n; x.fillStyle = k % 2 ? P.ink : P.red; if (K.bg === P.ink) x.fillStyle = k % 2 ? P.cream : P.red; poly(x, [[ox, oy], [ox + Math.cos(a) * 2600, oy + Math.sin(a) * 2600], [ox + Math.cos(b) * 2600, oy + Math.sin(b) * 2600]]); x.fill(); }
      }
      if (kind !== 'montage' && kind !== 'cone') {
        const cx = side > 0 ? 380 : W - 380, cy = side > 0 ? 330 : H - 320;
        discWedge(x, cx, cy, kind === 'chorus' ? 300 : 230, side > 0 ? Math.PI * 0.82 : -Math.PI * 0.2, t, e0);
      }
      // thin construction lines
      x.strokeStyle = K.line; x.lineWidth = 3; x.globalAlpha = 0.6;
      x.save(); x.translate(W / 2, H / 2); x.rotate(theta); x.beginPath(); x.moveTo(-1300, -330); x.lineTo(1300 * M.e(t - t0, 0, 0.8), -330); x.moveTo(-1300, 360); x.lineTo(1300 * M.e(t - t0, 0.1, 0.9), 360); x.stroke(); x.restore();
      x.globalAlpha = 1;
    });
  }

  function label(g, str, x, y, size, col, o = {}) { M.text(g, str.toUpperCase(), x, y, { size, family: U, weight: o.weight || 600, tracking: o.tracking ?? 0.08, color: col }); }
  // text on its own slab, so bars and wedges driving underneath never cut it
  function slab(g, str, x, y, size, o = {}) {
    const st = { size, family: o.family || U, weight: o.weight || 600, tracking: o.tracking ?? 0.06 };
    const w = M.measure(g, str, st), px = size * 0.32, top = y - size * 0.92, h = size * 1.24;
    g.fillStyle = o.bg; g.fillRect(x - px, top, (w + px * 2) * (o.p ?? 1), h);
    g.save(); g.beginPath(); g.rect(x - px, top, (w + px * 2) * (o.p ?? 1), h); g.clip();
    M.text(g, str, x, y, { ...st, color: o.fg }); g.restore();
    return w;
  }
  function kick(g, str, a) {
    if (!str) return;
    g.globalAlpha = a;
    g.fillStyle = P.red; g.fillRect(MG, MG - 4, 40, 40);
    slab(g, str.toUpperCase(), MG + 74, MG + 28, 30, { bg: P.ink, fg: P.cream, tracking: 0.1 });
    g.globalAlpha = 1;
  }

  // the closing card needs words: its own text, else the video's title, else its longest title card, else the last fact
  const ctaText = (cue) => {
    if (cue.text && cue.text.trim()) return cue.text;
    if (TL.title && String(TL.title).trim()) return String(TL.title);
    const ts = CUES.filter((c) => c.type === 'title' && c.text).sort((a, b) => b.text.length - a.text.length);
    if (ts.length) return ts[0].text;
    const fs = CUES.filter((c) => c.type === 'fact' && c.big); return fs.length ? fs[fs.length - 1].big : '';
  };
  const FIRST = MAIN.length ? MAIN[0].t0 : Infinity;

  window.STYLE = {
    name: 'constructivism',
    fonts: [`400 100px "${D}"`, `600 30px "${U}"`, `500 30px "${U}"`, `700 30px "${U}"`],
    bg(g, c) {
      const cue = c.cue; K = modeOf(cue); C_DOWN = c.down;
      // diagonal wipe from the previous ground: a slab drives across on the cue's first frame
      const idx = cue ? MAIN.indexOf(cue) : -1, prev = idx > 0 ? modeOf(MAIN[idx - 1]) : K, lt = cue ? c.t - cue.t0 : 9;
      g.fillStyle = K.bg; g.fillRect(0, 0, W, H);
      if (prev.bg !== K.bg && lt < 0.4) {
        const u = M.ease.outQuint(M.map(lt, 0, 0.32));
        g.save(); g.translate(W / 2, H / 2); g.rotate(-0.35); g.fillStyle = prev.bg; g.fillRect(-1600 + u * 3400, -1400, 3200, 2800); g.restore();
      }
      if (!cue && c.t < FIRST) plate(g, { t0: -2, side: 1 }, c.t, -11 * DEG, 'both');   // before the first cue: a finished poster ground
      if (K === MODES.split) { g.save(); g.translate(W / 2, H / 2); g.rotate(-0.42); g.fillStyle = P.red; g.fillRect(-1600, 60, 3200, 1600); g.restore(); }
      g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = K.bg === P.ink ? 0.2 : 0.17; g.drawImage(MOTTLE, 0, 0); g.restore();
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c;
        const first = cue.t0 < 0.05, LT = first ? lt + 1.4 : lt, T0 = cue.t0 - (first ? 1.4 : 0);
        const theta = -10 * DEG;
        const words = cue.text.split(' ').map((w, i) => ({ w, s: T0 + 0.25 + i * 0.12 }));
        let B = block(g, 'title' + cue.text, words, theta, { w: 1150, h: 640 }, [260, 230, 200, 180, 160, 140], { maxRows: 3, step: 60 });
        // a long title does not fit beside the montage at a poster size: it takes the full width, over the disc
        const wide = B.fallback || B.s < 140;
        if (wide) B = block(g, 'titleW' + cue.text, words, theta, { w: W - MG * 2, h: H - MG * 2 - 160 }, [200, 180, 160, 140, 125, 112, 100], { maxRows: 4, step: 60 });
        plate(g, { t0: T0, side: wide ? -1 : 1 }, t, theta, wide ? 'disc' : 'both');
        const [cx, cy] = clampC(B, MG + B.ex, H * 0.5, MG + 70, H - MG - 90);
        drawBlock(g, B, cx, cy, t, T0 + 0.05, cue.t1 - 0.25);
        const a = M.e(LT, 0.2, 0.6) * (1 - M.map(lt, dur - 0.3, dur - 0.1));
        g.globalAlpha = a;
        g.globalAlpha = 1; kick(g, cue.kicker, a); g.globalAlpha = a;
        if (cue.sub) slab(g, cue.sub.toUpperCase(), MG + 10, H - MG - 10, 34, { bg: P.paper, fg: P.ink, weight: 500, tracking: 0.04 });
        g.globalAlpha = 1;
      },

      lyric(g, cue, c) {
        const { t } = c;
        const sec = cue.section;
        const li = (() => { let k = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.32 <= t) k = i; }); return k; })();
        const base = sec === 'chorus' ? -14 : sec === 'bridge' ? 9 : sec === 'outro' ? -8 : sec === 'call' ? -18 : -11;
        const kind = sec === 'chorus' ? ['chorus', 'cone', 'chorus', 'montage'][li % 4] : sec === 'bridge' || sec === 'pre' ? 'montage' : sec === 'call' ? 'cone' : ['disc', 'montage', 'cone'][(li + Math.round(cue.t0)) % 3];
        const L0 = cue.lines[li];
        plate(g, { t0: cue.t0, elT0: (sec === 'verse' || sec === 'chorus') && li > 0 ? L0.t0 - 0.32 : cue.t0, side: sec === 'verse' || sec === 'chorus' ? (li % 2 ? -1 : 1) : 0 }, t, base * DEG, kind);
        for (const k of [li - 1, li]) {
          const line = cue.lines[k]; if (!line) continue;
          const next = cue.lines[k + 1];
          const exit = Math.min(line.t1 + 0.15, next ? next.t0 - 0.3 : Infinity);
          if (t < line.t0 - 0.35 || t > exit + 0.3) continue;
          const theta = (base + (k % 2 ? 5 : 0) * (sec === 'chorus' ? -1 : 1)) * DEG;
          const cap = capOver(line.t0 - 0.3, line.t1 + 0.3);
          const floor = H - MG - (cap ? 64 + 50 : 0), top = MG;
          const region = { w: W - MG * 2, h: floor - top };
          const B = block(g, line.text + base + k % 2 + (cap ? 'c' : ''), line.words, theta, region, cue.hero ? [230, 210, 190, 170, 150, 135, 120, 112] : [200, 180, 160, 145, 130, 118, 112], { maxRows: 3 });
          const r = M.rng(k * 31 + Math.round(cue.t0));
          const [cx, cy] = clampC(B, W * (0.42 + r() * 0.16), (top + floor) / 2 + (r() - 0.5) * 120, top, floor);
          const pv = cue.lines[k - 1], pEx = pv ? Math.min(pv.t1 + 0.15, line.t0 - 0.3) + 0.14 : -9;
          if (t < pEx) continue;
          drawBlock(g, B, cx, cy, t, Math.max(line.t0 - 0.35, pEx), exit);
        }
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c;
        const theta = -12 * DEG;
        plate(g, { t0: cue.t0, side: -1 }, t, theta, 'disc');
        const out = M.ease.inExpo(M.map(lt, dur - 0.25, dur));
        // big claim on a red wedge-bar
        const words = [{ w: String(cue.big || cue.label || ''), s: cue.t0 + 0.12 }];
        const B = block(g, 'fact' + words[0].w, words, theta, { w: 1300, h: 520 }, [340, 300, 260, 230, 200, 170], { maxRows: 1, step: 0 });
        const [cx, cy] = clampC(B, MG + B.ex + 10, MG + 80 + B.ey, MG + 60, H);
        drawBlock(g, B, cx, cy, t, cue.t0, cue.t1 - 0.25, { bar: P.red, fg: P.cream, plain: true });
        const a = M.e(lt, 0.3, 0.7) * (1 - out);
        g.globalAlpha = a;
        const onDark = K.bg === P.ink, col = onDark ? P.cream : P.ink;
        g.globalAlpha = 1; kick(g, cue.kicker, a); g.globalAlpha = a;
        const ly = cy + B.ey + 90;
        const lines = !cue.label || !cue.big ? [] : M.wrap(g, cue.label.toUpperCase(), 1150, { size: 70, family: U, weight: 600, tracking: 0.02 });
        lines.forEach((l, i) => slab(g, l, MG + 20, ly + i * 92 + (1 - M.sp(lt - 0.3 - i * 0.06)) * 30, 60, { bg: onDark ? P.cream : P.ink, fg: onDark ? P.ink : P.cream, tracking: 0.02 }));
        if (cue.note) slab(g, cue.note.toUpperCase(), MG + 20, ly + lines.length * 92 + 14, 34, { bg: P.red, fg: P.cream, weight: 500, tracking: 0.06 });
        g.globalAlpha = 1;
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        const i = M.lastOf(cue.items, t); if (i < 0) return;
        const it = cue.items[i];
        const theta = (i % 2 ? 9 : -13) * DEG;
        printLayer(g, (x) => {
          driveBars(x, t, cue.t0, theta, true);
          discWedge(x, i % 2 ? 360 : W - 360, i % 2 ? H - 300 : 300, 220, i % 2 ? -Math.PI * 0.25 : Math.PI * 0.8, t, cue.t0, { disc: P.ink, wedge: P.cream });
        });
        const B = block(g, 'facts' + it.big + i, [{ w: String(it.big || ''), s: it.t + 0.02 }], theta, { w: W - MG * 2, h: 560 }, [330, 290, 260, 230, 200], { maxRows: 1, step: 0 });
        const [cx, cy] = clampC(B, W / 2, H * 0.46, MG, H - MG);
        drawBlock(g, B, cx, cy, t, it.t - 0.1, (cue.items[i + 1] ? cue.items[i + 1].t : cue.t1) - 0.16, { bar: P.ink, fg: P.cream, plain: true });
        // label on a cream slab under it
        const lp = M.e(t, it.t + 0.05, it.t + 0.25, M.ease.outExpo) * (1 - M.ease.inExpo(M.map(lt, dur - 0.2, dur)));
        const lab = String(it.label || '').toUpperCase(), ls = 56, lw = !lab ? 0 : M.measure(g, lab, { size: ls, family: U, weight: 700, tracking: 0.06 }) + 50;
        g.save(); g.translate(cx, cy + B.ey + 60); g.rotate(theta * 0.5);
        g.fillStyle = P.cream; g.fillRect(-lw / 2, -ls * 0.95, lw * lp, ls * 1.35);
        g.beginPath(); g.rect(-lw / 2, -ls * 0.95, lw * lp, ls * 1.35); g.clip();
        if (lab) M.text(g, lab, -lw / 2 + 25, 0, { size: ls, family: U, weight: 700, tracking: 0.06, color: P.ink });
        g.restore();
        kick(g, cue.kicker, 1);
        cue.items.forEach((_, k) => { g.fillStyle = k <= i ? P.cream : 'rgba(244,236,214,0.3)'; g.fillRect(W - MG - (cue.items.length - k) * 56, MG, 44, 12); });
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const p = M.sp(lt, 'panel') * (1 - M.ease.inExpo(M.map(lt, dur - 0.25, dur)));
        const str = String(cue.text || '').toUpperCase(); if (!str.trim()) return;
        const s = 32, st = { size: s, family: U, weight: 600, tracking: 0.06 }, maxW = W - MG * 2 - 40 - 64;
        // one slab per line; a caption too long for the frame wraps upward instead of running off the edge
        const lines = M.measure(g, str, st) <= maxW ? [str] : M.wrap(g, str, maxW, st);
        const dark = K.bg !== P.ink;
        const x = MG + 40, y = H - MG - 64;
        g.fillStyle = K.bg === P.red || K === MODES.split ? P.cream : P.red; poly(g, [[MG, y], [MG + 40 + 30 * p, y + 32], [MG, y + 64]]); g.fill();
        lines.forEach((l, i) => {
          const yy = y - (lines.length - 1 - i) * 64, tw = M.measure(g, l, st) + 64;
          g.fillStyle = dark ? P.ink : P.cream; g.fillRect(x, yy, tw * p, 64);
          g.save(); g.beginPath(); g.rect(x, yy, tw * p, 64); g.clip();
          M.text(g, l, x + 32, yy + 44, { ...st, color: dark ? P.cream : P.ink });
          g.restore();
        });
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        const theta = -9 * DEG;
        printLayer(g, (x) => {
          montage(x, 0, W - 380, H * 0.52, 1.0, 0.06, t, cue.t0);
          discWedge(x, W - 520, 300, 190, Math.PI * 0.9, t, cue.t0 + 0.3);
          driveBars(x, t, cue.t0, theta, false);
        });
        const lines = ctaText(cue).split('|').map((s) => s.trim()).filter(Boolean);
        const words = []; lines.forEach((l, i) => l.split(' ').forEach((w, j) => words.push({ w, s: cue.t0 + 0.35 + i * 0.25 + j * 0.1, row: i })));
        // force one bar per text line
        const key = 'cta' + ctaText(cue);
        let B = LAYC[key];
        if (!B) {
          B = block(g, key + 'tmp', words, theta, { w: 1340, h: 500 }, [230, 210, 190, 170, 150, 130], { maxRows: 2, step: 70 });
          LAYC[key] = B;
        }
        const [cx, cy] = clampC(B, MG + B.ex, MG + 90 + B.ey, MG + 70, H);
        drawBlock(g, B, cx, cy, t, cue.t0 + 0.2, Infinity);
        const a = M.e(lt, 1.0, 1.5);
        g.globalAlpha = a;
        g.globalAlpha = 1; kick(g, cue.kicker, a);
        const yy = cy + B.ey + 40;
        if (cue.date) {
          const ds = 76, dw = M.measure(g, cue.date, { size: ds, family: D, tracking: 0.02 }) + 70, dp = M.e(lt, 1.1, 1.5, M.ease.outExpo);
          g.save(); g.translate(MG, yy); g.rotate(theta * 0.4);
          g.fillStyle = P.red; g.fillRect(0, 0, dw * dp, 112); poly(g, [[dw * dp, 0], [dw * dp + 60 * dp, 56], [dw * dp, 112]]); g.fill();
          g.beginPath(); g.rect(0, 0, dw * dp, 112); g.clip();
          M.text(g, cue.date, 34, 86, { size: ds, family: D, tracking: 0.02, color: P.cream });
          g.restore();
        }
        g.globalAlpha = M.e(lt, 1.4, 1.9);
        if (cue.sub) M.wrap(g, cue.sub.toUpperCase(), 1080, { size: 32, family: U, weight: 500, tracking: 0.03 }).forEach((l, i) => slab(g, l, MG + 12, yy + 200 + i * 48, 32, { bg: P.ink, fg: P.cream, weight: 500, tracking: 0.03 }));
        g.globalAlpha = 1;
      },
    },
    post(g, c) {
      g.save(); g.globalAlpha = 0.55; g.drawImage(SPECK, 0, 0); g.restore();
      c.M.grain(g, c.W, c.H, c.frame, 0.05);
    },
  };
})();
