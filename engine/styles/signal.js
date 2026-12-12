/* STYLE: signal — Agent Ops / mission control.
 * Ground 0D0F0E (warm near-black), ink ECEBE4, grid 1B1F1D, one accent: phosphor mint 7CF5B0 = the sung
 * word / the active agent / the live cursor. JetBrains Mono for system text, Space Grotesk 700 for display.
 * A live agent graph (role chips joined by elbow edges) evolves by section: sparse in verses, dense and
 * fast in choruses (a chip spawns on each downbeat), a left-to-right pipeline in the bridge, a merge
 * into one "team" node in the outro, and that node opens into the CTA command card.
 * Every sung word is typed into a `>` command line and set big alongside. Facts are key/value readouts.
 * Pure function of t: the graph, its edges and every pulse are precomputed (seeded) at load.
 */
(function () {
  const P = {
    bg: '#0D0F0E', grid: '#1B1F1D', grid2: '#151816', ink: '#ECEBE4', mute: '#8E938C', ghost: '#2C312E',
    chip: '#121513', chipLine: '#2A302D', edge: '#39413D', rule: '#262B28', mint: '#7CF5B0',
  };
  const MONO = 'JetBrains Mono', DISP = 'Space Grotesk', UI = 'Geist';
  const W = 1920, H = 1080, MG = 96;
  const TL = window.TIMELINE || { cues: [] };
  const BEATS = M.A.beats || [], DB = M.A.downbeats || [];
  // ---------------- vocabulary: every chip is a word of this video (hero words first) ----------------
  const STOPW = new Set(('the and for with from that this your you our are was were but not have has had will into onto over under what when ' +
    'where which who whom why how all any each every some such than then them they their there these those his her him she its just only also ' +
    'very can could would should may might must about after before again been being both did does doing down during here more most once other ' +
    'own same too until while above below between through off out upon via per yet nor des les une est pour dans avec sur par aux du de la le et ' +
    'yeah ooh hey gonna wanna like make made ever never still said says know back going around really thing things want need take come came went').split(' '));
  const toks = (s) => String(s == null ? '' : s).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const cueTexts = (c) => [c.text, c.kicker, c.sub, c.big, c.label, c.note, c.date, ...((c.items || []).flatMap((i) => [i.big, i.label])), ...((c.lines || []).map((l) => l.text))];
  const MAIN_TITLE = (() => {
    const ts = TL.cues.filter((c) => c.type === 'title' && c.text).sort((a, b) => toks(b.text).filter((w) => !STOPW.has(w)).length - toks(a.text).filter((w) => !STOPW.has(w)).length);
    return (ts[0] && ts[0].text) || TL.title || '';
  })();
  const VOCAB = (() => {
    const cnt = new Map(), first = new Map(); let pos = 0;
    for (const c of TL.cues) for (const f of cueTexts(c)) for (const w of toks(f)) { pos++; if (!first.has(w)) first.set(w, pos); cnt.set(w, (cnt.get(w) || 0) + 1); }
    const ok = (w, lo, hi) => w.length >= lo && w.length <= hi && !/\d/.test(w) && !STOPW.has(w);
    const rank = (a, b) => (M.hero(b) - M.hero(a)) || (cnt.get(b) - cnt.get(a)) || (first.get(a) - first.get(b));
    let v = [...cnt.keys()].filter((w) => ok(w, 4, 10)).sort(rank);
    if (v.length < 19) v = v.concat([...cnt.keys()].filter((w) => !v.includes(w) && ok(w, 3, 12)).sort(rank));
    return v;
  })();
  // hub = the closing noun of the video's main title (e.g. "... TEAM"), else its strongest key word
  const HUB = (() => {
    const tw = toks([].concat(TL.key || []).join(' ') || MAIN_TITLE).filter((w) => w.length >= 3 && w.length <= 12 && !/^\d+$/.test(w) && !STOPW.has(w));
    return tw.length ? tw[tw.length - 1] : (VOCAB[0] || 'live');
  })();
  const POOL = (() => {
    const v = VOCAB.filter((w) => w !== HUB).slice(0, 18), base = v.length ? v.slice() : ['live'];
    for (let k = 2; v.length < 18; k++) for (const w of base) { if (v.length >= 18) break; v.push(w + '-' + k); }
    return v;
  })();
  const TRAVEL = 0.34;

  // ---------------- regions per mode: g = graph, log = session log, txt = display text ----------------
  const CH = { g: [96, 150, 1824, 430], txt: [96, 470, 1824, 880] };
  const R = {
    title: { g: [96, 150, 1824, 420], txt: [96, 470, 1824, 880], kind: 'scatter' },
    verse: { g: [800, 150, 1824, 500], log: [96, 150, 720, 500], txt: [96, 560, 1824, 880], kind: 'scatter' },
    pre: { g: [800, 150, 1824, 500], log: [96, 150, 720, 500], txt: [96, 560, 1824, 880], kind: 'scatter' },
    chorus: { ...CH, kind: 'scatter' },
    call: { ...CH, kind: 'scatter' },
    fact: { g: [96, 150, 1824, 318], txt: [96, 372, 1824, 880], kind: 'rows' },
    verse2: { g: [96, 150, 1120, 500], log: [1200, 150, 1824, 500], txt: [96, 560, 1824, 880], kind: 'scatter' },
    bridge: { g: [96, 610, 1824, 870], txt: [96, 150, 1824, 520], kind: 'pipe' },
    chorus2: { ...CH, kind: 'scatter' },
    outro: { ...CH, kind: 'converge' },
    cta: { g: [96, 150, 1824, 430], txt: [96, 150, 1824, 930], kind: 'none' },
  };
  const DENSE = { chorus: 1, chorus2: 1 };

  const SEQ = TL.cues.filter((c) => c.type !== 'caption').slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = TL.cues.filter((c) => c.type === 'caption');
  const MODE = new Map();
  {
    let ch = 0, seen = false;
    for (const c of SEQ) {
      let m;
      if (c.type === 'title') m = 'title';
      else if (c.type === 'fact' || c.type === 'facts') m = 'fact';
      else if (c.type === 'cta') m = 'cta';
      else {
        const s = c.section || 'verse';
        if (s === 'chorus') { m = ch++ ? 'chorus2' : 'chorus'; seen = true; }
        else if (s === 'pre' || s === 'call' || s === 'bridge' || s === 'outro') m = s;
        else m = seen ? 'verse2' : 'verse';
      }
      MODE.set(c, m);
    }
  }
  const capAt = (t) => CAPS.some((c) => t >= c.t0 && t < c.t1);

  // ---------------- layouts ----------------
  const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const CHIP_PAD = 118, CHIP_HY = 30;
  function cells(reg, seed) {
    const [x0, y0, x1, y1] = reg, ix0 = x0 + CHIP_PAD, ix1 = x1 - CHIP_PAD, iy0 = y0 + CHIP_HY + 6, iy1 = y1 - CHIP_HY;
    const cols = Math.max(1, Math.floor((ix1 - ix0) / 262) + 1), rows = Math.max(1, Math.floor((iy1 - iy0) / 92) + 1);
    const sx = cols > 1 ? (ix1 - ix0) / (cols - 1) : 0, sy = rows > 1 ? (iy1 - iy0) / (rows - 1) : 0;
    const out = [], r = M.rng(seed * 131 + 7), cx = (ix0 + ix1) / 2, cy = (iy0 + iy1) / 2;
    for (let j = 0; j < rows; j++) {
      const odd = j % 2 === 1 && cols > 1, nc = odd ? cols - 1 : cols;
      for (let i = 0; i < nc; i++) {
        const x = (cols > 1 ? ix0 + sx * i + (odd ? sx / 2 : 0) : cx) + (r() - 0.5) * 24;
        const y = (rows > 1 ? iy0 + sy * j : cy) + (r() - 0.5) * 10;
        out.push({ x, y, d: Math.hypot((x - cx) / 1.7, y - cy) + r() * 90 });
      }
    }
    out.sort((a, b) => a.d - b.d);
    return out;
  }
  function layout(mode, ids, seed, fixed) {
    const reg = R[mode].g, kind = R[mode].kind, pos = {}, edges = [];
    if (kind === 'none' || !ids.length) return { pos, edges };
    if (ids.length === 1 && ids[0] === HUB) { pos[HUB] = [960, 290]; return { pos, edges }; }
    if (kind === 'scatter') {
      const cs = cells(reg, seed);
      ids.forEach((id, k) => { const c = cs[k % cs.length]; pos[id] = [c.x, c.y]; });
      const r = M.rng(seed * 17 + 3);
      for (let k = 1; k < ids.length; k++) {
        const p = pos[ids[k]], ds = [];
        for (let j = 0; j < k; j++) { const q = pos[ids[j]]; ds.push([Math.hypot((p[0] - q[0]) * 0.8, p[1] - q[1]), j]); }
        ds.sort((a, b) => a[0] - b[0]);
        edges.push([ids[ds[0][1]], ids[k]]);
        if (ds[1] && (DENSE[mode] ? r() < 0.6 : r() < 0.18)) edges.push([ids[ds[1][1]], ids[k]]);
      }
    } else if (kind === 'rows') {
      const [x0, , x1] = reg, n = ids.length, nr = n > 12 ? 3 : n > 6 ? 2 : 1, per = Math.ceil(n / nr);
      const ys = nr === 3 ? [178, 236, 294] : nr === 2 ? [196, 270] : [236];
      ids.forEach((id, k) => {
        const row = Math.floor(k / per), i = k - row * per, cnt = Math.min(per, n - row * per);
        const ix0 = x0 + CHIP_PAD, iw = x1 - x0 - CHIP_PAD * 2;
        pos[id] = [cnt > 1 ? ix0 + iw * i / (cnt - 1) : (x0 + x1) / 2, ys[row]];
        if (i > 0) edges.push([ids[k - 1], id]);
        else if (row > 0) edges.push([ids[k - per], id]);
      });
    } else if (kind === 'pipe') {
      const [x0, y0, x1, y1] = reg, S = Math.min(4, ids.length), n = ids.length, r = M.rng(seed * 29 + 1);
      const ix0 = x0 + CHIP_PAD, iw = x1 - x0 - CHIP_PAD * 2;
      ids.forEach((id, k) => {
        const col = k % S, row = Math.floor(k / S), cnt = Math.floor((n - 1 - col) / S) + 1;
        const cy = (y0 + y1) / 2 + 6, sy = 96;
        pos[id] = [S > 1 ? ix0 + iw * col / (S - 1) : (x0 + x1) / 2, cy + (row - (cnt - 1) / 2) * sy];
        if (col > 0) { edges.push([ids[k - 1], id]); if (k - 1 - S >= 0 && r() < 0.45) edges.push([ids[k - 1 - S], id]); else if (k - 1 + S < n && r() < 0.35) edges.push([ids[k - 1 + S], id]); }
      });
    } else if (kind === 'converge') {
      for (const id of ids) { pos[id] = fixed[id]; if (id !== HUB) edges.push([HUB, id]); }
    }
    return { pos, edges };
  }

  // ---------------- graph events (built from the timeline at load) ----------------
  const EV = [];
  {
    let n = 1, seed = 1, ids = () => POOL.slice(0, n), converge = null, removalOrder = null;
    const push = (t, mode, list, extra = {}) => EV.push({ t, mode, ids: list, seed, ...extra });
    const dbIn = (a, b) => DB.filter((d) => d >= a && d < b);
    let firstTitle = true, firstV2 = true, firstOutro = true;
    for (const c of SEQ) {
      const m = MODE.get(c);
      if (m === 'title') {
        if (firstTitle) { push(-1, 'title', ids()); firstTitle = false; } else push(c.t0, 'title', ids());
        for (const d of dbIn(c.t0, c.t1 - 0.2)) { n = Math.min(4, n + 1); push(d - 0.03, 'title', ids()); }
      } else if (m === 'fact') {
        if (converge) push(c.t0, 'fact', [HUB], { merge: true });
        else push(c.t0, 'fact', ids());
      } else if (m === 'verse' || m === 'pre' || m === 'verse2' || m === 'bridge') {
        const cap = { verse: 7, pre: 9, verse2: 11, bridge: 12 }[m];
        if (m === 'verse2' && firstV2) { n = 6; seed++; firstV2 = false; }
        if (m === 'bridge') seed++;
        push(c.t0, m, ids());
        c.lines.forEach((l, i) => { if (i > 0 && n < cap) { n++; push(l.t0 - 0.05, m, ids()); } });
      } else if (m === 'chorus' || m === 'chorus2') {
        const cap = m === 'chorus' ? 15 : 17;
        seed++; n = Math.min(cap, n + 4); push(c.t0 - 0.03, m, ids());
        const re = c.lines[Math.min(3, c.lines.length - 1)].t0;
        for (const d of dbIn(c.t0 + 0.2, c.t1 - 0.2)) {
          if (d >= re - 0.1 && d < re + 1.2 && !c._re) { /* reflow once near line 4 */ }
          if (n < cap) { n++; push(d - 0.03, m, ids()); }
        }
        const rd = DB.find((d) => d >= re - 0.2);
        if (rd && rd < c.t1 - 0.5) { seed++; push(rd - 0.02, m, ids()); }
      } else if (m === 'call') {
        push(c.t0, 'call', ids());
      } else if (m === 'outro') {
        if (firstOutro) {
          firstOutro = false;
          const all = [HUB, ...ids()], cs = cells(R.outro.g, 99);
          converge = {}; all.forEach((id, k) => { const q = cs[k % cs.length]; converge[id] = [q.x, q.y]; });
          converge[HUB] = [960, 290];
          // the chip nearest the centre cell would sit on the hub: shift cell list by one
          all.forEach((id, k) => { if (id !== HUB) { const q = cs[(k) % cs.length]; converge[id] = [q.x, q.y]; } });
          removalOrder = all.filter((id) => id !== HUB).sort((a, b) => Math.hypot(converge[b][0] - 960, converge[b][1] - 290) - Math.hypot(converge[a][0] - 960, converge[a][1] - 290));
          let live = all.slice();
          push(c.t0, 'outro', live.slice(), { fixed: converge });
          const downs = dbIn(c.t0 + 0.5, c.t1 - 0.3);
          const per = Math.max(1, Math.ceil(removalOrder.length / Math.max(1, downs.length - 1)));
          let ri = 0;
          for (const d of downs) {
            if (ri >= removalOrder.length) break;
            const drop = removalOrder.slice(ri, ri + per); ri += per;
            live = live.filter((id) => !drop.includes(id));
            push(d - 0.03, 'outro', live.slice(), { fixed: converge, merge: true });
          }
        } else push(c.t0, 'outro', [HUB], { fixed: converge, merge: true });
      } else if (m === 'cta') {
        push(c.t0, 'cta', [], { cut: true });
      }
    }
    EV.sort((a, b) => a.t - b.t);
  }
  const evAt = (t) => { let k = 0; for (let i = 0; i < EV.length; i++) if (EV[i].t <= t) k = i; else break; return EV[k]; };

  // nodes & edges with visibility intervals and position keys
  const NODES = {}, EDGES = {};
  {
    let prev = new Set(), prevE = new Set();
    for (const ev of EV) {
      const { pos, edges } = layout(ev.mode, ev.ids, ev.seed, ev.fixed);
      ev.pos = pos;
      const hubPos = (ev.fixed && ev.fixed[HUB]) || [960, 290];
      for (const id of ev.ids) {
        const nd = NODES[id] || (NODES[id] = { ivs: [] });
        const p = pos[id];
        if (!prev.has(id)) nd.ivs.push({ tin: ev.t, tout: Infinity, kx: [[ev.t, p[0]]], ky: [[ev.t, p[1]]] });
        else { const iv = nd.ivs[nd.ivs.length - 1], lx = iv.kx[iv.kx.length - 1][1], ly = iv.ky[iv.ky.length - 1][1]; if (Math.abs(lx - p[0]) > 0.5 || Math.abs(ly - p[1]) > 0.5) { iv.kx.push([ev.t, p[0]]); iv.ky.push([ev.t, p[1]]); } }
      }
      const now = new Set(ev.ids);
      for (const id of prev) if (!now.has(id)) {
        const iv = NODES[id].ivs[NODES[id].ivs.length - 1];
        if (ev.merge) { iv.kx.push([ev.t, hubPos[0]]); iv.ky.push([ev.t, hubPos[1]]); iv.tout = ev.t + 0.3; iv.merge = true; }
        else { iv.tout = ev.t; iv.cut = !!ev.cut; }
      }
      const eSet = new Set();
      for (const [a, b] of edges) {
        const key = a < b ? a + '|' + b : b + '|' + a; if (eSet.has(key)) continue; eSet.add(key);
        const e = EDGES[key] || (EDGES[key] = { a: a < b ? a : b, b: a < b ? b : a, ivs: [] });
        if (!prevE.has(key)) e.ivs.push({ tin: ev.t + 0.08, tout: Infinity });
      }
      for (const key of prevE) if (!eSet.has(key)) { const e = EDGES[key]; e.ivs[e.ivs.length - 1].tout = ev.t + (ev.merge ? 0.05 : 0); }
      prev = now; prevE = eSet;
    }
  }
  const ivAt = (ivs, t, tail = 0.2) => { for (let i = ivs.length - 1; i >= 0; i--) { const v = ivs[i]; if (t >= v.tin && t < v.tout + tail) return v; } return null; };
  function nodeState(id, t) {
    const nd = NODES[id]; if (!nd) return null;
    const iv = ivAt(nd.ivs, t, 0.2); if (!iv) return null;
    const f = iv.merge ? 2.4 : 2.2;
    const x = M.track(t, iv.kx, 0.86, f), y = M.track(t, iv.ky, 0.86, f);
    const pin = iv.tin < 0 ? 1 : M.sp(t - iv.tin, 'snappy');
    let out = 0;
    if (t >= iv.tout) out = iv.cut ? 1 : M.ease.inExpo(M.map(t, iv.tout, iv.tout + 0.16));
    else if (iv.merge && t > iv.tout - 0.12) out = M.map(t, iv.tout - 0.12, iv.tout) * 0.7;
    return { x, y, pin, out, lt: t - iv.tin, iv };
  }
  const edgeReady = (e, t) => e.ivs.some((v) => t >= v.tin + 0.4 && t < v.tout);

  // ---------------- pulses (beat-driven walk, precomputed) ----------------
  const PULSES = [], MAIN = [];
  {
    const r = M.rng(4242), downSet = DB.map((d) => Math.round(d * 100));
    const isDown = (bt) => downSet.includes(Math.round(bt * 100));
    let cur = POOL[0], prv = null;
    const E = Object.values(EDGES);
    BEATS.forEach((bt, bi) => {
      const ev = evAt(bt), m = ev.mode; if (m === 'cta' || !ev.ids.length) return;
      const ready = E.filter((e) => edgeReady(e, bt) && ev.ids.includes(e.a) && ev.ids.includes(e.b));
      const fire = (a, b, main) => { const p = { t: bt - 0.03, a, b, main }; PULSES.push(p); if (main) MAIN.push(p); };
      if (m === 'outro') {
        const spokes = ready.filter((e) => e.a === HUB || e.b === HUB);
        for (let k = 0; k < Math.min(2, spokes.length); k++) { const e = spokes[Math.floor(r() * spokes.length)]; const o = e.a === HUB ? e.b : e.a; fire(o, HUB, k === 0); }
        cur = HUB; return;
      }
      if (m === 'call') { if (isDown(bt)) ready.forEach((e) => fire(e.a, e.b, false)); return; }
      const half = (m === 'verse' || m === 'verse2' || m === 'title' || m === 'fact') && bi % 2 === 1;
      if (!ev.ids.includes(cur)) cur = ev.ids[Math.floor(r() * ev.ids.length)];
      if (!half) {
        const nb = ready.filter((e) => e.a === cur || e.b === cur).map((e) => (e.a === cur ? e.b : e.a));
        const pool = nb.length > 1 ? nb.filter((x) => x !== prv) : nb;
        if (pool.length) { const nx = pool[Math.floor(r() * pool.length)]; fire(cur, nx, true); prv = cur; cur = nx; }
      }
      const extra = DENSE[m] ? 3 : (m === 'pre' || m === 'bridge') ? 1 : 0;
      for (let k = 0; k < extra && ready.length; k++) { const e = ready[Math.floor(r() * ready.length)]; r() < 0.5 ? fire(e.a, e.b, false) : fire(e.b, e.a, false); }
    });
  }
  function activeAt(t) {
    let id = POOL[0];
    for (let i = 0; i < MAIN.length; i++) { if (MAIN[i].t + TRAVEL <= t) id = MAIN[i].b; else break; }
    const ev = evAt(t); if (ev.mode === 'outro' || (ev.ids.length === 1 && ev.ids[0] === HUB)) return HUB;
    return id;
  }

  // ---------------- drawing helpers ----------------
  const chipW = (g, id) => M.measure(g, id, { size: id === HUB ? 36 : 28, family: MONO, weight: 500 }) + (id === HUB ? 76 : 56);
  function elbow(ax, ay, bx, by) {
    const pts = Math.abs(bx - ax) >= Math.abs(by - ay)
      ? [[ax, ay], [(ax + bx) / 2, ay], [(ax + bx) / 2, by], [bx, by]]
      : [[ax, ay], [ax, (ay + by) / 2], [bx, (ay + by) / 2], [bx, by]];
    let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return { pts, L };
  }
  function pathOf(g, pts) {
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const rr = Math.min(14, Math.hypot(x1 - x0, y1 - y0) / 2, Math.hypot(x2 - x1, y2 - y1) / 2);
      if (rr < 0.5) g.lineTo(x1, y1); else g.arcTo(x1, y1, x2, y2, rr);
    }
    g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
  }
  function header(g, x0, x1, y, label, a = 1) {
    if (a <= 0) return;
    g.globalAlpha = a;
    if (label) { const o = { size: 24, family: MONO, weight: 500, tracking: 0.04 }; M.text(g, fitHead(g, label, x1 - x0, o), x0, y, { ...o, color: P.mute }); }
    g.fillStyle = P.rule; g.fillRect(x0, y + 14, (x1 - x0), 1);
    g.globalAlpha = 1;
  }
  function cursor(g, x, y, size, on) { if (!on) return; g.fillStyle = P.mint; g.fillRect(x + 2, y - size * 0.78, size * 0.56, size * 0.96); }
  const blinkOn = (c) => (c.beatIdx < 0 ? true : c.beatIdx % 2 === 0);
  // keys are kebab-case so every part stays a readable word of the video
  const slug = (s) => (s || '').toLowerCase().replace(/^(the|a|an)\s+/, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  // a terminal line that is longer than its box scrolls: whole words drop off the front
  const fitTail = (g, str, maxW, o) => {
    if (M.measure(g, str, o) <= maxW) return str;
    const ws = str.split(' ');
    while (ws.length > 1 && M.measure(g, '… ' + ws.join(' '), o) > maxW) ws.shift();
    return '… ' + ws.join(' ');
  };
  const fitHead = (g, str, maxW, o) => {
    if (M.measure(g, str, o) <= maxW) return str;
    const ws = str.split(' ');
    while (ws.length > 1 && M.measure(g, ws.join(' ') + ' …', o) > maxW) ws.pop();
    return ws.join(' ') + ' …';
  };
  const TSLUG = slug(MAIN_TITLE.split(/\s+/).slice(0, 4).join(' '));
  const GRAPH_LABEL = 'live' + (TSLUG ? ' · ' + TSLUG : '');
  const countStr = (str, p) => str.replace(/\d+/g, (m) => (parseInt(m, 10) < 10 ? m : String(Math.round(parseInt(m, 10) * p)).padStart(m.length, '0')));

  // the lone hub grows so it holds the frame once everything has merged into it
  const ALONE = EV.filter((e) => e.ids.length === 1 && e.ids[0] === HUB).map((e) => e.t);
  const hubScale = (t) => { const k = ALONE.length && t >= ALONE[0] ? M.sp(t - ALONE[0], 'panel') : 0; return 1 + 0.35 * k; };
  // ---------------- graph render ----------------
  function drawGraph(g, c) {
    const t = c.t, ev = evAt(t), mode = ev.mode;
    const reg = R[mode].g;
    // header
    if (mode !== 'cta') header(g, reg[0], reg[2], reg[1] - 26, GRAPH_LABEL);
    const ST = {};
    for (const id of [...POOL, HUB]) { const s = nodeState(id, t); if (s) ST[id] = s; }
    // edges
    g.lineCap = 'round';
    for (const key in EDGES) {
      const e = EDGES[key], A = ST[e.a], B = ST[e.b]; if (!A || !B) continue;
      const iv = ivAt(e.ivs, t, 0.15); if (!iv) continue;
      const pin = M.e(t, iv.tin, iv.tin + 0.5, M.ease.outQuint), pout = t >= iv.tout ? M.map(t, iv.tout, iv.tout + 0.15) : 0;
      const { pts, L } = elbow(A.x, A.y, B.x, B.y);
      const a = Math.min(1 - A.out, 1 - B.out) * (1 - pout); if (a <= 0.01) continue;
      g.globalAlpha = a; g.strokeStyle = P.edge; g.lineWidth = 1.6;
      g.setLineDash([Math.max(0.1, L * pin), 1e5]); pathOf(g, pts); g.stroke(); g.setLineDash([]);
    }
    g.globalAlpha = 1;
    // pulses
    const arrive = {};
    for (let i = 0; i < PULSES.length; i++) {
      const p = PULSES[i]; if (p.t > t) break; const lt = t - p.t; if (lt > TRAVEL + 0.3) continue;
      const A = ST[p.a], B = ST[p.b]; if (!A || !B) continue;
      if (lt >= TRAVEL) { arrive[p.b] = Math.max(arrive[p.b] || 0, Math.exp(-(lt - TRAVEL) * 12) * (p.main ? 1 : 0.6)); continue; }
      const { pts, L } = elbow(A.x, A.y, B.x, B.y), seg = Math.min(90, L * 0.5);
      const head = M.ease.inOutCubic(lt / TRAVEL) * (L + seg);
      g.strokeStyle = p.main ? P.mint : P.ink; g.globalAlpha = p.main ? 1 : 0.55; g.lineWidth = p.main ? 3 : 2;
      g.setLineDash([seg, 1e5]); g.lineDashOffset = -(head - seg); pathOf(g, pts); g.stroke();
      g.setLineDash([]); g.lineDashOffset = 0; g.globalAlpha = 1;
    }
    // chips
    const act = activeAt(t);
    for (const id in ST) {
      const s = ST[id]; if (s.out >= 1) continue;
      const hub = id === HUB, fs = hub ? 36 : 28, w = chipW(g, id), h = hub ? 68 : 52;
      const ww = w * s.pin * (1 - s.out * 0.6), x = s.x - w / 2, y = s.y - h / 2;
      const on = id === act, fl = arrive[id] || 0;
      g.globalAlpha = 1 - s.out;
      g.save();
      if (hub) { const sc = hubScale(t); g.translate(s.x, s.y); g.scale(sc, sc); g.translate(-s.x, -s.y); }
      M.rr(g, x, y, ww, h, 6); g.fillStyle = P.chip; g.fill();
      g.lineWidth = on ? 2 : 1.5; g.strokeStyle = on ? P.mint : fl > 0.05 ? M.hex(P.ink, 0.25 + 0.6 * fl) : P.chipLine; g.stroke();
      g.save(); M.rr(g, x, y, ww, h, 6); g.clip();
      g.fillStyle = on ? P.mint : '#4A504C'; g.beginPath(); g.arc(x + (hub ? 26 : 22), s.y, hub ? 7 : 5, 0, M.TAU); g.fill();
      const nch = s.iv.tin < 0 ? id.length : Math.max(0, Math.floor((s.lt - 0.06) / 0.022));
      M.text(g, id.slice(0, nch), x + (hub ? 48 : 38), s.y + fs * 0.36, { size: fs, family: MONO, weight: 500, color: on ? P.ink : P.mute });
      g.restore(); g.restore();
    }
    g.globalAlpha = 1;
    return ST;
  }

  // ---------------- log panel ----------------
  const ALL_LINES = [];
  for (const c of SEQ) if (c.type === 'lyric') c.lines.forEach((l) => ALL_LINES.push(l));
  ALL_LINES.sort((a, b) => a.t0 - b.t0);
  ALL_LINES.forEach((l, i) => { const nx = ALL_LINES[i + 1]; l._done = Math.min(l.t1, nx ? nx.t0 : l.t1); });
  const ROUTE = new Map();
  for (const l of ALL_LINES) ROUTE.set(l, null);
  function drawLog(g, reg, t) {
    const [x0, y0, x1, y1] = reg;
    header(g, x0, x1, y0 - 26, 'rec');
    const done = ALL_LINES.filter((l) => l._done <= t);
    if (!done.length) return;
    const size = 24, lh = 34, maxW = x1 - x0 - 10;
    const ents = [];
    for (let i = done.length - 1; i >= 0 && ents.length < 6; i--) {
      const l = done[i]; if (!ROUTE.get(l)) ROUTE.set(l, activeAt(l._done));
      const rows = M.wrap(g, '> ' + l.text.toLowerCase(), maxW, { size, family: MONO, weight: 400 });
      ents.unshift({ l, rows, h: (rows.length + 1) * lh + 10 });
    }
    const last = ents[ents.length - 1], sc = (1 - M.sp(t - last.l._done, 'ui')) * last.h;
    let y = y1 + sc;
    g.save(); g.beginPath(); g.rect(x0 - 10, y0 + 4, x1 - x0 + 20, y1 - y0 - 4); g.clip();
    for (let k = ents.length - 1; k >= 0; k--) {
      const e = ents[k]; y -= e.h; if (y + e.h < y0) break;
      const age = ents.length - 1 - k, a = age === 0 ? 1 : age === 1 ? 0.85 : 0.7;
      g.globalAlpha = a;
      e.rows.forEach((r, i) => M.text(g, r, x0 + (i ? 28 : 0), y + lh * (i + 1), { size, family: MONO, weight: 400, color: P.mute }));
      const ry = y + lh * (e.rows.length + 1);
      const w0 = M.text(g, '  ok  → ', x0, ry, { size, family: MONO, weight: 400, color: P.mute });
      M.text(g, ROUTE.get(e.l) || POOL[0], x0 + w0, ry, { size, family: MONO, weight: 500, color: P.ink });
    }
    g.restore(); g.globalAlpha = 1;
  }

  // ---------------- lyric display ----------------
  function fitLyric(g, line, reg, hero) {
    const maxW = reg[2] - reg[0], maxH = reg[3] - reg[1] - 70;
    const sizes = hero ? [210, 190, 170, 150, 134, 120, 112] : [150, 138, 126, 116, 110];
    for (const rowsMax of [2, 3]) for (const s of sizes) {
      const lay = M.layoutWords(g, line.words, { size: s, family: DISP, weight: 700, tracking: -0.025, maxW, lineH: 1.0 });
      if (lay.rows <= rowsMax && (lay.rows - 1) * s + s * 0.95 <= maxH) return { lay, size: s };
    }
    // long lines (no song tuned for them): more rows at smaller, still display, sizes
    let lay, s;
    for (s of [100, 92, 84, 76, 70]) {
      lay = M.layoutWords(g, line.words, { size: s, family: DISP, weight: 700, tracking: -0.025, maxW, lineH: 1.0 });
      if ((lay.rows - 1) * s + s * 0.95 <= maxH) break;
    }
    return { lay, size: s };
  }
  function typedCount(line, t) {
    let n = 0;
    for (let i = 0; i < line.words.length; i++) {
      const w = line.words[i], st = w.s - 0.07; if (t < st) break;
      const nx = line.words[i + 1], full = nx && t >= nx.s - 0.07;
      n += (i ? 1 : 0) + (full ? w.w.length : Math.min(w.w.length, Math.floor((t - st) / 0.022) + 1));
    }
    return n;
  }
  function drawLine(g, c, line, reg, hero, alpha, dy) {
    const { t } = c;
    const { lay, size } = fitLyric(g, line, reg, hero);
    const lastBase = reg[3] - size * 0.2, firstBase = lastBase - (lay.rows - 1) * size;
    const cmdY = firstBase - size * 0.74 - 34;
    g.save(); g.globalAlpha = alpha; g.translate(0, dy);
    // command line
    const str = line.words.map((w) => w.w).join(' ').toLowerCase(), n = typedCount(line, t);
    const pw = M.text(g, '> ', reg[0], cmdY, { size: 30, family: MONO, weight: 500, color: P.mute });
    const tw = M.text(g, fitTail(g, str.slice(0, n), reg[2] - reg[0] - pw - 30, { size: 30, family: MONO, weight: 400 }), reg[0] + pw, cmdY, { size: 30, family: MONO, weight: 400, color: P.ink });
    const typing = n < str.length && n > 0;
    cursor(g, reg[0] + pw + tw, cmdY, 30, typing || blinkOn(c));
    // big words
    let cur = -1; line.words.forEach((w, i) => { if (t >= w.s - 0.06) cur = i; });
    const lineDone = t > line.t1 + 0.05;
    lay.forEach((w, i) => {
      const x = reg[0] + w.x, y = firstBase + w.y, lt = t - w.s + 0.06;
      if (lt < 0) { M.text(g, w.w, x, y, { size, family: DISP, weight: 700, tracking: -0.025, color: P.ghost }); return; }
      const p = M.sp(lt, 'snappy');
      g.save(); g.beginPath(); g.rect(x - 10, y - size * 0.95, w.width + 30, size * 1.25); g.clip();
      const col = i === cur && !lineDone ? P.mint : P.ink;
      M.text(g, w.w, x, y + (1 - p) * size * 0.32, { size, family: DISP, weight: 700, tracking: -0.025, color: col });
      g.restore();
    });
    g.restore();
  }

  // ---------------- cta text and command, from the cue (title of the video when the cue is bare) ----------------
  const ctaText = (cue) => cue.text || MAIN_TITLE || HUB;
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const p2 = (n) => String(n).padStart(2, '0');
  function isoDate(str) {
    let m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(str); if (m) return m[0];
    m = /\b([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/i.exec(str); if (m && MON[m[1].toLowerCase()]) return `${m[3]}-${p2(MON[m[1].toLowerCase()])}-${p2(m[2])}`;
    m = /\b(\d{1,2})\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})\b/i.exec(str); if (m && MON[m[2].toLowerCase()]) return `${m[3]}-${p2(MON[m[2].toLowerCase()])}-${p2(m[1])}`;
    return '';
  }
  function ctaCmd(cue) {
    const date = String(cue.date || '').trim(), dm = /^(.*?)\s*\b(?:by|before|until|on)\b\s*(.*)$/i.exec(date);
    const kick = toks(cue.kicker);
    // the verb: from the date ("APPLY BY ..."), else a short kicker ("Apply now"), else the cta text itself
    let verb = dm && dm[1] ? slug(dm[1]) : '';
    if (!verb && kick.length && kick.length <= 3) verb = kick[0];
    if (!verb) verb = slug(ctaText(cue).split('|')[0].split(/\s+/).slice(0, 4).join(' ')) || HUB;
    const when = date ? (isoDate(date) || slug(dm ? dm[2] : date)) : '';
    return verb + (when ? ' --by ' + when : '');
  }

  const FIRST_T = TL.cues.length ? Math.min(...TL.cues.map((q) => q.t0)) : Infinity;
  const HOLD_TEXT = MAIN_TITLE || (ALL_LINES[0] && ALL_LINES[0].text) || '';
  const HOLD = { type: 'title', t0: 0, t1: FIRST_T, text: HOLD_TEXT, kicker: '', sub: '' };

  // ---------------- cues ----------------
  window.STYLE = {
    name: 'signal',
    fonts: [`700 100px "${DISP}"`, `500 30px "${DISP}"`, `400 30px "${MONO}"`, `500 30px "${MONO}"`, `700 30px "${MONO}"`,
      `400 30px "${UI}"`, `500 30px "${UI}"`, `600 30px "${UI}"`],
    bg(g, c) {
      const { t } = c, ev = evAt(t), m = ev.mode;
      g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
      // grid evolves by section
      g.fillStyle = P.grid;
      const dense = DENSE[m] || m === 'call';
      const step = dense ? 48 : 96;
      if (m === 'bridge') {
        for (let x = MG; x <= W - MG + 1; x += 96) g.fillRect(x, 0, 1, H);
        // pipeline stage lanes
        const reg = R.bridge.g, S = 4, iw = reg[2] - reg[0] - CHIP_PAD * 2;
        for (let s = 0; s < S; s++) { const cx = reg[0] + CHIP_PAD + iw * s / (S - 1); g.fillStyle = P.grid2; g.fillRect(cx - 115, reg[1] - 6, 230, reg[3] - reg[1] + 6); }
      } else if (m === 'outro' || m === 'cta') {
        const k = m === 'cta' ? 1 : M.map(t, ev.t, ev.t + 12);
        for (let x = MG; x <= W - MG + 1; x += 96) { const d = Math.abs(x - 960) / 864; g.globalAlpha = 1 - k * d * 0.85; g.fillRect(x, 0, 1, H); }
        for (let y = MG; y <= H - MG + 1; y += 96) { const d = Math.abs(y - 540) / 444; g.globalAlpha = 1 - k * d * 0.85; g.fillRect(0, y, W, 1); }
        g.globalAlpha = 1;
      } else {
        for (let x = MG; x <= W - MG + 1; x += step) g.fillRect(x, 0, 1, H);
        for (let y = MG; y <= H - MG + 1; y += step) g.fillRect(0, y, W, 1);
        if (dense) { // downbeat: one grid row lights and travels down a step
          const di = M.lastOf(DB, t), lt = di >= 0 ? t - DB[di] : 9;
          if (lt < 0.5) { g.fillStyle = '#26302B'; const yy = MG + (di * 5 % 18) * 48; g.globalAlpha = 1 - lt / 0.5; g.fillRect(0, yy, W, 1); g.globalAlpha = 1; }
        }
      }
      drawGraph(g, c);
      // before the first cue the frame is never just a graph: the video's title waits on the command line
      if (t < FIRST_T - 0.12 && HOLD_TEXT) window.STYLE.cues.title(g, HOLD, { ...c, lt: t, dur: FIRST_T - 0.12 });
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c, reg = R.title.txt;
        const out = M.ease.inExpo(M.map(lt, dur - 0.22, dur));
        const maxW = reg[2] - reg[0];
        const words = cue.text.split(' ');
        let rows, size;
        let fits = false;
        for (const s of [250, 220, 200, 180, 160, 140]) {
          rows = M.wrap(g, cue.text, maxW, { size: s, family: DISP, weight: 700, tracking: -0.03 });
          size = s; if (rows.length <= 2 && (rows.length - 1) * s * 0.98 + s * 0.75 <= 330) { fits = true; break; }
        }
        // a long title: more rows, smaller, still clear of the graph above
        if (!fits) for (const s of [128, 116, 104, 96, 88, 80]) {
          rows = M.wrap(g, cue.text, maxW, { size: s, family: DISP, weight: 700, tracking: -0.03 });
          size = s; if ((rows.length - 1) * s * 0.98 + s * 0.75 <= 340) break;
        }
        const lastBase = reg[3] - 20, firstBase = lastBase - (rows.length - 1) * size * 0.98;
        const cmdY = firstBase - size * 0.72 - 46;
        g.globalAlpha = 1 - out;
        const kick = (cue.kicker || '').toLowerCase();
        const kn = t < 0.05 ? kick.length : Math.min(kick.length, Math.floor((lt + (cue.t0 <= 0 ? 99 : 0)) / 0.02));
        const pw = M.text(g, '> ', reg[0], cmdY, { size: 30, family: MONO, weight: 500, color: P.mute });
        const kw = M.text(g, fitTail(g, kick.slice(0, kn), maxW - pw - 30, { size: 30, family: MONO, weight: 400 }), reg[0] + pw, cmdY, { size: 30, family: MONO, weight: 400, color: P.ink });
        // display type types on, one cursor moving through it
        const total = rows.join('').length, tStart = 0.18, cps = Math.max(22, total / 0.75);
        let nTyped = cue.t0 <= 0 ? 999 : Math.floor(Math.max(0, lt - tStart) * cps), curX = null, curY = null;
        rows.forEach((r, i) => {
          const y = firstBase + i * size * 0.98, k = Math.max(0, Math.min(r.length, nTyped));
          const w = M.text(g, r.slice(0, k), reg[0] - 4, y, { size, family: DISP, weight: 700, tracking: -0.03, color: P.ink });
          if (nTyped >= 0 && (nTyped <= r.length || i === rows.length - 1)) { if (curX === null) { curX = reg[0] - 4 + w + size * 0.04; curY = y; } }
          nTyped -= r.length;
        });
        const typingDone = cue.t0 <= 0 || lt - tStart > total / cps;
        if (!typingDone && curX !== null && lt > tStart) { g.fillStyle = P.mint; g.fillRect(curX, curY - size * 0.72, size * 0.08, size * 0.74); }
        cursor(g, reg[0] + pw + kw, cmdY, 30, !typingDone ? false : blinkOn(c));
        if (cue.sub) {
          const a = cue.t0 <= 0 ? 1 : M.e(lt, 0.9, 1.3);
          g.globalAlpha = a * (1 - out);
          M.text(g, cue.sub, reg[0], lastBase + 82, { size: 36, family: UI, weight: 500, color: P.mute });
        }
        g.globalAlpha = 1;
      },

      lyric(g, cue, c) {
        const { t } = c, m = MODE.get(cue), reg = R[m].txt;
        if (R[m].log) drawLog(g, R[m].log, t);
        const li = M.lineAt(cue, t), line = cue.lines[li];
        const hero = !!cue.hero;
        const holdEnd = (l, i) => { const nx = cue.lines[i + 1]; return Math.min(nx ? nx.t0 - 0.02 : cue.t1 - 0.12, l.t1 + 1.6); };
        // previous line exiting (fast)
        if (li > 0) {
          const pl = cue.lines[li - 1], pe = holdEnd(pl, li - 1);
          if (t >= pe && t < pe + 0.14) drawLine(g, c, pl, reg, hero, 1 - M.map(t, pe, pe + 0.14), -M.e(t, pe, pe + 0.14, M.ease.inCubic) * 40);
        }
        if (!line || t < line.t0 - 0.25) return;
        const end = holdEnd(line, li);
        if (t >= end + 0.14) return;
        const ex = t >= end ? M.map(t, end, end + 0.14) : 0;
        const pin = M.e(t, line.t0 - 0.25, line.t0 + 0.05, M.ease.outCubic);
        drawLine(g, c, line, reg, hero, (t >= end ? 1 - ex : pin), -M.ease.inCubic(ex) * 40 + (1 - pin) * 14);
      },

      fact(g, cue, c) {
        const { lt, dur } = c, reg = R.fact.txt;
        const out = M.ease.inExpo(M.map(lt, dur - 0.22, dur));
        g.globalAlpha = 1 - out;
        const x0 = reg[0], x1 = reg[2];
        const key = slug(cue.kicker) || slug((cue.label || '').split(' ').slice(0, 2).join(' '));
        const keyY = reg[1] + 40;
        const kn = Math.floor(M.clamp(lt / 0.02, 0, key.length));
        M.text(g, key.slice(0, kn), x0, keyY, { size: 32, family: MONO, weight: 500, color: P.mint });
        g.fillStyle = P.rule; g.fillRect(x0, keyY + 20, (x1 - x0) * M.e(lt, 0, 0.5), 1);
        const size = Math.min(M.fit(g, cue.big, x1 - x0 - 30, { family: DISP, weight: 700, tracking: -0.03 }, 100, 240), 240);
        const vY = keyY + 40 + size * 0.78;
        // scan bar: settles on the value row
        const by = M.lerp(keyY - 30, vY - size * 0.82, M.sp(lt - 0.05, 'snappy')), bh = M.lerp(44, size * 1.0, M.sp(lt - 0.05, 'snappy'));
        g.fillStyle = M.hex(P.mint, 0.07); g.fillRect(x0 - 24, by, x1 - x0 + 48, bh);
        g.fillStyle = P.mint; g.fillRect(x0 - 24, by, 4, bh);
        const p = M.e(lt, 0.08, 0.5, M.ease.outCubic);
        g.save(); g.beginPath(); g.rect(x0 - 20, vY - size * 0.9, x1 - x0 + 40, size * 1.15); g.clip();
        M.text(g, countStr(cue.big, p), x0, vY + (1 - M.sp(lt - 0.04, 'snappy')) * size * 0.3, { size, family: DISP, weight: 700, tracking: -0.03, color: P.ink });
        g.restore();
        let y = vY + 92;
        const la = M.e(lt, 0.3, 0.6);
        g.globalAlpha = la * (1 - out);
        if (cue.label) M.wrap(g, cue.label, x1 - x0, { size: 46, family: UI, weight: 500 }).forEach((l) => { M.text(g, l, x0, y, { size: 46, family: UI, weight: 500, color: P.ink }); y += 58; });
        if (cue.note) M.text(g, '// ' + cue.note, x0, y + 10, { size: 30, family: MONO, weight: 400, color: P.mute });
        g.globalAlpha = 1;
      },

      facts(g, cue, c) {
        const { t, lt, dur } = c, reg = R.fact.txt, x0 = reg[0], x1 = reg[2];
        const out = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
        g.globalAlpha = 1 - out;
        const ks = slug(cue.kicker);
        header(g, x0, x1, reg[1] + 26, (cue.kicker || '').toLowerCase());
        const top = reg[1] + 70, rowH = Math.min(118, Math.floor((H - MG - top) / Math.max(1, cue.items.length))), rs = rowH / 118;
        const i = M.lastOf(cue.items, t);
        // scan bar tracks the newest row
        if (i >= 0) {
          const keys = cue.items.map((it, k) => [it.t, top + k * rowH]);
          const by = M.track(t, keys, 0.85, 3.2);
          g.fillStyle = M.hex(P.mint, 0.07); g.fillRect(x0 - 24, by, x1 - x0 + 48, rowH - 10);
          g.fillStyle = P.mint; g.fillRect(x0 - 24, by, 4, rowH - 10);
        }
        cue.items.forEach((it, k) => {
          const rl = t - it.t; if (rl < 0) return;
          const y = top + k * rowH, base = y + rowH * 0.66;
          const ko = { size: Math.min(32, Math.max(24, 32 * rs)), family: MONO, weight: 500 };
          const ls = slug(it.label), key = ls === ks || !ks ? ls : ks + '.' + ls;
          const kn = Math.floor(M.clamp(rl / 0.012, 0, key.length));
          const kw = M.text(g, key.slice(0, kn), x0, base - 8 * rs, { ...ko, color: k === i ? P.mint : P.mute });
          const bs = Math.min(100 * rs, M.fit(g, it.big, x1 - x0 - M.measure(g, key, ko) - 48, { family: DISP, weight: 700, tracking: -0.02 }, 40, 100));
          const p = M.e(rl, 0.02, 0.4, M.ease.outCubic), sp = M.sp(rl, 'snappy');
          g.save(); g.beginPath(); g.rect(x0, y, x1 - x0, rowH); g.clip();
          M.text(g, countStr(it.big, p), x1, base + 16 * rs + (1 - sp) * 50 * rs, { size: bs, family: DISP, weight: 700, tracking: -0.02, color: P.ink, align: 'right' });
          g.restore();
          g.fillStyle = P.rule; g.fillRect(x0, y + rowH - 4, (x1 - x0) * M.e(rl, 0, 0.3), 1);
        });
        g.globalAlpha = 1;
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const p = M.sp(lt, 'panel'), out = M.ease.inExpo(M.map(lt, dur - 0.22, dur));
        const tag = 'note', tw = M.measure(g, tag, { size: 24, family: MONO, weight: 500 }) + 28, maxTx = W - 2 * MG - tw - 52;
        // long captions: a little smaller, then two rows (box grows up from the same bottom edge)
        const fs = M.measure(g, cue.text, { size: 34, family: UI, weight: 500 }) <= maxTx ? 34 : Math.max(28, Math.min(34, M.fit(g, cue.text, maxTx, { family: UI, weight: 500 }, 28, 34)));
        const tro = { size: fs, family: UI, weight: 500 };
        const rows = M.measure(g, cue.text, tro) <= maxTx ? [cue.text] : M.wrap(g, cue.text, maxTx, tro);
        const txw = Math.max(...rows.map((r) => M.measure(g, r, tro)));
        const h = 66 + (rows.length - 1) * 44, y = 970 - h + (rows.length > 1 ? 14 : 0), x = MG;
        const w = tw + txw + 52;
        g.globalAlpha = 1 - out;
        g.save(); g.beginPath(); g.rect(x - 2, y - 2, (w + 4) * p, h + 4); g.clip();
        M.rr(g, x, y, w, h, 6); g.fillStyle = '#141816'; g.fill(); g.strokeStyle = P.chipLine; g.lineWidth = 1.5; g.stroke();
        M.rr(g, x + 12, y + 14, tw, 38, 4); g.strokeStyle = P.mute; g.lineWidth = 1.2; g.stroke();
        M.text(g, tag, x + 12 + 14, y + 33 + 8, { size: 24, family: MONO, weight: 500, color: P.mute });
        rows.forEach((r, k) => M.text(g, r, x + tw + 34, y + 33 + 12 + k * 44, { ...tro, color: P.ink }));
        g.restore(); g.globalAlpha = 1;
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        // the last node ("team") opens into the command card
        const hubS = nodeState(HUB, cue.t0 - 0.001);
        const sx = hubS ? hubS.x : 960, sy = hubS ? hubS.y : 290, sw = chipW(g, HUB) * hubScale(cue.t0), sh = 68 * hubScale(cue.t0);
        const cw = 1400, chh = 800, cx0 = (W - cw) / 2, cy0 = (H - chh) / 2;
        const e = M.e(lt, 0.0, 0.5, M.ease.inOutQuart);
        const x = M.lerp(sx - sw / 2, cx0, e), y = M.lerp(sy - sh / 2, cy0, e), w = M.lerp(sw, cw, e), h = M.lerp(sh, chh, e);
        M.rr(g, x, y, w, h, M.lerp(6, 10, e)); g.fillStyle = P.chip; g.fill(); g.strokeStyle = e < 1 ? P.mint : P.chipLine; g.lineWidth = e < 1 ? 2 : 1.5; g.stroke();
        if (lt < 0.3) { g.globalAlpha = 1 - lt / 0.3; M.text(g, HUB, x + 48 * hubScale(cue.t0), y + h / 2 + 17, { size: 36 * hubScale(cue.t0), family: MONO, weight: 500, color: P.ink }); g.globalAlpha = 1; }
        if (e < 1) return;
        const px = cx0 + 72, pr = cx0 + cw - 72;
        let yy = cy0 + 86;
        // kicker
        const kick = (cue.kicker || '').toLowerCase(), kn = Math.floor(M.clamp((lt - 0.5) / 0.012, 0, kick.length));
        M.text(g, kick.slice(0, kn), px, yy, { size: 26, family: MONO, weight: 500, color: P.mute });
        g.fillStyle = P.rule; g.fillRect(px, yy + 22, (pr - px) * M.e(lt, 0.5, 1.0), 1);
        // display title, types on
        yy += 150;
        const DO = { family: DISP, weight: 700, tracking: -0.03 };
        let lines = ctaText(cue).split('|').map((s) => s.trim()).filter(Boolean);
        if (!lines.length) lines = [''];
        lines = lines.flatMap((l) => (M.measure(g, l, { ...DO, size: 72 }) > pr - px ? M.wrap(g, l, pr - px, { ...DO, size: 72 }) : [l]));
        const size = Math.min(130, ...lines.map((l) => (l ? M.fit(g, l, pr - px, DO, 60, 130) : 130)));
        let n = Math.floor(Math.max(0, lt - 0.6) * 40);
        lines.forEach((l, i) => {
          const k = M.clamp(n, 0, l.length); n -= l.length;
          M.text(g, l.slice(0, k), px - 3, yy + i * size * 0.98, { size, family: DISP, weight: 700, tracking: -0.03, color: P.ink });
        });
        yy += (lines.length - 1) * size * 0.98 + 70;
        // command row
        const cmd = ctaCmd(cue), cy = yy + 70;
        const cfs = Math.min(56, M.fit(g, '$ ' + cmd + '  ', pr - px - 64, { family: MONO, weight: 700 }, 30, 56));
        const ca = M.e(lt, 1.3, 1.6);
        g.globalAlpha = ca;
        M.rr(g, px, yy, pr - px, 104, 6); g.fillStyle = '#0D100E'; g.fill(); g.strokeStyle = P.chipLine; g.lineWidth = 1.5; g.stroke();
        g.globalAlpha = 1;
        const cn = Math.floor(M.clamp((lt - 1.5) / 0.04, 0, cmd.length));
        if (ca > 0) {
          const by = cy + (56 - cfs) * 0.36;
          const pw = M.text(g, '$ ', px + 32, by, { size: cfs, family: MONO, weight: 500, color: P.mute });
          const s = cmd.slice(0, cn), sp = s.indexOf(' ');
          let w1 = M.text(g, sp < 0 ? s : s.slice(0, sp), px + 32 + pw, by, { size: cfs, family: MONO, weight: 700, color: P.ink });
          if (sp >= 0) w1 += M.text(g, s.slice(sp), px + 32 + pw + w1, by, { size: cfs, family: MONO, weight: 400, color: P.ink });
          cursor(g, px + 32 + pw + w1 + 4, by, cfs, cn < cmd.length || blinkOn(c));
        }
        yy += 104 + 70;
        // date + facts
        const da = M.e(lt, 2.5, 2.9);
        g.globalAlpha = da;
        if (cue.date) { g.fillStyle = P.mint; g.beginPath(); g.arc(px + 9, yy - 14, 9, 0, M.TAU); g.fill(); M.text(g, cue.date, px + 34, yy, { size: 42, family: UI, weight: 600, color: P.ink }); }
        g.globalAlpha = 1;
        if (cue.sub) {
          const items = cue.sub.split('·').map((s) => s.trim()).filter(Boolean), so = { size: 30, family: UI, weight: 400 };
          // two columns when every item fits one, else one column, wrapping
          const two = items.length > 1 && items.every((it) => M.measure(g, it, so) <= (pr - px) / 2 - 50), colW = two ? (pr - px) / 2 : pr - px;
          let iy = yy + (cue.date ? 66 : 0);
          items.forEach((it, i) => {
            const a = M.e(lt, 2.9 + i * 0.12, 3.3 + i * 0.12); g.globalAlpha = a;
            const ix = px + (two ? (i % 2) * colW : 0), rows = M.wrap(g, it, colW - 50, so);
            M.text(g, '—', ix, iy, { size: 30, family: MONO, weight: 400, color: P.mute });
            rows.forEach((r, k) => M.text(g, r, ix + 34, iy + k * 40, { ...so, color: P.mute }));
            if (!two || i % 2 === 1 || i === items.length - 1) iy += 46 + (rows.length - 1) * 40;
          });
          g.globalAlpha = 1;
        }
      },
    },
    post(g, c) { c.M.grain(g, c.W, c.H, c.frame, 0.025); },
  };
})();
