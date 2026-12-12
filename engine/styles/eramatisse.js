/* STYLE: eramatisse — 1947 Matisse "Jazz" gouache cut-outs (papiers découpés).
 * Ported from the huashu-art-motion recipe 30_matisse and its scene code (github.com/alchaincyf/huashu-art-motion,
 * MIT, (c) 2026 alchaincyf). Re-implemented here (no library code loaded): the scissor polyline P.cut (resample the
 * outline every 14-26 px, +-2 px seeded jitter, straight segments), the algae form (tapered stem + alternating
 * round-ended capsule fingers unioned in one Path2D), the pinned-paper shadow (5,6 / blur 4 / rgba(10,20,40,.3)),
 * the cached gouache streak sheet (2600 strokes, overlay) and the low-frequency displacement "hand-cut edge" pass,
 * which we apply once per word sprite at cache time so lettering is cut paper too.
 * The girl, cat, table and room of the source scene are NOT ported. Only the look: abutting gouache fields,
 * cut organic forms, pinned shadows, brush streaks inside every sheet, sway-around-the-root motion.
 * Composition rule: a Jazz plate — the frame is cut into two or three abutting flat fields of painted paper;
 * text is pasted as cut letters into the largest calm field; the other field carries the cut motifs.
 * Accent: yellow letters = the hero word / the call (date). Text fields are always cobalt or black.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, LIN = 120, TAU = Math.PI * 2;
  const C = { wall: '#F2ECDD', white: '#F7F3E8', cobalt: '#1D4FB8', sky: '#4F95DC', yel: '#F7D21E', red: '#E2322A', black: '#141414',
    green: '#1F9A5A', pink: '#EF6F9A', org: '#F28A24', violet: '#5B3A9A', ink: '#121826' };
  const D = 'Shrikhand', HW = 'Caveat';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
  const cnt = (arr, a, b) => { let n = 0; for (const v of arr) { if (v > b) break; if (v >= a) n++; } return n; };
  // no beat track (narrated explainer): a steady 0.5 s grid / 2 s bars so pieces still get pasted one by one
  const DUR = TL.duration || (CUES.length ? Math.max(...CUES.map((c) => c.t1)) : 60);
  const grid = (p) => { const a = []; for (let x = p; x < DUR + p; x += p) a.push(+x.toFixed(3)); return a; };
  const HASB = !!(M.A.beats && M.A.beats.length);
  // speech tracks stop "beating" when the voice stops: carry the pulse on at the track's tempo to the end
  const ext = (arr, p) => { const a = arr.slice(), last = a[a.length - 1]; if (DUR - last > 4) for (let x = last + p; x < DUR; x += p) a.push(+x.toFixed(3)); return a; };
  const PER = 60 / (M.A.bpm || 120);
  const BEATS = HASB ? ext(M.A.beats, PER) : grid(0.5);
  const DOWNS = M.A.downbeats && M.A.downbeats.length ? ext(M.A.downbeats, PER * 4) : HASB ? BEATS.filter((_, i) => i % 4 === 0) : grid(2);
  // the call fact: the fact whose figure is the cta's date (e.g. a deadline), else the last fact
  const toks = (x) => (String(x || '').toUpperCase().match(/[\p{L}\p{N}]+/gu) || []);
  const CTA = CUES.find((c) => c.type === 'cta'), FACTS = CUES.filter((c) => c.type === 'fact'), DATET = new Set(toks(CTA && CTA.date));
  const CALL = FACTS.find((f) => { const b = toks(f.big); return b.length && b.every((x) => DATET.has(x)); }) || FACTS[FACTS.length - 1] || null;
  // the film's main name: first title, else the timeline title, else the cta name / first fact (always timeline text)
  const T1 = CUES.find((c) => c.type === 'title' && c.text && c.text.trim());
  const NAME = ((T1 && T1.text) || TL.title || (CTA && CTA.text && CTA.text.split('|')[0]) || (FACTS[0] && FACTS[0].big) || '').trim();

  // ---------- canvases ----------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); const x = cv.getContext('2d', { willReadFrequently: true }); if (fn) fn(x, cv.width, cv.height); return cv; }

  // ---------- scissor polyline (recipe P.cut) ----------
  function cutPts(pts, seed, step = 18, amp = 2.2) {
    const r = M.rng(seed), out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step));
      for (let k = 0; k < n; k++) { const q = k / n; out.push([lerp(a[0], b[0], q) + (r() - 0.5) * amp * 2, lerp(a[1], b[1], q) + (r() - 0.5) * amp * 2]); }
    }
    return out;
  }
  function pathOf(pts) { const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); p.closePath(); return p; }
  const cut = (pts, seed, step, amp) => pathOf(cutPts(pts, seed, step, amp));

  // ---------- gouache streak sheets (cached, recipe: 2600 strokes, overlay) ----------
  // strokes start up to 300 px outside the sheet so the density is even right up to every edge
  function streaks(w, h, n, ang, seed, aW = 0.07, aB = 0.06, dark = '0,0,0') {
    return mk(w, h, (g) => { const r = M.rng(seed); g.lineCap = 'round';
      for (let i = 0; i < n; i++) { const x = -300 + r() * (w + 300), y = -60 + r() * (h + 120), a = ang + (r() - 0.5) * 0.5, L = 60 + r() * 240;
        g.strokeStyle = r() < 0.5 ? `rgba(255,255,255,${0.04 + r() * aW})` : `rgba(${dark},${0.03 + r() * aB})`; g.lineWidth = 6 + r() * 16;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } });
  }
  const GO = streaks(W, H, 2600, -0.25, 2024);             // whole-frame overlay
  const GOV = streaks(W, H, 1500, 1.25, 77, 0.06, 0.07);    // text sheets: brushed the other way
  // inside cut pieces (source-atop): one whole sheet big enough for any piece, so a form is brushed edge to edge.
  // light papers (cream, yellow) get a warm, weaker variant: grey strokes on cream read as dirt, not gouache.
  const TILE = streaks(2048, 1400, 4200, -0.2, 9, 0.06, 0.04);
  const TILEL = streaks(2048, 1400, 4200, -0.2, 19, 0.05, 0.022, '150,110,50');
  const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };
  const WALL = mk(W, H, (g) => { g.fillStyle = C.wall; g.fillRect(0, 0, W, H); const r = M.rng(5);
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(90,70,40,${0.025 + r() * 0.05})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); } g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.55; g.drawImage(GO, 0, 0); });

  // ---------- low-frequency 2D value noise for the hand-cut displacement ----------
  const hh = (x, y, s) => M.hash(x * 57.13 + y * 113.7 + s * 7.31);
  function vn(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(hh(xi, yi, s), hh(xi + 1, yi, s), ux), lerp(hh(xi, yi + 1, s), hh(xi + 1, yi + 1, s), ux), uy) * 2 - 1; }

  // ---------- a cut piece: painted, streaked, with a baked pinned shadow ----------
  function finish(img, streak = 1, rough = 0, seed = 1, light = false, lum0 = 0.5) {
    const x = img.getContext('2d', { willReadFrequently: true });
    x.setTransform(1, 0, 0, 1, 0, 0);   // piece() leaves the context translated to its origin: streak the whole sheet, not one quadrant
    if (rough > 0) {   // hand-cut edge: static displacement + hard threshold (no soft anti-aliasing: scissors)
      const w = img.width, h = img.height, src = x.getImageData(0, 0, w, h), dst = x.createImageData(w, h), s = src.data, d = dst.data, f = 1 / 24;
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
        const sx = Math.round(xx + vn(xx * f, yy * f, seed) * rough), sy = Math.round(yy + vn(xx * f + 40, yy * f + 9, seed) * rough);
        if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
        const si = (sy * w + sx) * 4, di = (yy * w + xx) * 4;
        if (s[si + 3] > 118) { d[di] = s[si]; d[di + 1] = s[si + 1]; d[di + 2] = s[si + 2]; d[di + 3] = 255; }
      }
      x.putImageData(dst, 0, 0);
    }
    if (streak) { const S = light ? TILEL : TILE, w = img.width, h = img.height, k = Math.max(1, w / S.width, h / S.height), sw = w / k, shh = h / k, r = M.rng(seed + 3);
      x.globalCompositeOperation = 'source-atop'; x.globalAlpha = streak * (light ? 0.8 : lum0 < 0.15 ? 0.55 : 1); x.drawImage(S, r() * (S.width - sw), r() * (S.height - shh), sw, shh, 0, 0, w, h); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    const sh = mk(img.width, img.height, (g) => { g.filter = 'blur(4px)'; g.drawImage(img, 0, 0); g.filter = 'none'; g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(10,20,40,0.34)'; g.fillRect(0, 0, img.width, img.height); });
    return { img, sh };
  }
  const PC = {};
  // piece(key, w, h, ox, oy, fill, path) → path drawn in local coords around (ox, oy)
  function piece(key, w, h, ox, oy, fill, path, streak = 0.9) {
    if (PC[key]) return PC[key];
    const img = mk(w, h, (g) => { g.translate(ox, oy); g.fillStyle = fill; g.fill(path); });
    const p = finish(img, streak, 0, key.length * 7 + 3, lum(fill) > 0.6, lum(fill)); p.ox = ox; p.oy = oy;
    return (PC[key] = p);
  }
  // draw a piece: lift 0 = pinned flat (shadow 5,6), 1 = held off the wall (shadow far, piece bigger)
  // pinned + static: shadow and piece baked together (rotation included) so a settled piece is one plain blit
  function flat(p, rot) {
    const fk = '_f' + rot.toFixed(3); if (p[fk]) return p[fk];
    const w = p.img.width, h = p.img.height, R = Math.ceil(Math.hypot(w, h)) + 20;
    const cx = R / 2, cy = R / 2, ox = p.ox, oy = p.oy;
    const cv = mk(R, R, (x) => { x.save(); x.translate(cx + 5, cy + 6); x.rotate(rot); x.drawImage(p.sh, -ox, -oy); x.restore(); x.translate(cx, cy); x.rotate(rot); x.drawImage(p.img, -ox, -oy); });
    return (p[fk] = { cv, cx, cy });
  }
  function put(g, p, x, y, rot = 0, sx = 1, sy = 1, lift = 0, alpha = 1, still = false) {
    if (!p) return;
    if (still && lift <= 0.002 && sx === 1 && sy === 1) { const F = flat(p, rot); g.save(); g.globalAlpha = alpha; g.drawImage(F.cv, Math.round(x - F.cx), Math.round(y - F.cy)); g.restore(); return; }
    g.save(); g.globalAlpha = alpha;
    g.save(); g.translate(x + 5 + lift * 16, y + 6 + lift * 20); g.rotate(rot); g.scale(sx * (1 + lift * 0.06), sy * (1 + lift * 0.06)); g.drawImage(p.sh, -p.ox, -p.oy); g.restore();
    g.translate(x, y); g.rotate(rot); g.scale(sx * (1 + lift * 0.1), sy * (1 + lift * 0.1)); g.drawImage(p.img, -p.ox, -p.oy);
    g.restore();
  }

  // ---------- motif shapes (recipe: capsule fingers, irregular stars, birds) ----------
  function capsule(A, th, L, w) {
    const d = [Math.sin(th), -Math.cos(th)], n = [-d[1], d[0]], T = [A[0] + d[0] * (L - w / 2), A[1] + d[1] * (L - w / 2)], pts = [];
    pts.push([A[0] + n[0] * w * 0.42, A[1] + n[1] * w * 0.42]);
    pts.push([A[0] + d[0] * L * 0.5 + n[0] * w * 0.55, A[1] + d[1] * L * 0.5 + n[1] * w * 0.55]);
    for (let k = 0; k <= 6; k++) { const a = Math.atan2(n[1], n[0]) - k / 6 * Math.PI; pts.push([T[0] + Math.cos(a) * w / 2, T[1] + Math.sin(a) * w / 2]); }
    pts.push([A[0] + d[0] * L * 0.5 - n[0] * w * 0.55, A[1] + d[1] * L * 0.5 - n[1] * w * 0.55]);
    pts.push([A[0] - n[0] * w * 0.42, A[1] - n[1] * w * 0.42]);
    return pts;
  }
  function algaePath(len, width, lobes, seed, bend) {
    const r = M.rng(seed), p = new Path2D(), sp = (u) => [Math.sin(u * 1.6) * bend * len * 0.25, -u * len];
    p.addPath(cut(capsule(sp(0), bend * 0.2, len, width * 0.24), seed, 16, 2));
    const n = Math.round(lobes * 2);
    for (let k = 0; k < n; k++) { const u = 0.12 + 0.78 * k / Math.max(1, n - 1), side = k % 2 ? 1 : -1, A = sp(u);
      const th = side * (1.05 - 0.55 * u) + bend * 0.2 + (r() - 0.5) * 0.25, L = width * (1.0 - 0.45 * u) * (0.8 + r() * 0.3), w = width * (0.34 - 0.12 * u);
      p.addPath(cut(capsule(A, th, L, w), seed + k * 11, 15, 1.8)); }
    return p;
  }
  const fingerAlgae = (k, len, width, lobes, bend, col) => { const w = 2 * (width * 1.25 + len * 0.3) + 40, h = len + width * 0.9 + 40;
    return piece(`af${k}|${len}|${col}`, w, h, w / 2, h - width * 0.3 - 16, col, algaePath(len, width, lobes, k * 7 + 3, bend)); };
  // the broad lobed algae of the late cut-outs (1953 poster): a thick stem whose two edges swell into round lobes
  // that alternate left/right, deep scissor notches between them, a rounded tip. One closed polygon, then P.cut.
  function lobedPts(len, width, lobes, seed, bend) {
    const r = M.rng(seed), N = 72, ph = 1 + (r() - 0.5) * 0.25, aL = 0.85 + r() * 0.3, aR = 0.85 + r() * 0.3, R = [], Lf = [];
    const sp = (u) => [Math.sin(u * 1.7) * bend * len * 0.28, -u * len];
    for (let i = 0; i <= N; i++) {
      const u = i / N, A = sp(u), B = sp(Math.min(1, u + 0.01)), dx = B[0] - A[0], dy = B[1] - A[1], dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl;
      const taper = Math.sqrt(Math.max(0, 1 - Math.pow(u, 6))), stem = width * (0.13 - 0.05 * u) * taper;
      const env = width * 0.52 * (1 - 0.4 * u) * taper * clamp((u - 0.05) / 0.06);
      const lo = (q) => Math.pow(Math.max(0, Math.sin(Math.PI * (lobes * 1.9 * u + q))), 0.42);
      const oR = stem + env * aR * lo(0), oL = stem + env * aL * lo(ph);
      const tx = dx / dl, ty = dy / dl, sR = (oR - stem) * 0.55, sL = (oL - stem) * 0.55;   // lobes sweep up toward the tip, like leaves
      R.push([A[0] + nx * oR + tx * sR, A[1] + ny * oR + ty * sR]); Lf.push([A[0] - nx * oL + tx * sL, A[1] - ny * oL + ty * sL]);
    }
    return R.concat(Lf.reverse());
  }
  const lobedAlgae = (k, len, width, lobes, bend, col) => { const w = 2 * (width * 0.7 + len * 0.3 * Math.abs(bend)) + 60, h = len + 60;
    return piece(`al${k}|${len}|${width}|${col}`, w, h, w / 2, h - 30, col, cut(lobedPts(len, width, lobes, k * 7 + 3, bend), k * 3 + 1, 15, 2)); };
  const algae = lobedAlgae;
  const starPts = (k, r0, r1, n) => { const r = M.rng(k * 31 + 5), pts = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU + (r() - 0.5) * 0.25, rr = (i % 2 ? r1 : r0) * (0.75 + r() * 0.45); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); } return pts; };
  const star = (k, r0, col, n = 5) => piece(`st${k}|${r0}|${col}`, r0 * 2.6 + 30, r0 * 2.6 + 30, r0 * 1.3 + 15, r0 * 1.3 + 15, col, cut(starPts(k, r0, r0 * 0.42, n), k * 17, 14, 1.8));
  const bird = (col) => piece('bird' + col, 190, 110, 110, 50, col, (() => { const p = new Path2D(), q = cutPts([[0, 0], [-26, -14], [-58, -10], [-34, 2], [-62, 18], [-18, 10], [0, 22], [24, 8], [50, 12], [30, -2], [44, -18]], 99, 12, 1.6); const s = 1.5; p.addPath(pathOf(q.map(([x, y]) => [x * s, y * s]))); return p; })());
  const blob = (k, r0, col) => piece(`bl${k}|${r0}|${col}`, r0 * 2.6 + 30, r0 * 2.6 + 30, r0 * 1.3 + 15, r0 * 1.3 + 15, col, (() => { const r = M.rng(k * 13 + 1), pts = []; const n = 9; for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = r0 * (0.7 + r() * 0.45); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.8]); } return cut(pts, k, 14, 2.4); })());
  const quad = (k, s, col) => piece(`q${k}|${s}|${col}`, s * 1.6 + 30, s * 1.6 + 30, s * 0.8 + 15, s * 0.8 + 15, col, (() => { const r = M.rng(k * 3 + 7), j = () => (r() - 0.5) * s * 0.22; return cut([[-s / 2 + j(), -s / 2 + j()], [s / 2 + j(), -s / 2 + j()], [s / 2 + j(), s / 2 + j()], [-s / 2 + j(), s / 2 + j()]], k + 50, 20, 2); })());
  const leaf = (k, L, wd, col) => piece(`lf${k}|${L}|${col}`, L * 2 + 30, L * 2 + 30, L + 15, L + 15, col, cut(capsule([0, 0], 0, L, wd), k * 5 + 1, 14, 1.6));

  // ---------- fields (abutting gouache sheets) ----------
  const FC = {};
  function field(key, pts, col) { const k = key + col; return FC[k] || (FC[k] = { path: cut(pts, key.length * 13 + Math.round(pts[0][0] + pts[1][1]), 26, 2.4), col }); }
  // painted sheets: colour + gouache streaks pre-blended once per colour (overlay baked at load, not per frame)
  const PAT = {}, BAKE = {};
  function baked(col, v) { const k = col + (v ? 'v' : ''); return BAKE[k] || (BAKE[k] = mk(W, H, (x) => { x.fillStyle = col; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'overlay';
    if (v) { x.globalAlpha = 0.5; x.drawImage(GOV, 0, 0); } x.globalAlpha = 0.55; x.drawImage(GO, 0, 0); })); }
  function paint(g, col, v) { const k = col + (v ? 'v' : ''); return PAT[k] || (PAT[k] = g.createPattern(baked(col, v), 'no-repeat')); }
  function fillField(g, f, streakV) { g.fillStyle = paint(g, f.col, !!streakV); g.fill(f.path); }
  function fillRect(g, col, x, y, w, h) { g.drawImage(baked(col, false), x, y, w, h, x, y, w, h); }
  // Polynesia checker (two blues), cached per colour pair
  const CHK = {};
  function checker(a, b, cw = 240, chh = 236) {
    const k = a + b; if (CHK[k]) return CHK[k];
    return (CHK[k] = mk(W, H, (g) => { g.fillStyle = a; g.fillRect(0, 0, W, H); const ov = () => { g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.55; g.drawImage(GO, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
      for (let j = 0; j < Math.ceil(H / chh); j++) for (let i = 0; i < Math.ceil(W / cw); i++) { if ((i + j) % 2 === 0) continue; const x = i * cw, y = j * chh, r = M.rng(i * 7 + j * 31);
        g.fillStyle = b; g.fill(cut([[x - 2 + r() * 4, y - 2], [x + cw + 2, y + r() * 4 - 2], [x + cw + r() * 4, y + chh + 2], [x - 2, y + chh + r() * 4]], i * 13 + j, 22, 2)); } ov(); }));
  }

  // ---------- cut-paper lettering ----------
  const WC = {};
  function word(str, size, col, seed) {
    const k = str + '|' + size + '|' + col; if (WC[k]) return WC[k];
    const g0 = mk(4, 4).getContext('2d'); const tw = M.measure(g0, str, { size, family: D });
    const pad = Math.round(size * 0.22) + 8, w = tw + pad * 2, h = size * 1.55 + pad;
    const img = mk(w, h, (g) => { M.text(g, str, pad, pad + size * 1.0, { size, family: D, color: col }); });
    const p = finish(img, 0.4, Math.max(1.6, size * 0.016), seed, lum(col) > 0.6);
    p.ox = pad; p.oy = pad + size * 1.0; p.w = tw;
    return (WC[k] = p);
  }
  // lay out words in a box, choose size, cache
  const LC = {};
  function layout(key, g, words, maxW, maxH, sizes, align = 'left', shrink = true) {
    if (LC[key]) return LC[key];
    let best;
    for (const s of sizes) {
      const L = M.layoutWords(g, words, { size: s, family: D, maxW, lineH: 1.16, align });
      const wd = Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x));
      best = { L, s, w: wd, h: (L.rows - 1) * s * 1.16 + s * 0.9 };
      if (best.h <= maxH && wd <= maxW + 1 && L.rows <= 4) break;
    }
    // nothing in the list fits (long title, long word): keep shrinking, but never below a readable floor
    const floor = Math.max(56, sizes[sizes.length - 1] * 0.6);
    while (shrink && (best.h > maxH || best.w > maxW + 1) && best.s > floor) {
      const s = Math.max(floor, Math.round(best.s * 0.92)), L = M.layoutWords(g, words, { size: s, family: D, maxW, lineH: 1.16, align });
      best = { L, s, w: Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x)), h: (L.rows - 1) * s * 1.16 + s * 0.9 };
    }
    const r = M.rng(key.length * 31 + Math.round(maxW));
    best.L.forEach((w) => { w.rot = (r() - 0.5) * 0.05; w.dy = (r() - 0.5) * 6; w.sg = r() < 0.5 ? -1 : 1; });
    return (LC[key] = best);
  }
  // paste the words: each word is a cut piece slapped onto its timestamp (lift → pinned in 0.22 s)
  function paste(g, T, ox, oy, t, o = {}) {
    for (const w of T.L) {
      const hero = !o.plain && M.hero(w.w);
      const col = hero ? C.yel : (o.color || C.white);
      const p = word(w.w, T.s, col, Math.round(T.s) + w.w.length * 3);
      const x = ox + w.x, y = oy + w.y + w.dy;
      const lt = t - ((w.s ?? -9) - 0.06);
      if (lt < 0) { g.save(); g.globalAlpha = o.ghost ?? 0.13; g.drawImage(p.img, Math.round(x - p.ox), Math.round(y - p.oy)); g.restore(); continue; }
      const lift = 1 - M.ease.outQuint(clamp(lt / 0.22));
      const peel = o.out || 0;
      if (peel >= 1) continue;
      const cx = x + p.w / 2;
      const pc = p.c || (p.c = { img: p.img, sh: p.sh, ox: p.ox + p.w / 2, oy: p.oy });
      put(g, pc, cx, y - peel * 60, peel || lift ? w.rot + lift * 0.12 * w.sg + peel * 0.2 * w.sg : w.rot, 1, 1 - peel, lift + peel * 0.8, 1, true);
    }
  }
  function hand(g, str, x, y, size, col, align = 'left', a = 1) { g.save(); g.globalAlpha = a; M.text(g, str, x, y, { size, family: HW, weight: 700, color: col, align }); g.restore(); }

  // ---------- motif fields by section (each animates in its own logic) ----------
  const SWAY = (t, ph) => Math.sin(t * 2.8 + ph) * 0.11 + 0.05 * M.pulse(t, BEATS, 6) * (Math.sin(ph * 3) > 0 ? 1 : -1);
  function scatter(g, R, t, t0, seed, cols, max = 7) {   // one paper piece pinned per downbeat (Jazz scatter)
    const n = Math.min(max, cnt(DOWNS, t0, t)), r = M.rng(seed);
    const ds = DOWNS.filter((d) => d >= t0).slice(0, n);
    for (let i = 0; i < n; i++) {
      const x = lerp(R[0] + 70, R[2] - 70, r()), y = lerp(R[1] + 70, R[3] - 70, r()), kind = Math.floor(r() * 4), col = cols[Math.floor(r() * cols.length)], rot = r() * TAU, s = 26 + r() * 30;
      const lt = t - ds[i], lift = 1 - M.ease.outQuint(clamp(lt / 0.25));
      const p = kind === 0 ? star(seed + i, s, col, 5 + (i % 3)) : kind === 1 ? blob(seed + i, s, col) : kind === 2 ? leaf(seed + i, s * 2.4, s * 0.9, col) : quad(seed + i, s * 1.5, col);
      put(g, p, x, y - lift * 30, rot, 1, 1, lift, 1, true);
    }
  }
  function motif(g, kind, R, t, t0, seed, c) {
    const [x0, y0, x1, y1] = R, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2;
    const r = M.rng(seed);
    if (kind === 'polynesia' || kind === 'sea' || kind === 'oceania') {
      const pair = kind === 'polynesia' ? [C.cobalt, C.sky] : kind === 'sea' ? [C.green, C.sky] : [C.sky, C.white];
      g.drawImage(checker(pair[0], pair[1]), x0, y0, w, h, x0, y0, w, h);
      const fc = kind === 'oceania' ? C.black : kind === 'sea' ? C.yel : C.white;
      // two algae swaying around their roots, curl breathing in scaleX (recipe)
      const n = w > 900 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const big = i === (seed % n), len = big ? Math.min(h * 0.92, 720) : Math.min(h * 0.5, 280 + r() * 100), x = lerp(x0 + 170, x1 - 170, n === 1 ? 0.5 : i / (n - 1)) + (r() - 0.5) * 60, y = y1 + (big ? 20 : -r() * h * 0.1);
        const p = algae(seed + i, Math.round(len), Math.round(big ? 300 : 150 + r() * 60), (big ? 2.5 : 1.5) + Math.round(r() * 2) / 2, (r() - 0.5) * 0.8, i === 1 ? (kind === 'oceania' ? C.yel : C.pink) : fc);
        put(g, p, x, y, SWAY(t, i * 1.7 + seed), 0.93 + 0.07 * Math.sin(t * 3.6 + i), 1);
      }
      // a white bird crossing, wings beating (scaleY .55+.45cos 13t), flap kicked on beats
      const bx = lerp(x0 + 120, x1 - 120, 0.5 + 0.4 * Math.sin(t * 0.5 + seed)), by = y0 + 120 + Math.sin(t * 2.4 + seed) * 14, fl = 0.55 + 0.45 * Math.cos(t * 13 + seed) - 0.2 * c.beat;
      put(g, bird(kind === 'oceania' ? C.black : C.white), bx, by, -0.15 + Math.sin(t * 2) * 0.08, 1, Math.max(0.2, fl), 0.3);
      scatter(g, R, t, t0, seed + 9, kind === 'polynesia' ? [C.white, C.yel] : [C.white, C.pink, C.cobalt]);
    } else if (kind === 'arabesque') {   // Harmony in Red: cobalt arabesques on red, growing leaf by leaf on beats
      fillRect(g, C.red, x0, y0, w, h);
      const nb = cnt(BEATS, t0 - 0.01, t) + 3;
      const stems = 3;
      for (let s = 0; s < stems; s++) {
        const bx = lerp(x0 + w * 0.2, x1 - w * 0.2, stems === 1 ? 0.5 : s / (stems - 1)), ph = s * 2.1 + seed;
        for (let k = 0; k < 9; k++) {
          const idx = s + k * stems; if (idx > nb * 2) break;
          const u = k / 8, y = y1 - 40 - u * (h - 120), x = bx + Math.sin(u * 4.2 + ph) * w * 0.12;
          const born = BEATS.filter((b) => b >= t0)[Math.floor(idx / 2)] ?? t0, lift = 1 - M.ease.outQuint(clamp((t - born) / 0.25));
          const side = k % 2 ? 1 : -1, sw = 0;
          put(g, leaf(seed + s * 20 + k, 70 + (1 - u) * 50, 34 + (1 - u) * 14, C.cobalt), x, y, side * (0.9 - u * 0.3) + sw, 1, 1, lift, 1, true);
          if (k % 3 === 1) put(g, blob(seed + k * 3 + s, 26, k % 2 ? C.yel : C.white), x + side * 70, y - 30, 0, 1, 1, lift, 1, true);
        }
      }
    } else if (kind === 'icarus' || kind === 'icarusB') {   // cobalt night with yellow stars popping on beats; the sub-fields swap colour on downbeats
      const sw = cnt(DOWNS, 0, t), PAL = kind === 'icarus' ? [C.cobalt, C.black, C.red, C.cobalt] : [C.black, C.cobalt, C.green, C.cobalt];
      const half = y0 + h * 0.5;
      fillField(g, field('ic' + seed + 'a', [[x0, y0], [x1, y0], [x1, half + 18], [x0, half - 18]], PAL[sw % 4]));
      fillField(g, field('ic' + seed + 'b', [[x0, half - 18], [x1, half + 18], [x1, y1], [x0, y1]], PAL[(sw + 1) % 4]));
      // per-plate composition from the seed: one large lobed form rising off the bottom edge (cropped by it),
      // 0-2 companions of other scales and lobe counts, sometimes one hanging from the top; never a tiled row
      const wide = w > 1200, rs = M.rng(seed * 13 + 7), mainX = lerp(x0 + w * (wide ? 0.18 : 0.3), x1 - w * (wide ? 0.18 : 0.3), rs());
      const big = Math.min(h * (1.0 + rs() * 0.2), 760), bw = Math.min(big * (0.5 + rs() * 0.2), w * (wide ? 0.32 : 0.62));
      const forms = [{ x: mainX, y: y1 + big * 0.12, len: big, wd: bw, lob: 2 + Math.round(rs() * 3) / 2, col: [C.white, C.yel, C.org, C.pink, C.white, C.yel][(seed + Math.floor(rs() * 3)) % 6], up: true }];
      const comp = [C.pink, C.yel, C.white, C.sky].filter((q) => q !== forms[0].col);
      const nc = wide ? 1 + Math.floor(rs() * 2) : Math.floor(rs() * 2);
      for (let i = 0; i < nc; i++) {
        const sideX = (mainX - x0) / w > 0.5 ? -1 : 1, hang = i === 1 || (!wide && rs() < 0.4), len = big * (0.38 + rs() * 0.3);
        forms.push({ x: mainX + sideX * w * (0.24 + i * 0.2 + rs() * 0.08), y: hang ? y0 - 10 : y1 + 10, len, wd: len * (0.45 + rs() * 0.35), lob: 1.5 + Math.round(rs() * 2) / 2,
          col: comp[(seed + i) % comp.length], up: !hang });
      }
      const ns = Math.min(4 + (seed % 5), cnt(BEATS, t0 - 0.01, t) + 3);
      for (let i = 0; i < ns; i++) {
        const sx = lerp(x0 + 90, x1 - 90, r()), sy = lerp(y0 + 80, y0 + h * 0.62, r()), rr = 22 + r() * 46;
        const s = 0.82 + 0.22 * Math.sin(t * 7 + i * 1.9) + 0.12 * c.beat;
        put(g, star(seed + i, Math.round(rr), C.yel, 5 + (i % 3)), sx, sy, t * (i % 2 ? 0.8 : -0.6), s, s, 0);
      }
      forms.forEach((f, i) => {
        const hasRed = PAL[sw % 4] === C.red || PAL[(sw + 1) % 4] === C.red, hasBlue = PAL[sw % 4] === C.cobalt || PAL[(sw + 1) % 4] === C.cobalt;
        const col = (f.col === C.pink || f.col === C.org) && hasRed ? (i ? C.white : C.yel) : f.col === C.sky && hasBlue ? C.pink : f.col;
        const p = algae(seed + 40 + i, Math.round(f.len), Math.round(f.wd), f.lob, (rs() - 0.5) * 0.7, col);
        put(g, p, f.x, f.y, (f.up ? 0 : Math.PI) + SWAY(t, seed + i * 1.4) * (i ? 1.2 : 0.7) + 0.06 * c.down * (i % 2 ? -1 : 1), 0.95 + 0.05 * Math.sin(t * 3.6 + i), 1);
      });
    } else if (kind === 'circus') {   // the call: a red sun-star on yellow, breathing on every beat
      fillRect(g, C.yel, x0, y0, w, h);
      const s = 1 + 0.1 * c.beat;
      put(g, star(seed, Math.round(Math.min(w, h) * 0.3), C.red, 12), cx, (y0 + y1) / 2, t * 0.15, s, s, 0);
      put(g, star(seed + 1, Math.round(Math.min(w, h) * 0.12), C.cobalt, 7), cx, (y0 + y1) / 2, -t * 0.4, 1, 1, 0);
      scatter(g, R, t, t0, seed + 3, [C.black, C.cobalt, C.white], 6);
    } else if (kind === 'snail') {   // L'Escargot: a spiral of painted squares, one square pasted per beat
      g.drawImage(WALL, x0, y0, w, h, x0, y0, w, h);
      const ord = [C.org, C.green, C.pink, C.cobalt, C.yel, C.violet, C.red, C.black, C.sky];
      const nb = Math.min(22, cnt(BEATS, t0 - 0.01, t) + 4), cy = (y0 + y1) / 2, ds = BEATS.filter((b) => b >= t0);
      const sc = Math.min(w / 900, h / 560);
      for (let k = 21; k >= 0; k--) {
        if (k >= nb) continue;
        const a = -k * 0.6 + t * 0.03 + 0.05 * c.down, rad = (16 + k * 19) * sc, s = (62 + k * 7) * sc;
        const born = k < 4 ? t0 - 1 : (ds[k - 4] ?? t0), lift = 1 - M.ease.outQuint(clamp((t - born) / 0.25));
        put(g, quad(seed + k, Math.round(s), ord[k % ord.length]), cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, a * 0.5, 1, 1, lift);
      }
    } else if (kind === 'lagoon') {   // outro: pink and orange sheets, many algae, everything swaying harder
      const q = y0 + h * 0.55;
      fillField(g, field('lg' + seed, [[x0, y0], [x1, y0], [x1, q - 20], [x0, q + 20]], C.pink));
      fillField(g, field('lg' + seed + 'b', [[x0, q + 20], [x1, q - 20], [x1, y1], [x0, y1]], C.org));
      for (let i = 0; i < 3; i++) {
        const x = lerp(x0 + 140, x1 - 140, i / 2), y = i === 1 ? q + 40 : y1 - 30;
        put(g, algae(seed + i * 5, Math.round(h * 0.42), 120, 3, (i - 1) * 0.4, [C.white, C.green, C.cobalt][i]), x, y, SWAY(t, i * 2) * 1.3 + 0.06 * c.down, 0.93 + 0.07 * Math.sin(t * 3.6 + i), 1);
      }
      scatter(g, R, t, t0, seed + 7, [C.yel, C.white, C.cobalt], 8);
    }
  }

  // ---------- plates ----------
  // side plate: text field on one side (cobalt/black), motif field on the other; the seam is slanted
  function plate(g, key, side, textCol, motifKind, t, t0, seed, c, cap) {
    const fw = 1130 + (M.hash(seed) - 0.5) * 80, slant = (M.hash(seed + 1) - 0.5) * 70;
    let tf, R, TA;
    if (side === 'top') {
      const sy = (/icarus|lagoon/.test(motifKind) ? 630 : 700) + slant * 0.3;
      tf = field(key + 'T', [[-12, -12], [W + 12, -12], [W + 12, sy - slant * 0.5], [-12, sy + slant * 0.5]], textCol);
      R = [0, sy - 40, W, H]; TA = [LIN, MG, W - LIN, sy - 70];
    } else if (side === 'left') {
      tf = field(key + 'L', [[-12, -12], [fw + slant, -12], [fw - slant, H + 12], [-12, H + 12]], textCol);
      R = [fw - Math.abs(slant) - 30, 0, W, H]; TA = [LIN, MG, fw - Math.abs(slant) - 90, cap ? H - 226 : H - MG];
    } else {
      const xs = W - fw;
      tf = field(key + 'R', [[xs + slant, -12], [W + 12, -12], [W + 12, H + 12], [xs - slant, H + 12]], textCol);
      R = [0, 0, xs + Math.abs(slant) + 30, H]; TA = [xs + Math.abs(slant) + 90, MG, W - LIN, cap ? H - 226 : H - MG];
    }
    g.save(); g.beginPath(); g.rect(R[0], R[1], R[2] - R[0], R[3] - R[1]); g.clip();
    motif(g, motifKind, R, t, t0, seed, c);
    g.restore();
    fillField(g, tf, true);
    return TA;
  }
  const SEC = {
    verse: { motifs: ['polynesia', 'sea', 'oceania'], text: [C.cobalt, C.black] },
    pre: { motifs: ['arabesque'], text: [C.black, C.cobalt] },
    chorus: { motifs: ['icarus', 'icarusB'], text: [C.black, C.cobalt] },
    call: { motifs: ['circus'], text: [C.cobalt] },
    bridge: { motifs: ['snail'], text: [C.black] },
    outro: { motifs: ['lagoon', 'polynesia'], text: [C.cobalt, C.black] },
  };

  function drawLine(g, cue, k, t, c, opt) {
    const line = cue.lines[k]; if (!line) return;
    const sec = SEC[cue.section] || SEC.verse, ci = CUES.indexOf(cue), seed = ci * 17 + k * 5 + 1;
    const cap = capOver(line.t0 - 0.3, line.t1 + 0.3);
    const long = line.text.length > 30 || cue.hero;
    const side = long ? 'top' : (k + ci) % 2 ? 'right' : 'left';
    const mk2 = sec.motifs[(k + ci) % sec.motifs.length], tc = sec.text[(k + (cue.hero ? 1 : 0)) % sec.text.length];
    const t0 = opt.cueStart || mk2 === 'snail' ? cue.t0 : line.t0 - 0.3;
    const TA = plate(g, 'L' + seed, side, tc, mk2, t, t0, seed, c, cap);
    const maxW = TA[2] - TA[0], maxH = TA[3] - TA[1];
    const sizes = cue.hero ? [200, 180, 160, 145, 130, 118, 110] : [170, 150, 135, 122, 112];
    const T = layout(line.text + '|' + side + cap + maxW, g, line.words, maxW, maxH, sizes, 'left');
    const ox = TA[0], oy = TA[1] + (maxH - T.h) * 0.5 + T.s * 0.8;
    paste(g, T, ox, oy, t, { out: opt.out });
  }

  window.STYLE = {
    name: 'eramatisse',
    fonts: [`400 100px "${D}"`, `700 40px "${HW}"`],
    bg(g, c) {
      g.drawImage(WALL, 0, 0);
      // between cues (before the first one, gaps in a song): hold a finished Jazz plate of the film's name
      if (!c.cue && NAME) { const pre = !CUES.length || c.t < CUES[0].t0;
        window.STYLE.cues.title(g, { type: 'title', text: NAME, t0: pre ? 0 : -10, rest: pre ? '|r0' : '|r1' }, { ...c, lt: pre ? Math.max(0, c.t) : 10, dur: 1e6 }); }
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c, first = cue.t0 < 0.05, seed = first ? 3 : 8;
        // Jazz plate of three vertical fields: motif | text | motif
        const a = first ? 400 : 330, b = first ? 1520 : 1600;
        const L = [0, 0, a + 30, H], R = [b - 30, 0, W, H];
        g.save(); g.beginPath(); g.rect(...L.slice(0, 2), L[2], H); g.clip();
        if (first) { fillRect(g, C.red, 0, 0, a + 30, H); put(g, algae(seed, 560, 170, 4, 0.3, C.white), a * 0.5, H - 40, SWAY(t, 1), 0.93 + 0.07 * Math.sin(t * 3.6), 1); }
        else motif(g, 'polynesia', L, t, cue.t0, seed, c);
        g.restore();
        g.save(); g.beginPath(); g.rect(R[0], 0, W - R[0], H); g.clip();
        motif(g, first ? 'icarusB' : 'arabesque', R, t, first ? -2 : cue.t0, seed + 1, c);
        g.restore();
        fillField(g, field('T' + seed, [[a + 20, -12], [b + 10, -12], [b - 20, H + 12], [a - 10, H + 12]], first ? C.cobalt : C.black), true);
        const TA = [a + 80, MG + 90, b - 90, H - MG - 90];
        const words = cue.text.split(' ').map((w, i) => ({ w, s: (first ? -1.2 : cue.t0 + 0.2) + i * 0.16 }));
        const T = layout('title' + cue.text + (cue.rest || ''), g, words, TA[2] - TA[0], TA[3] - TA[1], [220, 200, 180, 160, 140, 125], 'center');
        const out = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
        paste(g, T, (TA[0] + TA[2]) / 2, TA[1] + (TA[3] - TA[1] - T.h) / 2 + T.s * 0.8, t, { out });
        const ka = clamp((first ? lt + 1 : lt - 0.1) / 0.2) * (1 - out);
        if (cue.kicker) hand(g, cue.kicker, (a + b) / 2, MG + 40, 54, C.white, 'center', ka);
        if (cue.sub) hand(g, cue.sub, (a + b) / 2, H - MG - 10, 46, C.white, 'center', clamp((first ? lt + 1 : lt - 0.6) / 0.2) * (1 - out));
      },

      lyric(g, cue, c) {
        const { t } = c;
        let li = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.3 <= t) li = i; });
        const line = cue.lines[li], next = cue.lines[li + 1];
        const exitT = next ? next.t0 - 0.3 : Infinity;
        // the new plate is laid over the old one from its side: a cut edge sweeps across in 0.32 s
        const st = line.t0 - 0.3, p = li === 0 && st <= cue.t0 + 0.05 ? 1 : M.ease.outQuint(clamp((t - st) / 0.32));
        if (p < 1 && li > 0) drawLine(g, cue, li - 1, t, c, { out: M.ease.inExpo(clamp((t - st) / 0.18)) });
        g.save();
        if (p < 1) { const xw = p * (W + 200) - 100, ccp = new Path2D(); const r = M.rng(li + 3); ccp.moveTo(-20, -20); ccp.lineTo(xw + (r() - 0.5) * 40, -20); for (let y = 0; y <= H + 40; y += 90) ccp.lineTo(xw + (r() - 0.5) * 40, y); ccp.lineTo(-20, H + 40); ccp.closePath();
          g.save(); g.fillStyle = 'rgba(10,20,40,0.25)'; g.translate(8, 0); g.fill(ccp); g.restore(); g.clip(ccp); }
        drawLine(g, cue, li, t, c, { out: 0, cueStart: li === 0 });
        g.restore();
        void exitT;
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c, ci = CUES.indexOf(cue), seed = ci * 11 + 2;
        const call = cue === CALL;
        const kinds = ['polynesia', 'arabesque', 'icarus', 'sea', 'snail', 'lagoon'];
        // plate: motif field right, a pinned paper sheet on the left carries the claim
        const R = [1180, 0, W, H];
        g.save(); g.beginPath(); g.rect(R[0] - 60, 0, W, H); g.clip(); motif(g, call ? 'icarus' : kinds[ci % kinds.length], [R[0] - 60, 0, W, H], t, cue.t0, seed, c); g.restore();
        fillField(g, field('F' + seed, [[-12, -12], [1220, -12], [1180, H + 12], [-12, H + 12]], call ? C.cobalt : [C.yel, C.green, C.pink, C.org][ci % 4]));
        const sheetCol = call ? C.black : C.white, ink = call ? C.white : C.ink, bigCol = call ? C.yel : C.cobalt;
        const sp = piece('sheet' + seed + sheetCol, 1100, 900, 550, 450, sheetCol, cut([[-490, -400], [495, -405], [490, 398], [-488, 402]], seed, 30, 3), call ? 0.4 : 0.6);
        const inn = M.ease.outQuint(clamp(lt / 0.3)), out = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
        const lift = 1 - inn + out;
        const sx = 610, sy = 540;
        g.save(); g.translate(0, -out * 80);
        put(g, sp, sx, sy, -0.02 + (1 - inn) * 0.06 + out * 0.08, 1, 1, lift);
        if (inn > 0.5 && out < 0.6) {
          const words = cue.big.split(' ').map((w, i) => ({ w, s: cue.t0 + 0.15 + i * 0.14 }));
          const T = layout('fact' + cue.big, g, words, 860, 360, [240, 220, 200, 180, 160, 140], 'left');
          const lines = M.wrap(g, cue.label, 840, { size: 62, family: HW, weight: 700 }).slice(0, 3);
          const tot = 70 + T.h + 70 + lines.length * 68 + (cue.note ? 64 : 0);
          const top = Math.max(200, 540 - tot / 2) + 70;
          if (cue.kicker) hand(g, cue.kicker, 180, top - 34, 56, ink);
          paste(g, T, 180, top + T.s * 0.8, t, { color: bigCol, plain: true });
          const ly = top + T.h + 100;
          lines.forEach((l, i) => hand(g, l, 180, ly + i * 68, 62, ink, 'left', clamp((lt - 0.45 - i * 0.1) / 0.15)));
          if (cue.note) hand(g, cue.note, 180, ly + lines.length * 68 + 30, 46, call ? C.yel : C.cobalt, 'left', clamp((lt - 0.7) / 0.15));
        }
        g.restore();
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c, ci = CUES.indexOf(cue);
        const out = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
        // four abutting sheets, each slapped on with its item
        // grid of abutting sheets sized to the item count: 1-3 in a row, 4 as 2x2, 5-6 as 3 + 2/3 (a short last row widens)
        const mot = [C.yel, C.pink, C.white, C.yel], n = cue.items.length, nc = n <= 3 ? n : n === 4 ? 2 : 3, nr = Math.ceil(n / nc), gh = H / nr;
        // a caption strip runs along the bottom: the last row of sheets keeps its paper but sets its figure, label and motif above the strip
        const capB = capOver(cue.t0, cue.t1) ? H - MG - 120 : H;
        cue.items.forEach((it, k) => {
          const row = Math.floor(k / nc), col = k - row * nc, inRow = Math.min(nc, n - row * nc), gw = W / inRow;
          const x0 = col * gw, y0 = row * gh, yb = Math.min(y0 + gh, capB), ch = yb - y0, on = t >= it.t - 0.05, dark = nc === 3 ? (row + col) % 2 : k % 2;
          const f = field(n === 4 ? 'FS' + k : 'FS' + n + '|' + k, [[x0 - 12, y0 - 12], [x0 + gw + 12, y0 - 12], [x0 + gw + 12, y0 + gh + 12], [x0 - 12, y0 + gh + 12]], on ? (dark ? C.black : C.cobalt) : C.wall);
          if (!on) return;
          const l2 = t - it.t, inn = M.ease.outQuint(clamp(l2 / 0.22));
          g.save(); g.translate(x0 + gw / 2, y0 + gh / 2); g.scale(1 + (1 - inn) * 0.05, 1 + (1 - inn) * 0.05); g.translate(-x0 - gw / 2, -y0 - gh / 2);
          g.save(); g.shadowColor = 'rgba(10,20,40,0.3)'; g.shadowBlur = 6; g.shadowOffsetX = 6; g.shadowOffsetY = 8; g.fillStyle = f.col; g.fill(f.path); g.restore();
          fillField(g, f, true);
          // motif: a star or algae in the far corner of the sheet
          const mx = k % 2 ? x0 + gw - 150 : x0 + 150, my = y0 + 150;
          put(g, k % 2 ? star(70 + k, 60, mot[k % 4], 6) : algae(80 + k, ch < gh ? Math.round(Math.min(200, ch * 0.5)) : 200, 90, 2.5, 0.3, mot[k % 4]), mx, k % 2 ? my : yb - 40, k % 2 ? t * 0.5 : SWAY(t, k), 1, 1, 0);
          const bw = Math.max(gw - 2 * MG - 120, gw - 150);
          const T = layout('fs' + it.big + (n === 4 ? '' : '|' + Math.round(bw)), g, (M.measure(g, it.big, { size: 110, family: D }) <= bw ? [it.big] : it.big.split(' ')).map((w) => ({ w, s: it.t })), bw, 220, [170, 150, 135, 120, 110], 'center');
          const by = y0 + ch / 2 + 10 - (T.L.rows - 1) * T.s * 0.58;
          paste(g, T, x0 + gw / 2, by, t, { color: C.white, plain: true, out });
          const ll = M.wrap(g, it.label || '', gw - 110, { size: 52, family: HW, weight: 700 }).slice(0, 2);
          ll.forEach((l, i) => hand(g, l, x0 + gw / 2, by + (T.L.rows - 1) * T.s * 1.16 + 100 + i * 54, 52, C.white, 'center', clamp((l2 - 0.12) / 0.12) * (1 - out)));
          g.restore();
        });
        if (cue.kicker) { const kw = M.measure(g, cue.kicker, { size: 48, family: HW, weight: 700 }) + 60;
          const ky = nr > 1 ? H / 2 : capB < H ? capB - 70 : H - MG - 30;   // one row of sheets: the seam would cut through the figures, pin it low
          put(g, piece('kick' + ci, kw + 40, 110, kw / 2 + 20, 55, C.yel, cut([[-kw / 2, -36], [kw / 2, -38], [kw / 2, 36], [-kw / 2, 38]], ci, 22, 2)), W / 2, ky, -0.03, 1, 1, 0);
          hand(g, cue.kicker, W / 2, ky + 16, 48, C.ink, 'center'); }
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const inn = M.ease.outQuint(clamp(lt / 0.25)), out = M.ease.inExpo(M.map(lt, dur - 0.18, dur));
        const tw0 = M.measure(g, cue.text, { size: 46, family: HW, weight: 700 }), size = Math.max(32, Math.min(46, 46 * (W - 2 * MG - 90) / tw0));
        const tw = M.measure(g, cue.text, { size, family: HW, weight: 700 }), w = tw + 70;
        const p = piece('cap' + cue.t0, w + 40, 120, 20, 60, C.white, cut([[0, -40], [w, -44], [w + 4, 40], [0, 42]], Math.round(cue.t0), 24, 2.2), 0.4);
        const y = H - MG - 44;
        g.save(); g.translate(0, out * 40); g.globalAlpha = 1 - out;
        put(g, p, MG - 20, y, -0.01 + (1 - inn) * 0.04, 1, 1, 1 - inn);
        if (inn > 0.4) hand(g, cue.text, MG + 15, y + 15, size, C.ink);
        g.restore();
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        // closing plate: snail on the right, cobalt field with the name, a black strip with the date
        const R = [1260, 0, W, H];
        g.save(); g.beginPath(); g.rect(R[0] - 40, 0, W, H); g.clip(); motif(g, 'snail', [R[0] - 40, 0, W, H], t, cue.t0 - 2, 91, c); g.restore();
        // the black strip only when there is a date or a line of detail to carry; otherwise one cobalt field
        const strip = !!(cue.date || cue.sub);
        if (strip) {
          fillField(g, field('CT', [[-12, -12], [1300, -12], [1270, 700], [-12, 712]], C.cobalt), true);
          fillField(g, field('CB', [[-12, 712], [1270, 700], [1250, H + 12], [-12, H + 12]], C.black), true);
        } else fillField(g, field('CTF', [[-12, -12], [1300, -12], [1250, H + 12], [-12, H + 12]], C.cobalt), true);
        const lines = (cue.text || NAME).split('|').map((s) => s.trim()).filter(Boolean);
        const lay = (f) => lines.map((l, i) => layout('cta' + l + (f === 1 && strip ? '' : '|' + f + strip), g, l.split(' ').map((w, j) => ({ w, s: cue.t0 + 0.3 + i * 0.35 + j * 0.15 })),
          1060, (strip ? 200 : (H - 2 * MG - 120) / lines.length) * f, (strip ? [170, 150, 135, 120] : [200, 180, 170, 150, 135, 120]).map((s) => Math.round(s * f)), 'left', !(f === 1 && strip)));
        const blockH = (Ts) => Ts.reduce((a, T) => a + T.L.rows * T.s * 1.16, 0) - Ts[Ts.length - 1].s * 0.26;
        const bottom = strip ? 690 : H - MG;
        let Ts = lay(1);
        for (const f of [0.85, 0.72, 0.6]) { if (!Ts.length || MG + 150 - Ts[0].s * 0.8 + blockH(Ts) <= bottom) break; Ts = lay(f); }
        let y = MG + 150;
        if (!strip && Ts.length) y = Math.max(y, (MG + bottom) / 2 - blockH(Ts) / 2 + Ts[0].s * 0.8);
        Ts.forEach((T) => { paste(g, T, MG + 10, y, t, { plain: true }); y += T.L.rows * T.s * 1.16; });
        if (cue.kicker) hand(g, cue.kicker, MG + 10, MG + 20, 44, C.white, 'left', clamp((lt - 0.8) / 0.2));
        if (cue.date) { const T = layout('ctad' + cue.date, g, cue.date.split(' ').map((w, j) => ({ w, s: cue.t0 + 1.2 + j * 0.15 })), 1080, 140, [112, 104, 96, 88], 'left');
          paste(g, T, MG + 10, 760 + T.s * 0.8, t, { color: C.yel, plain: true }); }
        if (cue.sub) {
          const so = { size: 40, family: HW, weight: 700 }, parts = cue.sub.split(' · ');
          let sl = [parts.slice(0, 2).join(' · '), parts.slice(2).join(' · ')].filter(Boolean);
          if (sl.some((l) => M.measure(g, l, so) > 1120)) sl = M.wrap(g, cue.sub, 1120, so).slice(0, 2);
          const sy = cue.date ? 950 : 840;
          sl.forEach((l, i) => hand(g, l, MG + 10, sy + i * 44, 40, C.white, 'left', clamp((lt - 1.8 - i * 0.2) / 0.2)));
        }
      },
    },
    post(g, c) {
      // no film grain: the paper, gouache streaks and pinned shadows are baked into every sheet at load
    },
  };
})();
