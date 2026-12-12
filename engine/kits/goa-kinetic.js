/* goa-kinetic — the Government of Alberta kinetic explainer family (Prototype Lab explainers, policy explainers, internal/story-briefing
 * story briefings): opaque coloured "grounds" that wipe in, Archivo 800/900 type, IBM Plex Mono eyebrows, a drifting dot grid, the
 * Alberta signature, a progress rail that fills within each scene, and elements that land on the narration words.
 * Re-created from kinetic/core.{js,css} and explainers/explainer.{js,css} (read-only study), on the AIDE deck engine.
 *
 * Spec: { kit: "goa-kinetic", theme: "goa-dark" | "goa-light", kit_options: { ministry, signature: true, label_mode }, scenes: [...] }
 * Scene fields shared by every type: ground (navy | sky | light | white | black), wipe (left | right | top | bottom), label (bottom-right
 * scene label), eyebrow. Cues: any "cue" is an exact phrase from the scene's narration ("word#2" = 2nd occurrence) or seconds from scene start.
 * Scene types are registered by name in K.scenes; this file holds the shared runtime plus the reference types `problem` and `who`.
 */
(function () {
  const W = 1920, H = 1080;
  const C = { navy: '#002C4E', sky: '#00B6ED', mid: '#0077CD', light: '#EAF6FE', pale: '#9AD7F9', white: '#FFFFFF', stone: '#D0D1DB', dots: '#5FC8F3',
    amber: '#E8A317', amberOnLight: '#B26B00', amberOnNavy: '#FFD27A', red: '#C0392B', redOnNavy: '#FF8A80', green: '#2E7D32', black: '#0B1015' };
  // grounds: background + four colour roles (ink, accent, soft, field = card fill)
  const GROUNDS = {
    navy: { bg: C.navy, ink: C.white, accent: C.sky, soft: C.pale, field: 'rgba(255,255,255,0.06)', dark: true },
    sky: { bg: C.sky, ink: C.navy, accent: C.white, soft: C.navy, field: 'rgba(0,44,78,0.10)', dark: false },
    light: { bg: C.light, ink: C.navy, accent: C.mid, soft: C.mid, field: 'rgba(0,44,78,0.06)', dark: false },
    white: { bg: C.white, ink: C.navy, accent: C.mid, soft: C.mid, field: 'rgba(0,44,78,0.05)', dark: false },
    black: { bg: C.black, ink: C.white, accent: C.sky, soft: C.pale, field: 'rgba(255,255,255,0.07)', dark: true },
  };
  const LIGHT_SWAP = { navy: 'light', light: 'navy', white: 'navy', sky: 'sky', black: 'white' };   // ?theme=light renders the same script inverted
  const FONT = { display: 'Archivo', mono: 'IBM Plex Mono' };

  const themeBase = (dark) => ({
    name: dark ? 'goa-dark' : 'goa-light', dark,
    palette: { bg: dark ? C.navy : C.light, surface: dark ? '#0A3A60' : C.white, ink: dark ? C.white : C.navy, mute: dark ? C.pale : '#3E5A74', line: dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,44,78,0.16)',
      accent: dark ? C.sky : C.mid, 'accent-ink': dark ? C.navy : C.white, good: C.green, warn: C.amberOnLight },
    surface2: dark ? '#0D4572' : '#DCEEFB', chartBase: '#7D98B3',
    chapter: { bg: C.navy, ink: C.white, mute: C.pale, accent: C.sky, line: 'rgba(255,255,255,0.16)' },
    caption: { bg: 'rgba(0,20,40,0.86)', ink: '#FFFFFF', dim: 'rgba(255,255,255,0.74)', chip: C.sky, border: null },
    code: { bg: '#001B31', bar: '#00243F', ink: '#E6F3FD', mute: '#8FB3CF', kw: C.sky, str: '#9FDDB5', num: C.amberOnNavy, com: '#7F9DB6', fn: C.pale },
    fonts: { display: { family: FONT.display, weight: 800, tracking: -0.02 }, body: { family: FONT.display, weight: 500 }, strong: { family: FONT.display, weight: 700 },
      ui: { family: FONT.display, weight: 600 }, mono: { family: FONT.mono, weight: 500 }, quote: { family: FONT.display, weight: 800, tracking: -0.02 } },
    radius: 22, shadow: null, border: true, texture: { grain: 0, grid: null, glow: false, vignette: 0, motif: null }, marker: 'square', kicker: 'caps', chrome: false,
  });

  // ---------- shared runtime (also used by the other goa-kinetic scene files) ----------
  const R = {};
  let A = null, DARK = true, OPT = {};
  R.C = C; R.GROUNDS = GROUNDS;
  R.ground = (s, dflt) => { let n = s.ground || dflt || 'navy'; if (!DARK) n = LIGHT_SWAP[n] || n; return { name: n, ...GROUNDS[n] }; };
  R.font = (weight, size, family = FONT.display) => `${weight} ${Math.round(size)}px "${family}"`;
  R.mono = (size, weight = 500) => R.font(weight, size, FONT.mono);
  // text with tracking (em), returns width
  R.text = (g, str, x, y, font, color, o = {}) => {
    g.font = font; g.letterSpacing = ((o.tracking || 0) * (parseFloat(font.match(/(\d+)px/)[1]))) + 'px'; g.fillStyle = color; g.textBaseline = o.baseline || 'alphabetic';
    const s = o.upper ? String(str).toUpperCase() : String(str), w = g.measureText(s).width;
    g.fillText(s, o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x, y); g.letterSpacing = '0px'; return w;
  };
  R.measure = (g, str, font, tracking = 0, upper = false) => { g.font = font; g.letterSpacing = (tracking * parseFloat(font.match(/(\d+)px/)[1])) + 'px'; const w = g.measureText(upper ? String(str).toUpperCase() : String(str)).width; g.letterSpacing = '0px'; return w; };
  R.wrap = (g, str, font, maxW, tracking = 0) => {
    const words = String(str || '').split(/\s+/).filter(Boolean), lines = []; let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (line && R.measure(g, t, font, tracking) > maxW) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line); return lines;
  };
  // fit a font size so `str` wraps into at most maxLines inside maxW (sizes from hi down to lo)
  R.fitSize = (g, str, weight, hi, lo, maxW, maxLines, tracking = 0) => { for (let sz = hi; sz >= lo; sz -= 2) if (R.wrap(g, str, R.font(weight, sz), maxW, tracking).length <= maxLines) return sz; return lo; };
  // easing (GSAP names)
  const E = { p2o: (u) => 1 - (1 - u) ** 3, p3o: (u) => 1 - (1 - u) ** 4, p4o: (u) => 1 - (1 - u) ** 5, p2i: (u) => u ** 3, p3io: (u) => (u < 0.5 ? 8 * u ** 4 : 1 - (-2 * u + 2) ** 4 / 2),
    backo: (u, k = 2) => 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2 };
  R.E = E;
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  R.cl = cl;
  R.prog = (t, at, dur) => cl((t - at) / dur);
  // motion vocabulary (values from kinetic/core.js): reveal = line mask yPercent 110 -> 0 over .55 s power3.out; rise = y 50 -> 0 + fade .4 s;
  // pop = scale .6 -> 1 back.out(2) .36 s; punch = scale 1.45 -> 1 power4.out .42 s; draw = stroke draw-on .55 s power2.out
  R.reveal = (g, t, at, x, y, h, drawFn) => { const u = E.p3o(R.prog(t, at, 0.55)); if (u <= 0) return; g.save(); g.beginPath(); g.rect(x - 20, y - h * 0.86, W, h * 1.18); g.clip(); g.translate(0, (1 - u) * h * 1.1); drawFn(g); g.restore(); };
  R.rise = (g, t, at, drawFn, dist = 50, dur = 0.4) => { const u = R.prog(t, at, dur); if (u <= 0) return; g.save(); g.globalAlpha *= u; g.translate(0, (1 - E.p3o(u)) * dist); drawFn(g); g.restore(); };
  R.pop = (g, t, at, cx, cy, drawFn) => { const u = R.prog(t, at, 0.36); if (u <= 0) return; const s = 0.6 + 0.4 * E.backo(u); g.save(); g.globalAlpha *= cl(u * 2); g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy); drawFn(g); g.restore(); };
  R.punch = (g, t, at, cx, cy, drawFn) => { const u = R.prog(t, at, 0.42); if (u <= 0) return; const s = 1.45 - 0.45 * E.p4o(u); g.save(); g.globalAlpha *= cl(u * 3); g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy); drawFn(g); g.restore(); };
  R.drift = (g, t, s, cx = W / 2, cy = H / 2, to = 1.02) => { const u = cl((t - s.t0) / Math.max(0.1, s.t1 - s.t0)); const k = 1 + (to - 1) * u; g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); };
  // draw a path progressively (fraction 0..1) using its length
  R.drawPath = (g, pts, frac, o = {}) => {   // pts: [[x,y], ...] polyline, or {cubic:[[x0,y0],[c1x,c1y],[c2x,c2y],[x1,y1]]}
    if (frac <= 0) return; g.save(); g.strokeStyle = o.color; g.lineWidth = o.width || 3; g.lineCap = o.cap || 'round'; g.lineJoin = 'round';
    let poly = pts;
    if (pts.cubic) { const [p0, p1, p2, p3] = pts.cubic; poly = []; for (let i = 0; i <= 40; i++) { const u = i / 40, v = 1 - u; poly.push([v ** 3 * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u ** 3 * p3[0], v ** 3 * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u ** 3 * p3[1]]); } }
    let total = 0; const seg = []; for (let i = 1; i < poly.length; i++) { const d = Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]); seg.push(d); total += d; }
    let left = total * cl(frac); g.beginPath(); g.moveTo(poly[0][0], poly[0][1]); let end = poly[0], ang = 0;
    for (let i = 1; i < poly.length && left > 0; i++) { const d = seg[i - 1], k = Math.min(1, left / d); end = [poly[i - 1][0] + (poly[i][0] - poly[i - 1][0]) * k, poly[i - 1][1] + (poly[i][1] - poly[i - 1][1]) * k];
      ang = Math.atan2(poly[i][1] - poly[i - 1][1], poly[i][0] - poly[i - 1][0]); g.lineTo(end[0], end[1]); left -= d; }
    if (o.dash) g.setLineDash(o.dash); g.stroke(); g.setLineDash([]);
    if (o.head && frac >= 0.999) {   // filled triangle head (internal marker: 10x10 viewBox, refX 6) or open chevron (Lab)
      const sz = o.headSize || 16; g.translate(end[0], end[1]); g.rotate(ang);
      if (o.head === 'chevron') { g.beginPath(); g.moveTo(-sz * 1.0, -sz * 0.7); g.lineTo(0, 0); g.lineTo(-sz * 1.0, sz * 0.7); g.stroke(); }
      else { g.beginPath(); g.moveTo(-sz * 0.6, -sz * 0.5); g.lineTo(sz * 0.4, 0); g.lineTo(-sz * 0.6, sz * 0.5); g.closePath(); g.fillStyle = o.color; g.fill(); }
    }
    g.restore();
  };
  R.rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  // icons drawn as strokes (Lucide-like, 24-unit grid); a fraction draws them on
  const ICON = {
    x: [[[6, 6], [18, 18]], [[18, 6], [6, 18]]],
    check: [[[5, 12.5], [10, 17.5], [19, 7]]],
    person: { circle: [12, 8, 4], paths: [[[4, 21], [4.5, 18], [7, 15.5], [12, 14.5], [17, 15.5], [19.5, 18], [20, 21]]] },
    sparkle: [[[12, 3], [13.6, 10.4], [21, 12], [13.6, 13.6], [12, 21], [10.4, 13.6], [3, 12], [10.4, 10.4], [12, 3]]],
    mic: { rect: [9, 3, 6, 11, 3], paths: [[[5, 11], [5.4, 14], [8, 17], [12, 18], [16, 17], [18.6, 14], [19, 11]], [[12, 18], [12, 21]]] },
  };
  R.icon = (g, name, x, y, size, color, frac = 1, width = 3) => {
    const d = ICON[name]; if (!d || frac <= 0) return; const k = size / 24, T = (p) => [x + p[0] * k, y + p[1] * k];
    const paths = Array.isArray(d) ? d : d.paths || [];
    for (const p of paths) R.drawPath(g, p.map(T), frac, { color, width });
    if (d.circle && frac > 0) { g.save(); g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.arc(x + d.circle[0] * k, y + d.circle[1] * k, d.circle[2] * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); g.stroke(); g.restore(); }
    if (d.rect && frac > 0) { g.save(); g.strokeStyle = color; g.lineWidth = width; g.globalAlpha *= frac; R.rr(g, x + d.rect[0] * k, y + d.rect[1] * k, d.rect[2] * k, d.rect[3] * k, d.rect[4] * k); g.stroke(); g.restore(); }
  };
  // cue -> absolute time; items without cues spread evenly across the scene (core.js rule: T0 + pad + span * (i + .5) / n)
  R.cue = (s, cue, fb) => A.cueAt(s, cue, fb);
  R.spread = (s, items, key = 'cue', pad = 0.9, end = 0.8) => {
    const T0 = s.t0, span = Math.max(0.5, (s.voice ? s.voice.t1 : s.t1) - T0 - pad - end * 0.5), n = items.length;
    return items.map((it, i) => { const fb = T0 + pad + span * (i + 0.5) / n; return R.cue(s, it && it[key], fb); });
  };
  R.opt = () => OPT;

  // ---------- frame: ground + dot grid (drifts 560 x 280 px across the scene) ----------
  function groundFn(gr, s) {
    return (g, t) => {
      g.fillStyle = gr.bg; g.fillRect(0, 0, W, H);
      if (s.grid === false) return;
      const u = cl((t - s.t0) / Math.max(0.1, s.t1 - s.t0)), ox = (u * 560) % 56, oy = (u * 280) % 56;
      g.save(); g.globalAlpha = 0.16; g.fillStyle = C.dots;
      for (let y = -56 + oy; y < H + 56; y += 56) for (let x = -56 + ox; x < W + 56; x += 56) { g.beginPath(); g.arc(x, y, 1.1, 0, Math.PI * 2); g.fill(); }
      g.restore();
    };
  }
  R.setGround = (L, s, dflt) => { const gr = R.ground(s, dflt); L.gr = gr; L.bgFn = groundFn(gr, s); return gr; };

  // ---------- chrome: Alberta signature, progress rail (fills within the scene), scene label ----------
  const SIG_W = 'kits/assets/alberta-signature-white.png', SIG_D = 'kits/assets/alberta.svg';
  const base = (rel) => '../../engine/' + rel;
  // the Alberta signature, high contrast on every ground: the white PNG on dark grounds (navy, black); on light, white and sky grounds
  // the signature drawn as one solid navy shape (the colour SVG's grey wordmark and blue square almost vanish on sky). The navy copy is
  // rendered once per size into an offscreen canvas (the image's alpha filled with navy), so every frame stays the same.
  const SIGC = new Map();
  R.signature = (g, api, gr, x, y, h) => {
    const dark = !!(gr && gr.dark), im = api.img(base(dark ? SIG_W : SIG_D)); if (!im) return 0;
    const iw = im.naturalWidth || 275, ih = im.naturalHeight || 77, w = h * iw / ih;
    if (dark) { g.drawImage(im, x, y, w, h); return w; }
    const k = 'navy:' + Math.round(h);
    let c = SIGC.get(k);
    if (!c) {
      c = document.createElement('canvas'); c.width = Math.ceil(w * 2); c.height = Math.ceil(h * 2);
      const cg = c.getContext('2d'); cg.drawImage(im, 0, 0, c.width, c.height); cg.globalCompositeOperation = 'source-in'; cg.fillStyle = C.navy; cg.fillRect(0, 0, c.width, c.height);
      SIGC.set(k, c);
    }
    g.drawImage(c, x, y, w, h); return w;
  };
  function chrome(g, t, i, u, api) {
    const s = api.SC[i], L = s && s.__gr ? s.__gr : null, gr = (s && s.__ground) || R.ground(s || {}, 'navy');
    if (OPT.signature !== false && s && s.signature !== false) R.signature(g, api, gr, 96, 78, 56);
    if (s && s.rail !== false && s.type !== 'end') {
      const p = cl((t - s.t0) / Math.max(0.1, s.t1 - s.t0));
      g.save(); g.globalAlpha = 0.9; g.fillStyle = C.stone; g.fillRect(96, 925, 1728, 5); g.globalAlpha = 1; g.fillStyle = gr.accent; g.fillRect(96, 925, 1728 * p, 5); g.restore();
    }
    const label = s && (s.label || s.eyebrowRight);
    if (label) R.text(g, label, W - 120, 970, R.mono(28), gr.soft, { align: 'right', upper: true, tracking: 0.14 });
  }

  // ---------- transition: wipeIn (clip-path inset from one side, 0.3 s power3.inOut); scenes never crossfade ----------
  const WIPES = ['left', 'bottom', 'right', 'top'];
  function transition(g, x, api) {
    if (x.type === 'cut') return false;
    const dir = x.s.wipe || WIPES[x.i % 4], u = E.p3io(cl(x.lt / 0.3));
    x.drawScene(g, x.i - 1, x.t);
    if (u >= 1) { x.drawScene(g, x.i, x.t); return true; }
    g.save(); g.beginPath();
    if (dir === 'left') g.rect(0, 0, W * u, H); else if (dir === 'right') g.rect(W * (1 - u), 0, W * u, H);
    else if (dir === 'top') g.rect(0, 0, W, H * u); else g.rect(0, H * (1 - u), W, H * u);
    g.clip(); x.drawScene(g, x.i, x.t); g.restore(); return true;
  }

  // ---------- scene types: reference implementations ----------
  const S = {};
  // problem (doubles as the title): mono ministry eyebrow, 104 px headline revealed on headlineCue, 48/500 statement on statementCue,
  // up to 3 pain columns 38 px soft each with a 36 px x icon that draws on its cue; the block drifts to 1.02.
  S.problem = (L, s, api) => {
    const gr = R.setGround(L, s, 'navy'); s.__ground = gr;
    const g0 = api.mk(1, 1).getContext('2d');
    const eyebrow = s.eyebrow || s.ministry || OPT.ministry || '';
    const head = s.headline || s.title || '', hsz = R.fitSize(g0, head, 800, 104, 72, 1680, 2, -0.02), hl = R.wrap(g0, head, R.font(800, hsz), 1680, -0.02);
    const st = s.statement || s.subtitle || '', stl = R.wrap(g0, st, R.font(500, 48), 1560);
    const pains = (s.pains || []).slice(0, 3), pt = R.spread(s, pains);
    const tHead = R.cue(s, s.headlineCue, s.t0 + 0.35), tSt = R.cue(s, s.statementCue, tHead + 0.9);
    let y = 150 + 30;
    api.addFn(L, s.t0, (g, t) => {
      g.save(); R.drift(g, t, s, 960, 520, 1.02);
      if (eyebrow) R.rise(g, t, s.t0 + 0.15, (g) => R.text(g, eyebrow, 120, y, R.mono(30), gr.soft, { upper: true, tracking: 0.14 }), 20);
      let yy = y + 40 + hsz * 0.86;
      hl.forEach((ln, k) => { const ly = yy + k * hsz * 1.02; R.reveal(g, t, tHead + k * 0.08, 120, ly, hsz, (g) => R.text(g, ln, 120, ly, R.font(800, hsz), gr.ink, { tracking: -0.02 })); });
      yy += (hl.length - 1) * hsz * 1.02 + 40 + 48;
      stl.forEach((ln, k) => R.rise(g, t, tSt + k * 0.06, (g) => R.text(g, ln, 120, yy + k * 60, R.font(500, 48), gr.ink), 30));
      yy += stl.length * 60 + 50;
      const colW = 1680 / 3;
      pains.forEach((p, k) => {
        const x = 120 + k * colW, at = pt[k], lines = R.wrap(g0, p.text || p, R.font(500, 38), colW - 100);
        R.icon(g, 'x', x, yy - 30, 36, gr.accent, E.p2o(R.prog(t, at, 0.55)), 4);
        lines.forEach((ln, j) => R.rise(g, t, at + 0.1 + j * 0.05, (g) => R.text(g, ln, x + 56, yy + j * 48, R.font(500, 38), gr.soft), 24));
      });
      g.restore();
    });
  };
  // who (roles): headline, then repeat(n, 1fr) cards, gap 36: 3 px soft border, radius 22, padding 34, min-height 380, 56 px person icon,
  // name 46/700, "does" 36 px soft; each card rises 30 px over .45 s on its cue.
  S.who = (L, s, api) => {
    const gr = R.setGround(L, s, 'light'); s.__ground = gr;
    const g0 = api.mk(1, 1).getContext('2d'), roles = (s.roles || []).slice(0, 5), n = Math.max(1, roles.length);
    const head = s.headline || s.title || 'The roles this prototype supports', hsz = R.fitSize(g0, head, 800, 104, 64, 1680, 2, -0.02), hl = R.wrap(g0, head, R.font(800, hsz), 1680, -0.02);
    const tHead = R.cue(s, s.headlineCue, s.t0 + 0.3), rt = R.spread(s, roles);
    const gap = 36, cw = (1680 - gap * (n - 1)) / n, top = 150 + hl.length * hsz * 1.02 + 60;
    const nsz = Math.min(46, R.fitSize(g0, roles.map((r) => r.name || '').sort((a, b) => b.length - a.length)[0] || '', 700, 46, 30, cw - 68, 2));
    const ch = Math.max(380, ...roles.map((r) => 34 + 56 + 26 + R.wrap(g0, r.name || '', R.font(700, nsz), cw - 68).length * nsz * 1.1 + 14 + R.wrap(g0, r.does || r.text || '', R.font(500, 36), cw - 68).length * 44 + 34));
    api.addFn(L, s.t0, (g, t) => {
      hl.forEach((ln, k) => { const ly = 150 + hsz * 0.86 + k * hsz * 1.02; R.reveal(g, t, tHead + k * 0.08, 120, ly, hsz, (g) => R.text(g, ln, 120, ly, R.font(800, hsz), gr.ink, { tracking: -0.02 })); });
      roles.forEach((r, k) => {
        const x = 120 + k * (cw + gap), y = Math.min(top, 900 - ch);
        R.rise(g, t, rt[k], (g) => {
          g.fillStyle = gr.field; R.rr(g, x, y, cw, ch, 22); g.fill(); g.strokeStyle = gr.soft; g.lineWidth = 3; g.stroke();
          R.icon(g, 'person', x + 34, y + 34, 56, gr.accent, 1, 3);
          let yy = y + 34 + 56 + 26 + nsz * 0.86;
          for (const ln of R.wrap(g, r.name || '', R.font(700, nsz), cw - 68)) { R.text(g, ln, x + 34, yy, R.font(700, nsz), gr.ink); yy += nsz * 1.1; }
          yy += 14;
          for (const ln of R.wrap(g, r.does || r.text || '', R.font(500, 36), cw - 68)) { R.text(g, ln, x + 34, yy + 30, R.font(500, 36), gr.soft); yy += 44; }
        }, 30, 0.45);
      });
    });
  };

  const K = {
    themes: { 'goa-dark': themeBase(true), 'goa-light': themeBase(false) },
    defaultTheme: 'goa-dark',
    assets: (SC, TL) => [base(SIG_W), base(SIG_D), ...Object.values(TL.assets || {}).map((a) => a && a.src).filter(Boolean)],
    scenes: {},
    transition,
    chrome,
    R,
  };
  // every scene type goes through this wrapper: it binds the runtime (api, theme, options) before the type's own builder runs
  const wrapScene = (fn) => (L, s, api, base0) => { A = api; DARK = !!api.TH.dark; OPT = api.TL.kit_options || {}; return fn(L, s, api, base0); };
  K.addScenes = (obj) => { for (const [k, fn] of Object.entries(obj)) K.scenes[k] = wrapScene(fn); };
  K.addScenes(S);
  K.fonts = ['900 40px "Archivo"', '800 40px "Archivo"', '700 40px "Archivo"', '600 40px "Archivo"', '500 40px "Archivo"', '500 40px "IBM Plex Mono"'];
  (window.DECK_KITS = window.DECK_KITS || {})['goa-kinetic'] = K;
  window.GOA_KINETIC = K;   // other kit files (goa-kinetic-*.js) add scene types with K.addScenes({...}) and reuse K.R
  // scene families live in their own files so they can be built and reviewed separately; loaded synchronously, in order
  if (document.readyState === 'loading') for (const f of ['goa-kinetic-explainer.js', 'goa-kinetic-story.js', 'goa-kinetic-diagram.js', 'goa-kinetic-screen.js'])
    document.write('<script src="../../engine/kits/' + f + '"><\/script>');
})();
