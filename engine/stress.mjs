// stress.mjs — does a style work for ANY video, not just the one it was tuned on?
//   node engine/stress.mjs <style> [--tl song2,explainer,edge] [--out out/stress] [--json]
// Renders the style against the stress timelines in stress/<tl>/ (a second song, a 19 s narrated explainer, and a worst-case
// timeline: 80-character title, long and accented words, big numbers, six rapid facts) at cue-driven times, and records every
// fillText/strokeText on the film canvas with its on-screen box. Flags, per timeline:
//   clipped   text running past the frame edge          margin   text inside the 96 px safe margin
//   overlap   two different text blocks on top of each other (both >= 40 px)
//   foreign   words drawn that are not in that timeline (hard-coded content from another video)
//   blank     a near-uniform frame                       errors   page errors
// Writes out/stress/<style>.<tl>.png (tiles, flagged text boxed in red) and out/stress/<style>.json; exit 1 if anything is flagged.
// Text drawn into offscreen caches (then blitted) is not seen; the sheet still shows it, so look at the pixels too.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';

const argv = process.argv.slice(2), style = argv[0];
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
if (!style) { console.error('usage: node engine/stress.mjs <style> [--tl song2,explainer,edge] [--out out/stress]'); process.exit(2); }
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TLS = opt('tl', 'song2,explainer,edge').split(','), OUT = path.resolve(opt('out', 'out/stress'));
mkdirSync(OUT, { recursive: true });
const MARGIN = 96, W = 1920, H = 1080;
// labels a style may legitimately draw that are not timeline text
const ALLOW = new Set(('verse chorus pre bridge outro intro call hook section part act scene chapter fig figure plate no vol page take rec live tape side track ' +
  'jan feb mar apr may jun jul aug sep oct nov dec am pm fps hz bpm tc frame cue end start the and of to in for est archive file case ref sheet ' +
  'source note level min sec hrs total').split(' '));
const norm = (w) => w.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');

function timesFor(TL) {
  const T = [], cues = TL.cues || [];
  for (const c of cues) {
    const d = c.t1 - c.t0; if (d < 0.6) continue;
    T.push(c.t0 + Math.min(1.4, d * 0.45));
    if (c.type === 'lyric') for (const l of c.lines || []) if (l.t1 - l.t0 > 1) T.push(Math.min(l.t1 - 0.25, c.t1 - 0.2));
    if (c.type === 'facts') T.push(c.t1 - 0.4);
  }
  T.push(0.05); T.push(TL.duration - 0.3);
  const u = [...new Set(T.map((t) => Math.round(Math.max(0, Math.min(TL.duration - 0.05, t)) * 10) / 10))].sort((a, b) => a - b);
  if (u.length <= 20) return u;
  return Array.from({ length: 20 }, (_, i) => u[Math.round(i * (u.length - 1) / 19)]);
}

const INSTRUMENT = () => {
  window.__texts = [];
  const P = CanvasRenderingContext2D.prototype;
  for (const fn of ['fillText', 'strokeText']) {
    const orig = P[fn];
    P[fn] = function (text, x, y, ...rest) {
      try {
        if (this.canvas && this.canvas.id === 'c' && window.__rec) {
          const s = String(text); const m = this.measureText(s), tr = this.getTransform();
          const l = x - (m.actualBoundingBoxLeft || 0), r = x + (m.actualBoundingBoxRight || m.width), t = y - (m.actualBoundingBoxAscent || 0), b = y + (m.actualBoundingBoxDescent || 0);
          const pts = [[l, t], [r, t], [l, b], [r, b]].map(([px, py]) => [tr.a * px + tr.c * py + tr.e, tr.b * px + tr.d * py + tr.f]);
          const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
          const fs = parseFloat((this.font.match(/(\d+(?:\.\d+)?)px/) || [0, 0])[1]) * Math.hypot(tr.a, tr.b);
          window.__texts.push({ s, x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), fs, a: this.globalAlpha, fn });
        }
      } catch {}
      return orig.call(this, text, x, y, ...rest);
    };
  }
};

const browser = await chromium.launch({ args: ['--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-compositing'] });
const report = { style, timelines: {} }; let bad = 0;
for (const tl of TLS) {
  const dir = path.join(ROOT, 'stress', tl); if (!existsSync(path.join(dir, 'content/timeline.js'))) { console.error('missing stress timeline', tl); continue; }
  const src = readFileSync(path.join(dir, 'content/timeline.js'), 'utf8'); const TL = JSON.parse(src.slice(src.indexOf('=') + 1).trim().replace(/;$/, ''));
  const corpus = new Set(); const addC = (s) => String(s || '').split(/[\s|/\-–—,.;:!?()"“”'’]+/).map(norm).filter(Boolean).forEach((w) => corpus.add(w));
  for (const c of TL.cues) { [c.text, c.kicker, c.sub, c.big, c.label, c.note, c.date, c.section].forEach(addC); (c.items || []).forEach((i) => { addC(i.big); addC(i.label); addC(i.t); }); (c.lines || []).forEach((l) => addC(l.text)); }
  addC(TL.title); [].concat(TL.key || [], TL.emphasis || []).forEach(addC);
  const fdir = path.join(dir, 'films', style); mkdirSync(fdir, { recursive: true });
  writeFileSync(path.join(fdir, 'index.html'), readFileSync(path.join(ROOT, 'engine/film.html'), 'utf8').replace('__STYLE__', style).replace('__TIMELINE__', '../../content/timeline.js'));
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  await page.addInitScript(INSTRUMENT);
  await page.goto(pathToFileURL(path.join(fdir, 'index.html')).href);
  try { await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); } catch { errors.push('never became ready'); }
  const times = timesFor(TL), R = { frames: times.length, clipped: [], margin: [], overlap: [], foreign: {}, blank: [], errors };
  const tiles = [];
  for (const t of times) {
    const f = await page.evaluate(async (t) => {
      await M.prepare?.(t); window.__texts = []; window.__rec = true; let err = null;
      try { window.seek(t); } catch (e) { err = String(e).slice(0, 200); }
      window.__rec = false;
      const c = document.getElementById('c'), p = document.createElement('canvas'); p.width = 64; p.height = 36; const g = p.getContext('2d'); g.drawImage(c, 0, 0, 64, 36);
      const d = g.getImageData(0, 0, 64, 36).data; let s = 0, s2 = 0; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; }
      const n = d.length / 4, sd = Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2));
      return { texts: window.__texts, sd, err };
    }, t);
    if (f.err) errors.push(`t=${t}: ${f.err}`);
    if (f.sd < 3) R.blank.push(t);
    const vis = f.texts.filter((x) => x.a >= 0.5 && x.s.trim() && x.fs >= 14);
    const flagged = [];
    for (const x of vis) {
      const inside = x.x1 > 0 && x.y1 > 0 && x.x0 < W && x.y0 < H;   // fully off-frame text is invisible (entering/exiting): ignore it
      if (!inside) continue;
      if (x.x0 < -4 || x.y0 < -4 || x.x1 > W + 4 || x.y1 > H + 4) { if (x.fs >= 24) { R.clipped.push({ t, s: x.s.slice(0, 60), fs: Math.round(x.fs) }); flagged.push(x); } }
      else if (x.fs >= 40 && (x.x0 < MARGIN - 8 || x.y0 < MARGIN - 8 || x.x1 > W - MARGIN + 8 || x.y1 > H - MARGIN + 8)) { R.margin.push({ t, s: x.s.slice(0, 60), fs: Math.round(x.fs) }); flagged.push(x); }
      for (const w of x.s.split(/[\s|/\-–—,.;:!?()"“”'’·•]+/)) { const k = norm(w); if (k.length >= 3 && !/^\d+$/.test(k) && !corpus.has(k) && !ALLOW.has(k) && ![...corpus].some((c) => c.length >= 4 && (c.startsWith(k) || k.startsWith(c)))) R.foreign[k] = (R.foreign[k] || 0) + 1; }
    }
    const big = vis.filter((x) => x.fs >= 40 && x.s.trim().length > 1);
    for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) {
      const A = big[i], B = big[j]; if (A.s === B.s) continue;
      const ix = Math.max(0, Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0)), iy = Math.max(0, Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0));
      const small = Math.min((A.x1 - A.x0) * (A.y1 - A.y0), (B.x1 - B.x0) * (B.y1 - B.y0));
      if (small > 0 && ix * iy > 0.2 * small) { R.overlap.push({ t, a: A.s.slice(0, 40), b: B.s.slice(0, 40) }); flagged.push(A, B); }
    }
    tiles.push({ t, boxes: flagged.map((x) => [x.x0, x.y0, x.x1 - x.x0, x.y1 - x.y0]) });
    await page.evaluate(async ({ t, boxes }) => { try { await window.seek(t); } catch {} const c = document.getElementById('c'), p = document.createElement('canvas'); p.width = 480; p.height = 270; const g = p.getContext('2d'); g.drawImage(c, 0, 0, 480, 270);
      g.strokeStyle = '#ff2020'; g.lineWidth = 2; for (const [x, y, w, h] of boxes) g.strokeRect(x / 4, y / 4, w / 4, h / 4); (window.__tiles = window.__tiles || []).push(p.toDataURL('image/png').split(',')[1]); }, { t, boxes: tiles[tiles.length - 1].boxes });
  }
  const sheet = await page.evaluate((times) => new Promise(async (res) => {
    const imgs = await Promise.all(window.__tiles.map((s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; })));
    const cols = 5, rows = Math.ceil(imgs.length / cols), c = document.createElement('canvas'); c.width = cols * 484; c.height = rows * 274; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    imgs.forEach((im, k) => { const x = (k % cols) * 484, y = Math.floor(k / cols) * 274; g.drawImage(im, x, y); g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(x, y, 70, 20); g.fillStyle = '#fff'; g.font = '14px monospace'; g.fillText('t=' + times[k], x + 5, y + 15); });
    res(c.toDataURL('image/png').split(',')[1]);
  }), times);
  writeFileSync(path.join(OUT, `${style}.${tl}.png`), Buffer.from(sheet, 'base64'));
  await page.close();
  const n = R.clipped.length + R.overlap.length + R.blank.length + R.errors.length + Object.keys(R.foreign).length;
  bad += n + (R.margin.length > 2 ? 1 : 0);
  report.timelines[tl] = { ...R, sheet: path.relative(ROOT, path.join(OUT, `${style}.${tl}.png`)) };
  console.log(`${style} · ${tl}: ${times.length} frames | clipped ${R.clipped.length} | overlap ${R.overlap.length} | margin ${R.margin.length} | foreign ${Object.keys(R.foreign).join(' ') || 0} | blank ${R.blank.length} | errors ${R.errors.length}`);
}
await browser.close();
writeFileSync(path.join(OUT, `${style}.json`), JSON.stringify(report, null, 1));
if (argv.includes('--json')) console.log(JSON.stringify(report));
process.exit(bad ? 1 : 0);
