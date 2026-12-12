/* STYLE: halftonedossier — a retro print case file.
 * Ported from Lemo-Opuscar "Halftone Dossier" (MIT, (c) 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar,
 * styles/halftone-dossier. Re-implemented for canvas from STYLE.md + poster.jpg; no demo code copied.
 * Cream archive paper multiplied over everything (mottle, warm noise, vignette, centre fold, dust specks);
 * shading only as rotated halftone dot screens whose size follows a density field, two screens overprinted
 * (multiply); black serif headlines with a +8/+8 misregistration shadow and per-glyph drop-and-squash;
 * rubber stamps that slam (2.6x -> 1x in 0.09 s, bounce, camera shake); ink-outlined props with 10 fps
 * line boil; a navy caption pill with a pink offset shadow; dot-wipe transitions between files.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const P = { paper: '#F4ECDD', navy: '#1D2340', blue: '#2E55D6', pink: '#FF5A87', yellow: '#FFC628', red: '#C4253A', night: '#18203F', night2: '#2A3568' };
  const SERIF = 'Fraunces', FAT = 'Dela Gothic One', MONO = 'JetBrains Mono', SANS = 'Archivo';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, '');
  const cl = M.clamp, E = M.ease;
  const back = (p) => E.outBack(cl(p));

  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }

  // ---------- paper (built once, multiplied over the frame) ----------
  const PAPER = mk(W, H, (x) => {
    const r = M.rng(3);
    const sm = mk(96, 54, (s) => { const d = s.createImageData(96, 54); for (let i = 0; i < d.data.length; i += 4) { const v = 236 + r() * 19; d.data[i] = v; d.data[i + 1] = v - 1; d.data[i + 2] = v - 5; d.data[i + 3] = 255; } s.putImageData(d, 0, 0); });
    x.imageSmoothingEnabled = true; x.drawImage(sm, 0, 0, W, H);
    // paper fibres (short faint strokes) instead of per-pixel noise: same tooth, cheaper to encode
    x.lineWidth = 1.2;
    for (let i = 0; i < 1600; i++) { const px = r() * W, py = r() * H, a = r() * TAU, l = 4 + r() * 14; x.strokeStyle = r() < 0.6 ? 'rgba(150,120,90,0.10)' : 'rgba(255,255,255,0.28)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    const gr = x.createRadialGradient(960, 540, 420, 960, 540, 1150);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,98,76,0.34)');
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(140,118,96,0.2)'; x.lineWidth = 3; x.beginPath(); x.moveTo(960, 0); x.lineTo(963, H); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(964, 0); x.lineTo(967, H); x.stroke();
  });
  // dust on the print: paper specks + fewer ink specks, 4 tiles, reseeded every 2 frames
  function specks(g, k) {
    const r = M.rng(1000 + k * 17);
    g.fillStyle = 'rgba(255,248,235,0.8)'; g.beginPath();
    for (let i = 0; i < 520; i++) { const x = r() * W, y = r() * H, s = 0.6 + r() * 1.8; g.moveTo(x + s, y); g.arc(x, y, s, 0, TAU); }
    g.fill(); g.fillStyle = 'rgba(29,35,64,0.3)'; g.beginPath();
    for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H, s = 0.6 + r() * 1.3; g.moveTo(x + s, y); g.arc(x, y, s, 0, TAU); }
    g.fill();
  }

  // ---------- halftone screen: rotated grid anchored to the frame (dots never swim), one path ----------
  function ht(g, fn, o) {
    const st = o.step || 22, a = (o.ang || 15) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), k = o.k || 0.66;
    const x0 = o.x0 ?? -40, y0 = o.y0 ?? -40, x1 = o.x1 ?? W + 40, y1 = o.y1 ?? H + 40, cx = W / 2, cy = H / 2;
    let umin = 1e9, umax = -1e9, vmin = 1e9, vmax = -1e9;
    for (const [px, py] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
      const u = (px - cx) * ca + (py - cy) * sa, v = -(px - cx) * sa + (py - cy) * ca;
      umin = Math.min(umin, u); umax = Math.max(umax, u); vmin = Math.min(vmin, v); vmax = Math.max(vmax, v);
    }
    g.beginPath();
    for (let i = Math.floor(umin / st); i <= Math.ceil(umax / st); i++) for (let j = Math.floor(vmin / st); j <= Math.ceil(vmax / st); j++) {
      const u = i * st, v = j * st, x = cx + u * ca - v * sa, y = cy + u * sa + v * ca;
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const s = fn(x, y); if (s < 0.06) continue;
      const r = Math.min(s, 1.12) * st * k; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU);
    }
    g.fillStyle = o.color; g.fill();
  }
  const radial = (cx, cy, R, pw = 1.2) => (x, y) => Math.pow(cl(1 - Math.hypot(x - cx, y - cy) / R), pw);
  const edge = (R = 900, pw = 1.6, cx = 960, cy = 540) => (x, y) => Math.pow(cl(Math.hypot((x - cx) * 0.75, y - cy) / R - 0.3), pw) * 1.5;
  const ramp = (ya, yb, xa) => (x, y) => cl((y - ya) / (yb - ya)) * cl((x - xa) / 500);

  // ---------- ink shapes ----------
  const boilOff = (t, seed, i, amp = 2.6) => { const f = Math.floor(t * 10); return [(M.hash(f * 3.1 + seed + i * 7.7) - 0.5) * 2 * amp, (M.hash(f * 5.3 + seed + i * 3.9 + 11) - 0.5) * 2 * amp]; };
  function bpoly(g, pts, t, seed) { g.beginPath(); pts.forEach((p, i) => { const [dx, dy] = boilOff(t, seed, i); i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy); }); g.closePath(); }
  const circ = (cx, cy, r, n = 28) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * TAU) * r, cy + Math.sin(i / n * TAU) * r]);
  const rrPts = (x, y, w, h, r, n = 5) => { const out = []; const cs = [[x + w - r, y + r, -0.25], [x + w - r, y + h - r, 0], [x + r, y + h - r, 0.25], [x + r, y + r, 0.5]]; for (const [cx, cy, a0] of cs) for (let i = 0; i <= n; i++) { const a = (a0 + i / n * 0.25) * TAU; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return out; };
  function inkShape(g, pts, fill, t, seed, shade) {
    g.save(); bpoly(g, pts, t, seed); g.fillStyle = fill; g.fill();
    if (shade) { g.save(); g.clip(); g.globalCompositeOperation = 'multiply'; ht(g, shade.fn, { step: 16, ang: 45, color: shade.color || P.blue, k: 0.7, x0: shade.x0, y0: shade.y0, x1: shade.x1, y1: shade.y1 }); g.restore(); }
    g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = P.navy; bpoly(g, pts, t, seed); g.stroke(); g.restore();
  }
  function star(cx, cy, R, n, inner, seed) { const r = M.rng(seed), pts = []; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, k = i % 2 ? inner : 0.92 + r() * 0.16; pts.push([cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k]); } return pts; }

  // props live in the right-centre "subject" slot; kinds cycle per line
  const KINDS = ['folder', 'clock', 'sticky', 'magnifier', 'bubble', 'burst'];
  function prop(g, kind, cx, cy, sc, t, seed, dark) {
    g.save(); g.translate(cx, cy); g.scale(sc, sc);
    const lit = (y0, y1) => ({ fn: (x, y) => cl((y - y0) / (y1 - y0)) * 0.95, x0: -400, y0: -400, x1: 400, y1: 400 });
    const pap = dark ? '#E9E0CF' : '#FBF6EC';
    switch (kind) {
      case 'folder': {
        inkShape(g, [[-260, -170], [-120, -170], [-90, -205], [40, -205], [70, -170], [260, -170], [260, 190], [-260, 190]], P.yellow, t, seed, lit(-60, 260));
        inkShape(g, rrPts(-215, -230, 400, 300, 10), pap, t, seed + 1);
        g.save(); g.strokeStyle = P.navy; g.lineWidth = 5; for (let i = 0; i < 4; i++) { const [dx, dy] = boilOff(t, seed + 9, i, 1.5); g.beginPath(); g.moveTo(-180 + dx, -180 + i * 34 + dy); g.lineTo(80 - i * 30 + dx, -180 + i * 34 + dy); g.stroke(); } g.restore();
        inkShape(g, [[-275, -80], [275, -95], [262, 205], [-262, 205]], P.yellow, t, seed + 2, lit(-40, 260));
        inkShape(g, rrPts(-120, 10, 240, 70, 14), pap, t, seed + 3);
        break;
      }
      case 'clock': {
        inkShape(g, circ(0, 0, 240, 36), P.yellow, t, seed, lit(-120, 300));
        inkShape(g, circ(0, 0, 190, 36), pap, t, seed + 1, { fn: radial(0, 0, 230, 0.8), x0: -200, y0: -200, x1: 200, y1: 200, color: '#C9D4F5' });
        g.strokeStyle = P.navy; g.lineCap = 'round';
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, l = i % 3 ? 16 : 30; g.lineWidth = i % 3 ? 5 : 8; g.beginPath(); g.moveTo(Math.cos(a) * (170 - l), Math.sin(a) * (170 - l)); g.lineTo(Math.cos(a) * 170, Math.sin(a) * 170); g.stroke(); }
        const bi = M.beatIndex(t), tick = (bi + M.sp(t - M.beat(Math.max(0, bi)), 'snappy') - 1);
        const am = tick / 12 * TAU - Math.PI / 2, ah = tick / 96 * TAU - Math.PI / 2 + 1.2;
        g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(ah) * 95, Math.sin(ah) * 95); g.stroke();
        g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(am) * 150, Math.sin(am) * 150); g.stroke();
        g.fillStyle = P.navy; g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill();
        break;
      }
      case 'sticky': {
        g.rotate(0.06);
        inkShape(g, [[-200, -200], [200, -200], [200, 130], [130, 200], [-200, 200]], P.pink, t, seed, lit(0, 320));
        inkShape(g, [[200, 130], [130, 200], [138, 138]], '#E04875', t, seed + 4);
        inkShape(g, rrPts(-80, -235, 160, 60, 4), pap, t, seed + 1);
        g.strokeStyle = P.navy; g.lineWidth = 6; g.lineCap = 'round';
        for (let i = 0; i < 4; i++) { const [dx, dy] = boilOff(t, seed + 5, i, 1.5); g.beginPath(); g.moveTo(-150 + dx, -100 + i * 64 + dy); g.lineTo((i === 3 ? 20 : 150) + dx, -100 + i * 64 + dy); g.stroke(); }
        break;
      }
      case 'magnifier': {
        inkShape(g, [[110, 110], [150, 80], [300, 250], [255, 290]], P.navy, t, seed + 2);
        inkShape(g, circ(-30, -30, 210, 36), P.yellow, t, seed);
        inkShape(g, circ(-30, -30, 165, 36), pap, t, seed + 1, { fn: (x, y) => 0.25 + 0.75 * radial(-60, -60, 220, 0.6)(x, y), x0: -200, y0: -200, x1: 140, y1: 140 });
        g.save(); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(-95, -100, 38, 20, -0.7, 0, TAU); g.fill(); g.restore();
        break;
      }
      case 'bubble': {
        const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; pts.push([Math.cos(a) * 250, Math.sin(a) * 170 - 30]); }
        pts.splice(13, 2, [60, 150], [20, 250], [-30, 130]);
        inkShape(g, pts, pap, t, seed, { fn: (x, y) => cl((y + 40) / 260) * 0.55, x0: -260, y0: -210, x1: 260, y1: 260 });
        const bi = Math.max(0, M.beatIndex(t));
        for (let i = 0; i < 3; i++) { const on = (bi % 4) > i; const p = on ? back((t - M.beat(bi - ((bi % 4) - 1 - i))) / 0.2) : 0; const r = 28 * (on ? Math.max(0.2, p) : 0.2); g.fillStyle = P.navy; g.beginPath(); g.arc(-100 + i * 100, -30, r, 0, TAU); g.fill(); }
        break;
      }
      default: { // burst
        inkShape(g, star(0, 0, 270, 14, 0.7, seed), P.yellow, t, seed);
        g.save(); g.globalCompositeOperation = 'multiply'; bpoly(g, star(14, 14, 190, 12, 0.72, seed + 3), t, seed + 3); g.fillStyle = P.pink; g.fill(); g.restore();
        g.lineWidth = 5; g.strokeStyle = P.navy; bpoly(g, star(14, 14, 190, 12, 0.72, seed + 3), t, seed + 3); g.stroke();
      }
    }
    g.restore();
  }

  // an evidence sheet: paper with ink outline, a yellow file tab, ruled lines, halftone shade at the foot
  function sheet(g, x, y, cw, chh, sc, rot, t, seed) {
    if (sc <= 0) return;
    g.save(); g.translate(x, y + (1 - sc) * 200); g.rotate(rot); g.scale(sc, sc);
    inkShape(g, rrPts(-cw / 2, -chh / 2, cw, chh, 10), '#FBF6EC', t, seed, { fn: (px, py) => cl((py - chh * 0.15) / (chh * 0.4)) * 0.4, x0: -cw / 2, y0: chh * 0.15, x1: cw / 2, y1: chh / 2 });
    inkShape(g, [[-cw / 2 + 30, -chh / 2], [-cw / 2 + 50, -chh / 2 - 34], [-cw / 2 + 230, -chh / 2 - 34], [-cw / 2 + 250, -chh / 2]], P.yellow, t, seed + 1);
    g.strokeStyle = P.navy; g.lineWidth = 5; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-cw / 2 + 50, chh / 2 - 110 + i * 34); g.lineTo(cw / 2 - 50 - i * 90, chh / 2 - 110 + i * 34); g.stroke(); }
    g.restore();
  }

  // ---------- stamps (cached; ink grain eats the edges) ----------
  const STC = {};
  function stampCv(lines) {
    const key = lines.map((l) => l.s + '@' + l.size).join('|'); if (STC[key]) return STC[key];
    const tmp = document.createElement('canvas').getContext('2d');
    const ws = lines.map((l) => M.measure(tmp, l.s, { size: l.size, family: SANS, weight: 900, tracking: 0.02 }));
    const border = 13, padX = 52, padY = 30;
    const w = Math.max(...ws) + padX * 2, h = lines.reduce((a, l) => a + l.size * 1.0, 0) + padY * 2 + (lines.length - 1) * 8;
    const cv = mk(Math.ceil(w + 40), Math.ceil(h + 40), (x) => {
      x.translate(20, 20); x.strokeStyle = P.red; x.lineWidth = border;
      M.rr(x, 0, 0, w, h, 24); x.stroke();
      x.lineWidth = border * 0.35; M.rr(x, border * 1.8, border * 1.8, w - border * 3.6, h - border * 3.6, 12); x.stroke();
      let y = padY;
      lines.forEach((l) => { y += l.size * 0.86; M.text(x, l.s, w / 2, y, { size: l.size, family: SANS, weight: 900, tracking: 0.02, color: P.red, align: 'center' }); y += l.size * 0.14 + 8; });
      x.setTransform(1, 0, 0, 1, 0, 0);
      const r = M.rng(key.length * 131 + 7); x.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 1800; i++) { x.globalAlpha = 0.4 + r() * 0.6; x.beginPath(); x.arc(r() * (w + 40), r() * (h + 40), 0.5 + r() * 2.2, 0, TAU); x.fill(); }
      for (let i = 0; i < 26; i++) { x.globalAlpha = 0.12 + r() * 0.16; x.beginPath(); x.arc(r() * (w + 40), r() * (h + 40), 10 + r() * 30, 0, TAU); x.fill(); }
      x.globalAlpha = 1;
    });
    return (STC[key] = { cv, w: cv.width, h: cv.height });
  }
  const SLAM = 0.09;
  function stamp(g, lines, x, y, rot, t, ts, maxW = 640) {
    if (t < ts - SLAM) return;
    const S = stampCv(lines), fit = Math.min(1, maxW / S.w);
    const p = cl((t - (ts - SLAM)) / SLAM), after = Math.max(0, t - ts);
    const sc = M.lerp(2.6, 1, p * p) * (1 + 0.05 * Math.sin(after * 30) * Math.exp(-after * 9)) * fit;
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc); g.globalAlpha = p < 1 ? 0.3 + 0.7 * p : 0.93; g.globalCompositeOperation = 'multiply';
    g.drawImage(S.cv, -S.w / 2, -S.h / 2); g.restore();
  }

  // ---------- stamp schedule (also drives the camera shake) ----------
  const stampWordOf = (line) => { const w = line.words.find((w) => HERO.test(bare(w.w))); return w ? { s: bare(w.w).toUpperCase(), t: w.s - 0.04 } : null; };
  // the verdict: the film's last single fact, when it carries a number (was: a fact after 185 s, i.e. one song's deadline)
  const FACT1 = CUES.filter((c) => c.type === 'fact');
  const VERDICT = FACT1.length && /\d/.test(FACT1[FACT1.length - 1].big || '') ? FACT1[FACT1.length - 1] : null;
  // the film's main title: the timeline title, else the title cue with the most words (cover frame, empty cta)
  const MAINTITLE = (TL.title || '').trim() || (CUES.filter((c) => c.type === 'title' && c.text).sort((a, b) => b.text.split(' ').length - a.text.split(' ').length)[0] || {}).text || '';
  function ctaStampFact() {
    if (VERDICT) return VERDICT.big;
    const fs = CUES.filter((c) => (c.type === 'fact' && c.big) || (c.type === 'facts' && c.items && c.items.length));
    const l = fs[fs.length - 1]; if (!l) return '';
    return l.type === 'fact' ? l.big : (l.items.find((it) => /\d/.test(it.big || '')) || l.items[0]).big || '';
  }
  const CHORUS = MAIN.filter((c) => c.type === 'lyric' && c.section === 'chorus');
  const SHAKES = [];
  for (const c of CUES) {
    if (c.type === 'lyric' && c.hero) c.lines.forEach((l) => { const s = stampWordOf(l); if (s) SHAKES.push([s.t, c.section === 'chorus' ? 18 : 14]); });
    if (c.type === 'facts') c.items.forEach((it, i) => SHAKES.push([Math.max(it.t, c.t0 + 0.12), 10]));
    if (c === VERDICT) SHAKES.push([c.t0 + 0.5, 22]);
    if (c.type === 'cta' && (c.date || ctaStampFact())) SHAKES.push([c.t0 + 1.3, 20]);
  }
  const WIPES = [], FLASH = [];
  const WCOL = [P.yellow, P.blue, P.pink, P.navy];
  MAIN.forEach((c, i) => {
    if (c.t0 < 0.5) return;
    if (c.type === 'lyric' && c.section === 'chorus') { FLASH.push(c.t0); return; } // hard cut + flash on the big hit
    WIPES.push([c.t0 - 0.06, WCOL[WIPES.length % 4]]);
  });

  // ---------- type ----------
  const tmpG = document.createElement('canvas').getContext('2d');
  const LAYC = {};
  // tries the style's sizes at maxRows first; long text (any video) then steps further down, never below a readable 64 px,
  // taking more rows as long as the block fits maxH
  function layLine(words, maxW, sizes, maxRows, maxH = 1e9) {
    const key = words.map((w) => w.w).join(' ') + '|' + maxW + '|' + sizes[0] + '|' + maxH; if (LAYC[key]) return LAYC[key];
    const lay = (s) => { const L = M.layoutWords(tmpG, words, { size: s, family: SERIF, weight: 900, maxW, lineH: 1.02, align: 'left' }); return { L, s, h: (L.rows - 1) * s * 1.02 + s * 0.74, wide: Math.max(...L.map((w) => w.x + w.width)) > maxW + 2 }; };
    let best;
    for (const s of sizes) { best = lay(s); if (best.L.rows <= maxRows && !best.wide && best.h <= maxH) break; best = null; }
    if (!best) {
      const lo = sizes[sizes.length - 1];
      for (let s = lo; s >= 64; s = Math.floor(s * 0.92)) { best = lay(s); if (!best.wide && best.h <= maxH) break; }
    }
    best.L.forEach((w) => { w.cx = [...w.w].map((_, i) => M.measure(tmpG, w.w.slice(0, i), { size: best.s, family: SERIF, weight: 900 })); });
    return (LAYC[key] = best);
  }
  // draws a laid-out headline: passes = paper trap, highlight, misregistration shadow, ink
  function headline(g, T, ox, oy, t, o) {
    const s = T.s, f = { size: s, family: SERIF, weight: 900 };
    const glyphs = [];
    T.L.forEach((w, wi) => {
      const ws = (w.s ?? -99) - 0.06;
      [...w.w].forEach((ch, i) => {
        const lt = t - ws - i * (o.stagger ?? 0.022);
        const x = ox + w.x + w.cx[i], y = oy + w.y;
        if (lt < 0) { glyphs.push({ ch, x, y, ghost: true }); return; }
        const p = cl(lt / 0.3), dy = -(1 - back(p)) * 80;
        const land = lt - 0.18, d = land > 0 ? 0.2 * Math.exp(-land * 11) * Math.cos(land * 26) : 0;
        glyphs.push({ ch, x, y: y + dy, sy: 1 - d, wi });
      });
    });
    const ex = o.exit || 0;
    const tf = (gl) => { g.translate(gl.x, gl.y + ex * 60); g.scale(1 / (gl.sy || 1) * (1 - ex * 0.2), (gl.sy || 1) * (1 - ex)); };
    const ink = o.dark ? P.paper : P.navy, trap = o.dark ? P.night : P.paper;
    g.save(); g.font = M.font(s, SERIF, 900); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    // ghosts (unsung words wait as a faint plate)
    g.fillStyle = o.dark ? 'rgba(244,236,221,0.13)' : 'rgba(29,35,64,0.12)';
    for (const gl of glyphs) if (gl.ghost) g.fillText(gl.ch, gl.x, gl.y);
    g.lineJoin = 'round'; g.lineWidth = s * 0.13; g.strokeStyle = trap;
    for (const gl of glyphs) if (!gl.ghost) { g.save(); tf(gl); g.strokeText(gl.ch, 0, 0); g.restore(); }
    // highlight ink under keywords: a marker swipe on the word's timestamp
    if (o.highlight !== false) T.L.forEach((w) => {
      if (!HERO.test(bare(w.w))) return; const ws = (w.s ?? -99) - 0.06; if (t < ws) return;
      const p = E.outExpo(cl((t - ws) / 0.18));
      g.save(); g.translate(ox + w.x - 12, oy + w.y + ex * 60); g.rotate(-0.012); g.scale(1, 1 - ex);
      g.globalCompositeOperation = o.dark ? 'source-over' : 'multiply'; g.fillStyle = P.yellow;
      g.fillRect(-6, -s * 0.66, (w.width + 30) * p, s * 0.8); g.restore();
      w._hl = true;
    });
    g.globalCompositeOperation = o.dark ? 'source-over' : 'multiply'; g.fillStyle = o.dark ? P.blue : P.pink;
    for (const gl of glyphs) if (!gl.ghost) { g.save(); tf(gl); g.fillText(gl.ch, 8, 8); g.restore(); }
    g.globalCompositeOperation = 'source-over';
    for (const gl of glyphs) if (!gl.ghost) { g.save(); tf(gl); g.fillStyle = (o.dark && T.L[gl.wi] && HERO.test(bare(T.L[gl.wi].w)) && o.highlight !== false) ? P.navy : ink; g.fillText(gl.ch, 0, 0); g.restore(); }
    g.restore();
  }
  // a static string as a pseudo-timed word list (title, cta); each word starts at t0 + i*gap
  const pseudo = (str, t0, gap) => str.split(' ').map((w, i) => ({ w, s: t0 + i * gap, e: t0 + i * gap + gap }));

  // chip: navy pill, paper mono caps, pink overprint shadow
  function chip(g, str, x, y, p, dark) {
    if (p <= 0) return 0;
    const s = 30, tw = M.measure(g, str, { size: s, family: MONO, weight: 800, tracking: 0.06 }), w = tw + 44, h = 54;
    g.save(); g.translate(x, y + h / 2); g.scale(back(p), back(p)); g.translate(0, -h / 2);
    g.globalCompositeOperation = dark ? 'source-over' : 'multiply'; g.fillStyle = dark ? P.blue : P.pink; M.rr(g, 6, 6, w, h, 10); g.fill();
    g.globalCompositeOperation = 'source-over'; g.fillStyle = dark ? P.paper : P.navy; M.rr(g, 0, 0, w, h, 10); g.fill();
    M.text(g, str, 22, h / 2 + s * 0.36, { size: s, family: MONO, weight: 800, tracking: 0.06, color: dark ? P.navy : P.paper });
    g.restore(); return w;
  }
  // caption bar: dark-ink pill, overprint shadow, paper text, keyword in highlight ink
  // caption bar: dark-ink pill, overprint shadow, paper text, keyword in highlight ink.
  // Long text (any video) wraps to two or three balanced rows instead of shrinking past 0.85x; the pill grows upward.
  function capBar(g, str, cx, cy, p, size = 46) {
    if (p <= 0 || !str || !str.trim()) return;
    const f = { size, family: SANS, weight: 900 };
    const words = str.trim().split(/\s+/), sp = M.measure(g, ' ', f);
    const ws = words.map((w) => M.measure(g, w, f));
    const avail = W - MG * 2 - 80, padX = 34, lh = size * 1.18;
    const total = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
    let rows = [words.map((_, i) => i)];
    for (let n = 2; n <= 3 && total + padX * 2 > avail / 0.85 && words.length >= n; n++) {
      const tgt = total / n; rows = []; let cur = [], acc = 0;
      words.forEach((_, i) => { const add = (cur.length ? sp : 0) + ws[i]; if (cur.length && rows.length < n - 1 && acc + add / 2 > tgt) { rows.push(cur); cur = []; acc = 0; } acc += (cur.length ? sp : 0) + ws[i]; cur.push(i); });
      rows.push(cur);
      if (Math.max(...rows.map((r) => r.reduce((a, i) => a + ws[i], 0) + sp * (r.length - 1))) + padX * 2 <= avail / 0.85) break;
    }
    const rw = rows.map((r) => r.reduce((a, i) => a + ws[i], 0) + sp * (r.length - 1)), tw = Math.max(...rw);
    const scale = Math.min(1, avail / (tw + 68)), h = size * 1.7 + (rows.length - 1) * lh, w = tw + padX * 2;
    cy -= (rows.length - 1) * lh / 2;
    g.save(); g.translate(cx, cy + 40 * (1 - E.outCubic(p))); g.scale(M.lerp(0.8, 1, back(p)) * scale, M.lerp(0.8, 1, back(p)) * scale); g.rotate((-1.2 * (1 - cl(p)) - 0.6) * Math.PI / 180);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = P.pink; M.rr(g, -w / 2 + 8, -h / 2 + 8, w, h, 14); g.fill();
    g.globalCompositeOperation = 'source-over'; g.fillStyle = P.navy; M.rr(g, -w / 2, -h / 2, w, h, 14); g.fill();
    rows.forEach((r, ri) => {
      let x = -rw[ri] / 2; const y = size * 0.36 + (ri - (rows.length - 1) / 2) * lh;
      r.forEach((i) => { M.text(g, words[i], x, y, { ...f, color: HERO.test(bare(words[i])) ? P.yellow : P.paper }); x += ws[i] + sp; });
    });
    g.restore();
  }
  // giant halftone-filled display word (flat yellow + navy screen clipped to the glyphs + ink outline), cached
  const BIGC = {};
  function bigCv(str, size) {
    const key = str + '@' + size; if (BIGC[key]) return BIGC[key];
    const f = { size, family: FAT, weight: 400 };
    const tw = M.measure(tmpG, str, f), pad = 30, cw = Math.ceil(tw + pad * 2 + 20), ch = Math.ceil(size * 1.25 + pad * 2);
    const base = pad + size * 0.98;
    const cxs = [...str].map((_, i) => M.measure(tmpG, str.slice(0, i), f) + pad);
    const cv = mk(cw, ch, (x) => {
      M.text(x, str, pad, base, { ...f, color: P.yellow });
      x.globalCompositeOperation = 'source-atop';
      x.fillStyle = P.navy; x.beginPath();
      const st = 20, a = 45 * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), n = Math.ceil(Math.hypot(cw, ch) / st);
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
        const px = cw / 2 + i * st * ca - j * st * sa, py = ch / 2 + i * st * sa + j * st * ca;
        if (px < -st || px > cw + st || py < -st || py > ch + st) continue;
        const d = cl((py - (base - size * 0.6)) / (size * 0.75)) * 0.9; if (d < 0.07) continue;
        const r = d * st * 0.62; x.moveTo(px + r, py); x.arc(px, py, r, 0, TAU);
      }
      x.fill();
      x.globalCompositeOperation = 'source-over';
      M.text(x, str, pad, base, { ...f, noFill: true, stroke: P.navy, lineWidth: 8 });
    });
    return (BIGC[key] = { cv, cxs, base, tw, cw, ch, pad });
  }
  function bigWord(g, str, size, x, baseY, lt, out, dark) {
    const B = bigCv(str, size), n = str.length;
    for (let i = 0; i < n; i++) {
      const x0 = B.cxs[i] - (i === 0 ? B.pad : 4), x1 = i < n - 1 ? B.cxs[i + 1] - 4 : B.cw;
      const p = cl((lt - i * 0.05) / 0.36); if (p <= 0) continue;
      const dy = (1 - back(p)) * 140 + out * 90, sy = (1 - out);
      g.save(); g.translate(x - B.pad, baseY - B.base + dy);
      g.translate(0, B.base); g.scale(1, sy); g.translate(0, -B.base);
      g.globalCompositeOperation = dark ? 'source-over' : 'multiply';
      g.globalAlpha = dark ? 0.9 : 1;
      g.drawImage(B.cv, x0, 0, x1 - x0, B.ch, x0 + 12, 12, x1 - x0, B.ch); // misregistered plate
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.drawImage(B.cv, x0, 0, x1 - x0, B.ch, x0, 0, x1 - x0, B.ch);
      g.restore();
    }
    return B.tw;
  }

  // ---------- helpers ----------
  const lineIdx = (cue, t) => { let k = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.2 <= t) k = i; }); return k; };
  const cueIdx = (cue) => MAIN.indexOf(cue);
  const PROPX = 1470, PROPY = 480;
  function shakeAt(t) {
    let dx = 0, dy = 0;
    for (const [t0, a] of SHAKES) if (t >= t0 && t < t0 + 0.32) { const k = 1 - (t - t0) / 0.32; dx += a * k * k * Math.sin(t * 91 + t0); dy += a * k * k * Math.cos(t * 77 + t0 * 3); }
    return [dx, dy];
  }

  // ---------- backgrounds by section ----------
  function rays(g, cx, cy, n, rot, R, color) {
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = color; g.beginPath();
    for (let i = 0; i < n; i++) { const a = rot + i / n * TAU, w = Math.PI / n * 0.55; g.moveTo(cx + Math.cos(a - w) * 120, cy + Math.sin(a - w) * 120); g.lineTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R); g.lineTo(cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R); g.lineTo(cx + Math.cos(a + w) * 120, cy + Math.sin(a + w) * 120); }
    g.fill(); g.restore();
  }

  window.STYLE = {
    name: 'halftonedossier',
    fonts: [`900 100px "${SERIF}"`, `400 100px "${FAT}"`, `800 30px "${MONO}"`, `900 40px "${SANS}"`],
    bg(g, c) {
      const { t } = c, cue = c.cue, type = cue ? cue.type : 'title', sec = cue && cue.section;
      const dark = sec === 'bridge';
      const groove = type === 'title' || type === 'cta' || (cue && cue.hero);
      const pulse = groove ? 1 + 0.005 * c.beat : 1;
      const [dx, dy] = shakeAt(t);
      g.setTransform(pulse, 0, 0, pulse, dx + W / 2 * (1 - pulse), dy + H / 2 * (1 - pulse));
      g.fillStyle = dark ? P.night : P.paper; g.fillRect(-80, -80, W + 160, H + 160);
      const mul = dark ? 'source-over' : 'multiply';
      const L1 = (fn, color, ang = 15, step = 22) => { g.save(); g.globalCompositeOperation = 'source-over'; ht(g, fn, { step, ang, color }); g.restore(); };
      const L2 = (fn, color, ang = 75, step = 24) => { g.save(); g.globalCompositeOperation = mul; ht(g, fn, { step, ang, color }); g.restore(); };
      const dn = c.down;
      if (type === 'title' || type === 'cta') {
        const cx = type === 'cta' ? 1440 : PROPX, cy = type === 'cta' ? 800 : PROPY;
        L1(radial(cx, cy, 700 * (1 + 0.05 * dn), 1.1), P.blue);
        L2(edge(980, 1.8), P.pink);
      } else if (type === 'fact' || type === 'facts') {
        L1(edge(900 - (type === 'facts' ? 120 : 0), 1.5), P.blue);
        L2(radial(1860, 60, 720, 1.3), P.pink);
      } else if (sec === 'pre') {
        const u = c.u || 0;
        L1(edge(1050 - 330 * u, 1.4), P.blue);
        L2(edge(1180 - 330 * u, 1.6), P.pink, 75, 26);
      } else if (sec === 'chorus' || sec === 'outro') {
        const k = Math.max(0, M.lastOf(M.A.downbeats, t));
        const rot = (k + M.sp(t - (M.A.downbeats[k] || 0), 'snappy')) * (TAU / 32) * (sec === 'chorus' && CHORUS.indexOf(cue) % 2 === 1 ? -1 : 1);
        g.save(); g.beginPath(); g.rect(1060, -80, W, H + 160); g.clip(); rays(g, PROPX, PROPY, 16, rot, 1400, P.yellow); g.restore();
        L1(radial(PROPX, PROPY, 820 * (1 + 0.07 * dn), 1.0), P.blue, 15);
        L2(sec === 'outro' ? radial(PROPX, PROPY, 600 * (1 + 0.1 * c.beat), 1.2) : edge(1000, 1.7), P.pink);
      } else if (sec === 'call') {
        const bi = Math.max(0, M.beatIndex(t)), ph = bi + M.sp(t - M.beat(bi), 'snappy');
        L1((x, y) => { const d = Math.hypot(x - PROPX, y - PROPY); return (0.5 + 0.5 * Math.cos((d / 140 - ph) * TAU)) * cl(1 - d / 1100) * 1.1 * (x > 1000 ? 1 : cl((x - 700) / 300)); }, P.blue);
        L2(edge(1000, 1.8), P.pink);
      } else if (dark) {
        L1(radial(PROPX, PROPY, 780 * (1 + 0.05 * dn), 1.0), P.night2, 15);
        L2(edge(900, 1.6), P.blue, 75, 24);
      } else {
        const li = cue && cue.lines ? lineIdx(cue, t) : 0, v = (li + cueIdx(cue)) % 4;
        if (v === 0) L1(radial(PROPX, PROPY, 680, 1.1), P.blue);
        else if (v === 1) L1(edge(920, 1.5), P.blue);
        else if (v === 2) L1(ramp(220, 1080, 1000), P.blue);
        else { L1(radial(1920, 0, 760, 1.2), P.blue); L1(radial(1760, 1080, 560, 1.2), P.blue); }
        L2(v === 1 ? radial(PROPX, PROPY, 460, 1.3) : edge(1100, 1.8), P.pink);
      }
      // no main cue (before the first cue, or a gap): the case-file cover, already composed on frame 0
      if (!cue) {
        prop(g, 'folder', PROPX, PROPY, 1.05 * (1 - 0.03 * c.beat), t, 3);
        if (MAINTITLE) { const T = layLine(pseudo(MAINTITLE.replace(/\|/g, ' '), -99, 0), 1080, [210, 190, 172, 156, 140], 2, H - MG * 2 - 140); headline(g, T, MG, M.clamp(H * 0.5 - T.h / 2, MG + 20, H - MG - 20 - T.h) + T.s * 0.74, t, {}); }
      }
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c;
        const first = cue.t0 < 0.05, LT = first ? lt + 1.6 : lt;
        const out = E.inExpo(M.map(lt, dur - 0.2, dur));
        if (cue.kicker) chip(g, cue.kicker.toUpperCase(), MG, MG, cl((LT - 0.05) / 0.3) * (1 - out));
        const ps = cl((LT - 0.1) / 0.4) * (1 - out);
        prop(g, first ? 'folder' : 'magnifier', PROPX, PROPY, back(ps) * 1.05 * (1 - 0.03 * c.beat), t, first ? 3 : 8);
        const tTop = MG + (cue.kicker ? 100 : 20), tBot = cue.sub ? H - MG - 150 : H - MG - 20;
        const T = layLine(pseudo(cue.text, 0, 0.14), 1080, [210, 190, 172, 156, 140], first ? 2 : 3, tBot - tTop);
        const oy = M.clamp(Math.max(MG + 100, Math.min(H * 0.5 - T.h / 2, 660 - T.h)), tTop, tBot - T.h) + T.s * 0.74;
        headline(g, T, MG, oy, LT - 0.25, { exit: out, stagger: 0.05 });
        if (cue.sub) capBar(g, cue.sub, W / 2, H - MG - 40, cl((LT - 0.9) / 0.4) * (1 - out));
      },

      lyric(g, cue, c) {
        const { t } = c;
        const sec = cue.section, dark = sec === 'bridge', big = !!cue.hero;
        const li = lineIdx(cue, t), line = cue.lines[li], next = cue.lines[li + 1];
        const tin = line.t0 - 0.2, tout = Math.min(next ? next.t0 - 0.2 : cue.t1, line.t1 + 1.4, cue.t1);
        const ex = E.inExpo(M.map(t, tout - 0.16, tout));
        const cap = capOver(tin, tout);
        // subject slot: a prop, or a stamp on hero lines
        const st = big ? stampWordOf(line) : null;
        const pin = cl((t - tin) / 0.4), pout = E.inExpo(M.map(t, tout - 0.14, tout));
        const kind = big ? 'burst' : KINDS[(li + cueIdx(cue) * 2 + 1) % KINDS.length];
        const seed = Math.round(line.t0 * 10);
        if (t < tout) {
          const breathe = 1 - 0.035 * c.beat;
          if (!st) prop(g, kind, PROPX, PROPY, back(pin) * (1 - pout) * breathe, t, seed, dark);
          else {
            // an evidence sheet waits in the subject slot; the keyword is stamped onto it on its timestamp
            const sc = back(pin) * (1 - pout);
            sheet(g, PROPX + 40, PROPY, 640, 380, sc, ((M.hash(seed + 2) - 0.5) * 5) * Math.PI / 180, t, seed);
            if (pout < 0.5) { g.save(); g.beginPath(); g.rect(1100, 0, W, H); g.clip(); stamp(g, [{ s: st.s, size: 170 }], PROPX + 40, PROPY - 40, ((M.hash(seed) - 0.5) * 14 - 3) * Math.PI / 180, t, st.t, 560); g.restore(); }
          }
        }
        if (t >= tout) return;
        const floor = H - MG - (cap ? 200 : 40);
        const sizes = big ? [160, 146, 132, 120, 110] : [150, 138, 126, 116, 110];
        const top = MG + 40;
        const T = layLine(line.words, big ? 960 : 1040, sizes, 3, floor - top);
        const oy = M.clamp(H * 0.46 - T.h / 2, top, floor - T.h) + T.s * 0.74;
        headline(g, T, MG, oy, t, { exit: ex, dark });
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c;
        const out = E.inExpo(M.map(lt, dur - 0.2, dur));
        if (cue.kicker) chip(g, cue.kicker.toUpperCase(), MG, MG, cl((lt - 0.05) / 0.3) * (1 - out));
        const verdict = cue === VERDICT;
        let by;
        if (verdict) {
          stamp(g, [{ s: cue.big, size: 300 }], W / 2 - 120, 430, -6 * Math.PI / 180, t, cue.t0 + 0.5, 1300);
          by = 700;
        } else {
          const size = Math.min(320, M.fit(tmpG, cue.big, W - MG * 2 - 60, { family: FAT, weight: 400 }, 120, 320));
          bigWord(g, cue.big, size, MG, 250 + size * 0.86, lt - 0.05, out);
          by = 250 + size * 0.86 + 120;
        }
        const lines = M.wrap(tmpG, cue.label, 1500, { size: 74, family: SERIF, weight: 900 });
        const T = { s: 74, L: [], h: 0 };
        lines.forEach((l, r) => { let x = 0; l.split(' ').forEach((w) => { const ww = M.measure(tmpG, w, { size: 74, family: SERIF, weight: 900 }); T.L.push({ w, s: cue.t0 + 0.45 + r * 0.12, x, y: r * 84, width: ww, cx: [...w].map((_, i) => M.measure(tmpG, w.slice(0, i), { size: 74, family: SERIF, weight: 900 })) }); x += ww + 20; }); });
        headline(g, T, MG, by, t, { exit: out, stagger: 0.012, highlight: false });
        if (cue.note) capBar(g, cue.note, W / 2, H - MG - 40, cl((lt - 0.8) / 0.4) * (1 - out), 40);
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        const out = E.inExpo(M.map(lt, dur - 0.18, dur));
        if (cue.kicker) chip(g, cue.kicker.toUpperCase(), MG, MG, cl(lt / 0.25) * (1 - out));
        // 2x2 for up to four exhibits (as tuned); 3 columns for five or six, 4 beyond, so every fact fits
        const n = cue.items.length, cols = n <= 4 ? 2 : n <= 6 ? 3 : 4, nr = Math.max(n <= 2 ? 1 : 2, Math.ceil(n / cols));
        const gx = MG, gy = 190, gw = W - MG * 2, gh = H - MG - 190, cw = (gw - 40 * (cols - 1)) / cols, chh = (gh - 40 * (nr - 1)) / nr;
        const lab = { size: cols > 2 ? 26 : 30, family: MONO, weight: 800, tracking: 0.06 };
        cue.items.forEach((it, k) => {
          const ta = Math.max(it.t - 0.28, cue.t0), ts = Math.max(it.t, cue.t0 + 0.12);
          if (t < ta) return;
          const p = cl((t - ta) / 0.32);
          const x = gx + (k % cols) * (cw + 40) + cw / 2, y = gy + Math.floor(k / cols) * (chh + 40) + chh / 2;
          const rot = ((M.hash(k * 3 + 1) - 0.5) * 3) * Math.PI / 180;
          g.save(); g.translate(x, y + (1 - back(p)) * 260 + out * 80); g.rotate(rot); g.scale(1, 1 - out);
          inkShape(g, rrPts(-cw / 2, -chh / 2, cw, chh, 10), '#FBF6EC', t, 70 + k, { fn: (px, py) => cl((py - 40) / 180) * 0.45, x0: -cw / 2, y0: 40, x1: cw / 2, y1: chh / 2 });
          // file tab
          inkShape(g, [[-cw / 2 + 30, -chh / 2], [-cw / 2 + 50, -chh / 2 - 30], [-cw / 2 + 210, -chh / 2 - 30], [-cw / 2 + 230, -chh / 2]], P.yellow, t, 80 + k);
          if (it.label) {
            const ll = M.wrap(tmpG, it.label.toUpperCase(), cw - 60, lab).slice(0, 2);
            ll.forEach((l, r) => M.text(g, l, 0, chh / 2 - 40 - (ll.length - 1 - r) * lab.size * 1.15, { ...lab, color: P.navy, align: 'center' }));
          }
          g.restore();
          if (it.big) stamp(g, [{ s: it.big, size: nr > 2 ? 110 : 130 }], x, y - 30 + out * 80, ((M.hash(k * 7 + 2) - 0.5) * 14) * Math.PI / 180, t, ts, cw - 120);
        });
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        capBar(g, cue.text, W / 2, H - MG - 40, cl(lt / 0.4) * (1 - E.inExpo(M.map(lt, dur - 0.2, dur))));
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        if (cue.kicker) chip(g, cue.kicker.toUpperCase(), MG, MG, cl((lt - 0.05) / 0.3));
        const items = (cue.sub || '').split(' · ').map((x) => x.trim()).filter(Boolean);
        const text = (cue.text || '').trim() || MAINTITLE;
        if (text) {
          const src = text.split('|').map((x) => x.trim()).filter(Boolean);
          // lay rows manually: same size, one row per '|'; a row too long even at 90 px wraps (any video)
          const F = { family: SERIF, weight: 900 };
          const size = Math.min(...src.map((r) => M.fit(tmpG, r, 1700, F, 90, 150)));
          const rows = src.flatMap((r) => M.wrap(tmpG, r, 1700, { size, ...F }));
          const T = { s: size, L: [], h: rows.length * size };
          let gi = 0;
          rows.forEach((r, ri) => { let x = 0; r.split(' ').forEach((w) => { const ww = M.measure(tmpG, w, { size, ...F }); T.L.push({ w, s: cue.t0 + 0.2 + gi * 0.16, x, y: ri * size * 1.02, width: ww, cx: [...w].map((_, i) => M.measure(tmpG, w.slice(0, i), { size, ...F })) }); x += ww + size * 0.24; gi++; }); });
          const top = items.length ? Math.min(230, 700 - rows.length * size * 1.02) : Math.min(230, 560 - rows.length * size * 1.02);
          headline(g, T, MG, Math.max(MG + (cue.kicker ? 110 : 30), top) + size * 0.74, t, { stagger: 0.04 });
        }
        // the deadline stamp; without a date, the film's last fact is stamped instead, and with no facts a file folder stands in
        const sv = cue.date || ctaStampFact();
        if (sv) {
          const dm = sv.match(/^(.*?)\s+([A-Z]{3}\s+\d+.*)$/);
          const dl = dm ? [{ s: dm[1], size: 80 }, { s: dm[2], size: 130 }] : [{ s: sv, size: 100 }];
          sheet(g, 1440, 800, 720, 340, back(cl((lt - 0.6) / 0.4)), 0.03, t, 91);
          stamp(g, dl, 1440, 770, -7 * Math.PI / 180, t, cue.t0 + 1.3, 640);
        } else prop(g, 'folder', 1440, 760, back(cl((lt - 0.6) / 0.4)) * 0.85 * (1 - 0.03 * c.beat), t, 91);
        if (!items.length) return;
        const k = Math.max(0, M.lastOf(M.A.downbeats, t));
        const hl = Math.floor(k / 2) % items.length;
        const f0 = { size: 32, family: MONO, weight: 800, tracking: 0.02 }, maxTW = 1440 - 360 - MG - 56 - 30;
        const gap = Math.min(62, (H - MG - 20 - 720) / Math.max(1, items.length - 1));
        items.forEach((s, i) => {
          const ta = cue.t0 + 2.0 + i * 0.42; if (t < ta) return;
          const p = cl((t - ta) / 0.3), y = 720 + i * gap;
          g.save(); g.translate(MG, y + (1 - back(p)) * 50);
          const f = { ...f0, size: Math.max(22, Math.min(32, M.fit(g, s, maxTW, f0, 22, 32))) };
          const tw = M.measure(g, s, f);
          if (lt > 4 && i === hl) { const q = E.outExpo(cl((t - (M.A.downbeats[k - (k % 2)] || 0)) / 0.2)); g.globalCompositeOperation = 'multiply'; g.fillStyle = P.yellow; g.fillRect(44, -32, (tw + 24) * q, 46); g.globalCompositeOperation = 'source-over'; }
          g.fillStyle = P.navy; g.fillRect(0, -26, 26, 26); g.fillStyle = P.paper; g.fillRect(6, -20, 14, 14);
          if (t > ta + 0.3) { g.strokeStyle = P.red; g.lineWidth = 5; g.beginPath(); g.moveTo(3, -14); g.lineTo(12, -4); g.lineTo(28, -30); g.stroke(); }
          M.text(g, s, 56, 0, { ...f, color: P.navy });
          g.restore();
        });
      },
    },
    post(g, c) {
      const { t } = c;
      g.setTransform(1, 0, 0, 1, 0, 0);
      // dot wipe between files: a coarse grid grows to full cover and shrinks back, diagonal delay
      for (const [tw, col] of WIPES) {
        if (Math.abs(t - tw) >= 0.22) continue;
        const u = (t - tw + 0.22) / 0.44;
        g.fillStyle = col; g.beginPath();
        for (let y = 0; y <= H + 80; y += 80) for (let x = 0; x <= W + 80; x += 80) {
          const d = (x / W * 0.6 + y / H * 0.4) * 0.35, p = cl((u - d) / 0.65), r = Math.sin(p * Math.PI) * 62;
          if (r > 0.5) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
        }
        g.fill();
      }
      for (const f of FLASH) if (t >= f && t < f + 0.25) { g.fillStyle = `rgba(255,255,255,${0.5 * Math.pow(1 - (t - f) / 0.25, 2)})`; g.fillRect(0, 0, W, H); }
      g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(PAPER, 0, 0); g.restore();
      specks(g, Math.floor(c.frame / 2));
    },
  };
})();
