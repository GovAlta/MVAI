// stills.mjs — render exact frames to PNG and tile them into a sheet, for critique.
// node engine/stills.mjs films/x/index.html --t 6,11,63,89.5,208 [--out out/x.stills.png] [--w 480] [--cols 5]
// Each tile is labelled with its time. Also writes each full-res frame to <out>-<t>.png when --full is passed.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';

const argv = process.argv.slice(2), file = argv[0];
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const times = opt('t', '0,1,2,3').split(',').map(Number);
const out = path.resolve(opt('out', 'out/stills.png')), tw = Number(opt('w', 480)), cols = Number(opt('cols', Math.min(5, times.length)));
const full = argv.includes('--full');
mkdirSync(path.dirname(out), { recursive: true });
const browser = await chromium.launch({ args: process.argv.includes('--gl') ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-compositing'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(/^https?:/.test(file) ? file : pathToFileURL(path.resolve(file)).href);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
const shots = [];   // tiles are downscaled as they are captured, so a 24-frame sheet stays small (full PNGs only with --full)
for (const t of times) {
  const r = await page.evaluate(async ({ t, tw, full }) => { await window.seek(t); const c = document.getElementById('c');
    const p = document.createElement('canvas'); p.width = tw; p.height = Math.round(tw * c.height / c.width); p.getContext('2d').drawImage(c, 0, 0, p.width, p.height);
    return { tile: p.toDataURL('image/png').split(',')[1], full: full ? c.toDataURL('image/png').split(',')[1] : null }; }, { t, tw, full });
  shots.push(r.tile);
  if (full) writeFileSync(out.replace(/\.png$/, `-${t}.png`), Buffer.from(r.full, 'base64'));
}
// tile in-page (small tiles only)
const sheet = await page.evaluate(async ({ shots, times, tw, cols }) => {
  const imgs = await Promise.all(shots.map((s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; })));
  const th = imgs[0].height, rows = Math.ceil(imgs.length / cols);
  const c = document.createElement('canvas'); c.width = cols * (tw + 4); c.height = rows * (th + 4); const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  imgs.forEach((im, k) => { const x = (k % cols) * (tw + 4), y = Math.floor(k / cols) * (th + 4); g.drawImage(im, x, y, tw, th);
    g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(x, y, 86, 24); g.fillStyle = '#fff'; g.font = '16px monospace'; g.fillText('t=' + times[k], x + 6, y + 17); });
  return c.toDataURL('image/png').split(',')[1];
}, { shots, times, tw, cols });
writeFileSync(out, Buffer.from(sheet, 'base64'));
await browser.close();
if (errors.length) console.log('PAGE ERRORS:\n' + errors.join('\n'));
console.log('stills →', out);
