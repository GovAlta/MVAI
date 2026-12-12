/* STYLE: engraving — "The Plate Engraves Itself" (ported from Lemo-Opuscar "Copperplate Engraving",
 * MIT, © 2026 LemoLab, github.com/lemomo-ai/lemo-opuscar, styles/engraving).
 * Laid cream paper F1E8D2 with a pressed plate mark; one warm near-black ink 1C1510; tone is made only of
 * lines (never fills): three hatch families switched on by tone thresholds 0.14 / 0.5 / 0.75, every line
 * swells and tapers (w · (0.2 + 0.8·sin(πu)^0.7)), contours are cut in runs that thicken away from the one
 * upper-left light. Figures are analytic solids (sphere, cylinder, prisms, facets) lit by that light,
 * with geometric occlusion and a hatched cast shadow. The cutting order IS the animation:
 * outline → first hatching sweeping across the form → crossing → darks, phases landing on beats.
 * Lettering is cut glyph by glyph out of a faint traced transfer; the caption is italic script on a
 * deckled paper slip. Colour comes afterwards: one transparent madder wash, multiplied under the ink,
 * blooming from one touch point with a ragged wet rim (choruses, the deadline, the end card).
 * Type: DM Serif Display caps (stands in for Bodoni Moda), Cormorant Garamond italic (stands in for the
 * italic and for Pinyon Script), Cormorant Garamond 600 tracked caps for plate labels.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const C = {
    paper: '#f1e8d2', plate: '#e6d9bb', ink: '#1c1510', inkSoft: '#3a2c20', fox: '#9a6a34',
    madder: '#b4483b', slip: '#f8f2e3', ghost: 'rgba(28,21,16,0.24)',
  };
  const DS = 'DM Serif Display', CG = 'Cormorant Garamond';
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const LYR = CUES.filter((c) => c.type === 'lyric');
  const FACTS = CUES.filter((c) => c.type === 'fact');
  const CHOR = LYR.filter((c) => c.section === 'chorus');
  // the deadline fact (gets the madder wash): the fact that shares a date/number token with the end card's date,
  // else the last fact of the film
  const CTA = CUES.find((c) => c.type === 'cta');
  const tok = (s) => String(s || '').toUpperCase().split(/[^A-Z0-9À-Þ]+/).filter((x) => x.length >= 2);
  const DEADLINE = (() => {
    const dt = new Set(tok(CTA && CTA.date));
    const hit = FACTS.filter((f) => tok(f.big).some((x) => dt.has(x) && (/\d/.test(x) || x.length >= 3)));
    return hit.length ? hit[hit.length - 1] : FACTS[FACTS.length - 1] || null;
  })();
  // the film's main title, for frames before the first cue and an end card without its own text
  const MAIN_TITLE = (() => {
    const ts = CUES.filter((c) => c.type === 'title' && c.text).sort((a, b) => b.text.split(' ').length - a.text.split(' ').length);
    return TL.title || (ts[0] && ts[0].text) || '';
  })();
  const GI = new Map(); { let k = 0; LYR.forEach((c) => c.lines.forEach((l) => GI.set(l, k++))); }

  // light: one direction for the whole film, upper left, toward the viewer
  const LV = (() => { const v = [-0.55, -0.62, 0.56], n = Math.hypot(...v); return v.map((x) => x / n); })();
  const L2 = (() => { const n = Math.hypot(LV[0], LV[1]); return [LV[0] / n, LV[1] / n]; })();

  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  const B = () => M.A.beats, D = () => M.A.downbeats;
  function nextIn(arr, t) { for (let i = 0; i < arr.length; i++) if (arr[i] >= t) return i; return arr.length; }

  // ================= paper: laid sheet, fibres, foxing, pressed plate mark (baked once) =================
  const PX0 = 58, PY0 = 44, PX1 = W - 58, PY1 = H - 44;
  const SHEET = mk(W, H, (x) => {
    const R = M.rng(53);
    x.fillStyle = C.paper; x.fillRect(0, 0, W, H);
    const blot = (gw, gh, a) => mk(gw, gh, (y) => { const d = y.createImageData(gw, gh); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 120; d.data[i + 1] = 90; d.data[i + 2] = 50; d.data[i + 3] = R() * 255 * a; } y.putImageData(d, 0, 0); });
    x.imageSmoothingEnabled = true;
    x.drawImage(blot(40, 23, 0.09), 0, 0, W, H);
    x.fillStyle = 'rgba(110,80,45,0.035)';
    for (let y = 0; y < H; y += 4) x.fillRect(0, y, W, 1);
    x.fillStyle = 'rgba(110,80,45,0.05)';
    for (let xx = 30; xx < W; xx += 72) x.fillRect(xx, 0, 1.2, H);
    x.strokeStyle = 'rgba(107,80,48,0.10)'; x.lineWidth = 0.7;
    for (let k = 0; k < 1100; k++) { const a = R() * 6.28, l = 3 + R() * 10, px = R() * W, py = R() * H; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 0.6) * l * 0.6, py + Math.sin(a + 0.6) * l * 0.6, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    for (let k = 0; k < 90; k++) {
      let px = R() * W, py = R() * H; if (R() < 0.75) { if (R() < 0.5) px = R() < 0.5 ? R() * 90 : W - R() * 90; else py = R() < 0.5 ? R() * 70 : H - R() * 70; }
      x.globalAlpha = 0.05 + R() * 0.12; x.fillStyle = C.fox; x.beginPath(); x.arc(px, py, 1 + R() * 5, 0, TAU); x.fill();
    }
    x.globalAlpha = 1;
  });
  // the plate, re-inked per section: each variant is the sheet + its own plate tone + the pressed plate mark
  function bevel(x) {
    const b = 5;
    x.fillStyle = 'rgba(96,70,40,0.36)';
    x.beginPath(); x.moveTo(PX0 - b, PY0 - b); x.lineTo(PX1 + b, PY0 - b); x.lineTo(PX1, PY0); x.lineTo(PX0, PY0); x.lineTo(PX0, PY1); x.lineTo(PX0 - b, PY1 + b); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,251,240,0.9)';
    x.beginPath(); x.moveTo(PX1 + b, PY0 - b); x.lineTo(PX1 + b, PY1 + b); x.lineTo(PX0 - b, PY1 + b); x.lineTo(PX0, PY1); x.lineTo(PX1, PY1); x.lineTo(PX1, PY0); x.closePath(); x.fill();
  }
  const plateVar = (fn) => mk(W, H, (x) => {
    x.drawImage(SHEET, 0, 0);
    x.save(); x.beginPath(); x.rect(PX0, PY0, PX1 - PX0, PY1 - PY0); x.clip(); fn(x); x.restore();
    bevel(x);
  });
  // verse: the thin film the printer leaves when wiping the plate
  const PLATE_VERSE = plateVar((x) => { x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgba(232,220,192,0.55)'; x.fillRect(0, 0, W, H); });
  // chorus / call: a heavy plate tone with retroussage (ink dragged to the edges) over a machine-ruled ground tint
  const PLATE_CHORUS = plateVar((x) => {
    x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgba(222,204,166,0.8)'; x.fillRect(0, 0, W, H);
    const gr = x.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 1150); gr.addColorStop(0, 'rgba(230,214,180,0)'); gr.addColorStop(1, 'rgba(176,146,100,0.55)');
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'source-over';
    const R = M.rng(77); x.fillStyle = 'rgba(28,21,16,0.075)';
    for (let y = PY0 + 2; y < PY1; y += 3.4) x.fillRect(PX0, y, PX1 - PX0, 0.75 + R() * 0.2);
  });
  // pre / bridge: a hand-wiped plate, the tarlatan's curved streaks left in the tone
  const PLATE_WIPED = plateVar((x) => {
    x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgba(226,212,180,0.7)'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'source-over'; const R = M.rng(19);
    x.lineCap = 'round';
    for (let k = 0; k < 46; k++) { const cx = R() * W, cy = H * 1.4 + R() * 500, r = 700 + R() * 900, a = -Math.PI / 2 + (R() - 0.5) * 0.9; x.strokeStyle = `rgba(255,250,236,${0.06 + R() * 0.1})`; x.lineWidth = 8 + R() * 40; x.beginPath(); x.arc(cx, cy, r, a - 0.25 - R() * 0.3, a + 0.25 + R() * 0.3); x.stroke(); }
  });
  // outro / end: a clean-wiped plate, the copper polished back almost to the paper
  const PLATE_CLEAN = plateVar((x) => {
    x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgba(240,232,212,0.4)'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(255,252,242,0.35)'; x.fillRect(0, 0, W, H);
  });
  let PAPER = PLATE_VERSE;
  function plateFor(cue) {
    if (!cue) return PLATE_VERSE;
    const s = cue.section;
    if (cue.type === 'cta' || s === 'outro') return PLATE_CLEAN;
    if (s === 'chorus' || s === 'call') return PLATE_CHORUS;
    if (s === 'bridge' || s === 'pre') return PLATE_WIPED;
    return PLATE_VERSE;
  }

  // ================= the burin: swelling strokes =================
  function inPoly(P, bb, x, y) {
    if (x < bb[0] || x > bb[2] || y < bb[1] || y > bb[3]) return false;
    let ins = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; }
    return ins;
  }
  function bboxOf(P) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of P) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a, b, c, d]; }
  function ell(cx, cy, rx, ry, n = 96, a0 = 0, a1 = TAU) { const P = []; const full = Math.abs(a1 - a0 - TAU) < 1e-6; for (let k = 0; k < (full ? n : n + 1); k++) { const a = a0 + (a1 - a0) * k / n; P.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return P; }
  function resample(P, step, closed) {
    const Q = closed ? P.concat([P[0]]) : P, out = [Q[0]]; let acc = 0;
    for (let i = 1; i < Q.length; i++) {
      const ax = Q[i - 1][0], ay = Q[i - 1][1], bx = Q[i][0], by = Q[i][1], d = Math.hypot(bx - ax, by - ay); if (d < 1e-9) continue;
      let t0 = 0; while (acc + d * (1 - t0) >= step) { const tt = t0 + (step - acc) / d; out.push([ax + (bx - ax) * tt, ay + (by - ay) * tt]); t0 = tt; acc = 0; }
      acc += d * (1 - t0);
    }
    if (closed) out.pop();
    return out;
  }
  const swell = (u) => 0.2 + 0.8 * Math.pow(Math.sin(Math.PI * clamp(u)), 0.7);
  function makeStroke(pts, ph, key) {
    const n = pts.length, X = new Float32Array(n), Y = new Float32Array(n), Wd = new Float32Array(n), CU = new Float32Array(n), NX = new Float32Array(n), NY = new Float32Array(n);
    let L = 0;
    for (let i = 0; i < n; i++) { X[i] = pts[i][0]; Y[i] = pts[i][1]; Wd[i] = pts[i][2]; if (i) L += Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]); CU[i] = L; }
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy) || 1; NX[i] = dy / l; NY[i] = -dx / l; }
    const s = { n, X, Y, Wd, CU, NX, NY, len: L, ph, key };
    s.path = new Path2D(); addStroke(s.path, s, L + 1);
    return s;
  }
  // a stroke as a filled polygon (left side out, right side back): same winding always, so nonzero never cancels
  function addStroke(path, s, upto) {
    const part = upto < s.len; let m = s.n;
    if (part) { m = 0; while (m < s.n && s.CU[m] <= upto) m++; if (m < 2) return; }
    const tip = (i) => (part ? clamp((upto - s.CU[i]) / 9) : 1);
    path.moveTo(s.X[0] + s.NX[0] * s.Wd[0] * 0.5 * tip(0), s.Y[0] + s.NY[0] * s.Wd[0] * 0.5 * tip(0));
    for (let i = 1; i < m; i++) { const w = s.Wd[i] * 0.5 * tip(i); path.lineTo(s.X[i] + s.NX[i] * w, s.Y[i] + s.NY[i] * w); }
    for (let i = m - 1; i >= 0; i--) { const w = s.Wd[i] * 0.5 * tip(i); path.lineTo(s.X[i] - s.NX[i] * w, s.Y[i] - s.NY[i] * w); }
    path.closePath();
  }
  const occluded = (occ, x, y) => { for (const q of occ) if (inPoly(q.P, q.bb, x, y)) return true; return false; };
  const TH = [0.14, 0.5, 0.75], WMX = [2.15, 1.75, 1.35], SPK = [1, 1.12, 1.26];

  function hatch(out, part, occ, fam, k, sp, R) {
    const th = TH[k], wMax = WMX[k] * (part.wk || 1), step = 3, spc = sp * SPK[k];
    const bb = part.bb, cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, Rr = Math.hypot(bb[2] - bb[0], bb[3] - bb[1]) / 2 + 4;
    const push = (run, key) => {
      if (run.length < 4) return; const n = run.length;
      for (let i = 0; i < n; i++) run[i][2] *= swell(i / (n - 1));
      out.push(makeStroke(run, k + 1, key));
    };
    const sample = (x, y) => (inPoly(part.P, part.bb, x, y) && !occluded(occ, x, y) ? part.tone(x, y) : -1);
    if (fam.vp) { // rays converging on a vanishing point (perspective furrows)
      const [vx, vy] = fam.vp, [a0, a1] = fam.ang, da = fam.da;
      for (let a = a0; a <= a1; a += da) {
        const wj = 0.88 + R() * 0.24, dx = Math.cos(a), dy = Math.sin(a); let run = [];
        for (let s = 0; s < 1400; s += step) {
          const x = vx + dx * s, y = vy + dy * s, T = sample(x, y);
          if (T > th) run.push([x, y, (0.22 + (wMax - 0.22) * clamp((T - th) / 0.36)) * wj * clamp(s / 300 + 0.3)]); else { push(run, (a - a0) / (a1 - a0)); run = []; }
        }
        push(run, (a - a0) / (a1 - a0));
      }
      return;
    }
    const a = fam.a, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    for (let v = -Rr; v <= Rr; v += spc) {
      const jit = (R() - 0.5) * spc * 0.14, wj = 0.86 + R() * 0.26; let run = [];
      const key = (v + Rr) / (2 * Rr);
      for (let s = -Rr; s <= Rr; s += step) {
        const off = fam.bend ? fam.bend(s, v) : 0;
        const x = cx + dx * s + nx * (v + jit + off), y = cy + dy * s + ny * (v + jit + off), T = sample(x, y);
        if (T > th) run.push([x, y, (0.22 + (wMax - 0.22) * clamp((T - th) / 0.36)) * wj]); else { push(run, key); run = []; }
      }
      push(run, key);
    }
  }
  // contour runs: heavier where the form turns from the light; pinched where runs hand over
  function outline(out, part, occ, R) {
    const P = resample(part.P, 3, true), n = P.length; if (n < 6) return;
    let area = 0; for (let i = 0; i < part.P.length; i++) { const a = part.P[i], b = part.P[(i + 1) % part.P.length]; area += a[0] * b[1] - b[0] * a[1]; }
    const sg = area > 0 ? 1 : -1, w0 = part.ow;
    let i0 = Math.floor(R() * 8);
    const total = n + 3;
    while (i0 < total + Math.floor(R() * 8)) {
      const rl = 40 + Math.floor(R() * 34), run = [];
      const flush = () => { if (run.length >= 3) { const m = run.length; for (let k = 0; k < m; k++) run[k][2] *= 0.35 + 0.65 * Math.pow(Math.sin(Math.PI * k / (m - 1)), 0.7); out.push(makeStroke(run.splice(0), 0, (i0 % n) / n)); } else run.length = 0; };
      for (let k = 0; k <= rl + 2; k++) {
        const i = (i0 + k) % n, p = P[i], q = P[(i + 1) % n], r = P[(i - 1 + n) % n];
        const tx = q[0] - r[0], ty = q[1] - r[1], l = Math.hypot(tx, ty) || 1, onx = sg * ty / l, ony = -sg * tx / l;
        const away = clamp(0.5 - 0.75 * (onx * L2[0] + ony * L2[1]));
        if (occluded(occ, p[0] + onx * 2, p[1] + ony * 2) && occluded(occ, p[0] - onx * 2, p[1] - ony * 2)) { flush(); continue; }
        run.push([p[0], p[1], w0 * (0.45 + 0.9 * away)]);
      }
      flush();
      i0 += rl;
    }
  }
  function lineStroke(out, l, occ) {
    const P = resample(l.P, 3, false); let run = [];
    const flush = () => { const m = run.length; if (m >= 3) { for (let k = 0; k < m; k++) run[k][2] *= swell(k / (m - 1)) * 0.8 + 0.2; out.push(makeStroke(run, l.ph ?? 0, l.key ?? 0.5)); } run = []; };
    for (const p of P) { if (occluded(occ, p[0], p[1])) { flush(); continue; } run.push([p[0], p[1], l.w]); }
    flush();
  }

  // ================= figures =================
  const SPEED = 1500; // burin speed, canonical px per second
  function figure(def) {
    const R = M.rng(def.seed || 7), sp = def.sp || 5, parts = def.parts, strokes = [];
    parts.forEach((p) => { p.bb = bboxOf(p.P); });
    parts.forEach((p, i) => {
      const occ = parts.slice(i + 1).filter((q) => q.occ !== false);
      if (p.ow) outline(strokes, p, occ, R);
      (p.lines || []).forEach((l) => lineStroke(strokes, l, occ));
      (p.fams || []).forEach((f, k) => hatch(strokes, p, occ, f, k, sp, R));
    });
    strokes.sort((a, b) => a.ph - b.ph || a.key - b.key);
    // normalise sweep keys per phase
    for (let ph = 0; ph < 4; ph++) { const S = strokes.filter((s) => s.ph === ph); if (!S.length) continue; const a = S[0].key, b = S[S.length - 1].key; S.forEach((s) => { s.key = b > a ? (s.key - a) / (b - a) : 0; }); }
    const chunks = []; let cur = null;
    strokes.forEach((s) => {
      if (!cur || cur.ph !== s.ph || cur.list.length >= 40) { cur = { ph: s.ph, list: [], path: new Path2D(), k0: s.key, k1: s.key, d: 0 }; chunks.push(cur); }
      cur.list.push(s); cur.path.addPath(s.path); cur.k1 = Math.max(cur.k1, s.key); cur.d = Math.max(cur.d, s.len / SPEED);
    });
    const bw = def.bw || 760, bh = def.bh || 760;
    const full = new Path2D(); strokes.forEach((s) => full.addPath(s.path));
    const bmp = mk(bw, bh, (x) => { x.translate(bw / 2, bh / 2); x.fillStyle = C.ink; x.fill(full); });
    const F = { strokes, chunks, bmp, bw, bh, parts, maxD: Math.max(0, ...strokes.map((s) => s.len / SPEED)) };
    // the madder wash, laid region by region: spill, misregister, granulation, tide-line at the wet edge
    const wp = parts.filter((p) => p.wash);
    if (wp.length) {
      const gran = mk(bw, bh, (x) => { const d = x.createImageData(bw, bh); const r2 = M.rng(91); for (let i = 0; i < d.data.length; i += 4) { const v = r2(); d.data[i] = 120; d.data[i + 1] = 40; d.data[i + 2] = 30; d.data[i + 3] = v < 0.5 ? v * 70 : 0; } x.putImageData(d, 0, 0); });
      F.wash = mk(bw, bh, (x) => {
        x.translate(bw / 2 + 3, bh / 2 + 2);
        wp.forEach((p, j) => {
          const path = new Path2D(); p.P.forEach((q, i) => (i ? path.lineTo(q[0], q[1]) : path.moveTo(q[0], q[1]))); path.closePath();
          const bb = p.bb, gr = x.createRadialGradient(bb[0] + (bb[2] - bb[0]) * 0.3, bb[1] + (bb[3] - bb[1]) * 0.3, 10, (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2, Math.max(bb[2] - bb[0], bb[3] - bb[1]) * 0.7);
          const col = p.wash === 2 ? [176, 132, 70] : [180, 72, 59];
          gr.addColorStop(0, `rgba(${col},0.42)`); gr.addColorStop(0.7, `rgba(${col},0.62)`); gr.addColorStop(1, `rgba(${col},0.74)`);
          x.fillStyle = gr; x.fill(path); x.strokeStyle = gr; x.lineWidth = 7; x.lineJoin = 'round'; x.stroke(path);
          x.strokeStyle = `rgba(${col.map((v) => v * 0.7 | 0)},0.55)`; x.lineWidth = 2.2; x.stroke(path);
        });
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.drawImage(gran, 0, 0);
      });
      const p0 = wp[0].bb; F.touch = [p0[0] + (p0[2] - p0[0]) * 0.28, p0[1] + (p0[3] - p0[1]) * 0.3];
      F.ragged = []; const r3 = M.rng(17); for (let k = 0; k < 48; k++) F.ragged.push(0.9 + r3() * 0.18);
    }
    // machine-ruled roundel ground, with a white halo cleared round the subject
    F.ground = mk(bw, bh, (x) => {
      x.fillStyle = 'rgba(28,21,16,0.78)'; for (let y = 0; y < bh; y += 4.4) x.fillRect(0, y, bw, 0.9);
      x.globalCompositeOperation = 'destination-out'; x.translate(bw / 2, bh / 2); x.lineJoin = 'round'; x.lineWidth = 44; x.fillStyle = '#000'; x.strokeStyle = '#000';
      parts.filter((p) => !p.shadow).forEach((p) => { const path = new Path2D(); p.P.forEach((q, i) => (i ? path.lineTo(q[0], q[1]) : path.moveTo(q[0], q[1]))); path.closePath(); x.fill(path); x.stroke(path); });
    });
    return F;
  }
  // phase start times (absolute) on the beats after t0
  function phases(t0, opt = {}) {
    if (opt.fixed) return [t0, t0 + opt.fixed, t0 + 2 * opt.fixed, t0 + 3 * opt.fixed];
    const arr = opt.down ? D() : B(); const P = [t0]; if (opt.quick) P.push(t0 + opt.quick); let i = nextIn(arr, P[P.length - 1] + 0.22);
    while (P.length < 4) { const nb = i < arr.length ? arr[i++] : P[P.length - 1] + 0.42; if (nb - P[P.length - 1] >= 0.22) P.push(nb); }
    return P;
  }
  // draw a figure at (x, y) scale s, cut up to absolute time t with phase starts ps
  function drawFig(g, F, x, y, s, t, ps, o = {}) {
    if (!ps || t < ps[0]) return;
    const span = [0, 1, 2, 3].map((k) => (k < 3 ? (ps[k + 1] - ps[k]) * 0.85 : 0.5));
    const end = ps[3] + span[3] + F.maxD;
    if (o.washT != null && F.wash) drawWash(g, F, x, y, s, t - o.washT);
    if (t >= end) { g.drawImage(F.bmp, x - F.bw / 2 * s, y - F.bh / 2 * s, F.bw * s, F.bh * s); return; }
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = C.ink;
    const live = new Path2D(); let tipX = null, tipY = null, tipL = 0;
    for (const ch of F.chunks) {
      const p0 = ps[ch.ph], sp = span[ch.ph];
      if (t < p0 + ch.k0 * sp) continue;
      if (t >= p0 + ch.k1 * sp + ch.d) { g.fill(ch.path); continue; }
      for (const st of ch.list) {
        const s0 = p0 + st.key * sp; if (t < s0) continue;
        const up = (t - s0) * SPEED;
        if (up >= st.len) live.addPath(st.path);
        else { addStroke(live, st, up); if (st.len > tipL) { tipL = st.len; let m = 0; while (m < st.n - 1 && st.CU[m] < up) m++; tipX = st.X[m]; tipY = st.Y[m]; } }
      }
    }
    g.fill(live);
    // the burin's point on the longest live cut: a bright burr and a curl of swarf ahead of it
    if (tipX != null && o.tip !== false) {
      g.fillStyle = 'rgba(255,250,236,0.95)'; g.beginPath(); g.arc(tipX, tipY, 3.2 / s, 0, TAU); g.fill();
      g.strokeStyle = C.ink; g.lineWidth = 1.3 / s; g.beginPath(); g.arc(tipX + 5 / s, tipY - 7 / s, 5 / s, Math.PI * 0.9, Math.PI * 2.4); g.stroke();
    }
    g.restore();
  }
  function drawWash(g, F, x, y, s, wt) {
    if (wt <= 0) return;
    const p = M.ease.outCubic(clamp(wt / 1.45)), Rm = Math.hypot(F.bw, F.bh) * 0.62, r = Rm * p;
    const [tx, ty] = F.touch;
    g.save(); g.translate(x, y); g.scale(s, s);
    const ring = new Path2D();
    for (let k = 0; k < 48; k++) { const a = k / 48 * TAU, rr = r * F.ragged[k] * (1 + 0.05 * Math.sin(a * 5 + wt)); const px = tx + Math.cos(a) * rr, py = ty + Math.sin(a) * rr; k ? ring.lineTo(px, py) : ring.moveTo(px, py); }
    ring.closePath();
    g.clip(ring);
    g.globalCompositeOperation = 'multiply'; g.drawImage(F.wash, -F.bw / 2, -F.bh / 2);
    g.restore();
  }

  // ---- tone fields (from the shape, never from texture) ----
  function lamTone(lam) { return clamp(0.6 - 0.95 * lam); }
  const sphereTone = (cx, cy, R) => (x, y) => { const dx = (x - cx) / R, dy = (y - cy) / R, r2 = dx * dx + dy * dy; if (r2 >= 1) return 0.8; const nz = Math.sqrt(1 - r2), lam = dx * LV[0] + dy * LV[1] + nz * LV[2]; let t = lamTone(lam); if (lam < 0) t -= 0.24 * r2 * r2 * r2; return clamp(t); };
  const cylTone = (cx, rx, add = 0) => (x) => { const dx = clamp((x - cx) / rx, -1, 1), nz = Math.sqrt(1 - dx * dx), lam = dx * LV[0] + nz * LV[2]; let t = lamTone(lam) + add; if (lam < 0) t -= 0.18 * Math.pow(Math.abs(dx), 8); return clamp(t); };
  const flat = (base, gx = 0, gy = 0, x0 = 0, y0 = 0) => (x, y) => clamp(base + gx * (x - x0) + gy * (y - y0));
  const shadowPart = (cx, cy, rx, ry) => ({ P: ell(cx, cy, rx, ry, 64), shadow: true, occ: false, tone: (x, y) => clamp(0.98 - 0.62 * (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)), fams: [{ a: 0 }, { a: 0.55 }, { a: -0.5 }] });
  const rot = (P, a, ox = 0, oy = 0) => P.map(([x, y]) => [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a)]);

  function globeDef() {
    const R = 238, cy = -24, tilt = 0.38, lines = [];
    const proj = (lat, lon) => { const X = R * Math.cos(lat) * Math.sin(lon), Y = -R * Math.sin(lat), Z = R * Math.cos(lat) * Math.cos(lon); return [X, cy + Y * Math.cos(tilt) - Z * Math.sin(tilt), Y * Math.sin(tilt) + Z * Math.cos(tilt)]; };
    const addCurve = (fn, a0, a1, w) => { let run = []; for (let k = 0; k <= 120; k++) { const p = fn(a0 + (a1 - a0) * k / 120); if (p[2] > 4) run.push([p[0], p[1]]); else { if (run.length > 2) lines.push({ P: run, w, ph: 0, key: 0.9 }); run = []; } } if (run.length > 2) lines.push({ P: run, w, ph: 0, key: 0.9 }); };
    [-1.05, -0.5, 0.05, 0.6, 1.15].forEach((lon) => addCurve((a) => proj(a, lon), -Math.PI / 2, Math.PI / 2, 1.2));
    [-0.55, 0, 0.55, 1.05].forEach((lat) => addCurve((a) => proj(lat, a), -Math.PI, Math.PI, lat === 0 ? 1.7 : 1.1));
    return { seed: 11, parts: [
      shadowPart(52, 252, 236, 40),
      { P: ell(0, cy, R, R, 140), tone: sphereTone(0, cy, R), ow: 3, wash: 1, lines,
        fams: [{ a: 0.12, bend: (s) => 0.3 * Math.sqrt(Math.max(0, R * R - s * s)) }, { a: -0.95 }, { a: 0.95 }] },
    ] };
  }
  function drumDef() {
    const rx = 222, yT = -64, yB = 150, ry = 62, parts = [shadowPart(46, 214, 280, 46)];
    const front = (y0, a0 = 0, a1 = Math.PI) => ell(0, y0, rx, ry, 60, a0, a1);
    const body = [[-rx, yT]].concat([[-rx, yB]], ell(0, yB, rx, ry, 60, Math.PI, 0), [[rx, yT]], ell(0, yT, rx, ry, 60, 0, Math.PI));
    const cords = [];
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (k + 0.5) / 9, b = Math.PI * (k + 1) / 9;
      const top = [rx * Math.cos(a), yT + 26 + ry * Math.sin(a)], bot = [rx * Math.cos(Math.min(b, Math.PI - 0.08)), yB - 26 + ry * Math.sin(Math.min(b, Math.PI - 0.08))];
      const bot0 = [rx * Math.cos(Math.max(0.08, a - Math.PI / 18)), yB - 26 + ry * Math.sin(Math.max(0.08, a - Math.PI / 18))];
      cords.push({ P: [bot0, top, bot], w: 1.7, ph: 0, key: 0.7 + k * 0.03 });
    }
    const curved = (s) => (ry / rx) * Math.sqrt(Math.max(0, rx * rx - s * s));
    parts.push({ P: body, tone: cylTone(0, rx, 0.04), ow: 3, lines: cords, wash: 1, fams: [{ a: 0, bend: curved }, { a: Math.PI / 2 }, { a: 0.7 }] });
    const hoop = (y0) => ell(0, y0, rx, ry, 60, 0, Math.PI).concat(ell(0, y0 + 26, rx + 1, ry, 60, Math.PI, 0));
    parts.push({ P: hoop(yT), tone: cylTone(0, rx, 0.22), ow: 2.2, wash: 2, fams: [{ a: 0, bend: curved }, { a: Math.PI / 2 }] });
    parts.push({ P: hoop(yB - 26), tone: cylTone(0, rx, 0.22), ow: 2.2, wash: 2, fams: [{ a: 0, bend: curved }, { a: Math.PI / 2 }] });
    parts.push({ P: ell(0, yT, rx, ry, 96), tone: (x, y) => clamp(0.06 + 0.32 * ((x + 60) / 280) + 0.2 * ((yT - y) / ry)), ow: 2.4, fams: [{ a: 0.1 }] });
    const stick = (cx, cy, ang, len, hw) => {
      const P = [[-len / 2, -hw], [len / 2 - hw, -hw]].concat(ell(len / 2 - hw, 0, hw * 1.4, hw * 1.4, 10, -Math.PI / 2, Math.PI / 2), [[-len / 2, hw]]).map(([x, y]) => [cx + x * Math.cos(ang) - y * Math.sin(ang), cy + x * Math.sin(ang) + y * Math.cos(ang)]);
      const tone = (x, y) => { const v = -(x - cx) * Math.sin(ang) + (y - cy) * Math.cos(ang), d = clamp(v / (hw * 1.2), -1, 1), nz = Math.sqrt(1 - d * d); return lamTone(-Math.sin(ang) * d * LV[0] + Math.cos(ang) * d * LV[1] + nz * LV[2]) * 0.9 + 0.1; };
      return { P, tone, ow: 2, fams: [{ a: ang }, { a: ang + 1.3 }] };
    };
    parts.push(stick(-40, -150, 0.42, 430, 11));
    parts.push(stick(60, -160, Math.PI - 0.52, 430, 11));
    return { seed: 23, parts };
  }
  function mapDef() {
    const xs = [-300, -150, 0, 150, 300], T = [-196, -240, -196, -240, -196], Bt = [196, 156, 196, 156, 196], parts = [shadowPart(36, 236, 330, 40)];
    for (let i = 0; i < 4; i++) {
      const P = [[xs[i], T[i]], [xs[i + 1], T[i + 1]], [xs[i + 1], Bt[i + 1]], [xs[i], Bt[i]]];
      const lit = i % 2 === 0;
      parts.push({ P, ow: 2.4, wash: i === 1 ? 2 : 0, tone: lit ? flat(0.02, 0.0016, 0.0003, xs[i], 0) : flat(0.5, 0.0018, 0.0004, xs[i], 0),
        fams: [{ a: Math.PI / 2 + (lit ? 0.0 : 0.0) }, { a: lit ? -0.27 : 0.27 }, { a: 0.9 }] });
    }
    return { seed: 31, parts };
  }
  function towerDef() {
    const dx = 72, dy = -46, parts = [shadowPart(70, 246, 270, 38)];
    const box = (xc, yb, w, h, a) => {
      const fr = rot([[xc - w / 2, yb - h], [xc + w / 2, yb - h], [xc + w / 2, yb], [xc - w / 2, yb]], a, xc, yb);
      const sd = rot([[xc + w / 2, yb - h], [xc + w / 2 + dx, yb - h + dy], [xc + w / 2 + dx, yb + dy], [xc + w / 2, yb]], a, xc, yb);
      const tp = rot([[xc - w / 2, yb - h], [xc - w / 2 + dx, yb - h + dy], [xc + w / 2 + dx, yb - h + dy], [xc + w / 2, yb - h]], a, xc, yb);
      const sheets = [];
      for (let y = yb - h + 9; y < yb - 4; y += 11) sheets.push({ P: rot([[xc + w / 2, y], [xc + w / 2 + dx, y + dy]], a, xc, yb), w: 0.9, ph: 0, key: 0.8 });
      parts.push({ P: fr, ow: 2.6, tone: flat(0.24, 0.0004, 0.0016, xc - w / 2, yb - h), fams: [{ a: a }, { a: Math.PI / 2 + a }] });
      parts.push({ P: sd, ow: 2.6, tone: flat(0.62, 0.0016, 0.0006, xc + w / 2, yb - h), lines: sheets, fams: [{ a: Math.atan2(dy, dx) + a }, { a: Math.PI / 2 + a }, { a: 0.35 }] });
      parts.push({ P: tp, ow: 2.2, wash: 1, tone: flat(0.04, 0.0006, 0.0018, xc, yb - h + dy), fams: [{ a: a }] });
    };
    box(-40, 250, 330, 150, 0);
    box(-40 + dx * 0.35, 100 + dy * 0.35, 250, 140, -0.04);
    box(-40 + dx * 0.55, -40 + dy * 0.62 + 6, 170, 140, 0.05);
    return { seed: 41, parts };
  }
  function dialDef() {
    const parts = [], a0 = Math.PI * 0.75, sw = Math.PI * 1.5;
    parts.push({ P: ell(18, 22, 252, 252, 120), occ: false, shadow: true, tone: () => 0.82, fams: [{ a: 0.5 }, { a: -0.5 }] });
    parts.push({ P: ell(0, 0, 250, 250, 140), ow: 3, wash: 2, tone: (x, y) => { const r = Math.hypot(x, y) || 1; return clamp(0.42 - 0.46 * ((x / r) * L2[0] + (y / r) * L2[1])); }, fams: [{ a: 0.8 }, { a: -0.8 }, { a: 0 }] });
    const ticks = [];
    for (let k = 0; k <= 10; k++) { const a = a0 + sw * k / 11, big = k % 5 === 0; ticks.push({ P: [[Math.cos(a) * (big ? 140 : 160), Math.sin(a) * (big ? 140 : 160)], [Math.cos(a) * 194, Math.sin(a) * 194]], w: big ? 3.2 : 1.8, ph: 0, key: 0.5 + k * 0.04 }); }
    ticks.push({ P: ell(0, 0, 197, 197, 80, a0, a0 + sw * 10 / 11), w: 1.2, ph: 0, key: 0.4 });
    parts.push({ P: ell(0, 0, 210, 210, 140), ow: 1.8, lines: ticks, tone: (x, y) => { const r = Math.hypot(x, y) / 210; return clamp(0.06 + 0.5 * Math.max(0, (x / (r * 210 || 1)) * L2[0] + (y / (r * 210 || 1)) * L2[1]) ** 1.4 * r * r); }, fams: [{ a: 0.3 }, { a: -0.9 }] });
    const na = a0 + sw * 10.6 / 11, ca = Math.cos(na), sa = Math.sin(na);
    const nd = [[-46, 0], [0, -15], [186, 0], [0, 15]].map(([u, v]) => [u * ca - v * sa, u * sa + v * ca]);
    parts.push({ P: nd, ow: 2.2, tone: (x, y) => clamp(0.58 + 0.25 * ((-x * sa + y * ca) / 15)), fams: [{ a: na }, { a: na + 1.2 }] });
    parts.push({ P: ell(0, 0, 28, 28, 40), ow: 2.2, tone: sphereTone(0, 0, 28), fams: [{ a: 0.3 }, { a: -0.9 }] });
    return { seed: 53, parts };
  }
  function starDef() {
    const parts = [shadowPart(40, 262, 150, 22)], tips = [], vals = [];
    for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, L = i % 2 ? 112 : (i % 4 === 0 ? 248 : 206); tips.push([Math.cos(a) * L, Math.sin(a) * L - 20, a]); const av = a + Math.PI / 8; vals.push([Math.cos(av) * 40, Math.sin(av) * 40 - 20]); }
    for (let i = 0; i < 8; i++) {
      const T = tips[i], a = T[2], V1 = vals[i], V0 = vals[(i + 7) % 8], O = [0, -20];
      [[V1, a + 0.4], [V0, a - 0.4]].forEach(([V, fa], j) => {
        const d = Math.cos(fa) * L2[0] + Math.sin(fa) * L2[1];
        const base = d > 0.05 ? 0.04 : 0.56 + 0.3 * clamp(-d);
        parts.push({ P: [O, [T[0], T[1]], V], ow: 2.2, wash: i % 2 ? 0 : 1, tone: (x, y) => clamp(base + 0.18 * (1 - Math.hypot(x, y + 20) / 250)), fams: [{ a }, { a: a + 1.0 }, { a: a - 0.7 }] });
      });
    }
    return { seed: 61, parts };
  }
  function planeDef() {
    const N = [282, -150], T1 = [-238, -70], Cc = [-206, 26], T2 = [-150, 168], K = [-246, 92];
    return { seed: 71, parts: [
      shadowPart(10, 262, 230, 30),
      { P: [N, T1, Cc], ow: 2.6, wash: 1, tone: flat(0.52, -0.0004, 0.0006, 0, 0), fams: [{ a: Math.atan2(N[1] - T1[1], N[0] - T1[0]) }, { a: 1.2 }] },
      { P: [N, Cc, K], ow: 2.4, tone: flat(0.8), fams: [{ a: Math.atan2(N[1] - K[1], N[0] - K[0]) }, { a: 1.3 }, { a: -0.4 }] },
      { P: [N, Cc, T2], ow: 2.8, tone: flat(0.05, 0.0, 0.0012, 0, -100), lines: [{ P: [N, Cc], w: 1.6, ph: 0, key: 0.5 }], fams: [{ a: Math.atan2(N[1] - T2[1], N[0] - T2[0]) }] },
    ] };
  }
  function landDef() {
    const hz = 170, parts = [];
    parts.push({ P: [[-864, -444], [864, -444], [864, hz], [-864, hz]], occ: true, tone: (x, y) => clamp(0.66 * Math.pow(clamp((hz - 10 - y) / 600), 0.9)), fams: [{ a: 0 }] });
    const hills = [[-864, hz]]; for (let x = -864; x <= 864; x += 12) hills.push([x, hz - 26 - 34 * Math.max(0, Math.sin(x / 190 + 0.6)) - 18 * Math.sin(x / 71 + 1.3) * 0.5 - 10]); hills.push([864, hz]);
    parts.push({ P: hills, ow: 1.8, tone: (x, y) => clamp(0.4 + 0.25 * Math.sin(x / 190 + 1.9)), fams: [{ a: 0.12 }, { a: -0.7 }] });
    const vp = [0, hz];
    parts.push({ P: [[-864, hz], [-6, hz], [-360, 444], [-864, 444]], ow: 1.6, tone: (x, y) => clamp(0.22 + 0.5 * (y - hz) / 274 + 0.08 * Math.sin(x / 90)), fams: [{ vp, ang: [Math.PI * 0.52, Math.PI * 0.995], da: 0.0105 }, { a: 0 }, { a: -0.5 }] });
    parts.push({ P: [[6, hz], [864, hz], [864, 444], [360, 444]], ow: 1.6, tone: (x, y) => clamp(0.3 + 0.5 * (y - hz) / 274 + 0.08 * Math.sin(x / 80)), fams: [{ vp, ang: [Math.PI * 0.005, Math.PI * 0.48], da: 0.0105 }, { a: 0 }, { a: 0.5 }] });
    parts.push({ P: [[-6, hz], [6, hz], [360, 444], [-360, 444]], ow: 2.2, tone: (x, y) => clamp(0.17 + 0.42 * ((y - hz) / 274) ** 1.5), fams: [{ a: 0 }, { vp, ang: [Math.PI * 0.3, Math.PI * 0.7], da: 0.03 }] });
    return { seed: 81, parts, bw: 1920, bh: 1080, sp: 5.4 };
  }
  function sphereMini() { return { seed: 5, sp: 3.2, parts: [{ P: ell(0, 0, 30, 30, 48), tone: sphereTone(0, 0, 30), ow: 1.6, fams: [{ a: 0.2, bend: (s) => 0.3 * Math.sqrt(Math.max(0, 900 - s * s)) }, { a: -0.9 }] }], bw: 80, bh: 80 }; }

  const FIG = { globe: figure(globeDef()), drum: figure(drumDef()), map: figure(mapDef()), tower: figure(towerDef()), dial: figure(dialDef()), star: figure(starDef()), plane: figure(planeDef()) };
  const LAND = figure(landDef());
  const MINI = figure(sphereMini());
  const ORDER = ['globe', 'drum', 'map', 'tower', 'dial', 'star', 'plane'];
  function figFor(text, gi) {
    const s = text.toLowerCase(), words = s.split(/\s+/);
    if (/drum/.test(s)) return 'drum';
    if (/\bmap\b|lines|road|rules/.test(s)) return 'map';
    if (/tower|paper|tape|spreadsheet|forms|neat/.test(s)) return 'tower';
    if (/dial|ten\b|systems|serve|code/.test(s)) return 'dial';
    if (/spark|star|fire|light|prize|question/.test(s)) return 'star';
    if (/flight|skies|higher|boots|go\b|fast/.test(s)) return 'plane';
    if (/world|globe|earth|team|city|town/.test(s) || words.some((w) => M.key(w))) return 'globe';
    return ORDER[gi % ORDER.length];
  }

  // chorus glory: radiating swelling rays, baked once
  const RAYS = mk(1700, 1700, (x) => {
    x.translate(850, 850); x.fillStyle = C.ink; const R = M.rng(3), path = new Path2D();
    for (let k = 0; k < 120; k++) {
      const a = k / 120 * TAU, long = k % 2 === 0, r0 = 40, r1 = long ? 840 : 560 + R() * 140, pts = [];
      for (let r = r0; r <= r1; r += 6) { const u = (r - r0) / (r1 - r0); pts.push([Math.cos(a) * r, Math.sin(a) * r, (long ? 3.0 : 1.6) * swell(u) * (0.9 + R() * 0.2)]); }
      addStroke(path, makeStroke(pts, 0, 0), 1e9);
    }
    x.fill(path);
  });

  // ================= lettering =================
  let SHADE = null;
  function shadePat(g) { if (!SHADE) SHADE = g.createPattern(mk(5, 5, (x) => { x.strokeStyle = C.ink; x.lineWidth = 1.15; x.beginPath(); x.moveTo(-1, 6); x.lineTo(6, -1); x.moveTo(-1, 1); x.lineTo(1, -1); x.moveTo(4, 6); x.lineTo(6, 4); x.stroke(); }), 'repeat'); return SHADE; }
  const fontOf = (o) => ({ size: o.size, family: o.family || DS, weight: o.weight || 400, style: o.style || 'normal', tracking: o.tracking || 0 });
  // cut lettering: p 0..1 is the burin's travel across the word; the rest waits as a faint traced transfer
  function cutText(g, str, x, y, o) {
    const f = fontOf(o), w = M.measure(g, str, f), x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    const p = clamp(o.p ?? 1), cx = x0 - 2 + (w + 6) * p, sz = f.size;
    if (p < 1 && o.ghost !== false) {
      g.save(); g.beginPath(); g.rect(cx, y - sz * 1.1, w + 20, sz * 1.5); g.clip();
      M.text(g, str, x0, y, { ...f, noFill: true, stroke: C.ghost, lineWidth: Math.max(1, sz / 90) });
      g.restore();
    }
    if (p <= 0) return w;
    g.save(); if (p < 1) { g.beginPath(); g.rect(x0 - sz * 0.3, y - sz * 1.2, cx - x0 + sz * 0.3, sz * 1.6); g.clip(); }
    if (o.shade) { const d = Math.max(3, sz * 0.045); g.fillStyle = shadePat(g); M.text(g, str, x0 + d, y + d, { ...f }); }
    M.text(g, str, x0, y, { ...f, color: o.color || C.ink });
    g.restore();
    if (p > 0 && p < 1) { // swarf curling up off the fresh cut
      const ty = y - sz * 0.62;
      g.strokeStyle = C.ink; g.lineWidth = 1.4; g.beginPath(); g.arc(cx + 4, ty - 8, 7, Math.PI * 0.85, Math.PI * 2.3); g.stroke();
      g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(cx, ty + 4, 2.6, 0, TAU); g.fill();
    }
    return w;
  }
  const cutP = (t, t0, d) => clamp((t - t0) / d);
  function smallCaps(g, str, x, y, o) { return cutText(g, str.toUpperCase(), x, y, { family: CG, weight: 600, tracking: 0.26, ghost: false, ...o }); }
  // rule + hairline, cut from the centre outward
  function rules(g, cx, y, hw, p) {
    if (p <= 0) return; const L = hw * M.ease.outCubic(clamp(p));
    const st = (yy, w) => { const pts = []; for (let k = 0; k <= 40; k++) { const u = k / 40; pts.push([cx - L + 2 * L * u, yy, w * (0.35 + 0.65 * Math.pow(Math.sin(Math.PI * u), 0.5))]); } const P = new Path2D(); addStroke(P, makeStroke(pts, 0, 0), 1e9); g.fill(P); };
    g.fillStyle = C.ink; st(y, 2.6); st(y + 7, 0.9);
  }
  const LAY = new Map();
  function fitLay(g, words, key, o) {
    const k = key + '|' + o.maxW + '|' + o.max + '|' + o.rows + '|' + o.maxH; if (LAY.has(k)) return LAY.get(k);
    let size = o.max, lay;
    const widest = (L) => Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x));
    const at = (sz) => M.layoutWords(g, words, { size: sz, family: o.family || DS, weight: 400, tracking: o.tracking ?? 0.03, maxW: o.maxW, lineH: 1.08, align: o.align || 'left' });
    const maxH = o.maxH ?? Infinity;
    for (; size >= o.min; size -= 4) { lay = at(size); if (lay.rows <= o.rows && widest(lay) <= o.maxW + 2 && lay.height <= maxH) break; }
    size = Math.max(size, o.min);
    if (!lay || lay.rows > o.rows || size < o.min + 4) lay = at(size);
    // long text (long words, many words): take more rows inside the space the layout has, then step the size down
    // to a readable floor so the widest word and the block both fit; never squeeze below the floor
    if (widest(lay) > o.maxW + 2 || lay.height > maxH) {
      const floor = o.floor || 56;
      for (let sz = size; sz >= floor; sz -= 4) { size = sz; lay = at(sz); if (widest(lay) <= o.maxW + 2 && lay.height <= maxH) break; }
    }
    const res = { lay, size }; LAY.set(k, res); return res;
  }

  // ================= roundel: double-ruled ring over a machine-ruled ground =================
  function roundel(g, F, cx, cy, r, t, ps, o = {}) {
    const s = o.fs ? o.fs * r / 52 : r * 0.8 / 300;
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip();
    g.drawImage(PAPER, cx - r, cy - r, 2 * r, 2 * r, cx - r, cy - r, 2 * r, 2 * r);
    const gp = o.groundP ?? 1;
    if (gp > 0) { g.save(); if (gp < 1) { g.beginPath(); g.rect(cx - r, cy - r, 2 * r * gp, 2 * r); g.clip(); } g.drawImage(F.ground, cx - F.bw / 2 * s, cy - F.bh / 2 * s, F.bw * s, F.bh * s); g.restore(); }
    drawFig(g, F, cx, cy, s, t, ps, o);
    g.restore();
    const p = clamp(o.ring ?? 1), a0 = -Math.PI / 2 - 0.4;
    g.strokeStyle = C.ink; g.lineCap = 'round';
    g.lineWidth = 3.2; g.beginPath(); g.arc(cx, cy, r, a0, a0 + TAU * p); g.stroke();
    g.lineWidth = 1.1; g.beginPath(); g.arc(cx, cy, r - 9, a0, a0 + TAU * clamp(p * 1.1 - 0.1)); g.stroke();
  }
  // burnish wipe: the region is scraped back to bare copper left → right
  function burnish(g, q, x0, x1, y0, y1) { if (q <= 0) return false; g.beginPath(); g.rect(x0 + (x1 - x0) * q, y0, (x1 - x0) * (1 - q) + 40, y1 - y0); g.clip(); return true; }

  // ================= cues =================
  function titleCue(g, cue, c) {
    const { t, lt, dur } = c, first = cue.t0 < 0.5, head = first ? 1e3 : 0; // the opening card is already printed at frame 0
    const q = M.ease.inCubic(M.map(lt, dur - 0.18, dur - 0.01));
    g.save(); burnish(g, q, 0, W, 0, H);
    const F = first ? FIG.globe : FIG.star;
    const ps = first ? [-40, -39, -38, -37] : phases(cue.t0 + 0.05);
    smallCaps(g, cue.kicker || '', CX, 170, { size: 34, align: 'center', p: cutP(lt + head, 0.05, 0.45) });
    rules(g, CX, 198, 300, cutP(lt + head, 0.15, 0.5));
    const words = cue.text.split(' ').map((w) => ({ w }));
    const { lay, size } = fitLay(g, words, cue.text, { maxW: 1560, max: 176, min: 112, rows: 2, align: 'center' });
    const top = 262, base = top + size * 0.86;
    const nW = lay.length;
    lay.forEach((w, i) => cutText(g, w.w, CX + w.x, base + w.y, { size, tracking: 0.03, shade: true, p: cutP(lt + head, 0.25 + i * 0.12, 0.3) }));
    const subY = base + (lay.rows - 1) * size * 1.08 + 78;
    const fs = Math.min(0.8, (H - MG - subY - 30) / 560);
    drawFig(g, F, CX, subY + 30 + 280 * fs, fs, t, ps);
    if (cue.sub) cutText(g, cue.sub, CX, subY, { size: 48, family: CG, weight: 600, style: 'italic', tracking: 0.01, align: 'center', ghost: false, p: cutP(lt + head, 0.4 + nW * 0.12, 0.7) });
    g.restore();
  }
  const CX = W / 2;

  function lyricCue(g, cue, c) {
    const { t } = c, li = M.lineAt(cue, t), line = cue.lines[li], gi = GI.get(line);
    const next = cue.lines[li + 1], lineEnd = next ? next.t0 : cue.t1, lineStart = li === 0 ? Math.min(cue.t0, line.t0) : line.t0;
    const q = M.ease.inCubic(M.map(t, lineEnd - 0.16, lineEnd - 0.01));
    const sec = cue.section || 'verse';
    const words = line.words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    const cap = capOver(lineStart, lineEnd);
    const ci = CHOR.indexOf(cue), fig = FIG[figFor(line.text, gi)];
    let L, size, x0, blockTop, align = 'left', shade = false;
    g.save();
    if (sec === 'chorus') {
      const right = ci % 2 === 0, rcx = right ? 1450 : 470, rcy = 520, rr = 330;
      // the glory: rays cut round the roundel, a quarter per downbeat
      const di = nextIn(D(), cue.t0), passed = M.lastOf(D(), t) - di + 1, part = clamp((passed + M.e(t, D()[Math.max(di, M.lastOf(D(), t))] || cue.t0, (D()[Math.max(di, M.lastOf(D(), t))] || cue.t0) + 0.3)) / 4);
      g.save(); g.beginPath(); g.rect(right ? 1010 : MG, MG, right ? W - MG - 1010 : 910 - MG, H - 2 * MG); g.clip();
      g.beginPath(); g.moveTo(rcx, rcy); g.arc(rcx, rcy, 900, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(0.2 + part)); g.closePath(); g.clip();
      g.globalAlpha = 0.85; g.drawImage(RAYS, rcx - 850, rcy - 850); g.globalAlpha = 1; g.restore();
      const ps = phases(lineStart - 0.06, { quick: 0.1 });
      const wi = nextIn(D(), lineStart + 0.3), washT = D()[wi] ?? lineStart + 0.8;
      g.save(); burnish(g, q, rcx - rr - 4, rcx + rr + 4, 0, H);
      roundel(g, fig, rcx, rcy, rr, t, ps, { washT, ring: 1 });
      g.restore();
      ({ lay: L, size } = fitLay(g, words, line.text, { maxW: right ? 860 : 790, max: 168, min: 120, rows: 4, maxH: cap ? 680 : 760 }));
      x0 = right ? 130 : 1010; shade = true;
      blockTop = 540 - L.height / 2;
    } else if (sec === 'call') {
      ({ lay: L, size } = fitLay(g, words, line.text, { maxW: 1500, max: 200, min: 140, rows: 2, align: 'center', maxH: cap ? 560 : 640 }));
      x0 = CX; align = 'center'; shade = true; blockTop = 520 - L.height / 2;
      const bt = blockTop - 40, bh = L.height + 90, part = clamp(0.3 + (t - cue.t0) / 2.2);
      g.save(); g.beginPath(); g.rect(MG, MG, W - 2 * MG, H - 2 * MG); g.rect(240, bt, W - 480, bh); g.clip('evenodd');
      g.beginPath(); g.moveTo(CX, 540); g.arc(CX, 540, 1100, -Math.PI / 2, -Math.PI / 2 + TAU * M.ease.outCubic(part)); g.closePath(); g.clip();
      g.drawImage(RAYS, CX - 850, 540 - 850); g.restore();
    } else if (sec === 'bridge') {
      const bc = LYR.find((x) => x.section === 'bridge');
      drawFig(g, LAND, CX, 540, 1, t, phases(bc.t0 - 0.2, { fixed: 0.55 }), { tip: false });
      ({ lay: L, size } = fitLay(g, words, line.text, { maxW: 1400, max: 150, min: 112, rows: 2, align: 'center', maxH: 500 }));
      x0 = CX; align = 'center'; blockTop = 330 - L.height / 2;
      const hw = 760, hy = blockTop - 46, hh = L.height + 92;
      g.drawImage(PAPER, CX - hw, hy, 2 * hw, hh, CX - hw, hy, 2 * hw, hh);
    } else if (sec === 'outro') {
      ({ lay: L, size } = fitLay(g, words, line.text, { maxW: 1500, max: 160, min: 116, rows: 2, align: 'center', maxH: 480 }));
      x0 = CX; align = 'center'; shade = true; blockTop = 300 - L.height / 2;
      const names = ['globe', 'drum', 'tower', 'dial', 'star'], d0 = nextIn(D(), cue.t0 - 0.1);
      names.forEach((nm, k) => {
        const tk = D()[d0 + k] ?? cue.t0 + k * 1.6, x = 300 + k * 330, y = 760;
        if (t < tk - 0.05) return;
        const e = M.ease.outQuint(clamp((t - tk + 0.05) / 0.55));
        roundel(g, FIG[nm], x, y - 30 * Math.sin(Math.PI * e) * (1 - e), 112 * Math.exp(Math.log(0.4) * (1 - e)), t, phases(tk - 1.6, { fixed: 0.3 }), { washT: tk + 0.25, ring: e, tip: false });
      });
    } else if (sec === 'pre') {
      drawFig(g, fig, CX, 300, 0.7, t, phases(lineStart - 0.05, { down: true }));
      ({ lay: L, size } = fitLay(g, words, line.text, { maxW: 1500, max: 150, min: 116, rows: 2, align: 'center', maxH: cap ? 330 : 440 }));
      x0 = CX; align = 'center'; blockTop = Math.max(500, 690 - L.height / 2 + (L.rows === 1 ? 30 : 0));
    } else { // verse: a plate figure on one side, the line cut on the other
      const left = gi % 2 === 0;
      g.save(); burnish(g, q, left ? 140 : 1100, left ? 860 : 1820, 0, H);
      drawFig(g, fig, left ? 500 : 1420, 500, 0.98, t, phases(lineStart - 0.06, { quick: 0.02 }));
      g.restore();
      ({ lay: L, size } = fitLay(g, words, line.text, { maxW: 840, max: 150, min: 112, rows: 4, maxH: cap ? 680 : 800 }));
      x0 = left ? 960 : 130; blockTop = 520 - L.height / 2;
    }
    if (cap) blockTop = Math.min(blockTop, H - 260 - L.height);
    blockTop = Math.max(blockTop, 120);
    // the line, cut word by word on its timestamps
    const bw = Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x));
    const bx = align === 'center' ? x0 - bw / 2 : x0;
    g.save(); burnish(g, q, bx - 30, bx + bw + 30, blockTop - 20, blockTop + L.height + 40);
    for (const w of L) {
      const p = cutP(t, w.s - 0.06, clamp((w.e - w.s) * 0.7, 0.12, 0.3));
      cutText(g, w.w, x0 + w.x, blockTop + size * 0.86 + w.y, { size, tracking: 0.03, shade, p });
    }
    g.restore();
    g.restore();
  }

  function factCue(g, cue, c) {
    const { t, lt, dur } = c, fi = FACTS.indexOf(cue), left = fi % 2 === 0;
    const q = M.ease.inCubic(M.map(lt, dur - 0.18, dur - 0.01));
    g.save(); burnish(g, q, 0, W, 0, H);
    const figs = ['tower', 'dial', 'globe', 'map', 'drum', 'star'], F = FIG[figs[fi % figs.length]];
    const deadline = cue === DEADLINE;
    // magnification roundel: flies in on an eased arc with a lift, growing log-linearly
    const e = M.ease.outQuint(clamp(lt / 0.7)), tx = left ? 500 : 1420, ty = 520;
    const x = M.lerp(CX, tx, e), y = M.lerp(560, ty, e) - 70 * Math.sin(Math.PI * e), r = 320 * Math.exp(Math.log(0.3) * (1 - e));
    roundel(g, F, x, y, r, t, phases(cue.t0 + 0.12), { ring: clamp(lt / 0.6), washT: deadline ? cue.t0 + 1.4 : null });
    const cx0 = left ? 940 : 130, mw = 860;
    const words = cue.big.split(' ').map((w) => ({ w }));
    const lab = cue.label ? M.wrap(g, cue.label, mw, { size: 54, family: CG, weight: 600, style: 'italic' }) : [];
    const room = (capOver(cue.t0, cue.t1) ? H - 260 : H - MG - 20) - 120 - 100 - lab.length * 62 - (cue.note ? 70 : 0);
    const { lay, size } = fitLay(g, words, cue.big, { maxW: mw, max: 230, min: 120, rows: 2, family: DS, tracking: 0.02, maxH: Math.max(260, room) });
    const hBlock = 70 + lay.height + 30 + lab.length * 62 + (cue.note ? 70 : 0);
    let top = 540 - hBlock / 2; if (capOver(cue.t0, cue.t1)) top = Math.min(top, H - 260 - hBlock); top = Math.max(top, 120);
    smallCaps(g, cue.kicker || '', cx0, top + 30, { size: 32, p: cutP(lt, 0.2, 0.4) });
    const kw = M.measure(g, (cue.kicker || '').toUpperCase(), { size: 32, family: CG, weight: 600, tracking: 0.26 });
    if (cue.kicker) rules(g, cx0 + Math.min(kw, 360) / 2, top + 54, Math.min(kw, 360) / 2 + 10, cutP(lt, 0.3, 0.4));
    const b0 = top + 70 + size * 0.86;
    lay.forEach((w, i) => cutText(g, w.w, cx0 + w.x, b0 + w.y, { size, tracking: 0.02, shade: true, p: cutP(lt, 0.35 + i * 0.16, 0.34) }));
    const ly = top + 70 + lay.height + 30 + 44;
    lab.forEach((l, i) => cutText(g, l, cx0, ly + i * 62, { size: 54, family: CG, weight: 600, style: 'italic', ghost: false, p: cutP(lt, 0.75 + i * 0.25, 0.55) }));
    if (cue.note) smallCaps(g, cue.note, cx0, ly + lab.length * 62 + 34, { size: 28, tracking: 0.2, p: cutP(lt, 1.3, 0.5) });
    g.restore();
  }

  function factsCue(g, cue, c) {
    const { t, lt, dur } = c;
    const q = M.ease.inCubic(M.map(lt, dur - 0.16, dur - 0.01));
    g.save(); burnish(g, q, 0, W, 0, H);
    smallCaps(g, cue.kicker || '', CX, 190, { size: 34, align: 'center', p: cutP(lt, 0, 0.3) });
    rules(g, CX, 218, 220, cutP(lt, 0.05, 0.35));
    const n = cue.items.length, yLast = capOver(cue.t0, cue.t1) ? H - 250 : H - MG - 40;
    const gap = n > 1 ? Math.min(160, (yLast - 340) / (n - 1)) : 160, k = gap / 160;
    // one size for the whole list, so the column reads as a table; long rows step down to fit the plate
    let bs = Math.round(116 * Math.min(1, k * 1.1)), ls = Math.round(56 * Math.min(1, 0.4 + 0.6 * k));
    const xL = 520, wMax = W - MG - 20 - xL;
    cue.items.forEach((it) => {
      const wb = M.measure(g, it.big, { size: bs, family: DS, tracking: 0.02 }), wl = it.label ? M.measure(g, it.label, { size: ls, family: CG, weight: 600, style: 'italic' }) : 0;
      const tot = wb + (wl ? 44 + wl : 0); if (tot > wMax) { const f = wMax / tot; bs = Math.max(56, Math.floor(bs * f)); ls = Math.max(30, Math.floor(ls * f)); }
    });
    const r = 52 * Math.min(1, bs / 116);
    cue.items.forEach((it, i) => {
      if (t < it.t - 0.08) return;
      const y = 340 + i * gap, avail = cue.t1 - 0.55 - (it.t - 0.08), ks = clamp(avail / 0.52, 0.1, 1), il = (t - it.t + 0.08) / ks;
      roundel(g, MINI, xL - 90 * r / 52, y - 38 * bs / 116, r, t, phases(it.t - 0.08, { fixed: 0.12 }), { ring: clamp(il / 0.2), tip: false, groundP: 1, fs: 1.3 });
      const bw = cutText(g, it.big, xL, y, { size: bs, tracking: 0.02, shade: true, p: cutP(il, 0, 0.26) });
      if (it.label) cutText(g, it.label, xL + bw + 44 * bs / 116, y, { size: ls, family: CG, weight: 600, style: 'italic', ghost: false, p: cutP(il, 0.12, 0.4) });
    });
    g.restore();
  }

  // deckled paper slip, laid down; script written along it
  const DECK = (() => { const R = M.rng(29), a = []; for (let k = 0; k < 400; k++) a.push(R()); return a; })();
  function captionCue(g, cue, c) {
    const { lt, dur } = c, cf = { family: CG, weight: 600, style: 'italic' }, maxTW = W - 2 * MG - 160;
    let size = 44, rows = [cue.text];
    if (M.measure(g, cue.text, { size, ...cf }) > maxTW) { size = Math.max(34, Math.floor(44 * maxTW / M.measure(g, cue.text, { size: 44, ...cf }))); if (M.measure(g, cue.text, { size, ...cf }) > maxTW) rows = M.wrap(g, cue.text, maxTW, { size, ...cf }); }
    const tw = Math.max(...rows.map((r) => M.measure(g, r, { size, ...cf }))), hw = tw / 2 + 64, hh = 44 + (rows.length - 1) * size * 0.6, cy = 924 - (rows.length - 1) * size * 0.6;
    const lay = M.ease.outCubic(clamp(lt / 0.3)), peel = M.ease.inCubic(M.map(lt, dur - 0.2, dur));
    if (peel >= 1) return;
    g.save();
    g.translate(CX, cy - 8 * (1 - lay) - 20 * peel); const sc = 1.04 - 0.04 * lay + 0.03 * peel; g.scale(sc, sc); g.rotate(-0.006 + 0.03 * peel);
    g.globalAlpha = 1 - peel;
    const path = new Path2D(); let k = 0;
    for (let x = -hw; x <= hw; x += 6) path.lineTo(x, -hh + DECK[k++ % 400] * 3);
    for (let y = -hh; y <= hh; y += 6) path.lineTo(hw - DECK[k++ % 400] * 3, y);
    for (let x = hw; x >= -hw; x -= 6) path.lineTo(x, hh - DECK[k++ % 400] * 3);
    for (let y = hh; y >= -hh; y -= 6) path.lineTo(-hw + DECK[k++ % 400] * 3, y);
    path.closePath();
    g.save(); g.translate(4 + 6 * (1 - lay) + 10 * peel, 5 + 6 * (1 - lay) + 10 * peel); g.fillStyle = 'rgba(60,40,20,0.2)'; g.fill(path); g.restore();
    g.fillStyle = C.slip; g.fill(path); g.strokeStyle = 'rgba(120,90,50,0.35)'; g.lineWidth = 1; g.stroke(path);
    rows.forEach((r, i) => cutText(g, r, 0, 15 + (i - (rows.length - 1) / 2) * size * 1.2, { size, ...cf, align: 'center', ghost: false, p: cutP(lt, 0.15 + i * 0.5, Math.min(1.1, r.length / 40)) }));
    g.restore();
  }

  function ctaCue(g, cue, c) {
    const { t, lt } = c;
    const e = M.ease.outQuint(clamp(lt / 0.8)), x = M.lerp(CX, 480, e), y = M.lerp(560, 540, e) - 60 * Math.sin(Math.PI * e), r = 320 * Math.exp(Math.log(0.3) * (1 - e));
    const wi = nextIn(D(), cue.t0 + 2.2);
    roundel(g, FIG.globe, x, y, r, t, phases(cue.t0 + 0.1), { ring: clamp(lt / 0.7), washT: D()[wi] ?? cue.t0 + 2.4 });
    const x0 = 900, mw = 924;
    const kSize = Math.min(28, M.fit(g, (cue.kicker || '').toUpperCase(), mw, { family: CG, weight: 600, tracking: 0.16 }, 22, 28));
    smallCaps(g, cue.kicker || '', x0, 200, { size: kSize, tracking: 0.16, p: cutP(lt, 0.3, 0.6) });
    if (cue.kicker) rules(g, x0 + 200, 228, 200, cutP(lt, 0.45, 0.4));
    // the end card's own text, else the film's title; a line too long for the plate wraps at 84 px
    const lines = [];
    String(cue.text || MAIN_TITLE).split('|').map((s) => s.trim()).filter(Boolean).forEach((l) => {
      const s = Math.min(132, M.fit(g, l, mw, { family: DS, tracking: 0.02 }, 84, 132));
      if (M.measure(g, l, { size: s, family: DS, tracking: 0.02 }) <= mw + 2) lines.push([l, s]);
      else balWrap(g, l, mw, { size: 84, family: DS, tracking: 0.02 }).forEach((r) => lines.push([r, Math.min(84, M.fit(g, r, mw, { family: DS, tracking: 0.02 }, 56, 84))]));
    });
    // the date line is dropped when the headline already carries that date
    const dateIn = (() => {
      if (!cue.date) return false; const ht = tok(cue.text || MAIN_TITLE), dt = tok(cue.date), nums = dt.filter((x) => /\d/.test(x));
      if (!nums.length || !nums.every((x) => ht.includes(x))) return false;
      const mon = dt.filter((x) => /^[A-Z]{3,}$/.test(x) && /^(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)/.test(x));
      return mon.every((m) => ht.some((h) => h.slice(0, 3) === m.slice(0, 3)));
    })();
    const date = dateIn ? '' : cue.date;
    let yy = cue.kicker ? 250 : 200;
    if (!cue.text && MAIN_TITLE) { // fallback card: the title set as a block, centred on the roundel
      lines.length = 0;
      const { lay, size } = fitLay(g, MAIN_TITLE.split(' ').map((w) => ({ w })), MAIN_TITLE, { maxW: mw, max: 132, min: 96, rows: 3, maxH: 460 });
      for (let r = 0; r < lay.rows; r++) lines.push([lay.filter((w) => w.row === r).map((w) => w.w).join(' '), size]);
      const extra = (date ? 96 + 64 : 0) + (cue.sub ? 130 : 0);
      yy = Math.max(200, 540 - (lines.length * size * 1.02 + extra) / 2 - size * 0.3);
    }
    lines.forEach(([l, s], i) => {
      yy += s * 1.02;
      cutText(g, l, x0, yy, { size: s, tracking: 0.02, shade: true, p: cutP(lt, 0.6 + i * 0.4, 0.45) });
    });
    if (date) { yy += 96; cutText(g, date, x0, yy, { size: 64, family: DS, style: 'italic', tracking: 0.01, p: cutP(lt, 1.5, 0.6) }); }
    if (cue.sub) {
      const sl = M.wrap(g, cue.sub, mw, { size: 36, family: CG, weight: 600, style: 'italic' });
      yy += 30; sl.forEach((l, i) => cutText(g, l, x0, yy + 50 + i * 46, { size: 36, family: CG, weight: 600, style: 'italic', ghost: false, p: cutP(lt, 2.1 + i * 0.35, 0.6) }));
    }
  }

  // greedy wrap, then narrowed until the row count would grow, so no word is left alone on its row
  function balWrap(g, l, mw, f) {
    const rows = M.wrap(g, l, mw, f); if (rows.length < 2) return rows;
    let best = rows;
    for (let w = mw - 12; w > mw * 0.4; w -= 12) { const r = M.wrap(g, l, w, f); if (r.length !== rows.length) break; best = r; }
    return best;
  }
  // no main cue (before the first cue, or a gap): the finished title plate, so no frame is ever bare paper
  function idlePlate(g, t) {
    rules(g, CX, 198, 300, 1);
    let y = 262;
    if (MAIN_TITLE) {
      const words = MAIN_TITLE.split(' ').map((w) => ({ w }));
      const { lay, size } = fitLay(g, words, MAIN_TITLE, { maxW: 1560, max: 176, min: 112, rows: 2, align: 'center', maxH: 420 });
      const base = y + size * 0.86;
      lay.forEach((w) => cutText(g, w.w, CX + w.x, base + w.y, { size, tracking: 0.03, shade: true }));
      y = base + (lay.rows - 1) * size * 1.08 + 48;
    }
    const fs = Math.min(0.8, (H - MG - y - 30) / 560);
    drawFig(g, FIG.globe, CX, y + 30 + 280 * fs, fs, t, [-40, -39, -38, -37]);
  }

  window.STYLE = {
    name: 'engraving',
    fonts: ['400 100px "DM Serif Display"', 'italic 400 100px "DM Serif Display"', '600 40px "Cormorant Garamond"', 'italic 600 40px "Cormorant Garamond"'],
    bg(g, c) { PAPER = plateFor(c.cue); g.fillStyle = C.paper; g.fillRect(0, 0, W, H); g.drawImage(PAPER, 0, 0); if (!c.cue) idlePlate(g, c.t); },
    cues: { title: titleCue, lyric: lyricCue, fact: factCue, facts: factsCue, caption: captionCue, cta: ctaCue },
    post(g) { M.vignette(g, W, H, 0.16, '70,48,24'); },
  };
})();
