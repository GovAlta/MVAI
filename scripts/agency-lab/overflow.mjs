// overflow check: for every scene at its settled time, flag text that starts inside a card/rounded box but runs out of it.
// node overflow.mjs <spec.json> [--theme agency-light] [--job <hex>]  (uses lab.mjs --serve to host the job)
import { spawn } from 'node:child_process'; import path from 'node:path';
const REPO = process.env.MV_REPO || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), LAB = path.dirname(new URL(import.meta.url).pathname);
const { chromium } = await import(REPO + '/node_modules/playwright/index.mjs');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const srv = spawn('node', [path.join(LAB, 'lab.mjs'), argv[0], '--serve', '--theme', opt('theme', 'agency-light'), '--job', opt('job', 'a9e1c0de0013')]);
const url = await new Promise((r) => srv.stdout.on('data', (d) => { const m = String(d).match(/http:\S+/); if (m) r(m[0]); }));
const b = await chromium.launch({ args: ['--disable-gpu'] }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.addInitScript(() => {
  window.__ov = { texts: [], boxes: [], on: false };
  const fill = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (str, x, y, ...a) {
    if (window.__ov.on && this.canvas.id === 'c' && String(str).trim()) {
      const m = this.measureText(str), T = this.getTransform(), al = this.textAlign, x0 = al === 'center' ? x - m.width / 2 : al === 'right' || al === 'end' ? x - m.width : x;
      const pts = [[x0, y - m.actualBoundingBoxAscent], [x0 + m.width, y + m.actualBoundingBoxDescent]].map(([px, py]) => [T.a * px + T.c * py + T.e, T.b * px + T.d * py + T.f]);
      window.__ov.texts.push({ s: String(str).slice(0, 40), r: [pts[0][0], pts[0][1], pts[1][0], pts[1][1]], a: this.globalAlpha });
    }
    return fill.call(this, str, x, y, ...a);
  };
});
await p.goto(url); await p.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
await p.evaluate(() => {   // record the boxes the kit draws (R.card, R.rr) in device space
  const R = window.GOA_AGENCY.R, rec = (fn) => function (g, x, y, w, h, ...a) {
    if (window.__ov.on && g.canvas.id === 'c' && w > 60 && h > 30) { const T = g.getTransform(); window.__ov.boxes.push([T.a * x + T.e, T.d * y + T.f, T.a * (x + w) + T.e, T.d * (y + h) + T.f]); }
    return fn.call(this, g, x, y, w, h, ...a); };
  R.card = rec(R.card); R.rr = rec(R.rr);
});
const scenes = await p.evaluate(() => window.TIMELINE.scenes.map((s) => ({ id: s.id, type: s.type, t: s.t1 - 0.15 })));
const issues = [];
for (const s of scenes) {
  const r = await p.evaluate(async (t) => { window.__ov.texts = []; window.__ov.boxes = []; window.__ov.on = true; await window.seek(t); window.__ov.on = false;
    const out = [], tol = 3;
    for (const tx of window.__ov.texts) { if (tx.a < 0.5) continue; const [x0, y0, x1, y1] = tx.r;
      for (const bx of window.__ov.boxes) { const [a0, b0, a1, b1] = bx; const startsIn = x0 >= a0 - tol && x0 <= a1 && y0 >= b0 - tol && y0 <= b1;
        if (startsIn && (x1 > a1 + tol || y1 > b1 + tol)) { out.push(`"${tx.s}" overruns its box by ${Math.round(Math.max(x1 - a1, 0))}px right, ${Math.round(Math.max(y1 - b1, 0))}px down`); break; } } }
    return [...new Set(out)]; }, s.t);
  if (r.length) issues.push(`${s.id} ${s.type}: ${r.slice(0, 4).join('; ')}`);
}
console.log(issues.length ? issues.join('\n') : 'no overflow found', `\n(${scenes.length} scenes)`);
await b.close(); srv.kill();
