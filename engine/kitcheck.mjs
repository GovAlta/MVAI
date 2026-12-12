// kitcheck.mjs — fit check for a kit video: seeks each scene twice (settled and just before the cut) and prints
// what the kit had to cut or drop (window.__kitWarnings) plus page errors, as one JSON line.
// node engine/kitcheck.mjs <film url> <timeline.json>
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const [url, tlFile] = process.argv.slice(2), T = JSON.parse(readFileSync(tlFile, 'utf8'));
const times = (T.scenes || []).flatMap((s) => [s.t0 + 0.6 * (s.t1 - s.t0), Math.max(s.t0, s.t1 - 0.3)]);
const browser = await chromium.launch({ args: ['--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-compositing'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }), errors = [];
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
await page.goto(url); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
for (const t of times) await page.evaluate((t) => window.seek(t), t);
const warnings = await page.evaluate(() => window.__kitWarnings || []);
await browser.close();
console.log(JSON.stringify({ warnings, errors: [...new Set(errors)] }));
