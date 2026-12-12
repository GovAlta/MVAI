/* STYLE: noir — "Shadow Cut" (after Hans Hillmann). Near-monochrome film noir with one blood-red accent.
 * #0A0A0A ground, #3A3A3A surface, #F0F0F0 type, blood red #C1121F (only behind the word or number that
 * hits). Oswald 700 uppercase. Venetian-blind light shafts sweep the wall; slow push-ins on the set;
 * "the pause before the hit": the light dims just before a downbeat, then the word slams on its beat.
 * Heavy vignette and grain.
 */
(function () {
  const W = 1920, H = 1080, MARGIN = 96, LEFT = 150;
  const P = { ink: '#0A0A0A', surface: '#3A3A3A', paper: '#F0F0F0', red: '#C1121F', mute: '#9A9A9A' };
  const D = 'Oswald', U = 'Inter';
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  let CAPS = null;
  const capActive = (t) => CAPS.some((q) => t >= q.t0 && t < q.t1);

  function sec(c) {
    const q = c.cue; if (!q) return 'verse';
    if (q.type === 'cta') return 'cta';
    return q.section || q.type;
  }

  // start of the run of cues in section s that contains t
  function secStart(t, s) {
    const cs = (window.TIMELINE.cues || []).filter((q) => q.type !== 'caption').slice().sort((a, b) => a.t0 - b.t0);
    let st = null;
    for (const q of cs) { if (q.t0 > t) break; const qs = q.type === 'cta' ? 'cta' : (q.section || q.type); if (qs !== s) st = null; else if (st === null) st = q.t0; }
    return st === null ? t : st;
  }

  // the pause before the hit: light dips in the 0.3 s before each downbeat (in loud sections), flares on it
  function pauseHit(c) {
    const { M, t } = c, D_ = M.A.downbeats;
    const i = M.lastOf(D_, t), next = D_[i + 1];
    let dip = 0;
    if (next !== undefined) dip = M.e(t, next - 0.32, next - 0.04, M.ease.inCubic);
    return { dip, flare: c.down };
  }

  // venetian blind shaft: n slats of light cast on the wall, soft at both ends
  function blinds(g, cx, cy, ang, len, pitch, n, alpha, push) {
    g.save();
    g.translate(W / 2, H / 2); g.scale(push, push); g.translate(-W / 2, -H / 2);
    g.translate(cx, cy); g.rotate(ang);
    g.globalCompositeOperation = 'lighter';
    const gr = g.createLinearGradient(-len / 2, 0, len / 2, 0);
    gr.addColorStop(0, 'rgba(240,240,240,0)'); gr.addColorStop(0.25, `rgba(240,240,240,${alpha})`);
    gr.addColorStop(0.7, `rgba(240,240,240,${alpha * 0.8})`); gr.addColorStop(1, 'rgba(240,240,240,0)');
    g.fillStyle = gr;
    for (let i = 0; i < n; i++) {
      const y = (i - n / 2) * pitch, k = 1 - Math.abs(i - n / 2) / (n / 2 + 1) * 0.5;
      g.globalAlpha = k;
      g.beginPath(); g.moveTo(-len / 2, y); g.lineTo(len / 2, y - 18); g.lineTo(len / 2, y - 18 + pitch * 0.58); g.lineTo(-len / 2, y + pitch * 0.5); g.closePath(); g.fill();
    }
    g.restore();
  }

  // a word that slams in: big → 1 in ~0.14 s, with a hard alpha cut. red slab behind hero words.
  function slam(g, M, str, x, y, o, lt, hero, out = 0) {
    if (lt < 0) return;
    const p = M.ease.outExpo(cl(lt / 0.16)), s = 1 + 0.14 * (1 - p);
    const a = cl(lt / 0.04) * (1 - out);
    if (a <= 0) return;
    const w = M.measure(g, str, o) - (o.tracking || 0) * o.size;
    const cx = x, cy = y - o.size * 0.36;   // grow to the right only: never into the previous word
    g.save(); g.globalAlpha = a;
    g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy);
    if (hero) {
      const sw = M.ease.outExpo(cl(lt / 0.12));
      g.fillStyle = P.red; g.fillRect(x - o.size * 0.08, y - o.size * 0.80, (w + o.size * 0.16) * sw, o.size * 0.92);
    }
    M.text(g, str, x, y, { ...o, color: P.paper });
    g.restore();
  }

  // accents on capitals (É, À, Ó) rise above the cap line: the extra leading a line needs so its marks clear the line above.
  // 0 for plain ASCII lines, so lines without accents keep their original spacing.
  function accLift(g, M, str, size) {
    if (!/[^\x00-\x7F]/.test(str || '')) return 0;
    g.font = M.font(size, D, 700);
    const asc = (s) => g.measureText(s).actualBoundingBoxAscent;
    return Math.max(0, asc(str) - asc('H')) + (asc(str) > asc('H') + 1 ? size * 0.05 : 0);
  }

  // a block of lines keeps even leading: if any line below the first needs a lift, every gap gets the largest one
  function M_evenLifts(l) { const m = Math.max(0, ...l.slice(1)); return l.map((v, i) => (i === 0 ? v : m)); }

  function label(g, M, str, x, y, o = {}) {
    return M.text(g, str.toUpperCase(), x, y, { size: o.size || 28, family: D, weight: o.weight || 500, tracking: o.tracking ?? 0.2, color: o.color || 'rgba(240,240,240,0.78)', align: o.align || 'left' });
  }

  function layout(g, M, words, size, maxW) {
    const o = { size, family: D, weight: 700, tracking: 0.01 }, space = size * 0.24, rows = [[]]; let x = 0;
    for (const w of words) {
      const up = w.w.toUpperCase(), ww = M.measure(g, up, o) - o.tracking * size;
      if (x > 0 && x + ww > maxW) { rows.push([]); x = 0; }
      rows[rows.length - 1].push({ ...w, up, hero: HERO.test(w.w), x, width: ww }); x += ww + space;
    }
    const out = []; rows.forEach((r, ri) => r.forEach((w) => out.push({ ...w, row: ri })));
    out.rows = rows.length; out.o = o; return out;
  }

  // long text: if the one/two-line fit falls below `floor`, wrap to more lines at a readable size instead of shrinking
  function fitLines(g, M, lines, maxSize, maxW, floor = 120, maxLines = 4) {
    const o = { size: 100, family: D, weight: 700, tracking: 0.01 };
    const fit = (ls) => Math.min(maxSize, ...ls.map((l) => 100 * maxW / Math.max(1, M.measure(g, l, o))));
    let size = fit(lines);
    if (size >= floor) return { lines, size };
    const segs = lines;
    for (let sz = Math.min(maxSize, 140); sz >= 84; sz -= 8) {
      const ls = segs.flatMap((sg) => M.wrap(g, sg, maxW, { ...o, size: sz }));
      if (ls.length <= maxLines || sz <= 84) return { lines: ls, size: Math.min(sz, fit(ls)) };
    }
    return { lines, size };
  }
  const TL = () => window.TIMELINE || {};
  // the film's name, from the timeline: its title, else its main title cue, else its first line
  function filmName() {
    const T = TL(), cs = T.cues || [];
    if (T.title) return T.title;
    const tq = cs.find((q) => q.type === 'title' && q.text);
    if (tq) return tq.text;
    const lq = cs.find((q) => q.type === 'lyric' && q.lines && q.lines.length);
    return lq ? lq.lines[0].words.map((w) => w.w).join(' ') : '';
  }

  // next downbeat at/after t (for title/fact slams)
  const nextDown = (M, t) => { const d = M.A.downbeats; for (const x of d) if (x >= t) return x; return t; };
  const nextBeat = (M, t) => { const d = M.A.beats; for (const x of d) if (x >= t) return x; return t; };

  window.STYLE = {
    name: 'noir',
    fonts: [`700 100px "${D}"`, `500 30px "${D}"`, `400 30px "${D}"`, `300 30px "${D}"`],

    bg(g, c) {
      const { M, t } = c;
      if (!CAPS) CAPS = (window.TIMELINE.cues || []).filter((q) => q.type === 'caption');
      g.fillStyle = P.ink; g.fillRect(0, 0, W, H);
      const s = sec(c), loud = s === 'chorus' || s === 'outro' || s === 'facts' || s === 'call';
      const ph = pauseHit(c);
      const lift = loud ? (1 - 0.6 * ph.dip) * (1 + 0.5 * ph.flare) : 1;
      // slow push-in on the set, re-starting each cue (camera spring), never parked
      const cue = c.cue, clt = cue ? t - cue.t0 : 0;
      const push = 1.0 + 0.05 * M.sp(clt * 0.35, 'camera') + 0.01 * Math.sin(t * 0.11);
      // wall: a faint surface plane lit from the window
      const wall = g.createRadialGradient(W * 0.62, H * 0.42, 0, W * 0.62, H * 0.42, W * 0.7);
      wall.addColorStop(0, 'rgba(58,58,58,0.55)'); wall.addColorStop(1, 'rgba(58,58,58,0)');
      g.fillStyle = wall; g.fillRect(0, 0, W, H);
      if (s === 'bridge') {
        // the interrogation lamp: one hard cone from above, no blinds
        const b0 = secStart(t, s);   // was the song's bridge time; now wherever this film's bridge starts
        const p = M.e(t, b0 + 0.3, b0 + 0.9, M.ease.outCubic) * (1 - 0.45 * ph.dip);
        g.save(); g.globalCompositeOperation = 'lighter';
        const cx = W * 0.5 + 60 * Math.sin(t * 0.4);
        const cone = g.createLinearGradient(0, 0, 0, H);
        cone.addColorStop(0, `rgba(240,240,240,${0.16 * p})`); cone.addColorStop(1, `rgba(240,240,240,${0.04 * p})`);
        g.fillStyle = cone; g.beginPath(); g.moveTo(cx - 70, -10); g.lineTo(cx + 70, -10); g.lineTo(cx + 620, H); g.lineTo(cx - 620, H); g.closePath(); g.fill();
        g.restore();
      } else {
        // blinds sweep: direction, angle and speed change by section
        const cfg = {
          title: [-0.42, 0.7, 0.10], fact: [-0.42, 0.9, 0.10], verse: [-0.38, 1.0, 0.09], pre: [-0.52, 1.8, 0.11],
          chorus: [-0.30, 1.4, 0.13], call: [-0.6, 0.6, 0.10], facts: [-0.30, 2.0, 0.13], outro: [0.34, -1.2, 0.12], cta: [-0.40, 0.25, 0.09],
        }[s] || [-0.4, 1, 0.1];
        const sweep = ((t * 22 * cfg[1]) % 2600 + 2600) % 2600 - 700;
        const cx = W * 0.15 + sweep * 0.55 + 300 * Math.sin(t * 0.05);
        blinds(g, cx, H * 0.45, cfg[0], 2600, 74, 13, cfg[2] * lift, push);
        // a second, fainter cast further along for depth
        blinds(g, cx + 1300, H * 0.45, cfg[0], 2000, 74, 9, cfg[2] * 0.45 * lift, push);
      }
      // window-frame shadow cutting the blinds (one hard diagonal)
      g.save(); g.globalAlpha = 0.55; g.fillStyle = P.ink;
      g.translate(W / 2, H / 2); g.scale(push, push); g.rotate(-0.42);
      g.fillRect(-60 + 40 * Math.sin(t * 0.03), -H, 26, H * 2);
      g.restore();
      // shake for the hit: tiny, decays in 0.2 s; read by the cues
      const shake = loud ? c.down * 7 : 0, r = M.rng(c.beatIdx * 13 + 1);
      c.shx = (r() - 0.5) * shake; c.shy = (r() - 0.5) * shake;
      // before the first cue (frame 0 included) the film's name already stands, finished; it cuts out as the first cue lands
      const first = (TL().cues || []).filter((q) => q.type !== 'caption').reduce((m, q) => Math.min(m, q.t0), Infinity);
      if (t < first && first > 0 && first !== Infinity) {
        const name = filmName();
        if (name) window.STYLE.cues.title(g, { type: 'title', t0: 0, t1: first, text: name, kicker: '', sub: '' }, { ...c, lt: t, dur: first });
      }
    },

    cues: {
      title(g, cue, c) {
        const { M, t, lt, dur } = c;
        const out = M.e(lt, dur - 0.22, dur, M.ease.inExpo);
        const text = String(cue.text || '').toUpperCase();
        const words = text.split(' ');
        const o = { size: 100, family: D, weight: 700, tracking: 0.01 };
        // one line, or two balanced lines (long titles wrap to up to four)
        let lines = [text];
        if (words.length > 2) {
          let best = 1, bd = 1e9;
          for (let k = 1; k < words.length; k++) { const A = M.measure(g, words.slice(0, k).join(' '), o), B = M.measure(g, words.slice(k).join(' '), o); if (Math.abs(A - B) < bd) { bd = Math.abs(A - B); best = k; } }
          lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
        }
        const fl = fitLines(g, M, lines, 270, 1450, 120);
        lines = fl.lines; const size = fl.size;
        const lh = size * 0.98;
        const lifts = M_evenLifts(lines.map((ln) => accLift(g, M, ln, size))), liftAll = lifts.reduce((a, b) => a + b, 0);
        let y = H * 0.5 - (lines.length * lh + liftAll) / 2 + size * 0.80 + lifts[0];
        const firstBase = y - lifts[0];
        // the first title stands at frame 0; later ones hold a beat in the dark, then slam line by line on beats
        let at = cue.t0 === 0 ? -1 : nextBeat(M, cue.t0 + 0.25) - cue.t0;
        if (cue.kicker) { g.globalAlpha = M.e(lt, 0, 0.3) * (1 - out); label(g, M, cue.kicker, LEFT, firstBase - size * 0.86 - 40); g.globalAlpha = 1; }
        // the red slab goes behind the line carrying the video's own key/hero words (was the song's name)
        const score = (ln, f) => ln.split(/\s+/).filter((w) => f(w)).length;
        let heroLine = lines.map((ln) => score(ln, M.key)).reduce((b, v, i, a) => (v > a[b] ? i : b), 0);
        if (!score(lines[heroLine], M.key)) { heroLine = lines.map((ln) => score(ln, M.hero)).reduce((b, v, i, a) => (v > a[b] ? i : b), 0); if (!score(lines[heroLine], M.hero)) heroLine = lines.length - 1; }   // no emphasis words: the last line is the hit
        g.save(); g.translate(c.shx || 0, c.shy || 0);
        lines.forEach((ln, i) => {
          const hero = i === heroLine;
          slam(g, M, ln, LEFT, y, { ...o, size }, lt - at, hero, out);
          y += lh + (lifts[i + 1] || 0);
          at = cue.t0 === 0 ? at : nextBeat(M, cue.t0 + at + 0.12) - cue.t0;
        });
        g.restore();
        const last = y - lh - (lifts[lines.length] || 0);
        if (cue.sub) { g.globalAlpha = M.e(lt, at + 0.2, at + 0.6) * (1 - out); label(g, M, cue.sub, LEFT, last + 80, { size: 32, color: P.paper, tracking: 0.08, weight: 400 }); g.globalAlpha = 1; }
      },

      lyric(g, cue, c) {
        const { M, t } = c, hero = !!cue.hero, maxW = W - LEFT - 220;
        for (let li = 0; li < cue.lines.length; li++) {
          const line = cue.lines[li], next = cue.lines[li + 1];
          const first = line.words.length ? line.words[0].s : line.t0;
          const exitEnd = Math.min(line.t1 + 0.25, next ? (next.words[0] ? next.words[0].s : next.t0) - 0.06 : cue.t1);
          const exitStart = exitEnd - 0.14;
          if (t < first - 0.1 || t >= exitEnd) continue;
          let size, lay;
          for (const s of (hero ? [230, 200, 176, 156, 140] : [156, 140, 128, 118])) { size = s; lay = layout(g, M, line.words, s, maxW); if (lay.rows <= 2) break; }
          if (lay.rows > 3) { size = 112; lay = layout(g, M, line.words, 112, maxW); }
          const lh = size * 1.0;
          const bottom = capActive(t) ? H - 300 : H * 0.70;
          // row baselines from the bottom row up; a row with accented capitals gets extra leading above it
          const rowY = new Array(lay.rows); rowY[lay.rows - 1] = bottom;
          for (let r = lay.rows - 1; r > 0; r--) rowY[r - 1] = rowY[r] - lh - accLift(g, M, lay.filter((w) => w.row === r).map((w) => w.up).join(' '), size);
          const out = M.ease.inExpo(M.map(t, exitStart, exitEnd));
          g.save(); g.translate(c.shx || 0, c.shy || 0);
          for (const w of lay) slam(g, M, w.up, LEFT + w.x, rowY[w.row], { ...lay.o, size }, t - (w.s - 0.05), w.hero, out);
          g.restore();
        }
      },

      fact(g, cue, c) {
        const { M, lt, dur, t } = c;
        const out = M.e(lt, dur - 0.22, dur, M.ease.inExpo);
        let hit = nextDown(M, cue.t0 + 0.35) - cue.t0;      // hold in the dark, then the hit
        if (hit > 1.1) hit = Math.min(1.1, nextBeat(M, cue.t0 + 0.35) - cue.t0);
        const o = { size: 100, family: D, weight: 700, tracking: 0.01 };
        o.size = Math.min(330, 100 * 1350 / M.measure(g, cue.big, o));
        const by = H * 0.56;
        g.globalAlpha = M.e(lt, 0, 0.35) * (1 - out);
        if (cue.kicker) label(g, M, cue.kicker, LEFT, by - o.size * 0.92 - 30);
        // the ghost of the number in shadow before the hit
        if (lt < hit) { g.globalAlpha = 0.9 * M.e(lt, 0, 0.4); M.text(g, cue.big, LEFT, by, { ...o, color: P.surface }); }
        g.globalAlpha = 1;
        g.save(); g.translate(c.shx || 0, c.shy || 0);
        slam(g, M, cue.big, LEFT, by, o, lt - hit, true, out);
        g.restore();
        const a = M.e(lt, hit + 0.15, hit + 0.45) * (1 - out);
        g.globalAlpha = a;
        const ls = M.wrap(g, cue.label.toUpperCase(), 1300, { size: 46, family: D, weight: 500, tracking: 0.04 });
        ls.forEach((l, i) => M.text(g, l, LEFT, by + 100 + i * 56, { size: 46, family: D, weight: 500, tracking: 0.04, color: P.paper }));
        if (cue.note) label(g, M, cue.note, LEFT, by + 100 + ls.length * 56 + 22, { size: 26 });
        g.globalAlpha = 1;
      },

      facts(g, cue, c) {
        const { M, t, lt, dur } = c;
        const i = Math.max(0, M.lastOf(cue.items, t)), it = cue.items[i];
        const nextT = cue.items[i + 1] ? cue.items[i + 1].t : cue.t1;
        const out = M.ease.inExpo(M.map(t, nextT - 0.08, nextT));
        const o = { size: 100, family: D, weight: 700, tracking: 0.01 };
        o.size = Math.min(300, 100 * 1350 / M.measure(g, it.big, o));
        const by = H * 0.60;
        const ky = by - o.size * 0.82 - 50;
        if (cue.kicker) label(g, M, cue.kicker, LEFT, ky);
        const tx = cue.kicker ? LEFT + Math.max(260, M.measure(g, cue.kicker.toUpperCase(), { size: 28, family: D, weight: 500, tracking: 0.2 }) + 40) : LEFT;
        const tp = Math.min(60, (W - MARGIN - tx) / Math.max(1, cue.items.length));
        cue.items.forEach((_, k) => { g.fillStyle = k <= i ? P.paper : P.surface; g.fillRect(tx + k * tp, ky - 12, tp * 0.73, 6); });
        g.save(); g.translate(c.shx || 0, c.shy || 0);
        slam(g, M, it.big, LEFT, by, o, t - it.t, i % 2 === 0, out);
        g.restore();
        g.globalAlpha = M.e(t, it.t + 0.06, it.t + 0.2) * (1 - out);
        label(g, M, it.label, LEFT, by + 80, { size: 40, color: P.paper, weight: 500, tracking: 0.12 });
        g.globalAlpha = 1;
      },

      caption(g, cue, c) {
        const { M, lt, dur } = c;
        const p = M.ease.outExpo(cl(lt / 0.35)), out = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
        const y = H - MARGIN - 6, tw = M.measure(g, cue.text.toUpperCase(), { size: 28, family: D, weight: 500, tracking: 0.12 });
        g.fillStyle = P.paper; g.fillRect(LEFT, y - 30, 6, 36 * p * (1 - out));
        g.save(); g.beginPath(); g.rect(LEFT + 20, y - 40, (tw + 20) * p, 60); g.clip();
        g.globalAlpha = 1 - out;
        label(g, M, cue.text, LEFT + 24, y, { size: 28, weight: 500, tracking: 0.12, color: P.paper });
        g.restore();
      },

      cta(g, cue, c) {
        const { M, lt, t } = c;
        // an empty CTA still closes the film: fall back to the film's own name
        const raw = String(cue.text || '').trim() || filmName();
        const o = { size: 100, family: D, weight: 700, tracking: 0.01 };
        const { lines, size } = fitLines(g, M, raw.toUpperCase().split('|').map((s) => s.trim()).filter(Boolean), 190, 1450, 110, 4);
        let at = nextDown(M, cue.t0 + 0.4) - cue.t0;
        if (cue.kicker) { g.globalAlpha = M.e(lt, 0.1, 0.5); label(g, M, cue.kicker, LEFT, 200); g.globalAlpha = 1; }
        const lifts = M_evenLifts(lines.map((l) => accLift(g, M, l, size)));
        let y = 230 + size * 0.86 + (cue.kicker ? lifts[0] : 0);
        lines.forEach((l, i) => { slam(g, M, l, LEFT, y, { ...o, size }, lt - at - i * 0.42, false); y += size * 0.98 + (lifts[i + 1] || 0); });
        if (cue.date) {
          const dl = lt - at - 1.25, ds = 76;
          slam(g, M, cue.date, LEFT, y + 40, { ...o, size: ds, tracking: 0.04 }, dl, true);
          y += 40 + ds;
        }
        if (cue.sub) {
          g.globalAlpha = M.e(lt, at + 1.8, at + 2.3);
          const parts = cue.sub.split(' · '), so = { size: 28, family: D, weight: 300, tracking: 0.06 };
          let ls = [cue.sub], best = M.measure(g, cue.sub, so);
          if (best > 1500) { best = 1e9; for (let k = 1; k < parts.length; k++) { const A = parts.slice(0, k).join(' · '), B = parts.slice(k).join(' · '), m = Math.max(M.measure(g, A, so), M.measure(g, B, so)); if (m < best) { best = m; ls = [A, B]; } } }
          ls.forEach((l, i) => M.text(g, l.toUpperCase(), LEFT, H - MARGIN - 52 + i * 40, { ...so, color: P.paper }));
          g.globalAlpha = 1;
        }
      },
    },

    post(g, c) {
      const v = g.createRadialGradient(W * 0.56, H * 0.5, H * 0.42, W * 0.56, H * 0.5, W * 0.72);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.78)');
      g.fillStyle = v; g.fillRect(0, 0, W, H);
      c.M.grain(g, c.W, c.H, c.frame, 0.10);
    },
  };
})();
