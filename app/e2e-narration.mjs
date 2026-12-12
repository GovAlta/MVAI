// e2e-narration.mjs <shots-dir> [base] [style=editorial] — script → ElevenLabs v4 → storyboard → quick render, via the UI.
import { chromium } from 'playwright';
const [dir, base = 'http://127.0.0.1:8090', style = 'editorial'] = process.argv.slice(2);
const SCRIPT = `The Alberta AI Academy is launching something new: the Deputy's Maximalist Team.

It's a special program for Technology and Innovation employees who have completed Level 3. Between ten and twenty people will be selected to work on real AI projects, taking on some of government's biggest challenges with agentic AI systems.

For two to three months, you'll work full-time, with two in-person sessions every week. You'll learn directly from advanced AI practitioners, with guidance from Deputy Minister Alford and the Deputy Minister's Office.

Interested? Complete the expression of interest survey by October twenty-first, 2026.`;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(base); await p.click('.mode[data-mode="script"]'); await p.fill('#script', SCRIPT);
await p.waitForSelector('.voice'); await p.click('.voice[data-name="Alice"]'); await p.click('#loadExample'); await p.waitForTimeout(800);
await p.screenshot({ path: `${dir}/n1-script.png` });
await p.click('#startBtn'); await p.waitForSelector('#work:not([hidden])');
await p.waitForTimeout(6000); await p.screenshot({ path: `${dir}/n2-voicing.png` });
await p.waitForFunction(() => /Analysis complete/.test(document.querySelector('#nowLine').textContent), null, { timeout: 600000 });
await p.waitForTimeout(1200); await p.screenshot({ path: `${dir}/n3-ready.png`, fullPage: true });
await p.click(`.style[data-n="${style}"]`); await p.click('input[name=q][value=preview]', { force: true }); await p.click('#renderBtn');
await p.waitForSelector('.rcard video', { timeout: 1200000 }); await p.waitForTimeout(1000);
await p.locator('#rendersPanel').screenshot({ path: `${dir}/n4-done.png` });
console.log('job', await p.evaluate(() => location.hash), 'errors:', errs.length ? errs : 'none'); await b.close();
