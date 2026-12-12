/* STYLE: glassproduct — "Light Inside Glass" (ported from Lemo-Opuscar "Glass Product Render", MIT, © 2026 LemoLab).
 * One fictional hero object of glass, metal and light (a thick clear glass dome over a cone of satin
 * metal rings, a chrome bead, a dark acrylic light guide and a frosted base) floats in a black studio.
 * Strip lights behind and beside it turn the clear glass into a thin white outline with R/G/B dispersion
 * at the thick rim; a sweep strip crosses it on downbeats; comet pulses run round the light guide on
 * beats; caustic lens rings spread over the black gloss floor. Accent = ice cyan, reserved for light.
 * Type: Inter 200 ultra-thin wide-tracked titles with a diagonal glint synced to the sweep, Inter 300
 * lyrics, Inter 500 tracked caps for kickers, frosted-glass subtitle slab for captions.
 * Everything is a pure function of t; static layers (caustic filaments) are baked at load.
 */
(function () {
  const W = 1920, H = 1080, CX = 960, MG = 96, TAU = Math.PI * 2, PI = Math.PI;
  const C = {
    black: '#000000', studio: '#15181C', studio2: '#07080A',
    white: '#F4F7FA', type: '#C7D0D8', dim: '#9AA6B2',
    acc: '#5CD6FF', acc2: '#7DF0E2',
  };
  const IN = 'Inter';
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const MAIN = CUES.filter((c) => c.type !== 'caption');
  const LAST_FACT = MAIN.filter((c) => c.type === 'fact').pop() || null; // the closing fact (was the song's deadline) gets a pull-back
  const TEAM = M.keyTest;
  // end-card fallback when a cta carries no text: the timeline title, else the fullest title cue
  const END = TL.title || (CUES.filter((c) => c.type === 'title' && c.text).map((c) => c.text).sort((a, b) => b.split(' ').length - a.split(' ').length)[0]) || '';   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const map = (t, a, b) => clamp((t - a) / (b - a));
  const ss = (u) => u * u * (3 - 2 * u);
  const mainAt = (t) => { let r = null; for (const c of MAIN) if (t >= c.t0 && t < c.t1) r = c; return r; };
  const capAt = (t) => CAPS.find((c) => t >= c.t0 && t < c.t1) || null;
  const moodOf = (cue) => !cue ? 'verse' : cue.type === 'lyric' ? (cue.section || 'verse') : cue.type;

  // ---------------- beat-grid events (shared by light, sweep and type glint) ----------------
  const A = () => M.A;
  let SWEEPS = null, COMETS = null, RINGS = null;
  function events() {
    if (SWEEPS) return;
    SWEEPS = []; COMETS = []; RINGS = [];
    const dbs = A().downbeats || [], bs = A().beats || [];
    let k = 0;
    SWEEPS.push({ t: 0.7, dir: 1 }); SWEEPS.push({ t: 2.1, dir: -1 });
    dbs.forEach((d) => {
      if (d < 3.3) return;
      const m = moodOf(mainAt(d + 0.01));
      const hard = m === 'chorus' || m === 'outro' || m === 'title' || m === 'cta' || m === 'fact';
      if (hard || (k++ % 2 === 0)) SWEEPS.push({ t: d, dir: SWEEPS.length % 2 ? -1 : 1 });
      RINGS.push({ t: d, a: hard ? 1 : 0.6 });
    });
    bs.forEach((b, i) => {
      const m = moodOf(mainAt(b + 0.01));
      const every = m === 'chorus' || m === 'outro' || m === 'facts' || m === 'call';
      if (every || i % 2 === 0) COMETS.push({ t: b, a: every ? 1 : 0.7, i });
    });
  }
  const SWD = 1.15;
  function sweepAt(t) { // sweep position in object radii, or null
    events();
    let s = null;
    for (let i = SWEEPS.length - 1; i >= 0; i--) { const e = SWEEPS[i]; if (e.t <= t) { if (t - e.t < SWD) s = e; break; } }
    if (!s) return null;
    const u = M.ease.inOutSine(map(t, s.t, s.t + SWD));
    return lerp(1.7, -1.7, u) * s.dir;
  }
  function lastEv(arr, t) { let r = null; for (let i = arr.length - 1; i >= 0; i--) if (arr[i].t <= t) { r = arr[i]; break; } return r; }

  // ---------------- baked layers ----------------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; }
  // caustic filaments: warped Voronoi edge network in a radial fade (baked once)
  const CAU = mk(512, 512, (x, w, h) => {
    const rnd = M.rng(4417), P = [];
    for (let i = 0; i < 26; i++) P.push([rnd() * w, rnd() * h]);
    const img = x.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
      const wx = xx + Math.sin(y * 0.031) * 14 + Math.sin(y * 0.083 + xx * 0.02) * 6;
      const wy = y + Math.cos(xx * 0.027) * 14;
      let d1 = 1e9, d2 = 1e9;
      for (const p of P) { const dd = (p[0] - wx) ** 2 + (p[1] - wy) ** 2; if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
      const edge = Math.sqrt(d2) - Math.sqrt(d1);
      const r = Math.hypot(xx - w / 2, y - h / 2) / (w / 2);
      const fade = clamp(1 - r) ** 1.6;
      const v = Math.exp(-edge * 0.55) * fade;
      const o = (y * w + xx) * 4;
      d[o] = 200 * v; d[o + 1] = 235 * v; d[o + 2] = 255 * v; d[o + 3] = 255 * clamp(v * 1.2);
    }
    x.putImageData(img, 0, 0);
  });
  // a low-res buffer used to blur internals for frosted glass
  const FR = mk(240, 135, () => {});
  const FRg = FR.getContext('2d');

  // ---------------- the fictional object ----------------
  // P: {cx, cy, R, el (rad), spin, explode 0..1, frost 0..1, lit 0..1, rim 0..1, sweep, t, comet}
  function ell(g, x, y, rx, ry, a0 = 0, a1 = TAU, ccw = false) { g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, a0, a1, ccw); }
  function satin(g, x0, x1, sweepX, o = {}) {
    // horizontal satin-metal gradient: dark edges, two strip highlights, moving sweep highlight
    const gr = g.createLinearGradient(x0, 0, x1, 0);
    const lo = o.lo || '#0B0C0E', mid = o.mid || '#2A2E33', hi = o.hi || '#AEB6BF';
    gr.addColorStop(0, lo); gr.addColorStop(0.16, mid); gr.addColorStop(0.24, hi); gr.addColorStop(0.33, mid);
    gr.addColorStop(0.55, lo); gr.addColorStop(0.74, mid); gr.addColorStop(0.82, o.hi2 || '#8C959E'); gr.addColorStop(0.9, mid); gr.addColorStop(1, lo);
    if (sweepX != null) {
      const s = (sweepX - x0) / (x1 - x0);
      if (s > 0.04 && s < 0.96) { gr.addColorStop(s - 0.035, mid); gr.addColorStop(s, '#F2F6FA'); gr.addColorStop(s + 0.035, mid); }
    }
    return gr;
  }
  function project(P) {
    const k = Math.sin(P.el), cz = Math.cos(P.el);
    return { k, cz, y: (z) => P.cy - z * P.R * cz };
  }
  function partOffset(P, d) { // exploded-view offset along the screen axis (~40° to view)
    const e = P.explode || 0, ax = P.axis || [0.5, -0.866];
    return [ax[0] * d * e * P.R * 1.05, ax[1] * d * e * P.R * 1.05];
  }

  function floor(g, P, pr) {
    const { k } = pr, R = P.R;
    const t = P.t;
    // soft reflection of the base glow on black gloss
    g.save();
    const fy = P.cy + R * k * 0.25;
    const rg = g.createRadialGradient(P.cx, fy, 0, P.cx, fy, R * 1.5);
    rg.addColorStop(0, `rgba(150,170,190,${0.10 + 0.10 * P.lit})`); rg.addColorStop(0.5, 'rgba(60,70,80,0.05)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.translate(0, fy); g.scale(1, Math.max(0.18, k * 0.9)); g.translate(0, -fy);
    g.fillStyle = rg; g.fillRect(P.cx - R * 1.6, fy - R * 1.6, R * 3.2, R * 3.2);
    g.restore();
    // caustic filaments + lens rings
    events();
    g.save(); g.globalCompositeOperation = 'lighter';
    const rv = lastEv(RINGS, t), pulse = rv ? Math.exp(-(t - rv.t) * 2.2) * rv.a : 0;
    const cw = R * 3.4, ch = cw * Math.max(0.16, k);
    g.globalAlpha = (0.10 + 0.32 * pulse) * (P.caustic ?? 1);
    g.drawImage(CAU, P.cx - cw / 2, P.cy - ch / 2 + R * k * 0.1, cw, ch);
    g.globalAlpha = 1;
    // rings spreading from recent events, R/G/B radii offset (lens ring)
    for (let i = RINGS.length - 1; i >= 0; i--) {
      const e = RINGS[i]; const age = t - e.t; if (age < 0) continue; if (age > 2.6) break;
      const rr = R * (1.05 + age * 0.75), a = Math.exp(-age * 1.5) * e.a * (P.caustic ?? 1);
      const cols = [[255, 90, 110], [110, 255, 190], [92, 214, 255]];
      cols.forEach((col, j) => {
        g.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${a * 0.55})`; g.lineWidth = 2.2;
        g.beginPath(); ell(g, P.cx, P.cy + R * k * 0.1, rr * (1 - j * 0.012), rr * (1 - j * 0.012) * Math.max(0.16, k)); g.stroke();
      });
    }
    g.restore();
  }

  function base(g, P, pr) {
    const { k, cz } = pr, R = P.R, [ox, oy] = partOffset(P, -1);
    const cx = P.cx + ox, r = 1.04 * R, yb = P.cy + oy, yt = yb - 0.2 * R * cz, ry = r * k;
    const sx = P.sweep == null ? null : cx + P.sweep * R;
    g.save();
    // side band (satin metal)
    g.beginPath(); g.moveTo(cx + r, yt); g.lineTo(cx + r, yb); ell(g, cx, yb, r, ry, 0, PI); g.lineTo(cx - r, yt); ell(g, cx, yt, r, ry, PI, 0, true); g.closePath();
    g.fillStyle = satin(g, cx - r, cx + r, sx, { hi: '#7E878F', hi2: '#5C646C', mid: '#1A1D21' }); g.fill();
    // thin bright lower lip
    g.beginPath(); ell(g, cx, yb, r, ry, 0.15, PI - 0.15); g.strokeStyle = 'rgba(200,210,220,0.22)'; g.lineWidth = 1.5; g.stroke();
    // frosted top with dim cool-white internal glow
    g.beginPath(); ell(g, cx, yt, r, ry);
    g.save(); g.translate(cx, yt); g.scale(1, Math.max(0.05, k));
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, r);
    const L = 0.18 + 0.5 * P.lit + 0.35 * (P.frost || 0);
    rg.addColorStop(0, `rgba(${Math.round(70 + 120 * L)},${Math.round(76 + 124 * L)},${Math.round(84 + 126 * L)},1)`);
    rg.addColorStop(0.55, '#24282D'); rg.addColorStop(1, '#0F1113');
    g.restore();
    g.save(); g.translate(cx, yt); g.scale(1, Math.max(0.05, k)); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = rg; g.fill(); g.restore();
    g.beginPath(); ell(g, cx, yt, r, ry); g.strokeStyle = 'rgba(150,160,172,0.45)'; g.lineWidth = 1.4; g.stroke();
    g.restore();
  }

  function internals(g, P, pr, mag = 1) {
    const { k, cz } = pr, R = P.R, [ox, oy] = partOffset(P, 0);
    const cx = P.cx + ox, by = P.cy + oy;
    const yz = (z) => by - z * R * cz;
    const sx = P.sweep == null ? null : cx + P.sweep * R;
    g.save();
    if (mag !== 1) { const my = yz(0.36); g.translate(cx, my); g.scale(mag, mag); g.translate(-cx, -my); }
    // dark acrylic light guide ring
    const gz = 0.27, gr = 0.9 * R;
    g.beginPath(); ell(g, cx, yz(gz), gr, gr * k); g.strokeStyle = '#0D1013'; g.lineWidth = 0.035 * R; g.stroke();
    g.beginPath(); ell(g, cx, yz(gz) - 0.01 * R, gr, gr * k, PI * 1.05, PI * 1.95); g.strokeStyle = 'rgba(120,135,150,0.35)'; g.lineWidth = 1.2; g.stroke();
    // cone of satin metal rings (terraced, like a lens stack)
    const ex = (P.explode || 0);
    for (let i = 6; i >= 0; i--) {
      const r = (0.2 + 0.105 * i) * R, z = 0.5 - 0.034 * i + ex * (0.1 - i * 0.02);
      const y = yz(z), lw = 0.036 * R;
      g.beginPath(); ell(g, cx, y + lw * 0.45 * cz, r, r * k); g.strokeStyle = '#050607'; g.lineWidth = lw * 1.1; g.stroke();
      g.beginPath(); ell(g, cx, y, r, r * k);
      g.strokeStyle = satin(g, cx - r, cx + r, sx, { hi: i % 2 ? '#E2E8EE' : '#B4BDC6', mid: i % 2 ? '#2A2F34' : '#1C1F23', lo: '#060708' }); g.lineWidth = lw; g.stroke();
      // thin dispersion fringes on the ring edges (seen through thick glass)
      g.save(); g.globalCompositeOperation = 'lighter';
      g.beginPath(); ell(g, cx, y, r + lw * 0.55, (r + lw * 0.55) * k, PI * 0.9, PI * 2.1); g.strokeStyle = 'rgba(255,90,120,0.16)'; g.lineWidth = 1.6; g.stroke();
      g.beginPath(); ell(g, cx, y, r - lw * 0.55, (r - lw * 0.55) * k, PI * 0.9, PI * 2.1); g.strokeStyle = 'rgba(80,170,255,0.18)'; g.lineWidth = 1.6; g.stroke();
      g.restore();
    }
    // three spiral spokes, slowly orbiting
    for (let j = 0; j < 3; j++) {
      g.beginPath();
      for (let s = 0; s <= 16; s++) {
        const u = s / 16, r = (0.18 + 0.66 * u) * R, th = P.spin + j * TAU / 3 + u * 2.1;
        const z = 0.52 - 0.23 * u;
        const x = cx + Math.cos(th) * r, y = yz(z) + Math.sin(th) * r * k;
        s ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.strokeStyle = '#070809'; g.lineWidth = 0.022 * R; g.stroke();
      g.strokeStyle = 'rgba(190,200,210,0.35)'; g.lineWidth = 1.3; g.stroke();
    }
    // comet pulse round the light guide (Gaussian head, exponential tail, white-hot core)
    const cm = P.comet;
    if (cm && cm.a > 0.01) {
      g.save(); g.globalCompositeOperation = 'lighter';
      const N = 34, dA = 0.075;
      for (let i = N - 1; i >= 0; i--) {
        const a0 = cm.phi - (i + 1) * dA, a1 = cm.phi - i * dA;
        const fall = Math.exp(-i / 9) * cm.a;
        const hue = i < 3 ? '235,250,255' : i < 14 ? '92,214,255' : '125,240,226';
        g.beginPath(); ell(g, cx, yz(gz), gr, gr * k, a0, a1);
        g.strokeStyle = `rgba(${hue},${clamp(fall * 1.3)})`; g.lineWidth = 0.04 * R * (0.5 + 0.9 * Math.exp(-i / 6)); g.stroke();
      }
      // halo at the head
      const hx = cx + Math.cos(cm.phi) * gr, hy = yz(gz) + Math.sin(cm.phi) * gr * k;
      const hg = g.createRadialGradient(hx, hy, 0, hx, hy, 0.22 * R);
      hg.addColorStop(0, `rgba(160,230,255,${0.75 * cm.a})`); hg.addColorStop(1, 'rgba(92,214,255,0)');
      g.fillStyle = hg; g.fillRect(hx - 0.22 * R, hy - 0.22 * R, 0.44 * R, 0.44 * R);
      g.restore();
    }
    // chrome bead at the core
    {
      const [bx, bo] = partOffset(P, 0.45);
      const x = P.cx + bx, y = P.cy + bo - 0.58 * R * cz, r = 0.075 * R;
      const rg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
      rg.addColorStop(0, '#FFFFFF'); rg.addColorStop(0.18, '#C8D0D8'); rg.addColorStop(0.45, '#15181B'); rg.addColorStop(0.8, '#2E3338'); rg.addColorStop(1, '#8A939C');
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = rg; g.fill();
      if (P.lit > 0.05) { // dim cool-white glow under the core
        g.save(); g.globalCompositeOperation = 'lighter';
        const lg = g.createRadialGradient(x, y + r, 0, x, y + r, R * 0.5);
        lg.addColorStop(0, `rgba(200,225,240,${0.22 * P.lit})`); lg.addColorStop(1, 'rgba(200,225,240,0)');
        g.fillStyle = lg; g.fillRect(x - R * 0.5, y + r - R * 0.5, R, R); g.restore();
      }
    }
    g.restore();
  }

  function domePath(g, cx, yR, R, ryU, ry) {
    g.beginPath(); ell(g, cx, yR, R, ryU, PI, TAU); ell(g, cx, yR, R, ry, 0, PI); g.closePath();
  }
  function dome(g, P, pr) {
    const { k, cz } = pr, R = P.R, [ox, oy] = partOffset(P, 1);
    const tilt = (P.explode || 0) * 0.07;
    const cx = P.cx + ox, yR = P.cy + oy - 0.2 * R * cz, hd = 0.5 * R;
    const ry = Math.max(2, R * k), ryU = Math.sqrt(ry * ry + (hd * cz) ** 2);
    const sw = P.sweep;
    g.save();
    if (tilt) { g.translate(cx, yR); g.rotate(tilt); g.translate(-cx, -yR); }
    // glass body: clip and shade
    g.save(); domePath(g, cx, yR, R, ryU, ry); g.clip();
    g.fillStyle = `rgba(170,190,210,${0.035 + 0.16 * (P.frost || 0)})`; g.fillRect(cx - R, yR - ryU, 2 * R, ryU + ry);
    // dark total-internal-reflection band just inside the edge
    domePath(g, cx, yR, R, ryU, ry); g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 0.14 * R; g.stroke();
    domePath(g, cx, yR, R * 0.93, ryU * 0.93, ry * 0.93); g.strokeStyle = 'rgba(210,225,240,0.06)'; g.lineWidth = 2; g.stroke();
    // tall side strips reflected (curved windows), fixed in the studio
    const strip = (fx, rot, a, wdt) => {
      g.save(); g.translate(cx + fx * R, yR - ryU * 0.28); g.rotate(rot);
      const lg = g.createLinearGradient(-wdt * R, 0, wdt * R, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, `rgba(240,246,252,${a})`); lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lg; g.beginPath(); ell(g, 0, 0, wdt * R, ryU * 0.62); g.fill(); g.restore();
    };
    strip(-0.74, 0.32, 0.42 * P.rim, 0.07);
    strip(0.8, -0.3, 0.30 * P.rim, 0.05);
    // the sweep strip passing behind the camera: a bent highlight band with dispersion fringes
    if (sw != null && Math.abs(sw) < 1.25) {
      const fx = sw, wdt = 0.06;
      g.save(); g.globalCompositeOperation = 'lighter';
      const fade = clamp(1 - Math.abs(fx) / 1.25);
      [[255, 110, 120, -0.016], [140, 255, 200, 0], [120, 180, 255, 0.016]].forEach(([r, gg, b, off]) => {
        g.save(); g.translate(cx + (fx + off) * R, yR - ryU * 0.3); g.rotate(-fx * 0.5);
        const lg = g.createLinearGradient(-wdt * R, 0, wdt * R, 0);
        lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(0.5, `rgba(${r},${gg},${b},${0.3 * fade})`); lg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = lg; g.beginPath(); ell(g, 0, 0, wdt * R, ryU * 0.62); g.fill(); g.restore();
      });
      g.restore();
    }
    // top arc highlight (soft top box)
    g.beginPath(); ell(g, cx, yR, R * 0.84, ryU * 0.84, PI * 1.18, PI * 1.62);
    g.strokeStyle = `rgba(255,255,255,${0.30 * P.rim + 0.1})`; g.lineWidth = Math.max(2, 0.012 * R); g.stroke();
    g.restore();
    // rim outline: thin white with R/G/B dispersion, intensity per angle from strips + sweep
    const N = 56;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    const segI = (a) => {
      const x = Math.cos(a);
      let I = 0.16 + 0.1 * P.rim;
      I += P.rim * 0.85 * Math.exp(-((x + 0.92) ** 2) / 0.02) + P.rim * 0.65 * Math.exp(-((x - 0.95) ** 2) / 0.018);
      if (sw != null) I += 1.1 * Math.exp(-((x - sw) ** 2) / 0.03);
      if (Math.sin(a) < 0) I += 0.18 * P.rim * Math.exp(-((x - 0.35) ** 2) / 0.08); // top-right catch
      return I;
    };
    for (let i = 0; i < N; i++) {
      const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, am = (a0 + a1) / 2;
      const I = segI(am); if (I < 0.02) continue;
      const top = Math.sin(am) < 0, rY = top ? ryU : ry;
      const disp = clamp(I - 0.35) * 3.2;
      if (disp > 0.05) {
        [[255, 70, 90, 1], [70, 140, 255, -1]].forEach(([r, gg, b, s]) => {
          g.beginPath(); ell(g, cx, yR, R + s * disp, rY + s * disp, a0, a1);
          g.strokeStyle = `rgba(${r},${gg},${b},${clamp(I * 0.55)})`; g.lineWidth = 2; g.stroke();
        });
      }
      g.beginPath(); ell(g, cx, yR, R, rY, a0, a1);
      g.strokeStyle = `rgba(235,242,250,${clamp(I)})`; g.lineWidth = 1.8; g.stroke();
    }
    // light from the guide leaking into the thick rim near the comet head (accent = light)
    if (P.comet && P.comet.a > 0.02 && !(P.explode > 0.05)) {
      const ph = P.comet.phi;
      for (let i = 0; i < 14; i++) {
        const a0 = ph - 0.9 + i * 0.1, a1 = a0 + 0.1, w = Math.exp(-((i - 8) ** 2) / 14) * P.comet.a;
        const top = Math.sin(a0 + 0.05) < 0;
        g.beginPath(); ell(g, cx, yR, R - 3, (top ? ryU : ry) - 3, a0, a1);
        g.strokeStyle = `rgba(92,214,255,${0.75 * w})`; g.lineWidth = 5; g.stroke();
      }
    }
    // thickness of the rim: a second edge just below
    g.beginPath(); ell(g, cx, yR + 0.025 * R * cz, R * 0.995, ry, 0.1, PI - 0.1);
    g.strokeStyle = `rgba(200,215,230,${0.18 + 0.2 * P.rim})`; g.lineWidth = 1.2; g.stroke();
    g.restore();
    g.restore();
  }

  function puck(g, P) {
    const pr = project(P);
    if (P.floor !== false) floor(g, P, pr);
    if (P.only === 'floor') return;
    if (P.back > 0.01) { // accent card behind the object, driven by the pulses
      const bx = P.cx, by = P.cy - P.R * 0.6, rr = P.R * 1.5;
      const bg = g.createRadialGradient(bx, by, 0, bx, by, rr);
      bg.addColorStop(0, `rgba(92,214,255,${0.2 * P.back})`); bg.addColorStop(0.5, `rgba(92,214,255,${0.06 * P.back})`); bg.addColorStop(1, 'rgba(92,214,255,0)');
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = bg; g.fillRect(bx - rr, by - rr, 2 * rr, 2 * rr); g.restore();
    }
    base(g, P, pr);
    const ex = P.explode || 0, mag = ex > 0.02 ? 1 : 1.06;
    const fr = P.frost || 0;
    const ia = 1 - 0.88 * (P.dark || 0);
    if (fr < 0.98) { g.save(); g.globalAlpha = (1 - fr) * ia; internals(g, P, pr, mag); g.restore(); }
    if (fr > 0.02) {
      FRg.setTransform(1, 0, 0, 1, 0, 0); FRg.clearRect(0, 0, 240, 135); FRg.setTransform(0.125, 0, 0, 0.125, 0, 0);
      internals(FRg, P, pr, mag);
      g.save(); g.globalAlpha = fr; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.globalCompositeOperation = 'lighter'; g.drawImage(FR, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
      g.drawImage(FR, 0, 0, W, H); g.restore();
    }
    dome(g, P, pr);
  }

  // ---------------- shots (a vocabulary, cut on line starts) ----------------
  // layout: 'top' (object low centre, text upper band) | 'left' (text left, object right) | 'right'
  function lyricLine(cue, t) { return cue && cue.lines ? M.lineAt(cue, t) : 0; }
  const VERSE_SHOTS = ['side', 'top', 'sideL', 'macro'];
  function shotAt(t, cue) {
    const m = moodOf(cue), lt = cue ? t - cue.t0 : 0, du = cue ? cue.t1 - cue.t0 : 1, u = clamp(lt / du);
    const S = { cx: CX, cy: 800, R: 380, el: 0.42, explode: 0, frost: 0, lit: 0.35, rim: 1, layout: 'top', caustic: 1 };
    const ci = MAIN.indexOf(cue);
    if (!cue) { // before the first cue / between cues: a plain hero shot, slowly pushing in
      Object.assign(S, { cy: 820, R: 350 + 6 * Math.sin(t * 0.3), el: 0.42, lit: 0.45 });
    } else if (m === 'title') {
      if (ci === 0) { Object.assign(S, { cy: 820, R: 380 + 22 * u, el: 0.36, rim: 0.25 + 0.75 * M.e(t, 0.6, 3.6, M.ease.inOutSine), lit: 0.1, dark: 1 - M.e(t, 1.5, 4.2, M.ease.inOutSine) }); }
      else Object.assign(S, { cy: 815, R: 300 + 18 * u, el: 0.6, lit: 0.4 });
    } else if (m === 'fact') {
      const v = ci % 2;
      Object.assign(S, { cy: 830, R: 300 + 16 * u, el: v ? 0.3 : 0.5, lit: 0.55 });
      if (MAIN.filter((q) => q.type === 'fact').indexOf(cue) % 2 === 0) Object.assign(S, { cy: 1320, R: 700 + 30 * u, el: 1.0 });
      if (cue === LAST_FACT && lt > 3.8) Object.assign(S, { el: 1.2, R: 280 + 14 * u, cy: 860, lit: 0.7 });
    } else if (m === 'facts') {
      Object.assign(S, { layout: 'top', lineup: true });
    } else if (m === 'call') {
      Object.assign(S, { layout: 'top', silhouettes: true });
    } else if (m === 'pre') {
      const li = lyricLine(cue, t);
      // exploded view: parts spread (long ease-out), hover, then snap shut on the chorus downbeat
      const ap = M.e(t, cue.t0, cue.t0 + 3.2, M.ease.outQuint), sn = M.e(t, cue.t1 - 0.28, cue.t1, M.ease.inExpo);
      Object.assign(S, { layout: li % 2 ? 'right' : 'left', cy: 590, R: 255, el: 0.62, explode: ap * (1 - sn), lit: 0.4 });
      S.cx = S.layout === 'left' ? 1380 : 540; S.axis = S.layout === 'left' ? [0.5, -0.866] : [-0.5, -0.866];
    } else if (m === 'chorus') {
      const li = lyricLine(cue, t), ln = cue.lines[li], lu = clamp((t - ln.t0) / Math.max(0.5, ln.t1 - ln.t0 + 0.6));
      const v = li % 4;
      Object.assign(S, { cy: 810, R: 390 + 24 * lu, el: [0.42, 0.2, 0.68, 1.05][v], lit: 0.65 });
      if (v === 1) { S.cy = 880; S.R = 420 + 20 * lu; }
      if (v === 2) { S.cy = 830; S.R = 340 + 18 * lu; }
      if (v === 3) { S.cy = ln.words.length > 6 ? 1300 : 1230; S.R = 760 + 40 * lu; }
    } else if (m === 'bridge') {
      const li = lyricLine(cue, t), ln = cue.lines[li];
      Object.assign(S, { layout: li % 2 ? 'right' : 'left', cy: 600, R: 300, el: [0.55, 0.85][li % 2], lit: 0.75 });
      S.cx = S.layout === 'left' ? 1390 : 530;
      // frost to clear: each line clears a little more; fully clear on the last line
      const nb = Math.max(1, cue.lines.length - 1), f0 = 1 - li / nb, f1 = 1 - (li + 1) / nb;
      S.frost = clamp(lerp(f0, f1, M.e(t, ln.t0, ln.t0 + 1.2, M.ease.inOutCubic)));
    } else if (m === 'outro') { // a lone one-line outro (was "For the team"): floor only, the object has left
      if (cue.lines.length === 1) Object.assign(S, { only: 'floor', cy: 800, R: 380, el: 0.5, lit: 1, caustic: 2.4 });
      else {
        const li = lyricLine(cue, t), ln = cue.lines[li], lu = clamp((t - ln.t0) / 3);
        Object.assign(S, { cy: 820, R: 320 + 25 * lu, el: [0.34, 0.6, 0.25, 0.45][li % 4], lit: 0.8 });
      }
    } else if (m === 'cta') {
      const cool = map(t, cue.t0 + 6, cue.t1 - 1);
      Object.assign(S, { cy: 880, R: 250 + 10 * u, el: 0.4, lit: 0.6 * (1 - cool) + 0.1, rim: 1 - 0.4 * cool, caustic: 1 - 0.7 * cool });
    } else { // verse
      const li = lyricLine(cue, t), ln = cue.lines[li], lu = clamp((t - ln.t0) / Math.max(1, ln.t1 - ln.t0 + 0.5));
      const kind = VERSE_SHOTS[(li + ci) % 4];
      if (kind === 'side') Object.assign(S, { layout: 'left', cx: 1390, cy: 600, R: 330 + 16 * lu, el: 0.45 });
      else if (kind === 'sideL') Object.assign(S, { layout: 'right', cx: 530, cy: 610, R: 320 + 16 * lu, el: 0.3 });
      else if (kind === 'top') Object.assign(S, { layout: 'left', cx: 1400, cy: 620, R: 310 + 14 * lu, el: 1.25 });
      else Object.assign(S, { layout: 'top', cy: 860, R: 420 + 20 * lu, el: 0.5 });
    }
    // the camera always drifts: a slow orbit (spin) and tiny elevation breathing
    S.spin = t * 0.22 + (ci * 1.7);
    S.el += 0.02 * Math.sin(t * 0.35 + ci);
    S.t = t; S.sweep = sweepAt(t);
    if (m === 'chorus' || m === 'outro') S.back = 0.35 + 0.65 * M.pulse(t, M.A.beats, 5);
    events();
    const cmv = lastEv(COMETS, t);
    S.comet = cmv ? { phi: PI * 0.62 + (cmv.i % 4) * 1.1 + (t - cmv.t) * 5.2, a: Math.exp(-(t - cmv.t) * 2.0) * cmv.a * (0.5 + 0.5 * S.lit) } : null;
    if (m === 'title' && ci === 0 && t < 2) S.comet = null;
    return S;
  }

  // ---------------- type helpers ----------------
  function glintFill(g, y, gx, base = C.type) {
    // diagonal glint band (synced with the sweep strip) with faint dispersion fringes
    if (gx == null) return base;
    const gr = g.createLinearGradient(gx - 240, y - 120, gx + 240, y + 120);
    gr.addColorStop(0, base); gr.addColorStop(0.4, base); gr.addColorStop(0.46, '#CFF4FF');
    gr.addColorStop(0.5, '#FFFFFF'); gr.addColorStop(0.54, '#FFE3EA'); gr.addColorStop(0.6, base); gr.addColorStop(1, base);
    return gr;
  }
  const gxAt = (t) => { const s = sweepAt(t); return s == null ? null : CX - s * 760; };
  // ultra-thin wide-tracked line with per-letter reveal (absolute coords so the glint stays put)
  function thin(g, str, x, y, o) {
    const size = o.size, tr = (o.tracking ?? 0.24) * size, fam = o.family || IN, wt = o.weight || 200;
    g.font = M.font(size, fam, wt);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    const ws = [...str].map((ch) => g.measureText(ch).width);
    const total = ws.reduce((a, b) => a + b, 0) + tr * (str.length - 1);
    let cx = o.align === 'left' ? x : x - total / 2;
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    const fill = o.fill || C.type;
    [...str].forEach((ch, i) => {
      const p = o.lt == null ? 1 : M.e(o.lt, i * (o.stagger ?? 0.035), i * (o.stagger ?? 0.035) + (o.rev ?? 0.5), M.ease.outQuint);
      const q = o.out == null ? 0 : M.ease.inExpo(M.map(o.lt, o.out, o.out + 0.22));
      const a = p * (1 - q);
      if (a > 0.01 && ch !== ' ') { g.globalAlpha = a; g.fillStyle = fill; g.fillText(ch, cx, y + (1 - p) * size * 0.18 + q * size * 0.12); }
      cx += ws[i] + tr;
    });
    g.globalAlpha = 1;
    return total;
  }
  function measureThin(g, str, size, tracking = 0.24, wt = 200) { g.font = M.font(size, IN, wt); if ('letterSpacing' in g) g.letterSpacing = '0px'; return g.measureText(str).width + tracking * size * (str.length - 1); }
  function caps(g, str, x, y, o = {}) {
    const a = o.a ?? 1; if (a <= 0.01) return;
    g.save(); g.globalAlpha = a;
    M.text(g, str.toUpperCase(), x, y, { size: o.size || 24, family: IN, weight: 500, tracking: o.tracking ?? 0.42, color: o.color || C.dim, align: o.align || 'center' });
    g.restore();
  }
  function fitLines(g, text, maxW, maxSize, minSize, tracking) {
    let size = maxSize, lines = [text];
    for (; size >= minSize; size -= 4) {
      if (measureThin(g, text, size, tracking) <= maxW) return { size, lines: [text] };
    }
    const words = text.split(' ');
    for (size = maxSize; size >= minSize * 0.8; size -= 4) {
      let best = null;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
        const w = Math.max(measureThin(g, a, size, tracking), measureThin(g, b, size, tracking));
        if (w <= maxW && (!best || w < best.w)) best = { w, lines: [a, b] };
      }
      if (best) return { size, lines: best.lines };
    }
    // very long text: greedy wrap into up to 3 lines, never below a readable size
    for (size = Math.round(minSize * 0.8); size >= 64; size -= 4) {
      const L = wrapThin(g, words, maxW, size, tracking);
      if (L.length <= 3 && L.every((l) => measureThin(g, l, size, tracking) <= maxW)) return { size, lines: L };
    }
    return { size: 64, lines: wrapThin(g, words, maxW, 64, tracking) };
  }
  function wrapThin(g, words, maxW, size, tracking) {
    const out = []; let cur = '';
    for (const w of words) { const n = cur ? cur + ' ' + w : w; if (cur && measureThin(g, n, size, tracking) > maxW) { out.push(cur); cur = w; } else cur = n; }
    if (cur) out.push(cur); return out;
  }
  function wrapText(g, str, o, maxW) { // plain M.text wrap for labels / captions
    const out = []; let cur = '';
    for (const w of String(str).split(' ')) { const n = cur ? cur + ' ' + w : w; if (cur && M.measure(g, n, o) > maxW) { out.push(cur); cur = w; } else cur = n; }
    if (cur) out.push(cur); return out;
  }
  // the hairline light guide under type: accent comet whose head sits on x
  function guide(g, x0, x1, y, hx, amp) {
    g.save();
    g.fillStyle = 'rgba(120,135,150,0.28)'; g.fillRect(x0, y, x1 - x0, 2);
    if (amp > 0.01 && hx != null) {
      g.globalCompositeOperation = 'lighter';
      const tail = 260;
      const lg = g.createLinearGradient(hx - tail, 0, hx + 16, 0);
      lg.addColorStop(0, 'rgba(92,214,255,0)'); lg.addColorStop(0.8, `rgba(92,214,255,${0.85 * amp})`); lg.addColorStop(0.95, `rgba(235,250,255,${amp})`); lg.addColorStop(1, 'rgba(235,250,255,0)');
      g.fillStyle = lg; g.fillRect(Math.max(x0, hx - tail), y - 1, Math.min(hx + 16, x1) - Math.max(x0, hx - tail), 4);
      const hg = g.createRadialGradient(hx, y + 1, 0, hx, y + 1, 26);
      hg.addColorStop(0, `rgba(160,232,255,${0.6 * amp})`); hg.addColorStop(1, 'rgba(92,214,255,0)');
      g.fillStyle = hg; g.fillRect(hx - 26, y - 25, 52, 52);
    }
    g.restore();
  }
  function textBox(layout) {
    if (layout === 'left') return { x0: 120, x1: 940, align: 'left', yc: 470 };
    if (layout === 'right') return { x0: 990, x1: 1810, align: 'left', yc: 470 };
    return { x0: 140, x1: 1780, align: 'center', yc: 300 };
  }

  // ---------------- the style ----------------
  window.STYLE = {
    name: 'glassproduct',
    fonts: ['200 100px "Inter"', '300 100px "Inter"', '500 30px "Inter"'],

    bg(g, c) {
      const t = c.t, cue = c.cue || mainAt(t);
      g.fillStyle = C.black; g.fillRect(0, 0, W, H);
      const S = shotAt(t, cue);
      // dark-grey radial sweep separating the glass edges; no horizon line
      const m = moodOf(cue), hard = m === 'chorus' || m === 'outro';
      const lift = 1 + (hard ? 0.35 * c.down : 0.15 * c.down);
      const gx = S.lineup || S.silhouettes ? CX : S.cx, gy = S.lineup || S.silhouettes ? 700 : S.cy - S.R * 0.4;
      const rg = g.createRadialGradient(gx, gy, 0, gx, gy, 1050);
      const v = Math.round(26 * lift), v2 = Math.round(10 * lift);
      rg.addColorStop(0, `rgb(${v - 1},${v + 2},${v + 6})`); rg.addColorStop(0.45, `rgb(${v2},${v2 + 1},${v2 + 3})`); rg.addColorStop(1, '#000');
      g.fillStyle = rg; g.fillRect(0, 0, W, H);
      if (S.lineup) return; // facts draws its own line-up
      if (S.silhouettes) {
        // three dark outlines; the centre one glows on the beat
        [-1, 0, 1].forEach((j) => {
          const on = j === 0;
          const P = { cx: CX + j * 560, cy: 800, R: 220, el: 0.45, dark: on ? 0 : 0.9, back: on ? 0.3 + 0.7 * c.beat : 0, spin: t * 0.2 + j, explode: 0, frost: 0, t,
            lit: on ? 0.4 + 0.6 * c.beat : 0, rim: on ? 1 : 0.18, sweep: on ? sweepAt(t) : null, caustic: on ? 1 : 0, floor: on,
            comet: on ? { phi: PI * 0.6 + t * 4, a: 0.3 + 0.7 * c.beat } : null };
          g.save(); if (!on) g.globalAlpha = 0.55; puck(g, P); g.restore();
        });
        return;
      }
      puck(g, S);
    },

    cues: {
      title(g, cue, c) {
        const t = c.t, out = c.dur - 0.25;
        const big = cue.text.length > 14;
        const tr = 0.22;
        const f = fitLines(g, cue.text, 1640, big ? 120 : 150, 96, tr);
        // an opening title is already fully drawn at frame 0: skip ahead past the longest line's letter stagger
        const done = Math.max(1.4, ...f.lines.map((ln, i) => 0.15 + i * 0.2 + ([...ln].length - 1) * 0.035 + 0.5 + 0.05));
        const G = cue.t0 === 0 ? done : 0;
        const lt = c.lt + G, outL = out + G;
        const y0 = f.lines.length > 2 ? 220 : f.lines.length > 1 ? 250 : 300;
        caps(g, cue.kicker || '', CX, y0 - (f.lines.length > 1 ? 105 : 140), { a: M.e(lt, 0.05, 0.5) * (1 - M.map(lt, outL, outL + 0.2)) });
        f.lines.forEach((ln, i) => {
          const y = y0 + i * f.size * 1.12;
          thin(g, ln, CX, y, { size: f.size, tracking: tr, lt: lt - 0.15 - i * 0.2, out: outL - 0.15 - i * 0.2, fill: glintFill(g, y, gxAt(t)) });
        });
        if (cue.sub) {
          const y = y0 + (f.lines.length - 1) * f.size * 1.12 + 78;
          g.save(); g.globalAlpha = M.e(lt, 0.7, 1.3) * (1 - M.map(lt, outL, outL + 0.2));
          M.text(g, cue.sub, CX, y, { size: 36, family: IN, weight: 300, tracking: 0.02, color: C.type, align: 'center' });
          g.restore();
        }
      },

      lyric(g, cue, c) {
        const t = c.t, cap = capAt(t);
        const S = shotAt(t, cue);
        const box = textBox(S.layout);
        const li = M.lineAt(cue, t), line = cue.lines[li], next = cue.lines[li + 1];
        const m = moodOf(cue), hard = m === 'chorus' || m === 'outro';
        // the line holds until the next one, then drops out fast
        const outAt = next ? next.t0 - 0.2 : cue.t1 - 0.18;
        const qa = M.ease.inExpo(M.map(t, outAt, outAt + 0.14));
        if (t < line.t0 - 0.25) return;
        const maxW = box.x1 - box.x0;
        let size = hard ? 138 : 120;
        const o = { size, family: IN, weight: 300, tracking: -0.012, maxW, lineH: 1.18, align: box.align === 'center' ? 'center' : 'left' };
        let L = M.layoutWords(g, line.words, o);
        while ((L.rows > (box.align === 'center' ? 2 : 4)) && o.size > 110) { o.size -= 6; L = M.layoutWords(g, line.words, o); }
        // long lines / long words: keep shrinking (never below 72 px) until every word fits the column and the block fits the band
        const availH = box.align === 'center' ? 520 : (cap ? H - 260 : H - MG) - MG;
        const fits = () => L.every((w) => w.width <= maxW) && L.height <= availH && (box.align !== 'center' || L.rows <= 3);
        while (!fits() && o.size > 72) { o.size = Math.max(72, o.size - 6); L = M.layoutWords(g, line.words, o); }
        size = o.size;
        let top = box.yc - L.height / 2 + size * 0.8;
        if (box.align === 'center') top = Math.max(150 + size * 0.8, 380 - L.height / 2 + size * 0.5) - (L.rows > 1 ? 40 : 0);
        if (cap && box.align !== 'center' && top + L.height > H - 260) top = H - 260 - L.height;
        if (box.align !== 'center') top = Math.max(top, MG + size * 0.8);
        const bx = box.align === 'center' ? CX : box.x0;
        let act = -1;
        L.forEach((w, i) => { if (t >= w.s - 0.06) act = i; });
        L.forEach((w, i) => {
          const p = M.e(t, w.s - 0.07, w.s + 0.28, M.ease.outQuint);
          if (p <= 0.001) return;
          const x = bx + w.x, y = top + w.y;
          const sung = t >= w.s - 0.06 && t < w.e + 0.12;
          g.save();
          g.beginPath(); g.rect(x - 20, y - size * 1.02, w.width + 40, size * 1.32); g.clip();
          g.globalAlpha = p * (1 - qa);
          const team = TEAM.test(w.w);
          const col = sung ? C.white : C.type;
          const fill = team || hard ? glintFill(g, y, gxAt(t), col) : col;
          M.text(g, w.w, x, y + (1 - p) * size * 0.22 + qa * size * 0.3, { size, family: IN, weight: team ? 200 : 300, tracking: -0.012, color: fill });
          g.restore();
        });
        // light guide under the row being sung; the comet head rides the current word
        if (act >= 0) {
          const w = L[act], row = w.row;
          const rw = L.filter((q) => q.row === row);
          const rx0 = bx + rw[0].x, rx1 = bx + rw[rw.length - 1].x + rw[rw.length - 1].width;
          const gy = top + row * size * 1.18 + size * 0.26;
          const amp = (0.35 + 0.65 * Math.exp(-(t - w.s) * 2.5)) * (1 - qa) * M.e(t, line.t0 - 0.1, line.t0 + 0.2);
          const k = M.e(t, w.s - 0.06, w.s + 0.14, M.ease.outExpo);
          const prev = act > 0 && L[act - 1].row === row ? L[act - 1] : null;
          const hx0 = prev ? bx + prev.x + prev.width : rx0, hx1 = bx + w.x + w.width;
          g.save(); g.globalAlpha = 1 - qa; guide(g, rx0, rx1, gy, lerp(hx0, hx1, k), amp); g.restore();
        }
      },

      fact(g, cue, c) {
        const t = c.t, lt = c.lt, out = c.dur - 0.25;
        caps(g, cue.kicker || '', CX, 150, { a: M.e(lt, 0.0, 0.4) * (1 - M.map(lt, out, out + 0.2)) });
        const tr = 0.16;
        const f = fitLines(g, cue.big || '', 1600, 230, 120, tr);
        const nL = f.lines.length, fy0 = Math.max(MG + f.size * 0.75, 350 - (nL - 1) * f.size * 1.1);
        f.lines.forEach((ln, i) => {
          const yy = fy0 + i * f.size * 1.1;
          thin(g, ln, CX, yy, { size: f.size, tracking: tr, lt: lt - 0.08 - i * 0.15, stagger: 0.045, out: out - 0.1, fill: glintFill(g, yy, gxAt(t), C.white) });
        });
        const y = fy0 + (nL - 1) * f.size * 1.1;
        // light guide below the number: the comet runs it on the reveal
        const wB = Math.max(...f.lines.map((ln) => measureThin(g, ln, f.size, tr)));
        const k = M.e(lt, 0.15, 0.9, M.ease.inOutCubic);
        g.save(); g.globalAlpha = 1 - M.map(lt, out, out + 0.2);
        guide(g, CX - wB / 2, CX + wB / 2, y + 40, lerp(CX - wB / 2, CX + wB / 2 + 30, k), 0.4 + 0.6 * Math.exp(-Math.max(0, lt - 0.9) * 1.5));
        g.restore();
        const la = M.e(lt, 0.45, 0.95) * (1 - M.map(lt, out, out + 0.18));
        g.save(); g.globalAlpha = la;
        const ls = M.measure(g, cue.label, { size: 44, family: IN, weight: 300 }) > 1500 ? 38 : 44;
        const LB = cue.label ? wrapText(g, cue.label, { size: ls, family: IN, weight: 300 }, 1700).slice(0, 2) : [];
        LB.forEach((ln, i) => M.text(g, ln, CX, y + 112 + i * ls * 1.25, { size: ls, family: IN, weight: 300, color: C.type, align: 'center' }));
        if (cue.note) { g.globalAlpha = la * M.e(lt, 0.7, 1.2); caps(g, cue.note, CX, y + 168 + Math.max(0, LB.length - 1) * ls * 1.25, { size: 24, tracking: 0.3 }); }
        g.restore();
      },

      facts(g, cue, c) {
        const t = c.t, lt = c.lt, n = cue.items.length;
        let k = 0; cue.items.forEach((it, i) => { if (t >= it.t - 0.05) k = i; });
        // line-up: four objects compared by what glows inside
        for (let i = 0; i < n; i++) {
          const sp = n > 1 ? Math.min(410, 1560 / (n - 1)) : 410, on = i === k, x = CX + (i - (n - 1) / 2) * sp;
          const since = t - cue.items[i].t;
          const lit = on ? 0.5 + 0.5 * Math.exp(-Math.max(0, since) * 2.5) : (since > 0 ? 0.12 : 0.04);
          const P = { cx: x, cy: 800, R: Math.min(165, sp * 0.4), el: 0.5 + 0.03 * Math.sin(t * 0.5 + i), spin: t * 0.25 + i * 1.3, explode: 0, frost: 0, t,
            lit, rim: on ? 1 : 0.35, sweep: on ? lerp(1.4, -1.4, M.e(t, cue.items[i].t, cue.items[i].t + 0.7, M.ease.inOutSine)) : null,
            caustic: on ? 1 : 0, floor: on,
            comet: on ? { phi: PI * 0.6 + Math.max(0, since) * 6, a: Math.exp(-Math.max(0, since) * 1.8) } : null };
          g.save(); if (!on) g.globalAlpha = 0.6; puck(g, P); g.restore();
        }
        caps(g, cue.kicker || '', CX, 150, { a: M.e(lt, 0, 0.3) });
        const it = cue.items[k], il = t - it.t + 0.05, nx = cue.items[k + 1];
        const out = (nx ? nx.t : cue.t1) - it.t - 0.13;
        const f = fitLines(g, it.big, 1600, 210, 120, 0.14);
        thin(g, it.big, CX, 350, { size: f.size, tracking: 0.14, lt: il, stagger: 0.012, rev: 0.22, out: nx ? out : null, fill: C.white });
        g.save(); g.globalAlpha = M.e(il, 0.12, 0.35) * (nx ? 1 - M.map(il, out, out + 0.12) : 1);
        M.text(g, it.label, CX, 450, { size: 44, family: IN, weight: 300, color: C.type, align: 'center' });
        g.restore();
        // the counter guide: one segment lights per item
        const gw = 360, x0 = CX - gw / 2;
        for (let i = 0; i < n; i++) {
          g.fillStyle = i <= k ? C.acc : 'rgba(120,135,150,0.35)';
          g.fillRect(x0 + i * (gw / n) + 6, 500, gw / n - 12, i === k ? 3 : 2);
        }
      },

      caption(g, cue, c) {
        // a slab of frosted glass: the live frame blurred into a rounded bar
        const t = c.t, lt = c.lt, out = c.dur - 0.2;
        const a = M.e(lt, 0, 0.3, M.ease.outQuint) * (1 - M.ease.inExpo(M.map(lt, out, out + 0.18)));
        if (a <= 0.01) return;
        let size = 38;
        while (size > 30 && M.measure(g, cue.text, { size, family: IN, weight: 300, tracking: 0.02 }) + 112 > W - 2 * MG) size -= 2;
        const CL = wrapText(g, cue.text, { size, family: IN, weight: 300, tracking: 0.02 }, W - 2 * MG - 112).slice(0, 2);
        const tw = Math.max(...CL.map((l) => M.measure(g, l, { size, family: IN, weight: 300, tracking: 0.02 })));
        const pw = Math.min(W - 2 * MG, tw + 112), ph = 84 + (CL.length - 1) * 46, x = (W - pw) / 2, y = H - MG - ph + (1 - a) * 18;
        g.save(); g.globalAlpha = a;
        g.save(); M.rr(g, x, y, pw, ph, 42); g.clip();
        g.filter = 'blur(18px) brightness(1.25)';
        g.drawImage(g.canvas, x - 40, y - 40, pw + 80, ph + 80, x - 40, y - 40, pw + 80, ph + 80);
        g.filter = 'none';
        g.fillStyle = 'rgba(10,12,15,0.45)'; g.fillRect(x, y, pw, ph);
        g.fillStyle = 'rgba(210,225,240,0.08)'; g.fillRect(x, y, pw, ph);
        g.restore();
        const eg = g.createLinearGradient(x, y, x + pw, y + ph);
        eg.addColorStop(0, 'rgba(255,255,255,0.55)'); eg.addColorStop(0.5, 'rgba(255,255,255,0.12)'); eg.addColorStop(1, 'rgba(255,255,255,0.35)');
        M.rr(g, x + 0.5, y + 0.5, pw - 1, ph - 1, 42); g.strokeStyle = eg; g.lineWidth = 1.2; g.stroke();
        // accent line on top = light
        const al = g.createLinearGradient(x + 44, 0, x + pw - 44, 0);
        al.addColorStop(0, 'rgba(92,214,255,0)'); al.addColorStop(0.3, 'rgba(92,214,255,0.7)'); al.addColorStop(0.7, 'rgba(125,240,226,0.6)'); al.addColorStop(1, 'rgba(125,240,226,0)');
        g.fillStyle = al; g.fillRect(x + 44, y + 1, pw - 88, 1.6);
        CL.forEach((l, i) => M.text(g, l, CX, y + ph / 2 + 13 + (i - (CL.length - 1) / 2) * 46, { size, family: IN, weight: 300, tracking: 0.02, color: '#F3F6F9', align: 'center' }));
        g.restore();
      },

      cta(g, cue, c) {
        const t = c.t, lt = c.lt;
        caps(g, cue.kicker || '', CX, 140, { a: M.e(lt, 0.1, 0.6), size: 24, tracking: 0.32 });
        const size = 116, tr = 0.2, rows = [];
        (cue.text || END).split('|').filter((x) => x.trim()).forEach((ln) => {
          let s = size; while (measureThin(g, ln, s, tr) > 1640 && s > 90) s -= 4;
          if (measureThin(g, ln, s, tr) <= 1640) rows.push([ln, s]);
          else { const f = fitLines(g, ln, 1640, 88, 72, tr); f.lines.forEach((l) => rows.push([l, f.size])); }
        });
        rows.forEach(([ln, s], i) => {
          const y = 270 + i * 130;
          thin(g, ln, CX, y, { size: s, tracking: tr, lt: lt - 0.2 - i * 0.25, stagger: 0.03, fill: glintFill(g, y, gxAt(t), C.white) });
        });
        const lines = rows;
        // the date as a lit light guide (the one accent: light); no date, no guide
        const dy = 270 + lines.length * 130 + 6;
        const da = M.e(lt, 0.9, 1.4) * (cue.date ? 1 : 0);
        g.save(); g.globalAlpha = da;
        const dw = M.text(g, cue.date || '', CX, dy, { size: 34, family: IN, weight: 500, tracking: 0.3, color: C.white, align: 'center' });
        const k = M.e(lt, 1.0, 1.9, M.ease.inOutCubic);
        guide(g, CX - dw / 2 - 20, CX + dw / 2 + 20, dy + 26, lerp(CX - dw / 2, CX + dw / 2 + 30, k), 0.55 + 0.45 * c.beat);
        g.restore();
        if (cue.sub) {
          const parts = cue.sub.split(' · ');
          const l1 = parts.slice(0, 2).join(' · '), l2 = parts.slice(2).join(' · ');
          g.save(); g.globalAlpha = M.e(lt, 1.5, 2.1);
          M.text(g, l1, CX, dy + 86, { size: 30, family: IN, weight: 300, color: C.type, align: 'center' });
          M.text(g, l2, CX, dy + 130, { size: 30, family: IN, weight: 300, color: C.type, align: 'center' });
          g.restore();
        }
      },
    },

    post(g, c) {
      M.vignette(g, W, H, 0.3);
    },
  };
})();
