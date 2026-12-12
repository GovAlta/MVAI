/* STYLE: briefingboard — "Engineering Briefing Board"
 * Ported from Lemo-Opuscar "Engineering Briefing Board" (MIT, © 2026 LemoLab), styles/briefing-board.
 * One real whiteboard wall, filmed: enamel lit by a window (falloff, a sliding reflection), ghosts of
 * erased marker, an aluminium frame on a warm grey wall and a marker tray nearest the lens.
 * Ink has fixed meanings: graphite = names, rules, words; blue = measurement (numbers, dimension
 * lines, projection lines); red = the decision (the team, the deadline, a rejection). Marker
 * lettering (Permanent Marker) writes itself word by word with a wet-tip glint; printed tags and cards
 * (Archivo) land with weight, pinned by magnets that clack on in rhythm; a pitted rubber stamp jolts
 * the camera. One continuous camera rides leader lines from cell to cell of the wall; reused cells are
 * erased to a 7 % ghost first. Only at the end card does the camera pull back to show the whole wall.
 * Everything is a pure function of t: the wall plan, cells and camera stops are computed once.
 */
(function () {
  const W = 1920, H = 1080, TAU = Math.PI * 2, D2R = Math.PI / 180;
  const BW = 10000, BH = 5625, CW = 2000, CH = 1125, BOXW = 1440, LBOX = 1180;
  const C = {
    enamel: '#F3F1EB', wall: '#8F8B83', graphite: '#23272E', blue: '#1F4FC8', red: '#B5301B', redMark: '#C8361E',
    grey: '#6C727B', paper: '#FBFAF6', shadow: '30,26,20',
  };
  const MAG = { graphite: ['#5A5F67', '#202328'], red: ['#E04A2F', '#A82813'], blue: ['#3463D6', '#1A3C99'], white: ['#FFFFFF', '#CFCDC7'] };
  const PM = 'Permanent Marker', AR = 'Archivo', AB = 'Archivo Black', PX = 'IBM Plex Mono';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  // frame 0 is a finished composition: a film that does not open on a title card gets one, written on the board
  // before the film starts, from the film's own title (or its first title card / first fact) — it is never a cue
  if (MAIN.length && MAIN[0].t0 >= 0.3 && !(MAIN[0].type === 'title' && MAIN[0].t0 === 0)) {
    const ttl = CUES.find((q) => q.type === 'title' && q.text), fct = CUES.find((q) => q.big);
    const text = String(TL.title || (ttl && ttl.text) || (fct && fct.big) || '').trim();
    if (text) MAIN.unshift({ type: 'title', t0: 0, t1: MAIN[0].t0, text, synthetic: true });
  }
  const TEAM = M.keyTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const NUM = /^(ten|one|two|three|four|five|\d.*)$/i;
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’×–-]/g, '').replace(/[,.!?]+$/, '');

  // ---------------------------------------------------------------- helpers
  const MC = document.createElement('canvas').getContext('2d');
  const fnt = (w, s, f, st = 'normal') => `${st} ${w} ${s}px "${f}"`;
  function meas(str, s, f = PM, w = 400, tr = 0) {
    MC.font = fnt(w, s, f); if ('letterSpacing' in MC) MC.letterSpacing = (tr * s) + 'px';
    const v = MC.measureText(str).width; if ('letterSpacing' in MC) MC.letterSpacing = '0px'; return v;
  }
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  // velocity ∝ u^a (1-u)^b, integrated: speed and acceleration never jump (STYLE.md §5)
  function betaLUT(a, b) {
    const N = 512, L = new Float32Array(N + 1); let s = 0;
    for (let i = 1; i <= N; i++) { const u = (i - 0.5) / N; s += Math.pow(u, a) * Math.pow(1 - u, b); L[i] = s; }
    for (let i = 0; i <= N; i++) L[i] /= s;
    return (u) => { u = M.clamp(u); const f = u * N, i = Math.floor(f); return i >= N ? 1 : L[i] + (L[i + 1] - L[i]) * (f - i); };
  }
  const EZ = betaLUT(2, 3.2), EZ2 = betaLUT(1.7, 2.6);
  const eo = (u) => 1 - Math.pow(1 - M.clamp(u), 3);
  const seg = (t, a, b) => M.clamp((t - a) / (b - a));
  function nextOf(arr, t) { for (let i = 0; i < arr.length; i++) if (arr[i] >= t) return arr[i]; return t; }
  const nextBeat = (t) => nextOf(M.A.beats, t);
  const nextDown = (t) => nextOf(M.A.downbeats && M.A.downbeats.length ? M.A.downbeats : M.A.beats, t);
  function beatsFrom(t, n) { const b = M.A.beats, out = []; for (let i = 0; i < b.length && out.length < n; i++) if (b[i] >= t) out.push(b[i]); while (out.length < n) out.push((out[out.length - 1] || t) + 0.4); return out; }

  // ---------------------------------------------------------------- board texture (built once)
  let BOARD = null, SPECK = null;
  function buildBoard() {
    const s = 0.25, bw = Math.ceil(BW * s), bh = Math.ceil(BH * s), r = M.rng(31);
    BOARD = mk(bw, bh, (x) => {
      x.fillStyle = C.enamel; x.fillRect(0, 0, bw, bh);
      const lo = mk(80, 45, (lx) => {
        const id = lx.createImageData(80, 45);
        for (let i = 0; i < id.data.length; i += 4) { const v = 243 + (r() - 0.5) * 6; id.data[i] = v; id.data[i + 1] = v - 1.5; id.data[i + 2] = v - 6; id.data[i + 3] = 255; }
        lx.putImageData(id, 0, 0);
      });
      x.globalAlpha = 0.55; x.imageSmoothingQuality = 'high'; x.drawImage(lo, 0, 0, bw, bh); x.globalAlpha = 1;
      // ghosts of earlier marker work, mostly wiped by eraser swipes
      const gc = mk(bw, bh, (gx) => {
        const cols = ['38,44,55', '31,79,200', '200,58,33'];
        for (let i = 0; i < 260; i++) {
          const X = r() * bw, Y = r() * bh, col = cols[r() < 0.66 ? 0 : r() < 0.7 ? 1 : 2];
          gx.save(); gx.translate(X, Y); gx.rotate((r() - 0.5) * 0.14); gx.globalAlpha = 0.025 + r() * 0.045;
          gx.strokeStyle = `rgb(${col})`; gx.lineCap = 'round'; gx.lineJoin = 'round'; gx.lineWidth = (6 + r() * 4) * s;
          const k = r();
          if (k < 0.34) { gx.beginPath(); gx.moveTo(0, 0); for (let j = 0; j < 6; j++) gx.lineTo((j + 1) * (40 + r() * 70) * s, (r() - 0.5) * 100 * s); gx.stroke(); }
          else if (k < 0.7) { gx.beginPath(); gx.moveTo(0, 0); gx.lineTo((250 + r() * 900) * s, (r() - 0.5) * 60 * s); gx.stroke(); }
          else if (k < 0.8) { gx.strokeRect(0, 0, (150 + r() * 500) * s, (80 + r() * 260) * s); }
          else { gx.beginPath(); gx.arc(0, 0, (50 + r() * 160) * s, 0, TAU); gx.stroke(); }
          gx.restore();
        }
        // eraser swipes: drawn into a small mask and scaled up, which softens them like felt
        const q = 0.125, mask = mk(Math.ceil(bw * q), Math.ceil(bh * q), (mx) => {
          for (let i = 0; i < 300; i++) {
            const X = r() * bw * q, Y = r() * bh * q, len = (300 + r() * 900) * s * q, wd = (90 + r() * 170) * s * q;
            mx.save(); mx.translate(X, Y); mx.rotate((r() - 0.5) * 0.5); mx.globalAlpha = 0.45 + r() * 0.5;
            mx.fillStyle = '#000'; mx.beginPath(); mx.ellipse(0, 0, len / 2, wd / 2, 0, 0, TAU); mx.fill(); mx.restore();
          }
        });
        gx.globalCompositeOperation = 'destination-out'; gx.imageSmoothingQuality = 'high'; gx.drawImage(mask, 0, 0, bw, bh);
      });
      x.drawImage(gc, 0, 0);
      const q2 = 0.0625, haze = mk(Math.ceil(bw * q2), Math.ceil(bh * q2), (hx) => {
        for (let i = 0; i < 110; i++) {
          const X = r() * bw * q2, Y = r() * bh * q2, len = (400 + r() * 1200) * s * q2, wd = (60 + r() * 130) * s * q2;
          hx.save(); hx.translate(X, Y); hx.rotate((r() - 0.5) * 0.35); hx.globalAlpha = 0.03 + r() * 0.035;
          hx.fillStyle = '#8a8f96'; hx.beginPath(); hx.ellipse(0, 0, len / 2, wd / 2, 0, 0, TAU); hx.fill(); hx.restore();
        }
      });
      x.imageSmoothingQuality = 'high'; x.drawImage(haze, 0, 0, bw, bh);
    });
    // fine enamel speckle at board resolution, tiled and anchored to the board (multiplied)
    SPECK = mk(256, 256, (x) => {
      const id = x.createImageData(256, 256), d = id.data;
      for (let i = 0; i < d.length; i += 4) { const q = r(), v = q < 0.004 ? 222 : q < 0.07 ? 249 : 255; d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255; }
      x.putImageData(id, 0, 0);
    });
  }

  // ---------------------------------------------------------------- camera / projection
  let CAM = null;          // camera pose of the current frame (recomputed from t every frame)
  function setT(g, cam, h = 0) {
    const k = 1 / (1 - h * cam.z / 1700), z = cam.z * k, cs = Math.cos(cam.roll) * z, sn = Math.sin(cam.roll) * z;
    const ox = W / 2 + cam.bx, oy = H / 2 + cam.by;
    g.setTransform(cs, sn, -sn, cs, ox - (cs * cam.x - sn * cam.y), oy - (sn * cam.x + cs * cam.y));
  }
  const LIGHT = [0.55, 0.85];   // shadow offset per unit of height (window at the upper left)

  // ---------------------------------------------------------------- ink primitives (board coords)
  let GA = 1;   // alpha multiplier: 1 for ink, ~0.07 for an erased ghost
  function polyLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; }
  function partial(P, p) {
    const L = polyLen(P), need = L * M.clamp(p); let d = 0; const Q = [P[0]]; let ang = 0;
    for (let i = 1; i < P.length; i++) {
      const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); ang = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]);
      if (d + l >= need) { const u = l ? (need - d) / l : 0; Q.push([M.lerp(P[i - 1][0], P[i][0], u), M.lerp(P[i - 1][1], P[i][1], u)]); return { Q, ang }; }
      Q.push(P[i]); d += l;
    }
    return { Q, ang };
  }
  function glint(g, x, y, r) { g.globalAlpha = GA * 0.75; g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(x, y, r, r * 0.6, -0.6, 0, TAU); g.fill(); g.globalAlpha = GA; }
  function arrowHead(g, x, y, ang, lw, col, sc = 1) {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(sc, sc); g.strokeStyle = col; g.lineWidth = lw * 0.9; g.lineCap = 'round'; g.lineJoin = 'round';
    g.globalAlpha = GA * 0.9; g.beginPath(); g.moveTo(-lw * 3.4, -lw * 1.9); g.lineTo(0, 0); g.lineTo(-lw * 3.4, lw * 1.9); g.stroke(); g.restore();
  }
  // a marker stroke along P, drawn to fraction p: flat ink ~90 %, lighter core, round caps, wet tip
  function ink(g, P, p, lw, col, o = {}) {
    if (p <= 0) return null;
    const { Q, ang } = partial(P, p);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    if (o.dash) g.setLineDash(o.dash);
    g.beginPath(); g.moveTo(Q[0][0], Q[0][1]); for (let i = 1; i < Q.length; i++) g.lineTo(Q[i][0], Q[i][1]);
    g.strokeStyle = col; g.lineWidth = lw; g.globalAlpha = GA * (o.alpha ?? 0.9); g.stroke();
    if (!o.dash) { g.strokeStyle = '#fff'; g.lineWidth = lw * 0.4; g.globalAlpha = GA * 0.1; g.stroke(); }
    g.restore();
    const tip = Q[Q.length - 1];
    if (p < 1 && GA === 1 && !o.noGlint) glint(g, tip[0], tip[1], lw * 0.35);
    return { tip, ang };
  }
  function wobble(x0, y0, x1, y1, n, amp, seed) {
    const P = []; for (let i = 0; i <= n; i++) { const u = i / n; P.push([M.lerp(x0, x1, u), M.lerp(y0, y1, u) + M.noise(u * 3 + seed, seed) * amp]); } return P;
  }
  // marker lettering: a word written in its direction (diagonal wipe), per-word tilt and baseline jitter
  function writeWord(g, w, p, col) {
    if (p <= 0) return;
    const s = w.size;
    g.save(); g.translate(w.x, w.y); g.rotate(w.rot || 0);
    let k = 0;
    if (p < 1) {
      k = -s * 0.15 + (w.width + s * 0.5) * p;
      g.beginPath(); g.moveTo(-s * 0.4, -s * 1.15); g.lineTo(k + s * 0.35, -s * 1.15); g.lineTo(k - s * 0.2, s * 0.4); g.lineTo(-s * 0.4, s * 0.4); g.closePath(); g.clip();
    }
    // a word the camera is panning past the frame edge fades over the last few px (moving ink only: static
    // blocks sit inside the 96 px safe area, so they never reach this band; mid-travel the band widens into
    // the margin so the outgoing block dissolves at the edge instead of being sliced); fully off-frame: skipped
    const tr = g.getTransform(), cx = [0, w.width, 0, w.width], cy = [-s * 0.8, -s * 0.8, s * 0.25, s * 0.25];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < 4; i++) { const X = tr.a * cx[i] + tr.c * cy[i] + tr.e, Y = tr.b * cx[i] + tr.d * cy[i] + tr.f; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    const cw = g.canvas.width, ch = g.canvas.height, inset = Math.min(x0, y0, cw - x1, ch - y1) / (cw / W);
    if (x1 < 0 || y1 < 0 || x0 > cw || y0 > ch) { g.restore(); return; }
    const mv = (CAM && CAM.mv) || 0, EF = M.clamp((inset + 40 - 70 * mv) / (80 + 120 * mv));
    g.font = fnt(400, s, PM); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = col; g.globalAlpha = GA * 0.93 * EF; g.fillText(w.w, 0, w.dy || 0);
    g.globalAlpha = GA * 0.25 * EF; g.strokeStyle = col; g.lineWidth = s * 0.022; g.lineJoin = 'round'; g.strokeText(w.w, 0, w.dy || 0);
    g.restore();
    if (p < 1 && GA === 1) glint(g, w.x + M.clamp(k, 0, w.width), w.y - s * 0.35 + Math.sin(p * 9) * s * 0.18, s * 0.045);
  }

  // ---------------------------------------------------------------- props (with height, parallax and a window shadow)
  function shadowRR(g, x, y, w, h, r, hgt) {
    const ox = LIGHT[0] * hgt, oy = LIGHT[1] * hgt, b = 2 + hgt * 0.35;
    g.fillStyle = `rgb(${C.shadow})`;
    g.globalAlpha = GA * M.clamp(0.16 - hgt * 0.0012, 0.05, 0.16); M.rr(g, x + ox - b, y + oy - b, w + 2 * b, h + 2 * b, r + b); g.fill();
    g.globalAlpha = GA * M.clamp(0.2 - hgt * 0.002, 0.04, 0.2); M.rr(g, x + ox, y + oy, w, h, r); g.fill();
    g.globalAlpha = GA;
  }
  function magnet(g, X, Y, r, col = 'graphite', hgt = 8) {
    if (GA < 1) return;
    const [hi, lo] = MAG[col] || MAG.graphite;
    setT(g, CAM, 0);
    g.fillStyle = `rgb(${C.shadow})`; g.globalAlpha = M.clamp(0.34 - hgt * 0.004, 0.08, 0.34);
    g.beginPath(); g.arc(X + LIGHT[0] * hgt, Y + LIGHT[1] * hgt, r * (1.02 + hgt * 0.004), 0, TAU); g.fill();
    setT(g, CAM, hgt);
    const gr = g.createRadialGradient(X - r * 0.35, Y - r * 0.4, r * 0.1, X, Y, r);
    gr.addColorStop(0, hi); gr.addColorStop(1, lo);
    g.globalAlpha = 1; g.fillStyle = gr; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = r * 0.05; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(X - r * 0.3, Y - r * 0.42, r * 0.38, r * 0.16, -0.5, 0, TAU); g.fill();
    setT(g, CAM, 0);
  }
  // landing: lowered from the camera side, lands, bounces, settles as its shadow tightens
  function landing(t, tl) {
    if (t < tl - 0.32) return null;
    if (t < tl) { const u = EZ((t - (tl - 0.32)) / 0.32); return { h: 8 + 120 * (1 - u), dx: -70 * (1 - u), dy: -110 * (1 - u), x: 0 }; }
    const x = t - tl; return { h: 8 + 10 * Math.exp(-9 * x) * Math.abs(Math.sin(x * 24)), dx: 0, dy: 0, x };
  }
  function clack(t, tl) {   // a magnet pinned on: quick drop and a small bounce
    if (t < tl - 0.1) return null;
    if (t < tl) return 8 + 46 * (1 - seg(t, tl - 0.1, tl));
    const x = t - tl; return 8 + 7 * Math.exp(-12 * x) * Math.abs(Math.sin(x * 30));
  }
  function tagGeom(text, s) { const tw = meas(text, s, AR, 700, 0.05), h = s * 1.75, mr = s * 0.42; return { tw, h, mr, w: tw + h * 0.45 + mr * 2 + s * 0.7 }; }
  // a printed magnetic tag (one to three words), pinned at its magnet; swings as it lands
  function tag(g, text, X, Y, s, t, tl, o = {}) {
    if (GA < 1) return;
    const L = landing(t, tl); if (!L) return;
    const { tw, h, mr, w } = tagGeom(text, s);
    const rot = ((o.rot ?? -1.5) + 9 * Math.exp(-4.5 * L.x) * Math.cos(L.x * 13) * (L.x > 0 ? 1 : 0)) * D2R;
    const x0 = -h * 0.5, y0 = -h / 2;
    setT(g, CAM, 0); g.save(); g.translate(X + L.dx, Y + L.dy); g.rotate(rot); shadowRR(g, x0, y0, w, h, h * 0.12, L.h); g.restore();
    setT(g, CAM, L.h); g.save(); g.translate(X + L.dx, Y + L.dy); g.rotate(rot);
    g.fillStyle = o.paper || C.paper; M.rr(g, x0, y0, w, h, h * 0.12); g.fill();
    g.strokeStyle = 'rgba(30,30,30,.12)'; g.lineWidth = 2; g.stroke();
    const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(0,0,0,.05)'); g.fillStyle = gr; g.fill();
    M.text(g, text, x0 + h * 0.5 + mr + s * 0.42, y0 + h * 0.5 + s * 0.36, { size: s, family: AR, weight: 700, tracking: 0.05, color: o.color || C.graphite });
    g.restore();
    magnet(g, X + L.dx, Y + L.dy, mr, o.magnet || 'graphite', L.h + 4);
    setT(g, CAM, 0);
  }
  // a printed card: rows of sans text, pinned by magnets at the top corners
  function card(g, rows, X, Y, s, t, tl, o = {}) {
    if (GA < 1) return;
    const L = landing(t, tl); if (!L) return;
    const pad = s * 0.85, lh = s * 1.38, w = Math.max(...rows.map((r) => meas(r, s, AR, 500))) + pad * 2, h = rows.length * lh + pad * 1.3;
    const rot = (o.rot ?? 0.8) * D2R;
    setT(g, CAM, 0); g.save(); g.translate(X + L.dx, Y + L.dy); g.rotate(rot); shadowRR(g, 0, 0, w, h, 6, L.h); g.restore();
    setT(g, CAM, L.h); g.save(); g.translate(X + L.dx, Y + L.dy); g.rotate(rot);
    g.fillStyle = C.paper; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(0,0,0,.05)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(30,30,30,.1)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
    if (o.rule) { g.fillStyle = o.rule; g.fillRect(pad, pad * 0.45, s * 1.6, s * 0.14); }
    rows.forEach((r, i) => M.text(g, r, pad, pad * 0.75 + s * 0.95 + i * lh, { size: s, family: AR, weight: 500, color: C.graphite }));
    const pts = [[s * 0.9, s * 0.2], [w - s * 0.9, s * 0.2]].map(([px, py]) => [Math.cos(rot) * px - Math.sin(rot) * py, Math.sin(rot) * px + Math.cos(rot) * py]);
    g.restore();
    const mh = clack(t, tl + 0.12) ?? 40;
    for (const [px, py] of pts) magnet(g, X + L.dx + px, Y + L.dy + py, s * 0.42, o.magnet || 'graphite', L.h + mh);
    setT(g, CAM, 0);
    return { w, h };
  }
  // pitted red rubber stamp, cached per text
  const STAMPS = {};
  function stampTex(text, s) {
    const key = text + '|' + s; if (STAMPS[key]) return STAMPS[key];
    const tw = meas(text, s, AB, 400, 0.02), pw = Math.ceil(tw + s * 0.9), ph = Math.ceil(s * 1.5), pad = 10;
    const r = M.rng(text.length * 97 + s);
    const cv = mk(pw + pad * 2, ph + pad * 2, (x) => {
      x.translate(pad, pad); x.strokeStyle = C.red; x.fillStyle = C.red;
      x.lineWidth = s * 0.09; x.beginPath(); x.roundRect(s * 0.06, s * 0.06, pw - s * 0.12, ph - s * 0.12, s * 0.12); x.stroke();
      x.lineWidth = s * 0.03; x.beginPath(); x.roundRect(s * 0.2, s * 0.2, pw - s * 0.4, ph - s * 0.4, s * 0.08); x.stroke();
      M.text(x, text, pw / 2, ph / 2 + s * 0.36, { size: s, family: AB, tracking: 0.02, color: C.red, align: 'center' });
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out';
      const n = Math.round(pw * ph / 90);
      for (let i = 0; i < n; i++) { x.globalAlpha = 0.25 + r() * 0.55; x.beginPath(); x.arc(r() * (pw + pad * 2), r() * (ph + pad * 2), 0.6 + r() * s * 0.022, 0, TAU); x.fill(); }
      for (let i = 0; i < 6; i++) { x.globalAlpha = 0.12 + r() * 0.16; x.filter = `blur(${s * 0.06}px)`; x.beginPath(); x.ellipse(r() * pw, r() * ph, s * (0.2 + r() * 0.5), s * (0.08 + r() * 0.2), r() * 3, 0, TAU); x.fill(); }
      x.filter = 'none';
    });
    return (STAMPS[key] = { cv, w: cv.width, h: cv.height });
  }
  function stamp(g, text, X, Y, s, rot, t, tl, fitW) {
    if (t < tl) return;
    const T = stampTex(text, s), u = seg(t, tl, tl + 0.07), sc = M.lerp(1.18, 1, eo(u)) * (fitW ? fitW / T.w : 1);
    g.save(); g.translate(X, Y); g.rotate(rot * D2R); g.scale(sc, sc);
    g.globalAlpha = GA * M.clamp(u * 1.6) * 0.92; g.drawImage(T.cv, -T.w / 2, -T.h / 2); g.restore(); g.globalAlpha = GA;
  }

  // ---------------------------------------------------------------- the wall plan (built once, on the first frame)
  const SEC = {
    verse: { size: 128, z: 1.28, roll: 0, lead: 'graphite' },
    pre: { size: 128, z: 1.28, roll: 0.5, lead: 'proj' },
    chorus: { size: 150, z: 1.32, roll: -1.3, lead: 'graphite' },
    call: { size: 168, z: 1.22, roll: 0, lead: 'graphite' },
    bridge: { size: 126, z: 1.26, roll: 0.6, lead: 'grey' },
    outro: { size: 146, z: 1.24, roll: -0.6, lead: 'graphite' },
  };
  // edge cells sit near the frame, so the aluminium, the wall and the tray come into those crops
  function cellXY(c, r) {
    let x = 1000 + CW * c + (M.hash(c * 7.1 + r * 13.7 + 1) - 0.5) * 140, y = 562.5 + CH * r + (M.hash(c * 3.3 + r * 17.9 + 5) - 0.5) * 60;
    if (c === 0) x -= 380; if (c === 4) x += 380; if (r === 0) y -= 40; if (r === 4) y += 300;
    return [x, y];
  }
  const leftOf = (cx) => M.clamp(cx - 700, 130, BW - 1600);
  const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a + 0.05);
  const ZONE = { x0: 6000, y0: 2250, x1: 10000, y1: 5625 };   // the end card's zone: kept for the reveal alone
  let PLAN = null;

  function buildPlan() {
    buildBoard();
    const PERSIST = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [3, 1], [2, 1], [2, 3]];
    const inZone = (c, r) => c >= 3 && r >= 2;
    const pmap = new Map(); let pi = 0;
    for (const c of MAIN) if (/^(title|fact|facts)$/.test(c.type) && pi < PERSIST.length) pmap.set(c, PERSIST[pi++]);
    const taken = new Set([...pmap.values()].map((v) => v + ''));
    const LYR = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (!inZone(c, r) && !taken.has([c, r] + '')) LYR.push([c, r]);
    const units = [];
    for (const cue of MAIN) {
      if (cue.type === 'lyric') cue.lines.forEach((ln, li) => { if (ln.words && ln.words.length) units.push({ kind: 'line', cue, ln, li, tStart: Math.min(...ln.words.map((w) => w.s)) - 0.06 }); });
      else units.push({ kind: cue.type, cue, tStart: cue.t0 });
    }
    units.sort((a, b) => a.tStart - b.tStart);
    // cells: persistent evidence keeps its cell; lyric lines take the nearest cell not used recently
    let cur = [0, 0]; const hist = [], K = Math.max(1, Math.min(5, LYR.length - 1));
    for (const u of units) {
      if (u.kind === 'cta') { u.cell = null; continue; }
      if (pmap.has(u.cue)) { u.cell = pmap.get(u.cue); u.persist = true; }
      else {
        const recent = hist.slice(-K).map((v) => v + '');
        const cand = LYR.filter((v) => !recent.includes(v + '') && v + '' !== cur + '');
        cand.sort((a, b) => (cheb(a, cur) - cheb(b, cur)) || (Math.hypot(a[0] - cur[0], a[1] - cur[1]) - Math.hypot(b[0] - cur[0], b[1] - cur[1])) || (hist.lastIndexOf(a) - hist.lastIndexOf(b)));
        u.cell = cand[0] || LYR[0]; hist.push(u.cell);
      }
      cur = u.cell;
    }
    const items = units.map((u, i) => build(u, i));
    // reuse: the previous occupant of a cell is erased to a ghost as the camera approaches
    const byCell = new Map();
    items.forEach((it) => { if (it.cell && !it.persist) { const k = it.cell + ''; if (!byCell.has(k)) byCell.set(k, []); byCell.get(k).push(it); } });
    for (const list of byCell.values()) for (let k = 0; k + 1 < list.length; k++) {
      const nx = list[k + 1]; list[k].e1 = [nx.tStart - 0.55, nx.tStart - 0.12];
      if (k + 2 < list.length) list[k].e2 = [list[k + 2].tStart - 0.55, list[k + 2].tStart - 0.12];
    }
    // camera stops + leaders along the reading path. The camera leaves a block only after its last word
    // is written and held; a printed item is left by a fast travel at the end of its cue; the travel
    // ends before the next block's first ink (or at most 0.3 s into it, when lines are back to back).
    const stops = [];
    let prev = null, lastMe = -1;
    items.forEach((it, i) => {
      const first = it.firstInk ?? it.tStart;
      let ms = -1, me = first - 0.02, long = false;
      if (prev) {
        long = !it.cell || !prev.cell || cheb(it.cell, prev.cell) > 1;
        const T = it.kind === 'cta' ? 1.1 : long ? 0.62 : 0.48, me0 = first - 0.02, free = prev.doneAt + prev.hold;
        ms = me0 - T;
        if (ms < free) ms = Math.min(free, Math.max(prev.doneAt + 0.03, me0 + 0.3 - T));
        ms = Math.max(ms, lastMe + 0.02);
        me = Math.max(me0, ms + T * 0.85);
        if (!long && it.cell && prev.cell) it.leader = makeLeader(prev, it, ms, me);
      }
      const cap = capOver(first, items[i + 1] ? items[i + 1].tStart : it.tStart + 4);
      const desired = cap ? 468 : 528, bot = cap ? H - 212 : H - 106;
      const bw = it.bb[2] - it.bb[0], bh = it.bb[3] - it.bb[1] + bw * 0.025, offX = Math.abs(it.fx - (it.bb[0] + it.bb[2]) / 2);
      let z = it.z;
      if (it.kind !== 'cta') z = Math.min(z, (W / 2 - 112) / (bw / 2 + offX), (desired - 108) / (bh / 2), (bot - desired) / (bh / 2));
      it.zc = z;
      stops.push({ ms, me, x: it.fx, y: it.fy - (desired - 540) / z, z, roll: it.roll * D2R, long, ease: it.kind === 'cta' ? EZ2 : EZ });
      lastMe = me;
      (it.subStops || []).forEach((s) => { const zz = s.zk ? z * s.zk : s.z; stops.push({ ...s, z: zz, y: s.y - (desired - 540) / zz, roll: (s.roll || 0) * D2R, ease: s.ease || EZ }); lastMe = Math.max(lastMe, s.me); });
      prev = it;
    });
    stops.sort((a, b) => a.ms - b.ms);
    const shakes = [];
    items.forEach((it) => (it.shakes || []).forEach((s) => shakes.push(s)));
    const byCue = new Map(); items.forEach((it) => { if (!byCue.has(it.cue)) byCue.set(it.cue, []); byCue.get(it.cue).push(it); });
    PLAN = { items, stops, shakes, byCue };
    return PLAN;
  }

  function makeLeader(a, b, ms, me) {
    const A = a.bb, B = b.bb, dc = Math.sign(b.cell[0] - a.cell[0]), dr = Math.sign(b.cell[1] - a.cell[1]);
    const ax = dc > 0 ? A[2] + 30 : dc < 0 ? A[0] - 30 : M.clamp((B[0] + B[2]) / 2, A[0] + 80, A[2] - 80);
    const ay = dr > 0 ? A[3] + 26 : dr < 0 ? A[1] - 26 : (A[1] + A[3]) / 2;
    const bx = dc > 0 ? B[0] - 40 : dc < 0 ? B[2] + 40 : M.clamp(ax, B[0] + 80, B[2] - 80);
    const by = dr > 0 ? B[1] - 36 : dr < 0 ? B[3] + 36 : (B[1] + B[3]) / 2;
    const mx = (ax + bx) / 2, my = (ay + by) / 2, L = Math.hypot(bx - ax, by - ay), sg = M.hash(ms * 3.1) < 0.5 ? -1 : 1;
    const nx = -(by - ay) / (L || 1), ny = (bx - ax) / (L || 1), bend = 0.07 * L * sg;
    const P = []; for (let i = 0; i <= 18; i++) { const u = i / 18, q = 4 * u * (1 - u); P.push([M.lerp(ax, bx, u) + nx * bend * q, M.lerp(ay, by, u) + ny * bend * q]); }
    return { P, ms, me, style: b.lead || 'graphite' };
  }
  function drawLeader(g, Ld, t) {
    if (!Ld || t < Ld.ms) return;
    const p = EZ(seg(t, Ld.ms, Ld.me));
    // while a subtitle is up, leaders stop above the subtitle zone (screen space)
    const capNow = GA === 1 && CAPS.some((c) => t >= c.t0 - 0.1 && t < c.t1 + 0.1);
    if (capNow) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(0, 0, W, H - 225); g.clip(); setT(g, CAM, 0); }
    const col = Ld.style === 'proj' ? C.blue : Ld.style === 'grey' ? C.grey : C.graphite;
    const r = ink(g, Ld.P, p, Ld.style === 'graphite' ? 9 : 6, col, { dash: Ld.style === 'graphite' ? null : [26, 20] });
    if (r && p >= 1) { const x = t - Ld.me; arrowHead(g, r.tip[0], r.tip[1], r.ang, Ld.style === 'graphite' ? 9 : 7, col, 1 + 0.3 * Math.exp(-x * 18)); }
    if (capNow) g.restore();
  }

  // ---------------------------------------------------------------- item builders
  function build(u, i) {
    if (u.kind === 'line') return buildLine(u, i);
    if (u.kind === 'fact') return buildFact(u, i);
    if (u.kind === 'facts') return buildFacts(u, i);
    if (u.kind === 'title') return buildTitle(u, i);
    if (u.kind === 'cta') return buildCTA(u, i);
    return buildFact(u, i);
  }

  function buildLine(u, i) {
    // a section this style has no treatment for (narration, intro, hook …) or none at all: rotate through the
    // treatments so a film without song structure still varies from block to block
    const sec0 = u.cue.section || '', sec = SEC[sec0] ? sec0 : ['verse', 'pre', 'bridge', 'chorus'][i % 4], S = SEC[sec];
    const [cx, cy] = cellXY(...u.cell);
    let size = S.size, lay;
    const words = u.ln.words.map((w) => ({ ...w }));
    for (const f of [1, 0.92, 0.86, 0.8, 0.74]) {
      size = Math.max(112, Math.round(S.size * f));
      lay = M.layoutWords(MC, words, { size, family: PM, weight: 400, maxW: LBOX, lineH: 1.12, align: 'left' });
      if (lay.rows <= 3) break;
    }
    const bw = Math.max(...lay.map((w) => w.x + w.width)), bh = lay.rows * size * 1.12;
    const h1 = M.hash(u.tStart * 3.7 + 1);
    const bx = M.clamp(cx - bw / 2 + (h1 - 0.5) * (LBOX - bw) * 0.5, 110, BW - 110 - bw), by = M.clamp(cy - bh / 2 - 30, 120, BH - 150 - bh);
    const ws = lay.map((w, k) => {
      const b = bare(w.w);
      return {
        w: w.w, s: w.s, e: w.e, x: bx + w.x, y: by + size * 0.86 + w.y, width: w.width, size, row: w.row,
        rot: (M.hash(u.tStart * 7 + k * 1.3) - 0.5) * 2.2 * D2R, dy: (M.hash(u.tStart * 5 + k * 2.9) - 0.5) * size * 0.05,
        kind: TEAM.test(b) ? 'stamp' : NUM.test(b) ? 'blue' : 'ink', dw: M.clamp((w.e - w.s) * 0.8, 0.14, 0.42),
      };
    });
    const last = ws.reduce((a, w) => (w.s > a.s ? w : a), ws[0]);
    const it = {
      kind: 'line', cue: u.cue, cell: u.cell, tStart: u.tStart, sec, lead: S.lead, words: ws, size, bx, by, bw, bh,
      readEnd: Math.min(last.e, last.s + 0.55) + 0.05, z: S.z, roll: S.roll * (sec === 'chorus' && i % 2 ? -0.7 : 1), shakes: [],
    };
    let decoH = 0;
    const deco = [];
    const rows = []; ws.forEach((w) => { (rows[w.row] = rows[w.row] || []).push(w); });
    if (sec === 'pre' || sec === 'outro') {
      decoH = 90; const y = by + bh + 40;
      deco.push({ kind: 'dim', y, x0: bx, x1: bx + bw, tap: nextBeat(last.s + 0.15), whip: sec === 'outro' });
    } else if (sec === 'chorus') {
      const ds = beatsFrom(u.tStart + 0.1, 16).filter((b, k) => k % 2 === 0).slice(0, 4);
      const pts = [[bx - 60, by - 20], [bx + bw + 60, by - 20], [bx + bw + 60, by + bh + 10], [bx - 60, by + bh + 10]];
      ds.forEach((tb, k) => deco.push({ kind: 'mag', x: pts[k][0], y: pts[k][1], t: tb, col: 'graphite' }));
    } else if (sec === 'call') {
      decoH = 110; const n = 8, bs = beatsFrom(u.tStart, n);
      for (let k = 0; k < n; k++) deco.push({ kind: 'mag', x: bx + 40 + k * (bw - 80) / (n - 1), y: by + bh + 70, t: bs[k], col: k === n - 1 ? 'blue' : 'graphite' });
    } else if (sec === 'bridge' && /\b(said|says|told|don'?t|doesn'?t|can'?t|won'?t|never)\b/i.test(u.ln.text)) {   // a claim to strike out
      const ts = nextBeat(last.s + 0.3);
      rows.forEach((r, k) => { const a = r[0], z = r[r.length - 1]; deco.push({ kind: 'strike', P: wobble(a.x - 20, a.y - size * 0.3, z.x + z.width + 20, a.y - size * 0.36, 6, 4, k + ts), t: ts + k * 0.12, d: 0.24 }); });
    } else {
      // verse / bridge: the last word underlined in graphite as it is sung (a rule)
      const y = last.y + size * 0.2;
      deco.push({ kind: 'ul', P: wobble(last.x - 6, y, last.x + last.width + 10, y + 4, 6, 3, u.tStart), t: last.s + 0.12, d: 0.3, dbl: sec === 'bridge' });
      decoH = 20;
    }
    ws.filter((w) => w.kind === 'stamp').forEach((w) => it.shakes.push(w.s - 0.04));
    it.deco = deco;
    it.firstInk = Math.min(...ws.map((w) => w.s)) - 0.06;
    it.doneAt = Math.max(...ws.map((w) => w.s - 0.06 + w.dw));
    for (const d of deco) { if (d.kind === 'ul') it.doneAt = Math.max(it.doneAt, d.t + d.d + (d.dbl ? 0.15 : 0)); if (d.kind === 'strike') it.doneAt = Math.max(it.doneAt, d.t + d.d); if (d.kind === 'dim') it.doneAt = Math.max(it.doneAt, d.tap + 0.08); }
    it.hold = 0.3;
    it.bb = [bx - 70, by - 40, bx + bw + 70, by + bh + decoH + 20];
    it.fx = bx + bw / 2 + (i % 2 ? 36 : -36); it.fy = (it.bb[1] + it.bb[3]) / 2;
    it.draw = (g, t) => {
      drawLeader(g, it.leader, t);
      for (const w of ws) {
        const tw = w.s - 0.06; if (t < tw) continue;
        const p = GA < 1 ? 1 : M.clamp((t - tw) / w.dw);
        if (w.kind === 'stamp') {
          const txt = w.w.replace(/[,.!?]+$/, '').toUpperCase();
          stamp(g, txt, w.x + w.width / 2, w.y - size * 0.33 + w.dy, Math.round(size * 0.5), (M.hash(w.s) - 0.5) * 8, t, tw + 0.02, w.width * 1.08);
        } else writeWord(g, w, p, w.kind === 'blue' ? C.blue : C.graphite);
      }
      for (const d of deco) {
        if (d.kind === 'dim') drawDim(g, it, d, t);
        else if (d.kind === 'mag') { const h = GA < 1 ? 8 : clack(t, d.t); if (h != null) magnet(g, d.x, d.y, 26, d.col, h); }
        else if (d.kind === 'strike') ink(g, d.P, seg(t, d.t, d.t + d.d), 14, C.redMark);
        else if (d.kind === 'ul') {
          ink(g, d.P, seg(t, d.t, d.t + d.d), 9, C.graphite);
          if (d.dbl) ink(g, d.P.map(([x, y]) => [x + 14, y + 18]), seg(t, d.t + 0.15, d.t + d.d + 0.15), 7, C.graphite);
        }
      }
    };
    return it;
  }
  // a blue dimension line under the line whose tip rides the sung words; arrowheads tap on the beat
  function drawDim(g, it, d, t) {
    const sung = it.words.filter((w) => t >= w.s - 0.06);
    if (!sung.length) return;
    let xe = Math.max(...sung.map((w) => w.x + w.width * M.clamp((t - w.s + 0.06) / w.dw)));
    xe = Math.max(d.x0 + 20, Math.min(d.x1, xe));
    if (d.whip && t >= d.tap) { const x = t - d.tap; xe = d.x1 + (d.x1 - d.x0) * 0.2 * Math.exp(-5 * x) * Math.cos(x * 11) * (x < 0.06 ? x / 0.06 : 1); }
    if (GA < 1) xe = d.x1;
    ink(g, [[d.x0, d.y - 34], [d.x0, d.y + 30]], 1, 4, C.grey, { noGlint: true });
    ink(g, [[d.x0, d.y], [xe, d.y]], 1, 7, C.blue, { noGlint: t >= d.tap });
    arrowHead(g, d.x0, d.y, Math.PI, 7, C.blue);
    if (t >= d.tap || GA < 1) {
      const x = t - d.tap;
      ink(g, [[d.x1, d.y - 34], [d.x1, d.y + 30]], 1, 4, C.grey, { noGlint: true });
      arrowHead(g, xe, d.y, 0, 7, C.blue, 1 + 0.35 * Math.exp(-x * 16));
    } else glint(g, xe, d.y, 3);
  }

  // red = the decision: a deadline (a calendar date, or the big that the end card's date repeats); blue = a measurement
  const MONTH = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{1,2}\b|\b\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\b|\b\d{1,2},?\s*20\d\d/i;
  const CTA_DATE = (() => { const c = CUES.find((q) => q.type === 'cta' && q.date); return c ? String(c.date).toUpperCase() : ''; })();
  function bigColor(big) {
    const B = String(big || '').toUpperCase().trim();
    return MONTH.test(B) || (B.length >= 3 && /\d/.test(B) && CTA_DATE.includes(B)) ? 'red' : /\d/.test(B) ? 'blue' : 'graphite';
  }
  function buildFact(u, i) {
    const cue = u.cue, [cx, cy] = cellXY(...u.cell), t0 = cue.t0, left = leftOf(cx);
    const big = cue.big || '';
    const size = Math.round(M.clamp(1320 / (meas(big, 100) / 100), 140, 250));
    const bigW = meas(big, size), colK = bigColor(big), col = colK === 'red' ? C.red : colK === 'blue' ? C.blue : C.graphite;
    const bigY = cy - 36, bigX = left + 30;
    const lsz = 66, lab = M.wrap(MC, cue.label || '', 1360, { size: lsz, family: PM });
    const labY0 = bigY + 156;
    const noteY = labY0 + (lab.length - 1) * 78 + 46;
    const tTag = nextBeat(t0 + 0.42), tDim0 = t0 + 0.3, tDim1 = t0 + 0.7, tBig = t0 + 0.32, dBig = M.clamp(big.length * 0.06, 0.3, 0.8);
    const tLab = tBig + dBig + 0.25, tNote = nextBeat(tLab + 0.9);
    const tRing = nextBeat(tBig + dBig + 0.1);
    const labWords = [];
    { let tt = tLab; lab.forEach((row, r) => { let x = bigX; row.split(' ').forEach((w, k) => { const ww = meas(w, lsz); labWords.push({ w, x, y: labY0 + r * 78, width: ww, size: lsz, rot: (M.hash(t0 + r * 3 + k) - 0.5) * 2 * D2R, dy: 0, s: tt, dw: M.clamp(w.length * 0.04, 0.12, 0.3) }); tt += M.clamp(w.length * 0.045, 0.14, 0.32); x += ww + meas(' ', lsz); }); }); }
    const it = { kind: 'fact', cue, cell: u.cell, persist: !!u.persist, tStart: u.tStart, lead: 'graphite', readEnd: cue.t1 - 0.6, z: 0.96, roll: 0, shakes: [] };
    const bigWord = { w: big, x: bigX, y: bigY, width: bigW, size, rot: -0.6 * D2R, dy: 0 };
    it.bb = [left - 20, cy - 390, Math.max(left + 1420, bigX + bigW + (colK === 'red' ? 110 : 40)), noteY + (cue.note ? 90 : 0)];
    it.fx = (it.bb[0] + it.bb[2]) / 2 + (i % 2 ? 40 : -40); it.fy = (it.bb[1] + it.bb[3]) / 2;
    it.big = { x: bigX, y: bigY, w: bigW, size };
    it.draw = (g, t) => {
      drawLeader(g, it.leader, t);
      if (cue.kicker) tag(g, cue.kicker.toUpperCase(), left + 40, cy - 330, 42, t, tTag);
      if (colK === 'blue') {
        const y = bigY + 48, p = seg(t, tDim0, tDim1);
        if (p > 0) {
          ink(g, [[bigX, y - 30], [bigX, y + 30]], 1, 4, C.grey, { noGlint: true });
          const r = ink(g, [[bigX, y], [bigX + bigW, y]], EZ(p), 8, C.blue);
          arrowHead(g, bigX, y, Math.PI, 8, C.blue);
          if (p >= 1) { ink(g, [[bigX + bigW, y - 30], [bigX + bigW, y + 30]], 1, 4, C.grey, { noGlint: true }); arrowHead(g, r.tip[0], y, 0, 8, C.blue, 1 + 0.35 * Math.exp(-(t - tDim1) * 16)); }
        }
      } else if (colK === 'graphite' && big) {
        const y = bigY + 44;
        ink(g, wobble(bigX - 10, y, bigX + bigW + 20, y + 6, 8, 4, t0), seg(t, tBig + dBig, tBig + dBig + 0.35), 11, C.graphite);
        ink(g, wobble(bigX + 30, y + 26, bigX + bigW - 40, y + 30, 8, 4, t0 + 1), seg(t, tBig + dBig + 0.2, tBig + dBig + 0.5), 8, C.graphite);
      }
      if (big) writeWord(g, bigWord, seg(t, tBig, tBig + dBig), col);
      if (colK === 'red') {
        const P = []; const rx = bigW / 2 + 70, ry = size * 0.62, ccx = bigX + bigW / 2, ccy = bigY - size * 0.34;
        for (let k = 0; k <= 40; k++) { const a = -2.2 + k / 40 * (TAU + 0.35); P.push([ccx + Math.cos(a) * rx * (1 + 0.03 * Math.sin(k)), ccy + Math.sin(a) * ry]); }
        ink(g, P, EZ(seg(t, tRing, tRing + 0.45)), 11, C.redMark);
      }
      for (const w of labWords) writeWord(g, w, seg(t, w.s, w.s + w.dw), C.graphite);
      if (cue.note) card(g, [cue.note], bigX, noteY, 34, t, tNote, { rot: -0.6 });
    };
    if (colK === 'red') it.shakes.push(tRing);
    it.firstInk = Math.min(cue.kicker ? tTag - 0.32 : 1e9, tDim0, tBig); it.doneAt = cue.t1 - 0.5; it.hold = 0;
    return it;
  }

  function buildFacts(u, i) {
    const cue = u.cue, [cx, cy] = cellXY(...u.cell), left = leftOf(cx);
    // up to four facts in a 2 × 2 grid (the tuned look); more go three to a row so every one fits
    const items = (cue.items || []).filter((x) => x && x.big).slice(0, 9);
    const NC = items.length > 4 ? 3 : 2, colW = NC === 3 ? 500 : 740, fitW = NC === 3 ? 430 : 640;
    const NR = Math.max(1, Math.ceil(items.length / NC)), rowH = NR > 2 ? 290 : 330;
    const cells = items.map((x, k) => {
      const col = k % NC, row = Math.floor(k / NC), bx = left + 30 + col * colW, by = cy - 110 + row * rowH;
      const size = Math.round(M.clamp(fitW / (meas(x.big, 100) / 100), 72, 136));
      return { x, bx, by, size, w: meas(x.big, size), t: x.t, colr: /\d/.test(x.big) ? C.blue : C.graphite };
    });
    if (!cells.length) cells.push({ x: { big: '', t: cue.t0 }, bx: left + 30, by: cy, size: 100, w: 0, t: cue.t0, colr: C.graphite });
    const it = { kind: 'facts', cue, cell: u.cell, persist: !!u.persist, tStart: u.tStart, lead: 'graphite', readEnd: cue.t1 - 0.4, z: 0.96, roll: 0, subStops: [] };
    it.bb = [left - 20, cy - 390, left + 1460, cy + 330 + Math.max(0, NR - 2) * rowH];
    it.fx = (it.bb[0] + it.bb[2]) / 2; it.fy = (it.bb[1] + it.bb[3]) / 2;
    const cap = capOver(u.tStart, cue.t1);
    cells.forEach((c, k) => { if (k > 0) it.subStops.push({ ms: c.t - 0.28, me: c.t - 0.03, x: it.fx + (k % 2 ? 55 : -55) * 0.6, y: it.fy + (k >= NC ? 26 : -18), zk: 1 + Math.min(k, 3) * 0.012 }); });
    void cap;
    const tKick = nextBeat(cue.t0 + 0.4);
    it.firstInk = Math.min(cue.kicker ? tKick - 0.32 : 1e9, cells[0].t - 0.06); it.hold = 0;
    // rapid facts: the camera stays until the last one is written and read for a moment
    it.doneAt = Math.max(cue.t1 - 0.5, cells[cells.length - 1].t + 0.3);
    it.draw = (g, t) => {
      drawLeader(g, it.leader, t);
      if (cue.kicker) tag(g, cue.kicker.toUpperCase(), left + 40, cy - 330, 42, t, tKick);
      for (const c of cells) {
        const tw = c.t - 0.06; if (t < tw - 0.4) continue;
        writeWord(g, { w: c.x.big, x: c.bx, y: c.by, width: c.w, size: c.size, rot: -0.8 * D2R, dy: 0 }, seg(t, tw, tw + 0.32), c.colr);
        if (c.colr === C.blue) {
          const y = c.by + 30;
          ink(g, [[c.bx, y], [c.bx + c.w, y]], seg(t, tw + 0.05, tw + 0.35), 6, C.blue);
        }
        if (c.x.label) tag(g, c.x.label.toUpperCase(), c.bx + 30, c.by + 104, 34, t, c.t + 0.12, { rot: (M.hash(c.t) - 0.5) * 4 });
      }
    };
    return it;
  }

  function buildTitle(u, i) {
    const cue = u.cue, [cx, cy] = cellXY(...u.cell), left = leftOf(cx), t0 = cue.t0;
    const text = String(cue.text || '').replace(/\s+/g, ' ').trim(), ws = text.split(' ');
    // short titles: one row; up to ~3 words: the first two words over the rest (the tuned look). Longer titles wrap
    // to as many rows as they need at a size that stays readable (the camera zooms to fit the block).
    let two = text.length > 16, rows = two ? [ws.slice(0, 2).join(' '), ws.slice(2).join(' ')] : [text];
    let size = Math.round(Math.min(two ? 196 : 232, ...rows.map((r) => 1380 / (meas(r, 100) / 100))));
    if (size < 118 || rows.some((r) => !r)) {
      const longest = Math.max(...ws.map((w) => meas(w, 100) / 100));
      for (size = Math.min(196, Math.round(1380 / longest)); size > 96; size -= 8) { rows = M.wrap(MC, text, 1380, { size, family: PM }); if (rows.length <= 3) break; }
      size = Math.max(96, size); rows = M.wrap(MC, text, 1380, { size, family: PM }); two = rows.length > 1;
    }
    const n = rows.length, lh = n === 2 ? 220 * size / 196 : size * 1.12;
    let baseY = n === 1 ? [cy + 40] : rows.map((r, k) => cy + 20 + (k - (n - 1) / 2) * lh);
    const dropK = Math.max(0, (cy - 262) - (baseY[0] - size * 0.85)); if (dropK) baseY = baseY.map((y) => y + dropK);   // clear of the kicker tag
    const words = []; let tt = t0 + 0.35;
    rows.forEach((r, ri) => { let x = left + 30; r.split(' ').forEach((w, k) => { const ww = meas(w, size); words.push({ w, x, y: baseY[ri], width: ww, size, rot: (M.hash(t0 * 3 + ri * 5 + k) - 0.5) * 1.8 * D2R, dy: 0, s: tt, dw: M.clamp(w.length * 0.055, 0.2, 0.55), team: TEAM.test(w) }); tt += M.clamp(w.length * 0.06, 0.22, 0.6); x += ww + meas(' ', size); }); });
    // frame 0 is a finished composition: an opening title is already written when the film starts
    if (t0 === 0) { const pre = Math.min(-1.6, -(tt - t0) - 0.1); words.forEach((w) => { w.s += pre; }); tt += pre; }
    const lastY = baseY[baseY.length - 1];
    const lastRowW = meas(rows[rows.length - 1], size);
    const maxRowW = Math.max(...rows.map((r) => meas(r, size)));
    const tUl = Math.max(tt, t0 + 0.3), subRows = M.wrap(MC, cue.sub || '', 1300, { size: 40, family: AR, weight: 500 }), subLong = (cue.sub || '').length > 30;
    const tSub = nextBeat(tUl + 0.5);
    const it = { kind: 'title', cue, cell: u.cell, persist: !!u.persist, tStart: u.tStart, lead: 'graphite', readEnd: cue.t1 - 0.7, z: 0.94, roll: 0 };
    const tKick = t0 === 0 ? -0.3 : nextBeat(t0 + 0.42);   // an opening kicker has landed by frame 0
    it.firstInk = t0 === 0 ? 0 : Math.min(cue.kicker ? tKick - 0.32 : 1e9, words[0].s); it.doneAt = cue.t1 - 0.5; it.hold = 0;
    it.bb = [left - 20, cy - 390, Math.max(left + 1440, left + 60 + maxRowW), lastY + (cue.sub ? (subLong ? 150 + subRows.length * 55 : 210) : 60)];
    it.fx = (it.bb[0] + it.bb[2]) / 2 + (i % 2 ? 40 : -40); it.fy = (it.bb[1] + it.bb[3]) / 2;
    it.draw = (g, t) => {
      drawLeader(g, it.leader, t);
      if (cue.kicker) tag(g, cue.kicker.toUpperCase(), left + 40, cy - 330, 44, t, tKick);
      for (const w of words) writeWord(g, w, seg(t, w.s, w.s + w.dw), w.team ? C.red : C.graphite);
      const y = lastY + 46;
      ink(g, wobble(left + 20, y, left + 40 + lastRowW, y + 8, 10, 4, t0 + 2), EZ(seg(t, tUl, tUl + 0.4)), 12, C.graphite);
      if (cue.sub) {
        if (subLong) card(g, subRows, left + 30, lastY + 96, 40, t, tSub, { rot: 0.7 });
        else {
          let x = left + 34, s = tSub - 0.3;
          cue.sub.split(' ').forEach((w, k) => { const ww = meas(w, 76); writeWord(g, { w, x, y: lastY + 170, width: ww, size: 76, rot: 0, dy: 0 }, seg(t, s, s + 0.2), C.graphite); s += 0.17; x += ww + meas(' ', 76); });
        }
      }
    };
    return it;
  }

  function buildCTA(u) {
    const cue = u.cue, t0 = cue.t0, Z = ZONE, left = Z.x0 + 420, cx = (Z.x0 + Z.x1) / 2;
    // the end card's words: its own text, else the film's title (the opening title card, the timeline title)
    const ttl = CUES.find((q) => q.type === 'title' && q.text);
    const ctaText = String(cue.text || '').trim() || String(TL.title || '').trim() || (ttl ? ttl.text : '') || (CUES.find((q) => q.big) || {}).big || '';
    let lines = ctaText.split('|').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (!lines.length) lines = [''];
    // a one-part end card is the big second line; a long part wraps into rows that keep a readable size
    const fit = (ln, cap) => { let rows = [ln], s = Math.round(Math.min(cap, 2900 / (meas(ln, 100) / 100)));
      if (s < 170) { s = Math.max(150, Math.round(Math.min(cap, 2900 / (Math.max(...ln.split(' ').map((w) => meas(w, 100))) / 100)))); for (; s >= 150; s -= 10) { rows = M.wrap(MC, ln, 2900, { size: s, family: PM }); if (rows.length <= 2) break; } s = Math.max(150, s); rows = M.wrap(MC, ln, 2900, { size: s, family: PM }); }
      return { rows, s }; };
    const one = lines.length === 1;
    const A = one ? { rows: [], s: 0 } : fit(lines[0], 280), Bf = fit(one ? lines[0] : lines.slice(1).join(' '), 320);
    const s1 = A.s, s2 = Bf.s;
    const y1 = 3240 - Math.max(0, A.rows.length - 1) * s1 * 1.05, y2 = one ? y1 + s2 * 0.4 : 3240 + s2 * 1.1;
    const parts = [...A.rows.map((r, k) => ({ r, s: s1, y: y1 + k * s1 * 1.05 })), ...Bf.rows.map((r, k) => ({ r, s: s2, y: y2 + k * s2 * 1.08 }))];
    const yEnd = parts.length ? parts[parts.length - 1].y : y2;
    const words = []; let tt = t0 + 1.0;
    parts.forEach(({ r: ln, s, y }, li) => { let x = left; ln.split(' ').forEach((w, k) => { const ww = meas(w, s); words.push({ w, x, y, width: ww, size: s, rot: (M.hash(t0 + li * 4 + k) - 0.5) * 1.6 * D2R, dy: 0, s: tt, dw: M.clamp(w.length * 0.05, 0.22, 0.5), team: TEAM.test(w) }); tt += M.clamp(w.length * 0.055, 0.24, 0.55); x += ww + meas(' ', s); }); });
    const lw2 = Bf.rows.length ? meas(Bf.rows[Bf.rows.length - 1], s2) : 0;
    const tUl = tt + 0.05, tStamp = nextDown(tUl + 0.2), tCard = nextBeat(tStamp + 0.5), tLead = Math.max(t0 + 8.3, tCard + 1);
    const subRows = []; if (cue.sub) { const parts = cue.sub.split(' · '); for (let k = 0; k < parts.length; k += 2) subRows.push(parts.slice(k, k + 2).join('  ·  ')); }
    const stampY = yEnd + 270, stampX = left + 1100;
    const it = { kind: 'cta', cue, cell: null, persist: true, tStart: t0 + 0.55, firstInk: t0 + 0.95, doneAt: TL.duration, hold: 0, readEnd: cue.t1, z: 0.55, roll: 0, shakes: [tStamp], subStops: [] };
    it.bb = [Z.x0, Z.y0, Z.x1, Z.y1];
    it.fx = 7860; it.fy = 3600;
    // the only pull-back: from the end card to the whole wall, then a slow push that keeps it whole
    const tPull = Math.min(Math.max(tCard + 2.6, Math.min(t0 + 8.2, TL.duration - 6)), TL.duration - 2.6);
    const zW = Math.min(W / (BW + 900), H / (BH + 560));
    if (tPull > tUl + 0.5) it.subStops.push({ ms: tPull, me: tPull + 2.2, x: BW / 2, y: BH / 2, z: zW, ease: EZ2, final: true });   // no room in a short ending: hold on the card
    it.draw = (g, t) => {
      if (cue.kicker) tag(g, cue.kicker.toUpperCase(), left + 10, Z.y0 + 720, 58, t, nextBeat(t0 + 0.6));
      for (const w of words) writeWord(g, w, seg(t, w.s, w.s + w.dw), w.team ? C.red : C.graphite);
      const y = yEnd + 70;
      if (lw2) ink(g, wobble(left - 10, y, left + lw2 + 30, y + 10, 12, 5, 7), EZ(seg(t, tUl, tUl + 0.45)), 16, C.redMark);
      if (cue.date) stamp(g, cue.date.toUpperCase(), stampX, stampY, 120, -3.5, t, tStamp);
      if (subRows.length) card(g, subRows, left, stampY + 190, 62, t, tCard, { rot: 0.5, rule: C.blue });
      // leader to the verdict: from the circled deadline to the stamp
      const f = PLAN.items.find((q) => q.kind === 'fact' && bigColor(q.cue.big || '') === 'red' && q.cell);
      if (f && t > tLead) {
        const ax = f.big.x + f.big.w + 110, ay = f.big.y - f.big.size * 0.34, bx = stampX - 560, by = stampY;
        const P = []; for (let k = 0; k <= 20; k++) { const v = k / 20; P.push([M.lerp(ax, bx, v), M.lerp(ay, by, v) - Math.sin(v * Math.PI) * 160]); }
        const r = ink(g, P, EZ(seg(t, tLead, tLead + 0.7)), 9, C.graphite);
        if (r && t >= tLead + 0.7) arrowHead(g, r.tip[0], r.tip[1], r.ang, 9, C.graphite);
      }
    };
    return it;
  }

  // ---------------------------------------------------------------- camera at time t (pure)
  function camAt(t) {
    const S = PLAN.stops;
    let k = -1; for (let i = 0; i < S.length; i++) if (S[i].ms <= t) k = i;
    if (k < 0) k = 0;
    const s = S[k], p = k > 0 ? S[k - 1] : s;
    let x, y, z, roll, mv = 0;
    if (t < s.me && k > 0) {
      const u = s.ease(seg(t, s.ms, s.me)); mv = Math.sin(Math.PI * seg(t, s.ms, s.me));
      x = M.lerp(p.x, s.x, u); y = M.lerp(p.y, s.y, u); roll = M.lerp(p.roll, s.roll, u);
      z = 1 / M.lerp(1 / p.z, 1 / s.z, u);
      if (s.long && !s.final) z *= 1 - 0.2 * Math.sin(Math.PI * u);
    } else {
      x = s.x; y = s.y; z = s.z; roll = s.roll;
      if (s.final) z *= 1 + 0.02 * EZ(seg(t, s.me, TL.duration));
    }
    let bx = 2.2 * M.noise(t * 0.33, 3), by = 2.2 * M.noise(t * 0.29, 7);
    for (const ts of PLAN.shakes) { const d = t - ts; if (d >= 0 && d < 0.4) { const a = 9 * Math.exp(-d * 13); bx += a * Math.sin(d * 75); by += a * 0.7 * Math.cos(d * 63); } }
    return { x, y, z, roll, bx, by, mv };
  }

  // ---------------------------------------------------------------- drawing the wall
  function visible(it, cam) {
    const hw = (W / 2) / cam.z * 1.12 + 200, hh = (H / 2) / cam.z * 1.12 + 200, b = it.bb;
    let x0 = b[0], y0 = b[1], x1 = b[2], y1 = b[3];
    if (it.leader) for (const q of [it.leader.P[0]]) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
    return x1 > cam.x - hw && x0 < cam.x + hw && y1 > cam.y - hh && y0 < cam.y + hh;
  }
  function drawGhost(g, it, t) {
    // felt smears the ink sideways: three faint offset copies (about 2 % where they overlap, softer edges)
    const saved = GA; GA = 0.0068;
    for (const [dx, dy] of [[-11, 3], [0, 0], [11, -3]]) { g.save(); g.translate(dx, dy); it.draw(g, t + 1e4); g.restore(); }
    GA = saved;
  }
  function sweepX(it, e, t) { const u = M.ease.inOutCubic(seg(t, e[0], e[1])); return M.lerp(it.bb[0] - 60, it.bb[2] + 60, u); }
  function clipLR(g, x, left) { g.beginPath(); if (left) g.rect(-1e5, -1e5, x + 1e5, 2e5); else g.rect(x, -1e5, 2e5, 2e5); g.clip(); }
  function eraser(g, it, e, t) {
    if (t < e[0] || t > e[1]) return;
    const u = seg(t, e[0], e[1]), x = sweepX(it, e, t), cy = (it.bb[1] + it.bb[3]) / 2, hh = (it.bb[3] - it.bb[1]) * 0.42;
    const y = cy + Math.sin(u * Math.PI * 5) * hh;
    // haze band behind the eraser
    const gr = g.createLinearGradient(x - 260, 0, x, 0); gr.addColorStop(0, 'rgba(140,145,150,0)'); gr.addColorStop(1, 'rgba(140,145,150,0.10)');
    g.fillStyle = gr; g.fillRect(x - 260, it.bb[1], 260, it.bb[3] - it.bb[1]);
    setT(g, CAM, 0); g.save(); g.translate(x, y); g.rotate(-0.25 + Math.cos(u * Math.PI * 5) * 0.12); shadowRR(g, -60, -170, 120, 340, 14, 14); g.restore();
    setT(g, CAM, 14); g.save(); g.translate(x, y); g.rotate(-0.25 + Math.cos(u * Math.PI * 5) * 0.12);
    g.fillStyle = '#2B2E33'; M.rr(g, -60, -170, 120, 340, 14); g.fill();
    g.fillStyle = '#5A5F66'; g.fillRect(-60, -170, 26, 340); g.fillStyle = '#D9D6CF'; g.fillRect(40, -166, 14, 332);
    g.restore(); setT(g, CAM, 0);
  }
  function drawItem(g, it, t) {
    if (t < (it.leader ? it.leader.ms : it.tStart) - 0.5) return;
    if (!visible(it, CAM)) return;
    setT(g, CAM, 0); GA = 1;
    const e1 = it.e1, e2 = it.e2;
    if (e2 && t >= e2[1]) return;
    if (e2 && t >= e2[0]) { const x = sweepX(it, e2, t); g.save(); clipLR(g, x, false); drawGhost(g, it, t); g.restore(); return; }
    if (e1 && t >= e1[1]) { drawGhost(g, it, t); return; }
    if (e1 && t >= e1[0]) {
      const x = sweepX(it, e1, t);
      g.save(); clipLR(g, x, true); drawGhost(g, it, t); g.restore();
      g.save(); clipLR(g, x, false); it.draw(g, t); g.restore();
      eraser(g, it, e1, t); return;
    }
    g.save(); it.draw(g, t); g.restore();
  }

  function drawBoard(g, cam) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = C.wall; g.fillRect(0, 0, W, H);
    setT(g, cam, 0);
    g.fillStyle = 'rgba(40,36,30,0.16)'; g.fillRect(-40, 40, BW + 150, BH + 150);
    g.fillStyle = 'rgba(40,36,30,0.16)'; g.fillRect(-20, 20, BW + 90, BH + 90);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low';
    g.drawImage(BOARD, 0, 0, BW, BH);
    if (cam.z > 0.45) {
      const hw = (W / 2) / cam.z * 1.2, hh = (H / 2) / cam.z * 1.2;
      const x0 = Math.max(0, cam.x - hw), y0 = Math.max(0, cam.y - hh), x1 = Math.min(BW, cam.x + hw), y1 = Math.min(BH, cam.y + hh);
      if (x1 > x0 && y1 > y0) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(SPECK, 'repeat'); g.fillRect(x0, y0, x1 - x0, y1 - y0); g.restore(); }
    }
    const f = 60, grad = (x0, y0, x1, y1) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, '#DADCDE'); gr.addColorStop(0.5, '#A9ADB2'); gr.addColorStop(1, '#8B9095'); return gr; };
    g.fillStyle = grad(0, -f, 0, 0); g.fillRect(-f, -f, BW + 2 * f, f);
    g.fillStyle = grad(-f, 0, 0, 0); g.fillRect(-f, 0, f, BH);
    g.fillStyle = grad(BW + f, 0, BW, 0); g.fillRect(BW, 0, f, BH);
    g.fillStyle = grad(0, BH, 0, BH + f); g.fillRect(-f, BH, BW + 2 * f, f);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, BW, 4); g.fillRect(0, 0, 4, BH);
  }
  function drawTray(g, cam) {
    const y0 = BH + 30;
    if (cam.y + (H / 2) / cam.z < y0 - 20) return;
    setT(g, cam, 70);
    const gr = g.createLinearGradient(0, y0, 0, y0 + 150);
    gr.addColorStop(0, '#E6E8EA'); gr.addColorStop(0.22, '#B6BABF'); gr.addColorStop(0.6, '#9AA0A5'); gr.addColorStop(1, '#6C7176');
    g.fillStyle = gr; g.fillRect(-80, y0, BW + 160, 150);
    g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(-80, y0 + 6, BW + 160, 5);
    const mk = [[2600, 'graphite', -2], [3020, C.blue, 3], [3440, C.red, -1], [4300, 'eraser', 2], [7400, 'graphite', 4]];
    for (const [x, col, rot] of mk) {
      g.save(); g.translate(x, y0 + 64); g.rotate(rot * D2R);
      if (col === 'eraser') { g.fillStyle = '#2B2E33'; M.rr(g, -190, -42, 380, 60, 10); g.fill(); g.fillStyle = '#5A5F66'; g.fillRect(-190, -42, 380, 13); g.fillStyle = '#D9D6CF'; g.fillRect(-184, 12, 368, 12); }
      else {
        const L = 400, r = 26, c = col === 'graphite' ? C.graphite : col;
        const bg = g.createLinearGradient(0, -r, 0, r); bg.addColorStop(0, '#FAFAF8'); bg.addColorStop(0.45, '#E5E5E2'); bg.addColorStop(1, '#9B9C9A');
        g.fillStyle = bg; M.rr(g, -L / 2, -r, L * 0.72, r * 2, r * 0.5); g.fill();
        const cg = g.createLinearGradient(0, -r, 0, r); cg.addColorStop(0, c); cg.addColorStop(1, '#111');
        g.fillStyle = cg; M.rr(g, -L / 2 + L * 0.7, -r * 1.08, L * 0.3, r * 2.16, r * 0.45); g.fill();
        g.fillStyle = c; g.fillRect(-L / 2 + L * 0.3, -r * 0.55, L * 0.22, r * 1.1);
      }
      g.restore();
    }
  }
  // window light: a falloff toward the window (multiply), a soft vignette, a passing cloud in the bridge,
  // and the window's reflection in the enamel: two diagonal bands that slide at their own rate
  function lightPass(g, cam, t) {
    const q = MAIN.filter((c) => t >= c.t0 && t < c.t1).pop();
    const sec = q ? (q.type === 'lyric' ? q.section || 'verse' : q.type) : 'title';
    g.setTransform(1, 0, 0, 1, 0, 0);
    const lxw = -2600, lyw = -3200;
    const cs = Math.cos(cam.roll) * cam.z, sn = Math.sin(cam.roll) * cam.z;
    const lx = W / 2 + cs * (lxw - cam.x) - sn * (lyw - cam.y), ly = H / 2 + sn * (lxw - cam.x) + cs * (lyw - cam.y);
    const R = 15000 * cam.z;
    const lo = sec === 'chorus' ? 0.88 : sec === 'outro' || sec === 'cta' ? 0.84 : 0.82;
    const gr = g.createRadialGradient(lx, ly, R * 0.12, lx, ly, R);
    const L = Math.round(255 * lo);
    gr.addColorStop(0, 'rgb(255,253,248)'); gr.addColorStop(0.5, 'rgb(246,243,236)');
    gr.addColorStop(1, sec === 'outro' ? `rgb(${L + 6},${L - 2},${L - 14})` : `rgb(${L},${L - 2},${L - 8})`);
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // local falloff across the crop: brighter on the window side, the far corner a little shaded
    const dx = lx - W / 2, dy = ly - H / 2, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, E = 1150;
    const lf = g.createLinearGradient(W / 2 + ux * E, H / 2 + uy * E, W / 2 - ux * E, H / 2 - uy * E);
    lf.addColorStop(0, 'rgb(255,255,255)'); lf.addColorStop(0.45, 'rgb(250,248,244)'); lf.addColorStop(1, 'rgb(218,214,206)');
    g.fillStyle = lf; g.fillRect(0, 0, W, H);
    const v = g.createRadialGradient(W * 0.5, H * 0.47, H * 0.38, W * 0.5, H * 0.5, H * 1.08);
    v.addColorStop(0, 'rgb(255,255,255)'); v.addColorStop(1, 'rgb(206,203,197)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    if (sec === 'bridge' && q) {   // a cloud shadow crossing the wall during the bridge
      const u = seg(t, q.t0, q.t1), cx = M.lerp(-700, W + 700, u);
      g.translate(cx, H / 2); g.rotate(-18 * D2R);
      const cg = g.createLinearGradient(-650, 0, 650, 0);
      cg.addColorStop(0, 'rgb(255,255,255)'); cg.addColorStop(0.5, 'rgb(222,223,227)'); cg.addColorStop(1, 'rgb(255,255,255)');
      g.fillStyle = cg; g.fillRect(-650, -H * 1.5, 1300, H * 3);
    }
    g.restore();
    // reflection: moves at about a third of the board's speed plus a slow drift, so it slides over the ink
    const P = W * 1.9, off = ((cam.x * cam.z * 0.34 + cam.y * cam.z * 0.12 + t * 9) % P + P) % P;
    const ra = sec === 'chorus' ? 1.15 : 1;
    g.save(); g.globalCompositeOperation = 'screen';
    for (let k = -1; k <= 1; k++) {
      const sx = W * 0.75 - off + k * P;
      if (sx < -W * 0.9 || sx > W * 1.9) continue;
      g.save(); g.translate(sx, H * 0.5); g.rotate(-0.5);
      const sg = g.createLinearGradient(-W * 0.32, 0, W * 0.32, 0);
      const a1 = (0.11 * ra).toFixed(3), a2 = (0.16 * ra).toFixed(3);
      sg.addColorStop(0, 'rgba(255,253,246,0)'); sg.addColorStop(0.3, `rgba(255,253,246,${a1})`); sg.addColorStop(0.47, `rgba(255,253,246,${a1})`);
      sg.addColorStop(0.5, 'rgba(255,253,246,0.02)'); sg.addColorStop(0.535, 'rgba(255,253,246,0.02)');
      sg.addColorStop(0.56, `rgba(255,253,246,${a2})`); sg.addColorStop(0.68, `rgba(255,253,246,${a1})`); sg.addColorStop(1, 'rgba(255,253,246,0)');
      g.fillStyle = sg; g.fillRect(-W * 0.32, -H * 2, W * 0.64, H * 4); g.restore();
    }
    g.restore();
  }

  // ---------------------------------------------------------------- subtitles: a frosted acrylic strip with a blue tick (screen space)
  let PENDING = null;
  function drawCaption(g, cue, lt, dur) {
    const s = 40, tw = M.measure(g, cue.text, { size: s, family: AR, weight: 500 });
    const w = tw + 150, h = 82, x = (W - w) / 2, y = H - 96 - h;
    const p = M.e(lt, 0, 0.32, M.ease.outQuint), q = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
    const ow = w * p * (1 - q); if (ow < 4) return;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = 'rgba(30,26,20,0.16)'; M.rr(g, x + 6, y + 10, ow, h, 14); g.fill();
    g.beginPath(); g.rect(x, y - 4, ow, h + 8); g.clip();
    g.fillStyle = 'rgba(250,250,247,0.9)'; M.rr(g, x, y, w, h, 14); g.fill();
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,0.7)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.04)');
    g.fillStyle = gr; M.rr(g, x, y, w, h, 14); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; M.rr(g, x + 1, y + 1, w - 2, h - 2, 13); g.stroke();
    g.lineCap = 'round'; g.strokeStyle = C.blue; g.lineWidth = 9; g.globalAlpha = 0.92;
    g.beginPath(); g.moveTo(x + 38, y + 24); g.lineTo(x + 40, y + h - 24); g.stroke(); g.globalAlpha = 1;
    M.text(g, cue.text, x + 84, y + h / 2 + 14, { size: s, family: AR, weight: 500, color: C.graphite });
    g.restore();
  }

  // light film grain: sparse two-level specks (keeps frames cheap to encode)
  const GRAIN = [];
  function grain(g, frame) {
    if (!GRAIN.length) for (let k = 0; k < 6; k++) GRAIN.push(mk(192, 192, (x) => {
      const id = x.createImageData(192, 192), d = id.data, r = M.rng(500 + k);
      for (let i = 0; i < d.length; i += 4) { const q = r(); const v = q < 0.12 ? 112 : q < 0.24 ? 146 : 128; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      x.putImageData(id, 0, 0);
    }));
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.5;
    g.fillStyle = g.createPattern(GRAIN[((frame % 6) + 6) % 6], 'repeat'); g.fillRect(0, 0, W, H);
  }
  // ---------------------------------------------------------------- the STYLE
  function drawCueItems(g, cue, c) {
    const P = PLAN; if (!P) return;
    const list = P.byCue.get(cue); if (!list) return;
    g.save(); for (const it of list) drawItem(g, it, c.t); g.restore();
    GA = 1;
  }
  window.STYLE = {
    name: 'briefingboard',
    fonts: [`400 100px "${PM}"`, `700 40px "${AR}"`, `500 40px "${AR}"`, `400 100px "${AB}"`, `500 30px "${PX}"`],
    bg(g, c) {
      if (!PLAN) buildPlan();
      PENDING = null;
      CAM = camAt(c.t);
      g.save();
      drawBoard(g, CAM);
      // the wall: everything not owned by an active cue (earlier evidence, ghosts, leaders)
      for (const it of PLAN.items) { if (!it.cue.synthetic && c.t >= it.cue.t0 && c.t < it.cue.t1) continue; drawItem(g, it, c.t); }
      GA = 1;
      g.restore();
    },
    cues: {
      title: drawCueItems, lyric: drawCueItems, fact: drawCueItems, facts: drawCueItems, cta: drawCueItems,
      caption(g, cue, c) { PENDING = { cue, lt: c.lt, dur: c.dur }; },
    },
    post(g, c) {
      g.save();
      drawTray(g, CAM);
      lightPass(g, CAM, c.t);
      g.restore();
      if (PENDING) drawCaption(g, PENDING.cue, PENDING.lt, PENDING.dur);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); if (0) grain(g, c.frame); g.restore();
    },
  };
})();
