/* STYLE: isometric — a 2:1 dimetric world of white extruded blocks.
 * White ground and faces (~97% of the frame), constant 2 px hairlines (edge A4A4AC, inner E0E0E4),
 * one dark accent per frame (232327): a small cube that hops along the platform to the sung word.
 * Every text block is printed on the +x face of a platform made of columns; the columns rise in a
 * diagonal wave ((i+j)*0.028 s) and carry their slice of the type up with them. The island of tiles
 * around the platform pulses in diagonal waves on beats; its height map changes with the section.
 * No shadows, gradients, grain or colour. Projection: x→(u, u/2), y→(−u, u/2), z→(0, −1.2247u).
 * Credit: cth9191/animate isometric line-art spec (https://github.com/cth9191/animate).
 */
(function () {
  const P = { paper: '#FFFFFF', face: '#FFFFFF', edge: '#A4A4AC', inner: '#E0E0E4', accent: '#232327', crease: '#6E6E76', ink: '#2E2E34', text: '#5C5C64' };
  const D = 'Inter', MONO = 'Geist Mono';
  const ZK = 1.2247, SAFE = 96, W = 1920, H = 1080, HAIR = 2;
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');

  // ---------- projection (board-local origin) ----------
  let OX = 0, OY = 0, MIR = 1;   // MIR -1 draws the world from the other side (text then reads falling)
  const pr = (x, y, z) => [OX + MIR * (x - y), OY + (x + y) * 0.5 - z * ZK];
  function poly(g, pts) { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
  function hair(g, c) { g.strokeStyle = c; g.lineWidth = HAIR; g.lineJoin = 'round'; g.lineCap = 'round'; }

  // a box from (x,y,z) extending w (x), d (y), h (z). White fill hides what is behind (painter's order).
  function box(g, x, y, z, w, d, h, o = {}) {
    const A = pr(x, y, z + h), B = pr(x + w, y, z + h), C = pr(x + w, y + d, z + h), Dd = pr(x, y + d, z + h);
    const B0 = pr(x + w, y, z), C0 = pr(x + w, y + d, z), D0 = pr(x, y + d, z);
    g.beginPath(); poly(g, [A, B, B0, C0, D0, Dd]);
    g.fillStyle = o.fill || P.face; g.fill(); hair(g, o.edge || P.edge); g.stroke();
    g.beginPath(); g.moveTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.lineTo(Dd[0], Dd[1]); g.moveTo(C[0], C[1]); g.lineTo(C0[0], C0[1]);
    hair(g, o.crease || o.edge || P.edge); g.stroke();
  }
  const rhomb = (g, x, y, T) => { const a = pr(x, y, 0), b = pr(x + T, y, 0), c = pr(x + T, y + T, 0), d = pr(x, y + T, 0); poly(g, [a, b, c, d]); };

  // beat pulse shape: quick rise, settle back (normalised peak 1)
  const bumpRaw = (u) => (u <= 0 ? 0 : (1 - Math.exp(-u * 16)) * Math.exp(-u * 5.5));
  let BN = 0; for (let u = 0; u < 1; u += 0.002) BN = Math.max(BN, bumpRaw(u));
  const bump = (u) => bumpRaw(u) / BN;

  // ---------- boards: every text block on screen is one platform ----------
  const toWords = (str) => String(str ?? '').split(/\s+/).filter(Boolean).map((w) => ({ w }));
  const grp = (words, o) => ({ words, m: 1, fam: D, wt: 800, tr: -0.03, col: P.ink, lead: 0.5, ...o });
  const kick = (s) => grp(toWords(String(s).toUpperCase()), { m: 0.15, min: 26, fam: MONO, wt: 500, tr: 0.14, col: P.text, lead: 0.7 });
  const boards = []; let LN = 0;
  function chunk(words, lim) {
    const len = (ws) => ws.map((w) => w.w).join(' ').length;
    if (words.length < 2 || len(words) <= lim) return [words];
    let best = 1, bd = 1e9;
    for (let k = 1; k < words.length; k++) { const gap = (words[k].s ?? 0) - (words[k - 1].s ?? 0); const d = Math.abs(len(words.slice(0, k)) - len(words.slice(k))) - Math.min(gap, 1) * 14; if (d < bd) { bd = d; best = k; } }
    return chunk(words.slice(0, best), lim).concat(chunk(words.slice(best), lim));
  }
  for (const cue of CUES) {
    const T0 = cue.t0;
    const SECS = ['verse', 'pre', 'chorus', 'call', 'bridge', 'outro'];
    if (cue.type === 'title') {
      if (!String(cue.text || '').trim()) continue;
      boards.push({ style: 'title', cap: 200, tin: T0 < 0.01 ? -1.6 : T0 - 0.12, groups: [
        cue.kicker && kick(cue.kicker),
        grp(toWords(cue.text.toUpperCase()), { big: true, lead: 0.24 }),
      ].filter(Boolean), flat: cue.sub });
    } else if (cue.type === 'fact') {
      const bigS = String(cue.big || cue.text || '').trim(); if (!bigS) continue;
      boards.push({ style: 'fact', cap: 250, tin: T0 - 0.12, groups: [
        cue.kicker && kick(cue.kicker),
        grp(toWords(bigS.toUpperCase()), { big: true, lead: 0.24 }),
        cue.label && grp(toWords(cue.label), { m: 0.24, min: 34, wt: 700, tr: -0.015, col: P.ink }),
        cue.note && grp(toWords(cue.note), { m: 0.17, min: 28, wt: 500, tr: 0, col: P.text }),
      ].filter(Boolean) });
    } else if (cue.type === 'facts') {
      const items = (cue.items || []).filter((it) => String(it.big || '').trim()), n = items.length;
      items.forEach((it, i) => boards.push({ par: i, style: 'facts', cap: 260, tin: (it.t ?? T0 + i * 0.6) - 0.22, groups: [
        kick(`${cue.kicker ? cue.kicker + ' · ' : ''}${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`),
        grp(toWords(String(it.big).toUpperCase()), { big: true, lead: 0.24 }),
        it.label && grp(toWords(it.label), { m: 0.26, min: 34, wt: 700, tr: -0.015, col: P.ink }),
      ].filter(Boolean) }));
    } else if (cue.type === 'lyric') {
      for (const line of cue.lines || []) {
        const ws = (line.words && line.words.length ? line.words : toWords(line.text).map((w, i) => ({ ...w, s: (line.t0 ?? T0) + i * 0.3 })))
          .filter((w) => String(w.w || '').trim()).map((w) => ({ w: String(w.w).toUpperCase(), s: w.s, e: w.e }));
        if (!ws.length) continue;
        LN++;
        // ~20 characters per platform; very fast lines (> 25 chars/s, rapid narration) get ~1.5 s platforms instead,
        // so each one has time to rise and settle (sung lines stay at 20)
        const nch = ws.map((w) => w.w).join(' ').length, ldur = Math.max(0.5, (line.t1 ?? ws[ws.length - 1].s + 0.4) - (line.t0 ?? ws[0].s));
        // every platform must stand settled for a while: chunks that would hold under HOLD s (fast or long words)
        // merge with the next one (up to ~90 characters, which still sets in four readable rows)
        // (a line's last chunk, which hands off to a new line, needs HOLD + 0.4 s or it joins the chunk before)
        const HOLD = 1.6, MAXC = 90, clen = (c) => c.map((w) => w.w).join(' ').length;
        const lineEnd = Math.max(line.t1 ?? 0, (ws[ws.length - 1].e ?? ws[ws.length - 1].s + 0.4));
        const chs = [];
        for (const ch of chunk(ws, nch / ldur > 25 ? Math.max(20, Math.ceil(nch * 1.5 / ldur)) : 20)) {
          const cur = chs[chs.length - 1];
          if (cur && ch[0].s - cur[0].s < HOLD && clen(cur) + 1 + clen(ch) <= MAXC) chs[chs.length - 1] = cur.concat(ch); else chs.push(ch);
        }
        if (chs.length > 1 && lineEnd - chs[chs.length - 1][0].s < HOLD + 0.4 && clen(chs[chs.length - 2]) + 1 + clen(chs[chs.length - 1]) <= MAXC) chs.splice(-2, 2, chs[chs.length - 2].concat(chs[chs.length - 1]));
        for (const ch of chs) {
          const prev = boards[boards.length - 1], pl = prev && prev.timed ? prev.groups[0].words[prev.groups[0].words.length - 1].s : -1e9;
          boards.push({ par: LN, style: SECS.includes(cue.section) ? cue.section : 'verse', hero: !!cue.hero, cap: cue.hero ? 230 : 190, timed: true, tin: Math.min(ch[0].s - 0.04, Math.max(ch[0].s - 0.26, pl + 0.36)),
            groups: [grp(ch, { big: true, timed: true, lead: 0.24 })] });
        }
      }
    } else if (cue.type === 'cta') {
      // no CTA text: the film's own title; else the date alone; else the previous board simply holds
      const ctaS = String(cue.text || '').trim() || String(TL.title || '').trim(), dateBig = !ctaS && String(cue.date || '').trim();
      if (!ctaS && !dateBig) continue;
      // a long CTA row is split in two (balanced), so the call stays large
      const lines = (ctaS || dateBig).split('|').map((s) => toWords(s.trim().toUpperCase())).filter((l) => l.length).flatMap((l) => chunk(l, 22));
      const nums = (s) => String(s).match(/\d+/g) || [];
      const dateDup = ctaS && nums(cue.date).length && nums(cue.date).every((n) => nums(ctaS).includes(n));   // the date is already in the call
      boards.push({ style: 'cta', cap: 170, tin: T0 - 0.12, forced: true, groups: [
        grp(lines.flat(), { big: true, rows: lines, lead: 0.24 }),
        !dateBig && !dateDup && cue.date && grp(toWords(cue.date), { m: 0.34, min: 44, wt: 800, tr: -0.02, col: P.ink, lead: 0.42, nowrap: true }),
      ].filter(Boolean), flat: cue.sub, flatK: cue.kicker });
    }
  }
  boards.sort((a, b) => a.tin - b.tin);
  if (!boards.length && String(TL.title || '').trim()) boards.push({ style: 'title', cap: 200, tin: -1.6, groups: [grp(toWords(String(TL.title).toUpperCase()), { big: true, lead: 0.24 })] });
  // frame 0 is a finished composition: the first platform is already standing (unsung words as ghosts)
  // (a sung first line is printed fully inked, so the opening frame / thumbnail is finished, not grey ghosts)
  if (boards.length) { boards[0].tin = Math.min(boards[0].tin, -1.6); boards[0].inkAll = boards[0].timed; }
  for (let i = 1; i < boards.length; i++) if (boards[i].tin < boards[i - 1].tin + 0.4) boards[i].tin = boards[i - 1].tin + 0.4;
  boards.forEach((b, i) => {
    const alt = ['verse', 'bridge', 'call', 'facts', 'pre'].includes(b.style);
    b.mir = alt && (b.par % 2) ? -1 : 1;
    b.plates = ['chorus', 'outro'].includes(b.style);
    b.i = i; b.tout = i + 1 < boards.length ? boards[i + 1].tin : 1e6; b.last = i === boards.length - 1;
    // hand-off: the outgoing type drops (tout-0.04 .. tout+0.08) before this platform starts to rise, so the two never mix
    b.t0 = i > 0 ? b.tin + 0.1 : b.tin;
    // synthetic reveal times for untimed words (reading order)
    let k = 0;
    for (const gp of b.groups) for (const w of gp.words) { if (w.s === undefined || !gp.timed) w.s = b.tin + (b.style === 'facts' ? 0.12 + k * 0.025 : 0.22 + k * 0.045); k++; }
  });

  // ---------- layout of a board at display size f, with r rows of big text ----------
  function rowsOf(g, gp, size, maxW) {
    const lay = M.layoutWords(g, gp.words, { size, family: gp.fam, weight: gp.wt, tracking: gp.tr, maxW });
    const rows = []; for (const w of lay) (rows[w.row] = rows[w.row] || []).push(w); return rows;
  }
  const rowW = (r) => (r.length ? r[r.length - 1].x + r[r.length - 1].width : 0);
  function layoutAt(g, b, f, r) {
    const T = Math.max(30, Math.round(f * 0.33));
    const big = b.groups.find((q) => q.big);
    let bigRows;
    b._split = b._split || {};
    if (big.rows || b._split[r]) bigRows = (big.rows || b._split[r]).map((ws) => rowsOf(g, { ...big, words: ws }, f, 1e9)[0]);
    else {
      const o = { size: f, family: big.fam, weight: big.wt, tracking: big.tr };
      let lo = Math.max(...big.words.map((w) => M.measure(g, w.w, o))), hi = M.measure(g, big.words.map((w) => w.w).join(' '), o) + 1;
      for (let k = 0; k < 16; k++) { const mid = (lo + hi) / 2; if (rowsOf(g, big, f, mid).length <= r) hi = mid; else lo = mid; }
      bigRows = rowsOf(g, big, f, hi);
      b._split[r] = bigRows.map((row) => row.map((w) => big.words.find((q) => q === w || (q.w === w.w && q.s === w.s))));
    }
    const bigW = Math.max(...bigRows.map(rowW)), smallW = Math.max(bigW, 4.4 * f);
    const rows = []; let cur = 0.24 * f, last = 0;
    b.groups.forEach((gp, gi) => {
      const size = Math.round(gp.big ? f : Math.max(gp.min || 24, gp.m * f));
      const rr = gp.big ? bigRows : gp.nowrap ? rowsOf(g, gp, size, 1e9) : gp.rows ? gp.rows.flatMap((ws) => rowsOf(g, { ...gp, words: ws }, size, smallW)) : rowsOf(g, gp, size, smallW);
      if (gi > 0) cur += 0.1 * f;
      for (const [ri, words] of rr.entries()) {
        // accented capitals (É, Ü, Ç...) rise above cap height: open the leading so they never touch the row above
        if (ri > 0 && /[\u00C0-\u00DE\u0100-\u017F\u0300-\u036F]/.test(words.map((w) => w.w).join(''))) cur += 0.2 * size;
        const base = cur + 0.73 * size; rows.push({ gp, size, base, words, timed: !!gp.timed }); cur = base + gp.lead * size; last = gp.lead * size; }
    });
    const Wt = Math.max(...rows.map((r) => rowW(r.words)));
    const L = Math.ceil((Wt + 0.5 * f) / T) * T, nL = L / T, nD = 2, Dp = nD * T;
    const Hh = cur - last + 0.34 * f;
    return { f, r, T, L, nL, nD, D: Dp, Hh, tx: Math.round((L - Wt) / 2), rows, Wt, cs: Math.round(T * 0.8), bigRows: bigRows.length, z0: b.plates ? Math.round(T * 0.56) : 0 };
  }
  const BOR = { bB: 3, bF: 1, bR: 2, bL: 1 };
  function bbox(l, mir) {
    OX = 0; OY = 0; MIR = mir;
    const T = l.T, pts = [];
    for (const x of [0, l.D]) for (const y of [0, l.L]) for (const z of [0, l.Hh]) pts.push(pr(x, y, z + l.z0));
    if (l.z0) for (const x of [-T, l.D + T]) for (const y of [-T, l.L + T]) pts.push(pr(x, y, 0));
    pts.push(pr(l.D / 2, 0, l.Hh + l.z0 + l.cs * 1.1));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  }

  // island height map (in tile units) by section / cue kind
  function hm(style, ix, iy, l, r1, r2) {
    const back = ix < 0, right = iy < 0, fx = ix >= l.nD, ly = iy >= l.nL;
    const d = Math.max(back ? -ix : 0, right ? -iy : 0, fx ? ix - l.nD + 1 : 0, ly ? iy - l.nL + 1 : 0);
    const behind = back || right;
    switch (style) {
      case 'title': return behind && r1 < 0.22 ? 0.4 + r2 * 0.6 : 0;
      case 'verse': return behind && r1 < 0.32 ? 0.35 + r2 * 0.9 : 0;
      case 'pre': return back ? d * 0.55 : right ? d * 0.4 : 0;
      case 'chorus': return behind ? (r1 < 0.62 ? 0.8 + r2 * 3.4 : 0.25) : (r1 < 0.3 ? 0.3 : 0);
      case 'call': return back ? ((iy & 1) ? 0.4 + d * 0.5 : 0) : 0;
      case 'bridge': return fx && d === 1 ? 0.3 : back ? (r1 < 0.45 ? 0.5 + r2 * 2.0 : 0) : 0;
      case 'outro': return behind ? d * 0.7 + (r1 < 0.35 ? 0.8 : 0) : (d === 1 ? 0.25 : 0);
      case 'fact': return d === 1 ? 0.3 : (behind && r1 < 0.2 ? 0.6 + r2 : 0);
      case 'facts': return d === 1 ? 0.3 : (back && r1 < 0.35 ? 0.6 + r2 * 1.6 : 0);
      case 'cta': return d === 1 ? 0.42 : d === 2 ? 0.2 : (behind && r1 < 0.3 ? 0.8 + r2 : 0);
      default: return 0;
    }
  }
  // beat waves per style: [array, amplitude in T]
  function waves(style) {
    const A = M.A;
    switch (style) {
      case 'chorus': return [[A.beats, 0.45], [A.downbeats, 0.75]];
      case 'outro': return [[A.beats, 0.4], [A.downbeats, 0.6]];
      case 'pre': case 'bridge': case 'call': return [[A.beats, 0.38]];
      case 'facts': return [[A.beats, 0.4]];
      default: return [[A.downbeats, 0.4]];
    }
  }

  function prepare(g, b) {
    if (b.lay) return;
    const capOn = !!b.flat || CAPS.some((cp) => cp.t0 - 0.3 < b.tout && cp.t1 > b.tin);
    const bx = { x0: SAFE, x1: W - SAFE, y0: SAFE, y1: b.flatK ? 784 : capOn ? 852 : H - SAFE }, bw = bx.x1 - bx.x0, bh = bx.y1 - bx.y0;
    let best = null;
    for (const r of (b.groups.find((q) => q.big).rows ? [1] : [1, 2, 3, 4])) {
      let l = layoutAt(g, b, 100, r), bb = bbox(l, b.mir);
      let f = Math.floor(Math.min(b.cap, 100 * Math.min(bw / (bb.x1 - bb.x0), bh / (bb.y1 - bb.y0))));
      for (let k = 0; k < 14; k++) { l = layoutAt(g, b, f, r); bb = bbox(l, b.mir); if (bb.x1 - bb.x0 <= bw && bb.y1 - bb.y0 <= bh) break; f = Math.floor(f * 0.97); }
      if (!best || l.f > best.l.f * 1.05) best = { l, bb };
    }
    const { l, bb } = best;
    // the rise wave runs (i+j)*0.028 s; a platform that holds only briefly (rapid facts, fast narration) compresses its
    // wave so wave + spring settle within ~35% of its hold and it stands complete for most of its time
    // (holds of ~2.5 s and more keep the original 0.028)
    b.kstep = Math.min(0.028, Math.max(0.003, ((b.tout - b.t0) * 0.35 - 0.22) / Math.max(1, l.nL + l.nD - 2)));
    b.lay = l; b.ox = Math.round((bx.x0 + bx.x1) / 2 - (bb.x0 + bb.x1) / 2); b.oy = Math.round((bx.y0 + bx.y1) / 2 - (bb.y0 + bb.y1) / 2);
    // island tiles
    const T = l.T, rng = M.rng(b.i * 131 + 7), tiles = [];
    const ix0 = -BOR.bB, ix1 = l.nD - 1 + BOR.bF, iy0 = -BOR.bR, iy1 = l.nL - 1 + BOR.bL;
    for (let ix = ix0; ix <= ix1; ix++) for (let iy = iy0; iy <= iy1; iy++) {
      const r1 = rng(), r2 = rng(), r3 = rng();
      if (ix >= 0 && ix < l.nD && iy >= 0 && iy < l.nL) continue;
      if (l.z0 && ix >= -1 && ix <= l.nD && iy >= -1 && iy <= l.nL) continue;
      const outer = ix === ix0 || ix === ix1 || iy === iy0 || iy === iy1;
      if (outer && r3 < 0.3) continue;
      const x = ix * T, y = iy * T, front = ix >= l.nD || iy >= l.nL;
      OX = b.ox; OY = b.oy; MIR = b.mir;
      if ([pr(x, y, 0), pr(x + T, y, 0), pr(x + T, y + T, 0), pr(x, y + T, 0)].some((q) => q[0] < SAFE || q[0] > W - SAFE || q[1] < SAFE || q[1] > bx.y1)) continue;
      // height caps: stay inside the fitted frame box; never cover the type face
      let cap = ((x + y) / 2 - bb.y0) / ZK - 4;
      const sx0 = x - y - T, sx1 = x + T - y;
      if (front && sx1 > l.D - l.L + 1 && sx0 < l.D - 1) cap = Math.min(cap, 0.42 * T);
      tiles.push({ ix, iy, x, y, front, cap: Math.max(0, cap), base: hm(b.style, ix, iy, l, r1, r2) * T, ke: b.mir < 0 ? (iy - iy0) + (ix1 - ix) : (iy1 - iy) + (ix - ix0) });
    }
    tiles.sort((a, c) => (a.ix + a.iy) - (c.ix + c.iy));
    b.tiles = tiles; b.waves = waves(b.style);
    // cube keys: where the accent cube sits along the face (s = x on the face)
    const big = l.rows.filter((r) => r.gp.big), keys = [];
    const centers = big.flatMap((r) => r.words.map((w) => ({ s: w.s, c: w.x + w.width / 2 })));
    centers.forEach((w, k) => keys.push([b.timed ? w.s - 0.12 : (k === 0 ? b.tin : w.s), w.c]));
    if (!b.timed && !b.last) {   // hold life: hop between big words on downbeats
      let k = centers.length - 1;
      for (const db of M.A.downbeats) if (db > keys[keys.length - 1][0] + 0.9 && db < b.tout - 0.5) { k = (k + 1) % centers.length; keys.push([db - 0.1, centers[k].c]); }
    }
    if (!b.timed && b.last) { for (const db of M.A.downbeats) if (db > keys[keys.length - 1][0] + 1.5) { keys.push([db - 0.1, centers[keys.length % centers.length].c]); } }
    keys[0][0] = b.tin; b.keys = keys;
  }

  // ---------- drawing ----------
  function colH(b, ix, iy, t) {
    const l = b.lay, kc = (b.mir < 0 ? iy : l.nL - 1 - iy) + (l.nD - 1 - ix);
    const e = M.sp(t - b.t0 + 0.06 - kc * b.kstep, 'snappy');
    const x = M.ease.inExpo(M.map(t, b.tout + 0.22 + kc * 0.008, b.tout + 0.36 + kc * 0.008));
    return l.Hh * e * (1 - x);
  }
  // while columns rise or drop each column shows only its slice of the face: draw just the glyphs that fall on it
  // (glyph x = advance of the prefix including the glyph, minus the glyph, so kerning matches the whole word exactly)
  const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter() : null;
  const glyphs = (str) => (SEG ? Array.from(SEG.segment(str), (q) => q.segment) : Array.from(str));
  function sliceText(g, w, x, y, fo, s0, s1) {
    if (s0 < -1e8) { M.text(g, w.w, x, y, fo); return; }
    const key = fo.size + fo.family + fo.weight;
    if (!w._g || w._g.key !== key) { const gs = glyphs(w.w); let pre = ''; w._g = { key, list: gs.map((ch) => { pre += ch; const cw = M.measure(g, ch, fo); return { ch, x: M.measure(g, pre, fo) - cw, w: cw }; }) }; }
    const pad = fo.size * 0.3;
    for (const q of w._g.list) if (x + q.x + q.w + pad >= s0 && x + q.x - pad <= s1) M.text(g, q.ch, x + q.x, y, fo);
  }
  function faceText(g, b, t, oz, s0 = -1e9, s1 = 1e9) {
    const l = b.lay, o = pr(l.D, b.mir < 0 ? 0 : l.L, oz);
    g.save(); g.translate(o[0], o[1]); g.transform(1, b.mir < 0 ? 0.5 : -0.5, 0, ZK, 0, 0);
    const q = M.ease.inExpo(M.map(t, b.tout - 0.04, b.tout + 0.08));
    for (const row of l.rows) {
      if (row.base - row.size * 0.95 > oz + 2) continue;   // row lies below this column's (partial) face: fully clipped
      const gp = row.gp, sz = row.size, fo = { size: sz, family: gp.fam, weight: gp.wt, tracking: gp.tr };
      for (const w of row.words) {
        const x = l.tx + w.x, y = row.base, lt = b.inkAll ? 1 : t - (w.s - 0.06);
        if (q >= 1 || x + w.width + sz * 0.2 < s0 || x - sz * 0.2 > s1) continue;   // only the words on this column's slice
        if (lt < 0 && q <= 0) { if (row.timed) sliceText(g, w, x, y, { ...fo, color: P.inner }, s0, s1); continue; }
        const p = lt < 0 ? 0 : M.sp(lt, 'snappy');
        if (p > 0.998 && q <= 0) { sliceText(g, w, x, y, { ...fo, color: gp.col }, s0, s1); continue; }
        // the reveal/drop window keeps accents (É, Ó) whole: accented caps get a taller window
        const caps = gp.big, acc = caps && /[\u00C0-\u00DE\u0100-\u017F\u0300-\u036F]/.test(w.w) ? 0.18 : 0;
        g.save(); g.beginPath(); g.rect(x - sz * 0.15, y - sz * ((caps ? 0.8 : 0.98) + acc), w.width + sz * 0.3, sz * ((caps ? 0.9 : 1.26) + acc)); g.clip();
        if (row.timed && q <= 0) sliceText(g, w, x, y, { ...fo, color: P.inner }, s0, s1);
        if (row.timed && q > 0 && lt < 0) sliceText(g, w, x, y + q * sz, { ...fo, color: P.inner }, s0, s1);
        else sliceText(g, w, x, y + (1 - p) * sz * 1.0 + q * sz, { ...fo, color: gp.col }, s0, s1);
        g.restore();
      }
    }
    g.restore();
  }
  function drawBoard(g, b, t) {
    const l = b.lay, T = l.T; OX = b.ox; OY = b.oy; MIR = b.mir;
    // beat list for this frame
    const act = [];
    for (const [arr, amp] of b.waves) { const i = M.lastOf(arr, t); for (let k = i; k >= 0 && arr[k] > t - 1.6; k--) if (arr[k] > b.tin + 0.5) act.push([arr[k], amp * T]); }
    const flatB = [], flatF = [], rawB = [], rawF = [];
    for (const tl of b.tiles) {
      const ta = b.t0 + tl.ke * b.kstep * 0.8; if (t < ta) continue;
      const tv = b.tout + 0.2 + tl.ke * 0.008, ex = M.map(t, tv, tv + 0.16); if (ex >= 1) continue;
      let h = tl.base * M.sp(t - ta, 'ui') + 0.5 * T * bump(t - ta);
      for (const [tb, A] of act) h += A * bump(t - tb - tl.ke * 0.028);
      h = Math.min(h, tl.cap) * (1 - M.ease.inExpo(ex));
      if (h > 1.5) (tl.front ? rawF : rawB).push([tl, h]); else if (ex < 0.5) (tl.front ? flatF : flatB).push(tl);
    }
    const flats = (arr) => { if (!arr.length) return; g.beginPath(); for (const tl of arr) rhomb(g, tl.x, tl.y, T); hair(g, P.inner); g.stroke(); };
    flats(flatB); for (const [tl, h] of rawB) box(g, tl.x, tl.y, 0, T, T, h);
    // stacked plates under hero platforms
    const oy0 = OY;
    if (l.z0) {
      const kx = M.ease.inExpo(M.map(t, b.tout + 0.26, b.tout + 0.42));
      const p1 = M.sp(t - b.t0 + 0.05, 'ui') * (1 - kx), p2 = M.sp(t - b.t0 - 0.03, 'ui') * (1 - kx);
      const h1 = l.z0 * 0.55 * p1, h2 = l.z0 * 0.45 * p2;
      if (h1 > 1) box(g, -T, -T, 0, l.D + 2 * T, l.L + 2 * T, h1);
      if (h2 > 1) box(g, -T * 0.5, -T * 0.5, h1, l.D + T, l.L + T, h2);
      OY -= (h1 + h2) * ZK;
    }
    // the platform
    const settled = t > b.t0 + (l.nL + l.nD) * b.kstep + 1.0 && t < b.tout;
    if (settled) {
      box(g, 0, 0, 0, l.D, l.L, l.Hh);
      g.beginPath();
      for (let k = 1; k < l.nL; k++) { const a = pr(0, k * T, l.Hh), c = pr(l.D, k * T, l.Hh), e = pr(l.D, k * T, 0); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.lineTo(e[0], e[1]); }
      for (let k = 1; k < l.nD; k++) { const a = pr(k * T, 0, l.Hh), c = pr(k * T, l.L, l.Hh), e = pr(k * T, l.L, 0); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.lineTo(e[0], e[1]); }
      hair(g, P.inner); g.stroke();
      faceText(g, b, t, l.Hh);
    } else {
      for (let s = 0; s <= l.nL - 1 + l.nD - 1; s++) for (let ix = 0; ix < l.nD; ix++) {
        const iy = s - ix; if (iy < 0 || iy >= l.nL) continue;
        const h = colH(b, ix, iy, t); if (h < 1) continue;
        box(g, ix * T, iy * T, 0, T, T, h);
        if (ix === l.nD - 1) {
          const c = [pr(l.D, iy * T, 0), pr(l.D, iy * T + T, 0), pr(l.D, iy * T + T, h), pr(l.D, iy * T, h)];
          const s0 = b.mir < 0 ? iy * T : l.L - iy * T - T;
          g.save(); g.beginPath(); poly(g, c); g.clip(); faceText(g, b, t, h, s0, s0 + T); g.restore();
        }
      }
    }
    OY = oy0;
    flats(flatF); for (const [tl, h] of rawF) box(g, tl.x, tl.y, 0, T, T, h);
  }
  // accent cube: screen point of its base on board b
  function cubeAt(b, t) {
    const l = b.lay; OX = b.ox; OY = b.oy; MIR = b.mir;
    const s = M.track(t, b.keys, 0.82, 3.0), y = M.clamp(b.mir < 0 ? l.tx + s : l.L - (l.tx + s), l.T * 0.5, l.L - l.T * 0.5);
    const iy = M.clamp(Math.floor(y / l.T), 0, l.nL - 1), h = Math.min(colH(b, 0, iy, t), colH(b, 1, iy, t));
    let kt = -1; for (let k = 1; k < b.keys.length; k++) if (b.keys[k][0] <= t) kt = b.keys[k][0];
    const hop = kt < 0 ? 0 : l.cs * 0.9 * Math.sin(Math.PI * M.clamp((t - kt) / 0.3));
    const kx = M.ease.inExpo(M.map(t, b.tout + 0.26, b.tout + 0.42)), zb = l.z0 * (0.55 * M.sp(t - b.t0 + 0.05, 'ui') + 0.45 * M.sp(t - b.t0 - 0.03, 'ui')) * (1 - kx);
    return [...pr(l.D / 2, y, h + hop + zb), l.cs];
  }
  function drawCube(g, sx, sy, s) {
    OX = sx; OY = sy; MIR = 1; box(g, -s / 2, -s / 2, 0, s, s, s, { fill: P.accent, edge: P.accent, crease: P.crease });
  }

  function world(g, c) {
    const t = c.t;
    if (!boards.length) return;
    let cur = -1;
    for (const b of boards) if (b.tin <= t) cur = b.i;
    if (cur < 0) cur = 0;
    for (let i = Math.max(0, cur - 2); i <= cur; i++) { const b = boards[i]; prepare(g, b); if (t < b.tout + 0.9) drawBoard(g, b, t); }
    const B = boards[cur], A = boards[cur - 1];
    let q = cubeAt(B, t);
    if (A && t < B.tin + 0.8) {
      const a = cubeAt(A, t), p = M.sp(t - B.tin, 'ui'), arc = 150 * Math.sin(Math.PI * M.clamp((t - B.tin) / 0.45));
      q = [M.lerp(a[0], q[0], p), M.lerp(a[1], q[1], p) - arc, M.lerp(a[2], q[2], p)];
    }
    drawCube(g, q[0], q[1], q[2]);
    for (let i = Math.max(0, cur - 1); i <= cur; i++) if (boards[i].flat) flatLine(g, boards[i], t);
  }
  // a board's sub line: flat sans caption under the object, 44 px rule above (cth9191 caption habit)
  function flatLine(g, b, t) {
    const p = M.sp(t - b.tin - 0.5, 'ui'), out = M.ease.inExpo(M.map(t, b.tout - 0.05, b.tout + 0.15));
    if (p <= 0.001 || out >= 1) return;
    if (!b.flatK && CAPS.some((cp) => cp.t0 <= t && cp.t1 > t)) return;   // a caption owns the bottom band
    const size = b.style === 'cta' ? 32 : 36, lines = M.wrap(g, b.flat, W - SAFE * 4, { size, family: D, weight: 500 });
    const y0 = H - SAFE - 14 - (lines.length - 1) * size * 1.3;
    if (!b.flatK) { g.fillStyle = P.edge; g.fillRect(W / 2 - 22 * p * (1 - out), y0 - size - 34, 44 * p * (1 - out), 2); }
    if (b.flatK) {
      const ky = y0 - size - 64, pk = M.sp(t - b.tin - 0.4, 'ui');
      g.save(); g.beginPath(); g.rect(SAFE, ky - 34, W - SAFE * 2, 46); g.clip();
      M.text(g, b.flatK.toUpperCase(), W / 2, ky + (1 - pk) * 36 + out * 40, { size: 26, family: MONO, weight: 500, tracking: 0.14, color: P.text, align: 'center' });
      g.restore();
    }
    lines.forEach((ln, k) => {
      const y = y0 + k * size * 1.3, pk = M.sp(t - b.tin - 0.5 - k * 0.08, 'ui');
      g.save(); g.beginPath(); g.rect(SAFE, y - size * 1.05, W - SAFE * 2, size * 1.35); g.clip();
      M.text(g, ln, W / 2, y + (1 - pk) * size * 1.2 + out * size * 1.3, { size, family: D, weight: 500, color: P.text, align: 'center' });
      g.restore();
    });
  }
  const main = (g, cue, c) => { if (c.cue === cue) world(g, c); };

  window.STYLE = {
    name: 'isometric',
    fonts: [`800 100px "${D}"`, `700 40px "${D}"`, `600 40px "${D}"`, `500 40px "${D}"`, `500 30px "${MONO}"`],
    bg(g, c) { g.fillStyle = P.paper; g.fillRect(0, 0, c.W, c.H); if (!c.cue) world(g, c); },
    cues: {
      title: main, lyric: main, fact: main, facts: main, cta: main,
      caption(g, cue, c) {
        const { W: w, H: h, M, lt, dur } = c;
        const p = M.sp(lt, 'ui'), out = M.ease.inExpo(M.map(lt, dur - 0.24, dur));
        // one line at 40 px when it fits; long captions wrap to two lines (34 px floor) inside the safe box
        let size = 40, fo = { size, family: D, weight: 600, tracking: -0.01 }, lines = M.wrap(g, String(cue.text || ''), w - SAFE * 4, fo);
        while (lines.length > 2 && size > 34) { size -= 2; fo = { ...fo, size }; lines = M.wrap(g, String(cue.text || ''), w - SAFE * 4, fo); }
        const lh = size * 1.3, y0 = h - 124 - (lines.length - 1) * lh;
        g.fillStyle = P.edge; g.fillRect(w / 2 - 22 * p * (1 - out), y0 - 66 + (lines.length - 1) * 12, 44 * p * (1 - out), 2);
        lines.forEach((ln, k) => {
          const y = y0 + k * lh;
          g.save(); g.beginPath(); g.rect(SAFE, y - size, w - SAFE * 2, size * 1.35); g.clip();
          M.text(g, ln, w / 2, y + (1 - p) * size * 1.2 + out * size * 1.3, { ...fo, color: P.text, align: 'center' });
          g.restore();
        });
      },
    },
    post() {},
  };
})();
