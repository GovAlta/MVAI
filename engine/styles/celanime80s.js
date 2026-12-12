/* STYLE: celanime80s — "City Lights on Tape" (ported from Lemo-Opuscar "80s Cel Anime", MIT, © 2026 LemoLab).
 * Four layers, and the contrast between them is the look:
 *  1. painted plates (airbrushed sky, glowing windows, neon tubes, wet reflections), painted once at load per
 *     colour model (night / dusk / dawn / harbour sunset) and only slid;
 *  2. cels: flat fill + hard shadow crescent + hard highlight crescent + neon rim + coloured outline, stepped on twos
 *     (12 fps): a backlit courier on a motorbike, a moon, a rooftop, the fact panels, the type itself;
 *  3. backlit light: chrome title letters, neon outlines, star glints, headlight flares;
 *  4. playback: videotape on a CRT (bloom + red-orange halation, chroma bleed, scanlines, grille, tracking noise).
 * One accent: neon magenta FF3FA4 = the video's key term (M.key: its own title words), the courier's scarf, the deadline.
 * Type: Archivo 900 italic chrome (titles, chorus), Archivo 800 italic cream with a thick ink outline (verse
 * lyrics, the tape-subtitle grammar scaled up), Archivo Narrow 600 (subtitles, labels).
 */
(function () {
  const W = 1920, H = 1080, CX = 960, MG = 96, TAU = Math.PI * 2;
  const AR = 'Archivo', AN = 'Archivo Narrow';
  const C = { ink: '#140A26', cream: '#FFF1B8', gold: '#FFD23F', mag: '#FF3FA4', magL: '#FF7CC4', cyan: '#35E7FF', pale: '#A8ECFF', line: '#3A2A6A' };
  const NEON = ['#ff3fa4', '#35e7ff', '#ffd23f', '#ff5a3c', '#b36bff', '#4dff9a'];
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const TEAM = M.keyTest;
  const DUR = TL.duration || Math.max(1, ...CUES.map((q) => q.t1 || 0));
  // the one accent in a line of display type: its longest key term (content-driven, never a word list)
  const accentOf = (parts) => { let b = -1, bl = 0; parts.forEach((p, i) => { if (M.key(p) && p.length > bl) { bl = p.length; b = i; } }); return b; };
  const CHORI = MAIN.filter((q) => q.type === 'lyric' && q.hero && q.section !== 'outro');
  const OUTRO = MAIN.filter((q) => q.type === 'lyric' && q.section === 'outro');
  // the video's own name, for a card whose cue text is empty: its title, else the main title cue, else the last fact
  const lineText = (l) => l.text || (l.words || []).map((w) => w.w).join(' ');
  const MAIN_TITLE = (TL.title || '').trim() || (MAIN.filter((q) => q.type === 'title' && q.text).sort((a, b) => b.text.length - a.text.length)[0] || {}).text
    || (MAIN.filter((q) => q.type === 'fact' && q.big).pop() || {}).big || (MAIN.filter((q) => q.lines && q.lines.length).map((q) => lineText(q.lines[0]))[0] || '').toUpperCase();
  let SCENE = '';  // the plate the bg painted this frame (set at the top of every bg call; never carried across frames)
  const f12 = (t) => Math.floor(t * 12) / 12;

  // ---------------- helpers ----------------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; if (fn) fn(cv.getContext('2d'), w, h); return cv; }
  const hx = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgba = (h, a) => { const [r, g, b] = hx(h); return `rgba(${r},${g},${b},${a})`; };
  const mix = (a, b, u) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
  function vgrad(x, X, Y, w, h, stops) { const gr = x.createLinearGradient(0, Y, 0, Y + h); stops.forEach((s) => gr.addColorStop(s[0], s[1])); x.fillStyle = gr; x.fillRect(X, Y, w, h); }
  function airbrush(x, cx, cy, rx, ry, col, a) {
    x.save(); x.translate(cx, cy); x.scale(1, ry / rx);
    const gr = x.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
    x.fillStyle = gr; x.fillRect(-rx, -rx, 2 * rx, 2 * rx); x.restore();
  }
  // Catmull-Rom path; points [x,y,1] are hard corners
  function path(pts, closed = true) {
    const p = new Path2D(), n = pts.length; if (n < 2) return p;
    const P = (i) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    p.moveTo(pts[0][0], pts[0][1]);
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), k = 1 / 6;
      let c1x = p1[0] + (p2[0] - p0[0]) * k, c1y = p1[1] + (p2[1] - p0[1]) * k, c2x = p2[0] - (p3[0] - p1[0]) * k, c2y = p2[1] - (p3[1] - p1[1]) * k;
      if (p1[2]) { c1x = p1[0] + (p2[0] - p1[0]) / 3; c1y = p1[1] + (p2[1] - p1[1]) / 3; }
      if (p2[2]) { c2x = p2[0] - (p2[0] - p1[0]) / 3; c2y = p2[1] - (p2[1] - p1[1]) / 3; }
      p.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
    }
    if (closed) p.closePath(); return p;
  }
  const poly = (pts) => path(pts.map((q) => [q[0], q[1], 1]));
  const crescent = (P, d) => { const Q = new Path2D(); Q.addPath(P); Q.addPath(P, new DOMMatrix().translate(d[0], d[1])); return Q; };
  // the cel: flat fill, hard shadow crescent, hard highlight crescent, rim light, coloured outline
  function cel(g, P, o) {
    if (o.f) { g.fillStyle = o.f; g.fill(P); }
    if (o.so || o.ho || o.rim || o.paint) {
      g.save(); g.clip(P);
      if (o.paint) o.paint(g);
      if (o.so) { g.fillStyle = o.s; g.fill(crescent(P, o.so), 'evenodd'); }
      if (o.ho) { g.fillStyle = o.h; g.fill(crescent(P, o.ho), 'evenodd'); }
      if (o.rim) { g.fillStyle = o.rim[0]; g.fill(crescent(P, o.rim[1]), 'evenodd'); }
      g.restore();
    }
    if (o.l) { g.strokeStyle = o.l; g.lineWidth = o.lw || 2.4; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(P); }
  }
  function ribbon(spine, width) {
    const n = spine.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = spine[Math.max(0, i - 1)], b = spine[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const w = width(i / (n - 1)) / 2;
      L.push([spine[i][0] - dy * w, spine[i][1] + dx * w]); R.push([spine[i][0] + dy * w, spine[i][1] - dx * w]);
    }
    return L.concat(R.reverse());
  }
  function flutter(x, y, ang, len, n, amp, waves, phase, droop = 0) {
    const pts = [], ca = Math.cos(ang), sa = Math.sin(ang);
    for (let i = 0; i < n; i++) { const u = i / (n - 1), s = u * len, off = Math.sin(u * waves * TAU - phase) * amp * Math.pow(u, 0.8) + droop * u * u; pts.push([x + ca * s - sa * off, y + sa * s + ca * off]); }
    return pts;
  }
  function loop(g, img, x, y) { const w = img.width; let xx = ((x % w) + w) % w - w; for (; xx < W; xx += w) g.drawImage(img, Math.round(xx), y); }
  function neon(x, P, col, lw = 6) {
    x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
    x.shadowColor = col; x.shadowBlur = 28; x.strokeStyle = rgba(col, 0.95); x.lineWidth = lw * 1.5; x.stroke(P);
    x.shadowBlur = 8; x.strokeStyle = mix(col, '#ffffff', 0.78); x.lineWidth = lw * 0.5; x.stroke(P); x.restore();
  }

  // ---------------- colour models (色指定): one per hour, never a filter ----------------
  const SETS = {
    night: { sky: [[0, '#03021a'], [0.5, '#0d0a36'], [0.8, '#2a0d3a'], [1, '#521650']], haze: '#ff4fa8', bld: ['#2a1f4a', '#1f2446', '#34203f', '#232a3d'], lit: 0.4, road: '#0a0616', stars: 1, cloud: null },
    dusk: { sky: [[0, '#1c1a52'], [0.42, '#5a2a6e'], [0.72, '#c0507a'], [1, '#ff9a5a']], haze: '#ff9a6a', bld: ['#3a2550', '#2c2a55', '#45284a', '#30304a'], lit: 0.3, road: '#140a20', stars: 0.25, cloud: ['#4a2a66', '#ffb27a'] },
    dawn: { sky: [[0, '#2c3a7a'], [0.5, '#7a6aa8'], [0.8, '#e88aa0'], [1, '#ffd2a0']], haze: '#ffc090', bld: ['#4a3a6a', '#3e4170', '#55406a', '#43476a'], lit: 0.14, road: '#2a2240', stars: 0, cloud: ['#8a6aa0', '#ffe0b0'] },
  };
  function skyPlate(S, seed) {
    return mk(W, H, (x) => {
      vgrad(x, 0, 0, W, H, S.sky);
      const R = M.rng(seed);
      if (S.stars) for (let i = 0; i < 260; i++) { x.fillStyle = rgba('#ffffff', (0.15 + R() * 0.6) * S.stars); const s = R() < 0.1 ? 3 : 2; x.fillRect(R() * W, R() * H * 0.7, s, s); }
      if (S.cloud) for (let i = 0; i < 9; i++) {
        const cx = R() * W, cy = 90 + R() * 420, rx = 220 + R() * 360, ry = 30 + R() * 46;
        airbrush(x, cx, cy, rx, ry, S.cloud[0], 0.75); airbrush(x, cx + rx * 0.08, cy + ry * 0.55, rx * 0.8, ry * 0.42, S.cloud[1], 0.55);
      }
      airbrush(x, W / 2, H * 0.8, W * 0.8, 260, S.haze, 0.28);
    });
  }
  // airbrushed skyline: three painted layers with haze between them; faces fall off softly, lit floors bleed light
  function farPlate(S, seed) {
    const LW = 2400, Hh = 560;
    const out = mk(LW, Hh);
    const o = out.getContext('2d');
    const R = M.rng(seed);
    const LAY = [
      { col: mix(mix(S.bld[1], S.haze, 0.42), '#000000', 0.2), hMin: 300, hVar: 200, wMin: 90, wVar: 170, blur: 3, win: 0.25, hz: 0.32 },
      { col: mix(S.bld[0], '#000000', 0.2), hMin: 220, hVar: 260, wMin: 80, wVar: 190, blur: 1.2, win: 0.7, hz: 0.24 },
      { col: mix(S.bld[2], '#000000', 0.42), hMin: 120, hVar: 200, wMin: 110, wVar: 220, blur: 0, win: 1, hz: 0.12 },
    ];
    LAY.forEach((L, li) => {
      const body = mk(LW, Hh), b = body.getContext('2d');
      const win = mk(LW, Hh), w = win.getContext('2d');
      for (let px = 0; px < LW - 40;) {
        let bw = L.wMin + R() * L.wVar; if (px + bw > LW - 40 || LW - 40 - px - bw < 60) bw = LW - px; const bh = L.hMin + R() * L.hVar, y = Hh - bh, side = Math.min(26, bw * 0.16);
        // front face: airbrushed from a dark crown into haze-lit feet
        const gr = b.createLinearGradient(0, y, 0, Hh);
        gr.addColorStop(0, mix(L.col, '#000000', 0.25)); gr.addColorStop(0.55, L.col); gr.addColorStop(1, mix(L.col, S.haze, 0.38));
        b.fillStyle = gr; b.fillRect(px, y, bw - side, bh);
        // side face, darker, with its own falloff
        const gs = b.createLinearGradient(0, y, 0, Hh);
        gs.addColorStop(0, mix(L.col, '#000000', 0.55)); gs.addColorStop(1, mix(L.col, S.haze, 0.12));
        b.fillStyle = gs; b.beginPath(); b.moveTo(px + bw - side, y); b.lineTo(px + bw, y + side * 0.5); b.lineTo(px + bw, Hh); b.lineTo(px + bw - side, Hh); b.fill();
        // soft city glow brushed up the lit edge of the face
        b.save(); b.beginPath(); b.rect(px, y, bw - side, bh); b.clip();
        airbrush(b, px, Hh, bw * 0.9, bh * 0.7, mix(S.haze, '#ffd0a0', 0.3), 0.22 + li * 0.04);
        airbrush(b, px + bw * 0.4, y, bw * 0.6, 40, mix(S.haze, '#ffffff', 0.5), 0.1);
        if (R() < 0.35) airbrush(b, px + bw * (0.2 + R() * 0.6), Hh - R() * bh * 0.4, bw * 0.7, bh * 0.45, NEON[Math.floor(R() * 5)], 0.16 + li * 0.04);
        b.restore();
        // the crown catches the sky: a thin painted rim along the top edge
        b.fillStyle = rgba(mix(S.haze, '#ffffff', 0.45), 0.18 + li * 0.08); b.fillRect(px, y, bw - side, 2);
        if (R() < 0.3) { b.fillStyle = mix(L.col, '#000000', 0.3); b.fillRect(px + bw / 2 - 3, y - 46, 6, 46); w.fillStyle = '#ff6a5a'; w.beginPath(); w.arc(px + bw / 2, y - 46, 4, 0, TAU); w.fill(); }
        // windows: lit floors in runs, warm or cool, of uneven width; most of the face stays dark
        const cw = 13 + R() * 6, rh = 18 + R() * 6, cols = Math.floor((bw - side - 14) / cw);
        for (let yy = y + 14; yy < Hh - 30; yy += rh) {
          if (R() > S.lit * 2.4 * L.win) continue;
          const c0 = Math.floor(R() * cols), run = 1 + Math.floor(R() * cols * 0.7), wc = R() < 0.72 ? '#ffd98a' : '#9fe8ff';
          for (let c = c0; c < Math.min(cols, c0 + run); c++) {
            if (R() < 0.2) continue;
            w.fillStyle = rgba(wc, 0.55 + R() * 0.4); w.fillRect(px + 8 + c * cw, yy, cw * 0.55, rh * 0.48);
          }
        }
        px += bw + R() * 26 - 6;
      }
      // window light: a wide bleed halo, a tight halo, then the cores
      if (L.blur) o.filter = `blur(${L.blur}px)`; o.drawImage(body, 0, 0); o.filter = 'none';
      o.save(); o.globalCompositeOperation = 'lighter';
      o.filter = 'blur(10px)'; o.globalAlpha = 0.9; o.drawImage(win, 0, 0);
      o.filter = 'blur(3px)'; o.globalAlpha = 0.8; o.drawImage(win, 0, 0);
      o.restore();
      o.save(); o.globalAlpha = li === 0 ? 0.45 : 0.85; if (L.blur) o.filter = `blur(${L.blur * 0.5}px)`; o.drawImage(win, 0, 0); o.restore();
      // painted haze settles between this layer and the next
      vgrad(o, 0, Hh * 0.25, LW, Hh * 0.75, [[0, rgba(S.haze, 0)], [0.7, rgba(S.haze, L.hz * 0.6)], [1, rgba(S.haze, L.hz)]]);
      body.width = win.width = 0;
    });
    // low mist along the base, brushed in soft bands
    for (let i = 0; i < 9; i++) airbrush(o, (i + 0.5) * LW / 9 + (R() - 0.5) * 120, Hh - 40, 340, 60, mix(S.haze, '#ffffff', 0.25), 0.2);
    return out;
  }
  // abstract neon glyphs (no words: only timeline text is ever shown)
  function glyph(x, kind, cx, cy, s, col) {
    const P = new Path2D();
    if (kind === 0) { P.arc(cx, cy, s * 0.42, 0, TAU); P.moveTo(cx + s * 0.14, cy); P.arc(cx, cy, s * 0.14, 0, TAU); }
    else if (kind === 1) { P.moveTo(cx - s * 0.4, cy - s * 0.3); P.lineTo(cx, cy + s * 0.1); P.lineTo(cx + s * 0.4, cy - s * 0.3); P.moveTo(cx - s * 0.4, cy + s * 0.05); P.lineTo(cx, cy + s * 0.45); P.lineTo(cx + s * 0.4, cy + s * 0.05); }
    else if (kind === 2) { P.moveTo(cx, cy - s * 0.45); P.lineTo(cx + s * 0.4, cy); P.lineTo(cx, cy + s * 0.45); P.lineTo(cx - s * 0.4, cy); P.closePath(); }
    else { for (let k = -1; k <= 1; k++) { P.moveTo(cx - s * 0.4, cy + k * s * 0.28); P.lineTo(cx + s * 0.4, cy + k * s * 0.28); } }
    neon(x, P, col, Math.max(4, s * 0.07));
  }
  function streetPlate(S, seed) {
    const LW = 2600, Hh = 840, base = Hh;
    const raw = mk(LW, Hh, (x) => {
      const R = M.rng(seed);
      for (let px = 0; px < LW;) {
        const w = Math.min(240 + R() * 320, LW - px); if (w < 140) break;
        const top = R() < 0.45 ? 120 + R() * 200 : -20;
        const hue = S.bld[Math.floor(R() * 4)];
        vgrad(x, px, top, w, base - top, [[0, mix(hue, '#000000', 0.45)], [0.7, hue], [1, mix(hue, S.haze, 0.2)]]);
        x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(px + w - 10, top, 10, base - top);
        x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(px, top, 5, base - top);
        if (top > 0) { x.fillStyle = mix(hue, '#000000', 0.6); x.fillRect(px - 6, top - 10, w + 12, 12); }
        const cols = Math.max(2, Math.floor(w / 70)), cw = w / cols;
        for (let yy = Math.max(top + 40, 30); yy < base - 260; yy += 86) for (let i = 0; i < cols; i++) {
          const wx = px + i * cw + cw * 0.2, ww = cw * 0.6, lit = R() < S.lit;
          const wc = R() < 0.7 ? '#ffd98a' : '#9fe8ff';
          if (lit) { x.save(); x.shadowColor = wc; x.shadowBlur = 16; x.fillStyle = wc; x.fillRect(wx, yy, ww, 44); x.restore(); x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(wx, yy + 30, ww, 14); }
          else { x.fillStyle = mix(hue, '#000000', 0.35); x.fillRect(wx, yy, ww, 44); }
          x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(wx, yy + 44, ww, 5);
        }
        x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 4; x.beginPath(); x.moveTo(px + w * 0.88, Math.max(0, top)); x.lineTo(px + w * 0.88, base); x.stroke();
        // shopfront: warm glass, silhouettes, awning
        const sy = base - 210, shop = ['#ffcf7a', '#ffe7b0', '#ff9f7a', '#9fdcff'][Math.floor(R() * 4)];
        x.fillStyle = mix(hue, '#000000', 0.5); x.fillRect(px + 8, sy - 20, w - 16, 230);
        x.save(); x.shadowColor = shop; x.shadowBlur = 30; vgrad(x, px + 20, sy + 10, w - 40, 190, [[0, rgba(shop, 0.95 * (0.5 + S.lit))], [1, rgba(mix(shop, '#ff6a3c', 0.4), 0.8 * (0.5 + S.lit))]]); x.restore();
        x.fillStyle = 'rgba(42,24,48,0.7)';
        for (let k = 0; k < 3; k++) { const qx = px + 40 + R() * (w - 100); if (R() < 0.5) { x.beginPath(); x.ellipse(qx, sy + 90, 14, 16, 0, 0, TAU); x.fill(); x.fillRect(qx - 20, sy + 106, 40, 94); } else x.fillRect(qx - 30, sy + 120, 60, 80); }
        x.fillStyle = 'rgba(0,0,0,0.5)'; for (let k = 1; k < 3; k++) x.fillRect(px + 20 + (w - 40) * k / 3 - 3, sy + 10, 6, 190);
        const aw = NEON[Math.floor(R() * NEON.length)];
        for (let k = 0; k < (w - 16) / 36; k++) { x.fillStyle = k % 2 ? mix(aw, '#1a1030', 0.45) : mix('#f0e8f0', '#1a1030', 0.35); x.beginPath(); x.moveTo(px + 8 + k * 36, sy - 24); x.lineTo(px + 44 + k * 36, sy - 24); x.lineTo(px + 48 + k * 36, sy + 14); x.lineTo(px + 4 + k * 36, sy + 14); x.fill(); }
        // horizontal neon sign box
        const nc = NEON[Math.floor(R() * NEON.length)], sw = Math.min(w - 40, 200 + R() * 120), sgy = sy - 110;
        x.fillStyle = '#120b1e'; x.fillRect(px + (w - sw) / 2, sgy - 42, sw, 84);
        const box = new Path2D(); box.roundRect(px + (w - sw) / 2 + 8, sgy - 34, sw - 16, 68, 8); neon(x, box, nc, 6);
        const gk = Math.floor(R() * 4); for (let k = 0; k < 3; k++) glyph(x, (gk + k) % 4, px + w / 2 + (k - 1) * 56, sgy, 46, nc);
        airbrush(x, px + w / 2, sgy, sw * 0.8, 120, nc, 0.2 * (0.6 + S.lit));
        // vertical sign
        if (R() < 0.75) {
          const vx = px + (R() < 0.5 ? 30 : w - 30), vc = NEON[Math.floor(R() * NEON.length)], n = 3 + Math.floor(R() * 3), vh = n * 72 + 40, vy = Math.max(top + 30, sgy - 70 - vh);
          x.fillStyle = '#150d22'; x.fillRect(vx - 38, vy, 76, vh); x.fillStyle = 'rgba(0,0,0,0.4)'; x.fillRect(vx + 32, vy, 6, vh);
          const b2 = new Path2D(); b2.roundRect(vx - 32, vy + 6, 64, vh - 12, 6); neon(x, b2, vc, 5);
          const k0 = Math.floor(R() * 4); for (let k = 0; k < n; k++) glyph(x, (k0 + k) % 4, vx, vy + 56 + k * 72, 44, vc);
          airbrush(x, vx, vy + vh / 2, 110, vh * 0.7, vc, 0.18 * (0.6 + S.lit));
        }
        px += w + (R() < 0.25 ? 60 + R() * 120 : 0);
      }
    });
    // light horizontal smear (~14 px) against strobing on moving plates
    const sm = mk(LW, Hh, (x) => { x.globalAlpha = 1 / 5; for (let i = 0; i < 5; i++) { const dx = (i / 4 - 0.5) * 14; x.drawImage(raw, dx, 0); x.drawImage(raw, dx + (dx < 0 ? LW : -LW), 0); } });
    raw.width = raw.height = 0; return sm;
  }
  // wet road: the street flipped, streaked, blurred, darkened, ripple bands
  function reflPlate(street, S) {
    const Hr = 240, LW = street.width;
    return mk(LW, Hr, (x) => {
      x.fillStyle = S.road; x.fillRect(0, 0, LW, Hr);
      x.save(); x.filter = 'blur(5px)';
      for (let i = 0; i < 5; i++) { x.globalAlpha = 0.36 * (1 - i / 6); x.save(); x.translate(0, i * 22); x.scale(1, -1.1); x.drawImage(street, 0, -street.height); x.restore(); }
      x.restore(); x.globalAlpha = 1;
      for (let y = 0; y < Hr; y += 6) { const a = 0.14 + 0.1 * Math.sin(y * 0.37) + 0.08 * Math.sin(y * 1.3); x.fillStyle = rgba('#0a0616', Math.max(0, a)); x.fillRect(0, y, LW, 3); }
      vgrad(x, 0, 0, LW, Hr, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(5,3,12,0.72)']]);
      x.fillStyle = rgba(mix(S.haze, '#ffffff', 0.5), 0.5); x.fillRect(0, 0, LW, 3);
    });
  }
  // rear view canyon: walls converge on a vanishing point (lamps rush in per frame)
  const VP = [960, 470];
  function canyonPlate(S, sky) {
    return mk(W, H, (x) => {
      x.drawImage(sky, 0, 0);
      const R = M.rng(77);
      for (const side of [-1, 1]) {
        const ex = side < 0 ? 0 : W, nx = VP[0] + side * 70;
        x.beginPath(); x.moveTo(ex, -40); x.lineTo(nx, VP[1] - 120); x.lineTo(nx, VP[1] + 24); x.lineTo(ex, H + 40); x.closePath();
        const gr = x.createLinearGradient(ex, 0, nx, 0); gr.addColorStop(0, mix(S.bld[side < 0 ? 0 : 2], '#000000', 0.3)); gr.addColorStop(1, mix(S.bld[1], S.haze, 0.35));
        x.fillStyle = gr; x.fill();
        x.save(); x.clip();
        // floor lines toward the VP
        x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 2;
        for (let k = 0; k < 14; k++) { const yy = -40 + k * (H + 80) / 13; x.beginPath(); x.moveTo(ex, yy); x.lineTo(nx, VP[1] - 120 + (k / 13) * 144); x.stroke(); }
        // lit windows in perspective
        for (let i = 0; i < 260; i++) {
          const u = Math.pow(R(), 1.6), k = Math.floor(R() * 13), xx = M.lerp(ex, nx, u), y0 = M.lerp(-40 + k * (H + 80) / 13, VP[1] - 120 + (k / 13) * 144, u);
          if (R() > S.lit + 0.15) continue;
          const s = (1 - u) * 26 + 2; x.fillStyle = rgba(R() < 0.7 ? '#ffd98a' : '#9fe8ff', 0.75); x.fillRect(xx, y0 + 4 * (1 - u), s * 0.8, s * 0.9);
        }
        x.restore();
      }
      x.beginPath(); x.moveTo(VP[0] - 70, VP[1] + 24); x.lineTo(VP[0] + 70, VP[1] + 24); x.lineTo(W + 300, H); x.lineTo(-300, H); x.closePath();
      const rg = x.createLinearGradient(0, VP[1], 0, H); rg.addColorStop(0, mix(S.road, S.haze, 0.3)); rg.addColorStop(1, S.road); x.fillStyle = rg; x.fill();
      airbrush(x, VP[0], VP[1], 520, 220, S.haze, 0.45);
      airbrush(x, VP[0], VP[1], 140, 80, '#ffffff', 0.35);
    });
  }
  // rooftop cel strip (2800 px, tiles): a level parapet with a row of props, each one a full cel
  // (flat fill + hard shadow crescent + hard highlight crescent + warm rim + coloured line). Scenes view
  // different stretches of it, so each skyline shot gets a different prop.
  const ROOF_W = 2800;
  function roofPlate(S) {
    return mk(ROOF_W, 360, (x) => {
      const f = mix(S.bld[0], '#000000', 0.3), s = mix(f, '#000000', 0.45), h = mix(f, S.haze, 0.45), l = mix(f, '#000000', 0.55);
      const rimC = mix(S.haze, '#ffd0a0', 0.55);
      const P = (fill) => ({ f: fill, s: mix(fill, '#000000', 0.42), h: mix(fill, '#ffffff', 0.22), l: mix(fill, '#000000', 0.6), lw: 3 });
      const metal = mix(S.bld[1], S.haze, 0.25), warm = mix(S.bld[2], '#c08a6a', 0.35), cool = mix(S.bld[3], '#7ab0c8', 0.3);
      // ---- props first (they stand behind the parapet) ----
      // 1) water tank at 520: cylinder, conical cap, hoops that follow the curve, legs with bracing, ladder
      {
        const cx = 520, w2 = 110, top = 12, bot = 168;
        for (const lx of [cx - 84, cx - 28, cx + 28, cx + 84]) cel(x, poly([[lx - 6, bot - 4], [lx + 6, bot - 4], [lx + 8, 200], [lx - 8, 200]]), { ...P(metal), so: [-4, 0] });
        x.strokeStyle = mix(metal, '#000000', 0.5); x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 84, 172); x.lineTo(cx + 84, 198); x.moveTo(cx + 84, 172); x.lineTo(cx - 84, 198); x.stroke();
        const body = path([[cx - w2, top + 30, 1], [cx + w2, top + 30, 1], [cx + w2, bot - 8], [cx + w2 - 8, bot, 1], [cx - w2 + 8, bot, 1], [cx - w2, bot - 8]]);
        cel(x, body, { ...P(warm), so: [-46, 0], ho: [16, 0], rim: [rimC, [6, 4]], paint: (q) => {
          q.strokeStyle = mix(warm, '#000000', 0.5); q.lineWidth = 4;
          for (const yy of [64, 104, 144]) { q.beginPath(); q.ellipse(cx, yy, w2 + 2, 10, 0, 0, Math.PI); q.stroke(); }
        } });
        cel(x, poly([[cx - w2 - 10, top + 32], [cx, top - 20], [cx + w2 + 10, top + 32]]), { ...P(mix(warm, '#000000', 0.15)), so: [-40, 0], ho: [10, 6], rim: [rimC, [5, 5]] });
        x.strokeStyle = mix(warm, '#000000', 0.6); x.lineWidth = 3; x.beginPath(); for (let k = 0; k < 8; k++) { x.moveTo(cx + 70, 40 + k * 18); x.lineTo(cx + 92, 40 + k * 18); } x.moveTo(cx + 70, 36); x.lineTo(cx + 70, 200); x.moveTo(cx + 92, 36); x.lineTo(cx + 92, 200); x.stroke();
      }
      // 2) stair hut with a lit door at 1180, plus two AC units
      {
        cel(x, poly([[1100, 40], [1300, 40], [1300, 200], [1100, 200]]), { ...P(cool), so: [-36, 0], ho: [10, 0], rim: [rimC, [5, 5]] });
        cel(x, poly([[1088, 28], [1312, 28], [1312, 44], [1088, 44]]), { ...P(mix(cool, '#000000', 0.25)), ho: [0, 5] });
        x.save(); x.shadowColor = '#ffd98a'; x.shadowBlur = 30; x.fillStyle = '#ffe2a0'; x.fillRect(1140, 84, 56, 116); x.restore();
        x.fillStyle = 'rgba(255,200,120,0.55)'; x.fillRect(1150, 96, 36, 48);
        airbrush(x, 1168, 190, 120, 40, '#ffd98a', 0.4);
        for (const ax of [1380, 1520]) {
          cel(x, poly([[ax, 110], [ax + 110, 110], [ax + 110, 196], [ax, 196]]), { ...P(metal), so: [-22, -10], ho: [6, 6], rim: [rimC, [4, 4]], paint: (q) => {
            q.strokeStyle = mix(metal, '#000000', 0.45); q.lineWidth = 3; q.beginPath(); for (let k = 0; k < 5; k++) { q.moveTo(ax + 64 + k * 9, 120); q.lineTo(ax + 64 + k * 9, 186); } q.stroke();
          } });
          const fan = new Path2D(); fan.arc(ax + 32, 153, 24, 0, TAU);
          cel(x, fan, { ...P(mix(metal, '#000000', 0.3)), so: [-6, -6], l: mix(metal, '#000000', 0.7), lw: 2 });
        }
      }
      // 3) satellite dish and a lattice mast with a red lamp at 2000
      {
        x.strokeStyle = mix(metal, '#000000', 0.55); x.lineWidth = 5; x.beginPath(); x.moveTo(1930, 200); x.lineTo(1990, 120); x.moveTo(2050, 200); x.lineTo(1990, 120); x.stroke();
        const dish = new Path2D(); dish.ellipse(1990, 96, 74, 50, -0.5, 0, TAU);
        cel(x, dish, { ...P(mix(metal, '#ffffff', 0.25)), so: [-22, -8], ho: [10, 8], rim: [rimC, [5, 4]] });
        x.strokeStyle = l; x.lineWidth = 4; x.beginPath(); x.moveTo(1990, 96); x.lineTo(2040, 50); x.stroke();
        x.strokeStyle = mix(metal, '#000000', 0.5); x.lineWidth = 5; x.beginPath(); x.moveTo(2250, 200); x.lineTo(2270, -40); x.lineTo(2290, 200); for (let k = 0; k < 7; k++) { x.moveTo(2252 + k * 2.4, 190 - k * 34); x.lineTo(2288 - k * 2.4, 170 - k * 34); } x.stroke();
        airbrush(x, 2270, -36, 30, 30, '#ff4040', 0.9); x.fillStyle = '#ffb0a0'; x.beginPath(); x.arc(2270, -36, 5, 0, TAU); x.fill();
      }
      // 4) a billboard frame seen from behind (struts only, no words) at 2560
      {
        cel(x, poly([[2440, 20], [2700, 20], [2700, 120], [2440, 120]]), { ...P(mix(S.bld[0], '#000000', 0.25)), so: [0, -14], ho: [0, 6], rim: [rimC, [5, 5]], paint: (q) => { q.strokeStyle = mix(S.bld[0], '#000000', 0.55); q.lineWidth = 3; q.beginPath(); for (let k = 1; k < 8; k++) { q.moveTo(2440 + k * 32.5, 20); q.lineTo(2440 + k * 32.5, 120); } q.moveTo(2440, 70); q.lineTo(2700, 70); q.stroke(); } });
        x.strokeStyle = mix(metal, '#000000', 0.5); x.lineWidth = 6; x.beginPath(); for (const bx of [2480, 2660]) { x.moveTo(bx, 120); x.lineTo(bx, 200); } x.moveTo(2480, 130); x.lineTo(2660, 196); x.stroke();
        airbrush(x, 2570, -10, 220, 40, mix(S.haze, '#ffffff', 0.4), 0.35);
      }
      // ---- the parapet: a level slab with posts and a capping rail ----
      cel(x, poly([[-10, 186], [ROOF_W + 10, 186], [ROOF_W + 10, 360], [-10, 360]]), { f, s, so: [0, -12], h, ho: [0, 8], l, lw: 3 });
      for (let i = 0; i < 38; i++) { const px = 30 + i * 74; cel(x, poly([[px, 130], [px + 9, 130], [px + 9, 188], [px, 188]]), { f, l, lw: 2 }); }
      cel(x, poly([[-10, 124], [ROOF_W + 10, 124], [ROOF_W + 10, 136], [-10, 136]]), { f, h, ho: [0, 4], rim: [rimC, [0, 3]], l, lw: 2 });
      // the slab catches the city glow at its lip
      airbrush(x, ROOF_W / 2, 196, ROOF_W * 0.6, 24, S.haze, 0.25);
    });
  }
  // harbour at sunset: a painted still for the bridge
  const HARB = mk(Math.round(W * 1.35), H, (x, w) => {
    vgrad(x, 0, 0, w, 640, [[0, '#1e1a5a'], [0.45, '#7a3a7e'], [0.8, '#ff7a6a'], [1, '#ffd28a']]);
    const R = M.rng(5);
    for (let i = 0; i < 10; i++) { const cx = R() * w, cy = 80 + R() * 380, rx = 240 + R() * 380, ry = 26 + R() * 40; airbrush(x, cx, cy, rx, ry, '#5a2a70', 0.8); airbrush(x, cx, cy + ry * 0.6, rx * 0.8, ry * 0.4, '#ffc08a', 0.65); }
    airbrush(x, w * 0.55, 600, 260, 260, '#ffe0a0', 0.9);
    x.fillStyle = '#fff2c8'; x.beginPath(); x.arc(w * 0.55, 640, 120, Math.PI, TAU); x.fill();
    x.fillStyle = 'rgba(255,122,106,0.85)'; for (let k = 0; k < 4; k++) x.fillRect(w * 0.55 - 130, 600 + k * 11, 260, 3 + k);
    // headland + lighthouse
    x.fillStyle = '#2a1640'; x.beginPath(); x.moveTo(0, 640); x.lineTo(0, 520); x.lineTo(180, 540); x.lineTo(380, 590); x.lineTo(520, 640); x.closePath(); x.fill();
    x.fillStyle = '#2a1640'; x.fillRect(196, 440, 30, 104); x.fillStyle = '#ffe9a0'; x.fillRect(193, 424, 36, 20);
    x.fillStyle = '#2a1640'; x.beginPath(); x.moveTo(w, 640); x.lineTo(w, 560); x.lineTo(w - 380, 600); x.lineTo(w - 600, 640); x.fill();
    // sea with streaked reflection
    vgrad(x, 0, 640, w, H - 640, [[0, '#3a2a6a'], [1, '#0e0a2a']]);
    for (let y = 646; y < H; y += 7) { const k = (y - 640) / (H - 640), hw = 160 + k * 360 + R() * 80; x.fillStyle = rgba('#ffc890', 0.55 * (1 - k * 0.7)); x.fillRect(w * 0.55 - hw / 2 + (R() - 0.5) * 60, y, hw, 3); }
    for (let y = 650; y < H; y += 9) { x.fillStyle = 'rgba(255,170,150,0.08)'; x.fillRect(R() * w, y, 80 + R() * 200, 2); }
  });
  const PL = {};
  for (const [k, S] of Object.entries(SETS)) {
    const sky = skyPlate(S, 11 + k.length), street = streetPlate(S, k === 'dawn' ? 3 : k === 'dusk' ? 8 : 3);
    PL[k] = { sky, far: farPlate(S, 9), street, refl: reflPlate(street, S), canyon: canyonPlate(S, sky), roof: roofPlate(S) };
  }
  // insert plate for facts: the night street painted again out of focus (the camera racks to the panel),
  // with the neon halating through the rain haze. Painted once at load.
  const FOCUS = mk(PL.night.street.width, H, (x, w) => {
    x.drawImage(PL.night.sky, 0, 0, w, H);
    x.filter = 'blur(14px)'; x.drawImage(PL.night.street, 0, 40); x.drawImage(PL.night.refl, 0, 880); x.filter = 'none';
    const R = M.rng(41);
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) airbrush(x, R() * w, 160 + R() * 560, 120 + R() * 160, 80 + R() * 120, NEON[Math.floor(R() * NEON.length)], 0.12);
    x.restore();
    vgrad(x, 0, 0, w, H, [[0, 'rgba(6,3,20,0.55)'], [0.5, 'rgba(6,3,20,0.15)'], [1, 'rgba(6,3,20,0.6)']]);
  });
  // CRT layers, cached
  const SCANT = mk(6, 3, (x) => { x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(0, 2, 6, 1); });
  const SCANV = mk(W, H, (x) => { x.fillStyle = x.createPattern(SCANT, 'repeat'); x.fillRect(0, 0, W, H); const r = x.createRadialGradient(CX, H / 2, H * 0.42, CX, H / 2, W * 0.62); r.addColorStop(0, 'rgba(6,2,16,0)'); r.addColorStop(1, 'rgba(6,2,16,0.6)'); x.fillStyle = r; x.fillRect(0, 0, W, H); });
  const BL = mk(240, 135), bl = BL.getContext('2d');
  const BL2 = mk(80, 45), bl2 = BL2.getContext('2d');
  const CH = mk(480, 270), ch = CH.getContext('2d');
  const TXT = mk(W, H), tx = TXT.getContext('2d');

  // ---------------- cels ----------------
  function moon(g, x, y, r, warm) {
    airbrush(g, x, y, r * 3.2, r * 3.2, warm ? '#ffb070' : '#bfe6ff', 0.25);
    const P = new Path2D(); P.arc(x, y, r, 0, TAU);
    cel(g, P, { f: warm ? '#ffe2a8' : '#fff2c8', s: warm ? '#f0a070' : '#d9c39a', so: [-r * 0.28, r * 0.12], h: '#ffffff', ho: [r * 0.12, r * 0.1], l: warm ? '#c06a50' : '#a88a6a', lw: 3 });
    g.fillStyle = 'rgba(160,130,110,0.35)'; g.beginPath(); g.arc(x + r * 0.25, y - r * 0.2, r * 0.18, 0, TAU); g.arc(x - r * 0.1, y + r * 0.35, r * 0.12, 0, TAU); g.fill();
  }
  // the courier: a full colour-model cel (blue riding suit, white-teal bike, gold wheels, magenta scarf),
  // lit by the street (colour model multiplied per hour) and rimmed warm from behind. Drawn on twos.
  const RBASE = {
    skin: { f: '#ffd9c4', s: '#e2a395', h: '#fff1e8', l: '#6a2e3a' },
    hair: { f: '#4a3472', s: '#2d1e4e', h: '#8f74cc', l: '#24124a' },
    jacket: { f: '#2f6fe2', s: '#1d45a2', h: '#86b6ff', l: '#112459' },
    stripe: { f: '#f4f6fb', s: '#b7c0d9', l: '#44506e' },
    pants: { f: '#363c5c', s: '#20243c', h: '#5b6490', l: '#0d0f2a' },
    boot: { f: '#48424f', s: '#2a2632', h: '#80798f', l: '#16102a' },
    glove: { f: '#3e3a4a', s: '#26232f', h: '#7a7690', l: '#100e26' },
    cuff: { f: '#22c3b2', s: '#138578', h: '#9ff5ea', l: '#0b3d38' },
    phones: { f: '#2b2d40', s: '#181a26', h: '#6a6e90', l: '#08091f' },
    white: { f: '#f3f6fc', s: '#a9b3cd', h: '#ffffff', l: '#39456a' },
    teal: { f: '#1fc4b2', s: '#12857c', h: '#8ff5e8', l: '#0b3e3a' },
    dark: { f: '#2b2d40', s: '#181a26', h: '#50546e', l: '#0a0a24' },
    chrome: { f: '#dfe7f3', s: '#646f90', h: '#ffffff', l: '#2b3350' },
    gold: { f: '#e2b24e', s: '#9a6c28', h: '#fff0b0', l: '#4d3210' },
    tire: { f: '#23232f', s: '#15151c', h: '#565873', l: '#0a0a1e' },
    seat: { f: '#2e2a36', s: '#1b1822', h: '#5d5670', l: '#0a091d' },
  };
  const RL = { night: { lit: [0.82, 0.78, 1.0], shade: [0.6, 0.54, 0.92], line: [0.8, 0.7, 1.1] }, dawn: { lit: [1.04, 0.92, 0.86], shade: [0.86, 0.68, 0.82], line: [1, 0.8, 0.85] } };
  const mulC = (c, m) => '#' + hx(c).map((v, i) => Math.max(0, Math.min(255, Math.round(v * m[i]))).toString(16).padStart(2, '0')).join('');
  const RPAL = {};
  for (const [k, L] of Object.entries(RL)) { RPAL[k] = {}; for (const [n, v] of Object.entries(RBASE)) { RPAL[k][n] = {}; for (const [kk, c] of Object.entries(v)) RPAL[k][n][kk] = mulC(c, kk === 's' ? L.shade : kk === 'l' ? L.line : L.lit); } RPAL[k].scarf = { f: C.mag, s: '#b0206e', h: '#ffb0dc', l: '#6a1046' }; }
  const cs = (p, so, ho, rim, extra) => ({ f: p.f, s: p.s, so, h: p.h, ho, l: p.l, lw: 2.4, rim, ...extra });
  function limb(a, b, w1, w2) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, px = -uy, py = ux, pts = [];
    for (let k = 0; k <= 6; k++) { const an = -Math.PI / 2 + k * Math.PI / 6, c = Math.cos(an), s = Math.sin(an); pts.push([b[0] + (ux * c + px * s) * w2 / 2, b[1] + (uy * c + py * s) * w2 / 2]); }
    for (let k = 0; k <= 6; k++) { const an = Math.PI / 2 + k * Math.PI / 6, c = Math.cos(an), s = Math.sin(an); pts.push([a[0] + (ux * c + px * s) * w1 / 2, a[1] + (uy * c + py * s) * w1 / 2]); }
    return path(pts);
  }
  const WR = 74, RW = [-190, -74], FW = [200, -74];
  function wheel(g, P, c, a0, fast, front, rim) {
    g.save(); g.translate(c[0], c[1]);
    const tire = new Path2D(); tire.arc(0, 0, WR, 0, TAU);
    cel(g, tire, cs(P.tire, [-9, -11], [5, 6], rim));
    const ring = new Path2D(); ring.arc(0, 0, WR * 0.74, 0, TAU);
    cel(g, ring, { f: P.gold.f, s: P.gold.s, so: [-5, -6], h: P.gold.h, ho: [3, 3], l: P.gold.l, lw: 2 });
    const disc = new Path2D(); disc.arc(0, 0, WR * 0.62, 0, TAU); g.fillStyle = P.dark.s; g.fill(disc);
    if (fast) { g.fillStyle = rgba(P.gold.f, 0.32); g.beginPath(); g.arc(0, 0, WR * 0.6, 0, TAU); g.arc(0, 0, WR * 0.18, 0, TAU, true); g.fill(); }
    g.globalAlpha = fast ? 0.55 : 1;
    for (let k = 0; k < 3; k++) {
      const a = a0 + k * TAU / 3, ca = Math.cos(a), sa = Math.sin(a), pa = -sa, pb = ca;
      cel(g, poly([[ca * 12 + pa * 9, sa * 12 + pb * 9], [ca * 44 + pa * 5, sa * 44 + pb * 5], [ca * 44 - pa * 5, sa * 44 - pb * 5], [ca * 12 - pa * 9, sa * 12 - pb * 9]]), { f: P.gold.f, s: P.gold.s, so: [-3, -3], l: P.gold.l, lw: 1.6 });
    }
    g.globalAlpha = 1;
    if (front) { const d = new Path2D(); d.arc(0, 0, WR * 0.4, 0, TAU); d.arc(0, 0, WR * 0.22, 0, TAU, true); cel(g, d, { f: rgba(P.chrome.f, 0.85), l: P.chrome.l, lw: 1.4 }); }
    const hub = new Path2D(); hub.arc(0, 0, 11, 0, TAU); cel(g, hub, { f: P.chrome.f, s: P.chrome.s, so: [-3, -3], l: P.chrome.l, lw: 1.6 });
    if (fast) { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2.5; g.lineCap = 'round'; for (let k = 0; k < 4; k++) { const a = -a0 * 1.7 + k * 1.57; g.beginPath(); g.arc(0, 0, WR * (0.82 + 0.06 * (k % 2)), a, a + 0.7); g.stroke(); } }
    g.restore();
  }
  function rider(g, x, y, s, t, o = {}) {
    const fr = Math.floor(t * 12), tt = fr / 12;
    const bob = (M.hash(fr * 3.1) - 0.5) * 3 + (fr % 2) * 1.5, ph = (fr % 4) / 4;
    const P = RPAL[o.set === 'dawn' ? 'dawn' : 'night'], rim = [o.rim || '#ffb070', [5, 5]];
    const a0 = tt * (o.fast ? 11 : 6), dir = o.flip ? -1 : 1, rot = o.rot || 0;
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * dir, s);
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(0, 2, 300, 14, 0, 0, TAU); g.fill();
    // ---- bike ----
    wheel(g, P, RW, a0, o.fast, false, rim);
    cel(g, poly([[-30, -132], [0, -112], [-184, -64], [-200, -84]]), cs(P.dark, [-3, -5], [2, 4]));
    wheel(g, P, FW, a0 + 0.4, o.fast, true, rim);
    cel(g, path([[146, -140], [186, -164], [244, -156], [268, -122], [252, -128], [228, -144], [190, -148], [160, -130]]), cs(P.white, [-3, -5], null, rim));
    const fork = (x0, y0, x1, y1, w) => poly([[x0 - w, y0], [x0 + w, y0], [x1 + w, y1], [x1 - w, y1]]);
    cel(g, fork(166, -250, 186, -150, 7), cs(P.chrome, [-5, 0], [2, 0]));
    cel(g, fork(186, -156, 200, -74, 9), cs(P.gold, [-5, 0], [2, 0]));
    g.save(); g.translate(0, bob * 0.4);
    cel(g, poly([[-50, -84], [100, -84], [100, -142], [-40, -150]]), cs(P.dark, [0, -10], null, null, { paint: (q) => { q.strokeStyle = P.dark.h; q.lineWidth = 2; q.beginPath(); for (let k = 0; k < 5; k++) { q.moveTo(-26 + k * 24, -140); q.lineTo(-26 + k * 24, -92); } q.stroke(); } }));
    cel(g, path([[-20, -96, 1], [-90, -104], [-206, -146, 1], [-212, -122, 1], [-100, -82], [-20, -78, 1]]), cs(P.chrome, [0, -8], [0, 4]));
    cel(g, path([[-20, -236], [-130, -240], [-222, -268, 1], [-240, -254, 1], [-234, -236], [-196, -222], [-120, -206], [-40, -202]]), cs(P.white, [-5, -10], [2, 4], rim, { paint: (q) => { q.fillStyle = P.teal.f; q.fill(poly([[-140, -236], [-244, -264], [-250, -254], [-150, -226]])); } }));
    cel(g, poly([[-236, -256], [-244, -254], [-240, -238], [-232, -240]]), { f: '#ff4050', l: '#5a0a14', lw: 1.4 });
    cel(g, path([[-24, -234], [-40, -252], [-128, -252], [-150, -238]]), cs(P.seat, [0, -5], [0, 2]));
    // fairing: white with a teal band and a darker teal under-band
    cel(g, path([[262, -224, 1], [266, -190], [240, -172], [158, -174], [128, -154], [114, -102], [84, -76, 1], [-34, -76, 1], [-62, -104], [-46, -158], [-6, -200], [60, -212], [134, -226], [200, -246]]), cs(P.white, [-8, -14], [4, 6], rim, { lw: 2.6, paint: (q) => {
      q.fillStyle = P.teal.f; q.fill(poly([[290, -214], [290, -186], [-90, -100], [-90, -128]]));
      q.fillStyle = P.teal.s; q.fill(poly([[290, -192], [290, -186], [-90, -100], [-90, -108]]));
    } }));
    g.strokeStyle = P.white.l; g.lineWidth = 1.6; g.beginPath(); g.moveTo(128, -206); g.lineTo(112, -128); g.lineTo(90, -80); g.stroke();
    cel(g, path([[-28, -232], [-18, -258], [40, -272], [112, -266], [140, -248], [130, -224], [60, -214], [-20, -212]]), cs(P.white, [-6, -12], [3, 5], rim, { paint: (q) => { q.fillStyle = P.teal.f; q.fill(poly([[-40, -250], [150, -262], [150, -252], [-40, -240]])); } }));
    g.fillStyle = P.white.h; g.fill(poly([[0, -262], [90, -268], [88, -263], [2, -257]]));
    const scr = [[220, -240], [200, -264], [158, -300, 1], [143, -296, 1], [152, -266], [166, -248]];
    g.fillStyle = rgba('#7fd8ff', 0.45); g.fill(path(scr)); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill(poly([[200, -260], [160, -294], [154, -291], [192, -256]]));
    g.strokeStyle = P.teal.l; g.lineWidth = 2; g.stroke(path(scr));
    cel(g, poly([[252, -222], [264, -214], [266, -196], [256, -194]]), { f: '#fff7d6', l: P.white.l, lw: 1.6 });
    cel(g, poly([[148, -276], [174, -268], [172, -260], [146, -268]]), cs(P.dark, null, null));
    g.restore();
    // ---- rider ----
    g.save(); g.translate(0, bob);
    for (let k = 0; k < 2; k++) {
      const sp = flutter(34, -350 + k * 6, Math.PI - 0.04 + k * 0.08, (o.fast ? 250 : 210) - k * 50, 14, 14 + k * 4, 1.35, ph * TAU + k * 2.1, -(18 + k * 16));
      cel(g, path(ribbon(sp, (u) => 24 - u * 9 - k * 4)), cs(k ? { f: P.scarf.s, s: P.scarf.s, h: P.scarf.h, l: P.scarf.l } : P.scarf, [0, -7], [0, 3], rim, { lw: 2 }));
    }
    cel(g, path([[-88, -268], [0, -262], [58, -254], [66, -234], [50, -216], [-6, -222], [-80, -236]]), cs(P.pants, [0, -10], [0, 3], rim, { lw: 2.2 }));
    cel(g, path([[40, -250], [64, -236], [22, -178], [-2, -184]]), cs(P.pants, [-7, 0], null, null, { lw: 2.2 }));
    cel(g, path([[14, -196], [-2, -182], [-10, -164], [-42, -162], [-44, -150, 1], [20, -148, 1], [24, -160], [26, -188]]), cs(P.boot, [-4, -4], [2, 2]));
    // torso: blue suit, white stripe, crouched forward
    cel(g, path([[-110, -244], [-96, -276], [-64, -304], [-16, -334], [18, -356], [50, -352], [60, -332], [42, -304], [8, -282], [-26, -262], [-34, -244]]), cs(P.jacket, [-4, -18], [3, 6], rim, { lw: 2.6, paint: (q) => { q.fillStyle = P.stripe.f; q.fill(poly([[-118, -256], [48, -364], [54, -354], [-110, -246]])); } }));
    g.strokeStyle = P.jacket.l; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-60, -290); g.lineTo(-40, -276); g.moveTo(-26, -316); g.lineTo(-6, -304); g.stroke();
    cel(g, path([[16, -362], [56, -358], [64, -338], [36, -334], [14, -344]]), cs(P.scarf, [0, -6], [0, 3]));
    // head, in profile: hair mass behind, face, headphones, fringe, a narrowed eye
    g.save(); g.translate(80, -398); g.rotate(0.12); g.scale(1.3, 1.3);
    for (let k = 0; k < 3; k++) {
      const sp = flutter(-14, -16 + k * 12, Math.PI + 0.18 - k * 0.12, 96 - k * 18, 8, 7, 1.2, ph * TAU + k, 4 + k * 4);
      cel(g, path(ribbon(sp, (u) => (26 - k * 5) * (1 - u * 0.95))), cs(k % 2 ? { f: P.hair.s, s: P.hair.s, h: P.hair.h, l: P.hair.l } : P.hair, [0, -4], null, rim, { lw: 2 }));
    }
    const skull = new Path2D(); skull.ellipse(-4, -6, 34, 32, 0, 0, TAU);
    cel(g, skull, cs(P.hair, [-6, -8], [4, 5], rim));
    cel(g, path([[4, -20], [28, -18], [36, -6], [44, 6, 1], [36, 10], [36, 20], [28, 30], [12, 36], [0, 30], [-6, 10]]), cs(P.skin, [7, 0], [-3, -3], null, { lw: 2.2 }));
    cel(g, path([[-30, -26], [-10, -42], [20, -40], [40, -24, 1], [26, -20], [30, -8, 1], [16, -16], [6, -6, 1], [-4, -16]]), cs(P.hair, [0, -5], [2, 4], rim, { lw: 2 }));
    g.strokeStyle = P.skin.l; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(16, -4); g.lineTo(32, -6); g.stroke();
    g.lineWidth = 2.6; g.beginPath(); g.moveTo(14, -14); g.lineTo(34, -12); g.stroke();
    g.fillStyle = mulC('#5b3fb0', RL.night.lit); g.beginPath(); g.arc(27, -3, 2.6, 0, TAU); g.fill();
    g.strokeStyle = P.skin.l; g.lineWidth = 2; g.beginPath(); g.moveTo(30, 22); g.lineTo(36, 21); g.stroke();
    g.strokeStyle = P.phones.f; g.lineWidth = 7; g.beginPath(); g.arc(-4, -2, 36, -2.2, -0.9); g.stroke();
    const cup = new Path2D(); cup.ellipse(-8, 4, 12, 15, 0, 0, TAU); cel(g, cup, cs(P.phones, [-3, -4], [2, 3], rim, { lw: 2 }));
    const lamp = new Path2D(); lamp.arc(-8, 4, 5, 0, TAU); g.fillStyle = P.cuff.f; g.fill(lamp);
    g.strokeStyle = P.phones.l; g.lineWidth = 2; g.beginPath(); g.moveTo(-4, 16); g.quadraticCurveTo(10, 32, 26, 28); g.stroke();
    g.restore();
    // arm: upper, forearm, stripe, cuff, glove on the bar
    cel(g, limb([26, -346], [92, -304], 40, 30), cs(P.jacket, [-6, -6], [2, 3], rim, { lw: 2.2 }));
    cel(g, limb([90, -304], [146, -282], 30, 24), cs(P.jacket, [3, -6], null, null, { lw: 2.2 }));
    g.strokeStyle = P.stripe.f; g.lineWidth = 3.5; g.beginPath(); g.moveTo(26, -358); g.lineTo(92, -316); g.lineTo(144, -292); g.stroke();
    cel(g, poly([[136, -276], [150, -294], [158, -286], [144, -270]]), { f: P.cuff.f, l: P.cuff.l, lw: 1.6 });
    cel(g, path([[148, -290], [166, -296], [180, -282], [172, -268], [152, -270]]), cs(P.glove, [-2, -4], [1, 2]));
    g.restore();
    g.restore();
    // lamps: emissive, through the frame
    const hx0 = 266 * s * dir, hy0 = (-206 + bob * 0.4) * s;
    const hlx = x + hx0 * Math.cos(rot) - hy0 * Math.sin(rot), hly = y + hx0 * Math.sin(rot) + hy0 * Math.cos(rot);
    g.save(); g.globalCompositeOperation = 'lighter';
    airbrush(g, hlx, hly, 60 * s, 46 * s, '#fff2c8', 0.75);
    const sg = g.createLinearGradient(hlx - 500 * s, 0, hlx + 700 * s, 0); sg.addColorStop(0, 'rgba(255,240,210,0)'); sg.addColorStop(0.42, 'rgba(255,240,210,0.55)'); sg.addColorStop(1, 'rgba(255,240,210,0)');
    g.fillStyle = sg; g.fillRect(hlx - 500 * s, hly - 2, 1200 * s, 4);
    airbrush(g, x - 240 * s * dir, y + (-246 + bob * 0.4) * s, 44 * s, 32 * s, '#ff3030', 0.9);
    g.restore();
  }
  function rain(g, t, n = 130, a = 0.32) {
    g.save(); g.strokeStyle = `rgba(190,205,255,${a})`; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i < n; i++) { const x0 = M.hash(i * 1.7) * (W + 300) - 100, sp = 1.4 + M.hash(i * 3.3) * 0.8, y0 = M.fract(M.hash(i * 9.1) + t * sp) * (H + 200) - 100, x1 = x0 - (M.fract(M.hash(i * 9.1) + t * sp)) * 120; g.moveTo(x1, y0); g.lineTo(x1 - 14, y0 + 54); }
    g.stroke(); g.restore();
  }
  function speedRadial(g, cx, cy, t, n, col, a, r0) {
    const R = M.rng(Math.floor(t * 24) * 7 + 3);
    g.save(); g.fillStyle = rgba(col, a); g.beginPath();
    for (let i = 0; i < n; i++) { const ang = R() * TAU, w = 0.004 + R() * 0.012, r1 = r0 + R() * 200; g.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1); g.lineTo(cx + Math.cos(ang - w) * 2000, cy + Math.sin(ang - w) * 2000); g.lineTo(cx + Math.cos(ang + w) * 2000, cy + Math.sin(ang + w) * 2000); }
    g.fill(); g.restore();
  }
  function speedFlat(g, t, n, col, a, y0 = 0, y1 = H) {
    const R = M.rng(Math.floor(t * 24) * 5 + 1);
    g.save(); g.fillStyle = rgba(col, a);
    for (let i = 0; i < n; i++) { const y = y0 + R() * (y1 - y0), l = 200 + R() * 700, x = R() * W * 1.3 - 200; g.fillRect(x, y, l, 1 + R() * 3); }
    g.restore();
  }
  function stars(g, t, a) {
    const k = Math.floor(t * 8);
    g.save();
    for (let i = 0; i < 24; i++) { const tw = M.hash(i * 13 + k * 0.37) > 0.6 ? 1 : 0.4; const sx = M.hash(i * 5.1) * W, sy = M.hash(i * 7.7) * H * 0.5; g.fillStyle = `rgba(255,255,255,${a * tw})`; g.fillRect(sx - 1, sy - 6, 2, 12); g.fillRect(sx - 6, sy - 1, 12, 2); }
    g.restore();
  }
  function glint(g, x, y, r, a) {
    if (a <= 0) return;
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a) * 0.6;
    airbrush(g, x, y, r * 0.6, r * 0.6, '#bfe6ff', 0.7);
    g.fillStyle = '#ffffff'; g.beginPath();
    for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, rr = i % 2 ? r * 0.06 : (i % 4 ? r * 0.5 : r); g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
    g.closePath(); g.fill();
    const sg = g.createLinearGradient(x - r * 4, 0, x + r * 4, 0); sg.addColorStop(0, 'rgba(191,230,255,0)'); sg.addColorStop(0.5, 'rgba(191,230,255,0.8)'); sg.addColorStop(1, 'rgba(191,230,255,0)');
    g.fillStyle = sg; g.fillRect(x - r * 4, y - 2, r * 8, 4);
    g.restore();
  }

  // ---------------- type ----------------
  const font = (size, wt = 800) => `italic ${wt} ${size}px "${AR}"`;
  function chromeGrad(g, y, size) {
    const gr = g.createLinearGradient(0, y - size * 0.74, 0, y + size * 0.04);
    gr.addColorStop(0, '#e8f6ff'); gr.addColorStop(0.44, '#7fc8ff'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(0.55, '#4a3a8a'); gr.addColorStop(0.78, '#ff6aa0'); gr.addColorStop(1, '#ffd08a');
    return gr;
  }
  // kind: 'sub' (cream on a thick ink outline), 'chrome' (sky→white horizon→violet→pink→gold), fill override
  function word(g, str, x, y, size, kind, o = {}) {
    g.font = font(size, kind === 'chrome' ? 900 : 800); g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    if ('letterSpacing' in g) g.letterSpacing = (o.tr || 0) * size + 'px';
    g.fillStyle = 'rgba(8,4,20,0.6)'; g.fillText(str, x + size * 0.035, y + size * 0.06);
    g.strokeStyle = C.ink; g.lineWidth = size * (kind === 'chrome' ? 0.17 : 0.15); g.strokeText(str, x, y);
    if (o.neon) { g.strokeStyle = o.neon; g.lineWidth = size * 0.07; g.strokeText(str, x, y); }
    g.fillStyle = o.fill || (kind === 'chrome' ? chromeGrad(g, y, size) : C.cream); g.fillText(str, x, y);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
  }
  function label(g, str, x, y, size, col, o = {}) {
    g.font = `${o.wt || 600} ${size}px "${AN}"`; g.textAlign = o.align || 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    if ('letterSpacing' in g) g.letterSpacing = (o.tr || 0) * size + 'px';
    g.strokeStyle = C.ink; g.lineWidth = size * 0.2; g.strokeText(str, x, y);
    g.fillStyle = col; g.fillText(str, x, y);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
  }
  const mW = (g, str, size, wt = 900) => M.measure(g, str, { size, family: AR, weight: wt, style: 'italic' });
  const nW = (g, str, size, tr = 0) => M.measure(g, str, { size, family: AN, weight: 600, tracking: tr });
  function fitSize(g, str, maxW, max, wt = 900) { return Math.min(max, max * maxW / mW(g, str, max, wt)); }
  // a light band that sweeps across held type (source-atop on the type layer): move light, not drawings
  function bandOn(x, p, y0, y1, a = 0.75) {
    if (p <= 0 || p >= 1) return;
    a = Math.min(a, 0.42);  // a sheen, never a white-out: every glyph stays readable under it (bloom adds on top)
    const bx = -300 + p * (W + 600);
    x.save(); x.globalCompositeOperation = 'source-atop';
    const gr = x.createLinearGradient(bx - 140, 0, bx + 140, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(bx - 140, y0, 280, y1 - y0); x.restore();
  }
  function layerBegin(y0, y1) { tx.clearRect(0, y0, W, y1 - y0); return tx; }
  function layerEnd(g, y0, y1) { g.drawImage(TXT, 0, y0, W, y1 - y0, 0, y0, W, y1 - y0); }
  const dbAt = (t) => { const D = M.A.downbeats, i = M.lastOf(D, t); return i < 0 ? -9 : D[i]; };
  const bAt = (t) => { const B = M.A.beats, i = M.lastOf(B, t); return i < 0 ? -9 : B[i]; };
  const capAt = (t) => CAPS.find((c) => t >= c.t0 - 0.3 && t < c.t1 + 0.2);

  // ---------------- backgrounds by section ----------------
  function secOf(c) { const q = c.cue; if (!q) return 'title'; if (q.type === 'lyric') return q.hero && q.section !== 'outro' ? 'chorus' : (q.section || 'verse'); return q.type; }
  function streetScene(g, t, set, speed, o = {}) {
    const P = PL[set]; SCENE = 'street';
    g.drawImage(P.sky, 0, 0);
    loop(g, P.far, -t * speed * 0.2, 420 - 560 + 120);
    loop(g, P.street, -t * speed, 0);
    loop(g, P.refl, -t * speed, 840);
    if (o.lines) speedFlat(g, t, 26, '#ffffff', 0.22, 120, 820);
    if (o.rider !== false) rider(g, o.rx || 1280, o.ry || 1034, o.rs || 0.95, t, { fast: o.lines, set, rim: set === 'dawn' ? '#ffd0a0' : '#ffb070', flip: o.flip, rot: o.rot });
    if (set === 'night') rain(g, t);
  }
  function canyonScene(g, t, set, sp, o = {}) {
    const P = PL[set];
    g.drawImage(P.canyon, 0, 0);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 14; k++) {
      const p = M.fract(k / 14 + t * sp), z = Math.pow(p, 2.4) * 1.6 + 0.01;
      for (const side of [-1, 1]) {
        const lx = VP[0] + side * z * 1250, ly = VP[1] - z * 560;
        if (lx < -200 || lx > W + 200) continue;
        const col = k % 3 === 0 ? NEON[(k + (side > 0 ? 2 : 0)) % NEON.length] : '#ffd98a';
        airbrush(g, lx, ly, 14 + z * 120, 14 + z * 120, col, 0.6);
        g.fillStyle = mix(col, '#ffffff', 0.6); g.beginPath(); g.arc(lx, ly, 2 + z * 12, 0, TAU); g.fill();
        if (k % 3 === 0) { g.fillStyle = rgba(col, 0.5); g.fillRect(lx - side * z * 40, ly + z * 60, z * 30 * -side, z * 200); }
      }
      const d0 = Math.pow(p, 2.4) * 1.6, d1 = Math.pow(Math.min(1, p + 0.025), 2.4) * 1.6;
      const y0 = VP[1] + 24 + d0 * (H - VP[1]), y1 = VP[1] + 24 + d1 * (H - VP[1]);
      g.fillStyle = 'rgba(255,240,200,0.45)'; g.beginPath(); g.moveTo(VP[0] - 2 - d0 * 30, y0); g.lineTo(VP[0] + 2 + d0 * 30, y0); g.lineTo(VP[0] + 2 + d1 * 30, y1); g.lineTo(VP[0] - 2 - d1 * 30, y1); g.fill();
    }
    g.restore();
    if (o.lines) speedRadial(g, VP[0], VP[1], t, 46, '#ffffff', 0.18, 220);
    if (set === 'night') rain(g, t, 90, 0.25);
  }
  // the moon never sits behind type: it keeps its tuned spot unless the cue's text boxes would touch its disc
  // (along the whole crane path), then tries the far side, a lower sky, a small corner moon, and else sets
  let FR = null;  // the frame context bg is painting (set at the top of every bg call)
  const MOONS = new Map();
  function textRects(g, q, li) {
    const R = [], rect = (x0, y0, x1, y1) => R.push([x0, y0, x1, y1]);
    if (!q) return R;
    if (q.type === 'lyric' && q.lines) {
      const sec = secOf({ cue: q }), chorus = sec === 'chorus' || (q.hero && sec === 'outro');
      (li == null ? q.lines.map((_, i) => i) : [li]).forEach((i) => {
        if (!q.lines[i]) return;
        const B = lyricBox(g, q, i, chorus, q.lines[i].t0, ''), rows = new Map();
        for (const w of B.L.lay) { const r = rows.get(w.y) || [1e9, -1e9]; r[0] = Math.min(r[0], w.x); r[1] = Math.max(r[1], w.x + w.width); rows.set(w.y, r); }
        for (const [y, r] of rows) rect(CX + r[0] - 20, B.y0 + y - B.size * 0.86, CX + r[1] + 20, B.y0 + y + B.size * 0.24);
      });
    }
    if (q.type === 'cta') {
      const T = ctaLay(g, q);
      T.lines.forEach((ln, i) => { const w = mW(g, ln, T.size); rect(CX - w / 2 - T.size * 0.2, T.y0 + i * T.lh - T.size * 0.86, CX + w / 2 + T.size * 0.1, T.y0 + i * T.lh + T.size * 0.24); });
      if (q.kicker) { const w = nW(g, q.kicker.toUpperCase(), 34, 0.22); rect(CX - w / 2, 160, CX + w / 2, 206); }
    }
    return R;
  }
  function moonAt(g, mx, my, r, crane, li) {
    const q = FR && FR.cue, key = (q ? q.t0 : -1) + ':' + mx + ':' + my + ':' + crane + ':' + li;
    if (MOONS.has(key)) return MOONS.get(key);
    const R = textRects(g, q, li), pad = 28;
    const hits = (x, y, rr) => [0, 0.5, 1].some((u) => { const px = x - u * 60, py = y + (crane ? u * 140 : 0);
      return R.some(([x0, y0, x1, y1]) => Math.hypot(px - Math.max(x0, Math.min(px, x1)), py - Math.max(y0, Math.min(py, y1))) < rr + pad); });
    const low = R.length ? Math.max(...R.map((b) => b[3])) + pad + r + 4 : my;
    const C2 = [[mx, my, r], [W - mx + 60, my, r], [mx, low, r], [W - mx + 60, low, r], [W - 150, 104, r * 0.55], [210, 104, r * 0.55]];
    let best = null;
    for (const [x, y, rr] of C2) if (y + (crane ? 140 : 0) < 600 && !hits(x, y, rr)) { best = { x, y, r: rr }; break; }
    MOONS.set(key, best); return best;
  }
  function roofScene(g, t, set, lt, dur, o = {}) {
    const P = PL[set], rise = M.ease.inOutSine(M.clamp(lt / Math.max(1, dur)));
    g.drawImage(P.sky, 0, 0);
    if (set === 'night') stars(g, t, 0.5);
    const mp = moonAt(g, o.mx || 1460, o.my || 230, 110, !!o.crane, o.li);
    if (mp) moon(g, mp.x - rise * 60, mp.y + (o.crane ? rise * 140 : 0), mp.r, set !== 'night');
    loop(g, P.far, -t * 8, 600 - 120 + (o.crane ? rise * 220 : 0));
    loop(g, P.roof, -(o.ro || 0) - rise * 40, 760 + (o.crane ? rise * 120 : 0));
  }
  function bgScene(g, c) {
    const { t } = c, s = secOf(c), q = c.cue; SCENE = ''; FR = c;
    const lt = q ? t - q.t0 : t, dur = q ? q.t1 - q.t0 : 4;
    if (s === 'title') { titleBg(g, t); return; }
    if (s === 'fact' || s === 'facts') {
      const fi = MAIN.filter((m) => m.type === 'fact' || m.type === 'facts').indexOf(q);
      if (fi % 2) { g.drawImage(PL.dusk.sky, 0, 0); moon(g, 1640, 200, 80, true); loop(g, PL.dusk.far, -t * 20, 560); speedRadial(g, CX, 500, t, 60, '#fff2e0', 0.2, 260); }
      else { loop(g, FOCUS, -t * 40, 0); rain(g, t, 110, 0.22); }
      return;
    }
    if (s === 'cta') { roofScene(g, t, 'night', lt, dur, { crane: true, mx: 1700, my: 150, ro: 1800 }); return; }
    if (s === 'bridge') {
      const px = -M.lerp(0, HARB.width - W, M.ease.inOutSine(M.clamp(lt / dur)));
      g.drawImage(HARB, Math.round(px), 0);
      // lighthouse beam sweeps on each downbeat
      const db = t - dbAt(t), a = Math.sin(M.clamp(db / 1.4) * Math.PI) * 0.35;
      if (a > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const bx = px + 211, by = 434; g.translate(bx, by); g.rotate(-0.4 + M.clamp(db / 1.4) * 0.8); const gr = g.createLinearGradient(0, 0, 900, 0); gr.addColorStop(0, `rgba(255,236,170,${a})`); gr.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(900, -60); g.lineTo(900, 60); g.closePath(); g.fill(); g.restore(); }
      boat(g, 1450 + Math.round(px * 0.3), 820, t);
      return;
    }
    const li = q && q.lines ? M.lineAt(q, t) : 0;
    if (s === 'pre') { roofScene(g, t, 'dusk', lt, dur, { crane: true, ro: 2000 }); return; }
    if (s === 'call') { roofScene(g, t, 'night', lt, dur, { ro: 2300 }); return; }
    if (s === 'chorus') {
      const ci = Math.max(0, CHORI.indexOf(q)), set = ci % 2 ? 'dusk' : 'night';
      // chorus staging: a low-angle close-up of the courier, cropped by the frame, the camera tilted into the lean
      if (li % 2 === 0 || tall(g, q, li, true)) canyonScene(g, t, set, 0.9, { lines: true });
      else streetScene(g, t, set, 1400, { lines: true, rx: ci % 2 ? 700 : 1220, ry: 1265, rs: 1.7, rot: ci % 2 ? 0.07 : -0.07, flip: ci % 2 === 1 });
      return;
    }
    if (s === 'outro') {
      // the ride home: the courier faces the other way in the dawn model; the last outro cue cranes over the rooftop
      if (OUTRO.length > 1 && q === OUTRO[OUTRO.length - 1]) roofScene(g, t, 'dawn', lt, dur, { crane: true, ro: 1400 }); else if (li % 2 || tall(g, q, li, !!q.hero)) canyonScene(g, t, 'dawn', 0.5); else streetScene(g, t, 'dawn', -420, { flip: true, rx: 640, rs: 1.1 });
      return;
    }
    // verse: the camera changes on every line (side track / rear view / rooftop)
    const late = q && q.t0 > DUR * 0.4, set = late ? 'dusk' : 'night';
    let k = (li + (late ? 1 : 0)) % 3;
    if (k === 0 && q && q.lines && tall(g, q, li, false)) k = 2;  // a long line needs the open rooftop sky, not the sign band
    if (k === 0) streetScene(g, t, set, 160, late ? { rx: 760, rs: 1.05 } : {});
    else if (k === 1) canyonScene(g, t, set, 0.32);
    else roofScene(g, t, set, q && q.lines && q.lines[li] ? t - q.lines[li].t0 : lt, 4, { mx: 1720, my: 150, ro: 500 + li * 700, li });
  }
  function boat(g, x, y, t) {
    const bob = Math.sin(f12(t) * 2.2) * 4;
    g.save(); g.translate(x, y + bob);
    const SIL = { f: '#24163e', s: '#140c28', l: '#4a3070', lw: 2.4 };
    cel(g, poly([[-150, 0], [150, 0], [110, 40], [-120, 40]]), { ...SIL, so: [0, -8], rim: ['#ffb070', [3, 4]] });
    cel(g, poly([[-6, -220], [6, -220], [6, 0], [-6, 0]]), { ...SIL });
    cel(g, poly([[12, -210], [130, -14], [12, -14]]), { f: '#f4e6d8', s: '#c8a0b8', so: [10, 0], h: '#ffffff', ho: [-4, 0], l: '#8a6a9a', lw: 2.4 });
    cel(g, poly([[-12, -180], [-110, -14], [-12, -14]]), { f: C.mag, s: '#b0206e', so: [-8, 0], l: '#8a1858', lw: 2.4 });
    g.restore();
    g.fillStyle = 'rgba(255,200,150,0.25)'; for (let k = 0; k < 5; k++) g.fillRect(x - 120 + k * 9, y + 48 + k * 8, 240 - k * 18, 2);
  }
  function titleBg(g, t) {
    const P = PL.night;
    g.drawImage(P.sky, 0, 0);
    stars(g, t, 0.6);
    speedFlat(g, t, 24, '#6a8aff', 0.3, 60, 720);
    loop(g, P.far, -t * 30, 560);
    loop(g, P.roof, -900 - t * 6, 820);
  }

  // ---------------- cues ----------------
  function flick(lt) { const k = Math.floor(lt * 12); return k < 1 ? 0 : k === 2 ? 0.35 : k === 4 ? 0.7 : 1; }
  function splitTitle(str) {
    const w = str.split(' '); if (w.length < 3) return [str];
    let best = 1, bd = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < bd) { bd = d; best = i; } }
    return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
  }
  // display type that fits: the tuned one/two-line split first; a long text wraps to more lines rather than shrinking past `min`
  // each segment ('|' line) wraps to as few lines as it needs to reach `min`; the block shares one size
  function fitLines(g, segs, maxW, baseOf, min, maxN, split) {
    const b0 = baseOf(1), wo = { size: b0, family: AR, weight: 900, style: 'italic' };
    const wrapN = (sg, n) => n === 1 ? [sg] : M.wrap(g, sg, Math.max(mW(g, sg, b0) / n * 1.06, ...sg.split(' ').map((w) => mW(g, w, b0))), wo);
    const sizeOf = (ls) => Math.min(...ls.map((l) => fitSize(g, l, maxW, baseOf(ls.length))));
    const tuned = segs.flatMap((sg) => split ? splitTitle(sg) : [sg]);
    if (sizeOf(tuned) >= min) return { lines: tuned, size: sizeOf(tuned) };
    const per = segs.map((sg) => { let ls = [sg]; for (let n = 2; n <= maxN && fitSize(g, ls.reduce((x, l) => mW(g, l, b0) > mW(g, x, b0) ? l : x, ''), maxW, b0) < min; n++) ls = wrapN(sg, n); return ls; });
    let ls = per.flat();
    for (let guard = 0; ls.length > maxN && guard < 8; guard++) { const i = per.reduce((m, q, j) => q.length > per[m].length ? j : m, 0); if (per[i].length < 2) break; const k = per[i].length, r = wrapN(segs[i], k - 1); per[i] = r.length < k ? r : [...r.slice(0, k - 2), r.slice(k - 2).join(' ')]; ls = per.flat(); }
    const best = [tuned, ls].map((q) => ({ lines: q, size: sizeOf(q) })).sort((x, y) => y.size - x.size)[0];
    return best;
  }
  function titleCue(g, cue, c) {
    const L = cue.t0 === 0 ? c.lt + 2 : c.lt, out = M.ease.inExpo(M.map(c.lt, c.dur - 0.18, c.dur));
    const FT = fitLines(g, [cue.text || MAIN_TITLE], 1560, (n) => n > 3 ? 120 : n > 2 ? 160 : n > 1 ? 190 : 210, 110, 5, true), lines = FT.lines, size = FT.size;
    const lh = size * 1.02, y0 = 520 - (lines.length - 1) * lh / 2 + size * 0.34;
    const a = flick(L) * (1 - out);
    if (a <= 0) return;
    const top = y0 - size - 140, bot = y0 + (lines.length - 1) * lh + 150;
    const x = layerBegin(top, bot);
    x.save(); x.globalAlpha = a;
    if (cue.kicker) label(x, cue.kicker.toUpperCase(), CX, y0 - size * 0.95 - 30, 40, C.pale, { tr: 0.28 });
    lines.forEach((ln, i) => {
      const yy = y0 + i * lh;
      const parts = ln.split(' '), ac = accentOf(parts);
      if (ac >= 0) {
        // the key word takes the one accent outline
        const ws = parts.map((p) => mW(x, p + ' ', size)); const tot = ws.reduce((s, v) => s + v, 0) - mW(x, ' ', size);
        let xx = CX - tot / 2 - size * 0.08;
        parts.forEach((p, j) => { word(x, p, xx, yy, size, 'chrome', { neon: j === ac ? C.mag : '#7fc8ff' }); xx += ws[j]; });
      } else word(x, ln, CX - size * 0.08, yy, size, 'chrome', { align: 'center', neon: '#7fc8ff' });
    });
    if (cue.sub) M.wrap(x, cue.sub, 1500, { size: 46, family: AN, weight: 600 }).slice(0, 2).forEach((s, i) => label(x, s, CX, y0 + (lines.length - 1) * lh + 96 + i * 56, 46, C.cream));
    x.restore();
    bandOn(x, M.map(L, 0.5, 1.6), y0 - size, y0 + (lines.length - 1) * lh + 20);
    layerEnd(g, top, bot);
    const gw = mW(g, lines[0], size);
    glint(g, CX - gw / 2 + size * 0.2, y0 - size * 0.7, 120, Math.sin(M.clamp((L - 1.5) / 0.6) * Math.PI) * (1 - out));
  }

  const LAY = new Map();
  function lineLay(g, cue, li, chorus) {
    const key = cue.t0 + ':' + li; if (LAY.has(key)) return LAY.get(key);
    const line = cue.lines[li];
    const words = line.words.map((w) => ({ ...w, w: chorus ? w.w.toUpperCase() : w.w }));
    let lay, size;
    for (const s of chorus ? [180, 164, 150, 136, 124, 114] : [150, 138, 126, 116, 110]) {
      lay = M.layoutWords(g, words, { size: s, family: AR, weight: chorus ? 900 : 800, style: 'italic', maxW: W - 2 * MG - 80, lineH: 1.08, align: 'center', spaceMul: 1.7 });
      size = s; if (lay.rows <= 2) break;
    }
    const r = { lay, size, rows: lay.rows, h: lay.rows * size * 1.08 };
    LAY.set(key, r); return r;
  }
  const tall = (g, q, li, ch) => !!(q.lines && q.lines[li] && lineLay(g, q, li, ch).rows > 2);
  function lyricBox(g, cue, li, chorus, t, scene) {
    const L = lineLay(g, cue, li, chorus), size = L.size;
    const cap = capAt(t);
    // on the street plate the block rides above the sign band (y 470-570); long lines anchor to the top margin
    const topMin = MG + 30;
    let cy = cap ? 400 : (chorus ? 410 : 420);
    if (scene === 'street') cy = 300;
    cy = L.rows > 2 ? topMin + L.h / 2 : Math.max(cy, topMin + L.h / 2);
    const top = cy - L.h / 2, y0 = top + size * 0.82;
    return { L, size, cy, top, y0 };
  }
  function lyricCue(g, cue, c) {
    const { t } = c, li = M.lineAt(cue, t), line = cue.lines[li];
    if (!line || t < line.t0 - 0.4) return;
    const nx = cue.lines[li + 1];
    const end = nx ? nx.t0 - 0.04 : Math.min(cue.t1, line.t1 + 0.6);
    if (t > end) return;
    const sec = secOf(c), chorus = sec === 'chorus' || (cue.hero && sec === 'outro');
    const { L, size, cy, top, y0 } = lyricBox(g, cue, li, chorus, t, SCENE);
    // an airbrushed shadow behind the subtitle block keeps it on the painted plate
    airbrush(g, CX, cy, 980, L.h * 0.85 + 60, '#0a0418', 0.55);
    const x = layerBegin(top - 60, top + L.h + 60);
    for (const w of L.lay) {
      const wl = t - (w.s - 0.06);
      const xx = CX + w.x, yy = y0 + w.y, team = TEAM.test(w.w);
      // unsung words wait in a pale cool chrome on the full ink outline: readable (>= 7:1 on the outline), clearly not yet lit
      if (wl < 0) { word(x, w.w, xx, yy, size, 'sub', { fill: chorus ? '#C9C6EE' : '#BDB6E2' }); continue; }
      const k = Math.floor(wl * 12);  // on twos: hot drawing, overshoot, settle
      const sc = k === 0 ? 1.05 : k === 1 ? 1.02 : 1;
      x.save(); x.translate(xx + w.width / 2, yy - size * 0.35); x.scale(sc, sc); x.translate(-(xx + w.width / 2), -(yy - size * 0.35));
      const cur = t < w.e + 0.05;
      if (chorus) word(x, w.w, xx, yy, size, 'chrome', { neon: team ? C.mag : '#7fc8ff', fill: k === 0 ? '#ffffff' : undefined });
      else word(x, w.w, xx, yy, size, 'sub', { fill: k === 0 ? '#ffffff' : team ? C.magL : cur ? C.gold : C.cream, neon: team ? C.mag : undefined });
      x.restore();
    }
    // light band across held type: on every downbeat (every beat in the chorus)
    const lb = chorus ? t - bAt(t) : t - dbAt(t);
    bandOn(x, M.map(lb, 0, chorus ? 0.3 : 0.5), top - 40, top + L.h + 40, chorus ? 0.55 : 0.4);
    layerEnd(g, top - 60, top + L.h + 60);
  }

  // the insert panel: a slanted cel with a hard shadow, a hard highlight, a cyan rim and a coloured line
  function panel(g, x0, y0, x1, y1, a = 1) {
    const sk = 60, P = poly([[x0 + sk, y0], [x1 + sk, y0], [x1 - sk, y1], [x0 - sk, y1]]);
    g.save(); g.globalAlpha = a;
    cel(g, P, { f: 'rgba(22,14,56,0.94)', s: 'rgba(10,6,30,0.96)', so: [-22, -18], h: '#3a2a86', ho: [14, 12], rim: [C.cyan, [-4, 4]], l: '#6a5ac8', lw: 3 });
    g.restore();
  }
  function impact(g, c, big, size, y) {
    g.fillStyle = '#f4f0ff'; g.fillRect(0, 0, W, H);
    speedRadial(g, CX, y - size * 0.35, c.t, 70, '#140a26', 0.85, 160);
    g.font = font(size, 900); g.textAlign = 'center'; g.fillStyle = C.ink; g.fillText(big, CX, y);
  }
  function factCue(g, cue, c) {
    const { lt, dur } = c;
    const size = fitSize(g, cue.big, 1180, 270), by = 600;
    if (lt < 2 / 30) { impact(g, c, cue.big, size, by); return; }
    const e = f12(lt - 2 / 30), off = (1 - M.sp(e, 'snappy')) * 900, out = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
    g.save(); g.translate(off - out * 1400, 0);
    panel(g, 250, 250, 1670, 780);
    const top = 240, bot = 800, x = layerBegin(top, bot);
    if (cue.kicker) label(x, cue.kicker.toUpperCase(), CX, 340, 40, C.pale, { tr: 0.28 });
    word(x, cue.big, CX - size * 0.06, by, size, 'chrome', { align: 'center', neon: '#7fc8ff' });
    if (cue.label) label(x, cue.label, CX, 700, Math.max(28, Math.min(48, 48 * 1300 / Math.max(1, nW(x, cue.label, 48)))), C.cream);
    bandOn(x, M.map(lt, 0.35, 1.0), by - size, by + 20);
    layerEnd(g, top, bot);
    g.restore();
    if (cue.note) { const ns = Math.max(26, Math.min(38, 38 * 1500 / Math.max(1, nW(g, cue.note, 38)))), no = (1 - M.sp(f12(lt - 0.25), 'snappy')) * 500; g.save(); g.translate(no - out * 900, 0); label(g, cue.note, CX, 880, ns, C.pale); g.restore(); }
    glint(g, CX + mW(g, cue.big, size) / 2 - 40, by - size * 0.72, 100, Math.sin(M.clamp((lt - 0.9) / 0.5) * Math.PI) * (1 - out));
  }
  function factsCue(g, cue, c) {
    const { t, lt, dur } = c, items = cue.items;
    let k = 0; items.forEach((it, i) => { if (t >= it.t) k = i; });
    const it = items[k], il = t - it.t;
    const size = fitSize(g, it.big, 1180, 250), by = 590;
    if (il < 2 / 30 && k === 0) { impact(g, c, it.big, size, by); return; }
    const e = f12(lt - 2 / 30), off = (1 - M.sp(e, 'snappy')) * 900, out = M.ease.inExpo(M.map(lt, dur - 0.18, dur));
    g.save(); g.translate(off - out * 1400, 0);
    panel(g, 250, 250, 1670, 780);
    if (il < 2 / 30 && k > 0) { g.save(); g.globalAlpha = 0.85; g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.restore(); }
    const top = 240, bot = 800, x = layerBegin(top, bot);
    if (cue.kicker) label(x, cue.kicker.toUpperCase(), CX, 340, 40, C.pale, { tr: 0.28 });
    const sc = Math.floor(il * 12) === 0 ? 1.1 : 1;
    x.save(); x.translate(CX, by - size * 0.35); x.scale(sc, sc); x.translate(-CX, -(by - size * 0.35));
    word(x, it.big, CX - size * 0.06, by, size, 'chrome', { align: 'center', neon: '#7fc8ff' });
    x.restore();
    if (it.label) label(x, it.label, CX, 700, Math.max(28, Math.min(50, 50 * 1300 / Math.max(1, nW(x, it.label, 50)))), C.cream);
    layerEnd(g, top, bot);
    g.restore();
    // the roll call: every item so far, the current one in gold
    // every item is on the row from the start (the header's count is kept): the ones still to come wait dim
    const gap = 64, rs = Math.max(34, Math.min(50, 50 * (W - 2 * MG) / Math.max(1, items.reduce((s, q) => s + nW(g, String(q.big), 50, 0.08), 0) + gap * (items.length - 1)))), ws = items.map((q) => nW(g, String(q.big), rs, 0.08)); const tot = ws.reduce((s, v) => s + v, 0) + gap * (items.length - 1);
    let xx = CX - tot / 2;
    items.forEach((q, i) => { g.save(); if (i > k) g.globalAlpha = 0.5; label(g, String(q.big), xx + ws[i] / 2, 884, rs, i === k ? C.gold : i < k ? C.cream : C.pale, { tr: 0.08 }); g.restore(); xx += ws[i] + gap; });
  }
  function captionCue(g, cue, c) {
    const { lt, dur } = c;
    if (lt > dur - 0.1) return;
    // a tape subtitle: cut on at 12 fps, cream with a thick ink outline, ~96 px above the bottom
    const size = Math.max(40, Math.min(58, 58 * 1640 / Math.max(1, nW(g, cue.text, 58)))), a = lt < 1 / 12 ? 0.5 : 1;
    // a subtitle too long for one line at a readable size wraps to two (the last line keeps its place)
    const ls = nW(g, cue.text, size) > 1660 ? ((o) => { const w2 = M.wrap(g, cue.text, Math.min(1600, nW(g, cue.text, size) * 0.56), o); return w2.length > 2 ? M.wrap(g, cue.text, 1600, o) : w2; })({ size, family: AN, weight: 600 }).slice(0, 2) : [cue.text], lh = size * 1.25;
    g.save(); g.globalAlpha = a;
    ls.forEach((ln, i) => {
      const yy = H - 110 - (ls.length - 1 - i) * lh;
      const cw = nW(g, ln, size) + 200, cg = g.createLinearGradient(CX - cw / 2, 0, CX + cw / 2, 0);
      cg.addColorStop(0, 'rgba(8,4,22,0)'); cg.addColorStop(0.15, 'rgba(8,4,22,0.72)'); cg.addColorStop(0.85, 'rgba(8,4,22,0.72)'); cg.addColorStop(1, 'rgba(8,4,22,0)');
      g.fillStyle = cg; g.fillRect(CX - cw / 2, yy - size * 1.04, cw, size * 1.46);
      g.fillStyle = 'rgba(8,4,20,0.55)'; g.font = `600 ${size}px "${AN}"`; g.textAlign = 'center'; g.fillText(ln, CX + 3, yy + 4);
      label(g, ln, CX, yy, size, '#FFF3B0');
    });
    g.restore();
  }
  function ctaLay(g, cue) {
    const FT = fitLines(g, String(cue.text || MAIN_TITLE).split('|').filter((l) => l.trim()), 1500, (n) => n > 3 ? 112 : n > 2 ? 140 : 168, 104, 4, false), lines = FT.lines, size = FT.size;
    const lh = size * 1.04, n = lines.length, y0 = Math.max(360 - Math.max(0, n - 2) * lh * 0.5, (cue.kicker ? 222 : 150) + size * 0.78);
    return { lines, size, lh, n, y0 };
  }
  function ctaCue(g, cue, c) {
    const { lt } = c;
    const { lines, size, lh, n, y0 } = ctaLay(g, cue);
    const a = flick(lt);
    const top = 120, bot = Math.max(760, y0 + (n - 1) * lh + 60), x = layerBegin(top, bot);
    x.save(); x.globalAlpha = a;
    if (cue.kicker) label(x, cue.kicker.toUpperCase(), CX, 196, 34, C.pale, { tr: 0.22 });
    lines.forEach((ln, i) => {
      const yy = y0 + i * lh, parts = ln.split(' '), ws = parts.map((p) => mW(x, p + ' ', size)), tot = ws.reduce((s, v) => s + v, 0) - mW(x, ' ', size);
      let xx = CX - tot / 2 - size * 0.08;
      const ac = accentOf(parts);
      parts.forEach((p, j) => { word(x, p, xx, yy, size, 'chrome', { neon: j === ac ? C.mag : '#7fc8ff' }); xx += ws[j]; });
    });
    x.restore();
    bandOn(x, M.map(lt - Math.floor(lt / 3.2) * 3.2, 0.3, 1.2), top + 60, y0 + (n - 1) * lh + 20, 0.5);
    layerEnd(g, top, bot);
    // the date: the one accent, a boxed tag that cuts on at 12 fps after the title
    if (cue.date && lt > 0.5) {
      const ds = 54, dw = nW(g, cue.date, ds, 0.12) + 80, dy = y0 + Math.max(1, n - 1) * lh + 150;
      const pop = Math.floor((lt - 0.5) * 12) === 0 ? 1.12 : 1;
      g.save(); g.translate(CX, dy - 18); g.scale(pop, pop); g.translate(-CX, -(dy - 18));
      const P = poly([[CX - dw / 2 + 18, dy - 62], [CX + dw / 2 + 18, dy - 62], [CX + dw / 2 - 18, dy + 26], [CX - dw / 2 - 18, dy + 26]]);
      cel(g, P, { f: C.mag, s: '#c0207a', so: [-10, -8], h: '#ff9ad4', ho: [6, 6], l: '#7a1050', lw: 3 });
      g.font = `700 ${ds}px "${AN}"`; g.textAlign = 'center'; if ('letterSpacing' in g) g.letterSpacing = ds * 0.12 + 'px';
      g.fillStyle = C.ink; g.fillText(cue.date, CX, dy); if ('letterSpacing' in g) g.letterSpacing = '0px';
      g.restore();
    }
    if (cue.sub && lt > 0.9) {
      const ss = 44, lines2 = M.wrap(g, cue.sub, 1180, { size: ss, family: AN, weight: 600 }).slice(0, 3), n2 = lines2.length;
      const sy = Math.min(Math.max(800, cue.date ? y0 + Math.max(1, n - 1) * lh + 150 + 26 + 76 : y0 + (n - 1) * lh + 120), H - MG - 20 - (n2 - 1) * 58);
      const bw = Math.max(...lines2.map((s) => nW(g, s, ss))) + 160, bh = n2 * 58 + 34, by = sy - 46;
      const bg = g.createLinearGradient(CX - bw / 2, 0, CX + bw / 2, 0);
      bg.addColorStop(0, 'rgba(8,4,22,0)'); bg.addColorStop(0.12, 'rgba(8,4,22,0.86)'); bg.addColorStop(0.88, 'rgba(8,4,22,0.86)'); bg.addColorStop(1, 'rgba(8,4,22,0)');
      g.fillStyle = bg; g.fillRect(CX - bw / 2, by, bw, bh);
      airbrush(g, CX, by + bh / 2, bw * 0.6, bh * 0.9, '#08041a', 0.5);
      lines2.forEach((s, i) => label(g, s, CX, sy + i * 58, ss, C.cream));
    }
    glint(g, CX - mW(g, lines[0], size) / 2 + size * 0.3, y0 - size * 0.7, 110, Math.sin(M.clamp((lt - 1.2) / 0.6) * Math.PI));
  }

  // ---------------- videotape + CRT ----------------
  const TN = [];
  { let prev = null; for (const q of MAIN) { const s = q.type === 'lyric' ? (q.hero ? 'h' + q.section : q.section) : q.type; if (prev && s !== prev && (q.type === 'lyric' || q.type === 'cta')) TN.push(q.t0); prev = s; } }
  const FLASH = MAIN.filter((q) => q.type === 'lyric' && q.hero).map((q) => q.t0);
  function tracking(g, t) {
    let tn = -1; for (const v of TN) if (t >= v && t < v + 0.2) tn = v;
    if (tn < 0) return;
    const fr = Math.floor((t - tn) * 30), R = M.rng(Math.round(tn * 100) + fr * 13);
    const by = 640 + R() * 110 + fr * 30;  // the tear rolls through the lower plate, below the type band
    for (let i = 0; i < 7; i++) { const y = Math.max(0, by + i * 16), h = 14, dx = (R() - 0.3) * 80; g.drawImage(g.canvas, 0, y, W, h, dx, y, W, h); }
    g.fillStyle = 'rgba(230,230,255,0.28)'; g.fillRect(0, by - 6, W, 4); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, by + 120, W, 18);
  }
  function post(g, c) {
    const cv = g.canvas;
    tracking(g, c.t);
    for (const f of FLASH) if (c.t >= f && c.t < f + 2 / 30) { g.save(); g.globalAlpha = c.t < f + 1 / 30 ? 0.85 : 0.4; g.fillStyle = '#fff6f0'; g.fillRect(0, 0, W, H); g.restore(); }
    // bloom: threshold by self-multiplying a small copy, plus a wide red-orange halation, one upscale
    const DB = window.__cel || {};
    ch.imageSmoothingQuality = 'low'; ch.globalCompositeOperation = 'copy'; ch.drawImage(cv, 0, 0, 480, 270);
    bl.globalCompositeOperation = 'copy'; bl.drawImage(CH, 0, 0, 480, 270, 0, 0, 240, 135);
    bl.globalCompositeOperation = 'multiply'; bl.drawImage(BL, 0, 0); bl.drawImage(BL, 0, 0);
    bl2.globalCompositeOperation = 'copy'; bl2.drawImage(BL, 0, 0, 80, 45);
    bl2.globalCompositeOperation = 'multiply'; bl2.fillStyle = '#ff7a48'; bl2.fillRect(0, 0, 80, 45);
    bl.globalCompositeOperation = 'lighter'; bl.globalAlpha = 1.1; bl.drawImage(BL2, -5, -3, 250, 141); bl.globalAlpha = 1;
    // one upscale carries both: a 10% shifted soft-colour copy (chroma bleed) plus the bloom
    ch.globalCompositeOperation = 'source-over'; ch.fillStyle = 'rgba(0,0,0,0.9)'; ch.fillRect(0, 0, 480, 270);
    ch.globalCompositeOperation = 'lighter'; ch.globalAlpha = 0.45; ch.drawImage(BL, -1, 0, 480, 270); ch.globalAlpha = 1;
    g.save(); g.imageSmoothingEnabled = true;
    if (!DB.nobloom) { g.globalCompositeOperation = 'lighter'; g.drawImage(CH, 0, 0, 480, 270, 7, 0, W, H); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (!DB.noscan) g.drawImage(SCANV, 0, 0);
    g.restore();
    // faint signal noise: tape dropout streaks, row-aligned (seeded per frame)
    const R = M.rng(c.frame * 31 + 7);
    g.save(); g.fillStyle = 'rgba(255,255,255,0.07)';
    for (let i = 0; i < 46; i++) { const y = Math.floor(R() * H), x = R() * W, l = 20 + R() * 220; g.fillRect(x, y, l, 1); }
    g.fillStyle = 'rgba(0,0,0,0.08)'; for (let i = 0; i < 30; i++) g.fillRect(R() * W, Math.floor(R() * H), 30 + R() * 300, 1);
    g.restore();
  }

  window.STYLE = {
    name: 'celanime80s',
    fonts: ['italic 900 100px "Archivo"', 'italic 800 100px "Archivo"', '600 40px "Archivo Narrow"', '700 40px "Archivo Narrow"'],
    bg(g, c) {
      g.save(); g.fillStyle = '#07051c'; g.fillRect(0, 0, W, H);
      // before the first cue, frame 0 is already a finished composition: the first cue's plate with its type held
      const F = MAIN[0], pre = !c.cue && F && c.t < F.t0 && window.STYLE.cues[F.type];
      if (!pre) { bgScene(g, c); g.restore(); return; }
      const dur = F.t1 - F.t0, h = Math.min(1.5, dur * 0.5);
      bgScene(g, { ...c, cue: F });
      g.restore(); g.save();
      if (F.type === 'lyric') { if (F.lines && F.lines[0]) lyricCue(g, F, { ...c, cue: F, t: F.lines[0].t0 - 0.4, lt: 0, dur }); }
      else window.STYLE.cues[F.type](g, F, { ...c, cue: F, t: F.t0 + h, lt: h, dur, u: h / dur });
      g.restore();
    },
    cues: { title: titleCue, lyric: lyricCue, fact: factCue, facts: factsCue, caption: captionCue, cta: ctaCue },
    post(g, c) { post(g, c); },
  };
})();
