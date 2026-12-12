/* STYLE: keynote — "Launch Stage". A dark tech keynote for a typographic lyric film.
 * Ported from Lemo-Opuscar "Dark Tech Keynote" (MIT, © 2026 LemoLab): near-black stage with a radial lift,
 * hairline 48 px grid, cool neutral ladder, ONE accent (signal orange #FF7A1A = the maximalist thing:
 * hero word, caret, key numbers, the date). Light reveals (a soft band sweeps, only lit pixels turn on),
 * numbers from glyph noise (lock right-to-left on sixteenths), UI expand / CRT-off collapse transitions,
 * generated accumulation that snaps into a grid in one beat (chorus 1), an additive build (bridge),
 * put-away down to one accent tile that expands into the end card.
 * Type: Geist 700/800 (headlines, giant numbers), Geist Mono (labels, status). No grain, no neon.
 */
(function () {
  const W = 1920, H = 1080, MOD = 48, LX = 192, MAXW = W - 2 * LX;
  const P = {
    stage: '#0A0B0F', lift: '#151822', s1: '#12151C', s2: '#1A1E28', s3: '#222734',
    text: '#E8EAF0', text2: '#9097A6', label: '#5C6272', acc: '#FF7A1A', ink: '#0A0B0F',
    border: 'rgba(255,255,255,0.08)', hi: 'rgba(255,255,255,0.07)',
  };
  const D = 'Geist', MONO = 'Geist Mono';
  const HERO = M.keyTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const TAU = Math.PI * 2;
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  let BEATP = 60 / 152, SIXT = BEATP / 4;   // beat period from the track (set in build)

  // ---------- grid of tile slots (module 96 = two grid cells, aligned to the 48 px grid) ----------
  const COLS = 16, ROWS = 8, TM = 96, TS = 80, GX = LX, GY = 144;
  const SLOTS = [];
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) SLOTS.push({ r, k, x: GX + k * TM + (TM - TS) / 2, y: GY + r * TM + (TM - TS) / 2 });
  const HERO_SLOT = 3 * COLS + 7;   // the one tile left at the end

  // key times, derived from the timeline's structure and beats (on the original song these come out as
  // ring 60.79 / land 61.185 (chorus 1), put-away 84.149, bridge build 132.14 → 144.916 (chorus 2), end 201.735 / expand 203.337)
  const INF = Infinity;
  let T_RING = INF, T_LAND = INF, T_PUT = INF, T_BUILD0 = INF, T_BUILD1 = INF, T_END0 = INF, T_EXPAND = INF;
  let Z = null;   // the rest of the structure (see structure())

  function structure(M) {
    const TL = window.TIMELINE || {};
    const cues = (TL.cues || []).filter((q) => q.type !== 'caption').slice().sort((a, b) => a.t0 - b.t0);
    const DUR = TL.duration || (cues.length ? cues[cues.length - 1].t1 : 60);
    const B = M.A.beats || [], DB = M.A.downbeats || [];
    if (M.A.bpm > 30) { BEATP = 60 / M.A.bpm; SIXT = BEATP / 4; }
    const per = BEATP;
    const after = (arr, t) => {   // first beat at/after t, extrapolated past the end of the beat list
      const x = arr.find((b) => b >= t); if (x !== undefined) return x;
      if (!arr.length) return t;
      const last = arr[arr.length - 1]; return last + Math.ceil((t - last) / per) * per;
    };
    const z = { DUR, after, accum: false, grid: false, hasPut: false, hasBuild: false, tilesAtEnd: false, CH: [], A0: INF, AEND: INF, PRE0: INF, DIS1: INF, FREEZE: INF,
      TREM0: INF, PUT_DONE: INF, S0: INF, S1: INF, OUT0: INF, BR0: INF, bar: null, aCue: null, C2: null, short: false, k: 1 };
    const cta = cues.find((q) => q.type === 'cta'), CTA0 = cta ? cta.t0 : INF;
    z.CTA0 = CTA0;
    const body = cues.filter((q) => q.type !== 'cta' && q.t0 < CTA0);
    const chor = body.filter((q) => q.type === 'lyric' && q.section === 'chorus');
    let C1 = chor[0];
    if (!C1) {   // no chorus (an explainer, a talk): the main cue nearest 40 % of the film plays the chorus
      const cand = body.filter((q, i) => i > 0 && q.t0 >= 3 && q.t1 - q.t0 >= 1.5);
      cand.sort((a, b) => Math.abs(a.t0 - DUR * 0.4) - Math.abs(b.t0 - DUR * 0.4));
      C1 = cand[0];
    }
    if (C1) {
      z.grid = true;
      T_LAND = after(B, C1.t0 - 0.1);
      const prev = B.filter((b) => b < T_LAND).pop();
      T_RING = prev !== undefined && T_LAND - prev <= 0.6 ? prev : T_LAND - 0.4;
      z.CH = (chor.length ? chor : [C1]).map((q) => [after(B, q.t0 - 0.1) - 0.005, q.t1]);
      z.aCue = body.find((q) => q.t0 > 0 && q.t0 >= C1.t0 - 40 && q.t0 <= C1.t0 - 4) || null;
      if (z.aCue) {
        z.A0 = z.aCue.t0 + 0.2; z.AEND = T_RING - 2.19;
        z.accum = z.AEND - z.A0 >= 1.5;
      }
      const pre = body.find((q) => q.type === 'lyric' && q.section === 'pre' && q.t0 >= z.A0 && q.t0 < C1.t0);
      z.DIS1 = T_RING - 0.49; z.FREEZE = T_RING - 0.39; z.TREM0 = T_RING - 2.89;
      z.PRE0 = pre ? pre.t0 : Math.max(z.A0, T_RING - 11.6);
      const C2 = chor.find((q) => q.t0 > C1.t1 + 8) || null; z.C2 = C2;
      const NEXT = C2 ? C2.t0 : CTA0;
      z.hasPut = NEXT - C1.t1 >= 8;
      if (z.hasPut) {
        T_PUT = after(B, C1.t1);
        z.PUT_DONE = T_PUT + ROWS * Math.max(per, 0.4) + 0.3;
        T_BUILD1 = C2 ? after(B, C2.t0 + 0.05) : (cta ? after(B, CTA0) : INF);
        const br = body.find((q) => q.type === 'lyric' && q.section === 'bridge' && q.t0 >= z.PUT_DONE && q.t0 < T_BUILD1 && (q.lines || []).length >= 3 &&
          q.lines[2].t0 < T_BUILD1 - 2 && q.lines[1].t0 - q.t0 > 0.8);
        if (br) { z.bar = { t0: br.t0, w: br.lines[1].t0, end: br.lines[2].t0 }; T_BUILD0 = br.lines[2].t0; z.BR0 = br.t0; }
        else { T_BUILD0 = Math.max(z.PUT_DONE + 0.5, T_BUILD1 - 12.8); z.BR0 = T_BUILD0 - 3.84; }
        z.hasBuild = isFinite(T_BUILD1) && T_BUILD1 - T_BUILD0 >= 2;
        const lim = z.hasBuild ? T_BUILD0 : NEXT;
        const sc = body.find((q) => q.type === 'lyric' && q.section !== 'chorus' && q.t0 >= z.PUT_DONE - 0.5 && q.t0 < lim - 4) ||
          body.find((q) => q.t0 >= z.PUT_DONE - 0.5 && q.t0 < lim - 4);
        if (sc) { z.S0 = sc.t0; z.S1 = Math.min(sc.t1, (z.bar ? z.bar.t0 : lim) - 0.3); if (z.S1 - z.S0 < 3) z.S0 = z.S1 = INF; }
        if (z.hasBuild) {
          const out = body.find((q) => q.section === 'outro' && q.t0 >= (C2 ? C2.t1 : T_BUILD1) - 0.01);
          z.OUT0 = out ? out.t0 : (C2 ? C2.t1 : T_BUILD1 + 4);
        }
      }
      z.tilesAtEnd = z.hasBuild || !z.hasPut;
    }
    z.pk = 0.07;
    if (cta) {
      z.short = cta.t1 - cta.t0 < 8; z.k = z.short ? 0.35 : 1;
      if (z.short) { T_END0 = cta.t0 + 0.1; T_EXPAND = T_END0 + 0.35; z.pk = 0.03; }   // a short end card: put away and open fast
      else {
        T_END0 = after(B, cta.t0 + 0.1);
        const d = after(DB, T_END0 + 0.9); T_EXPAND = d - T_END0 <= 2.6 ? d : after(B, T_END0 + 0.9);
      }
    }
    // the first main cue (frame 0 must be a finished composition even when nothing starts at 0)
    z.first = cues[0] || null;
    const titles = cues.filter((q) => q.type === 'title' && q.text);
    titles.sort((a, b) => b.text.split(/\s+/).length - a.text.split(/\s+/).length);
    const facts = cues.filter((q) => q.type === 'fact' && q.big);
    z.name = (TL.title || (titles[0] && titles[0].text) || (facts.length && facts[facts.length - 1].big) || '').trim();
    const tm = titles.find((q) => q.text.trim().toLowerCase() === z.name.toLowerCase()); if (tm) z.name = tm.text.trim();   // as the title card set it
    // hold cards: when no text is on screen (before the first cue, or a long instrumental gap between cues) the video's
    // name stands as a title card, so no stretch of the film is an empty stage. Not over the grid / accumulation / build.
    const iv = [];
    for (const q of cues) {
      if (q.type === 'lyric' && (q.lines || []).length) q.lines.forEach((l, i) => {
        const f = l.words.length ? l.words[0].s : l.t0, n = q.lines[i + 1], nf = n ? (n.words[0] ? n.words[0].s : n.t0) : q.t1 + 0.3;
        iv.push([f - 0.16, Math.min(l.t1 + 0.3, nf - 0.07, q.t1)]);
      });
      else iv.push([q.t0, q.t1]);
    }
    iv.sort((a, b) => a[0] - b[0]);
    z.holds = [];
    const busyAt = (t) => z.CH.some((r) => t >= r[0] && t < r[1]) || (z.accum && t >= z.A0 && t < T_LAND + 0.5) ||
      (z.hasBuild && t >= T_BUILD0 && t < T_BUILD1);
    if (z.name && iv.length && iv[0][0] > 0.02) z.holds.push({ a: 0, b: iv[0][0], lit: true, text: z.name });
    let e = iv.length ? iv[0][1] : 0;
    for (let i = 1; i < iv.length; i++) {
      const [a, b] = iv[i];
      if (z.name && a - e >= 1.5 && !busyAt(e + 0.1) && !busyAt(a - 0.1)) {
        const nx = cues.find((q) => q.t0 >= a - 0.01 && q.t0 <= a + 0.5) || cues.find((q) => q.t0 >= e);
        const pv = cues.filter((q) => q.t1 <= e + 0.05).pop();   // right after a title: hold that title
        z.holds.push({ a: e + 0.1, b: a, lit: false, text: pv && pv.type === 'title' && pv.text ? pv.text : z.name, kicker: nx && nx.type === 'lyric' && nx.section ? nx.section : '' });
      }
      e = Math.max(e, b);
    }
    return z;
  }

  let S = null;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); }

  // a raised surface sprite at 2x (fill, 1 px border, 1 px inner top highlight)
  function surface(w, h, r, fill, draw) {
    const c = mk(w * 2, h * 2), g = c.getContext('2d'); g.scale(2, 2);
    rrect(g, 0.5, 0.5, w - 1, h - 1, r); g.fillStyle = fill; g.fill();
    g.strokeStyle = P.border; g.lineWidth = 1; g.stroke();
    g.save(); rrect(g, 0.5, 0.5, w - 1, h - 1, r); g.clip();
    g.fillStyle = P.hi; g.fillRect(r * 0.6, 1, w - r * 1.2, 1);
    if (draw) draw(g, w, h);
    g.restore();
    return { c, w, h };
  }
  const bar = (g, x, y, w, h, a) => { g.fillStyle = `rgba(255,255,255,${a})`; rrect(g, x, y, w, h, h / 2); g.fill(); };

  function build(M) {
    S = {};
    Z = structure(M);
    // static stage: base, radial lift upper centre, one large cool neutral glow off-centre, corner vignette
    const st = mk(W, H), sg = st.getContext('2d');
    sg.fillStyle = P.stage; sg.fillRect(0, 0, W, H);
    let r = sg.createRadialGradient(W * 0.5, -H * 0.1, 0, W * 0.5, -H * 0.1, H * 1.1);
    r.addColorStop(0, P.lift); r.addColorStop(1, 'rgba(21,24,34,0)'); sg.fillStyle = r; sg.fillRect(0, 0, W, H);
    r = sg.createRadialGradient(W * 0.82, H * 0.18, 0, W * 0.82, H * 0.18, W * 0.5);
    r.addColorStop(0, 'rgba(150,165,190,0.07)'); r.addColorStop(1, 'rgba(150,165,190,0)'); sg.fillStyle = r; sg.fillRect(0, 0, W, H);
    r = sg.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
    r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,0.52)'); sg.fillStyle = r; sg.fillRect(0, 0, W, H);
    // dither against banding
    const id = sg.getImageData(0, 0, W, H), rr = M.rng(31);
    for (let i = 0; i < id.data.length; i += 4) { const n = (rr() - 0.5) * 2.2; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; }
    sg.putImageData(id, 0, 0);
    S.stage = st;

    // sprites
    S.tile = surface(TS, TS, 18, P.s2, (g) => { bar(g, 18, 50, 44, 8, 0.10); bar(g, 18, 22, 22, 22, 0.07); });
    S.tileHi = surface(TS, TS, 18, '#D9DEE8');
    S.tileAcc = surface(TS, TS, 18, P.acc);
    S.slot = (() => { const c = mk(TS * 2, TS * 2), g = c.getContext('2d'); g.scale(2, 2); rrect(g, 1, 1, TS - 2, TS - 2, 18); g.strokeStyle = P.acc; g.lineWidth = 1.5; g.stroke(); return { c, w: TS, h: TS }; })();
    S.file = surface(76, 96, 9, P.s2, (g, w) => {
      g.fillStyle = P.s3; g.beginPath(); g.moveTo(w - 22, 0); g.lineTo(w, 22); g.lineTo(w - 22, 22); g.closePath(); g.fill();
      bar(g, 12, 52, 50, 6, 0.12); bar(g, 12, 64, 36, 6, 0.08); bar(g, 12, 80, 44, 5, 0.06);
    });
    S.note = surface(290, 78, 16, P.s1, (g) => {
      g.fillStyle = P.s3; g.beginPath(); g.arc(39, 39, 19, 0, TAU); g.fill();
      bar(g, 72, 24, 130, 8, 0.16); bar(g, 72, 44, 180, 7, 0.08); bar(g, 238, 24, 32, 7, 0.07);
    });
    S.win = surface(250, 168, 13, P.s1, (g, w) => {
      g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(0, 0, w, 30); g.fillStyle = P.border; g.fillRect(0, 30, w, 1);
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 1.2; rrect(g, 12, 10, 10, 10, 3); g.stroke();
      bar(g, 30, 12, 70, 6, 0.12);
      for (let i = 0; i < 4; i++) bar(g, 16, 48 + i * 28, 120 + ((i * 53) % 90), 7, 0.08);
    });
    const SPR = [S.file, S.note, S.win, S.tile];

    // generated accumulation (verse 1 + pre): 128 elements, spawning faster and faster on beat subdivisions
    const rng = M.rng(2026), E = [];
    const half = BEATP / 2;
    const B0 = Z.accum ? (M.A.beats.find((b) => b >= Z.A0) || Z.A0) : 0;
    for (let i = 0; i < (Z.accum ? SLOTS.length : 0); i++) {
      const u = Math.pow(i / SLOTS.length, 0.62);
      let s = Z.A0 + (Z.AEND - Z.A0) * u; s = B0 + Math.round((s - B0) / half) * half;
      const ty = rng() < 0.38 ? 0 : rng() < 0.5 ? 1 : rng() < 0.55 ? 2 : 3;
      const sp = SPR[ty];
      E.push({ i, ty, sp, s, x: 110 + rng() * (W - 220 - sp.w), y: 110 + rng() * (H - 220 - sp.h), rot: (rng() - 0.5) * 0.16, ph: rng() * 100 });
    }
    // assign slots by y then x so paths do not cross
    const byY = E.slice().sort((a, b) => (a.y + a.sp.h / 2) - (b.y + b.sp.h / 2));
    for (let r = 0; r < ROWS; r++) {
      const row = byY.slice(r * COLS, r * COLS + COLS).sort((a, b) => (a.x + a.sp.w / 2) - (b.x + b.sp.w / 2));
      row.forEach((e, k) => { e.slot = SLOTS[r * COLS + k]; });
    }
    for (const e of E) {
      const cx = e.x + e.sp.w / 2, cy = e.y + e.sp.h / 2;
      e.d = Math.hypot(cx - W / 2, cy - H / 2);
      e.L = T_RING + e.d / 2600;
      const dist = Math.hypot(e.slot.x + TS / 2 - cx, e.slot.y + TS / 2 - cy);
      const [tx, ty] = tremble(M, e, Z.FREEZE); e.frozen = [cx + tx, cy + ty];
      e.fd = Math.max(0.12, Math.min(T_LAND + 0.22 - e.L, 0.26 + 0.14 * Math.min(1, dist / 1200)));
    }
    for (const e of E) e.path = flightPath(e);
    S.E = E;

    // bridge additive build: one tile per beat at first, then faster; final ones land on the chorus beat
    const ord = SLOTS.map((_, i) => i), r2 = M.rng(77);
    for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(r2() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    S.build = new Array(SLOTS.length);
    const BB = M.A.beats.filter((b) => b >= T_BUILD0 && b < T_BUILD1 - 0.01);
    let n = 0;
    BB.forEach((b, j) => {
      const per = j < 8 ? 1 : j < 16 ? 2 : j < 24 ? 4 : 6;   // additive: one note per beat → subdivisions
      for (let q = 0; q < per && n < ord.length - 24; q++) S.build[ord[n++]] = b + q * BEATP / per;
    });
    while (n < ord.length) S.build[ord[n++]] = T_BUILD1 - 0.02 * (ord.length - n) / 24;
    S.buildOrd = ord;

    // verse-2 streams: one form per beat travels a lane and turns into a tile mid-frame
    S.streams = M.A.beats.filter((b) => b >= Z.S0 - 0.15 && b < Z.S1 - 0.8).map((b, j) => ({ s: b, lane: j % 3 }));
    S.captions = (window.TIMELINE.cues || []).filter((q) => q.type === 'caption');
  }

  // caption pill: long text fits down to 28 px, then takes two rows (the lyric lifts by the pill's real height)
  const CAPL = new WeakMap();
  function capLayout(g, M, cue) {
    if (CAPL.has(cue)) return CAPL.get(cue);
    const MWc = W - 2 * 96 - 98, txt = String(cue.text || '');
    const o = { size: Math.max(28, Math.min(36, M.fit(g, txt, MWc, { family: D, weight: 500, tracking: 0 }, 28, 36))), family: D, weight: 500, tracking: 0 };
    let rows = [txt];
    if (M.measure(g, txt, o) > MWc) { o.size = 32; rows = M.wrap(g, txt, MWc, o).slice(0, 2); }
    const r = { rows, o, h: rows.length > 1 ? 112 : 72 }; CAPL.set(cue, r); return r;
  }
  const captionAt = (t) => S.captions.find((q) => t >= q.t0 && t < q.t1);

  // ---------- camera (moves only the stage, never the text being read) ----------
  let CAMKEYS = null, XKEYS = null;
  const inCh = (t) => Z.CH.some((r) => t >= r[0] && t < r[1]);
  function camAt(M, t, c) {
    if (!CAMKEYS) {
      const k = [[0, 1.0]];
      if (Z.accum) {
        const a = Z.aCue.t0;
        if (a - 8.4 > 1) k.push([a - 8.4, 1.04]);
        k.push([a, 1.22]);
        const DB = M.A.downbeats.filter((d) => d > Z.A0 && d < Z.DIS1);
        DB.forEach((d, i) => k.push([d, Math.exp(Math.log(1.22) * (1 - (i + 1) / DB.length))]));   // pull-back keyed per bar, log space
      }
      k.push([T_LAND, 1.0]);
      if (Z.hasPut) k.push([T_PUT - 0.05, 1.0]);
      if (isFinite(Z.S0)) k.push([Z.S0 - 0.05, 0.94], [Z.S1, 1.0]);
      if (Z.hasBuild) { k.push([Z.BR0, 1.06], [T_BUILD1 - 0.016, 1.0]); if (Z.C2) k.push([Z.C2.t1, 0.98]); if (isFinite(Z.OUT0)) k.push([Z.OUT0, 0.84]); }
      k.push([Z.CTA0, 1.0]);
      CAMKEYS = [];
      for (const kk of k) if (isFinite(kk[0]) && (!CAMKEYS.length || kk[0] > CAMKEYS[CAMKEYS.length - 1][0] + 0.05)) CAMKEYS.push(kk);
      XKEYS = isFinite(Z.S0) ? [[0, 0], [Z.S0 - 0.05, 60], [Z.S1, 0], [isFinite(Z.OUT0) ? Z.OUT0 : Z.S1 + 51, 0]] : [[0, 0], [1, 0]];
    }
    let z = M.track(t, CAMKEYS, 1, 0.9);
    if (inCh(t)) z += 0.012 * c.down;
    // pre-chorus: a small dutch angle and a handheld wobble build (disorder), frozen before the snap
    const tw = Math.min(t, Z.FREEZE);
    const dis = Z.accum ? M.e(tw, Z.PRE0, Z.DIS1, M.ease.inOutSine) * (t < T_LAND ? 1 : 0) : 0;
    const rot = dis * (0.016 + 0.004 * M.noise(tw * 1.7, 3));
    const x = dis * 7 * M.noise(tw * 2.3, 5) + M.track(t, XKEYS, 1, 0.25) - (isFinite(Z.S0) ? 40 * M.e(t, Z.S0 - 0.05, Z.S1, M.ease.inOutSine) * (t < Z.S1 ? 1 : 0) : 0);
    const y = dis * 5 * M.noise(tw * 2.1, 9);
    return { z, rot, x, y };
  }
  function applyCam(g, cam) { g.translate(W / 2, H / 2); g.scale(cam.z, cam.z); g.rotate(cam.rot); g.translate(-W / 2 + cam.x, -H / 2 + cam.y); }

  function drawGrid(g, cam) {
    const ext = 1 / Math.min(cam.z, 1) * 0.6 + 0.1;
    const x0 = Math.floor((-W * ext) / MOD) * MOD, x1 = W * (1 + ext), y0 = Math.floor((-H * ext) / MOD) * MOD, y1 = H * (1 + ext);
    g.lineWidth = 1 / cam.z;
    for (const major of [false, true]) {
      g.beginPath();
      for (let x = x0; x <= x1; x += MOD) { if ((Math.round(x / MOD) % 4 === 0) !== major) continue; g.moveTo(x + 0.5, y0); g.lineTo(x + 0.5, y1); }
      for (let y = y0; y <= y1; y += MOD) { if ((Math.round(y / MOD) % 4 === 0) !== major) continue; g.moveTo(x0, y + 0.5); g.lineTo(x1, y + 0.5); }
      g.strokeStyle = major ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.028)'; g.stroke();
    }
  }
  const spr = (g, s, x, y, w = s.w, h = s.h) => g.drawImage(s.c, x, y, w, h);

  // ---------- accumulation → snap ----------
  function qbez(a, b, c, u) { const v = 1 - u; return [v * v * a[0] + 2 * v * u * b[0] + u * u * c[0], v * v * a[1] + 2 * v * u * b[1] + u * u * c[1]]; }
  function flightPath(e) {
    const a = e.frozen, c2 = [e.slot.x + TS / 2, e.slot.y + TS / 2];
    const dx = c2[0] - a[0], dy = c2[1] - a[1], sgn = e.ty % 2 ? 1 : -1;
    return [a, [(a[0] + c2[0]) / 2 - dy * 0.22 * sgn, (a[1] + c2[1]) / 2 + dx * 0.22 * sgn], c2];
  }
  const TRAIL = ['rgba(201,211,230,', 'rgba(214,190,160,', 'rgba(170,196,182,', 'rgba(190,190,205,'];
  function tremble(M, e, t) {
    const amp = 2.4 * M.e(t, Z.TREM0, Z.DIS1);
    const tt = Math.min(t, Z.FREEZE);   // freeze: everything stops mid-air
    return [M.noise(tt * 26 + e.ph, 1) * amp, M.noise(tt * 23 + e.ph, 2) * amp];
  }
  function drawAccum(g, M, t) {
    // ring + slot outlines lighting just behind the front
    if (t >= T_RING && t < T_LAND + 0.5) {
      const R = (t - T_RING) * 2600, a = 0.16 * (1 - M.map(t, T_LAND, T_LAND + 0.5));
      g.strokeStyle = `rgba(232,234,240,${a})`; g.lineWidth = 1.5; g.beginPath(); g.arc(W / 2, H / 2, R, 0, TAU); g.stroke();
      for (const s of SLOTS) {
        const d = Math.hypot(s.x + TS / 2 - W / 2, s.y + TS / 2 - H / 2), k = (R - d) / 200;
        if (k > 0 && k < 1.6) { g.globalAlpha = 0.55 * Math.sin(Math.min(1, k) * Math.PI / 2) * (1 - M.map(k, 0.8, 1.6)); spr(g, S.slot, s.x, s.y); }
      }
      g.globalAlpha = 1;
    }
    for (const e of S.E) {
      if (t < e.s) continue;
      const lt = t - e.s, sp = e.sp;
      if (t < e.L) {
        // spawn motions, one per type: file drop+bounce, note slide from right, window pop, tile drop
        let dx = 0, dy = 0, sc = 1, a = 1;
        if (e.ty === 0 || e.ty === 3) { const p = M.e(lt, 0, 0.22, M.ease.outBack); dy = -34 * (1 - p); a = cl(lt / 0.06); }
        else if (e.ty === 1) { const p = M.e(lt, 0, 0.24, M.ease.outBack); dx = 90 * (1 - p); a = cl(lt / 0.08); }
        else { const p = M.e(lt, 0, 0.22, M.ease.outBack); sc = 0.94 + 0.06 * p; a = cl(lt / 0.06); }
        const [tx, ty] = tremble(M, e, t);
        g.save(); g.globalAlpha = a; g.translate(e.x + sp.w / 2 + dx + tx, e.y + sp.h / 2 + dy + ty); g.rotate(e.rot); g.scale(sc, sc);
        spr(g, sp, -sp.w / 2, -sp.h / 2); g.restore();
        continue;
      }
      // flight
      const lin = cl((t - e.L) / e.fd);
      if (lin < 1) {
        const P3 = e.path;
        g.lineCap = 'round'; g.lineWidth = 3;
        for (let k = 0; k < 9; k++) {
          const u0 = M.ease.outBack(cl(lin - (k + 1) * 0.045)), u1 = M.ease.outBack(cl(lin - k * 0.045));
          if (u1 <= 0) break;
          const p0 = qbez(...P3, u0), p1 = qbez(...P3, u1);
          g.strokeStyle = TRAIL[e.ty] + (0.34 * (1 - k / 9)) + ')';
          g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
        }
      }
      const u = M.ease.outBack(lin), p = qbez(...e.path, u), m = cl(lin / 0.33);
      g.save(); g.translate(p[0], p[1]); g.rotate(e.rot * (1 - m));
      if (m < 1) { g.globalAlpha = 1 - m; const s = lerp(1, TS / Math.max(sp.w, sp.h), m); g.scale(s, s); spr(g, sp, -sp.w / 2, -sp.h / 2); }
      g.restore();
      if (m > 0) { g.save(); g.globalAlpha = m; g.translate(p[0], p[1]); const s = lerp(0.6, 1, m); g.scale(s, s); spr(g, S.tile, -TS / 2, -TS / 2); g.restore(); }
    }
  }

  // ---------- tile grid states ----------
  function tileLight(M, c, t, s, idx) {
    let l = 0;
    if (inCh(t)) {
      const DB = M.A.downbeats, i = M.lastOf(DB, t);
      if (i >= 0) {
        const lt = t - DB[i], dir = i % 2 ? -1 : 1;
        const span = COLS * TM + 900, fx = dir > 0 ? GX - 450 + lt / 0.9 * span : GX + COLS * TM + 450 - lt / 0.9 * span;
        const dx = (s.x + TS / 2 - fx) * dir;   // behind the front (dx<0) is lit, a soft glint rides it
        l = 0.2 * Math.exp(-((dx + 60) * (dx + 60)) / (2 * 140 * 140)) + (dx < 0 ? 0.035 * Math.exp(dx / 600) : 0);
      }
    } else if (t >= Z.OUT0 && t < T_END0) {
      const bi = c.beatIdx, row = ((bi % ROWS) + ROWS) % ROWS;
      if (s.r === row) l = 0.13 * c.beat;
    }
    return l;
  }
  function drawTiles(g, M, c, t) {
    for (let i = 0; i < SLOTS.length; i++) {
      const s = SLOTS[i];
      let sx = 1, sy = 1, dy = 0, a = 1;
      if (t >= T_LAND + 0.22 && t < (Z.hasPut ? Z.PUT_DONE : T_END0)) {
        // chorus 1 grid; then the call puts it away one row per beat (CRT-off squash)
        if (!Z.accum) a = cl((t - T_LAND - 0.22) / 0.05);
        if (!Z.hasPut) { /* no room to put it away: the grid stays until the end card puts it away */ }
        else {
        const rb = M.A.beats.find((b) => b >= T_PUT) || T_PUT;
        const k = M.A.beats.indexOf(rb), tr = M.A.beats[k + s.r] || rb + s.r * 0.4;
        const u = M.map(t, tr, tr + 0.2);
        if (u >= 1) continue;
        sy = 1 - 0.97 * M.ease.inExpo(cl(u / 0.65)); sx = 1 - M.ease.inExpo(cl((u - 0.65) / 0.35));
        }
      } else if (Z.hasBuild && t >= T_BUILD0 && t < T_END0) {
        const st = S.build[i]; if (t < st) continue;
        const p = M.e(t - st, 0, 0.22, M.ease.outBack); dy = -34 * (1 - p); a = cl((t - st) / 0.05);
      } else if (Z.tilesAtEnd && t >= T_END0 && t < T_EXPAND + 0.05) {
        if (i !== HERO_SLOT) {
          const d = Math.hypot(s.k - 7, (s.r - 3) * 1.6), tr = T_END0 + (9 - Math.min(9, d)) * Z.pk;
          const u = M.map(t, tr, tr + Z.pk * 2.86); if (u >= 1) continue;
          sy = 1 - 0.97 * M.ease.inExpo(cl(u / 0.65)); sx = 1 - M.ease.inExpo(cl((u - 0.65) / 0.35));
        } else continue;   // the hero tile is drawn by the CTA
      } else continue;
      const cx = s.x + TS / 2, cy = s.y + TS / 2 + dy;
      g.save(); g.globalAlpha = a; g.translate(cx, cy); g.scale(sx, sy);
      spr(g, S.tile, -TS / 2, -TS / 2);
      const l = tileLight(M, c, t, s, i);
      if (l > 0.004) { g.globalAlpha = a * l; spr(g, S.tileHi, -TS / 2, -TS / 2); }
      g.restore();
    }
  }

  // ---------- verse-2 streams: forms into flight ----------
  function drawStreams(g, M, t) {
    if (!(t >= Z.S0 - 0.25 && t <= Z.S1 + 3.9)) return;
    const laneY = [300, 560, 820], TR = 3.4;
    const pos = (lane, u) => { const x = -160 + u * (W + 320); return [x, laneY[lane] + 46 * Math.sin(x / 520 + lane * 1.7) - 40 * Math.sin(u * Math.PI) * (lane - 1)]; };
    const fade = 1 - M.map(t, Z.S1 - 0.4, Z.S1 + 0.2);
    for (const e of S.streams) {
      const lt = t - e.s; if (lt < 0 || lt > TR) continue;
      const u = lt / TR, p = pos(e.lane, u);
      g.lineCap = 'round'; g.lineWidth = 3;
      for (let k = 0; k < 9; k++) {
        const ua = Math.max(0, u - (k + 1) * 0.012), ub = Math.max(0, u - k * 0.012);
        const a0 = pos(e.lane, ua), a1 = pos(e.lane, ub);
        g.strokeStyle = TRAIL[e.lane] + (0.26 * (1 - k / 9) * fade) + ')';
        g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.stroke();
      }
      const m = M.smooth(M.map(u, 0.42, 0.58));
      g.save(); g.translate(p[0], p[1]); g.globalAlpha = (1 - m) * fade; spr(g, S.file, -38, -48);
      g.globalAlpha = m * fade; spr(g, S.tile, -TS / 2, -TS / 2); g.restore();
    }
  }

  // ---------- text helpers ----------
  // light-sweep fill: lit behind the front (soft edge S px), a glint (≤20 %) riding the front, unlit at `dim`
  function sweepFill(g, x0, x1, fx, base, Ssoft = 140, dim = 0.08) {
    if (fx >= x1 + Ssoft) return base;
    const [r, gg, b] = rgb(base), gr = g.createLinearGradient(x0, 0, x1, 0), N = 18;
    for (let i = 0; i <= N; i++) {
      const x = lerp(x0, x1, i / N), d = fx - x;   // d>0 lit
      const lit = cl(d / Ssoft), glint = 0.2 * Math.exp(-((d - Ssoft * 0.35) ** 2) / (2 * (Ssoft * 0.35) ** 2)) * (d > -10 ? 1 : 0);
      const a = dim + (1 - dim) * lit;
      gr.addColorStop(i / N, `rgba(${Math.round(lerp(r, 255, glint))},${Math.round(lerp(gg, 255, glint))},${Math.round(lerp(b, 255, glint))},${Math.min(1, a + glint * 0.6)})`);
    }
    return gr;
  }
  function crt(g, cx, cy, u) {   // CRT-off squash for exits; returns false when gone
    if (u >= 1) return false;
    if (u <= 0) return true;
    const sy = 1 - 0.985 * M.ease.inExpo(cl(u / 0.62)), sx = 1 - M.ease.inExpo(cl((u - 0.62) / 0.38));
    g.translate(cx, cy); g.scale(Math.max(0.001, sx), Math.max(0.001, sy)); g.translate(-cx, -cy);
    return true;
  }
  const label = (g, str, x, y, o = {}) => M.text(g, str.toUpperCase(), x, y, { size: o.size || 24, family: MONO, weight: o.weight || 500, tracking: o.tr ?? 0.16, color: o.color || P.text2, align: o.align });
  const glyph = (g, x, y, s = 14, col = 'rgba(232,234,240,0.5)') => { g.strokeStyle = col; g.lineWidth = 1.5; rrect(g, x, y - s, s, s, 3); g.stroke(); };

  // numbers from glyph noise: glyphs cycle, then lock right-to-left one per step with a small drop
  const DIG = '0123456789', LET = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  function scramble(g, M, str, x, y, o, lt, t, step, startDelay = 0) {
    const n = str.length, pre = [];
    for (let i = 0; i <= n; i++) pre.push(M.measure(g, str.slice(0, i), o));
    const alnum = []; for (let i = 0; i < n; i++) if (/[A-Z0-9]/i.test(str[i])) alnum.push(i);
    const lockAt = {}; alnum.slice().reverse().forEach((i, r) => { lockAt[i] = startDelay + 0.12 + r * step; });
    let done = true;
    for (let i = 0; i < n; i++) {
      const ch = str[i], cx = x + pre[i], cw = pre[i + 1] - pre[i];
      if (lt < startDelay) { done = false; continue; }
      if (!(i in lockAt)) { M.text(g, ch, cx, y, { ...o, tracking: 0 }); continue; }
      const la = lockAt[i];
      if (lt < la) {
        done = false;
        const set = /[0-9]/.test(ch) ? DIG : LET, f = Math.floor(t * 24);
        const gch = set[Math.floor(M.hash(f * 7.13 + i * 3.7) * set.length)];
        const gw = M.measure(g, gch, { ...o, tracking: 0 });
        g.save(); g.globalAlpha *= 0.55;
        for (let k = -1; k <= 1; k++) { g.globalAlpha = (k ? 0.16 : 0.55); M.text(g, gch, cx + cw / 2 - gw / 2, y + k * o.size * 0.09, { ...o, tracking: 0, color: P.text2 }); }
        g.restore();
      } else {
        const p = M.e(lt - la, 0, 0.18, M.ease.outBack);
        M.text(g, ch, cx, y - o.size * 0.07 * (1 - p), { ...o, tracking: 0 });
      }
    }
    return { done, end: startDelay + 0.12 + (alnum.length - 1) * step };
  }

  function drawPanel(g, x, y, w, h, title, extra) {
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 60; g.shadowOffsetY = 24;
    rrect(g, x, y, w, h, 18); g.fillStyle = P.s1; g.fill();
    g.restore();
    rrect(g, x + 0.5, y + 0.5, w - 1, h - 1, 18); g.strokeStyle = P.border; g.lineWidth = 1; g.stroke();
    g.fillStyle = P.hi; g.fillRect(x + 14, y + 1, w - 28, 1);
    if (h > 60) {
      g.fillStyle = 'rgba(255,255,255,0.025)'; g.fillRect(x + 1, y + 1, w - 2, 59);
      g.fillStyle = P.border; g.fillRect(x, y + 60, w, 1);
      glyph(g, x + 28, y + 38);
      if (title) label(g, title, x + 58, y + 39, { size: 24 });
      if (extra) extra();
    }
  }
  // UI expand: a hairline grows from the centre, then the surface opens vertically with a small overshoot
  function expand(g, M, lt, cx, cy, w, h) {
    const a = M.e(lt, 0, 0.13, M.ease.outCubic), b = M.e(lt, 0.09, 0.36, M.ease.outBack);
    const ww = w * a, hh = Math.max(2, h * b);
    return { x: cx - ww / 2, y: cy - hh / 2, w: ww, h: hh, open: b > 0.98 && a > 0.99, a, b };
  }

  // end-card layout from what the cue actually has: title lines (wrapped when long), optional date pill, optional sub;
  // an empty cue falls back to the video's own name, so the card is never an empty box
  const CTAL = new WeakMap();
  function ctaLayout(g, M, cue) {
    if (CTAL.has(cue)) return CTAL.get(cue);
    const o = { family: D, weight: 800, tracking: -0.04 }, MW = 1632 - 180;
    let text = (cue.text || '').trim();
    if (!text && !cue.date && !cue.sub) text = Z.name;
    let lines = text ? text.split('|').map((s) => s.trim()).filter(Boolean) : [];
    if (lines.some((l) => M.measure(g, l, { ...o, size: 90 }) > MW)) lines = lines.flatMap((l) => M.wrap(g, l, MW, { ...o, size: 90 }));
    while (lines.length > 4) { const a = lines.pop(); lines[lines.length - 1] += ' ' + a; }
    let size = lines.length ? Math.min(150, ...lines.map((l) => M.fit(g, l, MW, o, 72, 150))) : 0;
    if (lines.length > 2) size = Math.min(size, 110);
    const so = { size: 36, family: D, weight: 500 }, sub = (cue.sub || '').trim();
    let ls = [];
    if (sub) {
      ls = [sub];
      if (M.measure(g, sub, so) > MW) {
        const parts = sub.split(' · ');
        let best = 1e9; for (let k = 1; k < parts.length; k++) { const A = parts.slice(0, k).join(' · '), B = parts.slice(k).join(' · '), m = Math.max(M.measure(g, A, so), M.measure(g, B, so)); if (m < best) { best = m; ls = [A, B]; } }
        if (ls.some((l) => M.measure(g, l, so) > MW)) ls = M.wrap(g, sub, MW, so).slice(0, 4);
      }
    }
    const date = (cue.date || '').trim();
    const dob = { size: 48, family: D, weight: 700, tracking: 0.01 };
    const cw = Math.max(0, ...lines.map((l) => M.measure(g, l, { ...o, size })), date ? M.measure(g, date, dob) + 80 : 0, ...ls.map((l) => M.measure(g, l, so)));
    const pw = sub ? 1632 : Math.min(1632, Math.max(980, cw + 180));
    const ph = 60 + 64 + lines.length * size * 0.98 + (date ? 40 + 84 : 0) + (ls.length ? 40 + ls.length * 50 : 0) + 60;
    const r = { lines, size, o, pw, ph, ls, so, date };
    CTAL.set(cue, r); return r;
  }

  // hold card: the video's name as a title card (same type and sweep as the title cue); lit at once on frame 0
  const HOLDL = {};
  function drawHold(g, M, t, hd) {
    const o = { family: D, weight: 800, tracking: -0.04 };
    const name = hd.text || Z.name;
    let L0 = HOLDL[name];
    if (!L0) {
      let size = Math.min(230, M.fit(g, name, MAXW, o, 100, 230)), lines = [name];
      if (M.measure(g, name, { ...o, size }) > MAXW + 1) {
        for (const s2 of [150, 136, 124, 112, 100, 92, 84]) { size = s2; lines = M.wrap(g, name, MAXW, { ...o, size: s2 }); if (lines.length <= 3) break; }
        size = Math.min(size, ...lines.map((l) => M.fit(g, l, MAXW, o, 72, size)));
      }
      L0 = HOLDL[name] = { size, lines };
    }
    const { size, lines } = L0, L = hd.lit ? 99 : t - hd.a;
    const lh = size * 0.98, cy = H * 0.47;
    let y = cy - lines.length * lh / 2 + size * 0.74;
    g.save();
    if (!crt(g, W / 2, cy, M.map(t, hd.b - 0.22, hd.b - 0.02))) { g.restore(); return; }
    if (hd.kicker) {
      const a = M.e(L, 0.0, 0.16); g.globalAlpha = a;
      glyph(g, LX, y - size * 0.8 - 42 + (1 - a) * 12, 16, P.text2);
      label(g, hd.kicker, LX + 30, y - size * 0.8 - 42 + (1 - a) * 12, { size: 26 });
      g.globalAlpha = 1;
    }
    lines.forEach((ln, i) => {
      const lw = M.measure(g, ln, { ...o, size }), fx = LX - 200 + M.e(L, 0.08 + i * 0.2, 1.25 + i * 0.2, M.ease.inOutCubic) * (lw + 700);
      let x = LX;
      ln.split(' ').forEach((w) => {
        const ww = M.measure(g, w, { ...o, size });
        M.text(g, w, x, y, { ...o, size, color: sweepFill(g, x, x + ww, fx, HERO.test(w) ? P.acc : P.text, 420, 0.06) });
        x += ww + M.measure(g, ' ', { ...o, size });
      });
      y += lh;
    });
    g.restore();
  }

  function sectionOf(c) { const q = c.cue; if (!q) return 'intro'; return q.section || q.type; }

  window.STYLE = {
    name: 'keynote',
    fonts: [`700 100px "${D}"`, `800 100px "${D}"`, `600 40px "${D}"`, `500 40px "${D}"`, `500 24px "${MONO}"`, `600 24px "${MONO}"`],

    bg(g, c) {
      const { M, t } = c; if (!S) build(M);
      g.drawImage(S.stage, 0, 0);
      const cam = camAt(M, t, c);
      g.save(); applyCam(g, cam);
      drawGrid(g, cam);
      if (Z.accum && t >= Z.A0 - 0.1 && t < T_LAND + 0.3) drawAccum(g, M, t);
      drawTiles(g, M, c, t);
      drawStreams(g, M, t);
      g.restore();
      // a soft dark bed behind the type zone keeps text contrast over busy UI
      const bed = g.createLinearGradient(0, 0, W, 0);
      bed.addColorStop(0, 'rgba(10,11,15,0.55)'); bed.addColorStop(0.75, 'rgba(10,11,15,0.25)'); bed.addColorStop(1, 'rgba(10,11,15,0.05)');
      const busy = (Z.accum && t > Z.A0 && t < T_LAND + 0.415) || (t > T_LAND - 0.085 && t < (Z.hasPut ? T_PUT + 3.85 : Z.CTA0)) ||
        (Z.hasBuild && t > T_BUILD0 - 0.14 && t < Z.CTA0) || (t > Z.S0 - 0.25 && t < Z.S1 + 0.2);
      if (busy) { g.fillStyle = bed; g.fillRect(0, 0, W, H); }
      for (const hd of Z.holds) if (t >= hd.a && t < hd.b) drawHold(g, M, t, hd);
    },

    cues: {
      title(g, cue, c) {
        const { M, lt, dur, t } = c;
        const o = { family: D, weight: 800, tracking: -0.04 };
        const words = cue.text.split(' ');
        let lines = [cue.text];
        if (M.measure(g, cue.text, { ...o, size: 200 }) > MAXW) {
          let best = 1, bd = 1e9;
          for (let k = 1; k < words.length; k++) { const a = M.measure(g, words.slice(0, k).join(' '), { ...o, size: 100 }), b = M.measure(g, words.slice(k).join(' '), { ...o, size: 100 }); if (Math.abs(a - b) < bd) { bd = Math.abs(a - b); best = k; } }
          lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
        }
        let size = Math.min(230, ...lines.map((l) => M.fit(g, l, MAXW, o, 100, 230)));
        if (size <= 100 && lines.some((l) => M.measure(g, l, { ...o, size }) > MAXW + 1)) {   // very long title: wrap to 3–4 rows at a readable size
          for (const s2 of [150, 136, 124, 112, 100, 92, 84]) { size = s2; lines = M.wrap(g, cue.text, MAXW, { ...o, size: s2 }); if (lines.length <= 3) break; }
          size = Math.min(size, ...lines.map((l) => M.fit(g, l, MAXW, o, 72, size)));
        }
        // a title that opens the film is already finished on frame 0 (every row lit, the sub in)
        const lead = cue.t0 === 0 ? Math.max(0.95 + (lines.length - 1) * 0.2, cue.sub ? 1.5 : 0) : 0, L = lt + lead;
        const lh = size * 0.98, blockH = lines.length * lh, cy = H * 0.47;
        let y = cy - blockH / 2 + size * 0.74;
        const out = M.map(lt, dur - 0.24, dur);
        g.save();
        if (!crt(g, W / 2, cy, out)) { g.restore(); return; }
        if (cue.kicker) {
          const a = M.e(L, 0.0, 0.16); g.globalAlpha = a;
          glyph(g, LX, y - size * 0.8 - 42 + (1 - a) * 12, 16, P.text2);
          label(g, cue.kicker, LX + 30, y - size * 0.8 - 42 + (1 - a) * 12, { size: 26 });
          g.globalAlpha = 1;
        }
        let lastX = LX, lastY = y;
        lines.forEach((ln, i) => {
          const lw = M.measure(g, ln, { ...o, size });
          const fx = LX - 200 + M.e(L, 0.08 + i * 0.2, 1.25 + i * 0.2, M.ease.inOutCubic) * (lw + 700);
          let x = LX;
          ln.split(' ').forEach((w) => {
            const ww = M.measure(g, w, { ...o, size });
            M.text(g, w, x, y, { ...o, size, color: sweepFill(g, x, x + ww, fx, HERO.test(w) ? P.acc : P.text, 420, 0.06) });
            x += ww + M.measure(g, ' ', { ...o, size });
            lastX = x; lastY = y;
          });
          y += lh;
        });
        if (cue.sub) {
          const a = M.e(L, 1.3, 1.46, M.ease.outCubic); g.globalAlpha = a;
          const so = { size: 40, family: D, weight: 500, color: P.text2 };
          M.wrap(g, cue.sub, MAXW, so).slice(0, 3).forEach((sl, k) => M.text(g, sl, LX, y - lh + size * 0.26 + 64 + k * 52 + (1 - a) * 12, so));
          g.globalAlpha = 1;
        }
        g.restore();
      },

      lyric(g, cue, c) {
        const { M, t } = c;
        const hero = !!cue.hero, cap = captionAt(t);
        for (let li = 0; li < cue.lines.length; li++) {
          const line = cue.lines[li], next = cue.lines[li + 1];
          const first = line.words.length ? line.words[0].s : line.t0;
          const nextFirst = next ? (next.words[0] ? next.words[0].s : next.t0) : cue.t1 + 0.3;
          const exitEnd = Math.min(line.t1 + 0.3, nextFirst - 0.07, cue.t1), exitStart = exitEnd - 0.2;
          if (t < first - 0.16 || t >= exitEnd) continue;
          const o = { family: D, weight: 700, tracking: -0.035 };
          let size, lay;
          for (const s of (hero ? [230, 210, 190, 172, 156, 140, 126] : [168, 152, 138, 126, 116])) {
            size = s; lay = M.layoutWords(g, line.words, { ...o, size: s, maxW: MAXW, lineH: 1.0 });
            if (lay.rows <= 2) break;
          }
          const lh = size * 1.0, blockH = lay.rows * lh;
          let cy = H * 0.5;
          if (cap) cy = Math.min(cy, H - 96 - capLayout(g, M, cap).h - 70 - blockH / 2);
          const y0 = cy - blockH / 2 + size * 0.74;
          g.save();
          if (!crt(g, W / 2, cy, M.map(t, exitStart, exitEnd))) { g.restore(); continue; }
          // status label
          const la = M.e(t, first - 0.16, first);
          g.globalAlpha = la;
          const sec = (cue.section || 'verse');
          label(g, `${sec}  ${String(li + 1).padStart(2, '0')}/${String(cue.lines.length).padStart(2, '0')}`, LX, y0 - size * 0.78 - 34, { size: 24 });
          g.globalAlpha = 1;
          let caret = null, lastS = -1;
          for (const w of lay) {
            const x = LX + w.x, y = y0 + w.y;
            const wl = t - (w.s - 0.06);
            const p = M.e(wl, 0, 0.2, M.ease.outCubic), rise = M.e(wl, 0, 0.22, M.ease.outBack);
            const fx = x - 60 + p * (w.width + 260);
            const col = HERO.test(w.w) ? P.acc : P.text;
            M.text(g, w.w, x, y + (wl > 0 ? (1 - rise) * size * 0.08 : 0), { ...o, size, color: wl > 0 ? sweepFill(g, x, x + w.width, fx, col, 120, 0.07) : 'rgba(232,234,240,0.07)' });
            if (wl >= 0) { caret = { x: x + w.width + size * 0.07, y }; lastS = w.s; }
          }
          // the caret: the one living element, solid while words land, blinks on the beat when idle
          if (caret) {
            const idle = t - lastS > 0.35, bi = c.beatIdx, ph = bi >= 0 ? (t - M.A.beats[bi]) / BEATP : 0;
            if (!idle || ph < 0.5) { g.fillStyle = P.acc; g.fillRect(caret.x, caret.y - size * 0.74, Math.max(6, size * 0.05), size * 0.86); }
          }
          g.restore();
        }
      },

      fact(g, cue, c) {
        const { M, lt, dur, t } = c;
        const o = { family: D, weight: 800, tracking: -0.045 };
        const big = String(cue.big || '');
        let size = Math.min(320, M.fit(g, big, 1632 - 160, o, 110, 320));
        if (size <= 110 && M.measure(g, big, { ...o, size }) > 1632 - 160 + 1) size = M.fit(g, big, 1632 - 160, o, 72, 110);   // a long value: smaller, never clipped
        const lo = { size: 56, family: D, weight: 600, tracking: -0.01 };
        const bw = M.measure(g, big, { ...o, size });
        const lab = String(cue.label || '').trim();
        let lines = lab ? M.wrap(g, lab, Math.min(1632 - 160, Math.max(bw, 1300)), lo) : [];
        if (lines.length > 3) { lines = lines.slice(0, 3); }
        if (lines.length === 2) { const ws = lab.split(' '); let best = 1e9; for (let k = 1; k < ws.length; k++) { const A = ws.slice(0, k).join(' '), B = ws.slice(k).join(' '), m = Math.max(M.measure(g, A, lo), M.measure(g, B, lo)); if (m < best) { best = m; lines = [A, B]; } } }
        const cw = Math.max(bw, ...lines.map((l) => M.measure(g, l, lo)), cue.note ? M.measure(g, cue.note.toUpperCase(), { size: 26, family: MONO, weight: 500, tracking: 0.16 }) : 0);
        const pw = Math.min(1632, Math.max(980, cw + 170)), px = (W - pw) / 2;
        const ph = 60 + 70 + size * 0.74 + (lines.length ? 70 + lines.length * 66 : 40) + (cue.note ? 56 : 0) + 64;
        const cy = H * 0.5;
        const out = M.map(lt, dur - 0.24, dur);
        g.save();
        if (!crt(g, W / 2, cy, out)) { g.restore(); return; }
        const ex = expand(g, M, lt, W / 2, cy, pw, ph);
        if (!ex.open) { drawPanel(g, ex.x, ex.y, ex.w, ex.h, null); g.restore(); return; }
        const y = cy - ph / 2;
        drawPanel(g, px, y, pw, ph, cue.kicker);
        g.save(); rrect(g, px, y, pw, ph, 18); g.clip();
        const by = y + 60 + 70 + size * 0.74;
        const sc = scramble(g, M, big, px + 80, by, { ...o, size, color: P.acc }, lt - 0.36, t, Math.min(SIXT, 0.55 / Math.max(1, big.replace(/[^A-Z0-9]/gi, '').length)));
        const lt0 = Math.min(sc.end + 0.05, 0.45), la = M.e(lt - 0.36, lt0, lt0 + 0.16, M.ease.outCubic);
        g.globalAlpha = la;
        lines.forEach((l, i) => M.text(g, l, px + 80, by + 92 + i * 66 + (1 - la) * 12, { ...lo, color: P.text }));
        if (cue.note) label(g, cue.note, px + 80, by + (lines.length ? 92 + lines.length * 66 + 32 : 70), { size: 26 });
        g.restore();
        g.restore();
      },

      facts(g, cue, c) {
        const { M, lt, dur, t } = c;
        const o = { family: D, weight: 800, tracking: -0.045 };
        const pw = 1632, px = (W - pw) / 2;
        let size = Math.min(260, ...cue.items.map((it) => M.fit(g, String(it.big || ''), pw - 160, o, 110, 260)));
        if (size <= 110 && cue.items.some((it) => M.measure(g, String(it.big || ''), { ...o, size }) > pw - 160 + 1)) size = Math.min(110, ...cue.items.map((it) => M.fit(g, String(it.big || ''), pw - 160, o, 72, 110)));
        const flo = { size: 54, family: D, weight: 600, tracking: -0.01 };
        const labs = cue.items.map((it) => (it.label ? M.wrap(g, String(it.label), pw - 160, flo).slice(0, 2) : []));
        const nl = Math.max(1, ...labs.map((l) => l.length));
        const ph = 60 + 70 + size * 0.74 + 70 + 60 + 60 + (nl - 1) * 62, cy = H * 0.5, y = cy - ph / 2;
        const i = Math.max(0, M.lastOf(cue.items, t)), it = cue.items[i], ilt = t - it.t;
        g.save();
        if (!crt(g, W / 2, cy, M.map(lt, dur - 0.22, dur))) { g.restore(); return; }
        const ex = expand(g, M, lt + 0.12, W / 2, cy, pw, ph);
        if (!ex.open) { drawPanel(g, ex.x, ex.y, ex.w, ex.h, null); g.restore(); return; }
        drawPanel(g, px, y, pw, ph, cue.kicker, () => {
          cue.items.forEach((_, k) => { g.fillStyle = k === i ? P.text : k < i ? 'rgba(232,234,240,0.38)' : 'rgba(255,255,255,0.10)'; rrect(g, px + pw - 40 - (cue.items.length - k) * 52, y + 26, 40, 8, 4); g.fill(); });
        });
        g.save(); rrect(g, px, y, pw, ph, 18); g.clip();
        const by = y + 60 + 70 + size * 0.74;
        const step = Math.min(SIXT / 2, 0.12 / Math.max(1, String(it.big || '').replace(/[^A-Z0-9]/gi, '').length));
        const slot = (cue.items[i + 1] ? cue.items[i + 1].t : cue.t1) - it.t;
        // a short slot (rapid facts) skips the glyph noise: the real value drops in at once and reads for the whole slot
        const sc = slot < 1 ? scramble(g, M, String(it.big || ''), px + 80, by, { ...o, size, color: P.acc }, ilt + 0.12, t, 0)
          : scramble(g, M, String(it.big || ''), px + 80, by, { ...o, size, color: P.acc }, ilt + (i === 0 ? -0.1 : 0.08), t, step);
        const la = M.e(ilt, 0.05, 0.2, M.ease.outCubic);
        g.globalAlpha = la;
        labs[i].forEach((l, k) => M.text(g, l, px + 80, by + 96 + k * 62 + (1 - la) * 10, { ...flo, color: P.text }));
        g.restore();
        g.restore();
      },

      caption(g, cue, c) {
        const { M, lt, dur } = c;
        const a = M.e(lt, 0, 0.16, M.ease.outCubic) * (1 - M.e(lt, dur - 0.12, dur, M.ease.inCubic));
        if (a <= 0.001) return;
        const { rows, o, h } = capLayout(g, M, cue);
        const tw = Math.max(...rows.map((r) => M.measure(g, r, o))), w = tw + 36 + 26 + 36;
        const x = W / 2 - w / 2, y = H - 96 - h + (1 - a) * 12;
        g.save(); g.globalAlpha = a;
        g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 30; g.shadowOffsetY = 10;
        rrect(g, x, y, w, h, h / 2); g.fillStyle = 'rgba(16,18,24,0.9)'; g.fill();
        g.shadowColor = 'transparent';
        rrect(g, x + 0.5, y + 0.5, w - 1, h - 1, h / 2); g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 1; g.stroke();
        g.fillStyle = P.acc; g.beginPath(); g.arc(x + 36 + 5, y + h / 2, 5 + 1.5 * c.beat, 0, TAU); g.fill();
        rows.forEach((r, k) => M.text(g, r, x + 36 + 26, y + h / 2 + 13 + (k - (rows.length - 1) / 2) * 42, { ...o, color: P.text }));
        g.restore();
      },

      cta(g, cue, c) {
        const { M, lt, t } = c;
        const hs = SLOTS[HERO_SLOT], cam = camAt(M, t, c);
        // phase 1: the last tile left lights in the accent (drawn in camera space so it stays registered)
        if (t < T_EXPAND) {
          g.save(); applyCam(g, cam);
          const p = M.e(t, T_END0, T_END0 + 0.25, M.ease.outCubic);
          spr(g, S.tile, hs.x, hs.y); g.globalAlpha = p; spr(g, S.tileAcc, hs.x, hs.y);
          g.restore();
          return;
        }
        // phase 2: the tile expands into the end card (UI expand), content lit by a sweep
        const lay = ctaLayout(g, M, cue), { lines, size, o, pw, ph, ls, so, date } = lay;
        const px = (W - pw) / 2, py = (H - ph) / 2;
        const lx = t - T_EXPAND, u = M.e(lx, 0, 0.42, M.ease.outBack), uu = M.e(lx, 0, 0.3, M.ease.outCubic);
        // start rect = the hero tile in screen space
        const sx0 = W / 2 + (hs.x - W / 2 + cam.x) * cam.z, sy0 = H / 2 + (hs.y - H / 2 + cam.y) * cam.z, s0 = TS * cam.z;
        const cxm = lerp(sx0 + s0 / 2, W / 2, uu), cym = lerp(sy0 + s0 / 2, H / 2, uu), rw = Math.max(s0, lerp(s0, pw, u)), rh = Math.max(s0, lerp(s0, ph, u)), rx = cxm - rw / 2, ry = cym - rh / 2;
        if (lx < 0.42) {
          rrect(g, rx, ry, rw, rh, 18); g.fillStyle = M.hex(P.acc, 1 - M.map(lx, 0.1, 0.2)); g.fill();
          g.globalAlpha = M.map(lx, 0.1, 0.2); drawPanel(g, rx, ry, rw, rh, null); g.globalAlpha = 1;
          return;
        }
        drawPanel(g, px, py, pw, ph, cue.kicker);
        const L = (lx - 0.4) / Z.k;   // a short end card plays its reveals faster
        let y = py + 60 + 64 + size * 0.74, lastX = px + 90, lastY = y;
        lines.forEach((ln, i) => {
          const lw = M.measure(g, ln, { ...o, size });
          const fx = px + 90 - 200 + M.e(L, 0.0 + i * 0.18, 1.1 + i * 0.18, M.ease.inOutCubic) * (lw + 700);
          let x = px + 90;
          ln.split(' ').forEach((w) => {
            const ww = M.measure(g, w, { ...o, size });
            M.text(g, w, x, y, { ...o, size, color: sweepFill(g, x, x + ww, fx, HERO.test(w) ? P.acc : P.text, 380, 0.06) });
            lastX = x + ww; x += ww + M.measure(g, ' ', { ...o, size });
          });
          lastY = y; y += size * 0.98;
        });
        // caret after the title, blinking on the beat
        const bi = c.beatIdx, phs = bi >= 0 ? (t - M.A.beats[bi]) / BEATP : 0;
        if (lines.length && L > 1.3 && (phs < 0.5 || t > Z.DUR - 2.2)) { g.fillStyle = P.acc; g.fillRect(lastX + size * 0.08, lastY - size * 0.74, size * 0.05, size * 0.86); }
        // date pill pops on a beat
        if (date) {
          const pb = Z.after(M.A.beats, T_EXPAND + 1.5 * Z.k);
          const p = M.e(t, pb, pb + 0.22, M.ease.outBack);
          if (t >= pb) {
            const dob = { size: 48, family: D, weight: 700, tracking: 0.01 };
            const dw = M.measure(g, date, dob) + 80, dy = y - size * 0.74 + 40;
            g.save(); g.translate(px + 90 + dw / 2, dy + 42); g.scale(0.94 + 0.06 * p, 0.94 + 0.06 * p); g.globalAlpha = cl((t - pb) / 0.06);
            rrect(g, -dw / 2, -42, dw, 84, 42); g.fillStyle = P.acc; g.fill();
            M.text(g, date, -dw / 2 + 40, 17, { ...dob, color: P.ink });
            g.restore();
            y = dy + 84 + 40;
          } else y = y - size * 0.74 + 40 + 84 + 40;
        } else y = y - size * 0.74 + 40;
        if (ls.length) {
          ls.forEach((l, i) => {
            const a = M.e(L, 1.9 + i * 0.12, 2.06 + i * 0.12, M.ease.outCubic); g.globalAlpha = a;
            M.text(g, l, px + 90, y + 28 + i * 50 + (1 - a) * 10, { ...so, color: P.text2 });
          });
          g.globalAlpha = 1;
        }
      },
    },

    post(g, c) {
      // bridge progress bar (on the original song, the "moves slow" / "Watch us go" joke): creeps through the
      // bridge's first line, whips to full on its second, gone before the third
      const { M, t } = c;
      const Bb = Z && Z.bar;
      if (Bb && t >= Bb.t0 + 0.1 && t < Bb.end - 0.02) {
        const yb = H - 150, w = MAXW;
        const creep = 0.07 * M.e(t, Bb.t0 + 0.2, Bb.w, M.ease.linear), whip = M.e(t, Bb.w, Bb.w + 0.26, M.ease.outExpo);
        const out = M.map(t, Bb.end - 0.24, Bb.end - 0.04);
        g.save();
        if (crt(g, W / 2, yb + 3, out)) {
          g.fillStyle = 'rgba(255,255,255,0.08)'; rrect(g, LX, yb, w, 6, 3); g.fill();
          const f = creep + (1 - creep) * whip;
          g.fillStyle = whip > 0 ? P.acc : P.text2; rrect(g, LX, yb, Math.max(6, w * f), 6, 3); g.fill();
          label(g, whip > 0.5 ? '100%' : Math.floor(f * 100) + '%', LX + w, yb - 18, { size: 24, align: 'right', color: whip > 0.5 ? P.text : P.text2 });
        }
        g.restore();
      }
    },
  };
})();
