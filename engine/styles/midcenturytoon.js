/* STYLE: midcenturytoon — 1950s flat-colour limited animation, told like a classroom set-up film.
 * Ported from Lemo-Opuscar "Mid-century Cartoon" (MIT, (c) 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar,
 * styles/midcentury-toon. Techniques re-implemented from STYLE.md (no story, characters or shots copied):
 *   - every fill is a separate colour cel printed a few px down-right of its ink line, re-rolled on twos (12 fps);
 *   - ink is a breathing pressure ribbon with deliberate breaks (cached Path2D per shape);
 *   - flat shade planes clipped inside a shape, dry-brush tooth inside fills, paper finish + warm vignette;
 *   - rooms are one colour plane, a darker floor band and a horizon line with gaps; ornaments are 4-point
 *     sparkles, starbursts, sunburst rays, atoms, kidneys, polka dots;
 *   - manual grammar: round call-outs with leader lines, ink medallions, curved manual arrows, star-bullet tags,
 *     a glove hand that pokes on the downbeat, a paper caption card with turning stars;
 *   - two-plate lettering: a slab in ink over an off-register colour plate; script kickers.
 * Type: Fraunces 900 (for Alfa Slab One), Shrikhand (for Oleo Script), Plus Jakarta Sans 600/700 (for Jost).
 * Accent (one meaning: the team / the call): tomato coral #E4613F, as the plate under hero words, the CTA ribbon badge.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const P = {
    paper: '#F4EAD5', paperD: '#E6D8BC', cream: '#FBF6EA', ink: '#2B2420', inkSoft: '#4A3F38', inkMid: '#5E524A',
    coral: '#E4613F', coralD: '#B8452B', mustard: '#E8B43A', mustardD: '#C08A1E', mustardL: '#F3D37F',
    teal: '#3FA7A0', tealD: '#257A74', tealL: '#8ACFC6', blue: '#7F9CC0', blueL: '#B5C8DE',
    avocado: '#A7AE5B', avocadoL: '#CBD08E', pink: '#F0B4A8', pinkD: '#D98F82', plum: '#6E4A6B',
  };
  // one ground per scene: wall tint, ray tint (lighter), floor shade (darker)
  const GR = {
    mustard: ['#E8B43A', '#F0C55C', '#D29E2E'],
    teal: ['#8ACFC6', '#A6DCD4', '#6DB9AF'],
    blue: ['#B5C8DE', '#C9D8EA', '#97AECB'],
    avocado: ['#CBD08E', '#D9DDA8', '#B2B871'],
    pink: ['#F0B4A8', '#F6C9BF', '#DE998B'],
    paper: ['#F4EAD5', '#FBF4E4', '#E3D3B3'],
  };
  const SLAB = 'Fraunces', SCRIPT = 'Shrikhand', SANS = 'Plus Jakarta Sans';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');
  const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, seed) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i, seed) * (1 - u) + hash(i + 1, seed) * u; };
  const twos = (t) => Math.floor(t * 12 + 1e-6) / 12;
  const back = (u, s = 2.2) => { u = M.clamp(u) - 1; return 1 + u * u * ((s + 1) * u + s); };
  let CLK = 0;
  // register offset of a colour cel: down-right, jitter re-rolled on twos
  const reg = (seed, k = 1) => { const f = Math.floor(CLK * 12 + 1e-6); return [(6 + (hash(f, seed) - 0.5) * 3.2) * k, (4 + (hash(f, seed + 9) - 0.5) * 3.2) * k]; };

  // ---------- geometry ----------
  function spline(pts, closed = true, n = 8) {
    const out = [], N = pts.length, get = (i) => closed ? pts[(i + N) % N] : pts[Math.max(0, Math.min(N - 1, i))];
    const segs = closed ? N : N - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
      }
    }
    if (!closed) out.push(pts[N - 1]);
    return out;
  }
  const ell = (cx, cy, rx, ry, n = 64, rot = 0) => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; o.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); } return o; };
  const rrect = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); const o = []; const c = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]]; for (const [cx, cy, a0] of c) for (let i = 0; i <= 6; i++) { const a = a0 + Math.PI / 2 * i / 6; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
  const starPts = (cx, cy, r, n, inner, rot = 0) => { const o = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n - Math.PI / 2, rr = i % 2 ? r * inner : r; o.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } return o; };
  const toPath = (pts, closed = true) => { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); if (closed) p.closePath(); return p; };

  // ---------- textures (built once, seeded) ----------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  const R0 = M.rng(4848);
  // dry-brush tooth: short horizontal flecks
  const TOOTH = mk(512, 512, (x) => {
    for (let i = 0; i < 3400; i++) { const px = R0() * 512, py = R0() * 512, l = 2 + R0() * 9, a = (R0() - 0.5) * 0.35; x.strokeStyle = `rgba(40,25,15,${0.05 + R0() * 0.14})`; x.lineWidth = 0.6 + R0() * 1.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    for (let i = 0; i < 2200; i++) { const px = R0() * 512, py = R0() * 512, r = 0.4 + R0() * 1.2; x.fillStyle = `rgba(255,250,236,${0.1 + R0() * 0.3})`; x.beginPath(); x.ellipse(px, py, r * 1.6, r, 0.1, 0, TAU); x.fill(); }
  });
  // paper finish: mottling and fibres (per-pixel once at load, 1/2 res)
  const PAPER = mk(960, 540, (x, w, h) => {
    const img = x.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const v = (vn(X / 13 + vn(y / 40, 3) * 3, 1) * 0.5 + vn(y / 13 + X * 0.002, 2) * 0.5 - 0.5) * 40 + (hash(X, y) - 0.5) * 22, i = (y * w + X) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 128 + v; img.data[i + 3] = 255; }
    x.putImageData(img, 0, 0);
    for (let i = 0; i < 500; i++) { const px = R0() * w, py = R0() * h, a = R0() * TAU, l = 4 + R0() * 9; x.strokeStyle = R0() < 0.5 ? 'rgba(90,80,60,0.3)' : 'rgba(255,255,245,0.4)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  });
  const VIG = mk(W / 2, H / 2, (x, w, h) => { const gr = x.createRadialGradient(w / 2, h * 0.48, h * 0.42, w / 2, h * 0.5, h * 1.05); gr.addColorStop(0, 'rgba(110,80,50,0)'); gr.addColorStop(1, 'rgba(110,80,50,1)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  let TP = null;
  const tooth = (g) => TP || (TP = g.createPattern(TOOTH, 'repeat'));
  // dry-brush cel plates: the base colour laid with a loaded brush, streaks and starved gaps baked in (seeded, once)
  const PLT = new Map();
  function plateTile(base) {
    const r = M.rng(base.length * 97 + parseInt(base.slice(1), 16) % 997);
    return mk(512, 512, (x) => {
      x.fillStyle = base; x.fillRect(0, 0, 512, 512);
      // dry-brush passes: long soft strokes that break up as the brush starves; drawn wrapped so the tile has no seam
      const stroke = (px, py, l, w, col) => { for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { let xx = px + ox; const end = px + ox + l; while (xx < end) { const seg = 8 + r() * 40; x.fillStyle = col; x.fillRect(xx, py + oy + (r() - 0.5) * 0.8, Math.min(seg, end - xx), w); xx += seg + (r() < 0.35 ? 3 + r() * 14 : 0); } } };
      for (let i = 0; i < 70; i++) stroke(r() * 512, r() * 512, 80 + r() * 260, 2 + r() * 5, `rgba(90,55,25,${0.035 + r() * 0.05})`);
      for (let i = 0; i < 60; i++) stroke(r() * 512, r() * 512, 40 + r() * 200, 1 + r() * 2.5, `rgba(255,250,236,${0.06 + r() * 0.1})`);
      x.globalAlpha = 0.9; x.drawImage(TOOTH, 0, 0);
    });
  }
  const plate = (g, base) => { let pt = PLT.get(base); if (!pt) { pt = g.createPattern(plateTile(base), 'repeat'); PLT.set(base, pt); } return pt; };

  // ---------- ink ribbon (cached Path2D) ----------
  const INK = new Map();
  function ribbon(pts, w, o = {}) {
    const { closed = false, seed = 1, breaks = 0.16, wob = 0.4, taper = true } = o;
    const Pp = closed ? [...pts, pts[0]] : pts;
    const L = [0]; for (let i = 1; i < Pp.length; i++) L.push(L[i - 1] + Math.hypot(Pp[i][0] - Pp[i - 1][0], Pp[i][1] - Pp[i - 1][1]));
    const total = L[L.length - 1], path = new Path2D(); if (total < 1) return path;
    const n = Math.max(2, Math.ceil(total / Math.max(2, Math.min(w * 0.9, total / 500))));
    const S = []; let j = 0;
    for (let i = 0; i <= n; i++) { const d = total * i / n; while (j < L.length - 2 && L[j + 1] < d) j++; const u = (d - L[j]) / Math.max(1e-6, L[j + 1] - L[j]); S.push([Pp[j][0] + (Pp[j + 1][0] - Pp[j][0]) * u, Pp[j][1] + (Pp[j + 1][1] - Pp[j][1]) * u, d]); }
    const wid = (d) => { let k = 1 + wob * (vn(d / (w * 14), seed) - 0.5) * 2; if (taper && !closed) k *= Math.min(1, 0.3 + Math.min(d, total - d) / (w * 4) * 0.7); return Math.max(0.1, k) * w * 0.5; };
    const runs = []; let cur = [];
    for (const s of S) { const gap = breaks > 0 && vn(s[2] / (w * 9) + seed * 3.7, seed + 50) < breaks * 0.62; if (gap) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(s); }
    if (cur.length > 1) runs.push(cur);
    for (const run of runs) {
      const lf = [], rt = [];
      for (let i = 0; i < run.length; i++) { const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const r = wid(run[i][2]); lf.push([run[i][0] + nx * r, run[i][1] + ny * r]); rt.push([run[i][0] - nx * r, run[i][1] - ny * r]); }
      path.moveTo(lf[0][0], lf[0][1]); for (let i = 1; i < lf.length; i++) path.lineTo(lf[i][0], lf[i][1]); for (let i = rt.length - 1; i >= 0; i--) path.lineTo(rt[i][0], rt[i][1]); path.closePath();
      const a = run[0], b = run[run.length - 1], ra = wid(a[2]), rb = wid(b[2]);
      path.moveTo(a[0] + ra, a[1]); path.arc(a[0], a[1], ra, 0, TAU); path.moveTo(b[0] + rb, b[1]); path.arc(b[0], b[1], rb, 0, TAU);
    }
    return path;
  }
  // a shape in this style, built once per key: {pts, fill path, ink path}
  const SH = new Map();
  function shp(key, build, line = 4, o = {}) {
    let s = SH.get(key); if (s) return s;
    const pts = build();
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    s = { fill: toPath(pts, o.closed !== false), ink: line > 0 ? ribbon(pts, line, { closed: o.closed !== false, seed: o.seed ?? key.length, breaks: o.breaks ?? 0.18, wob: o.wob ?? 0.4 }) : null, bb: [x0, y0, x1, y1] };
    SH.set(key, s); return s;
  }
  // draw: colour cel off-register, shade planes, tooth, then the ink cel on the line
  function draw(g, s, o = {}) {
    const off = o.off || reg(o.seed ?? 3, o.regK ?? (o.big ? 1.45 : 1));
    if (o.shadow) { g.save(); g.translate(off[0] + o.shadow, off[1] + o.shadow); g.globalAlpha *= 0.45; g.fillStyle = o.shadowColor || 'rgba(70,45,25,0.6)'; g.fill(s.fill); g.restore(); }
    if (o.fill) {
      g.save(); g.translate(off[0], off[1]); g.fillStyle = o.big ? plate(g, o.fill) : o.fill; g.fill(s.fill);
      g.clip(s.fill);
      if (o.shade) { g.fillStyle = o.shade; g.fill(o.shadePath); }
      if (o.big) { // one flat shade plane, a crescent down-right, clipped inside the shape
        const [x0, y0, x1, y1] = s.bb, d = Math.max(8, Math.min(x1 - x0, y1 - y0) * 0.07);
        g.fillStyle = o.bigShade || P.paperD; g.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
        g.translate(-d, -d); g.fillStyle = plate(g, o.fill); g.fill(s.fill); g.translate(d, d);
      }
      if (o.grain !== 0) { g.globalAlpha *= o.grain ?? 0.55; g.fillStyle = tooth(g); const [x0, y0, x1, y1] = s.bb; g.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8); }
      g.restore();
    }
    if (s.ink && o.line !== false) { g.fillStyle = o.ink || P.ink; g.fill(s.ink); }
  }
  // ---------- ornaments ----------
  function sparkle(g, cx, cy, r, rot, fill, a = 1) {
    g.save(); g.globalAlpha *= a; g.fillStyle = fill; g.beginPath();
    for (let i = 0; i < 4; i++) { const an = rot + i * Math.PI / 2 - Math.PI / 2, b = an + Math.PI / 4; g.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); g.lineTo(cx + Math.cos(b) * r * 0.13, cy + Math.sin(b) * r * 0.13); }
    g.closePath(); g.fill(); g.restore();
  }
  const RAYP = new Map();
  function rays(g, cx, cy, n, r, fill, rot, a = 1, r0 = 0) {
    const key = n + ':' + r0; let p = RAYP.get(key);
    if (!p) { p = new Path2D(); for (let i = 0; i < n; i++) { const a0 = i * TAU / n, a1 = a0 + TAU / n * 0.5; p.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0); p.lineTo(Math.cos(a0) * 3000, Math.sin(a0) * 3000); p.lineTo(Math.cos(a1) * 3000, Math.sin(a1) * 3000); p.lineTo(Math.cos(a1) * r0, Math.sin(a1) * r0); p.closePath(); } RAYP.set(key, p); }
    g.save(); g.globalAlpha *= a; g.translate(cx, cy); g.rotate(rot); g.fillStyle = fill; g.fill(p); g.restore();
  }
  // radial dash ring (the poster's sunburst ring around a badge)
  function dashRing(g, cx, cy, r, n, len, w, color, k = 1) {
    g.save(); g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath();
    for (let i = 0; i < n; i++) { const a = i / n * TAU; g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * (r + len * k), cy + Math.sin(a) * (r + len * k)); }
    g.stroke(); g.restore();
  }
  function dots(g, x0, y0, w, h, step, r, color, a = 1) {
    g.save(); g.globalAlpha *= a; g.fillStyle = color; g.beginPath();
    for (let y = y0, k = 0; y < y0 + h; y += step, k++) for (let x = x0 + (k % 2) * step / 2; x < x0 + w; x += step) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
    g.fill(); g.restore();
  }

  // ---------- two-plate lettering ----------
  function tt(g, str, x, y, o) {
    const size = o.size, st = { size, family: o.family || SLAB, weight: o.weight ?? 900, tracking: o.tracking || 0, align: o.align, style: o.style };
    if (o.plate) { const [dx, dy] = reg(o.seed ?? 5, Math.max(0.6, size / 100)); M.text(g, str, x + dx, y + dy, { ...st, color: plate(g, o.plate) }); }
    return M.text(g, str, x, y, { ...st, color: o.color || P.ink });
  }
  const meas = (g, str, size, family = SLAB, weight = 900, tracking = 0) => M.measure(g, str, { size, family, weight, tracking });

  // ---------- manual pieces ----------
  // ink pill with paper caps (the "SET UP IN 3 STEPS" slab)
  function pill(g, str, cx, cy, size, a = 1, o = {}) {
    const tr = 0.16, w = meas(g, str, size, SANS, 700, tr) + size * 1.6, h = size * 1.9;
    g.save(); g.globalAlpha *= a;
    const s = shp('pill' + Math.round(w) + ':' + Math.round(h), () => rrect(-w / 2, -h / 2, w, h, h / 2), 0);
    g.translate(cx, cy); g.fillStyle = o.bg || P.ink; g.fill(s.fill);
    M.text(g, str, 0, size * 0.36, { size, family: SANS, weight: 700, tracking: tr, color: o.fg || P.cream, align: 'center' });
    g.restore();
    return w;
  }
  // the largest pill text size (down to 22) whose pill fits maxW
  const pillSize = (g, str, size, maxW) => { while (size > 22 && meas(g, str, size, SANS, 700, 0.16) + size * 1.6 > maxW) size -= 1; return size; };
  // paper tag with a star bullet
  function tag(g, str, x, y, size, p, seed, o = {}) {
    const tw = meas(g, str, size, SANS, 600), w = tw + size * 2.6, h = size * 1.9;
    if (p <= 0) return w;
    g.save(); g.translate(x + w / 2, y + h / 2); g.scale(p, p); g.translate(-w / 2, -h / 2);
    const s = shp('tag' + Math.round(w) + ':' + Math.round(h) + ':' + seed, () => rrect(0, 0, w, h, 14), 3.2, { seed, breaks: 0.12 });
    draw(g, s, { fill: o.bg || P.cream, seed, grain: 0, big: true, regK: 1.2 });
    sparkle(g, size * 0.95, h / 2, size * 0.5, CLK * 1.5, o.star || P.tealD);
    M.text(g, str, size * 1.75, h / 2 + size * 0.36, { size, family: SANS, weight: 600, color: P.ink });
    g.restore();
    return w;
  }
  // round call-out: paper disc, broken ink ring, offset cel; optional leader line to (lx,ly)
  function callout(g, cx, cy, r, seed, p, fill = P.cream, lead) {
    if (p <= 0) return;
    if (lead) { const s = shp('lead' + seed + ':' + lead.join(','), () => spline([[lead[0], lead[1]], [(lead[0] + cx) / 2, (lead[1] + cy) / 2 + 30], [lead[0] < cx ? cx - r * 0.7 : cx + r * 0.7, cy + r * 0.72]], false, 12), 3.5, { closed: false, seed, breaks: 0 }); g.save(); g.globalAlpha *= M.clamp(p); g.fillStyle = P.ink; g.fill(s.ink); g.beginPath(); g.arc(lead[0], lead[1], 9, 0, TAU); g.fill(); g.restore(); }
    g.save(); g.translate(cx, cy); g.scale(p, p);
    const s = shp('co' + Math.round(r) + ':' + seed, () => ell(0, 0, r, r, 96), 5, { seed, breaks: 0.22 });
    draw(g, s, { fill, seed, shadow: 10, grain: 0, big: true });
    const s2 = shp('co2' + Math.round(r) + ':' + seed, () => ell(0, 0, r * 0.93, r * 0.93, 96), 2.2, { seed: seed + 3, breaks: 0.35 });
    g.fillStyle = P.ink; g.globalAlpha *= 0.55; g.fill(s2.ink);
    g.restore();
  }
  // ink medallion with a paper sparkle; accent plate when 'on'
  function medallion(g, cx, cy, r, p, seed, on) {
    if (p <= 0) return;
    g.save(); g.translate(cx, cy); g.scale(p, p);
    const s = shp('med' + Math.round(r), () => ell(0, 0, r, r, 64), 0);
    const [dx, dy] = reg(seed, 1.2);
    g.fillStyle = on ? P.coral : P.cream; g.save(); g.translate(dx, dy); g.fill(s.fill); g.restore();
    g.fillStyle = P.ink; g.fill(s.fill);
    sparkle(g, 0, 0, r * 0.62, 0, P.cream);
    g.restore();
  }
  // curved manual arrow that draws on; dashed shaft, solid head in a cel
  function arrow(g, x0, y0, x1, y1, u, seed, bend = 0.3) {
    if (u <= 0) return;
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, mx = (x0 + x1) / 2 + nx * L * bend, my = (y0 + y1) / 2 + ny * L * bend;
    const q = (t) => [(1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * my + t * t * y1];
    g.save(); g.fillStyle = P.ink;
    const nD = 9; for (let i = 0; i < nD; i++) { const a = i / nD, b = a + 0.55 / nD; if (a > u * 0.9) break; const A = q(a), B = q(Math.min(b, u * 0.9)); g.beginPath(); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = P.ink; g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); }
    if (u > 0.5) {
      const T = q(u), T0 = q(u - 0.04), an = Math.atan2(T[1] - T0[1], T[0] - T0[0]), hs = 26 * M.clamp((u - 0.5) * 3);
      g.translate(T[0], T[1]); g.rotate(an);
      const hp = toPath([[0, 0], [-hs * 1.1, -hs * 0.62], [-hs * 0.78, 0], [-hs * 1.1, hs * 0.62]]);
      const [ox, oy] = reg(seed); g.save(); g.translate(ox * 0.6, oy * 0.6); g.fillStyle = P.coral; g.fill(hp); g.restore(); g.lineWidth = 3; g.lineJoin = 'round'; g.stroke(hp);
    }
    g.restore();
  }
  // the four-finger glove hand, pointing along +x; pose changes on twos
  const HAND = [[-70, -36], [-30, -44], [6, -40], [30, -33], [92, -32], [104, -24], [94, -15], [36, -13], [44, -4], [42, 8], [30, 12], [38, 18], [36, 30], [24, 34], [26, 42], [10, 48], [-22, 50], [-58, 46], [-72, 34]];
  function hand(g, x, y, rot, s, seed) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
    const cuff = shp('cuff', () => rrect(-112, -40, 44, 82, 10), 3.5, { seed: 71, breaks: 0.1 });
    draw(g, cuff, { fill: P.cream, seed, grain: 0.3, regK: 0.7 });
    const hs = shp('hand', () => spline(HAND, true, 6), 4, { seed: 72, breaks: 0.12, wob: 0.35 });
    if (!SH.has('handshade')) SH.set('handshade', { fill: toPath(spline([[-70, 20], [10, 30], [40, 30], [36, 30], [24, 34], [26, 42], [10, 48], [-22, 50], [-58, 46], [-72, 34]], true, 4)) });
    draw(g, hs, { fill: P.cream, seed: seed + 1, grain: 0.3, regK: 0.7, shade: P.paperD, shadePath: SH.get('handshade').fill });
    g.strokeStyle = P.ink; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(8, -12); g.lineTo(36, -12); g.moveTo(6, 10); g.lineTo(30, 13); g.moveTo(4, 30); g.lineTo(24, 33); g.moveTo(-40, -20); g.quadraticCurveTo(-30, -6, -14, -4); g.stroke();
    g.restore();
  }

  // ---------- scenes ----------
  const lineIdx = (cue, t) => { let k = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.25 <= t) k = i; }); return k; };
  const mainAt = (t) => { let m = null; for (const c of MAIN) if (t >= c.t0 && t < c.t1) m = c; return m; };
  const chorusN = (cue) => MAIN.filter((c) => c.type === 'lyric' && c.section === 'chorus' && c.t0 < cue.t0).length;
  const nth = (cue) => MAIN.filter((c) => c.type === cue.type && c.t0 < cue.t0).length;
  // ground key + change time for the main cue at t
  function sceneAt(t) {
    const cue = mainAt(t);
    if (!cue) { // no cue (before the first one, or a gap): a held sunburst stage, never a bare plane
      const prev = MAIN.filter((c) => c.t1 <= t + 1e-6).pop(), gi = MAIN.filter((c) => c.t1 <= t + 1e-6).length;
      return { key: ['paper', 'blue', 'avocado', 'pink'][gi % 4], t0: prev ? prev.t1 : 0, kind: 'idle', cue: null, k: gi, first: !prev };
    }
    const n = nth(cue);
    if (cue.type === 'title') return { key: 'mustard', t0: cue.t0, kind: 'rays', cue, k: n };
    if (cue.type === 'fact') return { key: ['teal', 'blue', 'avocado', 'pink', 'teal', 'mustard'][n % 6], t0: cue.t0, kind: 'fact', cue, k: n };
    if (cue.type === 'facts') return { key: 'paper', t0: cue.t0, kind: 'facts', cue, k: n };
    if (cue.type === 'cta') return { key: 'paper', t0: cue.t0, kind: 'cta', cue, k: n };
    const sec = cue.section || 'verse', k = lineIdx(cue, t), lt0 = Math.max(cue.t0, cue.lines[k].t0 - 0.25);
    const seq = { verse: ['teal', 'avocado', 'blue', 'paper', 'pink'], pre: ['blue', 'teal', 'avocado', 'pink'], chorus: ['mustard', 'pink', 'teal', 'mustard', 'blue', 'mustard', 'pink', 'mustard'], call: ['paper'], bridge: ['blue', 'blue', 'teal', 'teal', 'blue', 'blue', 'teal'], outro: ['pink', 'mustard', 'pink', 'mustard'] }[sec] || ['teal'];
    return { key: seq[(k + n) % seq.length], t0: k === 0 ? cue.t0 : lt0, kind: sec, cue, k, cut: k === 0 ? 'iris' : 'wipe' };
  }
  const HOR = 862;
  function flat(g, key) {
    const c = GR[key]; g.fillStyle = c[0]; g.fillRect(0, 0, W, H); g.fillStyle = c[2]; g.fillRect(0, HOR, W, H - HOR);
  }
  function horizon(g, seed) {
    const s = shp('hor' + seed, () => [[-30, HOR + 1], [W * 0.5, HOR - 1], [W + 30, HOR + 1]], 4, { closed: false, seed, breaks: 0.3, wob: 0.3 });
    g.fillStyle = P.ink; g.fill(s.ink);
  }
  function sceneBg(g, sc, c) {
    const t = c.t, col = GR[sc.key], lt = t - sc.t0;
    g.fillStyle = col[0]; g.fillRect(0, 0, W, H);
    const tw = twos(t), db = M.lastOf(M.A.downbeats, t), bt = M.lastOf(M.A.beats, t);
    const notch = (db + M.ease.inOutCubic(M.clamp((t - (M.A.downbeats[db] || 0)) / 0.3))) * (TAU / 60);
    switch (sc.kind) {
      case 'rays': rays(g, W / 2, H * 0.56, 30, 0, col[1], twos(t) * 0.04, 0.9); break;
      case 'chorus': rays(g, W / 2, H * 0.6, 30, 0, col[1], (chorusN(sc.cue) % 2 ? -1 : 1) * notch * 2, 1); break;
      case 'outro': rays(g, W * 0.5, H * 0.5, 36, 0, col[1], notch, 1); break;
      case 'pre': dots(g, 0, 0, W, HOR, 70, 6, col[2], 0.45); break;
      case 'call': {
        const ph = M.clamp((t - (M.A.beats[bt] || 0)) / 0.42);
        for (let i = 9; i >= 0; i--) { g.fillStyle = (i + bt) % 2 ? GR.teal[1] : GR.paper[0]; g.beginPath(); g.arc(W / 2, H * 0.47, Math.max(0, (i + M.ease.outQuint(ph)) * 130), 0, TAU); g.fill(); }
        break;
      }
      case 'bridge': route(g, t, sc); break;
      case 'idle': idle(g, t, sc, col); break;
      case 'cta': dots(g, MG, MG, W - 2 * MG, HOR - MG - 40, 90, 4, col[2], 0.6); break;
    }
    g.save(); g.globalAlpha = 0.5; g.fillStyle = tooth(g); g.fillRect(0, 0, W, HOR); g.restore();
    if (sc.kind !== 'bridge') {
      g.fillStyle = col[2]; g.fillRect(0, HOR, W, H - HOR);
      g.save(); g.globalAlpha = 0.6; g.fillStyle = tooth(g); g.fillRect(0, HOR, W, H - HOR); g.restore();
      if (sc.kind === 'cta') {
        const s = shp('wave', () => { const o = []; for (let x = -30; x <= W + 30; x += 12) o.push([x, HOR + 34 + Math.sin(x / 34) * 9]); return o; }, 3.4, { closed: false, seed: 81, breaks: 0.1 });
        g.fillStyle = P.coralD; g.fill(s.ink);
      }
      horizon(g, 11 + (sc.k % 3));
    }
    void tw; void lt;
  }
  // bridge: the payoff — a flow route of lanes laid one region per beat, reading as a textile
  const LANES = (() => { const r = M.rng(77), out = []; for (let i = 0; i < 11; i++) { const y0 = 40 + i * 98, ph = r() * TAU, amp = 22 + r() * 16; const pts = []; for (let x = -40; x <= W + 40; x += 30) pts.push([x, y0 + Math.sin(x / 210 + ph) * amp + Math.sin(x / 90 + ph * 2) * 6]); out.push(pts); } return out; })();
  const LCOL = [P.mustardL, P.cream, GR.teal[1], P.pink, GR.avocado[1], P.cream];
  function route(g, t, sc) {
    const cue = sc.cue, b0 = M.lastOf(M.A.beats, cue.t0), bn = M.lastOf(M.A.beats, t) - b0;
    for (let i = 0; i < LANES.length - 1; i++) {
      const on = bn >= i * 0.5 - 0.5; if (!on) continue;
      const bt = M.A.beats[b0 + Math.ceil(i * 0.5)] || cue.t0, u = M.clamp((t - bt) / 0.35);
      const top = LANES[i], bot = LANES[i + 1];
      const s = shp('lane' + i, () => [...top, ...bot.slice().reverse()], 0);
      g.save(); g.beginPath(); g.rect(0, 0, W * M.ease.outQuint(u) + 1, H); g.clip();
      const [dx, dy] = reg(i + 20, 0.8); g.translate(dx, dy); g.fillStyle = LCOL[i % LCOL.length]; g.fill(s.fill);
      // polka dots or stripes inside alternate lanes
      g.clip(s.fill); if (i % 3 === 1) dots(g, 0, top[0][1] - 40, W, 140, 46, 5, P.coralD, 0.5); else if (i % 3 === 2) { g.globalAlpha = 0.35; g.fillStyle = P.tealD; for (let x = 0; x < W; x += 40) g.fillRect(x, top[0][1] - 60, 8, 220); }
      g.restore();
      const li = shp('laneink' + i, () => top, 3.6, { closed: false, seed: 90 + i, breaks: 0.2 });
      g.save(); g.beginPath(); g.rect(0, 0, W * M.ease.outQuint(u) + 1, H); g.clip(); g.fillStyle = P.ink; g.fill(li.ink); g.restore();
    }
  }

  // idle stage: slow sunburst, a paper call-out with one ornament, sparkles; the film's own title before the first cue
  function idle(g, t, sc, col) {
    rays(g, W / 2, H * 0.5, 30, 0, col[1], twos(t) * 0.03, 0.9);
    const p = sc.first ? 1 : back((t - sc.t0) / 0.3);
    callout(g, W / 2, 470, 250, 90 + sc.k % 4, p, P.cream);
    const ttl = sc.first ? String(TL.title || '').trim() : '';
    if (!ttl && p > 0.2) ornament(g, sc.k % 5, W / 2, 470, 150, t, 95 + sc.k, false, Math.min(1, p));
    if (ttl) { const L = M.wrap(g, ttl, 900, { size: 96, family: SLAB, weight: 900 }), s = Math.min(96, ...L.map((l) => M.fit(g, l, 420, { family: SLAB, weight: 900 }, 44, 96))); L.forEach((l, i) => tt(g, l, W / 2, 470 - (L.length - 1) * s * 0.55 + i * s * 1.1 + s * 0.36, { size: s, plate: P.coral, align: 'center', seed: 300 + i })); }
    for (let i = 0; i < 4; i++) { const sx = [300, 1600, 420, 1480][i], sy = [250, 300, 760, 740][i]; sparkle(g, sx, sy, 40 + 14 * (i % 2), twos(t) * 0.6 * (i % 2 ? 1 : -1), i % 2 ? P.cream : P.coral, 1); }
  }

  // ---------- lyric text ----------
  const LAYC = new Map();
  function lay(g, key, words, maxW, sizes, maxRows = 3, maxH = 560) {
    let L = LAYC.get(key); if (L) return L;
    const extra = []; for (let s = sizes[sizes.length - 1] * 0.92; s >= 60; s *= 0.92) extra.push(Math.round(s));
    const all = [...sizes.map((s) => [s, maxRows]), ...extra.map((s) => [s, maxRows + 3])];
    for (const [s, mr] of all) { const lw = M.layoutWords(g, words, { size: s, family: SLAB, weight: 900, maxW, lineH: 1.1 }); L = { L: lw, s, w: Math.max(...lw.map((w) => w.x + w.width)), h: (lw.rows - 1) * s * 1.1 + s * 0.72 }; if (lw.rows <= mr && L.w <= maxW && L.h <= maxH) break; }
    LAYC.set(key, L); return L;
  }
  function words(g, T, ox, oy, t, o = {}) {
    const lead = 0.06;
    for (let i = 0; i < T.L.length; i++) {
      const w = T.L[i], x = ox + w.x, y = oy + w.y, lt = t - w.s + lead;
      if (lt < 0) { M.text(g, w.w, x, y, { size: T.s, family: SLAB, weight: 900, color: P.inkMid }); continue; }
      const hero = HERO.test(w.w) || o.allHero;
      const k = 0.55 + 0.45 * back(lt / 0.22, 2.6);
      g.save(); g.translate(x + w.width / 2, y - T.s * 0.32); g.scale(k, k); g.translate(-(x + w.width / 2), -(y - T.s * 0.32));
      tt(g, w.w, x, y, { size: T.s, plate: hero ? P.coral : (o.plate || P.cream), seed: i * 7 + 3 });
      g.restore();
    }
  }
  // wrap a label without ever breaking inside a date or a number group (prefer a break before 'by'/'for')
  const MON = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
  function safeWrap(g, str, maxW, size) {
    const ws = str.split(' '), ok = (i) => !(/^\d/.test(ws[i]) || (MON.test(ws[i - 1]) && ws[i - 1].length > 2 && /^[A-Z]/.test(ws[i - 1])));
    let best = null;
    for (let i = 1; i < ws.length; i++) { if (!ok(i)) continue; const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' '); const wa = meas(g, a, size, SANS, 600), wb = meas(g, b, size, SANS, 600); if (wa > maxW || wb > maxW) continue; const sc = Math.abs(wa - wb) - (/^(by|for|in|on)$/i.test(ws[i]) ? 400 : 0); if (!best || sc < best[0]) best = [sc, [a, b]]; }
    return best ? best[1] : M.wrap(g, str, maxW, { size, family: SANS, weight: 600 });
  }
  const capOn = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);

  window.STYLE = {
    name: 'midcenturytoon',
    fonts: [`900 100px "${SLAB}"`, `400 80px "${SCRIPT}"`, `600 40px "${SANS}"`, `700 30px "${SANS}"`],
    bg(g, c) {
      CLK = c.t;
      const sc = sceneAt(c.t);
      const lt = c.t - sc.t0, D = 0.32;
      if (lt < D && sc.t0 > 0.05) {
        const prev = sceneAt(sc.t0 - 0.02);
        flat(g, prev.key); horizon(g, 11);
        const u = M.ease.outQuint(M.clamp(twos(lt) / D + 0.1));
        g.save(); g.beginPath();
        if (sc.cut === 'wipe') { if (sc.k % 2) g.rect(0, H * (1 - u), W, H * u + 1); else g.rect(0, 0, W * u + 1, H); g.clip(); sceneBg(g, sc, c); g.restore(); }
        else {
          g.rect(0, 0, W, HOR - 2); g.clip(); g.beginPath(); g.arc(W / 2, H * 0.47, u * 1150 + 1, 0, TAU); g.clip(); sceneBg(g, sc, c); g.restore();
          g.save(); g.beginPath(); g.rect(0, HOR - 2, W * u + 1, H - HOR + 2); g.clip(); sceneBg(g, sc, c); g.restore();
          g.save(); g.beginPath(); g.rect(0, 0, W, HOR - 2); g.clip(); g.strokeStyle = P.ink; g.lineWidth = 5; g.beginPath(); g.arc(W / 2, H * 0.47, u * 1150 + 1, 0, TAU); g.stroke(); g.restore();
        }
      } else sceneBg(g, sc, c);
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c;
        const first = cue.t0 < 0.05, LT = first ? lt + 1.4 : lt;
        const out = M.ease.inExpo(M.map(lt, dur - 0.22, dur)), A = 1 - out;
        // stage disc + sparkles
        const db = M.lastOf(M.A.downbeats, t);
        callout(g, W / 2, 500, 330, 31, back((LT - 0.05) / 0.3) * (1 - out * 0.6));
        dashRing(g, W / 2, 500, 355, 44, 16 + 10 * c.down, 7, P.mustardD, A);
        for (let i = 0; i < 4; i++) { const r = M.rng(i * 31 + 5); const sx = [300, 1600, 420, 1480][i], sy = [250, 300, 760, 740][i]; sparkle(g, sx, sy, (36 + r() * 30) * (0.7 + 0.3 * ((db + i) % 2)), twos(t) * 0.6 * (i % 2 ? 1 : -1), i % 2 ? P.cream : P.coral, A); }
        const words2 = cue.text.split(' ');
        const rows = words2.length <= 2 ? [cue.text] : [words2.slice(0, Math.ceil(words2.length / 2)).join(' '), words2.slice(Math.ceil(words2.length / 2)).join(' ')];
        let size = Math.min(...rows.map((r) => M.fit(g, r, 1500, { family: SLAB, weight: 900 }, 90, first ? 200 : 170)));
        if (size <= 90.5 && rows.some((r) => meas(g, r, size) > 1500)) { // too long for two rows: wrap, shrinking only as far as needed
          for (let s = 120; s >= 64; s -= 4) { const L = M.wrap(g, cue.text, 1500, { size: s, family: SLAB, weight: 900 }); rows.length = 0; rows.push(...L); size = s; if (L.length <= 4 && L.every((l) => meas(g, l, s) <= 1500)) break; }
        }
        const kick = cue.kicker, ks = Math.min(74, M.fit(g, cue.kicker || '', 1600, { family: SCRIPT, weight: 400 }, 40, 74));
        const yk = 250;
        if (kick) { const p = M.clamp((LT - 0.1) / 0.45) * A; g.save(); const kw = meas(g, kick, ks, SCRIPT, 400); g.beginPath(); g.rect(W / 2 - kw / 2 - 20, yk - ks, (kw + 40) * p, ks * 1.6); g.clip(); tt(g, kick, W / 2, yk, { size: ks, family: SCRIPT, weight: 400, plate: P.coral, align: 'center', seed: 2 }); g.restore(); }
        let y = 420 + size * 0.72;
        if (rows.length > 1) y = 380 + size * 0.72;
        if (rows.length > 2) y = 500 - (rows.length * size * 1.08) / 2 + size * 0.72;
        rows.forEach((r, i) => {
          const p = back((LT - 0.25 - i * 0.12) / 0.28) * A; if (p <= 0) { y += size * 1.08; return; }
          g.save(); g.translate(W / 2, y - size * 0.35); g.scale(p, p); tt(g, r, 0, size * 0.35, { size, plate: P.cream, align: 'center', seed: 10 + i }); g.restore();
          y += size * 1.08;
        });
        if (cue.sub) { const p = back((LT - 0.6) / 0.25) * A; if (p > 0) { const su = cue.sub.toUpperCase(), ps = pillSize(g, su, 30, W - 2 * MG - 40); g.save(); g.translate(W / 2, Math.min(y + 30, HOR - 40)); g.scale(p, p); pill(g, su, 0, 0, ps); g.restore(); } }
      },

      lyric(g, cue, c) {
        const { t } = c;
        const sec = cue.section || 'verse', hero = !!cue.hero, n = nth(cue);
        const k = lineIdx(cue, t), line = cue.lines[k];
        const next = cue.lines[k + 1];
        const exitT = next ? Math.max(line.t1 + 0.1, next.t0 - 0.25) : cue.t1;
        const out = M.ease.inExpo(M.map(t, exitT - 0.15, exitT)), A = 1 - out;
        const lt = t - Math.max(cue.t0, line.t0 - 0.25);
        const cap = capOn(line.t0 - 0.3, exitT + 0.3);
        const db = M.lastOf(M.A.downbeats, t), dbt = M.A.downbeats[db] || 0, dl = t - dbt;
        const seed = k + n * 7 + Math.round(cue.t0);
        let T, ox, oy, maxW;
        if (sec === 'verse') {
          // text block left; a round call-out on the right with one ornament; the glove hand pokes on the downbeat
          maxW = 1080;
          T = lay(g, line.text + 'v', line.words, maxW, [150, 136, 124, 116, 110], 3);
          ox = MG + 30; oy = 450 - T.h / 2 + T.s * 0.72;
          const cx = 1500, cy = 440, r = 270;
          // the call-out, its ornament and the hand are one group: in with the cue, out with the cue
          const gIn = back((t - cue.t0) / 0.3), gOut = M.ease.inExpo(M.map(t, cue.t1 - 0.15, cue.t1)), pin = gIn * (1 - gOut);
          callout(g, cx, cy, r, 40 + n % 5, pin, P.cream);
          const op = back(lt / 0.3, 2.6) * (1 - gOut);
          if (pin > 0.2 && op > 0) ornament(g, (seed % 5), cx, cy, r * 0.62, t, seed, false, op * Math.min(1, pin));
          // between lines: a dashed manual arrow from the held line to the picture
          if (next && next.t0 - line.t1 > 0.6) { const au = M.ease.outQuint(M.clamp((t - line.t1 - 0.05) / 0.4)) * A; const ay = Math.min(HOR - 50, oy - T.s * 0.72 + T.h + 95); if (au > 0) arrow(g, ox + 40, ay, cx - r * 0.78, cy + r * 0.72, au, 300 + k, 0.14); }
          // hand: anticipation (pull back), fast jab on the downbeat, settle — on twos
          const hl = twos(dl), ant = M.clamp(1 - Math.abs(hl - 0) / 0.12), jab = M.ease.outQuint(M.clamp(hl / 0.2)) * (1 - M.ease.inOutSine(M.clamp((hl - 0.2) / 0.5)));
          const hx = 1700 - jab * 70 + ant * 14, hy = 780 - jab * 70 + ant * 14;
          if (pin > 0.6) hand(g, hx, hy, -2.3, 1.15, seed);
        } else if (sec === 'pre') {
          // a row of ink medallions, one stamped per line, joined by manual arrows
          const N = cue.lines.length, gap = Math.min(300, (W - 2 * MG - 160) / Math.max(1, N - 1)), x0 = W / 2 - (N - 1) * gap / 2;
          for (let i = 0; i < N; i++) {
            const st = Math.max(cue.t0, cue.lines[i].t0 - 0.25); if (t < st) continue;
            const p = back((t - st) / 0.25, 3);
            medallion(g, x0 + i * gap, 210, 70, p, 50 + i, i === k);
            if (i > 0) arrow(g, x0 + (i - 1) * gap + 90, 190, x0 + i * gap - 92, 190, M.ease.outQuint(M.clamp((t - st + 0.1) / 0.35)), 60 + i, -0.35);
          }
          maxW = 1560;
          T = lay(g, line.text + 'p', line.words, maxW, [150, 136, 124, 116, 110], 2, 480);
          ox = W / 2 - T.w / 2; oy = 560 - T.h / 2 + T.s * 0.72;
        } else if (sec === 'chorus' || sec === 'outro') {
          maxW = 1480;
          T = lay(g, line.text + 'c', line.words, maxW, [186, 170, 156, 140, 126, 116], 3);
          ox = W / 2 - T.w / 2; oy = 450 - T.h / 2 + T.s * 0.72;
          // starbursts pop on downbeats around the block, sparkles twinkle on beats
          const pb = back(dl / 0.25, 3) * (1 - 0.15 * M.clamp(dl / 0.4));
          const sx = [W / 2 - T.w / 2 - 70, W / 2 + T.w / 2 + 70], sy = [oy - T.s * 0.9, oy + T.h - T.s * 0.2];
          for (let i = 0; i < 2; i++) {
            const bx = M.clamp(sx[(db + i) % 2], MG + 70, W - MG - 70), by = M.clamp(sy[i], MG + 70, 800);
            const s = shp('burst' + (i + db % 3), () => starPts(0, 0, 70, 12 + (db % 3) * 2, 0.55), 3.5, { seed: 100 + i });
            g.save(); g.translate(bx, by); g.scale(pb, pb); g.rotate(twos(t) * 0.3); draw(g, s, { fill: i ? P.cream : P.mustardL, seed: 100 + i, grain: 0.3 }); g.restore();
          }
          for (let i = 0; i < 5; i++) { const r = M.rng(seed * 11 + i), x = MG + 60 + r() * (W - 2 * MG - 120), y = MG + 30 + r() * 120 + (i % 2) * 640; const on = (c.beatIdx + i) % 3 === 0; sparkle(g, x, M.clamp(y, MG + 30, 820), on ? 44 : 24, twos(t) * (i % 2 ? 0.5 : -0.5), i % 2 ? P.cream : P.ink, A * 0.9); }
        } else if (sec === 'call') {
          maxW = 1300;
          T = lay(g, line.text + 'k', line.words, maxW, [170, 150, 130], 2);
          const p = back(lt / 0.3);
          g.save(); g.translate(W / 2, 470); g.scale(p, p);
          const s = shp('calldisc', () => rrect(-T.w / 2 - 90, -T.h / 2 - 80, T.w + 180, T.h + 160, 90), 5, { seed: 120 });
          draw(g, s, { fill: P.cream, seed: 120, shadow: 12, grain: 0, big: true }); g.restore();
          ox = W / 2 - T.w / 2; oy = 470 - T.h / 2 + T.s * 0.72;
        } else { // bridge: paper card over the textile route
          maxW = 1240;
          T = lay(g, line.text + 'b', line.words, maxW, [150, 136, 124, 116, 110], 2);
          const cw = T.w + 160, ch = T.h + 130, cx = k % 2 ? W - MG - 40 - cw : MG + 40, cy = 450 - ch / 2;
          const p = back(lt / 0.28);
          g.save(); g.translate(cx + cw / 2, cy + ch / 2); g.scale(p, p);
          const s = shp('bcard' + Math.round(cw) + ':' + Math.round(ch), () => rrect(-cw / 2, -ch / 2, cw, ch, 26), 4.5, { seed: 130 + k });
          draw(g, s, { fill: P.cream, seed: 130, shadow: 12, grain: 0, big: true }); g.restore();
          ox = cx + 80; oy = cy + 65 + T.s * 0.72;
        }
        if (cap && oy + T.h - T.s * 0.72 > 800) oy = 800 - T.h + T.s * 0.72;
        if (lt < 0 || A <= 0) return;
        g.save();
        if (out > 0) { const cxw = ox + T.w / 2; g.translate(cxw, oy); g.scale(1, 1 - out); g.translate(-cxw, -oy); }
        words(g, T, ox, oy, t, { plate: sec === 'call' ? P.pink : P.cream });
        g.restore();
        void hero; void maxW;
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c;
        const n = nth(cue);
        const out = M.ease.inExpo(M.map(lt, dur - 0.2, dur)), A = 1 - out;
        const right = n % 2 === 0;
        const cx = right ? 1460 : 460, cy = 470, r = 250;
        const tx = right ? MG + 30 : 900;
        const big = cue.big, bs = Math.min(230, M.fit(g, big, 860, { family: SLAB, weight: 900 }, 110, 230));
        // kicker in script
        const ks = 64, ky = 300;
        const kp = M.clamp((lt - 0.05) / 0.35);
        if (cue.kicker) { g.save(); g.globalAlpha *= A; const kw = meas(g, cue.kicker, ks, SCRIPT, 400); g.beginPath(); g.rect(tx - 10, ky - ks * 1.1, (kw + 40) * kp, ks * 1.7); g.clip(); tt(g, cue.kicker, tx, ky, { size: ks, family: SCRIPT, weight: 400, plate: P.coral, seed: 4 }); g.restore(); }
        const by = ky + 40 + bs * 0.74;
        const bp = back((lt - 0.18) / 0.28, 2.6) * A;
        if (bp > 0) { const bw = meas(g, big, bs); g.save(); g.translate(tx + bw / 2, by - bs * 0.35); g.scale(bp, bp); tt(g, big, -bw / 2, bs * 0.35, { size: bs, plate: P.cream, seed: 8 }); g.restore(); }
        // call-out with an ornament, leader to the label tag; tag pops on the first beat after 0.5 s
        const pin = back((lt - 0.1) / 0.32) * (1 - out);
        const b1 = M.A.beats[M.lastOf(M.A.beats, cue.t0 + 0.45) + 1] || cue.t0 + 0.6;
        const tp = back((t - b1 + 0.04) / 0.25, 2.8) * A;
        const room = right ? cx - r - 50 - tx : W - MG - tx;
        let ls = 44; while (ls > 38 && meas(g, cue.label, ls, SANS, 600) + ls * 2.6 > room) ls -= 2;
        const lines = meas(g, cue.label, ls, SANS, 600) + ls * 2.6 <= room ? [cue.label] : safeWrap(g, cue.label, room - ls * 2.6, ls);
        let ly = by + 70;
        lines.forEach((l, i) => { tag(g, l, tx, ly + i * 100, ls, back((t - b1 + 0.04 - i * 0.08) / 0.25, 2.8) * A, 140 + i); });
        const w0 = lines.length ? meas(g, lines[0], ls, SANS, 600) + ls * 2.6 : 0; void room;
        callout(g, cx, cy, r, 60 + n, pin, P.cream, tp > 0.5 ? [right ? tx + w0 + 22 : tx - 22, ly + ls * 0.95] : null);
        if (pin > 0.2) ornament(g, (n + 2) % 5, cx, cy, r * 0.62, t, 70 + n, false, pin);
        if (cue.note) { const p = back((lt - 0.9) / 0.25) * A; if (p > 0) { g.save(); const w = meas(g, cue.note.toUpperCase(), 26, SANS, 700, 0.16) + 26 * 1.6; g.translate(M.clamp(cx, MG + w / 2, W - MG - w / 2), cy + r + 70); g.scale(p, p); pill(g, cue.note.toUpperCase(), 0, 0, 26); g.restore(); void w; } }
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        const out = M.ease.inExpo(M.map(lt, dur - 0.2, dur)), A = 1 - out;
        const N = cue.items.length, span = (W - 2 * MG) / N, fills = [P.mustard, P.teal, P.avocado, P.blue];
        if (cue.kicker) { const ks = 70, kw = meas(g, cue.kicker, ks, SCRIPT, 400), p = M.clamp(lt / 0.35); g.save(); g.globalAlpha *= A; g.beginPath(); g.rect(W / 2 - kw / 2 - 20, 120, (kw + 40) * p, 140); g.clip(); tt(g, cue.kicker, W / 2, 200, { size: ks, family: SCRIPT, weight: 400, plate: P.coral, align: 'center', seed: 6 }); g.restore(); }
        cue.items.forEach((it, i) => {
          const cx = MG + span * (i + 0.5), cy = 410, r = Math.min(130, span * 0.36);
          if (t < it.t - 0.05) return;
          const l2 = t - it.t + 0.05, p = back(l2 / 0.25, 2.8) * A;
          if (i > 0 && span - 2 * r - 44 > 30) arrow(g, cx - span + r + 22, cy - 40, cx - r - 22, cy - 40, M.ease.outQuint(M.clamp(l2 / 0.3)), 150 + i, -0.4);
          g.save(); g.translate(cx, cy); g.scale(p, p);
          const s = shp('fc' + i + ':' + Math.round(r), () => ell(0, 0, r, r, 72), 4.5, { seed: 150 + i, breaks: 0.2 });
          draw(g, s, { fill: fills[i % 4], seed: 150 + i, shadow: 9, grain: 0, big: true, bigShade: [P.mustardD, P.tealD, '#848A3E', '#5F7DA3'][i % 4] }); g.restore();
          if (p > 0.2) ornament(g, (i + 1) % 5, cx, cy, r * 0.6, t, 160 + i, true, p);
          const bs = Math.min(76, M.fit(g, it.big, span - 50, { family: SLAB, weight: 900 }, 40, 76));
          const tp = back((l2 - 0.08) / 0.22, 2.4) * A;
          if (tp > 0) {
            g.save(); g.translate(cx, cy + r + 90); g.scale(tp, tp); tt(g, it.big, 0, 0, { size: bs, plate: P.cream, align: 'center', seed: 170 + i });
            const lbl = it.label || '', lsz = Math.max(28, Math.min(40, M.fit(g, lbl, span - 30, { family: SANS, weight: 600 }, 28, 40)));
            const LL = meas(g, lbl, lsz, SANS, 600) > span - 30 ? M.wrap(g, lbl, span - 30, { size: lsz, family: SANS, weight: 600 }) : [lbl];
            LL.forEach((l, j) => M.text(g, l, 0, 66 + j * lsz * 1.15, { size: lsz, family: SANS, weight: 600, color: P.ink, align: 'center' })); g.restore();
          }
        });
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const p = M.ease.outQuint(M.clamp(lt / 0.2)) * (1 - M.ease.inExpo(M.map(lt, dur - 0.15, dur)));
        if (p <= 0) return;
        const s0 = 42, str = cue.text, tw = Math.min(meas(g, str, s0, SANS, 600), W - 2 * MG - 200), size = tw < meas(g, str, s0, SANS, 600) ? s0 * tw / meas(g, str, s0, SANS, 600) : s0;
        const w = tw + 180, h = 88, x = W / 2 - w / 2, y = H - MG - h + (1 - p) * 18;
        g.save(); g.globalAlpha *= M.clamp(p * 1.4);
        const s = shp('cap' + Math.round(w), () => rrect(0, 0, w, h, 18), 3, { seed: 200, breaks: 0.14 });
        g.translate(x, y); draw(g, s, { fill: P.cream, seed: 200, grain: 0, big: true, regK: 1.2 });
        sparkle(g, 48, h / 2, 22, CLK * 1.6, P.tealD); sparkle(g, w - 48, h / 2, 22, -CLK * 1.6, P.tealD);
        M.text(g, str, w / 2, h / 2 + size * 0.36, { size, family: SANS, weight: 600, color: P.ink, align: 'center' });
        g.restore();
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        const kick = cue.kicker, ks = 54;
        if (kick) { const p = M.clamp((lt - 0.1) / 0.5), kw = meas(g, kick, ks, SCRIPT, 400); g.save(); g.beginPath(); g.rect(W / 2 - kw / 2 - 20, 100, (kw + 40) * p, 110); g.clip(); tt(g, kick, W / 2, 170, { size: ks, family: SCRIPT, weight: 400, plate: P.coral, align: 'center', seed: 7 }); g.restore(); }
        const src = String(cue.text || '').split('|').map((s) => s.trim()).filter(Boolean);
        const sparse = !cue.date && !cue.sub;
        // the corner dash-ring badges sit at (230|1690, 300), r ~114: lines in their band keep to ~1100 px
        const BAND0 = 300 - 120, BAND1 = 300 + 120;
        const layout = (maxW) => {
          const size = src.length ? Math.min(...src.map((l) => M.fit(g, l, maxW, { family: SLAB, weight: 900 }, 80, 150))) : 120;
          const bw = maxW - 40;
          const bal = (l) => { const o = { size, family: SLAB, weight: 900 }, n = M.wrap(g, l, bw, o).length; let mw = bw; while (mw > 400 && M.wrap(g, l, mw - 20, o).length === n) mw -= 20; return M.wrap(g, l, mw, o); };
          const lines = src.flatMap((l) => size <= 80.5 && meas(g, l, size) > maxW ? bal(l) : [l]);   // only lines that overflow even at the floor size
          const y0 = sparse ? 470 - (lines.length * size * 1.06) / 2 + size * 0.74 : 240 + size * 0.74;
          // widest line whose cap box falls inside the badges' band
          const wide = Math.max(0, ...lines.map((l, i) => { const by = y0 + i * size * 1.06; return by - size * 0.74 < BAND1 && by + size * 0.26 > BAND0 ? meas(g, l, size) : 0; }));
          return { size, lines, y0, wide };
        };
        let L = layout(1300);
        if (L.wide > 1150) L = layout(1100);
        const badges = L.wide <= 1150;
        let lines = L.lines; const size = L.size;
        let y = L.y0;
        if (!lines.length) { // nothing to say: a closing stage, not an empty page
          const p = back((lt - 0.2) / 0.32);
          callout(g, W / 2, 470, 250, 97, p, P.cream); dashRing(g, W / 2, 470, 272, 40, 16, 7, P.mustardD, M.clamp(p));
          if (p > 0.2) ornament(g, 0, W / 2, 470, 150, t, 98, false, Math.min(1, p));
        }
        lines.forEach((l, i) => {
          const p = back((lt - 0.3 - i * 0.12) / 0.28); if (p <= 0) { y += size * 1.06; return; }
          g.save(); g.translate(W / 2, y - size * 0.35); g.scale(p, p); tt(g, l, 0, size * 0.35, { size, plate: i === 1 ? P.coral : P.cream, align: 'center', seed: 20 + i }); g.restore();
          y += size * 1.06;
        });
        // the date on a pink pennant ribbon with a coral starburst badge
        if (cue.date) {
          const p = back((lt - 0.9) / 0.3, 2.6);
          if (p > 0) {
            const ds = 52, dw = meas(g, cue.date, ds, SLAB, 900) + 140, rh = 100, rx = W / 2 - dw / 2 + 50, ry = y - 10;
            g.save(); g.translate(W / 2, ry + rh / 2); g.scale(p, p); g.translate(-W / 2, -(ry + rh / 2));
            const s = shp('rib' + Math.round(dw), () => [[rx, ry], [rx + dw, ry], [rx + dw - 34, ry + rh / 2], [rx + dw, ry + rh], [rx, ry + rh]], 4, { seed: 210, breaks: 0.12 });
            draw(g, s, { fill: P.pink, seed: 210, shadow: 10, grain: 0, big: true, bigShade: P.pinkD });
            const b = shp('ribb', () => starPts(0, 0, 82, 14, 0.74), 3.6, { seed: 211 });
            g.save(); g.translate(rx - 20, ry + rh / 2); g.rotate(twos(t) * 0.25); draw(g, b, { fill: P.coral, seed: 211 }); g.restore();
            sparkle(g, rx - 20, ry + rh / 2, 40, 0, P.cream);
            tt(g, cue.date, rx + 80, ry + rh / 2 + ds * 0.36, { size: ds, seed: 212 });
            g.restore();
          }
          y += 140;
        }
        const sub = cue.sub ? cue.sub.split(' · ') : [];
        const rows = [sub.slice(0, 2).join(' · '), sub.slice(2).join(' · ')].filter(Boolean);
        rows.forEach((r, i) => { const p = back((lt - 1.4 - i * 0.15) / 0.25); if (p <= 0) return; const ss = Math.max(22, Math.min(30, 30 * 1500 / (meas(g, r.toUpperCase(), 28, SANS, 700, 0.16) + 48))); g.save(); g.translate(W / 2, y + 30 + i * 80); g.scale(p, p); pill(g, r.toUpperCase(), 0, 0, ss); g.restore(); });
        // dash-ring badge with an atom, the closing ornament
        const ap = back((lt - 1.8) / 0.3);
        if (ap > 0 && badges) { g.save(); g.translate(1690, 300); g.scale(ap, ap); dashRing(g, 0, 0, 92, 30, 22, 9, P.mustard); atomOrn(g, 0, 0, 70, t, 220); g.restore(); g.save(); g.translate(230, 300); g.scale(ap, ap); dashRing(g, 0, 0, 92, 30, 22, 9, P.teal); sparkle(g, 0, 0, 70, twos(t) * 0.3, P.ink); g.restore(); }
      },
    },
    post(g, c) {
      g.save();
      g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.24; g.drawImage(PAPER, 0, 0, W, H);
      g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.3; g.drawImage(VIG, 0, 0, W, H);
      g.restore();
      c.M.grain(g, c.W, c.H, Math.floor(c.frame / 2), 0.025);
    },
  };

  // ---------- ornaments inside call-outs ----------
  function atomOrn(g, cx, cy, r, t, seed) {
    const rot = twos(t) * 0.35;
    for (let i = 0; i < 3; i++) {
      const s = shp('orb' + Math.round(r) + ':' + i, () => ell(0, 0, r, r * 0.34, 64), 3.4, { seed: 30 + i, breaks: 0.22 });
      g.save(); g.translate(cx, cy); g.rotate(rot + i * Math.PI / 3); g.fillStyle = P.ink; g.fill(s.ink); g.restore();
    }
    const nuc = shp('nuc' + Math.round(r), () => ell(0, 0, r * 0.17, r * 0.17, 24), 3, { seed: 33, breaks: 0 });
    g.save(); g.translate(cx, cy); draw(g, nuc, { fill: P.coral, seed }); g.restore();
  }
  function ornament(g, kind, cx, cy, r, t, seed, small, k = 1) {
    g.save(); g.translate(cx, cy); g.scale(k, k); cx = 0; cy = 0;
    g.beginPath(); g.arc(0, 0, r * 1.55, 0, TAU); g.clip();
    switch (kind) {
      case 0: atomOrn(g, cx, cy, r, t, seed); break;
      case 1: { // starburst with a sparkle
        const s = shp('ost' + Math.round(r / 4), () => starPts(0, 0, r, 16, 0.62), 4, { seed: seed + 1 });
        g.translate(cx, cy); g.rotate(twos(t) * 0.12); draw(g, s, { fill: P.mustard, seed, grain: 0.4 }); g.rotate(-twos(t) * 0.12);
        sparkle(g, 0, 0, r * 0.55, 0, P.cream); break;
      }
      case 2: { // kidney table with polka dots
        const s = shp('okid' + Math.round(r / 4), () => spline([[-1, -0.1], [-0.6, -0.55], [0.1, -0.45], [0.35, -0.15], [0.8, -0.45], [1.05, 0.05], [0.6, 0.5], [-0.4, 0.5]].map(([x, y]) => [x * r, y * r]), true, 10), 4, { seed: seed + 2 });
        g.translate(cx, cy); g.rotate(-0.15); draw(g, s, { fill: small ? P.cream : P.mustard, seed, grain: 0.4, shadow: 8 });
        g.save(); g.clip(s.fill); dots(g, -r, -r, r * 2, r * 2, r * 0.28, r * 0.05, small ? P.tealD : P.cream, 0.8); g.restore(); break;
      }
      case 3: { // atomic target: concentric cels with polka dots
        g.translate(cx, cy);
        const cols = [P.teal, P.cream, P.coral];
        for (let i = 0; i < 3; i++) { const rr = r * (1 - i * 0.3); const s = shp('otg' + Math.round(r / 4) + ':' + i, () => ell(0, 0, rr, rr, 56), 3.6, { seed: seed + 10 + i, breaks: 0.25 }); draw(g, s, { fill: small && i === 0 ? P.cream : cols[i], seed: seed + i, grain: 0.4 }); }
        g.save(); g.rotate(twos(t) * 0.2); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.fillStyle = P.ink; g.beginPath(); g.arc(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, r * 0.045, 0, TAU); g.fill(); } g.restore();
        sparkle(g, 0, 0, r * 0.26, 0, P.cream); break;
      }
      default: { // sun disc with rays
        g.translate(cx, cy);
        rays(g, 0, 0, 24, 0, P.mustardL, twos(t) * 0.08, 1, r * 0.5);
        const s = shp('osun' + Math.round(r / 4), () => ell(0, 0, r * 0.5, r * 0.5, 48), 4, { seed: seed + 4 });
        draw(g, s, { fill: P.coral, seed, grain: 0.4 }); sparkle(g, 0, 0, r * 0.3, 0, P.cream);
      }
    }
    g.restore();
  }
})();
