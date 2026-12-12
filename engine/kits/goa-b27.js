/* goa-b27 — the Government of Alberta "Budget 2027" slide-video family: the business case review videos (mostly white slides with
 * navy openers) and the Minister briefing (all navy). Every slide carries the bottom NARRATION band (the "blue banner": a 3 px #00B6ED
 * top rule over #EAF6FE on light slides or rgba(0,182,237,.12) on navy, a NARRATION label, the narration text sized by its length and
 * clamped at 7 lines). Slides change on hard cuts; each slide enters only through its own dcRise build-ins (.52 s,
 * cubic-bezier(.2,.7,.3,1), 20 px), bar grow-ins (dcGrowY .7 s) and line grow-ins (dcGrowX .8 s).
 * Re-created from the Budget 2027 template deck and its two video builders (read-only study), on the AIDE deck engine.
 *
 * Spec: { kit: "goa-b27", theme: "b27-review" | "b27-minister", kit_options: { kicker, signature, bandLabel, band, stepped }, scenes: [...] }
 * Fields shared by every type: eyebrow ("3 · System complexity", review frame), headline, ground ("white" | "navy", review theme only),
 * caption (band text; default = the narration as spoken), band (false hides it), logo (false hides it).
 * Cues: each element that builds in takes `cue` (an exact phrase of the narration, "word#2" = 2nd occurrence, or seconds from the
 * slide start). Without a cue an element builds on the original schedule: build k starts at 0, .34, .62, .90, 1.18, 1.46, 1.74 s.
 * Options: groupedbars legend (default: only for 2+ series); linechart yAxis / pointLabels / yFormat; statgrid, cards, facts lastRow
 * (a partial last row is centred unless "left").
 * Everything here is a pure function of t.
 */
(function () {
  const W = 1920, H = 1080, FAM = 'Archivo';
  const SIG = '../../engine/kits/assets/alberta-signature-white.png';
  const PAL = {
    light: { dark: false, bg: '#FFFFFF', eyebrow: '#0077CD', head: '#002C4E', body: '#2E3338', sub: '#4A4F55', mute: '#6B7178', subtitle: '#0077CD', foot: '#4A4F55',
      rule: '#D0D1DB', hair: '#E3E5EA', tile: '#EAF6FE', tileRule: '#0077CD', kick: '#0077CD', chip: '#F8F9FB', chipRule: '#00B6ED', icon: '#002C4E', accent: '#00B6ED',
      primary: '#0077CD', secondary: '#9AD7F9', grey: '#6B7178', neutral: '#D0D1DB', numeral: 'rgba(0,119,205,.22)', callout: '#EAF6FE', calloutRule: '#0077CD', calloutText: '#2E3338',
      callout2: '#EAF6FE', panel: '#F8F9FB', outline: '#D0D1DB', warnFill: '#F6E7E8', warn: '#9E2B33', valueA: '#002C4E', valueB: '#9E2B33', goal: '#002C4E', goalText: '#FFFFFF',
      invFill: '#002C4E', invRule: '#00B6ED', invKick: '#00B6ED', invHead: '#FFFFFF', invBody: '#CFEBFC', big: '#0077CD', dash: '#00B6ED', thHead: '#0077CD', tdMuted: '#4A4F55',
      band: '#EAF6FE', bandLabel: '#0077CD', bandText: '#2E3338', dot: '#00B6ED', cardKick: '#0077CD', cardBody: '#2E3338' },
    navy: { dark: true, bg: '#002C4E', eyebrow: '#00B6ED', head: '#FFFFFF', body: '#EAF6FE', sub: '#CFEBFC', mute: '#9AD7F9', subtitle: '#9AD7F9', foot: '#CFEBFC',
      rule: 'rgba(154,215,249,.35)', hair: 'rgba(154,215,249,.2)', tile: 'rgba(255,255,255,.06)', tileRule: '#00B6ED', kick: '#00B6ED', chip: 'rgba(255,255,255,.06)', chipRule: '#00B6ED',
      icon: '#9AD7F9', accent: '#00B6ED', primary: '#00B6ED', secondary: '#9AD7F9', grey: '#9AD7F9', neutral: 'rgba(154,215,249,.45)', numeral: 'rgba(0,182,237,.35)',
      callout: 'rgba(0,182,237,.14)', calloutRule: '#00B6ED', calloutText: '#EAF6FE', callout2: 'rgba(255,255,255,.08)', panel: 'rgba(255,255,255,.04)', outline: 'rgba(154,215,249,.35)',
      warnFill: 'rgba(158,43,51,.34)', warn: '#FF9AA0', valueA: '#FFFFFF', valueB: '#FF9AA0', goal: 'rgba(0,182,237,.14)', goalText: '#FFFFFF',
      invFill: 'rgba(0,182,237,.16)', invRule: '#00B6ED', invKick: '#00B6ED', invHead: '#FFFFFF', invBody: '#EAF6FE', big: '#00B6ED', dash: '#00B6ED', thHead: '#9AD7F9', tdMuted: '#CFEBFC',
      band: 'rgba(0,182,237,.12)', bandLabel: '#00B6ED', bandText: '#EAF6FE', dot: '#00B6ED', cardKick: '#9AD7F9', cardBody: '#EAF6FE' },
  };
  const NAVY_TYPES = { title: 1, section: 1, statement: 1, bignumber: 1, close: 1 };
  const DEL = [0, 0.34, 0.62, 0.9, 1.18, 1.46, 1.74];   // [data-b="1".."7"] animation-delay

  // ---------- runtime state (bound per scene build) ----------
  let A = null, OPT = {}, MIN = false, G0 = null;
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const font = (w, s) => `${w} ${Math.round(s * 100) / 100}px "${FAM}"`;
  const g0 = () => (G0 ||= document.createElement('canvas').getContext('2d'));
  const MET = new Map();
  function met(w, s) {   // CSS "normal" line box: font ascent + descent
    const k = w + '/' + s; if (MET.has(k)) return MET.get(k);
    const g = g0(); g.font = font(w, s); const m = g.measureText('Hg'); const r = { a: m.fontBoundingBoxAscent || s * 0.9, d: m.fontBoundingBoxDescent || s * 0.22 };
    MET.set(k, r); return r;
  }
  function tw(str, w, s, tr = 0) { const g = g0(); g.font = font(w, s); g.letterSpacing = (tr * s) + 'px'; const v = g.measureText(str).width; g.letterSpacing = '0px'; return v; }
  // CSS ch unit. Regular weight is fitted to the reference band wraps (Archivo '0' = .5705 em: 78ch at 24 px = 1068 px, 110ch at 25 px = 1569 px);
  // the canvas build of the font measures '0' a little wider, so it is not used for 400. Bold weights use the measured '0' advance.
  const ch = (w, s) => (w < 600 ? 0.5705 * s : tw('0', w, s));
  function wrap(str, w, s, maxW, tr = 0) {
    const out = [];
    for (const para of String(str ?? '').split('\n')) {
      const words = para.split(/\s+/).filter(Boolean); let line = '';
      for (const x of words) { const tt = line ? line + ' ' + x : x; if (line && tw(tt, w, s, tr) > maxW) { out.push(line); line = x; } else line = tt; }
      if (line || !words.length) out.push(line);
    }
    return out.length ? out : [''];
  }
  function ellipsize(str, w, s, maxW) { let x = String(str); if (tw(x + '…', w, s) <= maxW) return x + '…'; while (x.length > 1 && tw(x + '…', w, s) > maxW) x = x.replace(/\s*\S+\s*$/, '') || x.slice(0, -1); return x + '…'; }
  // a text block: wrapped lines with a CSS line box (lh = multiple, or null for "normal")
  function T(str, o) {
    const w = o.w || 400, s = o.s, tr = o.tr || 0, up = !!o.upper, txt = up ? String(str ?? '').toUpperCase() : String(str ?? '');
    const m = met(w, s), lb = o.lh ? s * o.lh : m.a + m.d;
    let lines = o.maxW ? wrap(txt, w, s, o.maxW, tr) : txt.split('\n');
    if (o.clamp && lines.length > o.clamp) { lines = lines.slice(0, o.clamp); lines[o.clamp - 1] = ellipsize(lines[o.clamp - 1], w, s, o.maxW); }
    const width = Math.max(0, ...lines.map((l) => tw(l, w, s, tr)));
    return { lines, w, s, tr, lb, base: (lb - (m.a + m.d)) / 2 + m.a, h: lines.length * lb, width, color: o.color };
  }
  function drawT(g, b, x, y, o = {}) {
    if (!b) return; g.font = font(b.w, b.s); g.letterSpacing = (b.tr * b.s) + 'px'; g.fillStyle = o.color || b.color; g.textBaseline = 'alphabetic';
    b.lines.forEach((ln, i) => { const lw = o.align ? tw(ln, b.w, b.s, b.tr) : 0; const xx = o.align === 'right' ? x - lw : o.align === 'center' ? x - lw / 2 : x; g.fillText(ln, xx, y + i * b.lb + b.base); });
    g.letterSpacing = '0px';
  }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const fillR = (g, x, y, w, h, c, r = 0) => { g.fillStyle = c; if (r) { rr(g, x, y, w, h, r); g.fill(); } else g.fillRect(x, y, w, h); };

  // ---------- easing (CSS cubic-bezier) and the build-in vocabulary ----------
  function bez(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (u) => ((ax * u + bx) * u + cx) * u, Y = (u) => ((ay * u + by) * u + cy) * u, dX = (u) => (3 * ax * u + 2 * bx) * u + cx;
    return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let u = x; for (let i = 0; i < 8; i++) { const d = dX(u); if (Math.abs(d) < 1e-6) break; u -= (X(u) - x) / d; } u = cl(u); return Y(u); };
  }
  const EZ = bez(0.2, 0.7, 0.3, 1), EASE = bez(0.25, 0.1, 0.25, 1);
  const rise = (g, t, at, fn) => { const u = (t - at) / 0.52; if (u <= 0) return; const e = EZ(Math.min(1, u)); g.save(); g.globalAlpha *= e; g.translate(0, 20 * (1 - e)); fn(g); g.restore(); };   // dcRise
  const fade = (g, t, at, dur, fn) => { const u = (t - at) / dur; if (u <= 0) return; g.save(); g.globalAlpha *= EASE(Math.min(1, u)); fn(g); g.restore(); };   // dcFade
  const growY = (t, at) => 0.04 + 0.96 * EZ(cl((t - at) / 0.7));   // dcGrowY scale (origin bottom); "both" fill holds .04 before the delay
  const growX = (t, at) => 0.02 + 0.98 * EZ(cl((t - at) / 0.8));   // dcGrowX scale (origin left)

  // ---------- icons for chips (line icons on a 24 grid, drawn at 52 px) ----------
  const IC = {
    document: [[[6, 3], [14, 3], [19, 8], [19, 21], [6, 21], [6, 3]], [[14, 3], [14, 8], [19, 8]], [[9, 12], [16, 12]], [[9, 15], [16, 15]], [[9, 18], [14, 18]]],
    signpost: [[[12, 2], [12, 22]], [[5, 5], [17, 5], [20, 7.5], [17, 10], [5, 10], [5, 5]], [[19, 12], [7, 12], [4, 14.5], [7, 17], [19, 17], [19, 12]], [[9, 22], [15, 22]]],
    network: { circles: [[12, 5, 2.5], [5, 19, 2.5], [19, 19, 2.5]], paths: [[[12, 7.5], [12, 12]], [[12, 12], [6.5, 17]], [[12, 12], [17.5, 17]]] },
    people: { circles: [[8, 7, 3], [17, 8, 2.5]], paths: [[[2, 20], [2.5, 16], [5, 13.5], [8, 13], [11, 13.5], [13.5, 16], [14, 20]], [[15, 13.2], [17, 13], [19.5, 13.8], [21.5, 16.5], [22, 20]]] },
    chart: [[[3, 3], [3, 21], [21, 21]], [[7, 17], [7, 13]], [[11, 17], [11, 9]], [[15, 17], [15, 11]], [[19, 17], [19, 6]]],
    shield: [[[12, 2.5], [20, 5.5], [20, 11], [18.5, 16], [12, 21.5], [5.5, 16], [4, 11], [4, 5.5], [12, 2.5]], [[8.5, 12], [11, 14.5], [15.5, 9.5]]],
    calendar: [[[3, 5], [21, 5], [21, 21], [3, 21], [3, 5]], [[3, 9.5], [21, 9.5]], [[8, 2.5], [8, 7]], [[16, 2.5], [16, 7]], [[7, 13.5], [9, 13.5]], [[11, 13.5], [13, 13.5]], [[15, 13.5], [17, 13.5]], [[7, 17], [9, 17]]],
    money: { circles: [[12, 12, 9.5]], paths: [[[15, 8.5], [13.5, 7.6], [11, 7.6], [9.2, 8.8], [9.2, 10.6], [11, 11.6], [13.4, 12.3], [15, 13.4], [15, 15.4], [13, 16.5], [10.5, 16.4], [9, 15.5]], [[12, 5.5], [12, 7.6]], [[12, 16.5], [12, 18.5]]] },
    check: { circles: [[12, 12, 9.5]], paths: [[[7.5, 12.5], [10.5, 15.5], [16.5, 9]]] },
    gear: { circles: [[12, 12, 3.2], [12, 12, 7.5]], paths: [[[12, 1.8], [12, 4.5]], [[12, 19.5], [12, 22.2]], [[1.8, 12], [4.5, 12]], [[19.5, 12], [22.2, 12]], [[4.8, 4.8], [6.7, 6.7]], [[17.3, 17.3], [19.2, 19.2]], [[4.8, 19.2], [6.7, 17.3]], [[17.3, 6.7], [19.2, 4.8]]] },
    building: [[[4, 21], [4, 7], [12, 3], [20, 7], [20, 21]], [[2, 21], [22, 21]], [[8, 10], [8, 18]], [[12, 10], [12, 18]], [[16, 10], [16, 18]]],
    clock: { circles: [[12, 12, 9.5]], paths: [[[12, 6.5], [12, 12], [16, 14]]] },
  };
  function drawIcon(g, name, x, y, size, color) {
    const asset = A.TL.assets && A.TL.assets[name];
    if (asset && asset.src) { const im = A.img(asset.src); if (im) { const k = Math.min(size / (im.naturalWidth || size), size / (im.naturalHeight || size)), w = (im.naturalWidth || size) * k, h = (im.naturalHeight || size) * k; g.drawImage(im, x + (size - w) / 2, y + (size - h) / 2, w, h); } return; }
    const d = IC[name] || IC.document, k = size / 24; g.save(); g.strokeStyle = color; g.lineWidth = 1.6; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const p of (Array.isArray(d) ? d : d.paths || [])) { g.beginPath(); p.forEach(([px, py], i) => (i ? g.lineTo(x + px * k, y + py * k) : g.moveTo(x + px * k, y + py * k))); g.stroke(); }
    for (const c of d.circles || []) { g.beginPath(); g.arc(x + c[0] * k, y + c[1] * k, c[2] * k, 0, Math.PI * 2); g.stroke(); }
    g.restore();
  }

  // ---------- the Alberta signature (white PNG; tinted black for light slides, like alberta-signature.png) ----------
  let DARKLOGO = null;
  function logo(g, x, y, w, dark) {
    const im = A.img(SIG); if (!im) return; const iw = im.naturalWidth || 275, ih = im.naturalHeight || 77, h = w * ih / iw;
    if (!dark) { if (!DARKLOGO) { const c = document.createElement('canvas'); c.width = iw; c.height = ih; const cg = c.getContext('2d'); cg.drawImage(im, 0, 0); cg.globalCompositeOperation = 'source-in'; cg.fillStyle = '#000000'; cg.fillRect(0, 0, iw, ih); DARKLOGO = c; } g.drawImage(DARKLOGO, x, y, w, h); }
    else g.drawImage(im, x, y, w, h);
    return h;
  }

  // ---------- the NARRATION band ----------
  function bandOf(s, P) {
    if (OPT.band === false || s.band === false) return null;
    const text = s.caption != null ? String(s.caption) : (s.words || []).map((w) => w.w).join(' ').replace(/\s+([,.;:!?])/g, '$1').trim();
    let fs, lh, maxW, clamp;
    if (MIN) { fs = 24; lh = 1.42; maxW = 78 * ch(400, 24); clamp = 12; }   // Minister: 24 px, 78ch, unclamped in the original (12 lines here so the slide survives)
    else { const n = text.length; fs = n <= 420 ? 25 : n <= 560 ? 22 : n <= 700 ? 20 : 18; lh = 1.36; maxW = Math.min(1728, 110 * ch(400, fs)); clamp = 7; }
    const label = T(OPT.bandLabel || 'Narration', { w: 700, s: 20, tr: 0.16, upper: true });
    const body = text ? T(text, { w: 400, s: fs, lh, maxW, clamp }) : null;
    const h = Math.max(150, 3 + 22 + label.h + 8 + (body ? body.h : 0) + 26);
    return { label, body, h, top: H - h };
  }
  function drawBand(g, t, c) {
    const b = c.band; if (!b) return; const P = c.P;
    fade(g, t, c.t0 + 0.2 - (c.first ? 1.25 : 0), 0.6, (g) => {
      fillR(g, 0, b.top, W, b.h, P.dark ? P.bg : '#FFFFFF'); fillR(g, 0, b.top, W, b.h, P.band); fillR(g, 0, b.top, W, 3, '#00B6ED');
      drawT(g, b.label, 96, b.top + 25, { color: P.bandLabel });
      if (b.body) drawT(g, b.body, 96, b.top + 25 + b.label.h + 8, { color: P.bandText });
    });
  }

  // ---------- scene context ----------
  function ctxOf(s, kind) {
    const navy = MIN ? true : s.ground ? s.ground === 'navy' : !!NAVY_TYPES[kind];
    const P = PAL[navy ? 'navy' : 'light'];
    const first = A.SC[0] === s && s.t0 <= 0.01;
    const c = { s, kind, P, navy, t0: s.t0, first };
    // build time: a cue, else the template's data-b delay; on the first slide early builds are pulled back so frame 0 is finished
    // Cue rules: (1) the lead item of a group (o.lead) keeps the template schedule when its cue lands later than 1.5 s into the slide, so the
    // content region is never held empty; (2) a cued build always finishes at least 2 s before the cut (o.dur = its build length).
    c.at = (slot, cue, base, o = {}) => {
      const fb = s.t0 + (base != null ? base : DEL[Math.min(Math.max(0, slot), 6)]); let v = fb;
      if (cue != null && cue !== '') {
        v = A.cueAt(s, cue, fb);
        if (o.lead && v > s.t0 + 1.5) v = fb;
        const late = (s.t1 != null ? s.t1 : Infinity) - 2 - (o.dur || 0.52); if (v > late) v = Math.max(fb, late);
      }
      if (first && v < s.t0 + 1.2) v -= 1.25; return v;
    };
    c.seq = (list, slot0, o = {}) => list.map((x, i) => c.at(slot0 + i, x && x.cue, null, { ...o, lead: i === 0 }));
    c.band = bandOf(s, P);
    c.bandTop = c.band ? c.band.top : H;
    c.tq = (t) => (OPT.stepped && t - s.t0 < 2.5 && t >= s.t0 ? s.t0 + Math.floor((t - s.t0) * 8) / 8 : t);   // the mp4s sample build-ins at 8 fps
    return c;
  }
  // a partial last row of a grid (statgrid, cards, facts) is centred under the full rows; lastRow: "left" keeps the template's left start
  const rowOff = (s, len, n, r, pitch) => { const rn = Math.min(n, len - r * n); return rn < n && s.lastRow !== 'left' ? (n - rn) * pitch / 2 : 0; };
  const items = (arr) => (Array.isArray(arr) ? arr : []).map((x) => (x && typeof x === 'object' ? x : { text: x }));

  // ---------- frames ----------
  // Review content slide: padding 64 96 0; header row (eyebrow 27/700/.12em + 150 px logo at the right), h2 58/800 (margin 18), then
  // the content region (flex:1, own padding) above the band.
  // Minister slide: navy, 220 px white logo top left + right kicker 22 px .14em #9AD7F9; h1 60/800 (data-b 1) and the body centred.
  // Hero slide (title, close; review theme): padding 72 96 0, 240 px logo top left, the block pinned to the band.
  function build(kind, fn) {
    return (L, s, api) => {
      A = api; OPT = api.TL.kit_options || {}; MIN = !!api.TH.minister;
      const c = ctxOf(s, kind), P = c.P, spec = fn(c);
      const showLogo = OPT.signature !== false && s.logo !== false;
      L.bgFn = (g) => { g.fillStyle = P.bg; g.fillRect(0, 0, W, H); };
      const ops = [];   // (g, t) painters
      if (MIN) {
        const kick = OPT.kicker ? T(OPT.kicker, { w: 400, s: 22, tr: 0.14, upper: true }) : null, lh = 220 * 77 / 275;
        ops.push((g) => { if (showLogo) logo(g, 96, 64, 220, true); if (kick) drawT(g, kick, 1824, 64 + (lh - kick.h) / 2, { align: 'right', color: '#9AD7F9' }); });
        const top = 64 + lh, bot = c.bandTop, head = !spec.ownHead && s.headline ? T(s.headline, { w: 800, s: 60, lh: 1.05, tr: -0.02, maxW: 1728 }) : null;
        const hh = head ? head.h + 30 : 0, avail = bot - top - hh - (spec.stretch ? 60 : 0);
        const body = spec.lay({ x: 96, w: 1728, h: spec.stretch ? Math.min(avail, 600) : avail }, head ? 1 : 0);
        const tot = hh + body.h, k = tot > bot - top - 16 ? (bot - top - 16) / tot : 1, y0 = top + (bot - top - tot * k) / 2;
        const tH = c.at(0, s.headlineCue);
        ops.push((g, t) => { g.save(); if (k < 1) { g.translate(96, y0); g.scale(k, k); g.translate(-96, -y0); }
          if (head) rise(g, t, tH, (g) => drawT(g, head, 96, y0, { color: P.head })); body.draw(g, t, y0 + hh); g.restore(); });
      } else if (spec.hero) {
        ops.push((g) => { if (showLogo) logo(g, 96, 72, 240, P.dark); });
        const body = spec.lay({ x: 96, w: 1728, h: c.bandTop - 160 }, 0), y0 = c.bandTop - spec.padBottom - body.h;
        ops.push((g, t) => body.draw(g, t, Math.max(150, y0)));
      } else {
        const eb = s.eyebrow ? T(s.eyebrow, { w: 700, s: 27, tr: 0.12, upper: true, maxW: 1728 - 190 }) : null;
        ops.push((g) => { if (eb) drawT(g, eb, 96, 64, { color: P.eyebrow }); if (showLogo) logo(g, 1674, 64, 150, P.dark); });
        let top = 64 + Math.max(42, eb ? eb.h : 0);
        if (!spec.ownHead && s.headline) {
          const h2 = T(s.headline, { w: 800, s: spec.headSize || 58, lh: 1.05, tr: -0.02, maxW: 1728 });
          const y = top + (spec.headGap ?? 18); ops.push((g) => drawT(g, h2, 96, y, { color: P.head })); top = y + h2.h;
        }
        const r0 = top + (spec.padTop ?? 34), r1 = c.bandTop - (spec.padBottom ?? 44), avail = Math.max(120, r1 - r0);
        const body = spec.lay({ x: 96, w: 1728, h: avail }, 0);
        const k = body.h > avail ? avail / body.h : 1, y0 = spec.align === 'top' || k < 1 ? r0 : r0 + (avail - body.h) / 2;
        ops.push((g, t) => { g.save(); if (k < 1) { g.translate(96, y0); g.scale(k, k); g.translate(-96, -y0); } body.draw(g, t, y0); g.restore(); });
      }
      api.addFn(L, s.t0, (g, t) => { const tt = c.tq(t); for (const op of ops) op(g, tt); drawBand(g, tt, c); });
    };
  }

  // shared pieces
  const dashRow = (c, text, w, maxW, o = {}) => {   // 44x4 cyan dash, gap 20, 26 px text
    const b = T(text, { w: 400, s: 26, lh: o.lh, maxW: maxW - 64, color: o.color || c.P.foot }), h = Math.max(4, b.h);
    return { h, draw: (g, x, y) => { fillR(g, x, y + (o.top != null ? o.top : (h - 4) / 2), 44, 4, c.P.dash, 2); drawT(g, b, x + 64, y); } };
  };
  const callout = (c, text, maxW, o = {}) => {   // padding 28 32, 6 px cyan left rule
    const b = T(text, { w: 400, s: o.s || 26, lh: 1.45, maxW: maxW - 70, color: c.P.calloutText }), h = 56 + b.h, wd = Math.min(maxW, b.width + 70);
    return { h, w: o.fullW ? maxW : maxW, draw: (g, x, y) => { fillR(g, x, y, o.fullW ? maxW : maxW, h, o.fill || c.P.callout); fillR(g, x, y, 6, h, c.P.calloutRule); drawT(g, b, x + 38, y + 28); }, _w: wd };
  };

  // ---------- scene types ----------
  const S = {};

  // title (1.1): kicker 27/700/.14em cyan, h1 88/800 lh 1.02 -.025em (22ch), sub 30 lh 1.4 #9AD7F9 (44ch), footer row with hairline + dash.
  S.title = (c) => {
    const s = c.s, P = c.P, big = MIN ? 84 : 88;
    return { hero: true, ownHead: true, padBottom: 20, lay: (box) => {
      const k = s.kicker ? T(s.kicker, { w: 700, s: 27, tr: 0.14, upper: true, maxW: box.w }) : null;
      const h1 = T(s.headline || s.title || '', { w: 800, s: big, lh: 1.02, tr: -0.025, maxW: Math.min(box.w, 22 * ch(800, big)) });
      const sub = s.subtitle ? T(s.subtitle, { w: 400, s: MIN ? 32 : 30, lh: 1.4, maxW: Math.min(box.w, (MIN ? 50 : 44) * ch(400, MIN ? 32 : 30)) }) : null;
      const ft = s.footer ? dashRow(c, s.footer, box.w, box.w) : null;
      const h = (k ? k.h + 22 : 0) + h1.h + (sub ? 26 + sub.h : 0) + (ft ? (MIN ? 40 : 44) + 2 + 24 + ft.h : 0);
      const tk = c.at(0, s.kickerCue), th = c.at(1, s.headlineCue), ts = c.at(2, s.subtitleCue), tf = c.at(3, s.footerCue);
      return { h, draw: (g, t, y) => {
        if (k) { rise(g, t, tk, (g) => drawT(g, k, box.x, y, { color: P.eyebrow })); y += k.h + 22; }
        const yh = y; rise(g, t, th, (g) => drawT(g, h1, box.x, yh, { color: P.head })); y += h1.h;
        if (sub) { const ys = y + 26; rise(g, t, ts, (g) => drawT(g, sub, box.x, ys, { color: P.subtitle })); y = ys + sub.h; }
        if (ft) { const yf = y + (MIN ? 40 : 44); rise(g, t, tf, (g) => { fillR(g, box.x, yf, box.w, 2, P.rule); ft.draw(g, box.x, yf + 26); }); }
      } };
    } };
  };

  // close (12.5): "Thank you." 120/800 lh 1 -.03em, then the hairline footer row (mt 40, pt 26).
  S.close = (c) => {
    const s = c.s, P = c.P;
    return { hero: true, ownHead: true, padBottom: 24, lay: (box) => {
      const h1 = T(s.headline || 'Thank you.', { w: 800, s: 120, lh: 1, tr: -0.03, maxW: box.w });
      const ft = s.footer ? dashRow(c, s.footer, box.w, box.w) : null;
      const h = h1.h + (ft ? 40 + 2 + 26 + ft.h : 0), th = c.at(0, s.headlineCue), tf = c.at(1, s.footerCue);
      return { h, draw: (g, t, y) => {
        rise(g, t, th, (g) => drawT(g, h1, box.x, y, { color: P.head }));
        if (ft) { const yf = y + h1.h + 40; rise(g, t, tf, (g) => { fillR(g, box.x, yf, box.w, 2, P.rule); ft.draw(g, box.x, yf + 28); }); }
      } };
    } };
  };

  // section opener (3.1): numeral 120/800 rgba(0,182,237,.35) (no build), h2 80/800 lh 1.04 -.025em (24ch), dash + 26 px note (70ch); gap 36.
  S.section = (c) => {
    const s = c.s, P = c.P;
    return { ownHead: true, padTop: 20, padBottom: 44, lay: (box) => {
      const num = s.number != null && s.number !== '' ? T(String(s.number), { w: 800, s: 120, lh: 1 }) : null;
      const h2 = T(s.headline || '', { w: 800, s: 80, lh: 1.04, tr: -0.025, maxW: Math.min(box.w, 24 * ch(800, 80)) });
      const note = s.note ? T(s.note, { w: 400, s: 26, lh: 1.45, maxW: Math.min(box.w, 70 * ch(400, 26)) - 64, color: P.foot }) : null;
      const h = (num ? num.h + 36 : 0) + h2.h + (note ? 36 + note.h : 0), th = c.at(0, s.headlineCue), tn = c.at(1, s.noteCue);
      return { h, draw: (g, t, y) => {
        if (num) { drawT(g, num, box.x, y, { color: P.numeral }); y += num.h + 36; }
        const yh = y; rise(g, t, th, (g) => drawT(g, h2, box.x, yh, { color: P.head })); y += h2.h + 36;
        if (note) rise(g, t, tn, (g) => { fillR(g, box.x, y + 18, 44, 4, P.dash, 2); drawT(g, note, box.x + 64, y); });
      } };
    } };
  };

  // statement / ask (2.3): h2 76/800 (22ch), callout rgba(0,182,237,.14) + 6 px cyan rule, padding 28 32, max 900, 26 px lh 1.45; column 1100, gap 40.
  S.statement = (c) => {
    const s = c.s, P = c.P;
    return { ownHead: true, padTop: 20, padBottom: 44, lay: (box) => {
      const colW = Math.min(box.w, 1100), h2 = T(s.headline || '', { w: 800, s: 76, lh: 1.05, tr: -0.02, maxW: Math.min(colW, 22 * ch(800, 76)) });
      const co = s.callout ? callout(c, s.callout, Math.min(900, colW)) : null;
      const h = h2.h + (co ? 40 + co.h : 0), th = c.at(0, s.headlineCue), tc = c.at(1, s.calloutCue);
      return { h, draw: (g, t, y) => { rise(g, t, th, (g) => drawT(g, h2, box.x, y, { color: P.head })); if (co) { const yc = y + h2.h + 40; rise(g, t, tc, (g) => co.draw(g, box.x, yc)); } } };
    } };
  };

  // big number (7.2): value 190/800 cyan lh .9 -.04em baseline-aligned (gap 28) with 40/800 white text (20ch, lh 1.15); callout rgba(255,255,255,.08), 80ch, 25 px.
  S.bignumber = (c) => {
    const s = c.s, P = c.P;
    return { ownHead: true, padTop: 24, padBottom: 44, lay: (box) => {
      const v = T(String(s.value ?? ''), { w: 800, s: 190, lh: 0.9, tr: -0.04 }), vw = v.width;
      const txt = s.text ? T(s.text, { w: 800, s: 40, lh: 1.15, maxW: Math.min(20 * ch(800, 40), box.w - vw - 28) }) : null;
      const rowTop = Math.max(0, txt ? txt.base - v.base : 0), rowH = Math.max(v.h + rowTop, txt ? v.base + rowTop - txt.base + txt.h : 0);
      const co = s.callout ? callout(c, s.callout, Math.min(box.w, 80 * ch(400, 25) + 70), { s: 25, fill: P.callout2 }) : null;
      const h = rowH + (co ? 40 + co.h : 0), tv = c.at(0, s.valueCue), tc = c.at(1, s.calloutCue);
      return { h, draw: (g, t, y) => {
        rise(g, t, tv, (g) => { const by = y + rowTop + v.base; drawT(g, v, box.x, y + rowTop, { color: P.big }); if (txt) drawT(g, txt, box.x + vw + 28, by - txt.base, { color: P.head }); });
        if (co) { const yc = y + rowH + 40; rise(g, t, tc, (g) => co.draw(g, box.x, yc)); }
      } };
    } };
  };

  // outcome cards + chips (1.2): cards 2-col gap 32, padding 34 36, #EAF6FE, 5 px #0077CD top rule, radius 0 0 10 10, kicker 25/700/.12em,
  // title 38/800 lh 1.15; then a lead line 24 px #4A4F55 and chips 3-col gap 24, padding 24 26, #F8F9FB, 4 px cyan left rule, 52 px icon, 26/700.
  S.outcomes = (c) => {
    const s = c.s, P = c.P, cards = items(s.cards).slice(0, 4), chips = items(s.chips).slice(0, 4);
    return { align: 'top', padTop: 38, padBottom: 44, lay: (box, slot0) => {
      const n = Math.max(1, cards.length), cw = (box.w - 32 * (n - 1)) / n;
      const cb = cards.map((x) => ({ k: x.kicker ? T(x.kicker, { w: 700, s: 25, tr: 0.12, upper: true, maxW: cw - 72 }) : null, t: T(x.title || x.text || '', { w: 800, s: 38, lh: 1.15, maxW: cw - 72 }) }));
      const ch_ = Math.max(0, ...cb.map((b) => 5 + 34 + (b.k ? b.k.h + 12 : 0) + b.t.h + 34));
      const m = Math.max(1, chips.length), pw = (box.w - 24 * (m - 1)) / m;
      const lead = s.lead ? T(s.lead, { w: 400, s: 24, maxW: box.w, color: P.sub }) : null;
      const pb = chips.map((x) => T(x.text || '', { w: 700, s: 26, maxW: pw - 52 - (x.icon === false ? 0 : 70) }));
      const phH = chips.length ? Math.max(52, ...pb.map((b) => b.h)) + 48 : 0;
      const grpH = (lead ? lead.h + (chips.length ? 18 : 0) : 0) + phH;
      const h = (cards.length ? ch_ : 0) + (cards.length && grpH ? 34 : 0) + grpH;
      const tc = c.seq(cards, slot0), tg = c.at(slot0 + cards.length, s.chipsCue);
      return { h, draw: (g, t, y) => {
        cards.forEach((x, i) => { const cx = box.x + i * (cw + 32), b = cb[i]; rise(g, t, tc[i], (g) => {
          fillR(g, cx, y, cw, ch_, P.tile, [0, 0, 10, 10]); fillR(g, cx, y, cw, 5, P.tileRule);
          let yy = y + 5 + 34; if (b.k) { drawT(g, b.k, cx + 36, yy, { color: P.kick }); yy += b.k.h + 12; } drawT(g, b.t, cx + 36, yy, { color: P.head }); }); });
        const gy = y + (cards.length ? ch_ + 34 : 0);
        if (grpH) rise(g, t, tg, (g) => {
          let yy = gy; if (lead) { drawT(g, lead, box.x, yy); yy += lead.h + 18; }
          chips.forEach((x, i) => { const px = box.x + i * (pw + 24); fillR(g, px, yy, pw, phH, P.chip); fillR(g, px, yy, 4, phH, P.chipRule);
            let tx = px + 4 + 26; if (x.icon !== false) { drawIcon(g, x.icon || 'document', tx, yy + (phH - 52) / 2, 52, P.icon); tx += 70; }
            drawT(g, pb[i], tx, yy + (phH - pb[i].h) / 2, { color: P.head }); });
        });
      } };
    } };
  };

  // agenda (1.3): 2-col grid gap 20 48, column-major; rows padding 18 0 with a 1 px #E3E5EA rule; number 26/800 cyan (min 46), gap 22, label 30/700.
  S.agenda = (c) => {
    const s = c.s, P = c.P, list = items(s.items).slice(0, 14);
    return { padTop: 32, padBottom: 44, lay: (box, slot0) => {
      const cols = list.length > 4 || s.columns === 2 ? 2 : 1, rows = Math.ceil(list.length / cols), cw = (box.w - 48 * (cols - 1)) / cols;
      const nb = list.map((x, i) => T(x.number != null ? String(x.number) : String(i + 1).padStart(2, '0'), { w: 800, s: 26 }));
      const lb = list.map((x) => T(x.label || x.text || '', { w: 700, s: 30, maxW: cw - 68 }));
      const rh = []; for (let r = 0; r < rows; r++) { let m = 0; for (let k = 0; k < cols; k++) { const i = k * rows + r; if (i < list.length) m = Math.max(m, lb[i].h); } rh.push(36 + m + 1); }
      const h = rh.reduce((a, b) => a + b, 0) + 20 * Math.max(0, rows - 1), ts = c.seq(list, slot0);
      return { h, draw: (g, t, y) => {
        list.forEach((x, i) => { const col = Math.floor(i / rows), r = i % rows, cx = box.x + col * (cw + 48); let ry = y; for (let k = 0; k < r; k++) ry += rh[k] + 20;
          rise(g, t, ts[i], (g) => { const nx = Math.max(46, nb[i].width) + 22, by = ry + 18 + lb[i].base;
            drawT(g, nb[i], cx, by - nb[i].base, { color: P.accent }); drawT(g, lb[i], cx + nx, ry + 18, { color: P.head }); fillR(g, cx, ry + rh[r] - 1, cw, 1, P.hair); }); });
      } };
    } };
  };

  // stat tiles (3.3): repeat(n,1fr) gap 22; tile padding 30 24, gap 14, #EAF6FE, 5 px #0077CD top rule, radius 0 0 10 10; label 25/700/.08em,
  // value 54/800 lh 1, note 25 px #4A4F55 lh 1.4 pinned to the bottom; warn tile #F6E7E8 / #9E2B33.
  S.tiles = (c) => {
    const s = c.s, P = c.P, list = items(s.tiles).slice(0, 6);
    return { padTop: 34, padBottom: 44, lay: (box, slot0) => {
      const n = Math.max(1, list.length), tw_ = (box.w - 22 * (n - 1)) / n;
      const B = list.map((x) => ({ l: x.label ? T(x.label, { w: 700, s: 25, tr: 0.08, upper: true, maxW: tw_ - 48 }) : null,
        v: T(String(x.value ?? ''), { w: 800, s: tw(String(x.value ?? ''), 800, 54) > tw_ - 48 ? Math.max(20, Math.floor(54 * (tw_ - 48) / tw(String(x.value ?? ''), 800, 54) * 4) / 4) : 54, lh: 1, maxW: tw_ - 48 }),
        n: x.note ? T(x.note, { w: 400, s: 25, lh: 1.4, maxW: tw_ - 48 }) : null }));
      const top = (b) => (b.l ? b.l.h + 14 : 0) + b.v.h;
      const th = Math.max(0, ...B.map((b) => 5 + 30 + top(b) + (b.n ? 14 + b.n.h : 0) + 30));
      const ts = c.seq(list, slot0);
      return { h: th, draw: (g, t, y) => {
        list.forEach((x, i) => { const tx = box.x + i * (tw_ + 22), b = B[i], warn = !!x.warn; rise(g, t, ts[i], (g) => {
          fillR(g, tx, y, tw_, th, warn ? P.warnFill : P.tile, [0, 0, 10, 10]); fillR(g, tx, y, tw_, 5, warn ? P.warn : P.tileRule);
          let yy = y + 35; if (b.l) { drawT(g, b.l, tx + 24, yy, { color: warn ? P.warn : P.kick }); yy += b.l.h + 14; }
          drawT(g, b.v, tx + 24, yy, { color: warn ? P.warn : P.head });
          if (b.n) drawT(g, b.n, tx + 24, y + th - 30 - b.n.h, { color: P.sub }); }); });
      } };
    } };
  };

  // step cards (12.2): repeat(n) gap 30; padding 34 32, gap 14; kicker 27/700/.1em, title 44/800 lh 1.1, body 27 px #2E3338 lh 1.45 pinned to the
  // bottom; the last card inverted (navy fill, cyan rule, white title, #CFEBFC body).
  S.stepcards = (c) => {
    const s = c.s, P = c.P, list = items(s.cards).slice(0, 5), inv = s.invertLast !== false;
    return { padTop: 34, padBottom: 44, lay: (box, slot0) => {
      const n = Math.max(1, list.length), cw = (box.w - 30 * (n - 1)) / n;
      const B = list.map((x, i) => ({ k: T(x.kicker != null ? x.kicker : 'Step ' + (i + 1), { w: 700, s: 27, tr: 0.1, upper: true, maxW: cw - 64 }),
        t: T(x.title || '', { w: 800, s: 44, lh: 1.1, maxW: cw - 64 }), b: x.body ? T(x.body, { w: 400, s: 27, lh: 1.45, maxW: cw - 64 }) : null }));
      const ch_ = Math.max(0, ...B.map((b) => 5 + 34 + b.k.h + 14 + b.t.h + (b.b ? 14 + b.b.h : 0) + 34)), ts = c.seq(list, slot0);
      return { h: ch_, draw: (g, t, y) => {
        list.forEach((x, i) => { const cx = box.x + i * (cw + 30), b = B[i], iv = inv && n > 1 && i === n - 1; rise(g, t, ts[i], (g) => {
          fillR(g, cx, y, cw, ch_, iv ? P.invFill : P.tile, [0, 0, 10, 10]); fillR(g, cx, y, cw, 5, iv ? P.invRule : P.tileRule);
          let yy = y + 39; drawT(g, b.k, cx + 32, yy, { color: iv ? P.invKick : P.kick }); yy += b.k.h + 14; drawT(g, b.t, cx + 32, yy, { color: iv ? P.invHead : P.head });
          if (b.b) drawT(g, b.b, cx + 32, y + ch_ - 34 - b.b.h, { color: iv ? P.invBody : P.body }); }); });
      } };
    } };
  };

  // grouped bars + side legend (3.4): grid 1.2fr .8fr gap 56; groups gap 34 of bars gap 12 on a 2 px #D0D1DB baseline; bars radius 5 5 0 0,
  // height max(4, 92 * v / max) %; value 26/700 (mb 8); categories 27/700 #4A4F55; right column: kicker 25/700/.1em, h2 50 px, 26 px swatches, note 25 px.
  S.groupedbars = (c) => {
    const s = c.s, P = c.P, groups = items(s.groups).slice(0, 6), series = items(s.series).slice(0, 4);
    const COL = [P.primary, P.secondary, P.grey, P.neutral], VCOL = [P.valueA, P.valueB, P.valueA, P.valueA];
    return { ownHead: true, stretch: true, padTop: 26, padBottom: 44, lay: (box) => {
      const lw = (box.w - 56) * 1.2 / 2, rw = box.w - 56 - lw, rx = box.x + lw + 56;
      const k = s.kicker ? T(s.kicker, { w: 700, s: 25, tr: 0.1, upper: true, maxW: rw }) : null;
      const h2 = s.headline ? T(s.headline, { w: 800, s: 50, lh: 1.08, tr: -0.02, maxW: rw }) : null;
      // the side legend names the series; one series is already named by the headline, so it shows only with legend: true
      const showLeg = s.legend != null ? s.legend !== false : series.length > 1;
      const lg = showLeg ? series.map((x) => T(x.name || x.text || '', { w: 400, s: 24, maxW: rw - 40 })) : [];
      const note = s.note ? T(s.note, { w: 400, s: 25, lh: 1.45, maxW: rw }) : null;
      const rh = (k ? k.h : 0) + (h2 ? (k ? 14 : 0) + h2.h : 0) + (lg.length ? 28 + lg.reduce((a, b) => a + Math.max(26, b.h), 0) + 14 * (lg.length - 1) : 0) + (note ? 26 + note.h : 0);
      const nS = Math.max(1, ...groups.map((x) => (x.values || []).length)), mx = Math.max(1e-9, ...groups.flatMap((x) => (x.values || []).map(Number).filter(isFinite)));
      const cats = groups.map((x) => T(x.label || '', { w: 700, s: 27, maxW: (lw - 34 * (groups.length - 1)) / Math.max(1, groups.length) }));
      const catH = Math.max(0, ...cats.map((b) => b.h)), vm = met(700, 26), vh = vm.a + vm.d;
      const h = Math.max(box.h, rh), tg = groups.map((x, i) => c.at(0, x.cue, 0.2 * i, { dur: 1.0, lead: i === 0 }));   // dur: .7 s grow + .3 s label fade
      return { h, draw: (g, t, y) => {
        const base = y + h - 10 - catH - 20 - 2, areaH = base - y, gw = (lw - 34 * (groups.length - 1)) / Math.max(1, groups.length), bw = (gw - 12 * (nS - 1)) / nS;
        fillR(g, box.x, base, lw, 2, P.rule);
        groups.forEach((x, i) => { const gx = box.x + i * (gw + 34), sc = growY(t, tg[i]), cued = tg[i] > c.t0 + 0.45;
          // a cued group (its grow starts after the template's .4 s) draws nothing until its grow starts, so no .04 stub reads as a tiny value,
          // every group's value labels fade in (.3 s) only once its bars have finished their .7 s grow, so a label never floats above a growing bar
          if (!cued || t >= tg[i]) (x.values || []).forEach((v, j) => { const bh = areaH * Math.max(4, 92 * Number(v) / mx) / 100, bx = gx + j * (bw + 12), lab = (x.display && x.display[j] != null) ? String(x.display[j]) : String(v);
            const sh = bh * (cued ? EZ(cl((t - tg[i]) / 0.7)) : sc); if (sh > 0.01) fillR(g, bx, base - sh, bw, sh, (series[j] && series[j].color) || COL[j % 4], [5, 5, 0, 0]);
            const lb = T(lab, { w: 700, s: 26 }); g.save(); g.globalAlpha *= EASE(cl((t - tg[i] - 0.7) / 0.3));
            drawT(g, lb, bx + bw / 2, base - bh - 8 - vh, { align: 'center', color: (series[j] && series[j].valueColor) || VCOL[j % 4] }); g.restore(); });
          drawT(g, cats[i], gx + gw / 2, base + 2 + 20, { align: 'center', color: P.sub }); });
        let yy = y + (h - rh) / 2;
        if (k) { drawT(g, k, rx, yy, { color: P.eyebrow }); yy += k.h; }
        if (h2) { yy += k ? 14 : 0; drawT(g, h2, rx, yy, { color: P.head }); yy += h2.h; }
        if (lg.length) { yy += 28; lg.forEach((b, j) => { const rowH = Math.max(26, b.h); fillR(g, rx, yy + (rowH - 26) / 2, 26, 26, (series[j] && series[j].color) || COL[j % 4], 4); drawT(g, b, rx + 40, yy + (rowH - b.h) / 2, { color: P.body }); yy += rowH + 14; }); yy -= 14; }
        if (note) drawT(g, note, rx, yy + 26, { color: P.mute });
      } };
    } };
  };

  // comparison bars (8.1): repeat(n) gap 30; columns: label 27/700, value 54/800, bar max(8, 260 * v / max) px radius 8 8 0 0 (#D0D1DB, #9AD7F9,
  // highlight #0077CD with a 5 px #00B6ED cap); full-width delta strip #EAF6FE with a 6 px #0077CD rule, padding 24 30.
  S.comparebars = (c) => {
    const s = c.s, P = c.P, cols = items(s.columns).slice(0, 5), COL = [P.neutral, P.secondary, P.secondary];
    return { stretch: true, padTop: 32, padBottom: 44, lay: (box, slot0) => {
      const n = Math.max(1, cols.length), cw = (box.w - 30 * (n - 1)) / n, mx = Math.max(1e-9, ...cols.map((x) => Number(x.amount) || 0));
      const B = cols.map((x) => ({ l: T(x.label || '', { w: 700, s: 27, maxW: cw }), v: T(String(x.value ?? ''), { w: 800, s: 54 }), bh: Math.max(8, 260 * (Number(x.amount) || 0) / mx) }));
      const colH = Math.max(0, ...B.map((b) => b.l.h + 18 + b.v.h + 18 + b.bh));
      const d = s.delta || null, dl = d ? T(d.text || '', { w: 700, s: 27, maxW: box.w * 0.6 }) : null, dv = d && d.value ? T(String(d.value), { w: 700, s: 27 }) : null;
      const dn = d && d.note ? T(d.note, { w: 400, s: 26, maxW: box.w - 60 - (dl ? dl.width + (dv ? dv.width + 10 : 0) : 0) - 24 }) : null;
      const dH = d ? 48 + Math.max(dl ? dl.h : 0, dn ? dn.h : 0) : 0, nat = colH + (d ? 30 + dH : 0), extra = Math.max(0, box.h - nat), r1 = colH + (d ? extra / 2 : extra), r2 = dH + (d ? extra / 2 : 0);
      const ts = c.seq(cols, slot0), tgw = cols.map((x, i) => (x.cue && ts[i] > c.t0 + 0.01 ? ts[i] : c.at(0, null, 0.2 * i))), td = c.at(slot0 + cols.length, d && d.cue);
      return { h: Math.max(box.h, nat), draw: (g, t, y) => {
        cols.forEach((x, i) => { const cx = box.x + i * (cw + 30), b = B[i], hi = !!x.highlight; rise(g, t, ts[i], (g) => {
          const bot = y + r1, sh = b.bh * growY(t, tgw[i]);
          fillR(g, cx, bot - sh, cw, sh, hi ? P.primary : COL[i % 3], [8, 8, 0, 0]); if (hi) fillR(g, cx, bot - sh - 1, cw, 5, '#00B6ED');
          const vy = bot - b.bh - 18 - b.v.h; drawT(g, b.v, cx, vy, { color: hi ? P.primary : P.head }); drawT(g, b.l, cx, vy - 18 - b.l.h, { color: hi ? P.primary : P.sub }); }); });
        if (d) { const dy = y + r1 + 30; rise(g, t, td, (g) => { fillR(g, box.x, dy, box.w, r2, P.callout); fillR(g, box.x, dy, 6, r2, P.calloutRule);
          let x0 = box.x + 36; const cy = dy + r2 / 2; if (dl) { drawT(g, dl, x0, cy - dl.h / 2, { color: P.head }); x0 += dl.width; }
          if (dv) { drawT(g, dv, x0 + 8, cy - (dl ? dl.h : dv.h) / 2 + (dl ? (dl.lines.length - 1) * dl.lb : 0), { color: P.primary }); x0 += dv.width + 10; }
          if (dn) drawT(g, dn, x0 + 24, cy - dn.h / 2, { color: P.sub }); }); }
      } };
    } };
  };

  // line chart + text column (10.5): grid 1.1fr .9fr gap 48; chart 340 px with 2 px #D0D1DB left/bottom axes, a flat 8 px #6B7178 bar and a
  // #0077CD line (width 8, round) in a 400x300 box, both growing in from the left (.8 s); right: h2 46 px, a stat callout (42/800 + 27 px),
  // body 27 px lh 1.5, and the navy goal banner (6 px cyan rule, 25/700 white).
  S.linechart = (c) => {
    const s = c.s, P = c.P, ln = s.line || {}, fl = s.flat || null, vals = (ln.values || []).map(Number).filter(isFinite);
    return { ownHead: true, stretch: true, padTop: 26, padBottom: 40, lay: (box) => {
      const lw = (box.w - 48) * 1.1 / 2, rw = box.w - 48 - lw, rx = box.x + lw + 48;
      const ck = s.kicker ? T(s.kicker, { w: 700, s: 25, tr: 0.1, upper: true, maxW: lw }) : null;
      const xl = (s.xLabels || []).map((x) => T(String(x), { w: 400, s: 25 })), xlH = xl.length ? xl[0].h : 0;
      const leg = [ln.name ? { b: T(ln.name, { w: 700, s: 25 }), c: P.primary, tc: P.primary } : null, fl && fl.name ? { b: T(fl.name, { w: 700, s: 25 }), c: P.grey, tc: P.sub } : null].filter(Boolean);
      const legH = leg.length ? Math.max(...leg.map((x) => x.b.h)) : 0;
      const lH = (ck ? ck.h + 18 : 0) + 340 + (xl.length ? 18 + xlH : 0) + (leg.length ? 18 + legH : 0);
      const h2 = s.headline ? T(s.headline, { w: 800, s: 46, lh: 1.1, tr: -0.02, maxW: rw }) : null;
      const st = s.stat || null, sv = st && st.value ? T(String(st.value), { w: 800, s: 42, lh: 1 }) : null, stx = st && st.text ? T(st.text, { w: 400, s: 27, lh: 1.45, maxW: rw - 62 }) : null;
      const stH = st ? 48 + (sv ? sv.h : 0) + (stx ? (sv ? 6 : 0) + stx.h : 0) : 0;
      const body = s.body ? T(s.body, { w: 400, s: 27, lh: 1.5, maxW: rw }) : null, goal = s.goal ? T(s.goal, { w: 700, s: 25, lh: 1.35, maxW: rw - 62 }) : null, gH = goal ? 48 + goal.h : 0;
      const parts = [h2 ? h2.h : 0, stH, body ? body.h : 0, gH].filter((x) => x > 0), rH = parts.reduce((a, b) => a + b, 0) + 20 * Math.max(0, parts.length - 1);
      const lo = s.yMin != null ? Number(s.yMin) : 0, hi = s.yMax != null ? Number(s.yMax) : Math.max(1e-9, ...vals, fl ? Number(fl.value) || 0 : 0) * 1.035;
      const tg = c.at(0, s.chartCue, 0, { dur: 0.8 }), slot = h2 && s.headlineCue ? 1 : 0, tS = c.at(slot, st && st.cue), tB = c.at(slot + (st ? 1 : 0), s.bodyCue), tG = c.at(slot + (st ? 1 : 0) + (body ? 1 : 0), s.goalCue);
      const tH = c.at(0, s.headlineCue, s.headlineCue ? null : -10);
      const h = Math.max(box.h, lH, rH);
      // optional reading aids (the template has neither): yAxis (true or {ticks, step}) puts value ticks with faint grid lines at the
      // left of the chart, which narrows to make room; pointLabels (true, or one string per point) writes each value over its point.
      // Numbers use yFormat {prefix, suffix, decimals} (default: no prefix or suffix, decimals as needed up to 1).
      const yf = s.yFormat || {}, fmtY = (v) => { const d = yf.decimals != null ? +yf.decimals : Math.abs(v - Math.round(v)) < 1e-9 ? 0 : 1;
        return (yf.prefix || '') + Number(v).toLocaleString('en-CA', { minimumFractionDigits: d, maximumFractionDigits: d }) + (yf.suffix || ''); };
      const ya = s.yAxis ? (typeof s.yAxis === 'object' ? s.yAxis : {}) : null;
      let ticks = [];
      if (ya) { if (Array.isArray(ya.ticks) && ya.ticks.length) ticks = ya.ticks.map(Number).filter((v) => isFinite(v) && v >= lo - 1e-9 && v <= hi + 1e-9);
        else { const raw = (hi - lo) / 4, m = Math.pow(10, Math.floor(Math.log10(raw || 1))), st = +ya.step || [1, 2, 2.5, 5, 10].map((k) => k * m).find((k) => k >= raw) || raw;
          for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + 1e-9; v += st) ticks.push(Math.round(v * 1e6) / 1e6 + 0); } }
      const tb = ticks.map((v) => T(fmtY(v), { w: 400, s: 22 })), gut = tb.length ? Math.max(...tb.map((b) => b.width)) + 16 : 0;
      const pl = s.pointLabels ? vals.map((v, i) => T(Array.isArray(s.pointLabels) ? String(s.pointLabels[i] ?? '') : fmtY(v), { w: 700, s: 22 })) : [];
      return { h, draw: (g, t, y) => {
        let yy = y + (h - lH) / 2;
        if (ck) { drawT(g, ck, box.x, yy, { color: P.eyebrow }); yy += ck.h + 18; }
        const cx = box.x + gut, cy = yy, cw = lw - gut, chH = 340, sx = growX(t, tg), yOf = (v) => cy + chH - (v - lo) / (hi - lo) * chH;
        tb.forEach((b, k) => { const ty = yOf(ticks[k]); if (ticks[k] > lo + 1e-9) fillR(g, cx, ty - 0.5, cw, 1, P.hair); drawT(g, b, cx - 14, ty - b.h / 2, { align: 'right', color: P.mute }); });
        fillR(g, cx, cy, 2, chH, P.rule); fillR(g, cx, cy + chH - 2, cw, 2, P.rule);
        g.save(); g.translate(cx, 0); g.scale(sx, 1); g.translate(-cx, 0);
        if (fl) { const fy = cy + chH - (Number(fl.value) - lo) / (hi - lo) * chH; fillR(g, cx, fy - 4, cw, 8, P.grey, 4); }
        if (vals.length > 1) { g.beginPath(); vals.forEach((v, i) => { const px = cx + cw * i / (vals.length - 1), py = cy + chH - (v - lo) / (hi - lo) * chH; i ? g.lineTo(px, py) : g.moveTo(px, py); });
          g.strokeStyle = P.primary; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
        g.restore();
        // point labels appear as the growing line reaches their point (.3 s fade); the last one sits left of its point so it stays in the column
        pl.forEach((b, i) => { if (vals.length < 2 || !b.lines[0]) return; const fx = i / (vals.length - 1), px = cx + cw * fx, py = yOf(vals[i]);
          const reach = tg + 0.8 * fx; const a = t < tg ? 0 : EASE(cl((t - reach) / 0.3)); if (a <= 0) return;
          // a point lower than its neighbours (a valley, or a first point the line rises from) takes its label below, clear of the line
          const below = (i === 0 || vals[i - 1] > vals[i]) && (i === vals.length - 1 || vals[i + 1] > vals[i]) && py + 16 + b.h < cy + chH - 4;
          g.save(); g.globalAlpha *= a; drawT(g, b, i === vals.length - 1 ? px - 6 : i === 0 ? px + 14 : px, below ? py + 16 : py - 16 - b.h, { align: i === vals.length - 1 ? 'right' : i === 0 ? null : 'center', color: P.primary }); g.restore(); });
        yy = cy + chH;
        if (xl.length) { yy += 18; xl.forEach((b, i) => { const n = xl.length, ax = n === 1 ? cx : cx + cw * i / (n - 1); drawT(g, b, ax, yy, { align: n === 1 || i === 0 ? null : i === n - 1 ? 'right' : 'center', color: P.mute }); }); yy += xlH; }
        if (leg.length) { yy += 18; let lx = cx; leg.forEach((x) => { fillR(g, lx, yy + x.b.h / 2 - 4, 30, 8, x.c, 4); drawT(g, x.b, lx + 42, yy, { color: x.tc }); lx += 42 + x.b.width + 34; }); }
        let ry = y + (h - rH) / 2;
        if (h2) { const y2 = ry; rise(g, t, tH, (g) => drawT(g, h2, rx, y2, { color: P.head })); ry += h2.h + 20; }
        if (st) { const ys = ry; rise(g, t, tS, (g) => { fillR(g, rx, ys, rw, stH, P.callout); fillR(g, rx, ys, 6, stH, P.calloutRule); let q = ys + 24; if (sv) { drawT(g, sv, rx + 34, q, { color: P.primary }); q += sv.h + 6; } if (stx) drawT(g, stx, rx + 34, q, { color: P.body }); }); ry += stH + 20; }
        if (body) { const yb = ry; rise(g, t, tB, (g) => drawT(g, body, rx, yb, { color: P.body })); ry += body.h + 20; }
        if (goal) { const yg = ry; rise(g, t, tG, (g) => { fillR(g, rx, yg, rw, gH, P.goal); fillR(g, rx, yg, 6, gH, '#00B6ED'); drawT(g, goal, rx + 34, yg + 24, { color: P.goalText }); }); }
      } };
    } };
  };

  // table (Minister 7.2): header 24/600 #9AD7F9 padding 10 14 over a 2 px rule; cells padding 14, 1 px rules, 30 px (muted rows 26 px #CFEBFC),
  // total rows 700; first column left, the rest right; rows build in order.
  S.table = (c) => {
    const s = c.s, P = c.P, cols = (s.columns || []).map(String), rows = items(s.rows).map((r) => (Array.isArray(r) ? { cells: r } : r)).slice(0, 12);
    return { padTop: 34, padBottom: 44, lay: (box, slot0) => {
      const nC = Math.max(cols.length, ...rows.map((r) => (r.cells || []).length), 1);
      const hd = Array.from({ length: nC }, (_, j) => T(cols[j] || '', { w: 600, s: 24 }));
      const cell = rows.map((r) => Array.from({ length: nC }, (_, j) => T(String((r.cells || [])[j] ?? ''), { w: r.total ? 700 : 400, s: r.muted ? 26 : 30 })));
      const wMax = Array.from({ length: nC }, (_, j) => Math.max(hd[j].width, ...cell.map((r) => r[j].width)) + 28), sum = wMax.reduce((a, b) => a + b, 0);
      const cw = wMax.map((w) => (sum < box.w ? w + (box.w - sum) * w / sum : w * box.w / sum));
      const hH = 20 + Math.max(...hd.map((b) => b.h)) + 2, rH = cell.map((r) => 28 + Math.max(...r.map((b) => b.h)) + 1);
      const h = (cols.length ? hH : 0) + rH.reduce((a, b) => a + b, 0), ts = c.seq(rows, slot0);
      const xs = []; cw.reduce((x, w) => (xs.push(x), x + w), box.x);
      return { h, draw: (g, t, y) => {
        if (cols.length) { hd.forEach((b, j) => drawT(g, b, j ? xs[j] + cw[j] - 14 : xs[j] + 14, y + 10, { align: j ? 'right' : null, color: P.thHead })); fillR(g, box.x, y + hH - 2, box.w, 2, P.rule); y += hH; }
        rows.forEach((r, i) => { const ry = y; rise(g, t, ts[i], (g) => { cell[i].forEach((b, j) => drawT(g, b, j ? xs[j] + cw[j] - 14 : xs[j] + 14, ry + 14, { align: j ? 'right' : null, color: r.muted ? P.tdMuted : P.head })); fillR(g, box.x, ry + rH[i] - 1, box.w, 1, P.hair); }); y += rH[i]; });
      } };
    } };
  };

  // bullet list (Minister list_body): max 1500; 34 px (28 px over 6 items) lh 1.35, margin 14 (8), padding-left 34, a 14 px cyan dot at .55em.
  S.list = (c) => {
    const s = c.s, P = c.P, list = items(s.items).slice(0, 12);
    return { padTop: 34, padBottom: 44, lay: (box, slot0) => {
      const big = list.length <= 6, fs = big ? 34 : 28, mb = big ? 14 : 8, mw = Math.min(box.w, 1500);
      const B = list.map((x) => T(x.text || '', { w: 400, s: fs, lh: 1.35, maxW: mw - 34 })), h = B.reduce((a, b) => a + b.h + mb, 0), ts = c.seq(list, slot0);
      return { h, draw: (g, t, y) => { B.forEach((b, i) => { const yy = y; rise(g, t, ts[i], (g) => { g.fillStyle = P.dot; g.beginPath(); g.arc(box.x + 7, yy + 0.55 * fs + 7, 7, 0, Math.PI * 2); g.fill(); drawT(g, b, box.x + 34, yy, { color: P.head }); }); y += b.h + mb; }); } };
    } };
  };

  // left-rule cards (Minister cards_body): 2 columns over 2 cards, gap 22; 6 px cyan left rule, padding 18 26, rgba(255,255,255,.04), radius 0 10 10 0;
  // kicker 21 px .1em #9AD7F9, name 34/700 (margin 4 0 8), body 25 px #EAF6FE lh 1.35.
  S.cards = (c) => {
    const s = c.s, P = c.P, list = items(s.cards).slice(0, 8);
    return { padTop: 34, padBottom: 44, lay: (box, slot0) => {
      const n = list.length > 2 ? 2 : 1, cw = (box.w - 22 * (n - 1)) / n;
      const B = list.map((x) => ({ k: x.kicker ? T(x.kicker, { w: 400, s: 21, tr: 0.1, upper: true, maxW: cw - 58 }) : null, n: T(x.name || x.title || '', { w: 700, s: 34, maxW: cw - 58 }), b: x.body ? T(x.body, { w: 400, s: 25, lh: 1.35, maxW: cw - 58 }) : null }));
      const hOf = (b) => 36 + (b.k ? b.k.h : 0) + 4 + b.n.h + 8 + (b.b ? b.b.h : 0), rows = Math.ceil(list.length / n), rh = [];
      for (let r = 0; r < rows; r++) rh.push(Math.max(...B.slice(r * n, r * n + n).map(hOf)));
      const h = rh.reduce((a, b) => a + b, 0) + 22 * Math.max(0, rows - 1), ts = c.seq(list, slot0);
      return { h, draw: (g, t, y) => { list.forEach((x, i) => { const r = Math.floor(i / n), cx = box.x + rowOff(s, list.length, n, r, cw + 22) + (i % n) * (cw + 22), b = B[i]; let cy = y; for (let k = 0; k < r; k++) cy += rh[k] + 22;
        rise(g, t, ts[i], (g) => { fillR(g, cx, cy, cw, rh[r], P.panel, [0, 10, 10, 0]); fillR(g, cx, cy, 6, rh[r], '#00B6ED');
          let yy = cy + 18; if (b.k) { drawT(g, b.k, cx + 32, yy, { color: P.cardKick }); yy += b.k.h; } yy += 4; drawT(g, b.n, cx + 32, yy, { color: P.head }); yy += b.n.h + 8; if (b.b) drawT(g, b.b, cx + 32, yy, { color: P.cardBody }); }); }); } };
    } };
  };

  // outlined stat grid (Minister stats_body): 3 columns gap 22; 2 px rgba(154,215,249,.35) border radius 10, padding 26 28, rgba(255,255,255,.04);
  // value 54/800 (34 px over 8 characters) -.02em lh 1.05, label 23 px #9AD7F9 (mt 10, lh 1.3).
  S.statgrid = (c) => {
    const s = c.s, P = c.P, list = items(s.figures).slice(0, 9);
    return { padTop: 34, padBottom: 44, lay: (box, slot0) => {
      const n = Math.min(3, Math.max(1, list.length)), cw = (box.w - 22 * (n - 1)) / n;
      const B = list.map((x) => ({ v: T(String(x.value ?? ''), { w: 800, s: String(x.value ?? '').length <= 8 ? 54 : 34, lh: 1.05, tr: -0.02, maxW: cw - 60 }), l: x.label ? T(x.label, { w: 400, s: 23, lh: 1.3, maxW: cw - 60 }) : null }));
      const rows = Math.ceil(list.length / n), rh = []; for (let r = 0; r < rows; r++) rh.push(Math.max(...B.slice(r * n, r * n + n).map((b) => 56 + b.v.h + (b.l ? 10 + b.l.h : 0))));
      const h = rh.reduce((a, b) => a + b, 0) + 22 * Math.max(0, rows - 1), ts = c.seq(list, slot0);
      return { h, draw: (g, t, y) => { list.forEach((x, i) => { const r = Math.floor(i / n), cx = box.x + rowOff(s, list.length, n, r, cw + 22) + (i % n) * (cw + 22), b = B[i]; let cy = y; for (let k = 0; k < r; k++) cy += rh[k] + 22;
        rise(g, t, ts[i], (g) => { fillR(g, cx, cy, cw, rh[r], P.panel, 10); g.strokeStyle = P.outline; g.lineWidth = 2; rr(g, cx + 1, cy + 1, cw - 2, rh[r] - 2, 9); g.stroke();
          drawT(g, b.v, cx + 30, cy + 28, { color: P.head }); if (b.l) drawT(g, b.l, cx + 30, cy + 28 + b.v.h + 10, { color: P.mute }); }); }); } };
    } };
  };


  // ---------- generated blocks (the review video's Python-built bodies; h2 52 px, margin 16, content padding 26 0 40) ----------
  const fmtM = (v, unit = 'M') => { const n = Number(v) || 0, r = Math.abs(n) >= 10 ? Math.round(n * 10) / 10 : Math.round(n * 100) / 100; return '$' + r.toLocaleString('en-CA', { maximumFractionDigits: 2 }) + unit; };
  const capCol = (P) => (P.dark ? '#CFEBFC' : '#002C4E'), capInk = (P) => (P.dark ? '#002C4E' : '#FFFFFF'), opCol = (P) => (P.dark ? '#00B6ED' : '#0077CD');

  // FACTS (3.6): 2-col grid gap 22 26, centred; card padding 22 26, #F8F9FB, 6 px #0077CD left rule, radius 0 8 8 0;
  // fact 26/700 navy lh 1.3, then "Why it matters: …" 22 px #4A4F55 lh 1.35 (mt 10). Cards build data-b k+1.
  S.facts = (c) => {
    const s = c.s, P = c.P, list = items(s.facts).slice(0, 6), wl = s.whyLabel != null ? String(s.whyLabel) : 'Why it matters: ';
    return { headSize: 52, headGap: 16, padTop: 26, padBottom: 40, lay: (box, slot0) => {
      const n = list.length > 1 ? 2 : 1, cw = (box.w - 26 * (n - 1)) / n;
      const B = list.map((x) => ({ f: T(x.fact || x.text || '', { w: 700, s: 26, lh: 1.3, maxW: cw - 58 }), w: x.why ? T(wl + x.why, { w: 400, s: 22, lh: 1.35, maxW: cw - 58 }) : null }));
      const hOf = (b) => 44 + b.f.h + (b.w ? 10 + b.w.h : 0), rows = Math.ceil(list.length / n), rh = [];
      for (let r = 0; r < rows; r++) rh.push(Math.max(...B.slice(r * n, r * n + n).map(hOf)));
      const h = rh.reduce((a, b) => a + b, 0) + 22 * Math.max(0, rows - 1), ts = c.seq(list, slot0);
      return { h, draw: (g, t, y) => { list.forEach((x, i) => { const r = Math.floor(i / n), cx = box.x + rowOff(s, list.length, n, r, cw + 26) + (i % n) * (cw + 26), b = B[i]; let cy = y; for (let k = 0; k < r; k++) cy += rh[k] + 22;
        rise(g, t, ts[i], (g) => { fillR(g, cx, cy, cw, rh[r], P.chip, [0, 8, 8, 0]); fillR(g, cx, cy, 6, rh[r], P.primary);
          drawT(g, b.f, cx + 32, cy + 22, { color: P.head }); if (b.w) drawT(g, b.w, cx + 32, cy + 22 + b.f.h + 10, { color: P.sub }); }); }); } };
    } };
  };

  // DRIVERS (8.5): rows gap 16, centred; row padding 16 24, gap 22, #F8F9FB, 6 px left rule (#9E2B33 up, #3A6B35 down), radius 0 8 8 0;
  // title 27/700 navy, note 22 px #4A4F55 (mt 4), amount 30/800 in the rule colour, signed "+" / "−", nowrap. Rows build data-b k+1 (max 7).
  S.drivers = (c) => {
    const s = c.s, P = c.P, list = items(s.drivers).slice(0, 6), up = P.dark ? '#FF9AA0' : '#9E2B33', dn = P.dark ? '#8FD18A' : '#3A6B35';
    return { headSize: 52, headGap: 16, padTop: 26, padBottom: 40, lay: (box, slot0) => {
      const B = list.map((x) => { const down = x.direction === 'down', raw = String(x.amount ?? '').trim(), sgn = /^[+\-−]/.test(raw) ? raw.replace(/^-/, '−') : (down ? '−' : '+') + raw;
        const am = raw ? T(sgn, { w: 800, s: 30 }) : null, aw = am ? am.width + 22 : 0;
        return { down, am, t: T(x.title || x.text || '', { w: 700, s: 27, maxW: box.w - 54 - aw }), n: x.note ? T(x.note, { w: 400, s: 22, maxW: box.w - 54 - aw }) : null }; });
      const rh = B.map((b) => 32 + Math.max(b.am ? b.am.h : 0, b.t.h + (b.n ? 4 + b.n.h : 0)));
      const h = rh.reduce((a, b) => a + b, 0) + 16 * Math.max(0, list.length - 1), ts = c.seq(list, slot0);
      return { h, draw: (g, t, y) => { list.forEach((x, i) => { const b = B[i], ry = y, col = b.down ? dn : up; rise(g, t, ts[i], (g) => {
        fillR(g, box.x, ry, box.w, rh[i], P.chip, [0, 8, 8, 0]); fillR(g, box.x, ry, 6, rh[i], col);
        const th = b.t.h + (b.n ? 4 + b.n.h : 0), ty = ry + (rh[i] - th) / 2; drawT(g, b.t, box.x + 30, ty, { color: P.head }); if (b.n) drawT(g, b.n, box.x + 30, ty + b.t.h + 4, { color: P.sub });
        if (b.am) drawT(g, b.am, box.x + box.w - 24, ry + (rh[i] - b.am.h) / 2, { align: 'right', color: col }); }); y += rh[i] + 16; }); } };
    } };
  };

  // MIX (8.4): rows gap 30, centred; header row 26/700 navy label + 600 #4A4F55 note (right), mb 10; an 82 px 100% stacked bar, radius 8:
  // capital navy with "NN% capital · $X" (pl 18), operating #0077CD with "$Y · NN% operating" right-aligned (pr 18), 26/700 white; a 23 px
  // #6B7178 footnote (lh 1.4, no build). Rows build data-b 1, 2, …. A segment label that does not fit its segment is left out (the original clips it).
  S.mix = (c) => {
    const s = c.s, P = c.P, list = items(s.rows).slice(0, 4), unit = s.unit != null ? String(s.unit) : 'M';
    const cw = s.capitalWord != null ? String(s.capitalWord) : 'capital', ow = s.operatingWord != null ? String(s.operatingWord) : 'operating';
    return { headSize: 52, headGap: 16, padTop: 26, padBottom: 40, lay: (box, slot0) => {
      const B = list.map((x) => { const cap = Math.max(0, Number(x.capital) || 0), op = Math.max(0, Number(x.operating) || 0), tot = cap + op || 1, pc = 100 * cap / tot;
        const nt = x.note ? T(x.note, { w: 600, s: 26, maxW: box.w * 0.55 }) : null, lb = T(x.label || '', { w: 700, s: 26, maxW: box.w - (nt ? nt.width + 40 : 0) });
        return { pc, lb, nt, cl: T(`${Math.round(pc)}% ${cw} · ${x.capitalText != null ? x.capitalText : fmtM(cap, unit)}`, { w: 700, s: 26 }),
          ol: T(`${x.operatingText != null ? x.operatingText : fmtM(op, unit)} · ${Math.round(100 - pc)}% ${ow}`, { w: 700, s: 26 }) }; });
      const fn = s.footnote ? T(s.footnote, { w: 400, s: 23, lh: 1.4, maxW: box.w }) : null;
      const rH = B.map((b) => Math.max(b.lb.h, b.nt ? b.nt.h : 0) + 10 + 82);
      const h = rH.reduce((a, b) => a + b, 0) + 30 * Math.max(0, list.length - 1) + (fn ? 30 + fn.h : 0), ts = c.seq(list, slot0);
      return { h, draw: (g, t, y) => {
        list.forEach((x, i) => { const b = B[i], ry = y; rise(g, t, ts[i], (g) => {
          drawT(g, b.lb, box.x, ry, { color: P.head }); if (b.nt) drawT(g, b.nt, box.x + box.w, ry, { align: 'right', color: P.sub });
          const by = ry + Math.max(b.lb.h, b.nt ? b.nt.h : 0) + 10, wc = box.w * b.pc / 100;
          g.save(); rr(g, box.x, by, box.w, 82, 8); g.clip();
          fillR(g, box.x, by, wc, 82, capCol(P)); fillR(g, box.x + wc, by, box.w - wc, 82, opCol(P));
          if (b.cl.width + 36 <= wc) { g.save(); g.beginPath(); g.rect(box.x, by, wc, 82); g.clip(); drawT(g, b.cl, box.x + 18, by + (82 - b.cl.h) / 2, { color: capInk(P) }); g.restore(); }
          if (b.ol.width + 36 <= box.w - wc) { g.save(); g.beginPath(); g.rect(box.x + wc, by, box.w - wc, 82); g.clip(); drawT(g, b.ol, box.x + box.w - 18, by + (82 - b.ol.h) / 2, { align: 'right', color: '#FFFFFF' }); g.restore(); }
          g.restore(); }); y += rH[i] + 30; });
        if (fn) drawT(g, fn, box.x, y, { color: P.mute });
      } };
    } };
  };

  // REQUEST_BY_YEAR (8.3): legend row 22 px #4A4F55 (gap 28; 18x18 squares radius 3, mr 8; a summary pushed right), mb 10; then the years
  // (gap 26) over a 3 px #D0D1DB baseline (padding-bottom 8). Each year: capital #002C4E and operating #0077CD bars (gap 8, radius 6 6 0 0,
  // height max(2, 100 * v / max) %), a 20/700 navy value above each (mb 6), the 22/700 #4A4F55 year label (mt 10). All bars grow together (dcGrowY .7 s).
  S.yearbars = (c) => {
    const s = c.s, P = c.P, years = items(s.years).slice(0, 8), unit = s.unit != null ? String(s.unit) : 'M', lgd = s.legend || {};
    return { headSize: 52, headGap: 16, stretch: true, padTop: 26, padBottom: 40, lay: (box) => {
      const L1 = T(lgd.capital || 'Capital', { w: 400, s: 22 }), L2 = T(lgd.operating || 'Operating', { w: 400, s: 22 });
      const sum = s.summary ? T(s.summary, { w: 400, s: 22, maxW: box.w - (26 + L1.width + 28 + 26 + L2.width + 40) }) : null, lgH = Math.max(L1.h, sum ? sum.h : 0);
      const mx = Math.max(1e-9, ...years.flatMap((y) => [Number(y.capital) || 0, Number(y.operating) || 0]));
      const yl = years.map((y) => T(String(y.label || ''), { w: 700, s: 22 })), ylH = Math.max(0, ...yl.map((b) => b.h)), vm = met(700, 20), vH = vm.a + vm.d;
      const h = Math.max(box.h, lgH + 10 + 200), tg = c.at(0, s.growCue, 0, { dur: 0.7 });
      const empty = !years.length ? T(s.emptyText || 'The submission does not break the request down by year.', { w: 400, s: 28, maxW: box.w }) : null;
      return { h, draw: (g, t, y) => {
        if (empty) { drawT(g, empty, box.x, y, { color: P.mute }); return; }
        let lx = box.x; [[L1, capCol(P)], [L2, opCol(P)]].forEach(([b, col]) => { fillR(g, lx, y + (lgH - 18) / 2, 18, 18, col, 3); drawT(g, b, lx + 26, y + (lgH - b.h) / 2, { color: P.sub }); lx += 26 + b.width + 28; });
        if (sum) drawT(g, sum, box.x + box.w, y + (lgH - sum.h) / 2, { align: 'right', color: P.sub });
        const top = y + lgH + 10, base = y + h - 3, colBot = base - 8, areaBot = colBot - 10 - ylH, areaH = areaBot - top, n = years.length, yw = (box.w - 26 * (n - 1)) / n, bw = (yw - 8) / 2, sc = growY(t, tg);
        fillR(g, box.x, base, box.w, 3, P.rule);
        years.forEach((yr, i) => { const yx = box.x + i * (yw + 26);
          [[yr.capital, yr.capitalText, capCol(P)], [yr.operating, yr.operatingText, opCol(P)]].forEach(([v, txt, col], j) => { const val = Number(v) || 0, bx = yx + j * (bw + 8);
            const bh = Math.min(areaH * Math.max(2, 100 * val / mx) / 100, areaH - vH - 6), sh = bh * sc;
            fillR(g, bx, areaBot - sh, bw, sh, col, [6, 6, 0, 0]);
            if (val || txt) { const lb = T(txt != null ? String(txt) : fmtM(val, unit), { w: 700, s: 20 }); drawT(g, lb, bx + bw / 2, areaBot - bh - 6 - vH, { align: 'center', color: P.head }); } });
          drawT(g, yl[i], yx + yw / 2, areaBot + 10, { align: 'center', color: P.sub }); });
      } };
    } };
  };

  // ---------- themes ----------
  const themeBase = (minister) => ({
    name: minister ? 'b27-minister' : 'b27-review', dark: minister, minister,
    palette: { bg: minister ? '#002C4E' : '#FFFFFF', surface: minister ? '#0A3A60' : '#EAF6FE', ink: minister ? '#FFFFFF' : '#002C4E', mute: minister ? '#9AD7F9' : '#4A4F55',
      line: minister ? 'rgba(154,215,249,.35)' : '#D0D1DB', accent: minister ? '#00B6ED' : '#0077CD', 'accent-ink': minister ? '#002C4E' : '#FFFFFF', good: '#3A6B35', warn: '#9E2B33' },
    surface2: minister ? '#0D4572' : '#F8F9FB', chartBase: '#9AD7F9',
    chapter: { bg: '#002C4E', ink: '#FFFFFF', mute: '#9AD7F9', accent: '#00B6ED', line: 'rgba(154,215,249,.35)' },
    caption: { bg: 'rgba(0,28,50,0.88)', ink: '#FFFFFF', dim: 'rgba(255,255,255,0.74)', chip: '#00B6ED', border: null },
    code: { bg: '#001B31', bar: '#00243F', ink: '#E6F3FD', mute: '#8FB3CF', kw: '#00B6ED', str: '#9FDDB5', num: '#FFD27A', com: '#7F9DB6', fn: '#9AD7F9' },
    fonts: { display: { family: FAM, weight: 800, tracking: -0.02 }, body: { family: FAM, weight: 400 }, strong: { family: FAM, weight: 700 }, ui: { family: FAM, weight: 600 },
      mono: { family: FAM, weight: 700 }, quote: { family: FAM, weight: 800, tracking: -0.02 } },
    radius: 10, shadow: null, border: true, texture: { grain: 0, grid: null, glow: false, vignette: 0, motif: null }, marker: 'square', kicker: 'caps', chrome: false,
  });

  const K = { themes: { 'b27-review': themeBase(false), 'b27-minister': themeBase(true) }, defaultTheme: 'b27-review', scenes: {},
    // hard cuts: the incoming slide replaces the outgoing one on its first frame
    transition: (g, x) => { x.drawScene(g, x.i, x.t); return true; },
    chrome: () => {},   // the logo and the band belong to each slide; no progress rail, no footer
    assets: (SC, TL) => [SIG, ...Object.values(TL.assets || {}).map((a) => a && a.src).filter(Boolean)],
    fonts: ['400 40px "Archivo"', '600 40px "Archivo"', '700 40px "Archivo"', '800 40px "Archivo"'] };
  for (const [k, fn] of Object.entries(S)) K.scenes[k] = build(k, fn);
  (window.DECK_KITS = window.DECK_KITS || {})['goa-b27'] = K;
})();
