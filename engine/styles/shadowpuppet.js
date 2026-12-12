/* STYLE: shadowpuppet — Chinese shadow theatre: translucent dyed-hide puppets carved like lace, pressed on a
 * cotton screen and lit from behind by oil lamps.
 * Ported from Lemo-Opuscar "Shadow Puppetry" (MIT, (c) 2026 LemoLab), github.com/lemomo-ai/lemo-opuscar,
 * styles/shadow-puppet. Technique only (no story, figures or shots from the demo film):
 *   image = lampLight x cloth x hideTransmission. The lamp field is painted each frame into a small canvas
 *   (lobe + hotspot per lamp, independent flicker) and stretched over the cloth; the woven cloth is a cached
 *   multiply layer; every carved piece is a pre-baked hide sprite drawn with 'multiply', so holes stay lit and
 *   overlaps darken by themselves. Pieces: hide texture multiplied in and alpha restored ('destination-in'),
 *   cuts with 'destination-out', dark carved outline, thread rivets. Titles, lyrics and facts are dark hide
 *   plaques on rods with the letters cut out, so the words glow with lamplight; a word is cut on its timestamp.
 * Type: Cormorant Garamond 700 caps (cut letters), 600 italic (ink labels); Archivo Narrow 600 (rod labels).
 */
(function () {
  const W = 1920, H = 1080, MG = 96, TAU = Math.PI * 2;
  const SX0 = 128, SX1 = 1792, SY0 = 98, SY1 = 924;          // the cloth inside the lacquer frame
  const SF = 'Cormorant Garamond', NF = 'Archivo Narrow';
  const DYE = {
    madder: '#a3301c', ochre: '#d39a2c', mal: '#2c7a46', jade: '#3a9068', indigo: '#2c4f8a', hide: '#e2bd80',
    hide2: '#c99a5c', ink: '#1a100a', brown: '#5e3218', skin: '#f0d29c', plaque: '#2b140b', band: '#4a170c',
    seal: '#b3261b',
  };
  const TL = window.TIMELINE;
  const CUES = TL.cues.slice().sort((a, b) => a.t0 - b.t0);
  const CAPS = CUES.filter((c) => c.type === 'caption');
  const PDYE_KEYS = ['verse', 'pre', 'chorus', 'call', 'bridge', 'outro'];
  const HERO = M.heroTest;   // was a list of one song's words; emphasis now comes from the timeline (engine/motion.js)
  const bare = (w) => w.toLowerCase().replace(/[^a-z0-9'’]/g, '');
  // structure read from the timeline (was: hard-coded times of one song)
  const ofSec = (s) => CUES.filter((c) => c.type === 'lyric' && (c.section || 'verse') === s);
  const CHORUS0 = (ofSec('chorus')[0] || {}).t0 ?? Infinity;
  const VERSES = ofSec('verse').concat(CUES.filter((c) => c.type === 'lyric' && c.section && !PDYE_KEYS.includes(c.section)));
  const OUTROS = ofSec('outro'), OUT0 = OUTROS.length ? OUTROS[0].t0 : 0, OUTSPAN = OUTROS.length ? Math.max(4, OUTROS[OUTROS.length - 1].t1 - OUT0) : 26;
  const FACTS = CUES.filter((c) => c.type === 'fact'), LASTFACT = FACTS[FACTS.length - 1];
  const CTA = CUES.find((c) => c.type === 'cta');
  const TITLE1 = CUES.find((c) => c.type === 'title' && c.text);
  const NAME = (TL.title && String(TL.title)) || (TITLE1 && TITLE1.text) || (LASTFACT && LASTFACT.big) || '';

  // ---------------- canvas + carving kit ----------------
  function mk(w, h, fn) { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); if (fn) fn(cv.getContext('2d'), cv.width, cv.height); return cv; }
  function smooth(q, pts) {
    const n = pts.length, m = (i) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
    const s = m(0); q.moveTo(s[0], s[1]);
    for (let i = 1; i <= n; i++) { const p = pts[i % n], e = m(i); q.quadraticCurveTo(p[0], p[1], e[0], e[1]); }
    q.closePath();
  }
  function poly(q, pts) { q.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) q.lineTo(pts[i][0], pts[i][1]); q.closePath(); }
  const fill = (g, col, pf, rule = 'nonzero') => { g.beginPath(); pf(g); g.fillStyle = col; g.fill(rule); };
  const cut = (g, pf, rule = 'nonzero') => { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); pf(g); g.fill(rule); g.restore(); };
  const cutLine = (g, w, pf) => { g.save(); g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); pf(g); g.stroke(); g.restore(); };
  const ink = (g, w, pf, col = DYE.ink) => { g.beginPath(); pf(g); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  const within = (g, pf, fn) => { g.save(); g.beginPath(); pf(g); g.clip(); fn(); g.restore(); };
  const rivet = (g, x, y, r = 5) => { fill(g, DYE.ink, (q) => q.arc(x, y, r, 0, TAU)); fill(g, '#ead2a0', (q) => q.arc(x, y, r * 0.45, 0, TAU)); };
  // pattern library (call inside a clip)
  function scales(g, x0, y0, x1, y1, r = 10) {
    cutLine(g, r * 0.32, (q) => { let row = 0; for (let y = y0; y < y1 + r; y += r * 0.95, row++) for (let x = x0 + (row % 2 ? r : 0); x < x1 + r; x += r * 2) { q.moveTo(x + r * Math.cos(0.2 * Math.PI), y + r * Math.sin(0.2 * Math.PI)); q.arc(x, y, r, 0.2 * Math.PI, 0.8 * Math.PI); } });
  }
  function lattice(g, x0, y0, x1, y1, s = 16) {
    cut(g, (q) => { for (let y = y0; y < y1 + s; y += s) for (let x = x0 + ((Math.round((y - y0) / s)) % 2 ? s / 2 : 0); x < x1 + s; x += s) { const d = s * 0.36; q.moveTo(x, y - d); q.lineTo(x + d, y); q.lineTo(x, y + d); q.lineTo(x - d, y); q.closePath(); } });
  }
  const coin = (g, x, y, r) => cut(g, (q) => { q.arc(x, y, r, 0, TAU); q.rect(x - r * 0.4, y - r * 0.4, r * 0.8, r * 0.8); }, 'evenodd');
  function spiral(g, x, y, r, w = 2.4, dir = 1) { cutLine(g, w, (q) => { for (let i = 0; i <= 26; i++) { const a = dir * i / 26 * TAU * 1.15, rr = r * (1 - i / 26 * 0.8); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (i) q.lineTo(px, py); else q.moveTo(px, py); } }); }
  function slits(g, x0, x1, yf, n, gap, w) { cutLine(g, w, (q) => { for (let k = 1; k <= n; k++) { let on = false; for (let x = x0; x <= x1; x += 8) { const br = M.hash(Math.floor(x / 70) + k * 13) < 0.18; if (br) { on = false; continue; } const y = yf(x) + k * gap; if (!on) { q.moveTo(x, y); on = true; } else q.lineTo(x, y); } } }); }

  // hide: mottled, fibrous, hand-dyed (tileable 256 tile, built once with per-pixel work at load)
  const HIDE = mk(256, 256, (x) => {
    const id = x.createImageData(256, 256), d = id.data;
    const h = (a, b) => M.fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
    const vn = (px, py, p) => { const i = Math.floor(px), j = Math.floor(py), fx = px - i, fy = py - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); const w = (a, b) => h(((a % p) + p) % p, ((b % p) + p) % p); return (w(i, j) * (1 - u) + w(i + 1, j) * u) * (1 - v) + (w(i, j + 1) * (1 - u) + w(i + 1, j + 1) * u) * v; };
    for (let y = 0; y < 256; y++) for (let xx = 0; xx < 256; xx++) {
      const f = vn(xx / 32, y / 32, 8) * 0.5 + vn(xx / 16, y / 16, 16) * 0.3 + vn(xx / 4, y / 4, 64) * 0.2;
      const v = (0.74 + 0.3 * f) * (h(xx, y) > 0.986 ? 0.78 : 1), i = (y * 256 + xx) * 4;
      d[i] = Math.min(255, v * 255); d[i + 1] = Math.min(255, v * 247); d[i + 2] = Math.min(255, v * 232); d[i + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    x.globalAlpha = 0.12; x.strokeStyle = '#6a4a2a'; x.lineWidth = 0.9;
    for (let k = 0; k < 420; k++) { const px = h(k, 1) * 256, py = h(k, 2) * 256, a = h(k, 3) * TAU, l = 6 + h(k, 4) * 16; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + 3, py + Math.sin(a) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  });
  // one piece of hide: draw() in piece units with the pivot at the origin; texture multiplied, holes kept
  function piece(x0, y0, x1, y1, draw, seed = 0) {
    const w = x1 - x0, h = y1 - y0, c = mk(w, h), x = c.getContext('2d');
    x.translate(-x0, -y0); x.lineJoin = 'round'; x.lineCap = 'round'; draw(x); x.setTransform(1, 0, 0, 1, 0, 0);
    const m = mk(w, h, (q) => q.drawImage(c, 0, 0));
    const p = x.createPattern(HIDE, 'repeat'); p.setTransform(new DOMMatrix([1, 0, 0, 1, (seed * 137) % 256, (seed * 71) % 256]));
    x.globalCompositeOperation = 'multiply'; x.fillStyle = p; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0);
    return { c, x0, y0, w, h };
  }

  // ---------------- cloth, lamps, stage (cached) ----------------
  const CW = SX1 - SX0, CH = SY1 - SY0;
  const CLOTH = mk(CW, CH, (x, w, h) => {
    const id = x.createImageData(w, h), d = id.data, r = M.rng(77);
    const blot = []; for (let k = 0; k < 9; k++) blot.push([r() * w, r() * h, 140 + r() * 260, (r() - 0.5) * 0.09]);
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
      const wv = Math.sin(xx * 1.9 + Math.sin(y * 0.031) * 2) * Math.sin(y * 1.9 + Math.sin(xx * 0.027) * 2);
      let v = 1 - 0.05 * (wv * 0.5 + 0.5) - 0.035 * M.hash(xx * 0.71 + y * 13.3);
      for (const [bx, by, br, ba] of blot) { const dd = ((xx - bx) ** 2 + (y - by) ** 2) / (br * br); if (dd < 1) v += ba * (1 - dd); }
      const ex = Math.min(xx, w - xx) / 120, ey = Math.min(y, h - y) / 110; v *= 0.62 + 0.38 * M.smooth(M.clamp(Math.min(ex, ey)));
      const i = (y * w + xx) * 4; d[i] = Math.min(255, v * 255); d[i + 1] = Math.min(255, v * 249); d[i + 2] = Math.min(255, v * 236); d[i + 3] = 255;
    }
    x.putImageData(id, 0, 0);
  });
  const LF = mk(240, 135);                       // lamp field, painted per frame at 1/8 res and stretched
  const LAMPS = [[560, 300], [1360, 300], [960, 250], [330, 560], [1590, 560], [960, 640]];
  function lampField(t, lamps) {
    const x = LF.getContext('2d'), k = 240 / CW;
    x.globalCompositeOperation = 'source-over'; x.fillStyle = '#86603c'; x.fillRect(0, 0, 240, 135);
    x.globalCompositeOperation = 'lighter';
    const n = Math.max(1, lamps.reduce((s, l) => s + Math.min(1, l[2]), 0)), ex = 1 / Math.sqrt(n);
    lamps.forEach((l, i) => {
      if (l[2] <= 0.01) return;
      const fl = 1 + 0.04 * M.noise(t * 7 + i * 3.1, 11 + i) + 0.018 * Math.sin(t * 43 + i * 1.7);
      const I = l[2] * fl * (0.55 + 0.45 * ex), px = (l[0] - SX0) * k, py = (l[1] - SY0) * k;
      let gr = x.createRadialGradient(px, py, 0, px, py, 130);
      gr.addColorStop(0, `rgba(255,206,150,${0.62 * I})`); gr.addColorStop(0.5, `rgba(240,170,105,${0.26 * I})`); gr.addColorStop(1, 'rgba(230,150,90,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 240, 135);
      gr = x.createRadialGradient(px, py, 0, px, py, 34);
      gr.addColorStop(0, `rgba(255,236,200,${0.5 * I})`); gr.addColorStop(1, 'rgba(255,220,170,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 240, 135);
    });
    return LF;
  }
  // lacquered stage frame with a carved lintel, pillars and the stage lip; the cloth hole is cut out
  const FRAME = mk(W, H, (x) => {
    x.fillStyle = '#240b06'; x.fillRect(0, 0, W, H);
    const lg = x.createLinearGradient(0, 0, 0, SY0); lg.addColorStop(0, '#1a0805'); lg.addColorStop(1, '#3d120a'); x.fillStyle = lg; x.fillRect(0, 0, W, SY0);
    x.strokeStyle = '#8a6430'; x.lineWidth = 3;
    for (let cx = 60; cx < W; cx += 120) { x.beginPath(); for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU * 1.05, r = 26 * (1 - i / 30 * 0.75); const px = cx + Math.cos(a) * r, py = 48 + Math.sin(a) * r * 0.7; if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke(); }
    x.beginPath(); x.moveTo(0, 14); x.lineTo(W, 14); x.moveTo(0, SY0 - 14); x.lineTo(W, SY0 - 14); x.stroke();
    x.fillStyle = '#6a1a10'; x.fillRect(0, SY0 - 12, W, 12);
    for (const px of [0, SX1]) {
      const gr = x.createLinearGradient(px, 0, px + SX0, 0); gr.addColorStop(0, '#160705'); gr.addColorStop(0.55, '#3e110a'); gr.addColorStop(1, '#1e0906');
      x.fillStyle = gr; x.fillRect(px, SY0, SX0, SY1 - SY0); x.strokeStyle = '#8a6430'; x.lineWidth = 2.5; x.strokeRect(px + 24, SY0 + 40, SX0 - 48, SY1 - SY0 - 80);
    }
    x.fillStyle = '#2a0d08'; x.fillRect(0, SY1, W, H - SY1); x.fillStyle = '#5a170d'; x.fillRect(0, SY1, W, 26);
    x.strokeStyle = '#8a6430'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, SY1 + 26); x.lineTo(W, SY1 + 26); x.stroke();
    x.globalCompositeOperation = 'destination-out'; x.fillRect(SX0, SY0, CW, CH);
  });
  const SPILL = mk(W, H, (x) => {
    const sp = (x0, y0, x1, y1, gx0, gy0, gx1, gy1) => { const gr = x.createLinearGradient(gx0, gy0, gx1, gy1); gr.addColorStop(0, 'rgba(255,170,90,.34)'); gr.addColorStop(1, 'rgba(255,150,70,0)'); x.fillStyle = gr; x.fillRect(x0, y0, x1 - x0, y1 - y0); };
    sp(SX0, SY0 - 70, SX1, SY0, 0, SY0, 0, SY0 - 70); sp(SX0, SY1, SX1, SY1 + 90, 0, SY1, 0, SY1 + 90);
    sp(SX0 - 90, SY0, SX0, SY1, SX0, 0, SX0 - 90, 0); sp(SX1, SY0, SX1 + 90, SY1, SX1, 0, SX1 + 90, 0);
  });
  const BANDS = [[0, 0, W, SY0 + 90], [0, SY1 - 90, W, H - SY1 + 90], [0, SY0 + 90, SX0 + 90, SY1 - SY0 - 180], [SX1 - 90, SY0 + 90, W - SX1 + 90, SY1 - SY0 - 180]];
  const bands = (g, cv) => { for (const [x, y, w, h] of BANDS) g.drawImage(cv, x, y, w, h, x, y, w, h); };
  const HEADS = [[250, 1000, 88, 1], [560, 1030, 104, 0], [900, 1050, 86, 1], [1330, 1020, 100, 0], [1650, 1040, 92, 1]];
  const AUD = HEADS.map(([, , r, bun]) => mk(r * 4 + 40, r * 3.6 + 40, (x, w) => {
    x.filter = 'blur(3px)'; x.fillStyle = '#080404'; const cx = w / 2, cy = r * 1.4 + 20;
    x.beginPath(); x.ellipse(cx, cy, r * 0.78, r, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(cx, cy + r * 1.3, r * 1.85, r * 0.95, 0, 0, TAU); x.fill();
    if (bun) { x.beginPath(); x.arc(cx + r * 0.1, cy - r * 0.95, r * 0.32, 0, TAU); x.fill(); }
  }));
  const BACK = mk(W, H, (x) => {     // backstage: dark wood room
    x.fillStyle = '#140805'; x.fillRect(0, 0, W, H); const r = M.rng(5);
    for (let k = 0; k < 140; k++) { x.strokeStyle = `rgba(${60 + r() * 30},${30 + r() * 14},${16},${0.18 + r() * 0.2})`; x.lineWidth = 1 + r() * 2; const y = r() * H; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 30, W * 0.7, y + (r() - 0.5) * 30, W, y + (r() - 0.5) * 20); x.stroke(); }
    x.fillStyle = '#2a120a'; x.fillRect(0, 846, W, 26); x.fillStyle = '#0c0503'; x.fillRect(0, 872, W, H - 872);
  });

  // ---------------- carved set pieces (baked once) ----------------
  const ol = (g, pf, w = 2.4) => ink(g, w, pf);
  const GROUND = piece(-10, -10, CW + 10, 62, (g) => {
    const band = (q) => q.rect(0, 0, CW, 52);
    fill(g, DYE.brown, band);
    within(g, band, () => { for (let x = 20; x < CW; x += 44) coin(g, x, 26, 13); cutLine(g, 3, (q) => { q.moveTo(0, 6); q.lineTo(CW, 6); q.moveTo(0, 46); q.lineTo(CW, 46); }); });
    ol(g, band);
  }, 3);
  function hill(dye, w, h, seed) {
    const r = M.rng(seed), pts = [[0, h]]; for (let i = 0; i <= 8; i++) { const x = i / 8 * w, y = h - Math.sin(i / 8 * Math.PI) * h * (0.75 + r() * 0.25); pts.push([x, y]); } pts.push([w, h]);
    const ridge = (x) => { const u = x / w; return h - Math.sin(u * Math.PI) * h * 0.86; };
    return piece(-6, -6, w + 6, h + 6, (g) => {
      const pf = (q) => smooth(q, pts.concat([[w, h + 2], [0, h + 2]]));
      fill(g, dye, pf);
      within(g, pf, () => { slits(g, 0, w, ridge, Math.floor(h / 16), 15, 4.2); for (let k = 0; k < 7; k++) coin(g, w * (0.2 + 0.1 * k), h - 22, 8); });
      ol(g, pf, 2.6);
    }, seed);
  }
  const HILLS = [hill(DYE.mal, 620, 250, 3), hill(DYE.jade, 520, 200, 9), hill(DYE.indigo, 700, 280, 12), hill(DYE.ochre, 480, 190, 21)];
  const TREE = piece(-190, -430, 190, 10, (g) => {
    const trunk = (q) => { q.moveTo(-22, 0); q.quadraticCurveTo(-10, -120, -26, -230); q.lineTo(26, -230); q.quadraticCurveTo(8, -120, 24, 0); q.closePath(); };
    fill(g, DYE.brown, trunk); within(g, trunk, () => cutLine(g, 3, (q) => { for (let y = -20; y > -220; y -= 18) { q.moveTo(-10, y); q.lineTo(8, y - 8); } }));
    ol(g, trunk);
    const crown = (q) => { for (const [x, y, r] of [[-90, -260, 95], [0, -320, 110], [95, -265, 90], [-40, -220, 80], [50, -215, 80]]) { q.moveTo(x + r, y); q.arc(x, y, r, 0, TAU); } };
    fill(g, DYE.mal, crown);
    within(g, crown, () => { const r = M.rng(4); cut(g, (q) => { for (let k = 0; k < 120; k++) { const x = -170 + r() * 340, y = -420 + r() * 270, a = r() * TAU, l = 16 + r() * 10; q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.6, y + Math.sin(a + 0.6) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l); q.quadraticCurveTo(x + Math.cos(a - 0.6) * l * 0.6, y + Math.sin(a - 0.6) * l * 0.6, x, y); } }); });
    g.save(); g.beginPath(); crown(g); g.strokeStyle = DYE.ink; g.lineWidth = 2.4; g.stroke(); g.restore();
  }, 5);
  const PAVILION = piece(-200, -330, 200, 6, (g) => {
    const base = (q) => q.rect(-150, -150, 300, 150);
    fill(g, DYE.ochre, base); within(g, base, () => lattice(g, -150, -150, 150, 0, 22)); ol(g, base);
    const posts = (q) => { q.rect(-160, -160, 18, 160); q.rect(142, -160, 18, 160); q.rect(-8, -160, 16, 160); };
    fill(g, DYE.brown, posts); ol(g, posts, 2);
    const roof = (q) => { q.moveTo(-200, -150); q.quadraticCurveTo(-150, -175, -120, -230); q.lineTo(-40, -300); q.lineTo(40, -300); q.lineTo(120, -230); q.quadraticCurveTo(150, -175, 200, -150); q.quadraticCurveTo(0, -185, -200, -150); q.closePath(); };
    fill(g, DYE.indigo, roof); within(g, roof, () => scales(g, -200, -300, 200, -150, 13)); ol(g, roof, 2.6);
    fill(g, DYE.madder, (q) => q.arc(0, -312, 14, 0, TAU)); coin(g, 0, -312, 8);
    for (const x of [-150, 150]) rivet(g, x, -152, 5);
  }, 7);
  function tower(h, dye, seed) {
    const tiers = Math.round(h / 110);
    return piece(-130, -h - 60, 130, 6, (g) => {
      for (let i = 0; i < tiers; i++) {
        const y1 = -i * 110, wv = 82 - i * 9;
        const wall = (q) => q.rect(-wv, y1 - 80, wv * 2, 80);
        fill(g, i % 2 ? DYE.hide2 : dye, wall); within(g, wall, () => lattice(g, -wv, y1 - 80, wv, y1, 17)); ol(g, wall, 2);
        const eave = (q) => { q.moveTo(-wv - 40, y1 - 70); q.quadraticCurveTo(-wv - 10, y1 - 86, -wv + 10, y1 - 112); q.lineTo(wv - 10, y1 - 112); q.quadraticCurveTo(wv + 10, y1 - 86, wv + 40, y1 - 70); q.quadraticCurveTo(0, y1 - 96, -wv - 40, y1 - 70); q.closePath(); };
        fill(g, DYE.ink, eave); within(g, eave, () => scales(g, -wv - 40, y1 - 112, wv + 40, y1 - 70, 9));
      }
      fill(g, DYE.madder, (q) => { q.moveTo(-10, -tiers * 110 + 2); q.lineTo(0, -tiers * 110 - 50); q.lineTo(10, -tiers * 110 + 2); q.closePath(); });
    }, seed);
  }
  const TOWERS = [tower(440, DYE.ochre, 31), tower(330, DYE.madder, 32), tower(550, DYE.jade, 33)];
  const LANTERN = piece(-70, -10, 70, 220, (g) => {
    ink(g, 2, (q) => { q.moveTo(0, -10); q.lineTo(0, 30); });
    const body = (q) => q.ellipse(0, 100, 62, 72, 0, 0, TAU);
    fill(g, DYE.ochre, body); within(g, body, () => { lattice(g, -62, 28, 62, 172, 18); }); ol(g, body);
    fill(g, DYE.madder, (q) => { q.rect(-34, 24, 68, 14); q.rect(-34, 162, 68, 14); }); ol(g, (q) => { q.rect(-34, 24, 68, 14); q.rect(-34, 162, 68, 14); }, 2);
    cutLine(g, 3, (q) => { for (let x = -18; x <= 18; x += 9) { q.moveTo(x, 176); q.lineTo(x * 1.2, 214); } });
    fill(g, DYE.madder, (q) => q.rect(-22, 176, 44, 38)); cutLine(g, 3.5, (q) => { for (let x = -15; x <= 15; x += 7.5) { q.moveTo(x, 182); q.lineTo(x, 212); } });
  }, 11);
  const DRUM = piece(-120, -250, 120, 6, (g) => {
    ink(g, 9, (q) => { q.moveTo(-90, 0); q.lineTo(-60, -110); q.moveTo(90, 0); q.lineTo(60, -110); q.moveTo(-70, -60); q.lineTo(70, -60); }, DYE.brown);
    const body = (q) => { q.moveTo(-95, -230); q.quadraticCurveTo(-118, -170, -95, -105); q.lineTo(95, -105); q.quadraticCurveTo(118, -170, 95, -230); q.closePath(); };
    fill(g, DYE.madder, body); within(g, body, () => { for (const y of [-215, -120]) for (let x = -90; x <= 90; x += 22) coin(g, x, y, 7); scales(g, -110, -200, 110, -135, 12); }); ol(g, body, 2.6);
    fill(g, DYE.hide, (q) => q.ellipse(0, -232, 95, 16, 0, 0, TAU)); ol(g, (q) => q.ellipse(0, -232, 95, 16, 0, 0, TAU), 2);
  }, 13);
  const CLOUD = piece(-170, -70, 170, 70, (g) => {
    const pf = (q) => { for (const [x, y, r] of [[-110, 10, 50], [-40, -20, 62], [40, -10, 58], [110, 15, 48], [0, 30, 48]]) { q.moveTo(x + r, y); q.arc(x, y, r, 0, TAU); } };
    fill(g, DYE.indigo, pf); within(g, pf, () => { spiral(g, -110, 10, 36, 4, 1); spiral(g, -40, -20, 46, 4.4, -1); spiral(g, 40, -10, 42, 4.4, 1); spiral(g, 110, 15, 34, 4, -1); });
    g.save(); g.beginPath(); pf(g); g.strokeStyle = DYE.ink; g.lineWidth = 2.2; g.stroke(); g.restore();
  }, 15);
  function rosette(dye, dye2, seed) {
    return piece(-240, -240, 240, 240, (g) => {
      const n = 14, tongues = (q) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca, f = i % 2 ? 1 : -1; const P = (r, s) => [ca * r + px * s, sa * r + py * s]; const a0 = P(118, -30), a1 = P(170, -34 * f), a2 = P(236, 14 * f), a3 = P(166, 28), a4 = P(118, 30); q.moveTo(...a0); q.quadraticCurveTo(...a1, ...a2); q.quadraticCurveTo(...a3, ...a4); q.closePath(); } };
      fill(g, dye2, tongues); within(g, tongues, () => cutLine(g, 4, (q) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; q.moveTo(Math.cos(a) * 135, Math.sin(a) * 135); q.lineTo(Math.cos(a + (i % 2 ? 0.06 : -0.06)) * 200, Math.sin(a + (i % 2 ? 0.06 : -0.06)) * 200); } }));
      g.save(); g.beginPath(); tongues(g); g.strokeStyle = DYE.ink; g.lineWidth = 2.2; g.stroke(); g.restore();
      const disc = (q) => q.arc(0, 0, 128, 0, TAU);
      fill(g, dye, disc);
      within(g, disc, () => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; coin(g, Math.cos(a) * 100, Math.sin(a) * 100, 14); spiral(g, Math.cos(a + 0.26) * 62, Math.sin(a + 0.26) * 62, 16, 3.2, i % 2 ? 1 : -1); } coin(g, 0, 0, 30); });
      ol(g, disc, 2.6); ol(g, (q) => q.arc(0, 0, 84, 0, TAU), 2); rivet(g, 0, 0, 7);
    }, seed);
  }
  const SUNS = [rosette(DYE.ochre, DYE.madder, 41), rosette(DYE.jade, DYE.indigo, 42)];
  const WAVES = [0, 1].map((k) => piece(-10, -10, CW + 210, 110, (g) => {
    const pf = (q) => { q.moveTo(0, 30); for (let x = 0; x <= CW + 200; x += 100) q.quadraticCurveTo(x + 50, k ? 0 : 10, x + 100, 30); q.lineTo(CW + 200, 100); q.lineTo(0, 100); q.closePath(); };
    fill(g, k ? DYE.indigo : DYE.jade, pf);
    within(g, pf, () => { cutLine(g, 4.2, (q) => { let row = 0; for (let y = 34; y < 110; y += 17, row++) for (let x = (row % 2) * 22; x < CW + 210; x += 44) { q.moveTo(x - 18, y + 6); q.quadraticCurveTo(x, y - 8, x + 18, y + 6); } }); });
    ol(g, pf, 2.4);
  }, 51 + k));
  const BOAT = piece(-230, -70, 230, 30, (g) => {
    const hull = (q) => { q.moveTo(-230, -60); q.quadraticCurveTo(-180, 20, -60, 22); q.lineTo(80, 22); q.quadraticCurveTo(200, 18, 230, -66); q.quadraticCurveTo(0, -30, -230, -60); q.closePath(); };
    fill(g, DYE.madder, hull); within(g, hull, () => { for (let x = -170; x <= 170; x += 34) coin(g, x, -10, 10); }); ol(g, hull, 2.6);
  }, 55);

  // jointed puppet (profile, facing right). Two dye schemes. Pivots: hip (0,0); shoulder (8,-150); neck (14,-176)
  function rig(sch, seed) {
    const [robe, sleeve, collar, hat] = sch;
    const head = piece(-70, -260, 70, 10, (g) => {
      const face = (q) => smooth(q, [[-6, 4], [-34, -40], [-38, -88], [-14, -118], [26, -112], [38, -92], [52, -72], [36, -64], [42, -50], [30, -36], [22, -14]]);
      fill(g, DYE.skin, face);
      cut(g, (q) => smooth(q, [[-2, -18], [-22, -44], [-26, -84], [-8, -104], [22, -100], [30, -84], [40, -70], [26, -62], [32, -50], [20, -32], [14, -18]]));
      ink(g, 4, (q) => { q.moveTo(8, -84); q.quadraticCurveTo(20, -90, 32, -82); });
      ink(g, 3.5, (q) => { q.moveTo(12, -74); q.quadraticCurveTo(22, -78, 30, -72); q.quadraticCurveTo(22, -70, 12, -74); });
      ink(g, 3, (q) => { q.moveTo(26, -52); q.lineTo(36, -52); });
      g.save(); g.beginPath(); face(g); g.strokeStyle = DYE.ink; g.lineWidth = 2.6; g.stroke(); g.restore();
      fill(g, DYE.ink, (q) => smooth(q, [[-34, -40], [-52, -70], [-44, -110], [-14, -118], [-26, -90], [-22, -54]]));
      const crown = (q) => { q.moveTo(-46, -108); q.lineTo(-40, -170); q.quadraticCurveTo(0, -200, 34, -168); q.lineTo(30, -110); q.quadraticCurveTo(-8, -122, -46, -108); q.closePath(); };
      fill(g, hat, crown); within(g, crown, () => { lattice(g, -46, -200, 36, -110, 14); }); ol(g, crown, 2.4);
      fill(g, DYE.ochre, (q) => q.arc(-2, -186, 14, 0, TAU)); coin(g, -2, -186, 8);
      const plume = (q) => { q.moveTo(-30, -160); q.bezierCurveTo(-60, -230, -40, -260, 10, -255); q.bezierCurveTo(-26, -240, -36, -210, -18, -164); q.closePath(); };
      fill(g, DYE.madder, plume); cutLine(g, 2.6, (q) => { for (let k = 0; k < 7; k++) { const u = k / 7; q.moveTo(-36 + u * 6, -175 - u * 70); q.lineTo(-22 + u * 14, -185 - u * 66); } }); ol(g, plume, 2);
      rivet(g, 0, 0, 5);
    }, seed);
    const torso = piece(-80, -200, 80, 110, (g) => {
      const pf = (q) => poly(q, [[-30, -178], [36, -178], [52, -120], [40, -40], [66, 100], [-62, 100], [-42, -40], [-46, -120]]);
      fill(g, robe, pf); within(g, pf, () => { scales(g, -66, -110, 70, -46, 10); lattice(g, -66, -10, 70, 100, 18); }); ol(g, pf, 2.6);
      const belt = (q) => q.rect(-46, -46, 90, 26); fill(g, DYE.ochre, belt); within(g, belt, () => { for (let x = -36; x < 44; x += 18) coin(g, x, -33, 8); }); ol(g, belt, 2);
      const col = (q) => smooth(q, [[-40, -186], [40, -186], [58, -150], [10, -128], [-50, -150]]);
      fill(g, collar, col); within(g, col, () => { spiral(g, -20, -160, 16, 3, 1); spiral(g, 24, -160, 16, 3, -1); }); ol(g, col, 2.2);
      rivet(g, 8, -150, 5); rivet(g, 0, 54, 4.5);
    }, seed + 1);
    const arm = (prop) => piece(-50, -20, 110, 230, (g) => {
      const pf = (q) => smooth(q, [[-20, -8], [20, -8], [26, 80], [40, 150], [16, 168], [-24, 150], [-16, 80]]);
      fill(g, sleeve, pf); within(g, pf, () => lattice(g, -30, 0, 40, 170, 15)); ol(g, pf, 2.4);
      fill(g, DYE.ink, (q) => q.rect(-24, 136, 62, 14));
      fill(g, DYE.skin, (q) => q.ellipse(8, 182, 15, 19, 0, 0, TAU)); ol(g, (q) => q.ellipse(8, 182, 15, 19, 0, 0, TAU), 2);
      if (prop === 'stick') { ink(g, 7, (q) => { q.moveTo(4, 186); q.lineTo(96, 150); }, DYE.brown); fill(g, DYE.madder, (q) => q.arc(98, 149, 12, 0, TAU)); ol(g, (q) => q.arc(98, 149, 12, 0, TAU), 2); }
      if (prop === 'staff') { ink(g, 6, (q) => { q.moveTo(8, 60); q.lineTo(8, 226); }, DYE.brown); }
      rivet(g, 0, 0, 5);
    }, seed + 2);
    const leg = piece(-30, -10, 60, 160, (g) => {
      const pf = (q) => poly(q, [[-18, 0], [18, 0], [16, 110], [-14, 110]]);
      fill(g, DYE.hide2, pf); within(g, pf, () => slits(g, -20, 20, () => 0, 6, 16, 3)); ol(g, pf, 2.2);
      fill(g, DYE.ink, (q) => smooth(q, [[-16, 104], [18, 104], [24, 130], [52, 140], [46, 152], [-16, 152]]));
      rivet(g, 0, 0, 4.5);
    }, seed + 3);
    return { head, torso, armS: arm('stick'), armF: arm('none'), armT: arm('staff'), leg };
  }
  const RIGS = [rig([DYE.madder, DYE.indigo, DYE.mal, DYE.ink], 61), rig([DYE.indigo, DYE.ochre, DYE.madder, DYE.mal], 71), rig([DYE.mal, DYE.madder, DYE.ochre, DYE.indigo], 81)];

  // ---------------- drawing on the cloth ----------------
  function draw(g, P, x, y, o = {}) {
    const sc = o.sc ?? 1, a = o.a ?? 1; if (a <= 0.01) return;
    g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = a;
    if (o.blur > 0.6) g.filter = `blur(${o.blur.toFixed(1)}px)`;
    g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(sc * (o.flip ? -1 : 1), sc * (o.sy ?? 1));
    g.drawImage(P.c, P.x0, P.y0, P.w, P.h); g.restore();
  }
  // press on (large and blurred, snaps sharp) / lift off (grows, blurs, fades) — exit ~60% of entry
  function press(t, tin, tout, k = 1, din = 0.45, dout = 0.27) {
    const ui = M.clamp((t - tin) / din), uo = tout == null ? 0 : M.clamp((t - tout) / dout);
    const ei = M.ease.outQuint(ui);
    return { sc: 1 + 0.22 * k * (1 - ei) + 0.12 * k * uo, blur: 12 * k * (1 - ei) + 9 * k * uo, a: M.clamp(ui * 3.5) * (1 - M.ease.inOutSine(uo)), on: ui > 0 && uo < 1 };
  }
  const trem = (t, seed, amp = 2.5) => [M.noise(t * 1.3, seed) * amp, M.noise(t * 1.1, seed + 5) * amp * 0.7, M.noise(t * 0.9, seed + 9) * 0.02];
  function rod(g, x0, y0, x1, y1, a = 1) {
    g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = a * 0.5; g.strokeStyle = '#6d5a48'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.globalAlpha = a * 0.75; g.strokeStyle = '#4a3a2c'; g.lineWidth = 2.2; g.stroke(); g.restore();
  }
  // puppet: pose {lean, aF, aB, lF, lB, head, prop}
  function puppet(g, R, x, y, s, t, seed, pose = {}, o = {}) {
    const [tx, ty, tr] = trem(t, seed, 2.6);
    const flip = o.flip ? -1 : 1, a = o.a ?? 1, blur = o.blur || 0, sc = s * (o.sc ?? 1);
    const lean = (pose.lean || 0) + tr;
    const at = (lx, ly, ang = lean) => { const c = Math.cos(ang), sn = Math.sin(ang); return [x + tx + flip * (lx * c - ly * sn) * sc, y + ty + (lx * sn + ly * c) * sc]; };
    const part = (P, lx, ly, rot) => { const [px, py] = at(lx, ly); draw(g, P, px, py, { sc, rot: flip * (lean + rot), flip: o.flip, a, blur }); };
    const armP = pose.prop === 'stick' ? R.armS : pose.prop === 'staff' ? R.armT : R.armF;
    part(R.armF, 8, -150, pose.aB ?? 0.25);
    part(R.leg, -8, 60, pose.lB ?? 0.08); part(R.leg, 10, 60, pose.lF ?? -0.08);
    part(R.torso, 0, 0, 0);
    part(R.head, 14, -176, pose.head ?? 0);
    part(armP, 8, -150, pose.aF ?? -0.3);
    // rods: neck and hand, soft grey lines leaving the bottom of the cloth
    const [nx, ny] = at(14, -150), hA = lean + (pose.aF ?? -0.3), [sx, sy] = at(8, -150);
    const hx = sx + flip * (-Math.sin(hA) * 182) * sc, hy = sy + Math.cos(hA) * 182 * sc;
    rod(g, nx, ny, nx - flip * 60, SY1 + 40, a); rod(g, hx, hy, hx + flip * 120, SY1 + 40, a * 0.9);
  }
  function lampsFor(c) {
    const cue = c.cue, t = c.t, sec = cue && cue.section;
    const L = (n, base = 1) => LAMPS.map((p, i) => [p[0], p[1], i < n ? base : 0]);
    if (!cue) return L(2);
    if (cue.type === 'lyric' && sec === 'pre') {      // the lamp count is the dial: one more lamp per downbeat
      const d0 = M.lastOf(M.A.downbeats, cue.t0), dn = M.lastOf(M.A.downbeats, t) - d0;
      return LAMPS.map((p, i) => { const on = i < 2 ? -9 : M.A.downbeats[d0 + (i - 1)] ?? 999; const dt = t - on; return [p[0], p[1], i < 2 + dn ? (dt < 0 ? 1 : 1 + 0.7 * Math.exp(-dt * 7) * Math.cos(dt * 18)) : 0]; });
    }
    if (cue.type === 'lyric' && sec === 'chorus') return L(6, 1.05 + 0.12 * c.down);
    if (cue.type === 'lyric' && sec === 'call') return [[960, 480, 1.4 + 0.3 * c.beat]];
    if (cue.type === 'lyric' && sec === 'outro') { const u = M.clamp((t - OUT0) / OUTSPAN); return [[400 + u * 1100, 280, 1.1], [1360, 300, 1], [960, 250, 1], [560, 560, 0.8]]; }
    if (cue.type === 'cta') return L(5, 1);
    if (cue.type === 'facts') return L(4, 1);
    if (cue.type === 'fact') return [[960, 330, 1.2], [420, 520, 0.8], [1500, 520, 0.8]];
    return L(cue.type === 'title' ? 2 : 3);
  }
  function cam(c) {
    const cue = c.cue; let z = 1, px = 0;
    if (cue && cue.type === 'lyric' && cue.section === 'chorus') {
      z = 1 + 0.11 * M.sp(c.t - cue.t0, 'heavy') + 0.03 * c.down;    // push through the frame; crash zoom on downbeats
    }
    if (cue && cue.type === 'cta') z = 1 + 0.06 * (1 - M.sp(c.lt, 'camera'));
    return { z, px };
  }
  function applyCam(g, k) { g.translate(W / 2, H / 2); g.scale(k.z, k.z); g.translate(-W / 2 + k.px, -H / 2); }

  // ---------------- plaques: dark hide with letters cut out (baked lazily, small LRU) ----------------
  const PLQ = new Map();
  function lru(key, make) { if (PLQ.has(key)) { const v = PLQ.get(key); PLQ.delete(key); PLQ.set(key, v); return v; } const v = make(); PLQ.set(key, v); if (PLQ.size > 14) PLQ.delete(PLQ.keys().next().value); return v; }
  function plaqueBase(g, w, h, dye) {
    const outer = (q) => { const r = 22; q.moveTo(-w / 2 + r, -h / 2); q.lineTo(w / 2 - r, -h / 2); q.quadraticCurveTo(w / 2 + 12, -h / 2 - 12, w / 2, -h / 2 + r); q.lineTo(w / 2, h / 2 - r); q.quadraticCurveTo(w / 2 + 12, h / 2 + 12, w / 2 - r, h / 2); q.lineTo(-w / 2 + r, h / 2); q.quadraticCurveTo(-w / 2 - 12, h / 2 + 12, -w / 2, h / 2 - r); q.lineTo(-w / 2, -h / 2 + r); q.quadraticCurveTo(-w / 2 - 12, -h / 2 - 12, -w / 2 + r, -h / 2); q.closePath(); };
    const B = 24;
    fill(g, dye, outer);
    const band = (q) => { outer(q); q.rect(-w / 2 + B, -h / 2 + B, w - 2 * B, h - 2 * B); };
    g.save(); g.beginPath(); band(g); g.fillStyle = DYE.band; g.fill('evenodd'); g.restore();
    g.save(); g.beginPath(); band(g); g.clip('evenodd');
    for (let x = -w / 2 + 30; x < w / 2 - 20; x += 26) { coin(g, x, -h / 2 + B / 2, 7); coin(g, x, h / 2 - B / 2, 7); }
    for (let y = -h / 2 + 40; y < h / 2 - 30; y += 26) { coin(g, -w / 2 + B / 2, y, 7); coin(g, w / 2 - B / 2, y, 7); }
    g.restore();
    for (const [x, y] of [[-w / 2 + 12, -h / 2 + 12], [w / 2 - 12, -h / 2 + 12], [-w / 2 + 12, h / 2 - 12], [w / 2 - 12, h / 2 - 12]]) { fill(g, DYE.mal, (q) => q.arc(x, y, 19, 0, TAU)); spiral(g, x, y, 12, 2.6, 1); ink(g, 2, (q) => q.arc(x, y, 19, 0, TAU)); }
    ink(g, 2.6, outer); ink(g, 1.8, (q) => q.rect(-w / 2 + B, -h / 2 + B, w - 2 * B, h - 2 * B));
  }
  // rows: [{text, size, weight, style, y, track, gel}] ; returns {cut, w, h}
  function plaque(key, w, h, rows, dye = DYE.plaque) {
    return lru(key, () => ({ w, h, cut: piece(-w / 2 - 16, -h / 2 - 16, w / 2 + 16, h / 2 + 16, (g) => {
      plaqueBase(g, w, h, dye);
      for (const r of rows) {
        g.save(); g.font = M.font(r.size, SF, r.weight || 700, r.style || 'normal'); g.letterSpacing = (r.track || 0) * r.size + 'px'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fillText(r.text, r.x || 0, r.y); g.restore();
        if (r.gel) { g.save(); g.globalCompositeOperation = 'destination-over'; g.fillStyle = r.gel; g.fillRect(-w / 2 + 24, r.y - r.size * 0.8, w - 48, r.size); g.restore(); }
      }
    }, 90 + (key.length % 7)) }));
  }
  // a lyric line plaque: two bakes (scored, all-cut); each word is revealed by clipping on its timestamp
  const PDYE = { verse: '#2b140b', pre: '#151c30', chorus: '#3a0e07', call: '#2b140b', bridge: '#2b140b', outro: '#10291a' };
  const LAY = {};
  function lineLay(g, line, maxW, sizes, maxRows = 2) {
    const key = line.text + '|' + maxW + sizes[0];
    if (LAY[key]) return LAY[key];
    const toks = line.words.map((w) => ({ ...w, w: w.w.toUpperCase() }));
    let L, s;
    // the tuned sizes on two rows first; long lines then step down to three/four rows, never below 72px
    const tries = sizes.map((z) => [z, maxRows]).concat([[104, 3], [96, 3], [88, 3], [84, 4], [78, 4], [72, 4], [72, 6]]);
    for (const [z, mr] of tries) { s = z; L = M.layoutWords(g, toks, { size: s, family: SF, weight: 700, tracking: 0.03, maxW, lineH: 1.04, align: 'center' }); const wd = Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x)); if (L.rows <= mr && wd <= maxW) break; }
    const wd = Math.max(...L.map((w) => w.x + w.width)) - Math.min(...L.map((w) => w.x));
    const lh = s * 1.04, pw = 2 * Math.round(Math.max(560, wd + 190) / 2), ph = 2 * Math.round((L.rows * lh + 120 - s * 0.32) / 2);
    const y0 = -ph / 2 + 60 + s * 0.68;
    const sp = M.measure(g, ' ', { size: s, family: SF, weight: 700, tracking: 0.03 });
    L.forEach((w) => { w.by = y0 + w.row * lh; w.hero = HERO.test(bare(w.w)); });
    return (LAY[key] = { L, s, pw, ph, lh, sp });
  }
  function linePlaques(T, key, dye = DYE.plaque) {
    const mkp = (cutAll) => lru(key + (cutAll ? '#c' : '#s'), () => piece(-T.pw / 2 - 16, -T.ph / 2 - 16, T.pw / 2 + 16, T.ph / 2 + 16, (g) => {
      plaqueBase(g, T.pw, T.ph, dye);
      g.save(); g.font = M.font(T.s, SF, 700); g.letterSpacing = 0.03 * T.s + 'px'; g.textAlign = 'left';
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.strokeStyle = '#000';
      for (const w of T.L) { if (cutAll) g.fillText(w.w, w.x, w.by); else { g.globalAlpha = 0.16; g.fillText(w.w, w.x, w.by); g.globalAlpha = 0.5; g.lineWidth = 1.6; g.strokeText(w.w, w.x, w.by); g.globalAlpha = 1; } }
      g.restore();
      if (cutAll) { g.save(); g.globalCompositeOperation = 'destination-over'; for (const w of T.L) { g.fillStyle = w.hero ? '#e6a640' : '#fff6e6'; g.fillRect(w.x - 4, w.by - T.s * 0.8, w.width + 8, T.s * 1.0); } g.restore(); }
    }, 97));
    return [mkp(false), mkp(true)];
  }
  // the lit cloth with nothing on it, restored inside a plaque so props behind never show through its cut letters
  function clothPatch(g, c, cx, cy, w, h, sc, a) {
    if (a <= 0.01) return;
    const back = c.cue && c.cue.type === 'lyric' && c.cue.section === 'bridge';
    g.save(); g.globalAlpha = Math.min(1, a * 1.6);
    g.beginPath(); g.rect(cx - w * sc / 2, cy - h * sc / 2, w * sc, h * sc); g.clip();
    if (back) { g.drawImage(LF, BX0, BY0, BX1 - BX0, BY1 - BY0); g.globalCompositeOperation = 'multiply'; g.drawImage(CLOTH, BX0, BY0, BX1 - BX0, BY1 - BY0); }
    else { applyCam(g, cam(c)); g.drawImage(LF, SX0, SY0, CW, CH); g.globalCompositeOperation = 'multiply'; g.drawImage(CLOTH, SX0, SY0); }
    g.restore();
  }
  function drawLine(g, T, key, cx, cy, t, pr, dye, c) {
    const [S, C] = linePlaques(T, key + dye, dye);
    if (c) clothPatch(g, c, cx, cy, T.pw - 40, T.ph - 40, pr.sc, pr.a);
    const sung = T.L.filter((w) => t >= w.s - 0.06);
    g.save(); g.translate(cx, cy); g.scale(pr.sc, pr.sc); g.translate(-cx, -cy);
    if (pr.blur > 0.6) draw(g, sung.length === T.L.length ? C : S, cx, cy, { blur: pr.blur, a: pr.a });
    else {
      // words are sung left to right, so each row's cut part is a prefix: draw source strips, no clip
      const ox = Math.round(cx + S.x0), oy = Math.round(cy + S.y0), cw = S.c.width, ch = S.c.height;
      g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = pr.a;
      const ry = (r) => Math.round(16 + 28 + r * T.lh);
      const blit = (cv, x, y, w, h) => { if (w > 0 && h > 0) g.drawImage(cv, x, y, w, h, ox + x, oy + y, w, h); };
      const rows = T.L.reduce((m, w) => Math.max(m, w.row), 0) + 1;
      blit(S.c, 0, 0, cw, ry(0)); blit(S.c, 0, ry(rows), cw, ch - ry(rows));
      for (let r = 0; r < rows; r++) {
        const sr = sung.filter((w) => w.row === r), last = sr[sr.length - 1];
        const split = last ? Math.round(last.x + last.width + T.sp / 2 - S.x0) : 0;
        blit(C.c, 0, ry(r), split, ry(r + 1) - ry(r)); blit(S.c, split, ry(r), cw - split, ry(r + 1) - ry(r));
      }
      g.restore();
    }
    // the freshly cut word flares with lamplight
    for (const w of sung) { const k = (t - w.s + 0.06) / 0.3; if (k >= 1 || pr.a < 0.5) continue; g.save(); g.globalCompositeOperation = 'lighter'; M.text(g, w.w, cx + w.x, cy + w.by, { size: T.s, family: SF, weight: 700, tracking: 0.03, color: `rgba(255,190,110,${(0.55 * (1 - k)).toFixed(3)})` }); g.restore(); }
    g.restore();
    rod(g, cx - T.pw * 0.36, cy + T.ph / 2 - 6, cx - T.pw * 0.44, SY1 + 40, pr.a); rod(g, cx + T.pw * 0.36, cy + T.ph / 2 - 6, cx + T.pw * 0.44, SY1 + 40, pr.a);
  }
  function inkText(g, str, x, y, o) { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = o.a ?? 1; M.text(g, str, x, y, { color: '#24130a', ...o }); g.restore(); }
  function drawPlaque(g, P, cx, cy, pr, rods = true) {
    g.save(); g.translate(cx, cy); g.scale(pr.sc, pr.sc); g.translate(-cx, -cy); draw(g, P.cut, cx, cy, { a: pr.a, blur: pr.blur }); g.restore();
    if (rods === 'hang') { for (const sx of [-0.4, 0.4]) { const x = cx + P.w * sx * pr.sc; ink(g, 2, (q) => { q.moveTo(x, SY0); q.lineTo(x, cy - P.h / 2 * pr.sc + 4); }, `rgba(40,24,14,${(0.6 * pr.a).toFixed(3)})`); } }
    else if (rods) { rod(g, cx - P.w * 0.36, cy + P.h / 2 - 6, cx - P.w * 0.46, SY1 + 40, pr.a); rod(g, cx + P.w * 0.36, cy + P.h / 2 - 6, cx + P.w * 0.46, SY1 + 40, pr.a); }
  }

  // ---------------- scenery per moment ----------------
  const ground = (g) => draw(g, GROUND, SX0, SY1 - 70);
  function lanternRow(g, t, n, x0, x1, y, seed, tin = -9) {
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * (n === 1 ? 0.5 : i / (n - 1));
      const bt = M.lastOf(M.A.beats, t), lastB = M.A.beats[bt] ?? 0, dt = t - lastB;
      const sw = 0.07 * Math.exp(-dt * 3) * Math.cos(dt * 9 + i) * ((bt + i) % 2 ? 1 : -1) + 0.012 * M.noise(t * 0.7, seed + i);
      const pr = press(t, tin + i * 0.12, null, 0.6);
      ink(g, 2, (q) => { q.moveTo(x, SY0); q.lineTo(x, y); }, 'rgba(40,24,14,0.6)');
      draw(g, LANTERN, x, y, { rot: sw, sc: pr.sc * 0.9, a: pr.a, blur: pr.blur });
    }
  }
  function drummer(g, R, x, t, seed, flip, s = 0.78, o = {}) {
    const bt = M.lastOf(M.A.beats, t), dt = t - (M.A.beats[bt] ?? 0);
    const strike = Math.exp(-dt * 9) * 0.9, up = M.clamp(dt / 0.25);
    const aF = -1.55 + 0.75 * strike * (bt % 2 ? 1 : 0.7) - 0.25 * up;
    draw(g, DRUM, x + (flip ? -1 : 1) * 175 * s, SY1 - 72, { sc: s, a: o.a, blur: o.blur });
    puppet(g, R, x, SY1 - 72 - 200 * s, s, t, seed, { aF, aB: 0.35, lean: -0.05 + 0.04 * strike, prop: 'stick', head: 0.05 * strike }, { flip, a: o.a, blur: o.blur, sc: o.sc });
  }
  function walker(g, R, x, t, seed, flip, s = 0.78, o = {}) {
    const ph = t * 2.2 + seed, sw = Math.sin(ph * Math.PI) * 0.22;
    const bob = Math.abs(Math.sin(ph * Math.PI)) * 6;
    puppet(g, R, x, SY1 - 72 - 200 * s - bob, s, t, seed, { lF: sw, lB: -sw, aF: -0.35 - sw * 0.5, aB: 0.3 + sw * 0.5, lean: o.lean ?? 0.04, prop: o.prop }, { flip, a: o.a, blur: o.blur, sc: o.sc });
  }
  // lyric line windows: a line holds at least to its own t1 (or its cue's end) before lifting off; the next line
  // takes over only after that, with a quick press (sharp within ~0.15 s) when the hand-off is tight
  const SCHED = new WeakMap();
  function lineSched(cue) {
    if (SCHED.has(cue)) return SCHED.get(cue);
    const L = cue.lines, out = [];
    L.forEach((line, i) => {
      const next = L[i + 1], end = cue.t1 - 0.12;
      let tout = Math.min(line.t1 + 0.2, next ? next.t0 - 0.62 : cue.t1 - 0.28), dout = 0.27;
      const hold = Math.min(line.t1, end - 0.14);
      if (tout < hold) { tout = hold; dout = 0.14; }
      let tin = line.t0 - 0.35, din = 0.45;
      const prev = out[i - 1];
      if (prev && tin < prev.tout + 0.05) { tin = Math.min(prev.tout + 0.05, line.t0 + 0.05); din = 0.15; }
      out.push({ tin, tout, din, dout });
    });
    SCHED.set(cue, out); return out;
  }
  function lineIdx(cue, t) { let k = 0; cue.lines.forEach((l, i) => { if (l.t0 - 0.35 <= t) k = i; }); return k; }
  // verse set: fixed hills, one swap slot changes per line (piece swap on a rod)
  function slot(g, kind, t, tin, tout, seed) {
    const pr = press(t, tin + 0.15, tout, 0.7), o = { a: pr.a, blur: pr.blur, sc: pr.sc };
    switch (kind) {
      case 'tree': draw(g, TREE, 400, SY1 - 64, { ...o, sc: 0.82 * pr.sc, rot: 0.01 * M.noise(t, seed) }); walker(g, RIGS[1], 1500, t, seed, true, 0.6, o); break;
      case 'drum': drummer(g, RIGS[0], 480, t, seed, false, 0.64, o); draw(g, PAVILION, 1480, SY1 - 64, o); break;
      case 'towers': {
        const bt = M.lastOf(M.A.beats, t), dt = t - (M.A.beats[bt] ?? 0), shake = Math.exp(-dt * 6) * Math.sin(dt * 40) * 0.03;
        [[330, 0], [560, 1], [1420, 0], [1640, 1]].forEach(([x, k], i) => draw(g, TOWERS[k], x, SY1 - 64, { ...o, sc: 0.8 * pr.sc, rot: shake * (i % 2 ? 1 : -1) + 0.01 * M.noise(t * 2, i) }));
        draw(g, CLOUD, 980, 700, { ...o, sc: 0.8 * pr.sc }); break;
      }
      case 'tape': {     // strip lift-off: a carved band lifts away and reveals a lit town
        const u = M.e(t, tin + 0.6, tin + 2.2, M.ease.inOutCubic);
        draw(g, PAVILION, 560, SY1 - 64, o); draw(g, TOWERS[1], 1350, SY1 - 64, o);
        draw(g, WAVES[0], SX0 - 100, SY1 - 210 - u * 520, { a: pr.a * (1 - u * 0.6), blur: pr.blur + u * 6 }); break;
      }
      case 'river': draw(g, WAVES[1], SX0 - 120 + ((t * 30) % 100), SY1 - 130, o); draw(g, BOAT, 960, SY1 - 150, { ...o, rot: 0.03 * M.noise(t, 3) }); walker(g, RIGS[2], 900, t, seed, false, 0.6, { ...o, prop: 'staff' }); break;
      case 'lantern': lanternRow(g, t, 3, 420, 1500, 560, seed, tin + 0.15); break;
    }
  }
  // title plaque layout (shared with the scenery, which keeps its pieces clear of a low subtitle)
  const TLAY = new WeakMap();
  function titleLay(g, cue) {
    if (TLAY.has(cue)) return TLAY.get(cue);
    const first = cue.t0 < 0.05, text = String(cue.text || NAME).toUpperCase(), words = text.split(' ');
    const TF = { family: SF, weight: 700, tracking: 0.06 };
    let rows = words.length <= 2 ? [text] : [words.slice(0, 2).join(' '), words.slice(2).join(' ')];
    let size = Math.min(first ? 190 : 150, ...rows.map((r) => M.fit(g, r, 1240, TF, 110, 200) * 0.94));
    if (rows.some((r) => M.measure(g, r, { ...TF, size }) > 1300)) {     // long title: wrap to up to four rows, 76px floor
      for (size = 120; size >= 76; size -= 8) { rows = M.wrap(g, text, 1300, { ...TF, size }); if (rows.length <= (size > 100 ? 3 : 4) && rows.every((r) => M.measure(g, r, { ...TF, size }) <= 1300)) break; }
      size = Math.max(76, size);
    }
    const lh = size * 1.02, pw = Math.max(...rows.map((r) => M.measure(g, r, { size, ...TF }))) + 200, ph = rows.length * lh + 120 - size * 0.3;
    const so = { size: 54, family: SF, weight: 700, style: 'italic' }, sl = cue.sub ? M.wrap(g, cue.sub, 1400, so).slice(0, 3) : [];
    const subW = sl.length ? Math.max(...sl.map((l) => M.measure(g, l, so))) : 0, subBot = sl.length ? 420 + ph / 2 + 78 + (sl.length - 1) * 62 + 16 : 0;
    const r = { rows, size, lh, pw, ph, sl, subW, low: subBot > 720 };
    TLAY.set(cue, r); return r;
  }
  function scenery(g, c) {
    const cue = c.cue, t = c.t;
    if (!cue) {                       // before the first cue / in a gap: the opening tableau, never a bare cloth
      draw(g, HILLS[0], SX0 + 20, SY1 - 210, { sc: 0.7 }); draw(g, HILLS[3], SX1 - 360, SY1 - 168, { sc: 0.7 }); ground(g);
      lanternRow(g, t, 2, 330, 1590, 160, 3); draw(g, TREE, 330, SY1 - 64); walker(g, RIGS[0], 1500, t, 4, true, 0.6, { prop: 'staff' });
      return;
    }
    let sec = cue.section || 'verse'; if (!PDYE_KEYS.includes(sec)) sec = 'verse';
    if (cue.type === 'title' && titleLay(g, cue).low) {   // a subtitle sitting low: low hills and the figures out at the wings
      draw(g, HILLS[0], SX0 + 10, SY1 - 134, { sc: 0.3 }); draw(g, HILLS[3], SX1 - 160, SY1 - 120, { sc: 0.3 }); ground(g);
      lanternRow(g, t, 2, 220, 1700, 140, 3);
      if (cue.t0 > 1) walker(g, RIGS[0], 1700, t, 4, true, 0.5, { prop: 'staff' });
      else draw(g, TREE, 210, SY1 - 64, { sc: 0.55 });
      return;
    }
    if (cue.type === 'title') {
      draw(g, HILLS[0], SX0 + 20, SY1 - 210, { sc: 0.7 }); draw(g, HILLS[3], SX1 - 360, SY1 - 168, { sc: 0.7 }); ground(g);
      const kw = cue.kicker ? M.measure(g, cue.kicker.toUpperCase(), { size: 36, family: NF, weight: 600, tracking: 0.24 }) : 0;
      if (kw / 2 + 90 > 630) lanternRow(g, t, 2, 205, 1715, 160, 3); else lanternRow(g, t, 2, 330, 1590, 160, 3);   // a long kicker: lanterns out to the wings
      if (cue.t0 > 1) walker(g, RIGS[0], 1500 - 40 * c.lt, t, 4, true, 0.6, { prop: 'staff' });
      else draw(g, TREE, 330, SY1 - 64);
      return;
    }
    if (cue.type === 'fact') {
      const n = Math.round(cue.t0);
      const tall = !!cue.note && !!cue.label && M.wrap(g, cue.label, 1100, { size: 60, family: SF, weight: 700, style: 'italic' }).length > 1;
      if (tall) { draw(g, HILLS[n % 4], n % 2 ? SX0 + 20 : SX1 - 400, SY1 - 190, { sc: 0.6 }); ground(g); draw(g, TREE, n % 2 ? 1620 : 300, SY1 - 64, { sc: 0.6 }); return; }   // three rows of ink: keep the pieces low and out at the edges
      draw(g, HILLS[n % 4], n % 2 ? SX0 + 20 : SX1 - 640, SY1 - 300); ground(g);
      if (n % 3 === 0) drummer(g, RIGS[n % 3], 1560, t, n, true, 0.62); else if (n % 3 === 1) draw(g, PAVILION, 1560, SY1 - 64, { sc: 0.8 }); else draw(g, TREE, 330, SY1 - 64, { sc: 0.85 });
      return;
    }
    if (cue.type === 'facts') { ground(g); if (cue.kicker) { lanternRow(g, t, 2, 300, 630, 120, 8); lanternRow(g, t, 2, 1290, 1620, 120, 11); } else lanternRow(g, t, 5, 300, 1620, 120, 8); return; }
    if (cue.type === 'cta') {
      draw(g, HILLS[1], SX0 + 10, SY1 - 150, { sc: 0.5 }); draw(g, HILLS[3], SX1 - 250, SY1 - 130, { sc: 0.5 }); ground(g);
      const bow = M.e(c.lt, 1.2, 2.2, M.ease.inOutCubic) * 0.25 - M.e(c.lt, 3, 3.8, M.ease.inOutCubic) * 0.25;
      puppet(g, RIGS[0], 290, SY1 - 72 - 134, 0.67, t, 1, { lean: bow, aF: -0.9, prop: 'staff' });
      puppet(g, RIGS[1], 1630, SY1 - 72 - 134, 0.67, t, 2, { lean: bow, aF: -0.9, prop: 'staff' }, { flip: true });
      return;
    }
    if (cue.type !== 'lyric') { ground(g); return; }
    const li = lineIdx(cue, t), line = cue.lines[li], tin = line.t0 - 0.35, next = cue.lines[li + 1];
    const tout = next ? next.t0 - 0.62 : cue.t1 - 0.3;
    const vi = Math.max(0, VERSES.indexOf(cue)), late = VERSES.filter((v) => v.t0 > CHORUS0);
    if (sec === 'verse' && (cue.t0 < CHORUS0 || late.indexOf(cue) % 2 === 1)) {   // early verses (and every other later one): swap-slot set
      draw(g, HILLS[0], SX0 + 10, SY1 - 300); draw(g, HILLS[1], SX1 - 540, SY1 - 250); ground(g);
      const K = ['tree', 'drum', 'towers', 'tape', 'towers', 'tape', 'drum'];
      const kOf = (i) => (cue.lines.length === 1 ? K[vi % K.length] : K[(i + (cue.t0 < CHORUS0 ? 0 : vi)) % K.length]);
      slot(g, kOf(li), t, tin, tout, li + 3);
      return;
    }
    if (sec === 'verse') {            // procession: a lateral pan across a wide cloth; each line adds a figure
      const k = cue.lines.reduce((s, l, i) => s + M.sp(t - l.t0 + 0.3, 'camera'), 0);
      const pan = k * 640;
      g.save(); g.translate(-pan % 2600, 0);
      for (let rep = 0; rep < 2; rep++) {
        const ox = rep * 2600;
        draw(g, HILLS[2], ox + 200, SY1 - 330); draw(g, TOWERS[1], ox + 900, SY1 - 64, { sc: 0.85 }); draw(g, TREE, ox + 1500, SY1 - 64, { sc: 0.8 });
        draw(g, PAVILION, ox + 2150, SY1 - 64); draw(g, CLOUD, ox + 700, 680, { sc: 0.7 }); draw(g, HILLS[1], ox + 1800, SY1 - 250);
      }
      g.restore(); ground(g);
      const n = Math.min(4, 1 + Math.floor(lineIdx(cue, t) / 2));
      for (let i = 0; i < n; i++) { const tin2 = i === 0 ? cue.t0 - 1 : cue.lines[i * 2 - 1].t0 - 0.2; const pr = press(t, tin2, null, 0.7); walker(g, RIGS[i % 3], 1500 - i * 300, t, 10 + i * 3, true, 0.58, { a: pr.a, blur: pr.blur, sc: pr.sc, prop: i % 2 ? 'staff' : null }); }
      return;
    }
    if (sec === 'pre') {
      draw(g, HILLS[2], SX0 + 10, SY1 - 330); draw(g, HILLS[3], SX1 - 500, SY1 - 240); ground(g);
      const d0 = M.lastOf(M.A.downbeats, cue.t0), n = M.clamp(M.lastOf(M.A.downbeats, t) - d0 + 1, 1, 7);
      for (let i = 0; i < n; i++) { const tb = M.A.downbeats[d0 + i] ?? cue.t0; const x = 330 + i * 210, rise = M.sp(t - tb, 'playful'); ink(g, 2, (q) => { q.moveTo(x, SY0); q.lineTo(x, 470 + 140 * (1 - rise)); }, 'rgba(40,24,14,0.5)'); draw(g, LANTERN, x, 470 + 140 * (1 - rise), { sc: 0.82, rot: 0.04 * M.noise(t * 1.4, i) }); }
      walker(g, RIGS[1], 960 + Math.sin((t - cue.t0) * 0.25) * 300, t, 9, Math.cos((t - cue.t0) * 0.25) < 0, 0.6, { prop: 'staff' });
      return;
    }
    if (sec === 'chorus') {
      const second = ofSec('chorus').indexOf(cue) % 2 === 1, d = M.lastOf(M.A.downbeats, t), dt = t - (M.A.downbeats[d] ?? 0);
      const notch = (d + M.ease.outBack(M.clamp(dt / 0.3))) * (TAU / 28) * (second ? -1 : 1);
      if (second) {
        draw(g, SUNS[1], 960, 740, { rot: notch, sc: 0.9 });
        draw(g, WAVES[1], SX0 - 120 + ((t * 40) % 100), SY1 - 150 - 14 * c.beat); draw(g, WAVES[0], SX0 - 60 - ((t * 30) % 100), SY1 - 100 - 8 * c.beat);
        draw(g, BOAT, 470, SY1 - 166 - 14 * c.beat, { rot: 0.04 * M.noise(t, 2) }); walker(g, RIGS[1], 430, t, 21, false, 0.6, { prop: 'staff' });
        draw(g, BOAT, 1450, SY1 - 166 - 14 * c.beat, { rot: 0.04 * M.noise(t, 4), flip: true }); walker(g, RIGS[0], 1490, t, 23, true, 0.6, { prop: 'staff' });
      } else {
        draw(g, SUNS[0], 960, 740, { rot: notch, sc: 0.9 }); ground(g);
        drummer(g, RIGS[0], 330, t, 31, false, 0.64); drummer(g, RIGS[2], 1590, t, 33, true, 0.64);
      }
      return;
    }
    if (sec === 'outro') {
      const rise = M.sp(t - OUT0, 'heavy');
      draw(g, SUNS[0], 960, SY1 - 40 - 190 * rise, { rot: (t - OUT0 + 0.4) * 0.05, sc: 0.8 }); draw(g, HILLS[0], SX0 + 10, SY1 - 300); draw(g, HILLS[2], SX1 - 700, SY1 - 330); ground(g);
      drummer(g, RIGS[0], 380, t, 41, false, 0.62); drummer(g, RIGS[1], 1540, t, 43, true, 0.62);
      return;
    }
    ground(g);
  }

  // ---------------- the cloth, front view ----------------
  function front(g, c, extra) {
    const k = cam(c);
    g.save(); applyCam(g, k);
    g.imageSmoothingEnabled = true; g.drawImage(lampField(c.t, lampsFor(c)), SX0, SY0, CW, CH);
    g.globalCompositeOperation = 'multiply'; g.drawImage(CLOTH, SX0, SY0); g.globalCompositeOperation = 'source-over';
    scenery(g, c);
    if (extra) extra(g);
    g.restore();
  }
  function stage(g, c) {
    const k = cam(c);
    g.save(); applyCam(g, k);
    bands(g, FRAME);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.8 + 0.2 * c.beat; bands(g, SPILL);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const cue = c.cue, nod = cue && cue.type === 'lyric' && (cue.section === 'chorus' || cue.section === 'outro') ? c.beat * 7 : 0;
    HEADS.forEach(([x, y, r], i) => g.drawImage(AUD[i], x - AUD[i].width / 2, y - r * 1.4 - 20 + nod * (i % 2 ? 1 : 0.6)));
    g.restore();
  }
  // backstage (bridge): the same cloth seen from behind, mirrored; hanging lamps; rim-lit hands on rods
  const BX0 = 220, BX1 = 1700, BY0 = 110, BY1 = 846;
  function backstage(g, c) {
    const t = c.t, cue = c.cue;
    g.drawImage(BACK, 0, 0);
    g.save(); g.beginPath(); g.rect(BX0, BY0, BX1 - BX0, BY1 - BY0); g.clip();
    g.drawImage(lampField(t, [[620, 260, 1.25], [1300, 260, 1.25], [960, 560, 0.7]]), BX0, BY0, BX1 - BX0, BY1 - BY0);
    g.globalCompositeOperation = 'multiply'; g.drawImage(CLOTH, BX0, BY0, BX1 - BX0, BY1 - BY0); g.globalCompositeOperation = 'source-over';
    g.save(); g.translate(W, 0); g.scale(-1, 1);       // mirror: x -> -x
    draw(g, HILLS[1], 280, BY1 - 250); draw(g, TOWERS[1], 1500, BY1 - 10, { sc: 0.8 });
    const li = lineIdx(cue, t);
    const fx = 760 + li * 60, s = 0.62, ph = t * 1.6;
    puppet(g, RIGS[2], fx, BY1 - 40 - 200 * s, s, t, 51, { aF: -0.8 + 0.4 * Math.sin(ph) * 0.3 - 0.5 * c.down, lF: 0.1, lB: -0.1, prop: 'staff', lean: 0.04 * c.down }, {});
    g.restore();
    g.restore();
    // frame edge of the cloth
    g.strokeStyle = '#3a1a0e'; g.lineWidth = 10; g.strokeRect(BX0 - 5, BY0 - 5, BX1 - BX0 + 10, BY1 - BY0 + 10);
    // hanging lamps between us and the cloth: additive flame glow
    for (const [lx, i] of [[620, 0], [1300, 1]]) {
      const fl = 1 + 0.08 * M.noise(t * 8 + i * 4, 70 + i) + 0.4 * c.down * 0.3;
      ink(g, 2, (q) => { q.moveTo(lx, 0); q.lineTo(lx, 120); }, '#2a1a10');
      g.fillStyle = '#3a1a0c'; g.beginPath(); g.ellipse(lx, 160, 34, 12, 0, 0, TAU); g.fill();
      g.save(); g.globalCompositeOperation = 'lighter';
      let gr = g.createRadialGradient(lx, 140, 0, lx, 140, 200 * fl); gr.addColorStop(0, 'rgba(255,170,80,0.55)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(lx - 220, -80, 440, 440);
      g.fillStyle = 'rgba(255,214,140,0.95)'; g.beginPath(); g.moveTo(lx - 10, 152); g.quadraticCurveTo(lx - 12, 128, lx + M.noise(t * 9, i) * 4, 108 - 8 * fl); g.quadraticCurveTo(lx + 12, 128, lx + 10, 152); g.closePath(); g.fill();
      g.restore();
    }
    // hands and sleeves as silhouettes with a warm rim, holding the rods (rods sharp)
    const mx = W - (760 + lineIdx(cue, t) * 60);
    const hand = (x, y, rot) => {
      const shape = (q, dx, dy) => { q.save(); q.translate(x + dx, y + dy); q.rotate(rot); q.beginPath(); q.ellipse(0, 0, 46, 30, 0, 0, TAU); q.moveTo(-30, 10); q.quadraticCurveTo(-80, 180, -60, 400); q.lineTo(80, 400); q.quadraticCurveTo(60, 160, 30, 16); q.closePath(); q.restore(); };
      g.fillStyle = 'rgba(255,150,70,0.55)'; shape(g, 0, -5); g.fill();
      g.fillStyle = '#0a0403'; shape(g, 5, 3); g.fill();
    };
    g.strokeStyle = '#2a1a10'; g.lineWidth = 4; g.beginPath(); g.moveTo(mx + 30, 560); g.lineTo(mx + 120, 960); g.moveTo(mx - 70, 640); g.lineTo(mx - 220, 960); g.stroke();
    hand(mx + 120, 960 + 6 * c.beat, -0.2); hand(mx - 220, 960, 0.25);
  }

  window.STYLE = {
    name: 'shadowpuppet',
    fonts: [`700 120px "${SF}"`, `600 40px "${SF}"`, `italic 700 40px "${SF}"`, `600 30px "${NF}"`],
    bg(g, c) {
      g.fillStyle = '#1a0805'; g.fillRect(0, 0, W, H);
      const cue = c.cue;
      if (cue && cue.type === 'lyric' && cue.section === 'bridge') { backstage(g, c); return; }
      front(g, c, cue && cue.type === 'lyric' && cue.section === 'call' ? (q) => {   // one hole of light, widening per beat
        const b0 = M.lastOf(M.A.beats, cue.t0), n = M.lastOf(M.A.beats, c.t) - b0, dt = c.t - (M.A.beats[M.lastOf(M.A.beats, c.t)] ?? 0);
        const R = 330 + Math.min(8, n) * 55 + 40 * M.ease.outBack(M.clamp(dt / 0.25)) - 40;
        q.save(); q.globalCompositeOperation = 'multiply';
        const pf = () => { q.beginPath(); q.rect(0, 0, W, H); q.arc(960, 480, R, 0, TAU); };
        pf(); q.fillStyle = '#3a1c10'; q.fill('evenodd');
        pf(); const p = q.createPattern(HIDE, 'repeat'); q.fillStyle = p; q.fill('evenodd');
        q.restore();
        q.save(); q.globalCompositeOperation = 'multiply'; q.strokeStyle = DYE.ink; q.lineWidth = 3; q.beginPath(); q.arc(960, 480, R, 0, TAU); q.stroke(); q.restore();
      } : null);
      stage(g, c);
    },
    cues: {
      title(g, cue, c) {
        const { t, lt, dur } = c, first = cue.t0 < 0.05, LT = first ? lt + 1.2 : lt;
        const { rows, size, lh, pw, ph } = titleLay(g, cue);
        const P = plaque('T' + cue.text + size, pw, ph, rows.map((r, i) => ({ text: r, size, y: -ph / 2 + 60 + size * 0.68 + i * lh, track: 0.06 })));
        const pr = press(LT, 0.15, dur - 0.3);
        const cy = 420; drawPlaque(g, P, 960, cy, pr, 'hang');
        const a = M.clamp((LT - 0.5) / 0.3) * (1 - M.clamp((lt - dur + 0.3) / 0.2));
        if (cue.kicker) inkText(g, cue.kicker.toUpperCase(), 960, cy - ph / 2 - 44, { size: 36, family: NF, weight: 600, tracking: 0.24, align: 'center', a });
        if (cue.sub) {
          const so = { size: 54, family: SF, weight: 700, style: 'italic' }, sl = titleLay(g, cue).sl, sa = M.clamp((LT - 0.7) / 0.3) * (1 - M.clamp((lt - dur + 0.3) / 0.2));
          sl.forEach((l, i) => inkText(g, l, 960, cy + ph / 2 + 78 + i * 62, { ...so, align: 'center', a: sa }));
        }
      },
      lyric(g, cue, c) {
        const { t } = c, sec = cue.section || 'verse', hero = !!cue.hero;
        const call = sec === 'call', back = sec === 'bridge';
        const li = lineIdx(cue, t);
        const sizes = call ? [130, 120, 112] : hero ? [168, 150, 136, 124, 116, 112] : [140, 128, 120, 112];
        const maxW = call ? 980 : back ? 1400 : 1500;
        for (let k = Math.max(0, li - 2); k <= li + 1; k++) {
          const line = cue.lines[k]; if (!line) continue;
          const { tin, tout, din, dout } = lineSched(cue)[k];
          if (t < tin || t > tout + dout) continue;
          const T = lineLay(g, line, maxW, sizes);
          const cy = call ? 480 : back ? 120 + T.ph / 2 + 30 : SY0 + 40 + T.ph / 2;
          drawLine(g, T, line.text + maxW, 960, cy, t, press(t, tin, tout, 0.8, din, dout), PDYE[sec] || DYE.plaque, call ? null : c);
        }
      },
      fact(g, cue, c) {
        const { lt, dur } = c, accent = cue === LASTFACT || !!(CTA && CTA.date && cue.big && CTA.date.toUpperCase().includes(String(cue.big).toUpperCase()));
        const size = Math.min(230, M.fit(g, cue.big, 1180, { family: SF, weight: 700, tracking: 0.05 }, 84, 230));
        const pw = M.measure(g, cue.big, { size, family: SF, weight: 700, tracking: 0.05 }) + 200, ph = size * 0.7 + 150;
        const P = plaque('F' + cue.big + size, pw, ph, [{ text: cue.big, size, y: size * 0.34, track: 0.05 }], accent ? DYE.seal : DYE.plaque);
        const pr = press(lt, 0.05, dur - 0.3, 1.1), cy = 360;
        drawPlaque(g, P, 960, cy, pr, 'hang');
        const fo = 1 - M.clamp((lt - dur + 0.3) / 0.2);
        if (cue.kicker) inkText(g, cue.kicker.toUpperCase(), 960, cy - ph / 2 - 40, { size: 36, family: NF, weight: 600, tracking: 0.24, align: 'center', a: M.clamp((lt - 0.3) / 0.3) * fo });
        const lines = cue.label ? M.wrap(g, cue.label, cue.note ? 1100 : 1300, { size: 60, family: SF, weight: 700, style: 'italic' }).slice(0, 3) : [];
        lines.forEach((l, i) => { const a = M.clamp((lt - 0.45 - i * 0.1) / 0.3) * fo; inkText(g, l, 960, cy + ph / 2 + 84 + i * 66 + (1 - a) * 10, { size: 60, family: SF, weight: 700, style: 'italic', align: 'center', a }); });
        if (cue.note) {
          const no = { size: 32, family: NF, weight: 600, tracking: 0.2 };
          M.wrap(g, cue.note.toUpperCase(), 1000, no).slice(0, 2).forEach((l, i) => inkText(g, l, 960, cy + ph / 2 + 84 + lines.length * 66 + 10 + i * 42, { ...no, align: 'center', a: M.clamp((lt - 0.7) / 0.3) * fo }));
        }
      },
      facts(g, cue, c) {
        const { t, lt, dur } = c;
        const dyes = [DYE.plaque, '#173a26', '#1c2a4a', '#4a1a0c'];
        const items = (cue.items || []).slice(0, 6), wide = items.length > 4;
        const pos = wide ? [[505, 430], [960, 430], [1415, 430], [505, 700], [960, 700], [1415, 700]] : [[560, 380], [1360, 380], [560, 700], [1360, 700]];
        const pw = wide ? 415 : 720, ph = wide ? 230 : 280;
        if (cue.kicker) inkText(g, cue.kicker.toUpperCase(), 960, 190, { size: 36, family: NF, weight: 600, tracking: 0.24, align: 'center', a: M.clamp(lt / 0.3) * (1 - M.clamp((lt - dur + 0.25) / 0.2)) });
        items.forEach((it, k) => {
          if (t < it.t - 0.1) return;
          const size = Math.min(wide ? 90 : 124, M.fit(g, it.big, pw - 160, { family: SF, weight: 700, tracking: 0.04 }, 64, 124));
          const ls = it.label ? Math.min(wide ? 44 : 50, M.fit(g, it.label, pw - 120, { family: SF, weight: 700, style: 'italic' }, 34, 50)) : 0;
          const rows = [{ text: it.big, size, y: (it.label ? (wide ? 0 : 8) : 30) + size * 0.2, track: 0.04 }];
          if (it.label) rows.push({ text: it.label, size: ls, weight: 700, style: 'italic', y: wide ? 82 : 98 });
          const P = plaque('X' + it.big + k + pw, pw, ph, rows, dyes[k % dyes.length]);
          drawPlaque(g, P, pos[k][0], pos[k][1], press(t, it.t - 0.1, cue.t1 - 0.28, 0.8), false);
        });
      },
      caption(g, cue, c) {
        const { lt, dur } = c;
        const ui = M.ease.outQuint(M.clamp(lt / 0.35)), uo = M.ease.inExpo(M.clamp((lt - dur + 0.22) / 0.22)), a = ui * (1 - uo);
        if (a <= 0.01) return;
        const full = String(cue.text || ''), size = Math.min(44, M.fit(g, full, 1500, { family: SF, weight: 600 }, 36, 44));
        if (!full) return;
        const rows = M.wrap(g, full, 1500, { size, family: SF, weight: 600 }).slice(0, 2), str = rows[0];
        const tw = Math.max(...rows.map((r) => M.measure(g, r, { size, family: SF, weight: 600 }))), seal = 44, w = 22 + seal + 22 + tw + 36, h = 72 + (rows.length - 1) * 50;
        const x = 960 - w / 2, y = H - MG - h + (1 - ui) * 24;
        g.save(); g.globalAlpha = a;
        g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 18; g.shadowOffsetY = 4;
        const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#2e160e'); gr.addColorStop(1, '#160a07');
        g.fillStyle = gr; M.rr(g, x, y, w, h, 6); g.fill(); g.shadowColor = 'transparent';
        g.strokeStyle = 'rgba(176,136,66,.9)'; g.lineWidth = 1.6; M.rr(g, x + 6, y + 6, w - 12, h - 12, 3); g.stroke();
        const sx = x + 22, sy = y + (h - seal) / 2;
        g.strokeStyle = '#b08842'; g.lineWidth = 2; g.strokeRect(sx, sy, seal, seal);
        g.beginPath(); g.arc(sx + seal / 2, sy + seal / 2, 13, 0, TAU); g.stroke(); g.strokeRect(sx + seal / 2 - 5, sy + seal / 2 - 5, 10, 10);
        rows.forEach((r, i) => M.text(g, r, sx + seal + 22, y + h / 2 + 14 + (i - (rows.length - 1) / 2) * 50, { size, family: SF, weight: 600, color: '#f3e2bf' }));
        g.restore();
      },
      cta(g, cue, c) {
        const { lt } = c;
        const CF = { family: SF, weight: 700, tracking: 0.06 }, src = String(cue.text || NAME).toUpperCase();
        let rows = src.split('|').map((s) => s.trim()).filter(Boolean), size = 132;
        if (rows.some((r) => M.measure(g, r, { ...CF, size }) > 1400)) {      // long end card: smaller, then wrapped (84px floor)
          size = Math.max(84, Math.min(132, ...rows.map((r) => M.fit(g, r, 1400, CF, 84, 132))));
          rows = rows.flatMap((r) => M.wrap(g, r, 1400, { ...CF, size }));
          while (rows.length > 3 && size > 84) { size -= 8; rows = src.split('|').flatMap((r) => M.wrap(g, r.trim(), 1400, { ...CF, size })); }
        }
        const lh = size * 1.02, hasD = !!cue.date, hasS = !!cue.sub;
        const pw = Math.max(...rows.map((r) => M.measure(g, r, { size, family: SF, weight: 700, tracking: 0.06 }))) + 200, ph = rows.length * lh + 120 - size * 0.3;
        const P = plaque('C' + rows.join('|') + size, pw, ph, rows.map((r, i) => ({ text: r, size, y: -ph / 2 + 60 + size * 0.68 + i * lh, track: 0.06 })));
        const cy = hasD || hasS ? Math.max(330, 140 + ph / 2) : 440; drawPlaque(g, P, 960, cy, press(lt, 0.2, null, 1), 'hang');
        if (cue.kicker) inkText(g, cue.kicker.toUpperCase(), 960, cy - ph / 2 - 36, { size: 28, family: NF, weight: 600, tracking: 0.26, align: 'center', a: M.clamp((lt - 0.6) / 0.3) });
        const dy = Math.max(606, cy + ph / 2 + 100);
        if (hasD) {
          const ds = 64, dw = M.measure(g, cue.date, { size: ds, family: SF, weight: 700, tracking: 0.06 }) + 150;
          const D = plaque('D' + cue.date, dw, 130, [{ text: cue.date, size: ds, y: 23, track: 0.06 }], DYE.seal);
          drawPlaque(g, D, 960, dy, press(lt, 0.9, null, 1), false);
        }
        if (hasS) {
          const so = { size: 44, family: SF, weight: 700, style: 'italic' }, parts = cue.sub.split(' · '), half = Math.ceil(parts.length / 2);
          const sl = (parts.length > 1 ? [parts.slice(0, half).join('  ·  '), parts.slice(half).join('  ·  ')] : [cue.sub]).flatMap((l) => M.wrap(g, l, 1440, so)).slice(0, 3);
          const sy = hasD ? dy + 130 : cy + ph / 2 + 80;
          sl.forEach((l, i) => inkText(g, l, 960, sy + i * 54, { ...so, align: 'center', a: M.clamp((lt - 1.4 - i * 0.12) / 0.3) }));
        }
      },
    },
    post(g, c) {
      const cue = c.cue;
      // grain and the warm edge fall-off are baked into the cloth layer (no per-frame full-screen pass)
    },
  };
})();
