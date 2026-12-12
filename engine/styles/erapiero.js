/* STYLE: erapiero — "Measured Light": Early Renaissance fresco and tempera after Piero della Francesca (c. 1450-1470).
 * Ported from the huashu-art-motion recipe 39_piero and its scene code scripts/engine/scenes/39_piero.js
 * (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf). The MEDIUM.plaster / MEDIUM.fresco passes of
 * lib/medium.js are re-implemented here (cached at load). No figures and no story from the source scene.
 * Look: pale, even, cool daylight from the left; simple geometric volumes (fluted columns, coffers, cubes, an egg);
 * exact one-point perspective on chequered inlaid floors with an off-centre vanishing point; flat cigar-shaped white
 * clouds on a pale blue sky; clear Umbrian hills with small round trees; chalky matte colour (lapis, terracotta,
 * vermilion, rose marble, olive) laid on plaster.
 * Medium: every plate is painted clean, then blurred 0.8 px and given tempera hatching (source-atop) at load;
 * the whole frame is multiplied with a plaster ground (mottle, grain, pits, giornata seams) and chalked in post.
 * Type: Cormorant Garamond 700 Roman capitals, "inscribed": each line is first laid out as a sinopia underdrawing
 * (red-ochre outline + ruled guide lines), and each word is filled in on its timestamp. Hero word = vermilion.
 * Motion: each lyric line is a new giornata - a fresh patch of plaster laid in along an irregular seam (0.32 s);
 * the floor inlay is counted row by row toward the vanishing point on beats; clouds drift; in the chorus the
 * camera steps toward the vanishing point on each downbeat and the hanging egg swings; text never moves.
 */
(function () {
  const W = 1920, H = 1080, TAU = Math.PI * 2;
  const C = {
    ink: '#2A1F17', hero: '#862816', sinopia: '#A85A3C', ivory: '#F1E8D2', heroN: '#EFA488',
    marble: '#E8E1D2', marble2: '#DCD3C1', marbleSh: '#B9AE98', porph: '#7E2E22', terra: '#B8694B', brick: '#B3624A',
    lapis: '#2D4F86', slate: '#5B6976', olive: '#7D8A55', sage: '#A3AE88', leaf: '#45542F', plaster: '#E9E0CD',
  };
  const CG = 'Cormorant Garamond';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');

  // ---------------- helpers ----------------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  function poly(g, P) { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); g.closePath(); }
  function fpoly(g, P, f) { poly(g, P); g.fillStyle = f; g.fill(); }
  function lin(g, x0, y0, x1, y1, st) { const gr = g.createLinearGradient(x0, y0, x1, y1); st.forEach((s) => gr.addColorStop(s[0], s[1])); return gr; }
  function line(g, x0, y0, x1, y1, col, w) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
  function ell(g, x, y, rx, ry, f) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); g.fillStyle = f; g.fill(); }
  const persp = (vx, vy, f) => (X, Y, Z) => [vx + X * f / Z, vy + Y * f / Z];
  const beatsIn = (a, b) => { const B = M.A.beats; let n = 0, last = -1; for (let i = 0; i < B.length; i++) { if (B[i] > b) break; if (B[i] >= a) { n++; last = B[i]; } } return [n, last]; };
  const downsIn = (a, b) => { const B = M.A.downbeats; let n = 0, last = -1; for (let i = 0; i < B.length; i++) { if (B[i] > b) break; if (B[i] >= a) { n++; last = B[i]; } } return [n, last]; };

  // a fluted column, lit from the left: base, shaft, Corinthian-ish capital
  function column(g, x, top, bot, w) {
    const capH = w * 1.15, baseH = w * 0.55;
    const shaft = lin(g, x - w / 2, 0, x + w / 2, 0, [[0, '#CFC6B2'], [0.22, '#F5EFE1'], [0.55, '#E1D9C8'], [1, '#9C927F']]);
    g.fillStyle = shaft; g.fillRect(x - w / 2, top + capH, w, bot - baseH - top - capH);
    for (let i = 1; i < 8; i++) { const u = i / 8, xx = x - w / 2 + w * (0.5 - Math.cos(u * Math.PI) / 2); line(g, xx, top + capH + 4, xx, bot - baseH - 2, `rgba(110,96,78,${0.12 + 0.2 * u})`, Math.max(0.8, w * 0.025)); }
    // capital: bell + abacus
    const cap = lin(g, x - w * 0.8, 0, x + w * 0.8, 0, [[0, '#D3CAB6'], [0.25, '#F6F0E3'], [1, '#9E937F']]);
    poly(g, [[x - w * 0.5, top + capH], [x + w * 0.5, top + capH], [x + w * 0.72, top + capH * 0.25], [x - w * 0.72, top + capH * 0.25]]); g.fillStyle = cap; g.fill();
    for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) { const yy = top + capH * (0.55 + k * 0.3), xx = x - w * 0.55 + i * w * 0.275 + k * w * 0.13; if (xx > x + w * 0.62) continue; g.beginPath(); g.arc(xx, yy, w * 0.11, Math.PI, 0); g.strokeStyle = 'rgba(110,96,78,.35)'; g.lineWidth = Math.max(0.8, w * 0.025); g.stroke(); }
    ell(g, x - w * 0.62, top + capH * 0.36, w * 0.1, w * 0.1, 'rgba(120,104,84,.4)'); ell(g, x + w * 0.62, top + capH * 0.36, w * 0.1, w * 0.1, 'rgba(90,78,62,.5)');
    g.fillStyle = cap; g.fillRect(x - w * 0.8, top, w * 1.6, capH * 0.25);
    g.fillStyle = 'rgba(90,78,62,.25)'; g.fillRect(x - w * 0.8, top + capH * 0.22, w * 1.6, Math.max(1, capH * 0.03));
    // base
    g.fillStyle = cap; g.fillRect(x - w * 0.72, bot - baseH * 0.42, w * 1.44, baseH * 0.42);
    ell(g, x, bot - baseH * 0.55, w * 0.62, baseH * 0.22, cap);
    ell(g, x, bot - baseH * 0.82, w * 0.55, baseH * 0.16, cap);
  }

  // ---------------- medium: fresco / tempera (load time) ----------------
  // The plate is first lit as one space (light from the left, shade to the right), then hatched in tempera:
  // groups of short parallel strokes in the local colour (lighter / darker), laid ALONG the form (perpendicular
  // to the local value gradient), or on the painter's diagonal where the area is flat. Then chalky lime blooms
  // break the large flat fields (floors, sky, panels) into soft value patches. All at load.
  function fresco(src, seed, o = {}) {
    const S = 4, sw = W / S, sh = H / S;
    const small = mk(sw, sh, (y) => { y.drawImage(src, 0, 0, sw, sh); });
    const D = small.getContext('2d').getImageData(0, 0, sw, sh).data;
    const at = (i, j) => { i = Math.max(0, Math.min(sw - 1, i)); j = Math.max(0, Math.min(sh - 1, j)); return (j * sw + i) * 4; };
    const lum = (k) => D[k] * 0.3 + D[k + 1] * 0.59 + D[k + 2] * 0.11;
    return mk(W, H, (x) => {
      x.filter = 'blur(0.8px) saturate(1.06)'; x.drawImage(src, 0, 0); x.filter = 'none';
      x.globalCompositeOperation = 'source-atop';
      // one light for the whole space: from the left
      if (!o.sky) x.fillStyle = lin(x, 0, 0, W, 0, [[0, 'rgba(255,250,234,.16)'], [0.45, 'rgba(255,250,234,0)'], [0.62, 'rgba(48,46,62,0)'], [1, 'rgba(48,46,62,.17)']]);
      if (!o.sky) x.fillRect(0, 0, W, H);
      const r = M.rng(seed); x.lineCap = 'round';
      const n = o.n || 22000;
      const ok = (k) => D[k + 3] >= 200;
      for (let p = 0; p < n; p++) {
        const px = r() * W, py = r() * H, i = (px / S) | 0, j = (py / S) | 0, k = at(i, j);
        if (!ok(k)) continue;
        const L0 = lum(k);
        // the form's direction from a wide window (so strokes follow the volume, not the pixel noise)
        const gx = lum(at(i + 3, j)) - lum(at(i - 3, j)), gy = lum(at(i, j + 3)) - lum(at(i, j - 3)), gm = Math.hypot(gx, gy);
        const flat = o.sky || gm < 10;
        if (flat && r() < (o.sky ? 0.55 : 0.82)) continue; // large flat fields (sky, plain panels) stay quiet
        const a = flat ? (r() - 0.5) * 0.22 + (M.noise(px * 0.002 + py * 0.003, seed) - 0.5) * 0.3 : Math.atan2(gy, gx) + Math.PI / 2 + (r() - 0.5) * 0.18;
        const ca = Math.cos(a), sa = Math.sin(a);
        let l = (flat ? 12 + r() * 14 : 7 + r() * 10);
        // keep the stroke inside its own form: shorten it if it would cross into another colour
        const inForm = (ll) => { const ke = at(((px + ca * ll) / S) | 0, ((py + sa * ll) / S) | 0); return ok(ke) && Math.abs(lum(ke) - L0) < 12; };
        if (!inForm(l)) { l *= 0.5; if (!inForm(l)) continue; }
        // lit side of the form gets lighter strokes, the shade side darker ones, both in the local colour
        const mean = (lum(at(i - 4, j)) + lum(at(i + 4, j)) + lum(at(i, j - 4)) + lum(at(i, j + 4))) / 4;
        const lite = flat ? r() < (0.6 - (px / W) * 0.25) : L0 > mean + 1 ? r() < 0.85 : L0 < mean - 1 ? r() < 0.15 : r() < 0.5;
        const m = lite ? 0.12 + r() * 0.1 : 0.08 + r() * 0.08;
        const cr = lite ? D[k] + (255 - D[k]) * m : D[k] * (1 - m), cg = lite ? D[k + 1] + (250 - D[k + 1]) * m : D[k + 1] * (1 - m), cb = lite ? D[k + 2] + (232 - D[k + 2]) * m : D[k + 2] * (1 - m * 0.8);
        x.strokeStyle = `rgba(${cr | 0},${cg | 0},${cb | 0},${(0.28 + r() * 0.3) * (o.sky ? 0.5 : flat ? 0.7 : 1)})`;
        x.lineWidth = flat ? 1.4 + r() * 1.2 : 1 + r() * 0.9;
        const nx = -sa * 2.2, ny = ca * 2.2, cnt = 2 + ((r() * 3) | 0);
        x.beginPath();
        for (let q = 0; q < cnt; q++) { const ox = px + nx * q + ca * (r() - 0.5) * 3, oy = py + ny * q + sa * (r() - 0.5) * 3; x.moveTo(ox, oy); x.lineTo(ox + ca * l * (0.8 + r() * 0.3), oy + sa * l * (0.8 + r() * 0.3)); }
        x.stroke();
      }
      // chalky value breaks: lime blooms (lighter) and damp patches (darker), soft and large
      x.filter = 'blur(26px)';
      for (let b = 0; b < (o.calm ? 0 : 46); b++) {
        const bx = r() * W, by = r() * H, rx = 70 + r() * 220, ry = 40 + r() * 120;
        ell(x, bx, by, rx, ry, r() < 0.6 ? `rgba(250,246,234,${0.06 + r() * 0.08})` : `rgba(110,92,72,${0.05 + r() * 0.05})`);
      }
      x.filter = 'none';
      // dry chalk drag: short horizontal scumbles that catch the grain
      for (let b = 0; b < (o.calm ? 0 : 1100); b++) { const bx = r() * W, by = r() * H; x.fillStyle = `rgba(252,248,236,${0.06 + r() * 0.08})`; x.fillRect(bx, by, 10 + r() * 26, 1 + r() * 1.2); }
      x.fillStyle = 'rgba(240,232,214,0.06)'; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'source-over';
    });
  }
  // a modelled Umbrian crown: soft side gradient (light upper left, shade lower right), tempera hatching that
  // curves around the volume, a few leaf touches. Built from several overlapping lobes filled with ONE gradient.
  function crown(g, cx, cy, rx, ry, seed, o = {}) {
    const r = M.rng(seed), lobes = [[cx, cy, rx * (rx > 20 ? 0.82 : 1), ry * (rx > 20 ? 0.8 : 1)]];
    const nl = o.lobes ?? (rx > 20 ? 7 : 0);
    for (let i = 0; i < nl; i++) { const a = r() * TAU; lobes.push([cx + Math.cos(a) * rx * (0.55 + r() * 0.2), cy + Math.sin(a) * ry * (0.5 + r() * 0.2), rx * (0.38 + r() * 0.16), ry * (0.36 + r() * 0.16)]); }
    const gr = lin(g, cx - rx, cy - ry, cx + rx * 0.8, cy + ry, [[0, o.lit || '#8E9A5C'], [0.42, o.mid || '#5B6B3C'], [1, o.dark || '#2D3920']]);
    g.save(); g.beginPath(); for (const [x, y, a, b] of lobes) { g.moveTo(x + a, y); g.ellipse(x, y, a, b, 0, 0, TAU); }
    g.fillStyle = gr; g.fill(); g.clip();
    g.lineCap = 'round';
    const n = Math.min(260, Math.round(rx * ry * 0.05) + 4);
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, d = Math.sqrt(r()), x = cx + Math.cos(a) * d * rx, y = cy + Math.sin(a) * d * ry, side = (x - cx) / rx - (y - cy) / ry * 0.5;
      const tl = a + Math.PI / 2, l = Math.max(2, rx * 0.12) * (0.6 + r() * 0.6);
      g.strokeStyle = side < -0.1 ? `rgba(196,202,146,${0.35 + r() * 0.3})` : `rgba(28,36,20,${0.3 + r() * 0.3})`;
      g.lineWidth = Math.max(0.8, rx * 0.025);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(tl) * l, y + Math.sin(tl) * l); g.stroke();
    }
    g.restore();
  }
  // plaster ground: low-frequency wet/dry mottle, fine grain, pits, giornata seams (multiplied in post)
  const PLASTER = mk(W, H, (x) => {
    x.fillStyle = '#F2EBDD'; x.fillRect(0, 0, W, H);
    const r = M.rng(77);
    x.globalAlpha = 0.62;
    const lo = mk(48, 27, (y) => { for (let j = 0; j < 27; j++) for (let i = 0; i < 48; i++) { const v = r(); y.fillStyle = `rgba(${150 + v * 60},${130 + v * 55},${100 + v * 45},${0.18 + v * 0.1})`; y.fillRect(i, j, 1, 1); } });
    const mid = mk(192, 108, (y) => { for (let j = 0; j < 108; j++) for (let i = 0; i < 192; i++) { const v = r(); y.fillStyle = v < 0.5 ? `rgba(140,118,90,${v * 0.12})` : `rgba(255,252,240,${(v - 0.5) * 0.2})`; y.fillRect(i, j, 1, 1); } });
    x.imageSmoothingEnabled = true; x.drawImage(lo, 0, 0, W, H); x.drawImage(mid, 0, 0, W, H);
    for (let i = 0; i < 26000; i++) { x.fillStyle = r() < 0.5 ? `rgba(90,70,50,${0.05 + r() * 0.08})` : `rgba(255,252,242,${0.08 + r() * 0.12})`; x.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1 + r() * 1.2); }
    for (let i = 0; i < 1500; i++) { const px = r() * W, py = r() * H, s = 0.6 + r() * 1.8; ell(x, px, py, s, s, `rgba(80,62,45,${0.15 + r() * 0.2})`); ell(x, px + s * 0.7, py + s * 0.7, s * 0.55, s * 0.55, 'rgba(255,250,235,.35)'); }
    x.lineCap = 'round';
    for (const [ax, ay, bx, by] of [[0, 380, 1920, 330], [640, 0, 700, 1080], [1300, 0, 1250, 1080]]) {
      const P = []; for (let k = 0; k <= 24; k++) { const u = k / 24; P.push([ax + (bx - ax) * u + (r() - 0.5) * 10, ay + (by - ay) * u + (r() - 0.5) * 10]); }
      x.beginPath(); P.forEach((p, k) => k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.strokeStyle = 'rgba(90,70,50,.16)'; x.lineWidth = 1.5; x.stroke();
      x.beginPath(); P.forEach((p, k) => k ? x.lineTo(p[0] + 1.5, p[1] + 1.5) : x.moveTo(p[0] + 1.5, p[1] + 1.5)); x.strokeStyle = 'rgba(255,250,236,.4)'; x.lineWidth = 1.2; x.stroke();
    }
    x.globalAlpha = 1; x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(14,12,9,1)'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
  });

  // per-frame grain: sparse specks on a transparent canvas, shifted each frame (no per-pixel work)
  const GRAIN = mk(W + 64, H + 64, (x) => { const r = M.rng(55); for (let i = 0; i < 30000; i++) { x.fillStyle = r() < 0.5 ? `rgba(60,45,30,${0.05 + r() * 0.06})` : `rgba(255,252,240,${0.06 + r() * 0.08})`; x.fillRect(r() * (W + 64), r() * (H + 64), 1 + r(), 1 + r()); } });

  // ---------------- sky + flat cigar clouds ----------------
  const SKY = {
    day: mk(W, H, (x) => { x.fillStyle = lin(x, 0, 0, 0, H, [[0, '#A6C0D3'], [0.42, '#C3D5DD'], [0.62, '#E2E6DE'], [1, '#EEE8D8']]); x.fillRect(0, 0, W, H); }),
    warm: mk(W, H, (x) => { x.fillStyle = lin(x, 0, 0, 0, H, [[0, '#B4C7D1'], [0.4, '#D6DCD5'], [0.6, '#EDE1C9'], [1, '#F1DFC2']]); x.fillRect(0, 0, W, H); }),
  };
  SKY.day = fresco(SKY.day, 91, { n: 9000, sky: true }); SKY.warm = fresco(SKY.warm, 92, { n: 9000, sky: true });
  const CLOUD = [0, 1, 2].map((k) => mk(760, 150, (x) => {
    const r = M.rng(300 + k);
    x.filter = 'blur(5px)';
    ell(x, 380, 86, 300 - k * 40, 22, '#F7F5EE');
    for (let i = 0; i < 6; i++) ell(x, 160 + r() * 440, 72 + r() * 10, 50 + r() * 80, 14 + r() * 14, '#FBFAF4');
    x.globalCompositeOperation = 'source-atop';
    ell(x, 380, 104, 300, 12, 'rgba(150,166,182,.55)');
    x.filter = 'none'; x.globalCompositeOperation = 'source-over';
  }));
  function cloudSet(seed, yMin, yMax, n) {
    const r = M.rng(seed), out = [];
    for (let i = 0; i < n; i++) out.push({ s: i % 3, y: yMin + (yMax - yMin) * (i / Math.max(1, n - 1)) + (r() - 0.5) * 30, x0: r() * 2900, v: 9 + r() * 10, sc: 0.6 + r() * 0.7 });
    return out;
  }
  // clouds keep out of the text block: a cloud whose band meets [avoid] is moved above it (or below it while
  // still in the sky), otherwise it is not drawn. The text bay stays calm.
  function clouds(g, t, P, avoid) {
    const span = W + 1000, hz = P.vp[1] - 40;
    P.clouds.forEach((c, i) => {
      const x = (((c.x0 + t * c.v) % span) + span) % span - 600, hh = 34 * c.sc;
      let y = c.y;
      if (avoid && y + hh > avoid[0] && y - hh < avoid[1]) {
        const up = avoid[0] - hh - 14 - (i % 2) * 22, dn = avoid[1] + hh + 18 + (i % 2) * 26;
        if (up - hh > 40) y = up; else if (dn + hh < hz) y = dn; else return;
      }
      g.drawImage(CLOUD[c.s], x, y - 75 * c.sc, 760 * c.sc * 1.2, 150 * c.sc);
    });
  }

  // ---------------- plates (painted clean once, then through the fresco pass) ----------------
  const PL = {};

  // LOGGIA: a deep coffered loggia on the left (after the Flagellation), an open court with sky on the right
  (function () {
    const vx = 360, vy = 600, f = 900, pr = persp(vx, vy, f), FY = 0.53, CY = -0.62, XL = -1.4, XR = 0.4;
    const rows = [];
    const raw = mk(W, H, (g) => {
      // court pavement
      fpoly(g, [[640, 770], [W, 770], [W, H], [640, H]], '#B9714F');
      for (const yy of [784, 812, 852, 912, 1000]) { g.fillStyle = '#E6DDCB'; g.fillRect(700, yy, W - 700, 6 + (yy - 770) * 0.03); }
      for (let k = 0; k < 14; k++) { const bx = 700 + k * 190; line(g, vx + (bx - vx) * ((770 - vy) / (H - vy)), 770, bx + 300, H, 'rgba(232,224,206,.9)', 3); }
      // trees behind the wall
      const r = M.rng(11);
      for (let i = 0; i < 9; i++) { const cx = 860 + i * 92 + r() * 30, cy = 682 - r() * 18, rr = 30 + r() * 16; crown(g, cx, cy, rr * 1.1, rr * 0.8, 400 + i); }
      // the cypress stands right of the text bay, against the palace
      crown(g, 1676, 590, 22, 128, 420, { lobes: 0, lit: '#7A8850', mid: '#45552F', dark: '#25301B' });
      // low marble wall
      g.fillStyle = lin(g, 700, 0, W, 0, [[0, '#E9E1D0'], [1, '#C7BCA6']]); g.fillRect(700, 704, W - 700, 70);
      g.fillStyle = '#F1EBDD'; g.fillRect(700, 692, W - 700, 16); g.fillStyle = 'rgba(110,95,75,.35)'; g.fillRect(700, 708, W - 700, 3);
      for (let x = 760; x < W; x += 170) { g.strokeStyle = 'rgba(150,135,110,.5)'; g.lineWidth = 2; g.strokeRect(x, 720, 130, 42); }
      // brick palace at the right edge
      g.fillStyle = C.brick; g.fillRect(1712, 60, 220, 715);
      for (let y = 70; y < 770; y += 14) { g.fillStyle = 'rgba(120,55,38,.18)'; g.fillRect(1712, y, 220, 2); }
      for (let y = 60, k = 0; y < 770; y += 46, k++) { g.fillStyle = '#E9E1D0'; g.fillRect(1712, y, k % 2 ? 34 : 52, 40); }
      g.fillStyle = '#ECE5D5'; g.fillRect(1700, 40, 240, 30); g.fillStyle = '#C2795A'; g.fillRect(1700, 18, 240, 22);
      g.fillStyle = lin(g, 1712, 0, 1932, 0, [[0, 'rgba(255,240,220,.14)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(50,30,30,.22)']]); g.fillRect(1712, 60, 220, 715);
      for (const wy of [170, 430]) { g.fillStyle = '#EDE6D6'; g.fillRect(1786, wy - 10, 96, 180); g.fillStyle = '#3A2E2A'; g.beginPath(); g.moveTo(1798, wy + 160); g.lineTo(1798, wy + 40); g.arc(1834, wy + 40, 36, Math.PI, 0); g.lineTo(1870, wy + 160); g.closePath(); g.fill(); }
      // ---- interior (clipped to the loggia) ----
      g.save(); g.beginPath(); g.rect(0, 0, 690, H); g.clip();
      g.fillStyle = '#E2D9C6'; g.fillRect(0, 0, 690, H);
      // ceiling coffers
      const Zs = [0.75, 0.95, 1.2, 1.55, 2.0, 2.6, 3.4, 4.4, 5.0];
      const Xs = []; for (let i = 0; i <= 6; i++) Xs.push(XL + (XR - XL) * i / 6);
      fpoly(g, [pr(XL, CY, 0.6), pr(XR, CY, 0.6), pr(XR, CY, 5), pr(XL, CY, 5)], '#ECE5D6');
      for (let j = 0; j < Zs.length - 1; j++) for (let i = 0; i < 6; i++) {
        const a = 0.14, X0 = Xs[i] + (Xs[i + 1] - Xs[i]) * a, X1 = Xs[i + 1] - (Xs[i + 1] - Xs[i]) * a, Z0 = Zs[j] + (Zs[j + 1] - Zs[j]) * a, Z1 = Zs[j + 1] - (Zs[j + 1] - Zs[j]) * a;
        fpoly(g, [pr(X0, CY, Z0), pr(X1, CY, Z0), pr(X1, CY, Z1), pr(X0, CY, Z1)], j % 2 === i % 2 ? '#5C6B79' : '#687786');
        { const b = 0.2, xa = X0 + (X1 - X0) * b, xb = X1 - (X1 - X0) * b; // inner sides: the left bevel catches light, the right one is in shade
          fpoly(g, [pr(X0, CY, Z0), pr(xa, CY, Z0), pr(xa, CY, Z1), pr(X0, CY, Z1)], 'rgba(36,40,52,.32)');
          fpoly(g, [pr(xb, CY, Z0), pr(X1, CY, Z0), pr(X1, CY, Z1), pr(xb, CY, Z1)], 'rgba(230,224,206,.3)'); }
        const m = 0.3; fpoly(g, [pr(X0 + (X1 - X0) * m, CY, Z0 + (Z1 - Z0) * m), pr(X1 - (X1 - X0) * m, CY, Z0 + (Z1 - Z0) * m), pr(X1 - (X1 - X0) * m, CY, Z1 - (Z1 - Z0) * m), pr(X0 + (X1 - X0) * m, CY, Z1 - (Z1 - Z0) * m)], 'rgba(230,214,170,.55)');
      }
      // walls
      fpoly(g, [pr(XL, CY, 0.6), pr(XL, CY, 5), pr(XL, FY, 5), pr(XL, FY, 0.6)], '#CFC3AA');
      fpoly(g, [pr(XR, CY, 0.6), pr(XR, CY, 5), pr(XR, FY, 5), pr(XR, FY, 0.6)], '#ECE4D3');
      for (const z of [1.5, 2.5, 3.5, 4.5]) { const a = pr(XR, CY, z), b = pr(XR, FY, z), c = pr(XR, FY, z + 0.18); fpoly(g, [a, pr(XR, CY, z + 0.18), c, b], '#D9D0BC'); }
      const bw0 = pr(XL, CY, 5), bw1 = pr(XR, FY, 5);
      g.fillStyle = '#E7DFCF'; g.fillRect(bw0[0], bw0[1], bw1[0] - bw0[0], bw1[1] - bw0[1]);
      g.fillStyle = '#3B302B'; const dx0 = bw0[0] + (bw1[0] - bw0[0]) * 0.55; g.fillRect(dx0, bw0[1] + (bw1[1] - bw0[1]) * 0.35, (bw1[0] - bw0[0]) * 0.22, (bw1[1] - bw0[1]) * 0.65);
      g.fillStyle = '#8F6A3C'; g.fillRect(dx0 + 6, bw0[1] + (bw1[1] - bw0[1]) * 0.42, (bw1[0] - bw0[0]) * 0.22 - 12, (bw1[1] - bw0[1]) * 0.58);
      // floor chequer with a porphyry roundel
      const ZF = []; for (let z = 0.75; z <= 5.001; z += 0.25) ZF.push(z);
      const NX = 12;
      for (let j = 0; j < ZF.length - 1; j++) {
        for (let i = 0; i < NX; i++) {
          const X0 = XL + (XR - XL) * i / NX, X1 = XL + (XR - XL) * (i + 1) / NX;
          const band = j % 4 === 0 || i % 4 === 0;
          fpoly(g, [pr(X0, FY, ZF[j]), pr(X1, FY, ZF[j]), pr(X1, FY, ZF[j + 1]), pr(X0, FY, ZF[j + 1])], band ? '#B8694B' : ((i + j) % 2 ? '#ECE5D7' : '#3A332D'));
        }
        rows.push([pr(XL, FY, ZF[j]), pr(XR, FY, ZF[j]), pr(XR, FY, ZF[j + 1]), pr(XL, FY, ZF[j + 1])]);
      }
      const ring = []; for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; ring.push(pr(-0.5 + Math.cos(a) * 0.32, FY, 2.4 + Math.sin(a) * 0.32)); }
      fpoly(g, ring, C.porph);
      const ring2 = ring.map((p, k) => { const a = k / 40 * TAU; return pr(-0.5 + Math.cos(a) * 0.2, FY, 2.4 + Math.sin(a) * 0.2); }); fpoly(g, ring2, '#E8E0CF');
      // engaged columns on the left wall + one on the back wall carrying a gilt sphere
      for (const z of [4.3, 3.3, 2.3, 1.3]) { const tp = pr(XL + 0.12, CY, z), bt = pr(XL + 0.12, FY, z); column(g, tp[0], tp[1], bt[1], 0.13 * f / z); }
      { const tp = pr(-0.75, -0.1, 5), bt = pr(-0.75, FY, 5); column(g, tp[0], tp[1], bt[1], 0.12 * f / 5); const r0 = 0.07 * f / 5; ell(g, tp[0], tp[1] - r0, r0, r0, lin(g, tp[0] - r0, 0, tp[0] + r0, 0, [[0, '#F4D98E'], [1, '#9C7432']])); }
      g.restore();
      // the foreground column + architrave that divide the two spaces
      g.fillStyle = '#EAE3D3'; g.fillRect(0, 0, 750, 34); g.fillStyle = 'rgba(110,95,75,.35)'; g.fillRect(0, 34, 750, 4);
      column(g, 690, 38, 1078, 84);
    });
    PL.loggia = { fore: fresco(raw, 21), sky: 'day', box: [800, 150, 1610, 630], grow: [800, 110, 1610, 606], wide: [740, 1700], vp: [vx, vy], rows, clouds: cloudSet(31, 110, 560, 5) };
  })();

  // PIAZZA: a measured square in one-point perspective, palaces on both sides (the ideal-city order)
  (function () {
    const vx = 960, vy = 610, f = 900, pr = persp(vx, vy, f), FY = 0.62;
    const rows = [];
    const raw = mk(W, H, (g) => {
      // distant hills and town at the horizon
      g.beginPath(); g.moveTo(0, vy); for (let x = 0; x <= W; x += 40) g.lineTo(x, vy - 28 - 22 * Math.sin(x * 0.006) - 10 * Math.sin(x * 0.017 + 1)); g.lineTo(W, vy); g.closePath(); g.fillStyle = '#AEBB9F'; g.fill();
      const r = M.rng(5);
      for (let i = 0; i < 14; i++) { const x = 330 + i * 92 + r() * 30, w = 30 + r() * 40, h = 20 + r() * 40; g.fillStyle = '#E6DDCB'; g.fillRect(x, vy - h, w, h); g.fillStyle = '#C07A5C'; fpoly(g, [[x - 3, vy - h], [x + w + 3, vy - h], [x + w / 2, vy - h - 10]], '#C07A5C'); g.fillStyle = 'rgba(90,80,70,.4)'; g.fillRect(x + w * 0.6, vy - h, w * 0.4, h); }
      // floor: terracotta fields in a white-stone grid
      const NX = 18, X0 = -3.6, X1 = 3.6, ZF = []; for (let z = 0.55; z <= 9.01; z += 0.45) ZF.push(z);
      for (let j = 0; j < ZF.length - 1; j++) {
        for (let i = 0; i < NX; i++) {
          const a = X0 + (X1 - X0) * i / NX, b = X0 + (X1 - X0) * (i + 1) / NX, band = i % 3 === 0 || j % 3 === 0;
          fpoly(g, [pr(a, FY, ZF[j]), pr(b, FY, ZF[j]), pr(b, FY, ZF[j + 1]), pr(a, FY, ZF[j + 1])], band ? '#E9E2D2' : ((i + j) % 2 ? '#B66A4C' : '#AC6045'));
        }
        rows.push([pr(X0, FY, ZF[j]), pr(X1, FY, ZF[j]), pr(X1, FY, ZF[j + 1]), pr(X0, FY, ZF[j + 1])]);
      }
      // left palace: pale stone with an arcade
      const XLp = -2.25, top = -1.0;
      fpoly(g, [pr(XLp, top, 0.7), pr(XLp, top, 3.2), pr(XLp, FY, 3.2), pr(XLp, FY, 0.7)], '#E3D9C4');
      for (let z = 0.9; z < 3.1; z += 0.42) {
        const a = pr(XLp, -0.15, z), b = pr(XLp, -0.15, z + 0.26), c = pr(XLp, FY, z + 0.26), d = pr(XLp, FY, z);
        fpoly(g, [a, b, c, d], '#4A3F38');
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, rr = Math.abs(b[0] - a[0]) / 2;
        g.beginPath(); g.ellipse(mx, my, rr, rr * 1.2, 0, Math.PI, 0); g.fillStyle = '#4A3F38'; g.fill();
        const wa = pr(XLp, -0.75, z + 0.06), wb = pr(XLp, -0.42, z + 0.2); fpoly(g, [wa, [wb[0], wa[1] + (wb[1] - wa[1]) * 0.1], wb, [wa[0], wb[1]]], '#5B4E45');
      }
      fpoly(g, [pr(XLp, top, 0.7), pr(XLp, top, 3.2), pr(XLp, top + 0.08, 3.2), pr(XLp, top + 0.08, 0.7)], '#F2ECDF');
      { const a = pr(XLp, top, 0.7), b = pr(XLp, top, 3.2); fpoly(g, [a, b, pr(XLp, FY, 3.2), pr(XLp, FY, 0.7)], lin(g, a[0], 0, b[0], 0, [[0, 'rgba(60,56,72,.06)'], [1, 'rgba(60,56,72,.26)']])); }
      fpoly(g, [pr(XLp, -0.3, 0.7), pr(XLp, -0.3, 3.2), pr(XLp, -0.26, 3.2), pr(XLp, -0.26, 0.7)], '#CFC3AC');
      // right palace: brick with white pilasters and windows
      const XRp = 2.25;
      fpoly(g, [pr(XRp, top, 0.7), pr(XRp, top, 3.2), pr(XRp, FY, 3.2), pr(XRp, FY, 0.7)], C.brick);
      for (let z = 0.8; z < 3.2; z += 0.42) { fpoly(g, [pr(XRp, top, z), pr(XRp, top, z + 0.07), pr(XRp, FY, z + 0.07), pr(XRp, FY, z)], '#E9E1D0'); }
      for (let z = 0.95; z < 3.0; z += 0.42) for (const yy of [-0.7, 0.05]) { fpoly(g, [pr(XRp, yy, z + 0.08), pr(XRp, yy, z + 0.25), pr(XRp, yy + 0.32, z + 0.25), pr(XRp, yy + 0.32, z + 0.08)], '#3A2E2A'); }
      fpoly(g, [pr(XRp, top, 0.7), pr(XRp, top, 3.2), pr(XRp, top + 0.08, 3.2), pr(XRp, top + 0.08, 0.7)], '#EDE6D6');
      { const a = pr(XRp, top, 3.2), b = pr(XRp, top, 0.7); fpoly(g, [pr(XRp, top, 0.7), a, pr(XRp, FY, 3.2), pr(XRp, FY, 0.7)], lin(g, a[0], 0, b[0], 0, [[0, 'rgba(255,240,222,.2)'], [1, 'rgba(60,40,40,.12)']])); }
      // long shadows from the left light
      fpoly(g, [pr(XLp, FY, 0.7), pr(XLp, FY, 3.2), pr(XLp + 0.5, FY, 3.2), pr(XLp + 0.9, FY, 0.7)], 'rgba(60,50,60,.16)');
    });
    PL.piazza = { fore: fresco(raw, 22), sky: 'day', box: [470, 130, 1450, 540], grow: [470, 110, 1450, 590], vp: [vx, vy], rows, clouds: cloudSet(32, 100, 520, 5), pr, FY };
  })();

  // LAND: a clear Umbrian valley, a winding river that holds the sky, one pale tree at the golden section
  (function () {
    const raw = mk(W, H, (g) => {
      const r = M.rng(9);
      const ridge = (y0, amp, fr, ph, col) => { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 20) g.lineTo(x, y0 - amp * (0.6 * Math.sin(x * fr + ph) + 0.4 * Math.sin(x * fr * 2.3 + ph * 1.7))); g.lineTo(W, H); g.closePath(); g.fillStyle = lin(g, 0, y0 - amp, 0, y0 + 90, [[0, col], [1, 'rgba(70,80,45,.0)']]); g.fillStyle = col; g.fill();
        g.save(); g.clip(); g.fillStyle = lin(g, 0, y0 - amp, 0, y0 + 70, [[0, 'rgba(255,250,225,.22)'], [0.5, 'rgba(255,250,225,0)'], [1, 'rgba(50,60,30,.18)']]); g.fillRect(0, y0 - amp * 2, W, 200);
        for (let k = 0; k < 16; k++) { const fx = r() * W, fw = 80 + r() * 200, fy = y0 + 10 + r() * 50; g.fillStyle = r() < 0.5 ? 'rgba(196,170,104,.28)' : 'rgba(90,110,56,.28)'; fpoly(g, [[fx, fy], [fx + fw, fy - 8], [fx + fw + 30, fy + 14], [fx + 20, fy + 22]], g.fillStyle); }
        g.restore(); };
      ridge(612, 22, 0.004, 1, '#B6C3B4');
      ridge(642, 26, 0.0032, 2.4, '#A7B490');
      ridge(682, 30, 0.0026, 0.3, '#94A16E');
      // small round trees on the hills
      // small modelled trees set in rows along the field strips, smaller with distance
      for (const [y0, x0, x1, gap, s0, ph] of [[652, 120, 760, 46, 3.2, 1], [676, 1000, 1500, 52, 4, 2], [712, 220, 720, 60, 5.2, 3]]) {
        for (let x = x0, k = 0; x < x1; x += gap * (0.8 + r() * 0.4), k++) { const y = y0 + 8 * Math.sin(x * 0.004 + ph); line(g, x, y, x, y + s0 * 1.6, '#4A3E30', Math.max(1, s0 * 0.25)); crown(g, x, y - s0 * 0.2, s0, s0 * 1.15, 500 + k + ph * 50); }
      }
      ridge(760, 24, 0.0021, 4.1, '#86935A');
      g.fillStyle = lin(g, 0, 760, 0, H, [[0, '#7E8B50'], [1, '#626D3C']]); g.fillRect(0, 800, W, H - 800);
      ridge(800, 16, 0.003, 2, '#7A874C');
      // white road
      g.beginPath(); g.moveTo(1120, 700); g.bezierCurveTo(1300, 760, 1600, 800, 1920, 860); g.lineTo(1920, 880); g.bezierCurveTo(1600, 830, 1290, 780, 1110, 704); g.closePath(); g.fillStyle = '#E2D5B3'; g.fill();
      // river: holds the sky colour, widens toward us
      g.beginPath(); g.moveTo(880, 650);
      g.bezierCurveTo(960, 700, 700, 760, 760, 840); g.bezierCurveTo(820, 920, 520, 980, 560, H);
      g.lineTo(900, H); g.bezierCurveTo(860, 980, 1000, 920, 900, 840); g.bezierCurveTo(820, 770, 1010, 710, 905, 650); g.closePath();
      g.fillStyle = lin(g, 0, 650, 0, H, [[0, '#DDE4E0'], [1, '#B4C6CF']]); g.fill();
      g.strokeStyle = 'rgba(80,90,60,.5)'; g.lineWidth = 3; g.stroke();
      for (let i = 0; i < 260; i++) { const x = r() * W, y = 820 + r() * 260; g.fillStyle = r() < 0.5 ? 'rgba(170,180,110,.5)' : 'rgba(60,70,36,.4)'; g.fillRect(x, y, 2 + r() * 6, 1.5); }
      // the tree: pale trunk lit from the left, flat dark leaf crown
      const tx = 1610;
      g.fillStyle = lin(g, tx - 30, 0, tx + 30, 0, [[0, '#D8D1C0'], [0.3, '#F1ECDF'], [1, '#9C9585']]);
      g.beginPath(); g.moveTo(tx - 34, H); g.lineTo(tx - 20, 300); g.lineTo(tx + 18, 300); g.lineTo(tx + 34, H); g.closePath(); g.fill();
      line(g, tx - 4, 420, tx - 100, 310, '#BDB6A6', 12); line(g, tx + 6, 380, tx + 130, 250, '#9E9787', 10); line(g, tx, 330, tx - 60, 200, '#C9C2B2', 9);
      ell(g, tx + 40, 1060, 220, 18, 'rgba(50,60,30,.35)');
      for (let i = 0; i < 620; i++) { const a = r() * TAU, d = Math.sqrt(r()), x = tx + Math.cos(a) * d * 240, y = 220 + Math.sin(a) * d * 125; const s = 9 + r() * 12, lit = x < tx - 60 + Math.sin(a) * 40 && y < 260 && r() < 0.7; g.save(); g.translate(x, y); g.rotate(r() * TAU); ell(g, 0, 0, s, s * 0.5, lit ? '#6E7F47' : (r() < 0.5 ? '#3E4D2B' : '#4B5B33')); g.restore(); }
    });
    PL.land = { fore: fresco(raw, 23), sky: 'day', box: [140, 140, 1250, 580], grow: [140, 110, 1250, 640], wide: [110, 1360], vp: [900, 640], clouds: cloudSet(33, 110, 520, 6),
      live(g, t) { // glints run down the river and brighten on beats
        const b = M.pulse(t, M.A.beats, 6);
        for (let i = 0; i < 8; i++) { const u = M.fract(i / 8 + t * 0.03), y = 660 + u * 410, x = 880 - u * 220 + Math.sin(u * 9) * 60; g.fillStyle = `rgba(255,255,250,${0.35 + 0.4 * b})`; g.fillRect(x - 6 - u * 12, y, 12 + u * 24, 1.5 + u * 1.5); }
      } };
  })();

  // TOMB: painted pilasters frame a landscape; a marble chest across the front (after the Resurrection)
  (function () {
    const raw = mk(W, H, (g) => {
      const r = M.rng(14);
      g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 20) g.lineTo(x, 560 - 40 * Math.sin(x * 0.003 + 0.5) - 18 * Math.sin(x * 0.009)); g.lineTo(W, H); g.closePath(); g.fillStyle = '#A9B494'; g.fill();
      g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 20) g.lineTo(x, 620 - 26 * Math.sin(x * 0.004 + 2)); g.lineTo(W, H); g.closePath(); g.fillStyle = '#8D9A68'; g.fill();
      for (const [y0, x0, x1, gap, s0] of [[598, 240, 820, 58, 4.2], [626, 1080, 1480, 64, 5]]) for (let x = x0, k = 0; x < x1; x += gap * (0.8 + r() * 0.4), k++) { const y = y0 + 6 * Math.sin(x * 0.005); line(g, x, y, x, y + s0 * 1.7, '#4A3E30', 1.2); crown(g, x, y, s0, s0 * 1.15, 600 + k + y0); }
      g.fillStyle = '#7A7A4E'; g.fillRect(0, 650, W, 60);
      // bare trees on the left, leafy on the right
      const branch = (x, y, a, l, w, d) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; line(g, x, y, x2, y2, '#4B3D30', w); if (d > 0) { branch(x2, y2, a - 0.35 - r() * 0.2, l * 0.72, w * 0.66, d - 1); branch(x2, y2, a + 0.3 + r() * 0.2, l * 0.7, w * 0.66, d - 1); } };
      branch(300, 660, -Math.PI / 2 - 0.05, 170, 14, 6); branch(390, 660, -Math.PI / 2 + 0.08, 130, 10, 5);
      g.fillStyle = lin(g, 1672, 0, 1694, 0, [[0, '#8C7A62'], [1, '#3E3226']]); g.fillRect(1672, 500, 20, 160);
      line(g, 1682, 556, 1648, 500, '#5A4A3A', 7); line(g, 1684, 540, 1724, 484, '#4A3D30', 6);
      crown(g, 1700, 452, 96, 66, 640); crown(g, 1650, 500, 44, 30, 641);
      // the chest
      g.fillStyle = '#F0E8DA'; g.fillRect(250, 646, 1420, 16); g.fillStyle = '#E2D8C7'; g.fillRect(250, 662, 1420, 34);
      g.fillStyle = 'rgba(100,85,70,.35)'; g.fillRect(250, 696, 1420, 4);
      g.fillStyle = lin(g, 270, 700, 1650, 905, [[0, '#E6D9CA'], [0.5, '#D6C6B4'], [1, '#B9A692']]); g.fillRect(270, 700, 1380, 205);
      for (let i = 0; i < 3; i++) { // sunk panels: left + top inner edge in shade, right + bottom edge catching the light
        const x = 310 + i * 450, y = 724, w = 400, h = 156, b = 9;
        g.fillStyle = lin(g, x, 0, x + w, 0, [[0, 'rgba(214,196,182,.6)'], [1, 'rgba(176,156,140,.6)']]); g.fillRect(x, y, w, h);
        fpoly(g, [[x, y], [x + w, y], [x + w - b, y + b], [x + b, y + b]], 'rgba(96,78,64,.38)');
        fpoly(g, [[x, y], [x + b, y + b], [x + b, y + h - b], [x, y + h]], 'rgba(96,78,64,.3)');
        fpoly(g, [[x + w, y], [x + w, y + h], [x + w - b, y + h - b], [x + w - b, y + b]], 'rgba(255,250,238,.45)');
        fpoly(g, [[x, y + h], [x + w, y + h], [x + w - b, y + h - b], [x + b, y + h - b]], 'rgba(255,250,238,.35)');
      }
      g.fillStyle = lin(g, 1650, 0, 1700, 0, [[0, '#A8957F'], [1, '#8E7C68']]); fpoly(g, [[1650, 700], [1676, 690], [1676, 896], [1650, 905]], g.fillStyle);
      g.fillStyle = lin(g, 240, 0, 1680, 0, [[0, '#CDBEA9'], [1, '#A99A85']]); g.fillRect(240, 905, 1440, 34);
      g.fillStyle = '#8C8A62'; g.fillRect(0, 939, W, H - 939);
      // pilasters and entablature
      for (const px of [70, 1720]) {
        g.fillStyle = lin(g, px, 0, px + 130, 0, [[0, '#D3CAB6'], [0.25, '#F3EDDF'], [1, '#A49A86']]); g.fillRect(px, 130, 130, H - 130);
        for (let i = 1; i < 6; i++) line(g, px + i * 22, 150, px + i * 22, H, 'rgba(110,96,78,.3)', 3);
        g.fillStyle = '#EAE3D3'; g.fillRect(px - 16, 60, 162, 70);
        for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(px + 12 + i * 22, 112, 10, Math.PI, 0); g.strokeStyle = 'rgba(110,96,78,.4)'; g.lineWidth = 2; g.stroke(); }
      }
      g.fillStyle = '#E4DCCB'; g.fillRect(0, 0, W, 60); for (let x = 0; x < W; x += 28) { g.fillStyle = 'rgba(110,96,78,.3)'; g.fillRect(x, 44, 14, 12); }
      g.fillStyle = 'rgba(110,96,78,.4)'; g.fillRect(0, 58, W, 3);
    });
    PL.tomb = { fore: fresco(raw, 24), sky: 'day', box: [420, 150, 1480, 590], grow: [420, 110, 1480, 635], wide: [215, 1705], vp: [960, 560], clouds: cloudSet(34, 130, 470, 5) };
  })();

  // APSE: a coffered barrel vault and a shell conch with a hanging egg over a marble parapet (after the Brera altarpiece)
  (function () {
    const vx = 960, vy = 500;
    const raw = mk(W, H, (g) => {
      g.fillStyle = lin(g, 0, 0, W, 0, [[0, '#EEE6D6'], [1, '#C9BFAD']]); g.fillRect(0, 0, W, H);
      const Zs = [1, 1.18, 1.4, 1.68, 2.0, 2.4];
      const R0 = 720, ys0 = 470, ys = (Z) => vy + (ys0 - vy) / Z;
      for (let i = 0; i < Zs.length - 1; i++) {
        const za = Zs[i], zb = Zs[i + 1], ra = R0 / za, rb = R0 / zb, n = 9;
        for (let j = 0; j < n; j++) {
          const a0 = Math.PI + j / n * Math.PI, a1 = Math.PI + (j + 1) / n * Math.PI, m = 0.12;
          const A = (a, r, y) => [vx + Math.cos(a) * r, y + Math.sin(a) * r];
          const ai = a0 + (a1 - a0) * m, ao = a1 - (a1 - a0) * m, rI = ra - (ra - rb) * m, rO = rb + (ra - rb) * m;
          const yA = ys(za), yB = ys(zb);
          const lit = 0.5 + 0.5 * Math.cos((a0 + a1) / 2 - Math.PI * 1.25), dk = 1 - i * 0.08;
          const sh = (v) => Math.round(v * (0.62 + 0.38 * lit) * dk);
          fpoly(g, [A(ai, rI, yA), A(ao, rI, yA), A(ao, rO, yB), A(ai, rO, yB)], `rgb(${sh(112)},${sh(124)},${sh(136)})`);
          fpoly(g, [A(ai, rI, yA), A(ao, rI, yA), A(ao, rI - (rI - rO) * 0.18, yA + (yB - yA) * 0.18), A(ai, rI - (rI - rO) * 0.18, yA + (yB - yA) * 0.18)], 'rgba(30,34,44,.35)');
          const am = (ai + ao) / 2, rm = (rI + rO) / 2, ym = (yA + yB) / 2, cpt = A(am, rm, ym), rr = Math.abs(rI - rO) * 0.24;
          ell(g, cpt[0], cpt[1], rr, rr, `rgba(236,222,180,${0.55 + 0.35 * lit})`); ell(g, cpt[0] - rr * 0.2, cpt[1] - rr * 0.2, rr * 0.45, rr * 0.45, 'rgba(255,250,232,.7)');
        }
      }
      // the conch
      const zb = 2.4, rc = R0 / zb, yc = ys(zb);
      g.beginPath(); g.arc(vx, yc, rc, Math.PI, 0); g.closePath(); g.fillStyle = '#E6DECF'; g.fill();
      for (let k = 0; k < 14; k++) { const a0 = Math.PI + k / 14 * Math.PI, a1 = Math.PI + (k + 1) / 14 * Math.PI; g.beginPath(); g.moveTo(vx, yc + 10); g.arc(vx, yc, rc - 6, a0, a1); g.closePath(); g.fillStyle = k % 2 ? '#D3C9B6' : '#EDE6D8'; g.fill(); }
      g.beginPath(); g.arc(vx, yc, rc, Math.PI, 0); g.strokeStyle = '#F3EDE0'; g.lineWidth = 12; g.stroke();
      // side walls with porphyry and green inlays
      for (const s of [-1, 1]) { const x0 = s < 0 ? 240 : 1680; const x1 = vx + s * rc; fpoly(g, [[x0, ys0], [x1, yc], [x1, 520], [x0, 520]], '#DCD2C0'); }
      // front piers with pilasters
      for (const px of [0, 1680]) {
        g.fillStyle = '#E8E0D0'; g.fillRect(px, 0, 240, H);
        g.fillStyle = lin(g, px + 50, 0, px + 190, 0, [[0, '#D3CAB6'], [0.25, '#F4EEE1'], [1, '#A59B87']]); g.fillRect(px + 50, 0, 140, H);
        for (let i = 1; i < 6; i++) line(g, px + 50 + i * 23, 0, px + 50 + i * 23, H, 'rgba(110,96,78,.3)', 3);
      }
      // the parapet the words are cut into
      g.fillStyle = '#F2ECDF'; g.fillRect(180, 462, 1560, 22); g.fillStyle = 'rgba(100,86,70,.4)'; g.fillRect(180, 484, 1560, 4);
      g.fillStyle = lin(g, 0, 488, 0, 880, [[0, '#ECE5D7'], [1, '#DDD4C3']]); g.fillRect(200, 488, 1520, 392);
      g.strokeStyle = C.porph; g.lineWidth = 6; g.strokeRect(236, 512, 1448, 344);
      g.strokeStyle = 'rgba(126,46,34,.5)'; g.lineWidth = 2; g.strokeRect(250, 526, 1420, 316);
      g.fillStyle = '#4F6B57'; g.fillRect(210, 520, 18, 330); g.fillRect(1692, 520, 18, 330);
      g.fillStyle = '#C7BBA4'; g.fillRect(160, 880, 1600, 40); g.fillStyle = '#B0A38B'; g.fillRect(120, 920, 1680, H - 920);
      for (let x = 120; x < 1800; x += 120) { g.fillStyle = 'rgba(70,58,46,.18)'; g.fillRect(x, 920, 3, H - 920); }
    });
    PL.apse = { fore: fresco(raw, 25), sky: null, box: [290, 540, 1630, 830], grow: [290, 530, 1630, 850], wide: [255, 1665], vp: [vx, 520],
      live(g, t, o) { // the egg hangs on its chain; it swings a little on downbeats
        const [n, last] = downsIn(o.t0 || 0, t), sgn = n % 2 ? 1 : -1;
        const a = n ? sgn * 0.05 * Math.exp(-(t - last) * 2.2) * Math.cos((t - last) * 7) : 0;
        const ax = 960, ay = 205, L = 190, ex = ax + Math.sin(a) * L, ey = ay + Math.cos(a) * L;
        line(g, ax, ay, ex, ey - 26, '#6E6250', 2);
        ell(g, ex, ey, 21, 27, lin(g, ex - 21, ey - 27, ex + 21, ey + 27, [[0, '#FFFDF6'], [0.5, '#EDE6D6'], [1, '#A99F8E']]));
      } };
  })();

  // NIGHT: the dream - a pavilion lit from above-left in a dark lapis night (after the Arezzo nocturne)
  (function () {
    const raw = mk(W, H, (g) => {
      g.fillStyle = lin(g, 0, 0, 0, 780, [[0, '#16223B'], [0.7, '#253553'], [1, '#34425A']]); g.fillRect(0, 0, W, 780);
      g.fillStyle = lin(g, 0, 760, 0, H, [[0, '#2E3528'], [1, '#1F241A']]); g.fillRect(0, 760, W, H - 760);
      const r = M.rng(4);
      for (let i = 0; i < 6; i++) { const x = 120 + i * 170 + r() * 40, s = 40 + r() * 30; fpoly(g, [[x - s, 770], [x, 770 - s * 1.2], [x + s, 770]], '#1B2232'); }
      // pavilion
      const ax = 1470, ay = 170, rx = 300, by = 440;
      g.fillStyle = lin(g, ax - rx, 0, ax + rx, 0, [[0, '#EEE4D0'], [0.45, '#D9CDB5'], [1, '#7D7260']]);
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + rx, by); g.ellipse(ax, by, rx, 40, 0, 0, Math.PI); g.closePath(); g.fill();
      for (let k = -4; k <= 4; k++) line(g, ax, ay, ax + k * rx / 4.4, by + 36 - Math.abs(k) * 5, 'rgba(90,76,60,.35)', 2);
      g.fillStyle = lin(g, ax - rx, 0, ax + rx, 0, [[0, '#E9DDC6'], [0.5, '#C8BAA1'], [1, '#6E6352']]); g.fillRect(ax - rx + 10, by, rx * 2 - 20, 450);
      g.fillStyle = '#B03A2A'; g.fillRect(ax - rx + 10, by, rx * 2 - 20, 22);
      fpoly(g, [[ax - 70, by + 20], [ax + 60, by + 20], [ax + 130, 890], [ax - 150, 890]], '#1C1714');
      fpoly(g, [[ax - 70, by + 20], [ax - 10, by + 20], [ax - 150, 890], [ax - 200, 890]], '#E2D5BC');
      ell(g, ax, ay - 8, 12, 12, '#D9B567');
      g.fillStyle = 'rgba(20,24,18,.5)'; g.beginPath(); g.ellipse(ax + 60, 892, rx * 1.1, 30, 0, 0, TAU); g.fill();
    });
    PL.night = { fore: fresco(raw, 26, { n: 4000, calm: true }), sky: null, night: true, box: [140, 170, 1120, 700], grow: [140, 110, 1120, 745], wide: [110, 1160], vp: [1470, 600],
      live(g, t) { // the lamp-lit left face of the pavilion breathes on downbeats (the night itself stays flat and even)
        const d = M.pulse(t, M.A.downbeats, 3.5), ax = 1470, rx = 300;
        g.save(); g.beginPath(); g.moveTo(ax, 170); g.lineTo(ax - rx, 440); g.lineTo(ax - rx + 10, 890); g.lineTo(ax - 40, 890); g.lineTo(ax - 40, 440); g.closePath(); g.clip();
        g.fillStyle = `rgba(255,246,222,${0.04 + 0.12 * d})`; g.fillRect(ax - rx, 160, rx, 740); g.restore();
      } };
  })();

  const SECT = { verse: ['land', 'loggia', 'tomb'], pre: ['loggia', 'piazza'], chorus: ['apse', 'piazza', 'apse', 'loggia'], call: ['piazza'], bridge: ['night'], outro: ['land', 'tomb'] };
  const SIZES = { verse: [132, 124, 116, 110], pre: [140, 130, 120, 110], chorus: [168, 156, 144, 132, 120, 110], call: [176, 160, 140, 120, 110], bridge: [132, 122, 110], outro: [150, 136, 124, 110] };

  // ---------------- scene compositing ----------------
  function scene(g, key, mirror, t, o = {}) {
    const P = PL[key];
    g.save();
    if (mirror) { g.translate(W, 0); g.scale(-1, 1); }
    const z = o.zoom || 1;
    if (P.sky) g.drawImage(SKY[o.sky || P.sky], 0, 0); // a vertical gradient: drawn unscaled, it looks the same
    if (z !== 1) { g.translate(P.vp[0], P.vp[1]); g.scale(z, z); g.translate(-P.vp[0], -P.vp[1]); }
    if (P.sky) clouds(g, t, P, o.avoid && o.avoid.map((v) => P.vp[1] + (v - P.vp[1]) / z));
    g.drawImage(P.fore, 0, 0);
    if (P.live) P.live(g, t, o);
    if (P.rows && o.t0 != null) { // the floor is counted row by row on beats, toward the vanishing point
      const [n, last] = beatsIn(o.t0, t);
      if (n > 0) { const k = (n - 1) % P.rows.length, a = 0.1 + 0.22 * Math.exp(-(t - last) * 5) * (o.hard ? 1.4 : 1); fpoly(g, P.rows[k], `rgba(255,248,228,${a})`); }
    }
    if (o.rings && P.pr) { // call: inlaid rings on the square, one ring per beat
      const [n] = beatsIn(o.t0, t);
      for (let k = 1; k <= 5; k++) { const pts = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; pts.push(P.pr(Math.cos(a) * k * 0.32, P.FY, 2.1 + Math.sin(a) * k * 0.32)); } poly(g, pts); g.strokeStyle = k <= (n % 6) ? C.porph : 'rgba(126,46,34,.25)'; g.lineWidth = 7; g.stroke(); }
    }
    g.restore();
  }
  function boxOf(key, mirror) { const b = PL[key].box; return mirror ? [W - b[2], b[1], W - b[0], b[3]] : b.slice(); }

  // giornata seam: a fresh patch of plaster laid in from the left along an irregular edge
  const SEAM = (() => { const r = M.rng(808), o = []; for (let y = 0; y <= H; y += 60) o.push((r() - 0.5) * 70); return o; })();
  function seamPath(g, p) {
    const ex = -120 + p * (W + 240);
    g.beginPath(); g.moveTo(-10, -10);
    SEAM.forEach((d, i) => g.lineTo(ex + d, i * 60 - (i === 0 ? 10 : 0)));
    g.lineTo(-10, H + 10); g.closePath();
    return ex;
  }
  function seamEdge(g, p) {
    const ex = -120 + p * (W + 240);
    g.beginPath(); SEAM.forEach((d, i) => i ? g.lineTo(ex + d, i * 60) : g.moveTo(ex + d, 0));
    g.strokeStyle = 'rgba(90,70,50,.45)'; g.lineWidth = 3; g.stroke();
    g.beginPath(); SEAM.forEach((d, i) => i ? g.lineTo(ex + d + 3, i * 60) : g.moveTo(ex + d + 3, 0));
    g.strokeStyle = 'rgba(255,250,236,.6)'; g.lineWidth = 2; g.stroke();
  }
  // draw `fresh` over `old` through the seam at progress p (0..1); old may be null (bare intonaco)
  // VIS: while a giornata is half laid, which side is being painted and where the seam is; text entirely on the
  // covered side is skipped (it would be invisible anyway).
  let VIS = null;
  function lay(g, p, old, fresh) {
    if (p >= 1) { fresh(); return; }
    const ex = -120 + Math.max(0, p) * (W + 240), prev = VIS;
    if (old) { if (p > 0) VIS = { side: 'old', ex }; old(); VIS = prev; } else { g.fillStyle = C.plaster; g.fillRect(0, 0, W, H); }
    if (p <= 0) return;
    VIS = { side: 'fresh', ex };
    g.save(); seamPath(g, p); g.clip(); fresh(); g.restore();
    VIS = prev;
    seamEdge(g, p);
  }
  function TX(g, str, x, y, o) {
    if (VIS) {
      const w = M.measure(g, str, o), l = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
      if (VIS.side === 'fresh' ? l > VIS.ex + 40 : l + w < VIS.ex - 40) return w;
    }
    return M.text(g, str, x, y, o);
  }
  const WIPE = 0.32;
  // the previous main cue, drawn as it stood at its end, is the old plaster the new giornata is laid over
  function prevOld(g, cue, c) {
    if (c.inner) return null;
    const pc = MAIN[MAIN.indexOf(cue) - 1];
    if (!pc) return () => { const tf = finT(cue); g.save(); window.STYLE.cues[cue.type](g, cue, { ...c, t: tf, lt: tf - cue.t0, dur: cue.t1 - cue.t0, u: 1, inner: true }); g.restore(); };
    if (!window.STYLE.cues[pc.type]) return null;
    return () => { g.save(); window.STYLE.cues[pc.type](g, pc, { ...c, lt: c.t - pc.t0, dur: pc.t1 - pc.t0, u: 1, inner: true }); g.restore(); };
  }
  const P_ = (c, v) => (c.inner ? 1 : v);
  // a moment at which a cue stands finished (its first line, for a lyric): what is shown before the film's first cue
  function finT(cue) {
    if (cue.type === 'lyric' && cue.lines && cue.lines.length) { const l0 = cue.lines[0], l1 = cue.lines[1]; return Math.max(cue.t0, Math.min(l0.t1, l1 ? l1.t0 - WIPE : cue.t1) - 0.01); }
    return cue.t1 - 0.01;
  }

  // ---------------- inscribed type ----------------
  const LAY = new Map();
  // Sizes are tried in the plate's text bay first (the tuned look). Text that does not fit there may run past the
  // bay vertically within the safe area [grow] at the smallest tuned size; then smaller (still readable) sizes; and
  // last a full-width bay for words too long for the plate's bay. Text stays centred on the bay, clamped to [grow].
  function layout(g, id, words, box, sizes, grow, wide) {
    if (LAY.has(id)) return LAY.get(id);
    const G = grow || [box[0], 110, box[2], 965], WIDE = [(wide || [110])[0], G[1], (wide || [0, 1810])[1], G[3]]; // WIDE: full width, same calm rows
    const smin = Math.min(...sizes), FB = [100, 92, 84, 78, 72].filter((s) => s < smin);
    const try1 = (s, bx) => {
      const bw = bx[2] - bx[0], bh = bx[3] - bx[1];
      const o = { size: s, family: CG, weight: 700, tracking: 0.03, maxW: bw, lineH: 1.04, align: 'center' };
      const L = M.layoutWords(g, words, o);
      const wmax = Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x));
      const hh = (L.rows - 1) * s * 1.04 + s * 0.66;
      return { L, s, hh, rows: L.rows, bx, ok: hh <= bh && wmax <= bw + 1 };
    };
    let best = null;
    for (const [list, bx] of [[sizes, box], [[smin], G], [FB, G], [[smin, ...FB], WIDE]]) {
      for (const s of list) { best = try1(s, bx); if (best.ok) break; }
      if (best.ok) break;
    }
    best.cx = (best.bx[0] + best.bx[2]) / 2;
    let top = (box[1] + box[3]) / 2 - best.hh / 2;
    const bot = () => top + best.hh + best.s * 0.22;
    if (bot() > G[3]) top -= bot() - G[3];
    if (top < G[1]) top = G[1];
    best.by = top + best.s * 0.66;
    LAY.set(id, best); return best;
  }
  // one word: sinopia underdrawing until its time, then filled left to right in tempera
  function word(g, str, x, y, s, p, o) {
    const st = { size: s, family: CG, weight: 700, tracking: 0.03 };
    const ww = M.measure(g, str, st);
    if (p < 1) {
      g.save(); g.globalAlpha = o.night ? 0.6 : 0.5;
      TX(g, str, x, y, { ...st, noFill: true, stroke: o.night ? '#C98466' : C.sinopia, lineWidth: Math.max(1.2, s * 0.012) });
      g.restore();
    }
    if (p > 0) {
      g.save(); g.beginPath(); g.rect(x - 6, y - s, (ww + 12) * p, s * 1.3); g.clip();
      if (!o.night) TX(g, str, x + 1.5, y + 2, { ...st, color: 'rgba(255,250,236,.55)' });
      TX(g, str, x, y, { ...st, color: o.hero ? (o.night ? C.heroN : C.hero) : (o.night ? C.ivory : C.ink) });
      g.restore();
    }
    return ww;
  }
  // ruled guide lines (baseline + cap line), drawn on at the line's entrance
  function guides(g, T, t0, t, night) {
    const p = M.e(t, t0, t0 + 0.4, M.ease.outQuint); if (p <= 0) return;
    const byRow = {};
    for (const w of T.L) { const r = byRow[w.row] || (byRow[w.row] = [1e9, -1e9]); r[0] = Math.min(r[0], w.x); r[1] = Math.max(r[1], w.x + w.width); }
    g.save(); g.strokeStyle = night ? 'rgba(201,132,102,.45)' : 'rgba(168,90,60,.38)'; g.lineWidth = 1.5;
    for (const k in byRow) {
      const [a, b] = byRow[k], y = T.by + k * T.s * 1.04, x0 = T.cx + a - 30, x1 = T.cx + b + 30, xe = x0 + (x1 - x0) * p;
      g.beginPath(); g.moveTo(x0, y + 8); g.lineTo(xe, y + 8); g.moveTo(x0, y - T.s * 0.66 - 8); g.lineTo(xe, y - T.s * 0.66 - 8); g.stroke();
    }
    g.restore();
  }
  function drawWords(g, T, t, o = {}) {
    for (const w of T.L) {
      const p = o.full ? 1 : M.e(t, w.s - 0.07, w.s + 0.15, M.ease.outQuint);
      word(g, w.w, T.cx + w.x, T.by + w.y, T.s, p, { hero: !o.plain && M.hero(w.w), night: o.night });
    }
  }
  // centred small type is kept inside the safe area: it shrinks a little, then wraps, and its centre is clamped
  function fitLines(g, str, s, st, maxW) {
    let w = M.measure(g, str, { ...st, size: s });
    if (w > maxW) { s = Math.max(Math.round(s * 0.8), Math.floor(s * maxW / w)); w = M.measure(g, str, { ...st, size: s }); }
    return { s, lines: w > maxW ? M.wrap(g, str, maxW, { ...st, size: s }) : [str] };
  }
  function centred(g, str, x, y, s, st, o) {
    const F = fitLines(g, str, s, st, o.maxW || 1700), dy = (o.up ? -(F.lines.length - 1) : 0) * F.s * 1.2;
    F.lines.forEach((ln, i) => {
      const w = M.measure(g, ln, { ...st, size: F.s }), cx = Math.max(110 + w / 2, Math.min(1810 - w / 2, x));
      TX(g, ln, cx, y + dy + i * F.s * 1.2, { ...st, size: F.s, align: 'center', color: o.color || C.ink });
    });
    return F.lines.length;
  }
  function small(g, str, x, y, s, o = {}) {
    return centred(g, String(str).toUpperCase(), x, y, s, { family: CG, weight: 700, tracking: o.tr ?? 0.2 }, o);
  }
  function italic(g, str, x, y, s, o = {}) {
    return centred(g, String(str), x, y, s, { family: CG, weight: 600, style: 'italic' }, o);
  }
  function clipReveal(g, x0, x1, p, fn) { if (p <= 0) return; g.save(); g.beginPath(); g.rect(x0, 0, (x1 - x0) * p, H); g.clip(); fn(); g.restore(); }

  // ---------------- cue drawing ----------------
  function lyricLine(g, cue, i, t, LIST, sec) {
    const n = LIST.length, key = LIST[i % n], mirror = false, pass = Math.floor(i / n) % 2; // never mirrored: the light always comes from the left
    const line_ = cue.lines[i];
    let words = (line_.words && line_.words.length ? line_.words : String(line_.text).split(/\s+/).map((w, k) => ({ w, s: line_.t0 + k * 0.2 }))).map((w) => ({ ...w, w: w.w.toUpperCase() }));
    if (String(line_.text).length >= 50 && words.length > 1) { // a long line is inscribed within its first second (at most 40% of its time), so it is read whole
      const a = words[0].s, z = words[words.length - 1].s, lim = Math.min(1.0, Math.max(0.6, (line_.t1 - line_.t0) * 0.4));
      if (z - a > lim) words = words.map((w) => ({ ...w, s: a + (w.s - a) * lim / (z - a) }));
    }
    const box = boxOf(key, mirror);
    const T = layout(g, cue.t0 + ':' + i, words, box, SIZES[sec] || SIZES.verse, PL[key].grow, PL[key].wide);
    const t0 = Math.max(cue.t0, line_.t0 - WIPE);
    let zoom = pass ? 1.035 : 1;
    if (sec === 'chorus' || sec === 'call') { const [k, last] = downsIn(t0, t); if (k) zoom = (pass ? 1.035 : 1) + 0.016 * (Math.min(k, 6) - 1 + M.e(t, last, last + 0.45, M.ease.outQuint)); }
    const avoid = [T.by - T.s * 0.66 - 24, T.by + (T.rows - 1) * T.s * 1.04 + T.s * 0.2 + 24];
    scene(g, key, mirror, t, { t0, zoom, avoid, hard: sec === 'chorus', rings: sec === 'call', sky: sec === 'outro' ? 'warm' : null });
    const night = !!PL[key].night;
    guides(g, T, t0, t, night);
    drawWords(g, T, t, { night });
  }
  function lyric(g, cue, c) {
    const t = c.t, sec = cue.section || 'verse', LIST = SECT[sec] || SECT.verse;
    let k = 0; cue.lines.forEach((l, i) => { if (l.t0 - WIPE <= t) k = i; });
    const start = k === 0 ? cue.t0 : cue.lines[k].t0 - WIPE;
    const p = P_(c, M.e(t, start, start + WIPE, M.ease.inOutCubic));
    lay(g, p, k > 0 ? () => lyricLine(g, cue, k - 1, t, LIST, sec) : prevOld(g, cue, c), () => lyricLine(g, cue, k, t, LIST, sec));
  }

  function tablet(g, x0, y0, x1, y1, p, o = {}) {
    if (p <= 0) return;
    const cy = (y0 + y1) / 2, hh = (y1 - y0) / 2 * p;
    g.save(); g.beginPath(); g.rect(x0 - 20, cy - hh - 20, x1 - x0 + 40, hh * 2 + 40); g.clip();
    g.fillStyle = 'rgba(60,48,40,.22)'; g.fillRect(x0 + 14, y0 + 16, x1 - x0, y1 - y0);
    g.fillStyle = lin(g, x0, y0, x1, y1, [[0, '#F3EDE1'], [1, '#E0D7C6']]); g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = o.active === false ? C.slate : C.porph; g.lineWidth = o.active === false ? 4 : 7; g.strokeRect(x0 + 16, y0 + 16, x1 - x0 - 32, y1 - y0 - 32);
    g.strokeStyle = 'rgba(126,46,34,.4)'; g.lineWidth = 1.5; g.strokeRect(x0 + 28, y0 + 28, x1 - x0 - 56, y1 - y0 - 56);
    g.fillStyle = 'rgba(255,252,244,.8)'; g.fillRect(x0, y0, x1 - x0, 4);
    g.restore();
  }
  function incise(g, str, x, y, s, p, o = {}) { // centred inscription that fills in left to right
    const st = { size: s, family: CG, weight: 700, tracking: o.tr ?? 0.03, align: 'center' };
    const w = M.measure(g, str, st);
    if (p < 1) { g.save(); g.globalAlpha = 0.5; TX(g, str, x, y, { ...st, noFill: true, stroke: C.sinopia, lineWidth: Math.max(1.2, s * 0.012) }); g.restore(); }
    clipReveal(g, x - w / 2 - 8, x + w / 2 + 8, p, () => { TX(g, str, x + 1.5, y + 2, { ...st, color: 'rgba(255,250,236,.55)' }); TX(g, str, x, y, { ...st, color: o.color || C.ink }); });
    return w;
  }

  function fact(g, cue, c) {
    const t = c.t, lt = c.lt, idx = MAIN.filter((m) => m.type === 'fact').indexOf(cue);
    const key = idx % 2 ? 'loggia' : 'piazza', mirror = false;
    const fresh = () => {
      scene(g, key, mirror, t, { t0: cue.t0 });
      const box = boxOf(key, mirror), cx = (box[0] + box[2]) / 2;
      const bigS = Math.min(230, M.fit(g, cue.big, Math.min(1100, box[2] - box[0] + 120), { family: CG, weight: 700, tracking: 0.03 }, 110, 230));
      const bigW = M.measure(g, cue.big, { size: bigS, family: CG, weight: 700, tracking: 0.03 });
      const labS = 54, LF = cue.label ? fitLines(g, cue.label, labS, { family: CG, weight: 600, style: 'italic' }, 1400) : { s: labS, lines: [] };
      const labW = LF.lines.length ? Math.max(...LF.lines.map((ln) => M.measure(g, ln, { size: LF.s, family: CG, weight: 600, style: 'italic' }))) : 0;
      const labX = Math.max(0, LF.lines.length - 1) * LF.s * 1.2;
      const desc = /[0-9]/.test(cue.big) ? Math.round(bigS * 0.2) : 0; // Cormorant's old-style figures (3, 4, 5, 7, 9) hang below the line
      const tw = Math.min(1720, Math.max(bigW, labW, 560) + 160), th = bigS * 0.8 + 226 + desc + labX + (cue.note ? 48 : 0) - (cue.kicker ? 0 : 40) - (cue.label ? 0 : 60);
      const ty0 = Math.max(150, (box[1] + box[3]) / 2 - th / 2 + 40), x0 = Math.max(100, cx - tw / 2), x1 = x0 + tw;
      tablet(g, x0, ty0, x1, ty0 + th, M.e(lt, 0.18, 0.5, M.ease.outQuint));
      if (cue.kicker) clipReveal(g, x0, x1, M.e(lt, 0.3, 0.7, M.ease.outQuint), () => small(g, cue.kicker, cx, ty0 + 70, 32));
      const by = ty0 + (cue.kicker ? 92 : 52) + bigS * 0.72;
      if (lt > 0.4) incise(g, cue.big, cx, by, bigS, M.e(lt, 0.45, 0.95, M.ease.outQuint), { color: String(cue.big).split(/\s+/).some((w) => M.hero(w)) ? C.hero : C.ink });
      if (cue.label && lt > 0.8) clipReveal(g, x0, x1, M.e(lt, 0.85, 1.25, M.ease.outQuint), () => italic(g, cue.label, cx, by + desc + 70, labS, { maxW: 1400 }));
      if (cue.note && lt > 1.0) clipReveal(g, x0, x1, M.e(lt, 1.05, 1.45, M.ease.outQuint), () => small(g, cue.note, cx, by + desc + labX + (cue.label ? 126 : 50), 30, { tr: 0.14, maxW: tw - 120 }));
    };
    lay(g, P_(c, M.e(lt, 0, WIPE, M.ease.inOutCubic)), prevOld(g, cue, c), fresh);
  }

  function facts(g, cue, c) {
    const t = c.t, lt = c.lt;
    const fresh = () => {
      scene(g, 'piazza', false, t, { t0: cue.t0, hard: true });
      if (cue.kicker) clipReveal(g, 600, 1320, M.e(lt, 0.15, 0.5, M.ease.outQuint), () => { g.fillStyle = 'rgba(242,236,224,.92)'; g.fillRect(700, 120, 520, 66); small(g, cue.kicker, 960, 165, 34); });
      const n = cue.items.length, top = cue.kicker ? 220 : 160;
      let cells = [[200, 220, 940, 520], [980, 220, 1720, 520], [200, 555, 940, 855], [980, 555, 1720, 855]];
      if (n > 4) { // three columns, as many rows as needed, in the same field
        const cols = 3, rows = Math.ceil(Math.min(n, 9) / cols), gap = 30, cw = (1600 - gap * (cols - 1)) / cols, ch = (900 - top - gap * (rows - 1)) / rows;
        cells = []; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) cells.push([160 + k * (cw + gap), top + r * (ch + gap), 160 + k * (cw + gap) + cw, top + r * (ch + gap) + ch]);
      } else if (!cue.kicker) cells = cells.map(([a, b, c, d]) => [a, b - 30, c, d - 30]);
      let cur = -1; cue.items.forEach((it, i) => { if (t >= it.t - 0.08) cur = i; });
      const gap = n > 1 ? (cue.items[n - 1].t - cue.items[0].t) / (n - 1) : 1, rapid = gap < 0.7; // rapid facts: all tablets are laid at once, the current one is marked
      const at = (it, i) => (rapid ? cue.t0 + 0.12 + i * 0.16 : it.t - 0.08);
      cue.items.forEach((it, i) => {
        const [x0, y0, x1, y1] = cells[i % cells.length], st = at(it, i); if (t < st) return;
        if (cue.items.slice(i + 1).some((jt, j) => (i + 1 + j) % cells.length === i % cells.length && t >= at(jt, i + 1 + j))) return; // a later fact took this tablet
        tablet(g, x0, y0, x1, y1, M.e(t, st, st + 0.18, M.ease.outQuint), { active: i === cur });
        const cx = (x0 + x1) / 2, ch = y1 - y0;
        if (n <= 4) {
          const s = Math.min(130, M.fit(g, it.big, x1 - x0 - 120, { family: CG, weight: 700, tracking: 0.03 }, 60, 130));
          incise(g, it.big, cx, y0 + 110 + s * 0.62, s, M.e(t, st + 0.08, st + 0.36, M.ease.outQuint));
          if (it.label) clipReveal(g, x0, x1, M.e(t, st + 0.22, st + 0.48, M.ease.outQuint), () => italic(g, it.label, cx, y1 - 46, 54, { maxW: x1 - x0 - 80, up: true }));
        } else {
          const s = Math.min(110, ch * 0.4, M.fit(g, it.big, x1 - x0 - 100, { family: CG, weight: 700, tracking: 0.03 }, 48, 110)), ls = Math.round(Math.min(52, ch * 0.17));
          incise(g, it.big, cx, y0 + ch * (it.label ? 0.42 : 0.5) + s * 0.3, s, M.e(t, st + 0.08, st + 0.36, M.ease.outQuint));
          if (it.label) clipReveal(g, x0, x1, M.e(t, st + 0.22, st + 0.48, M.ease.outQuint), () => italic(g, it.label, cx, y1 - ch * 0.15, ls, { maxW: x1 - x0 - 70, up: true }));
        }
      });
    };
    lay(g, P_(c, M.e(lt, 0, WIPE, M.ease.inOutCubic)), prevOld(g, cue, c), fresh);
  }

  function title(g, cue, c) {
    const t = c.t, lt = c.lt, first = cue.t0 === 0;
    const key = first ? 'land' : 'loggia';
    const fresh = () => {
      const box = boxOf(key, false), cx = (box[0] + box[2]) / 2;
      const words = String(cue.text).toUpperCase().split(/\s+/).map((w, i) => ({ w, s: cue.t0 + 0.35 + i * 0.32 }));
      const T = layout(g, 'title' + cue.t0, words, [box[0], box[1] + 90, box[2], box[3] - 90], [200, 184, 168, 152, 140, 128], [box[0], Math.max(PL[key].grow[1], cue.kicker ? 190 : 110), box[2], Math.min(PL[key].grow[3] + 60, cue.sub ? 880 : 965)], PL[key].wide);
      scene(g, key, false, t, { t0: cue.t0, avoid: [T.by - T.s * 0.66 - 110, T.by + (T.rows - 1) * T.s * 1.04 + 110] });
      if (cue.kicker) { const p = first ? 1 : M.e(lt, 0.2, 0.55, M.ease.outQuint); clipReveal(g, box[0], box[2], p, () => small(g, cue.kicker, cx, T.by - T.s * 0.66 - 50, 34)); }
      guides(g, T, first ? -1 : cue.t0 + 0.1, t, false);
      drawWords(g, T, t, { plain: true, full: first });
      if (cue.sub) clipReveal(g, box[0] - 40, box[2] + 40, first ? 1 : M.e(lt, 1.3, 1.8, M.ease.outQuint), () => italic(g, cue.sub, cx, T.by + (T.rows - 1) * T.s * 1.04 + 80, 42));
    };
    if (first) fresh(); else lay(g, P_(c, M.e(lt, 0, WIPE, M.ease.inOutCubic)), prevOld(g, cue, c), fresh);
  }

  function cta(g, cue, c) {
    const t = c.t, lt = c.lt;
    const fresh = () => {
      const zoom = 1 + 0.04 * M.e(lt, 0, 14, M.ease.inOutSine);
      scene(g, 'tomb', false, t, { t0: cue.t0, zoom, sky: 'warm' });
      const box = PL.tomb.box, cx = 960;
      const ST = { family: CG, weight: 700, tracking: 0.03 };
      let lines = String(ctaText(cue)).toUpperCase().split('|').map((ln) => ln.trim()).filter(Boolean);
      let s = Math.min(150, ...lines.map((ln) => M.fit(g, ln, 1000, ST, 100, 150)));
      if (lines.some((ln) => M.measure(g, ln, { ...ST, size: s }) > 1001)) { // too long for the tuned measure: wrap at a smaller size
        const room = (cue.date ? 760 : 860) - 270;
        for (const z of [120, 110, 100, 92, 84, 76]) {
          const L = lines.flatMap((ln) => M.wrap(g, ln, 1300, { ...ST, size: z }));
          s = z; if (L.length * z * 1.08 <= room || z === 76) { lines = L; break; }
        }
      }
      let words = []; lines.forEach((ln, li) => ln.split(/\s+/).forEach((w, i) => words.push({ w, s: cue.t0 + 0.4 + li * 0.7 + i * 0.25, row: li })));
      const heroW = words.filter((w) => M.hero(w.w)).sort((a, b) => b.w.length - a.w.length)[0];
      if (cue.kicker) clipReveal(g, 300, 1620, M.e(lt, 0.15, 0.5, M.ease.outQuint), () => small(g, cue.kicker, cx, 204, 30));
      lines.forEach((ln, li) => {
        const y = 318 + li * s * 1.08 + s * 0.3;
        const ws = words.filter((w) => w.row === li), st = { size: s, family: CG, weight: 700, tracking: 0.03 };
        const sp = M.measure(g, ' ', st), tot = ws.reduce((a, w) => a + M.measure(g, w.w, st), 0) + sp * (ws.length - 1);
        let x = cx - tot / 2;
        g.save(); g.strokeStyle = 'rgba(168,90,60,.38)'; g.lineWidth = 1.5; const pg = M.e(lt, 0.1, 0.5, M.ease.outQuint); g.beginPath(); g.moveTo(cx - tot / 2 - 30, y + 8); g.lineTo(cx - tot / 2 - 30 + (tot + 60) * pg, y + 8); g.stroke(); g.restore();
        for (const w of ws) { x += word(g, w.w, x, y, s, M.e(t, w.s, w.s + 0.25, M.ease.outQuint), { hero: w === heroW }) + sp; }
      });
      if (cue.date) { const p = M.e(lt, 2.2, 2.8, M.ease.outQuint); incise(g, cue.date, cx, 822, 78, p, { color: C.hero, tr: 0.08 }); }
      if (cue.sub) clipReveal(g, 120, 1800, M.e(lt, 3.0, 3.6, M.ease.outQuint), () => { g.fillStyle = 'rgba(240,233,218,.9)'; const F = fitLines(g, cue.sub, 32, { family: CG, weight: 600, style: 'italic' }, 1560), sw = Math.max(...F.lines.map((ln) => M.measure(g, ln, { size: F.s, family: CG, weight: 600, style: 'italic' }))), ex = (F.lines.length - 1) * F.s * 1.2; g.fillRect(cx - sw / 2 - 30, 908 - ex, sw + 60, 52 + ex); italic(g, cue.sub, cx, 944 - ex, 32, { maxW: 1560 }); });
    };
    lay(g, P_(c, M.e(lt, 0, WIPE, M.ease.inOutCubic)), prevOld(g, cue, c), fresh);
  }

  // an end card with no text of its own carries the film's title (the timeline title, else the main title cue)
  function ctaText(cue) {
    if (cue.text && String(cue.text).trim()) return cue.text;
    if (TL.title && String(TL.title).trim()) return TL.title;
    const tc = CUES.filter((k) => k.type === 'title' && k.text).sort((a, b) => String(b.text).split(/\s+/).length - String(a.text).split(/\s+/).length)[0];
    if (tc) return tc.text;
    const ly = MAIN.find((k) => k.type === 'lyric' && k.lines && k.lines.length);
    return ly ? ly.lines[0].text : '';
  }
  function caption(g, cue, c) {
    const lt = c.lt, out = M.map(c.t, cue.t1 - 0.18, cue.t1);
    const F = fitLines(g, String(cue.text), 42, { family: CG, weight: 700, tracking: 0.04 }, 1540), s = F.s, st = { size: s, family: CG, weight: 700, tracking: 0.04 };
    const ex = (F.lines.length - 1) * s * 1.2, tw = Math.max(...F.lines.map((ln) => M.measure(g, ln, st))), w = tw + 120, x0 = 960 - w / 2, y0 = 890 - ex, h = 82 + ex;
    const p = M.e(lt, 0, 0.28, M.ease.outQuint) * (1 - out);
    if (p <= 0) return;
    g.save(); g.globalAlpha = 1 - out;
    g.beginPath(); g.rect(960 - w / 2 * p - 4, y0 - 6, w * p + 8, h + 12); g.clip();
    g.fillStyle = 'rgba(60,48,40,.25)'; g.fillRect(x0 + 10, y0 + 10, w, h);
    g.fillStyle = lin(g, 0, y0, 0, y0 + h, [[0, '#F3EDE1'], [1, '#E2D9C8']]); g.fillRect(x0, y0, w, h);
    g.fillStyle = C.porph; g.fillRect(x0, y0, w, 5); g.fillRect(x0, y0 + h - 5, w, 5);
    g.restore();
    g.save(); g.globalAlpha = 1 - out;
    clipReveal(g, x0, x0 + w, M.e(lt, 0.15, 0.5, M.ease.outQuint), () => F.lines.forEach((ln, i) => M.text(g, ln, 960, y0 + 56 + i * s * 1.2, { ...st, align: 'center', color: C.ink })));
    g.restore();
  }

  window.STYLE = {
    name: 'erapiero',
    fonts: ['700 120px "Cormorant Garamond"', '600 40px "Cormorant Garamond"', 'italic 600 40px "Cormorant Garamond"'],
    bg(g, c) {
      g.fillStyle = C.plaster; g.fillRect(0, 0, W, H);
      if (!c.cue) {
        let prv = null; for (const m of MAIN) if (m.t1 <= c.t && window.STYLE.cues[m.type]) prv = m;
        const cue = prv || MAIN.find((m) => m.t0 > c.t && window.STYLE.cues[m.type]);
        if (cue) { const tf = prv ? c.t : finT(cue); g.save(); window.STYLE.cues[cue.type](g, cue, { ...c, t: tf, lt: tf - cue.t0, dur: cue.t1 - cue.t0, u: 1, inner: true }); g.restore(); }
        else scene(g, 'land', false, c.t, {});
      }
    },
    cues: { title, lyric, fact, facts, caption, cta },
    post(g, c) {
      g.save();
      g.globalCompositeOperation = 'multiply'; g.drawImage(PLASTER, 0, 0);
      g.globalCompositeOperation = 'source-over';
      const f = c.frame | 0; g.drawImage(GRAIN, -((f * 37) % 64), -((f * 23) % 64));
      g.restore();
    },
  };
})();
