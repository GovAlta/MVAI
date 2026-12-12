/* STYLE: deconstructed — David Carson / Neville Brody, industrial and raw.
 * Ground 1A1A1A, raw white F0F0F0, rust D4501E (the one accent: "this word lands").
 * Space Grotesk 700 display (uppercase, tight), Space Mono for meta.
 * Motion: every word scrambles through mono glyphs (on twos, 15 Hz) and snaps to Grotesk exactly on
 * its sung time (40 ms lead), with a back-out slam. Blocks sit on hard angles; exits are steps(8).
 * Texture: scan-lines, grain, deterministic slice glitches on beats (2 frames max).
 * Bridge inverts to raw white paper. Rust text is never used for reading (contrast): words on
 * rust are near-black ink.
 */
(function () {
  const SG = 'Space Grotesk', SM = 'Space Mono';
  const DARK = { bg: '#1A1A1A', fg: '#F0F0F0', soft: '#A8A8A8', ghost: 'rgba(240,240,240,', ink: '#0D0D0D' };
  const LIGHT = { bg: '#F0F0F0', fg: '#1A1A1A', soft: '#4A4A4A', ghost: 'rgba(26,26,26,', ink: '#0D0D0D' };
  const RUST = '#D4501E';
  const MG = 96, TR = -0.035;
  const GL = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789#%&/<>+=*';
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const deg = (d) => d * Math.PI / 180;
  const clean = (w) => w.replace(/[^A-Za-z0-9'’]/g, '');

  const theme = (c) => (c.cue && c.cue.section === 'bridge' ? LIGHT : DARK);

  // ---------- scramble-then-snap ----------
  // Draws `str` with its left edge at x (baseline y). Chars lock left→right; the last char locks at tLock.
  // Returns true when fully locked.
  function scramble(g, str, x, y, size, t, tLock, o) {
    const dur = o.dur ?? 0.3, start = tLock - dur, n = str.length;
    const fo = { size, family: SG, weight: 700, tracking: o.tracking ?? TR };
    if (t < start) {
      // faint pre-lock outline: alpha carried by globalAlpha so it is declared as texture, not reading text
      if (o.ghost) { g.save(); g.globalAlpha *= o.ghostA ?? 0.22; M.text(g, str, x, y, { ...fo, stroke: o.ghost + '1)', lineWidth: 2, noFill: true }); g.restore(); }
      return false;
    }
    if (t >= tLock) { M.text(g, str, x, y, { ...fo, color: o.color }); return true; }
    const step = Math.floor(t * 15);
    for (let i = 0; i < n; i++) {
      const ch = str[i]; if (ch === ' ') continue;
      const px = x + M.measure(g, str.slice(0, i), fo), cw = M.measure(g, ch, fo);
      const li = start + dur * (i + 1) / n;
      if (t >= li) M.text(g, ch, px, y, { ...fo, tracking: 0, color: o.color });
      else {
        const r = M.hash((o.seed || 0) * 13.17 + i * 7.71 + step * 0.917);
        const gch = GL[Math.floor(r * GL.length)];
        M.text(g, gch, px + cw / 2, y - size * 0.04, { size: size * 0.86, family: SM, weight: 700, color: o.scr || RUST, align: 'center' });
      }
    }
    return false;
  }

  // slam scale after lock (back-out settle, 0.18 s)
  const slam = (t, tLock, amt = 0.1) => { if (t < tLock) return 1; const k = M.map(t, tLock, tLock + 0.18); return 1 + amt * (1 - M.ease.outBack(k)); };
  // steps(n) exit progress 0..1 over d seconds
  const lead = (x, d, n = 4) => (x < 0 ? 0 : Math.min(1, (Math.floor(M.clamp(x / d) * n) + 1) / n));
  const steps = (x, d, n = 8) => Math.min(1, Math.floor(M.clamp(x / d) * n) / n);

  // ---------- angled row stacking ----------
  // rows: [{x, rw, a, up, dn}] (x = left edge, up/dn = ink above/below the rotation centre). Rows sit `step` apart; a row is
  // pushed down only when its tilted top would come within `gap` of the tilted bottom of the row above (long rows at
  // opposing angles converge at one end). Returns each row's centre offset from the first.
  const ACC = /[À-ÖØ-ÞĀ-ž]/;
  function stack(rows, step, gap) {
    const ys = [];
    rows.forEach((r, i) => {
      let y = i ? ys[i - 1] + step : 0;
      if (i) {
        const p = rows[i - 1], pc = p.x + p.rw / 2, rc = r.x + r.rw / 2;
        const x0 = Math.max(p.x, r.x), x1 = Math.min(p.x + p.rw, r.x + r.rw);
        if (x1 > x0) for (const X of [x0, x1]) {
          const bot = ys[i - 1] + (X - pc) * Math.tan(p.a) + p.dn / Math.cos(p.a);
          const top = y + (X - rc) * Math.tan(r.a) - r.up / Math.cos(r.a);
          if (top - bot < gap) y += gap - (top - bot);
        }
      }
      ys.push(y);
    });
    return ys;
  }

  // the video's own name: timeline title, else its main (longest) title cue, else its first fact
  function filmTitle() {
    const TL = window.TIMELINE, cues = TL.cues || [];
    if (TL.title) return String(TL.title);
    const ti = cues.filter((q) => q.type === 'title' && q.text).sort((a, b) => b.text.length - a.text.length)[0];
    if (ti) return ti.text;
    const f = cues.find((q) => q.big || (q.items && q.items.length));
    return f ? (f.big || f.items[0].big) : '';
  }
  // gaps with no main cue (before the first cue, or between cues) get a title card so no frame is left bare
  let GAPS = null;
  function gapCue(t) {
    if (!GAPS) {
      const main = (window.TIMELINE.cues || []).filter((q) => q.type !== 'caption').sort((a, b) => a.t0 - b.t0);
      GAPS = []; let end = 0;
      for (const q of main) { if (q.t0 - end > 0.3) GAPS.push({ type: 'title', t0: end, t1: q.t0, text: filmTitle(), gap: true }); end = Math.max(end, q.t1); }
      const D = window.TIMELINE.duration || end; if (D - end > 0.3) GAPS.push({ type: 'title', t0: end, t1: D, text: filmTitle(), gap: true, hold: true });
    }
    return GAPS.find((q) => t >= q.t0 && t < q.t1) || null;
  }

  // ---------- caption awareness ----------
  const CAPS = () => (window.TIMELINE.cues || []).filter((q) => q.type === 'caption');
  const capOverlaps = (a, b) => CAPS().some((q) => q.t0 < b + 0.3 && q.t1 > a - 0.3);

  // ---------- lyric line layout (cached, constant for the whole line) ----------
  // a hero word's rust box reaches heroPad past the word: the words beside it move out by the same amount, so the
  // word space stays visible outside the box at every type size
  const heroPad = (size) => Math.min(16, size * 0.06);
  // Each word also gets .room: the clear space beside it (box edge to neighbour), which caps how far its slam may grow it.
  function heroSpace(g, lay, size) {
    const pad = heroPad(size), rows = lay.rows;
    let row = -1, shift = 0, prevHero = false;
    for (const w of lay) {
      if (w.row !== row) { row = w.row; shift = 0; prevHero = false; }
      w.hero = HERO.test(clean(w.w));
      if (w.x > 0 && (w.hero || prevHero)) shift += pad + size * 0.06;
      w.x += shift; prevHero = w.hero;
    }
    lay.forEach((w, i) => {
      const ext = (q) => (q.hero ? pad : 0), a = lay[i - 1], b = lay[i + 1];
      const gl = a && a.row === w.row ? w.x - ext(w) - (a.x + a.width + ext(a)) : Infinity;
      const gr = b && b.row === w.row ? b.x - ext(b) - (w.x + w.width + ext(w)) : Infinity;
      w.room = Math.min(gl, gr);
    });
    lay.rows = rows; return lay;
  }
  const LCACHE = new Map();
  function lineLayout(g, cue, li, W, H) {
    const key = cue.t0 + ':' + li;
    if (LCACHE.has(key)) return LCACHE.get(key);
    const line = cue.lines[li], r = M.rng(Math.round(cue.t0 * 100) + li * 977);
    const src = line.words && line.words.length ? line.words : String(line.text || '').split(/\s+/).filter(Boolean).map((w, i, a) => ({ w, s: line.t0 + (line.t1 - line.t0) * i / a.length, e: line.t0 + (line.t1 - line.t0) * (i + 1) / a.length }));
    if (!line.words || !line.words.length) line.words = src;
    const words = src.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    const cap = capOverlaps(line.t0, line.t1);
    const top = MG + 56, bottom = cap ? H - MG - 64 - 16 - 56 : H - MG - 20;
    let ang = deg((r() < 0.5 ? -1 : 1) * (2 + r() * 1.6));
    const LH = words.some((w) => ACC.test(w.w)) ? 1.16 : 0.98;   // accented capitals need room above the cap line
    const maxW = W - MG * 2 - 70;
    const sizes = cue.hero ? [290, 260, 230, 205, 180, 160, 140, 125, 112] : [230, 205, 180, 160, 140, 125, 112];
    let lay, size;
    for (const s of sizes) {
      lay = heroSpace(g, M.layoutWords(g, words, { size: s, family: SG, weight: 700, tracking: TR, maxW, lineH: LH }), s);
      size = s;
      const bw = Math.max(...lay.map((w) => w.x + w.width)), bh = (lay.rows - 1) * s * LH + s * 0.76;
      if (lay.rows <= 3 && bw <= maxW && bh + bw * Math.abs(Math.sin(ang)) + 40 <= bottom - top) break;
    }
    // a stacked block of very wide words is tilted less, so neighbouring rows never ride into each other (|tilt| <= 0.38 of the type size per word width)
    if (lay.rows > 1) { const ww = Math.max(...lay.map((w) => w.width)), lim = Math.asin(Math.min(1, 0.38 * size / ww)); if (Math.abs(ang) > lim) ang = Math.sign(ang) * lim; }
    const bw = Math.max(...lay.map((w) => w.x + w.width)), bh = (lay.rows - 1) * size * LH + size * 0.76;
    const slackX = (maxW - bw);
    const cx = MG + 35 + bw / 2 + slackX * (0.15 + r() * 0.7);
    const cy = (top + bottom) / 2 + (r() - 0.5) * Math.max(0, (bottom - top) - bh - bw * Math.abs(Math.sin(ang)) - 40) * 0.6;
    const L = { lay, size, ang, bw, bh, cx, cy, cap };
    LCACHE.set(key, L);
    return L;
  }

  // ---------- background pieces ----------
  function ghostWord(cue) {
    if (!cue) return null;
    if (cue.type === 'lyric') {
      let best = '';
      for (const l of cue.lines) for (const w of l.words) { const s = clean(w.w); if (s.length > best.length) best = s; }
      return best.toUpperCase();
    }
    return null;
  }

  function rules(g, c, P, accent) {
    const { t, W, H, M } = c, D_ = M.A.downbeats;
    const di = Math.max(0, M.lastOf(D_, t));
    const r = M.rng(di * 31 + 5);
    g.save();
    g.strokeStyle = P.ghost + '0.13)'; g.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const a = deg(-14 + r() * 28), y0 = H * (0.15 + r() * 0.7);
      g.beginPath(); g.moveTo(-50, y0 - Math.tan(a) * (W / 2 + 50)); g.lineTo(W + 50, y0 + Math.tan(a) * (W / 2 + 50)); g.stroke();
    }
    // one rust hairline (the accent), re-angled every downbeat; only behind big lyric type
    if (!accent) { g.restore(); return; }
    const a = deg(-8 + r() * 16), y0 = H * (0.1 + r() * 0.8);
    g.strokeStyle = RUST; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-50, y0 - Math.tan(a) * (W / 2 + 50)); g.lineTo(W + 50, y0 + Math.tan(a) * (W / 2 + 50)); g.stroke();
    g.restore();
  }

  function slab(g, c, alpha, wide) {
    const { t, W, H, M } = c, D_ = M.A.downbeats;
    const di = M.lastOf(D_, t); if (di < 0) return;
    const r = M.rng(di * 53 + 11), lt = t - D_[di];
    const a = deg(-18 + r() * 36), y0 = H * (0.25 + r() * 0.5), h = H * (wide ? 0.5 : 0.32) * (0.7 + r() * 0.5);
    // 2-frame snap: first frame at 60% height, then full
    const hh = lt < 1 / 30 ? h * 0.6 : h;
    g.save(); g.translate(W / 2, y0); g.rotate(a);
    g.fillStyle = M.hex(RUST, alpha); g.fillRect(-W, -hh / 2, W * 2, hh);
    g.restore();
  }

  // ---------- glitch buffer ----------
  let buf = null, bg2 = null;
  function slices(g, c, n, amp, tint) {
    const { W, H } = c;
    if (!buf) { buf = document.createElement('canvas'); buf.width = W; buf.height = 220; bg2 = buf.getContext('2d'); }
    const r = M.rng(c.beatIdx * 97 + 13);
    for (let k = 0; k < n; k++) {
      const h = Math.round(6 + r() * 54), y = Math.round(r() * (H - h)), dx = Math.round((r() - 0.5) * 2 * amp);
      bg2.clearRect(0, 0, W, h); bg2.drawImage(g.canvas, 0, y, W, h, 0, 0, W, h);
      g.drawImage(buf, 0, 0, W, h, dx, y, W, h);
      if (tint && k === 0) { g.fillStyle = M.hex(RUST, 0.85); g.fillRect(0, y + h - 3, W, 3); }
    }
  }

  let scanPat = null;
  function scan(g, c) {
    if (!scanPat) { const s = document.createElement('canvas'); s.width = 4; s.height = 4; const x = s.getContext('2d'); x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, 0, 4, 1); x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(0, 1, 4, 1); scanPat = g.createPattern(s, 'repeat'); }
    g.save(); g.fillStyle = scanPat; g.fillRect(0, 0, c.W, c.H); g.restore();
  }

  // mono meta line with a rust tick
  function meta(g, str, x, y, P, size = 24) {
    g.fillStyle = RUST; g.fillRect(x, y - size * 0.7, size * 0.7, size * 0.7);
    M.text(g, str, x + size * 1.2, y, { size, family: SM, weight: 700, tracking: 0.08, color: P.fg });
  }

  // first beat at/after time
  const beatAfter = (t) => { const b = M.A.beats; for (let i = 0; i < b.length; i++) if (b[i] >= t) return b[i] - t < 0.45 ? b[i] : t; return t; };

  // CTA rows: the cue's own rows ('|' splits), wrapped and shrunk only when they do not fit (floor 72 px); text falls back to the film's title
  const CCACHE = new Map();
  function ctaLayout(g, cue, W, H) {
    if (CCACHE.has(cue)) return CCACHE.get(cue);
    const maxW = W - MG * 2 - 120, TF = (s) => ({ size: s, family: SG, weight: 700, tracking: TR });
    const src = String(cue.text || filmTitle()).toUpperCase().split('|').map((s) => s.trim()).filter(Boolean);
    const sub = cue.sub ? M.wrap(g, cue.sub, 1600, { size: 30, family: SM, weight: 700 }) : [];
    const floor = H - MG - (sub.length ? (sub.length - 1) * 46 + 34 + 20 : 0);
    let size = Math.min(210, ...src.map((r) => M.fit(g, r, maxW, TF(100), 78, 210))), rows, ys, geo;
    for (; ; size -= 6) {
      rows = src.flatMap((r) => (M.measure(g, r, TF(size)) <= maxW * 1.02 ? [r] : M.wrap(g, r, maxW, TF(size))));   // 2% slack: fit() is linear, glyph widths are not
      geo = rows.map((row, i) => { const rw = M.measure(g, row, TF(size)); return { rw, x: MG + 40 + (i % 2 ? Math.min(120, maxW - rw) : 0), a: deg(i % 2 ? 2 : -3), up: size * 0.38 + (ACC.test(row) ? size * 0.18 : 0), dn: size * 0.38 }; });
      ys = stack(geo, size * 1.02, -size * 0.06);
      const bottom = MG + 110 + size * 0.76 + ys[ys.length - 1] + size * 1.02 + (cue.date ? 122 : -size * 0.7);
      if (size <= 72 || (bottom <= floor && geo.every((q) => q.rw <= maxW * 1.02))) break;
    }
    const L = { rows, size, ys, geo, sub };
    CCACHE.set(cue, L); return L;
  }

  window.STYLE = {
    name: 'deconstructed',
    fonts: [`700 100px "${SG}"`, `500 100px "${SG}"`, `700 30px "${SM}"`, `400 30px "${SM}"`],

    bg(g, c) {
      const { W, H, M, t } = c, P = theme(c), sec = c.cue && c.cue.section;
      g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
      // pre-chorus / call: a darker split block on a hard angle
      if (sec === 'pre' || sec === 'call') {
        const di = Math.max(0, M.lastOf(M.A.downbeats, t)), r = M.rng(di * 7 + 2);
        g.save(); g.translate(W * (0.3 + r() * 0.4), H / 2); g.rotate(deg(-10 + r() * 20));
        g.fillStyle = '#121212'; g.fillRect(0, -H * 2, W * 2, H * 4); g.restore();
      }
      if (sec === 'chorus') slab(g, c, 0.26, false);
      if (sec === 'outro') slab(g, c, 0.32, true);
      if (sec === 'bridge') slab(g, c, 0.16, false);
      // giant outline ghost of the cue's longest word, stepped on downbeats
      const gw = ghostWord(c.cue);
      if (gw) {
        const di = Math.max(0, M.lastOf(M.A.downbeats, t)), r = M.rng(Math.round(c.cue.t0 * 10));
        const size = M.fit(g, gw, W * 1.25, { family: SG, weight: 700, tracking: -0.05 }, 200, 700);
        g.save(); g.translate(W / 2 - (di % 4) * 40, H * (0.42 + r() * 0.2)); g.rotate(deg(-9 + r() * 4));
        g.globalAlpha = 0.07;   // texture, not reading text
        M.text(g, gw, 0, size * 0.36, { size, family: SG, weight: 700, tracking: -0.05, align: 'center', stroke: P.ghost + '1)', lineWidth: 3, noFill: true });
        g.restore();
      }
      if (!c.cue || c.cue.type !== 'facts') rules(g, c, P, c.cue && c.cue.type === 'lyric');
      if (!c.cue && c.M.A) {
        const q = gapCue(t);
        if (q && q.text) { g.save(); window.STYLE.cues.title(g, q, { ...c, lt: t - q.t0, dur: q.hold ? Infinity : q.t1 - q.t0 }); g.restore(); }
      }
    },

    cues: {
      title(g, cue, c) {
        const { W, H, M, t, lt, dur } = c, P = theme(c);
        const maxW = W - MG * 2 - 80, room = H - MG * 2 - 120 - 110;
        let size = 300, rows, ys, blockH;
        const TF = (s) => ({ size: s, family: SG, weight: 700, tracking: TR });
        for (; size >= 80; size -= 10) {
          rows = M.wrap(g, cue.text.toUpperCase(), maxW, TF(size));
          const geo = rows.map((row, i) => { const rw = M.measure(g, row, TF(size));
            // the last row carries the rust bar, which reaches 0.5 of the size above its centre: it must clear the row above too
            const last = i === rows.length - 1 && rows.length > 1;
            return { x: MG + 40 + (i % 2 ? Math.min(140, maxW - rw) : 0), rw: rw + (last ? 48 : 0), a: deg(i % 2 ? 2.2 : -3), up: (last ? size * 0.5 : size * 0.38) + (ACC.test(row) ? size * 0.18 : 0), dn: size * 0.38 }; });
          if (geo.length > 1) geo[geo.length - 1].x -= 24;
          ys = stack(geo, size * 0.95, size * 0.1); blockH = ys[ys.length - 1] + size * 0.95;
          if (size > 110 && blockH + 60 <= room && rows.every((rw) => M.measure(g, rw, TF(size)) <= maxW)) break;
          if (size <= 110 && blockH <= room + 40 && rows.every((rw) => M.measure(g, rw, TF(size)) <= maxW)) break;
        }
        size = Math.max(size, 80);
        const ex = dur - 0.24, xo = steps(lt - ex, 0.24);
        if (xo >= 1) return;
        g.globalAlpha = 1 - xo;
        g.save(); g.translate(xo * xo * 160, 0);
        if (cue.kicker) meta(g, cue.kicker.toUpperCase(), MG, MG + 34, P, 30);
        const y0 = MG + 120 + Math.max(-40, (room - blockH) / 2) + size * 0.76;
        // lock each row on successive beats after the cue starts; a film's opening card (t0 = 0) is already set on frame 0
        const open = cue.t0 < 0.01;
        let lockT = open ? 0.04 : beatAfter(cue.t0 + 0.35);
        rows.forEach((row, i) => {
          const y = y0 + ys[i];
          const a = deg(i % 2 ? 2.2 : -3), rw = M.measure(g, row, { size, family: SG, weight: 700, tracking: TR });
          const x = MG + 40 + (i % 2 ? Math.min(140, maxW - rw) : 0);
          const tl = lockT - 0.04, last = i === rows.length - 1;
          g.save(); g.translate(x + rw / 2, y - size * 0.38); g.rotate(a);
          const s = open ? 1 : slam(t, tl); g.scale(s, s);
          const sd = Math.max(0.34, tl - cue.t0 + 0.02);
          if (last && t >= tl - sd) { const p = lead(t - (tl - sd), Math.min(sd, 0.34) * 0.55, 4); g.fillStyle = RUST; g.fillRect(-rw / 2 - 24, -size * 0.5, (rw + 48) * p, size * 0.92); }
          scramble(g, row, -rw / 2, size * 0.38, size, t, tl, { color: last ? P.ink : P.fg, scr: last ? P.ink : RUST, seed: i + 3, dur: sd, ghost: P.ghost, ghostA: 0.22 });
          g.restore();
          if (!open) lockT = beatAfter(lockT + 0.3);
        });
        if (cue.sub) {
          const st = open ? 0 : lockT;
          if (t >= st - 0.3) {
            const sub = cue.sub.toUpperCase(), sz = 30;
            const w = M.measure(g, sub, { size: sz, family: SM, weight: 700, tracking: 0.06 });
            const p = steps(t - (st - 0.3), 0.3, 6);
            g.save(); g.beginPath(); g.rect(MG, H - MG - 40, (w + 40) * p, 60); g.clip();
            M.text(g, sub, MG, H - MG, { size: sz, family: SM, weight: 700, tracking: 0.06, color: P.fg });
            g.restore();
          }
        }
        g.restore(); g.globalAlpha = 1;
      },

      lyric(g, cue, c) {
        const { W, H, M, t } = c, P = theme(c);
        let li = M.lineAt(cue, t), line = cue.lines[li];
        const nx = cue.lines[li + 1];
        if (nx && t >= line.t1 && t >= nx.t0 - 0.25) { li++; line = nx; }
        if (!line || t < line.t0 - 0.25) {
          // before the very first line: preview it if close
          return;
        }
        const ex = t - line.t1; if (ex > 0.24) return;
        const L = lineLayout(g, cue, li, W, H), size = L.size;
        const xo = ex > 0 ? steps(ex, 0.24) : 0;
        const ent = t - (line.t0 - 0.25);
        g.save();
        g.globalAlpha = 1 - xo;
        g.translate(L.cx + xo * xo * 220, L.cy); g.rotate(L.ang);
        const ox = -L.bw / 2, oy = -L.bh / 2 + size * 0.76;
        // meta: line counter in mono, sits above the block
        meta(g, String(li + 1).padStart(2, '0') + ' / ' + String(cue.lines.length).padStart(2, '0'), ox, -L.bh / 2 - 34, P, 24);
        for (const w of L.lay) {
          if (ent < w.row * 0.05) continue;           // rows appear in steps
          const x = ox + w.x, y = oy + w.y, tl = w.s - 0.04;
          const hero = HERO.test(clean(w.w));
          g.save();
          // the slam may use at most half the clear space beside the word, so a landing word never swallows the word space
          const s = slam(t, tl, Math.min(hero ? 0.14 : 0.08, w.room * 0.5 / (w.width / 2 + (hero ? heroPad(size) : 0))));
          if (s !== 1) { g.translate(x + w.width / 2, y - size * 0.38); g.scale(s, s); g.translate(-(x + w.width / 2), -(y - size * 0.38)); }
          const dur = Math.min(0.3, Math.max(0.14, (w.e - w.s) + 0.12));
          if (hero && t >= tl - dur) {
            const p = lead(t - (tl - dur), dur * 0.55, 4), hr = M.rng(Math.round(w.s * 100)), pad = heroPad(size);
            // below another row the box starts a little lower and its tilt is capped, so its top corner never rises into the
            // line above (whose baseline sits 0.6 of the size above this row's centre; tails like Q reach a little below it)
            let ha = deg(-2.5 + hr() * 5);
            const bt = w.row > 0 ? 0.46 : 0.5;
            if (w.row > 0) { const lim = Math.atan(size * 0.05 / (w.width / 2 + pad)); if (Math.abs(ha) > lim) ha = Math.sign(ha) * lim; }
            g.save(); g.translate(x + w.width / 2, y - size * 0.38); g.rotate(ha);
            g.fillStyle = RUST; g.fillRect(-w.width / 2 - pad, -size * bt, (w.width + pad * 2) * p, size * (0.44 + bt)); g.restore();
          }
          scramble(g, w.w, x, y, size, t, tl, { color: hero ? P.ink : P.fg, scr: hero ? P.ink : RUST, seed: Math.round(w.s * 50), dur, ghost: P.ghost, ghostA: 0.24 });
          g.restore();
        }
        g.restore(); g.globalAlpha = 1;
      },

      fact(g, cue, c) {
        const { W, H, M, t, lt, dur } = c, P = theme(c);
        const ex = dur - 0.24, xo = steps(lt - ex, 0.24); if (xo >= 1) return;
        g.save(); g.globalAlpha = 1 - xo; g.translate(-xo * xo * 200, 0);
        if (cue.kicker) meta(g, cue.kicker.toUpperCase(), MG, MG + 34, P, 30);
        const big = cue.big.toUpperCase();
        const size = Math.min(300, M.fit(g, big, W - MG * 2 - 220, { family: SG, weight: 700, tracking: TR }, 110, 300));
        const bw = M.measure(g, big, { size, family: SG, weight: 700, tracking: TR });
        const a = deg(-4), sw = bw + 80, sh = size * 0.98;
        const cx = MG + 30 + sw / 2, cy = MG + 90 + sh / 2 + sw / 2 * Math.sin(-a);
        const tl = beatAfter(cue.t0 + 0.3) - 0.04;
        g.save(); g.translate(cx, cy); g.rotate(a);
        const s = slam(t, tl, 0.12); g.scale(s, s);
        const p = steps(lt, 0.2, 5);
        g.fillStyle = RUST; g.fillRect(-sw / 2, -sh / 2, sw * p, sh);
        scramble(g, big, -bw / 2, size * 0.36, size, t, tl, { color: P.ink, seed: 77, dur: 0.36, scr: P.ink });
        g.restore();
        // label: straight-ish, counter-angled for tension
        const ly = cy + sh / 2 + sw / 2 * Math.sin(-a) + 100;
        const lsz = 60, lines = M.wrap(g, cue.label, 1250, { size: lsz, family: SG, weight: 700 });
        const lt0 = tl + 0.1;
        g.save(); g.translate(MG + 40, ly); g.rotate(deg(1));
        lines.forEach((l, i) => {
          const pp = steps(t - lt0 - i * 0.08, 0.24, 6), wl = M.measure(g, l, { size: lsz, family: SG, weight: 700, tracking: -0.01 });
          g.save(); g.beginPath(); g.rect(-10, i * 72 - lsz, (wl + 20) * pp, lsz * 1.3); g.clip();
          M.text(g, l, 0, i * 72, { size: lsz, family: SG, weight: 700, tracking: -0.01, color: P.fg });
          g.restore();
        });
        if (cue.note && t > lt0 + 0.3) M.text(g, cue.note.toUpperCase(), 0, lines.length * 72 + 30, { size: 30, family: SM, weight: 700, tracking: 0.06, color: P.soft });
        g.restore();
        g.restore(); g.globalAlpha = 1;
      },

      facts(g, cue, c) {
        const { W, H, M, t } = c;
        const i = M.lastOf(cue.items, t); if (i < 0) return;
        const it = cue.items[i], lt = t - it.t;
        const onRust = i % 2 === 0;
        const fg = onRust ? '#0D0D0D' : '#F0F0F0';
        g.fillStyle = onRust ? RUST : '#1A1A1A'; g.fillRect(0, 0, W, H);
        // big counter numeral ghost (item index from the list itself)
        const big = it.big.toUpperCase();
        const size = Math.min(340, M.fit(g, big, W - MG * 2 - 200, { family: SG, weight: 700, tracking: TR }, 110, 340));
        const bw = M.measure(g, big, { size, family: SG, weight: 700, tracking: TR });
        const a = deg(i % 2 ? 3.5 : -4.5);
        const tl = it.t + 0.1;
        g.save(); g.translate(W / 2, H * 0.47); g.rotate(a);
        const s = slam(t, tl, 0.12); g.scale(s, s);
        scramble(g, big, -bw / 2, size * 0.36, size, t, tl, { color: fg, seed: 200 + i, dur: 0.16, scr: onRust ? '#0D0D0D' : RUST });
        g.restore();
        const lab = it.label.toUpperCase();
        if (t >= tl - 0.05) M.text(g, lab, W / 2, H * 0.47 + size * 0.36 + 140, { size: 40, family: SM, weight: 700, tracking: 0.12, color: fg, align: 'center' });
        if (cue.kicker) {
          g.fillStyle = onRust ? '#0D0D0D' : RUST; g.fillRect(MG, MG + 34 - 21, 21, 21);
          M.text(g, cue.kicker.toUpperCase(), MG + 34, MG + 34, { size: 30, family: SM, weight: 700, tracking: 0.08, color: fg });
        }
        cue.items.forEach((_, k) => { g.fillStyle = k <= i ? fg : (onRust ? 'rgba(13,13,13,0.25)' : 'rgba(240,240,240,0.2)'); g.fillRect(W - MG - (cue.items.length - k) * 52, MG + 12, 40, 14); });
      },

      caption(g, cue, c) {
        const { W, H, M, t, lt, dur } = c, P = theme(c);
        const ex = dur - 0.2, xo = steps(lt - ex, 0.2, 6); if (xo >= 1) return;
        const sz = 28, CF = { size: sz, family: SM, weight: 700, tracking: 0.04 };
        // a caption longer than the frame wraps onto extra lines (the block grows upward), never shrinks
        const tlines = M.wrap(g, String(cue.text || '').toUpperCase(), W - MG * 2 - 136, CF);
        const tw = Math.max(...tlines.map((l) => M.measure(g, l, CF)));
        const w = tw + 64 + 72, h = 66 + (tlines.length - 1) * 40;
        const p = steps(lt, 0.24, 6) * (1 - xo);
        g.save(); g.translate(MG + w / 2, H - MG - 16 - h / 2); g.rotate(deg(-1.2));
        g.fillStyle = RUST; g.fillRect(-w / 2, -h / 2, 66 * Math.min(1, p * 3), h);
        g.fillStyle = P.fg; g.fillRect(-w / 2 + 72, -h / 2, (w - 72) * p, h);
        g.beginPath(); g.rect(-w / 2 + 72, -h / 2, (w - 72) * p, h); g.clip();
        // text scrambles in mono then settles
        const tl = cue.t0 + 0.3, x0 = -w / 2 + 72 + 32;
        tlines.forEach((txt, li) => {
          const y0 = 10 - (tlines.length - 1) * 20 + li * 40;
          if (t >= tl) { M.text(g, txt, x0, y0, { ...CF, color: P.bg }); return; }
          const step = Math.floor(t * 15), n = txt.length;
          let out = '';
          for (let k = 0; k < n; k++) out += (txt[k] === ' ' || (lt / 0.3) > (k + 1) / n) ? txt[k] : GL[Math.floor(M.hash(k * 3.1 + li * 17 + step * 0.77) * GL.length)];
          M.text(g, out, x0, y0, { ...CF, color: P.bg });
        });
        g.restore();
      },

      cta(g, cue, c) {
        const { W, H, M, t, lt } = c, P = DARK;
        // rust band slams across on entry, angled
        const bp = steps(lt, 0.3, 6);
        g.save(); g.translate(W / 2, H * 0.44); g.rotate(deg(-7));
        g.fillStyle = M.hex(RUST, 0.22); g.fillRect(-W * bp, -230, W * 2 * bp, 460); g.restore();
        if (cue.kicker) meta(g, cue.kicker.toUpperCase(), MG, MG + 34, P, 30);
        const L = ctaLayout(g, cue, W, H);
        const { rows, size, ys, geo } = L;
        let y = MG + 110 + size * 0.76, lockT = beatAfter(cue.t0 + 0.3);
        rows.forEach((row, i) => {
          y = MG + 110 + size * 0.76 + ys[i];
          const { rw, x, a } = geo[i];
          g.save(); g.translate(x + rw / 2, y - size * 0.38 + 30); g.rotate(a);
          const s = slam(t, lockT - 0.04); g.scale(s, s);
          scramble(g, row, -rw / 2, size * 0.38, size, t, lockT - 0.04, { color: P.fg, seed: 400 + i, dur: 0.4, ghost: P.ghost, ghostA: 0.22 });
          g.restore();
          lockT = beatAfter(lockT + 0.3);
        });
        y += size * 1.02;
        // date on a rust slab, near-black ink
        if (cue.date) {
          const dt = lockT - 0.04, dsz = 72, dw = M.measure(g, cue.date, { size: dsz, family: SG, weight: 700, tracking: -0.01 }) + 70;
          if (t >= dt - 0.3) {
            g.save(); g.translate(MG + 40 + dw / 2, y + 60); g.rotate(deg(-2));
            const s = slam(t, dt, 0.12); g.scale(s, s);
            g.fillStyle = RUST; g.fillRect(-dw / 2, -62, dw * steps(t - (dt - 0.3), 0.2, 5), 116);
            scramble(g, cue.date, -dw / 2 + 35, 24, dsz, t, dt, { color: '#0D0D0D', seed: 500, dur: 0.3, scr: '#0D0D0D', tracking: -0.01 });
            g.restore();
          }
          lockT = beatAfter(lockT + 0.3);
        }
        if (cue.sub && t >= lockT) {
          const lines = L.sub;
          const by = H - MG - (lines.length - 1) * 46;
          lines.forEach((l, i) => {
            const pp = steps(t - lockT - i * 0.1, 0.3, 6), wl = M.measure(g, l, { size: 30, family: SM, weight: 700 });
            g.save(); g.beginPath(); g.rect(MG - 4, by + i * 46 - 34, (wl + 8) * pp, 48); g.clip();
            M.text(g, l, MG, by + i * 46, { size: 30, family: SM, weight: 700, color: P.fg });
            g.restore();
          });
        }
      },
    },

    post(g, c) {
      const { M, t } = c, sec = c.cue && c.cue.section;
      // deterministic slice glitch: lives 2 frames after a beat
      const bi = c.beatIdx;
      if (bi >= 0 && t < (window.TIMELINE.duration || Infinity) - 2.2) {
        const bt = M.A.beats[bi], lt = t - bt;
        const isDown = M.A.downbeats.some((d) => Math.abs(d - bt) < 0.02);
        const hot = sec === 'chorus' || sec === 'outro' || (c.cue && c.cue.type === 'facts');
        if (lt < 0.067 && (hot || isDown)) slices(g, c, hot ? (isDown ? 4 : 2) : 1, hot ? 46 : 22, isDown);
      }
      scan(g, c);
      M.grain(g, c.W, c.H, c.frame, 0.07);
    },
  };
})();
