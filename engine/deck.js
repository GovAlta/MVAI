/* deck.js — renderer for narrated slide walkthroughs, explainers and briefings (docs/DECK_TIMELINE.md).
 *
 * Paints any time t from window.TIMELINE (mode 'deck') on the seekable M.stage. Pure function of t:
 * layouts and sprites are built lazily per scene (deterministic, cached in an LRU), all images and icons are
 * preloaded before M.stage is called, so window.__ready means "every pixel is final".
 *
 * Frame = [outgoing scene under the enter transition] + scene layer (bg, items) + footer + captions.
 * Scene layer = cached background canvas + items. An item is a cached sprite (text block, card, marker) with an
 * entrance (rise | mask | fade | scale | wipe | pop) at its time `at`, or a function item for dynamic marks
 * (count-up values, charts, edges, camera image, callouts). Nothing moves once it has settled (~0.4 s), except
 * the deliberate camera in focus/kenburns images.
 *
 * Layout grid (1920×1080): 96 px hard safe area; content columns at 144 px; header from y 120; content bottom 756
 * when captions are on (the caption band is 786..926; image frames stop at 772), 900 when off; footer row at y 966, progress bar at y 981.
 * Theme: ?theme= > window.DECK_THEME > TIMELINE.theme > civic. Accent: ?accent=RRGGBB > window.DECK_ACCENT > TIMELINE.accent.
 * Query also: ?captions=0, ?t=<sec> (freeze), ?debug.
 */
(function () {
  'use strict';
  const TL = window.TIMELINE || { scenes: [] };
  const W = TL.W || 1920, H = TL.H || 1080, FPS = TL.FPS || 30;
  const Q = new URLSearchParams(location.search);
  const SC = (TL.scenes || []).slice().sort((a, b) => a.t0 - b.t0);
  const DUR = TL.duration || (SC.length ? SC[SC.length - 1].t1 : 10);
  const cl = M.clamp, lerp = M.lerp, E = M.ease;
  const CAPS = TL.captions !== false && Q.get('captions') !== '0';
  const PROG = TL.progress !== false;

  // ---------- grid ----------
  const MX = 144, CW = W - 2 * MX, TOP = 120;
  const CAP = { size: 46, lh: 58, padX: 30, padY: 15, maxW: 1240, chars: 42 };
  CAP.bandH = CAP.lh * 2 + CAP.padY * 2;
  CAP.bottom = H - 154;                       // pill bottom edge (926)
  CAP.top0 = CAP.bottom - CAP.bandH;          // band top (786)
  const YB = CAPS ? CAP.top0 - 30 : H - 180;  // content bottom
  const FOOT_Y = H - 114, BAR_Y = H - 99;

  // ---------- colour ----------
  function pc(c) {
    if (Array.isArray(c)) return c;
    if (c[0] === '#') { let h = c.slice(1); if (h.length === 3) h = h.split('').map((x) => x + x).join('');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1]; }
    const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1];
  }
  const css = (c) => { const [r, g, b, a] = pc(c); return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${+a.toFixed(3)})`; };
  const hex = (c) => '#' + pc(c).slice(0, 3).map((v) => Math.round(cl(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, u) => { const x = pc(a), y = pc(b); return css([0, 1, 2, 3].map((i) => lerp(x[i], y[i], u))); };
  const alpha = (c, a) => { const x = pc(c); return css([x[0], x[1], x[2], x[3] * a]); };
  const over = (f, b) => { const x = pc(f), y = pc(b); return [0, 1, 2].map((i) => x[i] * x[3] + y[i] * (1 - x[3])).concat(1); };
  const lum = (c) => { const a = pc(c).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
  const contrast = (f, b) => { const bb = pc(b)[3] < 1 ? over(b, '#000') : pc(b); const ff = over(f, bb); const x = lum(ff), y = lum(bb); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // push fg toward `toward` until it reads at `min` on bg
  function readable(fg, bg, min, toward) { let c = hex(fg); for (let i = 0; i < 24 && contrast(c, bg) < min; i++) c = hex(mix(c, toward, 0.08)); return c; }

  // ---------- theme ----------
  // ---------- kits: a family of looks + scene types (engine/kits/<slug>.js registers window.DECK_KITS[slug]) ----------
  // kit = { themes:{name: theme}, defaultTheme, scenes:{type:(L, s, api) => void}, transition(g, x, api), chrome(g, t, i, u, api), assets(SC) -> [src] }
  const KIT = (TL.kit && window.DECK_KITS && window.DECK_KITS[TL.kit]) || null;
  const THEMES = Object.assign({}, window.DECK_THEMES || {}, (KIT && KIT.themes) || {});
  const TNAME = [Q.get('theme'), window.DECK_THEME, TL.theme, KIT && KIT.defaultTheme, 'civic'].find((n) => n && THEMES[n]) || Object.keys(THEMES)[0];
  const TH = JSON.parse(JSON.stringify(THEMES[TNAME] || Object.values(THEMES)[0]));
  const P = TH.palette;
  {
    const qa = Q.get('accent'), ov = qa ? '#' + qa.replace('#', '') : (window.DECK_ACCENT || TL.accent);
    const dark = !!TH.dark, toward = dark ? '#FFFFFF' : '#000000';
    if (ov && /^#[0-9a-f]{6}$/i.test(ov)) {
      P.accent = ov;
      P['accent-ink'] = contrast('#FFFFFF', ov) >= contrast('#0B0D10', ov) ? '#FFFFFF' : '#0B0D10';
      TH.caption.chip = null; TH._override = true;
    }
    P.accentText = readable(readable(P.accent, P.bg, 4.6, toward), P.surface, 4.6, toward);
    P['accent-ink'] = readable(P['accent-ink'], P.accent, 4.6, contrast('#FFFFFF', P.accent) > contrast('#000', P.accent) ? '#FFFFFF' : '#000000');
    const capSolid = hex(over(TH.caption.bg, P.bg));
    TH.caption.solid = capSolid;
    TH.caption.chip = TH.caption.chip || readable(P.accent, capSolid, 4.8, '#FFFFFF');
    const ch = TH.chapter;
    if (ch.bg === 'accent' || ch.bg === 'accent-deep') {
      ch.bg = ch.bg === 'accent' ? P.accent : hex(mix(P.accent, '#000000', 0.28));
      if (TH._override || contrast(ch.ink, ch.bg) < 4.5) {
        const inkW = contrast('#FFFFFF', ch.bg) >= contrast('#0B0D10', ch.bg);
        ch.ink = inkW ? '#FFFFFF' : '#0B0D10'; ch.mute = inkW ? 'rgba(255,255,255,0.80)' : 'rgba(11,13,16,0.74)';
        ch.accent = inkW ? readable(mix(P.accent, '#FFFFFF', 0.55), ch.bg, 4.5, '#FFFFFF') : ch.ink;
        ch.line = inkW ? 'rgba(255,255,255,0.16)' : 'rgba(11,13,16,0.14)';
      }
    } else if (TH._override) ch.accent = readable(mix(P.accent, '#FFFFFF', 0.4), ch.bg, 4.5, '#FFFFFF');
    if (TH._override) TH.code.kw = readable(mix(P.accent, '#FFFFFF', 0.35), TH.code.bg, 4.8, '#FFFFFF');
  }
  // the palette a scene paints with (chapter cards invert)
  const PAL = { bg: P.bg, surface: P.surface, surface2: TH.surface2, ink: P.ink, mute: P.mute, line: P.line, accent: P.accent, acc: P.accentText, accInk: P['accent-ink'], good: P.good, warn: P.warn };
  const CPAL = { bg: TH.chapter.bg, surface: alpha(TH.chapter.ink, 0.08), surface2: alpha(TH.chapter.ink, 0.06), ink: TH.chapter.ink, mute: TH.chapter.mute, line: TH.chapter.line, accent: TH.chapter.accent, acc: TH.chapter.accent, accInk: TH.chapter.bg, good: TH.chapter.ink, warn: TH.chapter.ink };

  // ---------- fonts ----------
  const F = Object.assign({ display: { family: 'Inter', weight: 700 }, body: { family: 'Inter', weight: 400 }, mono: { family: 'JetBrains Mono', weight: 400 } }, TH.fonts);
  F.strong = F.strong || { family: F.body.family, weight: 600 };
  F.ui = F.ui || { family: F.body.family, weight: 600 };
  F.mono = F.mono || { family: 'JetBrains Mono', weight: 400 };
  F.quote = F.quote || F.display;
  F.uiB = { family: F.ui.family, weight: 700 };
  F.uiM = { family: F.ui.family, weight: 500 };
  F.monoB = { family: F.mono.family, weight: 600 };
  F.cap = { family: F.ui.family, weight: Math.max(500, F.ui.weight) };
  F.num = { family: F.display.family, weight: F.display.weight, tracking: (F.display.tracking || 0) - 0.01 };
  const FONT_LOADS = [...new Set(Object.values(F).map((f) => `${f.style || 'normal'} ${f.weight} 40px "${f.family}"`))];
  if (KIT && KIT.fonts) for (const f of KIT.fonts) if (!FONT_LOADS.includes(f)) FONT_LOADS.push(f);

  const fstr = (f, size) => `${f.style || 'normal'} ${f.weight || 400} ${size}px "${f.family}"`;
  function setF(g, f, size, tr) { g.font = fstr(f, size); g.letterSpacing = (((tr ?? f.tracking) || 0) * size) + 'px'; }
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const G0 = mk(8, 8).getContext('2d');
  function tw(str, f, size, tr) { setF(G0, f, size, tr); return G0.measureText(str).width; }
  // wrap with explicit newlines and over-long words broken by characters
  function wrap(str, f, size, maxW, tr) {
    const out = [];
    for (const para of String(str ?? '').split('\n')) {
      const words = para.split(/\s+/).filter(Boolean); let line = '';
      for (let w of words) {
        while (tw(w, f, size, tr) > maxW && w.length > 1) { // break long tokens (URLs)
          let k = w.length - 1; while (k > 1 && tw((line ? line + ' ' : '') + w.slice(0, k), f, size, tr) > maxW) k--;
          if (line && k <= 1) { out.push(line); line = ''; continue; }
          out.push((line ? line + ' ' : '') + w.slice(0, k)); line = ''; w = w.slice(k);
        }
        const test = line ? line + ' ' + w : w;
        if (line && tw(test, f, size, tr) > maxW) { out.push(line); line = w; } else line = test;
      }
      out.push(line);
    }
    // avoid a lonely last word when there is room to rebalance
    if (out.length >= 2) {
      const a = out[out.length - 2], b = out[out.length - 1];
      if (b && !b.includes(' ') && a.includes(' ')) {
        const k = a.lastIndexOf(' '), na = a.slice(0, k), nb = a.slice(k + 1) + ' ' + b;
        if (tw(nb, f, size, tr) <= maxW && na.length > nb.length * 0.6) { out[out.length - 2] = na; out[out.length - 1] = nb; }
      }
    }
    return out.filter((l, i) => l || i === 0);
  }
  // largest size from `sizes` whose wrap fits in maxLines
  function fit(str, f, sizes, maxW, maxLines, tr) {
    for (const s of sizes) { const lines = wrap(str, f, s, maxW, tr); if (lines.length <= maxLines) return { size: s, lines }; }
    const s = sizes[sizes.length - 1]; let lines = wrap(str, f, s, maxW, tr);
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = ellipsize(lines[maxLines - 1], f, s, maxW, tr); }
    return { size: s, lines };
  }
  function ellipsize(str, f, size, maxW, tr) { if (tw(str, f, size, tr) <= maxW) return str; let s = str; while (s.length > 1 && tw(s + '…', f, size, tr) > maxW) s = s.slice(0, -1); return s.replace(/[\s,.;:]+$/, '') + '…'; }
  const range = (a, b, st = -2) => { const r = []; for (let s = a; st < 0 ? s >= b : s <= b; s += st) r.push(s); return r; };

  // ---------- sprites ----------
  // text block: lines in a box of width w, line height lh; (x, y) of the item = top-left of the first line box
  function textSpr(lines, f, size, lh, color, o = {}) {
    const tr = o.tracking, widths = lines.map((l) => tw(l, f, size, tr));
    const w = o.w || Math.max(1, ...widths), pad = Math.ceil(size * 0.45) + 2, h = lines.length * lh;
    const c = mk(w + pad * 2, h + pad * 2), g = c.getContext('2d');
    setF(g, f, size, tr); g.fillStyle = color; g.textBaseline = 'alphabetic';
    lines.forEach((l, i) => {
      const lx = o.align === 'center' ? (w - widths[i]) / 2 : o.align === 'right' ? w - widths[i] : 0;
      g.fillText(l, pad + lx, pad + i * lh + lh / 2 + size * 0.36);
    });
    return { c, w, h, pad, widths, lines, size, lh };
  }
  // shadowed rounded card
  function cardSpr(w, h, o = {}) {
    const r = o.r ?? TH.radius, sh = o.shadow === false ? null : TH.shadow, pad = sh ? Math.ceil(sh.blur * 1.4 + Math.abs(sh.y)) : 4;
    const c = mk(w + pad * 2, h + pad * 2), g = c.getContext('2d');
    g.translate(pad, pad);
    if (sh) { g.save(); g.shadowColor = sh.color; g.shadowBlur = sh.blur; g.shadowOffsetY = sh.y; M.rr(g, 0, 0, w, h, r); g.fillStyle = o.fill || PAL.surface; g.fill(); g.restore(); }
    M.rr(g, 0, 0, w, h, r); g.fillStyle = o.fill || PAL.surface; g.fill();
    if (o.stroke !== false && (TH.border || o.stroke)) { M.rr(g, 0.5, 0.5, w - 1, h - 1, r); g.strokeStyle = o.stroke || (TH.dark ? 'rgba(255,255,255,0.07)' : PAL.line); g.lineWidth = o.lw || 1; g.stroke(); }
    if (o.top) { g.save(); M.rr(g, 0, 0, w, h, r); g.clip(); g.fillStyle = o.top; g.fillRect(0, 0, w, o.topH || 6); g.restore(); }
    if (o.left) { g.save(); M.rr(g, 0, 0, w, h, r); g.clip(); g.fillStyle = o.left; g.fillRect(0, 0, o.leftW || 6, h); g.restore(); }
    if (o.draw) o.draw(g, w, h);
    return { c, w, h, pad };
  }
  function iconSpr(src, size) {
    const rec = ICONS.get(src); if (!rec || !rec.ok) return null;
    const ar = rec.w && rec.h ? rec.w / rec.h : 1, w = ar >= 1 ? size : size * ar, h = ar >= 1 ? size / ar : size;
    const pad = 2, c = mk(size + pad * 2, size + pad * 2), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(rec.img, pad + (size - w) / 2, pad + (size - h) / 2, w, h);
    return { c, w: size, h: size, pad };
  }

  // ---------- item entrances ----------
  const DONE = { a: 1, dx: 0, dy: 0, s: 1, m: 1, done: true };
  function anim(lt, fx) {
    if (lt < 0) return null;
    if (lt >= 1.15 || fx === 'none') return DONE;
    switch (fx) {
      case 'mask': { const e = E.outExpo(cl(lt / 0.85)); return { a: cl(lt / 0.12), dx: 0, dy: 0, s: 1, m: e, mask: true }; }
      case 'fade': return { a: E.outCubic(cl(lt / 0.45)), dx: 0, dy: 0, s: 1, m: 1 };
      case 'scale': { const p = M.sp(lt, 'ui'); return { a: E.outCubic(cl(lt / 0.3)), dx: 0, dy: (1 - p) * 10, s: 0.93 + 0.07 * p, m: 1 }; }
      case 'pop': { const p = M.sp(lt, 'snappy'); return { a: cl(lt / 0.12), dx: 0, dy: 0, s: 0.5 + 0.5 * p, m: 1 }; }
      case 'wipe': return { a: 1, dx: 0, dy: 0, s: 1, m: E.outExpo(cl(lt / 0.8)), wipe: true };
      case 'left': { const p = M.sp(lt, 'ui'); return { a: E.outCubic(cl(lt / 0.3)), dx: (1 - p) * -24, dy: 0, s: 1, m: 1 }; }
      default: { const p = M.sp(lt, 'ui'); return { a: E.outCubic(cl(lt / 0.32)), dx: 0, dy: (1 - p) * 26, s: 1, m: 1 }; }
    }
  }
  function drawSpr(g, sp, x, y, A, alphaMul = 1) {
    if (!sp || !A || A.a <= 0) return;
    const ox = x - sp.pad, oy = y - sp.pad;
    g.globalAlpha = A.a * alphaMul;
    if (A.done) g.drawImage(sp.c, Math.round(ox), Math.round(oy));
    else if (A.mask) {
      g.save(); g.beginPath(); g.rect(ox - 4, y - sp.pad * 0.5, sp.c.width + 8, sp.h + sp.pad * 1.5); g.clip();
      g.drawImage(sp.c, ox, oy + (1 - A.m) * sp.h * 1.1); g.restore();
    } else if (A.wipe) {
      const ww = sp.c.width * A.m; if (ww > 0.5) g.drawImage(sp.c, 0, 0, ww, sp.c.height, ox, oy, ww, sp.c.height);
    } else if (A.s !== 1) {
      const cx = x + sp.w / 2, cy = y + sp.h / 2; g.save(); g.translate(cx + A.dx, cy + A.dy); g.scale(A.s, A.s);
      g.drawImage(sp.c, -sp.w / 2 - sp.pad, -sp.h / 2 - sp.pad); g.restore();
    } else g.drawImage(sp.c, ox + A.dx, oy + A.dy);
    g.globalAlpha = 1;
  }
  // scene layout helpers
  function add(L, sp, x, y, at, fx = 'rise', o = {}) { if (sp) L.items.push({ sp, x, y, at, fx, ...o }); return sp; }
  function addFn(L, at, fn) { L.items.push({ fn, at }); }
  const atOr = (v, fb, s) => (typeof v === 'number' && isFinite(v) ? Math.max(v, s.t0 + 0.3) : fb);

  // ---------- assets (preloaded before the stage starts) ----------
  const IMGS = new Map(), ICONS = new Map();
  function loadImg(src) {
    return new Promise((res) => {
      const im = new Image(); let done = false;
      const fin = (ok) => { if (done) return; done = true; res({ img: im, ok: ok && (im.naturalWidth > 0 || /\.svg/i.test(src)), w: im.naturalWidth, h: im.naturalHeight }); };
      im.onload = () => { (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => fin(true)); };
      im.onerror = () => fin(false);
      im.src = src;
      setTimeout(() => fin(false), 20000); // load timeout only: the render itself never reads a clock
    });
  }
  function collect() {
    const imgs = new Set(), icons = new Set();
    for (const s of SC) {
      if (s.image && s.image.src) imgs.add(s.image.src);
      if (s.icon) icons.add(s.icon);
      for (const k of ['bullets', 'steps', 'stats']) for (const it of s[k] || []) if (it && it.icon) icons.add(it.icon);
      for (const n of (s.diagram && s.diagram.nodes) || []) if (n.icon) icons.add(n.icon);
    }
    return { imgs: [...imgs], icons: [...icons] };
  }
  // ---------- video segments: an image whose bitmap is a frame sequence (assets/<id>/00001.jpg ...) ----------
  // image.video = { dir, frames, fps, ext, playback: once (hold last frame) | loop | fit (stretch to the scene) }. Frames load on demand;
  // window.seek waits for the frames a time needs (M.prepare), so renders stay frame-exact on any machine.
  const VID = new Map(), VIDQ = new Map();
  function vidIndex(s, im, t) {
    const v = im.video, lt = Math.max(0, t - s.t0 - (v.start || 0)), n = Math.max(1, v.frames | 0);
    if (v.playback === 'fit') { const span = Math.max(0.1, s.t1 - s.t0 - (v.start || 0)); return Math.min(n - 1, Math.floor(lt / span * n)); }
    const f = Math.floor(lt * (v.fps || 15) * (v.speed || 1));
    return v.playback === 'loop' ? f % n : Math.min(n - 1, f);
  }
  const vidSrc = (im, k) => `${im.video.dir}${String(k + 1).padStart(5, '0')}.${im.video.ext || 'jpg'}`;
  function vidLoad(src) {
    if (VID.has(src)) return null; if (VIDQ.has(src)) return VIDQ.get(src);
    const p = loadImg(src).then((r) => { VID.set(src, r.ok ? r.img : null); VIDQ.delete(src); if (VID.size > 48) VID.delete(VID.keys().next().value); });
    VIDQ.set(src, p); return p;
  }
  function vidFrame(s, im, t) {   // the loaded frame for time t, else the nearest earlier loaded one (live preview), else the poster
    const k = vidIndex(s, im, t);
    for (let j = k; j >= Math.max(0, k - 30); j--) { const img = VID.get(vidSrc(im, j)); if (img) return img; }
    return null;
  }
  M.vidFrame = (s, im, t) => (im && im.video ? vidFrame(s, im, t) : null);   // for kits that draw a scene's video themselves (goa-agency picture)
  M.prepare = (t) => {   // ensure every video frame time t draws is loaded (scenes overlapping t, for transitions), and prefetch ahead
    const need = [];
    for (const s of SC) {
      const im = s.image; if (!im || !im.video || t < s.t0 - 1.2 || t > s.t1 + 1.2) continue;
      const k = vidIndex(s, im, t); for (let j = 0; j < 6; j++) { const p = vidLoad(vidSrc(im, Math.min(im.video.frames - 1, k + j))); if (p && j === 0) need.push(p); }
    }
    return need.length ? Promise.all(need) : null;
  };
  // the bitmap a scene's camera draws: the real image, or a neutral placeholder of the same size
  function placeholder(im, failed) {
    const w = im.w || 1600, h = im.h || 1000, c = mk(w, h), g = c.getContext('2d');
    g.fillStyle = PAL.surface2; g.fillRect(0, 0, w, h);
    g.strokeStyle = alpha(PAL.mute, 0.12); g.lineWidth = 2;
    for (let x = -h; x < w; x += 48) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.stroke(); }
    const s = Math.min(w, h) * 0.16, cx = w / 2, cy = h / 2 - s * 0.35;
    g.strokeStyle = PAL.mute; g.lineWidth = Math.max(3, s * 0.05); g.lineJoin = 'round';
    M.rr(g, cx - s, cy - s * 0.72, s * 2, s * 1.44, s * 0.12); g.stroke();
    g.beginPath(); g.moveTo(cx - s * 0.8, cy + s * 0.5); g.lineTo(cx - s * 0.2, cy - s * 0.1); g.lineTo(cx + s * 0.2, cy + s * 0.25); g.lineTo(cx + s * 0.45, cy + 0.02 * s); g.lineTo(cx + s * 0.8, cy + s * 0.5); g.stroke();
    g.beginPath(); g.arc(cx + s * 0.45, cy - s * 0.35, s * 0.13, 0, M.TAU); g.stroke();
    const txt = failed ? 'Image unavailable' : 'Image';
    setF(g, F.ui, Math.round(s * 0.22)); g.fillStyle = PAL.mute; g.textAlign = 'center'; g.fillText(txt, cx, cy + s * 1.1);
    if (im.alt) { setF(g, F.body, Math.round(s * 0.17)); const lines = wrap(im.alt, F.body, Math.round(s * 0.17), w * 0.6).slice(0, 3); lines.forEach((l, i) => g.fillText(l, cx, cy + s * 1.5 + i * s * 0.24)); }
    g.textAlign = 'left'; g.letterSpacing = '0px';
    return c;
  }
  function bitmapFor(im) {
    const rec = im && IMGS.get(im.src);
    if (rec && rec.ok) { const w = rec.w || im.w || 1600, h = rec.h || im.h || 1000; return { src: rec.img, w, h, ok: true }; }
    const ph = placeholder(im || {}, !!(im && im.src)); return { src: ph, w: ph.width, h: ph.height, ok: false };
  }

  // ---------- backgrounds (static, cached) ----------
  const BG = {};
  function buildBg(kind) {
    const c = mk(W, H), g = c.getContext('2d'), X = TH.texture || {};
    const pal = kind === 'chapter' ? CPAL : PAL;
    g.fillStyle = pal.bg; g.fillRect(0, 0, W, H);
    if (kind !== 'chapter') {
      if (!TH.dark) { const lg = g.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, alpha('#FFFFFF', 0.35)); lg.addColorStop(1, alpha('#FFFFFF', 0)); g.fillStyle = lg; g.fillRect(0, 0, W, H); }
      if (X.glow) {
        let r = g.createRadialGradient(W * 0.78, -H * 0.15, 0, W * 0.78, -H * 0.15, H * 1.25);
        r.addColorStop(0, alpha(PAL.accent, 0.13)); r.addColorStop(0.55, alpha(PAL.accent, 0.03)); r.addColorStop(1, alpha(PAL.accent, 0)); g.fillStyle = r; g.fillRect(0, 0, W, H);
        r = g.createRadialGradient(W * 0.1, H * 1.1, 0, W * 0.1, H * 1.1, H * 0.9);
        r.addColorStop(0, 'rgba(120,140,190,0.07)'); r.addColorStop(1, 'rgba(120,140,190,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
      }
      if (X.grid === 'dots') {
        const gap = X.gridGap || 32; g.fillStyle = alpha(TH.dark ? '#FFFFFF' : '#5A6270', 0.16 * (X.gridAlpha ?? 1));
        for (let y = gap / 2; y < H; y += gap) for (let x = gap / 2; x < W; x += gap) { g.beginPath(); g.arc(x, y, 1.3, 0, M.TAU); g.fill(); }
      } else if (X.grid === 'lines') {
        const gap = X.gridGap || 96; g.fillStyle = alpha(TH.dark ? '#FFFFFF' : '#000000', 0.045 * (X.gridAlpha ?? 1));
        for (let x = (W / 2) % gap; x < W; x += gap) g.fillRect(Math.round(x), 0, 1, H);
        for (let y = (H / 2) % gap; y < H; y += gap) g.fillRect(0, Math.round(y), W, 1);
      }
    }
    if (kind === 'hero') motif(g);
    if (kind === 'chapter') {
      g.strokeStyle = CPAL.line; g.lineWidth = 2;
      for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(W + 40, H * 0.5, 260 + k * 110, Math.PI * 0.62, Math.PI * 1.38); g.stroke(); }
    }
    if (X.vignette) M.vignette(g, W, H, X.vignette * (kind === 'chapter' ? 0.5 : 1));
    // static grain (also dithers gradients); never animated, so nothing shimmers under text
    const amt = (X.grain || 0) * 255 + 1.2, id = g.getImageData(0, 0, W, H), d = id.data, r = M.rng(kind.length * 977 + 13);
    for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 2 * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(id, 0, 0);
    return c;
  }
  // hero motif: right-hand third only (hero text is kept within x < 1180)
  function motif(g) {
    const m = (TH.texture || {}).motif;
    g.save(); g.beginPath(); g.rect(0, 0, W, H - 150); g.clip();
    if (m === 'arcs') {
      const cx = W - 150, cy = H - 120;
      g.strokeStyle = PAL.line; g.lineWidth = 1.5;
      for (let k = 0; k < 11; k++) { g.beginPath(); g.arc(cx, cy, 150 + k * 64, 0, M.TAU); g.stroke(); }
      g.strokeStyle = PAL.accent; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.arc(cx, cy, 150 + 6 * 64, Math.PI * 1.08, Math.PI * 1.32); g.stroke();
      g.fillStyle = PAL.accent; const a = Math.PI * 1.32, rr = 150 + 6 * 64; g.beginPath(); g.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 9, 0, M.TAU); g.fill();
    } else if (m === 'cards') {
      const x0 = 1270, y0 = 230;
      [[x0 + 70, y0 - 40, 0.5], [x0 + 35, y0 - 10, 0.75], [x0, y0 + 20, 1]].forEach(([x, y, a], i) => {
        g.save(); g.globalAlpha = a; g.shadowColor = 'rgba(16,18,23,0.10)'; g.shadowBlur = 24; g.shadowOffsetY = 8;
        M.rr(g, x, y, 470, 400, 14); g.fillStyle = PAL.surface; g.fill(); g.shadowColor = 'transparent';
        g.strokeStyle = PAL.line; g.lineWidth = 1; g.stroke();
        if (i === 2) {
          g.fillStyle = PAL.surface2; g.fillRect(x + 1, y + 44, 468, 1);
          [0, 1, 2].forEach((k) => { g.beginPath(); g.arc(x + 24 + k * 18, y + 22, 5, 0, M.TAU); g.fillStyle = PAL.line; g.fill(); });
          const bar = (bx, by, bw, bh, c) => { M.rr(g, bx, by, bw, bh, bh / 2); g.fillStyle = c; g.fill(); };
          bar(x + 28, y + 76, 160, 14, alpha(PAL.ink, 0.16)); bar(x + 28, y + 104, 300, 10, alpha(PAL.ink, 0.08));
          for (let k = 0; k < 4; k++) { const ry = y + 160 + k * 52; M.rr(g, x + 28, ry, 28, 28, 8); g.fillStyle = k === 1 ? PAL.accent : alpha(PAL.ink, 0.10); g.fill(); bar(x + 72, ry + 4, [220, 300, 180, 260][k], 9, alpha(PAL.ink, k === 1 ? 0.2 : 0.09)); bar(x + 72, ry + 19, [140, 90, 160, 110][k], 7, alpha(PAL.ink, 0.06)); }
        }
        g.restore();
      });
    } else if (m === 'rules') {
      g.fillStyle = PAL.ink; g.fillRect(MX, 96, CW, 3); g.fillRect(MX, 105, CW, 1);
      g.fillRect(MX, H - 170, CW, 1);
      g.strokeStyle = alpha(PAL.accent, 0.5); g.lineWidth = 1.5;
      for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(W - 300, 500, 96 + k * 26, 0, M.TAU); g.stroke(); }
    } else if (m === 'orbit') {
      const cx = W * 0.8, cy = H * 0.44;
      g.strokeStyle = alpha('#FFFFFF', 0.09); g.lineWidth = 1.5;
      [210, 330, 470].forEach((r) => { g.beginPath(); g.arc(cx, cy, r, 0, M.TAU); g.stroke(); });
      g.setLineDash([3, 10]); g.beginPath(); g.arc(cx, cy, 400, 0, M.TAU); g.stroke(); g.setLineDash([]);
      const rg = g.createRadialGradient(cx, cy, 0, cx, cy, 210); rg.addColorStop(0, alpha(PAL.accent, 0.16)); rg.addColorStop(1, alpha(PAL.accent, 0)); g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, 210, 0, M.TAU); g.fill();
      g.fillStyle = PAL.accent; const a = -0.7; g.beginPath(); g.arc(cx + Math.cos(a) * 330, cy + Math.sin(a) * 330, 8, 0, M.TAU); g.fill();
    } else if (m === 'block') {
      const gap = 96, ox = (W / 2) % gap, oy = (H / 2) % gap, x0 = ox + gap * 13, y0 = oy + gap * 2;
      g.strokeStyle = alpha('#FFFFFF', 0.16); g.lineWidth = 1;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.strokeRect(x0 + i * gap + 0.5, y0 + j * gap + 0.5, gap - 1, gap - 1); }
      g.fillStyle = PAL.accent; g.fillRect(x0 + gap * 2 + 1, y0 + gap + 1, gap - 1, gap - 1);
      g.fillRect(x0, y0 + gap * 4 + 24, gap * 1.5, 6);
      g.fillStyle = alpha('#FFFFFF', 0.4);
      for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { g.fillRect(x0 + i * gap - 4, y0 + j * gap, 9, 1); g.fillRect(x0 + i * gap, y0 + j * gap - 4, 1, 9); }
    }
    g.restore();
  }

  // ---------- shared builders ----------
  function kickerSpr(text, pal, size = 24) {
    const t = TH.kicker === 'italic' ? text : String(text).toUpperCase();
    const f = TH.kicker === 'italic' ? { family: F.display.family, weight: 500, style: 'italic' } : { family: F.ui.family, weight: 700, tracking: 0.14 };
    const sz = TH.kicker === 'italic' ? size + 8 : size;
    const lines = fit(t, f, [sz], CW, 1).lines;
    const sp = textSpr(lines, f, sz, Math.round(sz * 1.3), pal.acc);
    return sp;
  }
  // kicker + title + subtitle; returns the y below the block
  function header(L, s, x, y, maxW, o = {}) {
    const pal = L.pal; let at = s.t0 + 0.12;
    if (s.kicker) { const k = kickerSpr(s.kicker, pal); add(L, k, x, y, at, 'fade'); y += k.h + 14; at += 0.06; }
    if (s.title) {
      const sizes = o.sizes || range(68, 50), r = fit(s.title, F.display, sizes, maxW, o.maxLines || 2);
      const lh = Math.round(r.size * 1.1);
      r.lines.forEach((ln, i) => add(L, textSpr([ln], F.display, r.size, lh, pal.ink), x, y + i * lh, at + i * 0.07, 'mask'));
      y += r.lines.length * lh; at += 0.12;
    }
    if (s.subtitle) {
      y += 12; const r = fit(s.subtitle, F.body, o.subSizes || [34, 32, 30], maxW, 2), lh = Math.round(r.size * 1.32);
      add(L, textSpr(r.lines, F.body, r.size, lh, pal.mute), x, y, at + 0.18, 'rise'); y += r.lines.length * lh;
    }
    return y;
  }
  // bullet marker sprite
  function markerSpr(mark, size, pal) {
    const d = Math.round(size), c = mk(d + 8, d + 8), g = c.getContext('2d'), cx = c.width / 2, cy = c.height / 2;
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (mark === 'check') {
      g.fillStyle = pal.good; g.beginPath(); g.arc(cx, cy, d / 2, 0, M.TAU); g.fill();
      g.strokeStyle = contrast('#FFFFFF', pal.good) > contrast('#000', pal.good) ? '#FFFFFF' : '#0B0D10'; g.lineWidth = d * 0.11;
      g.beginPath(); g.moveTo(cx - d * 0.22, cy + d * 0.01); g.lineTo(cx - d * 0.06, cy + d * 0.17); g.lineTo(cx + d * 0.24, cy - d * 0.15); g.stroke();
    } else if (mark === 'warn') {
      g.fillStyle = pal.warn; g.beginPath(); const r = d * 0.5;
      g.moveTo(cx, cy - r); g.lineTo(cx + r * 1.05, cy + r * 0.8); g.lineTo(cx - r * 1.05, cy + r * 0.8); g.closePath(); g.lineWidth = d * 0.1; g.strokeStyle = pal.warn; g.stroke(); g.fill();
      const ink = contrast('#FFFFFF', pal.warn) > contrast('#000', pal.warn) ? '#FFFFFF' : '#0B0D10';
      g.fillStyle = ink; g.fillRect(cx - d * 0.045, cy - d * 0.2, d * 0.09, d * 0.38); g.beginPath(); g.arc(cx, cy + d * 0.36, d * 0.055, 0, M.TAU); g.fill();
    } else if (mark === 'open') {
      g.strokeStyle = pal.mute; g.lineWidth = d * 0.09; g.beginPath(); g.arc(cx, cy, d * 0.42, 0, M.TAU); g.stroke();
    } else {
      g.fillStyle = pal.accent;
      if (TH.marker === 'square') g.fillRect(cx - d * 0.2, cy - d * 0.2, d * 0.4, d * 0.4);
      else if (TH.marker === 'dash') g.fillRect(cx - d * 0.36, cy - d * 0.04, d * 0.72, Math.max(3, d * 0.09));
      else { g.beginPath(); g.arc(cx, cy, d * 0.2, 0, M.TAU); g.fill(); }
    }
    return { c, w: d + 8, h: d + 8, pad: 0 };
  }
  // number value parsing for count-ups: "$4.2M", "1,204", "38%", "-12" → {pre, num, dec, comma, post}
  function parseVal(v) {
    const m = String(v).match(/^([^0-9+\-−]*)([+\-−]?)([0-9][0-9,]*(?:\.[0-9]+)?)(.*)$/);
    if (!m) return null; const raw = m[3];
    return { pre: m[1], sign: m[2], num: parseFloat(raw.replace(/,/g, '')), dec: (raw.split('.')[1] || '').length, comma: raw.includes(','), post: m[4] };
  }
  function fmtVal(p, x) {
    let s = x.toFixed(p.dec); if (p.comma) { const [a, b] = s.split('.'); s = a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b ? '.' + b : ''); }
    return p.pre + p.sign + s + p.post;
  }
  const fmtNum = (v) => { const a = Math.abs(v); const s = a >= 1000 ? v.toLocaleString('en-US', { maximumFractionDigits: 1 }) : (+v.toFixed(a < 10 ? 2 : 1)).toString(); return s; };
  // text drawn directly (for dynamic marks)
  function txt(g, s, x, y, f, size, color, align = 'left', tr) { setF(g, f, size, tr); g.fillStyle = color; g.textBaseline = 'alphabetic'; const w = g.measureText(s).width; g.fillText(s, align === 'center' ? x - w / 2 : align === 'right' ? x - w : x, y); g.letterSpacing = '0px'; return w; }

  // ---------- image block with camera + callouts ----------
  // area: {x,y,w,h}. o: {alignX, at, capTopY}. Returns geometry; pushes frame, image and callout items.
  function imageBlock(L, s, area, o = {}) {
    const im = s.image || {}, B = bitmapFor(im), vector = im.kind === 'vector';
    const chrome = !vector && (im.kind || 'screenshot') === 'screenshot' && TH.chrome, bar = chrome ? 40 : 0;
    const inset = vector ? 48 : 0;
    const sc = Math.min((area.w - inset * 2) / B.w, (area.h - bar - inset * 2) / B.h);
    const vw = Math.round(B.w * sc), vh = Math.round(B.h * sc);
    const fw = vw + inset * 2, fh = vh + bar + inset * 2;
    const fx = Math.round(area.x + (o.alignX === 'left' ? 0 : o.alignX === 'right' ? area.w - fw : (area.w - fw) / 2));
    const fy = Math.round(area.y + (o.alignY === 'top' ? 0 : (area.h - fh) / 2));
    const V = { x: fx + inset, y: fy + bar + inset, w: vw, h: vh };
    const r = Math.min(TH.radius, 18), at = o.at ?? s.t0 + 0.2;
    // frame (o.bare: none. A caller that only wants the bitmap drawer, e.g. a kit drawing a video scene at 8x, would otherwise get an
    // unused card of 8x the screen size: 11528x7208 px, 332 MB of canvas per video scene, enough to crash a 4 GiB render slice)
    const frame = o.bare ? null : cardSpr(fw, fh, { r, fill: vector ? PAL.surface : (TH.dark ? PAL.surface2 : PAL.surface), draw: chrome ? (g, w) => {
      g.fillStyle = TH.dark ? 'rgba(255,255,255,0.035)' : PAL.surface2; g.save(); M.rr(g, 0, 0, w, bar, r); g.clip(); g.fillRect(0, 0, w, bar); g.restore();
      g.fillStyle = TH.dark ? 'rgba(255,255,255,0.08)' : PAL.line; g.fillRect(0, bar - 1, w, 1);
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(22 + k * 20, bar / 2, 5.5, 0, M.TAU); g.fillStyle = TH.dark ? 'rgba(255,255,255,0.18)' : alpha(PAL.mute, 0.35); g.fill(); }
    } : null });
    if (frame) add(L, frame, fx, fy, at, 'rise');
    const cam = makeCamera(s, V, B, vector);
    // blurred copy for the blur callout
    let blurred = null;
    if (cam.F.some((f) => f.style === 'blur')) {
      const k = 0.5, bc = mk(B.w * k, B.h * k), bg = bc.getContext('2d'); bg.filter = `blur(${Math.max(3, Math.round(Math.max(B.w, B.h) * 0.0032))}px)`;
      bg.drawImage(B.src, -10, -10, bc.width + 20, bc.height + 20); blurred = bc;
    }
    const clipV = (g, dx, dy) => { g.beginPath(); if (chrome) g.roundRect(V.x + dx, V.y + dy, V.w, V.h, [0, 0, r - 1, r - 1]); else g.roundRect(V.x + dx, V.y + dy, V.w, V.h, vector ? 8 : r - 1); };
    const drawBitmap = (g, c, src, dx, dy) => {
      const z = c.z, left = c.cx - 0.5 / z, top = c.cy - 0.5 / z;
      g.drawImage(src, V.x + dx - left * z * V.w, V.y + dy - top * z * V.h, V.w * z, V.h * z);
    };
    addFn(L, at, (g, t) => {
      const A = anim(t - at, 'rise'); if (!A) return;
      const c = cam.at(t), dy = A.dy;
      g.save(); g.globalAlpha = A.a; clipV(g, 0, dy); g.clip(); g.imageSmoothingQuality = 'high';
      if (!vector) { g.fillStyle = PAL.surface2; g.fillRect(V.x, V.y + dy, V.w, V.h); }
      drawBitmap(g, c, (im.video && vidFrame(s, im, t)) || B.src, 0, dy);
      // callout layers that live inside the image
      const k = cam.active(t);
      if (k) {
        const f = cam.F[k.i], R = regionRect(V, c, f.region), a = k.a * A.a;
        if (f.style === 'blur' && blurred) {
          g.save(); g.beginPath(); g.rect(V.x, V.y + dy, V.w, V.h); g.roundRect(R.x - 6, R.y - 6 + dy, R.w + 12, R.h + 12, 10); g.clip('evenodd');
          g.globalAlpha = a; drawBitmap(g, c, blurred, 0, dy); g.fillStyle = alpha(TH.dark ? '#000' : '#FFFFFF', 0.18); g.fillRect(V.x, V.y + dy, V.w, V.h); g.restore();
        }
        if (f.style === 'spotlight') {
          g.save(); g.globalAlpha = a; g.beginPath(); g.rect(V.x, V.y + dy, V.w, V.h); g.roundRect(R.x - 8, R.y - 8 + dy, R.w + 16, R.h + 16, 12);
          g.fillStyle = 'rgba(6,10,18,0.62)'; g.fill('evenodd'); g.restore();
        }
      }
      g.restore();
      if (B.ok && im.generated && !vector) {   // the AI label stays fixed on the frame, outside any zoom
        drawSpr(g, L._genSpr || (L._genSpr = genSpr()), V.x + 18, V.y + 18 + dy, A);
      }
    });
    // callout marks + labels above everything in the scene
    addFn(L, at, (g, t) => {
      const k = cam.active(t); if (!k) return;
      const f = cam.F[k.i], c = cam.at(t), R = regionRect(V, c, f.region), a = k.a;
      g.save(); clipV(g, 0, 0); g.clip();
      drawCallout(g, f, R, a, k.i, V);
      g.restore();
      const lab = cam.labels[k.i];
      if (lab) {
        g.save(); g.globalAlpha = a;
        if (f.style === 'arrow') drawArrow(g, lab, R, a);
        const dyl = (1 - k.p) * 10;
        g.drawImage(lab.sp.c, Math.round(lab.x - lab.sp.pad), Math.round(lab.y - lab.sp.pad + dyl));
        g.restore();
      }
    });
    // label placement and caption position per focus (from the settled camera)
    cam.labels = cam.F.map((f, i) => {
      const R = regionRect(V, cam.target[i], f.region);
      f._capTop = R.y + R.h > H * 0.75 || (R.y + R.h > CAP.top0 && R.y < CAP.bottom);
      if (!f.label && f.style !== 'badge') return null;
      const sp = labelSpr(f, i);
      const capR = !CAPS ? null : f._capTop ? { x: W / 2 - CAP.maxW / 2, y: o.capTopY ?? TOP, w: CAP.maxW, h: CAP.bandH } : { x: W / 2 - CAP.maxW / 2, y: CAP.top0, w: CAP.maxW, h: CAP.bandH };
      return placeLabel(sp, R, V, capR, f.style === 'arrow' ? 96 : 20);
    });
    L.cam = cam; L.V = V;
    return { V, frame: { x: fx, y: fy, w: fw, h: fh }, B };
  }
  function genSpr() {
    const t = 'AI-generated illustration', size = 24, f = F.uiM, w = tw(t, f, size) + 36, h = 44;
    const c = mk(w, h), g = c.getContext('2d'); M.rr(g, 0, 0, w, h, h / 2); g.fillStyle = 'rgba(8,10,14,0.78)'; g.fill();
    setF(g, f, size); g.fillStyle = '#FFFFFF'; g.fillText(t, 18, h / 2 + size * 0.36);
    return { c, w, h, pad: 0 };
  }
  const regionRect = (V, c, rg) => { const z = c.z, left = c.cx - 0.5 / z, top = c.cy - 0.5 / z; return { x: V.x + (rg[0] - left) * z * V.w, y: V.y + (rg[1] - top) * z * V.h, w: rg[2] * z * V.w, h: rg[3] * z * V.h }; };
  function makeCamera(s, V, B, vector) {
    const FIT = { cx: 0.5, cy: 0.5, z: 1 };
    const mode = vector ? (s.motion === 'focus' ? 'focus' : 'none') : (s.motion || ((s.focus || []).length ? 'focus' : 'none'));
    const F = (s.focus || []).filter((f) => Array.isArray(f.region) && f.region.length === 4).map((f) => ({ ...f, style: f.style || 'box' })).sort((a, b) => a.t - b.t);
    const clampC = (c) => { const h = 0.5 / c.z; return { z: c.z, cx: cl(c.cx, h, 1 - h), cy: cl(c.cy, h, 1 - h) }; };
    const camOn = mode === 'focus';
    const target = F.map((f) => {
      const [x, y, w, h] = f.region;
      if (!camOn) return FIT;
      let z = cl(f.zoom ?? 1.6, 1, 3); z = Math.min(z, Math.max(1, Math.min(0.78 / Math.max(w, 1e-3), 0.78 / Math.max(h, 1e-3))));
      return clampC({ cx: x + w / 2, cy: y + h / 2, z });
    });
    // segments: one eased move per focus, then one ease back to fit
    const segs = []; let cur = FIT;
    const segVal = (sg, t) => { const u = E.inOutCubic(cl((t - sg.t) / sg.d)); return { z: Math.exp(lerp(Math.log(sg.a.z), Math.log(sg.b.z), u)), cx: lerp(sg.a.cx, sg.b.cx, u), cy: lerp(sg.a.cy, sg.b.cy, u) }; };
    const at0 = s.t0 + 0.35;
    F.forEach((f, i) => { f.t = Math.max(typeof f.t === 'number' ? f.t : at0 + i * 2.5, at0); });
    let tOut = Infinity;
    if (F.length) {
      const last = F[F.length - 1], vEnd = s.voice && s.voice.t1 ? s.voice.t1 : s.t1;
      tOut = Math.max(last.t + 2.6, Math.min(s.t1 - 1.3, vEnd - 0.2));
      if (tOut > s.t1 - 1.0) tOut = Infinity; // not enough room: hold on the last focus into the next scene
    }
    F.forEach((f, i) => {
      const next = i + 1 < F.length ? F[i + 1].t : tOut;
      const d = Math.min(0.9, Math.max(0.3, (next - f.t) * 0.6));
      const sg = { t: f.t, d, a: cur, b: target[i] };
      if (segs.length) sg.a = segVal(segs[segs.length - 1], f.t);
      segs.push(sg); cur = target[i]; f._settle = f.t + (camOn ? d : 0.05); f._off = next;
    });
    if (camOn && isFinite(tOut)) segs.push({ t: tOut, d: 1.0, a: segs.length ? segVal(segs[segs.length - 1], tOut) : FIT, b: FIT });
    let kb = null;
    if (mode === 'kenburns') {
      const r = M.rng(String(s.id || s.t0).split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) | 0);
      const z0 = 1.03, z1 = 1.12, a = clampC({ z: z0, cx: 0.5 + (r() - 0.5) * 0.04, cy: 0.5 + (r() - 0.5) * 0.04 }), b = clampC({ z: z1, cx: 0.5 + (r() - 0.5) * 0.09, cy: 0.5 + (r() - 0.5) * 0.08 });
      kb = { a, b, t0: s.t0, d: Math.max(1, s.t1 - s.t0 + 0.8) };
    }
    return {
      F, target, segs, mode,
      at(t) {
        if (kb) { const u = E.inOutSine(cl((t - kb.t0) / kb.d)); return { z: lerp(kb.a.z, kb.b.z, u), cx: lerp(kb.a.cx, kb.b.cx, u), cy: lerp(kb.a.cy, kb.b.cy, u) }; }
        if (!camOn || !segs.length) return FIT;
        let sg = null; for (const x of segs) { if (x.t <= t) sg = x; else break; }
        return sg ? segVal(sg, t) : FIT;
      },
      // active callout {i, a (alpha), p (spring)} or null
      active(t) {
        for (let i = F.length - 1; i >= 0; i--) {
          const f = F[i]; if (t < f._settle) continue;
          if (t >= f._off + 0.22) return null;
          const lt = t - f._settle, p = M.sp(lt, 'ui');
          const a = cl(lt / 0.25) * (1 - cl((t - f._off) / 0.22));
          return a > 0 ? { i, a, p } : null;
        }
        return null;
      },
      capTopAt(t0, t1) { // the newest callout shown during [t0,t1] decides; it is what the viewer is looking at
        let pick = null;
        for (const f of F) if (f._settle - 0.9 < t1 && (f._off + 0.2) > t0) pick = f;
        return !!(pick && pick._capTop);
      },
    };
  }
  function labelSpr(f, i) {
    const size = 28, fnt = F.strong.family === F.ui.family ? F.strong : { family: F.ui.family, weight: 600 };
    const text = f.label || '', badge = f.style === 'badge';
    const lines = text ? wrap(text, fnt, size, 520).slice(0, 2) : [];
    const lh = 36, padX = 20, padY = 14, bd = badge ? 40 : 0, bgap = badge && lines.length ? 14 : 0;
    const tw0 = lines.length ? Math.max(...lines.map((l) => tw(l, fnt, size))) : 0;
    const w = Math.ceil(padX * 2 + bd + bgap + tw0 - (badge && !lines.length ? padX * 2 - 8 : 0)), h = Math.max(lines.length * lh + padY * 2, bd + 16);
    return cardSpr(w, h, { r: Math.min(12, h / 2), fill: PAL.surface, left: badge ? null : PAL.accent, leftW: 6, draw: (g) => {
      let x = badge ? (lines.length ? padX - 6 : 8) : padX + 4;
      if (badge) { g.fillStyle = PAL.accent; g.beginPath(); g.arc(x + bd / 2, h / 2, bd / 2, 0, M.TAU); g.fill(); setF(g, F.uiB, 22); g.fillStyle = PAL.accInk; const nw = g.measureText(String(i + 1)).width; g.fillText(String(i + 1), x + bd / 2 - nw / 2, h / 2 + 8); x += bd + bgap; }
      setF(g, fnt, size); g.fillStyle = PAL.ink; lines.forEach((l, k) => g.fillText(l, x, padY + k * lh + lh / 2 + size * 0.36)); g.letterSpacing = '0px';
    } });
  }
  function placeLabel(sp, R, V, capR, gap) {
    const inV = 18, w = sp.w, h = sp.h;
    const fitX = (x) => cl(x, V.x + inV, V.x + V.w - inV - w);
    const cands = [
      [R.x, R.y + R.h + gap], [R.x, R.y - gap - h], [R.x + R.w + gap, R.y], [R.x - gap - w, R.y],
      [R.x + R.w - w, R.y + R.h + gap], [R.x + R.w - w, R.y - gap - h], [R.x + R.w + gap, R.y + R.h - h], [R.x - gap - w, R.y + R.h - h],
      [R.x + 14, R.y + 14],
    ];
    let best = null, bestScore = Infinity;
    cands.forEach(([x, y], k) => {
      const side = k === 2 || k === 3 || k === 6 || k === 7; if (!side) x = fitX(x);
      const out = Math.max(0, V.x + inV - x) + Math.max(0, x + w - (V.x + V.w - inV)) + Math.max(0, V.y + inV - y) * 2 + Math.max(0, y + h - (V.y + V.h - inV)) * 2;
      const ov = (r) => r ? Math.max(0, Math.min(x + w, r.x + r.w) - Math.max(x, r.x)) * Math.max(0, Math.min(y + h, r.y + r.h) - Math.max(y, r.y)) : 0;
      const score = out * 50 + ov(capR) * 0.05 + ov(R) * 0.2 + k * 2;
      if (score < bestScore) { bestScore = score; best = { x: Math.round(x), y: Math.round(y), sp, k }; }
    });
    if (best) { best.x = Math.round(cl(best.x, V.x + inV, V.x + V.w - inV - w)); best.y = Math.round(cl(best.y, V.y + inV, V.y + V.h - inV - h)); }
    return best;
  }
  function drawCallout(g, f, R, a, i, V) {
    const st = f.style, rr = 10;
    g.save(); g.globalAlpha = a; g.lineJoin = 'round';
    const ring = (inf, lw, color) => { M.rr(g, R.x - inf, R.y - inf, R.w + inf * 2, R.h + inf * 2, rr + inf * 0.5); g.strokeStyle = color; g.lineWidth = lw; g.stroke(); };
    if (st === 'box' || st === 'arrow') { ring(7, 9, 'rgba(0,0,0,0.22)'); ring(7, 4, PAL.accent); }
    else if (st === 'spotlight') { ring(8, 2.5, 'rgba(255,255,255,0.9)'); }
    else if (st === 'blur') { ring(6, 7, 'rgba(0,0,0,0.18)'); ring(6, 3, PAL.accent); }
    else if (st === 'badge') {
      g.setLineDash([10, 8]); ring(7, 3, PAL.accent); g.setLineDash([]);
      const bx = R.x - 7, by = R.y - 7, rad = 24, s = 0.6 + 0.4 * cl(a * 1.3);
      g.beginPath(); g.arc(bx, by, (rad + 4) * s, 0, M.TAU); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fill();
      g.beginPath(); g.arc(bx, by, rad * s, 0, M.TAU); g.fillStyle = PAL.accent; g.fill();
      setF(g, F.uiB, 26 * s); g.fillStyle = PAL.accInk; const nw = g.measureText(String(i + 1)).width; g.fillText(String(i + 1), bx - nw / 2, by + 9 * s);
      g.letterSpacing = '0px';
    }
    g.restore();
  }
  function drawArrow(g, lab, R, a) {
    const lx = lab.x + lab.sp.w / 2, ly = lab.y + lab.sp.h / 2, cx = R.x + R.w / 2, cy = R.y + R.h / 2;
    // start at the label edge, end just outside the region edge
    const edge = (rx, ry, rw, rh, px, py, pad) => { const ox = rx + rw / 2, oy = ry + rh / 2, dx = px - ox, dy = py - oy; const k = Math.min((rw / 2 + pad) / Math.max(1e-6, Math.abs(dx)), (rh / 2 + pad) / Math.max(1e-6, Math.abs(dy))); return [ox + dx * k, oy + dy * k]; };
    const [sx, sy] = edge(lab.x, lab.y, lab.sp.w, lab.sp.h, cx, cy, 8), [ex, ey] = edge(R.x, R.y, R.w, R.h, lx, ly, 18);
    const mx = (sx + ex) / 2, my = (sy + ey) / 2, nx = -(ey - sy), ny = ex - sx, nl = Math.hypot(nx, ny) || 1, bend = 0.18;
    const qx = mx + nx / nl * Math.hypot(ex - sx, ey - sy) * bend, qy = my + ny / nl * Math.hypot(ex - sx, ey - sy) * bend;
    const u = cl(a * 1.2);
    const p01 = [lerp(sx, qx, u), lerp(sy, qy, u)], p12 = [lerp(qx, ex, u), lerp(qy, ey, u)], pe = [lerp(p01[0], p12[0], u), lerp(p01[1], p12[1], u)];
    g.lineCap = 'round';
    for (const [lw, col] of [[9, 'rgba(0,0,0,0.22)'], [5, PAL.accent]]) {
      g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(p01[0], p01[1], pe[0], pe[1]); g.strokeStyle = col; g.lineWidth = lw; g.stroke();
    }
    if (u >= 1) { const ang = Math.atan2(ey - qy, ex - qx); arrowHead(g, ex, ey, ang, 22, PAL.accent); }
  }
  function arrowHead(g, x, y, ang, size, color) {
    g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(2, 0); g.lineTo(-size, -size * 0.55); g.lineTo(-size * 0.72, 0); g.lineTo(-size, size * 0.55); g.closePath(); g.fillStyle = color; g.fill(); g.restore();
  }

  // ---------- scene builders ----------
  const B = {};
  const HERO_W = 1040;
  function chapterNo(s) { const chs = TL.chapters || []; let k = chs.findIndex((c) => c.title === (s.chapter || s.title)); if (k < 0) k = chs.filter((c) => c.t <= s.t0 + 0.01).length - 1; return k >= 0 ? k + 1 : null; }
  function heroIcon(L, s, x, y, at, pal) {
    if (pal === CPAL) { const ic = s.icon && iconSpr(s.icon, 92); if (!ic) return 0;   // theme-tinted icons sit on a surface tile on the inverted card
      add(L, cardSpr(128, 128, { r: Math.min(28, TH.radius * 1.6), fill: PAL.surface, stroke: false, draw: (g) => g.drawImage(ic.c, 18 - ic.pad, 18 - ic.pad) }), x, y, at, 'pop'); return 128 + 32; }
    const ic = s.icon && iconSpr(s.icon, 128); if (ic) { add(L, ic, x, y, at, 'pop'); return 128 + 32; } return 0;
  }

  B.title = (L, s) => {
    L.bg = 'hero';
    const maxW = TH.texture.motif === 'rules' ? 1160 : HERO_W;
    const title = s.title || TL.title || '', sub = s.subtitle ?? (s === SC[0] ? TL.subtitle : '');
    const k = s.kicker ? kickerSpr(s.kicker, PAL, 26) : null;
    const ic = s.icon && ICONS.get(s.icon) && ICONS.get(s.icon).ok ? 160 : 0;
    const S = sub ? fit(sub, F.body, [40, 38, 36, 34], Math.min(maxW, 1000), 3) : null, slh = S ? Math.round(S.size * 1.35) : 0;
    let T, lh, hTot;
    for (const mx of range(112, 64, -4)) {
      T = fit(title, F.display, range(mx, 64, -4), maxW, 3); lh = Math.round(T.size * 1.06);
      hTot = ic + (k ? k.h + 30 : 0) + T.lines.length * lh + (S ? 30 + S.lines.length * slh : 0);
      if (hTot <= YB - TOP - 20) break;
    }
    let y = Math.round(TOP + (YB - TOP - hTot) / 2 - 10), at = s.t0 + 0.15;
    if (ic) y += heroIcon(L, s, MX, y, at, PAL);
    if (k) {
      const barW = 56; add(L, { c: (() => { const c = mk(barW, 6); const g = c.getContext('2d'); g.fillStyle = PAL.accent; g.fillRect(0, 0, barW, 6); return c; })(), w: barW, h: 6, pad: 0 }, MX, y + k.h / 2 - 3, at, 'wipe');
      add(L, k, MX + barW + 20, y, at + 0.1, 'fade'); y += k.h + 30;
    }
    T.lines.forEach((ln, i) => add(L, textSpr([ln], F.display, T.size, lh, PAL.ink), MX, y + i * lh, at + 0.2 + i * 0.09, 'mask'));
    y += T.lines.length * lh;
    if (S) add(L, textSpr(S.lines, F.body, S.size, slh, PAL.mute), MX, y + 30, at + 0.55 + T.lines.length * 0.06, 'rise');
  };

  B.chapter = (L, s) => {
    L.bg = 'chapter'; L.pal = CPAL; const pal = CPAL;
    const no = chapterNo(s), at = s.t0 + 0.15;
    const T = fit(s.title || s.chapter || '', F.display, range(104, 64, -4), 1300, 2), lh = Math.round(T.size * 1.06);
    const S = s.subtitle ? fit(s.subtitle, F.body, [38, 36, 34], 1100, 2) : null, slh = S ? Math.round(S.size * 1.35) : 0;
    const ic = s.icon && ICONS.get(s.icon) && ICONS.get(s.icon).ok ? 160 : 0;
    const numS = no ? textSpr([String(no).padStart(2, '0')], F.num, 150, 150, pal.acc, { tracking: -0.03 }) : null;
    const k = s.kicker ? kickerSpr(s.kicker, pal, 26) : null;
    const hTot = Math.max(ic, numS ? 150 + 34 : 0) + (k ? k.h + 18 : 0) + T.lines.length * lh + (S ? 26 + S.lines.length * slh : 0);
    let y = Math.round(TOP + (YB - TOP - hTot) / 2);
    let x = MX;
    if (ic) { heroIcon(L, s, x, y + (numS ? 11 : 0), at, pal); if (numS) x += 128 + 44; }
    if (numS) add(L, numS, x, y, at, 'mask');
    if (ic || numS) y += Math.max(ic ? 140 : 0, numS ? 150 : 0) + 34;
    const rule = { c: (() => { const c = mk(CW, 3); const g = c.getContext('2d'); g.fillStyle = pal.line; g.fillRect(0, 0, CW, 3); g.fillStyle = pal.ink; g.fillRect(0, 0, 120, 3); return c; })(), w: CW, h: 3, pad: 0 };
    add(L, rule, MX, y - 18, at + 0.1, 'wipe');
    if (k) { add(L, k, MX, y + 6, at + 0.2, 'fade'); y += k.h + 18; }
    T.lines.forEach((ln, i) => add(L, textSpr([ln], F.display, T.size, lh, pal.ink), MX, y + 6 + i * lh, at + 0.25 + i * 0.08, 'mask'));
    y += T.lines.length * lh + 6;
    if (S) add(L, textSpr(S.lines, F.body, S.size, slh, pal.mute), MX, y + 26, at + 0.55, 'rise');
  };

  function bulletList(L, s, list, x, y, maxW, yMax, o = {}) {
    const n = list.length; if (!n) return y;
    const hasSub = list.some((b) => b.sub), hasIcon = list.some((b) => b.icon && ICONS.get(b.icon) && ICONS.get(b.icon).ok);
    const sizes = o.sizes || range(46, 32);
    const indent = hasIcon ? 70 : 60;
    let lay = null;
    for (const cols of n >= 5 && !o.oneCol ? [1, 2] : [1]) {
      const colW = cols === 1 ? maxW : (maxW - 80) / 2, per = Math.ceil(n / cols);
      for (const ts of sizes) {
        const ss = Math.round(ts * 0.72), lh = Math.round(ts * 1.24), slh = Math.round(ss * 1.32), gap = Math.round(ts * (hasSub ? 0.78 : 0.62));
        const rows = list.map((b) => { const tl = wrap(b.text || '', F.strong.family === F.body.family && TH.name !== 'paper' ? F.body : F.body, ts, colW - indent); const sl = b.sub ? wrap(b.sub, F.body, ss, colW - indent) : []; return { tl, sl, h: tl.length * lh + (sl.length ? 6 + sl.length * slh : 0) }; });
        let ok = true, colH = [];
        for (let c = 0; c < cols; c++) { const r = rows.slice(c * per, (c + 1) * per); const hh = r.reduce((a, b) => a + b.h, 0) + gap * Math.max(0, r.length - 1); colH.push(hh); if (hh > yMax - y) ok = false; }
        if (rows.some((r) => r.tl.length > 3)) ok = false;
        if (ok) { lay = { cols, colW, per, ts, ss, lh, slh, gap, rows }; break; }
      }
      if (lay) break;
    }
    if (!lay) { const ts = sizes[sizes.length - 1], ss = Math.round(ts * 0.72); lay = { cols: n >= 5 ? 2 : 1, colW: n >= 5 ? (maxW - 80) / 2 : maxW, per: n >= 5 ? Math.ceil(n / 2) : n, ts, ss, lh: Math.round(ts * 1.2), slh: Math.round(ss * 1.25), gap: Math.round(ts * 0.4), rows: null }; lay.rows = list.map((b) => ({ tl: wrap(b.text || '', F.body, ts, lay.colW - indent).slice(0, 3), sl: b.sub ? wrap(b.sub, F.body, ss, lay.colW - indent).slice(0, 2) : [], h: 0 })); lay.rows.forEach((r) => { r.h = r.tl.length * lay.lh + (r.sl.length ? 6 + r.sl.length * lay.slh : 0); }); }
    const bodyF = TH.name === 'paper' ? F.body : F.body;
    let cy = y, col = 0, maxBottom = y; const lastT = [];
    list.forEach((b, i) => {
      const c = Math.floor(i / lay.per); if (c !== col) { col = c; cy = y; }
      const bx = x + c * (lay.colW + 80), r = lay.rows[i];
      const at = atOr(b.t, s.t0 + 0.7 + i * 0.55, s); lastT.push(at);
      const ic = b.icon ? iconSpr(b.icon, 44) : null;
      if (ic) add(L, ic, bx, cy + (lay.lh - 44) / 2, at, 'pop');
      else { const mkS = markerSpr(b.mark || '', Math.round(lay.ts * 0.78), L.pal); add(L, mkS, bx + (b.mark ? 0 : -4), cy + (lay.lh - mkS.h) / 2, at, 'pop'); }
      add(L, textSpr(r.tl, bodyF, lay.ts, lay.lh, L.pal.ink), bx + indent, cy, at + 0.04, 'rise');
      if (r.sl.length) add(L, textSpr(r.sl, F.body, lay.ss, lay.slh, L.pal.mute), bx + indent, cy + r.tl.length * lay.lh + 6, at + 0.14, 'rise');
      cy += r.h + lay.gap; maxBottom = Math.max(maxBottom, cy - lay.gap);
    });
    return maxBottom;
  }

  B.bullets = (L, s) => {
    const by = header(L, s, MX, TOP, Math.min(CW, 1500)) + 52;
    bulletList(L, s, s.bullets || [], MX, by, Math.min(CW, 1440), YB, { sizes: range(54, 32) });
  };

  B.image = (L, s) => {
    // header row; meta (credit) right-aligned in it so it never meets the captions
    const im = s.image || {};
    const credit = im.credit ? fit(im.credit, F.uiM, [22], 460, 1) : null;
    const hdr = { ...s, subtitle: null };
    const area0 = { x: MX, y: 0, w: CW, h: 0 };
    // provisional header to measure height
    const kH = s.kicker ? 46 : (credit ? 0 : 0), tr = s.title ? fit(s.title, F.display, range(52, 40), CW, 1) : null;
    const hH = kH + (tr ? Math.round(tr.size * 1.1) : 0);
    const ay = TOP + (hH ? hH + 26 : 0);
    const area = { x: MX, y: ay, w: CW, h: (CAPS ? CAP.top0 - 14 : H - 150) - ay };  // stop above the caption band so captions never cover the image
    const L2 = { items: [] };
    const g = imageBlock(L2, s, area, { capTopY: 0 });
    // rebuild with caption-top position just inside the frame top
    L.items = [];
    const geo = imageBlock(L, s, area, { capTopY: g.V.y + 16 });
    L.capTopY = geo.V.y + 16;
    const hx = geo.frame.x, hw = geo.frame.w;
    let y = TOP;
    const k = s.kicker ? kickerSpr(s.kicker, PAL) : null;
    if (k) add(L, k, hx, y, s.t0 + 0.12, 'fade');
    if (credit) { const cr = fit(im.credit, F.uiM, [22], Math.max(200, hw - (k ? k.w + 40 : 0)), 1), cs = textSpr(cr.lines, F.uiM, 22, k ? k.h : 30, PAL.mute); add(L, cs, hx + hw - cs.w, k ? y : geo.frame.y - 38, s.t0 + 0.5, 'fade'); }
    if (k) y += k.h + 14;
    if (tr) { const t = fit(s.title, F.display, range(52, 40), hw, 1); add(L, textSpr(t.lines, F.display, t.size, Math.round(t.size * 1.1), PAL.ink), hx, y, s.t0 + 0.18, 'mask'); }
    void hdr; void area0;
  };

  B.split = (L, s) => {
    const side = s.image_side === 'left' ? 'left' : 'right', gap = 80;
    const imgW = Math.round(CW * 0.56), txtW = CW - imgW - gap;
    const ix = side === 'left' ? MX : MX + txtW + gap, tx = side === 'left' ? MX + imgW + gap : MX;
    const im = s.image || {}, meta = im.credit || (im.generated && im.kind !== 'vector');
    const area = { x: ix, y: TOP, w: imgW, h: YB - TOP - (im.credit ? 40 : 0) };
    const geo = imageBlock(L, s, area, { alignX: side === 'left' ? 'left' : 'right', capTopY: TOP });
    if (im.credit) { const c = fit(im.credit, F.uiM, [22], geo.frame.w, 1); add(L, textSpr(c.lines, F.uiM, 22, 30, PAL.mute), geo.frame.x, geo.frame.y + geo.frame.h + 14, s.t0 + 0.5, 'fade'); }
    void meta;
    const n0 = L.items.length;
    const by = header(L, s, tx, TOP + 10, txtW, { sizes: range(60, 44), maxLines: 3, subSizes: [30, 28] }) + 40;
    const bottom = (s.bullets || []).length ? bulletList(L, s, s.bullets || [], tx, by, txtW, YB, { sizes: range(40, 28), oneCol: true }) : by - 40;
    const mid = geo.frame.y + geo.frame.h / 2, dy = Math.round(Math.max(0, Math.min(mid - (TOP + 10 + bottom) / 2, YB - bottom)));
    for (let k = n0; k < L.items.length; k++) L.items[k].y += dy;
  };

  B.stats = (L, s) => {
    const list = (s.stats || []).slice(0, 4), n = Math.max(1, list.length);
    const by = header(L, s, MX, TOP, Math.min(CW, 1500)) + 50;
    const gap = 32, cw = Math.floor((CW - gap * (n - 1)) / n), pad = 40;
    const hasIcon = list.some((st) => st.icon && ICONS.get(st.icon) && ICONS.get(st.icon).ok);
    // one value size for the row (largest that fits every card), labels share a size too
    let vs = Math.min(150, n === 1 ? 180 : n === 2 ? 150 : n === 3 ? 128 : 104);
    for (const st of list) { while (vs > 56 && tw(String(st.value), F.num, vs) > cw - pad * 2) vs -= 4; }
    const ls = n >= 4 ? 30 : 32, llh = Math.round(ls * 1.3);
    const labs = list.map((st) => wrap(st.label || '', F.body, ls, cw - pad * 2).slice(0, 3));
    const maxL = Math.max(1, ...labs.map((l) => l.length));
    const iconH = hasIcon ? 64 + 22 : 0;
    const ch = Math.min(YB - by, pad + iconH + Math.round(vs * 1.0) + 26 + maxL * llh + (list.some((st) => st.delta) ? 26 + 46 : 0) + pad);
    const cy = by + Math.max(0, Math.round((YB - by - ch) / 2 * 0.6));
    list.forEach((st, i) => {
      const x = MX + i * (cw + gap), at = atOr(st.t, s.t0 + 0.6 + i * 0.5, s);
      const card = cardSpr(cw, ch, { top: i === 0 || n === 1 ? PAL.accent : null, topH: 6 });
      add(L, card, x, cy, at, 'rise');
      let y = cy + pad;
      if (st.icon) { const ic = iconSpr(st.icon, 64); if (ic) add(L, ic, x + pad, y, at + 0.1, 'pop'); }
      if (hasIcon) y += iconH;
      const pv = parseVal(st.value), vY = y + Math.round(vs * 0.82), vx = x + pad, sv = String(st.value);
      if (pv) addFn(L, at, (g, t) => {
        const A = anim(t - at, 'rise'); if (!A) return; const u = E.outExpo(cl((t - at - 0.1) / 1.5));
        g.globalAlpha = A.a; txt(g, u >= 1 ? sv : fmtVal(pv, pv.num * u), vx, vY + A.dy, F.num, vs, PAL.ink, 'left', F.num.tracking); g.globalAlpha = 1;
      });
      else add(L, textSpr([sv], F.num, vs, Math.round(vs * 1.0), PAL.ink), vx, y, at, 'rise');
      y += Math.round(vs * 1.0) + 26;
      add(L, textSpr(labs[i], F.body, ls, llh, PAL.mute), x + pad, y, at + 0.2, 'rise');
      y += maxL * llh + 26;
      if (st.delta) {
        const d = String(st.delta), neg = /^[\-−↓▼]/.test(d), col = PAL.acc, f = F.uiB, sz = 26; // direction only: the spec gives no polarity, so no good/bad colour
        const w = tw(d, f, sz) + 32 + 22, chip = cardSpr(w, 46, { r: 23, fill: alpha(col, TH.dark ? 0.16 : 0.10), shadow: false, stroke: false, draw: (g) => {
          g.fillStyle = col; g.beginPath(); const ax = 18, ay = 23; if (neg) { g.moveTo(ax - 7, ay - 4); g.lineTo(ax + 7, ay - 4); g.lineTo(ax, ay + 6); } else { g.moveTo(ax - 7, ay + 4); g.lineTo(ax + 7, ay + 4); g.lineTo(ax, ay - 6); } g.fill();
          setF(g, f, sz); g.fillStyle = col; g.fillText(d.replace(/^[↑↓▲▼]\s*/, ''), 34, 23 + sz * 0.36); g.letterSpacing = '0px';
        } });
        add(L, chip, x + pad, cy + ch - pad - 46, at + 1.2, 'fade');
      }
    });
  };

  B.chart = (L, s) => {
    const C = s.chart || { kind: 'bar', rows: [] }, rows = (C.rows || []).filter((r) => Array.isArray(r) && isFinite(r[1]));
    const by = header(L, s, MX, TOP, Math.min(CW, 1500)) + 40;
    const box = { x: MX, y: by, w: CW, h: YB - by }, at = atOr(C.t, s.t0 + 0.7, s);
    add(L, cardSpr(box.w, box.h, {}), box.x, box.y, s.t0 + 0.35, 'fade');
    const pad = 40, unit = C.unit || '', pct = /^(%|x|×|pp)$/i.test(unit.trim());
    const fmt = (v) => fmtNum(v) + (pct ? unit.trim() : '');
    const topH = unit && !pct ? 40 : 14, botH = C.source ? 44 : 0;
    const ink = PAL.ink, mute = PAL.mute;
    const hl = C.highlight != null ? String(C.highlight) : null;
    const colFor = (r) => (hl == null ? PAL.accent : String(r[0]) === hl ? PAL.accent : TH.chartBase);
    if (unit && !pct) add(L, textSpr([unit], F.uiM, 24, 30, mute), box.x + pad, box.y + pad - 12, s.t0 + 0.5, 'fade');
    if (C.source) { const sr = fit('Source: ' + C.source, F.uiM, [22], box.w - pad * 2, 1); add(L, textSpr(sr.lines, F.uiM, 22, 30, mute), box.x + pad, box.y + box.h - pad - 22, s.t0 + 0.6, 'fade'); }
    const vals = rows.map((r) => +r[1]), n = rows.length || 1;
    const vmin = Math.min(0, ...vals), vmax = Math.max(0, ...vals);
    const kind = C.kind || 'bar';
    let lo = vmin, hi = vmax;
    if (kind === 'line' && vals.length) { const mn = Math.min(...vals); if (mn > 0 && mn > 0.55 * Math.max(...vals)) lo = mn - (Math.max(...vals) - mn) * 0.25; }
    const ns = nice(lo, hi || 1, 4); lo = ns.lo; hi = ns.hi;
    if (kind === 'hbar') {
      const labW = Math.min(box.w * 0.32, Math.max(...rows.map((r) => tw(String(r[0]), F.uiM, 26)), 60));
      const px = box.x + pad + labW + 24, pw = box.w - pad * 2 - labW - 24 - 120, py = box.y + pad + topH, ph = box.h - pad * 2 - topH - botH;
      const rh = ph / n, bh = Math.min(rh * 0.62, 48), lsz = rh < 36 ? 20 : rh < 46 ? 22 : 26;
      const X = (v) => px + (v - lo) / (hi - lo) * pw;
      addFn(L, s.t0 + 0.4, (g, t) => {
        const A = anim(t - (s.t0 + 0.4), 'fade'); if (!A) return; g.globalAlpha = A.a;
        for (let v = lo; v <= hi + 1e-9; v += ns.step) { g.fillStyle = PAL.line; g.fillRect(Math.round(X(v)), py, 1, ph); }
        g.fillStyle = mute; g.fillRect(Math.round(X(0)) - 1, py, 2, ph);
        rows.forEach((r, i) => { const cy = py + rh * i + rh / 2; const lab = ellipsize(String(r[0]), F.uiM, lsz, labW); txt(g, lab, px - 24, cy + lsz * 0.36, String(r[0]) === hl ? F.uiB : F.uiM, lsz, String(r[0]) === hl ? ink : mute, 'right'); });
        g.globalAlpha = 1;
      });
      addFn(L, at, (g, t) => {
        rows.forEach((r, i) => {
          const lt = t - at - i * 0.06; if (lt < 0) return; const u = E.outQuint(cl(lt / 0.9)), v = +r[1];
          const cy = py + rh * i + rh / 2, x0 = X(0), x1 = X(v * u);
          g.fillStyle = colFor(r); M.rr(g, Math.min(x0, x1), cy - bh / 2, Math.max(1, Math.abs(x1 - x0)), bh, Math.min(6, bh / 3)); g.fill();
          const la = cl((lt - 0.5) / 0.3); if (la > 0) { g.globalAlpha = la; txt(g, fmt(v), (v >= 0 ? X(v) + 14 : X(v) - 14), cy + 9, String(r[0]) === hl ? F.uiB : F.uiM, 26, ink, v >= 0 ? 'left' : 'right'); g.globalAlpha = 1; }
        });
      });
      return;
    }
    // vertical: bar / line
    const axW = Math.max(...range(lo, hi, ns.step).map((v) => tw(fmt(v), F.uiM, 22))) + 18;
    const px = box.x + pad + axW, pw = box.w - pad * 2 - axW, py = box.y + pad + topH + 30, ph = box.h - pad * 2 - topH - 30 - botH - 54;
    const slot = pw / n, Y = (v) => py + ph - (v - lo) / (hi - lo) * ph;
    // category labels: shrink, then wrap to two lines
    let csz = 26; while (csz > 18 && rows.some((r) => tw(String(r[0]), F.uiM, csz) > slot - 10)) csz -= 2;
    const clines = rows.map((r) => { const w = wrap(String(r[0]), F.uiM, csz, slot - 8); return w.length > 2 ? [w[0], ellipsize(w.slice(1).join(' '), F.uiM, csz, slot - 8)] : w; });
    addFn(L, s.t0 + 0.4, (g, t) => {
      const A = anim(t - (s.t0 + 0.4), 'fade'); if (!A) return; g.globalAlpha = A.a;
      for (let v = lo; v <= hi + 1e-9; v += ns.step) { const y = Math.round(Y(v)); g.fillStyle = Math.abs(v) < 1e-9 ? mute : PAL.line; g.fillRect(px, y, pw, Math.abs(v) < 1e-9 ? 2 : 1); txt(g, fmt(v), px - 18, y + 8, F.uiM, 22, mute, 'right'); }
      rows.forEach((r, i) => clines[i].forEach((ln, k) => txt(g, ln, px + slot * (i + 0.5), py + ph + 34 + k * (csz + 4), String(r[0]) === hl ? F.uiB : F.uiM, csz, String(r[0]) === hl ? ink : mute, 'center')));
      g.globalAlpha = 1;
    });
    if (kind === 'line') {
      const pts = rows.map((r, i) => [px + slot * (i + 0.5), Y(+r[1])]);
      const segL = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segL.push(d); tot += d; }
      const showAll = n <= 8;
      addFn(L, at, (g, t) => {
        const lt = t - at; if (lt < 0) return; const u = E.inOutCubic(cl(lt / 1.6)), len = tot * u;
        // reached point index + partial
        let acc = 0, k = 0, end = pts[0];
        for (k = 0; k < segL.length; k++) { if (acc + segL[k] >= len) { const f = (len - acc) / (segL[k] || 1); end = [lerp(pts[k][0], pts[k + 1][0], f), lerp(pts[k][1], pts[k + 1][1], f)]; break; } acc += segL[k]; }
        if (k >= segL.length) { k = segL.length; end = pts[pts.length - 1]; }
        // area
        g.save(); g.beginPath(); g.moveTo(pts[0][0], Y(Math.max(lo, 0))); for (let i = 0; i <= k; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineTo(end[0], end[1]); g.lineTo(end[0], Y(Math.max(lo, 0))); g.closePath();
        g.fillStyle = alpha(PAL.accent, TH.dark ? 0.12 : 0.08); g.fill();
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= k; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineTo(end[0], end[1]);
        g.strokeStyle = PAL.accent; g.lineWidth = 5; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); g.restore();
        pts.forEach((p, i) => {
          const reach = (i === 0 ? 0 : segL.slice(0, i).reduce((a, b) => a + b, 0)) / (tot || 1);
          const la = (u - reach) / 0.06; if (la < 0) return; const isH = hl != null && String(rows[i][0]) === hl;
          const r = isH ? 11 : 7, sp = M.sp(la * 0.06 * 1.0, 'snappy');
          g.beginPath(); g.arc(p[0], p[1], r * cl(sp), 0, M.TAU); g.fillStyle = isH ? PAL.accent : PAL.surface; g.fill(); g.strokeStyle = PAL.accent; g.lineWidth = 4; g.stroke();
          if (showAll || isH || i === pts.length - 1 || i === 0) { g.globalAlpha = cl(la / 4); txt(g, fmt(+rows[i][1]), p[0], p[1] - 22, isH ? F.uiB : F.uiM, isH ? 28 : 24, isH ? ink : mute, 'center'); g.globalAlpha = 1; }
        });
      });
      return;
    }
    const bw = Math.min(slot * 0.62, 150);
    addFn(L, at, (g, t) => {
      rows.forEach((r, i) => {
        const lt = t - at - i * 0.07; if (lt < 0) return; const u = E.outQuint(cl(lt / 0.9)), v = +r[1];
        const cx = px + slot * (i + 0.5), y0 = Y(0), y1 = Y(v * u);
        g.fillStyle = colFor(r); g.beginPath(); g.roundRect(cx - bw / 2, Math.min(y0, y1), bw, Math.max(1, Math.abs(y1 - y0)), v >= 0 ? [6, 6, 0, 0] : [0, 0, 6, 6]); g.fill();
        const la = cl((lt - 0.55) / 0.3); if (la > 0) { const isH = String(r[0]) === hl; g.globalAlpha = la; txt(g, fmt(v), cx, v >= 0 ? Y(v) - 14 : Y(v) + 32, isH ? F.uiB : F.uiM, bw < 60 ? 22 : 28, ink, 'center'); g.globalAlpha = 1; }
      });
    });
  };
  function nice(lo, hi, ticks) {
    const span = hi - lo || 1, raw = span / ticks, mag = 10 ** Math.floor(Math.log10(raw)), nr = raw / mag;
    const step = (nr <= 1 ? 1 : nr <= 2 ? 2 : nr <= 2.5 ? 2.5 : nr <= 5 ? 5 : 10) * mag;
    return { lo: Math.floor(lo / step + 1e-9) * step, hi: Math.ceil(hi / step - 1e-9) * step, step };
  }

  B.quote = (L, s) => {
    const qd = s.quote || { text: s.title || '' }, at = s.t0 + 0.25;
    const maxW = 1380, Tq = fit(qd.text.replace(/^["“]|["”]$/g, '') + '”', F.quote, range(84, 40), maxW, 5);
    const lh = Math.round(Tq.size * 1.24);
    const by = qd.by ? 70 : 0, k = s.kicker ? kickerSpr(s.kicker, PAL) : null;
    const hTot = (k ? k.h + 34 : 0) + Tq.lines.length * lh + by;
    let y = Math.round(TOP + (YB - TOP - hTot) / 2), x = MX + 120;
    if (k) { add(L, k, x, y, s.t0 + 0.1, 'fade'); y += k.h + 34; }
    const mark = textSpr(['“'], { family: F.display.family, weight: F.display.weight }, 260, 260, alpha(PAL.accent, TH.dark ? 0.9 : 1));
    add(L, mark, MX - 14, y - 52, s.t0 + 0.12, 'fade');
    Tq.lines.forEach((ln, i) => add(L, textSpr([ln], F.quote, Tq.size, lh, PAL.ink), x, y + i * lh, at + i * 0.1, 'mask'));
    y += Tq.lines.length * lh;
    if (qd.by) {
      const rule = { c: (() => { const c = mk(48, 3); const g = c.getContext('2d'); g.fillStyle = PAL.accent; g.fillRect(0, 0, 48, 3); return c; })(), w: 48, h: 3, pad: 0 };
      const t2 = at + Tq.lines.length * 0.1 + 0.35; add(L, rule, x, y + 44, t2, 'wipe');
      add(L, textSpr(fit(qd.by, F.ui, [30, 28], maxW - 70, 1).lines, F.ui, 30, 40, PAL.mute), x + 66, y + 26, t2 + 0.1, 'fade');
    }
  };

  B.steps = (L, s) => {
    const list = (s.steps || []).slice(0, 6), n = list.length; if (!n) return;
    const by = header(L, s, MX, TOP, Math.min(CW, 1500)) + 56;
    const ats = list.map((st, i) => atOr(st.t, s.t0 + 0.8 + i * 0.9, s));
    const D = 64, pal = PAL;
    const numSpr = (i, state) => cardSpr(D, D, { r: D / 2, shadow: false, stroke: state === 'ghost' ? pal.line : false, lw: 2,
      fill: state === 'on' ? pal.accent : state === 'past' ? alpha(pal.accent, TH.dark ? 0.2 : 0.12) : pal.bg,
      draw: (g) => { const t = String(i + 1); setF(g, F.uiB, 28); g.fillStyle = state === 'on' ? pal.accInk : state === 'past' ? pal.acc : pal.mute; const w = g.measureText(t).width; g.fillText(t, D / 2 - w / 2, D / 2 + 10); g.letterSpacing = '0px'; } });
    const sprs = list.map((_, i) => ({ ghost: numSpr(i, 'ghost'), past: numSpr(i, 'past'), on: numSpr(i, 'on') }));
    const hasIcon = list.some((st) => st.icon && ICONS.get(st.icon) && ICONS.get(st.icon).ok);
    const pos = [];
    if (n <= 4) {
      const gap = 48, cw = (CW - gap * (n - 1)) / n;
      let ts = 44; const xs = 32; let ok = false;
      while (!ok && ts >= 28) { ok = list.every((st) => wrap(st.title, F.display, ts, cw - (hasIcon ? 56 : 0)).length <= 2 && (!st.text || wrap(st.text, F.body, xs, cw - 10).length <= 4)); if (!ok) ts -= 2; }
      list.forEach((st, i) => pos.push({ x: MX + i * (cw + gap), y: by, w: cw, ts, xs, dir: 'h' }));
    } else {
      const gap = 80, cw = (CW - gap) / 2, per = Math.ceil(n / 2), rh = (YB - by) / per;
      list.forEach((st, i) => pos.push({ x: MX + Math.floor(i / per) * (cw + gap), y: by + (i % per) * rh, w: cw, ts: 32, xs: 26, dir: 'v', rh }));
    }
    // connectors
    for (let i = 0; i + 1 < n; i++) {
      const a = pos[i], b = pos[i + 1]; if (a.dir === 'v' && a.x !== b.x) continue;
      const seg = a.dir === 'h' ? { x: a.x + D + 14, y: a.y + D / 2 - 1.5, w: b.x - a.x - D - 28, h: 3 } : { x: a.x + D / 2 - 1.5, y: a.y + D + 12, w: 3, h: b.y - a.y - D - 24 };
      const t1 = ats[i + 1];
      addFn(L, s.t0 + 0.3, (g, t) => {
        const A = anim(t - (s.t0 + 0.3), 'fade'); if (!A) return;
        g.globalAlpha = A.a; g.fillStyle = PAL.line; g.fillRect(seg.x, seg.y, seg.w, seg.h);
        const u = E.outExpo(cl((t - t1 + 0.1) / 0.6)); g.fillStyle = PAL.accent;
        if (u > 0) { if (a.dir === 'h') g.fillRect(seg.x, seg.y, seg.w * u, seg.h); else g.fillRect(seg.x, seg.y, seg.w, seg.h * u); }
        g.globalAlpha = 1;
      });
    }
    list.forEach((st, i) => {
      const p = pos[i], at = ats[i], next = i + 1 < n ? ats[i + 1] : Infinity;
      addFn(L, s.t0 + 0.3 + i * 0.05, (g, t) => {
        const A0 = anim(t - (s.t0 + 0.3 + i * 0.05), 'fade'); if (!A0) return;
        if (t < at) { drawSpr(g, sprs[i].ghost, p.x, p.y, A0); return; }
        const A = anim(t - at, 'pop'), on = t < next;
        if (on) drawSpr(g, sprs[i].on, p.x, p.y, A);
        else { const u = cl((t - next) / 0.3); drawSpr(g, sprs[i].on, p.x, p.y, DONE, 1 - u); drawSpr(g, sprs[i].past, p.x, p.y, DONE, u); }
        if (on && t - at < 0.9) { const u = (t - at) / 0.9; g.save(); g.globalAlpha = (1 - u) * 0.5; g.strokeStyle = PAL.accent; g.lineWidth = 3; g.beginPath(); g.arc(p.x + D / 2, p.y + D / 2, D / 2 + 4 + u * 18, 0, M.TAU); g.stroke(); g.restore(); }
      });
      const ic = st.icon ? iconSpr(st.icon, 44) : null;
      if (p.dir === 'h') {
        let ty = p.y + D + 30, tx = p.x;
        if (ic) { add(L, ic, tx, ty + (Math.round(p.ts * 1.15) - 44) / 2, at + 0.05, 'pop'); tx += 56; }
        const tl = wrap(st.title, F.display, p.ts, p.w - (ic ? 56 : 0)).slice(0, 2), tlh = Math.round(p.ts * 1.15);
        add(L, textSpr(tl, F.display, p.ts, tlh, PAL.ink), tx, ty, at + 0.08, 'rise'); ty += tl.length * tlh + 12;
        if (st.text) add(L, textSpr(wrap(st.text, F.body, p.xs, p.w - 10).slice(0, 4), F.body, p.xs, Math.round(p.xs * 1.35), PAL.mute), p.x, ty, at + 0.18, 'rise');
      } else {
        let tx = p.x + D + 28; const ty = p.y + 4;
        if (ic) { add(L, ic, tx, ty + 2, at + 0.05, 'pop'); tx += 56; }
        const tl = wrap(st.title, F.display, p.ts, p.w - (tx - p.x)).slice(0, 1);
        add(L, textSpr(tl, F.display, p.ts, Math.round(p.ts * 1.2), PAL.ink), tx, ty, at + 0.08, 'rise');
        if (st.text) add(L, textSpr(wrap(st.text, F.body, p.xs, p.w - D - 28).slice(0, Math.max(1, Math.floor((p.rh - p.ts * 1.2 - 24) / (p.xs * 1.32)))), F.body, p.xs, Math.round(p.xs * 1.32), PAL.mute), p.x + D + 28, ty + Math.round(p.ts * 1.2) + 6, at + 0.18, 'rise');
      }
    });
  };

  B.compare = (L, s) => {
    const C = s.compare || {}, by = header(L, s, MX, TOP, Math.min(CW, 1500)) + 48, gap = 96;
    const cw = (CW - gap) / 2, chH = YB - by;
    const lt = C.left || {}, rt = C.right || {};
    const tAt = atOr(C.t, null, s);
    const side = (col, k) => {
      const x = MX + k * (cw + gap), items = col.items || [], pad = 44;
      const at0 = k === 0 ? s.t0 + 0.5 : (tAt ?? s.t0 + 0.9 + (lt.items || []).length * 0.35);
      const T = fit(col.title || '', F.display, [44, 40, 36], cw - pad * 2, 2), tlh = Math.round(T.size * 1.12);
      let is = 34; let rows;
      for (; is >= 26; is -= 2) { rows = items.map((it) => wrap(it, F.body, is, cw - pad * 2 - 52)); const hh = rows.reduce((a, r) => a + r.length * Math.round(is * 1.3) + Math.round(is * 0.62), 0); if (pad * 2 + T.lines.length * tlh + 30 + hh <= chH) break; }
      add(L, cardSpr(cw, chH, { top: k === 1 ? PAL.accent : null, topH: 6, stroke: k === 1 && !TH.dark ? alpha(PAL.accent, 0.35) : undefined }), x, by, at0, 'rise');
      let y = by + pad + (k === 1 ? 4 : 0);
      add(L, textSpr(T.lines, F.display, T.size, tlh, PAL.ink), x + pad, y, at0 + 0.1, 'rise'); y += T.lines.length * tlh + 30;
      const ilh = Math.round(is * 1.3);
      items.forEach((it, i) => {
        const at = at0 + 0.3 + i * 0.3, r = rows[i];
        const mk2 = k === 1 ? markerSpr('check', Math.round(is * 0.95), { ...PAL, good: PAL.accent }) : markerSpr('dash', Math.round(is * 0.8), { ...PAL, accent: PAL.mute });
        if (k === 0) { const c = mk(Math.round(is * 0.8) + 8, Math.round(is * 0.8) + 8), g = c.getContext('2d'); g.fillStyle = PAL.mute; g.fillRect(c.width / 2 - is * 0.26, c.height / 2 - 1.5, is * 0.52, 3); add(L, { c, w: c.width, h: c.height, pad: 0 }, x + pad - 2, y + (ilh - c.height) / 2, at, 'pop'); }
        else add(L, mk2, x + pad - 4, y + (ilh - mk2.h) / 2, at, 'pop');
        add(L, textSpr(r, F.body, is, ilh, PAL.ink), x + pad + 52, y, at + 0.04, 'rise');
        y += r.length * ilh + Math.round(is * 0.62);
      });
      return at0;
    };
    side(lt, 0); const ra = side(rt, 1);
    // the arrow between the columns
    const ax = MX + cw + gap / 2, ay = by + chH / 2, D = 64;
    add(L, cardSpr(D, D, { r: D / 2, fill: PAL.surface, draw: (g) => { g.strokeStyle = PAL.acc; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(20, 32); g.lineTo(44, 32); g.moveTo(34, 22); g.lineTo(44, 32); g.lineTo(34, 42); g.stroke(); } }), ax - D / 2, ay - D / 2, ra - 0.05, 'pop');
  };

  B.diagram = (L, s) => {
    const Dg = s.diagram || {}, nodes = (Dg.nodes || []).slice(0, 8), n = nodes.length; if (!n) return;
    const layout = Dg.layout || 'flow';
    const by = header(L, s, MX, TOP, Math.min(CW, 1500)) + 44, zh = YB - by;
    const idx = new Map(nodes.map((nd, i) => [nd.id, i]));
    const ats = nodes.map((nd, i) => atOr(nd.t, s.t0 + 0.7 + i * 0.6, s));
    const hasIcon = (nd) => nd.icon && ICONS.get(nd.icon) && ICONS.get(nd.icon).ok;
    // node size
    let nw, cols = n, rowsN = 1;
    if (layout === 'flow') { if (n > 5) { cols = Math.ceil(n / 2); rowsN = 2; } nw = Math.min(360, (CW - (cols - 1) * 76) / cols); }
    else if (layout === 'cycle') nw = n <= 4 ? 340 : n <= 6 ? 300 : 270;
    else nw = n <= 5 ? 320 : 280;
    const ls = nw < 280 ? 30 : 34, ss = nw < 280 ? 24 : 26;
    const meas = nodes.map((nd) => { const iw = hasIcon(nd) ? 56 : 0; const ll = wrap(nd.label, F.strong, ls, nw - 48 - iw).slice(0, 2); const sl = nd.sub ? wrap(nd.sub, F.body, ss, nw - 48 - iw).slice(0, 2) : []; return { ll, sl, iw, h: 36 * 2 + ll.length * Math.round(ls * 1.2) + (sl.length ? 6 + sl.length * Math.round(ss * 1.3) : 0) }; });
    const nh = Math.max(...meas.map((m) => m.h), nodes.some(hasIcon) ? 120 : 0, layout === 'flow' ? 150 : 0);
    const rects = [];
    const cx0 = W / 2, cy0 = by + zh / 2;
    if (layout === 'flow') {
      const gapX = cols > 1 ? (CW - cols * nw) / (cols - 1) : 0, rowGap = Math.min(110, zh - rowsN * nh);
      const totalH = rowsN * nh + (rowsN - 1) * rowGap, y0 = by + (zh - totalH) / 2;
      nodes.forEach((nd, i) => { const r = Math.floor(i / cols), c0 = i % cols, c = r % 2 === 1 ? cols - 1 - c0 : c0; const rowCount = r === rowsN - 1 ? n - r * cols : cols;
        const offs = cols > 1 && rowCount < cols && r % 2 === 0 ? 0 : 0; rects.push({ x: MX + c * (nw + gapX) + offs, y: y0 + r * (nh + rowGap), w: nw, h: nh, row: r, col: c }); });
    } else {
      const ring = layout === 'hub' ? nodes.slice(1) : nodes, m = ring.length;
      const ry = Math.max(40, zh / 2 - nh / 2), clear = layout === 'hub' ? (nw + 20 + nw) / 2 + 70 : 0;
      const rx = Math.min(CW / 2 - nw / 2, Math.max(nw * 1.15, ry * (layout === 'hub' ? 2.6 : 2.1), clear / (m % 2 === 0 ? Math.SQRT1_2 : 1)));
      const a0 = -Math.PI / 2 + (layout === 'hub' && m % 2 === 0 ? Math.PI / m : 0);
      if (layout === 'hub') rects.push({ x: cx0 - nw / 2 - 10, y: cy0 - nh / 2 - 6, w: nw + 20, h: nh + 12, hub: true });
      ring.forEach((nd, i) => { const a = a0 + i * M.TAU / m; rects.push({ x: cx0 + Math.cos(a) * rx - nw / 2, y: cy0 + Math.sin(a) * ry - nh / 2, w: nw, h: nh, a }); });
    }
    rects.forEach((r) => { r.x = Math.round(r.x); r.y = Math.round(r.y); });
    // edges
    const edges = (Dg.edges || []).map((e) => ({ a: idx.get(e[0]), b: idx.get(e[1]), label: e[2] })).filter((e) => e.a != null && e.b != null && e.a !== e.b);
    const ctr = (r) => [r.x + r.w / 2, r.y + r.h / 2];
    const edgePt = (r, px, py, pad) => { const [ox, oy] = ctr(r), dx = px - ox, dy = py - oy; const k = Math.min((r.w / 2 + pad) / Math.max(1e-6, Math.abs(dx)), (r.h / 2 + pad) / Math.max(1e-6, Math.abs(dy))); return [ox + dx * k, oy + dy * k]; };
    edges.forEach((e) => {
      const A = rects[e.a], Bb = rects[e.b], [ax, ay] = ctr(A), [bx, byy] = ctr(Bb);
      let q;
      if (layout === 'cycle') { const mx = (ax + bx) / 2, my = (ay + byy) / 2; q = [mx + (mx - cx0) * 0.22, my + (my - cy0) * 0.35]; }
      else if (layout === 'flow' && !(A.row === Bb.row && Math.abs(A.col - Bb.col) === 1) && !(A.col === Bb.col && Math.abs(A.row - Bb.row) === 1)) { const mx = (ax + bx) / 2, below = A.row === Bb.row && A.row === rowsN - 1 && rowsN > 1; q = below ? [mx, Math.max(A.y + A.h, Bb.y + Bb.h) + 150] : [mx, Math.min(A.y, Bb.y) - 150]; }
      else q = [(ax + bx) / 2, (ay + byy) / 2];
      const p0 = edgePt(A, q[0], q[1], 10), p2 = edgePt(Bb, q[0], q[1], 14);
      if (q[0] === (ax + bx) / 2 && q[1] === (ay + byy) / 2) q = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
      e.p0 = p0; e.q = q; e.p2 = p2; e.at = Math.max(ats[e.a], ats[e.b]) + 0.3;
      if (e.label) {
        const sz = 22, f = F.uiM, w = tw(e.label, f, sz) + 24;
        e.lab = cardSpr(w, 36, { r: 18, fill: PAL.bg, shadow: false, stroke: PAL.line, draw: (g) => { setF(g, f, sz); g.fillStyle = PAL.mute; g.fillText(e.label, 12, 18 + sz * 0.36); g.letterSpacing = '0px'; } });
        const mxp = 0.25 * p0[0] + 0.5 * q[0] + 0.25 * p2[0], myp = 0.25 * p0[1] + 0.5 * q[1] + 0.25 * p2[1];
        e.lx = Math.round(mxp - e.lab.w / 2); const gapW = Math.abs(p2[0] - p0[0]), flat = Math.abs(p2[1] - p0[1]) < 4; e.ly = Math.round(myp - 18 + (myp < Math.min(p0[1], p2[1]) - 20 ? -26 : myp > Math.max(p0[1], p2[1]) + 20 ? 26 : (flat ? -26 : 0)));
        if (flat && e.lab.w > gapW - 8) e.ly = Math.round(Math.min(A.y, Bb.y) - 52); // too wide for the gap: lift it above the nodes
      }
    });
    const ecol = TH.dark ? alpha(PAL.ink, 0.5) : alpha(PAL.ink, 0.55);
    addFn(L, s.t0, (g, t) => {
      for (const e of edges) {
        const lt = t - e.at; if (lt < 0) continue; const u = E.inOutCubic(cl(lt / 0.55));
        const p01 = [lerp(e.p0[0], e.q[0], u), lerp(e.p0[1], e.q[1], u)], p12 = [lerp(e.q[0], e.p2[0], u), lerp(e.q[1], e.p2[1], u)], pe = [lerp(p01[0], p12[0], u), lerp(p01[1], p12[1], u)];
        g.beginPath(); g.moveTo(e.p0[0], e.p0[1]); g.quadraticCurveTo(p01[0], p01[1], pe[0], pe[1]); g.strokeStyle = ecol; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
        if (u > 0.98) { const ang = Math.atan2(e.p2[1] - e.q[1], e.p2[0] - e.q[0]); arrowHead(g, e.p2[0], e.p2[1], ang, 18, ecol); }
        if (e.lab) drawSpr(g, e.lab, e.lx, e.ly, anim(lt - 0.45, 'fade'));
      }
    });
    nodes.forEach((nd, i) => {
      const r = rects[i], m = meas[i], at = ats[i], hub = r.hub;
      const fill = hub ? PAL.accent : PAL.surface, ink = hub ? PAL.accInk : PAL.ink, sub = hub ? alpha(PAL.accInk, 0.82) : PAL.mute;
      const base = cardSpr(r.w, r.h, { fill, draw: (g, w, h) => {
        let x = 24; const contentH = m.ll.length * Math.round(ls * 1.2) + (m.sl.length ? 6 + m.sl.length * Math.round(ss * 1.3) : 0);
        let y = (h - contentH) / 2;
        if (m.iw) { const ic = ICONS.get(nd.icon); const sz = 44; g.drawImage(ic.img, x, h / 2 - sz / 2, sz, sz); x += m.iw; }
        const center = !m.iw;
        setF(g, F.strong, ls); g.fillStyle = ink;
        m.ll.forEach((l, k) => { const lw = g.measureText(l).width; g.fillText(l, center ? (w - lw) / 2 : x, y + k * Math.round(ls * 1.2) + Math.round(ls * 1.2) / 2 + ls * 0.36); });
        y += m.ll.length * Math.round(ls * 1.2) + 6;
        setF(g, F.body, ss); g.fillStyle = sub;
        m.sl.forEach((l, k) => { const lw = g.measureText(l).width; g.fillText(l, center ? (w - lw) / 2 : x, y + k * Math.round(ss * 1.3) + Math.round(ss * 1.3) / 2 + ss * 0.36); });
        g.letterSpacing = '0px';
      } });
      const ring = hub ? null : cardSpr(r.w, r.h, { fill: 'rgba(0,0,0,0)', shadow: false, stroke: PAL.accent, lw: 3 });
      const nextAt = Math.min(...ats.filter((x) => x > at), Infinity);
      addFn(L, at, (g, t) => {
        const A = anim(t - at, 'scale'); if (!A) return; drawSpr(g, base, r.x, r.y, A);
        if (ring) { const on = cl((t - at) / 0.3) * (1 - cl((t - nextAt) / 0.3)); if (on > 0) drawSpr(g, ring, r.x, r.y, A, on); }
      });
    });
  };

  B.code = (L, s) => {
    const C = s.code || { text: '' }, by = header(L, s, MX, TOP, Math.min(CW, 1500)) + 40;
    const box = { x: MX, y: by, w: CW, h: YB - by }, K = TH.code, bar = 46;
    const lines = String(C.text || '').replace(/\t/g, '  ').split('\n');
    while (lines.length > 1 && !lines[lines.length - 1].trim()) lines.pop();
    const maxChars = Math.max(...lines.map((l) => l.length), 10), gut = String(lines.length).length * 0.62 + 2.2;
    let size = 36; const availH = box.h - bar - 44;
    while (size > 18 && (lines.length * size * 1.5 > availH || (maxChars + gut) * size * 0.61 > box.w - 64)) size -= 1;
    const lh = Math.round(size * 1.5), vis = Math.min(lines.length, Math.floor(availH / lh));
    const hl = new Set((C.highlight || []).map(Number)), hasHl = hl.size > 0;
    const hlAt = s.t0 + 1.1;
    add(L, cardSpr(box.w, box.h, { fill: K.bg, stroke: TH.dark ? 'rgba(255,255,255,0.08)' : false, draw: (g, w) => {
      g.save(); M.rr(g, 0, 0, w, box.h, TH.radius); g.clip(); g.fillStyle = K.bar; g.fillRect(0, 0, w, bar); g.restore();
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(24 + k * 20, bar / 2, 5.5, 0, M.TAU); g.fillStyle = alpha(K.ink, 0.22); g.fill(); }
      if (C.lang) { setF(g, F.mono, 22); g.fillStyle = K.mute; const lw = g.measureText(C.lang).width; g.fillText(C.lang, w - 24 - lw, bar / 2 + 8); g.letterSpacing = '0px'; }
    } }), box.x, box.y, s.t0 + 0.3, 'rise');
    const x0 = box.x + 32, y0 = box.y + bar + 22, gw = Math.ceil(String(lines.length).length * size * 0.62) + 28;
    const codeSpr = (dim) => {
      const c = mk(box.w - 40, vis * lh + 10), g = c.getContext('2d');
      for (let i = 0; i < vis; i++) {
        const y = i * lh + lh / 2 + size * 0.36;
        setF(g, F.mono, size); g.fillStyle = K.mute; const no = String(i + 1); g.fillText(no, gw - 28 - g.measureText(no).width, y);
        let x = gw; for (const [tok, col] of tokenize(lines[i], C.lang)) { setF(g, col === 'kw' ? F.monoB : F.mono, size); g.fillStyle = dim ? alpha(K[col] || K.ink, 0.62) : (K[col] || K.ink); g.fillText(tok, x, y); x += g.measureText(tok).width; }
      }
      g.letterSpacing = '0px'; return { c, w: c.width, h: vis * lh, pad: 0 };
    };
    const full = codeSpr(false), dim = hasHl ? codeSpr(true) : null;
    addFn(L, s.t0 + 0.45, (g, t) => {
      const A = anim(t - (s.t0 + 0.45), 'fade'); if (!A) return;
      const h = hasHl ? E.outCubic(cl((t - hlAt) / 0.5)) : 0;
      if (h > 0) for (const ln of hl) { if (ln < 1 || ln > vis) continue; const y = y0 + (ln - 1) * lh; g.globalAlpha = h * A.a; g.fillStyle = alpha(K.kw, 0.14); g.fillRect(box.x + 1, y, box.w - 2, lh); g.fillStyle = K.kw; g.fillRect(box.x + 1, y, 5, lh); }
      g.globalAlpha = A.a * (1 - h); g.drawImage(full.c, x0, y0); g.globalAlpha = 1;
      if (h > 0) { g.globalAlpha = A.a * h; g.drawImage(dim.c, x0, y0); g.save(); g.beginPath(); for (const ln of hl) if (ln >= 1 && ln <= vis) g.rect(x0, y0 + (ln - 1) * lh, full.w, lh); g.clip(); g.drawImage(full.c, x0, y0); g.restore(); g.globalAlpha = 1; }
      if (vis < lines.length) { const gy = y0 + vis * lh - 60, gr = g.createLinearGradient(0, gy, 0, gy + 60); gr.addColorStop(0, alpha(K.bg, 0)); gr.addColorStop(1, K.bg); g.fillStyle = gr; g.fillRect(box.x + 1, gy, box.w - 2, 60); }
    });
  };
  const KW = /^(const|let|var|function|return|if|else|for|while|import|from|export|default|class|new|def|async|await|try|catch|throw|in|of|and|or|not|is|None|True|False|true|false|null|undefined|SELECT|FROM|WHERE|JOIN|ON|GROUP|BY|ORDER|INSERT|UPDATE|DELETE|INTO|VALUES|AS|AND|OR|LIMIT|curl|echo|pip|npm|yield|lambda|with|elif|print|type|interface)$/;
  function tokenize(line, lang) {
    const out = []; const re = /(\/\/.*$|#.*$|--.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`)|(\b\d[\d_.]*\b)|([A-Za-z_$][\w$-]*)|(\s+)|(.)/g; let m;
    const hashCom = !/^(js|javascript|ts|typescript|json|css|html)$/i.test(lang || ''), dashCom = /sql/i.test(lang || '');
    while ((m = re.exec(line))) {
      if (m[1]) { if ((m[1][0] === '#' && !hashCom) || (m[1][0] === '-' && !dashCom)) { out.push([m[1][0], 'ink']); re.lastIndex = m.index + 1; continue; } out.push([m[1], 'com']); }
      else if (m[2]) out.push([m[2], 'str']); else if (m[3]) out.push([m[3], 'num']);
      else if (m[4]) out.push([m[4], KW.test(m[4]) ? 'kw' : line[re.lastIndex] === '(' ? 'fn' : 'ink']);
      else out.push([m[0], 'ink']);
    }
    return out;
  }

  B.cta = (L, s) => {
    L.bg = 'hero';
    const C = s.cta || {}, maxW = TH.texture.motif === 'rules' ? 1160 : HERO_W, at = s.t0 + 0.15;
    const D = C.detail ? fit(C.detail, F.body, [38, 36, 34], Math.min(maxW, 1000), 3) : null, dlh = D ? Math.round(D.size * 1.38) : 0;
    const k = s.kicker ? kickerSpr(s.kicker, PAL, 26) : null;
    const lk = C.link ? fit(C.link, F.ui, [34, 30, 28], maxW - 120, 1) : null;
    const ic = s.icon && ICONS.get(s.icon) && ICONS.get(s.icon).ok ? 160 : 0;
    let T, lh, hTot;
    for (const mx of range(96, 56, -4)) {
      T = fit(C.text || s.title || '', F.display, range(mx, 56, -4), maxW, 3); lh = Math.round(T.size * 1.08);
      hTot = ic + (k ? k.h + 28 : 0) + T.lines.length * lh + (D ? 28 + D.lines.length * dlh : 0) + (lk ? 48 + 76 : 0);
      if (hTot <= YB - TOP - 10) break;
    }
    let y = Math.round(TOP + (YB - TOP - hTot) / 2);
    if (ic) y += heroIcon(L, s, MX, y, at, PAL);
    if (k) { add(L, k, MX, y, at, 'fade'); y += k.h + 28; }
    T.lines.forEach((ln, i) => add(L, textSpr([ln], F.display, T.size, lh, PAL.ink), MX, y + i * lh, at + 0.12 + i * 0.08, 'mask'));
    y += T.lines.length * lh;
    if (D) { add(L, textSpr(D.lines, F.body, D.size, dlh, PAL.mute), MX, y + 28, at + 0.5, 'rise'); y += 28 + D.lines.length * dlh; }
    if (lk) {
      const sz = lk.size, w = Math.ceil(tw(lk.lines[0], F.ui, sz)) + 44 + 52, h = 76;
      const pill = cardSpr(w, h, { r: h / 2, fill: PAL.accent, shadow: TH.shadow ? undefined : false, stroke: false, draw: (g) => {
        setF(g, F.ui, sz); g.fillStyle = PAL.accInk; g.fillText(lk.lines[0], 30, h / 2 + sz * 0.36); g.letterSpacing = '0px';
        const ax = w - 44; g.strokeStyle = PAL.accInk; g.lineWidth = 3.5; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(ax - 8, h / 2); g.lineTo(ax + 12, h / 2); g.moveTo(ax + 4, h / 2 - 8); g.lineTo(ax + 12, h / 2); g.lineTo(ax + 4, h / 2 + 8); g.stroke();
      } });
      add(L, pill, MX, y + 48, at + 0.8, 'rise');
    }
  };

  // ---------- layout cache (LRU) ----------
  // spoken-cue time inside a scene: exact token match of `phrase` ("word#2" = second occurrence), at or after `after`
  const ntok = (x) => String(x || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9%$]+/g, ' ').trim().split(' ').filter(Boolean);
  function cueAt(s, phrase, fb, after = -1) {
    if (typeof phrase === 'number') return s.t0 + phrase;
    if (!phrase) return fb;
    const m = String(phrase).match(/^(.*?)(?:#(\d+))?$/), want = ntok(m[1]), nth = m[2] ? +m[2] : 1, ws = (s.words || []).map((w) => ntok(w.w).join(''));
    if (!want.length) return fb; let k = 0;
    for (let i = 0; i + want.length <= ws.length; i++) {
      if (want.every((tkn, j) => ws[i + j] === tkn) && s.words[i].s >= after - 0.01) { k++; if (k === nth) return s.words[i].s; }
    }
    return fb;
  }
  const API = { W, H, FPS, DUR, M, E, cl, lerp, TL, SC, TH, PAL, CPAL, F, MX, TOP, CAPS, mk, alpha, hex, mix, setF, tw, wrap, fit, ellipsize, textSpr, cardSpr, iconSpr, anim, drawSpr,
    add, addFn, header, bulletList, imageBlock, kickerSpr, txt, arrowHead, cueAt, B, img: (src) => { const r = IMGS.get(src); return r && r.ok ? r.img : null; }, icon: (src) => { const r = ICONS.get(src); return r && r.ok ? r.img : null; } };
  if (KIT && KIT.scenes) for (const [k, fn] of Object.entries(KIT.scenes)) { const base = B[k]; B[k] = (L, s) => fn(L, s, API, base); }
  const CACHE = new Map();
  function layout(i) {
    if (CACHE.has(i)) { const L = CACHE.get(i); CACHE.delete(i); CACHE.set(i, L); return L; }
    const s = SC[i], L = { s, items: [], bg: 'plain', pal: PAL, capTopY: TOP };
    (B[s.type] || B.bullets)(L, s);
    if (i === 0 && s.t0 <= 0.01) for (const it of L.items) if (it.at < s.t0 + 1.2) it.at -= 1.25; // frame 0 is a finished composition
    if (!L.bgFn && !BG[L.bg]) BG[L.bg] = buildBg(L.bg);
    CACHE.set(i, L); if (CACHE.size > 8) CACHE.delete(CACHE.keys().next().value);
    return L;
  }
  function drawScene(g, i, t) {
    const L = layout(i);
    if (L.bgFn) L.bgFn(g, t, L); else g.drawImage(BG[L.bg], 0, 0);
    // a kit may fit the scene's content into a smaller box (goa-agency keeps it between its top banner and its caption bar)
    const box = KIT && KIT.sceneBox ? KIT.sceneBox(SC[i], API) : null;
    if (box) { g.save(); g.translate(box.ox, box.oy); g.scale(box.k, box.k); }
    for (const it of L.items) {
      if (t < it.at) continue;
      if (it.fn) { g.save(); it.fn(g, t, L); g.restore(); g.globalAlpha = 1; }
      else drawSpr(g, it.sp, it.x, it.y, anim(t - it.at, it.fx), it.alpha ?? 1);
    }
    if (box) g.restore();
  }

  // ---------- captions ----------
  const CHUNKS = [];
  function buildCaptions() {
    SC.forEach((s, si) => {
      const ws = (s.words || []).filter((w) => w && w.w && isFinite(w.s)).slice().sort((a, b) => a.s - b.s);
      let cur = [];
      const len = (arr) => arr.reduce((a, w) => a + w.w.length, 0) + Math.max(0, arr.length - 1);
      const flush = () => { if (cur.length) CHUNKS.push({ si, words: cur }); cur = []; };
      ws.forEach((w, i) => {
        if (cur.length && len(cur) + 1 + w.w.length > CAP.chars * 2) flush();
        cur.push(w);
        const L = len(cur), nx = ws[i + 1], gap = nx ? nx.s - (w.e ?? w.s) : 9;
        if (/[.!?…]["'”’)\]]*$/.test(w.w) && L >= 14) flush();
        else if (gap > 0.6) flush();
        else if (/[,;:—–]["'”’)]*$/.test(w.w) && L >= 48) flush();
      });
      flush();
    });
    CHUNKS.forEach((c, k) => {
      const nx = CHUNKS[k + 1], last = c.words[c.words.length - 1];
      c.t0 = c.words[0].s - 0.06;
      c.t1 = Math.min(nx ? nx.words[0].s - 0.06 : Infinity, (last.e ?? last.s + 0.3) + 0.7);
      c.runStart = !CHUNKS[k - 1] || CHUNKS[k - 1].t1 < c.t0 - 0.05;
      c.runEnd = !nx || c.t1 < nx.words[0].s - 0.06 - 0.05;
      // balanced 1-2 lines
      const words = c.words, total = words.reduce((a, w) => a + w.w.length, 0) + words.length - 1;
      let br = -1;
      if (total > CAP.chars) {
        let best = Infinity, run = 0;
        for (let i = 0; i < words.length - 1; i++) {
          run += words[i].w.length + (i ? 1 : 0); const a = run, b = total - run - 1;
          let sc = Math.max(a, b) + (/[,;:.!?—]$/.test(words[i].w) ? -6 : 0) + (a > CAP.chars || b > CAP.chars ? 40 : 0);
          if (sc < best) { best = sc; br = i; }
        }
      }
      c.lines = br < 0 ? [words] : [words.slice(0, br + 1), words.slice(br + 1)];
    });
  }
  function capLayout(c) {
    if (c.lay) return c.lay;
    let size = CAP.size; const f = F.cap;
    const width = (ln, sz) => tw(ln.map((w) => w.w).join(' '), f, sz);
    while (size > 34 && c.lines.some((ln) => width(ln, size) > CAP.maxW - CAP.padX * 2)) size -= 2;
    const sp = tw(' ', f, size), lh = Math.round(size * 1.26);
    const lines = c.lines.map((ln) => { let x = 0; const ws = ln.map((w) => { const ww = tw(w.w, f, size); const o = { w, x, ww }; x += ww + sp; return o; }); return { ws, w: x - sp }; });
    const pw = Math.ceil(Math.max(...lines.map((l) => l.w)) + CAP.padX * 2), ph = lines.length * lh + CAP.padY * 2;
    return (c.lay = { size, lh, lines, pw, ph });
  }
  let capIdx = 0;
  function drawCaptions(g, t) {
    if (!CAPS || !CHUNKS.length) return;
    // find chunk (monotonic hint, falls back to scan)
    let c = null;
    if (CHUNKS[capIdx] && CHUNKS[capIdx].t0 <= t && t < CHUNKS[capIdx].t1) c = CHUNKS[capIdx];
    else { for (let k = 0; k < CHUNKS.length; k++) if (CHUNKS[k].t0 <= t && t < CHUNKS[k].t1) { c = CHUNKS[k]; capIdx = k; break; } }
    if (!c) return;
    const lay = capLayout(c), L = layout(c.si), cam = L.cam;
    const top = c.top ?? (c.top = !!(cam && cam.capTopAt(c.t0, c.t1)));
    let a = 1; if (c.runStart) a *= E.outCubic(cl((t - c.t0) / 0.16)); if (c.runEnd) a *= 1 - cl((t - (c.t1 - 0.2)) / 0.2);
    if (a <= 0) return;
    const x = Math.round(W / 2 - lay.pw / 2), y = top ? Math.round(L.capTopY) : CAP.bottom - lay.ph, K = TH.caption;
    g.save(); g.globalAlpha = a;
    M.rr(g, x, y, lay.pw, lay.ph, 16); g.fillStyle = K.bg; g.fill();
    if (K.border) { g.strokeStyle = K.border; g.lineWidth = 1; g.stroke(); }
    // current word: last word whose start has passed (until its end + small hold)
    let cur = null;
    for (const ln of lay.lines) for (const o of ln.ws) if (o.w.s <= t) cur = o;
    if (cur && t > (cur.w.e ?? cur.w.s + 0.4) + 0.25) cur = null;
    setF(g, F.cap, lay.size);
    lay.lines.forEach((ln, li) => {
      const lx = x + (lay.pw - ln.w) / 2, ly = y + CAP.padY + li * lay.lh, base = ly + lay.lh / 2 + lay.size * 0.36;
      for (const o of ln.ws) {
        if (o === cur) {
          const ca = E.outCubic(cl((t - o.w.s) / 0.08));
          g.globalAlpha = a * ca; M.rr(g, lx + o.x - 8, ly + 5, o.ww + 16, lay.lh - 8, 8); g.fillStyle = K.chip; g.fill(); g.globalAlpha = a;
          g.fillStyle = ca > 0.5 ? K.solid : K.ink;
        } else g.fillStyle = o.w.s <= t ? K.ink : K.dim;
        g.fillText(o.w.w, lx + o.x, base);
      }
    });
    g.letterSpacing = '0px';
    g.restore();
  }

  // ---------- footer ----------
  const CHAPTER_TICKS = (TL.chapters || []).map((c) => c.t).filter((x) => x > 0 && x < DUR);
  function drawFooter(g, t, i, u) {
    const s = SC[i], prev = SC[i - 1];
    const palOf = (sc) => (sc && sc.type === 'chapter' ? CPAL : PAL);
    const p1 = palOf(s), p0 = prev && u < 1 ? palOf(prev) : p1, k = E.inOutCubic(u);
    const col = (key) => (p0 === p1 ? p1[key] : mix(p0[key], p1[key], k));
    const mute = col('mute'), line = col('line'), acc = col('accent');
    g.save();
    if (PROG) {
      const bw = CW, x = MX;
      g.fillStyle = line; g.fillRect(x, BAR_Y, bw, 3);
      g.fillStyle = acc; g.fillRect(x, BAR_Y, Math.round(bw * cl(t / DUR)), 3);
      g.fillStyle = mute; for (const ct of CHAPTER_TICKS) g.fillRect(Math.round(x + bw * ct / DUR) - 1, BAR_Y - 4, 2, 11);
      const ch = s.chapter || '', idx = s.index != null && s.count ? `${String(s.index).padStart(2, '0')} / ${String(s.count).padStart(2, '0')}` : '';
      let fx = x;
      if (idx) { fx += txt(g, idx, fx, FOOT_Y, F.uiB, 22, col('ink'), 'left', 0.04) + 18; }
      if (ch && s.type !== 'title') txt(g, ellipsize(ch, F.uiM, 22, 760), fx, FOOT_Y, F.uiM, 22, mute, 'left', 0.02);
    }
    if (TL.footer) txt(g, ellipsize(String(TL.footer), F.uiM, 22, 640), MX + CW, FOOT_Y, F.uiM, 22, mute, 'right', 0.02);
    g.restore();
  }

  // ---------- frame ----------
  let BUF = null;
  function sceneAt(t) { let k = 0; for (let i = 0; i < SC.length; i++) { if (SC[i].t0 <= t + 1e-6) k = i; else break; } return k; }
  function draw(g, t) {
    if (!SC.length) { g.fillStyle = PAL.bg; g.fillRect(0, 0, W, H); return; }
    const i = sceneAt(t), s = SC[i], en = s.enter || { type: 'fade', dur: 0.6 }, dur = Math.max(0.05, en.dur ?? 0.6), lt = t - s.t0;
    const ty = en.type || 'fade', inT = i > 0 && ty !== 'cut' && lt < dur;
    const u = inT ? cl(lt / dur) : 1;
    if (!inT) drawScene(g, i, t);
    else if (KIT && KIT.transition && KIT.transition(g, { i, t, u, lt, s, prev: SC[i - 1], type: ty, drawScene }, API)) { /* the kit drew the transition */ }
    else if (ty === 'slide') {
      const p = E.inOutCubic(u);
      g.save(); g.translate(Math.round(-W * 0.28 * p), 0); drawScene(g, i - 1, t); g.restore();
      g.fillStyle = `rgba(0,0,0,${0.18 * p})`; g.fillRect(0, 0, W, H);
      g.save(); g.translate(Math.round(W * (1 - p)), 0);
      const sg = g.createLinearGradient(-40, 0, 0, 0); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.18)'); g.fillStyle = sg; g.fillRect(-40, 0, 40, H);
      g.beginPath(); g.rect(0, 0, W, H); g.clip(); drawScene(g, i, t); g.restore();
    } else if (ty === 'wipe') {
      const p = E.inOutCubic(u), xw = Math.round(W * p);
      drawScene(g, i - 1, t);
      g.save(); g.beginPath(); g.rect(0, 0, xw, H); g.clip(); drawScene(g, i, t); g.restore();
      const pal = s.type === 'chapter' ? CPAL : PAL; g.fillStyle = pal === CPAL ? PAL.accent : PAL.accent; g.globalAlpha = Math.sin(Math.PI * u); g.fillRect(xw - 4, 0, 8, H); g.globalAlpha = 1;
    } else {
      BUF = BUF || mk(W, H); const bg = BUF.getContext('2d');
      bg.setTransform(1, 0, 0, 1, 0, 0); bg.globalAlpha = 1; drawScene(bg, i, t);
      if (ty === 'zoom') {
        const p = E.outQuint(u);
        g.save(); const s0 = 1 + 0.06 * E.inCubic(u); g.translate(W / 2, H / 2); g.scale(s0, s0); g.translate(-W / 2, -H / 2); drawScene(g, i - 1, t); g.restore();
        const s1 = 1.06 - 0.06 * p; g.save(); g.globalAlpha = E.outCubic(cl(u * 1.6)); g.translate(W / 2, H / 2); g.scale(s1, s1); g.drawImage(BUF, -W / 2, -H / 2); g.restore();
      } else { drawScene(g, i - 1, t); g.globalAlpha = M.smooth(u); g.drawImage(BUF, 0, 0); g.globalAlpha = 1; }
    }
    if (KIT && KIT.chrome) KIT.chrome(g, t, i, u, API); else drawFooter(g, t, i, u);
    if (!(KIT && KIT.ownCaptions)) drawCaptions(g, t);   // a kit that draws its own captions sets ownCaptions
    drawMarking(g, s);
  }
  // security marking (TIMELINE.classification, default Unclassified): a small pill top-right on every frame, legible on any ground
  let MARK = null;
  function drawMarking(g, s) {
    if (TL.marking === false || (KIT && KIT.ownMarking)) return;   // a kit that draws the classification itself sets ownMarking
    if (!MARK) {
      const label = String(TL.classification || 'Unclassified').toUpperCase(), size = 20, f = { family: F.mono.family, weight: 600 };
      const w = Math.ceil(tw(label, f, size, 0.12)) + 28, h = 34, c = mk(w, h), gg = c.getContext('2d');
      M.rr(gg, 0, 0, w, h, h / 2); gg.fillStyle = 'rgba(10,16,24,0.62)'; gg.fill();
      setF(gg, f, size, 0.12); gg.fillStyle = '#FFFFFF'; gg.textBaseline = 'middle'; gg.fillText(label, 14, h / 2 + 1); gg.letterSpacing = '0px';
      MARK = c;
    }
    const pos = (s && s.marking_pos) || TL.marking_pos || (KIT && KIT.markingPos) || 'top-right';   // move it off app chrome in full-frame footage
    const x = /left/.test(pos) ? 40 : W - MARK.width - 40, y = /bottom/.test(pos) ? H - MARK.height - 26 : 26;
    g.save(); g.globalAlpha = 1; g.drawImage(MARK, x, y); g.restore();
  }

  // ---------- boot: assets, fonts, then the stage ----------
  const { imgs, icons } = collect();
  if (KIT && KIT.assets) for (const src of KIT.assets(SC, TL) || []) if (src && !imgs.includes(src)) imgs.push(src);
  Promise.all([
    Promise.all(imgs.map((src) => loadImg(src).then((r) => IMGS.set(src, r)))),
    Promise.all(icons.map((src) => loadImg(src).then((r) => { if (r.ok && !r.w) { r.w = 100; r.h = 100; } ICONS.set(src, r); }))),
    Promise.all(FONT_LOADS.map((f) => document.fonts.load(f).catch(() => null))).then(() => document.fonts.ready),
  ]).then(() => {
    buildCaptions();
    BG.plain = buildBg('plain');
    M.stage({ W, H, FPS, DUR, fonts: FONT_LOADS, draw: (g, t) => draw(g, t), audio: TL.audio });
    window.__deck = { theme: TNAME, scenes: SC.length, images: [...IMGS].map(([k, v]) => [k, v.ok]), icons: [...ICONS].map(([k, v]) => [k, v.ok]), chunks: CHUNKS.length };
  });
})();
