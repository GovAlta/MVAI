/* STYLE: erachagall — "Memory Space": an oil painting of remembered space (Chagall's poetic period language).
 * Ported from the huashu-art-motion recipe 49_chagall (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf).
 * Kept from the source scene: the stroke re-paint pass (paint(): sample the clean form, re-stroke it with curved,
 * colour-jittered strokes along a flow field, plus a fine canvas weave), translucent emotional colour zones laid
 * independently of objects, a street of houses that bends and tilts on its own axes, a remembered door/house hung
 * in the air, an oversized bouquet, light fragments drifting. Not kept: the moving-box story or any figure.
 * Style language (recipe: space obeys emotion; colour fields carry the mood; deformed but recognisable objects):
 *   weave -> contour-following field strokes + border impasto -> objects re-stroked along their direction (cached at load) -> loose ink drawing -> weave + grain.
 * Motion: nothing has gravity. Words float up into a tilted line and drift away upward; houses hang upside down and
 * bob; the segmented colour wheel turns one step per downbeat, so colour slides across objects; a remembered window
 * lights on every beat; a new floating object arrives with every sung line; plates open as a ragged circle (iris).
 * Accent: chrome yellow = the hero word / the date (one meaning: what matters most). Text is cream with an ink line.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const C = {
    ultra: '#203C8E', calm: '#18256C', indigo: '#141C4C', cobalt: '#2E57B0', violet: '#5B3D8E', dviolet: '#2E1F5E',
    verm: '#C4382C', crim: '#9A2440', emer: '#1F7356', demer: '#123F3A', yellow: '#F2C53D', ochre: '#C99A42',
    cream: '#F5EBD3', rose: '#E19BA8', lilac: '#9C80BE', ink: '#17142B', slate: '#22344E', teal: '#2C626A',
  };
  const FD = 'Fraunces';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn && fn(cv.getContext('2d', { willReadFrequently: true }), w, h); return cv; };
  const hstr = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

  // ---------- form helpers ----------
  function smoothClosed(g, pts) {
    const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m = mid(pts[n - 1], pts[0]); if (g.beginPath) g.beginPath(); g.moveTo(m[0], m[1]);
    for (let i = 0; i < n; i++) { const p = pts[i], q = mid(p, pts[(i + 1) % n]); g.quadraticCurveTo(p[0], p[1], q[0], q[1]); }
    g.closePath();
  }
  function blobPts(cx, cy, rx, ry, seed, wob = 0.16, n = 11) {
    const r = M.rng(seed), pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.2, k = 1 + (r() - 0.5) * 2 * wob; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    return pts;
  }
  function blob(g, cx, cy, rx, ry, seed, col, wob = 0.16, n = 11) { smoothClosed(g, blobPts(cx, cy, rx, ry, seed, wob, n)); g.fillStyle = col; g.fill(); }
  const pathOf = (pts) => { const p = new Path2D(); smoothClosed(p, pts); return p; };
  // an irregular painted edge between two points: wobble plus the odd jog, so a field border is never a ruled line
  function edgePts(ax, ay, bx, by, n, amp, r) {
    const pts = [], L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L, ny = (bx - ax) / L;
    for (let i = 0; i <= n; i++) { const u = i / n, j = (r() - 0.5) * 2 * amp + (r() < 0.18 ? (r() - 0.5) * amp * 3 : 0); pts.push([ax + (bx - ax) * u + nx * j, ay + (by - ay) * u + ny * j]); }
    return pts;
  }
  // the text-bearing colour field, cut by section as a diagonal band, a wedge from off-frame or a half-plane. It is fitted
  // around the text rectangle R=[x0,y0,x1,y1] so every word sits inside an irregular zone (never a centred oval).
  function calmPoly(cs, R, seed) {
    const r = M.rng(seed), cx = (R[0] + R[2]) / 2, cy = (R[1] + R[3]) / 2, amp = 24, mar = 34 + amp, Lg = 2800;
    const corners = [[R[0], R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]]];
    if (cs.kind === 'wedge') {
      const [ax, ay] = cs.apex, c0 = Math.atan2(cy - ay, cx - ax);
      let h = 0; for (const [x, y] of corners) { let d = Math.atan2(y - ay, x - ax) - c0; d = Math.atan2(Math.sin(d), Math.cos(d)); h = Math.max(h, Math.abs(d) + mar / Math.hypot(x - ax, y - ay)); }
      const a1 = c0 - h - (cs.extra || 0), a2 = c0 + h + (cs.extra2 || 0), F = 4200;
      const e1 = edgePts(ax, ay, ax + Math.cos(a1) * F, ay + Math.sin(a1) * F, 22, amp, r), e2 = edgePts(ax + Math.cos(a2) * F, ay + Math.sin(a2) * F, ax, ay, 22, amp, r);
      return e1.concat(e2.slice(0, -1));
    }
    const a = cs.ang, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, s = cs.side || 1;
    if (cs.kind === 'half') {
      let h = 0; for (const [x, y] of corners) h = Math.max(h, -s * ((x - cx) * nx + (y - cy) * ny));
      const o = -(h + mar + (cs.extra || 0)) * s, lx = cx + nx * o, ly = cy + ny * o, fx = nx * s * 3600, fy = ny * s * 3600;
      const e = edgePts(lx - ux * Lg, ly - uy * Lg, lx + ux * Lg, ly + uy * Lg, 30, amp, r);
      return e.concat([[lx + ux * Lg + fx, ly + uy * Lg + fy], [lx - ux * Lg + fx, ly - uy * Lg + fy]]);
    }
    let h = 0; for (const [x, y] of corners) h = Math.max(h, Math.abs((x - cx) * nx + (y - cy) * ny));
    const h1 = h + mar + (cs.extra || 0), h2 = h + mar + (cs.extra2 || 0);
    const e1 = edgePts(cx - ux * Lg - nx * h1, cy - uy * Lg - ny * h1, cx + ux * Lg - nx * h1, cy + uy * Lg - ny * h1, 30, amp, r);
    const e2 = edgePts(cx + ux * Lg + nx * h2, cy + uy * Lg + ny * h2, cx - ux * Lg + nx * h2, cy - uy * Lg + ny * h2, 30, amp, r);
    return e1.concat(e2);
  }
  // a loose doubled ink contour: the path is drawn twice, a little off register and at different weights
  function looseInk(g, path, w, seed) {
    const r = M.rng(seed); g.save(); g.strokeStyle = C.ink; g.lineJoin = 'round'; g.lineCap = 'round';
    for (let k = 0; k < 2; k++) {
      g.save(); g.translate((r() - 0.5) * 7, (r() - 0.5) * 7); g.globalAlpha = k ? 0.55 : 0.95; g.lineWidth = w * (k ? 0.6 : 1);
      if (k) g.setLineDash([30 + r() * 50, 6 + r() * 12]); g.stroke(path); g.restore();
    }
    g.restore();
  }
  function inkStroke(g, w = 3.5, col = C.ink) { g.lineWidth = w; g.strokeStyle = col; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
  // a loose, hand-drawn ink contour: each side is a bowed stroke that overshoots its corner, with a rare gap
  function inkPoly(g, pts, w, seed, closed = true) {
    const r = M.rng(seed), n = pts.length, m = closed ? n : n - 1;
    g.save(); g.strokeStyle = C.ink; g.lineCap = 'round';
    for (let i = 0; i < m; i++) {
      const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1];
      if (r() < 0.07) continue;
      const o0 = r() * 0.04, o1 = 0.01 + r() * 0.045, bw = (r() - 0.5) * (2 + w * 1.6);
      const L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      g.lineWidth = w * (0.75 + r() * 0.55);
      g.beginPath(); g.moveTo(a[0] - dx * o0, a[1] - dy * o0);
      g.quadraticCurveTo((a[0] + b[0]) / 2 + nx * bw, (a[1] + b[1]) / 2 + ny * bw, b[0] + dx * o1, b[1] + dy * o1); g.stroke();
    }
    g.restore();
  }
  // a wobbly calligraphic brush line (width swells mid-stroke)
  function brushLine(g, pts, w, col, seed) {
    const r = M.rng(seed); g.save(); g.strokeStyle = col; g.lineCap = 'round';
    for (let i = 0; i < pts.length - 1; i++) {
      const q = i / Math.max(1, pts.length - 2); g.lineWidth = w * (0.45 + Math.sin(q * Math.PI) * 0.8) * (0.8 + r() * 0.4);
      g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i + 1][0] + (r() - 0.5) * 2, pts[i + 1][1] + (r() - 0.5) * 2); g.stroke();
    }
    g.restore();
  }

  // ---------- medium (ported from the scene's paint() and lib/medium.js, re-thought for oil) ----------
  const rgbOf = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const cl = (v) => Math.max(0, Math.min(255, v | 0));
  // lights lean warm, darks lean cool (Chagall's glowing ground under blue)
  const tone = (b, q, a) => { const w = q > 0 ? 7 : -6; return `rgba(${cl(b[0] + q + w)},${cl(b[1] + q * 0.85)},${cl(b[2] + q * 0.7 - w)},${a})`; };
  // a colour field painted in oil, matte and scumbled: a thin translucent body (the weave shows), then broad, flat,
  // directional strokes laid at the field's own angle (o.ang), dragged dry so bristle tracks break up and canvas shows
  // between them; uneven density leaves thin patches. Curved strokes that run along and overrun the border, with a few
  // impasto ridges, exist only at the field's edge.
  function paintField(g, pts, col, seed, o = {}) {
    const r = M.rng(seed), b = rgbOf(col), path = o.rect ? null : pathOf(pts);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    x0 = Math.max(x0, -60); y0 = Math.max(y0, -60); x1 = Math.min(x1, W + 60); y1 = Math.min(y1, H + 60);
    const A0 = o.ang || 0;
    g.save();
    if (o.rect) { g.beginPath(); g.rect(0, 0, W, H); g.globalAlpha = o.fillA != null ? o.fillA : 0.7; g.fillStyle = col; g.fill(); g.clip(); }
    else { g.globalAlpha = o.fillA != null ? o.fillA : 0.7; g.fillStyle = col; g.fill(path); g.clip(path); }
    g.globalAlpha = 1; g.lineCap = 'round';
    const n = Math.round((x1 - x0) * (y1 - y0) / (o.per || 720)), ph = seed * 0.37;
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0);
      if (path && !g.isPointInPath(path, x, y)) continue;
      const d = 0.5 + 0.5 * Math.sin(x * 0.005 + ph) * Math.cos(y * 0.007 + ph * 2) * (0.6 + 0.4 * M.noise(x * 0.003 + y * 0.002, seed + 9));
      if (r() > 0.1 + d * 0.8) continue;                                   // thin patches: the canvas shows
      const a = A0 + M.noise(x * 0.0012 + y * 0.0009, seed) * 0.3 + (r() - 0.5) * 0.22 + (r() < 0.14 ? 0.9 : 0);  // a few cross strokes
      const L = 60 + r() * 150, ca = Math.cos(a), sa = Math.sin(a), q = (r() - 0.5) * 44, bend = (r() - 0.5) * L * 0.08;
      const lw = 8 + r() * (r() < 0.25 ? 26 : 14), al = 0.14 + r() * 0.26;
      const ax = x - ca * L / 2, ay = y - sa * L / 2, bx = x + ca * L / 2, by = y + sa * L / 2, mx = x - sa * bend, my = y + ca * bend;
      if (r() < 0.55) {
        // dry scumble: a few bristle tracks across the stroke width, dashed where the brush skips
        const k = 3 + (r() * 2 | 0); g.strokeStyle = tone(b, q, al * 1.25);
        for (let j = 0; j < k; j++) {
          const off = (j / (k - 1) - 0.5) * lw * 1.3 + (r() - 0.5) * 3; g.lineWidth = 1.6 + r() * 3.4;
          g.setLineDash([10 + r() * 40, 3 + r() * 14]); g.lineDashOffset = r() * 40;
          g.beginPath(); g.moveTo(ax - sa * off, ay + ca * off); g.quadraticCurveTo(mx - sa * off, my + ca * off, bx - sa * off, by + ca * off); g.stroke();
        }
        g.setLineDash([]);
      } else {
        g.strokeStyle = tone(b, q, al); g.lineWidth = lw;
        g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(mx, my, bx, by); g.stroke();
      }
    }
    g.restore();
    if (o.rect) return path;
    // brush-edge: curved strokes run along the border and overrun it a little (no clip), so the edge is brushed, not cut
    const P = pts.concat([pts[0]]);
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], c2 = P[i + 1], L = Math.hypot(c2[0] - a[0], c2[1] - a[1]) || 1, ux = (c2[0] - a[0]) / L, uy = (c2[1] - a[1]) / L;
      for (let s2 = r() * 20; s2 < L; s2 += 22 + r() * 40) {
        const px = a[0] + ux * s2, py = a[1] + uy * s2;
        if (px < -80 || py < -80 || px > W + 80 || py > H + 80) continue;
        const toC = g.isPointInPath(path, px - uy * 12, py + ux * 12) ? 1 : -1;   // which side is inside
        const inw = (r() * 16 - 4) * toC, l = 30 + r() * 60, x = px - uy * inw, y = py + ux * inw;
        g.strokeStyle = tone(b, (r() - 0.5) * 30, 0.5 + r() * 0.3); g.lineWidth = 2 + r() * 6; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - ux * l / 2, y - uy * l / 2); g.quadraticCurveTo(x + (r() - 0.5) * 10, y + (r() - 0.5) * 10, x + ux * l / 2, y + uy * l / 2); g.stroke();
        if (r() < 0.22) {
          const fx = x - uy * (2 + r() * 12) * toC, fy = y + ux * (2 + r() * 12) * toC, fl = 5 + r() * 16;
          g.strokeStyle = 'rgba(12,10,30,.16)'; g.lineWidth = 3.4;
          g.beginPath(); g.moveTo(fx - ux * fl / 2 + 1.6, fy - uy * fl / 2 + 1.8); g.lineTo(fx + ux * fl / 2 + 1.6, fy + uy * fl / 2 + 1.8); g.stroke();
          g.strokeStyle = tone(b, 60 + r() * 40, 0.55 + r() * 0.3); g.lineWidth = 1.6 + r() * 2.4;
          g.beginPath(); g.moveTo(fx - ux * fl / 2, fy - uy * fl / 2); g.lineTo(fx + ux * fl / 2, fy + uy * fl / 2); g.stroke();
        }
      }
    }
    return path;
  }
  // paint a layer of drawn objects: re-stroke it with curved strokes along each object's own direction, clipped to
  // the object (source-atop), break the edges along the stroke direction, then lay the loose ink drawing back on top.
  function paintObj(src, seed, cell, len, angle, amount = 18, opt = {}) {
    const ww = src.width, hh = src.height, data = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, ww, hh).data;
    const isInk = (i) => data[i + 3] > 120 && data[i] < 62 && data[i + 1] < 58 && data[i + 2] < 72;
    const A = (x, y) => { x |= 0; y |= 0; return x < 0 || y < 0 || x >= ww || y >= hh ? 0 : data[(y * ww + x) * 4 + 3]; };
    const out = mk(ww, hh), g = out.getContext('2d'), S = mk(ww, hh), s = S.getContext('2d'), r = M.rng(seed);
    g.drawImage(src, 0, 0); s.lineCap = 'round'; g.lineCap = 'round';
    for (let yy = 0; yy < hh + cell; yy += cell) for (let xx = 0; xx < ww + cell; xx += cell) {
      const x = xx + (r() - 0.5) * cell * 1.6, y = yy + (r() - 0.5) * cell * 1.6;
      const ix = Math.min(ww - 1, Math.max(0, x | 0)), iy = Math.min(hh - 1, Math.max(0, y | 0)), i = (iy * ww + ix) * 4;
      if (data[i + 3] < 200 || isInk(i)) continue;
      const a = angle(x, y) + (r() - 0.5) * 0.35, l = len * (0.6 + r() * 0.9), q = (r() - 0.5) * amount, bend = (r() - 0.5) * l * 0.45;
      const b = [data[i], data[i + 1], data[i + 2]], ca = Math.cos(a), sa = Math.sin(a);
      s.strokeStyle = tone(b, q, 0.72); s.lineWidth = cell * (0.6 + r() * 0.7);
      s.beginPath(); s.moveTo(x - ca * l / 2, y - sa * l / 2); s.quadraticCurveTo(x - sa * bend, y + ca * bend, x + ca * l / 2, y + sa * l / 2); s.stroke();
      if (r() < 0.04) { s.strokeStyle = tone(b, 70, 0.5); s.lineWidth = cell * 0.45; s.stroke(); }
      // edge breakup along the stroke direction: where the stroke leaves the form, let it overrun by a few px
      for (const sg of [1, -1]) {
        if (A(x + ca * sg * 4, y + sa * sg * 4) < 40) {
          const ol = 3 + r() * (opt.over || 6);
          g.strokeStyle = tone(b, q * 0.5, 0.75); g.lineWidth = cell * (0.45 + r() * 0.4);
          g.beginPath(); g.moveTo(x - ca * sg * 3, y - sa * sg * 3); g.lineTo(x + ca * sg * ol, y + sa * sg * ol); g.stroke();
        }
      }
    }
    g.globalCompositeOperation = 'source-atop'; g.drawImage(S, 0, 0);
    // colour crosses the objects: each field tints the part of an object that lies inside it (before the ink goes back)
    if (opt.tint) opt.tint(g);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // the ink drawing goes back on top of the paint, a little loose (doubled, slightly off register)
    const ink = mk(ww, hh), ic = ink.getContext('2d'), id = ic.createImageData(ww, hh);
    for (let i = 0; i < data.length; i += 4) if (isInk(i)) { id.data[i] = 23; id.data[i + 1] = 20; id.data[i + 2] = 43; id.data[i + 3] = data[i + 3]; }
    ic.putImageData(id, 0, 0);
    const dd = opt.dbl || 1.5; g.globalAlpha = 0.45; g.drawImage(ink, dd, -dd * 0.7); g.globalAlpha = 0.95; g.drawImage(ink, 0, 0); g.globalAlpha = 1;
    return out;
  }

  // ---------- motifs (forms) ----------
  const WALLS = ['#E8D9B0', '#E19BA8', '#9C80BE', '#C99A42', '#7FB08F', '#6E8FD0', '#B9A1A0'];
  const ROOFS = ['#C4382C', '#9A2440', '#1F7356', '#2E57B0', '#5B3D8E'];
  // a wooden house: base at (0,0), stands up the -y axis; returns window centres in local coords
  function houseForm(g, w, h, seed, wall, roof) {
    const r = M.rng(seed), wins = [], lw = Math.max(3, w * 0.03);
    wall = wall || WALLS[seed % WALLS.length]; roof = roof || ROOFS[(seed * 3) % ROOFS.length];
    const wp = [[-w / 2, 0], [-w / 2 + (r() - 0.5) * 8, -h], [w / 2 + (r() - 0.5) * 8, -h - 6 - r() * 8], [w / 2, 0]];
    g.beginPath(); wp.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = wall; g.fill();
    // a few plank strokes in a darker wall tone
    const wb = rgbOf(wall); g.strokeStyle = `rgba(${cl(wb[0] - 60)},${cl(wb[1] - 60)},${cl(wb[2] - 40)},.35)`; g.lineWidth = 1.6;
    for (let i = 1; i < 5; i++) { const x = -w / 2 + w * i / 5 + (r() - 0.5) * 4; g.beginPath(); g.moveTo(x, -2); g.lineTo(x + (r() - 0.5) * 4, -h + 4); g.stroke(); }
    const peak = (r() - 0.5) * w * 0.3;
    const rp = [[-w / 2 - w * 0.08, -h + 2], [peak, -h - w * (0.34 + r() * 0.16)], [w / 2 + w * 0.09, -h - 8]];
    g.beginPath(); rp.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = roof; g.fill();
    const cols = w > 130 ? 3 : 2, rows = h > 130 ? 2 : 1;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (j === rows - 1 && i === 0 && w > 90) continue; // door slot
      const ww = w * 0.17, wh = h * (rows > 1 ? 0.2 : 0.3), x = -w / 2 + w * (i + 0.5) / cols - ww / 2, y = -h + h * (j + 0.5) / rows - wh / 2 - 6;
      g.fillStyle = (i + j + seed) % 3 ? '#E8CF84' : '#9FC6BE'; g.fillRect(x, y, ww, wh);
      inkPoly(g, [[x, y], [x + ww, y], [x + ww, y + wh], [x, y + wh]], Math.max(2.2, lw * 0.7), seed + i * 13 + j);
      g.save(); g.strokeStyle = C.ink; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x + ww / 2, y); g.lineTo(x + ww / 2, y + wh); g.stroke(); g.restore();
      wins.push([x + ww / 2, y + wh / 2]);
    }
    if (w > 90) { const dw = w * 0.2, dh = h * 0.42, dx = -w / 2 + w * 0.12; g.fillStyle = '#4A3A5E'; g.fillRect(dx, -dh, dw, dh); inkPoly(g, [[dx, 0], [dx, -dh], [dx + dw, -dh], [dx + dw, 0]], Math.max(2.2, lw * 0.7), seed + 77, false); }
    inkPoly(g, wp, lw, seed + 1); inkPoly(g, rp, lw, seed + 2);
    return wins;
  }
  // a street of houses along a quadratic curve; houses stand on the curve's normal (inverted streets hang)
  function street(g, sp, wins, seed, zone, dirs) {
    const [p0, p1, p2] = sp.c, n = sp.n, r = M.rng(seed);
    const at = (u) => { const v = 1 - u; return [v * v * p0[0] + 2 * v * u * p1[0] + u * u * p2[0], v * v * p0[1] + 2 * v * u * p1[1] + u * u * p2[1]]; };
    const tan = (u) => Math.atan2(2 * (1 - u) * (p1[1] - p0[1]) + 2 * u * (p2[1] - p1[1]), 2 * (1 - u) * (p1[0] - p0[0]) + 2 * u * (p2[0] - p1[0]));
    // the street ground: a thick band of paint along the curve
    g.save(); g.lineCap = 'round'; g.strokeStyle = sp.ground || '#3E5C6E'; g.lineWidth = sp.gw || 44;
    g.beginPath(); for (let k = 0; k <= 30; k++) { const p = at(k / 30); k ? g.lineTo(p[0], p[1] + 14) : g.moveTo(p[0], p[1] + 14); } g.stroke(); g.restore();
    for (let k = 0; k <= 12; k++) { const p = at(k / 12); dirs.push({ x: p[0], y: p[1] + 14, R: 40, a: tan(k / 12) }); }
    for (let i = 0; i < n; i++) {
      const u = M.clamp((i + 0.5 + (r() - 0.5) * 0.5) / n, 0.03, 0.97), [x, y] = at(u), a = tan(u) + (r() - 0.5) * 0.55;
      let big = r() < 0.25 && !sp.nobig ? 1.45 : 1, w = sp.size * (0.7 + r() * 0.55) * big, h = sp.size * (0.7 + r() * 0.7) * big;
      if (zone) { const zx = zone.cx != null ? zone.cx : zone.x + zone.maxW / 2, tx = x + Math.sin(a) * (h + w * 0.5), ty = y - Math.cos(a) * (h + w * 0.5);
        if (Math.abs(tx - zx) < zone.maxW / 2 + 40 && Math.abs(ty - zone.cy) < 300) { const k = Math.max(0.45, (Math.abs(y - zone.cy) - 300) / (h + w * 0.5)); w *= Math.min(1, k); h *= Math.min(1, k); } }
      g.save(); g.translate(x, y); g.rotate(a);
      const lw = houseForm(g, w, h, seed + i * 7);
      g.restore();
      // brush direction for this house: up its own wall (vertical in its frame)
      dirs.push({ x: x + Math.sin(a) * h * 0.55, y: y - Math.cos(a) * h * 0.55, R: Math.max(w, h) * 0.9, a: a + Math.PI / 2 });
      for (const [lx, ly] of lw) wins.push([x + lx * Math.cos(a) - ly * Math.sin(a), y + lx * Math.sin(a) + ly * Math.cos(a), w * 0.06]);
    }
  }
  function crescent(g, x, y, R, col, rot = -0.5) {
    g.save(); g.translate(x, y); g.rotate(rot);
    for (let k = 3; k >= 1; k--) { g.fillStyle = `rgba(245,235,211,${0.06 * k})`; g.beginPath(); g.arc(0, 0, R * (1 + k * 0.28), 0, TAU); g.fill(); }
    g.beginPath(); g.arc(0, 0, R, -Math.PI / 2, Math.PI / 2, false); g.bezierCurveTo(R * 0.15, R * 0.6, R * 0.15, -R * 0.6, 0, -R); g.closePath();
    g.fillStyle = col; g.fill(); inkStroke(g, 3); g.restore();
  }
  function star(g, x, y, R, col) {
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? R * 0.42 : R; i ? g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k) : g.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
    g.closePath(); g.fillStyle = col; g.fill();
  }
  function wheel(g, cx, cy, R, seed, cols) {
    const n = cols.length * 2, r = M.rng(seed);
    for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R * (0.96 + r() * 0.08), a0, a1); g.closePath(); g.fillStyle = cols[(i * 5) % cols.length]; g.fill(); }
    g.beginPath(); g.arc(cx, cy, R * 0.45, 0, TAU); g.fillStyle = C.cream; g.fill(); inkStroke(g, 4);
    for (let i = 0; i < 4; i++) { const a0 = i / 4 * TAU + 0.4; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R * 0.45, a0, a0 + TAU / 8); g.closePath(); g.fillStyle = [C.rose, C.yellow, '#7FB08F', C.lilac][i]; g.fill(); }
    g.beginPath(); g.arc(cx, cy, R, 0, TAU); inkStroke(g, 4);
  }

  // ---------- floating sprites (painted once at load) ----------
  // every floating object goes through the same medium as the houses: clean form with a loose doubled ink contour ->
  // in-form re-stroke along its own direction (strong colour jitter) -> edges broken along the stroke -> ink back on top
  const SPR = {};
  function sprite(name, w, h, fn, cell = 4.2, seed = 1, ang) {
    const src = mk(w, h, fn);
    SPR[name] = paintObj(src, 900 + seed, cell, cell * 5, ang || ((x, y) => Math.atan2(y - h / 2, x - w / 2) + Math.PI / 2), 34, { dbl: 3.2, over: 12 });
  }
  const UP = () => Math.PI / 2, ALONG = () => 0;
  [0, 1, 2, 3].forEach((k) => sprite('house' + k, 300, 330, (g) => { g.translate(150, 300); houseForm(g, 150 + k * 18, 140 + (k % 2) * 40, 31 + k * 11, WALLS[(k * 2 + 1) % WALLS.length], ROOFS[(k + 2) % ROOFS.length]); }, 4, k, UP));
  sprite('bouquet', 440, 540, (g) => {
    const r = M.rng(494);
    for (let i = 0; i < 16; i++) { const y = 340 + i * 12, x = 220 + Math.sin(i * 1.4) * 40, d = i % 2 ? -1 : 1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + d * 95, y - 75, x + d * 92, y - 22); g.quadraticCurveTo(x + d * 62, y + 26, x, y); g.closePath(); g.fillStyle = ['#567D80', '#7C9D92', '#3E7079'][i % 3]; g.fill(); }
    const fl = [[150, 170, 60, '#F2EEE4'], [260, 110, 74, C.rose], [330, 230, 58, '#F2EEE4'], [190, 290, 62, C.verm], [300, 330, 52, '#9FC6D8'], [110, 280, 48, '#E8CF84'], [230, 210, 50, '#F7F3EA']];
    for (const [x, y, s, col] of fl) {
      g.strokeStyle = '#4E7A6A'; g.lineWidth = 5; g.beginPath(); g.moveTo(220, 530); g.quadraticCurveTo(220 + (x - 220) * 0.3, 420, x, y); g.stroke();
      for (let j = 0; j < 11; j++) { const a = j * TAU / 11 + r() * 0.25, px = x + Math.cos(a) * s * 0.46, py = y + Math.sin(a) * s * 0.42; g.fillStyle = col; g.beginPath(); g.ellipse(px, py, s * (0.3 + r() * 0.2), s * (0.18 + r() * 0.16), a, 0, TAU); g.fill(); }
      g.fillStyle = '#A78568'; g.beginPath(); g.ellipse(x, y, s * 0.2, s * 0.17, 0, 0, TAU); g.fill();
    }
    const v = new Path2D(); v.moveTo(170, 470); v.quadraticCurveTo(220, 455, 270, 470); v.lineTo(255, 535); v.lineTo(185, 535); v.closePath(); g.fillStyle = C.cobalt; g.fill(v); looseInk(g, v, 3.5, 5);
  }, 3.6, 5);
  sprite('fish', 400, 220, (g) => {
    g.translate(10, 10);
    const body = new Path2D(); body.moveTo(40, 100); body.bezierCurveTo(110, 18, 250, 24, 300, 100); body.bezierCurveTo(250, 178, 110, 172, 40, 100); body.closePath();
    g.fillStyle = '#3D63B8'; g.fill(body);
    g.save(); g.clip(body); g.fillStyle = '#E8D9B0'; g.beginPath(); g.moveTo(30, 108); g.quadraticCurveTo(170, 96, 310, 116); g.lineTo(310, 190); g.lineTo(30, 190); g.fill();
    g.fillStyle = '#7C5AA8'; g.beginPath(); g.ellipse(210, 70, 80, 30, 0.1, 0, TAU); g.fill(); g.restore();
    looseInk(g, body, 4.5, 61);
    const tail = new Path2D(); tail.moveTo(296, 100); tail.lineTo(366, 40); tail.quadraticCurveTo(346, 100, 366, 162); tail.closePath(); g.fillStyle = C.verm; g.fill(tail); looseInk(g, tail, 4, 62);
    const fin = new Path2D(); fin.moveTo(150, 60); fin.quadraticCurveTo(200, -6, 250, 30); fin.quadraticCurveTo(210, 50, 200, 66); fin.closePath(); g.fillStyle = '#E0505A'; g.fill(fin); looseInk(g, fin, 3.4, 63);
    for (let i = 0; i < 5; i++) { const sc = new Path2D(); sc.arc(150 + i * 26, 104, 16, -1, 1); looseInk(g, sc, 2.4, 64 + i); }
    g.fillStyle = C.ink; g.beginPath(); g.arc(80, 90, 7, 0, TAU); g.fill();
  }, 4.2, 6, ALONG);
  sprite('bird', 260, 170, (g) => {
    g.translate(10, 10);
    const p = new Path2D(); p.moveTo(20, 80); p.quadraticCurveTo(80, 10, 120, 74); p.quadraticCurveTo(160, 6, 224, 60); p.quadraticCurveTo(170, 80, 140, 96); p.quadraticCurveTo(120, 132, 92, 100); p.quadraticCurveTo(60, 92, 20, 80); p.closePath();
    g.fillStyle = '#F2EEE4'; g.fill(p);
    g.save(); g.clip(p); g.fillStyle = '#9FB7D8'; g.beginPath(); g.moveTo(60, 40); g.lineTo(130, 90); g.lineTo(20, 110); g.fill(); g.fillStyle = '#E19BA8'; g.beginPath(); g.ellipse(196, 46, 40, 18, -0.4, 0, TAU); g.fill(); g.restore();
    looseInk(g, p, 4, 71); g.fillStyle = C.ink; g.beginPath(); g.arc(128, 92, 4, 0, TAU); g.fill();
  }, 3.6, 7, ALONG);
  sprite('moon', 360, 360, (g) => crescent(g, 180, 180, 88, '#EEDFA8'), 4, 8);
  sprite('sun', 320, 320, (g) => {
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.beginPath(); g.moveTo(160 + Math.cos(a) * 100, 160 + Math.sin(a) * 100); g.lineTo(160 + Math.cos(a + 0.12) * 150, 160 + Math.sin(a + 0.12) * 150); g.lineTo(160 + Math.cos(a + 0.22) * 100, 160 + Math.sin(a + 0.22) * 100); g.fillStyle = i % 2 ? '#E58A2E' : C.yellow; g.fill(); }
    const d = new Path2D(); d.arc(160, 160, 100, 0, TAU); g.fillStyle = C.yellow; g.fill(d); looseInk(g, d, 4, 91);
    g.beginPath(); g.arc(160, 160, 62, 0, TAU); g.fillStyle = '#F6D978'; g.fill();
  }, 4, 9);
  sprite('flower', 260, 300, (g) => {
    const r = M.rng(77); g.strokeStyle = '#4E7A6A'; g.lineWidth = 6; g.beginPath(); g.moveTo(130, 296); g.quadraticCurveTo(110, 200, 130, 120); g.stroke();
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(124, 230); g.quadraticCurveTo(124 + d * 70, 190, 124 + d * 90, 220); g.quadraticCurveTo(124 + d * 50, 250, 124, 230); g.fillStyle = '#4E8A6A'; g.fill(); }
    for (let j = 0; j < 9; j++) { const a = j / 9 * TAU + r() * 0.3; g.fillStyle = j % 2 ? C.verm : '#E0505A'; g.beginPath(); g.ellipse(130 + Math.cos(a) * 52, 110 + Math.sin(a) * 48, 44, 26, a, 0, TAU); g.fill(); }
    const c0 = new Path2D(); c0.arc(130, 110, 26, 0, TAU); g.fillStyle = C.yellow; g.fill(c0); looseInk(g, c0, 3, 101);
  }, 4, 10);
  sprite('violin', 180, 400, (g) => {
    g.translate(10, 10);
    const b = new Path2D(); b.moveTo(80, 120); b.bezierCurveTo(10, 120, 20, 210, 50, 220); b.bezierCurveTo(10, 240, 10, 360, 80, 360); b.bezierCurveTo(150, 360, 150, 240, 110, 220); b.bezierCurveTo(140, 210, 150, 120, 80, 120); b.closePath();
    g.fillStyle = '#B5562C'; g.fill(b); looseInk(g, b, 4, 111); g.fillStyle = '#5A2E1E'; g.fillRect(74, 20, 12, 230); g.beginPath(); g.arc(80, 18, 12, 0, TAU); g.fill();
    for (const d of [-1, 1]) { const f = new Path2D(); f.moveTo(80 + d * 26, 240); f.quadraticCurveTo(80 + d * 34, 265, 80 + d * 24, 290); looseInk(g, f, 2.6, 112 + d); }
  }, 3.6, 11, UP);
  // a winged pendulum clock floating through the sky (time without gravity)
  sprite('clock', 300, 420, (g) => {
    const wing = new Path2D(); wing.moveTo(200, 120); wing.quadraticCurveTo(290, 40, 292, 150); wing.quadraticCurveTo(250, 140, 200, 170); wing.closePath(); g.fillStyle = '#9FC6D8'; g.fill(wing); looseInk(g, wing, 3, 121);
    const box = new Path2D(); box.moveTo(70, 60); box.lineTo(214, 52); box.lineTo(208, 400); box.lineTo(78, 404); box.closePath(); g.fillStyle = '#5A3E8E'; g.fill(box); looseInk(g, box, 4.5, 122);
    const face = new Path2D(); face.arc(142, 128, 52, 0, TAU); g.fillStyle = '#F2EEE4'; g.fill(face); looseInk(g, face, 3.5, 123);
    g.strokeStyle = C.ink; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(142, 128); g.lineTo(142, 92); g.moveTo(142, 128); g.lineTo(170, 140); g.stroke();
    const win = new Path2D(); win.rect(108, 210, 70, 160); g.fillStyle = '#E8CF84'; g.fill(win); looseInk(g, win, 3, 124);
    g.lineWidth = 3; g.beginPath(); g.moveTo(143, 212); g.lineTo(150, 320); g.stroke(); g.fillStyle = C.ochre; g.beginPath(); g.arc(150, 330, 18, 0, TAU); g.fill();
  }, 4, 12, UP);
  // a candlestick with a flame
  sprite('candle', 200, 380, (g) => {
    const fl = new Path2D(); fl.moveTo(100, 20); fl.quadraticCurveTo(140, 80, 100, 110); fl.quadraticCurveTo(60, 80, 100, 20); g.fillStyle = C.yellow; g.fill(fl); looseInk(g, fl, 3, 131);
    g.fillStyle = 'rgba(242,197,61,.25)'; g.beginPath(); g.arc(100, 80, 70, 0, TAU); g.fill();
    const c0 = new Path2D(); c0.rect(84, 110, 32, 150); g.fillStyle = '#F2EEE4'; g.fill(c0); looseInk(g, c0, 3.4, 132);
    const st = new Path2D(); st.moveTo(60, 260); st.lineTo(140, 260); st.lineTo(112, 300); st.lineTo(124, 350); st.quadraticCurveTo(100, 364, 76, 350); st.lineTo(88, 300); st.closePath(); g.fillStyle = C.ochre; g.fill(st); looseInk(g, st, 3.6, 133);
  }, 3.6, 13, UP);
  // a ladder leaning into the sky
  sprite('ladder', 220, 440, (g) => {
    const rails = [[50, 430, 110, 10], [140, 430, 196, 18]];
    for (const [ax, ay, bx, by] of rails) { const p = new Path2D(); p.moveTo(ax, ay); p.lineTo(bx, by); p.lineTo(bx + 14, by); p.lineTo(ax + 14, ay); p.closePath(); g.fillStyle = '#C99A42'; g.fill(p); looseInk(g, p, 3, ax); }
    for (let i = 0; i < 7; i++) { const u = (i + 0.6) / 7.4, y = 430 - u * 416; const p = new Path2D(); p.rect(56 + u * 60, y - 6, 92 + u * 26, 12); g.fillStyle = '#E8CF84'; g.fill(p); looseInk(g, p, 2.6, 140 + i); }
  }, 3.6, 14, UP);
  // ---------- plates (each fully painted at load) ----------
  // Each plate is a different memory space. calm = the text-bearing field (band / wedge / half-plane, cut by section);
  // fields = colour zones laid under it, top = zones laid over it (kept clear of the text); ang = the scumble direction;
  // kit = the bonus motifs that float through this plate's slots (slot = [x, y, scale, inverted, fixed motif]).
  const flowA = (x, y) => Math.sin(x * 0.003 + y * 0.004) * 0.8;
  const SPEC = {
    night: { base: C.ultra, ang: -0.15, zone: { cx: 960, cy: 480, maxW: 1240 }, calm: { kind: 'band', ang: -0.15, col: C.dviolet }, prism: [1600, 175, 430, 0.5],
      fields: [['p', [[1100, -80], [1990, -80], [1990, 560]], C.violet], ['p', [[-80, 560], [700, 860], [900, 1160], [-80, 1160]], C.emer], ['b', 1790, 990, 320, 170, C.crim]],
      streets: [{ c: [[980, 1110], [1520, 1010], [1990, 620]], n: 4, size: 176, ground: '#2E5E62' }, { c: [[780, -40], [380, 50], [-60, 250]], n: 3, size: 142, ground: '#3B3F7E' }],
      moon: [1600, 185, 120], stars: 34, kit: ['bird', 'candle', 'moon', 'flower'], slots: [[330, 270, 1.2, 0, 'fish'], [250, 900, 0.9, 0], [1250, 930, 0.75, 0]] },
    village: { base: '#17574A', ang: 0.35, zone: { cx: 1100, cy: 520, maxW: 1060 }, calm: { kind: 'wedge', apex: [-160, 560], col: C.demer }, prism: [-150, 560, 700, 0.55],
      fields: [['p', [[-80, -80], [900, -80], [-80, 380]], '#B5332C'], ['p', [[-80, 760], [700, 1160], [-80, 1160]], C.violet]],
      top: [['p', [[1780, -80], [1990, -80], [1990, 1160], [1840, 1160]], '#C4382C']],
      wheel: [-150, 560, 640], streets: [{ c: [[980, 1110], [1500, 1000], [1990, 1080]], n: 3, size: 158, ground: '#5B3D8E' }],
      stars: 0, kit: ['house1', 'flower', 'house2', 'ladder', 'bird'], slots: [[300, 170, 0.9, 0], [1850, 560, 0.0, 0], [560, 980, 0.75, 0]] },
    roofs: { base: '#24585F', ang: 0.05, zone: { cx: 900, cy: 600, maxW: 1240 }, calm: { kind: 'half', ang: -0.5, side: 1, col: '#163A48' }, prism: [1720, 930, 420, 0.5],
      fields: [['b', 1640, 160, 460, 220, '#9A2440'], ['p', [[-80, -80], [760, -80], [260, 420], [-80, 420]], '#C99A42']],
      top: [['p', [[-80, 930], [380, 980], [560, 1160], [-80, 1160]], C.violet]],
      streets: [{ c: [[1240, -40], [700, 200], [-60, 40]], n: 5, size: 138, ground: '#2C2A66' }],
      moon: [1720, 930, 120], stars: 10, kit: ['violin', 'clock', 'bird', 'house3'], slots: [[1500, 190, 0.85, 0], [190, 980, 0.7, 0], [1240, 1000, 0.55, 0]] },
    garden: { base: '#8E2338', ang: 0.26, zone: { cx: 1240, cy: 540, maxW: 1000 }, calm: { kind: 'band', ang: 0.26, col: '#1F2A78' }, prism: [420, 560, 470, 0.5],
      fields: [['b', 420, 560, 420, 520, C.emer], ['p', [[1450, -80], [1990, -80], [1990, 260]], '#E3B23A']],
      streets: [{ c: [[900, 1110], [1400, 1010], [1990, 1110]], n: 3, size: 116, ground: '#5B3D8E', nobig: 1 }],
      stars: 0, kit: ['flower', 'bird', 'candle', 'moon'], slots: [[400, 580, 1.45, 0, 'bouquet'], [1740, 140, 0.6, 0], [700, 990, 0.55, 0]] },
    pre: { base: '#45307A', ang: -0.5, zone: { cx: 980, cy: 600, maxW: 1160 }, calm: { kind: 'wedge', apex: [2300, 1350], col: C.dviolet }, prism: [1680, 900, 460, 0.5],
      fields: [['p', [[-80, 140], [-80, -80], [520, -80], [1990, 640], [1990, 920]], C.crim], ['b', 250, 980, 440, 220, C.cobalt]],
      streets: [{ c: [[1990, 30], [960, 190], [-60, 30]], n: 6, size: 135, ground: '#2C2A66' }],
      moon: [1700, 960, 70], stars: 20, kit: ['clock', 'candle', 'fish', 'ladder'], slots: [[230, 880, 0.8, 0], [1560, 960, 0.6, 0], [560, 1000, 0.55, 0]] },
    chorusA: { base: C.verm, ang: 0.12, zone: { cx: 960, cy: 500, maxW: 1300 }, calm: { kind: 'band', ang: 0.12, col: '#1D3488' }, prism: [240, 170, 640, 0.55],
      fields: [['b', 1730, 990, 420, 220, C.emer], ['p', [[-80, -80], [640, -80], [-80, 380]], '#E3B23A']],
      sun: [230, 160, 110], streets: [{ c: [[-60, 760], [260, 1010], [840, 1110]], n: 4, size: 162, ground: '#5B3D8E' }, { c: [[1180, 1110], [1560, 990], [1990, 900]], n: 3, size: 140, ground: '#2C4E7A' }],
      stars: 0, kit: ['bird', 'bouquet', 'flower', 'house1'], slots: [[1700, 160, 0.8, 0], [1000, 1000, 0.55, 0], [560, 130, 0.0, 0]] },
    chorusB: { base: '#B5332C', ang: 1.25, zone: { cx: 840, cy: 520, maxW: 1060 }, calm: { kind: 'half', ang: 1.32, side: 1, col: '#123F3A' }, prism: [1820, 900, 470, 0.55],
      fields: [['p', [[1500, -80], [1990, -80], [1990, 1160], [1200, 1160]], '#E3B23A'], ['b', 1720, 260, 300, 300, C.violet]],
      wheel: [1830, 920, 460], streets: [{ c: [[560, 1110], [1240, 950], [1990, 1050]], n: 5, size: 140, ground: '#5B3D8E' }],
      stars: 0, kit: ['fish', 'violin', 'ladder', 'clock'], slots: [[1640, 250, 0.85, 0], [1560, 640, 0.6, 0], [900, 1000, 0.5, 0]] },
    chorusC: { base: '#9A2440', ang: -0.35, zone: { cx: 1020, cy: 560, maxW: 1120 }, calm: { kind: 'wedge', apex: [-320, -280], col: '#3A1846' }, prism: [1780, 150, 520, 0.5],
      fields: [['p', [[-80, 640], [520, 1160], [-80, 1160]], C.emer], ['b', 1800, 130, 330, 190, '#E3B23A']],
      top: [['p', [[-80, 820], [300, 1160], [-80, 1160]], '#C99A42']],
      moon: [1780, 150, 95], streets: [{ c: [[980, 1110], [1460, 970], [1990, 1060]], n: 4, size: 150, ground: '#2C2A66' }],
      stars: 0, kit: ['candle', 'fish', 'bouquet', 'house2'], slots: [[200, 950, 0.65, 0], [1790, 520, 0.55, 0], [520, 140, 0.6, 0]] },
    call: { base: C.emer, ang: -0.3, zone: { cx: 960, cy: 500, maxW: 1150 }, calm: { kind: 'band', ang: -0.3, col: '#5A1F34' }, prism: [1820, 120, 470, 0.5],
      fields: [['p', [[1050, -80], [1990, -80], [1990, 720]], '#E3B23A'], ['p', [[-80, 640], [640, 1160], [-80, 1160]], C.crim]],
      wheel: [1820, 110, 300], streets: [{ c: [[-60, 1100], [960, 940], [1990, 1100]], n: 7, size: 120, ground: '#13493F' }],
      stars: 12, kit: ['ladder', 'bird', 'flower', 'violin'], slots: [[250, 220, 0.8, 0], [1560, 330, 0.0, 0], [260, 860, 0.6, 0]] },
    bridge: { base: C.slate, ang: -0.05, zone: { cx: 960, cy: 440, maxW: 1300 }, calm: { kind: 'half', ang: 0.3, side: -1, col: '#1B2A44' }, prism: [1640, 200, 420, 0.4],
      fields: [['p', [[-80, 760], [1990, 680], [1990, 1160], [-80, 1160]], '#6E5C93'], ['b', 1700, 980, 380, 180, C.teal]],
      moon: [1660, 190, 110], streets: [{ c: [[-60, 1080], [960, 860], [1990, 1080]], n: 9, size: 94, ground: '#3B5470' }],
      stars: 40, kit: ['clock', 'candle', 'fish', 'bird'], slots: [[200, 160, 0.6, 0], [1540, 940, 0.55, 0], [420, 950, 0.55, 0]] },
    outro: { base: '#2A4FA8', ang: 1.45, zone: { cx: 960, cy: 470, maxW: 1100 }, calm: { kind: 'band', ang: 1.42, col: '#17256A' }, prism: [1760, 180, 520, 0.5],
      fields: [['p', [[-80, -80], [420, -80], [260, 1160], [-80, 1160]], '#B8352E'], ['p', [[1520, -80], [1990, -80], [1990, 1160], [1700, 1160]], C.emer]],
      sun: [1780, 170, 90], streets: [{ c: [[-60, 1110], [960, 940], [1990, 1110]], n: 6, size: 140, ground: '#13493F' }],
      stars: 16, kit: ['violin', 'bouquet', 'bird', 'ladder'], slots: [[190, 500, 0.75, 0], [1760, 600, 0.7, 0], [190, 860, 0.0, 0]] },
    fact: { base: C.indigo, ang: 1.3, zone: { x: MG + 40, cy: 520, maxW: 960 }, calm: { kind: 'half', ang: 1.38, side: 1, col: '#18205A' }, prism: [1450, 540, 380, 0.45],
      fields: [['b', 1460, 540, 420, 420, '#E8C766'], ['b', 1460, 540, 250, 250, '#EBD58E'], ['p', [[1300, 900], [1990, 760], [1990, 1160], [1200, 1160]], C.verm]],
      streets: [{ c: [[-60, 1110], [420, 960], [940, 1110]], n: 3, size: 142, ground: '#2C4E7A' }],
      stars: 14, kit: ['flower', 'moon', 'candle', 'clock'], slots: [[1460, 560, 1.05, 0, 'bouquet'], [1770, 930, 0.6, 0], [1720, 150, 0.55, 0]] },
    cta: { base: '#17236A', ang: 0.08, zone: { cx: 960, cy: 320, maxW: 1400, R: [260, 150, 1660, 860] }, calm: { kind: 'wedge', apex: [2400, 1400], col: '#121B55' }, prism: [1800, 1010, 470, 0.55],
      fields: [['p', [[1250, -80], [1990, -80], [1990, 720]], '#B5332C'], ['p', [[-80, 640], [900, 1160], [-80, 1160]], C.emer]],
      wheel: [1800, 1010, 420], streets: [{ c: [[-60, 1150], [420, 1050], [1060, 1160]], n: 5, size: 100, ground: '#2E5E62', nobig: 1 }],
      moon: [1720, 150, 70], stars: 30, kit: ['house0', 'bird', 'candle', 'flower'], slots: [[150, 600, 0.55, 0], [200, 220, 0.0, 0], [1500, 140, 0.0, 0]] },
  };
  // canvas weave: fine warp and weft. Laid UNDER the paint (shows where the paint is thin) and lightly over it.
  const WEAVE = mk(W, H, (g) => { const r = M.rng(5); for (let y = 0; y < H; y += 3) { g.fillStyle = `rgba(255,244,214,${0.03 + r() * 0.05})`; g.fillRect(0, y, W, 1); } for (let x = 0; x < W; x += 3) { g.fillStyle = `rgba(16,12,36,${0.04 + r() * 0.06})`; g.fillRect(x, 0, 1, H); } });
  const zoneRect = (z) => {
    if (z.R) return z.R;
    const cx = z.cx != null ? z.cx : z.x + z.maxW / 2, ry = z.ry || 190;
    return [cx - z.maxW / 2 - 20, Math.max(MG, z.cy - ry), cx + z.maxW / 2 + 20, Math.min(H - MG, z.cy + ry)];
  };
  // plates are painted on first use (seeded, so the result is identical whenever it is built)
  const PLATE_C = {};
  const PLATES = new Proxy({}, { get: (_, key) => PLATE_C[key] || (PLATE_C[key] = buildPlate(key)) });
  function buildPlate(key) {
    const s = SPEC[key], wins = [], dirs = [], seed = hstr(key) % 10000, FP = [];
    const cv = mk(W, H), g = cv.getContext('2d');
    // 1. ground: base colour, the bare canvas weave, then the base scumbled in broad strokes at the plate's angle
    g.fillStyle = s.base; g.fillRect(0, 0, W, H); g.drawImage(WEAVE, 0, 0);
    paintField(g, [[0, 0], [W, 0], [W, H], [0, H]], s.base, seed + 3, { rect: 1, ang: s.ang, per: 1000, fillA: 0.5 });
    // 2. emotional colour zones under the text field, the text field itself (band / wedge / half-plane), zones over it
    const TW = [0.7, -0.6, 1.2, -1.0];
    const lay = (f, i, sd) => { const pts = f[0] === 'b' ? blobPts(f[1], f[2], f[3], f[4], sd, 0.2, 9) : f[1], col = f[f.length - 1]; FP.push({ path: paintField(g, pts, col, sd + 20, { ang: s.ang + TW[i % 4] }), col, a: 0.6 }); };
    (s.fields || []).forEach((f, i) => lay(f, i, seed + i * 11));
    const R = zoneRect(s.zone), cpts = calmPoly(s.calm, R, seed + 55);
    FP.push({ path: paintField(g, cpts, s.calm.col, seed + 77, { ang: s.calm.ang != null ? s.calm.ang : s.ang, fillA: 0.78, per: 780 }), col: s.calm.col, a: 0.5 });
    (s.top || []).forEach((f, i) => lay(f, i + 2, seed + 300 + i * 11));
    // 3. objects drawn clean with a loose ink line, then re-painted along their own direction
    const src = mk(W, H, (o) => {
      if (s.wheel) { wheel(o, s.wheel[0], s.wheel[1], s.wheel[2], seed, [C.verm, C.yellow, '#3C8E6A', C.cobalt, C.rose, C.violet]); dirs.push({ x: s.wheel[0], y: s.wheel[1], R: s.wheel[2] * 1.1, round: 1 }); }
      if (s.sun) { const [x, y, R0] = s.sun; for (let k = 3; k >= 1; k--) { o.fillStyle = `rgba(242,197,61,${0.12 * k})`; o.beginPath(); o.arc(x, y, R0 * (1 + k * 0.3), 0, TAU); o.fill(); } o.beginPath(); o.arc(x, y, R0, 0, TAU); o.fillStyle = C.yellow; o.fill(); inkStroke(o, 4); o.beginPath(); o.arc(x, y, R0 * 0.6, 0, TAU); o.fillStyle = '#F6D978'; o.fill(); dirs.push({ x, y, R: R0 * 2, round: 1 }); }
      if (s.moon) { crescent(o, s.moon[0], s.moon[1], s.moon[2], '#EEDFA8'); dirs.push({ x: s.moon[0], y: s.moon[1], R: s.moon[2] * 2, round: 1 }); }
      const r = M.rng(seed + 9);
      for (let i = 0; i < (s.stars || 0); i++) { const x = 120 + r() * 1680, y = 60 + r() * 300; if (x > R[0] - 40 && x < R[2] + 40 && y > R[1] - 40) continue; star(o, x, y, 4 + r() * 7, ['#EEDFA8', '#F5EBD3', '#9FC6BE'][i % 3]); }
      s.streets.forEach((sp, i) => street(o, sp, wins, seed + 100 * (i + 1), s.zone, dirs));
    });
    const ang = (x, y) => {
      let best = null, bd = 1e9;
      for (const d of dirs) { const q = Math.hypot(x - d.x, y - d.y) / d.R; if (q < bd) { bd = q; best = d; } }
      if (!best || bd > 1.6) return flowA(x, y);
      return best.round ? Math.atan2(y - best.y, x - best.x) + Math.PI / 2 : best.a;
    };
    // colour runs through the objects: the base, then every zone, tints the part of each object lying inside it
    const tint = (tg) => {
      tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = 0.16; tg.fillStyle = s.base; tg.fillRect(0, 0, W, H);
      for (const f of FP) { tg.globalAlpha = f.a; tg.fillStyle = f.col; tg.fill(f.path); }
    };
    g.drawImage(paintObj(src, seed + 7, 4.5, 20, ang, 22, { tint, dbl: 2.6, over: 8 }), 0, 0);
    // loose ink drawing along each street's ground
    s.streets.forEach((sp, i) => { const [p0, p1, p2] = sp.c, pts = []; for (let k = 0; k <= 14; k++) { const u = k / 14, v = 1 - u; pts.push([v * v * p0[0] + 2 * v * u * p1[0] + u * u * p2[0], v * v * p0[1] + 2 * v * u * p1[1] + u * u * p2[1] + 36]); } brushLine(g, pts, 4, 'rgba(23,20,43,.75)', seed + i); });
    // the weave once more, lightly, a soft dark edge and grain: static, baked into the plate
    g.globalAlpha = 0.35; g.drawImage(WEAVE, 0, 0); g.globalAlpha = 1; M.vignette(g, W, H, 0.22, '10,8,30'); M.grain(g, W, H, 0, 0.03);
    return { cv, wins, spec: s };
  }
  // the segmented colour wheel ("prism") that turns over the painting, sliding colour across objects
  const PRISM = mk(1000, 1000, (g) => { const cols = [C.verm, C.yellow, C.emer, C.cobalt, C.rose, C.violet]; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(500, 500); g.arc(500, 500, 500, i / 12 * TAU, (i + 1) / 12 * TAU); g.closePath(); g.fillStyle = cols[i % 6]; g.fill(); } g.globalCompositeOperation = 'destination-in'; const gr = g.createRadialGradient(500, 500, 300, 500, 500, 500); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1000, 1000); });
  // brush streaks inside letters: cream paint carries rose and blue (Chagall's whites are never plain)
  const STREAK = mk(360, 360, (g) => { const r = M.rng(33); g.lineCap = 'round'; for (let i = 0; i < 900; i++) { const x = r() * 360, y = r() * 360, a = -0.5 + (r() - 0.5) * 0.6, l = 6 + r() * 22; g.strokeStyle = ['rgba(255,252,240,.55)', 'rgba(225,155,168,.35)', 'rgba(110,143,208,.30)', 'rgba(120,80,50,.22)'][i % 4]; g.lineWidth = 1.5 + r() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });

  // ---------- word sprites (ink drawn, cream paint with streaks), cached ----------
  const WS = new Map();
  const SCR = mk(4, 4).getContext('2d');
  function wordSprite(str, size, fill, wt = 700, style = 'normal') {
    const key = str + '|' + size + '|' + fill + '|' + wt + style;
    if (WS.has(key)) return WS.get(key);
    const font = `${style} ${wt} ${size}px "${FD}"`;
    SCR.font = font; const tw = SCR.measureText(str).width;
    const pad = Math.ceil(size * 0.24), w = Math.ceil(tw + pad * 2), h = Math.ceil(size * 1.5), by = Math.round(pad + size * 0.95);
    const fl = mk(w, h, (x) => { x.font = font; x.fillStyle = fill; x.fillText(str, pad, by); x.globalCompositeOperation = 'source-atop'; x.fillStyle = x.createPattern(STREAK, 'repeat'); x.globalAlpha = 0.55; x.fillRect(0, 0, w, h); });
    const cv = mk(w, h, (x) => {
      const r = M.rng(hstr(str) + size); x.font = font; x.lineJoin = 'round'; x.strokeStyle = C.ink;
      [[0.15, 0.5], [0.11, 0.8], [0.075, 1]].forEach(([lw, a]) => { x.lineWidth = size * lw; x.globalAlpha = a; x.strokeText(str, pad + (r() - 0.5) * size * 0.03, by + (r() - 0.5) * size * 0.03); });
      x.globalAlpha = 1; x.drawImage(fl, 0, 0);
    });
    const o = { cv, pad, by, w: tw }; WS.set(key, o); return o;
  }
  const putWord = (g, sp, x, y) => g.drawImage(sp.cv, x - sp.pad, y - sp.by);
  function label(g, str, x, y, size, o = {}) {
    M.text(g, str, x, y, { size, family: FD, weight: 600, style: 'italic', color: o.color || C.cream, align: o.align, stroke: 'rgba(23,20,43,.9)', lineWidth: size * 0.2 });
    M.text(g, str, x, y, { size, family: FD, weight: 600, style: 'italic', color: o.color || C.cream, align: o.align });
  }

  // ---------- plate timeline (segments) ----------
  const SEGS = [];
  // section rules are relative to the film, never to one song's timestamps: the first title opens on the night plate,
  // anything in the last 15% of the film (late facts, a closing outro line) moves to the end-card plate.
  const END = TL.duration || Math.max(1, ...MAIN.map((c) => c.t1 || 0));
  const isLate = (cue) => cue.t0 >= END * 0.85;
  const firstTitle = MAIN.find((c) => c.type === 'title');
  const VERSE = ['night', 'village', 'roofs', 'garden'], CHORUS = ['chorusA', 'chorusB', 'chorusC'];
  let verseN = 0, chorusN = 0;
  for (const cue of MAIN) {
    const L = cue.lines || [];
    const push = (t0, key, mirror, lineT) => SEGS.push({ t0, key, mirror, lineT, seed: SEGS.length });
    if (cue.type === 'lyric') {
      const sec = cue.section || 'verse';
      const group = sec === 'verse' ? 3 : sec === 'chorus' ? 4 : 99;
      if (!L.length) push(cue.t0, SPEC[sec] ? sec : 'night', false, []);
      for (let gi = 0; gi * group < L.length; gi++) {
        const ls = L.slice(gi * group, gi * group + group).map((l) => l.t0 - 0.3);
        const t0 = gi === 0 ? cue.t0 : Math.max(L[gi * group - 1].t0 + 0.3, ls[0] - 0.6);   // the new field is open before the line
        if (sec === 'chorus') { const v = gi + chorusN * 2; push(t0, CHORUS[v % 3], Math.floor(v / 3) % 2 === 1, ls); }
        else if (sec === 'outro' && isLate(cue)) push(t0, 'cta', false, ls);
        else if (SPEC[sec] && sec !== 'verse') push(t0, sec, false, ls);
        else { const v = gi + verseN * 3; push(t0, VERSE[v % 4], (v >> 2) % 2 === 1, ls); }
      }
      if (sec === 'chorus') chorusN++; else if (!SPEC[sec] || sec === 'verse') verseN++;
    } else if (cue.type === 'title') push(cue.t0, cue === firstTitle && !SEGS.length ? 'night' : 'village', false, []);   // a title after the opening gets its own plate
    else if (cue.type === 'fact') push(cue.t0, isLate(cue) ? 'cta' : 'fact', false, []);
    else if (cue.type === 'facts') push(cue.t0, 'bridge', true, (cue.items || []).map((i) => i.t - 0.1));
    else if (cue.type === 'cta') push(cue.t0, 'cta', false, []);
    else push(cue.t0, 'night', false, []);
  }
  if (!SEGS.length || SEGS[0].t0 > 0) SEGS.unshift({ t0: 0, key: 'night', mirror: false, lineT: [], seed: 99 });
  const segAt = (t) => { let k = 0; for (let i = 0; i < SEGS.length; i++) if (SEGS[i].t0 <= t) k = i; return k; };
  const zoneAt = (t) => { const s = SEGS[segAt(t)], z = SPEC[s.key].zone; return { ...z, cx: z.cx != null ? (s.mirror ? W - z.cx : z.cx) : null }; };

  // ---------- world drawing (plate + prism + windows + floating motifs) ----------
  function motif0(g, name, x, y, s, rot, a) {
    const sp = SPR[name]; if (!sp || a <= 0.01 || s <= 0) return;
    g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.scale(s * 1.05, s * 1.05); g.drawImage(sp, -sp.width / 2, -sp.height / 2); g.restore();
  }
  function world(g, seg, c) {
    const P = PLATES[seg.key], s = P.spec, t = c.t, chorus = seg.key.startsWith('chorus') || seg.key === 'outro';
    g.save();
    if (seg.mirror) { g.translate(W, 0); g.scale(-1, 1); }
    g.drawImage(P.cv, 0, 0);
    // the colour wheel turns one step on each downbeat (closed-form spring between steps)
    if (s.prism) {
      const [px, py, pr0, pa] = s.prism, pr = Math.min(pr0, 470), k = M.lastOf(M.A.downbeats, t), tk = k >= 0 ? M.A.downbeats[k] : 0;
      const step = chorus ? 0.26 : 0.12, rot = (Math.max(0, k) + (k >= 0 ? M.sp(t - tk, 'snappy') : 0)) * step;
      g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = pa * (0.85 + 0.15 * c.down);
      g.translate(px, py); g.rotate(rot); g.drawImage(PRISM, -pr, -pr, pr * 2, pr * 2); g.restore();
    }
    // a remembered window lights on every beat
    const bi = Math.max(0, c.beatIdx), n = P.wins.length;
    if (n) for (let j = 0; j < 3; j++) {
      const wv = P.wins[Math.floor(M.hash(bi * 3.1 + j * 7.7 + seg.seed) * n)], a = j === 0 ? 0.35 + 0.65 * c.beat : 0.45;
      g.fillStyle = `rgba(246,214,110,${a})`; g.beginPath(); g.arc(wv[0], wv[1], wv[2] * 1.4, 0, TAU); g.fill();
      g.fillStyle = `rgba(246,214,110,${a * 0.25})`; g.beginPath(); g.arc(wv[0], wv[1], wv[2] * 3.2, 0, TAU); g.fill();
    }
    // floating motifs: slot j changes on every 3rd line start (staggered), so something new arrives with each line
    const ns = s.slots.length, ls = seg.lineT, kk = M.lastOf(ls, t);
    // a motif whose box would cross a text box fades out just before that text arrives (and stays out while it shows)
    const KO = keepOut(g, t);
    const motif = !KO.length ? motif0 : (g2, name, x, y, sc, rot, a) => {
      const sp = SPR[name]; if (!sp) return;
      const X = seg.mirror ? W - x : x, hw = sp.width / 2 * sc * 1.05 * 0.85, hh = sp.height / 2 * sc * 1.05 * 0.85;
      let f = 1;
      for (const k of KO) if (X + hw > k.box[0] && X - hw < k.box[2] && y + hh > k.box[1] && y - hh < k.box[3]) f = Math.min(f, 1 - M.clamp((t - (k.t - 0.45)) / 0.3));
      motif0(g2, name, x, y, sc, rot, a * f);
    };
    for (let j = 0; j < ns; j++) {
      const [sx, sy, ss, inv, fixed] = s.slots[j]; if (!ss) continue;
      const gen = kk < j ? 0 : Math.floor((kk - j) / ns) + 1;
      const tc = gen > 0 ? ls[j + (gen - 1) * ns] : seg.t0;
      const kit = s.kit, pick = (gn) => fixed || kit[(j + gn * ns + seg.seed) % kit.length];
      const ph = j * 2.1 + seg.seed, bob = Math.sin(t * 0.9 + ph) * 12 - c.beat * 7 * (chorus ? 1.6 : 1);
      const roll = Math.sin(t * 0.45 + ph) * 0.07 + (chorus ? c.down * 0.1 * (j % 2 ? 1 : -1) : 0) + (inv ? Math.PI : 0);
      const e = tc < 0.05 ? 1 : M.clamp((t - tc) / 0.7), ee = M.ease.outBack(e);
      if (gen > 0 && t - tc < 0.3) { const x = M.ease.inExpo(M.clamp((t - tc) / 0.3)); motif(g, pick(gen - 1), sx + x * 60, sy + bob - x * 180, ss * (1 - 0.3 * x), roll - x * 0.5, 1 - x); }
      if (gen > 0 || seg.t0 > 0.05) motif(g, pick(gen), sx - (1 - ee) * 80, sy + bob + (1 - ee) * 160, ss * (0.6 + 0.4 * ee), roll + (1 - ee) * 0.6, M.clamp(e * 2.5));
      else motif(g, pick(gen), sx, sy + bob, ss, roll, 1);
    }
    g.restore();
  }

  // ---------- lyric layout ----------
  const LAY = {};
  function layLine(g, line, maxW, sizes, key, maxH = 1e9) {
    const k = line.text + '|' + key + '|' + maxH; if (LAY[k]) return LAY[k];
    const lay = (s) => { const L = M.layoutWords(g, line.words, { size: s, family: FD, weight: 700, maxW, lineH: 1.02, align: 'center' }); return { L, s, h: (L.rows - 1) * s * 1.02 + s * 0.95 }; };
    let best;
    for (const pass of [2, 3, 4]) {
      for (const s of sizes) {
        best = lay(s);
        if (L_ok(best, pass, maxH)) return (LAY[k] = best);
      }
    }
    // a very long line (many long words) shrinks further until the whole block fits the field's height
    for (let s = sizes[sizes.length - 1] - 6; best.h > maxH && s >= 64; s -= 6) best = lay(s);
    return (LAY[k] = best);
  }
  const L_ok = (b, pass, maxH) => b.L.rows <= pass && b.h <= maxH;
  const tilt = (cue, k) => { const h = M.hash(k * 3.7 + cue.t0); return (h < 0.5 ? -1 : 1) * (0.0175 + (h * 2 % 1) * 0.0175); };

  // wrap text into at most maxRows rows at the largest size that fits maxW
  function wrapFit(g, text, maxW, wt, maxS, minS, maxRows) {
    for (let sz = maxS; sz >= minS; sz -= 6) { const rows = M.wrap(g, text, maxW, { size: sz, family: FD, weight: wt }); if (rows.length <= maxRows && rows.every((r) => M.measure(g, r, { size: sz, family: FD, weight: wt }) <= maxW)) return { rows, s: sz }; }
    return { rows: M.wrap(g, text, maxW, { size: minS, family: FD, weight: wt }), s: minS };
  }
  // the facts grid: one cell per item (shared by the cue and by the motif keep-out below)
  const FLC = new Map();
  function factsLayout(g, cue) {
    if (FLC.has(cue)) return FLC.get(cue);
    const items = cue.items || [], n = items.length, cols = n <= 1 ? 1 : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols);
    const capB = capOver(cue.t0, cue.t1) ? 220 : 40, top = MG + (cue.kicker ? 110 : 30), bot = H - MG - capB;
    const cw = (W - 2 * MG - 80) / cols, ch = (bot - top) / rows;
    const out = items.map((it, k) => {
      const col = k % cols, row = Math.floor(k / cols), stag = rows === 1 ? 0 : (col % 2 ? 1 : -1) * Math.min(24, ch * 0.06);
      const px = MG + 40 + cw * (col + 0.5), py = top + ch * (row + 0.5) + stag;
      const bigS = String(it.big == null ? '' : it.big);
      const size = Math.round(Math.min(170, ch * 0.5, M.fit(g, bigS, cw - 60, { family: FD, weight: 900 }, 40, 170)));
      const ls = it.label ? Math.round(Math.min(46, Math.max(24, ch * 0.16), M.fit(g, it.label, cw - 40, { family: FD, weight: 600, style: 'italic' }, 24, 46))) : 0;
      const by = ls ? -ls * 0.6 : size * 0.3;
      const bw = Math.max(bigS ? M.measure(g, bigS, { size, family: FD, weight: 900 }) : 0, ls ? M.measure(g, it.label, { size: ls, family: FD, weight: 600, style: 'italic' }) : 0);
      // the text box (with room for the ink outline and the entry tilt)
      const box = [px - bw / 2 - 40, py + by - size * 0.95 - 30, px + bw / 2 + 40, py + by + (ls ? ls * 1.9 : size * 0.3) + 30];
      return { px, py, size, ls, bigS, by, box, t: it.t };
    });
    FLC.set(cue, out); return out;
  }
  // text boxes on screen at time t, each with the time it appears: floating motifs keep out of them
  function keepOut(g, t) {
    const cue = MAIN.find((c) => c.type === 'facts' && c.t0 <= t + 0.4 && c.t1 > t);
    return cue ? factsLayout(g, cue).map((f) => ({ box: f.box, t: f.t })) : [];
  }
  window.STYLE = {
    name: 'erachagall',
    fonts: [`normal 700 100px "${FD}"`, `normal 800 100px "${FD}"`, `normal 900 100px "${FD}"`, `italic 600 40px "${FD}"`],
    bg(g, c) {
      const t = c.t, k = segAt(t), seg = SEGS[k];
      g.fillStyle = C.indigo; g.fillRect(0, 0, W, H);
      const tc = seg.t0, p = k === 0 ? 1 : M.clamp((t - tc) / 0.75);
      if (p < 1) world(g, SEGS[k - 1], c);
      if (p >= 1) { world(g, seg, c); return; }
      // a new memory opens as a ragged painted circle from the calm field
      const z = SPEC[seg.key].zone, cx = z.cx != null ? (seg.mirror ? W - z.cx : z.cx) : 560, cy = z.cy;
      const R = M.ease.outQuint(p) * 2300;
      g.save(); g.beginPath();
      for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, rr = R * (1 + 0.05 * Math.sin(a * 5 + seg.seed) + 0.03 * Math.sin(a * 13)); i ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      g.closePath(); g.clip(); world(g, seg, c); g.restore();
    },
    cues: {
      title(g, cue, c) {
        const { lt, dur } = c, first = cue === firstTitle && cue.t0 < 0.05, LT = first ? lt + 1.6 : lt;
        const z = zoneAt(c.t), cx = z.cx != null ? z.cx : z.x + z.maxW / 2, out = M.ease.inExpo(M.map(lt, dur - 0.25, dur));
        const text = String(cue.text || '').trim(); if (!text) return;
        const T = wrapFit(g, text, z.maxW, 800, first ? 210 : 170, 110, 3);
        const size = T.s, rows = T.rows, total = rows.length * size * 1.04;
        let y = z.cy - total / 2 + size * 0.8;
        const rot = first ? -0.035 : 0.03;
        g.save(); g.translate(cx, z.cy); g.rotate(rot); g.translate(-cx, -z.cy);
        let wi = 0;
        rows.forEach((row) => {
          const ws = row.split(' '), sps = ws.map((w) => wordSprite(w, size, M.hero(w) ? C.yellow : C.cream, 800));
          const sw = M.measure(g, ' ', { size, family: FD, weight: 800 }), tw = sps.reduce((a, s) => a + s.w, 0) + sw * (ws.length - 1);
          let x = cx - tw / 2;
          sps.forEach((sp) => {
            const d = LT - 0.15 - wi * 0.14, e = M.ease.outQuint(M.clamp(d / 0.5)), dir = wi % 2 ? 1 : -1;
            if (e > 0) { g.save(); g.globalAlpha = M.clamp(d / 0.15) * (1 - out); g.translate(x + sp.w / 2, y - size * 0.35 - (1 - e) * 120 * dir - out * 90); g.rotate((1 - e) * 0.5 * dir); putWord(g, sp, -sp.w / 2, size * 0.35); g.restore(); }
            x += sp.w + sw; wi++;
          });
          y += size * 1.04;
        });
        g.restore();
        const a = M.clamp((LT - 0.1) / 0.25) * (1 - out);
        g.globalAlpha = a;
        if (cue.kicker) { const ks = Math.round(M.fit(g, cue.kicker, z.maxW, { family: FD, weight: 600, style: 'italic' }, 28, 46)); label(g, cue.kicker, cx, Math.max(MG + ks, z.cy - total / 2 - 40 - (1 - a) * 20), ks, { align: 'center' }); }
        g.globalAlpha = M.clamp((LT - 0.6) / 0.25) * (1 - out);
        if (cue.sub) { const ss = Math.round(M.fit(g, cue.sub, z.maxW + 100, { family: FD, weight: 600, style: 'italic' }, 26, 44)); label(g, cue.sub, cx, Math.min(H - MG - 10, z.cy + total / 2 + 66), ss, { align: 'center' }); }
        g.globalAlpha = 1;
      },

      lyric(g, cue, c) {
        const { t } = c, L = cue.lines || [];
        const big = !!cue.hero, sizes = big ? [180, 164, 148, 134, 122, 112] : [150, 138, 126, 116, 110];
        let li = 0; L.forEach((l, i) => { if (l.t0 - 0.25 <= t) li = i; });
        const drawLine = (k) => {
          const line = L[k]; if (!line) return;
          // a line has fully floated away before the next line's ghost appears, so two lines never share the field
          const exitEnd = (j) => { const l = L[j], nx = L[j + 1]; if (!nx) return Math.min(l.t1 + 0.96, cue.t1 - 0.02); const fw = nx.words && nx.words[0] ? nx.words[0].s : nx.t0; return Math.max(l.t0 + 0.3, Math.min(l.t1 + 0.31, nx.t0 - 0.04, fw - 0.12)); };
          const exitT = exitEnd(k) - 0.16, show = k > 0 ? Math.max(line.t0 - 0.25, exitEnd(k - 1)) : line.t0 - 0.25;
          if (t < show || t > exitT + 0.16) return;
          const z = zoneAt(Math.max(cue.t0, line.t0 - 0.05));   // a line keeps the field it was sung in
          const cap = capOver(line.t0 - 0.3, line.t1 + 0.3), floor = H - MG - (cap ? 210 : 60);
          const T = layLine(g, line, z.maxW, sizes, big + '|' + z.maxW, floor - (MG + 60));
          const cy = M.clamp(z.cy, MG + 60 + T.h / 2, floor - T.h / 2), cx = z.cx != null ? z.cx : z.x + z.maxW / 2;
          const ex = M.ease.inExpo(M.map(t, exitT, exitT + 0.16));
          g.save(); g.translate(cx, cy - ex * 80); g.rotate(tilt(cue, k) + ex * 0.06);
          const y0 = -T.h / 2 + T.s * 0.8;
          for (const w of T.L) {
            const sp = wordSprite(w.w, T.s, M.hero(w) ? C.yellow : C.cream, 700);
            const d = t - (w.s - 0.07), x = w.x, y = y0 + w.y;
            if (d < 0) { g.globalAlpha = 0.09 * M.clamp((t - show) / 0.15) * (1 - ex); putWord(g, sp, x, y); continue; }
            const e = M.ease.outQuint(M.clamp(d / 0.36)), dir = (w.x > 0 ? 1 : -1);
            g.save(); g.globalAlpha = Math.max(0.16, M.clamp(d / 0.12)) * (1 - ex);
            g.translate(x + sp.w / 2, y + (1 - e) * 48); g.rotate((1 - e) * 0.1 * dir); putWord(g, sp, -sp.w / 2, 0); g.restore();
          }
          g.restore();
        };
        if (li > 0) drawLine(li - 1);
        drawLine(li);
      },

      fact(g, cue, c) {
        const { lt, dur } = c, z = zoneAt(c.t), out = M.ease.inExpo(M.map(lt, dur - 0.22, dur));
        const cta = isLate(cue) && z.cx != null, left = z.cx == null, x0 = left ? z.x : z.cx;
        const big = String(cue.big == null ? '' : cue.big);
        const size = big ? Math.round(Math.min(230, M.fit(g, big, z.maxW - 40, { family: FD, weight: 900 }, 80, 240))) : 0;
        const ls = cue.label ? Math.round(M.fit(g, cue.label, z.maxW * 2, { family: FD, weight: 600, style: 'italic' }, 34, 50)) : 50;
        const lab = cue.label ? M.wrap(g, cue.label, z.maxW, { size: ls, family: FD, weight: 600, style: 'italic' }).slice(0, 4) : [];
        const lh = ls * 1.28, total = 60 + (size ? size * 0.9 + 30 : 0) + lab.length * lh + (cue.note ? 60 : 0);
        let y = Math.max(MG, (cta ? 560 : z.cy) - total / 2);
        const al = left ? 'left' : 'center';
        const a0 = M.clamp((lt - 0.05) / 0.2) * (1 - out);
        g.globalAlpha = a0; if (cue.kicker) label(g, cue.kicker, x0, y + 40, Math.round(M.fit(g, cue.kicker, z.maxW, { family: FD, weight: 600, style: 'italic' }, 28, 46)), { align: al }); y += 60;
        if (size) {
          const e = M.ease.outQuint(M.clamp((lt - 0.1) / 0.5)), sp = wordSprite(big, size, C.yellow, 900);
          g.save(); g.globalAlpha = M.clamp((lt - 0.1) / 0.15) * (1 - out);
          const bx = left ? x0 : x0 - sp.w / 2, by = y + size * 0.82;
          g.translate(bx + sp.w / 2, by - size * 0.35 + (1 - e) * 110 - out * 80); g.rotate(-0.03 + (1 - e) * 0.25); putWord(g, sp, -sp.w / 2, size * 0.35); g.restore();
          y += size * 0.9 + 30;
        }
        lab.forEach((l, i) => { const e2 = M.ease.outQuint(M.clamp((lt - 0.3 - i * 0.08) / 0.4)); g.globalAlpha = M.clamp((lt - 0.3 - i * 0.08) / 0.2) * (1 - out); label(g, l, x0, y + ls + (1 - e2) * 60, ls, { align: al }); y += lh; });
        if (cue.note) { g.globalAlpha = M.clamp((lt - 0.55) / 0.2) * (1 - out); label(g, cue.note, x0, y + 56, Math.round(M.fit(g, cue.note, z.maxW, { family: FD, weight: 600, style: 'italic' }, 26, 36)), { align: al, color: '#CFE0D8' }); }
        g.globalAlpha = 1;
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c, out = M.ease.inExpo(M.map(lt, dur - 0.2, dur)), items = cue.items || [], n = items.length;
        if (!n) return;
        g.globalAlpha = M.clamp(lt / 0.2) * (1 - out);
        if (cue.kicker) label(g, cue.kicker, W / 2, MG + 50, Math.round(M.fit(g, cue.kicker, W - 2 * MG - 100, { family: FD, weight: 600, style: 'italic' }, 28, 46)), { align: 'center' });
        const FL = factsLayout(g, cue);
        items.forEach((it, k) => {
          const d = t - it.t + 0.08; if (d < 0) return;
          const { px, py, size, ls, bigS, by } = FL[k];
          const sp = wordSprite(bigS || ' ', size, k === 0 ? C.yellow : C.cream, 900), e = M.ease.outQuint(M.clamp(d / 0.4));
          g.save(); g.globalAlpha = M.clamp(d / 0.12) * (1 - out); g.translate(px, py + (1 - e) * 100 - out * 70); g.rotate((M.hash(k + 4) - 0.5) * 0.06 + (1 - e) * 0.3 * (k % 2 ? 1 : -1));
          if (bigS) putWord(g, sp, -sp.w / 2, by);
          if (ls) label(g, it.label, 0, by + ls * 1.5, ls, { align: 'center' });
          g.restore();
        });
        g.globalAlpha = 1;
      },

      caption(g, cue, c) {
        const { lt, dur } = c, inn = M.ease.outQuint(M.clamp(lt / 0.4)), out = M.ease.inExpo(M.map(lt, dur - 0.22, dur));
        const size = 36, tw = M.measure(g, cue.text, { size, family: FD, weight: 600, style: 'italic' });
        // the pill is a painted blob; its left edge (with wobble) stays inside the 96 px safe margin
        const x = MG + 82, y = H - MG - 30 + (1 - inn) * 40 + out * 30;
        g.save(); g.globalAlpha = M.clamp(lt / 0.2) * (1 - out); g.translate(x, y); g.rotate(-0.012);
        blob(g, tw / 2, -12, tw / 2 + 52, 46, hstr(cue.text), 'rgba(18,22,60,.88)', 0.035, 14);
        g.strokeStyle = 'rgba(242,197,61,.0)';
        label(g, cue.text, 0, 0, size);
        g.restore();
      },

      cta(g, cue, c) {
        const { lt } = c, z = zoneAt(c.t), cx = z.cx != null ? z.cx : z.x + z.maxW / 2;
        // an end card with no text of its own closes on the film's title (or its last title / headline fact)
        const lastT = MAIN.filter((x) => x.type === 'title' && x.text).pop(), lastF = MAIN.filter((x) => x.type === 'fact' && x.big != null && x.big !== '').pop();
        const ctaText = cue.text || (cue.date || cue.sub ? '' : TL.title || (lastT && lastT.text) || (lastF && String(lastF.big)) || '');
        const parts = String(ctaText || '').split('|').map((s) => s.trim()).filter(Boolean);
        // each '|' part is one line; a long part wraps, and the whole block shrinks until it fits (at most 4 rows)
        let size = 180, lines = parts;
        for (; size >= 110; size -= 6) { lines = parts.flatMap((p) => M.wrap(g, p, z.maxW, { size, family: FD, weight: 800 })); if (lines.length <= 4 && lines.length * size * 1.04 <= 520) break; }
        size = Math.max(110, size);
        const blockH = lines.length * size * 1.04, cy = Math.max(MG + 70 + blockH / 2, z.cy);
        let y = cy - blockH / 2 + size * 0.8, wi = 0;
        g.save(); g.translate(cx, cy); g.rotate(-0.025); g.translate(-cx, -cy);
        lines.forEach((l) => {
          const sp = wordSprite(l, size, C.cream, 800), d = lt - 0.2 - wi * 0.25, e = M.ease.outQuint(M.clamp(d / 0.6));
          if (e > 0) { g.save(); g.globalAlpha = M.clamp(d / 0.15); g.translate(cx, y - size * 0.35 + (1 - e) * 140); g.rotate((1 - e) * 0.4 * (wi % 2 ? 1 : -1)); putWord(g, sp, -sp.w / 2, size * 0.35); g.restore(); }
          y += size * 1.04; wi++;
        });
        g.restore();
        let yb = cy + blockH / 2 + 30;
        if (cue.kicker) { g.globalAlpha = M.clamp((lt - 0.9) / 0.3); const ks = Math.round(M.fit(g, cue.kicker, W - 2 * MG - 200, { family: FD, weight: 600, style: 'italic' }, 26, 38)); label(g, cue.kicker, cx, Math.max(MG + ks, cy - blockH / 2 - 30), ks, { align: 'center' }); }
        if (cue.date) {
          const ds = Math.round(Math.min(120, M.fit(g, cue.date, 1200, { family: FD, weight: 900 }, 60, 120))), sp = wordSprite(String(cue.date), ds, C.yellow, 900);
          const d = lt - 1.0, e = M.ease.outQuint(M.clamp(d / 0.5)), dy = yb + ds * 0.85;
          if (d > 0) { g.save(); g.globalAlpha = M.clamp(d / 0.15); g.translate(cx, dy + (1 - e) * 90); g.rotate(0.02 + (1 - e) * 0.2); putWord(g, sp, -sp.w / 2, 0); g.restore(); }
          yb += ds * 1.15;
        }
        const sub = cue.sub ? String(cue.sub).split(' · ') : [];
        const half = (W - 2 * MG) / 2 - 80;
        const ss = sub.length ? Math.round(Math.min(...sub.map((s) => M.fit(g, s, half, { family: FD, weight: 600, style: 'italic' }, 24, 36)))) : 36;
        const rowsN = Math.ceil(sub.length / 2), lh = ss * 1.6;
        const y0 = Math.min(yb + ss + 10, H - MG - 10 - (rowsN - 1) * lh);
        sub.forEach((s, i) => {
          const d = lt - 1.5 - i * 0.15; if (d < 0) return;
          g.globalAlpha = M.clamp(d / 0.25);
          const single = sub.length === 1, col = i % 2, row = Math.floor(i / 2), x = single ? cx : col ? W / 2 + 40 : W / 2 - 40;
          label(g, s, x, y0 + row * lh + (1 - M.ease.outQuint(M.clamp(d / 0.4))) * 30, ss, { align: single ? 'center' : col ? 'left' : 'right' });
        });
        g.globalAlpha = 1;
      },
    },
    post(g, c) {
      // film grain is baked into each plate (the canvas texture of a painting does not flicker)
    },
  };
})();
