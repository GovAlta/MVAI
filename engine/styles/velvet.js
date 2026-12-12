/* STYLE: velvet — "Velvet Standard" (after Massimo Vignelli). Premium negative space and symmetry.
 * Black #0B0B0C, ivory #F2EDE3, gold #C9A84C (deep gold #8C6D1F on ivory). Cormorant Garamond
 * uppercase at 0.15em, Inter 300 labels. Sine in-out, 1.2 s entrances, long holds, hairlines that draw.
 * Gold has one meaning: the word or number that matters. The bridge inverts to an ivory field.
 */
(function () {
  const W = 1920, H = 1080, MARGIN = 96;
  const P = { black: '#0B0B0C', ivory: '#F2EDE3', gold: '#C9A84C', goldInk: '#8C6D1F' };
  const D = 'Cormorant Garamond', U = 'Inter';
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const hx = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mix = (a, b, u) => { const A = hx(a), B = hx(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * u)).join(',')})`; };
  let CAPS = null;

  // ivory field during the bridge: grows from the centre line, collapses faster
  let BR = null;
  function bridge() {
    if (!BR) { const b = (window.TIMELINE.cues || []).find((q) => q.type === 'lyric' && q.section === 'bridge'); BR = b ? [b.t0, b.t1] : [1e9, 1e9]; }
    return BR;
  }
  function invAt(M, t) {
    const [b0, b1] = bridge();
    return M.e(t, b0 - 0.3, b0, M.ease.inOutSine) * (1 - M.e(t, b1 - 0.35, b1, M.ease.inOutSine));
  }
  // a cue that ends where the bridge begins clears the stage before the ivory field opens
  const preBridgeOut = (M, cue, t) => { const b0 = bridge()[0]; return Math.abs(cue.t1 - b0) < 0.05 ? M.e(t, b0 - 0.75, b0 - 0.32, M.ease.inOutSine) : 0; };
  const ink = (inv) => mix(P.ivory, P.black, inv > 0.5 ? 1 : 0);
  const accent = (inv) => (inv > 0.5 ? P.goldInk : P.gold);
  const rule = (inv, a = 0.4) => (inv > 0.5 ? `rgba(11,11,12,${a})` : `rgba(242,237,227,${a})`);
  const sine = (M, t, a, b) => M.e(t, a, b, M.ease.inOutSine);

  // section spans from the timeline (lyric cues tagged with a section), adjacent cues merged
  const SPANS = {};
  function spans(name) {
    if (SPANS[name]) return SPANS[name];
    const out = [];
    for (const q of (window.TIMELINE.cues || []).filter((q) => q.type === 'lyric' && q.section === name).sort((a, b) => a.t0 - b.t0)) {
      const l = out[out.length - 1]; if (l && q.t0 - l[1] < 0.5) l[1] = Math.max(l[1], q.t1); else out.push([q.t0, q.t1]);
    }
    return (SPANS[name] = out);
  }
  // the one line that carries gold: the line with the most of the video's key terms (ties: the later line), else none
  function goldLine(lines) {
    let best = -1, bn = 0;
    lines.forEach((l, i) => { const n = l.split(/\s+/).filter((w) => M.key(w)).length; if (n > 0 && n >= bn) { bn = n; best = i; } });
    if (best < 0) lines.forEach((l, i) => { const n = l.split(/\s+/).filter((w) => M.hero(w)).length; if (n > 0 && n >= bn) { bn = n; best = i; } });
    return best;
  }
  // split words into n lines minimising the widest line
  function balance(g, M, words, n, o) {
    if (n <= 1 || words.length <= 1) return [words.join(' ')];
    let best = null, bw = 1e9;
    const rec = (start, k, acc) => {
      if (k === 1) { const l = words.slice(start).join(' '); const all = [...acc, l]; const m = Math.max(...all.map((x) => wordW(g, M, x, o))); if (m < bw) { bw = m; best = all; } return; }
      for (let e = start + 1; e <= words.length - k + 1; e++) rec(e, k - 1, [...acc, words.slice(start, e).join(' ')]);
    };
    if (words.length <= 16) rec(0, Math.min(n, words.length), []); else best = M.wrap(g, words.join(' '), wordW(g, M, words.join(' '), o) / n * 1.1, o);
    return best;
  }
  // the video's own name: timeline title, else its longest title cue, else its key terms
  function mainTitle() {
    const TL = window.TIMELINE, ts = (TL.cues || []).filter((q) => q.type === 'title' && q.text).map((q) => q.text).sort((a, b) => b.length - a.length);
    return String(TL.title || ts[0] || (M.keyWords ? M.keyWords().join(' ') : '') || '').toUpperCase();
  }
  let MAIN = null;
  const mainCues = () => MAIN || (MAIN = (window.TIMELINE.cues || []).filter((q) => q.type !== 'caption').sort((a, b) => a.t0 - b.t0));

  function hair(g, cx, y, w, color, lw = 1) { if (w <= 0.5) return; g.fillStyle = color; g.fillRect(Math.round(cx - w / 2), Math.round(y), Math.round(w), lw); }

  function label(g, M, str, x, y, o = {}) {
    return M.text(g, str.toUpperCase(), x, y, { size: o.size || 24, family: U, weight: 300, tracking: o.tracking ?? 0.3, color: o.color, align: 'center' });
  }

  // a word that settles: fades in with sine while its tracking closes from 0.24em to 0.15em (centred, so it never drifts)
  function settle(g, M, str, cx, y, o, p, out = 0) {
    const a = cl(p) * (1 - out); if (a <= 0.003) return;
    const tr = (o.tracking ?? 0.15) + 0.09 * (1 - M.ease.outCubic(p));
    g.globalAlpha = a;
    M.text(g, str, cx, y, { ...o, tracking: tr, align: 'center' });
    g.globalAlpha = 1;
  }

  function wordW(g, M, w, o) { return M.measure(g, w, o) - (o.tracking || 0) * o.size; } // trailing tracking off

  function layout(g, M, words, size, maxW, weightFor) {
    const space = size * 0.42, rows = [[]]; let x = 0;
    for (const w of words) {
      const hero = HERO.test(w.w), up = w.w.toUpperCase();
      const o = { size, family: D, weight: weightFor(hero), tracking: 0.15 };
      const ww = wordW(g, M, up, o);
      if (x > 0 && x + ww > maxW) { rows.push([]); x = 0; }
      rows[rows.length - 1].push({ ...w, up, hero, o, x, width: ww }); x += ww + space;
    }
    const out = [];
    rows.forEach((r, ri) => { const rw = r.length ? r[r.length - 1].x + r[r.length - 1].width : 0; r.forEach((w) => out.push({ ...w, cx: w.x - rw / 2 + w.width / 2, row: ri })); });
    out.rows = rows.length; out.widest = Math.max(...rows.map((r) => r.length ? r[r.length - 1].x + r[r.length - 1].width : 0)); return out;
  }

  const numFace = (str, o) => (/\d/.test(str) ? { ...o, family: U, weight: 200, tracking: Math.max(0.08, (o.tracking || 0) - 0.02) } : o);
  const capActive = (t) => CAPS.some((q) => t >= q.t0 && t < q.t1);

  window.STYLE = {
    name: 'velvet',
    fonts: [`200 100px "${U}"`, `300 100px "${D}"`, `400 100px "${D}"`, `500 100px "${D}"`, `italic 400 100px "${D}"`, `300 30px "${U}"`],

    bg(g, c) {
      const { M, t } = c;
      if (!CAPS) CAPS = (window.TIMELINE.cues || []).filter((q) => q.type === 'caption');
      g.fillStyle = P.black; g.fillRect(0, 0, W, H);
      // a barely-there lift in the centre: depth, not a gradient look
      const r = g.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, W * 0.6);
      r.addColorStop(0, 'rgba(255,250,240,0.035)'); r.addColorStop(1, 'rgba(255,250,240,0)');
      g.fillStyle = r; g.fillRect(0, 0, W, H);
      const sec = c.cue && (c.cue.section || c.cue.type);
      // chorus: a single gold hairline ring, drawn over 1.2 s, breathing very slowly; downbeats lift its opacity
      for (const [a0, a1] of spans('chorus')) {
        if (t < a0 - 0.1 || t > a1 + 0.8) continue;
        const draw = sine(M, t, a0, a0 + 1.2), fade = 1 - sine(M, t, a1, a1 + 0.7);
        const R = 470 + 40 * (t - a0) / (a1 - a0);
        g.save(); g.strokeStyle = `rgba(201,168,76,${(0.5 + 0.3 * c.down) * fade})`; g.lineWidth = 1.2;
        const span = 0.62 * draw;   // arcs above and below the type only, never through it
        g.beginPath(); g.arc(W / 2, H * 0.45, R, -Math.PI / 2 - span, -Math.PI / 2 + span); g.stroke();
        g.beginPath(); g.arc(W / 2, H * 0.45, R, Math.PI / 2 - span, Math.PI / 2 + span); g.stroke();
        // beat tick travelling along the upper arc
        const bi = c.beatIdx, ang = -Math.PI / 2 - span + ((bi % 16) / 15) * span * 2;
        g.fillStyle = `rgba(201,168,76,${(0.5 + 0.5 * c.beat) * fade * draw})`;
        g.beginPath(); g.arc(W / 2 + Math.cos(ang) * R, H * 0.45 + Math.sin(ang) * R, 3 + 2 * c.beat, 0, 6.283); g.fill();
        g.restore();
      }
      // pre-chorus: the axis — a vertical gold hairline that rises behind the type
      if (sec === 'pre') {
        const q0 = c.cue.t0, q1 = c.cue.t1;
        const p = sine(M, t, q0, q0 + 1.2) * (1 - sine(M, t, q1 - 0.45, q1 + 0.05));
        g.fillStyle = `rgba(201,168,76,${0.45 * p})`; g.fillRect(W / 2, MARGIN + (1 - p) * 180, 1, 180 * p); g.fillRect(W / 2, H - MARGIN - 180, 1, 180 * p);
      }
      // outro: horizon rule that lifts on downbeats
      const os = spans('outro'), o0 = os.length ? os[0][0] : 1e9, o1 = os.length ? os[os.length - 1][1] : -1;
      if (t > o0 && t < o1) {
        const p = sine(M, t, o0, o0 + 1.2) * (1 - sine(M, t, o1 - 0.6, o1));
        hair(g, W / 2, H - 230, (W - 2 * MARGIN) * p, `rgba(201,168,76,${0.5 + 0.4 * c.down})`);
      }
      // bridge: ivory field
      const inv = invAt(M, t);
      if (inv > 0) {
        const h = H * inv, cy = H * 0.45;
        g.fillStyle = P.ivory; g.fillRect(0, cy - h * 0.45 - 2, W, h + 4);
        if (inv < 1) { hair(g, W / 2, cy - h * 0.45 - 2, W, 'rgba(201,168,76,0.8)'); hair(g, W / 2, cy + h * 0.55 + 2, W, 'rgba(201,168,76,0.8)'); }
      }
      c.inv = inv;
      // between cues (and before the first one) the stage rests on the video's own name between two hairlines
      if (!c.cue) {
        const mc = mainCues(), nx = mc.find((q) => q.t0 > t), pv = mc.filter((q) => q.t1 <= t).pop();
        const aIn = pv ? sine(M, t, pv.t1 + 0.1, pv.t1 + 1.1) : 1, aOut = nx ? 1 - sine(M, t, nx.t0 - 0.45, nx.t0 - 0.05) : 1;
        const a = aIn * aOut, name = mainTitle();
        if (a > 0.003 && name) {
          const o = { size: 96, family: D, weight: 300, tracking: 0.15 };
          let ls = [name]; if (wordW(g, M, name, o) > W - 440) ls = balance(g, M, name.split(' '), Math.min(3, Math.ceil(wordW(g, M, name, o) / (W - 440))), o);
          o.size = Math.max(72, Math.min(96, ...ls.map((l) => 96 * (W - 440) / wordW(g, M, l, { ...o, size: 96 }))));
          const lh = o.size * 1.25, top = H * 0.45 - ls.length * lh / 2;
          hair(g, W / 2, top - 30, 560 * a, accent(inv));
          const gl = goldLine(ls);
          ls.forEach((l, i) => settle(g, M, l, W / 2, top + lh * i + lh * 0.5 + o.size * 0.33, { ...o, color: i === gl ? accent(inv) : ink(inv) }, a));
          hair(g, W / 2, top + ls.length * lh + 24, 160 * a, rule(inv, 0.5));
        }
      }
    },

    cues: {
      title(g, cue, c) {
        const { M, lt, dur } = c, inv = c.inv || 0;
        // the opening title is already composed on frame 0; a short title plays its entrance faster
        const k = Math.min(1, (dur - 0.5) / 2.6), lead = cue.t0 === 0 ? 2.6 : 0, L = lt / Math.max(0.35, k) + lead;
        const out = Math.max(sine(M, lt, dur - 0.5, dur), preBridgeOut(M, cue, c.t));
        const text = String(cue.text || '').toUpperCase(), words = text.split(' ');
        let lines = [text];
        const o = { size: 132, family: D, weight: 300, tracking: 0.15 };
        const fit = (ls) => Math.min(132, ...ls.map((l) => 100 * (W - 2 * 220) / wordW(g, M, l, { ...o, size: 100 })));
        if (wordW(g, M, text, o) > W - 2 * 220) {
          let best = 1, bd = 1e9;
          for (let k = 1; k < words.length; k++) { const a = wordW(g, M, words.slice(0, k).join(' '), o), b = wordW(g, M, words.slice(k).join(' '), o); if (Math.abs(a - b) < bd) { bd = Math.abs(a - b); best = k; } }
          lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
          // long titles take more lines rather than shrinking below a readable display size
          for (let n = 3; n <= 4 && fit(lines) < 100 && words.length >= n; n++) lines = balance(g, M, words, n, o);
        }
        const size = Math.max(84, fit(lines));
        const lh = size * 1.25, cy = H * 0.45;
        const top = cy - lines.length * lh / 2, bot = cy + lines.length * lh / 2;
        const rw = sine(M, L, 0.0, 1.2) * (1 - out);
        hair(g, W / 2, top - 30, 560 * rw, accent(inv));
        if (cue.kicker) { g.globalAlpha = sine(M, L, 0.3, 1.5) * (1 - out); label(g, M, cue.kicker, W / 2, top - 74, { color: ink(inv) }); g.globalAlpha = 1; }
        const gl = goldLine(lines);
        lines.forEach((ln, i) => {
          const hero = i === gl;
          settle(g, M, ln, W / 2, top + lh * i + lh * 0.5 + size * 0.33, { ...o, size, color: hero ? accent(inv) : ink(inv) }, sine(M, L, 0.4 + i * 0.4, 1.6 + i * 0.4), out);
        });
        hair(g, W / 2, bot + 24, 160 * sine(M, L, 1.2, 2.4) * (1 - out), rule(inv, 0.5));
        if (cue.sub) {
          g.globalAlpha = sine(M, L, 1.4, 2.6) * (1 - out);
          const so = { size: 44, family: D, style: 'italic', weight: 400 };
          M.wrap(g, cue.sub, 1400, so).slice(0, 2).forEach((l, i) => M.text(g, l, W / 2, bot + 92 + i * 54, { ...so, color: ink(inv), align: 'center' }));
          g.globalAlpha = 1;
        }
      },

      lyric(g, cue, c) {
        const { M, t } = c, inv = c.inv || 0;
        const hero = !!cue.hero, maxW = W - 2 * 200;
        for (let li = 0; li < cue.lines.length; li++) {
          const line = cue.lines[li], next = cue.lines[li + 1];
          const first = line.words.length ? line.words[0].s : line.t0;
          const exitEnd = Math.min(line.t1 + 0.4, next ? (next.words[0] ? next.words[0].s : next.t0) - 0.08 : cue.t1);
          const exitStart = exitEnd - 0.3;
          if (t < first - 0.1 || t >= exitEnd) continue;
          const wf = (h) => 500;
          let size, lay;
          for (const s of (hero ? [184, 166, 150, 136, 122] : [140, 128, 118, 110])) { size = s; lay = layout(g, M, line.words, s, maxW, wf); if (lay.rows <= 2) break; }
          if (lay.rows > 3) for (const s of [110, 100, 92, 84]) { size = s; lay = layout(g, M, line.words, s, maxW + 120, wf); if (lay.rows <= 3) break; }
          const lh = size * 1.18, cy = H * 0.45 - (capActive(t) ? 20 : 0);
          // a very long line keeps clear of the frame edge and of the caption band
          const top = Math.max(MARGIN + 40, Math.min(cy - lay.rows * lh / 2, H - MARGIN - 90 - lay.rows * lh));
          const out = sine(M, t, exitStart, exitEnd);
          // hairlines above and below the block draw from the centre (1.2 s, sine)
          const rp = sine(M, t, first - 0.1, first + 1.1) * (1 - out);
          const rw = Math.min(lay.widest + 120, W - 2 * MARGIN);
          hair(g, W / 2, top - 26, rw * rp, rule(inv, 0.38));
          hair(g, W / 2, top + lay.rows * lh + 18, rw * rp * 0.6, rule(inv, 0.38));
          for (const w of lay) {
            const p = sine(M, t, w.s - 0.08, w.s + 0.34);
            settle(g, M, w.up, W / 2 + w.cx, top + w.row * lh + lh * 0.5 + size * 0.32, { ...w.o, color: w.hero ? accent(inv) : ink(inv) }, p, out);
          }
        }
      },

      fact(g, cue, c) {
        const { M, dur } = c, inv = c.inv || 0, lt = c.lt / Math.max(0.35, Math.min(1, (c.dur - 0.45) / 1.7));
        const out = Math.max(sine(M, c.lt, dur - 0.45, dur), preBridgeOut(M, cue, c.t));
        const o = numFace(cue.big, { size: 100, family: D, weight: 300, tracking: 0.12 });
        o.size = Math.min(o.family === U ? 210 : 250, 100 * 1300 / wordW(g, M, cue.big, o));
        const by = H * 0.47;
        if (cue.kicker) { g.globalAlpha = sine(M, lt, 0.0, 1.0) * (1 - out); label(g, M, cue.kicker, W / 2, by - o.size * 0.7 - 70, { color: ink(inv) }); g.globalAlpha = 1; }
        settle(g, M, cue.big, W / 2, by, { ...o, color: accent(inv) }, sine(M, lt, 0.1, 1.3), out);
        hair(g, W / 2, by + 52, Math.min(900, wordW(g, M, cue.big, o)) * sine(M, lt, 0.5, 1.7) * (1 - out), accent(inv));
        g.globalAlpha = sine(M, lt, 0.6, 1.6) * (1 - out);
        const ls = M.wrap(g, cue.label, 1300, { size: 52, family: D, style: 'italic', weight: 400 });
        ls.forEach((l, i) => M.text(g, l, W / 2, by + 140 + i * 60, { size: 52, family: D, style: 'italic', weight: 400, color: ink(inv), align: 'center' }));
        if (cue.note) label(g, M, cue.note, W / 2, by + 140 + ls.length * 60 + 34, { color: ink(inv) });
        g.globalAlpha = 1;
      },

      facts(g, cue, c) {
        const { M, t, lt, dur } = c, inv = c.inv || 0;
        const i = Math.max(0, M.lastOf(cue.items, t)), it = cue.items[i];
        const nextT = cue.items[i + 1] ? cue.items[i + 1].t : cue.t1;
        const out = sine(M, t, nextT - 0.16, nextT);
        const o = numFace(it.big, { size: 100, family: D, weight: 300, tracking: 0.12 });
        o.size = Math.min(o.family === U ? 190 : 230, 100 * 1300 / wordW(g, M, it.big, o));
        const by = H * 0.50;
        const cueA = sine(M, lt, 0, 0.6);
        g.globalAlpha = cueA; if (cue.kicker) label(g, M, cue.kicker, W / 2, 250, { color: ink(inv) }); g.globalAlpha = 1;
        settle(g, M, it.big, W / 2, by, { ...o, color: accent(inv) }, sine(M, t, it.t - 0.06, it.t + 0.26), out);
        g.globalAlpha = sine(M, t, it.t, it.t + 0.3) * (1 - out); label(g, M, it.label, W / 2, by + 110, { size: 30, color: ink(inv) }); g.globalAlpha = 1;
        // progress: four hairline segments, centred
        const sw = 120, gap = 24, tot = cue.items.length * sw + (cue.items.length - 1) * gap;
        cue.items.forEach((q, k) => {
          const x0 = W / 2 - tot / 2 + k * (sw + gap);
          g.fillStyle = rule(inv, 0.25); g.fillRect(x0, 300, sw, 1);
          const f = k < i ? 1 : k === i ? sine(M, t, q.t, q.t + 0.35) : 0;
          g.fillStyle = accent(inv); g.fillRect(x0 + sw / 2 - sw * f / 2, 299.5, sw * f, 2);
        });
      },

      caption(g, cue, c) {
        const { M, lt, dur } = c, inv = c.inv || 0;
        const a = sine(M, lt, 0, 1.0) * (1 - sine(M, lt, dur - 0.5, dur));
        const y = H - MARGIN - 20;
        const co = { size: 26, family: U, weight: 300, tracking: 0.2 };
        const cls = M.wrap(g, String(cue.text || '').toUpperCase(), W - 2 * MARGIN - 260, co).slice(0, 2);
        const tw = Math.max(...cls.map((l) => M.measure(g, l, co)));
        const rw = 90 * sine(M, lt, 0.2, 1.4) * (1 - sine(M, lt, dur - 0.5, dur));
        g.fillStyle = rule(inv, 0.5);
        g.fillRect(W / 2 - tw / 2 - 40 - rw, y - 9, rw, 1); g.fillRect(W / 2 + tw / 2 + 40, y - 9, rw, 1);
        g.globalAlpha = a; cls.forEach((l, i) => label(g, M, l, W / 2, y - (cls.length - 1 - i) * 40, { size: 26, tracking: 0.2, color: ink(inv) })); g.globalAlpha = 1;
      },

      cta(g, cue, c) {
        const { M, lt } = c;
        let lines = String(cue.text || mainTitle()).toUpperCase().split('|').map((s) => s.trim()).filter(Boolean);
        const o = { size: 118, family: D, weight: 300, tracking: 0.15 };
        const fit = (ls) => Math.min(118, ...ls.map((l) => 100 * (W - 2 * 240) / wordW(g, M, l, { ...o, size: 100 })));
        // long lines wrap at a readable size instead of shrinking
        if (fit(lines) < 92) lines = lines.flatMap((l) => (wordW(g, M, l, { ...o, size: 92 }) > W - 480 ? balance(g, M, l.split(' '), Math.ceil(wordW(g, M, l, { ...o, size: 92 }) / (W - 480)), o) : [l]));
        o.size = Math.max(80, fit(lines));
        const lh = o.size * 1.25; let y = Math.max(MARGIN + o.size + 110, 380 - Math.max(0, lines.length - 2) * lh * 0.5);
        if (!cue.date) y = Math.max(y, H * 0.45 - (lines.length - 1) * lh / 2 + o.size * 0.33);   // no date row: the card centres on the type
        const gl = goldLine(lines);
        hair(g, W / 2, y - o.size - 30, 520 * sine(M, lt, 0, 1.2), P.gold);
        if (cue.kicker) { g.globalAlpha = sine(M, lt, 0.3, 1.5); label(g, M, cue.kicker, W / 2, y - o.size - 80, { color: P.ivory }); g.globalAlpha = 1; }
        lines.forEach((l, i) => { settle(g, M, l, W / 2, y, { ...o, color: i === gl ? P.gold : P.ivory }, sine(M, lt, 0.5 + i * 0.5, 1.7 + i * 0.5)); y += lh; });
        if (cue.date) {
          const p = sine(M, lt, 2.0, 3.2);
          hair(g, W / 2, y - 30, 900 * p, 'rgba(242,237,227,0.35)');
          settle(g, M, cue.date, W / 2, y + 60, { size: 46, family: U, weight: 300, tracking: 0.24, color: P.gold }, p);
          hair(g, W / 2, y + 112, 900 * p, 'rgba(242,237,227,0.35)');
        }
        if (cue.sub) {
          g.globalAlpha = sine(M, lt, 3.4, 4.6);
          const parts = cue.sub.split(' · '), so = { size: 26, family: U, weight: 300, tracking: 0.06 };
          let ls = [cue.sub], best = M.measure(g, cue.sub, so);
          if (best > 1300) { best = 1e9; for (let k = 1; k < parts.length; k++) { const A = parts.slice(0, k).join(' · '), B = parts.slice(k).join(' · '), m = Math.max(M.measure(g, A, so), M.measure(g, B, so)); if (m < best) { best = m; ls = [A, B]; } } }
          ls.forEach((l, i) => M.text(g, l, W / 2, H - MARGIN - 60 + i * 42, { ...so, color: 'rgba(242,237,227,0.85)', align: 'center' }));
          g.globalAlpha = 1;
        }
      },
    },

    post(g, c) { c.M.grain(g, c.W, c.H, c.frame, 0.04); c.M.vignette(g, c.W, c.H, 0.25); },
  };
})();
