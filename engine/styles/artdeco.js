/* STYLE: artdeco — "Gold Line on Lacquer" (ported from Lemo-Opuscar art-deco, MIT, © 2026 LemoLab).
 * Warm lacquer black 0D0B09, banded gold metal 6F5220 → C9A24B → F3D98B → FFF4D2, ivory F2E8D5,
 * one saturated accent: ruby 8E1B2E = the video's key terms (M.key, e.g. its title words) and the deadline (the cta date).
 * Type: DM Serif Display caps (titles, lyrics), Bebas Neue as the bulb-sign skeleton (fact numbers),
 * Archivo Narrow 600 tracked caps (labels), Cormorant Garamond italic (sub lines).
 * Grammar: one centre axis that never moves; everything unfolds from the centre (point → hairline →
 * bars open → text rises); engraved gold keylines draw on at the speed of the phrase; bulb marquees
 * switch on letter by letter in counted order on beats, with a 1.6× ignition overshoot and a chase;
 * door leaves slide shut along the seam and split open into facts and the end card; the background
 * changes by section (sunburst, skyline setbacks, chevrons, Busby-Berkeley fans, arch tunnel, dawn rays).
 */
(function () {
  const W = 1920, H = 1080, CX = 960, MG = 96, TAU = Math.PI * 2;
  const C = {
    lac: '#0D0B09', lac2: '#060504', lacHi: '#16110C', panel: 'rgba(9,7,5,0.93)',
    g0: '#6F5220', g1: '#C9A24B', g2: '#F3D98B', gH: '#FFF4D2', ivory: '#F2E8D5',
    ruby: '#8E1B2E', rubyHi: '#B8324A', emer: '#10231F', face: '#241B10',
  };
  const DS = 'DM Serif Display', BB = 'Bebas Neue', AN = 'Archivo Narrow', CG = 'Cormorant Garamond';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const nextMain = (cue) => MAIN[MAIN.indexOf(cue) + 1] || null;
  const DOORS = MAIN.filter((c) => c.type === 'fact' || c.type === 'cta').map((c) => c.t0);
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const TEAM = M.keyTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');
  // content-derived helpers (no song-specific words or times)
  const toks = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter((x) => x.length > 1 || /\d/.test(x));
  const CTA = MAIN.find((c) => c.type === 'cta') || null;
  const DATE_T = new Set(toks(CTA && CTA.date));
  // the deadline plaque: a fact whose number shares a token with the cta date (was: one cue's text)
  const isDeadline = (big) => DATE_T.size > 0 && toks(big).some((x) => DATE_T.has(x));
  // the film's own name, for the poster before the first cue and an empty end card
  const FIRST_TITLE = MAIN.find((c) => c.type === 'title' && c.text);
  const NAME = (TL.title && String(TL.title).trim()) || (FIRST_TITLE && FIRST_TITLE.text) || '';
  // nth run of consecutive lyric cues of one section (verse 1, verse 2 …; chorus 1, chorus 2 …)
  const RUN = new Map(); { const cnt = {}; let prev = null; MAIN.forEach((c) => { const s = c.type === 'lyric' ? (c.section || 'verse') : c.type; if (s !== prev) cnt[s] = (cnt[s] || 0) + 1; RUN.set(c, cnt[s] - 1); prev = s; }); }

  // ---------------- helpers ----------------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  const B = () => M.A.beats;
  function beatsFrom(t) { const b = B(); let i = 0; while (i < b.length && b[i] < t) i++; return i; }
  // half-beat grid time k after beat index j
  function halfBeat(j, k) { const jj = j + Math.floor(k / 2); const a = M.beat(jj), b = M.beat(jj + 1); return a + (k % 2) * (b - a) / 2; }

  function goldGrad(g, x0, y0, x1, y1, o = {}) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    const st = o.light ? [[0, C.g1], [0.5, C.g2], [1, C.g1]] : [[0, C.g0], [0.3, C.g1], [0.5, C.g2], [0.7, C.g1], [1, C.g0]];
    if (o.color) { gr.addColorStop(0, o.color); gr.addColorStop(0.5, o.colorHi || o.color); gr.addColorStop(1, o.color); return gr; }
    st.forEach((s) => gr.addColorStop(s[0], s[1]));
    const s = o.sheen;
    if (s != null && s > -0.15 && s < 1.15) {
      const a = M.clamp(s - 0.08), b = M.clamp(s), d = M.clamp(s + 0.08);
      gr.addColorStop(a, o.light ? C.g2 : C.g1); gr.addColorStop(b, C.gH); gr.addColorStop(d, o.light ? C.g2 : C.g1);
    }
    return gr;
  }
  function plen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; }
  function trace(g, P, closed) { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); if (closed) g.closePath(); }
  function bbox(P) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of P) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a, b, c, d]; }
  // engraved gold keyline: dark underline, banded gold, hairline highlight. part 0..1 draws on.
  function gline(g, P, o = {}) {
    const part = o.part ?? 1; if (part <= 0.001) return;
    const w = o.w || 2.2, L = plen(P);
    g.save(); g.lineJoin = 'miter'; g.miterLimit = 4; g.lineCap = 'butt';
    if (part < 1) g.setLineDash([L * part, L + 10]);
    if (o.alpha != null) g.globalAlpha *= o.alpha;
    trace(g, P, o.closed && part >= 1);
    g.strokeStyle = 'rgba(0,0,0,0.8)'; g.lineWidth = w + 1.6; g.stroke();
    const bb = bbox(P);
    g.strokeStyle = goldGrad(g, bb[0], bb[1], bb[2] + 1, bb[3] + 1, { sheen: o.sheen, color: o.color, colorHi: o.colorHi }); g.lineWidth = w; g.stroke();
    if (w > 1.4) { g.strokeStyle = 'rgba(255,244,210,0.5)'; g.lineWidth = Math.max(0.6, w * 0.22); g.stroke(); }
    g.restore();
  }
  const mir = (P) => P.map((p) => [2 * CX - p[0], p[1]]);
  function gsym(g, half, o) { gline(g, half, o); gline(g, mir(half), o); }
  function fullFromHalf(half) { const m = mir(half).reverse(); return half.concat(m.slice(1)); }

  // ---------------- shapes (half paths start on the axis and run outward) ----------------
  function archHalf(base, w, h, n = 4) {
    const P = [[CX, base - h]]; let x = CX - w * 0.12, y = base - h; P.push([x, y]);
    const dx = (w / 2 - w * 0.12) / n, dy = h * 0.42 / n;
    for (let i = 0; i < n; i++) { y += dy; P.push([x, y]); x -= dx; P.push([x, y]); }
    P.push([x, base]); return P;
  }
  function cartHalf(y0, y1, hw, n = 16) {
    const x0 = CX - hw;
    return [[CX, y0], [x0 + 2 * n, y0], [x0 + 2 * n, y0 + n], [x0 + n, y0 + n], [x0 + n, y0 + 2 * n], [x0, y0 + 2 * n],
      [x0, y1 - 2 * n], [x0 + n, y1 - 2 * n], [x0 + n, y1 - n], [x0 + 2 * n, y1 - n], [x0 + 2 * n, y1], [CX, y1]];
  }
  function barHalf(cy, hw, hh, wing = 1) {
    const e1 = 34 * wing, e2 = 70 * wing;
    return [[CX, cy - hh], [CX - hw, cy - hh], [CX - hw, cy - hh * 0.5], [CX - hw - e1, cy - hh * 0.5], [CX - hw - e1, cy - hh * 0.18],
      [CX - hw - e2, cy - hh * 0.18], [CX - hw - e2, cy + hh * 0.18], [CX - hw - e1, cy + hh * 0.18], [CX - hw - e1, cy + hh * 0.5],
      [CX - hw, cy + hh * 0.5], [CX - hw, cy + hh], [CX, cy + hh]];
  }
  function fillHalf(g, half, style) { trace(g, fullFromHalf(half), true); g.fillStyle = style; g.fill(); }
  function diamond(g, x, y, r, style) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fillStyle = style; g.fill(); }
  function sparkle(g, x, y, r, a = 1) {
    g.save(); g.globalAlpha *= a; g.beginPath();
    for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4, rr = i % 2 ? r * 0.18 : r; g.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); }
    g.closePath(); g.fillStyle = goldGrad(g, x - r, y - r, x + r, y + r, { light: true }); g.fill(); g.restore();
  }
  // a double rule that draws on from the axis outward, diamonds riding its ends
  function rule(g, y, hw, part, o = {}) {
    if (part <= 0) return;
    const L = hw * part;
    gsym(g, [[CX, y], [CX - L, y]], { w: o.w || 2.4, sheen: o.sheen });
    if (o.double !== false) gsym(g, [[CX, y + 8], [CX - L * 0.86, y + 8]], { w: 1.2 });
    diamond(g, CX - L, y + 4, 9, goldGrad(g, CX - L - 9, y - 5, CX - L + 9, y + 13, { light: true }));
    diamond(g, CX + L, y + 4, 9, goldGrad(g, CX + L - 9, y - 5, CX + L + 9, y + 13, { light: true }));
  }

  // ---------------- cached backgrounds ----------------
  const SB = 2800;
  function burstCanvas(n, light) {
    return mk(SB, SB, (x) => {
      const c = SB / 2, R = SB * 0.72;
      for (let i = 0; i < n; i++) {
        const a0 = i / n * TAU, a1 = (i + 1) / n * TAU;
        x.beginPath(); x.moveTo(c, c); x.arc(c, c, R, a0, a1); x.closePath();
        x.fillStyle = i % 2 ? (light ? '#1A140D' : '#120E0A') : C.lac; x.fill();
      }
      x.lineWidth = 1.6;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, r0 = 60;
        const gr = x.createLinearGradient(c, c, c + Math.cos(a) * R, c + Math.sin(a) * R);
        gr.addColorStop(0, `rgba(243,217,139,${light ? 0.55 : 0.32})`); gr.addColorStop(0.35, `rgba(201,162,75,${light ? 0.28 : 0.16})`); gr.addColorStop(1, 'rgba(201,162,75,0)');
        x.strokeStyle = gr; x.beginPath(); x.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); x.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R); x.stroke();
      }
    });
  }
  const BURST = burstCanvas(48, false), BURST_L = burstCanvas(36, true);
  function drawBurst(g, cv, cx, cy, rot, alpha = 1) {
    g.save(); g.globalAlpha = alpha; g.translate(cx, cy); g.rotate(rot); g.drawImage(cv, -SB / 2, -SB / 2); g.restore();
  }
  // symmetric skyline setbacks, airbrushed (light from the upper left), gold rims
  const SKY = mk(W, H, (x) => {
    const towers = [[40, 260, 560], [210, 170, 760], [330, 150, 470], [0, 110, 860]];
    const half = (sx) => {
      towers.forEach(([tx, tw, th], k) => {
        const steps = 3 + (k % 2);
        const Q = [[tx, H]]; let yy = H - th * 0.72, ll = tx;
        Q.push([ll, yy]);
        for (let s = 0; s < steps; s++) { const d = tw * 0.1; ll += d; Q.push([ll, yy]); yy -= th * 0.28 / steps; Q.push([ll, yy]); }
        Q.push([tx + tw / 2, yy - 70 - k * 12]);
        const R = [[tx + tw, H], [tx + tw, H - th * 0.72]]; let rx = tx + tw;
        for (let s = 0; s < steps; s++) { const d = tw * 0.1; rx -= d; R.push([rx, H - th * 0.72 - s * th * 0.28 / steps]); R.push([rx, H - th * 0.72 - (s + 1) * th * 0.28 / steps]); }
        const poly = Q.concat(R.reverse());
        x.beginPath(); poly.forEach((p, i) => (i ? x.lineTo(sx(p[0]), p[1]) : x.moveTo(sx(p[0]), p[1]))); x.closePath();
        const gr = x.createLinearGradient(sx(tx), H - th, sx(tx + tw), H);
        gr.addColorStop(0, '#2B2116'); gr.addColorStop(0.55, '#15100B'); gr.addColorStop(1, '#0A0806');
        x.fillStyle = gr; x.fill();
        x.strokeStyle = 'rgba(201,162,75,0.55)'; x.lineWidth = 1.6; x.stroke();
        // pinstripes
        x.strokeStyle = 'rgba(201,162,75,0.18)'; x.lineWidth = 1;
        for (let px = tx + tw * 0.3; px < tx + tw * 0.75; px += 14) { x.beginPath(); x.moveTo(sx(px), H - th * 0.68); x.lineTo(sx(px), H); x.stroke(); }
      });
    };
    half((v) => v); half((v) => W - v);
  });
  // fish-scale wall: rows of lower half-circles, each overlapping the row above, with an inner arc
  const SCALE = mk(W, H + 240, (x) => {
    const r = 120; x.fillStyle = C.lac; x.fillRect(0, 0, W, H + 240);
    for (let row = Math.ceil((H + 240) / (r * 0.5)) + 1; row >= 0; row--) {
      const y = row * r * 0.5, off = row % 2 ? r : 0;
      for (let cx = -r + off; cx < W + r; cx += 2 * r) {
        x.beginPath(); x.arc(cx, y, r, 0, Math.PI); x.closePath(); const fg = x.createLinearGradient(cx - r, y, cx + r, y + r); fg.addColorStop(0, '#221A11'); fg.addColorStop(1, '#0B0907'); x.fillStyle = fg; x.fill();
        x.strokeStyle = 'rgba(201,162,75,0.45)'; x.lineWidth = 2; x.beginPath(); x.arc(cx, y, r, 0, Math.PI); x.stroke();
        x.strokeStyle = 'rgba(201,162,75,0.12)'; x.lineWidth = 1.2; x.beginPath(); x.arc(cx, y, r * 0.62, 0.2, Math.PI - 0.2); x.stroke();
      }
    }
  });
  // a pleated fan (one blade of the Busby-Berkeley kaleidoscope)
  const FAN = mk(900, 900, (x) => {
    const c = 450, n = 9, R = 440, a0 = -Math.PI / 2 - 0.42, a1 = -Math.PI / 2 + 0.42;
    for (let i = 0; i < n; i++) {
      const u0 = a0 + (a1 - a0) * i / n, u1 = a0 + (a1 - a0) * (i + 1) / n;
      x.beginPath(); x.moveTo(c, c); x.arc(c, c, R, u0, u1); x.closePath();
      const gr = x.createRadialGradient(c, c, 40, c, c, R);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, i % 2 ? 'rgba(111,82,32,0.22)' : 'rgba(201,162,75,0.16)'); gr.addColorStop(1, i % 2 ? 'rgba(111,82,32,0.34)' : 'rgba(201,162,75,0.3)');
      x.fillStyle = gr; x.fill();
      x.strokeStyle = 'rgba(243,217,139,0.42)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.cos(u0) * R, c + Math.sin(u0) * R); x.stroke();
    }
    x.strokeStyle = 'rgba(243,217,139,0.6)'; x.lineWidth = 2.2; x.beginPath(); x.arc(c, c, R - 2, a0, a1); x.stroke();
    x.lineWidth = 1.2; x.beginPath(); x.arc(c, c, R - 22, a0, a1); x.stroke();
  });

  // ---------------- bulbs ----------------
  const SPR = {};
  function sprite(r, kind) {
    const k = kind + r; if (SPR[k]) return SPR[k];
    const s = Math.ceil(r * 7), c = s / 2;
    return (SPR[k] = mk(s, s, (x) => {
      if (kind === 'off') {
        x.fillStyle = '#3A2C17'; x.beginPath(); x.arc(c, c, r * 0.82, 0, TAU); x.fill();
        x.fillStyle = 'rgba(243,217,139,0.25)'; x.beginPath(); x.arc(c - r * 0.25, c - r * 0.25, r * 0.25, 0, TAU); x.fill();
        return;
      }
      const ruby = kind === 'ruby';
      const hg = x.createRadialGradient(c, c, r * 0.6, c, c, c);
      hg.addColorStop(0, ruby ? 'rgba(230,80,100,0.5)' : 'rgba(243,217,139,0.5)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = hg; x.fillRect(0, 0, s, s);
      const cg = x.createRadialGradient(c - r * 0.2, c - r * 0.2, 0, c, c, r);
      cg.addColorStop(0, '#FFFFFF'); cg.addColorStop(0.5, ruby ? '#FFC4CC' : C.gH); cg.addColorStop(1, ruby ? '#E0485F' : C.g2);
      x.fillStyle = cg; x.beginPath(); x.arc(c, c, r, 0, TAU); x.fill();
    }));
  }
  const SIGNS = {};
  function sign(g, text, size) {
    const key = text + '|' + size; if (SIGNS[key]) return SIGNS[key];
    const tr = 0.04;
    const w = Math.ceil(M.measure(g, text, { size, family: BB, tracking: tr }) + size * 0.2), h = Math.ceil(size * 1.05);
    const bx = size * 0.1, by = size * 0.88;
    const cv = mk(w, h, (x) => { M.text(x, text, bx, by, { size, family: BB, tracking: tr, color: '#fff' }); });
    const d = cv.getContext('2d').getImageData(0, 0, w, h).data;
    // letter boundaries
    const bounds = []; let li = 0;
    for (let i = 0; i < text.length; i++) {
      const x0 = bx + M.measure(g, text.slice(0, i), { size, family: BB, tracking: tr });
      const x1 = bx + M.measure(g, text.slice(0, i + 1), { size, family: BB, tracking: tr });
      if (text[i] !== ' ') bounds.push([x0, x1, li++]);
    }
    const sp = Math.max(9, size * 0.054), r = sp * 0.36, bulbs = [];
    let y0 = 1e9, y1 = -1e9;
    for (let y = sp / 2, row = 0; y < h; y += sp * 0.866, row++) {
      for (let x = (row % 2 ? sp / 2 : 0) + sp / 2; x < w; x += sp) {
        const a = d[(Math.floor(y) * w + Math.floor(x)) * 4 + 3];
        if (a > 150) {
          const bd = bounds.find((b) => x >= b[0] - 2 && x < b[1] + 2) || bounds[bounds.length - 1];
          bulbs.push({ x, y, li: bd[2], col: Math.round(x / sp) }); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      }
    }
    const face = mk(w, h, (x) => {
      M.text(x, text, bx, by, { size, family: BB, tracking: tr, color: C.face });
      x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(201,162,75,0.10)'; x.fillRect(0, 0, w, h * 0.45);
    });
    return (SIGNS[key] = { w, h, bulbs, n: li, r, cy: (y0 + y1) / 2, face });
  }
  // brightness of a bulb lit at time tl (ignition overshoot 1.6× settling in ~0.18 s)
  const ign = (lt) => (lt < 0 ? 0 : 1 + 0.6 * Math.pow(1 - M.clamp(lt / 0.18), 2));
  function drawSign(g, S, cx, cy, lit, o = {}) {
    const ox = cx - S.w / 2, oy = cy - S.cy;
    g.drawImage(S.face, ox, oy);
    const on = sprite(Math.round(S.r * 10) / 10, o.ruby ? 'ruby' : 'on'), off = sprite(Math.round(S.r * 10) / 10, 'off');
    const so = on.width / 2, sf = off.width / 2;
    for (const b of S.bulbs) {
      const v = lit(b);
      if (v <= 0.02) { g.drawImage(off, ox + b.x - sf, oy + b.y - sf); continue; }
      g.globalAlpha = Math.min(1, v);
      if (v > 1.02) { const k = 1 + (v - 1) * 0.6, s2 = on.width * k; g.drawImage(on, ox + b.x - s2 / 2, oy + b.y - s2 / 2, s2, s2); }
      else g.drawImage(on, ox + b.x - so, oy + b.y - so);
    }
    g.globalAlpha = 1;
  }
  // counted lighting: letter i at countTimes[i]; then a chase on the beat
  function litSeq(t, times, chaseFrom) {
    const bi = M.beatIndex(t);
    return (b) => {
      const tt = times[Math.min(b.li, times.length - 1)];
      let v = ign(t - tt);
      if (v > 0 && t > chaseFrom && ((b.col + bi) % 6 === 0)) v *= 0.5;
      return v;
    };
  }
  function countTimes(start, n, budget) {
    const j = beatsFrom(start), bp = M.beat(j + 1) - M.beat(j);
    const half = n * bp > budget;
    return Array.from({ length: n }, (_, i) => (half ? halfBeat(j, i) : M.beat(j + i)));
  }

  // bulbs strung along a path (marquee border), lit from the axis outward in counted order
  function bulbRow(g, P, spacing, t, tOn, step, r = 6) {
    const L = plen(P), n = Math.floor(L / spacing); const on = sprite(r, 'on'), off = sprite(r, 'off');
    let seg = 0, acc = 0; const bi = M.beatIndex(t);
    for (let k = 0; k <= n; k++) {
      const d = k * spacing;
      while (seg < P.length - 2 && acc + Math.hypot(P[seg + 1][0] - P[seg][0], P[seg + 1][1] - P[seg][1]) < d) { acc += Math.hypot(P[seg + 1][0] - P[seg][0], P[seg + 1][1] - P[seg][1]); seg++; }
      const sl = Math.hypot(P[seg + 1][0] - P[seg][0], P[seg + 1][1] - P[seg][1]) || 1, u = (d - acc) / sl;
      const x = M.lerp(P[seg][0], P[seg + 1][0], u), y = M.lerp(P[seg][1], P[seg + 1][1], u);
      let v = ign(t - (tOn + Math.floor(k / 3) * step));
      if (v > 0 && (k + bi) % 4 === 0) v *= 0.45;
      const s = v > 0 ? on : off; g.globalAlpha = v > 0 ? Math.min(1, v) : 1;
      g.drawImage(s, x - s.width / 2, y - s.height / 2);
    }
    g.globalAlpha = 1;
  }

  // ---------------- text ----------------
  function goldText(g, str, x, y, o) {
    const size = o.size; const w = M.measure(g, str, o);
    const ax = o.align === 'center' ? x - w / 2 : x;
    M.text(g, str, ax, y + Math.max(2, size * 0.025), { ...o, align: 'left', color: 'rgba(0,0,0,0.85)' });
    M.text(g, str, ax, y, { ...o, align: 'left', color: goldGrad(g, ax, y - size * 0.75, ax + w * 0.3, y + size * 0.1, { light: true, sheen: o.sheen }) });
    return w;
  }
  const lab = (g, s, x, y, o = {}) => M.text(g, s.toUpperCase(), x, y, { size: o.size || 28, family: AN, weight: 600, tracking: o.tr ?? 0.3, color: o.color || C.g1, align: o.align || 'center' });

  // exit collapse to the horizon line of the axis
  function collapse(g, q, cy) { if (q <= 0) return; g.translate(0, cy); g.scale(1, Math.max(0.002, 1 - q)); g.translate(0, -cy); }
  function exitQ(cue, lt, dur) {
    const nx = nextMain(cue); if (nx && DOORS.includes(nx.t0)) return 0;
    return M.ease.inExpo(M.map(lt, dur - 0.2, dur));
  }

  // ---------------- lyric layout (cached) ----------------
  const LAY = new Map();
  function lineLayout(g, cue, li, hero) {
    const key = cue.t0 + ':' + li; if (LAY.has(key)) return LAY.get(key);
    const line = cue.lines[li];
    const words = line.words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    const maxW = W - MG * 2 - 200;
    let lay, size;
    for (const s of hero ? [210, 190, 172, 156, 142, 130, 120, 112, 100, 90, 84] : [176, 160, 146, 132, 120, 110, 100, 92, 84]) {
      lay = M.layoutWords(g, words, { size: s, family: DS, tracking: 0.02, maxW, lineH: 1.12, align: 'center' });
      size = s; if (lay.rows <= 3) break;
    }
    const rw = Math.max(...lay.map((w) => w.x + w.width)) - Math.min(...lay.map((w) => w.x));
    const r = { lay, size, rows: lay.rows, w: rw, h: lay.rows * size * 1.12 };
    LAY.set(key, r); return r;
  }

  // ---------------- background by section ----------------
  function secOf(c) { const q = c.cue; if (!q) return 'title'; if (q.type === 'lyric') return q.section || 'verse'; return q.type; }
  function bgScene(g, c) {
    const { t } = c, s = secOf(c);
    const D = M.A.downbeats, di = Math.max(0, M.lastOf(D, t)), dlt = t - (D[di] || 0);
    if (s === 'verse') {
      const vk = (M.lineAt(c.cue, t) + (RUN.get(c.cue) || 0)) % 3;
      if (vk === 1) { g.drawImage(SCALE, 0, (t * 6) % 120 - 120); }
      else if (vk === 2) {
        drawBurst(g, BURST_L, CX, H + 140, -t * 0.01, 1);
      } else { drawBurst(g, BURST, CX, H + 260, t * 0.012, 1); g.drawImage(SKY, 0, 0); }
      // a sheen runs up the setbacks on every downbeat
      const u = M.e(dlt, 0, 0.9, M.ease.inOutCubic);
      if (dlt < 0.9) { g.save(); g.globalCompositeOperation = 'lighter'; const y = H - u * H; const gr = g.createLinearGradient(0, y - 80, 0, y + 80); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(201,162,75,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, y - 80, 470, 160); g.fillRect(W - 470, y - 80, 470, 160); g.restore(); }
    } else if (s === 'pre') {
      drawBurst(g, BURST, CX, H / 2, -t * 0.02, 1);
      // chevrons stack up both sides, one per beat (counted), reset each 8
      const bi = Math.max(0, c.beatIdx), k = bi % 8;
      for (let i = 0; i <= k; i++) {
        const y = H - 150 - i * 92, lt = t - M.beat(bi - k + i), p = M.e(lt, 0, 0.22);
        const P = [[150, y + 34], [230, y - 10], [310, y + 34]];
        g.save(); g.translate(230, y); g.scale(p, p); g.translate(-230, -y);
        gline(g, P, { w: 4, alpha: 0.75 }); gline(g, mir(P), { w: 4, alpha: 0.75 });
        g.restore();
      }
    } else if (s === 'chorus') {
      const second = (RUN.get(c.cue) || 0) % 2 === 1;
      drawBurst(g, BURST_L, CX, H / 2, 0, 0.9);
      const ratchet = (di + M.e(dlt, 0, 0.32, M.ease.inOutCubic)) * (TAU / 24) * (second ? -1 : 1);
      const bloom = 1 + 0.05 * Math.exp(-dlt * 6);
      for (let i = 0; i < 12; i++) {
        g.save(); g.translate(CX, H / 2); g.rotate(ratchet + i * TAU / 12); g.scale(bloom * 1.25, bloom * 1.25);
        g.globalAlpha = 0.8; g.drawImage(FAN, -450, -450); g.restore();
      }
      // gold rings
      [430, 520].forEach((r, k) => { g.save(); g.strokeStyle = 'rgba(201,162,75,0.4)'; g.lineWidth = 1.5 + k; g.beginPath(); g.arc(CX, H / 2, r * bloom, 0, TAU); g.stroke(); g.restore(); });
    } else if (s === 'call') {
      drawBurst(g, BURST, CX, H / 2, t * 0.03, 1);
      // a clock ring of bulbs, one switched on per beat: the audience can count
      const j = beatsFrom(c.cue.t0 - 0.01), on = sprite(9, 'on'), off = sprite(9, 'off');
      for (let k = 0; k < 24; k++) {
        const a = -Math.PI / 2 + k / 24 * TAU, x = CX + Math.cos(a) * 830, y = 520 + Math.sin(a) * 405;
        const v = ign(t - M.beat(j + k)); const sp = v > 0 ? on : off;
        g.globalAlpha = v > 0 ? Math.min(1, v) : 1; g.drawImage(sp, x - sp.width / 2, y - sp.height / 2);
      }
      g.globalAlpha = 1;
    } else if (s === 'bridge') {
      g.fillStyle = C.lac2; g.fillRect(0, 0, W, H);
      const hz = g.createRadialGradient(CX, H + 120, 50, CX, H + 120, 900);
      hz.addColorStop(0, 'rgba(29,107,87,0.55)'); hz.addColorStop(1, 'rgba(16,35,31,0)');
      g.fillStyle = hz; g.fillRect(0, 0, W, H);
      // tunnel of stepped arches pushing in
      const ph = M.fract(t * 0.16);
      for (let k = 6; k >= 0; k--) {
        const s = Math.pow(1.45, k - ph) * 0.22; if (s > 3.2) continue;
        const a = M.clamp(s * 1.8) * M.clamp((3.2 - s) / 1.4);
        g.save(); g.translate(CX, H * 0.98); g.scale(s, s); g.translate(-CX, -H * 0.98);
        gsym(g, archHalf(H * 0.98, 1300, 1150, 4), { w: 2.4 / s, alpha: a * 0.7 });
        g.restore();
      }
    } else if (s === 'outro') {
      drawBurst(g, BURST_L, CX, H / 2, t * 0.02, 1);
      // dawn rays grow outward on every downbeat
      const p = M.e(dlt, 0, 0.6);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * TAU + t * 0.02, r0 = 470, r1 = r0 + 520 * p;
        g.strokeStyle = `rgba(243,217,139,${0.22 * (1 - p * 0.6)})`; g.lineWidth = 3;
        g.beginPath(); g.moveTo(CX + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); g.lineTo(CX + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1); g.stroke();
      }
      g.restore();
    } else if (s === 'cta') {
      drawBurst(g, BURST_L, CX, H * 0.4, t * 0.008, 1);
    } else { // title, fact, facts
      drawBurst(g, BURST, CX, H / 2, t * 0.01, 1);
    }
  }

  // ---------------- cue renderers ----------------
  // title layout: one line; or a small first line over a big second (the original two-word split);
  // or, when that cannot fit, the whole title wrapped at one readable size (never below 60 px)
  const TLAY = new Map();
  function titleLayout(g, text) {
    if (TLAY.has(text)) return TLAY.get(text);
    let r;
    const one = { family: DS, tracking: 0.06 };
    if (text.length <= 16 && M.measure(g, text, { ...one, size: 90 }) <= 1100) {
      r = { two: false, wrap: false, lines: [text], sizes: [M.fit(g, text, 1100, one, 90, 150)], trs: [0.05], hh: 100 };
    } else {
      const ws = text.split(' '), l0 = ws.slice(0, 2).join(' '), l1 = ws.slice(2).join(' ');
      const fits = l1 && M.measure(g, l0, { size: 74, family: DS, tracking: 0.12 }) <= 1300 && M.measure(g, l1, { size: 90, family: DS, tracking: 0.04 }) <= 1180;
      if (fits) r = { two: true, wrap: false, lines: [l0, l1], sizes: [74, M.fit(g, l1, 1180, { family: DS, tracking: 0.04 }, 90, 150)], trs: [0.12, 0.05], hh: 150 };
      else {
        let ls, sz;
        for (sz of [96, 88, 80, 72, 66, 60]) { ls = M.wrap(g, text, 1400, { size: sz, family: DS, tracking: 0.05 }); if (ls.length <= 3) break; }
        r = { two: false, wrap: true, lines: ls, sizes: ls.map(() => sz), trs: ls.map(() => 0.05), hh: Math.max(100, ls.length * sz * 1.15 / 2 + 46) };
      }
    }
    TLAY.set(text, r); return r;
  }
  // frame 0 is a finished composition even when the first cue starts later: the film's name as a poster
  const POSTER = MAIN.length && MAIN[0].t0 > 0.05 && NAME ? { type: 'title', t0: 0, t1: MAIN[0].t0, kicker: '', text: NAME, sub: '' } : null;
  function titleCue(g, cue, c) {
    const { lt, dur, t } = c;
    const L = cue.t0 === 0 ? lt + 1.4 : lt;               // frame 0 is already a finished poster
    const q = exitQ(cue, lt, dur); g.save(); collapse(g, q, 540);
    const cy = 520;
    const TLY = titleLayout(g, cue.text || '');
    const { two, wrap, lines, sizes, trs } = TLY;
    const tw = Math.max(...lines.map((l, i) => M.measure(g, l, { size: sizes[i], family: DS, tracking: trs[i] })));
    const hw = tw / 2 + 80, hh = TLY.hh;
    // arch crown above: concentric semicircles drawn on from the axis
    const pA = M.e(L, 0.05, 1.2, M.ease.inOutCubic);
    [300, 250, 200].forEach((r, k) => {
      const P = []; for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 - i / 40 * Math.PI / 2; P.push([CX + Math.cos(a) * r, cy - hh + 10 + Math.sin(a) * r]); }
      gsym(g, P, { w: 2.2 - k * 0.5, part: pA, alpha: 0.95 });
    });
    // stepped setbacks below
    const pS = M.e(L, 0.3, 1.3, M.ease.inOutCubic);
    for (let k = 0; k < 3; k++) {
      const x0 = hw - 40 - k * 70, y0 = cy + hh * 0.5 + 16 + k * 18;
      const P = [[CX - x0 + 120, y0], [CX - x0, y0], [CX - x0, y0 + 50], [CX - x0 - 60, y0 + 50], [CX - x0 - 60, y0 + 120], [CX - x0 - 120, y0 + 120], [CX - x0 - 120, H - MG - 70 + k * 10]];
      gsym(g, P, { w: 1.8, part: pS, alpha: 0.85 - k * 0.15 });
    }
    // the bar unfolds: point → hairline → bar opens vertically
    const pH = M.e(L, 0, 0.18), pV = M.e(L, 0.1, 0.45, M.ease.outQuint);
    if (pV < 1) gsym(g, [[CX, cy], [CX - (hw + 70) * pH, cy]], { w: 2.4 });
    if (pV > 0) {
      g.save(); g.beginPath(); g.rect(0, cy - hh * pV - 6, W, 2 * hh * pV + 12); g.clip();
      const half = barHalf(cy, hw, hh);
      fillHalf(g, half, C.panel);
      const sheen = M.map(t % 4.8, 0.6, 2.2) * 1.3 - 0.15;
      gsym(g, half, { w: 3, sheen });
      gsym(g, barHalf(cy, hw - 12, hh - 12, 0), { w: 1.2 });
      [-1, 1].forEach((s) => { g.beginPath(); g.arc(CX + s * (hw + 92), cy, 13, 0, TAU); g.fillStyle = goldGrad(g, CX + s * (hw + 92) - 13, cy - 13, CX + s * (hw + 92) + 13, cy + 13, { light: true }); g.fill(); });
      // text rises in its mask
      lines.forEach((l, i) => {
        const size = sizes[i], tr = trs[i];
        const y = wrap ? cy + (i - (lines.length - 1) / 2) * size * 1.15 + size * 0.36 : two ? (i === 0 ? cy - 52 : cy + 78) : cy + size * 0.36;
        const p = M.sp(L - 0.28 - i * 0.12, 'snappy');
        g.save(); g.beginPath(); g.rect(0, y - size, W, size * 1.22); g.clip();
        goldText(g, l, CX, y + (1 - p) * size * 0.9, { size, family: DS, tracking: tr, align: 'center', sheen: sheen - 0.1 * i });
        g.restore();
      });
      g.restore();
    }
    const pK = M.e(L, 0.45, 0.85);
    g.globalAlpha = pK;
    if (cue.kicker) { lab(g, cue.kicker, CX, cy - hh - 46, { size: 32 }); }
    if (cue.sub) {
      const y = cy + hh + 70, so = { size: 44, family: CG, weight: 600, style: 'italic' };
      let sl = 0;
      if (two || wrap || M.measure(g, cue.sub.toUpperCase(), { size: 34, family: AN, weight: 600, tracking: 0.36 }) > 1400) {
        const sls = M.wrap(g, cue.sub, 1300, so); sl = sls.length - 1;
        sls.forEach((l, i) => M.text(g, l, CX, y + 8 + i * 52, { ...so, color: C.ivory, align: 'center' }));
      } else lab(g, cue.sub, CX, y, { size: 34, tr: 0.36, color: C.ivory });
      sparkle(g, CX, y + 52 + sl * 52, 16, pK);
    }
    g.restore();
  }

  function lyricCue(g, cue, c) {
    const { t, lt, dur } = c;
    const hero = !!cue.hero, li = M.lineAt(cue, t), line = cue.lines[li];
    if (!line) return;
    const L = lineLayout(g, cue, li, hero);
    const cy = 468;
    // the cartouche is persistent through the cue; its size tracks each line with a fast spring
    const keysW = cue.lines.map((l, i) => [l.t0 - 0.2, lineLayout(g, cue, i, hero).w / 2 + 110]);
    const keysH = cue.lines.map((l, i) => [l.t0 - 0.2, lineLayout(g, cue, i, hero).h / 2 + 62]);
    const hw = M.clamp(M.track(t, keysW, 0.95, 4.5), 300, W / 2 - MG), hh = M.track(t, keysH, 0.95, 4.5);
    const open = M.e(lt, -0.05, 0.3, M.ease.outQuint);
    const q = M.ease.inExpo(M.map(lt, dur - 0.2, dur));
    g.save(); collapse(g, q, cy);
    // point → hairline → panel opens
    const pH = M.e(lt, -0.1, 0.18);
    if (open < 1) gsym(g, [[CX, cy], [CX - hw * pH, cy]], { w: 2.2 });
    if (open > 0) {
      g.save(); g.beginPath(); g.rect(0, cy - (hh + 14) * open, W, 2 * (hh + 14) * open); g.clip();
      const half = cartHalf(cy - hh, cy + hh, hw);
      fillHalf(g, half, C.panel);
      gsym(g, half, { w: 2.6, sheen: M.map(t - M.A.downbeats[Math.max(0, M.lastOf(M.A.downbeats, t))], 0, 0.8) * 1.3 - 0.15 });
      gsym(g, cartHalf(cy - hh + 12, cy + hh - 12, hw - 12, 12), { w: 1.1 });
      // crown: a small sunburst fan sits on the top edge at the axis
      g.save(); g.beginPath(); g.rect(CX - 120, cy - hh - 70, 240, 70); g.clip();
      for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI; gline(g, [[CX + Math.cos(a) * 18, cy - hh + Math.sin(a) * 18], [CX + Math.cos(a) * 60, cy - hh + Math.sin(a) * 60]], { w: 1.6 }); }
      g.restore();
      diamond(g, CX, cy - hh, 12, goldGrad(g, CX - 12, cy - hh - 12, CX + 12, cy - hh + 12, { light: true }));
      diamond(g, CX, cy + hh, 12, goldGrad(g, CX - 12, cy + hh - 12, CX + 12, cy + hh + 12, { light: true }));
      // chorus: bulbs strung along the cartouche, lit from the axis outward on beats, then chasing
      if (hero) {
        const j = beatsFrom(cue.t0), bp = M.beat(j + 1) - M.beat(j);
        bulbRow(g, [[CX, cy - hh - 22], [CX - hw - 22, cy - hh - 22], [CX - hw - 22, cy + hh + 22], [CX, cy + hh + 22]], 34, t, M.beat(j), bp / 2, 5.5);
        bulbRow(g, mir([[CX, cy - hh - 22], [CX - hw - 22, cy - hh - 22], [CX - hw - 22, cy + hh + 22], [CX, cy + hh + 22]]), 34, t, M.beat(j), bp / 2, 5.5);
      }
      g.restore();
    }
    // words: each opens from its own midline on its sung timestamp
    const nx = cue.lines[li + 1];
    const exitStart = nx ? nx.t0 - 0.14 : line.t1 + 0.4;
    const xq = M.ease.inExpo(M.map(t, exitStart, exitStart + 0.14));
    const size = L.size, top = cy - L.h / 2 + size * 0.86;
    g.save();
    if (xq > 0) { g.beginPath(); g.rect(0, cy - L.h * (1 - xq) / 2 - 10, W, L.h * (1 - xq) + 20); g.clip(); }
    if (t >= line.t0 - 0.35) for (const w of L.lay) {
      const x = CX + w.x, y = top + w.y, b = bare(w.w);
      const team = TEAM.test(b), hot = !team && HERO.test(b);
      const wl = t - (w.s - 0.06);
      const mid = y - size * 0.34, half = size * 0.62;
      if (wl < 0) { M.text(g, w.w, x, y, { size, family: DS, tracking: 0.02, color: 'rgba(201,162,75,0.15)' }); continue; }
      const p = M.e(wl, 0, 0.16, M.ease.outExpo);
      g.save(); g.beginPath(); g.rect(x - 24, mid - half * p - 4, w.width + 48, 2 * half * p + 8); g.clip();
      if (team) {
        const px = x - 18, pw = w.width + 36, py = y - size * 0.8, ph = size * 0.98;
        g.fillStyle = C.ruby; g.fillRect(px, py, pw, ph);
        gline(g, [[px, py], [px + pw, py], [px + pw, py + ph], [px, py + ph]], { w: 2, closed: true });
        M.text(g, w.w, x, y, { size, family: DS, tracking: 0.02, color: C.ivory });
      } else if (hot) goldText(g, w.w, x, y, { size, family: DS, tracking: 0.02, sheen: M.map(wl, 0.05, 0.6) * 1.3 - 0.15 });
      else M.text(g, w.w, x, y, { size, family: DS, tracking: 0.02, color: C.ivory });
      g.restore();
      // the hairline edges of the opening, burning off as the word settles
      if (p < 1) { g.globalAlpha = 1 - p; gline(g, [[x, mid - half * p], [x + w.width, mid - half * p]], { w: 2 }); gline(g, [[x, mid + half * p], [x + w.width, mid + half * p]], { w: 2 }); g.globalAlpha = 1; }
    }
    g.restore();
    // the phrase rule: grows from the axis at the speed of the line, lands on its last word
    if (open > 0.6) {
      const last = line.words[line.words.length - 1];
      const pr = M.map(t, line.t0 - 0.05, (last ? last.s : line.t1) + 0.05) * (1 - xq);
      rule(g, cy + hh - 34, Math.min(L.w / 2 + 30, hw - 70), M.ease.outCubic(pr), { w: 2 });
    }
    g.restore();
  }

  function factCue(g, cue, c) {
    const { t, lt, dur } = c;
    const q = exitQ(cue, lt, dur); g.save(); collapse(g, q, 470);
    // big stepped arch frame drawn on from the axis
    const pA = M.e(lt, 0.1, 1.1, M.ease.inOutCubic);
    gsym(g, archHalf(H - MG + 10, 1500, 840, 4), { w: 2.6, part: pA, alpha: 0.9 });
    gsym(g, archHalf(H - MG + 10, 1440, 800, 4), { w: 1.1, part: pA, alpha: 0.6 });
    const big = cue.big;
    const size = Math.min(300, M.fit(g, big, 1240, { family: BB, tracking: 0.04 }, 150, 300));
    const S = sign(g, big, size);
    const cy = 450;
    // dark face plate behind the sign
    const pw = S.w / 2 + 70, ph = size * 0.5;
    const pP = M.e(lt, 0.15, 0.5, M.ease.outQuint);
    g.save(); g.beginPath(); g.rect(0, cy - (ph + 10) * pP, W, (ph + 10) * 2 * pP); g.clip();
    const half = cartHalf(cy - ph, cy + ph, pw, 14);
    fillHalf(g, half, 'rgba(6,5,4,0.94)'); gsym(g, half, { w: 2.4 });
    const ruby = isDeadline(big);
    const times = countTimes(cue.t0 + 0.35, S.n, dur * 0.42);
    drawSign(g, S, CX, cy, litSeq(t, times, times[times.length - 1] + 0.5), { ruby });
    g.restore();
    if (cue.kicker) {
      const a = M.e(lt, 0.3, 0.6); g.globalAlpha = a;
      const kw = lab(g, cue.kicker, CX, 182, { size: 34 });
      gsym(g, [[CX - kw / 2 - 30, 172], [CX - kw / 2 - 150, 172]], { w: 1.8 });
      sparkle(g, CX - kw / 2 - 170, 172, 12); sparkle(g, CX + kw / 2 + 170, 172, 12);
      g.globalAlpha = 1;
    }
    rule(g, cy + ph + 40, Math.min(560, S.w / 2 + 40), M.e(lt, 0.4, 1.0, M.ease.outCubic), { w: 2.4 });
    const lines = M.wrap(g, cue.label, 1220, { size: 60, family: CG, weight: 600, style: 'italic' });
    lines.forEach((l, i) => {
      const p = M.sp(lt - 0.55 - i * 0.1, 'ui'), y = cy + ph + 122 + i * 66;
      g.save(); g.beginPath(); g.rect(0, y - 60, W, 80); g.clip();
      M.text(g, l, CX, y + (1 - p) * 50, { size: 60, family: CG, weight: 600, style: 'italic', color: C.ivory, align: 'center' });
      g.restore();
    });
    if (cue.note) { g.globalAlpha = M.e(lt, 0.9, 1.3); lab(g, cue.note, CX, cy + ph + 122 + lines.length * 66 + 20, { size: 28, tr: 0.22 }); g.globalAlpha = 1; }
    g.restore();
  }

  function factsCue(g, cue, c) {
    const { t, lt, dur } = c;
    const q = exitQ(cue, lt, dur); g.save(); collapse(g, q, 540);
    const N = cue.items.length, i = Math.max(0, M.lastOf(cue.items, t)), it = cue.items[i];
    // dial: a floor indicator whose needle carries the count
    const dx = CX, dy = 470, R = 300;
    const pD = M.e(lt, 0, 0.3, M.ease.outQuint);
    g.save(); g.beginPath(); g.rect(0, dy - R - 30, W, (R + 60) * pD); g.clip();
    g.beginPath(); g.moveTo(dx - R, dy); g.arc(dx, dy, R, Math.PI, TAU); g.closePath(); g.fillStyle = 'rgba(8,6,5,0.95)'; g.fill();
    for (let k = 0; k <= 24; k++) { const a = Math.PI + k / 24 * Math.PI; gline(g, [[dx + Math.cos(a) * 70, dy + Math.sin(a) * 70], [dx + Math.cos(a) * (R - 40), dy + Math.sin(a) * (R - 40)]], { w: 1, alpha: 0.35 }); }
    const arcP = (r) => { const P = []; for (let k = 0; k <= 48; k++) { const a = Math.PI + k / 48 * Math.PI; P.push([dx + Math.cos(a) * r, dy + Math.sin(a) * r]); } return P; };
    gline(g, arcP(R), { w: 3 }); gline(g, arcP(R - 16), { w: 1.2 });
    gline(g, [[dx - R - 30, dy], [dx + R + 30, dy]], { w: 2.6 });
    const pos = (k) => (N > 1 ? 0.14 + 0.72 * k / (N - 1) : 0.5);
    for (let k = 0; k < N; k++) {
      const a = Math.PI + pos(k) * Math.PI, x = dx + Math.cos(a) * (R - 28), y = dy + Math.sin(a) * (R - 28);
      const lit = t >= cue.items[k].t - 0.05;
      const s = sprite(7, lit ? 'on' : 'off'); g.globalAlpha = lit ? Math.min(1, ign(t - cue.items[k].t + 0.05)) : 1; g.drawImage(s, x - s.width / 2, y - s.height / 2); g.globalAlpha = 1;
    }
    const v = M.track(t, cue.items.map((x, k) => [x.t - 0.12, pos(k)]), 0.62, 4.2);
    const na = Math.PI + v * Math.PI;
    g.save(); g.translate(dx, dy); g.rotate(na);
    g.beginPath(); g.moveTo(0, -9); g.lineTo(R - 50, 0); g.lineTo(0, 9); g.lineTo(-40, 0); g.closePath();
    g.fillStyle = goldGrad(g, 0, -9, R, 9, { light: true }); g.fill(); g.restore();
    g.beginPath(); g.arc(dx, dy, 30, 0, TAU); g.fillStyle = goldGrad(g, dx - 30, dy - 30, dx + 30, dy + 30); g.fill();
    diamond(g, dx, dy, 14, C.lac);
    g.restore();
    if (cue.kicker) { g.globalAlpha = M.e(lt, 0.1, 0.4); lab(g, cue.kicker, CX, 132, { size: 34 }); g.globalAlpha = 1; }
    // the item: a bulb sign that switches on whole (relay chunk) on its beat
    const S = sign(g, it.big, Math.min(210, M.fit(g, it.big, 1300, { family: BB, tracking: 0.04 }, 120, 210)));
    const ilt = t - it.t + 0.05;
    drawSign(g, S, CX, 650, () => ign(ilt));
    const p = M.sp(ilt - 0.08, 'snappy');
    g.save(); g.beginPath(); g.rect(0, 760, W, 80); g.clip();
    lab(g, it.label, CX, 818 + (1 - p) * 50, { size: 42, tr: 0.28, color: C.ivory });
    g.restore();
    rule(g, 860, 300, M.e(ilt, 0, 0.3), { w: 1.8, double: false });
    g.restore();
  }

  function captionCue(g, cue, c) {
    const { lt, dur } = c;
    const size = 42, co = { size, family: AN, weight: 600, tracking: 0.04 };
    const cl = M.wrap(g, cue.text || '', 1560, co).slice(0, 3); if (!cl.length) return;
    const tw = Math.max(...cl.map((l) => M.measure(g, l, co)));
    const hh = 36 + (cl.length - 1) * 25, hw = tw / 2 + 60, cy = H - MG - 40 - (cl.length - 1) * 25;
    const p = M.e(lt, 0, 0.38, M.ease.outQuint), q = M.ease.inExpo(M.map(lt, dur - 0.22, dur));
    const ow = hw * p * (1 - q);
    if (ow < 2) return;
    g.save(); g.beginPath(); g.rect(CX - ow - 80, cy - hh - 10, 2 * ow + 160, 2 * hh + 20); g.clip();
    const half = barHalf(cy, hw, hh, 0.6);
    fillHalf(g, half, 'rgba(9,7,5,0.92)'); gsym(g, half, { w: 2.2 }); gsym(g, barHalf(cy, hw - 8, hh - 8, 0), { w: 1 });
    cl.forEach((l, i) => M.text(g, l, CX, cy + 15 + (i - (cl.length - 1) / 2) * 50, { ...co, color: C.ivory, align: 'center' }));
    g.restore();
  }

  function ctaCue(g, cue, c) {
    const { t, lt } = c;
    // poster: a stepped arch over a title bar, the deadline on the one ruby plaque
    const pA = M.e(lt, 0.3, 1.6, M.ease.inOutCubic);
    gsym(g, archHalf(H - MG + 6, 1560, 790, 5), { w: 2.6, part: pA });
    gsym(g, archHalf(H - MG + 6, 1500, 752, 5), { w: 1.1, part: pA, alpha: 0.6 });
    if (cue.kicker) { g.globalAlpha = M.e(lt, 0.6, 1.0); lab(g, cue.kicker, CX, 150, { size: 30, tr: 0.24 }); g.globalAlpha = 1; }
    // end card text: the cta's own lines; an empty cta falls back to the film's name
    let lines = String(cue.text || NAME || '').split('|').map((s) => s.trim()).filter(Boolean);
    const solo = lines.length === 1;
    // a single long line (or more than two) wraps into a small first line over a big second, like the two-part card
    if (solo && M.measure(g, lines[0], { size: 90, family: DS, tracking: 0.04 }) > 1160) { const ws = lines[0].split(' '), h = Math.ceil(ws.length / 2); lines = [ws.slice(0, h).join(' '), ws.slice(h).join(' ')]; }
    if (lines.length > 2) lines = [lines[0], lines.slice(1).join(' ')];
    const one = lines.length === 1;
    const cy = 380, hh = one ? 110 : 150;
    const s0 = one ? 0 : M.fit(g, lines[0], 1300, { family: DS, tracking: 0.14 }, 50, 76);
    const s2 = M.fit(g, lines[1] || lines[0] || ' ', 1160, { family: DS, tracking: 0.04 }, 72, 140);
    const tw = one ? M.measure(g, lines[0], { size: s2, family: DS, tracking: 0.04 }) : Math.max(M.measure(g, lines[0], { size: s0, family: DS, tracking: 0.14 }), M.measure(g, lines[1], { size: s2, family: DS, tracking: 0.04 }));
    const hw = Math.max(260, tw / 2 + 80);
    const pH = M.e(lt, 0.2, 0.55), pV = M.e(lt, 0.45, 0.85, M.ease.outQuint);
    if (pV < 1 && lines.length) gsym(g, [[CX, cy], [CX - (hw + 70) * pH, cy]], { w: 2.4 });
    const sheen = M.map(t % 5, 1, 2.6) * 1.3 - 0.15;
    if (pV > 0 && lines.length) {
      g.save(); g.beginPath(); g.rect(0, cy - hh * pV - 6, W, 2 * hh * pV + 12); g.clip();
      const half = barHalf(cy, hw, hh); fillHalf(g, half, C.panel); gsym(g, half, { w: 3, sheen }); gsym(g, barHalf(cy, hw - 12, hh - 12, 0), { w: 1.2 });
      [-1, 1].forEach((s) => { g.beginPath(); g.arc(CX + s * (hw + 92), cy, 13, 0, TAU); g.fillStyle = goldGrad(g, CX + s * (hw + 92) - 13, cy - 13, CX + s * (hw + 92) + 13, cy + 13, { light: true }); g.fill(); });
      lines.forEach((l, i) => {
        const size = one ? s2 : i === 0 ? s0 : s2, y = one ? cy + s2 * 0.36 : i === 0 ? cy - 48 : cy + 84, p = M.sp(lt - 0.8 - i * 0.14, 'snappy');
        g.save(); g.beginPath(); g.rect(0, y - size, W, size * 1.22); g.clip();
        goldText(g, l, CX, y + (1 - p) * size * 0.9, { size, family: DS, tracking: !one && i === 0 ? 0.14 : 0.04, align: 'center', sheen: sheen - 0.1 * i });
        g.restore();
      });
      g.restore();
    }
    if (cue.date) {
      const dsz = 70, dw = M.measure(g, cue.date, { size: dsz, family: DS, tracking: 0.06 }) / 2 + 70, dy = 650, dh = 66;
      const p = M.e(lt, 1.3, 1.7, M.ease.outQuint);
      if (p > 0) {
        g.save(); g.beginPath(); g.rect(CX - dw * p - 40, dy - dh - 30, 2 * dw * p + 80, 2 * dh + 60); g.clip();
        const half = cartHalf(dy - dh, dy + dh, dw, 12);
        fillHalf(g, half, C.ruby); gsym(g, half, { w: 2.6 }); gsym(g, cartHalf(dy - dh + 10, dy + dh - 10, dw - 10, 10), { w: 1 });
        M.text(g, cue.date, CX, dy + 21, { size: dsz, family: DS, tracking: 0.06, color: C.ivory, align: 'center' });
        const j = beatsFrom(cue.t0 + 1.7);
        bulbRow(g, [[CX, dy - dh - 18], [CX - dw - 18, dy - dh - 18], [CX - dw - 18, dy + dh + 18], [CX, dy + dh + 18]], 30, t, M.beat(j), (M.beat(j + 1) - M.beat(j)) / 2, 5);
        bulbRow(g, mir([[CX, dy - dh - 18], [CX - dw - 18, dy - dh - 18], [CX - dw - 18, dy + dh + 18], [CX, dy + dh + 18]]), 30, t, M.beat(j), (M.beat(j + 1) - M.beat(j)) / 2, 5);
        g.restore();
      }
    }
    if (cue.sub) {
      const parts = cue.sub.split(' · '), so = { size: 38, family: AN, weight: 500, tracking: 0.04 };
      const rows = [parts.slice(0, 2).join('  ·  '), parts.slice(2).join('  ·  ')].filter(Boolean).flatMap((r) => M.wrap(g, r, 1500, so)).slice(0, 3);
      g.globalAlpha = M.e(lt, 2.0, 2.5);
      rows.forEach((r, i) => M.text(g, r, CX, 818 + i * 52, { size: 38, family: AN, weight: 500, tracking: 0.04, color: C.ivory, align: 'center' }));
      sparkle(g, CX, 935 + Math.max(0, rows.length - 2) * 52, 16, 1);
      g.globalAlpha = 1;
    }
  }

  // ---------------- doors: leaves slide shut along the seam, then split open ----------------
  function doors(g, t) {
    for (const t0 of DOORS) {
      if (t < t0 - 0.22 || t > t0 + 0.55) continue;
      const u = t < t0 ? M.ease.inCubic(M.map(t, t0 - 0.22, t0)) : 1 - M.ease.inOutQuart(M.map(t, t0 + 0.02, t0 + 0.55));
      if (u <= 0) continue;
      const lw = (W / 2) * u;
      [-1, 1].forEach((s) => {
        g.save();
        const x0 = s < 0 ? 0 : W - lw;
        g.beginPath(); g.rect(x0, 0, lw, H); g.clip();
        g.translate(s < 0 ? lw - W / 2 : W / 2 - lw, 0);
        const L0 = s < 0 ? 0 : W / 2;
        g.fillStyle = '#100C08'; g.fillRect(L0, 0, W / 2, H);
        const gr = g.createLinearGradient(L0, 0, L0 + W / 2, H); gr.addColorStop(0, 'rgba(201,162,75,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)');
        g.fillStyle = gr; g.fillRect(L0, 0, W / 2, H);
        // panel keylines + chevrons pointing at the seam
        const px = L0 + 60, pw = W / 2 - 120;
        gline(g, [[px, 70], [px + pw, 70], [px + pw, H - 70], [px, H - 70]], { w: 2.4, closed: true });
        gline(g, [[px + 16, 86], [px + pw - 16, 86], [px + pw - 16, H - 86], [px + 16, H - 86]], { w: 1, closed: true });
        const sx = s < 0 ? L0 + W / 2 - 60 : L0 + 60, dir = s < 0 ? -1 : 1;
        for (let k = 0; k < 4; k++) for (let m = 0; m < 3; m++) { const y = 250 + k * 190, xm = sx + dir * (90 + m * 70), x1 = xm + dir * 110; gline(g, [[x1, y - 64], [xm, y], [x1, y + 64]], { w: 3 - m * 0.7 }); }
        gline(g, [[s < 0 ? L0 + W / 2 - 3 : L0 + 3, 0], [s < 0 ? L0 + W / 2 - 3 : L0 + 3, H]], { w: 4 });
        g.restore();
      });
    }
  }

  window.STYLE = {
    name: 'artdeco',
    fonts: [`400 100px "${DS}"`, `400 100px "${BB}"`, `600 30px "${AN}"`, `500 30px "${AN}"`, `italic 600 40px "${CG}"`],
    bg(g, c) {
      g.fillStyle = C.lac; g.fillRect(0, 0, W, H);
      bgScene(g, c);
      if (POSTER && !c.cue && c.t < POSTER.t1) { g.save(); titleCue(g, POSTER, { ...c, lt: c.t, dur: POSTER.t1 }); g.restore(); }
    },
    cues: { title: titleCue, lyric: lyricCue, fact: factCue, facts: factsCue, caption: captionCue, cta: ctaCue },
    post(g, c) {
      doors(g, c.t);
      M.vignette(g, W, H, 0.42, '6,4,2');
      M.grain(g, W, H, c.frame, 0.045);
    },
  };
})();
