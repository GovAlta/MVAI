/* STYLE: livingscreencast — a screen recording that is not a recording.
 * Ported from Lemo-Opuscar "Living Screencast" (github.com/lemomo-ai/lemo-opuscar, MIT, (c) 2026 LemoLab).
 * Grammar kept from the source: a hi-res, redrawn app window floating on a soft wallpaper with a soft shadow;
 * a recording-software camera (zoom >= 1, spring push-ins, whip-pans with motion blur only on whips);
 * a low-res square-pixel mascot that lives in the hi-res UI, stands only on the top edges of real elements
 * (measured glyph tops, card edges, the composer, checkboxes), jumps with crouch, stretch, tuck, squash and
 * pixel dust, breathes on the beat and blinks irregularly; the cursor is the user (spring paths, click push);
 * frosted-glass caption pills; diegetic titles (empty-state heading, composer text); a theme switch that
 * takes over the whole film (dark bridge, circle reveal); the mascot goes to sleep on the finished item.
 * The mascot is an original 16x11 character (antenna, two feet), not the source's.
 * Accent: persimmon = the mascot and the things it marks (hero-word pixel underline, the CTA button).
 */
(function () {
  const W = 1920, H = 1080, TAU = Math.PI * 2;
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const SERIF = 'Instrument Serif', UI = 'Inter';
  const ACC = '#E5683A', ACC_D = '#B94E27', ACC_L = '#F7A27C', EYE = '#211D1A';
  const LIGHT = { dark: false, ink: '#1F1C19', sub: '#5F5850', faint: '#E9E4DC', win: '#FBFAF7', side: '#F3F0EA', bar: '#F5F2EC',
    line: 'rgba(40,30,20,0.11)', card: '#FFFFFF', bubA: '#FFFFFF', bubB: '#EFEAE2', comp: '#FFFFFF', row: '#E6E1D8', ph: '#DCD5CA',
    dust: '#C9BFAF', menu: 'rgba(255,255,255,0.42)', glass: 'rgba(252,250,247,0.80)', glassInk: '#1F1C19' };
  const DARK = { dark: true, ink: '#F2EEE8', sub: '#B5ADA2', faint: '#33312D', win: '#1D1C1A', side: '#242320', bar: '#22211F',
    line: 'rgba(255,255,255,0.09)', card: '#292825', bubA: '#2B2A27', bubB: '#363430', comp: '#282724', row: '#35332F', ph: '#403D38',
    dust: '#5E574E', menu: 'rgba(0,0,0,0.28)', glass: 'rgba(38,36,33,0.80)', glassInk: '#F3F0EA' };
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)

  // ---------- world geometry (the monitor is 1920x1080 world units; zoom >= 1) ----------
  const WIN = { x: 80, y: 76, w: 1760, h: 940 }, W2X = 2240, TB = 56, SB = 310;
  const PANE = { x: WIN.x + SB, y: WIN.y + TB, w: WIN.w - SB, h: WIN.h - TB };
  const PCX = PANE.x + PANE.w / 2;
  const COMP = { x: PANE.x + 60, y: 872, w: PANE.w - 120, h: 112 };
  // the dark theme takes over one stretch of the film: the bridge if the timeline has one, otherwise (long films only)
  // the plain lyric cue nearest 60 % of the running time; short films stay light
  const DARKC = (() => {
    const b = MAIN.find((c) => c.type === 'lyric' && c.section === 'bridge'); if (b) return b;
    if (!(TL.duration >= 90)) return null;
    const cand = MAIN.filter((c) => c.type === 'lyric' && !c.hero && c.t1 - c.t0 >= 8 && c.t0 > TL.duration * 0.3 && c.t1 < TL.duration * 0.88);
    cand.sort((a, b) => Math.abs((a.t0 + a.t1) / 2 - TL.duration * 0.6) - Math.abs((b.t0 + b.t1) / 2 - TL.duration * 0.6));
    return cand[0] || null;
  })();
  const DARK0 = DARKC ? DARKC.t0 : Infinity, DARK1 = DARKC ? DARKC.t1 : Infinity, REV = 0.6;

  // ---------- pre-baked layers ----------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  const SHADOW = mk((WIN.w + 240) / 2, (WIN.h + 240) / 2, (x, w, h) => {
    x.filter = 'blur(22px)'; x.fillStyle = 'rgba(60,35,20,0.34)'; M.rr(x, 60, 70, WIN.w / 2, WIN.h / 2, 12); x.fill();
  });
  const SHEEN = mk(256, 256, (x) => { const r = x.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 256, 256); });
  const SHEENW = mk(256, 256, (x) => { const r = x.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,170,110,1)'); r.addColorStop(0.55, 'rgba(255,150,90,0.3)'); r.addColorStop(1, 'rgba(255,150,90,0)'); x.fillStyle = r; x.fillRect(0, 0, 256, 256); });
  const BLUR = mk(960, 540, () => {});

  // ---------- the mascot: 16x11 square pixels ----------
  const SPR = {};
  function grid(eyes, arms, legs) {
    const P = new Map(), put = (c, r, v = 1) => P.set(c + ',' + r, v);
    for (let r = 2; r <= 8; r++) for (let c = 2; c <= 13; c++) if (!((r === 2 || r === 8) && (c === 2 || c === 13))) put(c, r, r === 8 ? 3 : 1);
    put(8, 1); put(8, 0, 3); put(9, 0, 3); put(3, 3, 4); put(4, 3, 4); put(3, 4, 4);
    if (arms === 'up') { for (const r of [2, 3, 4]) { put(0, r); put(1, r); put(14, r); put(15, r); } }
    else if (arms === 'wave') { for (const r of [5, 6]) { put(0, r); put(1, r); } for (const r of [1, 2, 3]) { put(14, r); put(15, r); } put(15, 0); }
    else for (const r of [5, 6]) for (const c of [0, 1, 14, 15]) put(c, r);
    const L = { stand: [[4, 2], [5, 2], [10, 2], [11, 2]], tuck: [[4, 1], [5, 1], [10, 1], [11, 1]], walkA: [[4, 2], [5, 2], [10, 1], [11, 1]], walkB: [[4, 1], [5, 1], [10, 2], [11, 2]], sit: [] }[legs] || [];
    for (const [c, h] of L) for (let r = 9; r < 9 + h; r++) put(c, r, 3);
    const E = { n: [[5, 4], [5, 5], [10, 4], [10, 5]], r: [[6, 4], [6, 5], [11, 4], [11, 5]], l: [[4, 4], [4, 5], [9, 4], [9, 5]],
      u: [[5, 3], [5, 4], [10, 3], [10, 4]], d: [[5, 5], [5, 6], [10, 5], [10, 6]], blink: [[5, 5], [10, 5]],
      happy: [[4, 5], [5, 4], [6, 5], [9, 5], [10, 4], [11, 5]], wide: [[5, 3], [5, 4], [5, 5], [10, 3], [10, 4], [10, 5]],
      shut: [[4, 5], [5, 5], [6, 5], [9, 5], [10, 5], [11, 5]] }[eyes] || [];
    for (const [c, r] of E) put(c, r, 2);
    return P;
  }
  const PCOL = { 1: ACC, 2: EYE, 3: ACC_D, 4: ACC_L };
  function sprite(eyes, arms, legs) {
    const k = eyes + arms + legs; if (SPR[k]) return SPR[k];
    return (SPR[k] = mk(16, 11, (x) => { for (const [key, v] of grid(eyes, arms, legs)) { const [c, r] = key.split(',').map(Number); x.fillStyle = PCOL[v]; x.fillRect(c, r, 1, 1); } }));
  }
  function pixart(rows, pal) { return mk(rows[0].length, rows.length, (x) => rows.forEach((row, r) => [...row].forEach((ch, c) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(c, r, 1, 1); } }))); }
  const SPARK = pixart(['..y..', '..y..', 'yy.yy', '..y..', '..y..'], { y: '#F2B92E' });
  const HEART = pixart(['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], { r: '#E0543A' });
  const CHECK = pixart(['.....g', '....gg', 'g..gg.', 'gggg..', '.gg...'], { g: '#2F9E4F' });
  const BANG = pixart(['.kkk.', 'kwwwk', 'kwkwk', 'kwkwk', 'kwwwk', 'kwkwk', 'kwwwk', '.kkk.'], { w: '#FFFFFF', k: EYE });
  const PX = 7;
  function blit(g, cv, x, y, px, flip) {
    g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(cv, 0, 0, cv.width * px, cv.height * px); g.restore();
  }

  // ---------- camera ----------
  const CZ = [[0, 1]], CX = [[0, 960]], CY = [[0, 546]], OX = [[0, 0]];
  const CUX = [[0, 1540]], CUY = [[0, 760]], CLICK = [];
  // whip between the two windows: a separate fast move (0.26 s), so the blur window is short
  function oxAt(t) {
    let v = 0;
    for (const [kt, o] of OX) { if (o === v) continue; const e = M.ease.inOutCubic(M.clamp((t - (kt - 0.12)) / 0.26)); if (e <= 0) break; v += (o - v) * e; if (e < 1) break; }
    return v;
  }
  // on a whip the in-window framing snaps with the whip instead of drifting behind it
  const WX = [];
  function camX(t) {
    let x = M.track(t, CX, 0.92, 1.55);
    for (let i = WX.length - 1; i >= 0; i--) {
      const [kt, target, until] = WX[i]; if (t < kt - 0.12) continue; if (t >= until) break;
      x += (target - x) * M.ease.inOutCubic(M.clamp((t - (kt - 0.12)) / 0.26)); break;
    }
    return x;
  }
  const CAMC = new Map();
  function cam(t) { let v = CAMC.get(t); if (v) return v; if (CAMC.size > 64) CAMC.clear(); v = camRaw(t); CAMC.set(t, v); return v; }
  function camRaw(t) { return { z: M.track(t, CZ, 0.92, 1.55), x: camX(t) + oxAt(t), y: M.track(t, CY, 0.92, 1.55) }; }
  function applyCam(g, k) { g.setTransform(k.z, 0, 0, k.z, 960 - k.x * k.z, 540 - k.y * k.z); }
  const toScreen = (k, x, y) => [(x - k.x) * k.z + 960, (y - k.y) * k.z + 540];
  // the sidebar is either fully inside the safe area or fully off-frame, never cut mid-glyph
  function fixCam(z, x, b0, b1) {
    for (; ; z = Math.max(1, z - 0.02)) {
      const lo = WIN.x + 20 + 864 / z, hi = WIN.x + SB + 960 / z;
      if (x <= lo || x >= hi) return [z, x];
      if ((b1 - lo) * z + 960 <= 1810 && (b0 - lo) * z + 960 >= 110) return [z, lo];
      if ((b0 - hi) * z + 960 >= 110 && (b1 - hi) * z + 960 <= 1810) return [z, hi];
      if (z <= 1.0001) return [1, lo];
    }
  }
  function camKey(t, z, x, y, bx0, bx1) {
    const ox = x > 2000 ? W2X : 0;
    const b0 = (bx0 ?? (PCX - 560 + ox)) - ox, b1 = (bx1 ?? (PCX + 560 + ox)) - ox;
    const [zz, xr] = fixCam(z, x - ox, b0, b1);
    CZ.push([t, zz]); CX.push([t, xr]); CY.push([t, y]); OX.push([t, ox]);
  }
  function curKey(t, x, y) { CUX.push([t, x]); CUY.push([t, y]); }
  // fit a world box on screen inside the safe area (top 120, bottom 850 to stay clear of captions)
  function frameBox(t, bx0, by0, bx1, by1, zPref, dx = 0) {
    const bw = bx1 - bx0, bh = by1 - by0;
    const z = Math.max(1, Math.min(zPref, 1640 / bw, 720 / bh));
    let cx = (bx0 + bx1) / 2 + dx;
    let cy = (by0 + by1) / 2;
    const lo = by1 - 310 / z, hi = by0 + 430 / z; cy = lo <= hi ? M.clamp(cy, lo, hi) : (lo + hi) / 2;
    camKey(t, z, cx, cy, bx0, bx1);
  }

  // ---------- theme / wallpaper ----------
  const WALL = { title: ['#F4E6DA', '#E7C3AC'], verse: ['#F2E5DA', '#E3C0A8'], fact: ['#EEE4DA', '#DCC4B2'], pre: ['#F6DDC6', '#E8AE88'],
    chorus: ['#F8D9CB', '#E39479'], call: ['#F2E3D4', '#DDB59A'], facts: ['#EDE6DC', '#D6C3B2'], outro: ['#F7E6C9', '#E7B983'], cta: ['#F6E8D3', '#E4BF96'] };
  const WALLD = ['#2B2521', '#4B3427'];
  const WK = [[], [], [], [], [], []];
  const hx = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function wallKey(cue) { return cue.type === 'lyric' ? (cue.section || 'verse') : cue.type === 'facts' ? 'facts' : cue.type; }
  function wallAt(t, th) {
    if (th.dark) return WALLD;
    const v = WK.map((k) => M.track(t, k, 1, 1.1));
    const f = (a) => `rgb(${a.map((q) => Math.round(M.clamp(q, 0, 255))).join(',')})`;
    return [f(v.slice(0, 3)), f(v.slice(3, 6))];
  }
  function isDark(t) { return t >= DARK0 && t < DARK1; }

  // ---------- layouts + global mascot path (built once, fonts are loaded before frame 0) ----------
  let READY = false, PRE = null;
  const LAY = new Map(); // key -> layout
  const STOPS = [];      // {t, x, y, pose, act}
  const lineHost = new Map();
  function measureTop(g, str, o) { g.font = M.font(o.size, o.family, o.weight); const m = g.measureText(str); return m.actualBoundingBoxAscent; }
  function layText(g, words, o, cx, cy) {
    // o: {family, weight, tracking, sizes, maxW, lineH, align, maxRows}
    let L, size;
    // first the tuned sizes at the tuned rows; long text then may take two more rows at a tighter pitch and smaller sizes
    // (down to o.minSize), so it always fits the frame instead of overflowing it
    const mr = o.maxRows || 2, lh2 = Math.min(o.lineH, 1.6), cand = o.sizes.map((s) => [s, o.lineH, mr, o.maxH || 600]);
    const last = o.sizes[o.sizes.length - 1];
    for (const s of o.sizes) cand.push([s, lh2, mr + 2, o.fitH || 600]);
    for (let s = Math.round(last * 0.92); s >= (o.minSize || 76); s = Math.round(s * 0.92)) cand.push([s, lh2, mr + 2, o.fitH || 600]);
    let lineH = o.lineH;
    for (const [s, lh, rows, mh] of cand) { size = s; lineH = lh; L = M.layoutWords(g, words, { size: s, family: o.family, weight: o.weight, tracking: o.tracking || 0, maxW: o.maxW, lineH: lh, align: o.align }); if (L.rows <= rows && (L.rows - 1) * s * lh + s * 0.73 <= mh) break; }
    const cap = size * (o.family === SERIF ? 0.68 : 0.73), pitch = size * lineH;
    const bh = (L.rows - 1) * pitch + cap, by = cy - bh / 2 + cap;
    let minX = 1e9, maxX = -1e9;
    const ws = L.map((w) => { const x = (o.align === 'center' ? cx : cx) + w.x; minX = Math.min(minX, x); maxX = Math.max(maxX, x + w.width); return { ...w, x, y: by + w.y, top: measureTop(g, w.w, { size, family: o.family, weight: o.weight }), hero: HERO.test(w.w) }; });
    return { ws, size, o, rows: L.rows, x0: minX, x1: maxX, y0: by - cap, y1: by + (L.rows - 1) * pitch + size * 0.22 };
  }
  // where the mascot stands on word w of a laid-out block: on the word's glyph tops, shifted along the word (or moved up to
  // the top row) when its body would cover a word of the row above (tight line gaps of long or wrapped text)
  const MW = 8 * PX + 6, MH = 11 * PX + 8, GAP = 6; // GAP: clear air between its feet (and contact shadow) and the glyph tops
  const perchWord = (ws, size, w) => perch(ws, size, w); // layCta has a local named perch
  function perch(ws, size, w) {
    const boxes = ws.filter((q) => q !== w).map((q) => [q.x - 4, q.y - q.top - 4, q.x + q.width + 4, q.y + size * 0.26]);
    const hit = (x, y) => boxes.some((b) => x + MW > b[0] && x - MW < b[2] && y > b[1] && y - MH < b[3]);
    const y = w.y - w.top - GAP, cx = w.x + w.width / 2;
    if (!hit(cx, y)) return [cx, y];
    const span = Math.max(0, w.width / 2 - 24);
    for (let d = 12; d <= span; d += 12) for (const x of [cx - d, cx + d]) if (!hit(x, y)) return [x, y];
    // nothing free on this word: stand on the nearest word of the top row instead (nothing is above it)
    const y0 = Math.min(...ws.map((q) => q.y));
    let best = null, bd = 1e9;
    for (const q of ws) if (Math.abs(q.y - y0) < 1) { const d = Math.abs(q.x + q.width / 2 - cx); if (d < bd) { bd = d; best = q; } }
    return best ? [best.x + best.width / 2, best.y - best.top - GAP] : [cx, y];
  }
  const tok = (str) => str.split(/\s+/).filter(Boolean).map((w) => ({ w }));
  function addStop(t, x, y, pose = {}, act) { STOPS.push({ t, x, y, pose, act }); }
  const firstDown = (t) => { const d = M.A.downbeats; for (const v of d) if (v >= t) return v; return t; };
  const beatsIn = (a, b) => M.A.beats.filter((v) => v >= a && v < b);
  const downsIn = (a, b) => M.A.downbeats.filter((v) => v >= a && v < b);
  // beats of the tuned call / CTA choreography, as offsets from the cue start, compressed for a shorter cue
  const callT = (cue) => (off) => cue.t0 + off * Math.min(1, (cue.t1 - cue.t0) / 4.4);
  const ctaT = (cue) => (off) => cue.t0 + off * Math.min(1, (cue.t1 - cue.t0) / 15.2);
  const floor = (cue, ox = 0) => addStop(cue.t0 + 0.24, ox + COMP.x + COMP.w - 170, COMP.y);

  function build(g) {
    READY = true;
    let verseN = 0, chorusN = 0, factN = 0, lastCueEnd = 0;
    // wallpaper keys
    for (const cue of MAIN) { if (cue.t0 >= DARK0 && cue.t1 <= DARK1) continue; const p = WALL[wallKey(cue)] || WALL.verse; const v = [...hx(p[0]), ...hx(p[1])]; v.forEach((q, i) => WK[i].push([cue.t0, q])); }
    WK.forEach((k) => { if (!k.length) k.push([0, 200]); k.unshift([0, k[0][1]]); });
    for (const cue of MAIN) {
      const ci = MAIN.indexOf(cue);
      if (cue.type === 'title') {
        const T = layText(g, tok(cue.text), { family: SERIF, weight: 400, sizes: [176, 160, 150, 140, 128, 120], maxW: 1180, lineH: 1.12, align: 'center' }, PCX, 470);
        LAY.set(cue, T);
        if (cue.t0 === 0) {
          const y0 = Math.min(...T.ws.map((q) => q.y)), w = T.ws.filter((q) => q.y === y0).pop(); addStop(-5, w.x + w.width * 0.72, w.y - w.top - GAP);
          camKey(0, 1, 960, 546);
          curKey(0.9, COMP.x + 520, COMP.y + 52); CLICK.push(1.25);
        } else {
          camKey(cue.t0 - 0.05, 1.05, PCX - 40, 500);
          const ds = downsIn(cue.t0 + 0.1, cue.t1 - 0.2); ds.unshift(cue.t0 + 0.32);
          ds.forEach((d, i) => { const [px, py] = perch(T.ws, T.size, T.ws[i % T.ws.length]); addStop(d - 0.05, px, py, i === ds.length - 1 ? { eyes: 'happy', arms: 'up' } : {}); });
          curKey(cue.t0 + 0.1, WIN.x + 50, WIN.y + TB + 34); CLICK.push(cue.t0 + 0.5); curKey(cue.t0 + 1.2, COMP.x + 600, COMP.y + 52); CLICK.push(cue.t0 + 1.6);
        }
      } else if (cue.type === 'fact' || cue.type === 'cta' || cue.type === 'facts') {
        const L = cue.type === 'fact' ? layFact(g, cue, factN++) : cue.type === 'facts' ? layFacts(g, cue) : layCta(g, cue);
        LAY.set(cue, L);
        if (cue.type === 'fact') {
          frameBox(cue.t0 - 0.05, L.bx, L.by - 110, L.bx + L.bw, L.by + L.bh + 20, 1.16);
          floor(cue);
          const d1 = firstDown(cue.t0 + 0.55); L.stomp = d1;
          addStop(d1 - 0.04, L.bx + L.bw * (factN % 2 ? 0.8 : 0.2), L.by, { eyes: 'd' }, 'bang');
          const d2 = firstDown(d1 + 1.4); if (d2 < cue.t1 - 0.5) addStop(d2 - 0.04, L.bx + L.bw * (factN % 2 ? 0.58 : 0.42), L.by, { eyes: 'd' });
          curKey(cue.t0 + 0.3, L.bx + L.bw - 60, L.by + L.bh - 40);
        } else if (cue.type === 'facts') {
          frameBox(cue.t0 - 0.05, L.bx, L.by - 90, L.bx + L.bw, L.by + L.bh, 1.08);
          cue.items.forEach((it, i) => addStop(it.t - 0.05 + (i === 0 ? 0.25 : 0), L.stand[i][0], L.stand[i][1], { eyes: 'r' }, 'check'));
          curKey(cue.t0 + 0.2, L.bx + L.bw + 30, L.by + L.bh - 60);
        } else {
          const T = ctaT(cue); L.T = T;
          camKey(cue.t0 - 0.05, 1, 960, 546); camKey(T(7.9), 1.04, PCX, 520);
          floor(cue);
          let d1 = firstDown(cue.t0 + 0.7); if (d1 > T(2.9)) d1 = T(0.7); L.stomp = d1;
          // the mascot lands on the button (or, with no date, on the headline's last word) and falls asleep there
          const b = L.btn || L.perch;
          addStop(d1 - 0.04, b.x + b.w / 2, b.y, { eyes: 'happy', arms: 'up' }, 'spark');
          addStop(T(4.6), b.x + b.w * 0.3, b.y, { eyes: 'u' });
          addStop(T(8.8), b.x + b.w * 0.3, b.y, { eyes: 'shut', legs: 'sit', sleep: 1 });
          curKey(cue.t0 + 0.6, b.x + b.w + 120, b.y + 140); curKey(T(3.0), b.x + b.w * 0.7, b.y + 50); CLICK.push(T(3.5)); curKey(T(4.8), b.x + b.w + 200, b.y + 220);
        }
      } else if (cue.type === 'lyric') {
        const sec = cue.section || 'verse';
        const first = cue.lines[0].words && cue.lines[0].words[0] ? cue.lines[0].words[0].s : cue.lines[0].t0;
        if (first - cue.t0 > 0.6) floor(cue);
        cue.lines.forEach((ln, li) => {
          let host, ox = 0;
          if (sec === 'pre') host = 'bubble';
          else if (cue.hero && cue.lines.length > 2) { host = 'hero'; ox = (chorusN++ % 2) ? W2X : 0; }
          else if (cue.hero) host = 'hero';
          else if (sec === 'call') host = 'heading';
          else host = (verseN++ % 2) ? 'card' : 'heading';
          lineHost.set(ln, { host, ox, li });
          const words = (ln.words && ln.words.length) ? ln.words : tok(ln.text).map((w, i) => ({ ...w, s: ln.t0 + i * 0.3, e: ln.t0 + i * 0.3 + 0.3 }));
          let L;
          if (host === 'heading') L = layText(g, words, { family: SERIF, weight: 400, sizes: [158, 146, 136, 126, 118, 112], maxW: 1220, lineH: 1.9, align: 'center', fitH: 560, minSize: 80 }, PCX + ox, 470);
          else if (host === 'card') L = layText(g, words, { family: UI, weight: 600, tracking: -0.015, sizes: [124, 116, 110], maxW: 1150, lineH: 1.85, align: 'left', maxRows: 3, fitH: 470, minSize: 72 }, PCX - 590 + ox, 500);
          else if (host === 'hero') L = layText(g, words, { family: UI, weight: 800, tracking: -0.03, sizes: [172, 160, 148, 136, 124, 116, 110], maxW: 1290, lineH: 1.78, align: 'center', maxRows: 3, fitH: 560, minSize: 80 }, PCX + ox, 480);
          else L = layText(g, words, { family: UI, weight: 600, tracking: -0.015, sizes: [116, 110], maxW: 1060, lineH: 1.85, align: 'left', maxRows: 3, fitH: 420, minSize: 64 }, li % 2 ? PANE.x + 120 : PANE.x + PANE.w - 1180, 0);
          if (host === 'card') { L.box = { x: PCX - 650 + ox, y: L.y0 - 140, w: 1300, h: L.y1 - L.y0 + 210 }; }
          if (host === 'bubble') {
            // bubble sits on the composer: its bottom 70 above the composer top
            const tw = L.x1 - L.x0, bw = tw + 110, bh = L.y1 - L.y0 + 160;
            const bx = li % 2 ? PANE.x + 70 : PANE.x + PANE.w - 70 - bw, by = COMP.y - 40 - bh;
            const dx = bx + 55 - L.x0, dy = by + 120 - L.y0;
            L.ws.forEach((w) => { w.x += dx; w.y += dy; }); L.x0 += dx; L.x1 += dx; L.y0 += dy; L.y1 += dy;
            L.box = { x: bx, y: by, w: bw, h: bh };
          }
          LAY.set(ln, L);
          // camera: one move per line, before it is read
          // a whip to the other window waits until the line before has been read to its end, and lands as the new line starts
          // (other moves start 0.28 s ahead, but never before the last 0.2 s of the line before)
          const pv = li > 0 ? cue.lines[li - 1].t1 - 0.2 : -1e9;
          const ct = ox !== OX[OX.length - 1][1] ? ln.t0 - 0.08 : Math.max(ln.t0 - 0.28, Math.min(pv, ln.t0 - 0.1));
          if (host === 'bubble') camKey(ct, 1.06, PCX + (li % 2 ? -50 : 50), 560);
          else if (host === 'card') frameBox(ct, L.box.x, L.box.y, L.box.x + L.box.w, L.box.y + L.box.h, 1.1, (li % 3 - 1) * 24);
          else if (sec === 'call') camKey(ct, 1.0, 960, 546);
          else frameBox(ct, L.x0, L.y0 - 100, L.x1, L.y1, host === 'hero' ? 1.14 : 1.12, (li % 3 - 1) * 26);
          // mascot: hop word to word, landing on each word's glyph tops at its timestamp
          L.ws.forEach((w, wi) => {
            const pose = w.hero ? { eyes: 'happy', arms: 'up' } : {}, [px, py] = perch(L.ws, L.size, w);
            addStop(w.s - 0.05, px, py, pose, w.hero ? 'spark' : null);
          });
          // cursor: the user picks the line in the sidebar (or presses send for a message)
          if (host === 'bubble') { curKey(ln.t0 - 0.7, COMP.x + COMP.w - 40, COMP.y + 80); CLICK.push(ln.t0 - 0.38); }
          else if (sec === 'call' && li === 0) { const w = L.ws[L.ws.length - 1], ct = callT(cue); curKey(ct(1.6), w.x + w.width / 2 + 12, w.y - w.top - 70); CLICK.push(ct(2.3)); CLICK.push(ct(2.7)); }
          else { curKey(ln.t0 - 0.75, WIN.x + ox + 200, 240 + li * 54); CLICK.push(ln.t0 - 0.4); }
        });
        if (sec === 'call') { const ln = cue.lines[0], L = LAY.get(ln), w = L.ws[L.ws.length - 1], [px, py] = perch(L.ws, L.size, w); addStop(callT(cue)(2.25), px, py, { eyes: 'happy', arms: 'wave' }, 'heart'); }
      }
      lastCueEnd = cue.t1;
    }
    void lastCueEnd;
    // pre-roll for a film whose first cue starts late: frame 0 is still a finished composition, a serif title made from the
    // film's own text (its title, else its first title card, else the first line) with the mascot on it, like a title at t = 0;
    // it lifts away just before the first words arrive
    const f0 = MAIN[0];
    if (f0 && f0.t0 > 0.05) {
      const tt = MAIN.find((c) => c.type === 'title' && (c.text || '').trim());
      const fl = f0.type === 'lyric' ? f0.lines[0] : null;
      const str = (TL.title || '').trim() || (tt ? tt.text : '') || (fl ? fl.text : f0.type === 'cta' ? ctaText(f0).replace(/\|/g, ' ') : f0.text || f0.big || '');
      const words = tok(str).map((w) => ({ ...w, s: -1 }));
      if (words.length) {
        PRE = layText(g, words, { family: SERIF, weight: 400, sizes: [176, 160, 150, 140, 128, 120], maxW: 1180, lineH: 1.12, align: 'center' }, PCX, 470);
        const w1 = fl && fl.words && fl.words[0] ? fl.words[0].s : f0.t0;
        PRE.end = Math.min(f0.t0 + (fl ? Math.max(0, w1 - f0.t0) : 0), f0.t0 + 0.6);
        const y0 = Math.min(...PRE.ws.map((q) => q.y)), w = PRE.ws.filter((q) => q.y === y0).pop();
        addStop(-5, w.x + w.width * 0.72, w.y - w.top - GAP);
      }
    }
    if (!STOPS.length) addStop(0, COMP.x + COMP.w - 170, COMP.y);
    STOPS.sort((a, b) => a.t - b.t);
    for (let i = 1; i < STOPS.length; i++) if (STOPS[i].t < STOPS[i - 1].t + 0.06) STOPS[i].t = STOPS[i - 1].t + 0.06;
    let face = false;
    for (let i = 0; i < STOPS.length; i++) { if (i > 0 && Math.abs(STOPS[i].x - STOPS[i - 1].x) > 3) face = STOPS[i].x < STOPS[i - 1].x; STOPS[i].flip = face; }
    [CZ, CX, CY, CUX, CUY, OX].forEach((k) => k.sort((a, b) => a[0] - b[0]));
    for (let i = 1; i < OX.length; i++) if (OX[i][1] !== OX[i - 1][1]) {
      const kt = OX[i][0], j = CX.findIndex((q) => q[0] === kt), nx = CX.find((q) => q[0] > kt + 1e-6);
      if (j >= 0) WX.push([kt, CX[j][1], nx ? nx[0] : 1e9]);
    }
  }
  function layFact(g, cue, n) {
    const bw = 1200, pad = 64, bx = PCX - bw / 2;
    const big = M.fit(g, cue.big, bw - pad * 2, { family: UI, weight: 800, tracking: -0.03 }, 110, 230);
    const lab = M.wrap(g, cue.label || '', bw - pad * 2, { size: 42, family: UI, weight: 500 });
    const note = cue.note ? M.wrap(g, cue.note, bw - pad * 2, { size: 30, family: UI, weight: 500 }) : [];
    const bh = pad + 34 + 40 + big * 0.74 + 50 + lab.length * 56 + (note.length ? 20 + note.length * 42 : 0) + pad - 10;
    const by = 470 - bh / 2 + 40;
    return { bx, by, bw, bh, big, lab, note, pad, v: n % 2 };
  }
  function layFacts(g, cue) {
    // tuned for four rows of 132; more items share the same card height so they all fit the frame
    const n = Math.max(1, cue.items.length), rh = Math.min(132, Math.floor(540 / n)), f = rh / 132;
    const bw = 1240, bx = PCX - bw / 2, by = 200, bh = 110 + rh * n + 30;
    const rowY = cue.items.map((_, i) => by + 110 + i * rh + 30);
    // where the mascot stomps for each item: on the checkbox when the row above leaves room for its body; otherwise on the
    // row's divider line, in the free gap between the row above's value and label; failing that, on the card's top edge
    const ls = 38 * Math.max(0.8, f), lo = { size: ls, family: UI, weight: 500 };
    const valR = cue.items.map((it) => bx + 140 + M.measure(g, it.big || '', { size: 96 * f, family: UI, weight: 800, tracking: -0.03 }));
    const labL = cue.items.map((it) => bx + bw - 60 - Math.max(0, ...M.wrap(g, it.label || '', bw * 0.42, lo).slice(0, 2).map((ln) => M.measure(g, ln, lo))));
    const kw = M.measure(g, (cue.kicker || '').toUpperCase(), { size: 30, family: UI, weight: 600, tracking: 0.12 });
    const stand = rowY.map((ry, i) => {
      if (rh - 44 >= 11 * PX + 26) return [bx + 82, ry - 22];
      const a = (i === 0 ? bx + 60 + kw : valR[i - 1]) + 24, b = (i === 0 ? bx + bw - 40 : labL[i - 1]) - 24;
      if (b - a >= 2 * (8 * PX + 6) + 20) return [a + 8 * PX + 26, ry - 30];
      return [bx + bw - 150 - (i % 2) * 120, by];
    });
    return { bx, by, bw, bh, rh, rowY, f, stand };
  }
  function ctaText(cue) {
    // an empty CTA headline falls back to the film's title, then its first title card
    const tt = MAIN.find((c) => c.type === 'title' && c.text);
    return (cue.text || '').trim() || (TL.title || '').trim() || (tt ? tt.text : '');
  }
  function layCta(g, cue) {
    const parts = ctaText(cue).split('|').filter((p) => p.trim());
    const words = []; parts.forEach((p) => tok(p).forEach((w) => words.push(w)));
    let size = 160; for (const p of parts) size = Math.min(size, M.fit(g, p, 1240, { family: SERIF, weight: 400 }, 90, 160));
    const pitch = size * 1.06, cap = size * 0.68;
    const y0 = 240; const ws = [];
    parts.forEach((p, ri) => {
      const tw = M.measure(g, p, { size, family: SERIF }); let x = PCX - tw / 2;
      tok(p).forEach((w) => { const ww = M.measure(g, w.w, { size, family: SERIF }); ws.push({ w: w.w, x, y: y0 + cap + ri * pitch, width: ww, top: measureTop(g, w.w, { size, family: SERIF, weight: 400 }), ri }); x += ww + M.measure(g, ' ', { size, family: SERIF }); });
    });
    const head = { ws, size };
    const by = y0 + cap + (parts.length - 1) * pitch + 118;
    let btn = null, perch;
    if ((cue.date || '').trim()) { const bt = M.measure(g, cue.date, { size: 40, family: UI, weight: 700, tracking: 0.02 }); btn = { x: PCX - (bt + 110) / 2, y: by, w: bt + 110, h: 88, tw: bt }; }
    if (ws.length) { const w = ws[ws.length - 1], [px, py] = perchWord(ws, size, w); perch = { x: px - w.width / 2, y: py, w: w.width }; } else perch = { x: PCX - 60, y: COMP.y, w: 120 };
    const sub = (cue.sub || '').trim() ? M.wrap(g, cue.sub, 1180, { size: 30, family: UI, weight: 500 }) : [];
    return { head, btn, perch, sub, subY: btn ? by + 88 + 50 : by + 10 };
  }

  // ---------- mascot state, a pure function of t ----------
  function lastStop(t) { let lo = 0, hi = STOPS.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (STOPS[m].t <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
  const MASC = new Map();
  function mascotAt(t) { let v = MASC.get(t); if (v) return v; if (MASC.size > 64) MASC.clear(); v = mascotRaw(t); MASC.set(t, v); return v; }
  function mascotRaw(t) {
    let k = lastStop(t); if (k < 0) k = 0;
    const A = STOPS[k], B = STOPS[k + 1];
    const dtL = t - A.t;
    let x = A.x, y = A.y, sq = 0, legs = 'stand', eyes = 'n', arms = 'down', flip = A.flip, air = 0, vx = 0;
    // landing squash with a damped bounce
    if (dtL >= 0 && dtL < 0.6) sq += 0.34 * Math.exp(-dtL * 10) * Math.cos(dtL * 24);
    const pose = A.pose || {};
    if (dtL < 0.55) { if (pose.eyes) eyes = pose.eyes; if (pose.arms) arms = pose.arms; }
    if (pose.sleep) { eyes = 'shut'; legs = 'sit'; }
    if (B) {
      const d = Math.hypot(B.x - A.x, B.y - A.y);
      if (d > 2) {
        const fd = Math.max(0.1, Math.min(M.clamp(0.2 + d / 2600, 0.14, 0.52), B.t - A.t - 0.1));
        const t1 = B.t, t0 = t1 - fd;
        if (t >= t0 && t < t1) {
          const u = (t - t0) / fd;
          const arc = Math.min(380, 46 + d * 0.22) + Math.max(0, A.y - B.y) * 0.4;
          x = M.lerp(A.x, B.x, u); y = M.lerp(A.y, B.y, u) - arc * 4 * u * (1 - u);
          sq = -0.22 * Math.abs(1 - 2 * u); legs = u > 0.2 && u < 0.8 ? 'tuck' : 'stand'; flip = B.x < A.x; air = 1; vx = (B.x - A.x) / fd;
          eyes = B.y < A.y - 40 ? 'u' : B.x > A.x ? 'r' : 'l'; arms = 'down';
          // the arc never rises into the top safe margin of the current camera
          const k = cam(t), minY = k.y + (112 - 540) / k.z + 11 * PX * 1.3; if (y < minY) y = minY;
        } else if (t >= t0 - 0.09 && t < t0) {
          sq = 0.26 * (t - (t0 - 0.09)) / 0.09; eyes = B.x > A.x ? 'r' : 'l'; legs = 'stand';
        } else if (t >= t0 - 0.4 && t < t0 && dtL > 0.5) eyes = B.x > A.x + 20 ? 'r' : B.x < A.x - 20 ? 'l' : eyes;
      }
    }
    if (!air) {
      sq += 0.06 * M.pulse(t, M.A.beats, 9);
      const ph = M.fract(t * 0.29 + 0.37 * M.noise(t * 0.13, 3));
      if (ph < 0.045 && eyes !== 'shut' && eyes !== 'happy') eyes = 'blink';
    }
    return { x, y, sq, legs, eyes, arms, flip, air, vx, A, dtL };
  }
  function drawMascot(g, t, th) {
    const m = mascotAt(t);
    const sx = 1 + m.sq * 0.7, sy = 1 - m.sq;
    const w = 16 * PX * sx, h = 11 * PX * sy;
    const x = Math.round(m.x / (PX / 2)) * (PX / 2), y = Math.round(m.y / (PX / 2)) * (PX / 2);
    // contact shadow
    if (!m.air) { g.fillStyle = th.dark ? 'rgba(0,0,0,0.35)' : 'rgba(60,40,25,0.16)'; g.beginPath(); g.ellipse(x, y + 2, 50, 5, 0, 0, TAU); g.fill(); }
    // speed lines on long flights (pixel dashes)
    if (m.air && Math.abs(m.vx) > 1800) { g.fillStyle = M.hex(ACC, 0.55); const dir = Math.sign(m.vx); for (let i = 0; i < 4; i++) { const len = (3 + (i % 2) * 3) * 6; g.fillRect(x - dir * (90 + i * 14) - (dir > 0 ? len : 0), y - 70 + ((i * 23 + 11) % 50), len, 6); } }
    const cv = sprite(m.eyes, m.arms, m.legs);
    g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); if (m.flip) g.scale(-1, 1);
    g.drawImage(cv, -w / 2, -h - (m.legs === 'sit' ? -2 * PX * sy : 0), w, h); g.restore();
    // dust on landing
    if (m.dtL >= 0 && m.dtL < 0.34 && m.A.t > 0) {
      const u = m.dtL / 0.34, e = 1 - (1 - u) * (1 - u); g.fillStyle = th.dust; g.globalAlpha = 1 - u;
      for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1, kk = (i >> 1) + 1; const s = 6 * (1 - u * 0.6); g.fillRect(x + side * (50 + kk * 16) * e - s / 2, y - (6 + kk * 5) * Math.sin(Math.PI * u * 0.9) - s, s, s); }
      g.globalAlpha = 1;
    }
    // props
    const act = m.A.act, dt = m.dtL;
    if (act === 'spark' && dt >= 0 && dt < 0.5) { const p = 1 - dt / 0.5; g.globalAlpha = p; blit(g, SPARK, x - 80 - 15, y - 110 - dt * 40, 6); blit(g, SPARK, x + 64, y - 128 - dt * 50, 5); g.globalAlpha = 1; }
    if (act === 'bang' && dt >= 0 && dt < 1.1) { g.globalAlpha = dt > 0.9 ? (1.1 - dt) / 0.2 : 1; blit(g, BANG, x + 60, y - 150, 6); g.globalAlpha = 1; }
    if (act === 'heart' && dt >= 0 && dt < 1.4) { g.globalAlpha = dt > 1.1 ? (1.4 - dt) / 0.3 : 1; blit(g, HEART, x - 21, y - 140 - dt * 30, 6); g.globalAlpha = 1; }
    if (m.legs === 'sit' && m.A.pose && m.A.pose.sleep) {
      // sleeping: tiny pixel breath bubbles rise on beats
      const bi = M.beatIndex(t); const bt = t - M.beat(bi);
      if (bi % 4 === 0) { g.fillStyle = th.sub; g.globalAlpha = 1 - bt * 2; g.fillRect(x + 50, y - 100 - bt * 60, 7, 7); g.globalAlpha = 1; }
    }
  }

  // ---------- cursor ----------
  function drawCursor(g, t) {
    const x = M.track(t, CUX, 0.85, 1.3), y = M.track(t, CUY, 0.85, 1.3);
    let k = 1; for (const c of CLICK) { const d = t - c; if (d >= 0 && d < 0.25) k = Math.min(k, 1 - 0.16 * Math.sin(Math.PI * d / 0.25)); }
    g.save(); g.translate(x, y); g.scale(1.35 * k, 1.35 * k);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 25); g.lineTo(6, 19.5); g.lineTo(10.5, 29); g.lineTo(14.5, 27.2); g.lineTo(10.2, 18); g.lineTo(18, 18); g.closePath();
    g.fillStyle = '#111'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); g.fill(); g.restore();
  }

  // ---------- theme layering: the theme switch reveals as a circle from the mascot ----------
  function themed(g, c, fn) {
    const t = c.t, k = cam(t);
    let base = isDark(t) ? DARK : LIGHT, over = null, p = 0, o = null;
    for (const [ts, a, b] of [[DARK0, LIGHT, DARK], [DARK1, DARK, LIGHT]]) if (t >= ts && t < ts + REV) { base = a; over = b; p = M.ease.inOutCubic((t - ts) / REV); const m = mascotAt(ts); o = toScreen(cam(ts), m.x, m.y - 40); }
    g.save(); applyCam(g, k); fn(base, k); g.restore();
    if (over && p > 0) {
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath();
      // stepped radius: the reveal circle is drawn on a 24 px grid so it reads as pixel-made
      const R = Math.round(p * 2300 / 24) * 24; g.arc(o[0], o[1], R, 0, TAU); g.clip(); applyCam(g, k); fn(over, k); g.restore();
    }
  }

  // ---------- window chrome ----------
  const TRUNC = new Map();
  function sidebarRows(t) {
    let lc = null; for (const cu of MAIN) if (cu.type === 'lyric' && cu.t0 <= t) lc = cu;
    return lc;
  }
  function drawWindow(g, ox, th, c) {
    const x = WIN.x + ox, y = WIN.y;
    g.drawImage(SHADOW, x - 120, y - 120 + 14, WIN.w + 240, WIN.h + 240);
    g.save(); M.rr(g, x, y, WIN.w, WIN.h, 14); g.clip();
    g.fillStyle = th.win; g.fillRect(x, y, WIN.w, WIN.h);
    // titlebar
    g.fillStyle = th.bar; g.fillRect(x, y, WIN.w, TB); g.fillStyle = th.line; g.fillRect(x, y + TB - 1, WIN.w, 1.5);
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(x + 30 + i * 26, y + TB / 2, 8, 0, TAU); g.fill(); });
    // segmented control: the active tab follows the music section
    const segW = 112, sx = x + WIN.w / 2 - segW * 1.5, sy = y + 12, act = Math.min(2, Math.floor((c.section || 0) / 2));
    g.fillStyle = th.faint; M.rr(g, sx - 4, sy - 2, segW * 3 + 8, TB - 20, 9); g.fill();
    for (let i = 0; i < 3; i++) { if (i === act) { g.fillStyle = th.card; M.rr(g, sx + i * segW, sy, segW, TB - 24, 7); g.fill(); } g.fillStyle = i === act ? th.sub : th.ph; M.rr(g, sx + i * segW + 30, sy + 12, segW - 60, 8, 4); g.fill(); }
    // sidebar
    g.fillStyle = th.side; g.fillRect(x, y + TB, SB, WIN.h - TB); g.fillStyle = th.line; g.fillRect(x + SB - 1, y + TB, 1.5, WIN.h - TB);
    g.strokeStyle = th.sub; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + 34, y + TB + 34); g.lineTo(x + 50, y + TB + 34); g.moveTo(x + 42, y + TB + 26); g.lineTo(x + 42, y + TB + 42); g.stroke();
    g.fillStyle = th.ph; M.rr(g, x + 66, y + TB + 29, 120, 10, 5); g.fill();
    g.fillStyle = th.ph; M.rr(g, x + 28, y + TB + 84, 70, 8, 4); g.fill();
    const lc = sidebarRows(c.t);
    if (lc) {
      const cur = c.cue === lc ? M.lineAt(lc, c.t) : -1;
      lc.lines.forEach((ln, i) => {
        const ry = 236 + i * 54;
        if (i === cur) { g.fillStyle = th.row; M.rr(g, x + 14, ry - 34, SB - 28, 46, 8); g.fill(); }
        const o = { size: 24, family: UI, weight: 500 };
        let s = TRUNC.get(ln);
        if (s == null) { s = ln.text; while (M.measure(g, s + '…', o) > SB - 64 && s.length > 4) s = s.slice(0, -1); if (s !== ln.text) s = s.trimEnd() + '…'; TRUNC.set(ln, s); }
        M.text(g, s, x + 30, ry, { ...o, color: i === cur ? th.ink : th.sub });
      });
    } else for (let i = 0; i < 4; i++) { g.fillStyle = th.ph; M.rr(g, x + 30, 214 + i * 54, 150 + (i * 47) % 90, 10, 5); g.fill(); }
    g.fillStyle = th.ph; M.rr(g, x + 30, y + WIN.h - 44, 18, 14, 3); g.fill(); M.rr(g, x + 58, y + WIN.h - 41, 110, 9, 4); g.fill();
    // composer: the floor of the app
    const cx0 = COMP.x + ox;
    g.fillStyle = th.dark ? 'rgba(0,0,0,0.25)' : 'rgba(60,40,20,0.05)'; M.rr(g, cx0 - 2, COMP.y + 3, COMP.w + 4, COMP.h + 4, 24); g.fill();
    g.fillStyle = th.comp; M.rr(g, cx0, COMP.y, COMP.w, COMP.h, 22); g.fill(); g.strokeStyle = th.line; g.lineWidth = 1.5; g.stroke();
    g.strokeStyle = th.sub; g.lineWidth = 2; g.beginPath(); g.arc(cx0 + 40, COMP.y + 80, 13, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(cx0 + 34, COMP.y + 80); g.lineTo(cx0 + 46, COMP.y + 80); g.moveTo(cx0 + 40, COMP.y + 74); g.lineTo(cx0 + 40, COMP.y + 86); g.stroke();
    for (const [px, pw] of [[70, 92], [176, 104]]) { g.strokeStyle = th.line; M.rr(g, cx0 + px, COMP.y + 66, pw, 28, 7); g.stroke(); g.fillStyle = th.ph; M.rr(g, cx0 + px + 16, COMP.y + 76, pw - 32, 8, 4); g.fill(); }
    g.fillStyle = th.ph; M.rr(g, cx0 + COMP.w - 58, COMP.y + 64, 34, 32, 8); g.fill();
    // composer content: title subs are typed by the user
    const cue = c.cue;
    if (cue && cue.type === 'title' && cue.sub && ox === 0) {
      const st = cue.t0 === 0 ? 1.35 : cue.t0 + 1.7, n = Math.max(0, Math.floor((c.t - st) * 34));
      const s = cue.t0 === 0 && c.t < 0.05 ? '' : cue.sub.slice(0, n);
      M.text(g, s, cx0 + 30, COMP.y + 42, { size: 30, family: UI, weight: 500, color: th.ink });
      const cw = M.measure(g, s, { size: 30, family: UI, weight: 500 });
      if (M.fract(c.t * 1.6) < 0.6 || n < cue.sub.length) { g.fillStyle = th.ink; g.fillRect(cx0 + 32 + cw, COMP.y + 16, 2.5, 34); }
    } else { g.fillStyle = th.ph; M.rr(g, cx0 + 30, COMP.y + 24, 300, 12, 6); g.fill(); }
    g.restore();
    g.strokeStyle = th.dark ? 'rgba(255,255,255,0.10)' : 'rgba(40,25,10,0.12)'; g.lineWidth = 1.5; M.rr(g, x, y, WIN.w, WIN.h, 14); g.stroke();
  }

  // ---------- word drawing ----------
  function drawWords(g, L, t, th, o = {}) {
    const fo = { size: L.size, family: L.o.family, weight: L.o.weight, tracking: L.o.tracking || 0 };
    let last = null;
    for (const w of L.ws) {
      const lt = t - (w.s - 0.06);
      if (lt < 0) continue;
      const e = M.ease.outQuint(M.clamp(lt / 0.14));
      g.globalAlpha = M.clamp(lt / 0.06) * (o.alpha ?? 1);
      M.text(g, w.w, w.x, w.y - 12 * (1 - e), { ...fo, color: th.ink });
      g.globalAlpha = 1;
      if (w.hero) {
        // pixel underline in the mascot's colour, stepped on its grid
        const steps = Math.ceil(w.width / PX), n = Math.min(steps, Math.floor(M.clamp((lt - 0.05) / 0.2) * steps));
        g.fillStyle = ACC; g.fillRect(w.x, w.y + L.size * 0.13, n * PX, PX);
      }
      last = w;
    }
    // empty line: the caret waits where the first word will land
    if (!last && o.wait && L.ws[0]) {
      // skeleton of the line that is about to be typed (layout only, no text)
      g.fillStyle = th.faint; for (const w of L.ws) { M.rr(g, w.x, w.y - L.size * 0.5, w.width, L.size * 0.36, L.size * 0.18); g.fill(); }
    }
    if (!last && o.wait && L.ws[0] && M.fract(t * 1.6) < 0.6) { const w0 = L.ws[0]; g.fillStyle = th.ink; g.fillRect(w0.x, w0.y - L.size * 0.74, Math.max(3, L.size * 0.03), L.size * 0.9); }
    // caret after the last revealed word
    if (last && !o.noCaret) {
      const nextW = L.ws[L.ws.indexOf(last) + 1];
      if (nextW || M.fract(t * 1.6) < 0.6) { g.fillStyle = th.ink; g.fillRect(last.x + last.width + L.size * 0.08, last.y - L.size * 0.74, Math.max(3, L.size * 0.03), L.size * 0.9); }
    }
  }
  function drawPre(g, t, th) {
    const q = M.clamp((t - (PRE.end - 0.22)) / 0.16); if (q >= 1) return;
    g.globalAlpha = 1 - q;
    for (const w of PRE.ws) M.text(g, w.w, w.x, w.y - 24 * M.ease.inExpo(q), { size: PRE.size, family: SERIF, weight: 400, color: th.ink });
    g.globalAlpha = 1;
  }
  function softCard(g, x, y, w, h, r, th, a = 1) {
    g.globalAlpha = a;
    for (let i = 3; i >= 1; i--) { g.fillStyle = th.dark ? `rgba(0,0,0,${0.12})` : `rgba(70,40,20,${0.028})`; M.rr(g, x - i * 4, y - i * 2 + i * 6, w + i * 8, h + i * 6, r + i * 4); g.fill(); }
    g.fillStyle = th.card; M.rr(g, x, y, w, h, r); g.fill(); g.strokeStyle = th.line; g.lineWidth = 1.5; g.stroke();
    g.globalAlpha = 1;
  }

  // ---------- fact helpers ----------
  function spotlight(g, k, x, y, a) {
    if (a <= 0) return;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    const [sx, sy] = toScreen(k, x, y);
    const r = g.createRadialGradient(sx, sy, 380, sx, sy, 1300); r.addColorStop(0, 'rgba(25,15,8,0)'); r.addColorStop(1, `rgba(25,15,8,${a})`);
    g.fillStyle = r; g.fillRect(0, 0, W, H); g.restore();
  }

  window.STYLE = {
    name: 'livingscreencast',
    fonts: ['400 100px "Instrument Serif"', '500 30px "Inter"', '600 30px "Inter"', '700 30px "Inter"', '800 100px "Inter"'],
    bg(g, c) {
      if (!READY) build(g);
      g.fillStyle = '#E9D2C0'; g.fillRect(0, 0, W, H);
      themed(g, c, (th, k) => {
        const vx0 = k.x - 960 / k.z - 10, vy0 = k.y - 540 / k.z - 10, vw = 1940 / k.z, vh = 1100 / k.z;
        const [w0, w1] = wallAt(c.t, th);
        const gr = g.createLinearGradient(-200, -100, 2200, 1300); gr.addColorStop(0, w0); gr.addColorStop(1, w1);
        g.fillStyle = gr; g.fillRect(vx0, vy0, vw, vh);
        // soft sheen on the wallpaper; choruses pulse it on downbeats
        const sec = c.cue && c.cue.section, ch = sec === 'chorus' || sec === 'outro';
        const sa = (th.dark ? 0.16 : 0.5) + (ch ? 0.22 * c.down : 0.06 * c.down);
        g.globalAlpha = sa;
        const bx = 300 + 260 * M.noise(c.t * 0.05, 1), by = 160 + 120 * M.noise(c.t * 0.04, 2);
        g.drawImage(th.dark ? SHEENW : SHEEN, bx - 900, by - 700, 1800, 1400);
        g.drawImage(th.dark ? SHEENW : SHEEN, 1500 + 200 * M.noise(c.t * 0.05, 5) + (k.x > 2000 ? W2X : 0) - 700, 900 - 600, 1400, 1200);
        g.globalAlpha = 1;
        // menu bar of the monitor (placeholder shapes, no invented labels)
        g.fillStyle = th.menu; g.fillRect(vx0, 0, vw, 34);
        g.fillStyle = th.dark ? 'rgba(255,255,255,0.32)' : 'rgba(40,25,15,0.30)';
        [[40, 44], [104, 34], [156, 40], [214, 52], [284, 40]].forEach(([x, w]) => { M.rr(g, x, 13, w, 8, 4); g.fill(); });
        M.rr(g, 1760, 13, 110, 8, 4); g.fill();
        drawWindow(g, 0, th, c);
        if (k.x + 960 / k.z > W2X + WIN.x) drawWindow(g, W2X, th, c);
        // no main cue on screen (before the first cue, or between cues): the app waits, the mascot idles, the cursor rests;
        // before the first cue the first line is already laid out as an empty-state skeleton with a blinking caret
        if (!c.cue) {
          const f = MAIN[0];
          if (f && c.t < f.t0 && PRE) drawPre(g, c.t, th);
          else if (f && c.t < f.t0 && f.type === 'lyric') { const L = LAY.get(f.lines[0]); if (L) drawWords(g, L, c.t, th, { wait: true }); }
          drawMascot(g, c.t, th);
          drawCursor(g, c.t);
        }
      });
    },
    cues: {
      title(g, cue, c) {
        const L = LAY.get(cue); if (!L) return;
        themed(g, c, (th) => {
          const lt = cue.t0 === 0 ? c.lt + 2 : c.lt, out = cue.t1 - c.t;
          const ex = M.clamp(1 - (0.16 - out) / 0.16);
          M.text(g, (cue.kicker || '').toUpperCase(), PCX, L.y1 + 70, { size: 28, family: UI, weight: 600, tracking: 0.14, color: th.sub, align: 'center' });
          const air = mascotAt(c.t).air; if (air) drawMascot(g, c.t, th);
          g.save(); g.globalAlpha = ex;
          L.ws.forEach((w, i) => {
            const p = M.sp(lt - i * 0.07, 'snappy');
            g.save(); g.beginPath(); g.rect(w.x - 20, w.y - L.size, w.width + 40, L.size * 1.3); g.clip();
            M.text(g, w.w, w.x, w.y + (1 - p) * L.size * 0.9, { size: L.size, family: SERIF, weight: 400, color: th.ink });
            g.restore();
          });
          g.restore();
          if (!air) drawMascot(g, c.t, th);
          drawCursor(g, c.t);
        });
      },
      lyric(g, cue, c) {
        const li = M.lineAt(cue, c.t);
        themed(g, c, (th) => {
          const mFirst = mascotAt(c.t).air; // in flight the mascot passes behind the glyphs, so text stays readable
          if (mFirst) drawMascot(g, c.t, th);
          const pre = PRE && cue === MAIN[0] && c.t < PRE.end;
          if (pre) drawPre(g, c.t, th);
          for (let i = Math.max(0, li - 1); i <= li; i++) {
            const ln = cue.lines[i], L = LAY.get(ln), hi = lineHost.get(ln); if (!L) continue;
            const next = cue.lines[i + 1];
            let a = 1, dy = 0;
            if (i < li) {
              // previous line: messages scroll up (thread); other hosts leave fast before the new line
              if (hi.host !== 'bubble') continue;
              const nb = LAY.get(cue.lines[li]).box, s = M.sp(c.t - (cue.lines[li].t0 - 0.36), 'ui');
              dy = -(nb.h + 40) * s; a = 1 - M.clamp((c.t - (cue.lines[li].t0 - 0.36)) / 0.22);
            } else if (next) {
              const q = M.clamp((c.t - (next.t0 - 0.2)) / 0.1); if (hi.host !== 'bubble') { a = 1 - q; dy = -24 * M.ease.inExpo(q); }
            }
            const tail = c.t - (cue.t1 - 0.14); if (tail > 0 && i === li) a = Math.min(a, 1 - tail / 0.14);
            if (a <= 0) continue;
            g.save();
            if (hi.host !== 'bubble') g.translate(0, dy);
            if (hi.host === 'bubble') {
              // the message rises out of the composer (moving floor) when the user presses send
              const s = i === li ? M.sp(c.t - (ln.t0 - 0.36), 'ui') : 1;
              const b = L.box, rise = (1 - s) * (COMP.y - b.y);
              g.save(); g.beginPath(); g.rect(PANE.x, PANE.y, PANE.w, COMP.y - PANE.y - 6); g.clip();
              g.translate(0, rise + dy);
              g.globalAlpha = a * M.clamp(s * 3);
              g.fillStyle = i % 2 ? th.bubA : th.bubB; M.rr(g, b.x, b.y, b.w, b.h, 30); g.fill(); if (i % 2) { g.strokeStyle = th.line; g.lineWidth = 1.5; g.stroke(); }
              g.globalAlpha = 1;
              drawWords(g, L, c.t, th, { alpha: a, noCaret: i < li });
              g.restore();
            } else if (hi.host === 'card') {
              const s = M.sp(c.t - (ln.t0 - 0.3), 'snappy'), b = L.box;
              g.save(); g.translate(b.x + b.w / 2, b.y + b.h / 2); g.scale(0.96 + 0.04 * s, 0.96 + 0.04 * s); g.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
              softCard(g, b.x, b.y, b.w, b.h, 26, th, a * M.clamp(s * 2));
              g.fillStyle = th.ph; [0, 1, 2].forEach((d) => { g.beginPath(); g.arc(b.x + b.w - 46 - d * 16, b.y + 36, 4.5, 0, TAU); g.fill(); });
              g.fillStyle = th.faint; M.rr(g, b.x + 40, b.y + 28, 120, 14, 7); g.fill();
              g.restore();
              g.globalAlpha = a; drawWords(g, L, c.t, th, { alpha: a }); g.globalAlpha = 1;
            } else {
              drawWords(g, L, c.t, th, { alpha: a, wait: i === li && !(pre && c.t < PRE.end - 0.06) });
            }
            g.restore();
          }
          const nl = cue.lines[li + 1];
          if (nl && c.t >= nl.t0 - 0.1 && lineHost.get(nl).host !== 'bubble') { const NL = LAY.get(nl); if (NL) drawWords(g, NL, c.t, th, { wait: true }); }
          if (!mFirst) drawMascot(g, c.t, th);
          drawCursor(g, c.t);
        });
      },
      fact(g, cue, c) {
        const L = LAY.get(cue); if (!L) return;
        themed(g, c, (th, k) => {
          const s = M.sp(c.lt - 0.05, 'snappy'), out = M.clamp((c.t - (cue.t1 - 0.16)) / 0.16), a = (1 - out) * M.clamp(s * 2);
          const press = c.t >= L.stomp ? 6 * Math.exp(-(c.t - L.stomp) * 14) : 0;
          const spot = 0.34 * M.e(c.t, L.stomp, L.stomp + 0.4, M.ease.outQuint) * (1 - out);
          spotlight(g, k, L.bx + L.bw / 2, L.by + L.bh / 2, spot);
          applyCam(g, k);
          const x = L.bx, y = L.by + press + (1 - s) * 30;
          softCard(g, x, y, L.bw, L.bh, 28, th, a);
          const air = mascotAt(c.t).air; if (air) drawMascot(g, c.t, th);
          g.globalAlpha = a;
          // status row: a dot that turns into a pixel check when the mascot stomps
          const done = c.t >= L.stomp;
          if (done) blit(g, CHECK, x + L.pad, y + L.pad - 4, 6); else { g.fillStyle = th.ph; g.beginPath(); g.arc(x + L.pad + 16, y + L.pad + 12, 12, 0, TAU); g.fill(); }
          M.text(g, (cue.kicker || '').toUpperCase(), x + L.pad + 56, y + L.pad + 24, { size: 30, family: UI, weight: 600, tracking: 0.12, color: th.sub });
          let yy = y + L.pad + 34 + 40 + L.big * 0.74;
          M.text(g, cue.big, x + L.pad, yy, { size: L.big, family: UI, weight: 800, tracking: -0.03, color: th.ink });
          yy += 50;
          L.lab.forEach((ln) => { yy += 50; M.text(g, ln, x + L.pad, yy, { size: 42, family: UI, weight: 500, color: th.ink }); yy += 6; });
          if (L.note.length) { yy += 20; L.note.forEach((ln) => { yy += 40; M.text(g, ln, x + L.pad, yy, { size: 30, family: UI, weight: 500, color: th.sub }); }); }
          g.globalAlpha = 1;
          if (!air) drawMascot(g, c.t, th);
          drawCursor(g, c.t);
        });
      },
      facts(g, cue, c) {
        const L = LAY.get(cue); if (!L) return;
        themed(g, c, (th) => {
          const s = M.sp(c.lt, 'snappy'), out = M.clamp((c.t - (cue.t1 - 0.16)) / 0.16), a = (1 - out) * M.clamp(s * 2);
          softCard(g, L.bx, L.by + (1 - s) * 30, L.bw, L.bh, 28, th, a);
          const air = mascotAt(c.t).air; if (air) drawMascot(g, c.t, th); // in flight it passes behind the rows
          g.globalAlpha = a;
          M.text(g, (cue.kicker || '').toUpperCase(), L.bx + 60, L.by + 70, { size: 30, family: UI, weight: 600, tracking: 0.12, color: th.sub });
          cue.items.forEach((it, i) => {
            const ry = L.rowY[i], on = c.t >= it.t - 0.06 + (i === 0 ? 0.25 : 0);
            g.fillStyle = th.line; g.fillRect(L.bx + 40, ry - 30, L.bw - 80, 1.5);
            g.strokeStyle = on ? '#2F9E4F' : th.ph; g.lineWidth = 3; M.rr(g, L.bx + 60, ry - 22, 44, 44, 10); g.stroke();
            if (on) {
              const p = M.ease.outQuint(M.clamp((c.t - it.t + 0.06) / 0.18));
              blit(g, CHECK, L.bx + 64, ry - 14, 6);
              g.save(); g.beginPath(); g.rect(L.bx + 130, ry - 30, L.bw - 160, L.rh); g.clip();
              const f = L.f, bs = 96 * f, ls = 38 * Math.max(0.8, f), lo = { size: ls, family: UI, weight: 500 };
              M.text(g, it.big, L.bx + 140, ry - 30 + 106 * f - (1 - p) * 40 * f, { size: bs, family: UI, weight: 800, tracking: -0.03, color: th.ink });
              // a long label wraps into the right half of the row instead of running under the number
              const lab = M.wrap(g, it.label || '', L.bw * 0.42, lo).slice(0, 2), lh = ls * 1.12;
              lab.forEach((ln, j) => M.text(g, ln, L.bx + L.bw - 60, ry - 30 + 96 * f - (lab.length - 1 - j) * lh - (1 - p) * 26 * f, { ...lo, color: th.sub, align: 'right' }));
              g.restore();
            } else {
              // skeleton row while the item has not arrived
              const f = L.f; g.fillStyle = th.faint; M.rr(g, L.bx + 140, ry - 30 + 40 * f, 380, 44 * f, 12 * f); g.fill(); M.rr(g, L.bx + L.bw - 300, ry - 30 + 52 * f, 240, 24 * f, 12 * f); g.fill();
            }
          });
          g.globalAlpha = 1;
          if (!air) drawMascot(g, c.t, th);
          drawCursor(g, c.t);
        });
      },
      caption(g, cue, c) {
        // frosted-glass caption pill, screen space, above the 96 px margin
        const th = isDark(c.t) ? DARK : LIGHT;
        const s = M.sp(c.lt, 'ui'), out = M.clamp((c.t - (cue.t1 - 0.15)) / 0.15), a = M.clamp(s * 1.5) * (1 - out);
        if (a <= 0) return;
        g.setTransform(1, 0, 0, 1, 0, 0);
        const o = { size: 34, family: UI, weight: 500 }, tw = M.measure(g, cue.text, o), w = tw + 76, h = 74;
        const x = 960 - w / 2, y = H - 96 - h + (1 - s) * 16;
        g.save(); g.globalAlpha = a; M.rr(g, x, y, w, h, h / 2); g.clip();
        g.filter = 'blur(14px)'; g.drawImage(g.canvas, x, y, w, h, x, y, w, h); g.filter = 'none';
        g.fillStyle = th.glass; g.fillRect(x, y, w, h); g.restore();
        g.save(); g.globalAlpha = a; g.strokeStyle = th.dark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.9)'; g.lineWidth = 1.5; M.rr(g, x, y, w, h, h / 2); g.stroke();
        M.text(g, cue.text, 960, y + h / 2 + 12, { ...o, color: th.glassInk, align: 'center' }); g.restore();
      },
      cta(g, cue, c) {
        const L = LAY.get(cue); if (!L) return;
        themed(g, c, (th) => {
          const lt = c.lt;
          M.text(g, (cue.kicker || '').toUpperCase(), PCX, 206, { size: 28, family: UI, weight: 600, tracking: 0.12, color: th.sub, align: 'center' });
          L.head.ws.forEach((w, i) => {
            const p = M.sp(lt - 0.1 - i * 0.07, 'snappy');
            g.save(); g.beginPath(); g.rect(w.x - 20, w.y - L.head.size, w.width + 40, L.head.size * 1.3); g.clip();
            M.text(g, w.w, w.x, w.y + (1 - p) * L.head.size * 0.9, { size: L.head.size, family: SERIF, weight: 400, color: th.ink });
            g.restore();
          });
          const b = L.btn, T = L.T;
          if (b) {
            const bp = M.sp(lt - 0.45, 'playful'), press = c.t >= L.stomp ? 5 * Math.exp(-(c.t - L.stomp) * 14) : 0;
            g.save(); g.translate(b.x + b.w / 2, b.y + b.h / 2 + press); g.scale(0.8 + 0.2 * bp, 0.8 + 0.2 * bp); g.globalAlpha = M.clamp(bp * 2);
            g.fillStyle = c.t >= T(3.5) && c.t < T(3.8) ? ACC_D : ACC; M.rr(g, -b.w / 2, -b.h / 2, b.w, b.h, b.h / 2); g.fill();
            M.text(g, cue.date, 0, 14, { size: 40, family: UI, weight: 700, tracking: 0.02, color: EYE, align: 'center' });
            g.restore();
          }
          const sa = M.clamp((lt - 0.8) / 0.3);
          g.globalAlpha = sa; L.sub.forEach((ln, i) => M.text(g, ln, PCX, L.subY + i * 40, { size: 30, family: UI, weight: 500, color: th.sub, align: 'center' })); g.globalAlpha = 1;
          drawMascot(g, c.t, th);
          drawCursor(g, c.t);
          // the window dims as the mascot sleeps
          const dim = 0.16 * M.e(c.t, T(10.9), T(13.9), M.ease.inOutSine);
          if (dim > 0) { g.fillStyle = `rgba(30,18,10,${dim})`; g.fillRect(-400, -300, 2800, 1700); }
        });
      },
    },
    post(g, c) {
      // motion blur only on whips, derived from camera speed
      const k1 = cam(c.t), dx = (oxAt(c.t) - oxAt(c.t - 1 / 30)) * k1.z;
      if (Math.abs(dx) > 28) {
        const b = BLUR.getContext('2d'); b.drawImage(g.canvas, 0, 0, 960, 540);
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
        const n = 8, span = M.clamp(Math.abs(dx) * 0.9, 0, 260) * Math.sign(dx);
        for (let i = 0; i < n; i++) { g.globalAlpha = 0.17; g.drawImage(BLUR, -span * (i / (n - 1) - 0.5), 0, W, H); }
        g.restore();
      }
    },
  };
})();
