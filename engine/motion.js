/* motion.js — seekable motion-graphics engine (global `M`).
 * Render contract: every pixel is a pure function of t. No timers, no Math.random,
 * no CSS transitions. window.seek(t) / window.renderAt(t) paint exactly time t.
 * Sources: seeconvm, 0xMovez, flxrnc Opus 5.5 motion articles; LottieFiles motion-design-skill.
 */
(function () {
  const M = {};
  window.M = M;

  // ---------- math ----------
  M.clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  M.lerp = (a, b, u) => a + (b - a) * u;
  M.map = (t, a, b) => M.clamp((t - a) / (b - a)); // 0..1 progress of t across [a,b]
  M.smooth = (u) => u * u * (3 - 2 * u);
  M.fract = (x) => x - Math.floor(x);
  M.TAU = Math.PI * 2;

  // ---------- emphasis, from the content (never from a style's own word list) ----------
  // M.key(word): the video's own key terms (words of its main title, or TIMELINE.key) — e.g. a brand or team name.
  // M.hero(word): words worth the big treatment — TIMELINE.emphasis if a storyboard set it, otherwise derived from the timeline:
  // key terms, hook words repeated across lines, words that appear in titles/facts, and numbers. Styles use these instead of regexes,
  // so any timeline gets sensible emphasis. Both accept a word string or a word object {w}.
  const STOP = new Set('a an the and or but if of to in on at by for with from up down out over under into onto off as is are was were be been being am do does did have has had i you he she it we they me him her us them my your his its our their this that these those there here what which who whom whose when where why how all any both each few more most other some such no nor not only own same so than too very can will just should now then once again also yeah oh ooh la na hey gonna wanna got get let lets like make made one ever never every still yet said says know back going around really thing things want need take come came went'.split(' '));
  const norm = (w) => String(w && w.w != null ? w.w : w || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '').replace(/(?:'s|s)$/, '');
  let EMPH = null;
  function emphasis() {
    if (EMPH) return EMPH;
    const TL = window.TIMELINE || { cues: [] }, cues = TL.cues || [];
    const words = (str) => String(str || '').split(/[\s\-–—/|]+/).map(norm).filter((x) => x.length >= 3 && !STOP.has(x));
    const key = new Set((TL.key ? [].concat(TL.key) : []).flatMap(words));
    if (!key.size) {   // main title: the title cue with the most content words, else the timeline title
      const titles = cues.filter((c) => c.type === 'title').map((c) => words(c.text)).sort((a, b) => b.length - a.length);
      (titles[0] && titles[0].length ? titles[0] : words(TL.title)).forEach((x) => key.add(x));
    }
    let hero;
    if (Array.isArray(TL.emphasis) && TL.emphasis.length) hero = new Set(TL.emphasis.flatMap(words));
    else {
      const count = new Map(), boost = new Map(), add = (m, x, k = 1) => m.set(x, (m.get(x) || 0) + k);
      for (const c of cues) {
        if (c.type === 'lyric') for (const l of c.lines || []) { const ws = (l.words && l.words.length ? l.words.map((w) => w.w) : String(l.text || '').split(/\s+/)).map(norm).filter((x) => x.length >= 4 && !STOP.has(x)); new Set(ws).forEach((x) => add(count, x)); if (ws.length) add(boost, ws[ws.length - 1], 0.5); }
        if (c.type === 'caption') new Set(words(c.text).filter((x) => x.length >= 4)).forEach((x) => add(count, x));
        for (const f of [c.big, c.label, c.kicker, c.text, ...((c.items || []).map((i) => i.big + ' ' + (i.label || '')))]) if (c.type !== 'lyric' && c.type !== 'caption') words(f).forEach((x) => add(boost, x, 1));
      }
      const score = [...count.keys()].map((x) => [x, count.get(x) + (boost.get(x) || 0) + (key.has(x) ? 3 : 0) + (/^\d/.test(x) ? 1 : 0)]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
      const n = Math.max(8, Math.round(score.length * 0.12));
      hero = new Set(score.slice(0, n).filter((s) => s[1] >= 1.5).map((s) => s[0]));
    }
    key.forEach((x) => hero.add(x));
    return (EMPH = { key, hero });
  }
  M.key = (w) => { const x = norm(w); return !!x && emphasis().key.has(x); };
  M.hero = (w) => { const x = norm(w); return !!x && (emphasis().hero.has(x) || /^\d{2,}/.test(x)); };
  M.keyWords = () => [...emphasis().key]; M.heroWords = () => [...emphasis().hero];
  // drop-in for old `const HERO = /…/i` constants: an object with .test(), so `HERO.test(w)` keeps working
  M.heroTest = { test: (w) => M.hero(w) }; M.keyTest = { test: (w) => M.key(w) };

  // ---------- easing (cubic-bezier, Sitnik easings.net values) ----------
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t;
    const sy = (t) => ((ay * t + by) * t + cy) * t;
    const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const e = sx(t) - x, d = dx(t); if (Math.abs(e) < 1e-6) break; if (Math.abs(d) < 1e-6) break; t -= e / d; }
      return sy(M.clamp(t));
    };
  }
  M.bezier = bezier;
  M.ease = {
    linear: (x) => M.clamp(x),
    outExpo: bezier(0.16, 1, 0.3, 1),      // text & logo reveals
    outQuint: bezier(0.22, 1, 0.36, 1),    // premium entrances
    inOutQuart: bezier(0.76, 0, 0.24, 1),  // moves & camera pushes
    inExpo: bezier(0.7, 0, 0.84, 0),       // fast exits
    outBack: bezier(0.34, 1.56, 0.64, 1),  // playful pop
    inOutSine: bezier(0.37, 0, 0.63, 1),
    inOutCubic: bezier(0.65, 0, 0.35, 1),
    outCubic: bezier(0.33, 1, 0.68, 1),
    inCubic: bezier(0.32, 0, 0.67, 0),
  };
  // eased progress across [a,b]
  M.e = (t, a, b, ease = M.ease.outExpo) => ease(M.map(t, a, b));

  // ---------- springs (closed form, pure function of time) ----------
  // zeta: damping ratio (1 none, .7-.85 premium, .4-.6 playful, <.3 cartoon). f: Hz.
  M.spring = function (t, zeta = 0.7, f = 2) {
    if (t <= 0) return 0;
    const w = M.TAU * f;
    if (zeta >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
    const wd = w * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + (zeta * w / wd) * Math.sin(wd * t));
  };
  M.SPRING = { snappy: [0.85, 3.2], ui: [0.8, 2.4], panel: [0.75, 1.8], heavy: [0.9, 1.2], playful: [0.5, 2.2], camera: [1, 0.7] };
  M.sp = (t, kind = 'ui') => M.spring(t, ...M.SPRING[kind]);
  // value with many targets: keys [[time, value], ...]; one spring per change, never restarted
  M.track = function (t, keys, zeta = 0.75, f = 2) {
    let v = keys[0][1];
    for (let i = 1; i < keys.length; i++) v += (keys[i][1] - keys[i - 1][1]) * M.spring(t - keys[i][0], zeta, f);
    return v;
  };

  // ---------- seeded randomness & noise ----------
  M.rng = function (seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
  M.hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  M.noise = function (x, seed = 0) { // smooth 1D value noise, -1..1
    const i = Math.floor(x), f = x - i, u = M.smooth(f);
    return (M.lerp(M.hash(i + seed * 57.3), M.hash(i + 1 + seed * 57.3), u)) * 2 - 1;
  };
  M.noise2 = (x, y, seed = 0) => M.noise(x + M.noise(y * 0.73, seed + 9) * 3.1, seed);
  // loop-safe noise: sample along a circle (phase 0..1 returns to start)
  M.loopNoise = (phase, r = 1, seed = 0) => M.noise2(Math.cos(phase * M.TAU) * r + 10, Math.sin(phase * M.TAU) * r + 10, seed);

  // ---------- audio clock (window.BEATS from tools/beats.py, window.WORDS from transcription) ----------
  M.A = window.BEATS || { bpm: 120, beats: [], downbeats: [], hits: [], energy10hz: [] };
  M.beat = (n) => { const b = M.A.beats; if (n < b.length) return b[n]; const p = 60 / M.A.bpm; return b[b.length - 1] + (n - b.length + 1) * p; };
  M.lastOf = (arr, t) => { let r = -1; for (let i = 0; i < arr.length; i++) { const v = typeof arr[i] === 'number' ? arr[i] : arr[i].t; if (v <= t) r = i; else break; } return r; };
  M.beatIndex = (t) => M.lastOf(M.A.beats, t);
  // pulse: 1 on the beat, decays exponentially (k per second)
  M.pulse = function (t, arr = M.A.beats, k = 8) {
    const i = M.lastOf(arr, t); if (i < 0) return 0;
    const v = typeof arr[i] === 'number' ? arr[i] : arr[i].t;
    const s = typeof arr[i] === 'number' ? 1 : (arr[i].s ?? 1);
    return s * Math.exp(-(t - v) * k);
  };
  M.energy = (t) => { const e = M.A.energy10hz; if (!e || !e.length) return 0.5; const x = t * 10, i = Math.floor(x); return M.lerp(e[M.clamp(i, 0, e.length - 1)], e[M.clamp(i + 1, 0, e.length - 1)], x - i); };
  M.word = (str, after = 0) => { const w = (window.WORDS || []).find((o) => o.s >= after && o.w.toLowerCase().replace(/[^a-z0-9]/g, '') === str.toLowerCase()); return w ? w.s : null; };

  // ---------- canvas helpers ----------
  M.font = (size, family = 'Archivo', weight = 700, style = 'normal') => `${style} ${weight} ${size}px "${family}"`;
  M.rr = function (g, x, y, w, h, r) { r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)); g.beginPath(); g.roundRect(x, y, w, h, r); };
  // text with tracking (em), align l/c/r, returns width
  M.text = function (g, str, x, y, o = {}) { str = str == null ? '' : String(str);
    const size = o.size || 64; g.font = o.font || M.font(size, o.family, o.weight, o.style);
    const tr = (o.tracking || 0) * size;
    if ('letterSpacing' in g) g.letterSpacing = tr + 'px';
    const w = g.measureText(str).width;
    const ax = o.align === 'center' ? -w / 2 : o.align === 'right' ? -w : 0;
    g.textBaseline = o.baseline || 'alphabetic'; g.textAlign = 'left';
    if (o.color) g.fillStyle = o.color;
    if (o.stroke) { g.lineWidth = o.lineWidth || 2; g.strokeStyle = o.stroke; g.strokeText(str, x + ax, y); }
    if (!o.noFill) g.fillText(str, x + ax, y);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    return w;
  };
  M.measure = function (g, str, o = {}) { str = str == null ? '' : String(str); const size = o.size || 64; g.font = o.font || M.font(size, o.family, o.weight, o.style); if ('letterSpacing' in g) g.letterSpacing = (o.tracking || 0) * size + 'px'; const w = g.measureText(str).width; if ('letterSpacing' in g) g.letterSpacing = '0px'; return w; };
  // per-letter spring reveal: each glyph rises from a mask; stagger in seconds
  M.letters = function (g, str, x, y, t, o = {}) { str = str == null ? '' : String(str);
    const size = o.size || 120, stagger = o.stagger ?? 0.03, kind = o.spring || 'snappy';
    const total = M.measure(g, str, o); let cx = o.align === 'center' ? x - total / 2 : o.align === 'right' ? x - total : x;
    const out = o.out ?? Infinity;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i], cw = M.measure(g, ch, o) + (o.tracking || 0) * size;
      const p = M.sp(t - i * stagger, kind), q = out === Infinity ? 0 : M.ease.inExpo(M.map(t, out + i * stagger * 0.5, out + 0.25 + i * stagger * 0.5));
      g.save();
      if (o.mask !== false) { g.beginPath(); g.rect(cx - size, y - size * 1.05, cw + size * 2, size * 1.35); g.clip(); }
      const dy = (1 - p) * size * (o.rise ?? 1.0) - q * size * 1.1;
      g.translate(cx + cw / 2, y + dy); g.rotate((1 - p) * (o.rot ?? 0));
      M.text(g, ch, -cw / 2 + (o.tracking || 0) * size / 2, 0, { ...o, tracking: 0, align: 'left' });
      g.restore(); cx += cw;
    }
    return total;
  };
  // typewriter: characters visible at t with cps chars/second
  M.typed = (str, t, cps = 30) => str.slice(0, Math.max(0, Math.floor(t * cps)));
  // count-up number
  M.count = (t, a, b, from, to, dec = 0) => (from + (to - from) * M.ease.outExpo(M.map(t, a, b))).toFixed(dec);
  // wrap words into lines of max width
  M.wrap = function (g, str, maxW, o) { str = str == null ? '' : String(str); const words = str.split(' '), lines = []; let line = ''; for (const w of words) { const test = line ? line + ' ' + w : w; if (M.measure(g, test, o) > maxW && line) { lines.push(line); line = w; } else line = test; } if (line) lines.push(line); return lines; };

  // ---------- texture ----------
  const grainTiles = [];
  M.grain = function (g, W, H, frame, amount = 0.05, size = 256) {
    if (!grainTiles.length) {
      for (let k = 0; k < 8; k++) {
        const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
        const d = x.createImageData(size, size), r = M.rng(1000 + k);
        for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
        x.putImageData(d, 0, 0); grainTiles.push(c);
      }
    }
    g.save(); g.globalAlpha = amount; g.globalCompositeOperation = 'overlay';
    const tile = grainTiles[((frame % 8) + 8) % 8];
    g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, W, H); g.restore();
  };
  M.vignette = function (g, W, H, amt = 0.35, color = '0,0,0') {
    const r = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    r.addColorStop(0, `rgba(${color},0)`); r.addColorStop(1, `rgba(${color},${amt})`);
    g.fillStyle = r; g.fillRect(0, 0, W, H);
  };
  M.halftone = function (g, x0, y0, w, h, step, fn, color) { // fn(x,y)->0..1 dot size
    g.fillStyle = color; g.beginPath();
    for (let y = y0; y < y0 + h; y += step) for (let x = x0 + ((y / step) % 2 ? step / 2 : 0); x < x0 + w; x += step) { const s = fn(x, y); if (s > 0.02) { g.moveTo(x + s * step * 0.5, y); g.arc(x, y, s * step * 0.5, 0, M.TAU); } }
    g.fill();
  };
  M.hex = (h, a = 1) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

  // ---------- scenes ----------
  // shots: [{from, to, draw(g, lt, dur, t)}]; drawn in order when active (overlap allowed)
  M.scenes = function (g, t, shots) { for (const s of shots) if (t >= s.from && t < s.to) { g.save(); s.draw(g, t - s.from, s.to - s.from, t); g.restore(); } };

  // ---------- stage: canvas, seek contract, live preview, ?t= freeze ----------
  M.stage = function ({ W = 1920, H = 1080, FPS = 30, DUR = 10, fonts = [], draw, audio }) {
    const c = document.createElement('canvas'); c.id = 'c'; c.width = W; c.height = H;
    document.body.style.cssText = 'margin:0;background:#000;display:flex;align-items:center;justify-content:center;height:100vh;overflow:hidden';
    c.style.cssText = 'max-width:100vw;max-height:100vh;';
    document.body.appendChild(c);
    const g = c.getContext('2d');
    const paint = (t) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; draw(g, t, Math.round(t * FPS)); if (M.debug) { g.save(); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, H - 50, 330, 50); M.text(g, `t ${t.toFixed(2)}  f ${Math.round(t * FPS)}  b ${M.beatIndex(t)}`, 14, H - 16, { size: 26, family: 'JetBrains Mono', weight: 500, color: '#0f0' }); g.restore(); } };
    // a stage may need assets for a time (video frames): M.prepare(t) returns a promise, and seek resolves once that frame is final
    window.seek = window.renderAt = (t) => { const p = M.prepare && M.prepare(t); if (p && p.then) return p.then(() => { paint(t); return true; }); paint(t); return true; };
    window.__meta = { W, H, FPS, DUR };
    const q = new URLSearchParams(location.search);
    M.debug = q.has('debug');
    const ready = Promise.all(fonts.map((f) => document.fonts.load(f))).then(() => document.fonts.ready);
    ready.then(() => {
      window.__ready = true;
      if (q.has('t')) { paint(parseFloat(q.get('t')) || 0); return; }
      if (navigator.webdriver) { paint(0); return; }
      // live preview with audio; click to start/pause, arrows to scrub
      let a = audio ? new Audio(audio) : null, t0 = performance.now(), off = 0, playing = true;
      const now = () => a && !a.paused ? a.currentTime : off + (playing ? (performance.now() - t0) / 1000 : 0);
      document.addEventListener('click', () => { if (a) { a.paused ? a.play() : a.pause(); } });
      document.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' && a) a.currentTime += 1; if (e.key === 'ArrowLeft' && a) a.currentTime -= 1; if (e.key === 'd') M.debug = !M.debug; });
      (function loop() { const t = now() % DUR; if (M.prepare) M.prepare(t); paint(t); requestAnimationFrame(loop); })();
    });
    return { c, g, W, H };
  };
})();
