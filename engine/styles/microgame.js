/* STYLE: microgame — "Microgame Frenzy" (ported from Lemo-Opuscar styles/microgame, MIT, © 2026 LemoLab).
 * Home look: flat toon, thick ink outline, ONE hard-edged shadow per part (shade fill, light fill shifted
 * up-left inside a clip, ink stroke). Violet ground + beat-ratcheted sunburst, magenta stage, gold TV
 * (the frame-within-the-frame), bulb marquee, lives board, red-button podium, clock-faced host.
 * Every sung line is a microgame inside the TV drawn in a different medium, each with its own channel
 * trick, all pre-baked once into offscreen canvases: crayon (wax hatching, paper tooth knocked out),
 * ink (blurred wet washes + dry edges, vermilion dot), terminal (amber glyph art + scanlines), riso
 * (two halftone plates multiplied, misregistered), pixel (low-res buffer, nearest neighbour), blueprint
 * (line weights, dimension lines), Swiss (grid, black, one signal red).
 * Command lettering: Fredoka 700 white, ink outline, magenta drop, skewed; slams 1.6 -> 0.92 -> 1.
 * HUD: fuse with a knot per beat (spark on the knot on the beat), the hero hopping to a flag at the
 * speed-ladder frame rate, ✓ / ✗ stamps drawn as glyph paths.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const P = {
    ink: '#1a1030', mag: '#ff2e88', magD: '#c3136a', vio: '#6b2bd9', vioD: '#4a1aa6', deep: '#2a0f5c', wedge: '#3d168f', night: '#170838',
    gold: '#ffc928', goldD: '#e08a00', goldL: '#fff0a0', cream: '#fff6de', creamD: '#f0dcb0', cyan: '#1fd1d1', cyanD: '#10a0b0',
    red: '#ff3b3b', redD: '#c41f2a', green: '#3bdc5a', greenD: '#1e9e3a', white: '#ffffff', skin: '#ffc9a3', skinD: '#f0a07c',
    floor: '#3a1470', floorL: '#4c1d8a', screen: '#10082a',
  };
  const FD = 'Fredoka', PEND = '#b9b0d4';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const FAIL = /fail|break|tremb|slow|tape/i;
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');
  const BEATS = M.A.beats, DOWNS = M.A.downbeats;

  // ---------- screen geometry ----------
  const SW = 1600, SH = 842;                       // screen-local resolution (game view = 1:1)
  const S0 = { cx: 960, cy: 520, w: 760, h: 400 }; // TV screen on the home stage
  const ZG = SW / S0.w, GCY = 470;                 // game zoom, screen centre in the game view
  const tgt = (c) => (!c ? 0 : (c.type === 'title' || c.type === 'cta' || (c.type === 'lyric' && c.section === 'call')) ? 0 : 1);
  function camU(t) {
    let i = -1; for (let k = 0; k < MAIN.length; k++) if (MAIN[k].t0 <= t) i = k;
    if (i < 0) return 0;
    const cur = MAIN[i], prev = MAIN[i - 1], b = tgt(cur);
    if (!prev) return b;
    const a = tgt(prev); if (a === b || b < a) return b;
    const d = 0.25;
    return M.lerp(a, b, M.ease.inOutCubic(M.map(t, cur.t0, cur.t0 + d)));
  }
  function cam(t) {
    const u = camU(t), z = M.lerp(1, ZG, u), cy = M.lerp(S0.cy, GCY, u);
    return { u, z, cy, sx: 960 - S0.w * z / 2, sy: cy - S0.h * z / 2, k: S0.w * z / SW };
  }
  const worldTx = (g, cs) => { g.translate(960, cs.cy); g.scale(cs.z, cs.z); g.translate(-960, -S0.cy); };
  function inScreen(g, t, fn) {
    const cs = cam(t);
    g.save(); g.translate(cs.sx, cs.sy); g.scale(cs.k, cs.k);
    g.beginPath(); g.roundRect(0, 0, SW, SH, 34); g.clip();
    fn(cs);
    // glass sheen (fixed)
    g.fillStyle = 'rgba(255,255,255,0.05)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(520, 0); g.lineTo(220, SH); g.lineTo(0, SH); g.fill();
    g.restore();
  }

  // ---------- helpers ----------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); fn(x, w, h); return cv; }
  function vnoise(x, seed) { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return M.lerp(M.hash(i * 1.37 + seed * 57.3), M.hash((i + 1) * 1.37 + seed * 57.3), s); }
  const fbm = (x, seed) => vnoise(x, seed) * 0.6 + vnoise(x * 2.3, seed + 3) * 0.28 + vnoise(x * 5.1, seed + 7) * 0.12;
  // toon part: shade fill, light fill shifted up-left inside a clip (hard crescent shadow), ink stroke
  function part(g, path, fill, shade, o = {}) {
    const sh = o.sh ?? 9;
    g.save(); g.beginPath(); path(g); g.fillStyle = shade || fill; g.fill();
    if (shade) { g.save(); g.clip(); g.translate(-(o.shx ?? sh), -(o.shy ?? sh)); g.beginPath(); path(g); g.fillStyle = fill; g.fill(); g.restore(); }
    if (o.stroke !== false) { g.beginPath(); path(g); g.lineWidth = o.lw ?? 7; g.strokeStyle = o.stroke || P.ink; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
    g.restore();
  }
  const rr = (x, y, w, h, r) => (g) => g.roundRect(x, y, w, h, r);
  const circ = (x, y, r) => (g) => g.arc(x, y, r, 0, TAU);
  const ell = (x, y, rx, ry) => (g) => g.ellipse(x, y, rx, ry, 0, 0, TAU);
  const poly = (pts) => (g) => { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); };
  // command lettering: magenta drop, ink outline, fill
  function cmdText(g, str, x, y, size, o = {}) {
    g.save(); g.font = `700 ${size}px "${FD}"`; g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.miterLimit = 2;
    const lw = Math.max(8, size * (o.lwk ?? 0.13));
    if (o.drop !== false) { g.fillStyle = g.strokeStyle = o.drop || P.mag; g.lineWidth = lw; const dx = size * 0.045, dy = size * 0.075; g.strokeText(str, x + dx, y + dy); g.fillText(str, x + dx, y + dy); }
    g.strokeStyle = P.ink; g.lineWidth = lw; g.strokeText(str, x, y);
    g.fillStyle = o.fill || P.white; g.fillText(str, x, y);
    g.restore();
  }
  const slamK = (lt) => (lt < 0 ? 0 : lt < 0.1 ? M.lerp(1.6, 0.92, M.ease.outQuint(lt / 0.1)) : lt < 0.17 ? M.lerp(0.92, 1, (lt - 0.1) / 0.07) : 1);
  function burstPath(w, h, n, seed, rot = 0) {
    const r = M.rng(seed); const pts = [];
    for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU, k = i % 2 ? 0.74 + r() * 0.06 : 1.0 + r() * 0.1; pts.push([Math.cos(a) * w * 0.5 * k, Math.sin(a) * h * 0.5 * k]); }
    return poly(pts);
  }
  // rounded subtitle card (home palette) with a speaker icon
  function card(g, str, x, y, size, p = 1, o = {}) {
    if (p <= 0.01) return 0;
    const f = `600 ${size}px "${FD}"`; g.save(); g.font = f;
    const tw = g.measureText(str).width, icon = o.icon === false ? 0 : size * 1.2;
    const w = tw + size * 1.2 + icon, h = size * 1.75;
    const x0 = o.align === 'center' ? x - w / 2 : x;
    g.translate(x0 + w / 2, y + h / 2); g.scale(p, p); g.translate(-(x0 + w / 2), -(y + h / 2));
    part(g, rr(x0, y, w, h, h * 0.42), o.bg || P.white, o.shade || P.creamD, { sh: 6, lw: 6 });
    if (icon) {
      const ix = x0 + size * 0.6, iy = y + h / 2, s = size * 0.36;
      g.fillStyle = P.mag; g.strokeStyle = P.ink; g.lineWidth = 3;
      g.beginPath(); g.moveTo(ix, iy - s * 0.45); g.lineTo(ix + s * 0.5, iy - s * 0.45); g.lineTo(ix + s * 1.1, iy - s); g.lineTo(ix + s * 1.1, iy + s); g.lineTo(ix + s * 0.5, iy + s * 0.45); g.lineTo(ix, iy + s * 0.45); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.arc(ix + s * 1.3, iy, s * 0.55, -0.9, 0.9); g.lineWidth = 4; g.stroke();
    }
    g.font = f; g.fillStyle = o.fg || P.ink; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillText(str, x0 + size * 0.6 + icon, y + h / 2 + size * 0.04);
    g.restore();
    return w;
  }
  // line height: tight for plain caps (the home look), looser when lowercase descenders or accented capitals would collide
  const LOOSE = /[a-zß-ÿ]|[À-ÖØ-Þ]/;
  const lhOf = (str) => (LOOSE.test(str) ? 1.2 : 1.02);
  function wrapFit(g, paras, maxW, maxH, mx, mn = 96) {
    let best = null; const lh = lhOf(paras.join(' '));
    for (let s = mx; s >= mn; s -= 4) {
      const rows = []; for (const p of paras) rows.push(...M.wrap(g, p, maxW, { size: s, family: FD, weight: 700 }));
      const ok = rows.every((r) => M.measure(g, r, { size: s, family: FD, weight: 700 }) <= maxW) && rows.length * s * lh <= maxH;
      best = { rows, size: s, lh }; if (ok) break;
    }
    return best;
  }
  // ✓ / ✗ stamp (drawn glyphs, no words)
  function stamp(g, ok, x, y, lt, s = 1) {
    if (lt < 0) return;
    const k = lt < 0.1 ? M.lerp(2.0, 0.94, M.ease.outQuint(lt / 0.1)) : lt < 0.17 ? M.lerp(0.94, 1, (lt - 0.1) / 0.07) : 1;
    g.save(); g.translate(x, y); g.scale(s * k, s * k); g.rotate(ok ? -0.12 : 0.1);
    part(g, circ(0, 0, 78), ok ? P.green : P.red, ok ? P.greenD : P.redD, { sh: 9, lw: 9 });
    g.lineCap = 'round'; g.lineJoin = 'round';
    const path = ok ? (gg) => { gg.moveTo(-34, 2); gg.lineTo(-10, 28); gg.lineTo(36, -26); } : (gg) => { gg.moveTo(-28, -28); gg.lineTo(28, 28); gg.moveTo(28, -28); gg.lineTo(-28, 28); };
    g.beginPath(); path(g); g.strokeStyle = P.ink; g.lineWidth = 30; g.stroke();
    g.beginPath(); path(g); g.strokeStyle = P.white; g.lineWidth = 16; g.stroke();
    g.restore();
  }

  // ---------- media (pre-baked, lazy so fonts are loaded) ----------
  const MED = ['crayon', 'ink', 'term', 'riso', 'pixel', 'blue', 'swiss'];
  const CACHE = {}, SPR = {};
  const GROUND = 770, FLAGX = 1390;
  let TOOTH = null;
  function tooth() {
    if (TOOTH) return TOOTH;
    TOOTH = mk(256, 256, (x) => { const d = x.createImageData(256, 256), r = M.rng(77); for (let i = 0; i < d.data.length; i += 4) { const v = r(); d.data[i + 3] = v > 0.55 ? Math.min(255, (v - 0.55) * 520) : 0; } x.putImageData(d, 0, 0); });
    return TOOTH;
  }
  function knockTooth(cv, amt = 1) { const x = cv.getContext('2d'); x.save(); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = amt; x.fillStyle = x.createPattern(tooth(), 'repeat'); x.fillRect(0, 0, cv.width, cv.height); x.restore(); }
  function hatch(x, clip, col, seed, o = {}) {
    const r = M.rng(seed), ang = o.ang ?? -0.6, gap = o.gap ?? 9, ca = Math.cos(ang), sa = Math.sin(ang), [cx, cy] = o.c || [800, 420];
    x.save(); x.beginPath(); clip(x); x.clip();
    x.strokeStyle = col; x.lineWidth = o.lw ?? 10; x.lineCap = 'round'; x.globalAlpha = o.a ?? 0.85;
    x.beginPath();
    const R = o.R ?? 1900;
    for (let d = -R; d < R; d += gap * (0.7 + r() * 0.6)) { const px = cx - sa * d, py = cy + ca * d; x.moveTo(px - ca * R + (r() - 0.5) * 20, py - sa * R + (r() - 0.5) * 14); x.lineTo(px + ca * R, py + sa * R + (r() - 0.5) * 14); }
    x.stroke(); x.restore();
  }
  function wobble(x, path, col, lw, seed, n = 3) { const r = M.rng(seed); x.save(); x.strokeStyle = col; x.lineWidth = lw; x.lineCap = x.lineJoin = 'round'; for (let i = 0; i < n; i++) { x.save(); x.translate((r() - 0.5) * 5, (r() - 0.5) * 5); x.globalAlpha = 0.55 + r() * 0.3; x.beginPath(); path(x); x.stroke(); x.restore(); } x.restore(); }
  function ridge(x, base, amp, seed, freq, w = SW) { x.beginPath(); x.moveTo(0, SH); for (let px = 0; px <= w; px += 8) x.lineTo(px, base - fbm(px * freq, seed) * amp); x.lineTo(w, SH); x.closePath(); }
  function arrow(x, x0, y0, x1, y1, s = 14) { const a = Math.atan2(y1 - y0, x1 - x0); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); for (const [px, py, aa] of [[x0, y0, a], [x1, y1, a + Math.PI]]) { x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(aa + 0.35) * s, py + Math.sin(aa + 0.35) * s); x.lineTo(px + Math.cos(aa - 0.35) * s, py + Math.sin(aa - 0.35) * s); x.closePath(); x.fill(); } }

  const BUILD = {
    crayon() {
      const wax = mk(SW, SH, (x) => {
        hatch(x, (g) => g.rect(0, 0, SW, 600), '#8fc1ec', 3, { gap: 15, lw: 9, a: 0.42, ang: -0.5 });
        hatch(x, circ(190, 160, 88), '#ffd43b', 4, { gap: 6, lw: 9, ang: 0.4, c: [190, 160], R: 200 });
        wobble(x, (g) => g.arc(190, 160, 90, 0, TAU), '#f08c00', 6, 5);
        wobble(x, (g) => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.moveTo(190 + Math.cos(a) * 112, 160 + Math.sin(a) * 112); g.lineTo(190 + Math.cos(a) * 160, 160 + Math.sin(a) * 160); } }, '#f59f00', 7, 6, 2);
        for (const [cx, cy, s] of [[720, 120, 1], [1220, 200, 0.8]]) wobble(x, (g) => { g.arc(cx, cy, 44 * s, Math.PI * 0.9, Math.PI * 2.05); g.arc(cx + 70 * s, cy - 18 * s, 54 * s, Math.PI * 1.05, Math.PI * 2.1); g.arc(cx + 140 * s, cy + 4 * s, 40 * s, Math.PI * 1.3, Math.PI * 2.3); g.lineTo(cx - 40 * s, cy + 40 * s); g.closePath(); }, '#4dabf7', 6, 9);
        hatch(x, (g) => { g.moveTo(0, 700); g.quadraticCurveTo(500, 640, 900, 690); g.quadraticCurveTo(1300, 730, SW, 670); g.lineTo(SW, SH); g.lineTo(0, SH); }, '#51cf66', 11, { gap: 6, lw: 10, ang: -1.25 });
        hatch(x, (g) => g.rect(0, 780, SW, SH), '#2f9e44', 12, { gap: 11, lw: 8, ang: -1.4, a: 0.7 });
        // flag
        wobble(x, (g) => { g.moveTo(FLAGX, GROUND + 6); g.lineTo(FLAGX, GROUND - 190); }, '#8d5524', 9, 13);
        hatch(x, poly([[FLAGX + 4, GROUND - 190], [FLAGX + 110, GROUND - 158], [FLAGX + 4, GROUND - 126]]), '#e03131', 14, { gap: 5, lw: 8, ang: 0.3, c: [FLAGX + 50, GROUND - 160], R: 120 });
        wobble(x, poly([[FLAGX + 4, GROUND - 190], [FLAGX + 110, GROUND - 158], [FLAGX + 4, GROUND - 126]]), '#a61e1e', 5, 15);
      });
      knockTooth(wax, 1);
      return mk(SW, SH, (x) => {
        x.fillStyle = '#f6f1e3'; x.fillRect(0, 0, SW, SH);
        const r = M.rng(2); x.fillStyle = 'rgba(120,100,70,0.06)'; for (let i = 0; i < 2600; i++) x.fillRect(r() * SW, r() * SH, 1 + r() * 2, 1 + r() * 2);
        x.drawImage(wax, 0, 0);
      });
    },
    ink() {
      return mk(SW, SH, (x) => {
        x.fillStyle = '#efe7d3'; x.fillRect(0, 0, SW, SH);
        const r = M.rng(21); x.strokeStyle = 'rgba(150,130,100,0.10)'; x.lineWidth = 1;
        for (let i = 0; i < 380; i++) { const px = r() * SW, py = r() * SH, a = r() * TAU, l = 10 + r() * 40; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + 6, py + Math.sin(a) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
        // wet layers: blurred far washes, crisp near ridge with dry edge
        x.save(); x.filter = 'blur(14px)'; x.fillStyle = 'rgba(27,23,18,0.16)'; ridge(x, 520, 300, 31, 0.0028); x.fill(); x.restore();
        x.save(); x.filter = 'blur(5px)'; x.fillStyle = 'rgba(27,23,18,0.32)'; ridge(x, 640, 230, 32, 0.0042); x.fill(); x.restore();
        const gr = x.createLinearGradient(0, 560, 0, SH); gr.addColorStop(0, 'rgba(27,23,18,0.78)'); gr.addColorStop(1, 'rgba(27,23,18,0.25)');
        x.save(); x.fillStyle = gr; ridge(x, 760, 140, 33, 0.006); x.fill(); x.restore();
        x.save(); x.strokeStyle = 'rgba(27,23,18,0.9)'; x.lineWidth = 4; x.setLineDash([26, 7, 9, 5]); x.beginPath(); for (let px = 0; px <= SW; px += 8) { const y = 760 - fbm(px * 0.006, 33) * 140; px ? x.lineTo(px, y) : x.moveTo(px, y); } x.stroke(); x.restore();
        // ground: one dry brush stroke
        x.save(); x.fillStyle = 'rgba(239,231,211,0.92)'; x.fillRect(0, GROUND - 2, SW, SH); x.restore();
        const r2 = M.rng(34); for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(27,23,18,${0.5 + r2() * 0.4})`; x.fillRect(40 + r2() * 30, GROUND + 2 + k * 1.6, SW - 140 - r2() * 260, 1.3); }
        // pine strokes
        for (const [px, s] of [[220, 1], [300, 0.7], [1180, 0.85]]) { x.fillStyle = '#1b1712'; x.fillRect(px - 3, GROUND - 210 * s, 6, 210 * s); for (let k = 0; k < 6; k++) { const yy = GROUND - 200 * s + k * 30 * s, l = (30 + k * 12) * s; x.beginPath(); x.moveTo(px, yy); x.quadraticCurveTo(px - l * 0.5, yy + 4, px - l, yy + 16 * s); x.quadraticCurveTo(px - l * 0.4, yy + 10, px, yy + 8); x.quadraticCurveTo(px + l * 0.4, yy + 10, px + l, yy + 16 * s); x.quadraticCurveTo(px + l * 0.5, yy + 4, px, yy); x.fill(); } }
        // flag (brush)
        x.fillStyle = '#1b1712'; x.fillRect(FLAGX - 3, GROUND - 190, 6, 196);
        x.beginPath(); x.moveTo(FLAGX + 2, GROUND - 190); x.quadraticCurveTo(FLAGX + 60, GROUND - 176, FLAGX + 106, GROUND - 160); x.quadraticCurveTo(FLAGX + 50, GROUND - 150, FLAGX + 2, GROUND - 128); x.fill();
      });
    },
    term() {
      return mk(SW, SH, (x) => {
        x.fillStyle = '#120a02'; x.fillRect(0, 0, SW, SH);
        const fs = 36, f = `400 ${fs}px "VT323"`; x.font = f; const cw = x.measureText('M').width, ch = 38, ox = 24, oy = 46;
        const cols = Math.floor((SW - ox * 2) / cw), rows = Math.floor((SH - oy) / ch) + 1;
        const gr = Math.round((GROUND + 10 - oy) / ch), r = M.rng(41);
        const put = (c, rw, col, s) => { x.fillStyle = col; x.fillText(s, ox + c * cw, oy + rw * ch); };
        for (let c = 0; c < cols; c++) { put(c, 0, '#8a5a00', c === 0 || c === cols - 1 ? '+' : '-'); put(c, rows - 1, '#8a5a00', c === 0 || c === cols - 1 ? '+' : '-'); }
        for (let rw = 1; rw < rows - 1; rw++) { put(0, rw, '#8a5a00', '|'); put(cols - 1, rw, '#8a5a00', '|'); }
        for (let rw = 1; rw < 9; rw++) for (let c = 2; c < cols - 2; c++) if (r() < 0.035) put(c, rw, '#7a4f00', r() < 0.3 ? '*' : r() < 0.5 ? '+' : '.');
        put(cols - 9, 2, '#b37800', '( )');
        let prev = 0;
        for (let c = 1; c < cols - 1; c++) {
          const h = Math.round(2 + fbm(c * 0.09, 42) * 7), top = gr - h, slope = h - prev; prev = h;
          put(c, top, '#b37800', slope > 0 ? '/' : slope < 0 ? '\\' : (c % 3 ? '-' : '^'));
          for (let rw = top + 1; rw < gr; rw++) if ((rw + c) % 2 === 0) put(c, rw, '#5c3b00', '.');
        }
        for (let c = 1; c < cols - 1; c++) put(c, gr, '#b37800', '=');
        for (let rw = gr + 1; rw < rows - 1; rw++) for (let c = 1; c < cols - 1; c++) if ((rw * 7 + c) % 5 === 0) put(c, rw, '#4a3000', ':');
        const fc = Math.round((FLAGX - ox) / cw);
        for (let k = 1; k <= 4; k++) put(fc, gr - k, '#ffb000', '|');
        put(fc + 1, gr - 4, '#ffb000', '|>'); put(fc + 1, gr - 3, '#ffb000', '|/');
        // scanlines + tube vignette
        x.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = 0; y < SH; y += 4) x.fillRect(0, y, SW, 2);
        const v = x.createRadialGradient(SW / 2, SH / 2, SH * 0.35, SW / 2, SH / 2, SW * 0.62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); x.fillStyle = v; x.fillRect(0, 0, SW, SH);
      });
    },
    riso() {
      const pink = '#ff48b0', blue = '#3255a4';
      const plateP = mk(SW, SH, (x) => {
        M.halftone(x, 0, 0, SW, SH, 14, (px, py) => { const d = Math.hypot(px - 1180, py - 260) / 230; return d < 1 ? 0.95 : 0; }, pink);
        M.halftone(x, 0, 560, SW, SH - 560, 12, (px, py) => 0.25 + 0.5 * ((Math.floor((py - 560) / 48)) % 2), pink);
        x.fillStyle = pink; x.fillRect(0, GROUND + 4, SW, 18);
        x.fillRect(FLAGX + 4, GROUND - 190, 0, 0);
        x.beginPath(); x.moveTo(FLAGX + 4, GROUND - 190); x.lineTo(FLAGX + 110, GROUND - 158); x.lineTo(FLAGX + 4, GROUND - 126); x.fill();
      });
      const plateB = mk(SW, SH, (x) => {
        x.save(); ridge(x, 700, 260, 51, 0.0035); x.clip();
        M.halftone(x, 0, 300, SW, SH - 300, 12, (px, py) => M.clamp(0.35 + (py - 420) / 700), blue); x.restore();
        x.fillStyle = blue; for (let k = 0; k < 4; k++) x.fillRect(120 + k * 46, 90, 22, 220);
        x.beginPath(); x.arc(1180, 260, 236, 0, TAU); x.lineWidth = 6; x.strokeStyle = blue; x.stroke();
        x.fillRect(FLAGX - 4, GROUND - 192, 8, 198);
      });
      return mk(SW, SH, (x) => {
        x.fillStyle = '#f4efe4'; x.fillRect(0, 0, SW, SH);
        x.globalCompositeOperation = 'multiply';
        x.drawImage(plateP, 7, -5); x.drawImage(plateB, 0, 0);
        x.globalCompositeOperation = 'source-over';
        const r = M.rng(5); x.fillStyle = 'rgba(80,60,40,0.05)'; for (let i = 0; i < 1800; i++) x.fillRect(r() * SW, r() * SH, 1.5, 1.5);
      });
    },
    pixel() {
      const pw = 200, ph = 106;
      const small = mk(pw, ph, (x) => {
        const band = (y0, y1, c) => { x.fillStyle = c; x.fillRect(0, y0, pw, y1 - y0); };
        band(0, 34, '#2b1f6e'); band(34, 58, '#3d2f9a'); band(58, 80, '#5a48c8'); band(80, ph, '#7a66e0');
        // dither at band edges
        for (const [y, c] of [[34, '#2b1f6e'], [58, '#3d2f9a'], [80, '#5a48c8']]) { x.fillStyle = c; for (let px = 0; px < pw; px += 2) { x.fillRect(px + (y % 2), y, 1, 1); x.fillRect(px + 1 - (y % 2), y + 1, 1, 1); x.fillRect(px, y + 2, 1, 1); } }
        const r = M.rng(61); x.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) x.fillRect(Math.floor(r() * pw), Math.floor(r() * 40), 1, 1);
        x.fillStyle = '#ffe066'; x.fillRect(160, 8, 8, 8); x.fillStyle = '#2b1f6e'; x.fillRect(163, 8, 5, 5);
        for (const [cx, cy, w] of [[30, 20, 18], [110, 14, 24]]) { x.fillStyle = '#ffffff'; x.fillRect(cx, cy, w, 4); x.fillRect(cx + 3, cy - 3, w - 8, 3); x.fillStyle = '#b8b0f0'; x.fillRect(cx, cy + 4, w, 1); }
        for (let px = 0; px < pw; px++) { const h = Math.round(14 + fbm(px * 0.05, 62) * 18); x.fillStyle = '#1b6b2c'; x.fillRect(px, 96 - h, 1, 1); x.fillStyle = '#2f9e44'; x.fillRect(px, 97 - h, 1, h - 1); if ((px + h) % 4 === 0) { x.fillStyle = '#51cf66'; x.fillRect(px, 98 - h, 1, 1); } }
        for (let py = 96; py < ph; py++) for (let px = 0; px < pw; px++) { const mortar = py % 4 === 0 || ((px + (Math.floor(py / 4) % 2) * 4) % 8 === 0); x.fillStyle = py === 96 ? '#ffd8a8' : mortar ? '#6b2e10' : '#c8642a'; x.fillRect(px, py, 1, 1); }
        const fx = Math.round(FLAGX / 8); x.fillStyle = '#e9ecef'; x.fillRect(fx, 72, 1, 24); x.fillStyle = '#ffd43b'; x.fillRect(fx + 1, 72, 8, 3); x.fillRect(fx + 1, 75, 5, 2); x.fillRect(fx + 1, 77, 2, 1);
      });
      return mk(SW, SH, (x) => { x.imageSmoothingEnabled = false; x.drawImage(small, 0, 0, pw * 8, ph * 8); });
    },
    blue() {
      return mk(SW, SH, (x) => {
        x.fillStyle = '#1c4d9c'; x.fillRect(0, 0, SW, SH);
        const r = M.rng(71); for (let i = 0; i < 14; i++) { const gx = r() * SW, gy = r() * SH, rad = 120 + r() * 300, gr = x.createRadialGradient(gx, gy, 0, gx, gy, rad); gr.addColorStop(0, `rgba(${r() < 0.5 ? '255,255,255' : '0,20,60'},0.06)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, SW, SH); }
        x.strokeStyle = 'rgba(255,255,255,0.10)'; x.lineWidth = 1; x.beginPath(); for (let p = 0; p <= SW; p += 40) { x.moveTo(p + 0.5, 0); x.lineTo(p + 0.5, SH); } for (let p = 0; p <= SH; p += 40) { x.moveTo(0, p + 0.5); x.lineTo(SW, p + 0.5); } x.stroke();
        x.strokeStyle = 'rgba(255,255,255,0.22)'; x.lineWidth = 1.5; x.beginPath(); for (let p = 0; p <= SW; p += 200) { x.moveTo(p, 0); x.lineTo(p, SH); } for (let p = 0; p <= SH; p += 200) { x.moveTo(0, p); x.lineTo(SW, p); } x.stroke();
        const wl = 'rgba(255,255,255,0.8)';
        x.strokeStyle = wl; x.fillStyle = wl;
        // gear (thick), bore, centre lines (thin dash-dot), dimension line
        const gx = 1300, gy = 280, R = 150;
        x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, k = Math.floor(i / 2) % 2 ? 1 : 0.86; x.lineTo(gx + Math.cos(a) * R * k, gy + Math.sin(a) * R * k); } x.closePath(); x.stroke();
        x.beginPath(); x.arc(gx, gy, 46, 0, TAU); x.stroke();
        x.lineWidth = 1.5; x.setLineDash([28, 6, 4, 6]); x.beginPath(); x.moveTo(gx - R - 50, gy); x.lineTo(gx + R + 50, gy); x.moveTo(gx, gy - R - 50); x.lineTo(gx, gy + R + 50); x.stroke(); x.setLineDash([]);
        x.beginPath(); x.moveTo(gx - R, gy + 20); x.lineTo(gx - R, gy + R + 70); x.moveTo(gx + R, gy + 20); x.lineTo(gx + R, gy + R + 70); x.stroke();
        arrow(x, gx - R, gy + R + 56, gx + R, gy + R + 56);
        // part section with hatching
        x.lineWidth = 3; x.strokeRect(110, 120, 300, 150); x.save(); x.beginPath(); x.rect(110, 120, 120, 150); x.clip(); x.lineWidth = 1.2; x.beginPath(); for (let d = -200; d < 400; d += 14) { x.moveTo(110 + d, 270); x.lineTo(110 + d + 150, 120); } x.stroke(); x.restore();
        x.beginPath(); x.arc(320, 195, 40, 0, TAU); x.stroke();
        x.lineWidth = 1.5; arrow(x, 110, 96, 410, 96, 12); x.beginPath(); x.moveTo(110, 84); x.lineTo(110, 118); x.moveTo(410, 84); x.lineTo(410, 118); x.stroke();
        // ground (section symbol)
        x.lineWidth = 4; x.beginPath(); x.moveTo(40, GROUND + 4); x.lineTo(SW - 40, GROUND + 4); x.stroke();
        x.lineWidth = 1.5; x.beginPath(); for (let p = 40; p < SW - 40; p += 22) { x.moveTo(p, GROUND + 4); x.lineTo(p - 18, GROUND + 26); } x.stroke();
        // flag (outline)
        x.lineWidth = 3; x.beginPath(); x.moveTo(FLAGX, GROUND + 4); x.lineTo(FLAGX, GROUND - 190); x.lineTo(FLAGX + 108, GROUND - 158); x.lineTo(FLAGX, GROUND - 126); x.stroke();
      });
    },
    swiss() {
      return mk(SW, SH, (x) => {
        x.fillStyle = '#f2f0eb'; x.fillRect(0, 0, SW, SH);
        x.strokeStyle = 'rgba(0,0,0,0.07)'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i <= 12; i++) { const px = 70 + i * (SW - 140) / 12; x.moveTo(px, 0); x.lineTo(px, SH); } for (let p = 70; p < SH; p += 70) { x.moveTo(0, p); x.lineTo(SW, p); } x.stroke();
        x.fillStyle = '#111111'; x.fillRect(70, 34, SW - 140, 16);
        x.fillRect(70, 34, 16, 200);
        x.fillStyle = '#d9d5cc'; x.fillRect(70 + 9 * (SW - 140) / 12, 560, 3 * (SW - 140) / 12, 200);
        x.fillStyle = '#111111'; x.fillRect(70, 560, 3 * (SW - 140) / 12, 200);
        x.fillStyle = '#111111'; x.fillRect(70, GROUND + 2, SW - 140, 8);
        x.fillRect(FLAGX - 3, GROUND - 190, 6, 196); x.beginPath(); x.moveTo(FLAGX + 3, GROUND - 190); x.lineTo(FLAGX + 110, GROUND - 190); x.lineTo(FLAGX + 3, GROUND - 120); x.fill();
      });
    },
  };
  const media = (name) => CACHE[name] || (CACHE[name] = BUILD[name]());

  // hero: round body, party-hat cone with pompom, ONE red dot — redrawn in every medium
  const HB = { w: 200, h: 220, ax: 100, ay: 212 };
  const SPRB = {
    crayon: (x) => {
      const lay = mk(HB.w, HB.h, (y) => {
        hatch(y, circ(100, 152, 54), '#ff922b', 81, { gap: 5, lw: 7, c: [100, 152], R: 120 });
        hatch(y, poly([[60, 108], [140, 108], [100, 18]]), '#fcc419', 82, { gap: 5, lw: 7, ang: 0.6, c: [100, 70], R: 120 });
        hatch(y, circ(100, 166, 11), '#e03131', 83, { gap: 3, lw: 5, c: [100, 166], R: 30 });
        wobble(y, (g) => g.arc(100, 152, 55, 0, TAU), '#343a40', 5, 84); wobble(y, poly([[60, 108], [140, 108], [100, 18]]), '#343a40', 5, 85);
        y.fillStyle = '#212529'; y.beginPath(); y.arc(82, 140, 6, 0, TAU); y.arc(118, 140, 6, 0, TAU); y.fill();
      });
      knockTooth(lay, 0.6); x.drawImage(lay, 0, 0);
    },
    ink: (x) => {
      x.save(); x.filter = 'blur(2px)'; x.fillStyle = 'rgba(27,23,18,0.32)'; x.beginPath(); x.arc(100, 152, 54, 0, TAU); x.fill(); x.restore();
      x.strokeStyle = '#1b1712'; x.lineWidth = 7; x.setLineDash([60, 6, 30, 4]); x.beginPath(); x.arc(100, 152, 55, -1, TAU - 1); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#1b1712'; x.beginPath(); x.moveTo(58, 110); x.quadraticCurveTo(100, 100, 142, 110); x.lineTo(100, 18); x.closePath(); x.fill();
      x.beginPath(); x.arc(82, 142, 5, 0, TAU); x.arc(118, 142, 5, 0, TAU); x.fill();
      x.fillStyle = '#e0482a'; x.beginPath(); x.arc(100, 168, 12, 0, TAU); x.fill();
    },
    term: (x) => {
      x.font = '400 46px "VT323"'; x.fillStyle = '#ffb000'; const cw = x.measureText('M').width; const ox = 100 - cw * 3;
      const rows = ['  /\\  ', ' /  \\ ', '(o  o)', '(    )', ' \\__/ '];
      rows.forEach((s, i) => x.fillText(s, ox, 46 + i * 38));
      x.fillRect(ox + cw * 2.5, 46 + 3 * 38 - 32, cw, 38); x.fillStyle = '#120a02'; x.fillText('*', ox + cw * 2.5, 46 + 3 * 38);
    },
    riso: (x) => {
      const p = mk(HB.w, HB.h, (y) => { y.save(); y.beginPath(); y.arc(100, 152, 54, 0, TAU); y.clip(); M.halftone(y, 40, 92, 124, 124, 8, () => 0.95, '#ff48b0'); y.restore(); });
      const b = mk(HB.w, HB.h, (y) => { y.fillStyle = '#3255a4'; y.beginPath(); y.moveTo(60, 108); y.lineTo(140, 108); y.lineTo(100, 18); y.closePath(); y.fill(); y.beginPath(); y.arc(82, 140, 6, 0, TAU); y.arc(118, 140, 6, 0, TAU); y.arc(100, 166, 11, 0, TAU); y.fill(); y.lineWidth = 4; y.strokeStyle = '#3255a4'; y.beginPath(); y.arc(100, 152, 54, 0, TAU); y.stroke(); });
      x.globalCompositeOperation = 'multiply'; x.drawImage(p, 5, -4); x.drawImage(b, 0, 0); x.globalCompositeOperation = 'source-over';
    },
    pixel: (x) => {
      const s = mk(20, 22, (y) => {
        for (let py = 0; py < 22; py++) for (let px = 0; px < 20; px++) {
          const dx = px - 9.5, dy = py - 15, d = Math.hypot(dx, dy), inHat = py >= 2 && py < 10 && Math.abs(dx) <= (py - 2) * 0.55 + 0.5;
          let c = null;
          if (d < 6.3) c = d > 5.2 ? '#000000' : '#f08c00';
          else if (inHat) c = Math.abs(dx) > (py - 2) * 0.55 - 0.6 ? '#000000' : '#ffd43b';
          if (py === 10 && Math.abs(dx) < 4.5) c = '#000000';
          if (c) { y.fillStyle = c; y.fillRect(px, py, 1, 1); }
        }
        y.fillStyle = '#ffffff'; y.fillRect(9, 0, 2, 2); y.fillStyle = '#000000'; y.fillRect(7, 13, 1, 2); y.fillRect(12, 13, 1, 2); y.fillStyle = '#ff3b3b'; y.fillRect(9, 16, 2, 2);
      });
      x.imageSmoothingEnabled = false; x.drawImage(s, 10, 14, 180, 198);
    },
    blue: (x) => {
      x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.beginPath(); x.arc(100, 152, 54, 0, TAU); x.stroke();
      x.beginPath(); x.moveTo(60, 108); x.lineTo(140, 108); x.lineTo(100, 18); x.closePath(); x.stroke();
      x.lineWidth = 1.5; x.setLineDash([12, 4, 3, 4]); x.beginPath(); x.moveTo(30, 152); x.lineTo(170, 152); x.moveTo(100, 82); x.lineTo(100, 214); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(100, 172, 11, 0, TAU); x.fill();
      x.beginPath(); x.arc(82, 136, 5, 0, TAU); x.arc(118, 136, 5, 0, TAU); x.fill();
      x.lineWidth = 1.5; arrow(x, 176, 18, 176, 206, 10);
    },
    swiss: (x) => {
      x.fillStyle = '#e3051b'; x.beginPath(); x.arc(100, 152, 56, 0, TAU); x.fill();
      x.fillStyle = '#111111'; x.beginPath(); x.moveTo(58, 104); x.lineTo(142, 104); x.lineTo(100, 16); x.closePath(); x.fill();
      x.fillRect(78, 136, 10, 10); x.fillRect(112, 136, 10, 10);
    },
  };
  const sprite = (m) => SPR[m] || (SPR[m] = mk(HB.w, HB.h, SPRB[m]));

  // ---------- big fact text in the medium's own typography (cached per string) ----------
  const BIGC = {};
  const MFONT = { blue: ['IBM Plex Mono', 700], term: ['VT323', 400], swiss: ['Inter', 900], riso: ['Dela Gothic One', 400], pixel: ['Press Start 2P', 400], crayon: ['Permanent Marker', 400], ink: ['Dela Gothic One', 400] };
  function bigFit(g, m, str, maxW, mx) { const [f, wt] = MFONT[m]; return M.fit(g, str, maxW, { family: f, weight: wt }, 40, mx); }
  function bigText(g, m, str, cx, base, size) {
    const key = m + '|' + str + '|' + Math.round(size);
    let c = BIGC[key];
    if (!c) {
      const [f, wt] = MFONT[m]; const font = `${wt} ${Math.round(size)}px "${f}"`;
      const tw = M.measure(g, str, { size: Math.round(size), family: f, weight: wt }) + 60, th = Math.round(size * 1.5);
      const by = Math.round(size * 1.08);
      c = mk(Math.ceil(tw), th, (x) => {
        x.font = font; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const X = tw / 2;
        if (m === 'blue') { x.fillStyle = '#ffffff'; x.fillText(str, X, by); x.strokeStyle = '#ffffff'; x.fillStyle = '#ffffff'; x.lineWidth = 2; arrow(x, 30, by + size * 0.2, tw - 30, by + size * 0.2, 14); }
        else if (m === 'term') { x.fillStyle = 'rgba(255,176,0,0.35)'; x.fillText(str, X + 3, by); x.fillStyle = '#ffb000'; x.fillText(str, X, by); x.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = 0; y < th; y += 4) x.fillRect(0, y, tw, 2); }
        else if (m === 'swiss') { x.fillStyle = '#111111'; x.fillText(str, X, by); }
        else if (m === 'riso') { x.globalCompositeOperation = 'multiply'; x.fillStyle = '#ff48b0'; x.fillText(str, X + 7, by + 5); x.fillStyle = '#3255a4'; x.fillText(str, X, by); }
        else if (m === 'pixel') { const d = Math.max(4, Math.round(size / 8)); x.fillStyle = '#000000'; x.fillText(str, X + d, by + d); x.fillStyle = '#ffffff'; x.fillText(str, X, by); }
        else if (m === 'crayon') { x.fillStyle = '#c92a2a'; x.fillText(str, X, by); knockTooth(x.canvas, 0.55); }
        else { x.fillStyle = '#1b1712'; x.fillText(str, X, by); }
      });
      c.by = by; BIGC[key] = c;
    }
    g.drawImage(c, cx - c.width / 2, base - c.by);
  }

  // ---------- screen picture: medium, flip / reel / split transitions ----------
  function drawMed(g, m, t, x = 0, w = SW) {
    g.drawImage(media(m), x, 0, w, SH, x, 0, w, SH);
    // one live tick per medium, on the beat
    const bi = M.beatIndex(t);
    if (m === 'term' && bi % 2 === 0) { g.fillStyle = '#ffb000'; g.fillRect(Math.max(x, 70), 92, 18, 30); }
    if (m === 'pixel') { g.fillStyle = '#ffffff'; const r = M.rng(900 + bi); for (let i = 0; i < 6; i++) { const px = Math.floor(r() * 200) * 8, py = Math.floor(r() * 30) * 8; if (px >= x && px < x + w) g.fillRect(px - 8, py, 24, 8), g.fillRect(px, py - 8, 8, 24); } }
  }
  function flipOpen(g, t, ts, fn) {
    const p = M.clamp((t - ts) / 0.12);
    if (p >= 1) { fn(); return; }
    g.fillStyle = '#05020c'; g.fillRect(0, 0, SW, SH);
    const s = Math.max(0.03, M.ease.outBack(p));
    g.save(); g.translate(0, SH / 2); g.scale(1, s); g.translate(0, -SH / 2); fn(); g.restore();
    g.fillStyle = `rgba(255,255,255,${0.5 * (1 - p)})`; g.fillRect(0, SH / 2 - 4, SW, 8);
  }
  function reel(g, t, ts, mi) {
    const n = 4, sw = SW / n;
    for (let i = 0; i < n; i++) {
      const stop = ts + 0.06 + i * 0.07;
      g.save(); g.beginPath(); g.rect(i * sw, 0, sw, SH); g.clip();
      if (t >= stop) { const b = 36 * Math.max(0, 1 - (t - stop) / 0.09); g.translate(0, -b); drawMed(g, MED[mi % 7], t, i * sw, sw); }
      else {
        const off = (stop - t) * 6400, k = Math.floor(off / SH), y = off - k * SH;
        g.save(); g.translate(0, y - SH); drawMed(g, MED[(mi + k + 1 + i) % 7], t, i * sw, sw); g.restore();
        g.save(); g.translate(0, y); drawMed(g, MED[(mi + k + i) % 7], t, i * sw, sw); g.restore();
      }
      g.restore();
    }
    if (t < ts + 0.06 + (n - 1) * 0.07 + 0.09) { g.fillStyle = '#1a1030'; for (let i = 1; i < n; i++) g.fillRect(i * sw - 5, 0, 10, SH); }
  }

  // ---------- HUD: fuse (a knot per beat), hero ----------
  function fuse(g, a, b, t, o = {}) {
    const x0 = 90, x1 = 1470, y = 806, th = o.boss ? 16 : 11;
    const u = M.clamp((t - a) / (b - a)), sx = M.lerp(x0, x1, u);
    const Y = (px) => y + Math.sin(px * 0.02) * 3;
    g.save(); g.lineCap = 'round';
    g.strokeStyle = 'rgba(26,16,48,0.5)'; g.lineWidth = th * 0.5; g.setLineDash([6, 9]); g.beginPath(); g.moveTo(x0, Y(x0)); for (let px = x0; px <= sx; px += 12) g.lineTo(px, Y(px)); g.stroke(); g.setLineDash([]);
    const path = () => { g.beginPath(); g.moveTo(sx, Y(sx)); for (let px = sx; px <= x1; px += 10) g.lineTo(px, Y(px)); g.lineTo(x1, Y(x1)); };
    path(); g.strokeStyle = P.ink; g.lineWidth = th + 8; g.stroke();
    path(); g.strokeStyle = '#e8c17a'; g.lineWidth = th; g.stroke();
    if (o.boss) { path(); g.strokeStyle = '#a8742e'; g.lineWidth = 3; g.stroke(); }
    for (const bt of BEATS) { if (bt <= a || bt >= b) continue; const px = M.lerp(x0, x1, (bt - a) / (b - a)); if (px < sx - 1) continue; g.fillStyle = P.ink; g.beginPath(); g.arc(px, Y(px), th * 0.75 + 4, 0, TAU); g.fill(); g.fillStyle = '#c98f3c'; g.beginPath(); g.arc(px, Y(px), th * 0.75, 0, TAU); g.fill(); }
    // bomb at the end
    part(g, circ(x1 + 48, y - 6, 34), '#3a3150', '#1a1030', { sh: 6, lw: 6 });
    part(g, rr(x1 + 34, y - 52, 28, 16, 4), P.gold, P.goldD, { sh: 3, lw: 5 });
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(x1 + 36, y - 18, 7, 0, TAU); g.fill();
    if (u > 0 && u < 1) {
      const r = M.rng(Math.floor(t * 24) + 7), yy = Y(sx);
      for (let i = 0; i < 9; i++) { const ang = r() * TAU, l = 14 + r() * 24; g.strokeStyle = i % 3 ? '#ffe45c' : '#ffffff'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx + Math.cos(ang) * 6, yy + Math.sin(ang) * 6); g.lineTo(sx + Math.cos(ang) * l, yy + Math.sin(ang) * l); g.stroke(); }
      g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(sx, yy, 11, 0, TAU); g.fill(); g.fillStyle = '#ff9a1a'; g.beginPath(); g.arc(sx, yy, 6, 0, TAU); g.fill();
    }
    g.restore();
  }
  const FPS = { verse: 8, pre: 12, chorus: 30, bridge: 8, outro: 30, call: 12 };
  function heroAt(t, a, b, fps, fail) {
    const tq = Math.floor(t * fps) / fps;
    const u = M.clamp((tq - a) / (b - a));
    let x = M.lerp(170, FLAGX - 110, u), y = GROUND, rot = 0, sx = 1, sy = 1;
    const bi = M.beatIndex(tq);
    if (u > 0 && u < 1 && bi >= 0 && bi + 1 < BEATS.length) {
      const ph = (tq - BEATS[bi]) / (BEATS[bi + 1] - BEATS[bi]);
      y -= Math.sin(ph * Math.PI) * 54;
      if (ph < 0.18) { sx = 1.14; sy = 0.86; }
    }
    if (tq > b) {
      const e = tq - b;
      if (fail) { x = FLAGX - 110 + 220 * M.ease.outExpo(M.clamp(e / 0.3)); if (e > 0.25) { rot = M.clamp((e - 0.25) / 0.3) * 1.9; y = GROUND + 20 * M.clamp((e - 0.25) / 0.3); } }
      else { const ph = M.clamp(e / 0.4); y -= Math.sin(ph * Math.PI) * 80; }
    }
    return { x, y, rot, sx, sy };
  }
  function drawHero(g, m, h) {
    g.save(); g.translate(h.x, h.y); g.rotate(h.rot); g.scale(h.sx, h.sy);
    g.drawImage(sprite(m), -HB.ax, -HB.ay); g.restore();
  }

  // ---------- lyric layout ----------
  const LAYC = {};
  function lay(g, key, words, maxW, maxH, sizes) {
    if (LAYC[key]) return LAYC[key];
    const toks = words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    const acc = toks.some((w) => /[À-ÖØ-Þ]/.test(w.w));
    const tryS = (s, lh) => {
      const L = M.layoutWords(g, toks, { size: s, family: FD, weight: 700, maxW, lineH: lh, align: 'center' });
      const wd = Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x));
      return { L, s, w: wd, h: (L.rows - 1) * s * lh + s * 0.72 };
    };
    let best;
    for (const s of sizes) {
      best = tryS(s, acc ? 1.2 : 1.04);
      if (best.L.rows <= 3 && best.h <= maxH) break;
    }
    // long lines (narration, long words): keep stepping down, rows spaced apart, until the block fits the screen
    if (best.h > maxH || best.w > maxW) {
      for (let s = sizes[sizes.length - 1]; s >= 64; s -= 8) { best = tryS(s, 1.2); if (best.h <= maxH && best.w <= maxW) break; }
    }
    return (LAYC[key] = best);
  }
  function drawLine(g, line, t, cx, cy, sizes, maxW, maxH, o = {}) {
    const T = lay(g, line.text + '|' + maxW, line.words, maxW, maxH, sizes);
    const top = cy - T.h / 2 + T.s * 0.72;
    g.save(); g.translate(cx, cy); g.rotate(-0.035); g.transform(1, 0, -0.1, 1, 0, 0); g.translate(-cx, -cy);
    const out = o.out || 0;
    if (out > 0) { g.translate(cx, cy); const s = 1 + 0.3 * out; g.scale(s, s); g.translate(-cx, -cy); g.globalAlpha = 1 - out; }
    if (o.burst) for (const w of T.L) {
      const lt = t - (w.s - 0.06); if (lt < 0 || !HERO.test(bare(w.w))) continue;
      const k = M.ease.outBack(M.clamp(lt / 0.16));
      g.save(); g.translate(cx + w.x + w.width / 2, top + w.y - T.s * 0.36); g.scale(k, k);
      part(g, burstPath(w.width + 170, T.s * 1.75, 12, 3 + Math.round(w.s * 10) + M.lastOf(DOWNS, t) % 2), P.cyan, P.cyanD, { sh: 8, lw: 8 });
      g.restore();
    }
    for (const w of T.L) {
      const x = cx + w.x, y = top + w.y, lt = t - (w.s - 0.06);
      if (lt < 0) {
        g.save(); g.font = `700 ${T.s}px "${FD}"`; g.lineJoin = 'round'; g.strokeStyle = P.ink; g.lineWidth = T.s * 0.1; g.strokeText(w.w, x, y); g.fillStyle = PEND; g.fillText(w.w, x, y); g.restore();
        continue;
      }
      const k = slamK(lt), hero = o.heroWords && HERO.test(bare(w.w));
      g.save(); g.translate(x + w.width / 2, y - T.s * 0.36); g.scale(k, k); g.translate(-(x + w.width / 2), -(y - T.s * 0.36));
      cmdText(g, w.w, x, y, T.s, { fill: hero ? P.gold : P.white });
      g.restore();
    }
    g.restore();
    return T;
  }

  // global line index (for medium assignment)
  const GI = new Map(); { let n = 0; for (const c of CUES) if (c.type === 'lyric') c.lines.forEach((l) => GI.set(l, n++)); }
  const FACTMED = new Map(); { const order = ['blue', 'term', 'swiss', 'riso', 'pixel', 'crayon']; let n = 0; for (const c of CUES) if (c.type === 'fact') FACTMED.set(c, order[n++ % order.length]); }
  const LSZ = { verse: [140, 130, 120, 112], pre: [140, 130, 120, 112], chorus: [160, 150, 140, 130, 120, 112], bridge: [140, 130, 120, 112], outro: [170, 160, 150, 140, 130, 120], call: [150, 140, 130, 120] };

  // ---------- home stage (world coords) ----------
  let SUN = null, BEAM = null;
  function sunCanvas() {
    if (SUN) return SUN;
    SUN = mk(2600, 2600, (x) => { x.translate(1300, 1300); const n = 28; x.fillStyle = P.wedge; for (let i = 0; i < n; i += 2) { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 1300, i / n * TAU, (i + 1) / n * TAU); x.closePath(); x.fill(); } });
    BEAM = mk(W, H, (x) => {
      for (const [x0, x1, c] of [[140, 520, '255,120,200'], [1780, 1400, '120,220,255']]) { const gr = x.createLinearGradient(x0, 0, x1, 1000); gr.addColorStop(0, `rgba(${c},0.22)`); gr.addColorStop(1, `rgba(${c},0)`); x.fillStyle = gr; x.beginPath(); x.moveTo(x0 - 40, -20); x.lineTo(x0 + 40, -20); x.lineTo(x1 + 220, 1000); x.lineTo(x1 - 220, 1000); x.fill(); }
      const v = x.createRadialGradient(960, 480, 300, 960, 480, 1200); v.addColorStop(0, 'rgba(255,46,136,0.10)'); v.addColorStop(1, 'rgba(10,2,30,0.45)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
    });
    return SUN;
  }
  // the show's name when no title/cta kicker is up yet: timeline title, else the first kicker anywhere, else the main title
  const MQ_FALL = (() => { const k = MAIN.find((c) => c.kicker && c.kicker.trim()); const tt = MAIN.find((c) => c.type === 'title' && c.text);
    const s = (TL.title && TL.title.trim()) || (k && k.kicker.trim()) || (tt && tt.text) || ''; return s ? { kicker: s, t0: 0 } : null; })();
  function marqueeText(t) { let s = null; for (const c of MAIN) if ((c.type === 'title' || c.type === 'cta') && c.t0 <= t && c.kicker && c.kicker.trim()) s = c; return s || MQ_FALL; }
  // frames with no cue on (before the first cue, gaps): the TV still plays a game world with the hero
  const LIVE = (t) => MAIN.some((c) => c.t0 <= t && t < c.t1);
  function idleScreen(g, t) {
    if (LIVE(t)) return;
    const pre = !MAIN.length || t < MAIN[0].t0, m = pre ? 'crayon' : 'term';
    inScreen(g, t, () => { drawMed(g, m, t); drawHero(g, m, pre ? heroAt(t, t + 1, t + 2, 8, false) : heroAt(t, -2, -1, 8, false)); });
  }
  function marquee(g, t, dark) {
    const x = 960, y = 142, w = 1200, h = 150;
    part(g, rr(x - w / 2, y - h / 2, w, h, 34), P.mag, P.magD, { sh: 10, lw: 9 });
    part(g, rr(x - w / 2 + 22, y - h / 2 + 22, w - 44, h - 44, 20), P.night, null, { lw: 6 });
    const nb = 40, bi = Math.max(0, M.beatIndex(t)), W2 = w - 22, H2 = h - 22, per = 2 * (W2 + H2);
    for (let i = 0; i < nb; i++) {
      let d = i / nb * per, bx, by;
      if (d < W2) { bx = x - W2 / 2 + d; by = y - H2 / 2; } else if ((d -= W2) < H2) { bx = x + W2 / 2; by = y - H2 / 2 + d; } else if ((d -= H2) < W2) { bx = x + W2 / 2 - d; by = y + H2 / 2; } else { d -= W2; bx = x - W2 / 2; by = y + H2 / 2 - d; }
      const on = !dark && (i + bi) % 3 !== 0;
      g.fillStyle = on ? '#fff3a0' : '#7a3a2a'; g.beginPath(); g.arc(bx, by, 6, 0, TAU); g.fill();
    }
    const c = marqueeText(t); if (!c || dark) return;
    const str = c.kicker.toUpperCase(), LT = (c.t0 < 0.05 ? str.length * 0.045 + 0.1 : 0) + t - c.t0;
    const size = Math.min(52, M.fit(g, str, w - 200, { family: FD, weight: 700 }, 26, 52));
    g.save(); g.font = `700 ${size}px "${FD}"`; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const full = g.measureText(str).width; let cx0 = x - full / 2; const n = Math.floor(LT / 0.045);
    for (let i = 0; i < str.length; i++) { const ch = str[i], cw = g.measureText(ch).width, on = i < n; g.lineWidth = 9; g.strokeStyle = on ? P.ink : '#1e0c3a'; g.strokeText(ch, cx0, y + 4); g.fillStyle = on ? '#fff6c8' : '#4a2a6a'; g.fillText(ch, cx0, y + 4); cx0 += cw; }
    g.restore();
  }
  function tvBody(g) {
    const { cx, cy, w, h } = S0;
    part(g, poly([[cx - 120, cy + h / 2 + 100], [cx + 120, cy + h / 2 + 100], [cx + 170, 880], [cx - 170, 880]]), P.vio, P.vioD, { sh: 10, lw: 8 });
    part(g, rr(cx - w / 2 - 56, cy - h / 2 - 50, w + 112, h + 120, 52), P.gold, P.goldD, { sh: 14, lw: 9 });
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - w / 2 - 14, cy - h / 2 - 28); g.lineTo(cx + w / 2 - 80, cy - h / 2 - 28); g.stroke();
    g.strokeStyle = P.goldD; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 9; i++) { g.moveTo(cx - 200 + i * 22, cy + h / 2 + 30); g.lineTo(cx - 200 + i * 22, cy + h / 2 + 50); } g.stroke();
    part(g, circ(cx + 230, cy + h / 2 + 40, 15), P.red, P.redD, { sh: 3, lw: 5 }); part(g, circ(cx + 286, cy + h / 2 + 40, 15), P.cyan, P.cyanD, { sh: 3, lw: 5 });
    part(g, rr(cx - w / 2 - 14, cy - h / 2 - 14, w + 28, h + 28, 26), P.ink, null, { lw: 4 });
    g.fillStyle = P.screen; g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, 16); g.fill();
  }
  function podium(g, t, press) {
    const x = 1640, y = 1000;
    part(g, poly([[x - 130, y], [x + 130, y], [x + 100, y - 250], [x - 100, y - 250]]), P.vio, P.vioD, { sh: 10, lw: 8 });
    part(g, rr(x - 124, y - 280, 248, 44, 14), P.gold, P.goldD, { sh: 6, lw: 8 });
    part(g, rr(x - 60, y - 190, 120, 90, 18), P.gold, P.goldD, { sh: 6, lw: 6 });
    part(g, ell(x, y - 286, 96, 26), '#8a8aa0', '#5a5a70', { sh: 4, lw: 8 });
    const pr = press;
    part(g, (g2) => { g2.ellipse(x, y - 300 + pr * 14, 76, 22, 0, 0, Math.PI); g2.lineTo(x - 76, y - 336 + pr * 28); g2.ellipse(x, y - 336 + pr * 28, 76, 22, 0, Math.PI, 0); g2.closePath(); }, P.red, P.redD, { sh: 6, lw: 8 });
    part(g, ell(x, y - 336 + pr * 28, 76, 22), '#ff6a6a', P.red, { sh: 4, lw: 8 });
  }
  function lives(g, t, blink) {
    const x = 1452, y = 300;
    part(g, rr(x, y, 372, 140, 28), P.deep, P.night, { sh: 8, lw: 7 });
    for (let i = 0; i < 3; i++) {
      const cx = x + 66 + i * 120, cy = y + 74;
      if (i === 2 && blink && M.beatIndex(t) % 2) continue;
      g.strokeStyle = P.ink; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy - 44); g.lineTo(cx, cy - 58); g.stroke();
      part(g, circ(cx, cy - 62, 8), P.mag, P.magD, { sh: 2, lw: 4 });
      part(g, circ(cx, cy, 42), 'rgba(150,230,255,0.95)', '#6ab8e0', { sh: 6, lw: 6 });
      part(g, circ(cx + 2, cy + 6, 26), P.skin, P.skinD, { sh: 4, lw: 4 });
      g.fillStyle = P.ink; g.beginPath(); g.arc(cx - 7, cy + 2, 4, 0, TAU); g.arc(cx + 11, cy + 2, 4, 0, TAU); g.fill();
      g.beginPath(); g.arc(cx + 2, cy + 12, 7, 0.2, Math.PI - 0.2); g.lineWidth = 3.5; g.stroke();
    }
  }
  function host(g, t, beat) {
    const x = 300, by = 1000, bob = -14 * beat;
    // legs, suit, arm pointing to the TV
    g.lineCap = 'round';
    for (const dx of [-36, 36]) { g.strokeStyle = P.ink; g.lineWidth = 34; g.beginPath(); g.moveTo(x + dx, 900); g.lineTo(x + dx * 1.2, by - 14); g.stroke(); g.strokeStyle = P.white; g.lineWidth = 20; g.stroke(); part(g, ell(x + dx * 1.3 + 10, by - 6, 34, 16), P.white, P.creamD, { sh: 4, lw: 6 }); }
    part(g, poly([[x - 92, 740 + bob], [x + 92, 740 + bob], [x + 72, 920], [x - 72, 920]]), P.mag, P.magD, { sh: 10, lw: 8 });
    part(g, poly([[x - 26, 740 + bob], [x + 26, 740 + bob], [x, 800 + bob]]), P.white, null, { lw: 5 });
    part(g, poly([[x - 26, 760 + bob], [x, 776 + bob], [x - 26, 792 + bob]]), P.ink, null, { lw: 3 });
    part(g, poly([[x + 26, 760 + bob], [x, 776 + bob], [x + 26, 792 + bob]]), P.ink, null, { lw: 3 });
    const ax = 470, ay = 690 + bob * 0.6 - beat * 10;
    g.strokeStyle = P.ink; g.lineWidth = 36; g.beginPath(); g.moveTo(x + 80, 770 + bob); g.lineTo(ax, ay); g.stroke(); g.strokeStyle = P.mag; g.lineWidth = 22; g.stroke();
    part(g, circ(ax + 8, ay - 4, 26), P.white, P.creamD, { sh: 4, lw: 6 });
    g.strokeStyle = P.ink; g.lineWidth = 36; g.beginPath(); g.moveTo(x - 80, 770 + bob); g.lineTo(x - 110, 900); g.stroke(); g.strokeStyle = P.mag; g.lineWidth = 22; g.stroke();
    part(g, circ(x - 112, 906, 24), P.white, P.creamD, { sh: 4, lw: 6 });
    // clock head: bell, gold rim, face, hands tick one step per beat
    const hy = 600 + bob;
    part(g, rr(x - 18, hy - 150, 36, 30, 6), P.gold, P.goldD, { sh: 4, lw: 6 });
    part(g, circ(x, hy - 162, 14), P.gold, P.goldD, { sh: 3, lw: 6 });
    part(g, circ(x, hy, 118), P.gold, P.goldD, { sh: 12, lw: 9 });
    part(g, circ(x, hy, 92), P.cream, P.creamD, { sh: 8, lw: 6 });
    const bi = Math.max(0, M.beatIndex(t));
    g.strokeStyle = 'rgba(26,16,48,0.35)'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.moveTo(x + Math.cos(a) * 78, hy + Math.sin(a) * 78); g.lineTo(x + Math.cos(a) * 86, hy + Math.sin(a) * 86); } g.stroke();
    const ha = bi * TAU / 12 - Math.PI / 2; g.strokeStyle = 'rgba(26,16,48,0.3)'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, hy); g.lineTo(x + Math.cos(ha) * 70, hy + Math.sin(ha) * 70); g.stroke();
    g.fillStyle = P.ink; g.lineWidth = 7; g.strokeStyle = P.ink;
    if (beat > 0.6) { g.beginPath(); g.arc(x - 34, hy - 14, 14, Math.PI * 1.1, Math.PI * 1.9); g.moveTo(x + 48, hy - 14); g.arc(x + 34, hy - 14, 14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    else { g.beginPath(); g.ellipse(x - 34, hy - 14, 10, 16, 0, 0, TAU); g.ellipse(x + 34, hy - 14, 10, 16, 0, 0, TAU); g.fill(); }
    part(g, (gg) => { gg.moveTo(x - 52, hy + 18); gg.quadraticCurveTo(x, hy + 86, x + 52, hy + 18); gg.closePath(); }, '#8a1040', null, { lw: 7 });
    g.fillStyle = '#ff8a8a'; g.beginPath(); g.ellipse(x - 60, hy + 18, 13, 8, 0, 0, TAU); g.ellipse(x + 60, hy + 18, 13, 8, 0, 0, TAU); g.fill();
    part(g, circ(x, hy - 16, 9), P.red, P.redD, { sh: 2, lw: 4 });
  }
  function floor(g) {
    g.fillStyle = P.floor; g.fillRect(-200, 860, 2320, 400);
    g.strokeStyle = P.floorL; g.lineWidth = 3; g.globalAlpha = 0.6; g.beginPath();
    for (let i = -12; i <= 12; i++) { g.moveTo(960 + i * 60, 860); g.lineTo(960 + i * 260, 1110); } for (const yy of [905, 965, 1045]) { g.moveTo(-200, yy); g.lineTo(2120, yy); } g.stroke(); g.globalAlpha = 1;
    part(g, ell(960, 905, 820, 70), P.mag, P.magD, { sh: 10, lw: 8 });
    part(g, ell(960, 899, 760, 54), '#ff4fa0', null, { lw: 5, stroke: P.magD });
    g.strokeStyle = P.ink; g.lineWidth = 7; g.beginPath(); g.moveTo(-200, 862); g.lineTo(2120, 862); g.stroke();
  }

  // ---------- STYLE ----------
  window.STYLE = {
    name: 'microgame',
    fonts: [`700 100px "${FD}"`, `600 40px "${FD}"`, '400 40px "VT323"', '400 40px "Press Start 2P"', '700 40px "IBM Plex Mono"', '900 40px "Inter"', '400 40px "Dela Gothic One"', '400 40px "Permanent Marker"'],
    bg(g, c) {
      const { t } = c;
      const dark = false, call = c.cue && c.cue.type === 'lyric' && c.cue.section === 'call';
      g.fillStyle = dark ? '#0c0420' : P.deep; g.fillRect(0, 0, W, H);
      const cs = cam(t);
      if (cs.z > ZG - 0.02 && !dark) {
        // game view: only the TV body and the stage edges are visible; draw what is on screen
        g.save(); worldTx(g, cs); sunCanvas();
        g.save(); g.translate(960, 470); g.rotate(ratchet(t)); g.drawImage(SUN, -1300, -1300); g.restore();
        tvBody(g); g.restore();
        idleScreen(g, t);
        return;
      }
      g.save(); worldTx(g, cs);
      sunCanvas();
      if (!dark) { g.save(); g.translate(960, 470); g.rotate(ratchet(t)); g.drawImage(SUN, -1300, -1300); g.restore(); g.drawImage(BEAM, 0, 0); }
      floor(g);
      marquee(g, t, dark);
      tvBody(g);
      podium(g, t, M.pulse(t, DOWNS, 9));
      lives(g, t, dark);
      host(g, t, c.beat);
      if (call) { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(0, 0, 0, 1000); gr.addColorStop(0, 'rgba(255,240,200,0.26)'); gr.addColorStop(1, 'rgba(255,240,200,0.04)'); g.fillStyle = gr; g.beginPath(); g.moveTo(240, -20); g.lineTo(360, -20); g.lineTo(580, 1010); g.lineTo(20, 1010); g.fill(); g.restore(); }
      if (dark) {
        g.fillStyle = 'rgba(8,2,22,0.72)'; g.fillRect(-200, -200, W + 400, H + 400);
        g.save(); g.globalCompositeOperation = 'lighter';
        const gr = g.createLinearGradient(0, 0, 0, 1000); gr.addColorStop(0, 'rgba(255,240,200,0.30)'); gr.addColorStop(1, 'rgba(255,240,200,0.06)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(240, -20); g.lineTo(360, -20); g.lineTo(560, 1010); g.lineTo(40, 1010); g.fill();
        g.restore();
        g.save(); g.beginPath(); g.moveTo(240, -20); g.lineTo(360, -20); g.lineTo(560, 1010); g.lineTo(40, 1010); g.clip(); host(g, t, 0); g.restore();
      }
      g.restore();
      idleScreen(g, t);
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c;
        const first = cue.t0 < 0.05, LT = first ? lt + 1.5 : lt;
        const m = first ? 'crayon' : 'pixel';
        inScreen(g, t, () => { drawMed(g, m, t); drawHero(g, m, heroAt(t, cue.t0 - (first ? 1 : 0), cue.t1 - 0.4, 8, false)); });
        const out = M.map(lt, dur - 0.14, dur);
        const { rows, size, lh } = wrapFit(g, [cue.text || TL.title || ''], 840, 400, 170, 64);
        const cy = 470, total = rows.length * size * lh;
        g.save(); g.translate(960, cy); if (out > 0) { const s = 1 + 0.3 * out; g.scale(s, s); g.globalAlpha = 1 - out; }
        const bp = M.ease.outBack(M.clamp(LT / 0.22));
        if (bp > 0 && rows.length) {
          const bw = Math.max(...rows.map((r) => M.measure(g, r, { size, family: FD, weight: 700 }))) + 150;
          g.save(); g.rotate(-0.04); g.scale(bp, bp);
          part(g, burstPath(bw, total + 130, 16, 5 + M.lastOf(DOWNS, t) % 3), P.gold, P.goldD, { sh: 12, lw: 10 });
          g.restore();
        }
        g.rotate(-0.04); g.transform(1, 0, -0.1, 1, 0, 0);
        let y = -total / 2 + size * 0.78;
        rows.forEach((r, i) => { const k = slamK(LT - 0.12 - i * 0.12); if (k > 0) { g.save(); g.translate(0, y - size * 0.35); g.scale(k, k); cmdText(g, r, 0, size * 0.35, size, { align: 'center' }); g.restore(); } y += size * lh; });
        g.restore();
        if (cue.sub) card(g, cue.sub, 960, H - MG - 66, 34, M.ease.outBack(M.clamp((LT - 0.5) / 0.22)) * (1 - out), { align: 'center' });
      },

      lyric(g, cue, c) {
        const { t } = c;
        const sec = cue.section || 'verse', fps = FPS[sec] || 8;
        const E = (l) => Math.max(cue.t0, l.t0 - 0.15);
        let li = 0; cue.lines.forEach((l, i) => { if (E(l) <= t) li = i; });
        const line = cue.lines[li], next = cue.lines[li + 1], gi = GI.get(line);
        const ts = E(line);
        if (sec === 'call') {
          // home stage, lights cut: the line slams over the dark stage
          const out = M.map(t, cue.t1 - 0.12, cue.t1), cm = 'term';
          inScreen(g, t, () => { flipOpen(g, t, cue.t0, () => drawMed(g, cm, t)); drawHero(g, cm, heroAt(t, line.t0, line.t1, 12, false)); });
          drawLine(g, line, t, 955, 520, LSZ.call, 860, 430, { out, heroWords: true });
          return;
        }
        const fail = FAIL.test(line.text) && !cue.hero;
        const nd = sec === 'chorus' ? Math.max(0, M.lastOf(DOWNS, Math.min(t, line.t1)) - M.lastOf(DOWNS, ts)) : 0;
        const mi = gi + nd * 2;
        const m = MED[mi % 7], m2 = MED[(gi + 3) % 7];
        const swT = nd > 0 ? DOWNS[M.lastOf(DOWNS, Math.min(t, line.t1))] : ts;
        const cap = CUES.some((q) => q.type === 'caption' && q.t0 < line.t1 && q.t1 > line.t0);
        inScreen(g, t, () => {
          const pic = () => {
            if (sec === 'bridge') { drawMed(g, m, t, 0, SW / 2); drawMed(g, m2, t, SW / 2, SW / 2); g.fillStyle = P.ink; g.fillRect(SW / 2 - 6, 0, 12, SH); }
            else drawMed(g, m, t);
          };
          if ((sec === 'pre' || sec === 'outro') && nd === 0 && t < ts + 0.5) reel(g, t, ts, mi);
          else flipOpen(g, t, swT, pic);
          // hero + flag result
          const h = heroAt(t, line.t0, line.t1, fps, fail);
          const hm = sec === 'bridge' ? (h.x < SW / 2 ? m : m2) : m;
          drawHero(g, hm, h);
          fuse(g, line.t0, line.t1, t, { boss: sec === 'chorus' || sec === 'outro' });
          if (t > line.t1) stamp(g, !fail, FLAGX + 40, 600, t - line.t1, 0.9);
          // words
          const exitAt = next ? E(next) - 0.1 : cue.t1 - 0.1;
          const out = M.map(t, exitAt, exitAt + 0.1);
          if (t >= ts - 0.0) drawLine(g, line, t, SW / 2, cap ? 300 : 310, LSZ[sec] || LSZ.verse, 1380, 440, { out, heroWords: !!cue.hero || sec === 'pre' || sec === 'bridge', burst: sec === 'chorus' || sec === 'outro' });
        });
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c;
        const m = FACTMED.get(cue) || 'blue';
        inScreen(g, t, () => {
          flipOpen(g, t, cue.t0, () => drawMed(g, m, t));
          fuse(g, cue.t0, cue.t1, t, {});
          // kicker: slams in the centre, holds, shrinks to a corner tag before the number appears
          const kick = (cue.kicker || '').toUpperCase(), ks = 150, hold = 0.7, shr = 0.2;
          const kw = M.measure(g, kick, { size: ks, family: FD, weight: 700 });
          const tagS = 0.46, tagX = 70 + kw * tagS / 2, tagY = 96;
          const u = M.ease.outQuint(M.map(lt, hold, hold + shr));
          const kx = M.lerp(SW / 2, tagX, u), ky = M.lerp(400, tagY, u), sc = M.lerp(1, tagS, u) * slamK(lt);
          if (kick && sc > 0) {
            g.save(); g.translate(kx, ky); g.rotate(-0.05); g.transform(1, 0, -0.1, 1, 0, 0); g.scale(sc, sc);
            if (u < 1) { g.save(); g.scale(1 - u, 1 - u); part(g, burstPath(kw + 220, ks * 1.5, 14, 9), P.cyan, P.cyanD, { sh: 10, lw: 10 }); g.restore(); }
            cmdText(g, kick, 0, ks * 0.36, ks, { align: 'center' });
            g.restore();
          }
          const bt = lt - (hold + shr);
          if (bt >= 0) {
            const size = bigFit(g, m, cue.big, 1300, 250), k = slamK(bt);
            g.save(); g.translate(SW / 2, 330); g.scale(k, k); bigText(g, m, cue.big, 0, size * 0.35, size); g.restore();
            const lp = M.ease.outBack(M.clamp((bt - 0.2) / 0.22));
            let ls = 48, lines = cue.label ? M.wrap(g, cue.label, 1300, { size: ls, family: FD, weight: 600 }) : [];
            if (lines.length > 1) {   // one line a little smaller if it fits, else balanced rows (no orphan word on its own card)
              const o = { family: FD, weight: 600 }, f = M.fit(g, cue.label, 1340, o, 32, 48);
              if (M.measure(g, cue.label, { ...o, size: f }) <= 1340) { ls = f; lines = [cue.label]; }
              else { const n = lines.length, tot = M.measure(g, cue.label, { ...o, size: ls }); for (let w = tot / n; w <= 1300; w += 20) { const L = M.wrap(g, cue.label, w, { ...o, size: ls }); if (L.length <= n) { lines = L; break; } } }
            }
            lines.forEach((l, i) => card(g, l, SW / 2, 470 + i * 94, ls, lp, { align: 'center', icon: i === 0 }));
            if (cue.note) card(g, cue.note, SW / 2, 470 + lines.length * 94 + 8, 32, M.ease.outBack(M.clamp((bt - 0.4) / 0.22)), { align: 'center', icon: false, bg: P.gold, shade: P.goldD });
          }
          if (lt > dur - 0.7) stamp(g, true, 1440, 690, lt - (dur - 0.7), 0.8);
        });
      },

      facts(g, cue, c) {
        const { t, lt } = c;
        const meds = ['blue', 'riso', 'term', 'swiss'];
        inScreen(g, t, () => {
          g.fillStyle = P.night; g.fillRect(0, 0, SW, SH);
          fuse(g, cue.t0, cue.t1, t, { boss: true });
          // 2 columns up to four items (home layout); more items -> 3 columns, rows shrink to fit the screen
          const n = cue.items.length, cols = n <= 4 ? 2 : 3, nr = Math.max(1, Math.ceil(n / cols));
          const tw = Math.floor((SW - 140 - (cols - 1) * 20) / cols), th = Math.min(300, Math.floor((SH - 170 - (nr - 1) * 20) / nr));
          cue.items.forEach((it, k) => {
            const x = 70 + (k % cols) * (tw + 20), y = 140 + Math.floor(k / cols) * (th + 20);
            part(g, rr(x, y, tw, th, 18), '#241046', null, { lw: 6 });
            if (t < it.t) return;
            const p = M.ease.outBack(M.clamp((t - it.t) / 0.18)), m = meds[k % meds.length];
            g.save(); g.beginPath(); g.roundRect(x, y, tw, th, 18); g.clip();
            g.translate(0, y + th / 2); g.scale(1, Math.max(0.03, p)); g.translate(0, -(y + th / 2));
            g.drawImage(media(m), 120 + (k % cols) * 300, 120, tw, th, x, y, tw, th);
            const size = bigFit(g, m, it.big, tw - 100, Math.min(140, Math.round(th * 0.47)));
            bigText(g, m, it.big, x + tw / 2, y + th * 0.42 + size * 0.34, size);
            g.restore();
            g.lineWidth = 7; g.strokeStyle = P.ink; g.beginPath(); g.roundRect(x, y, tw, th, 18); g.stroke();
            if (it.label) card(g, it.label, x + tw / 2, y + th - 76, Math.min(30, M.fit(g, it.label, tw - 80, { family: FD, weight: 600 }, 20, 30)), M.ease.outBack(M.clamp((t - it.t - 0.08) / 0.18)), { align: 'center', icon: false });
          });
          if (cue.kicker) { g.save(); g.translate(70, 104); g.rotate(-0.04); g.transform(1, 0, -0.1, 1, 0, 0); const k = slamK(lt); g.scale(k, k); cmdText(g, cue.kicker.toUpperCase(), 0, 0, 56); g.restore(); }
        });
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const p = M.ease.outBack(M.clamp(lt / 0.22)) * (1 - M.ease.inExpo(M.map(lt, dur - 0.14, dur)));
        card(g, cue.text, MG, H - MG - 63, 36, p);
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        inScreen(g, t, () => { drawMed(g, 'term', t); drawHero(g, 'term', heroAt(t, cue.t0, cue.t0 + 6, 30, false)); fuse(g, cue.t0, cue.t0 + 6, t, { boss: true }); if (lt > 6) stamp(g, true, FLAGX + 40, 600, lt - 6, 1); });
        const ctaText = cue.text || TL.title || (MAIN.find((q) => q.type === 'title' && q.text) || {}).text || '';
        const { rows: lines, size, lh } = wrapFit(g, ctaText.split('|').map((s) => s.trim()).filter(Boolean), 840, 320, 150, 64);
        const bw = Math.max(...lines.map((l) => M.measure(g, l, { size, family: FD, weight: 700 }))) + 150;
        g.save(); g.translate(960, 435);
        const bp = M.ease.outBack(M.clamp((lt - 0.1) / 0.25));
        if (bp > 0 && lines.length) { g.save(); g.rotate(-0.035); g.scale(bp, bp); part(g, burstPath(bw, lines.length * size * lh + 70, 18, 21 + M.lastOf(DOWNS, t) % 3), P.gold, P.goldD, { sh: 12, lw: 10 }); g.restore(); }
        g.rotate(-0.035); g.transform(1, 0, -0.1, 1, 0, 0);
        lines.forEach((l, i) => { const k = slamK(lt - 0.18 - i * 0.14); if (k > 0) { const y = (i - (lines.length - 1) / 2) * size * lh + size * 0.36; g.save(); g.translate(0, y - size * 0.36); g.scale(k, k); cmdText(g, l, 0, size * 0.36, size, { align: 'center', fill: l.split(/\s+/).some(M.key) ? P.gold : P.white, drop: P.mag }); g.restore(); } });
        g.restore();
        if (cue.date) card(g, cue.date, 960, 668, 50, M.ease.outBack(M.clamp((lt - 0.9) / 0.25)), { align: 'center', icon: false, bg: P.gold, shade: P.goldD });
        const sub = cue.sub ? cue.sub.split(' · ') : [];
        const rows = [sub.slice(0, 2), sub.slice(2)];
        rows.forEach((row, ri) => {
          const ws = row.map((s) => M.measure(g, s, { size: 33, family: FD, weight: 600 }) + 39.6), tot = ws.reduce((a, b) => a + b, 0) + 24 * (row.length - 1);
          let x = 960 - tot / 2;
          row.forEach((s, i) => { card(g, s, x, 786 + ri * 78, 33, M.ease.outBack(M.clamp((lt - 1.3 - (ri * 2 + i) * 0.1) / 0.22)), { icon: false }); x += ws[i] + 24; });
        });
      },
    },
    post(g, c) {},
  };
  function ratchet(t) {
    const bi = M.beatIndex(t); if (bi < 0) return 0;
    const ph = M.clamp((t - BEATS[bi]) / 0.16);
    return (bi + M.ease.outQuint(ph)) * (TAU / 56);
  }
})();
