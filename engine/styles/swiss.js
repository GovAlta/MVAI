/* STYLE: swiss — International Typographic Style, kinetic.
 * Paper F1EEE7, ink 111111, signal red E4322B. Archivo Black display, Inter UI.
 * Motion: hard cuts on beats, words spring up out of masks as they are sung, red blocks slam
 * into grid cells on downbeats. Flat colour, no gradients, no glow. Left-aligned grid.
 */
(function () {
  const P = { paper: '#F1EEE7', ink: '#111111', red: '#E4322B', mute: '#8C877E', line: 'rgba(17,17,17,0.08)' };
  const D = 'Archivo Black', U = 'Inter';
  const COLS = 12, MARGIN = 96;
  const col = (W, i) => MARGIN + i * (W - MARGIN * 2) / COLS;
  const N = { bg: '#F1EEE7', ink: '#111111', ghost: 'rgba(17,17,17,0.10)', line: 'rgba(17,17,17,0.08)', block: '#E4322B' };
  const INV = { bg: '#111111', ink: '#F1EEE7', ghost: 'rgba(241,238,231,0.13)', line: 'rgba(241,238,231,0.07)', block: '#E4322B' };
  const RED = { bg: '#E4322B', ink: '#111111', ghost: 'rgba(17,17,17,0.16)', line: 'rgba(17,17,17,0.10)', block: '#111111' };
  let K = N;
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const TLX = () => window.TIMELINE || { cues: [] };
  // the video's name: timeline title, else its longest title cue, else the cta text, else its key words
  function NAME() {
    const T = TLX(), cs = T.cues || [];
    if (T.title && String(T.title).trim()) return String(T.title).trim();
    const ts = cs.filter((c) => c.type === 'title' && c.text).sort((a, b) => b.text.length - a.text.length);
    if (ts[0]) return ts[0].text;
    const cta = cs.find((c) => c.type === 'cta' && c.text && c.text.trim());
    if (cta) return cta.text.replace(/\s*\|\s*/g, ' ');
    return M.keyWords().join(' ');
  }
  // films without chorus/bridge sections (narration, explainers) still vary: lyric cues rotate the palettes
  let SECTIONED = null, LYR = null;
  function lyricPalette(cue) {
    const cs = TLX().cues || [];
    if (SECTIONED === null) { SECTIONED = cs.some((c) => c.section === 'chorus' || c.section === 'bridge'); LYR = cs.filter((c) => c.type === 'lyric'); }
    if (SECTIONED || !cue || cue.type !== 'lyric') return N;
    return [N, INV, N, RED][LYR.indexOf(cue) % 4] || N;
  }
  const isFirst = (cue) => cue.t0 <= 0.05;   // a cue that opens the film starts finished: frame 0 is a full composition

  function grid(g, W, H) {
    g.strokeStyle = K.line; g.lineWidth = 1;
    for (let i = 0; i <= COLS; i++) { const x = Math.round(col(W, i)) + 0.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = MARGIN; y < H; y += 120) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); }
  }

  // a red block that lands in a seeded grid cell on each downbeat, during high-energy sections
  function blocks(g, c) {
    const { t, W, H, M } = c, D_ = M.A.downbeats;
    const i = M.lastOf(D_, t); if (i < 0 || c.energy < 0.35) return;
    for (let k = Math.max(0, i - 1); k <= i; k++) {
      const r = M.rng(k * 7 + 3), lt = t - D_[k];
      const cx = Math.floor(r() * 10), cy = 0, cw = 1 + Math.floor(r() * 2), ch = 1 + Math.floor(r() * 2);
      const x = col(W, cx), w = col(W, cx + cw) - x, y = MARGIN + cy * 120, h = ch * 120;
      const p = M.sp(lt, 'snappy'), out = k < i ? M.ease.inExpo(M.map(t - D_[i], 0, 0.25)) : 0;
      g.fillStyle = r() < 0.75 ? K.block : K.ink;
      g.globalAlpha = 0.9 - out;
      const horiz = r() < 0.5;
      if (horiz) g.fillRect(x, y, w * p * (1 - out), h); else g.fillRect(x, y + h * (1 - p), w, h * p * (1 - out));
    }
    g.globalAlpha = 1;
  }

  const STYLE = window.STYLE = {
    name: 'swiss',
    fonts: [`400 100px "${D}"`, `400 30px "${U}"`, `600 30px "${U}"`, `700 30px "${U}"`, `800 30px "${U}"`],
    bg(g, c) {
      const { W, H } = c;
      const sec = c.cue && c.cue.section;
      K = sec === 'chorus' ? INV : sec === 'bridge' ? RED : lyricPalette(c.cue);
      g.fillStyle = K.bg; g.fillRect(0, 0, W, H);
      // chorus: downbeat flash bar sweeps across
      if (sec === 'chorus') { const i = M.lastOf(M.A.downbeats, c.t), lt = c.t - M.A.downbeats[i]; const u = M.ease.outExpo(M.clamp(lt / 0.5)); g.fillStyle = 'rgba(228,50,43,0.9)'; g.fillRect(-W * 0.3 + u * W * 1.6, 0, 18 + 60 * Math.exp(-lt * 6), H); }
      grid(g, W, H);
      blocks(g, c);
      // no main cue (before the first one, in a gap, after the last): hold on the video's name, finished
      if (!c.cue) { const nm = NAME(); if (nm) { g.save(); STYLE.cues.title(g, { text: nm.toUpperCase(), hold: true }, { ...c, lt: 5, dur: Infinity }); g.restore(); } }
    },
    cues: {
      title(g, cue, c) {
        const { W, H, M, dur } = c;
        const lt = isFirst(cue) ? c.lt + 1.5 : c.lt;
        const maxW = W - MARGIN * 2;
        const subLines = cue.sub ? M.wrap(g, cue.sub, maxW, { size: 34, family: U, weight: 600 }).slice(0, 2) : [];
        const room = H - MARGIN * 2 - Math.max(170, (cue.kicker ? 90 : 20) + (subLines.length ? 60 + subLines.length * 44 : 100));
        let words = String(cue.text || '').split(/\s+/).filter(Boolean);
        let y, sizes;
        // stack: each word fills width, sized to fit
        sizes = words.map((w) => M.fit(g, w, maxW, { family: D, weight: 400, tracking: -0.02 }, 60, 330));
        let total = sizes.reduce((a, s) => a + s * 0.86, 0);
        if (total > room) { sizes = sizes.map((s) => s * room / total); total = room; }
        if (Math.min(...sizes) < 110) {
          // long title: wrap into rows at one size (largest that fits the room), never below a readable size
          let rows = [words.join(' ')], s = 200;
          for (s = 200; s >= 64; s -= 8) { rows = M.wrap(g, words.join(' '), maxW, { size: s, family: D, tracking: -0.02 }); if (rows.length * s * 0.98 <= room && rows.every((r) => M.measure(g, r, { size: s, family: D, tracking: -0.02 }) <= maxW)) break; }
          s = Math.max(s, 64); words = rows; sizes = rows.map(() => s); total = rows.length * s * 0.98;
          y = (cue.kicker ? MARGIN + 90 : MARGIN + 20) + (room - total) / 2 + s * 0.76;
        } else y = H / 2 - total / 2 + sizes[0] * 0.72 + 30;
        const out = cue.hold ? Infinity : dur - 0.35;
        words.forEach((w, i) => {
          const tin = i * 0.12;
          M.letters(g, w, MARGIN - 2, y, lt - tin, { size: sizes[i], family: D, weight: 400, color: i === words.length - 1 ? P.red : P.ink, stagger: Math.min(0.022, 0.6 / w.length), out: out - tin, tracking: -0.02 });
          y += sizes[i] * 0.12 + (sizes[i + 1] || 0) * 0.76;
        });
        if (cue.kicker) {
          const p = M.e(lt, 0.2, 0.8);
          g.fillStyle = P.ink; g.fillRect(MARGIN, MARGIN, (W - MARGIN * 2) * p, 6);
          M.text(g, cue.kicker.toUpperCase(), MARGIN, MARGIN + 50, { size: 28, family: U, weight: 800, tracking: 0.18, color: P.ink });
        }
        if (subLines.length) {
          const a = M.e(lt, 0.6, 1.0) * (1 - M.map(lt, out, out + 0.2));
          g.globalAlpha = a; subLines.forEach((l, i) => M.text(g, l, MARGIN, H - MARGIN - (subLines.length - 1 - i) * 44, { size: 34, family: U, weight: 600, color: P.ink })); g.globalAlpha = 1;
        }
      },

      lyric(g, cue, c) {
        const { W, H, M, t } = c;
        const li = M.lineAt(cue, t), line = cue.lines[li];
        if (!line || t < line.t0 - 0.3 || t > line.t1 + 0.3) return;
        const maxW = W - MARGIN * 2;
        let size = 120, lay;
        const words = line.words && line.words.length ? line.words : String(line.text || '').split(/\s+/).filter(Boolean).map((w, k, a) => ({ w, s: line.t0 + (line.t1 - line.t0) * k / a.length }));
        const fits = (L, s) => Math.max(...L.map((w) => w.x + w.width)) <= maxW;
        const room = H - MARGIN - 170 - (MARGIN + 40);   // top of the line marker .. last baseline
        const ladder = cue.hero ? [300, 260, 230, 200, 170, 140] : [240, 210, 180, 150, 125];
        let ok = false;
        for (const s of ladder) {
          lay = M.layoutWords(g, words, { size: s, family: D, tracking: -0.03, maxW, lineH: 1.08 });
          size = s; if (lay.rows <= 2 && fits(lay, s)) { ok = true; break; }
        }
        // long line: the largest size whose rows fit the frame, down to a readable floor
        if (!ok) for (let s = 125; s >= 72; s -= 6) {
          lay = M.layoutWords(g, words, { size: s, family: D, tracking: -0.03, maxW, lineH: 1.08 });
          size = s; if (fits(lay, s) && (lay.rows - 1) * s * 1.08 + s * 0.95 <= room) break;
        }
        const yBase = H - MARGIN - 170 - (lay.rows - 1) * size * 1.08;   // last row sits above caption zone
        const enter = M.sp(t - line.t0 + 0.3, 'snappy');
        const exitP = M.ease.inExpo(M.map(t, line.t1, line.t1 + 0.28));
        // line index marker
        g.fillStyle = K.ink; g.fillRect(MARGIN, yBase - size * 0.95, 64 * enter, 10);
        M.text(g, String(li + 1).padStart(2, '0') + ' / ' + String(cue.lines.length).padStart(2, '0'), MARGIN + 84, yBase - size * 0.95 + 11, { size: 22, family: U, weight: 800, tracking: 0.12, color: K.ink });
        for (const w of lay) {
          const lt = t - w.s + 0.06, sung = lt >= 0;
          const hero = HERO.test(w.w);
          const x = MARGIN + w.x, y = yBase + w.y;
          g.save();
          g.beginPath(); g.rect(x - 20, y - size * 0.9, w.width + 40, size * 1.12); g.clip();
          const dyIn = (1 - enter) * size, dyOut = -exitP * size * 1.1;
          // ghost of the unsung word
          M.text(g, w.w, x, y + dyIn + dyOut, { size, family: D, tracking: -0.03, color: K.ghost });
          if (sung) {
            const p = M.sp(lt, 'snappy');
            const dy = (1 - p) * size * 0.85 + dyOut;
            if (hero) { g.fillStyle = K === RED ? '#111111' : P.red; g.fillRect(x - 12, y - size * 0.76 + dy, (w.width + 24) * M.e(lt, 0, 0.22), size * 0.9); }
            M.text(g, w.w, x, y + dy, { size, family: D, tracking: -0.03, color: hero ? (K === RED ? '#F1EEE7' : P.paper) : K.ink });
          }
          g.restore();
        }
      },

      fact(g, cue, c) {
        const { W, H, M, lt, dur } = c;
        const out = M.ease.inExpo(M.map(lt, dur - 0.25, dur));
        const big = cue.big;
        const size = Math.min(M.fit(g, big, W - MARGIN * 2 - 40, { family: D, tracking: -0.03 }, 90, 400), 400);
        const x = MARGIN + 6, y = H * 0.18 + size * 0.86;
        const bw = M.measure(g, big, { size, family: D, tracking: -0.03 });
        const sw = M.e(lt, 0, 0.45, M.ease.outQuint);
        g.fillStyle = P.red; g.fillRect(0, y - size * 0.86, (x + bw + 40) * sw * (1 - out), size * 1.0);
        M.letters(g, big, x, y, lt - 0.08, { size, family: D, color: P.paper, stagger: 0.04, tracking: -0.03, out: dur - 0.3 });
        const ly = y + size * 0.14 + 110;
        const a = M.e(lt, 0.25, 0.7) * (1 - out);
        g.globalAlpha = a;
        if (cue.kicker) { g.fillStyle = P.ink; g.fillRect(MARGIN, ly - 56, 64, 10); M.text(g, cue.kicker.toUpperCase(), MARGIN + 84, ly - 45, { size: 24, family: U, weight: 800, tracking: 0.18, color: P.ink }); }
        const lines = cue.label ? M.wrap(g, cue.label, col(W, 9) - MARGIN, { size: 64, family: U, weight: 800 }) : [];
        lines.forEach((l, i) => M.text(g, l, MARGIN, ly + 40 + i * 74 + (1 - M.sp(lt - 0.25 - i * 0.06)) * 40, { size: 64, family: U, weight: 800, tracking: -0.02, color: P.ink }));
        if (cue.note) M.text(g, cue.note, MARGIN, ly + 40 + lines.length * 74 + 10, { size: 30, family: U, weight: 600, color: P.mute });
        g.globalAlpha = 1;
      },

      facts(g, cue, c) {
        const { W, H, M, t } = c;
        const i = M.lastOf(cue.items, t); if (i < 0) return;
        const it = cue.items[i], lt = t - it.t;
        const size = M.fit(g, it.big, W - MARGIN * 2 - 40, { family: D, tracking: -0.03 }, 90, 460);
        const s = 1 + 0.06 * Math.exp(-lt * 9);
        g.save(); g.translate(MARGIN, H * 0.56); g.scale(s, s);
        g.fillStyle = i % 2 ? P.red : P.ink; g.fillRect(-MARGIN, -size * 0.9, W * 2, size * 1.12);
        M.text(g, it.big, 0, 0, { size, family: D, color: P.paper, tracking: -0.03 });
        g.restore();
        if (it.label) M.text(g, String(it.label).toUpperCase(), MARGIN, H * 0.56 + size * 0.5, { size: 40, family: U, weight: 800, tracking: 0.12, color: P.ink });
        // progress ticks
        cue.items.forEach((_, k) => { g.fillStyle = k <= i ? P.ink : P.line; g.fillRect(MARGIN + k * 44, MARGIN, 32, 8); });
      },

      caption(g, cue, c) {
        const { W, H, M, lt, dur } = c;
        const p = M.sp(lt, 'panel') * (1 - M.ease.inExpo(M.map(lt, dur - 0.3, dur)));
        if (!cue.text) return;
        const o = { size: 32, family: U, weight: 700 };
        const lines = M.wrap(g, cue.text, W - MARGIN * 2 - 64, o).slice(0, 3), bh = 64 + (lines.length - 1) * 42;
        const w = Math.max(...lines.map((l) => M.measure(g, l, o))) + 64, top = H - MARGIN - bh;
        g.fillStyle = P.ink; g.fillRect(MARGIN, top, w * p, bh);
        g.save(); g.beginPath(); g.rect(MARGIN, top, w * p, bh); g.clip();
        lines.forEach((l, i) => M.text(g, l, MARGIN + 32, top + 43 + i * 42, { ...o, color: P.paper }));
        g.restore();
      },

      cta(g, cue, c) {
        const { W, H, M, lt } = c;
        g.fillStyle = P.red; g.fillRect(0, 0, W * M.e(lt, 0, 0.6, M.ease.inOutQuart), H);
        // scrolling band of the name, bottom, moves with time, pulses on beats
        g.save(); g.globalAlpha = 0.16 * M.e(lt, 0.6, 1.4); const band = NAME().toUpperCase() + ' · ';
        const bw = M.measure(g, band, { size: 220, family: D }); const off = -((c.t * 140) % bw);
        for (let x = off; x < W; x += bw) M.text(g, band, x, H - 40, { size: 220, family: D, color: P.ink });
        g.restore();
        // the end card's words: its own text, else the video's name; each '|' part kept, wrapped if it will not fit at 150
        const txt = cue.text && cue.text.trim() ? cue.text : NAME();
        const maxW = W - MARGIN * 2, fo = (s) => ({ size: s, family: D, tracking: -0.02 });
        const parts = txt.split('|').map((l) => l.trim()).filter(Boolean);
        let fs = Math.min(150, ...parts.map((l) => M.fit(g, l, maxW, fo(100), 40, 150)));
        let lines = parts;
        if (fs < 110) { fs = 110; lines = parts.flatMap((l) => M.wrap(g, l, maxW, fo(fs))); while (fs > 72 && lines.some((l) => M.measure(g, l, fo(fs)) > maxW)) { fs -= 8; lines = parts.flatMap((l) => M.wrap(g, l, maxW, fo(fs))); } }
        const subL = cue.sub ? M.wrap(g, cue.sub, W * 0.6, { size: 34, family: U, weight: 600 }) : [];
        const below = (cue.date ? 180 : 70) + subL.length * 44;
        let y = Math.max(MARGIN + 60 + fs * 0.75, Math.min(H * 0.36, H - MARGIN - below - (lines.length - 1) * fs));
        lines.forEach((l, i) => { M.letters(g, l, MARGIN, y, lt - 0.4 - i * 0.12, { size: fs, family: D, color: P.paper, stagger: Math.min(0.02, 0.6 / l.length), tracking: -0.02 }); y += fs; });
        const a = M.e(lt, 1.0, 1.5);
        g.globalAlpha = a;
        if (cue.kicker) M.text(g, cue.kicker.toUpperCase(), MARGIN, MARGIN + 30, { size: 28, family: U, weight: 800, tracking: 0.2, color: P.paper });
        if (cue.date) { g.fillStyle = P.ink; const dw = M.measure(g, cue.date, { size: 64, family: D }) + 60; g.fillRect(MARGIN, y + 10, dw, 100); M.text(g, cue.date, MARGIN + 30, y + 84, { size: 64, family: D, color: P.paper }); }
        subL.forEach((l, i) => M.text(g, l, MARGIN, y + (cue.date ? 180 : 70) + i * 44, { size: 34, family: U, weight: 600, color: P.paper }));
        g.globalAlpha = 1;
      },
    },
    post(g, c) { c.M.grain(g, c.W, c.H, c.frame, 0.05); },
  };
})();
