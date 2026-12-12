/* STYLE: vox — Vox-documentary explainer collage.
 * Paper FBF7EE, cream F1E6D0, editorial red B8312A, navy 14213D, highlighter yellow F2C230.
 * Torn paper strips and cards with small baked shadows, halftone fields, paper tooth + film grain.
 * Oswald 700 condensed blocks for statements, Archivo Narrow 700 for labels, Fraunces for prose.
 * Motion: every shape is STEPPED on twos (12 poses/s); sung words switch on their own frame,
 * a yellow highlighter swipes across each word as it is sung, hero words get a red swipe,
 * red marker circles draw around numbers. Grounds change by section with a torn-sheet wipe.
 */
(function () {
  const P = { paper: '#FBF7EE', cream: '#F1E6D0', red: '#B8312A', navy: '#14213D', yellow: '#F2C230', white: '#FFFDF7' };
  const D = 'Oswald', N = 'Archivo Narrow', S = 'Fraunces';
  const MG = 96, W0 = 1920, H0 = 1080;
  const q2 = (x) => Math.floor(x * 12 + 1e-6) / 12;               // on twos (24 fps poses)
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const CIRCLE = /\d|^ten[,.]?$/i;
  const TL = () => window.TIMELINE;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

  // ---------- torn paper ----------
  function tornPoly(x0, y0, w, h, seed, amp) {
    const r = M.rng(seed), pts = [];
    const edge = (ax, ay, bx, by, nx, ny, a) => {
      const len = Math.hypot(bx - ax, by - ay); let d = 0;
      while (d < len) {
        const u = d / len, big = r() < 0.07 ? a * 1.7 * (r() < 0.5 ? -1 : 1) : 0;
        const j = (r() - 0.5) * 2 * a + big;
        pts.push([ax + (bx - ax) * u + nx * j, ay + (by - ay) * u + ny * j]);
        d += 5 + r() * 12;
      }
    };
    edge(x0, y0, x0 + w, y0, 0, -1, amp);
    edge(x0 + w, y0, x0 + w, y0 + h, 1, 0, amp * 1.6);
    edge(x0 + w, y0 + h, x0, y0 + h, 0, 1, amp);
    edge(x0, y0 + h, x0, y0, -1, 0, amp * 1.6);
    return pts;
  }
  const poly = (x, pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); };
  const darker = { [P.cream]: 'rgba(120,80,30,0.10)', [P.paper]: 'rgba(120,90,40,0.08)', [P.red]: 'rgba(60,10,10,0.22)', [P.navy]: 'rgba(241,230,208,0.10)', [P.yellow]: 'rgba(140,90,0,0.15)' };
  const cards = new Map();
  // a torn card with its white torn core, baked shadow, fibres and corner halftone (cached, deterministic)
  function card(w, h, color, seed, opt = {}) {
    w = Math.round(w / 4) * 4; h = Math.round(h / 4) * 4;
    const key = [w, h, color, seed, opt.shadow ?? 1].join('|');
    if (cards.has(key)) return cards.get(key);
    const m = 40, c = mk(w + m * 2, h + m * 2), x = c.getContext('2d');
    x.translate(m, m);
    const amp = opt.amp ?? 3.2;
    const core = tornPoly(-3, -3, w + 6, h + 6, seed * 7 + 1, amp * 1.2), main = tornPoly(0, 0, w, h, seed * 7 + 2, amp);
    if ((opt.shadow ?? 1) > 0) {
      x.save(); x.filter = 'blur(6px)'; x.fillStyle = 'rgba(20,24,40,' + (0.30 * (opt.shadow ?? 1)) + ')';
      x.translate(6, 9); poly(x, core); x.fill(); x.restore();
    }
    x.fillStyle = P.white; poly(x, core); x.fill();
    x.fillStyle = color; poly(x, main); x.fill();
    x.save(); poly(x, main); x.clip();
    const r = M.rng(seed * 13 + 5);
    x.lineWidth = 1;
    for (let i = 0; i < (w * h) / 700; i++) {
      const px = r() * w, py = r() * h, a = r() * Math.PI, l = 4 + r() * 10;
      x.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.05)';
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
    const cx = r() < 0.5 ? 0 : w, cy = r() < 0.5 ? 0 : h, R = Math.max(w, h) * 0.55;
    M.halftone(x, 0, 0, w, h, 9, (px, py) => M.clamp(1 - Math.hypot(px - cx, py - cy) / R) * 0.55, darker[color] || 'rgba(0,0,0,0.08)');
    x.restore();
    const o = { cv: c, m, w, h };
    cards.set(key, o);
    return o;
  }
  // draw a card centred at (cx,cy), rotated; then run fn in the card's local frame (origin = card top-left)
  function place(g, cd, cx, cy, rot, fn) {
    g.save(); g.translate(cx, cy); g.rotate(rot);
    g.drawImage(cd.cv, -cd.w / 2 - cd.m, -cd.h / 2 - cd.m);
    if (fn) { g.translate(-cd.w / 2, -cd.h / 2); fn(); }
    g.restore();
  }

  // ---------- precomputed textures ----------
  let TEX = null;
  function tex() {
    if (TEX) return TEX;
    TEX = {};
    // paper tooth (multiply): near-white speckle and soft fibre blotches
    const tw = 960, th = 540, tc = mk(tw, th), tx = tc.getContext('2d'), d = tx.createImageData(tw, th), r = M.rng(77);
    for (let i = 0; i < d.data.length; i += 4) {
      const p = i / 4, X = p % tw, Y = (p / tw) | 0;
      const blot = M.noise2(X * 0.012, Y * 0.012, 3) * 8 + M.noise2(X * 0.05, Y * 0.05, 4) * 4;
      const v = 246 + blot - r() * 14;
      d.data[i] = v; d.data[i + 1] = v - 2; d.data[i + 2] = v - 6; d.data[i + 3] = 255;
    }
    tx.putImageData(d, 0, 0); TEX.tooth = tc;
    // halftone blobs per colour
    const blob = (col) => { const c = mk(900, 900), x = c.getContext('2d'); M.halftone(x, 0, 0, 900, 900, 20, (px, py) => Math.pow(M.clamp(1 - Math.hypot(px - 450, py - 450) / 440), 0.9), col); return c; };
    TEX.blob = { navy: blob(P.navy), red: blob(P.red), cream: blob(P.cream), yellow: blob(P.yellow) };
    // rising halftone band (dense at the bottom)
    const band = (col) => { const c = mk(1920, 700), x = c.getContext('2d'); M.halftone(x, 0, 0, 1920, 700, 22, (px, py) => Math.pow(py / 700, 1.4), col); return c; };
    TEX.band = { red: band(P.red), navy: band(P.navy) };
    // highlighter stroke texture
    const hc = mk(2400, 120), hx = hc.getContext('2d'), hr = M.rng(9);
    const top = [], bot = [];
    for (let X = 0; X <= 2400; X += 24) { top.push([X, 8 + hr() * 10]); bot.push([X, 108 - hr() * 10]); }
    hx.fillStyle = P.yellow; hx.beginPath(); top.forEach((p, i) => (i ? hx.lineTo(...p) : hx.moveTo(...p))); bot.reverse().forEach((p) => hx.lineTo(...p)); hx.closePath(); hx.fill();
    hx.save(); hx.clip(); hx.globalAlpha = 0.18; hx.strokeStyle = '#d9a300'; hx.lineWidth = 3;
    for (let k = 0; k < 9; k++) { const y = 14 + k * 11 + hr() * 4; hx.beginPath(); hx.moveTo(0, y); for (let X = 0; X <= 2400; X += 60) hx.lineTo(X, y + (hr() - 0.5) * 3); hx.stroke(); }
    hx.restore(); TEX.hl = hc;
    const rc = mk(2400, 120), rx = rc.getContext('2d'); rx.drawImage(hc, 0, 0); rx.globalCompositeOperation = 'source-in'; rx.fillStyle = P.red; rx.fillRect(0, 0, 2400, 120);
    rx.globalCompositeOperation = 'source-over'; rx.globalAlpha = 0.2; rx.drawImage(hc, 0, 0); TEX.hlRed = rc;
    // vertical torn edge for ground wipes
    const er = M.rng(31); TEX.edge = []; for (let y = -20; y <= H0 + 20; y += 9) TEX.edge.push([(er() - 0.5) * 16 + (er() < 0.08 ? 14 : 0), y]);
    return TEX;
  }
  let CAPH = null;
  function capH(g) { if (CAPH == null) { g.font = M.font(200, D, 700); CAPH = g.measureText('H').actualBoundingBoxAscent / 200 || 0.72; } return CAPH; }

  // highlighter swipe from x0, width w, behind text at baseline y with size
  // asc (optional): the word's real glyph ascent in px; accents above cap height (É, Ö) get a taller swipe so they stay visible
  function swipe(g, x0, w, y, size, red, asc) {
    if (w <= 2) return;
    const hl = red ? tex().hlRed : tex().hl, ch = +capH(g);
    const up = Math.max(ch * size, asc || 0);
    const top = y - up - size * 0.12, h = up + size * 0.26;
    g.drawImage(hl, 0, 0, Math.min(2400, w * 120 / h * 0.6 + 40), 120, x0, top, w, h);
  }
  const ASC = new Map();
  function ascOf(g, w, size) {
    if (!/[^\x00-\x7F]/.test(w)) return 0;
    const k = w + '|' + size; if (ASC.has(k)) return ASC.get(k);
    g.save(); g.font = M.font(size, D, 700); const a = g.measureText(w).actualBoundingBoxAscent || 0; g.restore();
    ASC.set(k, a); return a;
  }
  // hand-drawn marker circle, p 0..1 drawn
  function circle(g, cx, cy, rx, ry, p, seed, color = P.red, lw = 9) {
    if (p <= 0) return;
    const r = M.rng(seed), a0 = -2.4 + r() * 0.5, span = M.TAU * 1.12, n = 96, k = Math.max(1, Math.floor(n * M.clamp(p)));
    const tilt = (r() - 0.5) * 0.12;
    g.save(); g.translate(cx, cy); g.rotate(tilt);
    g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i <= k; i++) {
      const u = i / n, a = a0 + span * u, wob = 1 + 0.035 * Math.sin(u * 11 + seed) + 0.07 * Math.max(0, u - 0.86) / 0.14;
      const X = Math.cos(a) * rx * wob, Y = Math.sin(a) * ry * wob;
      i ? g.lineTo(X, Y) : g.moveTo(X, Y);
    }
    g.stroke(); g.restore();
  }

  // ---------- timeline helpers ----------
  let MAIN = null;
  const mains = () => MAIN || (MAIN = TL().cues.filter((c) => c.type !== 'caption').sort((a, b) => a.t0 - b.t0));
  const caps = () => TL().cues.filter((c) => c.type === 'caption');
  const capOverlap = (a, b) => caps().some((c) => c.t0 < b && c.t1 > a);
  const capAt = (t) => caps().find((c) => t >= c.t0 && t < c.t1);
  const cueIdx = (cue) => mains().indexOf(cue);
  // a verse that comes after the first chorus gets the second-verse ground (was: t0 > 80 on the tuning song);
  // a film without choruses alternates the two paper grounds between its lyric cues so it still varies
  function laterVerse(cue) {
    const ms = mains(), ch = ms.find((m) => m.type === 'lyric' && m.section === 'chorus');
    if (ch) return cue.t0 >= ch.t1 - 0.01;
    const ly = ms.filter((m) => m.type === 'lyric');
    return ly.indexOf(cue) % 2 === 1;
  }
  // the video's main title: timeline title, else the title cue with the most words, else the first lyric line
  function mainTitle() {
    const T = TL(), ts = T.cues.filter((c) => c.type === 'title' && c.text).sort((a, b) => b.text.split(' ').length - a.text.split(' ').length);
    if (ts[0]) return ts[0].text;
    if (T.title) return String(T.title);
    const ly = mains().find((c) => c.type === 'lyric' && c.lines && c.lines[0]);
    return ly ? ly.lines[0].text : '';
  }
  // wrap a block of Oswald text into rows that fit maxW, shrinking from max toward min (never below min)
  function fitRows(g, str, maxW, max, min, maxRows = 3) {
    let rows = [str], size = max;
    for (let s = max; s >= min; s -= 8) {
      size = s; rows = M.wrap(g, str, maxW - s * 0.4, { size: s, family: D, weight: 700, tracking: -0.005 });
      if (rows.length <= maxRows && rows.every((r) => M.measure(g, r, { size: s, family: D, weight: 700, tracking: -0.005 }) + s * 0.4 <= maxW)) break;
    }
    return { size, rows };
  }
  function groundOf(cue) {
    if (!cue) return { col: P.paper, kind: 'paper' };
    switch (cue.type) {
      case 'title': return { col: P.paper, kind: 'paper' };
      case 'fact': return { col: P.navy, kind: 'navy' };
      case 'facts': return { col: P.paper, kind: 'paper' };
      case 'cta': return { col: P.navy, kind: 'navy' };
      case 'lyric':
        if (cue.section === 'chorus') return { col: P.red, kind: 'red' };
        if (cue.section === 'pre') return { col: P.cream, kind: 'pre' };
        if (cue.section === 'bridge') return { col: P.cream, kind: 'bridge' };
        if (cue.section === 'call') return { col: P.navy, kind: 'navy' };
        if (cue.section === 'outro') return cue.lines.length > 1 ? { col: P.red, kind: 'red' } : { col: P.navy, kind: 'navy' };
        return { col: P.paper, kind: laterVerse(cue) ? 'paper2' : 'paper' };
    }
    return { col: P.paper, kind: 'paper' };
  }
  // seconds of empty screen before a main cue (from the previous main cue's end, or from 0)
  function gapBefore(cue) { const ms = mains(), i = ms.indexOf(cue); const e = i > 0 ? Math.max(...ms.slice(0, i).map((m) => m.t1)) : 0; return Math.max(0, cue.t0 - e); }
  const isDark = (col) => col === P.navy || col === P.red;

  function paintGround(g, c, gr, cue) {
    const { W, H, t } = c, T = tex();
    g.fillStyle = gr.col; g.fillRect(0, 0, W, H);
    const ci = cue ? cueIdx(cue) : 0;
    let li = 0; if (cue && cue.type === 'lyric') li = M.lineAt(cue, t);
    const r = M.rng(ci * 101 + li * 17 + 3);
    if (gr.kind === 'paper') {
      // collage: a big cream sheet behind, a navy halftone blob that moves per line (cut, not drift)
      const bx = r() < 0.5 ? -200 + r() * 300 : W - 700 - r() * 300, by = -250 + r() * 500;
      g.globalAlpha = 0.11; g.drawImage(T.blob.navy, bx, by); g.globalAlpha = 1;
      const fx = r(), fy = r(), fr = r();
      if (cue && cue.type === 'lyric' && li === 0 && ci === 0 && gapBefore(cue) > 0.01 && cue.lines && cue.lines.length) {
        // the film opens on this line (frame 0 / thumbnail): the cream sheet hugs the text block instead of trailing below it
        const L = lineLayout(g, cue, 0), x0 = Math.min(...L.rows.map((rw) => rw.x)), x1 = Math.max(...L.rows.map((rw) => rw.x + rw.sw));
        const y0 = L.rows[0].y, y1 = L.rows[L.rows.length - 1].y + L.stripH;
        const sh = card(x1 - x0 + 160, y1 - y0 + 130, P.cream, 900 + ci, { shadow: 0.5, amp: 5 });
        place(g, sh, (x0 + x1) / 2 + 30, (y0 + y1) / 2 + 30, (fr - 0.5) * 0.06);
      } else {
        const sh = card(1500, 760, P.cream, 900 + ci, { shadow: 0.5, amp: 5 });
        place(g, sh, W * (0.42 + fx * 0.16), H * (0.46 + fy * 0.1), (fr - 0.5) * 0.06);
      }
    } else if (gr.kind === 'paper2') {
      // second verse: a torn navy sheet takes one side, a yellow halftone blob the other; both cut per line
      const right = li % 2 === 0;
      g.globalAlpha = 0.16; g.drawImage(T.blob.yellow, right ? -300 + r() * 200 : W - 700 - r() * 200, H - 650 + r() * 300); g.globalAlpha = 1;
      const sh = card(900, 1500, P.navy, 820 + li % 4, { shadow: 0.8, amp: 7 });
      place(g, sh, right ? W - 170 - r() * 120 : 170 + r() * 120, H * 0.5, (r() - 0.5) * 0.12);
    } else if (gr.kind === 'pre') {
      const u = cue ? M.clamp((t - cue.t0) / (cue.t1 - cue.t0)) : 0;
      const h = 260 + 520 * q2(u * 4) / 4;  // band rises in 4 stepped tiers through the pre-chorus
      g.globalAlpha = 0.22; g.drawImage(T.band.red, 0, H - h, W, h); g.globalAlpha = 1;
      g.globalAlpha = 0.10; g.drawImage(T.blob.navy, W - 640 - r() * 200, -280 + r() * 200); g.globalAlpha = 1;
    } else if (gr.kind === 'bridge') {
      g.globalAlpha = 0.12; g.drawImage(T.blob.red, -260 + r() * 300, H - 640 + r() * 200); g.globalAlpha = 1;
      const sh = card(2400, 300, P.navy, 700 + li, { shadow: 0.6, amp: 6 });
      place(g, sh, W * 0.5, H * (0.2 + r() * 0.6), -0.18 + r() * 0.08);
    } else if (gr.kind === 'red') {
      g.globalAlpha = 0.16; g.drawImage(T.blob.navy, -200 + r() * 1300, -300 + r() * 600); g.globalAlpha = 1;
      // torn navy + cream shards that land on downbeats (stepped), alternate sides
      const Db = M.A.downbeats, k = M.lastOf(Db, t);
      for (let j = Math.max(0, k - 1); j <= k; j++) {
        if (j < 0 || Db[j] < (cue ? cue.t0 : 0)) continue;
        const rr = M.rng(j * 31 + 7), lt = q2(t - Db[j]);
        const left = j % 2 === 0, col = rr() < 0.7 ? P.navy : P.cream;
        const sh = card(900 + rr() * 300, 420 + rr() * 200, col, 300 + (j % 6), { shadow: 0.8, amp: 7 });
        const p = M.sp(lt, 'snappy'), tx = left ? -120 + rr() * 260 : W + 120 - rr() * 260, ty = rr() * H;
        const fromX = left ? -900 : W + 900;
        place(g, sh, M.lerp(fromX, tx, p), ty, (rr() - 0.5) * 0.5);
      }
    } else if (gr.kind === 'navy') {
      g.globalAlpha = 0.09; g.drawImage(T.blob.cream, W - 760 - r() * 300, -260 + r() * 400); g.globalAlpha = 1;
      const sh = card(1100, 380, P.red, 500 + ci, { shadow: 0.9, amp: 6 });
      if (cue && cue.type === 'cta') place(g, sh, W + 60, MG + 120, 0.35);
      else place(g, sh, W - 200 + r() * 120, H - 60 - r() * 80, -0.22 + r() * 0.1);
    }
    g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = isDark(gr.col) ? 0.6 : 0.9; g.drawImage(T.tooth, 0, 0, W, H); g.restore();
  }

  // ---------- layouts ----------
  const lineCache = new Map();
  function lineLayout(g, cue, li) {
    const key = cueIdx(cue) + ':' + li;
    if (lineCache.has(key)) return lineCache.get(key);
    const line = cue.lines[li], next = cue.lines[li + 1];
    const start = line.t0 - 0.15, end = next ? Math.min(next.t0 - 0.15, line.t1 + 0.6) : line.t1 + 0.6;
    const cap = capOverlap(start, end);
    const bottom = H0 - MG - (cap ? 160 : 0), top = MG + 10, avail = bottom - top;
    const src = line.words && line.words.length ? line.words : String(line.text || '').split(/\s+/).filter(Boolean).map((w, i, a) => ({ w, s: line.t0 + (line.t1 - line.t0) * i / a.length, e: line.t0 + (line.t1 - line.t0) * (i + 1) / a.length }));
    const words = src.map((w) => ({ ...w, w: String(w.w).toUpperCase() }));
    if (!words.length) words.push({ w: '', s: line.t0, e: line.t1 });
    const ch = +capH(g);
    let best = null;
    const sizes = cue.hero ? [230, 210, 190, 170, 150, 135, 120] : [180, 165, 150, 135, 122, 112];
    for (const s of sizes) {
      const padX = s * 0.2, maxW = W0 - MG * 2 - padX * 2 - 40;
      const lay = M.layoutWords(g, words, { size: s, family: D, weight: 700, tracking: -0.005, maxW });
      const padY = s * 0.2, stripH = ch * s + padY * 2, pitch = stripH + s * 0.1;
      const hb = lay.rows * pitch - s * 0.1;
      best = { lay, size: s, padX, padY, stripH, pitch, hb };
      if (lay.rows <= 3 && hb <= avail) break;
    }
    const r = M.rng(cueIdx(cue) * 59 + li * 13 + 1);
    const rows = [];
    for (let k = 0; k < best.lay.rows; k++) {
      const ws = best.lay.filter((w) => w.row === k), rw = ws[ws.length - 1].x + ws[ws.length - 1].width;
      rows.push({ ws, rw, sw: rw + best.padX * 2 });
    }
    const centre = li % 2 === 1;
    const y0 = top + (avail - best.hb) * (0.35 + r() * 0.3);
    rows.forEach((row, k) => {
      const slack = W0 - MG * 2 - row.sw;
      row.x = centre ? MG + slack / 2 + (r() - 0.5) * Math.min(80, slack) : MG + Math.min(slack, k * 46 + r() * 30);
      row.x = M.clamp(row.x, MG, W0 - MG - row.sw);
      row.y = y0 + k * best.pitch;
      row.rot = (r() - 0.5) * 0.035;
      row.seed = (cueIdx(cue) * 31 + li * 7 + k) % 40;
    });
    const o = { ...best, rows, start, end };
    lineCache.set(key, o);
    return o;
  }

  function strip(g, t0, t, x, y, w, h, rot, color, seed, fn, opt = {}) {
    const lt = q2(t - t0); if (lt < 0) return;
    const p = M.sp(lt, 'snappy');
    const ex = opt.exit != null ? M.ease.inExpo(M.clamp(q2(t - opt.exit) / 0.15)) : 0;
    const dy = -(1 - p) * 60, dx = -ex * (x + w + 120);
    const cd = card(w, h, color, seed);
    place(g, cd, x + w / 2 + dx, y + h / 2 + dy, rot + (1 - p) * 0.04, fn);
  }

  function chip(g, text, x, y, t0, t, bg, fg, size = 30, seed = 3, exit) {
    let tw = M.measure(g, text, { size, family: N, weight: 700, tracking: 0.12 });
    const room = W0 - x - MG - 44;
    if (tw > room) { size = Math.max(24, Math.floor(size * room / tw)); tw = M.measure(g, text, { size, family: N, weight: 700, tracking: 0.12 }); }
    const w = tw + 44, h = size * 1.7;
    strip(g, t0, t, x, y, w, h, -0.012, bg, seed, () => M.text(g, text, 22, h * 0.5 + size * 0.36, { size, family: N, weight: 700, tracking: 0.12, color: fg }), { exit });
    return { w, h };
  }

  // a fully formed Oswald block on a strip, with a marker circle on any digit token
  function bigBlock(g, str, size, x, y, t0, t, color, fg, seed, o = {}) {
    if (!str || !String(str).trim()) return { w: 0, h: 0 };
    const ch = +capH(g), padX = size * 0.2, padY = size * 0.2;
    const tw = M.measure(g, str, { size, family: D, weight: 700, tracking: -0.005 });
    const w = tw + padX * 2, h = ch * size + padY * 2;
    strip(g, t0, t, x, y, w, h, o.rot ?? -0.015, color, seed, () => {
      const bl = padY + ch * size;
      const lt = q2(t - t0);
      const toks = str.split(' ');
      const hasNum = toks.findIndex((k) => /\d/.test(k));
      if (o.mark !== false && hasNum < 0) { // no number: highlighter swipe across the block
        const p = M.ease.outCubic(M.clamp((lt - (o.markAt ?? 0.3)) / 0.35));
        swipe(g, padX - 10, (tw + 20) * p, bl, size, false);
      }
      M.text(g, str, padX, bl, { size, family: D, weight: 700, tracking: -0.005, color: fg });
      if (o.mark !== false && hasNum >= 0) {
        // circle the run of tokens from the first number token (e.g. "OCT 21" circles "21" + prefix month)
        let a = hasNum, b = hasNum;
        if (a > 0 && /^(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)$/.test(toks[a - 1])) a--;
        while (b + 1 < toks.length && /\d/.test(toks[b + 1])) b++;
        const pre = toks.slice(0, a).join(' '), seg = toks.slice(a, b + 1).join(' ');
        const x0 = padX + (pre ? M.measure(g, pre + ' ', { size, family: D, weight: 700, tracking: -0.005 }) : 0);
        const sw = M.measure(g, seg, { size, family: D, weight: 700, tracking: -0.005 });
        const p = M.clamp((lt - (o.markAt ?? 0.4)) / 0.4);
        circle(g, x0 + sw / 2, bl - ch * size / 2, sw / 2 + size * (0.3 + 0.05 * sw / size), ch * size / 2 + size * (0.3 + 0.03 * sw / size), q2(p * 2) / 2 + (p > 0 ? 0.04 : 0), seed + 11, o.circleCol || P.red, Math.max(7, size * 0.045));
      }
    }, { exit: o.exit });
    return { w, h };
  }

  window.STYLE = {
    name: 'vox',
    fonts: [`700 100px "${D}"`, `500 100px "${D}"`, `700 40px "${N}"`, `600 40px "${N}"`, `600 50px "${S}"`, `italic 400 40px "${S}"`, `italic 600 40px "${S}"`, `400 40px "${S}"`],
    bg(g, c) {
      const { W, H, t } = c, cue = c.cue, gr = groundOf(cue);
      if (!cue) {
        // before the first cue (or in a gap): paint the coming cue's ground and its composition already formed,
        // so frame 0 is never an empty sheet
        const nx = mains().find((m) => m.t0 > t);
        if (!nx) { const pv = mains().filter((m) => m.t1 <= t).pop(); paintGround(g, c, pv ? groundOf(pv) : gr, null); return; }
        paintGround(g, { ...c, t: nx.t0 }, groundOf(nx), nx);
        const fn = window.STYLE.cues[nx.type];
        if (fn) {
          g.save();
          if (nx.type === 'lyric') fn(g, nx, { ...c, cue: nx, pre: true });
          else if (nx.type === 'title') fn(g, nx, { ...c, cue: nx });
          else fn(g, nx, { ...c, cue: nx, t: nx.t0 + Math.min(1.6, (nx.t1 - nx.t0) * 0.5), held: true });
          g.restore();
        }
        return;
      }
      const lt = t - cue.t0, ms = mains(), i = ms.indexOf(cue), prev = i > 0 ? ms[i - 1] : null, pg = groundOf(prev);
      if (prev && pg.col !== gr.col && lt < 0.24) {
        // torn-sheet wipe: the new ground is a sheet of paper pulled across from the right, on twos
        paintGround(g, { ...c, t: prev.t1 - 0.001 }, pg, prev);
        const p = M.ease.outCubic(M.clamp(q2(lt) / 0.2));
        const x = W + 40 - (W + 120) * p, E = tex().edge;
        g.save(); g.fillStyle = 'rgba(20,24,40,0.25)'; g.beginPath(); E.forEach((e, k) => (k ? g.lineTo(x + e[0] - 10, e[1]) : g.moveTo(x + e[0] - 10, e[1]))); g.lineTo(W + 60, H + 30); g.lineTo(W + 60, -30); g.closePath(); g.fill();
        g.fillStyle = P.white; g.beginPath(); E.forEach((e, k) => (k ? g.lineTo(x + e[0] * 1.4 - 4, e[1]) : g.moveTo(x + e[0] * 1.4 - 4, e[1]))); g.lineTo(W + 60, H + 30); g.lineTo(W + 60, -30); g.closePath(); g.fill();
        g.beginPath(); E.forEach((e, k) => (k ? g.lineTo(x + e[0], e[1]) : g.moveTo(x + e[0], e[1]))); g.lineTo(W + 60, H + 30); g.lineTo(W + 60, -30); g.closePath(); g.clip();
        paintGround(g, c, gr, cue); g.restore();
      } else paintGround(g, c, gr, cue);
    },
    cues: {
      title(g, cue, c) {
        const { W, H, M, t } = c;
        // frame 0 (or a gap before this title) is already a finished composition
        const gap = gapBefore(cue), lead = (cue.t0 < 0.01 || gap > 0.01) ? 0.6 + gap : 0;
        const T0 = cue.t0 - lead, out = cue.t1 - 0.17, ch = +capH(g);
        if (cue.kicker) chip(g, cue.kicker.toUpperCase(), MG, MG, T0, t, P.navy, P.cream, 38, 4, out);
        const text = cue.text || mainTitle();
        const words = text.split(' ').filter(Boolean).map((w) => ({ w }));
        const subLines = cue.sub ? M.wrap(g, cue.sub, W - MG * 2 - 16, { size: 56, family: S, weight: 600, style: 'italic' }) : [];
        const subH = subLines.length ? 70 + (subLines.length - 1) * 68 + 24 : 0;
        let lay, size;
        for (const s of [300, 270, 240, 210, 185, 160, 140, 124, 110]) {
          lay = M.layoutWords(g, words, { size: s, family: D, weight: 700, tracking: -0.01, maxW: W - MG * 2 - s * 0.4 - 30 });
          size = s; const pitch = ch * s + s * 0.5, tight = ch * s + s * 0.48;
          if (lay.rows * pitch <= H - MG * 2 - 230 && lay.rows * tight + subH <= H - MG * 2 - 110) break;
        }
        const padY = size * 0.2, stripH = ch * size + padY * 2, pitch = stripH + size * 0.08;
        let y = MG + 110 + Math.max(0, (H - MG * 2 - 230 - lay.rows * pitch) * 0.35);
        for (let k = 0; k < lay.rows; k++) {
          const ws = lay.filter((w) => w.row === k), str = ws.map((w) => w.w).join(' ');
          const last = k === lay.rows - 1;
          bigBlock(g, str, size, MG + (k % 2) * 40, y, T0 + 0.08 + k * 0.1, t, last ? P.red : P.cream, last ? P.paper : P.navy, 20 + k, { mark: false, rot: (k % 2 ? 0.012 : -0.014), exit: out });
          y += pitch;
        }
        if (subLines.length) {
          const lt = q2(t - (T0 + 0.7));
          const y0 = Math.min(y + 70, H - MG - (subLines.length - 1) * 68);
          if (lt >= 0 && t < out + 0.1) subLines.forEach((l, i) => M.text(g, l, MG + 8, y0 + i * 68, { size: 56, family: S, weight: 600, style: 'italic', color: P.navy }));
        }
      },

      lyric(g, cue, c) {
        const { t } = c;
        if (!cue.lines || !cue.lines.length) return;
        let li = -1;
        for (let k = 0; k < cue.lines.length; k++) { const L = lineLayout(g, cue, k); if (t >= L.start && t <= L.end) li = k; }
        // pre-roll (frame 0 / gap before the cue): the first line already stands on its strips, nothing sung yet
        if (c.pre) li = 0;
        if (li < 0) return;
        const L = lineLayout(g, cue, li), gr = groundOf(cue);
        // strip time: fully landed during pre-roll, and the first line keeps standing when the cue then begins (no re-entry)
        const ts = c.pre || (li === 0 && gapBefore(cue) > 0.01) ? Math.max(t, L.start + 0.6) : t;
        const stripCol = P.paper;
        L.rows.forEach((row, k) => {
          strip(g, L.start + k * 0.08, ts, row.x, row.y, row.sw, L.stripH, row.rot, stripCol, row.seed, () => {
            const bl = L.padY + +capH(g) * L.size;
            // highlighter: runs from the row start to the word being sung, drawn on twos from each word's onset
            let hx = -1;
            const segs = [];
            row.ws.forEach((w) => {
              const on = w.s - 0.06; if (t < on) return;
              const p = M.clamp(q2(t - on) / Math.max(0.12, Math.min(0.3, w.e - w.s)));
              segs.push({ x: L.padX + w.x, w: w.width * p, hero: HERO.test(w.w), full: p >= 1, asc: ascOf(g, w.w, L.size) });
            });
            // merge consecutive non-hero segments into one continuous swipe
            let run = null;
            const flush = () => { if (run) swipe(g, run.x - 14, run.e - run.x + 28, bl, L.size, false); run = null; };
            segs.forEach((s) => {
              if (s.hero) { flush(); swipe(g, s.x - 14, s.w + 28, bl, L.size, true, s.asc); return; }
              if (!run) run = { x: s.x, e: s.x + s.w }; else run.e = s.x + s.w;
            });
            flush();
            // unsung words: faint navy; in pre-roll (frame 0) the first line reads at a dim but legible level,
            // then settles to the faint level on twos as the cue begins
            const pre0 = li === 0 && cueIdx(cue) === 0 && gapBefore(cue) > 0.01;
            const dimA = c.pre ? 0.62 : pre0 ? 0.2 + 0.42 * (1 - M.clamp(q2(t - cue.t0) / 0.4)) : 0.2;
            row.ws.forEach((w) => {
              const sung = t >= w.s - 0.06, hero = HERO.test(w.w);
              const col = !sung ? M.hex(P.navy, dimA) : hero ? P.paper : P.navy;
              const opt = { size: L.size, family: D, weight: 700, tracking: -0.005, color: col };
              const hp = sung && hero ? M.clamp(q2(t - (w.s - 0.06)) / Math.max(0.12, Math.min(0.3, w.e - w.s))) : 1;
              if (hp < 1) {
                // a hero word mid-swipe: the whole word reads in navy, the swiped part turns paper on the red strip
                M.text(g, w.w, L.padX + w.x, bl, { ...opt, color: P.navy });
                g.save(); g.beginPath(); g.rect(L.padX + w.x - 14, 0, w.width * hp + 14, L.stripH + 40); g.clip();
                M.text(g, w.w, L.padX + w.x, bl, opt);
                g.restore();
              } else M.text(g, w.w, L.padX + w.x, bl, opt);
              if (sung && CIRCLE.test(w.w)) {
                const p = M.clamp(q2(t - w.s - 0.05) / 0.4), ch = +capH(g);
                circle(g, L.padX + w.x + w.width / 2, bl - ch * L.size / 2, w.width / 2 + L.size * 0.3, ch * L.size / 2 + L.size * 0.24, p, row.seed + 3, P.red, 10);
              }
            });
          }, { exit: c.pre ? Infinity : L.end - 0.15 });
        });
      },

      fact(g, cue, c) {
        const { W, H, M, t } = c, out = cue.t1 - 0.17, T0 = cue.t0, ch = +capH(g);
        let y = MG + 40;
        if (cue.kicker) { chip(g, cue.kicker.toUpperCase(), MG, y, T0, t, P.red, P.paper, 38, 7, out); }
        y += 110;
        const size = Math.min(300, M.fit(g, cue.big, W - MG * 2 - 200, { family: D, weight: 700 }, 96, 300));
        const b = bigBlock(g, cue.big, size, MG, y, T0 + 0.1, t, P.cream, P.navy, 12 + (cueIdx(cue) % 5), { exit: out, markAt: 0.45 });
        y += b.h + 80;
        const lt = q2(t - (T0 + 0.4));
        if (lt >= 0 && t < out + 0.05) {
          const dy = (1 - M.sp(lt, 'snappy')) * 24;
          const lines = cue.label ? M.wrap(g, cue.label, 1400, { size: 56, family: S, weight: 600 }) : [];
          lines.forEach((l, i) => M.text(g, l, MG + 6, y + dy + i * 68, { size: 56, family: S, weight: 600, color: P.paper }));
          y += lines.length * 68 + 6;
          if (cue.note && q2(t - (T0 + 0.6)) >= 0) M.text(g, cue.note, MG + 6, Math.min(y + 10, H - MG), { size: 38, family: S, weight: 400, style: 'italic', color: M.hex(P.cream, 0.85) });
        }
      },

      facts(g, cue, c) {
        const { W, H, M, t } = c, out = cue.t1 - 0.17;
        if (cue.kicker) chip(g, cue.kicker.toUpperCase(), MG, MG, cue.t0, t, P.navy, P.cream, 38, 9, out);
        // 2x2 grid for up to four items (the tuned look); three columns for more, rows as needed; room for a caption
        const n = cue.items.length, cols = n <= 4 ? 2 : 3, nrows = Math.max(2, Math.ceil(n / cols));
        const bottom = H - MG - (capOverlap(cue.t0, cue.t1) ? 150 : 0);
        const top = MG + 100, gap = 40, cw = (W - MG * 2 - gap * (cols - 1)) / cols, chh = (bottom - top - gap * (nrows - 1)) / nrows;
        const cur = M.lastOf(cue.items, t + 0.06);
        cue.items.forEach((it, k) => {
          const t0 = it.t - 0.06; if (t < t0) return;
          const col = k % cols, rowk = Math.floor(k / cols);
          const x = MG + col * (cw + gap), y = top + rowk * (chh + gap);
          strip(g, t0, t, x, y, cw, chh, (col % 2 ? 0.01 : -0.01) * (rowk === 0 ? 1 : -1), P.cream, 30 + k, () => {
            const ch = +capH(g);
            const lab = String(it.label || '').toUpperCase();
            const labSize = lab ? Math.max(26, Math.min(42, M.fit(g, lab, cw - 110, { family: N, weight: 700, tracking: 0.1 }, 26, 42))) : 0;
            const size = Math.min(230, (chh - (lab ? 130 : 70)) / ch, M.fit(g, it.big, cw - 160, { family: D, weight: 700 }, 72, 230));
            const bw = M.measure(g, it.big, { size, family: D, weight: 700 });
            const bx = 70, bl = lab ? Math.min((chh - 70) * 0.5 + ch * size * 0.5, chh - 50 - labSize - 20) : (chh + ch * size) * 0.5;
            const lt = q2(t - t0);
            const isCur = k === cur, hasNum = /\d/.test(it.big);
            if (!hasNum && isCur) swipe(g, bx - 12, (bw + 24) * M.ease.outCubic(M.clamp((lt - 0.12) / 0.3)), bl, size, false);
            if (!hasNum && !isCur) swipe(g, bx - 12, bw + 24, bl, size, false);
            M.text(g, it.big, bx, bl, { size, family: D, weight: 700, color: P.navy });
            if (hasNum) circle(g, bx + bw / 2, bl - ch * size / 2, bw / 2 + 36, ch * size / 2 + 30, isCur ? M.clamp(q2(lt - 0.12) / 0.35) : 1, 50 + k, P.red, 8);
            if (lab) M.text(g, lab, bx, Math.min(bl + 80, chh - 40), { size: labSize, family: N, weight: 700, tracking: 0.1, color: P.red });
          }, { exit: out });
        });
      },

      caption(g, cue, c) {
        const { W, H, M, t } = c, gr = groundOf(c.cue);
        // the narration line already stands on screen as the fact label (or title): do not say it twice
        const nz = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
        const mc = c.cue;
        if (mc && nz(cue.text) && [mc.label, mc.text, mc.big, mc.sub].some((s) => nz(s) === nz(cue.text))) return;
        const alt = isDark(gr.col), red = gr.kind === 'paper2';
        const bgc = red ? P.red : alt ? P.cream : P.navy, fg = red ? P.paper : alt ? P.navy : P.cream;
        const size = 46, tw = M.measure(g, cue.text, { size, family: N, weight: 700, tracking: 0.02 });
        const w = tw + 80, h = 92, x = MG, y = H - MG - h;
        const lt = q2(t - cue.t0), p = M.sp(lt, 'snappy'), ex = M.ease.inExpo(M.clamp(q2(t - (cue.t1 - 0.15)) / 0.15));
        const dy = (1 - p) * 140 + ex * 160;
        place(g, card(w, h, bgc, 61), x + w / 2, y + h / 2 + dy, -0.008, () => M.text(g, cue.text, 40, h / 2 + size * 0.36, { size, family: N, weight: 700, tracking: 0.02, color: fg }));
      },

      cta(g, cue, c) {
        const { W, H, M, t } = c, T0 = cue.t0, ch = +capH(g);
        let y = MG;
        if (cue.kicker) chip(g, cue.kicker.toUpperCase(), MG, y, T0 + 0.2, t, P.red, P.paper, 34, 14);
        y += 100;
        let lines = String(cue.text || '').split('|').map((s) => s.trim()).filter(Boolean);
        if (!lines.length && !cue.date) lines = [mainTitle()].filter(Boolean);   // an empty CTA closes on the video's own title
        // each part fits on one strip if it can at >= 100 px, else wraps onto more strips
        let size = Math.min(180, ...lines.map((l) => M.fit(g, l, W - MG * 2 - 260, { family: D, weight: 700 }, 100, 180)));
        if (lines.some((l) => M.measure(g, l, { size, family: D, weight: 700, tracking: -0.005 }) > W - MG * 2 - 120 - size * 0.4)) {
          const fr = lines.map((l) => fitRows(g, l, W - MG * 2 - 120, 150, 96, 3));
          size = Math.min(...fr.map((f) => f.size));
          lines = lines.flatMap((l) => M.wrap(g, l, W - MG * 2 - 120 - size * 0.4, { size, family: D, weight: 700, tracking: -0.005 }));
        }
        lines.forEach((l, k) => {
          const b = bigBlock(g, l, size, MG + k * 40, y, T0 + 0.35 + k * 0.12, t, k ? P.red : P.paper, k ? P.paper : P.navy, 40 + k, { mark: false, rot: k ? 0.01 : -0.012 });
          y += b.h + 14;
        });
        y += 30;
        if (cue.date) {
          // split "APPLY BY | OCT 21, 2026": the circled date gets its own card
          const toks = cue.date.split(' ');
          let k = toks.findIndex((s) => /\d/.test(s));
          if (k > 0 && /^[A-Z]{3}$/.test(toks[k - 1])) k--;
          const pre = toks.slice(0, Math.max(0, k)).join(' '), dt = toks.slice(Math.max(0, k)).join(' ');
          let x = MG, bh = 0;
          if (pre) { const b = bigBlock(g, pre, 110, x, y, T0 + 0.9, t, P.yellow, P.navy, 43, { mark: false, rot: -0.02 }); x += b.w + 60; bh = b.h; }
          const b = bigBlock(g, dt, 110, x, y, T0 + 1.0, t, P.cream, P.navy, 44, { markAt: 0.35, rot: 0.012 });
          y += Math.max(bh, b.h) + 50;
        }
        if (cue.sub && q2(t - (T0 + 1.4)) >= 0) {
          const ls = M.wrap(g, cue.sub, W - MG * 2 - 60, { size: 40, family: S, weight: 400 });
          const yy = Math.min(y + 20, H - MG - (ls.length - 1) * 54);
          ls.forEach((l, i) => M.text(g, l, MG + 6, yy + i * 54, { size: 40, family: S, weight: 400, color: P.cream }));
        }
      },
    },
    post(g, c) {
      c.M.vignette(g, c.W, c.H, 0.22, '20,24,40');
      c.M.grain(g, c.W, c.H, Math.floor(c.frame / 2), 0.07);   // grain also on twos
    },
  };
})();
