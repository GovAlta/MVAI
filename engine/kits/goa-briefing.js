/* goa-briefing — the Government of Alberta daily / plan briefing family (slide briefings and a screen-by-screen
 * tour), re-created on the AIDE deck engine from an internal briefing toolchain (read-only study).
 *
 * Family A: a 150 px #0b2a45 header band with the speaker's portrait circle, name and plain job title on the left and the kicker and
 * section on the right; an H1 and square-marker bullets that appear on their cue words (the current bullet is set in 600 weight;
 * warn = red #c8102e, open = amber #f2a900 markers; a dense variant for > 5 bullets or > 330 characters); a white picture card
 * (screenshot, labelled screenshot grid or a step diagram) with a narrow list on the right; a source footer; a progress bar at the
 * bottom that steps once per scene; burned captions as white Archivo on solid black boxes. There is no motion inside a slide:
 * every change is a hard cut between states, and scenes cut too.
 * Family A2 (tour): one still frame per scene on #0b2135: status chip (Works, Shows empty, Stub, Error, Blocked, Not built), WHO and
 * SCREEN fields and the screenshot at 423,111 (1440 x 810); and the snake flow (440 x 170 boxes, rows run alternately left and right).
 * Kit extensions (not in the references; opt-in only, the defaults stay faithful): `ground: "light"` on tour, flow and tour-title scenes
 * (or kit_options.tour_ground) sets the A2 layouts on the family A page #f4f6f8 instead of build.py's fixed #0b2135; theme briefing-dark.
 * Marking: the platform's classification pill is placed bottom right (K.markingPos), because top right is where slide.html sets the
 * kicker/section block (right: 90) and build.py the A2 tags (x 1480-1780); the references carry no marking.
 * Content is fitted (wrap, then a smaller size, then an ellipsis) and anything cut is reported in window.__kitWarnings.
 *
 * Spec: { kit: "goa-briefing", theme: "briefing-light" | "briefing-dark", kit_options: { speakers: {id: {name, role, portrait}}, speaker },
 *         scenes: [ { type: "title" | "bullets" | "picture" | "grid" | "tour" | "flow", ... } ] }
 * Fields are snake_case. Cues: a bullet's "cue" is an exact phrase of the scene's narration ("phrase#2" = 2nd occurrence) or seconds.
 * Pure function of t: every frame is computed from the scene's state at t (no timers, no randomness).
 */
(function () {
  const W = 1920, H = 1080;
  const FAM = 'Archivo';
  // ---------- tokens (slide.html, build.py, screens.py, pipeline.html) ----------
  const A = { band: '#0b2a45', page: '#f4f6f8', ink: '#1f2933', h1: '#0b2a45', cur: '#0b2a45', role: '#b9cde0', kick: '#7fb3e0', tsub: '#cfdeeb',
    marker: '#0070c4', warn: '#c8102e', open: '#f2a900', sub: '#52606d', foot: '#7b8794', bar: '#0070c4', card: '#ffffff', shadow: 'rgba(0,0,0,0.08)',
    dBox: '#e8f1fa', dLine: '#0070c4', dInk: '#0b2a45', dFoot: '#444444', gLabel: '#222222', gLine: '#c8c8c8' };
  // the same slide on a dark page (briefing-dark): the A2 tour palette applied to family A
  const AD = { ...A, page: '#0b2135', ink: '#dbe4ee', h1: '#ffffff', cur: '#ffffff', sub: '#aabacc', foot: '#aabacc', marker: '#5ec4ce', bar: '#5ec4ce', shadow: 'rgba(0,0,0,0.35)' };
  const TOUR = { dark: { bg: '#0b2135', fg: '#ffffff', muted: '#aabacc', accent: '#5ec4ce', outline: '#3c546e', box: '#163a5a', boxInk: '#ffffff' },
    light: { bg: '#f4f6f8', fg: '#1f2933', muted: '#52606d', accent: '#0070c4', outline: '#c8c8c8', box: '#e8f1fa', boxInk: '#0b2a45' } };
  const STATUS = { works: ['Works', '#208048'], 'shows-empty': ['Shows, empty', '#606a78'], stub: ['Stub', '#6e48a0'], error: ['Error', '#be2828'],
    blocked: ['Blocked', '#c47800'], 'not-built': ['Not built', '#283446'] };
  const statusOf = (v) => { const k = String(v || '').toLowerCase().replace(/[\s,_]+/g, '-').replace(/-+/g, '-'); return STATUS[k] || STATUS[k.replace(/-$/, '')] || [String(v || ''), '#283446']; };
  // Archivo vertical metrics (hhea): ascent .878, descent .210 em; CSS "normal" line height = 1.088 em
  const ASC = 0.878, DESC = 0.21, NORMAL = ASC + DESC;
  const cssBase = (top, lh, size) => top + (lh - NORMAL * size) / 2 + ASC * size;   // baseline of a CSS line box
  const pilBase = (y, size) => y + ASC * size;                                     // PIL draw.text((x, y)) top-of-ascender anchor

  // ---------- text helpers ----------
  const font = (w, s) => `${w} ${Math.round(s * 100) / 100}px "${FAM}"`;
  function setT(g, w, s, tr) { g.font = font(w, s); g.letterSpacing = ((tr || 0) * s) + 'px'; }
  function measure(g, str, w, s, tr) { setT(g, w, s, tr); const m = g.measureText(String(str)).width; g.letterSpacing = '0px'; return m; }
  function text(g, str, x, y, w, s, color, o = {}) {
    const st = o.upper ? String(str).toUpperCase() : String(str);
    setT(g, w, s, o.tracking); g.fillStyle = color; g.textBaseline = 'alphabetic';
    const m = g.measureText(st).width; g.fillText(st, o.align === 'center' ? x - m / 2 : o.align === 'right' ? x - m : x, y); g.letterSpacing = '0px'; return m;
  }
  // greedy wrap like a browser / PIL line breaker; an over-long token breaks after / . - (build.py rule) or by characters
  function wrap(g, str, w, s, maxW, tr, upper) {
    const out = [];
    for (const para of String(str == null ? '' : str).split('\n')) {
      let line = '';
      for (let word of para.split(/\s+/).filter(Boolean)) {
        if (upper) word = word.toUpperCase();
        if (measure(g, word, w, s, tr) > maxW) {   // a token wider than the column: break after / . - (then by characters)
          const parts = word.match(/[^/.-]*[/.-]?/g).filter(Boolean); let cur = line ? line + ' ' : '';
          for (let p of parts) {
            if (measure(g, cur + p, w, s, tr) <= maxW) { cur += p; continue; }
            if (cur.trim()) out.push(cur.trimEnd());
            cur = '';
            while (measure(g, p, w, s, tr) > maxW && p.length > 1) { let k = p.length - 1; while (k > 1 && measure(g, p.slice(0, k), w, s, tr) > maxW) k--; out.push(p.slice(0, k)); p = p.slice(k); }
            cur = p;
          }
          line = cur.trimEnd(); continue;
        }
        const test = line ? line + ' ' + word : word;
        if (!line || measure(g, test, w, s, tr) <= maxW) line = test; else { out.push(line); line = word; }
      }
      out.push(line);
    }
    return out.length ? out : [''];
  }
  const G0 = (() => { const c = document.createElement('canvas'); c.width = c.height = 8; return c.getContext('2d'); })();
  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  // object-fit cover / contain, with object-position
  function cover(g, im, x, y, w, h, px = 0.5, py = 0.5, crop) {
    const [sx0, sy0, sw0, sh0] = crop || [0, 0, im.naturalWidth || im.width, im.naturalHeight || im.height];
    const k = Math.max(w / sw0, h / sh0), sw = w / k, sh = h / k;
    g.drawImage(im, sx0 + (sw0 - sw) * px, sy0 + (sh0 - sh) * py, sw, sh, x, y, w, h);
  }
  function contain(g, im, x, y, w, h, crop) {
    const [sx, sy, sw, sh] = crop || [0, 0, im.naturalWidth || im.width, im.naturalHeight || im.height];
    const k = Math.min(w / sw, h / sh), dw = sw * k, dh = sh * k;
    g.drawImage(im, sx, sy, sw, sh, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }
  // content that cannot be fitted is never dropped silently: a visible note for the author (window.__kitWarnings, read by the job page)
  const WARNED = new Set();
  function warn(s, msg) {
    const m = (s && (s.id || s.type) || 'scene') + ': ' + msg; if (WARNED.has(m)) return; WARNED.add(m);
    window.__kitWarnings = (window.__kitWarnings || []).concat([m]);
  }
  const ellipsize = (str, w, sz, maxW, tr) => { let x = String(str); if (measure(G0, x, w, sz, tr) <= maxW) return x;
    while (x.length > 1 && measure(G0, x + '…', w, sz, tr) > maxW) x = x.slice(0, -1); return x.trimEnd() + '…'; };
  // fit a text block into maxLines lines of a column: try the sizes in order (largest first), then cut the last line with an ellipsis
  function fitBlock(s, field, str, w, sizes, maxW, maxLines) {
    for (const sz of sizes) { const ls = wrap(G0, str, w, sz, maxW); if (ls.length <= maxLines) return { lines: ls, size: sz }; }
    const sz = sizes[sizes.length - 1], ls = wrap(G0, str, w, sz, maxW), out = ls.slice(0, maxLines);
    out[maxLines - 1] = ellipsize(ls.slice(maxLines - 1).join(' '), w, sz, maxW);
    warn(s, `${field} cut to ${maxLines} lines at ${sz} px (${ls.length} needed)`);
    return { lines: out, size: sz };
  }
  const validCrop = (c) => Array.isArray(c) && c.length === 4 && c.every((v) => typeof v === 'number') && c[2] > 0 && c[3] > 0 ? c : null;

  // ---------- runtime binding ----------
  let API = null, OPT = {}, DARK = false;
  const PALA = () => (DARK ? AD : A);
  const assetSrc = (id) => { const a = id && API.TL.assets && API.TL.assets[id]; return a && a.src ? a.src : null; };
  const assetImg = (id) => { const src = assetSrc(id); return src ? API.img(src) : null; };
  const sceneImg = (s) => (s.image && s.image.src ? API.img(s.image.src) : null);
  function speakerOf(s) {
    let sp = s.speaker != null ? s.speaker : OPT.speaker;
    if (typeof sp === 'string') sp = (OPT.speakers && OPT.speakers[sp]) || { name: sp };
    return sp && typeof sp === 'object' ? sp : null;
  }

  // the platform's security marking pill (deck.js drawMarking: mono 600 20 px, tracking .12, 28 px padding, 40 px from the edge, y 26..60 or
  // 1020..1054). The references have no marking, and top right is where the header's kicker and section (right: 90) and the A2 tags
  // (x 1480-1780, y 40) sit, so this kit puts the pill bottom right (K.markingPos): clear of the source footer (ends <= 968), the progress
  // bar (1072) and the centred captions. If a spec forces it top right (marking_pos), the header block and the flow tags end 24 px left of it.
  const markPos = (s) => (s && s.marking_pos) || (API && API.TL.marking_pos) || 'bottom-right';
  function markLeft(s) {
    if (!API || API.TL.marking === false || markPos(s) !== 'top-right') return W;
    const label = String(API.TL.classification || 'Unclassified').toUpperCase(), fam = (API.F && API.F.mono && API.F.mono.family) || FAM;
    G0.font = `600 20px "${fam}"`; G0.letterSpacing = '2.4px'; const w = Math.ceil(G0.measureText(label).width) + 28; G0.letterSpacing = '0px';
    return W - w - 40;
  }
  // ---------- family A chrome inside the scene: header band and source footer ----------
  function drawHeader(g, s) {
    const P = PALA(), sp = speakerOf(s);
    g.fillStyle = P.band; g.fillRect(0, 0, W, 150);
    let x = 90;
    const pim = sp && sp.portrait ? assetImg(sp.portrait) : null;
    if (sp && sp.portrait) {   // 104 px circle with a 4 px white border, object-position 50% 18%
      g.save(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + 52, 75, 52, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x + 52, 75, 48, 0, Math.PI * 2); g.clip();
      if (pim) cover(g, pim, x + 4, 27, 96, 96, 0.5, 0.18); else { g.fillStyle = '#5b7590'; g.fillRect(x + 4, 27, 96, 96); }
      g.restore(); x += 104 + 28;
    }
    if (sp) {
      const name = sp.name || '', role = sp.role || '';
      const hName = 36 * NORMAL, hRole = role ? 4 + 22 * NORMAL : 0, top = (150 - hName - hRole) / 2;
      text(g, name, x, cssBase(top, hName, 36), 700, 36, '#ffffff');
      if (role) text(g, role, x, cssBase(top + hName + 4, 22 * NORMAL, 22), 400, 22, P.role);
    }
    // right: kicker 22/600 uppercase .08em #7fb3e0, section 34/700 (line-height 1.15, max-width 1100)
    const kick = s.kicker || '', sec = s.section || '';
    const secL = sec ? wrap(G0, sec, 700, 34, 1100).slice(0, 2) : [];
    const RX = Math.min(W - 90, markLeft(s) - 24);
    const hK = kick ? 22 * NORMAL : 0, hS = secL.length ? (kick ? 6 : 0) + secL.length * 34 * 1.15 : 0, top = (150 - hK - hS) / 2;
    if (kick) text(g, kick, RX, cssBase(top, hK, 22), 600, 22, P.kick, { align: 'right', upper: true, tracking: 0.08 });
    secL.forEach((ln, k) => text(g, ln, RX, cssBase(top + hK + (kick ? 6 : 0) + k * 34 * 1.15, 34 * 1.15, 34), 700, 34, '#ffffff', { align: 'right' }));
  }
  function drawFoot(g, s) {
    const P = PALA(), pos = s.position || '';
    const pw = pos ? measure(G0, pos, 400, 22) : 0;
    if (pos) text(g, pos, W - 90, cssBase(872, 22 * NORMAL, 22), 400, 22, P.foot, { align: 'right' });
    if (s.source) wrap(G0, s.source, 400, 22, 1740 - (pos ? pw + 24 : 0)).slice(0, 4)
      .forEach((ln, k) => text(g, ln, 90, cssBase(872 + k * 22 * NORMAL, 22 * NORMAL, 22), 400, 22, P.foot));
  }

  // ---------- family A list: H1 + square-marker bullets; one layout per state (the current bullet is 600 weight and may wrap differently) ----------
  const GEO = {
    full: { x: 90, y: 200, w: 1740, h: 660, h1: 60, h1mb: 30, li: 44, lh: 1.28, mb: 26, pl: 52, mt: 19, ms: 18, sub: 30 },
    dense: { x: 90, y: 200, w: 1740, h: 660, h1: 60, h1mb: 30, li: 36, lh: 1.28, mb: 16, pl: 52, mt: 15, ms: 15, sub: 26 },
    pic: { x: 1300, y: 180, w: 570, h: 680, h1: 36, h1mb: 22, li: 28, lh: 1.25, mb: 18, pl: 36, mt: 11, ms: 14, sub: 30 },
  };
  const isDense = (s, bl) => (typeof s.dense === 'boolean' ? s.dense : bl.length > 5 || bl.reduce((a, b) => a + String(b.text || '').length, 0) > 330);
  function listLayout(s, bl, G, k) {
    const out = { h1: [], items: [] };
    const h1L = s.title ? wrap(G0, s.title, 800, G.h1, Math.min(1700, G.w)) : [];
    let y = G.y;
    h1L.forEach((ln) => { out.h1.push({ ln, y: cssBase(y, G.h1 * 1.12, G.h1) }); y += G.h1 * 1.12; });
    if (h1L.length) y += G.h1mb;
    bl.forEach((b, i) => {
      const wgt = i === k ? 600 : 400, L = G.li * G.lh, lines = wrap(G0, b.text || '', wgt, G.li, G.w - G.pl);
      const it = { top: y, wgt, mark: b.mark, lines: lines.map((ln, j) => ({ ln, y: cssBase(y + j * L, L, G.li) })), subs: [] };
      y += lines.length * L;
      if (b.sub) { y += 4; const SL = G.sub * G.lh; for (const ln of wrap(G0, b.sub, 400, G.sub, G.w - G.pl)) { it.subs.push({ ln, y: cssBase(y, SL, G.sub) }); y += SL; } }
      y += G.mb; out.items.push(it);
    });
    return out;
  }
  // bullet times: the deck builder resolves each bullet's cue (first match after the previous bullet; uncued bullets spread) into b.t;
  // a bullet whose time falls within 0.8 s of the voice start is on from the first frame (gr.py rule)
  function bulletTimes(s, bl) {
    const v0 = s.voice ? s.voice.t0 : s.t0, v1 = s.voice ? s.voice.t1 : s.t1 - 0.6, n = bl.length; let after = s.t0;
    const ts = bl.map((b, i) => {
      let t = typeof b.t === 'number' ? b.t : API.cueAt(s, b.cue, null, after);
      if (t == null) t = v0 + (i + 0.5) * Math.max(0.1, v1 - v0) / Math.max(1, n);
      t = Math.max(t, after); after = t; return t;
    });
    if (n && ts[0] - v0 <= 0.8) ts[0] = -Infinity;
    return ts;
  }
  function makeList(s, bl, G) {
    const ts = bulletTimes(s, bl), cache = new Map();
    return (g, t) => {
      let k = -1; for (let i = 0; i < ts.length; i++) if (t >= ts[i]) k = i;
      if (!cache.has(k)) cache.set(k, listLayout(s, bl, G, k));
      const L = cache.get(k), P = PALA();
      g.save(); g.beginPath(); g.rect(G.x, G.y, G.w, G.h); g.clip();
      for (const h of L.h1) text(g, h.ln, G.x, h.y, 800, G.h1, P.h1);
      L.items.forEach((it, i) => {
        if (i > k) return;   // not yet revealed: opacity 0, the layout never reflows
        g.fillStyle = it.mark === 'warn' ? P.warn : it.mark === 'open' ? P.open : P.marker;
        rr(g, G.x + 4, it.top + G.mt, G.ms, G.ms, 3); g.fill();
        for (const l of it.lines) text(g, l.ln, G.x + G.pl, l.y, it.wgt, G.li, i === k ? P.cur : P.ink);
        for (const l of it.subs) text(g, l.ln, G.x + G.pl, l.y, 400, G.sub, P.sub);
      });
      g.restore();
    };
  }
  const bulletsOf = (s) => (Array.isArray(s.bullets) ? s.bullets : []).map((b) => (typeof b === 'string' ? { text: b } : b || {}));

  // ---------- picture card (60,176 1210 x 684, padding 12, white, radius 10, shadow 0 2px 10px) ----------
  const CARD = { x: 60, y: 176, w: 1210, h: 684, pad: 12 };
  function drawCard(g) {
    const P = PALA();
    g.save(); g.shadowColor = P.shadow; g.shadowBlur = 10; g.shadowOffsetY = 2; g.fillStyle = P.card; rr(g, CARD.x, CARD.y, CARD.w, CARD.h, 10); g.fill(); g.restore();
  }
  const INNER = { x: CARD.x + CARD.pad, y: CARD.y + CARD.pad, w: CARD.w - 2 * CARD.pad, h: CARD.h - 2 * CARD.pad };
  // a hand-made step diagram (azure-cloud/diagrams/pipeline.html): drawn on a 1600-wide white sheet, fitted into the card (contain)
  function diagramSheet(d) {
    const steps = (d.steps || []).map((x) => (typeof x === 'string' ? { title: x } : x || {})), per = Math.max(1, Math.min(6, d.per_row || 4));
    const rows = Math.max(1, Math.ceil(steps.length / per)), r0 = d.trigger ? 190 : 60, SH = 270, RG = 350;
    const footY = r0 + (rows - 1) * RG + SH + 30, Hs = Math.max(900, footY + (d.foot ? 60 : 0));
    const c = API.mk(1600, Hs), g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1600, Hs);
    if (d.trigger) {
      const tr = typeof d.trigger === 'string' ? { title: d.trigger } : d.trigger;
      g.save(); g.strokeStyle = A.dLine; g.lineWidth = 3; g.setLineDash([9, 6]); rr(g, 61.5, 41.5, 1477, 81, 10); g.stroke(); g.restore();
      const a = measure(g, tr.title || '', 700, 30), b = tr.note ? measure(g, tr.note, 400, 24) + 16 : 0, x0 = 800 - (a + b) / 2, by = cssBase(40 + 3 + (78 - 30 * NORMAL) / 2, 30 * NORMAL, 30);
      text(g, tr.title || '', x0, by, 700, 30, A.dInk); if (tr.note) text(g, tr.note, x0 + a + 16, by, 400, 24, A.dInk);
    }
    for (let r = 0; r < rows; r++) {
      const row = steps.slice(r * per, r * per + per), bw = (1480 - 40 * (per - 1)) / per, top = r0 + r * RG;
      row.forEach((st, i) => {
        const x = 60 + i * (bw + 40);
        g.fillStyle = st.dashed ? '#ffffff' : A.dBox; rr(g, x + 1.5, top + 1.5, bw - 3, SH - 3, 10); g.fill();
        g.save(); g.strokeStyle = A.dLine; g.lineWidth = 3; if (st.dashed) g.setLineDash([9, 6]); g.stroke(); g.restore();
        let y = top + 3 + 22; const iw = bw - 6 - 44;
        if (st.label) { text(g, st.label, x + 25, cssBase(y, 24 * NORMAL, 24), 700, 24, A.dLine); y += 24 * NORMAL + 8; }
        for (const ln of wrap(g, st.title || '', 700, 29, iw).slice(0, 3)) { text(g, ln, x + 25, cssBase(y, 29 * 1.15, 29), 700, 29, A.dInk); y += 29 * 1.15; }
        y += 10;
        for (const ln of wrap(g, st.text || '', 400, 22, iw)) { if (y + 22 * 1.3 > top + SH - 6) break; text(g, ln, x + 25, cssBase(y, 22 * 1.3, 22), 400, 22, A.dInk); y += 22 * 1.3; }
      });
    }
    if (d.foot) wrap(g, d.foot, 400, 22, 1480).slice(0, 2).forEach((ln, k) => text(g, ln, 60, cssBase(footY + k * 24, 22 * NORMAL, 22), 400, 22, A.dFoot));
    return c;
  }
  // labelled screenshot grid (screens.py): 800 px tiles, 44 px label band (SemiBold 28 #222), 2 px #c8c8c8 outline, 16 px gaps, white sheet
  function gridSheet(tiles, cols) {
    const w = 800, h = 450, lab = 44, rows = Math.max(1, Math.ceil(tiles.length / cols));
    const c = API.mk(cols * w + (cols - 1) * 16, rows * (h + lab) + (rows - 1) * 16), g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    tiles.forEach((tl, k) => {
      const x = (k % cols) * (w + 16), y = Math.floor(k / cols) * (h + lab + 16), im = assetImg(tl.image);
      if (im) cover(g, im, x, y + lab, w, h, 0.5, 0, validCrop(tl.crop)); else { g.fillStyle = '#eef1f4'; g.fillRect(x, y + lab, w, h); }
      g.strokeStyle = A.gLine; g.lineWidth = 2; g.strokeRect(x + 1, y + lab + 1, w - 2, h - 2);
      const lbl = tl.label || tl.image || ''; let s = String(lbl); while (s.length > 1 && measure(g, s, 600, 28) > w - 8) s = s.slice(0, -2) + '…';
      text(g, s, x + 4, pilBase(y + 4, 28), 600, 28, A.gLabel);
    });
    return c;
  }

  // ---------- A2 captions and the tour header ----------
  function tourPal(s) { const gr = s.ground || (OPT.tour_ground) || 'dark'; return TOUR[gr === 'light' ? 'light' : 'dark']; }
  function tourHeader(g, s, P) {
    if (s.kicker) text(g, s.kicker, 48, pilBase(22, 24), 600, 24, P.accent, { upper: true });
    if (s.title) { let x = String(s.title); const mw = Math.min(W - 48, markLeft(s) - 24) - 48; while (x.length > 1 && measure(G0, x, 700, 40) > mw) x = x.slice(0, -2) + '…'; text(g, x, 48, pilBase(52, 40), 700, 40, P.fg); }
  }
  function chip(g, x, y, w, label, size, ink) {
    const [txtl, col] = statusOf(label), h = size + 26;
    rr(g, x, y, w, h, 12); g.fillStyle = col; g.fill();
    if (col === '#283446') { g.strokeStyle = '#ffffff'; g.lineWidth = 2; rr(g, x + 1, y + 1, w - 2, h - 2, 11); g.stroke(); }
    let s = txtl; while (s.length > 1 && measure(G0, s, 700, size) > w - 30) s = s.slice(0, -2) + '…';
    text(g, s, x + 18, pilBase(y + 11, size), 700, size, ink || '#ffffff');
    return y + h;
  }
  const footLines = (f) => (Array.isArray(f) ? f : f ? [f] : []).map(String);

  // ---------- scene types ----------
  const S = {};
  // title: family A title card (full-bleed #0b2a45, padding 200 140) or the A2 tour title (variant "tour")
  S.title = (L, s) => {
    const tour = s.variant === 'tour';
    L.bgFn = (g) => { g.fillStyle = tour ? tourPal(s).bg : A.band; g.fillRect(0, 0, W, H); };
    const kick = s.kicker || '', title = s.title || '', sub = s.subtitle || s.sub || '';
    API.addFn(L, s.t0, (g) => {
      if (tour) {
        const P = tourPal(s);
        if (kick) text(g, kick, 140, pilBase(330, 30), 600, 30, P.accent, { upper: true });
        let y = 380; for (const ln of wrap(G0, title, 800, 84, 1640)) { text(g, ln, 140, pilBase(y, 84), 800, 84, P.fg); y += 100; }
        y += 30; for (const ln of wrap(G0, sub, 400, 36, 1500)) { text(g, ln, 140, pilBase(y, 36), 400, 36, P.muted); y += 52; }
        return;
      }
      let y = 200;
      if (kick) { text(g, kick, 140, cssBase(y, 28 * NORMAL, 28), 600, 28, A.kick, { upper: true, tracking: 0.1 }); y += 28 * NORMAL + 24; }
      for (const ln of wrap(G0, title, 800, 84, 1500).slice(0, 5)) { text(g, ln, 140, cssBase(y, 84 * 1.08, 84), 800, 84, '#ffffff'); y += 84 * 1.08; }
      y += 36;
      for (const ln of wrap(G0, sub, 400, 34, 1450).slice(0, 6)) { text(g, ln, 140, cssBase(y, 34 * 1.35, 34), 400, 34, A.tsub); y += 34 * 1.35; }
    });
  };
  // bullets: header band, H1 and the square-marker list revealed on cues; dense when > 5 bullets or > 330 characters
  S.bullets = (L, s) => {
    const bl = bulletsOf(s), G = isDense(s, bl) ? GEO.dense : GEO.full, list = makeList(s, bl, G);
    L.bgFn = (g) => { g.fillStyle = PALA().page; g.fillRect(0, 0, W, H); };
    API.addFn(L, s.t0, (g, t) => { drawHeader(g, s); list(g, t); drawFoot(g, s); });
  };
  // picture: the white card with one screenshot (letterboxed, never cropped unless `crop` is given) or a step diagram, plus the narrow list
  S.picture = (L, s) => {
    const bl = bulletsOf(s), list = makeList(s, bl, GEO.pic); let sheet = null;
    L.bgFn = (g) => { g.fillStyle = PALA().page; g.fillRect(0, 0, W, H); };
    API.addFn(L, s.t0, (g, t) => {
      drawHeader(g, s); drawCard(g);
      const im = sceneImg(s);
      if (im) contain(g, im, INNER.x, INNER.y, INNER.w, INNER.h, validCrop(s.crop));
      else if (s.diagram) { sheet = sheet || diagramSheet(s.diagram); contain(g, sheet, INNER.x, INNER.y, INNER.w, INNER.h); }
      list(g, t); drawFoot(g, s);
    });
  };
  // grid: a labelled grid of screenshots in the card, plus the narrow list
  S.grid = (L, s) => {
    const bl = bulletsOf(s), list = makeList(s, bl, GEO.pic), all = (Array.isArray(s.tiles) ? s.tiles : []).map((x) => (typeof x === 'string' ? { image: x } : x || {}));
    // screens.py sets at most 3 x 2 tiles of 800 px: past six the 28 px labels can no longer be read, so the first six are kept
    const tiles = all.slice(0, 6);
    if (all.length > 6) warn(s, `grid: ${all.length} tiles, first 6 shown (tiles 7-${all.length} dropped); split them into another grid scene`);
    const cols = Math.max(1, Math.min(4, s.cols || (tiles.length <= 2 ? tiles.length || 1 : tiles.length <= 4 ? 2 : 3))); let sheet = null;
    L.bgFn = (g) => { g.fillStyle = PALA().page; g.fillRect(0, 0, W, H); };
    API.addFn(L, s.t0, (g, t) => {
      drawHeader(g, s); drawCard(g);
      if (tiles.length) { sheet = sheet || gridSheet(tiles, cols); contain(g, sheet, INNER.x, INNER.y, INNER.w, INNER.h); }
      list(g, t); drawFoot(g, s);
    });
  };
  // tour (A2): status chip, optional note, WHO and SCREEN fields on the left rail, the screenshot at 423,111 (1440 x 810)
  S.tour = (L, s) => {
    const P = tourPal(s);
    const F = { note: s.note ? fitBlock(s, 'note', s.note, 600, [24, 22, 20], 340, 6) : null,
      who: s.who ? fitBlock(s, 'WHO', s.who, 400, [26, 23, 20], 340, 4) : null,
      // a path wraps at its / . - breaks; a smaller size keeps it in fewer, longer pieces
      screen: s.screen ? fitBlock(s, 'SCREEN', s.screen, 400, [22, 20, 18], 340, 5) : null };
    const fl = footLines(s.foot); if (fl.length > 2) warn(s, `foot: ${fl.length} lines, first 2 shown`);
    const foot = fl.slice(0, 2).map((ln) => { const x = ellipsize(ln, 400, 18, 360); if (x !== ln) warn(s, 'foot line shortened with an ellipsis'); return x; });
    L.bgFn = (g) => { g.fillStyle = P.bg; g.fillRect(0, 0, W, H); };
    API.addFn(L, s.t0, (g) => {
      tourHeader(g, s, P);
      g.strokeStyle = P.outline; g.lineWidth = 2; g.strokeRect(423, 111, 1441, 811);
      const im = sceneImg(s);
      // fit "cover" (default, the reference): fills 1440 x 810, top-anchored, so a 16:10 capture loses its bottom 10 %; fit "contain"
      // letterboxes the whole capture in the frame (bars in the frame's box colour). crop [x, y, w, h] picks the region first.
      if (im && s.fit === 'contain') { g.fillStyle = P.box; g.fillRect(424, 112, 1438, 808); contain(g, im, 424, 112, 1438, 808, validCrop(s.crop)); }
      else if (im) cover(g, im, 423, 111, 1440, 810, 0.5, 0, validCrop(s.crop)); else { g.fillStyle = P.box; g.fillRect(424, 112, 1438, 808); }
      let y = s.status ? chip(g, 48, 124, 340, s.status, 34) : 124;
      // the 340 px rail holds at most 6 note, 4 WHO and 5 SCREEN lines (y 124..786, above the foot at 862): long values shrink a step,
      // then the last line ends in an ellipsis (with a kit warning) instead of being cut mid-line
      if (F.note) { y += 12; const lh = F.note.size * 4 / 3; for (const ln of F.note.lines) { text(g, ln, 48, pilBase(y, F.note.size), 600, F.note.size, P.fg); y += lh; } }
      if (F.who) { y += 34; text(g, 'WHO', 48, pilBase(y, 20), 600, 20, P.accent); y += 28; const lh = F.who.size * 34 / 26; for (const ln of F.who.lines) { text(g, ln, 48, pilBase(y, F.who.size), 400, F.who.size, P.fg); y += lh; } }
      if (F.screen) { y += 22; text(g, 'SCREEN', 48, pilBase(y, 20), 600, 20, P.accent); y += 28; const lh = F.screen.size * 30 / 22; for (const ln of F.screen.lines) { text(g, ln, 48, pilBase(y, F.screen.size), 400, F.screen.size, P.muted); y += lh; } }
      foot.forEach((ln, k) => text(g, ln, 48, pilBase(862 + k * 26, 18), 400, 18, P.muted));
    });
  };
  // flow (A2): boxes three to a row (all in one row when 4 or fewer); rows snake, odd rows run right to left; 6 px arrows, 28 px heads
  S.flow = (L, s) => {
    const P = tourPal(s), boxes = (Array.isArray(s.boxes) ? s.boxes : []).slice(0, 12).map((b) => (typeof b === 'string' ? { text: b } : b || {}));
    if (Array.isArray(s.boxes) && s.boxes.length > 12) warn(s, `flow: ${s.boxes.length} boxes, first 12 shown`);
    const ts = boxes.map((b) => (b.cue != null ? API.cueAt(s, b.cue, s.t0) : -Infinity));
    L.bgFn = (g) => { g.fillStyle = P.bg; g.fillRect(0, 0, W, H); };
    const per = boxes.length > 4 ? 3 : Math.max(1, boxes.length), bw = 440, gx = 110;
    const rows = []; for (let i = 0; i < boxes.length; i += per) rows.push(boxes.slice(i, i + per).map((b, j) => ({ b, k: i + j })));
    // build.py spaces rows 110 apart (two rows fit above the foot at 878); three or four rows close the gap, then shorten the boxes
    let bh = 170, gy = 110; const nr = rows.length;
    if (nr > 1) { gy = Math.min(110, (850 - 250 - nr * bh) / (nr - 1)); if (gy < 56) { gy = 56; bh = (850 - 250 - (nr - 1) * gy) / nr; } }
    const va = gy / 110;   // vertical arrow geometry scales with the gap (14 / 70 / 92 px at 110)
    API.addFn(L, s.t0, (g, t) => {
      tourHeader(g, s, P);
      const tag = s.tag, RX = Math.min(W - 140, markLeft(s) - 24); let ty = 40;
      if (tag) { chip(g, RX - 300, 40, 300, tag, 30); ty = 120; }
      if (s.diagram_tag !== false && s.diagram_tag != null) {
        const lbl = typeof s.diagram_tag === 'string' ? s.diagram_tag : 'Diagram, not a screen';
        g.strokeStyle = P.muted; g.lineWidth = 2; rr(g, RX - 380 + 1, ty + 1, 378, 44, 10); g.stroke();
        text(g, lbl, RX - 362, pilBase(ty + 10, 24), 600, 24, P.muted);
      }
      let y = 250;
      rows.forEach((row, r) => {
        // full rows are centred (build.py); a short last row keeps the full row's grid so the snake's down arrow lands on its first box
        const cols = nr > 1 ? per : row.length, tot = cols * bw + (cols - 1) * gx, left = (W - tot) / 2;
        let xs = row.map((_, i) => left + i * (bw + gx)); if (r % 2) xs = row.map((_, i) => left + (cols - 1 - i) * (bw + gx));
        row.forEach(({ b, k }, i) => {
          if (t < ts[k]) return;
          const x = xs[i];
          rr(g, x + 1.5, y + 1.5, bw - 3 + 1, bh - 3 + 1, 15); g.fillStyle = P.box; g.fill(); g.strokeStyle = P.accent; g.lineWidth = 3; g.stroke();
          const ls = wrap(G0, b.text || '', 600, 32, bw - 40).slice(0, Math.max(1, Math.floor((bh - 10) / 40))); let yy = y + (bh - ls.length * 40) / 2;
          for (const ln of ls) { text(g, ln, x + bw / 2, pilBase(yy, 32), 600, 32, P.boxInk, { align: 'center' }); yy += 40; }
          const nx = row[i + 1];
          if (nx && t >= ts[nx.k]) {
            const ay = y + bh / 2; g.fillStyle = P.accent;
            if (r % 2 === 0) { const ax = x + bw + 14; g.fillRect(ax, ay - 3, gx - 28, 6); g.beginPath(); g.moveTo(ax + gx - 28, ay - 14); g.lineTo(ax + gx - 8, ay); g.lineTo(ax + gx - 28, ay + 14); g.closePath(); g.fill(); }
            else { const ax = x - 14; g.fillRect(ax - gx + 28, ay - 3, gx - 28, 6); g.beginPath(); g.moveTo(ax - gx + 28, ay - 14); g.lineTo(ax - gx + 8, ay); g.lineTo(ax - gx + 28, ay + 14); g.closePath(); g.fill(); }
          }
        });
        const nxRow = rows[r + 1];
        if (nxRow && t >= ts[nxRow[0].k] && t >= ts[row[row.length - 1].k]) {
          const cx = xs[xs.length - 1] + bw / 2; g.fillStyle = P.accent; g.fillRect(cx - 3, y + bh + 14 * va, 6, 56 * va);
          g.beginPath(); g.moveTo(cx - 14, y + bh + 70 * va); g.lineTo(cx + 14, y + bh + 70 * va); g.lineTo(cx, y + bh + 92 * va); g.closePath(); g.fill();
        }
        y += bh + gy;
      });
      if (s.foot) { let yy = 878; for (const ln of wrap(G0, footLines(s.foot).join(' '), 400, 24, 1640).slice(0, 2)) { text(g, ln, 140, pilBase(yy, 24), 400, 24, P.muted); yy += 32; } }
    });
  };

  // ---------- burned captions (gr.py captions() + the ASS styles): white Archivo on solid black boxes, one box per line ----------
  // family A: Archivo 44, BorderStyle 3, Outline 14, bottom centre, MarginL/R 200, MarginV 40. A2 (tour, flow, tour title): 40, Outline 12, MarginL 440, MarginR 60, MarginV 22.
  const CAPA = { size: 44, out: 14, mv: 40, cx: W / 2, maxW: 1520 }, CAPT = { size: 40, out: 12, mv: 22, cx: (440 + W - 60) / 2, maxW: 1420 };
  const isTourScene = (s) => s && (s.type === 'tour' || s.type === 'flow' || (s.type === 'title' && s.variant === 'tour'));
  const CAPS = new Map();
  function capGroups(s) {
    if (CAPS.has(s)) return CAPS.get(s);
    const ws = (s.words || []).filter((w) => w && w.w && isFinite(w.s)).slice().sort((a, b) => a.s - b.s), cues = []; let cur = [];
    const join = (a) => a.map((w) => w.w).join(' '), end = (w) => (isFinite(w.e) ? w.e : w.s + 0.3);
    const flush = () => { if (cur.length) { cues.push({ s: cur[0].s, e: end(cur[cur.length - 1]), text: join(cur) }); cur = []; } };
    for (const w of ws) {
      const t = String(w.w).trim(); if (!t) continue;
      if (cur.length && (join([...cur, w]).length > 80 || end(w) - cur[0].s > 6.0)) flush();
      if (cur.length && /[.?!]$/.test(String(cur[cur.length - 1].w).trim()) && join(cur).length > 40) flush();
      cur.push(w);
      if (/[.?!:]$/.test(t) && join(cur).length > 12) flush();
    }
    flush();
    for (const c of cues) {   // two balanced lines when over 42 characters
      const x = c.text; c.lines = [x];
      if (x.length > 42) { const mid = Math.floor(x.length / 2); let i = x.lastIndexOf(' ', mid + 7); if (i <= 0) i = x.indexOf(' ', mid); if (i > 0) c.lines = [x.slice(0, i), x.slice(i + 1)]; }
    }
    CAPS.set(s, cues); return cues;
  }
  function drawCaps(g, t, s) {
    const c = capGroups(s).find((q) => q.s <= t && t < q.e); if (!c) return;
    // libass sizing: the ASS font size is the Windows cell height (usWinAscent + usWinDescent = 1.51 em for Archivo), so 44 -> a 29 px em on a 44 px line
    const st = isTourScene(s) ? CAPT : CAPA, em = st.size / 1.51, lh = st.size;
    let sz = em; while (sz > 20 && c.lines.some((ln) => measure(G0, ln, 400, sz) > st.maxW)) sz -= 1;
    const n = c.lines.length, bottom = H - st.mv;
    g.save();
    c.lines.forEach((ln, i) => {
      const top = bottom - (n - i) * lh, w = measure(G0, ln, 400, sz);
      g.fillStyle = '#000000'; g.fillRect(Math.round(st.cx - w / 2 - st.out), Math.round(top - st.out), Math.round(w + 2 * st.out), Math.round(lh + 2 * st.out));
    });
    c.lines.forEach((ln, i) => { const top = bottom - (n - i) * lh; text(g, ln, st.cx, top + 1.1 * sz, 400, sz, '#ffffff', { align: 'center' }); });
    g.restore();
  }

  // ---------- chrome: the progress bar (family A, steps once per scene) and the captions ----------
  const FAMILY_A = (s) => s && !isTourScene(s);
  function chrome(g, t, i, u, api) {
    const s = api.SC[i];
    // the engine's own captions are switched off for this kit (their colours are transparent); this kit draws the ASS look itself
    api.TH.caption.solid = 'rgba(0,0,0,0)';
    if (FAMILY_A(s) && OPT.progress !== false) {
      const n = api.SC.length, p = n > 1 ? i / (n - 1) : 0;
      g.fillStyle = PALA().bar; g.fillRect(0, 1072, Math.round(W * p), 8);
    }
    if (api.CAPS && s) drawCaps(g, t, s);
  }
  // hard cuts only: between scenes as between states
  function transition(g, x) { x.drawScene(g, x.i, x.t); return true; }

  const NONE = 'rgba(0,0,0,0)';
  const theme = (dark) => ({
    name: dark ? 'briefing-dark' : 'briefing-light', dark,
    palette: { bg: dark ? AD.page : A.page, surface: '#ffffff', ink: dark ? AD.ink : A.ink, mute: dark ? AD.sub : A.sub, line: dark ? 'rgba(255,255,255,0.16)' : 'rgba(11,42,69,0.16)',
      accent: dark ? AD.marker : A.marker, 'accent-ink': '#ffffff', good: '#208048', warn: A.warn },
    surface2: dark ? '#163a5a' : '#e8f1fa', chartBase: '#7b8794',
    chapter: { bg: A.band, ink: '#ffffff', mute: A.tsub, accent: A.kick, line: 'rgba(255,255,255,0.16)' },
    caption: { bg: NONE, ink: NONE, dim: NONE, chip: NONE, border: null },
    code: { bg: '#0b2135', bar: '#0b2a45', ink: '#e6edf3', mute: '#aabacc', kw: '#5ec4ce', str: '#9fdcb5', num: '#f2a900', com: '#7b8794', fn: '#7fb3e0' },
    fonts: { display: { family: FAM, weight: 800 }, body: { family: FAM, weight: 400 }, strong: { family: FAM, weight: 600 }, ui: { family: FAM, weight: 600 },
      mono: { family: FAM, weight: 400 }, quote: { family: FAM, weight: 800 } },
    radius: 10, shadow: null, border: true, texture: { grain: 0, grid: null, glow: false, vignette: 0, motif: null }, marker: 'square', kicker: 'caps', chrome: false,
  });

  const wrapScene = (fn) => (L, s, api) => { API = api; DARK = !!api.TH.dark; OPT = api.TL.kit_options || {}; return fn(L, s, api); };
  const K = {
    themes: { 'briefing-light': theme(false), 'briefing-dark': theme(true) },
    defaultTheme: 'briefing-light',
    assets: (SC, TL) => Object.values(TL.assets || {}).map((a) => a && a.src).filter(Boolean),
    scenes: {},
    transition,
    ownCaptions: true,   // the engine skips its captions; chrome() draws the ASS-style boxes
    chrome: (g, t, i, u, api) => { API = api; DARK = !!api.TH.dark; OPT = api.TL.kit_options || {}; chrome(g, t, i, u, api); },
    markingPos: 'bottom-right',
    fonts: ['800 40px "Archivo"', '700 40px "Archivo"', '600 40px "Archivo"', '400 40px "Archivo"'],
  };
  for (const [k, fn] of Object.entries(S)) K.scenes[k] = wrapScene(fn);
  (window.DECK_KITS = window.DECK_KITS || {})['goa-briefing'] = K;
})();
