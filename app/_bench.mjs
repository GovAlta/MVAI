import { chromium } from 'playwright'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const s of process.argv.slice(2)) {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto(pathToFileURL(path.resolve(`films/${s}/index.html`)).href); await p.waitForFunction(() => window.__ready);
  const r = await p.evaluate(async () => {
    const c = document.getElementById('c'), T = (f) => { const t = performance.now(); f(); return performance.now() - t; };
    const ts = Array.from({ length: 40 }, (_, i) => 60 + i * 0.5); let draw = 0, png = 0, jpg = 0, raw = 0;
    for (const t of ts) { draw += T(() => window.seek(t)); png += T(() => c.toDataURL('image/png')); jpg += T(() => c.toDataURL('image/jpeg', 0.95)); raw += T(() => c.getContext('2d').getImageData(0, 0, c.width, c.height)); }
    const n = ts.length; return { draw: draw / n, png: png / n, jpeg95: jpg / n, rawRGBA: raw / n };
  });
  const t0 = Date.now(); for (let i = 0; i < 20; i++) { await p.evaluate((t) => { window.seek(t); return document.getElementById('c').toDataURL('image/png').split(',')[1]; }, 60 + i * 0.5); }
  r.roundtripPNG = (Date.now() - t0) / 20;
  console.log(s.padEnd(13), Object.entries(r).map(([k, v]) => `${k} ${v.toFixed(1)}ms`).join(' · '));
  await p.close();
}
await b.close();
