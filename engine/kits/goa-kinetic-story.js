/* goa-kinetic-story: the story-briefing scene types (internal / story-briefing kinetic story briefings, family B), added by K.addScenes.
 * Re-created from story-briefing/{day-one/cut3,day-6.1/cut,day-7/cut}/scenes and engine/core.{js,css}, plus the centred number and
 * dot grid of kinetic s08/s12 (read-only study). Every type is a pure function of t.
 *
 * Types (all prefixed "story-" so they never collide with the other goa-kinetic parts):
 *   story-title, story-punch, story-chapter, story-roster, story-groups, story-profiles, story-portraits, story-counter, story-cells,
 *   story-clock, story-stairs, story-checklist, story-status, story-decisions, story-rhythm, story-number, story-end
 * Fields are camelCase. Every element that reveals on a spoken word takes a cue ("phrase", "phrase#2" = 2nd occurrence, or seconds
 * from the scene start); an element without a cue gets an even share of the narration.
 * Chrome (story layout): Alberta signature 96,62 (50 px), the scene label top-right in mono 28 at x 1824, the rail at y 948 that fills
 * within the scene. kit_options.chrome = "explainer" keeps the base kit chrome (label bottom-right, rail at 925) instead.
 * The signature is R.signature (white on dark grounds, solid navy on sky / light / white).
 * Portraits and images are spec assets: "portrait": "<asset id>" (portraits or spot: vectors; every image is cropped as a portrait).
 * Nothing is shortened or dropped silently: ellipses, dropped lines and dropped items add '<scene id>: ...' to window.__kitWarnings.
 */
(function () {
  const K = window.GOA_KINETIC; if (!K) return;
  const R = K.R, C = R.C, E = R.E, cl = R.cl, W = 1920, H = 1080;
  const AMBER = { dark: '#FFD27A', light: '#B26B00', line: '#E8A317' };
  const TRK = 0.12;   // story mono tracking (.12em)

  // ---------- small helpers ----------
  const G0 = document.createElement('canvas').getContext('2d');
  const MET = new Map();
  const met = (font) => { if (!MET.has(font)) { G0.font = font; const m = G0.measureText('Hg'); MET.set(font, { a: m.fontBoundingBoxAscent || 0.88 * parseFloat(font.match(/(\d+)px/)[1]), d: m.fontBoundingBoxDescent || 0.21 * parseFloat(font.match(/(\d+)px/)[1]) }); } return MET.get(font); };
  // CSS box top -> canvas baseline for one line of text (lh in px; omitted = line-height normal)
  const bl = (top, font, lh) => { const m = met(font); return lh ? top + (lh - (m.a + m.d)) / 2 + m.a : top + m.a; };
  const F = (w, sz) => R.font(w, sz), M = (sz) => R.mono(sz);
  const easeQ = (u) => 1 - (1 - u) * (1 - u);              // power1.out
  const io1 = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);   // power1.inOut
  const io2 = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);  // power2.inOut
  const o2 = E.p2o;                                        // power2.out
  const backo = (u) => E.backo(u, 2);
  const fmtNum = (v, dec = 0) => Number(v).toLocaleString('en-CA', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const lines = (g, str, font, maxW, tr = 0) => R.wrap(g, String(str || ''), font, maxW, tr);
  // nothing is shortened or dropped silently: every ellipsis, dropped line or dropped item adds '<scene>: <what>' to window.__kitWarnings
  // (read by the job page and engine/kitcheck.mjs). CUR is the scene being built or drawn (set by ctx() and by the scene's draw fn).
  let CUR = null;
  const sid = (sc) => (sc ? (sc.id || (sc.__idx != null ? 's' + String(sc.__idx + 1).padStart(2, '0') + ' ' : '') + sc.type) : 'story');
  const warn = (msg, sc = CUR) => { const m = sid(sc) + ': ' + msg; try { const w = window.__kitWarnings || []; if (!w.includes(m)) window.__kitWarnings = w.concat([m]); } catch (e) { /* no window */ } };
  const short = (str, n = 48) => { const x = String(str || '').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n - 1) + '…' : x; };
  // keep at most `max` lines; the last kept line carries the rest of the text to an ellipsis (with a warning)
  const capLines = (ls, max, font, maxW, what = 'text') => (ls.length <= max ? ls : [...ls.slice(0, max - 1), ellip(ls.slice(max - 1).join(' '), font, maxW, what + ' (' + ls.length + ' lines, room for ' + max + ')')]);
  // keep at most n items of a list (with a warning naming how many were dropped)
  const capN = (arr, n, what) => { const a = arr || []; if (a.length > n) warn(`${a.length - n} of ${a.length} ${what} dropped (at most ${n})`); return a.slice(0, n); };
  // fit: largest size (hi..lo, step 2) that wraps into maxLines; returns {size, lines}
  const fitLines = (str, weight, hi, lo, maxW, maxLines, tr = 0, quiet = false) => {   // quiet: a probe (the caller tries another fit)
    for (let sz = hi; sz >= lo; sz -= 2) { const ls = lines(G0, str, F(weight, sz), maxW, tr); if (ls.length <= maxLines && ls.every((l) => R.measure(G0, l, F(weight, sz), tr) <= maxW)) return { size: sz, lines: ls, ok: true }; }
    // nothing fits: maxLines lines at the floor size, and the last line carries the rest of the text to an ellipsis (never a silent cut)
    const ls = lines(G0, str, F(weight, lo), maxW, tr), keep = ls.length > maxLines ? [...ls.slice(0, maxLines - 1), ls.slice(maxLines - 1).join(' ') + ' …'] : ls;
    const out = keep.map((l) => ellip(l, F(weight, lo), maxW, null)), cut = ls.length > maxLines || out.some((l, i) => l !== keep[i]);
    if (cut && !quiet) warn(`text shortened with "…" to fit ${maxLines} line${maxLines > 1 ? 's' : ''} at ${lo} px: "${short(str)}"`);
    return { size: lo, lines: out, cut };
  };
  const amber = (gr) => (gr.dark ? AMBER.dark : AMBER.light);
  const onAccent = (gr) => (gr.name === 'sky' ? C.navy : gr.dark ? C.navy : C.white);
  const scaleAt = (g, cx, cy, k) => { if (k === 1) return; g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); };
  const tween = (t, at, dur, ease = (u) => u) => ease(R.prog(t, at, dur));

  // ---------- images: portraits and stills from spec assets ----------
  const GREY = new WeakMap();
  function asset(api, id) {
    if (!id) return null; const a = (api.TL.assets || {})[id] || (typeof id === 'string' && /[./]/.test(id) ? { src: id } : null);
    const im = a && a.src ? api.img(a.src) : null; return im && (im.naturalWidth || im.width) ? im : null;
  }
  function grey(im) {   // greyscale(1) brightness(.6), cached once per image
    if (GREY.has(im)) return GREY.get(im);
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.min(1, 700 / Math.max(iw, ih));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(iw * k)); c.height = Math.max(1, Math.round(ih * k));
    const g = c.getContext('2d'); g.filter = 'grayscale(1) brightness(0.6)'; g.drawImage(im, 0, 0, c.width, c.height); g.filter = 'none';
    GREY.set(im, c); return c;
  }
  // object-fit: cover, object-position 50% posY, inside a rounded box; zoom scales the image about the box centre (CSS transform on the img)
  function cover(g, im, x, y, w, h, r, o = {}) {
    g.save(); R.rr(g, x, y, w, h, r); g.clip();
    if (!im) {   // missing asset: a quiet placeholder with a person outline
      g.fillStyle = o.empty || '#0a2338'; g.fillRect(x, y, w, h);
      const s = Math.min(w, h) * 0.42; R.icon(g, 'person', x + w / 2 - s / 2, y + h * 0.42 - s / 2, s, o.emptyInk || 'rgba(154,215,249,0.55)', 1, Math.max(2, s / 16));
      g.restore(); return;
    }
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, s = Math.max(w / iw, h / ih), dw = iw * s, dh = ih * s;
    const dx = x + (w - dw) * (o.posX ?? 0.5), dy = y + (h - dh) * (o.posY ?? 0.16), z = o.zoom || 1;
    const pvx = x + w * (o.pivotX ?? 0.5), pvy = y + h * (o.pivotY ?? 0.5); g.translate(pvx, pvy); g.scale(z, z); g.translate(-pvx, -pvy);
    g.drawImage(im, dx, dy, dw, dh);
    if (o.greyMix > 0) { g.globalAlpha *= o.greyMix; g.drawImage(grey(im), dx, dy, dw, dh); }
    g.restore();
  }
  // name strip on a portrait: linear-gradient(transparent, rgba(0,20,40,.92)), 800 weight white
  function nameStrip(g, name, x, y, w, h, r, size = 30, padX = 14) {
    if (!name) return; const font = F(800, size), m = met(font), sh = Math.round(size * 1.2 + 18);
    g.save(); R.rr(g, x, y, w, h, r); g.clip();
    const gd = g.createLinearGradient(0, y + h - sh, 0, y + h); gd.addColorStop(0, 'rgba(0,20,40,0)'); gd.addColorStop(1, 'rgba(0,20,40,0.92)');
    g.fillStyle = gd; g.fillRect(x, y + h - sh, w, sh);
    const str = R.measure(g, name, font) > w - padX * 2 ? ellip(name, font, w - padX * 2) : name;
    R.text(g, str, x + padX, y + h - 8 - m.d, font, '#FFFFFF'); g.restore();
  }
  // ellipsize to maxW; `what` names the cut in the warning (null = the caller has already warned)
  const ellip = (str, font, maxW, what = 'text') => { let s = String(str); if (R.measure(G0, s, font) <= maxW) return s; while (s.length > 1 && R.measure(G0, s + '…', font) > maxW) s = s.slice(0, -1);
    if (what !== null) warn(`${what} shortened with "…" to ${s.trimEnd().length} of ${String(str).length} characters: "${short(str)}"`); return s.trimEnd() + '…'; };

  // ellipsize tracked (and uppercase) text such as mono tags, measured as drawn
  const ellipT = (str, font, tr, upper, maxW, what = 'text') => { let x = String(str); if (R.measure(G0, x, font, tr, upper) <= maxW) return x; while (x.length > 1 && R.measure(G0, x + '…', font, tr, upper) > maxW) x = x.slice(0, -1);
    warn(`${what} shortened with "…" to ${x.trimEnd().length} of ${String(str).length} characters: "${short(str)}"`); return x.trimEnd() + '…'; };

  // ---------- per-scene context: ground, cue times (frame 0 finished), headline, story chrome ----------
  function ctx(L, s, api, dflt) {
    const gr = R.setGround(L, s, dflt); s.__ground = gr; CUR = s; if (s.__idx == null) s.__idx = api.SC.indexOf(s);
    const first = api.SC[0] === s && s.t0 <= 0.01;
    // the engine shifts the first scene's early items so frame 0 is a finished composition; do the same for our own times
    const at = (x) => (first && x < s.t0 + 1.2 ? x - 1.25 : x);
    const cue = (c, fb) => at(R.cue(s, c, Math.min(fb, s.t1 - 0.9)));   // an element without a cue never lands after the scene
    const spread = (items, key = 'cue', pad, end) => R.spread(s, items, key, pad, end).map(at);
    const vEnd = s.voice ? s.voice.t1 : s.t1 - 0.6;
    const X = { gr, s, api, at, cue, spread, vEnd, T0: s.t0, T1: s.t1, first, fns: [] };
    X.draw = (fn) => X.fns.push(fn);
    // h1: 800, -.02em, line-height 1.1, top 140, 100 px fitted down to 72 on one line, else two lines at 72; revealed with a line mask
    X.headline = (text, c, o = {}) => {
      if (!text) { X.contentTop = o.top0 || 290; return 0; }
      const max = o.size || 100, maxW = o.maxW || 1680; let sz = max;
      while (sz > 72 && R.measure(G0, text, F(800, sz), -0.02) > maxW) sz -= 2;
      const ls = R.measure(G0, text, F(800, sz), -0.02) > maxW ? lines(G0, text, F(800, sz), maxW, -0.02) : [text];
      const top = o.top ?? 140, lh = sz * 1.1, t0 = cue(c, s.t0 + 0.2);
      X.contentTop = (o.top0 || 290) + (ls.length - 1) * lh;
      X.draw((g, t) => ls.forEach((ln, k) => { const y = bl(top + k * lh, F(800, sz), lh); R.reveal(g, t, t0 + k * 0.08, 120, y, sz, (g) => R.text(g, ln, 120, y, F(800, sz), o.color || gr.ink, { tracking: -0.02 })); }));
      return t0;
    };
    X.finish = () => {
      const fns = X.fns;
      api.addFn(L, s.t0 - 3, (g, t) => { CUR = s; for (const fn of fns) { g.save(); fn(g, t); g.restore(); } });
      // story chrome replaces the base chrome for this scene
      if ((R.opt().chrome || 'story') !== 'story') return;
      if (s.__label === undefined) s.__label = s.label || ''; s.label = null; s.rail = false;
      if (s.__sig === undefined) s.__sig = s.signature; s.signature = false;
      const showSig = R.opt().signature !== false && s.__sig !== false && !X.noChrome, label = X.noChrome ? '' : s.__label;
      api.addFn(L, s.t0 - 3, (g, t) => {
        if (X.noChrome) return;
        if (showSig) R.signature(g, api, gr, 96, 62, 50);
        if (label) R.text(g, label, 1824, bl(70, M(28)), M(28), gr.soft, { align: 'right', upper: true, tracking: TRK });
        const p = cl((t - s.t0) / Math.max(0.1, s.t1 - s.t0));
        g.save(); g.globalAlpha = 0.85; g.fillStyle = C.stone; g.fillRect(96, 948, 1728, 5); g.globalAlpha = 1; g.fillStyle = gr.accent; g.fillRect(96, 948, 1728 * p, 5); g.restore();
      });
    };
    return X;
  }
  // a pill / tag box with text centred vertically; returns width
  function tag(g, str, x, y, o) {
    const font = o.font, w = R.measure(g, str, font, o.tracking || 0, o.upper) + o.padX * 2, h = o.h, m = met(font);
    const xx = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
    R.rr(g, xx, y, w, h, o.r ?? 8);
    if (o.fill) { g.fillStyle = o.fill; g.fill(); }
    if (o.stroke) { g.lineWidth = o.lw || 2; g.strokeStyle = o.stroke; if (o.dash) g.setLineDash(o.dash); g.stroke(); g.setLineDash([]); }
    R.text(g, str, xx + o.padX, y + h / 2 + (m.a - m.d) / 2, font, o.color, { upper: o.upper, tracking: o.tracking || 0 });
    return w;
  }
  // count-up values (core.js count(): n steps, ease-out quad, stacked spans): the value shown at time t
  function countAt(t, at, dur, a, b, n = 14) { if (t < at) return a; const i = Math.min(n, Math.floor(((t - at) / Math.max(0.01, dur)) * n)); return Math.round(a + (b - a) * (1 - (1 - i / n) ** 2)); }
  const decimals = (v) => { const m = String(v).match(/\.(\d+)/); return m ? m[1].length : 0; };
  function countAtF(t, at, dur, a, b, n = 14) { const d = decimals(b); if (!d) return countAt(t, at, dur, a, b, n); if (t < at) return a; const i = Math.min(n, Math.floor(((t - at) / Math.max(0.01, dur)) * n)); const k = 10 ** d; return Math.round((a + (b - a) * (1 - (1 - i / n) ** 2)) * k) / k; }

  // a count that starts at `at` with a wanted duration ends by `lim` (the voice end / scene end - .3 s): the duration shrinks, and a
  // window that is too short (< .25 s) shows the final value at once (dur 0)
  const clampDur = (at, dur, lim) => { const room = lim - at; return room >= 0.25 ? Math.min(dur, room) : 0; };
  const S = {};

  // =====================================================================================================================
  // story-title: mono date 40 accent at top 290, title 150/900 -.03em at top 360 (line reveal), sub 48 soft at top 560 (width 1500),
  // a dashed "Proposed" tag (mono 34, 2 px dashed accent, radius 8) at top 720 that pops on its cue; the title drifts to 1.03.
  S['story-title'] = (L, s, api) => {
    const X = ctx(L, s, api, 'navy'), { gr } = X;
    const title = s.title || s.headline || '', date = s.date || s.eyebrow || '', sub = s.sub || s.subtitle || '';
    let tsz = 150; while (tsz > 104 && R.measure(G0, title, F(900, tsz), -0.03) > 1688) tsz -= 2;
    const tl = R.measure(G0, title, F(900, tsz), -0.03) > 1688 ? lines(G0, title, F(900, tsz), 1688, -0.03) : [title];
    const tlh = tsz * 1.05, extra = (tl.length - 1) * tlh;
    const subL = capLines(lines(G0, sub, F(500, 48), 1500), 3, F(500, 48), 1500, 'sub'), subTop = 560 + extra;
    const tagTop = Math.max(720 + extra, subTop + subL.length * 60 + 40);
    const tDate = X.at(s.t0 + 0.2), tTitle = X.cue(s.titleCue, s.t0 + 0.3), tSub = X.cue(s.subCue, tTitle + 0.6), tTag = X.cue(s.tagCue, tSub + 0.8);
    X.draw((g, t) => {
      if (date) R.rise(g, t, tDate, (g) => R.text(g, date, 124, bl(290, M(40)), M(40), gr.accent, { upper: true, tracking: TRK }));
      g.save(); scaleAt(g, 116, 360 + tlh / 2, 1 + 0.03 * tween(t, X.at(s.t0 + 1), 12));
      tl.forEach((ln, k) => { const y = bl(360 + k * tlh, F(900, tsz), tlh); R.reveal(g, t, tTitle + k * 0.08, 116, y, tsz, (g) => R.text(g, ln, 116, y, F(900, tsz), gr.ink, { tracking: -0.03 })); });
      g.restore();
      subL.forEach((ln, k) => R.rise(g, t, tSub + k * 0.05, (g) => R.text(g, ln, 124, bl(subTop + k * 60, F(500, 48), 60), F(500, 48), gr.soft)));
      if (s.tag) R.pop(g, t, tTag, 124 + 140, tagTop + 32, (g) => tag(g, s.tag, 124, tagTop, { font: M(34), h: 64, padX: 22, r: 8, upper: true, tracking: 0.1, color: s.tagStyle === 'solid' ? onAccent(gr) : gr.accent, stroke: s.tagStyle === 'solid' ? null : gr.accent, fill: s.tagStyle === 'solid' ? gr.accent : null, dash: [8, 6], lw: 2 }));
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-punch: full-ground word (900, -.03em, uppercase, line-height .92) at 300 / 210 (> 7 chars) / 160 px (> 12 chars), centred;
  // punchIn 1.45 -> 1 (.42 s power4.out) at cue + .04, the under line (64/800 soft at top 720, or mono 32) rises at +.22 over .35 s,
  // the word drifts to 1.06 from +.46 to the end of the scene.
  S['story-punch'] = (L, s, api) => {
    const X = ctx(L, s, api, 'sky'), { gr } = X;
    const raw = String(s.word || s.title || '').split('\n').map((x) => x.trim()).filter(Boolean);
    const longest = Math.max(1, ...raw.map((x) => x.length));
    let sz = s.size || (longest > 12 ? 160 : longest > 7 ? 210 : 300);
    while (sz > 96 && Math.max(...raw.map((x) => R.measure(G0, x, F(900, sz), -0.03, true))) > 1680) sz -= 4;
    const lh = sz * 0.92, blockH = raw.length * lh, underTop = s.underStyle === 'mono' ? 760 : 720;
    let cy = 540; if (s.under && cy + blockH / 2 > underTop - 40) cy = Math.max(110 + blockH / 2, underTop - 40 - blockH / 2);
    const t0 = X.cue(s.cue, s.t0 + 0.02), tU = X.cue(s.underCue, t0 + 0.22);
    X.draw((g, t) => {
      g.save(); scaleAt(g, 960, cy, 1 + 0.06 * tween(t, t0 + 0.46, Math.max(0.3, s.t1 - t0 - 0.46)));
      R.punch(g, t, t0 + 0.04, 960, cy, (g) => raw.forEach((ln, k) => {
        const y = bl(cy - blockH / 2 + k * lh, F(900, sz), lh);
        R.text(g, ln, 960, y, F(900, sz), s.accentLine === k + 1 ? gr.accent : gr.ink, { align: 'center', upper: true, tracking: -0.03 });
      }));
      g.restore();
      if (s.under) R.rise(g, t, tU, (g) => {
        if (s.underStyle === 'mono') R.text(g, s.under, 960, bl(underTop, M(32)), M(32), gr.soft, { align: 'center', upper: true, tracking: 0.14 });
        else { const u = fitLines(s.under, 800, 64, 40, 1680, 1); R.text(g, u.lines[0], 960, bl(underTop, F(800, u.size), u.size * 1.02), F(800, u.size), gr.soft, { align: 'center', tracking: -0.02 }); }
      }, 50, 0.35);
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-chapter: "CHAPTER n OF m" mono 40 accent at top 360, title 120/900 (84 when longer than 26 characters) at top 430, and a
  // 10 px accent bar at top 600 that grows 0 -> 1680 px (linear) from the scene start to the voice.
  S['story-chapter'] = (L, s, api) => {
    const X = ctx(L, s, api, 'navy'), { gr } = X;
    const title = s.title || '', kick = s.kicker || (s.n != null ? `Chapter ${s.n}${s.of ? ' of ' + s.of : ''}` : '');
    if (s.__label === undefined && !s.label && title) s.label = s.n != null ? `${s.n} · ${title}` : title;
    let sz = title.length > 26 ? 84 : 120; while (sz > 72 && R.measure(G0, title, F(900, sz), -0.03) > 1700) sz -= 2;
    const tl = R.measure(G0, title, F(900, sz), -0.03) > 1700 ? lines(G0, title, F(900, sz), 1700, -0.03) : [title];
    const extra = (tl.length - 1) * sz, barY = 600 + extra;
    const tA = X.at(s.t0 + 0.1), until = X.cue(s.barUntil, s.voice ? s.voice.t0 : s.t0 + 1.5), barDur = Math.max(0.6, until - 0.1 - tA);
    X.draw((g, t) => {
      if (kick) R.rise(g, t, tA, (g) => R.text(g, kick, 120, bl(360, M(40)), M(40), gr.accent, { upper: true, tracking: TRK }), 50, 0.3);
      tl.forEach((ln, k) => R.rise(g, t, X.at(s.t0 + 0.15) + k * 0.05, (g) => R.text(g, ln, 116, bl(430 + k * sz, F(900, sz), sz), F(900, sz), gr.ink, { tracking: -0.03 }), 50, 0.35));
      const w = 1680 * tween(t, tA, barDur); if (w > 0) { g.fillStyle = gr.accent; R.rr(g, 120, barY, Math.max(10, w), 10, 5); g.fill(); }
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-roster: portrait cards 260 x 270, radius 16, six per row at x 120 + i*285, rows at y 290 and 590; a name strip on each;
  // cards rise from y +120 (.45 s power3.out, .08 s apart); accent lane bars (10 px) grow under every card over 2.2 s on laneCue - .6.
  S['story-roster'] = (L, s, api) => {
    const X = ctx(L, s, api, 'navy'), { gr } = X;
    const ppl = capN(s.people, 24, 'people'), n = ppl.length;
    const tH = X.headline(s.headline, s.headlineCue);
    const cols = n <= 12 ? 6 : Math.ceil(n / 2), rows = Math.ceil(n / cols), pitch = 1680 / cols + (cols === 6 ? 285 - 280 : 0);
    const cw = cols === 6 ? 260 : pitch - 25, ch = Math.round(cw * 270 / 260), top = X.contentTop, rowP = Math.min(300, (900 - top) / Math.max(1, rows));
    const cardH = Math.min(ch, rowP - 30), px = cols === 6 ? 285 : pitch;
    const ims = ppl.map((p) => asset(api, p.portrait)), base = (tH || s.t0) + 0.15;
    const tc = ppl.map((p, i) => X.cue(p.cue, base + i * 0.08));
    const lanes = s.lanes !== false && n > 0, tLane = X.cue(s.laneCue, Math.max(...tc, base) + 0.9) - 0.6, tZoom = X.cue(s.zoomCue, base);
    const nsz = cw < 200 ? 24 : 30;
    X.draw((g, t) => {
      const z = 1 + 0.08 * tween(t, tZoom, 5);
      ppl.forEach((p, i) => {
        const x = 120 + (i % cols) * px, y = top + Math.floor(i / cols) * rowP;
        const u = R.prog(t, tc[i], 0.45); if (u <= 0) return;
        g.save(); g.globalAlpha = u; g.translate(0, (1 - E.p3o(u)) * 120);
        cover(g, ims[i], x, y, cw, cardH, 16, { zoom: z }); nameStrip(g, p.name, x, y, cw, cardH, 16, nsz);
        g.restore();
        if (lanes) { const k = io1(R.prog(t, tLane + i * 0.05, 2.2)); if (k > 0) { g.fillStyle = gr.accent; R.rr(g, x, y + cardH + 10, Math.max(10, cw * k), 10, 5); g.fill(); } }
      });
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-groups: bordered columns (4 px soft, radius 24) at top 300, 600 high, that enter dimmed to .35 (y +80, .4 s, .12 s apart) and
  // light up on their cue (alpha 1, scale 1.03 -> 1, accent border, field fill). Inside: title 52/900, sub 30 soft, then one large
  // portrait, two named portraits, or a 3-column mini grid; optional pill chips that pop on their own cue.
  // Text is never cut silently: the title steps 52 -> 34 on one line, then two lines at 44 -> 30; the sub steps 30 -> 27 on one line, then
  // wraps to two lines (30 -> 22); a chip steps 30 -> 25 on one line, then wraps to two lines in a taller chip (26 -> 20). Only text that
  // does not fit two lines at the floor size ends in an ellipsis, with a __kitWarnings note. The image area takes the room that is left.
  S['story-groups'] = (L, s, api) => {
    const X = ctx(L, s, api, 'light'), { gr } = X;
    const gs = capN(s.groups, 4, 'groups'), n = Math.max(1, gs.length), gap = 30;
    const tH = X.headline(s.headline, s.headlineCue), top = X.contentTop + 10, hgt = Math.min(600, 900 - top);
    const wts = gs.map((q) => q.weight || 1), tw = wts.reduce((a, b) => a + b, 0) || 1, avail = 1680 - gap * (n - 1);
    const xs = []; let xx = 120; gs.forEach((q, i) => { const w = avail * wts[i] / tw; xs.push([xx, w]); xx += w + gap; });
    const tIn = (tH || s.t0) + 0.15, ton = X.spread(gs);
    const fit2 = (str, wt, hi1, lo1, hi2, lo2, maxW) => { const one = fitLines(str, wt, hi1, lo1, maxW, 1, 0, true); if (one.ok || !str) return one; const two = fitLines(str, wt, hi2, lo2, maxW, 2); return two; };
    const CH_PAD = 26;
    const G = gs.map((q, i) => {
      const [x, w] = xs[i], inW = w - 60, ppl = capN(q.people || (q.portraits || []).map((id) => ({ portrait: id })), 9, 'portraits in a group');
      const tf = fit2(q.title || '', 900, 52, 34, 44, 30, inW), tlh = tf.size * 1.08;
      const sf = q.sub ? fit2(String(q.sub), 500, 30, 27, 30, 22, inW) : null, slh = sf ? sf.size * 1.22 : 0;
      const titleTop = top + 22, subTop = titleTop + tf.lines.length * tlh + 6, hdrBot = (sf ? subTop + sf.lines.length * slh : titleTop + tf.lines.length * tlh) + 26;
      const ims = ppl.map((p) => asset(api, p.portrait)), chipsIn = capN(q.chips, 3, 'chips in a group');
      const chips = chipsIn.map((c) => { const f = fit2(String(c.text || ''), 600, 30, 25, 26, 20, inW - CH_PAD * 2), lh = f.size * 1.18;
        const h = f.lines.length > 1 ? Math.round(f.lines.length * lh + 22) : 52, cw = Math.max(...f.lines.map((l) => R.measure(G0, l, F(600, f.size))), 0) + CH_PAD * 2;
        return { f, lh, h, w: Math.min(inW, cw) }; });
      const chipsH = chips.reduce((a, c) => a + c.h, 0) + Math.max(0, chips.length - 1) * 8;
      const chipT = chipsIn.map((c, k) => X.cue(c.cue, ton[i] + 0.4 + k * 0.4));
      const area = { x: x + 30, y: hdrBot, w: inW, h: Math.max(60, top + hgt - 30 - hdrBot - (chips.length ? chipsH + 24 : 0)) };
      let cells = [];
      if (ppl.length === 1) cells = [{ x: area.x, y: area.y, w: area.w, h: area.h, r: 16 }];
      else if (ppl.length === 2) { const cw = (area.w - 20) / 2; cells = [0, 1].map((k) => ({ x: area.x + k * (cw + 20), y: area.y, w: cw, h: Math.min(area.h, cw * 1.11), r: 16 })); }
      else if (ppl.length > 2) { const cols = 3, rws = Math.ceil(ppl.length / cols), cw = (area.w - 30) / cols, chh = Math.min(cw * 0.87, (area.h - (rws - 1) * 10) / rws); cells = ppl.map((_, k) => ({ x: area.x + (k % cols) * (cw + 15), y: area.y + Math.floor(k / cols) * (chh + 10), w: cw, h: chh, r: 12 })); }
      const chipY = (cells.length ? Math.max(...cells.map((c) => c.y + c.h)) + 24 : hdrBot);
      const chipYs = []; { let y = chipY; chips.forEach((c) => { chipYs.push(y); y += c.h + 8; }); }
      return { q, x, w, ppl, ims, cells, tf, tlh, titleTop, sf, slh, subTop, chips, chipT, chipYs };
    });
    X.draw((g, t) => {
      G.forEach((c, i) => {
        const u = R.prog(t, tIn + i * 0.12, 0.4); if (u <= 0) return;
        const on = R.prog(t, ton[i], 0.3), back = R.prog(t, ton[i] + 0.35, 0.4), k = on > 0 ? 1 + 0.03 * E.p3o(on) - 0.03 * E.p3o(back) : 1;
        g.save(); g.globalAlpha = u * (0.35 + 0.65 * E.p3o(on)); g.translate(0, (1 - E.p3o(u)) * 80); scaleAt(g, c.x + c.w / 2, top + hgt / 2, k);
        R.rr(g, c.x, top, c.w, hgt, 24); if (on > 0) { g.fillStyle = gr.field; g.fill(); }
        g.lineWidth = 4; g.strokeStyle = on > 0 ? gr.accent : gr.soft; g.stroke();
        const tfF = F(900, c.tf.size); c.tf.lines.forEach((ln, j) => R.text(g, ln, c.x + 30, bl(c.titleTop + j * c.tlh, tfF, c.tlh), tfF, gr.ink));
        if (c.sf) { const sF = F(500, c.sf.size); c.sf.lines.forEach((ln, j) => R.text(g, ln, c.x + 30, bl(c.subTop + j * c.slh, sF, c.slh), sF, gr.soft)); }
        const z = 1 + 0.07 * tween(t, tIn + 0.35, 8);
        c.cells.forEach((b, k) => { cover(g, c.ims[k], b.x, b.y, b.w, b.h, b.r, { zoom: z }); if (c.ppl[k].name && b.w > 120) nameStrip(g, c.ppl[k].name, b.x, b.y, b.w, b.h, b.r, b.w > 220 ? 30 : 24); });
        c.chips.forEach((ch, k) => { const y = c.chipYs[k], x = c.x + 30; R.pop(g, t, c.chipT[k], x + ch.w / 2, y + ch.h / 2, (g) => {
          R.rr(g, x, y, ch.w, ch.h, Math.min(26, ch.h / 2)); g.lineWidth = 3; g.strokeStyle = gr.soft; g.stroke();
          const f = F(600, ch.f.size), m = met(f), y0 = y + ch.h / 2 - (ch.f.lines.length * ch.lh) / 2;
          ch.f.lines.forEach((ln, j) => R.text(g, ln, x + CH_PAD, y0 + j * ch.lh + ch.lh / 2 + (m.a - m.d) / 2, f, gr.ink));
        }); });
        g.restore();
      });
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-profiles: agent / profile cards 800 x 600 at x 120 and 1000, top 290 (field fill, 3 px soft border, radius 26): portrait
  // 330 x 540, name 80/900, engine line 46/800 accent that pops on titleCue, a mono "FROM ..." line 34 soft, a 34 px role.
  // Cards slide in from x -300 / +300 (.5 s power4.out) on their cue. Three cards (533 wide) keep a portrait-shaped photo (220 x 276, so
  // a head-and-shoulders portrait is never cut at the face) at the top left with name, engine line and "FROM" beside it, and the role
  // under both at full card width; the slow zoom pivots on the upper third of the photo (where faces are).
  S['story-profiles'] = (L, s, api) => {
    const X = ctx(L, s, api, 'navy'), { gr } = X;
    const cs = capN(s.cards, 3, 'cards'), n = cs.length;
    const tH = X.headline(s.headline, s.headlineCue), top = X.contentTop;
    const tc = X.spread(cs), ims = cs.map((c) => asset(api, c.portrait)), tz = (tH || s.t0);
    const vert = n === 3, cw = vert ? (1680 - 80) / 3 : 800, chh = Math.min(600, 900 - top), px = vert ? cw + 40 : 880;
    const lay = cs.map((c) => {
      if (vert) {
        const pw = 220, phH = Math.round(Math.max(200, Math.min(276, chh - 60 - 28 - 2 * 35))), tw = cw - 60 - pw - 24, rw = cw - 60;
        // the name sits beside the photo; a name that cannot fit there (two lines at 28 px) moves under the photo at full card width
        const one = fitLines(c.name || '', 900, 52, 36, tw, 1, 0, true), side = one.ok ? one : fitLines(c.name || '', 900, 52, 28, tw, 2, 0, true);
        const below = !side.ok, nm0 = below ? fitLines(c.name || '', 900, 52, 28, rw, 2) : side, nmW = below ? rw : tw;
        const nm = { size: nm0.size, lines: nm0.lines.slice(0, 2).map((x) => ellip(x, F(900, nm0.size), nmW)), below };
        const en = c.title ? fitLines(c.title, 800, 34, 24, tw, 2) : null;
        const bs = 24, by = c.by ? lines(G0, 'from ' + String(c.by).replace(/^from\s+/i, ''), M(bs), tw / (1 + TRK * 0.6), 0) : [];
        const byL = by.length > 3 ? [...by.slice(0, 2), ellip(by.slice(2).join(' '), M(bs), tw / (1 + TRK * 0.6))] : by;
        // right column: name, engine line, FROM lines; the role starts under the taller of the photo and that column
        const nmH = nm.lines.length * nm.size * 1.0, enH = en ? en.lines.length * en.size * 1.2 : 0, byH = byL.length * bs * 1.3;
        const colH = 6 + (below ? -14 : nmH) + (en ? 14 + enH : 0) + (byL.length ? 18 + byH : 0), nmTop = 30 + Math.max(phH, colH) + 24;
        const roleTop = below ? nmTop + nmH + 18 : 30 + Math.max(phH, colH) + 28;
        const rs = 28, rlh = rs * 1.25, rMax = Math.max(1, Math.floor((chh - roleTop - 26) / rlh));
        const rl = lines(G0, c.text || '', F(500, rs), rw), role = rl.length > rMax ? [...rl.slice(0, rMax - 1), ellip(rl.slice(rMax - 1).join(' '), F(500, rs), rw)] : rl;
        return { vert: true, pw, phH, tw, nm, en, by: byL, bs, role, rs, rlh, roleTop, nmTop };
      }
      const tw = 370;
      const one = fitLines(c.name || '', 900, 80, 56, tw, 1, 0, true), nm0 = one.ok ? one : fitLines(c.name || '', 900, 80, 32, tw, 2), nm = { size: nm0.size, lines: nm0.lines.slice(0, 2).map((x) => ellip(x, F(900, nm0.size), tw)) }, en = c.title ? fitLines(c.title, 800, 46, 28, tw, 1) : null;
      const byF = M(34), by = c.by ? capLines(lines(G0, 'from ' + String(c.by).replace(/^from\s+/i, ''), byF, tw / (1 + TRK * 0.6), 0), 2, byF, tw / (1 + TRK * 0.6), 'from line') : [];
      const role = capLines(lines(G0, c.text || '', F(500, 34), tw), 5, F(500, 34), tw, 'role');
      return { nm, en, by, role };
    });
    // three cards: the cards are as tall as the tallest card's content (never taller than the room), so short roles leave no empty box
    const cardH = vert ? Math.min(chh, Math.max(...lay.map((l) => Math.max(30 + l.phH + 30, l.roleTop + l.role.length * l.rlh + 24)))) : chh;
    X.draw((g, t) => {
      const z = 1 + 0.08 * tween(t, tz, 6);
      cs.forEach((c, i) => {
        const u = R.prog(t, tc[i], 0.5); if (u <= 0) return;
        const x = 120 + i * px, y = top, l = lay[i], dx = (1 - E.p4o(u)) * (i % 2 ? 300 : -300);
        g.save(); g.globalAlpha = u; g.translate(dx, 0);
        R.rr(g, x, y, cw, cardH, 26); g.fillStyle = gr.field; g.fill(); g.lineWidth = 3; g.strokeStyle = gr.soft; g.stroke();
        if (l.vert) {
          const ph = { x: x + 30, y: y + 30, w: l.pw, h: l.phH };
          cover(g, ims[i], ph.x, ph.y, ph.w, ph.h, 16, { zoom: z, pivotY: 0.3 });
          const tx = ph.x + ph.w + 24; let ty = y + 36;
          const nx = l.nm.below ? x + 30 : tx, ny = l.nm.below ? y + l.nmTop : ty;
          l.nm.lines.forEach((ln, k) => R.text(g, ln, nx, bl(ny + k * l.nm.size, F(900, l.nm.size), l.nm.size), F(900, l.nm.size), gr.ink)); if (!l.nm.below) ty += l.nm.lines.length * l.nm.size;
          if (l.en) { if (!l.nm.below) ty += 14; const ey = ty, ef = F(800, l.en.size); R.pop(g, t, X.cue(c.titleCue, tc[i] + 0.3), tx + 60, ey + l.en.size * 0.6, (g) => l.en.lines.forEach((ln, k) => R.text(g, ln, tx, bl(ey + k * l.en.size * 1.2, ef, l.en.size * 1.2), ef, gr.accent))); ty += l.en.lines.length * l.en.size * 1.2; }
          if (l.by.length) { ty += 18; l.by.forEach((ln, k) => R.text(g, ln, tx, bl(ty + k * l.bs * 1.3, M(l.bs), l.bs * 1.3), M(l.bs), gr.soft, { upper: true, tracking: TRK })); }
          const ry = y + l.roleTop; l.role.forEach((ln, k) => R.text(g, ln, x + 30, bl(ry + k * l.rlh, F(500, l.rs), l.rlh), F(500, l.rs), gr.ink));
          g.restore(); return;
        }
        const ph = { x: x + 30, y: y + 30, w: 330, h: chh - 60 };
        cover(g, ims[i], ph.x, ph.y, ph.w, ph.h, 16, { zoom: z });
        const tx = x + 400; let ty = y + 60;
        l.nm.lines.forEach((ln, k) => R.text(g, ln, tx, bl(ty + k * l.nm.size, F(900, l.nm.size), l.nm.size), F(900, l.nm.size), gr.ink)); ty += 140 + (l.nm.lines.length - 1) * l.nm.size - (l.nm.lines.length > 1 ? l.nm.size * 0.3 : 0);
        if (l.en) R.pop(g, t, X.cue(c.titleCue, tc[i] + 0.3), tx + 80, ty + 25, (g) => R.text(g, l.en.lines[0], tx, bl(ty, F(800, l.en.size)), F(800, l.en.size), gr.accent));
        ty += 70;
        const bs = 34; l.by.forEach((ln, k) => R.text(g, ln, tx, bl(ty + k * bs * 1.25, M(bs)), M(bs), gr.soft, { upper: true, tracking: TRK }));
        ty += 130 + Math.max(0, l.by.length - 1) * bs * 1.25; const rs = 34, rlh = rs * 1.25;
        l.role.forEach((ln, k) => R.text(g, ln, tx, bl(ty + k * rlh, F(500, rs), rlh), F(500, rs), gr.ink));
        g.restore();
      });
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-portraits: a row of portraits (390 x 470, radius 18, top 300, 430 px pitch) that start greyscale(1) brightness(.6) and turn
  // to colour with a 1.04 scale (.35 s) on each name; the job line (36/800 accent, centred) rises under each at +.1 s.
  S['story-portraits'] = (L, s, api) => {
    const X = ctx(L, s, api, 'navy'), { gr } = X;
    const ppl = capN(s.people, 6, 'people'), n = Math.max(1, ppl.length);
    const tH = X.headline(s.headline, s.headlineCue), top = X.contentTop + 10;
    const w = Math.min(390, (1680 - 40 * (n - 1)) / n), h = Math.min(470, w * 470 / 390, 900 - top - 110);
    const ims = ppl.map((p) => asset(api, p.portrait)), tc = X.spread(ppl).map((x) => x - 0.1), tIn = (tH || s.t0) + 0.1;
    const jobs = ppl.map((p) => fitLines(p.job || '', 800, 36, 26, w, 2));
    X.draw((g, t) => {
      ppl.forEach((p, i) => {
        const x = 120 + i * (w + 40), u = R.prog(t, tIn + i * 0.08, 0.4); if (u <= 0) return;
        const c = E.p3o(R.prog(t, tc[i], 0.35));
        g.save(); g.globalAlpha = u; g.translate(0, (1 - E.p3o(u)) * 50); scaleAt(g, x + w / 2, top + h / 2, 1 + 0.04 * c);
        cover(g, ims[i], x, top, w, h, 18, { greyMix: 1 - c }); nameStrip(g, p.name, x, top, w, h, 18, w > 250 ? 32 : 26, 16);
        g.restore();
        const jb = jobs[i]; jb.lines.forEach((ln, k) => R.rise(g, t, tc[i] + 0.1, (g) => R.text(g, ln, x + w / 2, bl(top + h + 20 + k * jb.size * 1.15, F(800, jb.size), jb.size * 1.15), F(800, jb.size), gr.accent, { align: 'center' })));
      });
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-counter: numbers that count up on the spoken number (14 steps, ease-out quad). One item: 150/900 at top 300 with a 44/700
  // label; two to four items: columns at 130 / 110 / 96 px with 36 px soft labels. "warn" items are amber (#FFD27A on navy, #B26B00 on
  // light). Optional amber note chip (40/700) at top 720 and a solid status tag (mono 30) top-right.
  S['story-counter'] = (L, s, api) => {
    const X = ctx(L, s, api, 'navy'), { gr } = X;
    const its = capN(s.items, 4, 'items'), n = Math.max(1, its.length);
    // the status tag (mono 30, top right) is at most 640 px wide (about 29 characters); the headline wraps short of it (40 px gap)
    const stText = s.status && s.status.text ? ellipT(s.status.text, M(30), 0.1, true, 640 - 28, 'status tag') : '', stW = stText ? R.measure(G0, stText, M(30), 0.1, true) + 28 : 0;
    const tH = X.headline(s.headline, s.headlineCue, { maxW: s.status ? Math.min(1680, 1680 - stW - 40) : 1680 }), top = X.contentTop + 10;
    const nsz = n === 1 ? 150 : n === 2 ? 130 : n === 3 ? 110 : 96, colW = 1680 / n, ti = X.spread(its).map((x) => x - 0.2);
    const lay = its.map((it) => {
      const lab = n === 1 ? capLines(lines(G0, it.label || '', F(700, 44), 1600), 2, F(700, 44), 1600, 'label') : capLines(lines(G0, it.label || '', F(500, 36), colW - 40), 3, F(500, 36), colW - 40, 'label');
      const fin = it.text != null ? String(it.text) : `${it.prefix || ''}${fmtNum(it.value ?? 0, decimals(it.value))}${it.suffix || ''}`;
      let sz = nsz; while (sz > 56 && R.measure(G0, fin, F(900, sz), -0.02) > colW - 30) sz -= 4;
      return { lab, sz };
    });
    const nTop = top, labTop = (sz) => nTop + sz * 1.07 + 24, cLim = Math.min(X.vEnd, s.t1 - 0.3);
    const noteT = s.note ? X.cue(s.note.cue, Math.max(...ti, s.t0) + 1.6) - 0.2 : 0, stT = s.status ? X.cue(s.status.cue, (tH || s.t0) + 0.3) : 0;
    const noteY = Math.max(720, labTop(nsz) + 60 * 3 + 20);
    X.draw((g, t) => {
      if (s.status) R.rise(g, t, stT, (g) => tag(g, stText, 1800, 166, { font: M(30), h: 50, padX: 14, r: 8, upper: true, tracking: 0.1, align: 'right', fill: gr.accent, color: onAccent(gr) }), 30);
      its.forEach((it, i) => {
        const x = 120 + i * colW, l = lay[i], col = it.warn ? amber(gr) : gr.ink;
        R.rise(g, t, ti[i], (g) => {
          let str; if (it.text != null) str = String(it.text);
          else { const c0 = ti[i] + 0.2, cd = clampDur(c0, it.duration || (n === 1 ? 1.6 : 1.2), cLim), v = it.count === false || cd <= 0 ? it.value : countAtF(t, c0, cd, it.from || 0, Number(it.value) || 0); str = `${it.prefix || ''}${fmtNum(v, decimals(it.value))}${it.suffix || ''}`; }
          R.text(g, str, x, bl(nTop, F(900, l.sz), l.sz * 1.07), F(900, l.sz), col, { tracking: -0.02 });
          const lf = n === 1 ? F(700, 44) : F(500, 36), llh = n === 1 ? 53 : 43;
          l.lab.forEach((ln, k) => R.text(g, ln, x, bl(labTop(l.sz) + k * llh, lf, llh), lf, n === 1 ? gr.ink : gr.soft));
        });
      });
      if (s.note && s.note.text) {
        const nt = ellip(s.note.text, F(700, 40), 1640), warn = s.note.warn !== false;
        R.rise(g, t, noteT, (g) => tag(g, nt, 120, noteY, { font: F(700, 40), h: 66, padX: 20, r: 12, color: warn ? amber(gr) : gr.ink, stroke: warn ? (gr.dark ? AMBER.dark : AMBER.line) : gr.soft, lw: 3, fill: warn ? 'rgba(232,163,23,0.12)' : gr.field }));
      }
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-cells: "N of M" cell grid. One row per run: mono label at x 120, cells 62 x 62 (radius 10, 68 px pitch from x 330) that pop
  // (scale 0 -> 1, back.out(2) .18 s) one after another across the whole window; filled cells are accent, the rest a 3 px soft outline at
  // .4; "k/n" 32/800 accent at the right end of each row; the total ("{n} of {m} tasks", 120/900) counts up at top 780.
  S['story-cells'] = (L, s, api) => {
    const X = ctx(L, s, api, 'navy'), { gr } = X;
    const rows = capN(s.rows, 8, 'rows'), nr = Math.max(1, rows.length);
    const tH = X.headline(s.headline, s.headlineCue), top = X.contentTop + 10;
    const maxN = Math.max(1, ...rows.map((r) => r.total || 0)), pitch = Math.min(68, 1340 / maxN), cs = Math.max(8, pitch - 6);
    const rp = Math.min(110, (740 - top) / nr), csz = Math.min(cs, rp - 20);
    const cells = []; rows.forEach((r, ri) => { for (let k = 0; k < (r.total || 0); k++) cells.push({ ri, k, on: k < (r.filled ?? r.total) }); });
    const tS = X.cue(s.cue, (tH || s.t0) + 0.3) + 0.2, tE0 = Math.max(tS + 0.8, X.cue(s.endCue, Math.min(X.vEnd - 0.5, tS + 3.6)));
    const tE = tS + clampDur(tS, tE0 - tS, Math.min(X.vEnd, s.t1 - 0.3));   // cells and total are complete before the scene ends
    const each = Math.max(0, tE - tS) / Math.max(1, cells.length), sumF = cells.filter((c) => c.on).length, sumT = cells.length;
    const rowEnd = rows.map((_, ri) => { let last = -1; cells.forEach((c, j) => { if (c.ri === ri) last = j; }); return tS + (last + 1) * each; });
    const fmt = s.totalFormat || '{n} of {m}';
    const totStr = (v) => fmt.replace('{n}', fmtNum(v)).replace('{m}', fmtNum(sumT));
    let tsz = 120; while (tsz > 64 && R.measure(G0, totStr(sumT), F(900, tsz)) > 1680) tsz -= 4;
    // the source line and the total follow the grid: source 30 px under the last row, total 66 px under the source (or 50 px under the
    // grid without a source), never lower than the full-grid places (728 / 780)
    const gridBot = top + (nr - 1) * rp + csz, srcTop = Math.min(728, gridBot + 30), totTop = Math.min(780, s.source ? srcTop + 66 : gridBot + 50);
    X.draw((g, t) => {
      rows.forEach((r, ri) => {
        const y = top + ri * rp;
        R.rise(g, t, X.at(tS - 0.1) + ri * 0.1, (g) => R.text(g, r.label || '', 120, y + csz / 2 + 11, M(32), gr.ink, { upper: true, tracking: TRK }), 50, 0.3);
        const ra = R.prog(t, rowEnd[ri], 0.2); if (ra > 0) { g.save(); g.globalAlpha = ra; const f = r.filled ?? r.total; R.text(g, `${f}/${r.total}`, 1830, y + csz / 2 + 11, F(800, 32), gr.accent, { align: 'right' }); g.restore(); }
      });
      cells.forEach((c, j) => {
        const u = R.prog(t, tS + j * each, 0.18); if (u <= 0) return;
        const k = Math.max(0, backo(u)), x = 330 + c.k * pitch, y = top + c.ri * rp, cx = x + csz / 2, cy = y + csz / 2;
        g.save(); g.globalAlpha = cl(u * 2) * (c.on ? 1 : 0.4); scaleAt(g, cx, cy, k);
        R.rr(g, x, y, csz, csz, Math.min(10, csz / 4));
        if (c.on) { g.fillStyle = gr.accent; g.fill(); } else { g.lineWidth = 3; g.strokeStyle = gr.soft; g.stroke(); }
        g.restore();
      });
      if (s.source) R.rise(g, t, X.cue(s.sourceCue, tE), (g) => R.text(g, ellip(s.source, M(28), 1700), 1820, bl(srcTop, M(28)), M(28), gr.soft, { align: 'right', upper: true, tracking: TRK }), 30);
      if (sumT) R.rise(g, t, tS - 0.2, (g) => R.text(g, totStr(tE > tS ? countAt(t, tS, tE - tS, 0, sumF, 16) : sumF), 120, bl(totTop, F(900, tsz), tsz * 1.1), F(900, tsz), gr.ink, { tracking: -0.02 }), 40);
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-clock: a dial of 48 ticks (10 x 40, radius 5, ink at .25) on r 300 around (1310, 550); a hand (8 x 300, accent) turns 720°
  // across the scene; ticks light to full as the hand passes after valueCue; a 250 px circular portrait (6 px accent border) pops in the
  // centre; on the left the big value 240/900 accent with its unit 56/800 (pop from .6, origin left) and a 40/600 line that rises.
  S['story-clock'] = (L, s, api) => {
    const X = ctx(L, s, api, 'sky'), { gr } = X;
    const tH = X.headline(s.headline, s.headlineCue), cx = 1310, cy = Math.max(550, X.contentTop + 260), Rr = 300, NT = s.ticks || 48;
    const tEnd = X.cue(s.endCue, X.vEnd), turns = s.turns ?? 2, tV = X.cue(s.valueCue, s.t0 + 1.2), tT = X.cue(s.textCue, tV + 0.6);
    const tP = X.cue(s.portraitCue, tT - 0.3), im = asset(api, s.portrait), tIn = (tH || s.t0) + 0.1;
    const val = s.value != null ? String(s.value) : '', vsz = Math.min(240, R.fitSize(G0, val, 900, 240, 120, 760, 1));
    const txt = capLines(lines(G0, s.text || '', F(600, 40), 720), 4, F(600, 40), 720, 'text'), tickLit = (tEnd - tV) / 2 / NT;
    X.draw((g, t) => {
      for (let i = 0; i < NT; i++) {
        const a = (i / NT) * Math.PI * 2 - Math.PI / 2, u = R.prog(t, tIn + 0.2 + i * 0.01, 0.36); if (u <= 0) continue;
        const lit = t >= tV - 0.6 + i * tickLit ? 1 : 0.25;
        g.save(); g.globalAlpha = cl(u * 2) * lit; g.translate(cx + Math.cos(a) * Rr, cy + Math.sin(a) * Rr); g.rotate(a + Math.PI / 2); g.scale(0.6 + 0.4 * backo(u), 0.6 + 0.4 * backo(u));
        g.fillStyle = gr.ink; R.rr(g, -5, -20, 10, 40, 5); g.fill(); g.restore();
      }
      const ang = turns * Math.PI * 2 * cl((t - X.at(s.t0)) / Math.max(0.5, tEnd - X.at(s.t0)));
      g.save(); g.translate(cx, cy); g.rotate(ang); g.fillStyle = gr.accent; R.rr(g, -4, -300, 8, 300, 4); g.fill(); g.restore();
      if (im || s.portrait) R.pop(g, t, tP, cx, cy, (g) => { g.save(); g.beginPath(); g.arc(cx, cy, 125, 0, Math.PI * 2); g.fillStyle = gr.accent; g.fill(); g.restore(); cover(g, im, cx - 119, cy - 119, 238, 238, 119, { posY: 0.14 }); });
      else { g.beginPath(); g.arc(cx, cy, 14, 0, Math.PI * 2); g.fillStyle = gr.accent; g.fill(); }
      const lt = Math.max(330, X.contentTop + 40);
      if (val) { const u = R.prog(t, tV, 0.4); if (u > 0) { g.save(); g.globalAlpha = cl(u * 2); const k = 0.6 + 0.4 * E.p4o(u); scaleAt(g, 120, lt + vsz * 0.45, k);
        R.text(g, val, 120, bl(lt, F(900, vsz), vsz * 0.9), F(900, vsz), gr.accent, { tracking: -0.03 });
        if (s.unit) R.text(g, s.unit, 120, bl(lt + vsz * 0.9 + 24, F(800, 56)), F(800, 56), gr.ink); g.restore(); } }
      const ty = lt + (val ? vsz * 0.9 + 24 + (s.unit ? 70 + 30 : 30) : 0);
      txt.forEach((ln, k) => R.rise(g, t, tT + k * 0.05, (g) => R.text(g, ln, 120, bl(ty + k * 44, F(600, 40), 44), F(600, 40), gr.ink)));
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-stairs: staircase step cards (white, radius 16, navy text) side by side across the full width, going down from top left to
  // bottom right (the original look; "direction": "up" makes them rise from bottom left to top right); each card has a mono "STEP n" label and a bold line. The cards
  // are as wide as the row allows (up to 560 px, 24 px apart) and the type scales with them (text up to 52 px and w / 8, down to 22 px, the same size on every
  // card, up to 3 lines; label 34 -> 24 px); the steps share out the free height between the headline and the rail. A navy marker dot
  // (56 px, 6 px white ring) moves from card to card (.35 s power2.inOut) on each cue; at "stop" the cards after it dim to .4, that card
  // scales 1.06 and a mono chip ("The old rule stopped here") pops under it.
  S['story-stairs'] = (L, s, api) => {
    const X = ctx(L, s, api, 'sky'), { gr } = X;
    const its = capN(s.items, 8, 'steps'), n = Math.max(1, its.length), up = s.direction === 'up';
    const tH = X.headline(s.headline, s.headlineCue), top = X.contentTop + 10;
    const stop = s.stop && s.stop.at ? Math.min(n, s.stop.at) - 1 : -1, chipF = M(30);
    const chipT = stop >= 0 && s.stop.text ? ellip(s.stop.text, chipF, 760, 'stop chip') : '', chipW = chipT ? R.measure(G0, chipT, chipF, TRK, true) + 40 : 0;
    // the stop chip sits under the stop card and runs towards the higher cards (to the right going up, to the left going down), so it
    // never crosses a card and the cards keep their full width
    const GX = 24, w = Math.min(560, (1680 - GX * (n - 1)) / n), dx = w + GX, extra = 0, cxo = Math.round(Math.min(40, w * 0.1));
    const pad = Math.round(Math.max(18, Math.min(30, w * 0.06))), tw = w - pad * 2;
    // one text size for every card: the largest that wraps each card's text into 3 lines
    const hi = Math.round(Math.max(26, Math.min(52, w * 0.125))), lsz = Math.round(Math.max(24, Math.min(34, w * 0.08)));
    let tsz = 0; for (let z = hi; z >= 22 && !tsz; z -= 2) if (its.every((it) => { const ls = lines(G0, it.text || '', F(800, z), tw); return ls.length <= 3 && ls.every((l) => R.measure(G0, l, F(800, z)) <= tw); })) tsz = z;
    const lay = its.map((it) => { if (tsz) return { size: tsz, lines: lines(G0, it.text || '', F(800, tsz), tw) }; return fitLines(it.text || '', 800, 22, 22, tw, 3); });
    const fs = lay.length ? lay[0].size : 30, tlh = fs * 1.15, maxL = Math.max(1, ...lay.map((l) => l.lines.length));
    const labGap = Math.round(lsz * 0.55), ch = Math.round(Math.max(150, pad + lsz * 1.1 + labGap + maxL * tlh + pad + 4));
    // free height: from the content top to the rail (less the stop chip when it has to sit under the lowest card)
    // the chip (58 px, 20 px under its card) must stay above the rail: when it would hang below the lowest card, the stairs give it room
    const rank = up ? n - 1 - stop : stop, room0 = 900 - top - 10;
    let availH = room0, dy = 0;
    for (let k = 0; k < 3; k++) {
      dy = n > 1 ? Math.max(0, Math.min(ch * 0.9, (availH - ch) / (n - 1))) : 0;
      const over = chipT ? rank * dy + ch + 78 - (ch + (n - 1) * dy) : 0; availH = room0 - Math.max(0, over);
    }
    const blockH = ch + (n - 1) * dy, y0 = top + Math.max(0, (availH - blockH) / 2);
    const sx = (i) => 120 + i * dx + (stop >= 0 && i > stop ? extra : 0), sy = (i) => y0 + (up ? n - 1 - i : i) * dy, tc = X.spread(its, 'cue', 0.6);
    const tStop = stop >= 0 ? X.cue(s.stop.cue, tc[stop] + 0.8) : Infinity, tDim = stop >= 0 ? X.cue(s.dimCue, tStop) : Infinity;
    const cardInk = C.navy, cardBg = C.white, edge = gr.name === 'white' || gr.name === 'light';
    // stop chip place: under the stop card; if it still crosses another card (a stop on the last step going up, a very long chip), it
    // moves down until it is clear of every card it would cross
    let chipX = 0, chipY = 0;
    if (chipT) {
      chipX = up ? Math.min(sx(stop) + cxo, 1800 - chipW) : Math.max(120, sx(stop) + w - cxo - chipW); chipY = sy(stop) + ch + 20;
      for (let pass = 0; pass < n; pass++) { let moved = false;
        for (let j = 0; j < n; j++) { if (j === stop) continue; const x0 = sx(j), y0j = sy(j);
          if (chipX < x0 + w && chipX + chipW > x0 && chipY < y0j + ch + 12 && chipY + 58 > y0j - 12) { chipY = y0j + ch + 16; moved = true; } }
        if (!moved) break; }
    }
    const labs = its.map((it, i) => ellip(String(it.label || `Step ${i + 1}`).toUpperCase(), M(lsz), (tw) / (1 + TRK * 0.5), 'step label'));
    X.draw((g, t) => {
      its.forEach((it, i) => {
        const u = R.prog(t, tc[i] - 0.3, 0.3); if (u <= 0) return;
        const dim = i > stop && stop >= 0 ? 1 - 0.6 * E.p3o(R.prog(t, tDim, 0.3)) : 1, sc = i === stop ? 1 + 0.06 * E.p3o(R.prog(t, tStop - 0.2, 0.3)) : 1;
        g.save(); g.globalAlpha = u * dim; g.translate(0, (1 - E.p3o(u)) * 50); scaleAt(g, sx(i) + w / 2, sy(i) + ch / 2, sc);
        R.rr(g, sx(i), sy(i), w, ch, 16); g.fillStyle = cardBg; g.fill(); if (edge) { g.lineWidth = 3; g.strokeStyle = C.mid; g.stroke(); }
        R.text(g, labs[i], sx(i) + pad, bl(sy(i) + pad, M(lsz), lsz * 1.1), M(lsz), C.mid, { upper: true, tracking: TRK });
        const l = lay[i], f = F(800, l.size); l.lines.forEach((ln, k) => R.text(g, ln, sx(i) + pad, bl(sy(i) + pad + lsz * 1.1 + labGap + k * tlh, f, tlh), f, cardInk));
        g.restore();
      });
      if (s.marker !== false && its.length) {
        const a0 = R.prog(t, tc[0], 0.2); if (a0 > 0) {
          let mx = sx(0) + w - 40, my = sy(0) - 20;
          for (let i = 1; i < its.length && (stop < 0 || i <= stop); i++) { const u = io2(R.prog(t, tc[i], 0.35)); mx += (sx(i) - sx(i - 1)) * u; my += (sy(i) - sy(i - 1)) * u; }
          g.save(); g.globalAlpha = a0; g.beginPath(); g.arc(mx + 28, my + 28, 25, 0, Math.PI * 2); g.fillStyle = C.navy; g.fill(); g.lineWidth = 6; g.strokeStyle = C.white; g.stroke(); g.restore();
        }
      }
      if (chipT) { const x = chipX, y = chipY; R.pop(g, t, tStop - 0.2, x + chipW / 2, y + 28, (g) => tag(g, chipT, x, y, { font: M(30), h: 58, padX: 20, r: 10, upper: true, tracking: TRK, fill: C.navy, color: C.white })); }
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-checklist: safeguard rows: a 56 px accent disc with a tick, then 42/700 text; each row slides in from x -80 with a fade (.4 s
  // power3.out) at its cue - .15. An optional "extra" row (34 px soft, outlined disc with "+") at top 840. The list block is centred
  // vertically in the free area between the headline and the rail (or the extra row); with few items the type is larger (up to 60 px
  // for one to three items, 52 px for four) and the rows are further apart (gap up to one line height).
  // No item is ever dropped. Fitting, in order: one column with the type stepping hi -> 34 (rows wrap, up to three lines); two columns
  // (items 1..k left, the rest right) at 38 -> 30 when there are four or more items; else pages: the list is split into pages that
  // fit one column at 38 px, and each page gives way to the next (.3 s fade) just before the next page's first item is due.
  S['story-checklist'] = (L, s, api) => {
    const X = ctx(L, s, api, 'navy'), { gr } = X;
    const its = capN(s.items, 8, 'items'), ex = s.extra && s.extra.text ? s.extra : null, n = its.length;
    const tH = X.headline(s.headline, s.headlineCue), top = X.contentTop + 10, bottom = ex ? 820 : 900;
    const wrapN = (str, f, w, max = 3) => { const ls = lines(G0, str || '', f, w); return ls.length <= max ? ls : [...ls.slice(0, max - 1), ellip(ls.slice(max - 1).join(' '), f, w)]; };
    const dd = (fs) => Math.round(56 * fs / 42), rowH = (ls, fs) => Math.max(dd(fs), ls.length * fs * 1.2);
    // a column of items fits when rows + 12 px gaps reach no lower than `bottom`
    const colFits = (ls, fs) => !ls.length || top + ls.reduce((a, l) => a + rowH(l, fs), 0) + (ls.length - 1) * 12 <= bottom;
    // plan: { fs, cols: [{ x, idx: [...] }] , pages: [[...idx]] }
    let plan = null;
    const hiF = n <= 3 ? 60 : n === 4 ? 52 : 42;
    for (let fs = hiF; fs >= 34 && !plan; fs -= 2) { const w = 1800 - 206, ls = its.map((it) => wrapN(it.text, F(700, fs), w)); if (colFits(ls, fs)) plan = { fs, cols: [{ x: 120, w, idx: its.map((_, i) => i) }], ls }; }
    if (!plan && n >= 4) for (let fs = 38; fs >= 30 && !plan; fs -= 2) {
      const w = (1680 - 60) / 2 - 86, ls = its.map((it) => wrapN(it.text, F(700, fs), w)), k = Math.ceil(n / 2);
      if (colFits(ls.slice(0, k), fs) && colFits(ls.slice(k), fs)) plan = { fs, cols: [{ x: 120, w, idx: its.slice(0, k).map((_, i) => i) }, { x: 120 + (1680 + 60) / 2, w, idx: its.slice(k).map((_, i) => k + i) }], ls };
    }
    if (!plan) {   // pages of one column at 38 px
      const fs = 38, w = 1800 - 206, ls = its.map((it) => wrapN(it.text, F(700, fs), w)), pages = [[]];
      ls.forEach((l, i) => { const pg = pages[pages.length - 1]; if (pg.length && !colFits([...pg.map((j) => ls[j]), l], fs)) pages.push([i]); else pg.push(i); });
      plan = { fs, ls, pages, cols: [{ x: 120, w, idx: its.map((_, i) => i) }] };
    }
    const fs = plan.fs, D = dd(fs), pages = plan.pages || [its.map((_, i) => i)];
    // y positions: each column (or page) spreads its rows with a gap between 12 and 49 px
    const pos = []; let yMax = top;
    const gapMax = Math.max(49, Math.round(fs * 1.0));
    const colH = (idx) => { const hs = idx.map((i) => rowH(plan.ls[i], fs)), sum = hs.reduce((a, b) => a + b, 0), gapY = idx.length > 1 ? Math.max(12, Math.min(gapMax, (bottom - top - sum) / (idx.length - 1))) : 0; return { hs, gapY, h: sum + gapY * Math.max(0, idx.length - 1) }; };
    // the block (tallest column, or each page) is centred between top and bottom
    const place = (idx, x, blockH) => {
      const c = colH(idx), off = Math.max(0, (bottom - top - blockH) / 2);
      let yy = top + off; idx.forEach((i, k) => { pos[i] = { x, y: yy }; yy += c.hs[k] + c.gapY; }); yMax = Math.max(yMax, yy - c.gapY);
    };
    if (plan.pages) pages.forEach((pg) => place(pg, 120, colH(pg).h));
    else { const bh = Math.max(...plan.cols.map((c) => colH(c.idx).h)); plan.cols.forEach((c) => place(c.idx, c.x, bh)); }
    const tc = X.spread(its).map((x) => x - 0.15), pageOf = its.map((_, i) => pages.findIndex((pg) => pg.includes(i)));
    const pStart = pages.map((pg) => tc[pg[0]]), pEnd = pages.map((_, p) => (p < pages.length - 1 ? pStart[p + 1] - 0.05 : Infinity));
    const exL = ex ? capLines(lines(G0, ex.text, F(700, 34), 1800 - 206), 2, F(700, 34), 1800 - 206, 'extra') : [], exY = Math.min(850, Math.max(840, yMax + 10)), tEx = ex ? X.cue(ex.cue, Math.max(...tc) + 1) - 0.3 : 0;
    const row = (g, x0, y, ls, size, col, outline) => {
      const d = outline ? 50 : D, h = Math.max(outline ? 56 : D, ls.length * size * 1.2), cy = y + h / 2, cx = x0 + Math.max(28, d / 2), tx = x0 + Math.max(86, d + 30);
      g.beginPath(); g.arc(cx, cy, d / 2, 0, Math.PI * 2);
      if (outline) { g.lineWidth = 3; g.strokeStyle = gr.soft; g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 8, cy); g.lineTo(cx + 8, cy); g.moveTo(cx, cy - 8); g.lineTo(cx, cy + 8); g.stroke(); }
      else { g.fillStyle = gr.accent; g.fill(); R.icon(g, 'check', cx - d * 0.27, cy - d * 0.27, d * 0.54, onAccent(gr), 1, Math.max(3, d * 0.09)); }
      const f = F(700, size), lh = size * 1.2, y0 = cy - (ls.length * lh) / 2;
      ls.forEach((ln, k) => R.text(g, ln, tx, bl(y0 + k * lh, f, lh), f, col));
    };
    X.draw((g, t) => {
      its.forEach((it, i) => {
        const u = R.prog(t, tc[i], 0.4); if (u <= 0) return;
        const out = 1 - R.prog(t, pEnd[pageOf[i]] - 0.3, 0.3); if (out <= 0) return;
        g.save(); g.globalAlpha = u * out; g.translate(-80 * (1 - E.p3o(u)), 0); row(g, pos[i].x, pos[i].y, plan.ls[i], fs, gr.ink); g.restore();
      });
      if (ex) { const u = R.prog(t, tEx, 0.4); if (u > 0) { g.save(); g.globalAlpha = u; g.translate(-80 * (1 - E.p3o(u)), 0); row(g, 120, exY, exL, 34, gr.soft, true); g.restore(); } }
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-status: status bars, 1680 x 150, radius 20, from top 300 at a 180 px pitch: "solid" (today) is an accent fill, "dashed" (next)
  // a 4 px dashed accent border; a mono 30 label in a 150 px column, then 44/700 text. A go-live bar (white, 170 high, mono label, value
  // 72/900 navy) pops at top 700 and drifts to 1.03.
  S['story-status'] = (L, s, api) => {
    const X = ctx(L, s, api, 'navy'), { gr } = X;
    const rows = capN(s.rows, 4, 'rows'), n = rows.length, gl = s.goLive && (s.goLive.value || s.goLive.label) ? s.goLive : null;
    const tH = X.headline(s.headline, s.headlineCue), top = X.contentTop + 10;
    // rows are sized to their text: a row is the even share of the room (90..150 px) or, when its text wraps, as tall as its lines + 36 px;
    // if the rows do not fit above the go-live bar (>= 110 px, from top 700 or lower), the gap 30 -> 18 and then the type steps 44 -> 30,
    // and only then does a row fall back to one ellipsized line
    const tw = 1680 - 80 - 186, nn = Math.max(1, n);
    let lay, hs, gap, glTop, glH;
    const tryFit = (S, gp, maxL) => {
      const ly = rows.map((r) => fitLines(r.text || '', 700, S, 30, tw, maxL, 0, true)), even = Math.max(84, Math.min(150, (900 - top - (gl ? 210 : 0)) / nn - gp));
      const h = ly.map((l) => Math.max(even, Math.ceil(l.lines.length * l.size * 1.15 + 36))), sum = h.reduce((a, b) => a + b, 0) + (n - 1) * gp;
      const gT = gl ? Math.max(700, top + sum + gp) : 0, ok = gl ? gT + 110 <= 900 : top + sum <= 900;
      return ok || maxL === 1 ? { ly, h, gT, ok } : null;
    };
    let fit = null;
    for (let S = 44; S >= 30 && !fit; S -= 2) for (const gp of [30, 18]) { fit = tryFit(S, gp, 2); if (fit) { gap = gp; break; } }
    if (!fit) { gap = 18; fit = tryFit(34, 18, 1); }
    lay = fit.ly; lay.forEach((l, i) => { if (l.cut) warn(`row ${i + 1} text shortened with "…": "${short(rows[i].text)}"`); }); hs = fit.h; glTop = fit.gT; glH = gl ? Math.max(110, Math.min(170, 900 - glTop)) : 0;
    const ys = []; { let yy = top; hs.forEach((h) => { ys.push(yy); yy += h + gap; }); }
    const sp = X.spread(gl ? [...rows, gl] : rows), tr = sp.slice(0, n).map((x) => x - 0.2), tG = gl ? sp[n] - 0.1 : 0;
    X.draw((g, t) => {
      rows.forEach((r, i) => R.rise(g, t, tr[i], (g) => {
        const y = ys[i], rh = hs[i], solid = r.style !== 'dashed' && (r.style === 'solid' || i === 0), ink = solid ? onAccent(gr) : gr.ink;
        R.rr(g, 120, y, 1680, rh, 20);
        if (solid) { g.fillStyle = gr.accent; g.fill(); } else { g.lineWidth = 4; g.strokeStyle = gr.accent; g.setLineDash([16, 10]); g.stroke(); g.setLineDash([]); }
        const cy = y + rh / 2, mm = met(M(30));
        R.text(g, r.label || '', 160, cy + (mm.a - mm.d) / 2, M(30), ink, { upper: true, tracking: TRK });
        const l = lay[i], f = F(700, l.size), lh = l.size * 1.15, y0 = cy - (l.lines.length * lh) / 2;
        l.lines.forEach((ln, k) => R.text(g, ln, 346, bl(y0 + k * lh, f, lh), f, ink));
      }));
      if (gl) {
        g.save(); scaleAt(g, 960, glTop + glH / 2, 1 + 0.03 * tween(t, tG + 0.5, Math.max(0.5, s.t1 - tG - 0.5)));
        R.pop(g, t, tG, 960, glTop + glH / 2, (g) => {
          R.rr(g, 120, glTop, 1680, glH, 20); g.fillStyle = C.white; g.fill(); if (!gr.dark) { g.lineWidth = 3; g.strokeStyle = C.mid; g.stroke(); }
          const cy = glTop + glH / 2, mm = met(M(30)); const lw = gl.label ? R.text(g, gl.label, 160, cy + (mm.a - mm.d) / 2, M(30), C.mid, { upper: true, tracking: TRK }) : 0;
          if (gl.value) { let vs = 72; const vx = lw ? Math.max(350, 160 + lw + 40) : 160; while (vs > 40 && R.measure(g, gl.value, F(900, vs)) > 1760 - vx) vs -= 4; const m2 = met(F(900, vs)); R.text(g, gl.value, vx, cy + (m2.a - m2.d) / 2 + vs * 0.04, F(900, vs), C.navy); }
        });
        g.restore();
      }
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-decisions: decision cards. Optional portrait (320 x 400, radius 20, name strip) at 120,290 with a 34/700 role at top 720; a 40/800
  // accent heading at 1000,280; cards 800 wide from top 360 (120 px pitch): "decided" is solid accent with a tick, "open" a 3 px amber
  // border, amber text and an amber .12 fill; a dashed mono footnote chip at top 780.
  // Without a portrait the cards use the whole width: one to three cards in one column, four or five in two columns (cards 1..3 left,
  // the rest right); the type steps 48 -> 30 (up to 3 lines a card), every card has the same height (the even share of the free height,
  // up to 170 px, text centred), the heading is 48 px, and the footnote chip sits 28 px under the lowest card.
  S['story-decisions'] = (L, s, api) => {
    const X = ctx(L, s, api, 'navy'), { gr } = X;
    const its = capN(s.items, 5, 'items'), hasP = !!(s.portrait || s.name), im = asset(api, s.portrait), n = its.length;
    const tH = X.headline(s.headline, s.headlineCue), top = X.contentTop;
    const txtOf = (it) => (it.state === 'decided' ? '✓ ' : '') + (it.text || '');
    const tc = X.spread(its), tP = X.cue(s.portraitCue, (tH || s.t0) + 0.3), tR = X.cue(s.roleCue, tP + 0.5), tHd = X.cue(s.headingCue, (tc[0] || s.t0 + 1) - 0.4) - 0.2;
    const tF = s.footnote ? X.cue(s.footnote.cue, Math.max(...tc, s.t0) + 1) : 0;
    const roleL = capLines(lines(G0, s.role || '', F(700, 34), 700), 3, F(700, 34), 700, 'role'), ptH = Math.min(400, 700 - top);
    const padX = 28, hasFn = !!(s.footnote && s.footnote.text);
    let cards, fs, headF, headY, fnX, fnY, fnW;
    if (hasP) {
      const cx = 1000, cw = 800; fs = 32; const lh = fs * 1.2;
      const lay = its.map((it) => capLines(lines(G0, txtOf(it), F(700, fs), cw - padX * 2 - 6), 3, F(700, fs), cw - padX * 2 - 6, 'decision'));
      const hts = lay.map((l) => l.length * lh + 40 + 6);
      headY = top - 10; headF = 40; const y0 = s.heading ? headY + 80 : headY;
      const ys = []; let yy = y0; hts.forEach((h) => { ys.push(yy); yy += Math.max(120, h + 38); });
      const scale = yy > 860 ? (860 - y0) / (yy - y0) : 1; for (let i = 0; i < ys.length; i++) ys[i] = y0 + (ys[i] - y0) * scale;
      fnY = Math.max(780, Math.min(860, yy * scale + y0 * (1 - scale))); fnX = cx; fnW = cw;
      cards = its.map((it, i) => ({ x: cx, y: ys[i], w: cw, h: hts[i], ls: lay[i], ty: ys[i] + 23 }));
    } else {
      headF = 48; headY = top - 10;
      const cols = n >= 4 ? 2 : 1, k = Math.ceil(n / cols), colIdx = cols === 1 ? [its.map((_, i) => i)] : [its.slice(0, k).map((_, i) => i), its.slice(k).map((_, i) => k + i)];
      const cw = cols === 1 ? 1680 : (1680 - 40) / 2, gapY = 22, y0 = s.heading ? headY + headF * 1.2 + 34 : headY;
      const bottom = hasFn ? 900 - 62 - 28 : 900, room = bottom - y0;
      let pick = null;
      for (let z = 48; z >= 30 && !pick; z -= 2) {
        const ls = its.map((it) => lines(G0, txtOf(it), F(700, z), cw - padX * 2)), hs = ls.map((l) => Math.ceil(l.length * z * 1.2 + 44));
        const ok = ls.every((l) => l.length <= 3) && k * Math.max(...hs) + (k - 1) * gapY <= room;
        if (ok) pick = { z, ls, hs };
      }
      if (!pick) { const z = 30, ls = its.map((it) => capLines(lines(G0, txtOf(it), F(700, z), cw - padX * 2), 3, F(700, z), cw - padX * 2, 'decision')); pick = { z, ls, hs: ls.map((l) => Math.ceil(l.length * z * 1.2 + 44)) }; }
      fs = pick.z;
      // balanced: every card in a column gets the same height (the even share, up to 170 px, never less than its text)
      // balanced: every card has the same height, the even share of the room (up to 170 px), never less than the tallest text
      const evenH = Math.max(Math.max(...pick.hs), Math.min(170, (room - (k - 1) * gapY) / Math.max(1, k)));
      cards = []; let lowest = y0;
      colIdx.forEach((ix, c) => {
        let y = y0; ix.forEach((i, r) => { const h = Math.max(evenH, pick.hs[i]); cards[i] = { x: 120 + c * (cw + 40), y, w: cw, h, ls: pick.ls[i], ty: y + h / 2 - (pick.ls[i].length * fs * 1.2) / 2 }; y += h + gapY; lowest = Math.max(lowest, y - gapY); });
      });
      fnX = 120; fnW = 1680; fnY = Math.min(900 - 62, lowest + 28);
    }
    const lh = fs * 1.2, headT = s.heading ? ellip(s.heading, F(800, headF), hasP ? 800 : 1680, 'heading') : '';
    const fnT = hasFn ? ellip(s.footnote.text, M(30), (fnW - 60) / 1.2, 'footnote') : '', fnTW = fnT ? R.measure(G0, fnT, M(30), TRK, true) + 52 : 0;
    X.draw((g, t) => {
      if (hasP) {
        R.pop(g, t, tP, 280, top + ptH / 2, (g) => { cover(g, im, 120, top, 320, ptH, 20); nameStrip(g, s.name, 120, top, 320, ptH, 20, 34, 18); });
        roleL.forEach((ln, k) => R.rise(g, t, tR + k * 0.05, (g) => R.text(g, ln, 120, bl(top + ptH + 30 + k * 42.5, F(700, 34), 42.5), F(700, 34), gr.ink)));
      }
      if (headT) R.rise(g, t, tHd, (g) => R.text(g, headT, hasP ? 1000 : 120, bl(headY, F(800, headF)), F(800, headF), gr.accent));
      its.forEach((it, i) => R.rise(g, t, tc[i], (g) => {
        const dec = it.state === 'decided', c = cards[i];
        R.rr(g, c.x, c.y, c.w, c.h, hasP ? 12 : 16);
        if (dec) { g.fillStyle = gr.accent; g.fill(); } else { g.fillStyle = 'rgba(232,163,23,0.12)'; g.fill(); g.lineWidth = 3; g.strokeStyle = gr.dark ? AMBER.dark : AMBER.line; g.stroke(); }
        const col = dec ? onAccent(gr) : amber(gr), f = F(700, fs);
        c.ls.forEach((ln, k) => R.text(g, ln, c.x + padX, bl(c.ty + k * lh, f, lh), f, col));
      }));
      if (fnT) R.pop(g, t, tF, fnX + fnTW / 2, fnY + 31, (g) => tag(g, fnT, fnX, fnY, { font: M(30), h: 62, padX: 26, r: 12, upper: true, tracking: TRK, color: gr.accent, stroke: gr.accent, lw: 3, dash: [10, 8] }));
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-rhythm: day / evening / morning panels (520 x 560, radius 24, padding 40, at x 120 / 700 / 1280, top 300): day is white, evening
  // navy, morning #FFE8B0; a 150 px sun / moon / sunrise icon, title 56/900, text 34/600. Each panel pops on its cue - .1; the sun turns
  // 90° over 8 s.
  const ICONS = {
    day: (g, x, y, k, ang) => { g.save(); g.translate(x + 75 * k, y + 75 * k); g.rotate(ang); g.fillStyle = '#F5B400'; g.beginPath(); g.arc(0, 0, 34 * k, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#F5B400'; g.lineWidth = 9 * k; g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(48 * k * Math.cos(a), 48 * k * Math.sin(a)); g.lineTo(66 * k * Math.cos(a), 66 * k * Math.sin(a)); g.stroke(); } g.restore(); },
    evening: (g, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = C.pale; g.fill(new Path2D('M98 22 A 58 58 0 1 0 128 104 A 46 46 0 1 1 98 22 Z')); g.restore(); },
    morning: (g, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#F5B400'; g.fill(new Path2D('M20 110 A 55 55 0 0 1 130 110 Z')); g.strokeStyle = C.navy; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(8, 118); g.lineTo(142, 118); g.stroke(); g.restore(); },
  };
  ICONS.night = ICONS.evening;
  const PANEL = { day: [C.white, C.navy], evening: [C.navy, C.white], night: [C.navy, C.white], morning: ['#FFE8B0', C.navy] };
  S['story-rhythm'] = (L, s, api) => {
    const X = ctx(L, s, api, 'sky'), { gr } = X;
    const ps = capN(s.panels, 4, 'panels'), n = Math.max(1, ps.length);
    const tH = X.headline(s.headline, s.headlineCue), top = X.contentTop + 10;
    const pw = Math.min(520, (1680 - 60 * (n - 1)) / n), ph = Math.min(560, 900 - top), tc = X.spread(ps).map((x) => x - 0.1);
    const lay = ps.map((p) => ({ t: fitLines(p.title || '', 900, 56, 36, pw - 80, 1), v: capLines(lines(G0, p.text || '', F(600, 34), pw - 80), 6, F(600, 34), pw - 80, 'panel text') }));
    X.draw((g, t) => {
      ps.forEach((p, i) => {
        const x = 120 + i * (pw + 60), kind = PANEL[p.kind] ? p.kind : ['day', 'evening', 'morning'][i % 3], [bg, ink] = PANEL[kind];
        R.pop(g, t, tc[i], x + pw / 2, top + ph / 2, (g) => {
          R.rr(g, x, top, pw, ph, 24); g.fillStyle = bg; g.fill();
          if (bg.toLowerCase() === String(gr.bg).toLowerCase() || (bg === C.white && gr.name === 'light')) { g.lineWidth = 3; g.strokeStyle = gr.soft; g.stroke(); }
          ICONS[kind](g, x + 40, top + 40, 1, (Math.PI / 2) * tween(t, tc[i] + 0.1, 8));
          const tt = lay[i].t; R.text(g, tt.lines[0] || '', x + 40, bl(top + 40 + 150 + 24, F(900, tt.size)), F(900, tt.size), ink);
          lay[i].v.forEach((ln, k) => R.text(g, ln, x + 40, bl(top + 40 + 150 + 24 + 68 + 18 + k * 44, F(600, 34), 44), F(600, 34), ink));
        });
      });
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-number: the centred big number. Without dots: 380/900 centred at top 190 (line-height .9) with a mono 40 accent caption at top
  // 756 and an optional note at 824. With dots: 440/900 -.04em in a box at 160,210, mono caption at 168,710, note at 168,840, and a dot
  // grid at 1080,230 (46 px rings, 4 px soft, 74 px pitch, 9 per row) that pops (.35 -> 1, .26 s power2.out, .021 s apart) on the cue;
  // on fillCue the first "filled" dots fill with accent (power4.out, .03 s apart) and lift 9 px; a mono legend at 1080,786.
  // The counter steps 0 -> value every .075 s from the cue.
  S['story-number'] = (L, s, api) => {
    const X = ctx(L, s, api, 'light'), { gr } = X;
    const dots = s.dots && s.dots.count ? s.dots : null, raw = s.value != null ? String(s.value) : '';
    const num = /^-?[\d,]*\.?\d+$/.test(raw.replace(/,/g, '')) && s.countUp !== false ? Number(raw.replace(/,/g, '')) : null;
    const pre = s.prefix || '', suf = s.suffix || '';
    const tN = X.cue(s.cue, s.t0 + 0.4), tC = X.cue(s.captionCue, tN + 0.8), tNo = X.cue(s.noteCue, tC + 1);
    const steps = num != null ? (() => { const out = [], k = 16; for (let i = 0; i <= k; i++) out.push(Math.round(num * (1 - (1 - i / k) ** 2) * 10 ** decimals(raw)) / 10 ** decimals(raw)); return out; })() : null;
    const stp = steps ? clampDur(tN, 0.075 * (steps.length - 1), Math.min(X.vEnd, s.t1 - 0.3)) / (steps.length - 1) : 0;   // last step lands by the voice end
    const show = (t) => (steps ? pre + fmtNum(steps[stp > 0 ? Math.max(0, Math.min(steps.length - 1, Math.floor((t - tN) / stp))) : steps.length - 1], decimals(raw)) + suf : pre + raw + suf);
    const full = pre + (num != null ? fmtNum(num, decimals(raw)) : raw) + suf;
    let sz = dots ? 440 : 380; const maxW = dots ? 860 : 1680; while (sz > 120 && R.measure(G0, full, F(900, sz), dots ? -0.04 : -0.03) > maxW) sz -= 8;
    const cap = s.caption || '', note = s.note || '';
    // dot grid
    let gd = null; if (dots) {
      if (dots.count > 400) warn(`dots.count ${dots.count} drawn as 400 dots`); const N = Math.min(400, dots.count), cols = N <= 63 ? 9 : Math.ceil(Math.sqrt(N * 666 / 518)), rws = Math.ceil(N / cols), p = Math.min(74, 666 / cols, 518 / rws), d = Math.round(p * 46 / 74);
      gd = { N, cols, p, d, f: Math.min(N, dots.filled || 0), tD: X.cue(dots.cue, tN), tF: X.cue(dots.fillCue, tN + 1.6) };
      gd.tL = X.cue(dots.labelCue, gd.tF + 0.4);
      // the numeral baseline; the caption sits 80 px under it and the note 74 px under the caption; the legend 56 px under the last dot row
      gd.base = bl(210 + 210 - sz * 0.46, F(900, sz), sz * 0.92); gd.capTop = Math.min(710, gd.base + 80); gd.noteTop = Math.min(840, gd.capTop + 74);
      gd.lblTop = Math.min(786, 230 + (rws - 1) * p + d + 56);
    }
    X.draw((g, t) => {
      if (dots) {
        R.rise(g, t, X.at(tN - 0.1), (g) => R.text(g, show(t), 160, bl(210 + 210 - sz * 0.46, F(900, sz), sz * 0.92), F(900, sz), gr.ink, { tracking: -0.04 }), 30, 0.3);
        if (cap) R.rise(g, t, tC, (g) => R.text(g, ellip(cap, M(40), 860), 168, bl(gd.capTop, M(40)), M(40), gr.accent, { upper: true, tracking: 0.14 }), 26, 0.35);
        if (note) R.rise(g, t, tNo, (g) => R.text(g, ellip(note, M(30), 1650), 168, bl(gd.noteTop, M(30)), M(30), gr.soft, { upper: true, tracking: 0.14 }), 26, 0.35);
        g.save(); scaleAt(g, 1080 + 333, 230 + 259, 1 + 0.05 * tween(t, gd.tF + 0.6, 3.7));
        for (let i = 0; i < gd.N; i++) {
          const u = R.prog(t, gd.tD + i * 0.021, 0.26); if (u <= 0) continue;
          const fu = i < gd.f ? R.prog(t, gd.tF + i * 0.03, 0.3) : 0, lift = i < gd.f ? -9 * E.p4o(R.prog(t, gd.tF + 0.05 + i * 0.03, 0.3)) : 0;
          const x = 1080 + (i % gd.cols) * gd.p + gd.d / 2, y = 230 + Math.floor(i / gd.cols) * gd.p + gd.d / 2 + lift, k = 0.35 + 0.65 * o2(u);
          g.save(); g.globalAlpha = u; g.translate(x, y); g.scale(k, k);
          g.beginPath(); g.arc(0, 0, gd.d / 2 - 2, 0, Math.PI * 2); g.lineWidth = Math.max(2, gd.d * 4 / 46); g.strokeStyle = gr.soft; g.stroke();
          if (fu > 0) { g.beginPath(); g.arc(0, 0, (gd.d / 2 - 6) * E.p4o(fu), 0, Math.PI * 2); g.fillStyle = gr.accent; g.fill(); }
          g.restore();
        }
        g.restore();
        if (dots.label) R.rise(g, t, gd.tL, (g) => R.text(g, ellip(dots.label, M(30), 740), 1080, bl(gd.lblTop, M(30)), M(30), gr.accent, { upper: true, tracking: 0.14 }), 26, 0.35);
      } else {
        const capY = Math.max(756, 190 + sz * 0.9 + 60);
        R.punch(g, t, tN - 0.1, 960, 190 + sz * 0.45, (g) => R.text(g, show(t), 960, bl(190, F(900, sz), sz * 0.9), F(900, sz), gr.ink, { align: 'center', tracking: -0.03 }));
        if (s.segments > 0) {   // hour meter (s12): segments 272 x 28 at top 648 on a 298 pitch, paced between cue and segmentsEndCue
          const nS = Math.min(6, s.segments | 0), sw = 272, sp = 298, x0 = 960 - ((nS - 1) * sp + sw) / 2, tA = tN + 0.3, tB = X.cue(s.segmentsEndCue, tA + nS * 0.5);
          for (let i = 0; i < nS; i++) { const y = capY - 108; R.rr(g, x0 + i * sp, y, sw, 28, 14); g.fillStyle = gr.field; g.fill(); g.lineWidth = 2; g.strokeStyle = gr.soft; g.stroke();
            const u = E.p3o(R.prog(t, tA + (tB - tA) * i / nS, (tB - tA) / nS)); if (u > 0) { R.rr(g, x0 + i * sp, y, Math.max(28, sw * u), 28, 14); g.fillStyle = gr.accent; g.fill(); } }
        }
        if (cap) R.rise(g, t, tC, (g) => R.text(g, ellip(cap, M(40), 1680), 960, bl(capY, M(40)), M(40), gr.accent, { align: 'center', upper: true, tracking: 0.14 }), 26, 0.35);
        if (note) { const nl = capLines(lines(G0, note, F(500, 44), 1500), 2, F(500, 44), 1500, 'note'); nl.forEach((ln, k) => R.rise(g, t, tNo + k * 0.05, (g) => R.text(g, ln, 960, bl(capY + 68 + k * 55, F(500, 44), 55), F(500, 44), gr.ink, { align: 'center' }), 26, 0.35)); }
      }
    });
    X.finish();
  };

  // =====================================================================================================================
  // story-end: the end card on navy, held (give it "duration": 7 when it is silent): signature 90 px at 120,150, title 104/900 at top 330,
  // a mono 40 accent date line at top 480 and mono 28 soft credits (line-height 1.8) at top 600; they rise at +.3 / +.6 / +.9 s and the
  // title drifts to 1.03 over 6 s. No rail, no label.
  S['story-end'] = (L, s, api) => {
    const X = ctx(L, s, api, 'navy'), { gr } = X; X.noChrome = true;
    const title = s.title || '', tf = fitLines(title, 900, 104, 72, 1680, 2), extra = (tf.lines.length - 1) * tf.size;
    const date = s.date || '', credits = capN(s.credits, 7, 'credits').map((c) => ellip(c, M(28), 1680, 'credit'));
    const T = X.at(s.t0);
    X.draw((g, t) => {
      if (s.logo !== false && R.opt().signature !== false) R.signature(g, api, gr, 120, 150, 90);
      g.save(); scaleAt(g, 120, 330 + tf.size / 2, 1 + 0.03 * tween(t, T + 0.8, 6));
      tf.lines.forEach((ln, k) => R.rise(g, t, T + 0.3, (g) => R.text(g, ln, 120, bl(330 + k * tf.size, F(900, tf.size), tf.size), F(900, tf.size), gr.ink, { tracking: -0.02 })));
      g.restore();
      if (date) R.rise(g, t, T + 0.6, (g) => R.text(g, ellip(date, M(40), 1680), 124, bl(480 + extra, M(40)), M(40), gr.accent, { upper: true, tracking: TRK }));
      if (credits.length) R.rise(g, t, T + 0.9, (g) => credits.forEach((c, k) => R.text(g, c, 124, bl(600 + extra + k * 50.4, M(28), 50.4), M(28), gr.soft, { upper: true, tracking: TRK })));
    });
    X.finish();
  };

  K.addScenes(S);
})();
