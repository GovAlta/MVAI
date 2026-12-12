/* STYLE: eraimpressionism — "Broken Colour, Open Air" (1874 Impressionism, Monet's plein-air manner).
 * Ported from the huashu-art-motion recipe 08_impressionism and its lib/medium.js MEDIUM.broken pass
 * (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf). Re-implemented here; the recipe's
 * girl/cat vignette and interior are NOT ported. What is kept: clean forms first, then a broken-colour
 * repaint at load (short curved dabs, lights pushed warm, darks pushed cool violet, the light primer showing
 * through the gaps), stroke direction fields per region (sky sweeps, horizontal water, upright grass), fixed
 * stroke positions (no full-screen boil, the recipe's v2 fix), and life carried by local motifs only:
 * sunlight glints that flicker irregularly, drifting clouds, water rows that break reflections.
 * Anchors (public domain, fetched to out/refs/eraimpressionism): Impression, Sunrise (1872), Poppy Field
 * near Argenteuil (1873), Woman with a Parasol (1875).
 * Composition rule: low horizon, the sky takes the upper half or more and carries the words; one small
 * saturated orange-red accent (sun, poppies) sits off-centre against greys and blues; water or field
 * stretches the foreground into horizontal broken strokes.
 * Type: Cormorant Garamond (a 19th-century French old-style face) painted with a dab-texture fill.
 * One accent: vermilion = the film's own key terms (M.key) and the CTA date.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const PW = 2112, PH = 1188;                        // plates are 1.1x the stage so the camera can drift
  const F = 'Cormorant Garamond';
  const C = {
    ultra: '#1F2A5E', ultra2: '#2B3A78', ultra3: '#18214A',
    cream: '#F6EEDD', cream2: '#EADFC8', cream3: '#FFF7E8',
    verm: '#A3301A', vermL: '#F2793A', sun: '#EE5A22',
    veilL: '#F3ECDF', veilD: '#2E4646', primer: '#EFE6D6',
  };
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const UNSUNG = '#4A5578';                           // mid violet-blue: waiting words stay >= 4.5:1 on the haze
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); if (fn) fn(x, w, h); return cv; }

  // ---------- MEDIUM.broken (re-implemented from huashu lib/medium.js, MIT) ----------
  // Repaint a clean canvas as broken colour: every sample becomes one tapered, slightly bent dab along
  // angle(x,y); lights lean warm, darks lean cool violet; some cells skipped so the blurred base shows.
  function broken(src, o) {
    const { cell = 9, len = 26, wid = 8, passes = 2, angle = () => 0, seed = 1, warm = [255, 228, 170], cool = [118, 116, 196], jit = 22, skip = 0.1, sat = 1.08, base = true, y0 = 0, primer = 0, stoch = false, aj = 0.7 } = o;
    const w = src.width, h = src.height, out = mk(w, h), g = out.getContext('2d');
    const d = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, r = M.rng(seed * 977);
    if (base) { const sm = mk(Math.ceil(w / 8), Math.ceil(h / 8)); const sg = sm.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(src, -2, -2, sm.width + 4, sm.height + 4); g.imageSmoothingQuality = 'high'; g.drawImage(sm, -14, -14, w + 28, h + 28); if (primer) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = primer; g.fillStyle = C.primer; g.fillRect(0, 0, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }   // cheap soft blur (down/up-sample) instead of a filter pass
    g.lineCap = 'round';
    for (let pass = 0; pass < passes; pass++) {
      const cs = cell * (pass ? 0.85 : 1), L = len * (pass ? 0.6 : 1), Wd = wid * (pass ? 0.6 : 1), pts = [];
      for (let y = y0; y < h + cs; y += cs) for (let x = 0; x < w + cs; x += cs) pts.push([x + (r() - 0.5) * cs, y + (r() - 0.5) * cs]);
      for (let i = pts.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const tmp = pts[i]; pts[i] = pts[j]; pts[j] = tmp; }
      for (const [x, y] of pts) {
        const q1 = r(), q2 = r(), q3 = r(), q4 = r(), q5 = r(), q6 = r();   // fixed draw count per cell: positions never reshuffle
        if (q1 < skip) continue;
        const xi = clamp(x | 0, 0, w - 1), yi = clamp(y | 0, 0, h - 1), k = (yi * w + xi) * 4;
        if (d[k + 3] < 8) continue;
        const al = d[k + 3] / 255;
        if (stoch && al < 0.98 && Math.pow(al, 0.8) < (q1 - skip) / (1 - skip)) continue;   // ragged edges, never a smooth fade
        let R = d[k], G = d[k + 1], B = d[k + 2];
        const lum = (R * 0.3 + G * 0.59 + B * 0.11) / 255, t2 = (q2 - 0.5) * 2;
        const tint = lum > 0.55 ? warm : cool, tm = Math.abs(t2) * 0.24 * (lum > 0.55 ? lum : 1 - lum);
        R = lerp(R, tint[0], tm) + t2 * jit * 0.5; G = lerp(G, tint[1], tm) + t2 * jit * 0.45; B = lerp(B, tint[2], tm) + t2 * jit * 0.4;
        const mx = (R + G + B) / 3; R = mx + (R - mx) * sat; G = mx + (G - mx) * sat; B = mx + (B - mx) * sat;
        const sc = 0.45 + 1.5 * Math.pow(q4, 1.8), a = angle(x, y) + (q3 - 0.5) * aj * (1.4 - Math.min(1, sc) * 0.6), l = L * sc * (0.8 + q5 * 0.4), wd = Wd * (0.55 + q5 * 0.6) * (0.7 + 0.45 * sc), bend = (q6 - 0.5) * 0.5 * l;
        const cx = Math.cos(a), sx = Math.sin(a);
        g.strokeStyle = `rgb(${clamp(R, 0, 255) | 0},${clamp(G, 0, 255) | 0},${clamp(B, 0, 255) | 0})`;
        g.globalAlpha = stoch ? 0.88 : (d[k + 3] < 250 ? 0.9 * al : 0.9); g.lineWidth = wd;
        g.beginPath(); g.moveTo(x - cx * l / 2, y - sx * l / 2); g.quadraticCurveTo(x - sx * bend, y + cx * bend, x + cx * l / 2, y + sx * l / 2); g.stroke();
      }
    }
    g.globalAlpha = 1; return out;
  }
  const nz = (x, y, s) => M.noise2(x * 0.004, y * 0.004, s);
  // lay n hand dabs inside a path (sampled, not clipped, so the edge stays ragged)
  function dabArea(g, r, path, bx, by, bw, bh, cols, ang, len, wid, n, alpha = 0.92) {
    g.save(); g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = bx + r() * bw, y = by + r() * bh, a = ang + (r() - 0.5) * 0.6, l = len * (0.5 + r() * 0.9), wd = wid * (0.6 + r() * 0.7), c = cols[(r() * cols.length) | 0];
      if (!g.isPointInPath(path, x, y)) continue;
      g.globalAlpha = alpha * (0.75 + r() * 0.25); g.strokeStyle = c; g.lineWidth = wd;
      g.beginPath(); g.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); g.lineTo(x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); g.stroke();
    }
    g.restore();
  }
  function hdab(g, x, y, l, w, c, a, ang = 0) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - Math.cos(ang) * l / 2, y - Math.sin(ang) * l / 2); g.lineTo(x + Math.cos(ang) * l / 2, y + Math.sin(ang) * l / 2); g.stroke(); }
  // a far farmhouse: lit gable wall, violet shadow side, terracotta roof, two dark windows, a chimney
  function house(g, r, x, y, s) {
    const fw = 92 * s, sw = 40 * s, wh = 46 * s, rh = 34 * s;
    const front = new Path2D(); front.rect(x, y - wh, fw, wh);
    const side = new Path2D(); side.moveTo(x + fw, y); side.lineTo(x + fw, y - wh); side.lineTo(x + fw + sw, y - wh - 8 * s); side.lineTo(x + fw + sw, y - 6 * s); side.closePath();
    const roof = new Path2D(); roof.moveTo(x - 6 * s, y - wh); roof.lineTo(x + fw / 2, y - wh - rh); roof.lineTo(x + fw / 2 + sw + 6 * s, y - wh - rh - 6 * s); roof.lineTo(x + fw + sw + 6 * s, y - wh - 10 * s); roof.lineTo(x + fw + 6 * s, y - wh); roof.closePath();
    g.save(); g.fillStyle = '#E2D3BC'; g.globalAlpha = 0.9; g.fill(front); g.fillStyle = '#ADA6BA'; g.fill(side); g.fillStyle = '#B66A4E'; g.fill(roof); g.restore();
    dabArea(g, r, front, x - 4, y - wh - 4, fw + 8, wh + 8, ['#F3E7D2', '#EBDCC2', '#F7EEDC', '#E4D2BA'], -1.45, 16 * s, 7 * s, 90);
    dabArea(g, r, side, x + fw - 2, y - wh - 10 * s, sw + 4, wh + 12 * s, ['#A9A1BE', '#9C97B4', '#B4ACC4'], -1.4, 14 * s, 6 * s, 50);
    dabArea(g, r, roof, x - 8 * s, y - wh - rh - 8 * s, fw + sw + 16 * s, rh + 10 * s, ['#B9634A', '#C47A5C', '#A85A44', '#CF8A66'], -0.35, 18 * s, 6 * s, 110);
    g.save(); g.lineCap = 'butt';
    for (const fx of [0.24, 0.62]) { hdab(g, x + fw * fx, y - wh * 0.5, 13 * s, 9 * s, '#4F5E66', 0.9, -1.5); }
    hdab(g, x + fw * 0.4, y - wh - rh * 0.6 - 10 * s, 18 * s, 8 * s, '#9B5340', 0.95, -1.5);
    g.restore();
  }
  // a sailboat painted with dabs: lit mainsail, violet jib, dark hull, and a reflection broken into horizontal touches
  function sail(g, r, x, y, s) {
    const main = new Path2D(); main.moveTo(x + 2, y - 8); main.lineTo(x + 6, y - 230 * s); main.quadraticCurveTo(x + 62 * s, y - 110 * s, x + 88 * s, y - 10); main.closePath();
    const jib = new Path2D(); jib.moveTo(x - 3, y - 8); jib.lineTo(x + 1, y - 180 * s); jib.quadraticCurveTo(x - 30 * s, y - 80 * s, x - 58 * s, y - 10); jib.closePath();
    g.save(); g.lineCap = 'round';
    dabArea(g, r, main, x - 6, y - 236 * s, 100 * s, 232 * s, ['#F6F0E2', '#FBF6EA', '#EDE3CC', '#F2E6D0', '#E2DCD6'], -1.35, 26 * s, 9 * s, 300);
    dabArea(g, r, jib, x - 62 * s, y - 186 * s, 66 * s, 180 * s, ['#C9C4D6', '#B8B5CC', '#D8D0D8', '#C2BCCE'], -1.2, 22 * s, 8 * s, 180);
    hdab(g, x + 3, y - 120 * s, 230 * s, 3 * s, '#4A4E5E', 0.8, -1.555);
    for (let i = 0; i < 14; i++) hdab(g, x - 60 * s + r() * 150 * s, y + (r() - 0.5) * 8 * s, (24 + r() * 30) * s, (6 + r() * 5) * s, ['#3D4A5A', '#2F3D4E', '#4A5868'][(r() * 3) | 0], 0.9, (r() - 0.5) * 0.12);
    // reflection: rows of short horizontal dabs, narrowing and thinning with depth, with gaps of water between
    for (let k = 0; k < 22; k++) {
      const dep = k / 22, yy = y + 14 + k * 7.5 * s, n = 1 + ((r() * 3) | 0);
      for (let j = 0; j < n; j++) {
        if (r() < 0.25 + dep * 0.3) continue;
        const xx = x + (r() * 80 - 20) * s * (1 - dep * 0.4) + (r() - 0.5) * 18 * s, l = (14 + r() * 40) * s * (1 - dep * 0.45);
        hdab(g, xx, yy, l, (4 + r() * 4) * s, ['#EEE6D2', '#E2DCE4', '#F4ECDA', '#C9CCD8'][(r() * 4) | 0], (0.75 - dep * 0.45) * (0.7 + r() * 0.3), (r() - 0.5) * 0.08);
      }
      if (r() < 0.6) hdab(g, x + (r() - 0.5) * 10 * s, yy + 3, (6 + r() * 10) * s, 3 * s, '#5A6070', 0.5 * (1 - dep), 0);
    }
    g.restore();
  }

  // ---------- clean-form helpers ----------
  function vgrad(g, y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s)); return gr; }
  // broken colour needs neighbouring hues in the clean form too: lilac, cream and pink patches in the sky
  function mottle(g, r, y0, y1, cols, n = 40, a = 0.35) {
    g.save(); g.globalAlpha = a;
    for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.beginPath(); g.ellipse(r() * PW, y0 + r() * (y1 - y0), 120 + r() * 260, 40 + r() * 90, (r() - 0.5) * 0.6, 0, TAU); g.fill(); }
    g.restore();
  }
  function blob(g, cx, cy, rx, ry, n, r, col, spread = 1) {
    g.fillStyle = col;
    for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * spread; g.beginPath(); g.ellipse(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d * 0.8, rx * (0.35 + r() * 0.4), ry * (0.35 + r() * 0.4), 0, 0, TAU); g.fill(); }
  }
  function treeBand(g, r, y, x0, x1, hMin, hMax, cols) {
    for (let x = x0; x < x1; x += 30 + r() * 50) {
      const h = hMin + r() * (hMax - hMin), w = 50 + r() * 90;
      blob(g, x, y - h * 0.55, w, h * 0.55, 7, r, cols[2]);
      blob(g, x - w * 0.15, y - h * 0.65, w * 0.8, h * 0.45, 5, r, cols[1]);
      blob(g, x - w * 0.3, y - h * 0.8, w * 0.5, h * 0.3, 3, r, cols[0]);
    }
  }
  function cumulus(g, r, cx, cy, w, h) {
    const gr = g.createLinearGradient(0, cy - h, 0, cy + h * 0.6);
    gr.addColorStop(0, '#FBF6EA'); gr.addColorStop(0.55, '#EEE8DC'); gr.addColorStop(1, '#B4B1C8');
    g.fillStyle = gr;
    for (let i = 0; i < 14; i++) { const x = cx + (r() - 0.5) * w, y = cy + (r() - 0.7) * h * 0.8, rr = h * (0.3 + r() * 0.45) * (1 - Math.abs(x - cx) / w); if (rr > 4) { g.beginPath(); g.ellipse(x, y, rr * 1.4, rr, 0, 0, TAU); g.fill(); } }
    g.beginPath(); g.ellipse(cx, cy + h * 0.15, w * 0.5, h * 0.22, 0, 0, TAU); g.fill();
  }

  // ---------- plates (built once at load; each = sky + land + optional clouds) ----------
  const skyAng = (base, amp, s) => (x, y) => base + nz(x, y, s) * amp;
  function buildDawn() {          // harbour at sunrise: grey-teal fog, the one orange sun, water of horizontal dabs
    const hz = 0.57 * PH, r = M.rng(11);
    const sky = mk(PW, PH, (g) => {
      g.fillStyle = vgrad(g, 0, hz, ['#6F7E79', '#857F70', '#A6907C', '#B79C86']); g.fillRect(0, 0, PW, PH);
      g.globalAlpha = 0.55;
      for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#D9794A' : '#C96B4A'; g.beginPath(); g.ellipse(PW * (0.25 + r() * 0.6), PH * (0.06 + r() * 0.26), 160 + r() * 260, 14 + r() * 22, (r() - 0.5) * 0.15, 0, TAU); g.fill(); }
      g.globalAlpha = 0.35; g.fillStyle = '#7E9A95'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(PW * r(), PH * (0.15 + r() * 0.3), 200 + r() * 300, 30 + r() * 30, 0, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    });
    const land = mk(PW, PH, (g) => {
      // hazy far quay: cranes, masts, chimneys dissolved in fog
      g.fillStyle = '#7C908A'; g.fillRect(0, hz - 26, PW, 40);
      g.strokeStyle = '#5F7774'; g.globalAlpha = 0.75;
      for (let i = 0; i < 26; i++) { const x = PW * (0.02 + r() * 0.45), h = 80 + r() * 260; g.lineWidth = 3 + r() * 5; g.beginPath(); g.moveTo(x, hz); g.lineTo(x + (r() - 0.5) * 20, hz - h); g.stroke(); }
      for (let i = 0; i < 5; i++) { const x = PW * (0.58 + r() * 0.35), h = 60 + r() * 140; g.lineWidth = 6; g.beginPath(); g.moveTo(x, hz); g.lineTo(x, hz - h); g.lineTo(x + 70, hz - h + 30); g.stroke(); }
      g.globalAlpha = 1;
      g.fillStyle = vgrad(g, hz, PH, ['#7C8E86', '#5E7570', '#4C6560', '#3E5651']); g.fillRect(0, hz, PW, PH - hz);
      g.globalAlpha = 0.5; g.fillStyle = '#8A9C93';
      for (let i = 0; i < 18; i++) { g.beginPath(); g.ellipse(PW * r(), hz + (PH - hz) * r(), 120 + r() * 220, 5 + r() * 8, 0, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
      // two dark boats
      for (const [bx, by, s] of [[0.27, 0.74, 1.0], [0.41, 0.86, 1.35], [0.12, 0.66, 0.6]]) {
        g.fillStyle = '#26393A'; g.beginPath(); g.ellipse(PW * bx, PH * by, 70 * s, 13 * s, 0, 0, TAU); g.fill();
        g.fillRect(PW * bx - 4 * s, PH * by - 52 * s, 9 * s, 46 * s);
      }
    });
    const ang = (x, y) => y < hz ? -0.05 + nz(x, y, 3) * 0.35 : (y < hz + 30 ? -1.45 : 0.02 + nz(x, y, 4) * 0.12);
    const S = broken(sky, { cell:  12, len: 54, wid:  13, passes: 2, angle: ang, seed: 3, jit: 18, sat: 1.05, primer: 0.18, skip: 0.14 });
    const L = broken(land, { cell:  9, passes: 2, len: 40, wid: 10, angle: ang, seed: 5, jit: 22, sat: 1.08, warm: [240, 200, 160], cool: [80, 96, 120], base: true, primer: 0.42, skip: 0.24 });
    const glints = [];
    for (let i = 0; i < 90; i++) glints.push({ x: PW * (0.15 + r() * 0.8), y: hz + 20 + (PH - hz - 40) * r(), l: 20 + r() * 40, w: 4 + r() * 4, c: r() < 0.5 ? '#9DB2A8' : '#C9B7A0', ph: r() * TAU, sp: 2 + r() * 4, hz: 1 });
    return { key: 'dawn', sky: S, land: L, hz: hz, water: hz + 8, mode: 'dark', top: 80, sun: [PW * 0.8, PH * 0.4], glints, cloud: null };
  }
  function buildPoppy() {         // poppy field: high blue sky, a low line of trees, a sloping field of red dabs
    const hz = 0.62 * PH, r = M.rng(21);
    const sky = mk(PW, PH, (g) => { g.fillStyle = vgrad(g, 0, hz + 60, ['#86A5C8', '#A3BAD3', '#C7D2DA', '#E6E3D8']); g.fillRect(0, 0, PW, PH); mottle(g, r, 0, hz, ['#A9B4DA', '#E8DCCB', '#C8B9D4', '#7FA9C9', '#E9D2C8']); });
    const land = mk(PW, PH, (g) => {
      treeBand(g, r, hz + 10, 380, PW + 60, 40, 120, ['#7E8C4E', '#5D6E3E', '#3F5350']);
      treeBand(g, r, hz + 18, -40, 300, 120, 220, ['#7E8C4E', '#566A3A', '#3D5150']);
            g.beginPath(); g.moveTo(0, hz + 30); g.quadraticCurveTo(PW * 0.4, hz + 10, PW, hz + 40); g.lineTo(PW, PH); g.lineTo(0, PH); g.closePath();
      g.fillStyle = vgrad(g, hz, PH, ['#C7C3A0', '#B6A880', '#A08F66', '#8E7E58']); g.fill();
      g.globalAlpha = 0.6; g.fillStyle = '#B07A55'; g.beginPath(); g.moveTo(0, hz + 80); g.quadraticCurveTo(PW * 0.3, hz + 60, PW * 0.55, PH); g.lineTo(0, PH); g.fill();
      g.fillStyle = '#C9CDB8'; g.beginPath(); g.moveTo(PW * 0.55, hz + 40); g.quadraticCurveTo(PW * 0.8, hz + 50, PW, hz + 60); g.lineTo(PW, PH * 0.82); g.quadraticCurveTo(PW * 0.75, PH * 0.75, PW * 0.6, hz + 60); g.fill();
      g.globalAlpha = 1;
    });
    const ang = (x, y) => y < hz - 40 ? -0.12 + nz(x, y, 1) * 0.4 : (y < hz + 20 ? -1.2 + nz(x, y, 2) * 0.6 : -0.28 + nz(x, y, 5) * 0.5);
    const S = broken(sky, { cell:  12, len: 52, wid:  13, passes: 2, angle: ang, seed: 7, jit: 20, primer: 0.15, skip: 0.12 });
    const L = broken(land, { cell:  8, passes: 1, len: 30, wid: 10, angle: ang, seed: 9, jit: 26, primer: 0.12 });
    house(L.getContext('2d'), M.rng(23), PW * 0.6 - 6, hz + 6, 1.05);
    // poppies after the repaint, as pure unmixed dabs (the recipe keeps poppy red out of the palette jitter)
    const lg = L.getContext('2d'); lg.lineCap = 'round';
    for (let i = 0; i < 1500; i++) {
      const u = r(), y = hz + 50 + (PH - hz - 40) * Math.pow(u, 0.8), lim = PW * (0.15 + 0.55 * (y - hz) / (PH - hz)), x = r() * lim * 1.15;
      if (r() > 0.85 - 0.5 * (1 - x / lim)) continue;
      const s = 2 + (y - hz) / (PH - hz) * 9 * (0.6 + r() * 0.8);
      lg.strokeStyle = ['#E0482A', '#D03A20', '#EF6A3C', '#C83322'][(r() * 4) | 0]; lg.lineWidth = s;
      const a = -0.3 + (r() - 0.5) * 0.8; lg.beginPath(); lg.moveTo(x - Math.cos(a) * s * 0.6, y - Math.sin(a) * s * 0.6); lg.lineTo(x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.6); lg.stroke();
    }
    const glints = [];
    for (let i = 0; i < 110; i++) glints.push({ x: PW * r(), y: hz + 60 + (PH - hz - 80) * r(), l: 12 + r() * 22, w: 4 + r() * 4, c: r() < 0.6 ? '#F4E9B8' : '#FFF6DC', ph: r() * TAU, sp: 3 + r() * 5, hz: 0 });
    return { key: 'poppy', sky: S, land: L, hz, water: null, mode: 'dark', top: 150, glints, cloud: { y: 40, spd: 9, dy: 0 } };
  }
  function buildWindy() {         // windy hill: the sky is the subject, clouds swept on the diagonal, grass bent by wind
    const hz = 0.76 * PH, r = M.rng(31);
    const sky = mk(PW, PH, (g) => { g.fillStyle = vgrad(g, 0, PH, ['#557FBC', '#7FA3D0', '#A9C2DE', '#D2DCE2']); g.fillRect(0, 0, PW, PH); mottle(g, r, 0, hz, ['#9DB8E0', '#E4E2D6', '#6E8FC8', '#B9C4E4', '#D9E4E8'], 50, 0.4); });
    const land = mk(PW, PH, (g) => {
      g.beginPath(); g.moveTo(0, PH * 0.9); g.quadraticCurveTo(PW * 0.45, PH * 0.84, PW * 0.72, hz + 6); g.quadraticCurveTo(PW * 0.88, hz - 30, PW, hz - 40); g.lineTo(PW, PH); g.lineTo(0, PH); g.closePath();
      g.fillStyle = vgrad(g, hz - 40, PH, ['#B9BE62', '#7F9145', '#5C7140', '#4A5E5C']); g.fill();
      g.globalAlpha = 0.6; for (let i = 0; i < 60; i++) { g.fillStyle = r() < 0.5 ? '#D9C95A' : '#E8E0A0'; g.beginPath(); g.ellipse(PW * (0.4 + r() * 0.6), hz + 40 + r() * (PH - hz), 8 + r() * 18, 4 + r() * 6, 0, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    });
    const ang = (x, y) => y < hz - 60 ? -0.5 + nz(x, y, 6) * 0.45 : -1.15 + nz(x, y, 8) * 0.5;
    const S = broken(sky, { cell:  12, len: 58, wid:  13, passes: 2, angle: ang, seed: 13, jit: 22, sat: 1.1, primer: 0.15, skip: 0.12 });
    const L = broken(land, { cell:  8, passes: 1, len: 34, wid: 10, angle: ang, seed: 15, jit: 28, sat: 1.12 });
    const glints = [];
    for (let i = 0; i < 100; i++) { const x = PW * (0.45 + r() * 0.55); glints.push({ x, y: hz + 10 + (PH - hz) * r(), l: 14 + r() * 20, w: 4 + r() * 3, c: r() < 0.6 ? '#F2E89A' : '#FFF8D8', ph: r() * TAU, sp: 3 + r() * 6, hz: 0, a: -1.1 }); }
    return { key: 'windy', sky: S, land: L, hz, water: null, mode: 'dark', top: 90, glints, cloud: { y: 10, spd: 26, dy: 0, streak: true } };
  }
  function buildRiver() {         // river at Argenteuil: far bank of trees, white sails, water that breaks every reflection
    const hz = 0.52 * PH, r = M.rng(41);
    const sky = mk(PW, PH, (g) => { g.fillStyle = vgrad(g, 0, hz + 40, ['#93B0CF', '#B3C7D9', '#D3DBDB', '#E7E1D2']); g.fillRect(0, 0, PW, PH); mottle(g, r, 0, hz, ['#E7D8C6', '#B8C0DC', '#EBDDD0', '#9FBAD4']); });
    const land = mk(PW, PH, (g) => {
      treeBand(g, r, hz + 6, -40, PW + 40, 50, 130, ['#93A05E', '#6B7D48', '#4C5F4E']);
            g.fillStyle = vgrad(g, hz, PH, ['#A2B3BC', '#859FB2', '#7189A3', '#5F7690']); g.fillRect(0, hz + 6, PW, PH - hz);
      // reflections of the bank: elongated, darker greens
      g.globalAlpha = 0.55; for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.5 ? '#56704F' : '#6D8256'; g.beginPath(); g.ellipse(PW * r(), hz + 20 + r() * 60, 40 + r() * 90, 8 + r() * 22, 0, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    });
    const ang = (x, y) => y < hz - 30 ? -0.08 + nz(x, y, 9) * 0.5 : (y < hz + 6 ? -1.3 + nz(x, y, 10) * 0.8 : 0.0 + nz(x, y, 11) * 0.1);
    const S = broken(sky, { cell:  12, len: 50, wid:  13, passes: 2, angle: ang, seed: 17, jit: 18, primer: 0.15, skip: 0.12 });
    const L = broken(land, { cell:  8, passes: 1, len: 32, wid: 10, angle: ang, seed: 19, jit: 22, primer: 0.2, skip: 0.14 });
    { const lg = L.getContext('2d'), hr = M.rng(43); [[0.14, 0.7], [0.33, 0.55], [0.47, 0.62]].forEach(([fx, sc]) => house(lg, hr, PW * fx, hz + 4, sc));
      [[0.66, 1.0], [0.8, 0.8], [0.9, 1.15]].forEach(([bx, sc]) => sail(lg, hr, PW * bx, hz + 40 * sc, sc)); }
    const glints = [];
    for (let i = 0; i < 130; i++) glints.push({ x: PW * r(), y: hz + 30 + (PH - hz - 50) * r(), l: 20 + r() * 40, w: 4 + r() * 4, c: r() < 0.5 ? '#F3EEDD' : '#CFE0EC', ph: r() * TAU, sp: 2 + r() * 5, hz: 1 });
    return { key: 'river', sky: S, land: L, hz, water: hz + 10, mode: 'dark', top: 150, glints, cloud: { y: 20, spd: 12, dy: 0 } };
  }
  // cloud bank, wider than the stage, repainted with broken strokes on a transparent ground
  function buildClouds(streak) {
    const CW = 3200, CH = 560, r = M.rng(streak ? 61 : 51);
    const src = mk(CW, CH, (g) => {
      if (!streak) for (let x = 480; x < CW - 480; x += 420 + r() * 260) cumulus(g, r, x, 160 + r() * 200, 240 + r() * 220, 80 + r() * 70);
      else for (let i = 0; i < 26; i++) {
        const x = 520 + r() * (CW - 1040), y = 120 + r() * (CH - 240), w = 200 + r() * 300, h = 20 + r() * 40;
        g.save(); g.translate(x, y); g.rotate(-0.42); const gr = g.createLinearGradient(0, -h, 0, h); gr.addColorStop(0, '#FCF8EE'); gr.addColorStop(1, '#B9C3D6');
        g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, TAU); g.fill(); g.restore();
      }
    });
    const soft = mk(CW, CH, (g) => { const sm = mk(CW / 5, CH / 5); const sg = sm.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(src, 0, 0, CW / 5, CH / 5); g.imageSmoothingQuality = 'high'; g.drawImage(sm, 0, 0, CW, CH); });
    const out = broken(soft, { cell: 9, passes: 2, len: streak ? 52 : 36, wid: 13, angle: (x, y) => (streak ? -0.45 : -0.15) + nz(x, y, 12) * 0.6, seed: streak ? 23 : 29, base: false, skip: 0.12, jit: 22, warm: [255, 232, 196], cool: [140, 140, 200], stoch: true, aj: 1.0 });
    return out;
  }

  // canvas weave seen through the thin paint
  const WEAVE = mk(PW, PH, (x) => { const r = M.rng(81); for (let y = 0; y < PH; y += 3) { x.fillStyle = `rgba(90,70,50,${0.05 + r() * 0.05})`; x.fillRect(0, y, PW, 1); } for (let X = 0; X < PW; X += 3) { x.fillStyle = `rgba(255,245,225,${0.05 + r() * 0.05})`; x.fillRect(X, 0, 1, PH); } });
  function bake(P) { for (const cvs of [P.sky, P.land]) { const g = cvs.getContext('2d'); g.globalCompositeOperation = cvs === P.land ? 'source-atop' : 'source-over'; g.globalAlpha = 0.55; g.drawImage(WEAVE, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } return P; }
  const PL = { dawn: bake(buildDawn()), poppy: bake(buildPoppy()), windy: bake(buildWindy()), river: bake(buildRiver()) };
  const CLOUD_A = buildClouds(false), CLOUD_B = buildClouds(true);

  // every glint is a hand-laid touch: its own length, thickness, tilt and bend, and a second tint dragged over it
  const TINT2 = { dawn: ['#7F9C98', '#E0C29A', '#B7A8B8'], poppy: ['#FFFFFF', '#E9D58A', '#CFE3F0'], windy: ['#FFFFFF', '#D9E88E', '#F6DE7A'], river: ['#FFFFFF', '#A9C8E2', '#E8D9B5'] };
  Object.keys(PL).forEach((k, pi) => {
    const r = M.rng(300 + pi * 17);
    PL[k].glints.forEach((q) => {
      q.l *= 0.55 + r() * 0.95; q.w *= 0.5 + r() * 0.9; q.da = (r() - 0.5) * (q.hz ? 0.28 : 0.5);
      q.b = (r() - 0.5) * q.l * 0.35; q.c2 = TINT2[k][(r() * 3) | 0]; q.o2 = (r() - 0.5) * q.l * 0.5; q.l2 = 0.3 + r() * 0.5;
      q.cap = r() < 0.55 ? 'round' : 'butt'; q.y += (r() - 0.5) * 14; q.k = 0.6 + r() * 0.4;
    });
  });
  // the sun's reflection: 22 broken touches, each with its own shape and two tints
  const REFL = (() => { const r = M.rng(611), a = []; for (let i = 0; i < 26; i++) a.push({ lf: 0.45 + r() * 0.9, wf: 0.5 + r() * 0.9, ang: (r() - 0.5) * 0.22, b: (r() - 0.5) * 10, dx: (r() - 0.5) * 26, dy: (r() - 0.5) * 8, c: ['#EE6428', '#F49048', '#D9481E', '#F7B060'][(r() * 4) | 0], c2: ['#F7B060', '#C93C1A', '#FFD08A'][(r() * 3) | 0], cap: r() < 0.5 ? 'round' : 'butt', o2: (r() - 0.5) * 0.6 }); return a; })();
  // the sun itself: overlapping orange and red dabs with a broken halo of strokes, two variants that breathe into each other
  function sunSprite(seed) {
    return mk(260, 260, (x) => {
      const r = M.rng(seed), cx = 130, cy = 130; x.lineCap = 'round';
      for (let i = 0; i < 34; i++) {          // halo: pale warm strokes around the disc
        const a = r() * TAU, d = 34 + r() * 50, l = 14 + r() * 26, ta = a + Math.PI / 2 + (r() - 0.5) * 0.9;
        x.globalAlpha = 0.12 + r() * 0.2; x.strokeStyle = ['#F2A06A', '#E87A48', '#F6C38E', '#D9A0A0'][(r() * 4) | 0]; x.lineWidth = 6 + r() * 9;
        const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
        x.beginPath(); x.moveTo(px - Math.cos(ta) * l / 2, py - Math.sin(ta) * l / 2); x.lineTo(px + Math.cos(ta) * l / 2, py + Math.sin(ta) * l / 2); x.stroke();
      }
      for (let i = 0; i < 11; i++) {          // the body: 11 thick dabs, never a closed disc
        const a = r() * TAU, d = r() * 13, l = 16 + r() * 22, ta = r() * Math.PI;
        x.globalAlpha = 0.65 + r() * 0.3; x.strokeStyle = ['#EE5A22', '#F06A2A', '#D8401A', '#F58A3A', '#E04A1E', '#F79A4A'][(r() * 6) | 0]; x.lineWidth = 13 + r() * 11;
        const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d, bx = (r() - 0.5) * 12;
        x.beginPath(); x.moveTo(px - Math.cos(ta) * l / 2, py - Math.sin(ta) * l / 2); x.quadraticCurveTo(px + bx, py - bx, px + Math.cos(ta) * l / 2, py + Math.sin(ta) * l / 2); x.stroke();
      }
      for (let i = 0; i < 5; i++) {           // a few hot flecks on top
        x.globalAlpha = 0.5 + r() * 0.3; x.strokeStyle = r() < 0.5 ? '#FFB060' : '#F9C27A'; x.lineWidth = 4 + r() * 4;
        const px = cx + (r() - 0.5) * 22, py = cy + (r() - 0.5) * 22, ta = r() * Math.PI, l = 8 + r() * 10;
        x.beginPath(); x.moveTo(px - Math.cos(ta) * l / 2, py - Math.sin(ta) * l / 2); x.lineTo(px + Math.cos(ta) * l / 2, py + Math.sin(ta) * l / 2); x.stroke();
      }
    });
  }
  const SUN = [sunSprite(701), sunSprite(709)];

  // dab texture used to fill the letters (paint, not vector ink)
  function dabTile(cols, seed) { return mk(220, 220, (x) => { const r = M.rng(seed); x.fillStyle = cols[0]; x.fillRect(0, 0, 220, 220); x.lineCap = 'round'; for (let i = 0; i < 520; i++) { x.strokeStyle = cols[(r() * cols.length) | 0]; x.lineWidth = 3 + r() * 5; const px = r() * 220, py = r() * 220, a = -0.3 + (r() - 0.5) * 0.6, l = 8 + r() * 14; for (const ox of [-220, 0, 220]) for (const oy of [-220, 0, 220]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l); x.stroke(); } } }); }
  const TILE = { dark: dabTile([C.ultra, C.ultra2, C.ultra3, '#24306A'], 3), light: dabTile([C.cream, C.cream2, C.cream3, '#F1E3C4'], 4), heroD: dabTile([C.verm, '#B23A1C', '#8F2814', '#A8361E'], 5), heroL: dabTile([C.vermL, '#F58A45', '#EE6A2E', '#F49A5A'], 6) };
  const PAT = {};
  const pat = (g, k) => PAT[k] || (PAT[k] = g.createPattern(TILE[k], 'repeat'));

  // veil: a scumbled haze patch behind text (light fog on bright skies, dark fog on the dawn plate)
  function veil(col, seed) {
    // no gradient: the haze is scumbled from pale dabs, dense in the core, thinning and breaking up at the edge
    const w = 1600, h = 640;
    return mk(w, h, (x) => {
      const r = M.rng(seed), rgb = hexRgb(col);
      const tints = [[0, 0, 0], [8, -2, -20], [6, -10, 0], [-10, -8, 10], [10, 2, -10], [-4, 0, 6]];   // warm cream, pale yellow, pink, lilac
      x.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i < (pass ? 9000 : 5200); i++) {
        const px = r() * w, py = r() * h, dx = (px - w / 2) / (w * 0.4), dy = (py - h / 2) / (h * 0.38), th = Math.atan2(dy, dx), rm = 1 + 0.1 * Math.sin(3 * th + seed) + 0.07 * Math.sin(7 * th + 2 * seed) + 0.05 * Math.sin(11 * th), dd = (dx * dx + dy * dy) / (rm * rm * 0.9);
        const q = r(), tn = tints[(r() * tints.length) | 0], k = (r() - 0.5) * 14, lw = (pass ? 6 : 11) + r() * (pass ? 8 : 12), l = (pass ? 22 : 36) + r() * (pass ? 36 : 56), a = -0.12 + (r() - 0.5) * 0.7;
        if (dd > 1 || q > Math.min(1, (1 - dd) * 2.6)) continue;
        x.globalAlpha = dd < 0.5 ? 0.9 : 0.9 * (1 - dd) / 0.5;
        x.strokeStyle = `rgb(${clamp(rgb[0] + tn[0] + k, 0, 255) | 0},${clamp(rgb[1] + tn[1] + k, 0, 255) | 0},${clamp(rgb[2] + tn[2] + k * 0.8, 0, 255) | 0})`;
        x.lineWidth = lw;
        x.beginPath(); x.moveTo(px - Math.cos(a) * l / 2, py - Math.sin(a) * l / 2); x.quadraticCurveTo(px, py + (r() - 0.5) * 8, px + Math.cos(a) * l / 2, py + Math.sin(a) * l / 2); x.stroke();
      }
    });
  }
  const VEILC = {}, VEIL = { get dark() { return VEILC.d || (VEILC.d = veil(C.veilL, 71)); }, get light() { return VEILC.l || (VEILC.l = veil(C.veilD, 73)); } };

  // full-frame haze of primer strokes used between views (dense enough at its peak to hide the plate swap)
  const HAZE = (() => { const w = W + 200, h = H + 80; return mk(w, h, (x) => {
    const r = M.rng(97), base = hexRgb(C.primer); x.lineCap = 'round';
    for (let i = 0; i < 8000; i++) {
      const px = r() * w, py = r() * h, k = (r() - 0.5) * 22, tn = [[0, 0, 0], [6, -4, -16], [-8, -6, 8], [6, -8, 0]][(r() * 4) | 0], lw = 14 + r() * 22, l = 50 + r() * 90, a = -0.15 + (r() - 0.5) * 0.6;
      x.globalAlpha = 0.85; x.strokeStyle = `rgb(${clamp(base[0] + tn[0] + k, 0, 255) | 0},${clamp(base[1] + tn[1] + k, 0, 255) | 0},${clamp(base[2] + tn[2] + k * 0.8, 0, 255) | 0})`; x.lineWidth = lw;
      x.beginPath(); x.moveTo(px - Math.cos(a) * l / 2, py - Math.sin(a) * l / 2); x.quadraticCurveTo(px, py + (r() - 0.5) * 10, px + Math.cos(a) * l / 2, py + Math.sin(a) * l / 2); x.stroke();
    } }); })();

  // ---------- shot schedule (one painted view per cue / lyric line) ----------
  const PLAN = { verse: ['poppy', 'river'], pre: ['river', 'windy'], chorus: ['windy', 'poppy'], call: ['dawn'], bridge: ['dawn', 'river'], outro: ['poppy', 'windy'] };
  const SHOTS = [], SHOTLINE = new Set();
  MAIN.forEach((cue, ci) => {
    const push = (t0, plate, extra = {}) => SHOTS.push({ t0: Math.max(0, t0), plate, ...extra });
    if (cue.type === 'lyric') {
      const plan = PLAN[cue.section] || PLAN.verse;
      // a new view for each line, laid in before the line lands; lines that follow too closely keep the view
      cue.lines.forEach((l, k) => { const gap = k ? l.t0 - cue.lines[k - 1].t0 : 9; if (gap < 1.7) return; SHOTLINE.add(l); push(k === 0 ? Math.min(cue.t0 - 0.05, l.t0 - 0.5) : l.t0 - 0.5, plan[(k + ci) % plan.length], { sec: cue.section, chorus: !!cue.hero, side: k % 2, tint: cue.section === 'outro' ? 'gold' : cue.section === 'bridge' ? 'dusk' : null }); });
    } else if (cue.type === 'title') push(cue.t0, ci === 0 ? 'dawn' : 'poppy', { side: 0 });
    else if (cue.type === 'fact') push(cue.t0, ['river', 'dawn', 'poppy', 'windy'][ci % 4], { side: ci % 2, tint: cue.t0 > TL.duration * 0.85 ? 'gold' : null });
    else if (cue.type === 'facts') push(cue.t0, 'windy', { side: 0 });
    else if (cue.type === 'cta') push(cue.t0, 'dawn', { side: 0, cta: true });
  });
  SHOTS.sort((a, b) => a.t0 - b.t0);
  SHOTS.forEach((s, i) => {
    const r = M.rng(500 + i * 13), next = SHOTS[i + 1];
    s.t1 = next ? next.t0 : TL.duration;
    s.ox0 = 30 + r() * 130; s.ox1 = clamp(s.ox0 + (r() < 0.5 ? -1 : 1) * (30 + r() * 25), 24, 168);
    s.oy0 = 30 + r() * 50; s.oy1 = clamp(s.oy0 + (r() - 0.5) * 30, 10, 100);
    if (s.cta) { s.ox0 = 120; s.ox1 = 160; s.oy0 = 70; s.oy1 = 40; }
  });
  const shotIdx = (t) => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (SHOTS[i].t0 <= t) k = i; return k; };
  const cam = (s, t) => { const u = M.ease.inOutSine(clamp((t - s.t0) / Math.max(0.1, s.t1 - s.t0))); return [lerp(s.ox0, s.ox1, u), lerp(s.oy0, s.oy1, u)]; };
  const downCount = (t) => { const i = M.lastOf(M.A.downbeats, t); if (i < 0) return 0; return i + M.ease.outExpo(clamp((t - M.A.downbeats[i]) / 0.7)); };

  function renderShot(g, s, t, c) {
    const P = PL[s.plate], [ox, oy] = cam(s, t);
    const down = c.down, beat = c.beat;
    g.save();
    if (s.chorus) { const z = 1 + 0.014 * down; g.translate(W / 2, H * 0.6); g.scale(z, z); g.translate(-W / 2, -H * 0.6); }
    g.drawImage(P.sky, -ox * 0.6, -oy * 0.7);
    if (P.cloud) {                      // clouds drift; each downbeat adds a gust (continuous, pure function of t)
      const CL = P.cloud.streak ? CLOUD_B : CLOUD_A, CW = CL.width;
      const dx = (t * P.cloud.spd + downCount(t) * (s.chorus ? 40 : 14)) % CW;
      const x = -ox * 0.75 - dx, y = P.cloud.y - oy * 0.75;
      g.globalAlpha = 0.86; g.drawImage(CL, x, y); if (x + CW < W) g.drawImage(CL, x + CW, y); g.globalAlpha = 1;
    }
    if (P.sun) {                        // the orange sun: small, saturated, the only hot colour in a grey world
      const rise = s.cta ? -60 * M.ease.outQuint(clamp((t - s.t0) / 8)) : 0;
      const sx = P.sun[0] - ox, sy = P.sun[1] - oy + rise;
      const br = 0.5 + 0.5 * Math.sin(t * 1.3), z = 1.35 * (1 + 0.03 * Math.sin(t * 0.9) + 0.04 * beat);
      g.save(); g.translate(sx, sy); g.scale(z, z);
      g.globalAlpha = 1; g.drawImage(SUN[0], -130, -130);
      g.globalAlpha = br * 0.85; g.drawImage(SUN[1], -130, -130);
      g.restore(); g.globalAlpha = 1;
    }
    g.drawImage(P.land, -ox, -oy);
    if (P.water) {                      // water rows slide against each other: reflections break, more on downbeats
      const top = P.water, step = 8, kick = 1 + 1.4 * down;
      for (let y = top; y < PH; y += step) {
        const dep = (y - top) / (PH - top), sy = y - oy; if (sy > H || sy + step < 0) continue;
        const dx = (Math.sin(y * 0.09 + t * 1.7) * 0.6 + Math.sin(y * 0.031 - t * 0.8) * 0.4) * (2 + 11 * dep) * kick;
        const sx0 = clamp(ox - dx - 2, 0, PW - W - 4); g.drawImage(P.land, sx0, y, W + 4, step, sx0 - ox + dx, sy, W + 4, step);
      }
    }
    if (P.sun) {                        // the sun's reflection: a column of short horizontal orange dabs that never holds still
      const rise = s.cta ? -60 * M.ease.outQuint(clamp((t - s.t0) / 8)) : 0;
      const sx = P.sun[0] - ox, top = P.hz - oy + 18;
      for (let i = 0; i < REFL.length; i++) {
        const q = REFL[i], k = i / REFL.length, y = top + k * 330 * (1 - rise / 400) + q.dy, wob = Math.sin(t * 1.9 + i * 1.7) * (5 + 14 * k) * (1 + down) + q.dx * (0.4 + k);
        const l = (78 - 40 * k) * q.lf * (0.7 + 0.3 * Math.sin(t * 2.3 + i)), a = 0.5 + 0.45 * Math.sin(t * 2.9 + i * 2.1);
        const cx = sx + wob, ca = Math.cos(q.ang), sa = Math.sin(q.ang);
        g.lineCap = q.cap; g.globalAlpha = clamp(a); g.strokeStyle = q.c; g.lineWidth = (14 - 6 * k) * q.wf;
        g.beginPath(); g.moveTo(cx - ca * l / 2, y - sa * l / 2); g.quadraticCurveTo(cx, y + q.b * 0.4, cx + ca * l / 2, y + sa * l / 2); g.stroke();
        g.globalAlpha = clamp(a) * 0.45; g.strokeStyle = q.c2; g.lineWidth = (14 - 6 * k) * q.wf * 0.35;
        const c2 = cx + q.o2 * l; g.beginPath(); g.moveTo(c2 - ca * l * 0.22, y - 2 - sa * l * 0.22); g.lineTo(c2 + ca * l * 0.22, y - 1 + sa * l * 0.22); g.stroke();
      }
      g.globalAlpha = 1;
    }
    // sunlight glints: irregular flicker (product of two sines), a subset flares on each beat
    g.lineCap = 'round';
    for (let i = 0; i < P.glints.length; i++) {
      const q = P.glints[i];
      let a = 0.5 + 0.5 * Math.sin(t * q.sp + q.ph) * Math.sin(t * q.sp * 0.53 + 2 * q.ph);
      a = clamp((a - 0.45) * 2.2) + (i % 5 === 0 ? beat * 0.6 : 0);
      if (a < 0.04) continue;
      const x = q.x - ox + (q.hz ? Math.sin(t * 0.7 + q.ph) * 10 : 0), y = q.y - oy; if (x < -60 || x > W + 60 || y < -20 || y > H + 20) continue;
      const ang = (q.a ?? (q.hz ? 0 : -0.3)) + q.da, ca = Math.cos(ang), sa = Math.sin(ang), hl = q.l / 2;
      const A = clamp(a) * (q.hz ? 0.55 : 0.85) * q.k;
      g.lineCap = q.cap; g.globalAlpha = A; g.strokeStyle = q.c; g.lineWidth = q.w * (q.hz ? 1.6 : 1);
      g.beginPath(); g.moveTo(x - ca * hl, y - sa * hl); g.quadraticCurveTo(x - sa * q.b, y + ca * q.b, x + ca * hl, y + sa * hl); g.stroke();
      const x2 = x + ca * q.o2, y2 = y + sa * q.o2 - 1.5, h2 = hl * q.l2;
      g.globalAlpha = A * 0.8; g.strokeStyle = q.c2; g.lineWidth = q.w * (q.hz ? 0.8 : 0.55);
      g.beginPath(); g.moveTo(x2 - ca * h2, y2 - sa * h2); g.lineTo(x2 + ca * h2, y2 + sa * h2); g.stroke();
    }
    g.globalAlpha = 1; g.lineCap = 'round';
    if (s.tint === 'gold') { g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,190,90,0.55)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    if (s.tint === 'dusk') { g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(190,120,200,0.5)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    g.restore();
  }
  const TR = 0.26;
  const nextShotAfter = (t) => { for (const sh of SHOTS) if (sh.t0 > t + 0.02) return sh.t0; return 1e9; };
  const durFor = (cue, dur) => Math.min(dur, nextShotAfter(cue.t0) - cue.t0);
  const sceneMode = (t) => PL[SHOTS[shotIdx(t)].plate].mode;
  const sceneShot = (t) => SHOTS[shotIdx(t)];

  // ---------- type ----------
  const LAYC = {};
  function lay(g, key, words, maxW, maxH, sizes, align) {
    if (LAYC[key]) return LAYC[key];
    let best;
    for (const s of sizes) {
      const L = M.layoutWords(g, words, { size: s, family: F, weight: 700, maxW, lineH: 1.02, align });
      const xs = L.map((w) => w.x), xe = L.map((w) => w.x + w.width);
      best = { L, s, x0: Math.min(...xs), x1: Math.max(...xe), h: (L.rows - 1) * s * 1.02 + s * 0.78 };
      if (best.h <= maxH && L.rows <= 3) break;
    }
    return (LAYC[key] = best);
  }
  function drawVeil(g, mode, x, y, w, h, p = 1, a = 1) {
    if (p <= 0) return;
    g.save(); g.globalAlpha = clamp(a * p * 0.93);
    const px = w * 0.34 + 110, py = h * 0.4 + 85, vw = (w + px * 2) * (0.85 + 0.15 * p), vx = x + w / 2 - vw / 2;
    g.drawImage(VEIL[mode], vx, y - py, vw, h + py * 2);
    g.restore();
  }
  // a word laid in with the brush: the paint drags left to right in 0.16 s, it settles at once
  function paintWord(g, w, x, y, size, t, mode, o = {}) {
    const hero = o.hero || (!o.plain && M.key(w.w));
    const fill = pat(g, mode === 'light' ? (hero ? 'heroL' : 'light') : (hero ? 'heroD' : 'dark'));
    const lt = t - (w.s ?? -9) + 0.06;
    const st = { size, family: F, weight: 700, tracking: o.tracking || 0, style: o.style || 'normal' };
    if (lt < 0) { g.save(); g.globalAlpha = o.a ?? 1; M.text(g, w.w, x, y, { ...st, color: mode === 'light' ? '#D8CFC0' : UNSUNG }); g.restore(); return; }
    const e = M.ease.outQuint(clamp(lt / 0.16));
    g.save(); g.globalAlpha = o.a ?? 1;
    g.beginPath(); g.rect(x - size * 0.2, y - size * 1.1, (w.width + size * 0.4) * e, size * 1.5); g.clip();
    M.text(g, w.w, x, y + (1 - e) * 6, { ...st, color: fill });
    g.restore();
    if (e < 1) {                     // the loaded brush tip at the leading edge
      g.save(); g.globalAlpha = (1 - e) * 0.7 * (o.a ?? 1); g.fillStyle = mode === 'light' ? C.cream : C.ultra2;
      g.beginPath(); g.ellipse(x + w.width * e, y - size * 0.32, size * 0.06, size * 0.4, 0.1, 0, TAU); g.fill(); g.restore();
    }
  }
  function small(g, str, x, y, size, mode, o = {}) {
    M.text(g, str, x, y, { size, family: F, weight: o.weight || 600, style: o.style || 'italic', tracking: o.tracking || 0, align: o.align, color: o.color || (mode === 'light' ? C.cream : C.ultra) });
  }
  const wipe = (lt, d = 0.3) => M.ease.outQuint(clamp(lt / d));
  const exitA = (lt, dur, d = 0.2) => 1 - inQuad(clamp((lt - (dur - d)) / d));
  const inQuad = (u) => u * u, outQuad = (u) => 1 - (1 - u) * (1 - u);
  const skyBottom = (t) => { const s = sceneShot(t), P = PL[s.plate]; const [, oy] = cam(s, s.t0); return P.hz - oy - P.top; };

  window.STYLE = {
    name: 'eraimpressionism',
    fonts: [`700 120px "${F}"`, `600 40px "${F}"`, `italic 600 40px "${F}"`, `italic 700 40px "${F}"`, `500 40px "${F}"`],
    bg(g, c) {
      const t = c.t, k = shotIdx(t), s = SHOTS[k];
      g.fillStyle = C.primer; g.fillRect(0, 0, W, H);
      const p = k > 0 ? clamp((t - s.t0) / TR) : 1;
      if (p >= 1) { renderShot(g, s, t, c); return; }
      // a new view never shares a frame with the old one: the old view is scumbled over with primer-cream
      // strokes, the plate is swapped under the densest haze, and the new view is uncovered as the strokes thin
      renderShot(g, p < 0.5 ? SHOTS[k - 1] : s, t, c);
      const hz = Math.pow(Math.sin(Math.PI * p), 1.6);
      g.save(); g.globalAlpha = 0.72 * hz; g.drawImage(HAZE, -140 + 120 * p, -40, W + 200, H + 80); g.restore();
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c, first = cue.t0 < 0.05, LT = first ? lt + 1.5 : lt;
        const mode = sceneMode(t), out = exitA(lt, durFor(cue, dur), 0.22);
        if (!String(cue.text || '').trim()) return;
        const words = String(cue.text || '').trim().split(/\s+/);
        let rows = words.length <= 2 ? [words.join(' ')] : [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')];
        const maxW = W - 2 * MG - 140;
        let size = Math.min(first ? 210 : 170, ...rows.map((r) => M.fit(g, r, maxW, { family: F, weight: 700 }, 64, 220)));
        const x = MG + 60, bottom = Math.min(skyBottom(cue.t0 + 0.01), H - 300);
        if (size < 110 && words.length > 2) {          // a long title wraps to more rows instead of shrinking
          const room = H - MG - 120 - 140 - (cue.sub ? 60 : 0);
          for (const s of [150, 136, 124, 112, 104, 96, 88, 80]) {
            const rr = M.wrap(g, words.join(' '), maxW, { size: s, family: F, weight: 700 });
            if (rr.length <= 4 && rr.length * s * 0.98 <= room && rr.every((r) => M.measure(g, r, { size: s, family: F, weight: 700 }) <= maxW)) { rows = rr; size = s; break; }
          }
        }
        const blockH = rows.length * size * 0.98 + 140, top = Math.max(MG + 70, (MG + bottom) / 2 - blockH / 2);
        const bw = Math.max(...rows.map((r) => M.measure(g, r, { size, family: F, weight: 700 })));
        drawVeil(g, mode, x, top, bw, blockH, wipe(LT, 0.35), out);
        if (cue.kicker) { g.save(); g.globalAlpha = clamp((LT - 0.1) / 0.2) * out; small(g, cue.kicker, x, top + 34, 40, mode); g.restore(); }
        let y = top + 60 + size * 0.8, wi = 0, at = cue.t0 + (first ? -1.5 : 0) + 0.2;
        rows.forEach((r) => {
          const toks = r.split(' ').map((w) => ({ w, s: at + 0.18 * (wi++) }));
          const L = M.layoutWords(g, toks, { size, family: F, weight: 700, maxW: 4000 });
          L.forEach((w) => paintWord(g, w, x + w.x, y, size, t, mode, { a: out }));
          y += size * 0.98;
        });
        if (cue.sub) { g.save(); g.globalAlpha = clamp((LT - 0.9) / 0.25) * out; small(g, cue.sub, x, y - size * 0.98 + 66, Math.min(44, M.fit(g, cue.sub, maxW, { family: F, weight: 600, style: 'italic' }, 32, 44)), mode); g.restore(); }
      },

      lyric(g, cue, c) {
        const { t } = c, s = sceneShot(t), mode = PL[s.plate].mode;
        const chorus = !!cue.hero;
        let li = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.2 <= t) li = i; });
        const drawLine = (k, a) => {
          const line = cue.lines[k]; if (!line || a <= 0.001) return;
          const side = k % 2, bottom = skyBottom(line.t0);
          const maxW = chorus ? 1520 : 1240, size0 = chorus ? [168, 150, 136, 124, 116, 110] : [136, 126, 118, 112, 110];
          const T = lay(g, cue.t0 + '_' + k + '_' + Math.round(bottom), line.words, maxW, bottom - MG - 70, size0, side && !chorus ? 'right' : 'left');
          const ax = side && !chorus ? W - MG - 60 : MG + 60;
          const top = Math.max(MG + 40, MG + 20 + (bottom - MG - T.h) * 0.42);
          const bx = ax + T.x0;
          drawVeil(g, mode, bx, top, T.x1 - T.x0, T.h, wipe(t - line.t0 + 0.2, 0.16), a);
          for (const w of T.L) paintWord(g, w, ax + w.x, top + T.s * 0.78 + w.y, T.s, t, mode, { a });
        };
        // the outgoing line dissolves into haze before the new view is painted and the new line lands
        const prev = li - 1;
        const lead = (l) => (l && SHOTLINE.has(l) ? 0.58 : 0.36);   // clear the text before a new view is painted
        if (prev >= 0) { const nl = cue.lines[li], nt = nl.t0; const a = 1 - clamp((t - (nt - lead(nl))) / 0.12); drawLine(prev, a); }
        const cur = cue.lines[li], next = cue.lines[li + 1];
        const endT = next ? next.t0 - lead(next) : Math.min(cue.t1, nextShotAfter(cur.t0)) - 0.2;
        const aIn = clamp((t - (cur.t0 - (SHOTLINE.has(cur) ? 0.16 : 0.22))) / 0.08), aOut = 1 - clamp((t - endT) / 0.12);
        drawLine(li, Math.min(aIn, aOut));
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c, mode = sceneMode(cue.t0 + 0.01), out = exitA(lt, durFor(cue, dur), 0.22);
        const side = sceneShot(t).side, bottom = Math.min(skyBottom(cue.t0 + 0.01) - 50, H - 260);
        let bigS = Math.min(220, M.fit(g, cue.big, 1150, { family: F, weight: 700 }, 120, 260));
        const labelL0 = !cue.label ? [] : M.wrap(g, cue.label, 1100, { size: 52, family: F, weight: 600, style: 'italic' });
        bigS = Math.max(120, Math.min(bigS, (bottom - MG - 20 - (148 + labelL0.length * 60 + (cue.note ? 62 : 0))) / 0.82));
        const bw = M.measure(g, cue.big, { size: bigS, family: F, weight: 700 });
        const labelL = !cue.label ? [] : M.wrap(g, cue.label, 1100, { size: 52, family: F, weight: 600, style: 'italic' });
        const blockH = 56 + bigS * 0.82 + 30 + labelL.length * 60 + (cue.note ? 62 : 0);
        const lw = Math.max(bw, ...labelL.map((l) => M.measure(g, l, { size: 52, family: F, weight: 600, style: 'italic' })));
        const x = side ? W - MG - 60 - lw : MG + 60, top = Math.max(MG + 20, Math.min((MG + bottom) / 2 - blockH / 2 - 20, bottom - blockH));
        drawVeil(g, mode, x, top, lw, blockH, wipe(lt, 0.35), out * 1.3);
        if (cue.kicker) { g.save(); g.globalAlpha = clamp((lt - 0.15) / 0.2) * out; small(g, cue.kicker, x, top + 30, 42, mode); g.restore(); }
        const hero = String(cue.big || '').split(' ').some((w) => M.key(w));
        const toks = cue.big.split(' ').map((w, i) => ({ w, s: cue.t0 + 0.25 + i * 0.2 }));
        const L = M.layoutWords(g, toks, { size: bigS, family: F, weight: 700, maxW: 4000 });
        const by = top + 56 + bigS * 0.78;
        L.forEach((w) => paintWord(g, hero ? { ...w, w: w.w, hero: 1 } : w, x + w.x, by, bigS, t, mode, { a: out, plain: !hero, hero }));
                labelL.forEach((l, i) => { g.save(); g.globalAlpha = clamp((lt - 0.6 - i * 0.12) / 0.25) * out; small(g, l, x, by + 40 + 50 + i * 60, 52, mode); g.restore(); });
        if (cue.note) { g.save(); g.globalAlpha = clamp((lt - 0.95) / 0.25) * out; small(g, cue.note, x, by + 92 + labelL.length * 60, 44, mode, { style: 'normal', weight: 700 }); g.restore(); }
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c, mode = sceneMode(t), out = exitA(lt, durFor(cue, dur), 0.2);
        const n = cue.items.length, x = MG + 60, top = MG + 20, rowH = Math.min(132, (H - MG - 230 - top - 70) / Math.max(1, n) + 22);
        const fw = Math.max(400, ...cue.items.map((it) => { const z = Math.min(112, rowH * 0.85, M.fit(g, it.big, 640, { family: F, weight: 700 }, 80, 112)); return M.measure(g, it.big, { size: z, family: F, weight: 700 }) + 36 + (it.label ? Math.min(W - MG * 2 - 100, M.measure(g, it.label, { size: 48, family: F, weight: 600, style: 'italic' })) : 0); }));
        drawVeil(g, mode, x, top, Math.min(W - MG * 2 - 60, Math.max(fw, 900)), 70 + n * rowH, wipe(lt, 0.3), out);
        if (cue.kicker) { g.save(); g.globalAlpha = clamp(lt / 0.15) * out; small(g, cue.kicker, x, top + 30, 42, mode); g.restore(); }
        const avail = durFor(cue, dur);
        cue.items.forEach((it0, k) => {
          // rapid facts that would land in the exit are pulled earlier so every row is read before the view changes
          const late = cue.items[n - 1].t > cue.t0 + avail - 0.9;
          const it = late ? { ...it0, t: Math.min(it0.t, cue.t0 + (n > 1 ? k * Math.max(0, avail - 0.9) / (n - 1) : 0)) } : it0;
          if (t < it.t - 0.1) return;
          const y = top + 70 + k * rowH + 100;
          const sz = Math.min(112, rowH * 0.85, M.fit(g, it.big, 640, { family: F, weight: 700 }, 80, 112));
          const L = M.layoutWords(g, it.big.split(' ').map((w, i) => ({ w, s: it.t + i * 0.08 })), { size: sz, family: F, weight: 700, maxW: 4000 });
          L.forEach((w) => paintWord(g, w, x + w.x, y, sz, t, mode, { a: out, plain: true }));
          if (it.label) { const lx = x + M.measure(g, it.big, { size: sz, family: F, weight: 700 }) + 36, ls = Math.min(48, M.fit(g, it.label, W - MG - 40 - lx, { family: F, weight: 600, style: 'italic' }, 24, 48)); g.save(); g.globalAlpha = clamp((t - it.t - 0.12) / 0.15) * out; small(g, it.label, lx, y - 8, ls, mode); g.restore(); }
        });
      },

      caption(g, cue, c) {
        const { t, lt, dur } = c, mode = sceneMode(t), out = exitA(lt, dur, 0.2);
        const size = 40, tw = M.measure(g, cue.text, { size, family: F, weight: 600, style: 'italic' });
        const y = H - MG - 12, x = MG + 40;
        drawVeil(g, mode, x, y - size - 4, tw, size + 16, wipe(lt, 0.3), out * 1.15);
        g.save(); g.globalAlpha = clamp((lt - 0.12) / 0.2) * out; small(g, cue.text, x, y, size, mode); g.restore();
      },

      cta(g, cue, c) {
        const { t, lt } = c, mode = sceneMode(t);
        const lines = String(cue.text || '').split('|').map((s) => s.trim()).filter(Boolean);
        if (!lines.length && !cue.date && !cue.sub && !cue.kicker) return;   // an empty end card leaves the painted view alone, no bare haze
        const size = Math.min(170, ...lines.map((l) => M.fit(g, l, 1200, { family: F, weight: 700 }, 110, 180)));
        const x = MG + 60, top = MG + 40;
        const bw = Math.max(...lines.map((l) => M.measure(g, l, { size, family: F, weight: 700 })));
        const subL = cue.sub ? M.wrap(g, cue.sub, 1150, { size: 38, family: F, weight: 600, style: 'italic' }) : [];
        const blockH = 60 + lines.length * size * 0.98 + 90 + subL.length * 48;
        drawVeil(g, mode, x, top, Math.max(bw, 1150), blockH, wipe(lt, 0.4));
        if (cue.kicker) { g.save(); g.globalAlpha = clamp((lt - 0.2) / 0.3); small(g, cue.kicker, x, top + 34, 40, mode); g.restore(); }
        let y = top + 60 + size * 0.8, wi = 0;
        lines.forEach((l) => {
          const L = M.layoutWords(g, l.split(' ').map((w) => ({ w, s: cue.t0 + 0.35 + 0.22 * (wi++) })), { size, family: F, weight: 700, maxW: 4000 });
          L.forEach((w) => paintWord(g, w, x + w.x, y, size, t, mode));
          y += size * 0.98;
        });
        if (cue.date) {
          g.save(); g.globalAlpha = clamp((lt - 1.4) / 0.3);
          M.text(g, cue.date, x, y - size * 0.98 + 92, { size: 64, family: F, weight: 700, color: pat(g, mode === 'light' ? 'heroL' : 'heroD'), tracking: 0.02 });
          g.restore();
        }
        subL.forEach((l, i) => { g.save(); g.globalAlpha = clamp((lt - 1.9 - i * 0.15) / 0.3); small(g, l, x, y - size * 0.98 + 160 + i * 48, 38, mode); g.restore(); });
      },
    },
    post(g, c) {
      // the canvas weave is baked into the plates at load (no full-screen composite per frame)
    },
  };
})();
