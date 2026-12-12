/* STYLE: eravaporwave — 2011 vaporwave: a dead desktop dreaming of a sunset mall.
 * Ported (look only) from the huashu-art-motion recipe 26_vaporwave and its scene code
 * scripts/engine/scenes/26_vaporwave.js + lib/post.js (P.vhs, P.rgbSplit, P.scanlines, P.glowStroke)
 * github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf. Re-implemented inside this IIFE;
 * the girl / cat / cafe vignette, the katakana sign and the OSD text are NOT ported.
 *
 * Pipeline (as in the recipe): the clean scene is drawn first (gradient sky, the striped sunset sun cut
 * with destination-out slits that widen with depth and climb one slit per beat, a magenta/cyan perspective
 * grid that rolls one row per beat, wireframe mountains, palms, a marble bust, a pastel checker floor,
 * a teal Win95 desktop); every text block lives inside Win95 chrome (grey bevels, navy title bar).
 * Then the whole frame goes through the VHS medium: RGB channel split (multiply single channel ->
 * lighter composite, offset widens on downbeats), a tracking band that rolls down the background and
 * tears it in 6 px strips, a tape tear on every cut, and a 4 px scanline tile.
 * Motion logic: Win95, not easing. Windows open with the stepped zoom-outline animation and minimise
 * away; words appear on their timestamp like typed text; the sun rises and its slits climb on the beat;
 * cuts are tape glitches. One accent: cyan = "now" (the word being sung, the selected row, the date).
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const C = {
    pink: '#ff4fd8', hot: '#ff2f8f', cyan: '#3ff6ff', deep: '#12052a', purple: '#2a0b4a', violet: '#7a2ae0',
    yellow: '#ffd84a', orange: '#ff8a3a', body: '#1a0638', grey: '#c0c0c0', dgrey: '#808080', navy: '#000080',
    blue: '#1084d0', teal: '#008080', lav: '#e6d8ff', ghost: 'rgba(230,216,255,0.2)', white: '#ffffff',
  };
  const SANS = 'Archivo', SERIF = 'DM Serif Display';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  const FACTS = CUES.filter((c) => c.type === 'fact');
  const B = (M.A && M.A.beats) || [];
  const frac = (x) => x - Math.floor(x);
  // beat phase: integer part = beat index, fraction = progress to next beat (pure function of t)
  function bph(t) {
    const i = M.lastOf(B, t);
    if (i < 0) return t * 2;
    const a = B[i], b = B[i + 1] || a + 0.5;
    return i + M.clamp((t - a) / (b - a));
  }

  // ---------- offscreen helpers (all built once at load) ----------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; if (fn) fn(cv.getContext('2d'), w, h); return cv; }
  const SCR = {};
  function scratch(key, w, h) { let s = SCR[key]; if (!s) s = SCR[key] = mk(w, h); const x = s.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w, h); return s; }
  function lin(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
  // neon tube (recipe glowLine) without shadowBlur: a soft wide stroke + the coloured tube + a near-white core
  function tube(g, col, w, core) {
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    g.globalAlpha = 0.22; g.strokeStyle = col; g.lineWidth = w * 3.2; g.stroke();
    g.globalAlpha = 1; g.lineWidth = w; g.stroke();
    if (core) { g.strokeStyle = core; g.lineWidth = Math.max(1, w * 0.36); g.stroke(); }
    g.restore();
  }

  const HZ = 660; // horizon of the sunset scenes
  // skies
  const SKY_DUSK = mk(W, H, (g) => {
    g.fillStyle = lin(g, 0, 0, 0, HZ, [[0, '#0d0322'], [0.42, '#2c0b52'], [0.78, '#8a1c78'], [1, '#ff7a5a']]); g.fillRect(0, 0, W, HZ);
    g.fillStyle = lin(g, 0, HZ, 0, H, [[0, '#1a0636'], [1, '#08020f']]); g.fillRect(0, HZ, W, H - HZ);
    const r = M.rng(11); g.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) { const y = r() * HZ * 0.55; g.globalAlpha = 0.25 + r() * 0.5; const s = r() < 0.15 ? 3 : 2; g.fillRect(r() * W, y, s, s); }
    g.globalAlpha = 1;
  });
  const SKY_PASTEL = mk(W, H, (g) => {
    const hz = 600;
    g.fillStyle = lin(g, 0, 0, 0, hz, [[0, '#5b3fa8'], [0.45, '#b06fd8'], [0.8, '#ff9ad6'], [1, '#ffd0b0']]); g.fillRect(0, 0, W, hz);
    // soft cloud bands (vaporwave airbrush)
    const r = M.rng(23);
    for (let i = 0; i < 9; i++) { const y = 120 + r() * 380, x = r() * W, w = 400 + r() * 700; g.fillStyle = `rgba(255,230,250,${0.08 + r() * 0.1})`; M.rr(g, x - w / 2, y, w, 18 + r() * 26, 20); g.fill(); }
  });
  const SKY_NIGHT = mk(W, H, (g) => {
    g.fillStyle = lin(g, 0, 0, 0, H, [[0, '#07010f'], [0.55, '#1c0638'], [0.62, '#2a0b4a'], [1, '#07010f']]); g.fillRect(0, 0, W, H);
    const r = M.rng(5); g.fillStyle = '#e8d8ff';
    for (let i = 0; i < 140; i++) { g.globalAlpha = 0.2 + r() * 0.6; g.fillRect(r() * W, r() * 600, 2, 2); }
    g.globalAlpha = 1;
  });
  // sun disk: yellow -> orange -> hot pink, cut later per frame
  const SUNR = 300;
  const SUN = mk(SUNR * 2, SUNR * 2, (g) => {
    g.beginPath(); g.arc(SUNR, SUNR, SUNR, 0, TAU); g.fillStyle = lin(g, 0, 0, 0, SUNR * 2, [[0, C.yellow], [0.5, C.orange], [1, C.hot]]); g.fill();
  });
  const HALO = mk(1200, 1200, (g) => {
    const gr = g.createRadialGradient(600, 600, 60, 600, 600, 600); gr.addColorStop(0, 'rgba(255,120,170,0.55)'); gr.addColorStop(0.5, 'rgba(255,79,216,0.16)'); gr.addColorStop(1, 'rgba(255,79,216,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 1200, 1200);
  });
  // wireframe mountains on the horizon, both sides, open in the middle for the sun
  const MOUNTS = {};
  const mount = (gx) => { gx = Math.round(gx / 40) * 40; return MOUNTS[gx] || (MOUNTS[gx] = mkMount(gx)); };
  const mkMount = (gx) => mk(W, H, (g) => {
    const r = M.rng(31);
    const side = (x0, x1) => {
      const pts = [[x0, HZ]]; let x = x0;
      while (x < x1) { x += 50 + r() * 90; pts.push([Math.min(x, x1), HZ - 40 - r() * 150 * Math.sin(Math.PI * (x - x0) / (x1 - x0))]); }
      pts.push([x1, HZ]);
      g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath();
      g.fillStyle = '#1a0636'; g.fill();
      // wire ridges: lines from each peak down to the valley either side
      g.save(); g.clip(); g.beginPath();
      for (let i = 1; i < pts.length - 1; i++) { g.moveTo(pts[i][0], pts[i][1]); g.lineTo((pts[i][0] + pts[i - 1][0]) / 2 + 10, HZ); g.moveTo(pts[i][0], pts[i][1]); g.lineTo((pts[i][0] + pts[i + 1][0]) / 2 - 10, HZ); }
      g.strokeStyle = 'rgba(63,246,255,0.35)'; g.lineWidth = 1.5; g.stroke(); g.restore();
      g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
      g.strokeStyle = C.pink; tube(g, C.pink, 3, '#ffe0f6');
    };
    side(-20, gx - 200); side(gx + 220, 1940);
  });
  // palm silhouette (rotated per frame at its base)
  const PALM = mk(520, 820, (g) => {
    g.fillStyle = '#0a0216'; g.strokeStyle = '#0a0216'; g.lineCap = 'round';
    g.lineWidth = 26; g.beginPath(); g.moveTo(250, 820); g.quadraticCurveTo(300, 480, 262, 180); g.stroke();
    for (let y = 760; y > 200; y -= 34) { g.fillStyle = '#16052a'; g.fillRect(250 + (y - 820) * -0.05 - 12, y, 26, 4); }
    g.fillStyle = '#0a0216';
    for (let f = 0; f < 9; f++) {
      const a = -Math.PI / 2 + (f - 4) * 0.42, L = 190 + (f % 3) * 40;
      g.save(); g.translate(262, 180); g.rotate(a);
      g.beginPath(); g.moveTo(0, -6); g.quadraticCurveTo(L * 0.5, -40, L, 30); g.quadraticCurveTo(L * 0.5, 0, 0, 10); g.fill();
      g.restore();
    }
  });
  // marble bust (classical profile, facing left): chest + neck + head + curled hair mass, socle and plinth;
  // lilac marble gradient, veins, pink rim on the face side and cyan on the back (recipe: one path, two clips)
  const BODY = mk(760, 1060, (g) => {
    const S = 680, ox = 40, oy = 20, P = (x, y) => [ox + x * S, oy + y * S];
    const smooth = (pts, close = true) => {
      const pp = pts.map(([x, y]) => P(x, y)), path = new Path2D();
      path.moveTo((pp[0][0] + pp[pp.length - 1][0]) / 2, (pp[0][1] + pp[pp.length - 1][1]) / 2);
      for (let i = 0; i < pp.length; i++) { const a = pp[i], b = pp[(i + 1) % pp.length]; path.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
      if (close) path.closePath(); return path;
    };
    const head = smooth([[0.5, 0.035], [0.37, 0.07], [0.3, 0.15], [0.285, 0.25], [0.29, 0.31], [0.283, 0.335], [0.25, 0.39], [0.205, 0.455], [0.205, 0.475], [0.255, 0.485], [0.258, 0.51], [0.238, 0.525], [0.262, 0.545], [0.243, 0.565], [0.272, 0.592], [0.258, 0.63], [0.29, 0.665], [0.37, 0.69], [0.46, 0.7], [0.6, 0.66], [0.72, 0.54], [0.765, 0.38], [0.72, 0.18], [0.62, 0.07]]);
    const neck = smooth([[0.42, 0.64], [0.43, 0.8], [0.45, 0.9], [0.66, 0.9], [0.67, 0.78], [0.64, 0.6]]);
    const chest = smooth([[0.45, 0.83], [0.22, 0.88], [0.07, 0.95], [0.03, 1.06], [0.06, 1.16], [0.3, 1.25], [0.5, 1.27], [0.72, 1.25], [0.95, 1.16], [0.98, 1.05], [0.93, 0.95], [0.8, 0.88], [0.66, 0.83]]);
    const hair = smooth([[0.31, 0.16], [0.36, 0.08], [0.5, 0.025], [0.66, 0.06], [0.76, 0.2], [0.79, 0.4], [0.73, 0.58], [0.64, 0.66], [0.6, 0.55], [0.56, 0.47], [0.5, 0.36], [0.47, 0.26], [0.4, 0.2], [0.34, 0.2]]);
    const marble = (x0, y0, x1, y1) => lin(g, ...P(x0, y0), ...P(x1, y1), [[0, '#fbf4ff'], [0.5, '#d6c4ea'], [1, '#7c5c9e']]);
    // socle + plinth
    g.fillStyle = lin(g, ...P(0.38, 0), ...P(0.62, 0), [[0, '#8f6fb2'], [0.4, '#efe4fb'], [1, '#7c5c9e']]);
    g.beginPath(); g.moveTo(...P(0.43, 1.24)); g.lineTo(...P(0.57, 1.24)); g.lineTo(...P(0.6, 1.33)); g.lineTo(...P(0.4, 1.33)); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(...P(0.5, 1.345), S * 0.16, S * 0.03, 0, 0, TAU); g.fill();
    g.fillStyle = lin(g, 0, P(0, 1.37)[1], 0, 1060, [[0, '#ece0f8'], [1, '#8f6fb2']]); g.fillRect(...P(0.16, 1.37), S * 0.68, 1060 - P(0, 1.37)[1]);
    g.fillStyle = 'rgba(60,20,90,0.35)'; g.fillRect(...P(0.16, 1.37), S * 0.68, 8);
    // chest with drapery folds
    g.fillStyle = marble(0.1, 0.85, 0.95, 1.25); g.fill(chest);
    g.save(); g.clip(chest);
    g.strokeStyle = 'rgba(90,50,130,0.4)'; g.lineWidth = 5; g.lineCap = 'round';
    [[0.15, 0.95, 0.35, 1.2], [0.25, 0.9, 0.45, 1.22], [0.6, 0.9, 0.7, 1.2], [0.75, 0.92, 0.88, 1.15]].forEach(([a, b2, c2, d]) => { g.beginPath(); g.moveTo(...P(a, b2)); g.quadraticCurveTo(...P((a + c2) / 2 + 0.06, (b2 + d) / 2), ...P(c2, d)); g.stroke(); });
    g.fillStyle = 'rgba(60,20,90,0.3)'; g.beginPath(); g.ellipse(...P(0.55, 0.86), S * 0.16, S * 0.05, 0, 0, TAU); g.fill();
    g.restore();
    // neck
    g.fillStyle = marble(0.4, 0.6, 0.7, 0.9); g.fill(neck);
    g.save(); g.clip(neck); g.fillStyle = 'rgba(60,20,90,0.35)'; g.beginPath(); g.ellipse(...P(0.5, 0.68), S * 0.14, S * 0.05, 0, 0, TAU); g.fill(); g.restore();
    // head
    g.fillStyle = marble(0.25, 0.1, 0.75, 0.7); g.fill(head);
    g.save(); g.clip(head);
    g.fillStyle = lin(g, ...P(0.35, 0), ...P(0.8, 0), [[0, 'rgba(60,20,90,0)'], [1, 'rgba(60,20,90,0.4)']]); g.fillRect(0, 0, 760, 1060);
    // carved planes of the face (soft tonal modelling, before the hair so the hair overlaps it)
    const blob = (x, y, r, col, a) => { const [cx, cy] = P(x, y), gr = g.createRadialGradient(cx, cy, 0, cx, cy, r * S); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); g.fillStyle = gr; g.fillRect(cx - r * S, cy - r * S, r * S * 2, r * S * 2); };
    const DK = 'rgba(58,22,92,A)', LT = 'rgba(255,250,255,A)';
    blob(0.33, 0.235, 0.09, LT, 0.75);  // forehead plane catches the light
    blob(0.345, 0.335, 0.055, DK, 0.55); // eye socket under the brow ridge
    blob(0.35, 0.42, 0.06, LT, 0.6);    // cheekbone
    blob(0.43, 0.52, 0.13, DK, 0.42);   // cheek turning away into shadow
    blob(0.4, 0.63, 0.1, DK, 0.45);     // under the jaw
    blob(0.27, 0.6, 0.045, LT, 0.55);   // chin
    blob(0.262, 0.565, 0.03, DK, 0.5);  // under the lower lip
    blob(0.245, 0.49, 0.03, DK, 0.55);  // under the nose
    // brow ridge: a lit plane above, a hard carved edge below
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,250,255,0.75)'; g.lineWidth = 9; g.beginPath(); g.moveTo(...P(0.29, 0.3)); g.quadraticCurveTo(...P(0.34, 0.285), ...P(0.4, 0.3)); g.stroke();
    g.strokeStyle = 'rgba(70,30,100,0.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(...P(0.295, 0.312)); g.quadraticCurveTo(...P(0.34, 0.3), ...P(0.4, 0.315)); g.stroke();
    // nose: a lit bridge plane and a shaded side plane down to the wing
    g.fillStyle = 'rgba(80,40,118,0.35)'; g.beginPath(); g.moveTo(...P(0.3, 0.335)); g.lineTo(...P(0.24, 0.45)); g.lineTo(...P(0.27, 0.475)); g.quadraticCurveTo(...P(0.3, 0.42), ...P(0.32, 0.35)); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,250,255,0.7)'; g.lineWidth = 7; g.beginPath(); g.moveTo(...P(0.29, 0.335)); g.lineTo(...P(0.225, 0.455)); g.stroke();
    g.strokeStyle = 'rgba(70,30,100,0.7)'; g.lineWidth = 3.5; g.beginPath(); g.arc(...P(0.262, 0.468), S * 0.016, 0.6, 3.6); g.stroke();
    // eye: blank marble eyeball, heavy upper lid, faint lower lid
    g.fillStyle = '#e7dcf3'; g.beginPath(); g.moveTo(...P(0.315, 0.35)); g.quadraticCurveTo(...P(0.345, 0.333), ...P(0.375, 0.348)); g.quadraticCurveTo(...P(0.345, 0.364), ...P(0.315, 0.35)); g.fill();
    g.strokeStyle = 'rgba(60,24,92,0.85)'; g.lineWidth = 5; g.beginPath(); g.moveTo(...P(0.312, 0.35)); g.quadraticCurveTo(...P(0.345, 0.328), ...P(0.38, 0.347)); g.stroke();
    g.strokeStyle = 'rgba(70,30,100,0.35)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(...P(0.318, 0.355)); g.quadraticCurveTo(...P(0.345, 0.368), ...P(0.372, 0.352)); g.stroke();
    // mouth: parting line with a shaded corner, lit upper lip
    g.strokeStyle = 'rgba(60,24,92,0.75)'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(...P(0.243, 0.526)); g.quadraticCurveTo(...P(0.265, 0.52), ...P(0.29, 0.53)); g.stroke();
    blob(0.292, 0.532, 0.018, DK, 0.6);
    g.strokeStyle = 'rgba(255,250,255,0.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(...P(0.252, 0.505)); g.lineTo(...P(0.28, 0.51)); g.stroke();
    // ear: shaded bowl inside a lit rim
    const ear = new Path2D(); ear.moveTo(...P(0.54, 0.38)); ear.bezierCurveTo(...P(0.61, 0.35), ...P(0.63, 0.5), ...P(0.55, 0.52)); ear.closePath();
    g.fillStyle = 'rgba(70,30,104,0.4)'; g.fill(ear);
    g.strokeStyle = 'rgba(255,250,255,0.6)'; g.lineWidth = 6; g.beginPath(); g.moveTo(...P(0.545, 0.385)); g.bezierCurveTo(...P(0.6, 0.36), ...P(0.62, 0.48), ...P(0.56, 0.51)); g.stroke();
    // hair casts a shadow on the temple, then the hair mass
    g.save(); g.translate(-7, 9); g.fillStyle = 'rgba(50,16,84,0.22)'; g.fill(hair); g.translate(-6, 6); g.fillStyle = 'rgba(50,16,84,0.12)'; g.fill(hair); g.restore();
    g.fillStyle = lin(g, ...P(0.4, 0.05), ...P(0.75, 0.6), [[0, '#e6d8f6'], [1, '#8a6aae']]); g.fill(hair);
    g.save(); g.clip(hair);
    const r = M.rng(7), curls = [];
    for (let i = 0; i < 95; i++) {
      const u = r(), v = r(); // small tight curls at the hairline, big heavy ones at the back of the head
      curls.push([0.3 + u * 0.5, 0.0 + v * 0.66, 0.011 + u * 0.03 + r() * 0.018]);
    }
    curls.sort((p, q) => p[1] - q[1] || p[0] - q[0]);
    // a carved curl: drilled undercut, lit dome, a chiselled crescent (no cartoon spiral)
    const curl = ([ux, uy, ur]) => {
      const [cx, cy] = P(ux, uy), rad = S * ur;
      g.fillStyle = 'rgba(50,16,84,0.42)'; g.beginPath(); g.arc(cx + rad * 0.22, cy + rad * 0.3, rad * 1.02, 0, TAU); g.fill();
      g.fillStyle = lin(g, cx - rad, cy - rad, cx + rad, cy + rad, [[0, '#fdf6ff'], [0.55, '#cbb6e2'], [1, '#6e4f92']]);
      g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(60,24,96,0.5)'; g.lineWidth = Math.max(1.5, rad * 0.22);
      g.beginPath(); g.arc(cx + rad * 0.08, cy + rad * 0.05, rad * 0.55, -0.2, 2.2); g.stroke();
      g.fillStyle = 'rgba(255,252,255,0.7)'; g.beginPath(); g.arc(cx - rad * 0.35, cy - rad * 0.38, rad * 0.22, 0, TAU); g.fill();
    };
    curls.forEach(curl);
    g.restore();
    // curls break the hairline silhouette instead of a clean helmet edge
    const edge = [[0.31, 0.16], [0.335, 0.115], [0.37, 0.075], [0.42, 0.045], [0.47, 0.03], [0.53, 0.028], [0.34, 0.2], [0.4, 0.205], [0.45, 0.24], [0.48, 0.3], [0.505, 0.36], [0.535, 0.42], [0.565, 0.47], [0.6, 0.54]];
    edge.forEach(([ex, ey]) => curl([ex + (r() - 0.5) * 0.012, ey + (r() - 0.5) * 0.012, 0.014 + r() * 0.016]));
    g.save(); g.clip(head);
    g.restore();
    for (let v = 0; v < 7; v++) {
      g.beginPath(); let [x, y] = P(0.25 + r() * 0.45, 0.2 + r() * 0.45); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (r() - 0.4) * 50; y += (r() - 0.5) * 60; g.lineTo(x, y); }
      g.strokeStyle = `rgba(130,96,170,${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 1.4; g.stroke();
    }
    g.restore();
  });
  // rim light as offset tinted silhouettes: pink spills off the face side, cyan off the back
  function tint(src, col) { return mk(src.width, src.height, (x) => { x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, src.width, src.height); }); }
  const BUST = mk(760, 1060, (g) => {
    const pk = tint(BODY, C.pink), cy = tint(BODY, C.cyan);
    g.globalAlpha = 0.3; g.drawImage(pk, -16, -4); g.drawImage(cy, 16, 4);
    g.globalAlpha = 1; g.drawImage(pk, -6, -1); g.drawImage(cy, 6, 1);
    g.drawImage(BODY, 0, 0);
  });
  // fluted column (Greek mall decor)
  const COL = mk(200, 760, (g) => {
    g.fillStyle = lin(g, 0, 0, 200, 0, [[0, '#8f6fb2'], [0.35, '#f6eefa'], [1, '#7c5c9e']]); g.fillRect(30, 60, 140, 640);
    g.strokeStyle = 'rgba(80,40,110,0.35)'; g.lineWidth = 3; for (let x = 45; x < 170; x += 18) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x, 696); g.stroke(); }
    g.fillStyle = '#efe4fb'; g.fillRect(0, 20, 200, 44); g.fillRect(10, 0, 180, 24); g.fillRect(0, 696, 200, 44); g.fillRect(10, 736, 180, 24);
    g.fillStyle = 'rgba(80,40,110,0.3)'; g.fillRect(0, 56, 200, 8); g.fillRect(0, 736, 200, 6);
  });
  // Win95 teal desktop with blocky pixel clouds and unlabeled icons
  const DESK = mk(W, H, (g) => {
    g.fillStyle = C.teal; g.fillRect(0, 0, W, H);
    const r = M.rng(41), px = 16;
    for (let k = 0; k < 7; k++) {
      const cx = Math.round((r() * W) / px) * px, cy = Math.round((80 + r() * 800) / px) * px, n = 3 + Math.floor(r() * 3);
      g.fillStyle = 'rgba(255,255,255,0.18)';
      for (let i = 0; i < n; i++) { const bw = (6 + Math.floor(r() * 10)) * px, bh = (2 + Math.floor(r() * 3)) * px; g.fillRect(cx + (i - n / 2) * px * 4, cy - bh + (i % 2) * px, bw, bh); }
    }
    // icons (no labels): monitor, folder, bin, disk
    const icon = (x, y, k) => {
      g.save(); g.translate(x, y);
      if (k === 0) { g.fillStyle = C.grey; g.fillRect(0, 0, 72, 56); g.fillStyle = C.navy; g.fillRect(6, 6, 60, 40); g.fillStyle = C.hot; g.fillRect(14, 30, 44, 6); g.fillStyle = C.yellow; g.fillRect(28, 14, 16, 16); g.fillStyle = C.grey; g.fillRect(24, 58, 24, 8); g.fillRect(12, 66, 48, 6); }
      if (k === 1) { g.fillStyle = '#ffd84a'; g.fillRect(0, 10, 72, 52); g.fillRect(0, 2, 30, 12); g.fillStyle = '#c99a20'; g.fillRect(0, 22, 72, 4); }
      if (k === 2) { g.fillStyle = C.grey; g.fillRect(10, 8, 52, 60); g.fillStyle = C.dgrey; for (let i = 0; i < 4; i++) g.fillRect(18 + i * 11, 16, 4, 46); g.fillStyle = '#dcdcdc'; g.fillRect(4, 0, 64, 10); }
      if (k === 3) { g.fillStyle = '#202020'; g.fillRect(4, 4, 64, 64); g.fillStyle = C.grey; g.fillRect(18, 4, 36, 22); g.fillStyle = '#f0f0f0'; g.fillRect(14, 38, 44, 30); }
      g.restore();
    };
    [0, 1, 2, 3].forEach((k) => icon(W - MG - 72, MG + 24 + k * 150, k));
  });
  // scanline tile (recipe: rows 0 and 2 of a 4 px tile)
  const SCAN = mk(4, 4, (g) => { g.fillStyle = 'rgba(0,0,0,0.26)'; g.fillRect(0, 0, 4, 1); g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(0, 2, 4, 1); });
  const VIG = mk(W, H, (g) => { const gr = g.createRadialGradient(W / 2, H / 2, 520, W / 2, H / 2, 1150); gr.addColorStop(0, 'rgba(10,0,25,0)'); gr.addColorStop(1, 'rgba(10,0,25,0.55)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
  const OVER = mk(W, H, (g) => { g.fillStyle = g.createPattern(SCAN, 'repeat'); g.fillRect(0, 0, W, H); g.drawImage(VIG, 0, 0); });
  const NOISE = mk(W, 120, (g) => { const r = M.rng(77); for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(190,190,200,0.5)'; g.fillRect(r() * W, r() * 120, 20 + r() * 140, 1.5); } });

  // ---------- scene pieces ----------
  function sun(g, cx, cy, R, t, slitRate) {
    const s = scratch('sun', SUNR * 2, SUNR * 2), x = s.getContext('2d');
    x.drawImage(SUN, 0, 0);
    x.globalCompositeOperation = 'destination-out';
    const ph = frac(bph(t) * (slitRate || 0.5));
    for (let k = 0; k < 8; k++) { const q = (k + ph) / 8, y = SUNR + SUNR * (q * 1.1 - 0.05), h = (2 + q * q * 16) * (SUNR / 118); x.fillRect(0, y, SUNR * 2, h); }
    g.drawImage(HALO, cx - R * 2, cy - R * 2, R * 4, R * 4);
    g.drawImage(s, cx - R, cy - R, R * 2, R * 2);
  }
  const GRIDV = {};
  function grid(g, hz, vx, col, core, t, rate, o = {}) {
    const fl = H - hz, K = fl, ph = frac(bph(t) * rate);
    g.save(); g.beginPath(); g.rect(0, hz, W, fl); g.clip();
    if (o.floor) { g.fillStyle = o.floor; g.fillRect(0, hz, W, fl); }
    // the radiating lines never move: cached per (horizon, vanishing point, colour)
    const key = hz + '|' + Math.round(vx) + '|' + col;
    const V = GRIDV[key] || (GRIDV[key] = mk(W, fl, (x) => {
      x.beginPath(); for (let i = -18; i <= 18; i++) { x.moveTo(vx + i * 22, 0); x.lineTo(vx + i * 210, fl + 40); }
      x.strokeStyle = col; tube(x, col, 2.6, core);
    }));
    g.drawImage(V, 0, hz);
    g.beginPath();
    for (let k = 0; k < 18; k++) { const d = k + 1 - ph, y = hz + K / d; if (y > H + 4) continue; g.moveTo(0, y); g.lineTo(W, y); }
    g.strokeStyle = col; tube(g, col, 2.6, core);
    // horizon tube
    g.beginPath(); g.moveTo(0, hz + 1); g.lineTo(W, hz + 1); g.strokeStyle = col; tube(g, col, 3, core);
    g.restore();
  }
  function checker(g, hz, t, rate, cA, cB) {
    const fl = H - hz, ph = frac(bph(t) * rate), N = 14, vx = W / 2;
    g.fillStyle = cB; g.fillRect(0, hz, W, fl);
    g.beginPath();
    const ys = []; for (let k = 0; k < 22; k++) { const d = (k + 1 - ph) * 0.5 + 0.5; ys.push(hz + fl / d / 1.0 * 0.5); }
    // rows from near (big y) to far
    const rowY = []; for (let k = -1; k < 26; k++) { const d = k + ph * 1; const y = hz + (fl * 1.15) / (1 + d * 0.55); rowY.push([k, y]); }
    for (let r = 0; r < rowY.length - 1; r++) {
      const [k, y0] = rowY[r], y1 = rowY[r + 1][1];
      if (y0 < hz) continue;
      const s0 = (y0 - hz) / fl, s1 = (y1 - hz) / fl;
      for (let i = -N; i < N; i++) {
        if (((i + k) & 1) === 0) continue;
        const xa0 = vx + i * 150 * s0 * 1.6, xb0 = vx + (i + 1) * 150 * s0 * 1.6, xa1 = vx + i * 150 * s1 * 1.6, xb1 = vx + (i + 1) * 150 * s1 * 1.6;
        g.moveTo(xa0, Math.min(y0, H + 40)); g.lineTo(xb0, Math.min(y0, H + 40)); g.lineTo(xb1, y1); g.lineTo(xa1, y1); g.closePath();
      }
    }
    g.fillStyle = cA; g.fill();
    void ys;
    // fog at the horizon
    g.fillStyle = lin(g, 0, hz, 0, hz + 120, [[0, 'rgba(255,208,176,0.85)'], [1, 'rgba(255,208,176,0)']]); g.fillRect(0, hz, W, 120);
  }
  function palms(g, t, sw) {
    const dn = M.pulse(t, M.A.downbeats || [], 3);
    [[-60, 1, 0], [W - 470, -1, 1]].forEach(([x, s, k]) => {
      const a = (Math.sin(bph(t) * Math.PI * 0.5 + k * 1.3) * 0.025 + dn * 0.02 * s) * (sw || 1);
      g.save(); g.translate(x + 260, H + 40); g.rotate(a); g.scale(s, 1); g.drawImage(PALM, -260, -860, 520, 820); g.restore();
    });
  }
  function bust(g, x, y, h, t, glow) {
    const s = h / 1060, w = 760 * s;
    g.drawImage(BUST, x, y + Math.sin(bph(t) * Math.PI / 8) * 4, w, h);
    if (glow) { g.save(); g.globalAlpha = glow; g.drawImage(HALO, x - w * 0.2, y - h * 0.1, w * 1.4, w * 1.4); g.restore(); }
  }

  // ---------- scenes ----------
  // kinds: sunset | checker | marble | desk | void
  function scene(g, c, kind, o = {}) {
    const t = c.t;
    if (kind === 'sunset') {
      g.drawImage(SKY_DUSK, 0, 0);
      const R = o.R || 250, rise = o.rise ?? 40;
      sun(g, o.sx || W / 2, HZ - rise + R * 0.15, R, t, o.slit || 0.5);
      g.drawImage(mount(o.sx || W / 2), 0, 360, W, HZ - 350, 0, 360, W, HZ - 350);
      grid(g, HZ, o.vx || W / 2, C.pink, '#ffd6f5', t, o.rate || 1, { floor: '#12052a' });
      if (o.palms) palms(g, t, o.sw);
      if (o.bust) bust(g, o.bust[0], o.bust[1], o.bust[2], t);
    } else if (kind === 'checker') {
      g.drawImage(SKY_PASTEL, 0, 0);
      sun(g, o.sx || W / 2, 600 - 30, o.R || 170, t, 0.5);
      checker(g, 600, t, o.rate || 0.5, '#ff4fd8', '#f3e9ff');
      const cs = 0.92; g.drawImage(COL, 30, 600 - 760 * cs + 60, 200 * cs, 760 * cs); g.drawImage(COL, W - 30 - 200 * cs, 600 - 760 * cs + 60, 200 * cs, 760 * cs);
      if (o.bust) bust(g, o.bust[0], o.bust[1], o.bust[2], t);
    } else if (kind === 'marble') {
      g.drawImage(SKY_NIGHT, 0, 0);
      sun(g, o.sx || 1420, 360, o.R || 290, t, 0.5);
      grid(g, 700, o.sx || 1420, C.cyan, '#e0ffff', t, o.rate || 0.5, { floor: '#0b0220' });
      bust(g, o.bx ?? 1040, o.by ?? 70, o.bh || 1010, t, 0);
    } else if (kind === 'desk') {
      g.drawImage(DESK, 0, 0);
      if (o.wall) { // a sunset "wallpaper" window behind everything
        const [x, y, w, h] = o.wall; const b = winChrome(g, x, y, w, h, '', { body: '#12052a' });
        g.save(); g.beginPath(); g.rect(b[0], b[1], b[2], b[3]); g.clip(); g.translate(b[0], b[1]); g.scale(b[2] / W, b[3] / H);
        g.drawImage(SKY_DUSK, 0, 0); sun(g, W / 2, HZ - 20, 260, t, 0.5); g.drawImage(mount(W / 2), 0, 0); grid(g, HZ, W / 2, C.pink, '#ffd6f5', t, 1, { floor: '#12052a' });
        g.restore();
      }
    } else if (kind === 'void') {
      g.drawImage(SKY_NIGHT, 0, 0);
      const R = 300 + c.beat * 24;
      g.save(); g.beginPath();
      for (let k = 0; k < 7; k++) { g.moveTo(W / 2 + R - k * 38, 560); g.arc(W / 2, 560, Math.max(4, R - k * 38), 0, Math.PI, true); }
      g.strokeStyle = C.pink; tube(g, C.pink, 3, '#ffd6f5'); g.restore();
      grid(g, 560, W / 2, C.cyan, '#e0ffff', t, 2, { floor: '#07010f' });
    }
  }

  // ---------- Win95 chrome ----------
  function bevel(g, x, y, w, h, up) {
    g.fillStyle = up ? '#ffffff' : C.dgrey; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, h);
    g.fillStyle = up ? '#404040' : '#ffffff'; g.fillRect(x, y + h - 2, w, 2); g.fillRect(x + w - 2, y, 2, h);
  }
  const TB = 46; // title bar height
  function winChrome(g, x, y, w, h, title, o = {}) {
    g.fillStyle = 'rgba(8,0,20,0.45)'; g.fillRect(x + 10, y + 12, w, h); // hard drop shadow
    g.fillStyle = C.grey; g.fillRect(x, y, w, h);
    bevel(g, x, y, w, h, true); g.fillStyle = '#dfdfdf'; g.fillRect(x + 2, y + 2, w - 4, 2); g.fillRect(x + 2, y + 2, 2, h - 4);
    g.fillStyle = C.dgrey; g.fillRect(x + 2, y + h - 4, w - 4, 2); g.fillRect(x + w - 4, y + 2, 2, h - 4);
    const tx = x + 8, ty = y + 8, tw = w - 16;
    g.fillStyle = o.inactive ? lin(g, tx, 0, tx + tw, 0, [[0, '#808080'], [1, '#b5b5b5']]) : lin(g, tx, 0, tx + tw, 0, [[0, C.navy], [1, C.blue]]);
    g.fillRect(tx, ty, tw, TB - 8);
    // app icon: tiny striped sun
    g.fillStyle = C.yellow; g.fillRect(tx + 8, ty + 8, 22, 11); g.fillStyle = C.hot; g.fillRect(tx + 8, ty + 21, 22, 4); g.fillRect(tx + 8, ty + 27, 22, 3);
    if (title) M.text(g, title, tx + 42, ty + 28, { size: 26, family: SANS, weight: 700, color: '#ffffff' });
    // buttons _ [] x
    for (let i = 0; i < 3; i++) {
      const bx = tx + tw - 34 - i * 36 - (i ? 6 : 0), by = ty + 5, bw = 30, bh = 28;
      g.fillStyle = C.grey; g.fillRect(bx, by, bw, bh); bevel(g, bx, by, bw, bh, true);
      g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath();
      if (i === 0) { g.moveTo(bx + 8, by + 7); g.lineTo(bx + 22, by + 21); g.moveTo(bx + 22, by + 7); g.lineTo(bx + 8, by + 21); }
      if (i === 1) { g.rect(bx + 8, by + 7, 14, 13); }
      if (i === 2) { g.moveTo(bx + 8, by + 21); g.lineTo(bx + 20, by + 21); }
      g.stroke();
    }
    const b = [x + 10, y + TB + 6, w - 20, h - TB - 16];
    g.fillStyle = o.body || C.body; g.fillRect(b[0], b[1], b[2], b[3]);
    bevel(g, b[0] - 2, b[1] - 2, b[2] + 4, b[3] + 4, false);
    return b;
  }
  // stepped Win95 zoom-outline animation from rect A to rect B (p 0..1), 4 trailing outlines
  function zoomRects(g, A, Bx, p) {
    const ps = Math.floor(p * 8) / 8;
    g.save(); g.strokeStyle = '#d8d8d8'; g.lineWidth = 3; g.setLineDash([8, 4]);
    for (let k = 0; k < 4; k++) {
      const q = M.clamp(ps * 1.3 - k * 0.1); if (q <= 0) continue;
      const r = A.map((v, i) => M.lerp(v, Bx[i], q));
      g.strokeRect(r[0], r[1], r[2], r[3]);
    }
    g.restore();
  }
  // window life: opens [t0, t0+0.2], closes (minimise) [t1-0.12, t1]; returns state
  function life(t, t0, t1) {
    if (t < t0 || t > t1) return { vis: false };
    const po = (t - t0) / 0.2, pc = (t1 - t) / 0.12;
    if (po < 1) return { vis: true, anim: 'open', p: po };
    if (pc < 1) return { vis: true, anim: 'close', p: pc };
    return { vis: true, anim: null, p: 1 };
  }
  // draws a window with its life animation; content(b) draws the body when fully open
  function windowed(g, L, rect, from, title, content, o = {}) {
    if (!L.vis) return;
    if (L.anim) { zoomRects(g, from, rect, L.p); return; }
    const b = winChrome(g, rect[0], rect[1], rect[2], rect[3], title, o);
    if (content) content(b);
  }

  // ---------- type ----------
  function chroma(g, str, x, y, o, dx) { // pink/cyan offset type (the VHS split made typographic)
    const d = dx ?? Math.max(4, o.size * 0.045);
    M.text(g, str, x - d * 0.6, y, { ...o, color: C.cyan });
    M.text(g, str, x + d, y + d * 0.5, { ...o, color: C.hot });
    M.text(g, str, x, y, { ...o, color: o.color || '#ffffff' });
  }
  const LAYC = {};
  function lay(g, key, words, maxW, sizes, maxRows, maxH, wideW) {
    if (LAYC[key]) return LAYC[key];
    const toks = words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    const at = (s, mw) => {
      const L = M.layoutWords(g, toks, { size: s, family: SANS, weight: 800, tracking: 0.05, maxW: mw, lineH: 1.12, align: 'left' });
      const wd = Math.max(...L.map((w) => w.x + w.width));
      return { L, s, w: wd, rows: L.rows, h: (L.rows - 1) * s * 1.12 + s * 0.74 };
    };
    let best;
    for (const s of sizes) { best = at(s, maxW); if (best.rows <= maxRows) return (LAYC[key] = best); }
    if (lyricH(best) <= maxH) return (LAYC[key] = best); // as tuned: one row more at the smallest size, when it fits the frame
    // long line (any video): widen the window, then accept more rows as long as the window still fits the frame
    const all = [...sizes, 100, 92, 84];
    for (const s of all) { const T = at(s, wideW); if (T.rows <= maxRows) return (LAYC[key] = T); }
    for (const s of all) { best = at(s, wideW); if (lyricH(best) <= maxH && best.w <= wideW) return (LAYC[key] = best); }
    return (LAYC[key] = best);
  }
  function words(g, T, ox, oy, t, endT) {
    let cur = -1; T.L.forEach((w, i) => { if (t >= w.s - 0.06) cur = i; });
    const live = t < endT;
    T.L.forEach((w, i) => {
      const x = ox + w.x, y = oy + w.y, o = { size: T.s, family: SANS, weight: 800, tracking: 0.05 };
      if (i > cur) { M.text(g, w.w, x, y, { ...o, color: C.ghost }); return; }
      M.text(g, w.w, x + 6, y + 6, { ...o, color: C.hot });
      M.text(g, w.w, x, y, { ...o, color: i === cur && live ? C.cyan : '#ffffff' });
    });
  }
  // sun-striped big lettering (fact numbers): gradient fill, slits cut with destination-out
  function sunType(g, str, x, y, size, t, o = {}) {
    const f = { size, family: SANS, weight: 900, tracking: 0.02 };
    const w = Math.ceil(M.measure(g, str, f)) + 40, h = Math.ceil(size * 1.05);
    const s = scratch('sunType' + (o.k || 0), W, 300), x2 = s.getContext('2d');
    x2.fillStyle = lin(x2, 0, size * 0.05, 0, size * 0.8, [[0, C.yellow], [0.55, C.orange], [1, C.hot]]);
    M.text(x2, str, 20, size * 0.8, { ...f, color: null });
    x2.globalCompositeOperation = 'destination-out';
    const ph = frac(bph(t) * 0.5);
    for (let k = 0; k < 5; k++) { const q = (k + ph) / 5, yy = size * (0.42 + q * 0.4), hh = 1 + q * q * size * 0.05; x2.fillRect(0, yy, w, hh); }
    const ax = o.align === 'center' ? -w / 2 + 20 : 0;
    M.text(g, str, x + ax + 7, y + 7, { ...f, color: '#3a0c5e' });
    g.drawImage(s, 0, 0, w, h, x + ax - 20, y - size * 0.8, w, h);
    return w - 40;
  }

  // ---------- tape tear on cuts (applied in post) ----------
  function tear(g, amt, seed) {
    const r = M.rng(seed), S = scratch('tear', W, H); S.getContext('2d').drawImage(g.canvas, 0, 0);
    for (let i = 0; i < 7; i++) {
      const y = r() * H, h = 10 + r() * 60, dx = (r() - 0.5) * 2 * amt;
      g.drawImage(S, 0, y, W, h, dx, y, W, h);
    }
  }

  // ---------- scene choice by cue ----------
  function sec(cue) { return (cue && cue.section) || 'verse'; }
  function lineIdx(cue, t) { let k = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.36 <= t) k = i; }); return k; }
  function pick(c) {
    const cue = c.cue, t = c.t;
    if (!cue) return ['sunset', { palms: true }];
    if (cue.type === 'title') return cue.t0 < 1 ? ['sunset', { palms: true, R: 270, rise: 120 + Math.floor(c.t / 0.9) * 26, sx: 1300, vx: 1300 }] : ['marble', {}];
    if (cue.type === 'cta') return ['sunset', { R: 230, rise: 40 + Math.min(c.lt, 15) * 12, sx: 1560, vx: 1560, bust: [1330, 330, 680] }];
    if (cue.type === 'facts') return ['desk', { wall: [1180, 120, 560, 420] }];
    if (cue.type === 'fact') {
      const i = FACTS.indexOf(cue) % 3;
      return i === 0 ? ['desk', { wall: [1140, 150, 600, 450] }] : i === 1 ? ['marble', { bx: 1120, sx: 1500 }] : ['checker', { sx: 1500, bust: [1300, 360, 640] }];
    }
    const s = sec(cue), li = lineIdx(cue, t), k = li + Math.round(cue.t0);
    const side = li % 2; // window side: 0 left, 1 right; scenery goes opposite
    if (s === 'verse') {
      const v = k % 3;
      if (v === 0) return ['sunset', { palms: true, sx: side ? 520 : 1400, vx: side ? 520 : 1400 }];
      if (v === 1) return ['checker', { sx: side ? 460 : 1460, bust: side ? [230, 360, 640] : [1280, 360, 640] }];
      return ['marble', { bx: side ? -60 : 1080, sx: side ? 400 : 1460 }];
    }
    if (s === 'pre') return ['checker', { sx: W / 2, rate: 1 }];
    if (s === 'chorus') return li % 2 ? ['checker', { sx: W / 2, rate: 2, R: 220 }] : ['sunset', { palms: true, R: 330, rise: 170, rate: 2, sw: 3 }];
    if (s === 'call') return ['void', {}];
    if (s === 'bridge') return ['desk', { wall: side ? [140, 140, 620, 460] : [1160, 140, 620, 460] }];
    if (s === 'outro') return ['sunset', { palms: true, R: 360, rise: 220 - Math.min(c.lt, 15) * 10, rate: 2, sw: 3, sx: li % 2 ? 1300 : 620, vx: li % 2 ? 1300 : 620 }];
    return ['sunset', {}];
  }

  // ---------- cues ----------
  const lyricH = (T) => TB + 16 + 70 * 2 + T.h;

  window.STYLE = {
    name: 'eravaporwave',
    fonts: ['800 100px "Archivo"', '900 100px "Archivo"', '700 30px "Archivo"', '600 30px "Archivo"', 'italic 400 100px "DM Serif Display"', '400 100px "DM Serif Display"'],
    bg(g, c) {
      const [kind, o] = pick(c);
      scene(g, c, kind, o);
      // tracking band rolling down the background only (text never tears while read)
      const lt = c.t, by = ((lt * 260 + 200) % (H + 160)) - 80, bh = 70, r = M.rng(Math.floor(c.t * 30) * 7 + 1), cv = g.canvas;
      const y0 = Math.max(0, Math.floor(by)), y1 = Math.min(H, Math.ceil(by + bh));
      if (y1 > y0) {
        const BS = scratch('band', W, 90), bx = BS.getContext('2d'); bx.drawImage(cv, 0, y0, W, y1 - y0, 0, 0, W, y1 - y0);
        for (let y = y0; y < y1; y += 6) { const hh = Math.min(6, y1 - y), dx = (r() - 0.5) * 50 * Math.sin(((y - by) / bh) * Math.PI); g.drawImage(BS, 0, y - y0, W, hh, dx, y, W, hh); }
      }
      g.save(); g.globalAlpha = 0.45; g.drawImage(NOISE, (r() - 0.5) * 300, by - 25, W, bh + 50); g.restore();
      // pre-chorus: empty error dialogs cascade one per beat behind the lyric
      if (c.cue && c.cue.type === 'lyric' && sec(c.cue) === 'pre') {
        const cue = c.cue, li = lineIdx(cue, c.t), l = cue.lines[li], b0 = M.lastOf(B, l.t0 - 0.36), n = M.clamp(M.lastOf(B, c.t) - b0 + 1, 0, 9);
        const right = li % 2 === 0;
        for (let j = 0; j < n; j++) {
          const x = right ? W - MG - 40 - 560 - (8 - j) * 34 : MG + 40 + (8 - j) * 34, y = MG + 60 + 170 + j * 34 - 60;
          const b = winChrome(g, x, y, 560, 240, '', { inactive: j < n - 1, body: C.grey });
          g.fillStyle = C.hot; g.beginPath(); g.arc(b[0] + 70, b[1] + 80, 40, 0, TAU); g.fill();
          g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(b[0] + 52, b[1] + 62); g.lineTo(b[0] + 88, b[1] + 98); g.moveTo(b[0] + 88, b[1] + 62); g.lineTo(b[0] + 52, b[1] + 98); g.stroke();
          g.fillStyle = C.dgrey; g.fillRect(b[0] + 140, b[1] + 60, 330, 12); g.fillRect(b[0] + 140, b[1] + 88, 250, 12);
          g.fillStyle = C.grey; g.fillRect(b[0] + b[2] / 2 - 70, b[1] + b[3] - 56, 140, 40); bevel(g, b[0] + b[2] / 2 - 70, b[1] + b[3] - 56, 140, 40, true);
        }
      }
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c;
        const first = cue.t0 < 1, L = first ? lt + 0.6 : lt;
        const words0 = String(cue.text || '').split(' ').filter(Boolean);
        const maxW = first ? 1000 : 960;
        const f = { family: SERIF, weight: 400, style: 'italic', tracking: 0.01 };
        // split into n balanced rows (n = 1 or 2 as tuned; more rows for long titles before the type would drop below 90 px)
        const split = (n) => { const out = []; let k = 0; for (let r = 0; r < n; r++) { const e = Math.round(words0.length * (r + 1) / n); if (e > k) out.push(words0.slice(k, e).join(' ')); k = e; } return out; };
        let rows = split(words0.length <= 2 ? 1 : 2), size = Math.min(...rows.map((r) => M.fit(g, r, maxW, f, 40, first ? 230 : 160)));
        if (size < 90) { // long title: wrap to the width at the largest size that keeps it to four rows
          for (const s of [120, 110, 100, 90, 80, 72]) { size = s; rows = M.wrap(g, words0.join(' '), maxW, { ...f, size: s }); if (rows.length <= 4) break; }
        }
        const out = M.map(lt, dur - 0.2, dur);
        // tape locking in: the colour split collapses in stepped frames
        const lock = Math.floor(M.clamp(L / 0.4) * 6) / 6;
        const relock = first ? Math.floor(M.clamp(1 - (lt - 2.4) / 0.3) * 4) / 4 * (lt >= 2.4 ? 1 : 0) : 0; // tracking slips once, then locks again
        const d = 6 + (1 - lock) * 70 + relock * 46 + out * 90;
        let y = first ? 300 : 250;
        rows.forEach((r) => { if (L > 0.05) chroma(g, r, MG + 10, y + size * 0.78, { ...f, size }, d); y += size * 1.08; });
        // kicker + sub in a small window under the title (no window at all when there is neither)
        if (!cue.sub && !cue.kicker) return;
        const sf = { size: 38, family: SANS, weight: 600 };
        const ww = Math.max(560, M.measure(g, cue.sub || '', sf) + 80, M.measure(g, cue.kicker || '', { size: 26, family: SANS, weight: 700 }) + 200);
        const rw = Math.min(ww + 40, 1150), sl = cue.sub ? M.wrap(g, cue.sub, rw - 20 - 60, sf) : [];
        const rh = 170 + Math.max(0, sl.length - 1) * 48;
        const rect = [MG, Math.min(y + 40, H - MG - rh), rw, rh];
        const st = life(t, cue.t0 + (first ? 1.0 : 0.3), cue.t1 - 0.02);
        windowed(g, st, rect, [W / 2, HZ, 10, 10], cue.kicker || '', (b) => {
          sl.forEach((l, i) => M.text(g, l, b[0] + 30, b[1] + b[3] / 2 + 13 + (i - (sl.length - 1) / 2) * 48, { ...sf, color: C.lav }));
        });
      },

      lyric(g, cue, c) {
        const { t } = c;
        const s = sec(cue), hero = !!cue.hero || s === 'chorus' || s === 'outro';
        const li = lineIdx(cue, t), line = cue.lines[li];
        const next = cue.lines[li + 1];
        const open = line.t0 - 0.36;
        const end = Math.min(next ? next.t0 - 0.36 : cue.t1, line.t1 + 1.4);
        const cap = capOver(open, end);
        const maxW = hero ? 1380 : 1080;
        const pad = 70;
        const floor = H - MG - (cap ? 64 + 40 : 0);
        const T = lay(g, line.text + '|' + hero + '|' + cap, line.words, maxW, hero ? [172, 156, 142, 128, 116] : [140, 128, 118, 112], hero ? 2 : 3,
          floor - MG - (hero ? 140 : 0), W - 2 * MG - pad * 2 - 20);
        const w = Math.max(hero ? 1100 : 820, T.w + pad * 2 + 20), h = lyricH(T);
        const side = li % 2;
        let x, y;
        if (hero) { x = (W - w) / 2 + (side ? 60 : -60); y = side ? floor - h - 20 : MG + 70; }
        else {
          const cas = (li % 3) * 44;
          x = side ? W - MG - w - cas * 0.5 : MG + cas * 0.5;
          y = Math.min(floor - h, MG + 40 + cas + (s === 'pre' ? 0 : 60));
        }
        // the drag trail (NT ghosts, offset stx/sty each) must stay inside the safe margin too
        const NT = 5, sty = 20, stx = hero ? M.clamp((W - 2 * MG - 40 - w) / NT, 0, 28) : 0;
        if (hero) { x = side ? M.clamp(x, MG + 20, W - MG - 20 - w - NT * stx) : M.clamp(x, MG + 20 + NT * stx, W - MG - 20 - w); y = Math.max(MG + 20 + NT * sty, y); }
        x = M.clamp(x, MG, W - MG - w); y = Math.max(MG, y);
        const rect = [x, y, w, h];
        const L = life(t, open, end);
        if (!L.vis) return;
        // chorus: the dragged-window trail (Win95 redraw ghosting), one copy per beat, behind the window
        if (hero && !L.anim) {
          const n = M.clamp(M.lastOf(B, t) - M.lastOf(B, open + 0.2), 0, NT);
          for (let j = n; j >= 1; j--) winChrome(g, x - j * stx * (side ? -1 : 1), y - j * sty, w, h, '', { inactive: true, body: '#2a0b4a' });
        }
        const from = L.anim === 'close' ? [W / 2 - 80, H - MG - 20, 160, 20] : [W / 2 - 20, HZ - 20, 40, 20];
        windowed(g, L, rect, from, '', (b) => {
          words(g, T, b[0] + pad, b[1] + pad + T.s * 0.74, t, line.t1 + 0.25);
        });
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c;
        const tsz = Math.min(250, M.fit(g, cue.big, 1000, { family: SANS, weight: 900, tracking: 0.02 }, 120, 250));
        const lab = M.wrap(g, cue.label, 980, { size: 44, family: SANS, weight: 600 });
        const h = TB + 16 + 60 + tsz * 0.95 + 40 + lab.length * 56 + (cue.note ? 50 : 0) + 110;
        const w = 1160, x = MG, y = Math.max(MG, (H - h) / 2 - 20);
        const L = life(t, cue.t0, cue.t1 - 0.01);
        windowed(g, L, [x, y, w, h], [1400, 380, 40, 30], cue.kicker || '', (b) => {
          let yy = b[1] + 60 + tsz * 0.8;
          sunType(g, cue.big, b[0] + 60, yy, tsz, t);
          yy += tsz * 0.15 + 70;
          lab.forEach((l) => { M.text(g, l, b[0] + 64, yy, { size: 44, family: SANS, weight: 600, color: '#ffffff' }); yy += 56; });
          if (cue.note) { M.text(g, cue.note, b[0] + 64, yy, { size: 30, family: SANS, weight: 600, color: C.lav }); yy += 50; }
          // Win95 progress blocks: one block per beat since the dialog opened
          const px = b[0] + 64, pw = b[2] - 128, py = b[1] + b[3] - 70;
          g.fillStyle = '#ffffff'; g.fillRect(px, py, pw, 36); bevel(g, px, py, pw, 36, false);
          const n = M.clamp(M.lastOf(B, t) - M.lastOf(B, cue.t0) + 1, 1, 40), bw = 22;
          g.fillStyle = C.navy; for (let i = 0; i < Math.min(n * 3, Math.floor((pw - 12) / (bw + 4))); i++) g.fillRect(px + 6 + i * (bw + 4), py + 6, bw, 24);
        });
        void lt; void dur;
      },

      facts(g, cue, c) {
        const { t } = c;
        const i = M.lastOf(cue.items, t);
        const n = cue.items.length, rowH = Math.min(168, Math.floor((H - 2 * MG - (TB + 86)) / Math.max(1, n))), w = 1500, h = TB + 16 + 40 + n * rowH + 30, x = MG + 20, y = (H - h) / 2;
        const lsz = Math.min(50, Math.round(rowH * 0.3)), lmax = w - 20 - 860 - 40;
        const L = life(t, cue.t0, cue.t1 - 0.01);
        windowed(g, L, [x, y, w, h], [1460, 330, 40, 30], cue.kicker || '', (b) => {
          cue.items.forEach((it, k) => {
            const ry = b[1] + 20 + k * rowH;
            if (t < it.t - 0.04) { g.fillStyle = 'rgba(230,216,255,0.08)'; g.fillRect(b[0] + 20, ry + 10, b[2] - 40, rowH - 20); return; }
            const sel = k === i;
            if (sel) { g.fillStyle = C.navy; g.fillRect(b[0] + 20, ry + 6, b[2] - 40, rowH - 12); g.save(); g.strokeStyle = C.cyan; g.setLineDash([6, 6]); g.lineWidth = 3; g.strokeRect(b[0] + 24, ry + 10, b[2] - 48, rowH - 20); g.restore(); }
            const tsz = Math.min(124, Math.round(rowH * 0.74), M.fit(g, it.big, 760, { family: SANS, weight: 900, tracking: 0.02 }, 64, 124));
            sunType(g, it.big, b[0] + 60, ry + rowH / 2 + tsz * 0.36, tsz, t, { k: k + 1 });
            const lf = { size: lsz, family: SANS, weight: 600 }, ll = M.wrap(g, it.label || '', lmax, lf).slice(0, 2);
            ll.forEach((l, j) => M.text(g, l, b[0] + 860, ry + rowH / 2 + lsz * 0.34 + (j - (ll.length - 1) / 2) * lsz * 1.1, { ...lf, color: sel ? C.cyan : '#ffffff' }));
          });
        });
      },

      caption(g, cue, c) {
        const { t } = c;
        if (t > cue.t1 - 0.05) return;
        const s = 34, tw = M.measure(g, cue.text, { size: s, family: SANS, weight: 600 });
        const x = MG, y = H - MG - 64, w = tw + 48, hh = 64;
        g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x + 6, y + 6, w, hh);
        g.fillStyle = '#ffffe1'; g.fillRect(x, y, w, hh); g.strokeStyle = '#000'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, hh - 2);
        M.text(g, cue.text, x + 24, y + hh / 2 + 12, { size: s, family: SANS, weight: 600, color: '#000000' });
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        const text = cue.text || TL.title || (CUES.filter((q) => q.type === 'title' && q.text).pop() || {}).text || '';
        const sub = cue.sub ? cue.sub.split(' · ') : [];
        if (!text && !cue.date && !sub.length && !cue.kicker) return;
        const f = { family: SERIF, weight: 400, style: 'italic', tracking: 0.01 };
        const lines = text ? text.split('|').map((s) => s.trim()) : [];
        const bw = 1180 - 20, size = lines.length ? Math.min(...lines.map((l) => M.fit(g, l, bw - 120, f, 80, 150))) : 0;
        const need = TB + 16 + 50 + lines.length * size * 1.06 + 20 + (cue.date ? 60 * 1.6 + 46 : 0) + sub.length * 50 + 60;
        const w = 1180, h = cue.date || sub.length ? H - MG * 2 : Math.min(H - MG * 2, Math.max(360, need)), x = MG, y = cue.date || sub.length ? MG : (H - h) / 2;
        const L = life(t, cue.t0, cue.t1 + 99);
        windowed(g, L, [x, y, w, h], [1500, 520, 40, 30], cue.kicker || '', (b) => {
          let yy = b[1] + 50 + size * 0.8;
          lines.forEach((l, i) => { if (lt > 0.3 + i * 0.15) chroma(g, l, b[0] + 56, yy, { ...f, size }, 7); yy += size * 1.06; });
          yy += 20;
          if (cue.date && lt > 0.75) {
            const ds = 60, dw = M.measure(g, cue.date, { size: ds, family: SANS, weight: 800, tracking: 0.04 }) + 60;
            g.fillStyle = '#07010f'; g.fillRect(b[0] + 56, yy, dw, ds * 1.6); bevel(g, b[0] + 56, yy, dw, ds * 1.6, false);
            M.text(g, cue.date, b[0] + 86, yy + ds * 1.12, { size: ds, family: SANS, weight: 800, tracking: 0.04, color: C.cyan });
            // blinking caret on the beat
            if (M.lastOf(B, t) % 2 === 0) { g.fillStyle = C.cyan; g.fillRect(b[0] + 56 + dw - 22, yy + 18, 8, ds * 1.2); }
            yy += ds * 1.6 + 46;
          }
          sub.forEach((l, i) => {
            if (lt < 1.1 + i * 0.18) return;
            g.fillStyle = C.pink; g.fillRect(b[0] + 60, yy - 22, 14, 14);
            M.text(g, l, b[0] + 92, yy, { size: 32, family: SANS, weight: 600, color: '#ffffff' }); yy += 50;
          });
        });
      },
    },
    post(g, c) {
      const cv = g.canvas, t = c.t;
      // tape tear right on a cut (window still opening, so no text is being read)
      const cue = c.cue; let cut = -9;
      if (cue) cut = cue.type === 'lyric' ? cue.lines[lineIdx(cue, t)].t0 - 0.36 : cue.t0;
      if (t - cut >= 0 && t - cut < 0.16 && cut > 0.5) tear(g, 70, Math.floor(t * 30));
      if (t >= 2.4 && t < 2.55) tear(g, 40, Math.floor(t * 30) + 3); // opening tracking slip
      // RGB split (recipe rgbSplit, two passes): red channel shifted left, cyan (g+b) shifted right
      const chorus = c.cue && (c.cue.section === 'chorus' || c.cue.section === 'outro');
      const d = Math.round(2 + c.down * (chorus ? 7 : 4) + (M.hash(Math.floor(t * 15) * 3.1) < 0.08 ? 4 : 0));
      // VHS chroma is low-bandwidth: the red channel is sampled at half resolution (also halves the cost)
      const R = scratch('rch', W / 2, H / 2), rx = R.getContext('2d');
      rx.drawImage(cv, 0, 0, W / 2, H / 2); rx.globalCompositeOperation = 'multiply'; rx.fillStyle = '#ff0000'; rx.fillRect(0, 0, W / 2, H / 2);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = '#00ffff'; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter'; g.drawImage(R, -2 * d, 0, W, H);
      g.globalCompositeOperation = 'source-over';
      g.drawImage(OVER, 0, 0);
      g.restore();
    },
  };
})();
