/* STYLE: eramonet — "The Pond Without a Horizon" (late Monet, Giverny water-lily series, 1899-1926).
 * Ported from the huashu-art-motion recipe 28_monet and its lib/medium.js + lib/paint.js stroke passes
 * (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf). Re-implemented inside this IIFE;
 * the recipe's girl, cat, room, window and props are NOT ported. What is kept: the water plate (light
 * top-to-deep gradient, pale sky reflections, vertical willow reflections), notched lily pads with pink /
 * white flowers, the stroke passes per region (long horizontal strokes on water, vertical strokes in
 * reflections and reeds, no outlines anywhere), the bridge as its own layer on a dark foliage pad so it is
 * not swallowed, the region palettes, and the recipe's motion motifs: flickering horizontal light flecks,
 * drifting pads, reflections that wobble sideways, ripples (ry = 0.22 rx) painted as broken horizontal dabs.
 * Anchors (public domain, out/refs/eramonet): Water Lilies (1906, Art Institute of Chicago), Bridge over
 * a Pond of Water Lilies (1899, Met), Water Lilies (Agapanthus) (1915-26, Cleveland).
 * Composition rule: a plunging view onto the water; no horizon and no sky, the surface runs edge to edge;
 * lily rafts drift in bands along the top and bottom and the words float in an open clearing of reflected
 * cloud light between them. Variety comes the way Monet made it: the same pond at different hours.
 * Neighbour split: eraimpressionism (1874 plein-air) keeps a low horizon, a real sky and a vermilion sun;
 * this style never shows a horizon, carries its light only as reflection, and its accent is lily rose.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const PW = 2112, PH = 1188;                     // plates are 1.1x the stage so the view can drift
  const F = 'Fraunces', FK = 'Instrument Serif';
  const INK = '#2A2858', ROSE = '#B02A55';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const HERO = M.keyTest;                        // accent = the video's own key terms (from the content, never a word list)
  const bare = (w) => String(w || '');
  const UNSUNG = '#4A4880';                       // waiting words: flat violet-blue, >= 4.9:1 on every clearing
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  function mk(w, h, fn, read = false) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', read ? { willReadFrequently: true } : undefined); if (fn) fn(x, w, h); return cv; }
  const nz = (x, y, s) => M.noise2(x * 0.004, y * 0.004, s);

  // ---------- broken-stroke repaint (after huashu MEDIUM.broken / PAINT.strokes, MIT) ----------
  // Every sample becomes one tapered, slightly bent stroke along angle(x,y). Lights lean to cream/rose,
  // darks lean to violet-blue (the late-Monet relation), plus a palette hook per region. Done once at load.
  function broken(src, o) {
    const { cell = 9, len = 30, wid = 7, passes = 1, angle = () => 0, seed = 1, warm = [250, 232, 214], cool = [92, 84, 170], jit = 18, skip = 0.06, sat = 1.06, base = true, pal = null, aMul = 0.9, under = true } = o;
    const w = src.width, h = src.height, out = mk(w, h, null, !!o.read), g = out.getContext('2d');
    const d = src.getContext('2d').getImageData(0, 0, w, h).data, r = M.rng(seed * 977);
    if (base) { const sm = mk(Math.ceil(w / 8), Math.ceil(h / 8)); const sg = sm.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(src, -2, -2, sm.width + 4, sm.height + 4); g.imageSmoothingQuality = 'high'; g.drawImage(sm, -14, -14, w + 28, h + 28); }
    else if (under) g.drawImage(src, 0, 0);
    g.lineCap = 'round';
    for (let pass = 0; pass < passes; pass++) {
      const cs = cell * (pass ? 0.65 : 1), L = len * (pass ? 0.6 : 1), Wd = wid * (pass ? 0.65 : 1), pts = [];
      for (let y = 0; y < h + cs; y += cs) for (let x = 0; x < w + cs; x += cs) pts.push([x + (r() - 0.5) * cs, y + (r() - 0.5) * cs]);
      for (let i = pts.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const tmp = pts[i]; pts[i] = pts[j]; pts[j] = tmp; }
      for (const [x, y] of pts) {
        const q1 = r(), q2 = r(), q3 = r(), q4 = r(), q5 = r(), q6 = r(), q7 = r();
        if (q1 < skip) continue;
        const xi = clamp(x | 0, 0, w - 1), yi = clamp(y | 0, 0, h - 1), k = (yi * w + xi) * 4;
        if (d[k + 3] < 10) continue;
        let R = d[k], G = d[k + 1], B = d[k + 2];
        if (pal) { const p = pal(x, y, R, G, B, q7); if (p) { R = lerp(R, p[0], 0.5); G = lerp(G, p[1], 0.5); B = lerp(B, p[2], 0.5); } }
        const lum = (R * 0.3 + G * 0.59 + B * 0.11) / 255, t2 = (q2 - 0.5) * 2;
        const tint = lum > 0.55 ? warm : cool, tm = Math.abs(t2) * 0.26 * (lum > 0.55 ? lum : 1 - lum);
        R = lerp(R, tint[0], tm) + t2 * jit * 0.5; G = lerp(G, tint[1], tm) + t2 * jit * 0.45; B = lerp(B, tint[2], tm) + t2 * jit * 0.5;
        const mx = (R + G + B) / 3; R = mx + (R - mx) * sat; G = mx + (G - mx) * sat; B = mx + (B - mx) * sat;
        const a = angle(x, y) + (q3 - 0.5) * 0.22, l = L * (0.55 + q4 * 0.9), wd = Wd * (0.6 + q5 * 0.7), bend = (q6 - 0.5) * 0.35 * l;
        const cx = Math.cos(a), sx = Math.sin(a);
        g.strokeStyle = `rgb(${clamp(R, 0, 255) | 0},${clamp(G, 0, 255) | 0},${clamp(B, 0, 255) | 0})`;
        g.globalAlpha = d[k + 3] < 250 ? aMul * d[k + 3] / 255 : aMul; g.lineWidth = wd;
        g.beginPath(); g.moveTo(x - cx * l / 2, y - sx * l / 2); g.quadraticCurveTo(x - sx * bend, y + cx * bend, x + cx * l / 2, y + sx * l / 2); g.stroke();
      }
    }
    g.globalAlpha = 1; return out;
  }
  function vgrad(g, y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s)); return gr; }

  // ---------- the six hours of the pond (clean forms, then the medium) ----------
  // cfg: water gradient, cloud reflections, vertical reflections, pad colours, flecks, veil tints
  const HOURS = {
    morning: { water: ['#7E9CC4', '#93AFD6', '#7FA0CC', '#5D7FB4', '#4E6CA2'], clouds: ['#EEE6D6', '#D8D0E8', '#F2E2C8', '#C9D6EC'], nCloud: 9,
      refl: ['#3F6A58', '#4F5F8F', '#557A4A'], nRefl: 6, reflLen: [0.25, 0.55], top: '#4C6A5E', topH: 0.16,
      pad: ['#6F9A86', '#5A8A82', '#4A7278', '#5E5C9E'], lit: '#B4C890', flower: ['#F2A6BF', '#FBF4F0', '#E88AA0', '#F6D0DC'], fleck: ['#FFFBE8', '#F8E0EC', '#E8F4FF'],
      veil: ['#F1ECE0', '#EDE6EE', '#F4EAD8', '#E8ECF2'], vk: 'bands', padRows: 'bands' },
    green: { water: ['#3C5E58', '#4C7268', '#3F6A62', '#2F5452', '#28474C'], clouds: ['#CFE0C8', '#B9CFC0', '#DCE4C4'], nCloud: 5,
      refl: ['#1F3E36', '#2E5A3C', '#4A5A78', '#24463E'], nRefl: 12, reflLen: [0.6, 1.0], top: '#26443A', topH: 0.0,
      pad: ['#6A9478', '#4E7E70', '#3E6466', '#4A4A86'], lit: '#A8BE84', flower: ['#F7D0DC', '#FFF2F4', '#F0A0B8'], fleck: ['#E8F2D8', '#D8ECE0', '#F6F2D8'],
      veil: ['#E9EFE0', '#E4ECE4', '#EEF0DC', '#E6EAE6'], vk: 'drag', padRows: 'bands' },
    mist: { water: ['#A9A6C2', '#9C9BBA', '#8D8FB0', '#7C7FA2', '#6E6E92'], clouds: ['#E4DCEC', '#EDE4E4', '#D4D0E6'], nCloud: 8,
      refl: ['#6E6A98', '#7A7C9E', '#686E8E'], nRefl: 5, reflLen: [0.3, 0.6], top: '#8A86AA', topH: 0.0, reeds: true,
      pad: ['#8EA696', '#78968E', '#6A8288', '#6E6A9C'], lit: '#BCC8A4', flower: ['#F2C8D4', '#FBF4F0', '#E8A0B4'], fleck: ['#F8F0F8', '#F2EEE4', '#ECEAF8'],
      veil: ['#E6E2EE', '#ECE6EA', '#E2E0EE', '#EAE8E6'], vk: 'thin', padRows: 'top' },
    sunset: { water: ['#5A5C9A', '#7A6CA6', '#C48A7E', '#9A7098', '#4A4C88'], clouds: ['#F2C674', '#F6D892', '#E8A07A', '#F0B88A'], nCloud: 10, glow: true,
      refl: ['#3E3A78', '#5A3E6E', '#2F3A6A'], nRefl: 5, reflLen: [0.35, 0.7], top: '#3E3E78', topH: 0.12,
      pad: ['#6A7A5E', '#566A62', '#44545E', '#4E3E6E'], lit: '#B8A060', flower: ['#F49AA8', '#FFE0C0', '#E86A80'], fleck: ['#FFE8A8', '#FFD27A', '#FFF2D0'],
      veil: ['#EDD4A2', '#F0DCB0', '#E8C89A', '#EFD6B4'], vk: 'gold', padRows: 'bands' },
    bridge: { water: ['#5E7A70', '#6F8C80', '#5A7A76', '#4A6A6E', '#3E5A64'], clouds: ['#E2E6CC', '#D6DCD0'], nCloud: 4,
      refl: ['#2F5A3A', '#4F7A44', '#3A5A6A'], nRefl: 10, reflLen: [0.4, 0.8], top: '#3F6A3A', topH: 0.0, bridge: true,
      pad: ['#7FA488', '#5E8E80', '#4A7474', '#5A62A0'], lit: '#B8CC88', flower: ['#F4B0C4', '#FFF2F4', '#F6E08A', '#E88AA0'], fleck: ['#F6F8D8', '#FFF6E0', '#E8F4E8'],
      veil: ['#EEF0E0', '#EAEEE2', '#F2F0DC', '#E8ECE4'], vk: 'drag', padRows: 'bridge' },
    dusk: { water: ['#4A4C88', '#3E4280', '#38387A', '#2E3070', '#262864'], clouds: ['#C8B4DC', '#E0BCD0', '#B8B0E0', '#D8C0D8'], nCloud: 8,
      refl: ['#1E2456', '#2A2E62', '#283E5A'], nRefl: 7, reflLen: [0.4, 0.8], top: '#22265A', topH: 0.1,
      pad: ['#5A6E86', '#4A6078', '#3A4C66', '#3E3870'], lit: '#8A98A8', flower: ['#E8B8D0', '#F2E4F0', '#D890B4'], fleck: ['#E8E0FF', '#F4E4F4', '#D8E0FF'],
      veil: ['#E2DAEC', '#E6DCE8', '#DCD8EC', '#E8E0EA'], vk: 'thin', padRows: 'bands' },
  };

  // a pad is three temperatures, not one green: a blue-violet shadow side, a body green that varies per pad,
  // and a yellow-green lit rim on the far edge; plus a few loose dabs inside before the stroke pass.
  // a pad is broken colour, not one green: blue-green body strokes, violet shadow strokes on the near side,
  // and only on some pads one or two lit dabs on the far rim (unevenly, never a uniform highlight).
  function lilyPad(g, x, y, rx, ry, notch, cols, r, lit) {
    g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, notch + 0.32, notch + TAU - 0.32); g.lineTo(x, y); g.closePath(); g.clip();
    g.fillStyle = cols[(r() * 3) | 0]; g.fillRect(x - rx, y - ry, rx * 2, ry * 2);
    g.lineCap = 'round';
    const n = 5 + (r() * 4 | 0);
    for (let j = 0; j < n; j++) {
      const v = r(), py = y + (r() - 0.5) * ry * 1.8, px = x + (r() - 0.5) * rx * 1.6;
      const shade = py > y + ry * 0.05 ? v < 0.65 : v < 0.2;
      g.strokeStyle = shade ? (r() < 0.5 ? cols[3] : '#58508E') : cols[(r() * 3) | 0];
      g.globalAlpha = 0.45 + r() * 0.4; g.lineWidth = ry * (0.25 + r() * 0.35);
      const l = rx * (0.3 + r() * 0.7); g.beginPath(); g.moveTo(px - l / 2, py); g.lineTo(px + l / 2, py + (r() - 0.5) * ry * 0.3); g.stroke();
    }
    if (r() < 0.5) { const k = 1 + (r() * 2 | 0); for (let j = 0; j < k; j++) { g.globalAlpha = 0.35 + r() * 0.35; g.strokeStyle = lit; g.lineWidth = ry * (0.18 + r() * 0.2); const px = x - rx * (0.1 + r() * 0.5), py = y - ry * (0.35 + r() * 0.4), l = rx * (0.2 + r() * 0.4); g.beginPath(); g.moveTo(px - l / 2, py); g.lineTo(px + l / 2, py); g.stroke(); } }
    g.restore(); g.globalAlpha = 1;
  }
  function buildPads(cfg, seed, far) {
    // pads lie flat: rx shrinks and ry flattens toward the top (we look down the pond)
    const LW = PW + 240, r = M.rng(seed), out = mk(LW, PH, null, true), g = out.getContext('2d'), pads = [];
    const rafts = [];
    if (cfg.padRows === 'bridge') { for (let k = 0; k < 16; k++) rafts.push([r() * LW, PH * (0.44 + 0.036 * k), 420 + r() * 400, 12 + (r() * 8 | 0)]); }
    else if (cfg.padRows === 'top') { for (let k = 0; k < 9; k++) rafts.push([r() * LW, PH * (0.04 + r() * 0.22), 200 + r() * 260, 7 + (r() * 6 | 0)]); }
    else {
      for (let k = 0; k < 7; k++) rafts.push([r() * LW, PH * (0.03 + r() * 0.2), 240 + r() * 300, 10 + (r() * 8 | 0)]);
      for (let k = 0; k < 6; k++) rafts.push([r() * LW, PH * (0.82 + r() * 0.16), 260 + r() * 320, 8 + (r() * 6 | 0)]);
      for (let k = 0; k < 3; k++) rafts.push([(k % 2 ? 0.92 : 0.04) * LW + r() * 120, PH * (0.4 + r() * 0.3), 120 + r() * 120, 3 + (r() * 3 | 0)]);
    }
    for (const [cx, cy, spread, n] of rafts) for (let i = 0; i < n; i++) {
      const y = cy + (r() - 0.5) * spread * 0.28, dep = clamp(y / PH, 0.02, 1);
      if (far !== (dep < 0.5)) { r(); r(); r(); r(); r(); continue; }
      const s = 0.38 + dep * 1.25;
      pads.push({ x: cx + (r() - 0.5) * spread, y, rx: (34 + r() * 36) * s, ry: (9 + r() * 7) * s * (0.6 + dep * 0.5), notch: r() * TAU, fl: r() < 0.32, fc: r() });
    }
    pads.sort((a, b) => a.y - b.y);
    for (const p of pads) lilyPad(g, p.x, p.y, p.rx, p.ry, p.notch, cfg.pad, r, cfg.lit || cfg.pad[0]);
    const B = broken(out, { under: false, passes: 2, cell: far ? 4 : 6, len: far ? 13 : 24, wid: far ? 4 : 6.5, angle: (x, y) => 0.25 * nz(x * 3, y * 3, 11) + 0.08 * Math.sin(x * 0.02), seed: seed + 3, base: false, jit: 22, skip: 0.1, warm: [236, 240, 170], cool: [70, 90, 150] });
    // flowers after the repaint, as pure unmixed dabs
    const bg = B.getContext('2d'); bg.lineCap = 'round';
    for (const p of pads) if (p.fl) {
      // a bloom is two or three loose, unmixed dabs (pink, white, sometimes a deeper rose), soft-edged, no petals
      const fs = Math.min(26, p.rx * 0.22) * (0.6 + r() * 0.7), fx = p.x + p.rx * (r() - 0.3) * 0.5, fy = p.y - p.ry * (0.3 + r() * 0.4);
      const n = 2 + (r() < 0.5 ? 1 : 0), c0 = (p.fc * cfg.flower.length) | 0;
      for (let j = 0; j < n; j++) {
        const col = cfg.flower[j === 0 ? c0 : (c0 + j + (r() * 2 | 0)) % cfg.flower.length];
        const dx = (r() - 0.5) * fs * 0.9, dy = (r() - 0.6) * fs * 0.5, l = fs * (0.5 + r() * 0.6), wd = fs * (0.35 + r() * 0.3), a = (r() - 0.5) * 0.9;
        bg.strokeStyle = col; bg.globalAlpha = 0.35; bg.lineWidth = wd * 1.5;
        bg.beginPath(); bg.moveTo(fx + dx - Math.cos(a) * l / 2, fy + dy - Math.sin(a) * l / 2); bg.lineTo(fx + dx + Math.cos(a) * l / 2, fy + dy + Math.sin(a) * l / 2); bg.stroke();
        bg.globalAlpha = 0.6 + r() * 0.3; bg.lineWidth = wd;
        bg.beginPath(); bg.moveTo(fx + dx - Math.cos(a) * l * 0.4, fy + dy - Math.sin(a) * l * 0.4); bg.lineTo(fx + dx + Math.cos(a) * l * 0.4, fy + dy + Math.sin(a) * l * 0.4); bg.stroke();
      }
      bg.globalAlpha = 1;
    }
    return B;
  }

  function buildHour(key, seed) {
    const cfg = HOURS[key], r = M.rng(seed);
    const bands = [];
    const src = mk(PW, PH, (g) => {
      g.fillStyle = vgrad(g, 0, PH, cfg.water); g.fillRect(0, 0, PW, PH);
      if (cfg.topH) { g.fillStyle = vgrad(g, 0, PH * cfg.topH * 1.6, [cfg.top, cfg.top + '00']); g.fillRect(0, 0, PW, PH * cfg.topH * 1.6); }
      // reflections of the sky: pale, horizontally stretched patches inside the water
      const soft = mk(PW / 4, PH / 4), sgx = soft.getContext('2d'); sgx.scale(0.25, 0.25);   // soft layer: drawn small, upscaled = cheap blur
      { const g = sgx;
      g.globalAlpha = cfg.glow ? 0.6 : 0.48;
      for (let i = 0; i < cfg.nCloud; i++) { g.fillStyle = cfg.clouds[i % cfg.clouds.length]; const y = PH * (0.18 + r() * 0.7); g.beginPath(); g.ellipse(PW * r(), y, 180 + r() * 340, 26 + r() * 50, (r() - 0.5) * 0.08, 0, TAU); g.fill(); }
      if (cfg.glow) {           // the setting sun only as a long gold reflection in the middle water
        const gr = g.createRadialGradient(PW * 0.55, PH * 0.52, 20, PW * 0.55, PH * 0.52, PW * 0.45); gr.addColorStop(0, 'rgba(248,206,110,0.95)'); gr.addColorStop(0.45, 'rgba(232,150,110,0.55)'); gr.addColorStop(1, 'rgba(120,90,150,0)');
        g.save(); g.translate(PW * 0.55, PH * 0.52); g.scale(1, 0.32); g.translate(-PW * 0.55, -PH * 0.52); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); g.restore();
      }
      g.globalAlpha = 1;
      // vertical reflections of willows and trees, hanging from the top edge, fraying downward
      for (let i = 0; i < cfg.nRefl; i++) {
        const x0 = PW * (i + r() * 0.8) / cfg.nRefl, w = 40 + r() * 120, L = PH * lerp(cfg.reflLen[0], cfg.reflLen[1], r());
        bands.push([x0 - 30, x0 + w + 30, L]);
        const col = cfg.refl[i % cfg.refl.length];
        const gr = g.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, col); gr.addColorStop(0.7, col + 'B0'); gr.addColorStop(1, col + '00');
        g.fillStyle = gr; g.beginPath();
        for (let y = 0; y <= L; y += 20) g.lineTo(x0 + Math.sin(y * 0.02 + i) * 18, y);
        for (let y = L; y >= 0; y -= 20) g.lineTo(x0 + w * (0.6 + 0.4 * (1 - y / L)) + Math.sin(y * 0.025 + i + 1) * 18, y);
        g.closePath(); g.fill();
      }
      }
      g.imageSmoothingQuality = 'high'; g.drawImage(soft, 0, 0, PW, PH);
      if (cfg.reeds) {          // agapanthus / reed leaves rising in the near water (Cleveland panel)
        g.lineCap = 'round';
        g.globalAlpha = 0.55; for (let i = 0; i < 70; i++) { const x = r() * PW, y = PH * (0.74 + r() * 0.3), h = 90 + r() * 200, lean = (r() - 0.5) * 70; g.strokeStyle = ['#5E7A5A', '#6E6A9A', '#7E9A6A', '#4E5E7A', '#8AA078'][i % 5]; g.lineWidth = 10 + r() * 14; g.beginPath(); g.moveTo(x, y + h * 0.4); g.quadraticCurveTo(x + lean * 0.3, y - h * 0.3, x + lean, y - h * 0.6); g.stroke(); } g.globalAlpha = 1;
      }
      if (cfg.bridge) {         // dense foliage mass across the top: no sky, as in the 1899 bridge picture
        const fy = PH * 0.4;
        g.fillStyle = vgrad(g, 0, fy, ['#2F5230', '#3F6A3A', '#4F7A3E', '#3A5E40']); g.fillRect(0, 0, PW, fy);
        for (let i = 0; i < 220; i++) { const x = r() * PW, y = r() * fy; g.fillStyle = ['#4F8A3A', '#6FA040', '#2F5A30', '#9CBF58', '#3A6A5A', '#B4C870'][i % 6]; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(x, y, 30 + r() * 50, 20 + r() * 34, 0, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
        g.fillStyle = '#24452A'; g.beginPath(); for (let x = 0; x <= PW; x += 8) g.lineTo(x, archY(x) - 70); g.lineTo(PW, archY(PW) + 20); g.lineTo(0, archY(0) + 20); g.closePath(); g.fill();   // dark shade behind the bridge
      }
    }, true);
    const inBand = (x, y) => { for (const b of bands) if (x > b[0] && x < b[1] && y < b[2]) return true; return false; };
    const ang = (x, y) => {
      if (cfg.bridge && y < PH * 0.4) return -1.25 + nz(x, y, 4) * 0.9;              // foliage: slanting willow strokes
      if (cfg.reeds && y > PH * 0.7) return -1.45 + nz(x, y, 5) * 0.5;               // reeds: upright
      if (inBand(x, y)) return -Math.PI / 2 + nz(x, y, 6) * 0.18;                     // reflections: vertical drag
      return 0.02 * Math.sin(y * 0.05 + x * 0.004) + nz(x, y, 7) * 0.05;              // open water: long horizontals
    };
    const P1 = broken(src, { read: true, cell: 13, len: 58, wid: 12, passes: 1, angle: ang, seed: seed + 1, jit: 18 });
    const P = broken(P1, { cell: 10, len: 30, wid: 6.5, passes: 1, angle: ang, seed: seed + 2, jit: 26, base: false, skip: 0.4, aMul: 0.8 });
    if (cfg.bridge) {            // the bridge on its own layer, light blue-green strokes, never swallowed by the leaves
      const BL = mk(PW, PH, (g) => {
        g.lineCap = 'round'; g.strokeStyle = '#3F8A62'; g.lineWidth = 26; path(g, (x) => archY(x)); g.stroke();
        g.strokeStyle = '#7CC8A0'; g.lineWidth = 11; path(g, (x) => archY(x) - 70); g.stroke(); g.lineWidth = 8; path(g, (x) => archY(x) - 36); g.stroke();
        g.lineWidth = 7; for (let x = 40; x < PW; x += 118) { g.beginPath(); g.moveTo(x, archY(x)); g.lineTo(x, archY(x) - 70); g.stroke(); }
        g.strokeStyle = '#6FC49A'; g.lineWidth = 9; path(g, (x) => archY(x) + 4); g.stroke();
      }, true);
      const BB = broken(BL, { cell: 5, len: 11, wid: 4, angle: () => 0.08, seed: seed + 9, base: false, jit: 26, skip: 0.15, warm: [200, 240, 220], cool: [70, 130, 140], pal: () => hexRgb(['#8FDCAE', '#A8E8C0', '#6FC49A', '#C0F0D0', '#7FB8D8'][(r() * 5) | 0]) });
      P.getContext('2d').drawImage(BB, 0, 0);
    }
    const pg = P.getContext('2d'); pg.fillStyle = 'rgba(172,152,204,0.12)'; pg.fillRect(0, 0, PW, PH); pg.globalAlpha = 0.5; pg.drawImage(WEAVE, 0, 0); pg.globalAlpha = 1;
    const flecks = [];
    for (let i = 0; i < 110; i++) { const y = PH * (cfg.bridge ? 0.42 + r() * 0.56 : 0.05 + r() * 0.92); flecks.push({ x: PW * r(), y, l: 12 + r() * 22, w: 4 + r() * 4, c: cfg.fleck[i % cfg.fleck.length], ph: r() * TAU, sp: 4 + r() * 7 }); }
    return { key, plate: P, far: buildPads(cfg, seed + 20, true), near: buildPads(cfg, seed + 40, false), flecks, cfg, waterTop: cfg.bridge ? PH * 0.4 : 0 };
  }
  function archY(x) { const q = (x - PW * 0.5) / (PW * 0.56); return PH * 0.34 - PH * 0.2 * (1 - q * q); }
  function path(g, fy) { g.beginPath(); for (let x = -40; x <= PW + 40; x += 8) { const y = fy(x); x === -40 ? g.moveTo(x, y) : g.lineTo(x, y); } }

  const WEAVE = mk(PW, PH, (x) => { const r = M.rng(81); for (let y = 0; y < PH; y += 3) { x.fillStyle = `rgba(80,70,60,${0.04 + r() * 0.05})`; x.fillRect(0, y, PW, 1); } for (let X = 0; X < PW; X += 3) { x.fillStyle = `rgba(255,248,235,${0.04 + r() * 0.05})`; x.fillRect(X, 0, 1, PH); } });
  const HK = ['morning', 'green', 'mist', 'sunset', 'bridge', 'dusk'], PLC = {};
  const PL = new Proxy({}, { get: (_, k) => PLC[k] || (PLC[k] = buildHour(k, 100 + HK.indexOf(k) * 37)) });   // built on first use; seeded, so order never matters

  // ---------- the clearing: a reflected cloud laid in long horizontal strokes (text sits on it) ----------
  // The clearing is the reflection of a cloud in the water, laid in long horizontal strokes. Its rim is not
  // feathered: it is cut into rows of uneven height, and each row ends at its own length, like stroke ends on water.
  // The hour sets its character: 'bands' (morning: the outer rows split into thin separate cloud bands),
  // 'gold' (sunset: dimmer gold, short rows), 'drag' (green / bridge: long rows dragged sideways),
  // 'thin' (mist / dusk: a thinner veil, the water shows through it and the ink sits nearly on the water).
  function veil(cols, seed, vk) {
    const w = 1100, h = 420;
    const cv = mk(w, h, (x) => {
      const r = M.rng(seed), base = hexRgb(cols[0]);
      x.fillStyle = `rgb(${base})`; x.fillRect(0, 0, w, h);
      x.lineCap = 'round';
      for (let i = 0; i < 1100; i++) {
        const px = r() * w, py = r() * h, c = hexRgb(cols[(r() * cols.length) | 0]), k = (r() - 0.5) * 16;
        x.strokeStyle = `rgba(${clamp(c[0] + k, 0, 255) | 0},${clamp(c[1] + k, 0, 255) | 0},${clamp(c[2] + k, 0, 255) | 0},${0.35 + r() * 0.6})`;
        x.lineWidth = 3 + r() * r() * 18; const a = (r() - 0.5) * 0.06, l = 20 + r() * r() * 300;
        x.beginPath(); x.moveTo(px - Math.cos(a) * l / 2, py - Math.sin(a) * l / 2); x.lineTo(px + Math.cos(a) * l / 2, py + Math.sin(a) * l / 2); x.stroke();
      }
    }, true);
    const cx = cv.getContext('2d'), id = cx.getImageData(0, 0, w, h), d = id.data, r = M.rng(seed + 11);
    const cfgV = { bands: [10, 26, 0.26, 0.45], gold: [14, 30, 0.12, 0.18], drag: [10, 24, 0.22, 0.1], thin: [8, 20, 0.14, 0.28] }[vk] || [10, 24, 0.16, 0.25];
    const [hmin, hmax, amp, gap] = cfgV, core = vk === 'thin' ? 0.78 : 1;
    let yy = 0;
    while (yy < h) {
      const rh = Math.round(hmin + r() * (hmax - hmin)), ny = Math.abs((yy + rh / 2) / h * 2 - 1);
      // inner rows (where the text sits) always reach past the text; outer rows get shorter and some go missing
      const outer = clamp((ny - 0.5) / 0.5), skip = outer > 0.15 && r() < gap * outer * 1.6;
      // stroke ends drift smoothly from row to row (a brushed edge), with only a little jitter: never a comb
      const sL = M.noise(yy * 0.012, seed + 21), sR = M.noise(yy * 0.012, seed + 37), fall = 1 - outer * outer * (0.55 + 0.25 * M.noise(yy * 0.02, seed + 5));
      let L = (0.86 + sL * amp + (r() - 0.5) * 0.03) * fall, R = (0.86 + sR * amp + (r() - 0.5) * 0.03) * fall;
      if (vk === 'drag') { const sh = (r() - 0.5) * 0.12 * outer; L -= sh; R += sh; }
      if (outer < 0.2) { L = Math.max(L, 0.8 + r() * 0.03); R = Math.max(R, 0.8 + r() * 0.03); }   // rows under the text always clear it
      const ra = skip ? 0 : (outer > 0.3 ? 0.7 + r() * 0.3 : 1) * core;
      for (let y2 = yy; y2 < Math.min(h, yy + rh); y2++) {
        const vy = Math.abs((y2 + 0.5) / h * 2 - 1), tip = 0.07 * Math.pow(Math.abs((y2 - yy) / rh * 2 - 1), 2);   // rounded stroke ends
        for (let xx = 0; xx < w; xx++) {
          const nx = (xx + 0.5) / w * 2 - 1, E = (nx < 0 ? L : R) - tip, m = clamp((E - Math.abs(nx)) / 0.05) * clamp((1 - vy) / 0.06), k = (y2 * w + xx) * 4;
          d[k + 3] = 255 * ra * m;
        }
      }
      yy += rh;
    }
    cx.putImageData(id, 0, 0); return cv;
  }
  const VEIL = {}; Object.keys(HOURS).forEach((k, i) => { VEIL[k] = veil(HOURS[k].veil, 71 + i * 5, HOURS[k].vk); });

  // the ink of the words: indigo laid in short horizontal strokes (water strokes, not a flat vector fill)
  function strokeTile(cols, seed) { return mk(240, 240, (x) => { const r = M.rng(seed); x.fillStyle = cols[0]; x.fillRect(0, 0, 240, 240); x.lineCap = 'round'; for (let i = 0; i < 420; i++) { x.strokeStyle = cols[(r() * cols.length) | 0]; x.lineWidth = 3 + r() * 4; const px = r() * 240, py = r() * 240, a = (r() - 0.5) * 0.12, l = 14 + r() * 30; for (const ox of [-240, 0, 240]) for (const oy of [-240, 0, 240]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l); x.stroke(); } } }); }
  const TILE = { ink: strokeTile([INK, '#33306C', '#22204A', '#2E3466', '#3A3274'], 3), rose: strokeTile([ROSE, '#A82450', '#9C2048', '#B4305A'], 5) };
  const PAT = {}; const pat = (g, k) => PAT[k] || (PAT[k] = g.createPattern(TILE[k], 'repeat'));

  // ---------- schedule: one hour of the pond per cue / lyric line ----------
  const PLAN = { verse: ['morning', 'green'], pre: ['mist', 'morning'], chorus: ['sunset', 'bridge'], call: ['bridge'], bridge: ['dusk', 'mist'], outro: ['sunset', 'morning'] };
  // lyric handoff: a line holds full ink until it is sung out (line.t1), then the swap is a clean cut-through:
  // the outgoing line leaves on a cut, and the next clearing is already open under it while its ink surfaces (0.1 s);
  // never two lines at once, and the paper never thins to grey mid-swap
  const SW_OUT = 0, SW_IN = 0.1;
  const swapT = (cue, k) => { const l = cue.lines[k], n = cue.lines[k + 1]; if (!n) return Infinity; const e = Number.isFinite(l.t1) ? l.t1 : n.t0; return Math.min(Math.max(e, n.t0 - 0.12), n.t0 + 0.2); };
  const lineIn = (cue, k, lead = 0) => (k === 0 ? cue.lines[0].t0 - lead - 0.3 : swapT(cue, k - 1) + SW_OUT);
  const SHOTS = [], LASTFACT = MAIN.filter((c) => c.type === 'fact').pop();
  MAIN.forEach((cue, ci) => {
    const push = (t0, plate, extra = {}) => SHOTS.push({ t0: Math.max(0, t0), plate, ...extra });
    if (cue.type === 'lyric') {
      const plan = PLAN[cue.section] || PLAN.verse;
      cue.lines.forEach((l, k) => push(k === 0 ? cue.t0 - 0.05 : lineIn(cue, k) - 0.15, plan[(k + ci) % plan.length], { chorus: !!cue.hero && cue.section !== 'outro' ? 1 : cue.hero ? 0.6 : 0 }));
    } else if (cue.type === 'title') push(cue.t0, ci === 0 ? 'morning' : 'bridge');
    else if (cue.type === 'fact') push(cue.t0, cue === LASTFACT ? 'sunset' : ['green', 'mist', 'dusk', 'morning'][ci % 4]);
    else if (cue.type === 'facts') push(cue.t0, 'mist');
    else if (cue.type === 'cta') push(cue.t0, 'morning', { cta: true });
  });
  SHOTS.sort((a, b) => a.t0 - b.t0);
  SHOTS.forEach((s, i) => {
    const r = M.rng(500 + i * 13), next = SHOTS[i + 1];
    s.t1 = next ? next.t0 : TL.duration; s.i = i;
    s.ox0 = 20 + r() * 150; s.ox1 = clamp(s.ox0 + (r() < 0.5 ? -1 : 1) * (25 + r() * 30), 10, 182);
    s.oy0 = 20 + r() * 60; s.oy1 = clamp(s.oy0 + (r() < 0.5 ? -1 : 1) * (12 + r() * 16), 6, 100);
    s.side = r() < 0.5 ? 0 : 1;
  });
  const shotIdx = (t) => { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (SHOTS[i].t0 <= t) k = i; return k; };
  const cam = (s, t) => { const u = M.ease.inOutSine(clamp((t - s.t0) / Math.max(0.1, s.t1 - s.t0))); return [lerp(s.ox0, s.ox1, u), lerp(s.oy0, s.oy1, u)]; };
  const sceneShot = (t) => SHOTS[shotIdx(t)];

  // raindrop rings on downbeats (seeded positions in the open water); each ring = 3 dashed ellipses
  const DOWN = M.A.downbeats || [];
  function rings(g, x, y, lt, size, col, a0 = 0.55, dark = '#3E3A78') {
    if (lt < 0 || lt > 1.6) return;
    g.save(); g.lineCap = 'round';
    for (let j = 0; j < 3; j++) {
      const q = (lt - j * 0.18) / 1.4; if (q <= 0 || q >= 1) continue;
      const rx = size * (0.15 + q * 0.9), ry = rx * 0.22, n = 10 + (rx / 14 | 0);
      for (let k = 0; k < n; k++) {
        const hk = M.hash(x * 0.013 + j * 7.1 + k * 1.37);
        if (hk < 0.22) continue;                                  // broken: some dabs are missing
        const th = (k + hk * 0.6) / n * TAU, px = x + Math.cos(th) * rx, py = y + Math.sin(th) * ry;
        const lit = Math.sin(th) < 0;                             // far rim catches the sky, near rim the shade
        g.globalAlpha = a0 * (1 - q) * (lit ? 1 : 0.7); g.strokeStyle = lit ? col : dark;
        g.lineWidth = 4 + hk * 4; const l = rx * (0.12 + hk * 0.14);
        g.beginPath(); g.moveTo(px - l / 2, py); g.lineTo(px + l / 2, py + (hk - 0.5) * 2); g.stroke();
      }
    }
    g.restore();
  }

  // the water drawn in rows that slide sideways: reflections break; amp grows toward the viewer
  function drawWater(g, P, ox, oy, t, kick) {
    ox = Math.round(ox); oy = Math.round(oy);                 // integer blits only: no resampling in the software canvas
    const img = P.plate, step = 8, top = P.waterTop;
    if (top > 0) g.drawImage(img, ox, oy, W, top - oy + 8, 0, 0, W, top - oy + 8);   // the foliage above the water stays still
    for (let y = Math.max(0, top | 0), st = step; y < PH; y += st) {
      const dep = y / PH; st = dep < 0.45 ? 16 : step;           // far rows barely move: coarser bands there
      const sy = y - oy; if (sy > H || sy + st < 0) continue;
      const dx = (Math.sin(y * 0.09 + t * 1.6) * 0.6 + Math.sin(y * 0.033 - t * 0.7) * 0.4) * (1 + 4.5 * dep) * kick;
      const sx0 = Math.round(clamp(ox - dx, 0, PW - W - 2));
      g.drawImage(img, sx0, y, W + 2, st, Math.round(sx0 - ox + dx) - 1, sy, W + 2, st);
    }
  }
  function renderShot(g, s, t, c, kickExtra = 0) {
    const P = PL[s.plate], [ox, oy] = cam(s, t);
    const ch = s.chorus || 0, kick = 1 + 1.6 * c.down * (0.5 + ch) + kickExtra;
    drawWater(g, P, ox, oy, t, kick);
    // flecks of light: irregular flicker; a hashed subset flares on each beat (gold in the chorus)
    g.lineCap = 'round';
    const bi = c.beatIdx;
    for (let i = 0; i < P.flecks.length; i++) {
      const q = P.flecks[i];
      let a = 0.5 + 0.5 * Math.sin(t * q.sp + q.ph) * Math.sin(t * q.sp * 0.47 + 2 * q.ph);
      a = clamp((a - 0.5) * 2.4);
      if (bi >= 0 && M.hash(i * 7.3 + bi * 1.91) < 0.18 + 0.2 * ch) a = Math.max(a, c.beat * (0.8 + 0.2 * ch));
      if (a < 0.05) continue;
      const jx = (M.hash(i * 3.1 + Math.floor(t * 10)) - 0.5) * 10;           // the recipe's 10 fps sideways jump
      const x = q.x - ox + jx, y = q.y - oy; if (x < -60 || x > W + 60 || y < -10 || y > H + 10) continue;
      g.globalAlpha = a * 0.7; g.strokeStyle = q.c; g.lineWidth = q.w;
      g.beginPath(); g.moveTo(x - q.l / 2, y); g.lineTo(x + q.l / 2, y + 1); g.stroke();
    }
    g.globalAlpha = 1;
    // pads float above the broken reflections: two layers drifting at different rates (parallax)
    const dF = Math.sin(t * 0.045 + s.i) * 60, dN = Math.sin(t * 0.06 + s.i * 1.7) * 90;
    const fx = Math.round(-120 - ox * 0.9 + dF), fy = Math.round(-oy * 0.95), nx = Math.round(-120 - ox * 1.05 + dN), ny = Math.round(-oy * 1.05), FH = Math.round(PH * 0.56), NY = Math.round(PH * 0.42);
    g.drawImage(P.far, 0, 0, P.far.width, FH, fx, fy, P.far.width, FH);
    g.drawImage(P.near, 0, NY, P.near.width, PH - NY, nx, ny + NY, P.near.width, PH - NY);
    // a raindrop ring on each downbeat, somewhere in the open water
    const di = M.lastOf(DOWN, t);
    for (let k = Math.max(0, di - 1); k <= di; k++) {
      const lt = t - DOWN[k], hx = M.hash(k * 3.7 + 1.3), hy = M.hash(k * 5.1 + 2.9);
      const x = MG + 80 + hx * (W - 2 * MG - 160), y = hy < 0.5 ? 150 + hy * 260 : H - 300 + (hy - 0.5) * 300;
      rings(g, x, y, lt, 120 + 120 * ch, P.cfg.fleck[0], 0.6 + 0.3 * ch, P.cfg.refl[0]);
    }
  }

  const VG = mk(W, H, (x) => { const gr = x.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.72); gr.addColorStop(0, 'rgba(30,26,70,0)'); gr.addColorStop(1, 'rgba(30,26,70,0.32)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); });

  // ---------- type ----------
  const LAYC = {};
  function lay(g, key, words, maxW, maxH, sizes, align) {
    if (LAYC[key]) return LAYC[key];
    let best;
    for (const s of sizes) {
      const L = M.layoutWords(g, words, { size: s, family: F, weight: 600, maxW, lineH: 1.04, align });
      const xs = L.map((w) => w.x), xe = L.map((w) => w.x + w.width);
      best = { L, s, x0: Math.min(...xs), x1: Math.max(...xe), h: (L.rows - 1) * s * 1.04 + s * 0.78 };
      if (best.h <= maxH && L.rows <= 3) break;
    }
    return (LAYC[key] = best);
  }
  // the clearing, drawn in horizontal bands that sway with the water (its edges ripple, its core stays opaque)
  function drawVeil(g, key, x, y, w, h, t, p = 1, a = 1) {
    if (p <= 0 || a <= 0) return;
    const img = VEIL[key], px = 270, py = 150, vx = x - px, vy = y - py, vw = w + px * 2, vh = h + py * 2;
    const n = 16, bh = vh / n, sbh = img.height / n;
    g.save(); g.globalAlpha = a * clamp(p * 1.4);
    const grow = M.ease.outQuint(clamp(p)), cx = vx + vw / 2;
    for (let i = 0; i < n; i++) {
      const dx = Math.sin(i * 0.55 + t * 1.6) * 2 + (1 - grow) * Math.sin(i * 0.8) * 40;
      const ww = vw * (0.35 + 0.65 * grow);
      const y0 = Math.round(vy + i * bh), y1 = Math.round(vy + (i + 1) * bh); g.drawImage(img, 0, i * sbh, img.width, sbh, cx - ww / 2 + dx, y0, ww, y1 - y0);
    }
    g.restore();
  }
  // a word surfaces the way a reflection steadies: opacity plus a short horizontal brush smear (two faint
  // copies a few px either side) that closes up; full ink by 0.35 s. Unsung words wait as a pale reflection.
  function word(g, w, x, y, size, t, o = {}) {
    const hero = o.hero || (!o.plain && HERO.test(bare(w.w)));
    const fill = pat(g, hero ? 'rose' : 'ink');
    const st = { size, family: F, weight: 600, style: o.style || 'normal', color: fill };
    const lt = t - (w.s ?? -9) + 0.06, a = o.a ?? 1, out = o.out ?? 0;
    if (lt < 0) { g.save(); g.globalAlpha = a; M.text(g, w.w, x, y, { ...st, color: hero ? '#8E3A62' : UNSUNG }); g.restore(); return; }
    const e = M.ease.outQuint(clamp(lt / 0.3));
    const br = Math.max(1 - e, out * 0.5);
    if (br < 0.01) { g.save(); g.globalAlpha = a; M.text(g, w.w, x, y, st); g.restore(); return; }
    const sm = 4 * br, base = lerp(0.8, 1, 1 - br);
    g.save();
    g.globalAlpha = a * base * 0.28; M.text(g, w.w, x - sm, y, st); M.text(g, w.w, x + sm, y + br, st);
    g.globalAlpha = a * base; M.text(g, w.w, x + sm * 0.3, y, st);
    g.restore();
  }
  function small(g, str, x, y, size, o = {}) {
    M.text(g, str, x, y, { size, family: o.family || F, weight: o.weight || 500, style: o.style || 'italic', tracking: o.tracking || 0, align: o.align, color: o.color || INK });
  }
  // balanced wrap: the narrowest measure that keeps the same number of rows, so no word is left alone on the last row
  function bwrap(g, str, maxW, f) {
    if (!str) return [];
    const L0 = M.wrap(g, str, maxW, f); if (L0.length < 2) return L0;
    let best = L0;
    for (let w = maxW - 20; w > maxW * 0.45; w -= 20) { const L = M.wrap(g, str, w, f); if (L.length > L0.length) break; best = L; }
    return best;
  }
  const SF = { size: 40, family: F, weight: 500, style: 'italic' };
  const exitA = (lt, dur, d = 0.2) => 1 - clamp((lt - (dur - d)) / d) ** 2;
  const zone = (t) => { const s = sceneShot(t), P = PL[s.plate]; const [, oy] = cam(s, s.t0); const z0 = P.waterTop ? Math.max(MG + 30, P.waterTop - oy + 40) : MG + 40; return [z0, H - 270]; };

  window.STYLE = {
    name: 'eramonet',
    fonts: [`600 120px "${F}"`, `italic 600 50px "${F}"`, `500 40px "${F}"`, `italic 500 40px "${F}"`],
    bg(g, c) {
      const t = c.t, k = shotIdx(t), s = SHOTS[k];
      g.fillStyle = '#6E7FB0'; g.fillRect(0, 0, W, H);
      const TR = 0.6, p = k > 0 ? clamp((t - s.t0) / TR) : 1;
      if (p >= 1) { renderShot(g, s, t, c); return; }
      // the hour changes the way light changes on water: the old surface breaks up, the new one settles out of it
      renderShot(g, SHOTS[k - 1], t, c, 5 * p);
      g.save(); g.globalAlpha = M.smooth(p); renderShot(g, s, t, c, 5 * (1 - p)); g.restore();
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c, first = cue.t0 < 0.05, LT = first ? lt + 1.5 : lt;
        const s = sceneShot(t), out = exitA(lt, dur, 0.22);
        const words = String(cue.text || '').split(/\s+/).filter(Boolean); if (!words.length) return;
        let rows = words.length <= 2 ? [words.join(' ')] : [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')];
        const [z0, z1] = zone(t);
        const maxW = 1400, TF = { family: F, weight: 600 };
        let size = Math.min(first ? 200 : 160, ...rows.map((r) => M.fit(g, r, maxW, TF, 110, 210)));
        if (rows.some((r) => M.measure(g, r, { ...TF, size }) > maxW)) {
          // a long title: balanced wrap into more rows at the largest size that still fits the open water
          for (const sz of [first ? 160 : 140, 130, 120, 110]) {
            const L = bwrap(g, words.join(' '), maxW, { ...TF, size: sz });
            rows = L; size = sz;
            if (L.length * sz + 130 <= z1 - z0 && L.every((r) => M.measure(g, r, { ...TF, size: sz }) <= maxW)) break;
          }
        }
        const bw = Math.max(...rows.map((r) => M.measure(g, r, { size, family: F, weight: 600 })));
        const blockH = rows.length * size * 1.0 + 130;
        const x = (W - bw) / 2 + (s.side ? 90 : -90), top = clamp(z0 + (z1 - z0 - blockH) * 0.45, z0, z1 - blockH);
        drawVeil(g, s.plate, x, top, bw, blockH, t, LT / 0.5, out);
        if (cue.kicker) { g.save(); g.globalAlpha = clamp((LT - 0.1) / 0.25) * out; small(g, cue.kicker, x, top + 30, 42); g.restore(); }
        let y = top + 54 + size * 0.8, wi = 0; const at = cue.t0 + (first ? -1.5 : 0) + 0.2;
        rows.forEach((r) => {
          const L = M.layoutWords(g, r.split(' ').map((w) => ({ w, s: at + 0.2 * (wi++) })), { size, family: F, weight: 600, maxW: 4000 });
          L.forEach((w) => { word(g, w, x + w.x, y, size, t, { a: out, out: 1 - out }); });
          y += size * 1.0;
        });
        if (cue.sub) { const sl = bwrap(g, cue.sub, Math.max(bw, 1100), { ...SF, size: 42 }).slice(0, 2); g.save(); g.globalAlpha = clamp((LT - 0.9) / 0.3) * out; sl.forEach((l, i) => small(g, l, x, y - size + 64 + i * 50, 42)); g.restore(); }
      },

      lyric(g, cue, c) {
        const { t } = c, s = sceneShot(t);
        const chorus = !!cue.hero;
        // a film that opens on a line: its first line is already on the water at frame 0, waiting pale
        const lead = cue === MAIN[0] && cue.t0 < 1.5 ? 1.5 : 0, lt0 = (k) => cue.lines[k].t0 - (k === 0 ? lead : 0);
        const tin = (k) => lineIn(cue, k, lead);
        const drawLine = (k, a, out, va = a) => {
          const line = cue.lines[k]; if (!line || va <= 0.001) return;
          const t0k = tin(k), sh = sceneShot(Math.max(t0k, cue.t0 - 0.05) + 0.001), side = (k + (sh.side || 0)) % 2;
          const [z0, z1] = zone(Math.max(line.t0, t0k));
          const maxW = chorus ? 1500 : 1240, sizes = chorus ? [170, 152, 138, 126, 116, 110] : [138, 128, 118, 112, 110];
          const T = lay(g, cue.t0 + '_' + k + '_' + Math.round(z0), line.words, maxW, z1 - z0 - 40, sizes, side ? 'right' : 'left');
          const ax = side ? W - MG - 90 : MG + 90;
          const top = z0 + (z1 - z0 - T.h) * (k % 2 ? 0.72 : 0.22);
          drawVeil(g, sh.plate, ax + T.x0, top, T.x1 - T.x0, T.h, t, k === 0 ? (t - t0k + 0.05) / 0.35 : (t - t0k + 0.25) / 0.35, va);
          for (const w of T.L) {
            const wx = ax + w.x, wy = top + T.s * 0.78 + w.y;
            word(g, w, wx, wy, T.s, t, { a, out });
          }
        };
        // one line on the water at a time: held at full ink until sung out, then a fast cut-through to the next
        const nL = cue.lines.length, last = cue.lines[nL - 1];
        const endLast = Math.min(Math.max(Number.isFinite(last.t1) ? last.t1 : cue.t1, cue.t1 - 0.2), cue.t1 - 0.15);
        for (let k = 0; k < nL; k++) {
          const ti = tin(k), te = k < nL - 1 ? swapT(cue, k) : endLast, dOut = k < nL - 1 ? SW_OUT : 0.15;
          if (t < ti || (dOut > 0 ? t > te + dOut : t >= te)) continue;
          const aIn = k === 0 ? clamp((t - ti) / 0.1) : clamp((t - ti) / SW_IN), u = dOut > 0 ? clamp((t - te) / dOut) : 0;
          drawLine(k, Math.min(aIn, 1 - u), u, k === 0 ? Math.min(aIn, 1 - u) : 1 - u);
        }
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c, s = sceneShot(t), out = exitA(lt, dur, 0.12);
        const [z0, z1] = zone(t);
        const big = String(cue.big || ''), bwords = big.split(/\s+/).filter(Boolean);
        const hero = bwords.some((w) => M.key(w));
        const bigS = Math.min(240, M.fit(g, big || ' ', 1300, { family: F, weight: 600 }, 110, 250));
        const bw = M.measure(g, big, { size: bigS, family: F, weight: 600 });
        const labelL = bwrap(g, cue.label, 1300, { size: 50, family: F, weight: 600, style: 'italic' }).slice(0, 3);
        const noteL = bwrap(g, cue.note, 1300, { ...SF, size: 38 }).slice(0, 2);
        const blockH = 52 + bigS * 0.8 + 34 + labelL.length * 60 + noteL.length * 50;
        const lw = Math.min(W - 2 * MG - 180, Math.max(bw, ...labelL.map((l) => M.measure(g, l, { size: 50, family: F, weight: 600, style: 'italic' })), ...noteL.map((l) => M.measure(g, l, { ...SF, size: 38 }))));
        const x = s.side ? W - MG - 90 - lw : MG + 90, top = clamp(z0 + (z1 - z0 - blockH) * 0.4, z0, z1 - blockH);
        drawVeil(g, s.plate, x, top, lw, blockH, t, lt / 0.4, out);
        if (cue.kicker) { g.save(); g.globalAlpha = clamp((lt - 0.15) / 0.25) * out; small(g, cue.kicker, x, top + 30, 44); g.restore(); }
        const by = top + 52 + bigS * 0.76;
        const L = M.layoutWords(g, bwords.map((w, i) => ({ w, s: cue.t0 + 0.12 + i * 0.18 })), { size: bigS, family: F, weight: 600, maxW: 4000 });
        L.forEach((w) => { word(g, w, x + w.x, by, bigS, t, { a: out, out: 1 - out, plain: !hero, hero }); });
        labelL.forEach((l, i) => { g.save(); g.globalAlpha = clamp((lt - 0.65 - i * 0.12) / 0.3) * out; M.text(g, l, x, by + 34 + 50 + i * 60, { size: 50, family: F, weight: 600, style: 'italic', color: INK }); g.restore(); });
        noteL.forEach((l, i) => { g.save(); g.globalAlpha = clamp((lt - 1.0) / 0.3) * out; small(g, l, x, by + 84 + labelL.length * 60 + i * 50, 38); g.restore(); });
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c, s = sceneShot(t), out = exitA(lt, dur, 0.2);
        // four pale reflections drift in a diagonal raft; each lights on its item's time
        const n = cue.items.length;
        if (cue.kicker) { drawVeil(g, s.plate, MG + 90, MG + 30, Math.max(380, M.measure(g, cue.kicker, { ...SF, size: 50 })), 64, t, lt / 0.3, out); }
        const items = cue.items || [], rowsN = Math.max(1, Math.ceil(items.length / 2));
        const y0 = MG + (cue.kicker ? 230 : 140), rowH = rowsN > 1 ? Math.min(300, (H - 270 - 60 - y0) / (rowsN - 1)) : 0, szMax = Math.min(120, Math.max(72, rowH - 90 || 120));
        // two passes: every clearing first, then every word and label, so a later item's clearing never films over an earlier label
        const IT = items.map((it, k) => {
          const col = k % 2, row = (k / 2) | 0;
          const x = MG + 110 + col * 860 + row * (rowsN > 2 ? 30 : 70), yb = y0 + row * rowH + col * Math.min(60, rowH * 0.2);
          const ilt = t - it.t + 0.1; if (ilt < 0) return null;
          const sz = Math.min(szMax, M.fit(g, String(it.big || ''), 640, { family: F, weight: 600 }, 60, 120));
          const bw = M.measure(g, it.big, { size: sz, family: F, weight: 600 });
          return { it, x, yb, ilt, sz, bw };
        }).filter(Boolean);
        IT.forEach(({ x, yb, ilt, sz, bw }) => drawVeil(g, s.plate, x, yb - sz * 0.8, Math.max(bw, 380), sz * 0.8 + 70, t, ilt / 0.3, out));
        IT.forEach(({ it, x, yb, ilt, sz }) => {
          const L = M.layoutWords(g, String(it.big || '').split(/\s+/).filter(Boolean).map((w, i) => ({ w, s: it.t + i * 0.08 })), { size: sz, family: F, weight: 600, maxW: 4000 });
          L.forEach((w) => word(g, w, x + w.x, yb, sz, t, { a: out, out: 1 - out, plain: true }));
          g.save(); g.globalAlpha = clamp((ilt - 0.15) / 0.2) * out; if (it.label) M.text(g, it.label, x, yb + 58, { size: rowsN > 2 ? 38 : 46, family: F, weight: 600, style: 'italic', color: INK }); g.restore();
        });
        if (cue.kicker) { g.save(); g.globalAlpha = clamp(lt / 0.2) * out; small(g, cue.kicker, MG + 90, MG + 74, 50); g.restore(); }   // on top of the item clearings
      },

      caption(g, cue, c) {
        const { t, lt, dur } = c, s = sceneShot(t), out = exitA(lt, dur, 0.2);
        const size = 40, tw = Math.min(W - 2 * MG - 120, M.measure(g, cue.text || '', { ...SF, size }));
        const y = H - MG - 14, x = MG + 60;
        drawVeil(g, s.plate, x, y - size - 2, tw, size + 14, t, lt / 0.3, out);
        g.save(); g.globalAlpha = clamp((lt - 0.12) / 0.2) * out; small(g, cue.text, x, y, size); g.restore();
      },

      cta(g, cue, c) {
        const { t, lt } = c, s = sceneShot(t);
        let lines = String(cue.text || '').split('|').map((v) => v.trim()).filter(Boolean);
        if (!lines.length) { const tc = MAIN.find((q) => q.type === 'title' && q.text); lines = [String(TL.title || (tc && tc.text) || '').trim()].filter(Boolean); }
        if (!lines.length && !cue.sub && !cue.date) return;           // nothing to say: leave the pond open, no empty clearing
        lines = lines.flatMap((l) => (M.measure(g, l, { size: 110, family: F, weight: 600 }) > 1250 ? bwrap(g, l, 1250, { size: 110, family: F, weight: 600 }) : [l])).slice(0, 4);
        const size = Math.min(160, ...lines.map((l) => M.fit(g, l, 1250, { family: F, weight: 600 }, 110, 170)));
        const bw = Math.max(...lines.map((l) => M.measure(g, l, { size, family: F, weight: 600 })));
        const subL = bwrap(g, cue.sub, 1250, { ...SF, size: 36 }).slice(0, 3);
        const blockH = 56 + lines.length * size + (cue.date ? 100 : 30) + subL.length * 48;
        const x = (W - Math.max(bw, 1250)) / 2, top = Math.max(MG + 30, (H - blockH) / 2 - 40);
        drawVeil(g, s.plate, x, top, Math.max(bw, 1250), blockH, t, lt / 0.6);
        if (cue.kicker) { g.save(); g.globalAlpha = clamp((lt - 0.2) / 0.3); small(g, cue.kicker, x, top + 32, 42); g.restore(); }
        let y = top + 56 + size * 0.8, wi = 0;
        lines.forEach((l) => {
          const L = M.layoutWords(g, l.split(' ').map((w) => ({ w, s: cue.t0 + 0.35 + 0.24 * (wi++) })), { size, family: F, weight: 600, maxW: 4000 });
          L.forEach((w) => { word(g, w, x + w.x, y, size, t); });
          y += size;
        });
        if (cue.date) { const dw = { w: cue.date, s: cue.t0 + 1.5, width: M.measure(g, cue.date, { size: 66, family: F, weight: 600 }) }; word(g, dw, x, y - size + 96, 66, t, { hero: true }); }
        subL.forEach((l, i) => { g.save(); g.globalAlpha = clamp((lt - 2.0 - i * 0.15) / 0.3); small(g, l, x, y - size + (cue.date ? 160 : 90) + i * 48, 36); g.restore(); });
      },
    },
    post(g, c) {
      // before an opening lyric cue starts, its first line already waits on the water (frame 0 is never an empty pond)
      const f = MAIN[0];
      if (f && f.type === 'lyric' && f.lines && f.lines.length && c.t < f.t0 && f.t0 < 1.5) window.STYLE.cues.lyric(g, f, { ...c, lt: c.t - f.t0, dur: f.t1 - f.t0 });
      g.drawImage(VG, 0, 0);
    },
  };
})();
