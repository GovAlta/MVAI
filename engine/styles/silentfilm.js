/* STYLE: silentfilm — a 1920s one-reel print projected between theatre curtains.
 * Ported from Lemo-Opuscar "silent-film" (MIT, (c) 2026 LemoLab), grammar only.
 * A 4:3 gate (1360x1020) sits between velvet drapes. Everything inside the gate is drawn in neutral
 * silver, then graded per section in post (multiply by print white, screen by print black = sepia amount).
 * Lyric lines and facts are intertitle cards: black painted cards whose deco border follows the emotion
 * (narration = double rule + stepped corners + fans, tender = vines + flowers, shout = one heavy rule,
 * newsreel = plaque over an engraved scene). Unsung words wait as dim silver and expose on their timestamp.
 * Transitions: iris in / iris out only into free time between sung words, otherwise a straight cut with a
 * one-frame splice jump. Hand-cranked: iris, pushes and flourishes sampled at 16 fps; flicker, weave, grain,
 * scratches and dust change every output frame. Flicker is subtle (<= 3 % density), never a flash.
 * One colour: a hand-stencilled orange (#F27444) only for the video's key words (M.key) and the deadline date.
 */
(function () {
  const W = 1920, H = 1080, GX = 280, GY = 30, GW = 1360, GH = 1020, GR = 40;
  const GCX = GX + GW / 2, GCY = GY + GH / 2;
  const BX = 346, BY = 96, BW = 1228, BH = 888;          // full-card border rect (inside 96 px safe margin)
  const TXW = 1088, TY0 = 170, TY1 = 910, TY1C = 858;     // text area; TY1C when a caption is up
  const SER = 'Cormorant Garamond', NUM = 'Fraunces';
  const ACC = '#F27444';
  // unexposed (dim) silver stays readable on its card (>= 4.5:1 after the print grade), lit words are full white / black
  const K = '#050505', P = '#F6F5F0', DIMK = '#8A8984', DIMP = '#6A6964', RULEK = '#D9D8D2';
  const TL = window.TIMELINE;
  const nrm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  // a caption that only repeats what the card under it already says (a fact label, a title, a sub) is not drawn twice
  const cardText = (c) => [c.text, c.sub, c.kicker, c.big, c.label, c.note, c.big && c.label ? c.big + ' ' + c.label : ''].concat((c.items || []).map((i) => i.label)).map(nrm).filter(Boolean);
  const CAPS = TL.cues.filter((c) => c.type === 'caption' && c.text && !TL.cues.some((o) => o.type !== 'caption' && o.type !== 'lyric' && o.t0 < c.t1 && o.t1 > c.t0 && cardText(o).some((x) => x === nrm(c.text))));
  // captions: up to three readable rows (never below 42 px), box sitting on the bottom of the gate
  const CAPL = new Map();
  function capLay(g, cue) {
    if (CAPL.has(cue)) return CAPL.get(cue);
    let s = 52, lines;
    for (; s >= 42; s -= 2) { lines = M.wrap(g, cue.text, 1100, font(s, 700, true)); if (lines.length <= 2 && lines.every((l) => M.measure(g, l, font(s, 700, true)) <= 1100)) break; }
    s = Math.max(42, s); lines = M.wrap(g, cue.text, 1100, font(s, 700, true)).slice(0, 3);
    const tw = Math.max(...lines.map((l) => M.measure(g, l, font(s, 700, true)))), lh = s * 1.12, h = Math.round(lines.length * lh + 36), w = tw + 120;
    const r = { s, lines, lh, w, h, y: 980 - h };
    CAPL.set(cue, r); return r;
  }
  // top of the highest caption over [a, b], or 0 when none is up
  const capTop = (g, a, b) => CAPS.filter((c) => c.t0 < b && c.t1 > a).reduce((m, c) => Math.min(m || 1e9, capLay(g, c).y), 0);
  const MAXW = M.keyTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  // the main title (the title cue with the most words, else TIMELINE.title): fallback text for an empty cta
  const MAINTITLE = (TL.cues.filter((c) => c.type === 'title' && c.text).sort((a, b) => b.text.split(' ').length - a.text.split(' ').length)[0] || {}).text || TL.title || '';
  // the deadline: the cta date; a fact whose big text is part of it gets the accent (was a test on one song's date)
  const DATE = (TL.cues.find((c) => c.type === 'cta' && c.date) || {}).date || '';
  const normd = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
  const isDate = (big) => !!DATE && !!normd(big) && (' ' + normd(DATE) + ' ').includes(' ' + normd(big) + ' ');
  const bare = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const TAU = Math.PI * 2;

  // ---------- print tone per section: sepia amount, damage ----------
  function hexmix(a, b, u) {
    const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
    const ch = (s) => Math.round(((A >> s) & 255) * (1 - u) + ((B >> s) & 255) * u);
    return '#' + [16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('');
  }
  const SEP = { title: 0.3, verse: 0.24, pre: 0.42, chorus: 0.08, call: 0.16, bridge: 0.36, outro: 0.18, fact: 0.26, facts: 0.12, cta: 0.34, tender: 0.4 };
  const DMG = { title: 0.35, verse: 0.5, pre: 0.3, chorus: 0.85, call: 0.7, bridge: 0.42, outro: 0.72, fact: 0.4, facts: 0.75, cta: 0.3, tender: 0.28 };
  const TONE = {};
  for (const k in SEP) TONE[k] = { paper: hexmix('#E9E8E3', '#F1DDB6', SEP[k] / 0.42), ink: hexmix('#101112', '#1D140B', SEP[k] / 0.42), dmg: DMG[k] };

  // ---------- units: one intertitle card per lyric line / non-lyric cue ----------
  const MAIN = TL.cues.filter((c) => c.type !== 'caption').sort((a, b) => a.t0 - b.t0);
  const U = [];
  const SCN = [[/higher|star|sky|skies|flight|light|spark/i, 'sky'], [/map|lines|road|roots|day|way|prize|new/i, 'horizon'], [/tower|town|city|systems|code|government/i, 'city']];
  const sceneFor = (s) => { for (const [re, n] of SCN) if (re.test(s)) return n; return null; };
  MAIN.forEach((cue) => {
    if (cue.type === 'lyric') {
      const n = cue.lines.length; if (!n) return;
      const S = cue.lines.map((l) => l.words[0].s), E = cue.lines.map((l) => { const w = l.words[l.words.length - 1]; return Math.min(w.s + 0.6, w.e); });
      const cuts = [cue.t0];
      for (let i = 1; i < n; i++) {
        const a = E[i - 1], b = S[i];
        cuts.push(b - a >= 0.7 ? a + (b - a) * 0.45 : Math.min(Math.max(a + 0.02, b - 0.3), b - 0.06));
      }
      cue.lines.forEach((l, i) => {
        let mode = cue.section === 'verse' ? 'narr' : (cue.section === 'pre' || cue.section === 'bridge' || (cue.section === 'outro' && n === 1)) ? 'tender' : 'shout';
        const hi = l.words.findIndex((w) => MAXW.test(w.w)) >= 0 ? l.words.findIndex((w) => MAXW.test(w.w)) : l.words.findIndex((w) => HERO.test(bare(w.w)));
        U.push({ cue, kind: 'lyric', line: l, li: i, sec: mode === 'tender' && cue.section === 'outro' ? 'tender' : cue.section, mode, from: cuts[i], to: i < n - 1 ? cuts[i + 1] : cue.t1, s: S[i], e: E[i], hero: hi, hasMax: l.words.some((w) => MAXW.test(w.w)) });
      });
    } else {
      U.push({ cue, kind: cue.type, sec: cue.type, from: cue.t0, to: cue.t1, s: cue.type === 'facts' ? cue.t0 + 0.1 : cue.t0 + 0.55, e: cue.t1 - 0.45 });
    }
  });
  // frame 0 is a finished card: a first title is pulled back to 0, otherwise a lit title card leads until the first cue
  if (U.length && U[0].kind === 'title' && U[0].from < 1.5) U[0].from = 0;
  else if (!U.length || U[0].from > 0.05) {
    const first = TL.cues.find((c) => c.type === 'lyric' && c.lines && c.lines.length);
    const txt = TL.title || MAINTITLE || (first ? first.lines[0].text : '');
    U.unshift({ cue: { type: 'title', text: String(txt).replace(/\s*[—–-]\s*$/, '') }, kind: 'title', sec: 'title', from: 0, to: U.length ? U[0].from : (TL.duration || 1), s: 0, e: U.length ? U[0].from : 1, leader: true });
  }
  // free time between cues (and after the last one) holds the previous card instead of a black gate
  for (let i = 0; i < U.length; i++) U[i].to = Math.max(U[i].to, i < U.length - 1 ? U[i + 1].from : (TL.duration || U[i].to));
  // card layouts: full black card, negative (white) card, or a plaque over an engraved scene
  let prevKey = '', factN = 0;
  const FACTSCN = ['rays', 'horizon', 'city', 'rays', 'sky', 'rays'];
  U.forEach((u) => {
    if (u.kind === 'fact') { u.layout = 'plaque'; u.scene = FACTSCN[factN++ % FACTSCN.length]; }
    else if (u.kind !== 'lyric') u.layout = 'full';
    else {
      const sc = sceneFor(u.line.text);
      if (u.mode === 'shout') {
        if (u.hasMax) u.layout = 'full';
        else if (/future|tomorrow|horizon|dawn/i.test(u.line.text)) { u.layout = 'plaque'; u.scene = 'horizon'; }
        else u.layout = prevKey === 'neg' ? 'plaque' : 'neg', u.scene = 'rays';
      } else if (u.mode === 'tender') {
        u.layout = (u.li % 2 && sc !== null) || (u.sec === 'bridge' && u.li % 2) ? 'plaque' : 'full';
        u.scene = sc || (u.sec === 'bridge' ? 'horizon' : 'rays');
      } else {
        u.layout = sc ? 'plaque' : (u.li % 2 ? 'plaque' : 'full'); u.scene = sc || 'rays';
      }
      if (u.layout === 'plaque' && prevKey === 'plaque' + u.scene) u.layout = 'full';
    }
    prevKey = u.layout === 'plaque' ? 'plaque' + u.scene : u.layout;
  });
  // transitions: iris only into free time, otherwise straight cut + splice jump
  for (let i = 0; i < U.length; i++) {
    const u = U[i], a = U[i - 1];
    u.irisIn = 0; u.irisOut = 0; u.jump = false;
    const openRoom = u.s - u.from - (u.kind === 'lyric' ? 0.12 : 0);
    if (a && a.cue !== u.cue) {   // iris only between cues; lines of one cue always cut straight (no mid-verse black-out)
      const closeRoom = u.from - a.e;
      if (closeRoom >= 0.22) a.irisOut = Math.min(0.36, closeRoom - 0.02);
      if (openRoom >= 0.28) u.irisIn = Math.min(0.62, openRoom);
      if (!a.irisOut && !u.irisIn) u.jump = true;
    } else if (a) u.jump = true;
  }
  const unitAt = (t) => { let r = U[0]; for (const u of U) { if (u.from <= t) r = u; else break; } return r; };

  // ---------- small helpers ----------
  const q16 = (t) => Math.floor(t * 16) / 16;
  let WX = 0, WY = 0, CUR = U[0], LUM = 0.2;
  function gatePath(g) { g.beginPath(); g.roundRect(GX, GY, GW, GH, GR); }
  function inGate(g) { gatePath(g); g.clip(); g.translate(WX, WY); }
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  const font = (size, w = 700, it = false, fam = SER) => ({ size, family: fam, weight: w, style: it ? 'italic' : 'normal' });

  // ---------- engraved scenes (built once, black ink on transparent) ----------
  const RAYS = mk(2800, 1700, (x) => {
    const cx = 1400, cy = 1560, n = 40;
    x.strokeStyle = '#000'; x.lineWidth = 1.3;
    for (let k = 0; k < n; k += 2) {
      const a0 = Math.PI + k * Math.PI / n, a1 = a0 + Math.PI / n;
      for (let a = a0; a < a1; a += 0.0065) { x.beginPath(); x.moveTo(cx + Math.cos(a) * 300, cy + Math.sin(a) * 300); x.lineTo(cx + Math.cos(a) * 1700, cy + Math.sin(a) * 1700); x.stroke(); }
    }
    x.lineWidth = 2;
    for (let r = 420; r < 1700; r += 150) { x.globalAlpha = 0.5; x.beginPath(); x.arc(cx, cy, r, Math.PI, TAU); x.stroke(); }
  });
  const RAYSW = mk(2800, 1700, (x) => { x.drawImage(RAYS, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, 2800, 1700); });
  const SUN = mk(700, 360, (x) => {
    x.fillStyle = '#fff'; x.beginPath(); x.arc(350, 360, 300, Math.PI, TAU); x.fill();
    x.strokeStyle = '#000'; x.lineWidth = 2; x.beginPath(); x.arc(350, 360, 300, Math.PI, TAU); x.stroke();
    x.save(); x.beginPath(); x.arc(350, 360, 296, Math.PI, TAU); x.clip();
    for (let y = 70; y < 360; y += 12 - (y / 360) * 6) { x.lineWidth = 1 + (y / 360) * 2; x.beginPath(); x.moveTo(0, y); x.lineTo(700, y); x.stroke(); }
    x.restore();
  });
  const HORIZON = mk(GW, GH, (x) => {
    const hy = 700, r = M.rng(41); x.strokeStyle = '#000';
    for (let y = 0; y < hy; y += 5 + (y / hy) * 12) { x.lineWidth = 1.8 - (y / hy) * 1.0; x.beginPath(); x.moveTo(0, y); for (let px = 0; px <= GW; px += 40) x.lineTo(px, y + Math.sin(px * 0.01 + y) * 1.2); x.stroke(); }
    // sun: knock out the hatching, rays, rim
    x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(680, hy, 190, Math.PI, TAU); x.fill();
    for (let k = 0; k < 26; k++) { const a = Math.PI + (k + 0.5) * Math.PI / 26; x.lineWidth = 7; x.beginPath(); x.moveTo(680 + Math.cos(a) * 215, hy + Math.sin(a) * 215); x.lineTo(680 + Math.cos(a) * (330 + (k % 2) * 160), hy + Math.sin(a) * (330 + (k % 2) * 160)); x.stroke(); }
    x.restore();
    x.lineWidth = 2.5; x.beginPath(); x.arc(680, hy, 190, Math.PI, TAU); x.stroke();
    x.fillStyle = '#000'; x.fillRect(0, hy, GW, 4);
    // fields: furrows converging on the sun, horizontal rows widening toward us
    x.globalAlpha = 0.85;
    for (let k = -30; k <= 30; k++) { x.lineWidth = 1.4; x.beginPath(); x.moveTo(680 + k * 6, hy); x.lineTo(680 + k * 120, GH); x.stroke(); }
    for (let i = 1; i < 16; i++) { const y = hy + Math.pow(i / 15, 1.8) * (GH - hy); x.lineWidth = 1 + i * 0.12; x.beginPath(); x.moveTo(0, y); x.lineTo(GW, y); x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, hy + 4, GW, GH - hy);
  });
  const TOWERS = (() => { const r = M.rng(77), T = []; let x = -20; while (x < GW) { const w = 70 + r() * 110, h = 160 + r() * 380; T.push({ x, w, h, steps: 1 + Math.floor(r() * 3), seed: r() }); x += w + 6 + r() * 14; } return T; })();
  const WINS = [];
  const CITY = mk(GW, GH, (x) => {
    const base = GH - 60; x.strokeStyle = '#000';
    for (let y = 0; y < base; y += 16) { x.lineWidth = 1; x.globalAlpha = 0.35; x.beginPath(); x.moveTo(0, y); x.lineTo(GW, y); x.stroke(); }
    x.globalAlpha = 1;
    TOWERS.forEach((tw, ti) => {
      const top = base - tw.h; x.save(); x.beginPath();
      let px = tw.x, py = top; const sw = tw.w / (tw.steps * 2 + 1);
      x.moveTo(tw.x, base); x.lineTo(tw.x, top + tw.steps * 26);
      for (let s = 0; s < tw.steps; s++) { x.lineTo(tw.x + sw * (s + 1), top + (tw.steps - s) * 26); x.lineTo(tw.x + sw * (s + 1), top + (tw.steps - s - 1) * 26); }
      x.lineTo(tw.x + tw.w - sw * tw.steps, top);
      for (let s = tw.steps - 1; s >= 0; s--) { x.lineTo(tw.x + tw.w - sw * (s + 1) + sw, top + (tw.steps - s) * 26 - 26); x.lineTo(tw.x + tw.w - sw * s, top + (tw.steps - s) * 26); }
      x.lineTo(tw.x + tw.w, base); x.closePath();
      x.fillStyle = 'rgba(0,0,0,0.55)'; x.fill(); x.lineWidth = 2.5; x.stroke(); x.clip();
      x.lineWidth = 1.2; x.globalAlpha = 0.8;
      for (let d = -GH; d < GW + GH; d += 7) { x.beginPath(); x.moveTo(d, 0); x.lineTo(d + GH, GH); x.stroke(); }
      x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out';
      for (let wy = top + tw.steps * 26 + 24; wy < base - 30; wy += 34) for (let wx = tw.x + 14; wx < tw.x + tw.w - 22; wx += 26) {
        x.globalAlpha = 0.55; x.fillRect(wx, wy, 11, 17); WINS.push([wx, wy, ti]);
      }
      x.restore();
    });
    x.fillStyle = '#000'; x.fillRect(0, base, GW, GH - base);
  });
  const STARS = (() => { const r = M.rng(5), S = []; for (let i = 0; i < 220; i++) S.push([r() * GW, r() * GH * 0.9, 1 + r() * 2.6, r()]); return S; })();
  const SKY = mk(GW, GH, (x) => {
    x.strokeStyle = '#000';
    for (let d = -GH; d < GW; d += 5) { x.lineWidth = 1.6; x.beginPath(); x.moveTo(d, 0); x.lineTo(d + GH, GH); x.stroke(); }
    for (let d = 0; d < GW + GH; d += 6) { x.lineWidth = 1.3; x.beginPath(); x.moveTo(d, 0); x.lineTo(d - GH, GH); x.stroke(); }
    x.globalCompositeOperation = 'destination-out';
    // a band of lighter sky across the diagonal
    const gr = x.createLinearGradient(0, GH, GW, 0); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.45)'); gr.addColorStop(0.7, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, GW, GH);
    x.fillStyle = '#000';
    STARS.forEach(([sx, sy, sr]) => { x.beginPath(); x.arc(sx, sy, sr + 1.5, 0, TAU); x.fill(); });
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = 'rgba(0,0,0,0.9)'; x.beginPath(); x.moveTo(0, GH); for (let px = 0; px <= GW; px += 30) x.lineTo(px, GH - 90 - 40 * Math.sin(px * 0.004) - 25 * Math.sin(px * 0.013)); x.lineTo(GW, GH); x.fill();
  });

  function drawScene(g, u, c) {
    const lt = q16(c.t) - u.from, d = Math.max(0.5, u.to - u.from);
    g.fillStyle = P; g.fillRect(GX - 4, GY - 4, GW + 8, GH + 8);
    const s = 1 + 0.04 * M.ease.inOutSine(M.clamp(lt / d));
    g.save(); g.translate(GCX, GCY); g.scale(s, s); g.translate(-GCX, -GCY);
    if (u.scene === 'rays') {
      const bi = Math.max(0, c.beatIdx), lb = M.lastOf(M.A.beats, c.t);
      const snap = lb >= 0 ? M.clamp((q16(c.t) - M.A.beats[lb]) / 0.12) : 1;
      const rot = (((bi - 1 + snap) % 8) - 4) * (Math.PI / 40) * 0.25;
      g.save(); g.translate(GCX, GY + GH + 140); g.rotate(rot); g.globalAlpha = 0.9; g.drawImage(RAYS, -1400, -1560); g.restore();
      g.drawImage(SUN, GCX - 350, GY + GH + 140 - 360 + 40);
    } else if (u.scene === 'horizon') g.drawImage(HORIZON, GX, GY);
    else if (u.scene === 'city') {
      g.drawImage(CITY, GX, GY);
      const di = Math.max(0, M.lastOf(M.A.downbeats, c.t)), r = M.rng(di * 13 + 7);
      g.fillStyle = '#fff';
      for (let k = 0; k < 26; k++) { const w = WINS[Math.floor(r() * WINS.length)]; if (w) g.fillRect(GX + w[0], GY + w[1], 11, 17); }
    } else {
      g.drawImage(SKY, GX, GY);
      const bi = Math.max(0, c.beatIdx), r = M.rng(bi * 17 + 3);
      g.strokeStyle = '#fff'; g.lineWidth = 2;
      for (let k = 0; k < 7; k++) { const st = STARS[Math.floor(r() * STARS.length)], sx = GX + st[0], sy = GY + st[1], L = 9 + st[2] * 3; g.beginPath(); g.moveTo(sx - L, sy); g.lineTo(sx + L, sy); g.moveTo(sx, sy - L); g.lineTo(sx, sy + L); g.stroke(); }
    }
    g.restore();
  }

  // ---------- deco borders (ornament follows the emotion) ----------
  function stepRect(g, x, y, w, h, s) {
    g.beginPath();
    g.moveTo(x + 2 * s, y); g.lineTo(x + w - 2 * s, y); g.lineTo(x + w - 2 * s, y + s); g.lineTo(x + w - s, y + s); g.lineTo(x + w - s, y + 2 * s); g.lineTo(x + w, y + 2 * s);
    g.lineTo(x + w, y + h - 2 * s); g.lineTo(x + w - s, y + h - 2 * s); g.lineTo(x + w - s, y + h - s); g.lineTo(x + w - 2 * s, y + h - s); g.lineTo(x + w - 2 * s, y + h);
    g.lineTo(x + 2 * s, y + h); g.lineTo(x + 2 * s, y + h - s); g.lineTo(x + s, y + h - s); g.lineTo(x + s, y + h - 2 * s); g.lineTo(x, y + h - 2 * s);
    g.lineTo(x, y + 2 * s); g.lineTo(x + s, y + 2 * s); g.lineTo(x + s, y + s); g.lineTo(x + 2 * s, y + s); g.closePath();
  }
  function fan(g, cx, cy, r, dir, n = 11) {
    g.beginPath();
    for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; g.moveTo(cx + Math.cos(a) * r * 0.32, cy + dir * Math.sin(a) * r * 0.32); g.lineTo(cx + Math.cos(a) * r, cy + dir * Math.sin(a) * r); }
    g.stroke(); g.beginPath(); g.arc(cx, cy, r * 0.24, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI : TAU); g.fill();
  }
  function diamond(g, cx, cy, r) { g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r * 0.7, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r * 0.7, cy); g.closePath(); g.fill(); }
  function narrBorder(g, x, y, w, h, col, c) {
    g.strokeStyle = g.fillStyle = col;
    g.lineWidth = 3.5; stepRect(g, x, y, w, h, 20); g.stroke();
    g.lineWidth = 1.5; stepRect(g, x + 15, y + 15, w - 30, h - 30, 14); g.stroke();
    g.globalAlpha = 0.75 + 0.25 * c.beat; g.lineWidth = 2;
    fan(g, x + w / 2, y + 15, 42, 1); fan(g, x + w / 2, y + h - 15, 42, -1);
    diamond(g, x + 15, y + h / 2, 16); diamond(g, x + w - 15, y + h / 2, 16);
    g.globalAlpha = 1;
  }
  function flower(g, cx, cy, r) { for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - Math.PI / 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.75, r * 0.5, a, 0, TAU); g.fill(); } g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(cx, cy, r * 0.45, 0, TAU); g.fill(); g.restore(); }
  function leaf(g, x, y, a, L) { g.beginPath(); g.ellipse(x, y, L, L * 0.38, a, 0, TAU); g.fill(); }
  function vineCorner(g, x, y, sx, sy) {
    g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y + sy * 150); g.bezierCurveTo(x, y + sy * 40, x + sx * 10, y + sy * 10, x + sx * 60, y + sy * 8);
    g.bezierCurveTo(x + sx * 100, y + sy * 6, x + sx * 120, y + sy * 34, x + sx * 96, y + sy * 46); g.bezierCurveTo(x + sx * 78, y + sy * 54, x + sx * 66, y + sy * 36, x + sx * 80, y + sy * 30); g.stroke();
    g.beginPath(); g.moveTo(x + sx * 60, y + sy * 8); g.lineTo(x + sx * 170, y); g.stroke();
    leaf(g, x + sx * 26, y + sy * 70, sx * sy > 0 ? -0.9 : 0.9, 16); leaf(g, x + sx * 118, y + sy * 14, sx * sy > 0 ? 0.4 : -0.4, 14);
    flower(g, x + sx * 30, y + sy * 30, 11);
  }
  function tenderBorder(g, x, y, w, h, col, c) {
    g.strokeStyle = g.fillStyle = col;
    g.lineWidth = 2; g.beginPath(); g.roundRect(x + 10, y + 10, w - 20, h - 20, 26); g.stroke();
    g.lineWidth = 1; g.beginPath(); g.roundRect(x + 22, y + 22, w - 44, h - 44, 18); g.stroke();
    vineCorner(g, x + 22, y + 22, 1, 1); vineCorner(g, x + w - 22, y + 22, -1, 1); vineCorner(g, x + 22, y + h - 22, 1, -1); vineCorner(g, x + w - 22, y + h - 22, -1, -1);
    g.globalAlpha = 0.8 + 0.2 * c.beat;
    for (const yy of [y + 22, y + h - 22]) { flower(g, x + w / 2, yy, 10); leaf(g, x + w / 2 - 30, yy, 0, 15); leaf(g, x + w / 2 + 30, yy, 0, 15); }
    g.globalAlpha = 1;
  }
  function shoutBorder(g, x, y, w, h, col, c) {
    g.strokeStyle = g.fillStyle = col;
    g.lineWidth = 11; g.strokeRect(x + 6, y + 6, w - 12, h - 12);
    g.lineWidth = 1.5; g.strokeRect(x + 24, y + 24, w - 48, h - 48);
    const s = 22 + 6 * c.down;
    for (const [px, py] of [[x + 24, y + 24], [x + w - 24, y + 24], [x + 24, y + h - 24], [x + w - 24, y + h - 24]]) g.fillRect(px - s / 2, py - s / 2, s, s);
  }
  const BORDER = { narr: narrBorder, tender: tenderBorder, shout: shoutBorder };

  // ---------- word-timed intertitle text ----------
  const LAY = {};
  function lyricLayout(g, u, maxW, maxH) {
    const key = u.from + '|' + maxW + '|' + maxH;
    if (LAY[key]) return LAY[key];
    const shout = u.mode === 'shout', it = !shout;
    const words = u.line.words.map((w) => ({ ...w, w: shout ? w.w.toUpperCase() : w.w }));
    const sizes = shout ? [176, 160, 146, 134, 124, 116, 110] : [156, 144, 134, 124, 116, 110];
    let res;
    for (const s of sizes) {
      const o = { ...font(s, 700, it), tracking: shout ? 0.02 : 0, maxW, lineH: shout ? 1.0 : 1.06, align: 'center' };
      const lay = M.layoutWords(g, words, o);
      const asc = s * (shout ? 0.66 : 0.7), desc = s * (shout ? 0.02 : 0.24);
      const bh = (lay.rows - 1) * s * o.lineH + asc + desc;
      res = { lay, s, o, asc, bh, w: Math.max(...lay.map((w) => Math.abs(w.x) * 2)) };
      res.w = Math.max(...[0, 1, 2].map((r) => { const ws = lay.filter((w) => w.row === r); return ws.length ? ws[ws.length - 1].x + ws[ws.length - 1].width - ws[0].x : 0; }));
      if (lay.rows <= 3 && res.w <= maxW && bh <= maxH) break;
    }
    return (LAY[key] = res);
  }
  function drawWords(g, u, L, cx, top, onWhite, c) {
    const t = c.t, tq = q16(t);
    const dim = onWhite ? DIMP : DIMK, full = onWhite ? K : P;
    const base = top + L.asc;
    L.lay.forEach((w, i) => {
      const x = cx + w.x, y = base + w.y;
      const a = M.clamp((t - (w.s - 0.1)) / 0.066);
      const acc = MAXW.test(w.w) && !onWhite;
      if (a < 1) M.text(g, w.w, x, y, { ...L.o, align: 'left', color: dim });
      if (a > 0) { g.globalAlpha = a; M.text(g, w.w, x, y, { ...L.o, align: 'left', color: acc ? ACC : full }); g.globalAlpha = 1; }
      if (i === u.hero && tq >= w.s) {
        const p = M.ease.outCubic(M.clamp((tq - w.s + 0.0625) / 0.3));
        const uy = y + L.s * (u.mode === 'shout' ? 0.13 : 0.2), r = M.rng(i * 31 + Math.round(u.from * 10));
        g.strokeStyle = acc ? ACC : full; g.lineWidth = Math.max(3.5, L.s * 0.03); g.lineCap = 'round';
        g.beginPath(); const x0 = x - 6, x1 = x + w.width + 6;
        for (let k = 0; k <= 24 * p; k++) { const px = x0 + (x1 - x0) * k / 24, py = uy + Math.sin(k * 0.9 + r() * 0.6) * 3 - (k / 24) * 4; k ? g.lineTo(px, py) : g.moveTo(px, py); }
        g.stroke();
        if (p >= 1) { g.beginPath(); g.moveTo(x1, uy - 4); g.quadraticCurveTo(x1 + 22, uy - 8, x1 + 14, uy - 24); g.stroke(); }
        g.lineCap = 'butt';
      }
    });
  }

  function lyricUnit(g, u, c) {
    const ct = capTop(g, u.from, u.to), capOn = ct > 0;
    const neg = u.layout === 'neg';
    if (u.layout === 'plaque') {
      drawScene(g, u, c); LUM = 0.55;
      const L = lyricLayout(g, u, 960, capOn ? Math.min(690, ct - 24 - 170 - 70) : 690);
      const cw = Math.min(BW, Math.max(860, L.w + 200)), ch = L.bh + 170;
      const cy = capOn ? Math.max(GY + 40 + ch / 2, Math.min(GCY, ct - 24 - ch / 2)) : GCY;
      const x = GCX - cw / 2, y = cy - ch / 2;
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x + 6, y + 10, cw, ch); g.fillStyle = K; g.fillRect(x, y, cw, ch);
      BORDER[u.mode](g, x, y, cw, ch, RULEK, c);
      drawWords(g, u, L, GCX, cy - L.bh / 2, false, c);
    } else {
      g.fillStyle = neg ? P : K; g.fillRect(GX - 4, GY - 4, GW + 8, GH + 8); LUM = neg ? 0.85 : 0.1;
      if (u.mode === 'shout') shoutRays(g, c, neg);
      BORDER[u.mode](g, BX, BY, BW, BH, neg ? K : RULEK, c);
      const y1 = capOn ? Math.min(TY1C, ct - 30) : TY1, L = lyricLayout(g, u, TXW, y1 - TY0);
      drawWords(g, u, L, GCX, (TY0 + y1) / 2 - L.bh / 2, neg, c);
    }
  }
  // chorus energy behind shout cards: faint engraved rays that click round one notch per beat
  function shoutRays(g, c, neg) {
    const bi = Math.max(0, c.beatIdx), lb = M.lastOf(M.A.beats, c.t);
    const snap = lb >= 0 ? M.clamp((q16(c.t) - M.A.beats[lb]) / 0.12) : 1;
    g.save(); g.translate(GCX, GCY); g.rotate(((bi - 1 + snap) % 4) * Math.PI / 80);
    g.globalAlpha = neg ? 0.07 : 0.11; const R = neg ? RAYS : RAYSW;
    g.drawImage(R, -1400, -1560); g.rotate(Math.PI); g.drawImage(R, -1400, -1560);
    g.restore();
  }

  // ---------- non-lyric cards ----------
  function kickerLine(g, str, cx, y, col, size = 30) {
    size = Math.min(size, M.fit(g, str.toUpperCase(), 860, { ...font(100, 700), tracking: 0.24 }, 22, size));
    const w = M.text(g, str.toUpperCase(), cx, y, { ...font(size, 700), tracking: 0.24, align: 'center', color: col });
    g.fillStyle = col; g.fillRect(cx - w / 2 - 110, y - size * 0.32, 80, 2.5); g.fillRect(cx + w / 2 + 30, y - size * 0.32, 80, 2.5);
    diamond(g, cx - w / 2 - 120, y - size * 0.32 + 1, 7); diamond(g, cx + w / 2 + 120, y - size * 0.32 + 1, 7);
  }
  const exp = (t, at) => M.clamp((t - at) / 0.066);
  function beatAfter(t) { const b = M.A.beats; for (let i = 0; i < b.length; i++) if (b[i] >= t) return b[i]; return t; }

  function titleUnit(g, u, c) {
    const cue = u.cue, t = c.t, lt = t - u.from;
    g.fillStyle = K; g.fillRect(GX - 4, GY - 4, GW + 8, GH + 8); LUM = 0.12;
    narrBorder(g, BX, BY, BW, BH, RULEK, c);
    tenderCorners(g, c);
    const first = u.from < 0.1;
    if (cue.kicker) kickerLine(g, cue.kicker, GCX, 236, RULEK, 30);
    const words = String(cue.text || MAINTITLE).split(' ').filter(Boolean);
    // rows: a key word starts a new row once the row already holds one, so the key terms sit on their own rows
    let rows = first ? (words.length === 2 ? words : [words.join(' ')]) : (() => { const r = []; let cur = [], hasKey = false; words.forEach((w) => { if (MAXW.test(w) && hasKey) { r.push(cur.join(' ')); cur = [w]; } else cur.push(w); if (MAXW.test(w)) hasKey = true; }); if (cur.length) r.push(cur.join(' ')); return r; })();
    const TO = { ...font(100, 700), tracking: 0.04 }, cap = first ? 240 : 196;
    let size = Math.min(cap, ...rows.map((r) => M.fit(g, r, 1000, TO, 60, 200)));
    if (rows.length > 3 || size < 110) {   // long title: balanced wrap at the largest size that fits the card
      for (let s = Math.min(cap, 176); s >= 64; s -= 8) { const r = M.wrap(g, words.join(' '), 1000, { ...TO, size: s }); rows = r; size = s; if (r.length * s * 1.1 <= (cue.sub ? 470 : 560) && r.every((x) => M.measure(g, x, { ...TO, size: s }) <= 1000)) break; }
    }
    let y = 540 - (rows.length - 1) * size * 0.55 + size * 0.3;
    let wi = 0;
    rows.forEach((r) => {
      const at = first ? -1 : beatAfter(u.from + 0.15 + 0) + 0;
      const rw = M.measure(g, r, { ...font(size, 700), tracking: 0.04 });
      let x = GCX - rw / 2;
      r.split(' ').forEach((w) => {
        const tw = first ? -1 : M.A.beats[Math.max(0, M.lastOf(M.A.beats, u.from)) + 1 + wi] || at;
        const a = first ? 1 : exp(t, tw - 0.08);
        M.text(g, w, x, y, { ...font(size, 700), tracking: 0.04, color: DIMK });
        g.globalAlpha = a; M.text(g, w, x, y, { ...font(size, 700), tracking: 0.04, color: MAXW.test(w) ? ACC : P }); g.globalAlpha = 1;
        x += M.measure(g, w + ' ', { ...font(size, 700), tracking: 0.04 }); wi++;
      });
      y += size * 1.1;
    });
    if (cue.sub) {
      const at = first ? beatAfter(1.4) : u.from + 2.2;
      g.globalAlpha = exp(q16(t), at - 0.06);
      const so = font(52, 700, true), sl = M.wrap(g, cue.sub, 1040, so).slice(0, 2);
      sl.forEach((l, k) => M.text(g, l, GCX, 820 + k * 58 - (sl.length - 1) * 20, { ...so, align: 'center', color: P }));
      g.globalAlpha = 1;
    }
  }
  function tenderCorners(g, c) { g.strokeStyle = g.fillStyle = RULEK; g.globalAlpha = 0.85; vineCorner(g, BX + 44, BY + 44, 1, 1); vineCorner(g, BX + BW - 44, BY + 44, -1, 1); vineCorner(g, BX + 44, BY + BH - 44, 1, -1); vineCorner(g, BX + BW - 44, BY + BH - 44, -1, -1); g.globalAlpha = 1; }

  function factUnit(g, u, c) {
    const cue = u.cue, t = c.t;
    drawScene(g, u, c); LUM = 0.5;
    const bigO = { ...font(100, 800, false, NUM), tracking: -0.01 };
    const bs = Math.min(230, M.fit(g, cue.big, 880, bigO, 90, 240));
    const lab = M.wrap(g, cue.label, 1040, font(60, 700, true));
    const ch = 104 + 50 + bs * 0.74 + 70 + lab.length * 68 + (cue.note ? 50 : 0) + 30;
    const cw = 1200, x = GCX - cw / 2, y = GCY - ch / 2;
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x + 6, y + 10, cw, ch); g.fillStyle = K; g.fillRect(x, y, cw, ch);
    narrBorder(g, x, y, cw, ch, RULEK, c);
    let yy = y + 104;
    if (cue.kicker) kickerLine(g, cue.kicker, GCX, yy, RULEK, 34);
    yy += 50 + bs * 0.74;
    const at = beatAfter(u.from + 0.3);
    M.text(g, cue.big, GCX, yy, { ...bigO, size: bs, align: 'center', color: '#202020' });
    g.globalAlpha = exp(t, at - 0.08); M.text(g, cue.big, GCX, yy, { ...bigO, size: bs, align: 'center', color: isDate(cue.big) ? ACC : P }); g.globalAlpha = 1;
    yy += 70;
    g.globalAlpha = exp(q16(t), beatAfter(at + 0.3) - 0.06);
    lab.forEach((l) => { M.text(g, l, GCX, yy, { ...font(60, 700, true), align: 'center', color: P }); yy += 68; });
    if (cue.note) M.text(g, cue.note.toUpperCase(), GCX, yy + 4, { ...font(28, 700), tracking: 0.16, align: 'center', color: RULEK });
    g.globalAlpha = 1;
  }

  function factsUnit(g, u, c) {
    const cue = u.cue, t = c.t, i = Math.max(0, M.lastOf(cue.items, t)), it = cue.items[i];
    const neg = i % 2 === 1, fg = neg ? K : P;
    g.fillStyle = neg ? P : K; g.fillRect(GX - 4, GY - 4, GW + 8, GH + 8); LUM = neg ? 0.85 : 0.1;
    shoutRays(g, c, neg);
    shoutBorder(g, BX, BY, BW, BH, neg ? K : RULEK, c);
    if (cue.kicker) kickerLine(g, cue.kicker, GCX, 230, fg, 32);
    const bigO = { ...font(100, 800, false, NUM), tracking: -0.01 };
    const bs = Math.min(290, M.fit(g, it.big, 1000, bigO, 90, 300));
    M.text(g, it.big, GCX, 540 + bs * 0.32, { ...bigO, size: bs, align: 'center', color: fg });
    M.text(g, it.label.toUpperCase(), GCX, 540 + bs * 0.32 + 120, { ...font(58, 700), tracking: 0.14, align: 'center', color: fg });
    g.fillStyle = fg;
    cue.items.forEach((_, k) => { const dx = GCX + (k - (cue.items.length - 1) / 2) * 56; if (k <= i) diamond(g, dx, 860, 14); else { g.strokeStyle = fg; g.lineWidth = 2; g.beginPath(); g.moveTo(dx, 846); g.lineTo(dx + 10, 860); g.lineTo(dx, 874); g.lineTo(dx - 10, 860); g.closePath(); g.stroke(); } });
  }

  function ctaUnit(g, u, c) {
    const cue = u.cue, t = c.t, lt = t - u.from;
    g.fillStyle = K; g.fillRect(GX - 4, GY - 4, GW + 8, GH + 8); LUM = 0.12;
    narrBorder(g, BX, BY, BW, BH, RULEK, c); tenderCorners(g, c);
    if (cue.kicker) M.text(g, cue.kicker.toUpperCase(), GCX, 222, { ...font(30, 700), tracking: 0.16, align: 'center', color: RULEK });
    let lines = String(cue.text || MAINTITLE).split('|').map((s) => s.trim()).filter(Boolean);
    let s = Math.min(132, ...lines.map((l) => M.fit(g, l, 1040, { ...font(100, 700), tracking: 0.03 }, 60, 140)));
    if (s < 96) { s = 96; lines = lines.flatMap((l) => M.wrap(g, l, 1040, { ...font(96, 700), tracking: 0.03 })); }
    if (lines.length > 4) { s = 80; lines = M.wrap(g, lines.join(' '), 1040, { ...font(80, 700), tracking: 0.03 }); }
    // with no date or sub the title block sits in the middle of the card instead of leaving the bottom empty
    let y = cue.date || cue.sub ? 360 : 540 - (lines.length - 1) * s * 0.52 + s * 0.3;
    lines.forEach((l) => { M.text(g, l, GCX, y, { ...font(s, 700), tracking: 0.03, align: 'center', color: P }); y += s * 1.04; });
    y += 30;
    if (cue.date) {
      const at = beatAfter(u.from + 1.0);
      g.globalAlpha = exp(t, at - 0.08);
      const dO = { ...font(76, 800, false, NUM), tracking: 0.02 };
      const dw = M.text(g, cue.date, GCX, y + 40, { ...dO, align: 'center', color: ACC });
      g.fillStyle = ACC; g.fillRect(GCX - dw / 2, y + 66, dw, 4);
      g.globalAlpha = 1; y += 130;
    }
    if (cue.sub) {
      g.globalAlpha = exp(q16(t), beatAfter(u.from + 2.0) - 0.06);
      const parts = cue.sub.split(' · ');
      const rows = []; let cur = '';
      parts.flatMap((p) => M.wrap(g, p, 1000, font(40, 700, true))).forEach((p) => { const test = cur ? cur + '  ·  ' + p : p; if (M.measure(g, test, font(40, 700, true)) > 1000 && cur) { rows.push(cur); cur = p; } else cur = test; });
      if (cur) rows.push(cur);
      rows.forEach((r) => { M.text(g, r, GCX, y + 10, { ...font(40, 700, true), align: 'center', color: P }); y += 54; });
      g.globalAlpha = 1;
    }
  }

  function unitFor(cue, t) { let r = null; for (const u of U) if (u.cue === cue && u.from <= t) r = u; return r; }
  function drawUnit(g, cue, c) {
    const u = unitFor(cue, c.t); if (!u) return;
    renderUnit(g, u, c);
  }
  function renderUnit(g, u, c) {
    g.save(); inGate(g);
    if (u.kind === 'lyric') lyricUnit(g, u, c);
    else if (u.kind === 'title') titleUnit(g, u, c);
    else if (u.kind === 'fact') factUnit(g, u, c);
    else if (u.kind === 'facts') factsUnit(g, u, c);
    else if (u.kind === 'cta') ctaUnit(g, u, c);
    g.restore();
  }

  // ---------- theatre + print layers (cached) ----------
  const CURT = mk(440, H, (x, w, h) => {
    for (let px = 0; px < w; px++) {
      const f = 0.5 + 0.5 * Math.sin(px / 30 * Math.PI + M.noise(px * 0.02, 3) * 1.4);
      x.fillStyle = hexmix('#0E0607', '#341418', Math.pow(f, 1.6) * (0.55 + 0.45 * px / w));
      x.fillRect(px, 0, 1, h);
    }
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.1)'); gr.addColorStop(1, 'rgba(70,30,10,0.0)');
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    const ed = x.createLinearGradient(w - 40, 0, w, 0); ed.addColorStop(0, 'rgba(0,0,0,0)'); ed.addColorStop(1, 'rgba(0,0,0,0.6)');
    x.fillStyle = ed; x.fillRect(w - 40, 0, 40, h);
  });
  const VAL = mk(W, 70, (x, w) => {
    for (let px = 0; px < w; px += 2) { const f = 0.5 + 0.5 * Math.sin(px / 22); x.fillStyle = hexmix('#12060A', '#3C141A', f * 0.8); const d = 40 + 16 * Math.abs(Math.sin(px / 120 * Math.PI)); x.fillRect(px, 0, 2, d); }
    x.fillStyle = 'rgba(200,150,80,0.35)'; for (let px = 0; px < w; px += 120) { x.beginPath(); x.arc(px + 60, 54, 4, 0, TAU); x.fill(); }
  });
  const RIM = mk(W, H, (x) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'destination-out'; x.filter = 'blur(10px)'; x.beginPath(); x.roundRect(GX + 8, GY + 8, GW - 16, GH - 16, GR); x.fill();
  });
  const VIG = mk(GW, GH, (x) => {
    const r = x.createRadialGradient(GW / 2, GH / 2, GH * 0.35, GW / 2, GH / 2, GW * 0.66); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,0.42)');
    x.fillStyle = r; x.fillRect(0, 0, GW, GH);
  });
  const BURN = mk(GW, GH, (x) => {
    const r = M.rng(9);
    for (let i = 0; i < 70; i++) {
      const side = i % 4, u = r(); const px = side === 0 ? u * GW : side === 1 ? GW : side === 2 ? u * GW : 0, py = side === 0 ? 0 : side === 1 ? u * GH : side === 2 ? GH : u * GH;
      const rad = 60 + r() * 160, gr = x.createRadialGradient(px, py, 0, px, py, rad);
      gr.addColorStop(0, 'rgba(96,52,18,0.55)'); gr.addColorStop(1, 'rgba(96,52,18,0)'); x.fillStyle = gr; x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
  });

  function curtains(g, c) {
    const t = c.t;
    // curtains stand open from frame 0 (no opening pull, so the first card's border is whole) and close over the last 2 s
    const close = M.ease.inOutCubic(M.clamp((t - ((TL.duration || 216.8) - 2.1)) / 1.8));
    const ov = 64 + close * (GW / 2 + 40 - 64);
    const lx = GX + ov - 440, rx = GX + GW - ov, le = lx + 440;
    g.drawImage(CURT, 0, 0, le, H);
    g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(CURT, 0, 0, W - rx, H); g.restore();
    // screen spill on the inner folds + footlights
    const spill = 0.05 + 0.16 * LUM * (1 - close);
    for (const [ex, dir] of [[lx + 440, -1], [rx, 1]]) {
      const gr = g.createLinearGradient(ex, 0, ex + dir * 260, 0); gr.addColorStop(0, `rgba(235,215,180,${spill})`); gr.addColorStop(1, 'rgba(235,215,180,0)');
      g.fillStyle = gr; g.fillRect(Math.min(ex, ex + dir * 260), 0, 260, H);
    }
    const fl = g.createLinearGradient(0, H, 0, H - 300); fl.addColorStop(0, 'rgba(255,170,90,0.28)'); fl.addColorStop(1, 'rgba(255,170,90,0)');
    g.fillStyle = fl; g.fillRect(0, H - 300, le, 300); g.fillRect(rx, H - 300, W - rx, 300);
    g.drawImage(VAL, 0, 0);
  }

  function iris(g, c) {
    const u = CUR, tq = q16(c.t);
    let p = 1;
    if (u.irisIn) p = Math.min(p, M.ease.inOutSine(M.clamp((tq - u.from) / u.irisIn)));
    if (u.irisOut) p = Math.min(p, M.ease.inOutSine(M.clamp((u.to - tq - 1 / 16) / u.irisOut)));
    if (p >= 1) return;
    const R = Math.max(0, p * 880);
    g.save(); g.fillStyle = '#000'; g.beginPath(); g.rect(GX - 10, GY - 10, GW + 20, GH + 20); g.arc(GCX, GCY, R, 0, TAU, true); g.fill('evenodd');
    if (R > 2) { g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 14; g.beginPath(); g.arc(GCX, GCY, R + 4, 0, TAU); g.stroke(); }
    g.restore();
  }

  function damage(g, c, dmg) {
    const f = c.frame, t = c.t;
    // vertical scratches: lanes that persist ~0.7 s and drift, broken differently every frame
    for (let k = 0; k < 6; k++) {
      const win = Math.floor(t * 1.4 + k * 0.37);
      if (M.hash(win * 7.13 + k * 3.1) > dmg * 0.55) continue;
      const x = GX + 60 + M.hash(win * 3.3 + k * 11.7) * (GW - 120) + M.noise(t * 0.9, k) * 10;
      const r = M.rng(f * 13 + k * 101), white = k % 3 !== 2;
      g.strokeStyle = white ? `rgba(255,255,250,${0.22 + r() * 0.2})` : `rgba(10,8,6,${0.3 + r() * 0.2})`; g.lineWidth = 1 + r() * 1.3;
      g.beginPath();
      for (let y = GY; y < GY + GH;) { const L = 40 + r() * 220; if (r() < 0.7) { g.moveTo(x + r() * 1.5, y); g.lineTo(x + r() * 1.5, Math.min(GY + GH, y + L)); } y += L + r() * 60; }
      g.stroke();
    }
    // dust specks
    const r = M.rng(f * 7 + 5), n = Math.floor(dmg * 7 * r() + 1);
    for (let i = 0; i < n; i++) { const x = GX + r() * GW, y = GY + r() * GH, s = 1 + r() * 3.4; g.fillStyle = r() < 0.75 ? 'rgba(8,6,4,0.6)' : 'rgba(255,255,250,0.55)'; g.beginPath(); g.ellipse(x, y, s, s * (0.5 + r() * 0.6), r() * 3, 0, TAU); g.fill(); }
    // a hair in the gate, now and then (held a few frames)
    const hw = Math.floor(f / 5);
    if (M.hash(hw * 1.37 + 0.5) < 0.05 + dmg * 0.04) {
      const rr = M.rng(hw * 19 + 2), side = rr() < 0.5;
      const x = side ? GX + 40 + rr() * 140 : GX + GW - 40 - rr() * 140, y = GY + 60 + rr() * (GH - 200);
      g.strokeStyle = 'rgba(12,10,8,0.6)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y);
      g.bezierCurveTo(x + (rr() - 0.5) * 90, y + 40, x + (rr() - 0.5) * 120, y + 90, x + (rr() - 0.5) * 60, y + 120 + rr() * 60); g.stroke();
    }
  }

  window.STYLE = {
    name: 'silentfilm',
    fonts: ['700 100px "Cormorant Garamond"', 'italic 700 100px "Cormorant Garamond"', '600 100px "Cormorant Garamond"', '800 100px "Fraunces"'],
    bg(g, c) {
      const t = c.t, f = c.frame;
      CUR = unitAt(t); LUM = 0.2;
      WX = M.noise(t * 2.3, 3) * 0.7 + (M.hash(f * 1.71) - 0.5) * 0.5;
      WY = M.noise(t * 1.9, 7) * 0.9 + (M.hash(f * 2.37) - 0.5) * 0.6;
      if (CUR.jump && t - CUR.from < 1 / 30) WY += 12;
      if (CUR.kind === 'facts') { const it = CUR.cue.items[Math.max(0, M.lastOf(CUR.cue.items, t))]; if (t - it.t < 1 / 30 && it.t > CUR.from) WY += 12; }
      g.fillStyle = '#0B0607'; g.fillRect(0, 0, W, H);
      g.save(); gatePath(g); g.clip(); g.fillStyle = K; g.fillRect(GX, GY, GW, GH); g.restore();
      // leader before the first cue / free time between cues: hold the nearest card so no frame is an empty gate
      if (!c.cue && CUR) renderUnit(g, CUR, c);
    },
    cues: {
      title: (g, cue, c) => drawUnit(g, cue, c),
      lyric: (g, cue, c) => drawUnit(g, cue, c),
      fact: (g, cue, c) => drawUnit(g, cue, c),
      facts: (g, cue, c) => drawUnit(g, cue, c),
      cta: (g, cue, c) => drawUnit(g, cue, c),
      caption(g, cue, c) {
        if (!CAPS.includes(cue)) return;
        const { t, lt, dur } = c, tq = q16(t);
        const a = M.clamp((tq - cue.t0) / 0.125) * (1 - M.clamp((tq - (cue.t1 - 0.125)) / 0.0625));
        if (a <= 0) return;
        g.save(); inGate(g); g.globalAlpha = a;
        const C = capLay(g, cue), o = font(C.s, 700, true), w = C.w, h = C.h, x = GCX - w / 2, y = C.y;
        g.fillStyle = K; g.fillRect(x, y, w, h);
        g.strokeStyle = RULEK; g.lineWidth = 2; g.strokeRect(x + 6, y + 6, w - 12, h - 12); g.lineWidth = 1; g.strokeRect(x + 12, y + 12, w - 24, h - 24);
        g.fillStyle = RULEK; diamond(g, x + 6, y + h / 2, 9); diamond(g, x + w - 6, y + h / 2, 9);
        C.lines.forEach((l, k) => M.text(g, l, GCX, y + 18 + C.lh * k + C.s * 0.86, { ...o, align: 'center', color: P }));
        g.restore();
      },
    },
    post(g, c) {
      const T = TONE[CUR.sec] || TONE.verse, f = c.frame;
      g.save(); gatePath(g); g.clip();
      iris(g, c);
      damage(g, c, T.dmg);
      // print grade: silver -> print white / print black of this section (the sepia amount)
      g.globalCompositeOperation = 'multiply'; g.fillStyle = T.paper; g.fillRect(GX, GY, GW, GH);
      g.globalCompositeOperation = 'screen'; g.fillStyle = T.ink; g.fillRect(GX, GY, GW, GH);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 0.25 + T.dmg * 0.55; g.drawImage(BURN, GX, GY); g.globalAlpha = 1;
      g.drawImage(VIG, GX, GY);
      // flicker: density varies <= 3 % frame to frame, no flashes
      g.fillStyle = `rgba(0,0,0,${0.02 + 0.03 * M.hash(f * 0.913 + 1.7) * (0.6 + T.dmg * 0.5)})`; g.fillRect(GX, GY, GW, GH);
      g.restore();
      g.drawImage(RIM, 0, 0);
      M.grain(g, W, H, f, 0.08 + T.dmg * 0.04);
      curtains(g, c);
    },
  };
})();
