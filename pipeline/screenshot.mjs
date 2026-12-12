// screenshot.mjs <url> <width> <height> <selectorsJSON> <out.png> — capture a page for a walkthrough asset.
// Prints {"w","h","regions":{name:[x,y,w,h]}} with each selector's box as fractions of the image, for focus[].target.
import { chromium } from 'playwright';
const [url, w = '1600', h = '1000', sel = '{}', out] = process.argv.slice(2);
const W = +w, H = +h, selectors = JSON.parse(sel);
const b = await chromium.launch({ args: ['--disable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await p.goto(url, { waitUntil: 'networkidle', timeout: 60000 }); await p.waitForTimeout(600);
const regions = {};
for (const [name, css] of Object.entries(selectors)) {
  const box = await p.locator(css).first().boundingBox().catch(() => null);
  if (box) regions[name] = [box.x / W, box.y / H, box.width / W, box.height / H].map((v) => Math.round(v * 10000) / 10000);
}
await p.screenshot({ path: out, clip: { x: 0, y: 0, width: W, height: H } });
await b.close();
console.log(JSON.stringify({ w: W, h: H, regions }));
