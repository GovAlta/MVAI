/* STYLE: paperlantern — "Paper-cut Lightbox" (ported from Lemo-Opuscar paper-lantern, MIT, © 2026 LemoLab).
 * The frame is the inside of a paper-cut shadow-box lamp: five flat sheets (sky, far, mid, near, front),
 * light and translucent at the back, near black at the front. Every sheet has fibre grain, a warm top rim,
 * a dark bottom band and a soft cast shadow; a warm backlight (Gaussian falloff around the moon or sun,
 * pulp mottle) glows through it. Windows, lanterns and leaves are emissive and bloom.
 * Text is paper: every string is cut through a dark card strip; each sung word is a vellum-backed hole that
 * switches on just before it is sung. One accent, seal red, = the team and the deadline.
 * Each section is another "place" (another ladder); a new lamp turns on back to front, windows one per beat.
 */
(function () {
  const W = 1920, H = 1080, CX = 960, MG = 96, TAU = Math.PI * 2;
  const CG = 'Cormorant Garamond', FR = 'Fraunces';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const TEAM = M.keyTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const STRIP = '#15121b', RIM = '#ffcf8a', SEAL = '#b3261e';
  const OX = 160, OY = 80, LW = W + 2 * OX; // sheets are wider than the frame for parallax

  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); if (fn) fn(cv.getContext('2d'), cv.width, cv.height); return cv; }
  const MC = mk(8, 8).getContext('2d');
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const flick = (t, k = 0) => 1 + 0.06 * Math.sin(7.3 * t + k) * Math.sin(3.1 * t + k * 1.7);
  const B = () => M.A.beats;
  function beatsFrom(t) { const b = B(); let i = 0; while (i < b.length && b[i] < t) i++; return i; }
  const capAt = (t) => CAPS.find((c) => t >= c.t0 && t < c.t1);

  // ---------------- textures (seeded, baked once) ----------------
  const FIBRE = mk(256, 256, (x) => {
    const R = M.rng(71);
    for (let i = 0; i < 900; i++) {
      const px = R() * 256, py = R() * 256, a = (R() - 0.5) * 0.6, l = 4 + R() * 16;
      x.strokeStyle = R() < 0.5 ? `rgba(255,255,255,${0.05 + R() * 0.06})` : `rgba(0,0,0,${0.06 + R() * 0.08})`;
      x.lineWidth = 0.6 + R() * 0.7; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
    for (let i = 0; i < 500; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'; x.fillRect(R() * 256, R() * 256, 1.2, 1.2); }
  });
  // seamless tile of soft blobs: low-frequency pulp density
  function blobs(seed, n, rmin, rmax, fn) {
    return mk(512, 512, (x) => {
      const R = M.rng(seed);
      for (let i = 0; i < n; i++) {
        const px = R() * 512, py = R() * 512, r = rmin + R() * (rmax - rmin), col = fn(R);
        for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
          if (px + ox + r < 0 || px + ox - r > 512 || py + oy + r < 0 || py + oy - r > 512) continue;
          const gr = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r);
          gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
          x.fillStyle = gr; x.fillRect(px + ox - r, py + oy - r, 2 * r, 2 * r);
        }
      }
    });
  }
  // alpha mask for the light passing through: 0.3 .. 1, clouded
  const MOTTLE = (() => {
    const A = blobs(33, 120, 50, 190, (R) => `rgba(255,255,255,${0.18 + R() * 0.3})`);
    return mk(512, 512, (x) => { x.fillStyle = 'rgba(255,255,255,0.3)'; x.fillRect(0, 0, 512, 512); x.drawImage(A, 0, 0); x.drawImage(blobs(34, 300, 10, 40, (R) => `rgba(255,255,255,${0.1 + R() * 0.15})`), 0, 0); });
  })();
  // overlay texture for the sheets themselves: denser and thinner patches of pulp
  const PULP = (() => {
    const L = blobs(41, 90, 60, 220, (R) => (R() < 0.5 ? `rgba(255,240,215,${0.25 + R() * 0.3})` : `rgba(20,10,0,${0.25 + R() * 0.3})`));
    const S = blobs(42, 260, 8, 30, (R) => (R() < 0.5 ? `rgba(255,240,215,${0.15 + R() * 0.2})` : `rgba(20,10,0,${0.15 + R() * 0.2})`));
    return mk(512, 512, (x) => { x.drawImage(L, 0, 0); x.drawImage(S, 0, 0); });
  })();
  // slightly irregular cut edge: separable sub-pixel wobble (rows, then columns), done once at bake
  function rough(S, amp = 1.6, seed = 1) {
    const w = S.width, h = S.height, st = 2;
    const A = mk(w, h, (x) => { for (let y = 0; y < h; y += st) { const dx = (M.noise(y * 0.09, seed) + 0.5 * M.noise(y * 0.37, seed + 5)) * amp; x.drawImage(S, 0, y, w, st, dx, y, w, st); } });
    return mk(w, h, (x) => { for (let px = 0; px < w; px += st) { const dy = (M.noise(px * 0.08, seed + 9) + 0.5 * M.noise(px * 0.41, seed + 13)) * amp; x.drawImage(A, px, 0, st, h, px, dy, st, h); } });
  }
  function pulpOn(x, S, a, scale = 1) {
    const T = mk(S.width, S.height, (y) => { y.save(); y.scale(scale, scale); y.fillStyle = y.createPattern(PULP, 'repeat'); y.fillRect(0, 0, S.width / scale, S.height / scale); y.restore(); y.globalCompositeOperation = 'destination-in'; y.drawImage(S, 0, 0); });
    x.save(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = a; x.drawImage(T, 0, 0); x.restore();
  }
  function tinted(S, col) { return mk(S.width, S.height, (x) => { x.drawImage(S, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, S.width, S.height); }); }
  // paper finish on an opaque silhouette canvas: fibre grain, warm top rim, dark bottom band
  function finish(S, o = {}) {
    const rimW = o.rimW || 3, shW = o.shW || 9;
    return mk(S.width, S.height, (x) => {
      x.drawImage(S, 0, 0);
      if (o.pulp) pulpOn(x, S, o.pulp, o.pulpS || 1);
      x.globalCompositeOperation = 'source-atop';
      x.fillStyle = x.createPattern(FIBRE, 'repeat'); x.fillRect(0, 0, S.width, S.height);
      const Rm = tinted(S, o.rim || RIM); const rx = Rm.getContext('2d'); rx.globalCompositeOperation = 'destination-out'; rx.drawImage(S, 0, rimW);
      x.globalAlpha = o.rimA ?? 0.7; x.drawImage(Rm, 0, 0);
      const Sh = tinted(S, '#000'); const sx = Sh.getContext('2d'); sx.globalCompositeOperation = 'destination-out'; sx.drawImage(S, 0, -shW);
      x.globalAlpha = 0.5; x.filter = 'blur(3px)'; x.drawImage(Sh, 0, 0); x.filter = 'none';
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    });
  }
  // finished sheet plus its soft shadow on whatever lies behind
  function withShadow(S, Q, o = {}) {
    const sh = tinted(S, '#000');
    return mk(S.width, S.height, (x) => {
      x.globalAlpha = o.shA ?? 0.5; x.filter = `blur(${o.shB || 14}px)`; x.drawImage(sh, o.shX ?? 5, o.shY ?? 8); x.filter = 'none'; x.globalAlpha = 1;
      if (o.blur) x.filter = `blur(${o.blur}px)`; x.drawImage(Q, 0, 0); x.filter = 'none';
    });
  }

  // ---------------- motifs (drawn in frame coordinates with the current fillStyle) ----------------
  function peaks(x, R, base, n, hmin, hmax, strata) {
    const step = LW / n, tips = [];
    x.fillRect(-OX, base, LW, 1160 - base);
    for (let i = 0; i < n; i++) {
      const cx = -OX + step * (i + 0.5) + (R() - 0.5) * step * 0.5, h = hmin + R() * (hmax - hmin), w = Math.min(step * (1.05 + R() * 0.5), h * 1.05);
      x.beginPath(); x.moveTo(cx - w / 2, base + 2); x.quadraticCurveTo(cx - w * 0.08, base - h * 0.5, cx, base - h);
      x.quadraticCurveTo(cx + w * 0.08, base - h * 0.5, cx + w / 2, base + 2); x.closePath(); x.fill();
      tips.push([cx, h, w]);
    }
    if (strata) {
      const f = x.fillStyle; x.save(); x.strokeStyle = strata; x.lineWidth = 3.2;
      for (const [cx, h, w] of tips) for (let k = 1; k <= 3; k++) {
        const hh = h * (1 - 0.2 * k), ww = w * (1 - 0.16 * k); if (hh < 40) continue;
        x.beginPath(); x.moveTo(cx - ww / 2, base + 2); x.quadraticCurveTo(cx - ww * 0.08, base - hh * 0.5, cx, base - hh); x.quadraticCurveTo(cx + ww * 0.08, base - hh * 0.5, cx + ww / 2, base + 2); x.stroke();
      }
      x.restore(); x.fillStyle = f;
    }
  }
  function hills(x, R, base, amp, f) {
    const p1 = R() * TAU, p2 = R() * TAU;
    x.beginPath(); x.moveTo(-OX, 1160);
    for (let px = -OX; px <= W + OX; px += 24) x.lineTo(px, base - amp * (0.55 + 0.3 * Math.sin(px * f + p1) + 0.15 * Math.sin(px * f * 2.7 + p2)));
    x.lineTo(W + OX, 1160); x.closePath(); x.fill();
  }
  function terraces(x, R, base, amp, f, col) {
    hills(x, R, base, amp, f);
    x.save(); x.globalCompositeOperation = 'source-atop'; x.strokeStyle = col; x.lineWidth = 3;
    for (let k = 1; k < 7; k++) { const y = base - amp * 0.9 + k * 34; x.beginPath(); for (let px = -OX; px <= W + OX; px += 30) { const yy = y + 10 * Math.sin(px * 0.004 + k); px === -OX ? x.moveTo(px, yy) : x.lineTo(px, yy); } x.stroke(); }
    x.restore();
  }
  function dunes(x, R, base, amp) {
    const p = R() * TAU; x.beginPath(); x.moveTo(-OX, 1160);
    for (let px = -OX; px <= W + OX; px += 20) { const s = Math.sin(px * 0.0032 + p); x.lineTo(px, base - amp * (0.5 + 0.5 * Math.sign(s) * Math.pow(Math.abs(s), 0.6))); }
    x.lineTo(W + OX, 1160); x.closePath(); x.fill();
  }
  // Hui-style houses: white-wall rows with stepped "horse-head" gables
  function houses(x, R, base, wins, li, xs = -OX, xe = W + OX, hmin = 70, hmax = 150) {
    x.fillRect(xs, base, xe - xs, 1160 - base);
    for (let px = xs; px < xe;) {
      const w = 110 + R() * 130, h = hmin + R() * (hmax - hmin), top = base - h;
      x.fillRect(px, top, w, h + 2);
      const st = 18; // stepped gables at both ends
      x.fillRect(px - 6, top - st, 34, st + 2); x.fillRect(px + w - 28, top - st, 34, st + 2);
      x.fillRect(px - 2, top - st * 2, 20, st + 2); x.fillRect(px + w - 18, top - st * 2, 20, st + 2);
      x.fillRect(px + 20, top - 10, w - 40, 12);
      const nw = w > 170 ? 2 : 1;
      for (let k = 0; k < nw; k++) wins.push({ x: px + w * (k + 1) / (nw + 1) - 13, y: base - h * 0.62, w: 26, h: 30, li, kind: 'win' });
      px += w + 10 + R() * 50;
    }
  }
  function towers(x, R, base, wins, li, hmin, hmax, dense) {
    x.fillRect(-OX, base, LW, 1160 - base);
    for (let px = -OX + 20; px < W + OX;) {
      const w = 90 + R() * 110, h = hmin + R() * (hmax - hmin), top = base - h;
      x.fillRect(px, top, w, h + 2); x.fillRect(px + w * 0.2, top - 26, w * 0.6, 28); x.fillRect(px + w * 0.42, top - 70, w * 0.16, 46);
      if (wins) {
        const cols = Math.max(2, Math.floor(w / 34)), rows = Math.floor((h - 40) / 46);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (R() < dense) wins.push({ x: px + 12 + c * ((w - 24) / cols) + 4, y: top + 24 + r * 46, w: 14, h: 22, li, kind: 'win' });
      }
      px += w + 14 + R() * 40;
    }
  }
  function eaves(x, R, base, wins, li, hmin, hmax) {
    x.fillRect(-OX, base, LW, 1160 - base);
    for (let px = -OX + 10; px < W + OX;) {
      const w = 150 + R() * 120, h = hmin + R() * (hmax - hmin), top = base - h, tiers = R() < 0.4 ? 2 : 1;
      x.fillRect(px + 14, top, w - 28, h + 2);
      let ty = top;
      for (let k = 0; k < tiers; k++) {
        const ow = w * (1 - k * 0.28), ox = px + (w - ow) / 2;
        x.beginPath(); x.moveTo(ox - 24, ty - 4); x.quadraticCurveTo(ox + ow * 0.25, ty - 2, ox + ow * 0.3, ty - 34); x.lineTo(ox + ow * 0.7, ty - 34);
        x.quadraticCurveTo(ox + ow * 0.75, ty - 2, ox + ow + 24, ty - 4); x.lineTo(ox + ow + 24, ty + 6); x.lineTo(ox - 24, ty + 6); x.closePath(); x.fill();
        if (k + 1 < tiers) { x.fillRect(ox + ow * 0.28, ty - 80, ow * 0.44, 50); ty -= 70; }
      }
      const nw = Math.floor((w - 40) / 60);
      for (let k = 0; k < nw; k++) wins.push({ x: px + 30 + k * 60, y: top + h * 0.3, w: 30, h: 38, li, kind: 'win' });
      px += w + 30 + R() * 60;
    }
  }
  function tents(x, R, base, wins, li) {
    x.fillRect(-OX, base, LW, 1160 - base);
    for (let px = -OX + 40; px < W + OX;) {
      const w = 120 + R() * 110, h = 70 + R() * 70;
      x.beginPath(); x.moveTo(px, base + 2); x.lineTo(px + w * 0.5, base - h); x.lineTo(px + w, base + 2); x.closePath(); x.fill();
      x.fillRect(px + w * 0.5 - 2, base - h - 22, 4, 24);
      wins.push({ x: px + w * 0.5 - 10, y: base - h * 0.42, w: 20, h: h * 0.42, li, kind: 'win' });
      if (R() < 0.6) wins.push({ x: px + w + 26, y: base - 18, w: 22, h: 18, li, kind: 'fire' });
      px += w + 60 + R() * 90;
    }
  }
  function pines(x, R, base, hmin, hmax, gap, xs = -OX, xe = W + OX) {
    x.fillRect(xs, base, xe - xs, 1160 - base);
    for (let px = xs; px < xe; px += gap * (0.6 + R() * 0.8)) {
      const h = hmin + R() * (hmax - hmin), w = h * 0.42;
      x.fillRect(px - 5, base - h * 0.2, 10, h * 0.2 + 2);
      for (let k = 0; k < 3; k++) { const ty = base - h * (0.18 + k * 0.27); const ww = w * (1 - k * 0.24); x.beginPath(); x.moveTo(px - ww / 2, ty); x.lineTo(px, ty - h * 0.42); x.lineTo(px + ww / 2, ty); x.closePath(); x.fill(); }
    }
  }
  function cabins(x, R, base, wins, li, xs, xe) {
    for (let px = xs; px < xe; px += 260 + R() * 220) {
      const w = 110 + R() * 50, h = 60 + R() * 20;
      x.fillRect(px, base - h, w, h + 2); x.beginPath(); x.moveTo(px - 16, base - h); x.lineTo(px + w / 2, base - h - 56); x.lineTo(px + w + 16, base - h); x.closePath(); x.fill();
      wins.push({ x: px + w * 0.3, y: base - h * 0.7, w: 24, h: 26, li, kind: 'win' });
    }
  }
  function tree(x, R, cx, base, s, wins, li) {
    x.beginPath(); x.moveTo(cx - 22 * s, base); x.lineTo(cx - 10 * s, base - 260 * s); x.lineTo(cx + 10 * s, base - 260 * s); x.lineTo(cx + 22 * s, base); x.fill();
    const blobs = [[0, -330, 150], [-110, -280, 110], [110, -290, 120], [-60, -420, 110], [70, -430, 100], [-160, -360, 80], [170, -380, 80]];
    for (const [dx, dy, r] of blobs) { x.beginPath(); x.arc(cx + dx * s, base + dy * s, r * s, 0, TAU); x.fill(); }
    for (let i = 0; i < 46; i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * 190 * s, px = cx + Math.cos(a) * rr * 1.1, py = base - 350 * s + Math.sin(a) * rr * 0.75;
      wins.push({ x: px, y: py, w: 10 * s + R() * 6, h: 0, li, kind: 'leaf' });
    }
  }
  function ground(x, R, base, amp) {
    const p = R() * TAU; x.beginPath(); x.moveTo(-OX, 1160);
    for (let px = -OX; px <= W + OX; px += 30) x.lineTo(px, base - amp * (0.5 + 0.5 * Math.sin(px * 0.006 + p)));
    x.lineTo(W + OX, 1160); x.closePath(); x.fill();
  }
  function reeds(x, R, base, xs, xe) {
    for (let px = xs; px < xe; px += 9 + R() * 12) { const h = 40 + R() * 120, b = (R() - 0.5) * 30; x.beginPath(); x.moveTo(px - 3, base + 4); x.quadraticCurveTo(px + b * 0.3, base - h * 0.5, px + b, base - h); x.quadraticCurveTo(px + b * 0.3 + 4, base - h * 0.5, px + 3, base + 4); x.fill(); }
  }
  function cloudSprite(col, s) {
    return mk(300 * s + 60, 120 * s + 60, (x) => {
      const S = mk(300 * s + 60, 120 * s + 60, (y) => {
        y.fillStyle = col; y.translate(30, 30);
        for (const [cx, cy, r] of [[70, 70, 42], [130, 52, 52], [195, 66, 40], [245, 82, 26], [40, 88, 22]]) { y.beginPath(); y.arc(cx * s, cy * s, r * s, 0, TAU); y.fill(); }
        y.fillRect(20 * s, 80 * s, 250 * s, 26 * s);
        y.globalCompositeOperation = 'destination-out'; y.lineWidth = 4 * s; y.lineCap = 'round';
        for (const [cx, cy, r] of [[130, 58, 30], [70, 74, 22]]) { y.beginPath(); y.arc(cx * s, cy * s, r * s, Math.PI * 0.9, Math.PI * 2.6); y.stroke(); y.beginPath(); y.arc(cx * s + r * s * 0.3, cy * s, r * s * 0.55, Math.PI * 1.1, Math.PI * 2.4); y.stroke(); }
        y.beginPath(); y.moveTo(30 * s, 96 * s); y.lineTo(262 * s, 96 * s); y.stroke();
      });
      x.drawImage(withShadow(S, finish(S, { rimW: 2 }), { shB: 8, shA: 0.4 }), 0, 0);
    });
  }

  // ---------------- scenes (ladders) ----------------
  const SCN = {
    night: { sky: ['#0a1330', '#1e3270'], col: ['#6a86c2', '#3f5a92', '#2a3a6e', '#0e1532'], light: '#ffb862', src: { x: 1420, y: 230, r: 100, kind: 'moon' }, stars: 1, water: 1, seed: 3,
      draw: [(x, R) => peaks(x, R, 800, 10, 260, 470, '#86a0d4'), (x, R) => hills(x, R, 880, 110, 0.003), (x, R, w) => houses(x, R, 958, w, 3, 420, W + OX), (x, R, w) => { ground(x, R, 990, 10); tree(x, R, 150, 1000, 1.05, w, 4); }] },
    city: { sky: ['#06191b', '#16443f'], col: ['#5f9a92', '#3a6e68', '#22433f', '#081414'], light: '#ffc070', src: { x: 520, y: 210, r: 70, kind: 'moon' }, stars: 1, seed: 8,
      draw: [(x, R) => towers(x, R, 800, null, 1, 100, 260, 0), (x, R, w) => towers(x, R, 880, w, 2, 120, 330, 0.35), (x, R, w) => towers(x, R, 965, w, 3, 90, 230, 0.5), (x, R) => { ground(x, R, 1000, 12); reeds(x, R, 1000, -OX, 260); reeds(x, R, 1000, 1700, W + OX); }] },
    dusk: { sky: ['#f6d49c', '#e49a62'], col: ['#c07850', '#8a4a30', '#6a3020', '#1e0e08'], light: '#ffd080', src: { x: 1280, y: 600, r: 150, kind: 'sun' }, seed: 5,
      draw: [(x, R) => dunes(x, R, 800, 160), (x, R) => dunes(x, R, 890, 120), (x, R, w) => tents(x, R, 960, w, 3), (x, R) => { ground(x, R, 1000, 16); reeds(x, R, 1000, -OX, 200); }] },
    festival: { sky: ['#0d0826', '#2a1a58'], col: ['#7a6ab0', '#4a3c80', '#2c2258', '#0b0718'], light: '#ffb050', src: { x: 1450, y: 250, r: 120, kind: 'moon' }, stars: 1, lanterns: 1, seed: 11,
      draw: [(x, R) => peaks(x, R, 800, 7, 160, 300, '#8f80c4'), (x, R) => hills(x, R, 880, 90, 0.004), (x, R, w) => eaves(x, R, 958, w, 3, 90, 170), (x, R) => ground(x, R, 1000, 10)] },
    harbor: { sky: ['#04121e', '#123652'], col: ['#5c8fb0', '#3a6688', '#1d3a56', '#06101a'], light: '#ffb862', src: { x: 500, y: 240, r: 115, kind: 'moon' }, stars: 1, lanterns: 1, water: 1, seed: 17,
      draw: [(x, R) => peaks(x, R, 780, 6, 200, 380, '#7aa6c4'), (x, R, w) => houses(x, R, 880, w, 2, -OX, W + OX, 50, 110), (x, R, w) => eaves(x, R, 958, w, 3, 100, 190), (x, R) => ground(x, R, 995, 8)] },
    valley: { sky: ['#0b1d14', '#214a32'], col: ['#7aa880', '#4a7a58', '#2e5440', '#0a1810'], light: '#ffc070', src: { x: 720, y: 220, r: 90, kind: 'moon' }, stars: 1, water: 1, seed: 23,
      draw: [(x, R) => peaks(x, R, 760, 8, 240, 440, '#92bc98'), (x, R) => terraces(x, R, 890, 130, 0.0028, '#5c8c6a'), (x, R, w) => houses(x, R, 958, w, 3, -OX, 1300), (x, R) => { ground(x, R, 992, 8); reeds(x, R, 995, 1500, W + OX); }] },
    forest: { sky: ['#f4dfb4', '#dcae72'], col: ['#c9a678', '#8c6a4a', '#5a4030', '#120c08'], light: '#ffc878', src: { x: 1480, y: 280, r: 90, kind: 'sun' }, seed: 29,
      draw: [(x, R) => pines(x, R, 800, 140, 230, 70), (x, R) => pines(x, R, 880, 170, 280, 95), (x, R, w) => { pines(x, R, 960, 200, 320, 160); cabins(x, R, 962, w, 3, 120, W); }, (x, R) => { ground(x, R, 1000, 12); pines(x, R, 1010, 520, 700, 130, -OX, 170); pines(x, R, 1010, 480, 660, 130, 1790, W + OX); }] },
    dawn: { sky: ['#f7dcbc', '#eaa88c'], col: ['#d29a8e', '#a0606a', '#6e3a4e', '#200c16'], light: '#ffd890', src: { x: 1250, y: 560, r: 130, kind: 'sun' }, water: 1, seed: 37,
      draw: [(x, R) => peaks(x, R, 790, 8, 200, 380, '#dfb0a4'), (x, R) => hills(x, R, 880, 100, 0.0035), (x, R, w) => houses(x, R, 958, w, 3, -OX, 1500), (x, R, w) => { ground(x, R, 990, 10); tree(x, R, 1780, 1000, 1.0, w, 4); }] },
  };
  const PAR = [0.12, 0.32, 0.52, 0.74, 1.0];
  const TRANS = [0, 0.8, 0.34, 0.13, 0.04];
  const DARK = [0, 0.12, 0.38, 0.55, 0];   // mid and near sheets one step darker than their swatch
  const SHIFT = [0, 40, 55, 65, 72];       // raise the stack so the near-black front sheet is ~150 px tall
  const Y0 = [0, 280, 460, 560, 220];
  const BLUR = [0, 1.2, 0, 0, 2.2];
  const Y1 = [900, 950, 1020, 1070, H + OY]; // each sheet stops where the next one fully covers it
  const CACHE = new Map();
  function firstRow(cv) { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, w = cv.width; for (let y = 0; y < cv.height; y++) for (let x = 3; x < w * 4; x += 16) if (d[y * w * 4 + x] > 3) return Math.max(0, y - 2); return 0; }
  const VIG = mk(W, H, (x) => M.vignette(x, W, H, 0.42, '10,6,4'));
  function scene(id) {
    if (CACHE.has(id)) { const s = CACHE.get(id); CACHE.delete(id); CACHE.set(id, s); return s; }
    const d = SCN[id], R = M.rng(d.seed * 97 + 1), wins = [], L = [];
    // sky: gradient + backlight glow + stars, half resolution
    const sky = mk(LW / 2, (H + 2 * OY) / 2, (x, w, h) => {
      x.scale(0.5, 0.5); x.translate(OX, OY);
      const gr = x.createLinearGradient(0, -OY, 0, 1000); gr.addColorStop(0, d.sky[0]); gr.addColorStop(1, d.sky[1]);
      x.fillStyle = gr; x.fillRect(-OX, -OY, LW, H + 2 * OY);
      if (d.stars) for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,246,220,${0.2 + R() * 0.55})`; x.beginPath(); x.arc(-OX + R() * LW, -OY + R() * 760, 1 + R() * R() * 2.6, 0, TAU); x.fill(); }
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'overlay'; x.fillStyle = x.createPattern(FIBRE, 'repeat'); x.fillRect(0, 0, w, h);
    });
    const skyGlow = mk(LW / 4, (H + 2 * OY) / 4, (x, w, h) => {
      const sx = (d.src.x + OX) / 4, sy = (d.src.y + OY) / 4, A = rgb(d.light);
      const gr = x.createRadialGradient(sx, sy, 0, sx, sy, 260); gr.addColorStop(0, `rgba(${A},0.55)`); gr.addColorStop(0.4, `rgba(${A},0.2)`); gr.addColorStop(1, `rgba(${A},0)`);
      x.fillStyle = gr; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(MOTTLE, 0, 0, w, h);
    });
    for (let k = 0; k < 4; k++) {
      const li = k + 1, y0 = Y0[li], ch = Y1[li] - y0, col = d.col[k];
      const base = li === 4 ? mix(col, '#000000', 0.25) : mix(col, '#000000', DARK[li]);
      const w0 = wins.length;
      const S0 = mk(LW, ch, (x) => { x.translate(OX, -y0 - SHIFT[li]); x.fillStyle = base; d.draw[k](x, R, wins); });
      for (let j = w0; j < wins.length; j++) wins[j].y -= SHIFT[li];
      const S = rough(S0, 1.4, d.seed + li * 7);
      const Q = finish(S, { rim: mix(d.light, '#ffffff', 0.3), rimA: li === 4 ? 0.45 : 0.75, rimW: li === 4 ? 2 : 3, pulp: [0, 0.9, 0.7, 0.45, 0.25][li], pulpS: 1.4 });
      const F = withShadow(S, Q, { blur: BLUR[li], shB: 10 + li * 3, shA: 0.35 + li * 0.05 });
      const A = rgb(mix(col, d.light, li === 1 ? 0.6 : 0.45)), tr = TRANS[li];
      const G = tr > 0.03 ? mk(LW / 2, ch / 2, (x, w, h) => {
        const sx = (d.src.x + OX) / 2, sy = (d.src.y - y0) / 2;
        const gr = x.createRadialGradient(sx, sy, 0, sx, sy, 560); gr.addColorStop(0, `rgba(${A},${tr})`); gr.addColorStop(0.45, `rgba(${A},${tr * 0.45})`); gr.addColorStop(1, `rgba(${A},${tr * 0.12})`);
        x.fillStyle = gr; x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = 'destination-in'; x.fillStyle = x.createPattern(MOTTLE, 'repeat'); x.fillRect(0, 0, w, h);
        x.drawImage(S, 0, 0, w, h);
      }) : null;
      const FL = G ? mk(LW, ch, (x) => { x.drawImage(F, 0, 0); x.globalCompositeOperation = 'lighter'; x.drawImage(G, 0, 0, LW, ch); }) : F;
      const top = firstRow(F), sub = (cv) => mk(LW, ch - top, (x) => x.drawImage(cv, 0, -top));
      L.push({ F: sub(F), G, FL: G ? sub(FL) : sub(F), y0: y0 + top, gy: y0, gh: ch, li });
    }
    const clouds = [0, 1, 2].map((i) => cloudSprite(mix(d.col[0], d.sky[1], 0.35), 0.8 + R() * 0.5));
    const cpos = [[240 + R() * 300, 120 + R() * 120], [900 + R() * 300, 90 + R() * 80], [1600 + R() * 250, 150 + R() * 140]];
    // window order: a seeded shuffle, so lights come on scattered across the street
    const ord = wins.map((_, i) => i); for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    ord.forEach((o, i) => { wins[o].ord = i; });
    const skyF = mk(LW, OY + Y1[0], (x) => { x.drawImage(sky, 0, 0, LW, H + 2 * OY); pulpOn(x, x.canvas, 0.35, 1.6); x.globalCompositeOperation = 'lighter'; x.drawImage(skyGlow, 0, 0, LW, H + 2 * OY); });
    const s = { id, d, sky: skyF, skyGlow, L, wins, clouds, cpos };
    CACHE.set(id, s); if (CACHE.size > 4) CACHE.delete(CACHE.keys().next().value);
    return s;
  }
  // light sources and lanterns
  const SPR = {};
  function srcSprite(d) {
    const k = d.src.kind + d.src.r + d.light; if (SPR[k]) return SPR[k];
    const r = d.src.r, s = r * 7;
    return (SPR[k] = mk(s, s, (x) => {
      const c = s / 2, A = rgb(d.light);
      const hg = x.createRadialGradient(c, c, r * 0.9, c, c, c); hg.addColorStop(0, `rgba(${A},0.55)`); hg.addColorStop(0.3, `rgba(${A},0.16)`); hg.addColorStop(1, `rgba(${A},0)`);
      x.fillStyle = hg; x.fillRect(0, 0, s, s);
      const gr = x.createRadialGradient(c - r * 0.2, c - r * 0.25, 0, c, c, r);
      if (d.src.kind === 'moon') { gr.addColorStop(0, '#fffaf0'); gr.addColorStop(0.75, '#fff0cf'); gr.addColorStop(1, '#f7dca4'); }
      else { gr.addColorStop(0, '#fffbe8'); gr.addColorStop(0.7, mix(d.light, '#ffffff', 0.45)); gr.addColorStop(1, d.light); }
      x.fillStyle = gr; x.beginPath(); x.arc(c, c, r, 0, TAU); x.fill();
      if (d.src.kind === 'moon') {
        x.globalCompositeOperation = 'source-atop';
        for (const [px, py, rr, a] of [[-0.3, 0.25, 0.32, 0.1], [0.2, 0.35, 0.22, 0.08], [0.28, -0.1, 0.3, 0.09], [-0.15, -0.35, 0.25, 0.07]]) {
          const q = x.createRadialGradient(c + px * r, c + py * r, 0, c + px * r, c + py * r, rr * r); q.addColorStop(0, `rgba(190,150,100,${a})`); q.addColorStop(1, 'rgba(190,150,100,0)');
          x.fillStyle = q; x.fillRect(0, 0, s, s);
        }
      }
    }));
  }
  const GLOW = mk(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,110,0.9)'); gr.addColorStop(0.35, 'rgba(255,170,90,0.3)'); gr.addColorStop(1, 'rgba(255,160,80,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
  const LANT = mk(140, 170, (x) => {
    const S = mk(140, 170, (y) => { y.fillStyle = '#000'; y.beginPath(); y.ellipse(70, 88, 50, 58, 0, 0, TAU); y.fill(); });
    const gr = x.createRadialGradient(62, 80, 4, 70, 88, 60); gr.addColorStop(0, '#fff2c8'); gr.addColorStop(0.5, '#ffc062'); gr.addColorStop(1, '#e07a2c');
    x.fillStyle = gr; x.beginPath(); x.ellipse(70, 88, 50, 58, 0, 0, TAU); x.fill();
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = x.createPattern(MOTTLE, 'repeat'); x.globalAlpha = 0.25; x.fillRect(0, 0, 140, 170); x.globalAlpha = 1;
    x.strokeStyle = 'rgba(120,40,10,0.55)'; x.lineWidth = 2.4;
    for (const k of [-0.62, -0.25, 0.25, 0.62]) { x.beginPath(); x.ellipse(70, 88, Math.abs(50 * k), 58, 0, 0, TAU); x.stroke(); }
    x.globalCompositeOperation = 'source-over'; x.fillStyle = '#1a0e0a';
    x.fillRect(48, 26, 44, 10); x.fillRect(48, 140, 44, 10); x.fillRect(67, 150, 6, 18);
    void S;
  });
  const LPOS = [[150, 90], [310, 150], [1610, 130], [1770, 80]];
  const LPOS_END = [[120, 30], [1800, 30]]; // end card: lanterns pulled out to the box walls, clear of the title strip

  // ---------------- schedule: places and camera ----------------
  // A new place at every change of section (a section shorter than 8 s, e.g. a one-line call, stays in the current place),
  // a long lyric cue (> 25 s) turns another lamp on at its middle line, and the end card returns to the first place, all lit.
  // A film without sections (narration, explainer) changes place at its title / fact cues instead.
  const ORDER = ['night', 'city', 'dusk', 'festival', 'valley', 'city', 'forest', 'harbor', 'dawn'];
  const CTA = CUES.find((c) => c.type === 'cta');
  const SCH = (() => {
    const tEnd = CTA && CTA.t0 > 4 ? CTA.t0 : TL.duration;
    let marks = [], prev = null, first = true;
    for (const c of CUES) {
      if (c.type !== 'lyric' || c.t0 >= tEnd - 2) continue;
      const sec = c.section || '', long = c.t1 - c.t0 >= 8;
      if (!first && long && sec !== prev) marks.push(c.t0);
      if (first || long) prev = sec;
      first = false;
      const L = c.lines || [];
      if (c.t1 - c.t0 > 25 && L.length >= 3) marks.push(L[Math.ceil(L.length / 2)].t0);
    }
    if (marks.length < 2) for (const c of CUES) if (/^(title|fact|facts)$/.test(c.type) && c.t0 > 2) marks.push(c.t0);
    marks.sort((a, b) => a - b);
    const out = [{ t: 0, id: 'night' }];
    for (const m of marks) {
      const t = m - 0.35;
      if (t - out[out.length - 1].t < 3.5 || tEnd - t < 2.5) continue;
      const n = out.length;
      out.push({ t, id: n < ORDER.length ? ORDER[n] : ORDER[1 + (n - 1) % (ORDER.length - 1)] });
    }
    if (tEnd < TL.duration) out.push({ t: tEnd - 0.35, id: 'night', all: 1 });
    return out;
  })();
  SCH.forEach((e, i) => { e.t1 = SCH[i + 1] ? SCH[i + 1].t : TL.duration; e.b0 = beatsFrom(e.t + 0.9); });
  const CHORUS = (t) => CUES.some((c) => c.type === 'lyric' && c.hero && c.section === 'chorus' && t >= c.t0 && t < c.t1);
  function cam(e, t, c) {
    const u = M.clamp((t - e.t) / (e.t1 - e.t)), q = M.ease.inOutSine(u);
    let x = 0, y = 0, z = 0;
    const id = e.id;
    if (id === 'night') { if (e.all) z = 0.05 * (1 - M.ease.outQuint(u)); else x = -80 + 160 * q; }
    else if (id === 'city') z = 0.05 * q;
    else if (id === 'dusk') x = 90 - 180 * q;
    else if (id === 'festival' || id === 'harbor') { z = 0.03 * q; x = id === 'harbor' ? -40 : 0; }
    else if (id === 'valley') x = -130 + 260 * q;
    else if (id === 'forest') y = 50 - 100 * q;
    else if (id === 'dawn') z = 0.06 * (1 - q);
    if (CHORUS(t)) z += 0.014 * c.down;
    x += M.noise(t * 0.45, 3) * 3; y += M.noise(t * 0.4, 7) * 2;
    return { x, y, z };
  }
  function layerT(g, cm, par) { const s = 1 + cm.z * par * 1.6; if (s < 1.0005) { g.translate(Math.round(-cm.x * par), Math.round(-cm.y * par)); return; } g.translate(CX, 600); g.scale(s, s); g.translate(-CX - cm.x * par, -600 - cm.y * par); }

  function drawScene(g, e, t, c, alpha) {
    const s = scene(e.id), d = s.d, cm = cam(e, t, c), first = e.t === 0;
    const lit = (k) => (first ? 1 : 0.45 + 0.55 * M.e(t - (e.t + 0.1 + 0.3 * k), 0, 0.45, M.ease.inOutSine));
    const fl = flick(t), chorus = CHORUS(t), boost = chorus ? 0.22 * c.down : 0;
    g.save(); g.globalAlpha = alpha;
    // sky
    g.save(); layerT(g, cm, PAR[0]); g.imageSmoothingEnabled = false; g.drawImage(s.sky, -OX, -OY); g.imageSmoothingEnabled = true;
    g.restore();
    // light source
    g.save(); layerT(g, cm, PAR[0] + 0.04);
    const sp = srcSprite(d), sy = d.src.y - (e.id === 'dawn' ? 120 * M.ease.outQuint(M.clamp((t - e.t) / 14)) : 0);
    const ss = 1 + boost * 0.15;
    g.globalAlpha = alpha * (0.35 + 0.65 * lit(0)); g.drawImage(sp, d.src.x - sp.width * ss / 2, sy - sp.height * ss / 2, sp.width * ss, sp.height * ss);
    // downbeat bloom: the source's own halo, added once more (small area, cheap)
    if (boost > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha * boost * 1.6; const bs = ss * 1.25; g.drawImage(sp, d.src.x - sp.width * bs / 2, sy - sp.height * bs / 2, sp.width * bs, sp.height * bs); }
    g.restore();
    // clouds drift like slid sheets
    g.save(); layerT(g, cm, 0.22);
    s.clouds.forEach((cv, i) => { const [px, py] = s.cpos[i]; g.drawImage(cv, px + (t - e.t) * (5 + i * 2) * (i % 2 ? -1 : 1), py); });
    g.restore();
    for (const l of s.L) {
      g.save(); layerT(g, cm, PAR[l.li]);
      const lk = lit(l.li);
      g.imageSmoothingEnabled = false;
      if (lk >= 0.999 || !l.G) g.drawImage(l.FL, -OX, l.y0);
      else { g.drawImage(l.F, -OX, l.y0); }
      g.imageSmoothingEnabled = true;
      if (l.G && lk < 0.999) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha * M.clamp(lk, 0, 1); g.drawImage(l.G, -OX, l.gy, LW, l.gh); g.globalCompositeOperation = 'source-over'; g.globalAlpha = alpha; }
      if (l.li === 4 && d.water) water(g, d, t, lit(0));
      drawWins(g, s, e, t, l.li, alpha, fl, boost);
      g.restore();
    }
    if (d.lanterns || e.all) lanterns(g, cm, t, c, alpha, chorus, e);
    g.restore();
  }
  function water(g, d, t, lit) {
    // moon reflection on the dark water sheet: broken light strips, drifting
    g.save(); g.globalCompositeOperation = 'lighter';
    const A = rgb(d.light), x0 = d.src.x;
    for (let i = 0; i < 9; i++) {
      const y = 945 + i * 10, w = (70 - i * 4) * (0.6 + 0.4 * (M.noise(t * 0.9 + i * 3.1, 5) * 0.5 + 0.5));
      const dx = M.noise(t * 0.6 + i, 9) * 14;
      g.fillStyle = `rgba(${A},${(0.55 - i * 0.04) * lit})`; g.fillRect(x0 - w / 2 + dx, y, w, 3.5);
    }
    g.restore();
  }
  function drawWins(g, s, e, t, li, alpha, fl, boost) {
    const ws = s.wins; if (!ws.length) return;
    const b = B(), N = ws.length, k = Math.max(1, Math.ceil(N / 24));
    const onAt = (w) => {
      if (e.all) return -1;
      if (e.t === 0 && w.ord < N * 0.55) return -1;
      const i = e.b0 + Math.floor(w.ord / k); return i < b.length ? b[i] - 0.04 : b.length ? 1e9 : e.t + 0.9 + 0.5 * Math.floor(w.ord / k);
    };
    g.save();
    const offP = new Path2D(), onP = new Path2D(), glow = [];
    for (const w of ws) {
      if (w.li !== li) continue;
      const ta = onAt(w), on = t >= ta;
      if (w.kind === 'leaf') { const r = w.w / 2; const p = on ? onP : offP; p.moveTo(w.x, w.y - r); p.lineTo(w.x + r, w.y); p.lineTo(w.x, w.y + r); p.lineTo(w.x - r, w.y); p.closePath(); if (on) glow.push([w.x, w.y, r * 3, ta]); continue; }
      if (w.kind === 'fire') { (on ? onP : offP).ellipse(w.x + w.w / 2, w.y + w.h / 2, w.w / 2, w.h / 2, 0, 0, TAU); if (on) glow.push([w.x + w.w / 2, w.y + w.h / 2, w.w * 2.4, ta]); continue; }
      (on ? onP : offP).rect(w.x, w.y, w.w, w.h);
      if (on && w.w >= 20) glow.push([w.x + w.w / 2, w.y + w.h / 2, w.w * 1.8, ta]);
    }
    g.fillStyle = 'rgba(8,6,14,0.75)'; g.fill(offP);
    g.fillStyle = mix(s.d.light, '#ffffff', 0.25); g.fill(onP);
    g.globalCompositeOperation = 'lighter';
    for (const [x, y, r, ta] of glow) { const fsh = Math.exp(-Math.max(0, t - ta) * 5); g.globalAlpha = alpha * M.clamp((0.45 + 0.5 * fsh + boost) * fl, 0, 1); g.drawImage(GLOW, x - r, y - r, 2 * r, 2 * r); }
    g.restore();
  }
  function lanterns(g, cm, t, c, alpha, chorus, e) {
    const D = M.A.downbeats, di = M.lastOf(D, t), dlt = di >= 0 ? t - D[di] : 9;
    g.save(); layerT(g, cm, 0.9);
    (e.all ? LPOS_END : LPOS).forEach(([lx, len], i) => {
      const amp = chorus ? 0.13 : 0.05, dir = (di + i) % 2 ? 1 : -1;
      const ang = dir * amp * Math.exp(-2.6 * dlt) * Math.sin(TAU * 1.15 * dlt) + 0.01 * Math.sin(t * 0.7 + i);
      g.save(); g.translate(lx, -10); g.rotate(ang);
      g.strokeStyle = '#120a10'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len + 18); g.stroke();
      const on = e.all || e.t === 0 ? 1 : M.e(t - (e.t + 1.2 + i * 0.35), 0, 0.3);
      g.globalAlpha = alpha * (0.35 + 0.65 * on); g.drawImage(LANT, -70, len, 140, 170);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha * on * M.clamp(0.5 * flick(t, i) + (chorus ? 0.35 * c.beat : 0), 0, 1);
      g.drawImage(GLOW, -150, len - 60, 300, 300);
      g.restore();
    });
    g.restore();
  }

  // ---------------- paper strips: text cut through dark card ----------------
  const SC = new Map();
  const tones = {
    lit: ['#fff4da', '#ffc46e', 'rgba(255,180,90,1)'], red: ['#ffa688', '#ff5236', 'rgba(255,80,50,1)'], cream: ['#fff6e6', '#ffe2b8', 'rgba(255,200,150,1)'],
  };
  // spec: {w, h, items:[{str,x,y,size,family,weight,style,tr,tone}], col, notch, dots, seal}
  function strip(key, build) {
    if (SC.has(key)) return SC.get(key);
    const sp = build(), P = 56, cw = sp.w + 2 * P, ch = sp.h + 2 * P, col = sp.col || STRIP, n = sp.notch ?? 26;
    const S = rough(mk(cw, ch, (x) => {
      x.fillStyle = col; x.beginPath();
      x.moveTo(P, P); x.lineTo(P + sp.w, P); x.lineTo(P + sp.w - n, P + sp.h / 2); x.lineTo(P + sp.w, P + sp.h); x.lineTo(P, P + sp.h); x.lineTo(P + n, P + sp.h / 2); x.closePath(); x.fill();
    }), 1.0, 3);
    const Q = finish(S, { rimW: 3, shW: 8, rimA: 0.8 });
    const ff = (it) => ({ size: it.size, family: it.family, weight: it.weight || 700, style: it.style || 'normal', tracking: it.tr || 0 });
    const dimCol = col === STRIP ? '#6a5a58' : mix(col, '#000000', 0.45);
    const cv = withShadow(S, mk(cw, ch, (x) => {
      x.drawImage(Q, 0, 0);
      for (const it of sp.items) M.text(x, it.str, P + it.x, P + it.y, { ...ff(it), color: dimCol });
      if (sp.dots !== false) { x.fillStyle = dimCol; for (let px = P + n + 30; px < P + sp.w - n - 24; px += 28) { for (const py of [P + 14, P + sp.h - 14]) { x.beginPath(); x.arc(px, py, 2.6, 0, TAU); x.fill(); } } }
    }), { shB: 16, shA: 0.55, shX: 6, shY: 12 });
    const lit = mk(cw, ch, (x) => {
      for (const it of sp.items) {
        const tn = tones[it.tone || 'lit'], gr = x.createLinearGradient(0, P + it.y - it.size * 0.75, 0, P + it.y + it.size * 0.1);
        gr.addColorStop(0, tn[0]); gr.addColorStop(1, tn[1]);
        M.text(x, it.str, P + it.x, P + it.y, { ...ff(it), color: gr });
        // the hole's own top edge throws a thin shadow onto the vellum
        const T = mk(cw, ch, (y) => { M.text(y, it.str, P + it.x, P + it.y, { ...ff(it), color: '#3a1e10' }); y.globalCompositeOperation = 'destination-out'; M.text(y, it.str, P + it.x, P + it.y + Math.max(3, it.size * 0.035), { ...ff(it), color: '#000' }); });
        x.globalAlpha = 0.6; x.drawImage(T, 0, 0); x.globalAlpha = 1;
      }
      if (sp.dots !== false) { x.fillStyle = '#ffd59a'; for (let px = P + n + 30; px < P + sp.w - n - 24; px += 28) for (const py of [P + 14, P + sp.h - 14]) { x.beginPath(); x.arc(px, py, 2.6, 0, TAU); x.fill(); } }
    });
    const bloom = mk(cw / 2, ch / 2, (x) => { x.filter = 'blur(9px)'; x.drawImage(lit, 0, 0, cw / 2, ch / 2); x.filter = 'blur(3px)'; x.globalAlpha = 0.7; x.drawImage(lit, 0, 0, cw / 2, ch / 2); });
    const items = sp.items.map((it) => { const mw = M.measure(MC, it.str, ff(it)); return { ...it, bx: it.x - 8, by: it.y - it.size * 0.9, bw: mw + 16, bh: it.size * 1.2 }; });
    const r = { cv, lit, bloom, P, w: sp.w, h: sp.h, items, seal: sp.seal, n };
    SC.set(key, r); if (SC.size > 14) SC.delete(SC.keys().next().value);
    return r;
  }
  // draw a strip with its top-left at (x, y). o.grow / o.ret: 0..1 reveal from the left / retract into the right edge
  function drawStrip(g, S, x, y, o = {}) {
    const grow = o.grow ?? 1, ret = o.ret ?? 0; if (grow <= 0 || ret >= 1) return;
    const P = S.P, x0 = x - P + (S.w + P) * ret, x1 = x + S.w * grow + (grow >= 1 ? P : 0);
    g.save(); g.beginPath(); g.rect(x0 - (ret > 0 ? 0 : 0), y - P - 400, x1 - x0, S.h + 2 * P + 800); g.clip();
    if (o.strings) { g.strokeStyle = '#0c0a10'; g.lineWidth = 2.2; for (const sx of [x + 90, x + S.w - 90]) { g.beginPath(); g.moveTo(sx, -10); g.lineTo(sx, y + 8); g.stroke(); } g.strokeStyle = 'rgba(255,207,138,0.35)'; g.lineWidth = 0.8; for (const sx of [x + 89, x + S.w - 91]) { g.beginPath(); g.moveTo(sx, -10); g.lineTo(sx, y + 8); g.stroke(); } }
    g.drawImage(S.cv, x - P, y - P);
    const fl = flick(o.t || 0, 2);
    S.items.forEach((it, i) => {
      const a = o.lit ? o.lit(i) : 1; if (a <= 0) return;
      const f = o.flash ? o.flash(i) : 0;
      g.save(); g.beginPath(); g.rect(x + it.bx, y + it.by, it.bw, it.bh); g.clip();
      g.globalAlpha = Math.min(1, a); g.drawImage(S.lit, x - P, y - P);
      g.restore();
      g.save(); g.beginPath(); g.rect(x + it.bx - 6, y + it.by - 30, it.bw + 12, it.bh + 60); g.clip();
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = M.clamp(a * (0.42 + 0.7 * f) * fl, 0, 1);
      g.drawImage(S.bloom, x - P, y - P, S.w + 2 * P, S.h + 2 * P);
      g.restore();
    });
    if (o.dotsLit !== undefined && o.dotsLit > 0) { /* dots ride on the lit layer of the first item only */ }
    if (S.seal) seal(g, x + S.seal[0], y + S.seal[1], S.seal[2], o.sealP ?? 1);
    g.restore();
  }
  const SEALC = {};
  function seal(g, x, y, s, p) {
    if (p <= 0) return;
    const k = Math.round(s); if (!SEALC[k]) {
      const S = mk(s + 40, s + 40, (x2) => { x2.fillStyle = SEAL; M.rr(x2, 20, 20, s, s, s * 0.08); x2.fill(); x2.globalCompositeOperation = 'destination-out'; x2.lineWidth = s * 0.07; x2.lineCap = 'round';
        x2.beginPath(); x2.arc(20 + s * 0.42, 20 + s * 0.55, s * 0.2, Math.PI * 0.8, Math.PI * 2.5); x2.stroke(); x2.beginPath(); x2.arc(20 + s * 0.6, 20 + s * 0.5, s * 0.1, Math.PI, Math.PI * 2.6); x2.stroke();
        x2.beginPath(); x2.moveTo(20 + s * 0.2, 20 + s * 0.78); x2.lineTo(20 + s * 0.8, 20 + s * 0.78); x2.stroke(); x2.strokeRect(20 + s * 0.1, 20 + s * 0.1, s * 0.8, s * 0.8); });
      SEALC[k] = withShadow(S, finish(S, { rim: '#ff9a7a', rimW: 2 }), { shB: 8, shA: 0.5 });
    }
    const sc = 1 + 0.6 * (1 - M.ease.outQuint(p));
    g.save(); g.globalAlpha *= M.clamp(p * 3); g.translate(x + s / 2, y + s / 2); g.scale(sc, sc); g.rotate(-0.06); g.drawImage(SEALC[k], -s / 2 - 20, -s / 2 - 20); g.restore();
  }
  // a one-row strip, centred at cx
  // a one-row strip (wraps into centred rows when wider than o.maxW), or null for empty text
  function line1(key, str, o) {
    str = String(str == null ? '' : str).trim(); if (!str) return null;
    return strip(key + '|' + str, () => {
      const f = { size: o.size, family: o.family || CG, weight: o.weight || 700, style: o.style, tracking: o.tr || 0 };
      const rows = M.wrap(MC, str, o.maxW || 1500, f), ws = rows.map((r) => M.measure(MC, r, f)), mw = Math.max(...ws), padX = o.padX || 70, padY = o.padY || 26;
      const lh = o.size * (o.lh || 1.05), w = mw + 2 * padX, h = lh * rows.length + 2 * padY;
      return { w, h, col: o.col, dots: o.dots, notch: o.notch, seal: o.seal ? [w + 18, (h - o.seal) / 2, o.seal] : null,
        items: rows.map((r, i) => ({ str: r, x: padX + (mw - ws[i]) / 2, y: padY + o.size * 0.8 + i * lh, size: o.size, family: f.family, weight: f.weight, style: f.style, tr: f.tracking, tone: o.tone })) };
    });
  }
  const sH = (S, gap = 0) => (S ? S.h + gap : 0);
  // the content's own key terms: a row is red when it holds one (in a multi-row title only the last such row, where the name lands)
  const hasKey = (str) => String(str || '').split(/[\s\-–—/|]+/).some((w) => M.key(w));
  // grow-in / retract-out envelope
  const env = (lt, dur, a = 0, inD = 0.26, outD = 0.16) => ({ grow: M.e(lt, a, a + inD, M.ease.outQuint), ret: M.ease.inExpo(M.map(lt, dur - outD, dur)) });

  // ---------------- cues ----------------
  function lyricStrip(cue, li) {
    return strip('L' + cue.t0 + ':' + li, () => {
      const hero = !!cue.hero, line = cue.lines[li];
      let lay, size;
      for (const s of hero ? [168, 154, 140, 128, 118, 110] : [150, 138, 126, 116, 110]) {
        lay = M.layoutWords(MC, line.words, { size: s, family: CG, weight: 700, tracking: 0.005, maxW: 1400, lineH: 1.0, align: 'center' });
        size = s; if (lay.rows <= 2) break;
      }
      const rw = Math.max(...lay.map((w) => w.x + w.width)) - Math.min(...lay.map((w) => w.x));
      const padX = 96, padY = 30, w = rw + 2 * padX, h = lay.rows * size + 2 * padY + size * 0.12;
      return { w, h, items: lay.map((wd) => ({ str: wd.w, x: w / 2 + wd.x, y: padY + size * 0.8 + wd.y, size, family: CG, weight: 700, tr: 0.005, tone: TEAM.test(wd.w) ? 'red' : 'lit', s: wd.s })) };
    });
  }
  function lyricCue(g, cue, c) {
    const { t } = c;
    let li = -1; cue.lines.forEach((l, i) => { if (t >= l.t0 - 0.3) li = i; });
    if (li < 0) li = 0;
    const line = cue.lines[li], next = cue.lines[li + 1];
    const S = lyricStrip(cue, li);
    const start = Math.max(cue.t0, line.t0 - 0.3), end = next ? next.t0 - 0.3 : cue.t1;
    const lt = t - start, dur = end - start;
    const en = env(lt, dur, 0, 0.26, 0.16);
    const cap = capAt(t);
    const cy = cap ? 400 : 430;
    const x = CX - S.w / 2, y = cy - S.h / 2;
    drawStrip(g, S, x, y, { ...en, t, strings: true,
      lit: (i) => M.e(t - (S.items[i].s - 0.06), 0, 0.12),
      flash: (i) => { const d = t - (S.items[i].s - 0.06); return d < 0 ? 0 : Math.exp(-d * 8); } });
  }
  function titleCue(g, cue, c) {
    const { t, lt, dur } = c, first = cue.t0 === 0;
    const team = hasKey(cue.text);
    const k = line1('Tk' + cue.t0, String(cue.kicker || '').toUpperCase(), { size: 42, weight: 700, tr: 0.2, padX: 56, padY: 16, dots: false, notch: 18 });
    // title: wrap into rows
    const T = strip('Tt' + cue.t0, () => {
      let size = 150, rows;
      const txt = String(cue.text || TL.title || '');
      for (size of [150, 136, 124, 112, 100, 90]) { rows = M.wrap(MC, txt, 1450, { size, family: CG, weight: 700, tracking: 0.04 }); if (rows.length <= 2 || (size <= 112 && rows.length <= 3)) break; }
      const ws = rows.map((r) => M.measure(MC, r, { size, family: CG, weight: 700, tracking: 0.04 }));
      const w = Math.max(...ws) + 200, h = rows.length * size + 70;
      let red = -1; rows.forEach((r, i) => { if (hasKey(r)) red = i; });
      return { w, h, seal: team ? [w - 36, -40, 80] : null, items: rows.map((r, i) => ({ str: r, x: (w - ws[i]) / 2, y: 36 + size * 0.8 + i * size, size, family: CG, weight: 700, tr: 0.04, tone: i === red ? 'red' : 'lit' })) };
    });
    const sub = line1('Ts' + cue.t0, cue.sub, { size: 54, style: 'italic', weight: 600, padX: 60, padY: 14, dots: false, notch: 16 });
    const gap = 46, total = sH(k, gap) + T.h + sH(sub, gap), top = Math.max(MG + 20, 470 - total / 2), yT = top + sH(k, gap);
    const out = (d) => M.ease.inExpo(M.map(lt, dur - d, dur));
    const a0 = first ? -1 : 0;
    if (k) drawStrip(g, k, CX - k.w / 2, top, { grow: M.e(lt, a0, a0 + 0.26, M.ease.outQuint), ret: out(0.14), t, lit: () => M.e(lt, a0 + 0.2, a0 + 0.35) });
    const tl = (i) => { const ta = (first ? -1 : 0.35) + i * 0.35; return M.e(lt, ta, ta + 0.12); };
    drawStrip(g, T, CX - T.w / 2, yT, { grow: M.e(lt, a0 + 0.12, a0 + 0.42, M.ease.outQuint), ret: out(0.18), t, lit: tl,
      flash: (i) => { const d = lt - ((first ? -1 : 0.35) + i * 0.35); return d < 0 ? 0 : Math.exp(-d * 8); }, sealP: M.map(lt, first ? -1 : 1.2, first ? -0.6 : 1.6) });
    if (sub) drawStrip(g, sub, CX - sub.w / 2, yT + T.h + gap, { grow: M.e(lt, a0 + 0.5, a0 + 0.78, M.ease.outQuint), ret: out(0.16), t, lit: () => M.e(lt, a0 + 0.8, a0 + 0.95) });
  }
  // the deadline fact (seal red): the fact whose figure is the end card's date
  const DATE = String((CTA && CTA.date) || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const isDeadline = (cue) => { const b = String(cue.big || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); return !!DATE && b.length >= 3 && DATE.includes(b); };
  // a plaque slides up into the box on its stick, then its letters light one by one
  function factCue(g, cue, c) {
    const { t, lt, dur } = c;
    const red = isDeadline(cue);
    const k = line1('Fk' + cue.t0, String(cue.kicker || '').toUpperCase(), { size: 42, weight: 700, tr: 0.2, padX: 56, padY: 16, dots: false, notch: 18 });
    const BIG = strip('Fb' + cue.t0, () => {
      const f = { family: FR, weight: 600, tracking: 0.02 };
      const size = Math.min(230, M.fit(MC, String(cue.big || ''), 1300, f, 120, 230));
      const chars = [...String(cue.big || '')]; let xx = 110; const items = [];
      for (const ch of chars) { const cw = M.measure(MC, ch, { ...f, size }) + 0.02 * size; if (ch !== ' ') items.push({ str: ch, x: xx, y: 40 + size * 0.78, size, family: FR, weight: 600, tr: 0, tone: red ? 'cream' : 'lit' }); xx += cw; }
      return { w: xx + 110, h: size * 0.86 + 80, items, col: red ? SEAL : STRIP, seal: red ? [xx + 110 - 40, -46, 84] : null };
    });
    const lab = line1('Fl' + cue.t0, cue.label, { size: 56, style: 'italic', weight: 600, padX: 60, padY: 14, dots: false, notch: 16 });
    const note = line1('Fn' + cue.t0, cue.note, { size: 44, style: 'italic', weight: 600, padX: 50, padY: 12, dots: false, notch: 14 });
    const gap = 40, total = sH(k, gap) + BIG.h + sH(lab, gap) + (note ? (lab ? 24 : gap) + note.h : 0), top = Math.max(MG + 10, 470 - total / 2);
    const rise = M.sp(lt - 0.05, 'panel'), drop = M.ease.inExpo(M.map(lt, dur - 0.25, dur));
    const dy = (1 - rise) * 620 + drop * 760;
    if (k) drawStrip(g, k, CX - k.w / 2, top, { ...env(lt, dur, 0, 0.26, 0.14), t, lit: () => M.e(lt, 0.2, 0.32) });
    const yb = top + sH(k, gap) + dy;
    // the stick that holds the plaque
    g.save(); g.fillStyle = '#0b0910'; g.fillRect(CX - 7, yb + BIG.h - 4, 14, 1200); g.restore();
    const n = BIG.items.length, step = Math.min(0.09, 0.5 / n);
    drawStrip(g, BIG, CX - BIG.w / 2, yb, { t, lit: (i) => M.e(lt, 0.45 + i * step, 0.55 + i * step), flash: (i) => { const d = lt - (0.45 + i * step); return d < 0 ? 0 : Math.exp(-d * 7); }, sealP: M.map(lt, 0.45 + n * step, 0.85 + n * step) });
    const yl = top + sH(k, gap) + BIG.h + gap;
    if (lab) drawStrip(g, lab, CX - lab.w / 2, yl, { ...env(lt, dur, 0.7, 0.28, 0.14), t, lit: () => M.e(lt, 0.95, 1.1) });
    if (note) drawStrip(g, note, CX - note.w / 2, yl + (lab ? lab.h + 24 : 0), { ...env(lt, dur, 0.9, 0.28, 0.14), t, lit: () => M.e(lt, 1.15, 1.3) });
  }
  function factsCue(g, cue, c) {
    const { t, lt, dur } = c;
    const items = cue.items || [], n = items.length;
    const k = line1('Xk' + cue.t0, String(cue.kicker || '').toUpperCase(), { size: 42, weight: 700, tr: 0.2, padX: 56, padY: 16, dots: false, notch: 18 });
    if (k) drawStrip(g, k, CX - k.w / 2, 150, { ...env(lt, dur, 0, 0.24, 0.14), t, lit: () => M.e(lt, 0.15, 0.3) });
    // up to 4 plaques in a 2 x 2 grid (the tuned layout); more go 3 to a row, smaller, so every one fits the box
    const cols = n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), pw = cols === 2 ? 760 : 520, gx = cols === 2 ? 60 : 40;
    const yTop = k ? 270 : 200, rowH = Math.min(330, (H - MG - 20 - yTop) / Math.max(1, rows));
    const bmax = Math.min(132, (rowH - 140) / 0.9), lsz = cols === 2 ? 48 : 42;
    items.forEach((it, i) => {
      const P = strip('Xi' + cue.t0 + ':' + i + ':' + cols, () => {
        const big = String(it.big || ''), label = String(it.label || '');
        const size = Math.min(bmax, M.fit(MC, big, pw - 140, { family: FR, weight: 600 }, 56, bmax));
        const ls = Math.min(lsz, M.fit(MC, label, pw - 80, { family: CG, weight: 600, style: 'italic' }, 30, lsz));
        const its = [{ str: big, x: pw / 2 - M.measure(MC, big, { size, family: FR, weight: 600 }) / 2, y: 30 + size * 0.8, size, family: FR, weight: 600, tone: 'lit' }];
        if (label) its.push({ str: label, x: pw / 2 - M.measure(MC, label, { size: ls, family: CG, weight: 600, style: 'italic' }) / 2, y: 30 + size * 0.9 + 10 + ls, size: ls, family: CG, weight: 600, style: 'italic', tone: 'lit' });
        return { w: pw, h: size * 0.9 + (label ? 72 + ls : 60), notch: 22, items: its };
      });
      const col = i % cols, row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
      const rowW = inRow * pw + (inRow - 1) * gx, x = CX - rowW / 2 + col * (pw + gx), y0 = yTop + row * rowH;
      const ilt = t - ((it.t != null ? it.t : cue.t0 + i * 0.3) - 0.25);
      if (ilt < 0) return;
      const rise = M.sp(ilt, 'snappy'), drop = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
      const y = y0 + (1 - rise) * 380 + drop * 700;
      drawStrip(g, P, x, y, { t, lit: (j) => M.e(ilt, 0.25 + j * 0.12, 0.37 + j * 0.12), flash: (j) => { const d = ilt - 0.25 - j * 0.12; return d < 0 ? 0 : Math.exp(-d * 8); } });
    });
  }
  function captionCue(g, cue, c) {
    const { lt, dur, t } = c;
    const S = line1('C' + cue.t0, cue.text, { size: 50, style: 'italic', weight: 600, padX: 64, padY: 14, dots: false, notch: 16, maxW: 1460 });
    if (S) drawStrip(g, S, CX - S.w / 2, H - MG - 34 - S.h + 20, { ...env(lt, dur, 0, 0.3, 0.2), t, lit: () => M.e(lt, 0.25, 0.4) });
  }
  function ctaCue(g, cue, c) {
    const { t, lt } = c;
    const k = line1('Ak', String(cue.kicker || '').toUpperCase(), { size: 38, tr: 0.18, padX: 50, padY: 14, dots: false, notch: 16, maxW: 1500 });
    // "lead | name": a small lit lead row over the red name; one part only = the red name. Empty end card: the video's own title
    const fb = cue.text || TL.title || (CUES.filter((x) => x.type === 'fact').pop() || {}).big || (CUES.find((x) => x.type === 'title') || {}).text || '';
    const parts = String(fb).split('|').map((x) => x.trim()).filter(Boolean);
    const lead = parts.length > 1 ? parts[0] : '', name = parts.length > 1 ? parts.slice(1).join(' ') : parts[0] || '';
    const T = strip('At|' + lead + '|' + name, () => {
      const f0 = { family: CG, weight: 700, tracking: 0.12 }, f1 = { family: CG, weight: 700, tracking: 0.04 };
      const s0 = lead ? Math.min(88, M.fit(MC, lead, 1400, f0, 60, 88)) : 0;
      let s1 = 116, r1;
      for (s1 of [116, 104, 92, 82]) { r1 = M.wrap(MC, name, 1360, { ...f1, size: s1 }); if (r1.length <= 1) break; }
      if (r1.length > 2) r1 = M.wrap(MC, name, 1360, { ...f1, size: s1 });
      const w0 = lead ? M.measure(MC, lead, { ...f0, size: s0 }) : 0, w1s = r1.map((r) => M.measure(MC, r, { ...f1, size: s1 }));
      const w = Math.max(w0, ...w1s) + 300, h = (lead ? s0 : 0) + s1 * r1.length + (lead ? 90 : 80);
      const its = lead ? [{ str: lead, x: (w - w0) / 2, y: 34 + s0 * 0.8, size: s0, family: CG, weight: 700, tr: 0.12, tone: 'lit' }] : [];
      r1.forEach((r, i) => its.push({ str: r, x: (w - w1s[i]) / 2, y: (lead ? 34 + s0 : 30) + s1 * 0.82 + i * s1, size: s1, family: CG, weight: 700, tr: 0.04, tone: 'red' }));
      return { w, h, seal: [w - 128, (h - 80) / 2 + 6, 80], items: its };
    });
    const D = line1('Ad', cue.date, { size: 64, family: FR, weight: 600, tr: 0.04, padX: 70, padY: 20, col: SEAL, tone: 'cream', dots: false, maxW: 1400 });
    // break only at the ' · ' separators, balanced, so no phrase is split across strips
    const sub = String(cue.sub || '').trim();
    const sf = { size: 40, family: CG, weight: 600, style: 'italic' }, segs = sub.split(/\s*·\s*/);
    let subs = sub ? [sub] : [];
    if (sub && M.measure(MC, sub, sf) > 1400 && segs.length > 1) {
      let best = 1e9;
      for (let i = 1; i < segs.length; i++) { const a = segs.slice(0, i).join(' · '), b = segs.slice(i).join(' · '), m = Math.max(M.measure(MC, a, sf), M.measure(MC, b, sf)); if (m < best) { best = m; subs = [a, b]; } }
    }
    const SB = subs.map((x, i) => line1('As' + i, x, { size: 40, style: 'italic', weight: 600, padX: 50, padY: 10, dots: false, notch: 12, maxW: 1450 }));
    // the stack, centred in the box when parts are missing (the full card keeps its tuned top at 128)
    const total = sH(k, 34) + T.h + 44 + sH(D, 40) + SB.reduce((a, S) => a + S.h + 16, 0);
    let y = Math.max(128, 500 - total / 2);
    if (k) { drawStrip(g, k, CX - k.w / 2, y, { grow: M.e(lt, 0, 0.26, M.ease.outQuint), t, lit: () => M.e(lt, 0.2, 0.35) }); y += k.h + 34; }
    drawStrip(g, T, CX - T.w / 2, y, { grow: M.e(lt, 0.15, 0.48, M.ease.outQuint), t, lit: (i) => M.e(lt, 0.5 + i * 0.4, 0.62 + i * 0.4), flash: (i) => { const d = lt - 0.5 - i * 0.4; return d < 0 ? 0 : Math.exp(-d * 7); }, sealP: M.map(lt, 1.4, 1.8) });
    y += T.h + 44;
    if (D) {
      const rise = M.sp(lt - 1.0, 'panel');
      g.save(); g.fillStyle = '#0b0910'; g.fillRect(CX - 7, y + D.h - 4 + (1 - rise) * 500, 14, 1200); g.restore();
      drawStrip(g, D, CX - D.w / 2, y + (1 - rise) * 500, { t, lit: () => M.e(lt, 1.5, 1.65), flash: () => { const d = lt - 1.5; return d < 0 ? 0 : Math.exp(-d * 6); } });
      y += D.h + 40;
    }
    SB.forEach((S, i) => { drawStrip(g, S, CX - S.w / 2, y, { grow: M.e(lt, 2.0 + i * 0.15, 2.3 + i * 0.15, M.ease.outQuint), t, lit: () => M.e(lt, 2.3 + i * 0.15, 2.45 + i * 0.15) }); y += S.h + 16; });
  }

  window.STYLE = {
    name: 'paperlantern',
    fonts: ['700 120px "Cormorant Garamond"', 'italic 600 48px "Cormorant Garamond"', '600 120px "Fraunces"'],
    bg(g, c) {
      const { t } = c;
      g.fillStyle = '#05060c'; g.fillRect(0, 0, W, H);
      let i = 0; for (let k = 0; k < SCH.length; k++) if (SCH[k].t <= t) i = k;
      const e = SCH[i], prev = SCH[i - 1], a = M.e(t - e.t, 0, 0.7, M.ease.inOutSine);
      if (prev && a < 1) drawScene(g, prev, t, c, 1);
      drawScene(g, e, t, c, prev ? a : 1);
    },
    cues: { title: titleCue, lyric: lyricCue, fact: factCue, facts: factsCue, caption: captionCue, cta: ctaCue },
    post(g, c) {
      g.drawImage(VIG, 0, 0);
    },
  };
})();
