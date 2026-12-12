/* goa-kinetic-screen — screens and walkthroughs on screenshots or video segments, added to goa-kinetic with K.addScenes.
 *
 *  screen        the internal "real screen" beat (story-briefing day-6.1 / day-6.2): a framed screenshot or footage clip (radius 18,
 *                4 px rgba(255,255,255,.18) border, shadow 0 30 80 rgba(0,0,0,.45)) that enters at scale .82 -> 1 over .5 s power3.out,
 *                then pushes in on a cue (power2.inOut, transform-origin x% y%) or drifts 1 -> 1.06; NOW / WILL / PROPOSED overlay chips,
 *                a spotlight box with the surround dimmed, a seal stamp, a phone frame whose content scrolls, a side-notes column with a
 *                menu strip, a zoom cut-in (a new beat with the region fitted into 1720 x 640). Kit chrome stays on.
 *  walk          the live-walkthrough look of the internal recorder (walkthrough/overlay.js), made from frames: a full-frame app
 *                screenshot or clip with no kit chrome, a tracked #0081A2 highlight box, an arrow cursor that glides with
 *                cubic-bezier(.22,.61,.36,1), a click ripple, typed text (38 ms per key), smooth scroll on a tall capture, a persona bar,
 *                a caption pill and a PDF panel over a scrim. Overlay sizes are the recorder's CSS px x 1.25 (1536-wide viewport -> 1080p).
 *  walk_chapter  the #0D2B4F chapter / intro card (#__walk-card): mono kicker #8FD3E6, 84/800 title, 38 px #CFE6F0 subtitle, the gradient
 *                rule, staggered rise; silent cards run ~2.8 s (set duration), the intro card is narrated.
 *
 * Chrome convention (deliberate, kit-wide): screen scenes keep the goa-kinetic chrome, so the section label sits bottom right under the
 * progress rail like every other goa-kinetic scene. The internal frames (18-d61, 28b-d62) put it top right; we keep one label position across
 * the kit (the top-right corner also holds the platform's classification pill), so do not treat the bottom-right label as a defect.
 * Full-frame walk footage has no kit chrome; walk scenes put the classification pill bottom right by default (web apps keep the account
 * menu top right); a scene `marking_pos` or a spec-level `marking_pos` overrides it. Screen-shaped captures are letterboxed whole (`fit`).
 * Nothing is dropped silently: notes, chips or values that cannot fit push a line to window.__kitWarnings ('<scene id>: <what>').
 *
 * Regions are [x, y, w, h] fractions of the image. Cues are narration phrases ("word#2") or seconds from the scene start.
 * Every function here is a pure function of t; static parts are cached in offscreen canvases.
 */
(function () {
  const K = window.GOA_KINETIC; if (!K) return;
  const R = K.R, C = R.C, E = R.E, cl = R.cl;
  const W = 1920, H = 1080, PX = 1.25;   // PX: recorder CSS px -> 1080p px
  const TEAL = '#0081A2', CARD = '#0D2B4F', KICK = '#8FD3E6', SUB = '#CFE6F0';
  const UI = 'Inter', MONO = 'IBM Plex Mono';
  const uiF = (w, sz) => R.font(w, sz, UI);
  const monoF = (sz, w = 500) => R.font(w, sz, MONO);

  // ---------- easing ----------
  // CSS cubic-bezier(x1,y1,x2,y2), solved by bisection (deterministic, ~20 steps)
  const bez = (x1, y1, x2, y2) => (u) => {
    if (u <= 0) return 0; if (u >= 1) return 1;
    let a = 0, b = 1, s = u;
    for (let i = 0; i < 22; i++) { s = (a + b) / 2; const x = 3 * (1 - s) ** 2 * s * x1 + 3 * (1 - s) * s * s * x2 + s ** 3; if (x < u) a = s; else b = s; }
    return 3 * (1 - s) ** 2 * s * y1 + 3 * (1 - s) * s * s * y2 + s ** 3;
  };
  const GLIDE = bez(0.22, 0.61, 0.36, 1), EASE = bez(0.25, 0.1, 0.25, 1), EOUT = bez(0, 0, 0.58, 1), EIO = bez(0.42, 0, 0.58, 1);
  const p2io = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);   // GSAP power2.inOut
  const lerp = (a, b, u) => a + (b - a) * u;
  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const okRegion = (r) => Array.isArray(r) && r.length === 4 && r.every(isNum);
  // visible build warnings (deck pages collect window.__kitWarnings); each message once
  const warn = (api, s, msg) => {
    const id = s.id || ('scene ' + ((api.SC || []).indexOf(s) + 1)), m = id + ': ' + msg;
    try { const w = window.__kitWarnings || []; if (!w.includes(m)) window.__kitWarnings = w.concat([m]); } catch (e) { /* no window */ }
  };

  // ---------- pictures: a screenshot (static) or the scene's video segment ----------
  // Only the scene's own `image` may be a video (the engine prefetches its frames for frame-exact renders); other asset ids are stills.
  function pic(api, s, ref) {
    let im = null;
    if (ref === true || ref == null) im = s.image || null;
    else if (typeof ref === 'string') im = (api.TL.assets || {})[ref] || null;
    if (!im || !im.src) return null;
    const el = api.img(im.src), P = { im, el, w: im.w || (el && el.naturalWidth) || 1600, h: im.h || (el && el.naturalHeight) || 1000 };
    if (im.video && im === s.image) {   // the engine's image block draws the right frame for t; render it at 8x and scale down (corner clip ~2 px)
      const L2 = { items: [], s }, k = 8;
      api.imageBlock(L2, { ...s, image: im, focus: [], motion: 'none' }, { x: 0, y: 0, w: P.w * k, h: P.h * k }, { at: -1e9, alignX: 'left', alignY: 'top', bare: true });
      const it = L2.items.find((x) => x.fn); if (it) { P.vfn = it.fn; P.VL = L2; P.k = k; P.VW = L2.V ? L2.V.w : P.w * k; P.VH = L2.V ? L2.V.h : P.h * k; }
    }
    return P;
  }
  function drawPic(g, t, P, x, y, w, h) {
    if (!P) { g.fillStyle = '#E9EDF2'; g.fillRect(x, y, w, h); return; }
    if (P.vfn) { g.save(); g.translate(x, y); g.scale(w / P.VW, h / P.VH); P.vfn(g, t, P.VL); g.restore(); }
    else if (P.el) g.drawImage(P.el, x, y, w, h);
    else { g.fillStyle = '#E9EDF2'; g.fillRect(x, y, w, h); }
  }
  const lines = (g, str, font, maxW, tr = 0) => String(str || '').split('\n').flatMap((p) => R.wrap(g, p, font, maxW, tr));

  // ---------- status tags (NOW solid, WILL dashed, PROPOSED dashed, DECIDED outline, CHECKING amber) ----------
  const TAGS = { now: 'NOW', will: 'WILL', proposed: 'PROPOSED', decided: 'DECIDED', checking: 'BEING CHECKED', chk: 'BEING CHECKED' };
  const tagKey = (t) => String(t || '').toLowerCase().replace(/^being\s+/, '').trim();
  const tagText = (t) => TAGS[tagKey(t)] || String(t || '').toUpperCase();
  // o: {size, padX, padY, accent, onAccent, amber}
  function tagW(g, tag, o) { return R.measure(g, tagText(tag), monoF(o.size), 0.1) + o.padX * 2; }
  function drawTag(g, tag, x, cy, o) {
    const k = tagKey(tag), txt = tagText(tag), w = tagW(g, tag, o), h = o.size * 1.3 + o.padY * 2, y = cy - h / 2;
    const col = k === 'checking' || k === 'chk' ? o.amber : o.accent;
    g.save();
    if (k === 'now') { g.fillStyle = col; R.rr(g, x, y, w, h, 8); g.fill(); }
    else { g.strokeStyle = col; g.lineWidth = 2; if (k === 'will' || k === 'proposed') g.setLineDash([6, 4]); R.rr(g, x + 1, y + 1, w - 2, h - 2, 8); g.stroke(); g.setLineDash([]); }
    R.text(g, txt, x + o.padX, cy + o.size * 0.36, monoF(o.size), k === 'now' ? o.onAccent : col, { tracking: 0.1 });
    g.restore(); return w;
  }

  // ============================================================== screen ==============================================================
  function camAt(moves, t) {   // camera {z, ox, oy}: origin in frame fractions (CSS transform-origin), z scale
    let c = { z: 1, ox: 0.5, oy: 0.5 };
    for (const m of moves) {
      if (t < m.t) break;
      const u = p2io(cl((t - m.t) / m.d)), from = m.from;
      c = { z: lerp(from.z, m.z, u), ox: from.z > 1.001 ? lerp(from.ox, m.ox, u) : m.ox, oy: from.z > 1.001 ? lerp(from.oy, m.oy, u) : m.oy };
    }
    return c;
  }
  // image fraction point -> canvas point, inside the frame F with cover fit B and camera c
  const mapPt = (F, B, c, fx, fy) => {
    const bx = B.x + fx * B.w, by = B.y + fy * B.h, ox = F.x + c.ox * F.w, oy = F.y + c.oy * F.h;
    return [ox + (bx - ox) * c.z, oy + (by - oy) * c.z];
  };
  const mapRect = (F, B, c, r) => { const [x0, y0] = mapPt(F, B, c, r[0], r[1]), [x1, y1] = mapPt(F, B, c, r[0] + r[2], r[1] + r[3]); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; };

  function screen(L, s, api) {
    const gr = R.setGround(L, s, 'navy'); s.__ground = gr;
    const g0 = api.mk(1, 1).getContext('2d');
    const P = pic(api, s, true);
    const notes = (s.notes || []).filter((n) => n && (n.key || n.text || n.value)), menu = s.menu && (s.menu.items || []).length ? s.menu : null;
    const chips = (s.chips || []).filter((c) => c && (c.text || typeof c === 'string')).map((c) => (typeof c === 'string' ? { text: c } : c));
    const side = notes.length > 0 || !!menu, phone = s.phone && s.phone.image ? s.phone : null;
    // headline: Archivo 800, 76 px (72 with side notes), one line; long text steps down to 52 px, then wraps to two lines
    const head = s.headline || s.title || '';
    // the tall phone (default x 1330, y 160) sits beside the headline: the headline stops 60 px short of the phone's left edge
    const phX = phone && !side ? (isNum(phone.x) ? phone.x : 1330) : 0, phBeside = phone && !side && (isNum(phone.y) ? phone.y : 160) < 330;
    const hMax = phBeside ? Math.max(600, phX - 60 - (side ? 100 : 120)) : side ? 1720 : 1680;
    let hsz = R.fitSize(g0, head, 800, side ? 72 : 76, 52, hMax, 1, -0.02), hl = R.wrap(g0, head, R.font(800, hsz), hMax, -0.02);
    if (hl.length > 1) { hsz = 56; hl = R.wrap(g0, head, R.font(800, hsz), hMax, -0.02).slice(0, 2); }
    const F0 = s.t0 <= 0.01 ? -1.25 : 0;   // frame 0 of the film is a finished composition
    const hx = side ? 100 : 120, tHead = R.cue(s, s.headlineCue, s.t0 + 0.15 + F0);
    // frame geometry (story-briefing: x 100, y 236..260, 1088..1240 wide, bottom ~900)
    const top = head ? 250 + (hl.length - 1) * Math.round(hsz * 1.06) : 150, bottom = 900;
    let F;
    if (s.frame && isNum(s.frame.x)) F = { x: s.frame.x, y: s.frame.y, w: s.frame.w, h: s.frame.h };
    else if (side) F = { x: 100, y: top, w: 1090, h: bottom - top };
    else if (phone) F = { x: 100, y: top, w: 1160, h: bottom - top };
    else { const fh = bottom - top, fw = s.frame === 'wide' ? 1680 : Math.min(1680, Math.round(fh * Math.max(16 / 9, P ? P.w / P.h : 16 / 9))); F = { x: Math.round(960 - fw / 2), y: top, w: fw, h: fh }; }
    const kc = P ? Math.max(F.w / P.w, F.h / P.h) : 1, B = P ? { w: P.w * kc, h: P.h * kc } : { w: F.w, h: F.h };
    B.x = F.x + (F.w - B.w) / 2; B.y = F.y + (F.h - B.h) * (s.anchor === 'center' ? 0.5 : 0);   // object-fit: cover, top-anchored by default
    const tEnter = s.t0 + 0.2 + F0;
    // camera: push-ins on cues (power2.inOut, transform-origin), else a linear drift 1 -> 1.06 over the scene
    const pushes = (Array.isArray(s.push) ? s.push : s.push ? [s.push] : []).map((p, i) => {
      let z = isNum(p.to) ? p.to : 1.5, ox = isNum(p.x) ? p.x / 100 : 0.5, oy = isNum(p.y) ? p.y / 100 : 0.5;
      if (okRegion(p.region)) {   // a region: zoom so it fills ~85% of the frame, origin chosen so its centre lands mid-frame
        const rw = p.region[2] * B.w, rh = p.region[3] * B.h; if (!isNum(p.to)) z = cl(0.85 * Math.min(F.w / rw, F.h / rh), 1.15, 2.2);
        const cx = (B.x + (p.region[0] + p.region[2] / 2) * B.w - F.x) / F.w, cy = (B.y + (p.region[1] + p.region[3] / 2) * B.h - F.y) / F.h;
        if (z > 1.001) { ox = cl((cx * z - 0.5) / (z - 1), 0, 1); oy = cl((cy * z - 0.5) / (z - 1), 0, 1); }
      }
      return { t: R.cue(s, p.cue, s.t0 + 1.2 + i * 2.5), d: isNum(p.dur) ? p.dur : (z < 1.001 ? 0.8 : 2.0), z, ox, oy };
    }).sort((a, b) => a.t - b.t);
    let prev = { z: 1, ox: 0.5, oy: 0.5 }; for (const m of pushes) { m.from = camAt(pushes.filter((q) => q.t < m.t), m.t); prev = m; }
    const camF = (t) => {
      if (pushes.length) return camAt(pushes, t);
      if (s.drift === false) return { z: 1, ox: 0.5, oy: 0.5 };
      return { z: 1 + 0.06 * cl((t - s.t0) / Math.max(0.1, s.t1 - s.t0)), ox: 0.5, oy: 0.5 };
    };
    // static frame shell (shadow + border) cached
    const dark = gr.dark, border = dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,44,78,0.18)';
    const shell = api.mk(F.w + 200, F.h + 240), sg = shell.getContext('2d');
    sg.save(); sg.shadowColor = dark ? 'rgba(0,0,0,0.45)' : 'rgba(0,30,60,0.22)'; sg.shadowBlur = 80; sg.shadowOffsetY = 30; sg.fillStyle = '#000';
    R.rr(sg, 100, 100, F.w, F.h, 18); sg.fill(); sg.restore();
    const ring = api.mk(F.w + 8, F.h + 8), rg = ring.getContext('2d'); rg.strokeStyle = border; rg.lineWidth = 4; R.rr(rg, 6, 6, F.w - 4, F.h - 4, 16); rg.stroke();
    // screen label (mono 28 on rgba(0,44,78,.88), bottom-left inside the frame)
    const slabel = s.screenLabel || '';
    // chips (overlay, 32/700 white on rgba(0,44,78,.94), 3 px sky border, radius 12; slide x -60 -> 0 over .35 s on cue - .1)
    // internal 18-d61: chips cover the left part of the screenshot only. A chip is at most half the frame wide; its text wraps to two lines,
    // then steps down to 22 px, then ellipsizes (with a warning). At most 6 chips show (the reference never has more); extra ones warn.
    const CHIPMAX = 6;
    if (chips.length > CHIPMAX) { warn(api, s, chips.length + ' chips, ' + CHIPMAX + ' shown (' + chips.slice(CHIPMAX).map((c) => '"' + c.text + '"').join(', ') + ' dropped)'); chips.length = CHIPMAX; }
    const chipT = R.spread(s, chips).map((x, i) => (chips[i].cue != null ? x - 0.1 : x));
    const chipMaxW = Math.min(F.w - 80, Math.max(440, Math.round(F.w * 0.5)));
    const chipBuild = (c, fs0) => {
      const tagO = { size: Math.round(fs0 * 0.625), padX: 14, padY: 6, accent: C.sky, onAccent: C.navy, amber: C.amberOnNavy };
      const tagw = c.tag ? tagW(g0, c.tag, tagO) + 12 : 0, maxTxt = chipMaxW - 48 - tagw;
      let fs = fs0, ls = R.wrap(g0, c.text, R.font(700, fs), maxTxt);
      while (fs > 22 && ls.length > 2) { fs -= 2; ls = R.wrap(g0, c.text, R.font(700, fs), maxTxt); }
      let cut = false; if (ls.length > 2) { ls = [ls[0], ellip(g0, ls.slice(1).join(' '), R.font(700, fs), maxTxt)]; cut = true; }
      const lh = Math.round(fs * 1.2), tw = Math.max(...ls.map((l) => R.measure(g0, l, R.font(700, fs))));
      const w = 24 + tw + tagw + 24, h = Math.round(fs * 1.25) + (ls.length - 1) * lh + 24 + 6;
      return { c, fs, ls, lh, tw, w, h, tagO, cut };
    };
    let chipFS = 32, chipGap = 30, chipL = chips.map((c) => chipBuild(c, chipFS));
    const chipRoom = F.h - 80 - 30, chipSum = () => chipL.reduce((a, b) => a + b.h, 0) + chipGap * Math.max(0, chipL.length - 1);
    if (chipSum() > chipRoom) { chipFS = 28; chipL = chips.map((c) => chipBuild(c, chipFS)); }
    if (chipSum() > chipRoom) chipGap = Math.max(12, Math.floor((chipRoom - chipL.reduce((a, b) => a + b.h, 0)) / Math.max(1, chipL.length - 1)));
    while (chipL.length > 1 && chipSum() > chipRoom) { const d = chipL.pop(); chips.pop(); warn(api, s, 'chip "' + d.c.text + '" does not fit the screenshot and is not shown'); }
    chipL.forEach((l) => { if (l.cut) warn(api, s, 'chip "' + l.c.text + '" is cut to two lines'); });
    const chipY = []; { let y = F.y + 80; for (const l of chipL) { chipY.push(y); y += l.h + chipGap; } }
    const chipSpr = chipL.map(({ c, fs, ls, lh, tw, w, h, tagO }) => {
      const cv = api.mk(w + 4, h + 4), g = cv.getContext('2d');
      g.fillStyle = 'rgba(0,44,78,0.94)'; R.rr(g, 2, 2, w, h, 12); g.fill(); g.strokeStyle = C.sky; g.lineWidth = 3; R.rr(g, 3.5, 3.5, w - 3, h - 3, 11); g.stroke();
      const y0 = 2 + h / 2 - ((ls.length - 1) * lh) / 2;
      ls.forEach((ln, k) => R.text(g, ln, 2 + 24, y0 + k * lh + fs * 0.35, R.font(700, fs), C.white));
      if (c.tag) { const lw = R.measure(g, ls[ls.length - 1], R.font(700, fs)); drawTag(g, c.tag, 2 + 24 + (ls.length > 1 ? lw : tw) + 12, y0 + (ls.length - 1) * lh, tagO); }
      return { cv, w, h };
    });
    // spotlight: 5 px sky border, radius 10, the rest dimmed rgba(0,20,40,.35); follows the camera
    const spots = (Array.isArray(s.spotlight) ? s.spotlight : s.spotlight ? [s.spotlight] : []).filter((p) => okRegion(p.region))
      .map((p, i) => ({ ...p, t: R.cue(s, p.cue, s.t0 + 1.5 + i * 2), tu: p.until != null ? R.cue(s, p.until, Infinity) : Infinity }));
    // seal stamp: 330 px circle, 8 px accent ring, 44/900 caps text, rotated -10deg; scale 2.2 -> 1 over .45 s power4.out
    let seal = null;
    if (s.seal && (s.seal.text || typeof s.seal === 'string')) {
      const so = typeof s.seal === 'string' ? { text: s.seal } : s.seal, d = 330, cv = api.mk(d + 4, d + 4), g = cv.getContext('2d');
      g.strokeStyle = gr.accent; g.lineWidth = 8; g.beginPath(); g.arc(d / 2 + 2, d / 2 + 2, d / 2 - 4, 0, Math.PI * 2); g.stroke();
      let fs = 44, ls = lines(g, String(so.text).toUpperCase(), R.font(900, fs), 250);
      while ((ls.length > 4 || ls.some((l) => R.measure(g, l, R.font(900, fs)) > 262)) && fs > 26) { fs -= 2; ls = lines(g, String(so.text).toUpperCase(), R.font(900, fs), 250); }
      ls = ls.slice(0, 4); const lh = fs * 1.05, y0 = d / 2 + 2 - (ls.length * lh) / 2 + fs * 0.8;
      ls.forEach((l, k) => R.text(g, l, d / 2 + 2, y0 + k * lh, R.font(900, fs), gr.accent, { align: 'center' }));
      seal = { cv, d, cx: isNum(so.x) ? so.x : 1440 + 165, cy: isNum(so.y) ? so.y : 560 + 165, t: R.cue(s, so.cue, s.t0 + 2) };
      if (!isNum(so.x) && (side || phone)) { seal.cx = F.x + F.w - 205; seal.cy = F.y + F.h - 195; }
    }
    // phone frame: 340 x 736 (300 x 650 beside notes), 10 px #0b1b2b border, radius 34; content scrolls 0 -> 100% over 6 s
    let ph = null;
    if (phone) {
      const PP = pic(api, s, phone.image), small = side;
      const pw = small ? 300 : 340, phh = small ? 650 : 736, bw = small ? 9 : 10;
      const px = isNum(phone.x) ? phone.x : small ? F.x + F.w - pw - 36 : 1330, py = isNum(phone.y) ? phone.y : small ? F.y + 10 : 160;
      ph = { P: PP, x: px, y: py, w: pw, h: phh, bw, r: small ? 30 : 34, t: R.cue(s, phone.cue, s.t0 + 0.9), ts: phone.scroll === false ? Infinity : R.cue(s, phone.scrollCue, null), sd: isNum(phone.scrollDur) ? phone.scrollDur : 6 };
      if (ph.ts == null) ph.ts = ph.t + 0.8;
    }
    // side notes: x 1250, 590 wide; key 38/800 (+ tag), value 28 soft; rise on cue. Menu strip above: mono 24 chips, active filled sky.
    const NX = 1250, NW = 590;
    let menuL = null;
    if (menu) {
      const items = menu.items.map(String), row = [], gap = 12; let x = 0, y = 0;
      const mh = 24 * 1.3 + 16 + 4;
      for (const it of items) { const w = R.measure(g0, it, monoF(24), 0.08, true) + 32 + 4; if (x && x + w > NW) { x = 0; y += mh + gap; } row.push({ text: it, x, y, w }); x += w + gap; }
      const act = (a) => (isNum(a) ? a : items.findIndex((i) => i.toLowerCase() === String(a || '').toLowerCase()));
      const steps = [{ t: -Infinity, i: act(menu.active) }, ...(menu.steps || []).map((st, k) => ({ t: R.cue(s, st.cue, s.t0 + 2 + k * 2), i: act(st.active) }))].sort((a, b) => a.t - b.t);
      menuL = { row, mh, steps, h: y + mh, top: isNum(menu.y) ? menu.y : top };
    }
    const nTop = menuL ? Math.max(400, menuL.top + menuL.h + 50) : top + 10;
    const tagO2 = { size: 22, padX: 12, padY: 5, accent: gr.accent, onAccent: dark ? C.navy : C.white, amber: dark ? C.amberOnNavy : C.amberOnLight };
    const noteT = R.spread(s, notes), noteL = [];
    // key 38/800 (two lines max), value 28 px; the column never overflows: keys step down to 30 px and values to one line, then extra notes drop
    for (const [ksz, vmax] of [[38, 3], [34, 2], [30, 1]]) {
      noteL.length = 0; let ny = nTop;
      notes.forEach((n, i) => {
        const key = n.key || n.text || '', tw = n.tag ? tagW(g0, n.tag, tagO2) + 12 : 0;
        let ks = ksz; while (ks > 28 && R.wrap(g0, key, R.font(800, ks), NW - tw).length > 2) ks -= 2;
        const kall = R.wrap(g0, key, R.font(800, ks), NW - tw), kl = kall.slice(0, 2), vall = R.wrap(g0, n.value || '', R.font(500, 28), NW), vl = vall.slice(0, vmax);
        if (vall.length > vmax) vl[vmax - 1] = ellip(g0, vl[vmax - 1], R.font(500, 28), NW);
        const h = kl.length * ks * 1.15 + (vl.length ? 8 + vl.length * 35 : 0);
        if (kall.length > 2) kl[1] = ellip(g0, kl[1], R.font(800, ks), NW - tw);
        noteL.push({ kl, vl, ks, tag: n.tag, y: ny, h, t: noteT[i], cutK: kall.length > 2, cutV: vall.length > vmax });
        ny += Math.max(isNum(s.notesGap) ? s.notesGap : 150, h + 40);
      });
      if (!noteL.length || noteL[noteL.length - 1].y + noteL[noteL.length - 1].h <= 900) break;
    }
    while (noteL.length && noteL[noteL.length - 1].y + noteL[noteL.length - 1].h > 900) { noteL.pop(); warn(api, s, 'note "' + (notes[noteL.length].key || notes[noteL.length].text || '') + '" does not fit the side column and is not shown'); }
    noteL.forEach((n, i) => { if (n.cutK) warn(api, s, 'note key "' + (notes[i].key || notes[i].text) + '" is cut to two lines'); if (n.cutV) warn(api, s, 'note "' + (notes[i].key || notes[i].text) + '": value cut to ' + n.vl.length + ' line' + (n.vl.length > 1 ? 's' : '')); });
    // zoom cut-in: a new beat (ground wipes in from `dir`, .3 s power3.inOut) with the region fitted into 1720 x 640 at y 250
    let zoom = null;
    if (s.zoom && okRegion(s.zoom.region)) {
      const z = s.zoom, ZP = pic(api, s, z.image || true);
      const zl = z.label && String(z.label).trim().toLowerCase() !== String(s.label || '').trim().toLowerCase() ? z.label : '';   // the rail label already says it
      if (ZP) {
        const rw = z.region[2] * ZP.w, rh = z.region[3] * ZP.h, zH = zl ? 570 : 640, k = Math.min(1720 / rw, zH / rh), zw = Math.round(rw * k), zh = Math.round(rh * k);
        const zhead = z.headline || '', zsz = R.fitSize(g0, zhead, 800, 72, 48, 1680, 1, -0.02);
        zoom = { P: ZP, r: z.region, k, w: zw, h: zh, x: Math.round((1920 - zw) / 2), y: 250 + Math.round((zH - zh) / 2), t: R.cue(s, z.cue, s.t0 + (s.t1 - s.t0) * 0.6),
          tu: z.until != null ? R.cue(s, z.until, Infinity) : Infinity, dir: z.wipe || 'left', head: zhead, zsz, label: zl };
        if (!zoom.head) zoom.y = 170 + Math.round((zH + 80 - zh) / 2);
      }
    }
    const frameDraw = (g, t, c) => {
      g.save(); R.rr(g, F.x, F.y, F.w, F.h, 18); g.clip(); g.fillStyle = '#000'; g.fillRect(F.x, F.y, F.w, F.h);
      const ox = F.x + c.ox * F.w, oy = F.y + c.oy * F.h; g.translate(ox, oy); g.scale(c.z, c.z); g.translate(-ox, -oy);
      g.imageSmoothingQuality = 'high'; drawPic(g, t, P, B.x, B.y, B.w, B.h); g.restore();
    };

    api.addFn(L, s.t0, (g, t) => {
      // headline: line-mask reveal (.55 s power3.out)
      hl.forEach((ln, k) => { const ly = 150 + hsz * 0.9 + k * hsz * 1.06; R.reveal(g, t, tHead + k * 0.08, hx, ly, hsz, (g) => R.text(g, ln, hx, ly, R.font(800, hsz), gr.ink, { tracking: -0.02 })); });
      if (s.eyebrow) R.rise(g, t, s.t0 + 0.1, (g) => R.text(g, s.eyebrow, hx, 120, R.mono(26), gr.soft, { upper: true, tracking: 0.14 }), 16);
      // frame: scale .82 -> 1 + fade over .5 s power3.out (origin centre)
      const u = R.prog(t, tEnter, 0.5);
      if (u > 0) {
        const sc = 0.82 + 0.18 * E.p3o(u), cx = F.x + F.w / 2, cy = F.y + F.h / 2, c = camF(t);
        g.save(); g.globalAlpha = cl(u * 1.6); g.translate(cx, cy); g.scale(sc, sc); g.translate(-cx, -cy);
        g.drawImage(shell, F.x - 100, F.y - 100); frameDraw(g, t, c); g.drawImage(ring, F.x - 4, F.y - 4);
        if (slabel) {
          const lw = R.measure(g, slabel, R.mono(28), 0.12, true) + 36, lx = F.x + 24, ly = F.y + F.h - 22 - 52;
          g.fillStyle = 'rgba(0,44,78,0.88)'; R.rr(g, lx, ly, lw, 52, 8); g.fill(); R.text(g, slabel, lx + 18, ly + 36, R.mono(28), C.white, { upper: true, tracking: 0.12 });
        }
        g.restore();
        // spotlight (screen-space, after the frame so the dim covers everything but the box and the headline)
        for (const sp of spots) {
          const a = E.p2o(R.prog(t, sp.t, 0.3)) * (1 - E.p2o(R.prog(t, sp.tu, 0.3))); if (a <= 0) continue;
          const rr = mapRect(F, B, c, sp.region), x = rr.x - 8, y = rr.y - 8, w = rr.w + 16, h = rr.h + 16;
          g.save(); g.globalAlpha = a; g.beginPath(); g.rect(0, 0, W, H); g.roundRect(x, y, w, h, 10); g.fillStyle = 'rgba(0,20,40,0.35)'; g.fill('evenodd');
          g.strokeStyle = C.sky; g.lineWidth = 5; R.rr(g, x + 2.5, y + 2.5, w - 5, h - 5, 8); g.stroke(); g.restore();
          if (sp.region && t >= sp.t) hl.forEach((ln, k) => { const ly = 150 + hsz * 0.9 + k * hsz * 1.06; if (t > tHead + 0.6) { g.save(); g.globalAlpha = a; R.text(g, ln, hx, ly, R.font(800, hsz), gr.ink, { tracking: -0.02 }); g.restore(); } });
        }
      }
      // chips
      chips.forEach((c, i) => {
        const at = chipT[i], v = R.prog(t, at, 0.35); if (v <= 0) return;
        const sp = chipSpr[i]; g.save(); g.globalAlpha = v; g.drawImage(sp.cv, F.x + 40 - 2 - 60 * (1 - E.p3o(v)), chipY[i] - 2); g.restore();
      });
      // menu strip
      if (menuL) {
        let ai = -1; for (const st of menuL.steps) if (t >= st.t) ai = st.i;
        menuL.row.forEach((it, k) => R.rise(g, t, s.t0 + 0.2 + F0 + k * 0.03, (g) => {
          const x = NX + it.x, y = menuL.top + it.y, on = k === ai;
          if (on) { g.fillStyle = gr.accent; R.rr(g, x, y, it.w, menuL.mh, 8); g.fill(); }
          else { g.strokeStyle = R.C && dark ? 'rgba(154,215,249,0.45)' : 'rgba(0,119,205,0.45)'; g.lineWidth = 2; R.rr(g, x + 1, y + 1, it.w - 2, menuL.mh - 2, 8); g.stroke(); }
          R.text(g, it.text, x + 18, y + menuL.mh / 2 + 24 * 0.36, monoF(24, on ? 700 : 500), on ? (dark ? C.navy : C.white) : gr.soft, { upper: true, tracking: 0.08 });
        }, 20, 0.3));
      }
      // notes
      noteL.forEach((n) => R.rise(g, t, n.t, (g) => {
        let y = n.y + n.ks * 0.92;
        n.kl.forEach((ln, j) => { const w = R.text(g, ln, NX, y, R.font(800, n.ks), gr.ink); if (j === n.kl.length - 1 && n.tag) drawTag(g, n.tag, NX + w + 12, y - n.ks * 0.33, tagO2); y += n.ks * 1.15; });
        y += 8 - n.ks * 1.15 + n.ks * 0.2 + 28;
        n.vl.forEach((ln) => { R.text(g, ln, NX, y, R.font(500, 28), gr.soft); y += 35; });
      }));
      // phone
      if (ph) {
        const v = R.prog(t, ph.t, 0.5);
        if (v > 0) {
          g.save(); g.globalAlpha = cl(v * 1.5); g.translate(0, 120 * (1 - E.p3o(v)));
          g.save(); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 80; g.shadowOffsetY = 30; g.fillStyle = '#0b1b2b'; R.rr(g, ph.x, ph.y, ph.w, ph.h, ph.r); g.fill(); g.restore();
          const ix = ph.x + ph.bw, iy = ph.y + ph.bw, iw = ph.w - 2 * ph.bw, ih = ph.h - 2 * ph.bw;
          g.save(); R.rr(g, ix, iy, iw, ih, ph.r - ph.bw); g.clip(); g.fillStyle = '#fff'; g.fillRect(ix, iy, iw, ih);
          if (ph.P) { const k = Math.max(iw / ph.P.w, ih / ph.P.h), dw = ph.P.w * k, dh = ph.P.h * k, sp = cl((t - ph.ts) / ph.sd);   // object-position 50% 0% -> 50% 100%, linear
            drawPic(g, t, ph.P, ix + (iw - dw) / 2, iy - (dh - ih) * sp, dw, dh); }
          g.restore(); g.restore();
        }
      }
      // seal
      if (seal) { const v = R.prog(t, seal.t, 0.45); if (v > 0) { const k = 2.2 - 1.2 * E.p4o(v); g.save(); g.globalAlpha = cl(E.p4o(v) * 1.2); g.translate(seal.cx, seal.cy); g.rotate(-10 * Math.PI / 180); g.scale(k, k); g.drawImage(seal.cv, -seal.d / 2 - 2, -seal.d / 2 - 2); g.restore(); } }
      // zoom cut-in (a new beat over everything in the scene; the kit chrome stays above it)
      if (zoom && t >= zoom.t) {
        const u = E.p3io(cl((t - zoom.t) / 0.3)), a = 1 - cl((t - (zoom.tu - 0.3)) / 0.3);
        if (a > 0) {
          g.save(); g.globalAlpha = a; g.beginPath();
          if (zoom.dir === 'right') g.rect(W * (1 - u), 0, W * u, H); else if (zoom.dir === 'top') g.rect(0, 0, W, H * u); else if (zoom.dir === 'bottom') g.rect(0, H * (1 - u), W, H * u); else g.rect(0, 0, W * u, H);
          g.clip(); L.bgFn(g, t, L);
          if (zoom.head) { const ly = 150 + zoom.zsz * 0.9; R.reveal(g, t, zoom.t + 0.15, 120, ly, zoom.zsz, (g) => R.text(g, zoom.head, 120, ly, R.font(800, zoom.zsz), gr.ink, { tracking: -0.02 })); }
          g.save(); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 60; g.shadowOffsetY = 20; g.fillStyle = '#fff'; R.rr(g, zoom.x, zoom.y, zoom.w, zoom.h, 14); g.fill(); g.restore();
          g.save(); R.rr(g, zoom.x, zoom.y, zoom.w, zoom.h, 14); g.clip();
          const kz = 1 + 0.04 * cl((t - zoom.t) / Math.max(0.5, Math.min(zoom.tu, s.t1) - zoom.t)), cx = zoom.x + zoom.w / 2, cy = zoom.y + zoom.h / 2;
          g.translate(cx, cy); g.scale(kz, kz); g.translate(-cx, -cy);
          drawPic(g, t, zoom.P, zoom.x - zoom.r[0] * zoom.P.w * zoom.k, zoom.y - zoom.r[1] * zoom.P.h * zoom.k, zoom.P.w * zoom.k, zoom.P.h * zoom.k);
          g.restore();
          if (zoom.label) { const lw = R.measure(g, zoom.label, R.mono(28), 0.12, true) + 36, lx = zoom.x, ly = zoom.y + zoom.h + 18; g.fillStyle = 'rgba(0,44,78,0.88)'; R.rr(g, lx, ly, lw, 52, 8); g.fill(); R.text(g, zoom.label, lx + 18, ly + 36, R.mono(28), C.white, { upper: true, tracking: 0.12 }); }
          g.restore();
        }
      }
    });
  }
  function ellip(g, str, font, maxW) { let s = String(str); while (s.length > 1 && R.measure(g, s + '…', font) > maxW) s = s.slice(0, -1); return s.trimEnd() + '…'; }

  // ============================================================== walk ==============================================================
  // Full-frame app capture. `fit` (scene field):
  //   "contain"  the whole capture is visible, centred and letterboxed on the walk-card navy (#0D2B4F); never scrolls
  //   "width"    the capture fills the frame width (k = 1920 / w); a capture taller than 16:9 scrolls, a wider one is cropped at the sides
  //   "auto"     (default) contain for screen-shaped captures (height / width <= 0.8: 16:9, 16:10, 3:2, 4:3, 5:4, wider), width for tall
  //              full-page captures, which scroll. A 1440 x 900 capture is shown whole at 1728 x 1080 with 96 px side bars.
  const FIT_AR = 0.8;
  const VIEW = (P, fit) => {
    if (!P) return { k: 1, ox: 0, oy: 0, maxY: 0, w: W, h: H, contain: false };
    let f = String(fit || 'auto').toLowerCase(); if (f !== 'contain' && f !== 'width') f = P.h / P.w <= FIT_AR ? 'contain' : 'width';
    if (f === 'contain') { const k = Math.min(W / P.w, H / P.h); return { k, ox: (W - P.w * k) / 2, oy: (H - P.h * k) / 2, maxY: 0, w: P.w * k, h: P.h * k, contain: true }; }
    const k = P.h / P.w > H / W ? W / P.w : Math.max(W / P.w, H / P.h);
    return { k, ox: (W - P.w * k) / 2, oy: 0, maxY: Math.max(0, P.h - H / k), w: P.w * k, h: P.h * k, contain: false };
  };
  const CUR = [[4, 2], [4, 20], [9, 15.5], [13, 23], [16, 21.5], [12.3, 14], [19, 14]];   // the recorder's 26 px arrow path

  function walkPlan(api, s) {   // resolved events (cached on the scene): pages, scroll moves, box, cursor glides, ripples, typing, caption, persona, pdf
    if (s.__walk) return s.__walk;
    const mainP = pic(api, s, true), pages = [{ t: -Infinity, P: mainP, id: '' }];
    const raw = (s.actions || []).filter((a) => a && a.do);
    const times = R.spread(s, raw);
    const acts = raw.map((a, i) => ({ ...a, t: times[i], i })).sort((a, b) => a.t - b.t || a.i - b.i);
    const scrolls = [], boxes = [], glides = [], ripples = [], typing = [], caps = [], persona = [], pdfs = [];
    const pageAt = (t) => { let p = pages[0]; for (const q of pages) if (q.t <= t) p = q; return p; };
    const scrollAt = (t) => { let y = 0; const pg = pageAt(t); for (const m of scrolls) { if (m.t < pg.t) continue; if (t < m.t) break; y = lerp(m.from, m.to, EIO(cl((t - m.t) / m.d))); } return y; };
    const viewAt = (t) => VIEW(pageAt(t).P, s.fit);
    const rectAt = (r, t) => { const pg = pageAt(t), V = viewAt(t), y = scrollAt(t); return { x: V.ox + r[0] * pg.P.w * V.k, y: V.oy + (r[1] * pg.P.h - y) * V.k, w: r[2] * pg.P.w * V.k, h: r[3] * pg.P.h * V.k }; };
    let cur = Array.isArray(s.cursorFrom) ? [s.cursorFrom[0] * W, s.cursorFrom[1] * H] : null;
    if (!cur) {   // continue from the previous walk scene's last cursor point
      const i = api.SC.indexOf(s), pv = i > 0 ? api.SC[i - 1] : null;
      cur = pv && pv.type === 'walk' && pv.__walk ? pv.__walk.endCursor : [960, 540];
    }
    const cursorAt0 = cur.slice();
    const glide = (t, to, d) => { glides.push({ t, d, to }); cur = to; return t + d; };
    let busy = s.t0;   // actions never start before the previous glide / scroll has finished (the recorder runs them in order)
    // auto scroll (rectOf): an off-screen target scrolls into view (centre; a target taller than 70% of the screen to its top less 90 px), 750 ms settle
    const needScroll = (r, t) => { const V = viewAt(t); if (!V.maxY || s.autoScroll === false) return false;
      const pb = persona.length && persona[0].t <= t ? (isNum(persona[0].o.y) ? persona[0].o.y : 0) + 92 + 24 : 80, rr = rectAt(r, t); return !(rr.y >= pb && rr.y + rr.h <= H - 40); };
    const ensure = (r, t) => {
      const pg = pageAt(t), V = viewAt(t); if (!V.maxY || s.autoScroll === false) return t;
      // the persona bar is sticky (the recorder pins it over the page): targets land below it, not under it
      const pb = persona.length && persona[0].t <= t ? (isNum(persona[0].o.y) ? persona[0].o.y : 0) + 92 + 24 : 80;
      const rr = rectAt(r, t); if (rr.y >= pb && rr.y + rr.h <= H - 40) return t;
      const tall = rr.h > H * 0.7, yTop = r[1] * pg.P.h, hImg = r[3] * pg.P.h, view = H / V.k;
      const pc = pb > 80 ? pb : 0;   // centre the target in the part of the screen the bar leaves visible
      const to = cl(tall ? yTop - Math.max(90 * PX, pb) / V.k : yTop + hImg / 2 - (view + pc / V.k) / 2, 0, V.maxY);
      scrolls.push({ t, d: 0.75, from: scrollAt(t), to }); return t + 0.75;
    };
    // cursor moves lead their cue: a glide (and the auto scroll before it) starts early enough that the cursor, box or click lands on the
    // cue word; it never starts before the previous action has finished (busy) or before the scene starts
    const startFor = (a, r, d) => Math.max(busy, a.t - d - (r && needScroll(r, Math.max(busy, a.t - d - 0.75)) ? 0.75 : 0));
    for (const a of acts) {
      let t = a.do === 'caption' ? a.t : Math.max(a.t, busy); const r = okRegion(a.region) ? a.region : null;
      switch (a.do) {
        case 'page': { const P = pic(api, s, a.image); if (P) pages.push({ t, P, id: a.image }); boxes.push({ t, off: true }); break; }
        case 'scroll': {
          const pg = pageAt(t), V = viewAt(t); if (!V.maxY) break;
          let to = isNum(a.y) ? a.y * pg.P.h : r ? r[1] * pg.P.h + r[3] * pg.P.h / 2 - H / V.k / 2 : 0; to = cl(to, 0, V.maxY);
          const d = isNum(a.dur) ? a.dur : 0.75; scrolls.push({ t, d, from: scrollAt(t), to }); busy = t + d; break;
        }
        case 'highlight': case 'box': {
          if (!r) { boxes.push({ t, off: true }); break; }
          const d = isNum(a.dur) ? a.dur : 0.8, glideOn = a.cursor !== false;
          t = ensure(r, startFor(a, r, glideOn ? d : 0.3));
          // the box is fully faded in (0.3 s) on the cue word, or as soon as the scroll has settled
          boxes.push({ t: Math.max(t, Math.min(a.t, t + (glideOn ? d : 0.3)) - 0.3), r, page: pageAt(t) });
          if (glideOn) { const rr = rectAt(r, t); busy = glide(t, [rr.x + Math.min(rr.w / 2, 220 * PX), rr.y + Math.min(rr.h / 2, 60 * PX)], d); }
          else busy = t;
          break;
        }
        case 'clear': boxes.push({ t, off: true }); break;
        case 'hover': case 'move': { if (!r) break; const d = isNum(a.dur) ? a.dur : 0.65; t = ensure(r, startFor(a, r, d)); const rr = rectAt(r, t); busy = glide(t, [rr.x + rr.w / 2, rr.y + rr.h / 2], d); break; }
        case 'click': case 'type': {
          if (!r) break; const d = isNum(a.dur) ? a.dur : 0.65; t = ensure(r, startFor(a, r, d)); const rr = rectAt(r, t);
          const te = glide(t, [rr.x + Math.min(rr.w / 2, 160 * PX), rr.y + rr.h / 2], d);   // the click (ripple) lands on the cue word
          ripples.push({ t: te, x: cur[0], y: cur[1] }); busy = te + 0.15;
          if (a.box !== false) boxes.push({ t: Math.max(t, te - 0.3), r, page: pageAt(t) });
          if (a.do === 'type') {
            const text = String(a.text || ''), per = isNum(a.perKey) ? a.perKey : 0.038, t1 = busy + text.length * per;
            for (const ty of typing) if (ty.r === r) ty.until = busy;
            typing.push({ t: busy, text, per, r, page: pageAt(t), size: a.size, until: Infinity, end: t1 }); busy = t1;
          }
          // `then`: the page the click opens; after a type it opens once the typing has finished
          if (a.then) { const tp = (a.do === 'type' ? busy : te) + 0.3, P = pic(api, s, a.then); if (P) pages.push({ t: tp, P, id: a.then }); boxes.push({ t: tp, off: true }); busy = tp; }
          break;
        }
        case 'caption': caps.push({ t, text: a.text || null }); break;
        case 'persona': {
          const name = [a.name, a.role].filter(Boolean).join(', ');
          if (persona.length) { t = startFor(a, null, 0.65); const sel = personaGeo(api, persona[persona.length - 1].name, a, viewAt(t)); const te = glide(t, [sel.x + Math.min(sel.w / 2, 200), sel.y + sel.h / 2], 0.65); ripples.push({ t: te, x: cur[0], y: cur[1] }); persona.push({ t: te + 0.15, name, o: a }); busy = te + 0.15; }
          else persona.push({ t, name, o: a, first: true });
          break;
        }
        case 'pdf': {
          if (!a.image) { pdfs.push({ t, off: true }); break; }
          if (r) { t = startFor(a, null, 0.65); const rr = rectAt(r, t); const te = glide(t, [rr.x + Math.min(rr.w / 2, 160 * PX), rr.y + rr.h / 2], 0.65); ripples.push({ t: te, x: cur[0], y: cur[1] }); boxes.push({ t: te, off: true }); t = te + 0.3; }
          pdfs.push({ t, P: pic(api, s, a.image), label: a.label || '' }); busy = t; break;
        }
        default: break;
      }
    }
    for (const ty of typing) for (const p of pages) if (p.t > ty.t && p.t < ty.until) ty.until = p.t;
    boxes.sort((a, b) => a.t - b.t); pages.sort((a, b) => a.t - b.t);
    const W0 = { pages, scrolls, boxes, glides, ripples, typing, caps, persona, pdfs, cursorAt0, endCursor: cur.slice(), pageAt, scrollAt, rectAt, viewAt };
    s.__walk = W0; return W0;
  }
  // persona bar (the portal's #fff1ce "Acting as" bar): 92 px at the top of the frame (or `y` px), label 25 px + bold name, a 66 px select
  // V: the page view; with a letterboxed (contain) capture the bar spans the capture, not the side bars
  function personaGeo(api, name, o, V) {
    const g = api.mk(1, 1).getContext('2d'), bx = V && V.contain ? Math.max(0, V.ox) : 0, bw = V && V.contain ? Math.min(W, V.w) : W, top = V && V.contain ? Math.max(0, V.oy) : 0;
    const y0 = top + (isNum(o && o.y) ? o.y : 0), label = (o && o.label) || 'Acting as';
    const lw = R.measure(g, label + ' ', uiF(400, 25)), nw = R.measure(g, name, uiF(700, 25)), sx = bx + 60 + lw + nw + 36;
    const sw = Math.max(438, R.measure(g, name, uiF(400, 25)) + 110);
    return { x: sx, y: y0 + 13, w: sw, h: 66, y0, lw, nw, label, bx, bw, top };
  }
  function drawPersona(g, api, name, o, alpha, V) {
    const p = personaGeo(api, name, o, V);
    // a small y (< 40 px) leaves no sliver of the capture above the bar: the bar colour fills 0..y0 too (the capture's own top strip)
    const by = p.y0 - p.top < 40 ? p.top : p.y0;
    g.save(); g.globalAlpha = alpha; g.fillStyle = '#FFF1CE'; g.fillRect(p.bx, by, p.bw, p.y0 + 92 - by); g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(p.bx, p.y0 + 91, p.bw, 1);
    R.text(g, p.label + ' ', p.bx + 60, p.y0 + 55, uiF(400, 25), '#333333'); R.text(g, name, p.bx + 60 + p.lw, p.y0 + 55, uiF(700, 25), '#333333');
    g.fillStyle = '#FFFFFF'; R.rr(g, p.x, p.y, p.w, p.h, 6); g.fill(); g.strokeStyle = '#666666'; g.lineWidth = 2; R.rr(g, p.x + 1, p.y + 1, p.w - 2, p.h - 2, 6); g.stroke();
    R.text(g, name, p.x + 18, p.y + 42, uiF(400, 25), '#333333');
    g.strokeStyle = '#333333'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); const cx = p.x + p.w - 32, cy = p.y + p.h / 2; g.moveTo(cx - 9, cy - 4); g.lineTo(cx, cy + 5); g.lineTo(cx + 9, cy - 4); g.stroke();
    g.restore();
  }
  function drawCursor(g, x, y) {
    g.save(); g.translate(x - 4 * PX, y - 3 * PX); g.scale(PX, PX);
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 3; g.shadowOffsetY = 2;
    g.beginPath(); CUR.forEach(([px, py], k) => (k ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath();
    g.fillStyle = '#111'; g.fill(); g.shadowColor = 'transparent'; g.lineJoin = 'round'; g.lineWidth = 1.6; g.strokeStyle = '#fff'; g.stroke();
    g.restore();
  }
  // 3 px #0081A2 border, radius 10, 6 px halo rgba(0,129,162,.18); 6 px outside the target (x 1.25). The target is first clipped to the
  // visible capture (vis); the box then keeps its full outset where the frame has room (a letterboxed capture has side bars) and is held
  // inside the frame by its halo width only, so the stroke and halo are never cut off at an edge.
  function hlBox(g, rr, a, vis) {
    if (vis) { const x0 = Math.max(rr.x, vis.x), y0 = Math.max(rr.y, vis.y), x1 = Math.min(rr.x + rr.w, vis.x + vis.w), y1 = Math.min(rr.y + rr.h, vis.y + vis.h); rr = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }
    const o = 6 * PX, m = 6 * PX + 2, x0 = Math.max(m, rr.x - o), y0 = Math.max(m, rr.y - o), x1 = Math.min(W - m, rr.x + rr.w + o), y1 = Math.min(H - m, rr.y + rr.h + o);
    if (x1 - x0 < 2 || y1 - y0 < 2) return;
    const r = 10 * PX, halo = 6 * PX, bw = 3 * PX;
    g.save(); g.globalAlpha = a;
    g.beginPath(); g.roundRect(x0 - halo, y0 - halo, x1 - x0 + halo * 2, y1 - y0 + halo * 2, r + halo); g.roundRect(x0, y0, x1 - x0, y1 - y0, r); g.fillStyle = 'rgba(0,129,162,0.18)'; g.fill('evenodd');
    g.strokeStyle = TEAL; g.lineWidth = bw; R.rr(g, x0 + bw / 2, y0 + bw / 2, x1 - x0 - bw, y1 - y0 - bw, r - bw / 2); g.stroke(); g.restore();
  }

  function walk(L, s, api) {
    s.signature = false; s.rail = false; s.label = null; s.__ground = { name: 'white', ...R.GROUNDS.white };
    // classification pill: web apps keep the account menu top right, so a walk scene puts the pill bottom right unless the scene or the
    // spec sets marking_pos (deck.js drawMarking reads s.marking_pos first, then TIMELINE.marking_pos)
    if (!s.marking_pos && !api.TL.marking_pos) s.marking_pos = 'bottom-right';
    const WP = walkPlan(api, s), g0 = api.mk(1, 1).getContext('2d');
    // burned captions (deck.js) sit in the band y 786..926; the walk caption pill then moves above that band
    let CAPS = false; try { CAPS = api.TL.captions !== false && new URLSearchParams(location.search).get('captions') !== '0' && !(K.ownCaptions); } catch (e) { CAPS = api.TL.captions !== false; }
    L.bgFn = (g) => { g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, H); };
    // caption pill: bottom 44, rgba(13,43,79,.92), white 500 30/1.35, padding 16 x 28, radius 14, max-width 1500 (x 1.25)
    const capL = WP.caps.map((c) => {
      if (!c.text) return { ...c, lines: null };
      const fs = 30 * PX, mw = Math.min(1500 * PX, 1760) - 56 * PX, ls = lines(g0, c.text, uiF(500, fs), mw).slice(0, 3);
      const w = Math.max(...ls.map((l) => R.measure(g0, l, uiF(500, fs)))) + 56 * PX, h = ls.length * fs * 1.35 + 32 * PX;
      return { ...c, lines: ls, w, h, fs };
    });
    const showCursor = s.cursor !== false;
    api.addFn(L, s.t0, (g, t) => {
      const pg = WP.pageAt(t), V = WP.viewAt(t), sy = WP.scrollAt(t);
      g.imageSmoothingQuality = 'high';
      if (V.contain) { g.fillStyle = CARD; g.fillRect(0, 0, W, H); }   // letterbox bars
      if (pg.P) drawPic(g, t, pg.P, V.ox, V.oy - sy * V.k, pg.P.w * V.k, pg.P.h * V.k); else { g.fillStyle = '#F1F3F5'; g.fillRect(0, 0, W, H); }
      // typed text (38 ms per key), with a caret while the field has focus
      for (const ty of WP.typing) {
        if (t < ty.t || t >= ty.until || ty.page !== pg) continue;
        const rr = WP.rectAt(ty.r, t), n = Math.min(ty.text.length, Math.floor((t - ty.t) / ty.per + 1e-6)), str = ty.text.slice(0, Math.max(0, n));
        const fs = isNum(ty.size) ? ty.size : cl(Math.min(16 * PX + 2, rr.h * 0.5), 14, 34), lh = fs * 1.4, pad = 12 * PX;
        g.save(); g.beginPath(); g.rect(rr.x, rr.y, rr.w, rr.h); g.clip();
        const ls = rr.h > lh * 2.2 ? lines(g, str, uiF(400, fs), rr.w - pad * 2) : [str];
        let y = rr.h > lh * 2.2 ? rr.y + pad + fs * 0.95 : rr.y + rr.h / 2 + fs * 0.36;
        let ex = rr.x + pad, ey = y;
        ls.forEach((ln, k) => { const w = R.text(g, ln, rr.x + pad, y, uiF(400, fs), '#1F1F1F'); ex = rr.x + pad + w; ey = y; if (k < ls.length - 1) y += lh; });
        const typingNow = t < ty.end + 0.05, blinkOn = typingNow || Math.floor((t - ty.end) / 0.53) % 2 === 0;
        const nextAct = WP.glides.find((gl) => gl.t > ty.t + 0.01 && gl.t <= t);
        if (blinkOn && !nextAct) { g.fillStyle = '#1F1F1F'; g.fillRect(ex + 1, ey - fs * 0.8, 2, fs * 1.0); }
        g.restore();
      }
      // highlight box (tracks the scroll; jumps between targets, fades in .3 s when it was hidden)
      let bx = null, prevOn = false, onAt = 0;
      for (const b of WP.boxes) { if (b.t > t) break; if (b.off) { bx = null; prevOn = false; continue; } if (!prevOn) onAt = b.t; bx = b; prevOn = true; }
      if (bx && bx.page === pg) hlBox(g, WP.rectAt(bx.r, t), EASE(cl((t - onAt) / 0.3)), { x: Math.max(0, V.ox), y: Math.max(0, V.oy), w: Math.min(W, V.w), h: Math.min(H, V.h) });
      // persona bar
      let pr = null; for (const p of WP.persona) if (p.t <= t) pr = p;
      if (pr) { const first = WP.persona[0]; drawPersona(g, api, pr.name, pr.o, EASE(cl((t - first.t) / 0.3)), V); }
      // PDF panel over a scrim rgba(13,43,79,.78): fades .35 s; page fitted into 80vw x 94vh with a white border, shadow 0 18 50 rgba(0,0,0,.45)
      let pd = null, pdOn = 0, pdOff = -1; for (const p of WP.pdfs) { if (p.t > t) break; if (p.off) { if (pd) pdOff = p.t; continue; } if (!pd || pdOff >= 0) pdOn = p.t; pd = p; pdOff = -1; }
      if (pd) {
        const a = pdOff >= 0 ? 1 - EASE(cl((t - pdOff) / 0.35)) : EASE(cl((t - pdOn) / 0.35));
        if (a > 0) {
          g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(13,43,79,0.78)'; g.fillRect(0, 0, W, H);
          if (pd.P) {
            const bw = 44, mw = W * 0.8, mh = H * 0.94, k = Math.min((mw - bw * 2) / pd.P.w, (mh - bw * 2) / pd.P.h), w = pd.P.w * k + bw * 2, h = pd.P.h * k + bw * 2, x = (W - w) / 2, y = (H - h) / 2 + (pd.label ? 14 : 0);
            g.save(); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 50 * PX; g.shadowOffsetY = 18 * PX; g.fillStyle = '#fff'; R.rr(g, x, y, w, h, 4 * PX); g.fill(); g.restore();
            drawPic(g, t, pd.P, x + bw, y + bw, pd.P.w * k, pd.P.h * k);
          }
          if (pd.label) { g.globalAlpha = a * 0.9; R.text(g, pd.label, W / 2, 22 * PX + 22 * PX, monoF(22 * PX, 600), '#FFFFFF', { align: 'center', upper: true, tracking: 0.06 }); }
          g.restore();
        }
      }
      // click ripples: 44 px ring, 3 px #0081A2, opacity .9 -> 0, scale .3 -> 1.5 over .55 s ease-out
      for (const rp of WP.ripples) {
        const u = (t - rp.t) / 0.55; if (u < 0 || u > 1) continue; const e = EOUT(u), sc = 0.3 + 1.2 * e;
        g.save(); g.globalAlpha = 0.9 * (1 - e); g.strokeStyle = TEAL; g.lineWidth = 3 * PX * sc; g.beginPath(); g.arc(rp.x, rp.y, (22 * PX - 1.5 * PX) * sc, 0, Math.PI * 2); g.stroke(); g.restore();
      }
      // cursor: glides with cubic-bezier(.22,.61,.36,1)
      if (showCursor) {
        let p = WP.cursorAt0;
        for (const gl of WP.glides) { if (t < gl.t) break; const u = GLIDE(cl((t - gl.t) / gl.d)); p = [lerp(p[0], gl.to[0], u), lerp(p[1], gl.to[1], u)]; if (u < 1) break; }
        // the loop above interpolates from the previous resting point
        drawCursor(g, p[0], p[1]);
      }
      // caption pill
      let cp = null, cpOn = 0, cpOff = -1; for (const c of capL) { if (c.t > t) break; if (!c.lines) { if (cp) cpOff = c.t; continue; } cp = c; cpOn = c.t; cpOff = -1; }
      if (cp) {
        const a = cpOff >= 0 ? 1 - EASE(cl((t - cpOff) / 0.3)) : EASE(cl((t - cpOn) / 0.3));
        if (a > 0) {
          const x = (W - cp.w) / 2, y = CAPS ? 786 - 20 - cp.h : H - 44 * PX - cp.h; g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(13,43,79,0.92)'; R.rr(g, x, y, cp.w, cp.h, 14 * PX); g.fill();
          cp.lines.forEach((ln, k) => R.text(g, ln, W / 2, y + 16 * PX + cp.fs * 0.98 + k * cp.fs * 1.35, uiF(500, cp.fs), '#FFFFFF', { align: 'center' })); g.restore();
        }
      }
    });
  }

  // ============================================================== walk_chapter ==============================================================
  function walkChapter(L, s, api) {
    s.signature = false; s.rail = false; s.label = null; s.__ground = { name: 'navy', ...R.GROUNDS.navy };
    L.bgFn = (g) => { g.fillStyle = CARD; g.fillRect(0, 0, W, H); };
    const g0 = api.mk(1, 1).getContext('2d'), padX = 160 * PX, maxW = Math.min(1400 * PX, W - padX * 2);
    const kick = s.kicker || (api.TL.meta && api.TL.meta.title) || '', title = s.title || s.headline || '', sub = s.subtitle || '';
    const ks = 22 * PX, klh = ks * 1.3;
    let ts = 84 * PX, tl = R.wrap(g0, title, uiF(800, ts), maxW, -0.02);
    while (tl.length > 3 && ts > 64) { ts -= 4; tl = R.wrap(g0, title, uiF(800, ts), maxW, -0.02); }
    const tlh = ts * 1.05, ss = 38 * PX, slh = ss * 1.35, sl = lines(g0, sub, uiF(400, ss), maxW).slice(0, 3);
    const kl = kick ? lines(g0, String(kick).toUpperCase(), monoF(ks, 400), W - padX * 2, 0.12).slice(0, 2) : [];
    const blockH = (kl.length ? kl.length * klh + 26 * PX : 0) + tl.length * tlh + (sl.length ? 30 * PX + sl.length * slh : 0);
    const top = H / 2 - blockH / 2;
    const first = s.t0 <= 0.01, T = s.t0;
    const rise = (g, t, delay, dur, fn) => { const u = first ? 1 : cl((t - T - delay) / dur); if (u <= 0) return; const e = EOUT(u); g.save(); g.globalAlpha *= e; g.translate(0, (1 - e) * 22 * PX); fn(g); g.restore(); };
    // the rule: 3 px, x 160..W-160, 190 px above centre; linear-gradient(90deg,#0081A2 0%,#8FD3E6 40%,transparent 40%) at 200% size, sliding 6 s alternate
    const rx0 = padX, rx1 = W - padX, rw = rx1 - rx0, ry = H / 2 - 190 * PX, rh = 3 * PX;
    api.addFn(L, s.t0, (g, t) => {
      const ph = (t - s.t0) / 6 + 0.48, m = ph % 2, u = m < 1 ? m : 2 - m, pos = 1 - EIO(u), off = rx0 - rw * pos, end = off + 0.8 * rw;
      if (end > rx0) {
        const grd = g.createLinearGradient(off, 0, end, 0); grd.addColorStop(0, TEAL); grd.addColorStop(1, KICK);
        g.save(); g.globalAlpha = 0.9; g.fillStyle = grd; g.fillRect(Math.max(rx0, off), ry, Math.min(rx1, end) - Math.max(rx0, off), rh); g.restore();
      }
      let y = top;
      if (kl.length) { const yk = y; rise(g, t, 0, 0.8, (g) => kl.forEach((ln, k) => R.text(g, ln, padX, yk + k * klh + klh / 2 + ks * 0.375, monoF(ks, 400), KICK, { tracking: 0.12 }))); y += kl.length * klh + 26 * PX; }
      const yt = y; rise(g, t, 0.15, 0.9, (g) => tl.forEach((ln, k) => R.text(g, ln, padX, yt + k * tlh + tlh / 2 + ts * 0.3635, uiF(800, ts), '#FFFFFF', { tracking: -0.02 })));
      y += tl.length * tlh;
      if (sl.length) { const ys = y + 30 * PX; rise(g, t, 0.3, 1.0, (g) => sl.forEach((ln, k) => R.text(g, ln, padX, ys + k * slh + slh / 2 + ss * 0.3635, uiF(400, ss), SUB))); }
    });
  }

  // ---------- transitions: walkthrough scenes cut between steps and fade (.45 s) into and out of chapter cards ----------
  const baseTransition = K.transition;
  const isWalk = (s) => s && (s.type === 'walk' || s.type === 'walk_chapter');
  let BUFC = null;
  K.transition = function (g, x, api) {
    if (x.type === 'cut') return false;
    const cur = x.s, prev = x.prev;
    if (!cur.wipe && x.type === 'fade' && isWalk(cur) && isWalk(prev)) {
      if (cur.type === 'walk' && prev.type === 'walk') { x.drawScene(g, x.i, x.t); return true; }
      const u = EASE(cl(x.lt / 0.45));
      BUFC = BUFC || api.mk(W, H); const bg = BUFC.getContext('2d'); bg.setTransform(1, 0, 0, 1, 0, 0); bg.globalAlpha = 1;
      if (cur.type === 'walk_chapter') { x.drawScene(g, x.i - 1, x.t); bg.clearRect(0, 0, W, H); x.drawScene(bg, x.i, x.t); g.save(); g.globalAlpha = u; g.drawImage(BUFC, 0, 0); g.restore(); }
      else { x.drawScene(g, x.i, x.t); bg.clearRect(0, 0, W, H); x.drawScene(bg, x.i - 1, x.t); g.save(); g.globalAlpha = 1 - u; g.drawImage(BUFC, 0, 0); g.restore(); }
      return true;
    }
    return baseTransition(g, x, api);
  };
  // walk scenes must know where the previous walk scene left its cursor: plan them in order on first use
  const walkWrapped = (L, s, api) => { const i = api.SC.indexOf(s); for (let j = 0; j < i; j++) if (api.SC[j].type === 'walk' && !api.SC[j].__walk) walkPlan(api, api.SC[j]); walk(L, s, api); };

  K.fonts.push('800 40px "Inter"', '700 40px "Inter"', '500 40px "Inter"', '400 40px "Inter"', '400 40px "IBM Plex Mono"', '600 40px "IBM Plex Mono"', '700 40px "IBM Plex Mono"', '900 40px "Archivo"');
  K.addScenes({ screen, walk: walkWrapped, walk_chapter: walkChapter });
})();
