/* STYLE: risograph — a stencil-duplicator print, frame by frame.
 * Ported from Lemo-Opuscar "Risograph Print" (MIT, (c) 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar, styles/risograph.
 * Technique kept from STYLE.md (no code copied): every frame is drawn into three PLATE canvases (one per spot ink:
 * Medium Blue, Yellow, Fluorescent Pink). Drawing on a plate = ink on that drum only, so two plates overprint
 * (multiply) into a third colour; clearing a shape on a plate = a true knockout (paper). Tints are halftone dots
 * on each plate's own screen angle (16 / 45 / 74 deg, ~7.3 px at 1080p) in stepped bands 12/20/38/62/80 %.
 * The print pass (post): paper with fibre, each plate loses density through a per-sheet texture (feed streaks,
 * blots, pinholes; changes only at cuts) and a boiling grain (12 prints/s), then the plates are multiplied onto
 * the paper with their own registration offset: fixed per shot, a kick on accents, a drift in held moments that
 * snaps back on the downbeat. Text lives on the blue plate with a paper knockout halo (a trap that catches
 * fringes); headline words get the riso double-hit (a second hit on the pink plate, offset).
 * Plates are also story: the pre-chorus adds a plate per line, the outro lifts them off until one ink is left.
 */
(function () {
  const W = 1920, H = 1080, PAD = 48, PW = W + PAD * 2, PH = H + PAD * 2, TAU = Math.PI * 2;
  const B = 0, Y = 1, P = 2;
  const INK = ['#3255A4', '#FFE800', '#FF48B0'];
  const PAPER = [244, 238, 226];
  const TD = 'Bricolage Grotesque', TS = 'Space Grotesk';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const FACTS = CUES.filter((c) => c.type === 'fact');
  const LYR = CUES.filter((c) => c.type === 'lyric');
  const CHOR = LYR.filter((c) => c.section === 'chorus'), OUTS = LYR.filter((c) => c.section === 'outro');
  const DB = M.A.downbeats || [], BT = M.A.beats || [];
  const LASTF = FACTS[FACTS.length - 1];
  // the video's own name: timeline title, else the title cue with the most words, else the last fact
  const MAIN = (TL.title || '').trim() || (CUES.filter((c) => c.type === 'title' && c.text).sort((a, b) => b.text.split(' ').length - a.text.split(' ').length)[0] || {}).text || (LASTF && LASTF.big) || '';
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const q12 = (t) => Math.floor(t * 12) / 12;           // things that act on twos
  const H32 = (n, s = 0) => { let h = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(s + 1, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };

  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const PC = [mk(PW, PH), mk(PW, PH), mk(PW, PH)];
  const PX = PC.map((c) => c.getContext('2d'));

  // ---------- halftone screens: exact tiling tiles for a lattice (a,b),(-b,a) ----------
  const ANG = [[7, 2], [5, 5], [2, 7]];
  const LV = [12, 20, 38, 62, 80];
  const PAT = [{}, {}, {}];
  LV.forEach((lv) => ANG.forEach(([a, b], k) => {
    const N = a * a + b * b, per = Math.sqrt(N), cov = lv / 100, c = mk(N, N), x = c.getContext('2d');
    const pts = [];
    for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
      const px = i * a - j * b, py = i * b + j * a;
      if (px > -per && px < N + per && py > -per && py < N + per) pts.push([px, py]);
    }
    x.fillStyle = INK[k];
    if (cov <= 0.7) {
      const r = per * Math.sqrt(cov / Math.PI);
      x.beginPath(); for (const [px, py] of pts) { x.moveTo(px + r, py); x.arc(px, py, r, 0, TAU); } x.fill();
    } else {
      x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'destination-out';
      const r = per * Math.sqrt((1 - cov) / Math.PI), ox = (a - b) / 2, oy = (a + b) / 2;
      x.beginPath(); for (const [px, py] of pts) { x.moveTo(px + ox + r, py + oy); x.arc(px + ox, py + oy, r, 0, TAU); } x.fill();
    }
    PAT[k][lv] = PX[k].createPattern(c, 'repeat');
  }));

  // ---------- paper and ink textures (built once, seeded) ----------
  const PAPERC = mk(W, H);
  {
    const x = PAPERC.getContext('2d'), d = x.createImageData(W, H), D = d.data;
    const fib = new Float32Array(W); for (let i = 0; i < W; i++) fib[i] = M.noise(i * 0.05, 3);
    for (let y = 0, i = 0; y < H; y++) for (let xx = 0; xx < W; xx++, i += 4) {
      const n = (H32(y * W + xx, 11) - 0.5) * 0.024 + fib[(xx + y * 7) % W] * 0.008 + M.noise(y * 0.9 + xx * 0.002, 5) * 0.006;
      D[i] = PAPER[0] * (1 + n); D[i + 1] = PAPER[1] * (1 + n); D[i + 2] = PAPER[2] * (1 + n * 1.2); D[i + 3] = 255;
    }
    x.putImageData(d, 0, 0);
  }
  const TW = PW + 64, TH = PH + 64;
  function sheetTex(seed) {
    const c = mk(TW, TH), x = c.getContext('2d');
    const st = mk(300, 1), sx = st.getContext('2d'); const r = M.rng(seed);
    for (let i = 0; i < 300; i++) { sx.fillStyle = `rgba(0,0,0,${Math.pow(r(), 2.2) * 0.16})`; sx.fillRect(i, 0, 1, 1); }
    const bl = mk(36, 22), bx = bl.getContext('2d');
    for (let j = 0; j < 22; j++) for (let i = 0; i < 36; i++) { bx.fillStyle = `rgba(0,0,0,${Math.pow(r(), 1.6) * 0.13})`; bx.fillRect(i, j, 1, 1); }
    x.imageSmoothingEnabled = true; x.drawImage(st, 0, 0, TW, TH); x.drawImage(bl, 0, 0, TW, TH);
    const d = x.getImageData(0, 0, TW, TH), D = d.data;
    for (let i = 0, n = 0; i < D.length; i += 4, n++) {
      let a = D[i + 3] + 8;
      const h = H32(n, seed);
      if (h < 0.0016) a = 220; else if (h < 0.0024) a = 150;
      D[i + 3] = a > 255 ? 255 : a;
    }
    x.putImageData(d, 0, 0); return c;
  }
  function boilTex(seed) {
    const c = mk(TW, TH), x = c.getContext('2d'), d = x.createImageData(TW, TH), D = d.data;
    for (let i = 0, n = 0; i < D.length; i += 4, n++) { const h = H32(n, seed); if (h < 0.05) D[i + 3] = 40 + (h / 0.05) * 150; }
    x.putImageData(d, 0, 0); return c;
  }
  const SHEET = [sheetTex(101), sheetTex(202)];
  const BOIL = [boilTex(7), boilTex(8), boilTex(9)];
  // one combined density texture per (sheet, boil) pair: one destination-out per plate per frame
  const INKTEX = SHEET.map((sh) => BOIL.map((bo) => { const c = mk(TW, TH), x = c.getContext('2d'); x.drawImage(sh, 0, 0); x.drawImage(bo, 0, 0); return c; }));

  // ---------- plate drawing helpers ----------
  const sty = (k, l) => (l >= 100 ? INK[k] : PAT[k][l]);
  function ink(k, l, path) { const c = PX[k]; c.fillStyle = sty(k, l); c.fill(path); }
  function inkR(k, l, x, y, w, h) { const c = PX[k]; c.fillStyle = sty(k, l); c.fillRect(x, y, w, h); }
  function ko(ks, path) { for (const k of ks) { const c = PX[k]; c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fill(path); c.globalCompositeOperation = 'source-over'; } }
  function koR(ks, x, y, w, h) { for (const k of ks) PX[k].clearRect(x, y, w, h); }
  function koRR(ks, x, y, w, h, r) { const p = new Path2D(); p.roundRect(x, y, w, h, r); ko(ks, p); }
  function clipAll(x, y, w, h) { for (const c of PX) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); } }
  function unclip() { for (const c of PX) c.restore(); }
  const disc = (cx, cy, r) => { const p = new Path2D(); p.arc(cx, cy, Math.max(0, r), 0, TAU); return p; };
  const rectP = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
  const ALL = [B, Y, P];

  // text printed on the blue plate, knocked out of every plate first (paper halo); dbl = second hit on pink
  function tx(str, x, y, o) {
    const size = o.size, f = M.font(size, o.fam || TD, o.wt || 800), halo = o.halo ?? Math.max(4, Math.round(size * 0.045));
    const clip = o.clip;
    for (let k = 0; k < 3; k++) {
      const c = PX[k]; c.save();
      if (clip) { c.beginPath(); c.rect(clip[0], -PAD, clip[1] - clip[0], PH); c.clip(); }
      c.font = f; c.textAlign = o.align || 'left'; c.textBaseline = 'alphabetic'; c.letterSpacing = ((o.track || 0) * size) + 'px'; c.lineJoin = 'round';
      c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.strokeStyle = '#000';
      if (halo > 0) { c.lineWidth = halo * 2; c.strokeText(str, x, y); }
      c.fillText(str, x, y);
      if (o.dbl) { const d = size * 0.05; if (halo > 0) c.strokeText(str, x + d, y + d * 0.75); c.fillText(str, x + d, y + d * 0.75); }
      c.globalCompositeOperation = 'source-over';
      if (k === B) { c.fillStyle = INK[B]; c.fillText(str, x, y); }
      if (k === P && o.dbl) { const d = size * 0.05; c.fillStyle = INK[P]; c.fillText(str, x + d, y + d * 0.75); }
      c.restore();
    }
  }
  const meas = (str, size, fam = TD, wt = 800, track = 0) => M.measure(PX[0], str, { size, family: fam, weight: wt, tracking: track });
  const wipe = (t, a, d = 0.18) => M.ease.outQuint(M.map(t, a, a + d));   // roller: 0..1

  // ---------- frame state (recomputed every frame in bg; pure function of t) ----------
  const S = { shot: 0, kick: 4, kickAt: -9, drift: [0, 0], ghost: 0, gate: [[-1e9, 1e9], [-1e9, 1e9], [-1e9, 1e9]], strips: false, tbot: 640 };

  // ---------- scenery ----------
  // seeded skyline along a 4200 px strip: domes, towers, blocks and an arched bridge
  const SKY = (() => {
    const r = M.rng(77), items = []; let x = 0;
    while (x < 4200) {
      const k = r();
      if (k < 0.12 && x > 300) { const n = 3 + Math.floor(r() * 3), sp = 120 + r() * 50; items.push({ t: 'bridge', x, n, sp }); x += n * sp + 30; continue; }
      const w = 50 + r() * 110, h = 40 + r() * 150;
      items.push({ t: k < 0.3 ? 'dome' : k < 0.45 ? 'tower' : 'block', x, w, h, s: r() }); x += w + (r() < 0.3 ? 30 + r() * 80 : 0);
    }
    return items;
  })();
  function skyline(hz, pan, scale = 1) {
    const p = new Path2D(), L = 4200;
    for (const rep of [0, 1]) for (const it of SKY) {
      const X = (((it.x - pan) % L) + L) % L - 300 + (rep ? -L : 0);
      if (X > W + 300 || X < -900) continue;
      if (it.t === 'bridge') {
        const dh = 64 * scale; p.rect(X, hz - dh, it.n * it.sp, 16 * scale);
        for (let i = 0; i < it.n; i++) {
          const cx = X + (i + 0.5) * it.sp, R = it.sp / 2;
          p.moveTo(cx - R, hz); p.arc(cx, hz, R, Math.PI, TAU, false); p.lineTo(cx + R - 14, hz); p.arc(cx, hz, R - 14, 0, Math.PI, true); p.closePath();
          p.rect(cx + R - 10, hz - dh, 20, dh);
        }
        continue;
      }
      const w = it.w, h = it.h * scale;
      p.rect(X, hz - h, w, h + 2);
      if (it.t === 'dome') { p.moveTo(X + w, hz - h); p.arc(X + w / 2, hz - h, w / 2, 0, Math.PI, true); p.closePath(); }
      if (it.t === 'tower') { p.moveTo(X + w * 0.3, hz - h); p.lineTo(X + w * 0.5, hz - h - 70 * scale - it.s * 60); p.lineTo(X + w * 0.7, hz - h); p.closePath(); }
    }
    return p;
  }
  // a little tram crossing the frame (Tati: the subject crosses a static wide)
  function tram(x, y, s = 1) {
    // a flat print silhouette: tint body with a solid skirt (halftone shading), lit windows on yellow, violet stripe
    const w = 300 * s, h = 96 * s, n = 22 * s;
    const shape = (g) => { const p = new Path2D(); p.moveTo(x - g, y + g); p.lineTo(x - g, y - h - g); p.lineTo(x + w - n + g, y - h - g); p.lineTo(x + w + g, y - h * 0.45); p.lineTo(x + w + g, y + g); p.closePath(); return p; };
    ko(ALL, shape(6)); const pan = new Path2D(); pan.moveTo(x + w * 0.42, y - h); pan.lineTo(x + w * 0.56, y - h - 30 * s); pan.lineTo(x + w * 0.66, y - h - 30 * s); pan.lineTo(x + w * 0.66, y - h - 34 * s); pan.lineTo(x + w * 0.54, y - h - 34 * s); pan.lineTo(x + w * 0.38, y - h); pan.closePath();
    ink(B, 100, pan);
    const body = shape(0); ink(B, 62, body);
    const skirt = rectP(x, y - h * 0.34, w, h * 0.34); ink(B, 100, skirt);
    const st = rectP(x, y - h * 0.34, w, h * 0.09); ink(P, 100, st);
    const win = new Path2D(); for (let i = 0; i < 5; i++) win.rect(x + 14 * s + i * 54 * s, y - h + 14 * s, 38 * s, 30 * s); ko([B], win); ink(Y, 100, win);
    const bog = new Path2D(); bog.rect(x + 28 * s, y, 70 * s, 8 * s); bog.rect(x + w - 98 * s, y, 70 * s, 8 * s); ink(B, 100, bog);
  }

  function sceneRiver(t, o) {
    const hz = o.hz || 700, pan = o.pan || 0;
    const bands = [[0, 0.36, 12], [0.36, 0.6, 20], [0.6, 0.82, 38], [0.82, 1, 62]];
    for (const [a, b, l] of bands) { const y0 = a === 0 ? -PAD : hz * a; inkR(Y, l, -PAD, y0, PW, hz * b - y0); }
    const sun = disc(o.sunX ?? 1340, hz - 20, o.sunR || 290);
    ko([Y], sun); ink(Y, 12, sun); ink(P, 100, sun);
    // water: yellow solid + blue 38 % (green), sun reflection on its own plate, paper glints on another phase
    inkR(Y, 100, -PAD, hz, PW, PH - hz); inkR(B, 38, -PAD, hz, PW, PH - hz); ko([B], sun);
    const tq = q12(t), sx = o.sunX ?? 1340, R = o.sunR || 290;
    const ref = new Path2D(), gl = new Path2D();
    for (let i = 0; i < 9; i++) {
      const y = hz + 10 + i * 24, w = R * 1.7 * (1 - i / 11), dx = Math.sin(tq * 2.6 + i * 0.9) * 16;
      ref.rect(sx - w / 2 + dx, y, w, 12);
      const gx = Math.sin(tq * 1.9 + i * 1.7 + 2) * 40; gl.rect(sx - w * 0.3 + gx, y + 14, w * 0.25, 4);
    }
    ko([B], ref); ink(P, 100, ref); ko([B, Y], gl);
    // far skyline on the blue plate (tint), knocks the yellow tint out: two plates max
    const sk = skyline(hz, pan * 0.35 + (o.seed || 0) * 300, 1);
    ko([Y], sk); ink(B, 62, sk);
    // the quay: solid blue, bricks knocked out as paper
    const qy = H - 130;
    inkR(B, 100, -PAD, qy, PW, PH - qy); koR([Y, P], -PAD, qy, PW, PH - qy);
    const br = new Path2D(); const off = ((pan * 0.9) % 120 + 120) % 120;
    for (let r = 0; r < 4; r++) for (let i = -2; i < 20; i++) br.rect(i * 120 - off + (r % 2) * 60, qy + 18 + r * 34, 96, 4);
    ko([B], br);
    if (o.tram != null) tram(o.tram, qy - 6, 1);
  }

  function ridge(y0, amp, f, ph, seed) {
    const p = new Path2D(); p.moveTo(-PAD, PH);
    for (let x = -PAD; x <= W + PAD; x += 24) p.lineTo(x, y0 + Math.sin(x * f + ph) * amp + M.noise((x + ph * 300) * 0.004, seed) * amp * 0.6);
    p.lineTo(W + PAD, PH); p.closePath(); return p;
  }
  function sceneHills(t, o) {
    const pan = o.pan || 0, tq = q12(t);
    // sky: lots of paper, a stepped pink tint at the horizon, the big flat disc
    inkR(P, 12, -PAD, 520, PW, 160);
    const sun = disc(o.sunX ?? 1460, o.sunY ?? 430, o.sunR || 230); ink(Y, 100, sun);
    const back = ridge(640, 40, 0.0021, pan * 0.0015 + 1, 3); ko([Y], back); ink(P, 38, back);
    const mid = ridge(735, 46, 0.0017, pan * 0.0032 + 4, 5); ko([P], mid); ink(Y, 100, mid); ink(B, 38, mid);
    // trees on the mid hill: blue + yellow = deep green
    const tr = new Path2D(), trunk = new Path2D();
    for (let i = -1; i < 9; i++) {
      const wx = ((i * 260 - pan * 0.32 * 1) % 2340 + 2340) % 2340 - 210;
      const yy = 735 + Math.sin(wx * 0.0017 + pan * 0.0032 + 4) * 46 + M.noise((wx + (pan * 0.0032 + 4) * 300) * 0.004, 5) * 27;
      const s = 0.8 + H32(i + 20, 4) * 0.6, sway = Math.sin(tq * 3 + i) * 4;
      const top = yy - 230 * s, bot = yy - 18 * s, rw = 30 * s, mid = yy - 120 * s;
      tr.moveTo(wx + sway, top); tr.quadraticCurveTo(wx + rw * 1.9 + sway * 0.5, mid, wx, bot); tr.quadraticCurveTo(wx - rw * 1.9 + sway * 0.5, mid, wx + sway, top); tr.closePath();
      trunk.moveTo(wx + sway, top); trunk.quadraticCurveTo(wx - rw * 1.9 + sway * 0.5, mid, wx, bot); trunk.closePath();
      trunk.rect(wx - 4, bot - 4, 8, 26 * s);
    }
    ko([P], tr); ink(B, 62, tr); ink(B, 100, trunk);
    const front = ridge(880, 22, 0.0026, pan * 0.006 + 2, 9); ko([Y, P], front); ink(B, 100, front);
    const road = rectP(-PAD, 952, PW, 14); ko([B], road);
    if (o.tram != null) tram(o.tram, 948, 0.8);
  }

  function sceneMap(t, o) {
    // straight top-down: fields in two-plate recipes, paper roads, houses with long tinted shadows
    const cw = 250, ch = 180, gap = 24, ox = o.panX || 0, oy = o.panY || 0, seed = o.seed || 1;
    const i0 = Math.floor((ox - PAD) / cw) - 1, j0 = Math.floor((oy - PAD) / ch) - 1;
    const R = [[[Y, 100]], [[Y, 100], [B, 38]], [[P, 38]], [[B, 20]], [], [], [[Y, 62]], [[P, 100]], [[B, 100]], [[Y, 20]], []];
    const top = o.top || 96; clipAll(96, top, W - 192, H - 96 - top);
    const groups = R.map(() => new Path2D()), house = new Path2D(), shade = new Path2D(), roof = new Path2D();
    for (let j = j0; j < j0 + 9; j++) for (let i = i0; i < i0 + 11; i++) {
      const x = i * cw - ox, y = j * ch - oy, h = H32(i * 131 + j * 977, seed);
      const ri = Math.floor(h * R.length) % R.length;
      groups[ri].rect(x + gap / 2, y + gap / 2, cw - gap, ch - gap);
      if (H32(i * 31 + j * 17, seed + 5) < 0.28 && ri !== 8) {
        const hx = x + 60 + H32(i, j) * 80, hy = y + 50;
        shade.moveTo(hx + 60, hy); shade.lineTo(hx + 110, hy + 40); shade.lineTo(hx + 110, hy + 100); shade.lineTo(hx + 60, hy + 60); shade.closePath();
        shade.moveTo(hx, hy + 60); shade.lineTo(hx + 60, hy + 60); shade.lineTo(hx + 110, hy + 100); shade.lineTo(hx + 50, hy + 100); shade.closePath();
        house.rect(hx, hy, 60, 60); roof.rect(hx + 8, hy + 8, 44, 18);
      }
    }
    groups.forEach((g, gi) => { for (const [k, l] of R[gi]) ink(k, l, g); });
    ko([P], shade); ink(B, 38, shade);
    ko([Y, P], house); ink(B, 100, house); ko([B], roof); ink(P, 100, roof);
    unclip();
  }

  function sceneLow(t, c, o) {
    // ground-level low angle: flat sky, one huge disc, big foreground blades swaying as a travelling wave
    const tq = q12(t), sky = o.alt ? [P, 38] : [Y, 100], dk = o.alt ? Y : P;
    if (o.paper) { inkR(Y, 20, -PAD, 380, PW, 240); inkR(Y, 62, -PAD, 620, PW, PH - 620); }
    else inkR(sky[0], sky[1], -PAD, -PAD, PW, PH);
    const R = o.R * (1 + 0.035 * c.down);
    ink(dk, 100, disc(o.dx, 560, R));
    const bl = [new Path2D(), new Path2D()];
    const r = M.rng(o.seed || 3);
    for (let i = 0; i < 26; i++) {
      const bx = -80 + i * 82 + r() * 40, hgt = 200 + r() * 230, bw = 50 + r() * 70, kk = r() < 0.55 ? 0 : 1;
      const sway = Math.sin(tq * 3.2 - bx * 0.006) * 26 + c.down * 10 * (r() - 0.5);
      const p = bl[kk], y0 = H + PAD, tipx = bx + bw * 0.5 + sway + (r() - 0.5) * 70, tipy = H - hgt;
      p.moveTo(bx, y0); p.quadraticCurveTo(bx + bw * 0.1, tipy + hgt * 0.4, tipx, tipy); p.quadraticCurveTo(bx + bw * 0.9, tipy + hgt * 0.45, bx + bw, y0); p.closePath();
    }
    if (o.alt) { ko([P], bl[1]); ink(Y, 100, bl[1]); ink(B, 62, bl[1]); ko([P], bl[0]); ink(B, 100, bl[0]); }
    else { ko([P], bl[1]); ink(B, 62, bl[1]); ko([P], bl[0]); ink(B, 100, bl[0]); }
  }

  function sceneDots(t, u, c) {
    // push into the halftone: the dots of a printed sun grow until they are shapes
    inkR(Y, 100, -PAD, 800, PW, PH - 800);
    const per = M.lerp(46, 210, M.ease.inOutSine(u)), ang = 0.28, ca = Math.cos(ang), sa = Math.sin(ang);
    const cx = 1240, cy = 560, RR = 620, p = new Path2D(), n = Math.ceil(1500 / per) + 2;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const x = cx + (i * ca - j * sa) * per, y = cy + (i * sa + j * ca) * per;
      if (x < -per || x > W + per || y < -per || y > H + per) continue;
      const d = Math.hypot(x - cx, y - cy) / RR, cov = M.clamp(1.05 - d) * 0.92;
      if (cov < 0.03) continue;
      const r = per * Math.sqrt(cov / Math.PI) * (1 + 0.06 * c.beat);
      p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU);
    }
    ink(P, 100, p);
    const sk = skyline(800, (c.t - (c.cue ? c.cue.t0 : 0)) * 40, 0.9); ko([P, Y], sk); ink(B, 100, sk);
  }

  function sceneDuet(t, c, cue) {
    // two inks in dialogue: a blue disc and a pink disc step together on the beats and overprint
    inkR(Y, 100, -PAD, 880, PW, PH - 880);
    const b0 = M.lastOf(BT, cue.t0), k = Math.max(0, M.beatIndex(t) - b0), n = 10;
    const tb = BT[M.beatIndex(t)] || t, step = M.sp(t - tb, 'snappy');
    const s = M.clamp((k - 1 + step) / n);
    const r = 300, x1 = M.lerp(470, 820, s), x2 = M.lerp(1450, 1100, s), y = 600;
    ink(B, 62, disc(x1, y, r)); ink(P, 100, disc(x2, y, r));
  }

  function sceneSteps(t, c, cue, lt) {
    // stepped halftone columns of pink arriving one per beat by roller, on a blue ground band
    const lv = [12, 20, 38, 62, 80, 100], cw = W / 6, b0 = M.lastOf(BT, cue.t0);
    for (let i = 0; i < 6; i++) {
      const tb = BT[b0 + 1 + i] ?? cue.t0 + i * 0.4, e = c.t >= cue.t0 + 0.0 && i === 0 ? 1 : wipe(t, tb - 0.04, 0.2);
      if (e <= 0) continue;
      const h = (PH) * e; inkR(P, lv[i], i * cw, -PAD, cw + 1, h);
    }
    inkR(Y, 62, -PAD, -PAD, PW, 230);
    const g = rectP(-PAD, 900, PW, PH - 900); ko([P, Y], g); ink(B, 100, g);
  }

  function sceneDisc(t, c, cue, o) {
    inkR(Y, 38, -PAD, -PAD, PW, PH);
    const R = M.lerp(0.0, 1, M.sp(c.lt, 'heavy')) * 430 * (1 + 0.03 * c.down);
    ink(P, 100, disc(o.dx || 960, 520, R));
    const g = rectP(-PAD, 880, PW, PH - 880); ko([Y, P], g); ink(B, 100, g);
    const sk = skyline(880, (o.seed || 0) * 900 + t * 18, 0.7); ko([Y], sk); ink(B, 100, sk);
  }

  // ---------- section → scene ----------
  // the chorus line whose disc swells to fill the frame: one that says a key/hero word twice (the hook), and the third line
  const GROW = new Map();
  function growLine(cue, li) {
    if (!GROW.has(cue)) {
      const hook = (f) => cue.lines.findIndex((l) => { const ws = (l.words || []).map((w) => w.w).filter(f).map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
        return ws.length > 1 && new Set(ws).size < ws.length; });
      let rep = hook(M.key); if (rep < 0) rep = hook(M.hero);
      GROW.set(cue, rep);
    }
    return GROW.get(cue) === li || li === Math.min(2, cue.lines.length - 1);
  }
  const capAt = (t) => CAPS.some((c) => t >= c.t0 && t < c.t1);
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  function lyricScene(cue, li) {
    const sec = cue.section;
    if (sec === 'chorus') return 'low';
    if (sec === 'pre') return 'hills';
    if (sec === 'call') return 'duet';
    if (sec === 'bridge') return 'dots';
    if (sec === 'outro') return 'river';
    const ci = LYR.indexOf(cue);
    return ['hills', 'river', 'map'][(li + ci) % 3];
  }

  function bg(g, c) {
    const t = c.t, cue = c.cue;
    for (const x of PX) { x.setTransform(1, 0, 0, 1, PAD, PAD); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(-PAD, -PAD, PW, PH); }
    S.kick = 4; S.kickAt = -9; S.drift = [0, 0]; S.ghost = 0; S.strips = false; S.tbot = 640;
    S.gate = [[-1e9, 1e9], [-1e9, 1e9], [-1e9, 1e9]];
    if (!cue) { S.shot = 0; sceneRiver(t, { pan: t * 30 });
      if (CUES.length && t < CUES[0].t0 && MAIN) title(g, { t0: 0, text: MAIN, kicker: '', sub: '' }, { t, lt: 0 });   // frame 0 is a finished print before the first cue
      return; }
    S.shot = Math.round(cue.t0 * 10);
    const lt = t - cue.t0;
    switch (cue.type) {
      case 'title': {
        const first = cue.t0 === 0;
        if (first) { const b = BT[0] || 3.5; S.kickAt = b; S.kick = 12; }
        else { S.kickAt = cue.t0; S.kick = 10; }
        sceneRiver(t, { pan: t * 26, sunX: first ? 1380 : 1250, sunR: first ? 300 : 320, tram: first || capOver(cue.t0, cue.t0 + 5.2) ? null : M.lerp(-320, 2000, lt / 5.2), seed: first ? 0 : 1 });
        break;
      }
      case 'fact': {
        const fi = FACTS.indexOf(cue), kind = ['disc', 'map', 'steps', 'map', 'steps', 'disc'][fi % 6];
        S.kickAt = cue.t0; S.kick = 10;
        if (kind === 'disc') sceneDisc(t, c, cue, { dx: fi === 5 ? 1180 : 760, seed: fi });
        else if (kind === 'map') { sceneMap(t, { panX: 300 + lt * 40 + fi * 900, panY: 120 + lt * 22, seed: fi + 3 }); S.strips = true; }
        else sceneSteps(t, c, cue, lt);
        if (cue.t1 - cue.t0 > 6) {      // a held moment: plates drift, snap back on the downbeat
          const snapI = DB.findIndex((d) => d >= cue.t0 + 4.6), snap = snapI >= 0 ? DB[snapI] : cue.t1;
          if (t < snap) { const u = M.smooth(M.map(t, cue.t0 + 1.2, snap)); S.drift = [24 * u, 10 * u]; }
          else { S.kickAt = snap; S.kick = 14; }
        }
        break;
      }
      case 'facts': {
        S.kick = 10;
        const it = M.lastOf(cue.items, t); S.kickAt = cue.items[Math.max(0, it)].t; S.shot += it;
        break;  // pages are drawn by the cue (they are the page)
      }
      case 'lyric': {
        const li = M.lineAt(cue, t), line = cue.lines[li], kind = lyricScene(cue, li);
        S.shot += li * 7;
        const pan = t * (cue.section === 'chorus' ? 0 : 34);
        if (kind === 'river') sceneRiver(t, { pan, sunX: [1340, 560, 1100][li % 3], sunR: 280, tram: cue.section === 'outro' || capOver(line.t0 - 0.2, line.t1 + 1.5) ? null : M.lerp(-320, 2060, M.map(t, line.t0, line.t1 + 1.5)), seed: li });
        else if (kind === 'hills') sceneHills(t, { pan: pan + li * 500, sunX: [1460, 420, 1180, 700][li % 4], tram: cue.section === 'pre' || capOver(line.t0 - 0.2, line.t1 + 1.2) ? null : M.lerp(2000, -300, M.map(t, line.t0, line.t1 + 1.2)) });
        else if (kind === 'map') { const L = lyrLay(cue, li); let yb = 0; for (const w of L) yb = Math.max(yb, w.y);
          sceneMap(t, { panX: t * 34 + li * 400, panY: t * 14, seed: li + 1, top: Math.round(150 + L.size * 0.84 + yb + L.size * 0.3 + 40) }); S.strips = 'band'; }
        else if (kind === 'low') {
          const alt = CHOR.indexOf(cue) > 0, grow = growLine(cue, li);   // was the song's "maximalists, maximalists" hook: now any line that repeats a key/hero word, and line 3
          let R = 400;
          if (grow) { const a = M.e(t, line.t0 - 0.05, line.t0 + 0.5, M.ease.outExpo), b = M.e(t, line.t1 - 0.6, line.t1 + 0.1, M.ease.inOutCubic); R = 400 + 1500 * a * (1 - b); }
          sceneLow(t, c, { alt, paper: li % 2 === 1 && !grow, dx: li % 2 ? 1380 : 560, R, seed: li + (alt ? 20 : 0) });
          S.kick = 13;
        } else if (kind === 'duet') { sceneDuet(t, c, cue); S.kick = 9; }
        else if (kind === 'dots') { sceneDots(t, M.map(t, cue.t0, cue.t1), c); S.strips = true; S.kick = 7; }
        S.kickAt = Math.max(S.kickAt, line.t0 - 0.06);
        // plates as story
        if (cue.section === 'pre') {
          const sw = (k, from) => { if (li < from) S.gate[k] = [-1e9, -1e9]; else if (li === from) S.gate[k] = [-1e9, M.lerp(-PAD, W + PAD, M.e(t, line.t0 - 0.1, line.t0 + 0.55, M.ease.inOutCubic))]; };
          sw(Y, 1); sw(P, 2); S.kick = 6 + li * 2;
        }
        if (cue.section === 'outro') {
          const lastOut = OUTS.length > 1 && cue === OUTS[OUTS.length - 1];   // the final outro tag: one ink left
          const lift = (k, at) => { if (li > at || lastOut) S.gate[k] = [1e9, 1e9]; else if (li === at) S.gate[k] = [M.lerp(-PAD, W + PAD, M.e(t, line.t0 - 0.1, line.t0 + 0.6, M.ease.inOutCubic)), 1e9]; };
          lift(P, 1); lift(Y, 2);
          if (lastOut) { const u = M.smooth(M.map(t, cue.t0 + 0.3, cue.t1)); S.drift = [-20 * u, 8 * u]; }
        }
        break;
      }
      case 'cta': S.kickAt = cue.t0; S.kick = 12; break;
    }
  }

  // ---------- cues ----------
  const LAYC = {};
  function layLine(key, words, o) {
    if (LAYC[key]) return LAYC[key];
    const toks = words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    let size = o.max, lay;
    for (; size >= o.min; size -= 4) {
      lay = M.layoutWords(PX[0], toks, { size, family: TD, weight: 800, maxW: o.maxW, lineH: 1.02, align: o.align, tracking: 0 });   // tx draws untracked: measuring at -0.01 let long words eat the space
      if (lay.rows <= o.rows && lay.height <= o.maxH) break;
    }
    lay.size = Math.max(size, o.min);
    return (LAYC[key] = lay);
  }

  function lyrLay(cue, li) {
    const chorus = cue.section === 'chorus' || cue.section === 'outro', center = chorus || cue.section === 'call';
    return layLine(cue.t0 + ':' + li, cue.lines[li].words, { max: chorus ? 184 : 150, min: 112, maxW: 1640, rows: 3, maxH: 500, align: center ? 'center' : 'left' });
  }
  function lyric(g, cue, c) {
    const t = c.t, li = M.lineAt(cue, t), line = cue.lines[li];
    if (!line || t < line.t0 - 0.12) return;
    if (li === cue.lines.length - 1 && t > line.t1 + 1.2 && cue.t1 - line.t1 > 1.5) return;
    const chorus = cue.section === 'chorus' || cue.section === 'outro';
    const center = chorus || cue.section === 'call';
    const maxW = 1640, X = center ? W / 2 : 140;
    const lay = lyrLay(cue, li);
    const size = lay.size, y0 = 150 + size * 0.84;
    if (S.strips === true) {
      const rows = {};
      for (const w of lay) { if (t < w.s - 0.06) continue; const e = wipe(t, w.s - 0.06, 0.14); const r = rows[w.row] || (rows[w.row] = { x0: 1e9, x1: -1e9, y: w.y }); r.x0 = Math.min(r.x0, w.x); r.x1 = Math.max(r.x1, w.x + w.width * e); }
      for (const k in rows) { const r = rows[k]; koRR(ALL, X + r.x0 - 30, y0 + r.y - size * 0.86, r.x1 - r.x0 + 60, size * 1.0, 6); }
    }
    for (const w of lay) {
      const a = w.s - 0.06; if (t < a) continue;
      const e = wipe(t, a, 0.14), x = X + w.x, y = y0 + w.y;
      tx(w.w, x, y, { size, dbl: HERO.test(w.w) || (chorus && M.key(w.w)), clip: e < 1 ? [x - 20, x - 20 + (w.width + 40 + size * 0.1) * e] : null });
    }
  }

  function title(g, cue, c) {
    const lt = c.lt, first = cue.t0 === 0;
    const rows = (() => { const k = 'T' + cue.t0 + cue.text; if (LAYC[k]) return LAYC[k]; let size = 200, L;
      for (; size > 110; size -= 6) { L = M.wrap(PX[0], cue.text, 1640, { size, family: TD, weight: 800 }); if (L.length <= 2) break; }
      while (size > 80 && L.length * size * 1.02 > 600) { size -= 6; L = M.wrap(PX[0], cue.text, 1640, { size, family: TD, weight: 800 }); }   // very long titles: more rows, still readable
      return (LAYC[k] = { size, L }); })();
    const kick = first ? 1 : wipe(lt, 0.0, 0.2);
    if (cue.kicker) tx(cue.kicker.toUpperCase(), W / 2, 196, { size: 34, fam: TS, wt: 700, track: 0.24, align: 'center', halo: 6, clip: kick < 1 ? [0, W * kick] : null });
    const sz = rows.size, y1 = 248 + sz * 0.84;
    rows.L.forEach((s, i) => { const e = first ? 1 : wipe(lt, 0.08 + i * 0.12, 0.3); tx(s, W / 2, y1 + i * sz * 1.02, { size: sz, align: 'center', dbl: true, clip: e < 1 ? [0, W * e] : null }); });
    if (cue.sub) { const e = first ? 1 : wipe(lt, 0.45, 0.25); const ys = y1 + (rows.L.length - 1) * sz * 1.02 + 92; tx(cue.sub, W / 2, ys, { size: 44, fam: TS, wt: 600, align: 'center', halo: 7, clip: e < 1 ? [0, W * e] : null }); }
  }

  function fact(g, cue, c) {
    const lt = c.lt, fi = FACTS.indexOf(cue), kind = ['disc', 'map', 'steps', 'map', 'steps', 'disc'][fi % 6];
    const capUp = CAPS.some((k) => k.t0 < cue.t1 && k.t1 > cue.t0);
    const ek = wipe(lt, 0.0, 0.18), eb = wipe(lt, 0.1, 0.3), el = wipe(lt, 0.42, 0.25), en = wipe(lt, 0.7, 0.25);
    const ks = 36, kk = (cue.kicker || '').toUpperCase(), kw = meas(kk, ks, TS, 700, 0.22);
    const kx = W / 2 - kw / 2;
    if (kk) koRR(ALL, kx - 28, 168, kw + 56, 64, 6);
    if (kk) tx(kk, W / 2, 213, { size: ks, fam: TS, wt: 700, track: 0.22, align: 'center', halo: 0, clip: ek < 1 ? [kx - 30, kx - 30 + (kw + 60) * ek] : null });
    const bs = Math.min(300, M.fit(PX[0], cue.big, 1500, { family: TD, weight: 800 }, 120, 300)), bw = meas(cue.big, bs);
    const by = 330 + bs * 0.72;
    if (S.strips) koRR(ALL, W / 2 - bw / 2 - 40, by - bs * 0.78, bw + 80, bs * 0.92, 8);
    tx(cue.big, W / 2, by, { size: bs, align: 'center', dbl: true, halo: 8, clip: eb < 1 ? [W / 2 - bw / 2 - 30, W / 2 - bw / 2 - 30 + (bw + 80) * eb] : null });
    let ly = by + 112;
    const lbl = cue.label ? M.wrap(PX[0], cue.label, 1500, { size: 50, family: TS, weight: 600 }) : [];
    lbl.forEach((s, i) => {
      const w = meas(s, 50, TS, 600);
      if (kind !== 'disc' || true) koRR(ALL, W / 2 - w / 2 - 22, ly - 44 + i * 62, w + 44, 60, 6);
      tx(s, W / 2, ly + i * 62, { size: 50, fam: TS, wt: 600, align: 'center', halo: 0, clip: el < 1 ? [0, W * el] : null });
    });
    ly += lbl.length * 62;
    if (cue.note && !capUp) {
      const w = meas(cue.note, 38, TS, 500);
      koRR(ALL, W / 2 - w / 2 - 20, ly - 6, w + 40, 52, 6);
      tx(cue.note, W / 2, ly + 32, { size: 38, fam: TS, wt: 500, align: 'center', halo: 0, clip: en < 1 ? [0, W * en] : null });
    }
  }

  // rapid-fire facts: a zine, one two-plate pairing per page, pages change by roller sweep on the item time
  const PAGES = [
    () => { inkR(Y, 100, -PAD, -PAD, PW, PH); ink(P, 100, disc(1400, 560, 380)); },
    () => { inkR(P, 38, -PAD, -PAD, PW, PH); const b = rectP(-PAD, 760, PW, PH - 760); ko([P], b); ink(B, 100, b); },
    () => { inkR(B, 20, -PAD, -PAD, PW, PH); const s = new Path2D(); for (let i = 0; i < 7; i++) s.rect(-PAD, 90 + i * 150, PW, 70); ko([B], s); ink(Y, 100, s); },
    () => { inkR(P, 100, -PAD, -PAD, PW, PH); ink(Y, 62, disc(520, 520, 400)); },
  ];
  function facts(g, cue, c) {
    const t = c.t, it = Math.max(0, M.lastOf(cue.items, t));
    const drawPage = (i) => {
      const item = cue.items[i]; PAGES[i % 4]();
      const ks = 34, kk = (cue.kicker || '').toUpperCase(), kw = meas(kk, ks, TS, 700, 0.22);
      if (kk) koRR(ALL, W / 2 - kw / 2 - 26, 150, kw + 52, 60, 6);
      if (kk) tx(kk, W / 2, 192, { size: ks, fam: TS, wt: 700, track: 0.22, align: 'center', halo: 0 });
      const bs = Math.min(280, M.fit(PX[0], item.big, 1500, { family: TD, weight: 800 }, 120, 280));
      tx(item.big, W / 2, 330 + bs * 0.72, { size: bs, align: 'center', dbl: true, halo: 8 });
      if (!item.label) return;
      const ls = Math.min(56, M.fit(PX[0], item.label, 1600, { family: TS, weight: 600 }, 36, 56)), lw = meas(item.label, ls, TS, 600);
      koRR(ALL, W / 2 - lw / 2 - 24, 330 + bs * 0.72 + 70, lw + 48, 70, 6);
      tx(item.label, W / 2, 330 + bs * 0.72 + 105 + ls * 0.34, { size: ls, fam: TS, wt: 600, align: 'center', halo: 0 });
    };
    const ts = cue.items[it].t, e = it === 0 && t - ts < 0 ? 1 : M.ease.inOutCubic(M.map(t, ts - 0.04, ts + 0.16));
    const sx = -PAD + (W + 2 * PAD) * e;
    if (it > 0 && e < 1) { clipAll(sx, -PAD, PW, PH); drawPage(it - 1); unclip(); }
    clipAll(-PAD, -PAD, sx + PAD, PH); drawPage(it); unclip();
  }

  function caption(g, cue, c) {
    const lt = c.lt, s = 42, txt = cue.text || ''; if (!txt) return;
    // one strip per line; a long caption wraps upward from the same baseline instead of running off the sheet
    const L = M.wrap(PX[0], txt, 1600, { size: s, family: TS, weight: 600 }), n = L.length;
    const e = wipe(lt, 0, 0.16), wmax = Math.max(...L.map((l) => meas(l, s, TS, 600)));
    const x0 = W / 2 - wmax / 2 - 34;
    clipAll(-PAD, -PAD, x0 + PAD + (wmax + 68) * e, PH);
    L.forEach((l, i) => {
      const w = meas(l, s, TS, 600), y = H - 96 - 74 - (n - 1 - i) * 64;
      koRR(ALL, W / 2 - w / 2 - 34, y, w + 68, 74, 6);
      tx(l, W / 2, y + 51, { size: s, fam: TS, wt: 600, align: 'center', halo: 0 });
    });
    unclip();
  }

  function cta(g, cue, c) {
    const lt = c.lt;
    // pull back to reveal the paper: the sheet shrinks onto a stack of earlier prints on a blue table
    const e = M.e(lt, 0.0, 1.5, M.ease.inOutCubic);
    const ix = M.lerp(0, 136, e), iy = M.lerp(0, 120, e);
    inkR(B, 100, -PAD, -PAD, PW, PH);
    const sheet = (dx, dy, rot) => { const cx = W / 2 + dx, cy = H / 2 + dy, hw = W / 2 - ix, hh = H / 2 - iy, ca = Math.cos(rot), sa = Math.sin(rot), p = new Path2D();
      [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].forEach(([x, y], i) => { const X = cx + x * ca - y * sa, Y2 = cy + x * sa + y * ca; i ? p.lineTo(X, Y2) : p.moveTo(X, Y2); }); p.closePath(); return p; };
    const s1 = sheet(-18 * e, 10 * e, -0.011 * e); ko([B], s1); ink(Y, 100, s1);
    const s2 = sheet(22 * e, -8 * e, 0.009 * e); ko([B, Y], s2); ink(P, 38, s2);
    const s3 = sheet(0, 0, 0); ko(ALL, s3);
    // print on the sheet
    // the little print at the foot of the sheet: inside the sheet, above y=960, clear of the body text
    const pb = 948, pt = 876;
    clipAll(196, pt, W - 392, pb - pt);
    inkR(Y, 38, 196, pt, W - 392, pb - pt); const dd = disc(1580, pb - 6, 44); ko([Y], dd); ink(P, 100, dd);
    const sk = skyline(pb, 900, 0.26); ko([Y, P], sk); ink(B, 100, sk); unclip();
    const ek = wipe(lt, 0.25, 0.2);
    // missing fields fall back to the content (the video's name, its last fact) or leave no box at all
    const ctext = cue.text || MAIN, cdate = cue.date || (cue.text || !LASTF ? '' : LASTF.big), csub = cue.sub || (cue.text || !LASTF ? '' : LASTF.label || '');
    const rows = ctext ? ctext.split('|') : []; const sz = Math.min(140, ...rows.map((r) => M.fit(PX[0], r, 1440, { family: TD, weight: 800 }, 100, 140)));
    // a block without date or sub sits centred on the sheet instead of hanging from the top
    const free = (cdate ? 0 : 110) + (csub ? 0 : 130), y0 = Math.round(free / 2);
    if (cue.kicker) tx(cue.kicker.toUpperCase(), W / 2, 180 + y0, { size: 30, fam: TS, wt: 700, track: 0.2, align: 'center', halo: 4, clip: ek < 1 ? [0, W * ek] : null });
    rows.forEach((r, i) => { const ee = wipe(lt, 0.45 + i * 0.14, 0.3); tx(r, W / 2, 230 + y0 + sz * 0.84 + i * sz * 1.0, { size: sz, align: 'center', dbl: true, halo: 7, clip: ee < 1 ? [0, W * ee] : null }); });
    const dy = 236 + y0 + sz * 0.84 + rows.length * sz + 24;
    const db = DB.find((d) => d > cue.t0 + 1.0) ?? cue.t0 + 1.2;
    const ed = wipe(c.t, db - 0.04, 0.22);
    if (ed > 0 && cdate) {
      const ds = Math.min(64, M.fit(PX[0], cdate, 1500, { family: TD, weight: 800 }, 40, 64)), dw = meas(cdate, ds, TD, 800, 0.02);
      clipAll(-PAD, -PAD, PAD + W * ed, PH);
      const strip = new Path2D(); strip.roundRect(W / 2 - dw / 2 - 40, dy, dw + 80, 86, 6); ink(Y, 100, strip);
      tx(cdate, W / 2, dy + 43 + ds * 0.36, { size: ds, wt: 800, track: 0.02, align: 'center', halo: 0, dbl: true });
      unclip();
    }
    const es = wipe(lt, 1.9, 0.3);
    if (es > 0 && csub) {
      const L = M.wrap(PX[0], csub, 1300, { size: 32, family: TS, weight: 500 });
      clipAll(-PAD, -PAD, PAD + W * es, PH);
      const sy = dy + (cdate ? 132 : 40);
      L.forEach((s, i) => tx(s, W / 2, sy + i * 42, { size: 32, fam: TS, wt: 500, align: 'center', halo: 5 }));
      unclip();
    }
  }

  // ---------- the print pass ----------
  function post(g, c) {
    const t = c.t;
    // registration: fixed per shot, ghosts converge (title), kick on accents, drift in held moments
    const off = [0, 1, 2].map((k) => k === B ? [Math.round((H32(S.shot, 1) - 0.5) * 2), Math.round((H32(S.shot, 2) - 0.5) * 2)]
      : [(H32(S.shot, 3 + k) - 0.5) * 5, (H32(S.shot, 7 + k) - 0.5) * 5]);
    if (S.ghost > 0) { off[Y][0] += -46 * S.ghost; off[Y][1] += 22 * S.ghost; off[P][0] += 50 * S.ghost; off[P][1] += -24 * S.ghost; }
    const d = M.lastOf(DB, t), tk = Math.max(d >= 0 ? DB[d] : -9, S.kickAt);
    const tau = t - tk;
    if (tau >= 0 && tau < 0.6) {
      const amp = (tk === S.kickAt ? S.kick : S.kick * 0.55) * Math.exp(-tau / 0.085) * Math.cos(TAU * 5.2 * tau);
      for (const k of [Y, P]) { const a = H32(Math.round(tk * 100), k) * TAU; off[k][0] += Math.cos(a) * amp; off[k][1] += Math.sin(a) * amp; }
    }
    off[P][0] += S.drift[0]; off[P][1] += S.drift[1]; off[Y][0] -= S.drift[0] * 0.6; off[Y][1] += S.drift[1] * 0.5;
    const pv = Math.floor(t * 12) % 3;
    for (let k = 0; k < 3; k++) {
      const x = PX[k]; x.setTransform(1, 0, 0, 1, 0, 0);
      const gt = S.gate[k];
      if (gt[0] > -1e8) x.clearRect(0, 0, Math.min(PW, gt[0] + PAD), PH);
      if (gt[1] < 1e8) x.clearRect(Math.max(0, gt[1] + PAD), 0, PW, PH);
      x.globalCompositeOperation = 'destination-out';
      x.drawImage(INKTEX[(S.shot + k) & 1][(pv + k) % 3], -((k * 21 + (S.shot & 3) * 9) % 64), -((k * 37 + (S.shot & 1) * 23) % 64));
      x.globalCompositeOperation = 'source-over';
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.drawImage(PAPERC, 0, 0);
    g.globalCompositeOperation = 'multiply';
    for (const k of [Y, P, B]) g.drawImage(PC[k], Math.round(-PAD + off[k][0]), Math.round(-PAD + off[k][1]));
    g.globalCompositeOperation = 'source-over';
  }

  window.STYLE = {
    name: 'risograph',
    fonts: ['800 100px "Bricolage Grotesque"', '700 40px "Space Grotesk"', '600 40px "Space Grotesk"', '500 40px "Space Grotesk"'],
    bg, cues: { title, lyric, fact, facts, caption, cta }, post,
  };
})();
