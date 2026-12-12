/* STYLE: pixel — true low-res pixel art on a prairie-sunset palette.
 * Everything is drawn into a 320×180 canvas and blitted ×6 nearest-neighbour (1 px = 6 screen px).
 * 16 fixed colours, 4×4 Bayer dithering for every gradient, integer positions, blink not fade.
 * Type: Silkscreen (lyrics/titles) and Press Start 2P (labels, numbers), rasterised then
 * alpha-thresholded so every glyph edge is a whole pixel, with a 1 px ink outline + drop shadow.
 * World: dithered sky that changes time of day by section, parallax skyline with windows that
 * light on beats, a furrowed prairie, sun with stepped rays in choruses, rain + lightning in the bridge.
 * Karaoke: a pixel ball hops word to word and lands on each sung word's timestamp.
 */
(function () {
  const LW = 320, LH = 180, SC = 6, MG = 16, HZ = 150; // low-res frame, scale, 96 px safe margin, horizon
  const P = {
    ink: '#0e0c17', night: '#1a1d3a', navy: '#26305e', slate: '#4a4e6e', grey: '#8a8ca6', cream: '#f4ecd8',
    plum: '#5a2748', rust: '#b8452e', orange: '#f08a32', gold: '#f6c84a', butter: '#fbe9a0', wheat: '#c9a25a',
    field: '#3e6b3a', sage: '#7fa35a', teal: '#3f7fa0', ice: '#a8e0e8',
  };
  const HUD = 'Press Start 2P', LY = 'Silkscreen';
  const M = window.M;
  const TL = window.TIMELINE;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const bay = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];
  const H = (a, b = 0) => M.hash(a * 13.17 + b * 71.3);
  const step = (t, fps = 15) => Math.floor(t * fps) / fps; // "on twos"

  // ---------- low-res frame ----------
  const lo = mk(LW, LH), L = lo.getContext('2d', { willReadFrequently: true });
  L.imageSmoothingEnabled = false;
  const tmpA = mk(LW, LH), A = tmpA.getContext('2d', { willReadFrequently: true });
  const tmpB = mk(LW, LH), B = tmpB.getContext('2d', { willReadFrequently: true });

  // ---------- thresholded pixel text (cached bitmaps) ----------
  const scr = mk(1400, 120), sx = scr.getContext('2d', { willReadFrequently: true });
  const TC = new Map(), INK = rgb(P.ink);
  function bm(str, fam, size, col, outline = true) {
    const k = str + '|' + fam + '|' + size + '|' + col + '|' + outline;
    let r = TC.get(k); if (r) return r;
    sx.font = `400 ${size}px "${fam}"`; sx.textBaseline = 'alphabetic'; sx.textAlign = 'left';
    if ('letterSpacing' in sx) sx.letterSpacing = '0px';
    const m = sx.measureText(str);
    const asc = Math.ceil(Math.max(m.actualBoundingBoxAscent, 1)), desc = Math.ceil(Math.max(m.actualBoundingBoxDescent, 0));
    const pad = 3, w = Math.ceil(m.width) + pad * 2 + 2, h = asc + desc + pad * 2 + 1;
    sx.clearRect(0, 0, w, h); sx.fillStyle = '#fff'; sx.fillText(str, pad, pad + asc);
    const src = sx.getImageData(0, 0, w, h).data, mask = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) mask[i] = src[i * 4 + 3] >= 128 ? 1 : 0;
    const oc = mk(w, h), og = oc.getContext('2d'), id = og.createImageData(w, h), d = id.data, C = rgb(col);
    const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h) ? mask[y * w + x] : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; let c = null;
      if (mask[i]) c = C;
      else if (outline) {
        let n = 0;
        for (let dy = -1; dy <= 1 && !n; dy++) for (let dx = -1; dx <= 1 && !n; dx++) if (at(x + dx, y + dy) || at(x + dx, y + dy - 1)) n = 1;
        if (n) c = INK;
      }
      if (c) { d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
    }
    og.putImageData(id, 0, 0);
    r = { c: oc, w: Math.round(m.width), ox: pad, oy: pad + asc, asc };
    TC.set(k, r); return r;
  }
  const tw = (str, fam, size) => { sx.font = `400 ${size}px "${fam}"`; return Math.round(sx.measureText(str).width); };
  function T(g, str, x, y, fam, size, col, outline = true) { const b = bm(str, fam, size, col, outline); g.drawImage(b.c, Math.round(x) - b.ox, Math.round(y) - b.oy); return b.w; }
  const CAP = (fam, size) => fam === LY ? Math.round(size * 0.63) : size; // cap height in low-res px
  // a word wider than the row is broken into hyphenated pieces (never runs off the frame)
  function splitWord(w, fam, size, maxW) {
    if (tw(w, fam, size) <= maxW) return [w];
    const out = []; let cur = '';
    for (const ch of w) { if (cur && tw(cur + ch + '-', fam, size) > maxW) { out.push(cur + '-'); cur = ch; } else cur += ch; }
    if (cur) out.push(cur); return out;
  }
  function wrapW(str, fam, size, maxW) {
    const words = String(str == null ? '' : str).split(' ').filter(Boolean).flatMap((w) => splitWord(w, fam, size, maxW)), rows = []; let line = '';
    for (const w of words) { const test = line ? line + ' ' + w : w; if (tw(test, fam, size) > maxW && line) { rows.push(line); line = w; } else line = test; }
    if (line) rows.push(line); return rows;
  }
  // a gold "shine" band sweeping a text bitmap in a whole-pixel staircase
  function shine(g, str, x, y, fam, size, prog) {
    if (prog <= 0 || prog >= 1) return;
    const b = bm(str, fam, size, P.butter, true), w = b.c.width, h = b.c.height;
    const bx = Math.round(-h + (w + h * 2) * prog);
    for (let j = 0; j < h; j += 2) {
      g.save(); g.beginPath(); g.rect(Math.round(x) - b.ox + bx - (j >> 1), Math.round(y) - b.oy + j, 5, 2); g.clip();
      g.drawImage(b.c, Math.round(x) - b.ox, Math.round(y) - b.oy); g.restore();
    }
  }
  // blink-in (on, on, off, on…) and blink-out (last 0.2 s toggles at 20 Hz)
  const blinkIn = (lt) => lt >= 0 && !(lt >= 2 / 30 && lt < 3 / 30);
  const blinkOut = (lt, end) => lt < end - 0.2 || (lt < end && Math.floor((end - lt) * 20) % 2 === 1);
  const vis = (lt, start, end) => blinkIn(lt - start) && blinkOut(lt, end);

  // ---------- primitives ----------
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  // pixel panel: clipped corners, 1 px cream border, ink fill, 2 px hard shadow
  function panel(g, x, y, w, h, fill = P.ink, edge = P.cream) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    R(g, x + 2, y + 2, w, h, P.ink);
    R(g, x + 1, y, w - 2, h, edge); R(g, x, y + 1, w, h - 2, edge);
    R(g, x + 1, y + 1, w - 2, h - 2, fill);
  }
  const SPR = {
    ball: ['.ooo.', 'obboo', 'ooooo', 'ooooo', '.ooo.'],
    squash: ['.ooooo.', 'obbooooo'.slice(0, 7), '.ooooo.'],
    arrow: ['o...', 'oo..', 'ooo.', 'oo..', 'o...'],
    down: ['ooooo', '.ooo.', '..o..'],
    note: ['..oo', '..o.', '..o.', 'ooo.', 'oo..'],
    star4: ['.o.', 'ooo', '.o.'],
  };
  function spr(g, rows, x, y, map, outline = true) {
    x = Math.round(x); y = Math.round(y);
    if (outline) { g.fillStyle = P.ink; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') g.fillRect(x + i - 1, y + j - 1, 3, 3); }); }
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch !== '.') { g.fillStyle = map[ch]; g.fillRect(x + i, y + j, 1, 1); } } });
  }

  // ---------- world: sky states ----------
  const ST = {
    night: { sky: [P.ink, P.night, P.navy], far: P.night, near: P.ink, ground: [P.night, P.ink, P.navy], stars: 1, win: [P.gold, P.butter] },
    dusk: { sky: [P.night, P.navy, P.plum, P.rust], far: P.plum, near: P.ink, ground: [P.plum, P.night, P.rust], stars: 0.5, win: [P.gold, P.butter] },
    pre: { sky: [P.night, P.navy, P.plum, P.rust, P.orange], ghost: P.slate, far: P.plum, near: P.ink, ground: [P.rust, P.plum, P.orange], stars: 0.2, sun: 'low', win: [P.gold, P.butter] },
    chorus: { sky: [P.night, P.night, P.plum, P.rust, P.orange], ghost: P.plum, far: P.rust, near: P.ink, ground: [P.wheat, P.rust, P.gold], stars: 0, sun: 'high', win: [P.gold, P.butter], hard: 1 },
    day: { sky: [P.night, P.navy, P.teal, P.ice], far: P.navy, near: P.ink, ground: [P.field, P.ink, P.sage], stars: 0, win: [P.gold, P.ice] },
    storm: { sky: [P.ink, P.night, P.slate], far: P.night, near: P.ink, ground: [P.night, P.ink, P.slate], stars: 0, rain: 1, win: [P.gold, P.butter] },
    gold: { sky: [P.night, P.plum, P.plum, P.rust, P.orange, P.gold], ghost: P.rust, far: P.rust, near: P.ink, ground: [P.wheat, P.rust, P.butter], stars: 0, sun: 'set', win: [P.butter, P.gold], hard: 1 },
    cta: { sky: [P.ink, P.night, P.navy, P.plum], far: P.night, near: P.ink, ground: [P.night, P.ink, P.plum], stars: 1, win: [P.gold, P.butter] },
  };
  const skyCache = {};
  function skyCanvas(name) {
    if (skyCache[name]) return skyCache[name];
    const s = ST[name], c = mk(LW, LH), g = c.getContext('2d'), id = g.createImageData(LW, LH), d = id.data;
    const cols = s.sky.map(rgb), n = cols.length - 1;
    for (let y = 0; y < LH; y++) {
      const f = M.clamp(y / (HZ - 4)) * n, k = Math.min(n - 1, Math.floor(f));
      const fr = M.clamp(((f - k) - 0.25) / 0.5); // hard bands, dithered only in the middle of each step
      for (let x = 0; x < LW; x++) { const cc = fr > bay(x, y) ? cols[k + 1] : cols[k], i = (y * LW + x) * 4; d[i] = cc[0]; d[i + 1] = cc[1]; d[i + 2] = cc[2]; d[i + 3] = 255; }
    }
    g.putImageData(id, 0, 0);
    // ground: base, furrows converging on a vanishing point, 1 px horizon highlight
    const [g0, g1, hl] = s.ground;
    g.fillStyle = g0; g.fillRect(0, HZ, LW, LH - HZ);
    g.fillStyle = g1;
    for (let y = HZ + 1; y < LH; y++) {
      const depth = (y - HZ) / (LH - HZ);
      for (let k = -14; k <= 14; k++) { const x = Math.round(160 + k * 34 * depth * 1.6); g.fillRect(x, y, Math.max(1, Math.round(depth * 2)), 1); }
      if (((y - HZ) * (y - HZ)) % 7 === 0) for (let x = 0; x < LW; x++) if (bay(x, y) < 0.5) g.fillRect(x, y, 1, 1);
    }
    g.fillStyle = hl; for (let x = 0; x < LW; x++) if (bay(x, HZ) < 0.6) g.fillRect(x, HZ, 1, 1);
    skyCache[name] = c; return c;
  }

  // skyline layers (seeded silhouettes, wrapped)
  function skyline(seed, width, base, hmin, hmax, tall) {
    const r = M.rng(seed), b = []; let x = 0;
    while (x < width) {
      const w = 8 + Math.floor(r() * 14), h = hmin + Math.floor(r() * (hmax - hmin)) + (r() < tall ? 14 + Math.floor(r() * 12) : 0);
      b.push({ x, w, h, roof: Math.floor(r() * 4), seed: Math.floor(r() * 1e6) }); x += w + (r() < 0.3 ? 2 + Math.floor(r() * 4) : 0);
    }
    const wins = [];
    for (const k of b) for (let wy = base - k.h + 3; wy < base - 3; wy += 4) for (let wx = k.x + 2; wx < k.x + k.w - 2; wx += 3) wins.push({ x: wx, y: wy, s: H(wx * 3.1, wy * 1.7 + seed) });
    return { b, width: x, base, wins };
  }
  const FAR = skyline(11, 520, HZ + 1, 10, 30, 0.2), NEAR = skyline(29, 640, HZ + 3, 6, 22, 0.18);
  const layerCache = {};
  function layerCanvas(Ly, col, key) {
    const k = key + col; if (layerCache[k]) return layerCache[k];
    const c = mk(Ly.width, LH), g = c.getContext('2d'); g.fillStyle = col;
    for (const k2 of Ly.b) {
      g.fillRect(k2.x, Ly.base - k2.h, k2.w, k2.h);
      if (k2.roof === 1) g.fillRect(k2.x + (k2.w >> 1), Ly.base - k2.h - 5, 1, 5);           // antenna
      if (k2.roof === 2) g.fillRect(k2.x + 2, Ly.base - k2.h - 2, k2.w - 4, 2);                // step
      if (k2.roof === 3) { g.fillRect(k2.x + 3, Ly.base - k2.h - 3, 3, 3); }                   // water tank
    }
    layerCache[k] = c; return c;
  }
  function drawLayer(g, Ly, col, key, off) {
    const c = layerCanvas(Ly, col, key), o = ((Math.round(off) % Ly.width) + Ly.width) % Ly.width;
    g.drawImage(c, -o, 0); if (Ly.width - o < LW) g.drawImage(c, Ly.width - o, 0);
  }

  // stars (fixed seeded positions, blink on beats)
  const STARS = []; { const r = M.rng(5); for (let i = 0; i < 70; i++) STARS.push({ x: Math.floor(r() * LW), y: Math.floor(r() * 104), big: r() < 0.12, s: r() }); }
  // sun sprite: dithered disc, highlight top-left, rim bottom-right, dithered glow ring
  const sunCache = {};
  function sunCanvas(r) {
    if (sunCache[r]) return sunCache[r];
    const S = r * 2 + 28, c = mk(S, S), g = c.getContext('2d'), cx = S >> 1;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const dx = i - cx + 0.5, dy = j - cx + 0.5, d = Math.hypot(dx, dy);
      let col = null;
      if (d <= r) { const u = (dx + dy) / (r * 1.6); col = u < -0.45 ? (bay(i, j) < 0.6 ? P.butter : P.gold) : u > 0.5 ? (bay(i, j) < 0.5 ? P.orange : P.gold) : P.gold; }
      else if (d <= r + 12) { const a = 1 - (d - r) / 12; if (a * 0.55 > bay(i, j)) col = P.orange; }
      if (col) { g.fillStyle = col; g.fillRect(i, j, 1, 1); }
    }
    sunCache[r] = c; return c;
  }
  function rays(g, cx, cy, r0, r1, phase, col) {
    g.fillStyle = col;
    for (let k = 0; k < 12; k++) {
      const a = phase + k * Math.PI / 6;
      for (let d = r0; d < r1; d += 2) { const x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d); if (y < HZ - 2) g.fillRect(x, y, 1, 1); }
    }
  }
  // rain drops (seeded, stepped on twos)
  const RAIN = []; { const r = M.rng(77); for (let i = 0; i < 90; i++) RAIN.push({ x: r() * 400, y: r() * LH, v: 110 + r() * 60, l: 2 + Math.floor(r() * 3) }); }

  // state keys from the timeline (section → time of day)
  const MAIN = TL.cues.filter((c) => c.type !== 'caption').sort((a, b) => a.t0 - b.t0);
  // verses before the first chorus are dusk, later ones day; cards after the last chorus are golden hour.
  // A film with no sung sections (narration, explainer) walks through the times of day cue by cue instead.
  const SEC = { pre: 'pre', chorus: 'chorus', call: 'night', bridge: 'storm', outro: 'gold' };
  const LYR = MAIN.filter((c) => c.type === 'lyric'), CHO = LYR.filter((c) => c.section === 'chorus');
  const FIRST_CHO = CHO.length ? CHO[0].t0 : Infinity;
  const LAST_CHO = CHO.length ? Math.max(...CHO.map((c) => c.t1)) : (TL.duration || 1e9) * 0.78;
  const SUNG = LYR.some((c) => c.section === 'verse' || SEC[c.section]);
  const CYC = ['dusk', 'pre', 'day', 'chorus', 'gold'];
  const KEYS = []; {
    let cur = 'night', ci = 0;
    for (const c of MAIN) {
      let s = cur;
      if (c.type === 'title') s = 'night';
      else if (c.type === 'cta') s = 'cta';
      else if (!SUNG) s = CYC[ci++ % CYC.length];
      else if (c.type === 'lyric') s = c.section === 'verse' ? (c.t0 < FIRST_CHO ? 'dusk' : 'day') : SEC[c.section] || cur;
      else if (c.t0 >= LAST_CHO) s = 'gold';
      if (!KEYS.length || s !== cur) KEYS.push({ t: c.t0, s, cue: c });
      cur = s;
    }
  }
  const DISS = 0.4;
  // prebuild the cached world layers at load so no frame pays for them
  for (const k of Object.keys(ST)) { skyCanvas(k); layerCanvas(FAR, ST[k].far, 'f'); layerCanvas(NEAR, ST[k].near, 'n'); }
  [15, 19].forEach(sunCanvas);
  const curState = (t) => { let k = 0; for (let i = 0; i < KEYS.length; i++) if (KEYS[i].t <= t) k = i; return ST[KEYS.length ? KEYS[k].s : 'night']; };

  function world(g, name, c, key) {
    const s = ST[name], { t, M } = c, TT = step(t);
    const dbi = M.lastOf(M.A.downbeats, t), db = dbi >= 0 ? M.A.downbeats[dbi] : 0, sinceDown = t - db;
    const shake = s.hard && sinceDown < 2 / 30 ? 1 : 0;
    g.fillStyle = P.ink; g.fillRect(0, 0, LW, LH);
    g.save(); g.translate(0, shake);
    g.drawImage(skyCanvas(name), 0, 0);
    // lightning on bridge downbeats
    if (s.rain && dbi >= 0 && H(dbi, 3) > 0.45 && sinceDown < 0.1) {
      g.fillStyle = P.slate; for (let y = 0; y < HZ; y += 1) for (let x = (y & 1); x < LW; x += 2) g.fillRect(x, y, 1, 1);
      g.fillStyle = P.ice; let lx = 40 + Math.floor(H(dbi, 9) * 240), ly = 0; const r = M.rng(dbi * 31);
      while (ly < 110) { const nx = lx + Math.floor(r() * 7) - 3; for (let k = 0; k < 6; k++) g.fillRect(Math.round(M.lerp(lx, nx, k / 6)), ly + k, 1, 1); lx = nx; ly += 6; }
    }
    // stars: blink, seeded per beat
    if (s.stars) {
      const bi = c.beatIdx;
      for (let i = 0; i < STARS.length; i++) {
        const st = STARS[i]; if (st.s > s.stars) continue;
        const on = H(i, Math.floor((bi + i * 3) / 4)) > 0.18;
        if (!on) continue;
        if (st.big && H(i, bi) > 0.5) spr(g, SPR.star4, st.x - 1, st.y - 1, { o: P.butter }, false);
        else { g.fillStyle = st.big ? P.butter : (i % 3 ? P.grey : P.cream); g.fillRect(st.x, st.y, 1, 1); }
      }
      // shooting star on some downbeats
      if (dbi >= 0 && H(dbi, 17) > 0.8 && sinceDown < 0.5) {
        const u = sinceDown / 0.5, sx0 = 60 + Math.floor(H(dbi, 5) * 200), sy0 = 10 + Math.floor(H(dbi, 6) * 30);
        for (let k = 0; k < 6; k++) { const x = Math.round(sx0 + u * 60 - k * 2), y = Math.round(sy0 + u * 20 - k * 0.67); g.fillStyle = k < 2 ? P.cream : P.grey; g.fillRect(x, y, 1, 1); }
      }
    }
    // sun
    if (s.sun) {
      const cue = key ? key.cue : c.cue;
      let sx0 = 282, sy0 = 104, r = 15;
      if (s.sun === 'low') { sx0 = 270; const u = cue ? M.clamp((t - cue.t0) / (cue.t1 - cue.t0)) : 0; sy0 = Math.round(M.lerp(156, 128, u)); r = 15; }
      if (s.sun === 'set') { sx0 = 268; sy0 = 124; r = 19; }
      // keep the sun out of the lyric's words: slide it to the nearest clear height (stable for the whole cue),
      // and mask its rays and glow off every word box
      const bx = sunBox(t);
      if (bx) {
        const hit = (y) => bx.some((b) => sx0 + r + 2 >= b[0] && sx0 - r - 2 <= b[2] && y + r + 2 >= b[1] && y - r - 2 <= b[3]);
        if (hit(sy0)) {
          let best = null;
          for (let d = 1; d < 140 && best === null; d++) for (const y of [sy0 - d, sy0 + d]) if (best === null && y >= r + 4 && y <= HZ + r && !hit(y)) best = y;
          sy0 = best === null ? HZ + r + 14 : best;
        }
      }
      const bi = Math.max(0, c.beatIdx);
      if (bx) { g.save(); g.beginPath(); g.rect(0, 0, LW, LH); for (const b of bx) g.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]); g.clip('evenodd'); }
      rays(g, sx0, sy0, r + 6, r + 26, (bi % 12) * Math.PI / 36, s.sun === 'low' ? P.gold : P.butter);
      const sc = sunCanvas(r); g.drawImage(sc, sx0 - (sc.width >> 1), sy0 - (sc.width >> 1));
      if (bx) g.restore();
    }
    // far skyline, ground, near skyline + windows
    drawLayer(g, FAR, s.far, 'f', TT * 3);
    g.drawImage(skyCanvas(name), 0, HZ, LW, LH - HZ, 0, HZ, LW, LH - HZ);
    const noff = TT * 8; drawLayer(g, NEAR, s.near, 'n', noff);
    const o = ((Math.round(noff) % NEAR.width) + NEAR.width) % NEAR.width, bi = c.beatIdx;
    for (let i = 0; i < NEAR.wins.length; i++) {
      const w = NEAR.wins[i]; let x = w.x - o; if (x < -2) x += NEAR.width; if (x < 0 || x >= LW) continue;
      let lit;
      if (s.hard) lit = sinceDown < 0.1 + w.s * 1.4;                          // flood on the downbeat, drain over the bar
      else lit = H(i, Math.floor((bi + (i % 4)) / 4)) > 0.62;                   // windows toggle on beats
      if (lit) { g.fillStyle = w.s > 0.7 ? s.win[1] : s.win[0]; g.fillRect(x, w.y, 1, 2); }
    }
    // rain
    if (s.rain) {
      g.fillStyle = P.grey;
      for (const d of RAIN) { const x = Math.round(((d.x - TT * 30) % 400 + 400) % 400) - 40, y = Math.round((d.y + TT * d.v) % (LH + 10)) - 5; for (let k = 0; k < d.l; k++) g.fillRect(x - (k >> 1), y + k, 1, 1); }
    }
    g.restore();
  }

  function paintWorld(c) {
    const t = c.t; let k = 0;
    if (!KEYS.length) { world(L, 'night', c, null); return; }
    for (let i = 0; i < KEYS.length; i++) if (KEYS[i].t <= t) k = i;
    const cur = KEYS[k], lt = t - cur.t;
    if (k > 0 && lt < DISS) {
      // Bayer dissolve between the two worlds, 8 stepped levels
      world(A, KEYS[k - 1].s, c, KEYS[k - 1]); world(B, cur.s, c, cur);
      const u = Math.floor((lt / DISS) * 8) / 8;
      const da = A.getImageData(0, 0, LW, LH), db = B.getImageData(0, 0, LW, LH), a = da.data, b = db.data;
      for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) if (u > bay(x, y)) { const i = (y * LW + x) * 4; a[i] = b[i]; a[i + 1] = b[i + 1]; a[i + 2] = b[i + 2]; }
      L.putImageData(da, 0, 0);
    } else world(L, cur.s, c, cur);
  }

  // ---------- layout helpers ----------
  // captions are a lower third; other text lifts above the one on screen (only when it would collide)
  const capCache = new Map();
  function capLay(cue) {
    if (capCache.has(cue)) return capCache.get(cue);
    const rows = wrapW(cue.text, HUD, 8, MAXW - 16).slice(0, 4);
    const w = Math.max(0, ...rows.map((r) => tw(r, HUD, 8))) + 16, h = rows.length * 12 + 9;
    const r = { rows, w, h, y0: LH - MG - h }; capCache.set(cue, r); return r;
  }
  const CAPS = TL.cues.filter((c) => c.type === 'caption' && c.text);
  // highest caption top over [a, b) (stable for a whole line or card, so text never jumps mid-cue)
  const capTop = (a, b = a + 1e-3) => { let y = LH; for (const c of CAPS) if (c.t0 < b && c.t1 > a) y = Math.min(y, capLay(c).y0); return y; };
  const bottomIn = (cue) => Math.min(LH - MG, capTop(cue.t0, cue.t1) - 6);
  // a small text row already said by a caption on screen at the same time is shown once (in the caption)
  const norm = (x) => String(x == null ? '' : x).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const inCap = (str, cue) => { const n = norm(str); return n.length > 0 && CAPS.some((c) => c.t0 < cue.t1 && c.t1 > cue.t0 && norm(c.text).includes(n)); };
  const said = (str, cue) => (str && !inCap(str, cue) ? str : '');

  const lyricLay = new Map();
  function layLine(line, hero) {
    const key = line.text + '|' + !!hero; if (lyricLay.has(key)) return lyricLay.get(key);
    const maxW = LW - MG * 2 - 8;
    const words = line.words || [];
    const build = (size) => {
      const pitch = size === 32 ? 34 : size === 24 ? 26 : 18, cap = CAP(LY, size), sp = tw(' ', LY, size);
      const rows = [[]]; let x = 0, fit = true;
      for (const w of words) {
        const u0 = String(w.w).toUpperCase(); if (tw(u0, LY, size) > maxW) fit = false;
        for (const u of splitWord(u0, LY, size, maxW)) {
          const ww = tw(u, LY, size);
          if (x > 0 && x + ww > maxW) { rows.push([]); x = 0; }
          rows[rows.length - 1].push({ ...w, u, x, width: ww }); x += ww + sp;
        }
      }
      return { size, pitch, cap, rows, fit };
    };
    let best = null;
    for (const size of (hero ? [32, 24] : [24])) { best = build(size); if (best.rows.length <= 3) break; }
    if (!best.fit) best = build(16);                       // a word too long for the line: one size down, hyphenated if still too long
    // long lines page through in blocks of up to 3 rows, so nothing runs off the top or bottom
    const n = best.rows.length, per = n <= 4 ? n : Math.ceil(n / Math.ceil(n / 3));
    best.pages = [];
    for (let p = 0; p < n; p += per) {
      const rows = best.rows.slice(p, p + per), ws = [];
      rows.forEach((r, ri) => r.forEach((w) => ws.push({ ...w, ri })));
      best.pages.push({ words: ws, h: (rows.length - 1) * best.pitch + best.cap });
    }
    lyricLay.set(key, best); return best;
  }
  // the page on screen at t (switches just before its first word) placed above any caption
  function placeLine(lay, t, lead, line) {
    let pi = 0;
    for (let i = 1; i < lay.pages.length; i++) if (lay.pages[i].words.length && t >= lay.pages[i].words[0].s - lead - 0.25) pi = i;
    const pg = lay.pages[pi], ct = capTop(line.t0 - 0.3, line.t1 + 0.25);
    let top = Math.round(74 - pg.h / 2);
    if (top + pg.h > ct - 6) top = Math.max(MG, ct - 6 - pg.h);
    const words = pg.words.map((w) => ({ ...w, X: MG + w.x, Y: top + w.ri * lay.pitch + lay.cap, top: top + w.ri * lay.pitch }));
    return { size: lay.size, words, pi };
  }

  // word boxes (low-res px, padded for the ball) of every line and page of the lyric cue on screen at t
  const boxCache = new Map();
  function sunBox(t) {
    const cue = LYR.find((q) => q.t0 - 0.35 <= t && t < q.t1 + 0.3 && q.lines && q.lines.length);
    if (!cue) return null;
    if (boxCache.has(cue)) return boxCache.get(cue);
    let b = null;
    for (const line of cue.lines) {
      const lay = layLine(line, cue.hero);
      lay.pages.forEach((pg) => {
        if (!pg.words.length) return;
        const p = placeLine(lay, pg.words[0].s, 0.06, line);
        for (const w of p.words) {
          (b = b || []).push([w.X - 3, w.top - 12, w.X + w.width + 4, w.top + lay.cap + 4]);
        }
      });
    }
    boxCache.set(cue, b); return b;
  }

  function ball(g, lay, t, lead) {
    const ws = lay.words, n = ws.length; if (!n) return;
    const Lt = ws.map((w) => w.s - lead), pos = (w) => [w.X + Math.round(w.width / 2) - 2, w.top - (lay.size === 32 ? 9 : 8)];
    let x, y, land = -1;
    if (t < Lt[0]) {
      const u = M.clamp((t - (Lt[0] - 0.3)) / 0.3); if (u <= 0) return;
      const [x1, y1] = pos(ws[0]); x = M.lerp(MG - 4, x1, u); y = y1 - 12 * 4 * u * (1 - u) - (1 - u) * 6;
    } else {
      let k = 0; for (let i = 0; i < n; i++) if (Lt[i] <= t) k = i;
      const [x0, y0] = pos(ws[k]);
      if (k === n - 1) { x = x0; y = y0; land = Lt[k]; }
      else {
        const [x1, y1] = pos(ws[k + 1]), dt = Lt[k + 1] - Lt[k], hop = Math.min(dt, 0.36), hs = Lt[k + 1] - hop;
        if (t < hs) { x = x0; y = y0; land = Lt[k]; }
        else { const u = (t - hs) / hop, hgt = Math.min(10, 4 + hop * 16) * (ws[k + 1].top !== ws[k].top ? 0.6 : 1); x = M.lerp(x0, x1, u); y = M.lerp(y0, y1, u) - hgt * 4 * u * (1 - u); }
      }
    }
    const map = { o: P.orange, b: P.butter };
    if (land >= 0 && t - land < 2 / 30) spr(g, ['.ooooo.', 'obooooo', '.ooooo.'], Math.round(x) - 1, Math.round(y) + 2, map);
    else spr(g, SPR.ball, Math.round(x), Math.round(y), map);
  }

  // text stack for titles: largest Silkscreen size whose wrapped rows fit
  function fitStack(str, maxW, maxH, sizes = [40, 32, 24]) {
    const at = (s, maxRows) => {
      const rows = wrapW(str, LY, s, maxW), pitch = Math.round(s * 1.06), cap = CAP(LY, s);
      const h = (rows.length - 1) * pitch + cap;
      return rows.every((r) => tw(r, LY, s) <= maxW) && h <= maxH && rows.length <= maxRows ? { s, rows, pitch, cap, h } : null;
    };
    for (const s of sizes) { const r = at(s, 3); if (r) return r; }
    // long titles: 24 on four rows, then 16 (still 96 px on screen) on up to five, never smaller
    const r = at(24, 4) || at(16, 5); if (r) return r;
    const rows = wrapW(str, LY, 16, maxW), pitch = 17, cap = CAP(LY, 16);
    return { s: 16, rows, pitch, cap, h: (rows.length - 1) * pitch + cap };
  }
  const MAXW = LW - MG * 2 - 8;
  // small text on a solid ink dialog panel (navy edge) so it reads over the skyline
  function textPanel(rows, b0, pitch, show, colOf = () => P.cream) {
    if (!rows.length) return;
    const w = Math.max(...rows.map((r) => tw(r, HUD, 8))) + 8, h = (rows.length - 1) * pitch + 16;
    panel(L, MG, b0 - 12, w, h, P.ink, P.navy);
    rows.forEach((r, i) => { if (show(i)) T(L, r, MG + 4, b0 + i * pitch, HUD, 8, colOf(i), false); });
  }

  // progress bar: 1 px cream frame, orange fill stepping in whole blocks
  function bar(g, x, y, w, h, p) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w);
    R(g, x + 1, y + 1, w, h, P.ink); R(g, x, y, w, h, P.cream); R(g, x + 1, y + 1, w - 2, h - 2, P.ink);
    const cells = Math.floor((w - 4) / 4), on = Math.floor(cells * M.clamp(p));
    for (let k = 0; k < on; k++) R(g, x + 2 + k * 4, y + 2, 3, h - 4, P.orange);
  }

  window.STYLE = {
    name: 'pixel',
    fonts: [`400 8px "${HUD}"`, `400 16px "${HUD}"`, `400 8px "${LY}"`, `400 24px "${LY}"`],
    bg(g, c) {
      g.fillStyle = P.ink; g.fillRect(0, 0, c.W, c.H);
      paintWorld(c);
      // before the first cue, hold that cue in its settled state so frame 0 is already a finished card
      const f = MAIN[0], fn = f && this.cues[f.type];
      if (!c.cue && f && fn && c.t < f.t0) {
        const dur = f.t1 - f.t0;
        if (f.type === 'lyric') { const t2 = Math.max(c.t, ((f.lines || [])[0] || f).t0 - 0.3); fn.call(this, g, f, { ...c, t: t2, lt: t2 - f.t0, dur, u: 0 }); }
        else { const lt = Math.min(1.5, dur * 0.5); fn.call(this, g, f, { ...c, t: f.t0 + lt, lt, dur, u: lt / dur }); }
      }
    },
    cues: {
      title(g, cue, c) {
        const { lt, dur, t } = c, end = dur;
        const first = cue.t0 < 0.01;
        const st = fitStack(String(cue.text || ''), MAXW, 92, [40, 32, 24]);
        const kRows = cue.kicker ? wrapW(cue.kicker.toUpperCase(), HUD, 8, MAXW).slice(0, 2) : [];
        const kH = kRows.length ? kRows.length * 10 + 8 : 0;
        const sub0 = said(cue.sub, cue), subRows = sub0 ? wrapW(sub0, HUD, 8, MAXW).slice(0, 3) : [];
        const sH = subRows.length ? 12 + subRows.length * 12 : 0;
        const total = kH + st.h + sH, need = total + (first ? 13 : 0), lim = bottomIn(cue);
        let top = Math.max(MG + 4, Math.round(80 - total / 2));
        if (top + need > lim) top = Math.max(MG, lim - need);
        if (kRows.length && (first ? blinkOut(lt, end) : vis(lt, 0, end))) kRows.forEach((r, i) => T(L, r, MG, top + 8 + i * 10, HUD, 8, P.gold));
        // the row carrying the film's own key terms is the orange one; if every row has one, only the row with the longest key word
        const keyLen = st.rows.map((r) => Math.max(0, ...r.split(' ').filter((w) => M.key(w)).map((w) => w.length)));
        const keyRow = keyLen.map((n) => n > 0);
        if (st.rows.length > 1 && keyRow.every(Boolean)) { const m = keyLen.indexOf(Math.max(...keyLen)); keyRow.forEach((_, i) => { keyRow[i] = i === m; }); }
        let y = top + kH + st.cap;
        st.rows.forEach((row, i) => {
          const tin = first ? -1 : 0.12 + i * 0.12;
          const dl = lt - tin; if (dl < 0 || !blinkOut(lt, end)) { y += st.pitch; return; }
          const drop = dl < 0.2 ? (3 - Math.floor(dl * 15)) * 4 : 0;      // whole-pixel drop in 3 steps
          T(L, row, MG, y - drop, LY, st.s, keyRow[i] ? P.orange : P.cream);
          // shine sweep on the first downbeat after the reveal
          const db = M.A.downbeats.find((d) => d >= cue.t0 + 0.6 + i * 0.1);
          if (db !== undefined) shine(L, row, MG, y, LY, st.s, (t - db) / 0.5);
          // loading bar after a short last row
          if (i === st.rows.length - 1 && !first) {
            const rw = tw(row, LY, st.s), bx = MG + rw + 10, bw = LW - MG - 4 - bx;
            if (bw > 40) bar(L, bx, y - st.cap + Math.round(st.cap / 2) - 4, bw, 9, M.map(lt, 0.6, dur - 0.6));
          }
          y += st.pitch;
        });
        if (subRows.length && vis(lt, first ? 0 : 0.7, end)) textPanel(subRows, top + kH + st.h + 12 + 8, 12, () => true);
        // blinking start arrow on the opening card
        if (first && blinkOut(lt, end) && Math.floor(t * 2.5) % 2 === 0) spr(L, SPR.arrow, MG, top + kH + st.h + 12 + subRows.length * 12 + 6, { o: P.orange });
      },

      lyric(g, cue, c) {
        const { t } = c, lead = 0.06;
        if (!cue.lines || !cue.lines.length) return;
        const li = M.lineAt(cue, t), line = cue.lines[li];
        if (!line || t < line.t0 - 0.3) return;
        const next = cue.lines[li + 1], end = Math.min(line.t1 + 0.25, next ? next.t0 - 0.02 : Infinity);
        if (t > end) return;
        const lay = placeLine(layLine(line, cue.hero), t, lead, line);
        // blink out over the last 0.15 s
        if (t > end - 0.15 && Math.floor((end - t) * 20) % 2 === 0) return;
        // the line is never a ghost: its first word is lit as it enters, and when the film opens on a
        // lyric the whole first row is lit from frame 0 (the ball still hops across it)
        const open = cue === MAIN[0] && li === 0 && lay.pi === 0;
        lay.words.forEach((w, wi) => {
          const dl = t - (w.s - lead);
          if (dl < 0 && (wi === 0 || (open && w.ri === 0))) { T(L, w.u, w.X, w.Y, LY, lay.size, P.cream); return; }
          if (dl < 0) { T(L, w.u, w.X, w.Y, LY, lay.size, curState(t).ghost || P.grey, false); return; }
          const active = t < w.e + 0.05 && dl >= 0;
          const bump = dl < 2 / 30 ? 1 : 0;
          T(L, w.u, w.X, w.Y - bump, LY, lay.size, active ? P.orange : P.cream);
        });
        ball(L, lay, t, lead);
      },

      fact(g, cue, c) {
        const { lt, dur } = c, end = dur;
        const big = String(cue.big == null ? '' : cue.big);
        let size = 32; for (const s of [32, 24, 16, 8]) { size = s; if (tw(big, HUD, s) <= MAXW) break; }
        const kRows = cue.kicker ? wrapW(cue.kicker.toUpperCase(), HUD, 8, MAXW).slice(0, 2) : [];
        const kx = Math.max(0, kRows.length - 1) * 10;
        const lab0 = said(cue.label, cue), note0 = said(cue.note, cue);
        const labRows = lab0 ? wrapW(lab0, HUD, 8, MAXW).slice(0, 3) : [];
        const noteRows = note0 ? wrapW(note0, HUD, 8, MAXW).slice(0, 2) : [];
        const h = 8 + 14 + kx + size + 10 + 9 + 12 + labRows.length * 12 + noteRows.length * 14, lim = bottomIn(cue);
        let top = Math.max(MG + 4, Math.round(78 - h / 2));
        if (top + h > lim + 8) top = Math.max(MG, lim + 8 - h);   // h over-counts the panel by 8
        if (kRows.length && vis(lt, 0, end)) kRows.forEach((r, i) => T(L, r, MG, top + 8 + i * 10, HUD, 8, P.gold));
        const by = top + 8 + 14 + kx + size;
        if (blinkOut(lt, end) && big) {
          // letters pop one by one on 30 fps frames
          const n = Math.min(big.length, Math.floor((lt - 0.1) * 30) + 1);
          if (n > 0) T(L, big.slice(0, n), MG, by - (lt - 0.1 - (n - 1) / 30 < 1 / 30 ? 1 : 0), HUD, size, P.orange);
          const bw = Math.min(MAXW, Math.max(tw(big, HUD, size), 96));
          if (lt > 0.3) bar(L, MG, by + 8, bw, 9, M.map(lt, 0.35, Math.min(dur - 0.4, 1.6)));
        }
        const y = by + 8 + 9 + 14;
        const rowsP = labRows.concat(noteRows);
        if (rowsP.length && vis(lt, 0.45, end)) textPanel(rowsP, y, 12, (i) => i < labRows.length || vis(lt, 0.7, end), (i) => i < labRows.length ? P.cream : P.ice);
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c, end = dur;
        const items = cue.items || [];
        const i = M.lastOf(items, t); if (i < 0) return;
        const kRows = cue.kicker ? wrapW(cue.kicker.toUpperCase(), HUD, 8, MAXW).slice(0, 2) : [];
        if (kRows.length && vis(lt, 0, end)) kRows.forEach((r, k) => T(L, r, MG, MG + 12 + k * 10, HUD, 8, P.gold));
        if (!blinkOut(lt, end)) return;
        // inventory: one slot per item, filled as each item is collected
        const n = items.length, gap = 3, sw = Math.floor((MAXW + 8 - gap * (n - 1)) / n), sy = MG + 20 + Math.max(0, kRows.length - 1) * 10;
        items.forEach((it, k) => {
          const x = MG + k * (sw + gap);
          const got = k <= i && blinkIn(t - it.t);
          panel(L, x, sy, sw, 16, got ? P.navy : P.ink, k === i ? P.orange : (got ? P.cream : P.slate));
          if (got) {
            let lab = String(it.big == null ? '' : it.big); while (lab.length > 1 && tw(lab, LY, 8) > sw - 4) lab = lab.slice(0, -1);
            T(L, lab, x + Math.round((sw - tw(lab, LY, 8)) / 2), sy + 11, LY, 8, P.cream, false);
          }
        });
        // the current item, big
        const it = items[i], dl = t - it.t, big = String(it.big == null ? '' : it.big);
        if (!blinkIn(dl)) return;
        let size = 32; for (const s2 of [32, 24, 16, 8]) { size = s2; if (tw(big, HUD, s2) <= MAXW) break; }
        const cnt = String(i + 1) + '/' + n, cw = tw(cnt, HUD, 8);
        const lab = it.label && !inCap(it.label, { t0: it.t, t1: (items[i + 1] || cue).t || cue.t1 }) ? wrapW(String(it.label).toUpperCase(), HUD, 8, MAXW - cw - 8).slice(0, 2) : [];
        const drop = dl < 0.2 ? (3 - Math.floor(dl * 15)) * 3 : 0;
        const by = Math.max(sy + 18 + size + 4, Math.min(98, bottomIn(cue) - 22 - Math.max(0, lab.length - 1) * 12));
        T(L, big, MG, by - drop, HUD, size, P.orange);
        if (dl > 0.08) lab.forEach((r, k) => T(L, r, MG, by + 20 + k * 12, HUD, 8, P.cream));
        T(L, cnt, LW - MG - 4 - cw, by + 20, HUD, 8, P.grey);
      },

      caption(g, cue, c) {
        const { lt, dur, t } = c;
        if (!cue.text) return;
        const { rows, w, h, y0 } = capLay(cue);
        if (!blinkOut(lt, dur)) return;
        const open = Math.min(1, Math.floor(lt * 30 + 1) / 4);
        panel(L, MG, y0, Math.max(6, w * open), h);
        if (open < 1) return;
        // words blink on, one per 30 fps frame
        const total = rows.reduce((a, r) => a + r.split(' ').length, 0); let shown = Math.floor((lt - 0.13) * 30) + 1, cnt = 0;
        rows.forEach((r, i) => {
          const ws = r.split(' '); const visW = ws.slice(0, Math.max(0, Math.min(ws.length, shown - cnt))); cnt += ws.length;
          if (visW.length) T(L, visW.join(' '), MG + 8, y0 + 12 + i * 12, HUD, 8, P.cream);
        });
        if (shown >= total && Math.floor(t * 3) % 2 === 0) spr(L, SPR.down, MG + w - 10, y0 + h - 6, { o: P.orange }, false);
      },

      cta(g, cue, c) {
        const { lt, t } = c;
        const kParts = cue.kicker ? cue.kicker.toUpperCase().split(' · ') : [];
        const kRows = [].concat(...kParts.map((k, i) => wrapW(k + (i < kParts.length - 1 ? ' ·' : ''), HUD, 8, MAXW))).slice(0, 3);
        // no end-card text: fall back to the film's own title
        const mainTitle = MAIN.find((x) => x.type === 'title' && x.text);
        const raw = String(cue.text || TL.title || (mainTitle && mainTitle.text) || '');
        const parts = raw.split('|').map((s2) => s2.trim()).filter(Boolean);
        let subRows = cue.sub ? wrapW(cue.sub, HUD, 8, MAXW) : [];
        const bh = 18;
        const layout = (size) => {
          const lines = parts.every((l) => tw(l, LY, size) <= MAXW) ? parts : [].concat(...parts.map((l) => wrapW(l, LY, size, MAXW)));
          const cap = CAP(LY, size), pitch = size === 16 ? 15 : 22;
          const y0 = MG + 8 + Math.max(0, kRows.length - 1) * 11 + 8 + cap;
          const yd = y0 + (lines.length - 1) * pitch + 7, ys = yd + (cue.date ? bh + 5 : 0);
          const bottom = subRows.length ? ys + subRows.length * 11 + 9 : ys - 5;
          return { size, lines, cap, pitch, y0, yd, ys, bottom };
        };
        let lay = null;
        for (const s2 of [32, 24]) { lay = layout(s2); if (parts.every((l) => tw(l, LY, s2) <= MAXW)) break; }
        if (lay.bottom > LH - MG) lay = layout(16);
        while (subRows.length > 1 && lay.bottom > LH - MG) { subRows = subRows.slice(0, -1); lay = layout(lay.size); }
        if (vis(lt, 0.1, 1e9)) kRows.forEach((r, i) => T(L, r, MG, MG + 8 + i * 11, HUD, 8, P.gold));
        const di = M.lastOf(M.A.downbeats, t), db = M.A.downbeats[di];
        let y = lay.y0;
        lay.lines.forEach((l, i) => {
          const dl = lt - 0.3 - i * 0.14;
          if (dl >= 0) {
            const drop = dl < 0.2 ? (3 - Math.floor(dl * 15)) * 4 : 0;
            T(L, l, MG, y - drop, LY, lay.size, P.cream);
            if (lt > 1.6 && di >= 0 && di % 2 === 0) shine(L, l, MG, y, LY, lay.size, (t - db - i * 0.08) / 0.55);
          }
          y += lay.pitch;
        });
        y = lay.yd;
        if (cue.date && lt > 0.9) {
          const dw = Math.min(MAXW, tw(cue.date, LY, 16) + 14), open = Math.min(1, Math.floor((lt - 0.9) * 30 + 1) / 4), ww = Math.round(dw * open);
          R(L, MG + 2, y + 2, ww, bh, P.ink); R(L, MG, y, ww, bh, P.orange);
          [[MG, y], [MG + ww - 1, y], [MG, y + bh - 1], [MG + ww - 1, y + bh - 1]].forEach(([x2, y2]) => R(L, x2, y2, 1, 1, P.ink));
          if (open >= 1) {
            T(L, cue.date, MG + 7, y + 14, LY, 16, P.ink, false);
            if (Math.floor(t * 2.5) % 2 === 0 && MG + dw + 11 < LW - MG) spr(L, SPR.arrow, MG + dw + 7, y + 6, { o: P.orange });
          }
        }
        if (subRows.length && lt > 1.3) textPanel(subRows, lay.ys + 12, 11, (i) => blinkIn(lt - 1.3 - i * 0.1));
      },
    },
    post(g, c) {
      g.imageSmoothingEnabled = false;
      g.drawImage(lo, 0, 0, LW * SC, LH * SC);
      // CRT scan rows: darken the last screen row of every low-res pixel row
      if (!this._scan) { const s = mk(1, SC), sg = s.getContext('2d'); sg.fillStyle = 'rgba(0,0,0,0.22)'; sg.fillRect(0, SC - 1, 1, 1); this._scan = g.createPattern(s, 'repeat'); }
      g.fillStyle = this._scan; g.fillRect(0, 0, c.W, c.H);
    },
  };
})();
