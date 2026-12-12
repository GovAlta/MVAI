/* STYLE: erakusama — "Infinity Dots": the obsessive all-over polka-dot room (1960s–90s environments,
 * infinity mirror rooms, dotted pumpkins, infinity nets) as a typographic film.
 * Ported from the huashu-art-motion recipe 21_kusama (github.com/alchaincyf/huashu-art-motion, MIT, (c) 2026 alchaincyf):
 *  - hand-painted dots: slightly elliptical, randomly turned, +-25-50% jitter, two hex grids (big + small offset)
 *  - one travelling wave from an origin multiplies every dot radius: 0.82 + 0.28 sin(d*0.012 - 6t) (the room breathes)
 *  - floor rows flattened to 0.42 ellipses, growing toward the viewer; dots crawl down a surface (period = two rows)
 *  - infinity mirror room: a regular 3D grid of small solid lights with a 3.2x halo, additive, flying toward camera
 *  - yellow pumpkin skin: lobes with rows of black dots, biggest in the centre column
 *  - self-obliteration: a hex lattice swelling until the dots nearly touch, radius capped (never a white screen)
 * Re-implemented here (no recipe code is run). No figures, no named artworks, no text but the timeline's.
 * Medium: dots are pre-painted sprites (wobbly edge, brush swirl, paint ridge), canvas weave multiplied on top;
 * the net is thick-thin scallop strokes cached once.
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const C = { red: '#d8181e', redDk: '#a80e14', redTx: '#c4141b', cream: '#fbf6ee', yellow: '#f6d02a', black: '#141210', void: '#05040a', net: '#0f0d0c' };
  const FD = 'Fredoka', FN = 'Nunito';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const capOver = (a, b) => CAPS.some((c) => c.t0 < b && c.t1 > a);
  // the first main cue: when it starts after frame 0 its composition is pre-rolled so frame 0 is never an empty field
  const FIRST = CUES.find((c) => c.type !== 'caption') || null;
  const PRE = FIRST && FIRST.t0 > 0.02 ? FIRST : null;
  // line entrance: the first line of a pre-rolled lyric is already open at frame 0 (its words hollow until sung)
  // each line's window: its clearing opens at e0, starts closing at xs (never before the line is fully sung) and is gone by x1.
  // Lines that follow on tightly hand over right after the last word instead of closing early; the next line opens from there.
  function lineWin(cue, k) {
    const line = cue.lines[k];
    if (line._w) return line._w;
    const nx = cue.lines[k + 1], prev = k ? lineWin(cue, k - 1) : null;
    const e0 = k === 0 ? (cue === PRE ? -1 : cue.t0) : Math.max(line.t0 - 0.24, prev.x1);
    let xs, x1;
    if (nx) { x1 = Math.max(nx.t0 - 0.26, line.t1 + 0.12); xs = Math.max(line.t1, x1 - 0.16); }
    else { x1 = cue.t1; xs = Math.max(x1 - 0.16, Math.min(line.t1, x1 - 0.06)); }
    return (line._w = { e0, xs, x1 });
  }
  const clamp = M.clamp, map = M.map;

  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }

  // ---------- medium: hand-painted dot sprites ----------
  const SPR_R = 56, SPR_K = 64 / 56, NSPR = 12;
  function wobblePath(x, cx, cy, r, asp, rot, rr) {
    const n = 44, f1 = rr() * TAU, f2 = rr() * TAU, a1 = 0.02 + rr() * 0.03, a2 = 0.01 + rr() * 0.02;
    x.beginPath();
    for (let i = 0; i <= n; i++) {
      const th = i / n * TAU, k = r * (1 + a1 * Math.sin(2 * th + f1) + a2 * Math.sin(5 * th + f2));
      const px = Math.cos(th) * k, py = Math.sin(th) * k * asp;
      const X = cx + px * Math.cos(rot) - py * Math.sin(rot), Y = cy + px * Math.sin(rot) + py * Math.cos(rot);
      i ? x.lineTo(X, Y) : x.moveTo(X, Y);
    }
    x.closePath();
  }
  function sprites(col, seed) {
    const out = [];
    for (let k = 0; k < NSPR; k++) {
      const rr = M.rng(seed * 31 + k);
      out.push(mk(128, 128, (x) => {
        const asp = 0.84 + rr() * 0.16, rot = rr() * TAU;
        wobblePath(x, 64, 64, SPR_R, asp, rot, rr);
        x.fillStyle = col; x.fill();
        // paint body: a few swirl strokes of slightly different value (brush going round), clipped to the dot
        x.save(); x.clip();
        for (let s = 0; s < 5; s++) {
          x.strokeStyle = rr() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.035)'; x.lineWidth = 5 + rr() * 9;
          x.beginPath(); const R = 12 + rr() * 38, a0 = rr() * TAU; x.arc(64 + (rr() - 0.5) * 10, 64 + (rr() - 0.5) * 10, R, a0, a0 + 1.5 + rr() * 2.5); x.stroke();
        }
        x.restore();
        // paint ridge at the edge
        wobblePath(x, 64, 64, SPR_R - 1, asp, rot, M.rng(seed * 31 + k));
        x.strokeStyle = 'rgba(0,0,0,0.09)'; x.lineWidth = 2; x.stroke();
      }));
    }
    return out;
  }
  const SPR = { cream: sprites(C.cream, 1), red: sprites(C.red, 2), black: sprites(C.black, 3) };
  // the clearing: the field's own dots shrink to nothing around the words (text knocked out of the dot field, no card)
  let CLR = null;
  function clrAt(x, y) {
    if (!CLR) return 1;
    const q = Math.pow(Math.pow(Math.abs(x - CLR.cx) / CLR.A, 2.7) + Math.pow(Math.abs(y - CLR.cy) / CLR.B, 2.7), 1 / 2.7);
    if (q >= 1.32) return 1; if (q <= 1) return 0; const u = (q - 1) / 0.32; return u * u * (3 - 2 * u);
  }
  function clrPath(g, keep) { const k = 1.0; if (!keep) g.beginPath(); for (let i = 0; i <= 96; i++) { const th = i / 96 * TAU, c = Math.cos(th), s = Math.sin(th); const X = CLR.cx + Math.sign(c) * Math.pow(Math.abs(c), 2 / 2.7) * CLR.A * k, Y = CLR.cy + Math.sign(s) * Math.pow(Math.abs(s), 2 / 2.7) * CLR.B * k; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.closePath(); }
  function dot(g, spr, x, y, r, i) { r *= clrAt(x, y); if (r < 0.7) return; const s = r * SPR_K; g.drawImage(spr[i % NSPR], x - s, y - s, s * 2, s * 2); }

  // canvas weave (cached once): fine threads, multiplied over painted fields
  const WEAVE = mk(512, 512, (x) => {
    const d = x.createImageData(512, 512), r = M.rng(77);
    const rowv = Array.from({ length: 512 }, () => r()), colv = Array.from({ length: 512 }, () => r());
    for (let y = 0; y < 512; y++) for (let X = 0; X < 512; X++) {
      const th = ((X >> 1) + (y >> 1)) & 1 ? rowv[y] : colv[X];
      const v = 255 - (th * 26 + r() * 14 + (((X + y) % 3) === 0 ? 8 : 0));
      // stored as a warm-dark film whose alpha equals a 0.55 multiply of the weave value (same result, much cheaper than 'multiply')
      const i = (y * 512 + X) * 4; d.data[i] = 34; d.data[i + 1] = 26; d.data[i + 2] = 14; d.data[i + 3] = Math.round(0.55 * (255 - v + 3) * 1.04);
    }
    x.putImageData(d, 0, 0);
  });
  let WEAVEPAT = null;

  // ---------- the wave (one function makes the whole room breathe) ----------
  const WV = { ox: W / 2, oy: H / 2, amp: 0.28, t: 0, rr: -1e9, ra: 0 };
  function ringAt(x, y) { if (WV.ra <= 0.01) return 0; const q = (Math.hypot(x - WV.ox, y - WV.oy) - WV.rr) / 150; return WV.ra * Math.exp(-q * q); }
  function wave(x, y, k = 1) {
    const d = Math.hypot(x - WV.ox, y - WV.oy);
    let v = 0.82 + WV.amp * Math.sin(d * 0.012 - WV.t * 6 * k);
    if (WV.ra > 0.01) { const q = (d - WV.rr) / 150; v += WV.ra * Math.exp(-q * q); }
    return v;
  }

  // ---------- precomputed dot fields ----------
  function grid(x0, y0, x1, y1, sp, seed, jit) {
    const r = M.rng(seed), o = [];
    for (let y = y0, j = 0; y < y1; y += sp * 0.87, j++) for (let x = x0 + (j % 2) * sp / 2; x < x1; x += sp) o.push([x + (r() - 0.5) * sp * jit, y + (r() - 0.5) * sp * jit, 0.75 + r() * 0.5, (r() * 1000) | 0]);
    return o;
  }
  const ROW = 104 * 0.87, SPAN = Math.ceil((H + 260) / (2 * ROW)) * 2 * ROW;   // crawl period = whole rows pairs
  const ALL_BIG = grid(-60, 0, W + 60, SPAN, 104, 3, 0.25), ALL_SM = grid(-8, 46, W + 60, SPAN, 104, 4, 0.5);
  const WALL_BIG = grid(-40, 20, W + 40, 712, 104, 5, 0.25), WALL_SM = grid(12, 64, W + 40, 712, 104, 6, 0.5);
  const FLOOR = (() => { const r = M.rng(8), o = []; for (let row = 0; row < 9; row++) { const q = row / 8, y = 742 + Math.pow(q, 1.4) * 330, sp = 46 + q * 70, rr = 6 + q * 22; for (let x = -40 + (row % 2) * sp / 2; x < W + 40; x += sp) o.push([x + (r() - 0.5) * 10, y, rr * (0.8 + r() * 0.4), (r() * 1000) | 0]); } return o; })();
  const LAT = (() => { const o = [], sp = 120; for (let y = -20, j = 0; y < H + sp; y += sp * 0.87, j++) for (let x = (j % 2) * sp / 2 - 20; x < W + sp; x += sp) o.push([x, y, (j * 7 + o.length) % NSPR]); return o; })();

  // floor ellipse dot (flattened 0.42): drawn as a squashed sprite
  function fdot(g, spr, x, y, r, i) { r *= clrAt(x, y); if (r < 0.7) return; const s = r * SPR_K; g.drawImage(spr[i % NSPR], x - s, y - s * 0.42, s * 2, s * 0.84); }

  // pumpkin skin: lobe bands with curved black seams (static base cached), dots per frame
  const PB = 7, PW = (W + 240) / PB;
  const seamX = (i, y) => { const sx = -120 + i * PW; return sx + (sx - W / 2) * 0.07 * Math.sin(Math.PI * clamp(y / H)); };
  const PUMP = mk(W, H, (x) => {
    x.fillStyle = C.yellow; x.fillRect(0, 0, W, H);
    // flat lobe value shifts (gouache, no gradient sheen)
    for (let i = 0; i < PB; i++) {
      x.beginPath(); for (let y = -10; y <= H + 10; y += 20) x.lineTo(seamX(i, y) + 26, y); for (let y = H + 10; y >= -10; y -= 20) x.lineTo(seamX(i + 1, y) - 26, y); x.closePath();
      x.fillStyle = i % 2 ? 'rgba(255,240,170,0.28)' : 'rgba(230,170,20,0.14)'; x.fill();
    }
  });
  const SEAMS = mk(W, H, (x) => {
    const r = M.rng(12);
    for (let i = 0; i <= PB; i++) {
      for (let pass = 0; pass < 2; pass++) {
        x.beginPath(); for (let y = -20; y <= H + 20; y += 12) { const w = (r() - 0.5) * 2.4; y < 0 ? x.moveTo(seamX(i, y) + w, y) : x.lineTo(seamX(i, y) + w, y); }
        x.strokeStyle = C.black; x.lineWidth = pass ? 3.5 : 9 + r() * 3; x.lineCap = 'round'; x.globalAlpha = pass ? 0.5 : 1; x.stroke(); x.globalAlpha = 1;
      }
    }
  });
  function outsideClear(g, fn) { if (!CLR) return fn(); g.save(); g.beginPath(); g.rect(0, 0, W, H); clrPath(g, true); g.clip('evenodd'); fn(); g.restore(); }
  const PROW = 48;
  function pumpkinField(g, t) {
    g.drawImage(PUMP, 0, 0);
    outsideClear(g, () => g.drawImage(SEAMS, 0, 0));
    const off = (t * 22) % (PROW * 2);
    let n = 0;
    for (let i = 0; i < PB; i++) {
      for (let j = 0; j < Math.ceil((H + 2 * PROW) / PROW) + 1; j++) {
        const y = H + PROW - ((j * PROW + off) % (H + PROW * 3)), L = seamX(i, y), R = seamX(i + 1, y), mid = (L + R) / 2, w = R - L;
        const vy = 1 - 0.45 * Math.abs(y - H / 2) / (H / 2);
        const cols = (j % 2) ? [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5] : [-2, -1, 0, 1, 2];
        for (const k of cols) {
          const x = mid + k * w * 0.165, edge = 1 - Math.abs(k) / 3.4;
          const r = (4 + 17 * edge) * vy * wave(x, y, 1.3);
          dot(g, SPR.black, x, y, r, n++ + i * 3);
        }
      }
    }
  }

  // infinity net (cached): thick-thin cream scallops on a dark ground, painted cell by cell
  const NET = mk(W + 200, H + 200, (x, w, h) => {
    x.fillStyle = C.net; x.fillRect(0, 0, w, h);
    const r = M.rng(21), sp = 44;
    x.lineCap = 'round';
    for (let y = 0, j = 0; y < h + sp; y += sp * 0.7, j++) for (let X = (j % 2) * sp / 2; X < w + sp; X += sp) {
      const cx = X + (r() - 0.5) * 5, cy = y + (r() - 0.5) * 4, R = sp * (0.5 + r() * 0.08);
      x.strokeStyle = `rgba(251,246,238,${0.78 + r() * 0.22})`; x.lineWidth = 5 + r() * 4.5;
      const a0 = -0.4 + r() * 0.5; x.beginPath(); x.ellipse(cx, cy, R * (0.9 + r() * 0.2), R * (0.75 + r() * 0.2), r() * 0.6, Math.PI * a0, Math.PI * (a0 + 1.35 + r() * 0.35)); x.stroke();
      if (r() < 0.25) { x.lineWidth = 1.6; x.beginPath(); x.arc(cx, cy, R * 0.55, Math.PI * 0.2, Math.PI * 0.8); x.stroke(); }
    }
  });

  // infinity mirror room: regular 3D grid of light points (regularity reads as mirrored infinity)
  // warm cream lights with one accent (yellow); the second room only shifts the ratio toward yellow
  const LCOLS = [['#fff1dc', '#ffeacc', '#fff1dc', '#ffe6c0', '#fff1dc', '#ffd43a'], ['#ffe6c0', '#ffd43a', '#fff1dc', '#ffd43a', '#ffeacc', '#ffd43a']];
  const LSPR = LCOLS.map((set) => set.map((col) => mk(64, 64, (x) => {
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, col); gr.addColorStop(0.3, col + '88'); gr.addColorStop(1, col + '00');
    x.globalAlpha = 0.55; x.fillStyle = gr; x.fillRect(0, 0, 64, 64); x.globalAlpha = 1;
    x.fillStyle = col; x.beginPath(); x.arc(32, 32, 10, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.7)'; x.beginPath(); x.arc(32, 32, 4.5, 0, TAU); x.fill();
  })));
  const LIGHTS = (() => { const o = []; for (let gx = -17; gx <= 17; gx++) for (let gy = -10; gy <= 10; gy++) for (let gz = 0; gz < 6; gz++) o.push([(gx + (gz % 2) * 0.5) * 0.46, (gy + (gz % 2) * 0.5) * 0.46, gz / 6, (Math.abs(gx * 7 + gy * 3 + gz * 5)) % 6]); return o; })();
  function mirrorField(g, t, warm, vx, vy) {
    g.fillStyle = C.void; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,236,200,0.10)'; g.lineWidth = 1.5;
    for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) { g.beginPath(); g.moveTo(vx, vy); g.lineTo(x, y); g.stroke(); }
    const db = M.A.downbeats, di = M.lastOf(db, t);
    const travel = 0.045 * t + 0.035 * (Math.max(0, di) + (di >= 0 ? M.ease.outQuint(clamp((t - db[di]) / 0.45)) : 0));
    const F = 420, sprs = LSPR[warm ? 1 : 0];
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [x, y, z0, ci] of LIGHTS) {
      const z = (((z0 - travel) % 1) + 1) % 1 * 2.7 + 0.35;
      const px = vx + x * F / z, py = vy + y * F / z;
      if (px < -60 || px > W + 60 || py < -60 || py > H + 60) continue;
      const m = clrAt(px, py); if (m < 0.03) continue;
      const fade = Math.pow(clamp((3.05 - z) / 1.2), 1.4) * clamp((z - 0.35) / 0.3) * m;
      const s = (6 / z + 2.2) * 3.0 * m * (1 + ringAt(px, py) * 1.6);
      g.globalAlpha = fade; g.drawImage(sprs[ci], px - s, py - s, s * 2, s * 2);
    }
    g.restore();
  }

  function roomField(g, t) {
    g.fillStyle = C.red; g.fillRect(0, 0, W, 712);
    const fg = g.createLinearGradient(0, 712, 0, H); fg.addColorStop(0, '#c0141a'); fg.addColorStop(1, '#e02024'); g.fillStyle = fg; g.fillRect(0, 712, W, H - 712);
    g.fillStyle = C.redDk; g.fillRect(0, 708, W, 7);
    for (const [x, y, s, i] of WALL_BIG) dot(g, SPR.cream, x, y, 30 * s * wave(x, y), i);
    for (const [x, y, s, i] of WALL_SM) dot(g, SPR.cream, x, y, 10 * s * wave(x, y, 1.3), i);
    for (const [x, y, rr, i] of FLOOR) fdot(g, SPR.cream, x, y, rr * wave(x, y), i);
  }
  function allField(g, t, bg, spr, crawl, big) {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const off = crawl ? (t * crawl) % SPAN : 0, B = big || 1;
    for (const [x, y0, s, i] of ALL_BIG) { const y = ((y0 + off) % SPAN) - 130; if (y < -90 || y > H + 90) continue; dot(g, spr, x, y, 31 * B * s * wave(x, y), i); }
    for (const [x, y0, s, i] of ALL_SM) { const y = ((y0 + off) % SPAN) - 130; if (y < -40 || y > H + 40) continue; dot(g, spr, x, y, 10 * s * wave(x, y, 1.3), i); }
  }
  function latticeField(g, t, swell) {
    g.fillStyle = C.red; g.fillRect(0, 0, W, H);
    const sp = 120;
    for (const [x, y, i] of LAT) dot(g, SPR.cream, x, y, Math.min(0.49 * sp, 0.47 * sp * swell * wave(x, y)), i);
  }
  function netField(g, t, sc) {
    g.fillStyle = C.net; g.fillRect(0, 0, W, H);
    // the net covers everything; it drifts slowly and the words sit in a hole the net has not reached
    const px = -100 + ((t * 9) % 100), py = -100 + ((t * 5) % 100);
    outsideClear(g, () => g.drawImage(NET, px, py));
    // each downbeat a band of the net brightens as the ring passes (cream breath, painted not glowing)
    if (WV.ra > 0.02) { g.save(); g.globalAlpha = clamp(WV.ra * 0.9); g.strokeStyle = 'rgba(251,246,238,0.22)'; g.lineWidth = 140; g.beginPath(); g.arc(WV.ox, WV.oy, WV.rr, 0, TAU); g.stroke(); g.restore(); }
    // beat: a cream breath of tiny dots along the newest growth edge would be noise; instead the whole net breathes in value
    g.fillStyle = `rgba(15,13,12,${0.22 * (1 - M.pulse(t, M.A.beats, 6))})`; g.fillRect(0, 0, W, H);
  }

  function drawField(g, sc, t) {
    switch (sc.field) {
      case 'room': roomField(g, t); break;
      case 'dotsRed': allField(g, t, C.red, SPR.cream, sc.crawl || 0, sc.big); break;
      case 'dotsCream': allField(g, t, C.cream, SPR.red, sc.crawl || 0, sc.big); break;
      case 'pumpkin': pumpkinField(g, t); break;
      case 'mirror': mirrorField(g, t, sc.warm, clamp(W - sc.ox, W * 0.3, W * 0.7), clamp(H - sc.oy, H * 0.3, H * 0.7)); break;
      case 'net': netField(g, t, sc); break;
      case 'lattice': {
        let sw = sc.swell || 0.85;
        if (sc.build) { const b = M.A.beats, i0 = M.lastOf(b, sc.c0), i = M.lastOf(b, t), n = Math.max(1, sc.build); const k = Math.max(0, i - i0) + (i >= 0 ? M.ease.outQuint(clamp((t - b[i]) / 0.25)) : 0); sw = 0.28 + 0.7 * clamp(k / n); }
        latticeField(g, t, sw * (1 + 0.04 * M.pulse(t, M.A.beats, 7)));
        break;
      }
    }
  }
  const PALOF = { room: 'red', dotsRed: 'red', lattice: 'red', dotsCream: 'cream', pumpkin: 'skin', mirror: 'void', net: 'net' };
  const lineK = (t, w) => M.ease.outQuint(clamp((t - w.e0) / 0.22)) * (1 - M.ease.inExpo(map(t, w.xs, w.x1)));
  const RIM = { room: 'cream', dotsRed: 'cream', lattice: 'cream', mirror: 'cream', net: 'cream', dotsCream: 'red', pumpkin: 'black' };

  // ---------- the painted "big dot" that carries text ----------
  const SHAPES = Array.from({ length: 8 }, (_, k) => { const r = M.rng(300 + k), n = 2.7, f1 = r() * TAU, f2 = r() * TAU, pts = [];
    for (let i = 0; i < 120; i++) { const th = i / 120 * TAU, c = Math.cos(th), s = Math.sin(th), w = 1 + 0.018 * Math.sin(3 * th + f1) + 0.011 * Math.sin(7 * th + f2) + 0.0045 * Math.sin(17 * th + f1 * 2) + 0.002 * Math.sin(41 * th + f2 * 3);
      pts.push([Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * w, Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * w]); }
    return pts; });
  const shapePath = (g, P, cx, cy, a, b, k) => { g.beginPath(); P.forEach(([x, y], i) => { const X = cx + x * a * k, Y = cy + y * b * k; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); };
  function blob(g, cx, cy, a, b, sc, seed, rim, t, fill) {
    if (sc <= 0.01) return;
    const P = SHAPES[seed % 8], col = fill || C.cream, dark = col !== C.cream && col !== C.yellow;
    // the panel is painted like the dots: a second, slightly different pass of the same paint gives an uneven edge
    g.globalAlpha = 0.55; g.fillStyle = col; shapePath(g, SHAPES[(seed + 3) % 8], cx, cy, a + 7, b + 6, sc); g.fill(); g.globalAlpha = 1;
    shapePath(g, P, cx, cy, a, b, sc); g.fill();
    // paint ridge: a thin darker lip and a highlight just inside it
    g.strokeStyle = dark ? 'rgba(0,0,0,0.35)' : 'rgba(60,30,10,0.16)'; g.lineWidth = 3.5; shapePath(g, P, cx, cy, a, b, sc); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,' + (dark ? 0.08 : 0.35) + ')'; g.lineWidth = 2; shapePath(g, P, cx, cy, a - 6, b - 6, sc); g.stroke();
    if (!rim) return;
    // a ring of small painted dots traces the contour, breathing with the room
    const A2 = (a + 30) * sc, B2 = (b + 30) * sc, spr = SPR[rim];
    let acc = 0, px = null, py = null, n = 0;
    for (let i = 0; i <= 240; i++) {
      const [ux, uy] = P[Math.floor(i / 2) % 120];
      const x = cx + ux * A2, y = cy + uy * B2;
      if (px !== null) acc += Math.hypot(x - px, y - py);
      px = x; py = y;
      if (acc >= 36 || i === 0) { acc = 0; if (x > 30 && x < W - 30 && y > 30 && y < H - 30) dot(g, spr, x, y, 8.5 * sc * wave(x, y, 1.6), n + seed); n++; }
    }
  }
  // clearing half-axes: a superellipse (p 2.7) that is sure to hold the text block's corners
  const clrAB = (w, h, s) => { const A0 = w / 2 + s * 0.34, B0 = h / 2 + s * 0.34, f = Math.max(1, Math.pow(Math.pow(w / 2 / A0, 2.7) + Math.pow(h / 2 / B0, 2.7), 1 / 2.7)) * 1.04; return [A0 * f, B0 * f]; };
  const blobAB = (w, h, s) => [w / 2 * 1.08 + s * 0.5, h / 2 * 1.15 + s * 0.5];

  // ---------- text ----------
  const LAYC = {};
  function lineLayout(g, line, hero, cap, seed, spots) {
    const key = line.t0 + '|' + cap + hero;
    if (LAYC[key]) return LAYC[key];
    const floor = H - MG - (cap ? 130 : 0);
    const sizes = hero ? [190, 170, 150, 134, 120, 112, 110] : [138, 126, 116, 112, 110];
    const words = line.words && line.words.length ? line.words : String(line.text || '').split(/\s+/).filter(Boolean).map((w) => ({ w, s: line.t0, e: line.t1 }));
    let best;
    for (const s of sizes) {
      const L = M.layoutWords(g, words, { size: s, family: FD, weight: 700, maxW: s === 110 ? 1560 : hero ? 1300 : 1150, lineH: 1.04, align: 'center' });
      const w = Math.max(...L.map((q) => q.x + q.width)) - Math.min(...L.map((q) => q.x)), h = (L.rows - 1) * s * 1.04 + s * 0.74;
      best = { L, s, w, h };
      const [a, b] = clrAB(w, h, s);
      if (L.rows <= 3 && a <= W / 2 - MG - 40 && b * 2 + 80 <= floor - MG) break;
    }
    const [a, b] = clrAB(best.w, best.h, best.s);
    const r = M.rng(seed * 13 + 7);
    const SPOTS = spots || [[0.5, 0.47], [0.33, 0.36], [0.67, 0.6], [0.36, 0.64], [0.64, 0.36], [0.5, 0.58]];
    const sp = SPOTS[(seed + ((r() * 3) | 0)) % SPOTS.length];
    const hw = Math.min(a, W / 2 - MG), hh = Math.min(b, (floor - MG) / 2);
    const cx = clamp(W * sp[0], MG + 40 + hw, W - MG - 40 - hw), cy = clamp(H * sp[1], MG + hh, floor - hh);
    return (LAYC[key] = { ...best, a, b, cx, cy });
  }
  // text on its ground: [ink, accent, hero dotted?]. Unsung words are hollow (an outline of the same ink), so contrast
  // never drops: cream on red 5.4:1, black on cream 17:1, black on yellow 12:1, cream on the void / net 18:1.
  const PAL = {
    cream: [C.black, C.redTx, false],     // knocked out of red-on-cream dots; hero in text red (5.6:1)
    skin: [C.black, C.redDk, false],      // painted on the pumpkin skin; hero deep red (5.2:1)
    red: [C.cream, C.cream, true],        // knocked out of cream-on-red dots; hero words are dotted letters
    void: [C.cream, C.yellow, false],     // in the dark gap of the mirror room; hero yellow (the one light accent)
    net: [C.cream, C.yellow, false],      // in the hole of the infinity net
  };
  const DOTC = {};
  // dotted letters: the word painted in ink, then its own small polka dots laid over it (source-atop), cached per word
  function dottedWord(g, str, x, y, size, ink, dc) {
    const key = str + '|' + Math.round(size) + ink;
    let cv = DOTC[key];
    if (!cv) {
      const tw = M.measure(g, str, { size, family: FD, weight: 700 }), pad = size * 0.2;
      cv = DOTC[key] = mk(Math.ceil(tw + pad * 2), Math.ceil(size * 1.4), (x2, w2, h2) => {
        M.text(x2, str, pad, size * 1.05, { size, family: FD, weight: 700, color: ink });
        x2.globalCompositeOperation = 'source-atop';
        const sp = size * 0.23, rr = M.rng(str.length * 7 + Math.round(size));
        for (let yy = 0, j = 0; yy < h2 + sp; yy += sp * 0.87, j++) for (let xx = (j % 2) * sp / 2; xx < w2 + sp; xx += sp) dot(x2, SPR[dc], xx + (rr() - 0.5) * sp * 0.2, yy + (rr() - 0.5) * sp * 0.2, size * (0.03 + rr() * 0.012), j * 3 + (xx | 0));
      });
      cv._pad = size * 0.2;
    }
    g.drawImage(cv, x - cv._pad, y - size * 1.05);
  }
  function drawWords(g, T, ox, oy, t, o = {}) {
    const pal = PAL[o.pal || 'cream'], ink = pal[0], dc = ink === C.cream ? 'red' : 'cream';
    const savedClr = CLR; CLR = null;   // the dotted-letter cache must not be masked
    g.lineJoin = 'round';
    for (const w of T.L) {
      const x = ox + w.x, y = oy + w.y, lt = t - (w.s ?? -9) + 0.06;
      const hero = o.hero && M.hero(w.w);
      const dotted = o.dotted || (hero && pal[2]);
      const sung = () => dotted ? dottedWord(g, w.w, x, y, T.s, ink, dc) : M.text(g, w.w, x, y, { size: T.s, family: FD, weight: 700, color: hero ? pal[1] : ink });
      const hollow = () => M.text(g, w.w, x, y, { size: T.s, family: FD, weight: 700, noFill: true, stroke: ink, lineWidth: Math.max(4, T.s * 0.06) });
      // the opening line of the film is pre-filled in plain ink (frame 0 is a finished composition), the accent arrives when sung
      const unsung = o.prefill ? () => M.text(g, w.w, x, y, { size: T.s, family: FD, weight: 700, color: ink }) : hollow;
      if (lt < 0) { unsung(); continue; }
      const p = M.ease.outBack(clamp(lt / 0.18));
      if (p >= 0.999) { sung(); continue; }
      // the word fills as a growing painted dot (iris), the style's own reveal
      const cx = x + w.width / 2, cy = y - T.s * 0.36, R = Math.max(0, p) * (w.width / 2 + T.s * 0.7);
      unsung();
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip(); sung(); g.restore();
    }
    CLR = savedClr;
  }
  function scaled(g, cx, cy, k, fn) { if (k < 0.06) return; g.save(); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); fn(); g.restore(); }
  const caps = (s) => String(s || '').toUpperCase();
  function label(g, str, x, y, size, col, o = {}) { return M.text(g, caps(str), x, y, { size, family: FN, weight: 800, tracking: o.tr ?? 0.16, color: col, align: o.align || 'center' }); }

  // ---------- scene list: which field shows when, and where the wave starts ----------
  let SC = null;
  function buildScenes(g) {
    const S = [];
    let verseN = 0, chorusN = 0, factN = 0, otherN = 0;
    CUES.forEach((cue, ci) => {
      if (cue.type === 'caption') return;
      if (cue.type === 'lyric') {
        const sec = cue.section || 'verse';
        if (sec === 'chorus') chorusN++;
        cue.lines.forEach((line, k) => {
          const cap = capOver(line.t0 - 0.3, line.t1 + 0.3);
          const st = k === 0 ? (cue === PRE ? 0 : cue.t0) : lineWin(cue, k).e0;
          let f;
          if (sec === 'verse') { const n = verseN++; f = [{ field: 'room' }, { field: 'dotsCream', crawl: 0 }, { field: 'dotsRed', crawl: 46 }, { field: 'dotsCream', crawl: 30, big: 1.25 }][n % 4]; }
          else if (sec === 'pre') f = { field: 'pumpkin' };
          else if (sec === 'chorus') f = [{ field: 'mirror', warm: chorusN > 1 }, { field: 'dotsRed', big: 1.35 }, { field: 'mirror', warm: chorusN > 1 }, { field: 'lattice', swell: 0.75 }][k % 4];
          else if (sec === 'call') f = { field: 'lattice', build: 10 };
          else if (sec === 'bridge') f = { field: 'net', seed: 40 };
          // other sections (outro, intro, narration, none): rotate by line; one-line cues (narration) rotate across cues so the film still varies
          else f = [{ field: 'mirror', warm: true }, { field: 'lattice', swell: 0.8 }, { field: 'room' }, { field: 'dotsRed', big: 1.35 }][(cue.lines.length === 1 ? otherN++ : k) % 4];
          // panel per section: verses black on a cream pill off-axis; pre-chorus painted straight onto the pumpkin skin;
          // choruses cream knocked out of the room (dark mirror void, or a deep-red painted dot); bridge red dot over the net
          // the words take the ground of their field: knocked out of the dots, painted on the skin, in the mirror gap, in the net hole
          line._pal = PALOF[f.field];
          line._dot = sec === 'call';     // the call section: every word in dotted letters
          const spots = sec === 'pre' ? [[0.5, 0.36], [0.5, 0.62]] : f.field === 'mirror' ? [[0.5, 0.5]] : f.field === 'net' ? [[0.42, 0.46], [0.58, 0.5]] : line._pal === 'red' ? [[0.36, 0.56], [0.64, 0.44], [0.4, 0.42], [0.6, 0.58]] : null;
          const T = lineLayout(g, line, !!cue.hero, cap, k + ci * 3, spots);
          line._T = T;
          const x1 = lineWin(cue, k).x1;
          const netKeep = f.field === 'net' && S.length && S[S.length - 1].field === 'net';
          S.push({ ...f, t: st, ox: T.cx, oy: T.cy, T, e0: st, x1, c0: netKeep ? S[S.length - 1].c0 : st, sec, amp: sec === 'chorus' || cue.hero ? 0.32 : 0.24 });
        });
      } else {
        const f = cue.type === 'title' ? (cue.t0 < 1 ? { field: 'room' } : { field: 'dotsCream', crawl: 30 })
          : cue.type === 'cta' ? { field: 'lattice', swell: 0.9 }
          : cue.type === 'facts' ? { field: 'pumpkin' }
          : [{ field: 'pumpkin' }, { field: 'dotsRed', big: 1.3 }, { field: 'lattice', swell: 0.7 }, { field: 'dotsCream', crawl: 40 }, { field: 'room' }, { field: 'dotsRed', crawl: 46 }][factN++ % 6];
        const o = cue.type === 'fact' ? [W * 0.44, H * 0.47] : cue.type === 'cta' ? [W / 2, 400] : [W / 2, H * 0.46];
        S.push({ ...f, t: cue.t0, ox: o[0], oy: o[1], c0: cue.t0, sec: cue.type, amp: 0.24 });
      }
    });
    S.sort((a, b) => a.t - b.t);
    return S;
  }
  const scKey = (s) => s.field + (s.warm ? 'w' : '') + (s.crawl || 0) + (s.big || 1) + (s.swell || 0) + (s.build || 0);
  let CUR = null;

  // ---------- layouts for non-lyric cues ----------
  function titleBlock(g, cue, c, LT, out) {
    const first = cue.t0 < 1 || cue === PRE;
    const words = cue.text.split(' ');
    let rows = words.length <= 2 ? [cue.text] : words.length === 4 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')];
    let size = Math.min(first ? 200 : 168, ...rows.map((r) => M.fit(g, r, 1360, { family: FD, weight: 700 }, 40, 220)));
    if (size < 110) { for (const s2 of [120, 110, 100, 90, 80, 72]) { const rw = M.wrap(g, cue.text, 1360, { size: s2, family: FD, weight: 700 }); size = s2; rows = rw; if (rw.length <= 3) break; } }
    const ws = rows.map((r) => M.measure(g, r, { size, family: FD, weight: 700 }));
    const subS = 40, kS = 30, hasK = !!String(cue.kicker || '').trim();
    // the sub wraps to the title's own width (the dot narrows toward its bottom), never wider than the title block
    const subL = cue.sub ? M.wrap(g, cue.sub, Math.max(900, ...ws), { size: subS, family: FN, weight: 700 }) : [];
    const kw = hasK ? M.measure(g, caps(cue.kicker), { size: kS, family: FN, weight: 800, tracking: 0.2 }) : 0;
    const h = (hasK ? kS + 40 : 0) + rows.length * size * 1.02 + (subL.length ? 30 + subS + (subL.length - 1) * subS * 1.25 : 0);
    const w = Math.max(...ws, kw, ...subL.map((l) => M.measure(g, l, { size: subS, family: FN, weight: 700 })));
    // three or more rows reach into the dot's narrowing corners: size it so the superellipse holds the block's corners
    const [a, b] = rows.length + subL.length > 3 ? clrAB(w + 40, h + 30, size * 0.6) : blobAB(w, h, size * 0.6);
    const cx = W / 2, cy = H * 0.48;
    const sc = M.ease.outBack(clamp(LT / 0.4)) * (1 - M.ease.inExpo(out));
    blob(g, cx, cy, a, b, sc, first ? 1 : 2, RIM[CUR.field], c.t);
    if (sc < 0.06) return; g.save(); g.translate(cx, cy); g.scale(sc, sc); g.translate(-cx, -cy);
    let y = cy - h / 2;
    if (hasK) { label(g, cue.kicker, cx, y + kS, kS, C.redTx, { tr: 0.2 }); y += kS + 40; }
    let wi = 0;
    rows.forEach((r) => {
      const toks = r.split(' ');
      let x = cx - M.measure(g, r, { size, family: FD, weight: 700 }) / 2;
      const sp = M.measure(g, ' ', { size, family: FD, weight: 700 });
      toks.forEach((tk) => {
        const tw = M.measure(g, tk, { size, family: FD, weight: 700 });
        const T = { s: size, L: [{ w: tk, s: c.t - LT + 0.35 + wi * 0.14 + cue.t0 * 0, x: 0, y: 0, width: tw }] };
        T.L[0].s = c.t - (LT - (0.3 + wi * 0.14));
        drawWords(g, T, x, y + size * 0.78, c.t, { hero: false });
        x += tw + sp; wi++;
      });
      y += size * 1.02;
    });
    if (LT > 0.75) subL.forEach((l, i) => M.text(g, l, cx, y + 30 + subS * 0.8 + i * subS * 1.25, { size: subS, family: FN, weight: 700, color: C.black, align: 'center' }));
    g.restore();
  }

  const STYLE = window.STYLE = {
    name: 'erakusama',
    fonts: [`700 100px "${FD}"`, `600 100px "${FD}"`, `800 30px "${FN}"`, `700 30px "${FN}"`],
    bg(g, c) {
      if (!SC) SC = buildScenes(g);
      const t = c.t, i = Math.max(0, M.lastOf(SC, t)), cur = SC[i], prev = SC[i - 1];
      CUR = cur;
      CLR = null;
      const lc = c.cue && c.cue.type === 'lyric' ? c.cue : (PRE && PRE.type === 'lyric' && t < PRE.t0 ? PRE : null);
      if (lc) lc.lines.forEach((line, k) => {
        const w = lineWin(lc, k);
        if (!line._T || t < w.e0 || t > w.x1) return;
        const q = lineK(t, w) * (1 + 0.012 * c.beat);
        if (q > 0.01) CLR = { cx: line._T.cx, cy: line._T.cy, A: line._T.a * q, B: line._T.b * q };
      });
      // wave: breathing from the text's dot; every downbeat launches a ring outward
      const db = M.A.downbeats, di = M.lastOf(db, t), since = di >= 0 ? t - db[di] : 9;
      WV.t = t; WV.ox = cur.ox; WV.oy = cur.oy;
      WV.amp = cur.amp + 0.07 * c.beat;
      WV.rr = since * 1500; WV.ra = (cur.sec === 'chorus' || cur.sec === 'outro' ? 0.42 : 0.26) * Math.exp(-since * 2.0);
      const p = M.ease.outQuint(map(t, cur.t, cur.t + 0.5));
      if (prev && p < 1 && scKey(prev) !== scKey(cur)) {
        drawField(g, prev, t);
        // the new field arrives as one dot swelling out of the text's position until it obliterates the old
        g.save(); g.beginPath(); g.arc(cur.ox, cur.oy, p * 2300, 0, TAU); g.clip();
        drawField(g, cur, t); g.restore();
      } else drawField(g, cur, t);
      if (PRE && t < PRE.t0) {   // pre-roll of the first cue (the engine only calls cue renderers from t0)
        g.save();
        if (PRE.type === 'lyric') STYLE.cues.lyric(g, PRE, c);
        else if (PRE.type === 'title') STYLE.cues.title(g, PRE, { ...c, lt: t - PRE.t0, dur: PRE.t1 - PRE.t0 });
        else if (TL.title) titleBlock(g, { t0: 0, text: TL.title }, c, t + 1.4, 0);
        g.restore();
      }
    },
    cues: {
      title(g, cue, c) {
        const first = cue.t0 < 0.05 || cue === PRE, LT = first ? c.t + 1.4 : c.lt;
        titleBlock(g, cue, c, LT, map(c.lt, c.dur - 0.22, c.dur));
      },

      lyric(g, cue, c) {
        const t = c.t;
        cue.lines.forEach((line, k) => {
          const w = lineWin(cue, k);
          if (t < w.e0 || t > w.x1) return;
          const cap = capOver(line.t0 - 0.3, line.t1 + 0.3);
          const T = lineLayout(g, line, !!cue.hero, cap, k + CUES.indexOf(cue) * 3);
          const kk = lineK(t, w);
          if (kk < 0.01) return;
          const pal = line._pal || PALOF[CUR.field] || 'cream';
          // no card: the words sit at full size in the clearing; the opening (and closing) clearing reveals them
          g.save();
          if (kk < 0.995) { const sv = CLR; CLR = { cx: T.cx, cy: T.cy, A: T.a * kk * 1.04, B: T.b * kk * 1.04 }; clrPath(g); g.clip(); CLR = sv; }
          drawWords(g, T, T.cx, T.cy - T.h / 2 + T.s * 0.74, t, { hero: true, pal, dotted: line._dot, prefill: k === 0 && (cue === PRE || cue.t0 < 0.05) });
          g.restore();
        });
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c;
        const out = map(lt, dur - 0.2, dur);
        const bs = Math.min(250, M.fit(g, cue.big, 1180, { family: FD, weight: 700 }, 110, 250));
        const bw = M.measure(g, cue.big, { size: bs, family: FD, weight: 700 });
        const lines = cue.label ? M.wrap(g, cue.label, 1100, { size: 46, family: FN, weight: 700 }) : [];
        const hasK = !!String(cue.kicker || '').trim();
        const lw = Math.max(0, ...lines.map((l) => M.measure(g, l, { size: 46, family: FN, weight: 700 })));
        const nS = 32, h = (hasK ? 34 + 30 : 0) + bs * 0.74 + (lines.length ? 40 + lines.length * 58 : 0) + (cue.note ? 20 + nS : 0);
        const w = Math.max(bw, lw);
        const [a, b] = blobAB(w, h, 120);
        const cx = clamp(W * 0.44, MG + 40 + a, W - MG - 40 - a), cy = H * 0.47;
        const sc = M.ease.outBack(clamp(lt / 0.35)) * (1 - M.ease.inExpo(out));
        blob(g, cx, cy, a, b, sc, 5 + Math.round(cue.t0), RIM[CUR.field], t);
        if (sc < 0.06) return; g.save(); g.translate(cx, cy); g.scale(sc, sc); g.translate(-cx, -cy);
        let y = cy - h / 2;
        if (hasK) { label(g, cue.kicker, cx, y + 30, 30, C.redTx, { tr: 0.2 }); y += 34 + 30; }
        drawWords(g, { s: bs, L: [{ w: cue.big, s: cue.t0 + 0.22, x: -bw / 2, y: 0, width: bw }] }, cx, y + bs * 0.74, t, {});
        // the big claim is the hero: repaint in the accent once revealed
        if (t > cue.t0 + 0.4) M.text(g, cue.big, cx, y + bs * 0.74, { size: bs, family: FD, weight: 700, color: C.redTx, align: 'center' });
        y += bs * 0.74 + (lines.length ? 40 : 0);
        if (lt > 0.4) lines.forEach((l, i) => M.text(g, l, cx, y + 44 + i * 58, { size: 46, family: FN, weight: 700, color: C.black, align: 'center' }));
        y += lines.length * 58;
        if (cue.note && lt > 0.6) M.text(g, cue.note, cx, y + 20 + nS, { size: nS, family: FN, weight: 700, color: C.black, align: 'center' });
        g.restore();
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c;
        const out = map(lt, dur - 0.2, dur);
        if (cue.kicker) {
          const kw = M.measure(g, caps(cue.kicker), { size: 30, family: FN, weight: 800, tracking: 0.2 });
          const ka = M.ease.outBack(clamp(lt / 0.25)) * (1 - M.ease.inExpo(out));
          blob(g, W / 2, MG + 34, kw / 2 + 50, 34, ka, 6, null, t);
          scaled(g, W / 2, MG + 34, ka, () => label(g, cue.kicker, W / 2, MG + 45, 30, C.redTx, { tr: 0.2 }));
        }
        const n = cue.items.length, three = n > 4, cols = three ? 3 : n === 1 ? 1 : 2, rowsN = Math.ceil(Math.min(n, 6) / cols);
        const ba = three ? 262 : 350, bb = three ? 150 : 165, gx = three ? 580 : 860;
        cue.items.slice(0, 6).forEach((it, k) => {
          if (t < it.t - 0.05) return;
          const col = k % cols, row = Math.floor(k / cols), inRow = Math.min(cols, Math.min(n, 6) - row * cols);
          const cx = W / 2 + (col - (inRow - 1) / 2) * gx, cy = rowsN === 1 ? 600 : row ? 790 : 380;
          const big = String(it.big || '').replace(' / ', '/');
          const bs = Math.min(150, M.fit(g, big, three ? 420 : 600, { family: FD, weight: 700 }, 60, 150));
          const sc = M.ease.outBack(clamp((t - it.t + 0.05) / 0.26)) * (1 - M.ease.inExpo(out));
          blob(g, cx, cy, ba, bb, sc, 10 + k, RIM[CUR.field], t);
          const bw = M.measure(g, big, { size: bs, family: FD, weight: 700 });
          scaled(g, cx, cy, sc, () => {
            drawWords(g, { s: bs, L: [{ w: big, s: it.t + 0.03, x: -bw / 2, y: 0, width: bw }] }, cx, cy + bs * 0.2, t, {});
            if (it.label) label(g, it.label, cx, cy + bs * 0.2 + 64, Math.min(36, M.fit(g, caps(it.label), ba * 1.7, { family: FN, weight: 800, tracking: 0.12 }, 24, 36)), C.black, { tr: 0.12 });   // full ink as soon as the dot opens
          });
        });
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const s = 32, tw = M.measure(g, cue.text, { size: s, family: FN, weight: 800 });
        const sc = M.ease.outBack(clamp(lt / 0.28)) * (1 - M.ease.inExpo(map(lt, dur - 0.18, dur)));
        const a = tw / 2 + 44, b = 38, cx = MG + 30 + a, cy = H - MG - b;
        blob(g, cx, cy, a, b, sc, 7, null, c.t);
        scaled(g, cx, cy, sc, () => M.text(g, cue.text, cx, cy + s * 0.36, { size: s, family: FN, weight: 800, color: C.black, align: 'center' }));
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        // no call-to-action text: close on the film's own words (its title, else the last fact, else the main title card)
        const facts = CUES.filter((q) => q.type === 'fact' && q.big), titles = CUES.filter((q) => q.type === 'title' && q.text);
        const txt = String(cue.text || '').trim() || TL.title || (facts.length ? facts[facts.length - 1].big : '') || (titles.length ? titles.sort((a, b) => b.text.split(' ').length - a.text.split(' ').length)[0].text : '');
        if (!txt.replace(/\|/g, '').trim()) return;
        let lines = txt.split('|').map((s) => s.trim()).filter(Boolean);
        let size = Math.min(150, ...lines.map((l) => M.fit(g, l, 1340, { family: FD, weight: 700 }, 40, 160)));
        // long lines re-wrap rather than shrink below a readable display size
        if (size < 80) for (const s2 of [110, 100, 90, 80]) { const rw = M.wrap(g, lines.join(' '), 1340, { size: s2, family: FD, weight: 700 }); lines = rw; size = s2; if (rw.length <= 3) break; }
        const hasK = !!String(cue.kicker || '').trim(), hasD = !!String(cue.date || '').trim();
        const dS = 62, kS = 28;
        const h = (hasK ? kS + 34 : 0) + lines.length * size * 1.02 + (hasD ? 20 + dS : 0);
        const w = Math.max(...lines.map((l) => M.measure(g, l, { size, family: FD, weight: 700 })));
        const [a, b] = blobAB(w, h, 110);
        const cx = W / 2, cy = MG + 40 + b;
        const sc = M.ease.outBack(clamp(lt / 0.45));
        blob(g, cx, cy, a, b, sc * (1 + 0.01 * c.beat), 4, RIM[CUR.field], t);
        if (sc > 0.06) {
          g.save(); g.translate(cx, cy); g.scale(sc, sc); g.translate(-cx, -cy);
          let y = cy - h / 2;
          if (hasK) { if (lt > 0.55) label(g, cue.kicker, cx, y + kS, kS, C.redTx, { tr: 0.16 }); y += kS + 34; }
          let wi = 0;
          lines.forEach((l) => {
            const L = M.layoutWords(g, l.split(' ').map((ww) => ({ w: ww, s: cue.t0 + 0.35 + 0.16 * wi++ })), { size, family: FD, weight: 700, maxW: 5000, align: 'center' });
            drawWords(g, { s: size, L }, cx, y + size * 0.76, t, {});
            y += size * 1.02;
          });
          if (hasD) scaled(g, cx, y + 20 + dS * 0.5, M.ease.outBack(clamp((lt - 1.1) / 0.25)), () => M.text(g, cue.date, cx, y + 20 + dS * 0.78, { size: dS, family: FD, weight: 600, color: C.redTx, align: 'center' }));
          g.restore();
        }
        // the details: each one in its own small painted dot-pill, two rows
        const sub = cue.sub ? cue.sub.split(' · ').map((s) => s.trim()).filter(Boolean) : [];
        const yA = cy + b + 30 + 80, rowGap = 100;
        const pw = (s) => M.measure(g, s, { size: 30, family: FN, weight: 700 }) + 70;
        let rows = [sub.slice(0, 2), sub.slice(2)];
        // more than four details, or a row too wide: pack greedily into rows that fit the frame
        if (sub.length > 4 || rows.some((r) => r.reduce((p, s) => p + pw(s) + 70, -70) > W - 2 * MG)) {
          rows = [[]]; let acc = -70;
          for (const s of sub) { const ww = pw(s) + 70; if (rows[rows.length - 1].length && acc + ww > W - 2 * MG) { rows.push([]); acc = -70; } rows[rows.length - 1].push(s); acc += ww; }
        }
        let n = 0;
        rows.forEach((row, ri) => {
          const ws = row.map((s) => M.measure(g, s, { size: 30, family: FN, weight: 700 }) + 70);
          const tot = ws.reduce((p, q) => p + q, 0) + (row.length - 1) * 70;
          let x = W / 2 - tot / 2;
          row.forEach((s, j) => {
            const a2 = ws[j] / 2, cxp = x + a2, cyp = Math.min(H - MG - 36 - Math.max(0, rows.length - 2 - ri) * 76, yA + ri * rowGap);   // a third row lifts the ones above it
            const p = M.ease.outBack(clamp((lt - 1.5 - n * 0.15) / 0.3)); n++;
            blob(g, cxp, cyp, a2, 34, p, 12 + j + ri, null, t);
            scaled(g, cxp, cyp, p, () => M.text(g, s, cxp, cyp + 11, { size: 30, family: FN, weight: 700, color: C.black, align: 'center' }));
            x += ws[j] + 70;
          });
        });
      },
    },
    post(g, c) {
      if (!CUR || CUR.field !== 'mirror') {
        if (!WEAVEPAT) WEAVEPAT = mk(W, H, (x) => { x.fillStyle = x.createPattern(WEAVE, 'repeat'); x.fillRect(0, 0, W, H); });
        g.drawImage(WEAVEPAT, 0, 0);   // static canvas weave (its thread noise is the grain)
      }
    },
  };
})();
