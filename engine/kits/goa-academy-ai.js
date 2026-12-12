/* goa-academy-ai — the AI Academy screens for teaching people to work with AI tools, added with GOA_ACADEMY.addScenes.
 * Types: prompt, prompt-compare, code, instructor, demo-steps, ui-compare, model-flow, analogy.
 * House rules (see goa-academy.js): content between y 150 and y 1000, x 144..1776; nothing that holds text scales; every box is sized
 * from its wrapped text, with one shared size per row that steps down together; lists build in written order (R.spread); missing
 * optional fields simply do not draw; overlong text shrinks, wraps, then ellipsizes with a warning in window.__kitWarnings.
 * Screenshots and portraits are spec assets (spec.assets id -> { upload, w, h }); the frames, carets, send buttons and guard glyphs are
 * drawn here so they never depend on an icon file. Pure function of t.
 */
(function () {
  const K = window.GOA_ACADEMY; if (!K) return;
  const R = K.R, X = K.X, P = X.P, E = R.E, cl = R.cl, lerp = R.lerp, W = 1920, H = 1080;
  const X0 = 144, X1 = 1776, CW = X1 - X0, TOP = 170, BOT = 985;
  const SP = X.SPECTRUM, TAU = Math.PI * 2;
  const G0 = document.createElement('canvas').getContext('2d');

  // ---------- helpers ----------
  const warn = (s, msg) => { const m = (s.id || s.type) + ': ' + msg; try { const w = window.__kitWarnings || []; if (!w.includes(m)) window.__kitWarnings = w.concat([m]); } catch (e) { /* none */ } };
  const short = (str, n = 40) => { const x = String(str || '').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n - 1) + '…' : x; };
  const capN = (s, arr, n, what) => { const a = Array.isArray(arr) ? arr.filter((x) => x != null) : []; if (a.length > n) warn(s, `${a.length - n} of ${a.length} ${what} dropped (at most ${n})`); return a.slice(0, n); };
  const obj = (x, k = 'text') => (x && typeof x === 'object' ? x : { [k]: x == null ? '' : String(x) });
  // the largest size hi..lo at which str wraps into maxLines; past that, the last line is ellipsized (with a warning)
  const fit = (s, str, weight, hi, lo, maxW, maxLines, what = 'text') => {
    str = String(str || ''); const size = R.fitSize(G0, str, weight, hi, lo, maxW, maxLines), font = R.font(weight, size);
    return { size, font, ...clip(s, R.wrap(G0, str, font, maxW), font, maxW, maxLines, what, size, str) };
  };
  // cut a list of wrapped lines to maxLines and to maxW each (ellipsis + warning)
  const clip = (s, lines, font, maxW, maxLines, what, size, str) => {
    let cut = false;
    if (lines.length > maxLines) { lines = [...lines.slice(0, maxLines - 1), R.ellipsize(G0, lines.slice(maxLines - 1).join(' '), font, maxW)]; cut = true; }
    lines = lines.map((l) => { if (R.measure(G0, l, font) > maxW) { cut = true; return R.ellipsize(G0, l, font, maxW); } return l; });
    if (cut) warn(s, `${what} shortened with "…" (${maxLines} line${maxLines > 1 ? 's' : ''} at ${size} px): "${short(str)}"`);
    return { lines, cut };
  };
  const rgb = (c) => String(R.mix(c, c, 0)).match(/\d+/g).map(Number);
  const lum = (c) => { const [r, g, b] = rgb(c).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const inkOn = (c) => (lum(c) > 0.3 ? P.navy : P.white);
  const tc = (c, gr) => R.textOn(c, gr);
  const named = (c, fb) => (c && R.NAMED[c]) || (/^#[0-9a-f]{6}$/i.test(c || '') ? c : fb);
  const vEnd = (s) => Math.min(s.t1 - 0.5, s.voice ? s.voice.t1 : s.t1 - 0.8);
  const surface = (gr) => (gr.dark ? 'rgba(255,255,255,0.06)' : P.white);
  const line = (gr) => (gr.dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,44,78,0.16)');
  const asset = (api, s, id) => { if (!id) return null; const a = (api.TL.assets || {})[id]; if (!a || !a.src) { warn(s, `asset "${id}" not found`); return null; } return a; };
  const aimg = (api, a) => (a ? api.img(a.src) : null);
  // screenshots drawn every frame are scaled once into an offscreen canvas at their drawn size (keeps a frame fast)
  const IMC = new Map();
  const scaled = (api, im, w, h) => { const k = (im.src || '') + '|' + Math.round(w) + 'x' + Math.round(h); let c = IMC.get(k);
    if (!c) { c = api.mk(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); const cg = c.getContext('2d'); cg.imageSmoothingQuality = 'high'; cg.drawImage(im, 0, 0, c.width, c.height); IMC.set(k, c); if (IMC.size > 24) IMC.delete(IMC.keys().next().value); }
    return c; };
  const initials = (name) => String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  const blink = (t, at) => Math.floor((t - at) * 1.7) % 2 === 0;
  // wrap keeping character offsets into the source string (for typing, underlines and anchors): [{ a, b, text }]
  function wrapIdx(g, str, font, maxW) {
    const out = []; let off = 0;
    for (const para of String(str).split('\n')) {
      const re = /\S+/g; let m, ln = null;
      while ((m = re.exec(para))) { let a = off + m.index; const b = a + m[0].length;
        // a single word wider than the line breaks between characters (so it never runs out of its box)
        while (R.measure(g, str.slice(a, b), font) > maxW) { let k = a + 1; while (k < b && R.measure(g, str.slice(a, k + 1), font) <= maxW) k++; if (ln) out.push(ln); out.push({ a, b: k }); ln = null; a = k; }
        if (a >= b) continue;
        if (!ln) { ln = { a, b }; continue; }
        if (R.measure(g, str.slice(ln.a, b), font) > maxW) { out.push(ln); ln = { a, b }; } else ln.b = b; }
      out.push(ln || { a: off, b: off });
      off += para.length + 1;
    }
    return out.map((l) => ({ ...l, text: str.slice(l.a, l.b) }));
  }
  const widest = (g, lines, font) => Math.max(0, ...lines.map((l) => R.measure(g, typeof l === 'string' ? l : l.text, font)));
  // a segment [a, b) of the source string, on each wrapped line it touches: [{ k, x0, x1 }] (x relative to the line start)
  const segs = (str, lines, font, a, b) => lines.map((l, k) => (a < l.b && b > l.a ? { k, x0: R.measure(G0, str.slice(l.a, Math.max(a, l.a)), font), x1: R.measure(G0, str.slice(l.a, Math.min(b, l.b)), font), a: Math.max(a, l.a), b: Math.min(b, l.b) } : null)).filter(Boolean);
  // headline top-left, fitted (76..52 px, up to 2 lines); bottom = where content may start
  function header(s, gr, o = {}) {
    const str = s.headline || ''; if (!str) return { bottom: 150, has: false, draw: () => {} };
    const f = fit(s, str, 800, o.hi || 76, o.lo || 52, o.maxW || CW, o.lines || 2, 'headline'), at = R.cue(s, s.headlineCue, s.t0 + 0.2);
    return { ...f, has: true, bottom: TOP + f.lines.length * f.size * 1.04, draw: (g, t) => R.headline(g, t, s, f.lines, X0, TOP, f.size, gr.ink, { at }) };
  }
  // push a column of blocks ({ y: ideal top, h }) apart so none overlap, inside [lo, hi]
  function settle(list, lo, hi, gap) {
    const g = list.slice().sort((a, b) => a.y - b.y); let y = lo;
    for (const c of g) { c.y = Math.max(c.y, y); y = c.y + c.h + gap; }
    for (let k = g.length - 1; k >= 0; k--) { const c = g[k], lim = k < g.length - 1 ? g[k + 1].y - gap : hi; if (c.y + c.h > lim) c.y = lim - c.h; }
    for (const c of g) c.y = Math.max(lo, c.y);
  }
  // small glyphs (drawn, so they need no icon file)
  const glyph = {
    check: (g, cx, cy, r, f, col, w = 4) => R.trace(g, [[cx - r * 0.45, cy + r * 0.02], [cx - r * 0.12, cy + r * 0.34], [cx + r * 0.46, cy - r * 0.32]], f, { w, color: col, pad: 'none' }),
    person: (g, cx, cy, r, col) => { g.save(); g.fillStyle = col; g.beginPath(); g.arc(cx, cy - r * 0.32, r * 0.34, 0, TAU); g.fill(); g.beginPath(); g.ellipse(cx, cy + r * 0.62, r * 0.64, r * 0.5, 0, Math.PI, TAU); g.closePath(); g.fill(); g.restore(); },
    sparkle: (g, cx, cy, r, col) => { g.save(); g.fillStyle = col; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 - Math.PI / 2, rr = k % 2 ? r * 0.3 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill();
      g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 - Math.PI / 2, rr = (k % 2 ? 0.3 : 1) * r * 0.36; g.lineTo(cx + r * 0.78 + Math.cos(a) * rr, cy - r * 0.62 + Math.sin(a) * rr); } g.closePath(); g.fill(); g.restore(); },
    file: (g, x, y, h, col) => { const w = h * 0.78, f = h * 0.32; g.save(); g.strokeStyle = col; g.lineWidth = 2.2; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w - f, y); g.lineTo(x + w, y + f); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath();
      g.moveTo(x + w - f, y); g.lineTo(x + w - f, y + f); g.lineTo(x + w, y + f); g.stroke(); g.restore(); },
    arrowUp: (g, cx, cy, r, col) => { g.save(); g.strokeStyle = col; g.lineWidth = Math.max(3, r * 0.14); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(cx, cy + r * 0.45); g.lineTo(cx, cy - r * 0.45); g.moveTo(cx - r * 0.4, cy - r * 0.05); g.lineTo(cx, cy - r * 0.45); g.lineTo(cx + r * 0.4, cy - r * 0.05); g.stroke(); g.restore(); },
    shield: (g, cx, cy, r, col, f = 1) => { g.save(); g.strokeStyle = col; g.lineWidth = Math.max(3, r * 0.11); g.lineJoin = 'round'; g.beginPath(); g.moveTo(cx, cy - r * 0.62); g.lineTo(cx + r * 0.52, cy - r * 0.42); g.lineTo(cx + r * 0.5, cy + r * 0.05);
      g.quadraticCurveTo(cx + r * 0.42, cy + r * 0.45, cx, cy + r * 0.66); g.quadraticCurveTo(cx - r * 0.42, cy + r * 0.45, cx - r * 0.5, cy + r * 0.05); g.lineTo(cx - r * 0.52, cy - r * 0.42); g.closePath(); g.stroke(); g.restore();
      glyph.check(g, cx, cy + r * 0.02, r * 0.5, f, col, Math.max(3, r * 0.11)); },
  };
  // a numbered badge (filled circle, number in a readable ink)
  const badge = (g, x, y, r, n, col, gr) => R.badge(g, x, y, r, n, col, { ink: inkOn(col), ringColor: gr.dark ? P.slate : P.white });
  // a screenshot frame: 'browser' (dots + address bar), 'app' (title bar) or 'none'. Returns the image rectangle for an outer box.
  const BAR = { browser: 46, app: 46, none: 0 };
  function frameRect(kind, x, y, w, h) { const b = BAR[kind] ?? 46, m = kind === 'none' ? 0 : 6; return [x + m, y + b, w - 2 * m, h - b - m]; }
  // the frame size for an image of aspect ar (h / w) inside maxW x maxH
  function frameFit(kind, ar, maxW, maxH) { const b = BAR[kind] ?? 46, m = kind === 'none' ? 0 : 6; let iw = maxW - 2 * m, ih = iw * ar; if (ih + b + m > maxH) { ih = maxH - b - m; iw = ih / ar; } return [iw + 2 * m, ih + b + m]; }
  function drawFrame(g, kind, x, y, w, h, label, gr, im, o = {}, api = null) {
    const b = BAR[kind] ?? 46, [ix, iy, iw, ih] = frameRect(kind, x, y, w, h), dark = gr.dark;
    if (kind !== 'none') { R.rr(g, x, y, w, h, 14); g.fillStyle = dark ? '#1C3350' : '#E4EAF1'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = dark ? 'rgba(255,255,255,0.22)' : 'rgba(0,44,78,0.2)'; g.stroke();
      if (kind === 'browser') { ['#E0705A', '#E5B530', '#58B368'].forEach((c, k) => { g.beginPath(); g.arc(x + 24 + k * 22, y + b / 2, 6.5, 0, TAU); g.fillStyle = c; g.fill(); });
        if (label) { const px = x + 104, pw = w - 104 - 22; g.save(); g.beginPath(); g.roundRect(px, y + 9, pw, 28, 14); g.fillStyle = dark ? 'rgba(255,255,255,0.1)' : P.white; g.fill(); g.restore();
          const f = R.mono(17, 500); R.text(g, R.ellipsize(g, label, f, pw - 32), px + 16, y + 29, f, dark ? '#B4CBDF' : '#4A5C70'); } }
      else if (label) { const f = R.font(700, 19); R.text(g, R.ellipsize(g, label, f, w - 60), x + w / 2, y + 30, f, dark ? '#D5E2EF' : P.navy, { align: 'center' }); } }
    g.save(); g.beginPath(); g.roundRect(ix, iy, iw, ih, kind === 'none' ? 12 : [0, 0, 9, 9]); g.clip(); g.fillStyle = dark ? '#0E1E30' : '#F3F6FA'; g.fillRect(ix, iy, iw, ih);
    if (im) { g.imageSmoothingQuality = 'high'; g.drawImage(api ? scaled(api, im, iw, ih) : im, ix, iy, iw, ih); }
    if (o.after) o.after(g, ix, iy, iw, ih);
    g.restore();
    if (kind === 'none') { R.rr(g, ix, iy, iw, ih, 12); g.lineWidth = 1.5; g.strokeStyle = line(gr); g.stroke(); }
    return [ix, iy, iw, ih];
  }

  const S = {};

  // ---------- prompt: a prompt typed into an input box, then the model's answer below (or beside) it ----------
  const PART_COL = { role: P.blue, task: P.teal, context: P.gold, format: P.violet, audience: P.coral, tone: P.green, example: P.coral, constraints: P.coral, goal: P.teal };
  S.prompt = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, acc = R.accent(s), hd = header(s, gr);
    const side = s.layout === 'side', prompt = String(s.prompt || '').trim(), ans = (Array.isArray(s.answer) ? s.answer.join('\n') : String(s.answer || '')).trim();
    if (!prompt) warn(s, 'prompt is empty');
    const top = hd.bottom + (hd.has ? 44 : 10), avail = BOT - top, PAD = 36, HEAD = 62, SEND = 78, GAP = side ? 40 : 30;
    const boxW = side ? (CW - GAP) / 2 : CW, ptW = boxW - PAD * 2 - SEND, atW = boxW - PAD * 2;
    // parts: role / task / context / format, each an exact phrase of the prompt
    const parts = capN(s, s.parts, 6, 'parts').map((p, k) => { p = obj(p, 'text'); const label = String(p.label || '').trim(), text = String(p.text || ''), ix = text ? prompt.toLowerCase().indexOf(text.toLowerCase()) : -1;
      if (ix < 0) warn(s, `part "${short(label || text, 30)}" is not in the prompt`); return { label, a: ix, b: ix + text.length, col: named(p.color, PART_COL[label.toLowerCase()] || SP[k % SP.length]) }; }).filter((p) => p.a >= 0);
    const tagSz = (ps) => Math.max(13, Math.round(ps * 0.44));
    const ansLines = (font, w, as) => { const out = []; for (const para of ans.split('\n')) { const bl = /^\s*([-•*]|\d+[.)])\s+/.exec(para), txt = bl ? para.slice(bl[0].length) : para;
      if (!txt.trim()) { out.push({ text: '', gap: true }); continue; } const ind = bl ? Math.round(as * 1.1) : 0; R.wrap(G0, txt, font, w - ind).forEach((l, j) => out.push({ text: l, dx: ind, bullet: bl && j === 0 ? (/\d/.test(bl[1]) ? bl[1] : '•') : null })); } return out; };
    let lay = null;
    for (let ps = 40; ps >= 24; ps -= 2) {
      const pf = R.font(500, ps), pl = wrapIdx(G0, prompt, pf, ptW), plh = ps * (parts.length ? 2.2 : 1.42), tail = parts.length ? ps * 1.4 : ps * 0.5;
      const pH = Math.max(HEAD + 90, HEAD + ps * 0.95 + (pl.length - 1) * plh + tail + 26);
      const as = Math.round(ps * 0.86), af = R.font(500, as), al = ans ? ansLines(af, atW, as) : [], alh = as * 1.45;
      const aBody = al.reduce((h, l) => h + (l.gap ? alh * 0.45 : alh), 0), aH = ans ? HEAD + as * 0.95 + aBody - alh + as * 0.5 + 26 : 0;
      lay = { ps, pf, pl, plh, pH, as, af, al, alh, aH };
      const need = side ? Math.max(pH, aH) : pH + (ans ? GAP + aH : 0);
      if (need <= avail && widest(G0, pl, pf) <= ptW && widest(G0, al, af) <= atW) break;
    }
    { // still too tall at the floor: cut the answer (then the prompt) with a warning
      const need = () => (side ? Math.max(lay.pH, lay.aH) : lay.pH + (ans ? GAP + lay.aH : 0));
      if (need() > avail && lay.al.length) { const room = (side ? avail : avail - lay.pH - GAP) - (HEAD + lay.as * 0.95 + lay.as * 0.5 + 26) + lay.alh, n = Math.max(1, Math.floor(room / lay.alh));
        if (n < lay.al.length) { lay.al = lay.al.slice(0, n); const lt = lay.al[n - 1]; lt.text = R.ellipsize(G0, lt.text + ' …', lay.af, atW - (lt.dx || 0)); warn(s, `answer cut to ${n} lines`); }
        lay.aH = HEAD + lay.as * 0.95 + lay.al.reduce((h, l) => h + (l.gap ? lay.alh * 0.45 : lay.alh), 0) - lay.alh + lay.as * 0.5 + 26; }
      if (lay.pH > avail) warn(s, 'prompt is too long for the box');
    }
    const { ps, pf, pl, plh, pH, as, af, al, alh, aH } = lay;
    const total = side ? Math.max(pH, aH) : pH + (ans ? GAP + aH : 0), by = top + Math.max(0, Math.min(40, (avail - total) / 2)), bx = X0;
    const ax = side ? X0 + boxW + GAP : X0, ay = side ? by : by + pH + GAP;
    const tx = bx + PAD, ty0 = by + HEAD + ps * 0.95;
    // part tags under each part's first line segment, pushed apart on a line
    const tsz = tagSz(ps), tagF = R.mono(tsz, 600);
    parts.forEach((p) => { p.segs = segs(prompt, pl, pf, p.a, p.b); const s0 = p.segs[0]; p.tw = R.measure(G0, p.label, tagF, 0.12, true) + 28; p.k = s0 ? s0.k : 0; p.tx = s0 ? tx + s0.x0 : tx; });
    const byLine = {}; parts.forEach((p) => (byLine[p.k] = byLine[p.k] || []).push(p));
    Object.values(byLine).forEach((ps2) => { ps2.sort((a, b) => a.tx - b.tx); let end = -1e9; ps2.forEach((p) => { p.tx = Math.min(Math.max(p.tx, end + 8), tx + ptW + SEND - 20 - p.tw); end = p.tx + p.tw; }); });
    // timing: typing at a readable speed that fits the scene, then send, a short wait, the answer
    const vE = vEnd(s), tBox = T0 + 0.3, tP = Math.max(T0 + 0.7, R.cue(s, s.promptCue, T0 + 0.8));
    const pw = Math.max(1.2, (vE - tP) * (ans ? 0.45 : 0.8)), cps = Math.max(cl(prompt.length / pw, 16, 60), prompt.length / Math.max(0.8, s.t1 - (ans ? 3.2 : 1.2) - tP)), tPe = tP + prompt.length / cps, tSend = tPe + 0.3;
    const tA = Math.max(tSend + 0.7, R.cue(s, s.answerCue, tSend + 1.0)), aw = Math.max(0.8, vE - tA);
    const achars = al.reduce((n, l) => n + l.text.length, 0), typed = s.answer_mode === 'type', acps = Math.max(30, achars / aw), astep = cl(aw / Math.max(1, al.length), 0.08, 0.5);
    let cum = 0; const aY = []; { let y = ay + HEAD + as * 0.95; al.forEach((l) => { if (l.gap) { y += alh * 0.45 - alh; } aY.push(y); l.c0 = cum; cum += l.text.length; y += alh; }); }
    const label = s.tool || 'Prompt', model = s.model || 'Answer', soft = gr.soft;
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      const c = t < tP ? 0 : Math.min(prompt.length, Math.floor((t - tP) * cps)), typing = t >= tP && c < prompt.length;
      R.rise(g, t, tBox, (g) => {
        R.rr(g, bx, by, boxW, pH, 18); g.fillStyle = surface(gr); g.fill(); g.lineWidth = typing ? 3 : 2; g.strokeStyle = typing || (t < tSend) ? R.rgba(acc, 0.85) : line(gr); g.stroke();
        R.text(g, label, tx, by + 40, R.mono(20, 600), soft, { upper: true, tracking: 0.12 });
        g.fillStyle = line(gr); g.fillRect(bx + 1, by + HEAD - 12, boxW - 2, 1.5);
        // the typed text, part underlines that follow the caret, then each part's tag
        let cx = tx, cy = ty0;
        pl.forEach((l, k) => { if (c <= l.a && k > 0) return; const vis = prompt.slice(l.a, Math.max(l.a, Math.min(l.b, c))), y = ty0 + k * plh;
          if (vis) R.text(g, vis, tx, y, pf, gr.ink); if (c >= l.a) { cx = tx + R.measure(g, vis, pf); cy = y; } });
        parts.forEach((p) => { p.segs.forEach((sg) => { const vb = Math.min(sg.b, c); if (vb <= sg.a) return; const y = ty0 + sg.k * plh + ps * 0.2;
          const xs = tx + sg.x0, xe = tx + R.measure(g, prompt.slice(pl[sg.k].a, vb), pf); g.fillStyle = p.col; g.fillRect(xs, y, Math.max(0, xe - xs), Math.max(3, ps * 0.1)); });
          if (c >= p.b) { const u = E.p3o(R.prog(t, tP + p.b / cps, 0.3)); g.save(); g.globalAlpha *= u; g.translate(0, (1 - u) * -8);
            X.tag(g, p.label, p.tx, ty0 + p.k * plh + ps * 0.42 + tsz * 1.19, tc(p.col, gr), { size: tsz, fill: gr.dark ? R.rgba(p.col, 0.2) : R.mix(p.col, '#FFFFFF', 0.88) }); g.restore(); } });
        if (t < tSend + 0.2 && (typing || blink(t, tPe))) { g.fillStyle = acc; g.fillRect(cx + 2, cy - ps * 0.8, 3, ps * 1.0); }
        // send button
        const sx = bx + boxW - PAD - 26, sy = by + pH - 26 - 22, ready = c >= prompt.length && prompt.length > 0;
        g.beginPath(); g.arc(sx, sy, 26, 0, TAU); g.fillStyle = ready ? acc : (gr.dark ? 'rgba(255,255,255,0.12)' : '#E3E9F0'); g.fill();
        glyph.arrowUp(g, sx, sy, 26, ready ? inkOn(acc) : (gr.dark ? 'rgba(255,255,255,0.5)' : '#8B9AAA'));
        R.spark(g, sx, sy, t, tSend, acc, { r: 44 });
      }, 30);
      if (!ans) return;
      R.rise(g, t, tSend + 0.15, (g) => {
        R.rr(g, ax, ay, boxW, aH, 18); g.fillStyle = gr.dark ? 'rgba(255,255,255,0.04)' : '#F5F8FB'; g.fill(); g.lineWidth = 2; g.strokeStyle = line(gr); g.stroke();
        g.beginPath(); g.arc(ax + PAD + 16, ay + 32, 17, 0, TAU); g.fillStyle = acc; g.fill(); glyph.sparkle(g, ax + PAD + 14, ay + 34, 10, inkOn(acc));
        R.text(g, R.ellipsize(g, model, R.font(700, 24), boxW - PAD * 2 - 60), ax + PAD + 46, ay + 41, R.font(700, 24), gr.ink);
        g.fillStyle = line(gr); g.fillRect(ax + 1, ay + HEAD - 6, boxW - 2, 1.5);
        if (t < tA) { for (let k = 0; k < 3; k++) { const ph = ((t - tSend) * 2.2 - k * 0.22) % 1, a = 0.3 + 0.7 * Math.max(0, Math.sin(ph * Math.PI)); g.globalAlpha = a; g.beginPath(); g.arc(ax + PAD + 10 + k * 26, ay + HEAD + as * 0.6, 7, 0, TAU); g.fillStyle = soft; g.fill(); } g.globalAlpha = 1; return; }
        const ac = typed ? Math.floor((t - tA) * acps) : Infinity;
        al.forEach((l, k) => { const y = aY[k]; if (l.gap) return;
          const draw = (g, str) => { if (l.bullet) { if (l.bullet === '•') { g.beginPath(); g.arc(ax + PAD + 8, y - as * 0.32, as * 0.14, 0, TAU); g.fillStyle = acc; g.fill(); } else R.text(g, l.bullet, ax + PAD, y, R.font(700, as), tc(acc, gr)); }
            R.text(g, str, ax + PAD + (l.dx || 0), y, af, gr.ink); };
          if (typed) { const n = ac - l.c0; if (n <= 0 && !(k === 0)) return; if (n > 0) draw(g, l.text.slice(0, n)); }
          else R.rise(g, t, tA + k * astep, (g) => draw(g, l.text), 12, 0.35); });
      }, 24);
    });
  };

  // ---------- prompt-compare: a weak and a strong prompt, each with its result; numbered notes say what changed ----------
  S['prompt-compare'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, hd = header(s, gr);
    const weak = obj(s.weak, 'prompt'), strong = obj(s.strong, 'prompt'), notes = capN(s, s.notes, 4, 'notes').map((n) => obj(n));
    const hasN = notes.length > 0, colW = hasN ? 1080 : CW, NX = X0 + colW + 100, NW = X1 - NX, PAD = 28, GUT = hasN ? 44 : 0, HR = 58, IP = 20;
    const top = hd.bottom + (hd.has ? 40 : 10), avail = BOT - top, GAP = 26;
    const cards = [{ d: weak, kind: 'weak', tag: weak.label || 'Weak prompt', col: P.coral }, { d: strong, kind: 'strong', tag: strong.label || 'Strong prompt', col: P.green }];
    const lay = (ps) => { const pf = R.font(500, ps), rs = Math.round(ps * 0.84), rf = R.font(500, rs), iw = colW - 2 * PAD - GUT, tw = iw - 2 * IP;
      return cards.map((c) => { const pr = String(c.d.prompt || ''), pl = wrapIdx(G0, pr, pf, tw), plh = ps * 1.5, insetH = 18 + ps * 0.92 + (pl.length - 1) * plh + ps * 0.42 + 18;
        const rl = c.d.result ? R.wrap(G0, String(c.d.result), rf, colW - 2 * PAD - GUT) : [], rlh = rs * 1.4;
        const h = HR + insetH + (rl.length ? 32 + 10 + rs * 0.95 + (rl.length - 1) * rlh + rs * 0.4 + 20 : 20);
        return { ...c, pr, pl, plh, insetH, rl, rlh, h, ps, pf, rs, rf, iw, tw, ok: widest(G0, pl, pf) <= tw && widest(G0, rl, rf) <= colW - 2 * PAD - GUT }; }); };
    let C2 = null;
    for (let ps = 38; ps >= 22; ps -= 2) { C2 = lay(ps); if (C2[0].h + GAP + C2[1].h <= avail && C2.every((c) => c.ok)) break; }
    if (C2[0].h + GAP + C2[1].h > avail) { warn(s, 'prompts and results are too long; results cut');
      for (const c of C2) { while (c.rl.length > 1 && C2[0].h + GAP + C2[1].h > avail) { c.rl.pop(); c.h -= c.rlh; } if (c.rl.length) c.rl[c.rl.length - 1] = R.ellipsize(G0, c.rl[c.rl.length - 1] + ' …', c.rf, colW - 2 * PAD - GUT); } }
    const total = C2[0].h + GAP + C2[1].h, y0 = top + Math.max(0, Math.min(30, (avail - total) / 2));
    C2[0].y = y0; C2[1].y = y0 + C2[0].h + GAP;
    C2.forEach((c) => { c.iy = c.y + HR; c.tb = c.iy + 18 + c.ps * 0.92; });
    const st = C2[1];
    // notes: an anchor phrase in the strong prompt (underlined) -> a pad in the card's right gutter -> a leader to the numbered note
    const NCOL = [P.blue, P.teal, P.violet, P.gold];
    let ns = 30, NL = null;
    for (; ns >= 20; ns -= 2) { const f = R.font(600, ns); NL = notes.map((n) => R.wrap(G0, String(n.text || ''), f, NW - 60)); const hh = NL.reduce((a, l) => a + Math.min(3, l.length) * ns * 1.3 + 30, 0); if (hh <= avail && NL.every((l) => l.length <= 3) && NL.every((l) => widest(G0, l, f) <= NW - 60)) break; }
    ns = Math.max(20, ns); const nf = R.font(600, ns);
    const NO = notes.map((n, k) => { const { lines } = clip(s, R.wrap(G0, String(n.text || ''), nf, NW - 60), nf, NW - 60, 3, 'note', ns, n.text); const col = named(n.color, NCOL[k % NCOL.length]);
      const an = String(n.anchor || ''), ix = an ? st.pr.toLowerCase().indexOf(an.toLowerCase()) : -1; if (an && ix < 0) warn(s, `note anchor "${short(an, 30)}" is not in the strong prompt`);
      const sg = ix >= 0 ? segs(st.pr, st.pl, st.pf, ix, ix + an.length) : [], last = sg[sg.length - 1];
      const py = last ? st.tb + last.k * st.plh + st.ps * 0.22 : st.iy + st.insetH * (k + 1) / (notes.length + 1), ex = last ? X0 + PAD + IP + last.x1 : null;
      const h = lines.length * ns * 1.3; return { k, lines, col, sg, py, ex, h, y: py - ns * 0.9 }; });
    NO.forEach((n, k) => { const dup = NO.slice(0, k).filter((m) => Math.abs(m.py - n.py) < 6).length; n.py += dup * 14; });
    settle(NO, top, BOT, 26);
    const padX = X0 + colW - PAD - GUT + 6;
    NO.forEach((n) => { n.by = n.y + ns * 0.9 - ns * 0.36; n.P = R.route([padX, n.py], [NX - 2, n.by], 'h', 0.5); n.L = R.plen(n.P); });
    const ats = R.spread(s, [{ cue: weak.cue }, { cue: strong.cue }, ...notes]).map((x, k) => Math.max(x, T0 + 0.4 + k * 0.3));
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      C2.forEach((c, ci) => { const at = ats[ci], strongSide = c.kind === 'strong', better = strongSide && t >= at + 0.9;
        R.rise(g, t, at, (g) => {
          R.card(g, X0, c.y, colW, c.h, { fill: surface(gr), stroke: R.rgba(c.col, better ? 0.95 : 0.55), width: better ? 3 : 2, notch: 22, r: 16 });
          const tw = X.tag(g, c.tag, X0 + PAD, c.y + 42, tc(c.col, gr), { size: 18, fill: gr.dark ? R.rgba(c.col, 0.18) : R.mix(c.col, '#FFFFFF', 0.9) });
          if (strongSide && s.better !== false) { const bu = E.p3o(R.prog(t, at + 0.9, 0.35)); if (bu > 0) { const lab = s.better_label || 'Better', f = R.font(800, 24), w = R.measure(g, lab, f) + 76, x = X0 + PAD + tw + 16;
            g.save(); g.globalAlpha *= bu; g.translate((1 - bu) * -14, 0); R.rr(g, x, c.y + 20, w, 34, 17); g.fillStyle = P.green; g.fill(); glyph.check(g, x + 24, c.y + 37, 13, 1, P.white, 3.5); R.text(g, lab, x + 44, c.y + 46, f, P.white); g.restore(); } }
          R.rr(g, X0 + PAD, c.iy, c.iw, c.insetH, 12); g.fillStyle = gr.dark ? 'rgba(255,255,255,0.05)' : '#F3F6FA'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = line(gr); g.stroke();
          c.pl.forEach((l, k) => R.text(g, l.text, X0 + PAD + IP, c.tb + k * c.plh, c.pf, gr.ink));
          if (c.rl.length) R.rise(g, t, at + 0.55, (g) => { const ly = c.iy + c.insetH + 32; R.text(g, c.d.result_label || 'Result', X0 + PAD, ly, R.mono(18, 600), gr.soft, { upper: true, tracking: 0.12 });
            c.rl.forEach((l, k) => R.text(g, l, X0 + PAD, ly + 10 + c.rs * 0.95 + k * c.rlh, c.rf, strongSide ? gr.ink : gr.soft)); }, 12);
        }, 26);
      });
      NO.forEach((n) => { const at = ats[2 + n.k]; if (t < at) return;
        n.sg.forEach((sg) => { const u = E.p3o(R.prog(t, at, 0.35)), xs = X0 + PAD + IP + sg.x0, y = st.tb + sg.k * st.plh + st.ps * 0.2; g.fillStyle = n.col; g.fillRect(xs, y, (sg.x1 - sg.x0) * u, 4); });
        R.trace(g, n.P, E.p3o(R.prog(t, at + 0.35, 0.45)), { L: n.L, w: 3, color: n.col, pad: 'none', start: 'ring', padR: 7, padFill: gr.dark ? P.slate : P.white });
        R.rise(g, t, at + 0.6, (g) => { badge(g, NX + 20, n.by, 20, n.k + 1, n.col, gr); n.lines.forEach((l, j) => R.text(g, l, NX + 56, n.y + ns * 0.9 + j * ns * 1.3, nf, gr.ink)); }, 14);
      });
    });
  };

  // ---------- code: a code or JSON block in a dark editor; lines appear in order; highlighted ranges with notes ----------
  const KW = new Set(['true', 'false', 'null', 'None', 'True', 'False', 'def', 'return', 'if', 'elif', 'else', 'for', 'in', 'import', 'from', 'const', 'let', 'var', 'function', 'class', 'await', 'async', 'while', 'and', 'or', 'not', 'with', 'as', 'new', 'try', 'except', 'catch', 'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'ORDER', 'BY', 'GROUP', 'LIMIT', 'export', 'lambda', 'print']);
  function tokens(ln, lang) {
    const com = /^(py|python|yaml|yml|bash|sh|shell|r|toml)$/i.test(lang) ? '#.*$' : /^(js|javascript|ts|typescript|java|c|cpp|cs|go|rust|swift|kotlin)$/i.test(lang) ? '\\/\\/.*$' : /^sql$/i.test(lang) ? '--.*$' : null;
    const re = new RegExp((com ? '(' + com + ')' : '(\\b\\B)') + '|("(?:\\\\.|[^"\\\\])*"?|\'(?:\\\\.|[^\'\\\\])*\'?)|(\\b\\d+(?:\\.\\d+)?\\b)|([A-Za-z_]\\w*)|(\\s+)|([^\\sA-Za-z_\\d"\']+)', 'g');
    const out = []; let m;
    while ((m = re.exec(ln))) { if (!m[0]) { re.lastIndex++; continue; } const rest = ln.slice(re.lastIndex);
      const k = m[1] ? 'com' : m[2] ? (/^\s*:/.test(rest) ? 'key' : 'str') : m[3] ? 'num' : m[4] ? (KW.has(m[4]) ? 'kw' : /^\s*\(/.test(rest) ? 'fn' : 'id') : m[5] ? 'sp' : 'pun';
      out.push({ s: m[0], k }); }
    return out;
  }
  const rangeOf = (r, start) => { if (Array.isArray(r)) return [+r[0] - start, +(r[1] ?? r[0]) - start]; const m = String(r ?? '').match(/(\d+)(?:\s*[-–]\s*(\d+))?/); return m ? [+m[1] - start, +(m[2] || m[1]) - start] : null; };
  S.code = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, hd = header(s, gr), CT = Object.assign({ bg: '#081625', bar: '#0E2238', ink: '#E6F0FA', mute: '#8FA6BF', kw: '#7DB9EC', str: '#8FD4A9', num: '#FFD467', com: '#7F95AD', fn: '#F4A08B' }, api.TH.code || {});
    const COL = { com: CT.com, key: CT.kw, str: CT.str, num: CT.num, kw: CT.fn, fn: '#C3B1E6', id: CT.ink, sp: CT.ink, pun: CT.mute };
    const lang = String(s.language || ''), start = Number.isFinite(+s.start_line) ? Math.max(1, Math.round(+s.start_line)) : 1;
    let src = String(s.code || '').replace(/\t/g, '  ').replace(/\s+$/, ''); if (!src) warn(s, 'code is empty');
    let lines = src.split('\n');
    const top = hd.bottom + (hd.has ? 40 : 10), avail = BOT - top, BARH = 56, PV = 22;
    const hls0 = capN(s, s.highlight || s.highlights, 3, 'highlights').map((h) => { h = obj(h, 'note'); return { ...h, r: rangeOf(h.lines, start) }; }).filter((h) => h.r);
    const hasNotes = hls0.some((h) => h.note), PW = hasNotes ? 1080 : CW, NX = X0 + PW + 80, NW = X1 - NX;
    const nmax = Math.floor((avail - BARH - 2 * PV) / (17 * 1.55));
    if (lines.length > nmax) { warn(s, `code cut to ${nmax} lines (of ${lines.length})`); lines = lines.slice(0, nmax); }
    const n = lines.length, gutter = (sz) => R.measure(G0, String(start + n - 1), R.mono(sz, 500)) + 46;
    let sz = 30; for (; sz > 17; sz -= 1) { const f = R.mono(sz, 500), lh = sz * 1.55; if (n * lh <= avail - BARH - 2 * PV && widest(G0, lines, f) <= PW - gutter(sz) - 30) break; }
    const mf = R.mono(sz, 500), lh = sz * 1.55, GW = gutter(sz), tw = PW - GW - 30;
    if (widest(G0, lines, mf) > tw) { warn(s, 'long code lines shortened with "…"'); lines = lines.map((l) => (R.measure(G0, l, mf) > tw ? R.ellipsize(G0, l, mf, tw) : l)); }
    const toks = lines.map((l) => tokens(l, lang).map((tk) => ({ ...tk, w: R.measure(G0, tk.s, mf) })));
    const PH = BARH + 2 * PV + n * lh, px = X0, py = top + Math.max(0, Math.min(30, (avail - PH) / 2)), ly = (k) => py + BARH + PV + k * lh;   // ly = the line's top
    const vE = vEnd(s), tL = Math.max(T0 + 0.6, R.cue(s, s.codeCue, T0 + 0.6)), step = cl(((vE - tL) * 0.5) / Math.max(1, n), 0.05, 0.35), tDone = tL + n * step;
    const HC = [P.gold, P.teal, P.coral];
    const hls = hls0.map((h, k) => { const r0 = cl(Math.min(h.r[0], h.r[1]), 0, n - 1), r1 = cl(Math.max(h.r[0], h.r[1]), 0, n - 1); if (h.r[0] < 0 || h.r[1] > n - 1) warn(s, `highlight ${h.lines} is outside the code`); return { ...h, r0, r1, col: named(h.color, HC[k % HC.length]), k }; });
    const hAt = R.spread(s, hls).map((x, k) => Math.max(x, tL + (hls[k].r1 + 1) * step + 0.25));
    let nsz = 28, NO = [];
    for (; nsz >= 20; nsz -= 2) { const f = R.font(600, nsz); NO = hls.filter((h) => h.note).map((h) => ({ hl: h, lines: R.wrap(G0, String(h.note), f, NW - 48) })); if (NO.every((o) => o.lines.length <= 4 && widest(G0, o.lines, f) <= NW - 48) && NO.reduce((a, o) => a + o.lines.length * nsz * 1.3 + 84, 0) <= avail) break; }
    nsz = Math.max(20, nsz); const nf = R.font(600, nsz);
    NO = NO.map((o) => { const { lines: ls } = clip(s, R.wrap(G0, String(o.hl.note), nf, NW - 48), nf, NW - 48, 4, 'note', nsz, o.hl.note), h = 26 + 18 + 16 + (ls.length - 1) * nsz * 1.3 + nsz * 0.95 + 22, mid = (ly(o.hl.r0) + ly(o.hl.r1) + lh) / 2;
      return { ...o, lines: ls, h, y: mid - h / 2, mid }; });
    settle(NO, top, BOT, 22);
    NO.forEach((o) => { o.P = R.route([px + PW, o.mid], [NX, o.y + o.h / 2], 'h', 0.5); o.L = R.plen(o.P); });
    const tag = (h) => (h.r0 === h.r1 ? 'Line ' + (start + h.r0) : 'Lines ' + (start + h.r0) + '–' + (start + h.r1));
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      R.rise(g, t, T0 + 0.3, (g) => {
        R.rr(g, px, py, PW, PH, 16); g.fillStyle = CT.bg; g.fill(); if (gr.dark) { g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,0.18)'; g.stroke(); }
        g.save(); g.beginPath(); g.roundRect(px, py, PW, BARH, [16, 16, 0, 0]); g.fillStyle = CT.bar; g.fill(); g.restore();
        ['#E0705A', '#E5B530', '#58B368'].forEach((c, k) => { g.beginPath(); g.arc(px + 26 + k * 22, py + BARH / 2, 6.5, 0, TAU); g.fillStyle = c; g.fill(); });
        let rx = px + PW - 20; if (lang) { const f = R.mono(18, 600), w = R.measure(g, lang, f, 0.12, true) + 28; rx -= w; X.tag(g, lang, rx, py + BARH / 2 + 7, CT.mute, { size: 16 }); rx -= 16; }
        if (s.filename) { const f = R.mono(20, 500); R.text(g, R.ellipsize(g, s.filename, f, rx - (px + 110) - 10), px + 110, py + BARH / 2 + 7, f, CT.ink); }
        // highlight bands behind their lines
        hls.forEach((h, k) => { const u = E.p3o(R.prog(t, hAt[k], 0.4)); if (u <= 0) return; const y = ly(h.r0) - 2, hh = (h.r1 - h.r0 + 1) * lh + 4;
          g.save(); g.globalAlpha *= u; g.fillStyle = R.rgba(h.col, 0.16); g.fillRect(px + GW - 14, y, (PW - GW + 14) * u, hh); g.fillStyle = h.col; g.fillRect(px + 6, y, 5, hh); g.restore(); });
        let cur = null;
        toks.forEach((tk, k) => { const at = tL + k * step, u = R.prog(t, at, 0.22); if (u <= 0) return; const by = ly(k) + lh * 0.5 + sz * 0.36;
          R.text(g, String(start + k), px + GW - 24, by, mf, R.rgba(CT.mute, 0.8), { align: 'right' });
          g.save(); g.beginPath(); g.rect(px + GW - 4, ly(k), (tw + 8) * E.p2o(u), lh); g.clip(); let x = px + GW; for (const p of tk) { if (p.k !== 'sp') R.text(g, p.s, x, by, mf, COL[p.k]); x += p.w; } g.restore();
          cur = [px + GW + tk.reduce((a, p) => a + p.w, 0) * E.p2o(u), ly(k)]; });
        if (cur && (t < tDone + 0.1 || (t < tDone + 2.5 && blink(t, tDone)))) { g.fillStyle = R.rgba(CT.kw, 0.85); g.fillRect(cur[0] + 4, cur[1] + lh * 0.18, sz * 0.55, lh * 0.66); }
      }, 26);
      NO.forEach((o) => { const at = hAt[o.hl.k] + 0.2; if (t < at) return;
        R.trace(g, o.P, E.p3o(R.prog(t, at, 0.4)), { L: o.L, w: 3, color: o.hl.col, pad: 'dot', padR: 6 });
        R.rise(g, t, at + 0.3, (g) => { R.card(g, NX, o.y, NW, o.h, { fill: surface(gr), stroke: R.rgba(o.hl.col, 0.8), width: 2, notch: 18, r: 14 }); g.fillStyle = o.hl.col; g.fillRect(NX, o.y + 16, 5, o.h - 32);
          R.text(g, tag(o.hl), NX + 24, o.y + 26 + 18, R.mono(18, 600), tc(o.hl.col, gr), { upper: true, tracking: 0.12 });
          o.lines.forEach((l, j) => R.text(g, l, NX + 24, o.y + 26 + 18 + 16 + nsz * 0.95 + j * nsz * 1.3, nf, gr.ink)); }, 14);
      });
    });
  };

  // ---------- instructor: a speaker card, or a lower-third band at the bottom of the content area ----------
  function portrait(g, im, cx, cy, r, name, col, gr) {
    if (im) { const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.max(2 * r / iw, 2 * r / ih), dw = iw * k, dh = ih * k;
      g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip(); g.drawImage(im, cx - dw / 2, cy - r - (dh - 2 * r) * 0.2, dw, dh); g.restore(); return; }
    g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fillStyle = gr.dark ? R.rgba(col, 0.28) : R.mix(col, '#FFFFFF', 0.82); g.fill();
    const ini = initials(name) || '?'; R.text(g, ini, cx, cy + r * 0.27, R.font(800, r * (ini.length > 1 ? 0.72 : 0.85)), tc(col, gr), { align: 'center', tracking: -0.02 });
  }
  S.instructor = (L, s, api) => {
    const lower = s.variant === 'lower-third', gr = R.setGround(L, s, lower ? 'board' : 'paper'), T0 = s.t0, acc = R.accent(s);
    const pa = asset(api, s, s.portrait || s.asset), back = lower ? asset(api, s, s.backdrop) : null, name = String(s.name || ''), meta = [s.role, s.organisation || s.organization].filter(Boolean);
    if (!name) warn(s, 'instructor has no name');
    if (!lower) {
      const hd = header(s, gr), TXW = 1000, f1 = fit(s, name, 800, 96, 60, TXW, 2, 'name'), rf = fit(s, s.role || '', 600, 44, 30, TXW, 2, 'role'), of = fit(s, s.organisation || s.organization || '', 500, 36, 26, TXW, 2, 'organisation');
      const bf = fit(s, s.bio || '', 500, 36, 26, TXW, 2, 'bio');
      const parts = []; let h = 0;
      if (s.kicker) { parts.push({ k: 'kick', y: h + 26 }); h += 56; }
      parts.push({ k: 'name', y: h }); h += f1.lines.length * f1.size * 1.04;
      if (s.role) { h += 22; parts.push({ k: 'role', y: h }); h += rf.lines.length * rf.size * 1.22; }
      if (s.organisation || s.organization) { h += 8; parts.push({ k: 'org', y: h }); h += of.lines.length * of.size * 1.25; }
      if (s.bio) { h += 34; parts.push({ k: 'bio', y: h }); h += bf.lines.length * bf.size * 1.34; }
      const r = 200, top = hd.bottom + 20, cy = top + (BOT - top) / 2 - 10, ty = cy - h / 2, cx = 144 + r + 40, tx = cx + r + 110;
      api.addFn(L, T0, (g, t) => {
        hd.draw(g, t);
        R.rise(g, t, T0 + 0.25, (g) => { portrait(g, aimg(api, pa), cx, cy, r, name, acc, gr); }, 30);
        const ru = E.p3o(R.prog(t, T0 + 0.45, 0.8)); if (ru > 0) { g.save(); g.strokeStyle = acc; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, r + 18, -Math.PI / 2, -Math.PI / 2 + TAU * ru); g.stroke(); g.restore(); }
        let k = 0;
        for (const p of parts) { const at = T0 + 0.5 + (k++) * 0.14, y = ty + p.y;
          if (p.k === 'kick') R.rise(g, t, at, (g) => R.text(g, s.kicker, tx, y, R.mono(26, 600), tc(acc, gr), { upper: true, tracking: 0.16 }), 18);
          if (p.k === 'name') R.headline(g, t, s, f1.lines, tx, y, f1.size, gr.ink, { at });
          if (p.k === 'role') R.rise(g, t, at, (g) => rf.lines.forEach((l, j) => R.text(g, l, tx, y + rf.size * 0.9 + j * rf.size * 1.22, rf.font, gr.ink)), 18);
          if (p.k === 'org') R.rise(g, t, at, (g) => { g.fillStyle = acc; g.fillRect(tx, y + of.size * 0.45, 26, 4); of.lines.forEach((l, j) => R.text(g, l, tx + 42, y + of.size * 0.9 + j * of.size * 1.25, of.font, gr.soft)); }, 18);
          if (p.k === 'bio') R.rise(g, t, at, (g) => bf.lines.forEach((l, j) => R.text(g, l, tx, y + bf.size * 0.9 + j * bf.size * 1.34, bf.font, gr.soft)), 18);
        }
      });
      return;
    }
    // lower third: a band across the bottom of the content area, over an optional backdrop image (a slide, a session still)
    const hd = back ? { bottom: 150, has: false, draw: () => {} } : header(s, gr), r = 64, PADX = 36, BX = X0, TXW0 = CW - (PADX * 2 + r * 2 + 40) - 12;
    const nf = fit(s, name, 800, 52, 38, TXW0, 1, 'name'), mstr = meta.join('  ·  '), mf = fit(s, mstr, 600, 32, 24, TXW0, 1, 'role and organisation'), bfit = fit(s, s.bio || '', 500, 28, 22, TXW0, 2, 'bio');
    const textW = Math.max(R.measure(G0, nf.lines[0] || '', nf.font), mstr ? R.measure(G0, mf.lines[0], mf.font) : 0, ...bfit.lines.map((l) => R.measure(G0, l, bfit.font)), s.kicker ? R.measure(G0, s.kicker, R.mono(20, 600), 0.14, true) : 0);
    const BW = Math.min(CW, PADX * 2 + r * 2 + 40 + textW + 12);
    let th = (s.kicker ? 34 : 0) + nf.size * 1.0 + (mstr ? 14 + mf.size : 0) + (s.bio ? 14 + bfit.lines.length * bfit.size * 1.3 : 0);
    const BH = Math.max(r * 2 + 44, th + 48), BY = BOT - BH, tx = BX + PADX + r * 2 + 40;
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      if (back) R.rise(g, t, T0 + 0.15, (g) => { const im = aimg(api, back), fy = 160, fh = BOT - fy; g.save(); g.beginPath(); g.roundRect(X0, fy, CW, fh, 16); g.clip(); g.fillStyle = gr.dark ? '#0E1E30' : '#E8EEF5'; g.fillRect(X0, fy, CW, fh);
        if (im) { const iw = im.naturalWidth, ih = im.naturalHeight, k = Math.max(CW / iw, fh / ih); g.drawImage(scaled(api, im, iw * k, ih * k), X0 + (CW - iw * k) / 2, fy + (fh - ih * k) / 2, iw * k, ih * k); }
        const lg = g.createLinearGradient(0, BY - 120, 0, BOT); lg.addColorStop(0, 'rgba(0,20,40,0)'); lg.addColorStop(1, 'rgba(0,20,40,0.45)'); g.fillStyle = lg; g.fillRect(X0, BY - 120, CW, BOT - BY + 120); g.restore(); }, 20);
      const u = E.p3o(R.prog(t, T0 + 0.45, 0.55)); if (u <= 0) return;
      g.save(); g.globalAlpha *= cl(u * 1.8); g.translate((1 - E.backo(u, 1.1)) * -90, 0);
      R.rr(g, BX, BY, BW, BH, 16); g.fillStyle = gr.dark ? P.slate2 : P.white; g.fill(); g.lineWidth = 1.5; g.strokeStyle = line(gr); g.stroke();
      const bu = E.p3o(R.prog(t, T0 + 0.6, 0.5)); g.fillStyle = acc; g.fillRect(BX, BY + 18, 6, (BH - 36) * bu);
      portrait(g, aimg(api, pa), BX + PADX + r, BY + BH / 2, r, name, acc, gr);
      let y = BY + (BH - th) / 2;
      if (s.kicker) { R.text(g, s.kicker, tx, y + 20, R.mono(20, 600), tc(acc, gr), { upper: true, tracking: 0.14 }); y += 34; }
      R.text(g, nf.lines[0] || '', tx, y + nf.size * 0.8, nf.font, gr.ink, { tracking: -0.01 }); y += nf.size * 1.0;
      if (mstr) { y += 14; R.rise(g, t, T0 + 0.75, (g) => R.text(g, mf.lines[0], tx, y + mf.size * 0.8, mf.font, tc(acc, gr)), 10); y += mf.size; }
      if (s.bio) { y += 14; const yb = y; R.rise(g, t, T0 + 0.9, (g) => bfit.lines.forEach((l, j) => R.text(g, l, tx, yb + bfit.size * 0.85 + j * bfit.size * 1.3, bfit.font, gr.soft)), 10); }
      g.restore();
    });
  };

  // ---------- demo-steps: numbered steps on the left; a screenshot on the right; each step boxes its region ----------
  S['demo-steps'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, hd = header(s, gr), a = asset(api, s, s.asset);
    if (!a) warn(s, 'demo-steps has no screenshot asset');
    const kind = ['browser', 'app', 'none'].includes(s.frame) ? s.frame : 'browser', ar = a && a.w && a.h ? a.h / a.w : 0.625;
    const top = hd.bottom + (hd.has ? 40 : 10), avail = BOT - top, LW = 560, FX0 = X0 + LW + 56;
    const [FW, FH] = frameFit(kind, ar, X1 - FX0, avail), fx = X1 - FW, fy = top + Math.max(0, (avail - FH) / 2);
    const steps = capN(s, s.steps, 6, 'steps').map((x) => obj(x)), n = steps.length, TXW = LW - 76 - 22, PADV = 16, GAP = 14;
    let sz = 34, rows = [];
    for (; sz >= 22; sz -= 2) { const f = R.font(600, sz); rows = steps.map((st) => R.wrap(G0, String(st.text || ''), f, TXW)); const hh = rows.reduce((h, l) => h + Math.max(1, l.length) * sz * 1.28 + 2 * PADV + GAP, -GAP);
      if (rows.every((l) => l.length <= 3 && widest(G0, l, f) <= TXW) && hh <= avail) break; }
    sz = Math.max(22, sz); const f = R.font(600, sz);
    rows = steps.map((st) => clip(s, R.wrap(G0, String(st.text || ''), f, TXW), f, TXW, 3, 'step', sz, st.text).lines);
    const hs = rows.map((l) => Math.max(1, l.length) * sz * 1.28 + 2 * PADV - sz * 0.28), tot = hs.reduce((a2, b) => a2 + b + GAP, -GAP);
    let yy = top + Math.max(0, (avail - tot) / 2); const ys = hs.map((h) => { const y = yy; yy += h + GAP; return y; });
    const ats = R.spread(s, steps).map((x, k) => Math.max(x, T0 + 0.9 + k * 0.2));
    const boxes = steps.map((st) => { const b = Array.isArray(st.box) ? st.box.map(Number) : st.box && typeof st.box === 'object' ? [st.box.x, st.box.y, st.box.w, st.box.h].map(Number) : null;
      if (!b || b.some((v) => !Number.isFinite(v))) return null; const x = cl(b[0]), y = cl(b[1]); return [x, y, cl(b[2], 0.01, 1 - x), cl(b[3], 0.01, 1 - y)]; });
    const cols = steps.map((st, k) => named(st.color, SP[k % SP.length]));
    const cur = (t) => { let k = -1; ats.forEach((at, i) => { if (t >= at) k = i; }); return k; };
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      const k = cur(t);
      R.rise(g, t, T0 + 0.3, (g) => drawFrame(g, kind, fx, fy, FW, FH, s.url || s.title || '', gr, aimg(api, a), { after: (g, ix, iy, iw, ih) => {
        if (k < 0) return; const bk = boxes[k]; if (!bk) return;
        // the box glides from the previous step's region to this one; outside it the screenshot dims
        let pk = k - 1; while (pk >= 0 && !boxes[pk]) pk--; const u = E.p3io(R.prog(t, ats[k], 0.55)), pb = pk >= 0 ? boxes[pk] : null;
        const bb = pb ? bk.map((v, j) => lerp(pb[j], v, u)) : bk, al = pb ? 1 : u, rx = ix + bb[0] * iw, ry = iy + bb[1] * ih, rw = bb[2] * iw, rh = bb[3] * ih, col = cols[k];
        g.save(); g.globalAlpha *= al * 0.5; g.beginPath(); g.rect(ix, iy, iw, ih); g.roundRect(rx - 6, ry - 6, rw + 12, rh + 12, 10); g.fillStyle = '#04121F'; g.fill('evenodd'); g.restore();
        g.save(); g.globalAlpha *= al; g.lineWidth = 4; g.strokeStyle = col; g.beginPath(); g.roundRect(rx - 6, ry - 6, rw + 12, rh + 12, 10); g.stroke(); g.restore();
        const bx = cl(rx - 6, ix + 20, ix + iw - 20), by2 = cl(ry - 6, iy + 20, iy + ih - 20); g.save(); g.globalAlpha *= al; badge(g, bx, by2, 18, k + 1, col, gr); g.restore();
        if (!pb) R.spark(g, rx + rw / 2, ry + rh / 2, t, ats[k] + 0.2, col, { r: Math.min(90, Math.max(rw, rh)) }); } }, api), 30, 0.5);
      steps.forEach((st, i) => { const at = ats[i]; if (t < at) return; const y = ys[i], h = hs[i], col = cols[i], active = i === k, done = i < k;
        R.rise(g, t, at, (g) => {
          if (active) { const u = E.p3o(R.prog(t, at, 0.3)); g.save(); g.globalAlpha *= u; R.rr(g, X0, y, LW, h, 14); g.fillStyle = surface(gr); g.fill(); g.lineWidth = 3; g.strokeStyle = col; g.stroke(); g.restore(); }
          const cx = X0 + 38, cy = y + PADV + sz * 0.62;
          if (done) { g.beginPath(); g.arc(cx, cy, 22, 0, TAU); g.fillStyle = col; g.fill(); glyph.check(g, cx, cy, 20, 1, inkOn(col), 4); }
          else badge(g, cx, cy, 22, i + 1, col, gr);
          rows[i].forEach((l, j) => R.text(g, l, X0 + 76, y + PADV + sz * 0.92 + j * sz * 1.28, f, done ? gr.soft : gr.ink));
        }, 22);
      });
    });
  };

  // ---------- ui-compare: two screenshots side by side (before / after, or two tools), each with up to 3 numbered callouts ----------
  S['ui-compare'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, hd = header(s, gr), kind = ['browser', 'app', 'none'].includes(s.frame) ? s.frame : 'app';
    const top = hd.bottom + (hd.has ? 36 : 10), avail = BOT - top, GAPX = 56, COLW = (CW - GAPX) / 2, TR = 58;
    const sides = [obj(s.left, 'title'), obj(s.right, 'title')].map((d, k) => { const a = asset(api, s, d.asset); const cs = capN(s, d.callouts, 3, 'callouts').map((c) => obj(c));
      return { d, a, ar: a && a.w && a.h ? a.h / a.w : 0.625, cs, col: named(d.color, k ? P.teal : P.coral), x: X0 + k * (COLW + GAPX) }; });
    let ls = 28, LS = null;
    for (; ls >= 20; ls -= 2) { const f = R.font(600, ls); LS = sides.map((sd) => sd.cs.map((c) => R.wrap(G0, String(c.text || ''), f, COLW - 48))); if (LS.every((x) => x.every((l) => l.length <= 2 && widest(G0, l, f) <= COLW - 48))) break; }
    ls = Math.max(20, ls); const lf = R.font(600, ls);
    sides.forEach((sd) => { sd.ll = sd.cs.map((c) => clip(s, R.wrap(G0, String(c.text || ''), lf, COLW - 48), lf, COLW - 48, 2, 'callout', ls, c.text).lines); sd.lh = sd.ll.reduce((h, l) => h + l.length * ls * 1.28 + 14, 0); });
    const listH = Math.max(...sides.map((sd) => sd.lh)), maxFH = avail - TR - (listH ? 26 + listH : 0);
    sides.forEach((sd) => { const [fw, fh] = frameFit(kind, sd.ar, COLW, maxFH); sd.fw = fw; sd.fh = fh; sd.fx = sd.x + (COLW - fw) / 2; });
    const FHm = Math.max(...sides.map((sd) => sd.fh)), blockH = TR + FHm + (listH ? 26 + listH : 0), y0 = top + Math.max(0, Math.min(40, (avail - blockH) / 2)), fy = y0 + TR, listY = fy + FHm + 26;
    sides.forEach((sd) => { sd.fy = fy + (FHm - sd.fh) / 2; const tagW = sd.d.tag ? R.measure(G0, sd.d.tag, R.mono(20, 600), 0.12, true) + 28 + 16 : 0;
      sd.tf = fit(s, sd.d.title || '', 700, 36, 26, COLW - tagW, 1, 'title'); sd.tagW = tagW; });
    const items = []; sides.forEach((sd, k) => { items.push({ cue: sd.d.cue, side: k }); sd.cs.forEach((c, j) => items.push({ cue: c.cue, side: k, j })); });
    const ats = R.spread(s, items).map((x, i) => Math.max(x, T0 + 0.35 + i * 0.15));
    sides.forEach((sd, k) => { sd.at = ats[items.findIndex((it) => it.side === k && it.j == null)]; sd.cat = sd.cs.map((c, j) => ats[items.findIndex((it) => it.side === k && it.j === j)]); });
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      sides.forEach((sd) => {
        R.rise(g, t, sd.at, (g) => {
          let x = sd.x; if (sd.d.tag) x += X.tag(g, sd.d.tag, x, y0 + 36, tc(sd.col, gr), { size: 20, fill: gr.dark ? R.rgba(sd.col, 0.2) : R.mix(sd.col, '#FFFFFF', 0.88) }) + 16;
          if (sd.tf.lines[0]) R.text(g, sd.tf.lines[0], x, y0 + 38, sd.tf.font, gr.ink);
          drawFrame(g, kind, sd.fx, sd.fy, sd.fw, sd.fh, sd.d.url || sd.d.app || '', gr, aimg(api, sd.a), { after: (g, ix, iy, iw, ih) => { sd.ir = [ix, iy, iw, ih]; } }, api);
          if (!sd.ir) sd.ir = frameRect(kind, sd.fx, sd.fy, sd.fw, sd.fh);
        }, 28, 0.45);
        const [ix, iy, iw, ih] = sd.ir || frameRect(kind, sd.fx, sd.fy, sd.fw, sd.fh);
        let ly = listY;
        sd.cs.forEach((c, j) => { const at = sd.cat[j], hh = sd.ll[j].length * ls * 1.28 + 14, yy = ly; ly += hh; if (t < at) return;
          const hasBox = Number.isFinite(+c.w) && Number.isFinite(+c.h), px = ix + cl(+c.x || 0) * iw, py = iy + cl(+c.y || 0) * ih;
          if (hasBox) { const u = E.p3o(R.prog(t, at, 0.4)), rw = cl(+c.w) * iw, rh = cl(+c.h) * ih; g.save(); g.beginPath(); g.rect(ix, iy, iw, ih); g.clip(); g.globalAlpha *= u; g.lineWidth = 3.5; g.strokeStyle = sd.col; g.beginPath(); g.roundRect(px, py, rw, rh, 8); g.stroke(); g.fillStyle = R.rgba(sd.col, 0.1); g.fill(); g.restore(); }
          const bx = cl(px, ix + 22, ix + iw - 22), by = cl(py, iy + 22, iy + ih - 22);
          R.pop(g, t, at + 0.1, bx, by, (g) => badge(g, bx, by, 19, j + 1, sd.col, gr), 0.35); R.spark(g, bx, by, t, at + 0.25, sd.col, { r: 46 });
          R.rise(g, t, at + 0.2, (g) => { badge(g, sd.x + 16, yy + ls * 0.55, 16, j + 1, sd.col, gr); sd.ll[j].forEach((l, q) => R.text(g, l, sd.x + 48, yy + ls * 0.9 + q * ls * 1.28, lf, gr.ink)); }, 12);
        });
      });
    });
  };

  // ---------- model-flow: input (prompt + files) -> model -> output, with optional guard stations; a signal travels through ----------
  S['model-flow'] = (L, s, api) => {
    const gr = R.setGround(L, s, 'paper'), T0 = s.t0, acc = R.accent(s), hd = header(s, gr);
    const inp = obj(s.input, 'prompt'), mod = obj(s.model, 'label'), out = obj(s.output, 'text'), guards = capN(s, s.guards, 3, 'guards').map((x) => obj(x, 'label'));
    const top = hd.bottom + (hd.has ? 40 : 10), avail = BOT - top, gB = guards.filter((x) => x.position === 'before'), gA = guards.filter((x) => x.position !== 'before');
    const GW = guards.length > 2 ? 170 : 200, MW = 330, GR = 54, m = guards.length + 1, midNeed = guards.length * GW + MW + (m + 1) * 34;
    const CWD = Math.max(300, Math.min(470, (CW - midNeed) / 2)), PADC = 28, ITW = CWD - 2 * PADC;
    // the input and output cards (one shared text size)
    const files = capN(s, inp.files, 3, 'files').map((x) => (typeof x === 'string' ? x : x && x.name) || '');
    let cs = 34, I = null, O = null;
    for (; cs >= 20; cs -= 2) { const f = R.font(500, cs); I = R.wrap(G0, String(inp.prompt || ''), f, ITW); O = R.wrap(G0, String(out.text || ''), f, ITW); if (I.length <= 5 && O.length <= 6 && widest(G0, I, f) <= ITW && widest(G0, O, f) <= ITW) break; }
    cs = Math.max(20, cs); const cf = R.font(500, cs), clh = cs * 1.34;
    I = clip(s, R.wrap(G0, String(inp.prompt || ''), cf, ITW), cf, ITW, 5, 'input prompt', cs, inp.prompt).lines; O = clip(s, R.wrap(G0, String(out.text || ''), cf, ITW), cf, ITW, 6, 'output text', cs, out.text).lines;
    const hdOf = (d) => 64 + (d.title ? 50 : 0), HIN = hdOf(inp), HOUT = hdOf(out), chipH = 44, inH = HIN + (I.length ? cs * 0.9 + (I.length - 1) * clh + 22 : 0) + files.length * (chipH + 10) + 14, outH = HOUT + Math.max(1, O.length) * clh + 16;
    const mlab = mod.label || 'Large language model', mlf = fit(s, mlab, 700, 32, 24, MW - 44, 2, 'model label'), mH = 34 + 84 + 20 + mlf.lines.length * mlf.size * 1.2 + (mod.name ? 40 : 0) + 24;
    const gl = guards.map((x) => fit(s, x.label || (x.kind === 'human' ? 'Human review' : 'Automatic check'), 700, 30, 22, GW, 2, 'guard label'));
    const blockH = Math.max(inH, outH, mH, GR * 2 + 30 + 2 * 36), cy = top + Math.max(blockH / 2, (avail) / 2 - 10);
    // stations along the line
    const ST = [{ k: 'in', w: CWD, h: inH, d: inp }]; gB.forEach((x) => ST.push({ k: 'guard', w: GR * 2, d: x, gi: guards.indexOf(x) })); ST.push({ k: 'model', w: MW, h: mH, d: mod }); gA.forEach((x) => ST.push({ k: 'guard', w: GR * 2, d: x, gi: guards.indexOf(x) })); ST.push({ k: 'out', w: CWD, h: outH, d: out });
    ST[0].x = X0; ST[ST.length - 1].x = X1 - CWD; const inner = ST.slice(1, -1), span = (X1 - CWD) - (X0 + CWD), used = inner.reduce((a2, x) => a2 + x.w, 0), gap = (span - used) / (inner.length + 1);
    let xx = X0 + CWD + gap; inner.forEach((x) => { x.x = xx; xx += x.w + gap; });
    ST.forEach((x, k) => { x.cx = x.x + x.w / 2; x.col = x.k === 'guard' ? named(x.d.color, x.d.kind === 'human' ? P.violet : P.teal) : x.k === 'model' ? acc : x.k === 'out' ? P.green : P.blue; });
    const ats = R.spread(s, ST.map((x) => ({ cue: x.d.cue }))).map((x, k) => Math.max(x, T0 + 0.9 + k * 0.4));
    const lineP = [[X0 + CWD, cy], [X1 - CWD, cy]], ex = (k) => ST[k].x + ST[k].w, en = (k) => ST[k].x;
    const head = (t) => { let x = null; for (let k = 1; k < ST.length; k++) { const a1 = ats[k], dur = Math.min(0.8, Math.max(0.25, a1 - ats[k - 1] - 0.1)), u = R.prog(t, a1 - dur, dur);
      if (t >= a1 - dur && t < a1) return { k, u: E.io(u), x: lerp(ex(k - 1), en(k), E.io(u)) }; if (t >= a1) x = { k, u: 1, x: en(k) }; } return x; };
    const lit = (k, t) => t >= ats[k];
    const softTile = (col) => (gr.dark ? R.rgba(col, 0.2) : R.mix(col, '#FFFFFF', 0.88));
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      // the line, then the travelled part in the accent, then the signal
      R.trace(g, lineP, E.p3o(R.prog(t, T0 + 0.4, 0.7)), { w: 4, color: line(gr), pad: 'none', cap: 'butt' });
      const hp = head(t); if (hp) { g.fillStyle = acc; g.fillRect(X0 + CWD, cy - 2.5, hp.x - (X0 + CWD), 5); if (hp.u < 1) R.pulse(g, [[ex(hp.k - 1), cy], [en(hp.k), cy]], hp.u, { color: gr.dark ? P.white : R.mix(acc, '#FFFFFF', 0.3), w: 6, len: 80 }); }
      ST.forEach((st, k) => { const on = lit(k, t), at = T0 + 0.3 + k * 0.12, col = st.col;
        R.rise(g, t, at, (g) => {
          if (st.k === 'in' || st.k === 'out') {
            const y = cy - st.h / 2; R.card(g, st.x, y, st.w, st.h, { fill: surface(gr), stroke: on ? col : line(gr), width: on ? 3 : 2, notch: 20, r: 16 });
            X.tag(g, st.k === 'in' ? (inp.tag || 'Input') : (out.tag || 'Output'), st.x + PADC, y + 46, tc(col, gr), { size: 20, fill: softTile(col) });
            const ttl = st.k === 'in' ? inp.title : out.title; if (ttl) { const tf = R.font(700, 30); R.text(g, R.ellipsize(g, ttl, tf, ITW), st.x + PADC, y + 64 + 28, tf, gr.ink); }
            if (st.k === 'in') { let yy = y + HIN; I.forEach((l, j) => R.text(g, l, st.x + PADC, yy + cs * 0.9 + j * clh, cf, gr.ink)); if (I.length) yy += cs * 0.9 + (I.length - 1) * clh + 22;
              files.forEach((fn) => { R.rr(g, st.x + PADC, yy, ITW, chipH, 10); g.fillStyle = gr.dark ? 'rgba(255,255,255,0.06)' : '#F1F5F9'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = line(gr); g.stroke();
                glyph.file(g, st.x + PADC + 14, yy + 10, 24, tc(P.blue, gr)); const f = R.mono(20, 500); R.text(g, R.ellipsize(g, fn, f, ITW - 62), st.x + PADC + 46, yy + 29, f, gr.ink); yy += chipH + 10; }); }
            else { if (!on) { for (let j = 0; j < Math.max(1, O.length); j++) { g.fillStyle = gr.dark ? 'rgba(255,255,255,0.08)' : '#E8EEF4'; R.rr(g, st.x + PADC, y + HOUT + j * clh + 4, ITW * (j === O.length - 1 ? 0.6 : 0.95), cs * 0.62, 6); g.fill(); } }
              else O.forEach((l, j) => R.rise(g, t, ats[k] + 0.1 + j * 0.08, (g) => R.text(g, l, st.x + PADC, y + HOUT + cs * 0.9 + j * clh, cf, gr.ink), 10, 0.3)); }
          } else if (st.k === 'model') {
            const y = cy - st.h / 2; R.rr(g, st.x, y, st.w, st.h, 22); g.fillStyle = on ? (gr.dark ? R.rgba(col, 0.3) : R.mix(col, '#FFFFFF', 0.86)) : surface(gr); g.fill(); g.lineWidth = on ? 3 : 2; g.strokeStyle = on ? col : line(gr); g.stroke();
            const gy = y + 34 + 42; g.beginPath(); g.arc(st.cx, gy, 42, 0, TAU); g.fillStyle = on ? col : (gr.dark ? 'rgba(255,255,255,0.12)' : '#E3E9F0'); g.fill(); glyph.sparkle(g, st.cx - 4, gy + 4, 24, on ? inkOn(col) : gr.soft);
            mlf.lines.forEach((l, j) => R.text(g, l, st.cx, y + 34 + 84 + 20 + mlf.size * 0.9 + j * mlf.size * 1.2, mlf.font, gr.ink, { align: 'center' }));
            if (mod.name) R.text(g, R.ellipsize(g, mod.name, R.mono(20, 600), st.w - 40), st.cx, y + st.h - 28, R.mono(20, 600), gr.soft, { align: 'center', upper: true, tracking: 0.1 });
            if (on && k + 1 < ST.length && t < ats[k + 1] - 0.3) for (let q = 0; q < 3; q++) { const ph = ((t - ats[k]) * 2 - q * 0.22) % 1; g.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(ph * Math.PI)); g.beginPath(); g.arc(st.cx - 22 + q * 22, y + st.h + 22, 5, 0, TAU); g.fillStyle = col; g.fill(); g.globalAlpha = 1; }
          } else {
            g.beginPath(); g.arc(st.cx, cy, GR, 0, TAU); g.fillStyle = on ? softTile(col) : (gr.dark ? P.slate : P.white); g.fill(); g.lineWidth = on ? 4 : 3; g.strokeStyle = on ? col : line(gr); g.stroke();
            const gc = on ? tc(col, gr) : gr.soft; if (st.d.icon && R.icon(g, st.d.icon, st.cx - GR * 0.5, cy - GR * 0.5, GR, gc)) { /* icon from the spec */ } else if (st.d.kind === 'human') glyph.person(g, st.cx, cy + 2, GR * 0.6, gc); else glyph.shield(g, st.cx, cy, GR, gc, on ? E.p3o(R.prog(t, ats[k] + 0.1, 0.3)) : 0);
            const lf = gl[st.gi]; lf.lines.forEach((l, j) => R.text(g, l, st.cx, cy + GR + 24 + lf.size * 0.9 + j * lf.size * 1.2, lf.font, on ? gr.ink : gr.soft, { align: 'center' }));
            if (on && st.d.kind === 'human' && t >= ats[k] + 0.15) { const u = E.p3o(R.prog(t, ats[k] + 0.15, 0.3)); g.beginPath(); g.arc(st.cx + GR * 0.72, cy - GR * 0.72, 17, 0, TAU); g.fillStyle = col; g.globalAlpha *= u; g.fill(); glyph.check(g, st.cx + GR * 0.72, cy - GR * 0.72, 15, 1, inkOn(col), 3); g.globalAlpha = 1; }
          }
        }, 22);
        if (on) R.spark(g, st.cx, cy, t, ats[k], col, { r: Math.min(st.w, 160) * 0.6 });
      });
    });
  };

  // ---------- analogy: a concept and an everyday comparison joined by "is like", then where the comparison breaks down ----------
  S.analogy = (L, s, api) => {
    const gr = R.setGround(L, s, 'board'), T0 = s.t0, acc = R.accent(s), hd = header(s, gr);
    const A = obj(s.concept, 'term'), B = obj(s.analogy, 'title'), brk = s.breaks || s.breaks_down || '', join = s.joiner || 'is like';
    const top = hd.bottom + (hd.has ? 44 : 10), avail = BOT - top, JW = 210, CWD = (CW - JW) / 2, PAD = 40, TW = CWD - 2 * PAD, ICO = 92;
    const colA = named(A.color, P.blue), colB = named(B.color, P.gold), colX = P.coral;
    let ts = 60, bs = 36, LA = null;
    const mk = (ts, bs) => [A, B].map((d) => { const tf = R.font(800, ts), bf = R.font(500, bs); return { tl: R.wrap(G0, String(d.term || d.title || ''), tf, TW), bl: R.wrap(G0, String(d.text || ''), bf, TW) }; });
    const brkW = CW - 2 * PAD, brkH = (sz) => (brk ? 40 + 30 + 14 + R.wrap(G0, brk, R.font(600, sz), brkW).length * sz * 1.3 + 20 : 0);
    const cardH = (L2, ts, bs) => Math.max(...L2.map((x) => PAD + ((A.icon || B.icon) ? ICO + 28 : 0) + (A.kicker || B.kicker ? 40 : 0) + x.tl.length * ts * 1.06 + (x.bl.length ? 18 + x.bl.length * bs * 1.32 : 0) + PAD - bs * 0.3));
    for (;;) { LA = mk(ts, bs); const ok = LA.every((x) => x.tl.length <= 2 && x.bl.length <= 4 && widest(G0, x.tl, R.font(800, ts)) <= TW && widest(G0, x.bl, R.font(500, bs)) <= TW);
      if (ok && cardH(LA, ts, bs) + (brk ? 36 + brkH(Math.max(26, bs - 4)) : 0) <= avail) break; if (ts <= 40 && bs <= 24) break; ts = Math.max(40, ts - 4); bs = Math.max(24, bs - 2); }
    const tf = R.font(800, ts), bf = R.font(500, bs);
    LA = [A, B].map((d) => ({ tl: clip(s, R.wrap(G0, String(d.term || d.title || ''), tf, TW), tf, TW, 2, 'term', ts, d.term || d.title).lines, bl: clip(s, R.wrap(G0, String(d.text || ''), bf, TW), bf, TW, 4, 'text', bs, d.text).lines }));
    const ch = cardH(LA, ts, bs), xs = Math.max(26, bs - 4), xf = R.font(600, xs), xl = brk ? clip(s, R.wrap(G0, brk, xf, brkW), xf, brkW, 3, 'breaks', xs, brk).lines : [], bh = brk ? 40 + 30 + 14 + xl.length * xs * 1.3 + 20 - xs * 0.3 : 0;
    const total = ch + (brk ? 36 + bh : 0), y0 = top + Math.max(0, Math.min(60, (avail - total) / 2)), by = y0 + ch + 36;
    const ats = R.spread(s, [{ cue: A.cue }, { cue: B.cue }, { cue: s.breaksCue }]).map((x, k) => Math.max(x, T0 + 0.4 + k * 0.5));
    const card = (g, t, d, l, x, col, at) => R.rise(g, t, at, (g) => {
      R.card(g, x, y0, CWD, ch, { fill: surface(gr), stroke: R.rgba(col, 0.7), width: 2, notch: 22, r: 18 }); g.fillStyle = col; g.fillRect(x, y0 + 22, 6, ch - 44);
      let y = y0 + PAD;
      if (A.icon || B.icon) { R.rr(g, x + PAD, y, ICO, ICO, 18); g.fillStyle = gr.dark ? R.rgba(col, 0.22) : R.mix(col, '#FFFFFF', 0.86); g.fill(); if (d.icon) R.icon(g, d.icon, x + PAD + 20, y + 20, ICO - 40, tc(col, gr)); y += ICO + 28; }
      if (A.kicker || B.kicker) { if (d.kicker) R.text(g, d.kicker, x + PAD, y + 22, R.mono(20, 600), tc(col, gr), { upper: true, tracking: 0.14 }); y += 40; }
      l.tl.forEach((ln, j) => R.text(g, ln, x + PAD, y + ts * 0.82 + j * ts * 1.06, tf, gr.ink, { tracking: -0.015 })); y += l.tl.length * ts * 1.06;
      if (l.bl.length) { y += 18; l.bl.forEach((ln, j) => R.text(g, ln, x + PAD, y + bs * 0.92 + j * bs * 1.32, bf, gr.soft)); }
    }, 30);
    api.addFn(L, T0, (g, t) => {
      hd.draw(g, t);
      card(g, t, A, LA[0], X0, colA, ats[0]);
      // the joiner: a line across the gap and an "is like" pill on it
      const jy = y0 + ch / 2, ju = E.p3o(R.prog(t, ats[1] - 0.35, 0.4)); if (ju > 0) { g.save(); g.strokeStyle = acc; g.lineWidth = 3; g.setLineDash([3, 9]); g.beginPath(); g.moveTo(X0 + CWD, jy); g.lineTo(X0 + CWD + JW * ju, jy); g.stroke(); g.restore();
        const jf = R.font(800, 30), jw = Math.min(JW - 16, R.measure(g, join, jf) + 44), jx = X0 + CWD + JW / 2 - jw / 2; g.save(); g.globalAlpha *= ju; R.rr(g, jx, jy - 26, jw, 52, 26); g.fillStyle = acc; g.fill();
        R.text(g, R.ellipsize(g, join, jf, jw - 24), X0 + CWD + JW / 2, jy + 10, jf, inkOn(acc), { align: 'center' }); g.restore(); }
      card(g, t, B, LA[1], X1 - CWD, colB, ats[1]);
      if (brk) R.rise(g, t, ats[2], (g) => {
        R.rr(g, X0, by, CW, bh, 16); g.fillStyle = gr.dark ? R.rgba(colX, 0.12) : R.mix(colX, '#FFFFFF', 0.92); g.fill(); g.lineWidth = 2; g.strokeStyle = R.rgba(colX, 0.6); g.stroke(); g.fillStyle = colX; g.fillRect(X0, by + 16, 6, bh - 32);
        R.text(g, s.breaks_label || 'Where it breaks down', X0 + PAD, by + 40 + 4, R.mono(20, 600), tc(colX, gr), { upper: true, tracking: 0.14 });
        xl.forEach((ln, j) => R.text(g, ln, X0 + PAD, by + 40 + 30 + xs * 0.92 + j * xs * 1.3, xf, gr.ink)); }, 22);
    });
  };

  K.addScenes(S);
})();
