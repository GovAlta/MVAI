/* goa-agency — the Agency 2026 explainer family (Government of Alberta public-service showcase, hosted by the Ministry of Technology and
 * Innovation). The look comes from the event invite: rainbow circuit traces that run in from the edges of a white board, ring solder pads,
 * a pink microchip, deep-navy Inter type and a maroon date line. Motion: traces draw themselves on, signals pulse along them, type lands on
 * the narration words, and scenes change with a fast "bus sweep" (a band of coloured traces racing across the frame, 0.45 s).
 *
 * Spec: { kit: "goa-agency", theme: "agency-light" | "agency-dark", kit_options: { event, year, date, place, host, host_label, series }, scenes }
 * Scene fields shared by every type: ground (board | paper | night | navy | spectrum), accent (purple | blue | lilac | pink | coral | orange
 * | yellow | green | cyan | maroon, else the scene's place in the spectrum), transition (sweep | rise | iris | cut), label (a small
 * "silkscreen" tag top-left, like a PCB reference designator), traces (circuit art belongs to covers, end cards and transitions: the splash, title and end card draw edge traces, content screens do not; true adds them to a scene, false removes them). Cues: exact narration phrases
 * ("word#2" = 2nd occurrence) or seconds from scene start; items without cues spread across the narration.
 * This file holds the runtime (window.GOA_AGENCY.R) and the frame scenes: splash, title, chapter, statement, end. The other families live in
 * goa-agency-story.js, goa-agency-data.js, goa-agency-time.js and goa-agency-structure.js.
 */
(function () {
  const W = 1920, H = 1080;
  // the invite's colours: navy type, maroon date, the Alberta logo's grey and blue square, and the trace spectrum (left purple/blue, top
  // pink/orange, right yellow/green)
  const C = { navy: '#022C4C', ink: '#06233C', night: '#041B30', night2: '#0A2A47', maroon: '#882831', grey: '#5F6A72', sky: '#00AAD2', white: '#FFFFFF',
    paper: '#F6F7FA', line: 'rgba(2,44,76,0.14)', mute: '#4F6274',
    purple: '#6F2C83', blue: '#0177CD', lilac: '#9C90C5', pink: '#E86BA5', rose: '#F38CBA', coral: '#EE7A63', orange: '#EE9A2E', yellow: '#F2C230',
    lime: '#C4D17F', green: '#8DC63F', cyan: '#00AAD2' };
  const SPECTRUM = [C.purple, C.blue, C.lilac, C.pink, C.coral, C.orange, C.yellow, C.green, C.cyan];
  const NAMED = { purple: C.purple, blue: C.blue, lilac: C.lilac, pink: C.pink, rose: C.rose, coral: C.coral, orange: C.orange, yellow: C.yellow, green: C.green, cyan: C.cyan, maroon: C.maroon, navy: C.navy };
  // text-safe versions of each accent on white (contrast >= 4.5) and on night
  const ON_LIGHT = { [C.purple]: C.purple, [C.blue]: '#015FA8', [C.lilac]: '#5A4E9A', [C.pink]: '#B0306E', [C.rose]: '#B0306E', [C.coral]: '#B4442C', [C.orange]: '#A85A00',
    [C.yellow]: '#8A6A00', [C.green]: '#4E7A12', [C.cyan]: '#00708C', [C.maroon]: C.maroon, [C.navy]: C.navy };
  const ON_DARK = { [C.purple]: '#C9A2DB', [C.blue]: '#6FB8F0', [C.lilac]: '#C3BBE6', [C.pink]: '#F7A8CB', [C.rose]: '#F7A8CB', [C.coral]: '#F6A693', [C.orange]: '#F7BD6B',
    [C.yellow]: '#F7D774', [C.green]: '#B5DE7C', [C.cyan]: '#6FD6EC', [C.maroon]: '#E79AA2', [C.navy]: '#9CC3E4' };
  const GROUNDS = {
    board: { bg: C.white, ink: C.navy, soft: C.mute, field: '#F2F5F9', fieldLine: 'rgba(2,44,76,0.12)', dark: false, trace: 1 },
    paper: { bg: C.paper, ink: C.navy, soft: C.mute, field: C.white, fieldLine: 'rgba(2,44,76,0.12)', dark: false, trace: 0.8 },
    night: { bg: C.night, ink: C.white, soft: '#A9C1D6', field: 'rgba(255,255,255,0.06)', fieldLine: 'rgba(255,255,255,0.16)', dark: true, trace: 1 },
    navy: { bg: C.navy, ink: C.white, soft: '#B4CBDF', field: 'rgba(255,255,255,0.07)', fieldLine: 'rgba(255,255,255,0.18)', dark: true, trace: 0.9 },
    spectrum: { bg: C.blue, ink: C.white, soft: 'rgba(255,255,255,0.86)', field: 'rgba(255,255,255,0.14)', fieldLine: 'rgba(255,255,255,0.3)', dark: true, trace: 0, spectrum: true },
  };
  const DARK_SWAP = { board: 'night', paper: 'navy', night: 'night', navy: 'navy', spectrum: 'spectrum' };   // agency-dark renders the same script on night
  const FONT = { display: 'Inter', mono: 'Geist Mono' };

  const themeBase = (dark) => ({
    name: dark ? 'agency-dark' : 'agency-light', dark,
    palette: { bg: dark ? C.night : C.white, surface: dark ? C.night2 : C.paper, ink: dark ? C.white : C.navy, mute: dark ? '#A9C1D6' : C.mute, line: dark ? 'rgba(255,255,255,0.16)' : C.line,
      accent: dark ? '#6FB8F0' : C.blue, 'accent-ink': dark ? C.night : C.white, good: '#4E7A12', warn: '#A85A00' },
    surface2: dark ? '#0E3557' : '#EAF0F6', chartBase: '#8FA3B6',
    chapter: { bg: C.night, ink: C.white, mute: '#A9C1D6', accent: C.cyan, line: 'rgba(255,255,255,0.16)' },
    caption: { bg: dark ? 'rgba(4,27,48,0.9)' : 'rgba(2,44,76,0.9)', ink: '#FFFFFF', dim: 'rgba(255,255,255,0.74)', chip: C.yellow, border: null },
    code: { bg: '#03192C', bar: '#082640', ink: '#E6F3FD', mute: '#8FB3CF', kw: '#6FD6EC', str: '#B5DE7C', num: '#F7D774', com: '#7F9DB6', fn: '#F7A8CB' },
    fonts: { display: { family: FONT.display, weight: 800, tracking: -0.025 }, body: { family: FONT.display, weight: 500 }, strong: { family: FONT.display, weight: 700 },
      ui: { family: FONT.display, weight: 600 }, mono: { family: FONT.mono, weight: 500 }, quote: { family: FONT.display, weight: 700, tracking: -0.02 } },
    radius: 18, shadow: null, border: true, texture: { grain: 0, grid: null, glow: false, vignette: 0, motif: null }, marker: 'square', kicker: 'caps', chrome: false,
  });

  // ---------- runtime (shared by every goa-agency scene file) ----------
  const R = {};
  let A = null, DARK = false, OPT = {};
  R.C = C; R.SPECTRUM = SPECTRUM; R.GROUNDS = GROUNDS; R.W = W; R.H = H; R.FONT = FONT; R.NAMED = NAMED; R.ON_LIGHT = ON_LIGHT; R.ON_DARK = ON_DARK; R.DARK_SWAP = DARK_SWAP;
  // skins: another kit (goa-academy) reuses every scene type of this runtime with its own palette, fonts, grounds, cover motif and bar.
  // R.setSkin({ C, SPECTRUM, NAMED, ON_LIGHT, ON_DARK, GROUNDS, DARK_SWAP, FONT, ground(g,t,s,gr), motif(g,t,s,gr,o), bar, progress })
  // replaces the tables in place (every scene file holds references to them), so it is called once, before any scene is built.
  const SKIN = { ground: null, motif: null, bar: { bg: null, darkBg: null, hi: null, hiInk: null }, progress: 'scene', capFamily: 'Inter' };
  R.SKIN = SKIN;
  R.setSkin = (k) => {
    const swap = (dst, src) => { if (!src) return; for (const key of Object.keys(dst)) delete dst[key]; Object.assign(dst, src); };
    swap(C, k.C); swap(NAMED, k.NAMED); swap(ON_LIGHT, k.ON_LIGHT); swap(ON_DARK, k.ON_DARK); swap(GROUNDS, k.GROUNDS); swap(DARK_SWAP, k.DARK_SWAP);
    if (k.FONT) Object.assign(FONT, k.FONT); if (k.SPECTRUM) SPECTRUM.splice(0, SPECTRUM.length, ...k.SPECTRUM);
    for (const key of ['ground', 'motif', 'progress', 'capFamily']) if (k[key] !== undefined) SKIN[key] = k[key];
    if (k.bar) Object.assign(SKIN.bar, k.bar);
  };
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)); R.cl = cl;
  const lerp = (a, b, u) => a + (b - a) * u; R.lerp = lerp;
  const E = { p2o: (u) => 1 - (1 - u) ** 3, p3o: (u) => 1 - (1 - u) ** 4, p4o: (u) => 1 - (1 - u) ** 5, p2i: (u) => u ** 3, p3io: (u) => (u < 0.5 ? 8 * u ** 4 : 1 - (-2 * u + 2) ** 4 / 2),
    io: (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2), backo: (u, k = 1.1) => 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2,
    elastic: (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 2 ** (-10 * u) * Math.sin((u * 10 - 0.75) * (2 * Math.PI / 3)) + 1) };
  R.E = E;
  R.prog = (t, at, dur) => cl((t - at) / dur);
  // deterministic noise / rng (pure function of seed)
  R.hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  R.seed = (str) => { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
  R.rng = (seed) => { let s = Math.floor(seed * 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

  // colour
  const pc = (c) => { if (c[0] === '#') { const h = c.slice(1); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1]; } const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
  R.rgba = (c, a = 1) => { const x = pc(c); return `rgba(${x[0]},${x[1]},${x[2]},${+(x[3] * a).toFixed(3)})`; };
  R.mix = (a, b, u) => { const x = pc(a), y = pc(b); return `rgb(${[0, 1, 2].map((i) => Math.round(lerp(x[i], y[i], u))).join(',')})`; };
  R.spec = (u) => { const n = SPECTRUM.length - 1, k = cl(u) * n, i = Math.min(n - 1, Math.floor(k)); return R.mix(SPECTRUM[i], SPECTRUM[i + 1], k - i); };
  // the scene's accent: a named colour, else its place along the spectrum (so a film travels through the invite's rainbow)
  R.accent = (s) => { if (s && s.accent && NAMED[s.accent]) return NAMED[s.accent]; if (s && /^#[0-9a-f]{6}$/i.test(s.accent || '')) return s.accent;
    const n = Math.max(1, ((A && A.SC) || []).length - 1), i = s && isFinite(s.index) ? s.index : 0; return SPECTRUM[Math.round(cl(i / n) * (SPECTRUM.length - 1))]; };
  R.textOn = (c, gr) => (gr && gr.dark ? ON_DARK[c] || c : ON_LIGHT[c] || c);   // an accent readable as text on this ground
  R.series = (i, n, s) => (s && s.colors && s.colors[i] && NAMED[s.colors[i]]) || R.spec(n <= 1 ? 0.15 : i / (n - 1));   // n distinct data colours

  // type
  R.font = (weight, size, family = FONT.display) => `${weight} ${Math.round(size)}px "${family}"`;
  R.mono = (size, weight = 500) => R.font(weight, size, FONT.mono);
  R.text = (g, str, x, y, font, color, o = {}) => {
    g.font = font; const px = parseFloat(font.match(/(\d+)px/)[1]); g.letterSpacing = ((o.tracking || 0) * px) + 'px'; g.fillStyle = color; g.textBaseline = o.baseline || 'alphabetic';
    const s = o.upper ? String(str).toUpperCase() : String(str), w = g.measureText(s).width;
    g.fillText(s, o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x, y); g.letterSpacing = '0px'; return w;
  };
  R.measure = (g, str, font, tracking = 0, upper = false) => { g.font = font; g.letterSpacing = (tracking * parseFloat(font.match(/(\d+)px/)[1])) + 'px'; const w = g.measureText(upper ? String(str).toUpperCase() : String(str)).width; g.letterSpacing = '0px'; return w; };
  R.wrap = (g, str, font, maxW, tracking = 0) => {
    const out = [];
    for (const para of String(str || '').split('\n')) {
      const words = para.split(/\s+/).filter(Boolean); let line = '';
      for (const w of words) { const t = line ? line + ' ' + w : w; if (line && R.measure(g, t, font, tracking) > maxW) { out.push(line); line = w; } else line = t; }
      if (line) out.push(line);
    }
    return out;
  };
  // the largest size at which `str` wraps into maxLines AND every line (a long single word too) fits maxW
  R.fitSize = (g, str, weight, hi, lo, maxW, maxLines, tracking = 0) => { for (let sz = hi; sz >= lo; sz -= 2) { const f = R.font(weight, sz), ls = R.wrap(g, str, f, maxW, tracking);
    if (ls.length <= maxLines && ls.every((l) => R.measure(g, l, f, tracking) <= maxW)) return sz; }
    // nothing fits at the floor size: keep stepping down until every line (a long single word) stays inside its box
    for (let sz = lo - 2; sz >= 14; sz -= 2) { const f = R.font(weight, sz); if (R.wrap(g, str, f, maxW, tracking).every((l) => R.measure(g, l, f, tracking) <= maxW)) return sz; }
    return 14; };
  R.g0 = () => A.mk(1, 1).getContext('2d');
  R.ellipsize = (g, str, font, maxW) => { let s = String(str || ''); if (R.measure(g, s, font) <= maxW) return s; while (s.length > 1 && R.measure(g, s + '…', font) > maxW) s = s.slice(0, -1); return s.trimEnd() + '…'; };

  // motion vocabulary: rise (y + fade), pop (back.out scale), punch (scale down onto place), reveal (line mask), wipe (left-to-right clip)
  R.rise = (g, t, at, fn, dist = 56, dur = 0.42) => { const u = R.prog(t, at, dur); if (u <= 0) return; g.save(); g.globalAlpha *= cl(u * 1.8); g.translate(0, (1 - E.backo(u, 1.15)) * dist); fn(g); g.restore(); };
  // pop and punch move and fade but never scale: text drawn at a changing size shimmers (2026-11-05, owner feedback)
  R.pop = (g, t, at, cx, cy, fn, dur = 0.4) => { const u = R.prog(t, at, dur); if (u <= 0) return; g.save(); g.globalAlpha *= cl(u * 2.5); g.translate(0, (1 - E.backo(u, 1.4)) * 64); fn(g); g.restore(); };
  R.punch = (g, t, at, cx, cy, fn, dur = 0.36) => { const u = R.prog(t, at, dur); if (u <= 0) return; g.save(); g.globalAlpha *= cl(u * 3); g.translate(0, Math.round(-(1 - E.p4o(u)) * 26)); fn(g); g.restore(); };
  R.reveal = (g, t, at, x, y, h, fn, dur = 0.46) => { const u = E.p3o(R.prog(t, at, dur)); if (u <= 0) return; g.save(); g.beginPath(); g.rect(x - 40, y - h * 0.95, W, h * 1.3); g.clip(); g.translate(0, (1 - u) * h * 1.15); fn(g); g.restore(); };
  R.wipe = (g, t, at, x, y, w, h, fn, dur = 0.45) => { const u = E.p3o(R.prog(t, at, dur)); if (u <= 0) return; g.save(); g.beginPath(); g.rect(x, y, w * u, h); g.clip(); fn(g); g.restore(); };
  R.drift = () => {};   // was a slow 1 -> 1.025 push; removed: a creeping scale makes text shimmer. Kept as a no-op for the scene files
  // kinetic headline: words rise in one after another (on their narration time when a word matches, else staggered); words listed in
  // s.highlight (or o.highlight) take the accent. Returns the block's height.
  R.headline = (g, t, s, lines, x, y, size, color, o = {}) => {
    const at = o.at ?? s.t0 + 0.3, step = o.step ?? 0.07, lh = size * (o.lh || 1.04), hi = new Set((o.highlight || s.highlight || []).map((w) => String(w).toLowerCase()));
    const font = R.font(o.weight || 800, size); let k = 0;
    lines.forEach((ln, li) => {
      const ly = y + size * 0.82 + li * lh; let xx = o.align === 'center' ? x - R.measure(g, ln, font, o.tracking ?? -0.025) / 2 : x;
      for (const w of ln.split(' ')) {
        const ww = R.measure(g, w, font, o.tracking ?? -0.025), sp = R.measure(g, ' ', font), key = w.toLowerCase().replace(/[^\p{L}\p{N}%$]/gu, '');
        const tw0 = at + k * step, col = hi.has(key) || hi.has(w.toLowerCase()) ? (o.hiColor || R.textOn(R.accent(s), s.__ground)) : color;
        const u = R.prog(t, tw0, 0.42); if (u > 0) { g.save(); g.globalAlpha *= cl(u * 2); g.translate(0, (1 - E.backo(u, 1.2)) * size * 0.45); R.text(g, w, xx, ly, font, col, { tracking: o.tracking ?? -0.025 }); g.restore(); }
        xx += ww + sp; k++;
      }
    });
    return lines.length * lh;
  };
  // numbers that count up: "4.2B", "$1,200", "87%", "3 in 4" (the first number in the string counts; the rest stays as written)
  R.count = (str, u) => {
    const s = String(str ?? ''), m = s.match(/-?\d[\d,]*(\.\d+)?/); if (!m) return s;
    const raw = m[0].replace(/,/g, ''), v = parseFloat(raw), dec = (raw.split('.')[1] || '').length, cur = v * E.p3o(cl(u));
    let num = cur.toFixed(dec); if (m[0].includes(',')) num = Number(num).toLocaleString('en-CA', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return s.slice(0, m.index) + num + s.slice(m.index + m[0].length);
  };
  // digits that roll through random values, then settle at `at`
  R.roll = (str, t, at, dur = 0.5) => String(str).replace(/\d/g, (d, k) => (t >= at + k * 0.06 ? d : t < at - dur ? ' ' : String(Math.floor(R.hash(Math.floor(t * 24) + k * 7.7) * 10))));
  R.cue = (s, cue, fb) => A.cueAt(s, cue, fb);
  // entrance times for a list, in the list's order: each item's cue is looked up after the previous item's time (so "Day two" finds
  // the second mention), and an item never comes before the one above it, even when the narration says a later item's word first
  R.spread = (s, items, key = 'cue', pad = 0.7, end = 0.6, gap = 0.18) => {
    const T0 = s.t0, span = Math.max(0.5, (s.voice ? s.voice.t1 : s.t1) - T0 - pad - end * 0.5), n = items.length; let prev = -Infinity;
    return items.map((it, i) => {
      const fb = T0 + pad + span * (i + 0.5) / Math.max(1, n), cue = it && it[key];
      let t = cue != null && cue !== '' ? A.cueAt(s, cue, fb, isFinite(prev) ? prev : -1) : fb;
      t = Math.max(t, prev + gap); prev = t; return t;
    });
  };
  R.opt = () => OPT;
  // music: with a music bed the build passes its beats (TL.music_beats); R.beat(t) is 1 on a beat and decays (0 without music).
  // R.beat(t, 'downbeats') for the bar. Scenes use it for small throbs and flashes; nothing depends on it.
  R.beat = (t, kind = 'beats', k = 7) => {
    const xs = A && A.TL.music_beats && A.TL.music_beats[kind]; if (!xs || !xs.length || t < xs[0]) return 0;
    let lo = 0, hi = xs.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (xs[m] <= t) lo = m; else hi = m - 1; }
    return Math.exp(-(t - xs[lo]) * k);
  };
  R.rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  // a card with one chamfered corner (the PCB keying notch), filled and/or stroked
  R.card = (g, x, y, w, h, o = {}) => {
    const r = o.r ?? 18, n = o.notch ?? 26;
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - n, y); g.lineTo(x + w, y + n); g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
    g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r); g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.closePath();
    if (o.fill) { g.fillStyle = o.fill; g.fill(); } if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.width || 2; g.stroke(); }
  };

  // ---------- circuit traces: the family's signature ----------
  // a route from a to b with PCB bends: horizontal, a 45° chamfer, horizontal ('h'); or vertical first ('v'). Returns [[x,y], ...]
  R.route = (a, b, mode = 'h', at = 0.5) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    if (mode === 'v') { const d = Math.min(Math.abs(dx), Math.abs(dy)), my = a[1] + (dy - Math.sign(dy) * d) * at; return [a, [a[0], my], [a[0] + Math.sign(dx) * d, my + Math.sign(dy) * d], b]; }
    const d = Math.min(Math.abs(dx), Math.abs(dy)), mx = a[0] + (dx - Math.sign(dx) * d) * at; return [a, [mx, a[1]], [mx + Math.sign(dx) * d, a[1] + Math.sign(dy) * d], b];
  };
  const plen = (P) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return L; };
  R.plen = plen;
  R.pointAt = (P, u, L = plen(P)) => { const d = cl(u) * L[L.length - 1]; for (let i = 1; i < P.length; i++) if (L[i] >= d) { const k = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k), Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0])]; } const e = P[P.length - 1]; return [e[0], e[1], 0]; };
  const pathTo = (g, P, frac, L) => { const d = cl(frac) * L[L.length - 1]; g.moveTo(P[0][0], P[0][1]); let end = P[0];
    for (let i = 1; i < P.length; i++) { if (L[i] <= d) { g.lineTo(P[i][0], P[i][1]); end = P[i]; } else { const k = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); end = [lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k)]; g.lineTo(end[0], end[1]); break; } } return end; };
  R.pad = (g, x, y, r, color, o = {}) => { g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); if (o.fill) { g.fillStyle = o.fill === true ? color : o.fill; g.fill(); } g.lineWidth = o.width || Math.max(2, r * 0.42); g.strokeStyle = color; g.stroke(); g.restore(); };
  // a trace drawn on to `frac` (0..1): o = { w, color | colors [a, b] (gradient along it), pad: 'ring' | 'dot' | 'none', start: 'ring' | 'none', glow, alpha }
  R.trace = (g, P, frac, o = {}) => {
    if (frac <= 0 || !P || P.length < 2) return; const L = o.L || plen(P), w = o.w || 3;
    g.save(); g.globalAlpha *= o.alpha ?? 1; g.lineCap = o.cap || 'round'; g.lineJoin = 'round';
    let stroke = o.color || C.blue;
    if (o.colors) { const a = P[0], b = P[P.length - 1], gr = g.createLinearGradient(a[0], a[1], b[0], b[1]); o.colors.forEach((c, i) => gr.addColorStop(i / Math.max(1, o.colors.length - 1), c)); stroke = gr; }
    if (o.glow) { g.beginPath(); pathTo(g, P, frac, L); g.strokeStyle = stroke; g.globalAlpha *= 0.18; g.lineWidth = w * 4.5; g.stroke(); g.globalAlpha /= 0.18; }
    g.beginPath(); const end = pathTo(g, P, frac, L); g.strokeStyle = stroke; g.lineWidth = w; if (o.dash) g.setLineDash(o.dash); g.stroke(); g.setLineDash([]);
    const endCol = o.colors ? o.colors[o.colors.length - 1] : (o.color || C.blue), padR = o.padR || Math.max(6, w * 1.7);
    if (o.start === 'ring') R.pad(g, P[0][0], P[0][1], padR, o.colors ? o.colors[0] : endCol, { fill: o.padFill || (DARK ? C.night : C.white) });
    if ((o.pad || 'ring') !== 'none' && frac >= 0.999) {
      if (o.pad === 'dot') { g.beginPath(); g.arc(end[0], end[1], padR * 0.8, 0, Math.PI * 2); g.fillStyle = endCol; g.fill(); }
      else R.pad(g, end[0], end[1], padR, endCol, { fill: o.padFill || (DARK ? C.night : C.white) });
    }
    g.restore(); return end;
  };
  // a signal travelling along a trace: a bright head with a fading tail at position u (0..1)
  R.pulse = (g, P, u, o = {}) => {
    if (u <= 0 || u >= 1) return; const L = o.L || plen(P), tot = L[L.length - 1], len = Math.min(o.len || 90, tot * 0.5), d = u * (tot + len);
    g.save(); g.lineCap = 'round'; const col = o.color || '#FFFFFF';
    for (let k = 0; k < 6; k++) {   // tail: overlapping segments, thinner and fainter toward the back
      const a0 = (d - len * (k + 1) / 6) / tot, a1 = (d - len * k / 6) / tot; if (a1 <= 0 || a0 >= 1) continue;
      const p0 = R.pointAt(P, Math.max(0, a0), L), p1 = R.pointAt(P, Math.min(1, a1), L);
      g.globalAlpha = (o.alpha ?? 1) * (1 - k / 6); g.strokeStyle = col; g.lineWidth = (o.w || 4) * (1 - k / 9);
      g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
    }
    const h = R.pointAt(P, Math.min(1, d / tot), L); if (d / tot <= 1) { g.globalAlpha = (o.alpha ?? 1) * 0.35; g.fillStyle = col; g.beginPath(); g.arc(h[0], h[1], (o.w || 4) * 2.6, 0, Math.PI * 2); g.fill();
      g.globalAlpha = o.alpha ?? 1; g.beginPath(); g.arc(h[0], h[1], (o.w || 4) * 0.95, 0, Math.PI * 2); g.fill(); }
    g.restore();
  };
  // a microchip (the invite's pink chip): body, inner die, pins on four sides; frac draws it on (body pops, pins grow)
  // Without o.motif it draws a clean, flat rounded tile (nodes, markers, avatars): the pinned microchip is reserved for the splash,
  // so the motif stays special and the screens stay professional.
  R.chip = (g, x, y, s, o = {}) => {
    const col = o.color || C.pink, f = o.frac ?? 1; if (f <= 0) return;
    if (!o.motif) {
      g.save(); g.globalAlpha *= cl(f * 2);
      R.rr(g, x, y, s, s, Math.min(14, s * 0.16)); g.fillStyle = o.tile || (DARK ? R.rgba(col, 0.22) : R.mix(col, '#FFFFFF', 0.86)); g.fill();
      g.lineWidth = Math.max(1.5, s * 0.025); g.strokeStyle = DARK ? R.rgba(col, 0.7) : R.mix(col, '#FFFFFF', 0.35); g.stroke();
      if (o.label) R.text(g, o.label, x + s / 2, y + s / 2 + s * 0.12, R.font(800, Math.max(14, s * 0.34)), o.labelColor || R.textOn(col, { dark: DARK }), { align: 'center' });
      g.restore(); return;
    } const n = o.pins ?? 9, pl = s * 0.13, gap = s / (n + 1);
    g.save(); g.lineCap = 'butt';
    g.strokeStyle = o.pinColor || col; g.lineWidth = Math.max(1.5, s * 0.022);
    const pf = cl(f * 1.6 - 0.4);
    for (let i = 1; i <= n; i++) { const p = i * gap; g.beginPath();
      g.moveTo(x + p, y); g.lineTo(x + p, y - pl * pf); g.moveTo(x + p, y + s); g.lineTo(x + p, y + s + pl * pf);
      g.moveTo(x, y + p); g.lineTo(x - pl * pf, y + p); g.moveTo(x + s, y + p); g.lineTo(x + s + pl * pf, y + p); g.stroke(); }
    g.globalAlpha *= cl(f * 1.6);   // fades in (no scale)
    R.rr(g, x, y, s, s, s * 0.1); g.fillStyle = o.fill || R.mix(col, '#FFFFFF', 0.25); g.fill(); g.lineWidth = Math.max(2, s * 0.045); g.strokeStyle = o.stroke || R.mix(col, '#000000', 0.18); g.stroke();
    R.rr(g, x + s * 0.27, y + s * 0.27, s * 0.46, s * 0.46, s * 0.04); g.fillStyle = o.die || R.mix(col, '#FFFFFF', 0.55); g.fill(); g.lineWidth = Math.max(1.5, s * 0.03); g.stroke();
    if (o.label) R.text(g, o.label, x + s / 2, y + s / 2 + s * 0.06, R.mono(Math.max(12, s * 0.15), 600), o.labelColor || C.navy, { align: 'center' });
    g.restore();
  };
  // edge traces: bundles that run in from the frame's edges (left purple→blue, top lilac→pink→orange, right yellow→green, bottom pink→yellow),
  // like the invite. depth = how far in they reach (content scenes keep them near the edges). Deterministic for a seed.
  const SIDE_COLS = { left: [C.purple, C.blue, C.lilac, C.pink], top: [C.lilac, C.rose, C.coral, C.orange, C.yellow], right: [C.yellow, C.lime, C.green, C.orange], bottom: [C.rose, C.coral, C.orange, C.yellow, C.green] };
  R.edgeTraces = (seed, o = {}) => {
    const rnd = R.rng(seed), depth = o.depth ?? 240, sides = o.sides || ['left', 'top', 'right', 'bottom'], out = [], dens = o.density ?? 1;
    for (const side of sides) {
      const cols = SIDE_COLS[side], horiz = side === 'left' || side === 'right', span = horiz ? H : W, nB = Math.max(1, Math.round((horiz ? 3 : 4) * dens));
      for (let b = 0; b < nB; b++) {
        const c0 = span * (0.08 + 0.84 * (b + 0.15 + rnd() * 0.7) / nB), n = 2 + Math.floor(rnd() * 4), thick = rnd() < (o.bold ? 0.8 : 0.45), dir = rnd() < 0.5 ? -1 : 1, reach = depth * (0.55 + rnd() * 0.45);
        for (let k = 0; k < n; k++) {
          const off = c0 + k * (thick && k === 0 ? 0 : 14) + (thick ? (o.bold ? 18 : 10) : 0) * k, w = thick && k === 0 ? (o.bold ? 16 + rnd() * 14 : 10 + rnd() * 8) : (o.bold ? 3 : 2.5), bend = 0.3 + rnd() * 0.35, dj = 30 + rnd() * 70;
          const r = reach - k * 16 * (rnd() < 0.5 ? 1 : -0.4), a = cols[Math.floor(rnd() * cols.length)], bcol = cols[Math.floor(rnd() * cols.length)];
          let P;   // in the side's own frame: along = distance in from the edge, across = position along the edge
          const pts = [[-30, off], [r * bend, off], [r * bend + dj, off + dir * dj], [r, off + dir * dj]];
          P = pts.map(([al, ac]) => side === 'left' ? [al, ac] : side === 'right' ? [W - al, ac] : side === 'top' ? [ac, al] : [ac, H - al]);
          out.push({ P, L: plen(P), w, colors: w > 6 ? [R.rgba(a, 0.95), R.rgba(bcol, 0.85)] : null, color: R.mix(a, bcol, 0.5), delay: rnd() * 0.5 + b * 0.04, dur: 0.55 + rnd() * 0.35,
            pulse: rnd() < 0.35, period: 1.8 + rnd() * 1.6, phase: rnd(), pad: w > 6 ? 'none' : 'ring' });
        }
      }
    }
    return out;
  };
  // does a trace (with its width) pass through a keep-out area? Points every 12 px along it, not just its corners
  R.crosses = (d, inK) => { const tot = d.L[d.L.length - 1], n = Math.max(2, Math.ceil(tot / 12)), pad = (d.w || 3) / 2 + 8;
    for (let k = 0; k <= n; k++) { const [x, y] = R.pointAt(d.P, k / n, d.L); if (inK(x, y) || inK(x - pad, y) || inK(x + pad, y) || inK(x, y - pad) || inK(x, y + pad)) return true; } return false; };
  // draw edge traces at time t for a scene starting at t0; o.alpha fades them (content scenes keep them quiet), o.grow false = already drawn
  R.drawEdges = (g, t, t0, defs, o = {}) => {
    const a = o.alpha ?? 1; if (a <= 0) return;
    for (const d of defs) {
      const f = o.grow === false ? 1 : E.p3o(R.prog(t, t0 + (o.at || 0) + d.delay, d.dur));
      R.trace(g, d.P, f, { L: d.L, w: d.w, color: d.color, colors: d.colors, pad: d.pad, padR: 6.5, alpha: a, cap: d.w > 6 ? 'butt' : 'round' });
      if (d.pulse && f >= 1 && o.pulses !== false) { const u = ((t - t0) / d.period + d.phase) % 1; R.pulse(g, d.P, u, { L: d.L, color: DARK ? '#FFFFFF' : R.mix(d.color, '#FFFFFF', 0.55), w: Math.max(3, d.w * 0.6), alpha: a, len: 70 }); }
    }
  };
  // a spark burst (manim-style flash: radial lines that fly out and shrink)
  R.spark = (g, x, y, t, at, color, o = {}) => {   // an arrival ping: one thin ring that widens and fades (restrained on purpose)
    const u = R.prog(t, at, o.dur || 0.6); if (u <= 0 || u >= 1) return; const r = (o.r || 40) * (0.35 + 0.9 * E.p3o(u));
    g.save(); g.strokeStyle = color; g.lineWidth = Math.max(1.5, (o.w || 3) * 0.7); g.globalAlpha *= 0.55 * (1 - u); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); g.restore();
  };
  // icons: a Lucide SVG (spec `icon`) tinted to any colour, cached per colour and size
  const ICC = new Map();
  R.icon = (g, src, x, y, size, color, o = {}) => {
    if (!src || !A) return false; const im = A.img(src); if (!im) return false;
    const k = src + '|' + color + '|' + Math.round(size); let c = ICC.get(k);
    if (!c) { c = A.mk(size * 2, size * 2); const cg = c.getContext('2d'); cg.drawImage(im, 0, 0, c.width, c.height); cg.globalCompositeOperation = 'source-in'; cg.fillStyle = color; cg.fillRect(0, 0, c.width, c.height); ICC.set(k, c); if (ICC.size > 400) ICC.delete(ICC.keys().next().value); }
    g.save(); if (o.alpha != null) g.globalAlpha *= o.alpha; g.drawImage(c, x, y, size, size); g.restore(); return true;
  };
  // a numbered chip badge (index markers on lists, steps and timelines)
  R.badge = (g, x, y, r, label, color, o = {}) => { g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = o.fill || color; g.fill();
    if (o.ring !== false) { g.lineWidth = Math.max(2, r * 0.12); g.strokeStyle = o.ringColor || (DARK ? C.night : C.white); g.stroke(); }
    if (label != null) R.text(g, String(label), x, y + r * 0.36, R.font(800, r * (String(label).length > 2 ? 0.78 : 1.0)), o.ink || C.white, { align: 'center' }); g.restore(); };
  // the "silkscreen" tag: a PCB reference designator style label ("U3 · DATA"), mono caps in a thin outline
  R.silk = (g, str, x, y, color, o = {}) => {
    const f = R.mono(o.size || 22, 600), w = R.measure(g, str, f, 0.12, true) + 26, h = (o.size || 22) * 1.55;
    g.save(); g.globalAlpha *= o.alpha ?? 1; g.strokeStyle = color; g.lineWidth = 1.5; R.rr(g, x, y - h * 0.72, w, h, 4); g.stroke(); R.text(g, str, x + 13, y, f, color, { upper: true, tracking: 0.12 }); g.restore(); return w;
  };

  // ---------- grounds ----------
  R.ground = (s, dflt) => { let n = s.ground || dflt || 'board'; if (DARK) n = DARK_SWAP[n] || n; return { name: n, ...(GROUNDS[n] || GROUNDS.board) }; };
  function groundFn(gr, s, o) {
    const defs = gr.trace === 0 || s.traces === false || (s.traces !== true && !o.cover) ? [] : R.edgeTraces(R.seed(s.id || s.index || 0) + (o.seedOff || 0), { depth: o.depth ?? 210, density: o.density ?? 0.8, sides: o.sides });
    return (g, t) => {
      if (gr.spectrum && SKIN.ground && SKIN.ground.spectrum) SKIN.ground(g, t, s, gr);
      else if (gr.spectrum) {   // a full-bleed spectrum field (statements, chapter breaks): diagonal gradient through the scene's accent
        const acc = R.accent(s), lg = g.createLinearGradient(0, 0, W, H); lg.addColorStop(0, R.mix(acc, '#06233C', 0.35)); lg.addColorStop(0.55, acc); lg.addColorStop(1, R.mix(acc, '#FFFFFF', 0.18));
        g.fillStyle = lg; g.fillRect(0, 0, W, H);
        g.save(); g.globalAlpha = 0.12; g.strokeStyle = '#FFFFFF'; g.lineWidth = 2; const sh = ((t - s.t0) * 40) % 64;
        for (let x = -H; x < W + H; x += 64) { g.beginPath(); g.moveTo(x + sh, 0); g.lineTo(x + sh + H, H); g.stroke(); } g.restore();
      } else if (SKIN.ground) SKIN.ground(g, t, s, gr);
      else {
        g.fillStyle = gr.bg; g.fillRect(0, 0, W, H);
        if (gr.dark) { const rg = g.createRadialGradient(W * 0.5, H * 0.45, 60, W * 0.5, H * 0.5, W * 0.7); rg.addColorStop(0, R.rgba('#0E3B63', 0.9)); rg.addColorStop(1, R.rgba(gr.bg, 0)); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
      }
      if (defs.length) { if (SKIN.motif) SKIN.motif(g, t, s, gr, o); else R.drawEdges(g, t, s.t0, defs, { alpha: (o.alpha ?? 0.9) * gr.trace, pulses: o.pulses }); }
    };
  }
  // set the scene's ground; o = { depth, density, alpha, sides } for its edge traces. Returns the ground (bg, ink, soft, field, dark)
  R.setGround = (L, s, dflt, o = {}) => { const gr = R.ground(s, dflt); L.gr = gr; s.__ground = gr; L.bgFn = groundFn(gr, s, o); return gr; };
  R.ink = (s) => (s.__ground || GROUNDS.board).ink;

  // ---------- chrome: event tag, Alberta logo, silkscreen scene label, progress trace ----------
  const SIG_W = 'kits/assets/alberta-signature-white.png', SIG_D = 'kits/assets/alberta.svg';
  const base = (rel) => '../../engine/' + rel;
  R.logo = (g, api, gr, x, y, h, o = {}) => {
    const im = api.img(base(gr && gr.dark ? SIG_W : SIG_D)); if (!im) return 0; const iw = im.naturalWidth || 275, ih = im.naturalHeight || 77, w = h * iw / ih;
    g.save(); g.globalAlpha *= o.alpha ?? 1; g.drawImage(im, o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x, y, w, h); g.restore(); return w;
  };
  R.eventName = () => [OPT.event || 'Agency', OPT.year || ''].filter(Boolean).join(' ');
  // the Agency banner, top-left on every content screen: the pink chip, the event name and a short spectrum trace under it.
  // Returns its width (the scene label sits to its right).
  let t0b = 0;   // the frame time, for the banner's beat pulse
  R.banner = (g, gr, x = 96, y = 44) => {   // the Agency wordmark: "Agency" navy, the year maroon, a thin spectrum rule under it
    const dark = gr && gr.dark, ev = OPT.event || 'Agency', yr = OPT.year || '', f = R.font(800, 36), base = y + 34;
    let xx = x + R.text(g, ev, x, base, f, dark ? C.white : C.navy, { tracking: -0.02 });
    if (yr) xx += 10 + R.text(g, yr, xx + 10, base, f, gr && gr.spectrum ? C.white : dark ? '#F09AA4' : C.maroon, { tracking: -0.02 });
    const lg = g.createLinearGradient(x, 0, xx, 0); SPECTRUM.forEach((c, k) => lg.addColorStop(k / (SPECTRUM.length - 1), c));
    g.fillStyle = lg; g.fillRect(x, base + 12, xx - x, 3);
    const bt = R.beat(t0b, 'beats', 6); if (bt > 0.02) { const px = x + (xx - x) * ((t0b * 1.7) % 1); g.save(); g.globalAlpha = bt; g.fillStyle = '#FFFFFF'; g.fillRect(px - 18, base + 12, 36, 3); g.restore(); }
    return xx - x;
  };
  // chrome on every content screen: the Agency banner top-left, the Alberta logo top-right, the scene label beside the banner,
  // and a thin progress line at the bottom. The splash and end card draw their own branding. Content starts below y 150.
  function chrome(g, t, i, u, api) {
    const s = api.SC[i]; if (!s) return; const gr = s.__ground || R.ground(s, 'board');
    t0b = t; if (s.bar !== false && OPT.bar !== false) bottomBar(g, t, i, api);   // bar: false for covers and stills (no captions there)
    if (s.chrome === false || ['splash', 'end'].includes(s.type)) return;
    let bw = 0; if (OPT.banner !== false && s.banner !== false) bw = R.banner(g, gr, 96, 44);
    if (OPT.logo !== false && s.logo !== false) R.logo(g, api, gr, W - 96, 46, 50, { align: 'right' });
    const lab = s.label || '';
    if (lab) { const x = 96 + bw + 28; g.fillStyle = gr.dark ? 'rgba(255,255,255,0.3)' : 'rgba(2,44,76,0.2)'; g.fillRect(x - 14, 52, 2, 34);
      R.text(g, lab, x + 2, 78, R.mono(22, 600), gr.dark ? 'rgba(255,255,255,0.75)' : 'rgba(2,44,76,0.65)', { upper: true, tracking: 0.12 }); }
  }

  // ---------- the bottom bar: captions (word by word, from the narration's timed transcription), classification pill, progress ----------
  // Always drawn, so the content area is the same in every video; content screens are fitted above it (K.sceneBox). The captions
  // never cover content. The spoken word is highlighted as it is said. TL.captions false keeps the bar without captions.
  const BAR_Y = 962, BAR_H = H - BAR_Y, CAP_F = () => R.font(600, 36, SKIN.capFamily || 'Inter'), CAP_W = 1300;
  const CAPS = new Map();   // scene index -> chunks [{t0, t1, words: [{w, s, e, x, ww}], w}]
  function capChunks(s, i, api) {
    if (CAPS.has(i)) return CAPS.get(i);
    const g = api.mk(1, 1).getContext('2d'), f = CAP_F(), sp = R.measure(g, ' ', f), ws0 = (s.words || []).filter((w) => w && w.w && isFinite(w.s)).slice().sort((a, b) => a.s - b.s);
    // initialisms the script spells out for the voice ("M V A I", "A I") read as one word in the captions ("MVAI", "AI")
    const ws = []; for (let k = 0; k < ws0.length; k++) { const one = (w) => /^[A-Z][.,!?]?$/.test(w.w);
      if (one(ws0[k]) && ws0[k + 1] && one(ws0[k + 1]) && !/[.,!?]$/.test(ws0[k].w)) { let j = k, txt = ''; while (j < ws0.length && one(ws0[j])) { txt += ws0[j].w; if (/[.,!?]$/.test(ws0[j].w)) { j++; break; } j++; }
        ws.push({ w: txt, s: ws0[k].s, e: ws0[j - 1].e }); k = j - 1; } else ws.push(ws0[k]); }
    // sentences first (and long pauses), then each sentence into the fewest balanced lines that fit, so no line starts with the
    // tail of the previous sentence
    const sents = []; let cur = [];
    ws.forEach((w, k) => { cur.push(w); const nx = ws[k + 1], gap = nx ? nx.s - (w.e ?? w.s) : 9; if (/[.!?…]["'”’)]*$/.test(w.w) || gap > 0.7 || !nx) { sents.push(cur); cur = []; } });
    const out = [];
    for (const sw of sents) {
      const wd = sw.map((w) => R.measure(g, w.w, f)), tot = wd.reduce((a, b) => a + b, 0) + sp * (sw.length - 1), n = Math.max(1, Math.ceil(tot / CAP_W)), target = tot / n;
      let line = [], lw = 0;
      const push = () => { if (!line.length) return; let x = 0; out.push({ words: line.map((w) => { const o = { w: w.w, s: w.s, e: w.e ?? w.s + 0.3, x, ww: w.ww }; x += w.ww + sp; return o; }), w: x - sp }); line = []; lw = 0; };
      sw.forEach((w, k) => { const ww = wd[k]; if (line.length && (lw + sp + ww > CAP_W || (lw + ww / 2 > target && out.length < n * 4 && sw.length - k > 1 && lw > target * 0.8))) push(); line.push({ ...w, ww }); lw += (line.length > 1 ? sp : 0) + ww; });
      push();
    }
    out.forEach((c) => { c.t0 = c.words[0].s - 0.12; });
    out.forEach((c, k) => { const last = c.words[c.words.length - 1]; c.t1 = out[k + 1] ? Math.min(out[k + 1].t0, last.e + 1.2) : Math.min(last.e + 1.0, s.t1); });
    CAPS.set(i, out); if (CAPS.size > 12) CAPS.delete(CAPS.keys().next().value); return out;
  }
  function bottomBar(g, t, i, api) {
    const s = api.SC[i], dark = DARK; g.save();
    g.fillStyle = dark ? (SKIN.bar.darkBg || '#03182B') : (SKIN.bar.bg || C.navy); g.fillRect(0, BAR_Y, W, BAR_H);
    // progress: the bar's top edge lights up as the scene plays ('scene'), or across the whole film with chapter ticks ('film', long lessons)
    const film = SKIN.progress === 'film', p = film ? cl(t / Math.max(1, api.DUR)) : cl((t - s.t0) / Math.max(0.1, s.t1 - s.t0));
    if (film) for (const c of (api.TL.chapters || [])) { if (c.t <= 0.5) continue; g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(W * c.t / api.DUR - 1, BAR_Y - 6, 3, 10); } g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, BAR_Y, W, 4);
    if (s.rail !== false && OPT.rail !== false) { const lg = g.createLinearGradient(0, 0, W, 0); SPECTRUM.forEach((c, k) => lg.addColorStop(k / (SPECTRUM.length - 1), c)); g.fillStyle = lg; g.fillRect(0, BAR_Y, W * p, 4);
      const db = R.beat(t, 'downbeats', 4); if (db > 0.02) { g.save(); g.globalAlpha = db * 0.9; g.fillStyle = '#FFFFFF'; g.fillRect(W * p - 160, BAR_Y, 160, 4); g.restore(); } }
    // classification pill, bottom-right (default Unclassified; spec.classification sets it, e.g. through the MCP)
    if (api.TL.marking !== false) { const lab = String(api.TL.classification || 'Unclassified').toUpperCase(), f = R.mono(20, 600), w = R.measure(g, lab, f, 0.12) + 34, h = 38, x = W - 60 - w, y = BAR_Y + (BAR_H - h) / 2 + 2;
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.5; R.rr(g, x, y, w, h, h / 2); g.stroke(); R.text(g, lab, x + 17, y + 26, f, 'rgba(255,255,255,0.9)', { tracking: 0.12 }); }
    // captions: one line, centred; the word being said sits in a yellow highlight
    if (api.TL.captions !== false) {
      const ch = capChunks(s, i, api).find((c) => t >= c.t0 && t < c.t1);
      if (ch) {
        const f = CAP_F(), x0 = W / 2 - ch.w / 2, y = BAR_Y + BAR_H / 2 + 14, a = cl((t - ch.t0) / 0.12) * cl((ch.t1 - t) / 0.12);
        g.globalAlpha = a;
        ch.words.forEach((w, k) => { const nx = ch.words[k + 1], on = t >= w.s && t < (nx ? Math.min(nx.s, w.e + 0.35) : w.e + 0.35);
          if (on) { g.fillStyle = SKIN.bar.hi || C.yellow; R.rr(g, x0 + w.x - 5, y - 33, w.ww + 10, 44, 7); g.fill(); }
          R.text(g, w.w, x0 + w.x, y, f, on ? (SKIN.bar.hiInk || C.navy) : (t >= w.s ? '#FFFFFF' : 'rgba(255,255,255,0.72)')); });
        g.globalAlpha = 1;
      }
    }
    g.restore();
  }
  // content screens are fitted between the top banner (y 130) and the bar: designed for y 130..1000, drawn at 94.5 %
  const BOX_K = 0.945, BOX = { k: BOX_K, ox: 960 * (1 - BOX_K), oy: 130 * (1 - BOX_K) };
  const sceneBox = (s) => (s && ['splash', 'end', 'punch', 'course-open', 'lesson-end'].includes(s.type) ? null : BOX);
  R.bottomBar = bottomBar; R.sceneBox = sceneBox; R.BAR_Y = BAR_Y; R.transition = (g, x, api) => transition(g, x, api);

  // ---------- transitions: bus sweep (default), rise, iris, cut; 0.45 s ----------
  // sweep: a band of nine spectrum traces races across on a slant; the new scene is revealed behind it, the old one stays ahead of it
  const TDUR = 0.45;
  function transition(g, x, api) {
    const KT = ['sweep', 'rise', 'iris', 'cut'], ty = KT.includes(x.s.transition) ? x.s.transition : KT.includes(x.type) ? x.type : (OPT.transition || 'sweep');
    if (ty === 'cut') return false;
    if (R.pictureContinues && R.pictureContinues(x.prev, x.s, api)) { x.drawScene(g, x.i, x.t); return true; }   // the same picture on the same side: only the words change
    const u = E.p3io(cl(x.lt / TDUR));
    if (u >= 1) { x.drawScene(g, x.i, x.t); return true; }
    x.drawScene(g, x.i - 1, x.t);
    const band = 9, bw = 22, gapw = 12, bandW = band * (bw + gapw);
    if (ty === 'iris') {   // a chip-shaped window opens from the centre, its pins drawn round the edge
      const s = lerp(40, Math.hypot(W, H) * 1.05, E.p3o(u)), cx = W / 2, cy = H / 2;
      g.save(); R.rr(g, cx - s / 2, cy - s / 2, s, s, s * 0.08); g.clip(); x.drawScene(g, x.i, x.t); g.restore();
      g.save(); g.lineWidth = 10; g.strokeStyle = R.accent(x.s); R.rr(g, cx - s / 2, cy - s / 2, s, s, s * 0.08); g.stroke(); g.restore();
      return true;
    }
    const vert = ty === 'rise', slant = 0.38, span = (vert ? H : W) + bandW + (vert ? W : H) * slant, e = lerp(-bandW, span, u);   // e = the reveal edge
    const flip = !vert && x.i % 2 === 1, mirror = () => { if (flip) { g.translate(W, 0); g.scale(-1, 1); } };   // every other sweep runs right to left
    // the new scene: everything behind the band's trailing edge
    g.save(); mirror(); g.beginPath();
    if (!vert) { g.moveTo(0, 0); g.lineTo(e - bandW, 0); g.lineTo(e - bandW - H * slant, H); g.lineTo(0, H); }
    else { g.moveTo(0, H); g.lineTo(0, H - (e - bandW)); g.lineTo(W, H - (e - bandW) + W * slant); g.lineTo(W, H); }
    g.closePath(); g.clip(); g.setTransform(1, 0, 0, 1, 0, 0); x.drawScene(g, x.i, x.t); g.restore();
    // the band: parallel slanted traces in spectrum order, each ending in a ring pad
    g.save(); mirror(); g.lineCap = 'butt';
    for (let k = 0; k < band; k++) {
      const off = e - k * (bw + gapw) - bw / 2, col = SPECTRUM[k % SPECTRUM.length];
      g.strokeStyle = col; g.lineWidth = bw; g.beginPath();
      if (!vert) { g.moveTo(off + 30, -30); g.lineTo(off - H * slant - 30, H + 30); } else { g.moveTo(-30, H - off - 30 * slant); g.lineTo(W + 30, H - off + W * slant + 30 * slant); }
      g.stroke();
    }
    g.restore(); return true;
  }

  // ---------- frame scenes ----------
  const S = {};
  const host = (s) => s.host ?? OPT.host ?? '', hostLabel = (s) => s.host_label ?? OPT.host_label ?? 'Hosted by';

  // splash: the sizzle opener. Traces grow in from all four edges toward a keep-out square; the pink chip lands and wires itself to the
  // title; "Agency" punches in letter by letter, the year rolls in, then the date (maroon), the place, the host line and the Alberta logo.
  // Fields: title (default kit_options.event), year, date, place, host, host_label, tagline. Ground board (agency-dark: night).
  S.splash = (L, s, api) => {
    const gr = R.setGround(L, s, 'board', { depth: 0 }); const g0 = R.g0();
    const title = s.title ?? OPT.event ?? 'Agency', year = s.year ?? OPT.year ?? '', date = s.date ?? OPT.date ?? '', place = s.place ?? OPT.place ?? '', hostTxt = host(s), tag = s.tagline || '';
    // the invite's composition: deep bundles on every side that stop at a 1040 x 640 keep-out box around the title
    // keep-outs: the title block, the host block bottom-left and the logo bottom-right
    const KEEP = [[440, 200, 1480, 900], [60, 20, 1000, 150], [1380, 20, 1920, 150]], inK = (x, y) => KEEP.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
    const defs = R.edgeTraces(R.seed('splash' + (s.id || '')), { depth: 520, density: 1.6, bold: true }).filter((d) => !R.crosses(d, inK));
    const T0 = s.t0, tTitle = T0 + 0.9, tYear = tTitle + 0.55, tDate = tYear + 0.55, tPlace = tDate + 0.25, tHost = tPlace + 0.45;
    const tsz = R.fitSize(g0, title, 900, 250, 120, 1180, 1, -0.035), ysz = Math.round(tsz * 0.86), tfont = R.font(900, tsz), yfont = R.font(900, ysz);
    const cy = 515, chipX = 1170, chipY = 196, chipS = 92;
    const wire = [[chipX + chipS / 2, chipY + chipS + 12], [chipX + chipS / 2, chipY + chipS + 64], [chipX + chipS / 2 - 52, chipY + chipS + 116], [chipX + chipS / 2 - 52, cy - tsz * 0.9]];
    const dark = gr.dark, ink = dark ? C.white : C.navy, dateCol = dark ? '#F09AA4' : C.maroon;
    L.bgFn = (g, t) => {
      g.fillStyle = gr.bg; g.fillRect(0, 0, W, H);
      if (dark) { const rg = g.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, W * 0.62); rg.addColorStop(0, '#0E3B63'); rg.addColorStop(1, gr.bg); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
      g.save(); R.drift(g, t, s, W / 2, H / 2, 1.03);
      for (const d of defs) {
        const f = E.p3o(R.prog(t, T0 + d.delay * 1.2, d.dur + 0.3));
        R.trace(g, d.P, f, { L: d.L, w: d.w * (1 + 0.25 * R.beat(t, 'downbeats', 5)), color: d.color, colors: d.colors, pad: d.pad, padR: 7, cap: d.w > 6 ? 'butt' : 'round', glow: (dark && d.w < 6) || R.beat(t, 'downbeats', 5) > 0.4 });
        if (f >= 1 && (d.pulse || d.w > 6) && OPT.pulses !== false) R.pulse(g, d.P, ((t - T0) / d.period + d.phase) % 1, { L: d.L, color: dark ? '#FFFFFF' : R.mix(d.color, '#FFFFFF', 0.6), w: Math.max(3, d.w * 0.55), len: 80 });
      }
      g.restore();
    };
    api.addFn(L, T0, (g, t) => {
      g.save(); R.drift(g, t, s, W / 2, H / 2, 1.03);
      // chip + its wire down to the title
      if (s.chip !== false && OPT.chip !== false) R.chip(g, chipX, chipY, chipS, { motif: true, color: C.pink, frac: E.p3o(R.prog(t, T0 + 0.45, 0.5)), pins: 10, die: R.mix(R.mix(C.pink, '#FFFFFF', 0.55), '#FFFFFF', R.beat(t, 'beats', 9)) });
      if (s.chip !== false && OPT.chip !== false) R.trace(g, wire, E.p3o(R.prog(t, T0 + 0.75, 0.4)), { w: 3, color: C.purple, pad: 'ring', padR: 8, start: 'none' });
      if (t > T0 + 1.2 && OPT.pulses !== false && s.chip !== false && OPT.chip !== false) R.pulse(g, wire, ((t - T0 - 1.2) / 1.4) % 1, { color: C.pink, w: 4, len: 50 });
      // title: letters punch in one by one (spring), then hold
      const tw = R.measure(g, title, tfont, -0.035); let xx = W / 2 - tw / 2;
      [...title].forEach((ch, k) => {
        const cw = R.measure(g, ch, tfont, -0.035), at = tTitle + k * 0.055, u = R.prog(t, at, 0.5);
        if (u > 0) { g.save(); g.globalAlpha *= cl(u * 3); g.translate(0, Math.round(-(1 - E.p3o(u)) * tsz * 0.22));
          R.text(g, ch, xx, cy, tfont, ink, { tracking: -0.035 }); g.restore(); }
        xx += cw;
      });
      if (year) { const yy = cy + ysz * 0.98; R.rise(g, t, tYear, (g) => R.text(g, R.roll(year, t, tYear + 0.15), W / 2, yy, yfont, ink, { align: 'center', tracking: -0.03 }), 50, 0.45);
        R.spark(g, W / 2 + R.measure(g, year, yfont, -0.03) / 2 + 30, yy - ysz * 0.7, t, tYear + 0.4, C.orange, { r: 30, n: 9 }); }
      const dy = cy + ysz * 0.98 + 92;
      if (date) R.rise(g, t, tDate, (g) => R.text(g, date, W / 2, dy, R.font(800, 64), dateCol, { align: 'center', tracking: -0.01 }), 30);
      if (place) R.rise(g, t, tPlace, (g) => R.text(g, place, W / 2, dy + 82, R.font(800, 62), ink, { align: 'center', tracking: -0.01 }), 30);
      g.restore();
      // host block bottom-left, logo bottom-right (outside the drift so they stay crisp and put)
      // the top banner row: host line top-left, Alberta logo top-right (the bottom belongs to the caption bar)
      if (hostTxt) R.rise(g, t, tHost, (g) => { R.text(g, hostLabel(s), 96, 70, R.mono(22, 500), dark ? '#A9C1D6' : C.mute, { upper: true, tracking: 0.14 });
        R.text(g, R.ellipsize(g, hostTxt, R.font(700, 34), 900), 96, 112, R.font(700, 34), ink); }, -16);
      else if (tag) R.rise(g, t, tHost, (g) => R.text(g, R.ellipsize(g, tag, R.font(500, 32), 900), 96, 100, R.font(500, 32), ink), -16);
      R.rise(g, t, tHost + 0.15, (g) => R.logo(g, api, gr, W - 96, 44, 64, { align: 'right' }), -16);
    });
  };

  // title: an episode title card. Fields: kicker (default kit_options.series), headline, subtitle, chip (true to show the chip, default),
  // icon. A trace bundle runs in from the left edge and becomes the headline's underline.
  S.title = (L, s, api) => {
    const gr = R.setGround(L, s, 'board', { cover: true, depth: 230, density: 1.2, sides: ['right', 'bottom'] }); const g0 = R.g0(), acc = R.accent(s);
    const head = s.headline || s.title || '', hsz = R.fitSize(g0, head, 800, 132, 76, 1380, 3), hl = R.wrap(g0, head, R.font(800, hsz), 1380);
    const kick = s.kicker ?? OPT.series ?? '', sub = s.subtitle || '', sl = R.wrap(g0, sub, R.font(500, 46), 1240);
    const T0 = s.t0, tH = R.cue(s, s.headlineCue, T0 + 0.35), blockH = hl.length * hsz * 1.04, y0 = Math.max(210, 470 - blockH / 2 - (sl.length * 58) / 2);
    const bus = [0, 1, 2, 3].map((k) => ({ P: [[-30, y0 + blockH + 40 + k * 14], [140 + k * 10, y0 + blockH + 40 + k * 14], [200 + k * 10, y0 + blockH + 40 + k * 14], [200 + 460 - k * 70, y0 + blockH + 40 + k * 14]], c: SPECTRUM[(k * 2 + (s.index || 0)) % SPECTRUM.length] }));
    api.addFn(L, T0, (g, t) => {
      g.save(); R.drift(g, t, s, 700, 520, 1.02);
      if (kick) R.rise(g, t, T0 + 0.15, (g) => R.text(g, kick, 200, y0 - 36, R.mono(30, 600), R.textOn(acc, gr), { upper: true, tracking: 0.14 }), 20);
      R.headline(g, t, s, hl, 200, y0, hsz, gr.ink, { at: tH });
      bus.forEach((b, k) => R.trace(g, b.P, E.p3o(R.prog(t, tH + 0.2 + k * 0.06, 0.6)), { w: k === 0 ? 8 : 3, color: b.c, pad: k === 0 ? 'none' : 'ring', padR: 6 }));
      sl.forEach((ln, k) => R.rise(g, t, tH + 0.55 + k * 0.06, (g) => R.text(g, ln, 200, y0 + blockH + 130 + k * 58, R.font(500, 46), gr.soft), 24));
      if (s.icon) R.rise(g, t, T0 + 0.15, (g) => R.icon(g, s.icon, 200, y0 - 120, 52, R.textOn(acc, gr)), 16);
      g.restore();
    });
  };

  // chapter: a section break on night. Fields: number (e.g. "01"), title, subtitle. The number fills with the spectrum as a bus of traces
  // sweeps behind it; ground night (or spectrum).
  S.chapter = (L, s, api) => {
    const gr = R.setGround(L, s, 'night'); const g0 = R.g0(), acc = R.accent(s);
    const num = s.number != null ? String(s.number) : String((s.index || 0) + 1).padStart(2, '0'), head = s.title || s.headline || '', sub = s.subtitle || '';
    const hsz = R.fitSize(g0, head, 800, 120, 72, 1120, 2), hl = R.wrap(g0, head, R.font(800, hsz), 1120), sl = R.wrap(g0, sub, R.font(500, 44), 1080), T0 = s.t0;
    api.addFn(L, T0, (g, t) => {
      const ink = gr.ink, nf = R.font(900, 360), nx = 170, ny = 640;
      // number: outline first, then a spectrum fill wipes up through it
      const u = E.p3o(R.prog(t, T0 + 0.15, 0.5)); if (u > 0) { g.save(); g.globalAlpha *= u; g.font = nf; g.letterSpacing = '-18px'; g.lineWidth = 4; g.strokeStyle = R.rgba(ink, 0.55); g.strokeText(num, nx, ny); g.restore(); }
      const f = E.p3o(R.prog(t, T0 + 0.35, 0.7)); if (f > 0) { g.save(); g.beginPath(); g.rect(0, ny - 270 * f, W, 300 * f + 20); g.clip(); g.font = nf; g.letterSpacing = '-18px';
        const lg = g.createLinearGradient(nx, ny - 270, nx + 560, ny); lg.addColorStop(0, R.mix(acc, '#FFFFFF', 0.15)); lg.addColorStop(1, R.spec(((s.index || 0) % 7 + 2) / 9)); g.fillStyle = lg; g.fillText(num, nx, ny); g.restore(); }
      R.headline(g, t, s, hl, 820, 360, hsz, ink, { at: T0 + 0.5 });
      sl.forEach((ln, k) => R.rise(g, t, T0 + 0.85 + k * 0.06, (g) => R.text(g, ln, 820, 380 + hl.length * hsz * 1.04 + 40 + k * 56, R.font(500, 44), gr.soft), 24));
      // a bus of traces from the number to the title
      const busY = Math.max(700, 380 + hl.length * hsz * 1.04 + 40 + sl.length * 56 + 70);   // below the subtitle, however many lines the title takes
      for (let k = 0; k < 5; k++) { const y = busY + k * 16, P = [[nx + 40, y], [760, y], [800, y - 40], [1500 - k * 60, y - 40]];
        R.trace(g, P, E.p3o(R.prog(t, T0 + 0.6 + k * 0.05, 0.6)), { w: 3, color: SPECTRUM[(k + (s.index || 0)) % SPECTRUM.length], padR: 6, glow: true });
        if (t > T0 + 1.4) R.pulse(g, P, ((t - T0 - 1.4) / 1.8 + k * 0.2) % 1, { color: '#FFFFFF', w: 3, len: 60 }); }
    });
  };

  // statement: one big kinetic idea. Fields: headline (words rise on their narration time), highlight [words in the accent], support
  // (a smaller line), kicker. Ground board (or spectrum / night for emphasis).
  S.statement = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'); const g0 = R.g0(), acc = R.accent(s);
    const head = s.headline || s.title || '', hsz = R.fitSize(g0, head, 800, 140, 72, 1500, 4), hl = R.wrap(g0, head, R.font(800, hsz), 1500);
    const sup = s.support || s.subtitle || '', sl = R.wrap(g0, sup, R.font(500, 46), 1300), kick = s.kicker || '';
    const blockH = hl.length * hsz * 1.04 + (sl.length ? 60 + sl.length * 58 : 0), y0 = Math.max(200, 500 - blockH / 2), T0 = s.t0;
    const ws = (s.words || []); const at = ws.length ? Math.max(T0 + 0.25, ws[0].s - 0.05) : T0 + 0.3, step = ws.length > 1 ? Math.min(0.11, Math.max(0.05, (ws[Math.min(ws.length - 1, 8)].s - ws[0].s) / Math.min(ws.length - 1, 8))) : 0.07;
    api.addFn(L, T0, (g, t) => {
      g.save(); R.drift(g, t, s, 960, 520, 1.025);
      if (kick) R.rise(g, t, T0 + 0.1, (g) => R.text(g, kick, 210, y0 - 40, R.mono(28, 600), gr.spectrum ? C.white : R.textOn(acc, gr), { upper: true, tracking: 0.14 }), 18);
      // an accent bar that grows beside the headline
      const bu = E.p3o(R.prog(t, T0 + 0.15, 0.5)); g.fillStyle = gr.spectrum ? '#FFFFFF' : acc; g.fillRect(170, y0 + 10, 12, (hl.length * hsz * 1.04 - 20) * bu);
      R.headline(g, t, s, hl, 210, y0, hsz, gr.ink, { at, step, hiColor: gr.spectrum ? C.navy : undefined });
      sl.forEach((ln, k) => R.rise(g, t, at + hl.join(' ').split(' ').length * step + 0.25 + k * 0.06, (g) => R.text(g, ln, 210, y0 + hl.length * hsz * 1.04 + 60 + k * 58, R.font(500, 46), gr.soft), 24));
      g.restore();
    });
  };

  // punch: a beat-cut title card for sizzles. One to four big words or short lines slam in from the side, each landing on the next
  // music beat (or every 0.42 s without music) over a block of colour that wipes in behind it; spectrum bands race across on every bar.
  // Everything moves sideways and lands hard; nothing scales. Fields: lines [1-4 short lines], kicker, ground (spectrum | night | navy |
  // board), accent, align (left | centre). Silent: give it a duration (about 2-4 s); it cuts in and out on the beat.
  S.punch = (L, s, api) => {
    const gr = R.setGround(L, s, s.ground ? s.ground : 'night'); const g0 = R.g0(), acc = R.accent(s), T0 = s.t0;
    const lines = (s.lines || [s.headline || s.title || '']).filter(Boolean).slice(0, 4), centre = s.align === 'centre' || s.align === 'center';
    const maxW = 1560, n = Math.max(1, lines.length), hiSz = n === 1 ? 260 : n === 2 ? 210 : n === 3 ? 170 : 140;
    const sz = Math.min(...lines.map((ln) => R.fitSize(g0, ln, 900, hiSz, 72, maxW, 1, -0.04))), lh = sz * 1.02, f = R.font(900, sz);
    const blockH = n * lh, y0 = 540 - blockH / 2 - 30 + (s.kicker ? 30 : 0);
    const beats = (api.TL.music_beats && api.TL.music_beats.beats) || [], downs = (api.TL.music_beats && api.TL.music_beats.downbeats) || [];
    const first = beats.find((b) => b >= T0 + 0.12) ?? T0 + 0.25, step = beats.length > 1 ? Math.max(0.3, Math.min(0.7, (beats[beats.indexOf(first) + 1] ?? first + 0.42) - first)) : 0.42;
    const lands = lines.map((_, k) => { const b = beats.find((x) => x >= first + k * step - 0.02); return b ?? first + k * step; });
    const cols = lines.map((_, k) => R.series(k + (s.index || 0), lines.length + 3, s));
    const dark = gr.dark || gr.spectrum, ink = dark ? C.white : C.navy;
    api.addFn(L, T0, (g, t) => {
      // racing bands: one band of five spectrum strokes crosses on every bar (or every 1.7 s), behind the type
      const bars = downs.filter((d) => d >= T0 - 0.2 && d <= s.t1); const runs = bars.length ? bars : [T0 + 0.1, T0 + 1.8, T0 + 3.5];
      for (const d of runs) { const u = (t - d) / 0.55; if (u < 0 || u > 1) continue; const x = lerp(-500, W + 300, E.io(u));
        g.save(); g.globalAlpha *= 0.55 * (1 - Math.abs(u - 0.5)); for (let k = 0; k < 5; k++) { g.fillStyle = SPECTRUM[(k * 2 + (s.index || 0)) % SPECTRUM.length];
          g.beginPath(); const xx = x - k * 34; g.moveTo(xx, 0); g.lineTo(xx + 22, 0); g.lineTo(xx + 22 - H * 0.38, H); g.lineTo(xx - H * 0.38, H); g.closePath(); g.fill(); } g.restore(); }
      if (s.kicker) R.rise(g, t, T0 + 0.05, (g) => R.text(g, s.kicker, centre ? W / 2 : 180, y0 - 34, R.mono(32, 600), dark ? 'rgba(255,255,255,0.85)' : R.textOn(acc, gr), { upper: true, tracking: 0.16, align: centre ? 'center' : 'left' }), -14, 0.3);
      lines.forEach((ln, k) => {
        const at = lands[k], u = R.prog(t, at - 0.22, 0.22); if (u <= 0) return;
        const w = R.measure(g, ln, f, -0.04), x = centre ? W / 2 - w / 2 : 180, y = y0 + k * lh, dir = k % 2 ? -1 : 1;
        // the colour block wipes in first (from the side the words come from), then the words slam onto it
        const bu = E.p4o(R.prog(t, at - 0.22, 0.2)); g.save(); g.fillStyle = dark ? R.rgba(cols[k], gr.spectrum ? 0.0 : 0.9) : R.mix(cols[k], '#FFFFFF', 0.78);
        if (!gr.spectrum) { const bw = (w + 60) * bu; g.fillRect(dir > 0 ? x - 30 : x + w + 30 - bw, y + sz * 0.08, bw, lh * 0.92); } g.restore();
        const off = (1 - E.p4o(u)) * 420 * dir, a = cl(u * 2.2);
        const light = (c) => { const m = R.mix(c, c, 0).match(/\d+/g).map(Number); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2] > 150; };
        const tink = gr.spectrum ? C.white : dark ? (light(cols[k]) ? C.night : C.white) : C.navy;
        g.save(); g.globalAlpha *= a; g.translate(Math.round(off), 0); R.text(g, ln, x, y + sz * 0.86, f, tink, { tracking: -0.04 }); g.restore();
        if (dark && !gr.spectrum && u >= 1) { /* settled */ }
      });
    });
  };

  // end: the closing card. Fields: headline (e.g. "Thank you"), lines [short lines], cta (a call to action), url, host, host_label.
  // The edge traces retract as the card closes; logo large.
  S.end = (L, s, api) => {
    const gr = R.setGround(L, s, 'board', { depth: 0 }); const g0 = R.g0(), acc = R.accent(s);
    // keep-outs: the centred text block, the host line bottom-left, the logo bottom-right
    const KEEP = [[300, 190, 1620, 900], [60, 20, 1000, 150], [1380, 20, 1920, 150]], inK = (x, y) => KEEP.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
    const defs = R.edgeTraces(R.seed('end' + (s.id || '')), { depth: 420, density: 1.4, bold: true }).filter((d) => !R.crosses(d, inK)), T0 = s.t0, T1 = s.t1;
    const head = s.headline || s.title || '', hsz = R.fitSize(g0, head, 900, 150, 90, 1400, 2, -0.03), hl = R.wrap(g0, head, R.font(900, hsz), 1400, -0.03);
    const lines = (s.lines || []).slice(0, 3), cta = s.cta || '', url = s.url || '', hostTxt = host(s);
    L.bgFn = (g, t) => {
      g.fillStyle = gr.bg; g.fillRect(0, 0, W, H);
      const out = E.p3io(R.prog(t, T1 - 0.9, 0.8));   // retract at the very end
      for (const d of defs) { const f = E.p3o(R.prog(t, T0 + d.delay, d.dur)) * (1 - out);
        R.trace(g, d.P, f, { L: d.L, w: d.w, color: d.color, colors: d.colors, pad: d.pad, padR: 7, cap: d.w > 6 ? 'butt' : 'round', glow: gr.dark && d.w < 6 }); }
    };
    api.addFn(L, T0, (g, t) => {
      const ink = gr.ink, y0 = 250;
      R.headline(g, t, s, hl, W / 2, y0, hsz, ink, { at: T0 + 0.3, align: 'center', weight: 900, tracking: -0.03 });
      let y = y0 + hl.length * hsz * 1.04 + 50;
      lines.forEach((ln, k) => R.rise(g, t, T0 + 0.8 + k * 0.12, (g) => R.text(g, ln, W / 2, y + k * 60, R.font(600, 44), gr.soft, { align: 'center' }), 20));
      y += lines.length * 60 + 30;
      if (cta) R.pop(g, t, T0 + 1.1, W / 2, y + 30, (g) => { const f = R.font(800, 40), w = R.measure(g, cta, f) + 80; R.rr(g, W / 2 - w / 2, y - 12, w, 84, 42); g.fillStyle = acc; g.fill();
        R.text(g, cta, W / 2, y + 44, f, R.mix(acc, '#000000', 0) && (['#F2C230', '#C4D17F', '#8DC63F', '#00AAD2', '#F38CBA', '#EE9A2E'].includes(acc) ? C.navy : C.white), { align: 'center' }); });
      if (url) R.rise(g, t, T0 + 1.3, (g) => R.text(g, url, W / 2, y + 128, R.mono(34, 600), R.textOn(C.blue, gr), { align: 'center' }), 16);
      if (hostTxt) R.rise(g, t, T0 + 0.2, (g) => { R.text(g, hostLabel(s), 96, 70, R.mono(22, 500), gr.soft, { upper: true, tracking: 0.14 }); R.text(g, R.ellipsize(g, hostTxt, R.font(700, 34), 900), 96, 112, R.font(700, 34), ink); }, -16);
      R.rise(g, t, T0 + 0.2, (g) => R.logo(g, api, gr, W - 96, 44, 64, { align: 'right' }), -16);
    });
  };

  const K = {
    themes: { 'agency-light': themeBase(false), 'agency-dark': themeBase(true) },
    defaultTheme: 'agency-light',
    // the logo, every asset, and every `icon` anywhere in the scenes (tinted at draw time)
    assets: (SC, TL) => { const out = [base(SIG_W), base(SIG_D), ...Object.values(TL.assets || {}).map((a) => a && a.src).filter(Boolean)];
      const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if ((k === 'icon' || k === 'logo_src') && typeof v === 'string' && /\.(svg|png|jpg)$/i.test(v)) out.push(v); else if (k !== 'words') walk(v); } };
      walk(SC); return [...new Set(out)]; },
    scenes: {},
    transition,
    chrome,
    ownCaptions: true, ownMarking: true, sceneBox,   // captions and the classification pill live in the kit's bottom bar
    R,
  };
  const wrapScene = (fn) => (L, s, api, base0) => { A = api; DARK = !!api.TH.dark; OPT = api.TL.kit_options || {}; return fn(L, s, api, base0); };
  K.captionChunks = (i) => capChunks(A.SC[i], i, A);   // for tests: the caption lines of scene i
  K.addScenes = (obj) => { for (const [k, fn] of Object.entries(obj)) K.scenes[k] = wrapScene(fn); };
  K.bind = (api) => { A = api; DARK = !!api.TH.dark; OPT = api.TL.kit_options || {}; };   // for kits built on this runtime (goa-academy)
  K.addScenes(S);
  K.fonts = ['900 40px "Inter"', '800 40px "Inter"', '700 40px "Inter"', '600 40px "Inter"', '500 40px "Inter"', '500 40px "Geist Mono"', '600 40px "Geist Mono"'];
  (window.DECK_KITS = window.DECK_KITS || {})['goa-agency'] = K;
  window.GOA_AGENCY = K;
  if (document.readyState === 'loading') for (const f of ['goa-agency-story.js', 'goa-agency-data.js', 'goa-agency-time.js', 'goa-agency-structure.js', 'goa-agency-quiz.js'])
    document.write('<script src="../../engine/kits/' + f + '" onerror="this.remove()"><\/script>');
})();
