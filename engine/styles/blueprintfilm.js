/* STYLE: blueprintfilm — "Cyanotype Patent Sheet" (ported from Lemo-Opuscar "Blueprint", MIT, © 2026 LemoLab).
 * The whole film is one sheet of cyanotype paper. Pale blue-white line work (#E7F0F9) on uneven Prussian blue
 * (#18336B → #2A58A6): a procedural sheet baked once at load (fbm mottling, horizontal coating streaks, fibres,
 * a cross fold with bright/dark crease edges and worn whitening, specks), three exposures by section.
 * Lines live in an ink buffer: slightly soft (a downsampled bleed), broken up by a paper-grain tile, drawn on by
 * arc length with a glowing nib, in drafting order (centre lines → outlines → detail → hatching → dimensions →
 * balloons), one layer per beat. Solids are knocked out of the ink (painter's order) before their outline.
 * Mechanisms step on the beat like an escapement. Lyrics are hand-lettered notes written on left to right over
 * lettering guide lines; captions are drawing notes in a double-ruled box. One non-blue colour, once: the red
 * rubber stamp on the end card carries the deadline.
 * Type: Patrick Hand caps (hand lettering), Archivo Narrow 600 tracked caps (title-block / technical fields),
 * Oswald 500 as hollow drafted block letters with 45° fine-line hatching (fact numbers).
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const HAND = 'Patrick Hand', TECH = 'Archivo Narrow', BLOCK = 'Oswald';
  const INK = [231, 240, 249];
  let INKPAT = null;
  const ink = (a = 1) => (a >= 0.99 && INKPAT ? INKPAT : `rgba(231,240,249,${a})`);
  const LW = { out: 4.6, det: 3.0, thin: 2.0, hair: 1.4 };
  const STAMP = '#FF6E62';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const capAt = (t) => CAPS.find((c) => t >= c.t0 && t < c.t1) || null;
  const TEAM = M.keyTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');

  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn && fn(cv.getContext('2d', { willReadFrequently: true }), w, h); return cv; }
  const B = () => M.A.beats;
  function beatsFrom(t) { const b = B(); let i = 0; while (i < b.length && b[i] < t) i++; return i; }
  const lastDown = (t) => { const D = M.A.downbeats; const i = M.lastOf(D, t); return i < 0 ? -10 : D[i]; };

  // ---------------- the cyanotype sheet (baked once per exposure) ----------------
  const PW = 2400, PH = 1350;
  function noiseTile(w, h, seed, rgb) {
    return mk(w, h, (x) => {
      const d = x.createImageData(w, h), r = M.rng(seed);
      for (let i = 0; i < d.data.length; i += 4) { d.data[i] = rgb[0]; d.data[i + 1] = rgb[1]; d.data[i + 2] = rgb[2]; d.data[i + 3] = r() * 255; }
      x.putImageData(d, 0, 0);
    });
  }
  function bakePaper(dark, light, seed) {
    return mk(PW, PH, (x) => {
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.fillStyle = dark; x.fillRect(0, 0, PW, PH);
      const lr = [parseInt(light.slice(1, 3), 16), parseInt(light.slice(3, 5), 16), parseInt(light.slice(5, 7), 16)];
      // fbm mottling between two Prussian blues: octaves of upscaled value noise
      [[6, 4, 0.75], [12, 7, 0.45], [26, 15, 0.3], [60, 34, 0.18], [150, 84, 0.1]].forEach(([w, h, a], k) => {
        x.globalAlpha = a; x.drawImage(noiseTile(w, h, seed + k, lr), -PW / w, -PH / h, PW + 2 * PW / w, PH + 2 * PH / h);
      });
      // a slow exposure gradient across the sheet (light falls from the left)
      x.globalAlpha = 1;
      const eg = x.createLinearGradient(0, 0, PW, PH); eg.addColorStop(0, `rgba(${lr},0.22)`); eg.addColorStop(0.6, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(4,10,30,0.25)');
      x.fillStyle = eg; x.fillRect(0, 0, PW, PH);
      // coating streaks: noise stretched along the brush direction
      x.globalAlpha = 0.16; x.drawImage(noiseTile(5, 260, seed + 9, lr), 0, 0, PW, PH);
      x.globalAlpha = 0.12; x.drawImage(noiseTile(4, 140, seed + 10, [6, 16, 44]), 0, 0, PW, PH);
      x.globalAlpha = 1;
      const r = M.rng(seed + 20);
      // fibres: short pale and dark hairs
      for (let i = 0; i < 2600; i++) {
        const px = r() * PW, py = r() * PH, a = r() * TAU, l = 4 + r() * 16;
        x.strokeStyle = r() < 0.6 ? `rgba(200,220,245,${0.04 + r() * 0.07})` : `rgba(5,12,35,${0.05 + r() * 0.08})`;
        x.lineWidth = 0.6 + r() * 0.7; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 0.6) * l * 0.5, py + Math.sin(a + 0.6) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
      }
      // the cross fold: bright edge on one side, dark edge on the other, whitened where the coating wore off
      const crease = (vert, pos) => {
        const L = vert ? PH : PW;
        for (let s = 0; s < L; s += 6) {
          const j = M.noise(s * 0.004, seed + (vert ? 3 : 5)) * 5;
          const g = vert ? x.createLinearGradient(pos + j - 16, 0, pos + j + 16, 0) : x.createLinearGradient(0, pos + j - 16, 0, pos + j + 16);
          g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.42, 'rgba(160,190,230,0.10)'); g.addColorStop(0.5, 'rgba(190,210,240,0.16)');
          g.addColorStop(0.56, 'rgba(2,8,26,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          x.fillStyle = g; if (vert) x.fillRect(pos + j - 16, s, 32, 7); else x.fillRect(s, pos + j - 16, 7, 32);
          if (r() < 0.16) { x.fillStyle = `rgba(150,180,220,${0.08 + r() * 0.14})`; const w = 2 + r() * 9; if (vert) x.fillRect(pos + j - w / 2, s, w, 2 + r() * 4); else x.fillRect(s, pos + j - w / 2, 2 + r() * 4, w); }
        }
      };
      crease(true, PW * 0.5 + 40); crease(false, PH * 0.52);
      // small specks and pin-holes
      for (let i = 0; i < 420; i++) { x.fillStyle = r() < 0.7 ? `rgba(4,10,30,${0.12 + r() * 0.2})` : `rgba(170,200,235,${0.07 + r() * 0.12})`; x.beginPath(); x.arc(r() * PW, r() * PH, 0.6 + r() * 1.8, 0, TAU); x.fill(); }
    });
  }
  const PAPER = {
    std: bakePaper('#18336B', '#2A58A6', 11),
    deep: bakePaper('#0F2350', '#1D3F80', 23),
    sun: bakePaper('#21477F', '#3A6DA8', 37),
  };
  // ink breakup tile: sparse paper-grain holes punched out of the ink
  const BREAK = mk(256, 256, (x) => {
    const d = x.createImageData(256, 256), r = M.rng(77);
    for (let i = 0; i < d.data.length; i += 4) { const v = r(); d.data[i + 3] = v > 0.86 ? 90 + r() * 120 : v > 0.6 ? 30 : 0; }
    x.putImageData(d, 0, 0);
  });
  const INKC = mk(W, H), K = INKC.getContext('2d');
  const BLEED = mk(W / 6, H / 6), BK = BLEED.getContext('2d');
  const VIG = mk(W, H, (x) => M.vignette(x, W, H, 0.38, '3,8,24'));
  const INKTILE = mk(256, 256, (x) => { x.fillStyle = 'rgb(231,240,249)'; x.fillRect(0, 0, 256, 256); x.globalCompositeOperation = 'destination-out'; x.drawImage(BREAK, 0, 0); });
  let NIBS = [];
  let CAM = { ox: 0, oy: 0, paper: 'std' };

  // ---------------- camera: locked-off shots, hard cuts per line / cue ----------------
  function secOf(c) { const q = c.cue; if (!q) return 'title'; if (q.type === 'lyric') return q.section || 'verse'; return q.type; }
  function shotKey(c) {
    const q = c.cue; if (!q) return 0;
    const li = q.type === 'lyric' ? M.lineAt(q, c.t) : 0;
    return q.t0 * 7.13 + li * 3.7;
  }
  function camFor(c) {
    const s = secOf(c), k = shotKey(c);
    const paper = s === 'chorus' || s === 'call' ? 'deep' : s === 'bridge' ? 'sun' : 'std';
    let ox = 40 + M.hash(k + 1.1) * 400, oy = 30 + M.hash(k + 2.7) * 210;
    // tiny bump only for a physical impact: the stamp landing
    return { ox, oy, paper };
  }

  // ---------------- drawing primitives (all into the ink buffer K) ----------------
  function plen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; }
  function trunc(P, u) {
    if (u >= 1) return P; const L = plen(P) * u; let acc = 0; const out = [P[0]];
    for (let i = 1; i < P.length; i++) {
      const s = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      if (acc + s >= L) { const f = (L - acc) / (s || 1); out.push([M.lerp(P[i - 1][0], P[i][0], f), M.lerp(P[i - 1][1], P[i][1], f)]); return out; }
      acc += s; out.push(P[i]);
    }
    return out;
  }
  const DASH = { center: [34, 7, 6, 7], hidden: [11, 7], phantom: [30, 6, 6, 6, 6, 6] };
  function ln(P, o = {}) {
    const u = o.u ?? 1; if (u <= 0.001 || P.length < 2) return;
    let Q = o.closed ? P.concat([P[0]]) : P;
    Q = trunc(Q, u);
    K.save(); K.lineJoin = 'round'; K.lineCap = 'round';
    K.strokeStyle = ink(o.a ?? 1); K.lineWidth = o.w || LW.det;
    if (o.dash) { K.setLineDash(DASH[o.dash]); K.lineCap = 'butt'; }
    K.beginPath(); K.moveTo(Q[0][0], Q[0][1]); for (let i = 1; i < Q.length; i++) K.lineTo(Q[i][0], Q[i][1]); K.stroke();
    K.restore();
    if (u < 1 && o.nib !== false) NIBS.push(Q[Q.length - 1]);
  }
  const rectP = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const circP = (cx, cy, r, n = 64, a0 = -Math.PI / 2, a1 = a0 + TAU) => { const P = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return P; };
  function path(ctx, P, closed = true) { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); if (closed) ctx.closePath(); }
  // painter's order: knock the solid out of the ink so what lies behind disappears
  function knock(P, a = 1) { K.save(); K.globalCompositeOperation = 'destination-out'; K.globalAlpha = a; path(K, P); K.fill(); K.restore(); }
  function knockRect(x, y, w, h, a = 1) { knock(rectP(x, y, w, h), a); }
  // 45° fine-line hatching inside a polygon, drawn on line by line
  function hatch(P, o = {}) {
    const u = o.u ?? 1; if (u <= 0) return;
    const sp = o.sp || 12, ang = o.ang ?? Math.PI / 4;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    K.save(); path(K, P); K.clip();
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 4, ca = Math.cos(ang), sa = Math.sin(ang);
    const n = Math.floor(2 * R / sp), m = Math.ceil(n * u);
    K.strokeStyle = ink(o.a ?? 0.85); K.lineWidth = o.w || LW.hair; K.beginPath();
    for (let i = 0; i < m; i++) { const d = -R + i * sp; const px = cx - sa * d, py = cy + ca * d; K.moveTo(px - ca * R, py - sa * R); K.lineTo(px + ca * R, py + sa * R); }
    K.stroke(); K.restore();
  }
  function arrow(p, dir, len = 18, wid = 5.5) {
    const [tx, ty] = dir, nx = -ty, ny = tx;
    K.fillStyle = ink(1); K.beginPath(); K.moveTo(p[0], p[1]); K.lineTo(p[0] + tx * len + nx * wid, p[1] + ty * len + ny * wid); K.lineTo(p[0] + tx * len - nx * wid, p[1] + ty * len - ny * wid); K.closePath(); K.fill();
  }
  // dimension: extension lines, the dimension line grows from its centre, then arrowheads and the label
  function dim(p1, p2, off, u, label, o = {}) {
    if (u <= 0) return;
    const dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy) || 1, tx = dx / L, ty = dy / L, nx = -ty, ny = tx, sg = Math.sign(off) || 1;
    const a = [p1[0] + nx * off, p1[1] + ny * off], b = [p2[0] + nx * off, p2[1] + ny * off];
    const ue = M.clamp(u * 2.5);
    ln([[p1[0] + nx * 8 * sg, p1[1] + ny * 8 * sg], [a[0] + nx * 16 * sg, a[1] + ny * 16 * sg]], { w: LW.hair, u: ue, nib: false });
    ln([[p2[0] + nx * 8 * sg, p2[1] + ny * 8 * sg], [b[0] + nx * 16 * sg, b[1] + ny * 16 * sg]], { w: LW.hair, u: ue, nib: false });
    const h = M.clamp(u * 1.6 - 0.3) / 2, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (h > 0) {
      let gap = 0;
      if (label) { const lw = M.measure(K, label, { size: o.size || 28, family: TECH, weight: 600, tracking: 0.12 }); gap = o.inline ? lw / 2 + 18 : 0; }
      const seg = (s) => { const e = [mid[0] + s * tx * L * h, mid[1] + s * ty * L * h]; if (L * h > gap) ln([[mid[0] + s * tx * gap, mid[1] + s * ty * gap], e], { w: LW.hair, nib: h < 0.5 }); };
      seg(-1); seg(1);
      if (h >= 0.5) { arrow(a, [tx, ty]); arrow(b, [-tx, -ty]); }
    }
    if (label && u > 0.55) {
      const lu = M.clamp((u - 0.55) / 0.45);
      const ly = o.inline ? mid[1] + 10 : mid[1] - 14;
      write(label, mid[0], ly, { size: o.size || 28, family: TECH, weight: 600, tracking: 0.12, align: 'center' }, lu);
    }
  }
  // part balloon: leader with a dot, a knocked-out circle, a hand-lettered number
  function balloon(from, to, num, u, r = 28) {
    if (u <= 0) return;
    const dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) || 1;
    ln([from, [to[0] - dx / L * r, to[1] - dy / L * r]], { w: LW.hair, u: M.clamp(u * 1.8) });
    K.fillStyle = ink(1); K.beginPath(); K.arc(from[0], from[1], 4, 0, TAU); K.fill();
    const uu = M.clamp(u * 2 - 0.9);
    if (uu > 0) { knock(circP(to[0], to[1], r, 32)); ln(circP(to[0], to[1], r, 40), { w: LW.thin, u: uu }); }
    if (uu > 0.6) M.text(K, String(num), to[0], to[1] + r * 0.4, { size: r * 1.15, family: HAND, color: ink(1), align: 'center' });
  }
  // revision cloud: scallops around a box, drawn on
  function revCloud(x, y, w, h, u, arcR = 26) {
    if (u <= 0) return;
    const P = [], per = 2 * (w + h), n = Math.max(8, Math.round(per / (arcR * 1.6)));
    const at = (d) => { d = ((d % per) + per) % per; if (d < w) return [x + d, y]; d -= w; if (d < h) return [x + w, y + d]; d -= h; if (d < w) return [x + w - d, y + h]; d -= w; return [x, y + h - d]; };
    const cxm = x + w / 2, cym = y + h / 2;
    for (let i = 0; i < n; i++) {
      const a = at(per * i / n), b = at(per * (i + 1) / n), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const ox = m[0] - cxm, oy = m[1] - cym, ol = Math.hypot(ox, oy) || 1, bulge = arcR * 0.55;
      const c = [m[0] + ox / ol * bulge, m[1] + oy / ol * bulge];
      for (let k = 0; k <= 6; k++) { const s = k / 6; const q = [(1 - s) * (1 - s) * a[0] + 2 * s * (1 - s) * c[0] + s * s * b[0], (1 - s) * (1 - s) * a[1] + 2 * s * (1 - s) * c[1] + s * s * b[1]]; P.push(q); }
    }
    ln(P, { w: LW.det, u });
  }
  // hand lettering written on left to right with a glowing nib at the head
  function write(str, x, y, o, u = 1) {
    if (u <= 0) return 0;
    const w = M.measure(K, str, o), ax = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x, size = o.size;
    if (u < 1) { K.save(); K.beginPath(); K.rect(ax - size * 0.2, y - size * 1.1, size * 0.2 + w * u, size * 1.5); K.clip(); }
    M.text(K, str, ax, y, { ...o, align: 'left', color: o.color || ink(1) });
    if (u < 1) { K.restore(); NIBS.push([ax + w * u, y - size * 0.3]); }
    return w;
  }
  // hollow drafted block letters: outline, then 45° fine-line hatch inside the glyphs
  function blockText(str, x, y, size, uOut, uHatch) {
    const o = { size, family: BLOCK, weight: 500, tracking: 0.04 };
    const w = M.measure(K, str, o), ax = x - w / 2;
    if (uOut <= 0) return w;
    K.save(); K.beginPath(); K.rect(ax - 20, y - size * 1.1, 20 + (w + 20) * uOut, size * 1.4); K.clip();
    // knock the letters out of anything behind, then outline
    K.save(); K.globalCompositeOperation = 'destination-out'; M.text(K, str, ax, y, { ...o, color: '#000' }); K.restore();
    K.lineJoin = 'round'; M.text(K, str, ax, y, { ...o, noFill: true, stroke: ink(1), lineWidth: Math.max(3, size * 0.016) });
    K.restore();
    if (uOut < 1) NIBS.push([ax + w * uOut, y - size * 0.4]);
    if (uHatch > 0) {
      // hatch: draw lines into a temp canvas clipped to the glyphs (source-in)
      const hw = Math.ceil(w + 40), hh = Math.ceil(size * 1.3);
      const T = tmpCanvas(hw, hh), tx = T.getContext('2d');
      tx.clearRect(0, 0, hw, hh); tx.globalCompositeOperation = 'source-over';
      M.text(tx, str, 20, size * 1.05, { ...o, color: '#fff' });
      tx.globalCompositeOperation = 'source-in';
      tx.strokeStyle = ink(0.9); tx.lineWidth = Math.max(1.6, size * 0.008); tx.beginPath();
      const sp = Math.max(9, size * 0.045), n = Math.ceil((hw + hh) / sp * uHatch);
      for (let i = 0; i < n; i++) { const d = i * sp; tx.moveTo(d - hh, hh); tx.lineTo(d, 0); }
      tx.stroke(); tx.globalCompositeOperation = 'source-over';
      K.drawImage(T, 0, 0, hw, hh, ax - 20, y - size * 1.05, hw, hh);
    }
    return w;
  }
  const TMP = {}; function tmpCanvas(w, h) { const k = (Math.ceil(w / 256) * 256) + 'x' + (Math.ceil(h / 128) * 128); if (!TMP[k]) TMP[k] = mk(Math.ceil(w / 256) * 256, Math.ceil(h / 128) * 128); return TMP[k]; }

  // layer progress: layer i of a figure starts on beat j0+i and draws on in 0.42 s
  function layers(t0) { const j0 = beatsFrom(t0); return (i, d = 0.42) => M.ease.inOutCubic(M.map(0, 0, 1) * 0 + M.map(CT, M.beat(j0 + i) - 0.03, M.beat(j0 + i) + d)); }
  let CT = 0;
  // escapement: advances one step per beat with a short ease-out
  const escape = (t) => { const i = Math.max(0, M.beatIndex(t)); return i + M.ease.outCubic(M.map(t, M.beat(i), M.beat(i) + 0.11)); };

  // ---------------- figures (the designed thing; drawn in drafting order) ----------------
  function gearPts(cx, cy, T, r, rot) {
    const P = [], ro = r + r * 0.09, ri = r - r * 0.1;
    for (let i = 0; i < T; i++) {
      const a = rot + i * TAU / T, s = TAU / T;
      [[-0.5, ri], [-0.28, ri], [-0.17, ro], [0.17, ro], [0.28, ri], [0.5, ri]].forEach(([f, rr]) => P.push([cx + Math.cos(a + f * s) * rr, cy + Math.sin(a + f * s) * rr]));
    }
    return P;
  }
  function figGears(cx, cy, s, L, t, num, side) {
    const r1 = 150 * s, r2 = 98 * s, T1 = 20, T2 = 13;
    const ang = -0.62, d = (r1 + r2) * 1.0;
    const c1 = [cx - Math.cos(ang) * d * 0.42, cy - Math.sin(ang) * d * 0.42 + 30 * s], c2 = [c1[0] + Math.cos(ang) * d, c1[1] + Math.sin(ang) * d];
    const st = escape(t), rot1 = st * TAU / T1, rot2 = -st * TAU / T2 + Math.PI / T2 + ang * (1 + T1 / T2);
    // 0 centre lines
    const u0 = L(0);
    [c1, c2].forEach((c, k) => { const R = (k ? r2 : r1) + 40 * s; ln([[c[0] - R, c[1]], [c[0] + R, c[1]]], { w: LW.hair, dash: 'center', u: u0 }); ln([[c[0], c[1] - R], [c[0], c[1] + R]], { w: LW.hair, dash: 'center', u: u0 }); });
    ln(circP(c1[0], c1[1], r1, 90), { w: LW.hair, dash: 'center', u: u0, nib: false });
    // 1 outlines (painter's fill first)
    const u1 = L(1);
    if (u1 > 0) {
      const g1 = gearPts(c1[0], c1[1], T1, r1, rot1), g2 = gearPts(c2[0], c2[1], T2, r2, rot2);
      if (u1 >= 1) { knock(g1); knock(g2); }
      ln(g1, { w: LW.out, closed: true, u: u1 }); ln(g2, { w: LW.out, closed: true, u: u1 });
    }
    // 2 detail: hubs, bores, keyways, spokes
    const u2 = L(2);
    [[c1, r1, rot1], [c2, r2, rot2]].forEach(([c, r, rot]) => {
      ln(circP(c[0], c[1], r * 0.62, 64, rot), { w: LW.thin, u: u2 });
      ln(circP(c[0], c[1], r * 0.3, 48, rot), { w: LW.det, u: u2 });
      ln(circP(c[0], c[1], r * 0.14, 32, rot), { w: LW.det, u: u2 });
      for (let k = 0; k < 4; k++) { const a = rot + k * TAU / 4; ln([[c[0] + Math.cos(a) * r * 0.3, c[1] + Math.sin(a) * r * 0.3], [c[0] + Math.cos(a) * r * 0.62, c[1] + Math.sin(a) * r * 0.62]], { w: LW.thin, u: u2 }); }
    });
    // 3 hatching: the hub section of the big gear
    const u3 = L(3);
    if (u3 > 0) { const ring = circP(c1[0], c1[1], r1 * 0.3, 48).concat(circP(c1[0], c1[1], r1 * 0.14, 32).reverse()); K.save(); K.beginPath(); path(K, circP(c1[0], c1[1], r1 * 0.3, 48)); K.closePath(); K.restore(); hatch(ring, { u: u3, sp: 9 }); }
    // 4 dimension: the centre distance
    dim(c1, c2, side * 60 * s - 200 * s, L(4));
    // 5 balloon
    balloon([c2[0] + r2 * 0.5, c2[1] - r2 * 0.4], [c2[0] + 30 * s, c2[1] - r2 - 90 * s], num, L(5));
  }
  function figTower(cx, cy, s, L, t, num, side) {
    const base = cy + 300 * s, top = cy - 250 * s, wB = 130 * s, wT = 70 * s;
    const df = 0.5 * M.ease.inOutCubic(M.map(t, M.beat(beatsFrom(CT0) + 3), M.beat(beatsFrom(CT0) + 3) + 0.8)); // oblique depth factor 0 → 0.5
    const dv = [Math.cos(-Math.PI / 4) * 120 * s * df, Math.sin(-Math.PI / 4) * 120 * s * df];
    const sway = 0.012 * Math.sin(escape(t) * Math.PI) * (secOf({ cue: CUR }) === 'verse' ? 1 : 0.4);
    const pt = (x, y, back) => { const k = (base - y) / (base - top); return [cx + x + sway * (base - y) + (back ? dv[0] : 0), y + (back ? dv[1] : 0)]; };
    const legs = (back) => { const P = [], Q = []; for (let i = 0; i <= 8; i++) { const y = base - (base - top) * i / 8, hw = M.lerp(wB, wT, i / 8); P.push(pt(-hw, y, back)); Q.push(pt(hw, y, back)); } return [P, Q]; };
    const u0 = L(0);
    ln([[cx, base + 30 * s], [cx, top - 120 * s]], { w: LW.hair, dash: 'center', u: u0 });
    ln([[cx - 260 * s, base], [cx + 260 * s, base]], { w: LW.det, u: u0 });
    const u1 = L(1);
    if (df > 0.01) { const [P, Q] = legs(true); ln(P, { w: LW.thin, u: u1, a: 0.8 }); ln(Q, { w: LW.thin, u: u1, a: 0.8 }); for (let i = 0; i <= 8; i += 2) ln([P[i], Q[i]], { w: LW.hair, u: u1, a: 0.7 }); ln([legs(false)[0][8], P[8]], { w: LW.hair, u: u1 }); ln([legs(false)[1][8], Q[8]], { w: LW.hair, u: u1 }); ln([legs(false)[1][0], Q[0]], { w: LW.hair, u: u1 }); }
    const [P, Q] = legs(false);
    knock(P.concat(Q.slice().reverse()), 0.9);
    ln(P, { w: LW.out, u: u1 }); ln(Q, { w: LW.out, u: u1 });
    const u2 = L(2);
    for (let i = 0; i < 8; i++) { ln([P[i], Q[i + 1]], { w: LW.thin, u: u2 }); ln([Q[i], P[i + 1]], { w: LW.thin, u: u2 }); ln([P[i + 1], Q[i + 1]], { w: LW.hair, u: u2 }); }
    // the cab on top
    const cab = [pt(-wT - 20 * s, top), pt(wT + 20 * s, top), pt(wT + 20 * s, top - 90 * s), pt(-wT - 20 * s, top - 90 * s)];
    if (L(1) >= 1) knock(cab);
    ln(cab, { w: LW.out, closed: true, u: L(1) });
    ln([pt(0, top - 90 * s), pt(0, top - 150 * s)], { w: LW.det, u: u2 });
    const tip = pt(0, top - 150 * s); ln(circP(tip[0], tip[1] - 9 * s, 9 * s, 24), { w: LW.det, u: u2 });
    // soil hatch under the base line
    hatch(rectP(cx - 240 * s, base + 4, 480 * s, 34 * s), { u: L(3), sp: 11 });
    dim([cx + wB, base], [cx + wT + 20 * s, top - 90 * s], side * 70 * s, L(4));
    balloon(pt(-wT, top - 45 * s), [cx - side * 220 * s, top - 40 * s], num, L(5));
  }
  function figBox(cx, cy, s, L, t, num, side) {
    // oblique box with a lid; on each downbeat the lid lifts along the depth axis (exploded view)
    const w = 360 * s, h = 220 * s, dv = [0.5 * 0.707 * 220 * s, -0.5 * 0.707 * 220 * s];
    const x0 = cx - w / 2 - dv[0] / 2, y0 = cy + 40 * s;
    const dl = t - lastDown(t), lift = (90 * s) * (M.ease.outCubic(M.map(dl, 0, 0.35)) - M.ease.inOutCubic(M.map(dl, 0.9, 1.3)));
    const fr = rectP(x0, y0, w, h), tp = [[x0, y0], [x0 + w, y0], [x0 + w + dv[0], y0 + dv[1]], [x0 + dv[0], y0 + dv[1]]];
    const sd = [[x0 + w, y0], [x0 + w + dv[0], y0 + dv[1]], [x0 + w + dv[0], y0 + h + dv[1]], [x0 + w, y0 + h]];
    const u0 = L(0);
    ln([[x0 - 60 * s, y0 + h / 2], [x0 + w + dv[0] + 60 * s, y0 + h / 2 + dv[1] * 0]], { w: LW.hair, dash: 'center', u: u0 });
    ln([[x0 + w / 2, y0 - 260 * s], [x0 + w / 2, y0 + h + 50 * s]], { w: LW.hair, dash: 'center', u: u0 });
    const u1 = L(1);
    // hidden edges (dashed) first, then solids
    ln([[x0 + dv[0], y0 + dv[1]], [x0 + dv[0], y0 + h + dv[1]], [x0 + w + dv[0], y0 + h + dv[1]]], { w: LW.thin, dash: 'hidden', u: u1, nib: false });
    ln([[x0, y0 + h], [x0 + dv[0], y0 + h + dv[1]]], { w: LW.thin, dash: 'hidden', u: u1, nib: false });
    if (u1 >= 1) { knock(fr); knock(sd); }
    ln(fr, { w: LW.out, closed: true, u: u1 }); ln(sd, { w: LW.out, closed: true, u: u1 }); ln(tp, { w: LW.det, closed: true, u: u1 });
    hatch(sd, { u: L(3), sp: 12 });
    // lid
    const ly = -lift - 18 * s, lh = 46 * s;
    const lf = rectP(x0 - 14 * s, y0 + ly - lh + 18 * s, w + 28 * s, lh), lt2 = [[x0 - 14 * s, y0 + ly - lh + 18 * s], [x0 + w + 14 * s, y0 + ly - lh + 18 * s], [x0 + w + 14 * s + dv[0], y0 + ly - lh + 18 * s + dv[1]], [x0 - 14 * s + dv[0], y0 + ly - lh + 18 * s + dv[1]]];
    const lsd = [[x0 + w + 14 * s, y0 + ly - lh + 18 * s], [x0 + w + 14 * s + dv[0], y0 + ly - lh + 18 * s + dv[1]], [x0 + w + 14 * s + dv[0], y0 + ly + 18 * s + dv[1]], [x0 + w + 14 * s, y0 + ly + 18 * s]];
    const u2 = L(2);
    if (u2 > 0) { if (u2 >= 1) { knock(lf); knock(lt2); knock(lsd); } ln(lf, { w: LW.out, closed: true, u: u2 }); ln(lt2, { w: LW.det, closed: true, u: u2 }); ln(lsd, { w: LW.det, closed: true, u: u2 }); }
    // dimension measures the gap that opens and closes
    dim([x0 + w + dv[0] + 14 * s, y0 + dv[1]], [x0 + w + dv[0] + 14 * s, y0 + ly + 18 * s + dv[1]], -side * 0 + 70 * s, L(4) * (lift > 8 ? 1 : 0.999));
    balloon([x0 + w * 0.3, y0 + h * 0.55], [x0 + w * 0.3 - side * 190 * s, y0 + h + 110 * s], num, L(5));
  }
  function figDial(cx, cy, s, L, t, num, side, cue) {
    const R = 270 * s, a0 = Math.PI * 0.75, a1 = Math.PI * 2.25; // 270° sweep
    const u0 = L(0);
    ln([[cx - R - 40 * s, cy], [cx + R + 40 * s, cy]], { w: LW.hair, dash: 'center', u: u0 });
    ln([[cx, cy - R - 40 * s], [cx, cy + R + 40 * s]], { w: LW.hair, dash: 'center', u: u0 });
    const u1 = L(1);
    if (u1 >= 1) knock(circP(cx, cy, R, 80));
    ln(circP(cx, cy, R, 96), { w: LW.out, u: u1 });
    ln(circP(cx, cy, R - 16 * s, 96), { w: LW.hair, u: u1 });
    const u2 = L(2);
    for (let k = 0; k <= 10; k++) { const a = a0 + (a1 - a0) * k / 12; const r0 = R - (k % 5 === 0 ? 70 : 48) * s; ln([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * (R - 26 * s), cy + Math.sin(a) * (R - 26 * s)]], { w: k % 5 === 0 ? LW.det : LW.thin, u: u2, nib: false }); }
    // the zone past the last tick: hatched band
    const za = a0 + (a1 - a0) * 10 / 12, band = circP(cx, cy, R - 26 * s, 24, za, a1).concat(circP(cx, cy, R - 70 * s, 24, a1, za));
    hatch(band, { u: L(3), sp: 8, a: 0.9 });
    ln(band, { w: LW.thin, closed: true, u: L(3) });
    // needle: steps one tick per downbeat, overshoots (back-ease) and passes the last tick on the hero line
    const D = M.A.downbeats, di = Math.max(0, M.lastOf(D, t)), d0 = Math.max(0, M.lastOf(D, cue.t0));
    const step = (k) => Math.min(11.3, 3 + (k - d0) * 1.6 % 9.6);
    const dt = t - (D[di] || 0);
    const pv = step(di - 1), nv = step(di), v = M.lerp(pv, nv, M.ease.outBack(M.map(dt, 0, 0.32)));
    const na = a0 + (a1 - a0) * v / 12;
    const u4 = L(2);
    if (u4 > 0) {
      const tipP = [cx + Math.cos(na) * (R - 40 * s), cy + Math.sin(na) * (R - 40 * s)], tail = [cx - Math.cos(na) * 50 * s, cy - Math.sin(na) * 50 * s];
      const nx = -Math.sin(na) * 10 * s, ny = Math.cos(na) * 10 * s;
      const np = [tipP, [cx + nx, cy + ny], tail, [cx - nx, cy - ny]];
      knock(np); ln(np, { w: LW.det, closed: true, u: u4 });
      knock(circP(cx, cy, 26 * s, 24)); ln(circP(cx, cy, 26 * s, 32), { w: LW.det, u: u4 });
    }
    dim([cx - R, cy + R + 10 * s], [cx + R, cy + R + 10 * s], 34 * s, L(4));
    balloon([cx + Math.cos(-0.6) * R, cy + Math.sin(-0.6) * R], [cx + side * 0 + R * 0.95, cy - R - 20 * s], num, L(5));
  }
  function figHousing(cx, cy, s, L, t, num, side, line) {
    // a bearing housing; the cutting plane sweeps across and the section behind it turns solid and hatched
    const w = 520 * s, h = 300 * s, x0 = cx - w / 2, y0 = cy - h / 2;
    const u0 = L(0);
    ln([[x0 - 50 * s, cy], [x0 + w + 50 * s, cy]], { w: LW.hair, dash: 'center', u: u0 });
    const u1 = L(1), body = rectP(x0, y0, w, h);
    if (u1 >= 1) knock(body);
    ln(body, { w: LW.out, closed: true, u: u1 });
    const shaft = rectP(x0 - 60 * s, cy - 34 * s, w + 120 * s, 68 * s), brg = [rectP(x0 + 50 * s, cy - 80 * s, 70 * s, 160 * s), rectP(x0 + w - 120 * s, cy - 80 * s, 70 * s, 160 * s)];
    const sweep = x0 - 20 + (w + 40) * M.ease.inOutSine(M.map(t, line.t0, line.t1));
    const u2 = L(2);
    // hidden (ahead of the plane) vs cut (behind it)
    K.save(); K.beginPath(); K.rect(sweep, 0, W, H); K.clip();
    ln(shaft, { w: LW.thin, dash: 'hidden', closed: true, u: u2, nib: false }); brg.forEach((b) => ln(b, { w: LW.thin, dash: 'hidden', closed: true, u: u2, nib: false }));
    K.restore();
    if (u2 > 0) {
      K.save(); K.beginPath(); K.rect(0, 0, sweep, H); K.clip();
      const wall = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]];
      hatch(rectP(x0 + 4, y0 + 4, w - 8, cy - 80 * s - y0 - 8), { sp: 12 }); hatch(rectP(x0 + 4, cy + 80 * s + 4, w - 8, y0 + h - cy - 80 * s - 8), { sp: 12 });
      ln(shaft, { w: LW.det, closed: true }); brg.forEach((b) => { ln(b, { w: LW.det, closed: true }); hatch(b, { sp: 7, ang: -Math.PI / 4 }); });
      K.restore();
      // the cutting plane line itself (phantom), with arrows
      ln([[sweep, y0 - 70 * s], [sweep, y0 + h + 70 * s]], { w: LW.det, dash: 'phantom', nib: false });
      arrow([sweep - 2, y0 - 70 * s], [1, 0], 22, 7); arrow([sweep - 2, y0 + h + 70 * s], [1, 0], 22, 7);
    }
    dim([x0, y0 + h], [x0 + w, y0 + h], 60 * s, L(4));
    balloon([x0 + w * 0.82, y0 + 30 * s], [x0 + w * 0.82 + side * 0, y0 - 130 * s], num, L(5));
  }
  function figTruss(cx, cy, s, L, t, num, side) {
    const w = 620 * s, x0 = cx - w / 2, dy = cy + 60 * s, n = 6, hh = 120 * s;
    const u0 = L(0);
    ln([[x0 - 30, dy + 40 * s], [x0 + w + 30, dy + 40 * s]], { w: LW.hair, dash: 'center', u: u0 });
    // piers with soil
    const piers = [rectP(x0 - 20 * s, dy, 60 * s, 220 * s), rectP(x0 + w - 40 * s, dy, 60 * s, 220 * s)];
    const u1 = L(1);
    piers.forEach((p) => { if (u1 >= 1) knock(p); ln(p, { w: LW.out, closed: true, u: u1 }); hatch(p, { u: L(3), sp: 10 }); });
    const deck = rectP(x0, dy, w, 22 * s); if (u1 >= 1) knock(deck); ln(deck, { w: LW.out, closed: true, u: u1 });
    // Warren truss on the beat: each panel bay lights up in turn (load travelling across)
    const u2 = L(2), bi = Math.max(0, M.beatIndex(t)) % n;
    const top = []; for (let i = 0; i <= n; i++) top.push([x0 + w * i / n, dy - hh]);
    ln([top[0], top[n]], { w: LW.out, u: u2 });
    for (let i = 0; i < n; i++) { const a = [x0 + w * i / n, dy], b = [x0 + w * (i + 0.5) / n, dy - hh], c2 = [x0 + w * (i + 1) / n, dy]; ln([a, b, c2], { w: i === bi && u2 >= 1 ? LW.out : LW.det, u: u2 }); }
    ln([[x0, dy], top[0]], { w: LW.det, u: u2 }); ln([[x0 + w, dy], top[n]], { w: LW.det, u: u2 });
    // the road: a centre line running on along the deck, ticking forward each beat
    const ph = (escape(t) * 13) % 40;
    K.save(); K.setLineDash([34, 7, 6, 7]); K.lineDashOffset = -ph; K.strokeStyle = ink(0.9); K.lineWidth = LW.thin;
    if (L(3) > 0) { K.beginPath(); K.moveTo(x0 - 80 * s, dy + 11 * s); K.lineTo(x0 - 80 * s + (w + 160 * s) * L(3), dy + 11 * s); K.stroke(); }
    K.restore();
    dim([x0 + 10 * s, dy - hh], [x0 + w - 10 * s, dy - hh], -70 * s, L(4));
    balloon([x0 + w * (bi + 0.5) / n, dy - hh], [x0 + w * (bi + 0.5) / n + side * 0, dy - hh - 190 * s], num, L(5));
  }
  const FIGS = { gears: figGears, tower: figTower, box: figBox, dial: figDial, housing: figHousing, truss: figTruss };
  let CUR = null, CT0 = 0;

  // ---------------- lyric layout (cached) ----------------
  const LAY = new Map();
  function lineLayout(cue, li, maxW, hero) {
    const key = cue.t0 + ':' + li + ':' + maxW; if (LAY.has(key)) return LAY.get(key);
    const words = cue.lines[li].words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    let lay, size;
    // long lines step down further (never below 74 px) until the block fits the sky above the caption band
    for (const sz of hero ? [156, 146, 136, 126, 118, 112, 100, 90, 82, 74] : [130, 122, 116, 110, 98, 88, 80, 74]) {
      lay = M.layoutWords(K, words, { size: sz, family: HAND, tracking: 0.03, maxW, lineH: 1.12, align: 'left' });
      size = sz; if (lay.rows <= 3 || (sz <= 100 && lay.rows * sz * 1.12 <= 520)) break;
    }
    const w = Math.max(...lay.map((q) => q.x + q.width));
    const r = { lay, size, rows: lay.rows, w, h: lay.rows * size * 1.12 };
    LAY.set(key, r); return r;
  }
  function figFor(sec, k) {
    const sets = { verse: ['gears', 'tower', 'box'], pre: ['housing', 'housing', 'gears'], chorus: ['dial', 'gears', 'dial', 'box'], bridge: ['truss', 'tower', 'truss', 'gears'], call: ['dial'], outro: ['gears'] };
    const L = sets[sec] || sets.verse; return L[((k % L.length) + L.length) % L.length];
  }

  function lyricCue(g, cue, c) {
    const { t } = c, sec = cue.section || 'verse', hero = !!cue.hero || sec === 'chorus';
    const li = M.lineAt(cue, t), line = cue.lines[li]; if (!line) return;
    const ci = MAIN.indexOf(cue);
    const outro = sec === 'outro';
    const side = outro ? 1 : (li + ci) % 2 ? -1 : 1; // 1: text left, figure right
    const maxW = outro ? 980 : sec === 'call' ? 1500 : 960;
    const Lo = lineLayout(cue, li, maxW, hero);
    const tx0 = sec === 'call' ? (W - Lo.w) / 2 : side > 0 ? 150 : W - 150 - Lo.w;
    const cap = capAt(t);
    const cy = sec === 'call' ? 420 : 470;
    const top = Math.max(MG + 40, cy - Lo.h / 2) + Lo.size * 0.82;
    const size = Lo.size;
    // lettering guide lines appear first (drawn on from the left), on the line's entrance
    const lineT0 = Math.min(line.t0, line.words[0] ? line.words[0].s : line.t0) - 0.32;
    const nx = cue.lines[li + 1];
    const exitAt = nx ? nx.t0 - 0.3 : cue.t1 - 0.14;
    const xq = M.ease.inExpo(M.map(t, exitAt, exitAt + 0.14));
    const gu = M.ease.outCubic(M.map(t, lineT0, lineT0 + 0.3));
    CUR = cue; CT0 = lineT0; CT = t;
    K.save();
    if (xq > 0) { K.globalAlpha = 1 - xq; }
    for (let r = 0; r < Lo.rows; r++) {
      const rw = Math.max(...Lo.lay.filter((q) => q.row === r).map((q) => q.x + q.width));
      const by = top + r * size * 1.12;
      ln([[tx0 - 14, by + 6], [tx0 + (rw + 28) * 1, by + 6]], { w: LW.hair, a: 0.45, u: gu, nib: false });
      ln([[tx0 - 14, by - size * 0.72], [tx0 + rw + 14, by - size * 0.72]], { w: LW.hair, a: 0.28, u: gu, nib: false });
    }
    // words written on at their sung timestamps (lead 60 ms), unsung words wait as faint pencil
    let lastBox = null;
    for (const w of Lo.lay) {
      const x = tx0 + w.x, y = top + w.y, b = bare(w.w);
      const wl = t - (w.s - 0.06);
      const o = { size, family: HAND, tracking: 0.03 };
      if (wl < 0) { if (gu > 0.9) M.text(K, w.w, x, y, { ...o, color: ink(0.13) }); continue; }
      const dur = Math.min(0.22, Math.max(0.1, (w.e - w.s) * 0.8));
      write(w.w, x, y, o, M.ease.outCubic(M.map(wl, 0, dur)));
      // the team word gets a revision cloud; hero words get a double underline
      if (TEAM.test(b)) revCloud(x - 22, y - size * 0.84, w.width + 44, size * 1.02, M.ease.inOutCubic(M.map(wl, 0.1, 0.55)), 22);
      else if (hero && HERO.test(b)) { const uu = M.ease.outCubic(M.map(wl, 0.08, 0.3)); ln([[x, y + 14], [x + w.width, y + 14]], { w: LW.det, u: uu }); ln([[x, y + 22], [x + w.width * 0.9, y + 22]], { w: LW.hair, u: uu, nib: false }); }
      lastBox = [x, y, w.width];
    }
    K.restore();
    // the figure (other side), drafted one layer per beat from the line's entrance
    if (sec === 'outro') { notesColumn(t, lineT0); }
    else if (sec === 'call') {
      // a single centre line crosses the sheet on the first beat; a balloon per beat counts along it
      const j0 = beatsFrom(lineT0);
      ln([[MG + 20, 760], [W - MG - 20, 760]], { w: LW.det, dash: 'center', u: M.ease.inOutCubic(M.map(t, M.beat(j0), M.beat(j0) + 0.5)) });
      for (let k = 0; k < 8; k++) { const bt = M.beat(j0 + 1 + k); if (t < bt) break; const x = 260 + k * 200; balloon([x, 760], [x, 870], k + 1, M.ease.outCubic(M.map(t, bt - 0.02, bt + 0.25)), 30); }
    } else {
      // song sections pick by line (as tuned); a film without known sections varies by cue as well
      const SECS = { verse: 1, pre: 1, chorus: 1, bridge: 1 };
      const kind = figFor(sec, SECS[sec] ? li + (cue.t0 > 120 ? 1 : 0) : li + ci);
      const fx = side > 0 ? 1475 : 445, fy = 520;
      const L = (i, d = 0.42) => { const j0 = beatsFrom(lineT0); return M.ease.inOutCubic(M.map(t, M.beat(j0 + i) - 0.03, M.beat(j0 + i) + d)); };
      K.save(); if (xq > 0) K.globalAlpha = 1 - xq;
      FIGS[kind](fx, fy, 1.08, L, t, li + 1, side, kind === 'housing' ? line : cue);
      K.restore();
    }
  }
  // the outro reads back every drawing note as a numbered notes column on the right
  function notesColumn(t, t0) {
    const x0 = 1210, x1 = W - MG - 30; let y = 190;
    const p = M.ease.inOutCubic(M.map(t, t0, t0 + 0.4));
    ln([[x0, 150], [x1, 150]], { w: LW.det, u: p }); ln([[x0, 160], [x1, 160]], { w: LW.hair, u: p, nib: false });
    ln([[x0 - 20, 130], [x0 - 20, 900]], { w: LW.hair, dash: 'center', u: p, nib: false });
    CAPS.forEach((cp, i) => {
      const ls = M.wrap(K, cp.text.toUpperCase(), x1 - x0 - 60, { size: 36, family: HAND, tracking: 0.02 });
      const ui = M.map(t, t0 + 0.2 + i * 0.25, t0 + 0.55 + i * 0.25);
      write((i + 1) + '.', x0, y + 36, { size: 36, family: HAND }, ui > 0 ? 1 : 0);
      ls.forEach((l, k) => { write(l, x0 + 50, y + 36 + k * 44, { size: 36, family: HAND, tracking: 0.02 }, M.clamp(ui * ls.length - k)); });
      y += ls.length * 44 + 22;
    });
  }

  // ---------------- title: the sheet header ----------------
  function titleCue(g, cue, c) {
    const { t } = c, L0 = cue.t0 === 0 ? c.lt + 3.2 : c.lt;
    CT = t; CUR = cue;
    const x = 150;
    const text = (cue.text || TL.title || '').toUpperCase();
    const to = { family: HAND, tracking: 0.06 };
    let size = Math.min(230, M.fit(K, text, 1620, to, 96, 230)), lines = [text];
    // a header too long for one line wraps (up to three lines) instead of running off the sheet
    if (M.measure(K, text, { ...to, size }) > 1620) {
      for (const sz of [150, 136, 124, 112, 100, 96]) { size = sz; lines = M.wrap(K, text, 1620, { ...to, size }); if (lines.length <= 3) break; }
    }
    const lh = size * 1.06, y0 = 400 - (lines.length - 1) * lh * 0.55, yl = y0 + (lines.length - 1) * lh;
    if (cue.kicker) write(cue.kicker.toUpperCase(), x + 4, y0 - size - 34, { size: 32, family: TECH, weight: 600, tracking: 0.26 }, M.ease.outCubic(M.map(L0, 0.0, 0.35)));
    let tw = 0;
    lines.forEach((l, i) => { tw = Math.max(tw, write(l, x, y0 + i * lh, { ...to, size }, M.ease.inOutSine(M.map(L0, 0.1 + i * 0.3, 0.1 + i * 0.3 + Math.min(1.1, l.length * 0.05))))); });
    const uu = M.ease.inOutCubic(M.map(L0, 0.9, 1.5));
    ln([[x, yl + 32], [x + tw, yl + 32]], { w: LW.out, u: uu }); ln([[x, yl + 44], [x + tw, yl + 44]], { w: LW.hair, u: uu, nib: false });
    if (cue.sub) {
      const so = { size: 36, family: TECH, weight: 600, tracking: 0.18 };
      const sl = M.wrap(K, cue.sub.toUpperCase(), lines.length > 1 ? 1150 : 1620, so);
      sl.forEach((l, i) => write(l, x + 4, yl + 108 + i * 48, so, M.ease.outCubic(M.map(L0, 1.3 + i * 0.2, 1.9 + i * 0.2))));
    }
    // a figure drafts itself in the lower right
    const j0 = beatsFrom(cue.t0 - 0.01);
    // one layer per beat, but a short header cue (slow or sparse beats) still finishes its figure before it cuts
    const lat = (i) => Math.min(M.beat(j0 + i), cue.t0 + Math.max(0.3, cue.t1 - cue.t0 - 0.6) * i / 6);
    const Lf = (i) => cue.t0 === 0 ? 1 : M.ease.inOutCubic(M.map(t, lat(i) - 0.03, lat(i) + 0.42));
    CT0 = cue.t0 - 2;
    if (cue.t0 === 0) figGears(1480, 760, 0.9, Lf, t, 1, 1);
    else figBox(1480, 700, 0.85, Lf, t, 2, 1);
  }

  // ---------------- fact: hollow hatched block letters, measured ----------------
  function factCue(g, cue, c) {
    const { t, lt, dur } = c;
    CT = t; CUR = cue;
    const big = cue.big.toUpperCase();
    const size = Math.min(320, M.fit(K, big, 1300, { family: BLOCK, weight: 500, tracking: 0.04 }, 160, 320));
    const cy = 520;
    const q = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
    K.save(); K.globalAlpha = 1 - q;
    const j0 = beatsFrom(cue.t0);
    const at = (i, d = 0.45) => M.ease.inOutCubic(M.map(t, M.beat(j0 + i) - 0.05, M.beat(j0 + i) + d));
    // centre line across, the baseline
    ln([[MG + 40, cy + 40], [W - MG - 40, cy + 40]], { w: LW.hair, dash: 'center', u: M.ease.inOutCubic(M.map(lt, 0, 0.35)) });
    const w = blockText(big, W / 2, cy, size, M.ease.inOutSine(M.map(lt, 0.05, 0.6)), at(1, 0.5));
    // dimension measures the claim; the kicker is its label
    const xa = W / 2 - w / 2, xb = W / 2 + w / 2, ytop = cy - size * 0.74;
    if (cue.kicker) dim([xa, ytop], [xb, ytop], -70, at(2, 0.5), cue.kicker.toUpperCase(), { size: 42, inline: true });
    // label lettered below, with a leader + balloon
    const lines = M.wrap(K, cue.label.toUpperCase(), 1400, { size: 60, family: HAND, tracking: 0.02 });
    lines.forEach((l, i) => write(l, W / 2, cy + 150 + i * 70, { size: 60, family: HAND, tracking: 0.02, align: 'center' }, M.ease.outCubic(M.map(lt, 0.55 + i * 0.2, 0.95 + i * 0.2))));
    if (cue.note) write(cue.note.toUpperCase(), W / 2, cy + 150 + lines.length * 70 + 40, { size: 32, family: TECH, weight: 600, tracking: 0.16, align: 'center' }, M.ease.outCubic(M.map(lt, 1.1, 1.5)));
    K.restore();
  }

  // ---------------- facts: a revision table filling row by row ----------------
  function factsCue(g, cue, c) {
    const { t, lt, dur } = c;
    CT = t; CUR = cue;
    const i = Math.max(0, M.lastOf(cue.items, t)), it = cue.items[i];
    const q = M.ease.inExpo(M.map(lt, dur - 0.18, dur));
    K.save(); K.globalAlpha = 1 - q;
    if (cue.kicker) write(cue.kicker.toUpperCase(), 150, 170, { size: 34, family: TECH, weight: 600, tracking: 0.26 }, M.ease.outCubic(M.map(lt, 0, 0.3)));
    // current item: hollow block letters, re-drafted on its own time
    const ilt = t - it.t + 0.05;
    // the table: one row per item (at least four), kept above any drawing note at the bottom of the sheet
    const NR = Math.max(4, cue.items.length);
    const cp = capAt(t), yb0 = cp ? H - MG - 20 - capBoxH(cp) - 24 : H - MG - 10;
    const rh = M.clamp((yb0 - 560) / NR, 56, 82), y0 = Math.min(560, yb0 - NR * rh), by = Math.min(430, y0 - 130);
    const bs = Math.min(230, (by - 190) / 0.74, M.fit(K, it.big, 1500, { family: BLOCK, weight: 500, tracking: 0.04 }, 120, 230));
    const bw = blockText(it.big.toUpperCase(), W / 2, by, bs, M.ease.outCubic(M.map(ilt, 0, 0.22)), M.ease.outCubic(M.map(ilt, 0.18, 0.45)));
    dim([W / 2 - bw / 2, by - bs * 0.74], [W / 2 + bw / 2, by - bs * 0.74], -40, M.ease.outCubic(M.map(ilt, 0.1, 0.4)));
    const x0 = 360, x1 = W - 360, fsb = Math.min(52, rh * 0.64), fsl = Math.min(46, rh * 0.56);
    const tu = M.ease.inOutCubic(M.map(lt, 0, 0.4));
    ln(rectP(x0, y0, x1 - x0, rh * NR), { w: LW.det, closed: true, u: tu });
    ln([[x0 + 110, y0], [x0 + 110, y0 + rh * NR]], { w: LW.hair, u: tu }); ln([[x0 + 600, y0], [x0 + 600, y0 + rh * NR]], { w: LW.hair, u: tu });
    for (let k = 1; k < NR; k++) ln([[x0, y0 + rh * k], [x1, y0 + rh * k]], { w: LW.hair, u: tu, nib: false });
    cue.items.forEach((itm, k) => {
      const rl = t - itm.t + 0.05; if (rl < 0) return;
      const yb = y0 + rh * k + rh * 0.68, uu = M.ease.outCubic(M.map(rl, 0, 0.2));
      // revision triangle with the row number
      const tc = [x0 + 55, y0 + rh * k + rh / 2];
      const ts = rh / 82;
      const tri = [[tc[0], tc[1] - 26 * ts], [tc[0] + 26 * ts, tc[1] + 20 * ts], [tc[0] - 26 * ts, tc[1] + 20 * ts]];
      ln(tri, { w: LW.thin, closed: true, u: uu });
      if (uu > 0.6) M.text(K, String(k + 1), tc[0], tc[1] + 14 * ts, { size: 30 * ts, family: HAND, color: ink(1), align: 'center' });
      const bo = { size: fsb, family: HAND, tracking: 0.03 }, lo = { size: fsl, family: HAND, tracking: 0.03 };
      bo.size = Math.min(fsb, M.fit(K, itm.big.toUpperCase(), 450, bo, 30, fsb)); lo.size = Math.min(fsl, M.fit(K, String(itm.label || '').toUpperCase(), x1 - x0 - 650, lo, 28, fsl));
      write(itm.big.toUpperCase(), x0 + 136, yb, bo, uu);
      if (itm.label) write(itm.label.toUpperCase(), x0 + 626, yb, lo, M.ease.outCubic(M.map(rl, 0.08, 0.3)));
      if (k === i) { ln([[x1 + 20, yb - 16], [x1 + 70, yb - 16]], { w: LW.det, u: uu }); arrow([x1 + 14, yb - 16], [1, 0], 20, 7); }
    });
    K.restore();
  }

  const capBoxH = (cue) => M.wrap(K, String(cue.text || '').toUpperCase(), 760, { size: 44, family: HAND, tracking: 0.03 }).length * 54 + 40;
  // ---------------- caption: a drawing note in a double-ruled box ----------------
  function captionCue(g, cue, c) {
    const { t, lt, dur } = c;
    const main = c.cue; let side = 1;
    if (main && main.type === 'lyric') { const li = M.lineAt(main, t); side = main.section === 'outro' ? 1 : (li + MAIN.indexOf(main)) % 2 ? -1 : 1; }
    const n = CAPS.indexOf(cue) + 1;
    const o = { size: 44, family: HAND, tracking: 0.03 };
    const ls = M.wrap(K, cue.text.toUpperCase(), 760, o);
    const tw = Math.max(...ls.map((l) => M.measure(K, l, o)));
    const bw = tw + 130 + 50, bh = ls.length * 54 + 40;
    const bx = side > 0 ? 150 : W - 150 - bw, by = H - MG - 20 - bh;
    const p = M.ease.outCubic(M.map(lt, 0, 0.3)), q = M.ease.inExpo(M.map(lt, dur - 0.18, dur));
    if (q >= 1) return;
    K.save(); K.globalAlpha = 1 - q;
    knockRect(bx, by, bw, bh, 0.82 * p);
    // a light translucent note box (on the main canvas, under the ink)
    ln(rectP(bx, by, bw, bh), { w: LW.det, closed: true, u: p });
    ln(rectP(bx + 8, by + 8, bw - 16, bh - 16), { w: LW.hair, closed: true, u: p, nib: false });
    ln([[bx + 96, by + 8], [bx + 96, by + bh - 8]], { w: LW.hair, u: p, nib: false });
    if (p > 0.5) M.text(K, String(n), bx + 52, by + bh / 2 + 18, { size: 54, family: HAND, color: ink(1), align: 'center' });
    // leader tick up toward the drawing
    ln([[bx + bw - 40, by], [bx + bw - 10, by - 46], [bx + bw + 40, by - 46]], { w: LW.hair, u: M.ease.outCubic(M.map(lt, 0.2, 0.5)) });
    ls.forEach((l, k) => write(l, bx + 124, by + 20 + 44 + k * 54, o, M.ease.outCubic(M.map(lt, 0.15 + k * 0.2, 0.5 + k * 0.2))));
    K.restore();
    g.save(); g.globalAlpha = (1 - q) * p * 0.07; g.fillStyle = '#E7F0F9'; g.fillRect(bx, by, bw, bh); g.restore();
  }

  // ---------------- end card: header, notes, the machine running, one red stamp ----------------
  let STAMPST = null;
  function ctaCue(g, cue, c) {
    const { t, lt } = c;
    CT = t; CUR = cue;
    const head = cue.text || TL.title || (MAIN.find((q) => q.type === 'title' && q.text) || {}).text || '';
    const parts = (cue.sub || '').split(' · ').map((s) => s.trim()).filter(Boolean);
    const x = 150, HW = parts.length ? 960 : 1560;
    if (cue.kicker) write(cue.kicker.toUpperCase(), x + 4, 170, { size: 30, family: TECH, weight: 600, tracking: 0.22 }, M.ease.outCubic(M.map(lt, 0.1, 0.5)));
    let tw = 0;
    const ho = { family: HAND, tracking: 0.05 };
    const src = head.split('|').map((s) => s.trim().toUpperCase()).filter(Boolean);
    let hs = Math.min(140, ...src.map((l) => M.fit(K, l, HW, ho, 96, 140))), lines = src;
    // a line that does not fit at 96 px wraps instead of running into the notes column
    if (src.some((l) => M.measure(K, l, { ...ho, size: hs }) > HW)) {
      for (const sz of [120, 108, 96]) { hs = sz; lines = src.flatMap((l) => M.wrap(K, l, HW, { ...ho, size: sz })); if (lines.length <= 4) break; }
    }
    const lh = lines.length > 2 ? hs * 1.1 : 150;
    lines.forEach((l, i) => { tw = Math.max(tw, write(l, x, 320 + i * lh, { size: hs, family: HAND, tracking: 0.05 }, M.ease.inOutSine(M.map(lt, 0.2 + i * 0.6, 0.85 + i * 0.6)))); });
    const uy = 320 + (Math.max(1, lines.length) - 1) * lh + 30;
    const uu = M.ease.inOutCubic(M.map(lt, 1.5, 2.0));
    if (tw > 0) { ln([[x, uy], [x + tw, uy]], { w: LW.out, u: uu }); ln([[x, uy + 12], [x + tw, uy + 12]], { w: LW.hair, u: uu, nib: false }); }
    // notes column: the sub, one numbered note per part (no sub: no column, the machine takes the right side)
    const nx0 = 1220, nx1 = W - MG - 30; let y = 210;
    const np = M.ease.inOutCubic(M.map(lt, 1.0, 1.4));
    if (parts.length) { ln([[nx0, 150], [nx1, 150]], { w: LW.det, u: np }); ln([[nx0, 160], [nx1, 160]], { w: LW.hair, u: np, nib: false }); }
    parts.forEach((pt, i) => {
      const ls = M.wrap(K, pt.toUpperCase(), nx1 - nx0 - 60, { size: 40, family: HAND, tracking: 0.02 });
      const ui = M.map(lt, 1.3 + i * 0.35, 1.75 + i * 0.35);
      write((i + 1) + '.', nx0, y + 30, { size: 40, family: HAND }, ui > 0 ? 1 : 0);
      ls.forEach((l, k) => write(l, nx0 + 50, y + 30 + k * 48, { size: 40, family: HAND, tracking: 0.02 }, M.clamp(ui * ls.length - k)));
      y += ls.length * 48 + 26;
    });
    // the machine runs, lower left
    const j0 = beatsFrom(cue.t0 + 0.2);
    CT0 = cue.t0;
    const Lg = (i) => M.ease.inOutCubic(M.map(t, M.beat(j0 + i) - 0.03, M.beat(j0 + i) + 0.42));
    if (parts.length || lines.length > 2) figGears(470, 790, 0.62, Lg, t, 1, -1);
    else figGears(cue.date ? 560 : 1420, cue.date ? 800 : 740, cue.date ? 0.62 : 0.9, Lg, t, 1, -1);
    // the stamp lands on a downbeat after the notes
    const D = M.A.downbeats; let tl = cue.t0 + 3.2; for (const d of D) if (d >= cue.t0 + 3.2) { tl = d; break; }
    STAMPST = cue.date ? { t: tl, text: cue.date.toUpperCase() } : null;
  }
  function drawStamp(g, t) {
    const S = STAMPST; if (!S) return;
    const dt = t - S.t; if (dt < -0.35) return;
    const cx = 1420, cy = 840, rot = -0.08;
    const fall = M.clamp(-dt / 0.35); // 1 → 0 as it falls
    const sc = 1 + 0.35 * M.ease.inCubic(fall);
    const o = { size: 70, family: TECH, weight: 700, tracking: 0.08 };
    const tw = M.measure(g, S.text, o), bw = tw + 100, bh = 170;
    g.save();
    if (dt < 0) {
      // the stamp is still lifted: its shadow darkens paper and lines alike, sharpening as it nears
      g.translate(cx + 40 * fall, cy + 50 * fall); g.rotate(rot); g.scale(sc, sc);
      g.filter = `blur(${4 + 22 * fall}px)`; g.fillStyle = `rgba(3,8,24,${0.55 - 0.3 * fall})`; g.fillRect(-bw / 2, -bh / 2, bw, bh); g.filter = 'none';
      g.restore(); return;
    }
    g.translate(cx, cy); g.rotate(rot);
    const a = 0.94;
    g.globalAlpha = a; g.strokeStyle = STAMP; g.lineWidth = 9; g.strokeRect(-bw / 2, -bh / 2, bw, bh);
    g.lineWidth = 3; g.strokeRect(-bw / 2 + 14, -bh / 2 + 14, bw - 28, bh - 28);
    M.text(g, S.text, 0, 25, { ...o, color: STAMP, align: 'center' });
    // rubber-stamp ink breakup: the paper grain shows through
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 1;
    g.restore();
    // ink breakup via paper-coloured specks over the stamp area (deterministic)
    const r = M.rng(91); g.save(); g.translate(cx, cy); g.rotate(rot);
    g.fillStyle = 'rgba(20,48,104,0.55)';
    for (let i = 0; i < 260; i++) { const px = (r() - 0.5) * bw, py = (r() - 0.5) * bh, s = 1 + r() * 3; g.fillRect(px, py, s, s * (0.5 + r())); }
    g.restore();
  }

  // ---------------- background & composite ----------------
  function bg(g, c) {
    CAM = camFor(c);
    const P = PAPER[CAM.paper];
    g.drawImage(P, -CAM.ox, -CAM.oy);
    K.setTransform(1, 0, 0, 1, 0, 0); K.globalAlpha = 1; K.globalCompositeOperation = 'source-over'; K.clearRect(0, 0, W, H);
    NIBS = []; STAMPST = null; CT = c.t;
    if (!INKPAT) INKPAT = K.createPattern(INKTILE, 'repeat');
    INKPAT.setTransform(new DOMMatrix([1, 0, 0, 1, -CAM.ox, -CAM.oy]));
    if (!c.cue) idle(c);
  }
  // no main cue on screen (before the first cue, or in a gap): a finished sheet, never a blank one —
  // the header (the film's title) before the first cue, and the machine running in the corner
  function idle(c) {
    const t = c.t; CT = t; CT0 = -10; CUR = null;
    const first = MAIN[0];
    if (!first || t < first.t0) {
      const head = (TL.title || (MAIN.find((q) => q.type === 'title' && q.text) || {}).text || M.keyWords().join(' ')).toUpperCase();
      if (head) {
        const o = { family: HAND, tracking: 0.06 };
        let size = Math.min(200, M.fit(K, head, 1620, o, 96, 200)), ls = [head];
        if (M.measure(K, head, { ...o, size }) > 1620) for (const sz of [140, 120, 100, 96]) { size = sz; ls = M.wrap(K, head, 1620, { ...o, size }); if (ls.length <= 3) break; }
        let tw = 0; ls.forEach((l, i) => { tw = Math.max(tw, write(l, 150, 400 + i * size * 1.06, { ...o, size }, 1)); });
        const yl = 400 + (ls.length - 1) * size * 1.06;
        ln([[150, yl + 32], [150 + tw, yl + 32]], { w: LW.out }); ln([[150, yl + 44], [150 + tw, yl + 44]], { w: LW.hair, nib: false });
      }
    }
    figGears(1480, 760, 0.9, () => 1, t, 1, 1);
  }
  function post(g, c) {
    // ink breakup by paper grain (in sheet coordinates so it stays on the paper)
    // soft bleed (mipmap-like), then the crisp line
    BK.clearRect(0, 0, W / 6, H / 6); BK.drawImage(INKC, 0, 0, W / 6, H / 6);
    g.save(); g.globalAlpha = 0.3; g.globalCompositeOperation = 'lighter'; g.drawImage(BLEED, 0, 0, W, H); g.restore();
    g.drawImage(INKC, 0, 0);
    // glowing nibs at the heads of strokes being drawn
    g.save(); g.globalCompositeOperation = 'screen';
    for (const [x, y] of NIBS) { const gr = g.createRadialGradient(x, y, 0, x, y, 18); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.3, 'rgba(231,240,249,0.4)'); gr.addColorStop(1, 'rgba(231,240,249,0)'); g.fillStyle = gr; g.fillRect(x - 18, y - 18, 36, 36); }
    g.restore();
    drawStamp(g, c.t);
    g.drawImage(VIG, 0, 0);
  }

  window.STYLE = {
    name: 'blueprintfilm',
    fonts: [`400 100px "${HAND}"`, `600 30px "${TECH}"`, `700 30px "${TECH}"`, `500 100px "${BLOCK}"`],
    bg,
    cues: { title: titleCue, lyric: lyricCue, fact: factCue, facts: factsCue, caption: captionCue, cta: ctaCue },
    post,
  };
})();
