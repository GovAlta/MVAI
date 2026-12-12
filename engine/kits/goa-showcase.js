/* goa-showcase — the Government of Alberta "3D Builder" documentary edit (F4 showcase): an edit list of interface recordings and
 * construction films, HTML title and part cards on a radial navy ground, the F2/F3 lower thirds and top-left chapter card, the
 * 4-column cost ledger lower third, two animated graphics (cost bars on a sqrt or linear scale, a CSS-3D layer stack) and an end card
 * (title and end cards carry the white Alberta signature unless kit_options.signature is false).
 * Hard cuts throughout; only cards fade (0.5 s from and to black). Narration over a ducked music bed (spec.music, mixed by the pipeline).
 * Re-created from tec-bridge-sim-opus/video/showcase/{assemble.mjs, edl.json, graphics/*.html} and public/css/{app.css, ledger.css}
 * (read-only study) on the AIDE deck engine. Type face: DejaVu Sans, as rendered in the source (system-ui on Linux).
 *
 * Spec: { kit: "goa-showcase", theme: "showcase", music: { asset, volume_db }, scenes: [...] }
 * Field style: camelCase. Cues: an exact phrase from the scene's narration ("word#2" = 2nd occurrence) or seconds from scene start.
 * Footage (clip, lower_third, chapter_card, ledger): image (asset id of a video segment or still), from / to (source seconds; a shot
 * longer than its source range is slowed to fit, never sped up), speed, crop ([w,h,x,y] like ffmpeg, or {x,y,w,h}; source pixels),
 * kb (push-in to this zoom over the shot, linear), kbAnchor (center | right), fadeIn / fadeOut (s, from / to black), cuts (hard cuts
 * to other shots under the same narration: [{ image?, from, to, crop, kb, kbAnchor, cue }]).
 * marking_pos (any scene; read by deck.js drawMarking): the platform's classification pill sits top right, where an interface
 * recording shows its own chrome (the app's tab bar); footage scenes of the app set 'bottom-right' (or another clear corner).
 * Text that cannot be fitted (wrapped, then shrunk) ends in an ellipsis and adds a note to window.__kitWarnings; rows past 8 too.
 */
(function () {
  const W = 1920, H = 1080;
  const FONT = 'DejaVu Sans';
  const C = { amber: '#f2a900', navyLt: 'rgba(11,42,74,.9)', teal: '#00708f', teal3: '#3fc1dc', sub: '#c9d6e6', capSub: '#d6e3ef', meta: '#9fe3f2',
    ledK: '#8fd9ea', bar: '#2fa4d9', zero: '#5c7a96', foot: '#8fa5bf' };
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  // CSS easings: cubic-bezier(x1,y1,x2,y2) solved for x (Newton then bisection), 'ease' and the source's (.2,.8,.2,1)
  const bez = (x1, y1, x2, y2) => {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (u) => ((ax * u + bx) * u + cx) * u, Y = (u) => ((ay * u + by) * u + cy) * u, dX = (u) => (3 * ax * u + 2 * bx) * u + cx;
    return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let u = x;
      for (let i = 0; i < 6; i++) { const e = X(u) - x, d = dX(u); if (Math.abs(e) < 1e-5) return Y(u); if (Math.abs(d) < 1e-6) break; u -= e / d; }
      let lo = 0, hi = 1; u = x; for (let i = 0; i < 30; i++) { const v = X(u); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = u; else hi = u; u = (lo + hi) / 2; } return Y(u); };
  };
  const EASE = bez(0.25, 0.1, 0.25, 1), SNAP = bez(0.2, 0.8, 0.2, 1);
  const prog = (t, at, dur) => cl((t - at) / Math.max(1e-3, dur));

  // ---------- text (DejaVu metrics: ascent .928, descent .236, normal line-height 1.164) ----------
  const ASC = 0.928, NORMAL = 1.164;
  const font = (w, size) => `${w} ${Math.round(size * 100) / 100}px "${FONT}"`;
  const G0 = document.createElement('canvas').getContext('2d');
  const setTrack = (g, px) => { g.letterSpacing = (px || 0) + 'px'; };
  function measure(str, f, track = 0) { G0.font = f; setTrack(G0, track); const w = G0.measureText(String(str)).width; setTrack(G0, 0); return w; }
  // draw at a CSS line box top (baseline from the line-height), returns the width
  function text(g, str, x, top, size, f, color, o = {}) {
    const lh = (o.lh || NORMAL) * size, base = top + (lh - NORMAL * size) / 2 + ASC * size;
    g.font = f; setTrack(g, o.track); g.fillStyle = color; g.textBaseline = 'alphabetic';
    const s = o.upper ? String(str).toUpperCase() : String(str), w = g.measureText(s).width - (o.track || 0);
    g.fillText(s, o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x, base); setTrack(g, 0); return w;
  }
  function wrap(str, f, maxW, track = 0) {
    const out = [];
    for (const para of String(str ?? '').split('\n')) {
      let line = '';
      for (const w of para.split(/\s+/).filter(Boolean)) { const t = line ? line + ' ' + w : w; if (line && measure(t, f, track) > maxW) { out.push(line); line = w; } else line = t; }
      if (line) out.push(line);
    }
    return out;
  }
  function ellipsize(str, f, maxW, track = 0) {
    str = String(str ?? ''); if (measure(str, f, track) <= maxW) return str;
    let lo = 0, hi = str.length; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (measure(str.slice(0, m) + '…', f, track) <= maxW) lo = m; else hi = m - 1; }
    return str.slice(0, lo).trimEnd() + '…';
  }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  // content that cannot be fitted is never cut silently: a visible note for the author (window.__kitWarnings, read by the job page)
  const warn = (s, msg) => { const k = (s.id || s.type) + ': ' + msg, w = window.__kitWarnings || []; if (!w.includes(k)) window.__kitWarnings = w.concat([k]); };
  const cutWarn = (s, what, str, out) => { if (out !== String(str ?? '')) warn(s, `${what} cut to fit ("${out}")`); return out; };
  // fit a text block into maxW and at most maxLines: one line down to `min1` px first (the reference sets one line), then wrapped from
  // the design size down to `min`; only then ellipsize the last line (with a warning). Returns { lines, size }.
  function fitBlock(s, what, str, weight, size, min, maxW, maxLines, min1 = size) {
    str = String(str ?? ''); if (!str) return { lines: [], size };
    for (let sz = size; sz >= min1; sz -= 1) { const f = font(weight, sz); if (measure(str, f) <= maxW) return { lines: [str], size: sz }; }
    for (let sz = size; sz >= min; sz -= 1) {
      const f = font(weight, sz), ls = wrap(str, f, maxW);
      if (ls.length <= maxLines && ls.every((l) => measure(l, f) <= maxW)) return { lines: ls, size: sz };
    }
    const f = font(weight, min), ls = wrap(str, f, maxW), keep = ls.slice(0, maxLines).map((l) => ellipsize(l, f, maxW));
    if (ls.length > maxLines) keep[maxLines - 1] = ellipsize(ls.slice(maxLines - 1).join(' ') + ' ', f, maxW).replace(/\s+…$/, '…');
    warn(s, `${what} cut to fit ("${keep.join(' ')}")`);
    return { lines: keep, size: min };
  }

  // one line: shrink from `size` down to `min` px first, then ellipsize with a warning. Returns { str, size, f }.
  const FL = new Map();
  function fitLine(s, what, str, weight, size, min, maxW, track = 0, upper = false) {
    str = String(str ?? ''); if (upper) str = str.toUpperCase();
    const key = [s.id || s.type, what, str, weight, size, min, maxW, track].join('|'); if (FL.has(key)) return FL.get(key);
    let out = null;
    for (let sz = size; sz >= min - 1e-6; sz -= Math.max(0.5, size / 40)) { const f = font(weight, sz); if (measure(str, f, track) <= maxW) { out = { str, size: sz, f }; break; } }
    if (!out) { const f = font(weight, min), e = ellipsize(str, f, maxW, track); warn(s, `${what} cut to fit ("${e}")`); out = { str: e, size: min, f }; }
    if (FL.size > 2000) FL.clear(); FL.set(key, out); return out;
  }

  // ---------- cues (same rule as deck.js cueAt; also used at load time, before the engine's api exists) ----------
  const ntok = (x) => String(x || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9%$]+/g, ' ').trim().split(' ').filter(Boolean);
  function cueAt(s, phrase, fb) {
    if (typeof phrase === 'number') return s.t0 + phrase;
    if (!phrase) return fb;
    const m = String(phrase).match(/^(.*?)(?:#(\d+))?$/), want = ntok(m[1]), nth = m[2] ? +m[2] : 1, ws = (s.words || []).map((w) => ntok(w.w).join(''));
    if (!want.length) return fb; let k = 0;
    for (let i = 0; i + want.length <= ws.length; i++) if (want.every((tkn, j) => ws[i + j] === tkn)) { k++; if (k === nth) return s.words[i].s; }
    return fb;
  }
  const vEnd = (s) => (s.voice && s.voice.t1 ? s.voice.t1 : s.t1);
  // item times: its cue, else spread from `first` s into the scene to the end of the voice; never earlier than the previous item
  function times(s, items, first = 0.6, key = 'cue') {
    const n = items.length, a = s.t0 + first, b = Math.max(a + 0.5, vEnd(s) - 1.2);
    let last = -1;
    return items.map((it, i) => { let t = cueAt(s, it && it[key], a + (b - a) * (n > 1 ? i / n : 0)); if (t < last) t = last; last = t; return t; });
  }

  // ---------- footage: own frame loader so cuts inside a scene play frame-exact (M.prepare waits for them) ----------
  const TLX = window.TIMELINE || {}, ASSETS = TLX.assets || {};
  const FOOT = new Set(['clip', 'lower_third', 'chapter_card', 'ledger']);
  const assetOf = (id) => (id && typeof id === 'object' ? id : ASSETS[id] || null);
  const cropOf = (c, im) => {
    if (Array.isArray(c) && c.length === 4) return { w: c[0], h: c[1], x: c[2], y: c[3] };
    if (c && typeof c === 'object' && c.w) return { x: c.x || 0, y: c.y || 0, w: c.w, h: c.h };
    return { x: 0, y: 0, w: (im && im.w) || W, h: (im && im.h) || H };
  };
  function segments(s) {   // [{t0, t1, im, from, speed, crop, kb, kbAnchor}] for a footage scene; pure function of the compiled scene
    if (s.__segs) return s.__segs;
    const base = s.__im || null, cuts = (s.cuts || []).filter(Boolean), ct = times(s, cuts, 0.6);
    const raw = [{ t0: s.t0, sh: s, im: base }];
    cuts.forEach((c, i) => raw.push({ t0: cl(ct[i], s.t0, s.t1), sh: c, im: assetOf(c.image) || null }));
    for (let i = 1; i < raw.length; i++) if (!raw[i].im) raw[i].im = raw[i - 1].im;   // a cut with no image cuts within the same clip
    s.__segs = raw.map((r, i) => {
      const t1 = i + 1 < raw.length ? raw[i + 1].t0 : s.t1, sh = r.sh, from = +sh.from || 0, span = Math.max(0.05, t1 - r.t0);
      const speed = sh.speed ? +sh.speed : sh.to != null ? Math.min(1, Math.max(0.01, (+sh.to - from) / span)) : 1;
      return { t0: r.t0, t1, im: r.im, from, speed, crop: cropOf(sh.crop, r.im), kb: +sh.kb || 0, kbAnchor: sh.kbAnchor || 'center' };
    }).filter((g) => g.t1 > g.t0 + 1e-4);
    return s.__segs;
  }
  // the engine prefetches scene.image video frames by its own clock; footage scenes keep theirs in __im instead
  for (const s of TLX.scenes || []) if (FOOT.has(s.type) && s.image) { s.__im = s.image; delete s.image; }
  const FR = new Map(), FRQ = new Map();
  const frameIndex = (sg, t) => {
    const v = sg.im && sg.im.video; if (!v) return -1;
    const n = Math.max(1, v.frames | 0), f = Math.floor((sg.from + Math.max(0, t - sg.t0) * sg.speed) * (v.fps || 15) + 1e-6);
    return v.playback === 'loop' ? ((f % n) + n) % n : cl(f, 0, n - 1);
  };
  const frameSrc = (v, k) => `${v.dir}${String(k + 1).padStart(5, '0')}.${v.ext || 'jpg'}`;
  function loadFrame(src) {
    if (FR.has(src)) return null; if (FRQ.has(src)) return FRQ.get(src);
    const p = new Promise((res) => { const im = new Image(); let done = false;
      const fin = (ok) => { if (done) return; done = true; FR.set(src, ok ? im : null); FRQ.delete(src); if (FR.size > 300) FR.delete(FR.keys().next().value); res(); };
      im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => fin(true)); im.onerror = () => fin(false); im.src = src;
      setTimeout(() => fin(false), 20000); });   // load timeout only: frames never depend on a clock
    FRQ.set(src, p); return p;
  }
  function myPrepare(t) {
    const need = [];
    for (const s of TLX.scenes || []) {
      if (!FOOT.has(s.type) || t < s.t0 - 0.2 || t > s.t1 + 0.2) continue;
      for (const sg of segments(s)) {
        if (!sg.im || !sg.im.video || t < sg.t0 - 0.2 || t > sg.t1 + 0.05) continue;
        const v = sg.im.video, k = frameIndex(sg, Math.max(t, sg.t0));
        for (let j = 0; j < 8; j++) { const p = loadFrame(frameSrc(v, Math.min(v.frames - 1, k + j))); if (p && j === 0) need.push(p); }
      }
    }
    return need;
  }
  if (window.M) {   // deck.js assigns M.prepare after this file loads: keep its function and wait for both
    let inner = window.M.prepare;
    const wrapped = (t) => { const a = inner && inner(t), b = myPrepare(t); if (a && a.then) b.push(a); return b.length ? Promise.all(b) : null; };
    Object.defineProperty(window.M, 'prepare', { configurable: true, get: () => wrapped, set: (fn) => { inner = fn; } });
  }
  function frameImg(sg, t, api) {
    const im = sg.im; if (!im) return null;
    if (im.video) { const k = frameIndex(sg, t), v = im.video;
      for (let j = k; j >= Math.max(0, k - 30); j--) { const f = FR.get(frameSrc(v, j)); if (f) return f; } }
    return api.img(im.src);
  }
  // one shot: crop scaled to fit 1920x1080 (padded black, lanczos-like smoothing), then the zoompan push-in on the output frame
  function drawShot(g, sg, t, api) {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const img = frameImg(sg, t, api); if (!img) return;
    const iw = (sg.im && sg.im.w) || img.naturalWidth || W, ih = (sg.im && sg.im.h) || img.naturalHeight || H, sx = (img.naturalWidth || iw) / iw, sy = (img.naturalHeight || ih) / ih;
    const c = sg.crop, k = Math.min(W / c.w, H / c.h), dw = c.w * k, dh = c.h * k, dx = (W - dw) / 2, dy = (H - dh) / 2;
    g.save();
    if (sg.kb > 0 && sg.kb !== 1) {
      const z = 1 + (sg.kb - 1) * cl((t - sg.t0) / Math.max(0.05, sg.t1 - sg.t0)), x0 = sg.kbAnchor === 'right' ? W - W / z : (W - W / z) / 2, y0 = (H - H / z) / 2;
      g.scale(z, z); g.translate(-x0, -y0);
    }
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, c.x * sx, c.y * sy, c.w * sx, c.h * sy, dx, dy, dw, dh);
    g.restore();
  }
  function footage(L, s, api) {
    const segs = segments(s);
    L.bgFn = (g, t) => { let sg = segs[0]; for (const x of segs) if (x.t0 <= t + 1e-6) sg = x; if (sg) drawShot(g, sg, t, api); else { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); } };
  }
  // fades to and from black (cards 0.5 s each by default; shots none). Scene 0 at t=0 opens finished (the poster frame).
  function fades(L, s, api, dIn, dOut) {
    const fi = s.fadeIn != null ? +s.fadeIn : (s.t0 <= 0.01 ? 0 : dIn), fo = s.fadeOut != null ? +s.fadeOut : dOut;
    if (!(fi > 0) && !(fo > 0)) return;
    api.addFn(L, s.t0 - 2, (g, t) => {
      let a = 0; if (fi > 0) a = Math.max(a, 1 - cl((t - s.t0) / fi)); if (fo > 0) a = Math.max(a, cl((t - (s.t1 - fo)) / fo));
      if (a > 0.001) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, W, H); }
    });
  }

  // ---------- grounds: radial-gradient(ellipse at X% Y%, ...) farthest-corner, cached ----------
  const BGC = new Map();
  function radial(api, px, py, stops) {
    const key = px + ',' + py + stops.join(); if (BGC.has(key)) return BGC.get(key);
    const c = api.mk(W, H), g = c.getContext('2d'), cx = W * px, cy = H * py;
    const rx = Math.max(cx, W - cx) * Math.SQRT2, ry = Math.max(cy, H - cy) * Math.SQRT2;
    g.save(); g.translate(cx, cy); g.scale(rx / ry, 1);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, ry); for (let i = 0; i < stops.length; i += 2) gr.addColorStop(stops[i], stops[i + 1]);
    g.fillStyle = gr; g.fillRect(-cx * ry / rx - 2, -cy - 2, W * ry / rx + 4, H + 4); g.restore();
    BGC.set(key, c); return c;
  }
  const CARD_BG = [0, '#16365c', 0.6, '#0b1d33', 1, '#07111f'], GFX_BG = [0, '#17375e', 0.58, '#0b1d33', 1, '#06101d'];
  // the Alberta signature (white PNG, as goa-kinetic draws it on dark grounds): title and end cards, bottom right, its foot on the
  // amber bar's line (bottom 120) and its right edge mirroring the text inset. kit_options.signature: false (or scene signature: false) hides it.
  const SIG = '../../engine/kits/assets/alberta-signature-white.png';
  function signature(g, api, s, inset) {
    const OPT = (api.TL && api.TL.kit_options) || TLX.kit_options || {};
    if (OPT.signature === false || s.signature === false) return;
    const im = api.img(SIG); if (!im) return;
    const h = 60, w = h * (im.naturalWidth || 275) / (im.naturalHeight || 77);
    g.save(); g.globalAlpha *= 0.92; g.drawImage(im, W - inset - w, H - 120 - h, w, h); g.restore();
  }

  const S = {};
  // ---------- title / part / end cards (assemble.mjs cards(): a still held, 0.5 s fades from and to black) ----------
  function card(L, s, api, big) {
    const bg = radial(api, 0.3, 0.4, CARD_BG); L.bgFn = (g) => g.drawImage(bg, 0, 0);
    const left = big ? 220 : 180, ssz = big ? 40 : 36;
    const kick = s.kicker || '', title = s.title || '', sub = s.sub || s.subtitle || '';
    // the source size (150 / 92 px); a title that would take more than two lines steps down (to 60 % at most) so the card still fits
    let tsz = big ? 150 : 92; const tmin = Math.round(tsz * 0.6); while (tsz > tmin && wrap(title, font(700, tsz), W - left - 40, -1).length > 2) tsz -= 2;
    const tl = wrap(title, font(700, tsz), W - left - 40, -1), sl = sub ? wrap(sub, font(400, ssz), Math.min(1400, W - left)) : [];
    const kh = kick ? NORMAL * 30 + 22 : 0, th = tl.length * tsz * 1.05, sh = sl.length ? 28 + sl.length * ssz * 1.35 : 0;
    const top = (H - (kh + th + sh)) / 2;
    api.addFn(L, s.t0 - 2, (g) => {
      let y = top;
      if (kick) { text(g, kick, left, y, 30, font(400, 30), C.amber, { upper: true, track: 6 }); y += kh; }
      tl.forEach((ln) => { text(g, ln, left, y, tsz, font(700, tsz), '#fff', { lh: 1.05, track: -1 }); y += tsz * 1.05; });
      if (sl.length) { y += 28; sl.forEach((ln) => { text(g, ln, left, y, ssz, font(400, ssz), C.sub, { lh: 1.35 }); y += ssz * 1.35; }); }
      g.fillStyle = C.amber; g.fillRect(left, H - 120 - 6, 180, 6);
      if (s.type === 'title' || s.type === 'end') signature(g, api, s, left);
    });
    fades(L, s, api, 0.5, 0.5);
  }
  S.title = (L, s, api) => card(L, s, api, true);
  S.part = (L, s, api) => card(L, s, api, false);
  S.end = (L, s, api) => card(L, s, api, true);

  // ---------- clip: a shot of footage, hard cut in and out ----------
  S.clip = (L, s, api) => { footage(L, s, api); fades(L, s, api, 0, 0); };

  // ---------- caption boxes: kicker tab + navy body with a coloured left bar (app.css .caption, app.js .film-cap, tour-live #tour-cap) ----------
  // variants in CSS px, drawn at `scale` (the film overlays are sized from the stage height: 1080/720 = 1.5)
  const CAPV = {
    film: { scale: 1.5, anchor: 'bl', x: 24, y: 64, maxW: 720, pad: [9, 16, 11], bar: 5, barC: C.teal3, bg: 'rgba(11,42,74,.88)', title: 19, sub: 13, meta: 14, tab: true },
    app: { scale: 1, anchor: 'bl', x: 24, y: 26, maxW: 760, pad: [10, 16, 12], bar: 5, barC: C.teal3, bg: C.navyLt, title: 19, sub: 13.5, meta: 11, tab: true },
    tour: { scale: 1, anchor: 'bc', x: 0, y: 64, maxW: 1100, pad: [12, 20, 12], bar: 6, barC: C.amber, bg: 'rgba(11,42,74,.92)', title: 22, sub: 16, meta: 14, tab: false, tw: 600, tlh: 1.3, slh: 1.35, sc: 'rgba(255,255,255,.86)' },
    chapter: { scale: 1.5, anchor: 'tl', x: 18, y: 18, maxW: 560, pad: [9, 16, 11], bar: 5, barC: C.teal3, bg: 'rgba(11,42,74,.88)', title: 17, sub: 12.5, meta: 14, tab: true },
  };
  function capLayout(it, V) {
    const fT = font(V.tw || 700, V.title), fS = font(400, V.sub), fM = font(600, V.meta), fK = font(700, 11);
    const inner = V.maxW - V.bar - V.pad[1] * 2;
    const tl = it.title ? wrap(it.title, fT, inner) : [], sl = it.sub ? wrap(it.sub, fS, inner) : [], ml = it.meta ? wrap(it.meta, fM, inner) : [];
    const wMax = Math.max(0, ...tl.map((l) => measure(l, fT)), ...sl.map((l) => measure(l, fS)), ...ml.map((l) => measure(l, fM)));
    const bw = Math.min(V.maxW, Math.ceil(wMax) + V.bar + V.pad[1] * 2);
    const tlh = V.tlh || 1.25, slh = V.slh || 1.5;
    let h = V.pad[0] + tl.length * V.title * tlh; if (sl.length) h += 3 + sl.length * V.sub * slh; if (ml.length) h += 6 + ml.length * V.meta * slh; h += V.pad[2];
    const kick = V.tab && it.kicker ? String(it.kicker).toUpperCase() : '', kw = kick ? measure(kick, fK, 0.88) + 18 : 0, kh = kick ? 11 * 1.3 + 6 : 0;
    return { tl, sl, ml, bw: Math.min(V.maxW, Math.max(bw, kw + 4)), h, kick, kw, kh, fT, fS, fM, fK, tlh, slh };
  }
  function drawCap(g, it, V, lay, a, dy) {
    const k = V.scale, totalH = lay.kh + lay.h;
    g.save(); g.globalAlpha *= a;
    if (V.anchor === 'tl') { g.translate(V.x, V.y); g.scale(k, k); }
    else if (V.anchor === 'bl') { g.translate(V.x, H - V.y); g.scale(k, k); g.translate(0, -totalH); }
    else { g.translate(W / 2, H - V.y); g.scale(k, k); g.translate(-lay.bw / 2, -totalH); }
    g.translate(0, dy);
    if (lay.kick) { g.fillStyle = C.teal; rr(g, 0, 0, lay.kw, lay.kh + 0.5, [3, 3, 0, 0]); g.fill(); text(g, lay.kick, 9, 3, 11, lay.fK, '#fff', { lh: 1.3, track: 0.88 }); }
    const y0 = lay.kh;
    g.save(); g.shadowColor = V.anchor === 'bc' ? 'rgba(0,0,0,.3)' : 'rgba(11,42,74,.18)'; g.shadowBlur = V.anchor === 'bc' ? 16 : 40; g.shadowOffsetY = V.anchor === 'bc' ? 4 : 14;
    g.fillStyle = V.bg; rr(g, 0, y0, lay.bw, lay.h, lay.kick ? [0, 4, 4, 4] : 4); g.fill(); g.restore();
    g.save(); rr(g, 0, y0, lay.bw, lay.h, lay.kick ? [0, 4, 4, 4] : 4); g.clip(); g.fillStyle = V.barC; g.fillRect(0, y0, V.bar, lay.h); g.restore();
    const x = V.bar + V.pad[1]; let y = y0 + V.pad[0];
    lay.tl.forEach((l) => { text(g, l, x, y, V.title, lay.fT, '#fff', { lh: lay.tlh }); y += V.title * lay.tlh; });
    if (lay.sl.length) { y += 3; lay.sl.forEach((l) => { text(g, l, x, y, V.sub, lay.fS, V.sc || C.capSub, { lh: lay.slh }); y += V.sub * lay.slh; }); }
    if (lay.ml.length) { y += 6; lay.ml.forEach((l) => { text(g, l, x, y, V.meta, lay.fM, C.meta, { lh: lay.slh }); y += V.meta * lay.slh; }); }
    g.restore();
  }
  // a run of caption boxes on one shot: each appears on its cue (capIn: .45 s ease, rise 10 px; the tour caption fades .4 s) and holds
  // until the next one, its `until` cue, or the end of the scene
  function capRun(L, s, api, items, V) {
    if (!items.length) return;
    const ts = times(s, items, 0.4), lays = items.map((it) => capLayout(it, V));
    const ends = items.map((it, i) => (it.until != null ? cueAt(s, it.until, s.t1 + 1) : i + 1 < items.length ? ts[i + 1] : s.t1 + 1));
    api.addFn(L, s.t0 - 2, (g, t) => {
      for (let i = 0; i < items.length; i++) {
        if (t < ts[i] || t >= ends[i]) continue;
        const u = prog(t, ts[i], V.anchor === 'bc' ? 0.4 : 0.45), e = EASE(u);
        drawCap(g, items[i], V, lays[i], V.anchor === 'bc' ? u : e, V.anchor === 'bc' ? 0 : (1 - e) * 10);
      }
    });
  }
  const itemsOf = (s, key = 'items') => (Array.isArray(s[key]) && s[key].length ? s[key] : s.title || s.kicker || s.sub ? [{ kicker: s.kicker, title: s.title, sub: s.sub || s.subtitle, meta: s.meta, cue: s.cue }] : []);
  const variant = (name, sc) => { const V = { ...(CAPV[name] || CAPV.film) }; if (sc) V.scale = +sc; return V; };
  S.lower_third = (L, s, api) => {
    footage(L, s, api);
    capRun(L, s, api, itemsOf(s), variant(s.style || 'film', s.scale));
    if (s.chapterCard) capRun(L, s, api, [].concat(s.chapterCard), variant('chapter', s.scale));
    fades(L, s, api, 0, 0);
  };
  S.chapter_card = (L, s, api) => {
    footage(L, s, api);
    capRun(L, s, api, itemsOf(s), variant('chapter', s.scale));
    fades(L, s, api, 0, 0);
  };

  // ---------- ledger lower third (ledger.css .lg-lt): 4 columns, values move with the clock ----------
  const num = (v, u) => (v == null ? null : typeof v === 'number' ? v : typeof v === 'object' && v.from != null ? lerp(+v.from, +(v.to ?? v.from), u) : +v);
  const has = (v) => v != null && v !== '';
  function money(v, unit = '') {
    if (!isFinite(v)) return '';
    const a = Math.abs(v), sig = (x) => (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2));
    if (a >= 1e6) return '$' + sig(v / 1e6) + ' M' + unit; if (a >= 1e3) return '$' + sig(v / 1e3).replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1') + ' k' + unit;
    return '$' + Math.round(v) + unit;
  }
  S.ledger = (L, s, api) => {
    footage(L, s, api);
    if (s.chapterCard) capRun(L, s, api, [].concat(s.chapterCard), variant('chapter', s.scale));
    const D = s.ledger || {}, k = +s.scale || 1.5, lab = D.labels || {};
    const tIn = cueAt(s, D.cue ?? s.cue, s.t0 - 2), span = [s.t0, s.t1];
    const x0 = 24 * k, w0 = W - 48 * k, h0 = 118 * k, y0 = H - 20 * k - h0, bar = 5 * k, padL = 18 * k, padT = 11 * k, gap = 22 * k;
    const innerW = w0 - bar - padL * 2 - gap * 3, fr = innerW / 4.9, cols = [1.45, 1, 1.25, 1.2].map((f) => f * fr);
    const cx = []; { let x = x0 + bar + padL; for (const w of cols) { cx.push(x); x += w + gap; } }
    const F = (w, px) => font(w, px * k);
    const dropped = (arr, n, what) => { if (Array.isArray(arr) && arr.length > n) warn(s, `ledger ${what}: ${arr.length} given, ${n} shown`); };
    dropped(D.heads, 4, 'heads'); dropped(D.burnNotes, 2, 'burnNotes');
    const heads = (D.heads || []).slice(0, 4), hmax = Math.max(1e-9, ...heads.map((h) => Math.max(+h.estimate || 0, num(h.value, 1) || 0)));
    api.addFn(L, tIn, (g, t) => {
      const u = cl((t - span[0]) / Math.max(0.1, span[1] - span[0])), a = s.t0 <= 0.01 && tIn <= s.t0 ? 1 : EASE(prog(t, tIn, 0.45));
      g.save(); g.globalAlpha = a;
      g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 40 * k; g.shadowOffsetY = 14 * k; g.fillStyle = 'rgba(11,42,74,.88)'; rr(g, x0, y0, w0, h0, 5 * k); g.fill(); g.restore();
      g.save(); rr(g, x0, y0, w0, h0, 5 * k); g.clip(); g.fillStyle = C.teal3; g.fillRect(x0, y0, bar, h0); g.restore();
      // column titles and lines shrink (to 80 %, kickers to 9 px) before they are cut, and a cut adds a __kitWarnings note
      const kick = (str, x, y, w, what) => { const r = fitLine(s, 'ledger ' + what, str, 700, 11 * k, 9 * k, w, 0.88 * k, true);
        text(g, r.str, x, y, r.size, r.f, C.ledK, { lh: 1.3 * 11 * k / r.size, track: 0.88 * k }); return y + 11 * k * 1.3 + 3 * k; };
      const line = (str, x, y, w, px, wt, col, lh = 1.3, what = 'line') => { const r = fitLine(s, 'ledger ' + what, str, wt, px * k, px * k * 0.8, w);
        text(g, r.str, x, y, r.size, r.f, col, { lh: lh * px * k / r.size }); return y + px * k * lh + 3 * k; };
      // 1: in progress
      let y = y0 + padT, X = cx[0], CW = cols[0];
      y = kick(D.kicker || 'In progress', X, y, CW, 'column 1 title');
      if (has(D.activity)) y = line(D.activity, X, y, CW, 17, 700, '#fff', 1.2, 'activity');
      const pc = num(D.progress, u);
      if (pc != null || has(D.progressNote)) y = line([pc != null ? `${Math.round(pc)} % done` : '', D.progressNote || ''].filter(Boolean).join(' · '), X, y, CW, 13, 700, C.ledK, 1.3, 'progress line');
      if (has(D.crew)) y = line(D.crew, X, y, CW, 13.5, 400, C.capSub, 1.3, 'crew');
      if (has(D.equipment)) y = line(D.equipment, X, y, CW, 13.5, 400, '#b5c8da', 1.3, 'equipment');
      // 2: cost to date
      y = y0 + padT; X = cx[1]; CW = cols[1];
      y = kick(lab.cost || 'Cost to date', X, y, CW, 'column 2 title');
      const cost = num(D.cost, u), tot = num(D.costTotal, 1);
      if (cost != null) y = line(money(cost), X, y, CW, 29, 700, '#fff', 1.05, 'cost');
      if (cost != null && tot) { const by = y - 1 * k, bh = 5 * k; g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, X, by, CW, bh, [0, 3 * k, 3 * k, 0]); g.fill();
        g.fillStyle = C.teal3; rr(g, X, by, CW * cl(cost / tot), bh, [0, 3 * k, 3 * k, 0]); g.fill(); y = by + bh + 2 * k + 3 * k; }
      if (has(D.costBand)) y = line(D.costBand, X, y, CW, 12.5, 400, '#c9d8e6', 1.3, 'cost band');
      const day = num(D.day, u), when = [day != null ? `Day ${Math.round(day)}` : '', D.clock || '', cost != null && tot ? `${Math.round(100 * cost / tot)} % of ${money(tot)}` : ''].filter(Boolean).join(' · ');
      if (when) y = line(when, X, y, CW, 12.5, 400, '#a9c4dc', 1.3, 'day line');
      // 3: cost heads
      y = y0 + padT; X = cx[2]; CW = cols[2];
      y = kick(lab.heads || 'Cost heads', X, y, CW, 'column 3 title');
      const vw = 54 * k, g8 = 8 * k, nW = (CW - vw - g8 * 2) * 1.2 / 2.2, tW = (CW - vw - g8 * 2) - nW;
      heads.forEach((h) => {
        const v = num(h.value, u) || 0, est = +h.estimate || 0, rh = 13 * k * 1.3;
        const hn = fitLine(s, 'cost head name', h.name || '', 400, 13 * k, 10.5 * k, nW);
        text(g, hn.str, X, y, hn.size, hn.f, '#e2ecf5', { lh: 1.3 * 13 * k / hn.size });
        const tx = X + nW + g8, ty = y + (rh - 8 * k) / 2, R = [0, 4 * k, 4 * k, 0];
        g.fillStyle = 'rgba(255,255,255,.14)'; rr(g, tx, ty, tW, 8 * k, R); g.fill();
        if (est > 0) { g.fillStyle = 'rgba(63,193,220,.30)'; rr(g, tx, ty, tW * cl(est / hmax), 8 * k, R); g.fill(); }
        if (v > 0) { g.fillStyle = C.teal3; rr(g, tx, ty, Math.max(1, tW * cl(v / hmax)), 8 * k, R); g.fill(); }
        text(g, money(v), X + CW, y, 13 * k, F(400, 13), '#fff', { lh: 1.3, align: 'right' });
        y += rh + 4 * k;
      });
      // 4: burn rate
      y = y0 + padT; X = cx[3]; CW = cols[3];
      y = kick(lab.burn || 'Burn rate', X, y, CW, 'column 4 title');
      const burn = typeof D.burn === 'number' || (D.burn && D.burn.from != null) ? money(num(D.burn, u), '/day') : D.burn;
      if (has(burn)) y = line(burn, X, y, CW, 20, 700, '#fff', 1.1, 'burn rate');
      for (const b of [].concat(D.burnNotes || []).slice(0, 2)) y = line(b, X, y, CW, 12.5, 400, '#c9d8e6', 1.3, 'burn note');
      let chx = X; const chips = D.chips || [];
      for (let ci = 0; ci < chips.length; ci++) { const c = chips[ci];
        const v = num(c.value, u), vs = v != null ? String(Math.round(v)) : '', label = (c.label ? c.label + ' ' : ''), of = c.of != null ? '/' + c.of : '';
        const f4 = F(400, 12.5), f7 = F(700, 12.5), w = measure(label, f4) + measure(vs, f7) + measure(of, f4) + 14 * k, hh = 12.5 * k * 1.3 + 2 * k;
        if (chx + w > X + CW) { warn(s, `ledger chips: ${chips.length - ci} of ${chips.length} do not fit and are not shown (${chips.slice(ci).map((x) => x.label || '').join(', ')})`); break; }
        g.fillStyle = 'rgba(255,255,255,.12)'; rr(g, chx, y, w, hh, 3 * k); g.fill();
        let tx = chx + 7 * k; tx += text(g, label, tx, y + k, 12.5 * k, f4, '#e2ecf5', { lh: 1.3 }); tx += text(g, vs, tx, y + k, 12.5 * k, f7, '#fff', { lh: 1.3 }); text(g, of, tx, y + k, 12.5 * k, f4, '#e2ecf5', { lh: 1.3 });
        chx += w + 5 * k;
      }
      g.restore();
    });
    fades(L, s, api, 0, 0);
  };

  // ---------- cost bars (graphics/costs.html): kicker, 58 px headline, rows sliding in, sqrt-scaled bars, total line ----------
  S.cost_bars = (L, s, api) => {
    const bg = radial(api, 0.35, 0.4, GFX_BG); L.bgFn = (g) => g.drawImage(bg, 0, 0);
    const all = s.rows || [], rows = all.slice(0, 8), n = rows.length, max = +s.max || Math.max(1e-9, ...rows.map((r) => +r.value || 0));
    if (all.length > 8) warn(s, `${all.length} rows, 8 shown (dropped: ${all.slice(8).map((r) => r && r.name).filter(Boolean).join(', ')})`);
    const pitch = n > 6 ? Math.min(92, (850 - 300) / n) : 92;
    // bar scale: "sqrt" (default, the source's scale for money, so small items stay visible) or "linear" (counts, shares: a bar's
    // length is proportional to its value). The total line sits 40 px under the last row (at most the source's y 862), so a few
    // rows do not leave an empty band above it; the footnote keeps the source's 148 px under the rule.
    const LIN = s.scale === 'linear', barW = (v) => (v > 0 ? Math.max(6, Math.round(560 * (LIN ? Math.min(1, v / max) : Math.sqrt(Math.min(1, v / max))))) : 6);
    const ruleY = Math.min(862, Math.round(300 + n * pitch + 40)), footY = ruleY + 148;
    const rt = times(s, rows, 1.5), tot = s.total || null;
    const tTot = tot ? cueAt(s, tot.cue, Math.max(rt.length ? rt[rt.length - 1] + 2.5 : s.t0 + 1.5, Math.min(vEnd(s) - 1.2, s.t0 + 27.5))) : null;
    const fK = font(400, 26), fH = font(700, 58), fS = font(400, 26), fV = font(700, 36);
    // header and total lines shrink (to about 75 %) before anything is cut; a cut adds a __kitWarnings note
    const head = fitLine(s, 'title', s.title || '', 700, 58, 44, 1560), sub = fitLine(s, 'sub', s.sub || s.subtitle || '', 400, 26, 20, 1560);
    // the text column runs from x 180 to 20 px before the bar (x 940): the name on one line (30 px, down to 24); the description on
    // one line (20 px, down to 18), else wrapped to the lines the row pitch has room for (two at the 92 px pitch, 1.12 line height),
    // then shrunk to 16 px; text that still does not fit ends in an ellipsis and a __kitWarnings note
    const DLH = 1.12, colW = 740;
    const fit = rows.map((r, i) => {
      const what = `row ${i + 1}`, nm = fitBlock(s, what + ' name', r.name || '', 700, 30, 24, colW, 1);
      const dl = Math.max(1, Math.floor((pitch - 46) / (20 * DLH)));
      return { nm, ds: r.desc ? fitBlock(s, what + ' description', r.desc, 400, 20, 16, colW, dl, 18) : { lines: [], size: 20 } };
    });
    const fTN = font(700, 40), fTD = font(400, 22), fF = font(400, 18);
    const totV = tot ? String(tot.label ?? tot.value ?? '') : '', totW = tot ? 1560 - measure(totV, font(700, 54)) - 40 : 0;
    const totName = tot ? fitLine(s, 'total name', tot.name || '', 700, 40, 30, totW) : null;
    const totDesc = tot && tot.desc ? fitLine(s, 'total description', tot.desc, 400, 22, 18, totW) : null;
    const foot = s.footnote ? fitLine(s, 'footnote', s.footnote, 400, 18, 15, 1560) : null;
    api.addFn(L, s.t0 - 2, (g, t) => {
      if (s.kicker) text(g, s.kicker, 180, 90, 26, fK, C.amber, { upper: true, track: 6 });
      if (head.str) text(g, head.str, 180, 135, 58, head.f, '#fff', { lh: NORMAL * 58 / head.size });
      if (sub.str) text(g, sub.str, 180, 215, 26, sub.f, C.sub, { lh: NORMAL * 26 / sub.size });
      rows.forEach((r, i) => {
        const u = prog(t, rt[i], 0.7); if (u <= 0) return;
        const top = 300 + i * pitch, dx = -30 * (1 - u), kind = r.kind || (+r.value > 0 ? 'main' : 'zero'), fr = fit[i];
        g.save(); g.globalAlpha = u; g.translate(dx, 0);
        const vlab = r.label != null ? String(r.label) : String(r.value ?? '');
        const nz = fr.nm.size; text(g, fr.nm.lines[0] || '', 180, top + 6 + (30 - nz) * ASC, nz, font(700, nz), '#fff');
        const dz = fr.ds.size; fr.ds.lines.forEach((l, j) => text(g, l, 180, top + 44 + j * dz * DLH, dz, font(400, dz), C.sub, { lh: DLH }));
        const wFull = barW(+r.value || 0), bw = wFull * SNAP(prog(t, rt[i] + 0.3, 1.2));
        if (bw > 0.5) { g.fillStyle = kind === 'sub' ? C.amber : kind === 'zero' ? C.zero : C.bar; rr(g, 940, top + 22, bw, 30, Math.min(4, bw / 2)); g.fill(); }
        text(g, vlab, 1740, top + 12, 36, fV, '#fff', { align: 'right' });
        g.restore();
      });
      if (tot) {
        const a1 = prog(t, tTot, 0.5); if (a1 > 0) { g.fillStyle = `rgba(255,255,255,${0.35 * a1})`; g.fillRect(180, ruleY, 1560, 2); }
        const u = prog(t, tTot + 0.3, 0.8);
        if (u > 0) { g.save(); g.globalAlpha = u; g.translate(0, 10 * (1 - u));
          const ty = ruleY + 23;
          text(g, totName.str, 180, ty, totName.size, totName.f, '#fff', { lh: NORMAL * 40 / totName.size });
          text(g, totV, 1740, ty - 6, 54, font(700, 54), C.amber, { align: 'right' });
          if (totDesc) text(g, totDesc.str, 180, ty + 40 * NORMAL + 6, totDesc.size, totDesc.f, C.sub, { lh: NORMAL * 22 / totDesc.size });
          g.restore(); }
      }
      if (foot) { const a = prog(t, (tTot ?? vEnd(s) - 2) + 1.3, 0.8); if (a > 0) { g.save(); g.globalAlpha = a; text(g, foot.str, 180, tot ? footY : Math.min(1010, ruleY), foot.size, foot.f, C.foot, { lh: NORMAL * 18 / foot.size }); g.restore(); } }
    });
    fades(L, s, api, 0, 0);
  };

  // ---------- layer stack (graphics/layers.html): CSS 3D planes, rotateX(58) rotateZ(-38 -> -26 over 40 s), perspective 1800 ----------
  const LAYER_DOTS = ['#a08a66', '#3b6b8f', '#7d8f55', '#e8e8e8', '#ffb81c', '#ff00ff', '#e8e4dc', '#1f5c43'];
  const TEX = new Map();
  function texture(api, ly, i) {
    const key = JSON.stringify([ly.pattern, ly.colors, ly.color, i]); if (TEX.has(key)) return TEX.get(key);
    const S6 = 600, c = api.mk(S6, S6), g = c.getContext('2d'), col = ly.colors && ly.colors.length ? ly.colors : [ly.color || LAYER_DOTS[i % 8]];
    const pat = ly.pattern || (col.length > 2 ? 'bands' : 'gradient');
    g.save(); rr(g, 0, 0, S6, S6, 10); g.clip();
    const diag = (stops) => { const gr = g.createLinearGradient(0, 0, S6, S6); stops.forEach(([p, cc]) => gr.addColorStop(p, cc)); return gr; };
    const shadeC = (h, k) => { const m = String(h).match(/^#([0-9a-f]{6})$/i); if (!m) return h; const n = parseInt(m[1], 16), f = (v) => Math.round(cl(v * k, 0, 255)); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; };
    if (pat === 'stripes') {
      const a = col[0], b = col[1] || shadeC(col[0], 0.78), sw = ly.width || 14, ang = (ly.angle ?? 45) * Math.PI / 180;
      g.fillStyle = a; g.fillRect(0, 0, S6, S6); g.translate(S6 / 2, S6 / 2); g.rotate(ang); g.fillStyle = b;
      for (let x = -S6; x < S6; x += sw * 2) g.fillRect(x + sw, -S6, sw, S6 * 2);
    } else if (pat === 'grid') {
      g.fillStyle = col[0] || '#2b2f36'; g.fillRect(0, 0, S6, S6); g.fillStyle = col[1] || '#e8e8e8';
      for (let y = 46; y < S6; y += 52) g.fillRect(0, y, S6, 6); for (let x = 70; x < S6; x += 76) g.fillRect(x, 0, 6, S6);
    } else if (pat === 'dots') {
      g.fillStyle = diag([[0, shadeC(col[0], 0.9)], [1, shadeC(col[0], 1.15)]]); g.fillRect(0, 0, S6, S6); g.fillStyle = col[1] || '#ffb81c';
      for (const [px, py] of [[0.3, 0.3], [0.7, 0.6], [0.45, 0.8], [0.8, 0.2]]) { g.beginPath(); g.arc(px * S6, py * S6, 10, 0, Math.PI * 2); g.fill(); }
    } else if (pat === 'bands') {   // linear-gradient(135deg, a 0 k%, b k% ...): equal hard-edged diagonal bands
      const gr = g.createLinearGradient(0, 0, S6, S6), n = col.length; col.forEach((cc, k) => { gr.addColorStop(k / n, cc); gr.addColorStop((k + 1) / n - 1e-4, cc); });
      g.fillStyle = gr; g.fillRect(0, 0, S6, S6);
    } else {
      const a = col[0], b = col[1] || shadeC(a, 1.35), c3 = col[2] || shadeC(a, 1.12), d = col[3] || shadeC(a, 1.6);
      g.fillStyle = diag([[0, a], [0.4, b], [0.7, c3], [1, d]]); g.fillRect(0, 0, S6, S6);
    }
    g.restore();
    g.save(); rr(g, 1, 1, S6 - 2, S6 - 2, 9); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.stroke(); g.restore();   // box-shadow 0 0 0 2px inset
    TEX.set(key, c); return c;
  }
  // 3D: stack origin (450,450) in a 900x900 stage at (150,90); perspective-origin at its centre; d = 1800
  function project(x, y, z, rotZ, shiftZ) {
    let vx = x - 450, vy = y - 450, vz = z + shiftZ;
    const cz = Math.cos(rotZ), sz = Math.sin(rotZ); [vx, vy] = [vx * cz - vy * sz, vx * sz + vy * cz];
    const ax = 58 * Math.PI / 180, ca = Math.cos(ax), sa = Math.sin(ax); [vy, vz] = [vy * ca - vz * sa, vy * sa + vz * ca];
    const p = 1800 / (1800 - vz); return [600 + vx * p, 540 + vy * p];
  }
  function drawPlane(g, scratch, tex, z, rotZ, shiftZ, alphaV) {
    const N = 4, P = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) P.push(project(150 + 600 * i / N, 150 + 600 * j / N, z, rotZ, shiftZ));
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    x0 = Math.max(0, Math.floor(x0) - 2); y0 = Math.max(0, Math.floor(y0) - 2); x1 = Math.min(W, Math.ceil(x1) + 2); y1 = Math.min(H, Math.ceil(y1) + 2);
    if (x1 <= x0 || y1 <= y0) return;
    const sg = scratch.getContext('2d'); sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(x0, y0, x1 - x0, y1 - y0);
    const cell = 600 / N;
    const tri = (s0, s1, s2, d0, d1, d2) => {   // affine map texture triangle -> screen triangle, clipped (grown 0.6 px against seams)
      const mx = (d0[0] + d1[0] + d2[0]) / 3, my = (d0[1] + d1[1] + d2[1]) / 3, gr = (p) => { const dx = p[0] - mx, dy = p[1] - my, l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * 0.6, p[1] + dy / l * 0.6]; };
      const e0 = gr(d0), e1 = gr(d1), e2 = gr(d2);
      const den = (s1[0] - s0[0]) * (s2[1] - s0[1]) - (s2[0] - s0[0]) * (s1[1] - s0[1]); if (Math.abs(den) < 1e-9) return;
      const a = ((d1[0] - d0[0]) * (s2[1] - s0[1]) - (d2[0] - d0[0]) * (s1[1] - s0[1])) / den, b = ((d1[1] - d0[1]) * (s2[1] - s0[1]) - (d2[1] - d0[1]) * (s1[1] - s0[1])) / den;
      const c = ((d2[0] - d0[0]) * (s1[0] - s0[0]) - (d1[0] - d0[0]) * (s2[0] - s0[0])) / den, d = ((d2[1] - d0[1]) * (s1[0] - s0[0]) - (d1[1] - d0[1]) * (s2[0] - s0[0])) / den;
      const e = d0[0] - a * s0[0] - c * s0[1], f = d0[1] - b * s0[0] - d * s0[1];
      sg.save(); sg.beginPath(); sg.moveTo(e0[0], e0[1]); sg.lineTo(e1[0], e1[1]); sg.lineTo(e2[0], e2[1]); sg.closePath(); sg.clip();
      sg.setTransform(a, b, c, d, e, f); const ux = Math.min(s0[0], s1[0], s2[0]), uy = Math.min(s0[1], s1[1], s2[1]);
      sg.drawImage(tex, Math.max(0, ux - 2), Math.max(0, uy - 2), Math.min(600 - Math.max(0, ux - 2), cell + 4), Math.min(600 - Math.max(0, uy - 2), cell + 4), Math.max(0, ux - 2), Math.max(0, uy - 2), Math.min(600 - Math.max(0, ux - 2), cell + 4), Math.min(600 - Math.max(0, uy - 2), cell + 4));
      sg.restore();
    };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const p00 = P[j * (N + 1) + i], p10 = P[j * (N + 1) + i + 1], p01 = P[(j + 1) * (N + 1) + i], p11 = P[(j + 1) * (N + 1) + i + 1];
      const u0 = i * cell, v0 = j * cell, u1 = u0 + cell, v1 = v0 + cell;
      tri([u0, v0], [u1, v0], [u0, v1], p00, p10, p01); tri([u1, v0], [u1, v1], [u0, v1], p10, p11, p01);
    }
    g.save(); g.globalAlpha *= alphaV; g.drawImage(scratch, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); g.restore();
  }
  S.layer_stack = (L, s, api) => {
    const bg = radial(api, 0.35, 0.45, GFX_BG); L.bgFn = (g) => g.drawImage(bg, 0, 0);
    if ((s.layers || []).length > 8) warn(s, `${s.layers.length} layers, 8 shown (dropped: ${s.layers.slice(8).map((x) => x && x.name).filter(Boolean).join(', ')})`);
    const layers = (s.layers || []).slice(0, 8), n = layers.length, shiftZ = -120 + (8 - n) * 31;
    const a0 = s.t0 + 1, step = n ? Math.min(3.3, Math.max(0.6, (vEnd(s) - 2 - a0) / n)) : 3.3;
    let last = -1; const lt = layers.map((ly, i) => { let t = cueAt(s, ly.cue, a0 + step * i); if (t < last) t = last; last = t; return t; });
    const tex = layers.map((ly, i) => texture(api, ly, i)), scratch = api.mk(W, H);
    const labTop0 = 850 - (8 - n) * 50;
    // labels: name 34 px (down to 26), line 20 px (down to 16), then an ellipsis with a warning. The closing line: one line at 42 px
    // (down to 32), else two lines from 36 px (down to 28) under the first line's top, then an ellipsis with a warning.
    const LW = 720;   // x 1120..1840 (the source allowed 780; the kit keeps text inside the 1840 safe edge)
    const labs = layers.map((ly, i) => ({ nm: fitLine(s, `layer ${i + 1} name`, ly.name || '', 700, 34, 26, LW), ln: ly.line ? fitLine(s, `layer ${i + 1} line`, ly.line, 400, 20, 16, LW) : null }));
    let conc = null;
    if (s.conclusion) { const str = String(s.conclusion);
      for (let sz = 42; sz >= 32; sz -= 1) if (measure(str, font(700, sz)) <= LW) { conc = { lines: [str], size: sz }; break; }
      if (!conc) conc = fitBlock(s, 'conclusion', str, 700, 36, 28, LW, 2); }
    const tConc = s.conclusion ? cueAt(s, s.conclusionCue, Math.min(s.t0 + 30, Math.max(last + 2, vEnd(s) - 2))) : null;
    // settled planes are drawn once per 0.05 deg of turn into a cached layer (0.4 px at the far corner), the dropping one live
    const cache = api.mk(W, H); let ckey = '';
    api.addFn(L, s.t0 - 2, (g, t) => {
      const deg = Math.round((-38 + 12 * cl((t - s.t0) / 40)) * 20) / 20, rot = deg * Math.PI / 180;
      let k = 0; while (k < n && t >= lt[k] + 0.9) k++;
      if (ckey !== k + '|' + deg) {
        ckey = k + '|' + deg; const cg = cache.getContext('2d'); cg.setTransform(1, 0, 0, 1, 0, 0); cg.clearRect(0, 0, W, H);
        for (let i = 0; i < k; i++) drawPlane(cg, scratch, tex[i], i * 62, rot, shiftZ, 0.92);
      }
      if (k) g.drawImage(cache, 0, 0);
      for (let i = k; i < n; i++) {
        const u = prog(t, lt[i], 0.9); if (u <= 0) continue; const e = SNAP(u);
        drawPlane(g, scratch, tex[i], i * 62 + 260 * (1 - e), rot, shiftZ, 0.92 * e);
      }
      if (s.kicker) text(g, s.kicker, 1120, 60, 26, font(400, 26), C.amber, { upper: true, track: 6 });
      layers.forEach((ly, i) => {
        const u = prog(t, lt[i] + 0.2, 0.7); if (u <= 0) return; const top = labTop0 - i * 100;
        g.save(); g.globalAlpha = u; g.translate(30 * (1 - u), 0);
        g.fillStyle = ly.dot || ly.color || LAYER_DOTS[i % 8]; g.beginPath(); g.arc(1120 - 34 + 9, top + 12 + 9, 9, 0, Math.PI * 2); g.fill();
        const lb = labs[i]; text(g, lb.nm.str, 1120, top, lb.nm.size, lb.nm.f, '#fff', { lh: NORMAL * 34 / lb.nm.size });
        if (lb.ln) text(g, lb.ln.str, 1120, top + 34 * NORMAL + 4, lb.ln.size, lb.ln.f, C.sub, { lh: NORMAL * 20 / lb.ln.size });
        g.restore();
      });
      if (conc) { const a = prog(t, tConc, 0.9); if (a > 0) { g.save(); g.globalAlpha = a; const cz = conc.size, f = font(700, cz);
        conc.lines.forEach((l, j) => text(g, l, 1120, 975 + (conc.lines.length > 1 ? j * cz * 1.1 - 20 : 0), cz, f, '#fff', { lh: conc.lines.length > 1 ? 1.1 : NORMAL * 42 / cz })); g.restore(); } }
    });
    fades(L, s, api, 0, 0);
  };

  // ---------- kit ----------
  const theme = {
    name: 'showcase', dark: true,
    palette: { bg: '#0b1d33', surface: '#102a48', ink: '#FFFFFF', mute: C.sub, line: 'rgba(255,255,255,0.16)', accent: C.amber, 'accent-ink': '#0b1d33', good: '#3fc1dc', warn: C.amber },
    surface2: '#16365c', chartBase: '#5c7a96',
    chapter: { bg: '#0b1d33', ink: '#FFFFFF', mute: C.sub, accent: C.amber, line: 'rgba(255,255,255,0.16)' },
    caption: { bg: 'rgba(11,42,74,0.92)', ink: '#FFFFFF', dim: 'rgba(255,255,255,0.74)', chip: C.amber, border: null },
    code: { bg: '#07111f', bar: '#0b1d33', ink: '#E6F3FD', mute: '#8FB3CF', kw: C.teal3, str: '#9FDDB5', num: C.amber, com: '#7F9DB6', fn: C.meta },
    fonts: { display: { family: FONT, weight: 700 }, body: { family: FONT, weight: 400 }, strong: { family: FONT, weight: 700 }, ui: { family: FONT, weight: 600 },
      mono: { family: 'DejaVu Sans Mono', weight: 400 }, quote: { family: FONT, weight: 700 } },
    radius: 4, shadow: null, border: false, texture: { grain: 0, grid: null, glow: false, vignette: 0, motif: null }, marker: 'square', kicker: 'caps', chrome: false,
  };
  const K = {
    themes: { showcase: theme }, defaultTheme: 'showcase',
    assets: (SC, TL) => [SIG, ...Object.values((TL && TL.assets) || {}).map((a) => a && a.src).filter(Boolean)],
    scenes: {},
    transition: (g, x) => { x.drawScene(g, x.i, x.t); return true; },   // hard cuts; cards carry their own fades to and from black
    chrome: () => {},                                                     // the documentary edit has no on-screen chrome
    fonts: ['400 40px "DejaVu Sans"', '600 40px "DejaVu Sans"', '700 40px "DejaVu Sans"'],
  };
  for (const [k, fn] of Object.entries(S)) K.scenes[k] = fn;
  K.R = { font, text, wrap, measure, ellipsize, cueAt, times, money, bez, C };
  (window.DECK_KITS = window.DECK_KITS || {})['goa-showcase'] = K;
})();
