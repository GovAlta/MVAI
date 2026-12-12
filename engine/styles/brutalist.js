/* STYLE: brutalist — neo-brutalist poster.
 * Cream F4F1EA ground, ink 121212, flat blocks blue 2D5BFF / yellow FFD400 as surfaces.
 * ONE accent: orange FF5A1F means "the hero" (the sung hero word, the key number, the deadline).
 * Atoms: 4 px black borders, 8 px hard offset shadows (no blur), zero radius.
 * Type: Archivo Black (lyrics/titles), Dela Gothic One (numbers), Archivo 700/800 (labels).
 * Motion: hard cuts, cards "thunk" (lifted 3 frames, then pressed), words fill on their timestamp with a
 * 2-frame squash, stickers squash on every downbeat, background blocks re-slot on downbeats (steps(3)).
 */
(function () {
  const P = {
    cream: '#F4F1EA', ink: '#121212', orange: '#FF5A1F', blue: '#2D5BFF', yellow: '#FFD400',
    card: '#FFFDF7', ghost: 'rgba(18,18,18,0.50)', ghostY: 'rgba(18,18,18,0.78)',
  };
  const D = 'Archivo Black', N = 'Dela Gothic One', U = 'Archivo';
  const MG = 96, W0 = 1920, H0 = 1080, FPS = 30;
  const BORDER = 4, SHADOW = 8;
  // hero words come from the content (M.hero: key terms, hook words, fact words, numbers), never a style word list
  const isHero = (w) => M.hero(w);
  const fr = (lt) => Math.floor(lt * FPS + 1e-6);           // whole frames since an event

  // ---------- atoms ----------
  // unsung / not-yet-landed word: a faint ink tint inside a dark outline, readable on white and on yellow cards
  function ghostText(g, str, x, y, size, onYellow) {
    M.text(g, str, x, y, { size, family: D, tracking: -0.02, stroke: onYellow ? P.ghostY : P.ghost, lineWidth: 4,
      color: onYellow ? 'rgba(18,18,18,0.24)' : 'rgba(18,18,18,0.10)' });
  }
  function box(g, x, y, w, h, fill, o = {}) {
    const s = o.shadow ?? SHADOW;
    if (s > 0) { g.fillStyle = o.shadowColor || P.ink; g.fillRect(x + s, y + s, w, h); }
    g.fillStyle = fill; g.fillRect(x, y, w, h);
    if (o.border !== false) { g.strokeStyle = P.ink; g.lineWidth = BORDER; g.strokeRect(x + BORDER / 2, y + BORDER / 2, w - BORDER, h - BORDER); }
  }
  // "thunk" landing: frames 0-2 lifted (offset up-left, long shadow), then pressed flat
  function thunk(lt) {
    const f = fr(lt);
    if (f < 0) return null;
    if (f === 0) return { dx: -14, dy: -14, s: 22, sx: 1.03, sy: 1.03 };
    if (f === 1) return { dx: -6, dy: -6, s: 14, sx: 1.0, sy: 0.97 };
    return { dx: 0, dy: 0, s: SHADOW, sx: 1, sy: 1 };
  }
  // 2-frame squash after an impact
  function squash(lt, k = 1) { const f = fr(lt); const a = f === 0 ? [1.2, 0.74] : f === 1 ? [1.08, 0.9] : [1, 1]; return [1 + (a[0] - 1) * k, 1 + (a[1] - 1) * k]; }
  function lastDown(t) { const D_ = M.A.downbeats; const i = M.lastOf(D_, t); return i < 0 ? -1e9 : D_[i]; }
  function firstBeatAfter(t) { const b = M.A.beats; for (let i = 0; i < b.length; i++) if (b[i] >= t) return b[i]; return t; }

  function starPath(g, r, n, inner) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, rr = i % 2 ? r * inner : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.closePath();
  }
  // sticker: pure shapes only. Lands at `land`, then squashes on every downbeat. Rotation steps on beats.
  function sticker(g, t, land, cx, cy, r, seed, fill) {
    if (t < land) return;
    const rnd = M.rng(seed), kind = Math.floor(rnd() * 3), rot0 = (rnd() - 0.5) * 0.6;
    const imp = Math.max(land, lastDown(t));
    const [sx, sy] = squash(t - imp);
    const bi = Math.max(0, M.beatIndex(t) - M.beatIndex(land));
    const rot = rot0 + (bi % 2 ? 0.12 : -0.04);
    g.save(); g.translate(cx, cy + r * (1 - sy)); g.rotate(rot); g.scale(sx, sy);
    g.lineJoin = 'miter';
    const shape = () => {
      if (kind === 0) starPath(g, r, 12, 0.68);
      else if (kind === 1) starPath(g, r, 8, 0.5);
      else { g.beginPath(); g.arc(0, 0, r * 0.9, 0, M.TAU); }
    };
    g.save(); g.translate(SHADOW, SHADOW); shape(); g.fillStyle = P.ink; g.fill(); g.restore();
    shape(); g.fillStyle = fill; g.fill(); g.lineWidth = BORDER; g.strokeStyle = P.ink; g.stroke();
    // inner mark
    g.strokeStyle = P.ink; g.lineWidth = 6; g.lineCap = 'square';
    if (kind === 2) { for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 4); g.beginPath(); g.moveTo(-r * 0.45, 0); g.lineTo(r * 0.45, 0); g.stroke(); g.restore(); } }
    else { g.beginPath(); g.arc(0, 0, r * 0.28, 0, M.TAU); g.fillStyle = P.ink; g.fill(); }
    g.restore();
  }
  function tag(g, str, x, y, o = {}) {           // black label slab with cream type; y = top
    const size = o.size || 26, wt = M.measure(g, str, { size, family: U, weight: 800, tracking: 0.12 });
    const w = wt + 36, h = size + 24, ax = o.right ? x - w : x;
    g.fillStyle = o.fill || P.ink; g.fillRect(ax, y, w, h);
    M.text(g, str, ax + 18, y + h / 2 + size * 0.36, { size, family: U, weight: 800, tracking: 0.12, color: o.color || P.cream });
    return w;
  }

  // ---------- background: ground + hatch + slotting blocks ----------
  let hatchCache = {};
  function hatch(g, color, alpha) {
    const k = color + alpha;
    if (!hatchCache[k]) {
      const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
      x.strokeStyle = M.hex(color, alpha); x.lineWidth = 3;
      for (const o of [-32, 0, 32]) { x.beginPath(); x.moveTo(o, 32); x.lineTo(o + 32, 0); x.stroke(); }
      hatchCache[k] = c;
    }
    g.fillStyle = g.createPattern(hatchCache[k], 'repeat'); g.fillRect(0, 0, W0, H0);
  }
  const SCENES = {
    verse: { ground: P.cream, hatch: [P.ink, 0.06], blocks: [P.yellow, P.blue], card: P.card, shadow: P.ink, every: 2, tilt: 0, stick: P.yellow },
    pre: { ground: P.yellow, hatch: [P.ink, 0.07], blocks: [P.blue, P.cream], card: P.card, shadow: P.ink, every: 2, tilt: 0.012, stick: P.blue },
    chorus: { ground: P.blue, hatch: [P.cream, 0.10], blocks: [P.yellow, P.cream], card: P.yellow, shadow: P.ink, every: 1, tilt: 0.022, stick: P.cream },
    call: { ground: P.yellow, hatch: [P.ink, 0.08], blocks: [P.blue], card: P.card, shadow: P.ink, every: 1, tilt: -0.02, stick: P.blue },
    bridge: { ground: P.ink, hatch: [P.cream, 0.07], blocks: [P.blue, P.yellow], card: P.card, shadow: P.yellow, every: 2, tilt: 0.012, stick: P.yellow },
    outro: { ground: P.yellow, hatch: [P.ink, 0.08], blocks: [P.blue, P.cream], card: P.card, shadow: P.ink, every: 1, tilt: 0.022, stick: P.blue },
    title: { ground: P.cream, hatch: [P.ink, 0.06], blocks: [P.blue, P.yellow], every: 2, stick: P.yellow },
    fact: { ground: P.cream, hatch: [P.ink, 0.06], blocks: [P.yellow, P.blue], every: 2, stick: P.blue },
    facts: { ground: P.ink, hatch: [P.cream, 0.07], blocks: [P.blue], every: 1, stick: P.yellow },
    cta: { ground: P.yellow, hatch: [P.ink, 0.08], blocks: [P.blue, P.cream], every: 2, stick: P.blue },
  };
  function sceneOf(cue) {
    if (!cue) return SCENES.verse;
    if (cue.type === 'lyric') return SCENES[cue.section] || SCENES.verse;
    return SCENES[cue.type] || SCENES.verse;
  }
  function blocks(g, c, S) {
    const D_ = M.A.downbeats, t = c.t, cue = c.cue;
    const di = M.lastOf(D_, t); const step = Math.floor(Math.max(0, di) / S.every);
    const stepStart = di < 0 ? -1 : D_[step * S.every] ?? D_[di];
    const seed = step * 131 + Math.round((cue ? cue.t0 : 0) * 10);
    const r = M.rng(seed);
    const n = S.blocks.length;
    for (let k = 0; k < n + 1; k++) {
      const stripe = k === n;
      if (stripe && r() < 0.4) continue;
      const cw = 160, rh = 180;
      const cx = Math.floor(r() * 11) - 1, cy = Math.floor(r() * 6);
      const w = (stripe ? 1 + Math.floor(r() * 2) : 2 + Math.floor(r() * 4)) * cw, h = (stripe ? 1 : 1 + Math.floor(r() * 2)) * rh;
      const x = cx * cw + 20, y = cy * rh - 30, horiz = r() < 0.5;
      // newest block grows in steps(3) from its anchor edge
      const f = k === 0 ? fr(t - stepStart) : 9;
      const p = f >= 3 ? 1 : (f + 1) / 3;
      const ww = horiz ? w * p : w, hh = horiz ? h : h * p;
      if (stripe) {
        g.save(); g.fillStyle = P.ink; g.fillRect(x + SHADOW, y + SHADOW, ww, hh);
        g.fillStyle = S.blocks[0]; g.fillRect(x, y, ww, hh);
        g.beginPath(); g.rect(x, y, ww, hh); g.clip(); g.strokeStyle = P.ink; g.lineWidth = 14;
        for (let s = -hh; s < ww + hh; s += 44) { g.beginPath(); g.moveTo(x + s, y + hh); g.lineTo(x + s + hh, y); g.stroke(); }
        g.restore(); g.strokeStyle = P.ink; g.lineWidth = BORDER; g.strokeRect(x + 2, y + 2, ww - 4, hh - 4);
      } else box(g, x, y, ww, hh, S.blocks[k % n]);
    }
  }

  // ---------- lyric layout ----------
  const CARD_PAD = 60, ZONE_T = 200, ZONE_B = 868;
  function layoutLine(g, line, hero) {
    const maxW = 1480;
    const sizes = hero ? [230, 210, 190, 170, 150, 130, 115] : [190, 170, 150, 135, 120, 110];
    let lay, size;
    for (const s of sizes) {
      lay = M.layoutWords(g, line.words, { size: s, family: D, tracking: -0.02, maxW, lineH: 1.0 });
      size = s;
      const wmax = Math.max(...lay.map((w) => w.x + w.width));
      const h = cardH(s, lay.rows);
      if (lay.rows <= 3 && wmax <= maxW && h <= ZONE_B - ZONE_T) break;
    }
    lay.textW = Math.max(...lay.map((w) => w.x + w.width));
    return { lay, size };
  }
  const cardH = (s, rows) => CARD_PAD + 0.74 * s + (rows - 1) * s + 0.24 * s + CARD_PAD * 0.8;

  // the film's own name: timeline title, else the main title cue, else its key terms
  function filmTitle() {
    const TL = window.TIMELINE || {}, tc = (TL.cues || []).filter((c) => c.type === 'title' && c.text);
    return String(TL.title || (tc[0] && tc[0].text) || M.keyWords().join(' ') || '').toUpperCase();
  }
  let HOLD = null;
  window.STYLE = {
    name: 'brutalist',
    fonts: [`400 100px "${D}"`, `400 100px "${N}"`, `700 30px "${U}"`, `800 30px "${U}"`],
    bg(g, c) {
      const S = sceneOf(c.cue);
      g.fillStyle = S.ground; g.fillRect(0, 0, c.W, c.H);
      hatch(g, S.hatch[0], S.hatch[1]);
      blocks(g, c, S);
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c;
        if (lt > dur - 0.08) return;                       // hard-cut exit
        const S = SCENES.title;
        const words = cue.text.split(' ');
        const maxW = 1728 - 40;
        // choose a size so the words flow into <= 3 rows of slabs
        let size = 260, rows;
        const pad = 34, gap = 26;
        const flow = (s) => {
          const out = []; let x = 0, row = 0;
          for (const w of words) {
            const bw = M.measure(g, w, { size: s, family: D, tracking: -0.02 }) + pad * 2;
            if (x > 0 && x + bw > maxW) { row++; x = 0; }
            out.push({ w, x, row, bw }); x += bw + gap;
          }
          out.rows = row + 1; return out;
        };
        let lay;
        for (const s of [260, 230, 200, 180, 160, 140, 120, 104, 92, 84]) { lay = flow(s); size = s; const bh = s * 1.02 + 20; if (lay.rows * (bh + gap) <= 620 && Math.max(...lay.map((o) => o.bw)) <= maxW) break; }
        const bh = size * 1.02 + 20;
        const top = 250 + (620 - lay.rows * (bh + gap)) / 2;
        const b0 = cue.t0 === 0 ? 0 : Math.min(firstBeatAfter(cue.t0 + 0.1), cue.t0 + Math.max(0.3, dur * 0.3));
        const beat = 60 / (M.A.bpm || 120);
        const fills = [P.card, P.blue, P.yellow];
        // one orange slab per title: the longest content-hero word; failing that, the longest word)
        const longest = (idx) => idx.reduce((b, i) => (b < 0 || lay[i].w.length > lay[b].w.length ? i : b), -1);
        const all = lay.map((o, i) => i), heroI = longest(all.filter((i) => M.hero(lay[i].w)));
        const heroIdx = heroI >= 0 ? heroI : lay.length > 1 ? longest(all) : -1;
        // stagger: 0.55 s per slab (one beat after the first on later titles), compressed so long titles land by 60 % of the cue
        const n = lay.length, endBy = cue.t0 + Math.max(0.6, dur * 0.6);
        const stepB = n > 2 ? Math.max(1 / FPS, Math.min(beat, (endBy - b0) / (n - 2))) : beat;
        lay.forEach((it, i) => {
          // the opening title (t0 ~ 0) is already landed on frame 0, so the first frame is a finished poster
          const land = cue.hold || cue.t0 <= 0.05 ? -1e9 : (i === 0 ? cue.t0 : b0 - 0.04 + (i - 1) * stepB);
          const x = MG + it.x, y = top + it.row * (bh + gap);
          const th = thunk(t - land);
          if (!th) {   // not landed yet: a ghost outline holds its place, so every frame is a full composition
            // the ghost slab is opaque ground, so background blocks never show through the waiting word
            g.fillStyle = S.ground; g.fillRect(x, y, it.bw, bh);
            g.strokeStyle = P.ghost; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, it.bw - 4, bh - 4);
            ghostText(g, it.w, x + pad, y + bh / 2 + size * 0.36, size, false);
            return;
          }
          const hero = i === heroIdx;
          const fill = hero ? P.orange : fills[i % 3];
          const ink = fill === P.blue ? P.card : P.ink;
          g.save(); g.translate(x + th.dx, y + th.dy);
          const rot = ((i % 2) ? 1 : -1) * 0.012; g.translate(it.bw / 2, bh / 2); g.rotate(rot); g.scale(th.sx, th.sy); g.translate(-it.bw / 2, -bh / 2);
          box(g, 0, 0, it.bw, bh, fill, { shadow: th.s });
          M.text(g, it.w, pad, bh / 2 + size * 0.36, { size, family: D, tracking: -0.02, color: ink });
          g.restore();
        });
        if (cue.kicker) tag(g, cue.kicker.toUpperCase(), MG, 130, { size: 28 });
        if (cue.sub) {
          const subT = cue.hold || cue.t0 <= 0.05 ? -1e9 : cue.t0 + 1.6;
          const th = thunk(t - subT);
          if (th) {
            const w = M.measure(g, cue.sub, { size: 36, family: U, weight: 700 }) + 64;
            g.save(); g.translate(th.dx, th.dy);
            box(g, MG, H0 - MG - 80, w, 80, P.ink, { shadow: th.s, shadowColor: P.blue });
            M.text(g, cue.sub, MG + 32, H0 - MG - 27, { size: 36, family: U, weight: 700, color: P.card });
            g.restore();
          }
        }
        sticker(g, t, cue.t0 === 0 || cue.hold ? 0 : firstBeatAfter(cue.t0 + 0.5), 1700, 210, 100, 11 + cue.t0 * 7, S.stick);
      },

      lyric(g, cue, c) {
        const { t } = c;
        let li = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.12 <= t) li = i; });
        const line = cue.lines[li];
        if (!line) return;
        const next = cue.lines[li + 1];
        let end = next ? next.t0 - 0.12 : cue.t1;
        if (next && next.t0 - line.t1 > 1.2) end = line.t1 + 0.5;
        if (!next) end = Math.min(cue.t1, line.t1 + 0.8);
        const start = line.t0 - 0.12;
        if (t < start || t >= end) return;
        const S = sceneOf(cue);
        const { lay, size } = layoutLine(g, line, cue.hero);
        const ch = cardH(size, lay.rows), cw = lay.textW + CARD_PAD * 2;
        const right = li % 2 === 1;
        const cx0 = right ? W0 - MG - SHADOW - cw : MG;
        const cy0 = Math.round((ZONE_T + ZONE_B) / 2 - ch / 2);
        const th = thunk(t - start);
        const tilt = (right ? -1 : 1) * (S.tilt || 0);
        g.save();
        g.translate(cx0 + cw / 2 + th.dx, cy0 + ch / 2 + th.dy); g.rotate(tilt); g.scale(th.sx, th.sy); g.translate(-cw / 2, -ch / 2);
        box(g, 0, 0, cw, ch, S.card, { shadow: th.s, shadowColor: S.shadow });
        // line counter tag on the card's top edge, opposite the sticker
        const lbl = String(li + 1).padStart(2, '0') + '/' + String(cue.lines.length).padStart(2, '0');
        tag(g, lbl, right ? cw - 40 : 40, -22, { size: 24, right });
        // at most two orange slabs per line (the longest content-hero words), so the accent keeps one meaning
        const heroes = new Set(lay.filter((w) => isHero(w.w)).sort((a, b) => b.w.length - a.w.length).slice(0, 2));
        for (const w of lay) {
          const x = CARD_PAD + w.x, y = CARD_PAD + 0.74 * size + w.y;
          const wl = t - (w.s - 0.06);
          const hero = heroes.has(w);
          if (wl < 0) { ghostText(g, w.w, x, y, size, S.card === P.yellow); continue; }
          const [sx, sy] = squash(wl, 0.45);
          g.save(); g.translate(x + w.width / 2, y); g.scale(sx, sy); g.translate(-w.width / 2, 0);
          if (hero) { g.fillStyle = P.ink; g.fillRect(-12 + 6, -size * 0.80 + 6, w.width + 24, size * 0.94); g.fillStyle = P.orange; g.fillRect(-12, -size * 0.80, w.width + 24, size * 0.94); }
          M.text(g, w.w, 0, 0, { size, family: D, tracking: -0.02, color: P.ink });
          g.restore();
        }
        g.restore();
        // sticker slapped on the outer top corner; lands on the first beat after the line starts
        const sr = 72, scx = right ? cx0 - 20 : cx0 + cw + 20, scy = cy0 - 18;
        sticker(g, t, firstBeatAfter(line.t0 + 0.05), scx, scy, sr, Math.round(line.t0 * 13), S.stick);
      },

      fact(g, cue, c) {
        const { t, lt, dur } = c;
        if (lt > dur - 0.08) return;
        const S = SCENES.fact;
        if (cue.kicker) { const th = thunk(lt); tag(g, cue.kicker.toUpperCase(), MG + th.dx, 130 + th.dy, { size: 30 }); }
        // the key number: orange slab (the accent), Dela Gothic One
        const big = cue.big, pad = 48;
        const size = Math.min(280, M.fit(g, big, 1500 - pad * 2, { family: N }, 110, 280));
        const bw = M.measure(g, big, { size, family: N }) + pad * 2, bh = size * 1.12 + 30;
        const by = 220;
        const t1 = thunk(lt - 0.1);
        if (t1) {
          g.save(); g.translate(MG + bw / 2 + t1.dx, by + bh / 2 + t1.dy); g.rotate(-0.015); g.scale(t1.sx, t1.sy); g.translate(-bw / 2, -bh / 2);
          box(g, 0, 0, bw, bh, P.orange, { shadow: t1.s });
          M.text(g, big, pad, bh / 2 + size * 0.40, { size, family: N, color: P.ink });
          g.restore();
        }
        // label card: lands one beat later, travels less
        const lw = 1240, lines = cue.label ? M.wrap(g, cue.label, lw, { size: 56, family: U, weight: 800 }) : [];
        const lh = 68, cardW = Math.max(...lines.map((l) => M.measure(g, l, { size: 56, family: U, weight: 800, tracking: -0.01 }))) + 80;
        const cardHh = lines.length ? lines.length * lh + 64 : -36, cy = by + bh + 50;
        const t2 = thunk(lt - 0.1 - 60 / (M.A.bpm || 120));
        if (t2 && lines.length) {
          g.save(); g.translate(t2.dx * 0.6, t2.dy * 0.6);
          box(g, MG + 40, cy, cardW, cardHh, P.card, { shadow: t2.s });
          lines.forEach((l, i) => M.text(g, l, MG + 80, cy + 32 + 50 + i * lh, { size: 56, family: U, weight: 800, tracking: -0.01, color: P.ink }));
          g.restore();
        }
        if (cue.note) {
          const t3 = thunk(lt - 0.1 - 2 * 60 / (M.A.bpm || 120));
          if (t3) {
            const nw = M.measure(g, cue.note, { size: 34, family: U, weight: 700 }) + 60, ny = cy + cardHh + 36;
            g.save(); g.translate(t3.dx * 0.5, t3.dy * 0.5);
            box(g, MG + 80, ny, nw, 72, P.blue, { shadow: t3.s });
            M.text(g, cue.note, MG + 110, ny + 48, { size: 34, family: U, weight: 700, color: P.card });
            g.restore();
          }
        }
        // sticker to the right of the number slab, kept inside the safe area
        const sx = Math.min(W0 - MG - 110, MG + bw + 150), sy = by + bh / 2;
        if (sx > MG + bw + 120) sticker(g, t, firstBeatAfter(cue.t0 + 0.4), sx, sy, 92, Math.round(cue.t0 * 3), S.stick);
      },

      facts(g, cue, c) {
        const { t } = c;
        const S = SCENES.facts;
        const i = M.lastOf(cue.items, t); if (i < 0) return;
        if (cue.kicker) tag(g, cue.kicker.toUpperCase(), MG, 120, { size: 30, fill: P.yellow, color: P.ink });
        const gx = MG, gy = 220, gw = W0 - MG * 2 - SHADOW, gh = 660, gap = 40;
        const nI = cue.items.length, rowsN = nI <= 4 ? 2 : nI <= 9 ? Math.min(3, Math.ceil(nI / 3)) : 3, colsN = nI <= 4 ? 2 : Math.ceil(nI / rowsN);
        const tw = (gw - gap * (colsN - 1)) / colsN, tht = (gh - gap * (rowsN - 1)) / rowsN;
        const bmax = Math.min(150, tht * 0.5), lsz = colsN > 2 ? 30 : 36;
        cue.items.forEach((it, k) => {
          const lt = t - (it.t - 0.05); if (lt < 0) return;
          const th = thunk(lt);
          const cur = k === i;
          const fill = cur ? P.orange : (k % 2 ? P.card : P.yellow);
          const x = gx + (k % colsN) * (tw + gap), y = gy + Math.floor(k / colsN) * (tht + gap);
          const rot = (k % 2 ? 1 : -1) * 0.012;
          g.save(); g.translate(x + tw / 2 + th.dx, y + tht / 2 + th.dy); g.rotate(rot); g.scale(th.sx, th.sy); g.translate(-tw / 2, -tht / 2);
          box(g, 0, 0, tw, tht, fill, { shadow: th.s, shadowColor: cur ? P.yellow : P.ink });
          const bs = Math.min(bmax, M.fit(g, it.big, tw - 100, { family: N }, 48, 150));
          M.text(g, it.big, 50, 60 + bs * 0.82, { size: bs, family: N, color: P.ink });
          const lab = String(it.label || '').toUpperCase();
          if (lab) { const ls = Math.min(lsz, M.fit(g, lab, tw - 100, { family: U, weight: 800, tracking: 0.1 }, 22, lsz)); M.text(g, lab, 50, tht - 50, { size: ls, family: U, weight: 800, tracking: 0.1, color: P.ink }); }
          g.restore();
        });
        // a counter tag: n / total
        tag(g, String(i + 1).padStart(2, '0') + '/' + String(cue.items.length).padStart(2, '0'), W0 - MG, 120, { size: 30, right: true, fill: P.card, color: P.ink });
      },

      caption(g, cue, c) {
        const { lt, dur } = c;
        const inP = M.sp(lt, 'snappy'), outP = M.ease.inExpo(M.map(lt, dur - 0.18, dur));
        const size = 38, w = M.measure(g, cue.text, { size, family: U, weight: 700 }) + 64 + 40, h = 84;
        const y = H0 - MG - h + (1 - inP) * 140 + outP * 140;
        g.save(); g.beginPath(); g.rect(0, 0, W0, H0 - MG + SHADOW + 4); g.clip();
        box(g, MG, y, w, h, P.card);
        g.fillStyle = P.orange === null ? P.ink : P.ink; g.fillRect(MG + 24, y + h / 2 - 9, 18, 18);
        M.text(g, cue.text, MG + 64, y + h / 2 + size * 0.36, { size, family: U, weight: 700, color: P.ink });
        g.restore();
      },

      cta(g, cue, c) {
        const { t, lt } = c;
        const S = SCENES.cta;
        const parts = String(cue.text || filmTitle()).split('|').map((s) => s.trim());
        const maxW = 1400, pad = CARD_PAD;
        let size = 180, rows;
        for (const s of [190, 170, 150, 135, 120, 110]) {
          rows = []; parts.forEach((p) => rows.push(...M.wrap(g, p, maxW, { size: s, family: D, tracking: -0.02 })));
          size = s;
          const wmax = Math.max(...rows.map((r) => M.measure(g, r, { size: s, family: D, tracking: -0.02 })));
          if (wmax <= maxW && cardH(s, rows.length) <= 470) break;
        }
        const textW = Math.max(...rows.map((r) => M.measure(g, r, { size, family: D, tracking: -0.02 })));
        const cw = textW + pad * 2, chh = cardH(size, rows.length);
        const kick = 120, cy = 200;
        if (cue.kicker) tag(g, cue.kicker.toUpperCase(), MG, kick, { size: 28 });
        const th = thunk(lt - 0.1);
        if (th) {
          g.save(); g.translate(MG + cw / 2 + th.dx, cy + chh / 2 + th.dy); g.scale(th.sx, th.sy); g.translate(-cw / 2, -chh / 2);
          box(g, 0, 0, cw, chh, P.card, { shadow: th.s });
          const beat = 60 / M.A.bpm;
          rows.forEach((r, i) => {
            const wl = lt - 0.1 - i * beat * 2; if (wl < 0) { ghostText(g, r, pad, pad + 0.74 * size + i * size, size, false); return; }
            const [sx, sy] = squash(wl, 0.45);
            g.save(); g.translate(pad, pad + 0.74 * size + i * size); g.scale(sx, sy);
            M.text(g, r, 0, 0, { size, family: D, tracking: -0.02, color: P.ink }); g.restore();
          });
          g.restore();
        }
        let y = cy + chh + 44;
        if (cue.date) {
          const t2 = thunk(lt - 1.3);
          const ds = 76, dw = M.measure(g, cue.date, { size: ds, family: N }) + 80, dh = 124;
          if (t2) {
            g.save(); g.translate(MG + dw / 2 + t2.dx, y + dh / 2 + t2.dy); g.rotate(-0.012); g.scale(t2.sx, t2.sy); g.translate(-dw / 2, -dh / 2);
            box(g, 0, 0, dw, dh, P.orange, { shadow: t2.s });
            M.text(g, cue.date, 40, dh / 2 + ds * 0.38, { size: ds, family: N, color: P.ink });
            g.restore();
          }
          y += dh + 40;
        }
        if (cue.sub) {
          const t3 = thunk(lt - 1.9);
          const lines = M.wrap(g, cue.sub, 1500, { size: 34, family: U, weight: 700 });
          const sw = Math.max(...lines.map((l) => M.measure(g, l, { size: 34, family: U, weight: 700 }))) + 64, sh = lines.length * 46 + 40;
          if (t3) {
            g.save(); g.translate(t3.dx * 0.5, t3.dy * 0.5);
            box(g, MG, y, sw, sh, P.blue, { shadow: t3.s });
            lines.forEach((l, i) => M.text(g, l, MG + 32, y + 20 + 34 + i * 46, { size: 34, family: U, weight: 700, color: P.card }));
            g.restore();
          }
        }
        // two stickers keep the long hold alive: squash on every downbeat
        sticker(g, t, firstBeatAfter(cue.t0 + 0.6), Math.min(W0 - MG - 120, MG + cw + 130), cy + 40, 104, 77, P.blue);
        sticker(g, t, firstBeatAfter(cue.t0 + 2.4), W0 - MG - 110, cy + chh + 110, 86, 91, P.card);
      },
    },
    post(g, c) {
      // no main cue on screen (before the first cue, or a gap): the film's title holds the poster, already landed
      if (!c.cue) {
        const text = filmTitle();
        if (text) { HOLD = HOLD || { type: 'title', text, t0: -1000, t1: 1e9, hold: true }; g.save(); window.STYLE.cues.title(g, HOLD, { ...c, lt: c.t + 1000, dur: 1e9 + 1000 }); g.restore(); }
      }
      c.M.grain(g, c.W, c.H, c.frame, 0.03); },
  };
})();
